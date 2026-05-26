<template>
  <div class="kiosk-layout" :class="{ 'kiosk-layout--menu': isMenuRoute }">
    <header class="kiosk-header kiosk-shell no-print">
      <NuxtLink to="/" class="shell-brand" aria-label="Home">
        <img src="/logo-school.svg" alt="School Logo" class="shell-brand__logo" >
        <div class="shell-brand__copy">
          <span class="shell-brand__eyebrow">{{ t('receipt.cafeteria') }}</span>
          <strong class="shell-brand__title">{{ t('receipt.school') }}</strong>
        </div>
      </NuxtLink>

      <section class="shell-context" aria-live="polite">
        <div class="shell-context__copy">
            <el-tag>{{ pageContextLabel }}</el-tag>
          <h1 class="shell-context__title">{{ pageContextValue }}</h1>
          <p class="shell-context__hint">{{ pageContextHint }}</p>
        </div>

        <div class="shell-metrics">
          <div class="shell-metric shell-metric--teal">
            <KioskIcon name="shopping_cart" size="sm" tone="default" :filled="true" />
            <div>
              <span class="shell-metric__label">{{ t('cart.total') }}</span>
              <strong class="shell-metric__value">{{ cartSummary }}</strong>
            </div>
          </div>
          <div v-if="authStore.isAuthenticated" class="shell-metric shell-metric--cream">
            <KioskIcon name="account_balance_wallet" size="sm" tone="primary" :filled="true" />
            <div>
              <span class="shell-metric__label">{{ t('payment.balance') }}</span>
              <strong class="shell-metric__value">{{ formattedBalance }}</strong>
            </div>
          </div>
          <div
            v-if="showSessionTimer"
            class="shell-metric"
            :class="{
              'shell-metric--warning': kioskStore.shouldShowSessionWarning,
              'shell-metric--danger': kioskStore.isSessionExpired,
            }"
          >
            <KioskIcon
              :name="kioskStore.isSessionExpired ? 'warning' : 'timer'"
              size="sm"
              :tone="kioskStore.isSessionExpired ? 'danger' : kioskStore.shouldShowSessionWarning ? 'warning' : 'steel'"
              :filled="true"
            />
            <div>
              <span class="shell-metric__label">{{ t('session.title') }}</span>
              <strong class="shell-metric__value">{{ sessionCountdown }}</strong>
            </div>
          </div>
        </div>
      </section>

      <div class="shell-actions">
        <button
          class="shell-chip"
          :aria-label="uiStore.isAudioEnabled ? t('accessibility.mute') : t('accessibility.unmute')"
          @click="uiStore.toggleAudio"
        >
          <KioskIcon :name="uiStore.isAudioEnabled ? 'volume_up' : 'volume_off'" size="sm" :tone="uiStore.isAudioEnabled ? 'primary' : 'muted'" :filled="uiStore.isAudioEnabled" />
          <span>{{ uiStore.isAudioEnabled ? t('accessibility.mute') : t('accessibility.unmute') }}</span>
        </button>

        <button class="shell-chip shell-chip--help" :aria-label="t('help.title')" @click="openHelp">
          <KioskIcon name="support_agent" size="sm" tone="lime" :filled="true" />
          <span>{{ t('help.title') }}</span>
        </button>

        <ClientOnly>
          <el-dropdown trigger="click" @command="changeLanguage">
            <button class="shell-chip shell-chip--language" :aria-label="`Language: ${activeLanguage.nativeName}`">
              <FlagIcon :country-code="activeLanguage.flag" :size="22" />
              <span>{{ activeLanguage.nativeName }}</span>
              <KioskIcon name="expand_more" size="sm" tone="steel" />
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
            <button class="shell-chip shell-chip--language" :aria-label="`Language: ${activeLanguage.nativeName}`">
              <FlagIcon :country-code="activeLanguage.flag" :size="22" />
              <span>{{ activeLanguage.nativeName }}</span>
            </button>
          </template>
        </ClientOnly>

        <button
          v-if="authStore.isAuthenticated"
          class="shell-chip shell-chip--cart"
          data-cart-icon
          :aria-label="t('nav.cart')"
          @click="openCartContext"
        >
          <KioskIcon name="shopping_cart" size="sm" tone="default" :filled="true" />
          <span>{{ t('nav.cart') }}</span>
          <span v-if="!cartStore.isCartEmpty" class="shell-chip__count">{{ cartStore.itemCount }}</span>
        </button>
      </div>
    </header>

    <main class="kiosk-main" :class="{ 'kiosk-main--menu': isMenuRoute }">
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

function openHelp() {
  helpVisible.value = true
}

const activeLanguage = computed(() => {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === uiStore.activeLanguage) ?? SUPPORTED_LANGUAGES[0]
})

const activeOrderItemCount = computed(() => {
  if (!orderStore.currentOrder) return 0
  return orderStore.currentOrder.items.reduce((sum, item) => sum + item.quantity, 0)
})

const cartSummary = computed(() => {
  if ((route.path.startsWith('/checkout') || route.path.startsWith('/confirmation')) && orderStore.currentOrder) {
    return `${activeOrderItemCount.value.toString().padStart(2, '0')} � ${formatCurrency(orderStore.currentOrder.total)}`
  }
  return `${cartStore.itemCount.toString().padStart(2, '0')} � ${formatCurrency(cartStore.total)}`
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

const showSessionTimer = computed(() => authStore.isAuthenticated && kioskStore.sessionRemaining > 0)
const isMenuRoute = computed(() => route.path.startsWith('/menu'))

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
.kiosk-shell {
  gap: 18px;
  align-items: stretch;
  padding: 14px 22px;
}

.shell-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  text-decoration: none;
  color: inherit;
}

.shell-brand__logo {
  width: 62px;
  height: 62px;
  object-fit: contain;
  flex-shrink: 0;
}

.shell-brand__copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.shell-brand__eyebrow {
  color: var(--kiosk-primary-strong);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.shell-brand__title {
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: 1.24rem;
  line-height: 0.94;
  text-transform: uppercase;
}

.shell-context {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  min-width: 0;
}

.shell-context__copy {
  min-width: 0;
}

.shell-context__title {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(1.6rem, 2.2vw, 2.6rem);
  line-height: 0.92;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.shell-context__hint {
  margin: 6px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 700;
}

.shell-metrics {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.shell-metric {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  min-width: 150px;
  padding: 10px 14px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 20px;
  background: rgba(255, 251, 244, 0.96);
  box-shadow: var(--kiosk-shadow-soft);
}

.shell-metric--teal {
  background: color-mix(in srgb, var(--kiosk-panel) 10%, white);
}

.shell-metric--cream {
  background: rgba(255, 253, 248, 0.96);
}

.shell-metric--warning {
  background: rgba(211, 138, 27, 0.14);
}

.shell-metric--danger {
  background: rgba(216, 85, 64, 0.14);
}

.shell-metric__label,
.shell-metric__value {
  display: block;
}

.shell-metric__label {
  color: var(--kiosk-text-subtle);
  font-size: 0.68rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.shell-metric__value {
  margin-top: 3px;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  line-height: 0.94;
}

.shell-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
}

.shell-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 14px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 999px;
  background: rgba(255, 251, 244, 0.96);
  color: var(--kiosk-text);
  font-size: 0.84rem;
  font-weight: 800;
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}

.shell-chip:hover {
  transform: translateY(-1px);
  border-color: rgba(20, 110, 104, 0.28);
}

.shell-chip--help {
  background: rgba(183, 255, 69, 0.18);
}

.shell-chip__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 26px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--kiosk-panel);
  color: #fff9ef;
  font-family: var(--kiosk-display-font);
  font-size: 0.9rem;
  line-height: 1;
}

.language-dropdown-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.kiosk-layout--menu::before {
  background: none;
}

.kiosk-main--menu {
  padding: 0;
  background:
    radial-gradient(circle at top right, rgba(20, 110, 104, 0.08), transparent 26%),
    var(--kiosk-page-bg);
}

:global(html.layout-stack) .kiosk-shell,
:global(html.viewport-tablet-portrait) .kiosk-shell {
  flex-direction: column;
}

:global(html.layout-stack) .shell-context,
:global(html.viewport-phone) .shell-context,
:global(html.viewport-compact) .shell-context {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .shell-metrics,
:global(html.viewport-phone) .shell-metrics,
:global(html.viewport-compact) .shell-metrics {
  justify-content: flex-start;
}

:global(html.layout-stack) .shell-actions,
:global(html.viewport-phone) .shell-actions,
:global(html.viewport-compact) .shell-actions {
  justify-content: flex-start;
}

:global(html.viewport-phone) .shell-brand__copy,
:global(html.viewport-compact) .shell-brand__copy {
  display: none;
}

:global(html.viewport-compact) .shell-chip span:not(.shell-chip__count) {
  display: none;
}
</style>
