const MODE = 'local'

export function usePaymentService() {
  const authStore = useAuthStore()
  const userStore = useUserStore()
  const cartStore = useCartStore()
  const orderStore = useOrderStore()
  const { warning } = useKioskToast()

  async function verifyPIN(pin: string): Promise<boolean> {
    if (MODE === 'local') {
      return await authStore.verifyPin(pin)
    }
    const { data } = await useFetch('/api/payment/verify-pin', {
      method: 'POST',
      body: { pin }
    })
    return data.value
  }

  async function processPayment(): Promise<{ success: boolean; order?: any } > {
    if (MODE === 'local') {
      const total = cartStore.subtotal
      if (userStore.balance < total) {
        return { success: false }
      }

      userStore.deductBalance(total)
      const order = await orderStore.createOrder({
        userId: authStore.user?.id,
        items: cartStore.items,
        total
      })
      cartStore.clearCart()
      return { success: true, order }
    }
    const { data } = await useFetch('/api/payment/process', {
      method: 'POST',
      body: { items: cartStore.items }
    })
    return data.value
  }

  async function processSplitPayment(balanceAmount: number, cashAmount: number): Promise<{ success: boolean; order?: any }> {
    if (MODE === 'local') {
      if (userStore.balance < balanceAmount) {
        return { success: false }
      }

      userStore.deductBalance(balanceAmount)
      const order = await orderStore.createOrder({
        userId: authStore.user?.id,
        items: cartStore.items,
        total: cartStore.subtotal,
        status: 'partial_payment'
      })
      cartStore.clearCart()

      warning('splitPaymentWarning', { amount: cashAmount.toLocaleString() })

      return { success: true, order }
    }
    const { data } = await useFetch('/api/payment/split', {
      method: 'POST',
      body: { balanceAmount, cashAmount, items: cartStore.items }
    })
    return data.value
  }

  return { verifyPIN, processPayment, processSplitPayment }
}
