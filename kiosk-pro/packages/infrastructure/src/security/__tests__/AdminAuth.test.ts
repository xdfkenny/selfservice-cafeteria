import { describe, it, expect, beforeEach } from 'vitest';
import { AdminAuthService } from '../AdminAuth';

describe('AdminAuthService', () => {
  let auth: AdminAuthService;

  beforeEach(() => {
    auth = new AdminAuthService({
      adminCredentials: 'admin:1234',
      sessionSecret: 'test-secret-min-16-chars!',
      sessionDurationMs: 60000,
    });
  });

  describe('authenticate', () => {
    it('should authenticate with valid credentials', async () => {
      const result = await auth.authenticate('admin', '1234', '127.0.0.1');

      expect(result.isOk).toBe(true);
      expect(result.unwrap().role).toBe('admin');
    });

    it('should reject invalid username', async () => {
      const result = await auth.authenticate('wrong', '1234', '127.0.0.1');

      expect(result.isErr).toBe(true);
    });

    it('should reject invalid PIN', async () => {
      const result = await auth.authenticate('admin', '0000', '127.0.0.1');

      expect(result.isErr).toBe(true);
    });
  });

  describe('validateSession', () => {
    it('should validate a valid session', async () => {
      const result = await auth.authenticate('admin', '1234', '127.0.0.1');
      const session = result.unwrap();

      const validated = auth.validateSession(session.token);
      expect(validated).not.toBeNull();
      expect(validated!.userId).toBe('admin');
    });

    it('should reject invalid session token', () => {
      const validated = auth.validateSession('invalid-token');
      expect(validated).toBeNull();
    });
  });

  describe('invalidateSession', () => {
    it('should invalidate an active session', async () => {
      const result = await auth.authenticate('admin', '1234', '127.0.0.1');
      const session = result.unwrap();

      auth.invalidateSession(session.token);
      const validated = auth.validateSession(session.token);
      expect(validated).toBeNull();
    });
  });
});
