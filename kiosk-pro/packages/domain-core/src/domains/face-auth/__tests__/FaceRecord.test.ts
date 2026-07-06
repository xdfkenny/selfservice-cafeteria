import { describe, it, expect } from 'vitest';
import { FaceRecord } from '../entities/FaceRecord';
import { FaceEmbedding } from '../entities/FaceEmbedding';
import { Money } from '../../../shared/value-objects';
import { None_ as None, Some_ as Some } from '../../../shared/option';

function createTestEmbedding(values?: number[]): FaceEmbedding {
  const arr = values || Array.from({ length: 512 }, (_, i) => Math.sin(i * 0.1));
  return FaceEmbedding.fromArray(arr);
}

describe('FaceRecord Domain', () => {
  describe('FaceRecord.enroll', () => {
    it('should create a new face record', () => {
      const embedding = createTestEmbedding();
      const pinHasher = (pin: string) => `hash_${pin}`;

      const result = FaceRecord.enroll(embedding, None(), pinHasher);

      expect(result.isOk).toBe(true);
      const record = result.unwrap();
      expect(record.id.value).toMatch(/^fac_/);
      expect(record.balance.amount).toBe(0);
      expect(record.hasPin()).toBe(false);
      expect(record.version).toBe(1);
    });

    it('should hash PIN when provided', () => {
      const embedding = createTestEmbedding();
      const pinHasher = (pin: string) => `hash_${pin}`;

      const result = FaceRecord.enroll(embedding, Some('1234'), pinHasher);

      expect(result.isOk).toBe(true);
      const record = result.unwrap();
      expect(record.hasPin()).toBe(true);
    });
  });

  describe('FaceRecord.verify', () => {
    it('should match identical embeddings', () => {
      const values = Array.from({ length: 512 }, (_, i) => Math.sin(i * 0.1));
      const embedding1 = createTestEmbedding(values);
      const embedding2 = createTestEmbedding(values);

      const record = FaceRecord.enroll(embedding1, None(), (p: string) => p).unwrap();

      expect(record.verify(embedding2, 0.5)).toBe(true);
    });

    it('should reject different embeddings', () => {
      const embedding1 = createTestEmbedding(
        Array.from({ length: 512 }, () => 0.5),
      );
      const embedding2 = createTestEmbedding(
        Array.from({ length: 512 }, () => -0.5),
      );

      const record = FaceRecord.enroll(embedding1, None(), (p: string) => p).unwrap();

      expect(record.verify(embedding2, 0.9)).toBe(false);
    });
  });

  describe('FaceRecord.debit', () => {
    it('should deduct balance', () => {
      const record = FaceRecord.enroll(
        createTestEmbedding(),
        None(),
        (p: string) => p,
      ).unwrap();
      const credited = record.credit(new Money(10000)).unwrap();

      const result = credited.debit(new Money(4000));

      expect(result.isOk).toBe(true);
      expect(result.unwrap().balance.amount).toBe(6000);
    });

    it('should reject insufficient balance', () => {
      const record = FaceRecord.enroll(
        createTestEmbedding(),
        None(),
        (p: string) => p,
      ).unwrap();

      const result = record.debit(new Money(1000));

      expect(result.isErr).toBe(true);
    });
  });

  describe('FaceRecord.credit', () => {
    it('should add balance', () => {
      const record = FaceRecord.enroll(
        createTestEmbedding(),
        None(),
        (p: string) => p,
      ).unwrap();

      const result = record.credit(new Money(5000));

      expect(result.isOk).toBe(true);
      expect(result.unwrap().balance.amount).toBe(5000);
    });
  });
});
