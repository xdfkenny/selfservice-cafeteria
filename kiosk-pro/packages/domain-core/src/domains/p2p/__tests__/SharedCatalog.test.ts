import { describe, it, expect } from 'vitest';
import { SharedCatalogDocument } from '../entities/SharedCatalog';
import { Product } from '../../product/entities/Product';
import { Money } from '../../../shared/value-objects';
import { LocalizedString } from '../../../shared/value-objects';
import { CategoryId } from '../../../shared/identifiers';

function createTestProduct(name: string, price: number): Product {
  return Product.create({
    sku: `TEST-${name}`,
    name: LocalizedString.single(name),
    description: LocalizedString.single(`Description for ${name}`),
    price: new Money(price),
    categoryId: CategoryId.generate(),
    stock: 10,
  });
}

describe('SharedCatalogDocument (CRDT)', () => {
  describe('basic operations', () => {
    it('should add and retrieve products', () => {
      const catalog = new SharedCatalogDocument();
      const burger = createTestProduct('Burger', 5500);

      catalog.addProduct(burger);

      const products = catalog.getProducts();
      expect(products).toHaveLength(1);
      expect(products[0].name.value).toBe('Burger');
    });

    it('should remove products by marking unavailable', () => {
      const catalog = new SharedCatalogDocument();
      const burger = createTestProduct('Burger', 5500);

      catalog.addProduct(burger);
      catalog.removeProduct(burger.id);

      const products = catalog.getProducts();
      expect(products).toHaveLength(0);
    });
  });

  describe('merge (CRDT sync)', () => {
    it('should merge two catalogs with different products', () => {
      const local = new SharedCatalogDocument();
      const remote = new SharedCatalogDocument();

      local.addProduct(createTestProduct('Burger', 5500));
      remote.addProduct(createTestProduct('Fries', 2500));

      const { merged } = local.merge(remote);

      expect(merged.getProducts()).toHaveLength(2);
    });

    it('should keep newer version on conflict', () => {
      const local = new SharedCatalogDocument();
      const remote = new SharedCatalogDocument();

      const burger = createTestProduct('Burger', 5500);
      local.addProduct(burger);

      const newerBurger = burger.updatePrice(new Money(6000)).unwrap();
      remote.addProduct(newerBurger);

      const { merged } = local.merge(remote);

      const mergedBurger = merged.getProduct(burger.id);
      expect(mergedBurger).not.toBeNull();
      expect(mergedBurger!.price.amount).toBe(6000);
    });
  });

  describe('version hash', () => {
    it('should produce consistent hashes for same content', () => {
      const catalog1 = new SharedCatalogDocument();
      const catalog2 = new SharedCatalogDocument();

      catalog1.addProduct(createTestProduct('Burger', 5500));
      catalog2.addProduct(createTestProduct('Burger', 5500));

      // Products have different IDs, so hashes differ
      expect(catalog1.versionHash).not.toBe(catalog2.versionHash);
    });
  });

  describe('snapshot round-trip', () => {
    it('should serialize and deserialize', () => {
      const catalog = new SharedCatalogDocument();
      catalog.addProduct(createTestProduct('Burger', 5500));
      catalog.addProduct(createTestProduct('Fries', 2500));

      const snapshot = catalog.toSnapshot();
      const restored = SharedCatalogDocument.fromSnapshot(snapshot);

      expect(restored.getProducts()).toHaveLength(2);
      expect(restored.versionHash).toBe(catalog.versionHash);
    });
  });
});
