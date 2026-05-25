<template>
  <div class="account-page" @click="kioskStore.heartbeat()">
    <header class="account-header kiosk-surface no-print">
      <button class="account-back" @click="router.push('/menu')">
        <el-icon :size="24"><ArrowLeft /></el-icon>
        <span>{{ t('common.back') }}</span>
      </button>
      <div class="account-header-copy">
        <h1 class="account-heading">{{ t('account.title') }}</h1>
        <p class="account-subtitle">{{ accountHeaderHint }}</p>
      </div>
      <NuxtLink to="/menu" class="account-menu-link">
        <el-button size="large" round>{{ t('nav.menu') }}</el-button>
      </NuxtLink>
    </header>

    <div class="account-loading kiosk-surface" v-if="loading">
      <el-skeleton :rows="6" animated />
    </div>

    <template v-else-if="userStore.profile">
      <div class="account-content kiosk-split-layout kiosk-split-layout--side-first">
        <section class="account-primary-lane kiosk-split-side">
          <div class="balance-card kiosk-surface kiosk-surface--strong" :class="`balance--${userStore.balanceStatus}`" ref="balanceCardRef">
            <div class="balance-header">
              <el-avatar :size="64" :src="userStore.profile.photo" />
              <div class="balance-user-info">
                <h2 class="balance-user-name">{{ userStore.profile.name }}</h2>
                <p class="balance-user-grade">{{ userStore.profile.grade }}</p>
              </div>
            </div>
            <div class="balance-body">
              <span class="balance-label">{{ t('account.balance') }}</span>
              <span class="balance-amount" ref="balanceAmountRef">{{ formatCurrency(animatedBalance) }}</span>
              <div class="balance-indicator" v-if="userStore.balanceStatus !== 'healthy'">
                <el-tag :type="userStore.balanceStatus === 'critical' ? 'danger' : 'warning'" size="large" effect="dark">
                  {{ userStore.balanceStatus === 'critical' ? t('account.criticalBalance') : t('account.lowBalance') }}
                </el-tag>
              </div>
            </div>
          </div>

          <section class="account-section-card kiosk-surface">
            <h3 class="section-title">{{ t('account.settings') }}</h3>
            <div class="settings-list">
              <div class="setting-row">
                <span class="setting-label">{{ t('accessibility.highContrast') }}</span>
                <el-switch :model-value="uiStore.isHighContrast" @change="uiStore.toggleHighContrast" size="large" />
              </div>
              <div class="setting-row">
                <span class="setting-label">{{ t('accessibility.largeText') }}</span>
                <el-switch :model-value="uiStore.isLargeText" @change="uiStore.toggleLargeText" size="large" />
              </div>
              <div class="setting-row">
                <span class="setting-label">{{ t('account.language') }}</span>
                <el-select :model-value="uiStore.activeLanguage" @change="onLanguageChange" size="large">
                  <el-option
                    v-for="lang in SUPPORTED_LANGUAGES"
                    :key="lang.code"
                    :label="lang.nativeName"
                    :value="lang.code"
                  />
                </el-select>
              </div>
              <div class="setting-row">
                <span class="setting-label">{{ t('account.updatePin') }}</span>
                <el-button size="large" @click="showPinDialog = true">
                  {{ t('account.updatePin') }}
                </el-button>
              </div>
            </div>
          </section>
        </section>

        <section class="account-secondary-lane kiosk-split-main">
          <section class="account-section-card kiosk-surface">
            <h3 class="section-title">{{ t('account.history') }}</h3>
            <div class="transactions-list" v-if="userStore.transactions.length > 0">
              <TransactionItem
                v-for="tx in recentTransactions"
                :key="tx.id"
                :transaction="tx"
              />
            </div>
            <div v-else class="section-empty">
              <p>{{ t('account.noHistory') }}</p>
            </div>
          </section>

          <section class="account-section-card kiosk-surface">
            <h3 class="section-title">{{ t('account.favorites') }}</h3>
            <div class="favorites-grid" v-if="favoriteProducts.length > 0">
              <button
                v-for="product in favoriteProducts"
                :key="product.id"
                type="button"
                class="favorite-chip"
                @click="addToCartAndGo(product)"
              >
                <NuxtImg
                  :src="product.image"
                  :alt="product.name[locale] || product.name.en"
                  width="56"
                  height="56"
                  fit="cover"
                  class="favorite-img"
                />
                <span class="favorite-name">{{ product.name[locale] || product.name.en }}</span>
                <span class="favorite-price">{{ formatCurrency(product.price) }}</span>
              </button>
            </div>
            <div v-else class="section-empty">
              <p>{{ t('account.noFavorites') }}</p>
            </div>
          </section>
        </section>
      </div>
    </template>

    <el-dialog
      v-model="showPinDialog"
      class="account-pin-dialog"
      :title="t('account.updatePin')"
      width="min(92vw, 420px)"
      top="12vh"
    >
      <div class="pin-dialog-content">
        <KioskInput
          v-model="currentPin"
          :placeholder="t('auth.pin.enterPin', { length: 6 })"
          type="password"
          maxlength="6"
        />
        <KioskInput
          v-model="newPin"
          placeholder="New PIN"
          type="password"
          maxlength="6"
        />
        <KioskInput
          v-model="confirmPin"
          placeholder="Confirm PIN"
          type="password"
          maxlength="6"
        />
        <p v-if="pinError" class="pin-error">{{ pinError }}</p>
      </div>
      <template #footer>
        <div class="pin-dialog-actions">
          <el-button size="large" @click="showPinDialog = false">{{ t('common.cancel') }}</el-button>
          <el-button type="primary" size="large" :disabled="!canUpdatePin" @click="updatePin">
            {{ t('common.save') }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ArrowLeft } from '@element-plus/icons-vue'
import { useAuthStore } from '~/stores/auth.store'
import { useUserStore } from '~/stores/user.store'
import { useCartStore } from '~/stores/cart.store'
import { useProductStore } from '~/stores/product.store'
import { useUiStore } from '~/stores/ui.store'
import { useKioskStore } from '~/stores/kiosk.store'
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
  return productStore.products.filter(p => userStore.favorites.includes(p.id))
})

const canUpdatePin = computed(() => {
  return currentPin.value.length >= 4 && newPin.value.length >= 4 && newPin.value === confirmPin.value
})

const accountHeaderHint = computed(() => {
  return userStore.profile?.grade || t('account.history')
})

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
    pinError.value = 'PIN must be 4-6 digits'
    return
  }
  if (newPin.value !== confirmPin.value) {
    pinError.value = 'PINs do not match'
    return
  }
  try {
    await userStore.updatePin(currentPin.value, newPin.value)
    showPinDialog.value = false
    currentPin.value = ''
    newPin.value = ''
    confirmPin.value = ''
  } catch {
    pinError.value = 'Failed to update PIN'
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
  } catch {
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.account-page {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.account-header {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  flex-shrink: 0;
  border-radius: var(--kiosk-radius-lg);
}

.account-header-copy {
  min-width: 0;
}

.account-subtitle {
  margin: 4px 0 0;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  overflow-wrap: anywhere;
}

.account-back {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  border: 1px solid var(--kiosk-border);
  background: #fff;
  color: var(--kiosk-text-muted);
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;
  padding: 8px 14px;
  border-radius: 14px;
}

.account-back:hover {
  background: var(--kiosk-surface-soft);
}

.account-heading {
  font-size: 1.25rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0;
}

.account-menu-link {
  text-decoration: none;
}

.account-menu-link :deep(.el-button) {
  min-width: 120px;
}

.account-loading {
  padding: 28px;
  border-radius: var(--kiosk-radius-lg);
}

.account-content {
  --kiosk-side-width: 380px;
  flex: 1;
  min-height: 0;
  align-items: start;
}

.account-primary-lane,
.account-secondary-lane {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.account-section-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
}

.section-title {
  font-size: 1.05rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0;
}

.section-empty {
  text-align: center;
  padding: 24px;
  background: var(--kiosk-surface-soft);
  border-radius: var(--kiosk-radius-md);
}

.section-empty p {
  color: var(--kiosk-text-muted);
  font-size: 0.95rem;
  margin: 0;
}

.balance-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background:
    linear-gradient(180deg, rgba(22, 119, 255, 0.08) 0%, rgba(255, 255, 255, 0.98) 100%);
}

.balance-card.balance--healthy {
  border-left: 6px solid var(--kiosk-success);
}

.balance-card.balance--warning {
  border-left: 6px solid var(--kiosk-warning);
}

.balance-card.balance--critical {
  border-left: 6px solid var(--kiosk-danger);
}

.balance-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.balance-user-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.balance-user-name {
  font-size: 1.3rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0;
  overflow-wrap: anywhere;
}

.balance-user-grade {
  font-size: 0.9rem;
  color: var(--kiosk-text-muted);
  margin: 0;
}

.balance-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding-top: 8px;
}

.balance-label {
  font-size: 0.85rem;
  color: var(--kiosk-text-muted);
  font-weight: 800;
  text-transform: uppercase;
}

.balance-amount {
  font-size: 2.5rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.balance-indicator {
  margin-top: 4px;
}

.transactions-list {
  display: flex;
  flex-direction: column;
  border-top: 1px solid rgba(216, 226, 238, 0.9);
}

.favorites-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
  gap: 12px;
}

.favorite-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px;
  border: 1px solid rgba(216, 226, 238, 0.94);
  background: var(--kiosk-surface-soft);
  color: var(--kiosk-text);
  border-radius: var(--kiosk-radius-md);
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  min-height: 156px;
  box-shadow: var(--kiosk-shadow-soft);
}

.favorite-chip:hover {
  border-color: rgba(22, 119, 255, 0.22);
}

.favorite-chip:active {
  transform: scale(0.97);
}

.favorite-img {
  border-radius: 12px;
  object-fit: cover;
}

.favorite-name {
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--kiosk-text);
  text-align: center;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.favorite-price {
  font-size: 0.85rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid rgba(216, 226, 238, 0.72);
}

.setting-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.setting-label {
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--kiosk-text);
}

.setting-row :deep(.el-select) {
  width: min(100%, 240px);
}

.pin-dialog-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pin-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.account-pin-dialog :deep(.el-dialog) {
  max-width: calc(100vw - 24px);
}

.account-pin-dialog :deep(.el-dialog__header) {
  padding-bottom: 12px;
}

.pin-error {
  color: var(--kiosk-danger);
  font-size: 0.85rem;
  margin: 0;
}

:global(html.layout-stack) .account-header {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .account-menu-link,
:global(html.layout-stack) .account-menu-link :deep(.el-button) {
  width: 100%;
}

:global(html.layout-stack) .setting-row {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.layout-stack) .setting-row :deep(.el-select),
:global(html.layout-stack) .setting-row :deep(.el-button) {
  width: 100%;
}

:global(html.viewport-phone) .account-header,
:global(html.viewport-compact) .account-header {
  padding: 16px;
}

:global(html.viewport-phone) .account-page,
:global(html.viewport-compact) .account-page {
  gap: 12px;
}

:global(html.viewport-phone) .account-section-card,
:global(html.viewport-phone) .balance-card,
:global(html.viewport-compact) .account-section-card,
:global(html.viewport-compact) .balance-card {
  padding: 18px;
}

:global(html.viewport-phone) .favorites-grid,
:global(html.viewport-compact) .favorites-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

:global(html.viewport-phone) .pin-dialog-actions,
:global(html.viewport-compact) .pin-dialog-actions {
  flex-direction: column-reverse;
}

:global(html.viewport-phone) .pin-dialog-actions :deep(.el-button),
:global(html.viewport-compact) .pin-dialog-actions :deep(.el-button) {
  width: 100%;
}
</style>
