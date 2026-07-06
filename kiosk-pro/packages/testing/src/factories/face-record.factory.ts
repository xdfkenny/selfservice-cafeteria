import { faker } from '@faker-js/faker';
import { FaceRecord, FaceEmbedding, Option, None_ as None, Money } from '@kiosk-pro/domain-core';

export class FaceRecordFactory {
  static create(overrides: Partial<{
    embedding: FaceEmbedding;
    pin: Option<string>;
    name: Option<string>;
    email: Option<string>;
    balance: number;
  }> = {}) {
    const embedding = overrides.embedding || FaceEmbedding.fromArray(
      Array.from({ length: 512 }, () => faker.number.float({ min: -1, max: 1 })),
    );

    const result = FaceRecord.enroll(
      embedding,
      overrides.pin ?? None(),
      (pin: string) => `hashed_${pin}`,
    );

    if (result.isErr) throw result.error;

    let record = result.value;

    if (overrides.balance != null) {
      record = record.credit(new Money(overrides.balance)).unwrap();
    }

    if (overrides.name) {
      record = record.updateName(overrides.name.unwrap());
    }

    return record;
  }
}
