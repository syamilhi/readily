'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { SSR_ANCHOR_DATE } from '@/data/seed';
import {
  COLLABORATION_MODES,
  GOAL_CATEGORIES,
  isValidHttpsUrl,
  MAX_SLOTS,
  MIN_SLOTS,
} from '@/lib/domain';
import { attachDialogDismissal, closeDialogSmoothly } from '@/lib/topLayer';
import type {
  CollaborationMode,
  CompetitionTier,
  GoalCategory,
} from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';

interface PostCompetitionModalProps {
  open: boolean;
  onClose: () => void;
}

function futureDateInput(baseMs: number, daysAhead: number): string {
  return new Date(baseMs + daysAhead * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function inferTitleFromFile(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 70);
}

export function PostCompetitionModal({
  open,
  onClose,
}: PostCompetitionModalProps) {
  const router = useRouter();
  const { handleCreateCompetition } = useReadily();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const baseId = useId();

  const [tier, setTier] = useState<CompetitionTier>('OFFICIAL');
  const [title, setTitle] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Hackathon');
  const [mode, setMode] = useState<CollaborationMode>('Hybrid');
  const [scopeLabel, setScopeLabel] = useState('National · Undergrad');
  const [minTeamSize, setMinTeamSize] = useState(2);
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [regDate, setRegDate] = useState(() =>
    futureDateInput(SSR_ANCHOR_DATE.getTime(), 12)
  );
  const [subDate, setSubDate] = useState(() =>
    futureDateInput(SSR_ANCHOR_DATE.getTime(), 21)
  );
  const [officialUrl, setOfficialUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [fileName, setFileName] = useState('');
  const [flyerImageUrl, setFlyerImageUrl] = useState<string | undefined>(
    undefined
  );
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      const nowMs = Date.now();
      setTier('OFFICIAL');
      setTitle('');
      setOrganizerName('');
      setCategory('Hackathon');
      setMode('Hybrid');
      setScopeLabel('National · Undergrad');
      setMinTeamSize(2);
      setMaxTeamSize(4);
      setRegDate(futureDateInput(nowMs, 12));
      setSubDate(futureDateInput(nowMs, 21));
      setOfficialUrl('');
      setSummary('');
      setFileName('');
      setFlyerImageUrl(undefined);
      setFormError(null);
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
    if (!title.trim()) {
      setTitle(inferTitleFromFile(file.name));
    }
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setFlyerImageUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setFlyerImageUrl(undefined);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 4) {
      setFormError('Title requires 4–80 characters.');
      return;
    }
    if (organizerName.trim().length < 2) {
      setFormError('Enter organizer name.');
      return;
    }
    if (!isValidHttpsUrl(officialUrl)) {
      setFormError('Enter an https:// official URL.');
      return;
    }
    if (summary.trim().length < 12) {
      setFormError('Summary requires 12–240 characters.');
      return;
    }

    const res = handleCreateCompetition({
      title,
      organizerName,
      tier,
      category,
      summary,
      mode,
      scopeLabel,
      minTeamSize,
      maxTeamSize,
      registrationDeadlineISO: new Date(`${regDate}T23:59:59`).toISOString(),
      submissionDeadlineISO: new Date(`${subDate}T23:59:59`).toISOString(),
      officialUrl,
      flyerImageUrl,
    });

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    void closeDialogSmoothly(dialogRef.current).then(() => {
      router.push(`/competitions/${res.data.competitionId}`);
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="dialog-wide"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {open ? (
        <form
          onSubmit={handleSubmit}
          className="flex max-h-[calc(100svh-2rem)] flex-col"
          noValidate
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4">
            <h1
              id={titleId}
              className="text-lg font-medium tracking-tight text-[var(--text)]"
            >
              Post competition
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

          <div className="space-y-4 overflow-y-auto px-6 py-5">
            {/* Tier Selector */}
            <fieldset>
              <legend className="text-xs font-medium text-[var(--text)]">
                Listing tier *
              </legend>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent-tint)]">
                  <span className="flex items-center gap-2 font-medium text-[var(--text)]">
                    <input
                      type="radio"
                      name="competitionTier"
                      value="OFFICIAL"
                      checked={tier === 'OFFICIAL'}
                      onChange={() => setTier('OFFICIAL')}
                    />
                    <span>Official organizer</span>
                  </span>
                  <MaterialIcon
                    name="verified"
                    size={16}
                    className="text-[var(--ok-text)]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent-tint)]">
                  <span className="flex items-center gap-2 font-medium text-[var(--text)]">
                    <input
                      type="radio"
                      name="competitionTier"
                      value="COMMUNITY"
                      checked={tier === 'COMMUNITY'}
                      onChange={() => setTier('COMMUNITY')}
                    />
                    <span>Community / unlisted</span>
                  </span>
                  <MaterialIcon
                    name="public"
                    size={16}
                    className="text-[var(--text-secondary)]"
                  />
                </label>
              </div>
            </fieldset>

            {/* Poster Flyer Upload */}
            <div>
              <label
                htmlFor={`${baseId}-flyer`}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <MaterialIcon
                    name="image"
                    size={20}
                    className="text-[var(--accent)]"
                  />
                  <span className="truncate font-medium text-[var(--text)]">
                    {fileName || 'Upload competition flyer (optional)'}
                  </span>
                </span>
                <span className="shrink-0 text-[var(--text-muted)]">
                  PNG, JPG
                </span>
                <input
                  id={`${baseId}-flyer`}
                  name="flyerFile"
                  type="file"
                  accept="image/*"
                  onChange={onFileChange}
                  className="visually-hidden"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${baseId}-title`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Competition title *
                </label>
                <input
                  id={`${baseId}-title`}
                  name="title"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="GDG Hackfest 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-org`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Organizer *
                </label>
                <input
                  id={`${baseId}-org`}
                  name="organizerName"
                  type="text"
                  required
                  maxLength={60}
                  placeholder="GDG on Campus"
                  value={organizerName}
                  onChange={(e) => setOrganizerName(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <fieldset>
                <legend className="text-xs font-medium text-[var(--text)]">
                  Category *
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {GOAL_CATEGORIES.map((cat) => (
                    <label
                      key={cat}
                      className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]"
                    >
                      <input
                        type="radio"
                        name="compCategory"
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

              <fieldset>
                <legend className="text-xs font-medium text-[var(--text)]">
                  Mode *
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {COLLABORATION_MODES.map((m) => (
                    <label
                      key={m}
                      className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]"
                    >
                      <input
                        type="radio"
                        name="compMode"
                        value={m}
                        checked={mode === m}
                        onChange={() => setMode(m)}
                        className="visually-hidden"
                      />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor={`${baseId}-scope`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Scope
                </label>
                <input
                  id={`${baseId}-scope`}
                  name="scopeLabel"
                  type="text"
                  maxLength={40}
                  placeholder="National · Undergrad"
                  value={scopeLabel}
                  onChange={(e) => setScopeLabel(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-min`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Min team *
                </label>
                <input
                  id={`${baseId}-min`}
                  name="minTeamSize"
                  type="number"
                  min={MIN_SLOTS}
                  max={maxTeamSize}
                  value={minTeamSize}
                  onChange={(e) =>
                    setMinTeamSize(
                      Math.max(
                        MIN_SLOTS,
                        Math.min(maxTeamSize, Number(e.target.value) || MIN_SLOTS)
                      )
                    )
                  }
                  className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-max`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Max team *
                </label>
                <input
                  id={`${baseId}-max`}
                  name="maxTeamSize"
                  type="number"
                  min={minTeamSize}
                  max={MAX_SLOTS}
                  value={maxTeamSize}
                  onChange={(e) =>
                    setMaxTeamSize(
                      Math.max(
                        minTeamSize,
                        Math.min(MAX_SLOTS, Number(e.target.value) || MAX_SLOTS)
                      )
                    )
                  }
                  className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor={`${baseId}-reg`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Reg closes *
                </label>
                <input
                  id={`${baseId}-reg`}
                  name="regDate"
                  type="date"
                  required
                  value={regDate}
                  onChange={(e) => setRegDate(e.target.value)}
                  className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-sub`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Submission due *
                </label>
                <input
                  id={`${baseId}-sub`}
                  name="subDate"
                  type="date"
                  required
                  value={subDate}
                  onChange={(e) => setSubDate(e.target.value)}
                  className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-url`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Official URL *
                </label>
                <input
                  id={`${baseId}-url`}
                  name="officialUrl"
                  type="url"
                  required
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="https://devpost.com/..."
                  value={officialUrl}
                  onChange={(e) => setOfficialUrl(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor={`${baseId}-summary`}
                  className="text-xs font-medium text-[var(--text)]"
                >
                  Summary *
                </label>
                <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                  {summary.trim().length}/240
                </span>
              </div>
              <textarea
                id={`${baseId}-summary`}
                name="summary"
                rows={2}
                required
                minLength={12}
                maxLength={240}
                placeholder="Theme, tracks & evaluation focus..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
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
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] px-6 py-3.5">
            <button
              type="button"
              onClick={() => void closeDialogSmoothly(dialogRef.current)}
              className="g-btn-secondary px-4 py-1.5 text-sm"
            >
              Cancel
            </button>
            <button type="submit" className="g-btn-primary px-5 py-1.5 text-sm">
              <MaterialIcon name="campaign" size={16} />
              <span>Publish competition</span>
            </button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}

