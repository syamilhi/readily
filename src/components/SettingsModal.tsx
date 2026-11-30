'use client';

import React, { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { attachDialogDismissal, closeDialogSmoothly } from '@/lib/topLayer';
import { MaterialIcon } from './MaterialIcon';
import { ThemeToggle } from './ThemeToggle';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const router = useRouter();
  const {
    state,
    currentUser,
    isAuthenticated,
    setActiveUser,
    handleSignOut,
    resetData,
  } = useReadily();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const personaSelectId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      void closeDialogSmoothly(dialog);
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return attachDialogDismissal(dialog, onClose);
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {open ? (
        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <h1
              id={titleId}
              className="text-lg font-medium tracking-tight text-[var(--text)]"
            >
              Workspace settings
            </h1>
            <button
              type="button"
              onClick={() => void closeDialogSmoothly(dialogRef.current)}
              aria-label="Close"
              className="g-btn-secondary h-8 w-8 p-0"
            >
              <MaterialIcon name="close" size={16} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-xs">
            <span className="font-medium text-[var(--text)]">Appearance</span>
            <ThemeToggle />
          </div>

          {isAuthenticated ? (
            <div>
              <label
                htmlFor={personaSelectId}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Active member
              </label>
              <select
                id={personaSelectId}
                name="activePersona"
                value={currentUser.id}
                onChange={(e) => setActiveUser(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              >
                {state.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {u.university}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
              <span>Account</span>
              <span className="font-medium text-[var(--text)]">Signed out</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={() => {
                resetData();
                void closeDialogSmoothly(dialogRef.current);
              }}
              className="g-btn-secondary px-3.5 py-1.5 text-xs"
            >
              <MaterialIcon name="restart_alt" size={15} />
              <span>Reset workspace</span>
            </button>

            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleSignOut();
                      void closeDialogSmoothly(dialogRef.current).then(() => {
                        router.push('/login');
                      });
                    }}
                    className="g-btn-danger px-3.5 py-1.5 text-xs"
                  >
                    <MaterialIcon name="logout" size={15} />
                    <span>Sign out</span>
                  </button>
                  <Link
                    href="/profile"
                    onClick={() => void closeDialogSmoothly(dialogRef.current)}
                    className="g-btn-primary px-4 py-1.5 text-xs"
                  >
                    <MaterialIcon name="person" size={15} />
                    <span>Edit profile</span>
                  </Link>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => void closeDialogSmoothly(dialogRef.current)}
                  className="g-btn-primary px-4 py-1.5 text-xs"
                >
                  <MaterialIcon name="login" size={15} />
                  <span>Sign in</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
