import { Money } from '../../../shared/value-objects';


export type PaymentMethod = 'card' | 'cash' | 'face_balance' | 'mobile';
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';

export class PaymentInfo {
  constructor(
    public readonly method: PaymentMethod,
    public readonly amount: Money,
    public readonly status: PaymentStatus,
    public readonly reference?: string,
    public readonly metadata?: PaymentMetadata,
    public readonly processedAt?: Date,
    public readonly errorMessage?: string,
  ) {}

  static create(method: PaymentMethod, amount: Money): PaymentInfo {
    return new PaymentInfo(method, amount, 'pending');
  }

  markProcessing(reference: string): PaymentInfo {
    return new PaymentInfo(
      this.method, this.amount, 'processing', reference,
      this.metadata, undefined, undefined,
    );
  }

  markCompleted(reference?: string): PaymentInfo {
    return new PaymentInfo(
      this.method, this.amount, 'completed',
      reference || this.reference,
      this.metadata, new Date(), undefined,
    );
  }

  markFailed(errorMessage: string): PaymentInfo {
    return new PaymentInfo(
      this.method, this.amount, 'failed',
      this.reference, this.metadata, undefined, errorMessage,
    );
  }

  markRefunded(): PaymentInfo {
    return new PaymentInfo(
      this.method, this.amount, 'refunded',
      this.reference, this.metadata, this.processedAt, undefined,
    );
  }

  isSuccessful(): boolean {
    return this.status === 'completed';
  }
}

export interface PaymentMetadata {
  cardLastFour?: string;
  cardBrand?: string;
  installments?: number;
  terminalId?: string;
  authorizationCode?: string;
  transactionId?: string;
}
