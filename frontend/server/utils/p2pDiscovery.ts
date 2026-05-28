// AGENT 1 — p2pDiscovery.ts
import multicastdns from 'multicast-dns'
import { networkInterfaces } from 'node:os'
import type { PeerInfo, P2PServiceConfig } from './p2pTypes'
import { MDNS_SERVICE, MDNS_TTL } from 'shared/constants/p2p'
import pkg from '../../package.json'

function getLocalIP(): string {
  const nets = networkInterfaces()
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address
      }
    }
  }
  return '127.0.0.1'
}

function parseTXT(data: Buffer[]): Record<string, string> {
  const result: Record<string, string> = {}
  for (const buf of data) {
    const str = buf.toString('utf-8')
    const eqIdx = str.indexOf('=')
    if (eqIdx > 0) {
      result[str.slice(0, eqIdx)] = str.slice(eqIdx + 1)
    }
  }
  return result
}

export function startDiscovery(
  config: P2PServiceConfig,
  onPeerFound: (peer: PeerInfo) => void
): { stop: () => void } {
  const mdns = multicastdns()
  const ip = getLocalIP()
  const version = (pkg as { version?: string }).version || '0.0.0'

  mdns.on('query', (query: { questions?: Array<{ name: string; type: string }> }) => {
    const questions = query.questions || []
    const matchesService = questions.some(
      (q) => q.name === MDNS_SERVICE || q.name.endsWith('.' + MDNS_SERVICE)
    )
    if (!matchesService) return

    mdns.respond({
      answers: [
        {
          name: MDNS_SERVICE,
          type: 'SRV',
          data: {
            target: `${config.nodeId}.local`,
            port: config.httpPort,
            priority: 10,
            weight: 1,
          },
        },
        {
          name: MDNS_SERVICE,
          type: 'TXT',
          data: [
            Buffer.from(`nodeId=${config.nodeId}`),
            Buffer.from(`version=${version}`),
            Buffer.from(`p2pPort=${config.p2pPort}`),
          ],
        },
        {
          name: `${config.nodeId}.local`,
          type: 'A',
          data: ip,
        },
      ],
    })
  })

  mdns.on('response', (response: { answers?: Array<{ name: string; type: string; data: unknown }> }) => {
    const answers = response.answers || []

    const aRecords: Record<string, string> = {}
    const srvRecords: Array<{ name: string; target: string; port: number }> = []
    const txtRecords: Array<{ name: string; data: Buffer[] }> = []

    for (const answer of answers) {
      if (answer.type === 'A') {
        aRecords[answer.name] = answer.data as string
      } else if (answer.type === 'SRV') {
        const srvData = answer.data as { target: string; port: number }
        srvRecords.push({ name: answer.name, target: srvData.target, port: srvData.port })
      } else if (answer.type === 'TXT') {
        txtRecords.push({ name: answer.name, data: answer.data as Buffer[] })
      }
    }

    for (const srv of srvRecords) {
      const nameMatches = srv.name === MDNS_SERVICE || srv.name.endsWith('.' + MDNS_SERVICE)
      if (!nameMatches) continue

      const peerIP = aRecords[srv.target]
      if (!peerIP) continue

      const txt = txtRecords.find((t) => t.name === srv.name)
      const txtData = txt ? parseTXT(txt.data) : {}

      const peerNodeId = txtData.nodeId
      if (!peerNodeId || peerNodeId === config.nodeId) continue

      const peer: PeerInfo = {
        nodeId: peerNodeId,
        ip: peerIP,
        port: srv.port,
        p2pPort: Number(txtData.p2pPort) || config.p2pPort,
        lastSeen: Date.now(),
        version: txtData.version || version,
        isAlive: true,
      }

      onPeerFound(peer)
    }
  })

  const queryInterval = setInterval(() => {
    mdns.query({ questions: [{ name: MDNS_SERVICE, type: 'SRV' }] })
  }, MDNS_TTL * 1000)

  mdns.query({ questions: [{ name: MDNS_SERVICE, type: 'SRV' }] })

  return {
    stop: () => {
      clearInterval(queryInterval)
      mdns.destroy()
    },
  }
}
