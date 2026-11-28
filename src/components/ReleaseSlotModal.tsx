'use client';

import React, { useState } from 'react';
import { useReadily } from '@/context/ReadilyContext';
import { Pod, RoleSlot } from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';

const RELEASE_REASONS = [
  'Missed Milestone 1 deadline',
  'Unresponsive >48h',
  'Mutual withdrawal',
];

export function ReleaseSlotModal({
  pod,
  slot,
  onClose,
}: {
  pod: Pod;
  slot: RoleSlot;
  onClose: () => void;
}) {
  const { state, getUserById, releaseSlotAndPromote } = useReadily();
  const currentMember = slot.lockedUserId
    ? getUserById(slot.lockedUserId)
    : undefined;

  const backupCandidates = state.applications.filter(
    (a) =>
      a.slotId === slot.id &&
      (a.status === 'BACKUP' || a.status === 'PENDING') &&
      a.applicantId !== slot.lockedUserId
  );

  const [reason, setReason] = useState(RELEASE_REASONS[0]);
  const [selectedBackupAppId, setSelectedBackupAppId] = useState<string>(
    backupCandidates[0]?.id ?? ''
  );

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    releaseSlotAndPromote({
      podId: pod.id,
      slotId: slot.id,
      reason,
      promoteApplicationId: selectedBackupAppId || undefined,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
    >
      <div className="g-card w-full max-w-lg">
        <div className="flex items-start justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div>
            <h2
              id="release-modal-title"
              className="text-base font-medium text-[var(--text)]"
            >
              Release {slot.roleTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {currentMember?.name ?? 'Member'}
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

        <form onSubmit={handleConfirm} className="space-y-4 px-6 py-5">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="release-reason-select"
                className="text-xs font-medium text-[var(--text)]"
              >
                Reason *
              </label>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Recorded on timeline
              </span>
            </div>
            <select
              id="release-reason-select"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            >
              {RELEASE_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="g-card-subtle p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--text)]">
              <span>Backup queue</span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">
                {backupCandidates.length}
              </span>
            </div>

            {backupCandidates.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--text-secondary)]">
                None queued · slot reopens
              </p>
            ) : (
              <div className="mt-2.5 space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="radio"
                    name="backupCandidate"
                    value=""
                    checked={selectedBackupAppId === ''}
                    onChange={() => setSelectedBackupAppId('')}
                  />
                  <span>Reopen slot</span>
                </label>
                {backupCandidates.map((app) => {
                  const candidate = getUserById(app.applicantId);
                  if (!candidate) return null;
                  return (
                    <label
                      key={app.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors duration-150 ${
                        selectedBackupAppId === app.id
                          ? 'border-[var(--accent)] bg-[var(--accent-tint)]/50'
                          : 'border-[var(--border)] bg-[var(--surface)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="backupCandidate"
                        value={app.id}
                        checked={selectedBackupAppId === app.id}
                        onChange={() => setSelectedBackupAppId(app.id)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[var(--text)]">
                            {candidate.name}
                          </span>
                          <span className="font-mono-tabular font-medium text-[var(--ok-text)]">
                            {candidate.reliability.score}%
                          </span>
                        </div>
                        <p className="mt-0.5 text-[var(--text-secondary)]">
                          {candidate.university} · Sem {candidate.semester}
                        </p>
                        <p className="mt-1 text-[var(--text)]">{app.pitch}</p>
                        <a
                          href={app.proofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                        >
                          <span>Proof</span>
                          <MaterialIcon name="open_in_new" size={12} />
                        </a>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="g-btn-secondary px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="g-btn-danger-solid px-4 py-2 text-sm"
            >
              {selectedBackupAppId ? 'Release & promote' : 'Release slot'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
