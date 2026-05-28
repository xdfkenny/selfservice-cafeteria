import { defineNitroPlugin } from 'nitropack/runtime/plugin'

export default defineNitroPlugin(() => {
  // Lazy-import to trigger persistent worker startup at server boot
  import('../utils/facePython').then(({ warmupFaceWorker }) => {
    warmupFaceWorker()
  }).catch(() => {
    // facePython is not available (e.g., no Python env)
  })
})
