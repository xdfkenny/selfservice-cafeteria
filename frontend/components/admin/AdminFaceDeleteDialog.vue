<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '#imports'

interface FaceDeleteTarget {
  name: string
  userId: string
}

const props = defineProps<{
  modelValue: boolean
  target: FaceDeleteTarget | null
  deleting: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  cancel: []
  confirm: []
}>()

const { t } = useI18n()

const visible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
})

const message = computed(() => {
  if (!props.target) return t('admin.faces.deleteConfirmMessage')
  return t('admin.faces.deleteConfirmNamed', { name: props.target.name })
})
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="t('admin.faces.deleteConfirmTitle')"
    width="min(92vw, 480px)"
    top="12vh"
    destroy-on-close
    :show-close="!deleting"
    :close-on-click-modal="!deleting"
    :close-on-press-escape="!deleting"
    class="face-delete-dialog"
    @closed="emit('cancel')"
  >
    <div class="face-delete-dialog__body">
      <div class="face-delete-dialog__icon">
        <KioskIcon name="warning" size="lg" tone="danger" :filled="true" />
      </div>
      <div>
        <p>{{ message }}</p>
        <dl v-if="target" class="face-delete-dialog__details">
          <div>
            <dt>{{ t('admin.faces.name') }}</dt>
            <dd>{{ target.name }}</dd>
          </div>
          <div>
            <dt>{{ t('admin.faces.studentId') }}</dt>
            <dd>{{ target.userId }}</dd>
          </div>
        </dl>
      </div>
    </div>
    <template #footer>
      <div class="face-delete-dialog__actions">
        <KioskButton
          variant="secondary"
          size="large"
          icon="close"
          :disabled="deleting"
          @click="emit('cancel')"
        >
          {{ t('common.cancel') }}
        </KioskButton>
        <KioskButton
          variant="danger"
          size="large"
          icon="delete"
          :loading="deleting"
          @click="emit('confirm')"
        >
          {{ t('admin.faces.confirmDelete') }}
        </KioskButton>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped>
.face-delete-dialog__body {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 16px;
  align-items: start;
}

.face-delete-dialog__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: rgba(220, 53, 69, 0.12);
}

.face-delete-dialog__body p {
  margin: 0;
  color: var(--kiosk-text);
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.4;
}

.face-delete-dialog__details {
  display: grid;
  gap: 8px;
  margin: 14px 0 0;
}

.face-delete-dialog__details div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--kiosk-surface-soft);
}

.face-delete-dialog__details dt,
.face-delete-dialog__details dd {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 800;
}

.face-delete-dialog__details dt {
  color: var(--kiosk-text-muted);
}

.face-delete-dialog__details dd {
  color: var(--kiosk-text);
  text-align: right;
  overflow-wrap: anywhere;
}

.face-delete-dialog__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 520px) {
  .face-delete-dialog__body {
    grid-template-columns: 1fr;
  }

  .face-delete-dialog__actions {
    justify-content: stretch;
  }
}
</style>
