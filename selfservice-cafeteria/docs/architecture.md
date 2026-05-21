# Architecture Documentation

## Self-Service Cafeteria System
### Colegio Internacional de Caracas | Cafetines Escolares Meriandes

## System Overview

A production-ready, self-service cafeteria ordering interface built with Nuxt 3, Vue 3, and Pinia. Designed for kiosk deployment with multi-language support, face scan authentication, and seamless API abstraction for future institutional server integration.

## Architecture Layers

```
┌─────────────────────────────────────────┐
│         Frontend (Nuxt 3 + Vue 3)       │
│  ┌─────────┐ ┌─────────┐ ┌──────────┐  │
│  │  Pages  │ │Components│ │Composables│  │
│  └─────────┘ └─────────┘ └──────────┘  │
│  ┌─────────┐ ┌─────────┐ ┌──────────┐  │
│  │  Stores │ │  i18n   │ │  Plugins │  │
│  └─────────┘ └─────────┘ └──────────┘  │
└─────────────────────────────────────────┘
│           API Abstraction Layer          │
│    (MODE: 'local' | 'api' switch)       │
└─────────────────────────────────────────┘
│         Backend-Local (Transitional)     │
│  ┌─────────┐ ┌─────────┐ ┌──────────┐  │
│  │  Mocks  │ │  Server │ │  Stores  │  │
│  └─────────┘ └─────────┘ └──────────┘  │
└─────────────────────────────────────────┘
│         Shared (Types + Constants)       │
└─────────────────────────────────────────┘
```

## Key Design Decisions

### 1. API Abstraction Layer
All data access goes through service composables (`useAuthService`, `useUserService`, etc.) with a `MODE` switch:
- **Local Mode**: Uses Pinia stores + mock data
- **API Mode**: Makes HTTP requests to institutional server

This allows seamless Phase 2 migration with minimal code changes.

### 2. Face Scan Authentication
- Uses `getUserMedia` for camera access
- Face detection overlay with pulsing guide
- Simulation mode for environments without camera access
- Liveness detection simulation (blink prompts)
- Real bcrypt PIN hashing for security

### 3. State Management (Pinia)
- `auth.store`: Face scan, PIN verification, session JWT
- `user.store`: Profile, balance, favorites, transactions
- `cart.store`: Items, quantities, portions, customizations
- `product.store`: Catalog, categories, search, filters
- `order.store`: Order history, current order, receipts
- `ui.store`: Theme, language, accessibility, toasts
- `kiosk.store`: Idle timer, help modal, session timeout

### 4. i18n Strategy
- 4 languages: English (default), Spanish, Chinese, French
- JSON locale files with complete key coverage
- All UI strings externalized
- Instant language switching

### 5. Security Measures
- bcrypt PIN hashing
- JWT session tokens with expiry
- Input sanitization
- Rate limiting on PIN attempts
- Security headers (CSP, X-Frame-Options, HSTS)
- XSS prevention

## File Structure

```
selfservice-cafeteria/
├── frontend/
│   ├── components/          # Vue components (AppHeader, ProductCard, CartPanel, etc.)
│   ├── composables/         # Logic (useAuthService, useCurrency, useIdleTimer)
│   ├── pages/              # File-based routing
│   ├── stores/             # Pinia state management
│   ├── locales/            # i18n translations (en, es, zh, fr)
│   ├── assets/             # CSS, images
│   ├── public/             # Static assets (product images, avatars)
│   ├── middleware/         # Route guards (auth, staff)
│   ├── layouts/            # Layout templates
│   ├── nuxt.config.ts      # Nuxt configuration
│   └── package.json        # Dependencies
├── backend-local/
│   ├── server/api/         # Nuxt server routes (health, users, products)
│   ├── mocks/              # Mock data (users, products, orders)
│   └── pinia-stores/       # Shared store definitions
├── shared/
│   ├── types/              # TypeScript interfaces
│   └── constants/          # App constants
└── docs/                   # This documentation
```

## Kiosk Specifications
- Landscape orientation (16:9)
- Touch targets minimum 48x48px
- Base font size 16px (20px in large text mode)
- High contrast mode for accessibility
- Dark/light theme toggle
- Auto-logout after 60s inactivity

## Future Phase 2 Integration
To switch from local to API mode:
1. Update `nuxt.config.ts` runtimeConfig: `apiMode: 'api'`
2. Implement REST API endpoints on institutional server
3. Service composables automatically switch to HTTP requests
4. Pinia stores remain for UI state and caching

## Technology Stack
- **Framework**: Nuxt 3.21.6 + Vue 3.5.34
- **State**: Pinia 2.3.1
- **Styling**: Tailwind CSS 3.x
- **i18n**: @nuxtjs/i18n 8.x
- **Utilities**: VueUse 10.x
- **Auth**: bcryptjs for PIN hashing
- **Build**: pnpm
