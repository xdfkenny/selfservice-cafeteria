import { PeerId } from '../../../shared/identifiers';
import { Endpoint } from '../../../shared/value-objects';

export type PeerCapability = 'products' | 'announcements' | 'orders' | 'face' | 'inventory';
export type TrustScore = 'high' | 'medium' | 'low' | 'untrusted';

export class Peer {
  constructor(
    public readonly id: PeerId,
    public readonly endpoint: Endpoint,
    public readonly lastSeen: Date,
    public readonly capabilities: PeerCapability[],
    public readonly trustScore: TrustScore,
    public readonly latency: number,
    public readonly version: string,
    public readonly isConnected: boolean,
  ) {}

  static create(props: CreatePeerProps): Peer {
    return new Peer(
      PeerId.generate(),
      props.endpoint,
      new Date(),
      props.capabilities || ['products'],
      props.trustScore || 'medium',
      props.latency || 0,
      props.version || '1.0.0',
      true,
    );
  }

  updateLastSeen(): Peer {
    return new Peer(
      this.id, this.endpoint, new Date(),
      this.capabilities, this.trustScore, this.latency,
      this.version, this.isConnected,
    );
  }

  updateLatency(latency: number): Peer {
    return new Peer(
      this.id, this.endpoint, this.lastSeen,
      this.capabilities, this.trustScore, latency,
      this.version, this.isConnected,
    );
  }

  disconnect(): Peer {
    return new Peer(
      this.id, this.endpoint, this.lastSeen,
      this.capabilities, this.trustScore, this.latency,
      this.version, false,
    );
  }

  isOnline(timeoutMs = 30000): boolean {
    return this.isConnected &&
      (Date.now() - this.lastSeen.getTime()) < timeoutMs;
  }

  toSnapshot(): PeerSnapshot {
    return {
      id: this.id.value,
      endpoint: {
        host: this.endpoint.host,
        port: this.endpoint.port,
        protocol: this.endpoint.protocol,
      },
      lastSeen: this.lastSeen.toISOString(),
      capabilities: this.capabilities,
      trustScore: this.trustScore,
      latency: this.latency,
      version: this.version,
      isConnected: this.isConnected,
    };
  }
}

export interface CreatePeerProps {
  endpoint: Endpoint;
  capabilities?: PeerCapability[];
  trustScore?: TrustScore;
  latency?: number;
  version?: string;
}

export interface PeerSnapshot {
  id: string;
  endpoint: { host: string; port: number; protocol: string };
  lastSeen: string;
  capabilities: PeerCapability[];
  trustScore: TrustScore;
  latency: number;
  version: string;
  isConnected: boolean;
}
