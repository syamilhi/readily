# Readily — Workspace Analysis & Engineering Documentation

**Readily** is a minimalist, high-signal lobbying and team-up launchpad for credible students and builders (`Role-Locked Pods → Proof-of-Readiness Gate → Mutual Launch → Step Out of the Way`).

This `docs/` directory serves as the complete architectural, product, design-system, and implementation record of the current workspace.

---

## 1. Documentation Sitemap

| Document | Scope |
| :--- | :--- |
| **[01 — Product & Lifecycle](./01-product-and-lifecycle.md)** | Product boundaries, core mechanics, `RECRUITING → VERIFYING → LAUNCHED → COMPLETED / EXPIRED` lifecycle, Ghost Recovery, Reliability Ledger formula, and edge-case resolutions. |
| **[02 — Domain & Data Layer](./02-domain-and-data-layer.md)** | Layered architecture, TypeScript data schema (`src/types/readily.ts`), pure domain engine (`src/lib/domain.ts`), `ReadilyRepository` persistence & self-healing, deterministic SSR hydration, seeded personas/pods, and production Supabase/Firebase adapter guide. |
| **[03 — Design System & Theming](./03-design-system-and-theming.md)** | Google Minimalist visual standard, full light/dark CSS custom property catalog (`src/app/globals.css`), FOUC-free `<meta name="color-scheme">` + `light-dark()` theming, typography, Material Symbols, and reusable CSS primitives. |
| **[04 — UI Screens & Web Platform](./04-ui-screens-and-web-platform.md)** | Walkthrough of all Next.js App Router screens (`/` Competitions Directory, `/competitions/[id]` Competition Lobby, `/pods/[id]`, `/create`, `/my-pods`, `/profile`, `/login`, `/register`) and shared components, native `<dialog>` modals with light-dismiss & CSS scroll containment, deferred `:user-invalid` + ARIA validation bridge, `<search>` landmark, and WCAG accessibility patterns. |
| **[05 — Quality Gates & Verification](./05-quality-gates-and-verification.md)** | Affordance-over-explanation UI law (`AGENTS.md`), AST copy/token scanner (`flag_ui_copy.mjs`), 3-suite automated test harness (`domain`, `repository`, live `next start` HTTP/HTML audit), and verification benchmarks. |
| **[06 — UI Redesign & Decisions (ADR)](./06-ui-redesign-and-decisions.md)** | Complete documentation of the sidebar, avatar PodCard, and 2-column `PodDetailModal` redesign alongside the 10 Architecture & Design Decisions (`ADR-01`–`ADR-10`) explaining the reasoning behind every choice. |
| **[07 — Strict UI & Feature Audit](./07-strict-ui-and-feature-audit.md)** | Strict code-level and screenshot-backed audit of all 16 UI, auth, privacy, and product-boundary misalignments, plus resolution log. |

---

## 2. Current Workspace Snapshot

### Technology Stack

| Layer | Package / Tool | Version | Role |
| :--- | :--- | :--- | :--- |
| **Framework** | `next` (App Router + Turbopack) | `16.4.6` | Routing, SSR/SSG prerendering, production server |
| **UI Runtime** | `react` / `react-dom` | `19.3.1` | Component model, hooks, client interactivity |
| **Styling** | `tailwindcss` / `@tailwindcss/postcss` | `4.3.5` | Utility layout paired with CSS custom property design tokens |
| **Language** | `typescript` | `5.9.3` | Strict static typing (`strict: true`, `allowImportingTsExtensions: true`) |
| **Iconography** | Material Symbols Outlined | `opsz=20, wght=400` | Restrained navigation, input prefix, and lock/status signifiers |
| **Test Runner** | `node:test` + `node:assert/strict` | Node `v26.12.0` | Zero-dependency native TypeScript unit, repository, and HTTP render tests |
| **UI Discipline Gate** | `flag_ui_copy.mjs` (TypeScript AST) | Workspace script | Enforces copy budgets (`[OE-1]..[OE-7]`) and zero hardcoded hex colors (`[TOK-1]`) |

### Directory & Line-Count Inventory (`7,520` lines across 29 source/config files)

```text
readily/
├── AGENTS.md                                                    (48 lines)   Workspace product & UI law
├── package.json                                                 (27 lines)   Scripts & ESM Next.js 16 dependencies
├── tsconfig.json                                                (42 lines)   Strict TypeScript configuration
├── next.config.ts                                                (7 lines)   Next.js strict-mode config
├── postcss.config.mjs                                            (7 lines)   Tailwind v4 PostCSS plugin
├── .agents/
│   └── skills/minimal-ui-discipline/
│       ├── SKILL.md                                             (87 lines)   Affordance-first UI protocol
│       ├── references/before-after-patterns.md                 (135 lines)   Tokenized JSX transformation patterns
│       └── scripts/flag_ui_copy.mjs                            (287 lines)   AST UI copy-bloat & hex-token scanner
├── docs/                                                                     Complete engineering documentation
└── src/
    ├── types/
    │   └── readily.ts                                          (180 lines)   Core entities, DTOs & DomainResult<T>
    ├── lib/
    │   ├── domain.ts                                           (927 lines)   Pure state machine, validators & privacy gates
    │   ├── repository.ts                                        (76 lines)   Typed ReadilyRepository + localStorage adapter
    │   ├── topLayer.ts                                         (126 lines)   Smooth <dialog> exit & light-dismiss helper
    │   └── __tests__/
    │       ├── domain.test.ts                                  (426 lines)   Domain lifecycle & edge-case unit suite
    │       ├── repository.test.ts                               (86 lines)   Persistence, self-healing & reset suite
    │       └── http-render.test.ts                             (128 lines)   Live Next.js server HTML & privacy audit
    ├── data/
    │   └── seed.ts                                             (536 lines)   SSR_ANCHOR_DATE + 6 personas + 5 lifecycle pods
    ├── context/
    │   └── ReadilyContext.tsx                                  (308 lines)   Thin React state/repository/notice provider
    ├── components/
    │   ├── AppShell.tsx                                       Auth-aware shell switching sidebar vs auth header
    │   ├── AppSidebar.tsx                                     Light left sidebar + mobile swipeable drawer
    │   ├── CompetitionCard.tsx                                Flyer-first competition card (Official / Community)
    │   ├── CompetitionFlyer.tsx                               Fixed-aspect competition poster (image or tokenized SVG)
    │   ├── FormValidationBridge.tsx                           :user-invalid <-> aria-invalid + live announcer
    │   ├── MaterialIcon.tsx                                   CLS-safe Material Symbols Outlined wrapper
    │   ├── PodCard.tsx                                        Avatar-based Pod card (lg Host + md member slots)
    │   ├── PodDetailModal.tsx                                 2-column Detailed Information & inline Proof modal
    │   ├── PostCompetitionModal.tsx                           Organizer / Community competition publishing modal
    │   ├── ProofGateModal.tsx                                 Native <dialog> Proof-of-Readiness modal
    │   ├── ReleaseSlotModal.tsx                               Native <dialog> Ghost Recovery & Backup modal
    │   ├── SettingsModal.tsx                                  Appearance, persona switch & workspace reset modal
    │   ├── StatusChip.tsx                                     Semantic status pills (Pod, Slot, Application)
    │   ├── StudentCredibilityCard.tsx                         Two-sided academic, link & reliability card
    │   ├── ThemeToggle.tsx                                    System-aware Light/Dark color-scheme toggle
    │   ├── TopLayerToast.tsx                                  Native popover="manual" top-layer feedback toast
    │   └── UserAvatar.tsx                                     Tokenized SVG portrait avatars + Host ring
    └── app/
        ├── globals.css                                        Light/Dark tokens, <dialog>, toast & form primitives
        ├── layout.tsx                                         Root HTML shell & FOUC-free color-scheme init
        ├── page.tsx                                           / — Two-Tier Competitions Directory (Official / Community) & Open Pods view
        ├── competitions/[id]/page.tsx                         /competitions/[id] — Competition Lobby (flyer, rules, pods)
        ├── create/page.tsx                                    /create — Host-driven Pod creation bound to a Competition
        ├── login/page.tsx                                     /login — Vetted member sign-in + local preview
        ├── register/page.tsx                                  /register — 6-node builder application & live preview
        ├── my-pods/page.tsx                                   /my-pods — Hosted, Joined & Submissions views
        ├── profile/page.tsx                                   /profile — Live Credibility Card & full profile form
        └── pods/[id]/page.tsx                                 /pods/[id] — Pod Workspace, Queue & Timeline
```

---

## 3. Clean-Slate Evolution (`b5afce1` → `93915a3`)

The workspace underwent a comprehensive clean-slate architectural and UI transformation from the initial prototype (`b5afce1`) to the current implementation (`93915a3`):

| Area | Initial Prototype (`b5afce1`) | Current Clean-Slate Implementation (`93915a3`) |
| :--- | :--- | :--- |
| **Product Scope** | Included post-launch 3-stage `Milestone` & `MilestoneCheckin` project-management tracking (`src/lib/milestones.ts`), blurring the boundary with task suites. | Removed milestone workspace bloat completely; enforces `Post → Proof → Mutual Launch → Step Out of the Way` with lightweight Ghost Recovery and 1-Click Wrap-Up. |
| **Pod Lifecycle** | 3 states (`RECRUITING`, `ACTIVE`, `COMPLETED`); no recruitment window cap, no mutual readiness check, no auto-expiry. | 5 states (`RECRUITING`, `VERIFYING`, `LAUNCHED`, `COMPLETED`, `EXPIRED`) with ≤28-day recruitment windows, 48h `verifyingExpiresISO` readiness confirmation, and automatic expiry reconciliation. |
| **Domain Architecture** | 572-line `ReadilyContext.tsx` mixing React state, `localStorage` IO, and business rules directly in UI context. | Pure, zero-dependency domain engine (`src/lib/domain.ts`) + typed `ReadilyRepository` interface (`src/lib/repository.ts`) + thin 303-line `ReadilyContext.tsx`. |
| **Privacy & Gating** | Contact handles unlocked prematurely upon slot lock; external channel not gated behind mutual team readiness. | Both `Pod.handoffLink` and `UserProfile.contactHandle` stay strictly hidden until `Pod.status === 'LAUNCHED'` (or `'COMPLETED'`) and viewer occupies a locked `RoleSlot` in that Pod. |
| **Reliability Fairness** | Penalized builders via milestone ratios; lacked neutral onboarding state and mutual withdrawal distinction. | Neutral `New` state when `podsLaunched === 0`; non-punitive score formula (`podsCompleted / (podsCompleted + ghostFlags) - 5 * ghostFlags`) that never penalizes in-flight pods; `Mutual withdrawal` logs an audit entry with zero penalty. |
| **Modals & Overlays** | Custom `<div>` overlay modals requiring manual backdrop/Escape handling. | Native HTML `<dialog>` opened via `showModal()` with declarative `closedby="any"`, pointer-coordinate fallback, and pure CSS `overscroll-behavior: contain` scroll lock. |
| **Theming & Dark Mode** | JS-only `data-theme` attribute without `<meta name="color-scheme">` or native browser UI adaptation; risked hydration drift. | `<meta name="color-scheme" content="light dark">` + synchronous inline `<head>` script + CSS `light-dark()` + `:has()` override mapping + `prefers-color-scheme` fallback + deterministic `SSR_ANCHOR_DATE` hydration. |
| **Icons & Dependencies** | Included unused `lucide-react` alongside Google Fonts; Next.js `15.2.4`. | Upgraded to Next.js `16.4.6` (Turbopack), React `19.3.1`, Tailwind `4.3.5`, TypeScript `5.9.3`; removed `lucide-react` in favor of a single CLS-safe `<MaterialIcon>` wrapper. |
| **Verification & Linting** | Zero automated tests; UI copy scanner exited `0` even on violations and allowed placeholders up to 65 chars. | 13 automated tests across 3 suites (unit, repository, and live HTTP server HTML audit) + strict `flag_ui_copy.mjs` enforcing `< 45` char placeholders, zero hardcoded hex colors, and exit code `1` on violations. |

---

## 4. Quick Commands

```bash
# Start local development server
npm run dev

# Run AST UI copy-bloat & hardcoded-hex audit (must report 0 flags)
npm run audit:ui

# Run strict TypeScript typecheck
npm run typecheck

# Create optimized production build (Next.js 16 Turbopack)
npm run build

# Run all 13 domain, repository, and live HTTP render tests
npm test
```
