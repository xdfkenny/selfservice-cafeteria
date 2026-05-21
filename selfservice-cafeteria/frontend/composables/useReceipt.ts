import { ref } from 'vue'
import type { Order } from '~/types'
import printJS from 'print-js'
import QRCode from 'qrcode.vue'
import JsBarcode from 'jsbarcode'

export interface ReceiptData {
  orderNumber: string
  date: string
  items: Array<{
    name: string
    qty: number
    price: number
    total: number
  }>
  subtotal: number
  tax: number
  total: number
  paymentMethod: string
  thankYouMessage: string
}

export function useReceipt() {
  const isGenerating = ref(false)

  function generateReceipt(order: Order): ReceiptData {
    const subtotal = order.total
    const taxRate = 0.08
    const tax = subtotal * taxRate

    const items = order.items.map(item => {
      const portion = item.product.portionSizes?.find(p => p.name === item.portionSize)
      let unitPrice = item.product.price
      if (portion) {
        unitPrice *= (1 + portion.priceModifier)
      }
      for (const cust of item.customizations) {
        const opt = item.product.customizations?.find(c => c.name === cust)
        if (opt) {
          unitPrice += opt.priceModifier
        }
      }
      return {
        name: item.product.name,
        qty: item.quantity,
        price: unitPrice,
        total: unitPrice * item.quantity
      }
    })

    return {
      orderNumber: order.orderNumber,
      date: new Date(order.createdAt).toLocaleString(),
      items,
      subtotal,
      tax: parseFloat(tax.toFixed(2)),
      total: parseFloat((subtotal + tax).toFixed(2)),
      paymentMethod: 'Meal Card',
      thankYouMessage: 'Thank you for dining with us!'
    }
  }

  function printReceipt(order: Order) {
    try {
      const receipt = generateReceipt(order)
      const printContent = `
        <div style="font-family: monospace; width: 300px; padding: 16px;">
          <h2 style="text-align: center;">Cafeteria Receipt</h2>
          <p style="text-align: center;">${receipt.date}</p>
          <hr/>
          <p>Order: ${receipt.orderNumber}</p>
          ${receipt.items.map(i => `
            <div style="display: flex; justify-content: space-between;">
              <span>${i.qty}x ${i.name}</span>
              <span>$${i.total.toFixed(2)}</span>
            </div>
          `).join('')}
          <hr/>
          <div style="display: flex; justify-content: space-between;">
            <span>Subtotal</span>
            <span>$${receipt.subtotal.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Tax</span>
            <span>$${receipt.tax.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span>Total</span>
            <span>$${receipt.total.toFixed(2)}</span>
          </div>
          <hr/>
          <p style="text-align: center;">${receipt.paymentMethod}</p>
          <p style="text-align: center;">${receipt.thankYouMessage}</p>
        </div>
      `

      printJS({
        printable: printContent,
        type: 'raw-html',
        style: 'body { margin: 0; }'
      })
    } catch (err) {
      console.error('[Receipt] Failed to print:', err)
    }
  }

  async function generateQR(order: Order): Promise<string> {
    isGenerating.value = true
    try {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas not supported')

      canvas.width = 200
      canvas.height = 200

      const qrData = JSON.stringify({
        orderId: order.id,
        orderNumber: order.orderNumber,
        total: order.total
      })

      const QRCodeLib = await import('qrcode')
      const dataUrl = await QRCodeLib.toDataURL(qrData, {
        width: 200,
        margin: 2
      })

      return dataUrl
    } catch (err) {
      console.error('[Receipt] Failed to generate QR:', err)
      return ''
    } finally {
      isGenerating.value = false
    }
  }

  function generateBarcode(orderNumber: string): string {
    try {
      const canvas = document.createElement('canvas')
      JsBarcode(canvas, orderNumber, {
        format: 'CODE128',
        width: 2,
        height: 60,
        displayValue: true,
        fontSize: 14
      })
      return canvas.toDataURL('image/png')
    } catch (err) {
      console.error('[Receipt] Failed to generate barcode:', err)
      return ''
    }
  }

  return {
    isGenerating,
    generateReceipt,
    printReceipt,
    generateQR,
    generateBarcode
  }
}
