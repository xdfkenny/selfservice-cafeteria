import { sqliteTable, text, integer, blob } from 'drizzle-orm/sqlite-core';

export const products = sqliteTable('products', {
  id: text('id').primaryKey(),
  sku: text('sku').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  price: integer('price').notNull(),
  currency: text('currency').notNull().default('CLP'),
  categoryId: text('category_id'),
  images: text('images'),
  stock: integer('stock').notNull().default(0),
  isAvailable: integer('is_available', { mode: 'boolean' }).notNull().default(true),
  metadata: text('metadata'),
  version: integer('version').notNull().default(1),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  image: text('image'),
  parentId: text('parent_id'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  status: text('status').notNull(),
  total: integer('total').notNull(),
  subtotal: integer('subtotal').notNull(),
  tax: integer('tax').notNull(),
  items: text('items').notNull(),
  paymentMethod: text('payment_method'),
  paymentStatus: text('payment_status'),
  paymentReference: text('payment_reference'),
  faceRecordId: text('face_record_id'),
  customerName: text('customer_name'),
  customerEmail: text('customer_email'),
  discount: text('discount'),
  metadata: text('metadata'),
  receiptPrinted: integer('receipt_printed', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
});

export const faceRecords = sqliteTable('face_records', {
  id: text('id').primaryKey(),
  embedding: blob('embedding').notNull(),
  embeddingHash: text('embedding_hash').notNull(),
  pinHash: text('pin_hash'),
  balance: integer('balance').notNull().default(0),
  currency: text('currency').notNull().default('CLP'),
  name: text('name'),
  email: text('email'),
  lastUsedAt: integer('last_used_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  version: integer('version').notNull().default(1),
});

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  role: text('role').notNull().default('cashier'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  lastLoginAt: integer('last_login_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const peers = sqliteTable('peers', {
  id: text('id').primaryKey(),
  host: text('host').notNull(),
  port: integer('port').notNull(),
  protocol: text('protocol').notNull().default('tcp'),
  capabilities: text('capabilities'),
  trustScore: text('trust_score').notNull().default('medium'),
  latency: integer('latency').notNull().default(0),
  version: text('version').notNull().default('1.0.0'),
  isConnected: integer('is_connected', { mode: 'boolean' }).notNull().default(false),
  lastSeen: integer('last_seen', { mode: 'timestamp' }).notNull(),
});

export const auditLogs = sqliteTable('audit_logs', {
  id: text('id').primaryKey(),
  action: text('action').notNull(),
  actorId: text('actor_id'),
  actorType: text('actor_type').notNull(),
  resource: text('resource').notNull(),
  resourceId: text('resource_id'),
  details: text('details'),
  ip: text('ip'),
  integrity: text('integrity'),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
});

export const syncLog = sqliteTable('sync_log', {
  id: text('id').primaryKey(),
  table: text('table').notNull(),
  operation: text('operation').notNull(),
  recordId: text('record_id').notNull(),
  data: text('data').notNull(),
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
  synced: integer('synced', { mode: 'boolean' }).notNull().default(false),
});
