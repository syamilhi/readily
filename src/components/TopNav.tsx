'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { MaterialIcon } from './MaterialIcon';
import { ThemeToggle } from './ThemeToggle';

export function TopNav() {
  const pathname = usePathname();
  const { state, currentUser, switchUser, resetDemo } = useReadily();

  const navItems = [
    { href: '/', label: 'Pods', icon: 'explore' },
    { href: '/my-pods', label: 'My Pods', icon: 'view_agenda' },
    { href: '/profile', label: 'Profile', icon: 'account_circle' },
  ];

  const pendingReviewsCount = state.applications.filter((app) => {
    const pod = state.pods.find((p) => p.id === app.podId);
    return pod?.hostId === currentUser.id && app.status === 'PENDING';
  }).length;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full py-1 pr-2 text-[var(--text)] transition-opacity duration-150 hover:opacity-85"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
              <MaterialIcon name="verified_user" size={18} />
            </span>
            <span className="text-[17px] font-medium tracking-tight">
              Readily
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                  }`}
                >
                  <MaterialIcon name={item.icon} size={18} />
                  <span>{item.label}</span>
                  {item.href === '/my-pods' && pendingReviewsCount > 0 && (
                    <span className="font-mono-tabular ml-0.5 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[var(--accent-ink)]">
                      {pendingReviewsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 sm:flex">
            <MaterialIcon
              name="person"
              size={16}
              className="text-[var(--text-secondary)]"
            />
            <select
              aria-label="Active user"
              value={currentUser.id}
              onChange={(e) => switchUser(e.target.value)}
              className="bg-transparent text-xs font-medium text-[var(--text)] focus:outline-none"
            >
              {state.users.map((u) => (
                <option
                  key={u.id}
                  value={u.id}
                  className="bg-[var(--surface)] text-[var(--text)]"
                >
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={resetDemo}
            aria-label="Reset state"
            title="Reset"
            className="g-btn-secondary h-9 w-9 p-0 text-[var(--text-secondary)]"
          >
            <MaterialIcon name="restart_alt" size={18} />
          </button>

          <ThemeToggle />

          <Link href="/create" className="g-btn-primary h-9 px-4 text-sm">
            <MaterialIcon name="add" size={18} />
            <span>Create</span>
          </Link>
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 md:hidden">
        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        <select
          aria-label="Active user mobile"
          value={currentUser.id}
          onChange={(e) => switchUser(e.target.value)}
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text)]"
        >
          {state.users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}
