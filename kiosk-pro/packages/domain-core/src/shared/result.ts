import { DomainError } from './errors';

export type Result<T, E = DomainError> = Ok<T, E> | Err<T, E>;

export class Ok<T, E = DomainError> {
  readonly value: T;
  readonly isOk = true as const;
  readonly isErr = false as const;

  constructor(value: T) {
    this.value = value;
  }

  map<U>(fn: (value: T) => U): Result<U, E> {
    return new Ok(fn(this.value));
  }

  mapErr<F>(_fn: (error: E) => F): Result<T, F> {
    return this as unknown as Result<T, F>;
  }

  andThen<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    return fn(this.value);
  }

  unwrap(): T {
    return this.value;
  }

  unwrapOr(_default: T): T {
    return this.value;
  }

  unwrapErr(): never {
    throw new Error('Called unwrapErr on Ok value');
  }

  match<U>(patterns: { ok: (value: T) => U; err: (error: E) => U }): U {
    return patterns.ok(this.value);
  }
}

export class Err<T, E = DomainError> {
  readonly error: E;
  readonly isOk = false as const;
  readonly isErr = true as const;

  constructor(error: E) {
    this.error = error;
  }

  map<U>(_fn: (value: T) => U): Result<U, E> {
    return this as unknown as Result<U, E>;
  }

  mapErr<F>(fn: (error: E) => F): Result<T, F> {
    return new Err(fn(this.error));
  }

  andThen<U>(_fn: (value: T) => Result<U, E>): Result<U, E> {
    return this as unknown as Result<U, E>;
  }

  unwrap(): never {
    throw this.error;
  }

  unwrapOr(defaultVal: T): T {
    return defaultVal;
  }

  unwrapErr(): E {
    return this.error;
  }

  match<U>(patterns: { ok: (value: T) => U; err: (error: E) => U }): U {
    return patterns.err(this.error);
  }
}

export function Ok_<T, E = DomainError>(value: T): Result<T, E> {
  return new Ok(value);
}

export function Err_<T, E = DomainError>(error: E): Result<T, E> {
  return new Err(error);
}
