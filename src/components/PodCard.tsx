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

interface PodCardProps {
  pod: Pod;
  slots: RoleSlot[];
  users: UserProfile[];
  applications: SlotApplication[];
  currentUserId: string;
  nowMs?: number;
}

export function PodCard({
  pod,
  slots,
  users,
  applications,
  currentUserId,
  nowMs,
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

  const ctaLabel = needsReadyConfirm
    ? 'Confirm ready'
    : pendingForHost > 0
      ? `Review (${pendingForHost})`
      : 'Open pod';

  return (
    <article className="g-card flex flex-col justify-between p-5 transition-colors hover:border-[var(--border-strong)]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <PodStatusChip status={pod.status} />
            <StatusChip label={pod.goalCategory} tone="neutral" />
            {pod.eventTag && pod.eventTag !== pod.goalCategory ? (
              <span className="truncate text-xs text-[var(--text-secondary)]">
                {pod.eventTag}
              </span>
            ) : null}
          </div>

          <span
            className={`font-mono-tabular text-xs ${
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

        <h3 className="mt-3 text-base font-medium tracking-tight text-[var(--text)]">
          <Link href={`/pods/${pod.id}`} className="hover:underline">
            {pod.title}
          </Link>
        </h3>

        <p className="mt-1 line-clamp-2 text-sm text-[var(--text-secondary)]">
          {pod.goalSummary}
        </p>

        {host ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <div className="flex min-w-0 items-center gap-1.5">
              <MaterialIcon name="verified_user" size={15} />
              <span className="truncate font-medium text-[var(--text)]">
                {host.name}
              </span>
              <span>· {host.university}</span>
              <ReliabilityBadge user={host} />
            </div>

            <span className="font-mono-tabular text-[var(--text-muted)]">
              {pod.mode} · {pod.commitment}
            </span>
          </div>
        ) : null}

        <ul role="list" className="mt-4 space-y-1.5">
          {slots.map((slot, idx) => {
            const member = slot.lockedUserId
              ? users.find((u) => u.id === slot.lockedUserId)
              : undefined;
            const isOpen = slot.status === 'OPEN';
            return (
              <li
                key={slot.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  isOpen
                    ? 'border-[var(--accent-border)] bg-[var(--accent-tint)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <MaterialIcon
                    name={isOpen ? 'lock_open' : 'lock'}
                    size={15}
                    className={
                      isOpen
                        ? 'text-[var(--accent-tint-text)]'
                        : 'text-[var(--ok-text)]'
                    }
                  />
                  <span className="font-mono-tabular text-[var(--text-muted)]">
                    {idx + 1}
                  </span>
                  <span className="truncate font-medium text-[var(--text)]">
                    {slot.roleTitle}
                  </span>
                </div>

                <span
                  className={`shrink-0 truncate ${
                    isOpen
                      ? 'font-medium text-[var(--accent-tint-text)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {isOpen
                    ? slot.requiredProofLabel
                    : slot.isHostSlot
                      ? `${member?.name.split(' ')[0] ?? 'Host'} · Host`
                      : member?.name.split(' ')[0] ?? 'Locked'}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
        <div className="font-mono-tabular flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span>
            {lockedCount}/{slots.length} locked
          </span>
          <span>Due {formatShortDate(pod.deadlineISO)}</span>
        </div>

        <Link
          href={`/pods/${pod.id}`}
          aria-label={`${ctaLabel} — ${pod.title}`}
          className={
            needsReadyConfirm || pendingForHost > 0
              ? 'g-btn-primary px-3.5 py-1 text-xs'
              : 'g-btn-secondary px-3.5 py-1 text-xs'
          }
        >
          <span>{ctaLabel}</span>
          <MaterialIcon name="arrow_forward" size={15} />
        </Link>
      </div>
    </article>
  );
}
