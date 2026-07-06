import { describe, it, expect } from 'vitest';
import { HMACAuth } from '../../p2p/auth/HMACAuth';

describe('HMACAuth', () => {
  const secret = 'test-secret-min-16-chars!';

  describe('generateToken / verifyToken', () => {
    it('should verify its own token', () => {
      const auth = new HMACAuth(secret);
      const token = auth.generateToken('peer-1');

      expect(auth.verifyToken('peer-1', token)).toBe(true);
    });

    it('should reject tampered token', () => {
      const auth = new HMACAuth(secret);
      const token = auth.generateToken('peer-1');

      expect(auth.verifyToken('peer-2', token)).toBe(false);
      expect(auth.verifyToken('peer-1', token + 'x')).toBe(false);
    });

    it('should reject mismatched peer IDs', () => {
      const auth = new HMACAuth(secret);
      const token = auth.generateToken('peer-1');

      expect(auth.verifyToken('peer-2', token)).toBe(false);
    });
  });

  describe('sign / verify', () => {
    it('should verify its own signature', () => {
      const auth = new HMACAuth(secret);
      const signature = auth.sign('hello world');

      expect(auth.verify('hello world', signature)).toBe(true);
    });

    it('should reject wrong message', () => {
      const auth = new HMACAuth(secret);
      const signature = auth.sign('hello world');

      expect(auth.verify('hello wrld', signature)).toBe(false);
    });

    it('should reject tampered signature', () => {
      const auth = new HMACAuth(secret);
      const signature = auth.sign('hello world');

      expect(auth.verify('hello world', signature + 'x')).toBe(false);
    });
  });
});
