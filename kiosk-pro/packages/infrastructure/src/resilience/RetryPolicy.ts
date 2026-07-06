export class NetworkError extends Error {
  constructor(message = 'Network error') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class TimeoutError extends Error {
  constructor(message = 'Operation timed out') {
    super(message);
    this.name = 'TimeoutError';
  }
}

export interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  jitter: boolean;
  retryableErrors?: Array<new (...args: any[]) => Error>;
  onRetry?: (attempt: number, error: Error, delay: number) => void;
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  config: RetryConfig,
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;

      const isRetryable =
        (config.retryableErrors || []).some((ErrorClass) => error instanceof ErrorClass) ||
        error instanceof NetworkError ||
        error instanceof TimeoutError;

      if (!isRetryable || attempt === config.maxAttempts) {
        throw error;
      }

      const delay = calculateDelay(attempt, config);
      config.onRetry?.(attempt, lastError, delay);

      await sleep(delay);
    }
  }

  throw lastError!;
}

function calculateDelay(attempt: number, config: RetryConfig): number {
  const exponential = config.baseDelay * Math.pow(2, attempt - 1);
  const capped = Math.min(exponential, config.maxDelay);

  if (!config.jitter) return capped;

  return Math.floor(capped / 2 + Math.random() * (capped / 2));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
