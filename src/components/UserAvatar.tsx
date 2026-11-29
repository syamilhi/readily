import React from 'react';
import type { UserProfile } from '@/types/readily';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

interface UserAvatarProps {
  user?: UserProfile;
  size?: AvatarSize;
  ring?: 'host' | 'none';
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-14 w-14 text-sm',
};

interface PortraitSpec {
  bg: string;
  skin: string;
  hair: string;
  shirt: string;
  longHair?: boolean;
  glasses?: boolean;
}

function getPortraitSpec(userId: string): PortraitSpec {
  switch (userId) {
    case 'u-nadia':
      return {
        bg: 'var(--av-bg-1)',
        skin: 'var(--av-skin-light)',
        hair: 'var(--av-hair-dark)',
        shirt: 'var(--av-shirt-navy)',
        longHair: true,
      };
    case 'u-rafa':
      return {
        bg: 'var(--av-bg-2)',
        skin: 'var(--av-skin-tan)',
        hair: 'var(--av-hair-dark)',
        shirt: 'var(--av-shirt-slate)',
        glasses: true,
      };
    case 'u-alicia':
      return {
        bg: 'var(--av-bg-3)',
        skin: 'var(--av-skin-light)',
        hair: 'var(--av-hair-espresso)',
        shirt: 'var(--av-shirt-teal)',
        longHair: true,
      };
    case 'u-kevin':
      return {
        bg: 'var(--av-bg-4)',
        skin: 'var(--av-skin-warm)',
        hair: 'var(--av-hair-dark)',
        shirt: 'var(--av-shirt-blue)',
      };
    case 'u-maya':
      return {
        bg: 'var(--av-bg-5)',
        skin: 'var(--av-skin-warm)',
        hair: 'var(--av-hair-espresso)',
        shirt: 'var(--av-shirt-navy)',
        longHair: true,
      };
    default:
      return {
        bg: 'var(--av-bg-6)',
        skin: 'var(--av-skin-light)',
        hair: 'var(--av-hair-dark)',
        shirt: 'var(--av-shirt-slate)',
      };
  }
}

export function UserAvatar({
  user,
  size = 'md',
  ring = 'none',
  className = '',
}: UserAvatarProps) {
  const sizeCls = SIZE_CLASSES[size];
  const ringCls =
    ring === 'host'
      ? 'ring-2 ring-[var(--ok-text)] ring-offset-2 ring-offset-[var(--surface)]'
      : 'border border-[var(--border)]';

  if (!user) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--surface-subtle)] font-medium text-[var(--text-secondary)] ${sizeCls} ${ringCls} ${className}`.trim()}
      >
        ?
      </span>
    );
  }

  const spec = getPortraitSpec(user.id);

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: spec.bg }}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${sizeCls} ${ringCls} ${className}`.trim()}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full">
        {spec.longHair ? (
          <path
            d="M16 30c0-11 7-19 16-19s16 8 16 19v16H16V30z"
            fill={spec.hair}
          />
        ) : null}
        <path
          d="M12 64c2-11 10-17 20-17s18 6 20 17H12z"
          fill={spec.shirt}
        />
        <rect x="27" y="38" width="10" height="10" rx="4" fill={spec.skin} />
        <ellipse cx="32" cy="29" rx="11" ry="12.5" fill={spec.skin} />
        {spec.longHair ? (
          <path
            d="M20 26c1-8 6-13 12-13s11 5 12 13c-3-3-7-5-12-5s-9 2-12 5z"
            fill={spec.hair}
          />
        ) : (
          <path
            d="M20.5 27c0-8 5-14 11.5-14s11.5 6 11.5 14c-2.5-3-6.5-4.5-11.5-4.5S23 24 20.5 27z"
            fill={spec.hair}
          />
        )}
        <circle cx="28" cy="29" r="1.4" fill="var(--av-hair-dark)" />
        <circle cx="36" cy="29" r="1.4" fill="var(--av-hair-dark)" />
        {spec.glasses ? (
          <g
            fill="none"
            stroke="var(--av-hair-dark)"
            strokeWidth="1.3"
          >
            <rect x="24" y="26.5" width="7" height="5" rx="1.5" />
            <rect x="33" y="26.5" width="7" height="5" rx="1.5" />
            <line x1="31" y1="29" x2="33" y2="29" />
          </g>
        ) : null}
        <path
          d="M29 34.5c1.8 1.5 4.2 1.5 6 0"
          fill="none"
          stroke="var(--av-hair-espresso)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
