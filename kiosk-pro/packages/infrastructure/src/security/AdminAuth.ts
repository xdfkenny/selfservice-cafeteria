import { Result, Ok_ as Ok, Err_ as Err, AdminSession } from '@kiosk-pro/domain-core';
import bcrypt from 'bcryptjs';
import { RateLimiter } from './RateLimiter';

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: string = 'AUTH_ERROR',
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface AuthConfig {
  adminCredentials: string; // "username:pin"
  sessionSecret: string;
  sessionDurationMs?: number;
}

export class AdminAuthService {
  private credentials: { username: string; pinHash: string };
  private sessions: Map<string, AdminSession> = new Map();
  private rateLimiter: RateLimiter;
  private sessionDurationMs: number;

  constructor(config: AuthConfig) {
    const [username, pin] = config.adminCredentials.split(':');
    this.credentials = {
      username,
      pinHash: bcrypt.hashSync(pin, 10),
    };
    this.sessionDurationMs = config.sessionDurationMs || 24 * 60 * 60 * 1000;
    this.rateLimiter = new RateLimiter(5, 60000); // 5 attempts per minute
  }

  async authenticate(
    username: string,
    pin: string,
    ip: string,
  ): Promise<Result<AdminSession, AuthError>> {
    const throttleKey = `admin:login:${ip}`;

    if (this.rateLimiter.isLimited(throttleKey)) {
      return Err(new AuthError('Too many attempts. Try again later.', 'RATE_LIMITED'));
    }

    if (username !== this.credentials.username) {
      await bcrypt.compare(pin, this.credentials.pinHash);
      this.rateLimiter.increment(throttleKey);
      return Err(new AuthError('Invalid credentials', 'INVALID_CREDENTIALS'));
    }

    const valid = await bcrypt.compare(pin, this.credentials.pinHash);
    if (!valid) {
      this.rateLimiter.increment(throttleKey);
      return Err(new AuthError('Invalid credentials', 'INVALID_CREDENTIALS'));
    }

    const session = new AdminSession(
      crypto.randomUUID(),
      username,
      'admin',
      new Date(),
      new Date(Date.now() + this.sessionDurationMs),
    );

    this.sessions.set(session.token, session);
    return Ok(session);
  }

  validateSession(token: string): AdminSession | null {
    const session = this.sessions.get(token);
    if (!session || session.isExpired()) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  invalidateSession(token: string): void {
    this.sessions.delete(token);
  }

  cleanupExpiredSessions(): void {
    for (const [token, session] of this.sessions) {
      if (session.isExpired()) {
        this.sessions.delete(token);
      }
    }
  }
}
