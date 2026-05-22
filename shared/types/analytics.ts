export interface SalesAnalytics {
  hourlyVolume: { hour: number; count: number }[]
  salesByCategory: { category: string; revenue: number; count: number }[]
  popularItems: { productId: string; name: string; count: number }[]
  lowStockAlerts: { productId: string; name: string; stock: number }[]
}
