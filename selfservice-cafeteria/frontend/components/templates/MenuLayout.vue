<template>
  <KioskLayout class="menu-layout">
    <div class="menu-content flex flex-col h-full">
      <slot />

      <div
        v-if="!cartStore.isOpen && cartStore.itemCount > 0"
        class="fixed bottom-20 right-6 z-40"
      >
        <el-button
          type="primary"
          size="large"
          circle
          class="w-16 h-16 shadow-lg relative"
          @click="cartStore.toggleCart"
        >
          <span class="text-2xl">🛒</span>
          <el-badge
            :value="cartStore.itemCount"
            type="danger"
            class="absolute -top-1 -right-1"
          />
        </el-button>
      </div>
    </div>
  </KioskLayout>
</template>

<script setup lang="ts">
const cartStore = useCartStore()
</script>

<style scoped>
.menu-layout :deep(.kiosk-main) {
  padding-top: 0;
  padding-bottom: 0;
}

.menu-content {
  height: calc(100vh - 80px - 56px);
}
</style>
