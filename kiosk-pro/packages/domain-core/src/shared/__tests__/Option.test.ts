import { describe, it, expect } from 'vitest';
import { Some_ as some, None_ as none } from '../option';

describe('Option Type', () => {
  describe('Some', () => {
    it('should wrap a value', () => {
      const opt = some(42);
      expect(opt.isSome).toBe(true);
      expect(opt.isNone).toBe(false);
      expect(opt.unwrap()).toBe(42);
    });

    it('should map over value', () => {
      const opt = some(42).map((x) => x * 2);
      expect(opt.unwrap()).toBe(84);
    });

    it('should chain with andThen', () => {
      const opt = some(42).andThen((x) => some(x + 1));
      expect(opt.unwrap()).toBe(43);
    });

    it('should provide value on unwrapOr', () => {
      const opt = some(42);
      expect(opt.unwrapOr(0)).toBe(42);
    });
  });

  describe('None', () => {
    it('should represent absence', () => {
      const opt = none<number>();
      expect(opt.isSome).toBe(false);
      expect(opt.isNone).toBe(true);
    });

    it('should throw on unwrap', () => {
      const opt = none<number>();
      expect(() => opt.unwrap()).toThrow('Called unwrap on None value');
    });

    it('should skip map', () => {
      const opt = none<number>().map((x) => x * 2);
      expect(opt.isNone).toBe(true);
    });

    it('should skip andThen', () => {
      const opt = none<number>().andThen((x) => some(x + 1));
      expect(opt.isNone).toBe(true);
    });

    it('should provide default on unwrapOr', () => {
      const opt = none<number>();
      expect(opt.unwrapOr(0)).toBe(0);
    });
  });

  describe('match', () => {
    it('should execute some branch', () => {
      const result = some('hello').match({
        some: (v) => v.length,
        none: () => 0,
      });
      expect(result).toBe(5);
    });

    it('should execute none branch', () => {
      const result = none<string>().match({
        some: (v) => v.length,
        none: () => 0,
      });
      expect(result).toBe(0);
    });
  });
});
