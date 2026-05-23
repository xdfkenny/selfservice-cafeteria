# AGENTS.md

## Project
Self-service cafeteria kiosk (Nuxt 3 + Vue 3) for Colegio Internacional de Caracas.

## Quick start
- `pnpm dev` — dev server at `localhost:3000`
- `pnpm build` / `pnpm generate` — production build
- `pnpm typecheck` — run `nuxi typecheck`
- `pnpm lint` — ESLint on `.vue,.js,.ts`
- Package manager: **pnpm only** (v9.15.0, enforced via `packageManager` field)
or
- `npm dev` — dev server at `localhost:3000`
- `npm build` / `npm generate` — production build
- `npm typecheck` — run `nuxi typecheck`
- `npm lint` — ESLint on `.vue,.js,.ts`

## Architecture

```
selfservice-cafeteria/
├── frontend/          # Nuxt 3 app (everything lives here)
│   ├── components/{atoms,molecules,organisms}/
│   ├── composables/services/   # API abstraction layer (MODE: 'local'|'api')
│   ├── stores/                 # 7 Pinia stores (auth, cart, kiosk, order, product, ui, user)
│   ├── pages/                  # 6 pages (index, auth, menu, checkout, confirmation, account)
│   ├── locales/{en,es,zh,fr}.json
│   └── plugins/{element-plus,dayjs,kiosk-init}.ts
├── backend-local/    # Transitional — Nuxt server routes + mock data
│   ├── server/api/   # auth, products, orders, payment, etc.
│   └── mocks/        # users, products, orders, transactions, announcements
└── shared/           # Imported via `shared/*` alias → `../shared/*`
    ├── types/        # User, Product, Order, Cart, Transaction, Analytics
    └── constants/    # languages, categories, allergens, dietary, theme
```

## Key conventions
- **Shared alias**: `shared/*` maps to `../shared/*` (configured in `nuxt.config.ts` and `tsconfig.json`)
- **i18n**: @nuxtjs/i18n v9, 4 locales (en/es/zh/fr), strategy `no_prefix`, `detectBrowserLanguage: false`
- **Element Plus**: registered globally with `size: 'large'` for kiosk touch targets
- **Service composables**: Each in `composables/services/use*Service.ts` has `const MODE = 'local' as 'local' | 'api'` — API mode throws "not implemented"
- **Store naming**: `useXxxStore` → file `xxx.store.ts` in `stores/`
- **Mock data**: Inline in service files (useAuthService, useProductService) AND in `backend-local/mocks/` with 300ms simulated delay
- **Nuxt `#imports`**: Use `#imports` for auto-imported modules (`useRouter`, `useI18n`, `defineNuxtPlugin`, etc.)
- **TailwindCSS + Element Plus**: Both available — Element Plus for form/display components, Tailwind for custom layout
- **No test framework** configured yet

## Backend note
`backend-local/` is a transitional architecture. `server/api/` routes serve mock endpoints via Nuxt's built-in Nitro server. The service composables in `frontend/composables/services/` are designed to swap from local mocks to a real REST API in the future.

## Common gotchas
- `nuxt.config.ts` uses `as any` assertions on `pageTransition` mode and `compatibilityDate` — Nuxt v3.15 type restrictions
- `.npmrc` pins `@intlify/core-base@9.13.1` via overrides to work around i18n v9 compatibility
- Face descriptors: `Float32Array | number[]`, matched via Euclidean distance with 0.5 threshold
- PIN hashing: simple JS hash (`hashPin`), not bcrypt — this is a dev shortcut
