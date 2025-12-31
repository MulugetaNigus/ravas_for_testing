import { pgTable, text, serial, integer, boolean, timestamp, numeric, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";

export * from "./models/auth";

// === TABLE DEFINITIONS ===

export const merchants = pgTable("merchants", {
  id: serial("id").primaryKey(),
  businessName: text("business_name").notNull(),
  tin: text("tin").notNull().unique(), // Taxpayer ID
  licenseNo: text("license_no"),
  phone: text("phone").notNull(),
  email: text("email"),
  address: text("address"),
  region: text("region"),
  city: text("city"),
  vatRegistered: boolean("vat_registered").default(true),
  vatRate: numeric("vat_rate").default("0.15"), // 15%
  status: text("status").default("pending"), // pending, active, suspended, rejected
  subscriptionTier: text("subscription_tier").default("small"), // small, medium, large
  subscriptionAmount: numeric("subscription_amount").default("100"), // Annual fee in Birr
  subscriptionPaid: boolean("subscription_paid").default(false),
  subscriptionTxRef: text("subscription_tx_ref"),
  subscriptionExpiresAt: timestamp("subscription_expires_at"),
  rejectionReason: text("rejection_reason"),
  approvedAt: timestamp("approved_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  merchantId: integer("merchant_id").notNull(),
  name: text("name").notNull(),
  color: text("color").default("#617be7"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  merchantId: integer("merchant_id").notNull(),
  categoryId: integer("category_id"),
  type: text("type").default("product"), // product, service
  name: text("name").notNull(),
  sku: text("sku"),
  price: numeric("price").notNull(),
  vatRate: numeric("vat_rate").default("0.15"),
  stockEnabled: boolean("stock_enabled").default(true),
  stockQty: integer("stock_qty").default(0),
  isActive: boolean("is_active").default(true),
});

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  merchantId: integer("merchant_id").notNull(),
  cashierId: text("cashier_id"), // Refers to users.id (varchar)
  customerPhone: text("customer_phone"),
  receiptNo: text("receipt_no").notNull().unique(),
  status: text("status").default("paid"), // paid, pending, void, refund_requested
  paymentMethod: text("payment_method").default("cash"), // cash, chapa
  subtotal: numeric("subtotal").notNull(),
  vatTotal: numeric("vat_total").notNull(),
  total: numeric("total").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const saleLines = pgTable("sale_lines", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull(),
  itemId: integer("item_id"), // Nullable for custom items
  description: text("description").notNull(),
  qty: integer("qty").notNull(),
  unitPrice: numeric("unit_price").notNull(),
  vatRate: numeric("vat_rate").notNull(),
  lineTotal: numeric("line_total").notNull(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull(),
  provider: text("provider").default("cash"), // cash, chapa
  amount: numeric("amount").notNull(),
  status: text("status").default("success"), // initiated, success, failed
  providerTxRef: text("provider_tx_ref"),
  paidAt: timestamp("paid_at").defaultNow(),
});

export const receiptDocuments = pgTable("receipt_documents", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull(),
  pdfUrl: text("pdf_url"),
  shortCode: text("short_code").unique(),
  generatedAt: timestamp("generated_at").defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  actorId: text("actor_id"), // users.id
  actorName: text("actor_name"),
  merchantId: integer("merchant_id"),
  action: text("action").notNull(),
  category: text("category").notNull().default("general"), // sale, inventory, auth, approval, payment, system
  entityType: text("entity_type"),
  entityId: text("entity_id"),
  details: jsonb("details"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

// Subscription payments for tracking payment history
export const subscriptionPayments = pgTable("subscription_payments", {
  id: serial("id").primaryKey(),
  merchantId: integer("merchant_id").notNull(),
  tier: text("tier").notNull(), // small, medium, large
  amount: numeric("amount").notNull(),
  paymentMethod: text("payment_method").notNull(), // cash, chapa
  collectedBy: text("collected_by"), // user id of collector (for cash)
  txRef: text("tx_ref"),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export type SubscriptionPayment = typeof subscriptionPayments.$inferSelect;
export type InsertSubscriptionPayment = typeof subscriptionPayments.$inferInsert;

// === RELATIONS ===
export const merchantsRelations = relations(merchants, ({ many }) => ({
  items: many(items),
  sales: many(sales),
  users: many(users), // Users belong to merchants
}));

export const usersRelations = relations(users, ({ one }) => ({
  merchant: one(merchants, {
    fields: [users.merchantId],
    references: [merchants.id],
  }),
}));

export const salesRelations = relations(sales, ({ one, many }) => ({
  merchant: one(merchants, {
    fields: [sales.merchantId],
    references: [merchants.id],
  }),
  lines: many(saleLines),
  payments: many(payments),
  receipt: one(receiptDocuments, {
    fields: [sales.id],
    references: [receiptDocuments.saleId],
  }),
}));

export const saleLinesRelations = relations(saleLines, ({ one }) => ({
  sale: one(sales, {
    fields: [saleLines.saleId],
    references: [sales.id],
  }),
  item: one(items, {
    fields: [saleLines.itemId],
    references: [items.id],
  }),
}));

// === ZOD SCHEMAS ===
export const insertMerchantSchema = createInsertSchema(merchants).omit({ id: true, approvedAt: true, createdAt: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true, createdAt: true });
export const insertItemSchema = createInsertSchema(items).omit({ id: true });
export const insertSaleSchema = createInsertSchema(sales).omit({ id: true, createdAt: true });
export const insertSaleLineSchema = createInsertSchema(saleLines).omit({ id: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, paidAt: true });

// === TYPES ===
export type Merchant = typeof merchants.$inferSelect;
export type InsertMerchant = z.infer<typeof insertMerchantSchema>;

export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;

export type Item = typeof items.$inferSelect;
export type InsertItem = z.infer<typeof insertItemSchema>;

export type Sale = typeof sales.$inferSelect;
export type InsertSale = z.infer<typeof insertSaleSchema>;

export type SaleLine = typeof saleLines.$inferSelect;
export type InsertSaleLine = z.infer<typeof insertSaleLineSchema>;

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;

export type ReceiptDocument = typeof receiptDocuments.$inferSelect;

// Request Types
export type CreateSaleRequest = {
  merchantId: number;
  cashierId: string;
  customerPhone?: string;
  customerEmail?: string;
  customerName?: string;
  paymentMethod: "cash" | "chapa";
  lines: {
    itemId?: number;
    description: string;
    qty: number;
    unitPrice: number;
    vatRate: number;
  }[];
};

export type VerifyPaymentRequest = {
  tx_ref: string;
  status: "success" | "failed";
};

// === System Settings ===
export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  category: text("category").notNull(), // chapa, twilio, geezsms
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: text("updated_by"),
});

export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({ id: true, updatedAt: true });
export type SystemSetting = typeof systemSettings.$inferSelect;
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
