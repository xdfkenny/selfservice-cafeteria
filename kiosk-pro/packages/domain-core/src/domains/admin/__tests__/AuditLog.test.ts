import { describe, it, expect } from 'vitest';
import { AuditLog } from '../entities/AuditLog';

describe('AuditLog', () => {
  describe('record', () => {
    it('should create an audit log entry', () => {
      const log = AuditLog.record({
        action: 'admin_login',
        actorType: 'user',
        actorId: 'admin',
        resource: 'auth',
        ip: '192.168.1.1',
      });

      expect(log.id.value).toMatch(/^aud_/);
      expect(log.action).toBe('admin_login');
      expect(log.actorType).toBe('user');
      expect(log.actorId).toBe('admin');
    });

    it('should include details when provided', () => {
      const log = AuditLog.record({
        action: 'product_updated',
        actorType: 'user',
        actorId: 'admin-1',
        resource: 'product',
        resourceId: 'prd_123',
        details: { changes: ['price', 'stock'] },
      });

      expect(log.details).toEqual({ changes: ['price', 'stock'] });
      expect(log.resourceId).toBe('prd_123');
    });

    it('should timestamp the entry', () => {
      const before = new Date();
      const log = AuditLog.record({
        action: 'system_restart',
        actorType: 'system',
        resource: 'system',
      });
      const after = new Date();

      expect(log.timestamp.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(log.timestamp.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });

  describe('serialization', () => {
    it('should round-trip through snapshot', () => {
      const original = AuditLog.record({
        action: 'admin_login',
        actorType: 'user',
        actorId: 'admin',
        resource: 'auth',
        ip: '10.0.0.1',
        details: { browser: 'Chrome' },
      });

      const snapshot = original.toSnapshot();
      expect(snapshot.action).toBe('admin_login');
      expect(snapshot.ip).toBe('10.0.0.1');
      expect(snapshot.details).toEqual({ browser: 'Chrome' });
    });
  });
});
