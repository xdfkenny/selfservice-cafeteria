declare module 'unstorage' {
  export interface StorageMeta {
    [key: string]: unknown
  }

  export interface StorageValue {
    [key: string]: unknown
  }

  export interface StorageDriver {
    [key: string]: unknown
  }

  export interface UnstorageOptions {
    driver?: StorageDriver
    [key: string]: unknown
  }

  export interface Storage {
    getItem<T = unknown>(key: string): Promise<T | null>
    getItemRaw<T = unknown>(key: string): Promise<T | null>
    setItem<T = unknown>(key: string, value: T): Promise<void>
    setItemRaw<T = unknown>(key: string, value: T): Promise<void>
    removeItem(key: string): Promise<void>
    getKeys(base?: string): Promise<string[]>
    clear(): Promise<void>
    dispose(): Promise<void>
    hasItem(key: string): Promise<boolean>
    getMeta(key: string): Promise<StorageMeta>
    setMeta(key: string, value: StorageMeta): Promise<void>
    removeMeta(key: string): Promise<void>
    watch(callback: (event: string, key: string) => void): Promise<() => void>
    unwatch(): Promise<void>
  }

  export function createStorage(options?: UnstorageOptions): Storage
  export function defineDriver(factory: (opts?: unknown) => StorageDriver): (opts?: unknown) => StorageDriver
}

declare module 'unstorage/drivers/fs-lite' {
  import type { StorageDriver } from 'unstorage'
  interface FsLiteOptions {
    base?: string
    [key: string]: unknown
  }
  export default function fsLiteDriver(opts?: FsLiteOptions): StorageDriver
}
