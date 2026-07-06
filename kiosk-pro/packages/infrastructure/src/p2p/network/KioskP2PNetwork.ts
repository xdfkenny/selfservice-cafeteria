import { PeerId, Endpoint, PeerCapability } from '@kiosk-pro/domain-core';
import { HMACAuth } from '../auth/HMACAuth';
import { EventEmitter } from 'events';

export interface P2PConfig {
  port: number;
  sharedSecret: string;
  nodeId?: string;
  capabilities?: PeerCapability[];
}

export interface PeerConnection {
  id: PeerId;
  endpoint: Endpoint;
  connectedAt: Date;
  latency: number;
  send: (channel: string, data: unknown) => void;
  close: () => void;
}

export class KioskP2PNetwork extends EventEmitter {
  private peers: Map<string, PeerConnection> = new Map();
  private auth: HMACAuth;
  private nodeId: PeerId;
  private config: P2PConfig;
  private listening = false;

  constructor(config: P2PConfig) {
    super();
    this.config = config;
    this.auth = new HMACAuth(config.sharedSecret);
    this.nodeId = PeerId.generate();
  }

  async initialize(): Promise<void> {
    this.listening = true;
    this.emit('ready', { nodeId: this.nodeId.value });

    // Start heartbeat interval
    setInterval(() => this.checkPeerHealth(), 15000);
  }

  getPeerIds(): string[] {
    return Array.from(this.peers.keys());
  }

  getPeers(): PeerConnection[] {
    return Array.from(this.peers.values());
  }

  getConnectedPeers(): PeerConnection[] {
    return this.getPeers().filter((p) => {
      const now = Date.now();
      return now - p.connectedAt.getTime() < 30000;
    });
  }

  get localPeerId(): PeerId {
    return this.nodeId;
  }

  connectTo(endpoint: Endpoint): void {
    const peerId = `peer_${endpoint.host}_${endpoint.port}`;

    if (this.peers.has(peerId)) return;

    const connection: PeerConnection = {
      id: PeerId.from(peerId),
      endpoint,
      connectedAt: new Date(),
      latency: 0,
      send: (channel: string, data: unknown) => {
        this.emit('message', { peerId, channel, data });
      },
      close: () => {
        this.peers.delete(peerId);
        this.emit('peer:disconnected', { peerId });
      },
    };

    this.peers.set(peerId, connection);
    this.emit('peer:connected', { peerId });
  }

  broadcast(channel: string, data: unknown, excludePeer?: string): void {
    for (const [id, peer] of this.peers) {
      if (id !== excludePeer) {
        peer.send(channel, data);
      }
    }
  }

  sendTo(peerId: string, channel: string, data: unknown): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.send(channel, data);
    }
  }

  disconnect(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.close();
    }
  }

  async shutdown(): Promise<void> {
    this.listening = false;
    for (const [, peer] of this.peers) {
      peer.close();
    }
    this.peers.clear();
    this.removeAllListeners();
  }

  private checkPeerHealth(): void {
    const now = Date.now();
    const timeout = 45000;

    for (const [id, peer] of this.peers) {
      if (now - peer.connectedAt.getTime() > timeout) {
        this.emit('peer:timeout', { peerId: id });
        peer.close();
      }
    }
  }
}
