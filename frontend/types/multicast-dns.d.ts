declare module 'multicast-dns' {
  import type { EventEmitter } from 'node:events'

  interface MDnsQuestion {
    name: string
    type: string
  }

  interface MDnsAnswer {
    name: string
    type: string
    data: unknown
    ttl?: number
  }

  interface MDnsQuery {
    questions?: MDnsQuestion[]
  }

  interface MDnsResponse {
    answers?: MDnsAnswer[]
  }

  interface MDnsOptions {
    multicast?: boolean
    interface?: string
    port?: number
    ip?: string
    ttl?: number
    loopback?: boolean
    reuseAddr?: boolean
  }

  interface MDnsInstance extends EventEmitter {
    query(query: MDnsQuery): void
    respond(response: { answers: MDnsAnswer[] }): void
    destroy(): void
  }

  function multicastdns(options?: MDnsOptions): MDnsInstance
  export default multicastdns
}
