import { DomainEvent } from '../../shared/events';
import { FaceRecordId } from '../../shared/identifiers';
import { Money } from '../../shared/value-objects';

export class FaceEnrolledEvent extends DomainEvent {
  readonly eventName = 'face.enrolled';

  constructor(
    public readonly recordId: FaceRecordId,
    public readonly hasPin: boolean,
  ) {
    super();
  }
}

export class FaceVerifiedEvent extends DomainEvent {
  readonly eventName = 'face.verified';

  constructor(
    public readonly recordId: FaceRecordId,
    public readonly confidence: number,
  ) {
    super();
  }
}

export class FaceBalanceDebitedEvent extends DomainEvent {
  readonly eventName = 'face.balance.debited';

  constructor(
    public readonly recordId: FaceRecordId,
    public readonly amount: Money,
    public readonly newBalance: Money,
  ) {
    super();
  }
}

export class FaceBalanceCreditedEvent extends DomainEvent {
  readonly eventName = 'face.balance.credited';

  constructor(
    public readonly recordId: FaceRecordId,
    public readonly amount: Money,
    public readonly newBalance: Money,
  ) {
    super();
  }
}
