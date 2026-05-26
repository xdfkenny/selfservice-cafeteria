<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  state?: 'scanning' | 'processing' | 'success' | 'no-match' | 'error'
}>(), {
  state: 'scanning',
})

const emit = defineEmits<{
  scanned: [userId: string]
  cancel: []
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

onMounted(async () => {
  await startCamera()
})

onBeforeUnmount(() => {
  stopCamera()
})

watch(isCameraReady, (ready) => {
  if (ready) {
    setTimeout(() => {
      captureAndRecognize()
    }, 600)
  }
})

async function startCamera() {
  cameraError.value = ''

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

  if (result === 'no-match') {
    setTimeout(() => {
      showOverlay.value = false
      captureAndRecognize()
    }, 2000)
  }
}

async function captureAndRecognize() {
  if (isRecognizing.value) return

  const imageData = captureFrame()

  if (!imageData) {
    if (cameraError.value) return
    setTimeout(() => captureAndRecognize(), 500)
    return
  }

  isRecognizing.value = true

  try {
    const result = await $fetch<{ userId: string }>('/api/auth/recognize-face', {
      method: 'POST',
      body: { imageData },
    })
    isRecognizing.value = false
    showResult('success')
    setTimeout(() => {
      emit('scanned', result.userId)
    }, 800)
  } catch {
    isRecognizing.value = false
    showResult('no-match')
  }
}

function handleCancel() {
  stopCamera()
  emit('cancel')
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
      <KioskButton variant="primary" size="large" icon="refresh" @click="startCamera">
        {{ t('auth.faceScan.retryCamera') }}
      </KioskButton>
    </div>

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
  animation: overlay-fade 0.35s ease 0.1s both;
}

.overlay-enter-active {
  transition: opacity 0.25s ease;
}

.overlay-leave-active {
  transition: opacity 0.2s ease;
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
</style>
