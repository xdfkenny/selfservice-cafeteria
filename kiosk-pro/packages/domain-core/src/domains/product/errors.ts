import { DomainError } from '../../shared/errors';

export class ProductError extends DomainError {
  constructor(message: string, code = 'PRODUCT_ERROR', details?: Record<string, unknown>) {
    super(message, code, details);
    this.name = 'ProductError';
  }
}

export class ProductNotFoundError extends ProductError {
  constructor(id: string) {
    super(`Product with id ${id} not found`, 'PRODUCT_NOT_FOUND', { productId: id });
  }
}

export class ProductOutOfStockError extends ProductError {
  constructor(sku: string, available: number, requested: number) {
    super(
      `Product ${sku} is out of stock (available: ${available}, requested: ${requested})`,
      'PRODUCT_OUT_OF_STOCK',
      { sku, available, requested },
    );
  }
}

export class InvalidPriceError extends ProductError {
  constructor(amount: number) {
    super(`Invalid price: ${amount}`, 'INVALID_PRICE', { amount });
  }
}

export class DuplicateSKUError extends ProductError {
  constructor(sku: string) {
    super(`Product with SKU ${sku} already exists`, 'DUPLICATE_SKU', { sku });
  }
}
