<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '#imports'
import { formatCurrency } from '~/utils/formatCurrency'

interface Props {
  total?: number
  backLabel?: string
  primaryLabel?: string
  primaryIcon?: string
  primaryDisabled?: boolean
  secondaryDisabled?: boolean
  showTotal?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  backLabel: 'common.back',
  primaryLabel: 'checkout.confirmAndPay',
  primaryIcon: 'lock',
  primaryDisabled: false,
  secondaryDisabled: false,
  showTotal: true,
})

const emit = defineEmits<{
  back: []
  primary: []
}>()

const { t } = useI18n()
</script>

<template>
  <footer
    v-if="props.showTotal || props.primaryLabel || props.backLabel"
    class="kiosk-footer kiosk-lower-action-zone"
  >
    <KioskButton
      v-if="props.backLabel"
      variant="secondary"
      size="large"
      icon="arrow_back"
      :disabled="props.secondaryDisabled"
      @click="$emit('back')"
    >
      {{ t(props.backLabel) }}
    </KioskButton>

    <div v-if="props.showTotal && props.total !== undefined" class="kiosk-footer__total">
      <span>{{ t('cart.total') }}</span>
      <strong>{{ formatCurrency(props.total) }}</strong>
    </div>

    <KioskButton
      v-if="props.primaryLabel"
      variant="primary"
      size="xlarge"
      :icon="props.primaryIcon"
      :disabled="props.primaryDisabled"
      @click="$emit('primary')"
    >
      {{ t(props.primaryLabel) }}
    </KioskButton>
  </footer>
</template>

<style scoped>
.kiosk-footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding:
    18px
    calc(var(--kiosk-safe-right) + 32px)
    calc(var(--kiosk-safe-bottom) + 18px)
    calc(var(--kiosk-safe-left) + 32px);
  border-top: 1px solid rgba(92, 109, 112, 0.18);
  background: rgba(255, 253, 248, 0.98);
  box-shadow: 0 -18px 42px rgba(72, 74, 71, 0.12);
}

.kiosk-footer__total {
  margin-left: auto;
  text-align: right;
}

.kiosk-footer__total span {
  display: block;
  color: var(--kiosk-text-muted);
  font-size: 0.92rem;
  font-weight: 1000;
}

.kiosk-footer__total strong {
  display: block;
  margin-top: 4px;
  color: var(--kiosk-ember-strong);
  font-family: var(--kiosk-display-font);
  font-size: 3rem;
  font-weight: 900;
  line-height: 0.82;
}

</style>

<style>
html.layout-stack .kiosk-footer,
html.viewport-phone .kiosk-footer,
html.viewport-compact .kiosk-footer {
  align-items: stretch;
  flex-direction: column;
  padding-inline: calc(var(--kiosk-safe-left) + 14px) calc(var(--kiosk-safe-right) + 14px);
}

html.layout-stack .kiosk-footer__total,
html.viewport-phone .kiosk-footer__total,
html.viewport-compact .kiosk-footer__total {
  margin-left: 0;
  text-align: left;
}
</style>