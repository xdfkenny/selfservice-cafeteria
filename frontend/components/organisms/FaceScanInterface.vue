<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowLeft, Camera, Check, Close, Refresh } from '@element-plus/icons-vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  state?: 'scanning' | 'success' | 'no-match' | 'error'
}>(), {
  state: 'scanning',
})

const emit = defineEmits<{
  scanned: [userId: string]
  cancel: []
  manualEntry: []
  staffHelp: []
  testMode: []
}>()

interface EnrolledFaceOption {
  userId: string
  name: string
  engine?: string
}

const { t } = useI18n()

const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const stream = ref<MediaStream | null>(null)
const isCameraReady = ref(false)
const isRecognizing = ref(false)
const cameraError = ref('')
const showTestMode = ref(false)
const tapCount = ref(0)
const tapTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const enrolledFaces = ref<EnrolledFaceOption[]>([])
const scanError = ref('')

const canUseDemoFace = computed(() => {
  return enrolledFaces.value.length > 0 && (showTestMode.value || Boolean(cameraError.value))
})

const statusText = computed(() => {
  if (isRecognizing.value) return t('auth.faceScan.recognizing')
  if (scanError.value) return scanError.value
  if (cameraError.value) return cameraError.value

  const map: Record<string, string> = {
    scanning: t('auth.faceScan.scanning'),
    success: t('auth.faceScan.matchFound'),
    'no-match': t('auth.faceScan.noMatch'),
    error: t('auth.faceScan.cameraError'),
  }

  return map[props.state] || ''
})

const statusHint = computed(() => {
  if (props.state === 'success') return t('auth.faceScan.successHint')
  if (props.state === 'no-match') return t('auth.faceScan.noMatchHint')
  if (cameraError.value) return t('auth.faceScan.cameraHelp')
  if (isRecognizing.value) return t('auth.faceScan.recognizingHint')
  return t('help.privacyText')
})

onMounted(async () => {
  await startCamera()
  await loadEnrolledFaces()
})

onBeforeUnmount(() => {
  stopCamera()
})

async function startCamera() {
  cameraError.value = ''
  scanError.value = ''

  if (!navigator.mediaDevices?.getUserMedia) {
    cameraError.value = t('auth.faceScan.cameraUnavailable')
    return
  }

  try {
    stream.value = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    })

    if (videoRef.value) {
      videoRef.value.srcObject = stream.value
      await videoRef.value.play()
      isCameraReady.value = true
    }
  } catch {
    cameraError.value = t('auth.faceScan.cameraPermission')
  }
}

function stopCamera() {
  stream.value?.getTracks().forEach(track => track.stop())
  stream.value = null
  isCameraReady.value = false
}

function captureFrame() {
  const video = videoRef.value
  const canvas = canvasRef.value

  if (!video || !canvas || !isCameraReady.value) return ''

  canvas.width = video.videoWidth || 640
  canvas.height = video.videoHeight || 480
  const context = canvas.getContext('2d')

  if (!context) return ''

  context.drawImage(video, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.84)
}

async function recognizeFace() {
  scanError.value = ''
  const imageData = captureFrame()

  if (!imageData) {
    scanError.value = t('auth.faceScan.noCameraFrame')
    emit('scanned', '')
    return
  }

  isRecognizing.value = true

  try {
    const result = await $fetch<{ userId: string }>('/api/auth/recognize-face', {
      method: 'POST',
      body: { imageData },
    })
    emit('scanned', result.userId)
  } catch (error: any) {
    scanError.value = error?.data?.statusMessage || t('auth.faceScan.faceNotRecognized')
    emit('scanned', '')
  } finally {
    isRecognizing.value = false
  }
}

async function loadEnrolledFaces() {
  try {
    const result = await $fetch<{ faces: EnrolledFaceOption[] }>('/api/admin/faces')
    enrolledFaces.value = result.faces.map(face => ({
      userId: face.userId,
      name: face.name,
      engine: face.engine,
    }))
  } catch {
    enrolledFaces.value = []
  }
}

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

function handleTestScan(userId: string) {
  scanError.value = ''
  emit('scanned', userId)
}
</script>

<template>
  <div class="face-scan-overlay">
    <div class="scan-background" />

    <button class="scan-back-button" aria-label="Back" @click="emit('cancel')">
      <el-icon :size="24"><ArrowLeft /></el-icon>
      <span>{{ t('common.back') }}</span>
    </button>

    <div class="scan-shell kiosk-split-layout kiosk-split-layout--side-last">
      <section class="scan-content kiosk-split-main">
        <div class="face-guide" :class="{ [`state-${state}`]: true }">
          <div class="face-guide-oval">
            <video
              ref="videoRef"
              class="scan-video"
              autoplay
              muted
              playsinline
            />
            <div v-if="state === 'scanning' && !isRecognizing" class="scan-line animate-scan-line" />
            <div v-if="state === 'success'" class="scan-result-icon">
              <el-icon :size="48" color="var(--kiosk-success)"><Check /></el-icon>
            </div>
            <div v-if="state === 'no-match' || state === 'error'" class="scan-result-icon">
              <el-icon :size="48" color="var(--kiosk-danger)"><Close /></el-icon>
            </div>
          </div>
        </div>

        <div class="scan-copy">
          <span class="kiosk-chip kiosk-chip--primary">{{ t('auth.manual.stageIdentify') }}</span>
          <h2 class="scan-title">{{ t('auth.faceScan.title') }}</h2>
          <p class="scan-status">{{ statusText }}</p>
          <p class="scan-hint">{{ statusHint }}</p>
        </div>

        <div class="scan-actions">
          <el-button
            type="primary"
            size="large"
            round
            :loading="isRecognizing"
            :disabled="!isCameraReady"
            @click="recognizeFace"
          >
            <el-icon><Camera /></el-icon>
            {{ t('auth.faceScan.scanFace') }}
          </el-button>
          <el-button v-if="cameraError" size="large" round @click="startCamera">
            <el-icon><Refresh /></el-icon>
            {{ t('auth.faceScan.retryCamera') }}
          </el-button>
          <el-button v-if="state === 'no-match'" size="large" round @click="recognizeFace">
            {{ t('auth.faceScan.tryAgain') }}
          </el-button>
          <el-button
            v-if="cameraError && enrolledFaces.length === 1"
            type="success"
            size="large"
            round
            @click="handleTestScan(enrolledFaces[0].userId)"
          >
            {{ t('auth.faceScan.useEnrolledFace') }}
          </el-button>
        </div>
      </section>

      <aside class="scan-support kiosk-split-side">
        <div class="scan-support-copy">
          <span class="scan-support-label">{{ t('help.privacy') }}</span>
          <p>{{ t('help.privacyText') }}</p>
        </div>

        <div class="scan-fallbacks">
          <el-button size="large" @click="emit('manualEntry')">
            {{ t('auth.faceScan.enterId') }}
          </el-button>
          <el-button size="large" @click="emit('staffHelp')">
            {{ t('help.callStaff') }}
          </el-button>
        </div>
      </aside>
    </div>

    <div v-if="canUseDemoFace && (showTestMode || enrolledFaces.length > 1)" class="demo-panel">
      <h3>{{ t('auth.faceScan.demoProfiles') }}</h3>
      <div class="demo-profile-list">
        <button
          v-for="user in enrolledFaces"
          :key="user.userId"
          class="demo-profile-button"
          @click="handleTestScan(user.userId)"
        >
          <span class="demo-profile-name">{{ user.name }}</span>
          <span class="demo-profile-meta">{{ user.userId }} · {{ user.engine || 'registered' }}</span>
        </button>
      </div>
    </div>

    <canvas ref="canvasRef" class="scan-canvas" />
    <button class="corner-tap-target" aria-label="Open test mode" @click="handleCornerTap" />
  </div>
</template>

<style scoped>
.face-scan-overlay {
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  overflow-y: auto;
  overflow-x: hidden;
  padding:
    calc(var(--kiosk-safe-top) + 88px)
    calc(var(--kiosk-safe-right) + 24px)
    calc(var(--kiosk-safe-bottom) + 24px)
    calc(var(--kiosk-safe-left) + 24px);
}

.scan-background {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at top, rgba(28, 55, 88, 0.88) 0%, rgba(11, 20, 31, 0.96) 56%, #070b11 100%);
  z-index: -1;
}

.scan-shell {
  --kiosk-side-width: 320px;
  width: min(960px, 100%);
  align-items: stretch;
}

.scan-content,
.scan-support {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 22px;
  background: rgba(9, 17, 27, 0.88);
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.26);
}

.scan-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 32px;
}

.scan-support {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
  padding: 24px;
}

.scan-back-button {
  position: fixed;
  top: calc(var(--kiosk-safe-top) + 24px);
  left: calc(var(--kiosk-safe-left) + 24px);
  z-index: 1002;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 56px;
  padding: 0 18px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 14px;
  background: rgba(9, 17, 27, 0.88);
  color: #fff;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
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
  border-color: var(--kiosk-success);
}

.face-guide.state-no-match .face-guide-oval,
.face-guide.state-error .face-guide-oval {
  border-color: var(--kiosk-danger);
}

.face-guide-oval {
  width: 220px;
  height: 280px;
  border: 3px solid rgba(255, 255, 255, 0.6);
  border-radius: 50%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: border-color 0.3s ease;
}

.scan-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1);
}

.scan-line {
  position: absolute;
  left: 10%;
  width: 80%;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--kiosk-success), transparent);
  box-shadow: 0 0 12px var(--kiosk-success);
}

.scan-result-icon {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  animation: bounce-in 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.scan-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
}

.scan-title {
  font-size: 1.8rem;
  font-weight: 800;
  color: #fff;
  margin: 0;
}

.scan-status,
.scan-hint {
  margin: 0;
}

.scan-status {
  min-height: 28px;
  font-size: 1.2rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.96);
}

.scan-hint {
  font-size: 0.96rem;
  color: rgba(255, 255, 255, 0.72);
  line-height: 1.5;
  max-width: 440px;
}

.scan-actions,
.scan-fallbacks {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.scan-actions {
  justify-content: center;
}

.scan-actions :deep(.el-button),
.scan-fallbacks :deep(.el-button) {
  min-height: 56px;
}

.scan-support-copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.scan-support-label {
  font-size: 0.82rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.64);
}

.scan-support-copy p {
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.86);
}

.demo-panel {
  position: absolute;
  right: 32px;
  bottom: 32px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: var(--kiosk-radius-md);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: min(340px, calc(100vw - 48px));
  max-height: min(440px, 46vh);
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  z-index: 1002;
}

.demo-panel h3 {
  margin: 0;
  font-size: 1rem;
  color: var(--kiosk-text);
  font-weight: 900;
}

.demo-profile-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  padding-right: 2px;
}

.demo-profile-button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  width: 100%;
  min-height: 58px;
  padding: 10px 12px;
  border: 1px solid var(--kiosk-border);
  border-radius: var(--kiosk-radius-sm);
  background: var(--kiosk-surface-strong);
  color: var(--kiosk-text);
  cursor: pointer;
  text-align: left;
}

.demo-profile-button:active {
  background: var(--kiosk-page-bg);
}

.demo-profile-name {
  font-size: 0.95rem;
  font-weight: 800;
}

.demo-profile-meta {
  font-size: 0.78rem;
  color: var(--kiosk-text-muted);
  overflow-wrap: anywhere;
}

.scan-canvas {
  display: none;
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

:global(html.layout-stack) .face-scan-overlay {
  justify-content: flex-start;
  padding:
    calc(var(--kiosk-safe-top) + 76px)
    calc(var(--kiosk-safe-right) + 16px)
    calc(var(--kiosk-safe-bottom) + 16px)
    calc(var(--kiosk-safe-left) + 16px);
}

:global(html.layout-stack) .scan-content,
:global(html.layout-stack) .scan-support {
  padding: 24px;
}

:global(html.layout-stack) .scan-actions,
:global(html.layout-stack) .scan-fallbacks {
  flex-direction: column;
}

:global(html.layout-stack) .scan-actions :deep(.el-button),
:global(html.layout-stack) .scan-fallbacks :deep(.el-button) {
  width: 100%;
}

:global(html.layout-stack) .scan-hint {
  max-width: 32rem;
}

:global(html.layout-stack) .demo-panel {
  position: static;
  width: min(100%, 560px);
  max-height: 260px;
  margin-top: 16px;
}

:global(html.viewport-phone) .face-guide {
  width: 220px;
  height: 220px;
}

:global(html.viewport-phone) .face-guide-oval {
  width: 172px;
  height: 220px;
}

:global(html.viewport-compact) .scan-back-button span {
  display: none;
}
</style>
