import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { Option, Some_ as Some, None_ as None, Order, OrderId, FaceRecordId, OrderStatus, OrderRepository, OrderItem } from '@kiosk-pro/domain-core';
import { DatabaseClient } from '../database';
import { orders } from '../schema';
import type { Logger } from 'pino';

export class SqliteOrderRepository implements OrderRepository {
  constructor(private db: DatabaseClient, private logger: Logger) {}

  async findById(id: OrderId): Promise<Option<Order>> {
    const rows = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, id.value))
      .limit(1);

    if (rows.length === 0) return None();
    return Some(this.rowToOrder(rows[0]));
  }

  async findByStatus(status: OrderStatus): Promise<Order[]> {
    const rows = await this.db
      .select()
      .from(orders)
      .where(eq(orders.status, status))
      .orderBy(desc(orders.createdAt));

    return rows.map((r) => this.rowToOrder(r));
  }

  async findByFaceRecord(faceRecordId: FaceRecordId): Promise<Order[]> {
    const rows = await this.db
      .select()
      .from(orders)
      .where(eq(orders.faceRecordId, faceRecordId.value))
      .orderBy(desc(orders.createdAt));

    return rows.map((r) => this.rowToOrder(r));
  }

  async findRecent(limit = 50): Promise<Order[]> {
    const rows = await this.db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(limit);

    return rows.map((r) => this.rowToOrder(r));
  }

  async findByDateRange(start: Date, end: Date): Promise<Order[]> {
    const rows = await this.db
      .select()
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, start),
          lte(orders.createdAt, end),
        ),
      )
      .orderBy(desc(orders.createdAt));

    return rows.map((r) => this.rowToOrder(r));
  }

  async save(order: Order): Promise<void> {
    const snapshot = {
      id: order.id.value,
      status: order.status,
      total: order.total.amount,
      subtotal: order.subtotal.amount,
      tax: order.tax.amount,
      items: JSON.stringify(order.items.map((i) => i.toSnapshot())),
      paymentMethod: order.payment.match({
        some: (p) => p.method,
        none: () => null,
      }),
      paymentStatus: order.payment.match({
        some: (p) => p.status,
        none: () => null,
      }),
      paymentReference: order.payment.match({
        some: (p) => p.reference || null,
        none: () => null,
      }),
      faceRecordId: order.faceRecordId.match({
        some: (id) => id.value,
        none: () => null,
      }),
      customerName: order.customerName.match({
        some: (n) => n,
        none: () => null,
      }),
      customerEmail: order.customerEmail.match({
        some: (e) => e.value,
        none: () => null,
      }),
      discount: order.discount.match({
        some: (d) => JSON.stringify(d),
        none: () => null,
      }),
      metadata: JSON.stringify(order.metadata),
      receiptPrinted: null,
      createdAt: order.createdAt,
      completedAt: order.completedAt.match({
        some: (d) => d,
        none: () => null,
      }),
    };

    await this.db
      .insert(orders)
      .values(snapshot as any)
      .onConflictDoUpdate({
        target: orders.id,
        set: snapshot as any,
      });
  }

  async delete(id: OrderId): Promise<void> {
    await this.db.delete(orders).where(eq(orders.id, id.value));
  }

  async count(): Promise<number> {
    const result = await this.db.select({ count: orders.id }).from(orders);
    return result.length;
  }

  async revenueByDateRange(start: Date, end: Date): Promise<number> {
    const rows = await this.db
      .select({ total: orders.total })
      .from(orders)
      .where(
        and(
          eq(orders.status, 'completed'),
          gte(orders.createdAt, start),
          lte(orders.createdAt, end),
        ),
      );

    return rows.reduce((sum, r) => sum + r.total, 0);
  }

  private rowToOrder(row: any): Order {
    const items = JSON.parse(row.items || '[]').map((snapshot: any) =>
      OrderItem.fromSnapshot(snapshot),
    );

    const order = Order.create({
      id: OrderId.from(row.id),
      customerName: row.customerName || undefined,
      customerEmail: row.customerEmail || undefined,
      metadata: JSON.parse(row.metadata || '{}'),
    });

    let current = order;
    for (const item of items) {
      const product = { id: item.productId, name: item.name, price: item.unitPrice, stock: { isAvailable: () => true } } as any;
      const result = current.addItem(product, item.quantity);
      if (result.isOk) current = result.value;
    }

    return current;
  }
}
