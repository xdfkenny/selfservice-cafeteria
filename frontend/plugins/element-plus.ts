import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'

import { defineNuxtPlugin } from '#imports'

export default defineNuxtPlugin((nuxtApp: any) => {
  nuxtApp.vueApp.use(ElementPlus, { size: 'large' })
})
