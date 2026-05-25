<template>
  <div class="faces-admin">
    <header class="admin-header kiosk-surface">
      <div>
        <p class="admin-kicker">{{ t('admin.faces.kicker') }}</p>
        <h1 class="kiosk-title admin-page-title">{{ t('admin.faces.title') }}</h1>
      </div>
      <div class="admin-actions">
        <el-button size="large" round @click="router.push('/')">{{ t('admin.faces.kiosk') }}</el-button>
        <el-button type="primary" size="large" round :loading="loadingFaces" @click="loadFaces(true)">
          {{ t('admin.faces.refresh') }}
        </el-button>
      </div>
    </header>

    <main class="admin-grid kiosk-split-layout kiosk-split-layout--side-last">
      <section class="enrollment-panel kiosk-surface kiosk-split-main">
        <div class="panel-heading">
          <h2 class="kiosk-title admin-section-title">{{ t('admin.faces.panelTitle') }}</h2>
          <el-tag :type="sourceTagType" size="large" effect="dark">{{ sourceStatus }}</el-tag>
        </div>

        <div class="form-grid">
          <label class="field">
            <span>{{ t('admin.faces.studentId') }}</span>
            <el-input v-model="form.userId" size="large" placeholder="user-001" />
          </label>
          <label class="field">
            <span>{{ t('admin.faces.name') }}</span>
            <el-input v-model="form.name" size="large" placeholder="Student name" />
          </label>
          <label class="field">
            <span>{{ t('admin.faces.grade') }}</span>
            <el-input v-model="form.grade" size="large" placeholder="10th Grade" />
          </label>
          <label class="field">
            <span>{{ t('admin.faces.pin') }}</span>
            <el-input v-model="form.pin" size="large" placeholder="1234" show-password />
          </label>
          <label class="field">
            <span>{{ t('admin.faces.balance') }}</span>
            <el-input-number v-model="form.balance" size="large" :min="0" :step="100" />
          </label>
        </div>

        <div class="capture-grid">
          <div class="camera-pane">
            <video ref="videoRef" autoplay muted playsinline class="camera-preview" />
            <img v-if="imagePreview" :src="imagePreview" alt="Captured face" class="captured-preview" />
            <canvas ref="canvasRef" class="hidden-canvas" />
          </div>

          <div class="capture-actions">
            <el-button size="large" round @click="startCamera">{{ t('admin.faces.startCamera') }}</el-button>
            <el-button size="large" round :disabled="!isCameraReady" @click="captureFromCamera">
              {{ t('admin.faces.capture') }}
            </el-button>
            <input
              ref="fileInputRef"
              class="hidden-file-input"
              type="file"
              accept="image/*"
              @change="handleUpload"
            >
            <el-button size="large" round @click="fileInputRef?.click()">
              {{ t('admin.faces.uploadPhoto') }}
            </el-button>
            <el-button size="large" round @click="generateMockDescriptor">
              {{ t('admin.faces.generateMock') }}
            </el-button>
            <el-button
              type="primary"
              size="large"
              round
              :loading="saving"
              :disabled="!canSave"
              @click="saveFace"
            >
              {{ t('admin.faces.saveFace') }}
            </el-button>
          </div>
        </div>

        <el-alert
          v-if="message"
          :title="message"
          :type="messageType"
          show-icon
          :closable="false"
        />
      </section>

      <section class="faces-list kiosk-surface kiosk-split-side kiosk-sticky-panel">
        <div class="list-header">
          <h2 class="kiosk-title admin-section-title">{{ t('admin.faces.mockDb') }}</h2>
          <span>{{ t('admin.faces.enrolled', { count: faces.length }) }}</span>
        </div>

        <div v-if="faces.length === 0" class="empty-state">
          {{ t('admin.faces.empty') }}
        </div>

        <div v-else class="face-scroll">
          <article v-for="face in faces" :key="face.id" class="face-row">
            <img :src="face.imagePreview || face.photo" :alt="face.name" class="face-thumb" />
            <div class="face-meta">
              <strong>{{ face.name }}</strong>
              <span>{{ face.userId }} · {{ face.grade }}</span>
              <small>{{ face.engine }} · {{ face.descriptorLength }} dimensions</small>
            </div>
            <el-tag type="success" effect="dark">PIN</el-tag>
          </article>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useKioskToast } from '~/composables/useKioskToast'
import { useI18n, useRouter } from '#imports'

interface FaceListItem {
  id: string
  userId: string
  name: string
  grade: string
  photo: string
  imagePreview?: string
  engine: string
  descriptorLength: number
}

const router = useRouter()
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

const sourceTagType = computed(() => {
  if (imagePreview.value || mockDescriptor.value) return 'success'
  return 'info'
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
  gap: 14px;
  color: var(--kiosk-text);
  padding-bottom: 32px;
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 20px 24px;
  position: sticky;
  top: 0;
  z-index: 20;
  border-radius: var(--kiosk-radius-lg);
  backdrop-filter: blur(18px);
}

.admin-kicker {
  margin: 0 0 4px;
  color: var(--kiosk-text-muted);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0;
}

.admin-header h1,
.enrollment-panel h2,
.faces-list h2 {
  margin: 0;
}

.admin-page-title {
  font-size: 1.85rem;
}

.admin-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: flex-end;
}

.admin-grid {
  --kiosk-side-width: 400px;
  flex: 1;
  align-items: start;
  padding-bottom: 8px;
}

.enrollment-panel,
.faces-list {
  padding: 24px;
}

.admin-section-title {
  font-size: 1.2rem;
}

.panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 20px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-weight: 700;
  color: var(--kiosk-text);
}

.field :deep(.el-input-number) {
  width: 100%;
  max-width: 240px;
}

.field :deep(.el-input-number__decrease),
.field :deep(.el-input-number__increase) {
  width: 56px;
}

.capture-grid {
  display: grid;
  grid-template-columns: minmax(320px, 1fr) minmax(220px, 260px);
  gap: 20px;
  margin: 24px 0;
  align-items: start;
}

.camera-pane {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: var(--kiosk-radius-md);
  background: #111827;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.camera-preview,
.captured-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.camera-preview {
  transform: scaleX(-1);
}

.captured-preview {
  position: absolute;
  inset: 0;
}

.hidden-canvas {
  display: none;
}

.hidden-file-input {
  display: none;
}

.capture-actions {
  position: sticky;
  top: 0;
  align-self: start;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.capture-actions :deep(.el-button) {
  width: 100%;
  min-height: 52px;
}

.list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.list-header span {
  color: var(--kiosk-text-muted);
  font-weight: 700;
}

.empty-state {
  padding: 32px;
  text-align: center;
  color: var(--kiosk-text-muted);
  background: var(--kiosk-surface-soft);
  border-radius: var(--kiosk-radius-md);
}

.faces-list {
  align-self: start;
  max-height: calc(100dvh - var(--kiosk-safe-top) - var(--kiosk-safe-bottom) - 152px);
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.face-scroll {
  flex: 1;
  min-height: 0;
  max-height: calc(100dvh - var(--kiosk-safe-top) - var(--kiosk-safe-bottom) - 248px);
  overflow-y: auto;
  padding-right: 4px;
}

.face-row {
  display: grid;
  grid-template-columns: 64px 1fr auto;
  align-items: center;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid #edf2f7;
}

.face-row:last-child {
  border-bottom: 0;
}

.face-thumb {
  width: 64px;
  height: 64px;
  border-radius: 10px;
  object-fit: cover;
  background: #edf2f7;
}

.face-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.face-meta strong {
  color: var(--kiosk-text);
}

.face-meta span {
  overflow-wrap: anywhere;
}

.face-meta span,
.face-meta small {
  color: var(--kiosk-text-muted);
}

:global(html.layout-stack) .admin-header {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.layout-stack) .admin-actions {
  width: 100%;
  justify-content: stretch;
}

:global(html.layout-stack) .admin-actions :deep(.el-button) {
  flex: 1 1 220px;
}

:global(html.layout-stack) .capture-grid {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .capture-actions {
  position: static;
}

:global(html.layout-stack) .faces-list {
  max-height: none;
  overflow: visible;
}

:global(html.layout-stack) .face-scroll {
  max-height: none;
  overflow: visible;
  padding-right: 0;
}

:global(html.layout-stack) .form-grid {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .field :deep(.el-input-number) {
  max-width: none;
}

:global(html.layout-stack) .face-row {
  grid-template-columns: 56px 1fr;
  align-items: start;
}

:global(html.layout-stack) .face-row :deep(.el-tag) {
  grid-column: 2;
  justify-self: start;
}

:global(html.viewport-tablet-portrait) .admin-grid,
:global(html.viewport-phone) .admin-grid,
:global(html.viewport-compact) .admin-grid {
  padding-bottom: 24px;
}

:global(html.viewport-phone) .admin-header,
:global(html.viewport-compact) .admin-header {
  padding: 18px;
}

:global(html.viewport-phone) .enrollment-panel,
:global(html.viewport-phone) .faces-list,
:global(html.viewport-compact) .enrollment-panel,
:global(html.viewport-compact) .faces-list {
  padding: 20px;
}

:global(html.viewport-phone) .form-grid,
:global(html.viewport-compact) .form-grid {
  grid-template-columns: 1fr;
}

:global(html.viewport-phone) .field :deep(.el-input-number),
:global(html.viewport-compact) .field :deep(.el-input-number) {
  max-width: none;
}

:global(html.viewport-phone) .face-row,
:global(html.viewport-compact) .face-row {
  grid-template-columns: 56px 1fr;
  align-items: start;
}

:global(html.viewport-phone) .face-row :deep(.el-tag),
:global(html.viewport-compact) .face-row :deep(.el-tag) {
  grid-column: 2;
  justify-self: start;
}

:global(html.viewport-compact) .faces-admin {
  gap: 12px;
  padding-bottom: 20px;
}

:global(html.viewport-compact) .capture-grid {
  gap: 16px;
  margin: 20px 0;
}

:global(html.viewport-compact) .empty-state {
  padding: 24px 18px;
}
</style>
