---
name: minimal-ui-discipline
description: >-
  Enforces minimalist, high-trust Google-product UI craft (Google Search, Drive, Account standard:
  tokenized light/dark neutral palette, single blue accent, pill buttons, thin-bordered rounded cards,
  Material Symbols) and systematically flags and removes over-explaining interface copy where layout,
  shape, placement, or visual state already communicates intent. Use whenever designing, building,
  refactoring, or auditing UI components, pages, modals, forms, or copy.
---

# Minimalist UI Discipline & Anti-Overexplaining Protocol

Interface prose is a crutch for unclear UI. Senior product interfaces (Google Search, Drive, Account, Linear) communicate structure through **hierarchy, whitespace, proximity, shape, state color, and crisp data**—leaving text strictly for nouns, verbs, values, and genuine exceptions.

---

## 1. The Affordance-First Mental Model

Before writing or keeping any visible string in JSX, test it against the **4 Silent Communicators**:

1. **Placement & Proximity**: Grouping an input, counter, and pill button inside a thin-bordered card already communicates their relationship.
2. **Shape & Control Affordance**: A pill search input with a `search` icon already says search; a URL field with placeholder `https://figma.com/file/...` already asks for a Figma link.
3. **Visual State & Iconography**: A `lock` Material Symbol + `Members only` communicates gated access cleaner than a 22-word privacy paragraph.
4. **Live Data**: `2/3 locked · 12d left` communicates urgency and progress without a tutorial sentence.

---

## 2. The 7-Class Over-Explanation Taxonomy

When auditing a file, classify every flagged string with one of these codes:

| Code | Smell | What It Looks Like | Fix |
| :--- | :--- | :--- | :--- |
| **`[OE-1]`** | **Eyebrow Badge Bloat** | Decorative rounded pill above `<h1>` | Delete pill; let `<h1>` lead cleanly. |
| **`[OE-2]`** | **Manifesto / Pitch Copy** | Product-marketing tagline inside a functional screen | Delete. Users are already inside the product. |
| **`[OE-3]`** | **Tutorial / Mechanical Narration** | Sentences explaining flows (*"You cannot join by clicking..."*, *"Once locked..."*) | Delete prose; enforce via the control itself. |
| **`[OE-4]`** | **Redundant Section Subtitle** | Sentence under `<h2>`/`<h3>` describing the cards/rows directly below | Delete subtitle; use `Heading` + inline tabular count. |
| **`[OE-5]`** | **Policy / Guardrail Callout** | Static info box explaining visibility, fairness, or audit logging | Compress to a `2–3 word` signifier (`Members only`, `Recorded`) or delete. |
| **`[OE-6]`** | **Label–Helper–Placeholder Triplication** | Label + explanatory subtext + descriptive placeholder repeating each other | Keep short Label (`1–2 words`) + concrete Placeholder (`< 45 chars`); delete helper. |
| **`[OE-7]`** | **Verbose Empty / Meta States** | Multi-sentence empty states or demo-instruction bars | Compress to `2–4 words` + single action link. |

For tokenized before/after JSX rewrites, read [references/before-after-patterns.md](./references/before-after-patterns.md).

---

## 3. Google Minimalist Visual & Copy Standard

### Visual Craft Checklist
- **Tokens Only**: Every color, border, surface, and status pill must reference CSS variables (`var(--surface)`, `var(--border)`, `var(--text)`, `var(--accent)`, `var(--ok-*)`, `var(--warn-*)`, `var(--danger-*)`). Zero hardcoded hex colors in component files.
- **Light & Dark Mode**: Both themes must preserve AA+ contrast and calm neutral hierarchy (`#ffffff` / `#f8f9fa` light; `#131314` / `#1e1f20` dark; single Google Blue accent `#1a73e8` / `#8ab4f8`).
- **Geometry**: Pill-shaped buttons (`rounded-full`), rounded cards (`16px`) with `1px` thin borders (`var(--border)`), zero gradients, zero heavy shadows.
- **Typography**: `Inter` / Google Sans / `Roboto` with restrained weights (`400`, `500`); `Roboto Mono` (`tabular-nums`) for numbers, dates, countdowns, and percentages.
- **Icons**: **Material Symbols Outlined** (`opsz=20, wght=400`), used only for navigation, input prefixes, status signifiers, and icon-only buttons.
- **Motion & Focus**: Subtle `150ms` color/border transitions; visible `2px solid var(--accent)` focus rings on all interactive elements.

### Copy Budget
- **Page Heading**: `1–4 words`. Zero subtitle paragraph.
- **Section Heading**: `1–3 words` (+ optional inline tabular count).
- **Button**: `1–3 words`, verb-first (`Submit proof`, `Accept & lock`, `Release slot`).
- **Status Chip**: `1–2 words` (`Open`, `Locked`, `Backup`, `Launched`).
- **Form Field**: Short noun label + concrete example placeholder (`< 45 chars`). Helper text is `0 words` by default.
- **Banners**: Allowed **only** for transient feedback (saved, error, pending count). Never permanent explanatory wallpaper.

---

## 4. Audit & Refactor Workflow

### Step 1 — Run the AST Copy-Bloat Scanner
```bash
node .agents/skills/minimal-ui-discipline/scripts/flag_ui_copy.mjs src
```

### Step 2 — Run the Token & Icon Hygiene Check
Verify zero hardcoded hex values in `.tsx`/`.jsx` files and consistent Material Symbols usage:
```bash
grep -rn '#[0-9a-fA-F]\{3,6\}' src/app src/components || echo "Clean: tokens only"
```

### Step 3 — Apply the Cover-Up Test
For every flagged line:
1. Mentally cover the text.
2. If layout, shape, icon, or data already makes it obvious → **Delete**.
3. If one constraint still needs signaling → Replace with a `1–3 word` badge, icon + label, or inline counter.
4. Collapse any empty wrapper `<div>`s or bloated header cards left behind so content starts high in the viewport.

### Step 4 — Verify Compilation & Accessibility
Run `npx tsc --noEmit && npm run build` and confirm both light and dark modes preserve clean contrast and focus states.
