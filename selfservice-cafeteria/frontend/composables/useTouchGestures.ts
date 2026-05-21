import { onMounted, onUnmounted } from 'vue'
import Hammer from 'hammerjs'

type HammerCallback = (ev: HammerInput) => void

function useGesture(
  el: HTMLElement | Ref<HTMLElement | null>,
  gesture: string,
  callback: HammerCallback
) {
  let hammer: HammerManager | null = null

  onMounted(() => {
    const element = unref(el)
    if (!element) return

    hammer = new Hammer(element)
    hammer.get('pinch').set({ enable: true })
    hammer.get('press').set({ time: 500 })

    hammer.on(gesture, callback)
  })

  onUnmounted(() => {
    if (hammer) {
      hammer.off(gesture, callback)
      hammer.destroy()
    }
  })
}

export function useSwipeLeft(el: HTMLElement | Ref<HTMLElement | null>, callback: HammerCallback) {
  useGesture(el, 'swipeleft', callback)
}

export function useSwipeRight(el: HTMLElement | Ref<HTMLElement | null>, callback: HammerCallback) {
  useGesture(el, 'swiperight', callback)
}

export function useLongPress(el: HTMLElement | Ref<HTMLElement | null>, callback: HammerCallback) {
  useGesture(el, 'press', callback)
}

export function useDoubleTap(el: HTMLElement | Ref<HTMLElement | null>, callback: HammerCallback) {
  useGesture(el, 'doubletap', callback)
}

export function usePinch(el: HTMLElement | Ref<HTMLElement | null>, callback: HammerCallback) {
  useGesture(el, 'pinch', callback)
}
