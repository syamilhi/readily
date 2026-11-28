# Readily — Architecture & Data Schema (Clean Slate)

## 1. Technical Architecture

```
┌───────────────────────────────────────────────────────────┐
│  Next.js App Router (React + TypeScript + Tailwind CSS)   │
│  - Tokenized CSS Light/Dark Theme  - Material Symbols     │
│  - Pods Lobby  - Pod Workspace  - Proof Gate  - Profile   │
└──────────────────────────────┬────────────────────────────┘
                               │ Typed Repository Interface
                               ▼
┌───────────────────────────────────────────────────────────┐
│  Data Layer                                               │
│  - Local Mode: Seeded Realistic Data + localStorage       │
│  - Production Mode: Firebase (Auth + Firestore) OR        │
│                     Supabase (Auth + Postgres RLS)        │
└───────────────────────────────────────────────────────────┘
```

---

## 2. Pod & Slot State Machine

```
PodStatus:
  RECRUITING ──(all slots locked)──▶ VERIFYING ──(all members confirm)──▶ LAUNCHED ──▶ COMPLETED
       │                                                                      │
       └────────────────────(window expires unfilled)──▶ EXPIRED              └──(slot released)──▶ RECRUITING

SlotStatus:
  OPEN ──(Host accepts proof)──▶ LOCKED ──(Host releases w/ audit)──▶ OPEN (or LOCKED to promoted Backup)

ApplicationStatus:
  PENDING ──▶ ACCEPTED | BACKUP | DECLINED
```

---

## 3. Core Data Entities

### `UserProfile`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | `string` | Unique user ID |
| `name` | `string` | Full name |
| `campusEmail` | `string` | Verified `.edu` / `.ac.id` email |
| `isCampusVerified` | `boolean` | Domain verification flag |
| `university`, `major`, `semester` | `string`, `string`, `number` | Academic metadata |
| `primaryRole` | `string` | Primary craft (e.g., `UI/UX Designer`) |
| `skills` | `string[]` | Structured tags |
| `weeklyHours` | `string` | Availability range |
| `links` | `{ github?, figma?, behance?, linkedin?, portfolio? }` | Verifiable work URLs |
| `contactHandle` | `string` | **Gated** — revealed only in `LAUNCHED` Pods |
| `reliability` | `{ score: number; podsLaunched: number; podsCompleted: number; ghostFlags: number }` | Earned execution ledger |

### `Pod`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | `string` | Unique Pod ID |
| `title` | `string` | Host-defined goal or competition title |
| `goalSummary` | `string` | Concise trajectory / scope |
| `goalCategory` | `'Hackathon' \| 'Case Competition' \| 'Research' \| 'Quick Build'` | Category filter |
| `eventTag` | `string` | Searchable event tag (e.g., `GDG Hackfest 2026`) |
| `hostId` | `string` | References `UserProfile.id` |
| `mode` | `'Remote' \| 'Hybrid' \| 'On-Campus'` | Collaboration mode |
| `commitment` | `string` | Expected pace (e.g., `12 hrs/wk`) |
| `recruitExpiresISO` | `string` | Recruitment cutoff (default ≤28 days from creation) |
| `deadlineISO` | `string` | Competition or sprint deadline |
| `status` | `'RECRUITING' \| 'VERIFYING' \| 'LAUNCHED' \| 'COMPLETED' \| 'EXPIRED'` | Lifecycle state |
| `handoffLink` | `string` | **Gated** Discord / WhatsApp / Meet URL |

### `RoleSlot`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id`, `podId` | `string` | Identifiers |
| `roleTitle` | `string` | Required role (e.g., `UI/UX Designer`) |
| `requiredProofLabel` | `string` | Required work artifact (e.g., `Figma / Portfolio`) |
| `status` | `'OPEN' \| 'LOCKED'` | Occupancy state |
| `lockedUserId` | `string \| null` | Locked member (`hostId` for Slot 1) |
| `isHostSlot` | `boolean` | Marks Host's own slot |
| `launchConfirmed` | `boolean` | Mutual verification check before `LAUNCHED` |
| `completionConfirmed` | `boolean` | 1-click wrap-up confirmation |

### `SlotApplication`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id`, `podId`, `slotId`, `applicantId` | `string` | Identifiers |
| `proofUrl` | `string` | Validated `https://` work link |
| `pitch` | `string` | Concise 20–240 char role note |
| `status` | `'PENDING' \| 'ACCEPTED' \| 'BACKUP' \| 'DECLINED'` | Review state |
| `submittedAtISO` | `string` | Timestamp |

### `SlotReleaseAudit`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id`, `podId`, `slotId` | `string` | Identifiers |
| `releasedUserId`, `releasedByHostId` | `string` | Actor & target |
| `reason` | `string` | Documented reason (`Unresponsive`, `Missed early check-in`, `Mutual withdrawal`) |
| `promotedUserId` | `string \| null` | Backup candidate promoted immediately, if any |
| `timestampISO` | `string` | Immutable audit timestamp |

---

## 4. Security & Integrity Rules (Production)

1. **Gated Handoff & Contact**: `Pod.handoffLink` and `UserProfile.contactHandle` are readable **only** when `Pod.status === 'LAUNCHED'` and `auth.uid` occupies a locked `RoleSlot` in that Pod.
2. **Proof Gate Enforcement**: Server/RLS rejects any `SlotApplication` without a valid `https://` URL and `pitch.length >= 20`.
3. **Immutable Release Audits**: Every post-lock slot removal appends to `SlotReleaseAudit` and updates reliability only for documented ghost/unresponsive reasons.
4. **Auto-Expiry**: Pods still in `RECRUITING` past `recruitExpiresISO` transition to `EXPIRED` so open lobbies stay fresh.
