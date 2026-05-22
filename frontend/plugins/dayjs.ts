import dayjs from 'dayjs'
import 'dayjs/locale/es'
import 'dayjs/locale/zh'
import 'dayjs/locale/fr'
import relativeTime from 'dayjs/plugin/relativeTime'
import localizedFormat from 'dayjs/plugin/localizedFormat'

dayjs.extend(relativeTime)
dayjs.extend(localizedFormat)

import { watch } from 'vue'
import { defineNuxtPlugin, useI18n } from '#imports'

export default defineNuxtPlugin(() => {
  const { locale } = useI18n()

  watch(locale, (newLocale: string) => {
    dayjs.locale(newLocale === 'en' ? 'en' : newLocale)
  }, { immediate: true })

  return {
    provide: { dayjs }
  }
})
