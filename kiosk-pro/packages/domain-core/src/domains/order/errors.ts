import { DomainError } from '../../shared/errors';

export class OrderError extends DomainError {
  constructor(message: string, code = 'ORDER_ERROR', details?: Record<string, unknown>) {
    super(message, code, details);
    this.name = 'OrderError';
  }
}

export class OrderNotFoundError extends OrderError {
  constructor(id: string) {
    super(`Order with id ${id} not found`, 'ORDER_NOT_FOUND', { orderId: id });
  }
}

export class InvalidOrderStateError extends OrderError {
  constructor(currentStatus: string, targetStatus: string) {
    super(
      `Cannot transition from ${currentStatus} to ${targetStatus}`,
      'INVALID_ORDER_STATE',
      { currentStatus, targetStatus },
    );
  }
}

export class EmptyOrderError extends OrderError {
  constructor() {
    super('Cannot submit an empty order', 'EMPTY_ORDER');
  }
}

export class PaymentError extends OrderError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'PAYMENT_ERROR', details);
    this.name = 'PaymentError';
  }
}
