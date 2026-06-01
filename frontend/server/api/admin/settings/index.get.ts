import { readAdminSettings } from '../../../utils/adminData'

export default defineEventHandler(async () => {
  return { settings: await readAdminSettings() }
})
