<template>
  <div class="auth-layout w-full h-screen bg-neutral-900 flex items-center justify-center relative overflow-hidden">
    <div class="absolute inset-0 bg-gradient-to-br from-black via-neutral-900 to-black" />

    <div class="absolute inset-0 opacity-10">
      <div class="absolute top-1/4 left-1/4 w-96 h-96 bg-primary rounded-full filter blur-3xl" />
      <div class="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary rounded-full filter blur-3xl" />
    </div>

    <div class="auth-content relative z-10 w-full max-w-lg px-8">
      <div class="text-center mb-8">
        <div class="w-24 h-24 mx-auto mb-4 bg-white/10 rounded-full flex items-center justify-center text-4xl">
          🏫
        </div>
        <h1 class="text-3xl font-bold text-white mb-2">Cafetines Meriandes</h1>
        <p class="text-white/60">{{ $t('selfServiceKiosk') }}</p>
      </div>

      <div class="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
        <slot />
      </div>
    </div>

    <div class="absolute bottom-6 left-0 right-0 text-center">
      <p class="text-white/40 text-sm">{{ $t('touchToBegin') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped>
.auth-layout {
  min-height: 100vh;
}
</style>
