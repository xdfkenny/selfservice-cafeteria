import { DomainError } from '../../shared/errors';

export class UserError extends DomainError {
  constructor(message: string, code = 'USER_ERROR', details?: Record<string, unknown>) {
    super(message, code, details);
    this.name = 'UserError';
  }
}

export class UserNotFoundError extends UserError {
  constructor(id: string) {
    super(`User with id ${id} not found`, 'USER_NOT_FOUND', { userId: id });
  }
}

export class DuplicateUserError extends UserError {
  constructor(email: string) {
    super(`User with email ${email} already exists`, 'DUPLICATE_USER', { email });
  }
}

export class InvalidCredentialsError extends UserError {
  constructor() {
    super('Invalid credentials', 'INVALID_CREDENTIALS');
  }
}
