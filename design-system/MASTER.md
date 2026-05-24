# Self-Checkout Design System

## Goal
Build a professional supermarket self-checkout UI inspired by the clean, efficient patterns common in Chinese retail terminals and super-app checkout flows.

## Direction
- Transaction-first, not marketing-first
- Dense but readable
- Calm, confident, operational
- Clear item review and total visibility at all times
- Single strong primary action per screen

## Visual Language
- Base background: cool light gray
- Surfaces: white with subtle borders and soft shadow
- Primary: deep retail blue
- Success: emerald green
- Warning: amber
- Danger: clear red

## Layout Rules
- Use full-width kiosk bands with constrained inner content
- Prefer 12-16px radius on cards and controls
- Keep the cart total visible in a sticky summary bar on browse screens
- Use clear status strips for steps, balance, and checkout state
- Keep lists and grids dense, aligned, and easy to scan

## Interaction Rules
- Touch targets stay large and deliberate
- Press states use opacity, fill, or scale only
- Loading states must be explicit
- Keep one primary CTA per screen
- Use progressive disclosure for details, not clutter

## Components
- Hero/status strip
- Search bar
- Category chip rail
- Product grid cards
- Sticky cart summary
- Review panel
- PIN keypad
- Success receipt panel

## Anti-Patterns
- Decorative gradients and glow-heavy backgrounds
- Floating card stacks with weak hierarchy
- Wallet-app styling
- Oversized hero copy
- Tiny icon-only controls without labels
- Hidden cart totals or unclear checkout state
