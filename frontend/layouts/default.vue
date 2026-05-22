<template>
  <div class="kiosk-layout">
    <header class="kiosk-header no-print">
      <div class="header-left">
        <NuxtLink to="/" class="header-logo" aria-label="Home">
          <img src="/logo-school.png" alt="School Logo" height="40" />
        </NuxtLink>
      </div>
      <div class="header-center">
        <h1 class="header-title">{{ t('receipt.cafeteria') }}</h1>
      </div>
      <div class="header-right">
        <button class="header-btn" @click="openHelp" aria-label="Help">
          <el-icon><QuestionFilled /></el-icon>
        </button>
        <FlagIcon countryCode="ve" :size="36" />
        <button class="header-btn" @click="kioskStore.navigateTo('menu')" v-if="authStore.isAuthenticated">
          <el-icon><ShoppingCart /></el-icon>
          <el-badge :value="cartStore.itemCount" :hidden="cartStore.isCartEmpty" class="cart-badge" />
        </button>
      </div>
    </header>
    <main class="kiosk-main">
      <slot />
    </main>
    <HelpModal :visible="helpVisible" @close="helpVisible=false" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { QuestionFilled, ShoppingCart } from '@element-plus/icons-vue'
import { useAuthStore } from '~/stores/auth.store'
import { useCartStore } from '~/stores/cart.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useI18n } from '#imports'

const authStore = useAuthStore()
const cartStore = useCartStore()
const kioskStore = useKioskStore()
const { t } = useI18n()
const helpVisible = ref(false)

function openHelp() { helpVisible.value = true }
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
  width: 48px;
  height: 48px;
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
.cart-badge {
  position: absolute;
  top: 4px;
  right: 4px;
}
</style>
