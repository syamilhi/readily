'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { MaterialIcon } from '@/components/MaterialIcon';
import { StatusChip } from '@/components/StatusChip';
import { UserAvatar } from '@/components/UserAvatar';

export default function LoginPage() {
  const router = useRouter();
  const { state, handleLogin, setActiveUser } = useReadily();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (!email.trim()) {
      setFormError('Enter your campus email.');
      document.getElementById('login-email')?.focus();
      return;
    }

    if (!password) {
      setFormError('Enter your password.');
      document.getElementById('login-password')?.focus();
      return;
    }

    setSubmitting(true);
    const res = handleLogin({ email, password });
    if (!res.ok) {
      setSubmitting(false);
      setFormError(res.error);
      return;
    }

    router.push('/');
  };

  const quickSignIn = (userId: string) => {
    setActiveUser(userId);
    router.push('/');
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-4">
      <div className="g-card p-6 sm:p-7">
        <div className="flex items-center justify-between gap-2">
          <h1
            id="main-title"
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight text-[var(--text)]"
          >
            Sign in
          </h1>
          <StatusChip
            label="Vetted members"
            tone="accent"
            icon="verified_user"
          />
        </div>

        <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-[var(--text)]"
            >
              Campus email *
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--text-muted)]">
                <MaterialIcon name="mail" size={16} />
              </span>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                placeholder="name@university.ac.id"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (formError) setFormError(null);
                }}
                data-error="login-email-err"
                className="g-input py-2.5 pl-9 pr-3 text-sm"
              />
              <div id="login-email-err" className="field-error-msg">
                <MaterialIcon name="error" size={14} />
                <span>Enter a valid email address.</span>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="text-xs font-medium text-[var(--text)]"
              >
                Password *
              </label>
              <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                Demo: Readily2026
              </span>
            </div>

            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--text-muted)]">
                <MaterialIcon name="lock" size={16} />
              </span>
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                enterKeyHint="done"
                placeholder="8+ characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (formError) setFormError(null);
                }}
                data-error="login-password-err"
                className="g-input py-2.5 pl-9 pr-10 text-sm"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-2 my-auto inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
              >
                <MaterialIcon
                  name={showPassword ? 'visibility_off' : 'visibility'}
                  size={16}
                />
              </button>
              <div id="login-password-err" className="field-error-msg">
                <MaterialIcon name="error" size={14} />
                <span>Enter your password.</span>
              </div>
            </div>
          </div>

          {formError ? (
            <div
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--danger-text)]"
            >
              <MaterialIcon name="error" size={15} />
              <span>{formError}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="g-btn-primary w-full py-2.5 text-sm"
          >
            <MaterialIcon name="login" size={17} />
            <span>Sign in</span>
          </button>
        </form>

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Verified profiles
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              1-click preview
            </span>
          </div>

          <ul role="list" className="mt-2.5 grid grid-cols-2 gap-2">
            {state.users.slice(0, 4).map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => quickSignIn(u.id)}
                  className="flex w-full items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-2 text-left text-xs transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-tint)]"
                >
                  <UserAvatar user={u} size="xs" />
                  <span className="min-w-0 truncate">
                    <span className="block truncate font-medium text-[var(--text)]">
                      {u.name.split(' ')[0]}
                    </span>
                    <span className="block truncate text-[10px] text-[var(--text-secondary)]">
                      {u.university}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="g-card flex items-center justify-between px-5 py-3.5 text-xs text-[var(--text-secondary)]">
        <span>No verified account yet?</span>
        <Link
          href="/register"
          className="font-medium text-[var(--accent)] hover:underline"
        >
          Apply for access
        </Link>
      </div>
    </div>
  );
}
