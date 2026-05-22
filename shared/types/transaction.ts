export interface Transaction {
  id: string
  userId: string
  orderId: string
  type: 'purchase' | 'recharge' | 'refund' | 'adjustment'
  amount: number
  balanceBefore: number
  balanceAfter: number
  createdAt: string
}
