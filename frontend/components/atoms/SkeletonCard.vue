<template>
  <div
    class="skeleton-card"
    :style="{ width, minHeight: height }"
    :class="[`skeleton-card--${variant}`]"
  >
    <el-skeleton :rows="rowCount" animated>
      <template #template>
        <div class="skeleton-card__inner">
          <!-- Image placeholder for product variant -->
          <el-skeleton-item
            v-if="variant === 'product'"
            variant="image"
            class="skeleton-card__image"
          />

          <!-- Header row -->
          <div v-if="variant !== 'list'" class="skeleton-card__header">
            <el-skeleton-item variant="h3" class="skeleton-card__title" />
            <el-skeleton-item
              variant="text"
              class="skeleton-card__subtitle"
            />
          </div>

          <!-- Body rows -->
          <div class="skeleton-card__body">
            <el-skeleton-item
              v-for="i in bodyRows"
              :key="i"
              variant="text"
              :class="[
                'skeleton-card__row',
                i === bodyRows ? 'skeleton-card__row--short' : '',
              ]"
            />
          </div>

          <!-- Footer for product variant -->
          <div v-if="variant === 'product'" class="skeleton-card__footer">
            <el-skeleton-item variant="text" class="skeleton-card__price" />
            <el-skeleton-item variant="button" class="skeleton-card__action" />
          </div>

          <!-- Transaction variant specific -->
          <template v-if="variant === 'transaction'">
            <div class="skeleton-card__txn-row">
              <el-skeleton-item variant="text" class="skeleton-card__txn-label" />
              <el-skeleton-item variant="text" class="skeleton-card__txn-value" />
            </div>
            <div class="skeleton-card__txn-row">
              <el-skeleton-item variant="text" class="skeleton-card__txn-label" />
              <el-skeleton-item variant="text" class="skeleton-card__txn-value" />
            </div>
          </template>
        </div>
      </template>
    </el-skeleton>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  width?: string
  height?: string
  variant?: 'product' | 'transaction' | 'list'
}>(), {
  width: '100%',
  height: '320px',
  variant: 'product',
})

const variantConfig: Record<string, { rows: number; bodyRows: number }> = {
  product: { rows: 5, bodyRows: 2 },
  transaction: { rows: 4, bodyRows: 1 },
  list: { rows: 2, bodyRows: 0 },
}

const rowCount = computed(() => variantConfig[props.variant]?.rows ?? 5)
const bodyRows = computed(() => variantConfig[props.variant]?.bodyRows ?? 2)
</script>

<style scoped>
.skeleton-card {
  background: var(--el-bg-color, #ffffff);
  border-radius: 12px;
  border: 1px solid var(--el-border-color-light, #e2e8f0);
  padding: 20px;
  overflow: hidden;
  transition: border-color var(--duration-fast) var(--ease-spring), background var(--duration-fast) var(--ease-spring);
}

.skeleton-card__inner {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.skeleton-card--product .skeleton-card__inner {
  gap: 16px;
}

.skeleton-card--list .skeleton-card__inner {
  flex-direction: row;
  align-items: center;
  gap: 16px;
}

.skeleton-card__image {
  width: 100%;
  height: 140px;
  border-radius: 10px;
}

.skeleton-card__header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.skeleton-card__title {
  width: 60%;
  height: 24px;
  border-radius: 6px;
}

.skeleton-card__subtitle {
  width: 40%;
  height: 16px;
  border-radius: 6px;
}

.skeleton-card__body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.skeleton-card__row {
  width: 100%;
  height: 16px;
  border-radius: 6px;
}

.skeleton-card__row--short {
  width: 70%;
}

.skeleton-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}

.skeleton-card__price {
  width: 90px;
  height: 28px;
  border-radius: 8px;
}

.skeleton-card__action {
  width: 100px;
  height: 44px;
  border-radius: 22px;
}

.skeleton-card__txn-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.skeleton-card__txn-label {
  width: 35%;
  height: 16px;
  border-radius: 6px;
}

.skeleton-card__txn-value {
  width: 50%;
  height: 16px;
  border-radius: 6px;
}

.skeleton-card--list .skeleton-card__image {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  flex-shrink: 0;
}

.skeleton-card--list .skeleton-card__body {
  flex: 1;
  flex-direction: row;
  gap: 12px;
}

.skeleton-card--list .skeleton-card__row {
  height: 16px;
}
</style>
