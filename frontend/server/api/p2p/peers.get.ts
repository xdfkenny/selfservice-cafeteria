// AGENT 3 — peers.get.ts
import { createP2PAuthEventHandler } from '../../utils/p2pAuth'
import { usePeerState } from '../../utils/p2pPeerState'

export default createP2PAuthEventHandler(
  defineEventHandler(() => {
    const peers = usePeerState().getAll()
    return { peers, count: peers.length }
  })
)
