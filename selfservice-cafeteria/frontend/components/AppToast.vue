<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="translate-x-full opacity-0"
      enter-to-class="translate-x-0 opacity-100"
      leave-active-class="transition-all duration-300 ease-in"
      leave-from-class="translate-x-0 opacity-100"
      leave-to-class="translate-x-full opacity-0"
    >
      <div
        v-if="uiStore.toast"
        class="fixed top-6 right-6 z-[100] max-w-md w-[calc(100%-3rem)] shadow-2xl rounded-2xl p-6 flex items-center gap-4"
        :class="{
          'bg-green-500 text-white': uiStore.toast.type === 'success',
          'bg-red-500 text-white': uiStore.toast.type === 'error',
          'bg-blue-500 text-white': uiStore.toast.type === 'info'
        }"
        role="alert"
        aria-live="polite"
      >
        <div class="text-3xl">
          {{ icon }}
        </div>
        <p class="text-lg font-bold flex-1">{{ $t(uiStore.toast.message) }}</p>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const uiStore = useUiStore()

const icon = computed(() => {
  if (!uiStore.toast) return ''
  switch (uiStore.toast.type) {
    case 'success': return '✅'
    case 'error': return '❌'
    case 'info': return 'ℹ️'
    default: return 'ℹ️'
  }
})
</script>
