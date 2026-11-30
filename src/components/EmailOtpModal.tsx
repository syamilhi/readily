'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { attachDialogDismissal, closeDialogSmoothly } from '@/lib/topLayer';
import { MaterialIcon } from './MaterialIcon';

interface EmailOtpModalProps {
  open: boolean;
  email: string;
  onVerified: () => void;
  onClose: () => void;
}

export function EmailOtpModal({
  open,
  email,
  onVerified,
  onClose,
}: EmailOtpModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();
  const inputId = useId();

  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setDigits('');
      setError(null);
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (dialog.open) {
      void closeDialogSmoothly(dialog);
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return attachDialogDismissal(dialog, onClose);
  }, [onClose]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(digits)) {
      setError('Enter any 6 digits.');
      inputRef.current?.focus();
      return;
    }
    void closeDialogSmoothly(dialogRef.current).then(() => {
      onVerified();
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {open ? (
        <form onSubmit={onSubmit} className="space-y-4 p-6" noValidate>
          <div className="flex items-start justify-between gap-3">
            <h1
              id={titleId}
              className="text-lg font-medium tracking-tight text-[var(--text)]"
            >
              Verify campus email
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

          <div className="g-card-subtle flex items-center gap-2 px-3.5 py-2.5 text-xs text-[var(--text)]">
            <MaterialIcon
              name="mark_email_read"
              size={16}
              className="text-[var(--accent)]"
            />
            <span className="truncate font-medium">{email}</span>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={inputId}
                className="text-xs font-medium text-[var(--text)]"
              >
                6-digit OTP *
              </label>
              <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                {digits.length}/6
              </span>
            </div>

            <input
              ref={inputRef}
              id={inputId}
              name="otpDigits"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={digits}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/\D/g, '').slice(0, 6);
                setDigits(cleaned);
                if (error) setError(null);
              }}
              className="g-input font-mono-tabular mt-1.5 px-3 py-2.5 text-center text-base tracking-[0.35em]"
            />

            {error ? (
              <div
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[var(--danger-text)]"
              >
                <MaterialIcon name="error" size={14} />
                <span>{error}</span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3.5">
            <button
              type="button"
              onClick={() => void closeDialogSmoothly(dialogRef.current)}
              className="g-btn-secondary px-4 py-1.5 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={digits.length !== 6}
              className="g-btn-primary px-5 py-1.5 text-xs"
            >
              <MaterialIcon name="lock" size={14} />
              <span>Verify</span>
            </button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}

