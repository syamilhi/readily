# 05 — Quality Gates, UI Discipline Linter & Automated Verification

## 1. Affordance-Over-Explanation UI Law

Readily enforces a strict interface-copy and visual-hygiene standard defined in [`AGENTS.md`](../AGENTS.md) and [`.agents/skills/minimal-ui-discipline/SKILL.md`](../.agents/skills/minimal-ui-discipline/SKILL.md):

> **Core Law:** Never narrate in prose what layout, shape, placement, iconography, or live state already communicates. If a user understands an element with the text covered up, delete the text.

### Copy Ceilings
| Element | Maximum Budget | Readily Implementation Examples |
| :--- | :--- | :--- |
| **Page Title (`<h1>`)** | `1–4 words`, zero subtitle sentence | `Pods`, `New pod`, `My pods`, `Profile` |
| **Section Heading (`<h2>`)** | `1–3 words` + optional tabular count | `Slots` (`1/3 locked`), `Hosted` (`2`), `Timeline` (`1`) |
| **Buttons** | `1–3 words` (verb-first) | `Submit proof`, `Accept & lock`, `Confirm ready`, `Release & promote` |
| **Status Signifiers** | `1–3 words` + Material Symbol | `Channel · Members only`, `Unlocks at launch`, `Recorded on timeline` |
| **Form Helper Text** | `0 words` by default | Replaced by inline tabular counters (`0/240 · min 20`) |
| **Input Placeholders** | `< 45 characters`, concrete example | `https://figma.com/file/...`, `Role, event, skill...` |
| **Feedback Banners** | Transient only (`4000ms`) | Shown only after mutations (`Slot locked`, `Profile saved`); zero permanent callouts |

---

## 2. AST Copy-Bloat & Token Scanner (`flag_ui_copy.mjs`)

Located at [`.agents/skills/minimal-ui-discipline/scripts/flag_ui_copy.mjs`](../.agents/skills/minimal-ui-discipline/scripts/flag_ui_copy.mjs) and wired to `npm run audit:ui`, the scanner parses every `.tsx` and `.jsx` file in `src/` into a TypeScript AST (`ts.createSourceFile`) and enforces **8 deterministic rules**:

| Rule Code | Violation Detected | AST / Pattern Check |
| :--- | :--- | :--- |
| **`[OE-1]`** | **Eyebrow Badge Bloat** | Any `rounded-full` pill element placed directly above an `<h1>` sibling. |
| **`[OE-2]`** | **Manifesto / Pitch Copy** | Marketing taglines inside app screens (`"no swiping"`, `"no chaotic"`, `"high-trust"`, `"signal-to-noise"`, etc.). |
| **`[OE-3]`** | **Tutorial / Mechanical Narration** | Flow narration (`"you cannot"`, `"once all"`, `"automatically unlocked"`, `"click to confirm"`, `"if a member disappears"`). |
| **`[OE-4]`** | **Long Explanatory Prose** | Any visible JSX text block `>= 60` characters or containing `>= 2` sentences (excluding `.visually-hidden` AT text). |
| **`[OE-5]`** | **Policy / Guardrail Callout** | Static privacy/fairness paragraphs (`"remain hidden until"`, `"shared only after"`, `"logged transparently"`). |
| **`[OE-6]`** | **Verbose Placeholder** | Any static `placeholder` attribute `>= 45` characters (matching `SKILL.md`'s `< 45 chars` ceiling). |
| **`[OE-7]`** | **Verbose Empty / Meta Narration** | Wordy empty states or demo narration (`"signed in as"`, `"demo data"`, `"you haven't locked"`, `"explore open slots to join"`). |
| **`[TOK-1]`** | **Hardcoded Hex Color** | Any string or template literal matching `/#[0-9a-fA-F]{3,8}\b/` (excluding `href="#..."` document anchors). |

When `totalFlags > 0`, the scanner prints file-and-line diagnostics and sets `process.exitCode = 1` so regressions fail CI and pre-release checks immediately.

---

## 3. Automated Test Suite (`npm test`)

Readily uses Node's built-in test runner (`node:test` + native TypeScript execution) across three test files in `src/lib/__tests__/`, requiring zero third-party test-runner bloat:

### Suite 1 — Domain Engine Unit & Lifecycle Tests (`src/lib/__tests__/domain.test.ts` · 9 tests)
1. **URL & Academic Domain Validation**: Verifies `isValidHttpsUrl` (`https://` required; `http://`, `javascript:`, and `localhost` rejected) and `isCampusEmail` (`.ac.id`, `.edu`, `.edu.sg`, `.ac.uk` verified; consumer domains unverified).
2. **Non-Punitive Reliability Math**: Confirms `computeReliabilityScore` starts at `100` for `0` pods, rewards completions, and applies proportional deductions only on documented `ghostFlags`.
3. **Competition Creation & Team-Size Enforcement**: Verifies `createCompetition` validates `https://` `officialUrl`, `minTeamSize <= maxTeamSize`, and registration/submission date order across `OFFICIAL` and `COMMUNITY` tiers, and verifies `createPod` rejects slot counts exceeding the parent competition's `maxTeamSize`.
4. **Pod Creation & `≤ 28d` Window Guard**: Rejects `35`-day windows, binds `competitionId`, inherits `eventTag`, and creates a 3-slot Pod with `Slot 1` locked to Host (`isHostSlot: true`) and `Slots 2..3` `OPEN`.
5. **Proof-of-Readiness Gate & Anti-Hoarding**: Blocks Host self-application, `http://` proof links, `< 20` char pitches, and duplicate active applications in the same Pod; verifies `withdrawApplication`.
6. **Full Lifecycle & Privacy Gate (`RECRUITING → VERIFYING → LAUNCHED → COMPLETED`)**:
   - Accepting `Alicia` on Slot 2 auto-queues sibling pending applicant `Maya` as `BACKUP`.
   - Accepting `Rafa` on Slot 3 locks all slots and transitions the Pod to `VERIFYING` with `verifyingExpiresISO`.
   - Confirms `canViewGatedChannel` is `false` during `VERIFYING`, flips to `true` for locked teammates upon unanimous `confirmLaunchReady` (`LAUNCHED`) while remaining `false` for outsiders (`u-dion`), and increments `podsCompleted` once all teammates `confirmCompletion` (`COMPLETED`).
7. **Ghost Recovery, Backup Promotion & Two-Sided Fairness**:
   - Releasing `Maya` as `'Unresponsive'` and promoting `Alicia` writes an immutable `SlotReleaseAudit`, increments `Maya`'s `ghostFlags` (`+1`), moves the Pod to `VERIFYING` for `Alicia`'s readiness check, and re-launches without double-counting `Nadia`'s `podsLaunched`.
   - Releasing `Dion` under `'Mutual withdrawal'` without a backup records an audit entry with **`0` `ghostFlags`** and reopens the slot (`RECRUITING`).
   - Blocks releasing a teammate who has already confirmed completion.
8. **Auto-Expiry & Profile Verification**: Advances clock `+20d` to confirm `reconcileExpirations` marks stale `RECRUITING` pods `EXPIRED` without touching `LAUNCHED` pods, and verifies `updateUserProfile` updates `isCampusVerified` while preserving omitted `resume` URLs.
9. **6-Node Vetting Registration & Authentication**: Enforces campus email, strong password, Student ID, 3+ skills, work proof URL, CV/LinkedIn URL, shipped summary, and anti-ghosting pledge, plus sign-out and credential sign-in.

### Suite 2 — Repository Persistence & Self-Healing (`src/lib/__tests__/repository.test.ts` · 3 tests)
1. **Seed Bootstrap & Mutation Persistence**: Verifies initial load populates clean-slate seed state (`competitions >= 6`, `pods >= 5`) and persists `save()` mutations across reloads.
2. **Corrupted & Legacy Storage Self-Healing**: Injects malformed JSON (`"{broken-json"`), invalid object schemas (`{"wrong":true}`), missing `competitions` arrays, and legacy non-competition categories into `localStorage`, verifying automatic recovery back to valid seed state.
3. **Workspace Reset**: Confirms `reset()` restores all seeded personas, competitions, and pods cleanly.

### Suite 3 — Live Production Server HTTP & Semantic HTML Audit (`src/lib/__tests__/http-render.test.ts` · 3 tests)
Spawns an actual production `next start` server on `127.0.0.1:3291` and fetches all 15 routes (`/`, `/login`, `/register`, `/create`, `/my-pods`, `/profile`, `/competitions/comp-gdg`, `/competitions/comp-campus-pitch`, `/competitions/unknown-comp`, `/pods/pod-gdg`, `/pods/pod-fintech`, `/pods/pod-edge-ai`, `/pods/pod-transit`, `/pods/pod-health`, `/pods/unknown-pod-id`):
1. **HTTP 200, Landmarks & Heading Outline**: Asserts HTTP `200`, `<meta name="color-scheme" content="light dark">`, `<header>`, `<nav aria-label="Primary">`, `<main>`, `Skip to content`, and **exactly one `<h1>`** per route.
2. **Competitions Directory, Competition Lobby & Auth Semantics**: Asserts native `<search>` landmark, `Official`/`Community` tabs, `Post Competition`, `Open lobby`, `Host a Pod`, `Official site`, `Host first pod`, and proper `autocomplete` attributes on `/login` and `/register`.
3. **HTML-Level Channel Gating**: Verifies `handoffLink` Discord URLs are **absent** from rendered HTML on `RECRUITING` (`pod-gdg`) and `VERIFYING` (`pod-edge-ai`) routes, and **present** on `LAUNCHED` (`pod-transit`) for locked member `Nadia`.

---

## 4. Verification Benchmark Summary

All four quality gates pass with zero errors and zero warnings against the workspace:

| Gate | Command | Result |
| :--- | :--- | :--- |
| **UI Copy & Token Hygiene** | `npm run audit:ui` | `0 UI discipline flag(s) across 20 TSX/JSX file(s)` |
| **Gradient & Shadow Restraint** | `grep -rn 'bg-gradient\|shadow-' src/app src/components` | `0 matches` (strictly `1px` hairline borders & flat tokens) |
| **Static Type Safety** | `npm run typecheck` | `0 errors` (`tsc --noEmit`, TypeScript `5.9.3`) |
| **Production Build** | `npm run build` | `✓ Compiled successfully` (Next.js `16.4.6` Turbopack; 6/6 static & dynamic routes) |
| **Automated Test Suites** | `npm test` | `13/13 passing` across 3 suites (`~680ms` total including live HTTP server audit) |
