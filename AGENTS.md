# P2P Kiosk Node System — Agent Memory (`agent.md`)

> **Single Source of Truth** — Read this file first whenever context is needed.

---

## 1. Project Overview

**Location:** `D:\selfservice-cafeteria`
**Stack:** Nuxt 3.15 + Nitro 2.x + Vue 3.5 + Pinia 2.3 + TypeScript
**Goal:** Transform physically isolated self-service kiosk machines (deployed in the same LAN at Colegio Internacional de Caracas) into a P2P node cluster that shares cached product/announcement data over the local network, reducing external API dependency and bandwidth.

**Communication Topology:**

| Layer | Protocol | Port | Purpose |
|---|---|---|---|
| Discovery | mDNS (`multicast-dns`) | 5353 | Zero-config peer auto-discovery, service `_kiosk._tcp.local` |
| Signaling | Socket.IO (separate `node:http` server) | 3001 per node | Heartbeat, `cache:need` / `cache:ready` broadcasts, `peer:leave` |
| Data transfer | HTTP (Nuxt Nitro routes) | 3000 per node | Fetch cached products/announcements from peer's `/api/p2p/` |

**Shared data:** Products catalog + Announcements (static/reference data only). Orders, users, transactions are NOT shared — they hit the server directly.

**Key directory layout:**
```
frontend/server/
├── utils/
│   ├── p2pTypes.ts           # Type re-exports (Ag1)
│   ├── p2pAuth.ts            # HMAC-SHA256 token gen/verify (Ag1)
│   ├── p2pPeerState.ts       # In-memory peer registry, <50 entries (Ag1)
│   ├── p2pDiscovery.ts       # mDNS advertiser + browser (Ag1)
│   ├── p2pSocket.ts          # Socket.IO server + client mesh (Ag3)
│   ├── p2pCache.ts           # unstorage fs-lite cache + herd protection (Ag2)
│   ├── p2pThrottle.ts        # Concurrency semaphore, max 3 (Ag2)
│   └── p2pClient.ts          # HTTP fan-out to peers with auth + versioning (Ag2)
├── api/p2p/
│   ├── peers.get.ts          # GET — list known peers (Ag3, auth guarded)
│   ├── products.get.ts       # GET — share cached products (Ag3, auth + semaphore)
│   └── announcements.get.ts  # GET — share cached announcements (Ag3, auth + semaphore)
└── plugins/
    └── p2p.server.ts         # Nitro plugin — wires everything (Ag4)

frontend/composables/services/
└── useP2PService.ts          # Client-side composable (Ag4)

shared/
├── types/p2p.ts              # PeerInfo, P2PCacheEntry, P2PMessage, P2PServiceConfig (Ag1)
└── constants/p2p.ts          # P2P_PORT, MDNS_SERVICE, PEER_TIMEOUT_MS, etc. (Ag1)
```

---

## 2. The 5 Golden Rules (Non-Negotiable)

### Rule 1: Thundering Herd Prevention

Every `getOrFetch(resource, fetcher)` call MUST implement this sequence:

```
MISS → jitter(200-2000ms) → re-check unstorage → HIT? return
  → broadcast cache:need → wait 1500ms → cache:ready received? pull from peer via HTTP
  → NO response? fetch origin → store in unstorage → broadcast cache:ready
```

- Random sleep `200–2000ms` before origin fetch (naturally staggers 4 kiosks)
- **Re-check local cache** after jitter — another peer may have already fetched and broadcast `cache:ready`
- Broadcast `cache:need` via Socket.IO, then **wait 1500ms** for a peer's `cache:ready`
- Only the first timer that expires actually calls the external API

### Rule 2: LAN Security

Every P2P HTTP request and Socket.IO handshake MUST authenticate via:

- **Algorithm:** HMAC-SHA256 (Node.js `crypto.createHmac`)
- **Message:** `floor(Date.now() / 30000)` — 30-second sliding window
- **Format:** 64-char HEX string
- **Skew tolerance:** Accept current window AND previous window (30s grace)
- **HTTP header:** `X-P2P-Token: <token>`
- **Socket.IO auth:** `{ token: <token> }` in `socket.handshake.auth`
- **Env variable:** `P2P_SHARED_SECRET` (min 16 chars; if empty → dev mode, auth bypassed)
- **Timing-safe comparison:** Use `crypto.timingSafeEqual`
- **Failed auth response:** HTTP 401 `{ error: 'Unauthorized', code: 'P2P_AUTH_FAILED' }`

### Rule 3: Cache Versioning (Anti-Stale)

Every cached payload MUST carry version metadata:

```typescript
interface P2PCacheEntry<T> {
  data: T
  versionHash: string    // SHA256(JSON.stringify(data)), computed via crypto.createHash
  fetchedAt: number      // Unix ms of ORIGIN fetch (not peer relay time)
  ttl: number            // seconds
}
```

- **On pull from peer:** Compare `versionHash` with local. If identical → skip (no-op)
- **On push (`cache:ready`):** Include `versionHash` in the Socket.IO event payload
- **HTTP response headers:** `X-P2P-Version-Hash` + `X-P2P-Fetched-At`. Requester rejects if `fetchedAt <= local.fetchedAt`
- **Recipient validation:** Never overwrite fresh data with stale data

### Rule 4: OOM Prevention (unstorage Mandatory)

**NO in-memory `Map` for business data.** All cached payloads MUST use:

```typescript
import { createStorage } from 'unstorage'
import fsLiteDriver from 'unstorage/drivers/fs-lite'

const storage = createStorage({
  driver: fsLiteDriver({ base: './data/p2p-cache' })
})
```

- `unstorage` is already bundled in Nitro — zero new deps
- Data is serialized to JSON files on disk (`./data/p2p-cache/`)
- Node.js heap stays flat regardless of catalog size
- Cache survives kiosk reboot (no re-fetch needed after restart)
- The only in-memory data structure is `PeerState` (< 50 entries, negligible)

### Rule 5: Donor Node Throttling

Every P2P data-sharing HTTP handler MUST acquire a semaphore slot before serving:

```typescript
class P2PSemaphore {
  max = 3           // max concurrent data donors
  current = 0
  queue: (() => void)[]

  async acquire(): Promise<void>   // FIFO fair queue
  release(): void                   // always in finally block
}
```

- Max **3 concurrent** outbound data responses per node
- Additional requesters **queue in FIFO order** (not dropped, not starved)
- `unstorage.getItem()` is async → naturally yields the event loop between requests
- Ensures UI responsiveness of the donor kiosk is never compromised

---

## 3. Architecture Topology & Agents Breakdown

```
┌─────────────────────────────────────────────────────────────────┐
│                     LAN / Multicast Bus                          │
│  mDNS _kiosk._tcp.local  │  Socket.IO :3001  │  HTTP :3000      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐          │
│  │   Kiosk A    │    │   Kiosk B    │    │   Kiosk C    │        │
│  │  (Server+)   │◄──►│  (Server+)   │◄──►│  (Server+)   │        │
│  │   Client)    │    │   Client)    │    │   Client)    │        │
│  └─────────────┘    └─────────────┘    └─────────────┘          │
│                                                                  │
│  All nodes are symmetric — every node is both a donor and        │
│  a consumer. No master/slave.                                    │
└─────────────────────────────────────────────────────────────────┘
```

### Agent 1 — Foundation Layer

**Boundary:** Pure type definitions, security primitives, discovery mechanism, peer state registry. No cache logic, no API routes.

| File | Responsibility |
|---|---|
| `shared/types/p2p.ts` | `PeerInfo`, `P2PCacheEntry<T>`, `P2PMessage`, `P2PServiceConfig` |
| `shared/constants/p2p.ts` | Default ports, timeouts, service name constants |
| `frontend/server/utils/p2pTypes.ts` | Re-exports shared types for Nitro auto-import |
| `frontend/server/utils/p2pAuth.ts` | `generateP2PToken()`, `verifyP2PToken()`, `createP2PAuthEventHandler()` |
| `frontend/server/utils/p2pPeerState.ts` | `PeerState` class + `usePeerState()` singleton |
| `frontend/server/utils/p2pDiscovery.ts` | `startDiscovery()` — mDNS advertise + browse |

### Agent 2 — Cache Engine

**Boundary:** All disk-backed cache logic, concurrency control, and remote data fetching. No Socket.IO, no API routes.

| File | Responsibility |
|---|---|
| `frontend/server/utils/p2pThrottle.ts` | `P2PSemaphore` class + `useP2PSemaphore()` singleton |
| `frontend/server/utils/p2pCache.ts` | `initP2PCache()`, `getCached()`, `setCached()`, `getOrFetch()` (herd protection) |
| `frontend/server/utils/p2pClient.ts` | `requestFromPeers()`, `requestFromPeer()`, `buildP2PHeaders()` |

### Agent 3 — Transport Layer

**Boundary:** Socket.IO mesh + P2P HTTP API routes. No cache logic, no discovery logic.

| File | Responsibility |
|---|---|
| `frontend/server/utils/p2pSocket.ts` | `startP2PSocket()` — Socket.IO server + client connections, event handling |
| `frontend/server/api/p2p/peers.get.ts` | GET endpoint, auth-guarded, returns peer list |
| `frontend/server/api/p2p/products.get.ts` | GET endpoint, auth + semaphore, serves cached products |
| `frontend/server/api/p2p/announcements.get.ts` | GET endpoint, auth + semaphore, serves cached announcements |

### Agent 4 — Integration Layer

**Boundary:** Wiring everything together, config modification, client-side composable, existing code modification.

| File | Responsibility |
|---|---|
| `frontend/server/plugins/p2p.server.ts` | Nitro plugin — initializes all subsystems in order, wires signals, handles graceful shutdown |
| `frontend/composables/services/useP2PService.ts` | Client composable — peer list, cluster health |
| `frontend/nuxt.config.ts` | Add `runtimeConfig.p2pSecret`, `runtimeConfig.public.p2pPort`, `runtimeConfig.public.p2pEnabled` |
| `frontend/server/utils/andino.ts` | Modify `getAndinoProducts` to use `p2pCache.getOrFetch()` |
| `frontend/package.json` | Add `socket.io`, `socket.io-client`, `multicast-dns` |

---

## 4. Coding Standards

### TypeScript

- **Strict mode** implied by Nuxt 3.15 defaults. Use explicit return types on all exported functions.
- **No `any`** unless absolutely necessary for generic untyped JSON. Prefer `unknown` + type guard.
- **Interfaces over types** for public API contracts (`interface PeerInfo` not `type PeerInfo`).
- **No `null`** — use `undefined` for absence. Exception: P2P HTTP responses return `null` for 204 (Nuxt convention).

### Imports & Paths

- **Shared types:** `import type { PeerInfo } from 'shared/types/p2p'` (works via Nuxt alias `shared/* → ../shared/*`)
- **Server utils (same directory):** Relative `'./p2pAuth'`
- **Nitro auto-imports:** Use `defineEventHandler`, `getHeader`, `setHeader`, `createError` from `h3` (or `#imports`)
- **Node.js built-ins:** `import { createHmac } from 'node:crypto'` (explicit `node:` prefix)

### Dependencies

- **No new npm packages** beyond the 3 explicitly listed: `socket.io`, `socket.io-client`, `multicast-dns`
- **Zero additional auth/cache/framework libs** — use Node.js `crypto`, Nitro-bundled `unstorage`, `h3`
- `unstorage/drivers/fs-lite` is available because `unstorage` is already a transitive dependency of Nitro

### Error Handling

- **P2P HTTP routes:** Return proper HTTP status codes (401, 404, 204, 200). Never throw uncaught exceptions.
- **`getOrFetch`:** If `fetcher()` throws (external API down), propagate the error — do NOT swallow it.
- **Peer networking errors** (connection refused, timeout): log via `console.warn`, return null, never crash the process.

### Comments

- **JSDoc on exported interfaces and public methods only** (1-line description)
- **No inline comments** explaining what code does — the code should be self-documenting
- **No TODO/FIXME markers** — address issues before committing

### File Format

- Each file begins with `// AGENT N — filename.ts`
- `export` everything that is part of the public API; keep internals module-private
- Follow existing codebase conventions (check `frontend/server/utils/andino.ts` for style)

---

## 5. Data Flow Summary (End-to-End)

```
Browser request → Product Store → $fetch('/api/products')
  → andino.ts → p2pCache.getOrFetch('products', externalFetcher, 60)
    → unstorage.getItem('products')  [disk read, not heap]
      → HIT within TTL? → return
      → MISS? → jitter(200-2000ms) → re-check unstorage
        → HIT now? → return (another peer fetched during jitter)
        → still MISS? → Socket.IO broadcast "cache:need" → wait 1500ms
          → cache:ready received? → HTTP GET http://peer:3000/api/p2p/products
            → [SA] auth validates X-P2P-Token
            → [TT] semaphore.acquire() → [CA] unstorage.getItem on donor → stream back
            → Requester validates versionHash, stores locally → return
          → No response? → fetch Andino API → store in unstorage → broadcast cache:ready → return
```

**Legend:** SA = Security (Rule 2), CV = Cache Versioning (Rule 3), OOM = OOM Protection (Rule 4), TT = Throttle (Rule 5)

---

## 6. Environment Variables

| Variable | Default | Description |
|---|---|---|
| `P2P_PORT` | `3001` | Socket.IO server port (unique per kiosk in dev, same in prod) |
| `P2P_SHARED_SECRET` | `''` (dev bypass) | HMAC-SHA256 shared secret, min 16 chars |
| `P2P_ENABLED` | `'true'` | Set to `'false'` to disable P2P entirely (fallback to direct Andino) |
| `NITRO_PORT` | `3000` | Nuxt HTTP port (used to announce self to peers) |

---

## 7. Current Hardening Baseline (2026-05-31)

- Admin APIs are protected by `frontend/server/middleware/admin-auth.ts`; login requires `NUXT_ADMIN_CREDENTIALS` and `NUXT_ADMIN_SESSION_SECRET` with at least 16 characters.
- Face/PIN flows use server-side throttles and persisted PIN hashes; new face enrollments require an explicit 4-6 digit PIN.
- Admin products, settings, users, face records, and orders are JSON-backed under `frontend/data/`; treat these files as local runtime state unless a task explicitly asks to seed or migrate data.
- Checkout rebuilds pricing from authoritative server product data, debits persisted face balances, and rolls back the debit if order persistence fails.
- P2P products and announcements share disk-backed cache entries with invalidation; production P2P must not run without a secure `P2P_SHARED_SECRET`.
- Validation commands for this hardening work are `pnpm test` and `pnpm typecheck` from `frontend/`.
- Test helpers must remain machine-portable; do not hardcode user-specific package-manager paths.
