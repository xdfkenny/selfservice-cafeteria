<script setup lang="ts">
import type { ProductCatalogSource, ProductCatalogStatus } from '~/composables/services/useProductService'
import type { KioskTone } from '~/constants/kioskPresentation'
import { computed } from 'vue'
import { useI18n } from '#imports'

const props = withDefaults(defineProps<{
  status: ProductCatalogStatus
  loading?: boolean
}>(), {
  loading: false,
})

const emit = defineEmits<{
  refresh: []
}>()

const { t } = useI18n()

const CATALOG_STATUS_PRESENTATION: Record<ProductCatalogSource, {
  icon: string
  tone: KioskTone
  filled?: boolean
  className: string
  labelKey: string
  detailKey: string
}> = {
  api: {
    icon: 'cloud_done',
    tone: 'success',
    filled: true,
    className: 'live',
    labelKey: 'menu.catalogStatus.live',
    detailKey: 'menu.catalogStatus.liveDetail',
  },
  'api-cache': {
    icon: 'hub',
    tone: 'primary',
    filled: true,
    className: 'cached',
    labelKey: 'menu.catalogStatus.cached',
    detailKey: 'menu.catalogStatus.cachedDetail',
  },
  'local-cache': {
    icon: 'inventory_2',
    tone: 'primary',
    filled: true,
    className: 'cached',
    labelKey: 'menu.catalogStatus.kioskCache',
    detailKey: 'menu.catalogStatus.kioskCacheDetail',
  },
  'peer-cache': {
    icon: 'sync_saved_locally',
    tone: 'primary',
    filled: true,
    className: 'peer-cache',
    labelKey: 'menu.catalogStatus.peerCache',
    detailKey: 'menu.catalogStatus.peerCacheDetail',
  },
  'p2p-cache': {
    icon: 'sync_saved_locally',
    tone: 'primary',
    filled: true,
    className: 'synced-cache',
    labelKey: 'menu.catalogStatus.p2p',
    detailKey: 'menu.catalogStatus.p2pDetail',
  },
  'stale-cache': {
    icon: 'wifi_off',
    tone: 'warning',
    filled: true,
    className: 'offline',
    labelKey: 'menu.catalogStatus.stale',
    detailKey: 'menu.catalogStatus.staleDetail',
  },
  local: {
    icon: 'inventory_2',
    tone: 'steel',
    className: 'local',
    labelKey: 'menu.catalogStatus.local',
    detailKey: 'menu.catalogStatus.localDetail',
  },
  'local-fallback': {
    icon: 'sync_problem',
    tone: 'warning',
    filled: true,
    className: 'fallback',
    labelKey: 'menu.catalogStatus.fallback',
    detailKey: 'menu.catalogStatus.fallbackDetail',
  },
}

const presentation = computed(() => CATALOG_STATUS_PRESENTATION[props.status.source])
const detailParams = computed(() => ({
  count: props.status.productCount,
}))
const loadingText = computed(() => {
  if (!props.loading) return ''
  if (props.status.productCount > 0) return t('menu.catalogStatus.refreshing')
  return t('menu.catalogStatus.loading')
})
</script>

<template>
  <section
    class="product-catalog-status"
    :class="[
      `product-catalog-status--${presentation.className}`,
      { 'is-loading': loading },
    ]"
    role="status"
    aria-live="polite"
    aria-atomic="true"
    :aria-busy="loading"
  >
    <span class="product-catalog-status__icon">
      <KioskIcon
        :name="presentation.icon"
        size="sm"
        :tone="presentation.tone"
        :filled="presentation.filled"
      />
    </span>

    <div class="product-catalog-status__copy">
      <strong>
        {{ loadingText || t(presentation.labelKey) }}
      </strong>
      <span>{{ t(presentation.detailKey, detailParams) }}</span>
    </div>

    <span
      v-if="loading && !status.isFallback"
      class="product-catalog-status__loading"
      aria-hidden="true"
    >
      <KioskIcon name="autorenew" size="sm" color="currentColor" />
    </span>

    <button
      v-if="status.isFallback"
      type="button"
      class="product-catalog-status__refresh"
      :disabled="loading"
      :aria-label="t('menu.catalogStatus.refresh')"
      @click="emit('refresh')"
    >
      <KioskIcon :name="loading ? 'autorenew' : 'refresh'" size="sm" color="currentColor" />
      <span>{{ loading ? t('common.loading') : t('common.refresh') }}</span>
    </button>
  </section>
</template>

<style scoped>
.product-catalog-status {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 58px;
  padding: 10px 14px;
  border: 1px solid rgba(92, 109, 112, 0.16);
  border-radius: 16px;
  background: rgba(255, 253, 248, 0.9);
  color: var(--kiosk-text);
}

.product-catalog-status--offline,
.product-catalog-status--fallback {
  border-color: rgba(194, 65, 12, 0.28);
  background: color-mix(in srgb, var(--kiosk-ember) 10%, white);
}

.product-catalog-status--live,
.product-catalog-status--cached,
.product-catalog-status--synced-cache,
.product-catalog-status--peer-cache {
  border-color: rgba(20, 110, 104, 0.2);
}

.product-catalog-status__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 999px;
  background: rgba(20, 110, 104, 0.08);
  flex-shrink: 0;
}

.product-catalog-status--offline .product-catalog-status__icon,
.product-catalog-status--fallback .product-catalog-status__icon {
  background: rgba(255, 140, 66, 0.16);
}

.product-catalog-status__copy {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.product-catalog-status__copy strong {
  color: var(--kiosk-text);
  font-size: 0.9rem;
  font-weight: 1000;
}

.product-catalog-status__copy span {
  color: var(--kiosk-text-muted);
  font-size: 0.82rem;
  font-weight: 800;
}

.product-catalog-status__refresh {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-left: auto;
  padding: 0 16px;
  border: 1px solid rgba(20, 110, 104, 0.22);
  border-radius: 999px;
  background: #fffdf8;
  color: var(--kiosk-panel-deep);
  font-weight: 900;
  cursor: pointer;
}

.product-catalog-status__loading {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  margin-left: auto;
  border-radius: 999px;
  background: rgba(20, 110, 104, 0.08);
  color: var(--kiosk-panel-deep);
}

.product-catalog-status__refresh:disabled {
  opacity: 0.64;
  cursor: wait;
}

.product-catalog-status__refresh:disabled :deep(.kiosk-icon),
.product-catalog-status__loading :deep(.kiosk-icon),
.product-catalog-status.is-loading .product-catalog-status__refresh :deep(.kiosk-icon) {
  animation: product-catalog-refresh-spin 0.9s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .product-catalog-status__refresh:disabled :deep(.kiosk-icon),
  .product-catalog-status__loading :deep(.kiosk-icon),
  .product-catalog-status.is-loading .product-catalog-status__refresh :deep(.kiosk-icon) {
    animation: none;
  }
}

@keyframes product-catalog-refresh-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>

<style>
html.viewport-phone .product-catalog-status,
html.viewport-compact .product-catalog-status {
  align-items: stretch;
  flex-direction: column;
}

html.viewport-phone .product-catalog-status__refresh,
html.viewport-phone .product-catalog-status__loading,
html.viewport-compact .product-catalog-status__refresh {
  justify-content: center;
  width: 100%;
  margin-left: 0;
}

html.viewport-compact .product-catalog-status__loading {
  justify-content: center;
  width: 100%;
  margin-left: 0;
}
</style>
