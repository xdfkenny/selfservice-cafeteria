<script setup lang="ts">
import type { Transaction } from 'shared/types/index'
import { computed } from 'vue'
import { TRANSACTION_PRESENTATION } from '~/constants/kioskPresentation'
import { formatCurrency } from '~/utils/formatCurrency'
import { useI18n, useNuxtApp } from '#imports'

const props = defineProps<{
  transaction: Transaction
}>()

const { t } = useI18n()
const { $dayjs: dayjs } = useNuxtApp()

const isPositive = computed(() => props.transaction.amount >= 0)
const formattedAmount = computed(() => {
  const prefix = isPositive.value ? '+' : ''
  return `${prefix}${formatCurrency(Math.abs(props.transaction.amount))}`
})
const relativeDate = computed(() => dayjs(props.transaction.createdAt).fromNow())
const typePresentation = computed(() => TRANSACTION_PRESENTATION[props.transaction.type] ?? { icon: 'info', tone: 'steel' })
const typeLabel = computed(() => {
  const map: Record<string, string> = {
    purchase: 'purchase',
    recharge: 'recharge',
    refund: 'refund',
    adjustment: 'adjustment',
  }
  return map[props.transaction.type] || props.transaction.type
})
</script>

<template>
  <div class="transaction-item">
    <div class="transaction-icon" :class="{ positive: isPositive, negative: !isPositive }">
      <KioskIcon :name="typePresentation.icon" size="sm" :tone="typePresentation.tone as any" :filled="true" />
    </div>

    <div class="transaction-info">
      <div class="transaction-type">{{ t(`account.history.${typeLabel}`) || typeLabel }}</div>
      <div class="transaction-date">{{ relativeDate }}</div>
    </div>

    <div class="transaction-amount" :class="{ positive: isPositive, negative: !isPositive }">
      {{ formattedAmount }}
    </div>

    <div class="transaction-balance">
      <div class="balance-label">{{ t('account.balance') }}</div>
      <div class="balance-value">{{ formatCurrency(transaction.balanceAfter) }}</div>
    </div>
  </div>
</template>

<style scoped>
.transaction-item {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(209, 197, 180, 0.72);
}

.transaction-item:last-child {
  border-bottom: none;
}

.transaction-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 16px;
}

.transaction-icon.positive {
  background: rgba(45, 159, 99, 0.12);
  color: var(--kiosk-success);
}

.transaction-icon.negative {
  background: rgba(216, 85, 64, 0.12);
  color: var(--kiosk-danger);
}

.transaction-info {
  min-width: 0;
}

.transaction-type {
  font-weight: 800;
  font-size: 0.95rem;
  color: var(--kiosk-text);
  text-transform: capitalize;
  overflow-wrap: anywhere;
}

.transaction-date {
  margin-top: 2px;
  font-size: 0.8rem;
  color: var(--kiosk-text-muted);
}

.transaction-amount {
  min-width: 88px;
  text-align: right;
  font-family: var(--kiosk-display-font);
  font-size: 1.25rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.transaction-amount.positive {
  color: var(--kiosk-success);
}

.transaction-amount.negative {
  color: var(--kiosk-danger);
}

.transaction-balance {
  min-width: 88px;
  text-align: right;
}

.balance-label {
  font-size: 0.68rem;
  color: var(--kiosk-text-muted);
  text-transform: uppercase;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.balance-value {
  font-size: 0.86rem;
  font-weight: 800;
  color: var(--kiosk-text);
  font-variant-numeric: tabular-nums;
}

:global(html.layout-stack) .transaction-item,
:global(html.viewport-compact) .transaction-item {
  grid-template-columns: 46px minmax(0, 1fr);
  align-items: start;
}

:global(html.layout-stack) .transaction-amount,
:global(html.layout-stack) .transaction-balance,
:global(html.viewport-compact) .transaction-amount,
:global(html.viewport-compact) .transaction-balance {
  min-width: 0;
  text-align: left;
  grid-column: 2;
}
</style>
