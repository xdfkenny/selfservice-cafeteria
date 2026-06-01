import type { AdminUser } from '../../../utils/mockAdminData'
import { updateAdminUser } from '../../../utils/adminData'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'User ID is required' })
  }

  const body = await readBody<Partial<AdminUser>>(event)
  const user = await updateAdminUser(id, body)

  return { user }
})
