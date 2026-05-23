<template>
  <div class="auth-page">
    <div v-if="step === 'face'" class="auth-step">
      <FaceScanInterface
        :state="faceState"
        @scanned="onFaceScanned"
        @cancel="handleCancel"
        @test-mode="faceState = 'scanning'"
      />
    </div>

    <div v-else-if="step === 'welcome'" class="auth-step animate-slide-in-up">
      <div class="welcome-card">
        <el-avatar :size="96" :src="userPhoto" class="welcome-avatar" />
        <h2 class="welcome-name">{{ userName }}</h2>
        <p class="welcome-grade">{{ userGrade }}</p>
        <div class="welcome-balance" :class="`balance--${userStore.balanceStatus}`">
          <span class="balance-label">{{ t('account.balance') }}</span>
          <span class="balance-value">{{ formatCurrency(userStore.balance) }}</span>
        </div>
        <p class="welcome-hint">{{ t('auth.pin.enterPin', { length: '4-6' }) }}</p>
      </div>
      <PinKeypad
        ref="pinKeypadRef"
        :min-digits="4"
        :max-digits="6"
        :current-attempts="authStore.pinAttempts"
        :max-attempts="3"
        @complete="onPinComplete"
        @back="step = 'face'"
        @lockout="step = 'locked'"
      />
    </div>

    <div v-else-if="step === 'locked'" class="auth-step animate-fade-in">
      <div class="locked-card">
        <el-icon :size="64" color="#e53e3e"><Lock /></el-icon>
        <h2>{{ t('auth.pin.locked') }}</h2>
        <el-button type="primary" size="large" @click="helpVisible = true">
          {{ t('help.callStaff') }}
        </el-button>
        <el-button size="large" @click="resetAuth">
          {{ t('common.back') }}
        </el-button>
      </div>
    </div>

    <div v-if="authStore.isSessionExpiringSoon" class="session-warning no-print">
      <CountdownTimer :seconds="kioskStore.sessionRemaining" @expired="handleSessionExpired" />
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
import { ref } from 'vue'
import { Lock } from '@element-plus/icons-vue'
import { useAuthStore } from '~/stores/auth.store'
import { useUserStore } from '~/stores/user.store'
import { useKioskStore } from '~/stores/kiosk.store'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useRoute, useRouter, definePageMeta } from '#imports'

definePageMeta({
  layout: 'auth',
})

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const userStore = useUserStore()
const kioskStore = useKioskStore()
const { t } = useI18n()

const step = ref<'face' | 'welcome' | 'locked'>('face')
const faceState = ref<'scanning' | 'success' | 'no-match' | 'error'>('scanning')
const scannedUserId = ref('')
const userName = ref('')
const userGrade = ref('')
const userPhoto = ref('')
const helpVisible = ref(false)
const pinKeypadRef = ref<any>(null)

async function onFaceScanned(userId: string) {
  if (!userId) {
    faceState.value = 'no-match'
    return
  }
  faceState.value = 'success'
  scannedUserId.value = userId
  await userStore.fetchProfile(userId)
  await userStore.fetchBalance(userId)
  if (userStore.profile) {
    userName.value = userStore.profile.name
    userGrade.value = userStore.profile.grade
    userPhoto.value = userStore.profile.photo
  }
  setTimeout(() => {
    step.value = 'welcome'
  }, 600)
}

async function onPinComplete(pin: string) {
  if (!scannedUserId.value) return
  try {
    await authStore.login(scannedUserId.value, pin)
    if (authStore.isAuthenticated) {
      kioskStore.heartbeat()
      kioskStore.setSessionRemaining(60)
      router.push(getPostLoginTarget())
    } else {
      authStore.incrementPinAttempts()
      if (authStore.isLocked) {
        step.value = 'locked'
      } else {
        pinKeypadRef.value?.triggerError()
      }
    }
  } catch {
    authStore.incrementPinAttempts()
    if (authStore.isLocked) {
      step.value = 'locked'
    } else {
      pinKeypadRef.value?.triggerError()
    }
  }
}

function handleCancel() {
  router.push('/')
}

function handleSessionExpired() {
  authStore.logout()
  router.push('/')
}

function returnHomeFromHelp() {
  helpVisible.value = false
  router.push('/')
}

function resetAuth() {
  authStore.resetPinAttempts()
  step.value = 'face'
  faceState.value = 'scanning'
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
  position: relative;
}
.auth-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
}
.welcome-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 32px;
  background: white;
  border-radius: 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  width: 100%;
  max-width: 400px;
}
.welcome-avatar {
  border: 4px solid #1a365d;
}
.welcome-name {
  font-size: 1.5rem;
  font-weight: 700;
  color: #2d3748;
  margin: 0;
}
.welcome-grade {
  font-size: 1rem;
  color: #718096;
  margin: 0;
}
.welcome-balance {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 24px;
  border-radius: 12px;
  background: #f7fafc;
}
.welcome-balance.balance--healthy { background: #f0fff4; }
.welcome-balance.balance--warning { background: #fffff0; }
.welcome-balance.balance--critical { background: #fff5f5; }
.balance-label {
  font-size: 0.85rem;
  color: #718096;
  font-weight: 500;
}
.balance-value {
  font-size: 2rem;
  font-weight: 800;
  color: #1a365d;
}
.welcome-hint {
  font-size: 0.95rem;
  color: #a0aec0;
  margin: 0;
}
.locked-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 48px;
  background: white;
  border-radius: 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  text-align: center;
}
.locked-card h2 {
  font-size: 1.3rem;
  color: #e53e3e;
  margin: 0;
  font-weight: 600;
}
.session-warning {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 100;
}
</style>
