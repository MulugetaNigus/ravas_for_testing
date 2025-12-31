import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, registerAuthRoutes, seedGovAdmin, isAuthenticated } from "./auth";
import * as chapa from "./services/chapa";
import * as twilioSms from "./services/twilio";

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
      
      // Send welcome SMS to merchant via Twilio
      if (merchant.phone) {
        twilioSms.sendSMS(
          merchant.phone,
          `Welcome to RAVAS! Your business "${merchant.businessName}" has been registered. TIN: ${merchant.tin}. You can now start using our VAT tax collection system.`
        ).then(() => {
          console.log(`Welcome SMS sent to merchant ${merchant.businessName}`);
        }).catch((smsErr) => {
          console.error("Failed to send welcome SMS:", smsErr);
        });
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

  app.post(api.items.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.items.create.input.parse(req.body);
      const item = await storage.createItem(input);
      
      // Log audit entry for item creation with authenticated user
      const userId = (req.session as any)?.userId;
      const { getUserById } = await import("./auth");
      const user = await getUserById(userId);
      const actorName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email : "Unknown";
      
      await storage.logAudit({
        merchantId: input.merchantId,
        action: "Item created",
        details: `${input.name} - Price: ${input.price} ETB, Stock: ${input.stockQty || 0}`,
        category: "inventory",
        actorName,
      });
      
      res.status(201).json(item);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.patch(api.items.update.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.items.update.input.parse(req.body);
      const item = await storage.updateItem(Number(req.params.id), input);
      
      // Log audit entry for item update with authenticated user
      if (item) {
        const userId = (req.session as any)?.userId;
        const { getUserById } = await import("./auth");
        const user = await getUserById(userId);
        const actorName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email : "Unknown";
        
        await storage.logAudit({
          merchantId: item.merchantId,
          action: "Item updated",
          details: `${item.name} - Price: ${item.price} ETB, Stock: ${item.stockQty || 0}`,
          category: "inventory",
          actorName,
        });
      }
      
      res.json(item);
    } catch (err) {
      res.status(404).json({ message: "Item not found" });
    }
  });

  app.delete(api.items.delete.path, isAuthenticated, async (req, res) => {
    try {
      const itemId = Number(req.params.id);
      const item = await storage.getItem(itemId);
      
      if (item) {
        const userId = (req.session as any)?.userId;
        const { getUserById } = await import("./auth");
        const user = await getUserById(userId);
        const actorName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email : "Unknown";
        
        await storage.logAudit({
          merchantId: item.merchantId,
          action: "Item deleted",
          details: `${item.name} removed from inventory`,
          category: "inventory",
          actorName,
        });
      }
      
      await storage.deleteItem(itemId);
      res.json({ success: true });
    } catch (err) {
      res.status(404).json({ message: "Item not found" });
    }
  });

  // === Sales ===
  app.post(api.sales.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.sales.create.input.parse(req.body);
      const result = await storage.createSale(input);
      
      // Log audit entry for sale creation with authenticated user
      const userId = (req.session as any)?.userId;
      const { getUserById } = await import("./auth");
      const user = await getUserById(userId);
      const actorName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email : "System";
      
      await storage.logAudit({
        merchantId: input.merchantId,
        action: "Sale created",
        details: `Receipt #${result.sale.receiptNo} - Total: ${result.sale.total} ETB (${input.paymentMethod})`,
        category: "sale",
        actorName,
      });
      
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

      // Send SMS immediately for cash payments (already confirmed) via Twilio
      if (input.paymentMethod === "cash" && input.customerPhone) {
        console.log("Sending SMS receipt for cash payment via Twilio...");
        const merchant = await storage.getMerchant(input.merchantId);
        const baseUrl = process.env.REPLIT_DEV_DOMAIN 
          ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
          : "http://localhost:5000";
        twilioSms.sendReceiptNotification(
          input.customerPhone,
          result.sale.receiptNo,
          Number(result.sale.total),
          merchant?.businessName || "Merchant",
          baseUrl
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
            
            // Send SMS notification after payment confirmed via Twilio
            const confirmedSale = await storage.getSaleById(payment.saleId);
            
            if (confirmedSale?.customerPhone) {
              const merchant = await storage.getMerchant(confirmedSale.merchantId);
              const baseUrl = process.env.REPLIT_DEV_DOMAIN 
                ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
                : "http://localhost:5000";
              twilioSms.sendReceiptNotification(
                confirmedSale.customerPhone,
                confirmedSale.receiptNo,
                Number(confirmedSale.total),
                merchant?.businessName || "Merchant",
                baseUrl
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

  // === Merchant Self-Registration ===
  const registrationSchema = z.object({
    businessName: z.string().min(1, "Business name is required"),
    tin: z.string().min(1, "TIN is required"),
    phone: z.string().min(1, "Phone is required"),
    email: z.string().email().optional().or(z.literal("")),
    address: z.string().optional(),
    city: z.string().optional(),
    region: z.string().optional(),
    subscriptionTier: z.enum(["small", "medium", "large"]).default("small"),
    ownerFirstName: z.string().optional(),
    ownerLastName: z.string().optional(),
    ownerEmail: z.string().email("Valid owner email is required"),
    ownerPassword: z.string().min(6, "Password must be at least 6 characters"),
  });

  app.post("/api/merchant/register", async (req, res) => {
    try {
      const validated = registrationSchema.safeParse(req.body);
      if (!validated.success) {
        return res.status(400).json({ message: validated.error.errors[0].message });
      }

      const { 
        businessName, tin, phone, email, address, city, region,
        subscriptionTier, ownerFirstName, ownerLastName, ownerEmail, ownerPassword 
      } = validated.data;

      // Check if TIN already exists
      const existingMerchants = await storage.getMerchants();
      if (existingMerchants.some(m => m.tin === tin)) {
        return res.status(400).json({ message: "TIN already registered" });
      }

      // Check if email already exists before creating anything
      const { createUser, getUserByEmail } = await import("./auth");
      const existingUser = await getUserByEmail(ownerEmail.toLowerCase());
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      // Get subscription amount based on tier
      const tierAmounts: Record<string, number> = { small: 100, medium: 500, large: 1000 };
      const subscriptionAmount = tierAmounts[subscriptionTier];

      // Create merchant with pending status
      const merchant = await storage.createMerchant({
        businessName,
        tin,
        phone,
        email: email || ownerEmail,
        address,
        city,
        region,
        status: "pending",
        subscriptionTier,
        subscriptionAmount: String(subscriptionAmount),
        subscriptionPaid: false,
      });

      // Create owner user account with merchantId
      await createUser({
        email: ownerEmail.toLowerCase(),
        password: ownerPassword,
        firstName: ownerFirstName || "",
        lastName: ownerLastName || "",
        phone: phone,
        merchantId: merchant.id,
        role: "merchant_owner",
      });

      // Initialize Chapa payment for subscription
      const protocol = req.protocol;
      const host = req.get("host");
      const txRef = `SUB-${merchant.id}-${Date.now()}`;
      
      let paymentUrl: string | undefined;
      try {
        const chapaResponse = await chapa.initializePayment({
          amount: subscriptionAmount,
          email: ownerEmail,
          txRef: txRef,
          callbackUrl: `${protocol}://${host}/api/subscription/callback`,
          returnUrl: `${protocol}://${host}/payment-success`,
          firstName: ownerFirstName || businessName,
          lastName: ownerLastName || "",
        });

        if (chapaResponse.status === "success") {
          paymentUrl = chapaResponse.data.checkout_url;
          await storage.updateMerchant(merchant.id, {
            subscriptionTxRef: txRef,
          });
        }
      } catch (chapaError) {
        console.error("Chapa initialization failed:", chapaError);
      }

      res.status(201).json({ 
        merchantId: merchant.id, 
        paymentUrl,
        message: paymentUrl ? undefined : "Registration submitted. Please complete payment." 
      });
    } catch (err) {
      console.error("Merchant registration error:", err);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  // Subscription payment callback
  app.post("/api/subscription/callback", async (req, res) => {
    try {
      const { tx_ref, status } = req.body;
      console.log("Subscription callback:", { tx_ref, status });

      if (status === "success" && tx_ref?.startsWith("SUB-")) {
        const verification = await chapa.verifyPayment(tx_ref);
        
        if (verification.status === "success" && verification.data.status === "success") {
          const merchantId = parseInt(tx_ref.split("-")[1]);
          await storage.updateMerchant(merchantId, {
            subscriptionPaid: true,
          });
          console.log(`Subscription payment confirmed for merchant ${merchantId}`);
        }
      }
      
      res.json({ received: true });
    } catch (err) {
      console.error("Subscription callback error:", err);
      res.status(500).json({ error: "Callback failed" });
    }
  });

  // === Government Merchant Approval ===
  app.post("/api/merchants/:id/approve", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any)?.userRole;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied. Government admin only." });
      }

      const merchantId = Number(req.params.id);
      if (isNaN(merchantId)) {
        return res.status(400).json({ message: "Invalid merchant ID" });
      }

      const merchant = await storage.getMerchant(merchantId);
      
      if (!merchant) {
        return res.status(404).json({ message: "Merchant not found" });
      }

      if (merchant.status === "active") {
        return res.status(400).json({ message: "Merchant is already approved" });
      }

      const updated = await storage.updateMerchant(merchantId, {
        status: "active",
        approvedAt: new Date(),
      } as any);

      // Log audit entry for approval
      await storage.logAudit({
        merchantId: merchantId,
        action: "Merchant approved",
        details: `${merchant.businessName} (TIN: ${merchant.tin}) approved by government admin`,
        category: "approval",
        actorName: "Government Admin",
      });

      // Send approval SMS
      if (merchant.phone) {
        const protocol = req.protocol;
        const host = req.get("host");
        const loginUrl = `${protocol}://${host}`;
        
        twilioSms.sendSMS(
          merchant.phone,
          `Congratulations! Your RAVAS merchant account "${merchant.businessName}" has been approved. You can now login at ${loginUrl} and start using the VAT e-receipt system.`
        ).then(() => {
          console.log(`Approval SMS sent to ${merchant.businessName}`);
        }).catch((err) => {
          console.error("Failed to send approval SMS:", err);
        });
      }

      res.json(updated);
    } catch (err) {
      console.error("Approval error:", err);
      res.status(500).json({ message: "Approval failed" });
    }
  });

  const rejectionSchema = z.object({
    reason: z.string().min(1, "Rejection reason is required").max(500),
  });

  app.post("/api/merchants/:id/reject", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any)?.userRole;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied. Government admin only." });
      }

      const merchantId = Number(req.params.id);
      if (isNaN(merchantId)) {
        return res.status(400).json({ message: "Invalid merchant ID" });
      }

      const validated = rejectionSchema.safeParse(req.body);
      if (!validated.success) {
        return res.status(400).json({ message: validated.error.errors[0].message });
      }

      const { reason } = validated.data;
      
      const merchant = await storage.getMerchant(merchantId);
      if (!merchant) {
        return res.status(404).json({ message: "Merchant not found" });
      }

      if (merchant.status === "rejected") {
        return res.status(400).json({ message: "Merchant is already rejected" });
      }

      const updated = await storage.updateMerchant(merchantId, {
        status: "rejected",
        rejectionReason: reason,
      });

      // Log audit entry for rejection
      await storage.logAudit({
        merchantId: merchantId,
        action: "Merchant rejected",
        details: `${merchant.businessName} (TIN: ${merchant.tin}) rejected. Reason: ${reason}`,
        category: "approval",
        actorName: "Government Admin",
      });

      // Send rejection SMS
      if (merchant.phone) {
        twilioSms.sendSMS(
          merchant.phone,
          `Your RAVAS merchant registration for "${merchant.businessName}" was not approved. Reason: ${reason}. Please contact support for more information.`
        ).then(() => {
          console.log(`Rejection SMS sent to ${merchant.businessName}`);
        }).catch((err) => {
          console.error("Failed to send rejection SMS:", err);
        });
      }

      res.json(updated);
    } catch (err) {
      console.error("Rejection error:", err);
      res.status(500).json({ message: "Rejection failed" });
    }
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

  // === Audit Logs ===
  const auditLogCategories = ["sale", "inventory", "auth", "approval", "payment", "system", "general"];
  
  // Merchant audit logs - scoped to their own merchant
  app.get("/api/merchant/audit-logs", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      const { getUserById } = await import("./auth");
      const user = await getUserById(userId);
      
      if (!user?.merchantId) {
        return res.status(403).json({ message: "No merchant access" });
      }

      const { category, startDate, endDate, limit, offset } = req.query;
      
      const filters: any = {
        merchantId: user.merchantId,
        limit: Math.min(Number(limit) || 50, 100),
        offset: Number(offset) || 0,
      };

      if (category) {
        filters.category = (category as string).split(",").filter(c => auditLogCategories.includes(c));
      }
      
      if (startDate) {
        filters.startDate = new Date(startDate as string);
      }
      
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        filters.endDate = end;
      }

      const [logs, total] = await Promise.all([
        storage.getAuditLogs(filters),
        storage.getAuditLogCount(filters),
      ]);

      res.json({ logs, total, categories: auditLogCategories });
    } catch (err) {
      console.error("Merchant audit log error:", err);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // Government audit logs - access to all merchants
  app.get("/api/gov/audit-logs", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any)?.userRole;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const { merchantId, category, startDate, endDate, limit, offset } = req.query;
      
      const filters: any = {
        limit: Math.min(Number(limit) || 50, 100),
        offset: Number(offset) || 0,
      };

      if (merchantId && merchantId !== "all") {
        filters.merchantId = Number(merchantId);
      }

      if (category) {
        filters.category = (category as string).split(",").filter(c => auditLogCategories.includes(c));
      }
      
      if (startDate) {
        filters.startDate = new Date(startDate as string);
      }
      
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        filters.endDate = end;
      }

      const [logs, total] = await Promise.all([
        storage.getAuditLogs(filters),
        storage.getAuditLogCount(filters),
      ]);

      res.json({ logs, total, categories: auditLogCategories });
    } catch (err) {
      console.error("Gov audit log error:", err);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // === Government Reports - VAT Lookup ===
  const vatLookupSchema = z.object({
    tin: z.string().min(1, "TIN is required"),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)").optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)").optional(),
  });

  app.get("/api/gov/vat-lookup", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any)?.userRole;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const parseResult = vatLookupSchema.safeParse(req.query);
      if (!parseResult.success) {
        return res.status(400).json({ message: parseResult.error.errors[0].message });
      }

      const { tin, startDate, endDate } = parseResult.data;
      const query: { tin: string; startDate?: Date; endDate?: Date } = {
        tin: tin.trim()
      };
      
      if (startDate) {
        const start = new Date(startDate + "T00:00:00.000Z");
        if (!isNaN(start.getTime())) {
          query.startDate = start;
        }
      }
      if (endDate) {
        const end = new Date(endDate + "T23:59:59.999Z");
        if (!isNaN(end.getTime())) {
          query.endDate = end;
        }
      }

      const result = await storage.getMerchantVatSummary(query);
      
      if (!result) {
        return res.status(404).json({ message: "No merchant found with the provided details" });
      }

      res.json(result);
    } catch (err) {
      console.error("VAT lookup error:", err);
      res.status(500).json({ message: "Failed to lookup VAT information" });
    }
  });

  // === Government Settings - Credentials Management ===
  app.get("/api/gov/settings/credentials", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any)?.userRole;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const settings = await storage.getSystemSettings();
      const settingsMap = new Map(settings.map(s => [s.key, s.value]));

      res.json({
        chapa: {
          secretKey: settingsMap.has("CHAPA_SECRET_KEY") || !!process.env.CHAPA_SECRET_KEY,
          publicKey: settingsMap.has("CHAPA_PUBLIC_KEY") || !!process.env.CHAPA_PUBLIC_KEY,
          webhookSecret: settingsMap.has("CHAPA_WEBHOOK_SECRET") || !!process.env.CHAPA_WEBHOOK_SECRET,
          encryptionKey: settingsMap.has("CHAPA_ENCRYPTION_KEY") || !!process.env.CHAPA_ENCRYPTION_KEY,
        },
        twilio: {
          accountSid: settingsMap.has("TWILIO_ACCOUNT_SID") || !!process.env.TWILIO_ACCOUNT_SID,
          authToken: settingsMap.has("TWILIO_AUTH_TOKEN") || !!process.env.TWILIO_AUTH_TOKEN,
          phoneNumber: settingsMap.has("TWILIO_PHONE_NUMBER") || !!process.env.TWILIO_PHONE_NUMBER,
        },
        geezsms: {
          apiKey: settingsMap.has("GEEZSMS_API_KEY") || !!process.env.GEEZSMS_API_KEY,
          senderId: settingsMap.has("GEEZSMS_SENDER_ID") || !!process.env.GEEZSMS_SENDER_ID,
        },
      });
    } catch (err) {
      console.error("Credentials status error:", err);
      res.status(500).json({ message: "Failed to fetch credentials status" });
    }
  });

  app.post("/api/gov/settings/chapa", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any)?.userRole;
      const userId = (req.session as any)?.userId;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const { secretKey, publicKey, webhookSecret, encryptionKey } = req.body;

      if (secretKey) await storage.setSystemSetting("CHAPA_SECRET_KEY", secretKey, "chapa", userId);
      if (publicKey) await storage.setSystemSetting("CHAPA_PUBLIC_KEY", publicKey, "chapa", userId);
      if (webhookSecret) await storage.setSystemSetting("CHAPA_WEBHOOK_SECRET", webhookSecret, "chapa", userId);
      if (encryptionKey) await storage.setSystemSetting("CHAPA_ENCRYPTION_KEY", encryptionKey, "chapa", userId);

      await storage.logAudit({
        actorId: userId,
        action: "update_chapa_credentials",
        category: "settings",
        entityType: "system_settings",
        details: { updated: Object.keys(req.body).filter(k => req.body[k]) },
      });

      res.json({ success: true });
    } catch (err) {
      console.error("Chapa settings error:", err);
      res.status(500).json({ message: "Failed to update Chapa settings" });
    }
  });

  app.post("/api/gov/settings/twilio", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any)?.userRole;
      const userId = (req.session as any)?.userId;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const { accountSid, authToken, phoneNumber } = req.body;

      if (accountSid) await storage.setSystemSetting("TWILIO_ACCOUNT_SID", accountSid, "twilio", userId);
      if (authToken) await storage.setSystemSetting("TWILIO_AUTH_TOKEN", authToken, "twilio", userId);
      if (phoneNumber) await storage.setSystemSetting("TWILIO_PHONE_NUMBER", phoneNumber, "twilio", userId);

      await storage.logAudit({
        actorId: userId,
        action: "update_twilio_credentials",
        category: "settings",
        entityType: "system_settings",
        details: { updated: Object.keys(req.body).filter(k => req.body[k]) },
      });

      res.json({ success: true });
    } catch (err) {
      console.error("Twilio settings error:", err);
      res.status(500).json({ message: "Failed to update Twilio settings" });
    }
  });

  app.post("/api/gov/settings/geezsms", isAuthenticated, async (req, res) => {
    try {
      const userRole = (req.session as any)?.userRole;
      const userId = (req.session as any)?.userId;
      if (userRole !== "gov_admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const { apiKey, senderId } = req.body;

      if (apiKey) await storage.setSystemSetting("GEEZSMS_API_KEY", apiKey, "geezsms", userId);
      if (senderId) await storage.setSystemSetting("GEEZSMS_SENDER_ID", senderId, "geezsms", userId);

      await storage.logAudit({
        actorId: userId,
        action: "update_geezsms_credentials",
        category: "settings",
        entityType: "system_settings",
        details: { updated: Object.keys(req.body).filter(k => req.body[k]) },
      });

      res.json({ success: true });
    } catch (err) {
      console.error("GeezSMS settings error:", err);
      res.status(500).json({ message: "Failed to update GeezSMS settings" });
    }
  });

  // === Platform Owner Admin ===
  app.get("/api/platform/stats", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      const { getUserById } = await import("./auth");
      const user = await getUserById(userId);
      
      if (!user || user.role !== "platform_owner") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const stats = await storage.getSubscriptionStats();
      res.json(stats);
    } catch (err) {
      console.error("Platform stats error:", err);
      res.status(500).json({ message: "Failed to fetch platform stats" });
    }
  });

  app.get("/api/platform/merchants", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      const { getUserById } = await import("./auth");
      const user = await getUserById(userId);
      
      if (!user || user.role !== "platform_owner") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const merchants = await storage.getMerchants();
      res.json(merchants);
    } catch (err) {
      console.error("Platform merchants error:", err);
      res.status(500).json({ message: "Failed to fetch merchants" });
    }
  });

  // Manual cash subscription renewal
  app.post("/api/platform/renew-subscription", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any)?.userId;
      const { getUserById } = await import("./auth");
      const user = await getUserById(userId);
      
      if (!user || user.role !== "platform_owner") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { merchantId, tier, amount, notes } = req.body;
      
      if (!merchantId || !tier || !amount) {
        return res.status(400).json({ message: "merchantId, tier, and amount are required" });
      }
      
      const merchant = await storage.getMerchant(Number(merchantId));
      if (!merchant) {
        return res.status(404).json({ message: "Merchant not found" });
      }
      
      // Calculate subscription period (1 year)
      const periodStart = new Date();
      const periodEnd = new Date();
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
      
      // Record the payment
      await storage.createSubscriptionPayment({
        merchantId: Number(merchantId),
        tier,
        amount: String(amount),
        paymentMethod: "cash",
        collectedBy: userId,
        periodStart,
        periodEnd,
      });
      
      // Update merchant subscription status
      await storage.updateMerchant(Number(merchantId), {
        subscriptionTier: tier,
        subscriptionAmount: String(amount),
        subscriptionPaid: true,
        subscriptionExpiresAt: periodEnd,
      });
      
      // Log the action
      const actorName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email;
      await storage.logAudit({
        actorId: userId,
        actorName,
        merchantId: Number(merchantId),
        action: "Subscription renewed (cash)",
        category: "payment",
        entityType: "merchant",
        entityId: String(merchantId),
        details: { tier, amount, notes, collectedBy: actorName },
      });
      
      res.json({ success: true, message: "Subscription renewed successfully" });
    } catch (err) {
      console.error("Manual renewal error:", err);
      res.status(500).json({ message: "Failed to renew subscription" });
    }
  });

  // === Verify ===
  app.get(api.receipts.verify.path, async (req, res) => {
    const sale = await storage.getSaleByReceipt(req.params.receiptNo);
    if (!sale) return res.json({ valid: false });
    
    const merchant = await storage.getMerchant(sale.merchantId);
    const lines = await storage.getSaleLines(sale.id);
    res.json({ valid: true, sale, merchant, lines });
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
      status: "active",
      subscriptionTier: "medium",
      subscriptionAmount: "500",
      subscriptionPaid: true,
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
