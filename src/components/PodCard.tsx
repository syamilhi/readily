import React from 'react';
import Link from 'next/link';
import { formatCountdown, formatShortDate } from '@/lib/domain';
import type {
  Pod,
  RoleSlot,
  SlotApplication,
  UserProfile,
} from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';
import { PodStatusChip, StatusChip } from './StatusChip';
import { ReliabilityBadge } from './StudentCredibilityCard';
import { UserAvatar } from './UserAvatar';

interface PodCardProps {
  pod: Pod;
  slots: RoleSlot[];
  users: UserProfile[];
  applications: SlotApplication[];
  currentUserId: string;
  nowMs?: number;
  onSelect?: (podId: string) => void;
}

function shortRoleCaption(roleTitle: string): string {
  const lower = roleTitle.toLowerCase();
  if (lower.includes('ui/ux')) return 'UI/UX';
  if (lower.includes('designer') || lower.includes('design')) return 'Designer';
  if (lower.includes('backend') || lower.includes('ingestion')) return 'Backend';
  if (lower.includes('benchmark') || lower.includes('visualization'))
    return 'Viz Dev';
  if (lower.includes('frontend')) return 'Frontend';
  if (lower.includes('pitch') || lower.includes('ops')) return 'Pitch Lead';
  if (lower.includes('strategy') || lower.includes('financial'))
    return 'Strategy';
  if (lower.includes('ml') || lower.includes('quant')) return 'ML Lead';
  if (lower.includes('systems') || lower.includes('telemetry'))
    return 'Systems';
  if (lower.includes('api')) return 'API Dev';
  const words = roleTitle.split(/\s+/);
  return words.slice(0, 2).join(' ');
}

function shortUniversity(university: string): string {
  const lower = university.toLowerCase();
  if (lower === 'universitas indonesia') return 'UI';
  if (lower === 'binus university') return 'BINUS';
  if (lower === 'stanford university') return 'Stanford';
  return university;
}

export function PodCard({
  pod,
  slots,
  users,
  applications,
  currentUserId,
  nowMs,
  onSelect,
}: PodCardProps) {
  const host = users.find((u) => u.id === pod.hostId);
  const lockedCount = slots.filter((s) => s.status === 'LOCKED').length;
  const isHost = pod.hostId === currentUserId;

  const pendingForHost = isHost
    ? applications.filter((a) => a.podId === pod.id && a.status === 'PENDING')
        .length
    : 0;

  const needsReadyConfirm =
    pod.status === 'VERIFYING' &&
    slots.some(
      (s) =>
        s.status === 'LOCKED' &&
        s.lockedUserId === currentUserId &&
        !s.launchConfirmed
    );

  const countdownTarget =
    pod.status === 'RECRUITING'
      ? pod.recruitExpiresISO
      : pod.status === 'VERIFYING' && pod.verifyingExpiresISO
        ? pod.verifyingExpiresISO
        : pod.deadlineISO;

  const countdown = formatCountdown(countdownTarget, nowMs);

  const isPrimaryAction =
    pod.status === 'RECRUITING' ||
    needsReadyConfirm ||
    pendingForHost > 0 ||
    pod.status === 'VERIFYING';

  const ctaLabel = needsReadyConfirm
    ? 'Confirm ready'
    : pendingForHost > 0
      ? `Review (${pendingForHost})`
      : pod.status === 'LAUNCHED' || pod.status === 'COMPLETED'
        ? 'Open pod'
        : 'View details';

  return (
    <article className="g-card flex flex-col justify-between p-5 sm:p-6 transition-colors hover:border-[var(--border-strong)]">
      <div>
        {/* Card Header: Status + Category + Countdown */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <PodStatusChip status={pod.status} />
            <StatusChip label={pod.goalCategory} tone="neutral" />
          </div>

          <span
            className={`font-mono-tabular shrink-0 text-xs ${
              countdown.isUrgent &&
              (pod.status === 'RECRUITING' || pod.status === 'VERIFYING')
                ? 'font-medium text-[var(--warn-text)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {pod.status === 'COMPLETED'
              ? formatShortDate(pod.deadlineISO)
              : countdown.label}
          </span>
        </div>

        {pod.eventTag && pod.eventTag !== pod.goalCategory ? (
          pod.competitionId ? (
            <Link
              href={`/competitions/${pod.competitionId}`}
              className="mt-2.5 inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline"
            >
              <MaterialIcon
                name="emoji_events"
                size={14}
                className="text-[var(--text-muted)]"
              />
              <span className="truncate">{pod.eventTag}</span>
            </Link>
          ) : (
            <div className="mt-2.5 inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <MaterialIcon
                name="emoji_events"
                size={14}
                className="text-[var(--text-muted)]"
              />
              <span className="truncate">{pod.eventTag}</span>
            </div>
          )
        ) : null}

        {/* Pod Title */}
        <h3 className="mt-1.5 text-base font-medium tracking-tight text-[var(--text)]">
          {onSelect ? (
            <button
              type="button"
              onClick={() => onSelect(pod.id)}
              className="text-left hover:underline"
            >
              {pod.title}
            </button>
          ) : (
            <Link href={`/pods/${pod.id}`} className="hover:underline">
              {pod.title}
            </Link>
          )}
        </h3>

        {/* 2-Line Description */}
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          {pod.goalSummary}
        </p>

        {/* Single Compact Metadata Line */}
        {host ? (
          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <div className="flex min-w-0 items-center gap-1.5">
              <MaterialIcon
                name="location_on"
                size={14}
                className="text-[var(--text-muted)]"
              />
              <span className="truncate font-medium text-[var(--text)]">
                {host.name}
              </span>
              <span className="shrink-0">· {shortUniversity(host.university)}</span>
              <ReliabilityBadge user={host} />
            </div>

            <span className="font-mono-tabular shrink-0 text-[11px] text-[var(--text-muted)]">
              {pod.commitment}
            </span>
          </div>
        ) : null}

        {/* Avatar-Based Horizontal Role Slots */}
        <ul
          role="list"
          className="mt-4 flex items-end gap-4 overflow-x-auto pt-1 pb-1"
        >
          {slots.map((slot) => {
            const member = slot.lockedUserId
              ? users.find((u) => u.id === slot.lockedUserId)
              : undefined;

            if (slot.isHostSlot) {
              return (
                <li
                  key={slot.id}
                  className="flex w-20 shrink-0 flex-col items-center text-center"
                >
                  <UserAvatar user={member} size="lg" ring="host" />
                  <span
                    title={`Host · ${slot.roleTitle}`}
                    className="mt-1.5 w-full truncate text-[11px] font-medium text-[var(--text)]"
                  >
                    {shortRoleCaption(slot.roleTitle)}
                  </span>
                </li>
              );
            }

            if (slot.status === 'LOCKED' && member) {
              return (
                <li
                  key={slot.id}
                  className="flex w-16 shrink-0 flex-col items-center text-center"
                >
                  <UserAvatar user={member} size="md" />
                  <span className="mt-1.5 w-full truncate text-[11px] text-[var(--text-secondary)]">
                    {shortRoleCaption(slot.roleTitle)}
                  </span>
                </li>
              );
            }

            return (
              <li
                key={slot.id}
                className="flex w-16 shrink-0 flex-col items-center text-center"
              >
                {onSelect ? (
                  <button
                    type="button"
                    onClick={() => onSelect(pod.id)}
                    aria-label={`Open slot — ${slot.roleTitle} (${pod.title})`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-tint)] hover:text-[var(--accent-tint-text)]"
                  >
                    <MaterialIcon name="add" size={18} />
                  </button>
                ) : (
                  <Link
                    href={`/pods/${pod.id}`}
                    aria-label={`Open slot — ${slot.roleTitle} (${pod.title})`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-tint)] hover:text-[var(--accent-tint-text)]"
                  >
                    <MaterialIcon name="add" size={18} />
                  </Link>
                )}
                <span className="mt-1.5 w-full truncate text-[11px] text-[var(--text-muted)]">
                  {shortRoleCaption(slot.roleTitle)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Card Footer */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
        <span className="font-mono-tabular truncate text-xs text-[var(--text-secondary)]">
          {lockedCount}/{slots.length} Locked · Due{' '}
          {formatShortDate(pod.deadlineISO)}
        </span>

        {onSelect ? (
          <button
            type="button"
            onClick={() => onSelect(pod.id)}
            aria-label={`${ctaLabel} — ${pod.title}`}
            className={
              isPrimaryAction
                ? 'g-btn-primary shrink-0 px-3.5 py-1 text-xs'
                : 'g-btn-secondary shrink-0 px-3.5 py-1 text-xs'
            }
          >
            <span>{ctaLabel}</span>
            <MaterialIcon name="chevron_right" size={16} />
          </button>
        ) : (
          <Link
            href={`/pods/${pod.id}`}
            aria-label={`${ctaLabel} — ${pod.title}`}
            className={
              isPrimaryAction
                ? 'g-btn-primary shrink-0 px-3.5 py-1 text-xs'
                : 'g-btn-secondary shrink-0 px-3.5 py-1 text-xs'
            }
          >
            <span>{ctaLabel}</span>
            <MaterialIcon name="chevron_right" size={16} />
          </Link>
        )}
      </div>
    </article>
  );
}
