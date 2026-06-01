<template>
  <div class="products-admin">
    <main class="products-workspace kiosk-split-layout kiosk-split-layout--side-last">
      <section class="products-main kiosk-split-main">
        <div class="products-toolbar">
          <KioskInput
            v-model="searchQuery"
            prefix-icon="search"
            :placeholder="t('admin.products.search')"
            class="products-search"
            clearable
          />
        </div>

        <el-table
          ref="tableRef"
          :data="filteredProducts"
          style="width: 100%"
          height="100%"
          @row-click="handleRowClick"
        >
          <el-table-column :label="t('admin.products.image')" width="64">
            <template #default="{ row }">
              <el-avatar :size="40" :src="row.image" shape="square" />
            </template>
          </el-table-column>
          <el-table-column prop="name" :label="t('admin.products.name')" min-width="160" />
          <el-table-column :label="t('admin.products.price')" width="100">
            <template #default="{ row }">
              {{ formatCurrency(row.price) }}
            </template>
          </el-table-column>
          <el-table-column prop="category" :label="t('admin.products.category')" width="140" />
          <el-table-column prop="stock" :label="t('admin.products.stock')" width="80" />
          <el-table-column :label="t('admin.products.status')" width="120">
            <template #default="{ row }">
              <el-tag :type="row.active ? 'success' : 'info'" :effect="row.active ? 'dark' : 'plain'" size="large">
                {{ row.active ? t('admin.products.active') : t('admin.products.inactive') }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="t('admin.products.actions')" width="140" fixed="right">
            <template #default="{ row }">
              <div class="table-actions">
                <KioskButton variant="ghost" size="small" icon="edit" @click.stop="editProduct(row)" />
              </div>
            </template>
          </el-table-column>
        </el-table>

        <Transition name="slide-up">
          <section v-if="showForm" class="products-form-panel">
            <div class="products-form-panel__head">
              <h3>{{ isEditing ? t('admin.products.edit') : t('admin.products.create') }}</h3>
              <KioskButton variant="ghost" size="small" icon="close" @click="closeForm" />
            </div>
            <div class="products-form-panel__body">
              <label class="products-field">
                <span>{{ t('admin.products.name') }}</span>
                <KioskInput v-model="form.name" placeholder="Product name" />
              </label>
              <label class="products-field">
                <span>{{ t('admin.products.price') }}</span>
                <el-input-number v-model="form.price" size="large" :min="0" :step="0.5" :precision="2" />
              </label>
              <label class="products-field">
                <span>{{ t('admin.products.category') }}</span>
                <el-select v-model="form.category" size="large" style="width: 100%">
                  <el-option label="Hot Meals" value="hot-meals" />
                  <el-option label="Cold Meals" value="cold-meals" />
                  <el-option label="Snacks" value="snacks" />
                  <el-option label="Beverages" value="beverages" />
                  <el-option label="Desserts" value="desserts" />
                  <el-option label="Specials" value="specials" />
                </el-select>
              </label>
              <label class="products-field">
                <span>{{ t('admin.products.stock') }}</span>
                <el-input-number v-model="form.stock" size="large" :min="0" :step="1" />
              </label>
              <label class="products-field products-field--inline">
                <span>{{ t('admin.products.status') }}</span>
                <el-switch v-model="form.active" size="large" />
              </label>
            </div>
            <div class="products-form-panel__foot">
              <KioskButton variant="ghost" size="large" icon="close" @click="closeForm">
                {{ t('common.cancel') }}
              </KioskButton>
              <KioskButton variant="primary" size="xlarge" icon="save" :loading="saving" :disabled="!form.name" @click="saveProduct">
                {{ t('admin.products.save') }}
              </KioskButton>
            </div>
          </section>
        </Transition>
      </section>

      <aside class="products-sidebar kiosk-split-side">
        <div class="products-sidebar__panel kiosk-sticky-panel">
          <div class="products-sidebar__header">
            <div>
              <el-tag type="success">{{ t('admin.storage.persisted') }}</el-tag>
              <h2>{{ t('admin.products.totalProducts', { count: products.length }) }}</h2>
            </div>
            <KioskIcon name="restaurant" size="lg" tone="steel" :filled="true" />
          </div>
          <div class="products-sidebar__stats">
            <div class="stat-chip stat-chip--ready">
              <span>{{ activeCount }}</span>
              <small>{{ t('admin.products.activeProducts', { count: activeCount }) }}</small>
            </div>
            <div class="stat-chip stat-chip--empty">
              <span>{{ inactiveCount }}</span>
              <small>{{ t('admin.products.inactiveProducts', { count: inactiveCount }) }}</small>
            </div>
          </div>
          <div class="products-sidebar__actions">
            <KioskButton variant="secondary" size="large" icon="add" block @click="openNewForm">
              {{ t('admin.products.create') }}
            </KioskButton>
            <KioskButton variant="ghost" size="large" icon="refresh" block :loading="loading" @click="loadProducts(true)">
              {{ t('common.refresh') }}
            </KioskButton>
          </div>
          <el-empty v-if="products.length === 0" :description="t('admin.products.empty')" :image-size="80" />
          <TransitionGroup v-else name="list" tag="div" class="products-sidebar__scroll kiosk-scroll-panel">
            <article
              v-for="product in products"
              :key="product.id"
              class="product-card"
              :class="{ 'product-card--selected': editingId === product.id }"
              @click="editProduct(product)"
            >
              <el-avatar :size="44" :src="product.image" shape="square" class="product-card__thumb" />
              <div class="product-card__meta">
                <strong>{{ product.name }}</strong>
                <span>{{ product.category }} &middot; {{ formatCurrency(product.price) }}</span>
                <el-tag :type="product.active ? 'success' : 'info'" :effect="product.active ? 'dark' : 'plain'" size="small">
                  {{ product.active ? t('admin.products.active') : t('admin.products.inactive') }}
                </el-tag>
              </div>
              <div class="product-card__right">
                <span class="product-card__stock">{{ t('admin.products.stock') }}: {{ product.stock }}</span>
              </div>
            </article>
          </TransitionGroup>
        </div>
      </aside>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useKioskToast } from '~/composables/useKioskToast'
import { formatCurrency } from '~/utils/formatCurrency'
import { definePageMeta, useI18n } from '#imports'
import type { AdminProduct } from '~/server/utils/mockAdminData'

definePageMeta({ layout: 'admin', ssr: false, middleware: 'admin-auth' })

const { t } = useI18n()
const toast = useKioskToast()

const tableRef = ref<any>(null)
const products = ref<AdminProduct[]>([])
const loading = ref(false)
const searchQuery = ref('')

const filteredProducts = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  if (!q) return products.value
  return products.value.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.category.toLowerCase().includes(q)
  )
})

const activeCount = computed(() => products.value.filter(p => p.active).length)
const inactiveCount = computed(() => products.value.filter(p => !p.active).length)

const showForm = ref(false)
const editingId = ref<string | null>(null)
const isEditing = computed(() => editingId.value !== null)

const form = reactive({
  name: '',
  price: 0,
  category: 'hot-meals',
  stock: 0,
  active: true,
})

onMounted(() => loadProducts())

async function loadProducts(notify = false) {
  loading.value = true
  try {
    const result = await $fetch<{ products: AdminProduct[] }>('/api/admin/products')
    products.value = result.products
    if (notify) toast.showSuccess(t('common.refreshed'))
  } finally {
    loading.value = false
  }
}

function handleRowClick(row: AdminProduct) {
  editProduct(row)
}

function openNewForm() {
  resetForm()
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  resetForm()
}

function editProduct(product: AdminProduct) {
  editingId.value = product.id
  form.name = product.name
  form.price = product.price
  form.category = product.category
  form.stock = product.stock
  form.active = product.active
  showForm.value = true
}

function resetForm() {
  editingId.value = null
  form.name = ''
  form.price = 0
  form.category = 'hot-meals'
  form.stock = 0
  form.active = true
}

const saving = ref(false)

async function saveProduct() {
  saving.value = true
  try {
    if (isEditing.value) {
      await $fetch(`/api/admin/products/${editingId.value}`, {
        method: 'PUT',
        body: { ...form },
      })
      toast.showSuccess(t('admin.products.updated'))
    } else {
      await $fetch('/api/admin/products', {
        method: 'POST',
        body: { ...form },
      })
      toast.showSuccess(t('admin.products.saved'))
    }
    closeForm()
    await loadProducts()
  } catch {
    toast.showError(t('common.error'))
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.products-admin {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.products-workspace {
  flex: 1;
  min-height: 0;
}

.products-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.products-toolbar {
  display: flex;
  gap: 12px;
}

.products-search {
  flex: 1;
  max-width: 360px;
}

.products-main :deep(.el-table) {
  --el-table-border-color: rgba(209, 197, 180, 0.6);
  --el-table-header-bg-color: rgba(247, 241, 230, 0.7);
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  overflow: hidden;
}

.table-actions {
  display: flex;
  gap: 6px;
}

.products-form-panel {
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.96);
  box-shadow: var(--kiosk-shadow-soft);
  padding: 20px;
}

.products-form-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.products-form-panel__head h3 {
  margin: 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.4rem;
  text-transform: uppercase;
}

.products-form-panel__body {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.products-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.products-field span {
  color: var(--kiosk-text);
  font-size: 0.84rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.products-field :deep(.el-input-number) {
  width: 100%;
  max-width: 280px;
}

.products-field :deep(.el-input-number__decrease),
.products-field :deep(.el-input-number__increase) {
  width: 56px;
}

.products-form-panel__foot {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
}

.products-form-panel__foot :last-child {
  margin-left: auto;
}

.products-sidebar__panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: calc(100dvh - var(--kiosk-safe-top) - var(--kiosk-safe-bottom) - 140px);
  padding: 18px;
  border: 1px solid rgba(209, 197, 180, 0.92);
  border-radius: 24px;
  background: rgba(255, 251, 244, 0.95);
  box-shadow: var(--kiosk-shadow-soft);
  overflow: hidden;
}

.products-sidebar__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.products-sidebar__header h2 {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.5rem;
  line-height: 0.92;
  text-transform: uppercase;
}

.products-sidebar__stats {
  display: flex;
  gap: 8px;
}

.stat-chip {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 6px;
  border-radius: 16px;
  background: rgba(247, 241, 230, 0.8);
  font-family: var(--kiosk-display-font);
  font-size: 1.2rem;
  line-height: 1;
}

.stat-chip small {
  font-family: var(--kiosk-ui-font);
  font-size: 0.62rem;
  font-weight: 800;
  text-transform: uppercase;
  opacity: 0.6;
}

.stat-chip--ready {
  color: var(--kiosk-success);
}

.stat-chip--empty {
  color: var(--kiosk-steel);
}

.products-sidebar__actions {
  display: flex;
  gap: 8px;
}

.products-sidebar__scroll {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
}

.product-card {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border: 1px solid rgba(209, 197, 180, 0.72);
  border-radius: 18px;
  background: rgba(255, 253, 248, 0.86);
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.product-card:hover {
  border-color: rgba(20, 110, 104, 0.3);
  box-shadow: 0 0 0 2px rgba(20, 110, 104, 0.08);
}

.product-card--selected {
  border-color: rgba(20, 110, 104, 0.5);
  box-shadow: 0 0 0 3px rgba(20, 110, 104, 0.15);
  background: rgba(20, 110, 104, 0.06);
}

.product-card__thumb {
  border-radius: 12px;
}

.product-card__meta {
  min-width: 0;
}

.product-card__meta strong,
.product-card__meta span {
  display: block;
  overflow-wrap: anywhere;
}

.product-card__meta strong {
  color: var(--kiosk-text);
  font-size: 0.86rem;
  font-weight: 900;
}

.product-card__meta span {
  color: var(--kiosk-text-muted);
  font-size: 0.7rem;
  font-weight: 800;
  margin: 3px 0 5px;
}

.product-card__meta :deep(.el-tag) {
  font-size: 0.6rem;
  height: 20px;
  padding: 0 6px;
}

.product-card__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.product-card__stock {
  font-family: var(--kiosk-display-font);
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--kiosk-accent);
  white-space: nowrap;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.25s ease;
}

.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(16px);
}

.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}
</style>
