<template>
  <div class="faces-admin">
    <header class="faces-hero no-print">
      <div class="faces-hero__copy">
        <span class="kiosk-chip kiosk-chip--primary">
          <KioskIcon name="admin_panel_settings" size="sm" tone="primary" :filled="true" />
          {{ t('admin.faces.kicker') }}
        </span>
        <h1 class="faces-hero__title">{{ t('admin.faces.title') }}</h1>
        <p class="faces-hero__text">{{ sourceStatus }}</p>
      </div>

      <div class="faces-hero__metrics">
        <article class="faces-metric">
          <KioskIcon name="group" size="md" tone="steel" :filled="true" />
          <div>
            <span>{{ t('admin.faces.mockDb') }}</span>
            <strong>{{ t('admin.faces.enrolled', { count: faces.length }) }}</strong>
          </div>
        </article>
        <article class="faces-metric faces-metric--source" :class="sourceClass">
          <KioskIcon :name="sourceIcon" size="md" :tone="sourceTone" :filled="true" />
          <div>
            <span>{{ t('admin.faces.panelTitle') }}</span>
            <strong>{{ sourceStatus }}</strong>
          </div>
        </article>
      </div>
    </header>

    <main class="faces-workspace kiosk-split-layout kiosk-split-layout--side-last">
      <section class="faces-enroll kiosk-split-main">
        <div class="faces-enroll__header">
          <div>
            <span class="kiosk-chip kiosk-chip--warning">
              <KioskIcon name="face" size="sm" tone="accent" :filled="true" />
              {{ t('admin.faces.panelTitle') }}
            </span>
            <h2>{{ t('admin.faces.panelTitle') }}</h2>
          </div>

          <KioskButton variant="secondary" size="large" icon="refresh" :loading="loadingFaces" @click="loadFaces(true)">
            {{ t('admin.faces.refresh') }}
          </KioskButton>
        </div>

        <div class="faces-form">
          <label class="faces-field">
            <span>{{ t('admin.faces.studentId') }}</span>
            <KioskInput v-model="form.userId" prefix-icon="badge" placeholder="user-001" />
          </label>
          <label class="faces-field">
            <span>{{ t('admin.faces.name') }}</span>
            <KioskInput v-model="form.name" prefix-icon="person" placeholder="Student name" />
          </label>
          <label class="faces-field">
            <span>{{ t('admin.faces.grade') }}</span>
            <KioskInput v-model="form.grade" prefix-icon="school" placeholder="10th Grade" />
          </label>
          <label class="faces-field">
            <span>{{ t('admin.faces.pin') }}</span>
            <KioskInput v-model="form.pin" prefix-icon="pin" type="password" placeholder="123456" />
          </label>
          <label class="faces-field faces-field--number">
            <span>{{ t('admin.faces.balance') }}</span>
            <el-input-number v-model="form.balance" size="large" :min="0" :step="100" />
          </label>
        </div>

        <div class="faces-capture">
          <section class="camera-card">
            <div class="camera-card__preview">
              <video ref="videoRef" autoplay muted playsinline class="camera-card__video" />
              <img v-if="imagePreview" :src="imagePreview" alt="Captured face" class="camera-card__image" >
              <canvas ref="canvasRef" class="hidden-canvas" />
              <div v-if="!imagePreview" class="camera-card__overlay">
                <KioskIcon :name="isCameraReady ? 'photo_camera' : 'videocam_off'" size="xl" :tone="isCameraReady ? 'lime' : 'steel'" :filled="true" />
                <span>{{ isCameraReady ? t('admin.faces.capture') : t('admin.faces.startCamera') }}</span>
              </div>
            </div>

            <div class="camera-card__status" :class="sourceClass">
              <KioskIcon :name="sourceIcon" size="sm" :tone="sourceTone" :filled="true" />
              <span>{{ sourceStatus }}</span>
            </div>
          </section>

          <aside class="faces-tools">
            <input
              ref="fileInputRef"
              class="hidden-file-input"
              type="file"
              accept="image/*"
              @change="handleUpload"
            >

            <KioskButton variant="secondary" size="large" icon="photo_camera" block @click="startCamera">
              {{ t('admin.faces.startCamera') }}
            </KioskButton>
            <KioskButton variant="secondary" size="large" icon="camera" block :disabled="!isCameraReady" @click="captureFromCamera">
              {{ t('admin.faces.capture') }}
            </KioskButton>
            <KioskButton variant="secondary" size="large" icon="upload" block @click="fileInputRef?.click()">
              {{ t('admin.faces.uploadPhoto') }}
            </KioskButton>
            <KioskButton variant="secondary" size="large" icon="science" block @click="generateMockDescriptor">
              {{ t('admin.faces.generateMock') }}
            </KioskButton>
            <KioskButton variant="primary" size="xlarge" icon="save" block :loading="saving" :disabled="!canSave" @click="saveFace">
              {{ t('admin.faces.saveFace') }}
            </KioskButton>
          </aside>
        </div>

        <el-alert
          v-if="message"
          class="faces-message"
          :title="message"
          :type="messageType"
          :closable="false"
        />
      </section>

      <aside class="faces-list kiosk-split-side">
        <div class="faces-list__panel kiosk-sticky-panel">
          <div class="faces-list__header">
            <div>
              <span class="kiosk-chip kiosk-chip--primary">{{ t('admin.faces.mockDb') }}</span>
              <h2>{{ t('admin.faces.enrolled', { count: faces.length }) }}</h2>
            </div>
            <KioskIcon name="database" size="lg" tone="steel" :filled="true" />
          </div>

          <div v-if="faces.length === 0" class="faces-empty">
            <KioskIcon name="person_off" size="xl" tone="steel" :filled="true" />
            <p>{{ t('admin.faces.empty') }}</p>
          </div>

          <div v-else class="faces-scroll kiosk-scroll-panel">
            <article v-for="face in faces" :key="face.id" class="face-row">
              <img :src="face.imagePreview || face.photo" :alt="face.name" class="face-row__thumb" >
              <div class="face-row__meta">
                <strong>{{ face.name }}</strong>
                <span>{{ face.userId }} &middot; {{ face.grade }}</span>
                <small>{{ face.engine }} &middot; {{ face.descriptorLength }} dimensions</small>
              </div>
              <span class="face-row__pin" :class="{ 'face-row__pin--muted': !face.hasPin }">
                <KioskIcon :name="face.hasPin ? 'lock' : 'lock_open'" size="xs" :tone="face.hasPin ? 'success' : 'steel'" :filled="true" />
                PIN
              </span>
            </article>
          </div>
        </div>
      </aside>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import type { KioskTone } from '~/constants/kioskPresentation'
import { useKioskToast } from '~/composables/useKioskToast'
import { definePageMeta, useI18n } from '#imports'

definePageMeta({
  layout: 'admin',
})

interface FaceListItem {
  id: string
  userId: string
  name: string
  grade: string
  photo: string
  imagePreview?: string
  engine: string
  descriptorLength: number
  hasPin?: boolean
}

const { t } = useI18n()
const toast = useKioskToast()
const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const stream = ref<MediaStream | null>(null)
const isCameraReady = ref(false)
const imagePreview = ref('')
const mockDescriptor = ref<number[] | null>(null)
const faces = ref<FaceListItem[]>([])
const loadingFaces = ref(false)
const saving = ref(false)
const message = ref('')
const messageType = ref<'success' | 'warning' | 'info' | 'error'>('info')

const form = reactive({
  userId: '',
  name: '',
  grade: '',
  pin: '123456',
  balance: 2500,
})

const canSave = computed(() => {
  return Boolean(form.userId && form.name && form.grade && form.pin && (imagePreview.value || mockDescriptor.value))
})

const sourceStatus = computed(() => {
  if (imagePreview.value) return t('admin.faces.sourcePhoto')
  if (mockDescriptor.value) return t('admin.faces.sourceMock')
  return t('admin.faces.sourceMissing')
})

const sourceIcon = computed(() => {
  if (imagePreview.value) return 'photo_camera'
  if (mockDescriptor.value) return 'science'
  return 'radio_button_unchecked'
})

const sourceTone = computed<KioskTone>(() => {
  if (imagePreview.value) return 'lime'
  if (mockDescriptor.value) return 'accent'
  return 'steel'
})

const sourceClass = computed(() => {
  if (imagePreview.value) return 'is-photo'
  if (mockDescriptor.value) return 'is-mock'
  return 'is-empty'
})

onMounted(() => loadFaces())

onBeforeUnmount(() => {
  stopCamera()
})

async function loadFaces(notify = false) {
  loadingFaces.value = true
  try {
    const result = await $fetch<{ faces: FaceListItem[] }>('/api/admin/faces')
    faces.value = result.faces
    if (notify) toast.showSuccess(t('admin.faces.refreshed'))
  } finally {
    loadingFaces.value = false
  }
}

async function startCamera() {
  try {
    stopCamera()
    stream.value = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    })
    if (videoRef.value) {
      videoRef.value.srcObject = stream.value
      await videoRef.value.play()
      isCameraReady.value = true
    }
  } catch {
    showMessage(t('admin.faces.cameraDenied'), 'error')
    toast.showError(t('admin.faces.cameraDenied'))
  }
}

function stopCamera() {
  stream.value?.getTracks().forEach(track => track.stop())
  stream.value = null
  isCameraReady.value = false
}

function captureFromCamera() {
  const video = videoRef.value
  const canvas = canvasRef.value
  if (!video || !canvas) return
  canvas.width = video.videoWidth || 640
  canvas.height = video.videoHeight || 480
  const context = canvas.getContext('2d')
  if (!context) return
  context.drawImage(video, 0, 0, canvas.width, canvas.height)
  imagePreview.value = canvas.toDataURL('image/jpeg', 0.88)
  mockDescriptor.value = null
}

function handleUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const raw = input.files?.[0]
  if (!raw) return
  const reader = new FileReader()
  reader.onload = () => {
    imagePreview.value = String(reader.result || '')
    mockDescriptor.value = null
    input.value = ''
  }
  reader.readAsDataURL(raw)
}

function generateMockDescriptor() {
  const seed = `${form.userId}:${form.name}:${Date.now()}`
  mockDescriptor.value = Array.from({ length: 128 }, (_, index) => {
    const code = seed.charCodeAt(index % seed.length) || 17
    return Number((Math.sin(code * (index + 1)) * 0.75).toFixed(6))
  })
  imagePreview.value = ''
  showMessage(t('admin.faces.mockReady'), 'info')
}

async function saveFace() {
  saving.value = true
  message.value = ''
  try {
    const result = await $fetch<{ face: FaceListItem }>('/api/admin/faces', {
      method: 'POST',
      body: {
        ...form,
        imageData: imagePreview.value || undefined,
        descriptor: mockDescriptor.value || undefined,
      },
    })
    showMessage(t('admin.faces.saved', { name: result.face.name, engine: result.face.engine }), 'success')
    toast.showSuccess(t('admin.faces.saved', { name: result.face.name, engine: result.face.engine }))
    imagePreview.value = ''
    mockDescriptor.value = null
    await loadFaces()
  } catch (error) {
    const fallback = t('admin.faces.saveFailed')
    showMessage(error instanceof Error ? error.message : fallback, 'error')
    toast.showError(fallback)
  } finally {
    saving.value = false
  }
}

function showMessage(text: string, type: typeof messageType.value) {
  message.value = text
  messageType.value = type
}
</script>

<style scoped>
.faces-admin {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-bottom: 28px;
}

.faces-hero,
.faces-enroll,
.faces-list__panel {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 30px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
}

.faces-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  padding: 24px;
}

.faces-hero__title {
  margin: 12px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.2rem, 4vw, 3.9rem);
  line-height: 0.9;
  text-transform: uppercase;
}

.faces-hero__text {
  max-width: 46rem;
  margin: 10px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.98rem;
  font-weight: 800;
}

.faces-hero__metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(160px, 1fr));
  gap: 12px;
}

.faces-metric {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 78px;
  padding: 14px;
  border-radius: 24px;
  background: rgba(243, 235, 224, 0.82);
}

.faces-metric--source.is-photo {
  background: rgba(183, 255, 69, 0.18);
}

.faces-metric--source.is-mock {
  background: rgba(229, 157, 79, 0.16);
}

.faces-metric span,
.faces-metric strong {
  display: block;
}

.faces-metric span {
  color: var(--kiosk-text-subtle);
  font-size: 0.68rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.faces-metric strong {
  margin-top: 4px;
  color: var(--kiosk-text);
  font-size: 0.94rem;
  font-weight: 900;
}

.faces-workspace {
  --kiosk-side-width: 410px;
  align-items: start;
}

.faces-enroll {
  padding: 22px;
}

.faces-enroll__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.faces-enroll__header h2,
.faces-list__header h2 {
  margin: 12px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.8rem;
  line-height: 0.92;
  text-transform: uppercase;
}

.faces-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 20px;
}

.faces-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.faces-field span {
  color: var(--kiosk-text);
  font-size: 0.84rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.faces-field--number :deep(.el-input-number) {
  width: 100%;
  max-width: 280px;
}

.faces-field--number :deep(.el-input-number__decrease),
.faces-field--number :deep(.el-input-number__increase) {
  width: 56px;
}

.faces-capture {
  display: grid;
  grid-template-columns: minmax(320px, 1fr) minmax(230px, 280px);
  gap: 18px;
  margin-top: 22px;
}

.camera-card {
  overflow: hidden;
  border: 1px solid rgba(18, 24, 26, 0.12);
  border-radius: 28px;
  background: #111817;
}

.camera-card__preview {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
}

.camera-card__video,
.camera-card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.camera-card__video {
  transform: scaleX(-1);
}

.camera-card__image {
  position: absolute;
  inset: 0;
}

.camera-card__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: linear-gradient(180deg, rgba(17, 24, 23, 0.2), rgba(17, 24, 23, 0.68));
  color: #fffaf0;
  font-family: var(--kiosk-display-font);
  font-size: 1.55rem;
  font-weight: 700;
  text-transform: uppercase;
}

.camera-card__status {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 54px;
  padding: 0 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  color: #fffaf0;
  font-size: 0.82rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.camera-card__status.is-photo {
  background: rgba(183, 255, 69, 0.12);
}

.camera-card__status.is-mock {
  background: rgba(229, 157, 79, 0.14);
}

.faces-tools {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.hidden-file-input,
.hidden-canvas {
  display: none;
}

.faces-message {
  margin-top: 18px;
}

.faces-list__panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: calc(100dvh - var(--kiosk-safe-top) - var(--kiosk-safe-bottom) - 124px);
  padding: 20px;
  overflow: hidden;
}

.faces-list__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.faces-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 34px 18px;
  border-radius: 24px;
  background: rgba(243, 235, 224, 0.78);
  text-align: center;
}

.faces-empty p {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-weight: 800;
}

.faces-scroll {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow-y: auto;
}

.face-row {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid rgba(209, 197, 180, 0.72);
  border-radius: 22px;
  background: rgba(255, 253, 248, 0.86);
}

.face-row__thumb {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  object-fit: cover;
  background: var(--kiosk-surface-soft);
}

.face-row__meta {
  min-width: 0;
}

.face-row__meta strong,
.face-row__meta span,
.face-row__meta small {
  display: block;
  overflow-wrap: anywhere;
}

.face-row__meta strong {
  color: var(--kiosk-text);
  font-size: 0.94rem;
  font-weight: 900;
}

.face-row__meta span,
.face-row__meta small {
  color: var(--kiosk-text-muted);
  font-size: 0.76rem;
  font-weight: 800;
}

.face-row__pin {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 32px;
  padding: 0 9px;
  border-radius: 999px;
  background: rgba(45, 159, 99, 0.12);
  color: var(--kiosk-success);
  font-size: 0.68rem;
  font-weight: 900;
}

.face-row__pin--muted {
  background: rgba(96, 115, 124, 0.12);
  color: var(--kiosk-steel);
}

:global(html.layout-stack) .faces-hero,
:global(html.viewport-phone) .faces-hero,
:global(html.viewport-compact) .faces-hero,
:global(html.layout-stack) .faces-enroll__header,
:global(html.viewport-phone) .faces-enroll__header,
:global(html.viewport-compact) .faces-enroll__header {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.layout-stack) .faces-hero__metrics,
:global(html.viewport-phone) .faces-hero__metrics,
:global(html.viewport-compact) .faces-hero__metrics,
:global(html.layout-stack) .faces-form,
:global(html.viewport-phone) .faces-form,
:global(html.viewport-compact) .faces-form,
:global(html.layout-stack) .faces-capture,
:global(html.viewport-phone) .faces-capture,
:global(html.viewport-compact) .faces-capture {
  grid-template-columns: 1fr;
  width: 100%;
}

:global(html.layout-stack) .faces-field--number :deep(.el-input-number),
:global(html.viewport-phone) .faces-field--number :deep(.el-input-number),
:global(html.viewport-compact) .faces-field--number :deep(.el-input-number) {
  max-width: none;
}

:global(html.layout-stack) .faces-list__panel,
:global(html.viewport-phone) .faces-list__panel,
:global(html.viewport-compact) .faces-list__panel {
  max-height: none;
  overflow: visible;
}

:global(html.viewport-phone) .face-row,
:global(html.viewport-compact) .face-row {
  grid-template-columns: 56px minmax(0, 1fr);
}

:global(html.viewport-phone) .face-row__pin,
:global(html.viewport-compact) .face-row__pin {
  grid-column: 2;
  justify-self: start;
}
</style>
