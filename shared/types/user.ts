import type { DietaryRestriction, Allergen } from './product'

export interface User {
  id: string
  name: string
  grade: string
  photo: string
  faceDescriptor: Float32Array | number[]
  pinHash: string
  balance: number
  isSubsidized: boolean
  dietaryRestrictions: DietaryRestriction[]
  allergies: Allergen[]
  createdAt: string
  updatedAt: string
}

export interface Session {
  token: string
  userId: string
  expiresAt: string
  createdAt: string
}

export interface UserCredentials {
  faceDescriptor: Float32Array | number[]
  pin: string
}
