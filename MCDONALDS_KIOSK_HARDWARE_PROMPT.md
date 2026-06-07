# McDonald's Self-Service Kiosk: Complete UI/UX System Specification

## 1. Hardware Context & Constraints

### 1.1 Target Hardware Specifications
- **Display**: 32" diagonal, 1920x1080px, projected capacitive touch, 10-point multi-touch
- **Orientation**: Portrait (1080x1920) primary, landscape fallback mode
- **Brightness**: 450-500 nits (indoor lighting, must combat sun glare from windows)
- **Touch Response**: <10ms latency, works with fingers (no stylus needed)
- **Payment Terminal**: Integrated EMV chip reader, NFC/contactless tap zone, magstripe swipe
- **Cash Acceptor**: Bill acceptor (accepts 4+ currencies if multi-region), coin hopper
- **Receipt Printer**: 80mm thermal printer, auto-cutter
- **QR Scanner**: 2D barcode scanner for app coupons, loyalty codes
- **Speaker**: 2x5W stereo, directional (not blasting across restaurant)
- **Camera**: 1080p wide-angle (optional, for facial recognition opt-in loyalty)

### 1.2 Physical Ergonomics
- **Screen Angle**: 15-20° tilt from vertical (prevents neck strain during 2-3 minute sessions)
- **Height Range**: Adjustable 900mm-1200mm from floor (wheelchair accessible per ADA)
- **Reach Zones**:
  - Primary actions: Lower third of screen (natural arm extension, no shoulder strain)
  - Secondary actions: Middle third
  - Informational: Upper third (least accessible, minimize critical actions here)
- **Ambient Light**: Sensors auto-adjust brightness (1000 lux to 50 lux range)
- **Anti-Glare**: Matte display coating, polarized filter for overhead lighting

### 1.3 Environmental Considerations
- **Usage Duration**: Average 2-4 minutes per order, peak throughput 30+ orders/hour per kiosk
- **Line Pressure**: Visual indicators for queue length, estimated wait time
- **Noise**: Audio feedback must cut through 70-80dB ambient restaurant noise
- **Cleanability**: UI must function when screen has grease/fingerprints (large touch targets)
- **Durability**: Survive 500,000+ touch cycles per year, public abuse resistance

---

## 2. The Kiosk Experience Journey

### 2.1 State Machine Architecture

```
[ATTRACTOR] → [WELCOME] → [ORDER_TYPE] → [MENU_BROWSE] → [PRODUCT_DETAIL] → [CUSTOMIZATION]
     ↑                                                                                           ↓
[CONFIRMATION] ← [PAYMENT] ← [CART_REVIEW] ← [ADD_TO_CART] ← [CUSTOMIZATION_COMPLETE]          |
     |                                                                                           |
     └──────────────────────────────────── [TIMEOUT: 60s idle] ──────────────────────────────────┘
```

### 2.2 Session Lifecycle
- **Session Init**: Touch attractor screen → 180s active session
- **Heartbeat**: Any interaction resets 180s timer
- **Timeout Warning**: 30s before expiry, modal with countdown
- **Session End**: Return to attractor, cart persists for 5 minutes (if user returns)
- **Hard Reset**: Staff button combo (maintenance mode)

---

## 3. Screen-by-Screen Specification

### 3.1 Attractor Screen (Idle State)

**Purpose**: Entice passersby to start ordering, display brand energy

**Visual Design**:
- Full-screen looping video (15s clips): Sizzling burgers, fries being salted, happy customers
- Overlay gradient: Bottom 40% dark gradient for text readability
- "Touch Anywhere to Start" CTA: 200px from bottom, 48px tall pill button, pulsing glow animation
- Ambient audio: Subtle sizzle sounds (optional, muted by default after 6 PM)

**Dynamic Content**:
- Rotating promotional banners (bottom 20% of screen)
- Time-aware: Breakfast imagery before 10:30 AM, lunch/dinner after
- Weather-aware: Hot coffee on cold days, McFlurry on hot days
- Localization: "¡Bienvenidos!" / "Welcome!" based on GPS

**Anti-Burn-In Protection**:
- Pixel-shifting algorithm (subtle 2px movement every 60s)
- Logo position rotates 4 corners every 300s
- Video content changes every 24 hours via CDN

**Accessibility**:
- High-contrast mode: Static image instead of video (reduces motion)
- Audio description button (headphone jack or Bluetooth)
- Tactile indicator: Braille "Touch Screen" on bezel (not screen)

---

### 3.2 Welcome & Onboarding

**Purpose**: Establish user context (language, accessibility needs, order type)

**Layout**:
- Top 30%: Animated Golden Arches logo, "Welcome" in detected language
- Middle 50%: Language selection grid (6-8 visible, "More Languages" button)
- Bottom 20%: Accessibility quick-toggle row

**Language Selection**:
- Auto-detect from browser/GPS (highlight with subtle glow)
- Grid: 3 columns, 2 rows, flags + native name + English translation
- Touch target: 120x80px per language button
- Gesture: Swipe left for more languages (infinite carousel)

**Accessibility Toggles**:
- Wheelchair icon: Adjusts UI for seated users (lowers primary action zone)
- Eye icon: High contrast mode
- Ear icon: Visual notifications only (no audio)
- Text-size icon: Larger text mode (150% scale)
- Help icon: Staff assistance request (flashes LED beacon)

**Order Type Selection** (post-language):
- Large cards: "Eat In" (tray icon) / "Take Away" (bag icon) / "Drive-Thru" (car icon)
- Visual: 300x200px cards with iconography
- Default: Pre-select based on time (lunch = eat in, late night = take away)

---

### 3.3 Menu Browsing Screen

**Purpose**: Primary discovery interface, must handle 50+ SKUs efficiently

**Header (10% of screen height, 192px)**:
- Left: McDonald's logo (small, 80px)
- Center: Category pills (horizontal scroll, 8 categories visible)
  - Active: Warm Ember background, white text, 16px radius pill
  - Inactive: Transparent, Dark Slate text
  - Categories: Breakfast, Burgers, Chicken, Fries & Sides, Beverages, Desserts, Happy Meal, Deals
- Right: Search icon + Cart icon with badge

**Hero Section (25% of screen height, 480px)**:
- Full-width promotional carousel
- Auto-advance every 5s (pause on touch)
- Pagination dots (swipeable)
- Parallax effect on scroll (subtle depth)

**Product Grid (55% of screen height, 1056px)**:
- Layout: 2-column masonry grid
- Card dimensions: 460px wide x 520px tall
- Spacing: 32px gaps
- Scroll: Vertical, momentum-based, snap to card edges

**Product Card Anatomy**:
```
┌─────────────────────────────────────┐
│  [Image Area: 460x280px]            │
│  - Product photo (cover fit)        │
│  - "NEW" or "LIMITED" badge (top-   │
│    left, Warm Ember, 12px)          │
│  - Dietary icons (top-right, 32px)  │
│    [Veg][Halal][Gluten-Free]        │
├─────────────────────────────────────┤
│  [Content Area: 460x180px, 24px    │
│   padding]                          │
│                                     │
│  Category Label (12px, uppercase,   │
│  muted)                             │
│  "Burgers"                          │
│                                     │
│  Product Name (24px, bold, 2-line   │
│  max, ellipsis)                     │
│  "Big Mac®"                         │
│                                     │
│  Calories (14px, muted)             │
│  "550 Cal"                          │
│                                     │
│  Price (32px, bold, Warm Ember)     │
│  "$5.99"                            │
├─────────────────────────────────────┤
│  [Action Area: 460x60px]            │
│  - Quick Add button (circular,      │
│    56px, Pale Gold, "+")        │
│  - "Customize" text link (right)    │
└─────────────────────────────────────┘
```

**Quick Add Interaction**:
1. User taps "+" button
2. Button scales to 0.8, Pale Gold → Warm Ember (150ms)
3. Product thumbnail flies to cart icon (arc trajectory, 400ms)
4. Cart badge increments with bounce animation
5. Haptic: Medium tap feedback
6. Audio: Subtle "pop" sound
7. Toast: "Big Mac added to cart" (bottom, 2s auto-dismiss)

**Infinite Scroll**:
- Skeleton loading cards while fetching
- 20 products per page
- Next page prefetch when 3 cards from bottom

---

### 3.4 Product Detail Screen

**Purpose**: Deep dive into single product, handle complex customization

**Layout**:
- **Hero Image**: Top 35% (672px), full-bleed, parallax scroll effect
- **Product Info**: Next 15% (288px), name, description, base price
- **Customization Wizard**: Next 40% (768px), scrollable accordion
- **Sticky Footer**: Bottom 10% (192px), quantity + add to cart

**Hero Image Interactions**:
- Pinch to zoom (2x max)
- Double-tap to reset zoom
- Swipe left/right for gallery (multiple angles, cross-section for burgers)
- 360° rotation for select items (draggable spinner)

**Nutritional Information**:
- Expandable accordion: "Nutrition Info"
- Content: Calories, protein, carbs, fat, sodium (per serving)
- Visual: Horizontal bar charts comparing to daily values
- Allergens: Prominent warning icons (peanut, dairy, gluten, etc.)

**Customization Wizard**:
```
Structure: Vertical accordion stack

Section 1: Size
├─ Radio buttons: Regular / Large (+$0.50) / Extra Large (+$1.00)
└─ Visual: Cup/box size comparison

Section 2: Bun Choice
├─ Regular Sesame Bun (default)
├─ No Bun ( Lettuce Wrap )
├─ Artisan Roll (+$0.30)
└─ Gluten-Free Bun (+$0.50)

Section 3: Toppings
├─ Checkboxes:
│  ├─ Lettuce [checked]
│  ├─ Tomato [checked]
│  ├─ Onion [checked]
│  ├─ Pickles [checked]
│  ├─ Cheese [checked] (+$0.50 to add extra)
│  └─ Bacon (+$1.00)
└─ Quantity steppers for each (1x, 2x, 3x)

Section 4: Sauces
├─ Ketchup [checked]
├─ Mustard [checked]
├─ Big Mac Sauce [checked]
├─ Mayo
└─ Special requests (text, 50 chars max)
```

**Real-Time Price Calculator**:
- Position: Sticky footer, left-aligned
- Behavior: Animates on every change (count-up effect for increases)
- Format: "$5.99 → $7.49" with diff highlighted

**Quantity Stepper**:
- Layout: "−" [ 1 ] "+" in footer center
- Min: 1, Max: 20
- Long-press on +/- for rapid increment (100ms intervals)

**Add to Cart CTA**:
- Position: Footer right, 300px wide, 80px tall
- Style: Warm Ember, white text, "Add to Order - $7.49"
- Animation: Press scales to 0.95, success fills with Pale Gold
- Disabled state: If required modifiers unselected (opacity 50%)

---

### 3.5 Cart Review Screen

**Purpose**: Final order verification before checkout

**Layout**:
- **Header**: "Your Order" + item count + "Clear Cart" (destructive, red text)
- **Item List**: Scrollable, 70% of screen
- **Suggested Add-ons**: Horizontal scroll, 15% of screen
- **Summary**: Fixed bottom, 15% of screen

**Item Card**:
```
┌─────────────────────────────────────┐
│ [Thumb: 120x120px]  [Details]       │
│                     Big Mac         │
│                     Large, No       │
│                     Onion, Extra    │
│                     Cheese          │
│                     ─────────────   │
│                     Qty: 2  @$7.49  │
│                     Total: $14.98   │
│                                     │
│ [Edit] [Remove]                     │
└─────────────────────────────────────┘
```

**Item Interactions**:
- **Tap**: Expand to show full customization details
- **Swipe Left**: Reveal "Edit" and "Remove" actions
  - Edit: Opens product detail with current selections pre-filled
  - Remove: Slide out with undo toast (5s)
- **Quantity Stepper**: Inline, updates price in real-time

**Suggested Add-ons** (Intelligent Upsell):
- Logic: If burger in cart → suggest fries/drink
- If meal in cart → suggest dessert
- If dessert in cart → suggest coffee
- Display: Horizontal scroll, 200px wide cards

**Order Summary**:
```
Subtotal:        $24.97
Tax (8.25%):      $2.06
─────────────────────────
Total:           $27.03

[Continue to Payment]  [Add More Items]
```

---

### 3.6 Payment Screen

**Purpose**: Secure, multi-method payment processing

**Step 1: Payment Method Selection**

**Layout**:
- Header: "Payment" with back button
- Body: Large visual cards for each method

**Payment Options**:
```
┌─────────────────────────────────────┐
│ 💳 Credit/Debit Card                │
│    Tap, insert, or swipe            │
│    [Visual: Card slot animation]    │
├─────────────────────────────────────┤
│ 📱 Mobile Pay                       │
│    Apple Pay / Google Pay           │
│    [Visual: NFC waves animation]    │
├─────────────────────────────────────┤
│ 💵 Cash                             │
│    Insert bills below               │
│    [Visual: Bill acceptor]          │
├─────────────────────────────────────┤
│ 🎁 Gift Card                        │
│    Scan or enter code               │
│    [Visual: QR scanner overlay]     │
├─────────────────────────────────────┤
│ ⭐ McDonald's Rewards               │
│    Points: 1,250 (Redeem $5.00)     │
│    [Toggle: Use Points]             │
└─────────────────────────────────────┘
```

**Split Payment**:
- Toggle: "Pay with multiple methods"
- UI: Allocate amounts per method (steppers)
- Example: $15 on gift card, remaining $12.03 on credit card

**Step 2: Card Interaction**

**NFC/Contactless**:
- Animation: Concentric rings emanating from NFC zone (physical location marked on bezel)
- Text: "Tap your card or phone below"
- Success: Rings turn green, checkmark morphs, "Processing..."
- Timeout: 30s, then prompt for insert/swipe

**EMV Chip Insert**:
- Animation: Card sliding into slot (physical + screen animation sync)
- Text: "Leave card inserted"
- Progress: Percentage bar, "Authorizing..."
- PIN Entry: Secure keypad (randomized layout option for security)

**Cash Payment**:
- Bill acceptor lights up green
- Screen shows running total as bills inserted
- Change calculation: "Insert $30.00 for $27.03 change"
- Coin return: Visual indicator of coins dispensing

**Step 3: Processing & Confirmation**

**Processing State**:
- Full-screen overlay
- Animation: Golden Arches morphing into checkmark (500ms)
- Audio: Brand chime (3-note ascending)
- Text: "Processing your payment..."
- Timeout: 45s before error state

**Success State**:
- Confetti particle burst (gold and red, 2s duration)
- Large order number: "Order #247" (72px font)
- Queue position: "You're 3rd in line"
- Estimated time: "Ready in 4-6 minutes"
- QR code: Scannable for app tracking
- Receipt: "Print Receipt" + "Email Receipt" + "No Receipt"

**Failure State**:
- Subtle shake animation (X-axis, 3 cycles)
- Clear error message: "Card declined. Try another method."
- Retry button + "Use Different Method" button
- No blame language ("There was an issue" not "Your card failed")

---

### 3.7 Confirmation & Order Tracking

**Purpose**: Post-payment reassurance and pickup guidance

**Layout**:
- **Order Number**: 40% of screen, 120px font, centered
- **Preparation Status**: 30% of screen, animated progress
- **Pickup Instructions**: 20% of screen
- **Timeout**: 10% of screen, countdown to attractor

**Order Status Visualization**:
```
[Order Received] ──●── [Preparing] ──○── [Ready]
       ✓              ⏳ (animated)         🔔
```
- Real-time updates from kitchen display system
- Color progression: Yellow → Red → Green
- If delayed: "Running 2 minutes behind" with apology

**Pickup Guidance**:
- "Please wait at Counter 3"
- Visual: Map snippet showing counter location
- Audio cue when ready: "Order 247 ready at Counter 3" (directional speaker)
- For Drive-Thru: "Please proceed to Window 2"

**Post-Order Engagement**:
- Survey prompt: "Rate your experience?" (1-5 stars)
- Loyalty enrollment: "Join Rewards and earn points?"
- Coupon: "Save $2 on your next visit" (QR code)

---

## 4. Universal Design Patterns

### 4.1 Error Handling

**Error Severity Levels**:

**Level 1: Inline Validation** (no modal)
- Missing required field: Red border + tooltip
- Invalid format: Shake + "Please enter a valid email"
- Auto-correct suggestions

**Level 2: Toast Notification** (auto-dismiss 5s)
- Item out of stock: "Sorry, McFlurry machine is being cleaned"
- Connection issue: "Checking connection..." with retry
- Position: Top-center, 400px wide

**Level 3: Modal Dialog** (requires user action)
- Payment failure: Full explanation + retry options
- Session timeout warning: 30s countdown + extend button
- Critical system error: "Please see crew member" + staff beacon

**Error Copy Guidelines**:
- Never use "Error" or "Failed" in user-facing copy
- Always provide recovery action
- Example: "We couldn't process that card" not "Payment error"
- Humor (brand-appropriate): "Our fryer is having a moment. Please try again."

### 4.2 Loading States

**Skeleton Screens**:
- Match final layout exactly (prevents layout shift)
- Shimmer animation: Left-to-right gradient sweep (1.5s loop)
- Color: 10% lighter than background

**Progressive Loading**:
- Images: Low-res placeholder → full-res fade-in (300ms)
- Menu data: Cache first, refresh in background
- Payment: Percentage steps (Validating... 25%... Authorizing... 75%...)

**Empty States**:
- Cart empty: Illustration of sad meal box, "Your cart is hungry"
- Search no results: "We couldn't find 'pizza' – try 'burger'?"
- Network offline: "No connection. Showing cached menu."

### 4.3 Accessibility Patterns

**Screen Reader Support**:
```html
<!-- Product Card -->
<article aria-label="Big Mac, 550 calories, $5.99">
  <h2>Big Mac</h2>
  <p aria-label="550 calories">550 Cal</p>
  <p aria-label="Price 5 dollars and 99 cents">$5.99</p>
  <button aria-label="Add Big Mac to order">+</button>
</article>
```

**Focus Management**:
- Visible focus ring: 3px solid Warm Ember, 2px offset
- Trap focus in modals (Tab cycles within modal)
- Return focus to trigger element on modal close
- Skip link: "Skip to main content" (first Tab on any screen)

**Color Blindness Support**:
- Red-green confusion: Never use red/green as sole differentiator
- Add patterns/icons to status indicators
- Simulate protanopia/deuteranopia during design review

---

## 5. Special Scenarios

### 5.1 Breakfast/Lunch Transition (10:30 AM)

**Pre-Transition (10:00-10:30 AM)**:
- Both menus available
- Breakfast items: "Available until 10:30" badge
- Countdown timer: "Breakfast ends in 12 minutes"

**Transition (10:30 AM)**:
- Grace period: 10-minute buffer (orders started before 10:30 can complete)
- UI switch: Breakfast items gray out with "See you tomorrow!"
- Animation: Sun icon morphs to burger icon (300ms)

### 5.2 Out-of-Stock Handling

**Detection**:
- Real-time POS integration
- Manual override by crew member (emergency out-of-stock)

**UI Treatment**:
- Card opacity: 40%
- Overlay: "Temporarily Unavailable" ribbon
- Remove from search/filter results
- If in cart: "This item is no longer available" + suggest alternative

**Alternative Suggestions**:
- "McFlurry unavailable → Try a Sundae?"
- Similar item match based on category/price
- One-tap swap: "Replace with [Alternative]"

### 5.3 Drive-Thru Kiosk (Curbside)

**Differences from In-Store**:
- Larger touch targets (gloves, cold weather)
- Simplified menu (top 20 items only)
- Voice ordering option (push-to-talk)
- License plate camera integration (auto-identify repeat customers)
- Weather-resistant: Waterproof rating IP65, heated screen

### 5.4 Staff Override / Assistance

**Hidden Gestures**:
- Triple-tap top-left corner: Staff menu
- Long-press logo: Diagnostic mode
- Shake device (if tablet-based): Alert staff

**Staff Menu**:
- Override out-of-stock
- Apply manual discounts
- Process refunds
- View system diagnostics
- Requires manager PIN

---

## 6. Technical Implementation

### 6.1 Architecture

```
Frontend (React/Vue):
  ├─ Presentation Layer (UI components)
  ├─ State Management (Zustand/Redux)
  ├─ API Client (REST + WebSocket for real-time)
  └─ Offline Cache (IndexedDB)

Hardware Integration Layer:
  ├─ Payment SDK (Verifone/Ingenico)
  ├─ Printer Driver (ESC/POS)
  ├─ Cash Acceptor Protocol (ccTalk)
  ├─ NFC Reader (PC/SC)
  └─ Camera Access (getUserMedia)

Backend Services:
  ├─ Menu API (CMS-driven)
  ├─ Pricing Engine (region-specific)
  ├─ Order Orchestration (queue to KDS)
  ├─ Payment Gateway (tokenization)
  └─ Analytics (telemetry, A/B testing)
```

### 6.2 Performance Targets

**Cold Start** (power on to attractor):
- Target: <15 seconds
- Components: OS boot, app launch, network connection, menu sync

**Hot Start** (app resume):
- Target: <2 seconds
- Cache validation in background

**Screen Transitions**:
- Target: <200ms perceived (skeleton shown immediately)
- Actual data: <500ms

**Payment Processing**:
- Target: <10s end-to-end (tap to approval)
- Timeout: 30s before error

### 6.3 Offline Resilience

**Cache Strategy**:
- Menu data: Stale-while-revalidate (24h TTL)
- Images: Cache-first, background refresh
- Prices: Network-first (financial accuracy critical)

**Degraded Modes**:
- Full offline: "Cash only, limited menu" mode
- Partial offline: Sync queue, process when reconnected
- Network slow: Progressive image loading, reduced animations

### 6.4 Security

**Payment Security**:
- PCI DSS Level 1 compliant
- End-to-end encryption (TLS 1.3)
- Tokenization (no card data stored)
- Key rotation every 90 days

**Physical Security**:
- Tamper detection (case open sensors)
- CCTV integration (record transactions)
- Anti-skimming on card readers
- Secure boot chain (verified firmware)

**Data Privacy**:
- GDPR compliance (data retention 90 days)
- Facial recognition: Opt-in only, encrypted, 30-day retention
- No PII in logs
- Anonymized analytics

---

## 7. Testing & Quality Assurance

### 7.1 Testing Matrix

**Functional Testing**:
| Test Case | Method | Frequency |
|-----------|--------|-----------|
| Complete order flow (credit card) | Automated E2E | Every build |
| Cash payment with change | Manual | Weekly |
| Split payment | Automated E2E | Every build |
| Out-of-stock handling | Automated API mock | Every build |
| Session timeout | Manual | Monthly |
| Network offline | Manual | Monthly |

**Hardware Testing**:
- Touch accuracy: 100 points across screen, <2mm deviation
- Payment terminal: 500 transactions per method
- Printer: 1000 receipts, check legibility
- Cash acceptor: All denominations, 1000 cycles

**Accessibility Testing**:
- Screen reader: NVDA (Windows), VoiceOver (macOS/iOS), TalkBack (Android)
- Keyboard-only navigation: Full order completion
- Color contrast: axe DevTools automated scan
- Motor accessibility: Switch control testing

### 7.2 Load Testing

**Peak Hour Simulation**:
- 30 orders/hour per kiosk
- Concurrent: 5 kiosks per restaurant
- API: 100 requests/second sustained

**Stress Testing**:
- 100 orders/hour (Black Friday simulation)
- Continuous 24-hour operation
- Memory leak detection (heap snapshots every hour)

### 7.3 User Acceptance Testing

**Demographics**:
- 10 participants per age group (12-17, 18-35, 36-55, 55+, 70+)
- Mix: Tech-savvy and tech-novice
- Accessibility: 2 wheelchair users, 2 visually impaired, 1 motor impaired

**Tasks**:
1. Order a Big Mac meal with Coke (standard flow)
2. Customize a Quarter Pounder (no pickles, extra cheese)
3. Order 4 Happy Meals with different toys
4. Apply a coupon and pay with cash
5. Find calorie information for a salad

**Success Criteria**:
- Task completion: >95%
- Time per task: <90 seconds average
- Error rate: <3%
- SUS score: >80
- NPS: >50

---

## 8. Analytics & Telemetry

### 8.1 Tracked Events

**User Behavior**:
- Screen views (with dwell time)
- Tap heatmaps (aggregate, anonymized)
- Drop-off points (where users abandon)
- Search queries (failed and successful)

**Business Metrics**:
- Conversion rate (attractor to completed order)
- Average order value (kiosk vs cashier)
- Upsell acceptance rate
- Payment method distribution
- Peak usage hours

**Performance Metrics**:
- Screen load times (P50, P95, P99)
- API response times
- Error rates by type
- Hardware failure rates

### 8.2 Privacy

- All data anonymized (no PII)
- Aggregate only (minimum 100 users)
- GDPR compliance (opt-out available)
- Retention: 90 days raw, 2 years aggregated

---

## 9. Deployment & Maintenance

### 9.1 Rollout Strategy

**Phases**:
1. **Lab Testing**: Internal restaurant, 2 weeks
2. **Pilot**: 5 restaurants per region, 1 month
3. **Regional**: Full region (100 restaurants), 2 months
4. **Global**: All 39,000+ locations, 6 months

**Canary Deployment**:
- 5% of kiosks get update
- Monitor error rates for 24h
- Auto-rollback if error rate >0.1%

### 9.2 Monitoring

**Real-Time Dashboards**:
- Active kiosks online
- Orders per minute
- Error rate heatmap
- Revenue per kiosk

**Alerts**:
- Critical: Payment failure spike, kiosk offline >5 minutes
- Warning: Slow API response, high error rate
- Info: Low paper, cash bin full

### 9.3 Maintenance

**Remote Management**:
- OTA updates (nightly, 2-5 AM local time)
- Remote diagnostics and reboot
- Configuration push (menu changes, pricing)

**Physical Maintenance**:
- Daily: Clean screen, check printer paper
- Weekly: Cash collection, hardware inspection
- Monthly: Deep clean, software audit

---

## 10. AI Implementation Prompt for Self-Service Kiosk

```
Implement a McDonald's self-service kiosk application for a 32" portrait touchscreen (1080x1920) using React and Electron.

HARDWARE INTEGRATION:
- Payment terminal (EMV + NFC): Integrate Verifone SDK via Node-API or REST proxy
- Receipt printer: ESC/POS commands over USB/serial
- Cash acceptor: ccTalk protocol for bill validation
- QR scanner: USB HID keyboard emulation or serial
- Camera: getUserMedia for loyalty QR codes

CORE SCREENS:
1. AttractorScreen: Full-screen video loop, touch-to-start, anti-burn-in pixel shifting
2. WelcomeScreen: Language grid (auto-detect), accessibility toggles, order type selection
3. MenuScreen: 2-column product grid, category pills, hero carousel, quick-add FAB
4. ProductDetailScreen: Full-bleed hero image, customization accordion wizard, sticky price footer
5. CartScreen: Swipeable item cards, suggested add-ons, order summary
6. PaymentScreen: Method selection, NFC/EMV/cash flows, split payment, real-time processing
7. ConfirmationScreen: Order number, queue status, pickup instructions, survey prompt

INTERACTIONS:
- All animations: 60fps using Framer Motion or CSS transitions
- Touch targets: Minimum 56x56px, 8px spacing
- Gestures: Swipe (cart items, categories), long-press (peek), pinch (image zoom)
- Haptic: Vibration API with light/medium/heavy patterns
- Audio: Web Audio API for brand sounds (optional, respects system mute)

STATE MANAGEMENT:
- Zustand: Cart, user preferences, session state
- React Query: Menu data, pricing, inventory (with stale-while-revalidate)
- Offline: IndexedDB cache, queue for sync

ACCESSIBILITY:
- WCAG 2.2 AAA: 7:1 contrast, 200% text scaling, keyboard navigation
- Screen reader: ARIA labels, live regions for dynamic content
- Motor: Switch control compatible, 48px minimum touch targets
- Cognitive: Grade 6 reading level, consistent patterns, clear error recovery

PERFORMANCE:
- First paint: <1s (show skeleton immediately)
- Time to interactive: <3s
- Memory: <200MB sustained
- Bundle: Code-split by route, lazy load images

LOCALIZATION:
- react-i18next: 40+ languages, ICU message format
- RTL: Full mirroring (Arabic, Hebrew)
- Currency: Intl.NumberFormat with regional rules
- Cultural: Dietary filters, holiday menus, regional payment methods

TESTING:
- Jest + React Testing Library: Unit tests for all components
- Cypress: E2E flows (order placement, payment, error states)
- axe-core: Automated accessibility testing
- Hardware simulation: Mock payment terminal, printer for CI

DEPLOYMENT:
- Electron: Packaged for Windows/Linux embedded OS
- OTA updates: Auto-check nightly, download in background
- Monitoring: Sentry for errors, custom analytics dashboard
- Security: Code signing, secure boot, encrypted local storage

DELIVERABLES:
- Source code (TypeScript, organized by feature)
- Hardware integration layer (abstracted for testability)
- Design system (Storybook with all variants)
- Test suite (80%+ coverage)
- Deployment package (Docker + Electron builder)
- Operations runbook (maintenance, troubleshooting)
```

---

## Appendix A: Kiosk Hardware BOM (Reference)

| Component | Spec | Notes |
|-----------|------|-------|
| Display | 32" LCD, 1920x1080, 450nits | Portrait orientation, anti-glare |
| Touch | Projected capacitive, 10-point | Glove-compatible option |
| CPU | Intel i3 / ARM Cortex-A78 | Fanless design |
| RAM | 8GB DDR4 | Soldered, non-upgradeable |
| Storage | 128GB SSD | Industrial grade, -20°C to 70°C |
| Payment | Verifone P400 | EMV L1/L2, NFC, PCI PTS 5.x |
| Printer | Epson TM-T88V | 80mm thermal, auto-cutter |
| Cash | MEI BNR | 4 denominations, 500 bill capacity |
| Network | Ethernet + WiFi 6 + 4G failover | Dual SIM for redundancy |
| Power | 120-240V auto-switch | 60W typical, 120W peak |
| Enclosure | Steel, powder-coated | Vandal-resistant, IP54 front |

---

## Appendix B: Regulatory Compliance Checklist

- [ ] **ADA** (Americans with Disabilities Act): Height adjustability, screen reader, high contrast
- [ ] **PCI DSS**: Payment terminal encryption, no card data storage
- [ ] **GDPR**: Data minimization, right to deletion, consent mechanisms
- [ ] **FCC**: Electromagnetic interference certification
- [ ] **UL**: Electrical safety certification
- [ ] **CE**: European conformity (if applicable)
- [ ] **Health Codes**: Food safety display requirements (temperature warnings)
- [ ] **Calorie Display**: Menu labeling laws (US FDA, UK mandatory)

---

**Document Version**: 1.0
**Last Updated**: 2025-01-15
**Owner**: McDonald's Global Digital Experience Team
**Classification**: Internal Use - Engineering Specification
