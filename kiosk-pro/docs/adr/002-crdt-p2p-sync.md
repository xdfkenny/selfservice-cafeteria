# ADR 002: CRDT-Based P2P Synchronization

## Status

Accepted

## Context

Multiple kiosks in the same venue must share product catalog and announcements without relying on a central server. Conflicts can occur when products are updated by different kiosks or the admin portal.

## Decision

Use **operation-based CRDTs** (Add-Wins OR-Map and OR-Set) with vector clocks for product and announcement synchronization over a local P2P network.

## Consequences

- ✅ No single point of failure for catalog availability.
- ✅ Automatic conflict resolution with clear semantics.
- ✅ Kiosks can receive updates from any peer.
- ⚠️ Order data, user data, and balances remain server-authoritative and are not synced P2P.
- ⚠️ Requires careful handling of vector clocks and tombstones.

## Alternatives Considered

- **Central server polling**: Simpler but requires internet and has higher latency.
- **Operational Transform (OT)**: More complex for offline P2P scenarios.
