import { DomainError } from '../errors';

export type Role = 'admin' | 'manager' | 'cashier' | 'kiosk' | 'system';

export interface Permission {
  resource: string;
  action: 'create' | 'read' | 'update' | 'delete' | 'manage' | '*';
  conditions?: Record<string, unknown>;
}

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: [{ resource: '*', action: '*' }],
  manager: [
    { resource: 'product', action: 'manage' },
    { resource: 'order', action: 'read' },
    { resource: 'config', action: 'update' },
    { resource: 'report', action: 'read' },
  ],
  cashier: [
    { resource: 'order', action: 'create' },
    { resource: 'order', action: 'read' },
    { resource: 'order', action: 'update' },
  ],
  kiosk: [
    { resource: 'product', action: 'read' },
    { resource: 'order', action: 'create' },
  ],
  system: [
    { resource: 'p2p', action: '*' },
    { resource: 'sync', action: '*' },
  ],
};

export class RBACService {
  hasPermission(role: Role, required: Permission): boolean {
    if (role === 'admin') return true;

    const permissions = ROLE_PERMISSIONS[role];
    if (!permissions) return false;

    return permissions.some(
      (p) =>
        (p.resource === required.resource || p.resource === '*') &&
        (p.action === required.action || p.action === '*'),
    );
  }

  requirePermission(role: Role, required: Permission): void {
    if (!this.hasPermission(role, required)) {
      throw new DomainError(
        `Role ${role} does not have permission to ${required.action} ${required.resource}`,
        'FORBIDDEN',
      );
    }
  }

  getPermissions(role: Role): Permission[] {
    return ROLE_PERMISSIONS[role] || [];
  }

  canAccessResource(role: Role, resource: string): boolean {
    if (role === 'admin') return true;
    return ROLE_PERMISSIONS[role]?.some(
      (p) => p.resource === resource || p.resource === '*',
    );
  }
}

export class AdminSession {
  constructor(
    public readonly token: string,
    public readonly userId: string,
    public readonly role: Role,
    public readonly createdAt: Date,
    public readonly expiresAt: Date,
  ) {}

  isValid(): boolean {
    return new Date() < this.expiresAt;
  }

  isExpired(): boolean {
    return new Date() >= this.expiresAt;
  }
}
