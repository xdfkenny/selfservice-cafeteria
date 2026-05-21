<template>
  <AuthLayout>
    <div class="text-center space-y-8 max-w-4xl">
      <h1 class="text-5xl font-bold text-primary font-heading mb-12">
        {{ $t('selectLanguage') }}
      </h1>

      <div class="grid grid-cols-2 gap-6">
        <LanguageOption
          v-for="locale in locales"
          :key="locale.code"
          :code="locale.code"
          :name="locale.name"
          :flag="locale.flag"
          :active="currentLocale === locale.code"
          @select="selectLanguage(locale.code)"
        />
      </div>
    </div>
  </AuthLayout>
</template>

<script setup lang="ts">
import LanguageOption from '~/components/molecules/LanguageOption.vue'
import AuthLayout from '~/components/templates/AuthLayout.vue'

interface LocaleInfo {
  code: string
  name: string
  flag: string
}

definePageMeta({ auth: false, title: 'selectLanguage' })

const { locale: currentLocale, setLocale } = useI18n()
const router = useRouter()

const locales: LocaleInfo[] = [
  { code: 'en', name: 'English', flag: 'us' },
  { code: 'es', name: 'Español', flag: 've' },
  { code: 'zh', name: '中文', flag: 'cn' },
  { code: 'fr', name: 'Français', flag: 'fr' }
]

async function selectLanguage(code: string) {
  try {
    await setLocale(code)
  } catch (e) {
    console.error('Language switch failed:', e)
  }
  router.push('/face-scan')
}
</script>
