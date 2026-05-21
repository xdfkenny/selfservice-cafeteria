<template>
  <div
    class="idle-screen w-full h-screen bg-gradient-to-br from-primary via-primary/90 to-secondary flex flex-col items-center justify-center relative overflow-hidden"
    @click="startOrdering"
  >
    <div class="idle-content text-center z-10 px-8">
      <div class="w-32 h-32 mx-auto mb-6 bg-white/10 rounded-full flex items-center justify-center text-6xl">🏫</div>

      <h1 class="text-5xl font-bold text-white mb-2">Cafetines Meriandes</h1>
      <p class="text-2xl text-white/80 mb-8">{{ $t('selfServiceKiosk') }}</p>

      <div v-if="productStore.dailySpecials.length > 0" class="daily-specials mb-8 max-w-lg">
        <p class="text-white/60 text-sm mb-4">{{ $t('dailySpecials') }}</p>
        <swiper
          :modules="modules"
          :slides-per-view="1"
          :space-between="20"
          :autoplay="{ delay: 3000 }"
          :pagination="{ clickable: true }"
          class="rounded-2xl"
        >
          <swiper-slide
            v-for="special in productStore.dailySpecials.slice(0, 5)"
            :key="special.id"
          >
            <div class="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
              <img
                :src="special.image"
                :alt="special.name"
                class="w-full h-40 object-cover rounded-xl mb-4"
              />
              <p class="text-white text-xl font-bold">{{ special.name }}</p>
              <p class="text-white/80">{{ formatPrice(special.price) }}</p>
            </div>
          </swiper-slide>
        </swiper>
      </div>

      <Vue3Marquee
        v-if="announcements.length > 0"
        class="mb-8 text-white/80"
        :duration="30"
      >
        <span v-for="(announcement, i) in announcements" :key="i" class="mx-8">
          📢 {{ announcement }}
        </span>
      </Vue3Marquee>

      <div class="clock text-6xl font-bold text-white mb-8 font-mono">
        {{ currentTime }}
      </div>

      <el-button
        type="warning"
        size="large"
        class="text-2xl px-12 py-6 h-auto font-bold"
        @click.stop="startOrdering"
      >
        {{ $t('startOrdering') }}
      </el-button>
    </div>

    <div class="language-selector absolute bottom-8 right-8 flex gap-3 z-10">
      <button
        v-for="lang in languages"
        :key="lang.code"
        class="w-12 h-12 rounded-full overflow-hidden border-2 transition-all"
        :class="locale === lang.code ? 'border-white scale-110' : 'border-white/30 opacity-70 hover:opacity-100'"
        @click.stop="changeLanguage(lang.code)"
        :aria-label="lang.name"
      >
        <img
          :src="lang.flag"
          :alt="lang.name"
          class="w-full h-full object-cover"
          onerror="this.parentElement.textContent=lang.code.toUpperCase(); this.style.display='none'"
        />
      </button>
    </div>

    <div class="absolute inset-0 bg-[url('/images/pattern.svg')] opacity-5" />
  </div>
</template>

<script setup lang="ts">
import { Swiper, SwiperSlide } from 'swiper/vue'
import { Autoplay, Pagination } from 'swiper/modules'
import { Vue3Marquee } from 'vue3-marquee'
import 'swiper/css'
import 'swiper/css/pagination'

const productStore = useProductStore()
const kioskStore = useKioskStore()
const { locale, setLocale } = useI18n()
const { formatPrice } = useCurrency()

const currentTime = ref('')
const announcements = ref([
  'Try our new vegan burger!',
  'Fresh fruit smoothies available today',
  'Lunch special: Chicken rice bowl',
  'Remember to bring your reusable container'
])

const languages = [
  { code: 'en', name: 'English', flag: 'https://flagcdn.com/w80/gb.png' },
  { code: 'es', name: 'Español', flag: 'https://flagcdn.com/w80/es.png' },
  { code: 'zh', name: '中文', flag: 'https://flagcdn.com/w80/cn.png' },
  { code: 'fr', name: 'Français', flag: 'https://flagcdn.com/w80/fr.png' }
]

const modules = [Autoplay, Pagination]

let timeInterval: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  updateTime()
  timeInterval = setInterval(updateTime, 1000)
  if (productStore.products.length === 0) {
    productStore.loadProducts()
  }
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})

function updateTime() {
  currentTime.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function startOrdering() {
  kioskStore.resetIdleTimer()
  navigateTo('/face-scan')
}

async function changeLanguage(code: string) {
  await setLocale(code)
}
</script>

<style scoped>
.idle-screen {
  cursor: pointer;
}

.clock {
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
}
</style>
