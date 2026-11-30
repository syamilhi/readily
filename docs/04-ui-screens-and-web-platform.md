# 04 — UI Screens, Components & Modern Web Platform Craft

## 1. App Router Screen Architecture (`src/app/**`)

Every route renders inside `RootLayout` (`src/app/layout.tsx`), which provides the light-themed left `<AppSidebar />` (collapsing to a native swipeable `<dialog className="mobile-drawer">` on smaller viewports), `<FormValidationBridge />`, and a `<main>` landmark with a focusable `<h1 id="main-title" tabIndex={-1}>` target for the keyboard skip link.

### 1.1 Two-Tier Competitions Directory & Pod Views — `/` (`src/app/page.tsx`)
- **Default View (`Competitions`)**:
  - **Header**: `Competitions` `<h1>` paired with live tabular summary (`{count} competitions · {openPods} open pods`) and `Official` / `Community` tablist (`/?tier=community`) separating verified organizer listings from student-submitted regional/unlisted events.
  - **Search & Filter Bar (`<search>` Landmark)**: Pill-shaped search (`Competition, organizer, category...`), competition category filter pills (`All`, `Hackathon`, `Case Competition`, `Datathon`, `Design & Pitch`), and `With open pods` toggle.
  - **Symmetric Full-Width Horizontal List (`space-y-4`)**: Each `<CompetitionCard>` uses a 3-zone layout with generous whitespace: Left framed `16:10` `<CompetitionFlyer>` stage (uploaded poster or clean geometric monogram emblem, zero duplicated title), Center identity/status/summary + bold tabular `open pods` / `open seats` metrics, and Right hairline-divided rail with organizer, date range, category/scope chips, and aligned `Open lobby` CTA linking to `/competitions/[id]`.
- **Pod Views (`/?view=open`, `/?view=history`, `/?view=completed`)**:
  - Render the 2–3 column avatar `<PodCard>` grid with clickable competition `eventTag` links to `/competitions/[id]` and the 2-column `<PodDetailModal>`.

### 1.2 Competition Lobby — `/competitions/[id]` (`src/app/competitions/[id]/page.tsx`)
- **Split Competition Header**: `16:10` `<CompetitionFlyer>` on the left; `Verified organizer` / `Community` badge, category, mode, organizer name, title (`<h1>`), scope summary, team size range (`Team min–max`), registration & submission dates, primary **`Host a Pod`** CTA (`/create?competitionId=${id}`), and external **`Official site`** link (`officialUrl`) on the right.
- **Scoped Pod Grid**: Lists all Role-Locked Pods recruiting or launched for this competition with an `Open only` toggle, `<PodCard>` grid, `<PodDetailModal>`, and a clean empty state (`No pods yet` → **`Host first pod`**).

### 1.3 Pod Workspace — `/pods/[id]` (`src/app/pods/[id]/page.tsx`)
Adapts cleanly across all 5 Pod lifecycle states without tutorial prose:
- **Top Launch / Channel / Wrap-Up Bar**:
  - `RECRUITING` / `EXPIRED` / Outsider view: Silent `lock` icon + `Channel · Members only` + tabular `X/Y locked`.
  - `VERIFYING`: `X/Y ready` warning chip, 48h countdown, per-member readiness chips (`check_circle` vs `schedule`), `Channel · Unlocks at launch`, and a primary **`Confirm ready`** CTA for unconfirmed locked members.
  - `LAUNCHED` / `COMPLETED` (for locked members): Unlocked **`Open channel`** external link (`target="_blank" rel="noopener noreferrer"`), 1-click **`Copy link`** button (`navigator.clipboard`), raw invite URL, and—while `LAUNCHED`—tabular `X/Y completed` progress + **`Confirm completed`** wrap-up button.
- **Role-Locked Slots (`<ol role="list">`)**:
  - Locked slots embed `<StudentCredibilityCard compact />` (revealing `contactHandle` iff `canViewMemberContact` is `true`), a `View proof` link for accepted applicants, and a Host-only `Release slot` button on non-host slots.
  - Open slots (`RECRUITING`) show required proof label and contextual joiner state (`Submit proof` button, `Pending`/`Backup` + `Withdraw`, `Applied in pod`, or `Locked in pod`).
  - **Inline Host Review Queue**: Displays `PENDING` and `BACKUP` submissions directly beneath each slot with the applicant's `<StudentCredibilityCard compact />`, clickable `https://` proof link, role note, and `Accept & lock` / `Backup` / `Decline` controls.
- **Audit Timeline**: Renders only when `podAudits.length > 0`, listing immutable `SlotReleaseAudit` entries (role, released member, reason chip, promoted Backup, and date).

### 1.4 Create Pod — `/create` (`src/app/create/page.tsx`)
- Single-column `<form>` divided into four thin-bordered cards:
  1. **`Competition`**: Grouped `<select>` (`Official competitions` / `Community / unlisted`, pre-filled when routed from `/competitions/[id]` via `?competitionId=...`) displaying inherited Category, Mode, Team size bounds (`minTeamSize..maxTeamSize`), and a `View lobby` link.
  2. **`Trajectory`**: `Pod title *`, `Commitment *`, and `Scope *` (`<textarea>` with live `X/260` tabular counter); Category, Event tag, and Mode are inherited automatically from the selected Competition.
  3. **`Window & channel`**: `Recruit window (days) *` (`1..28`), `Target deadline *` (`type="date"`, defaulted to the competition's submission deadline), and `Team channel URL *` (`lock` `Unlocks at launch`).
  4. **`Slots`**: Pre-locked `Slot 1` (`Locked · Host` with Host's verified university & Reliability Badge) + dynamic open `Slots 2..maxTeamSize` (`Add slot` / `Remove Slot N` bounded by the competition's team size limits).
- Valid submissions create the Pod and route immediately to `/pods/${podId}`.

### 1.5 My Pods — `/my-pods` (`src/app/my-pods/page.tsx`)
- Three scannable sections with inline tabular counts:
  1. **`Hosted`**: Pods led by `currentUser`.
  2. **`Joined`**: External Pods where `currentUser` occupies a locked slot.
  3. **`Submissions`**: Every `SlotApplication` by `currentUser` with status chip, proof link, date, and 1-click `Withdraw` for `PENDING` / `BACKUP` entries.

### 1.6 Credible Profile — `/profile` (`src/app/profile/page.tsx`)
- Top **`Credibility card`** live preview (`<StudentCredibilityCard canViewContact />`) updating in real time as form fields change, paired with a **`Reset workspace`** button to restore clean seed state.
- Editable **`Identity`** (`Full name`, `Campus email` with live `Verified` / `Unverified` domain indicator, `University`, `Major`, `Semester`, `Primary role`, `Weekly availability`, comma-separated `Skills`) and **`Work & contact`** (`GitHub`, `Figma`, `Behance`, `Portfolio`, `LinkedIn`, and gated `Direct contact`).

---

## 2. Shared Component Inventory (`src/components/**`)

| Component | Key Craft & Props |
| :--- | :--- |
| **`AppSidebar.tsx`** | Fixed light left sidebar (`w-60`) + swipeable mobile `<dialog class="mobile-drawer">`, stacked `+ New Pod` and `Post Competition` CTAs, 5 view links (`Competitions`, `Open Pods`, `My Pods`, `History`, `Completed Pods`) with live action badge on `My Pods`, user profile footer, and top-layer `TopLayerToast`. |
| **`CompetitionFlyer.tsx`** | Fixed-aspect (`16:9` / `16:10`) competition poster frame rendering either an uploaded poster image (`flyerImageUrl`) or a zero-gradient tokenized editorial SVG poster (`var(--av-bg-1..5)`). |
| **`CompetitionCard.tsx`** | Flyer-first card for `/` showing `Official`/`Community` badge, mode, registration countdown, title, 2-line summary, live `open pods · open seats` count, and `Open lobby` CTA. |
| **`PostCompetitionModal.tsx`** | Native wide `<dialog>` enabling Organizers (`Official organizer`) or students (`Community / unlisted`) to publish a competition with optional real poster image upload, team-size caps, deadlines, and `https://` official URL, routing straight to `/competitions/${id}`. |
| **`PodCard.tsx`** | Decluttered card with status/category chips, countdown, clickable competition link, Host/campus/reliability metadata line, horizontal circular avatar slots (`w-14` ringed Host + `w-10` peers + dashed `+` open slots), and `View details >` / `Open pod >` action. |
| **`PodDetailModal.tsx`** | Centered wide (`48rem`) 2-column `<dialog>`: Left column shows clickable Event + countdown, description, Host & pace, and 3-stage Launchpad flow; Right column shows numbered Role-Locked slots with inline `Submit proof` and Host review controls. |
| **`UserAvatar.tsx`** | Deterministic, tokenized SVG portrait avatars (`xs`, `sm`, `md`, `lg`) with optional `ring="host"` highlight and zero hardcoded hex colors in TSX. |
| **`SettingsModal.tsx`** | Native `<dialog>` triggered from the sidebar footer gear button, housing `ThemeToggle`, active persona switcher, `Reset workspace`, and `Edit profile`. |
| **`StudentCredibilityCard.tsx`** | Renders portrait avatar, name, campus verification badge, semester, role/major/hours, earned Reliability Ledger (`New` vs `${score}%` + ghost flag chip), external work-link pills, and gated contact state. |
| **`ProofGateModal.tsx`** | Standalone native `<dialog>` modal used on `/pods/[id]` full-page workspace for Proof-of-Readiness submissions. |
| **`ReleaseSlotModal.tsx`** | Native `<dialog>` modal for Ghost Recovery; exposes radio options for `ReleaseReason` (`+1 ghost flag` vs `No penalty`) and replacement (`Reopen slot` vs `Promote · Backup`), placing initial `autoFocus` on safe `Cancel`. |
| **`StatusChip.tsx`** | Semantic pill components (`StatusChip`, `PodStatusChip`, `SlotStatusChip`, `ApplicationStatusChip`) combining Material Symbols icons + text labels so state is never conveyed by color alone. |
| **`ThemeToggle.tsx`** | Accessible icon button (`Switch to dark theme` / `Switch to light theme`) managing `<meta name="color-scheme">`, `data-theme`, and `localStorage` with system-preference reversion. |
| **`FormValidationBridge.tsx`** | Document-level validation & screen-reader synchronization utility mounted once in `RootLayout`. |
| **`MaterialIcon.tsx`** | Fixed-1em wrapper around Google Material Symbols Outlined with `aria-hidden="true"`. |

---

## 3. Modern Web Platform Capabilities Applied

### 3.1 Native Top-Layer `<dialog>` Modals & Light-Dismiss
Both `ProofGateModal` and `ReleaseSlotModal` use native `<dialog>` elements opened via `dialogRef.current.showModal()`:
- **Zero Redundant Overlay Plumbing**: Native `showModal()` promotes the dialog to the browser top layer, renders `::backdrop`, traps focus inside the modal, marks background content `inert`, handles `Esc` / mobile back gestures, and restores focus to the triggering button on close—avoiding manual `role="dialog"`, `aria-modal`, or JS focus traps.
- **Declarative Light-Dismiss + Pointer Fallback**: Sets `closedby="any"` (`light-dismiss-a-dialog`) and installs a feature-detected fallback (`if (!('closedBy' in HTMLDialogElement.prototype))`) that checks `pointerdown` and `pointerup` coordinates against `dialog.getBoundingClientRect()`—preventing accidental dismissal when dragging a text selection from inside the modal out onto the backdrop.
- **Pure CSS Backdrop Scroll Containment**: Prevents background page scrolling without mutating `overflow: hidden` on `<html>` or `<body>` (which would strip the root scrollbar and cause horizontal layout shift):
  ```css
  dialog:modal {
    overscroll-behavior: contain;
  }
  dialog::backdrop {
    overflow: hidden; /* Makes ::backdrop a scroll container so overscroll-behavior applies */
    overscroll-behavior: contain;
  }
  ```
- **Closed-State Safety**: `dialog` never sets unconditional `display` in CSS, and its form body renders conditionally (`{slot ? <form>...</form> : null}`) so closed dialogs contribute zero extra headings or tab stops to the document.

### 3.2 Deferred Validation & Accessible Error Announcements (`FormValidationBridge.tsx`)
Standard CSS `:invalid` flags empty `required` fields as errors before the user even types, while native `:user-invalid` does not automatically update ARIA attributes. Readily bridges both:
1. **Visual Layer**: `globals.css` styles `:is(input:not([type="range"]), select, textarea).g-input:is(:user-invalid, .user-invalid-fallback)` and reveals `.field-error-msg` siblings only after interaction or submit attempt.
2. **Fallback Interaction Tracking**: When `CSS.supports('selector(:user-invalid)')` is false, a `WeakMap` tracks `{ hasInteracted, hasBlurred }` across `input`, `blur`, `change`, `invalid`, and `reset` events to toggle `.user-invalid-fallback`.
3. **ARIA Synchronization**: Initializes every form control to `aria-invalid="false"` (preventing premature "invalid entry" announcements on empty required inputs in Firefox/Safari), flips `aria-invalid="true"` strictly when `:user-invalid` matches, and dynamically appends/removes the field's `data-error` ID in `aria-describedby` **only while invalid** so hidden error text is never read aloud prematurely.
4. **Polite Live Region**: Announces blur/change validation errors through a single `.visually-hidden` `aria-live="polite"` node after a `500ms` delay so screen readers finish announcing the newly focused control first.

### 3.3 Semantic HTML, Forms & WCAG Details
- **`<search>` Landmark**: Wraps the Pods lobby search form and category filters (`src/app/page.tsx`).
- **Selection Control Ergonomics**: Uses visible radio buttons (`2–5` mutually exclusive choices) for `Category`, `Mode`, `ReleaseReason`, and `Replacement`, native `<input type="checkbox">` for binary `Open only`, and `<select>` for the 6-item persona switcher.
- **Identifier Input Hygiene**: Applies `autoCorrect="off" autoCapitalize="none" spellCheck={false}` on all URLs, emails, search queries, and contact handles while preserving spellcheck on free-text role notes and Pod scopes.
- **WCAG 2.5.3 Label in Name**: Repeated list controls (`Submit proof`, `Release slot`, `Accept & lock`, `Withdraw`, external work links) disambiguate their `aria-label` while keeping the exact visible text intact (e.g., `aria-label="Submit proof — UI/UX Designer"`).
- **Safari VoiceOver List Restoration**: Applies `role="list"` to custom flex/grid `<ul>` and `<ol>` containers outside `<nav>` so WebKit does not strip list semantics when `list-style: none` is active.
