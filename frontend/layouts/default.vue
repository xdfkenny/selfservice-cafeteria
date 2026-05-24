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
        <div class="header-status">
          <span class="kiosk-chip kiosk-chip--primary">{{ t('checkout.title') }}</span>
          <span class="header-summary">
            {{ cartSummary }}
          </span>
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
          @click="kioskStore.navigateTo('menu')"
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
import { useUiStore } from '~/stores/ui.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useCookie, useI18n, useNuxtApp, useRouter } from '#imports'

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const uiStore = useUiStore()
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

const cartSummary = computed(() => {
  if (cartStore.isCartEmpty) return t('cart.empty')
  return `${t('cart.itemCount', { count: cartStore.itemCount })} · ${formatCurrency(cartStore.total)}`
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
  display: inline-flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}
.header-summary {
  color: var(--kiosk-text-muted);
  font-size: 0.95rem;
  font-weight: 600;
  white-space: nowrap;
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
.language-dropdown-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 120px;
}
.cart-badge {
  position: absolute;
  top: 4px;
  right: 4px;
}

@media (max-width: 960px) {
  .kiosk-header {
    flex-wrap: wrap;
    min-height: auto;
  }

  .header-center {
    order: 3;
    width: 100%;
    justify-content: flex-start;
  }

  .header-actions {
    margin-left: auto;
  }

  .brand-copy {
    display: none;
  }
}
</style>
