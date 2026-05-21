# UI/UX ENHANCEMENT PROMPT — Self-Service Cafeteria System
## Colegio Internacional de Caracas | Cafetines Escolares Meriandes
## Phase: UI/UX POLISH & COMPONENT RICHNESS

---

## MISSION

You are the **Lead UI/UX Enhancement Agent**. Your goal is to elevate the self-service cafeteria kiosk from "functional" to "delightful, accessible, and institution-grade." You will orchestrate specialized agents to integrate the best open-source Vue 3 / Nuxt 3 ecosystem libraries, implement a cohesive design system, and create a kiosk experience that feels like a native application.

**Developers:** xdfkenny, nocringe  
**Institution:** Colegio Internacional de Caracas  
**System:** Cafetines Escolares Meriandes  
**Environment:** OpenCode shell with pnpm  
**Framework:** Nuxt 3+ (stable) with Vue 3 Composition API

---

## DESIGN PHILOSOPHY

> **"A school cafeteria kiosk should feel as responsive and polished as an airport self-check-in or a modern banking ATM — but warmer, more colorful, and built for teenagers."**

### Core Principles
1. **Touch-First, Kiosk-Optimized** — Every interaction assumes a finger, not a mouse. Minimum 56x56px touch targets.
2. **Zero-Friction Flow** — Reduce cognitive load. Large visuals, minimal text, progressive disclosure.
3. **Delight in Details** — Micro-interactions, haptic feedback (visual), success celebrations, smooth transitions.
4. **Accessibility by Default** — WCAG 2.1 AA compliance, not an afterthought.
5. **Brand Cohesion** — Every library, color, animation, and icon must feel like it belongs to the same institutional family.

---

## LIBRARY ECOSYSTEM MAP

### 1. COMPONENT FRAMEWORK — Element Plus (Primary)
**Package:** `element-plus` + `@element-plus/icons-vue`
**Role:** Backbone UI component library for all form inputs, tables, dialogs, and data display.

**Why Element Plus:**
- Mature, enterprise-grade Vue 3 component library
- Excellent form validation (async-validator built-in)
- Beautiful, customizable theme system with CSS variables
- Built-in i18n support (crucial for our 4-language requirement)
- Touch-friendly defaults with size modifiers (`large` prop everywhere)
- Dark mode support out of the box

**Mandatory Implementations:**
```typescript
// plugins/element-plus.ts
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

// Use 'large' size globally for kiosk touch optimization
// Override CSS variables for brand colors
```

**Kiosk-Optimized Overrides:**
```css
/* assets/styles/element-kiosk.css */
:root {
  --el-color-primary: #1a365d;        /* Deep Blue */
  --el-color-success: #48bb78;        /* Fresh Green */
  --el-color-warning: #ed8936;        /* Warm Orange */
  --el-color-danger: #e53e3e;         /* Red */
  --el-border-radius-base: 12px;      /* Softer corners */
  --el-font-size-base: 18px;          /* Larger base for kiosk */
  --el-component-size-large: 64px;      /* Bigger inputs */
}
```

**Components to Use:**
- `el-button` (size="large", round for primary actions)
- `el-input` (PIN entry, search, with prefix/suffix icons)
- `el-dialog` (full-screen modal for face scan, product detail)
- `el-drawer` (cart panel from right, account panel from left)
- `el-card` (product cards with hover lift effect)
- `el-badge` (cart count, stock indicators)
- `el-tag` (dietary icons, allergens, categories)
- `el-steps` (checkout flow progress: Face → Cart → Verify → Done)
- `el-timeline` (transaction history)
- `el-table` (admin/staff views — with `el-table-v2` for virtual scrolling if needed)
- `el-empty` (no results, no favorites states with custom illustrations)
- `el-skeleton` (loading states for product images)
- `el-popover` / `el-tooltip` (allergen info, nutritional tooltips)
- `el-message` / `el-notification` (toast notifications for cart actions)
- `el-progress` (calorie tracker, daily limit bar)
- `el-segmented` (portion size selector: Small / Regular / Large)
- `el-check-tag` (dietary filter toggles)
- `el-statistic` (account balance display with animated count-up)
- `el-countdown` (session timeout timer)
- `el-carousel` / `el-carousel-item` (meal of the day, promotions)
- `el-rate` (meal rating 1-5 stars)
- `el-slider` (quick quantity selector)
- `el-switch` (theme toggle, accessibility mode toggle)
- `el-backtop` (return to top in long menus — hidden in kiosk mode)

---

### 2. LANGUAGE & LOCALIZATION ENHANCEMENT
**Packages:**
- `flag-icons` (CSS-only flag sprites)
- `circle-flags` (alternative: SVG circle flags)
- `@intlify/unplugin-vue-i18n` (better i18n compilation)

**Language Selector Component:**
```vue
<!-- components/LanguageSelector.vue -->
<template>
  <div class="language-selector">
    <button
      v-for="lang in languages"
      :key="lang.code"
      :class="['lang-btn', { active: current === lang.code }]"
      @click="setLanguage(lang.code)"
    >
      <span class="fi" :class="`fi-${lang.flag}`" />  <!-- flag-icons -->
      <span class="lang-label">{{ lang.nativeName }}</span>
      <span class="lang-code">{{ lang.code.toUpperCase() }}</span>
    </button>
  </div>
</template>
```

**Supported Languages with Flags:**
| Code | Flag | Native Name | Label |
|------|------|-------------|-------|
| `en` | `gb` / `us` | English | English |
| `es` | `ve` / `es` | Español | Spanish |
| `zh` | `cn` | 中文 | Chinese |
| `fr` | `fr` | Français | French |

**Implementation:**
- Install `flag-icons` and import `flag-icons/css/flag-icons.min.css`
- Create a `LanguageSelector` component that appears on idle screen and as a persistent floating button
- Flags should be circular (use CSS `border-radius: 50%; overflow: hidden` on the flag container)
- Active language gets a ring/border highlight in primary color
- Hover/press scales the flag slightly (1.1x)
- Include language name in native script AND Latin transliteration

---

### 3. ANIMATION & MICRO-INTERACTIONS
**Packages:**
- `gsap` (already in base) + `@gsap/vue` (GSAP plugin for Vue)
- `@vueuse/motion` (declarative motion, simpler than GSAP for basic stuff)
- `vue3-lottie` (After Effects animations as JSON)
- `canvas-confetti` (celebration effects)
- `animate.css` (utility animations)

**Mandatory Animations:**

#### A. Page & Component Transitions
```typescript
// composables/usePageTransition.ts
export const usePageTransition = () => {
  return {
    enter: (el: HTMLElement, done: () => void) => {
      gsap.fromTo(el, 
        { opacity: 0, y: 20, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'power2.out', onComplete: done }
      )
    },
    leave: (el: HTMLElement, done: () => void) => {
      gsap.to(el, { opacity: 0, y: -20, duration: 0.3, ease: 'power2.in', onComplete: done })
    }
  }
}
```

#### B. Cart Item Add Animation
- When item added: item image "flies" from product card to cart icon (FLIP animation with GSAP Flip plugin)
- Cart icon bounces (scale 1 → 1.3 → 1)
- Badge count pulses

#### C. Face Scan Overlay
- Pulsing ring around face detection box (CSS animation + GSAP)
- Scanning line moves top-to-bottom over face area (like a scanner)
- Success: green flash + checkmark lottie animation
- Failure: gentle shake + red pulse + "Try Again" lottie

#### D. PIN Entry
- Each digit press: button scales to 0.9 then 1.1 then 1 (spring physics via GSAP)
- Dot fill animation: scale 0 → 1 with elastic ease
- Success: all dots turn green, checkmark draws itself (SVG stroke animation)
- Error: dots shake horizontally, turn red briefly

#### E. Success Celebrations
- Order complete: `canvas-confetti` burst from center-bottom
- Colors: brand primary, secondary, accent
- Duration: 2 seconds
- Trigger: after payment confirmation, before receipt screen

#### F. Lottie Animations (JSON files in `/public/lottie/`)
- `face-scan.json` — scanning face animation for idle state
- `success-check.json` — green checkmark for verification success
- `empty-cart.json` — friendly illustration for empty cart
- `loading-dots.json` — elegant loading state
- `payment-processing.json` — card/cash flow animation
- `order-ready.json` — bell/notification animation

**Create or download these from LottieFiles:**
- Search "face scan" / "success" / "empty state" on lottiefiles.com
- Cache JSON files locally, do not hot-link

---

### 4. CAROUSELS & PRODUCT SHOWCASE
**Packages:**
- `swiper` (v11+) + `swiper/vue` (most powerful touch carousel)
- `vue3-carousel` (lighter alternative for simple cases)

**Implementations:**
- **Meal of the Day Hero:** Full-width Swiper with autoplay, parallax effect, CTA button
- **Favorites/Quick Order:** Horizontal Swiper with `slidesPerView: 'auto'`, centered slides, coverflow effect
- **Category Tabs:** Swiper with free-scroll for many categories
- **Product Detail Gallery:** Swiper thumbs (main image + thumbnail strip)

**Swiper Configuration (Kiosk-Optimized):**
```typescript
const kioskSwiperConfig = {
  touchRatio: 1.5,           // More sensitive for kiosk
  grabCursor: true,
  resistance: true,
  resistanceRatio: 0.5,
  speed: 600,                // Slower, more deliberate transitions
  autoplay: {
    delay: 5000,
    disableOnInteraction: true,
    pauseOnMouseEnter: false // Kiosk has no mouse
  }
}
```

---

### 5. ICON SYSTEM
**Packages:**
- `@element-plus/icons-vue` (primary, consistent with Element Plus)
- `@iconify/vue` (fallback for specialized icons not in Element Plus)
- `unplugin-icons` (auto-import SVG icons as Vue components)
- `@nuxt/icon` (Nuxt 3 native icon module)

**Icon Strategy:**
```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/icon'],
  icon: {
    componentName: 'NuxtIcon',
    size: '24px',
    class: 'icon',
    aliases: {
      'menu': 'ph:hamburger',
      'cart': 'ph:shopping-cart',
      'face': 'ph:scan',
      'pin': 'ph:password',
      'allergen-nuts': 'custom:nuts',  // Custom SVG
    }
  }
})
```

**Iconography Map:**
| Feature | Icon (Element Plus / Phosphor) |
|---------|-------------------------------|
| Face Scan | `Scan` / `ph:scan` |
| PIN | `Lock` / `ph:password` |
| Cart | `ShoppingCart` / `ph:shopping-cart` |
| Favorites | `Star` / `ph:star` |
| Search | `Search` / `ph:magnifying-glass` |
| Dietary Veg | `Food` / custom leaf SVG |
| Allergen | `Warning` / `ph:warning-circle` |
| Balance | `Wallet` / `ph:wallet` |
| History | `Clock` / `ph:clock-counter-clockwise` |
| Print | `Printer` / `ph:printer` |
| Help | `QuestionFilled` / `ph:question` |
| Dark Mode | `Moon` / `ph:moon` |
| Light Mode | `Sunny` / `ph:sun` |
| Accessibility | `View` / `ph:eye` |
| Logout | `SwitchButton` / `ph:sign-out` |
| Success | `CircleCheck` / `ph:check-circle` |
| Error | `CircleClose` / `ph:x-circle` |
| Back | `ArrowLeft` / `ph:arrow-left` |
| Language | `Globe` / `ph:globe` |
| Combo | `Dish` / `ph:bowl-food` |
| Pre-order | `Calendar` / `ph:calendar` |
| Express | `Zap` / `ph:lightning` |
| Group | `Users` / `ph:users` |
| Rate | `StarFilled` / `ph:star-fill` |
| Receipt | `Document` / `ph:receipt` |
| Sound On | `Bell` / `ph:speaker-high` |
| Sound Off | `Mute` / `ph:speaker-x` |

**Custom SVG Icons (create in `/assets/icons/`):**
- `allergen-nuts.svg`, `allergen-dairy.svg`, `allergen-gluten.svg`, `allergen-seafood.svg`, `allergen-eggs.svg`
- `dietary-vegetarian.svg`, `dietary-vegan.svg`, `dietary-halal.svg`, `dietary-kosher.svg`
- `ves-currency.svg` (Venezuelan Bolívar symbol)
- `school-logo.svg` (Colegio Internacional de Caracas placeholder)

---

### 6. NOTIFICATIONS & FEEDBACK
**Packages:**
- `vue-sonner` (modern toast library, beautiful defaults)
- `vue3-toastify` (alternative with more customization)

**Implementation:**
```typescript
// composables/useKioskToast.ts
import { toast } from 'vue-sonner'

export const useKioskToast = () => {
  const addToCart = (productName: string, quantity: number) => {
    toast.success(t('cart.itemAdded'), {
      description: `${productName} x${quantity}`,
      duration: 2000,
      icon: '🛒',
      position: 'top-center',  // Kiosk: always top-center for visibility
      style: {
        fontSize: '18px',
        padding: '20px',
        borderRadius: '16px'
      }
    })
  }

  const lowBalance = (balance: number) => {
    toast.warning(t('payment.lowBalance'), {
      description: t('payment.remaining', { amount: formatVES(balance) }),
      duration: 5000,
      icon: '⚠️',
      position: 'top-center'
    })
  }

  const sessionWarning = (seconds: number) => {
    toast.info(t('session.expiring'), {
      description: t('session.secondsRemaining', { seconds }),
      duration: 4000,
      icon: '⏱️',
      position: 'bottom-center'
    })
  }

  return { addToCart, lowBalance, sessionWarning }
}
```

**Toast Design:**
- Large, bold text (18px minimum)
- Centered position (top-center for actions, bottom-center for session)
- Colored left border matching toast type
- Auto-dismiss with progress bar
- No close button (kiosk users shouldn't need to manually dismiss)

---

### 7. PRINTING & RECEIPTS
**Packages:**
- `vue3-print-nb` (Vue 3 directive for print)
- `print-js` (programmatic printing)
- `qrcode.vue` (QR code generation for digital receipts)
- `jsbarcode` (barcode generation for order numbers)

**Receipt Implementation:**
```vue
<!-- components/ReceiptView.vue -->
<template>
  <div class="receipt-container" v-print="printOptions">
    <div class="receipt-header">
      <img src="/logo-school.png" class="receipt-logo" />
      <h2>{{ $t('receipt.title') }}</h2>
      <p>{{ institutionName }}</p>
    </div>

    <div class="receipt-qr">
      <qrcode-vue :value="receiptUrl" :size="120" level="H" />
      <p class="receipt-order-number">
        <jsbarcode :value="orderNumber" format="CODE128" />
      </p>
    </div>

    <!-- Order items, totals, timestamp -->

    <div class="receipt-footer">
      <p>{{ $t('receipt.thankYou') }}</p>
      <p class="receipt-date">{{ formattedDate }}</p>
    </div>
  </div>
</template>
```

**Print Styles:**
- `@media print` stylesheet optimized for 80mm thermal paper width
- Remove all UI chrome, backgrounds, shadows
- High contrast black text
- Large order number for easy reading
- QR code centered for digital archiving

---

### 8. AUDIO & VOICE FEEDBACK
**Packages:**
- `howler` (robust audio library, handles Web Audio API fallbacks)
- `tone` (synthesized sounds, no audio files needed)

**Sound Design (Tone.js synthesized — no external files):**
```typescript
// composables/useKioskAudio.ts
import * as Tone from 'tone'

export const useKioskAudio = () => {
  let isEnabled = true

  const playBeep = async () => {
    if (!isEnabled) return
    await Tone.start()
    const synth = new Tone.Synth().toDestination()
    synth.triggerAttackRelease('C5', '32n', undefined, 0.1)
  }

  const playSuccess = async () => {
    if (!isEnabled) return
    await Tone.start()
    const poly = new Tone.PolySynth().toDestination()
    poly.triggerAttackRelease(['C5', 'E5', 'G5'], '16n')
  }

  const playError = async () => {
    if (!isEnabled) return
    await Tone.start()
    const synth = new Tone.Synth({ oscillator: { type: 'sawtooth' } }).toDestination()
    synth.triggerAttackRelease('A2', '8n')
  }

  const playAddToCart = async () => {
    if (!isEnabled) return
    await Tone.start()
    const synth = new Tone.MembraneSynth().toDestination()
    synth.triggerAttackRelease('C2', '32n')
  }

  return { playBeep, playSuccess, playError, playAddToCart, isEnabled }
}
```

**Audio Events:**
- Button press: subtle "click" beep (C5, 32nd note, very quiet)
- Add to cart: soft "pop" (membrane synth)
- Face scan success: ascending triad (C-E-G)
- PIN correct: pleasant chime
- PIN error: low buzz
- Order complete: celebratory 4-note major arpeggio
- Session warning: gentle ping every 10 seconds in last minute

**Mute Toggle:** Speaker icon in top-right, persists in `ui.store.ts`

---

### 9. TOUCH & GESTURE OPTIMIZATION
**Packages:**
- `hammerjs` (gesture recognition)
- `vue3-touch-events` (Vue directive for touch)
- `@vueuse/gesture` (composable-based gestures)

**Implementations:**
```vue
<!-- Swipe to go back on all inner screens -->
<template>
  <div v-touch:swipe.left="goBack" class="swipe-container">
    <!-- Content -->
  </div>
</template>
```

**Gesture Map:**
| Gesture | Action | Screen |
|---------|--------|--------|
| Swipe Left | Go Back | Product Detail, Account, History |
| Swipe Right | Open Cart | Menu Browse |
| Swipe Up | Scroll Category | Menu Browse |
| Long Press | Show Details | Product Card (alternative to tap) |
| Double Tap | Add to Cart | Product Card (quick action) |
| Pinch | Zoom Image | Product Detail Image |

**Touch Feedback:**
- All buttons: `active:scale-95` transition (100ms)
- Cards: `active:shadow-lg active:translate-y-[-2px]`
- Ripple effect on touch (CSS `::after` pseudo-element animation)

---

### 10. IMAGE HANDLING & OPTIMIZATION
**Packages:**
- `@nuxt/image` (automatic image optimization)
- `vue-lazyload` (lazy loading for long product lists)

**Implementation:**
```vue
<!-- components/ProductCard.vue -->
<template>
  <div class="product-card">
    <NuxtImg
      :src="product.image"
      :alt="product.name"
      width="400"
      height="300"
      fit="cover"
      placeholder
      loading="lazy"
      format="webp"
      quality="85"
      class="product-image"
    />
  </div>
</template>
```

**Image Strategy:**
- All product images: 400x300px, WebP format, 85% quality
- Placeholder: blurred low-res version while loading (Element Plus skeleton)
- Error fallback: generic food icon if image fails to load
- Preload hero images for idle screen and meal of the day

---

### 11. SCROLLING & VIRTUALIZATION
**Packages:**
- `vue-virtual-scroller` (for very long product lists or transaction history)
- `el-table-v2` (Element Plus virtual table)

**Implementation:**
```vue
<RecycleScroller
  class="product-grid"
  :items="products"
  :item-size="320"
  key-field="id"
  v-slot="{ item }"
>
  <ProductCard :product="item" />
</RecycleScroller>
```

---

### 12. DATE, TIME & CALENDAR
**Packages:**
- `dayjs` (lightweight, already used by Element Plus)
- `vue3-date-time-picker` (if custom calendar needed beyond Element Plus)

**Implementation:**
```typescript
// plugins/dayjs.ts
import dayjs from 'dayjs'
import 'dayjs/locale/es'
import 'dayjs/locale/zh'
import 'dayjs/locale/fr'
import relativeTime from 'dayjs/plugin/relativeTime'
import localizedFormat from 'dayjs/plugin/localizedFormat'

dayjs.extend(relativeTime)
dayjs.extend(localizedFormat)

export default defineNuxtPlugin(() => {
  return { provide: { dayjs } }
})
```

**Usage:**
- Transaction timestamps: "Hace 2 horas" / "2 hours ago" / "2小时前" / "il y a 2 heures"
- Pre-order calendar: Element Plus `el-date-picker` with `type="datetime"`
- Session countdown: `el-countdown` with `dayjs` formatting

---

### 13. FORM VALIDATION ENHANCEMENT
**Packages:**
- `vee-validate` (form handling)
- `yup` / `zod` (schema validation)
- `v-phone-number-input` (if phone numbers needed for emergency)

**PIN Validation Schema:**
```typescript
import * as yup from 'yup'

const pinSchema = yup
  .string()
  .matches(/^\d{4,6}$/, t('validation.pinFormat'))
  .required(t('validation.pinRequired'))
```

---

### 14. FULLSCREEN & KIOSK MODE
**Packages:**
- `screenfull` (fullscreen API wrapper)

**Implementation:**
```typescript
// composables/useKioskMode.ts
import screenfull from 'screenfull'

export const useKioskMode = () => {
  const isFullscreen = ref(false)

  const enterKiosk = async () => {
    if (screenfull.isEnabled) {
      await screenfull.request(document.documentElement, { navigationUI: 'hide' })
      isFullscreen.value = true
    }
  }

  const exitKiosk = async () => {
    if (screenfull.isEnabled && screenfull.isFullscreen) {
      await screenfull.exit()
      isFullscreen.value = false
    }
  }

  // Auto-enter on idle screen after 3 seconds
  // Prevent exit without staff password (overlay "Staff Override" button)

  return { isFullscreen, enterKiosk, exitKiosk }
}
```

---

### 15. THEME & COLOR MODE
**Packages:**
- `@nuxtjs/color-mode` (already in base)
- `tailwindcss` (already in base)

**Theme System:**
```typescript
// stores/ui.store.ts
export const useUiStore = defineStore('ui', () => {
  const colorMode = useColorMode()
  const isHighContrast = ref(false)
  const isLargeText = ref(false)

  const toggleTheme = () => {
    colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
  }

  const toggleHighContrast = () => {
    isHighContrast.value = !isHighContrast.value
    document.documentElement.classList.toggle('high-contrast')
  }

  const toggleLargeText = () => {
    isLargeText.value = !isLargeText.value
    document.documentElement.classList.toggle('large-text')
  }

  return { colorMode, isHighContrast, isLargeText, toggleTheme, toggleHighContrast, toggleLargeText }
})
```

**CSS for Accessibility Modes:**
```css
/* High Contrast */
.high-contrast {
  --el-color-primary: #0000ff;
  --el-color-success: #008000;
  --el-color-warning: #ff8c00;
  --el-color-danger: #ff0000;
  --el-bg-color: #000000;
  --el-text-color-primary: #ffffff;
  --el-border-color: #ffffff;
}

/* Large Text */
.large-text {
  --el-font-size-base: 24px;
  --el-font-size-large: 28px;
  font-size: 24px;
}
.large-text .el-button {
  padding: 20px 32px;
  font-size: 24px;
}
```

---

### 16. QR CODES & BARCODES
**Packages:**
- `qrcode.vue` (Vue 3 QR component)
- `vue-barcode` (wrapper for JsBarcode)

**Usage:**
- Digital receipt QR: Links to `https://cafeteria.cic.edu/receipt/{orderId}`
- Order number barcode: CODE128 format for scanner at pickup counter
- Student ID backup: QR on student ID card for manual scan if face fails

---

### 17. CHARTS & ANALYTICS (Staff View)
**Packages:**
- `vue-chart-3` (Vue 3 wrapper for Chart.js)
- `chart.js` (v4+)

**Staff Dashboard Charts:**
- Line chart: Hourly sales volume
- Doughnut chart: Sales by category
- Bar chart: Popular items today
- Real-time updates every 30 seconds

---

### 18. MARQUEE / TICKER (Idle Screen)
**Packages:**
- `vue3-marquee` (smooth scrolling announcements)

**Implementation:**
```vue
<Vue3Marquee>
  <span v-for="announcement in announcements" :key="announcement.id" class="announcement-item">
    <el-tag :type="announcement.type">{{ announcement.text }}</el-tag>
    <span class="mx-8">•</span>
  </span>
</Vue3Marquee>
```

---

## COMPONENT ARCHITECTURE REFINEMENT

### Atomic Design Structure
```
components/
├── atoms/                    # Smallest, reusable
│   ├── KioskButton.vue       # Large, touch-friendly button with ripple
│   ├── KioskInput.vue        # Large input with clear button
│   ├── KioskIcon.vue         # Icon wrapper with size variants
│   ├── PriceTag.vue          # Formatted VES price with animation
│   ├── DietaryBadge.vue      # Small tag with icon (veg, gluten-free, etc.)
│   ├── AllergenAlert.vue     # Warning icon + label
│   ├── QuantityStepper.vue   # - [ 3 ] + with long-press repeat
│   ├── CountdownTimer.vue    # Session timeout with color change
│   ├── FlagIcon.vue          # Circular flag with active state
│   ├── LottieWrapper.vue     # Lazy-loaded lottie with fallback
│   └── SkeletonCard.vue      # Loading placeholder for product
│
├── molecules/                # Combinations of atoms
│   ├── ProductCard.vue       # Image + name + price + badges + quick-add
│   ├── CartItem.vue          # Thumbnail + details + qty + remove
│   ├── TransactionItem.vue   # Icon + description + amount + date
│   ├── PinDigit.vue          # Individual PIN dot with animation
│   ├── NutritionalRow.vue    # Label + value + progress bar
│   ├── LanguageOption.vue    # Flag + name + checkmark
│   └── OrderStatusBadge.vue  # Preparing / Ready / Picked Up
│
├── organisms/                # Complex UI sections
│   ├── FaceScanInterface.vue # Camera + overlay + guide + status
│   ├── PinKeypad.vue         # 3x4 grid + backspace + clear
│   ├── ProductGrid.vue       # Filter bar + virtualized grid
│   ├── CartPanel.vue         # Drawer with items + total + checkout
│   ├── CategoryNav.vue       # Horizontal scrollable tabs
│   ├── ReceiptView.vue       # Printable layout with QR
│   ├── OrderSummary.vue      # Step-by-step checkout review
│   ├── TransactionList.vue   # Timeline of recent purchases
│   ├── IdleScreen.vue        # Attract mode with marquee + daily menu
│   ├── StaffOverlay.vue      # Hidden admin panel (gesture-activated)
│   └── HelpModal.vue         # Emergency contacts + call staff
│
├── templates/                # Page-level layouts
│   ├── KioskLayout.vue       # Root layout with header + footer + slot
│   ├── AuthLayout.vue        # Face scan + PIN centered layout
│   ├── MenuLayout.vue        # Browse layout with persistent cart
│   └── CheckoutLayout.vue    # Focused, distraction-free checkout
│
└── pages/                    # Nuxt pages (thin wrappers)
    ├── index.vue             # Idle / Language select
    ├── auth.vue              # Face + PIN
    ├── menu.vue              # Browse + Cart
    ├── checkout.vue          # Review + Pay
    ├── confirmation.vue      # Success + Receipt
    └── account.vue           # Balance + History + Settings
```

---

## SCREEN-BY-SCREEN UX SPECIFICATIONS

### 1. Idle / Attract Screen
**Libraries:** `vue3-marquee`, `swiper`, `gsap`

- **Background:** Slow-moving gradient or subtle particle animation (brand colors)
- **Center:** Large school logo + "Cafetines Escolares Meriandes" title
- **Bottom:** Marquee with today's specials, announcements, weather
- **Language Selector:** 4 large circular flags at bottom-center, pulsing gently
- **Touch anywhere:** Fades to language selector if not already visible
- **Auto-cycle:** Every 30 seconds, Swiper slides between "Welcome", "Today's Menu", "How It Works"
- **Brightness:** Slightly dimmed to save screen life, brightens on proximity/touch (if sensor available)

### 2. Face Scan Screen
**Libraries:** `face-api.js` / `mediapipe`, `gsap`, `vue3-lottie`

- **Camera Feed:** Full-screen, mirrored for natural feel
- **Overlay:** Dark vignette with center cutout (face guide oval)
- **Guide Animation:** Pulsing oval + "Align your face here" text with i18n
- **Scanning State:** Lottie animation plays, horizontal scan line moves down face
- **Status Text:** "Looking for you..." → "Hold still..." → "Found!" (translated)
- **Success:** Green flash, face oval fills with success color, user photo + name slides up from bottom
- **No Match:** Gentle shake, "Not recognized" with options: "Try Again", "Enter ID", "Call Help"
- **Test Mode Toggle:** Hidden corner tap (5 taps) to switch to photo upload simulation

### 3. PIN Entry Screen
**Libraries:** `element-plus` (input), `gsap`, `vue3-lottie`

- **Header:** User photo (small circle) + "Welcome, [Name]"
- **PIN Display:** 6 large circles, filled left-to-right as digits entered
- **Keypad:** 3x4 grid, each button 80x80px minimum
  - Digits 1-9, 0, Backspace (⌫), Clear (C)
  - Buttons have strong shadows, press down 2px on active
  - Haptic visual: circle ripple from touch point
- **Error State:** PIN dots shake horizontally, turn red, error message below
- **Attempt Counter:** "Attempt 2 of 3" in subtle text
- **Lockout:** After 3 fails, screen shows "Please see cafeteria staff" with staff call button
- **Success:** Dots all turn green, lottie checkmark plays, auto-advance after 800ms

### 4. Menu Browse Screen
**Libraries:** `swiper`, `element-plus`, `vue3-lottie`, `vue-sonner`, `@vueuse/motion`

- **Header:** 
  - Left: User avatar (tap for account)
  - Center: Search bar (large, with voice input icon)
  - Right: Cart icon with badge + Language flag + Help button
- **Category Nav:** Horizontal Swiper with categories as chips
  - Hot Meals, Cold Meals, Snacks, Beverages, Desserts, Specials, Favorites
  - Active category has underline animation (sliding indicator)
- **Filter Bar:** 
  - Toggle chips: "Vegetarian", "Vegan", "Gluten-Free", "Halal", "Low Sodium"
  - "Meal of the Day" highlighted with star icon
- **Product Grid:** 
  - 2-column grid on kiosk (landscape)
  - Cards: Image (top 60%), info (bottom 40%)
  - Image has subtle zoom on hover (not needed for touch, but nice for mouse testing)
  - Quick-add button: "+" circle that expands to quantity stepper on tap
  - Dietary badges: Small colored dots with tooltips on long-press
  - Stock indicator: "Only 3 left!" in orange if low
  - Sold out: Grayscale overlay + "Sold Out" banner
- **Favorites Section:** Horizontal Swiper at top if user has favorites
- **Search:** Real-time filter with `el-input` + `Search` icon
  - No results: `el-empty` with friendly lottie + "Try different keywords"
- **Cart Preview:** Bottom bar showing item count + total + "Review Order" button
  - Swipe up to expand full cart drawer

### 5. Product Detail Modal
**Libraries:** `element-plus` (dialog), `swiper`, `gsap`

- **Trigger:** Tap on product card
- **Layout:** Full-screen `el-dialog` with no padding
- **Image Gallery:** Swiper with zoom/pinch on images
- **Info Section:**
  - Name (large, 28px)
  - Price (animated count-up if changed by portion size)
  - Description (scrollable if long)
  - Nutritional accordion: Calories, Protein, Carbs, Fat, Allergens
  - Allergen warnings: Red banner with `el-alert` type="error" if user has allergies
- **Portion Selector:** `el-segmented` — Small (-20%) / Regular / Large (+30%)
- **Customization:** Checkboxes for "No onions", "Extra cheese", etc.
- **Add to Cart:** Large sticky bottom button
  - On tap: button morphs into "Added ✓" for 1 second, confetti burst
  - Item image flies to cart icon (FLIP animation)

### 6. Cart Review Screen
**Libraries:** `element-plus` (drawer, table), `gsap`, `vue-sonner`

- **Layout:** `el-drawer` from right, 60% width, or full page on mobile
- **Items List:** 
  - Each item: thumbnail + name + portion + customizations + qty + price
  - Swipe left to remove (with undo toast)
  - Long-press to edit quantity
- **Order Summary:**
  - Subtotal
  - Discounts (combo, subsidized, promo code)
  - Tax (if applicable)
  - **Total** (large, bold, animated number)
- **Nutritional Summary:** 
  - Total calories for order
  - Progress bar toward daily limit (red if exceeded)
  - "This order contains: X protein, Y carbs, Z fat"
- **Actions:**
  - "Add More Items" (secondary)
  - "Proceed to Payment" (primary, large)
- **Empty State:** Lottie animation + "Your cart is empty" + "Browse Menu" button

### 7. Payment Verification Screen
**Libraries:** `element-plus`, `face-api.js`, `gsap`, `canvas-confetti`

- **Header:** "Confirm Your Order" + order summary (collapsed, expandable)
- **Step 1:** "Verify it's you" — Mini face scan (same component, smaller)
  - "Please look at the camera"
  - Quick scan (2 seconds max)
- **Step 2:** "Enter your PIN" — Same keypad component, but compact
- **Step 3:** Processing
  - `el-loading` fullscreen with custom spinner (school logo rotating)
  - "Processing your order..."
- **Step 4:** Success
  - Confetti burst (canvas-confetti)
  - Lottie success animation
  - "Order Confirmed!" + order number (large, 48px)
  - Remaining balance displayed
- **Receipt:** Auto-show digital receipt with QR code
  - "Print Receipt" button (triggers print.js)
  - "Done" button returns to idle after 15 seconds

### 8. Account / Profile Screen
**Libraries:** `element-plus`, `el-timeline`, `vue-chart-3`

- **Balance Card:** Large, prominent, with `el-statistic` count-up animation
  - Green if healthy, orange if < 20%, red if < 5%
- **Quick Actions:** Grid of buttons
  - View History, Favorites, Update PIN, Recharge, Dietary Preferences
- **Recent Transactions:** `el-timeline` with icons
  - Tap any transaction for full receipt
- **Frequently Purchased:** Horizontal list with "Quick Add" buttons
- **Settings:**
  - Theme toggle (light/dark)
  - Accessibility toggles (high contrast, large text, voice feedback)
  - Language switcher (flags)
  - PIN update (requires face + current PIN)

### 9. Staff / Admin Overlay
**Libraries:** `element-plus`, `vue-chart-3`, `el-table`

- **Activation:** Hidden gesture (3-finger triple-tap or corner swipe pattern)
- **PIN Required:** Staff PIN (different from student PINs)
- **Dashboard:**
  - Live sales chart (updates every 30s)
  - Current queue length
  - Low stock alerts
  - Active student sessions
- **Actions:**
  - Restock item (adjust inventory)
  - Resolve order issue (refund, reprint)
  - View analytics (export to CSV)
  - Emergency lock (pause all kiosks)
- **Exit:** Requires staff PIN again or auto-exit after 2 minutes

---

## INSTALLATION COMMAND

```bash
cd selfservice-cafeteria/frontend

# Core UI Framework
pnpm add element-plus @element-plus/icons-vue

# Language & Flags
pnpm add flag-icons

# Animation
pnpm add gsap @gsap/vue vue3-lottie canvas-confetti animate.css

# Touch & Gestures
pnpm add hammerjs vue3-touch-events

# Notifications
pnpm add vue-sonner

# Carousels
pnpm add swiper

# Printing & Codes
pnpm add vue3-print-nb print-js qrcode.vue jsbarcode

# Audio
pnpm add tone howler

# Image Optimization
pnpm add @nuxt/image

# Forms & Validation
pnpm add vee-validate yup

# Fullscreen
pnpm add screenfull

# Virtual Scrolling
pnpm add vue-virtual-scroller

# Charts (Staff View)
pnpm add chart.js vue-chart-3

# Marquee
pnpm add vue3-marquee

# Date Handling
pnpm add dayjs

# Icons (comprehensive set)
pnpm add @iconify/vue

# Nuxt Modules
pnpm add -D @nuxtjs/color-mode @nuxt/image @intlify/unplugin-vue-i18n
```

---

## NUXT CONFIGURATION UPDATE

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@nuxtjs/i18n',
    '@nuxtjs/tailwindcss',
    '@nuxtjs/color-mode',
    '@nuxt/image',
    '@vueuse/nuxt',
  ],

  css: [
    'element-plus/dist/index.css',
    'element-plus/theme-chalk/dark/css-vars.css',
    'flag-icons/css/flag-icons.min.css',
    'animate.css',
    '~/assets/styles/element-kiosk.css',
    '~/assets/styles/kiosk-global.css',
  ],

  i18n: {
    locales: [
      { code: 'en', iso: 'en-US', file: 'en.json', flag: 'us', name: 'English' },
      { code: 'es', iso: 'es-VE', file: 'es.json', flag: 've', name: 'Español' },
      { code: 'zh', iso: 'zh-CN', file: 'zh.json', flag: 'cn', name: '中文' },
      { code: 'fr', iso: 'fr-FR', file: 'fr.json', flag: 'fr', name: 'Français' },
    ],
    defaultLocale: 'en',
    lazy: true,
    langDir: 'locales/',
    strategy: 'no_prefix',
    detectBrowserLanguage: false, // Kiosk: explicit selection only
  },

  colorMode: {
    preference: 'light',
    fallback: 'light',
    classSuffix: '',
    storageKey: 'cic-kiosk-theme',
  },

  image: {
    quality: 85,
    format: ['webp', 'jpg'],
    screens: {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      xxl: 1536,
    },
  },

  app: {
    head: {
      title: 'Cafetines Escolares Meriandes',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no' },
        { name: 'theme-color', content: '#1a365d' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
      ],
    },
  },

  nitro: {
    preset: 'node-server',
  },

  compatibilityDate: '2026-05-20',
})
```

---

## GLOBAL STYLES

```css
/* assets/styles/kiosk-global.css */

/* Base */
html, body {
  font-family: 'Inter', 'Open Sans', system-ui, sans-serif;
  font-size: 18px;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  overscroll-behavior: none;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}

/* Touch Optimization */
button, a, [role="button"] {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

button:active, .btn-active {
  transform: scale(0.96);
  transition: transform 0.1s ease;
}

/* Ripple Effect */
.ripple {
  position: relative;
  overflow: hidden;
}
.ripple::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  background: rgba(255,255,255,0.3);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: width 0.3s, height 0.3s;
}
.ripple:active::after {
  width: 200%;
  height: 200%;
}

/* Kiosk Layout */
.kiosk-layout {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color-page, #f7fafc);
}

/* Print Styles */
@media print {
  .no-print { display: none !important; }
  body { background: white !important; }
}

/* Scrollbar (minimal, kiosk-appropriate) */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #cbd5e0; border-radius: 3px; }

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## AGENT ORCHESTRATION FOR UI/UX PHASE

### UI_AGENT_2 — Component Polish
**Scope:** Implement all atom/molecule/organism components with Element Plus + animations
**Deliverables:**
- All atomic components in `/components/atoms/`
- All molecular components in `/components/molecules/`
- All organism components in `/components/organisms/`
- Storybook-style demo page at `/demo/components`

### ANIMATION_AGENT
**Scope:** GSAP timelines, Lottie integration, confetti, page transitions
**Deliverables:**
- `/composables/useAnimations.ts` — reusable animation functions
- `/composables/usePageTransition.ts` — route transitions
- `/public/lottie/` — all JSON animation files
- `/assets/styles/animations.css` — CSS keyframe utilities

### TOUCH_AGENT
**Scope:** Touch gestures, kiosk mode, fullscreen, haptic visual feedback
**Deliverables:**
- `/composables/useKioskMode.ts`
- `/composables/useTouchGestures.ts`
- `/composables/useHapticFeedback.ts` (visual only)
- Touch-optimized overrides for all interactive elements

### AUDIO_AGENT
**Scope:** Tone.js synthesized audio, mute toggles, Web Speech API for voice assistance
**Deliverables:**
- `/composables/useKioskAudio.ts`
- `/composables/useVoiceAssistance.ts` (TTS for selections)
- Audio settings in UI store

### THEME_AGENT
**Scope:** Dark/light mode, high contrast, large text, color system
**Deliverables:**
- Complete Element Plus theme override CSS
- Dark mode variables
- High contrast mode
- Large text mode
- Theme toggle component

### INTEGRATION_AGENT_2
**Scope:** Install all new packages, update nuxt.config.ts, ensure no conflicts
**Deliverables:**
- Updated `package.json` with all new dependencies
- Updated `nuxt.config.ts`
- Global CSS imports
- Type declarations for new packages

---

## SUCCESS CRITERIA FOR UI/UX PHASE

- [ ] `pnpm install` succeeds with all new libraries
- [ ] `pnpm dev` starts without errors
- [ ] Element Plus components render with brand colors
- [ ] Language flags display correctly (circular, active state)
- [ ] All 4 languages fully render all UI strings
- [ ] Face scan overlay has pulsing guide + scanning line animation
- [ ] PIN keypad buttons have ripple + press animation
- [ ] Product cards have hover/touch lift effect
- [ ] Cart item add triggers fly animation + toast notification
- [ ] Order success triggers confetti + lottie checkmark
- [ ] Swiper carousels work smoothly with touch
- [ ] QR code generates on receipt
- [ ] Barcode generates for order number
- [ ] Print view is optimized for 80mm paper
- [ ] Dark mode toggle works across all screens
- [ ] High contrast mode passes WCAG AAA
- [ ] Large text mode increases all touch targets proportionally
- [ ] Audio feedback plays on all major actions (can be muted)
- [ ] Idle screen has marquee + auto-sliding promotions
- [ ] Staff overlay activates via hidden gesture
- [ ] All animations respect `prefers-reduced-motion`
- [ ] No UI element is smaller than 48x48px touch target
- [ ] Text is readable at 1.5m distance (kiosk viewing distance)

---

## IMPORTANT NOTES

- **Element Plus Size:** Use `size="large"` on ALL interactive components for kiosk. Override globally in CSS if needed.
- **Flag Icons:** The `flag-icons` library uses ISO country codes. Venezuela is `ve`, Spain is `es`, China is `cn`, France is `fr`, USA/UK is `us`/`gb`. Use `ve` for Spanish to represent Venezuelan context.
- **Lottie Files:** If LottieFiles hot-links are unreliable, download JSON files and commit to `/public/lottie/`. Use `@lottiefiles/dotlottie-vue` for optimized `.lottie` format if file sizes are large.
- **Audio:** Tone.js requires user interaction before AudioContext starts. Initialize on first button press, not on page load.
- **Swiper:** Version 11+ has different import paths. Use `import { Swiper, SwiperSlide } from 'swiper/vue'` and import required modules.
- **Performance:** With many libraries, watch bundle size. Use dynamic imports (`const confetti = await import('canvas-confetti')`) for heavy libraries that aren't needed immediately.
- **Kiosk Reality:** No right-click, no hover, no resize, no keyboard (mostly). Design for a fixed 1920x1080 landscape touchscreen.
- **Fallbacks:** If any library fails in the OpenCode environment, create a lightweight CSS/JS fallback that mimics the behavior. Mark with `[FALLBACK]` in UI.

---

**Developers:** xdfkenny, nocringe  
**Institution:** Colegio Internacional de Caracas  
**System:** Cafetines Escolares Meriandes  
**Phase:** UI/UX POLISH & COMPONENT RICHNESS  
**Status:** READY FOR ORCHESTRATION
