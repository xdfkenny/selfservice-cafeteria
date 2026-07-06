import { eq } from 'drizzle-orm';
import { Option, Some_ as Some, None_ as None, User, UserId, Role, UserRepository, LocalizedString } from '@kiosk-pro/domain-core';
import { DatabaseClient } from '../database';
import { users } from '../schema';
import type { Logger } from 'pino';

export class SqliteUserRepository implements UserRepository {
  constructor(private db: DatabaseClient, private logger: Logger) {}

  async findById(id: UserId): Promise<Option<User>> {
    const rows = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id.value))
      .limit(1);

    if (rows.length === 0) return None();
    return Some(this.rowToUser(rows[0]));
  }

  async findByEmail(email: string): Promise<Option<User>> {
    const rows = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (rows.length === 0) return None();
    return Some(this.rowToUser(rows[0]));
  }

  async findAll(): Promise<User[]> {
    const rows = await this.db.select().from(users);
    return rows.map((r) => this.rowToUser(r));
  }

  async findByRole(role: Role): Promise<User[]> {
    const rows = await this.db
      .select()
      .from(users)
      .where(eq(users.role, role));

    return rows.map((r) => this.rowToUser(r));
  }

  async save(user: User): Promise<void> {
    const snapshot = user.toSnapshot();
    await this.db
      .insert(users)
      .values({
        id: snapshot.id,
        email: snapshot.email,
        passwordHash: '',
        name: JSON.stringify(snapshot.name),
        role: snapshot.role,
        isActive: snapshot.isActive,
        lastLoginAt: snapshot.lastLoginAt ? new Date(snapshot.lastLoginAt) : null,
        createdAt: new Date(snapshot.createdAt),
        updatedAt: new Date(snapshot.updatedAt),
      } as any)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: snapshot.email,
          role: snapshot.role,
          isActive: snapshot.isActive,
          updatedAt: new Date(snapshot.updatedAt),
        } as any,
      });
  }

  async delete(id: UserId): Promise<void> {
    await this.db.delete(users).where(eq(users.id, id.value));
  }

  async count(): Promise<number> {
    const result = await this.db.select({ count: users.id }).from(users);
    return result.length;
  }

  private rowToUser(row: any): User {
    return User.create({
      email: row.email,
      passwordHash: row.passwordHash,
      name: LocalizedString.create(JSON.parse(row.name || '{"en":"User"}')),
      role: row.role as Role,
      isActive: Boolean(row.isActive),
    });
  }
}
