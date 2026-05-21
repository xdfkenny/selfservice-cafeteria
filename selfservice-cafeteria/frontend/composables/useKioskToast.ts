import { toast } from 'vue-sonner'

const baseStyle = {
  fontSize: '18px',
  padding: '20px',
  borderRadius: '16px'
}

export function useKioskToast() {
  const { t } = useI18n()

  function addToCart(productName: string, qty: number) {
    toast.success(t('cart.itemAdded', { name: productName, qty }), {
      position: 'top-center',
      style: baseStyle,
      closeButton: false,
      duration: 2000
    })
  }

  function lowBalance(balance: number) {
    toast.warning(t('payment.lowBalance', { amount: balance.toLocaleString() }), {
      position: 'top-center',
      style: baseStyle,
      closeButton: false,
      duration: 4000
    })
  }

  function sessionWarning(seconds: number) {
    toast.info(t('session.expiring', { seconds }), {
      position: 'bottom-center',
      style: baseStyle,
      closeButton: false,
      duration: 3000
    })
  }

  function error(messageKey: string) {
    toast.error(t(messageKey), {
      position: 'top-center',
      style: baseStyle,
      closeButton: false,
      duration: 4000
    })
  }

  function warning(messageKey: string, params?: Record<string, any>) {
    toast.warning(t(messageKey, params), {
      position: 'top-center',
      style: baseStyle,
      closeButton: false,
      duration: 4000
    })
  }

  function success(messageKey: string) {
    toast.success(t(messageKey), {
      position: 'top-center',
      style: baseStyle,
      closeButton: false,
      duration: 3000
    })
  }

  return {
    addToCart,
    lowBalance,
    sessionWarning,
    error,
    warning,
    success
  }
}
