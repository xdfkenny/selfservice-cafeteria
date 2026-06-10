<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  state?: 'scanning' | 'processing' | 'success' | 'no-match' | 'error'
  warmupNoticeAfterMs?: number
}>(), {
  state: 'scanning',
  warmupNoticeAfterMs: 5000,
})

const emit = defineEmits<{
  scanned: [userId: string]
  cancel: []
  manual: []
  staffHelp: []
  testMode: []
}>()

const { t } = useI18n()

const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const stream = ref<MediaStream | null>(null)
const isCameraReady = ref(false)
const isRecognizing = ref(false)
const cameraError = ref('')
const showOverlay = ref(false)
const overlayResult = ref<'success' | 'no-match'>('success')
const retryPaused = ref(false)
const failedAttempts = ref(0)
const recognitionStartedAt = ref<number | null>(null)
const recognitionElapsedSeconds = ref(0)

const maxAutomaticRetries = 2
const faceModelWarmupLimitSeconds = 120
let captureTimer: ReturnType<typeof setTimeout> | null = null
let overlayTimer: ReturnType<typeof setTimeout> | null = null
let recognitionTimer: ReturnType<typeof setInterval> | null = null
let scanRequestId = 0

const isTakingLong = computed(() => {
  return isRecognizing.value && recognitionElapsedSeconds.value * 1000 >= props.warmupNoticeAfterMs
})

const warmupElapsedBoundedSeconds = computed(() => {
  return Math.min(recognitionElapsedSeconds.value, faceModelWarmupLimitSeconds)
})

const warmupRemainingSeconds = computed(() => {
  return Math.max(faceModelWarmupLimitSeconds - recognitionElapsedSeconds.value, 0)
})

const warmupProgressPercent = computed(() => {
  if (!isTakingLong.value) return 0
  const percent = Math.round((warmupElapsedBoundedSeconds.value / faceModelWarmupLimitSeconds) * 100)
  return Math.min(100, Math.max(4, percent))
})

const warmupProgressStyle = computed(() => ({
  '--face-warmup-progress': `${warmupProgressPercent.value}%`,
}))

const warmupTimeStatus = computed(() => {
  if (warmupRemainingSeconds.value <= 0) {
    return t('auth.faceScan.warmupStillWorking')
  }

  return t('auth.faceScan.warmupRemaining', { seconds: warmupRemainingSeconds.value })
})

const statusTitle = computed(() => {
  if (retryPaused.value) return t('auth.faceScan.noMatch')
  if (isTakingLong.value) return t('auth.faceScan.warmupTitle')
  if (isRecognizing.value) return t('auth.faceScan.recognizing')
  if (isCameraReady.value) return t('auth.faceScan.scanning')
  return t('common.loading')
})

const statusHint = computed(() => {
  if (retryPaused.value) return t('auth.faceScan.noMatchHint')
  if (isTakingLong.value) return t('auth.faceScan.warmupHint')
  if (isRecognizing.value) return t('auth.faceScan.recognizingHint')
  return t('auth.faceScan.holdStill')
})

onMounted(async () => {
  await startCamera()
})

onBeforeUnmount(() => {
  scanRequestId += 1
  clearCaptureTimer()
  clearOverlayTimer()
  stopRecognitionTimer()
  stopCamera()
})

watch(isCameraReady, (ready) => {
  if (ready) {
    scheduleCapture(600)
  }
})

watch(() => props.state, (state) => {
  if (state === 'scanning') {
    retryPaused.value = false
  }
})

function clearCaptureTimer() {
  if (captureTimer) {
    clearTimeout(captureTimer)
    captureTimer = null
  }
}

function clearOverlayTimer() {
  if (overlayTimer) {
    clearTimeout(overlayTimer)
    overlayTimer = null
  }
}

function scheduleCapture(delayMs: number) {
  clearCaptureTimer()
  if (!isCameraReady.value || retryPaused.value || showOverlay.value) return
  captureTimer = setTimeout(() => {
    captureTimer = null
    captureAndRecognize()
  }, delayMs)
}

function startRecognitionTimer() {
  stopRecognitionTimer()
  recognitionStartedAt.value = Date.now()
  recognitionElapsedSeconds.value = 0
  recognitionTimer = setInterval(() => {
    if (!recognitionStartedAt.value) return
    recognitionElapsedSeconds.value = Math.floor((Date.now() - recognitionStartedAt.value) / 1000)
  }, 1000)
}

function stopRecognitionTimer() {
  if (recognitionTimer) {
    clearInterval(recognitionTimer)
    recognitionTimer = null
  }
  recognitionStartedAt.value = null
  recognitionElapsedSeconds.value = 0
}

async function startCamera() {
  cameraError.value = ''
  retryPaused.value = false
  showOverlay.value = false
  clearCaptureTimer()
  clearOverlayTimer()

  if (!navigator.mediaDevices?.getUserMedia) {
    cameraError.value = t('auth.faceScan.cameraUnavailable')
    return
  }

  try {
    stream.value = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 1280 },
        height: { ideal: 720 },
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
  scanRequestId += 1
  clearCaptureTimer()
  clearOverlayTimer()
  stopRecognitionTimer()
  isRecognizing.value = false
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

function showResult(result: 'success' | 'no-match') {
  overlayResult.value = result
  showOverlay.value = true
  clearOverlayTimer()

  if (result === 'no-match') {
    overlayTimer = setTimeout(() => {
      overlayTimer = null
      showOverlay.value = false
      if (failedAttempts.value >= maxAutomaticRetries) {
        retryPaused.value = true
        return
      }
      scheduleCapture(700)
    }, 2000)
  }
}

async function captureAndRecognize() {
  if (isRecognizing.value || retryPaused.value) return

  const imageData = captureFrame()

  if (!imageData) {
    if (cameraError.value) return
    scheduleCapture(500)
    return
  }

  isRecognizing.value = true
  const requestId = ++scanRequestId
  startRecognitionTimer()

  try {
    const result = await $fetch<{ userId: string }>('/api/auth/recognize-face', {
      method: 'POST',
      body: { imageData },
    })
    if (requestId !== scanRequestId) return
    isRecognizing.value = false
    stopRecognitionTimer()
    failedAttempts.value = 0
    showResult('success')
    overlayTimer = setTimeout(() => {
      overlayTimer = null
      if (requestId !== scanRequestId) return
      emit('scanned', result.userId)
    }, 800)
  } catch {
    if (requestId !== scanRequestId) return
    isRecognizing.value = false
    stopRecognitionTimer()
    failedAttempts.value += 1
    showResult('no-match')
  }
}

function retryScan() {
  retryPaused.value = false
  failedAttempts.value = 0
  showOverlay.value = false
  scheduleCapture(250)
}

function handleCancel() {
  stopCamera()
  emit('cancel')
}

function useManualFallback() {
  stopCamera()
  emit('manual')
}
</script>

<template>
  <div class="face-scan-scene">
    <div class="face-scan-scene__backdrop" />

    <video ref="videoRef" class="face-scan-scene__video" autoplay muted playsinline />

    <canvas ref="canvasRef" class="face-scan-scene__canvas" />

    <div class="face-scan-scene__ui">
      <button class="face-scan-scene__back" type="button" @click="handleCancel">
        <KioskIcon name="arrow_back" size="sm" tone="default" color="currentColor" />
        <span>{{ t('common.back') }}</span>
      </button>
    </div>

    <div v-if="cameraError && !showOverlay" class="face-scan-scene__error">
      <KioskIcon name="warning" size="lg" tone="danger" :filled="true" />
      <p>{{ cameraError }}</p>
      <div class="face-scan-scene__error-actions">
        <KioskButton variant="primary" size="large" icon="refresh" @click="startCamera">
          {{ t('auth.faceScan.retryCamera') }}
        </KioskButton>
        <KioskButton variant="secondary" size="large" icon="badge" @click="useManualFallback">
          {{ t('auth.faceScan.enterId') }}
        </KioskButton>
        <KioskButton variant="ghost" size="large" icon="support_agent" @click="emit('staffHelp')">
          {{ t('auth.faceScan.callHelp') }}
        </KioskButton>
      </div>
    </div>

    <section
      v-if="!cameraError && !showOverlay"
      class="face-scan-status"
      :class="{ 'face-scan-status--warmup': isTakingLong, 'face-scan-status--paused': retryPaused }"
      role="status"
      aria-live="polite"
    >
      <div class="face-scan-status__visual" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div class="face-scan-status__copy">
        <h2>{{ statusTitle }}</h2>
        <p>{{ statusHint }}</p>
        <div v-if="isTakingLong" class="face-scan-status__warmup" :style="warmupProgressStyle">
          <div
            class="face-scan-status__warmup-bar"
            role="progressbar"
            :aria-label="t('auth.faceScan.warmupTitle')"
            aria-valuemin="0"
            :aria-valuemax="faceModelWarmupLimitSeconds"
            :aria-valuenow="warmupElapsedBoundedSeconds"
            :aria-valuetext="t('auth.faceScan.warmupElapsed', { seconds: recognitionElapsedSeconds })"
          >
            <span />
          </div>
          <div class="face-scan-status__warmup-meta">
            <span>{{ t('auth.faceScan.warmupElapsed', { seconds: recognitionElapsedSeconds }) }}</span>
            <span>{{ warmupTimeStatus }}</span>
          </div>
        </div>
      </div>
      <div v-if="retryPaused || isTakingLong" class="face-scan-status__actions">
        <KioskButton
          v-if="retryPaused"
          variant="primary"
          size="large"
          icon="refresh"
          @click="retryScan"
        >
          {{ t('auth.faceScan.tryAgain') }}
        </KioskButton>
        <KioskButton variant="secondary" size="large" icon="badge" @click="useManualFallback">
          {{ t('auth.faceScan.enterId') }}
        </KioskButton>
        <KioskButton variant="ghost" size="large" icon="support_agent" @click="emit('staffHelp')">
          {{ t('auth.faceScan.callHelp') }}
        </KioskButton>
      </div>
    </section>

    <Transition name="overlay">
      <div v-if="showOverlay" class="face-scan-overlay" :class="`face-scan-overlay--${overlayResult}`">
        <div class="face-scan-overlay__icon">
          <KioskIcon
            v-if="overlayResult === 'success'"
            name="check_circle"
            size="xl"
            tone="default"
            color="currentColor"
            :filled="true"
          />
          <KioskIcon
            v-else
            name="cancel"
            size="xl"
            tone="default"
            color="currentColor"
            :filled="true"
          />
        </div>
        <span class="face-scan-overlay__label">
          {{ overlayResult === 'success' ? t('auth.faceScan.matchFound') : t('auth.faceScan.noMatch') }}
        </span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.face-scan-scene {
  position: fixed;
  inset: 0;
  z-index: 900;
  overflow: hidden;
  background: #000;
}

.face-scan-scene__backdrop {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at top left, rgba(183, 255, 69, 0.08), transparent 30%),
    radial-gradient(circle at bottom right, rgba(20, 110, 104, 0.12), transparent 30%);
}

.face-scan-scene__video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1);
}

.face-scan-scene__canvas {
  display: none;
}

.face-scan-scene__ui {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  display: flex;
  padding: calc(var(--kiosk-safe-top) + 16px) 16px 0;
}

.face-scan-scene__back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 18px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.48);
  color: #fbf7ee;
  font-size: 0.9rem;
  font-weight: 800;
  cursor: pointer;
  backdrop-filter: blur(8px);
}

.face-scan-scene__error {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 24px;
  background: rgba(0, 0, 0, 0.72);
  color: #fffaf0;
  text-align: center;
}

.face-scan-scene__error p {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  max-width: 32rem;
  line-height: 1.5;
}

.face-scan-scene__error-actions,
.face-scan-status__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.face-scan-status {
  position: absolute;
  left: 50%;
  bottom: calc(var(--kiosk-safe-bottom) + 28px);
  z-index: 12;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  width: min(720px, calc(100vw - 32px));
  padding: 18px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 24px;
  background: rgba(0, 0, 0, 0.58);
  color: #fffaf0;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(14px);
  transform: translateX(-50%);
}

.face-scan-status--warmup,
.face-scan-status--paused {
  grid-template-columns: auto minmax(0, 1fr);
}

.face-scan-status__visual {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 76px;
  height: 76px;
  border-radius: 999px;
  background: rgba(183, 255, 69, 0.14);
  color: #b7ff45;
}

.face-scan-status__visual span {
  position: absolute;
  width: 22px;
  height: 22px;
  border: 2px solid currentColor;
  border-radius: 999px;
  animation: face-status-pulse 1.8s ease-out infinite;
}

.face-scan-status__visual span:nth-child(2) {
  animation-delay: 0.28s;
}

.face-scan-status__visual span:nth-child(3) {
  animation-delay: 0.56s;
}

.face-scan-status__copy {
  display: grid;
  gap: 6px;
}

.face-scan-status__copy h2 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(1.8rem, 3vw, 2.8rem);
  line-height: 0.92;
  text-transform: uppercase;
}

.face-scan-status__copy p,
.face-scan-status__copy small {
  margin: 0;
  color: rgba(255, 250, 240, 0.84);
  font-weight: 750;
  line-height: 1.45;
}

.face-scan-status__copy small {
  font-size: 0.88rem;
  font-variant-numeric: tabular-nums;
}

.face-scan-status__warmup {
  display: grid;
  gap: 8px;
  margin-top: 4px;
}

.face-scan-status__warmup-bar {
  height: 12px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 250, 240, 0.18);
}

.face-scan-status__warmup-bar span {
  display: block;
  width: var(--face-warmup-progress, 0%);
  height: 100%;
  border-radius: inherit;
  background: #b7ff45;
  transition: width var(--duration-normal) var(--ease-out-expo);
}

.face-scan-status__warmup-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 14px;
  color: rgba(255, 250, 240, 0.84);
  font-size: 0.82rem;
  font-weight: 850;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
}

.face-scan-status__actions {
  grid-column: 1 / -1;
}

.face-scan-scene__error-actions :deep(.kiosk-btn-wrapper),
.face-scan-status__actions :deep(.kiosk-btn-wrapper) {
  flex: 1 1 180px;
  min-width: min(100%, 180px);
}

.face-scan-scene__error-actions :deep(.kiosk-btn),
.face-scan-status__actions :deep(.kiosk-btn) {
  width: 100%;
}

.face-scan-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
}

.face-scan-overlay--success {
  background: rgba(45, 159, 99, 0.88);
}

.face-scan-overlay--no-match {
  background: rgba(216, 85, 64, 0.88);
}

.face-scan-overlay__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  animation: overlay-pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

.face-scan-overlay__label {
  font-family: var(--kiosk-display-font);
  font-size: clamp(2rem, 5vw, 3.6rem);
  line-height: 0.92;
  text-transform: uppercase;
  color: #fff;
  animation: overlay-fade 0.35s var(--ease-out-expo) 0.1s both;
}

.overlay-enter-active {
  transition: opacity var(--duration-normal) var(--ease-out-expo);
}

.overlay-leave-active {
  transition: opacity var(--duration-fast) var(--ease-in-out);
}

.overlay-enter-from,
.overlay-leave-to {
  opacity: 0;
}

@keyframes overlay-pop {
  0% { transform: scale(0); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

@keyframes overlay-fade {
  0% { opacity: 0; transform: translateY(12px); }
  100% { opacity: 1; transform: translateY(0); }
}

@keyframes face-status-pulse {
  0% {
    opacity: 0.9;
    transform: scale(0.6);
  }
  100% {
    opacity: 0;
    transform: scale(2.4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .face-scan-status__visual span,
  .face-scan-overlay__icon,
  .face-scan-overlay__label {
    animation: none;
  }

  .face-scan-status__warmup-bar span {
    transition: none;
  }
}

:global(html.layout-stack) .face-scan-status,
:global(html.viewport-phone) .face-scan-status,
:global(html.viewport-compact) .face-scan-status {
  grid-template-columns: 1fr;
  justify-items: center;
  text-align: center;
}

:global(html.layout-stack) .face-scan-status__actions,
:global(html.viewport-phone) .face-scan-status__actions,
:global(html.viewport-compact) .face-scan-status__actions,
:global(html.layout-stack) .face-scan-scene__error-actions,
:global(html.viewport-phone) .face-scan-scene__error-actions,
:global(html.viewport-compact) .face-scan-scene__error-actions {
  width: min(420px, 100%);
}

:global(html.layout-stack) .face-scan-status__actions :deep(.kiosk-btn-wrapper),
:global(html.viewport-phone) .face-scan-status__actions :deep(.kiosk-btn-wrapper),
:global(html.viewport-compact) .face-scan-status__actions :deep(.kiosk-btn-wrapper),
:global(html.layout-stack) .face-scan-scene__error-actions :deep(.kiosk-btn-wrapper),
:global(html.viewport-phone) .face-scan-scene__error-actions :deep(.kiosk-btn-wrapper),
:global(html.viewport-compact) .face-scan-scene__error-actions :deep(.kiosk-btn-wrapper) {
  flex-basis: 100%;
  width: 100%;
}
</style>
