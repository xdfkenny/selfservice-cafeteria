import { defineEventHandler, createError } from 'h3'

const discountCodes: Record<string, { percent: number; label: string }> = {
  BIRTHDAY: { percent: 10, label: 'Birthday Discount' },
  HONORROLL: { percent: 15, label: 'Honor Roll Discount' },
  WELCOME: { percent: 5, label: 'Welcome Discount' },
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!body?.code || body?.subtotal == null) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request' })
  }

  const { code, subtotal } = body as { code: string; subtotal: number }
  const discount = discountCodes[code.toUpperCase()]

  if (!discount) {
    return { valid: false, amount: 0, label: '' }
  }

  return {
    valid: true,
    amount: Math.round(subtotal * discount.percent / 100),
    label: discount.label,
  }
})
