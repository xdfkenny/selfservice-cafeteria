import { fileURLToPath } from 'url'
import { defineNuxtConfig } from 'nuxt/config'

const analyzeBundle = ['1', 'true', 'yes', 'on'].includes(String(process.env.NUXT_ANALYZE_BUNDLE || '').toLowerCase())

export default defineNuxtConfig({
  devtools: { enabled: process.env.NUXT_DEVTOOLS === 'true' },
  telemetry: false,
  analyze: analyzeBundle
    ? {
        enabled: true,
        filename: 'bundle-analysis.html',
        template: 'treemap',
        gzipSize: true,
        brotliSize: true,
      }
    : false,
  devServer: {
    installDependencies: false,
  },

  runtimeConfig: {
    andinoBaseUrl: process.env.ANDINO_BASE_URL || 'https://andinoapp.com',
    andinoAccessToken: process.env.ANDINO_ACCESS_TOKEN || '',
    andinoSchoolId: process.env.ANDINO_SCHOOL_ID || '',
    andinoPrototypeUserId: process.env.ANDINO_PROTOTYPE_USER_ID || '',
    andinoPrototypePin: process.env.ANDINO_PROTOTYPE_PIN || '',
    adminCredentials: process.env.NUXT_ADMIN_CREDENTIALS || '',
    adminSessionSecret: process.env.NUXT_ADMIN_SESSION_SECRET || '',
    p2pSecret: process.env.P2P_SHARED_SECRET || process.env.NUXT_P2P_SECRET || '',
    verifonePosEnabled: process.env.VERIFONE_POS_ENABLED || '',
    verifonePosDriver: process.env.VERIFONE_POS_DRIVER || 'disabled',
    verifonePosMode: process.env.VERIFONE_POS_MODE || 'integrado',
    verifonePosPort: process.env.VERIFONE_POS_PORT || '',
    verifonePosBaudRate: process.env.VERIFONE_POS_BAUD_RATE || '',
    verifonePosAutoconnect: process.env.VERIFONE_POS_AUTOCONNECT || '',
    verifonePosTimeoutMs: process.env.VERIFONE_POS_TIMEOUT_MS || '45000',
    verifonePosAmountMultiplier: process.env.VERIFONE_POS_AMOUNT_MULTIPLIER || '100',
    verifonePosLoadKeysOnConnect: process.env.VERIFONE_POS_LOAD_KEYS_ON_CONNECT || '',
    verifonePosMockApprove: process.env.VERIFONE_POS_MOCK_APPROVE || 'true',
    verifonePosMockApprovalCode: process.env.VERIFONE_POS_MOCK_APPROVAL_CODE || 'MOCK00',
    public: {
      productServiceMode: process.env.NUXT_PUBLIC_PRODUCT_SERVICE_MODE || 'local',
      p2pPort: Number(process.env.P2P_PORT) || 3001,
      p2pEnabled: process.env.P2P_ENABLED
        ? process.env.P2P_ENABLED !== 'false'
        : process.env.NODE_ENV !== 'production',
    },
  },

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
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#146e68' },
      ],
      script: [
        {
          key: 'kiosk-viewport-init',
          children: `(function(){var root=document.documentElement;var apply=function(){var width=window.innerWidth||0;var height=window.innerHeight||0;var shortSide=Math.min(width,height);var portrait=height>=width;var touch=window.matchMedia('(pointer: coarse)').matches||(navigator.maxTouchPoints||0)>0;var compact=width<=420;var mode='desktop';if(width<=760||shortSide<=480){mode='phone';}else if(portrait&&width<=1180){mode='tablet-portrait';}else if(width<=1180||shortSide<=900){mode='tablet-landscape';}var tokens=['viewport-'+mode,portrait?'orientation-portrait':'orientation-landscape',touch?'input-touch':'input-precision',compact?'viewport-compact':'',(mode==='phone'||mode==='tablet-portrait')?'layout-stack':'layout-wide'].filter(Boolean);root.className=root.className.split(/\\s+/).filter(Boolean).filter(function(token){return !/^(viewport-|orientation-|input-|layout-)/.test(token);}).concat(tokens).join(' ');};apply();window.addEventListener('resize',apply,{passive:true});window.addEventListener('orientationchange',apply);})();`,
        },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&family=Noto+Sans+SC:wght@400;500;700;800&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,200..700,0..1,-25..200&display=swap',
        },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
    },
    pageTransition: {
      name: 'page',
      mode: 'out-in' as const,
    },
  },

  nitro: {
    preset: 'node-server',
  },

  ignore: [
    '**/.venv/**',
    '**/.output/**',
    '**/dist/**',
    'components/atoms/AllergenAlert.vue',
    'components/atoms/LottieWrapper.vue',
    'components/atoms/PriceTag.vue',
    'components/atoms/SkeletonCard.vue',
    'components/layout/KioskFooter.vue',
    'components/layout/KioskMain.vue',
    'components/molecules/LanguageOption.vue',
    'components/molecules/OrderStatusBadge.vue',
    'components/molecules/PinDigit.vue',
    'components/organisms/CartPanel.vue',
    'components/organisms/CategoryNav.vue',
    'components/organisms/OrderSummary.vue',
    'components/organisms/ProductGrid.vue',
    'components/organisms/ReceiptView.vue',
  ],

  watchers: {
    chokidar: {
      ignoreInitial: true,
    },
  },

  experimental: {
    appManifest: false,
  },

  compatibilityDate: '2026-05-20' as any,
} as any)
