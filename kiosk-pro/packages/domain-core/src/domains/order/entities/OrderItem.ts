import { OrderItemId, ProductId } from '../../../shared/identifiers';
import { Money, LocalizedString } from '../../../shared/value-objects';
import { Result, Ok_ as Ok, Err_ as Err } from '../../../shared/result';
import { OrderError } from '../errors';

export class OrderItem {
  private constructor(
    public readonly id: OrderItemId,
    public readonly productId: ProductId,
    public readonly name: LocalizedString,
    public readonly unitPrice: Money,
    public readonly quantity: number,
    public readonly subtotal: Money,
  ) {
    if (quantity <= 0) throw new OrderError('Quantity must be positive');
  }

  static create(props: CreateOrderItemProps): Result<OrderItem, OrderError> {
    if (props.quantity <= 0) {
      return Err(new OrderError('Quantity must be positive'));
    }
    const subtotal = props.unitPrice.multiply(props.quantity);
    return Ok(new OrderItem(
      OrderItemId.generate(),
      props.productId,
      props.name,
      props.unitPrice,
      props.quantity,
      subtotal,
    ));
  }

  updateQuantity(quantity: number): Result<OrderItem, OrderError> {
    if (quantity <= 0) {
      return Err(new OrderError('Quantity must be positive'));
    }
    const subtotal = this.unitPrice.multiply(quantity);
    return Ok(new OrderItem(
      this.id, this.productId, this.name,
      this.unitPrice, quantity, subtotal,
    ));
  }

  toSnapshot(): OrderItemSnapshot {
    return {
      id: this.id.value,
      productId: this.productId.value,
      name: this.name.translations,
      unitPrice: this.unitPrice.toSnapshot(),
      quantity: this.quantity,
      subtotal: this.subtotal.toSnapshot(),
    };
  }

  static fromSnapshot(snapshot: OrderItemSnapshot): OrderItem {
    return new OrderItem(
      OrderItemId.from(snapshot.id),
      ProductId.from(snapshot.productId),
      LocalizedString.create(snapshot.name),
      Money.fromSnapshot(snapshot.unitPrice),
      snapshot.quantity,
      Money.fromSnapshot(snapshot.subtotal),
    );
  }
}

export interface CreateOrderItemProps {
  productId: ProductId;
  name: LocalizedString;
  unitPrice: Money;
  quantity: number;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string;
  name: Record<string, string>;
  unitPrice: { amount: number; currency: string };
  quantity: number;
  subtotal: { amount: number; currency: string };
}
