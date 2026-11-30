# 06 — UI Redesign Architecture & Design Decisions (ADR)

This document records **what changed** in the Readily workspace redesign—moving from a top-navbar directory with text-heavy slot rows to a light left-sidebar workspace, avatar-based Pod cards, and a 2-column progressive-disclosure Detail Modal—and **why each architectural, UX, visual, and web-platform decision was made**.

---

## 1. Structural Shift Overview

```mermaid
flowchart LR
    subgraph Before["Previous UI Layout"]
        TN["Sticky Top Navbar<br/>(Nav + Persona Select + Theme)"]
        G2["2-Column Card Grid<br/>(Stacked Text Slot Bars)"]
        PG["Full-Page Navigation<br/>(/pods/[id] on every click)"]
        TN --> G2 --> PG
    end

    subgraph After["Redesigned Workspace Layout"]
        SB["Light Left Sidebar + Mobile Drawer<br/>(+ New Pod, Upload Flyer, 5 Views, Profile/Settings)"]
        G3["2–3 Column Scannable Grid<br/>(Ringed lg Host + md Peer Avatars + '+' Open Slots)"]
        MD["2-Column PodDetailModal<br/>(Left: Eligibility & Roadmap | Right: Inline Proof Gate)"]
        SB --> G3 --> MD
    end
```

| Surface | Previous Design | Redesigned Workspace | Core UX Gain |
| :--- | :--- | :--- | :--- |
| **Navigation Chrome** | Horizontal top bar (`TopNav.tsx`) | Fixed `w-60` light left sidebar (`AppSidebar.tsx`) + swipeable mobile `<dialog>` drawer | Frees vertical viewport height; scales cleanly to 5 views + live numeric badge + stacked primary actions |
| **Pod Card Density** | 2-column grid with vertical stacked text bars per slot | 2–3 column grid (`xl:grid-cols-3`) with horizontal circular avatars (`w-14` Host + `w-10` peers/open `+`) | Pre-attentive `< 200ms` scanning of Host credibility, squad size, and open seats |
| **Pod Inspection & Apply** | Full route change to `/pods/[id]` + separate modal per slot | In-place 2-column `PodDetailModal` with inline `Apply with proof` box (while preserving `/pods/[id]` deep links) | Zero loss of search/filter/scroll context; 2-click proof submission |
| **Utility Controls** | Inline header `<select>` and theme icon always visible | Consolidated into `SettingsModal` behind the sidebar footer gear icon | Quieter primary chrome; matches Google-style progressive disclosure |

---

## 2. Architecture & Design Decision Records (`ADR-01` – `ADR-10`)

### `ADR-01` — Light Left Sidebar Over Top Navbar or Dark Sidebar Rail
- **Decision**: Replace the horizontal top bar with a light-themed left sidebar (`var(--surface)` `#ffffff` in light mode, `1px solid var(--border)` right border) set against a subtly cooler workspace canvas (`var(--bg-subtle)` `#f2f4f8`), housing the Readily mark, stacked `+ New Pod` and `Upload Flyer` buttons, 5 view links, and a bottom user/settings footer.
- **Reasoning**:
  1. **Vertical Viewport Efficiency**: Moving chrome to the left lets the `Pods` heading, `<search>` bar, and top row of Pod cards sit immediately at the top of the viewport.
  2. **Visual Calm & Cohesion**: Dark sidebars next to light canvases create harsh luminance contrast and a heavy enterprise-dashboard feel. Keeping the sidebar on `var(--surface)` preserves Readily's Google Drive / Google Account calm neutral hierarchy while still adapting automatically to `#1e1f22` on `#16171a` in Dark Mode.
- **Alternatives Rejected**: Keeping a top navbar (crowded with 5 views + 2 primary CTAs) or using a hardcoded dark slate sidebar (violates light-first calm aesthetic and dark-mode token symmetry).

---

### `ADR-02` — Split Desktop `<header>` Sidebar + Dedicated Mobile `<dialog class="mobile-drawer">`
- **Decision**: Render a static `<header>` landmark (`hidden lg:block`) on desktop and a separate `<dialog className="mobile-drawer lg:hidden">` opened via `showModal()` on smaller viewports, using CSS `scroll-snap-type: x mandatory`, `IntersectionObserver`, and `@supports (animation-timeline: scroll())` backdrop fading.
- **Reasoning**:
  1. **Native Modality Without Fragile Polyfills**: Reusing one DOM node as both an always-visible sidebar and an overlay drawer prevents using `<dialog>` (which is always exposed as a dialog role) and forces `popover="manual"` plus manual `inert` management on sibling landmarks, manual `aria-modal` toggling, and manual `Escape`/focus-return plumbing.
  2. **Touch-Native Physics**: Driving the mobile sheet via horizontal scroll-snap lets touch users drag and flick the drawer with native momentum, while gating `@keyframes fade-drawer-backdrop` inside `@supports (animation-timeline: scroll())` prevents unsupported browsers from freezing `--drawer-backdrop` at its `0%` keyframe value.
  3. **Distinct Landmark Naming**: Labeling the desktop `<nav aria-label="Primary">` and the mobile sheet `<nav aria-label="Mobile navigation">` avoids duplicate unnamed navigation landmarks for screen readers.

---

### `ADR-03` — `<Suspense>`-Isolated Query Watchers to Preserve Static Prerendering
- **Decision**: Encapsulate `useSearchParams()` inside tiny `null`-rendering watcher components (`SearchViewWatcher` in `AppSidebar.tsx`, `LobbyViewSync` in `src/app/page.tsx`, and `FlyerPrefillSync` in `src/app/create/page.tsx`) wrapped in `<Suspense fallback={null}>`.
- **Reasoning**: Calling `useSearchParams()` directly inside a root layout component (`AppSidebar`) causes Next.js App Router static routes (`/`, `/create`, `/my-pods`, `/profile`) to bail out of static HTML generation or fail `next build`. Isolating the hook keeps 100% of the sidebar, `<search>` form, and Pod cards statically prerendered at build time (`○ Static`) while still reacting instantaneously to `/?view=explore`, `/?view=history`, `/?view=completed`, and `/create?event=...`.

---

### `ADR-04` — Asymmetric Avatar Role Slots (`w-14` Host vs `w-10` Peers & Dashed `+`)
- **Decision**: Replace stacked per-slot text rows on `PodCard` with a horizontal avatar strip where `Slot 1` (Host) renders at `56px` (`w-14 h-14`) with an emerald verification ring (`ring-2 ring-[var(--ok-text)]`), locked teammates render at `40px` (`w-10 h-10`) with concise `1–2 word` role captions (`UI/UX`, `Backend`, `Pitch Lead`), and open slots render as `40px` dashed `+` circles.
- **Reasoning**:
  1. **Two-Sided Trust Signifier**: Making the Host avatar noticeably larger with a verified ring visually encodes Readily's core rule—*the Host has skin in the game and locks `Slot 1` first*—without needing a single sentence of explanation (`Affordance Over Explanation`).
  2. **Higher Grid Density (`xl:grid-cols-3`)**: Eliminating 3–6 stacked full-width bars shrinks card height by ~35% and removes repetitive border noise, allowing 3 columns on desktop so students can compare 6–9 Pods at a glance.
  3. **Direct Open-Slot Affordance**: A dashed circular `+` placeholder universally signifies "empty seat—click to join," routing straight into that Pod's Proof-of-Readiness flow.

---

### `ADR-05` — Tokenized Inline SVG Portrait Avatars (`UserAvatar.tsx`)
- **Decision**: Build deterministic, illustrated SVG portraits per persona styled exclusively via CSS custom properties (`--av-bg-1..6`, `--av-skin-*`, `--av-hair-*`, `--av-shirt-*` in `src/app/globals.css`).
- **Reasoning**:
  1. **Human Recognition vs Initials Monotony**: Letter-initial circles make Pod cards look identical when scanning rapidly across a 3-column grid; distinct illustrated portraits make repeat Hosts and teammates (`Nadia`, `Rafa`, `Alicia`, `Kevin`, `Maya`, `Dion`) immediately recognizable across cards and modals.
  2. **Zero Network Dependency & Zero Hex Leaks**: External avatar URLs risk broken images offline, CORS issues, and layout shifts (`CLS`). Inline SVGs referencing CSS custom properties render instantaneously in SSR, adapt background tints automatically via `light-dark()`, and introduce **zero hardcoded hex literals in `.tsx`** (`0` `[TOK-1]` flags in `npm run audit:ui`).

---

### `ADR-06` — Progressive Disclosure via 2-Column `PodDetailModal` + Preserved `/pods/[id]` Route
- **Decision**: Open a wide (`48rem`) 2-column `<PodDetailModal>` when clicking `View details` / `Open pod`, a card title, or an open `+` slot on `/` and `/my-pods`, while keeping `/pods/[id]` accessible via `Full view` and direct URLs.
- **Reasoning**:
  1. **Context Preservation During Vetting**: Students vetting Pods filter by skill/category and compare multiple teams side-by-side. Opening the detail modal over the grid preserves scroll position, search state, and active filters, with instant `Escape` or backdrop-click return.
  2. **Cognitive Split (Evaluate Left, Act Right)**: Placing **Event + countdown, full description, Eligibility, and Readiness Roadmap** in the left column (`md:col-span-7`) and the numbered **Role-Locked Pod** slots in the right column (`md:col-span-5`) mirrors how a builder decides: *understand the goal & commitment on the left → claim a role slot with proof on the right*.
  3. **Deep-Link Integrity**: Retaining `/pods/[id]` ensures shareable links, bookmarks, and post-creation redirects (`/create` → `/pods/${podId}`) continue to work as first-class URLs.

---

### `ADR-07` — Deterministic 3-Stage Launchpad Flow Derived From `Pod.status`
- **Decision**: Compute the left-column **Launchpad flow** (`1. Role-Locked Lobby`, `2. Mutual Launch Check`, `3. Launched & Wrap-Up`) purely from `Pod.status` (`RECRUITING`, `VERIFYING`, `LAUNCHED`, `COMPLETED`) rather than adding mutable task-board or milestone state.
- **Reasoning**: Visualizes Readily's true lobby-and-launchpad lifecycle at a glance while strictly honoring `AGENTS.md`'s product boundary (*"Lobby & Launchpad, Not a Workspace — Never add kanban/task boards"*). Zero extra database tables or task-management maintenance are imposed on the team.

---

### `ADR-08` — Inline Proof-of-Readiness Form with Unified Validation
- **Decision**: Embed URL input (`${slot.requiredProofLabel} URL *` with dynamic placeholder + 1-click saved profile link chips) followed by `Role note *` (`20–240` chars with inline counter) and a primary `Submit proof` button directly inside open slot cards in `PodDetailModal`.
- **Reasoning**: Keeps form flow natural (inputs before primary CTA) and enforces identical Proof Gate validation (`isValidHttpsUrl` + `20–240` char human note) across both `PodDetailModal` and `ProofGateModal` without requiring nested modal stacking.

---

### `ADR-09` — Two-Tier Competition Directory & `PostCompetitionModal` + Consolidated `SettingsModal`
- **Decision**: Promote `Competition` to a first-class parent entity above `Pod` (`/` defaults to the `Official` / `Community` Competitions Directory with flyer-first `<CompetitionCard>` tiles routing to `/competitions/[id]`), replace `UploadFlyerModal` with `PostCompetitionModal.tsx` (`Post Competition` sidebar CTA supporting both `Official organizer` and `Community / unlisted` listings with optional poster image upload and `officialUrl`), and house `ThemeToggle`, the active-persona `<select>`, and `Reset workspace` inside `SettingsModal.tsx` behind the footer gear button.
- **Reasoning**:
  1. **Real Student Search Order**: Students search *which competition* to enter before looking for teammates. Leading with official competition flyers, team-size rules, and deadlines solves the cold-start lobby problem while automatically bounding child Pods (`minTeamSize..maxTeamSize`).
  2. **Authority Without Gatekeeping**: Separating `Official` (`Verified organizer`) and `Community` (`Unlisted / regional`) tabs keeps the primary directory authoritative without blocking campus or niche competitions.
  3. **Strict Boundary Preservation**: Readily links out to `officialUrl` for registration, submission, and judging rather than duplicating Devpost or adding in-app chat rooms.
  4. **Quiet Chrome**: Moving persona switching, workspace reset, and theme overrides behind the footer gear icon keeps the primary sidebar uncluttered while remaining 1 click away on every screen.

---

### `ADR-10` — Cross-Browser Top-Layer Transitions (`topLayer.ts`) & DOM-Level Channel Gating
- **Decision**: Centralize modal dismissal and animations in `src/lib/topLayer.ts` + `src/app/globals.css` using `@starting-style`, separate `transition-behavior: allow-discrete` declarations, `@media (prefers-reduced-motion)` guards, and a runtime `canTransitionDisplay()` probe that falls back to `[data-closing]` + `element.getAnimations()`, while keeping `Pod.handoffLink` unrendered (`Channel locked`) until `canViewGatedChannel` returns `true`.
- **Reasoning**:
  1. **Cross-Engine Reliability**: Including `allow-discrete` inside the `transition` shorthand causes older CSS parsers to drop the entire transition rule, and Firefox parses `transition-behavior: allow-discrete` without actually transitioning `display: none` on exit. Probing computed `display` behavior guarantees smooth `180ms` fade/scale transitions across Chromium, Safari, and Firefox (and `80ms` opacity-only fades under `prefers-reduced-motion: reduce`).
  2. **Strict Privacy Boundary**: Even inside the new `PodDetailModal` footer, `WhatsApp / Channel` renders as a non-interactive `Channel locked` pill (without an `href`) during `RECRUITING` and `VERIFYING`, ensuring external group invite URLs never leak in SSR HTML or client DOM prior to unanimous `LAUNCHED` confirmation.
