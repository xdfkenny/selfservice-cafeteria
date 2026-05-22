import type { Ref } from 'vue'
import { isRef } from 'vue'

interface GestureRegistration {
  el: HTMLElement
  manager: any
}

const registrations: GestureRegistration[] = []

function findRegistration(el: HTMLElement): GestureRegistration | undefined {
  return registrations.find((r: GestureRegistration) => r.el === el)
}

async function getHammer(el: HTMLElement): Promise<any> {
  const existing = findRegistration(el)
  if (existing) return existing.manager

  const HammerModule = await import('hammerjs')
  const manager = new HammerModule.default(el)
  registrations.push({ el, manager })
  return manager
}

function resolveElement(el: HTMLElement | Ref<HTMLElement | null>): HTMLElement | null {
  return isRef(el) ? el.value : el
}

export function useTouchGestures() {
  async function swipeLeft(el: HTMLElement | Ref<HTMLElement | null>, callback: () => void) {
    const target = resolveElement(el)
    if (!target) return
    const manager = await getHammer(target)
    manager.get('swipe').set({ direction: 6 })
    manager.on('swipeleft', callback)
  }

  async function swipeRight(el: HTMLElement | Ref<HTMLElement | null>, callback: () => void) {
    const target = resolveElement(el)
    if (!target) return
    const manager = await getHammer(target)
    manager.get('swipe').set({ direction: 6 })
    manager.on('swiperight', callback)
  }

  async function longPress(el: HTMLElement | Ref<HTMLElement | null>, callback: () => void) {
    const target = resolveElement(el)
    if (!target) return
    const manager = await getHammer(target)
    manager.get('press').set({ time: 500 })
    manager.on('press', callback)
  }

  async function doubleTap(el: HTMLElement | Ref<HTMLElement | null>, callback: () => void) {
    const target = resolveElement(el)
    if (!target) return
    const manager = await getHammer(target)
    manager.get('tap').set({ taps: 2, interval: 300 })
    manager.on('doubletap', callback)
  }

  function unregister(el: HTMLElement) {
    const idx = registrations.findIndex((r: GestureRegistration) => r.el === el)
    if (idx !== -1) {
      registrations[idx].manager.destroy()
      registrations.splice(idx, 1)
    }
  }

  function unregisterAll() {
    registrations.forEach((r: GestureRegistration) => r.manager.destroy())
    registrations.length = 0
  }

  return {
    swipeLeft,
    swipeRight,
    longPress,
    doubleTap,
    unregister,
    unregisterAll,
  }
}
