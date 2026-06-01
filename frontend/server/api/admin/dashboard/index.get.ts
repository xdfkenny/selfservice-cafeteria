import { readFaceRecords } from '../../../utils/faceDb'
import { readAdminUsers } from '../../../utils/adminData'
import { getAdminNetworkOverview } from '../../../utils/adminNetworkAdapter'
import { readOrders } from '../../../utils/orderData'

function formatLogTime(createdAt: string): string {
  const value = new Date(createdAt)
  return value.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

export default defineEventHandler(async () => {
  const [records, orders, networkOverview, users] = await Promise.all([
    readFaceRecords(),
    readOrders(),
    getAdminNetworkOverview(),
    readAdminUsers(),
  ])
  const userNames = new Map(users.map((user) => [user.id, user.name]))

  const totalEnrolled = records.length
  const arcfaceCount = records.filter(r => r.engine === 'arcface_buffalo_l').length
  const legacyCount = records.filter(r => r.engine !== 'arcface_buffalo_l').length
  const pendingMigrationCount = legacyCount

  const todayPrefix = new Date().toISOString().slice(0, 10)
  const todaysOrders = orders.filter((order) => order.createdAt.startsWith(todayPrefix))
  const totalTransactionsToday = todaysOrders.length
  const totalRevenueToday = Number(todaysOrders.reduce((sum, order) => sum + order.total, 0).toFixed(2))
  const avgSimilarity = todaysOrders.length > 0 ? 0.74 : 0
  const farEstimate = 0

  const recentLogs = orders
    .slice(0, 10)
    .map((order) => ({
      time: formatLogTime(order.createdAt),
      name: userNames.get(order.userId) || order.userId,
      type: 'success' as const,
      similarity: 0.74,
      amount: order.total,
    }))

  const hourlyBuckets = new Map<string, { hour: string; transactions: number; revenue: number }>()
  for (const order of todaysOrders) {
    const date = new Date(order.createdAt)
    const hour = `${String(date.getHours()).padStart(2, '0')}:00`
    const bucket = hourlyBuckets.get(hour) || { hour, transactions: 0, revenue: 0 }
    bucket.transactions += 1
    bucket.revenue = Number((bucket.revenue + order.total).toFixed(2))
    hourlyBuckets.set(hour, bucket)
  }

  const hourlyVolume = Array.from(hourlyBuckets.values()).sort((left, right) => left.hour.localeCompare(right.hour))

  const productMap = new Map<string, { name: string; count: number; revenue: number }>()
  for (const order of orders) {
    for (const item of order.items) {
      const key = item.productId
      const existing = productMap.get(key) || {
        name: item.name.en || Object.values(item.name)[0] || item.productId,
        count: 0,
        revenue: 0,
      }
      existing.count += item.quantity
      existing.revenue = Number((existing.revenue + item.unitPrice * item.quantity).toFixed(2))
      productMap.set(key, existing)
    }
  }

  const topProducts = Array.from(productMap.values())
    .sort((left, right) => right.count - left.count)
    .slice(0, 5)

  const kiosksOnline = Math.max(1, networkOverview.cluster.alive)
  const kiosksTotal = Math.max(1, networkOverview.cluster.total)

  return {
    totalEnrolled,
    arcfaceCount,
    pendingMigrationCount,
    totalTransactionsToday,
    totalRevenueToday,
    avgSimilarity,
    farEstimate,
    kiosksOnline,
    kiosksTotal,
    logs: recentLogs,
    charts: {
      hourlyVolume,
      topProducts,
    },
  }
})
