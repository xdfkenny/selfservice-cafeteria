import { createClient, Client } from '@libsql/client';
import Database from 'better-sqlite3';
import { drizzle, LibSQLDatabase } from 'drizzle-orm/libsql';
import type { Logger } from 'pino';

export type DatabaseClient = LibSQLDatabase;

export interface DatabaseConfig {
  url: string;
  authToken?: string;
  syncUrl?: string;
}

export class DatabaseService {
  private client: Client;
  public db: DatabaseClient;

  constructor(config: DatabaseConfig, private logger: Logger) {
    this.client = createClient({
      url: config.url,
      authToken: config.authToken,
      syncUrl: config.syncUrl,
    });

    this.db = drizzle(this.client);
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.client.execute('SELECT 1');
      return true;
    } catch (error) {
      this.logger.error({ error }, 'Database health check failed');
      return false;
    }
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}

export class LocalDatabaseService {
  private client: Database.Database;
  public db: DatabaseClient;

  constructor(dbPath: string, private logger: Logger) {
    this.client = new Database(dbPath);
    this.client.pragma('journal_mode = WAL');
    this.client.pragma('foreign_keys = ON');
    this.db = drizzle(this.client as any);
  }

  backup(backupPath: string): void {
    this.client.backup(backupPath);
    this.logger.info({ backupPath }, 'Database backup created');
  }
}
