'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { formatCountdown, formatShortDate } from '@/lib/domain';
import { CompetitionFlyer } from '@/components/CompetitionFlyer';
import { MaterialIcon } from '@/components/MaterialIcon';
import { PodCard } from '@/components/PodCard';
import { PodDetailModal } from '@/components/PodDetailModal';
import { StatusChip } from '@/components/StatusChip';

export default function CompetitionLobbyPage() {
  const params = useParams<{ id: string }>();
  const competitionId = params?.id ?? '';

  const { state, viewerId, isAuthenticated, nowMs } = useReadily();
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);

  const competition = useMemo(
    () => state.competitions.find((c) => c.id === competitionId),
    [state.competitions, competitionId]
  );

  const compPods = useMemo(
    () => state.pods.filter((p) => p.competitionId === competitionId),
    [state.pods, competitionId]
  );

  const visiblePods = useMemo(
    () =>
      openOnly
        ? compPods.filter((p) => p.status === 'RECRUITING')
        : compPods,
    [compPods, openOnly]
  );

  if (!competition) {
    return (
      <div className="space-y-4">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-medium tracking-tight text-[var(--text)]"
        >
          Competition unavailable
        </h1>
        <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
          <span>Competition not found</span>
          <Link
            href="/"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Competitions
          </Link>
        </div>
      </div>
    );
  }

  const openPodsCount = compPods.filter((p) => p.status === 'RECRUITING').length;
  const openPodIds = new Set(
    compPods.filter((p) => p.status === 'RECRUITING').map((p) => p.id)
  );
  const openSeatsCount = state.slots.filter(
    (s) => openPodIds.has(s.podId) && s.status === 'OPEN'
  ).length;

  const regCountdown = formatCountdown(
    competition.registrationDeadlineISO,
    nowMs
  );
  const hostPodHref = isAuthenticated
    ? `/create?competitionId=${competition.id}`
    : '/login';

  return (
    <div className="space-y-6">
      <Link
        href={competition.tier === 'COMMUNITY' ? '/?tier=community' : '/'}
        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)]"
      >
        <MaterialIcon name="arrow_back" size={15} />
        <span>
          {competition.tier === 'COMMUNITY'
            ? 'Community competitions'
            : 'Competitions'}
        </span>
      </Link>

      {/* Competition Overview Card (Spacious Flyer Left + Facts & CTAs Right) */}
      <section className="g-card p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] lg:col-span-5">
            <CompetitionFlyer competition={competition} variant="hero" />
          </div>

          <div className="flex flex-col justify-between gap-5 py-0.5 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {competition.tier === 'OFFICIAL' ? (
                    <StatusChip
                      label="Verified organizer"
                      tone="ok"
                      icon="verified"
                    />
                  ) : (
                    <StatusChip
                      label="Community"
                      tone="neutral"
                      icon="public"
                    />
                  )}
                  <StatusChip label={competition.category} tone="neutral" />
                  <StatusChip label={competition.mode} tone="neutral" />
                </div>

                <span
                  className={`font-mono-tabular text-xs ${
                    regCountdown.isUrgent && !regCountdown.isExpired
                      ? 'font-medium text-[var(--warn-text)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {regCountdown.isExpired
                    ? 'Registration closed'
                    : `Reg ${regCountdown.label}`}
                </span>
              </div>

              <h1
                id="main-title"
                tabIndex={-1}
                className="mt-3 text-2xl font-semibold tracking-tight text-[var(--text)]"
              >
                {competition.title}
              </h1>

              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <span>{competition.organizerName}</span>
                <span>·</span>
                <span>{competition.scopeLabel}</span>
              </div>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {competition.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
              <div className="font-mono-tabular flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span>
                  Team {competition.minTeamSize}–{competition.maxTeamSize}
                </span>
                <span>·</span>
                <span>
                  Reg {formatShortDate(competition.registrationDeadlineISO)}
                </span>
                <span>·</span>
                <span>
                  Due {formatShortDate(competition.submissionDeadlineISO)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={hostPodHref}
                  className="g-btn-primary px-4 py-1.5 text-xs"
                >
                  <MaterialIcon name="add" size={16} />
                  <span>Host a Pod</span>
                </Link>

                <a
                  href={competition.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="g-btn-secondary px-4 py-1.5 text-xs"
                >
                  <MaterialIcon name="open_in_new" size={15} />
                  <span>Official site</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Competition Role-Locked Pods Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
              Pods
            </h2>
            <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {openPodsCount} open · {openSeatsCount}{' '}
              {openSeatsCount === 1 ? 'seat' : 'seats'}
            </span>
          </div>

          {compPods.length > 0 ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]">
              <input
                type="checkbox"
                name="compOpenOnly"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="h-3.5 w-3.5"
              />
              <span>Open only</span>
            </label>
          ) : null}
        </div>

        {visiblePods.length > 0 ? (
          <ul role="list" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visiblePods.map((pod) => (
              <li key={pod.id} className="flex">
                <div className="flex w-full [&>article]:w-full">
                  <PodCard
                    pod={pod}
                    slots={state.slots.filter((s) => s.podId === pod.id)}
                    users={state.users}
                    applications={state.applications}
                    currentUserId={viewerId}
                    nowMs={nowMs}
                    onSelect={(id) => setSelectedPodId(id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="g-card flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-[var(--text-secondary)]">
            <span>{openOnly ? 'No open pods' : 'No pods yet'}</span>
            {openOnly ? (
              <button
                type="button"
                onClick={() => setOpenOnly(false)}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                Show all
              </button>
            ) : (
              <Link
                href={hostPodHref}
                className="g-btn-primary px-4 py-1 text-xs"
              >
                <MaterialIcon name="add" size={15} />
                <span>Host first pod</span>
              </Link>
            )}
          </div>
        )}
      </section>

      <PodDetailModal
        podId={selectedPodId}
        onClose={() => setSelectedPodId(null)}
      />
    </div>
  );
}

