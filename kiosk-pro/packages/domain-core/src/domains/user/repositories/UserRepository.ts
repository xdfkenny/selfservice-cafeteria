import { Option } from '../../../shared/option';
import { UserId } from '../../../shared/identifiers';
import { User } from '../entities/User';
import { Role } from '../../../shared/security/rbac';

export interface UserRepository {
  findById(id: UserId): Promise<Option<User>>;
  findByEmail(email: string): Promise<Option<User>>;
  findAll(): Promise<User[]>;
  findByRole(role: Role): Promise<User[]>;
  save(user: User): Promise<void>;
  delete(id: UserId): Promise<void>;
  count(): Promise<number>;
}
