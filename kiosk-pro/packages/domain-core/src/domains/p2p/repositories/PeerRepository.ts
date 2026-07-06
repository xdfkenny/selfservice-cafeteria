import { Option } from '../../../shared/option';
import { PeerId } from '../../../shared/identifiers';
import { Peer } from '../entities/Peer';

export interface PeerRepository {
  findById(id: PeerId): Promise<Option<Peer>>;
  findAll(): Promise<Peer[]>;
  findConnected(): Promise<Peer[]>;
  findByCapability(capability: string): Promise<Peer[]>;
  save(peer: Peer): Promise<void>;
  delete(id: PeerId): Promise<void>;
  count(): Promise<number>;
}
