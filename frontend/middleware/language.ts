import { DEFAULT_LANGUAGE } from 'shared/constants/index'
import { useUiStore } from '~/stores/ui.store'
import { defineNuxtRouteMiddleware, useI18n, useCookie } from '#imports'

export default defineNuxtRouteMiddleware((to: any) => {
  const uiStore = useUiStore()
  const { locale } = useI18n()

  const queryLang = to.query.lang as string | undefined
  const cookieLang = useCookie('kiosk-lang').value

  const lang = queryLang || cookieLang || DEFAULT_LANGUAGE

  if (lang !== locale.value) {
    locale.value = lang
  }

  uiStore.setLanguage(lang)
})
