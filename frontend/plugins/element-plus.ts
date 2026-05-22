import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import { defineNuxtPlugin } from '#imports'

export default defineNuxtPlugin((nuxtApp: any) => {
  nuxtApp.vueApp.use(ElementPlus, { size: 'large' })
  for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    nuxtApp.vueApp.component(key, component)
  }
})
