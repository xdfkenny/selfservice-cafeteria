export class Semaphore {
  private permits: number;
  private waiting: Array<(permit: { release: () => void }) => void> = [];

  constructor(initial: number) {
    this.permits = initial;
  }

  async tryAcquire(): Promise<{ release: () => void } | null> {
    if (this.permits > 0) {
      this.permits--;
      return { release: () => this.release() };
    }

    return new Promise((resolve) => {
      this.waiting.push(resolve);
    });
  }

  private release(): void {
    const next = this.waiting.shift();
    if (next) {
      next({ release: () => this.release() });
    } else {
      this.permits++;
    }
  }
}
