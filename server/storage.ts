import { db } from "./db";
import {
  users, merchants, items, sales, saleLines, payments, receiptDocuments, auditLogs, categories, subscriptionPayments, systemSettings,
  type Merchant, type InsertMerchant,
  type Category, type InsertCategory,
  type Item, type InsertItem,
  type Sale, type InsertSale,
  type SaleLine, type InsertSaleLine,
  type Payment, type InsertPayment,
  type CreateSaleRequest,
  type AuditLog, type InsertAuditLog,
  type SubscriptionPayment, type InsertSubscriptionPayment
} from "@shared/schema";
import { eq, desc, and, gte, lte, inArray, SQL, sql, count, sum } from "drizzle-orm";

export interface IStorage {
  // Merchants
  getMerchants(): Promise<Merchant[]>;
  getMerchant(id: number): Promise<Merchant | undefined>;
  createMerchant(merchant: InsertMerchant): Promise<Merchant>;
  updateMerchant(id: number, updates: Partial<InsertMerchant>): Promise<Merchant>;

  // Categories
  getCategories(merchantId: number): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;
  deleteCategory(id: number): Promise<void>;

  // Items
  getItems(merchantId: number): Promise<Item[]>;
  getItem(id: number): Promise<Item | undefined>;
  createItem(item: InsertItem): Promise<Item>;
  updateItem(id: number, updates: Partial<InsertItem>): Promise<Item>;
  deleteItem(id: number): Promise<void>;

  // Sales
  createSale(data: CreateSaleRequest): Promise<{ sale: Sale; lines: SaleLine[]; payment: Payment }>;
  getSales(merchantId?: number): Promise<Sale[]>;
  getSaleById(id: number): Promise<Sale | undefined>;
  getSaleByReceipt(receiptNo: string): Promise<Sale | undefined>;
  getSaleLines(saleId: number): Promise<SaleLine[]>;
  
  // Payments
  getPaymentByTxRef(txRef: string): Promise<Payment | undefined>;
  updatePayment(id: number, updates: Partial<InsertPayment>): Promise<Payment>;
  updateSaleStatus(id: number, status: string): Promise<Sale>;
  
  // Dashboard Stats
  getDashboardStats(): Promise<{
    totalMerchants: number;
    activeMerchants: number;
    totalSales: number;
    totalRevenue: number;
    totalVatCollected: number;
    todaySales: number;
    todayRevenue: number;
    todayVat: number;
    recentSales: any[];
    topMerchants: any[];
    monthlyStats: any[];
  }>;
  
  // Audits
  logAudit(log: InsertAuditLog): Promise<void>;
  getAuditLogs(filters: {
    merchantId?: number;
    category?: string[];
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[]>;
  getAuditLogCount(filters: {
    merchantId?: number;
    category?: string[];
    startDate?: Date;
    endDate?: Date;
  }): Promise<number>;

  // Platform Owner - Subscription Stats
  getSubscriptionStats(): Promise<{
    totalIncome: number;
    incomeByTier: { tier: string; amount: number; count: number }[];
    usersByTier: { tier: string; count: number }[];
    totalUsers: number;
    recentPayments: SubscriptionPayment[];
  }>;
  
  // Subscription Payments
  createSubscriptionPayment(payment: InsertSubscriptionPayment): Promise<SubscriptionPayment>;
  getSubscriptionPayments(merchantId?: number): Promise<SubscriptionPayment[]>;

  // System Settings
  getSystemSettings(category?: string): Promise<{ key: string; value: string; category: string }[]>;
  setSystemSetting(key: string, value: string, category: string, updatedBy?: string): Promise<void>;

  // Government Reports - VAT Lookup
  getMerchantVatSummary(query: { tin: string; startDate?: Date; endDate?: Date }): Promise<{
    merchant: Merchant | null;
    totalVatCollected: number;
    totalPurchases: number;
    totalSales: number;
    balance: number;
    balanceType: "surplus" | "deficit" | "neutral";
    salesCount: number;
  } | null>;
}

export class DatabaseStorage implements IStorage {
  async getMerchants(): Promise<Merchant[]> {
    return await db.select().from(merchants).orderBy(desc(merchants.createdAt));
  }

  async getMerchant(id: number): Promise<Merchant | undefined> {
    const [merchant] = await db.select().from(merchants).where(eq(merchants.id, id));
    return merchant;
  }

  async createMerchant(merchant: InsertMerchant): Promise<Merchant> {
    const [newMerchant] = await db.insert(merchants).values(merchant).returning();
    return newMerchant;
  }

  async updateMerchant(id: number, updates: Partial<InsertMerchant>): Promise<Merchant> {
    const [updated] = await db.update(merchants).set(updates).where(eq(merchants.id, id)).returning();
    return updated;
  }

  async getItems(merchantId: number): Promise<Item[]> {
    return await db.select().from(items).where(eq(items.merchantId, merchantId));
  }

  async getItem(id: number): Promise<Item | undefined> {
    const [item] = await db.select().from(items).where(eq(items.id, id));
    return item;
  }

  async createItem(item: InsertItem): Promise<Item> {
    const [newItem] = await db.insert(items).values(item).returning();
    return newItem;
  }

  async updateItem(id: number, updates: Partial<InsertItem>): Promise<Item> {
    const [updated] = await db.update(items).set(updates).where(eq(items.id, id)).returning();
    return updated;
  }

  async deleteItem(id: number): Promise<void> {
    await db.delete(items).where(eq(items.id, id));
  }

  async getCategories(merchantId: number): Promise<Category[]> {
    return await db.select().from(categories).where(eq(categories.merchantId, merchantId)).orderBy(categories.name);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async deleteCategory(id: number): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  async createSale(data: CreateSaleRequest): Promise<{ sale: Sale; lines: SaleLine[]; payment: Payment }> {
    return await db.transaction(async (tx) => {
      // 1. Calculate totals
      let subtotal = 0;
      let vatTotal = 0;
      
      const linesData = data.lines.map(line => {
        const lineSubtotal = line.qty * line.unitPrice;
        const lineVat = lineSubtotal * line.vatRate;
        const lineTotal = lineSubtotal + lineVat;
        
        subtotal += lineSubtotal;
        vatTotal += lineVat;
        
        return {
          ...line,
          saleId: 0, // Placeholder
          lineTotal: lineTotal.toString(), // Store as string for numeric
          unitPrice: line.unitPrice.toString(),
          vatRate: line.vatRate.toString(),
        };
      });

      const total = subtotal + vatTotal;

      // 2. Create Sale
      // Generate Receipt No: RVS-{MERCHANT}-{DATE}-{SEQ} (Simplified with random suffix for speed)
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const receiptNo = `RVS-${data.merchantId}-${dateStr}-${Math.floor(Math.random() * 10000)}`;

      const [sale] = await tx.insert(sales).values({
        merchantId: data.merchantId,
        cashierId: data.cashierId,
        customerPhone: data.customerPhone,
        receiptNo,
        status: data.paymentMethod === "chapa" ? "pending" : "paid", // Pending if Chapa
        paymentMethod: data.paymentMethod,
        subtotal: subtotal.toString(),
        vatTotal: vatTotal.toString(),
        total: total.toString(),
      }).returning();

      // 3. Create Lines
      const createdLines = [];
      for (const line of linesData) {
        const [l] = await tx.insert(saleLines).values({
          ...line,
          saleId: sale.id,
        }).returning();
        createdLines.push(l);
        
        // Decrement stock if item exists
        if (line.itemId) {
          // logic to decrement stock would go here
        }
      }

      // 4. Create Payment Record
      const [payment] = await tx.insert(payments).values({
        saleId: sale.id,
        provider: data.paymentMethod,
        amount: total.toString(),
        status: data.paymentMethod === "chapa" ? "initiated" : "success",
      }).returning();

      return { sale, lines: createdLines, payment };
    });
  }

  async getSales(merchantId?: number): Promise<Sale[]> {
    if (merchantId) {
      return await db.select().from(sales).where(eq(sales.merchantId, merchantId)).orderBy(desc(sales.createdAt));
    }
    return await db.select().from(sales).orderBy(desc(sales.createdAt));
  }

  async getSaleById(id: number): Promise<Sale | undefined> {
    const [sale] = await db.select().from(sales).where(eq(sales.id, id));
    return sale;
  }

  async getSaleByReceipt(receiptNo: string): Promise<Sale | undefined> {
    const [sale] = await db.select().from(sales).where(eq(sales.receiptNo, receiptNo));
    return sale;
  }

  async getSaleLines(saleId: number): Promise<SaleLine[]> {
    return await db.select().from(saleLines).where(eq(saleLines.saleId, saleId));
  }

  async logAudit(log: InsertAuditLog): Promise<void> {
    await db.insert(auditLogs).values(log);
  }

  async getAuditLogs(filters: {
    merchantId?: number;
    category?: string[];
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[]> {
    const conditions: SQL[] = [];
    
    if (filters.merchantId !== undefined) {
      conditions.push(eq(auditLogs.merchantId, filters.merchantId));
    }
    
    if (filters.category && filters.category.length > 0) {
      conditions.push(inArray(auditLogs.category, filters.category));
    }
    
    if (filters.startDate) {
      conditions.push(gte(auditLogs.createdAt, filters.startDate));
    }
    
    if (filters.endDate) {
      conditions.push(lte(auditLogs.createdAt, filters.endDate));
    }
    
    const query = db.select().from(auditLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(auditLogs.createdAt))
      .limit(filters.limit || 100)
      .offset(filters.offset || 0);
    
    return await query;
  }

  async getAuditLogCount(filters: {
    merchantId?: number;
    category?: string[];
    startDate?: Date;
    endDate?: Date;
  }): Promise<number> {
    const conditions: SQL[] = [];
    
    if (filters.merchantId !== undefined) {
      conditions.push(eq(auditLogs.merchantId, filters.merchantId));
    }
    
    if (filters.category && filters.category.length > 0) {
      conditions.push(inArray(auditLogs.category, filters.category));
    }
    
    if (filters.startDate) {
      conditions.push(gte(auditLogs.createdAt, filters.startDate));
    }
    
    if (filters.endDate) {
      conditions.push(lte(auditLogs.createdAt, filters.endDate));
    }
    
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(auditLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    
    return Number(result[0]?.count || 0);
  }

  async getPaymentByTxRef(txRef: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.providerTxRef, txRef));
    return payment;
  }

  async updatePayment(id: number, updates: Partial<InsertPayment>): Promise<Payment> {
    const [updated] = await db.update(payments).set(updates).where(eq(payments.id, id)).returning();
    return updated;
  }

  async updateSaleStatus(id: number, status: string): Promise<Sale> {
    const [updated] = await db.update(sales).set({ 
      status,
    }).where(eq(sales.id, id)).returning();
    return updated;
  }

  async getDashboardStats() {
    const allMerchants = await db.select().from(merchants);
    const activeMerchants = allMerchants.filter(m => m.status === "active");
    
    const allSales = await db.select().from(sales).orderBy(desc(sales.createdAt));
    const paidSales = allSales.filter(s => s.status === "paid");
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaysSales = paidSales.filter(s => s.createdAt && new Date(s.createdAt) >= today);
    
    const totalRevenue = paidSales.reduce((sum, s) => sum + Number(s.total || 0), 0);
    const totalVatCollected = paidSales.reduce((sum, s) => sum + Number(s.vatTotal || 0), 0);
    const todayRevenue = todaysSales.reduce((sum, s) => sum + Number(s.total || 0), 0);
    const todayVat = todaysSales.reduce((sum, s) => sum + Number(s.vatTotal || 0), 0);
    
    const recentSales = await Promise.all(
      allSales.slice(0, 10).map(async (sale) => {
        const merchant = await this.getMerchant(sale.merchantId);
        return {
          ...sale,
          merchantName: merchant?.businessName || "Unknown",
        };
      })
    );
    
    const merchantSalesMap = new Map<number, { merchantId: number; name: string; totalSales: number; totalVat: number }>();
    for (const sale of paidSales) {
      const existing = merchantSalesMap.get(sale.merchantId);
      if (existing) {
        existing.totalSales += Number(sale.total || 0);
        existing.totalVat += Number(sale.vatTotal || 0);
      } else {
        const merchant = allMerchants.find(m => m.id === sale.merchantId);
        merchantSalesMap.set(sale.merchantId, {
          merchantId: sale.merchantId,
          name: merchant?.businessName || "Unknown",
          totalSales: Number(sale.total || 0),
          totalVat: Number(sale.vatTotal || 0),
        });
      }
    }
    const topMerchants = Array.from(merchantSalesMap.values())
      .sort((a, b) => b.totalVat - a.totalVat)
      .slice(0, 5);
    
    const monthlyStats: { month: string; revenue: number; vat: number }[] = [];
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      last6Months.push({ year: date.getFullYear(), month: date.getMonth() });
    }
    
    for (const { year, month } of last6Months) {
      const monthSales = paidSales.filter(s => {
        if (!s.createdAt) return false;
        const d = new Date(s.createdAt);
        return d.getFullYear() === year && d.getMonth() === month;
      });
      const monthName = new Date(year, month).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      monthlyStats.push({
        month: monthName,
        revenue: monthSales.reduce((sum, s) => sum + Number(s.total || 0), 0),
        vat: monthSales.reduce((sum, s) => sum + Number(s.vatTotal || 0), 0),
      });
    }
    
    return {
      totalMerchants: allMerchants.length,
      activeMerchants: activeMerchants.length,
      totalSales: paidSales.length,
      totalRevenue,
      totalVatCollected,
      todaySales: todaysSales.length,
      todayRevenue,
      todayVat,
      recentSales,
      topMerchants,
      monthlyStats,
    };
  }

  // Platform Owner - Subscription Stats
  async getSubscriptionStats(): Promise<{
    totalIncome: number;
    incomeByTier: { tier: string; amount: number; count: number }[];
    usersByTier: { tier: string; count: number }[];
    totalUsers: number;
    recentPayments: SubscriptionPayment[];
  }> {
    // Get all merchants with paid subscriptions
    const allMerchants = await db.select().from(merchants);
    const paidMerchants = allMerchants.filter(m => m.subscriptionPaid);
    
    // Calculate income by tier from subscription payments
    const allPayments = await db.select().from(subscriptionPayments).orderBy(desc(subscriptionPayments.createdAt));
    
    const incomeByTier = [
      { tier: "small", amount: 0, count: 0 },
      { tier: "medium", amount: 0, count: 0 },
      { tier: "large", amount: 0, count: 0 },
    ];
    
    let totalIncome = 0;
    for (const payment of allPayments) {
      const amount = Number(payment.amount || 0);
      totalIncome += amount;
      const tierEntry = incomeByTier.find(t => t.tier === payment.tier);
      if (tierEntry) {
        tierEntry.amount += amount;
        tierEntry.count += 1;
      }
    }
    
    // Also include merchants with subscriptionPaid but no payment record (legacy)
    for (const merchant of paidMerchants) {
      const hasPaymentRecord = allPayments.some(p => p.merchantId === merchant.id);
      if (!hasPaymentRecord) {
        const amount = Number(merchant.subscriptionAmount || 0);
        totalIncome += amount;
        const tierEntry = incomeByTier.find(t => t.tier === merchant.subscriptionTier);
        if (tierEntry) {
          tierEntry.amount += amount;
          tierEntry.count += 1;
        }
      }
    }
    
    // Calculate users by tier (active/paid merchants only)
    const usersByTier = [
      { tier: "small", count: paidMerchants.filter(m => m.subscriptionTier === "small").length },
      { tier: "medium", count: paidMerchants.filter(m => m.subscriptionTier === "medium").length },
      { tier: "large", count: paidMerchants.filter(m => m.subscriptionTier === "large").length },
    ];
    
    // Get total merchant users
    const allUsers = await db.select().from(users);
    const merchantUsers = allUsers.filter(u => u.role === "merchant_owner" || u.role === "merchant_cashier");
    
    return {
      totalIncome,
      incomeByTier,
      usersByTier,
      totalUsers: merchantUsers.length,
      recentPayments: allPayments.slice(0, 10),
    };
  }

  async createSubscriptionPayment(payment: InsertSubscriptionPayment): Promise<SubscriptionPayment> {
    const [newPayment] = await db.insert(subscriptionPayments).values(payment).returning();
    return newPayment;
  }

  async getSubscriptionPayments(merchantId?: number): Promise<SubscriptionPayment[]> {
    if (merchantId) {
      return await db.select().from(subscriptionPayments)
        .where(eq(subscriptionPayments.merchantId, merchantId))
        .orderBy(desc(subscriptionPayments.createdAt));
    }
    return await db.select().from(subscriptionPayments).orderBy(desc(subscriptionPayments.createdAt));
  }

  async getMerchantVatSummary(query: { tin: string; startDate?: Date; endDate?: Date }): Promise<{
    merchant: Merchant | null;
    totalVatCollected: number;
    totalPurchases: number;
    totalSales: number;
    balance: number;
    balanceType: "surplus" | "deficit" | "neutral";
    salesCount: number;
  } | null> {
    // Find merchant by TIN
    const [merchant] = await db.select().from(merchants).where(eq(merchants.tin, query.tin));
    
    if (!merchant) {
      return null;
    }

    // Build sales query conditions
    const conditions: SQL[] = [eq(sales.merchantId, merchant.id)];
    
    if (query.startDate) {
      conditions.push(gte(sales.createdAt, query.startDate));
    }
    if (query.endDate) {
      conditions.push(lte(sales.createdAt, query.endDate));
    }

    // Get sales summary for the merchant within date range
    const merchantSales = await db.select().from(sales).where(and(...conditions));
    
    let totalVatCollected = 0;
    let totalPurchases = 0; // subtotal before VAT
    let totalSales = 0; // total including VAT
    
    for (const sale of merchantSales) {
      totalVatCollected += Number(sale.vatTotal || 0);
      totalPurchases += Number(sale.subtotal || 0);
      totalSales += Number(sale.total || 0);
    }
    
    // Balance analysis: income (total sales) vs expense (purchases/costs)
    // For merchants, "income" = total revenue, "expense" = cost of goods (subtotal to government represents VAT obligation)
    // A positive balance means they collected more VAT than expected, deficit means issues
    const balance = totalSales - totalPurchases; // This is essentially the VAT collected
    let balanceType: "surplus" | "deficit" | "neutral" = "neutral";
    
    if (balance > 0) {
      balanceType = "surplus"; // Income exceeds base cost (VAT added)
    } else if (balance < 0) {
      balanceType = "deficit";
    }
    
    return {
      merchant,
      totalVatCollected,
      totalPurchases,
      totalSales,
      balance,
      balanceType,
      salesCount: merchantSales.length,
    };
  }

  async getSystemSettings(category?: string): Promise<{ key: string; value: string; category: string }[]> {
    if (category) {
      return await db.select({
        key: systemSettings.key,
        value: systemSettings.value,
        category: systemSettings.category
      }).from(systemSettings).where(eq(systemSettings.category, category));
    }
    return await db.select({
      key: systemSettings.key,
      value: systemSettings.value,
      category: systemSettings.category
    }).from(systemSettings);
  }

  async setSystemSetting(key: string, value: string, category: string, updatedBy?: string): Promise<void> {
    const existing = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    
    if (existing.length > 0) {
      await db.update(systemSettings)
        .set({ value, category, updatedAt: new Date(), updatedBy })
        .where(eq(systemSettings.key, key));
    } else {
      await db.insert(systemSettings).values({ key, value, category, updatedBy });
    }
  }
}

export const storage = new DatabaseStorage();
