import { eq } from 'drizzle-orm';
import { Option, Some_ as Some, None_ as None, Peer, PeerId, Endpoint, PeerCapability, TrustScore, PeerRepository } from '@kiosk-pro/domain-core';
import { DatabaseClient } from '../database';
import { peers } from '../schema';
import type { Logger } from 'pino';

export class SqlitePeerRepository implements PeerRepository {
  constructor(private db: DatabaseClient, private logger: Logger) {}

  async findById(id: PeerId): Promise<Option<Peer>> {
    const rows = await this.db
      .select()
      .from(peers)
      .where(eq(peers.id, id.value))
      .limit(1);

    if (rows.length === 0) return None();
    return Some(this.rowToPeer(rows[0]));
  }

  async findAll(): Promise<Peer[]> {
    const rows = await this.db.select().from(peers);
    return rows.map((r) => this.rowToPeer(r));
  }

  async findConnected(): Promise<Peer[]> {
    const rows = await this.db
      .select()
      .from(peers)
      .where(eq(peers.isConnected, true));

    return rows.map((r) => this.rowToPeer(r));
  }

  async findByCapability(capability: string): Promise<Peer[]> {
    const all = await this.findAll();
    return all.filter((p) =>
      p.capabilities.includes(capability as PeerCapability),
    );
  }

  async save(peer: Peer): Promise<void> {
    const snapshot = peer.toSnapshot();
    await this.db
      .insert(peers)
      .values({
        id: snapshot.id,
        host: snapshot.endpoint.host,
        port: snapshot.endpoint.port,
        protocol: snapshot.endpoint.protocol,
        capabilities: JSON.stringify(snapshot.capabilities),
        trustScore: snapshot.trustScore,
        latency: snapshot.latency,
        version: snapshot.version,
        isConnected: snapshot.isConnected,
        lastSeen: new Date(snapshot.lastSeen),
      } as any)
      .onConflictDoUpdate({
        target: peers.id,
        set: {
          isConnected: snapshot.isConnected,
          latency: snapshot.latency,
          lastSeen: new Date(snapshot.lastSeen),
        } as any,
      });
  }

  async delete(id: PeerId): Promise<void> {
    await this.db.delete(peers).where(eq(peers.id, id.value));
  }

  async count(): Promise<number> {
    const result = await this.db.select({ count: peers.id }).from(peers);
    return result.length;
  }

  private rowToPeer(row: any): Peer {
    return Peer.create({
      endpoint: new Endpoint(row.host, row.port, row.protocol),
      capabilities: JSON.parse(row.capabilities || '["products"]'),
      trustScore: row.trustScore as TrustScore,
      latency: row.latency,
      version: row.version,
    });
  }
}
