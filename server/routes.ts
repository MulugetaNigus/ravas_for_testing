import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, seedGovAdmin } from "./auth";
import * as chapa from "./services/chapa";
import * as geezsms from "./services/geezsms";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Auth first
  await setupAuth(app);
  registerAuthRoutes(app);
  
  // Seed government admin
  await seedGovAdmin();

  // === Merchants ===
  app.get(api.merchants.list.path, async (req, res) => {
    const merchants = await storage.getMerchants();
    res.json(merchants);
  });

  app.post(api.merchants.create.path, async (req, res) => {
    try {
      const input = api.merchants.create.input.parse(req.body);
      const merchant = await storage.createMerchant(input);
      
      // Send welcome SMS to merchant
      if (merchant.phone) {
        try {
          await geezsms.sendSMS({
            phone: merchant.phone,
            message: `Welcome to RAVAS! Your business "${merchant.businessName}" has been registered. TIN: ${merchant.tin}. You can now start using our VAT tax collection system.`
          });
          console.log(`Welcome SMS sent to merchant ${merchant.businessName}`);
        } catch (smsErr) {
          console.error("Failed to send welcome SMS:", smsErr);
        }
      }
      
      res.status(201).json(merchant);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal Server Error" });
      }
    }
  });

  app.get(api.merchants.get.path, async (req, res) => {
    const merchant = await storage.getMerchant(Number(req.params.id));
    if (!merchant) return res.status(404).json({ message: "Merchant not found" });
    res.json(merchant);
  });

  app.put(api.merchants.update.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const updates = api.merchants.update.input.parse(req.body);
      const merchant = await storage.updateMerchant(id, updates);
      res.json(merchant);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal Server Error" });
      }
    }
  });

  // === Categories ===
  app.get(api.categories.list.path, async (req, res) => {
    const merchantId = Number(req.query.merchantId);
    if (!merchantId) return res.status(400).json({ message: "merchantId required" });
    const cats = await storage.getCategories(merchantId);
    res.json(cats);
  });

  app.post(api.categories.create.path, async (req, res) => {
    try {
      const input = api.categories.create.input.parse(req.body);
      const category = await storage.createCategory(input);
      res.status(201).json(category);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.delete(api.categories.delete.path, async (req, res) => {
    try {
      await storage.deleteCategory(Number(req.params.id));
      res.json({ success: true });
    } catch (err) {
      res.status(404).json({ message: "Category not found" });
    }
  });

  // === Items ===
  app.get(api.items.list.path, async (req, res) => {
    const merchantId = Number(req.query.merchantId);
    if (!merchantId) return res.status(400).json({ message: "merchantId required" });
    const items = await storage.getItems(merchantId);
    res.json(items);
  });

  app.post(api.items.create.path, async (req, res) => {
    try {
      const input = api.items.create.input.parse(req.body);
      const item = await storage.createItem(input);
      res.status(201).json(item);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.patch(api.items.update.path, async (req, res) => {
    try {
      const input = api.items.update.input.parse(req.body);
      const item = await storage.updateItem(Number(req.params.id), input);
      res.json(item);
    } catch (err) {
      res.status(404).json({ message: "Item not found" });
    }
  });

  app.delete(api.items.delete.path, async (req, res) => {
    try {
      await storage.deleteItem(Number(req.params.id));
      res.json({ success: true });
    } catch (err) {
      res.status(404).json({ message: "Item not found" });
    }
  });

  // === Sales ===
  app.post(api.sales.create.path, async (req, res) => {
    try {
      const input = api.sales.create.input.parse(req.body);
      const result = await storage.createSale(input);
      
      let paymentUrl = undefined;
      
      if (input.paymentMethod === "chapa" && process.env.CHAPA_SECRET_KEY) {
        try {
          const txRef = chapa.generateTxRef();
          const merchant = await storage.getMerchant(input.merchantId);
          const host = process.env.REPLIT_DEV_DOMAIN 
            ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
            : "http://localhost:5000";
          
          // Chapa requires: title max 16 chars, description only letters/numbers/hyphens/underscores/spaces/dots
          const titleRaw = merchant?.businessName || "RAVAS";
          const title = titleRaw.substring(0, 16);
          const description = `Receipt ${result.sale.receiptNo}`.replace(/[^a-zA-Z0-9\-_\s.]/g, "");
          
          const chapaResponse = await chapa.initializePayment({
            amount: Number(result.sale.total),
            email: input.customerEmail || `customer${Date.now()}@gmail.com`,
            firstName: input.customerName?.split(" ")[0] || "Customer",
            lastName: input.customerName?.split(" ")[1] || "User",
            txRef,
            callbackUrl: `${host}/api/payments/chapa/callback`,
            returnUrl: `${host}/merchant/pos?payment=success&receipt=${result.sale.receiptNo}`,
            phoneNumber: input.customerPhone,
            customization: {
              title,
              description,
            },
          });
          
          paymentUrl = chapaResponse.data.checkout_url;
          
          await storage.updatePayment(result.payment.id, {
            providerTxRef: txRef,
            status: "initiated",
          });
        } catch (chapaError) {
          console.error("Chapa initialization failed:", chapaError);
        }
      }

      // Only send SMS immediately for cash payments (already confirmed)
      console.log("SMS check:", { 
        paymentMethod: input.paymentMethod, 
        customerPhone: input.customerPhone, 
        hasApiKey: !!process.env.GEEZSMS_API_KEY 
      });
      if (input.paymentMethod === "cash" && input.customerPhone && process.env.GEEZSMS_API_KEY) {
        console.log("Sending SMS receipt for cash payment...");
        const merchant = await storage.getMerchant(input.merchantId);
        geezsms.sendReceiptNotification(
          input.customerPhone,
          result.sale.receiptNo,
          Number(result.sale.total),
          merchant?.businessName || "Merchant"
        ).catch(err => console.error("SMS notification failed:", err));
      }

      res.status(201).json({
        saleId: result.sale.id,
        receiptNo: result.sale.receiptNo,
        total: Number(result.sale.total),
        paymentUrl
      });
    } catch (err) {
      console.error(err);
      res.status(400).json({ message: "Failed to create sale" });
    }
  });

  // Chapa webhook callback
  app.post("/api/payments/chapa/callback", async (req, res) => {
    try {
      const { tx_ref, status } = req.body;
      console.log("Chapa callback received:", { tx_ref, status });
      
      if (status === "success" && tx_ref) {
        const verification = await chapa.verifyPayment(tx_ref);
        
        if (verification.status === "success" && verification.data.status === "success") {
          const payment = await storage.getPaymentByTxRef(tx_ref);
          if (payment) {
            await storage.updatePayment(payment.id, { 
              status: "success",
            });
            
            // Update sale status to paid
            await storage.updateSaleStatus(payment.saleId, "paid");
            
            // Send SMS notification after payment confirmed
            const confirmedSale = await storage.getSaleById(payment.saleId);
            
            if (confirmedSale?.customerPhone && process.env.GEEZSMS_API_KEY) {
              const merchant = await storage.getMerchant(confirmedSale.merchantId);
              geezsms.sendReceiptNotification(
                confirmedSale.customerPhone,
                confirmedSale.receiptNo,
                Number(confirmedSale.total),
                merchant?.businessName || "Merchant"
              ).catch(err => console.error("SMS notification failed:", err));
            }
            
            console.log(`Payment ${tx_ref} verified and sale marked as paid`);
          }
        }
      }
      
      res.json({ received: true });
    } catch (err) {
      console.error("Chapa callback error:", err);
      res.status(500).json({ error: "Callback processing failed" });
    }
  });

  // Verify Chapa payment manually
  app.get("/api/payments/chapa/verify/:txRef", async (req, res) => {
    try {
      const verification = await chapa.verifyPayment(req.params.txRef);
      res.json(verification);
    } catch (err) {
      res.status(400).json({ message: "Verification failed" });
    }
  });

  app.get(api.sales.list.path, async (req, res) => {
    const sales = await storage.getSales();
    res.json(sales);
  });

  // === Government Dashboard Stats ===
  app.get("/api/gov/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (err) {
      console.error("Error fetching stats:", err);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // === Verify ===
  app.get(api.receipts.verify.path, async (req, res) => {
    const sale = await storage.getSaleByReceipt(req.params.receiptNo);
    if (!sale) return res.json({ valid: false });
    
    const merchant = await storage.getMerchant(sale.merchantId);
    res.json({ valid: true, sale, merchant });
  });

  // Seed Data (if empty)
  const existingMerchants = await storage.getMerchants();
  if (existingMerchants.length === 0) {
    console.log("Seeding database...");
    const m1 = await storage.createMerchant({
      businessName: "Addis Electronics",
      tin: "123456789",
      phone: "+251911234567",
      email: "info@addiselec.com",
      address: "Bole Road",
      city: "Addis Ababa",
      region: "Addis Ababa",
      vatRegistered: true,
      vatRate: "0.15",
      status: "active"
    });

    await storage.createItem({
      merchantId: m1.id,
      name: "Samsung Galaxy S24",
      price: "120000",
      vatRate: "0.15",
      stockEnabled: true,
      stockQty: 10
    });
    
    await storage.createItem({
      merchantId: m1.id,
      name: "iPhone 15 Pro",
      price: "150000",
      vatRate: "0.15",
      stockEnabled: true,
      stockQty: 5
    });
  }

  return httpServer;
}
