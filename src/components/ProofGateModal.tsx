'use client';

import React, { useState } from 'react';
import { useReadily } from '@/context/ReadilyContext';
import { validateProofUrl } from '@/lib/milestones';
import { Pod, RoleSlot } from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';
import { StudentCredibilityCard } from './StudentCredibilityCard';

export function ProofGateModal({
  pod,
  slot,
  onClose,
  onSuccess,
}: {
  pod: Pod;
  slot: RoleSlot;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { currentUser, submitApplication } = useReadily();

  const suggestedUrl =
    currentUser.links.figma ||
    currentUser.links.github ||
    currentUser.links.behance ||
    currentUser.links.portfolio ||
    currentUser.links.linkedin ||
    '';

  const [proofUrl, setProofUrl] = useState(suggestedUrl);
  const [pitch, setPitch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const urlCheck = validateProofUrl(proofUrl);
    if (!urlCheck.valid) {
      setError(urlCheck.error ?? 'Valid URL required.');
      return;
    }
    if (pitch.trim().length < 20) {
      setError('Note must be at least 20 characters.');
      return;
    }

    const res = submitApplication({
      podId: pod.id,
      slotId: slot.id,
      proofUrl: urlCheck.normalized,
      pitch,
    });

    if (!res.ok) {
      setError(res.error ?? 'Unable to submit proof.');
      return;
    }

    onSuccess();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proof-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
    >
      <div className="g-card max-h-[90vh] w-full max-w-lg overflow-y-auto">
        <div className="flex items-start justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div>
            <h2
              id="proof-modal-title"
              className="text-base font-medium text-[var(--text)]"
            >
              {slot.roleTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {pod.title} · {slot.requiredProofLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)]"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          <div>
            <label
              htmlFor="proof-url-input"
              className="block text-xs font-medium text-[var(--text)]"
            >
              {slot.requiredProofLabel} URL *
            </label>
            <div className="relative mt-1.5">
              <MaterialIcon
                name="link"
                size={18}
                className="pointer-events-none absolute left-3 top-2.5 text-[var(--text-muted)]"
              />
              <input
                id="proof-url-input"
                type="text"
                value={proofUrl}
                onChange={(e) => {
                  setProofUrl(e.target.value);
                  setError(null);
                }}
                placeholder="https://figma.com/file/..."
                className="g-input py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {Object.entries(currentUser.links).map(([k, v]) =>
                v ? (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setProofUrl(v)}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {k}
                  </button>
                ) : null
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="proof-pitch-input"
                className="block text-xs font-medium text-[var(--text)]"
              >
                Role note *
              </label>
              <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                {pitch.length}/240
              </span>
            </div>
            <textarea
              id="proof-pitch-input"
              rows={3}
              maxLength={240}
              value={pitch}
              onChange={(e) => {
                setPitch(e.target.value);
                setError(null);
              }}
              placeholder="Relevant experience and M1 deliverable"
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
              Attached profile
            </p>
            <StudentCredibilityCard user={currentUser} compact />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger-text)]">
              <MaterialIcon name="error" size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="g-btn-secondary px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button type="submit" className="g-btn-primary px-5 py-2 text-sm">
              Submit proof
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
