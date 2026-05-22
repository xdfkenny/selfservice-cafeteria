export function usePageTransition() {
  async function enter(el: HTMLElement | Element) {
    const gsap = await import('gsap')
    gsap.default.fromTo(
      el,
      { opacity: 0, y: 20, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'power2.out' }
    )
  }

  async function leave(el: HTMLElement | Element) {
    const gsap = await import('gsap')
    gsap.default.fromTo(
      el,
      { opacity: 1, y: 0, scale: 1 },
      { opacity: 0, y: -20, scale: 1, duration: 0.3, ease: 'power2.in' }
    )
  }

  return {
    enter,
    leave,
  }
}
