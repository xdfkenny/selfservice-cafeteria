import { gsap } from 'gsap'
import { ref } from 'vue'

const prefersReducedMotion = ref(false)

if (typeof window !== 'undefined') {
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  prefersReducedMotion.value = mediaQuery.matches
  mediaQuery.addEventListener('change', (e) => {
    prefersReducedMotion.value = e.matches
  })
}

export function useAnimations() {
  function animatePageEnter(el: HTMLElement, done?: () => void) {
    if (prefersReducedMotion.value) {
      el.style.opacity = '1'
      done?.()
      return
    }
    gsap.fromTo(el,
      { opacity: 0, y: 40 },
      { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', onComplete: done }
    )
  }

  function animatePageLeave(el: HTMLElement, done?: () => void) {
    if (prefersReducedMotion.value) {
      el.style.opacity = '0'
      done?.()
      return
    }
    gsap.to(el, {
      opacity: 0,
      y: -40,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: done
    })
  }

  function animateCartFly(fromEl: HTMLElement, toEl: HTMLElement) {
    if (prefersReducedMotion.value) return

    const fromRect = fromEl.getBoundingClientRect()
    const toRect = toEl.getBoundingClientRect()

    const clone = fromEl.cloneNode(true) as HTMLElement
    clone.style.position = 'fixed'
    clone.style.left = `${fromRect.left}px`
    clone.style.top = `${fromRect.top}px`
    clone.style.width = `${fromRect.width}px`
    clone.style.height = `${fromRect.height}px`
    clone.style.zIndex = '9999'
    clone.style.pointerEvents = 'none'
    clone.style.borderRadius = '8px'
    document.body.appendChild(clone)

    gsap.to(clone, {
      left: toRect.left + toRect.width / 2 - fromRect.width / 4,
      top: toRect.top + toRect.height / 2 - fromRect.height / 4,
      width: fromRect.width * 0.2,
      height: fromRect.height * 0.2,
      opacity: 0,
      duration: 0.6,
      ease: 'power2.inOut',
      onComplete: () => clone.remove()
    })
  }

  function animatePinPress(buttonEl: HTMLElement) {
    if (prefersReducedMotion.value) return
    gsap.fromTo(buttonEl,
      { scale: 0.9 },
      { scale: 1, duration: 0.3, ease: 'elastic.out(1, 0.5)' }
    )
  }

  function animateFaceScanPulse(overlayEl: HTMLElement) {
    if (prefersReducedMotion.value) return
    gsap.to(overlayEl, {
      scale: 1.15,
      opacity: 0.3,
      duration: 1.2,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true
    })
  }

  function animateScanLine(lineEl: HTMLElement) {
    if (prefersReducedMotion.value) return
    const parent = lineEl.parentElement
    if (!parent) return
    const height = parent.clientHeight
    gsap.fromTo(lineEl,
      { top: 0 },
      { top: height, duration: 2, ease: 'power1.inOut', repeat: -1, yoyo: true }
    )
  }

  function animateShake(element: HTMLElement) {
    if (prefersReducedMotion.value) {
      element.style.borderColor = '#f56c6c'
      setTimeout(() => { element.style.borderColor = '' }, 500)
      return
    }
    gsap.to(element, {
      x: [-10, 10, -10, 10, 0],
      duration: 0.4,
      ease: 'power2.out'
    })
  }

  function animateSuccess(element: HTMLElement) {
    if (prefersReducedMotion.value) {
      element.style.backgroundColor = '#67c23a'
      setTimeout(() => { element.style.backgroundColor = '' }, 500)
      return
    }
    gsap.fromTo(element,
      { scale: 0.8, backgroundColor: '#67c23a' },
      { scale: 1, backgroundColor: 'transparent', duration: 0.5, ease: 'elastic.out(1, 0.5)' }
    )
  }

  return {
    animatePageEnter,
    animatePageLeave,
    animateCartFly,
    animatePinPress,
    animateFaceScanPulse,
    animateScanLine,
    animateShake,
    animateSuccess
  }
}
