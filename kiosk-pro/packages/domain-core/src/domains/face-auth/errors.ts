import { DomainError } from '../../shared/errors';

export class FaceAuthError extends DomainError {
  constructor(message: string, code = 'FACE_AUTH_ERROR', details?: Record<string, unknown>) {
    super(message, code, details);
    this.name = 'FaceAuthError';
  }
}

export class FaceNotRecognizedError extends FaceAuthError {
  constructor() {
    super('Face not recognized', 'FACE_NOT_RECOGNIZED');
  }
}

export class FaceAlreadyEnrolledError extends FaceAuthError {
  constructor() {
    super('Face already enrolled', 'FACE_ALREADY_ENROLLED');
  }
}

export class InvalidPinError extends FaceAuthError {
  constructor() {
    super('Invalid PIN', 'INVALID_PIN');
  }
}

export class InsufficientBalanceError extends FaceAuthError {
  constructor(balance: number, required: number) {
    super(
      `Insufficient balance: ${balance} < ${required}`,
      'INSUFFICIENT_BALANCE',
      { balance, required },
    );
  }
}

export class PinNotSetError extends FaceAuthError {
  constructor() {
    super('PIN not set for this record', 'PIN_NOT_SET');
  }
}
