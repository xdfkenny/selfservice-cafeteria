import { gsap } from 'gsap'

const prefersReducedMotion = typeof window !== 'undefined'
  ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
  : false

export function useHapticFeedback() {
  function hapticPress(element: HTMLElement) {
    if (prefersReducedMotion) {
      element.classList.add('haptic-press')
      setTimeout(() => element.classList.remove('haptic-press'), 150)
      return
    }
    gsap.to(element, {
      scale: 0.92,
      duration: 0.08,
      yoyo: true,
      repeat: 1,
      ease: 'power1.out'
    })
  }

  function hapticSuccess(element: HTMLElement) {
    element.classList.add('haptic-success')
    setTimeout(() => element.classList.remove('haptic-success'), 400)
  }

  function hapticError(element: HTMLElement) {
    element.classList.add('haptic-error')
    if (!prefersReducedMotion) {
      gsap.to(element, {
        x: [-8, 8, -6, 6, 0],
        duration: 0.35,
        ease: 'power2.out'
      })
    }
    setTimeout(() => element.classList.remove('haptic-error'), 500)
  }

  function hapticAddToCart(element: HTMLElement) {
    if (prefersReducedMotion) {
      element.classList.add('haptic-bounce')
      setTimeout(() => element.classList.remove('haptic-bounce'), 300)
      return
    }
    gsap.to(element, {
      scale: 1.15,
      duration: 0.12,
      yoyo: true,
      repeat: 1,
      ease: 'power1.out'
    })
  }

  return {
    hapticPress,
    hapticSuccess,
    hapticError,
    hapticAddToCart
  }
}
