# UI/UX Working Roadmap

## Project
Self-service cafeteria kiosk for Colegio Internacional de Caracas.

## Purpose
This document records the current UI/UX direction for the project before implementation work begins.

The goal is to move the kiosk closer to the kind of transaction-first, high-clarity, high-confidence experience commonly seen in strong Chinese school, supermarket, and self-service terminal interfaces.

## Reference Sources Reviewed
- `report.md`
- `design-system/MASTER.md`
- `UI_UX_ENHANCEMENT_PROMPT.md`
- `AGENT_ORCHESTRATION_PROMPT.md`

## Primary Design Direction
We are optimizing for:
- Transaction-first UX, not marketing-first UI
- Touch-first interaction with large, deliberate controls
- Dense but readable layouts
- Clear totals, balance, and checkout state at all times
- Strong trust signals during face scan and payment
- Visible fallback options when biometric flow fails or is unavailable
- Calm, operational styling over playful or decorative styling

## Anti-Patterns To Avoid
We are not aiming for:
- Glass-heavy or glow-heavy surfaces
- Oversized hero layouts
- Decorative gradients as a main visual strategy
- Excessive confetti, celebration, or novelty motion
- Card stacks with weak hierarchy
- Hiding totals, steps, or fallback actions
- Wallet-app styling that feels too consumer-app-like

## Main Findings From Research
1. Trust matters more than novelty.
2. Face recognition must be explained through the interface, not assumed.
3. Payment amount must stay visible through verification and confirmation.
4. Users need explicit fallback paths such as student ID, PIN, or staff help.
5. The best kiosk interfaces feel operational, predictable, and fast to scan.
6. Each screen should have one clear primary action.

## Working North Star
The kiosk should feel like:
- A school-safe version of a Chinese supermarket self-checkout
- Fast, clear, and reliable
- Friendly enough for students
- Structured enough for repeated daily use

## Current Priority Order
We will improve the experience in this order:

1. Global shell and status visibility
2. Checkout trust and payment clarity
3. Face scan flow and fallback actions
4. Product card scanning speed and clarity
5. Menu screen operational layout
6. Idle screen redesign

## Phase 1: Quick Wins
These are the highest-impact changes with the lowest implementation risk.

### 1. Global Header -> Live Status Strip
Target file:
- `frontend/layouts/default.vue`

Planned changes:
- Replace the generic center label with live kiosk status
- Show current step or page context
- Show cart summary in a more terminal-like format
- Show user balance when authenticated
- Show session timer when active

Reason:
- This makes the whole app feel like a real terminal instead of a generic web layout.

### 2. Keep Totals Visible During Verification
Target file:
- `frontend/pages/checkout.vue`

Planned changes:
- Keep amount due visible while entering PIN
- Show item count and total together
- Show projected remaining balance before confirmation
- Make processing state specific to the payment being made

Reason:
- Hiding the payment amount during verification reduces trust.

### 3. Improve Face Scan Trust Signals
Target file:
- `frontend/components/organisms/FaceScanInterface.vue`

Planned changes:
- Add always-visible fallback actions
- Add clearer progress language
- Add a short trust/privacy reassurance message
- Show a clearer matched-user confirmation before PIN when possible
- Keep retry and failure states specific and helpful

Reason:
- Biometric flows only feel good when users understand what is happening.

### 4. Simplify Product Cards For Faster Scanning
Target file:
- `frontend/components/molecules/ProductCard.vue`

Planned changes:
- Make price more visually dominant
- Reduce description weight
- Use cleaner dietary/allergen indicators
- Keep stock status loud and easy to parse
- Make add-to-cart action feel stronger than decorative badges

Reason:
- Students should be able to scan a menu quickly and decide fast.

### 5. Make Menu Controls More Operational
Target file:
- `frontend/pages/menu.vue`

Planned changes:
- Clarify the menu header hierarchy
- Improve visibility of active search/filter state
- Keep cart summary feeling fixed and dependable
- Emphasize browse -> add -> checkout flow

Reason:
- The menu should feel like a working ordering surface, not a showcase page.

## Phase 2: High-Impact Redesign
These changes will define the stronger kiosk identity.

### 1. Redesign Idle Screen Into A Service Hub
Target file:
- `frontend/components/organisms/IdleScreen.vue`

Planned changes:
- Shift from centered promo-card feel to terminal start screen
- Keep school branding strong
- Keep language selection immediate
- Add primary start action plus alternate sign-in/help paths
- Surface useful school/cafeteria information in structured bands

### 2. Make Authentication A Guided Step Flow
Target files:
- `frontend/components/organisms/FaceScanInterface.vue`
- `frontend/pages/auth.vue`
- related auth components if needed

Planned changes:
- Separate identify -> confirm -> verify stages more clearly
- Make progress explicit
- Improve escape routes and recovery paths

### 3. Move Toward A Two-Zone Browse Layout
Target files:
- `frontend/pages/menu.vue`
- `frontend/components/organisms/ProductGrid.vue`
- `frontend/components/organisms/CartPanel.vue`

Planned changes:
- Dense browse area
- Persistent cart/summary zone
- Better visibility of totals, calories, and checkout state

### 4. Refine Success And Error States
Target files:
- `frontend/pages/checkout.vue`
- `frontend/pages/confirmation.vue`
- auth and helper components as needed

Planned changes:
- Shorter, clearer success messaging
- More exact failure explanations
- Immediate next-step actions

## Phase 3: Polish
These improvements happen after the structure is right.

### Motion
- Press feedback
- Cart pulse/badge feedback
- Better scan progress animation
- Short, respectful success animations

### Accessibility
- Stronger contrast validation
- Better focus states
- Large text mode review
- Audio/voice assistance review

### Cafeteria-Specific Intelligence
- Low balance warning
- Allergen warnings near action points
- Most ordered today / quick reorder
- Combo and fast-pick suggestions

## File-By-File Working Notes

### `frontend/layouts/default.vue`
Desired outcome:
- Feels like a kiosk shell
- Status-rich, not decorative
- Better operational context

### `frontend/pages/checkout.vue`
Desired outcome:
- Feels trustworthy during payment
- Never loses the amount or balance context
- Makes success and failure easy to understand

### `frontend/components/organisms/FaceScanInterface.vue`
Desired outcome:
- Feels safe and guided
- Makes fallback paths obvious
- Reduces uncertainty during biometric steps

### `frontend/components/molecules/ProductCard.vue`
Desired outcome:
- Easier to scan in bulk
- Price, stock, and action are clearer
- Lower cognitive load

### `frontend/pages/menu.vue`
Desired outcome:
- Stronger ordering rhythm
- Better filter and cart awareness
- More retail-terminal feel

### `frontend/components/organisms/IdleScreen.vue`
Desired outcome:
- Strong first impression
- Less like a landing page
- More like a real service entry screen

## Source Weighting
For implementation decisions, use these priorities:

1. `design-system/MASTER.md`
2. `report.md`
3. `UI_UX_ENHANCEMENT_PROMPT.md`
4. `AGENT_ORCHESTRATION_PROMPT.md`

Reason:
- `MASTER.md` has the clearest direction for the target visual language.
- `report.md` has the best trust and usability insights.
- The old prompt files are useful, but some of their ideas are more demo-polish than kiosk clarity.

## Initial Implementation Scope
Before changing the entire app, start with:

1. `frontend/layouts/default.vue`
2. `frontend/pages/checkout.vue`
3. `frontend/components/organisms/FaceScanInterface.vue`

This is the fastest path to making the product feel more serious, reliable, and kiosk-native.

## Definition Of Done For The First UX Pass
The first pass is successful when:
- Users always see their cart/payment context
- Face scan flow feels guided and trustworthy
- Fallback actions are obvious
- Checkout feels more like a terminal than a generic form flow
- The UI is calmer, denser, and more operational

## Status
Current status:
- Research reviewed
- Direction agreed
- Roadmap recorded
- Implementation not started yet
