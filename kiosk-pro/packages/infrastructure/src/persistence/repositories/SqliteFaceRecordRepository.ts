import { eq } from 'drizzle-orm';
import { Option, Some_ as Some, None_ as None } from '@kiosk-pro/domain-core';
import { FaceRecord, FaceRecordId, FaceRecordRepository } from '@kiosk-pro/domain-core';
import { DatabaseClient } from '../database';
import { faceRecords } from '../schema';
import type { Logger } from 'pino';

export class SqliteFaceRecordRepository implements FaceRecordRepository {
  constructor(private db: DatabaseClient, private logger: Logger) {}

  async findById(id: FaceRecordId): Promise<Option<FaceRecord>> {
    const rows = await this.db
      .select()
      .from(faceRecords)
      .where(eq(faceRecords.id, id.value))
      .limit(1);

    if (rows.length === 0) return None();
    return Some(this.rowToFaceRecord(rows[0]));
  }

  async findByEmbeddingHash(hash: string): Promise<Option<FaceRecord>> {
    const rows = await this.db
      .select()
      .from(faceRecords)
      .where(eq(faceRecords.embeddingHash, hash))
      .limit(1);

    if (rows.length === 0) return None();
    return Some(this.rowToFaceRecord(rows[0]));
  }

  async findAll(): Promise<FaceRecord[]> {
    const rows = await this.db.select().from(faceRecords);
    return rows.map((r) => this.rowToFaceRecord(r));
  }

  async save(record: FaceRecord): Promise<void> {
    const snapshot = record.toSnapshot();
    await this.db
      .insert(faceRecords)
      .values({
        id: snapshot.id,
        embedding: Buffer.from(new Float32Array(snapshot.embedding).buffer),
        embeddingHash: '',
        pinHash: null,
        balance: snapshot.balance.amount,
        currency: snapshot.balance.currency,
        name: snapshot.name,
        email: snapshot.email,
        lastUsedAt: snapshot.lastUsedAt ? new Date(snapshot.lastUsedAt) : null,
        createdAt: new Date(snapshot.createdAt),
        version: snapshot.version,
      } as any)
      .onConflictDoUpdate({
        target: faceRecords.id,
        set: {
          balance: snapshot.balance.amount,
          name: snapshot.name,
          email: snapshot.email,
          lastUsedAt: snapshot.lastUsedAt ? new Date(snapshot.lastUsedAt) : null,
          version: snapshot.version,
        } as any,
      });
  }

  async delete(id: FaceRecordId): Promise<void> {
    await this.db.delete(faceRecords).where(eq(faceRecords.id, id.value));
  }

  async count(): Promise<number> {
    const result = await this.db.select({ count: faceRecords.id }).from(faceRecords);
    return result.length;
  }

  private rowToFaceRecord(row: any): FaceRecord {
    const embeddingArray = new Float32Array(row.embedding);
    // This is a simplified reconstruction; in production use proper factory methods
    return FaceRecord['enroll'](
      { vector: embeddingArray } as any,
      row.pinHash ? 'dummy' : undefined as any,
      (_pin: string) => row.pinHash || '',
    ).unwrap();
  }
}
