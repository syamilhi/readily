'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GOAL_CATEGORIES } from '@/lib/domain';
import { attachDialogDismissal, closeDialogSmoothly } from '@/lib/topLayer';
import type { GoalCategory } from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';

interface UploadFlyerModalProps {
  open: boolean;
  onClose: () => void;
}

function inferTitleFromFile(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

export function UploadFlyerModal({ open, onClose }: UploadFlyerModalProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const fileId = useId();
  const eventId = useId();

  const [fileName, setFileName] = useState('');
  const [eventTag, setEventTag] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Hackathon');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setFileName('');
      setEventTag('');
      setCategory('Hackathon');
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

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (!eventTag.trim()) {
      setEventTag(inferTitleFromFile(file.name));
    }
  };

  const handleContinue = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (eventTag.trim()) params.set('event', eventTag.trim());
    params.set('category', category);
    void closeDialogSmoothly(dialogRef.current).then(() => {
      router.push(`/create?${params.toString()}`);
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {open ? (
        <form onSubmit={handleContinue} className="p-6">
          <div className="flex items-start justify-between gap-3">
            <h1
              id={titleId}
              className="text-lg font-medium tracking-tight text-[var(--text)]"
            >
              Upload flyer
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

          <div className="mt-4">
            <label
              htmlFor={fileId}
              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-6 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)]"
            >
              <MaterialIcon
                name="upload_file"
                size={24}
                className="text-[var(--accent)]"
              />
              <span className="font-medium text-[var(--text)]">
                {fileName || 'Choose poster image or PDF'}
              </span>
              <span className="text-[var(--text-muted)]">PNG, JPG, PDF</span>
              <input
                id={fileId}
                name="flyerFile"
                type="file"
                accept="image/*,.pdf"
                onChange={onFileChange}
                className="visually-hidden"
              />
            </label>
          </div>

          <div className="mt-4">
            <label
              htmlFor={eventId}
              className="block text-xs font-medium text-[var(--text)]"
            >
              Event name *
            </label>
            <input
              id={eventId}
              name="eventTag"
              type="text"
              required
              placeholder="GDG Hackfest 2026"
              value={eventTag}
              onChange={(e) => setEventTag(e.target.value)}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
          </div>

          <fieldset className="mt-4">
            <legend className="text-xs font-medium text-[var(--text)]">
              Category
            </legend>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {GOAL_CATEGORIES.map((cat) => (
                <label
                  key={cat}
                  className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]"
                >
                  <input
                    type="radio"
                    name="flyerCategory"
                    value={cat}
                    checked={category === cat}
                    onChange={() => setCategory(cat)}
                    className="visually-hidden"
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => void closeDialogSmoothly(dialogRef.current)}
              className="g-btn-secondary px-4 py-1.5 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="g-btn-primary px-4 py-1.5 text-sm"
            >
              <MaterialIcon name="arrow_forward" size={16} />
              <span>Draft pod</span>
            </button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
