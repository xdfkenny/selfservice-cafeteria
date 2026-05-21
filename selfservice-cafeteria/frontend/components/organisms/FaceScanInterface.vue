<template>
  <div class="face-scan-interface w-full h-full flex flex-col items-center justify-center bg-black relative overflow-hidden">
    <div v-if="!matchResult" class="scanning-container relative w-full max-w-lg aspect-[3/4] flex items-center justify-center">
      <video
        v-if="!isSimulated && stream"
        ref="videoRef"
        :srcObject="stream"
        autoplay
        playsinline
        muted
        class="absolute inset-0 w-full h-full object-cover rounded-3xl opacity-80"
      />

      <div
        v-else-if="isSimulated"
        class="absolute inset-0 flex items-center justify-center"
      >
        <div class="silhouette w-64 h-80 rounded-[50%] bg-gradient-to-b from-gray-600 to-gray-800 opacity-60 animate-pulse" />
      </div>

      <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          ref="ovalRef"
          class="oval-overlay w-56 h-72 border-4 border-primary/60 rounded-[50%] relative"
        >
          <div
            ref="scanLineRef"
            class="scan-line absolute left-0 right-0 h-1 bg-primary shadow-[0_0_15px_rgba(59,130,246,0.8)]"
          />
        </div>
      </div>

      <div class="absolute bottom-12 left-0 right-0 text-center">
        <p class="text-white text-xl font-bold">{{ statusText }}</p>
        <p v-if="isSimulated" class="text-white/60 text-sm mt-2">{{ $t('simulatedMode') }}</p>
      </div>
    </div>

    <div v-else-if="matchResult === 'matched' && authStore.user" class="match-result text-center p-8">
      <img
        :src="authStore.user.photo"
        :alt="authStore.user.name"
        class="w-32 h-32 rounded-full object-cover mx-auto mb-4 border-4 border-success"
      />
      <h2 class="text-3xl font-bold text-white mb-2">{{ authStore.user.name }}</h2>
      <p class="text-white/70 text-lg">{{ authStore.user.grade }}</p>
      <el-button
        type="primary"
        size="large"
        class="mt-6"
        @click="proceedToPin"
      >
        {{ $t('continue') }}
      </el-button>
    </div>

    <div v-else-if="matchResult === 'no-match'" class="no-match text-center p-8">
      <div class="text-6xl mb-4">😕</div>
      <h2 class="text-3xl font-bold text-white mb-2">{{ $t('noMatch') }}</h2>
      <p class="text-white/70 mb-6">{{ $t('faceNotRecognized') }}</p>
      <div class="flex gap-4 justify-center">
        <el-button type="primary" size="large" @click="retryScan">
          {{ $t('tryAgain') }}
        </el-button>
        <el-button size="large" @click="enterId">
          {{ $t('enterId') }}
        </el-button>
        <el-button type="danger" size="large" @click="callHelp">
          {{ $t('callHelp') }}
        </el-button>
      </div>
    </div>

    <div class="absolute top-4 right-4">
      <el-button
        :type="isSimulated ? 'warning' : 'info'"
        size="small"
        @click="toggleSimulation"
      >
        {{ isSimulated ? $t('exitSimulation') : $t('simulate') }}
      </el-button>
    </div>

    <div v-if="error" class="absolute bottom-4 left-0 right-0 text-center">
      <el-alert :title="error" type="error" show-icon class="mx-4" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { gsap } from 'gsap'

const authStore = useAuthStore()
const kioskStore = useKioskStore()
const uiStore = useUiStore()
const { t } = useI18n()

const videoRef = ref<HTMLVideoElement | null>(null)
const ovalRef = ref<HTMLElement | null>(null)
const scanLineRef = ref<HTMLElement | null>(null)
const stream = ref<MediaStream | null>(null)
const isSimulated = ref(false)
const statusText = ref('')
const matchResult = ref<'matched' | 'no-match' | null>(null)
const error = ref('')

let scanTimeline: gsap.core.Timeline | null = null
let pulseTimeline: gsap.core.Timeline | null = null

onMounted(() => {
  startPulseAnimation()
  startScan()
})

onUnmounted(() => {
  stopScan()
  stopPulse()
  stopCamera()
})

function startPulseAnimation() {
  if (!ovalRef.value) return
  pulseTimeline = gsap.timeline({ repeat: -1, yoyo: true })
  pulseTimeline.to(ovalRef.value, {
    scale: 1.05,
    duration: 1.5,
    ease: 'power1.inOut'
  })
}

function startScanAnimation() {
  if (!scanLineRef.value) return
  scanTimeline = gsap.timeline({ repeat: -1 })
  scanTimeline.fromTo(
    scanLineRef.value,
    { top: '0%' },
    { top: '100%', duration: 2, ease: 'power1.inOut' }
  )
  scanTimeline.to(scanLineRef.value, { top: '0%', duration: 2, ease: 'power1.inOut' })
}

async function startCamera() {
  try {
    stream.value = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }
    })
    error.value = ''
  } catch (err) {
    error.value = 'Camera access denied or unavailable'
    console.error('Camera error:', err)
  }
}

function stopCamera() {
  if (stream.value) {
    stream.value.getTracks().forEach(track => track.stop())
    stream.value = null
  }
}

async function startScan() {
  matchResult.value = null
  statusText.value = t('lookAtCamera')
  startScanAnimation()

  if (!isSimulated.value) {
    await startCamera()
  }

  statusText.value = t('scanning')

  try {
    const user = await authStore.simulateFaceScan()
    if (user) {
      matchResult.value = 'matched'
      statusText.value = t('matchFound')
      uiStore.showToast('Face recognized', 'success')
    } else {
      matchResult.value = 'no-match'
      statusText.value = t('noMatchFound')
    }
  } catch {
    matchResult.value = 'no-match'
    statusText.value = t('scanFailed')
  }

  stopScan()
}

function stopScan() {
  if (scanTimeline) {
    scanTimeline.kill()
    scanTimeline = null
  }
}

function stopPulse() {
  if (pulseTimeline) {
    pulseTimeline.kill()
    pulseTimeline = null
  }
}

function toggleSimulation() {
  isSimulated.value = !isSimulated.value
  stopCamera()
  stopScan()
  startScan()
}

function retryScan() {
  matchResult.value = null
  startScan()
}

function proceedToPin() {
  navigateTo('/pin')
}

function enterId() {
  navigateTo('/enter-id')
}

function callHelp() {
  kioskStore.toggleHelp()
}
</script>

<style scoped>
.face-scan-interface {
  min-height: 100vh;
}

.scan-line {
  top: 0;
}

@keyframes pulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 0.9; }
}

.animate-pulse {
  animation: pulse 2s ease-in-out infinite;
}
</style>
