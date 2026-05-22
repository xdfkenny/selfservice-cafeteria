import { faker } from '@faker-js/faker'
import type { User } from '../../shared/types'

const dietaryOptions = ['vegetarian', 'vegan', 'gluten-free', 'halal', 'kosher', 'low-sodium', 'low-sugar'] as const
const allergyOptions = ['nuts', 'dairy', 'gluten', 'seafood', 'eggs', 'soy'] as const
const grades = ['1st Grade', '2nd Grade', '3rd Grade', '4th Grade', '5th Grade', '6th Grade', '7th Grade', '8th Grade', '9th Grade', '10th Grade', '11th Grade', '12th Grade']

const studentNames = [
  'Sofía Martínez', 'Santiago Rodríguez', 'Isabella González', 'Mateo López',
  'Valentina Hernández', 'Sebastián Pérez', 'Camila García', 'Nicolás Silva',
  'Luciana Vargas', 'Alejandro Castillo', 'María Fernanda Rojas', 'Daniel Morales',
  'Sara Torres', 'Andrés Méndez', 'Gabriela Peña', 'Javier Contreras',
  'Victoria Medina', 'Emilio Guerrero', 'Ximena Navarro', 'Luis Fernando Ortiz',
  'Antonella Ruiz', 'Diego Alejandro Ramos'
]

export const mockUsers: User[] = Array.from({ length: 22 }, (_, i) => {
  const id = `user-${String(i + 1).padStart(3, '0')}`
  const pin = Math.floor(1000 + Math.random() * 9000).toString()
  return {
    id,
    name: studentNames[i],
    grade: grades[Math.floor(Math.random() * grades.length)],
    photo: `/images/avatars/student-${id}.jpg`,
    faceDescriptor: Array.from({ length: 128 }, () => faker.number.float({ min: -1, max: 1 })),
    pinHash: `hashed_${pin}`,
    balance: faker.number.int({ min: 1000, max: 5000 }),
    isSubsidized: Math.random() < 0.2,
    dietaryRestrictions: faker.helpers.arrayElements(dietaryOptions, faker.number.int({ min: 0, max: 3 })) as User['dietaryRestrictions'],
    allergies: faker.helpers.arrayElements(allergyOptions, faker.number.int({ min: 0, max: 3 })) as User['allergies'],
    createdAt: faker.date.between({ from: new Date('2025-09-01'), to: new Date('2025-11-01') }).toISOString(),
    updatedAt: faker.date.recent({ days: 14 }).toISOString(),
  }
})

export function getMockUsers(): User[] {
  return mockUsers
}
