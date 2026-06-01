// AGENT 3 - p2pSocket.ts
import { createServer } from 'node:http'
import { Server as SioServer } from 'socket.io'
import { io as SioClient } from 'socket.io-client'
import { HEARTBEAT_INTERVAL_MS } from 'shared/constants/p2p'
import { generateP2PToken, verifyP2PToken } from './p2pAuth'
import { getCached, removeCached } from './p2pCache'
import { getP2PCacheReadyHandler } from './p2pRuntime'
import type { PeerState } from './p2pPeerState'
import type { PeerInfo, P2PMessage, P2PServiceConfig } from './p2pTypes'

export interface P2PSocketManager {
  broadcast(message: P2PMessage): void
  connectToPeer(peer: PeerInfo): void
  disconnectFromPeer(nodeId: string): void
  stop(): Promise<void>
}

export function startP2PSocket(
  config: P2PServiceConfig,
  peerState: PeerState
): P2PSocketManager {
  const httpServer = createServer()
  const io = new SioServer(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    transports: ['websocket', 'polling'],
  })

  io.use((socket, next) => {
    if (!config.sharedSecret) {
      return next()
    }

    const token = socket.handshake.auth?.token
    if (!token || !verifyP2PToken(token, config.sharedSecret)) {
      return next(new Error('P2P_AUTH_FAILED'))
    }
    next()
  })

  const clientSockets = new Map<string, ReturnType<typeof SioClient>>()
  const pendingConnections = new Set<string>()
  const heartbeatIntervals = new Map<string, ReturnType<typeof setInterval>>()

  function clearHeartbeat(nodeId: string): void {
    const interval = heartbeatIntervals.get(nodeId)
    if (interval) {
      clearInterval(interval)
      heartbeatIntervals.delete(nodeId)
    }
  }

  function resolveCacheReady(message: P2PMessage, fallbackNodeId?: string): void {
    if (!message.requestId) return

    const handler = getP2PCacheReadyHandler()
    if (typeof handler === 'function') {
      handler(message.nodeId || fallbackNodeId || '', message.requestId, message.versionHash || '')
    }
  }

  function broadcast(message: P2PMessage): void {
    const payload = {
      ...message,
      nodeId: message.nodeId || config.nodeId,
      timestamp: Date.now(),
    }
    io.emit(payload.type, payload)
  }

  async function announceCacheReadyIfCached(message: P2PMessage): Promise<void> {
    if (!message.resource || !message.requestId) return

    const entry = await getCached(message.resource)
    if (!entry) return

    broadcast({
      type: 'cache:ready',
      resource: message.resource,
      requestId: message.requestId,
      versionHash: entry.versionHash,
      nodeId: config.nodeId,
      timestamp: Date.now(),
    })
  }

  async function invalidateLocalCache(message: P2PMessage): Promise<void> {
    if (!message.resource) return
    await removeCached(message.resource)
  }

  io.on('connection', (socket) => {
    socket.on('p2p:heartbeat', (data: { nodeId: string }) => {
      if (data?.nodeId) {
        peerState.markAlive(data.nodeId)
      }
    })

    socket.on('cache:need', (message: P2PMessage) => {
      void announceCacheReadyIfCached(message)
      socket.broadcast.emit('cache:need', message)
    })

    socket.on('cache:ready', (message: P2PMessage) => {
      resolveCacheReady(message)
      socket.broadcast.emit('cache:ready', message)
    })

    socket.on('cache:invalidated', (message: P2PMessage) => {
      void invalidateLocalCache(message)
      socket.broadcast.emit('cache:invalidated', message)
    })

    socket.on('peer:leave', (data: { nodeId: string }) => {
      if (data?.nodeId) {
        peerState.remove(data.nodeId)
      }
    })
  })

  httpServer.listen(config.p2pPort, () => {
    console.log(`[P2P] Socket.IO server listening on port ${config.p2pPort}`)
  })

  function connectToPeer(peer: PeerInfo): void {
    if (clientSockets.has(peer.nodeId) || pendingConnections.has(peer.nodeId)) return

    pendingConnections.add(peer.nodeId)

    const socket = SioClient(`http://${peer.ip}:${peer.p2pPort}`, {
      auth: config.sharedSecret ? { token: generateP2PToken(config.sharedSecret) } : {},
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 4000,
    })

    clientSockets.set(peer.nodeId, socket)

    socket.on('connect', () => {
      pendingConnections.delete(peer.nodeId)
      peerState.markAlive(peer.nodeId)

      clearHeartbeat(peer.nodeId)
      socket.emit('p2p:heartbeat', { nodeId: config.nodeId })
      const interval = setInterval(() => {
        if (socket.connected) {
          socket.emit('p2p:heartbeat', { nodeId: config.nodeId })
        }
      }, HEARTBEAT_INTERVAL_MS)
      heartbeatIntervals.set(peer.nodeId, interval)
    })

    socket.on('connect_error', () => {
      const existing = peerState.get(peer.nodeId)
      if (existing) {
        existing.isAlive = false
      }
    })

    socket.on('p2p:heartbeat', (data: { nodeId: string }) => {
      if (data?.nodeId) {
        peerState.markAlive(data.nodeId)
      }
    })

    socket.on('cache:need', (message: P2PMessage) => {
      void announceCacheReadyIfCached(message)
    })

    socket.on('cache:ready', (message: P2PMessage) => {
      resolveCacheReady(message, peer.nodeId)
    })

    socket.on('cache:invalidated', (message: P2PMessage) => {
      void invalidateLocalCache(message)
    })

    socket.on('disconnect', () => {
      clearHeartbeat(peer.nodeId)
      const existing = peerState.get(peer.nodeId)
      if (existing) {
        existing.isAlive = false
      }
    })
  }

  function disconnectFromPeer(nodeId: string): void {
    const socket = clientSockets.get(nodeId)
    if (socket) {
      clearHeartbeat(nodeId)
      socket.removeAllListeners()
      socket.disconnect()
      clientSockets.delete(nodeId)
    }
    pendingConnections.delete(nodeId)
  }

  async function stop(): Promise<void> {
    for (const [nodeId] of clientSockets) {
      disconnectFromPeer(nodeId)
    }

    io.close()
    await new Promise<void>((resolve) => httpServer.close(() => resolve()))
  }

  return { broadcast, connectToPeer, disconnectFromPeer, stop }
}
