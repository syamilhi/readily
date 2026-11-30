import React from 'react';
import Link from 'next/link';
import { formatCountdown, formatShortDate } from '@/lib/domain';
import type {
  CollaborationMode,
  Competition,
  Pod,
  RoleSlot,
} from '@/types/readily';
import { CompetitionFlyer } from './CompetitionFlyer';
import { MaterialIcon } from './MaterialIcon';
import { StatusChip } from './StatusChip';

interface CompetitionCardProps {
  competition: Competition;
  pods: Pod[];
  slots: RoleSlot[];
  nowMs?: number;
}

const MODE_ICON: Record<CollaborationMode, string> = {
  Remote: 'public',
  Hybrid: 'hub',
  'On-Campus': 'location_on',
};

export function CompetitionCard({
  competition,
  pods,
  slots,
  nowMs,
}: CompetitionCardProps) {
  const openPods = pods.filter((p) => p.status === 'RECRUITING');
  const openPodIds = new Set(openPods.map((p) => p.id));
  const openSeats = slots.filter(
    (s) => openPodIds.has(s.podId) && s.status === 'OPEN'
  ).length;

  const regCountdown = formatCountdown(
    competition.registrationDeadlineISO,
    nowMs
  );
  const subMs = Date.parse(competition.submissionDeadlineISO);
  const isPast = (nowMs ?? Date.now()) > subMs;

  const regShort = formatShortDate(competition.registrationDeadlineISO);
  const dueShort = formatShortDate(competition.submissionDeadlineISO);

  const scheduleStatus = isPast
    ? { label: 'Completed', tone: 'neutral' as const, icon: 'check_circle' }
    : regCountdown.isExpired
      ? { label: 'Reg closed', tone: 'neutral' as const, icon: 'schedule' }
      : regCountdown.isUrgent
        ? {
            label: `Reg ${regCountdown.label}`,
            tone: 'warn' as const,
            icon: 'schedule',
          }
        : {
            label: `Reg ${regCountdown.label}`,
            tone: 'accent' as const,
            icon: 'schedule',
          };

  return (
    <article className="g-card transition-colors hover:border-[var(--border-strong)]">
      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-stretch lg:gap-6">
        {/* Left Zone: Dedicated Flyer / Poster Stage */}
        <Link
          href={`/competitions/${competition.id}`}
          aria-label={`Open ${competition.title} lobby`}
          className="block w-full shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] lg:w-72"
        >
          <CompetitionFlyer competition={competition} variant="card" />
        </Link>

        {/* Center Zone: Primary Identity, Status Strip, Summary & Live Lobby Metrics */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 py-0.5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-lg font-semibold tracking-tight text-[var(--text)]">
                <Link
                  href={`/competitions/${competition.id}`}
                  className="hover:text-[var(--accent)] hover:underline"
                >
                  {competition.title}
                </Link>
              </h3>

              {competition.tier === 'OFFICIAL' ? (
                <StatusChip label="Official" tone="ok" icon="verified" />
              ) : (
                <StatusChip label="Community" tone="neutral" icon="public" />
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-secondary)]">
              <StatusChip
                label={scheduleStatus.label}
                tone={scheduleStatus.tone}
                icon={scheduleStatus.icon}
              />

              <span className="inline-flex items-center gap-1.5">
                <MaterialIcon
                  name={MODE_ICON[competition.mode]}
                  size={15}
                  className="text-[var(--text-muted)]"
                />
                <span>{competition.mode}</span>
              </span>

              <span className="font-mono-tabular inline-flex items-center gap-1.5">
                <MaterialIcon
                  name="groups"
                  size={15}
                  className="text-[var(--text-muted)]"
                />
                <span>
                  Team {competition.minTeamSize}–{competition.maxTeamSize}
                </span>
              </span>
            </div>

            <p className="mt-3 max-w-2xl line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {competition.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 pt-1">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono-tabular text-sm font-semibold text-[var(--text)]">
                {openPods.length}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">
                {openPods.length === 1 ? 'open pod' : 'open pods'}
              </span>
            </div>

            {openSeats > 0 ? (
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-tabular text-sm font-semibold text-[var(--accent-tint-text)]">
                  {openSeats}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {openSeats === 1 ? 'open seat' : 'open seats'}
                </span>
              </div>
            ) : pods.length > 0 ? (
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-tabular text-sm font-semibold text-[var(--text)]">
                  {pods.length}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {pods.length === 1 ? 'pod total' : 'pods total'}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Rail: Structured Organizer, Schedule, Tags & Aligned CTA */}
        <div className="flex shrink-0 flex-col justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 lg:w-64 lg:border-t-0 lg:border-l lg:pt-0.5 lg:pl-6 xl:w-72">
          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <MaterialIcon
                name="flag"
                size={15}
                className="mt-0.5 shrink-0 text-[var(--text-muted)]"
              />
              <span className="font-medium leading-snug text-[var(--text)]">
                {competition.organizerName}
              </span>
            </div>

            <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <MaterialIcon
                name="calendar_today"
                size={15}
                className="shrink-0 text-[var(--text-muted)]"
              />
              <span className="font-mono-tabular">
                {regShort} – {dueShort}
              </span>
            </div>

            <div className="flex items-start gap-2.5">
              <MaterialIcon
                name="sell"
                size={15}
                className="mt-1 shrink-0 text-[var(--text-muted)]"
              />
              <div className="flex flex-wrap gap-1.5">
                <StatusChip label={competition.category} tone="neutral" />
                <StatusChip label={competition.scopeLabel} tone="neutral" />
              </div>
            </div>
          </div>

          <div className="flex items-center lg:pt-1">
            <Link
              href={`/competitions/${competition.id}`}
              aria-label={`Open lobby — ${competition.title}`}
              className={
                openPods.length > 0 || !isPast
                  ? 'g-btn-primary px-4 py-1.5 text-xs'
                  : 'g-btn-secondary px-4 py-1.5 text-xs'
              }
            >
              <span>{openPods.length > 0 ? 'Open lobby' : 'View lobby'}</span>
              <MaterialIcon name="chevron_right" size={16} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
