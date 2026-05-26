<script setup lang="ts">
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
    <div class="help-scene">
      <div class="help-scene__backdrop" />
      <div class="help-scene__shell">
        <section class="help-hero">
          <div class="help-hero__badge">
            <KioskIcon name="support_agent" size="xl" tone="lime" :filled="true" />
          </div>
          <div class="help-hero__copy">
            <span class="kiosk-chip kiosk-chip--primary">{{ t('help.title') }}</span>
            <h1 class="help-hero__title">{{ t('help.title') }}</h1>
            <p class="help-hero__text">{{ t('idle.announcements.help') }}</p>
          </div>
          <div class="help-hero__actions">
            <KioskButton variant="primary" size="xlarge" icon="call" block @click="emit('callStaff')">
              {{ t('help.callStaff') }}
            </KioskButton>
            <KioskButton variant="secondary" size="large" icon="home" block @click="emit('returnHome')">
              {{ t('help.returnToHome') }}
            </KioskButton>
          </div>
        </section>

        <section class="help-grid">
          <article class="help-card help-card--contacts">
            <div class="help-card__header">
              <KioskIcon name="call" size="lg" tone="accent" :filled="true" />
              <div>
                <h2>{{ t('help.emergencyContacts') }}</h2>
                <p>Reach the right team fast from the kiosk floor.</p>
              </div>
            </div>
            <div class="help-contact-list">
              <div
                v-for="contact in emergencyContacts"
                :key="contact.number"
                class="help-contact-row"
              >
                <div>
                  <strong>{{ contact.name }}</strong>
                  <span>{{ t('help.callStaff') }}</span>
                </div>
                <span class="help-contact-row__number">{{ contact.number }}</span>
              </div>
            </div>
          </article>

          <article class="help-card">
            <div class="help-card__header">
              <KioskIcon name="shield_locked" size="lg" tone="primary" :filled="true" />
              <div>
                <h2>{{ t('help.privacy') }}</h2>
                <p>{{ t('help.privacyText') }}</p>
              </div>
            </div>
            <div class="help-notes">
              <div class="help-note">
                <KioskIcon name="photo_camera" size="sm" tone="steel" :filled="true" />
                <span>{{ t('auth.faceScan.cameraHelp') }}</span>
              </div>
              <div class="help-note">
                <KioskIcon name="badge" size="sm" tone="accent" :filled="true" />
                <span>{{ t('auth.faceScan.enterId') }}</span>
              </div>
              <div class="help-note">
                <KioskIcon name="receipt_long" size="sm" tone="steel" :filled="true" />
                <span>{{ t('checkout.printReceipt') }}</span>
              </div>
            </div>
          </article>
        </section>
      </div>
    </div>
  </el-dialog>
</template>

<style scoped>
.help-modal :deep(.el-dialog__body) {
  padding: 0;
}

.help-scene {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  padding:
    calc(var(--kiosk-safe-top) + 24px)
    calc(var(--kiosk-safe-right) + 24px)
    calc(var(--kiosk-safe-bottom) + 24px)
    calc(var(--kiosk-safe-left) + 24px);
  overflow: auto;
}

.help-scene__backdrop {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at top left, rgba(183, 255, 69, 0.16), transparent 24%),
    radial-gradient(circle at 88% 16%, rgba(20, 110, 104, 0.18), transparent 26%),
    linear-gradient(180deg, rgba(247, 241, 230, 0.98) 0%, rgba(239, 230, 215, 1) 100%);
}

.help-scene__shell {
  position: relative;
  width: min(1180px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.help-hero,
.help-card {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 30px;
  background: rgba(255, 251, 244, 0.94);
  box-shadow: var(--kiosk-shadow-soft);
}

.help-hero {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(260px, 320px);
  gap: 22px;
  padding: 24px;
  align-items: center;
}

.help-hero__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 108px;
  height: 108px;
  border-radius: 34px;
  background: linear-gradient(135deg, rgba(20, 110, 104, 0.96) 0%, rgba(16, 63, 60, 1) 100%);
  box-shadow: 0 18px 34px rgba(20, 110, 104, 0.22);
}

.help-hero__copy {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.help-hero__title {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: clamp(2.4rem, 5vw, 4rem);
  line-height: 0.9;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.help-hero__text {
  margin: 0;
  max-width: 40rem;
  color: var(--kiosk-text-muted);
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
}

.help-hero__actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.help-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 18px;
}

.help-card {
  padding: 24px;
}

.help-card__header {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.help-card__header h2 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.6rem;
  line-height: 0.96;
  text-transform: uppercase;
  color: var(--kiosk-text);
}

.help-card__header p {
  margin: 8px 0 0;
  color: var(--kiosk-text-muted);
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1.5;
}

.help-contact-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 20px;
}

.help-contact-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px 18px;
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(255, 253, 248, 0.98) 0%, rgba(243, 235, 224, 0.92) 100%);
  border: 1px solid rgba(209, 197, 180, 0.82);
}

.help-contact-row strong,
.help-contact-row span {
  display: block;
}

.help-contact-row strong {
  color: var(--kiosk-text);
  font-weight: 900;
}

.help-contact-row span {
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.help-contact-row__number {
  font-family: var(--kiosk-display-font);
  font-size: 1.36rem;
  line-height: 0.95;
  color: var(--kiosk-primary-strong);
}

.help-notes {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 20px;
}

.help-note {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 14px 16px;
  border-radius: 18px;
  background: rgba(243, 235, 224, 0.82);
  color: var(--kiosk-text);
  font-size: 0.9rem;
  font-weight: 800;
}

:global(html.layout-stack) .help-hero,
:global(html.layout-stack) .help-grid,
:global(html.viewport-phone) .help-hero,
:global(html.viewport-phone) .help-grid,
:global(html.viewport-compact) .help-hero,
:global(html.viewport-compact) .help-grid {
  grid-template-columns: 1fr;
}

:global(html.layout-stack) .help-scene,
:global(html.viewport-phone) .help-scene,
:global(html.viewport-compact) .help-scene {
  padding:
    calc(var(--kiosk-safe-top) + 16px)
    calc(var(--kiosk-safe-right) + 16px)
    calc(var(--kiosk-safe-bottom) + 16px)
    calc(var(--kiosk-safe-left) + 16px);
}

:global(html.layout-stack) .help-contact-row,
:global(html.viewport-phone) .help-contact-row,
:global(html.viewport-compact) .help-contact-row {
  align-items: flex-start;
  flex-direction: column;
}
</style>
