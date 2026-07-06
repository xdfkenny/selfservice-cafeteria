import { EventEmitter } from 'events';
import { getLogger } from '../observability/logger';

export type CircuitState = 'closed' | 'open' | 'half-open';

export interface CircuitBreakerConfig {
  failureThreshold: number;
  successThreshold: number;
  timeout: number;
  halfOpenMaxCalls: number;
}

export class CircuitBreakerOpenError extends Error {
  constructor(public readonly breakerName: string) {
    super(`Circuit breaker '${breakerName}' is open`);
    this.name = 'CircuitBreakerOpenError';
  }
}

export class CircuitBreaker {
  private state: CircuitState = 'closed';
  private failures = 0;
  private successes = 0;
  private lastFailureTime = 0;
  private halfOpenCalls = 0;
  private readonly emitter = new EventEmitter();
  private readonly logger = getLogger();

  constructor(
    private readonly name: string,
    private readonly config: CircuitBreakerConfig,
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > this.config.timeout) {
        this.transitionTo('half-open');
      } else {
        throw new CircuitBreakerOpenError(this.name);
      }
    }

    if (
      this.state === 'half-open' &&
      this.halfOpenCalls >= this.config.halfOpenMaxCalls
    ) {
      throw new CircuitBreakerOpenError(this.name);
    }

    if (this.state === 'half-open') {
      this.halfOpenCalls++;
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  getState(): CircuitState {
    return this.state;
  }

  onStateChange(
    callback: (event: {
      name: string;
      from: CircuitState;
      to: CircuitState;
    }) => void,
  ): () => void {
    this.emitter.on('stateChange', callback);
    return () => this.emitter.off('stateChange', callback);
  }

  private onSuccess(): void {
    this.failures = 0;

    if (this.state === 'half-open') {
      this.successes++;
      if (this.successes >= this.config.successThreshold) {
        this.transitionTo('closed');
      }
    }
  }

  private onFailure(): void {
    this.failures++;
    this.lastFailureTime = Date.now();
    this.successes = 0;
    this.halfOpenCalls = 0;

    if (this.failures >= this.config.failureThreshold) {
      this.transitionTo('open');
    }
  }

  private transitionTo(newState: CircuitState): void {
    const oldState = this.state;
    this.state = newState;

    if (newState === 'closed') {
      this.failures = 0;
      this.successes = 0;
      this.halfOpenCalls = 0;
    }

    this.emitter.emit('stateChange', { name: this.name, from: oldState, to: newState });
    this.logger.warn(
      { breaker: this.name, from: oldState, to: newState },
      'Circuit breaker state changed',
    );
  }
}
