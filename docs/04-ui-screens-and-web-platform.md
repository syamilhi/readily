# 04 — UI Screens, Components & Modern Web Platform Craft

## 1. App Router Screen Architecture (`src/app/**`)

Every route renders inside `RootLayout` (`src/app/layout.tsx`), which provides the light-themed left `<AppSidebar />` (collapsing to a native swipeable `<dialog className="mobile-drawer">` on smaller viewports), `<FormValidationBridge />`, and a `<main>` landmark with a focusable `<h1 id="main-title" tabIndex={-1}>` target for the keyboard skip link.

### 1.1 Pods Lobby & Detail Modal — `/` (`src/app/page.tsx` + `src/components/PodDetailModal.tsx`)
- **Header**: Contextual title (`Pods`, `Explore Opportunities`, `History`, `Completed Pods`) paired with live tabular summary (`{filteredPods.length} pods · {recruitingCount} open`).
- **Search & Filter Bar (`<search>` Landmark)**:
  - Search `<input type="search">` (`Role, event, skill...`) paired on the right with the binary `Open only` checkbox control (`has-[:checked]`), and category filter pills (`All`, `Hackathon`, `Case Competition`, `Research`, `Quick Build`) underneath.
- **2–3 Column Avatar Pod Grid (`md:grid-cols-2 xl:grid-cols-3`)**:
  - Each `<PodCard>` displays status/category chips, countdown, title, 2-line summary, compact Host/campus/eligibility line, and **horizontal circular avatar slots** (`w-14 h-14` ringed Host avatar + `w-10 h-10` member avatars + dashed `+` placeholders for open roles).
  - Clicking `View details` / `Open pod` (or any card title / open `+` slot) opens the **2-Column `<PodDetailModal>`** featuring Event + countdown, full description, Eligibility & commitment, the 3-stage **Readiness Roadmap**, numbered **Role-Locked Pod** slots with inline `Apply with proof` URL submission, and contextual footer actions (`Confirm Ready`, `WhatsApp / Channel`, `Close`).

### 1.2 Pod Workspace — `/pods/[id]` (`src/app/pods/[id]/page.tsx`)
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

### 1.3 Create Pod — `/create` (`src/app/create/page.tsx`)
- Single-column `<form>` divided into three thin-bordered cards:
  1. **`Trajectory`**: `Pod title *`, `Category *` (4 radio pills), `Event tag`, `Scope *` (`<textarea>` with live `X/260` tabular counter), `Mode *` (3 radio pills), and `Commitment *`.
  2. **`Window & channel`**: `Recruit window (days) *` (`1..28`), `Target deadline *` (`type="date"`), and `Team channel URL *` (`lock` `Unlocks at launch`).
  3. **`Slots`**: Pre-locked `Slot 1` (`Locked · Host` with Host's verified university & Reliability Badge) + dynamic open `Slots 2..6` (`Add slot` / `Remove Slot N`).
- Valid submissions create the Pod and route immediately to `/pods/${podId}`.

### 1.4 My Pods — `/my-pods` (`src/app/my-pods/page.tsx`)
- Three scannable sections with inline tabular counts:
  1. **`Hosted`**: Pods led by `currentUser`.
  2. **`Joined`**: External Pods where `currentUser` occupies a locked slot.
  3. **`Submissions`**: Every `SlotApplication` by `currentUser` with status chip, proof link, date, and 1-click `Withdraw` for `PENDING` / `BACKUP` entries.

### 1.5 Credible Profile — `/profile` (`src/app/profile/page.tsx`)
- Top **`Credibility card`** live preview (`<StudentCredibilityCard canViewContact />`) updating in real time as form fields change, paired with a **`Reset workspace`** button to restore clean seed state.
- Editable **`Identity`** (`Full name`, `Campus email` with live `Verified` / `Unverified` domain indicator, `University`, `Major`, `Semester`, `Primary role`, `Weekly availability`, comma-separated `Skills`) and **`Work & contact`** (`GitHub`, `Figma`, `Behance`, `Portfolio`, `LinkedIn`, and gated `Direct contact`).

---

## 2. Shared Component Inventory (`src/components/**`)

| Component | Key Craft & Props |
| :--- | :--- |
| **`AppSidebar.tsx`** | Fixed light left sidebar (`w-60`) + swipeable mobile `<dialog class="mobile-drawer">`, stacked `+ New Pod` and `Upload Flyer` CTAs, 5 view links with live action badge on `My Pods`, user profile footer, and transient `role="status"` toast. |
| **`PodCard.tsx`** | Decluttered card with status/category chips, countdown, Host/campus/eligibility metadata line, horizontal circular avatar slots (`w-14` ringed Host + `w-10` peers + dashed `+` open slots), and `View details >` / `Open pod >` action. |
| **`PodDetailModal.tsx`** | Centered wide (`48rem`) 2-column `<dialog>`: Left column shows Event + countdown, description, Eligibility, and 3-stage Readiness Roadmap; Right column shows numbered Role-Locked slots with inline `Apply with proof` submission and Host review controls. |
| **`UserAvatar.tsx`** | Deterministic, tokenized SVG portrait avatars (`xs`, `sm`, `md`, `lg`) with optional `ring="host"` highlight and zero hardcoded hex colors in TSX. |
| **`UploadFlyerModal.tsx`** | Native `<dialog>` accepting competition poster images/PDFs, inferring event names, and pre-populating `/create?event=...&category=...`. |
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
