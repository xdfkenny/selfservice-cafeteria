# ADR 001: Why SQLite (libSQL/Turso) over PostgreSQL

## Status

Accepted

## Context

The kiosk system must operate reliably in environments with intermittent or no internet connectivity. It needs zero-setup deployment, simple backup/restore, and the ability to sync with a central server when online.

## Decision

Use **SQLite (libSQL/Turso)** as the primary persistence engine with a local-first architecture.

## Consequences

- ✅ Single-file database per kiosk; trivial backup and restore.
- ✅ Full offline operation; no database server to manage locally.
- ✅ Low resource usage suitable for embedded kiosk hardware.
- ✅ Built-in WAL mode supports concurrent reads.
- ⚠️ Complex analytics and multi-writer scaling require remote Turso sync or external data warehouse.
- ⚠️ Schema migrations must be carefully ordered across distributed kiosks.

## Alternatives Considered

- **PostgreSQL**: Requires local server, higher resource usage, harder offline setup.
- **CouchDB/PouchDB**: Good sync but less mature TypeScript/Drizzle ecosystem.
