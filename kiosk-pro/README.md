# Kiosk Pro

A production-grade, self-updating kiosk system with modular monorepo architecture, domain-driven design, offline-first capabilities, and real-time P2P synchronization.

## Architecture

```
kiosk-pro/
├── apps/
│   ├── kiosk/              # Electron + React 19 (Vite) - Main kiosk app
│   ├── admin-portal/       # Next.js 15 - Admin dashboard
│   └── api-gateway/        # Fastify - API server
├── packages/
│   ├── design-system/      # shadcn/ui + custom components
│   ├── domain-core/        # Business logic (DDD)
│   ├── infrastructure/     # Adapters, persistence, P2P, security
│   ├── types/              # Shared TypeScript types & Zod schemas
│   ├── config/             # ESLint, TypeScript, Tailwind configs
│   └── testing/            # Shared test utilities & fixtures
├── tools/
│   ├── update-server/      # Electron auto-update server
│   └── migration-cli/      # Data migration from legacy system
└── docker/                 # Docker Compose & Dockerfiles
```

## Quick Start

```bash
# Install dependencies
pnpm install

# Build packages
pnpm build:packages

# Start development
pnpm dev
```

## Key Features

- **Modular Monorepo**: Turborepo + pnpm workspaces for efficient builds
- **Domain-Driven Design**: Clean separation of business logic in `domain-core`
- **Offline-First**: Local SQLite database with async remote sync
- **P2P Sync**: CRDT-based conflict-free product catalog sync between peers
- **Self-Updating**: Electron auto-updater with GitHub Actions pipeline
- **Face Recognition**: Python InsightFace integration via IPC bridge
- **Touch-Optimized UI**: React 19 + shadcn/ui, designed for kiosk screens
- **Security**: RBAC, encrypted face data, HMAC-authenticated P2P, rate limiting

## Testing

```bash
# All tests
pnpm test

# Domain core tests (fast, pure logic)
cd packages/domain-core && pnpm test

# Infrastructure tests
cd packages/infrastructure && pnpm test
```

## Deployment

```bash
# Build all
pnpm build

# Docker
docker compose -f docker/docker-compose.yml up -d
```

## License

Proprietary - All rights reserved.
