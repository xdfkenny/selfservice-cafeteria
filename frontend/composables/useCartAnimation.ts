export function useCartAnimation() {
  async function flyToCart(fromElement: HTMLElement | null) {
    if (!fromElement) return

    const gsap = await import('gsap')
    const { default: GSAP } = gsap

    const cartIcon = document.querySelector('[data-cart-icon]')
    if (!cartIcon) return

    const fromRect = fromElement.getBoundingClientRect()
    const toRect = cartIcon.getBoundingClientRect()

    const flyer = fromElement.cloneNode(true) as HTMLElement
    flyer.style.position = 'fixed'
    flyer.style.left = `${fromRect.left}px`
    flyer.style.top = `${fromRect.top}px`
    flyer.style.width = `${fromRect.width}px`
    flyer.style.height = `${fromRect.height}px`
    flyer.style.zIndex = '9999'
    flyer.style.pointerEvents = 'none'
    flyer.style.margin = '0'
    document.body.appendChild(flyer)

    const deltaX = toRect.left - fromRect.left + toRect.width / 2 - fromRect.width / 2
    const deltaY = toRect.top - fromRect.top + toRect.height / 2 - fromRect.height / 2

    GSAP.to(flyer, {
      x: deltaX,
      y: deltaY,
      scale: 0.3,
      opacity: 0.5,
      duration: 0.6,
      ease: 'power2.in',
      onComplete: () => {
        flyer.remove()
      },
    })
  }

  async function bounceCart() {
    const gsap = await import('gsap')
    const { default: GSAP } = gsap

    const cartIcon = document.querySelector('[data-cart-icon]')
    if (!cartIcon) return

    GSAP.fromTo(
      cartIcon,
      { scale: 1 },
      {
        scale: 1.3,
        duration: 0.15,
        ease: 'power2.out',
        yoyo: true,
        repeat: 1,
      }
    )
  }

  return {
    flyToCart,
    bounceCart,
  }
}
