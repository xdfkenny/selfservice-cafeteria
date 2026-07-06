import { describe, it, expect } from 'vitest';
import { Product } from '../entities/Product';
import { Money } from '../../../shared/value-objects';
import { LocalizedString } from '../../../shared/value-objects';
import { CategoryId } from '../../../shared/identifiers';
import { ProductError } from '../errors';

describe('Product Domain', () => {
  describe('Product.create', () => {
    it('should create a valid product', () => {
      const product = Product.create({
        sku: 'BURG-001',
        name: LocalizedString.single('Classic Burger'),
        description: LocalizedString.single('A delicious burger'),
        price: new Money(5500),
        categoryId: CategoryId.generate(),
        stock: 50,
      });

      expect(product.id.value).toMatch(/^prd_/);
      expect(product.sku.value).toBe('BURG-001');
      expect(product.price.amount).toBe(5500);
      expect(product.stock.value).toBe(50);
      expect(product.isAvailable).toBe(true);
      expect(product.version.value).toBe(1);
    });

    it('should default stock to 0 when not provided', () => {
      const product = Product.create({
        sku: 'TEST-001',
        name: LocalizedString.single('Test'),
        description: LocalizedString.single('Desc'),
        price: new Money(1000),
        categoryId: CategoryId.generate(),
      });

      expect(product.stock.value).toBe(0);
      expect(product.isAvailable).toBe(true);
    });
  });

  describe('Product.updatePrice', () => {
    it('should update price successfully', () => {
      const product = Product.create({
        sku: 'TEST-001',
        name: LocalizedString.single('Test'),
        description: LocalizedString.single('Desc'),
        price: new Money(1000),
        categoryId: CategoryId.generate(),
      });

      const result = product.updatePrice(new Money(2000));

      expect(result.isOk).toBe(true);
      expect(result.unwrap().price.amount).toBe(2000);
    });

    it('should increment version on price update', () => {
      const product = Product.create({
        sku: 'TEST-001',
        name: LocalizedString.single('Test'),
        description: LocalizedString.single('Desc'),
        price: new Money(1000),
        categoryId: CategoryId.generate(),
      });

      const updated = product.updatePrice(new Money(2000)).unwrap();
      expect(updated.version.value).toBe(2);
    });
  });

  describe('Product.updateStock', () => {
    it('should reduce stock when positive delta', () => {
      const product = Product.create({
        sku: 'TEST-001',
        name: LocalizedString.single('Test'),
        description: LocalizedString.single('Desc'),
        price: new Money(1000),
        categoryId: CategoryId.generate(),
        stock: 10,
      });

      const result = product.updateStock(-3);

      expect(result.isOk).toBe(true);
      expect(result.unwrap().stock.value).toBe(7);
    });

    it('should increase stock when positive delta', () => {
      const product = Product.create({
        sku: 'TEST-001',
        name: LocalizedString.single('Test'),
        description: LocalizedString.single('Desc'),
        price: new Money(1000),
        categoryId: CategoryId.generate(),
        stock: 10,
      });

      const result = product.updateStock(5);

      expect(result.isOk).toBe(true);
      expect(result.unwrap().stock.value).toBe(15);
    });

    it('should return error when reducing below zero', () => {
      const product = Product.create({
        sku: 'TEST-001',
        name: LocalizedString.single('Test'),
        description: LocalizedString.single('Desc'),
        price: new Money(1000),
        categoryId: CategoryId.generate(),
        stock: 3,
      });

      const result = product.updateStock(-5);

      expect(result.isErr).toBe(true);
      expect(result.unwrapErr()).toBeInstanceOf(ProductError);
    });
  });

  describe('Product.serialize', () => {
    it('should round-trip through snapshot', () => {
      const original = Product.create({
        sku: 'BURG-001',
        name: LocalizedString.single('Classic Burger'),
        description: LocalizedString.single('Delicious'),
        price: new Money(5500),
        categoryId: CategoryId.generate(),
        stock: 50,
        images: [],
        isAvailable: true,
      });

      const snapshot = original.toSnapshot();
      const restored = Product.fromSnapshot(snapshot);

      expect(restored.id.value).toBe(original.id.value);
      expect(restored.sku.value).toBe(original.sku.value);
      expect(restored.price.amount).toBe(original.price.amount);
      expect(restored.stock.value).toBe(original.stock.value);
      expect(restored.version.value).toBe(original.version.value);
    });
  });
});
