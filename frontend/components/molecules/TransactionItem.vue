<script setup lang="ts">
import type { Transaction } from 'shared/types/index'
import { formatCurrency } from '~/utils/formatCurrency'
import { ShoppingCart, Coin, Refresh, InfoFilled } from '@element-plus/icons-vue'
import type { Component } from 'vue'
import { computed } from 'vue'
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

const iconMap: Record<string, Component> = {
  purchase: ShoppingCart,
  recharge: Coin,
  refund: Refresh,
  adjustment: ShoppingCart,
}

const typeIcon = computed(() => iconMap[props.transaction.type] || InfoFilled)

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
      <el-icon :size="20">
        <component :is="typeIcon" />
      </el-icon>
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
  grid-template-columns: 40px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(216, 226, 238, 0.82);
}

.transaction-item:last-child {
  border-bottom: none;
}

.transaction-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  flex-shrink: 0;
}

.transaction-icon.positive {
  background: rgba(7, 193, 96, 0.16);
  color: var(--kiosk-success);
}

.transaction-icon.negative {
  background: rgba(217, 54, 62, 0.14);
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
  font-size: 0.8rem;
  color: var(--kiosk-text-muted);
  margin-top: 2px;
}

.transaction-amount {
  font-size: 1rem;
  font-weight: 900;
  min-width: 80px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.transaction-amount.positive {
  color: var(--kiosk-success);
}

.transaction-amount.negative {
  color: var(--kiosk-danger);
}

.transaction-balance {
  text-align: right;
  min-width: 80px;
}

.balance-label {
  font-size: 0.7rem;
  color: var(--kiosk-text-muted);
  text-transform: uppercase;
  font-weight: 700;
}

.balance-value {
  font-size: 0.85rem;
  font-weight: 800;
  color: var(--kiosk-text);
  font-variant-numeric: tabular-nums;
}

:global(html.layout-stack) .transaction-item,
:global(html.viewport-compact) .transaction-item {
  grid-template-columns: 40px minmax(0, 1fr);
  align-items: start;
}

:global(html.layout-stack) .transaction-amount,
:global(html.layout-stack) .transaction-balance,
:global(html.viewport-compact) .transaction-amount,
:global(html.viewport-compact) .transaction-balance {
  min-width: 0;
  text-align: left;
}

:global(html.layout-stack) .transaction-amount,
:global(html.viewport-compact) .transaction-amount {
  grid-column: 2;
}

:global(html.layout-stack) .transaction-balance,
:global(html.viewport-compact) .transaction-balance {
  grid-column: 2;
}

:global(html.layout-stack) .transaction-info,
:global(html.viewport-compact) .transaction-info {
  padding-top: 2px;
}
</style>
