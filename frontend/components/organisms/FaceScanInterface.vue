<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { SUPPORT_PRESENTATION } from '~/constants/kioskPresentation'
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

const canUseDemoFace = computed(() => enrolledFaces.value.length > 0 && (showTestMode.value || Boolean(cameraError.value)))
const statusTone = computed(() => {
  if (props.state === 'success') return 'success'
  if (props.state === 'error' || props.state === 'no-match' || cameraError.value || scanError.value) return 'danger'
  if (isRecognizing.value) return 'accent'
  return 'lime'
})
const statusIcon = computed(() => {
  if (props.state === 'success') return SUPPORT_PRESENTATION.check.icon
  if (props.state === 'error' || props.state === 'no-match' || cameraError.value || scanError.value) return SUPPORT_PRESENTATION.warning.icon
  if (isRecognizing.value) return 'autorenew'
  return SUPPORT_PRESENTATION.camera.icon
})
const canScan = computed(() => isCameraReady.value && !isRecognizing.value)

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
  stream.value?.getTracks().forEach((track) => track.stop())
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
    enrolledFaces.value = result.faces.map((face) => ({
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
  <div class="face-scan-scene">
    <div class="face-scan-scene__backdrop" />

    <button class="face-scan-scene__back" type="button" @click="emit('cancel')">
      <KioskIcon :name="SUPPORT_PRESENTATION.back.icon" size="sm" :tone="SUPPORT_PRESENTATION.back.tone" />
      <span>{{ t('common.back') }}</span>
    </button>

    <div class="face-scan-scene__shell kiosk-split-layout kiosk-split-layout--side-last">
      <section class="face-scan-stage kiosk-split-main">
        <div class="face-scan-stage__frame" :class="[`face-scan-stage__frame--${props.state}`]">
          <video ref="videoRef" class="face-scan-stage__video" autoplay muted playsinline />
          <div class="face-scan-stage__oval">
            <div v-if="props.state === 'scanning' && !isRecognizing" class="face-scan-stage__line" />
            <div class="face-scan-stage__status-chip">
              <KioskIcon :name="statusIcon" size="md" :tone="statusTone as any" :filled="true" :class="{ 'face-scan-stage__spin': isRecognizing }" />
              <span>{{ statusText }}</span>
            </div>
          </div>
        </div>

        <div class="face-scan-stage__copy">
          <span class="kiosk-chip kiosk-chip--primary">{{ t('auth.manual.stageIdentify') }}</span>
          <h2 class="face-scan-stage__title">{{ t('auth.faceScan.title') }}</h2>
          <p class="face-scan-stage__hint">{{ statusHint }}</p>
        </div>

        <div class="face-scan-stage__actions">
          <KioskButton
            variant="primary"
            size="xlarge"
            icon="photo_camera"
            :loading="isRecognizing"
            :disabled="!canScan"
            @click="recognizeFace"
          >
            {{ t('auth.faceScan.scanFace') }}
          </KioskButton>
          <KioskButton v-if="cameraError" variant="secondary" size="large" icon="refresh" @click="startCamera">
            {{ t('auth.faceScan.retryCamera') }}
          </KioskButton>
          <KioskButton v-if="props.state === 'no-match'" variant="secondary" size="large" icon="replay" @click="recognizeFace">
            {{ t('auth.faceScan.tryAgain') }}
          </KioskButton>
          <KioskButton
            v-if="cameraError && enrolledFaces.length === 1"
            variant="secondary"
            size="large"
            icon="person_search"
            @click="handleTestScan(enrolledFaces[0].userId)"
          >
            {{ t('auth.faceScan.useEnrolledFace') }}
          </KioskButton>
        </div>
      </section>

      <aside class="face-scan-support kiosk-split-side">
        <article class="face-scan-support__panel">
          <div class="face-scan-support__header">
            <KioskIcon name="shield_locked" size="md" tone="lime" :filled="true" />
            <div>
              <h3>{{ t('help.privacy') }}</h3>
              <p>{{ t('help.privacyText') }}</p>
            </div>
          </div>
        </article>

        <article class="face-scan-support__panel">
          <div class="face-scan-support__header">
            <KioskIcon name="tune" size="md" tone="steel" :filled="true" />
            <div>
              <h3>{{ t('auth.faceScan.callHelp') }}</h3>
              <p>{{ t('auth.faceScan.cameraHelp') }}</p>
            </div>
          </div>

          <div class="face-scan-support__actions">
            <KioskButton variant="secondary" size="large" icon="badge" block @click="emit('manualEntry')">
              {{ t('auth.faceScan.enterId') }}
            </KioskButton>
            <KioskButton variant="secondary" size="large" icon="support_agent" block @click="emit('staffHelp')">
              {{ t('help.callStaff') }}
            </KioskButton>
          </div>
        </article>
      </aside>
    </div>

    <div v-if="canUseDemoFace && (showTestMode || enrolledFaces.length > 1)" class="face-scan-demo">
      <div class="face-scan-demo__header">
        <KioskIcon name="science" size="sm" tone="accent" :filled="true" />
        <h3>{{ t('auth.faceScan.demoProfiles') }}</h3>
      </div>
      <div class="face-scan-demo__list">
        <button
          v-for="user in enrolledFaces"
          :key="user.userId"
          type="button"
          class="face-scan-demo__item"
          @click="handleTestScan(user.userId)"
        >
          <strong>{{ user.name }}</strong>
          <span>{{ user.userId }} · {{ user.engine || 'registered' }}</span>
        </button>
      </div>
    </div>

    <canvas ref="canvasRef" class="face-scan-scene__canvas" />
    <button class="face-scan-scene__debug-target" aria-label="Open test mode" @click="handleCornerTap" />
  </div>
</template>

<style scoped>
.face-scan-scene {
  position: relative;
  width: 100%;
  min-height: calc(100vh - var(--kiosk-safe-top) - var(--kiosk-safe-bottom) - 120px);
  padding: 10px 0 24px;
}

.face-scan-scene__backdrop {
  position: absolute;
  inset: 0;
  border-radius: 34px;
  background:
    radial-gradient(circle at top left, rgba(183, 255, 69, 0.1), transparent 22%),
    linear-gradient(160deg, rgba(20, 110, 104, 0.96) 0%, rgba(16, 63, 60, 1) 34%, rgba(18, 23, 31, 1) 100%);
  box-shadow: var(--kiosk-shadow);
}

.face-scan-scene__back,
.face-scan-scene__shell,
.face-scan-demo {
  position: relative;
}

.face-scan-scene__back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 14px;
  margin: 18px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(12, 18, 24, 0.42);
  color: #fbf7ee;
  font-size: 0.9rem;
  font-weight: 800;
  cursor: pointer;
}

.face-scan-scene__shell {
  --kiosk-side-width: 320px;
  padding: 0 18px 18px;
  align-items: stretch;
}

.face-scan-stage,
.face-scan-support__panel {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 30px;
  background: rgba(10, 16, 21, 0.42);
  backdrop-filter: blur(14px);
}

.face-scan-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  padding: 24px;
}

.face-scan-stage__frame {
  position: relative;
  width: min(100%, 460px);
  aspect-ratio: 1 / 1.08;
  overflow: hidden;
  border-radius: 34px;
  background: rgba(0, 0, 0, 0.36);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.face-scan-stage__frame--success {
  box-shadow: inset 0 0 0 2px rgba(45, 159, 99, 0.72);
}

.face-scan-stage__frame--error,
.face-scan-stage__frame--no-match {
  box-shadow: inset 0 0 0 2px rgba(216, 85, 64, 0.72);
}

.face-scan-stage__video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1);
}

.face-scan-stage__oval {
  position: absolute;
  inset: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3px solid rgba(255, 255, 255, 0.46);
  border-radius: 999px;
}

.face-scan-stage__line {
  position: absolute;
  left: 12%;
  right: 12%;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--kiosk-lime), transparent);
  box-shadow: 0 0 18px var(--kiosk-lime);
  animation: scan-line 2s ease-in-out infinite;
}

.face-scan-stage__status-chip {
  position: absolute;
  bottom: 18px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 14px;
  border-radius: 999px;
  background: rgba(12, 18, 24, 0.74);
  color: #fbf7ee;
  font-size: 0.82rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.face-scan-stage__spin {
  animation: spin 1s linear infinite;
}

.face-scan-stage__copy {
  max-width: 38rem;
  text-align: center;
}

.face-scan-stage__title {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.2rem, 4vw, 3.6rem);
  line-height: 0.92;
  text-transform: uppercase;
  color: #fffaf0;
}

.face-scan-stage__hint {
  margin: 10px 0 0;
  color: rgba(255, 248, 236, 0.78);
  font-size: 0.98rem;
  font-weight: 700;
  line-height: 1.55;
}

.face-scan-stage__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.face-scan-support {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.face-scan-support__panel {
  padding: 20px;
}

.face-scan-support__header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.face-scan-support__header h3 {
  margin: 0;
  color: #fffaf0;
  font-family: var(--kiosk-display-font);
  font-size: 1.42rem;
  line-height: 0.95;
  text-transform: uppercase;
}

.face-scan-support__header p {
  margin: 8px 0 0;
  color: rgba(255, 248, 236, 0.74);
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.55;
}

.face-scan-support__actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}

.face-scan-demo {
  width: min(100%, 1160px);
  margin: 0 auto;
  padding: 0 18px;
}

.face-scan-demo__header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  color: #fffaf0;
}

.face-scan-demo__header h3 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.28rem;
  text-transform: uppercase;
}

.face-scan-demo__list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 10px;
  margin-top: 12px;
}

.face-scan-demo__item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-height: 62px;
  padding: 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 22px;
  background: rgba(12, 18, 24, 0.44);
  color: #fffaf0;
  text-align: left;
  cursor: pointer;
}

.face-scan-demo__item span {
  color: rgba(255, 248, 236, 0.68);
  font-size: 0.78rem;
  font-weight: 700;
}

.face-scan-scene__canvas {
  display: none;
}

.face-scan-scene__debug-target {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 60px;
  height: 60px;
  border: 0;
  background: transparent;
  cursor: pointer;
}

@keyframes scan-line {
  0%, 100% { transform: translateY(-86px); }
  50% { transform: translateY(86px); }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

:global(html.layout-stack) .face-scan-scene__shell,
:global(html.viewport-phone) .face-scan-scene__shell,
:global(html.viewport-compact) .face-scan-scene__shell {
  padding: 0 14px 14px;
}

:global(html.layout-stack) .face-scan-stage__actions,
:global(html.layout-stack) .face-scan-support__actions,
:global(html.viewport-phone) .face-scan-stage__actions,
:global(html.viewport-phone) .face-scan-support__actions,
:global(html.viewport-compact) .face-scan-stage__actions,
:global(html.viewport-compact) .face-scan-support__actions {
  flex-direction: column;
}

:global(html.layout-stack) .face-scan-stage__actions :deep(.kiosk-btn-wrapper),
:global(html.layout-stack) .face-scan-support__actions :deep(.kiosk-btn-wrapper),
:global(html.viewport-phone) .face-scan-stage__actions :deep(.kiosk-btn-wrapper),
:global(html.viewport-phone) .face-scan-support__actions :deep(.kiosk-btn-wrapper),
:global(html.viewport-compact) .face-scan-stage__actions :deep(.kiosk-btn-wrapper),
:global(html.viewport-compact) .face-scan-support__actions :deep(.kiosk-btn-wrapper) {
  width: 100%;
}
</style>
