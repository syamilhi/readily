# Before / After Patterns — Google Minimalist & Zero-Overexplaining JSX

Concrete transformations using CSS design tokens (`var(--*)`), Material Symbols, pill buttons, and silent affordances.

---

## 1. Page Header (`[OE-1]` + `[OE-2]`)

**Before (Over-explaining + hardcoded colors):**
```tsx
<div className="inline-flex rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-xs">
  Proof-of-Readiness Directory
</div>
<h1>Explore Role-Locked Pods</h1>
<p>
  No swiping, no chaotic group chats. Inspect exact open role slots, attach
  verifiable work proof, and launch your team.
</p>
```

**After (Google Minimalist):**
```tsx
<div className="flex items-baseline justify-between">
  <h1 className="text-2xl font-medium tracking-tight text-[var(--text)]">Pods</h1>
  <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
    4 pods · 4 open
  </span>
</div>
```

---

## 2. Gated Channel Access (`[OE-5]`)

**Before (Policy paragraph):**
```tsx
<div className="rounded-xl border bg-[#f8f9fa] px-4 py-3 text-xs">
  <Lock className="h-4 w-4" />
  <span>
    Team Discord / WhatsApp / Meet handoff link and member contact handles
    remain hidden until the Pod launches.
  </span>
</div>
```

**After (Silent Icon + 3-word Signifier):**
```tsx
<span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
  <MaterialIcon name="lock" size={16} />
  <span>Channel · Members only</span>
</span>
```

---

## 3. Proof-of-Readiness Modal (`[OE-3]` + `[OE-6]`)

**Before (Mechanical narration + verbose placeholder):**
```tsx
<div className="rounded-lg bg-[#e8f0fe] px-4 py-3 text-xs">
  <p>You cannot join by clicking a button. Paste verifiable work so the Host can lock your slot.</p>
</div>
<label>Proof Link (URL) *</label>
<input placeholder="https://figma.com/file/... or https://github.com/..." />
```

**After (Control speaks for itself):**
```tsx
<label className="block text-xs font-medium text-[var(--text)]">
  Figma prototype URL *
</label>
<input
  placeholder="https://figma.com/file/..."
  className="g-input mt-1.5 py-2 pl-9 pr-3 text-sm"
/>
```

---

## 4. Section Headers (`[OE-4]`)

**Before:**
```tsx
<h2>Role-Locked Pod Slots</h2>
<p>Proof-of-Readiness Gate required for every open slot</p>
```

**After:**
```tsx
<div className="flex items-baseline justify-between">
  <h2 className="text-base font-medium text-[var(--text)]">Slots</h2>
  <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
    1/3 locked
  </span>
</div>
```

---

## 5. Form Field with Privacy / Audit Constraint (`[OE-5]` + `[OE-6]`)

**Before:**
```tsx
<label>Documented Audit Reason *</label>
<p className="text-[11px]">Logged transparently on the Pod timeline for two-sided fairness.</p>
<select>...</select>
```

**After:**
```tsx
<div className="flex items-center justify-between">
  <label className="text-xs font-medium text-[var(--text)]">Reason *</label>
  <span className="text-[11px] text-[var(--text-secondary)]">Recorded on timeline</span>
</div>
<select className="g-input mt-1.5 px-3 py-2 text-sm">...</select>
```

---

## 6. Empty States (`[OE-7]`)

**Before:**
```tsx
<p>You haven't locked into any external Pods yet. Explore open slots to join a team.</p>
```

**After:**
```tsx
<div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
  <span>No joined pods</span>
  <Link href="/" className="font-medium text-[var(--accent)] hover:underline">
    Explore
  </Link>
</div>
```
