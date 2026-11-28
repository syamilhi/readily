# Readily — Style Manifesto

Readily should look and feel like a **minimalist, professional Google product** (Google Search, Google Drive, Google Account): calm, neutral, content-first, and immediately trustworthy.

## Visual Standard
- **Atmosphere**: Clean, quiet, generous whitespace, high clarity. Zero gradients, zero heavy drop shadows, zero loud colors, zero decorative clutter.
- **Palette**: Neutral surface hierarchy with a **single Google Blue accent** (`#1a73e8` light / `#8ab4f8` dark) and restrained semantic tints strictly for live status (`Open`, `Locked`, `Backup`, `Risk`). Full **light and dark mode** via consistent CSS design tokens—never hardcoded hex colors in components.
- **Typography**: Google Sans / Inter / Roboto for crisp UI hierarchy; Roboto Mono (`tabular-nums`) for deadlines, slot counts, semesters, and reliability scores.
- **Geometry & Icons**: **Pill-shaped buttons**, **rounded cards with thin `1px` hairline borders**, **Material Symbols Outlined** icons, subtle `150ms` transitions, responsive layout, and accessible contrast + focus states.

## Interface Silence (Zero Over-Explaining Copy)
- **Affordance over explanation**: Never write prose explaining what layout, shape, placement, iconography, or state already communicates.
- No decorative eyebrow pills above headings, no marketing pitch paragraphs inside the app, no tutorial callouts, and no redundant section subtitles.
- Every visible word must earn its space: crisp nouns, direct verbs, live numbers, and clean status pills.
