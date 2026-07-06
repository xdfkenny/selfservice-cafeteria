import { FaceRecordId } from '../../../shared/identifiers';
import { Money } from '../../../shared/value-objects';
import { Option, Some_ as Some, None_ as None } from '../../../shared/option';
import { Result, Ok_ as Ok, Err_ as Err } from '../../../shared/result';
import { FaceEmbedding } from './FaceEmbedding';
import {
  FaceAuthError,
  InvalidPinError,
  InsufficientBalanceError,
  PinNotSetError,
} from '../errors';

export type PinHash = string;

export class FaceRecord {
  private constructor(
    public readonly id: FaceRecordId,
    public readonly embedding: FaceEmbedding,
    public readonly pinHash: Option<PinHash>,
    public readonly balance: Money,
    public readonly name: Option<string>,
    public readonly email: Option<string>,
    public readonly createdAt: Date,
    public readonly lastUsedAt: Date,
    public readonly version: number,
  ) {}

  static enroll(
    embedding: FaceEmbedding,
    pin: Option<string>,
    pinHasher: (pin: string) => string,
  ): Result<FaceRecord, FaceAuthError> {
    const pinHash = pin.match({
      some: (p) => Some(pinHasher(p)),
      none: () => None<string>(),
    });

    return Ok(new FaceRecord(
      FaceRecordId.generate(),
      embedding,
      pinHash,
      Money.zero(),
      None(),
      None(),
      new Date(),
      new Date(),
      1,
    ));
  }

  verify(embedding: FaceEmbedding, threshold: number): boolean {
    const similarity = this.embedding.cosineSimilarity(embedding);
    return similarity >= threshold;
  }

  verifyPin(pin: string, pinVerifier: (pin: string, hash: string) => boolean): Result<void, FaceAuthError> {
    return this.pinHash.match({
      some: (hash) => {
        if (pinVerifier(pin, hash)) {
          return Ok(undefined);
        }
        return Err(new InvalidPinError());
      },
      none: () => Err(new PinNotSetError()),
    });
  }

  debit(amount: Money): Result<FaceRecord, FaceAuthError> {
    const newBalanceResult = this.balance.subtract(amount);
    if (newBalanceResult.isErr) {
      return Err(new InsufficientBalanceError(this.balance.amount, amount.amount));
    }

    return Ok(new FaceRecord(
      this.id, this.embedding, this.pinHash,
      newBalanceResult.value, this.name, this.email,
      this.createdAt, new Date(), this.version + 1,
    ));
  }

  credit(amount: Money): Result<FaceRecord, FaceAuthError> {
    if (amount.isZero()) {
      return Ok(this);
    }

    return Ok(new FaceRecord(
      this.id, this.embedding, this.pinHash,
      this.balance.add(amount), this.name, this.email,
      this.createdAt, new Date(), this.version + 1,
    ));
  }

  changePin(
    oldPin: string,
    newPin: string,
    pinVerifier: (pin: string, hash: string) => boolean,
    pinHasher: (pin: string) => string,
  ): Result<FaceRecord, FaceAuthError> {
    const verifyResult = this.verifyPin(oldPin, pinVerifier);
    if (verifyResult.isErr) return Err(verifyResult.error);

    return Ok(new FaceRecord(
      this.id, this.embedding, Some(pinHasher(newPin)),
      this.balance, this.name, this.email,
      this.createdAt, new Date(), this.version + 1,
    ));
  }

  setPin(
    pin: string,
    pinHasher: (pin: string) => string,
  ): FaceRecord {
    return new FaceRecord(
      this.id, this.embedding, Some(pinHasher(pin)),
      this.balance, this.name, this.email,
      this.createdAt, new Date(), this.version + 1,
    );
  }

  updateName(name: string): FaceRecord {
    return new FaceRecord(
      this.id, this.embedding, this.pinHash,
      this.balance, Some(name), this.email,
      this.createdAt, new Date(), this.version + 1,
    );
  }

  updateEmail(email: string): FaceRecord {
    return new FaceRecord(
      this.id, this.embedding, this.pinHash,
      this.balance, this.name, Some(email),
      this.createdAt, new Date(), this.version + 1,
    );
  }

  updateEmbedding(embedding: FaceEmbedding): FaceRecord {
    return new FaceRecord(
      this.id, embedding, this.pinHash,
      this.balance, this.name, this.email,
      this.createdAt, new Date(), this.version + 1,
    );
  }

  hasPin(): boolean {
    return this.pinHash.isSome;
  }

  toSnapshot(): FaceRecordSnapshot {
    return {
      id: this.id.value,
      embedding: this.embedding.toArray(),
      hasPin: this.pinHash.isSome,
      balance: this.balance.toSnapshot(),
      name: this.name.match({
        some: (n) => n,
        none: () => null,
      }),
      email: this.email.match({
        some: (e) => e,
        none: () => null,
      }),
      createdAt: this.createdAt.toISOString(),
      lastUsedAt: this.lastUsedAt.toISOString(),
      version: this.version,
    };
  }
}

export interface FaceRecordSnapshot {
  id: string;
  embedding: number[];
  hasPin: boolean;
  balance: { amount: number; currency: string };
  name: string | null;
  email: string | null;
  createdAt: string;
  lastUsedAt: string;
  version: number;
}
