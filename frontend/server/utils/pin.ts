import { createHash, timingSafeEqual } from 'node:crypto'

const PIN_HASH_PREFIX = 'sha256:'

function toLegacyPinHash(pin: string): string {
  return `hashed_${pin}`
}

export function hashPin(pin: string): string {
  const digest = createHash('sha256').update(pin).digest('hex')
  return `${PIN_HASH_PREFIX}${digest}`
}

export function verifyPinHash(pin: string, storedHash: string): boolean {
  if (!storedHash) {
    return false
  }

  if (storedHash.startsWith(PIN_HASH_PREFIX)) {
    const computedHash = hashPin(pin)
    const expected = Buffer.from(storedHash.slice(PIN_HASH_PREFIX.length), 'hex')
    const actual = Buffer.from(computedHash.slice(PIN_HASH_PREFIX.length), 'hex')

    if (expected.length !== actual.length) {
      return false
    }

    return timingSafeEqual(expected, actual)
  }

  return storedHash === toLegacyPinHash(pin)
}
