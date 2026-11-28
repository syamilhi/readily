import React from 'react';

type ChipVariant =
  | 'open'
  | 'locked'
  | 'pending'
  | 'backup'
  | 'risk'
  | 'neutral'
  | 'active';

const VARIANT_STYLES: Record<ChipVariant, string> = {
  open: 'bg-[var(--accent-tint)] text-[var(--accent-tint-text)] border-[var(--accent-border)]',
  locked: 'bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-border)]',
  active: 'bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-border)]',
  pending: 'bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]',
  backup: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)]',
  risk: 'bg-[var(--danger-bg)] text-[var(--danger-text)] border-[var(--danger-border)]',
  neutral: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
};

export function StatusChip({
  variant,
  children,
  mono = false,
}: {
  variant: ChipVariant;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4 ${
        VARIANT_STYLES[variant]
      } ${mono ? 'font-mono-tabular' : ''}`}
    >
      {children}
    </span>
  );
}
