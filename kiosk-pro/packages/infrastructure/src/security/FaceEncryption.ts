import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32;
const IV_LENGTH = 12;

export interface EncryptedEmbedding {
  ciphertext: Buffer;
  iv: Buffer;
  tag: Buffer;
  wrappedKey: Buffer;
}

export class FaceDataEncryption {
  private masterKey: Buffer;

  constructor(masterKeyHex?: string) {
    this.masterKey = masterKeyHex
      ? Buffer.from(masterKeyHex, 'hex')
      : crypto.randomBytes(KEY_LENGTH);
  }

  encryptEmbedding(embedding: Float32Array): EncryptedEmbedding {
    const recordKey = crypto.randomBytes(KEY_LENGTH);
    const iv = crypto.randomBytes(IV_LENGTH);

    const cipher = crypto.createCipheriv(ALGORITHM, recordKey, iv);
    const plaintext = Buffer.from(embedding.buffer);
    const ciphertext = Buffer.concat([
      cipher.update(plaintext),
      cipher.final(),
    ]);

    const tag = cipher.getAuthTag();

    // Wrap the record key with the master key
    const cipherKey = crypto.createCipheriv(ALGORITHM, this.masterKey, iv);
    const wrappedKey = Buffer.concat([
      cipherKey.update(recordKey),
      cipherKey.final(),
    ]);

    return { ciphertext, iv, tag, wrappedKey };
  }

  decryptEmbedding(encrypted: EncryptedEmbedding): Float32Array {
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      this.masterKey,
      encrypted.iv,
    );
    decipher.setAuthTag(encrypted.tag);

    const recordKey = Buffer.concat([
      decipher.update(encrypted.wrappedKey),
      decipher.final(),
    ]);

    const decipher2 = crypto.createDecipheriv(ALGORITHM, recordKey, encrypted.iv);
    decipher2.setAuthTag(encrypted.tag);

    const plaintext = Buffer.concat([
      decipher2.update(encrypted.ciphertext),
      decipher2.final(),
    ]);

    return new Float32Array(plaintext.buffer);
  }

  hashEmbedding(embedding: Float32Array): string {
    return crypto
      .createHash('sha256')
      .update(Buffer.from(embedding.buffer))
      .digest('hex');
  }
}
