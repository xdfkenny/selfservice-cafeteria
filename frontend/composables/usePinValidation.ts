import { object, string, type InferType } from 'yup'

export const pinSchema = object({
  pin: string()
    .required('PIN is required')
    .matches(/^\d+$/, 'PIN must contain only digits')
    .min(4, 'PIN must be at least 4 digits')
    .max(6, 'PIN must be at most 6 digits'),
})

export type PinForm = InferType<typeof pinSchema>

export function usePinValidation() {
  async function validatePin(pin: string): Promise<{ valid: boolean; error?: string }> {
    try {
      await pinSchema.validate({ pin })
      return { valid: true }
    } catch (err: any) {
      return { valid: false, error: err.message }
    }
  }

  return {
    pinSchema,
    validatePin,
  }
}
