import {
  OrderId,
  FaceRecordId,
} from '../../../shared/identifiers';
import {
  Money,
  Discount,
  Email,
} from '../../../shared/value-objects';
import {
  Option,
  Some_ as Some,
  None_ as None,
} from '../../../shared/option';
import { Result, Ok_ as Ok, Err_ as Err } from '../../../shared/result';
import { OrderItem } from './OrderItem';
import { PaymentInfo } from './PaymentInfo';
import { Product } from '../../product/entities/Product';
import { OrderError, EmptyOrderError, InvalidOrderStateError } from '../errors';

export type OrderStatus =
  | 'draft'
  | 'pending_payment'
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'refunded';

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ['pending_payment', 'cancelled'],
  pending_payment: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: ['refunded'],
  cancelled: [],
  refunded: [],
};

export class Order {
  private constructor(
    public readonly id: OrderId,
    public readonly items: OrderItem[],
    public readonly status: OrderStatus,
    public readonly payment: Option<PaymentInfo>,
    public readonly customerName: Option<string>,
    public readonly customerEmail: Option<Email>,
    public readonly faceRecordId: Option<FaceRecordId>,
    public readonly total: Money,
    public readonly subtotal: Money,
    public readonly tax: Money,
    public readonly discount: Option<Discount>,
    public readonly createdAt: Date,
    public readonly completedAt: Option<Date>,
    public readonly metadata: OrderMetadata,
  ) {}

  static create(props: CreateOrderProps): Order {
    return new Order(
      props.id || OrderId.generate(),
      [],
      'draft',
      None(),
      props.customerName ? Some(props.customerName) : None(),
      props.customerEmail ? Some(new Email(props.customerEmail)) : None(),
      None(),
      Money.zero(),
      Money.zero(),
      Money.zero(),
      None(),
      new Date(),
      None(),
      props.metadata || {},
    );
  }

  addItem(product: Product, quantity: number): Result<Order, OrderError> {
    if (this.status !== 'draft') {
      return Err(new InvalidOrderStateError(this.status, 'draft'));
    }
    if (!product.stock.isAvailable(quantity)) {
      return Err(new OrderError(`Insufficient stock for ${product.name.value}`));
    }

    const itemResult = OrderItem.create({
      productId: product.id,
      name: product.name,
      unitPrice: product.price,
      quantity,
    });
    if (itemResult.isErr) return Err(itemResult.error);

    const newItem = itemResult.value;
    const existingIndex = this.items.findIndex(
      (i) => i.productId.equals(product.id),
    );

    let newItems: OrderItem[];
    if (existingIndex >= 0) {
      const combined = this.items[existingIndex].updateQuantity(
        this.items[existingIndex].quantity + quantity,
      );
      if (combined.isErr) return Err(combined.error);
      newItems = [...this.items];
      newItems[existingIndex] = combined.value;
    } else {
      newItems = [...this.items, newItem];
    }

    const newSubtotal = newItems.reduce(
      (sum, item) => sum.add(item.subtotal),
      Money.zero(product.price.currency),
    );

    return Ok(new Order(
      this.id, newItems, this.status, this.payment,
      this.customerName, this.customerEmail, this.faceRecordId,
      newSubtotal, newSubtotal, this.tax, this.discount,
      this.createdAt, this.completedAt, this.metadata,
    ));
  }

  removeItem(itemId: string): Result<Order, OrderError> {
    if (this.status !== 'draft') {
      return Err(new InvalidOrderStateError(this.status, 'draft'));
    }

    const newItems = this.items.filter((i) => i.id.value !== itemId);
    const newSubtotal = newItems.reduce(
      (sum, item) => sum.add(item.subtotal),
      Money.zero(this.total.currency),
    );

    return Ok(new Order(
      this.id, newItems, this.status, this.payment,
      this.customerName, this.customerEmail, this.faceRecordId,
      newSubtotal, newSubtotal, this.tax, this.discount,
      this.createdAt, this.completedAt, this.metadata,
    ));
  }

  applyDiscount(discount: Discount): Result<Order, OrderError> {
    if (this.status !== 'draft') {
      return Err(new InvalidOrderStateError(this.status, 'draft'));
    }
    return Ok(new Order(
      this.id, this.items, this.status, this.payment,
      this.customerName, this.customerEmail, this.faceRecordId,
      discount.applyTo(this.subtotal), this.subtotal, this.tax,
      Some(discount), this.createdAt, this.completedAt, this.metadata,
    ));
  }

  submit(): Result<Order, OrderError> {
    if (this.items.length === 0) {
      return Err(new EmptyOrderError());
    }
    if (!this.canTransitionTo('pending_payment')) {
      return Err(new InvalidOrderStateError(this.status, 'pending_payment'));
    }
    return Ok(new Order(
      this.id, this.items, 'pending_payment', this.payment,
      this.customerName, this.customerEmail, this.faceRecordId,
      this.total, this.subtotal, this.tax, this.discount,
      this.createdAt, this.completedAt, this.metadata,
    ));
  }

  setPayment(payment: PaymentInfo): Result<Order, OrderError> {
    if (!this.canTransitionTo('processing') && this.status !== 'pending_payment') {
      return Err(new InvalidOrderStateError(this.status, 'processing'));
    }
    return Ok(new Order(
      this.id, this.items,
      payment.status === 'completed' ? 'completed' : 'processing',
      Some(payment), this.customerName, this.customerEmail, this.faceRecordId,
      this.total, this.subtotal, this.tax, this.discount,
      this.createdAt,
      payment.status === 'completed' ? Some(new Date()) : None(),
      this.metadata,
    ));
  }

  complete(): Result<Order, OrderError> {
    if (!this.canTransitionTo('completed')) {
      return Err(new InvalidOrderStateError(this.status, 'completed'));
    }
    return Ok(new Order(
      this.id, this.items, 'completed', this.payment,
      this.customerName, this.customerEmail, this.faceRecordId,
      this.total, this.subtotal, this.tax, this.discount,
      this.createdAt, Some(new Date()), this.metadata,
    ));
  }

  cancel(reason: string): Result<Order, OrderError> {
    if (!this.canTransitionTo('cancelled')) {
      return Err(new InvalidOrderStateError(this.status, 'cancelled'));
    }
    return Ok(new Order(
      this.id, this.items, 'cancelled', this.payment,
      this.customerName, this.customerEmail, this.faceRecordId,
      this.total, this.subtotal, this.tax, this.discount,
      this.createdAt, this.completedAt,
      { ...this.metadata, cancelReason: reason },
    ));
  }

  refund(): Result<Order, OrderError> {
    if (!this.canTransitionTo('refunded')) {
      return Err(new InvalidOrderStateError(this.status, 'refunded'));
    }
    return Ok(new Order(
      this.id, this.items, 'refunded', this.payment,
      this.customerName, this.customerEmail, this.faceRecordId,
      this.total, this.subtotal, this.tax, this.discount,
      this.createdAt, this.completedAt, this.metadata,
    ));
  }

  setFaceRecord(faceRecordId: FaceRecordId): Order {
    return new Order(
      this.id, this.items, this.status, this.payment,
      this.customerName, this.customerEmail,
      Some(faceRecordId), this.total, this.subtotal, this.tax,
      this.discount, this.createdAt, this.completedAt, this.metadata,
    );
  }

  get itemCount(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  private canTransitionTo(target: OrderStatus): boolean {
    return VALID_TRANSITIONS[this.status]?.includes(target) ?? false;
  }
}

export interface CreateOrderProps {
  id?: OrderId;
  customerName?: string;
  customerEmail?: string;
  metadata?: OrderMetadata;
}

export interface OrderMetadata {
  notes?: string;
  tableNumber?: string;
  cancelReason?: string;
  source?: 'kiosk' | 'admin' | 'pos';
  promoCode?: string;
  [key: string]: unknown;
}
