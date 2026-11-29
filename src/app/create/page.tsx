'use client';

import React, { Suspense, useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { SSR_ANCHOR_DATE } from '@/data/seed';
import {
  COLLABORATION_MODES,
  GOAL_CATEGORIES,
  isValidHttpsUrl,
  MAX_RECRUIT_WINDOW_DAYS,
  MAX_SLOTS,
  MIN_SLOTS,
} from '@/lib/domain';
import type {
  CollaborationMode,
  GoalCategory,
  OpenSlotDraft,
} from '@/types/readily';
import { MaterialIcon } from '@/components/MaterialIcon';
import { StatusChip } from '@/components/StatusChip';
import { ReliabilityBadge } from '@/components/StudentCredibilityCard';

function defaultFutureDateInput(baseMs: number, daysAhead: number): string {
  const d = new Date(baseMs + daysAhead * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function FlyerPrefillSync({
  onPrefill,
}: {
  onPrefill: (event: string | null, cat: GoalCategory | null) => void;
}) {
  const searchParams = useSearchParams();
  const ev = searchParams?.get('event') ?? null;
  const rawCat = searchParams?.get('category');
  useEffect(() => {
    const validCat = GOAL_CATEGORIES.includes(rawCat as GoalCategory)
      ? (rawCat as GoalCategory)
      : null;
    onPrefill(ev, validCat);
  }, [ev, rawCat, onPrefill]);
  return null;
}

export default function CreatePodPage() {
  const router = useRouter();
  const { currentUser, handleCreatePod } = useReadily();
  const baseId = useId();

  const [title, setTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState<GoalCategory>('Hackathon');
  const [eventTag, setEventTag] = useState('');
  const [goalSummary, setGoalSummary] = useState('');
  const [mode, setMode] = useState<CollaborationMode>('Hybrid');
  const [commitment, setCommitment] = useState('12 hrs/wk');
  const [recruitWindowDays, setRecruitWindowDays] = useState(14);
  const [deadlineDate, setDeadlineDate] = useState(() =>
    defaultFutureDateInput(SSR_ANCHOR_DATE.getTime(), 21)
  );
  const [deadlineEdited, setDeadlineEdited] = useState(false);

  useEffect(() => {
    if (!deadlineEdited) {
      setDeadlineDate(defaultFutureDateInput(Date.now(), 21));
    }
  }, [deadlineEdited]);
  const [handoffLink, setHandoffLink] = useState('');

  const [hostRoleTitle, setHostRoleTitle] = useState(currentUser.primaryRole);
  const [hostProofLabel, setHostProofLabel] = useState('Verified Profile');
  const [openSlots, setOpenSlots] = useState<OpenSlotDraft[]>([
    { roleTitle: 'UI/UX Designer', requiredProofLabel: 'Figma Prototype' },
    { roleTitle: 'Business & Pitch Lead', requiredProofLabel: 'Case Deck URL' },
  ]);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const totalSlots = 1 + openSlots.length;

  const addOpenSlot = () => {
    if (totalSlots >= MAX_SLOTS) return;
    setOpenSlots((prev) => [
      ...prev,
      { roleTitle: '', requiredProofLabel: '' },
    ]);
  };

  const removeOpenSlot = (idx: number) => {
    if (totalSlots <= MIN_SLOTS) return;
    setOpenSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateOpenSlot = (
    idx: number,
    field: keyof OpenSlotDraft,
    value: string
  ) => {
    setOpenSlots((prev) =>
      prev.map((slot, i) => (i === idx ? { ...slot, [field]: value } : slot))
    );
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 4) {
      setFormError('Title requires 4–90 characters.');
      document.getElementById(`${baseId}-title`)?.focus();
      return;
    }

    if (goalSummary.trim().length < 12) {
      setFormError('Scope requires 12–260 characters.');
      document.getElementById(`${baseId}-summary`)?.focus();
      return;
    }

    if (!isValidHttpsUrl(handoffLink)) {
      setFormError('Enter an https:// channel URL.');
      document.getElementById(`${baseId}-channel`)?.focus();
      return;
    }

    const deadlineISO = deadlineDate
      ? new Date(`${deadlineDate}T23:59:59`).toISOString()
      : '';

    setSubmitting(true);
    const res = handleCreatePod({
      hostRoleTitle,
      hostProofLabel,
      title,
      goalSummary,
      goalCategory,
      eventTag,
      mode,
      commitment,
      recruitWindowDays,
      deadlineISO,
      handoffLink,
      openSlots,
    });

    if (!res.ok) {
      setSubmitting(false);
      setFormError(res.error);
      return;
    }

    router.push(`/pods/${res.data.podId}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Suspense fallback={null}>
        <FlyerPrefillSync
          onPrefill={(ev, cat) => {
            if (ev) setEventTag((curr) => curr || ev);
            if (cat) setGoalCategory(cat);
          }}
        />
      </Suspense>
      <div className="flex items-baseline justify-between gap-2">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-medium tracking-tight text-[var(--text)]"
        >
          New pod
        </h1>
        <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
          {totalSlots}/{MAX_SLOTS} slots
        </span>
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {/* Trajectory */}
        <section className="g-card space-y-4 p-5">
          <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
            Trajectory
          </h2>

          <div>
            <label
              htmlFor={`${baseId}-title`}
              className="block text-xs font-medium text-[var(--text)]"
            >
              Pod title *
            </label>
            <input
              id={`${baseId}-title`}
              name="title"
              type="text"
              required
              minLength={4}
              maxLength={90}
              placeholder="Offline-First Triage Assistant"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              data-error={`${baseId}-title-err`}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
            <div id={`${baseId}-title-err`} className="field-error-msg">
              <MaterialIcon name="error" size={14} />
              <span>Enter 4–90 characters.</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
                      name="goalCategory"
                      value={cat}
                      checked={goalCategory === cat}
                      onChange={() => setGoalCategory(cat)}
                      className="visually-hidden"
                    />
                    <span>{cat}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor={`${baseId}-event`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Event tag
              </label>
              <input
                id={`${baseId}-event`}
                name="eventTag"
                type="text"
                maxLength={50}
                placeholder="GDG Hackfest 2026"
                value={eventTag}
                onChange={(e) => setEventTag(e.target.value)}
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
                Scope *
              </label>
              <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                {goalSummary.trim().length}/260
              </span>
            </div>
            <textarea
              id={`${baseId}-summary`}
              name="goalSummary"
              rows={3}
              required
              minLength={12}
              maxLength={260}
              placeholder="Target build & competition deliverable..."
              value={goalSummary}
              onChange={(e) => setGoalSummary(e.target.value)}
              data-error={`${baseId}-summary-err`}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
            <div id={`${baseId}-summary-err`} className="field-error-msg">
              <MaterialIcon name="error" size={14} />
              <span>Enter 12–260 characters.</span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
                      name="mode"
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

            <div>
              <label
                htmlFor={`${baseId}-commitment`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Commitment *
              </label>
              <input
                id={`${baseId}-commitment`}
                name="commitment"
                type="text"
                required
                maxLength={32}
                placeholder="12 hrs/wk"
                value={commitment}
                onChange={(e) => setCommitment(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Window & External Channel */}
        <section className="g-card space-y-4 p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
              Window & channel
            </h2>
            <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              Max {MAX_RECRUIT_WINDOW_DAYS}d
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${baseId}-window`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Recruit window (days) *
              </label>
              <input
                id={`${baseId}-window`}
                name="recruitWindowDays"
                type="number"
                required
                min={1}
                max={MAX_RECRUIT_WINDOW_DAYS}
                value={recruitWindowDays}
                onChange={(e) =>
                  setRecruitWindowDays(
                    Math.max(
                      1,
                      Math.min(
                        MAX_RECRUIT_WINDOW_DAYS,
                        Number(e.target.value) || 1
                      )
                    )
                  )
                }
                className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-deadline`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Target deadline *
              </label>
              <input
                id={`${baseId}-deadline`}
                name="deadlineDate"
                type="date"
                required
                value={deadlineDate}
                onChange={(e) => {
                  setDeadlineEdited(true);
                  setDeadlineDate(e.target.value);
                }}
                className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${baseId}-channel`}
                className="text-xs font-medium text-[var(--text)]"
              >
                Team channel URL *
              </label>
              <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                <MaterialIcon name="lock" size={14} />
                <span>Unlocks at launch</span>
              </span>
            </div>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--text-muted)]">
                <MaterialIcon name="link" size={16} />
              </span>
              <input
                id={`${baseId}-channel`}
                name="handoffLink"
                type="url"
                required
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://discord.gg/..."
                value={handoffLink}
                onChange={(e) => setHandoffLink(e.target.value)}
                data-error={`${baseId}-channel-err`}
                className="g-input py-2 pl-9 pr-3 text-sm"
              />
              <div id={`${baseId}-channel-err`} className="field-error-msg">
                <MaterialIcon name="error" size={14} />
                <span>Enter an https:// invite URL.</span>
              </div>
            </div>
          </div>
        </section>

        {/* Role-Locked Slots */}
        <section className="g-card space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
              Slots
            </h2>
            <button
              type="button"
              onClick={addOpenSlot}
              disabled={totalSlots >= MAX_SLOTS}
              className="g-btn-secondary px-3 py-1 text-xs"
            >
              <MaterialIcon name="add" size={15} />
              <span>Add slot</span>
            </button>
          </div>

          {/* Slot 1: Locked Host */}
          <div className="g-card-subtle space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular font-medium text-[var(--text-secondary)]">
                  Slot 1
                </span>
                <StatusChip label="Locked · Host" tone="ok" icon="lock" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-medium text-[var(--text)]">
                  {currentUser.name}
                </span>
                <span className="text-[var(--text-secondary)]">
                  · {currentUser.university}
                </span>
                <ReliabilityBadge user={currentUser} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${baseId}-host-role`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Your role *
                </label>
                <input
                  id={`${baseId}-host-role`}
                  name="hostRoleTitle"
                  type="text"
                  required
                  placeholder="Backend Lead"
                  value={hostRoleTitle}
                  onChange={(e) => setHostRoleTitle(e.target.value)}
                  className="g-input mt-1 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor={`${baseId}-host-proof`}
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Host proof label
                </label>
                <input
                  id={`${baseId}-host-proof`}
                  name="hostProofLabel"
                  type="text"
                  placeholder="GitHub Repo"
                  value={hostProofLabel}
                  onChange={(e) => setHostProofLabel(e.target.value)}
                  className="g-input mt-1 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Open Slots 2..N */}
          <ol role="list" className="space-y-3">
            {openSlots.map((slot, idx) => {
              const slotNum = idx + 2;
              return (
                <li
                  key={slotNum}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-medium text-[var(--text-secondary)]">
                        Slot {slotNum}
                      </span>
                      <StatusChip
                        label="Open"
                        tone="accent"
                        icon="lock_open"
                      />
                    </div>
                    {totalSlots > MIN_SLOTS ? (
                      <button
                        type="button"
                        onClick={() => removeOpenSlot(idx)}
                        aria-label={`Remove Slot ${slotNum}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--danger-text)]"
                      >
                        <MaterialIcon name="delete" size={16} />
                      </button>
                    ) : null}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`${baseId}-slot-role-${slotNum}`}
                        className="block text-xs font-medium text-[var(--text)]"
                      >
                        Role title *
                      </label>
                      <input
                        id={`${baseId}-slot-role-${slotNum}`}
                        name={`slotRole_${slotNum}`}
                        type="text"
                        required
                        placeholder="UI/UX Designer"
                        value={slot.roleTitle}
                        onChange={(e) =>
                          updateOpenSlot(idx, 'roleTitle', e.target.value)
                        }
                        className="g-input mt-1 px-3 py-1.5 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${baseId}-slot-proof-${slotNum}`}
                        className="block text-xs font-medium text-[var(--text)]"
                      >
                        Required proof *
                      </label>
                      <input
                        id={`${baseId}-slot-proof-${slotNum}`}
                        name={`slotProof_${slotNum}`}
                        type="text"
                        required
                        placeholder="Figma Prototype"
                        value={slot.requiredProofLabel}
                        onChange={(e) =>
                          updateOpenSlot(
                            idx,
                            'requiredProofLabel',
                            e.target.value
                          )
                        }
                        className="g-input mt-1 px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {formError ? (
          <div
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-[var(--danger-text)]"
          >
            <MaterialIcon name="error" size={15} />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2">
          <Link href="/" className="g-btn-secondary px-4 py-2 text-sm">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="g-btn-primary px-5 py-2 text-sm"
          >
            <MaterialIcon name="rocket_launch" size={16} />
            <span>Publish pod</span>
          </button>
        </div>
      </form>
    </div>
  );
}
