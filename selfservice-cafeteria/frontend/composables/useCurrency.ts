import { KIOSK_CONFIG } from '../../shared/constants'

export function useCurrency() {
  const { t } = useI18n()
  
  function formatPrice(amount: number): string {
    return `${KIOSK_CONFIG.CURRENCY_SYMBOL} ${amount.toLocaleString()}`
  }
  
  function formatPriceCompact(amount: number): string {
    if (amount >= 1000000) {
      return `${KIOSK_CONFIG.CURRENCY_SYMBOL} ${(amount / 1000000).toFixed(1)}M`
    }
    if (amount >= 1000) {
      return `${KIOSK_CONFIG.CURRENCY_SYMBOL} ${(amount / 1000).toFixed(1)}K`
    }
    return formatPrice(amount)
  }
  
  return {
    currency: KIOSK_CONFIG.CURRENCY,
    symbol: KIOSK_CONFIG.CURRENCY_SYMBOL,
    formatPrice,
    formatPriceCompact
  }
}
