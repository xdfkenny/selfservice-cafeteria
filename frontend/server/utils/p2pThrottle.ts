// AGENT 2 — p2pThrottle.ts
import { SEMAPHORE_MAX } from 'shared/constants/p2p'

export class P2PSemaphore {
  private max: number
  private current: number = 0
  private queue: Array<() => void> = []

  constructor(max: number = SEMAPHORE_MAX) {
    this.max = max
  }

  async acquire(): Promise<void> {
    if (this.current < this.max) {
      this.current++
      return
    }
    return new Promise(resolve => {
      this.queue.push(resolve)
    })
  }

  release(): void {
    if (this.queue.length > 0) {
      const next = this.queue.shift()!
      next()
    } else {
      this.current = Math.max(0, this.current - 1)
    }
  }

  get activeCount(): number {
    return this.current
  }

  get waitingCount(): number {
    return this.queue.length
  }
}

let instance: P2PSemaphore | null = null

export function useP2PSemaphore(): P2PSemaphore {
  if (!instance) {
    instance = new P2PSemaphore()
  }
  return instance
}
