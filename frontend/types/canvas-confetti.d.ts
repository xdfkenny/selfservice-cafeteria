declare module 'canvas-confetti' {
  interface ConfettiOptions {
    particleCount?: number
    angle?: number
    spread?: number
    startVelocity?: number
    decay?: number
    gravity?: number
    drift?: number
    ticks?: number
    origin?: { x?: number; y?: number }
    colors?: string[]
    scalar?: number
    zIndex?: number
    shapes?: ('square' | 'circle')[]
    disableForReducedMotion?: boolean
    useWorker?: boolean
  }

  interface Confetti {
    (options?: ConfettiOptions): Promise<void>
    reset(): void
    create(canvas: HTMLCanvasElement, options?: ConfettiOptions): Confetti
  }

  const confetti: Confetti
  export default confetti
}
