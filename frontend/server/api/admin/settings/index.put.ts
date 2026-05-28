const settings = {
  kioskName: 'Kiosk #1',
  language: 'es',
  timezone: 'America/Caracas',
}

export default defineEventHandler(async (event) => {
  const body = await readBody<Partial<typeof settings>>(event)

  if (body.kioskName !== undefined) settings.kioskName = body.kioskName
  if (body.language !== undefined) settings.language = body.language
  if (body.timezone !== undefined) settings.timezone = body.timezone

  return { settings }
})
