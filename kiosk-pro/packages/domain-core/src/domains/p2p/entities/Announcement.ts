import { PeerId } from '../../../shared/identifiers';
import { LocalizedString } from '../../../shared/value-objects';

export type AnnouncementPriority = 'low' | 'normal' | 'high' | 'critical';
export type AnnouncementTarget = 'all' | 'kiosk' | 'admin';

export class Announcement {
  private constructor(
    public readonly id: string,
    public readonly title: LocalizedString,
    public readonly body: LocalizedString,
    public readonly priority: AnnouncementPriority,
    public readonly target: AnnouncementTarget,
    public readonly sourcePeerId: PeerId,
    public readonly createdAt: Date,
    public readonly expiresAt: Date | null,
    public readonly isActive: boolean,
  ) {}

  static create(props: CreateAnnouncementProps): Announcement {
    const expiresAt = props.expiresAt
      ? new Date(props.expiresAt)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    return new Announcement(
      crypto.randomUUID(),
      props.title,
      props.body,
      props.priority || 'normal',
      props.target || 'all',
      props.sourcePeerId,
      new Date(),
      expiresAt,
      true,
    );
  }

  isExpired(): boolean {
    return this.expiresAt ? new Date() > this.expiresAt : false;
  }

  deactivate(): Announcement {
    return new Announcement(
      this.id, this.title, this.body, this.priority,
      this.target, this.sourcePeerId, this.createdAt,
      this.expiresAt, false,
    );
  }

  toSnapshot(): AnnouncementSnapshot {
    return {
      id: this.id,
      title: this.title.translations,
      body: this.body.translations,
      priority: this.priority,
      target: this.target,
      sourcePeerId: this.sourcePeerId.value,
      createdAt: this.createdAt.toISOString(),
      expiresAt: this.expiresAt?.toISOString() || null,
      isActive: this.isActive,
    };
  }
}

export interface CreateAnnouncementProps {
  title: LocalizedString;
  body: LocalizedString;
  priority?: AnnouncementPriority;
  target?: AnnouncementTarget;
  sourcePeerId: PeerId;
  expiresAt?: Date;
}

export interface AnnouncementSnapshot {
  id: string;
  title: Record<string, string>;
  body: Record<string, string>;
  priority: AnnouncementPriority;
  target: AnnouncementTarget;
  sourcePeerId: string;
  createdAt: string;
  expiresAt: string | null;
  isActive: boolean;
}
