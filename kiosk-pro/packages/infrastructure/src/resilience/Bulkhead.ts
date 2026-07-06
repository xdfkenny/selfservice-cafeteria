import { Semaphore } from './Semaphore';

export class BulkheadFullError extends Error {
  constructor(public readonly bulkheadName: string) {
    super(`Bulkhead '${bulkheadName}' is full`);
    this.name = 'BulkheadFullError';
  }
}

interface QueuedOperation {
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
  operation: () => Promise<unknown>;
}

export class Bulkhead {
  private semaphore: Semaphore;
  private queue: QueuedOperation[] = [];

  constructor(
    private readonly name: string,
    private readonly maxConcurrent: number,
    private readonly maxQueue: number,
  ) {
    this.semaphore = new Semaphore(maxConcurrent);
  }

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.queue.length >= this.maxQueue) {
      throw new BulkheadFullError(this.name);
    }

    return new Promise((resolve, reject) => {
      this.queue.push({
        resolve: resolve as (value: unknown) => void,
        reject,
        operation: operation as () => Promise<unknown>,
      });
      this.processQueue();
    });
  }

  private async processQueue(): Promise<void> {
    if (this.queue.length === 0) return;

    const permit = await this.semaphore.tryAcquire();
    if (!permit) return;

    const item = this.queue.shift();
    if (!item) {
      permit.release();
      return;
    }

    try {
      const result = await item.operation();
      item.resolve(result);
    } catch (error) {
      item.reject(error);
    } finally {
      permit.release();
      this.processQueue();
    }
  }
}
