<template>
  <div class="admin-login">
    <div class="admin-login__card">
      <div class="admin-login__head">
        <img src="/logo-school.svg" alt="School Logo" class="admin-login__logo">
        <h1 class="admin-login__title">{{ t('admin.login.title') }}</h1>
        <p class="admin-login__subtitle">{{ t('admin.login.subtitle') }}</p>
      </div>

      <form class="admin-login__form" @submit.prevent="handleLogin">
        <label class="admin-login__field">
          <span>{{ t('admin.login.username') }}</span>
          <el-input
            v-model="username"
            :prefix-icon="UserIcon"
            size="large"
            :placeholder="t('admin.login.usernamePlaceholder')"
            @keyup.enter="handleLogin"
          />
        </label>

        <label class="admin-login__field">
          <span>{{ t('admin.login.pin') }}</span>
          <el-input
            v-model="pin"
            :prefix-icon="LockIcon"
            type="password"
            size="large"
            show-password
            :placeholder="t('admin.login.pinPlaceholder')"
            @keyup.enter="handleLogin"
          />
        </label>

        <p v-if="error" class="admin-login__error">{{ error }}</p>

        <el-button
          type="primary"
          size="large"
          :loading="loading"
          native-type="submit"
          class="admin-login__submit"
        >
          {{ t('admin.login.enter') }}
        </el-button>
      </form>

      <div class="admin-login__footer">
        <NuxtLink to="/" class="admin-login__back">
          <KioskIcon name="arrow_back" size="xs" tone="steel" />
          {{ t('admin.login.backToKiosk') }}
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { definePageMeta, useI18n, useRoute, useRouter } from '#imports'
import { User as UserIcon, Lock as LockIcon } from '@element-plus/icons-vue'

definePageMeta({ layout: false, ssr: false })

const { t, locale } = useI18n()
const router = useRouter()
const route = useRoute()

onMounted(() => {
  if (locale.value !== 'en') locale.value = 'en'
})

const username = ref('')
const pin = ref('')
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  error.value = ''
  if (!username.value || !pin.value) {
    error.value = t('admin.login.required')
    return
  }

  loading.value = true
  try {
    await $fetch('/api/admin/auth/login', {
      method: 'POST',
      body: { username: username.value, pin: pin.value },
    })
    ElMessage.success(t('admin.login.success'))
    const redirect = String(route.query.redirect || '/admin')
    router.push(redirect)
  } catch (err: any) {
    const statusCode = Number(err?.statusCode ?? err?.data?.statusCode ?? err?.response?.status)
    error.value = statusCode === 429
      ? t('admin.login.locked')
      : t('admin.login.invalid')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.admin-login {
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f4ede1 0%, #e8dfd1 100%);
  padding: 20px;
}

.admin-login__card {
  width: 100%;
  max-width: 420px;
  padding: 40px 36px 32px;
  border-radius: 28px;
  background: rgba(255, 251, 244, 0.96);
  box-shadow: 0 8px 40px rgba(24, 23, 19, 0.08), 0 2px 8px rgba(24, 23, 19, 0.04);
  backdrop-filter: blur(12px);
}

.admin-login__head {
  text-align: center;
  margin-bottom: 32px;
}

.admin-login__logo {
  width: 72px;
  height: 72px;
  object-fit: contain;
  margin-bottom: 14px;
}

.admin-login__title {
  margin: 0 0 4px;
  font-family: var(--kiosk-display-font);
  font-size: 1.5rem;
  letter-spacing: 0.02em;
  color: var(--kiosk-text);
}

.admin-login__subtitle {
  margin: 0;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.admin-login__form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.admin-login__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.admin-login__field > span {
  font-size: 0.78rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--kiosk-text-muted);
}

.admin-login__error {
  margin: 0;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(207, 59, 59, 0.10);
  color: var(--kiosk-danger);
  font-size: 0.82rem;
  font-weight: 800;
  text-align: center;
}

.admin-login__submit {
  width: 100%;
  min-height: 52px;
  border-radius: 16px;
  font-weight: 900;
  font-size: 1rem;
  letter-spacing: 0.04em;
}

.admin-login__footer {
  margin-top: 24px;
  text-align: center;
}

.admin-login__back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 800;
  text-decoration: none;
  transition: color 0.15s;
}

.admin-login__back:hover {
  color: var(--kiosk-primary-strong);
}
</style>
