import type { User, Transaction, DietaryRestriction } from 'shared/types'

function hashPin(pin: string): string {
  let hash = 0
  for (let i = 0; i < pin.length; i++) {
    const char = pin.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  return hash.toString(16)
}

const mockUsers: User[] = [
  {
    id: 'user-1',
    name: 'Alex Chen',
    grade: '10',
    photo: '/photos/alex.jpg',
    faceDescriptor: [0.12, 0.34, 0.56, 0.78, 0.91, 0.23, 0.45, 0.67],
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
    faceDescriptor: [0.22, 0.44, 0.66, 0.88, 0.11, 0.33, 0.55, 0.77],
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
    faceDescriptor: [0.32, 0.54, 0.76, 0.98, 0.21, 0.43, 0.65, 0.87],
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
    faceDescriptor: [0.42, 0.64, 0.86, 0.08, 0.31, 0.53, 0.75, 0.97],
    pinHash: hashPin('3456'),
    balance: 12.75,
    isSubsidized: false,
    dietaryRestrictions: ['halal'],
    allergies: ['seafood'],
    createdAt: '2025-01-05T06:00:00Z',
    updatedAt: '2025-05-05T09:00:00Z',
  },
]

const mockTransactions: Transaction[] = [
  {
    id: 'txn-1',
    userId: 'user-1',
    orderId: 'order-1',
    type: 'purchase',
    amount: -5.50,
    balanceBefore: 51.00,
    balanceAfter: 45.50,
    createdAt: '2025-05-10T12:00:00Z',
  },
  {
    id: 'txn-2',
    userId: 'user-1',
    orderId: 'order-2',
    type: 'recharge',
    amount: 20.00,
    balanceBefore: 25.50,
    balanceAfter: 45.50,
    createdAt: '2025-05-08T09:00:00Z',
  },
  {
    id: 'txn-3',
    userId: 'user-2',
    orderId: 'order-3',
    type: 'purchase',
    amount: -6.00,
    balanceBefore: 38.00,
    balanceAfter: 32.00,
    createdAt: '2025-05-11T12:30:00Z',
  },
  {
    id: 'txn-4',
    userId: 'user-2',
    orderId: 'order-4',
    type: 'refund',
    amount: 4.50,
    balanceBefore: 27.50,
    balanceAfter: 32.00,
    createdAt: '2025-05-09T14:00:00Z',
  },
  {
    id: 'txn-5',
    userId: 'user-3',
    orderId: 'order-5',
    type: 'purchase',
    amount: -3.50,
    balanceBefore: 70.75,
    balanceAfter: 67.25,
    createdAt: '2025-05-12T11:15:00Z',
  },
]

export const useUserService = () => {
  const MODE = 'local' as 'local' | 'api'

  const simulateDelay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms))

  const getProfile = async (userId: string): Promise<User> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      throw new Error(`User ${userId} not found`)
    }
    return { ...user }
  }

  const getBalance = async (userId: string): Promise<number> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      throw new Error(`User ${userId} not found`)
    }
    return user.balance
  }

  const getHistory = async (userId: string, limit?: number): Promise<Transaction[]> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const txns = mockTransactions
      .filter(t => t.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return limit ? txns.slice(0, limit) : txns
  }

  const updatePin = async (userId: string, currentPin: string, newPin: string): Promise<boolean> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      throw new Error(`User ${userId} not found`)
    }

    if (hashPin(currentPin) !== user.pinHash) {
      throw new Error('Current PIN is incorrect')
    }

    user.pinHash = hashPin(newPin)
    user.updatedAt = new Date().toISOString()
    return true
  }

  const updateDietaryPrefs = async (userId: string, prefs: DietaryRestriction[]): Promise<User> => {
    if ((MODE as string) === 'api') {
      throw new Error('API mode not implemented')
    }

    await simulateDelay()

    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      throw new Error(`User ${userId} not found`)
    }

    user.dietaryRestrictions = [...prefs]
    user.updatedAt = new Date().toISOString()
    return { ...user }
  }

  return { getProfile, getBalance, getHistory, updatePin, updateDietaryPrefs }
}
