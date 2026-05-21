<template>
  <div class="checkout-layout w-full h-screen bg-background flex flex-col">
    <header class="checkout-header px-6 py-4 bg-surface border-b border-border">
      <div class="max-w-4xl mx-auto flex items-center justify-between">
        <div class="flex items-center gap-4">
          <el-button circle @click="goBack">
            <span class="text-xl">←</span>
          </el-button>
          <div class="w-8 h-8 rounded bg-primary/20 flex items-center justify-center">🏫</div>
          <span class="font-bold">Cafetines Meriandes</span>
        </div>

        <div v-if="authStore.isAuthenticated && authStore.user" class="flex items-center gap-3">
          <img
            :src="authStore.user.photo"
            :alt="authStore.user.name"
            class="w-8 h-8 rounded-full object-cover"
          />
          <span class="text-sm">{{ authStore.user.name }}</span>
        </div>
      </div>
    </header>

    <main class="checkout-main flex-1 overflow-y-auto p-6">
      <div class="max-w-2xl mx-auto">
        <slot />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
const authStore = useAuthStore()

function goBack() {
  navigateTo('/menu')
}
</script>

<style scoped>
.checkout-layout {
  min-height: 100vh;
}

.checkout-main {
  scrollbar-width: thin;
}

.checkout-main::-webkit-scrollbar {
  width: 6px;
}

.checkout-main::-webkit-scrollbar-thumb {
  background: var(--el-border-color);
  border-radius: 3px;
}
</style>
