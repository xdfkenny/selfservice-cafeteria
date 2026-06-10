<script setup lang="ts">
import { useI18n } from '#imports'

defineProps<{
  title: string
  description: string
  migrating: boolean
  progress: number
  studentName: string
  successCount: number
  failCount: number
  reconnecting: boolean
  reconnectAttempt: number
  maxReconnect: number
}>()

const emit = defineEmits<{
  migrate: []
  dismiss: []
}>()

const { t } = useI18n()
</script>

<template>
  <el-alert
    :title="title"
    type="warning"
    :closable="false"
    show-icon
    class="migration-banner"
  >
    <template #default>
      <p class="migration-banner__desc">
        {{ description }}
      </p>
      <div class="migration-banner__actions">
        <KioskButton
          variant="primary"
          size="large"
          icon="upgrade"
          :loading="migrating"
          :disabled="migrating"
          @click="emit('migrate')"
        >
          {{ t('admin.faces.migrateAll') }}
        </KioskButton>
        <KioskButton
          variant="ghost"
          size="large"
          icon="close"
          @click="emit('dismiss')"
        >
          {{ t('common.dismiss') }}
        </KioskButton>
      </div>
      <template v-if="migrating">
        <div class="migration-status" role="status" aria-live="polite">
          <span class="migration-status__student">{{ studentName }}</span>
          <span class="migration-status__counts">
            <span class="migration-status__ok">
              {{ t('admin.faces.migrationSuccessCount', { count: successCount }) }}
            </span>
            <span class="migration-status__fail">
              {{ t('admin.faces.migrationFailCount', { count: failCount }) }}
            </span>
          </span>
        </div>
        <el-progress
          :percentage="progress"
          :stroke-width="16"
          :text-inside="true"
          status="success"
          class="migration-progress"
        />
        <span v-if="reconnecting" class="migration-reconnect">
          {{ t('admin.faces.migrationReconnecting', { attempt: reconnectAttempt, max: maxReconnect }) }}
        </span>
      </template>
    </template>
  </el-alert>
</template>

<style scoped>
.migration-banner {
  border-radius: 24px;
  padding: 4px 8px;
}

.migration-banner__desc {
  margin: 6px 0 14px;
  color: var(--kiosk-text-muted);
  font-size: 0.9rem;
  font-weight: 700;
}

.migration-banner__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 6px;
}

.migration-progress {
  margin-top: 12px;
}

.migration-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  font-size: 0.85rem;
  font-weight: 800;
}

.migration-status__student {
  color: var(--kiosk-text);
}

.migration-status__counts {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
}

.migration-status__ok {
  color: var(--kiosk-success);
}

.migration-status__fail {
  color: var(--kiosk-danger);
}

.migration-reconnect {
  display: block;
  margin-top: 6px;
  color: var(--kiosk-warning);
  font-size: 0.78rem;
  font-weight: 700;
}
</style>
