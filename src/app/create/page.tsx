'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useReadily } from '@/context/ReadilyContext';
import {
  formatShortDate,
  generateProportionalMilestones,
} from '@/lib/milestones';
import { CollaborationMode, GoalCategory } from '@/types/readily';

const CATEGORIES: GoalCategory[] = [
  'Hackathon',
  'Case Competition',
  'Research',
  'Quick Build',
];

const MODES: CollaborationMode[] = ['Remote', 'Hybrid', 'On-Campus'];

export default function CreatePodPage() {
  const router = useRouter();
  const { currentUser, createPod } = useReadily();

  const defaultDeadline = useMemo(() => {
    const d = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  }, []);

  const [title, setTitle] = useState('');
  const [eventTag, setEventTag] = useState('');
  const [goalCategory, setGoalCategory] = useState<GoalCategory>('Hackathon');
  const [goalSummary, setGoalSummary] = useState('');
  const [mode, setMode] = useState<CollaborationMode>('Remote');
  const [commitment, setCommitment] = useState('10–12 hrs/wk');
  const [deadlineLocal, setDeadlineLocal] = useState(defaultDeadline);
  const [handoffLink, setHandoffLink] = useState('https://discord.gg/');
  const [hostRoleTitle, setHostRoleTitle] = useState(currentUser.primaryRole);
  const [openSlots, setOpenSlots] = useState([
    {
      roleTitle: 'UI/UX Designer',
      requiredProofLabel: 'Figma Prototype or Behance Portfolio',
      preferredDomains: ['figma.com', 'behance.net'],
    },
    {
      roleTitle: 'Business / Pitch Lead',
      requiredProofLabel: 'Pitch Deck PDF or Case Portfolio',
      preferredDomains: ['drive.google.com', 'linkedin.com'],
    },
  ]);

  const [error, setError] = useState<string | null>(null);

  const previewMilestones = useMemo(() => {
    const deadlineISO = deadlineLocal
      ? new Date(deadlineLocal).toISOString()
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    return generateProportionalMilestones(
      'preview',
      new Date().toISOString(),
      deadlineISO
    );
  }, [deadlineLocal]);

  const addSlot = () => {
    if (openSlots.length >= 5) return;
    setOpenSlots((prev) => [
      ...prev,
      {
        roleTitle: '',
        requiredProofLabel: 'GitHub Repo or Portfolio',
        preferredDomains: [],
      },
    ]);
  };

  const removeSlot = (index: number) => {
    if (openSlots.length <= 1) return;
    setOpenSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 5) {
      setError('Title must be at least 5 characters.');
      return;
    }
    if (goalSummary.trim().length < 15) {
      setError('Scope must be at least 15 characters.');
      return;
    }
    if (
      openSlots.some((s) => !s.roleTitle.trim() || !s.requiredProofLabel.trim())
    ) {
      setError('Each slot requires a role and proof type.');
      return;
    }

    const podId = createPod({
      title,
      goalSummary,
      goalCategory,
      eventTag: eventTag || 'Custom Pod',
      mode,
      commitment,
      deadlineISO: new Date(deadlineLocal).toISOString(),
      handoffLink,
      hostRoleTitle,
      hostProofLabel: 'Host',
      openSlots,
    });

    router.push(`/pods/${podId}`);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium tracking-tight text-[var(--text)]">
        Create Pod
      </h1>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="g-card space-y-4 p-6">
            <h2 className="text-sm font-medium text-[var(--text)]">Details</h2>

            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                placeholder="Campus Transit AI Planner"
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--text)]">
                  Category
                </label>
                <select
                  value={goalCategory}
                  onChange={(e) =>
                    setGoalCategory(e.target.value as GoalCategory)
                  }
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text)]">
                  Event tag
                </label>
                <input
                  type="text"
                  value={eventTag}
                  onChange={(e) => setEventTag(e.target.value)}
                  placeholder="GDG Hackfest 2026"
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                Scope *
              </label>
              <textarea
                rows={3}
                value={goalSummary}
                onChange={(e) => {
                  setGoalSummary(e.target.value);
                  setError(null);
                }}
                placeholder="Target problem and expected deliverable"
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text)]">
                  Deadline *
                </label>
                <input
                  type="datetime-local"
                  value={deadlineLocal}
                  onChange={(e) => setDeadlineLocal(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text)]">
                  Mode
                </label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as CollaborationMode)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                >
                  {MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text)]">
                  Commitment
                </label>
                <input
                  type="text"
                  value={commitment}
                  onChange={(e) => setCommitment(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--text)]">
                  Channel URL
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                  <MaterialIcon name="lock" size={12} />
                  <span>Members only</span>
                </span>
              </div>
              <input
                type="text"
                value={handoffLink}
                onChange={(e) => setHandoffLink(e.target.value)}
                placeholder="https://discord.gg/..."
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="g-card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--text)]">
                Slots ({openSlots.length + 1})
              </h2>
              {openSlots.length < 5 && (
                <button
                  type="button"
                  onClick={addSlot}
                  className="g-btn-secondary px-3 py-1 text-xs"
                >
                  <MaterialIcon name="add" size={15} />
                  <span>Add slot</span>
                </button>
              )}
            </div>

            <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ok-text)]">
                  Slot 1 · {currentUser.name}
                </span>
                <span className="font-mono-tabular text-[var(--ok-text)]">
                  Host
                </span>
              </div>
              <input
                type="text"
                value={hostRoleTitle}
                onChange={(e) => setHostRoleTitle(e.target.value)}
                className="g-input mt-2 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="space-y-3">
              {openSlots.map((slot, idx) => (
                <div key={idx} className="g-card-subtle p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--accent-tint-text)]">
                      Slot {idx + 2} · Open
                    </span>
                    {openSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSlot(idx)}
                        className="inline-flex items-center gap-1 text-[var(--danger-text)] hover:underline"
                      >
                        <MaterialIcon name="delete" size={14} />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Role title"
                      value={slot.roleTitle}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOpenSlots((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, roleTitle: val } : s
                          )
                        );
                      }}
                      className="g-input px-3 py-1.5 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Required proof"
                      value={slot.requiredProofLabel}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOpenSlots((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, requiredProofLabel: val } : s
                          )
                        );
                      }}
                      className="g-input px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-2.5 text-xs font-medium text-[var(--danger-text)]">
              {error}
            </div>
          )}

          <div className="flex justify-end">
            <button type="submit" className="g-btn-primary px-6 py-2.5 text-sm">
              Publish pod
            </button>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="g-card p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--text)]">
              <span>Milestones</span>
              <span className="font-mono-tabular text-[var(--text-secondary)]">
                Auto · 3 stages
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {previewMilestones.map((m) => (
                <div key={m.stage} className="g-card-subtle p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-xs font-medium text-[var(--accent)]">
                      M{m.stage}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                      {formatShortDate(m.dueDateISO)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--text)]">
                    {m.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
