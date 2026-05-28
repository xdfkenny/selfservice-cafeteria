import { mockAdminUsers } from '../../../utils/mockAdminData'
import type { AdminUser } from '../../../utils/mockAdminData'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'User ID is required' })
  }

  const body = await readBody<Partial<AdminUser>>(event)
  const index = mockAdminUsers.findIndex(u => u.id === id)

  if (index === -1) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }

  mockAdminUsers[index] = {
    ...mockAdminUsers[index],
    ...body,
    id,
  }

  return { user: mockAdminUsers[index] }
})
