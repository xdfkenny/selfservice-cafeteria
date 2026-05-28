<template>
  <div class="settings-admin">
    <div class="settings-card">
      <div class="settings-card__head">
        <KioskIcon name="settings" size="lg" tone="steel" :filled="true" />
        <h2>{{ t('admin.settings.title') }}</h2>
      </div>

      <div class="settings-form">
        <label class="settings-field">
          <span>{{ t('admin.settings.kioskName') }}</span>
          <KioskInput v-model="form.kioskName" prefix-icon="badge" />
        </label>

        <label class="settings-field">
          <span>{{ t('admin.settings.language') }}</span>
          <el-select v-model="form.language" size="large" style="width: 100%">
            <el-option label="Español" value="es" />
            <el-option label="English" value="en" />
            <el-option label="中文" value="zh" />
            <el-option label="Français" value="fr" />
          </el-select>
        </label>

        <label class="settings-field">
          <span>{{ t('admin.settings.timezone') }}</span>
          <el-select v-model="form.timezone" size="large" style="width: 100%">
            <el-option label="America/Caracas" value="America/Caracas" />
            <el-option label="America/New_York" value="America/New_York" />
            <el-option label="America/Chicago" value="America/Chicago" />
            <el-option label="America/Denver" value="America/Denver" />
            <el-option label="America/Los_Angeles" value="America/Los_Angeles" />
            <el-option label="Europe/Madrid" value="Europe/Madrid" />
            <el-option label="Europe/London" value="Europe/London" />
            <el-option label="Asia/Shanghai" value="Asia/Shanghai" />
            <el-option label="Asia/Tokyo" value="Asia/Tokyo" />
          </el-select>
        </label>

        <div class="settings-actions">
          <KioskButton variant="primary" size="xlarge" icon="save" :loading="saving" @click="saveSettings">
            {{ t('admin.settings.save') }}
          </KioskButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useKioskToast } from '~/composables/useKioskToast'
import { definePageMeta, useI18n } from '#imports'

definePageMeta({ layout: 'admin', ssr: false, middleware: 'admin-auth' })

interface Settings {
  kioskName: string
  language: string
  timezone: string
}

const { t } = useI18n()
const toast = useKioskToast()

const saving = ref(false)
const form = reactive<Settings>({
  kioskName: '',
  language: 'es',
  timezone: 'America/Caracas',
})

onMounted(() => loadSettings())

async function loadSettings() {
  try {
    const result = await $fetch<{ settings: Settings }>('/api/admin/settings')
    form.kioskName = result.settings.kioskName
    form.language = result.settings.language
    form.timezone = result.settings.timezone
  } catch {
    toast.showError(t('common.error'))
  }
}

async function saveSettings() {
  saving.value = true
  try {
    await $fetch('/api/admin/settings', {
      method: 'PUT',
      body: { ...form },
    })
    toast.showSuccess(t('admin.settings.saved'))
    toast.showInfo(t('admin.settings.restartRequired'))
  } catch {
    toast.showError(t('common.error'))
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.settings-admin {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
}

.settings-card {
  width: 100%;
  max-width: 520px;
  padding: 32px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.96);
  box-shadow: var(--kiosk-shadow-soft);
}

.settings-card__head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 28px;
}

.settings-card__head h2 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.6rem;
  text-transform: uppercase;
}

.settings-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.settings-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.settings-field span {
  color: var(--kiosk-text);
  font-size: 0.84rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.settings-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
</style>
