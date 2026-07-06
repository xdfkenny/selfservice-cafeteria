import { ProductId } from '../../../shared/identifiers';
import { Product, ProductSnapshot } from '../../product/entities/Product';
import { Announcement, AnnouncementSnapshot } from './Announcement';
import { SyncConflictError } from '../errors';

export class SharedCatalogDocument {
  private products: Map<string, ProductSnapshot>;
  private announcements: Map<string, AnnouncementSnapshot>;

  constructor() {
    this.products = new Map();
    this.announcements = new Map();
  }

  getProducts(): Product[] {
    return Array.from(this.products.values())
      .filter((p) => p.isAvailable)
      .map((s) => Product.fromSnapshot(s));
  }

  getProduct(id: ProductId): Product | null {
    const snapshot = this.products.get(id.value);
    return snapshot ? Product.fromSnapshot(snapshot) : null;
  }

  addProduct(product: Product): void {
    this.products.set(product.id.value, product.toSnapshot());
  }

  removeProduct(id: ProductId): void {
    const existing = this.products.get(id.value);
    if (existing) {
      this.products.set(id.value, { ...existing, isAvailable: false });
    }
  }

  getAnnouncements(): Announcement[] {
    return Array.from(this.announcements.values())
      .filter((a) => a.isActive && (!a.expiresAt || new Date(a.expiresAt) > new Date()))
      .map((s) => this.mapToAnnouncement(s));
  }

  addAnnouncement(announcement: Announcement): void {
    this.announcements.set(announcement.id, announcement.toSnapshot());
  }

  merge(other: SharedCatalogDocument): { merged: SharedCatalogDocument; conflicts: SyncConflictError[] } {
    const merged = new SharedCatalogDocument();
    const conflicts: SyncConflictError[] = [];

    // Merge all local products first
    for (const [id, snapshot] of this.products) {
      merged.products.set(id, { ...snapshot });
    }

    // Merge remote products with conflict resolution
    for (const [id, remoteSnapshot] of other.products) {
      const local = this.products.get(id);
      if (!local) {
        merged.products.set(id, { ...remoteSnapshot });
      } else if (remoteSnapshot.version > local.version) {
        merged.products.set(id, { ...remoteSnapshot });
      } else if (remoteSnapshot.version < local.version) {
        // Keep local version
      } else if (
        remoteSnapshot.updatedAt !== local.updatedAt &&
        remoteSnapshot.updatedAt > local.updatedAt
      ) {
        merged.products.set(id, { ...remoteSnapshot });
      }
    }

    // Merge announcements
    for (const [id, snapshot] of this.announcements) {
      merged.announcements.set(id, { ...snapshot });
    }
    for (const [id, snapshot] of other.announcements) {
      if (!merged.announcements.has(id)) {
        merged.announcements.set(id, { ...snapshot });
      }
    }

    return { merged, conflicts };
  }

  get versionHash(): string {
    const data = JSON.stringify({
      products: Array.from(this.products.keys()).sort(),
      announcements: Array.from(this.announcements.keys()).sort(),
    });

    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  toSnapshot(): SharedCatalogSnapshot {
    return {
      products: Array.from(this.products.values()),
      announcements: Array.from(this.announcements.values()),
      versionHash: this.versionHash,
    };
  }

  static fromSnapshot(snapshot: SharedCatalogSnapshot): SharedCatalogDocument {
    const doc = new SharedCatalogDocument();
    for (const product of snapshot.products) {
      doc.products.set(product.id, product);
    }
    for (const announcement of snapshot.announcements) {
      doc.announcements.set(announcement.id, announcement);
    }
    return doc;
  }

  private mapToAnnouncement(snapshot: AnnouncementSnapshot): Announcement {
    return Announcement.create({
      title: { translations: snapshot.title } as any,
      body: { translations: snapshot.body } as any,
      priority: snapshot.priority,
      target: snapshot.target,
      sourcePeerId: { value: snapshot.sourcePeerId } as any,
    });
  }
}

export interface SharedCatalogSnapshot {
  products: ProductSnapshot[];
  announcements: AnnouncementSnapshot[];
  versionHash: string;
}
