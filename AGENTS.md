# Agent Base Mind — Minimalist Professional Lobbying & Zero-Overexplaining Standard

This workspace builds **Readily**: a minimal, professional lobbying and team-up launchpad (Role-Locked Pods → Proof-of-Readiness Gate → Mutual Launch → Step out of the way).

---

## 1. Product Boundaries (Do Not Violate)

- **Competition-Only Scope**: Strictly for time-bounded student competitions (`Hackathon`, `Case Competition`, `Datathon`, `Design & Pitch`) with real deadlines—not long-horizon academic research or open-ended casual side projects.
- **Lobby & Launchpad, Not a Workspace**: Pods recruit for a finite window (≤28 days), lock via verifiable proof, confirm mutual readiness, unlock the external team channel, and step out of the way.
- **Never add**: real-time chat rooms, kanban/task boards, photo-first swipe cards, social feeds, or decorative gamification.
- **Two-Sided Credibility**: Both Hosts (`Slot 1`) and Joiners show verifiable academic/work proof and an earned Reliability Ledger.
- **Post-Launch Scope**: Strictly limited to **Ghost Recovery** (Release Slot + Promote Backup with audit reason) and **1-Click Wrap-Up** (`Completed`).

---

## 2. Core UI Law: Affordance Over Explanation

**Never narrate what layout, shape, placement, iconography, or state already communicates.**
- If a user understands an element with the text covered up, **delete the text**.
- Replace instructional sentences with **silent signifiers** (Material Symbols icon, status pill, disabled state, tabular count, or concise `1–3 word` label).

### Immediate Red Flags (Do Not Ship)
1. **Eyebrow Badge Bloat**: Decorative category pills above an `<h1>` echoing the heading.
2. **Manifesto / Pitch Subtitles**: Explanatory paragraphs under page titles inside a functional app.
3. **Tutorial / Mechanical Narration**: Inline instructions explaining flows (*"You cannot join by clicking..."*, *"Once locked..."*, *"Logged transparently..."*).
4. **Redundant Section Subtitles**: Descriptions under `<h2>`/`<h3>` restating the list directly below.
5. **Label–Helper–Placeholder Triplication**: Repeating the same prompt across label, helper line, and placeholder.
6. **Permanent Explainer Banners**: Static callout boxes describing permissions or demo usage instead of compact pills (`Members only`, `Locked`).

---

## 3. Visual Restraint Baseline (Google Search / Drive / Account Standard)

- **Tokens Only**: Use CSS custom properties (`var(--surface)`, `var(--border)`, `var(--text)`, `var(--accent)`, semantic status tokens) supporting **both Light and Dark mode**. Zero hardcoded hex colors in `.tsx`/`.jsx` files.
- **Palette**: Calm neutral surfaces with a **single Google Blue accent** (`#1a73e8` light / `#8ab4f8` dark). No gradients, no heavy drop shadows, no loud colors.
- **Geometry**: Pill-shaped buttons (`9999px`), rounded cards (`16px`) with `1px` hairline borders, subtle `150ms` transitions, accessible contrast and `focus-visible` rings.
- **Typography & Icons**: `Inter` / Google Sans / `Roboto` + `Roboto Mono` (`tabular-nums`) for counts, deadlines, semesters, and scores. **Material Symbols Outlined** icons only—used sparingly for navigation, input prefixes, and status signifiers.
- **Copy Ceilings**:
  - Page title: `1–4 words`, no subtitle sentence.
  - Section header: `1–3 words` + optional inline tabular count.
  - Button: `1–3 words` (verb + noun).
  - Form helper text: `0 words` by default; use inline counters or concrete placeholders (`< 45 chars`) instead.

---

## 4. Mandatory Skill Trigger

Whenever creating, editing, or reviewing UI components or pages in `src/`, load and follow `.agents/skills/minimal-ui-discipline/SKILL.md` and run its AST copy-bloat audit script (`npm run audit:ui`) before finalizing.
