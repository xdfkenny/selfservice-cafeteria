import { UserId } from '../../../shared/identifiers';
import { Email, LocalizedString } from '../../../shared/value-objects';
import { Role } from '../../../shared/security/rbac';
import { Result, Ok_ as Ok, Err_ as Err } from '../../../shared/result';
import { Option, Some_ as Some, None_ as None } from '../../../shared/option';
import { UserError, InvalidCredentialsError } from '../errors';

export class User {
  private constructor(
    public readonly id: UserId,
    public readonly email: Email,
    public readonly passwordHash: string,
    public readonly name: LocalizedString,
    public readonly role: Role,
    public readonly isActive: boolean,
    public readonly lastLoginAt: Option<Date>,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static create(props: CreateUserProps): User {
    return new User(
      UserId.generate(),
      new Email(props.email),
      props.passwordHash,
      props.name,
      props.role || 'cashier',
      props.isActive ?? true,
      None(),
      new Date(),
      new Date(),
    );
  }

  verifyPassword(password: string, verifier: (password: string, hash: string) => boolean): Result<void, UserError> {
    if (verifier(password, this.passwordHash)) {
      return Ok(undefined);
    }
    return Err(new InvalidCredentialsError());
  }

  updatePassword(newPasswordHash: string): User {
    return new User(
      this.id, this.email, newPasswordHash, this.name,
      this.role, this.isActive, this.lastLoginAt,
      this.createdAt, new Date(),
    );
  }

  updateRole(role: Role): User {
    return new User(
      this.id, this.email, this.passwordHash, this.name,
      role, this.isActive, this.lastLoginAt,
      this.createdAt, new Date(),
    );
  }

  activate(): User {
    return new User(
      this.id, this.email, this.passwordHash, this.name,
      this.role, true, this.lastLoginAt,
      this.createdAt, new Date(),
    );
  }

  deactivate(): User {
    return new User(
      this.id, this.email, this.passwordHash, this.name,
      this.role, false, this.lastLoginAt,
      this.createdAt, new Date(),
    );
  }

  recordLogin(): User {
    return new User(
      this.id, this.email, this.passwordHash, this.name,
      this.role, this.isActive, Some(new Date()),
      this.createdAt, new Date(),
    );
  }

  toSnapshot(): UserSnapshot {
    return {
      id: this.id.value,
      email: this.email.value,
      name: this.name.translations,
      role: this.role,
      isActive: this.isActive,
      lastLoginAt: this.lastLoginAt.match({
        some: (d) => d.toISOString(),
        none: () => null,
      }),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}

export interface CreateUserProps {
  email: string;
  passwordHash: string;
  name: LocalizedString;
  role?: Role;
  isActive?: boolean;
}

export interface UserSnapshot {
  id: string;
  email: string;
  name: Record<string, string>;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}
