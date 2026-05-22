export const SUPPORTED_LANGUAGES = [
  { code: 'en', flag: 'us', nativeName: 'English', label: 'English' },
  { code: 'es', flag: 've', nativeName: 'Español', label: 'Spanish' },
  { code: 'zh', flag: 'cn', nativeName: '中文', label: 'Chinese' },
  { code: 'fr', flag: 'fr', nativeName: 'Français', label: 'French' },
] as const

export type SupportedLanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code']
export const DEFAULT_LANGUAGE = 'en' as const
