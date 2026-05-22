<script setup lang="ts">
import { ref, computed } from 'vue'
import { Check, Close } from '@element-plus/icons-vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  state?: 'scanning' | 'success' | 'no-match' | 'error'
}>(), {
  state: 'scanning',
})

const emit = defineEmits<{
  scanned: [userId: string]
  cancel: []
  testMode: []
}>()

const { t } = useI18n()

const showTestMode = ref(false)
const tapCount = ref(0)
const tapTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const testUsers = ref([
  { id: 'user-001', name: 'María González' },
  { id: 'user-002', name: 'Carlos Pérez' },
  { id: 'user-003', name: 'Ana Rodríguez' },
])
const selectedTestUser = ref('')

const statusText = computed(() => {
  const map: Record<string, string> = {
    scanning: t('auth.faceScan.scanning'),
    success: t('auth.faceScan.success').replace('{name}', ''),
    'no-match': t('auth.faceScan.noMatch'),
    error: t('auth.faceScan.cameraError'),
  }
  return map[props.state] || ''
})

function handleCornerTap() {
  tapCount.value++
  if (tapTimer.value) clearTimeout(tapTimer.value)
  tapTimer.value = setTimeout(() => {
    tapCount.value = 0
  }, 1000)
  if (tapCount.value >= 5) {
    tapCount.value = 0
    showTestMode.value = true
    emit('testMode')
  }
}

function handleTestScan() {
  if (selectedTestUser.value) {
    emit('scanned', selectedTestUser.value)
  }
}
</script>

<template>
  <div class="face-scan-overlay">
    <div class="scan-background" />

    <div class="scan-content">
      <div class="face-guide" :class="{ [`state-${state}`]: true }">
        <div class="face-guide-oval">
          <div v-if="state === 'scanning'" class="scan-line animate-scan-line" />
          <div v-if="state === 'success'" class="scan-success-icon">
            <el-icon :size="48" color="#48bb78"><Check /></el-icon>
          </div>
          <div v-if="state === 'no-match' || state === 'error'" class="scan-fail-icon">
            <el-icon :size="48" color="#e53e3e"><Close /></el-icon>
          </div>
        </div>
      </div>

      <h2 class="scan-title">{{ t('auth.faceScan.title') }}</h2>
      <p v-if="state === 'scanning'" class="scan-hint">{{ t('auth.faceScan.alignFace') }}</p>
      <p class="scan-status">{{ statusText }}</p>

      <div v-if="state === 'no-match'" class="scan-actions">
        <el-button type="primary" size="large" @click="emit('scanned', '')">
          {{ t('auth.faceScan.tryAgain') }}
        </el-button>
        <el-button size="large" @click="emit('cancel')">
          {{ t('auth.faceScan.enterId') }}
        </el-button>
      </div>

      <div v-if="state === 'error'" class="scan-actions">
        <el-button type="primary" size="large" @click="emit('cancel')">
          {{ t('common.retry') }}
        </el-button>
        <el-button size="large" @click="emit('cancel')">
          {{ t('auth.faceScan.callHelp') }}
        </el-button>
      </div>
    </div>

    <div v-if="showTestMode" class="test-mode-panel">
      <h3>{{ t('auth.faceScan.testMode') }}</h3>
      <el-select v-model="selectedTestUser" placeholder="Select test user">
        <el-option
          v-for="user in testUsers"
          :key="user.id"
          :label="user.name"
          :value="user.id"
        />
      </el-select>
      <el-button type="primary" :disabled="!selectedTestUser" @click="handleTestScan">
        Simulate Scan
      </el-button>
    </div>

    <button class="corner-tap-target" @click="handleCornerTap" />
  </div>
</template>

<style scoped>
.face-scan-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  overflow: hidden;
}

.scan-background {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, #1a202c 0%, #000 100%);
  z-index: -1;
}

.scan-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 40px;
}

.face-guide {
  position: relative;
  width: 280px;
  height: 280px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.face-guide.state-success .face-guide-oval {
  border-color: #48bb78;
}

.face-guide.state-no-match .face-guide-oval,
.face-guide.state-error .face-guide-oval {
  border-color: #e53e3e;
}

.face-guide-oval {
  width: 200px;
  height: 260px;
  border: 3px solid rgba(255, 255, 255, 0.6);
  border-radius: 50%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.3s ease;
}

.scan-line {
  position: absolute;
  left: 10%;
  width: 80%;
  height: 2px;
  background: linear-gradient(90deg, transparent, #48bb78, transparent);
  box-shadow: 0 0 12px #48bb78;
}

.scan-success-icon,
.scan-fail-icon {
  animation: bounce-in 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.scan-title {
  font-size: 1.75rem;
  font-weight: 700;
  color: #fff;
  margin: 0;
}

.scan-hint {
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.7);
  margin: 0;
}

.scan-status {
  font-size: 1.2rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  margin: 0;
}

.scan-actions {
  display: flex;
  gap: 16px;
  margin-top: 16px;
}

.test-mode-panel {
  position: absolute;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 300px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.test-mode-panel h3 {
  margin: 0;
  font-size: 1rem;
  color: #2d3748;
}

.corner-tap-target {
  position: fixed;
  bottom: 0;
  right: 0;
  width: 60px;
  height: 60px;
  background: transparent;
  border: none;
  cursor: pointer;
  z-index: 1001;
}
</style>
