<template>
  <div class="users-admin">
    <main class="users-workspace kiosk-split-layout kiosk-split-layout--side-last">
      <section class="users-main kiosk-split-main">
        <div class="users-toolbar">
          <KioskInput
            v-model="searchQuery"
            prefix-icon="search"
            :placeholder="t('admin.users.search')"
            class="users-search"
            clearable
          />
        </div>

        <el-table
          ref="tableRef"
          :data="filteredUsers"
          style="width: 100%"
          height="100%"
          @row-click="handleRowClick"
        >
          <el-table-column label="" width="64">
            <template #default>
              <el-avatar :size="40" shape="square" />
            </template>
          </el-table-column>
          <el-table-column prop="name" :label="t('admin.users.name')" min-width="160" />
          <el-table-column prop="id" :label="t('admin.users.studentId')" width="120" />
          <el-table-column prop="grade" :label="t('admin.users.grade')" width="80" />
          <el-table-column :label="t('admin.users.balance')" width="120">
            <template #default="{ row }">
              {{ formatCurrency(row.balance) }}
            </template>
          </el-table-column>
          <el-table-column :label="t('admin.users.faceStatus')" width="130">
            <template #default="{ row }">
              <el-tag :type="faceTagType(row.faceStatus)" :effect="faceTagEffect(row.faceStatus)" size="large">
                {{ faceTagLabel(row.faceStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="t('admin.users.status')" width="120">
            <template #default="{ row }">
              <el-tag :type="row.active ? 'success' : 'info'" :effect="row.active ? 'dark' : 'plain'" size="large">
                {{ row.active ? t('admin.users.active') : t('admin.users.inactive') }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="t('admin.users.actions')" width="120" fixed="right">
            <template #default="{ row }">
              <div class="table-actions">
                <el-switch
                  :model-value="row.active"
                  size="large"
                  @change="(val: boolean) => toggleActive(row, val)"
                />
              </div>
            </template>
          </el-table-column>
        </el-table>
      </section>

      <aside class="users-sidebar kiosk-split-side">
        <div class="users-sidebar__panel kiosk-sticky-panel">
          <div class="users-sidebar__header">
            <div>
              <el-tag type="success">{{ t('admin.storage.persisted') }}</el-tag>
              <h2>{{ t('admin.users.totalUsers', { count: users.length }) }}</h2>
            </div>
            <KioskIcon name="people" size="lg" tone="steel" :filled="true" />
          </div>
          <div class="users-sidebar__stats">
            <div class="stat-chip stat-chip--ready">
              <span>{{ activeUserCount }}</span>
              <small>{{ t('admin.users.active') }}</small>
            </div>
            <div class="stat-chip stat-chip--empty">
              <span>{{ inactiveUserCount }}</span>
              <small>{{ t('admin.users.inactive') }}</small>
            </div>
          </div>
          <div class="users-sidebar__actions">
            <KioskButton variant="ghost" size="large" icon="refresh" block :loading="loading" @click="loadUsers(true)">
              {{ t('common.refresh') }}
            </KioskButton>
          </div>
          <el-empty v-if="users.length === 0" :description="t('admin.users.empty')" :image-size="80" />
          <TransitionGroup v-else name="list" tag="div" class="users-sidebar__scroll kiosk-scroll-panel">
            <article
              v-for="user in users"
              :key="user.id"
              class="user-card"
              @click="selectUser(user)"
            >
              <el-avatar :size="44" shape="square" class="user-card__thumb" />
              <div class="user-card__meta">
                <strong>{{ user.name }}</strong>
                <span>{{ t('admin.users.grade') }} {{ user.grade }} &middot; {{ user.id }}</span>
                <el-tag :type="user.active ? 'success' : 'info'" :effect="user.active ? 'dark' : 'plain'" size="small">
                  {{ user.active ? t('admin.users.active') : t('admin.users.inactive') }}
                </el-tag>
              </div>
              <div class="user-card__right">
                <span class="user-card__balance">{{ formatCurrency(user.balance) }}</span>
              </div>
            </article>
          </TransitionGroup>
        </div>
      </aside>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useKioskToast } from '~/composables/useKioskToast'
import { formatCurrency } from '~/utils/formatCurrency'
import { definePageMeta, useI18n } from '#imports'
import type { AdminUser } from '~/server/utils/mockAdminData'

definePageMeta({ layout: 'admin', ssr: false, middleware: 'admin-auth' })

const { t } = useI18n()
const toast = useKioskToast()

const tableRef = ref<any>(null)
const users = ref<AdminUser[]>([])
const loading = ref(false)
const searchQuery = ref('')

const filteredUsers = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  if (!q) return users.value
  return users.value.filter(u => u.name.toLowerCase().includes(q))
})

const activeUserCount = computed(() => users.value.filter(u => u.active).length)
const inactiveUserCount = computed(() => users.value.filter(u => !u.active).length)

function faceTagType(status: string): 'success' | 'warning' | 'info' {
  if (status === 'arcface') return 'success'
  if (status === 'legacy') return 'warning'
  return 'info'
}

function faceTagEffect(status: string): 'dark' | 'plain' {
  return status === 'arcface' ? 'dark' : 'plain'
}

function faceTagLabel(status: string): string {
  const key: Record<string, string> = {
    arcface: 'admin.users.arcface',
    legacy: 'admin.users.legacy',
    none: 'admin.users.none',
  }
  return t(key[status] || status)
}

onMounted(() => loadUsers())

async function loadUsers(notify = false) {
  loading.value = true
  try {
    const result = await $fetch<{ users: AdminUser[] }>('/api/admin/users')
    users.value = result.users
    if (notify) toast.showSuccess(t('common.refreshed'))
  } finally {
    loading.value = false
  }
}

function handleRowClick(row: AdminUser) {
  selectUser(row)
}

function selectUser(user: AdminUser) {
  // placeholder for future detail view
}

async function toggleActive(user: AdminUser, active: boolean) {
  try {
    await $fetch(`/api/admin/users/${user.id}`, {
      method: 'PUT',
      body: { active },
    })
    toast.showSuccess(`${user.name}: ${active ? t('admin.users.active') : t('admin.users.inactive')}`)
    await loadUsers()
  } catch {
    toast.showError(t('common.error'))
  }
}
</script>

<style scoped>
.users-admin {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.users-workspace {
  flex: 1;
  min-height: 0;
}

.users-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.users-toolbar {
  display: flex;
  gap: 12px;
}

.users-search {
  flex: 1;
  max-width: 360px;
}

.users-main :deep(.el-table) {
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

.users-sidebar__panel {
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

.users-sidebar__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.users-sidebar__header h2 {
  margin: 10px 0 0;
  font-family: var(--kiosk-display-font);
  font-size: 1.5rem;
  line-height: 0.92;
  text-transform: uppercase;
}

.users-sidebar__stats {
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

.users-sidebar__actions {
  display: flex;
  gap: 8px;
}

.users-sidebar__scroll {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
}

.user-card {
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

.user-card:hover {
  border-color: rgba(20, 110, 104, 0.3);
  box-shadow: 0 0 0 2px rgba(20, 110, 104, 0.08);
}

.user-card__thumb {
  border-radius: 12px;
}

.user-card__meta {
  min-width: 0;
}

.user-card__meta strong,
.user-card__meta span {
  display: block;
  overflow-wrap: anywhere;
}

.user-card__meta strong {
  color: var(--kiosk-text);
  font-size: 0.86rem;
  font-weight: 900;
}

.user-card__meta span {
  color: var(--kiosk-text-muted);
  font-size: 0.7rem;
  font-weight: 800;
  margin: 3px 0 5px;
}

.user-card__meta :deep(.el-tag) {
  font-size: 0.6rem;
  height: 20px;
  padding: 0 6px;
}

.user-card__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.user-card__balance {
  font-family: var(--kiosk-display-font);
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--kiosk-accent);
  white-space: nowrap;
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
