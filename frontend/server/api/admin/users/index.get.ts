import { readAdminUsers } from '../../../utils/adminData'

export default defineEventHandler(async () => {
  return { users: await readAdminUsers() }
})
