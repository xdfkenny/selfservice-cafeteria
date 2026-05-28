import { readFaceRecords } from '../../../utils/faceDb'

export default defineEventHandler(async () => {
  const records = await readFaceRecords()

  const totalEnrolled = records.length
  const arcfaceCount = records.filter(r => r.engine === 'arcface_buffalo_l').length
  const legacyCount = records.filter(r => r.engine !== 'arcface_buffalo_l').length
  const pendingMigrationCount = legacyCount

  const totalTransactionsToday = 42
  const totalRevenueToday = 187.50
  const avgSimilarity = 0.74
  const farEstimate = 0.0001

  const kiosksOnline = 3
  const kiosksTotal = 3

  const recentLogs = [
    { time: '10:15:22', name: 'Alex Chen', type: 'success', similarity: 0.74, amount: 3.00 },
    { time: '10:16:05', name: '—', type: 'reject', similarity: 0.28, amount: null },
    { time: '10:18:44', name: 'Sofia Martinez', type: 'success', similarity: 0.81, amount: 2.50 },
    { time: '10:21:10', name: 'Carlos Perez', type: 'success', similarity: 0.69, amount: 4.00 },
    { time: '10:23:33', name: '—', type: 'reject', similarity: 0.31, amount: null },
    { time: '10:25:01', name: 'Mia Chen', type: 'success', similarity: 0.76, amount: 1.50 },
    { time: '10:28:19', name: 'Lucas Rivera', type: 'success', similarity: 0.72, amount: 5.00 },
    { time: '10:30:55', name: '—', type: 'reject', similarity: 0.22, amount: null },
    { time: '10:32:40', name: 'Valentina Gomez', type: 'success', similarity: 0.88, amount: 3.25 },
    { time: '10:35:12', name: 'Alex Chen', type: 'success', similarity: 0.71, amount: 2.00 },
  ]

  const hourlyVolume = [12, 18, 9, 15, 22, 14, 8, 20, 11, 17, 13, 6].map((v, i) => ({
    hour: `${(i + 7).toString().padStart(2, '0')}:00`,
    transactions: v,
    revenue: Number((v * 2.85).toFixed(2)),
  }))

  const topProducts = [
    { name: 'Pizza Slice', count: 18, revenue: 54.00 },
    { name: 'Chicken Wrap', count: 14, revenue: 49.00 },
    { name: 'Fruit Cup', count: 12, revenue: 30.00 },
    { name: 'Chocolate Milk', count: 11, revenue: 16.50 },
    { name: 'Veggie Salad', count: 9, revenue: 31.50 },
  ]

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
