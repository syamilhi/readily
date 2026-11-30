'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import {
  canViewGatedChannel,
  canViewMemberContact,
  formatCountdown,
  formatShortDate,
} from '@/lib/domain';
import type { ReleaseReason, RoleSlot } from '@/types/readily';
import { MaterialIcon } from '@/components/MaterialIcon';
import { ProofGateModal } from '@/components/ProofGateModal';
import { ReleaseSlotModal } from '@/components/ReleaseSlotModal';
import {
  ApplicationStatusChip,
  PodStatusChip,
  SlotStatusChip,
  StatusChip,
} from '@/components/StatusChip';
import { StudentCredibilityCard } from '@/components/StudentCredibilityCard';

export default function PodWorkspacePage() {
  const params = useParams<{ id: string }>();
  const podId = params?.id ?? '';

  const {
    state,
    currentUser,
    viewerId,
    isAuthenticated,
    nowMs,
    handleSubmitProof,
    handleWithdrawApplication,
    handleReviewApplication,
    handleConfirmReady,
    handleReleaseSlot,
    handleConfirmCompletion,
  } = useReadily();

  const [proofTargetSlot, setProofTargetSlot] = useState<RoleSlot | null>(null);
  const [releaseTargetSlot, setReleaseTargetSlot] = useState<RoleSlot | null>(
    null
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const pod = useMemo(
    () => state.pods.find((p) => p.id === podId),
    [state.pods, podId]
  );

  const podSlots = useMemo(
    () => state.slots.filter((s) => s.podId === podId),
    [state.slots, podId]
  );

  const podApplications = useMemo(
    () => state.applications.filter((a) => a.podId === podId),
    [state.applications, podId]
  );

  const podAudits = useMemo(
    () => state.releaseAudits.filter((a) => a.podId === podId),
    [state.releaseAudits, podId]
  );

  const releaseBackupCandidates = useMemo(() => {
    if (!releaseTargetSlot) return [];
    return podApplications
      .filter(
        (a) =>
          a.slotId === releaseTargetSlot.id &&
          (a.status === 'BACKUP' || a.status === 'PENDING')
      )
      .map((application) => {
        const user = state.users.find((u) => u.id === application.applicantId);
        return user ? { application, user } : null;
      })
      .filter(
        (
          item
        ): item is {
          application: (typeof podApplications)[number];
          user: (typeof state.users)[number];
        } => Boolean(item)
      );
  }, [releaseTargetSlot, podApplications, state.users]);

  if (!pod) {
    return (
      <div className="space-y-4">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-medium tracking-tight text-[var(--text)]"
        >
          Pod unavailable
        </h1>
        <div className="g-card flex items-center justify-between px-5 py-4 text-xs text-[var(--text-secondary)]">
          <span>Pod not found</span>
          <Link
            href="/"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Back to pods
          </Link>
        </div>
      </div>
    );
  }

  const isHost = isAuthenticated && pod.hostId === viewerId;
  const lockedCount = podSlots.filter((s) => s.status === 'LOCKED').length;
  const readyCount = podSlots.filter(
    (s) => s.status === 'LOCKED' && s.launchConfirmed
  ).length;
  const completedCount = podSlots.filter(
    (s) => s.status === 'LOCKED' && s.completionConfirmed
  ).length;

  const myLockedSlot = isAuthenticated
    ? podSlots.find((s) => s.status === 'LOCKED' && s.lockedUserId === viewerId)
    : undefined;
  const myActiveApplication = isAuthenticated
    ? podApplications.find(
        (a) =>
          a.applicantId === viewerId &&
          (a.status === 'PENDING' || a.status === 'BACKUP')
      )
    : undefined;

  const channelUnlocked =
    isAuthenticated && canViewGatedChannel(pod, podSlots, viewerId);

  const recruitCountdown = formatCountdown(pod.recruitExpiresISO, nowMs);
  const verifyCountdown = pod.verifyingExpiresISO
    ? formatCountdown(pod.verifyingExpiresISO, nowMs)
    : null;

  const copyChannelLink = async () => {
    try {
      await navigator.clipboard.writeText(pod.handoffLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const releaseLockedMember = releaseTargetSlot?.lockedUserId
    ? state.users.find((u) => u.id === releaseTargetSlot.lockedUserId)
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={
            pod.competitionId
              ? `/competitions/${pod.competitionId}`
              : '/?view=open'
          }
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          <MaterialIcon name="arrow_back" size={15} />
          <span>{pod.competitionId ? pod.eventTag : 'Open Pods'}</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <PodStatusChip status={pod.status} />
            <StatusChip label={pod.goalCategory} tone="neutral" />
            {pod.eventTag && pod.eventTag !== pod.goalCategory ? (
              <StatusChip label={pod.eventTag} tone="neutral" />
            ) : null}
          </div>

          <div className="font-mono-tabular flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span>{pod.mode}</span>
            <span>·</span>
            <span>{pod.commitment}</span>
            <span>·</span>
            {pod.status === 'RECRUITING' ? (
              <>
                <span>Window {recruitCountdown.label}</span>
                <span>·</span>
              </>
            ) : null}
            <span>Due {formatShortDate(pod.deadlineISO)}</span>
          </div>
        </div>

        <h1
          id="main-title"
          tabIndex={-1}
          className="mt-3 text-2xl font-medium tracking-tight text-[var(--text)]"
        >
          {pod.title}
        </h1>

        <p className="mt-1.5 max-w-3xl text-sm text-[var(--text-secondary)]">
          {pod.goalSummary}
        </p>
      </div>

      {/* Launch / Channel / Wrap-Up Bar */}
      <div className="g-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        {pod.status === 'VERIFYING' ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <StatusChip
                label={`${readyCount}/${podSlots.length} ready`}
                tone="warn"
                icon="fact_check"
                mono
              />
              {verifyCountdown ? (
                <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                  {verifyCountdown.label}
                </span>
              ) : null}
              <ul role="list" className="flex flex-wrap items-center gap-1.5">
                {podSlots.map((slot) => {
                  const m = state.users.find((u) => u.id === slot.lockedUserId);
                  const firstName = m?.name.split(' ')[0] ?? slot.roleTitle;
                  return (
                    <li key={slot.id}>
                      <StatusChip
                        label={firstName}
                        tone={slot.launchConfirmed ? 'ok' : 'neutral'}
                        icon={slot.launchConfirmed ? 'check_circle' : 'schedule'}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <MaterialIcon name="lock" size={16} />
                <span>Channel · Unlocks at launch</span>
              </span>
              {myLockedSlot && !myLockedSlot.launchConfirmed ? (
                <button
                  type="button"
                  onClick={() => handleConfirmReady(pod.id)}
                  className="g-btn-primary px-4 py-1.5 text-xs"
                >
                  <MaterialIcon name="check_circle" size={16} />
                  <span>Confirm ready</span>
                </button>
              ) : null}
            </div>
          </>
        ) : channelUnlocked ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={pod.handoffLink}
                target="_blank"
                rel="noopener noreferrer"
                className="g-btn-primary px-4 py-1.5 text-xs"
              >
                <MaterialIcon name="open_in_new" size={15} />
                <span>Open channel</span>
              </a>

              <button
                type="button"
                onClick={copyChannelLink}
                className="g-btn-secondary px-3 py-1.5 text-xs"
              >
                <MaterialIcon
                  name={copiedLink ? 'check' : 'content_copy'}
                  size={15}
                />
                <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
              </button>

              <span className="font-mono-tabular truncate text-xs text-[var(--text-secondary)]">
                {pod.handoffLink}
              </span>
            </div>

            {pod.status === 'LAUNCHED' ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                  {completedCount}/{podSlots.length} completed
                </span>
                {myLockedSlot && !myLockedSlot.completionConfirmed ? (
                  <button
                    type="button"
                    onClick={() => handleConfirmCompletion(pod.id)}
                    className="g-btn-secondary px-3.5 py-1.5 text-xs"
                  >
                    <MaterialIcon name="task_alt" size={16} />
                    <span>Confirm completed</span>
                  </button>
                ) : myLockedSlot?.completionConfirmed ? (
                  <StatusChip label="Confirmed" tone="ok" icon="check_circle" />
                ) : null}
              </div>
            ) : (
              <StatusChip
                label="Ledger updated"
                tone="ok"
                icon="verified"
              />
            )}
          </>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <MaterialIcon name="lock" size={16} />
              <span>Channel · Members only</span>
            </span>
            <span className="font-mono-tabular">
              {lockedCount}/{podSlots.length} locked
            </span>
          </div>
        )}
      </div>

      {/* Role-Locked Slots Section */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
            Slots
          </h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {lockedCount}/{podSlots.length} locked
          </span>
        </div>

        <ol role="list" className="space-y-3">
          {podSlots.map((slot, idx) => {
            const lockedMember = slot.lockedUserId
              ? state.users.find((u) => u.id === slot.lockedUserId)
              : undefined;

            const acceptedApp = podApplications.find(
              (a) =>
                a.slotId === slot.id &&
                a.applicantId === slot.lockedUserId &&
                a.status === 'ACCEPTED'
            );

            const slotQueue = podApplications.filter(
              (a) =>
                a.slotId === slot.id &&
                (a.status === 'PENDING' || a.status === 'BACKUP')
            );

            const mySlotSubmission = isAuthenticated
              ? podApplications.find(
                  (a) =>
                    a.slotId === slot.id &&
                    a.applicantId === viewerId &&
                    (a.status === 'PENDING' ||
                      a.status === 'BACKUP' ||
                      a.status === 'DECLINED')
                )
              : undefined;

            const canRelease =
              isHost &&
              slot.status === 'LOCKED' &&
              !slot.isHostSlot &&
              !slot.completionConfirmed &&
              (pod.status === 'RECRUITING' ||
                pod.status === 'VERIFYING' ||
                pod.status === 'LAUNCHED');

            return (
              <li key={slot.id} className="g-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tabular inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text-secondary)]">
                      {idx + 1}
                    </span>
                    <h3 className="text-base font-medium text-[var(--text)]">
                      {slot.roleTitle}
                    </h3>
                    <SlotStatusChip status={slot.status} />
                    {slot.isHostSlot ? (
                      <StatusChip label="Host" tone="neutral" />
                    ) : null}
                    {pod.status === 'VERIFYING' && slot.status === 'LOCKED' ? (
                      <StatusChip
                        label={slot.launchConfirmed ? 'Ready' : 'Unconfirmed'}
                        tone={slot.launchConfirmed ? 'ok' : 'warn'}
                      />
                    ) : null}
                    {pod.status === 'LAUNCHED' && slot.completionConfirmed ? (
                      <StatusChip label="Done" tone="ok" icon="check" />
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">
                      {slot.requiredProofLabel}
                    </span>

                    {acceptedApp ? (
                      <a
                        href={acceptedApp.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View proof — ${slot.roleTitle}`}
                        className="g-btn-secondary px-3 py-1 text-xs"
                      >
                        <MaterialIcon name="open_in_new" size={14} />
                        <span>View proof</span>
                      </a>
                    ) : null}

                    {canRelease ? (
                      <button
                        type="button"
                        onClick={() => setReleaseTargetSlot(slot)}
                        aria-label={`Release slot — ${slot.roleTitle}`}
                        className="g-btn-danger px-3 py-1 text-xs"
                      >
                        <MaterialIcon name="person_remove" size={15} />
                        <span>Release slot</span>
                      </button>
                    ) : null}

                    {slot.status === 'OPEN' && pod.status === 'RECRUITING' ? (
                      !isAuthenticated ? (
                        <div className="flex items-center gap-1.5">
                          <Link
                            href="/login"
                            className="g-btn-secondary px-3 py-1 text-xs"
                          >
                            Sign in
                          </Link>
                          <Link
                            href="/register"
                            className="g-btn-primary px-3.5 py-1 text-xs"
                          >
                            Apply
                          </Link>
                        </div>
                      ) : isHost ? (
                        <StatusChip
                          label={`${slotQueue.length} queued`}
                          tone="neutral"
                          mono
                        />
                      ) : myLockedSlot ? (
                        <StatusChip label="Locked in pod" tone="ok" />
                      ) : mySlotSubmission &&
                        (mySlotSubmission.status === 'PENDING' ||
                          mySlotSubmission.status === 'BACKUP') ? (
                        <div className="flex items-center gap-1.5">
                          <ApplicationStatusChip
                            status={mySlotSubmission.status}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleWithdrawApplication(mySlotSubmission.id)
                            }
                            aria-label={`Withdraw — ${slot.roleTitle}`}
                            className="g-btn-secondary px-3 py-1 text-xs"
                          >
                            Withdraw
                          </button>
                        </div>
                      ) : myActiveApplication ? (
                        <StatusChip label="Applied in pod" tone="neutral" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setProofTargetSlot(slot)}
                          aria-label={`Submit proof — ${slot.roleTitle}`}
                          className="g-btn-primary px-3.5 py-1 text-xs"
                        >
                          <MaterialIcon name="upload_file" size={15} />
                          <span>Submit proof</span>
                        </button>
                      )
                    ) : null}
                  </div>
                </div>

                {slot.status === 'LOCKED' && lockedMember ? (
                  <div className="mt-3">
                    <StudentCredibilityCard
                      user={lockedMember}
                      canViewContact={
                        isAuthenticated &&
                        canViewMemberContact(state, lockedMember.id, viewerId)
                      }
                      compact
                    />
                  </div>
                ) : null}

                {/* Compact backup count on locked slots */}
                {isHost && slot.status === 'LOCKED' && slotQueue.length > 0 ? (
                  <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-secondary)]">
                    <StatusChip
                      label={`${slotQueue.length} backup queued`}
                      tone="accent"
                      icon="bookmark"
                      mono
                    />
                  </div>
                ) : null}

                {/* Applicant's own submission preview when non-host */}
                {isAuthenticated && !isHost && mySlotSubmission ? (
                  <div className="g-card-subtle mt-3 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <ApplicationStatusChip status={mySlotSubmission.status} />
                        <a
                          href={mySlotSubmission.proofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate font-medium text-[var(--accent)] hover:underline"
                        >
                          {mySlotSubmission.proofUrl}
                        </a>
                      </div>
                      <p className="mt-1 text-[var(--text-secondary)]">
                        {mySlotSubmission.pitch}
                      </p>
                    </div>
                  </div>
                ) : null}

                {/* Host Vetting Queue (only expanded while slot is OPEN) */}
                {isHost && slot.status === 'OPEN' && slotQueue.length > 0 ? (
                  <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-medium text-[var(--text)]">
                        Submissions
                      </span>
                      <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                        {slotQueue.length}
                      </span>
                    </div>

                    <ul role="list" className="space-y-2.5">
                      {slotQueue.map((app) => {
                        const applicant = state.users.find(
                          (u) => u.id === app.applicantId
                        );
                        if (!applicant) return null;
                        return (
                          <li
                            key={app.id}
                            className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5"
                          >
                            <StudentCredibilityCard
                              user={applicant}
                              canViewContact={false}
                              compact
                            />

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <a
                                href={app.proofUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-w-0 items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                              >
                                <MaterialIcon name="link" size={15} />
                                <span className="truncate">{app.proofUrl}</span>
                              </a>
                              <ApplicationStatusChip status={app.status} />
                            </div>

                            <p className="text-xs text-[var(--text-secondary)]">
                              {app.pitch}
                            </p>

                            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                              {slot.status === 'OPEN' &&
                              pod.status === 'RECRUITING' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReviewApplication({
                                      applicationId: app.id,
                                      decision: 'ACCEPTED',
                                    })
                                  }
                                  aria-label={`Accept & lock ${applicant.name}`}
                                  className="g-btn-primary px-3.5 py-1 text-xs"
                                >
                                  <MaterialIcon name="lock" size={14} />
                                  <span>Accept & lock</span>
                                </button>
                              ) : null}

                              {app.status !== 'BACKUP' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReviewApplication({
                                      applicationId: app.id,
                                      decision: 'BACKUP',
                                    })
                                  }
                                  aria-label={`Backup ${applicant.name}`}
                                  className="g-btn-secondary px-3 py-1 text-xs"
                                >
                                  Backup
                                </button>
                              ) : null}

                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewApplication({
                                    applicationId: app.id,
                                    decision: 'DECLINED',
                                  })
                                }
                                aria-label={`Decline ${applicant.name}`}
                                className="g-btn-secondary px-3 py-1 text-xs"
                              >
                                Decline
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      {/* Immutable Slot Release Audit Timeline */}
      {podAudits.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
              Timeline
            </h2>
            <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              {podAudits.length}
            </span>
          </div>

          <ul role="list" className="space-y-2">
            {podAudits.map((audit) => {
              const slot = podSlots.find((s) => s.id === audit.slotId);
              const releasedUser = state.users.find(
                (u) => u.id === audit.releasedUserId
              );
              const promotedUser = audit.promotedUserId
                ? state.users.find((u) => u.id === audit.promotedUserId)
                : undefined;

              return (
                <li
                  key={audit.id}
                  className="g-card flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <MaterialIcon
                      name="history"
                      size={16}
                      className="text-[var(--text-muted)]"
                    />
                    <span className="font-medium text-[var(--text)]">
                      {slot?.roleTitle ?? 'Slot'}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      · Released {releasedUser?.name ?? 'member'}
                    </span>
                    <StatusChip
                      label={audit.reason}
                      tone={
                        audit.reason === 'Mutual withdrawal'
                          ? 'neutral'
                          : 'danger'
                      }
                    />
                    {promotedUser ? (
                      <StatusChip
                        label={`Promoted ${promotedUser.name.split(' ')[0]}`}
                        tone="ok"
                      />
                    ) : null}
                  </div>
                  <span className="font-mono-tabular text-[var(--text-muted)]">
                    {formatShortDate(audit.timestampISO)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <ProofGateModal
        slot={proofTargetSlot}
        applicant={currentUser}
        onClose={() => setProofTargetSlot(null)}
        onSubmit={({ slotId, proofUrl, pitch }) => {
          const res = handleSubmitProof({
            podId: pod.id,
            slotId,
            proofUrl,
            pitch,
          });
          return res.ok;
        }}
      />

      <ReleaseSlotModal
        slot={releaseTargetSlot}
        lockedMember={releaseLockedMember}
        backupCandidates={releaseBackupCandidates}
        onClose={() => setReleaseTargetSlot(null)}
        onConfirm={({
          slotId,
          reason,
          promoteApplicationId,
        }: {
          slotId: string;
          reason: ReleaseReason;
          promoteApplicationId: string | null;
        }) => {
          const res = handleReleaseSlot({
            podId: pod.id,
            slotId,
            reason,
            promoteApplicationId,
          });
          return res.ok;
        }}
      />
    </div>
  );
}
