<template>
  <div class="cart-screen kiosk-hardware-shell" @click="kioskStore.heartbeat()">
    <div class="cart-screen__header-wrapper">
      <KioskHeader
        :subtitle="t('cart.title')"
        :title="t('cart.review')"
        show-back
        back-route="/menu"
      />
      <div class="cart-screen__header-actions">
        <span class="cart-screen__item-count">
          {{ t('cart.itemCount', { count: cartStore.itemCount }) }}
        </span>
        <button
          v-if="!cartStore.isCartEmpty"
          type="button"
          class="cart-screen__clear"
          @click="confirmClearCart"
        >
          <KioskIcon name="delete" size="sm" tone="danger" />
          {{ t('cart.clear') }}
        </button>
      </div>
    </div>

    <main v-if="!cartStore.isCartEmpty" class="cart-screen__main">
      <!-- Item List (70%) -->
      <section class="cart-screen__items stagger-children" aria-label="Cart items">
        <div
          v-for="(item, index) in cartStore.items"
          :key="cartStore.getLineId(item)"
          class="cart-item"
          :class="{ 'is-removing': removingIndex === index }"
        >
          <!-- Swipe actions (visible on swipe) -->
          <div class="cart-item__actions">
            <button
              type="button"
              class="cart-item__action cart-item__action--edit"
              @click="editItem(item)"
            >
              <KioskIcon name="edit" size="sm" />
              {{ t('common.edit') }}
            </button>
            <button
              type="button"
              class="cart-item__action cart-item__action--remove"
              @click="removeItem(index)"
            >
              <KioskIcon name="delete" size="sm" />
              {{ t('common.remove') }}
            </button>
          </div>

          <div class="cart-item__content">
            <img
              :src="itemImage(item)"
              :alt="itemName(item)"
              class="cart-item__thumb"
              width="120"
              height="120"
              @error="useFallbackImage"
            >
            
            <div class="cart-item__details">
              <strong class="cart-item__name">{{ itemName(item) }}</strong>
              <span v-if="item.customizations.length" class="cart-item__customizations">
                {{ item.customizations.join(', ') }}
              </span>
              <span class="cart-item__portion">{{ t(`product.portions.${item.portion}`) }}</span>
              
              <div class="cart-item__row">
                <div class="cart-item__quantity">
                  <button
                    type="button"
                    class="cart-item__qty-btn"
                    :disabled="item.quantity <= 1"
                    @click="updateQuantity(item, item.quantity - 1)"
                  >
                    <KioskIcon name="remove" size="sm" />
                  </button>
                  <span>{{ item.quantity }}</span>
                  <button
                    type="button"
                    class="cart-item__qty-btn"
                    :disabled="item.quantity >= 20"
                    @click="updateQuantity(item, item.quantity + 1)"
                  >
                    <KioskIcon name="add" size="sm" />
                  </button>
                </div>
                
                <span class="cart-item__price">{{ formatCurrency(item.unitPrice * item.quantity) }}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Suggested Add-ons (15%) -->
      <section v-if="suggestedProducts.length" class="cart-screen__suggestions" aria-label="Suggested items">
        <h3 class="cart-screen__section-title">{{ t('cart.suggestions') }}</h3>
        <div class="cart-screen__suggestion-track stagger-children-fast">
          <button
            v-for="product in suggestedProducts"
            :key="product.id"
            type="button"
            class="cart-suggestion-card"
            @click="addSuggested(product)"
          >
            <img
              :src="productImage(product)"
              :alt="productName(product)"
              class="cart-suggestion-card__image"
              @error="useFallbackImage"
            >
            <span class="cart-suggestion-card__name">{{ productName(product) }}</span>
            <span class="cart-suggestion-card__price">{{ formatCurrency(product.price) }}</span>
          </button>
        </div>
      </section>
    </main>

    <!-- Empty State -->
    <div v-else class="cart-screen__empty">
      <div class="cart-screen__empty-icon">
        <KioskIcon name="shopping_cart" size="xl" tone="steel" :filled="true" />
      </div>
      <h2>{{ t('cart.empty') }}</h2>
      <p>{{ t('cart.emptyMessage') }}</p>
      <KioskButton variant="primary" size="xlarge" icon="restaurant_menu" @click="goToMenu">
        {{ t('cart.browseMenu') }}
      </KioskButton>
    </div>

    <!-- Order Summary (Fixed Bottom 15%) -->
    <footer v-if="!cartStore.isCartEmpty" class="cart-screen__summary">
      <div class="cart-screen__summary-row">
        <span>{{ t('cart.subtotal') }}</span>
        <strong>{{ formatCurrency(cartStore.subtotal) }}</strong>
      </div>
      
      <div v-for="discount in cartStore.discounts" :key="discount.label" class="cart-screen__summary-row is-discount">
        <span>{{ discount.label }}</span>
        <strong>-{{ formatCurrency(discount.amount) }}</strong>
      </div>
      
      <div class="cart-screen__summary-row">
        <span>{{ t('cart.tax') }}</span>
        <strong>{{ formatCurrency(cartStore.tax) }}</strong>
      </div>
      
      <div class="cart-screen__summary-row is-total">
        <span>{{ t('cart.total') }}</span>
        <strong>{{ formatCurrency(cartStore.totalWithTax) }}</strong>
      </div>

      <div class="cart-screen__actions">
        <KioskButton variant="secondary" size="large" icon="add_circle" @click="goToMenu">
          {{ t('cart.addMore') }}
        </KioskButton>
        <KioskButton variant="primary" size="xlarge" icon="shopping_cart_checkout" @click="goToCheckout">
          {{ t('cart.checkout') }}
        </KioskButton>
      </div>
    </footer>

    <!-- Clear Cart Confirmation Modal -->
    <ClientOnly>
      <Transition name="modal-fade">
        <div
          v-if="showClearConfirm"
          class="cart-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-cart-title"
        >
          <div class="cart-modal">
            <KioskIcon name="warning" size="xl" tone="danger" :filled="true" />
            <h2 id="clear-cart-title" class="cart-modal__title">{{ t('cart.clearConfirm') }}</h2>
            <p>{{ t('cart.clearMessage') }}</p>
            <div class="cart-modal__actions">
              <KioskButton variant="secondary" size="large" @click="showClearConfirm = false">
                {{ t('common.cancel') }}
              </KioskButton>
              <KioskButton variant="danger" size="large" icon="delete" @click="clearCart">
                {{ t('cart.clear') }}
              </KioskButton>
            </div>
          </div>
        </div>
      </Transition>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { CartItem, Product } from 'shared/types/index'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useProductStore } from '~/stores/product.store'
import { useKioskToast } from '~/composables/useKioskToast'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRouter } from '#imports'

const router = useRouter()
const { t, locale } = useI18n()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const productStore = useProductStore()
const toast = useKioskToast()

const removingIndex = ref<number | null>(null)
const showClearConfirm = ref(false)
const PRODUCT_IMAGE_FALLBACK = '/images/placeholder-product.svg'

// Simple suggestion logic based on cart contents
const suggestedProducts = computed(() => {
  const suggestions: Product[] = []
  const cartCategories = new Set(cartStore.items.map(item => {
    const product = productStore.products.find(p => p.id === item.productId)
    return product?.category
  }))

  // If no beverages in cart, suggest one
  if (!cartCategories.has('beverages')) {
    const beverages = productStore.products.filter(p => p.category === 'beverages' && p.stock > 0)
    if (beverages.length) suggestions.push(beverages[0])
  }

  // If no desserts in cart, suggest one
  if (!cartCategories.has('desserts')) {
    const desserts = productStore.products.filter(p => p.category === 'desserts' && p.stock > 0)
    if (desserts.length) suggestions.push(desserts[0])
  }

  // If no snacks in cart, suggest one
  if (!cartCategories.has('snacks')) {
    const snacks = productStore.products.filter(p => p.category === 'snacks' && p.stock > 0)
    if (snacks.length) suggestions.push(snacks[0])
  }

  return suggestions.slice(0, 4)
})

function itemName(item: CartItem) {
  return item.name[locale.value] || item.name.en
}

function productName(product: Product) {
  return product.name[locale.value] || product.name.en
}

function itemImage(item: CartItem) {
  return item.image || PRODUCT_IMAGE_FALLBACK
}

function productImage(product: Product) {
  return product.image || PRODUCT_IMAGE_FALLBACK
}

function useFallbackImage(event: Event) {
  const image = event.currentTarget as HTMLImageElement | null
  if (!image || image.dataset.fallbackApplied === 'true') return
  image.dataset.fallbackApplied = 'true'
  image.src = PRODUCT_IMAGE_FALLBACK
}

function updateQuantity(item: CartItem, qty: number) {
  if (qty <= 0) {
    removeItem(cartStore.items.indexOf(item))
    return
  }
  cartStore.updateLineQuantity(cartStore.getLineId(item), qty)
}

function removeItem(index: number) {
  removingIndex.value = index
  
  // Animate removal
  setTimeout(() => {
    const item = cartStore.items[index]
    if (item) {
      cartStore.removeLine(cartStore.getLineId(item))
      toast.showInfo(t('cart.itemRemoved'))
    }
    removingIndex.value = null
  }, 300)
}

function editItem(item: CartItem) {
  router.push(`/product/${item.productId}`)
}

function addSuggested(product: Product) {
  cartStore.addItem(product, 'regular')
  toast.showSuccess(t('menu.addedToast', { name: productName(product) }))
}

function confirmClearCart() {
  showClearConfirm.value = true
}

function clearCart() {
  cartStore.clearCart()
  showClearConfirm.value = false
  toast.showInfo(t('cart.cleared'))
}

function goToMenu() {
  router.push('/menu')
}

function goToCheckout() {
  router.push('/checkout')
}
</script>

<style scoped>
.cart-screen {
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: #fbf7f0;
  position: relative;
}

.cart-screen__header-wrapper {
  flex-shrink: 0;
  z-index: 20;
}

.cart-screen__header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.cart-screen__item-count {
  font-size: 0.92rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.cart-screen__clear {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 56px;
  padding: 12px 20px;
  border: 1px solid rgba(213, 0, 0, 0.2);
  border-radius: 999px;
  background: rgba(213, 0, 0, 0.06);
  color: var(--kiosk-danger);
  font-weight: 800;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-spring);
}

.cart-screen__clear:hover {
  background: rgba(213, 0, 0, 0.1);
}

/* Main Content */
.cart-screen__main {
  flex: 1;
  overflow-y: auto;
  padding:
    20px
    calc(var(--kiosk-safe-right) + 420px)
    calc(var(--kiosk-safe-bottom) + 48px)
    calc(var(--kiosk-safe-left) + 28px);
}

/* Cart Items */
.cart-screen__items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cart-item {
  position: relative;
  border-radius: 16px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  transition: transform 0.3s var(--ease-spring), opacity 0.3s var(--ease-spring);
}

.cart-item.is-removing {
  transform: translateX(-100%);
  opacity: 0;
}

.cart-item__actions {
  display: flex;
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 200px;
}

.cart-item__action {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: none;
  font-weight: 800;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
}

.cart-item__action--edit {
  background: var(--kiosk-gold);
  color: var(--kiosk-slate);
}

.cart-item__action--remove {
  background: var(--kiosk-danger);
  color: #ffffff;
}

.cart-item__content {
  position: relative;
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 16px;
  padding: 16px;
  background: #ffffff;
  z-index: 1;
}

.cart-item__thumb {
  width: 100px;
  height: 100px;
  border-radius: 12px;
  object-fit: cover;
}

.cart-item__details {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cart-item__name {
  font-size: 1.1rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.cart-item__customizations {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  line-height: 1.3;
}

.cart-item__portion {
  font-size: 0.82rem;
  font-weight: 800;
  color: var(--kiosk-ember-strong);
  text-transform: uppercase;
}

.cart-item__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 8px;
}

.cart-item__quantity {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cart-item__qty-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 12px;
  background: #ffffff;
  color: var(--kiosk-slate);
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
}

.cart-item__qty-btn:hover {
  border-color: var(--kiosk-ember);
  background: rgba(255, 140, 66, 0.08);
}

.cart-item__qty-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.cart-item__price {
  font-family: var(--kiosk-display-font);
  font-size: 1.4rem;
  font-weight: 900;
  color: var(--kiosk-ember-strong);
}

/* Suggestions */
.cart-screen__suggestions {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid rgba(92, 109, 112, 0.14);
}

.cart-screen__section-title {
  margin: 0 0 16px;
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  font-weight: 900;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.cart-screen__suggestion-track {
  display: flex;
  gap: 14px;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding-bottom: 8px;
}

.cart-screen__suggestion-track::-webkit-scrollbar {
  display: none;
}

.cart-suggestion-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 160px;
  padding: 14px;
  border: 2px solid rgba(92, 109, 112, 0.14);
  border-radius: 16px;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.2s var(--ease-spring);
}

.cart-suggestion-card:hover {
  border-color: var(--kiosk-ember);
  box-shadow: 0 4px 12px rgba(255, 140, 66, 0.15);
}

.cart-suggestion-card__image {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 12px;
  object-fit: cover;
}

.cart-suggestion-card__name {
  font-size: 0.9rem;
  font-weight: 800;
  color: var(--kiosk-text);
  text-align: center;
}

.cart-suggestion-card__price {
  font-family: var(--kiosk-display-font);
  font-size: 1.1rem;
  font-weight: 900;
  color: var(--kiosk-ember-strong);
}

/* Empty State */
.cart-screen__empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 32px;
  text-align: center;
}

.cart-screen__empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 120px;
  height: 120px;
  border-radius: 999px;
  background: rgba(92, 109, 112, 0.1);
}

.cart-screen__empty h2 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  font-weight: 900;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.cart-screen__empty p {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

/* Summary Footer */
.cart-screen__summary {
  position: fixed;
  top: 165px;
  right: calc(var(--kiosk-safe-right) + 28px);
  bottom: calc(var(--kiosk-safe-bottom) + 28px);
  left: auto;
  z-index: 30;
  display: flex;
  width: min(360px, calc(100vw - 56px));
  flex-direction: column;
  padding:
    20px
    22px
    22px
    22px;
  overflow-y: auto;
  border: 1px solid rgba(92, 109, 112, 0.18);
  border-radius: 18px;
  background: rgba(255, 253, 248, 0.98);
  box-shadow: 0 18px 42px rgba(72, 74, 71, 0.12);
}

.cart-screen__summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 0.98rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.cart-screen__summary-row.is-discount {
  color: var(--kiosk-success);
}

.cart-screen__summary-row.is-total {
  padding-top: 12px;
  margin-top: 8px;
  border-top: 2px dashed rgba(92, 109, 112, 0.2);
  font-size: 1.2rem;
  color: var(--kiosk-text);
}

.cart-screen__summary-row.is-total strong {
  font-family: var(--kiosk-display-font);
  font-size: 2.2rem;
  font-weight: 900;
  color: var(--kiosk-ember-strong);
}

.cart-screen__actions {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
  padding-top: 16px;
}

/* Modal */
.cart-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
}

.cart-modal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  width: min(480px, 90vw);
  padding: 40px 32px;
  border-radius: 24px;
  background: #ffffff;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.3);
  text-align: center;
}

.cart-modal__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.6rem;
  font-weight: 900;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.cart-modal p {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.cart-modal__actions {
  display: flex;
  gap: 12px;
  width: 100%;
  margin-top: 8px;
}

/* Transitions */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity var(--duration-normal) var(--ease-out-expo);
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

/* Responsive */
</style>

<style>
html.layout-stack .cart-screen__main,
html.viewport-phone .cart-screen__main {
  padding:
    20px
    calc(var(--kiosk-safe-right) + 14px)
    calc(var(--kiosk-safe-bottom) + 264px)
    calc(var(--kiosk-safe-left) + 14px);
  scroll-padding-bottom: calc(var(--kiosk-safe-bottom) + 264px);
}

html.layout-stack .cart-screen__summary,
html.viewport-phone .cart-screen__summary {
  top: auto;
  right: 0;
  bottom: 0;
  left: 0;
  width: auto;
  max-height: min(48dvh, 278px);
  padding:
    14px
    calc(var(--kiosk-safe-right) + 14px)
    calc(var(--kiosk-safe-bottom) + 14px)
    calc(var(--kiosk-safe-left) + 14px);
  border-right: none;
  border-bottom: none;
  border-left: none;
  border-radius: 18px 18px 0 0;
  box-shadow: 0 -18px 42px rgba(72, 74, 71, 0.12);
}

html.layout-stack .cart-item__content {
  grid-template-columns: 80px 1fr;
}

html.layout-stack .cart-item__thumb {
  width: 80px;
  height: 80px;
}

html.layout-stack .cart-screen__actions,
html.viewport-phone .cart-screen__actions {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 10px;
  margin-top: 10px;
  padding-top: 10px;
}

html.layout-stack .cart-screen__summary-row,
html.viewport-phone .cart-screen__summary-row {
  padding: 5px 0;
  font-size: 0.92rem;
}

html.layout-stack .cart-screen__summary-row.is-total,
html.viewport-phone .cart-screen__summary-row.is-total {
  margin-top: 4px;
  padding-top: 8px;
  font-size: 1rem;
}

html.layout-stack .cart-screen__summary-row.is-total strong,
html.viewport-phone .cart-screen__summary-row.is-total strong {
  font-size: 1.9rem;
}

html.layout-stack .cart-screen__suggestions,
html.viewport-phone .cart-screen__suggestions {
  margin-top: 18px;
  padding-top: 18px;
}

html.layout-stack .cart-screen__suggestion-track,
html.viewport-phone .cart-screen__suggestion-track {
  gap: 10px;
  padding-bottom: 6px;
}

html.layout-stack .cart-suggestion-card,
html.viewport-phone .cart-suggestion-card {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  justify-items: start;
  min-width: min(76vw, 260px);
  min-height: 96px;
  padding: 10px;
  gap: 10px;
  text-align: left;
}

html.layout-stack .cart-suggestion-card__image,
html.viewport-phone .cart-suggestion-card__image {
  width: 72px;
  height: 72px;
  aspect-ratio: auto;
}

html.layout-stack .cart-suggestion-card__name,
html.viewport-phone .cart-suggestion-card__name {
  display: -webkit-box;
  overflow: hidden;
  text-align: left;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

html.layout-stack .cart-screen__actions .kiosk-btn-wrapper,
html.viewport-phone .cart-screen__actions .kiosk-btn-wrapper {
  min-width: 0;
}

html.layout-stack .cart-screen__actions .el-button,
html.viewport-phone .cart-screen__actions .el-button {
  min-height: 56px;
  min-width: 0;
  padding: 12px 10px;
  font-size: 0.9rem;
  border-radius: 18px;
}

html.layout-stack .cart-screen__actions .el-button__text,
html.viewport-phone .cart-screen__actions .el-button__text {
  gap: 6px;
  white-space: normal;
  line-height: 1.1;
}

html.layout-stack .cart-screen__actions .kiosk-btn__label,
html.viewport-phone .cart-screen__actions .kiosk-btn__label {
  min-width: 0;
}

html.layout-stack .cart-screen__actions .kiosk-icon,
html.viewport-phone .cart-screen__actions .kiosk-icon {
  flex-shrink: 0;
}
</style>
