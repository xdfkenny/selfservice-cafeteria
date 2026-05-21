<template>
  <AuthLayout>
    <div class="text-center space-y-8 max-w-lg w-full">
      <!-- User Info -->
      <div v-if="authStore.user" class="mb-8">
        <el-avatar
          :src="authStore.user.photo"
          :size="128"
          class="mx-auto mb-4"
        >
          <el-icon><UserFilled /></el-icon>
        </el-avatar>
        <h2 class="text-3xl font-bold text-primary">{{ authStore.user.name }}</h2>
        <p class="text-xl text-text/70">{{ authStore.user.grade }}</p>
      </div>

      <h1 class="text-4xl font-bold text-primary font-heading">
        {{ $t('enterPin') }}
      </h1>

      <!-- Lockout Screen -->
      <el-card v-if="authStore.isLocked" class="w-full" shadow="always">
        <div class="text-center py-8">
          <el-icon :size="64" class="text-danger mb-4"><Lock /></el-icon>
          <h2 class="text-2xl font-bold text-danger mb-2">{{ $t('accountLocked') }}</h2>
          <p class="text-text/70">{{ $t('callStaff') }}</p>
        </div>
      </el-card>

      <!-- PIN Keypad -->
      <PinKeypad v-else @verified="onPinVerified" />

      <KioskButton variant="ghost" class="mt-4" @click="router.push('/face-scan')">
        <el-icon class="mr-2"><ArrowLeft /></el-icon>
        {{ $t('back') }}
      </KioskButton>
    </div>
  </AuthLayout>
</template>

<script setup lang="ts">
import { UserFilled, Lock, ArrowLeft } from '@element-plus/icons-vue'
import PinKeypad from '~/components/organisms/PinKeypad.vue'
import AuthLayout from '~/components/templates/AuthLayout.vue'

definePageMeta({ auth: false, title: 'enterPin' })

const authStore = useAuthStore()
const router = useRouter()

async function onPinVerified() {
  const userStore = useUserStore()
  if (authStore.user) {
    await userStore.loadUserData(authStore.user.id)
  }
  router.push('/home')
}
</script>
