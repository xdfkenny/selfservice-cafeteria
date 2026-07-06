import { eq, like, and, asc } from 'drizzle-orm';
import { Option, Some_ as Some, None_ as None } from '@kiosk-pro/domain-core';
import { Product } from '@kiosk-pro/domain-core';
import { ProductRepository } from '@kiosk-pro/domain-core';
import { ProductId, SKU } from '@kiosk-pro/domain-core';
import { DatabaseClient } from '../database';
import { products } from '../schema';
import type { Logger } from 'pino';

export class SqliteProductRepository implements ProductRepository {
  constructor(private db: DatabaseClient, private logger: Logger) {}

  async findById(id: ProductId): Promise<Option<Product>> {
    const rows = await this.db
      .select()
      .from(products)
      .where(eq(products.id, id.value))
      .limit(1);

    if (rows.length === 0) return None();
    return Some(this.rowToProduct(rows[0]));
  }

  async findBySKU(sku: SKU): Promise<Option<Product>> {
    const rows = await this.db
      .select()
      .from(products)
      .where(eq(products.sku, sku.value))
      .limit(1);

    if (rows.length === 0) return None();
    return Some(this.rowToProduct(rows[0]));
  }

  async findAvailable(): Promise<Product[]> {
    const rows = await this.db
      .select()
      .from(products)
      .where(eq(products.isAvailable, true))
      .orderBy(asc(products.createdAt));

    return rows.map((r) => this.rowToProduct(r));
  }

  async findByCategory(categoryId: CategoryId): Promise<Product[]> {
    const rows = await this.db
      .select()
      .from(products)
      .where(
        and(
          eq(products.categoryId, categoryId.value),
          eq(products.isAvailable, true),
        ),
      )
      .orderBy(asc(products.createdAt));

    return rows.map((r) => this.rowToProduct(r));
  }

  async search(query: string): Promise<Product[]> {
    const rows = await this.db
      .select()
      .from(products)
      .where(
        and(
          like(products.name, `%${query}%`),
          eq(products.isAvailable, true),
        ),
      )
      .limit(50);

    return rows.map((r) => this.rowToProduct(r));
  }

  async save(product: Product): Promise<void> {
    const snapshot = product.toSnapshot();
    await this.db
      .insert(products)
      .values({
        id: snapshot.id,
        sku: snapshot.sku,
        name: JSON.stringify(snapshot.name),
        description: JSON.stringify(snapshot.description),
        price: snapshot.price.amount,
        currency: snapshot.price.currency,
        categoryId: snapshot.categoryId,
        images: JSON.stringify(snapshot.images),
        stock: snapshot.stock,
        isAvailable: snapshot.isAvailable,
        metadata: JSON.stringify(snapshot.metadata),
        version: snapshot.version,
        createdAt: new Date(snapshot.createdAt),
        updatedAt: new Date(snapshot.updatedAt),
      })
      .onConflictDoUpdate({
        target: products.id,
        set: {
          sku: snapshot.sku,
          name: JSON.stringify(snapshot.name),
          description: JSON.stringify(snapshot.description),
          price: snapshot.price.amount,
          currency: snapshot.price.currency,
          categoryId: snapshot.categoryId,
          images: JSON.stringify(snapshot.images),
          stock: snapshot.stock,
          isAvailable: snapshot.isAvailable,
          metadata: JSON.stringify(snapshot.metadata),
          version: snapshot.version,
          updatedAt: new Date(snapshot.updatedAt),
        },
      });
  }

  async saveMany(productsData: Product[]): Promise<void> {
    for (const product of productsData) {
      await this.save(product);
    }
  }

  async delete(id: ProductId): Promise<void> {
    await this.db.delete(products).where(eq(products.id, id.value));
  }

  async count(): Promise<number> {
    const result = await this.db
      .select({ count: products.id })
      .from(products);
    return result.length;
  }

  private rowToProduct(row: any): Product {
    return Product.fromSnapshot({
      id: row.id,
      sku: row.sku,
      name: JSON.parse(row.name),
      description: JSON.parse(row.description || '{}'),
      price: { amount: row.price, currency: row.currency || 'CLP' },
      categoryId: row.categoryId || 'cat_unknown',
      images: JSON.parse(row.images || '[]'),
      stock: row.stock,
      metadata: JSON.parse(row.metadata || '{}'),
      isAvailable: Boolean(row.isAvailable),
      createdAt: row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : new Date(row.createdAt).toISOString(),
      updatedAt: row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : new Date(row.updatedAt).toISOString(),
      version: row.version,
    });
  }
}
