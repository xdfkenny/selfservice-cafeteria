const settings = {
  kioskName: 'Kiosk #1',
  language: 'es',
  timezone: 'America/Caracas',
}

export default defineEventHandler(async () => {
  return { settings }
})
