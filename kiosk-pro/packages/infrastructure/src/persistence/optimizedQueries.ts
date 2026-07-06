import { sql } from 'drizzle-orm';
import { products } from './schema';
import { eq, desc, and } from 'drizzle-orm';
import { DatabaseClient } from './database';

export const indexes = {
  productsCategoryAvailable: sql`
    CREATE INDEX IF NOT EXISTS idx_products_category_available 
    ON products(category_id, is_available, updated_at DESC)
  `,
  productsSku: sql`
    CREATE INDEX IF NOT EXISTS idx_products_sku_lower 
    ON products(sku COLLATE NOCASE)
  `,
  ordersStatusDate: sql`
    CREATE INDEX IF NOT EXISTS idx_orders_status_date 
    ON orders(status, created_at DESC)
  `,
  ordersFaceRecord: sql`
    CREATE INDEX IF NOT EXISTS idx_orders_face_record 
    ON orders(face_record_id, created_at DESC)
  `,
  faceEmbeddingHash: sql`
    CREATE INDEX IF NOT EXISTS idx_face_embedding_hash 
    ON face_records(embedding_hash)
  `,
  auditActorTime: sql`
    CREATE INDEX IF NOT EXISTS idx_audit_actor_time 
    ON audit_logs(actor_id, timestamp DESC)
  `,
  syncLogUnsynced: sql`
    CREATE INDEX IF NOT EXISTS idx_sync_log_unsynced 
    ON sync_log(synced, timestamp)
  `,
  productsFts: sql`
    CREATE VIRTUAL TABLE IF NOT EXISTS products_fts USING fts5(
      name, description, 
      content=products, 
      content_rowid=id
    )
  `,
};

export async function createIndexes(db: DatabaseClient): Promise<void> {
  for (const statement of Object.values(indexes)) {
    await db.run(statement);
  }
}

export interface ProductFilters {
  categoryId?: string;
  availableOnly?: boolean;
  search?: string;
  limit?: number;
}

export function optimizedProductQuery(db: DatabaseClient, filters: ProductFilters) {
  let query = db.select().from(products) as any;

  const conditions = [];
  if (filters.categoryId) {
    conditions.push(eq(products.categoryId, filters.categoryId));
  }
  if (filters.availableOnly) {
    conditions.push(eq(products.isAvailable, true));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  if (filters.search) {
    query = query.innerJoin(
      sql`products_fts`,
      sql`products.id = products_fts.rowid AND products_fts MATCH ${filters.search}`,
    );
  }

  query = query.orderBy(desc(products.updatedAt));

  if (filters.limit) {
    query = query.limit(filters.limit);
  }

  return query;
}
