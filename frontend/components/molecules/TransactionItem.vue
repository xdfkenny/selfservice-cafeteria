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
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #edf2f7;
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
  background: #c6f6d5;
  color: #38a169;
}

.transaction-icon.negative {
  background: #fed7d7;
  color: #e53e3e;
}

.transaction-info {
  flex: 1;
}

.transaction-type {
  font-weight: 600;
  font-size: 0.9rem;
  color: #2d3748;
  text-transform: capitalize;
}

.transaction-date {
  font-size: 0.8rem;
  color: #a0aec0;
  margin-top: 2px;
}

.transaction-amount {
  font-size: 1rem;
  font-weight: 700;
  min-width: 80px;
  text-align: right;
}

.transaction-amount.positive {
  color: #38a169;
}

.transaction-amount.negative {
  color: #e53e3e;
}

.transaction-balance {
  text-align: right;
  min-width: 80px;
}

.balance-label {
  font-size: 0.7rem;
  color: #a0aec0;
}

.balance-value {
  font-size: 0.85rem;
  font-weight: 600;
  color: #2d3748;
}
</style>
