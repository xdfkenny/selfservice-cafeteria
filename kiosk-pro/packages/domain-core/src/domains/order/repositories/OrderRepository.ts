import { Option } from '../../../shared/option';
import { OrderId, FaceRecordId } from '../../../shared/identifiers';
import { Order, OrderStatus } from '../entities/Order';

export interface OrderRepository {
  findById(id: OrderId): Promise<Option<Order>>;
  findByStatus(status: OrderStatus): Promise<Order[]>;
  findByFaceRecord(faceRecordId: FaceRecordId): Promise<Order[]>;
  findRecent(limit?: number): Promise<Order[]>;
  findByDateRange(start: Date, end: Date): Promise<Order[]>;
  save(order: Order): Promise<void>;
  delete(id: OrderId): Promise<void>;
  count(): Promise<number>;
  revenueByDateRange(start: Date, end: Date): Promise<number>;
}
