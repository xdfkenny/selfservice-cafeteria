<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useI18n, useCookie  } from '#imports'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useUiStore } from '~/stores/ui.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useCartStore } from '~/stores/cart.store'

interface Props {
  title?: string
  subtitle?: string
  showCart?: boolean
  showLanguage?: boolean
  showBack?: boolean
  backRoute?: string
  logoAlt?: string
}

const props = withDefaults(defineProps<Props>(), {
  showCart: true,
  showLanguage: true,
  showBack: false,
  backRoute: '/menu',
  logoAlt: 'Logo',
})

const emit = defineEmits<{
  languageChange: [code: string]
}>()

const router = useRouter()
const i18n = useI18n() as ReturnType<typeof useI18n> & {
  setLocale?: (locale: string) => Promise<void> | void
}
const { t } = i18n
const uiStore = useUiStore()
const kioskStore = useKioskStore()
const cartStore = useCartStore()
const languageCookie = useCookie<string>('kiosk-lang')

const activeLanguage = computed(() => {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === uiStore.activeLanguage) ?? SUPPORTED_LANGUAGES[0]
})

async function changeLanguage(code: string) {
  if (i18n.setLocale) {
    await i18n.setLocale(code)
  }

  uiStore.setLanguage(code)
  languageCookie.value = code
  emit('languageChange', code)
  kioskStore.heartbeat()
}

function goBack() {
  router.push(props.backRoute)
  kioskStore.heartbeat()
}

function goToCart() {
  router.push('/cart')
  kioskStore.heartbeat()
}
</script>

<template>
  <header class="kiosk-header" :class="{ 'has-back': props.showBack }">
    <div class="kiosk-header__brand">
      <NuxtImg
        src="/LOGO.png"
        :alt="props.logoAlt"
        class="kiosk-header__logo"
      />
      <div v-if="props.title || props.subtitle" class="kiosk-header__text">
        <span v-if="props.subtitle" class="kiosk-header__eyebrow">{{ props.subtitle }}</span>
        <h1 v-if="props.title" class="kiosk-header__title">{{ props.title }}</h1>
      </div>
    </div>

    <div class="kiosk-header__actions">
      <button
        v-if="props.showBack"
        type="button"
        class="kiosk-header__back kiosk-touch-target"
        :aria-label="t('common.back')"
        @click="goBack"
      >
        <KioskIcon name="arrow_back" :size="20" tone="steel" />
      </button>

      <ClientOnly v-if="props.showLanguage">
        <el-dropdown trigger="click" @command="changeLanguage">
          <button
            type="button"
            class="kiosk-header__language kiosk-touch-target"
            :aria-label="t('account.language')"
          >
        <FlagIcon :country-code="activeLanguage.flag" :size="24" />
            <KioskIcon name="expand_more" size="sm" tone="steel" />
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="lang in SUPPORTED_LANGUAGES"
                :key="lang.code"
                :command="lang.code"
              >
                <span class="flex items-center gap-2">
                  <FlagIcon :country-code="lang.flag" :size="20" />
                  <span>{{ lang.nativeName }}</span>
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
          <template #fallback>
            <div class="w-12 h-12" />
          </template>
        </el-dropdown>
      </ClientOnly>

      <button
        v-if="props.showCart && !cartStore.isCartEmpty"
        type="button"
        class="kiosk-header__cart kiosk-touch-target"
        :aria-label="t('cart.title')"
        @click="goToCart"
      >
        <KioskIcon name="shopping_cart" :size="24" color="currentColor" :filled="true" />
        <span class="kiosk-header__cart-badge">{{ cartStore.itemCount }}</span>
      </button>
    </div>
  </header>
</template>

<style scoped>
.kiosk-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 96px;
  padding:
    calc(var(--kiosk-safe-top) + 16px)
    calc(var(--kiosk-safe-right) + 28px)
    14px
    calc(var(--kiosk-safe-left) + 28px);
  border-bottom: 1px solid rgba(92, 109, 112, 0.14);
  background: rgba(255, 253, 248, 0.94);
  box-shadow: 0 8px 24px rgba(72, 74, 71, 0.07);
  flex-shrink: 0;
  z-index: 20;
}

.kiosk-header.has-back {
  padding-left: calc(var(--kiosk-safe-left) + 14px);
}

.kiosk-header__brand {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 16px;
}

.kiosk-header__logo {
  width: auto;
  height: 68px;
  max-width: 100px;
  object-fit: contain;
}

.kiosk-header__text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.kiosk-header__eyebrow {
  display: block;
  color: var(--kiosk-ember-strong);
  font-size: 0.78rem;
  font-weight: 1000;
  line-height: 1.1;
  text-transform: uppercase;
}

.kiosk-header__title {
  margin: 0;
  color: var(--kiosk-text);
  font-family: var(--kiosk-display-font);
  font-size: clamp(1.6rem, 3vw, 3.8rem);
  font-weight: 900;
  line-height: 0.88;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.kiosk-header__actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.kiosk-header__back,
.kiosk-header__language,
.kiosk-header__cart {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 999px;
  background: #ffffff;
  color: var(--kiosk-slate);
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-spring);
}

.kiosk-header__back {
  padding: 10px;
  min-width: 50px;
  min-height: 50px;
}

.kiosk-header__language {
  padding: 10px 14px;
  min-height: 50px;
}

.kiosk-header__cart {
  width: 60px;
  height: 60px;
  background: var(--kiosk-gold);
}

.kiosk-header__cart-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 24px;
  padding-inline: 6px;
  border-radius: 999px;
  background: var(--kiosk-danger);
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 1000;
  box-shadow: 0 8px 18px rgba(213, 0, 0, 0.24);
}

</style>

<style>
html.layout-stack .kiosk-header,
html.viewport-phone .kiosk-header,
html.viewport-compact .kiosk-header {
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .kiosk-header__title {
  display: none;
}

html.layout-stack .kiosk-header__logo {
  height: 54px;
}
</style>
