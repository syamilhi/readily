'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { MaterialIcon } from './MaterialIcon';
import { ThemeToggle } from './ThemeToggle';

export function TopNav() {
  const pathname = usePathname();
  const { state, currentUser, setActiveUser, notice, dismissNotice } =
    useReadily();

  const actionBadgeCount = useMemo(() => {
    const hostedPodIds = new Set(
      state.pods
        .filter((p) => p.hostId === currentUser.id && p.status === 'RECRUITING')
        .map((p) => p.id)
    );
    const pendingReviews = state.applications.filter(
      (a) => hostedPodIds.has(a.podId) && a.status === 'PENDING'
    ).length;

    const unconfirmedVerifying = state.slots.filter((s) => {
      if (
        s.status !== 'LOCKED' ||
        s.lockedUserId !== currentUser.id ||
        s.launchConfirmed
      ) {
        return false;
      }
      const pod = state.pods.find((p) => p.id === s.podId);
      return pod?.status === 'VERIFYING';
    }).length;

    return pendingReviews + unconfirmedVerifying;
  }, [state.pods, state.applications, state.slots, currentUser.id]);

  const navItems = [
    { href: '/', label: 'Pods', active: pathname === '/' },
    {
      href: '/my-pods',
      label: 'My pods',
      active: pathname.startsWith('/my-pods'),
      count: actionBadgeCount,
    },
    {
      href: '/profile',
      label: 'Profile',
      active: pathname.startsWith('/profile'),
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]">
      <a href="#main-title" className="skip-link visually-hidden">
        Skip to content
      </a>

      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-base font-medium tracking-tight text-[var(--text)]"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-tint)] text-[var(--accent-tint-text)]">
              <MaterialIcon name="hub" size={16} />
            </span>
            <span>Readily</span>
          </Link>

          <nav aria-label="Primary">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                      item.active
                        ? 'bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.count && item.count > 0 ? (
                      <span className="font-mono-tabular inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[11px] leading-none text-[var(--accent-ink)]">
                        {item.count}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center">
            <label htmlFor="active-persona-select" className="visually-hidden">
              Active account
            </label>
            <select
              id="active-persona-select"
              name="activePersona"
              value={currentUser.id}
              onChange={(e) => setActiveUser(e.target.value)}
              className="g-input h-9 max-w-[11rem] truncate rounded-full px-3 text-xs font-medium text-[var(--text-secondary)] sm:max-w-[14rem]"
            >
              {state.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} · {u.university}
                </option>
              ))}
            </select>
          </div>

          <ThemeToggle />

          <Link href="/create" className="g-btn-primary px-4 py-1.5 text-sm">
            <MaterialIcon name="add" size={18} />
            <span>New pod</span>
          </Link>
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className={`border-t px-4 py-2 text-xs font-medium ${
            notice.tone === 'error'
              ? 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
              : 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
          }`}
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 sm:px-2 lg:px-4">
            <span className="inline-flex items-center gap-1.5">
              <MaterialIcon
                name={notice.tone === 'error' ? 'error' : 'check_circle'}
                size={16}
              />
              <span>{notice.message}</span>
            </span>
            <button
              type="button"
              onClick={dismissNotice}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full hover:opacity-75"
            >
              <MaterialIcon name="close" size={14} />
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
