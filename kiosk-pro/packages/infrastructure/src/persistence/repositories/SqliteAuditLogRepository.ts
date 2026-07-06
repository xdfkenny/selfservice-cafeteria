import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { AuditLog, AuditAction, ActorType, AuditLogRepository } from '@kiosk-pro/domain-core';
import { DatabaseClient } from '../database';
import { auditLogs } from '../schema';
import type { Logger } from 'pino';

export class SqliteAuditLogRepository implements AuditLogRepository {
  constructor(private db: DatabaseClient, private logger: Logger) {}

  async findRecent(limit = 100): Promise<AuditLog[]> {
    const rows = await this.db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.timestamp))
      .limit(limit);

    return rows.map((r) => this.rowToAuditLog(r));
  }

  async findByAction(action: AuditAction): Promise<AuditLog[]> {
    const rows = await this.db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, action))
      .orderBy(desc(auditLogs.timestamp));

    return rows.map((r) => this.rowToAuditLog(r));
  }

  async findByActor(actorId: string, actorType: ActorType): Promise<AuditLog[]> {
    const rows = await this.db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.actorId, actorId),
          eq(auditLogs.actorType, actorType),
        ),
      )
      .orderBy(desc(auditLogs.timestamp));

    return rows.map((r) => this.rowToAuditLog(r));
  }

  async findByDateRange(start: Date, end: Date): Promise<AuditLog[]> {
    const rows = await this.db
      .select()
      .from(auditLogs)
      .where(
        and(
          gte(auditLogs.timestamp, start),
          lte(auditLogs.timestamp, end),
        ),
      )
      .orderBy(desc(auditLogs.timestamp));

    return rows.map((r) => this.rowToAuditLog(r));
  }

  async save(log: AuditLog): Promise<void> {
    const snapshot = log.toSnapshot();
    await this.db.insert(auditLogs).values({
      id: snapshot.id,
      action: snapshot.action,
      actorId: snapshot.actorId,
      actorType: snapshot.actorType,
      resource: snapshot.resource,
      resourceId: snapshot.resourceId,
      details: snapshot.details ? JSON.stringify(snapshot.details) : null,
      ip: snapshot.ip,
      timestamp: new Date(snapshot.timestamp),
    } as any);
  }

  async count(): Promise<number> {
    const result = await this.db.select({ count: auditLogs.id }).from(auditLogs);
    return result.length;
  }

  private rowToAuditLog(row: any): AuditLog {
    return AuditLog.record({
      action: row.action as AuditAction,
      actorId: row.actorId || undefined,
      actorType: row.actorType as ActorType,
      resource: row.resource,
      resourceId: row.resourceId || undefined,
      details: row.details ? JSON.parse(row.details) : undefined,
      ip: row.ip || undefined,
    });
  }
}
