---
name: "Varsana Eco-Wellness"
description: "A spiritual sanctuary design system blending Airbnb's photography-forward warmth with Hindu, yoga, and wellness aesthetics. Sacred Sand canvas, dual typography (Proza Libre + Inter), organic geometry, and breathable spacing."

colors:
  primary: "#52185B"
  rausch: "#52185B"
  rausch-dark: "#3A1241"
  rausch-light: "#97448E"
  secondary: "#F7941E"
  saffron: "#F7941E"
  saffron-light: "#FAAF3E"
  saffron-deep: "#9C4D00"
  forest: "#779B05"
  forest-dark: "#5A7A04"
  forest-light: "#95AD02"
  forest-deep: "#435C03"
  forest-night: "#17230F"
  near-black: "#222222"
  secondary-gray: "#6A6A6A"
  sacred-sand: "#FAF9F6"
  lotus-white: "#FFFFFF"
  light-surface: "#ECECEC"
  sand-deep: "#F1ECE1"
  sage-mist: "#EEF1E4"

typography:
  hero-heading:
    fontFamily: "Proza Libre"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.01em
  section-title:
    fontFamily: "Proza Libre"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.2
  card-title:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.02em
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  metadata:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.02em
  button:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.2

rounded:
  sm: 8px
  DEFAULT: 16px
  md: 24px
  lg: 32px
  full: 9999px

spacing:
  base: 8px
  xs: 4px
  sm: 12px
  md: 24px
  lg: 48px
  xl: 64px
  section: 80px
  gutter: 24px

components:
  card:
    backgroundColor: "{colors.lotus-white}"
    textColor: "{colors.near-black}"
    rounded: "{rounded.lg}"
    padding: 24px
  background-page:
    backgroundColor: "{colors.sacred-sand}"
    textColor: "{colors.near-black}"
  surface-alternate:
    backgroundColor: "{colors.light-surface}"
    textColor: "{colors.near-black}"
  text-muted:
    textColor: "{colors.secondary-gray}"
    typography: metadata
  button-primary:
    backgroundColor: "{colors.forest-dark}"
    textColor: "{colors.lotus-white}"
    typography: button
    rounded: "{rounded.full}"
    padding: "14px 28px"
  button-primary-hover:
    backgroundColor: "{colors.forest-deep}"
    textColor: "{colors.lotus-white}"
    typography: button
    rounded: "{rounded.full}"
    padding: "14px 28px"
  button-primary-active:
    backgroundColor: "{colors.forest-deep}"
    textColor: "{colors.lotus-white}"
    typography: button
    rounded: "{rounded.full}"
    padding: "14px 28px"
  button-primary-disabled:
    backgroundColor: "{colors.light-surface}"
    textColor: "{colors.secondary-gray}"
    typography: button
    rounded: "{rounded.full}"
    padding: "14px 28px"
  button-secondary:
    backgroundColor: "{colors.sacred-sand}"
    textColor: "{colors.forest-dark}"
    typography: button
    rounded: "{rounded.full}"
    padding: "14px 28px"
  button-secondary-hover:
    backgroundColor: "{colors.forest-dark}"
    textColor: "{colors.lotus-white}"
    typography: button
    rounded: "{rounded.full}"
    padding: "14px 28px"
  button-on-dark:
    backgroundColor: "{colors.lotus-white}"
    textColor: "{colors.forest-night}"
    typography: button
    rounded: "{rounded.full}"
    padding: "14px 28px"
  surface-night:
    backgroundColor: "{colors.forest-night}"
    textColor: "{colors.sacred-sand}"
  surface-sand-deep:
    backgroundColor: "{colors.sand-deep}"
    textColor: "{colors.near-black}"
  surface-sage:
    backgroundColor: "{colors.sage-mist}"
    textColor: "{colors.near-black}"
  button-saffron:
    backgroundColor: "{colors.saffron}"
    textColor: "{colors.near-black}"
    typography: button
    rounded: "{rounded.DEFAULT}"
    padding: "12px 24px"
  button-ghost:
    backgroundColor: transparent
    textColor: "{colors.near-black}"
    typography: button
    rounded: "{rounded.DEFAULT}"
    padding: "12px 24px"
  tag-spiritual:
    backgroundColor: "{colors.saffron-light}"
    textColor: "{colors.near-black}"
    typography: metadata
    rounded: "{rounded.full}"
    padding: "4px 12px"
  tag-nature:
    backgroundColor: "{colors.forest-light}"
    textColor: "{colors.near-black}"
    typography: metadata
    rounded: "{rounded.full}"
    padding: "4px 12px"
  icon-nature:
    textColor: "{colors.forest}"
  heading-accent:
    textColor: "{colors.saffron-deep}"
    typography: section-title
  heading-accent-on-dark:
    backgroundColor: "{colors.forest-night}"
    textColor: "{colors.saffron}"
    typography: section-title
  link:
    textColor: "{colors.rausch}"
    typography: body
  link-hover:
    textColor: "{colors.rausch-light}"
    typography: body
---

## Overview

The Varsana design system evolves the warm, photography-forward foundation of Airbnb into a **Spiritual Sanctuary**. It maintains the clean, airy feel of a travel magazine but infuses it with a "soulful" atmosphere inspired by Hindu tradition, yoga, and wellness.

The foundation shifts from pure white to **Sacred Sand** (`#FAF9F6`) — a warmer, more organic off-white that reduces digital glare and feels like natural linen. **Forest** anchors every action: buttons are Forest Dark (`#5A7A04`) with white text and deepen to Forest Deep (`#435C03`) on hover and press — white on Forest Prana (`#779B05`) fails AA, so the base green is never a button fill. **Saffron Wisdom** (`#F7941E`) is the only "light" in the palette (accent words, rules, labels; Saffron Deep `#9C4D00` on light backgrounds — darkened from `#AD5600` in Dec 2026 so small labels reach AA on Sand Deep and Sage Mist). **Rausch** (`#52185B`) is reserved for the logo, text links and small labels — never a button or a background.

**Key Characteristics:**
- **Sacred Sand Canvas** — softer, more organic feel than pure white
- **Dual Typography** — Proza Libre for soulful headings, Inter for crisp body text
- **Spiritual Accents** — Saffron for highlights and yoga tags, Forest for nature and volunteering
- **Organic Geometry** — 24–32px border-radius and subtle squircle shapes
- **The Threshold (El umbral)** — the half-round arch of Varsana's domes is the signature shape: one protagonist image per section sits in an arch (`.arch`, `.arch-wide`); cards stay rectangular
- **Light Sections** — the home alternates Sacred Sand, Sand Deep and Sage Mist (`#EEF1E4`); Forest Night (`#17230F`, `.on-dark`) stays for the footer and pages not yet migrated
- **Breathable Spacing** — increased whitespace (~20% more than standard layouts) for calm
- **Slow Transitions** — 0.3s for controls, 0.6–0.9s for reveals; scroll reveals (`data-reveal`) are CSS + one IntersectionObserver and stay static under `prefers-reduced-motion`

## Using This Design System

The YAML frontmatter above is the **machine-readable single source of truth** for design tokens. It generates `src/styles/design-tokens.css` via `npm run export:theme`. Never edit that CSS file by hand.

Shared classes built on these tokens live in `src/styles/global.css` (`.btn` and variants, `.arch`, `.on-dark`, `.eyebrow`, `.display-*`, `.accent`, the reveal system). Use them instead of repeating utility strings. `npm run lint:design` validates this file (structure, references, AA contrast of every component).

For detailed implementation guidance — color roles, typography hierarchy, component specs, layout principles, and do's/don'ts — see [`.agents/design-guidelines/SKILL.md`](.agents/design-guidelines/SKILL.md).
