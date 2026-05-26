<template>
  <div class="account-page" @click="kioskStore.heartbeat()">
    <header class="account-hero no-print">
      <KioskButton variant="secondary" size="large" icon="arrow_back" @click="router.push('/menu')">
        {{ t('common.back') }}
      </KioskButton>

      <div class="account-hero__copy">
        <span class="kiosk-chip kiosk-chip--primary">{{ t('nav.account') }}</span>
        <h1 class="account-hero__title">{{ t('account.title') }}</h1>
        <p class="account-hero__text">{{ accountHeaderHint }}</p>
      </div>

      <KioskButton variant="primary" size="large" icon="restaurant_menu" @click="router.push('/menu')">
        {{ t('nav.menu') }}
      </KioskButton>
    </header>

    <div v-if="loading" class="account-loading kiosk-surface">
      <el-skeleton :rows="6" animated />
    </div>

    <template v-else-if="userStore.profile">
      <div class="account-layout kiosk-split-layout kiosk-split-layout--side-first">
        <section class="account-side kiosk-split-side">
          <article ref="balanceCardRef" class="balance-card" :class="`balance-card--${userStore.balanceStatus}`">
            <div class="balance-card__header">
              <el-avatar :size="76" :src="userStore.profile.photo" />
              <div>
                <h2>{{ userStore.profile.name }}</h2>
                <p>{{ userStore.profile.grade }}</p>
              </div>
            </div>

            <div class="balance-card__body">
              <div class="balance-card__meta">
                <KioskIcon :name="balancePresentation.icon" size="md" :tone="balancePresentation.tone as any" :filled="Boolean(balancePresentation.filled)" />
                <span>{{ t('account.balance') }}</span>
              </div>
              <strong ref="balanceAmountRef">{{ formatCurrency(animatedBalance) }}</strong>
            </div>

            <div v-if="userStore.balanceStatus !== 'healthy'" class="balance-card__status">
              <span class="kiosk-chip" :class="userStore.balanceStatus === 'critical' ? 'kiosk-chip--danger' : 'kiosk-chip--warning'">
                {{ userStore.balanceStatus === 'critical' ? t('account.criticalBalance') : t('account.lowBalance') }}
              </span>
            </div>
          </article>

          <article class="account-panel">
            <div class="account-panel__header">
              <KioskIcon name="tune" size="md" tone="steel" :filled="true" />
              <div>
                <h3>{{ t('account.settings') }}</h3>
                <p>{{ t('accessibility.title') }}</p>
              </div>
            </div>

            <div class="settings-list">
              <div class="setting-row">
                <span class="setting-label">{{ t('accessibility.highContrast') }}</span>
                <el-switch :model-value="uiStore.isHighContrast" size="large" @change="uiStore.toggleHighContrast" />
              </div>
              <div class="setting-row">
                <span class="setting-label">{{ t('accessibility.largeText') }}</span>
                <el-switch :model-value="uiStore.isLargeText" size="large" @change="uiStore.toggleLargeText" />
              </div>
              <div class="setting-row setting-row--stack">
                <span class="setting-label">{{ t('account.language') }}</span>
                <el-select :model-value="uiStore.activeLanguage" size="large" @change="onLanguageChange">
                  <el-option
                    v-for="lang in SUPPORTED_LANGUAGES"
                    :key="lang.code"
                    :label="lang.nativeName"
                    :value="lang.code"
                  />
                </el-select>
              </div>
              <div class="setting-row setting-row--stack">
                <span class="setting-label">{{ t('account.updatePin') }}</span>
                <KioskButton variant="secondary" size="large" icon="pin" @click="showPinDialog = true">
                  {{ t('account.updatePin') }}
                </KioskButton>
              </div>
            </div>
          </article>
        </section>

        <section class="account-main kiosk-split-main">
          <article class="account-panel">
            <div class="account-panel__header">
              <KioskIcon name="receipt_long" size="md" tone="accent" :filled="true" />
              <div>
                <h3>{{ t('account.history') }}</h3>
                <p>{{ t('account.balance') }}</p>
              </div>
            </div>

            <div v-if="userStore.transactions.length > 0" class="transactions-list">
              <TransactionItem
                v-for="tx in recentTransactions"
                :key="tx.id"
                :transaction="tx"
              />
            </div>
            <div v-else class="account-panel__empty">
              <KioskIcon name="receipt_long" size="lg" tone="steel" :filled="true" />
              <p>{{ t('account.noHistory') }}</p>
            </div>
          </article>

          <article class="account-panel">
            <div class="account-panel__header">
              <KioskIcon name="favorite" size="md" tone="danger" :filled="true" />
              <div>
                <h3>{{ t('account.favorites') }}</h3>
                <p>{{ t('menu.addToCart') }}</p>
              </div>
            </div>

            <div v-if="favoriteProducts.length > 0" class="favorites-grid">
              <button
                v-for="product in favoriteProducts"
                :key="product.id"
                type="button"
                class="favorite-card"
                @click="addToCartAndGo(product)"
              >
                <NuxtImg
                  :src="product.image"
                  :alt="product.name[locale] || product.name.en"
                  width="80"
                  height="80"
                  fit="cover"
                  class="favorite-card__image"
                />
                <span class="favorite-card__name">{{ product.name[locale] || product.name.en }}</span>
                <strong class="favorite-card__price">{{ formatCurrency(product.price) }}</strong>
              </button>
            </div>
            <div v-else class="account-panel__empty">
              <KioskIcon name="favorite" size="lg" tone="steel" :filled="true" />
              <p>{{ t('account.noFavorites') }}</p>
            </div>
          </article>
        </section>
      </div>
    </template>

    <el-dialog
      v-model="showPinDialog"
      class="account-pin-dialog"
      :title="t('account.updatePin')"
      width="min(92vw, 440px)"
      top="10vh"
    >
      <div class="pin-dialog-content">
        <KioskInput
          v-model="currentPin"
          prefix-icon="lock"
          :placeholder="t('auth.pin.enterPin', { length: 6 })"
          type="password"
          maxlength="6"
        />
        <KioskInput
          v-model="newPin"
          prefix-icon="lock"
          :placeholder="t('account.updatePin')"
          type="password"
          maxlength="6"
        />
        <KioskInput
          v-model="confirmPin"
          prefix-icon="lock"
          :placeholder="t('common.confirm')"
          type="password"
          maxlength="6"
        />
        <p v-if="pinError" class="pin-error">{{ pinError }}</p>
      </div>
      <template #footer>
        <div class="pin-dialog-actions">
          <KioskButton variant="secondary" size="large" icon="close" @click="showPinDialog = false">
            {{ t('common.cancel') }}
          </KioskButton>
          <KioskButton variant="primary" size="large" icon="save" :disabled="!canUpdatePin" @click="updatePin">
            {{ t('common.save') }}
          </KioskButton>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { BALANCE_PRESENTATION } from '~/constants/kioskPresentation'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useProductStore } from '~/stores/product.store'
import { useUiStore } from '~/stores/ui.store'
import { useUserStore } from '~/stores/user.store'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import type { Product } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { useCookie, useI18n, useNuxtApp, useRouter, definePageMeta } from '#imports'

definePageMeta({
  middleware: 'auth',
})

const router = useRouter()
const authStore = useAuthStore()
const userStore = useUserStore()
const cartStore = useCartStore()
const productStore = useProductStore()
const uiStore = useUiStore()
const kioskStore = useKioskStore()
const { $i18n } = useNuxtApp()
const { t, locale } = useI18n()
const languageCookie = useCookie<string>('kiosk-lang')
const i18n = $i18n as {
  locale: { value: string }
  setLocale?: (locale: string) => Promise<void> | void
}

const loading = ref(true)
const animatedBalance = ref(0)
const balanceAmountRef = ref<HTMLElement | null>(null)
const balanceCardRef = ref<HTMLElement | null>(null)

const showPinDialog = ref(false)
const currentPin = ref('')
const newPin = ref('')
const confirmPin = ref('')
const pinError = ref('')

const recentTransactions = computed(() => userStore.transactions.slice(0, 10))
const favoriteProducts = computed(() => {
  if (productStore.products.length === 0 || userStore.favorites.length === 0) return []
  return productStore.products.filter((product) => userStore.favorites.includes(product.id))
})
const canUpdatePin = computed(() => currentPin.value.length >= 4 && newPin.value.length >= 4 && newPin.value === confirmPin.value)
const accountHeaderHint = computed(() => userStore.profile?.grade || t('account.history'))
const balancePresentation = computed(() => BALANCE_PRESENTATION[userStore.balanceStatus])

async function onLanguageChange(code: string) {
  if (i18n.setLocale) {
    await i18n.setLocale(code)
  } else {
    i18n.locale.value = code
  }
  uiStore.setLanguage(code)
  languageCookie.value = code
}

function addToCartAndGo(product: Product) {
  cartStore.addItem(product, 'regular')
  router.push('/menu')
}

async function updatePin() {
  pinError.value = ''
  if (newPin.value.length < 4 || newPin.value.length > 6) {
    pinError.value = t('validation.pinFormat')
    return
  }
  if (newPin.value !== confirmPin.value) {
    pinError.value = t('common.error')
    return
  }
  try {
    await userStore.updatePin(currentPin.value, newPin.value)
    showPinDialog.value = false
    currentPin.value = ''
    newPin.value = ''
    confirmPin.value = ''
  } catch {
    pinError.value = t('common.error')
  }
}

function animateBalance() {
  const target = userStore.balance
  const duration = 800
  const start = performance.now()

  function frame(now: number) {
    const elapsed = now - start
    const progress = Math.min(elapsed / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    animatedBalance.value = Math.round(target * eased)
    if (progress < 1) {
      requestAnimationFrame(frame)
    }
  }

  requestAnimationFrame(frame)
}

onMounted(async () => {
  const userId = authStore.currentUser?.id
  if (!userId) {
    router.push('/auth')
    return
  }

  try {
    await Promise.all([
      userStore.fetchProfile(userId),
      userStore.fetchBalance(userId),
      userStore.fetchHistory(userId, 10),
      productStore.fetchProducts(),
    ])
    animateBalance()
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.account-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
}

.account-hero,
.balance-card,
.account-panel,
.account-loading {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
}

.account-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 22px;
}

.account-hero__title {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2rem, 4vw, 3.4rem);
  line-height: 0.9;
  text-transform: uppercase;
}

.account-hero__text {
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  font-weight: 700;
}

.account-loading {
  padding: 24px;
}

.account-layout {
  --kiosk-side-width: 390px;
  flex: 1;
  align-items: start;
}

.account-side,
.account-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.balance-card {
  padding: 22px;
  background: linear-gradient(160deg, rgba(20, 110, 104, 0.96) 0%, rgba(16, 63, 60, 1) 100%);
  color: #fff9ef;
}

.balance-card--warning {
  background: linear-gradient(160deg, rgba(211, 138, 27, 0.96) 0%, rgba(155, 90, 10, 1) 100%);
}

.balance-card--critical {
  background: linear-gradient(160deg, rgba(216, 85, 64, 0.96) 0%, rgba(138, 38, 22, 1) 100%);
}

.balance-card__header {
  display: flex;
  align-items: center;
  gap: 14px;
}

.balance-card__header h2,
.balance-card__header p {
  margin: 0;
}

.balance-card__header h2 {
  font-size: 1.4rem;
  font-weight: 900;
}

.balance-card__header p {
  margin-top: 6px;
  font-size: 0.9rem;
  font-weight: 700;
  opacity: 0.86;
}

.balance-card__body {
  margin-top: 18px;
}

.balance-card__meta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 0.82rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.balance-card__body strong {
  display: block;
  margin-top: 10px;
  font-family: var(--kiosk-display-font);
  font-size: 3rem;
  line-height: 0.9;
}

.balance-card__status {
  margin-top: 16px;
}

.account-panel {
  padding: 20px;
}

.account-panel__header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.account-panel__header h3,
.account-panel__header p {
  margin: 0;
}

.account-panel__header h3 {
  font-family: var(--kiosk-display-font);
  font-size: 1.55rem;
  line-height: 0.94;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.account-panel__header p {
  margin-top: 8px;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 700;
}

.account-panel__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 24px 16px;
  text-align: center;
  color: var(--kiosk-text-muted);
}

.account-panel__empty p {
  margin: 0;
  font-weight: 700;
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 60px;
  padding: 0 0 12px;
  border-bottom: 1px dashed rgba(209, 197, 180, 0.9);
}

.setting-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.setting-row--stack {
  align-items: flex-start;
  flex-direction: column;
}

.setting-label {
  font-size: 0.9rem;
  font-weight: 800;
  color: var(--kiosk-text);
}

.setting-row :deep(.el-select) {
  width: min(100%, 240px);
}

.transactions-list {
  display: flex;
  flex-direction: column;
  margin-top: 16px;
}

.favorites-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.favorite-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-height: 190px;
  padding: 14px;
  border: 1px solid rgba(209, 197, 180, 0.82);
  border-radius: 22px;
  background: rgba(243, 235, 224, 0.76);
  color: var(--kiosk-text);
  text-align: center;
  cursor: pointer;
}

.favorite-card__image {
  width: 80px;
  height: 80px;
  border-radius: 18px;
  object-fit: cover;
}

.favorite-card__name {
  font-size: 0.86rem;
  font-weight: 800;
  line-height: 1.35;
}

.favorite-card__price {
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  line-height: 0.92;
  color: var(--kiosk-accent);
}

.pin-dialog-content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.pin-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.pin-error {
  margin: 0;
  color: var(--kiosk-danger);
  font-size: 0.86rem;
  font-weight: 800;
}

:global(html.layout-stack) .account-hero,
:global(html.layout-stack) .pin-dialog-actions,
:global(html.viewport-phone) .account-hero,
:global(html.viewport-phone) .pin-dialog-actions,
:global(html.viewport-compact) .account-hero,
:global(html.viewport-compact) .pin-dialog-actions {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.layout-stack) .favorites-grid,
:global(html.viewport-phone) .favorites-grid,
:global(html.viewport-compact) .favorites-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
</style>
