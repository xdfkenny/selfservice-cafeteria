import { getPaymentTerminalStatus } from '../../../utils/paymentTerminal'

export default defineEventHandler(async (event) => {
  return getPaymentTerminalStatus(event)
})
