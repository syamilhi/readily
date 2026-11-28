'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { RELEASE_REASONS } from '@/lib/domain';
import type {
  ReleaseReason,
  RoleSlot,
  SlotApplication,
  UserProfile,
} from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';
import { StatusChip } from './StatusChip';

interface ReleaseSlotModalProps {
  slot: RoleSlot | null;
  lockedMember: UserProfile | undefined;
  backupCandidates: { application: SlotApplication; user: UserProfile }[];
  onClose: () => void;
  onConfirm: (payload: {
    slotId: string;
    reason: ReleaseReason;
    promoteApplicationId: string | null;
  }) => boolean;
}

export function ReleaseSlotModal({
  slot,
  lockedMember,
  backupCandidates,
  onClose,
  onConfirm,
}: ReleaseSlotModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [reason, setReason] = useState<ReleaseReason>('Unresponsive');
  const [promoteApplicationId, setPromoteApplicationId] = useState<string>('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (slot) {
      setReason('Unresponsive');
      setPromoteApplicationId(backupCandidates[0]?.application.id ?? '');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [slot, backupCandidates]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!slot) return;
    const ok = onConfirm({
      slotId: slot.id,
      reason,
      promoteApplicationId: promoteApplicationId || null,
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
        <form onSubmit={handleSubmit} className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1
                id={titleId}
                className="text-lg font-medium tracking-tight text-[var(--text)]"
              >
                Release slot
              </h1>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                {slot.roleTitle} · {lockedMember?.name ?? 'Member'}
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

          <fieldset className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <legend className="text-xs font-medium text-[var(--text)]">
                Reason *
              </legend>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Recorded on timeline
              </span>
            </div>

            <div className="mt-2 space-y-1.5">
              {RELEASE_REASONS.map((item) => {
                const isMutual = item === 'Mutual withdrawal';
                return (
                  <label
                    key={item}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent-tint)]"
                  >
                    <span className="flex items-center gap-2 font-medium text-[var(--text)]">
                      <input
                        type="radio"
                        name="releaseReason"
                        value={item}
                        checked={reason === item}
                        onChange={() => setReason(item)}
                      />
                      <span>{item}</span>
                    </span>
                    <StatusChip
                      label={isMutual ? 'No penalty' : '+1 ghost flag'}
                      tone={isMutual ? 'neutral' : 'danger'}
                      mono={!isMutual}
                    />
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="mt-4">
            <legend className="text-xs font-medium text-[var(--text)]">
              Replacement
            </legend>

            <div className="mt-2 space-y-1.5">
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent-tint)]">
                <span className="flex items-center gap-2 font-medium text-[var(--text)]">
                  <input
                    type="radio"
                    name="promoteBackup"
                    value=""
                    checked={promoteApplicationId === ''}
                    onChange={() => setPromoteApplicationId('')}
                  />
                  <span>Reopen slot</span>
                </span>
                <StatusChip label="Open" tone="accent" />
              </label>

              {backupCandidates.map(({ application, user }) => (
                <label
                  key={application.id}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent-tint)]"
                >
                  <span className="flex min-w-0 items-center gap-2 font-medium text-[var(--text)]">
                    <input
                      type="radio"
                      name="promoteBackup"
                      value={application.id}
                      checked={promoteApplicationId === application.id}
                      onChange={() => setPromoteApplicationId(application.id)}
                    />
                    <span className="truncate">
                      Promote · {user.name} ({user.university})
                    </span>
                  </span>
                  <StatusChip
                    label={
                      user.reliability.podsLaunched === 0
                        ? 'New'
                        : `${user.reliability.score}%`
                    }
                    tone="ok"
                    mono={user.reliability.podsLaunched > 0}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              className="g-btn-secondary px-4 py-1.5 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="g-btn-danger-solid px-4 py-1.5 text-sm"
            >
              <span>
                {promoteApplicationId ? 'Release & promote' : 'Release slot'}
              </span>
            </button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
