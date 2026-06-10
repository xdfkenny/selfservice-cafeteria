// AGENT 3 - p2pSocket.ts
import { createServer } from 'node:http'
import { Server as SioServer } from 'socket.io'
import { io as SioClient } from 'socket.io-client'
import { HEARTBEAT_INTERVAL_MS, SOCKET_IO_RETRY_INTERVALS } from 'shared/constants/p2p'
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

const MAX_PEER_RECONNECT_DELAY = 16000

export function startP2PSocket(
  config: P2PServiceConfig,
  peerState: PeerState
): P2PSocketManager {
  const httpServer = createServer()
  const io = new SioServer(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    transports: ['websocket', 'polling'],
    pingInterval: 5000,
    pingTimeout: 10000,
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
  const reconnectAttempts = new Map<string, number>()
  const recentMessages = new Set<string>()

  function isDuplicate(message: P2PMessage): boolean {
    if (!message.requestId) return false
    const key = `${message.type}:${message.requestId}`
    if (recentMessages.has(key)) return true
    recentMessages.add(key)
    setTimeout(() => recentMessages.delete(key), 3000)
    return false
  }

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
        peerState.recordSuccess(data.nodeId)
      }
    })

    socket.on('cache:need', (message: P2PMessage) => {
      if (isDuplicate(message)) return
      void announceCacheReadyIfCached(message)
      socket.broadcast.emit('cache:need', message)
    })

    socket.on('cache:ready', (message: P2PMessage) => {
      if (isDuplicate(message)) return
      resolveCacheReady(message)
      socket.broadcast.emit('cache:ready', message)
    })

    socket.on('cache:invalidated', (message: P2PMessage) => {
      if (isDuplicate(message)) return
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

  function getReconnectDelay(peerNodeId: string): number {
    const attempts = reconnectAttempts.get(peerNodeId) || 0
    const baseDelay = SOCKET_IO_RETRY_INTERVALS[Math.min(attempts, SOCKET_IO_RETRY_INTERVALS.length - 1)] || SOCKET_IO_RETRY_INTERVALS[0]
    const jitter = Math.random() * 1000
    return Math.min(baseDelay + jitter, MAX_PEER_RECONNECT_DELAY)
  }

  function connectToPeer(peer: PeerInfo): void {
    if (clientSockets.has(peer.nodeId) || pendingConnections.has(peer.nodeId)) {
      if (pendingConnections.has(peer.nodeId)) return
      const existing = clientSockets.get(peer.nodeId)
      if (existing?.connected) return
    }

    pendingConnections.add(peer.nodeId)

    const socket = SioClient(`http://${peer.ip}:${peer.p2pPort}`, {
      auth: config.sharedSecret ? { token: generateP2PToken(config.sharedSecret) } : {},
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: getReconnectDelay(peer.nodeId),
      reconnectionDelayMax: MAX_PEER_RECONNECT_DELAY,
    })

    clientSockets.set(peer.nodeId, socket)

    socket.on('connect', () => {
      pendingConnections.delete(peer.nodeId)
      reconnectAttempts.delete(peer.nodeId)
      peerState.markAlive(peer.nodeId)
      peerState.recordSuccess(peer.nodeId)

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
      peerState.recordFailure(peer.nodeId)
      const attempts = (reconnectAttempts.get(peer.nodeId) || 0) + 1
      reconnectAttempts.set(peer.nodeId, attempts)
    })

    socket.on('p2p:heartbeat', (data: { nodeId: string }) => {
      if (data?.nodeId) {
        peerState.markAlive(data.nodeId)
        peerState.recordSuccess(data.nodeId)
      }
    })

    socket.on('cache:need', (message: P2PMessage) => {
      if (isDuplicate(message)) return
      void announceCacheReadyIfCached(message)
    })

    socket.on('cache:ready', (message: P2PMessage) => {
      if (isDuplicate(message)) return
      resolveCacheReady(message, peer.nodeId)
    })

    socket.on('cache:invalidated', (message: P2PMessage) => {
      if (isDuplicate(message)) return
      void invalidateLocalCache(message)
    })

    socket.on('disconnect', () => {
      clearHeartbeat(peer.nodeId)
      const existing = peerState.get(peer.nodeId)
      if (existing) {
        existing.isAlive = false
      }
      peerState.recordFailure(peer.nodeId)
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
