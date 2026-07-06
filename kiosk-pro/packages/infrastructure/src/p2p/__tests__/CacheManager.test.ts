import { describe, it, expect, beforeEach } from 'vitest';
import { CacheManager } from '../cache/CacheManager';

describe('CacheManager', () => {
  let cache: CacheManager;

  beforeEach(() => {
    cache = new CacheManager(10);
  });

  describe('set / get', () => {
    it('should store and retrieve values', () => {
      cache.set('key1', { name: 'test' }, 60, 'v1');

      const result = cache.get<{ name: string }>('key1');
      expect(result).toEqual({ name: 'test' });
    });

    it('should return null for missing keys', () => {
      const result = cache.get('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('TTL expiration', () => {
    it('should expire entries after TTL', async () => {
      cache.set('key1', 'value', 0, 'v1'); // 0 second TTL

      await new Promise((resolve) => setTimeout(resolve, 10));

      const result = cache.get('key1');
      expect(result).toBeNull();
    });
  });

  describe('eviction', () => {
    it('should evict least accessed entries', () => {
      const smallCache = new CacheManager(2);

      smallCache.set('key1', 'value1', 60, 'v1');
      smallCache.set('key2', 'value2', 60, 'v2');

      // Access key1 more
      smallCache.get('key1');
      smallCache.get('key1');

      // This should trigger eviction of key2 (least accessed)
      smallCache.set('key3', 'value3', 60, 'v3');

      expect(smallCache.get('key1')).toBe('value1');
      expect(smallCache.get('key2')).toBeNull();
      expect(smallCache.get('key3')).toBe('value3');
    });
  });

  describe('has', () => {
    it('should return true for existing entries', () => {
      cache.set('key1', 'value', 60, 'v1');
      expect(cache.has('key1')).toBe(true);
    });

    it('should return false for missing entries', () => {
      expect(cache.has('nonexistent')).toBe(false);
    });
  });
});
