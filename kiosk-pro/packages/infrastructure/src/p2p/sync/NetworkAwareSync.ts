import { DeltaSyncEngine } from './DeltaSync';

export class NetworkAwareSync {
  private connectionQuality: 'excellent' | 'good' | 'poor' | 'offline' =
    'offline';
  private syncInterval?: ReturnType<typeof setInterval>;

  constructor(
    private readonly syncEngine: DeltaSyncEngine,
    private readonly nodeId: string,
  ) {
    this.updateConnectionQuality();

    if (typeof navigator !== 'undefined') {
      const connection = (navigator as any).connection;
      connection?.addEventListener('change', () => {
        this.updateConnectionQuality();
      });

      window.addEventListener('online', () => this.updateConnectionQuality());
      window.addEventListener('offline', () => this.updateConnectionQuality());
    }
  }

  private updateConnectionQuality(): void {
    if (typeof navigator === 'undefined') {
      this.connectionQuality = 'good';
      return;
    }

    if (!navigator.onLine) {
      this.connectionQuality = 'offline';
    } else {
      const connection = (navigator as any).connection;
      switch (connection?.effectiveType) {
        case '4g':
          this.connectionQuality = 'excellent';
          break;
        case '3g':
          this.connectionQuality = 'good';
          break;
        case '2g':
        case 'slow-2g':
          this.connectionQuality = 'poor';
          break;
        default:
          this.connectionQuality = 'good';
      }
    }

    this.adjustSyncStrategy();
  }

  private adjustSyncStrategy(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    switch (this.connectionQuality) {
      case 'excellent':
        this.startSync(1000);
        break;
      case 'good':
        this.startSync(5000);
        break;
      case 'poor':
        this.startSync(30000);
        break;
      case 'offline':
        break;
    }
  }

  private startSync(intervalMs: number): void {
    this.syncInterval = setInterval(async () => {
      try {
        const delta = await this.syncEngine.generateDelta({ [this.nodeId]: 0 });
        if (delta.length > 0) {
          // In real implementation, send to peers and apply remote deltas
        }
      } catch {
        // Queue for retry
      }
    }, intervalMs);
  }

  pause(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = undefined;
    }
  }

  getConnectionQuality(): typeof this.connectionQuality {
    return this.connectionQuality;
  }
}
