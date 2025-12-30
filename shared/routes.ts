import { z } from 'zod';
import { insertMerchantSchema, insertItemSchema, insertSaleSchema, insertCategorySchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  merchants: {
    list: {
      method: 'GET' as const,
      path: '/api/merchants',
      responses: {
        200: z.array(insertMerchantSchema.extend({ id: z.number() })),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/merchants',
      input: insertMerchantSchema,
      responses: {
        201: insertMerchantSchema.extend({ id: z.number() }),
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/merchants/:id',
      responses: {
        200: insertMerchantSchema.extend({ id: z.number() }),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/merchants/:id',
      input: insertMerchantSchema.partial(),
      responses: {
        200: insertMerchantSchema.extend({ id: z.number() }),
        404: errorSchemas.notFound,
        400: errorSchemas.validation,
      },
    },
  },
  categories: {
    list: {
      method: 'GET' as const,
      path: '/api/categories',
      responses: {
        200: z.array(insertCategorySchema.extend({ id: z.number() })),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/categories',
      input: insertCategorySchema,
      responses: {
        201: insertCategorySchema.extend({ id: z.number() }),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/categories/:id',
      responses: {
        200: z.object({ success: z.boolean() }),
        404: errorSchemas.notFound,
      },
    },
  },
  items: {
    list: {
      method: 'GET' as const,
      path: '/api/items',
      responses: {
        200: z.array(insertItemSchema.extend({ id: z.number() })),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/items',
      input: insertItemSchema,
      responses: {
        201: insertItemSchema.extend({ id: z.number() }),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/items/:id',
      input: insertItemSchema.partial(),
      responses: {
        200: insertItemSchema.extend({ id: z.number() }),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/items/:id',
      responses: {
        200: z.object({ success: z.boolean() }),
        404: errorSchemas.notFound,
      },
    },
  },
  sales: {
    create: {
      method: 'POST' as const,
      path: '/api/sales',
      input: z.object({
        merchantId: z.number(),
        cashierId: z.string(),
        customerPhone: z.string().optional(),
        customerTin: z.string().optional(),
        customerEmail: z.string().optional(),
        customerName: z.string().optional(),
        paymentMethod: z.enum(["cash", "chapa"]),
        lines: z.array(z.object({
          itemId: z.number().optional(),
          description: z.string(),
          qty: z.number(),
          unitPrice: z.number(),
          vatRate: z.number(),
        }))
      }),
      responses: {
        201: z.object({
          saleId: z.number(),
          receiptNo: z.string(),
          total: z.number(),
          paymentUrl: z.string().optional(), // For Chapa
        }),
        400: errorSchemas.validation,
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/sales',
      responses: {
        200: z.array(z.any()), // Simplified for now
      },
    }
  },
  receipts: {
    verify: {
      method: 'GET' as const,
      path: '/api/receipts/verify/:receiptNo',
      responses: {
        200: z.object({
          valid: z.boolean(),
          sale: z.any().optional(),
          merchant: z.any().optional(),
          lines: z.any().optional(),
        }),
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
