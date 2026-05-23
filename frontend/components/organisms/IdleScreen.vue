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
}

.idle-background {
  position: absolute;
  inset: 0;
  background: linear-gradient(-45deg, #1a365d, #2b6cb0, #48bb78, #ed8936);
  background-size: 400% 400%;
  z-index: -1;
}

.idle-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  width: min(920px, calc(100vw - 32px));
  padding: 32px;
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
  animation: bounce-in 1s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.idle-school-name {
  font-size: 2rem;
  font-weight: 800;
  color: #fff;
  margin: 0;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.idle-cafeteria-name {
  font-size: 1.1rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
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
  color: rgba(255, 255, 255, 0.9);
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
  border: 2px solid rgba(255, 255, 255, 0.6);
  border-radius: 40px;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 1.25rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
  backdrop-filter: blur(4px);
}

.idle-start-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.05);
}

.idle-start-btn:active {
  transform: scale(0.95);
}

.idle-marquee {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.3);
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
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.95rem;
  font-weight: 500;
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
