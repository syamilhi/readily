# Readily — Product Specification (Clean Slate)

> **Purpose:** A minimalist, high-signal lobbying and team-up launchpad where credible students form Role-Locked Pods through verifiable proof—and launch into execution without chat-room noise.

---

## 1. Product Philosophy & Boundaries

Readily solves the **first 3–5 days of team formation**—the highest-leverage bottleneck in competitions and short-term builds.

| Readily IS | Readily is NOT |
| :--- | :--- |
| A structured lobby of finite, Role-Locked Pods | A chaotic group chat or messaging app |
| A Proof-of-Readiness filter for both Hosts and Joiners | A swipe-first or photo-first matching app |
| A clean launchpad that unlocks external channels at Launch | A heavy project-management or kanban suite |
| An earned Reliability Ledger built from real completions | A self-claimed resume wall |

---

## 2. Core Lifecycle: Post → Proof → Mutual Launch

```
[Host Creates Pod (≤28d)]
          │
          ▼
     RECRUITING ──(Applicant submits Proof URL + Note)──▶ Host Reviews
          │                                                ├─ Accept (Locks Slot)
          │                                                ├─ Backup (Queues Candidate)
          │                                                └─ Decline
          ▼ (All slots filled)
      VERIFYING ──(Every member clicks Ready)──▶ LAUNCHED
                                                    │
                    ┌───────────────────────────────┴───────────────────────────────┐
                    ▼                                                               ▼
         [Team builds externally]                                        [Only if needed]
         (Discord / WA / GitHub)                                         ├─ Ghost Recovery: Release & Promote Backup
                                                                         └─ Wrap-Up: 1-Click Completed → Credibility +1
```

---

## 3. Core Feature Specifications

### 3.1 Credible Student Profile
- **Identity & Academic Proof**: Name, verified campus email (`.edu` / `.ac.id`), university, major, semester, primary role, skills, weekly availability.
- **Work Links**: GitHub, Figma, Behance, LinkedIn, Portfolio.
- **Reliability Ledger**: `Pods Launched`, `Completed`, `On-Time / Reliability %`, `Ghost Flags`. New users start neutral (`New`) with zero penalty until their first Pod.
- **Privacy Gate**: Direct contact handle (Discord / WhatsApp / Email) is hidden publicly and revealed **only** after a Pod reaches `LAUNCHED`.

### 3.2 Host-Driven Pod Creation
- **Trajectory**: Title, concise scope, category (`Hackathon`, `Case Competition`, `Research`, `Quick Build`), event tag, collaboration mode (`Remote`, `Hybrid`, `On-Campus`), commitment.
- **Finite Window**: Recruitment window capped at **≤28 days** by default (configurable for major events) + target competition/goal deadline. Expired unfilled Pods archive cleanly.
- **Role-Locked Slots (2–6, default 3)**:
  - `Slot 1` is automatically locked by the Host with their role and verified profile.
  - Each open slot specifies a **Role Title** and **Required Proof** (e.g., `Figma / Portfolio`, `GitHub Repo`, `Pitch Deck`).
- **Gated Channel URL**: External Discord / WhatsApp / Meet link hidden until `LAUNCHED`.

### 3.3 Proof-of-Readiness Gate
- Clicking an `OPEN` slot opens a compact proof form requiring:
  1. Valid `https://` **Proof URL** (with 1-click quick-fill from the user's verified profile links).
  2. Concise **Role Note** (20–240 chars).
- The applicant's **Credible Student Card** is attached automatically.
- Host reviews per slot: **Accept & lock**, **Backup**, or **Decline**.

### 3.4 Mutual Launch Confirmation
- Once all slots are locked, the Pod enters `VERIFYING`.
- Each locked member clicks **Confirm ready** (typically within 24–48h) so stale or forgotten applications never silently stall a team.
- Once all confirm, the Pod transitions to `LAUNCHED`, unlocking the team channel and member contact handles.

### 3.5 Post-Launch Safety Net (Lightweight)
- **Optional Early Check-In / Ghost Recovery**: If a member disappears after Launch, the Host can **Release slot** with a logged audit reason (`Unresponsive`, `Missed early check-in`, `Mutual withdrawal`) and **Promote a Backup** from the slot's pre-vetted queue in one action.
- **Two-Sided Fairness**: Every release writes an immutable `SlotReleaseAudit` entry visible on the Pod timeline so Hosts remain accountable too.
- **Wrap-Up**: After the target deadline, members confirm **Completed** (1 click) to record the Pod on everyone's Reliability Ledger.

---

## 4. Core Screens (Minimal Surface Area)

1. **Pods (`/`)**: Search pill, category pills, `Open only` toggle, scannable 2-column grid of Pod cards with inline slot matrices.
2. **Pod Workspace (`/pods/[id]`)**: Header + deadline + channel lock state, Role Slots with Proof Gate & Host review queue, Mutual Launch bar, and lightweight Post-Launch recovery/wrap-up controls.
3. **Create Pod (`/create`)**: Single clean form for trajectory, ≤28d window, gated channel URL, and 2–6 Role Slots.
4. **My Pods (`/my-pods`)**: `Hosted`, `Joined`, and `Submissions` sections with pending-review indicator.
5. **Profile (`/profile`)**: Live credibility card preview + editable academic, skill, work link, and gated contact fields.
