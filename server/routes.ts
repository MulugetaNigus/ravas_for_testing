import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, seedGovAdmin } from "./auth";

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
      
      // Mock Chapa payment URL if needed
      let paymentUrl = undefined;
      if (input.paymentMethod === "chapa") {
        paymentUrl = `https://checkout.chapa.co/checkout/payment/${result.payment.id}`; // Mock URL
      }

      // Mock PDF Generation Task (async)
      // setTimeout(() => generatePDF(result.sale.id), 1000);

      // Mock SMS Task (async)
      // setTimeout(() => sendSMS(result.sale.customerPhone, result.sale.receiptNo), 1000);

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

  app.get(api.sales.list.path, async (req, res) => {
    const sales = await storage.getSales();
    res.json(sales);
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
