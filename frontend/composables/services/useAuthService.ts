import type { User, Session } from 'shared/types'

function hashPin(pin: string): string {
  let hash = 0
  for (let i = 0; i < pin.length; i++) {
    const char = pin.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  return hash.toString(16)
}

function cosineSimilarity(a: number[], b: number[]): number {
  const minLen = Math.min(a.length, b.length)
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < minLen; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  const norm = Math.sqrt(na) * Math.sqrt(nb)
  return norm === 0 ? 0 : dot / norm
}

// Deterministic 512D unit-vector generator for mock users
function makeMockDescriptor(seed: number): number[] {
  const desc = new Array(512)
  let sq = 0
  for (let i = 0; i < 512; i++) {
    const val = Math.sin(seed * (i + 1) * 13.7) * Math.cos(seed * (i + 1) * 7.3 + 1.2)
    desc[i] = val
    sq += val * val
  }
  const norm = Math.sqrt(sq)
  for (let i = 0; i < 512; i++) desc[i] /= norm
  return desc
}

const mockUsers: User[] = [
  {
    id: 'user-1',
    name: 'Alex Chen',
    grade: '10',
    photo: '/photos/alex.jpg',
    faceDescriptor: makeMockDescriptor(1),
    pinHash: hashPin('1234'),
    balance: 45.50,
    isSubsidized: true,
    dietaryRestrictions: ['vegetarian'],
    allergies: ['nuts'],
    createdAt: '2025-01-15T08:00:00Z',
    updatedAt: '2025-05-01T10:00:00Z',
  },
  {
    id: 'user-2',
    name: 'Jamie Smith',
    grade: '11',
    photo: '/photos/jamie.jpg',
    faceDescriptor: makeMockDescriptor(2),
    pinHash: hashPin('5678'),
    balance: 32.00,
    isSubsidized: false,
    dietaryRestrictions: [],
    allergies: ['dairy', 'gluten'],
    createdAt: '2025-02-20T09:00:00Z',
    updatedAt: '2025-04-15T11:00:00Z',
  },
  {
    id: 'user-3',
    name: 'Taylor Kim',
    grade: '9',
    photo: '/photos/taylor.jpg',
    faceDescriptor: makeMockDescriptor(3),
    pinHash: hashPin('9012'),
    balance: 67.25,
    isSubsidized: true,
    dietaryRestrictions: ['vegan', 'gluten-free'],
    allergies: ['soy'],
    createdAt: '2025-03-10T07:30:00Z',
    updatedAt: '2025-05-10T14:00:00Z',
  },
  {
    id: 'user-4',
    name: 'Jordan Lee',
    grade: '12',
    photo: '/photos/jordan.jpg',
    faceDescriptor: makeMockDescriptor(4),
    pinHash: hashPin('3456'),
    balance: 12.75,
    isSubsidized: false,
    dietaryRestrictions: ['halal'],
    allergies: ['seafood'],
    createdAt: '2025-01-05T06:00:00Z',
    updatedAt: '2025-05-05T09:00:00Z',
  },
]

function generateToken(): string {
  const chars = 'abcdef0123456789'
  let token = ''
  for (let i = 0; i < 64; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return token
}

function makeSession(userId: string): Session {
  const now = new Date()
  return {
    token: generateToken(),
    userId,
    expiresAt: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
    createdAt: now.toISOString(),
  }
}

export const useAuthService = () => {
  const MODE = 'local' as 'local' | 'api'

  const simulateDelay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms))

  const login = async (faceDescriptor: number[], pin: string): Promise<Session> => {
    if (MODE === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const fd = faceDescriptor instanceof Float32Array ? Array.from(faceDescriptor) : faceDescriptor
    const THRESHOLD = 0.40

    const matched = mockUsers.find(user => {
      const userFd = user.faceDescriptor instanceof Float32Array
        ? Array.from(user.faceDescriptor)
        : user.faceDescriptor
      return cosineSimilarity(fd, userFd) >= THRESHOLD
    })

    if (!matched) {
      throw new Error('Face not recognized')
    }

    if (hashPin(pin) !== matched.pinHash) {
      throw new Error('Invalid PIN')
    }

    return makeSession(matched.id)
  }

  const verifyPin = async (userId: string, pin: string): Promise<boolean> => {
    if (MODE === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      throw new Error('User not found')
    }

    return hashPin(pin) === user.pinHash
  }

  const logout = async (token: string): Promise<void> => {
    if (MODE === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()
  }

  const refreshSession = async (token: string): Promise<Session> => {
    if (MODE === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const session = makeSession('user-1')
    return session
  }

  return { login, verifyPin, logout, refreshSession }
}
