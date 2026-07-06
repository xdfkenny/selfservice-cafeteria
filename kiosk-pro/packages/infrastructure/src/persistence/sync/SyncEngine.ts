import { eq, desc } from 'drizzle-orm';
import { DatabaseClient } from '../database';
import { syncLog, products, orders, faceRecords, users } from '../schema';
import type { Logger } from 'pino';
import type { SQLiteTableWithColumns } from 'drizzle-orm/sqlite-core';

export interface SyncChange {
  table: string;
  operation: 'insert' | 'update' | 'delete';
  recordId: string;
  data: Record<string, unknown>;
  timestamp: number;
}

const TABLE_REGISTRY: Record<string, SQLiteTableWithColumns<any>> = {
  products,
  orders,
  faceRecords,
  users,
};

export class SyncEngine {
  private lastSyncTimestamp: number = 0;
  private isSyncing = false;

  constructor(
    private localDb: DatabaseClient,
    private remoteClient: DatabaseClient | null,
    private logger: Logger,
  ) {}

  async initialize(): Promise<void> {
    this.lastSyncTimestamp = Date.now();
    this.logger.info('Sync engine initialized');
  }

  async write<T extends Record<string, unknown>>(
    table: string,
    data: T,
    options: { sync?: boolean } = {},
  ): Promise<T> {
    const change: SyncChange = {
      table,
      operation: 'insert',
      recordId: data.id as string,
      data,
      timestamp: Date.now(),
    };

    await this.enqueueChange(change);

    if (options.sync !== false && this.remoteClient) {
      this.flush().catch((err) => {
        this.logger.warn({ err }, 'Immediate sync failed, queued for retry');
      });
    }

    return data;
  }

  async flush(): Promise<void> {
    if (this.isSyncing || !this.remoteClient) return;
    this.isSyncing = true;

    try {
      const unsynced = await this.localDb
        .select()
        .from(syncLog)
        .where(eq(syncLog.synced, false))
        .orderBy(desc(syncLog.timestamp));

      for (const change of unsynced) {
        try {
          await this.pushChange(change);
          await this.localDb
            .update(syncLog)
            .set({ synced: true })
            .where(eq(syncLog.id, change.id));
        } catch (err) {
          this.logger.error({ err, changeId: change.id }, 'Failed to sync change');
        }
      }

      this.lastSyncTimestamp = Date.now();
    } finally {
      this.isSyncing = false;
    }
  }

  private async enqueueChange(change: SyncChange): Promise<void> {
    await this.localDb.insert(syncLog).values({
      id: crypto.randomUUID(),
      table: change.table,
      operation: change.operation,
      recordId: change.recordId,
      data: JSON.stringify(change.data),
      timestamp: new Date(change.timestamp),
      synced: false,
    } as any);
  }

  private async pushChange(change: any): Promise<void> {
    if (!this.remoteClient) return;

    const table = TABLE_REGISTRY[change.table];
    if (!table) return;

    const data = JSON.parse(change.data);
    switch (change.operation) {
      case 'insert':
      case 'update':
        await this.remoteClient
          .insert(table)
          .values(data)
          .onConflictDoUpdate({
            target: table.id,
            set: data,
          });
        break;
      case 'delete':
        await this.remoteClient.delete(table).where(eq(table.id, change.recordId));
        break;
    }
  }

  async fullSync(): Promise<void> {
    if (!this.remoteClient) return;

    this.logger.info('Starting full sync');
    const tables = Object.keys(TABLE_REGISTRY);

    for (const tableName of tables) {
      const table = TABLE_REGISTRY[tableName];
      if (!table) continue;

      try {
        const remoteData = await this.remoteClient.select().from(table);

        for (const row of remoteData) {
          await this.localDb
            .insert(table)
            .values(row)
            .onConflictDoUpdate({
              target: table.id,
              set: row,
            });
        }

        this.logger.info({ table: tableName, count: remoteData.length }, 'Table synced');
      } catch (err) {
        this.logger.error({ err, table: tableName }, 'Failed to sync table');
      }
    }

    this.lastSyncTimestamp = Date.now();
  }
}
