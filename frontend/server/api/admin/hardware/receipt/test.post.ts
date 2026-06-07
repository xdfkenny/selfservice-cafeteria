import { printReceipt } from '../../../../utils/receiptPrinter'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ title?: string }>(event)

  return printReceipt({
    title: body.title || 'Printer Test',
    lines: [
      { text: 'Self-Service Cafeteria', align: 'center', bold: true },
      { text: new Date().toLocaleString(), align: 'center' },
      { text: 'ESC/POS driver path is ready.' },
    ],
  })
})
