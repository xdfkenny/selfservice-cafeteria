<template>
  <div class="kiosk-layout">
    <header class="kiosk-header no-print">
      <div class="header-left">
        <NuxtLink to="/" class="header-logo" aria-label="Home">
          <img src="/logo-school.svg" alt="School Logo" height="40" />
        </NuxtLink>
      </div>
      <div class="header-center">
        <h1 class="header-title">{{ t('receipt.cafeteria') }}</h1>
      </div>
      <div class="header-right">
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
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.header-logo {
  display: flex;
  align-items: center;
}
.header-center {
  display: flex;
  align-items: center;
}
.header-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #1a365d;
  margin: 0;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.header-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #4a5568;
  font-size: 1.4rem;
  cursor: pointer;
  transition: background 0.2s;
}
.header-btn:hover {
  background: #f7fafc;
}
.header-btn:active {
  transform: scale(0.92);
}
.header-language {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 56px;
  padding: 6px 10px;
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #4a5568;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
}
.header-language:hover,
.header-language:focus-visible {
  background: #f7fafc;
}
.header-language:focus-visible {
  outline: 3px solid #90cdf4;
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
</style>
