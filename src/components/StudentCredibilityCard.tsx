'use client';

import React from 'react';
import { UserProfile } from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';
import { StatusChip } from './StatusChip';

export function StudentCredibilityCard({
  user,
  compact = false,
  showContact = false,
}: {
  user: UserProfile;
  compact?: boolean;
  showContact?: boolean;
}) {
  const linkEntries = Object.entries(user.links).filter(([, url]) =>
    Boolean(url)
  ) as Array<[string, string]>;

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h4 className="text-sm font-medium text-[var(--text)]">
              {user.name}
            </h4>
            {user.isCampusVerified && (
              <span
                title={user.campusEmail}
                className="inline-flex items-center text-[var(--ok-text)]"
              >
                <MaterialIcon name="verified" size={16} />
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {user.university} · {user.major} ·{' '}
            <span className="font-mono-tabular text-[var(--text)]">
              Sem {user.semester}
            </span>
          </p>
        </div>

        <StatusChip
          variant={user.reliability.score >= 90 ? 'locked' : 'risk'}
          mono
        >
          {user.reliability.score}%
        </StatusChip>
      </div>

      {!compact && (
        <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          {user.bio}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
        <span className="font-mono-tabular">
          <strong className="font-medium text-[var(--text)]">
            {user.reliability.podsCompleted}
          </strong>{' '}
          pods
        </span>
        <span className="font-mono-tabular">
          {user.reliability.milestonesOnTime}/{user.reliability.milestonesTotal}{' '}
          on-time
        </span>
        {user.reliability.ghostFlags > 0 && (
          <span className="inline-flex items-center gap-1 font-medium text-[var(--danger-text)]">
            <MaterialIcon name="warning" size={14} />
            {user.reliability.ghostFlags} missed
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {user.skills.slice(0, compact ? 4 : 8).map((skill) => (
          <span
            key={skill}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
          >
            {skill}
          </span>
        ))}
      </div>

      {linkEntries.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {linkEntries.map(([label, url]) => (
            <a
              key={label}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-tint)] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[var(--accent-tint-text)] transition-opacity duration-150 hover:opacity-85"
            >
              <span>{label}</span>
              <MaterialIcon name="open_in_new" size={12} />
            </a>
          ))}
        </div>
      )}

      {showContact && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--ok-border)] bg-[var(--ok-bg)] px-3 py-2 text-xs text-[var(--ok-text)]">
          <MaterialIcon name="lock_open" size={15} />
          <span className="font-mono-tabular">{user.contactHandle}</span>
        </div>
      )}
    </div>
  );
}
