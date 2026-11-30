import React from 'react';
import type { StudentLinks, UserProfile } from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';
import { StatusChip } from './StatusChip';
import { UserAvatar } from './UserAvatar';

interface StudentCredibilityCardProps {
  user: UserProfile;
  canViewContact: boolean;
  compact?: boolean;
}

const LINK_LABELS: { key: keyof StudentLinks; label: string }[] = [
  { key: 'github', label: 'GitHub' },
  { key: 'figma', label: 'Figma' },
  { key: 'behance', label: 'Behance' },
  { key: 'portfolio', label: 'Portfolio' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'resume', label: 'CV / Resume' },
];

export function ReliabilityBadge({ user }: { user: UserProfile }) {
  const { podsLaunched, ghostFlags, score } = user.reliability;
  if (podsLaunched === 0) {
    return <StatusChip label="New" tone="neutral" />;
  }
  const tone = ghostFlags > 0 && score < 85 ? 'warn' : 'ok';
  return <StatusChip label={`${score}%`} tone={tone} mono />;
}

export function StudentCredibilityCard({
  user,
  canViewContact,
  compact = false,
}: StudentCredibilityCardProps) {
  const { reliability } = user;
  const activeLinks = LINK_LABELS.filter((item) => Boolean(user.links[item.key]));

  return (
    <div className={compact ? 'g-card-subtle p-3.5' : 'g-card p-5'}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <UserAvatar user={user} size={compact ? 'sm' : 'md'} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-sm font-medium text-[var(--text)]">
                {user.name}
              </span>
              {user.isCampusVerified ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ok-text)]">
                  <MaterialIcon name="verified" size={15} />
                  <span>{user.university}</span>
                </span>
              ) : (
                <span className="text-xs text-[var(--text-secondary)]">
                  {user.university}
                </span>
              )}
              <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                · Sem {user.semester}
              </span>
            </div>

            <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {user.primaryRole} · {user.major}
              {user.weeklyHours ? ` · ${user.weeklyHours}` : ''}
              {!compact && user.preferredMode ? ` · ${user.preferredMode}` : ''}
              {!compact && user.studentId ? ` · ID ${user.studentId}` : ''}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <ReliabilityBadge user={user} />
          {reliability.ghostFlags > 0 ? (
            <StatusChip
              label={`${reliability.ghostFlags} flag${reliability.ghostFlags > 1 ? 's' : ''}`}
              tone="danger"
              mono
            />
          ) : null}
        </div>
      </div>

      {!compact && user.shippedSummary ? (
        <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {user.shippedSummary}
        </p>
      ) : null}

      <div className="font-mono-tabular mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-secondary)]">
        <span>{reliability.podsLaunched} launched</span>
        <span>{reliability.podsCompleted} completed</span>
        <span>{reliability.ghostFlags} ghost flags</span>
      </div>

      {!compact && user.skills.length > 0 ? (
        <ul role="list" className="mt-3 flex flex-wrap gap-1.5">
          {user.skills.map((skill) => (
            <li
              key={skill}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]"
            >
              {skill}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {activeLinks.map(({ key, label }) => {
            const href = user.links[key];
            if (!href) return null;
            return (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} (${user.name})`}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-medium text-[var(--accent)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-tint)]"
              >
                <MaterialIcon name="open_in_new" size={13} />
                <span>{label}</span>
              </a>
            );
          })}
        </div>

        {canViewContact ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ok-text)]">
            <MaterialIcon name="lock_open" size={15} />
            <span>{user.contactHandle}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
            <MaterialIcon name="lock" size={14} />
            <span>Contact · Members only</span>
          </span>
        )}
      </div>
    </div>
  );
}
