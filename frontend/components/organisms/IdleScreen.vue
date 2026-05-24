<script setup lang="ts">
import { Pointer } from '@element-plus/icons-vue'
import { computed } from 'vue'
import { SUPPORTED_LANGUAGES } from 'shared/constants/index'
import { useUiStore } from '~/stores/ui.store'
import { useI18n } from '#imports'

const emit = defineEmits<{
  selectLanguage: [code: string]
  start: []
}>()

const { t } = useI18n()
const uiStore = useUiStore()

const languages = SUPPORTED_LANGUAGES

const announcements = computed(() => [
  t('idle.announcements.help'),
  t('idle.announcements.special'),
  t('idle.announcements.combo'),
  t('idle.announcements.healthy'),
])
</script>

<template>
  <div class="idle-screen">
    <div class="idle-background animate-gradient-shift" />

    <div class="idle-content">
      <div class="idle-brand">
        <NuxtImg
          src="/logo-school.svg"
          alt="School Logo"
          width="120"
          height="120"
          fit="contain"
          class="idle-logo"
        />
        <h1 class="idle-school-name">{{ t('receipt.school') }}</h1>
        <p class="idle-cafeteria-name">{{ t('receipt.cafeteria') }}</p>
      </div>

      <div class="idle-languages">
        <p class="idle-language-title">{{ t('idle.chooseLanguage') }}</p>
        <LanguageOption
          v-for="lang in languages"
          :key="lang.code"
          :language="lang"
          :active="uiStore.activeLanguage === lang.code"
          @select="emit('selectLanguage', lang.code)"
        />
      </div>

      <button class="idle-start-btn" @click="emit('start')">
        <el-icon :size="32"><Pointer /></el-icon>
        <span>{{ t('idle.tapToStart') }}</span>
      </button>
    </div>

    <div class="idle-marquee">
      <div class="idle-marquee-content">
        <span v-for="(msg, i) in announcements" :key="i" class="marquee-item">
          {{ msg }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.idle-screen {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  z-index: 1000;
  background: var(--kiosk-page-bg);
}

.idle-background {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(238, 243, 248, 0.96) 58%, rgba(232, 241, 255, 0.9) 100%);
  z-index: -1;
}

.idle-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 28px;
  width: min(980px, calc(100vw - 32px));
  padding: 32px;
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: var(--kiosk-shadow);
  backdrop-filter: blur(18px);
  animation: fade-in 1s ease-out;
}

.idle-brand {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.idle-logo {
  margin-bottom: 8px;
  filter: drop-shadow(0 10px 18px rgba(15, 23, 42, 0.1));
  animation: bounce-in 0.7s ease-out;
}

.idle-school-name {
  font-size: 2rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0;
  text-align: center;
}

.idle-cafeteria-name {
  font-size: 1.1rem;
  font-weight: 800;
  color: var(--kiosk-primary-strong);
  margin: 0;
}

.idle-languages {
  display: grid;
  grid-template-columns: repeat(4, minmax(120px, 1fr));
  gap: 16px;
  width: 100%;
}

.idle-language-title {
  grid-column: 1 / -1;
  margin: 0 0 2px;
  color: var(--kiosk-text-muted);
  font-size: 1.05rem;
  font-weight: 800;
  text-align: center;
}

.idle-start-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 72px;
  padding: 18px 44px;
  border: 1px solid rgba(22, 119, 255, 0.18);
  border-radius: 999px;
  background: var(--kiosk-primary);
  color: #fff;
  font-size: 1.25rem;
  font-weight: 900;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 18px 38px rgba(22, 119, 255, 0.26);
}

.idle-start-btn:hover {
  background: var(--kiosk-primary-strong);
  transform: translateY(-1px);
}

.idle-start-btn:active {
  transform: scale(0.98);
}

.idle-marquee {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(16, 32, 51, 0.92);
  padding: 12px 0;
  overflow: hidden;
  white-space: nowrap;
}

.idle-marquee-content {
  display: inline-flex;
  gap: 60px;
  animation: marquee-scroll 20s linear infinite;
}

@keyframes marquee-scroll {
  0% {
    transform: translateX(100%);
  }
  100% {
    transform: translateX(-100%);
  }
}

.marquee-item {
  color: rgba(255, 255, 255, 0.86);
  font-size: 0.95rem;
  font-weight: 700;
}

@media (max-width: 760px) {
  .idle-screen {
    justify-content: flex-start;
    padding-top: 44px;
  }

  .idle-content {
    gap: 22px;
    padding: 20px;
  }

  .idle-languages {
    grid-template-columns: repeat(2, minmax(130px, 1fr));
  }

  .idle-school-name {
    font-size: 1.6rem;
  }

  .idle-start-btn {
    width: 100%;
    justify-content: center;
  }
}
</style>
