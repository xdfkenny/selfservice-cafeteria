import { DomainError } from '../../shared/errors';

export class P2PError extends DomainError {
  constructor(message: string, code = 'P2P_ERROR', details?: Record<string, unknown>) {
    super(message, code, details);
    this.name = 'P2PError';
  }
}

export class PeerNotFoundError extends P2PError {
  constructor(id: string) {
    super(`Peer with id ${id} not found`, 'PEER_NOT_FOUND', { peerId: id });
  }
}

export class PeerNotAuthenticatedError extends P2PError {
  constructor() {
    super('Peer not authenticated', 'PEER_NOT_AUTHENTICATED');
  }
}

export class SyncConflictError extends P2PError {
  constructor(resource: string, localVersion: number, remoteVersion: number) {
    super(
      `Sync conflict on ${resource}: local v${localVersion} vs remote v${remoteVersion}`,
      'SYNC_CONFLICT',
      { resource, localVersion, remoteVersion },
    );
  }
}
