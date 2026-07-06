import fs from 'fs/promises';
import path from 'path';
import { createHash } from 'crypto';
import { gte, asc } from 'drizzle-orm';
import type { DatabaseClient } from '../persistence/database';
import { auditLogs } from '../persistence/schema';
import { getLogger } from '../observability/logger';

export interface AuditConfig {
  walDir: string;
  flushIntervalMs?: number;
  maxQueueSize?: number;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actorId: string | null;
  actorType: string;
  resource: string;
  resourceId: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  timestamp: Date;
  integrity?: string;
  previousIntegrity?: string | null;
}

export class AuditLogger {
  private writeQueue: AuditLogEntry[] = [];
  private flushTimer?: NodeJS.Timeout;
  private lastIntegrity: string | null = null;
  private readonly logger = getLogger();

  constructor(
    private readonly db: DatabaseClient,
    private readonly config: AuditConfig,
  ) {
    this.startFlushTimer();
  }

  async record(entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'integrity' | 'previousIntegrity'>): Promise<void> {
    const enriched: AuditLogEntry = {
      ...entry,
      id: crypto.randomUUID(),
      timestamp: new Date(),
      previousIntegrity: this.lastIntegrity,
      integrity: '',
    };

    enriched.integrity = this.calculateIntegrity(enriched);
    this.lastIntegrity = enriched.integrity;

    this.writeQueue.push(enriched);

    if (this.writeQueue.length >= (this.config.maxQueueSize || 100)) {
      await this.flush();
    }
  }

  async flush(): Promise<void> {
    if (this.writeQueue.length === 0) return;

    const batch = this.writeQueue.splice(0, this.writeQueue.length);

    await this.db.transaction(async (tx: any) => {
      for (const entry of batch) {
        await tx.insert(auditLogs).values({
          id: entry.id,
          action: entry.action,
          actorId: entry.actorId,
          actorType: entry.actorType,
          resource: entry.resource,
          resourceId: entry.resourceId,
          details: entry.details ? JSON.stringify(entry.details) : null,
          ip: entry.ip,
          integrity: entry.integrity,
          timestamp: entry.timestamp,
        });
      }
    });

    await this.appendToWAL(batch);
  }

  async verifyIntegrity(since: Date): Promise<boolean> {
    const entries = await this.db
      .select()
      .from(auditLogs)
      .where(gte(auditLogs.timestamp, since))
      .orderBy(asc(auditLogs.timestamp));

    if (entries.length === 0) return true;

    // First entry: just verify its own integrity
    // Subsequent entries: verify chain includes previous
    for (let i = 0; i < entries.length; i++) {
      const current = entries[i];
      const expectedPrevious = i === 0 ? null : entries[i - 1].integrity || null;
      const reconstructed: AuditLogEntry = {
        id: current.id,
        action: current.action,
        actorId: current.actorId,
        actorType: current.actorType,
        resource: current.resource,
        resourceId: current.resourceId,
        details: current.details ? JSON.parse(current.details) : null,
        ip: current.ip,
        timestamp: current.timestamp,
        previousIntegrity: expectedPrevious,
      };

      const expectedIntegrity = this.calculateIntegrity(reconstructed);
      if (current.integrity !== expectedIntegrity) {
        this.logger.error({ entryId: current.id }, 'Audit log integrity check failed');
        return false;
      }
    }

    return true;
  }

  private calculateIntegrity(entry: AuditLogEntry): string {
    const data = JSON.stringify({
      action: entry.action,
      actorId: entry.actorId,
      actorType: entry.actorType,
      resource: entry.resource,
      resourceId: entry.resourceId,
      timestamp: entry.timestamp.toISOString(),
      previousIntegrity: entry.previousIntegrity,
    });

    return createHash('sha256').update(data).digest('hex');
  }

  private async appendToWAL(entries: AuditLogEntry[]): Promise<void> {
    await fs.mkdir(this.config.walDir, { recursive: true });
    const walPath = path.join(
      this.config.walDir,
      `audit-${new Date().toISOString().split('T')[0]}.wal`,
    );
    const lines = entries.map((e) => JSON.stringify(e)).join('\n') + '\n';
    await fs.appendFile(walPath, lines);
  }

  private startFlushTimer(): void {
    const interval = this.config.flushIntervalMs || 5000;
    this.flushTimer = setInterval(() => {
      this.flush().catch((err) => {
        this.logger.error({ err }, 'Failed to flush audit log queue');
      });
    }, interval);
  }

  stop(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = undefined;
    }
  }
}
