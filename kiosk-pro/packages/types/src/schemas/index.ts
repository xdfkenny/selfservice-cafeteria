import { z } from 'zod';

export const ProductSchema = z.object({
  sku: z.string().min(3),
  name: z.record(z.string(), z.string()),
  description: z.record(z.string(), z.string()).optional(),
  price: z.number().int().positive(),
  currency: z.enum(['CLP', 'USD', 'EUR']).default('CLP'),
  categoryId: z.string().optional(),
  images: z.array(z.object({
    url: z.string().url(),
    alt: z.record(z.string(), z.string()),
  })).optional(),
  stock: z.number().int().min(0).default(0),
  isAvailable: z.boolean().default(true),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const OrderCreateSchema = z.object({
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.number().int().positive(),
  })).min(1),
  customerName: z.string().optional(),
  customerEmail: z.string().email().optional(),
  paymentMethod: z.enum(['card', 'cash', 'face_balance']),
});

export const FaceEnrollSchema = z.object({
  image: z.instanceof(ArrayBuffer),
  pin: z.string().length(4).optional(),
  name: z.string().optional(),
  email: z.string().email().optional(),
});

export const FaceRecognizeSchema = z.object({
  image: z.instanceof(ArrayBuffer),
});

export const AdminLoginSchema = z.object({
  username: z.string().min(1),
  pin: z.string().length(4),
});

export const ConfigUpdateSchema = z.object({
  key: z.string().min(1),
  value: z.unknown(),
});

export type ProductInput = z.infer<typeof ProductSchema>;
export type OrderCreateInput = z.infer<typeof OrderCreateSchema>;
export type AdminLoginInput = z.infer<typeof AdminLoginSchema>;
export type ConfigUpdateInput = z.infer<typeof ConfigUpdateSchema>;
