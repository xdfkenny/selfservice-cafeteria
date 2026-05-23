import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from 'shared/constants/index'
import type { SupportedLanguageCode } from 'shared/constants/index'
import { useUiStore } from '~/stores/ui.store'
import { defineNuxtRouteMiddleware, useCookie, useNuxtApp } from '#imports'

const supportedLanguageCodes = new Set<string>(SUPPORTED_LANGUAGES.map(lang => lang.code))

function getSupportedLanguage(code: unknown): SupportedLanguageCode {
  return typeof code === 'string' && supportedLanguageCodes.has(code)
    ? code as SupportedLanguageCode
    : DEFAULT_LANGUAGE
}

export default defineNuxtRouteMiddleware(async (to: any) => {
  const uiStore = useUiStore()
  const { $i18n } = useNuxtApp()
  const i18n = $i18n as {
    locale: { value: string }
    setLocale?: (locale: string) => Promise<void> | void
  }
  const languageCookie = useCookie<string>('kiosk-lang')

  const queryLang = to.query.lang as string | undefined
  const cookieLang = languageCookie.value
  const lang = getSupportedLanguage(queryLang || cookieLang || DEFAULT_LANGUAGE)

  if (lang !== i18n.locale.value) {
    if (i18n.setLocale) {
      await i18n.setLocale(lang)
    } else {
      i18n.locale.value = lang
    }
  }

  if (queryLang) {
    languageCookie.value = lang
  }

  uiStore.setLanguage(lang)
})
