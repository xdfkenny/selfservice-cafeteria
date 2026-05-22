declare module 'hammerjs' {
  interface HammerOptions {
    domEvents?: boolean
    enable?: boolean
    cssProps?: Record<string, string>
    recognizers?: Record<string, any>
    inputClass?: any
    inputTarget?: EventTarget
  }

  interface SwipeEvent {
    direction: number
    distance: number
    velocity: number
    deltaX: number
    deltaY: number
    target: EventTarget
    srcEvent: TouchEvent | MouseEvent
    pointerType: string
    center: { x: number; y: number }
    timeStamp: number
  }

  interface HammerManager {
    get(recognizer: string): any
    on(events: string, handler: (event: any) => void): void
    off(events: string, handler?: (event: any) => void): void
    destroy(): void
    set(options: HammerOptions): void
  }

  const Hammer: {
    new(element: HTMLElement, options?: HammerOptions): HammerManager
    DIRECTION_HORIZONTAL: number
    DIRECTION_VERTICAL: number
    DIRECTION_ALL: number
    DIRECTION_NONE: number
    VERSION: string
    default: new(element: HTMLElement, options?: HammerOptions) => HammerManager
  }

  export default Hammer
  export { HammerManager, HammerOptions, SwipeEvent }
}
