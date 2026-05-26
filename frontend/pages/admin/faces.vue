<template>
  <div class="faces-admin">
    <main class="faces-workspace kiosk-split-layout kiosk-split-layout--side-last">
      <section class="faces-enroll kiosk-split-main">
        <div class="faces-enroll__top">
          <div class="faces-mode-toggle no-print">
            <el-segmented v-model="mode" :options="modeOptions" size="large" />
          </div>
          <div class="faces-form">
            <label class="faces-field">
              <span>{{ t('admin.faces.studentId') }}</span>
              <KioskInput v-model="form.userId" prefix-icon="badge" placeholder="user-001" :disabled="mode === 'read' || isEditing" />
            </label>
            <label class="faces-field">
              <span>{{ t('admin.faces.name') }}</span>
              <KioskInput v-model="form.name" prefix-icon="person" placeholder="Student name" :disabled="mode === 'read'" />
            </label>
            <label class="faces-field">
              <span>{{ t('admin.faces.grade') }}</span>
              <KioskInput v-model="form.grade" prefix-icon="school" placeholder="10th Grade" :disabled="mode === 'read'" />
            </label>
            <label class="faces-field">
              <span>{{ t('admin.faces.pin') }}</span>
              <KioskInput v-model="form.pin" prefix-icon="pin" type="password" :placeholder="isEditing ? t('admin.faces.pinKeep') : '123456'" :disabled="mode === 'read'" />
            </label>
            <label class="faces-field faces-field--number">
              <span>{{ t('admin.faces.balance') }}</span>
              <el-input-number v-model="form.balance" size="large" :min="0" :step="100" :disabled="mode === 'read'" />
            </label>
          </div>
          <div v-if="mode === 'write'" class="faces-actions">
            <KioskButton v-if="isEditing" variant="ghost" size="large" icon="close" @click="resetForm">
              {{ t('common.cancel') }}
            </KioskButton>
            <KioskButton variant="primary" size="xlarge" icon="save" :loading="saving" :disabled="!canSave" @click="saveFace">
              {{ isEditing ? t('admin.faces.updateFace') : t('admin.faces.saveFace') }}
            </KioskButton>
            <KioskButton v-if="isEditing" variant="danger" size="large" icon="delete" :loading="deleting" @click="deleteFace">
              {{ t('admin.faces.deleteFace') }}
            </KioskButton>
          </div>
        </div>

        <div v-if="mode === 'write'" class="faces-media">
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
          </aside>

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
              <el-tag>{{ t('admin.faces.mockDb') }}</el-tag>
              <h2>{{ t('admin.faces.enrolled', { count: faces.length }) }}</h2>
            </div>
            <KioskIcon name="database" size="lg" tone="steel" :filled="true" />
          </div>

          <el-empty v-if="faces.length === 0" :description="t('admin.faces.empty')" :image-size="120" />

          <div v-else class="faces-scroll kiosk-scroll-panel">
            <article
              v-for="face in faces"
              :key="face.id"
              class="face-row"
              :class="{
                'face-row--selected': mode === 'write' && editingId === face.id,
                'face-row--clickable': mode === 'write',
              }"
              @click="mode === 'write' && selectFace(face)"
            >
              <img :src="face.imagePreview || face.photo" :alt="face.name" class="face-row__thumb" >
              <div class="face-row__meta">
                <strong>{{ face.name }}</strong>
                <span>{{ face.userId }} &middot; {{ face.grade }}</span>
                <small>{{ face.engine }} &middot; {{ face.descriptorLength }}d</small>
              </div>
              <div class="face-row__right">
                <span v-if="face.balance !== undefined" class="face-row__balance">{{ formatCurrency(face.balance) }}</span>
                <span class="face-row__pin" :class="{ 'face-row__pin--muted': !face.hasPin }">
                  <KioskIcon :name="face.hasPin ? 'lock' : 'lock_open'" size="xs" :tone="face.hasPin ? 'success' : 'steel'" :filled="true" />
                </span>
              </div>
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
import { formatCurrency } from '~/utils/formatCurrency'
import { definePageMeta, useI18n } from '#imports'

definePageMeta({
  layout: 'admin',
  ssr: false,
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
  balance?: number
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
const deleting = ref(false)
const message = ref('')
const messageType = ref<'success' | 'warning' | 'info' | 'error'>('info')
const editingId = ref<string | null>(null)

const mode = ref<'read' | 'write'>('read')
const modeOptions = computed(() => [
  { label: t('admin.faces.readOnly'), value: 'read' },
  { label: t('admin.faces.writeAccess'), value: 'write' },
])

const form = reactive({
  userId: '',
  name: '',
  grade: '',
  pin: '123456',
  balance: 2500,
})

const isEditing = computed(() => mode.value === 'write' && editingId.value !== null)

const canSave = computed(() => {
  if (isEditing.value) {
    return Boolean(form.userId && form.name && form.grade)
  }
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

function selectFace(face: FaceListItem) {
  resetMedia()
  editingId.value = face.id
  form.userId = face.userId
  form.name = face.name
  form.grade = face.grade
  form.pin = ''
  form.balance = face.balance ?? 2500
}

function resetForm() {
  editingId.value = null
  form.userId = ''
  form.name = ''
  form.grade = ''
  form.pin = '123456'
  form.balance = 2500
  resetMedia()
}

function resetMedia() {
  imagePreview.value = ''
  mockDescriptor.value = null
  stopCamera()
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
    if (isEditing.value) {
      const result = await $fetch<{ face: FaceListItem }>(`/api/admin/faces/${editingId.value}`, {
        method: 'PUT',
        body: {
          name: form.name,
          grade: form.grade,
          pin: form.pin || undefined,
          balance: form.balance,
          imageData: imagePreview.value || undefined,
          descriptor: mockDescriptor.value || undefined,
        },
      })
      showMessage(t('admin.faces.updated', { name: result.face.name }), 'success')
      toast.showSuccess(t('admin.faces.updated', { name: result.face.name }))
    } else {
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
    }
    resetForm()
    await loadFaces()
  } catch (error) {
    const fallback = isEditing.value ? t('admin.faces.updateFailed') : t('admin.faces.saveFailed')
    showMessage(error instanceof Error ? error.message : fallback, 'error')
    toast.showError(fallback)
  } finally {
    saving.value = false
  }
}

async function deleteFace() {
  if (!editingId.value) return
  deleting.value = true
  message.value = ''
  try {
    await $fetch(`/api/admin/faces/${editingId.value}`, { method: 'DELETE' })
    showMessage(t('admin.faces.deleted'), 'success')
    toast.showSuccess(t('admin.faces.deleted'))
    resetForm()
    await loadFaces()
  } catch (error) {
    const fallback = t('admin.faces.deleteFailed')
    showMessage(error instanceof Error ? error.message : fallback, 'error')
    toast.showError(fallback)
  } finally {
    deleting.value = false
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

.faces-enroll,
.faces-list__panel {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 30px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
}

.faces-enroll {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 22px;
  min-height: 0;
  overflow-y: auto;
}

.faces-enroll__top {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.faces-mode-toggle {
  display: flex;
  justify-content: flex-end;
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

.faces-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.faces-actions :last-child {
  margin-left: auto;
}

.faces-media {
  display: grid;
  grid-template-columns: minmax(180px, 220px) minmax(280px, 1fr);
  gap: 18px;
  align-items: start;
}

.faces-tools {
  display: flex;
  flex-direction: column;
  gap: 10px;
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
  background: rgba(17, 24, 23, 0.2);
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

.hidden-file-input,
.hidden-canvas {
  display: none;
}

.faces-message {
  margin-top: 0;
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
  transition: border-color 0.15s, box-shadow 0.15s;
}

.face-row--clickable {
  cursor: pointer;
}

.face-row--clickable:hover {
  border-color: rgba(20, 110, 104, 0.3);
  box-shadow: 0 0 0 2px rgba(20, 110, 104, 0.08);
}

.face-row--selected {
  border-color: rgba(20, 110, 104, 0.5);
  box-shadow: 0 0 0 3px rgba(20, 110, 104, 0.15);
  background: rgba(20, 110, 104, 0.06);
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

.face-row__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.face-row__balance {
  font-family: var(--kiosk-display-font);
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--kiosk-accent);
  white-space: nowrap;
}

.face-row__pin {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 28px;
  padding: 0 9px;
  border-radius: 999px;
  background: rgba(45, 159, 99, 0.12);
  color: var(--kiosk-success);
}

.face-row__pin--muted {
  background: rgba(96, 115, 124, 0.12);
  color: var(--kiosk-steel);
}

:global(html.layout-stack) .faces-enroll__header,
:global(html.viewport-phone) .faces-enroll__header,
:global(html.viewport-compact) .faces-enroll__header {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.layout-stack) .faces-form,
:global(html.viewport-phone) .faces-form,
:global(html.viewport-compact) .faces-form,
:global(html.layout-stack) .faces-media,
:global(html.viewport-phone) .faces-media,
:global(html.viewport-compact) .faces-media {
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

:global(html.viewport-phone) .face-row__right,
:global(html.viewport-compact) .face-row__right {
  grid-column: 2;
  flex-direction: row;
  justify-self: start;
}
</style>
