declare module 'nitropack' {
  interface NitroRuntimeConfig {
    adminCredentials?: string
    adminSessionSecret?: string
    andinoAccessToken?: string
    andinoBaseUrl?: string
    andinoPrototypePin?: string
    andinoPrototypeUserId?: string
    andinoSchoolId?: string
    p2pSecret?: string
    verifonePosAutoconnect?: string
    verifonePosBaudRate?: string
    verifonePosDriver?: string
    verifonePosEnabled?: string
    verifonePosLoadKeysOnConnect?: string
    verifonePosMode?: string
    verifonePosPort?: string
    verifonePosTimeoutMs?: string
    verifonePosAmountMultiplier?: string
    public?: {
      p2pEnabled?: boolean
      p2pPort?: number
      productServiceMode?: string
    }
  }
}

export {}
