<template>
  <div class="auth-page">
    <section class="auth-stage-panel">
      <div
        v-for="(stageLabel, index) in stageLabels"
        :key="stageLabel"
        class="auth-stage"
        :class="{
          'auth-stage--active': activeStageIndex === index,
          'auth-stage--done': activeStageIndex > index,
        }"
      >
        <span class="auth-stage-index">{{ index + 1 }}</span>
        <span class="auth-stage-label">{{ stageLabel }}</span>
      </div>
    </section>

    <div v-if="step === 'face'" class="auth-step">
      <FaceScanInterface
        :state="faceState"
        @scanned="onFaceScanned"
        @cancel="handleCancel"
        @manual-entry="step = 'manual'"
        @staff-help="helpVisible = true"
        @test-mode="faceState = 'scanning'"
      />
    </div>

    <div v-else-if="step === 'manual'" class="auth-step animate-slide-in-up">
      <div class="auth-card auth-card--narrow">
        <div class="auth-card-copy">
          <span class="kiosk-chip kiosk-chip--primary">{{ stageLabels[0] }}</span>
          <h1 class="auth-card-title">{{ t('auth.manual.title') }}</h1>
          <p class="auth-card-subtitle">{{ t('auth.manual.subtitle') }}</p>
        </div>

        <KioskInput
          v-model="manualUserId"
          prefix-icon="User"
          :placeholder="t('auth.manual.studentIdPlaceholder')"
          :maxlength="24"
          @keyup.enter="lookupManualUser"
        />

        <p v-if="manualLookupError" class="auth-card-error">{{ manualLookupError }}</p>

        <div class="auth-card-actions">
          <el-button size="large" @click="resetAuth">
            {{ t('common.back') }}
          </el-button>
          <el-button type="primary" size="large" :disabled="!manualUserId.trim()" @click="lookupManualUser">
            {{ t('auth.manual.continue') }}
          </el-button>
        </div>
      </div>
    </div>

    <div v-else-if="step === 'review'" class="auth-step animate-slide-in-up">
      <div class="review-card">
        <div class="review-card-copy">
          <span class="kiosk-chip kiosk-chip--primary">{{ stageLabels[1] }}</span>
          <h2 class="review-title">{{ t('auth.faceScan.matchFound') }}</h2>
          <p class="review-subtitle">{{ t('auth.faceScan.successHint') }}</p>
        </div>

        <el-avatar :size="96" :src="userPhoto" class="review-avatar" />
        <h3 class="review-name">{{ userName }}</h3>
        <p class="review-grade">{{ userGrade }}</p>

        <div class="review-balance" :class="`balance--${userStore.balanceStatus}`">
          <span class="balance-label">{{ t('account.balance') }}</span>
          <span class="balance-value">{{ formatCurrency(userStore.balance) }}</span>
        </div>

        <div class="review-actions">
          <el-button size="large" @click="returnToEntryMethod">
            {{ t('common.back') }}
          </el-button>
          <el-button type="primary" size="large" @click="step = 'pin'">
            {{ t('auth.manual.continue') }}
          </el-button>
        </div>
      </div>
    </div>

    <div v-else-if="step === 'pin'" class="auth-step animate-slide-in-up">
      <div class="auth-card auth-card--narrow">
        <div class="auth-card-copy">
          <span class="kiosk-chip kiosk-chip--primary">{{ stageLabels[2] }}</span>
          <h2 class="auth-card-title">{{ t('checkout.verifyPin') }}</h2>
          <p class="auth-card-subtitle">{{ t('auth.pin.enterPin', { length: '4-6' }) }}</p>
        </div>

        <div class="pin-review-band">
          <span class="pin-review-name">{{ userName }}</span>
          <span class="pin-review-balance">{{ formatCurrency(userStore.balance) }}</span>
        </div>
      </div>

      <PinKeypad
        ref="pinKeypadRef"
        :min-digits="4"
        :max-digits="6"
        :current-attempts="authStore.pinAttempts"
        :max-attempts="3"
        @complete="onPinComplete"
        @back="step = 'review'"
        @lockout="step = 'locked'"
      />
    </div>

    <div v-else-if="step === 'locked'" class="auth-step animate-fade-in">
      <div class="locked-card">
        <el-icon :size="64" color="var(--kiosk-danger)"><Lock /></el-icon>
        <h2>{{ t('auth.pin.locked') }}</h2>
        <p class="locked-copy">{{ t('auth.manual.helpHint') }}</p>
        <div class="locked-actions">
          <el-button type="primary" size="large" @click="helpVisible = true">
            {{ t('help.callStaff') }}
          </el-button>
          <el-button size="large" @click="resetAuth">
            {{ t('common.back') }}
          </el-button>
        </div>
      </div>
    </div>

    <ClientOnly>
      <HelpModal
        :visible="helpVisible"
        @close="helpVisible = false"
        @return-home="returnHomeFromHelp"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Lock } from '@element-plus/icons-vue'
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
const userStore = useUserStore()
const { t } = useI18n()

const step = ref<'face' | 'manual' | 'review' | 'pin' | 'locked'>('face')
const entryMethod = ref<'face' | 'manual'>('face')
const faceState = ref<'scanning' | 'success' | 'no-match' | 'error'>('scanning')
const manualUserId = ref('')
const manualLookupError = ref('')
const scannedUserId = ref('')
const userName = ref('')
const userGrade = ref('')
const userPhoto = ref('')
const helpVisible = ref(false)
const pinKeypadRef = ref<any>(null)

const isManualModeRoute = computed(() => {
  const mode = Array.isArray(route.query.mode) ? route.query.mode[0] : route.query.mode
  return mode === 'manual'
})

const stageLabels = computed(() => [
  t('auth.manual.stageIdentify'),
  t('auth.manual.stageConfirm'),
  t('auth.manual.stageVerify'),
])

const activeStageIndex = computed(() => {
  if (step.value === 'review') return 1
  if (step.value === 'pin' || step.value === 'locked') return 2
  return 0
})

if (isManualModeRoute.value) {
  step.value = 'manual'
  entryMethod.value = 'manual'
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
    setTimeout(() => {
      step.value = 'review'
    }, 450)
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
    authStore.incrementPinAttempts()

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

function returnToEntryMethod() {
  step.value = entryMethod.value
  if (entryMethod.value === 'face') {
    faceState.value = 'scanning'
  }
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
  step.value = isManualModeRoute.value ? 'manual' : 'face'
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
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.auth-stage-panel {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
}

.auth-stage {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 12px 14px;
  border: 1px solid rgba(216, 226, 238, 0.94);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.94);
  color: var(--kiosk-text-muted);
  box-shadow: var(--kiosk-shadow-soft);
}

.auth-stage--active {
  border-color: rgba(22, 119, 255, 0.22);
  background: rgba(22, 119, 255, 0.08);
  color: var(--kiosk-primary-strong);
}

.auth-stage--done {
  border-color: rgba(7, 193, 96, 0.22);
  background: rgba(7, 193, 96, 0.08);
  color: var(--kiosk-success);
}

.auth-stage-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 999px;
  border: 1px solid currentColor;
  font-size: 0.9rem;
  font-weight: 900;
  flex-shrink: 0;
}

.auth-stage-label {
  font-size: 0.92rem;
  font-weight: 800;
  line-height: 1.2;
}

.auth-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.auth-card,
.review-card,
.locked-card {
  width: 100%;
  border: 1px solid rgba(216, 226, 238, 0.9);
  border-radius: var(--kiosk-radius-lg);
  background: var(--kiosk-surface-strong);
  box-shadow: var(--kiosk-shadow);
}

.auth-card {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 24px;
}

.auth-card--narrow,
.review-card,
.locked-card {
  max-width: 520px;
}

.auth-card-copy,
.review-card-copy {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.auth-card-title,
.review-title {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.auth-card-subtitle,
.review-subtitle,
.locked-copy {
  margin: 0;
  color: var(--kiosk-text-muted);
  font-size: 0.96rem;
  line-height: 1.5;
}

.auth-card-error {
  margin: 0;
  color: var(--kiosk-danger);
  font-size: 0.92rem;
  font-weight: 700;
}

.auth-card-actions,
.review-actions,
.locked-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.review-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 28px;
  text-align: center;
}

.review-avatar {
  border: 4px solid rgba(22, 119, 255, 0.16);
}

.review-name {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 900;
  color: var(--kiosk-text);
}

.review-grade {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.review-balance {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  padding: 14px 18px;
  border: 1px solid var(--kiosk-border);
  border-radius: 16px;
  background: var(--kiosk-surface-soft);
}

.review-balance.balance--healthy {
  background: rgba(7, 193, 96, 0.08);
  border-color: rgba(7, 193, 96, 0.2);
}

.review-balance.balance--warning {
  background: rgba(250, 140, 22, 0.08);
  border-color: rgba(250, 140, 22, 0.24);
}

.review-balance.balance--critical {
  background: rgba(217, 54, 62, 0.08);
  border-color: rgba(217, 54, 62, 0.2);
}

.balance-label {
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--kiosk-text-muted);
}

.balance-value {
  font-size: 1.8rem;
  font-weight: 900;
  color: var(--kiosk-primary-strong);
  line-height: 1;
}

.pin-review-band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid rgba(216, 226, 238, 0.94);
  border-radius: 16px;
  background: var(--kiosk-surface-soft);
}

.pin-review-name,
.pin-review-balance {
  font-size: 0.98rem;
  font-weight: 900;
}

.pin-review-balance {
  color: var(--kiosk-primary-strong);
}

.locked-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 36px 28px;
  text-align: center;
  border-color: rgba(217, 54, 62, 0.16);
}

.locked-card h2 {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 900;
  color: var(--kiosk-danger);
}

:global(html.layout-stack) .auth-card-actions,
:global(html.layout-stack) .review-actions,
:global(html.layout-stack) .locked-actions {
  flex-direction: column;
}

:global(html.layout-stack) .auth-card-actions :deep(.el-button),
:global(html.layout-stack) .review-actions :deep(.el-button),
:global(html.layout-stack) .locked-actions :deep(.el-button) {
  width: 100%;
}

:global(html.layout-stack) .pin-review-band {
  align-items: flex-start;
  flex-direction: column;
}
</style>
