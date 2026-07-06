import { z } from 'zod';
import DOMPurify from 'isomorphic-dompurify';

export const ProductNameSchema = z
  .string()
  .min(1, 'Name is required')
  .max(200, 'Name too long')
  .transform((name) => DOMPurify.sanitize(name.trim()))
  .refine((name) => !/<script|javascript:|on\w+=/i.test(name), {
    message: 'Invalid characters in name',
  });

export const MoneySchema = z
  .number()
  .int()
  .min(0)
  .max(99_999_999, 'Amount exceeds maximum')
  .brand<'Money'>();

export const QuantitySchema = z
  .number()
  .int()
  .min(1)
  .max(100, 'Maximum 100 items per product');

export const SearchQuerySchema = z
  .string()
  .max(100)
  .transform((q) => q.replace(/[^\w\s\u00C0-\u017F]/gi, '').trim())
  .refine((q) => q.length > 0, { message: 'Search query required' });

export const SafePathSchema = z
  .string()
  .refine((path) => !path.includes('..'), { message: 'Path traversal detected' })
  .refine((path) => /^[a-zA-Z0-9_./-]+$/.test(path), {
    message: 'Invalid path characters',
  });

export const EmailSchema = z.string().email();

export const PINSchema = z.string().length(4).regex(/^\d{4}$/);

export function sanitizeString(input: string): string {
  return DOMPurify.sanitize(input.trim());
}

export function isValidSKU(input: string): boolean {
  return /^[A-Z0-9-]{3,32}$/i.test(input);
}

export function isValidOrderId(input: string): boolean {
  return /^ord_[a-z0-9_-]{16}$/i.test(input);
}
