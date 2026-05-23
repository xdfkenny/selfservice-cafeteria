import { fileURLToPath } from 'url'
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@nuxtjs/i18n',
    '@nuxtjs/tailwindcss',
    '@nuxtjs/color-mode',
    '@nuxt/image',
    '@vueuse/nuxt',
  ],

  alias: {
    'shared': fileURLToPath(new URL('../shared', import.meta.url))
  },

  components: [
    { path: '~/components', pathPrefix: false },
  ],

  css: [
    'element-plus/dist/index.css',
    'element-plus/theme-chalk/dark/css-vars.css',
    'flag-icons/css/flag-icons.min.css',
    'animate.css',
    '~/assets/styles/element-kiosk.css',
    '~/assets/styles/kiosk-global.css',
    '~/assets/styles/accessibility.css',
    '~/assets/styles/animations.css',
  ],

  i18n: {
    locales: [
      { code: 'en', language: 'en-US', file: 'en.json' },
      { code: 'es', language: 'es-VE', file: 'es.json' },
      { code: 'zh', language: 'zh-CN', file: 'zh.json' },
      { code: 'fr', language: 'fr-FR', file: 'fr.json' },
    ],
    defaultLocale: 'en',
    lazy: false,
    restructureDir: false,
    langDir: 'locales/',
    strategy: 'no_prefix',
    detectBrowserLanguage: false,
    bundle: {
      optimizeTranslationDirective: false,
    },
  },

  colorMode: {
    preference: 'light',
    fallback: 'light',
    classSuffix: '',
    storageKey: 'cic-kiosk-theme',
  },

  image: {
    quality: 85,
    format: ['webp', 'jpg'],
    screens: {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      xxl: 1536,
    },
  },

  app: {
    head: {
      title: 'Cafetines Escolares Meriandes',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no' },
        { name: 'theme-color', content: '#1a365d' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
    },
    pageTransition: {
      name: 'page',
      mode: 'out-in' as 'out-in',
    },
  },

  nitro: {
    preset: 'node-server',
  },

  experimental: {
    appManifest: false,
  },

  compatibilityDate: '2026-05-20' as any,
} as any)
