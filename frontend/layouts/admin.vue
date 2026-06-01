<template>
  <div class="admin-layout">
    <div class="admin-layout__backdrop" />

    <header class="admin-layout__bar no-print">
      <NuxtLink to="/" class="admin-layout__brand" aria-label="Kiosk home">
        <img src="/logo-school.svg" alt="School Logo" class="admin-layout__logo" >
        <div>
          <span class="admin-layout__eyebrow">{{ t('admin.faces.kicker') }}</span>
          <strong class="admin-layout__title">{{ t('receipt.cafeteria') }}</strong>
        </div>
      </NuxtLink>

      <div class="admin-layout__actions">
        <button class="admin-layout__chip" type="button" @click="router.push('/')">
          <KioskIcon name="storefront" size="sm" tone="lime" :filled="true" />
          <span>{{ t('admin.faces.kiosk') }}</span>
        </button>
        <button class="admin-layout__chip" type="button" @click="helpVisible = true">
          <KioskIcon name="support_agent" size="sm" tone="accent" :filled="true" />
          <span>{{ t('help.title') }}</span>
        </button>
      </div>
    </header>

    <div class="admin-layout__body">
      <nav class="admin-layout__sidebar">
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="admin-nav-item"
          :class="{ 'admin-nav-item--active': route.path === item.to }"
        >
          <KioskIcon :name="item.icon" size="sm" tone="steel" :filled="route.path === item.to" />
          <span>{{ item.translate === false ? item.label : t(item.label) }}</span>
        </NuxtLink>
      </nav>

      <main class="admin-layout__main">
        <slot />
      </main>
    </div>

    <ClientOnly>
      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @call-staff="handleHelpCall"
        @return-home="returnHomeFromHelp"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useHelpActions } from '~/composables/useHelpActions'
import { useI18n, useRoute, useRouter } from '#imports'

const router = useRouter()
const route = useRoute()
const { t, locale } = useI18n()
const { notifyStaff } = useHelpActions()
const helpVisible = ref(false)

onMounted(() => {
  if (locale.value !== 'en') locale.value = 'en'
})

const navItems = [
  { to: '/admin', icon: 'dashboard', label: 'admin.sidebar.dashboard' },
  { to: '/admin/network', icon: 'lan', label: 'Network', translate: false },
  { to: '/admin/faces', icon: 'face', label: 'admin.sidebar.faces' },
  { to: '/admin/products', icon: 'restaurant', label: 'admin.sidebar.products' },
  { to: '/admin/orders', icon: 'receipt_long', label: 'admin.sidebar.orders' },
  { to: '/admin/users', icon: 'people', label: 'admin.sidebar.users' },
  { to: '/admin/settings', icon: 'settings', label: 'admin.sidebar.settings' },
]

function handleHelpCall() {
  helpVisible.value = false
  notifyStaff()
}

function returnHomeFromHelp() {
  helpVisible.value = false
  router.push('/')
}
</script>

<style scoped>
.admin-layout {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  padding:
    var(--kiosk-safe-top)
    var(--kiosk-safe-right)
    var(--kiosk-safe-bottom)
    var(--kiosk-safe-left);
  overflow: hidden;
  color: var(--kiosk-text);
}

.admin-layout__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(247, 241, 230, 0.98);
}

.admin-layout__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: 74px;
  padding: 14px 22px;
  border-bottom: 1px solid rgba(209, 197, 180, 0.82);
  background: rgba(255, 251, 244, 0.78);
  backdrop-filter: blur(18px);
  z-index: 10;
}

.admin-layout__brand {
  display: flex;
  align-items: center;
  gap: 12px;
  color: inherit;
  text-decoration: none;
}

.admin-layout__logo {
  width: 58px;
  height: 58px;
  object-fit: contain;
}

.admin-layout__eyebrow {
  display: block;
  color: var(--kiosk-primary-strong);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.admin-layout__title {
  display: block;
  margin-top: 3px;
  font-family: var(--kiosk-display-font);
  font-size: 1.28rem;
  line-height: 0.94;
  text-transform: uppercase;
}

.admin-layout__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.admin-layout__chip {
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
  font-weight: 900;
  box-shadow: var(--kiosk-shadow-soft);
  cursor: pointer;
}

.admin-layout__body {
  display: flex;
  flex: 1;
  min-height: 0;
  position: relative;
}

.admin-layout__sidebar {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 200px;
  min-width: 200px;
  padding: 14px 10px;
  border-right: 1px solid rgba(209, 197, 180, 0.82);
  background: rgba(255, 251, 244, 0.72);
  overflow-y: auto;
}

.admin-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  color: var(--kiosk-text);
  font-size: 0.88rem;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.15s;
}

.admin-nav-item:hover {
  background: rgba(209, 197, 180, 0.32);
}

.admin-nav-item--active {
  background: rgba(43, 138, 133, 0.12);
  color: var(--kiosk-primary-strong);
}

.admin-layout__main {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--kiosk-main-padding);
}

.admin-layout__bar,
.admin-layout__body {
  position: relative;
}

:global(html.layout-stack) .admin-layout__bar,
:global(html.viewport-phone) .admin-layout__bar,
:global(html.viewport-compact) .admin-layout__bar {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.viewport-compact) .admin-layout__chip span,
:global(html.viewport-compact) .admin-layout__brand > div {
  display: none;
}

@media (max-width: 768px) {
  .admin-layout__sidebar {
    width: 60px;
    min-width: 60px;
    padding: 14px 6px;
  }
  .admin-nav-item span {
    display: none;
  }
  .admin-nav-item {
    justify-content: center;
    padding: 12px 6px;
  }
}
</style>
