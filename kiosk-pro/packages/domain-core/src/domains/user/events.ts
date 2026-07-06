import { DomainEvent } from '../../shared/events';
import { UserId } from '../../shared/identifiers';

export class UserCreatedEvent extends DomainEvent {
  readonly eventName = 'user.created';

  constructor(public readonly userId: UserId) {
    super();
  }
}

export class UserLoggedInEvent extends DomainEvent {
  readonly eventName = 'user.logged_in';

  constructor(public readonly userId: UserId) {
    super();
  }
}

export class UserRoleChangedEvent extends DomainEvent {
  readonly eventName = 'user.role_changed';

  constructor(
    public readonly userId: UserId,
    public readonly oldRole: string,
    public readonly newRole: string,
  ) {
    super();
  }
}
