'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { AppSidebar } from './AppSidebar';
import { FormValidationBridge } from './FormValidationBridge';
import { MaterialIcon } from './MaterialIcon';
import { ThemeToggle } from './ThemeToggle';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { notice, dismissNotice } = useReadily();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  if (isAuthPage) {
    return (
      <div className="flex min-h-screen flex-col">
        <a href="#main-title" className="skip-link visually-hidden">
          Skip to content
        </a>

        <header className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight text-[var(--text)]"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]">
                <MaterialIcon name="hub" size={18} />
              </span>
              <span>Readily</span>
            </Link>

            <nav aria-label="Primary" className="flex items-center gap-2">
              <Link
                href="/"
                className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
              >
                Pods
              </Link>
              {pathname === '/login' ? (
                <Link
                  href="/register"
                  className="g-btn-primary px-4 py-1.5 text-xs"
                >
                  <span>Apply for access</span>
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="g-btn-secondary px-4 py-1.5 text-xs"
                >
                  <span>Sign in</span>
                </Link>
              )}
              <ThemeToggle />
            </nav>
          </div>
        </header>

        <FormValidationBridge />

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>

        {notice ? (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium ${
              notice.tone === 'error'
                ? 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
                : 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
            }`}
          >
            <MaterialIcon
              name={notice.tone === 'error' ? 'error' : 'check_circle'}
              size={16}
            />
            <span>{notice.message}</span>
            <button
              type="button"
              onClick={dismissNotice}
              aria-label="Dismiss notification"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:opacity-75"
            >
              <MaterialIcon name="close" size={13} />
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:flex">
      <AppSidebar />
      <FormValidationBridge />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
