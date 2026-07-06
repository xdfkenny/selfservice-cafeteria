import { AuditLogId } from '../../../shared/identifiers';

export type AuditAction =
  | 'admin_login'
  | 'admin_logout'
  | 'product_created'
  | 'product_updated'
  | 'product_deleted'
  | 'order_cancelled'
  | 'order_refunded'
  | 'face_enrolled'
  | 'face_updated'
  | 'face_deleted'
  | 'config_updated'
  | 'user_created'
  | 'user_updated'
  | 'user_deleted'
  | 'permission_denied'
  | 'system_restart'
  | 'system_update'
  | 'export_data'
  | 'import_data';

export type ActorType = 'user' | 'system' | 'kiosk' | 'peer';

export class AuditLog {
  constructor(
    public readonly id: AuditLogId,
    public readonly action: AuditAction,
    public readonly actorId: string | null,
    public readonly actorType: ActorType,
    public readonly resource: string,
    public readonly resourceId: string | null,
    public readonly details: Record<string, unknown> | null,
    public readonly ip: string | null,
    public readonly timestamp: Date,
  ) {}

  static record(props: RecordAuditProps): AuditLog {
    return new AuditLog(
      AuditLogId.generate(),
      props.action,
      props.actorId || null,
      props.actorType,
      props.resource,
      props.resourceId || null,
      props.details || null,
      props.ip || null,
      new Date(),
    );
  }

  toSnapshot(): AuditLogSnapshot {
    return {
      id: this.id.value,
      action: this.action,
      actorId: this.actorId,
      actorType: this.actorType,
      resource: this.resource,
      resourceId: this.resourceId,
      details: this.details,
      ip: this.ip,
      timestamp: this.timestamp.toISOString(),
    };
  }
}

export interface RecordAuditProps {
  action: AuditAction;
  actorId?: string;
  actorType: ActorType;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ip?: string;
}

export interface AuditLogSnapshot {
  id: string;
  action: AuditAction;
  actorId: string | null;
  actorType: ActorType;
  resource: string;
  resourceId: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  timestamp: string;
}
