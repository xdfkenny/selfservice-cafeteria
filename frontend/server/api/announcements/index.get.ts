import { getSharedAnnouncements } from '../../utils/announcements'

export default defineEventHandler(async (event) => {
  return getSharedAnnouncements(event)
})
