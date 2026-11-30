import React from 'react';
import type {
  ApplicationStatus,
  PodStatus,
  SlotStatus,
} from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';

type ChipTone = 'accent' | 'ok' | 'warn' | 'danger' | 'neutral';

interface StatusChipProps {
  label: string;
  tone?: ChipTone;
  icon?: string;
  mono?: boolean;
}

const TONE_STYLES: Record<ChipTone, string> = {
  accent:
    'bg-[var(--accent-tint)] text-[var(--accent-tint-text)] border-[var(--accent-border)]',
  ok: 'bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-border)]',
  warn: 'bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]',
  danger:
    'bg-[var(--danger-bg)] text-[var(--danger-text)] border-[var(--danger-border)]',
  neutral:
    'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)]',
};

export function StatusChip({
  label,
  tone = 'neutral',
  icon,
  mono = false,
}: StatusChipProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${
        mono ? 'font-mono-tabular' : ''
      } ${TONE_STYLES[tone]}`}
    >
      {icon ? <MaterialIcon name={icon} size={14} /> : null}
      <span>{label}</span>
    </span>
  );
}

export function PodStatusChip({ status }: { status: PodStatus }) {
  switch (status) {
    case 'RECRUITING':
      return <StatusChip label="Recruiting" tone="accent" icon="group_add" />;
    case 'VERIFYING':
      return <StatusChip label="Verifying" tone="warn" icon="schedule" />;
    case 'LAUNCHED':
      return <StatusChip label="Launched" tone="ok" icon="rocket_launch" />;
    case 'COMPLETED':
      return <StatusChip label="Completed" tone="ok" icon="task_alt" />;
    case 'EXPIRED':
      return <StatusChip label="Expired" tone="neutral" icon="timer_off" />;
  }
}

export function SlotStatusChip({ status }: { status: SlotStatus }) {
  return status === 'LOCKED' ? (
    <StatusChip label="Locked" tone="ok" icon="lock" />
  ) : (
    <StatusChip label="Open" tone="accent" icon="lock_open" />
  );
}

export function ApplicationStatusChip({
  status,
}: {
  status: ApplicationStatus;
}) {
  switch (status) {
    case 'PENDING':
      return <StatusChip label="Pending" tone="warn" icon="hourglass_top" />;
    case 'ACCEPTED':
      return <StatusChip label="Locked" tone="ok" icon="lock" />;
    case 'BACKUP':
      return <StatusChip label="Backup" tone="accent" icon="bookmark" />;
    case 'DECLINED':
      return <StatusChip label="Declined" tone="neutral" />;
    case 'WITHDRAWN':
      return <StatusChip label="Withdrawn" tone="neutral" />;
  }
}
