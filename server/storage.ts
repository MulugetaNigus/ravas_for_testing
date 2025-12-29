import { db } from "./db";
import {
  users, merchants, items, sales, saleLines, payments, receiptDocuments, auditLogs,
  type Merchant, type InsertMerchant,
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

  // Items
  getItems(merchantId: number): Promise<Item[]>;
  createItem(item: InsertItem): Promise<Item>;

  // Sales
  createSale(data: CreateSaleRequest): Promise<{ sale: Sale; lines: SaleLine[]; payment: Payment }>;
  getSales(merchantId?: number): Promise<Sale[]>;
  getSaleByReceipt(receiptNo: string): Promise<Sale | undefined>;
  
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

  async getSaleByReceipt(receiptNo: string): Promise<Sale | undefined> {
    const [sale] = await db.select().from(sales).where(eq(sales.receiptNo, receiptNo));
    return sale;
  }

  async logAudit(log: any): Promise<void> {
    await db.insert(auditLogs).values(log);
  }
}

export const storage = new DatabaseStorage();
