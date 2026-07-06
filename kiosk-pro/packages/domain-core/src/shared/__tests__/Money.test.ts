import { describe, it, expect } from 'vitest';
import { Money } from '../value-objects';

describe('Money Value Object', () => {
  describe('creation', () => {
    it('should create with valid amount', () => {
      const money = new Money(1000);
      expect(money.amount).toBe(1000);
      expect(money.currency).toBe('CLP');
    });

    it('should reject negative amounts', () => {
      expect(() => new Money(-100)).toThrow('Money cannot be negative');
    });

    it('should reject non-integer amounts', () => {
      expect(() => new Money(10.5)).toThrow('Money must be integer (cents)');
    });

    it('should support different currencies', () => {
      const money = new Money(100, 'USD');
      expect(money.currency).toBe('USD');
    });
  });

  describe('arithmetic', () => {
    it('should add two money values', () => {
      const a = new Money(1000);
      const b = new Money(2000);
      expect(a.add(b).amount).toBe(3000);
    });

    it('should subtract when sufficient', () => {
      const a = new Money(5000);
      const b = new Money(3000);
      const result = a.subtract(b);
      expect(result.isOk).toBe(true);
      expect(result.unwrap().amount).toBe(2000);
    });

    it('should fail subtract when insufficient', () => {
      const a = new Money(1000);
      const b = new Money(3000);
      const result = a.subtract(b);
      expect(result.isErr).toBe(true);
    });

    it('should multiply correctly', () => {
      const money = new Money(1500);
      expect(money.multiply(3).amount).toBe(4500);
    });

    it('should reject multiplication by negative', () => {
      const money = new Money(1000);
      expect(() => money.multiply(-1)).toThrow();
    });
  });

  describe('comparison', () => {
    it('should check if greater than', () => {
      expect(new Money(5000).isGreaterThan(new Money(3000))).toBe(true);
      expect(new Money(1000).isGreaterThan(new Money(2000))).toBe(false);
    });

    it('should check if zero', () => {
      expect(Money.zero().isZero()).toBe(true);
      expect(new Money(100).isZero()).toBe(false);
    });

    it('should check equality', () => {
      expect(new Money(1000).equals(new Money(1000))).toBe(true);
      expect(new Money(1000).equals(new Money(2000))).toBe(false);
    });
  });

  describe('formatting', () => {
    it('should format CLP correctly', () => {
      const money = new Money(15500);
      const formatted = money.format();
      expect(formatted).toContain('15');
      expect(formatted).toContain('500');
    });
  });

  describe('serialization', () => {
    it('should round-trip through snapshot', () => {
      const original = new Money(5000, 'CLP');
      const snapshot = original.toSnapshot();
      const restored = Money.fromSnapshot(snapshot);
      expect(restored.amount).toBe(5000);
      expect(restored.currency).toBe('CLP');
    });
  });
});
