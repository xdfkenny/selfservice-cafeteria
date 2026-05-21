import { MOCK_USERS } from '../../mocks/data'

export default defineEventHandler(async (event) => {
  const method = getMethod(event)
  
  if (method === 'GET') {
    // Return sanitized user list (no pinHash or faceDescriptor)
    return MOCK_USERS.map(u => ({
      id: u.id,
      name: u.name,
      grade: u.grade,
      photo: u.photo,
      balance: u.balance,
      language: u.language,
      isScholarship: u.isScholarship
    }))
  }
})
