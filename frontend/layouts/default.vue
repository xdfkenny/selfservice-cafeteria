<template>
  <div class="kiosk-layout">
    <header class="kiosk-header no-print">
      <div class="header-brand">
        <NuxtLink to="/" class="header-logo" aria-label="Home">
          <img src="/logo-school.svg" alt="School Logo" height="40" />
          <div class="brand-copy">
            <span class="brand-school">{{ t('receipt.school') }}</span>
            <span class="brand-cafeteria">{{ t('receipt.cafeteria') }}</span>
          </div>
        </NuxtLink>
      </div>
      <div class="header-center">
        <div class="header-status" aria-live="polite">
          <div class="status-strip">
            <div class="status-block status-block--primary">
              <span class="status-label">{{ pageContextLabel }}</span>
              <span class="status-value">{{ pageContextValue }}</span>
            </div>
            <div class="status-block">
              <span class="status-label">{{ t('cart.total') }}</span>
              <span class="status-value status-value--mono">{{ cartSummary }}</span>
            </div>
            <div v-if="authStore.isAuthenticated" class="status-block">
              <span class="status-label">{{ t('payment.balance') }}</span>
              <span class="status-value status-value--mono">{{ formattedBalance }}</span>
            </div>
            <div
              v-if="showSessionTimer"
              class="status-block"
              :class="{
                'status-block--warning': kioskStore.shouldShowSessionWarning,
                'status-block--danger': kioskStore.isSessionExpired,
              }"
            >
              <span class="status-label">{{ t('session.title') }}</span>
              <span class="status-value status-value--mono">{{ sessionCountdown }}</span>
            </div>
          </div>
          <p class="header-summary">{{ pageContextHint }}</p>
        </div>
      </div>
      <div class="header-actions">
        <button
          class="header-btn"
          :aria-label="uiStore.isAudioEnabled ? t('accessibility.mute') : t('accessibility.unmute')"
          @click="uiStore.toggleAudio"
        >
          <el-icon>
            <Bell v-if="uiStore.isAudioEnabled" />
            <Mute v-else />
          </el-icon>
        </button>
        <button class="header-btn" @click="openHelp" aria-label="Help">
          <el-icon><QuestionFilled /></el-icon>
        </button>
        <ClientOnly>
          <el-dropdown trigger="click" @command="changeLanguage">
            <button class="header-language" :aria-label="`Language: ${activeLanguage.nativeName}`">
              <FlagIcon :country-code="activeLanguage.flag" :size="32" />
              <span>{{ activeLanguage.nativeName }}</span>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="lang in SUPPORTED_LANGUAGES"
                  :key="lang.code"
                  :command="lang.code"
                >
                  <span class="language-dropdown-item">
                    <FlagIcon :country-code="lang.flag" :size="20" />
                    <span>{{ lang.nativeName }}</span>
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <template #fallback>
            <button class="header-language" :aria-label="`Language: ${activeLanguage.nativeName}`">
              <FlagIcon :country-code="activeLanguage.flag" :size="32" />
              <span>{{ activeLanguage.nativeName }}</span>
            </button>
          </template>
        </ClientOnly>
        <button
          v-if="authStore.isAuthenticated"
          class="header-btn"
          data-cart-icon
          :aria-label="t('nav.cart')"
          @click="openCartContext"
        >
          <el-icon><ShoppingCart /></el-icon>
          <el-badge :value="cartStore.itemCount" :hidden="cartStore.isCartEmpty" class="cart-badge" />
        </button>
      </div>
    </header>
    <main class="kiosk-main">
      <slot />
    </main>
    <ClientOnly>
      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @return-home="returnHomeFromHelp"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bell, Mute, QuestionFilled, ShoppingCart } from '@element-plus/icons-vue'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useOrderStore } from '~/stores/order.store'
import { useUiStore } from '~/stores/ui.store'
import { useUserStore } from '~/stores/user.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useCookie, useI18n, useNuxtApp, useRoute, useRouter } from '#imports'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const orderStore = useOrderStore()
const uiStore = useUiStore()
const userStore = useUserStore()
const { t } = useI18n()
const { $i18n } = useNuxtApp()
const languageCookie = useCookie<string>('kiosk-lang')
const helpVisible = ref(false)
const i18n = $i18n as {
  locale: { value: string }
  setLocale?: (locale: string) => Promise<void> | void
}

function openHelp() { helpVisible.value = true }

const activeLanguage = computed(() => {
  return SUPPORTED_LANGUAGES.find(lang => lang.code === uiStore.activeLanguage) ?? SUPPORTED_LANGUAGES[0]
})

const activeOrderItemCount = computed(() => {
  if (!orderStore.currentOrder) return 0
  return orderStore.currentOrder.items.reduce((sum, item) => sum + item.quantity, 0)
})

const cartSummary = computed(() => {
  if ((route.path.startsWith('/checkout') || route.path.startsWith('/confirmation')) && orderStore.currentOrder) {
    return `${activeOrderItemCount.value.toString().padStart(2, '0')} · ${formatCurrency(orderStore.currentOrder.total)}`
  }
  return `${cartStore.itemCount.toString().padStart(2, '0')} · ${formatCurrency(cartStore.total)}`
})

const pageContext = computed(() => {
  if (route.path.startsWith('/checkout')) {
    return {
      label: t('checkout.steps.verify'),
      value: t('checkout.title'),
      hint: authStore.isAuthenticated ? t('checkout.verifyPin') : t('checkout.verifyFace'),
    }
  }

  if (route.path.startsWith('/confirmation')) {
    return {
      label: t('checkout.steps.done'),
      value: t('receipt.title'),
      hint: t('checkout.printReceipt'),
    }
  }

  if (route.path.startsWith('/account')) {
    return {
      label: t('account.title'),
      value: t('nav.account'),
      hint: t('account.history'),
    }
  }

  if (route.path.startsWith('/menu')) {
    return {
      label: t('nav.menu'),
      value: t('menu.title'),
      hint: cartStore.isCartEmpty ? t('menu.search.placeholder') : t('cart.checkout'),
    }
  }

  return {
    label: t('nav.home'),
    value: t('receipt.cafeteria'),
    hint: t('idle.tapToStart'),
  }
})

const pageContextLabel = computed(() => pageContext.value.label)
const pageContextValue = computed(() => pageContext.value.value)
const pageContextHint = computed(() => pageContext.value.hint)

const formattedBalance = computed(() => {
  const balance = userStore.profile?.balance ?? userStore.balance ?? authStore.currentUser?.balance ?? 0
  return formatCurrency(balance)
})

const showSessionTimer = computed(() => {
  return authStore.isAuthenticated && kioskStore.sessionRemaining > 0
})

const sessionCountdown = computed(() => {
  const totalSeconds = Math.max(0, kioskStore.sessionRemaining)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
})

async function changeLanguage(code: string) {
  if (i18n.setLocale) {
    await i18n.setLocale(code)
  } else {
    i18n.locale.value = code
  }
  uiStore.setLanguage(code)
  languageCookie.value = code
}

function returnHomeFromHelp() {
  helpVisible.value = false
  router.push('/')
}

function openCartContext() {
  if (!cartStore.isCartEmpty && route.path.startsWith('/menu')) {
    router.push('/checkout')
    return
  }

  router.push('/menu')
}
</script>

<style scoped>
.header-brand {
  display: flex;
  align-items: center;
}
.header-logo {
  display: flex;
  align-items: center;
  gap: 14px;
  text-decoration: none;
  color: inherit;
}

.header-logo img {
  width: 52px;
  height: 52px;
  object-fit: contain;
  flex-shrink: 0;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.brand-school {
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--kiosk-text);
  line-height: 1.1;
}
.brand-cafeteria {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--kiosk-text-muted);
  line-height: 1.1;
}
.header-center {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  min-width: 0;
}
.header-status {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(100%, 860px);
}
.header-summary {
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
  margin: 0;
  padding-inline: 4px;
}
.status-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px;
  width: 100%;
}
.status-block {
  display: flex;
  min-height: 60px;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  padding: 10px 14px;
  border: 1px solid rgba(216, 226, 238, 0.94);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: var(--kiosk-shadow-soft);
}
.status-block--primary {
  background: rgba(22, 119, 255, 0.08);
  border-color: rgba(22, 119, 255, 0.18);
}
.status-block--warning {
  background: rgba(250, 140, 22, 0.08);
  border-color: rgba(250, 140, 22, 0.24);
}
.status-block--danger {
  background: rgba(217, 54, 62, 0.08);
  border-color: rgba(217, 54, 62, 0.24);
}
.status-label {
  color: var(--kiosk-text-muted);
  font-size: 0.72rem;
  font-weight: 800;
  line-height: 1;
  text-transform: uppercase;
}
.status-value {
  color: var(--kiosk-text);
  font-size: 0.98rem;
  font-weight: 900;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.status-value--mono {
  font-variant-numeric: tabular-nums;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.header-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border: 1px solid var(--kiosk-border);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.9);
  color: var(--kiosk-text-muted);
  font-size: 1.4rem;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, transform 0.15s ease, border-color 0.2s ease;
  box-shadow: var(--kiosk-shadow-soft);
}
.header-btn:hover {
  background: #fff;
  border-color: rgba(22, 119, 255, 0.28);
  color: var(--kiosk-primary);
}
.header-btn:active {
  transform: scale(0.96);
}
.header-language {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  min-height: 52px;
  padding: 8px 12px;
  border: 1px solid var(--kiosk-border);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.9);
  color: var(--kiosk-text);
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: var(--kiosk-shadow-soft);
}
.header-language:hover,
.header-language:focus-visible {
  background: #fff;
  border-color: rgba(22, 119, 255, 0.28);
}
.header-language:focus-visible {
  outline: 3px solid rgba(22, 119, 255, 0.3);
  outline-offset: 2px;
}
.header-language span:last-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.language-dropdown-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.cart-badge {
  position: absolute;
  top: 4px;
  right: 4px;
}

:global(html.viewport-tablet-portrait) .kiosk-header {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: 14px;
}

:global(html.layout-stack) .header-status {
  width: 100%;
}

:global(html.viewport-tablet-portrait) .header-logo {
  align-items: flex-start;
}

:global(html.layout-stack) .header-center {
  align-items: flex-start;
  justify-content: flex-start;
}

:global(html.viewport-tablet-portrait) .header-actions {
  max-width: min(100%, 320px);
  min-width: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
}

:global(html.layout-stack) .header-language {
  justify-content: center;
}

:global(html.viewport-phone) .kiosk-header {
  flex-wrap: wrap;
  min-height: auto;
}

:global(html.viewport-phone) .header-center {
  order: 3;
  width: 100%;
}

:global(html.viewport-phone) .header-actions {
  width: 100%;
  margin-left: 0;
  flex-wrap: wrap;
  justify-content: flex-start;
}

:global(html.viewport-phone) .brand-copy {
  display: none;
}

:global(html.viewport-phone) .header-language {
  flex: 1 1 180px;
}

:global(html.viewport-compact) .status-strip {
  grid-template-columns: 1fr;
}
</style>
