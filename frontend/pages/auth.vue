<template>
  <div class="auth-page">
    <el-steps v-if="step !== 'choose'" :active="Math.max(0, activeStageIndex)" finish-status="success" class="auth-steps no-print">
      <el-step v-for="stage in stageItems" :key="stage.label" :title="stage.label">
        <template #icon>
          <KioskIcon :name="stage.icon" size="sm" />
        </template>
      </el-step>
    </el-steps>

    <div v-if="step === 'choose'" class="auth-stage animate-fade-in">
      <section class="auth-card auth-card--narrow">
        <div class="auth-card__band">
          <el-tag>{{ t('auth.choose.title') }}</el-tag>
          <h1 class="auth-card__title">{{ t('auth.choose.heading') }}</h1>
          <p class="auth-card__copy">{{ t('auth.choose.subtitle') }}</p>
        </div>

        <div class="choose-options">
          <button class="choose-card choose-card--face" @click="goToFace">
            <KioskIcon name="face" size="lg" tone="accent" :filled="true" />
            <strong class="choose-card__label">{{ t('auth.choose.faceLabel') }}</strong>
            <span class="choose-card__desc">{{ t('auth.choose.faceDesc') }}</span>
          </button>

          <button class="choose-card choose-card--manual" @click="goToManual">
            <KioskIcon name="badge" size="lg" tone="steel" :filled="true" />
            <strong class="choose-card__label">{{ t('auth.choose.manualLabel') }}</strong>
            <span class="choose-card__desc">{{ t('auth.choose.manualDesc') }}</span>
          </button>
        </div>

        <div class="auth-card__actions">
          <KioskButton variant="secondary" size="large" icon="arrow_back" @click="handleCancel">
            {{ t('common.back') }}
          </KioskButton>
        </div>
      </section>
    </div>

    <div v-else-if="step === 'face'" class="auth-stage auth-stage--scene">
      <KioskErrorBoundary
        :reset-key="authFaceBoundaryKey"
        :eyebrow="t('auth.faceScan.title')"
        :title="t('recovery.face.title')"
        :description="t('recovery.face.description')"
        :retry-label="t('recovery.actions.retryScan')"
        :secondary-label="t('recovery.actions.useStudentId')"
        secondary-icon="badge"
        :staff-label="t('help.callStaff')"
        @reset="resetAuthFaceScan"
        @secondary="goToManual"
        @staff-help="helpVisible = true"
        @captured="handleBoundaryCaptured('auth-face', $event)"
      >
        <FaceScanInterface
          :key="authFaceBoundaryKey"
          :state="faceState"
          @scanned="onFaceScanned"
          @cancel="handleCancel"
          @manual="goToManual"
          @staff-help="helpVisible = true"
        />
      </KioskErrorBoundary>
    </div>

    <div v-else-if="step === 'manual'" class="auth-stage animate-slide-in-up">
      <section class="auth-card auth-card--narrow">
        <div class="auth-card__band">
          <el-tag>{{ stageItems[0].label }}</el-tag>
          <h1 class="auth-card__title">{{ t('auth.manual.title') }}</h1>
          <p class="auth-card__copy">{{ t('auth.manual.subtitle') }}</p>
        </div>

        <div class="auth-card__field">
          <label class="auth-card__label" for="auth-manual-input">{{ t('auth.faceScan.enterId') }}</label>
          <KioskInput
            id="auth-manual-input"
            v-model="manualUserId"
            prefix-icon="badge"
            :placeholder="t('auth.manual.studentIdPlaceholder')"
            :maxlength="24"
            @keyup.enter="lookupManualUser"
          />
        </div>

        <p v-if="manualLookupError" class="auth-card__error" role="alert" aria-live="polite">{{ manualLookupError }}</p>

        <div class="auth-card__actions">
          <KioskButton variant="secondary" size="large" icon="arrow_back" @click="resetAuth">
            {{ t('common.back') }}
          </KioskButton>
          <KioskButton variant="primary" size="large" icon="arrow_forward" :disabled="!manualUserId.trim()" @click="lookupManualUser">
            {{ t('auth.manual.continue') }}
          </KioskButton>
        </div>
      </section>
    </div>

    <div v-else-if="step === 'review'" class="auth-stage animate-slide-in-up">
      <section class="review-card">
        <div class="review-card__header">
          <el-tag type="success">{{ stageItems[1].label }}</el-tag>
          <h2 class="review-card__title">{{ t('auth.faceScan.matchFound') }}</h2>
          <p class="review-card__copy">{{ t('auth.faceScan.successHint') }}</p>
        </div>

        <div class="review-card__profile">
          <el-avatar :size="108" :src="userPhoto" class="review-card__avatar" />
          <div class="review-card__identity">
            <h3>{{ userName }}</h3>
            <p>{{ userGrade }}</p>
          </div>
        </div>

        <div class="review-card__balance" :class="`review-card__balance--${userStore.balanceStatus}`">
          <div class="review-card__balance-meta">
            <KioskIcon :name="balancePresentation.icon" size="md" :tone="balancePresentation.tone as any" :filled="Boolean(balancePresentation.filled)" />
            <span>{{ t('account.balance') }}</span>
          </div>
          <strong>{{ formatCurrency(userStore.balance) }}</strong>
        </div>

        <div class="review-card__actions">
          <KioskButton variant="secondary" size="large" icon="arrow_back" @click="returnToEntryMethod">
            {{ t('common.back') }}
          </KioskButton>
          <KioskButton variant="primary" size="large" icon="pin" @click="step = 'pin'">
            {{ t('auth.manual.continue') }}
          </KioskButton>
        </div>
      </section>
    </div>

    <div v-else-if="step === 'pin'" class="auth-stage auth-stage--pin animate-slide-in-up">
      <section class="auth-card auth-card--narrow">
        <div class="auth-card__band">
          <el-tag>{{ stageItems[2].label }}</el-tag>
          <h2 class="auth-card__title">{{ t('checkout.verifyPin') }}</h2>
          <p class="auth-card__copy">{{ t('auth.pin.enterPin', { length: '4-6' }) }}</p>
        </div>

        <div class="pin-band">
          <div>
            <span class="pin-band__label">{{ userName }}</span>
            <strong class="pin-band__value">{{ userGrade }}</strong>
          </div>
          <div class="pin-band__amount">
            <span class="pin-band__label">{{ t('account.balance') }}</span>
            <strong class="pin-band__value">{{ formatCurrency(userStore.balance) }}</strong>
          </div>
        </div>
      </section>

      <KioskErrorBoundary
        :reset-key="authPinBoundaryKey"
        :eyebrow="t('checkout.steps.verify')"
        :title="t('recovery.checkout.title')"
        :description="t('recovery.checkout.description')"
        :retry-label="t('recovery.actions.retryPin')"
        :secondary-label="t('common.back')"
        secondary-icon="arrow_back"
        :staff-label="t('help.callStaff')"
        @reset="resetAuthPin"
        @secondary="step = 'review'"
        @staff-help="helpVisible = true"
        @captured="handleBoundaryCaptured('auth-pin', $event)"
      >
        <PinKeypad
          :key="authPinBoundaryKey"
          ref="pinKeypadRef"
          :min-digits="4"
          :max-digits="6"
          :current-attempts="authStore.pinAttempts"
          :max-attempts="3"
          @complete="onPinComplete"
          @back="step = 'review'"
          @lockout="step = 'locked'"
        />
      </KioskErrorBoundary>
    </div>

    <div v-else-if="step === 'locked'" class="auth-stage animate-fade-in">
      <section class="locked-card">
        <div class="locked-card__icon">
          <KioskIcon name="lock" size="xl" tone="danger" :filled="true" />
        </div>
        <h2>{{ t('auth.pin.locked') }}</h2>
        <p>{{ t('auth.manual.helpHint') }}</p>
        <div class="locked-card__actions">
          <KioskButton variant="primary" size="large" icon="support_agent" @click="helpVisible = true">
            {{ t('help.callStaff') }}
          </KioskButton>
          <KioskButton variant="secondary" size="large" icon="arrow_back" @click="resetAuth">
            {{ t('common.back') }}
          </KioskButton>
        </div>
      </section>
    </div>

    <ClientOnly>
      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @call-staff="handleHelpCall"
        @return-home="returnHomeFromHelp"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { BALANCE_PRESENTATION } from '~/constants/kioskPresentation'
import { useHelpActions } from '~/composables/useHelpActions'
import { useAuthStore } from '~/stores/auth.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { useUserStore } from '~/stores/user.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRoute, useRouter, definePageMeta } from '#imports'

definePageMeta({
  layout: 'auth',
})

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const kioskStore = useKioskStore()
const { notifyStaff } = useHelpActions()
const userStore = useUserStore()
const { t } = useI18n()

const step = ref<'choose' | 'face' | 'manual' | 'review' | 'pin' | 'locked'>('choose')
const entryMethod = ref<'face' | 'manual'>('face')
const faceState = ref<'scanning' | 'processing' | 'success' | 'no-match' | 'error'>('scanning')
const manualUserId = ref('')
const manualLookupError = ref('')
const scannedUserId = ref('')
const userName = ref('')
const userGrade = ref('')
const userPhoto = ref('')
const helpVisible = ref(false)
const pinKeypadRef = ref<any>(null)
const authFaceBoundaryKey = ref(0)
const authPinBoundaryKey = ref(0)

const isManualModeRoute = computed(() => {
  const mode = Array.isArray(route.query.mode) ? route.query.mode[0] : route.query.mode
  return mode === 'manual'
})

const stageItems = computed(() => [
  { icon: 'badge', label: t('auth.manual.stageIdentify') },
  { icon: 'verified_user', label: t('auth.manual.stageConfirm') },
  { icon: 'pin', label: t('auth.manual.stageVerify') },
])

const activeStageIndex = computed(() => {
  if (step.value === 'choose') return -1
  if (step.value === 'review') return 1
  if (step.value === 'pin' || step.value === 'locked') return 2
  return 0
})

const balancePresentation = computed(() => BALANCE_PRESENTATION[userStore.balanceStatus])

if (isManualModeRoute.value) {
  step.value = 'manual'
  entryMethod.value = 'manual'
} else {
  step.value = 'choose'
}

async function populateUser(userId: string) {
  scannedUserId.value = userId
  await userStore.fetchProfile(userId)
  await userStore.fetchBalance(userId)

  if (!userStore.profile) {
    throw new Error('User not found')
  }

  userName.value = userStore.profile.name
  userGrade.value = userStore.profile.grade
  userPhoto.value = userStore.profile.photo
}

async function onFaceScanned(userId: string) {
  if (!userId) {
    faceState.value = 'no-match'
    return
  }

  try {
    faceState.value = 'success'
    entryMethod.value = 'face'
    await populateUser(userId)
    step.value = 'review'
  } catch {
    faceState.value = 'error'
  }
}

async function lookupManualUser() {
  manualLookupError.value = ''

  if (!manualUserId.value.trim()) {
    return
  }

  try {
    entryMethod.value = 'manual'
    await populateUser(manualUserId.value.trim())
    step.value = 'review'
  } catch {
    manualLookupError.value = t('auth.manual.userNotFound')
  }
}

async function onPinComplete(pin: string) {
  if (!scannedUserId.value) return

  try {
    await authStore.login(scannedUserId.value, pin)
    kioskStore.heartbeat()

    if (authStore.sessionExpiry) {
      kioskStore.setSessionRemaining(
        Math.max(0, Math.ceil((authStore.sessionExpiry.getTime() - Date.now()) / 1000)),
      )
    }

    router.push(getPostLoginTarget())
  } catch {
    if (authStore.isLocked) {
      step.value = 'locked'
      return
    }

    pinKeypadRef.value?.triggerError()
  }
}

function handleCancel() {
  router.push('/')
}

function returnHomeFromHelp() {
  helpVisible.value = false
  router.push('/')
}

function handleHelpCall() {
  helpVisible.value = false
  notifyStaff()
}

function goToFace() {
  entryMethod.value = 'face'
  step.value = 'face'
  faceState.value = 'scanning'
}

function goToManual() {
  entryMethod.value = 'manual'
  step.value = 'manual'
  manualUserId.value = ''
  manualLookupError.value = ''
}

function returnToEntryMethod() {
  step.value = 'choose'
}

function resetAuth() {
  authStore.resetPinAttempts()
  manualLookupError.value = ''
  manualUserId.value = ''
  scannedUserId.value = ''
  userName.value = ''
  userGrade.value = ''
  userPhoto.value = ''
  faceState.value = 'scanning'
  step.value = 'choose'
}

function resetAuthFaceScan() {
  faceState.value = 'scanning'
  authFaceBoundaryKey.value++
}

function resetAuthPin() {
  authPinBoundaryKey.value++
}

function handleBoundaryCaptured(surface: string, payload: { error: unknown; info: string }) {
  if (import.meta.dev) {
    console.error(`[AuthBoundary:${surface}]`, payload.info, payload.error)
  }
}

function getPostLoginTarget() {
  const redirect = Array.isArray(route.query.redirect) ? route.query.redirect[0] : route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') && redirect !== '/auth') {
    return redirect
  }
  return '/menu'
}
</script>

<style scoped>
.auth-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.auth-steps {
  max-width: 480px;
  margin: 0 auto;
}

.auth-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}

.auth-stage--scene {
  align-items: stretch;
}

.auth-stage--pin {
  gap: 16px;
}

.auth-card,
.review-card,
.locked-card {
  width: min(100%, 560px);
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 30px;
  background: rgba(255, 251, 244, 0.96);
  box-shadow: var(--kiosk-shadow-soft);
}

.auth-card {
  padding: 24px;
}

.auth-card__band,
.review-card__header {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.auth-card__title,
.review-card__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  line-height: 0.92;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.auth-card__copy,
.review-card__copy,
.locked-card p {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  font-weight: 700;
  line-height: 1.5;
}

.auth-card__field {
  margin-top: 18px;
}

.auth-card__label {
  display: block;
  margin-bottom: 10px;
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.auth-card__error {
  margin: 12px 0 0;
  color: var(--kiosk-danger);
  font-size: 0.9rem;
  font-weight: 800;
}

.auth-card__actions,
.review-card__actions,
.locked-card__actions {
  display: flex;
  gap: 12px;
  margin-top: 18px;
}

.review-card {
  padding: 24px;
}

.review-card__profile {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 18px;
}

.review-card__avatar {
  border: 4px solid rgba(20, 110, 104, 0.12);
}

.review-card__identity h3,
.review-card__identity p {
  margin: 0;
}

.review-card__identity h3 {
  font-size: 1.5rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.review-card__identity p {
  margin-top: 6px;
  color: var(--kiosk-text-muted);
  font-size: 0.92rem;
  font-weight: 700;
}

.review-card__balance {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px 18px;
  margin-top: 18px;
  border-radius: 24px;
}

.review-card__balance--healthy {
  background: rgba(45, 159, 99, 0.12);
}

.review-card__balance--warning {
  background: rgba(211, 138, 27, 0.14);
}

.review-card__balance--critical {
  background: rgba(216, 85, 64, 0.14);
}

.review-card__balance-meta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--kiosk-text);
  font-size: 0.9rem;
  font-weight: 900;
}

.review-card__balance strong {
  font-family: var(--kiosk-display-font);
  font-size: 1.8rem;
  line-height: 0.92;
  color: var(--kiosk-text);
}

.pin-band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px 18px;
  margin-top: 18px;
  border-radius: 24px;
  background: rgba(243, 235, 224, 0.8);
}

.pin-band__label,
.pin-band__value {
  display: block;
}

.pin-band__label {
  color: var(--kiosk-text-subtle);
  font-size: 0.74rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.pin-band__value {
  margin-top: 6px;
  color: var(--kiosk-text);
  font-weight: 900;
}

.pin-band__amount {
  text-align: right;
}

.locked-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 28px;
  text-align: center;
}

.locked-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 96px;
  height: 96px;
  border-radius: 30px;
  background: rgba(216, 85, 64, 0.12);
}

.locked-card h2 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 2rem;
  line-height: 0.92;
  text-transform: uppercase;
  color: var(--kiosk-danger);
}

.choose-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-top: 20px;
}

.choose-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 28px 18px;
  border: 2px solid rgba(209, 197, 180, 0.92);
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.96);
  color: var(--kiosk-text);
  cursor: pointer;
  transition: transform var(--duration-fast) var(--ease-spring), border-color var(--duration-fast) var(--ease-spring), box-shadow var(--duration-fast) var(--ease-spring);
  text-align: center;
}

.choose-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 16px 32px rgba(24, 23, 19, 0.1);
}

.choose-card--face:hover {
  border-color: rgba(20, 110, 104, 0.38);
}

.choose-card--manual:hover {
  border-color: rgba(20, 110, 104, 0.38);
}

.choose-card__label {
  font-size: 1.2rem;
  font-weight: 900;
}

.choose-card__desc {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
  line-height: 1.4;
}

</style>

<style>
html.layout-stack .auth-card__actions,
html.layout-stack .review-card__actions,
html.layout-stack .locked-card__actions,
html.viewport-phone .auth-card__actions,
html.viewport-phone .review-card__actions,
html.viewport-phone .locked-card__actions,
html.viewport-compact .auth-card__actions,
html.viewport-compact .review-card__actions,
html.viewport-compact .locked-card__actions {
  flex-direction: column;
}

html.layout-stack .review-card__profile,
html.layout-stack .review-card__balance,
html.layout-stack .pin-band,
html.viewport-phone .review-card__profile,
html.viewport-phone .review-card__balance,
html.viewport-phone .pin-band,
html.viewport-compact .review-card__profile,
html.viewport-compact .review-card__balance,
html.viewport-compact .pin-band {
  align-items: flex-start;
  flex-direction: column;
}

html.layout-stack .pin-band__amount,
html.viewport-phone .pin-band__amount,
html.viewport-compact .pin-band__amount {
  text-align: left;
}
</style>
