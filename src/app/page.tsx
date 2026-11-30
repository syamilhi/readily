'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { COLLABORATION_MODES, GOAL_CATEGORIES } from '@/lib/domain';
import type { CollaborationMode, GoalCategory } from '@/types/readily';
import { CompetitionCard } from '@/components/CompetitionCard';
import { MaterialIcon } from '@/components/MaterialIcon';
import { PodCard } from '@/components/PodCard';
import { PodDetailModal } from '@/components/PodDetailModal';

type LobbyView = 'competitions' | 'open' | 'history' | 'completed';
type CompStatusFilter = 'ALL' | 'OPEN' | 'ENDED';
type RoleFilter = 'ALL' | 'FRONTEND' | 'BACKEND' | 'DESIGN' | 'ML' | 'BUSINESS';
type SortOption = 'CLOSING' | 'NEWEST';

const ROLE_FILTER_OPTIONS: readonly {
  value: RoleFilter;
  label: string;
  keywords: readonly string[];
}[] = [
  { value: 'ALL', label: 'All roles', keywords: [] },
  {
    value: 'FRONTEND',
    label: 'Frontend',
    keywords: ['frontend', 'web', 'react', 'next', 'mobile', 'viz', 'client'],
  },
  {
    value: 'BACKEND',
    label: 'Backend',
    keywords: ['backend', 'api', 'systems', 'iot', 'infra', 'server', 'geospatial', 'sync'],
  },
  {
    value: 'DESIGN',
    label: 'UI/UX',
    keywords: ['ui', 'ux', 'design', 'figma', 'deck', 'product'],
  },
  {
    value: 'ML',
    label: 'ML / Data',
    keywords: ['ml', 'ai', 'data', 'model', 'benchmark', 'quant', 'analytics'],
  },
  {
    value: 'BUSINESS',
    label: 'Business / Pitch',
    keywords: ['pitch', 'business', 'strategy', 'finance', 'case', 'ops', 'analyst', 'modeler'],
  },
];

function matchesRoleFilter(roleTitle: string, filter: RoleFilter): boolean {
  if (filter === 'ALL') return true;
  const entry = ROLE_FILTER_OPTIONS.find((opt) => opt.value === filter);
  if (!entry) return true;
  const lower = roleTitle.toLowerCase();
  return entry.keywords.some((kw) => lower.includes(kw));
}

function LobbyViewSync({ onSync }: { onSync: (v: LobbyView) => void }) {
  const searchParams = useSearchParams();
  const rawView = searchParams?.get('view');
  useEffect(() => {
    const nextView: LobbyView =
      rawView === 'open' ||
      rawView === 'history' ||
      rawView === 'completed'
        ? rawView
        : 'competitions';
    onSync(nextView);
  }, [rawView, onSync]);
  return null;
}

const VIEW_HEADINGS: Record<LobbyView, string> = {
  competitions: 'Competitions',
  open: 'Open Pods',
  history: 'History',
  completed: 'Completed Pods',
};

function FilterSelect({
  ariaLabel,
  value,
  active,
  onChange,
  children,
}: {
  ariaLabel: string;
  value: string;
  active?: boolean;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative inline-flex items-center">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`cursor-pointer appearance-none rounded-full border py-1 pl-3 pr-7 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
          active
            ? 'border-[var(--accent-border)] bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
        }`}
      >
        {children}
      </select>
      <span className="pointer-events-none absolute right-2 flex items-center text-[var(--text-muted)]">
        <MaterialIcon name="expand_more" size={15} />
      </span>
    </div>
  );
}

export default function CompetitionsLobbyPage() {
  const { state, viewerId, isAuthenticated, nowMs } = useReadily();
  const [view, setView] = useState<LobbyView>('competitions');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GoalCategory | 'ALL'>('ALL');
  const [modeFilter, setModeFilter] = useState<CollaborationMode | 'ALL'>('ALL');
  const [compStatus, setCompStatus] = useState<CompStatusFilter>('ALL');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('CLOSING');
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);

  const handleSyncView = useCallback((nextView: LobbyView) => {
    setView(nextView);
  }, []);

  const effectiveNowMs = nowMs ?? Date.now();

  const filteredCompetitions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.competitions.filter((comp) => {
      if (category !== 'ALL' && comp.category !== category) return false;
      if (modeFilter !== 'ALL' && comp.mode !== modeFilter) return false;

      if (compStatus !== 'ALL') {
        const regMs = Date.parse(comp.registrationDeadlineISO);
        const subMs = Date.parse(comp.submissionDeadlineISO);
        const isOpenReg = effectiveNowMs <= regMs && effectiveNowMs <= subMs;
        if (compStatus === 'OPEN' && !isOpenReg) return false;
        if (compStatus === 'ENDED' && isOpenReg) return false;
      }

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

    return [...list].sort((a, b) => {
      if (sortBy === 'NEWEST') {
        return Date.parse(b.createdAtISO) - Date.parse(a.createdAtISO);
      }
      const aReg = Date.parse(a.registrationDeadlineISO);
      const bReg = Date.parse(b.registrationDeadlineISO);
      const aEnded = aReg < effectiveNowMs;
      const bEnded = bReg < effectiveNowMs;
      if (aEnded !== bEnded) return aEnded ? 1 : -1;
      return aEnded ? bReg - aReg : aReg - bReg;
    });
  }, [
    state.competitions,
    category,
    modeFilter,
    compStatus,
    query,
    sortBy,
    effectiveNowMs,
  ]);

  const filteredPods = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.pods.filter((pod) => {
      if (
        view === 'open' &&
        (pod.competitionId !== null || pod.status !== 'RECRUITING')
      ) {
        return false;
      }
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
      if (modeFilter !== 'ALL' && pod.mode !== modeFilter) return false;

      const podSlots = state.slots.filter((s) => s.podId === pod.id);
      if (view === 'open' && roleFilter !== 'ALL') {
        const hasMatchingOpenSlot = podSlots.some(
          (s) => s.status === 'OPEN' && matchesRoleFilter(s.roleTitle, roleFilter)
        );
        if (!hasMatchingOpenSlot) return false;
      }

      if (!q) return true;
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

    return [...list].sort((a, b) => {
      if (sortBy === 'NEWEST') {
        return Date.parse(b.createdAtISO) - Date.parse(a.createdAtISO);
      }
      const aTarget =
        a.status === 'RECRUITING' ? a.recruitExpiresISO : a.deadlineISO;
      const bTarget =
        b.status === 'RECRUITING' ? b.recruitExpiresISO : b.deadlineISO;
      return Date.parse(aTarget) - Date.parse(bTarget);
    });
  }, [
    state.pods,
    state.slots,
    state.users,
    view,
    query,
    category,
    modeFilter,
    roleFilter,
    sortBy,
  ]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    category !== 'ALL' ||
    modeFilter !== 'ALL' ||
    (view === 'competitions' && compStatus !== 'ALL') ||
    (view === 'open' && roleFilter !== 'ALL');

  const clearFilters = () => {
    setQuery('');
    setCategory('ALL');
    setModeFilter('ALL');
    setCompStatus('ALL');
    setRoleFilter('ALL');
  };

  return (
    <div className="space-y-5">
      <Suspense fallback={null}>
        <LobbyViewSync onSync={handleSyncView} />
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

        {view === 'competitions' ? (
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {filteredCompetitions.length}{' '}
            {filteredCompetitions.length === 1 ? 'competition' : 'competitions'}
          </span>
        ) : (
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {filteredPods.length} {filteredPods.length === 1 ? 'pod' : 'pods'}
          </span>
        )}
      </div>

      {/* Search & Category / Attribute Filter Bar */}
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Category Pills */}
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

          {/* Right: Compact Dropdown Filters & Sort */}
          <div className="flex flex-wrap items-center gap-1.5">
            {view === 'open' ? (
              <FilterSelect
                ariaLabel="Filter by open role"
                value={roleFilter}
                active={roleFilter !== 'ALL'}
                onChange={(v) => setRoleFilter(v as RoleFilter)}
              >
                {ROLE_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </FilterSelect>
            ) : null}

            <FilterSelect
              ariaLabel="Filter by mode"
              value={modeFilter}
              active={modeFilter !== 'ALL'}
              onChange={(v) => setModeFilter(v as CollaborationMode | 'ALL')}
            >
              <option value="ALL">All modes</option>
              {COLLABORATION_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </FilterSelect>

            {view === 'competitions' ? (
              <FilterSelect
                ariaLabel="Filter by registration status"
                value={compStatus}
                active={compStatus !== 'ALL'}
                onChange={(v) => setCompStatus(v as CompStatusFilter)}
              >
                <option value="ALL">All status</option>
                <option value="OPEN">Open reg</option>
                <option value="ENDED">Ended</option>
              </FilterSelect>
            ) : null}

            <FilterSelect
              ariaLabel="Sort results"
              value={sortBy}
              onChange={(v) => setSortBy(v as SortOption)}
            >
              <option value="CLOSING">Closing soon</option>
              <option value="NEWEST">Newest</option>
            </FilterSelect>
          </div>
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
        <ul role="list" className="grid gap-5 md:grid-cols-2">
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
          {hasActiveFilters ? (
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
