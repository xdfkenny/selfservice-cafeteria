# Self-Service Cafeteria System

## Colegio Internacional de Caracas | Cafetines Escolares Meriandes

A production-ready self-service cafeteria ordering interface built with Nuxt 3, Vue 3, and Pinia.

## Quick Start

```bash
cd selfservice-cafeteria/frontend
pnpm install
pnpm dev
```

Server runs at `http://localhost:3000`

## Project Structure

```
selfservice-cafeteria/
├── frontend/              # Nuxt 3 + Vue 3 SPA
│   ├── components/        # Vue components
│   ├── composables/       # Shared logic & API abstraction
│   ├── pages/            # File-based routing
│   ├── stores/           # Pinia state management
│   ├── locales/          # i18n translations (EN/ES/ZH/FR)
│   ├── assets/           # Styles and images
│   ├── public/           # Static assets (product images, avatars)
│   ├── middleware/       # Route guards (auth, staff)
│   ├── layouts/          # Layout templates
│   └── server/           # Nuxt server routes
├── backend-local/        # Temporary local backend
│   ├── server/api/       # Mock API endpoints
│   ├── mocks/            # Mock data
│   └── pinia-stores/     # Shared store definitions
├── shared/               # Shared TypeScript types & constants
└── docs/                 # Architecture documentation
```

## Features Implemented

### Core Features
- **Multi-language support** (English, Spanish, Chinese, French) with instant switching
- **Face scan authentication** with camera preview, face detection overlay, and simulation mode
- **PIN verification** with real bcrypt hashing and 3-attempt lockout
- **Session management** with JWT tokens, auto-logout after 60s inactivity, countdown timer
- **Product catalog** with categories, search, dietary filters, and stock indicators
- **Product detail page** with full nutrition info, allergens, portion sizes, and customizations
- **Shopping cart** with persistent side panel, quantity controls, and real-time totals
- **Checkout flow** with PIN re-verification and payment processing
- **Digital receipt** with order number, print-friendly view, and rating system

### Additional Features
- **Favorites system** - Add/remove favorites, quick-order from home
- **Frequently ordered items** - Smart suggestions based on order history
- **Daily specials carousel** - Auto-rotating promotions on idle screen
- **Staff override panel** - Hidden admin access (long-press logo, PIN: 9999)
- **Idle attract screen** - Returns to branded welcome with clock and hours
- **Accessibility modes** - High contrast, large text, screen reader compatible
- **Dark/light theme** - Full theme toggle with CSS variable system
- **Toast notifications** - Success/error/info toasts (no blocking alerts)
- **Help modal** - Available on all screens with staff call and accessibility options

### Architecture
- **API abstraction layer** with `MODE: 'local' | 'api'` switch for seamless Phase 2 migration
- **7 Pinia stores** for auth, user, cart, products, orders, UI, and kiosk state
- **Service composables** for auth, user, product, order, payment, and currency
- **TypeScript** throughout with shared types and constants
- **Security headers** (CSP, X-Frame-Options, HSTS)
- **Input sanitization** and XSS prevention

## Demo Credentials

All mock users have PIN: **1234**

Staff access: Long-press "Cafetines Meriandes" logo → PIN: **9999**

## Technology Stack

- **Framework**: Nuxt 3.21.6 + Vue 3.5.34
- **State**: Pinia 2.3.1
- **Styling**: Tailwind CSS 3.x with CSS variables for theming
- **i18n**: @nuxtjs/i18n 8.x
- **Utilities**: VueUse 10.x
- **Auth**: bcryptjs for PIN hashing
- **Build**: pnpm

## Screens

1. **Idle Screen** - Welcome with daily specials carousel, clock, cafeteria hours
2. **Language Selector** - 4-language grid
3. **Face Scan** - Camera preview with face detection overlay or simulation mode
4. **PIN Entry** - Touch-friendly keypad with visual feedback
5. **Home Dashboard** - User profile, balance, quick actions, daily specials
6. **Menu Browser** - Product grid with search, categories, dietary filters
7. **Product Detail** - Full info, nutrition, allergens, portions, customizations
8. **Cart** - Side panel with items, totals, nutrition summary
9. **Checkout** - Order review + PIN re-verification
10. **Receipt** - Order confirmation, rating, print option
11. **Account** - Balance, transactions, accessibility settings
12. **Admin Panel** - Sales stats, low stock, pending orders, account unlock

## Team

- **Developers**: xdfkenny, nocringe
- **Institution**: Colegio Internacional de Caracas
