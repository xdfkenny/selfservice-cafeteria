import { describe, it, expect } from 'vitest';
import { Ok_ as ok, Err_ as err } from '../result';
import { DomainError } from '../errors';

describe('Result Type', () => {
  describe('Ok', () => {
    it('should wrap a value', () => {
      const result = ok(42);
      expect(result.isOk).toBe(true);
      expect(result.isErr).toBe(false);
      expect(result.unwrap()).toBe(42);
    });

    it('should map over value', () => {
      const result = ok(42).map((x) => x * 2);
      expect(result.unwrap()).toBe(84);
    });

    it('should chain with andThen', () => {
      const result = ok(42).andThen((x) => ok(x + 1));
      expect(result.unwrap()).toBe(43);
    });

    it('should provide default on unwrapOr', () => {
      const result = ok(42);
      expect(result.unwrapOr(0)).toBe(42);
    });

    it('should match ok pattern', () => {
      const result = ok('hello');
      const value = result.match({
        ok: (v) => v.toUpperCase(),
        err: () => 'error',
      });
      expect(value).toBe('HELLO');
    });
  });

  describe('Err', () => {
    it('should wrap an error', () => {
      const error = new DomainError('Something went wrong');
      const result = err(error);

      expect(result.isOk).toBe(false);
      expect(result.isErr).toBe(true);
      expect(() => result.unwrap()).toThrow(error);
    });

    it('should skip map', () => {
      const result = err<number>(new DomainError('fail')).map((x) => x * 2);
      expect(result.isErr).toBe(true);
    });

    it('should skip andThen', () => {
      const result = err<number>(new DomainError('fail')).andThen((x) => ok(x + 1));
      expect(result.isErr).toBe(true);
    });

    it('should provide default on unwrapOr', () => {
      const result = err<number>(new DomainError('fail'));
      expect(result.unwrapOr(0)).toBe(0);
    });

    it('should match err pattern', () => {
      const result = err<string>(new DomainError('fail'));
      const value = result.match({
        ok: (v) => v,
        err: (e) => e.message,
      });
      expect(value).toBe('fail');
    });
  });

  describe('mapErr', () => {
    it('should transform error on Err', () => {
      const result = err<unknown>(new DomainError('original'))
        .mapErr((e) => new DomainError(`mapped: ${e.message}`));

      expect(result.isErr).toBe(true);
      expect(result.unwrapErr().message).toBe('mapped: original');
    });

    it('should pass through on Ok', () => {
      const result = ok(42).mapErr((e: DomainError) => e);
      expect(result.unwrap()).toBe(42);
    });
  });
});
