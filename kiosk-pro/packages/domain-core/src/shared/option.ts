export type Option<T> = Some<T> | None<T>;

export class Some<T> {
  readonly value: T;
  readonly isSome = true as const;
  readonly isNone = false as const;

  constructor(value: T) {
    this.value = value;
  }

  map<U>(fn: (value: T) => U): Option<U> {
    return new Some(fn(this.value));
  }

  andThen<U>(fn: (value: T) => Option<U>): Option<U> {
    return fn(this.value);
  }

  unwrap(): T {
    return this.value;
  }

  unwrapOr(_default: T): T {
    return this.value;
  }

  match<U>(patterns: { some: (value: T) => U; none: () => U }): U {
    return patterns.some(this.value);
  }
}

export class None<T> {
  readonly isSome = false as const;
  readonly isNone = true as const;

  map<U>(_fn: (value: T) => U): Option<U> {
    return new None<U>();
  }

  andThen<U>(_fn: (value: T) => Option<U>): Option<U> {
    return new None<U>();
  }

  unwrap(): never {
    throw new Error('Called unwrap on None value');
  }

  unwrapOr(defaultVal: T): T {
    return defaultVal;
  }

  match<U>(patterns: { some: (value: T) => U; none: () => U }): U {
    return patterns.none();
  }
}

export function Some_<T>(value: T): Option<T> {
  return new Some(value);
}

export function None_<T>(): Option<T> {
  return new None<T>();
}
