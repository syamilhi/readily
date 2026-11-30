# 07 — Strict UI, Visual & Feature-Intention Audit

> **Scope:** Full code-level and visual inspection of the Readily web application (`src/`), design tokens (`globals.css`), product boundaries (`AGENTS.md`, `docs/01`–`06`), and 13 live headless Chrome captures across Desktop Light (`1440px`), Desktop Dark (`1440px`), and Mobile (`390px`).  
> **Standard Applied:** Competition-only Lobby & Launchpad (`Role-Locked Pods → Proof-of-Readiness Gate → Mutual Launch → Step Out of the Way`) + Google Search / Drive / Account minimalism + Affordance Over Explanation (`AGENTS.md`).

---

## Executive Scorecard

| Dimension | Verdict | Primary Gap |
| :--- | :--- | :--- |
| **Visual Token System & Dark Mode** | **Strong** | Clean `light-dark()` neutral palette, zero hardcoded hexes, crisp contrast in both light and dark modes. |
| **Card & Form Layout Craft** | **Needs Tightening** | Two-line oval pill wrapping (`Case Competition`, `Design & Pitch`), heavy truncation in 3-col cards, misaligned `/profile` email input, contradictory green `lock_open` icon on `/register`. |
| **Navigation & Information Architecture** | **Misaligned** | `Open Pods` uses a `chat_bubble` icon ("Not a Chat Room" violation!) and renders the exact same 5 pods (including `Completed`!) as `Explore Opportunities`. |
| **Feature-to-Product Alignment** | **Misaligned in Key Places** | `PodDetailModal` still carries old 3-stage milestone tracker labels (`Submit Problem Outline / Prototype / Final Check`), a fabricated `100% Eligible` badge, and an inverted inline proof form. |
| **Auth, Privacy & Data Integrity** | **Critical Gaps** | Signed-out sessions fall back to `u-nadia` across `/pods/[id]`, `/my-pods`, `/create`, `/profile`, and `/`, leaking gated channel links/contacts; saving `/profile` silently deletes `links.resume`. |
| **Docs-to-Code Parity** | **Drifted** | `/login`, `/register`, `AppShell.tsx`, and the 6-node onboarding schema are absent from `docs/README.md` and `docs/01`–`04`. |

---

## P0 — Critical Functional, Privacy & Data-Integrity Misalignments

### 1. Signed-Out Session Fallback Leaks Gated Channels, Contacts & Mutations
- **Files:** `src/context/ReadilyContext.tsx:151-158, 197-283`, `src/app/pods/[id]/page.tsx:31, 112-130`, `src/app/page.tsx:202`, `src/app/my-pods/page.tsx:13`, `src/app/create/page.tsx:49`, `src/app/profile/page.tsx:12`, `src/components/AppSidebar.tsx:54-77, 399`, `src/components/SettingsModal.tsx:80-99`.
- **What Happens:** Signing out sets `state.isAuthenticated = false`, but `ReadilyContext` still resolves `currentUser` to `state.users[0]` (`u-nadia`) and never guards action handlers against `!isAuthenticated`.
- **Broken Consequences:**
  1. Opening `/pods/pod-transit` while signed out treats the guest as `Nadia` → `canViewGatedChannel` returns `true` → **exposes the private Discord invite URL and locked teammates' WhatsApp/Discord handles** in the DOM.
  2. Signed-out guests visiting `/my-pods`, `/create`, or `/profile` can view Nadia's pods, publish pods as Nadia, and edit Nadia's profile.
  3. The Lobby (`/`) passes `currentUser.id` to `PodCard`, showing Host-only `Review (3)` and `Confirm ready` buttons to logged-out visitors; the sidebar still shows the `4` badge on `My Pods`, and the mobile top bar's `New Pod` link (`AppSidebar.tsx:399`) routes to `/create` without checking `isAuthenticated`.
  4. `SettingsModal` still shows `Nadia Kusuma` selected inside `Active member` when signed out.
- **Fix:** Expose `currentUser: UserProfile | null` (or pass `viewerId = isAuthenticated ? currentUser.id : ''`) consistently across every page/component, guard all mutations in `ReadilyContext` when `!isAuthenticated`, hide `My Pods` badge when signed out, and gate `/create`, `/my-pods`, and `/profile` cleanly behind sign-in.

### 2. Silent Data Loss When Saving `/profile` After `/register`
- **Files:** `src/app/register/page.tsx:284-306`, `src/app/profile/page.tsx:100-120`, `src/lib/domain.ts:953`.
- **What Happens:** `/register` requires `studentId`, `links.resume`, `shippedSummary`, and `preferredMode`. However, `/profile` neither renders nor passes those fields—and `handleUpdateProfile` constructs a fresh `links` object omitting `resume`, which `updateUserProfile` writes directly as `links: cleanedLinks`.
- **Broken Consequence:** The first time a newly registered user clicks **Save profile** on `/profile`, their verified **CV / Resume URL (`links.resume`) is silently erased**, and they have no way to edit their `shippedSummary`, `studentId`, or `preferredMode`.
- **Fix:** Either preserve existing `links.resume` and add `CV / Resume URL` + `Shipped work summary` inputs on `/profile`, or trim redundant signup fields if they aren't core to the Lobby workflow.

### 3. Host Can Ghost-Flag a Teammate Who Already Confirmed Completion
- **Files:** `src/lib/domain.ts` (`releaseSlot`), `src/app/pods/[id]/page.tsx:352-358`, `src/components/PodDetailModal.tsx:487-493`.
- **Visual Evidence:** In `06-pod-transit-launched.png`, Slot 2 (`Maya Salsabila`) displays **`Locked`** + **`✓ Done`** (`completionConfirmed: true`) directly beside an active red **`Release slot`** button.
- **Misalignment:** Violates two-sided fairness (`AGENTS.md` §1). A Host can still release a teammate with `+1 ghost flag` *after* that teammate already completed the competition and clicked `Confirm completed`.
- **Fix:** Restrict `releaseSlot` to non-host slots where `!slot.completionConfirmed` (or disallow ghost-flag penalties once a member has confirmed completion).

![Launched Pod showing Done chip alongside active Release slot button](./audit-screenshots/06-pod-transit-launched.png)

---

## P1 — Major Feature-Intention & Product-Boundary Misalignments

### 4. Stale 3-Stage Milestone Tracker Drift Inside `PodDetailModal`
- **File:** `src/components/PodDetailModal.tsx:41-81, 367-409`.
- **What Happens:** `getRoadmapStages` renders:
  - `Stage 1: Submit Problem Outline` (mapped to `RECRUITING`)
  - `Stage 2: Submit Prototype/Draft` (mapped to `VERIFYING`)
  - `Stage 3: Final Submission Check` (mapped to `LAUNCHED` / `COMPLETED`)
- **Why It's Misaligned:**
  1. Directly contradicts `AGENTS.md` §1 (*"Lobby & Launchpad, Not a Workspace — Never add kanban/task boards"*) and `docs/01-product-and-lifecycle.md` (*"Removed milestone workspace bloat completely"*).
  2. Factually mislabels the actual Pod state machine: during `RECRUITING` teams are locking role slots (not submitting a problem outline); during `VERIFYING` locked members click `Confirm ready` within 48h (not submitting a prototype/draft).
- **Fix:** Replace the 3-stage milestone labels with Readily's actual Launchpad lifecycle:
  - `1. Role-Locked Lobby` (`RECRUITING` — fill slots via Proof-of-Readiness)
  - `2. Mutual Launch Check` (`VERIFYING` — 48h readiness confirmation)
  - `3. Launch & Wrap-Up` (`LAUNCHED` → `COMPLETED` — channel unlocked, 1-click completion)

### 5. Duplicate Sidebar Views (`Explore Opportunities` vs `Open Pods`) & Anti-Pattern `chat_bubble` Icon
- **Files:** `src/components/AppSidebar.tsx:183-217`, `src/app/page.tsx:53-68`.
- **Visual Evidence:** Look at the left sidebar in `01-lobby-desktop-light.png` and `02-lobby-desktop-dark.png`:
  - **`Open Pods`** uses Material Symbol **`chat_bubble`** in an app explicitly defined as **not a chat room**.
  - Clicking **`Open Pods`** (`view === 'open'`) renders all 5 pods—including **`Launched`** (`pod-transit`) and **`Completed`** (`pod-health`)—identical to **`Explore Opportunities`** (`view === 'explore'`). Both routes have zero filtering difference!
  - Visiting `/pods/pod-transit` (`Launched`) or `/pods/pod-edge-ai` (`Verifying`) still highlights `Open Pods` in the sidebar (`AppSidebar.tsx:196`).
- **Fix:**
  1. Replace `chat_bubble` with a non-chat icon (`workspaces`, `groups`, or `view_grid`).
  2. Either collapse `Explore Opportunities` + `Open Pods` into a single **`Pods`** lobby link (relying on the existing `Open only` toggle), **or** make `Open Pods` strictly filter to `pod.status === 'RECRUITING'`.
  3. Collapse overlapping `History` + `Completed Pods` into one clean **`Archive`** (or **`Completed`**) view so the sidebar stays crisp and unambiguous.

![Lobby Desktop Light showing chat_bubble icon, all 5 pods under Open Pods, and 2-line oval category pills](./audit-screenshots/01-lobby-desktop-light.png)

### 6. Inverted & Inconsistent Inline Proof Form Inside `PodDetailModal`
- **File:** `src/components/PodDetailModal.tsx:210-247, 735-835`.
- **Issues Found:**
  1. **Backwards Visual Order:** The `Apply with proof` button sits *above* the URL input (and uses `g-btn-secondary` instead of primary styling), inviting users to click before entering a URL and immediately hitting an error.
  2. **Hardcoded Proof Label:** Always prints `Paste GitHub/Figma URL` and placeholder `https://github.com/...` even when `slot.requiredProofLabel` is `Case Deck URL` or `Pitch Deck`.
  3. **Validation Paradox vs. `ProofGateModal`:** Leaving `Role note (optional)` completely blank auto-synthesizes a generic pitch (`"Backend & Systems Engineer (ITB, Sem 6) — ready for..."`) and **succeeds**, whereas typing a short 10-character custom note **fails** (`Note requires 20–240 chars`). Meanwhile, `/pods/[id]`'s `ProofGateModal` strictly mandates a real 20–240 char note.
- **Fix:** Put the URL input (with dynamic label `${slot.requiredProofLabel} URL *` and dynamic placeholder via `placeholderForProof`) and quick-fill link pills **first**, followed by the Role note input, followed by a primary `Submit proof` button at the bottom—and unify pitch validation rules between `PodDetailModal` and `ProofGateModal`.

### 7. Fabricated `"100% Eligible"` Badge & Hardcoded `"WhatsApp / Channel"` Copy
- **File:** `src/components/PodDetailModal.tsx:353-361, 883-885`.
- **Issues Found:**
  1. `PodDetailModal` renders a green `100% Eligible` chip whenever `currentUser.isCampusVerified` is `true`—even though there is no eligibility matching logic in `domain.ts`, and even when the viewer is signed out (because `currentUser` falls back to Nadia).
  2. The unlocked footer CTA says `WhatsApp / Channel` with a `chat` icon even when every seeded Pod uses `https://discord.gg/...` (whereas `/pods/[id]` accurately uses `Open channel` with `open_in_new`).
- **Fix:** Replace `100% Eligible` with the Host's actual verified campus/reliability signal (`Verified campus` or `ReliabilityBadge`), and derive the channel button label cleanly from the URL domain (`Open Discord`, `Open WhatsApp`, `Open Meet`, or `Open channel`) with `open_in_new`.

### 8. Transient Toast Notifications Rendered Behind Top-Layer `<dialog>` Modals
- **Files:** `src/components/AppSidebar.tsx:432-456`, `src/components/PodDetailModal.tsx:266`.
- **What Happens:** Because `PodDetailModal`, `ReleaseSlotModal`, and `SettingsModal` open via native `showModal()` in the browser **top layer**, the `role="status"` toast (`fixed bottom-4 right-4 z-40` in regular DOM flow) renders **behind the dark `::backdrop`**.
- **Impact:** Clicking `Accept & lock`, `Backup`, `Decline`, `Apply with proof`, or `Confirm Ready` inside `PodDetailModal` produces feedback the user cannot clearly see until they close the modal.
- **Fix:** Render an inline status banner/toast inside `PodDetailModal` (or promote the global toast via `popover="manual"` so it enters the top layer above open dialogs).

### 9. Over-Engineered 6-Gate Registration & Unused Fields
- **Files:** `src/app/register/page.tsx` (1,126 lines), `src/app/login/page.tsx:116, 179-210`.
- **Misalignment with Core Workflow:**
  - Readily's unique gate is the **Proof-of-Readiness Gate per Pod Slot**, not a 6-node admissions exam before you can even bookmark or browse. Requiring `Student / Academic ID`, `CV / LinkedIn`, AND `40–280 char Shipped work evidence` up front creates massive signup abandonment—especially since **`studentId` and `preferredMode` are never displayed or used anywhere else in the app**.
  - Meanwhile, `/login` (`10-login.png`) exposes prototype scaffolding (`Demo: Readily2026` right beside the password label) alongside 1-click account impersonation buttons.
- **Fix:** Keep signup lean (Campus email + Name + Password + University/Major/Semester + Role + 1 Work Link + Contact Handle), move optional dossier details (`Resume`, `Shipped summary`) to `/profile`, and separate demo quick-login behind a subtle dev/demo toggle rather than mixing `"Demo: Readily2026"` into the production-styled form.

![Login page showing Demo: Readily2026 hint and 1-click preview buttons](./audit-screenshots/10-login.png)

---

## P2 — Visual, Layout & Craft Defects (Confirmed via Screenshots)

### 10. Two-Line Oval Category Pill Wrapping & Severely Truncated Event Tags on `PodCard`
- **Files:** `src/components/StatusChip.tsx:37`, `src/components/PodCard.tsx:96-105`.
- **Visual Evidence (`01-lobby-desktop-light.png`, `02-lobby-desktop-dark.png`, `08-my-pods.png`):**
  - `StatusChip` lacks `whitespace-nowrap shrink-0`. Inside the 3-column desktop grid (`xl:grid-cols-3`), **`Case Competition`** (Card 2) and **`Design & Pitch`** (Card 5) break across 2 lines inside a `rounded-full` container, creating bloated vertical ovals that throw off header alignment.
  - Meanwhile, event tags truncate to near-unreadable stubs (`GDG Hac...`, `ASEAN Fi...`, `Edge AI Ben...`, `Civic Trans...`, `BioHealth De...`).
- **Fix:** Add `whitespace-nowrap shrink-0` to `StatusChip`, move `pod.eventTag` to a dedicated subtle metadata line (or combine `Category · Event` cleanly on its own line) so pills never wrap or crush the event name.

![Dark mode lobby confirming 2-line oval pills and truncated host/event strings](./audit-screenshots/02-lobby-desktop-dark.png)

### 11. Host Name/University Truncation & Opaque `"Host"` Slot Caption on `PodCard`
- **File:** `src/components/PodCard.tsx:145-186, 226-229`.
- **Visual Evidence (`01`, `02`):**
  - Card 2 truncates both Host name and school (`Rafa Prat... · Universitas Indo... 100% 10 hrs/wk`).
  - Card 3's 3rd slot caption clips mid-word (`Benchm...` from `Benchmark Visualization Dev`).
  - `Slot 1` always displays `"Host"` under the large avatar instead of the Host's actual role (`Backend`, `Strategy`, `ML Lead`), forcing users to open the card just to see what skill `Slot 1` covers.
- **Fix:** Use `shortRoleCaption(slot.roleTitle)` under `Slot 1` (the large green-ringed avatar already signifies Host silently—Affordance Over Explanation!), add `benchmark` → `'Frontend'` / `'Viz Dev'` to `shortRoleCaption`, and consider `2-column` (`lg:grid-cols-2`) or tighter university abbreviations (`UI` / `BINUS`) so Host lines don't double-truncate at `1440px`.

### 12. Misaligned Input Row on `/profile` (`Full name` vs `Campus email`)
- **File:** `src/app/profile/page.tsx:159-209`.
- **Visual Evidence (`09-profile.png`):** `Campus email *` includes a `Verified` status pill in its label flex row, making its label row taller than `Full name *` and pushing the `Campus email` input box ~8px lower than the `Full name` input beside it.
- **Fix:** Add `items-end` to the `grid gap-4 sm:grid-cols-2` container (or give both label rows `min-h-6 flex items-center`).

![Profile page showing Campus email input pushed down ~8px relative to Full name](./audit-screenshots/09-profile.png)

### 13. Contradictory Green `lock_open` Icon Next to `"Locked until launch"` on `/register`
- **File:** `src/app/register/page.tsx:234, 1120`.
- **Visual Evidence (`11-register.png`, `13-register-dark.png`):** The live `Credibility preview` passes `canViewContact={true}` with default text `'Locked until launch'`, causing `StudentCredibilityCard` to render a **green unlocked padlock (`lock_open`)** right beside the words `"Locked until launch"`.
- **Also visible on `11` & `13`:**
  - **`[OE-6]` Duplication:** `Password *` repeats `8+ chars · letter + number` beside the label AND `Min 8 chars, letter & number` as the placeholder.
  - **Orphan `New` Pill:** Inside the narrow `lg:col-span-5` column, `New` wraps below the avatar instead of staying right-aligned at the top.
- **Fix:** Pass `canViewContact={Boolean(contactHandle.trim())}` on `/register` so empty contact shows the muted `lock` (`Contact · Members only`), change the password placeholder to `••••••••`, and prevent `ReliabilityBadge` from wrapping prematurely in narrow containers.

![Register page dark mode showing green lock_open icon next to Locked until launch, Password duplication, and wrapped New chip](./audit-screenshots/13-register-dark.png)

### 14. Micro-Defects Across `/pods/[id]`, `/my-pods`, and Mobile `/`
- **Missing Metadata Separator (`04-pod-gdg-recruiting.png`, `src/app/pods/[id]/page.tsx:176-179`):** `Window 11d left` and `Due Dec 21` have no `·` separator between them.
- **Duplicate Proof Box on Locked Non-Host Slot (`05-pod-edge-ai-verifying.png`, `src/app/pods/[id]/page.tsx:474-493`):** For `Nadia` on Slot 2 of `pod-edge-ai`, her proof link renders both as a `View proof` button in the slot header AND as a redundant `Locked https://...` card beneath her profile because `mySlotSubmission` includes `ACCEPTED` submissions. Filter `mySlotSubmission` to `PENDING | BACKUP | DECLINED`.
- **Backup Queue Clutter on `LAUNCHED` Pod (`06-pod-transit-launched.png`, `src/app/pods/[id]/page.tsx:496`):** Showing a full `Submissions (1)` card for a Backup candidate directly underneath a locked, completed slot adds vertical noise once a Pod is `LAUNCHED`. Collapse backups into a compact `1 backup` chip (already done cleanly in `PodDetailModal.tsx:563-577`!) since promotion happens inside `ReleaseSlotModal`.
- **Pluralization Bug (`08-my-pods.png`, `src/app/my-pods/page.tsx:52`):** Displays `1 submissions` instead of `1 submission`.
- **Mobile Filter Density & Input Radius (`03-lobby-mobile-light.png`, `src/app/page.tsx:140, 154`):** Search bar and `Open only` use `rounded-xl` instead of `rounded-full` (`docs/03-design-system-and-theming.md:55`), and on `390px` mobile `Open only` expands to a full-width 40px box stacked under the search bar instead of sitting inline as a compact filter pill alongside the categories.

![Mobile lobby showing full-width Open only box and Design & Pitch pill wrapping onto a second line](./audit-screenshots/03-lobby-mobile-light.png)

---

## P3 — Documentation & Quality-Gate Drift

### 15. `docs/` Inventory & Specs Out of Sync With Current `src/`
- `docs/README.md` (Section 2 inventory) omits `src/app/login/page.tsx`, `src/app/register/page.tsx`, and `src/components/AppShell.tsx`, and reports `7,520` lines / `29` files while the workspace has grown past that.
- `docs/02-domain-and-data-layer.md` omits `authenticateUser`, `registerApplicant`, `signOutUser`, `studentId`, `shippedSummary`, `links.resume`, and `preferredMode`, and `docs/05-quality-gates-and-verification.md` lists 7 domain tests instead of the current 8.
- `docs/06-ui-redesign-and-decisions.md` (`ADR-07`) explicitly justifies the stale `Stage 1: Submit Problem Outline / Prototype / Final Check` roadmap labels that conflict with `AGENTS.md` and `docs/01`.

### 16. Copy-Audit Script (`flag_ui_copy.mjs`) Blind Spots
`npm run audit:ui` currently passes with `0 flags`, yet missed:
- Prototype scaffolding copy (`"Demo: Readily2026"` on `/login`).
- Redundant sibling hint + placeholder duplication (`8+ chars · letter + number` + `Min 8 chars, letter & number` on `/register`).
- Over-claiming/unbacked status chips (`"100% Eligible"`).
- Non-matching icons (`chat_bubble` for `Open Pods`).

---

## Recommended Fix Priority Order & Resolution Log

All 16 misalignments identified in this audit have been resolved:

1. **P0 Auth/Privacy Guardrails & Profile Data Loss (`#1–#3`) — Resolved**:
   - Exposed `viewerId` (`''` when signed out) in `ReadilyContext` and guarded all 8 mutations against `!isAuthenticated`; enforced signed-out privacy across `/`, `/pods/[id]`, `/my-pods`, `/create`, `/profile`, `AppSidebar`, and `SettingsModal`.
   - Preserved omitted `links` keys (including `resume`) in `updateUserProfile` and added `CV / Resume URL`, `Student ID`, `Preferred mode`, and `Shipped work` fields to `/profile` and `StudentCredibilityCard`.
   - Blocked `releaseSlot` when `slot.completionConfirmed === true` in `domain.ts`, `/pods/[id]`, and `PodDetailModal`, and aligned `pod-transit` seed state (`completionConfirmed: false` for active teammates).
2. **P1 Product Semantics & Top-Layer UX (`#4–#9`) — Resolved**:
   - Replaced stale milestone tracker labels in `PodDetailModal` with `Launchpad flow` (`1. Role-Locked Lobby` → `2. Mutual Launch Check` → `3. Launched & Wrap-Up`).
   - Replaced `chat_bubble` with `workspaces` on `Open Pods`, scoped `Open Pods` (`view === 'open'`) strictly to `RECRUITING` pods (distinct from `Explore Opportunities`), and matched `/pods/[id]` sidebar highlight to Pod status.
   - Reordered `PodDetailModal` inline Proof Gate (URL + dynamic proof label → quick-fill pills → required `20–240` char Role note → primary `Submit proof`), replaced fake `100% Eligible` with Host verification + `ReliabilityBadge`, and derived channel button labels from URL domain (`Open Discord`, `Open WhatsApp`, `Open Meet`, `Open channel`).
   - Extracted `TopLayerToast` using native `popover="manual"` so notices render above open `<dialog>` modals.
   - Removed `"Demo: Readily2026"` from `/login` and tucked 1-click preview accounts inside `<details>`.
3. **P2 Visual Craft (`#10–#14`) — Resolved**:
   - Added `whitespace-nowrap shrink-0` to `StatusChip`, moved `eventTag` onto its own line with `emoji_events`, rendered Host's actual role under `Slot 1`, added compact university abbreviations + `Viz Dev` caption, fixed `/profile` `items-end` alignment, fixed `/register` `lock_open` contradiction & password placeholder duplication, kept `ReliabilityBadge` top-right in `StudentCredibilityCard`, fixed `·` separator on `/pods/[id]`, removed duplicate `ACCEPTED` proof box, collapsed `BACKUP` queue on locked slots, fixed `"1 submission"` pluralization, and restored `rounded-full` pill search + inline `Open only` filter pill.
4. **P3 Docs & Scanner (`#15–#16`) — Resolved**:
   - Expanded `flag_ui_copy.mjs` `[OE-7]` pattern to catch `Demo:` and `100% eligible` regressions; synced `docs/README.md`, `02`, `04`, `05`, and `06` (`ADR-07`, `ADR-08`).

