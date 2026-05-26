import dayjs from 'dayjs'
import 'dayjs/locale/es'
import 'dayjs/locale/zh'
import 'dayjs/locale/fr'
import relativeTime from 'dayjs/plugin/relativeTime'
import localizedFormat from 'dayjs/plugin/localizedFormat'

import { watch } from 'vue'
import { defineNuxtPlugin } from '#imports'

dayjs.extend(relativeTime)
dayjs.extend(localizedFormat)

type LocaleRef = { value: string }

const isLocaleRef = (locale: string | LocaleRef): locale is LocaleRef => {
  return typeof locale === 'object' && locale !== null && 'value' in locale
}

export default defineNuxtPlugin((nuxtApp: any) => {
  const locale = nuxtApp.$i18n.locale as string | LocaleRef

  const setDayjsLocale = (newLocale: string) => {
    dayjs.locale(newLocale === 'en' ? 'en' : newLocale)
  }

  if (isLocaleRef(locale)) {
    watch(() => locale.value, setDayjsLocale, { immediate: true })
  } else {
    setDayjsLocale(locale)
  }

  return {
    provide: { dayjs }
  }
})
