import { faker } from '@faker-js/faker';
import { Order, Product, Money } from '@kiosk-pro/domain-core';
import { ProductFactory } from './product.factory';

export class OrderFactory {
  static create(overrides: Partial<{
    customerName: string;
    customerEmail: string;
    products: Array<{ product: Product; quantity: number }>;
  }> = {}): Order {
    const products = overrides.products || [
      { product: ProductFactory.create(), quantity: faker.number.int({ min: 1, max: 3 }) },
      { product: ProductFactory.create(), quantity: 1 },
    ];

    let order = Order.create({
      customerName: overrides.customerName || faker.person.firstName(),
      customerEmail: overrides.customerEmail || faker.internet.email(),
    });

    for (const { product, quantity } of products) {
      const result = order.addItem(product, quantity);
      if (result.isOk) order = result.value;
    }

    return order;
  }

  static createSubmitted(): Order {
    const order = OrderFactory.create();
    return order.submit().unwrap();
  }

  static createWithTotal(amount: number): Order {
    const product = ProductFactory.create({ price: new Money(amount) });
    const order = Order.create({});
    return order.addItem(product, 1).unwrap();
  }
}
