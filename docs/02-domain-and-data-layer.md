# 02 — Domain Engine, Data Schema & Repository Contract

## 1. Layered Architecture

Readily isolates all domain rules and state transitions inside a pure, zero-dependency TypeScript module (`src/lib/domain.ts`) behind a typed persistence boundary (`src/lib/repository.ts`), keeping React context and App Router components thin and declarative.

```mermaid
flowchart TD
    UI["Next.js App Router Views & Components<br/>(src/app/**, src/components/**)"]
    CTX["ReadilyContext Provider<br/>(src/context/ReadilyContext.tsx)"]
    DOM["Pure Domain Engine<br/>(src/lib/domain.ts)"]
    REPO["ReadilyRepository Interface<br/>(src/lib/repository.ts)"]
    LOCAL["LocalStorage Adapter + Seed Data<br/>(readily_clean_slate_v1 / src/data/seed.ts)"]
    PROD["Production Adapter Target<br/>(Supabase Postgres RLS / Firebase Firestore)"]

    UI -->|"Typed hooks & actions"| CTX
    CTX -->|"Pure state transitions"| DOM
    CTX -->|"load / save / reset"| REPO
    REPO --> LOCAL
    REPO -.->|"Drop-in implementation"| PROD
```

---

## 2. Core Data Entities (`src/types/readily.ts`)

### `UserProfile` & `ReliabilityLedger`

| Field | Type | Description & Constraints |
| :--- | :--- | :--- |
| `id` | `string` | Unique user identifier (e.g., `'u-nadia'`) |
| `name` | `string` | Builder full name (`>= 2` chars) |
| `campusEmail` | `string` | Academic or personal email address |
| `isCampusVerified` | `boolean` | Auto-derived via `isCampusEmail()` (`.edu`, `.ac.id`, `.edu.*`, `.ac.*`) |
| `university` | `string` | Institution name (e.g., `'ITB'`, `'NUS'`, `'Universitas Indonesia'`) |
| `major` | `string` | Academic major or department |
| `semester` | `number` | Current semester clamped to `1..14` |
| `primaryRole` | `string` | Primary craft (e.g., `'Backend & Systems Engineer'`) |
| `skills` | `string[]` | Up to `10` trimmed skill tags |
| `weeklyHours` | `string` | Commitment range (e.g., `'12–15 hrs/wk'`) |
| `links` | `StudentLinks` | Optional validated `https://` URLs: `github`, `figma`, `behance`, `linkedin`, `portfolio`, `resume` |
| `studentId` | `string \| undefined` | Optional institutional Student / Academic ID |
| `preferredMode` | `CollaborationMode \| undefined` | Preferred collaboration mode (`Remote`, `Hybrid`, `On-Campus`) |
| `shippedSummary` | `string \| undefined` | Concise shipped work evidence summary (`<= 280` chars) |
| `contactHandle` | `string` | **Gated** direct contact string — revealed only to locked teammates in `LAUNCHED` / `COMPLETED` Pods |
| `reliability` | `ReliabilityLedger` | `{ score: number; podsLaunched: number; podsCompleted: number; ghostFlags: number }` |

### `Competition`

| Field | Type | Description & Constraints |
| :--- | :--- | :--- |
| `id` | `string` | Unique Competition identifier (e.g., `'comp-gdg'`) |
| `title` | `string` | Official or community competition name (`4..90` chars) |
| `organizerName` | `string` | Organizer name (e.g., `'GDG Bandung & ITB'`, `'BEM Campus Innovation'`) |
| `tier` | `CompetitionTier` | `'OFFICIAL' \| 'COMMUNITY'` |
| `category` | `GoalCategory` | `'Hackathon' \| 'Case Competition' \| 'Datathon' \| 'Design & Pitch'` |
| `summary` | `string` | Concise competition scope (`12..240` chars) |
| `mode` | `CollaborationMode` | `'Remote' \| 'Hybrid' \| 'On-Campus'` |
| `minTeamSize` | `number` | Minimum squad size (`2..6`, enforced on child Pods) |
| `maxTeamSize` | `number` | Maximum squad size (`minTeamSize..6`, enforced on child Pods) |
| `registrationDeadlineISO` | `string` | Team registration cutoff (ISO-8601) |
| `submissionDeadlineISO` | `string` | Competition final submission deadline (`>= registrationDeadlineISO`) |
| `officialUrl` | `string` | Verified `https://` link-out to official organizer registration / Devpost page |
| `flyerImageUrl` | `string \| undefined` | Optional uploaded poster (`data:image/...` or `https://`); falls back to tokenized SVG poster |
| `createdByUserId` | `string` | Builder or organizer account that published the listing |
| `createdAtISO` | `string` | Creation timestamp (ISO-8601) |

### `Pod`

| Field | Type | Description & Constraints |
| :--- | :--- | :--- |
| `id` | `string` | Unique Pod identifier |
| `competitionId` | `string` | Parent `Competition.id` (`createPod` inherits category/eventTag/mode and enforces `minTeamSize..maxTeamSize`) |
| `title` | `string` | Goal or competition title (`4..90` chars) |
| `goalSummary` | `string` | Concise deliverable scope (`12..260` chars) |
| `goalCategory` | `GoalCategory` | `'Hackathon' \| 'Case Competition' \| 'Datathon' \| 'Design & Pitch'` |
| `eventTag` | `string` | Event identifier (falls back to `goalCategory` if omitted) |
| `hostId` | `string` | References `UserProfile.id` (`Slot 1` owner) |
| `mode` | `CollaborationMode` | `'Remote' \| 'Hybrid' \| 'On-Campus'` |
| `commitment` | `string` | Expected weekly pace (e.g., `'14 hrs/wk'`) |
| `createdAtISO` | `string` | Creation timestamp (ISO-8601) |
| `recruitExpiresISO` | `string` | Recruitment cutoff (`<= 28 days` from creation, clamped `<= deadlineISO`) |
| `verifyingExpiresISO` | `string \| null` | `48h` mutual readiness window while `status === 'VERIFYING'` |
| `deadlineISO` | `string` | Target competition or sprint completion date |
| `status` | `PodStatus` | `'RECRUITING' \| 'VERIFYING' \| 'LAUNCHED' \| 'COMPLETED' \| 'EXPIRED'` |
| `handoffLink` | `string` | **Gated** `https://` Discord / WhatsApp / Meet invite URL |

### `RoleSlot`

| Field | Type | Description |
| :--- | :--- | :--- |
| `id`, `podId` | `string` | Slot & parent Pod identifiers |
| `roleTitle` | `string` | Required role title (e.g., `'UI/UX Designer'`) |
| `requiredProofLabel` | `string` | Expected artifact label (e.g., `'Figma Prototype'`, `'GitHub Repo'`) |
| `status` | `'OPEN' \| 'LOCKED'` | Current occupancy state |
| `lockedUserId` | `string \| null` | User occupying slot (`hostId` for `Slot 1`) |
| `isHostSlot` | `boolean` | `true` for `Slot 1` (cannot be released) |
| `launchConfirmed` | `boolean` | Member readiness check during `VERIFYING` |
| `completionConfirmed` | `boolean` | Member wrap-up check during `LAUNCHED` |

### `SlotApplication` & `SlotReleaseAudit`

- **`SlotApplication`**: `{ id, podId, slotId, applicantId, proofUrl, pitch, status, submittedAtISO }` where `status` is `'PENDING' | 'ACCEPTED' | 'BACKUP' | 'DECLINED' | 'WITHDRAWN'`.
- **`SlotReleaseAudit`**: `{ id, podId, slotId, releasedUserId, releasedByHostId, reason, promotedUserId, timestampISO }` where `reason` is `'Unresponsive' | 'Missed early check-in' | 'Mutual withdrawal'`.

---

## 3. Pure Domain Functions (`src/lib/domain.ts`)

Every mutating function takes `(state: ReadilyState, ...)` and returns a discriminated union `DomainResult<T>`:
```ts
export type DomainResult<T = undefined> =
  | { ok: true; state: ReadilyState; data: T }
  | { ok: false; error: string };
```

| Function | Responsibility & Enforced Invariants |
| :--- | :--- |
| `isValidHttpsUrl(raw)` | Parses with `new URL()`, requiring `protocol === 'https:'` and a dotted hostname (`length >= 4`). |
| `isCampusEmail(email)` | Matches `.edu`, `.ac.id`, `/\.edu\.[a-z]{2,3}$/`, and `/\.ac\.[a-z]{2,3}$/`. |
| `computeReliabilityScore(completed, flags)` | Returns `100` when `completed + flags === 0`; otherwise `clamp(0, 100, round(completed / (completed + flags) * 100) - flags * 5)`. |
| `canViewGatedChannel(pod, slots, viewerId)` | `true` iff `pod.status` is `'LAUNCHED'` or `'COMPLETED'` **and** `viewerId` holds a `'LOCKED'` slot in `pod`. |
| `canViewMemberContact(state, targetId, viewerId)` | `true` iff `targetId === viewerId` or both users occupy `'LOCKED'` slots in at least one shared `'LAUNCHED'` / `'COMPLETED'` Pod. |
| `reconcileExpirations(state, nowISO)` | Purely transitions any `'RECRUITING'` Pod with `recruitExpiresISO <= nowISO` to `'EXPIRED'`; returns original reference if unchanged. |
| `createCompetition(state, input, nowISO)` | Validates title (`4..90`), organizer (`2..70`), tier (`OFFICIAL \| COMMUNITY`), category, summary (`12..240`), team size (`2 <= min <= max <= 6`), future registration/submission deadlines, `https://` `officialUrl`, and optional poster image URL; prepends the new `Competition`. |
| `createPod(state, input, nowISO)` | Binds `competitionId`, inherits competition `category`, `eventTag`, and `mode`, enforces `comp.minTeamSize <= slots <= comp.maxTeamSize`, validates title (`4..90`), summary (`12..260`), window (`1..28d`), future deadline, and `https://` handoff URL; creates `Slot 1` locked to Host + open slots `2..N`. |
| `submitProofApplication(state, input, nowISO)` | Reconciles expirations first; blocks Host self-application, non-open slots, duplicate active Pod participation, invalid URLs, and pitches outside `20..240` chars. |
| `withdrawApplication(state, appId, actorId)` | Allows applicant to mark a `'PENDING'` or `'BACKUP'` submission `'WITHDRAWN'`. |
| `reviewApplication(state, input, nowISO)` | Host-only. On `'ACCEPTED'`, locks slot, moves sibling `'PENDING'` apps on that slot to `'BACKUP'`, and if all Pod slots are now `'LOCKED'`, transitions Pod to `'VERIFYING'` (`+48h`). |
| `confirmLaunchReady(state, podId, actorId)` | Locked-member-only during `'VERIFYING'`. Marks `launchConfirmed = true`; when all slots confirm, flips Pod to `'LAUNCHED'` and increments `podsLaunched` only for newly launching members. |
| `releaseSlot(state, input, nowISO)` | Host-only on non-host locked slots where `!slot.completionConfirmed`. Records `SlotReleaseAudit`, applies `+1` `ghostFlags` unless `'Mutual withdrawal'`, and either promotes a queued Backup (`'VERIFYING'`) or reopens the slot (`'RECRUITING'`). |
| `confirmCompletion(state, podId, actorId)` | Locked-member-only during `'LAUNCHED'`. Marks `completionConfirmed = true`; when all slots confirm, flips Pod to `'COMPLETED'` and updates `podsCompleted` + `score`. |
| `updateUserProfile(state, input)` | Validates name, email, `https://` work links (preserving omitted keys like `resume`), clamps semester `1..14`, trims up to `10` skills, updates optional `studentId`/`preferredMode`/`shippedSummary`, and refreshes `isCampusVerified`. |
| `authenticateUser(state, input)` | Validates campus email + password credentials and sets `isAuthenticated = true`. |
| `registerApplicant(state, input)` | Enforces 6-node applicant vetting (`.edu`/`.ac.id`, strong password, Student ID, 3+ skills, work URL, CV/LinkedIn, shipped summary, anti-ghosting pledge) and signs in the newly created builder. |
| `signOutUser(state)` | Sets `isAuthenticated = false`; `ReadilyContext` exposes `viewerId = ''` and blocks mutations while signed out. |
| `switchUser(state, userId)` | Switches `currentUserId` across seeded personas in Local Mode. |

---

## 4. Persistence, Hydration Determinism & Production Adapters

### Deterministic SSR Hydration (`SSR_ANCHOR_DATE`)
Static prerendering (`next build`) and client hydration can happen hours or days apart. To guarantee **zero React hydration mismatches** across dates and countdowns:
1. Both SSR and the initial client render initialize `ReadilyContext` with `createSeedState(SSR_ANCHOR_DATE)` (`2026-11-28T12:00:00.000Z`) and `nowMs = SSR_ANCHOR_DATE.getTime()`.
2. Inside `useEffect` after hydration completes, `repo.load()` loads persisted state from `localStorage` (or seeds fresh relative timestamps from `new Date()` on first visit), updates `nowMs = Date.now()`, and listens to `window`'s `storage` event for live multi-tab synchronization.

### Self-Healing `LocalStorageReadilyRepository` (`src/lib/repository.ts`)
- Persists under versioned key `'readily_clean_slate_v1'`.
- Validates top-level structural arrays (`users`, `competitions`, `pods`, `slots`, `applications`, `releaseAudits`), ensures `competitions.length > 0`, and verifies every stored Pod has a string `competitionId` and a `goalCategory` in `GOAL_CATEGORIES`; if `localStorage` contains malformed JSON, an incompatible schema, or legacy pre-competition data, it self-heals cleanly back to `createSeedState()`.
- Wraps all storage calls in `try/catch` so Safari private mode or storage-quota blocks never crash in-memory interactions.

### Production Backend Adapter Blueprint (Supabase / Firebase)
To connect Readily to a multi-user backend without modifying UI components:
1. Implement `ReadilyRepository` (or async query/mutation hooks inside `ReadilyContext.tsx`) backed by **Supabase (Postgres + Row-Level Security)** or **Firebase (Auth + Firestore)**.
2. Split `Pod.handoffLink` into a separate `pod_secrets(pod_id, handoff_link)` table and `UserProfile.contactHandle` into `user_contacts(user_id, contact_handle)` with RLS `SELECT` policies requiring `EXISTS (SELECT 1 FROM role_slots s JOIN pods p ON p.id = s.pod_id WHERE p.status IN ('LAUNCHED', 'COMPLETED') AND s.locked_user_id = auth.uid())` so gated strings never travel over the wire prior to Launch.

---

## 5. Seeded Personas, Competitions & Lifecycle Pods (`src/data/seed.ts`)

Out of the box, the workspace boots with **6 verified builders**, **6 competitions** (`4` Official + `2` Community), and **5 Pods** engineered so every discovery and lifecycle transition can be tested immediately:

### Competitions
| Competition ID | Tier | Category | Team Size | Linked Pods |
| :--- | :--- | :--- | :--- | :--- |
| `comp-gdg` | `OFFICIAL` | `Hackathon` | `2–4` | `pod-gdg` (`RECRUITING`) |
| `comp-fintech` | `OFFICIAL` | `Case Competition` | `2–4` | `pod-fintech` (`RECRUITING`) |
| `comp-edge-ai` | `OFFICIAL` | `Datathon` | `2–3` | `pod-edge-ai` (`VERIFYING`) |
| `comp-biohealth` | `OFFICIAL` | `Design & Pitch` | `2–4` | `pod-health` (`COMPLETED`) |
| `comp-civic-transit` | `COMMUNITY` | `Hackathon` | `2–4` | `pod-transit` (`LAUNCHED`) |
| `comp-campus-pitch` | `COMMUNITY` | `Design & Pitch` | `2–4` | *(0 pods — exercises `Host first pod` empty lobby state)* |

### Personas
| ID | Name | University | Primary Role | Ledger (`Launched / Completed / Flags → Score`) |
| :--- | :--- | :--- | :--- | :--- |
| `u-nadia` *(default)* | Nadia Kusuma | ITB (Sem 6) | Backend & Systems Engineer | `4 / 4 / 0 → 100%` |
| `u-rafa` | Rafa Pratama | Universitas Indonesia (Sem 7) | Product & Strategy Lead | `5 / 5 / 0 → 100%` |
| `u-alicia` | Alicia Tan | NUS (Sem 5) | UI/UX Designer | `3 / 3 / 0 → 100%` |
| `u-kevin` | Kevin Wijaya | UGM (Sem 6) | ML & Data Engineer | `4 / 3 / 1 → 70%` |
| `u-maya` | Maya Salsabila | BINUS University (Sem 5) | Product Designer | `2 / 2 / 0 → 100%` |
| `u-dion` | Dion Mahendra | Stanford University (Sem 4) | Frontend Engineer | `0 / 0 / 0 → New` |

### Lifecycle Pods
| Pod ID | Status | Host | Instant Test Scenario for Default User (`Nadia`) |
| :--- | :--- | :--- | :--- |
| `pod-gdg` | `RECRUITING` (`1/3`) | Nadia | **Host Review Queue**: 3 pending proof submissions (`Alicia`, `Maya`, `Rafa`) ready to `Accept & lock` → triggers `VERIFYING`. |
| `pod-fintech` | `RECRUITING` (`2/3`) | Rafa | **Proof-of-Readiness Gate**: Slot 3 (`API & Settlement Prototype Dev`) is `OPEN` for Nadia to click `Submit proof` with 1-click GitHub quick-fill. |
| `pod-edge-ai` | `VERIFYING` (`2/3 ready`) | Kevin | **Mutual Launch Check**: Kevin & Dion already confirmed; Nadia is 1 click (`Confirm ready`) away from flipping the Pod to `LAUNCHED` and unlocking Discord! |
| `pod-transit` | `LAUNCHED` (`3/3`) | Nadia | **Post-Launch Controls**: Unlocked channel + contacts; `Alicia` is queued as `BACKUP` on Slot 2 to test **Ghost Recovery (`Release & promote`)** or **1-Click Wrap-Up (`Confirm completed`)**. |
| `pod-health` | `COMPLETED` (`3/3`) | Alicia | **Completed Archive**: Shows finalized Pod with unlocked squad channel and earned Reliability Ledger credit. |
