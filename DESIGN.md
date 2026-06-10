---
name: Self-Service Cafeteria Kiosk
description: A warm, fast, trustworthy kiosk interface for cafeteria self-ordering
colors:
  ember: "#ff8c42"
  ember-strong: "#c2410c"
  panel: "#146e68"
  panel-deep: "#103f3c"
  gold: "#fff275"
  gold-strong: "#ffbc0d"
  stone: "#5c6d70"
  slate: "#484a47"
  page-bg: "#f4ede1"
  paper: "#f7f1e6"
  paper-strong: "#fffaf2"
  surface: "rgba(255, 250, 244, 0.94)"
  surface-strong: "#fffdf8"
  surface-soft: "#f3ebe0"
  text: "#2f302d"
  text-muted: "#5c6d70"
  text-subtle: "#948f87"
  border: "#d1c5b4"
  border-strong: "#b8a994"
  success: "#2d9f63"
  danger: "#d50000"
  steel: "#60737c"
  accent: "#ffbc0d"
  lime: "#b7ff45"
  category-hot: "#ff8c42"
  category-cold: "#6a8ba2"
  category-snack: "#d0a05d"
  category-drink: "#1f8f86"
  category-dessert: "#cf6c6c"
typography:
  display:
    fontFamily: "'Barlow Condensed', 'Noto Sans SC', sans-serif"
    fontSize: "clamp(2.6rem, 4vw, 4.6rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "0.01em"
    textTransform: "uppercase"
  title:
    fontFamily: "'Barlow Condensed', 'Noto Sans SC', sans-serif"
    fontSize: "clamp(1.8rem, 2.2vw, 2.8rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "0.01em"
    textTransform: "uppercase"
  body:
    fontFamily: "'Manrope', 'Noto Sans SC', system-ui, -apple-system, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Manrope', 'Noto Sans SC', system-ui, -apple-system, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    letterSpacing: "0.02em"
rounded:
  sm: "16px"
  md: "22px"
  lg: "28px"
  pill: "999px"
spacing:
  shell-gap: "18px"
  header-inline: "22px"
  header-block: "14px"
  main-padding: "18px"
  panel-padding: "22px"
  split-gap: "18px"
  side-width: "360px"
components:
  button-primary:
    backgroundColor: "#103f3c"
    textColor: "#fff8ef"
    rounded: "22px"
    padding: "16px 26px"
    height: "62px"
  button-primary-hover:
    backgroundColor: "#146e68"
  button-secondary:
    backgroundColor: "rgba(255, 251, 244, 0.98)"
    textColor: "#2f302d"
    rounded: "22px"
    padding: "16px 26px"
    height: "62px"
  button-danger:
    backgroundColor: "#d50000"
    textColor: "#fff7f5"
    rounded: "22px"
    padding: "16px 26px"
    height: "62px"
  button-ghost:
    backgroundColor: "rgba(255, 250, 244, 0.5)"
    textColor: "#5c6d70"
    rounded: "22px"
    padding: "16px 26px"
    height: "62px"
  input:
    rounded: "20px"
    height: "64px"
    padding: "0 18px"
  card:
    backgroundColor: "#fffdf8"
    rounded: "8px"
    padding: "20px"
  pill:
    backgroundColor: "rgba(255, 253, 248, 0.92)"
    textColor: "#484a47"
    rounded: "999px"
    padding: "0 24px"
    height: "56px"
  pill-active:
    backgroundColor: "#ff8c42"
    textColor: "#ffffff"
---

# Design System: Self-Service Cafeteria Kiosk

## 1. Overview

**Creative North Star: "The Welcoming Counter"**

This kiosk is designed to feel like a trusted cafeteria worker who knows your name, remembers your usual, and gets you through the line with a smile. Every pixel serves the goal of a sub-60-second transaction: fast without feeling rushed, warm without being chatty, and so clear that the interface disappears into the task.

The palette draws from a warm, earthy dining context: amber-orange ember tones anchor primary action, deep teal panel provides trustworthy authority, and a range of warm off-white papers create a physical, tactile canvas. Typography is deliberately two-voice: Barlow Condensed for bold, compact display text that reads at a glance, and Manrope for warm humanist body copy that stays readable under fluorescent cafeteria lighting.

This system explicitly rejects cold institutional terminals, cluttered button-maze kiosks, and over-designed POS flows with gratuitous animation that makes the user wait. Motion is reserved for state feedback only — a scale press, a status transition, a success confirmation — never decoration.

**Key Characteristics:**
- Warm, earthy palette grounded by amber-orange (ember) and softened by deep teal (panel)
- Two-voice typography: compact condensed display + warm humanist body
- Generous touch targets (minimum 56px, critical actions at 76px)
- Soft ambient shadows using warm-tinted rgba blacks
- State-driven motion: short durations (150-400ms), spring easing
- WCAG 2.2 AAA accessibility built into every token

## 2. Colors

A warm, inviting palette that evokes natural materials — fired clay (ember), glazed ceramic (panel), linen paper (page-bg), and edible gold.

### Primary
- **Ember** (#ff8c42): The accent. Used for primary category selection (active pill), warning indicators, price highlights, focus outlines, and glows. It is the single call-to-action color on any screen. Must not exceed 10% of surface area per screen — its rarity is its power.
- **Panel / Deep Teal** (#146e68 / #103f3c): Used for primary buttons, strong brand headers, and the admin sidebar. This is the trustworthy anchor — the color of "confirm" and "proceed." Pair it with white or warm off-white text only.

### Neutral
- **Page Background** (#f4ede1): A warm, low-chroma off-white that reads as "paper" rather than "screen." This is the canvas for the entire application.
- **Paper** (#f7f1e6 / #fffaf2): Surface and container backgrounds. Slightly warmer than page-bg to create subtle depth through tonal layering, not shadows.
- **Text** (#2f302d): Near-black with a warm tint. Avoid pure #000 on warm backgrounds — it reads as harsh.
- **Text Muted** (#5c6d70): Secondary labels, descriptions, and metadata. Keeps hierarchy without full contrast.
- **Text Subtle** (#948f87): Placeholder text and disabled content.

### Semantic
- **Gold** (#fff275 / #ffbc0d): Accent highlights, promotional badges, cautionary indicators.
- **Lime** (#b7ff45): Success confirmation glow, switch active state, celebratory accents.
- **Success** (#2d9f63): Confirmed actions, positive balance states, checkmarks.
- **Danger** (#d50000): Destructive actions, error states, allergen warnings.
- **Steel** (#60737c): Informational and neutral status indicators.

### The One-Accent Rule
The ember orange (#ff8c42) is the only true accent color on the kiosk surface. Gold, lime, and steel are semantic signals, not decorative tints. If two elements compete for attention, one should use ember and the other should use a neutral variation (text weight, size, or panel teal).

## 3. Typography

**Display Font:** Barlow Condensed (weights 600, 700, 800) with Noto Sans SC for Chinese fallback
**Body Font:** Manrope (weights 400, 500, 600, 700, 800) with system-ui and Noto Sans SC fallback

**Character:** A deliberate two-voice system. Barlow Condensed is tight, upright, and assertive — designed for glance-and-go reading of prices, order numbers, and section headers. Manrope is warm and open — a humanist sans that feels approachable at body sizes. Together they create tension between speed (condensed) and warmth (humanist) that mirrors the brand's "warm, fast, trustworthy" personality.

### Hierarchy

- **Display** (700, clamp(2.6rem, 4vw, 4.6rem), 0.95): Section headers, hero text, welcome screen. Always uppercase. Reserved for maximum emphasis. Line length cap is not applicable; display is 1-4 words.
- **Title** (700, clamp(1.8rem, 2.2vw, 2.8rem), 0.95): Card headers, product names, screen titles. Always uppercase in Barlow Condensed.
- **Subtitle** (700, 0.98rem / ~18px, 1.5): Section subtitles and descriptive headers in Manrope. Normal case.
- **Body** (400, 18px, 1.5): Primary reading text, product descriptions, instructions. Max line length 65–75ch for prose, compact for data.
- **Label** (700, 14px, 1.5): Button text, tags, badges, chip labels. Uppercase or sentence case as context demands. Use `letter-spacing: 0.02em` for uppercase labels.

### The Speed Rule
Display text uses Barlow Condensed's tight letter-spacing (0.01em) and uppercase to maximize information density at a glance. Users should be able to identify a product or section header from 3 feet away.

### Numerals
All monetary values, order numbers, and quantities use `font-variant-numeric: tabular-nums` for consistent alignment in columns and pricing displays.

## 4. Elevation

This system uses tonal layering as the primary depth mechanism and shadows as the secondary cue. Surfaces at rest are distinguished by warmth and lightness (paper → surface → surface-strong), creating depth through color temperature rather than drop shadows.

Shadows exist but serve a specific role: they indicate elevation change during interaction, not ambient depth at rest.

### Shadow Vocabulary
- **Surface Soft** (`0 10px 28px rgba(24, 23, 19, 0.07)`): Used on cards, pills, and secondary containers. A warm-tinted, low-opacity black that reads as a soft lift rather than a harsh drop.
- **Surface** (`0 20px 54px rgba(24, 23, 19, 0.11)`): Used on modals, dialogs, drawers, and strong containers. The default shadow for elevated surfaces.
- **Surface Hover** (`0 24px 48px rgba(24, 23, 19, 0.14)`): Used on hovered cards and interactive containers. Slightly tighter blur and higher opacity for a more focused lift.

### The Flat-By-Default Rule
Surfaces are flat at rest — depth comes from tonal layering (page-bg → paper → surface-strong), not from shadows. Shadows appear only as a response to interaction (hover, focus, active) or structural elevation (modals, drawers, sticky headers).

### Primary Button Shadow
Primary buttons get a dedicated dropped shadow using their own background hue: `0 18px 34px rgba(20, 110, 104, 0.22)` for teal buttons. This colored shadow reinforces the trust signal — the button glows with its own color, not a generic dark drop.

## 5. Components

### Buttons
- **Shape:** Gently rounded rectangles (22px radius / var(--kiosk-radius-md)), full pill shape on round variant.
- **Primary:** Deep teal background (#103f3c) with warm off-white text, colored shadow using teal tint. Hover lightens to #146e68. Active scales down 0.97.
- **Secondary:** Warm off-white surface (#fffbf4) with soft border (rgba(209, 197, 180, 0.92)), slate text. Hover gains subtle teal border tint.
- **Danger:** Red background (#d50000) with pink-tinted white text and colored red shadow.
- **Ghost:** Semi-transparent warm surface with muted text. Hover gains teal border tint and ember text.
- **Sizes:** Small (50px height, 18px radius), Large (62px height, 22px radius), XLarge (76px height, 26px radius).
- **States:** All variants have hover, active (scale(0.97)), focus-visible (3px ember outline), disabled (0.56 opacity, no shadow), and loading (spinning icon).

### Inputs / Fields
- **Style:** Large (64px height, 20px radius), warm off-white fill (#fffa f4), 1px inset border in warm border tone.
- **Focus:** 2px inset lime (#b7ff45) border glow with elevated teal-tinted shadow. The lime glow is deliberate — it signals "active" without using the ember accent, keeping ember reserved for action.
- **Placeholder:** Muted warm gray (#948f87) at 17px.
- **Error:** Uses `[aria-invalid="true"]` to swap border and outline to danger red.

### Chips / Pills
- **Style:** Pill shape (999px), warm off-white surface, thin low-opacity border in stone, slate text, soft surface shadow.
- **Active:** Ember background (#ff8c42), white text, elevated ember-tinted shadow (`0 16px 30px rgba(255, 140, 66, 0.24)`).
- **Interaction:** Hover lifts 2px (translateY(-2px)), active scales 0.97.

### Cards / Containers
- **Corner Style:** Gentle 8px radius for content cards; 22px radius for surface containers (kiosk-surface).
- **Background:** Three levels of warm paper: surface (rgba(255, 250, 244, 0.94)), surface-strong (#fffdf8), surface-soft (#f3ebe0).
- **Shadow Strategy:** Cards use surface-soft shadow at rest (flat-by-default); hovered cards shift to surface-hover.
- **Border:** 1px thin border in warm border tone (rgba(209, 197, 180, 0.92)) for container cards; no border for content cards.
- **Internal Padding:** 20px (el-card), 18px (kiosk-section), 22px (panel containers).

### Navigation
- **Kiosk Header:** Floating warm off-white bar (rgba(255, 251, 244, 0.74)) with backdrop blur (18px), subtle bottom border. Contains logo, screen title, language switch, back arrow, and cart icon. 74px min-height.
- **Admin Sidebar:** 200px wide (60px collapsed), deep teal background with warm off-white text. Active items highlighted with lighter teal or ember accent.
- **Category Pills:** Horizontal scrollable track with snap alignment. Active pill uses ember fill; inactive uses warm surface.

### Status Rail
- **Style:** Three-step horizontal progress indicator used in checkout and confirmation. Each step has a dot (22px circle) and label. Inactive dots have a stone-tinted border on warm surface; active and done dots fill with currentColor and emit a soft glow ring (`0 0 0 8px color-mix(in srgb, currentColor 14%, transparent)`).
- **Colors:** Inactive → muted text, Active → ember-strong, Done → success green.

### Signature Component: NFC Pulse Rings
- Animated concentric rings that scale outward from a center touch point, used on checkout to indicate card/NFC placement. Uses `::before` and `::after` pseudo-elements with staggered `scale` and `opacity` keyframes over 1.8s.

### Signature Component: Shimmer Loading
- A sweeping linear gradient animation on a muted stone background, used as a skeleton state before content loads. Single-direction translateX shimmer at 1.5s cycle.

### Toast / Notification
- Element Plus message and notification components, overridden with warm surface, 22px border radius, 17px Manrope text. Full-width on mobile (min-width: calc(100vw - 32px)).

## 6. Do's and Don'ts

### Do:
- **Do** use the ember orange (#ff8c42) sparingly — one accent per screen. Its rarity signals what matters.
- **Do** use deep teal (#103f3c) for primary action buttons and admin chrome. It signals trust and authority.
- **Do** keep display text in Barlow Condensed uppercase at 700+ weight. Compact and commanding.
- **Do** use tonal layering (page-bg → paper → surface → surface-strong) for depth instead of excessive shadow.
- **Do** design for the thumb: critical touch targets at 76px minimum, all interactive targets at 56px minimum.
- **Do** keep motion below 400ms for UI transitions, 600ms for success emphasis. Use spring easing (cubic-bezier(0.22, 1, 0.36, 1)).
- **Do** use the lime (#b7ff45) focus glow on inputs. It signals active state without competing with the ember accent.
- **Do** validate every color pair against WCAG 2.2 AAA contrast requirements. Text (#2f302d) on page-bg (#f4ede1) passes at 7.9:1.
- **Do** treat accessibility as the default, not a mode. High-contrast and large-text variants add to the base, they don't fix it.

### Don't:
- **Don't** clutter the screen with button-maze layouts. The primary path (menu → cart → checkout → confirmation) should never require hunting for navigation.
- **Don't** use decorative motion that makes the user wait. No orchestrated page-load sequences, no choreographed entrances that delay interaction.
- **Don't** use pure black (#000) for text on warm backgrounds. Use warm near-black (#2f302d) to keep the palette cohesive.
- **Don't** mix warm and cool grays. All neutral tones are tinted warm toward the page-bg hue.
- **Don't** put more than one accent color on a screen. If you need two points of emphasis, use ember for the primary and weight/size contrast for the secondary.
- **Don't** use shadows on surfaces at rest. Depth comes from tonal layering. Shadows are for interactive elevation and structural lifts only.
- **Don't** use display fonts for body text, labels, or buttons. Barlow Condensed is reserved for titles, prices, and section headers.
- **Don't** use modals as the first solution. Exhaust inline and progressive disclosure patterns before reaching for a dialog.
- **Don't** leave empty states unhandled. Every collection (cart, menu, orders, search results) has a designed empty, loading, and error state.
- **Don't** ship a component without all seven states: default, hover, focus, active, disabled, loading, and error.
