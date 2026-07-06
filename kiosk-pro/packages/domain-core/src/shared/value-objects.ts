import { DomainError } from './errors';
import { Result, Ok_ as Ok, Err_ as Err } from './result';

export type CurrencyCode = 'CLP' | 'USD' | 'EUR';

export class Money {
  constructor(
    public readonly amount: number,
    public readonly currency: CurrencyCode = 'CLP',
  ) {
    if (amount < 0) throw new DomainError('Money cannot be negative');
    if (!Number.isInteger(amount))
      throw new DomainError('Money must be integer (cents)');
  }

  static from(amount: number, currency: CurrencyCode = 'CLP'): Money {
    return new Money(amount, currency);
  }

  static zero(currency: CurrencyCode = 'CLP'): Money {
    return new Money(0, currency);
  }

  add(other: Money): Money {
    if (other.currency !== this.currency) {
      throw new DomainError('Cannot add different currencies');
    }
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Result<Money, DomainError> {
    if (other.currency !== this.currency) {
      return Err(new DomainError('Cannot subtract different currencies'));
    }
    if (other.amount > this.amount) {
      return Err(new DomainError('Insufficient funds'));
    }
    return Ok(new Money(this.amount - other.amount, this.currency));
  }

  multiply(quantity: number): Money {
    if (quantity < 0) throw new DomainError('Cannot multiply by negative');
    return new Money(this.amount * quantity, this.currency);
  }

  isGreaterThan(other: Money): boolean {
    return this.amount > other.amount;
  }

  isZero(): boolean {
    return this.amount === 0;
  }

  format(): string {
    const formatter = new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: this.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    return formatter.format(this.amount);
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency;
  }

  toSnapshot(): MoneySnapshot {
    return { amount: this.amount, currency: this.currency };
  }

  static fromSnapshot(snapshot: MoneySnapshot): Money {
    const currency = ['CLP', 'USD', 'EUR'].includes(snapshot.currency)
      ? (snapshot.currency as CurrencyCode)
      : 'CLP';
    return new Money(snapshot.amount, currency);
  }
}

export interface MoneySnapshot {
  amount: number;
  currency: string;
}

export class LocalizedString {
  private constructor(public readonly translations: Record<string, string>) {
    if (Object.keys(translations).length === 0) {
      throw new DomainError('LocalizedString must have at least one translation');
    }
  }

  static create(translations: Record<string, string>): LocalizedString {
    return new LocalizedString(translations);
  }

  static single(value: string, locale = 'en'): LocalizedString {
    return new LocalizedString({ [locale]: value });
  }

  get(locale: string, fallback = 'en'): string {
    return this.translations[locale] || this.translations[fallback] || '';
  }

  get value(): string {
    return this.translations['en'] || Object.values(this.translations)[0] || '';
  }

  equals(other: LocalizedString): boolean {
    return JSON.stringify(this.translations) === JSON.stringify(other.translations);
  }
}

export class Email {
  constructor(public readonly value: string) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      throw new DomainError(`Invalid email: ${value}`);
    }
  }

  equals(other: Email): boolean {
    return this.value.toLowerCase() === other.value.toLowerCase();
  }
}

export class ImageUrl {
  constructor(
    public readonly url: string,
    public readonly alt: LocalizedString,
  ) {
    try {
      new URL(url);
    } catch {
      throw new DomainError(`Invalid image URL: ${url}`);
    }
  }

  get thumbnail(): string {
    return this.url.replace(/\/images\//, '/images/thumbnails/');
  }
}

export class StockQuantity {
  constructor(public readonly value: number) {
    if (value < 0) throw new DomainError('Stock cannot be negative');
    if (!Number.isInteger(value))
      throw new DomainError('Stock must be integer');
  }

  isAvailable(quantity = 1): boolean {
    return this.value >= quantity;
  }

  reduce(quantity: number): Result<StockQuantity, DomainError> {
    if (quantity > this.value) {
      return Err(new DomainError('Insufficient stock'));
    }
    return Ok(new StockQuantity(this.value - quantity));
  }

  increase(quantity: number): StockQuantity {
    return new StockQuantity(this.value + quantity);
  }
}

export class Discount {
  constructor(
    public readonly type: 'percentage' | 'fixed',
    public readonly value: number,
    public readonly code?: string,
  ) {
    if (value < 0) throw new DomainError('Discount cannot be negative');
    if (type === 'percentage' && value > 100) {
      throw new DomainError('Percentage discount cannot exceed 100');
    }
  }

  applyTo(price: Money): Money {
    if (this.type === 'percentage') {
      const discount = Math.round(price.amount * (this.value / 100));
      return new Money(price.amount - discount, price.currency);
    }
    const discounted = Math.max(0, price.amount - this.value);
    return new Money(discounted, price.currency);
  }
}

export class Endpoint {
  constructor(
    public readonly host: string,
    public readonly port: number,
    public readonly protocol: 'http' | 'https' | 'tcp' = 'tcp',
  ) {
    if (port < 0 || port > 65535) throw new DomainError('Invalid port');
  }

  get url(): string {
    return `${this.protocol}://${this.host}:${this.port}`;
  }

  equals(other: Endpoint): boolean {
    return this.host === other.host && this.port === other.port;
  }
}
