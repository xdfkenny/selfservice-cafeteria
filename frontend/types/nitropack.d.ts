declare module 'nitropack/runtime/plugin' {
  import type { NitroAppPlugin } from 'nitropack'
  export function defineNitroPlugin(def: (nitro: any) => void): NitroAppPlugin
}

declare module 'nitropack' {
  export interface NitroAppPlugin {
    (nitro: any): void
  }
}
