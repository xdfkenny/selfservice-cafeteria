import { mockAdminUsers } from '../../../utils/mockAdminData'

export default defineEventHandler(async () => {
  return { users: mockAdminUsers }
})
