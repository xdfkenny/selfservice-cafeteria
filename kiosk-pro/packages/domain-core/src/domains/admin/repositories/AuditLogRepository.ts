import { AuditLog, AuditAction, ActorType } from '../entities/AuditLog';

export interface AuditLogRepository {
  findRecent(limit?: number): Promise<AuditLog[]>;
  findByAction(action: AuditAction): Promise<AuditLog[]>;
  findByActor(actorId: string, actorType: ActorType): Promise<AuditLog[]>;
  findByDateRange(start: Date, end: Date): Promise<AuditLog[]>;
  save(log: AuditLog): Promise<void>;
  count(): Promise<number>;
}
