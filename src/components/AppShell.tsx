'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AppSidebar } from './AppSidebar';
import { FormValidationBridge } from './FormValidationBridge';
import { MaterialIcon } from './MaterialIcon';
import { ThemeToggle } from './ThemeToggle';
import { TopLayerToast } from './TopLayerToast';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFocusedPage =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/post-competition';

  if (isFocusedPage) {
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
                Competitions
              </Link>
              {pathname === '/post-competition' ? (
                <Link
                  href="/?view=open"
                  className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                >
                  Open Pods
                </Link>
              ) : pathname === '/login' ? (
                <Link
                  href="/register"
                  className="g-btn-primary px-4 py-1.5 text-xs"
                >
                  <span>Registration</span>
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

        <TopLayerToast />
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
