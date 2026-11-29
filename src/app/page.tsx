'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { GOAL_CATEGORIES } from '@/lib/domain';
import type { GoalCategory } from '@/types/readily';
import { MaterialIcon } from '@/components/MaterialIcon';
import { PodCard } from '@/components/PodCard';
import { PodDetailModal } from '@/components/PodDetailModal';

type LobbyView = 'open' | 'explore' | 'history' | 'completed';

function LobbyViewSync({ onView }: { onView: (v: LobbyView) => void }) {
  const searchParams = useSearchParams();
  const raw = searchParams?.get('view');
  useEffect(() => {
    if (
      raw === 'explore' ||
      raw === 'history' ||
      raw === 'completed' ||
      raw === 'open'
    ) {
      onView(raw);
    } else {
      onView('open');
    }
  }, [raw, onView]);
  return null;
}

const VIEW_HEADINGS: Record<LobbyView, string> = {
  open: 'Pods',
  explore: 'Explore Opportunities',
  history: 'History',
  completed: 'Completed Pods',
};

export default function PodsLobbyPage() {
  const { state, currentUser, nowMs } = useReadily();
  const [view, setView] = useState<LobbyView>('open');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GoalCategory | 'ALL'>('ALL');
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);

  const recruitingCount = useMemo(
    () => state.pods.filter((p) => p.status === 'RECRUITING').length,
    [state.pods]
  );

  const filteredPods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.pods.filter((pod) => {
      if (view === 'completed' && pod.status !== 'COMPLETED') return false;
      if (
        view === 'history' &&
        pod.status !== 'COMPLETED' &&
        pod.status !== 'LAUNCHED' &&
        pod.status !== 'EXPIRED'
      ) {
        return false;
      }

      if (pod.status === 'EXPIRED' && openOnly) return false;
      if (openOnly && pod.status !== 'RECRUITING') return false;
      if (category !== 'ALL' && pod.goalCategory !== category) return false;

      if (!q) return true;
      const podSlots = state.slots.filter((s) => s.podId === pod.id);
      const host = state.users.find((u) => u.id === pod.hostId);

      const haystack = [
        pod.title,
        pod.goalSummary,
        pod.eventTag,
        pod.goalCategory,
        pod.mode,
        host?.name ?? '',
        host?.university ?? '',
        ...podSlots.map((s) => `${s.roleTitle} ${s.requiredProofLabel}`),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [state.pods, state.slots, state.users, view, query, category, openOnly]);

  const clearFilters = () => {
    setQuery('');
    setCategory('ALL');
    setOpenOnly(false);
  };

  return (
    <div className="space-y-5">
      <Suspense fallback={null}>
        <LobbyViewSync onView={setView} />
      </Suspense>

      {/* Main Content Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-[var(--text)]"
        >
          {VIEW_HEADINGS[view]}
        </h1>
        <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
          {filteredPods.length} pods · {recruitingCount} open
        </span>
      </div>

      {/* Search & Category Filter Bar */}
      <search className="space-y-3">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <label htmlFor="pod-search-input" className="visually-hidden">
              Search pods
            </label>
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[var(--text-muted)]">
              <MaterialIcon name="search" size={18} />
            </span>
            <input
              id="pod-search-input"
              name="q"
              type="search"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Role, event, skill..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="g-input h-10 rounded-xl pl-10 pr-9 text-sm"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute inset-y-0 right-2.5 my-auto inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
              >
                <MaterialIcon name="close" size={15} />
              </button>
            ) : null}
          </div>

          <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--text-secondary)] transition-colors has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]">
            <input
              type="checkbox"
              name="openOnly"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
              className="h-3.5 w-3.5"
            />
            <span>Open only</span>
          </label>
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', ...GOAL_CATEGORIES] as const).map((cat) => {
            const selected = category === cat;
            const label = cat === 'ALL' ? 'All' : cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-[var(--accent-border)] bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </search>

      {/* Responsive 2–3 Column Pod Grid */}
      {filteredPods.length > 0 ? (
        <ul role="list" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredPods.map((pod) => {
            const podSlots = state.slots.filter((s) => s.podId === pod.id);
            return (
              <li key={pod.id} className="flex">
                <div className="flex w-full [&>article]:w-full">
                  <PodCard
                    pod={pod}
                    slots={podSlots}
                    users={state.users}
                    applications={state.applications}
                    currentUserId={currentUser.id}
                    nowMs={nowMs}
                    onSelect={(id) => setSelectedPodId(id)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
          <span>No matching pods</span>
          {query || category !== 'ALL' || openOnly ? (
            <button
              type="button"
              onClick={clearFilters}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Clear filters
            </button>
          ) : (
            <Link
              href="/create"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              New Pod
            </Link>
          )}
        </div>
      )}

      <PodDetailModal
        podId={selectedPodId}
        onClose={() => setSelectedPodId(null)}
      />
    </div>
  );
}
