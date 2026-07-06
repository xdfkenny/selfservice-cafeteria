export interface VectorClock {
  [nodeId: string]: number;
}

export interface DeltaOperation {
  type: 'insert' | 'update' | 'delete';
  table: string;
  id: string;
  data?: Record<string, unknown>;
  checksum: string;
  timestamp: number;
  vectorClock: VectorClock;
}

export class VectorClockImpl {
  constructor(private clock: VectorClock = {}) {}

  increment(nodeId: string): VectorClockImpl {
    const next = { ...this.clock };
    next[nodeId] = (next[nodeId] || 0) + 1;
    return new VectorClockImpl(next);
  }

  merge(other: VectorClock): VectorClockImpl {
    const merged = { ...this.clock };
    for (const [node, value] of Object.entries(other)) {
      merged[node] = Math.max(merged[node] || 0, value);
    }
    return new VectorClockImpl(merged);
  }

  compare(other: VectorClock): number {
    let greater = false;
    let less = false;
    const allKeys = new Set([
      ...Object.keys(this.clock),
      ...Object.keys(other),
    ]);

    for (const key of allKeys) {
      const a = this.clock[key] || 0;
      const b = other[key] || 0;
      if (a > b) greater = true;
      if (a < b) less = true;
    }

    if (greater && !less) return 1;
    if (less && !greater) return -1;
    if (!greater && !less) return 0;
    return NaN; // Concurrent / conflict
  }

  toJSON(): VectorClock {
    return { ...this.clock };
  }
}

export class DeltaSyncEngine {
  private vectorClocks: Map<string, VectorClockImpl> = new Map();

  constructor(
    private readonly nodeId: string,
    private readonly db: any,
  ) {}

  async generateDelta(since: VectorClock): Promise<DeltaOperation[]> {
    const changes: DeltaOperation[] = [];

    const syncLog = await this.db
      .select()
      .from('sync_log')
      .where((syncLogs: any) => this.isAfterVectorClock(syncLogs, since));

    for (const log of syncLog) {
      const clock: VectorClock = JSON.parse(log.vectorClock || '{}');
      const vectorClock = new VectorClockImpl(clock);

      if (log.operation === 'update' && log.previousData) {
        const previous = JSON.parse(log.previousData);
        const current = JSON.parse(log.data);
        const delta = this.computeFieldDelta(previous, current);
        changes.push({
          type: 'update',
          table: log.table,
          id: log.recordId,
          data: delta,
          checksum: this.checksum(delta),
          timestamp: log.timestamp,
          vectorClock: vectorClock.toJSON(),
        });
      } else {
        changes.push({
          type: log.operation as 'insert' | 'delete',
          table: log.table,
          id: log.recordId,
          data: JSON.parse(log.data || '{}'),
          checksum: this.checksum(JSON.parse(log.data || '{}')),
          timestamp: log.timestamp,
          vectorClock: vectorClock.toJSON(),
        });
      }
    }

    return changes;
  }

  async applyDelta(operations: DeltaOperation[]): Promise<void> {
    await this.db.transaction(async (tx: any) => {
      for (const op of operations) {
        const currentVC = this.vectorClocks.get(op.table) || new VectorClockImpl();
        const comparison = currentVC.compare(op.vectorClock);

        if (comparison < 0 || Number.isNaN(comparison)) {
          await this.applyOperation(tx, op);
          this.vectorClocks.set(
            op.table,
            currentVC.merge(op.vectorClock).increment(this.nodeId),
          );
        }
      }
    });
  }

  private computeFieldDelta(
    previous: Record<string, unknown>,
    current: Record<string, unknown>,
  ): Record<string, unknown> {
    const delta: Record<string, unknown> = { id: current.id };

    for (const [key, value] of Object.entries(current)) {
      if (previous[key] !== value) {
        delta[key] = value;
      }
    }

    return delta;
  }

  private checksum(data: Record<string, unknown> | undefined): string {
    const str = JSON.stringify(data || {});
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  private async applyOperation(tx: any, op: DeltaOperation): Promise<void> {
    const table = this.db._.schema[op.table];
    if (!table) return;

    switch (op.type) {
      case 'insert':
      case 'update':
        await tx
          .insert(table)
          .values(op.data)
          .onConflictDoUpdate({ target: table.id, set: op.data });
        break;
      case 'delete':
        await tx.delete(table).where(table.id.equals(op.id));
        break;
    }
  }

  private isAfterVectorClock(syncLogs: any, _since: VectorClock): any {
    // Simplified; in production, this should query by stored vector clock
    return syncLogs.timestamp > 0;
  }
}
