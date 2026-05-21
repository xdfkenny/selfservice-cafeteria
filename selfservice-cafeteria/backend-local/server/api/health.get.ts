import { MOCK_USERS, MOCK_PRODUCTS, MOCK_ORDERS, MOCK_TRANSACTIONS } from '../mocks/data'

export default defineEventHandler(async (event) => {
  const method = getMethod(event)
  
  if (method === 'GET') {
    return {
      users: MOCK_USERS.length,
      products: MOCK_PRODUCTS.length,
      orders: MOCK_ORDERS.length,
      transactions: MOCK_TRANSACTIONS.length,
      status: 'ok'
    }
  }
})
