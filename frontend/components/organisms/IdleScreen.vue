<script setup lang="ts">
import { Pointer } from '@element-plus/icons-vue'
import { useI18n } from '#imports'

const emit = defineEmits<{
  selectLanguage: [code: string]
  start: []
}>()

const { t } = useI18n()

const languages = [
  { code: 'en', flag: 'us', nativeName: 'English' },
  { code: 'es', flag: 've', nativeName: 'Español' },
  { code: 'zh', flag: 'cn', nativeName: '中文' },
  { code: 'fr', flag: 'fr', nativeName: 'Français' },
]

const announcements = [
  t('help.callStaff'),
  'Prueba nuestro nuevo plato del día',
  'Descuentos especiales en combos',
  'Nuevos snacks saludables disponibles',
]
</script>

<template>
  <div class="idle-screen">
    <div class="idle-background animate-gradient-shift" />

    <div class="idle-content">
      <div class="idle-brand">
        <NuxtImg
          src="/logo-school.png"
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
        <LanguageOption
          v-for="lang in languages"
          :key="lang.code"
          :language="lang"
          @click="emit('selectLanguage', lang.code)"
        />
      </div>

      <button class="idle-start-btn" @click="emit('start')">
        <el-icon :size="32"><Pointer /></el-icon>
        <span>{{ t('common.next') }}</span>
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
  gap: 40px;
  padding: 40px;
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
  display: flex;
  gap: 20px;
}

.idle-start-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 40px;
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
</style>
