<template>
  <div class="face-scan-page min-h-screen bg-black flex flex-col relative">
    <FaceScanInterface />
    
    <!-- Back Button -->
    <div class="absolute top-4 left-4 z-10">
      <KioskButton variant="ghost" custom-class="!bg-white/10 !text-white" @click="router.push('/language')">
        <el-icon><ArrowLeft /></el-icon>
        {{ $t('back') }}
      </KioskButton>
    </div>

    <!-- Help Button -->
    <div class="absolute bottom-4 right-4 z-10">
      <KioskButton variant="ghost" custom-class="!bg-white/10 !text-white" @click="showHelp = true">
        <el-icon><QuestionFilled /></el-icon>
        {{ $t('help') }}
      </KioskButton>
    </div>

    <!-- Help Dialog -->
    <el-dialog
      v-model="showHelp"
      :title="$t('help')"
      width="500px"
      align-center
      destroy-on-close
    >
      <div class="space-y-4">
        <div class="flex gap-4 items-start">
          <div class="min-w-[48px] min-h-[48px] rounded-xl bg-primary/10 flex items-center justify-center">
            <el-icon :size="24" class="text-primary"><Camera /></el-icon>
          </div>
          <div>
            <p class="font-semibold text-text">{{ $t('faceScanHelpTitle') }}</p>
            <p class="text-sm mt-1">{{ $t('faceScanHelpText') }}</p>
          </div>
        </div>
        <div class="flex gap-4 items-start">
          <div class="min-w-[48px] min-h-[48px] rounded-xl bg-secondary/10 flex items-center justify-center">
            <el-icon :size="24" class="text-secondary"><WarningFilled /></el-icon>
          </div>
          <div>
            <p class="font-semibold text-text">{{ $t('cameraNotWorking') }}</p>
            <p class="text-sm mt-1">{{ $t('cameraNotWorkingText') }}</p>
          </div>
        </div>
      </div>
      
      <template #footer>
        <KioskButton variant="primary" class="w-full" @click="showHelp = false">
          {{ $t('gotIt') }}
        </KioskButton>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, QuestionFilled, Camera, WarningFilled } from '@element-plus/icons-vue'
import FaceScanInterface from '~/components/organisms/FaceScanInterface.vue'

definePageMeta({ auth: false, title: 'faceScan' })

const router = useRouter()
const showHelp = ref(false)
</script>

<style scoped>
.face-scan-page {
  min-height: 100vh;
}
</style>
