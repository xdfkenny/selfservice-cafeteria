import { nanoid } from 'nanoid';

const PREFIXES = {
  product: 'prd',
  order: 'ord',
  user: 'usr',
  faceRecord: 'fac',
  peer: 'pee',
  category: 'cat',
  announcement: 'ann',
  auditLog: 'aud',
  session: 'ses',
} as const;

type IdPrefixKey = keyof typeof PREFIXES;

export class EntityId<T extends string> {
  constructor(public readonly value: string) {
    if (!value || value.length === 0) {
      throw new Error('EntityId cannot be empty');
    }
  }

  equals(other: EntityId<T>): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }

  toJSON(): string {
    return this.value;
  }
}

function createId<T extends string>(key: IdPrefixKey): EntityId<T> {
  return new EntityId<T>(`${PREFIXES[key]}_${nanoid(16)}`);
}

export class ProductId extends EntityId<'product'> {
  static generate(): ProductId {
    return createId('product');
  }
  static from(value: string): ProductId {
    return new ProductId(value) as ProductId;
  }
}

export class OrderId extends EntityId<'order'> {
  static generate(): OrderId {
    return createId('order');
  }
  static from(value: string): OrderId {
    return new OrderId(value) as OrderId;
  }
}

export class UserId extends EntityId<'user'> {
  static generate(): UserId {
    return createId('user');
  }
  static from(value: string): UserId {
    return new UserId(value) as UserId;
  }
}

export class FaceRecordId extends EntityId<'faceRecord'> {
  static generate(): FaceRecordId {
    return createId('faceRecord');
  }
  static from(value: string): FaceRecordId {
    return new FaceRecordId(value) as FaceRecordId;
  }
}

export class PeerId extends EntityId<'peer'> {
  static generate(): PeerId {
    return createId('peer');
  }
  static from(value: string): PeerId {
    return new PeerId(value) as PeerId;
  }
}

export class CategoryId extends EntityId<'category'> {
  static generate(): CategoryId {
    return createId('category');
  }
  static from(value: string): CategoryId {
    return new CategoryId(value) as CategoryId;
  }
}

export class OrderItemId extends EntityId<'orderItem'> {
  static generate(): OrderItemId {
    return new EntityId(`itm_${nanoid(16)}`) as OrderItemId;
  }
  static from(value: string): OrderItemId {
    return new OrderItemId(value) as OrderItemId;
  }
}

export class AuditLogId extends EntityId<'auditLog'> {
  static generate(): AuditLogId {
    return createId('auditLog');
  }
  static from(value: string): AuditLogId {
    return new AuditLogId(value) as AuditLogId;
  }
}

export class SKU {
  constructor(public readonly value: string) {
    if (!value || value.length < 3) {
      throw new Error('SKU must be at least 3 characters');
    }
  }

  equals(other: SKU): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

export class Version {
  constructor(public readonly value: number) {
    if (value < 0) throw new Error('Version cannot be negative');
  }

  increment(): Version {
    return new Version(this.value + 1);
  }

  equals(other: Version): boolean {
    return this.value === other.value;
  }

  compareTo(other: Version): number {
    return this.value - other.value;
  }
}
