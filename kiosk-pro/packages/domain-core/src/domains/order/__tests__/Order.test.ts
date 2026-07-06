import { describe, it, expect } from 'vitest';
import { Order } from '../entities/Order';

import { PaymentInfo } from '../entities/PaymentInfo';
import { Money } from '../../../shared/value-objects';
import { LocalizedString } from '../../../shared/value-objects';
import { Product } from '../../product/entities/Product';
import { CategoryId } from '../../../shared/identifiers';
import { OrderError, EmptyOrderError } from '../errors';

function createTestProduct(price: number, stock = 10): Product {
  return Product.create({
    sku: `TEST-${price}`,
    name: LocalizedString.single(`Product $${price}`),
    description: LocalizedString.single('Test product'),
    price: new Money(price),
    categoryId: CategoryId.generate(),
    stock,
  });
}

describe('Order Domain', () => {
  describe('Order.create', () => {
    it('should create a valid draft order', () => {
      const order = Order.create({});

      expect(order.status).toBe('draft');
      expect(order.items).toHaveLength(0);
      expect(order.total.amount).toBe(0);
    });

    it('should set customer info when provided', () => {
      const order = Order.create({
        customerName: 'John',
        customerEmail: 'john@example.com',
      });

      expect(order.customerName.isSome).toBe(true);
      expect(order.customerName.unwrap()).toBe('John');
      expect(order.customerEmail.isSome).toBe(true);
      expect(order.customerEmail.unwrap().value).toBe('john@example.com');
    });
  });

  describe('Order.addItem', () => {
    it('should add item and calculate subtotal', () => {
      const order = Order.create({});
      const burger = createTestProduct(5500);

      const result = order.addItem(burger, 2);

      expect(result.isOk).toBe(true);
      const updated = result.unwrap();
      expect(updated.items).toHaveLength(1);
      expect(updated.total.amount).toBe(11000);
    });

    it('should combine identical products', () => {
      const order = Order.create({});
      const burger = createTestProduct(5500);

      const withOne = order.addItem(burger, 1).unwrap();
      const withTwo = withOne.addItem(burger, 2).unwrap();

      expect(withTwo.items).toHaveLength(1);
      expect(withTwo.items[0].quantity).toBe(3);
      expect(withTwo.total.amount).toBe(16500);
    });

    it('should reject when product is out of stock', () => {
      const order = Order.create({});
      const outOfStock = createTestProduct(1000, 0);

      const result = order.addItem(outOfStock, 1);

      expect(result.isErr).toBe(true);
      expect(result.unwrapErr()).toBeInstanceOf(OrderError);
    });

    it('should reject items after order is submitted', () => {
      const order = Order.create({});
      const burger = createTestProduct(5500);

      const withItem = order.addItem(burger, 1).unwrap();
      const submitted = withItem.submit().unwrap();
      const result = submitted.addItem(burger, 1);

      expect(result.isErr).toBe(true);
    });
  });

  describe('Order.removeItem', () => {
    it('should remove item and recalculate total', () => {
      const order = Order.create({});
      const burger = createTestProduct(5500);
      const fries = createTestProduct(2500);

      const withBurger = order.addItem(burger, 1).unwrap();
      const withBoth = withBurger.addItem(fries, 2).unwrap();
      const removed = withBoth.removeItem(withBoth.items[0].id.value).unwrap();

      expect(removed.items).toHaveLength(1);
      expect(removed.items[0].name.value).toBe('Product $2500');
      expect(removed.total.amount).toBe(5000);
    });
  });

  describe('Order.submit', () => {
    it('should transition to pending_payment', () => {
      const order = Order.create({});
      const burger = createTestProduct(5500);
      const withItem = order.addItem(burger, 1).unwrap();

      const result = withItem.submit();

      expect(result.isOk).toBe(true);
      expect(result.unwrap().status).toBe('pending_payment');
    });

    it('should reject empty orders', () => {
      const order = Order.create({});

      const result = order.submit();

      expect(result.isErr).toBe(true);
      expect(result.unwrapErr()).toBeInstanceOf(EmptyOrderError);
    });
  });

  describe('Order lifecycle', () => {
    it('should transition through complete lifecycle', () => {
      const order = Order.create({});
      const burger = createTestProduct(5500);

      // Draft -> add item
      const withItem = order.addItem(burger, 1).unwrap();
      expect(withItem.status).toBe('draft');

      // Submit -> pending_payment
      const submitted = withItem.submit().unwrap();
      expect(submitted.status).toBe('pending_payment');

      // Set payment
      const payment = PaymentInfo.create('card', new Money(5500));
      const paid = submitted.setPayment(payment.markCompleted('ref-123')).unwrap();
      expect(paid.status).toBe('completed');
      expect(paid.completedAt.isSome).toBe(true);
    });

    it('should prevent invalid transitions', () => {
      const order = Order.create({});
      const burger = createTestProduct(5500);
      const withItem = order.addItem(burger, 1).unwrap();

      // Can't complete a draft order
      const result = withItem.complete();
      expect(result.isErr).toBe(true);
    });
  });

  describe('Order.cancel', () => {
    it('should cancel a draft order', () => {
      const order = Order.create({});
      const result = order.cancel('Changed mind');

      expect(result.isOk).toBe(true);
      expect(result.unwrap().status).toBe('cancelled');
    });

    it('should not cancel a completed order', () => {
      const order = Order.create({});
      const burger = createTestProduct(5500);
      const withItem = order.addItem(burger, 1).unwrap();
      const submitted = withItem.submit().unwrap();
      const payment = PaymentInfo.create('card', new Money(5500));
      const completed = submitted.setPayment(payment.markCompleted('ref-123')).unwrap();

      const result = completed.cancel('Test');
      expect(result.isErr).toBe(true);
    });
  });
});
