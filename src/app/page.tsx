'use client';

import React, { useMemo, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { PodCard } from '@/components/PodCard';
import { useReadily } from '@/context/ReadilyContext';
import { GoalCategory } from '@/types/readily';

const CATEGORIES: Array<'All' | GoalCategory> = [
  'All',
  'Hackathon',
  'Case Competition',
  'Research',
  'Quick Build',
];

export default function ExplorePodsPage() {
  const { state } = useReadily();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | GoalCategory>('All');
  const [openOnly, setOpenOnly] = useState(false);

  const openSlotPodIds = useMemo(() => {
    const ids = new Set<string>();
    for (const s of state.slots) {
      if (s.status === 'OPEN') ids.add(s.podId);
    }
    return ids;
  }, [state.slots]);

  const filteredPods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.pods.filter((pod) => {
      if (category !== 'All' && pod.goalCategory !== category) return false;
      if (openOnly && !openSlotPodIds.has(pod.id)) return false;
      if (!q) return true;

      const podSlots = state.slots.filter((s) => s.podId === pod.id);
      const slotText = podSlots
        .map((s) => `${s.roleTitle} ${s.requiredProofLabel}`)
        .join(' ')
        .toLowerCase();

      return (
        pod.title.toLowerCase().includes(q) ||
        pod.eventTag.toLowerCase().includes(q) ||
        pod.goalSummary.toLowerCase().includes(q) ||
        slotText.includes(q)
      );
    });
  }, [state.pods, state.slots, query, category, openOnly, openSlotPodIds]);

  const totalOpenSlots = state.slots.filter((s) => s.status === 'OPEN').length;
  const activePodsCount = state.pods.filter((p) => p.status === 'ACTIVE').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-2xl font-medium tracking-tight text-[var(--text)]">
          Pods
        </h1>
        <div className="font-mono-tabular flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span>{state.pods.length} pods</span>
          <span>·</span>
          <span className="text-[var(--accent)]">{totalOpenSlots} open</span>
          <span>·</span>
          <span className="text-[var(--ok-text)]">{activePodsCount} active</span>
        </div>
      </div>

      {/* Google Search-style Pill Search & Filter Strip */}
      <div className="space-y-3">
        <div className="relative">
          <MaterialIcon
            name="search"
            size={20}
            className="pointer-events-none absolute left-4 top-3 text-[var(--text-muted)]"
          />
          <input
            type="text"
            aria-label="Search pods"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pods, roles, or events"
            className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-11 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] focus:border-[var(--accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                category === cat
                  ? 'border-[var(--accent-border)] bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
              }`}
            >
              {cat}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setOpenOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
              openOnly
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
            }`}
          >
            <MaterialIcon name="tune" size={15} />
            <span>Open only</span>
          </button>
        </div>
      </div>

      {filteredPods.length === 0 ? (
        <div className="g-card p-10 text-center">
          <p className="text-sm text-[var(--text-secondary)]">No matching pods</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredPods.map((pod) => (
            <PodCard key={pod.id} pod={pod} />
          ))}
        </div>
      )}
    </div>
  );
}
