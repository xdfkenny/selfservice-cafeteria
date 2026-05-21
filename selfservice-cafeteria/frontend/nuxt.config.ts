export default defineNuxtConfig({
  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@nuxtjs/i18n',
    '@nuxtjs/tailwindcss',
    '@nuxtjs/color-mode',
    '@vueuse/nuxt',
    '@nuxt/image'
  ],

  i18n: {
    locales: [
      { code: 'en', language: 'en-US', file: 'en.json', flag: 'us', name: 'English' },
      { code: 'es', language: 'es-VE', file: 'es.json', flag: 've', name: 'Espanol' },
      { code: 'zh', language: 'zh-CN', file: 'zh.json', flag: 'cn', name: 'Chinese' },
      { code: 'fr', language: 'fr-FR', file: 'fr.json', flag: 'fr', name: 'Francais' }
    ],
    defaultLocale: 'en',
    lazy: true,
    langDir: 'locales/',
    strategy: 'no_prefix',
    detectBrowserLanguage: false
  },

  colorMode: {
    preference: 'light',
    fallback: 'light',
    classSuffix: '',
    storageKey: 'cic-kiosk-theme'
  },

  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
    configPath: 'tailwind.config.js',
    exposeConfig: false
  },

  css: [
    '~/assets/css/tailwind.css',
    'element-plus/dist/index.css',
    'element-plus/theme-chalk/dark/css-vars.css',
    'flag-icons/css/flag-icons.min.css',
    'animate.css',
    '~/assets/styles/element-kiosk.css',
    '~/assets/styles/kiosk-global.css',
    '~/assets/css/main.css'
  ],

  image: {
    quality: 85,
    format: ['webp', 'jpg'],
    screens: {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      xxl: 1536
    }
  },

  app: {
    head: {
      title: 'Cafetines Escolares Meriandes',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no' },
        { name: 'theme-color', content: '#1a365d' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }
      ]
    }
  },

  runtimeConfig: {
    public: {
      apiMode: 'local'
    }
  },

  security: {
    headers: {
      contentSecurityPolicy: {
        'default-src': ["'self'"],
        'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:', 'blob:'],
        'font-src': ["'self'"],
        'connect-src': ["'self'"],
        'media-src': ["'self'", 'blob:'],
        'frame-ancestors': ["'none'"]
      },
      crossOriginEmbedderPolicy: 'require-corp',
      xFrameOptions: 'DENY',
      xContentTypeOptions: 'nosniff',
      referrerPolicy: 'strict-origin-when-cross-origin'
    }
  },

  compatibilityDate: '2026-05-20'
})
