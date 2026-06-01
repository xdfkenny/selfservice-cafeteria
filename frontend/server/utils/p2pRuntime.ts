// AGENT 4 — p2pRuntime.ts
import type { P2PMessage } from './p2pTypes'

export interface P2PRuntimeSocketManager {
  broadcast(message: P2PMessage): void
}

export interface P2PCacheReadyHandler {
  (nodeId: string, requestId: string, versionHash: string): void
  registerWaiter?: (requestId: string, timeoutMs: number) => Promise<{ nodeId: string; versionHash: string } | null>
}

interface P2PRuntimeGlobals {
  __p2pSocketManager?: P2PRuntimeSocketManager
  __p2pCacheReadyHandler?: P2PCacheReadyHandler
}

function p2pGlobals(): typeof globalThis & P2PRuntimeGlobals {
  return globalThis as typeof globalThis & P2PRuntimeGlobals
}

export function getP2PSocketManager(): P2PRuntimeSocketManager | undefined {
  return p2pGlobals().__p2pSocketManager
}

export function setP2PSocketManager(manager: P2PRuntimeSocketManager): void {
  p2pGlobals().__p2pSocketManager = manager
}

export function getP2PCacheReadyHandler(): P2PCacheReadyHandler | undefined {
  return p2pGlobals().__p2pCacheReadyHandler
}

export function setP2PCacheReadyHandler(handler: P2PCacheReadyHandler): void {
  p2pGlobals().__p2pCacheReadyHandler = handler
}
