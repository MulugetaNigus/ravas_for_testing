import { db } from "./db";
import {
  users, merchants, items, sales, saleLines, payments, receiptDocuments, auditLogs, categories,
  type Merchant, type InsertMerchant,
  type Category, type InsertCategory,
  type Item, type InsertItem,
  type Sale, type InsertSale,
  type SaleLine, type InsertSaleLine,
  type Payment, type InsertPayment,
  type CreateSaleRequest
} from "@shared/schema";
import { eq, desc, and } from "drizzle-orm";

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
  createItem(item: InsertItem): Promise<Item>;
  updateItem(id: number, updates: Partial<InsertItem>): Promise<Item>;
  deleteItem(id: number): Promise<void>;

  // Sales
  createSale(data: CreateSaleRequest): Promise<{ sale: Sale; lines: SaleLine[]; payment: Payment }>;
  getSales(merchantId?: number): Promise<Sale[]>;
  getSaleById(id: number): Promise<Sale | undefined>;
  getSaleByReceipt(receiptNo: string): Promise<Sale | undefined>;
  
  // Payments
  getPaymentByTxRef(txRef: string): Promise<Payment | undefined>;
  updatePayment(id: number, updates: Partial<InsertPayment>): Promise<Payment>;
  updateSaleStatus(id: number, status: string): Promise<Sale>;
  
  // Audits
  logAudit(log: any): Promise<void>;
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

  async logAudit(log: any): Promise<void> {
    await db.insert(auditLogs).values(log);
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
      paidAt: status === "paid" ? new Date() : undefined 
    }).where(eq(sales.id, id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
