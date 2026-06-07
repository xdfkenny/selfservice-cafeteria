import { getReceiptPrinterStatus } from '../../../../utils/receiptPrinter'

export default defineEventHandler(() => {
  return getReceiptPrinterStatus()
})
