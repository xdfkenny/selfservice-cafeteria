import { P2PCacheEntry } from '../crdt/SharedCatalog';

export class CacheManager {
  private cache: Map<string, P2PCacheEntry<unknown>> = new Map();
  private accessCount: Map<string, number> = new Map();
  private maxEntries: number;

  constructor(maxEntries = 1000) {
    this.maxEntries = maxEntries;
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.fetchedAt + entry.ttl * 1000) {
      this.cache.delete(key);
      this.accessCount.delete(key);
      return null;
    }

    this.accessCount.set(key, (this.accessCount.get(key) || 0) + 1);
    return entry.data as T;
  }

  set<T>(key: string, data: T, ttl: number, versionHash: string): void {
    if (this.cache.size >= this.maxEntries) {
      this.evict();
    }

    this.cache.set(key, {
      data,
      versionHash,
      fetchedAt: Date.now(),
      ttl,
    } as P2PCacheEntry<unknown>);

    this.accessCount.set(key, 1);
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    if (Date.now() > entry.fetchedAt + entry.ttl * 1000) {
      this.cache.delete(key);
      this.accessCount.delete(key);
      return false;
    }

    return true;
  }

  getVersionHash(key: string): string | null {
    const entry = this.cache.get(key);
    return entry?.versionHash || null;
  }

  clear(): void {
    this.cache.clear();
    this.accessCount.clear();
  }

  size(): number {
    return this.cache.size;
  }

  getStats(): CacheStats {
    return {
      size: this.cache.size,
      maxEntries: this.maxEntries,
      hits: Array.from(this.accessCount.values()).reduce((a, b) => a + b, 0),
      keys: Array.from(this.cache.keys()),
    };
  }

  private evict(): void {
    let leastUsedKey = '';
    let leastUsedCount = Infinity;

    for (const [key, count] of this.accessCount) {
      if (count < leastUsedCount) {
        leastUsedCount = count;
        leastUsedKey = key;
      }
    }

    if (leastUsedKey) {
      this.cache.delete(leastUsedKey);
      this.accessCount.delete(leastUsedKey);
    }
  }
}

export interface CacheStats {
  size: number;
  maxEntries: number;
  hits: number;
  keys: string[];
}
