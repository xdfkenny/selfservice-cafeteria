<script setup lang="ts">
import { useRouter, useI18n  } from '#imports'
import { useCartStore } from '~/stores/cart.store'
import { formatCurrency } from '~/utils/formatCurrency'

interface Props {
  checkoutRoute?: string
  menuRoute?: string
  showAddMore?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  checkoutRoute: '/checkout',
  menuRoute: '/menu',
  showAddMore: true,
})

const router = useRouter()
const cartStore = useCartStore()
const { t } = useI18n()

function goToCheckout() {
  if (!cartStore.isCartEmpty) {
    router.push(props.checkoutRoute)
  }
}

function goToMenu() {
  router.push(props.menuRoute)
}
</script>

<template>
  <footer
    v-if="!cartStore.isCartEmpty"
    class="kiosk-cart-bar kiosk-lower-action-zone"
    :class="{ 'is-compact': props.showAddMore === false }"
  >
    <div class="kiosk-cart-bar__summary">
      <span>{{ t('cart.itemCount', { count: cartStore.itemCount }) }}</span>
      <strong>{{ formatCurrency(cartStore.totalWithTax) }}</strong>
    </div>

    <div class="kiosk-cart-bar__actions">
      <KioskButton
        v-if="props.showAddMore"
        variant="secondary"
        size="large"
        icon="add_circle"
        @click="goToMenu"
      >
        {{ t('cart.addMore') }}
      </KioskButton>
      <KioskButton
        variant="primary"
        size="xlarge"
        icon="shopping_cart_checkout"
        @click="goToCheckout"
      >
        {{ t('cart.checkout') }}
      </KioskButton>
    </div>
  </footer>
</template>

<style scoped>
.kiosk-cart-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding:
    18px
    calc(var(--kiosk-safe-right) + 32px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 32px);
  border-top: 1px solid rgba(92, 109, 112, 0.18);
  background: rgba(255, 253, 248, 0.98);
  box-shadow: 0 -18px 42px rgba(72, 74, 71, 0.12);
}

.kiosk-cart-bar.is-compact {
  flex-direction: column;
  align-items: stretch;
}

.kiosk-cart-bar__summary {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kiosk-cart-bar__summary span {
  color: var(--kiosk-text-muted);
  font-size: 0.92rem;
  font-weight: 1000;
}

.kiosk-cart-bar__summary strong {
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: clamp(2rem, 3vw, 3.5rem);
  font-weight: 900;
  line-height: 0.86;
}

.kiosk-cart-bar__actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.kiosk-cart-bar.is-compact .kiosk-cart-bar__actions {
  flex-direction: column;
}

</style>

<style>
html.layout-stack .kiosk-cart-bar,
html.viewport-phone .kiosk-cart-bar,
html.viewport-compact .kiosk-cart-bar {
  align-items: stretch;
  flex-direction: column;
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .kiosk-cart-bar__actions,
html.viewport-phone .kiosk-cart-bar__actions,
html.viewport-compact .kiosk-cart-bar__actions {
  flex-direction: column;
}
</style>
