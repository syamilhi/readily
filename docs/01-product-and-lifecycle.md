# 01 — Product Architecture, Lifecycle & Edge-Case Resolution

## 1. Product Thesis & Strict Boundaries

In university competitions—**hackathons, business case competitions, datathons, and design & pitch challenges**—**the first 3–5 days of team formation** represent the highest-leverage failure point. Skilled builders are scattered across majors, group chats are noisy, click-to-join directories attract low-commitment tourists, and teams frequently stall before registration or submission deadlines due to early ghosting.

Readily acts as a **minimal, competition-only Two-Tier Lobby & Proof-of-Readiness launchpad** (`Competition Flyer → Competition Lobby → Role-Locked Pod → Mutual Launch`)—and deliberately steps out of the way once a verified squad launches into its external execution channel.

### Two-Tier `Competition → Pod` Hierarchy
Students naturally discover competitions **before** looking for teammates. Readily mirrors this order by elevating `Competition` to a first-class parent entity above `Pod` with two clean tiers:
- **Tier 1 (`OFFICIAL`)**: Organizer-published events (`Verified organizer` badge) with poster flyer, team size rules (`minTeamSize..maxTeamSize`), registration/submission deadlines, and a link-out `officialUrl` (Readily never replaces Devpost/organizer registration or judging portals).
- **Tier 2 (`COMMUNITY`)**: Student-submitted unlisted or regional competitions segregated under the `Community` tab on `/` so the official directory stays authoritative while no competition is ever blocked.
- Every `Pod` binds to a `Competition` via `competitionId`, inheriting its `category`, `eventTag`, and `mode`, and automatically enforcing the competition's `minTeamSize..maxTeamSize` slot bounds.

| Readily IS | Readily IS NOT |
| :--- | :--- |
| A Two-Tier Competition Directory (`Official` & `Community`) leading into Role-Locked Pods (`≤ 28 days`) | A submission, judging, or prize-portal replacement (links out to `officialUrl` only) |
| Competition-scoped (`Hackathon`, `Case Competition`, `Datathon`, `Design & Pitch`) | An open-ended research board or casual side-project tracker |
| A two-sided Proof-of-Readiness gate (`Slot 1` Host + `Slots 2..6` Joiners) | A swipe-first or photo-first social feed |
| A mutual readiness check that unlocks an external channel (`Discord` / `WA` / `Meet`) | A real-time chat room, kanban board, or task suite |
| An earned Reliability Ledger built from verified launches & completions | A self-claimed resume wall or gamified badge app |

---

## 2. Pod, Slot & Application State Machines

Readily models team formation as three coupled, deterministic state machines implemented in `src/lib/domain.ts`:

```mermaid
stateDiagram-v2
    [*] --> RECRUITING: Host publishes Pod (Slot 1 locked)
    RECRUITING --> EXPIRED: recruitExpiresISO elapsed unfilled
    RECRUITING --> VERIFYING: Host locks final open RoleSlot
    VERIFYING --> LAUNCHED: Every locked member clicks Confirm ready
    VERIFYING --> VERIFYING: Host releases slot + promotes Backup
    VERIFYING --> RECRUITING: Host releases slot without Backup
    LAUNCHED --> VERIFYING: Host releases slot + promotes Backup
    LAUNCHED --> RECRUITING: Host releases slot without Backup
    LAUNCHED --> COMPLETED: Every locked member clicks Confirm completed
    COMPLETED --> [*]
    EXPIRED --> [*]
```

### Slot & Application Transitions
- **`RoleSlot.status`**: `OPEN` ↔ `LOCKED` (`Slot 1` is permanently `LOCKED` to `hostId` with `isHostSlot: true`).
- **`SlotApplication.status`**: `PENDING` → `ACCEPTED` | `BACKUP` | `DECLINED` | `WITHDRAWN`.

---

## 3. Core Mechanics & Edge Cases Addressed

### 3.1 Two-Sided Credibility (`Slot 1` Symmetry)
- Skilled designers, engineers, and strategists avoid joining teams led by unverified hosts.
- Every Pod requires `2–6` explicit `RoleSlot` entries (`MIN_SLOTS = 2`, `MAX_SLOTS = 6`). `Slot 1` is automatically locked by the Host with their own role title, proof label, verified campus status, public work links, and Reliability Ledger.
- **Academic Verification (`isCampusEmail`)**: Automatically verifies `.edu`, `.ac.id`, `.edu.<cc>`, and `.ac.<cc>` institutional domains (covering US, Indonesian, Singaporean, UK, and international universities) while allowing unverified emails to display transparently as `Unverified`.

### 3.2 Finite Recruitment Windows (`≤ 28 Days`) & Auto-Expiry
- Open team directories decay when abandoned posts linger for months.
- `createPod` enforces `1 <= recruitWindowDays <= 28` and clamps `recruitExpiresISO` so it never exceeds `deadlineISO`.
- `reconcileExpirations` runs automatically on repository load and before any proof submission, transitioning stale `RECRUITING` pods past `recruitExpiresISO` to `EXPIRED` while leaving `VERIFYING`, `LAUNCHED`, and `COMPLETED` pods untouched.

### 3.3 The Proof-of-Readiness Gate
- **Zero click-to-join**: Submitting to an `OPEN` slot requires:
  1. A syntactically valid `https://` URL (`isValidHttpsUrl` rejects `http://`, `javascript:`, bare hostnames, and `localhost`).
  2. A focused role note between `20` and `240` characters (`MIN_PITCH_LENGTH = 20`, `MAX_PITCH_LENGTH = 240`).
- **1-Click Profile Link Quick-Fill**: Inside `ProofGateModal`, applicants can populate the proof URL with one click from their saved `GitHub`, `Figma`, `Behance`, `Portfolio`, or `LinkedIn` links.
- **Participation Guards**:
  - Hosts cannot submit applications to their own Pod (`pod.hostId === applicantId` rejected).
  - A builder can hold at most **one** active position (locked slot or `PENDING` / `BACKUP` / `ACCEPTED` application) per Pod, preventing single-user multi-slot hoarding.
  - Applicants can withdraw `PENDING` or `BACKUP` applications at any time (`withdrawApplication` → `'WITHDRAWN'`), freeing them to apply to a different slot in the same Pod if desired.
- **Automatic Backup Preservation**: When a Host clicks `Accept & lock` on one candidate for a slot, any other `PENDING` submissions on that same slot are automatically transitioned to `BACKUP` rather than discarded—preserving a pre-vetted bench if Ghost Recovery is later needed.

### 3.4 Mutual Launch Verification (`VERIFYING` Window)
- Accepting applicants asynchronously over several days creates a classic failure mode: an early applicant may have joined another team in the meantime.
- When the final open slot locks, `Pod.status` transitions to `VERIFYING` (not directly to `LAUNCHED`) and sets a 48-hour readiness deadline (`verifyingExpiresISO`).
- Every locked member—including the Host—clicks **Confirm ready** (`confirmLaunchReady`).
- **Strict Pre-Launch Privacy**: During both `RECRUITING` and `VERIFYING`, `canViewGatedChannel` and `canViewMemberContact` return `false`. Only when **all** locked slots confirm readiness does `Pod.status` become `LAUNCHED`, revealing `Pod.handoffLink` and teammate `contactHandle` strings.
- **Unresponsive Member During `VERIFYING`**: If a locked member stalls during `VERIFYING`, the Host does not have to abandon the Pod—`Release slot` is active in `VERIFYING` as well as `LAUNCHED`.

### 3.5 Post-Launch Safety Net: Anti-Ghosting & Backup Promotion
After Launch, teams work in Discord, WhatsApp, GitHub, or Figma. They return to Readily only if a teammate disappears early or when wrapping up:
- **Documented Release Reasons (`ReleaseReason`)**:
  - `'Unresponsive'` → appends immutable `SlotReleaseAudit` + increments released user's `ghostFlags` (`+1`) and recalculates `reliability.score`.
  - `'Missed early check-in'` → appends immutable `SlotReleaseAudit` + increments `ghostFlags` (`+1`) and recalculates `reliability.score`.
  - `'Mutual withdrawal'` → appends immutable `SlotReleaseAudit` with **zero penalty** (`ghostFlags` unchanged), protecting builders who step down transparently due to emergencies or schedule conflicts.
- **Two Replacement Paths in One Action**:
  1. **Promote Vetted Backup**: Locks the slot immediately to the chosen `BACKUP` (or `PENDING`) candidate with `launchConfirmed: false` and transitions the Pod to `VERIFYING`. Existing confirmed teammates keep `launchConfirmed: true`, so a single `Confirm ready` click from the promoted Backup re-launches the Pod without double-counting `podsLaunched` for existing members.
  2. **Reopen Slot**: Clears the slot back to `OPEN` and transitions the Pod to `RECRUITING` (automatically extending `recruitExpiresISO` by up to 7 days before `deadlineISO` if the original recruitment window had already passed).

### 3.6 1-Click Wrap-Up & Non-Punitive Reliability Ledger
- **Completion Quorum**: In `LAUNCHED` pods, each locked member clicks **Confirm completed** (`completionConfirmed = true`). Once all locked slots confirm, `Pod.status` transitions to `COMPLETED` and `podsCompleted` increments (`+1`) for every locked member.
- **Reliability Formula (`computeReliabilityScore`)**:
  - Builders with `podsLaunched === 0` render a neutral **`New`** badge (`StatusChip`), ensuring first-time campus builders face zero cold-start penalty.
  - Once active, reliability is computed strictly over **resolved** outcomes (`resolved = podsCompleted + ghostFlags`):
    $$\text{score} = \text{clamp}_{[0, 100]}\!\left(\text{round}\!\left(\frac{\text{podsCompleted}}{\text{podsCompleted} + \text{ghostFlags}} \times 100\right) - 5 \times \text{ghostFlags}\right)$$
  - Crucially, `podsLaunched` is tracked separately from `resolved`, so launching a brand-new active Pod never causes an experienced builder's reliability score to dip while that Pod is still in flight.
