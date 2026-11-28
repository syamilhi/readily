'use client';

import React from 'react';
import Link from 'next/link';
import { MaterialIcon } from '@/components/MaterialIcon';
import { PodCard } from '@/components/PodCard';
import { StatusChip } from '@/components/StatusChip';
import { useReadily } from '@/context/ReadilyContext';
import { extractDomainLabel, formatShortDate } from '@/lib/milestones';

export default function MyPodsPage() {
  const { state, currentUser } = useReadily();

  const hostedPods = state.pods.filter((p) => p.hostId === currentUser.id);
  const memberPodIds = new Set(
    state.slots
      .filter((s) => s.lockedUserId === currentUser.id)
      .map((s) => s.podId)
  );
  const joinedPods = state.pods.filter(
    (p) => memberPodIds.has(p.id) && p.hostId !== currentUser.id
  );
  const myApplications = state.applications.filter(
    (a) => a.applicantId === currentUser.id
  );

  const incomingReviews = state.applications.filter((app) => {
    const pod = state.pods.find((p) => p.id === app.podId);
    return pod?.hostId === currentUser.id && app.status === 'PENDING';
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-medium tracking-tight text-[var(--text)]">
          My Pods
        </h1>

        {incomingReviews.length > 0 && (
          <Link
            href={`/pods/${incomingReviews[0].podId}`}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-1.5 text-xs font-medium text-[var(--warn-text)] transition-opacity duration-150 hover:opacity-85"
          >
            <span className="font-mono-tabular">
              {incomingReviews.length} pending review
            </span>
            <MaterialIcon name="arrow_forward" size={14} />
          </Link>
        )}
      </div>

      {/* Hosted */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium text-[var(--text)]">Hosted</h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {hostedPods.length}
          </span>
        </div>

        {hostedPods.length === 0 ? (
          <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
            <span>No hosted pods</span>
            <Link
              href="/create"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Create
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {hostedPods.map((pod) => (
              <PodCard key={pod.id} pod={pod} />
            ))}
          </div>
        )}
      </section>

      {/* Joined */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium text-[var(--text)]">Joined</h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {joinedPods.length}
          </span>
        </div>

        {joinedPods.length === 0 ? (
          <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
            <span>No joined pods</span>
            <Link
              href="/"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Explore
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {joinedPods.map((pod) => (
              <PodCard key={pod.id} pod={pod} />
            ))}
          </div>
        )}
      </section>

      {/* Applications */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium text-[var(--text)]">
            Submissions
          </h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {myApplications.length}
          </span>
        </div>

        {myApplications.length === 0 ? (
          <div className="g-card px-5 py-4 text-xs text-[var(--text-secondary)]">
            No submissions
          </div>
        ) : (
          <div className="space-y-2.5">
            {myApplications.map((app) => {
              const pod = state.pods.find((p) => p.id === app.podId);
              const slot = state.slots.find((s) => s.id === app.slotId);
              return (
                <Link
                  key={app.id}
                  href={`/pods/${app.podId}`}
                  className="g-card flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors duration-150 hover:border-[var(--accent)]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[var(--text)]">
                        {pod?.title ?? 'Pod'}
                      </span>
                      <StatusChip
                        variant={
                          app.status === 'ACCEPTED'
                            ? 'locked'
                            : app.status === 'BACKUP'
                            ? 'backup'
                            : app.status === 'DECLINED'
                            ? 'risk'
                            : 'pending'
                        }
                      >
                        {app.status}
                      </StatusChip>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {slot?.roleTitle} · {extractDomainLabel(app.proofUrl)} ·{' '}
                      <span className="font-mono-tabular">
                        {formatShortDate(app.submittedAtISO)}
                      </span>
                    </p>
                  </div>
                  <MaterialIcon
                    name="arrow_forward"
                    size={16}
                    className="text-[var(--accent)]"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
