import { defineEventHandler } from 'h3'
import { getMockOrders } from '../../../mocks/orders'
import { getMockProducts } from '../../../mocks/products'

export default defineEventHandler(async (event) => {
  const orders = getMockOrders()
  const products = getMockProducts()

  const hourlyVolume = Array.from({ length: 24 }, (_, i) => ({ hour: i, count: 0 }))
  const salesByCategory: Record<string, { revenue: number; count: number }> = {}
  const popularItems: Record<string, { count: number; name: Record<string, string> }> = {}

  for (const order of orders) {
    const hour = new Date(order.createdAt).getHours()
    hourlyVolume[hour].count++

    for (const item of order.items) {
      const product = products.find(p => p.id === item.productId)
      if (product) {
        if (!salesByCategory[product.category]) {
          salesByCategory[product.category] = { revenue: 0, count: 0 }
        }
        salesByCategory[product.category].revenue += item.unitPrice * item.quantity
        salesByCategory[product.category].count += item.quantity
      }

      if (!popularItems[item.productId]) {
        const prod = products.find(p => p.id === item.productId)
        popularItems[item.productId] = {
          count: 0,
          name: prod?.name ?? { en: item.productId },
        }
      }
      popularItems[item.productId].count += item.quantity
    }
  }

  const popularItemsArray = Object.entries(popularItems)
    .map(([productId, data]) => ({
      productId,
      name: data.name.en || Object.values(data.name)[0] || productId,
      count: data.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  return {
    hourlyVolume,
    salesByCategory: Object.entries(salesByCategory).map(([category, data]) => ({
      category,
      revenue: data.revenue,
      count: data.count,
    })),
    popularItems: popularItemsArray,
    lowStockAlerts: products
      .filter(p => p.stock <= 5)
      .map(p => ({
        productId: p.id,
        name: p.name.en || Object.values(p.name)[0] || p.id,
        stock: p.stock,
      })),
  }
})
