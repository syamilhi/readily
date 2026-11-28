'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import {
  isValidHttpsUrl,
  MAX_PITCH_LENGTH,
  MIN_PITCH_LENGTH,
} from '@/lib/domain';
import type { RoleSlot, StudentLinks, UserProfile } from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';
import { ReliabilityBadge } from './StudentCredibilityCard';

interface ProofGateModalProps {
  slot: RoleSlot | null;
  applicant: UserProfile;
  onClose: () => void;
  onSubmit: (payload: {
    slotId: string;
    proofUrl: string;
    pitch: string;
  }) => boolean;
}

const QUICK_LINK_KEYS: { key: keyof StudentLinks; label: string }[] = [
  { key: 'github', label: 'GitHub' },
  { key: 'figma', label: 'Figma' },
  { key: 'behance', label: 'Behance' },
  { key: 'portfolio', label: 'Portfolio' },
  { key: 'linkedin', label: 'LinkedIn' },
];

function placeholderForProof(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes('figma') || lower.includes('flow') || lower.includes('ui')) {
    return 'https://figma.com/file/...';
  }
  if (lower.includes('behance')) {
    return 'https://behance.net/gallery/...';
  }
  if (lower.includes('deck') || lower.includes('case') || lower.includes('pitch')) {
    return 'https://docs.google.com/presentation/...';
  }
  return 'https://github.com/...';
}

export function ProofGateModal({
  slot,
  applicant,
  onClose,
  onSubmit,
}: ProofGateModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const pitchInputRef = useRef<HTMLTextAreaElement | null>(null);
  const titleId = useId();
  const urlId = useId();
  const urlErrorId = useId();
  const pitchId = useId();
  const pitchErrorId = useId();

  const [proofUrl, setProofUrl] = useState('');
  const [pitch, setPitch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (slot) {
      setProofUrl('');
      setPitch('');
      setFormError(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [slot]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    // Fallback light-dismiss for engines without <dialog closedby="any">
    let removeFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = e.target === dialog && isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && e.target === dialog && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      removeFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
      removeFallback?.();
    };
  }, [onClose]);

  const savedLinks = QUICK_LINK_KEYS.filter((k) =>
    Boolean(applicant.links[k.key])
  );

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!slot) return;

    if (!isValidHttpsUrl(proofUrl)) {
      setFormError('Enter a valid https:// proof URL.');
      urlInputRef.current?.focus();
      return;
    }

    const trimmedPitch = pitch.trim();
    if (
      trimmedPitch.length < MIN_PITCH_LENGTH ||
      trimmedPitch.length > MAX_PITCH_LENGTH
    ) {
      setFormError(`Note: ${MIN_PITCH_LENGTH}–${MAX_PITCH_LENGTH} characters.`);
      pitchInputRef.current?.focus();
      return;
    }

    const ok = onSubmit({
      slotId: slot.id,
      proofUrl: proofUrl.trim(),
      pitch: trimmedPitch,
    });
    if (ok) {
      dialogRef.current?.close();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {slot ? (
        <form onSubmit={handleFormSubmit} className="p-6" noValidate>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1
                id={titleId}
                className="text-lg font-medium tracking-tight text-[var(--text)]"
              >
                Submit proof
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <span>{slot.roleTitle}</span>
                <span>·</span>
                <span className="font-medium text-[var(--accent-tint-text)]">
                  {slot.requiredProofLabel}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="g-btn-secondary h-8 w-8 p-0"
            >
              <MaterialIcon name="close" size={16} />
            </button>
          </div>

          <div className="g-card-subtle mt-4 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-1.5">
              <MaterialIcon
                name="verified"
                size={15}
                className="text-[var(--ok-text)]"
              />
              <span className="font-medium text-[var(--text)]">
                {applicant.name}
              </span>
              <span className="text-[var(--text-secondary)]">
                · {applicant.university} · Sem {applicant.semester}
              </span>
            </div>
            <ReliabilityBadge user={applicant} />
          </div>

          <div className="mt-4">
            <label
              htmlFor={urlId}
              className="block text-xs font-medium text-[var(--text)]"
            >
              {slot.requiredProofLabel} URL *
            </label>

            {savedLinks.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {savedLinks.map(({ key, label }) => {
                  const val = applicant.links[key];
                  if (!val) return null;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setProofUrl(val);
                        setFormError(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-tint-text)]"
                    >
                      <MaterialIcon name="link" size={13} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--text-muted)]">
                <MaterialIcon name="link" size={16} />
              </span>
              <input
                ref={urlInputRef}
                id={urlId}
                name="proofUrl"
                type="url"
                required
                autoFocus
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={placeholderForProof(slot.requiredProofLabel)}
                value={proofUrl}
                onChange={(e) => {
                  setProofUrl(e.target.value);
                  if (formError) setFormError(null);
                }}
                data-error={urlErrorId}
                className="g-input py-2 pl-9 pr-3 text-sm"
              />
              <div id={urlErrorId} className="field-error-msg">
                <MaterialIcon name="error" size={14} />
                <span>Enter an https:// work URL.</span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={pitchId}
                className="text-xs font-medium text-[var(--text)]"
              >
                Role note *
              </label>
              <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                {pitch.trim().length}/{MAX_PITCH_LENGTH} · min {MIN_PITCH_LENGTH}
              </span>
            </div>

            <textarea
              ref={pitchInputRef}
              id={pitchId}
              name="pitch"
              rows={3}
              required
              minLength={MIN_PITCH_LENGTH}
              maxLength={MAX_PITCH_LENGTH}
              placeholder="Relevant build & availability..."
              value={pitch}
              onChange={(e) => {
                setPitch(e.target.value);
                if (formError) setFormError(null);
              }}
              data-error={pitchErrorId}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
            <div id={pitchErrorId} className="field-error-msg">
              <MaterialIcon name="error" size={14} />
              <span>
                Enter {MIN_PITCH_LENGTH}–{MAX_PITCH_LENGTH} characters.
              </span>
            </div>
          </div>

          {formError ? (
            <div
              role="alert"
              className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[var(--danger-text)]"
            >
              <MaterialIcon name="error" size={15} />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="g-btn-secondary px-4 py-1.5 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="g-btn-primary px-4 py-1.5 text-sm"
            >
              <MaterialIcon name="send" size={16} />
              <span>Submit proof</span>
            </button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
