'use client';

import React from 'react';
import Link from 'next/link';
import { useReadily } from '@/context/ReadilyContext';
import { formatCountdown } from '@/lib/milestones';
import { Pod } from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';
import { StatusChip } from './StatusChip';

export function PodCard({ pod }: { pod: Pod }) {
  const { state, getUserById } = useReadily();
  const host = getUserById(pod.hostId);
  const podSlots = state.slots.filter((s) => s.podId === pod.id);
  const lockedCount = podSlots.filter((s) => s.status === 'LOCKED').length;
  const openCount = podSlots.length - lockedCount;
  const pendingApps = state.applications.filter(
    (a) => a.podId === pod.id && a.status === 'PENDING'
  ).length;

  return (
    <Link
      href={`/pods/${pod.id}`}
      className="g-card group flex flex-col justify-between p-5 transition-colors duration-150 hover:border-[var(--accent)]"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusChip variant="neutral">{pod.goalCategory}</StatusChip>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {pod.eventTag}
            </span>
          </div>

          <StatusChip
            variant={pod.status === 'ACTIVE' ? 'active' : 'open'}
            mono
          >
            <MaterialIcon name="schedule" size={13} />
            {formatCountdown(pod.deadlineISO)}
          </StatusChip>
        </div>

        <h3 className="mt-3 text-base font-medium leading-snug text-[var(--text)] transition-colors duration-150 group-hover:text-[var(--accent)]">
          {pod.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {pod.goalSummary}
        </p>

        {host && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--text)]">
              <MaterialIcon
                name="verified"
                size={14}
                className="text-[var(--ok-text)]"
              />
              {host.name}
            </span>
            <span>·</span>
            <span>
              {host.university} (Sem {host.semester})
            </span>
            <span>·</span>
            <span className="font-mono-tabular font-medium text-[var(--ok-text)]">
              {host.reliability.score}%
            </span>
          </div>
        )}

        <div className="mt-4 space-y-1.5">
          {podSlots.map((slot) => {
            const member = slot.lockedUserId
              ? getUserById(slot.lockedUserId)
              : undefined;
            const isLocked = slot.status === 'LOCKED';

            return (
              <div
                key={slot.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  isLocked
                    ? 'border-[var(--border-subtle)] bg-[var(--surface-subtle)]'
                    : 'border-[var(--accent-border)] bg-[var(--accent-tint)]/45'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <MaterialIcon
                    name={isLocked ? 'lock' : 'lock_open'}
                    size={15}
                    className={
                      isLocked
                        ? 'text-[var(--ok-text)]'
                        : 'text-[var(--accent-tint-text)]'
                    }
                  />
                  <span className="truncate font-medium text-[var(--text)]">
                    {slot.roleTitle}
                  </span>
                </div>

                {isLocked && member ? (
                  <span className="shrink-0 text-[var(--text-secondary)]">
                    {member.name}
                  </span>
                ) : (
                  <span className="shrink-0 font-medium text-[var(--accent-tint-text)]">
                    {slot.requiredProofLabel}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
        <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
          <span className="font-mono-tabular font-medium text-[var(--text)]">
            {lockedCount}/{podSlots.length}
          </span>
          <span>·</span>
          <span>
            {pod.mode} · {pod.commitment}
          </span>
          {pendingApps > 0 && (
            <>
              <span>·</span>
              <span className="font-mono-tabular font-medium text-[var(--warn-text)]">
                {pendingApps} pending
              </span>
            </>
          )}
        </div>

        <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
          <span>{openCount > 0 ? 'Claim slot' : 'Open'}</span>
          <MaterialIcon name="arrow_forward" size={15} />
        </span>
      </div>
    </Link>
  );
}
