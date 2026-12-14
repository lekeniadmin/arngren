---
name: "Arngren Scandinavian E-Commerce"
description: "Calm, trustworthy Scandinavian e-commerce design system for Arngren, featuring deep navy primary, restrained energetic orange CTAs, and clean geometric typography."
---

## Overview

Arngren is a Norwegian online shop specializing in electric vehicles, kids' electric ride-on cars, e-bikes, RC & hobby products, electronics, and home gadgets. Replacing a famously cluttered legacy site, this design system establishes a **Minimalist Scandinavian E-Commerce** aesthetic: generous white space, crisp 1px borders, predictable grids, and clear typographic hierarchy.

- **Brand Personality:** Calm, trustworthy, easy to scan, and subtly playful without visual noise.
- **Target Audience:** Norwegian families shopping for kids' ride-on cars, hobbyists looking for RC vehicles, and everyday shoppers seeking e-bikes and electronics.
- **Brand Mark:** A minimal monogram of the two capital letters `"AG"` set in thin weight (`fontWeight: 200`, `0.04em` letter-spacing, ~40px tall in the header) in primary deep blue `#1E3A5F` on white, or `#FFFFFF` on `#1E3A5F` surfaces, with no surrounding box or icon.

## Colors

The palette pairs a grounded deep-blue primary (`#1E3A5F`) with a restrained energetic-orange accent (`#F97316`) reserved strictly for primary purchase actions ("Add to cart", "Place order") and sale badges — never more than one orange call-to-action per screen area. Neutral surfaces (`#FFFFFF` background, `#F5F7FA` surface, `#E2E8F0` borders) keep product photography as the focal point.

- **Primary (`#1E3A5F`):** Header elements, primary links, secondary buttons, and active navigation indicators.
- **Accent (`#F97316`):** High-priority purchase CTAs and sale badges (`-25%`). Paired with dark ink `#0F172A` (`on-accent`) to ensure WCAG AA contrast.
- **Semantic Status:** Success green (`#16A34A` / `#006E2D` for text) for "In stock", Warning amber (`#D97706` / `#904D00` for text) for "Few left", and Danger red (`#DC2626`) for "Sold out" and form validation errors.

```yaml
colors:
  primary: "#1E3A5F"
  on-primary: "#FFFFFF"
  primary-container: "#EBF1FF"
  on-primary-container: "#133155"
  accent: "#F97316"
  on-accent: "#0F172A"
  accent-container: "#FFEDE6"
  on-accent-container: "#552100"
  background: "#FFFFFF"
  on-background: "#0F172A"
  surface: "#F5F7FA"
  on-surface: "#0F172A"
  surface-variant: "#EBF1FF"
  on-surface-variant: "#475569"
  border: "#E2E8F0"
  outline: "#475569"
  outline-variant: "#CBD5E1"
  success: "#16A34A"
  on-success: "#002109"
  success-container: "#C5FFC8"
  on-success-container: "#003914"
  warning: "#D97706"
  on-warning: "#2F1500"
  warning-container: "#FFEDE3"
  on-warning-container: "#4D2600"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#690005"
```

## Typography

All UI copy uses **Plus Jakarta Sans** (a geometric/humanist Google Font substitute for Google Sans Flex, supporting thin through bold weights) paired with **Spline Sans Mono** for item numbers and technical codes. Prices are always set bold in Norwegian format (`2 998 kr`) with tabular numerals.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 40px
    fontWeight: 200
    lineHeight: 44px
    letterSpacing: 1.6px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 200
    lineHeight: 36px
    letterSpacing: 1.28px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop screens use a **12-column fixed-max-width grid** (`1280px` max content width inside a `1440px` viewport) on a strict **8px spacing scale**. On mobile (`390px`), content reflows to a single-column fluid layout with `16px` page margins. Keep internal component padding (`8px`, `16px`, `24px`) distinct from page section rhythm (`48px`–`96px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  section-lg: 96px
  page-margin: 24px
```

## Elevation & Depth

Surfaces rely on **crisp 1px borders (`#E2E8F0`) and tonal contrast** (`#FFFFFF` cards on `#F5F7FA` page sections) rather than heavy drop shadows. Shadows are omitted at rest and appear only as soft, subtle elevation on card hover (`0 8px 24px -4px rgba(15, 23, 42, 0.08)`) or floating overlays (autocomplete dropdowns, toasts, and sticky checkout bars).

## Shapes

Corners are friendly and approachable without feeling toy-like: **12px (`rounded-md`)** on product cards, summary panels, and alert banners; **8px (`rounded`)** on buttons, inputs, and category chips; and **full pill (`rounded-full`)** on status dots, sale badges, and count indicators.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, immediate, and functional. Interactive hover/focus transitions complete in `120ms`; dropdowns, accordions, and toast notifications enter in `220ms` with smooth deceleration. All animations honour `prefers-reduced-motion` and animate only `transform` and `opacity` or color transitions.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Plain-spoken, helpful, and transparent. Avoid hype or exclamation marks; state facts clearly (e.g., `"2–5 working days with Posten/Bring"`).
- **Capitalisation:** Sentence case for all headings, navigation items, buttons, and labels.
- **Terminology:** Always use `"Cart"` (not "Basket" or "Bag"), `"Item no."` (not "SKU"), `"Delivery"` (not "Shipping"), and `"incl. VAT"` on all order totals.
- **Button labels:** Action-oriented verb phrases (`"Add to cart"`, `"Go to checkout"`, `"Place order – 3 846 kr"`, `"Compare now"`).
- **Numbers & currency:** Norwegian price formatting with non-breaking space thousands separator and lowercase `"kr"` (`2 998 kr`).
- **Error & empty states:** Every error names the exact fix (`"Postcode must be 4 digits, e.g. 0378"`), and every empty state offers a clear recovery path (search suggestions, category tiles, or popular products).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
