// AGENT 3 — announcements.get.ts
import { createP2PAuthEventHandler } from '../../utils/p2pAuth'
import { useP2PSemaphore } from '../../utils/p2pThrottle'
import { getCached } from '../../utils/p2pCache'

export default createP2PAuthEventHandler(
  defineEventHandler(async (event) => {
    const semaphore = useP2PSemaphore()
    await semaphore.acquire()
    try {
      const entry = await getCached<unknown>('announcements')
      if (!entry) {
        setResponseStatus(event, 204)
        return null
      }
      setHeader(event, 'X-P2P-Version-Hash', entry.versionHash)
      setHeader(event, 'X-P2P-Fetched-At', String(entry.fetchedAt))
      return entry
    } finally {
      semaphore.release()
    }
  })
)
