'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useReadily } from '@/context/ReadilyContext';
import { formatShortDate } from '@/lib/domain';
import { MaterialIcon } from '@/components/MaterialIcon';
import { PodCard } from '@/components/PodCard';
import { PodDetailModal } from '@/components/PodDetailModal';
import { ApplicationStatusChip } from '@/components/StatusChip';

export default function MyPodsPage() {
  const { state, viewerId, isAuthenticated, nowMs, handleWithdrawApplication } =
    useReadily();
  const [selectedPodId, setSelectedPodId] = useState<string | null>(null);

  const hostedPods = useMemo(
    () => (isAuthenticated ? state.pods.filter((p) => p.hostId === viewerId) : []),
    [isAuthenticated, state.pods, viewerId]
  );

  const joinedPods = useMemo(() => {
    if (!isAuthenticated) return [];
    const joinedPodIds = new Set(
      state.slots
        .filter(
          (s) =>
            s.status === 'LOCKED' &&
            s.lockedUserId === viewerId &&
            !s.isHostSlot
        )
        .map((s) => s.podId)
    );
    return state.pods.filter((p) => joinedPodIds.has(p.id));
  }, [isAuthenticated, state.pods, state.slots, viewerId]);

  const mySubmissions = useMemo(
    () =>
      isAuthenticated
        ? state.applications.filter((a) => a.applicantId === viewerId)
        : [],
    [isAuthenticated, state.applications, viewerId]
  );

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-[var(--text)]"
        >
          My Pods
        </h1>
        <div className="g-card flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-[var(--text-secondary)]">
          <span>Sign in to view your pods</span>
          <div className="flex items-center gap-2">
            <Link href="/login" className="g-btn-secondary px-3.5 py-1 text-xs">
              Sign in
            </Link>
            <Link href="/register" className="g-btn-primary px-3.5 py-1 text-xs">
              Apply
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-[var(--text)]"
        >
          My Pods
        </h1>
        <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
          {hostedPods.length} hosted · {joinedPods.length} joined ·{' '}
          {mySubmissions.length}{' '}
          {mySubmissions.length === 1 ? 'submission' : 'submissions'}
        </span>
      </div>

      {/* Hosted Section */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
            Hosted
          </h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {hostedPods.length}
          </span>
        </div>

        {hostedPods.length > 0 ? (
          <ul role="list" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {hostedPods.map((pod) => (
              <li key={pod.id} className="flex">
                <div className="flex w-full [&>article]:w-full">
                  <PodCard
                    pod={pod}
                    slots={state.slots.filter((s) => s.podId === pod.id)}
                    users={state.users}
                    applications={state.applications}
                    currentUserId={viewerId}
                    nowMs={nowMs}
                    onSelect={(id) => setSelectedPodId(id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
            <span>No hosted pods</span>
            <Link
              href="/create"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              New Pod
            </Link>
          </div>
        )}
      </section>

      {/* Joined Section */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
            Joined
          </h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {joinedPods.length}
          </span>
        </div>

        {joinedPods.length > 0 ? (
          <ul role="list" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {joinedPods.map((pod) => (
              <li key={pod.id} className="flex">
                <div className="flex w-full [&>article]:w-full">
                  <PodCard
                    pod={pod}
                    slots={state.slots.filter((s) => s.podId === pod.id)}
                    users={state.users}
                    applications={state.applications}
                    currentUserId={viewerId}
                    nowMs={nowMs}
                    onSelect={(id) => setSelectedPodId(id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
            <span>No joined pods</span>
            <Link
              href="/"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Explore
            </Link>
          </div>
        )}
      </section>

      {/* Submissions Section */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
            Submissions
          </h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {mySubmissions.length}
          </span>
        </div>

        {mySubmissions.length > 0 ? (
          <ul role="list" className="space-y-2.5">
            {mySubmissions.map((app) => {
              const pod = state.pods.find((p) => p.id === app.podId);
              const slot = state.slots.find((s) => s.id === app.slotId);
              const canWithdraw =
                app.status === 'PENDING' || app.status === 'BACKUP';

              return (
                <li
                  key={app.id}
                  className="g-card flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {pod ? (
                        <button
                          type="button"
                          onClick={() => setSelectedPodId(pod.id)}
                          className="text-left text-sm font-medium text-[var(--text)] hover:underline"
                        >
                          {pod.title}
                        </button>
                      ) : (
                        <span className="text-sm font-medium text-[var(--text)]">
                          Pod
                        </span>
                      )}
                      <span className="text-[var(--text-secondary)]">
                        · {slot?.roleTitle ?? 'Slot'}
                      </span>
                      <ApplicationStatusChip status={app.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)]">
                      <a
                        href={app.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                      >
                        <MaterialIcon name="open_in_new" size={13} />
                        <span>{app.proofUrl}</span>
                      </a>
                      <span className="font-mono-tabular text-[var(--text-muted)]">
                        {formatShortDate(app.submittedAtISO)}
                      </span>
                    </div>
                  </div>

                  {canWithdraw ? (
                    <button
                      type="button"
                      onClick={() => handleWithdrawApplication(app.id)}
                      aria-label={`Withdraw — ${pod?.title ?? 'submission'}`}
                      className="g-btn-secondary px-3.5 py-1 text-xs"
                    >
                      Withdraw
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
            <span>No submissions</span>
            <Link
              href="/"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Explore
            </Link>
          </div>
        )}
      </section>

      <PodDetailModal
        podId={selectedPodId}
        onClose={() => setSelectedPodId(null)}
      />
    </div>
  );
}
