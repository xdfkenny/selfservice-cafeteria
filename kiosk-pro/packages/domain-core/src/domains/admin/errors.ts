import { DomainError } from '../../shared/errors';

export class AdminError extends DomainError {
  constructor(message: string, code = 'ADMIN_ERROR', details?: Record<string, unknown>) {
    super(message, code, details);
    this.name = 'AdminError';
  }
}

export class ConfigurationError extends AdminError {
  constructor(key: string, message: string) {
    super(`Configuration error for ${key}: ${message}`, 'CONFIG_ERROR', { key });
  }
}
