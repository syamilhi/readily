import React from 'react';
import type { Competition, GoalCategory } from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';

interface CompetitionFlyerProps {
  competition: Competition;
  variant?: 'card' | 'hero';
}

const VARIANT_BG: Record<Competition['flyerVariant'], string> = {
  1: 'var(--av-bg-1)',
  2: 'var(--av-bg-2)',
  3: 'var(--av-bg-3)',
  4: 'var(--av-bg-4)',
  5: 'var(--av-bg-5)',
};

const CATEGORY_ICON: Record<GoalCategory, string> = {
  Hackathon: 'terminal',
  'Case Competition': 'analytics',
  Datathon: 'hub',
  'Design & Pitch': 'draw',
  Other: 'emoji_events',
};

function competitionMonogram(title: string): string {
  const tokens = title
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0 && !/^\d+$/.test(w));

  if (tokens.length === 0) return 'CP';
  if (tokens[0].length <= 4 && tokens[0] === tokens[0].toUpperCase()) {
    return tokens[0].slice(0, 4);
  }
  return tokens
    .slice(0, 3)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function competitionYear(deadlineISO: string): string {
  const d = new Date(deadlineISO);
  return Number.isNaN(d.getTime()) ? '2026' : String(d.getFullYear());
}

export function CompetitionFlyer({
  competition,
  variant = 'card',
}: CompetitionFlyerProps) {
  const aspectCls =
    variant === 'hero'
      ? 'aspect-[16/10] min-h-[220px] lg:h-full lg:aspect-auto'
      : 'aspect-[16/10]';

  if (competition.flyerImageUrl) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-[var(--surface-subtle)] ${aspectCls}`}
      >
        <img
          src={competition.flyerImageUrl}
          alt={`${competition.title} flyer`}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const bgToken = VARIANT_BG[competition.flyerVariant];
  const monogram = competitionMonogram(competition.title);
  const year = competitionYear(competition.submissionDeadlineISO);
  const catIcon = CATEGORY_ICON[competition.category];

  return (
    <div
      style={{ backgroundColor: bgToken }}
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden p-6 ${aspectCls}`}
    >
      {/* Calm architectural poster grid & concentric rings — zero gradients, tokenized only */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 200"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
      >
        <circle
          cx="160"
          cy="100"
          r="92"
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <circle
          cx="160"
          cy="100"
          r="62"
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <line
          x1="24"
          y1="100"
          x2="68"
          y2="100"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <line
          x1="252"
          y1="100"
          x2="296"
          y2="100"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
      </svg>

      {/* Center Emblem Tile */}
      <div className="relative flex flex-col items-center gap-2.5">
        <div
          className={`flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] ${
            variant === 'hero' ? 'h-16 w-16' : 'h-14 w-14'
          }`}
        >
          <MaterialIcon name={catIcon} size={variant === 'hero' ? 28 : 24} />
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-0.5">
          <span className="font-mono-tabular text-xs font-semibold tracking-wider text-[var(--text)]">
            {monogram}
          </span>
          <span className="text-[var(--border-strong)]">·</span>
          <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
            {year}
          </span>
        </div>
      </div>
    </div>
  );
}
