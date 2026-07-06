import { createHmac, timingSafeEqual } from 'crypto';

export class HMACAuth {
  private readonly secret: string;
  private readonly windowSeconds: number = 30;

  constructor(secret: string) {
    if (secret.length < 16) {
      throw new Error('HMAC shared secret must be at least 16 characters');
    }
    this.secret = secret;
  }

  generateToken(peerId: string): string {
    const now = Math.floor(Date.now() / (this.windowSeconds * 1000));
    const message = `kiosk:${peerId}:${now}`;
    return createHmac('sha256', this.secret).update(message).digest('hex');
  }

  verifyToken(peerId: string, token: string): boolean {
    const now = Math.floor(Date.now() / (this.windowSeconds * 1000));

    // Check current and previous time windows
    for (const windowOffset of [0, -1]) {
      const timeWindow = now + windowOffset;
      const message = `kiosk:${peerId}:${timeWindow}`;
      const expected = createHmac('sha256', this.secret)
        .update(message)
        .digest('hex');

      try {
        const expectedBuf = Buffer.from(expected, 'hex');
        const tokenBuf = Buffer.from(token, 'hex');

        if (
          expectedBuf.length === tokenBuf.length &&
          expected.length === token.length &&
          timingSafeEqual(expectedBuf, tokenBuf)
        ) {
          return true;
        }
      } catch {
        continue;
      }
    }

    return false;
  }

  sign(message: string): string {
    return createHmac('sha256', this.secret).update(message).digest('hex');
  }

  verify(message: string, signature: string): boolean {
    const expected = this.sign(message);
    if (expected.length !== signature.length) return false;

    try {
      return timingSafeEqual(
        Buffer.from(expected, 'hex'),
        Buffer.from(signature, 'hex'),
      );
    } catch {
      return false;
    }
  }
}
