import { useAnimations } from './useAnimations'

export function usePageTransition() {
  const { animatePageEnter, animatePageLeave } = useAnimations()

  const onEnter = (el: Element, done: () => void) => {
    animatePageEnter(el as HTMLElement, done)
  }

  const onLeave = (el: Element, done: () => void) => {
    animatePageLeave(el as HTMLElement, done)
  }

  const transitionProps = {
    mode: 'out-in' as const,
    onEnter,
    onLeave
  }

  return {
    onEnter,
    onLeave,
    transitionProps
  }
}
