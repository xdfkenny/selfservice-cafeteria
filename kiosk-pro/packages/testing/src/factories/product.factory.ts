import { faker } from '@faker-js/faker';
import { Product, Money, LocalizedString, CategoryId, ProductMetadata } from '@kiosk-pro/domain-core';

export class ProductFactory {
  static create(overrides: Partial<{
    sku: string;
    name: LocalizedString;
    description: LocalizedString;
    price: Money;
    categoryId: CategoryId;
    stock: number;
    metadata: ProductMetadata;
    isAvailable: boolean;
  }> = {}): Product {
    return Product.create({
      sku: overrides.sku || faker.string.alphanumeric(8).toUpperCase(),
      name: overrides.name || LocalizedString.single(faker.commerce.productName()),
      description: overrides.description || LocalizedString.single(faker.commerce.productDescription()),
      price: overrides.price || new Money(faker.number.int({ min: 500, max: 50000 })),
      categoryId: overrides.categoryId || CategoryId.generate(),
      stock: overrides.stock ?? faker.number.int({ min: 0, max: 100 }),
      metadata: overrides.metadata || {},
      isAvailable: overrides.isAvailable ?? true,
    });
  }

  static createMany(count: number): Product[] {
    return Array.from({ length: count }, () => ProductFactory.create());
  }
}
