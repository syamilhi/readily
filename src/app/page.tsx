'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { GOAL_CATEGORIES } from '@/lib/domain';
import type { CompetitionTier, GoalCategory } from '@/types/readily';
import { CompetitionCard } from '@/components/CompetitionCard';
import { MaterialIcon } from '@/components/MaterialIcon';
import { PodCard } from '@/components/PodCard';
import { PodDetailModal } from '@/components/PodDetailModal';

type LobbyView = 'competitions' | 'open' | 'history' | 'completed';

function LobbyViewSync({
  onSync,
}: {
  onSync: (v: LobbyView, tier: CompetitionTier) => void;
}) {
  const searchParams = useSearchParams();
  const rawView = searchParams?.get('view');
  const rawTier = searchParams?.get('tier');
  useEffect(() => {
    const nextView: LobbyView =
      rawView === 'open' ||
      rawView === 'history' ||
      rawView === 'completed'
        ? rawView
        : 'competitions';
    const nextTier: CompetitionTier =
      rawTier === 'community' ? 'COMMUNITY' : 'OFFICIAL';
    onSync(nextView, nextTier);
  }, [rawView, rawTier, onSync]);
  return null;
}

const VIEW_HEADINGS: Record<LobbyView, string> = {
  competitions: 'Competitions',
  open: 'Open Pods',
  history: 'History',
  completed: 'Completed Pods',
};

export default function CompetitionsLobbyPage() {
  const { state, viewerId, isAuthenticated, nowMs } = useReadily();
  const [view, setView] = useState<LobbyView>('competitions');
  const [tier, setTier] = useState<CompetitionTier>('OFFICIAL');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GoalCategory | 'ALL'>('ALL');
  const [withOpenPodsOnly, setWithOpenPodsOnly] = useState(false);
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);

  const officialCount = useMemo(
    () => state.competitions.filter((c) => c.tier === 'OFFICIAL').length,
    [state.competitions]
  );

  const communityCount = useMemo(
    () => state.competitions.filter((c) => c.tier === 'COMMUNITY').length,
    [state.competitions]
  );

  const recruitingPodCount = useMemo(
    () => state.pods.filter((p) => p.status === 'RECRUITING').length,
    [state.pods]
  );

  const filteredCompetitions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.competitions.filter((comp) => {
      if (comp.tier !== tier) return false;
      if (category !== 'ALL' && comp.category !== category) return false;

      const compPods = state.pods.filter((p) => p.competitionId === comp.id);
      const hasOpenPods = compPods.some((p) => p.status === 'RECRUITING');
      if (withOpenPodsOnly && !hasOpenPods) return false;

      if (!q) return true;
      const haystack = [
        comp.title,
        comp.organizerName,
        comp.category,
        comp.mode,
        comp.scopeLabel,
        comp.summary,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [
    state.competitions,
    state.pods,
    tier,
    category,
    withOpenPodsOnly,
    query,
  ]);

  const filteredPods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.pods.filter((pod) => {
      if (view === 'open' && pod.status !== 'RECRUITING') return false;
      if (view === 'completed' && pod.status !== 'COMPLETED') return false;
      if (
        view === 'history' &&
        pod.status !== 'COMPLETED' &&
        pod.status !== 'LAUNCHED' &&
        pod.status !== 'EXPIRED'
      ) {
        return false;
      }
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
  }, [state.pods, state.slots, state.users, view, query, category]);

  const clearFilters = () => {
    setQuery('');
    setCategory('ALL');
    setWithOpenPodsOnly(false);
  };

  return (
    <div className="space-y-5">
      <Suspense fallback={null}>
        <LobbyViewSync
          onSync={(nextView, nextTier) => {
            setView(nextView);
            setTier(nextTier);
          }}
        />
      </Suspense>

      {/* Main Content Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1
            id="main-title"
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight text-[var(--text)]"
          >
            {VIEW_HEADINGS[view]}
          </h1>

          {view === 'competitions' ? (
            <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {officialCount} official · {communityCount} community ·{' '}
              {recruitingPodCount} open pods
            </span>
          ) : (
            <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {filteredPods.length}{' '}
              {filteredPods.length === 1 ? 'pod' : 'pods'} ·{' '}
              {recruitingPodCount} open
            </span>
          )}
        </div>

        {/* Tier Switcher on Competitions Directory (Official vs Community) */}
        {view === 'competitions' ? (
          <div
            role="tablist"
            aria-label="Competition tier"
            className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tier === 'OFFICIAL'}
              onClick={() => setTier('OFFICIAL')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                tier === 'OFFICIAL'
                  ? 'bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              <MaterialIcon name="verified" size={14} />
              <span>Official</span>
              <span className="font-mono-tabular opacity-80">
                {officialCount}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tier === 'COMMUNITY'}
              onClick={() => setTier('COMMUNITY')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                tier === 'COMMUNITY'
                  ? 'bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              <MaterialIcon name="public" size={14} />
              <span>Community</span>
              <span className="font-mono-tabular opacity-80">
                {communityCount}
              </span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Search & Category Filter Bar */}
      <search className="space-y-3">
        <form onSubmit={(e) => e.preventDefault()} className="relative">
          <label htmlFor="pod-search-input" className="visually-hidden">
            {view === 'competitions' ? 'Search competitions' : 'Search pods'}
          </label>
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[var(--text-muted)]">
            <MaterialIcon name="search" size={18} />
          </span>
          <input
            id="pod-search-input"
            name="q"
            type="search"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={
              view === 'competitions'
                ? 'Competition, organizer, scope...'
                : 'Role, event, skill...'
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="g-input h-10 !rounded-full pl-11 pr-9 text-sm"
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

          {view === 'competitions' ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]">
              <input
                type="checkbox"
                name="withOpenPodsOnly"
                checked={withOpenPodsOnly}
                onChange={(e) => setWithOpenPodsOnly(e.target.checked)}
                className="h-3.5 w-3.5"
              />
              <span>With open pods</span>
            </label>
          ) : null}
        </div>
      </search>

      {/* Main Content List / Grid */}
      {view === 'competitions' ? (
        filteredCompetitions.length > 0 ? (
          <ul role="list" className="space-y-4">
            {filteredCompetitions.map((comp) => {
              const compPods = state.pods.filter(
                (p) => p.competitionId === comp.id
              );
              return (
                <li key={comp.id}>
                  <CompetitionCard
                    competition={comp}
                    pods={compPods}
                    slots={state.slots}
                    nowMs={nowMs}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
            <span>No matching competitions</span>
            <button
              type="button"
              onClick={clearFilters}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Clear filters
            </button>
          </div>
        )
      ) : filteredPods.length > 0 ? (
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
                    currentUserId={viewerId}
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
          {query || category !== 'ALL' ? (
            <button
              type="button"
              onClick={clearFilters}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Clear filters
            </button>
          ) : (
            <Link
              href={isAuthenticated ? '/create' : '/login'}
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
