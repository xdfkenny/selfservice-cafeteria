import type { AdminSettings } from '../../../utils/mockAdminData'
import { updateAdminSettings } from '../../../utils/adminData'

export default defineEventHandler(async (event) => {
  const body = await readBody<Partial<AdminSettings>>(event)
  return { settings: await updateAdminSettings(body) }
})
