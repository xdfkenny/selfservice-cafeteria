import type { User } from 'shared/types'
import { hashPin } from './pin'

function createMockDescriptor(seed: string) {
  return Array.from({ length: 128 }, (_, index) => {
    const code = seed.charCodeAt(index % seed.length) || 31
    const wave = Math.sin(code * (index + 1)) * 0.38
    const drift = Math.cos((code + index) * 0.17) * 0.12
    return Number((wave + drift).toFixed(6))
  })
}

export const seedUsers: User[] = [
  {
    id: 'user-001',
    name: 'Sofia Martinez',
    grade: '10th Grade',
    photo: '/images/avatar-placeholder.svg',
    faceDescriptor: createMockDescriptor('user-001:Sofia Martinez'),
    pinHash: hashPin('123456'),
    balance: 2500,
    isSubsidized: false,
    dietaryRestrictions: [],
    allergies: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'user-002',
    name: 'Carlos Perez',
    grade: '11th Grade',
    photo: '/images/avatar-placeholder.svg',
    faceDescriptor: createMockDescriptor('user-002:Carlos Perez'),
    pinHash: hashPin('222222'),
    balance: 3000,
    isSubsidized: false,
    dietaryRestrictions: ['halal'],
    allergies: ['nuts'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'user-003',
    name: 'Mia Chen',
    grade: '9th Grade',
    photo: '/images/avatar-placeholder.svg',
    faceDescriptor: createMockDescriptor('user-003:Mia Chen'),
    pinHash: hashPin('246824'),
    balance: 850,
    isSubsidized: true,
    dietaryRestrictions: ['vegetarian'],
    allergies: ['dairy'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'user-004',
    name: 'Lucas Rivera',
    grade: '12th Grade',
    photo: '/images/avatar-placeholder.svg',
    faceDescriptor: createMockDescriptor('user-004:Lucas Rivera'),
    pinHash: hashPin('135713'),
    balance: 125,
    isSubsidized: false,
    dietaryRestrictions: ['gluten-free'],
    allergies: ['gluten', 'eggs'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'user-005',
    name: 'Valentina Gomez',
    grade: '8th Grade',
    photo: '/images/avatar-placeholder.svg',
    faceDescriptor: createMockDescriptor('user-005:Valentina Gomez'),
    pinHash: hashPin('000000'),
    balance: 4200,
    isSubsidized: true,
    dietaryRestrictions: [],
    allergies: ['soy'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]
