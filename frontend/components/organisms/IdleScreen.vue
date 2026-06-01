<script setup lang="ts">
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useI18n } from '#imports'

const emit = defineEmits<{
  selectLanguage: [code: string]
  start: []
  help: []
}>()

const { t } = useI18n()
const languages = SUPPORTED_LANGUAGES
</script>

<template>
  <div
    class="fixed inset-0 h-screen w-screen overflow-hidden"
    :style="{
      background: [
        'radial-gradient(circle at top left, rgba(183,255,69,0.14), transparent 24%)',
        'radial-gradient(circle at 86% 14%, rgba(20,110,104,0.16), transparent 26%)',
        'rgba(248,242,231,0.98)',
      ].join(', '),
    }"
  >
    <div class="relative z-10 flex flex-col h-full">
      <!-- TOP HALF -->
      <div class="h-1/2 flex flex-col">
        <!-- Header: logo + school names at top-left -->
        <div class="flex items-start justify-between gap-4 px-8 pt-8">
          <div class="flex items-start gap-4">
          <img
            src="/LOGO.png"
            alt="School Logo"
            class="h-auto max-h-20 w-auto max-w-[72px] object-contain"
          >
          <div class="flex flex-col">
            <span class="text-xs font-black uppercase tracking-[0.08em] text-[#146e68]">
              CAFETINES ESCOLARES MERIANDES
            </span>
            <h1 class="mt-1 text-2xl font-black uppercase text-[#1a202c] leading-tight">
              COLEGIO INTERNACIONAL DE CARACAS
            </h1>
          </div>
          </div>

          <button
            type="button"
            class="rounded-full border border-[#d1c5b4]/80 bg-white/90 px-5 py-3 text-sm font-black text-[#1a202c]
                   shadow-sm transition-colors hover:border-[#146e68]/40 hover:text-[#146e68]"
            @click="emit('help')"
          >
            {{ t('help.title') }}
          </button>
        </div>

        <!-- Hero: centered title -->
        <div class="flex-1 flex flex-col items-center justify-center gap-6 px-8 pb-8">
          <button type="button" class="text-center" @click="emit('start')">
            <h2 class="text-6xl sm:text-7xl font-black leading-[0.9] text-[#1a202c] max-w-4xl text-center">
              {{ t('idle.tapToStart') }}
            </h2>
          </button>
          <button
            type="button"
            class="rounded-full bg-[#146e68] px-8 py-4 text-lg font-black text-white shadow-lg transition-colors hover:bg-[#0f5a55]"
            @click="emit('start')"
          >
            {{ t('common.continue') }}
          </button>
        </div>
      </div>

      <!-- LOWER HALF -->
      <div class="h-1/2 grid grid-cols-2">
        <button
          v-for="lang in languages"
          :key="lang.code"
          type="button"
          class="flex flex-col items-center justify-center gap-5
                 transition-transform duration-200 hover:scale-105 active:scale-95
                 focus-visible:outline-3 focus-visible:outline-[rgba(183,255,69,0.5)] focus-visible:outline-offset-4
                 cursor-pointer"
          @click="emit('selectLanguage', lang.code)"
        >
          <FlagIcon :country-code="lang.flag" :size="80" />
          <span class="text-3xl font-bold text-[#1a202c]">
            {{ lang.nativeName }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
