import { defineEventHandler } from 'h3'
import { getMockAnnouncements } from '../../../mocks/announcements'

export default defineEventHandler(async (event) => {
  return getMockAnnouncements()
})
