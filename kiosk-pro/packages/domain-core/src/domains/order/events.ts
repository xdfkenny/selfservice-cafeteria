import { DomainEvent } from '../../shared/events';
import { OrderId } from '../../shared/identifiers';
import { Money } from '../../shared/value-objects';
import { OrderItemSnapshot } from './entities/OrderItem';

export class OrderSubmittedEvent extends DomainEvent {
  readonly eventName = 'order.submitted';

  constructor(
    public readonly orderId: OrderId,
    public readonly total: Money,
    public readonly items: OrderItemSnapshot[],
  ) {
    super();
  }
}

export class OrderCompletedEvent extends DomainEvent {
  readonly eventName = 'order.completed';

  constructor(
    public readonly orderId: OrderId,
    public readonly total: Money,
    public readonly paymentReference: string,
  ) {
    super();
  }
}

export class OrderCancelledEvent extends DomainEvent {
  readonly eventName = 'order.cancelled';

  constructor(
    public readonly orderId: OrderId,
    public readonly reason: string,
  ) {
    super();
  }
}

export class OrderRefundedEvent extends DomainEvent {
  readonly eventName = 'order.refunded';

  constructor(
    public readonly orderId: OrderId,
    public readonly total: Money,
  ) {
    super();
  }
}
