<template>
  <div class="faces-admin">
    <!-- ── Migration Banner ──────────────────────────────────────────── -->
    <AdminFacesMigrationBanner
      v-if="migrationCount > 0"
      :title="migrationBannerTitle"
      :description="migrationDescription"
      :migrating="migrating"
      :progress="migrationProgress"
      :student-name="migratingStudentName"
      :success-count="migrateSuccessCount"
      :fail-count="migrateFailCount"
      :reconnecting="migrateReconnecting"
      :reconnect-attempt="reconnectAttempt"
      :max-reconnect="MAX_RECONNECT"
      @migrate="runMigration"
      @dismiss="dismissMigration"
    />

    <!-- ── Main workspace ────────────────────────────────────────────── -->
    <main class="faces-workspace kiosk-split-layout kiosk-split-layout--side-last">
      <!-- left: table + enroll panel -->
      <section class="faces-main kiosk-split-main">
        <div class="faces-table-wrap">
          <el-table
            ref="tableRef"
            :data="faces"
            style="width: 100%"
            height="100%"
            @row-click="handleRowClick"
          >
          <el-table-column label="" width="64">
            <template #default="{ row }">
              <el-avatar
                :size="48"
                :src="row.imagePreview || row.photo"
                shape="square"
              />
            </template>
          </el-table-column>
          <el-table-column prop="name" :label="t('admin.faces.name')" min-width="160" />
          <el-table-column prop="userId" :label="t('admin.faces.studentId')" width="140" />
          <el-table-column :label="t('admin.faces.status')" width="160">
            <template #default="{ row }">
              <el-tag
                :type="descriptorTagType(row)"
                :effect="descriptorTagEffect(row)"
                size="large"
              >
                {{ descriptorTagLabel(row) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="t('admin.faces.actions')" width="240" fixed="right">
            <template #default="{ row }">
              <div class="table-actions">
                <KioskButton
                  variant="ghost"
                  size="small"
                  icon="photo_camera"
                  @click.stop="openRecapture(row)"
                />
                <KioskButton
                  variant="ghost"
                  size="small"
                  icon="science"
                  @click.stop="testRecognition(row)"
                />
                <KioskButton
                  variant="ghost"
                  size="small"
                  icon="delete"
                  tone="danger"
                  @click.stop="confirmDelete(row)"
                />
              </div>
            </template>
          </el-table-column>
        </el-table>
        </div>

        <!-- enroll/edit panel (collapsible) -->
        <Transition name="slide-up">
          <section v-if="showForm" class="faces-enroll">
            <div class="faces-enroll__head">
              <h3>{{ isEditing ? t('admin.faces.editFace') : t('admin.faces.enrollNew') }}</h3>
              <KioskButton variant="ghost" size="small" icon="close" @click="closeForm" />
            </div>
            <KioskErrorBoundary
              :reset-key="facesFormBoundaryKey"
              :eyebrow="t('admin.faces.enrollNew')"
              :title="t('recovery.enrollment.title')"
              :description="t('recovery.enrollment.description')"
              :retry-label="t('recovery.actions.retryEnrollment')"
              :secondary-label="t('common.close')"
              secondary-icon="close"
              @reset="resetFacesFormBoundary"
              @secondary="closeForm"
              @captured="handleBoundaryCaptured('admin-faces-form', $event)"
            >
              <div class="faces-enroll__body">
                <div class="faces-form">
                  <label class="faces-field">
                    <span>{{ t('admin.faces.studentId') }}</span>
                    <KioskInput v-model="form.userId" prefix-icon="badge" placeholder="user-001" :disabled="isEditing" />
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
                    <KioskInput v-model="form.pin" prefix-icon="pin" type="password" :placeholder="isEditing ? t('admin.faces.pinKeep') : '123456'" />
                  </label>
                  <label class="faces-field faces-field--number">
                    <span>{{ t('admin.faces.balance') }}</span>
                    <el-input-number v-model="form.balance" size="large" :min="0" :step="100" />
                  </label>
                </div>
                <div class="faces-media">
                  <aside class="faces-tools">
                    <input ref="fileInputRef" class="hidden-file-input" type="file" accept="image/*" @change="handleUpload">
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
                      <img v-if="imagePreview" :src="imagePreview" alt="Captured" class="camera-card__image">
                      <canvas ref="canvasRef" class="hidden-canvas" />
                      <div v-if="!imagePreview && !isCameraReady" class="camera-card__overlay">
                        <KioskIcon name="photo_camera" size="xl" tone="steel" :filled="true" />
                        <span>{{ t('admin.faces.sourceMissing') }}</span>
                      </div>
                    </div>
                    <div class="camera-card__status" :class="sourceClass">
                      <KioskIcon :name="sourceIcon" size="sm" :tone="sourceTone" :filled="true" />
                      <span>{{ sourceStatus }}</span>
                      <span v-if="descriptorDim" class="camera-card__dim">{{ descriptorDim }}d</span>
                    </div>
                  </section>
                </div>
              </div>
              <div class="faces-enroll__foot">
                <KioskButton variant="ghost" size="large" icon="close" @click="closeForm">
                  {{ t('common.cancel') }}
                </KioskButton>
                <KioskButton variant="primary" size="xlarge" icon="save" :loading="saving" :disabled="!canSave" @click="saveFace">
                  {{ isEditing ? t('admin.faces.updateFace') : t('admin.faces.saveFace') }}
                </KioskButton>
                <KioskButton v-if="isEditing" variant="danger" size="large" icon="delete" :loading="deleting" @click="requestDeleteCurrent">
                  {{ t('admin.faces.deleteFace') }}
                </KioskButton>
              </div>
            </KioskErrorBoundary>
          </section>
        </Transition>
      </section>

      <!-- right: sticky list (sidebar) -->
      <aside class="faces-sidebar kiosk-split-side">
        <div class="faces-sidebar__panel kiosk-sticky-panel">
          <div class="faces-sidebar__header">
            <div>
                <el-tag type="success">{{ t('admin.storage.persisted') }}</el-tag>
              <h2>{{ t('admin.faces.enrolled', { count: faces.length }) }}</h2>
            </div>
            <KioskIcon name="database" size="lg" tone="steel" :filled="true" />
          </div>
          <div class="faces-sidebar__stats">
            <div class="stat-chip stat-chip--ready">
              <span>{{ readyCount }}</span>
              <small>{{ t('admin.faces.ready512') }}</small>
            </div>
            <div class="stat-chip stat-chip--pending">
              <span>{{ pendingCount }}</span>
              <small>{{ t('admin.faces.pending128') }}</small>
            </div>
            <div class="stat-chip stat-chip--empty">
              <span>{{ unregisteredCount }}</span>
              <small>{{ t('admin.faces.unregistered') }}</small>
            </div>
          </div>
          <div class="faces-sidebar__actions">
            <KioskButton variant="secondary" size="large" icon="add" block @click="openNewForm">
              {{ t('admin.faces.enrollNew') }}
            </KioskButton>
            <KioskButton variant="ghost" size="large" icon="refresh" block :loading="loadingFaces" @click="loadFaces(true)">
              {{ t('common.refresh') }}
            </KioskButton>
          </div>
          <el-empty v-if="faces.length === 0" :description="t('admin.faces.empty')" :image-size="80" />
          <TransitionGroup v-else name="list" tag="div" class="faces-sidebar__scroll kiosk-scroll-panel">
            <article
              v-for="face in faces"
              :key="face.id"
              class="face-card"
              :class="{ 'face-card--selected': editingId === face.id }"
              @click="selectFace(face)"
            >
              <img :src="face.imagePreview || face.photo" :alt="face.name" class="face-card__thumb">
              <div class="face-card__meta">
                <strong>{{ face.name }}</strong>
                <span>{{ face.userId }} &middot; {{ face.grade }}</span>
                <el-tag :type="descriptorTagType(face)" :effect="descriptorTagEffect(face)" size="small">
                  {{ descriptorTagLabel(face) }}
                </el-tag>
              </div>
              <div class="face-card__right">
                <span v-if="face.balance !== undefined" class="face-card__balance">{{ formatCurrency(face.balance) }}</span>
                <span class="face-card__pin" :class="{ 'face-card__pin--muted': !face.hasPin }">
                  <KioskIcon :name="face.hasPin ? 'lock' : 'lock_open'" size="xs" :tone="face.hasPin ? 'success' : 'steel'" :filled="true" />
                </span>
              </div>
            </article>
          </TransitionGroup>
        </div>
      </aside>
    </main>

    <!-- ── Delete confirmation dialog ─────────────────────────────────── -->
    <AdminFaceDeleteDialog
      v-model="deleteConfirmVisible"
      :target="deleteTarget"
      :deleting="deleting"
      @cancel="cancelDeleteFace"
      @confirm="deleteFace"
    />

    <!-- ── Recapture dialog ───────────────────────────────────────────── -->
    <el-dialog
      v-model="recaptureVisible"
      :title="t('admin.faces.recapture')"
      width="min(92vw, 520px)"
      top="8vh"
      destroy-on-close
      @closed="closeRecaptureDialog"
    >
      <div class="recapture-dialog">
        <video ref="recaptureVideoRef" autoplay muted playsinline class="recapture-video" />
        <img v-if="recapturePreview" :src="recapturePreview" alt="Captured" class="recapture-preview">
        <canvas ref="recaptureCanvasRef" class="hidden-canvas" />
      </div>
      <template #footer>
        <div class="recapture-dialog__actions">
          <KioskButton variant="secondary" size="large" icon="close"       @click="closeRecaptureDialog">
            {{ t('common.cancel') }}
          </KioskButton>
          <KioskButton variant="primary" size="large" icon="camera" :disabled="!recaptureReady" @click="doRecapture">
            {{ t('admin.faces.capture') }}
          </KioskButton>
          <KioskButton variant="success" size="large" icon="save" :disabled="!recapturePreview" :loading="recaptureSaving" @click="saveRecapture">
            {{ t('common.save') }}
          </KioskButton>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElNotification } from 'element-plus'
import type { KioskTone } from '~/constants/kioskPresentation'
import { useKioskToast } from '~/composables/useKioskToast'
import { formatCurrency } from '~/utils/formatCurrency'
import { definePageMeta, useI18n } from '#imports'

definePageMeta({ layout: 'admin', ssr: false, middleware: 'admin-auth' })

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

const tableRef = ref<any>(null)
const faces = ref<FaceListItem[]>([])
const loadingFaces = ref(false)

// ── form state ────────────────────────────────────────────────────────
const showForm = ref(false)
const editingId = ref<string | null>(null)
const isEditing = computed(() => editingId.value !== null)

const form = reactive({
  userId: '',
  name: '',
  grade: '',
  pin: '',
  balance: 2500,
})

const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const stream = ref<MediaStream | null>(null)
const isCameraReady = ref(false)
const imagePreview = ref('')
const mockDescriptor = ref<number[] | null>(null)
const facesFormBoundaryKey = ref(0)
const descriptorDim = computed(() => {
  if (mockDescriptor.value) return mockDescriptor.value.length
  return 0
})

// ── migration banner ──────────────────────────────────────────────────
const migrationDismissed = ref(false)
const migrating = ref(false)
const migrationProgress = ref(0)
const migratingStudentName = ref('')
const migrateSuccessCount = ref(0)
const migrateFailCount = ref(0)
const migrateReconnecting = ref(false)
const reconnectAttempt = ref(0)
const MAX_RECONNECT = 3

const migrationCount = computed(() =>
  faces.value.filter(f => f.engine !== 'arcface_buffalo_l').length
)

const migrationBannerTitle = computed(() =>
  t('admin.faces.migrationBannerTitle', { count: migrationCount.value })
)

const migrationDescription = computed(() =>
  t('admin.faces.migrationDesc', { count: migrationCount.value })
)

// ── status helpers ────────────────────────────────────────────────────
const readyCount = computed(() =>
  faces.value.filter(f => f.engine === 'arcface_buffalo_l').length
)

const pendingCount = computed(() =>
  faces.value.filter(f => f.engine !== 'arcface_buffalo_l' && f.engine !== 'mock-seed' && f.engine !== 'numpy-fallback').length
)

const unregisteredCount = computed(() =>
  faces.value.filter(f => f.engine === 'mock-seed' || f.engine === 'numpy-fallback').length
)

function descriptorTagType(row: FaceListItem): 'success' | 'warning' | 'info' {
  if (row.engine === 'arcface_buffalo_l') return 'success'
  if (row.engine === 'mock-seed' || row.engine === 'numpy-fallback') return 'info'
  return 'warning'
}

function descriptorTagEffect(row: FaceListItem): 'dark' | 'plain' {
  return row.engine === 'arcface_buffalo_l' ? 'dark' : 'plain'
}

function descriptorTagLabel(row: FaceListItem): string {
  if (row.engine === 'arcface_buffalo_l') return `512D ${t('admin.faces.ready')}`
  if (row.descriptorLength === 128) return `128D ${t('admin.faces.pending')}`
  if (row.engine === 'mock-seed' || row.engine === 'numpy-fallback') return t('admin.faces.unregistered')
  return `${row.descriptorLength}D ${t('admin.faces.legacy')}`
}

const canSave = computed(() => {
  if (isEditing.value) return Boolean(form.userId && form.name && form.grade)
  return Boolean(form.userId && form.name && form.grade && form.pin && (imagePreview.value || mockDescriptor.value))
})

// ── source status ─────────────────────────────────────────────────────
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

// ── lifecycle ─────────────────────────────────────────────────────────
onMounted(() => loadFaces({ retryTransient: true }))

onBeforeUnmount(() => stopCamera())

function getFacesErrorStatus(error: any): number {
  return Number(error?.statusCode ?? error?.data?.statusCode ?? error?.response?.status ?? 0)
}

function getFacesErrorCode(error: any): string {
  return String(error?.data?.code || '')
}

function getFacesThrottleMessage(error: any, fallbackKey: string): string {
  const statusCode = getFacesErrorStatus(error)
  const errorCode = getFacesErrorCode(error)

  if (statusCode !== 429) {
    return t(fallbackKey)
  }

  if (errorCode === 'ADMIN_FACE_LIST_COOLDOWN' || errorCode === 'ADMIN_FACE_LIST_RATE_LIMITED') {
    return t('admin.faces.listRateLimited')
  }

  if (errorCode === 'ADMIN_FACE_ENCODE_COOLDOWN' || errorCode === 'ADMIN_FACE_ENCODE_RATE_LIMITED') {
    return t('admin.faces.saveRateLimited')
  }

  if (errorCode === 'ADMIN_FACE_DELETE_COOLDOWN' || errorCode === 'ADMIN_FACE_DELETE_RATE_LIMITED') {
    return t('admin.faces.deleteRateLimited')
  }

  if (errorCode === 'ADMIN_FACE_MIGRATION_RUNNING' || errorCode === 'ADMIN_FACE_MIGRATION_COOLDOWN') {
    return t('admin.faces.migrationLocked')
  }

  if (errorCode === 'FACE_RECOGNITION_COOLDOWN' || errorCode === 'FACE_RECOGNITION_RATE_LIMITED') {
    return t('admin.faces.testRateLimited')
  }

  return t(fallbackKey)
}

function shouldRetryFaceListLoad(error: any): boolean {
  const statusCode = getFacesErrorStatus(error)
  const errorCode = getFacesErrorCode(error)

  return statusCode === 401
    || statusCode === 403
    || errorCode === 'ADMIN_FACE_LIST_COOLDOWN'
}

async function loadFaces(options: boolean | { notify?: boolean; retryTransient?: boolean } = false) {
  const notify = typeof options === 'boolean' ? options : Boolean(options.notify)
  const retryTransient = typeof options === 'boolean' ? false : Boolean(options.retryTransient)
  loadingFaces.value = true
  try {
    let result: { faces: FaceListItem[] }
    try {
      result = await $fetch<{ faces: FaceListItem[] }>('/api/admin/faces')
    } catch (error: any) {
      if (!retryTransient || !shouldRetryFaceListLoad(error)) {
        throw error
      }

      await new Promise(resolve => setTimeout(resolve, 350))
      result = await $fetch<{ faces: FaceListItem[] }>('/api/admin/faces')
    }

    faces.value = result.faces
    if (notify) toast.showSuccess(t('admin.faces.refreshed'))
  } catch (error: any) {
    toast.showError(getFacesThrottleMessage(error, 'common.error'))
  } finally {
    loadingFaces.value = false
  }
}

// ── table interactions ────────────────────────────────────────────────
function handleRowClick(row: FaceListItem) {
  selectFace(row)
}

function openNewForm() {
  resetForm()
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  resetForm()
}

function selectFace(face: FaceListItem) {
  editingId.value = face.id
  form.userId = face.userId
  form.name = face.name
  form.grade = face.grade
  form.pin = ''
  form.balance = face.balance ?? 2500
  showForm.value = true
}

function resetForm() {
  editingId.value = null
  form.userId = ''
  form.name = ''
  form.grade = ''
  form.pin = ''
  form.balance = 2500
  resetMedia()
}

function resetMedia() {
  imagePreview.value = ''
  mockDescriptor.value = null
  stopCamera()
}

function resetFacesFormBoundary() {
  resetMedia()
  facesFormBoundaryKey.value++
}

function handleBoundaryCaptured(surface: string, payload: { error: unknown; info: string }) {
  if (import.meta.dev) {
    console.error(`[AdminFacesBoundary:${surface}]`, payload.info, payload.error)
  }
}

// ── camera ────────────────────────────────────────────────────────────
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
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
  imagePreview.value = canvas.toDataURL('image/jpeg', 0.88)
  mockDescriptor.value = null
}

function handleUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    imagePreview.value = String(reader.result || '')
    mockDescriptor.value = null
    input.value = ''
  }
  reader.readAsDataURL(file)
}

function generateMockDescriptor() {
  const seed = `${form.userId}:${form.name}:${Date.now()}`
  mockDescriptor.value = Array.from({ length: 512 }, (_, idx) => {
    const code = seed.charCodeAt(idx % seed.length) || 17
    return Number((Math.sin(code * (idx + 1)) * 0.75).toFixed(6))
  })
  imagePreview.value = ''
  showMessage(t('admin.faces.mockReady'), 'info')
}

// ── CRUD ──────────────────────────────────────────────────────────────
const saving = ref(false)
const deleting = ref(false)
const deleteConfirmVisible = ref(false)
const deleteTarget = ref<FaceListItem | null>(null)
const message = ref('')
const messageType = ref<'success' | 'warning' | 'info' | 'error'>('info')

async function saveFace() {
  saving.value = true
  message.value = ''
  try {
    if (isEditing.value) {
      await $fetch<{ face: FaceListItem }>(`/api/admin/faces/${editingId.value}`, {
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
      toast.showSuccess(t('admin.faces.updated', { name: form.name }))
    } else {
      await $fetch<{ face: FaceListItem }>('/api/admin/faces', {
        method: 'POST',
        body: {
          ...form,
          imageData: imagePreview.value || undefined,
          descriptor: mockDescriptor.value || undefined,
        },
      })
      toast.showSuccess(t('admin.faces.saved', { name: form.name, engine: 'arcface_buffalo_l' }))
    }
    closeForm()
    await loadFaces()
  } catch (error: any) {
    toast.showError(getFacesThrottleMessage(error, 'admin.faces.saveFailed'))
  } finally {
    saving.value = false
  }
}

async function deleteFace() {
  const target = deleteTarget.value
  if (!target) return

  deleting.value = true
  try {
    await $fetch(`/api/admin/faces/${target.id}`, { method: 'DELETE' })
    toast.showSuccess(t('admin.faces.deleted'))
    if (editingId.value === target.id) {
      closeForm()
    }
    deleteConfirmVisible.value = false
    deleteTarget.value = null
    await loadFaces()
  } catch (error: any) {
    toast.showError(getFacesThrottleMessage(error, 'admin.faces.deleteFailed'))
  } finally {
    deleting.value = false
  }
}

function confirmDelete(row: FaceListItem) {
  deleteTarget.value = row
  deleteConfirmVisible.value = true
}

function requestDeleteCurrent() {
  const current = faces.value.find(face => face.id === editingId.value)
  if (current) {
    confirmDelete(current)
    return
  }

  if (editingId.value) {
    confirmDelete({
      id: editingId.value,
      userId: form.userId,
      name: form.name,
      grade: form.grade,
      photo: imagePreview.value,
      engine: '',
      descriptorLength: 0,
      hasPin: Boolean(form.pin),
      balance: form.balance,
    })
  }
}

function cancelDeleteFace() {
  if (deleting.value) return
  deleteConfirmVisible.value = false
  deleteTarget.value = null
}

// ── migration logic ───────────────────────────────────────────────────
function dismissMigration() {
  migrationDismissed.value = true
}

function runMigration() {
  migrating.value = true
  migrationProgress.value = 0
  migratingStudentName.value = ''
  migrateSuccessCount.value = 0
  migrateFailCount.value = 0
  migrateReconnecting.value = false
  reconnectAttempt.value = 0

  let eventSource: EventSource | null = null
  let closedByUs = false

  async function connect(): Promise<void> {
    if (closedByUs) return
    eventSource?.close()

    try {
      await $fetch('/api/admin/faces/migrate/sse', {
        query: { dryRun: 'true' },
      })
    } catch (error: any) {
      closedByUs = true
      migrating.value = false
      toast.showError(getFacesThrottleMessage(error, 'admin.faces.migrationFailed'))
      return
    }

    eventSource = new EventSource('/api/admin/faces/migrate/sse')

    eventSource.addEventListener('progress', (e: MessageEvent) => {
      migrateReconnecting.value = false
      const data = JSON.parse(e.data)
      migrationProgress.value = data.percent
      migratingStudentName.value = data.currentStudent || ''
      migrateSuccessCount.value = data.successCount ?? 0
      migrateFailCount.value = data.failCount ?? 0
    })

    eventSource.addEventListener('complete', () => {
      closedByUs = true
      eventSource?.close()
      eventSource = null
      migrating.value = false
      migrationDismissed.value = true
      loadFaces()
      toast.showSuccess(t('admin.faces.migrationDone'))
    })

    eventSource.addEventListener('error', () => {
      if (closedByUs) return

      eventSource?.close()
      eventSource = null

      if (reconnectAttempt.value < MAX_RECONNECT) {
        reconnectAttempt.value++
        migrateReconnecting.value = true
        setTimeout(connect, 2000 * reconnectAttempt.value)
      } else {
        closedByUs = true
        migrating.value = false
        ElNotification({
          title: t('admin.faces.migrationFailed'),
          message: t('admin.faces.migrationReconnecting', { attempt: MAX_RECONNECT, max: MAX_RECONNECT }),
          type: 'error',
          duration: 0,
        })
      }
    })
  }

  void connect()
}

// ── recapture dialog ──────────────────────────────────────────────────
const recaptureVisible = ref(false)
const recaptureTarget = ref<FaceListItem | null>(null)
const recaptureStream = ref<MediaStream | null>(null)
const recaptureReady = ref(false)
const recapturePreview = ref('')
const recaptureSaving = ref(false)
const recaptureVideoRef = ref<HTMLVideoElement | null>(null)
const recaptureCanvasRef = ref<HTMLCanvasElement | null>(null)

async function openRecapture(row: FaceListItem) {
  recaptureTarget.value = row
  recapturePreview.value = ''
  recaptureVisible.value = true
  recaptureReady.value = false
  await nextTick()
  try {
    recaptureStream.value = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    })
    if (recaptureVideoRef.value) {
      recaptureVideoRef.value.srcObject = recaptureStream.value
      await recaptureVideoRef.value.play()
      recaptureReady.value = true
    }
  } catch {
    toast.showError(t('admin.faces.cameraDenied'))
  }
}

function closeRecaptureDialog() {
  recaptureStream.value?.getTracks().forEach(t => t.stop())
  recaptureStream.value = null
  recaptureReady.value = false
  recapturePreview.value = ''
  recaptureTarget.value = null
}

function doRecapture() {
  const video = recaptureVideoRef.value
  const canvas = recaptureCanvasRef.value
  if (!video || !canvas) return
  canvas.width = video.videoWidth || 640
  canvas.height = video.videoHeight || 480
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
  recapturePreview.value = canvas.toDataURL('image/jpeg', 0.88)
}

async function saveRecapture() {
  if (!recaptureTarget.value || !recapturePreview.value) return
  recaptureSaving.value = true
  try {
    await $fetch(`/api/admin/faces/${recaptureTarget.value.id}`, {
      method: 'PUT',
      body: {
        name: recaptureTarget.value.name,
        grade: recaptureTarget.value.grade,
        imageData: recapturePreview.value,
      },
    })
    recaptureVisible.value = false
    toast.showSuccess(t('admin.faces.updated', { name: recaptureTarget.value.name }))
    await loadFaces()
  } catch (error: any) {
    toast.showError(getFacesThrottleMessage(error, 'admin.faces.saveFailed'))
  } finally {
    recaptureStream.value?.getTracks().forEach(t => t.stop())
    recaptureStream.value = null
    recaptureSaving.value = false
    recapturePreview.value = ''
    recaptureReady.value = false
  }
}

// ── test recognition ──────────────────────────────────────────────────
async function testRecognition(row: FaceListItem) {
  if (!row.imagePreview) {
    toast.showInfo(t('admin.faces.noPhotoForTest'))
    return
  }
  try {
    const result = await $fetch<{ score: number; userId: string; name: string }>('/api/auth/recognize-face', {
      method: 'POST',
      body: { imageData: row.imagePreview },
    })
    toast.showSuccess(
      `${t('admin.faces.testMatch')}: ${result.name} (score: ${result.score.toFixed(4)})`,
    )
  } catch (error: any) {
    toast.showError(getFacesThrottleMessage(error, 'admin.faces.testNoMatch'))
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
}

.faces-workspace {
  flex: 1;
  min-height: 0;
}

.faces-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}

.faces-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.faces-main :deep(.el-table) {
  --el-table-border-color: rgba(209, 197, 180, 0.6);
  --el-table-header-bg-color: rgba(247, 241, 230, 0.7);
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  overflow: hidden;
}

.table-actions {
  display: flex;
  gap: 6px;
}

.faces-enroll {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.96);
  box-shadow: var(--kiosk-shadow-soft);
  padding: 20px;
}

.faces-enroll__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.faces-enroll__head h3 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.4rem;
  text-transform: uppercase;
}

.faces-enroll__body {
  display: flex;
  flex-direction: column;
  gap: 18px;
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

.faces-enroll__foot {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
}

.faces-enroll__foot :last-child {
  margin-left: auto;
}

.faces-media {
  display: grid;
  grid-template-columns: minmax(160px, 200px) minmax(240px, 1fr);
  gap: 16px;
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
  border-radius: 24px;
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
  font-size: 1.4rem;
  font-weight: 700;
  text-transform: uppercase;
}

.camera-card__status {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  color: #fffaf0;
  font-size: 0.8rem;
  font-weight: 900;
  text-transform: uppercase;
}

.camera-card__status.is-photo {
  background: rgba(183, 255, 69, 0.12);
}

.camera-card__status.is-mock {
  background: rgba(229, 157, 79, 0.14);
}

.camera-card__dim {
  margin-left: auto;
  opacity: 0.6;
}

.hidden-file-input,
.hidden-canvas {
  display: none;
}

/* ── sidebar ──────────────────────────────────────────────────────── */
.faces-sidebar__panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: calc(100dvh - var(--kiosk-safe-top) - var(--kiosk-safe-bottom) - 140px);
  padding: 18px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
  overflow: hidden;
}

.faces-sidebar__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.faces-sidebar__header h2 {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.5rem;
  line-height: 0.92;
  text-transform: uppercase;
}

.faces-sidebar__stats {
  display: flex;
  gap: 8px;
}

.stat-chip {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 6px;
  border-radius: 16px;
  background: rgba(247, 241, 230, 0.8);
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  line-height: 1;
}

.stat-chip small {
  font-family: var(--kiosk-ui-font);
  font-size: 0.62rem;
  font-weight: 800;
  text-transform: uppercase;
  opacity: 0.6;
}

.stat-chip--ready {
  color: var(--kiosk-success);
}

.stat-chip--pending {
  color: var(--kiosk-warning);
}

.stat-chip--empty {
  color: var(--kiosk-steel);
}

.faces-sidebar__actions {
  display: flex;
  gap: 8px;
}

.faces-sidebar__scroll {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
}

.face-card {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border: 1px solid rgba(209, 197, 180, 0.72);
  border-radius: 18px;
  background: rgba(255, 253, 248, 0.86);
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.face-card:hover {
  border-color: rgba(20, 110, 104, 0.3);
  box-shadow: 0 0 0 2px rgba(20, 110, 104, 0.08);
}

.face-card--selected {
  border-color: rgba(20, 110, 104, 0.5);
  box-shadow: 0 0 0 3px rgba(20, 110, 104, 0.15);
  background: rgba(20, 110, 104, 0.06);
}

.face-card__thumb {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  object-fit: cover;
  background: var(--kiosk-surface-soft);
}

.face-card__meta {
  min-width: 0;
}

.face-card__meta strong,
.face-card__meta span {
  display: block;
  overflow-wrap: anywhere;
}

.face-card__meta strong {
  color: var(--kiosk-text);
  font-size: 0.86rem;
  font-weight: 900;
}

.face-card__meta span {
  color: var(--kiosk-text-muted);
  font-size: 0.7rem;
  font-weight: 800;
  margin: 3px 0 5px;
}

.face-card__meta :deep(.el-tag) {
  font-size: 0.6rem;
  height: 20px;
  padding: 0 6px;
}

.face-card__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.face-card__balance {
  font-family: var(--kiosk-display-font);
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--kiosk-accent);
  white-space: nowrap;
}

.face-card__pin {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 7px;
  border-radius: 999px;
  background: rgba(45, 159, 99, 0.12);
  color: var(--kiosk-success);
}

.face-card__pin--muted {
  background: rgba(96, 115, 124, 0.12);
  color: var(--kiosk-steel);
}

/* ── recapture dialog ───────────────────────────────────────────────── */
.recapture-dialog {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: 20px;
  overflow: hidden;
  background: #111817;
}

.recapture-video,
.recapture-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.recapture-video {
  transform: scaleX(-1);
}

.recapture-preview {
  position: absolute;
  inset: 0;
}

.recapture-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* ── transitions ────────────────────────────────────────────────────── */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.25s ease;
}

.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(16px);
}

.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}

/* ── responsive ─────────────────────────────────────────────────────── */
</style>

<style>
html.layout-stack .faces-form,
html.viewport-phone .faces-form {
  grid-template-columns: 1fr;
}

html.layout-stack .faces-media,
html.viewport-phone .faces-media {
  grid-template-columns: 1fr;
}

html.layout-stack .faces-sidebar__panel,
html.viewport-phone .faces-sidebar__panel {
  max-height: none;
  overflow: visible;
}
</style>
