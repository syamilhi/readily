# 03 — Design System, Tokens & FOUC-Free Theming

## 1. Visual Restraint Benchmark

Readily adheres to a **Google Minimalist Standard** modeled on Google Search, Google Drive, and Google Account:
- **Atmosphere**: Calm neutral surfaces, generous whitespace, `1px` hairline borders, content high in the viewport.
- **Strict Prohibitions**: Zero CSS gradients (`bg-gradient-*`), zero heavy drop shadows (`shadow-*`), and **zero hardcoded hex colors** inside `.tsx`/`.jsx` files (enforced automatically by `npm run audit:ui`).
- **Single Primary Accent**: Google Blue (`#1a73e8` light / `#8ab4f8` dark), reserving green/amber/red semantic tints strictly for live state pills and post-interaction validation.

---

## 2. CSS Custom Property Token Catalog (`src/app/globals.css`)

All component styling references semantic CSS variables on `:root` backed by raw `--*-light` and `--*-dark` pairs.

### Core Surface, Border, Text & Accent Tokens

| Semantic Token | Light Value | Dark Value | Primary Usage |
| :--- | :--- | :--- | :--- |
| `--bg` | `#ffffff` | `#131314` | Clean elevated surfaces |
| `--bg-subtle` | `#f8f9fa` | `#1b1c1e` | Page canvas background (`html, body`) |
| `--surface` | `#ffffff` | `#1e1f20` | Cards (`.g-card`), top nav, `<dialog>`, `.g-input` |
| `--surface-subtle` | `#f1f3f4` | `#282a2c` | Nested blocks (`.g-card-subtle`), locked slot rows |
| `--surface-hover` | `#f8f9fa` | `#2d2f31` | Subtle row hover states |
| `--border` | `#dadce0` | `#3c4043` | Standard `1px` card, button, and input border |
| `--border-subtle` | `#e8eaed` | `#2d2f31` | Internal card dividers and nested row borders |
| `--border-strong` | `#bdc1c6` | `#5f6368` | Hover border emphasis and scrollbar thumb |
| `--text` | `#202124` | `#e8eaed` | Primary ink (headings, names, values) |
| `--text-secondary` | `#5f6368` | `#9aa0a6` | Metadata, secondary labels, descriptions |
| `--text-muted` | `#70757a` | `#80868b` | Input placeholders, slot indices, timestamps |
| `--accent` | `#1a73e8` | `#8ab4f8` | Primary CTA fill, links, focus ring, `accent-color` |
| `--accent-hover` | `#1557b0` | `#aecbfa` | Primary button hover fill |
| `--accent-ink` | `#ffffff` | `#202124` | High-contrast text on `--accent` and `--danger-solid` |
| `--accent-tint` | `#e8f0fe` | `#1d2b44` | Selected filter pills, active nav item, open slot rows |
| `--accent-tint-text` | `#1967d2` | `#8ab4f8` | Text & icons on `--accent-tint` |
| `--accent-border` | `#d2e3fc` | `#2c436b` | Open slot & selected pill hairline border |
| `--overlay` | `rgba(32, 33, 36, 0.44)` | `rgba(0, 0, 0, 0.64)` | Native `dialog::backdrop` dim layer |

### Semantic Status Tokens

| State Meaning | Text / Bg / Border Tokens | Light Mode | Dark Mode |
| :--- | :--- | :--- | :--- |
| **Locked / Verified / Launched / Completed** | `--ok-text` / `--ok-bg` / `--ok-border` | `#137333` / `#e6f4ea` / `#ceead6` | `#81c995` / `#162b1e` / `#244630` |
| **Pending / Verifying** | `--warn-text` / `--warn-bg` / `--warn-border` | `#b06000` / `#fef7e0` / `#feefc3` | `#fdd663` / `#2e2513` / `#4d3d1d` |
| **Ghost Risk / Release / Invalid** | `--danger-text` / `--danger-bg` / `--danger-border` | `#c5221f` / `#fce8e6` / `#fad2cf` | `#f28b82` / `#351b1a` / `#5a2b29` |
| **Destructive Solid Action** | `--danger-solid` / `--danger-solid-hover` | `#c5221f` / `#a50e0e` | `#f28b82` / `#ee675c` |

### Geometry & Motion Tokens

| Token / Rule | Value | Application |
| :--- | :--- | :--- |
| `--radius-card` | `16px` | `.g-card` containers and `<dialog>` modals |
| `--radius-inner` | `12px` | `.g-card-subtle` and nested slot rows |
| `--radius-input` | `8px` | `.g-input` text inputs, selects, textareas |
| `--radius-pill` | `9999px` | All buttons, search input, status chips, filter pills |
| **Transitions** | `150ms ease` | Color, background-color, border-color, and opacity only |
| **Focus Ring** | `2px solid var(--accent)` (`2px` offset) | `:where(a, button, input, select, textarea, summary):focus-visible` |

---

## 3. FOUC-Free Multi-Layer Color-Scheme Architecture

Readily combines HTML `<meta name="color-scheme">`, CSS `light-dark()`, `:has()`, and `@media (prefers-color-scheme: dark)` so native browser UI (scrollbars, form pickers, selection, canvas) and author tokens switch together without a white flash on load—even if JavaScript is disabled.

### Step 1 — `<head>` Declaration & Inline Bootstrap (`src/app/layout.tsx`)
```html
<meta name="color-scheme" content="light dark" />
<script>
  (function(){
    try {
      var s = localStorage.getItem("color-scheme");
      var m = document.querySelector('meta[name="color-scheme"]');
      if (s === "light" || s === "dark") {
        if (m) m.content = s;
        document.documentElement.setAttribute("data-theme", s);
      } else if (m) {
        m.content = "light dark";
      }
    } catch (e) {}
  })();
</script>
```

### Step 2 — CSS Cascade & Progressive Fallbacks (`src/app/globals.css`)
1. `:root` sets `color-scheme: light dark`, `accent-color: var(--accent)`, and `scrollbar-color: var(--border-strong) transparent` (preserving `scrollbar-width: auto` for accessible thumb target size and avoiding `scrollbar-color` transitions).
2. `:root:has(> head > meta[name="color-scheme"][content="dark"])` and `&[data-theme="dark"]` override `color-scheme: dark` (and symmetrically for `light`).
3. Modern browsers (`@supports (color: light-dark(white, black))`) resolve every semantic token via `light-dark(var(--*-light), var(--*-dark))`, automatically tracking `:root`'s computed `color-scheme`.
4. Older engines fall back seamlessly to `@media (prefers-color-scheme: dark)` plus `@supports not (color: light-dark(white, black))` `:root[data-theme="..."]` blocks.

### Step 3 — System-Respecting Toggle Logic (`src/components/ThemeToggle.tsx`)
- Rather than permanently pinning an override forever, `ThemeToggle` compares the user's target scheme (opposite of the currently *rendered* scheme) against `window.matchMedia('(prefers-color-scheme: dark)')`:
  - If `target !== systemScheme`: stores `'light'` or `'dark'` in `localStorage` and pins `<meta name="color-scheme">`.
  - If `target === systemScheme`: removes `'color-scheme'` from `localStorage` and restores `meta.content = 'light dark'`, returning cleanly to OS-following mode.
- Critically, OS `prefers-color-scheme` `'change'` events update the button icon when unpinned, **without** deleting an existing stored override when an auto-scheduled OS theme happens to match it. Cross-tab switches sync via `window`'s `'storage'` event.

---

## 4. Typography & CLS-Safe Iconography

### Type Scale
- **Primary Sans**: `"Google Sans", "Inter", "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` — restrained weights (`400` body, `500` headings/buttons/labels; zero `700+` bold clutter).
- **Tabular Mono (`.font-mono-tabular`)**: `"Roboto Mono", ui-monospace, ...` with `font-variant-numeric: tabular-nums` applied to all slot ratios (`1/3 locked`), countdowns (`11d left`, `34h left`), semesters (`Sem 6`), and reliability metrics (`100%`, `4 launched`).

### Material Symbols Outlined (`src/components/MaterialIcon.tsx`)
- Loaded with `opsz=20, wght=400, FILL=0, GRAD=0`.
- `.material-symbols-outlined` constrains `inline-size: 1em; block-size: 1em; overflow: hidden; flex-shrink: 0` so ligature text (`rocket_launch`, `verified_user`) never causes horizontal layout shift (`CLS = 0`) prior to webfont paint.
- Every `<MaterialIcon>` renders `aria-hidden="true"`, keeping decorative ligature names out of screen-reader announcements.

---

## 5. Reusable Component Primitives (`src/app/globals.css`)

| Class | Styling Contract |
| :--- | :--- |
| `.g-card` | `var(--surface)` background, `1px solid var(--border)`, `16px` radius |
| `.g-card-subtle` | `var(--surface-subtle)` background, `1px solid var(--border-subtle)`, `12px` radius |
| `.g-btn-primary` | Pill (`9999px`), `min-block-size: 2.25rem`, `var(--accent)` fill, `var(--accent-ink)` text, `:hover:not(:disabled)` |
| `.g-btn-soft` | Pill (`9999px`), `var(--accent-tint)` fill, `1px solid var(--accent-border)`, `var(--accent-tint-text)` text (used for secondary sidebar CTA `Upload Flyer`) |
| `.g-btn-secondary` | Pill (`9999px`), `var(--surface)` fill, `1px solid var(--border)`, hover shifts to `var(--surface-subtle)` + `var(--border-strong)` |
| `.g-btn-ok` | Pill (`9999px`), `var(--ok-bg)` fill, `1px solid var(--ok-border)`, `var(--ok-text)` text (used for unlocked `WhatsApp / Channel` CTA) |
| `.g-btn-danger` | Pill (`9999px`), subtle `var(--danger-bg)` fill + `var(--danger-border)` + `var(--danger-text)` |
| `.g-btn-danger-solid` | Pill (`9999px`), solid `var(--danger-solid)` fill + `var(--accent-ink)` text for modal confirmation |
| `.g-input` | `8px` radius, `1px solid var(--border)`, `font: inherit`, `textarea.g-input { resize: vertical }`, focus border `var(--accent)` |
| `.visually-hidden` | `clip-path: inset(50%)` `1px × 1px` offscreen utility preserving accessibility tree & opting out on `:focus-within` / `:active` |
| `.skip-link` | Paired with `.visually-hidden`; reveals a fixed pill in the top-left viewport on keyboard `:focus-visible` |
