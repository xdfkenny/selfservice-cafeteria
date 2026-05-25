<script setup lang="ts">
import { QuestionFilled, Phone } from '@element-plus/icons-vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  visible: boolean
}>(), {
  visible: false,
})

const emit = defineEmits<{
  close: []
  callStaff: []
  returnHome: []
}>()

const { t } = useI18n()

const emergencyContacts = [
  { name: 'Cafeteria Staff', number: 'Ext. 210' },
  { name: 'School Office', number: 'Ext. 100' },
  { name: 'Nurse', number: 'Ext. 112' },
  { name: 'Security', number: 'Ext. 911' },
]
</script>

<template>
  <el-dialog
    :model-value="visible"
    fullscreen
    :show-close="false"
    class="help-modal"
    @close="emit('close')"
  >
    <div class="help-content">
      <el-icon :size="48" color="var(--kiosk-primary-strong)" class="help-icon"><QuestionFilled /></el-icon>
      <h1 class="help-heading">{{ t('help.title') }}</h1>

      <el-button
        type="primary"
        size="large"
        class="help-call-btn"
        @click="emit('callStaff')"
      >
        <el-icon :size="24"><Phone /></el-icon>
        <span>{{ t('help.callStaff') }}</span>
      </el-button>

      <div class="help-contacts">
        <h2 class="contacts-title">{{ t('help.emergencyContacts') }}</h2>
        <div
          v-for="contact in emergencyContacts"
          :key="contact.number"
          class="contact-row"
        >
          <span class="contact-name">{{ contact.name }}</span>
          <span class="contact-number">{{ contact.number }}</span>
        </div>
      </div>

      <el-divider />

      <div class="help-privacy">
        <h3>{{ t('help.privacy') }}</h3>
        <p>{{ t('help.privacyText') }}</p>
      </div>

      <el-divider />

      <el-button
        size="large"
        class="help-return-btn"
        @click="emit('returnHome')"
      >
        {{ t('help.returnToHome') }}
      </el-button>
    </div>
  </el-dialog>
</template>

<style scoped>
.help-modal :deep(.el-dialog__body) {
  padding: 0;
}

.help-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 40px 24px;
  width: min(100%, 500px);
  margin: 0 auto;
  box-sizing: border-box;
}

.help-icon {
  margin-bottom: 8px;
}

.help-heading {
  font-size: 2rem;
  font-weight: 800;
  color: var(--kiosk-text);
  margin: 0;
  text-align: center;
}

.help-call-btn {
  width: 100%;
  min-height: 64px;
  font-size: 1.2rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 12px;
}

.help-contacts {
  width: 100%;
}

.contacts-title {
  font-size: 1rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0 0 12px;
}

.contact-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid var(--kiosk-border);
}

.contact-name {
  font-weight: 700;
  color: var(--kiosk-text-muted);
}

.contact-number {
  font-weight: 900;
  color: var(--kiosk-primary-strong);
}

.help-privacy {
  text-align: center;
}

.help-privacy h3 {
  font-size: 0.95rem;
  font-weight: 900;
  color: var(--kiosk-text);
  margin: 0 0 8px;
}

.help-privacy p {
  font-size: 0.85rem;
  color: var(--kiosk-text-muted);
  margin: 0;
  line-height: 1.5;
}

.help-return-btn {
  width: 100%;
  min-height: 56px;
  font-size: 1.1rem;
  font-weight: 600;
}

:global(html.viewport-phone) .help-content,
:global(html.viewport-compact) .help-content {
  align-items: stretch;
  gap: 18px;
  padding: 28px 18px calc(28px + var(--kiosk-safe-bottom));
}

:global(html.viewport-phone) .help-heading,
:global(html.viewport-compact) .help-heading {
  font-size: 1.7rem;
}

:global(html.viewport-phone) .contact-row,
:global(html.viewport-compact) .contact-row {
  align-items: flex-start;
  flex-direction: column;
}

:global(html.viewport-phone) .contact-number,
:global(html.viewport-compact) .contact-number {
  font-size: 1rem;
}

:global(html.viewport-phone) .help-privacy,
:global(html.viewport-compact) .help-privacy {
  text-align: left;
}
</style>
