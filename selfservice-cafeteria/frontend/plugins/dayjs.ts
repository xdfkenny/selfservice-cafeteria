import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import localizedFormat from 'dayjs/plugin/localizedFormat'

import 'dayjs/locale/es'
import 'dayjs/locale/zh'
import 'dayjs/locale/fr'

export default defineNuxtPlugin(() => {
  dayjs.extend(relativeTime)
  dayjs.extend(localizedFormat)

  return {
    provide: {
      dayjs
    }
  }
})
