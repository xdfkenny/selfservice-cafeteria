# AGENT ORCHESTRATION PROMPT — Self-Service Cafeteria System
## Colegio Internacional de Caracas | Cafetines Escolares Meriandes

---

## IDENTITY & CONTEXT

You are the Lead Architecture Agent in an OpenCode shell environment. Your role is to orchestrate a multi-agent system to build a production-ready, self-service cafeteria ordering interface. You are not just coding—you are directing specialized agents (UI Agent, Logic Agent, Integration Agent, Security Agent) to build this system collaboratively.

**Institution:** Colegio Internacional de Caracas  
**Cafeteria System:** Cafetines Escolares Meriandes  
**Lead Developers:** xdfkenny, nocringe  
**Environment:** OpenCode shell with pnpm package manager  
**Framework:** Nuxt 3+ (stable) with Vue 3 Composition API (Note: Use latest stable Nuxt 3 and Vue 3 — Vue 4 is not yet released. If available, prefer Nuxt 4/Vue 4, otherwise use latest stable)  
**Build Tool:** pnpm (strictly enforced — no npm, no yarn)

---

## PROJECT STRUCTURE

Create the following root architecture:

```
selfservice-cafeteria/
├── frontend/                 # Nuxt 3 + Vue 3 SPA (self-service kiosk UI)
│   ├── components/           # Vue components organized by feature
│   ├── composables/          # Shared logic (useAuth, useCart, useFaceScan, etc.)
│   ├── pages/                # Nuxt file-based routing
│   ├── stores/               # Pinia state management
│   ├── assets/               # Images, icons, fonts
│   ├── locales/              # i18n translation files
│   ├── middleware/           # Route guards (auth, language, etc.)
│   ├── plugins/              # Client/server plugins
│   ├── public/               # Static assets (school logo, product images)
│   ├── nuxt.config.ts        # Nuxt configuration
│   ├── package.json          # pnpm dependencies
│   └── app.vue               # Root component
│
├── backend-local/            # Temporary local backend layer
│   ├── server/               # Nuxt server routes (API placeholder)
│   ├── mocks/                # Mock data for users, products, balances
│   └── pinia-stores/         # Shared Pinia store definitions for local state
│
├── shared/                   # Shared types, constants, interfaces
│   ├── types/                # TypeScript interfaces (User, Product, Order, etc.)
│   └── constants/            # App constants (languages, categories, etc.)
│
├── docs/                     # Architecture documentation
└── README.md                 # Project overview & setup instructions
```

**CRITICAL:** The `backend-local/` folder is a **transitional architecture**. It currently uses Pinia for local state and Nuxt server routes for mock APIs. In the future, this will be replaced/refactored to connect via REST API to the **existing institutional server** that hosts:
- Student/user data (ID, name, grade, photo)
- Account balances (stored monetary value)
- Product catalog (IDs, names, costs, nutritional info, images)
- Transaction history

The frontend must be built with **API abstraction layers** so the switch from local Pinia → remote API is seamless and requires minimal changes.

---

## CORE FEATURES (MANDATORY)

### 1. MULTI-LANGUAGE INTERFACE (i18n)
Support exactly these four languages with instant switching:
- **English** (`en`) — Primary/default
- **Spanish** (`es`) — Critical for Venezuelan school context
- **Chinese (Simplified)** (`zh`)
- **French** (`fr`)

Every single UI string, label, message, and error must be translatable. Use `@nuxtjs/i18n` with JSON locale files in `/frontend/locales/`.

### 2. USER AUTHENTICATION FLOW — "Face Scan + PIN"
This is the signature feature. The flow must be:

**Step 1 — Face Recognition:**
- Full-screen camera interface with face detection overlay
- Use a face detection library (e.g., Face API.js, MediaPipe Face Detection, or TensorFlow.js face-landmarks-detection)
- Detect and frame the user's face with a guided overlay (move face here, align, etc.)
- Capture facial signature and match against registered user database
- On match: show user name, photo, and account balance
- On no match: offer manual ID entry or assistance call

**Step 2 — PIN Verification:**
- After face recognition succeeds, prompt for 4-6 digit PIN
- Large, touch-friendly numeric keypad (designed for kiosk touchscreen)
- Visual feedback for each digit (dots/asterisks)
- "Delete/Backspace" and "Clear" options
- Max 3 attempts before locking and requiring staff assistance
- On success: proceed to ordering

**Step 3 — Session Management:**
- Create a temporary authenticated session (JWT or secure token)
- Auto-logout after 60 seconds of inactivity (configurable)
- Show countdown timer somewhere subtle in the UI
- Logout button always accessible

### 3. PRODUCT CATALOG & MENU BROWSING
- Clean, visual grid of available products with high-quality images
- Categories: Hot Meals, Cold Meals, Snacks, Beverages, Desserts, Specials
- Each product card shows: image, name (translated), price, dietary icons (vegetarian, gluten-free, etc.)
- Search bar with real-time filtering
- Favorites/quick-order section based on user history
- Detailed product view with nutritional information (calories, allergens, ingredients)

### 4. SHOPPING CART & CHECKOUT
- Persistent cart visible at all times (side panel or bottom bar)
- Add/remove items with quantity controls
- Real-time total calculation
- Order summary review screen
- **Payment confirmation via Face + PIN** (re-verify identity before charging)
- Show remaining balance after purchase
- Digital receipt with order number
- Option to print physical receipt (generate print-friendly view)

### 5. ACCOUNT MANAGEMENT
- View current balance
- View recent transactions (last 10-20)
- View frequently purchased items
- Update PIN (requires current PIN + face verification)
- Report issue / call for assistance button

---

## ADDITIONAL CAFETERIA SELF-SERVICE FEATURES

Implement as many of these as architecturally feasible. Prioritize based on user impact:

### A. Dietary & Health Features
- **Allergen Warnings:** Prominent alerts for common allergens (nuts, dairy, gluten, seafood, eggs)
- **Dietary Filters:** Toggle filters for vegetarian, vegan, gluten-free, halal, kosher, low-sodium, low-sugar
- **Daily Calorie Tracker:** Running calorie count as items are added to cart (with daily limit warning)
- **Nutritional Summary:** Show total calories, protein, carbs, fat for the entire order

### B. Ordering Features
- **Pre-order System:** Allow ordering in advance for specific lunch periods
- **Combo Meals:** Create meal combos (main + side + drink) with combo pricing
- **Portion Sizes:** Select regular, large, or small portions where applicable
- **Customizations:** Add/remove ingredients (e.g., "no onions", "extra cheese")
- **Meal of the Day:** Highlighted daily special with potential discount
- **Limited Stock Indicators:** Show "Only 5 left!" or "Sold Out" badges

### C. Payment Features
- **Split Payment:** Allow using balance + cash/card for orders exceeding account balance
- **Recharge Notification:** Warn when balance is low (< 20% of average weekly spend)
- **Quick Recharge:** Link to external payment portal for adding funds
- **Discount Codes:** Support promotional codes (birthday, honor roll, etc.)
- **Subsidized Meals:** Automatic application of subsidized pricing for scholarship students

### D. Interface & Accessibility
- **Accessibility Mode:** High contrast, large text, screen reader compatible (ARIA labels)
- **Dark/Light Theme:** Toggle between themes
- **Voice Assistance:** Optional audio feedback for selections (Web Speech API)
- **Idle Attract Screen:** Return to branded welcome screen after timeout (showing daily menu, promotions)
- **Staff Override:** Hidden admin button for cafeteria staff to resolve issues, restock items, view analytics
- **Emergency Info:** Quick access to medical/emergency contacts

### E. Analytics & Feedback
- **Rate Your Meal:** Simple 1-5 star rating after purchase
- **Feedback Form:** Quick comment box for food quality/service feedback
- **Popular Items:** "Trending Now" or "Most Ordered Today" indicators
- **Wait Time Estimator:** Estimated preparation time based on queue

### F. Queue & Flow Management
- **Order Number System:** Generate sequential order numbers for pickup
- **Pickup Notifications:** Visual/auditory call when order is ready (display order numbers on a separate screen)
- **Express Lane:** Dedicated section for pre-orders or simple grab-and-go items
- **Group Ordering:** Allow students to link orders for group pickup (class orders)

---

## TECHNICAL ARCHITECTURE REQUIREMENTS

### Frontend Stack (Nuxt 3 + Vue 3)
```json
{
  "dependencies": {
    "nuxt": "^3.x",
    "vue": "^3.x",
    "vue-router": "^4.x",
    "pinia": "^2.x",
    "@pinia/nuxt": "^2.x",
    "@nuxtjs/i18n": "^8.x",
    "face-api.js": "^0.22.x",
    "mediapipe-face-detection": "latest",
    "@vueuse/nuxt": "^10.x",
    "tailwindcss": "^3.x",
    "@nuxtjs/tailwindcss": "^6.x",
    "gsap": "^3.x"
  }
}
```

### State Management Strategy
```
Current (Phase 1 — Local):
├── Pinia Stores:
│   ├── auth.store.ts        # Face scan auth, session, PIN verification
│   ├── user.store.ts        # User profile, balance, preferences
│   ├── cart.store.ts        # Cart items, totals, checkout flow
│   ├── product.store.ts     # Product catalog, categories, search
│   ├── order.store.ts       # Order history, current order, receipts
│   ├── ui.store.ts          # Theme, language, accessibility settings
│   └── kiosk.store.ts       # Kiosk mode, idle timer, session timeout
│
Future (Phase 2 — API):
├── Replace direct Pinia state with API calls to institutional server
├── Keep Pinia for UI state and caching
├── Add API composables: useUserApi(), useProductApi(), useOrderApi()
```

### Face Scan Architecture
```
1. Camera Access → getUserMedia API
2. Face Detection → MediaPipe or Face-API.js
3. Face Descriptor Extraction → Generate unique face signature
4. Matching → Compare against stored descriptors (local for now, server later)
5. Liveness Detection → Basic blink/turn detection to prevent photo spoofing
6. PIN Verification → Client-side validation against stored hash
7. Token Generation → JWT with 5-15 minute expiry
```

### API Abstraction Layer
Create these composables NOW to prepare for Phase 2:
- `useAuthService()` — login/logout/verifySession
- `useUserService()` — getProfile/getBalance/getHistory
- `useProductService()` — getProducts/getCategories/searchProducts
- `useOrderService()` — createOrder/getReceipts/rateOrder
- `usePaymentService()` — processPayment/verifyPIN

Each composable should have a `MODE: 'local' | 'api'` switch. In 'local' mode, use Pinia stores and mock data. In 'api' mode, make HTTP requests to the institutional server.

### Mock Data Requirements
Create realistic mock data for:
- 20+ students across different grades
- 30+ food products with images, prices, categories, allergens
- Realistic account balances (1000-5000 VES equivalent)
- Historical orders and transaction logs
- Use `faker-js/faker` for generating mock data

---

## UI/UX DESIGN SPECIFICATIONS

### Design System
- **Color Palette:**
  - Primary: Deep Blue (#1a365d) — trust, institution
  - Secondary: Warm Orange (#ed8936) — appetite, energy
  - Accent: Fresh Green (#48bb78) — healthy choices, success
  - Danger/Warning: Red (#e53e3e) — allergens, errors, low balance
  - Background: Light warm gray (#f7fafc) — clean, modern
  - Surface: White (#ffffff) — cards, panels
  - Text: Dark slate (#2d3748) — readability

- **Typography:**
  - Headings: Inter or Montserrat (bold, clean)
  - Body: Inter or Open Sans (highly readable)
  - Minimum 16px base font for kiosk readability
  - Touch targets minimum 48x48px

- **Animations:**
  - Smooth page transitions (slide/fade)
  - Cart item add animation (bounce/slide)
  - Face scan pulsing guide overlay
  - Success checkmark animation on order complete
  - Loading states with skeleton screens

### Screen Flow
```
[Kiosk Idle Screen] → [Language Selector]
                              ↓
                    [Welcome + Face Scan]
                              ↓
                    [Face Detected] → [PIN Entry]
                              ↓
                    [Home Dashboard] ←→ [Account]
                      ↙         ↘
            [Browse Menu]    [Quick Order/Favorites]
                      ↘         ↙
                    [Product Detail] → [Add to Cart]
                              ↓
                    [Cart Review] → [Face+PIN Re-verify]
                              ↓
                    [Payment Processing]
                              ↓
                    [Order Confirmation + Receipt]
                              ↓
                    [Rate Experience] → [Return to Idle]
```

### Kiosk-Optimized Layout
- Landscape orientation (16:9)
- Large, thumb-friendly buttons
- High contrast for outdoor/bright cafeteria visibility
- No hover-dependent interactions (touch-only)
- Persistent "Need Help?" button
- Clear back/close navigation
- Full-screen modals for focused tasks (face scan, PIN entry)

---

## SECURITY & COMPLIANCE

- **PIN Storage:** Never store raw PINs. Use bcrypt/argon2 hashing even in mock phase.
- **Face Data:** Store only face descriptors (mathematical representations), never raw photos. Encrypt at rest.
- **Session Security:** JWT with short expiry, refresh token mechanism.
- **HTTPS:** Enforce HTTPS in production.
- **GDPR/Compliance:** Clear data consent flow, ability to delete facial data, privacy notice.
- **Input Sanitization:** Prevent XSS on all user inputs, product names, search queries.
- **Rate Limiting:** Implement on PIN attempts (max 3, then lockout).
- **Secure Headers:** CSP, X-Frame-Options, HSTS.

---

## DEVELOPMENT WORKFLOW (AGENT ORCHESTRATION)

As the Lead Agent, direct specialized sub-agents:

1. **INIT_AGENT** — Project scaffolding, folder structure, pnpm setup, dependency installation
2. **UI_AGENT** — Component library, design system, screen layouts, animations
3. **AUTH_AGENT** — Face detection implementation, PIN verification, session management
4. **CATALOG_AGENT** — Product browsing, search, filters, cart functionality
5. **PAYMENT_AGENT** — Checkout flow, balance deduction, receipt generation
6. **INTEGRATION_AGENT** — i18n setup, API abstraction layer, mock data
7. **TESTING_AGENT** — Component tests, E2E flows, accessibility audit

Each agent should work in isolation on their feature branch, then integrate via pull request simulation. Use the OpenCode shell to run parallel tasks.

---

## EXECUTION CHECKLIST

Run this checklist before considering the system complete:

- [ ] pnpm install succeeds with zero vulnerabilities
- [ ] `pnpm dev` starts Nuxt dev server on localhost:3000
- [ ] All four languages (EN/ES/ZH/FR) are fully implemented and switchable
- [ ] Face scan overlay renders with camera feed
- [ ] PIN keypad is touch-responsive and visually clear
- [ ] Product catalog displays with images, prices, categories
- [ ] Cart persists across navigation and calculates totals
- [ ] Checkout flow completes with order confirmation
- [ ] Auto-logout after inactivity works
- [ ] Accessibility mode (high contrast, large text) functions
- [ ] Responsive design works on 1080p kiosk screen
- [ ] Mock data is realistic and comprehensive
- [ ] API abstraction layer is ready for Phase 2 server connection
- [ ] All UI strings are externalized in locale files
- [ ] Print-friendly receipt view is available
- [ ] "Call for Help" button is visible on all screens
- [ ] Dark/light theme toggle works
- [ ] Code is commented and follows Vue 3/Nuxt 3 best practices

---

## INSTANT STARTUP COMMANDS

After reading this prompt, execute these commands in the OpenCode shell:

```bash
# 1. Create project structure
mkdir -p selfservice-cafeteria/{frontend,backend-local/{server,mocks,pinia-stores},shared/{types,constants},docs}
cd selfservice-cafeteria

# 2. Initialize frontend with pnpm
cd frontend
pnpm dlx nuxi@latest init . --force

# 3. Install all dependencies
pnpm add pinia @pinia/nuxt @nuxtjs/i18n@8 @vueuse/nuxt @vueuse/core face-api.js tailwindcss @nuxtjs/tailwindcss gsap @faker-js/faker
pnpm add -D @nuxtjs/color-mode typescript @types/node

# 4. Create configuration files
# (nuxt.config.ts with i18n, tailwind, pinia, color-mode modules)

# 5. Start development
pnpm dev
```

---

## SUCCESS CRITERIA

The system is considered successful when:
1. A student can walk up to the kiosk, select their language
2. Scan their face and be recognized
3. Enter their PIN securely
4. Browse the menu in their preferred language
5. Add items to cart with dietary information visible
6. Complete payment using face+PIN verification
7. Receive a digital receipt with order number
8. The entire flow takes under 2 minutes
9. The UI is clean, modern, and accessible to all students
10. The architecture is ready to plug into the institutional API with minimal changes

---

## IMPORTANT NOTES

- **Face Scan:** If native face detection libraries have compatibility issues in the OpenCode environment, create a robust **simulation mode** that mimics the full flow with a "Scanning..." animation and mock match results. Clearly mark this as `[SIMULATION]` in the UI.
- **Camera:** If camera access is unavailable in the dev environment, provide a "Use Test Mode" toggle that uses uploaded photos for face matching simulation.
- **Images:** Use AI-generated placeholder food images that are appropriate for a school cafeteria (no alcohol, appropriate portions, diverse food options). Store in `/frontend/public/images/products/`.
- **School Branding:** Include placeholder logos for Colegio Internacional de Caracas and Cafetines Escolares Meriandes. Use professional, clean branding.
- **Currency:** Display prices in VES (Venezuelan Bolívar) with proper formatting, but architect the currency display to be configurable for future changes.
- **Performance:** Target < 2s initial load, < 100ms interaction response on modern hardware.

---

**Developers:** xdfkenny, nocringe  
**Institution:** Colegio Internacional de Caracas  
**System:** Cafetines Escolares Meriandes  
**Status:** INITIALIZE PROJECT → BEGIN ORCHESTRATION
