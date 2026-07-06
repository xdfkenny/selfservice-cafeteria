import { SharedCatalogDocument, Product, Announcement, PeerId } from '@kiosk-pro/domain-core';
import { HMACAuth } from '../auth/HMACAuth';

export interface P2PCacheEntry<T> {
  data: T;
  versionHash: string;
  fetchedAt: number;
  ttl: number;
}

export class P2PSharedCatalog {
  private document: SharedCatalogDocument;
  private cache: Map<string, P2PCacheEntry<any>> = new Map();
  private subscribers: Array<(catalog: SharedCatalogDocument) => void> = [];

  constructor(
    private readonly peerId: PeerId,
    private readonly auth: HMACAuth,
  ) {
    this.document = new SharedCatalogDocument();
  }

  getDocument(): SharedCatalogDocument {
    return this.document;
  }

  upsertProduct(product: Product, _sourcePeer: string): void {
    this.document.addProduct(product);
    this.notifySubscribers();
  }

  removeProduct(productId: string): void {
    this.document.removeProduct({ value: productId } as any);
    this.notifySubscribers();
  }

  getProducts(): Product[] {
    return this.document.getProducts();
  }

  addAnnouncement(announcement: Announcement): void {
    this.document.addAnnouncement(announcement);
    this.notifySubscribers();
  }

  getAnnouncements(): Announcement[] {
    return this.document.getAnnouncements();
  }

  merge(other: SharedCatalogDocument): void {
    const result = this.document.merge(other);
    this.document = result.merged;
    this.notifySubscribers();
  }

  onUpdate(callback: (catalog: SharedCatalogDocument) => void): void {
    this.subscribers.push(callback);
  }

  get versionHash(): string {
    return this.document.versionHash;
  }

  toSnapshot() {
    return this.document.toSnapshot();
  }

  static fromSnapshot(snapshot: ReturnType<SharedCatalogDocument['toSnapshot']>): P2PSharedCatalog {
    const doc = new P2PSharedCatalog(
      { value: 'local' } as any,
      new HMACAuth('placeholder-secret-key'),
    );
    doc.document = SharedCatalogDocument.fromSnapshot(snapshot as any);
    return doc;
  }

  private notifySubscribers(): void {
    for (const cb of this.subscribers) {
      try {
        cb(this.document);
      } catch (err) {
        console.error('Catalog subscriber error:', err);
      }
    }
  }
}
