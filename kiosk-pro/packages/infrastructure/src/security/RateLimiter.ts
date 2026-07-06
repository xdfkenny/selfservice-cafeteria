export class RateLimiter {
  private attempts: Map<string, number[]> = new Map();

  constructor(
    private maxAttempts: number,
    private windowMs: number,
  ) {}

  isLimited(key: string): boolean {
    const now = Date.now();
    const timestamps = this.attempts.get(key) || [];
    const recent = timestamps.filter((t) => now - t < this.windowMs);

    this.attempts.set(key, recent);
    return recent.length >= this.maxAttempts;
  }

  increment(key: string): void {
    const timestamps = this.attempts.get(key) || [];
    timestamps.push(Date.now());
    this.attempts.set(key, timestamps);
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  getRemainingAttempts(key: string): number {
    const now = Date.now();
    const timestamps = this.attempts.get(key) || [];
    const recent = timestamps.filter((t) => now - t < this.windowMs);
    return Math.max(0, this.maxAttempts - recent.length);
  }
}
