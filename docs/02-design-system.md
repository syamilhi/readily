# Readily — Design System (Google Minimalist Standard)

> **Benchmark:** Google Search, Google Drive, Google Account.  
> **Mandate:** Clean, calm, content-first. Generous whitespace, neutral surfaces, single blue accent, pill buttons, thin-bordered rounded cards, Material Symbols, full light & dark mode, zero over-explaining copy.

---

## 1. Design Tokens (`src/app/globals.css`)

All components **must** reference CSS custom properties. Hardcoded hex colors in `.tsx` files are forbidden.

### Color Tokens

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg` | `#ffffff` | `#131314` | Primary clean surface |
| `--bg-subtle` | `#f8f9fa` | `#1b1c1e` | Page canvas background |
| `--surface` | `#ffffff` | `#1e1f20` | Cards, nav bar, modals, inputs |
| `--surface-subtle` | `#f1f3f4` | `#282a2c` | Nested rows, pills, subtle blocks |
| `--border` | `#dadce0` | `#3c4043` | Standard `1px` card & control border |
| `--border-subtle` | `#e8eaed` | `#2d2f31` | Hairline dividers inside cards |
| `--border-strong` | `#bdc1c6` | `#5f6368` | Hover border emphasis |
| `--text` | `#202124` | `#e8eaed` | Primary ink (headings, values) |
| `--text-secondary` | `#5f6368` | `#9aa0a6` | Secondary metadata & labels |
| `--text-muted` | `#70757a` | `#80868b` | Placeholders & tertiary text |
| `--accent` | `#1a73e8` | `#8ab4f8` | Primary action fill, active links |
| `--accent-hover` | `#1557b0` | `#aecbfa` | Primary button hover |
| `--accent-ink` | `#ffffff` | `#202124` | Text on `--accent` fill |
| `--accent-tint` | `#e8f0fe` | `#1d2b44` | Selected filter pills, active nav |
| `--accent-tint-text` | `#1967d2` | `#8ab4f8` | Text on `--accent-tint` |
| `--accent-border` | `#d2e3fc` | `#2c436b` | Open slot & accent pill borders |

### Semantic Status Tokens

| State | Tokens (`text` / `bg` / `border`) | Light Mode | Dark Mode |
| :--- | :--- | :--- | :--- |
| **Locked / Verified / Launched** | `--ok-text` / `--ok-bg` / `--ok-border` | `#137333` / `#e6f4ea` / `#ceead6` | `#81c995` / `#162b1e` / `#244630` |
| **Pending / Verifying / Backup** | `--warn-text` / `--warn-bg` / `--warn-border` | `#b06000` / `#fef7e0` / `#feefc3` | `#fdd663` / `#2e2513` / `#4d3d1d` |
| **Risk / Overdue / Release** | `--danger-text` / `--danger-bg` / `--danger-border` | `#c5221f` / `#fce8e6` / `#fad2cf` | `#f28b82` / `#351b1a` / `#5a2b29` |

### Radius, Spacing & Motion Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--radius-card` | `16px` | Primary cards & modals |
| `--radius-inner` | `12px` | Nested slot rows & subtle blocks |
| `--radius-input` | `8px` | Text inputs, selects, textareas |
| `--radius-pill` | `9999px` | All buttons, search bar, status chips, filter pills |
| **Transitions** | `150ms ease` | Color, border, background hover/focus only |
| **Shadows** | `none` | Use `1px solid var(--border)` instead of drop shadows |

---

## 2. Typography

- **UI Sans**: `Inter` (or Google Sans / Roboto fallback), normal-to-medium weights (`400`, `500`, `600`). Avoid heavy bold `700+` clutter.
- **Technical Mono**: `Roboto Mono` with `font-variant-numeric: tabular-nums` for counts (`2/3`), countdowns (`12d left`), semesters (`Sem 5`), and reliability scores (`98%`).

| Role | Size | Weight | Tracking |
| :--- | :--- | :--- | :--- |
| Page Title (`h1`) | `24px` | `500` | `-0.02em` |
| Section Title (`h2`) | `16px` | `500` | `-0.01em` |
| Card Title (`h3`) | `16px` | `500` | `-0.01em` |
| Body | `14px` | `400` | `0` |
| Label / Chip / Meta | `12px` | `500` | `0` |

---

## 3. Iconography & Accessibility

- **Icons**: **Material Symbols Outlined** (`opsz=20, wght=400, FILL=0`). Render via a single `<MaterialIcon name="..." size={18} />` wrapper with `aria-hidden="true"`.
- **Icon Restraint**: Reserve icons for navigation, input prefixes, status signifiers (`lock`, `lock_open`, `verified`), and icon-only buttons. Never attach decorative icons to every section heading.
- **Focus States**: Global `focus-visible` ring (`2px solid var(--accent)`, `2px` offset) on every interactive element.
- **Theming**: Respect `prefers-color-scheme` on first load via `<meta name="color-scheme" content="light dark">`, allow manual override persisted in `localStorage` (`color-scheme`), and initialize via inline `<head>` script to prevent flash.

---

## 4. Hard Prohibitions
- No gradients anywhere.
- No heavy box shadows.
- No hardcoded hex values inside component files.
- No multi-sentence UI explanations, eyebrow pills above `<h1>`, or permanent instructional banners (enforced by `AGENTS.md` and `.agents/skills/minimal-ui-discipline`).
