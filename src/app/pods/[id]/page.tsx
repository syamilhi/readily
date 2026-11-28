'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { MaterialIcon } from '@/components/MaterialIcon';
import { ProofGateModal } from '@/components/ProofGateModal';
import { ReleaseSlotModal } from '@/components/ReleaseSlotModal';
import { StatusChip } from '@/components/StatusChip';
import { StudentCredibilityCard } from '@/components/StudentCredibilityCard';
import { useReadily } from '@/context/ReadilyContext';
import {
  extractDomainLabel,
  formatCountdown,
  formatShortDate,
  validateProofUrl,
} from '@/lib/milestones';
import { RoleSlot } from '@/types/readily';

export default function PodWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    state,
    currentUser,
    getUserById,
    reviewApplication,
    submitMilestoneCheckin,
    verifyMilestoneCheckin,
  } = useReadily();

  const [claimingSlot, setClaimingSlot] = useState<RoleSlot | null>(null);
  const [releasingSlot, setReleasingSlot] = useState<RoleSlot | null>(null);
  const [checkinDrafts, setCheckinDrafts] = useState<
    Record<string, { url: string; note: string; error?: string }>
  >({});
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const pod = state.pods.find((p) => p.id === id);

  if (!pod) {
    return (
      <div className="g-card p-10 text-center">
        <p className="text-sm font-medium text-[var(--text)]">Pod not found</p>
        <Link
          href="/"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
        >
          <MaterialIcon name="arrow_back" size={16} />
          <span>Pods</span>
        </Link>
      </div>
    );
  }

  const podSlots = state.slots.filter((s) => s.podId === pod.id);
  const podApps = state.applications.filter((a) => a.podId === pod.id);
  const podMilestones = state.milestones
    .filter((m) => m.podId === pod.id)
    .sort((a, b) => a.stage - b.stage);
  const podAudits = state.releaseAudits.filter((a) => a.podId === pod.id);

  const isHost = currentUser.id === pod.hostId;
  const userLockedSlot = podSlots.find(
    (s) => s.lockedUserId === currentUser.id
  );
  const isLockedMember = Boolean(userLockedSlot);
  const lockedCount = podSlots.filter((s) => s.status === 'LOCKED').length;

  const handleCheckinSubmit = (milestoneId: string, slotId: string) => {
    const key = `${milestoneId}-${slotId}`;
    const draft = checkinDrafts[key] ?? { url: '', note: '' };
    const check = validateProofUrl(draft.url);
    if (!check.valid) {
      setCheckinDrafts((prev) => ({
        ...prev,
        [key]: { ...draft, error: check.error ?? 'Valid URL required.' },
      }));
      return;
    }

    submitMilestoneCheckin({
      podId: pod.id,
      milestoneId,
      slotId,
      deliverableUrl: check.normalized,
      note: draft.note || 'Deliverable submitted',
    });

    setBannerMessage('Deliverable submitted');
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full py-1 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text)]"
        >
          <MaterialIcon name="arrow_back" size={18} />
          <span>Pods</span>
        </Link>

        <StatusChip variant={pod.status === 'ACTIVE' ? 'active' : 'open'} mono>
          {pod.status === 'ACTIVE'
            ? 'Active'
            : `${lockedCount}/${podSlots.length} locked`}
        </StatusChip>
      </div>

      {bannerMessage && (
        <div className="flex items-center justify-between rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] px-4 py-2.5 text-sm font-medium text-[var(--ok-text)]">
          <span>{bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            aria-label="Dismiss"
            className="rounded-full p-1 transition-opacity duration-150 hover:opacity-75"
          >
            <MaterialIcon name="close" size={16} />
          </button>
        </div>
      )}

      {/* Pod Summary Card */}
      <section className="g-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip variant="neutral">{pod.goalCategory}</StatusChip>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {pod.eventTag}
              </span>
              <span className="text-xs text-[var(--text-muted)]">·</span>
              <span className="text-xs text-[var(--text-secondary)]">
                {pod.mode} · {pod.commitment}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-medium tracking-tight text-[var(--text)]">
              {pod.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {pod.goalSummary}
            </p>
          </div>

          <div className="g-card-subtle px-4 py-3 text-right">
            <div className="flex items-center justify-end gap-1 text-xs text-[var(--text-secondary)]">
              <MaterialIcon name="schedule" size={14} />
              <span>Deadline</span>
            </div>
            <div className="font-mono-tabular mt-1 text-sm font-medium text-[var(--text)]">
              {formatCountdown(pod.deadlineISO)}
            </div>
            <div className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
              {formatShortDate(pod.deadlineISO)}
            </div>
          </div>
        </div>

        {/* Gated Channel Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          {isLockedMember ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ok-text)]">
                <MaterialIcon name="lock_open" size={16} />
                <span>Team channel</span>
              </span>
              <a
                href={pod.handoffLink}
                target="_blank"
                rel="noopener noreferrer"
                className="g-btn-primary px-4 py-1.5 text-xs"
              >
                <span>Open channel</span>
                <MaterialIcon name="open_in_new" size={14} />
              </a>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <MaterialIcon name="lock" size={16} />
              <span>Channel · Members only</span>
            </span>
          )}
        </div>
      </section>

      {/* Role Slots */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium text-[var(--text)]">Slots</h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {lockedCount}/{podSlots.length} locked
          </span>
        </div>

        <div className="space-y-3">
          {podSlots.map((slot) => {
            const member = slot.lockedUserId
              ? getUserById(slot.lockedUserId)
              : undefined;
            const slotApps = podApps.filter((a) => a.slotId === slot.id);
            const myApp = slotApps.find(
              (a) => a.applicantId === currentUser.id
            );
            const pendingOrBackupApps = slotApps.filter(
              (a) => a.status === 'PENDING' || a.status === 'BACKUP'
            );

            return (
              <div key={slot.id} className="g-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {slot.status === 'LOCKED' ? (
                        <StatusChip variant="locked">
                          <MaterialIcon name="lock" size={13} />
                          <span>Locked</span>
                        </StatusChip>
                      ) : (
                        <StatusChip variant="open">
                          <MaterialIcon name="lock_open" size={13} />
                          <span>Open</span>
                        </StatusChip>
                      )}
                      <h3 className="text-base font-medium text-[var(--text)]">
                        {slot.roleTitle}
                      </h3>
                      {slot.isHostSlot && (
                        <StatusChip variant="neutral">Host</StatusChip>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Proof: {slot.requiredProofLabel}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {slot.status === 'OPEN' && !isHost && !isLockedMember && (
                      <>
                        {myApp ? (
                          <StatusChip
                            variant={
                              myApp.status === 'BACKUP' ? 'backup' : 'pending'
                            }
                          >
                            {myApp.status === 'BACKUP'
                              ? 'Backup'
                              : 'In review'}
                          </StatusChip>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setClaimingSlot(slot)}
                            className="g-btn-primary px-4 py-2 text-xs"
                          >
                            <MaterialIcon name="upload_file" size={15} />
                            <span>Submit proof</span>
                          </button>
                        )}
                      </>
                    )}

                    {slot.status === 'LOCKED' &&
                      isHost &&
                      !slot.isHostSlot && (
                        <button
                          type="button"
                          onClick={() => setReleasingSlot(slot)}
                          className="g-btn-danger px-3.5 py-1.5 text-xs"
                        >
                          <MaterialIcon name="person_remove" size={15} />
                          <span>Release slot</span>
                        </button>
                      )}
                  </div>
                </div>

                {slot.status === 'LOCKED' && member && (
                  <div className="mt-4">
                    <StudentCredibilityCard
                      user={member}
                      compact
                      showContact={isLockedMember}
                    />
                  </div>
                )}

                {isHost && pendingOrBackupApps.length > 0 && (
                  <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Submissions ({pendingOrBackupApps.length})
                    </p>
                    {pendingOrBackupApps.map((app) => {
                      const applicant = getUserById(app.applicantId);
                      if (!applicant) return null;

                      return (
                        <div key={app.id} className="g-card-subtle p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-medium text-[var(--text)]">
                                  {applicant.name}
                                </span>
                                {applicant.isCampusVerified && (
                                  <MaterialIcon
                                    name="verified"
                                    size={15}
                                    className="text-[var(--ok-text)]"
                                  />
                                )}
                                <StatusChip
                                  variant={
                                    app.status === 'BACKUP'
                                      ? 'backup'
                                      : 'pending'
                                  }
                                >
                                  {app.status === 'BACKUP'
                                    ? 'Backup'
                                    : 'Pending'}
                                </StatusChip>
                                <span className="font-mono-tabular text-xs font-medium text-[var(--ok-text)]">
                                  {applicant.reliability.score}%
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                {applicant.university} · {applicant.major} · Sem{' '}
                                {applicant.semester}
                              </p>
                            </div>

                            <a
                              href={app.proofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="g-btn-secondary px-3 py-1.5 text-xs text-[var(--accent)]"
                            >
                              <span>{extractDomainLabel(app.proofUrl)}</span>
                              <MaterialIcon name="open_in_new" size={13} />
                            </a>
                          </div>

                          <p className="mt-2.5 text-xs leading-relaxed text-[var(--text)]">
                            {app.pitch}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {slot.status === 'OPEN' && (
                              <button
                                type="button"
                                onClick={() => {
                                  reviewApplication(app.id, 'ACCEPTED');
                                  setBannerMessage(`${applicant.name} locked`);
                                }}
                                className="g-btn-primary px-3.5 py-1.5 text-xs"
                              >
                                <MaterialIcon name="check" size={14} />
                                <span>Accept & lock</span>
                              </button>
                            )}
                            {app.status !== 'BACKUP' && (
                              <button
                                type="button"
                                onClick={() =>
                                  reviewApplication(app.id, 'BACKUP')
                                }
                                className="g-btn-secondary px-3.5 py-1.5 text-xs"
                              >
                                <span>Backup</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                reviewApplication(app.id, 'DECLINED')
                              }
                              className="g-btn-danger px-3.5 py-1.5 text-xs"
                            >
                              <span>Decline</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Milestones */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium text-[var(--text)]">
            Milestones
          </h2>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            {podMilestones.length > 0 ? '3 stages' : 'Pending lock'}
          </span>
        </div>

        {podMilestones.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {podMilestones.map((milestone) => {
              const milestoneCheckins = state.checkins.filter(
                (c) => c.milestoneId === milestone.id
              );

              return (
                <div
                  key={milestone.id}
                  className="g-card flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-medium text-[var(--accent)]">
                        M{milestone.stage}
                      </span>
                      <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                        {formatShortDate(milestone.dueDateISO)}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-medium text-[var(--text)]">
                      {milestone.title}
                    </h3>

                    <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                      {podSlots
                        .filter((s) => s.status === 'LOCKED' && s.lockedUserId)
                        .map((slot) => {
                          const member = slot.lockedUserId
                            ? getUserById(slot.lockedUserId)
                            : undefined;
                          const checkin = milestoneCheckins.find(
                            (c) =>
                              c.slotId === slot.id &&
                              c.userId === slot.lockedUserId
                          );
                          const isCurrentUsersRow =
                            slot.lockedUserId === currentUser.id;
                          const draftKey = `${milestone.id}-${slot.id}`;
                          const draft = checkinDrafts[draftKey] ?? {
                            url: checkin?.deliverableUrl ?? '',
                            note: checkin?.note ?? '',
                          };

                          return (
                            <div
                              key={slot.id}
                              className="g-card-subtle p-3 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-[var(--text)]">
                                    {member?.name}
                                  </p>
                                  <p className="truncate text-[11px] text-[var(--text-secondary)]">
                                    {slot.roleTitle}
                                  </p>
                                </div>
                                <StatusChip
                                  variant={
                                    checkin?.status === 'VERIFIED'
                                      ? 'locked'
                                      : checkin?.status === 'SUBMITTED'
                                      ? 'open'
                                      : checkin?.status === 'MISSED'
                                      ? 'risk'
                                      : 'pending'
                                  }
                                >
                                  {checkin?.status === 'VERIFIED'
                                    ? 'Verified'
                                    : checkin?.status === 'SUBMITTED'
                                    ? 'Submitted'
                                    : checkin?.status === 'MISSED'
                                    ? 'Missed'
                                    : 'Pending'}
                                </StatusChip>
                              </div>

                              {checkin?.deliverableUrl && (
                                <div className="mt-2 space-y-1">
                                  <a
                                    href={checkin.deliverableUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                                  >
                                    <span>
                                      {extractDomainLabel(
                                        checkin.deliverableUrl
                                      )}
                                    </span>
                                    <MaterialIcon
                                      name="open_in_new"
                                      size={12}
                                    />
                                  </a>
                                  {checkin.note && (
                                    <p className="text-[11px] text-[var(--text-secondary)]">
                                      {checkin.note}
                                    </p>
                                  )}
                                </div>
                              )}

                              {checkin?.status === 'MISSED' && (
                                <div className="mt-2 space-y-2">
                                  {checkin.note && (
                                    <p className="text-[11px] text-[var(--danger-text)]">
                                      {checkin.note}
                                    </p>
                                  )}
                                  {isHost && !slot.isHostSlot && (
                                    <button
                                      type="button"
                                      onClick={() => setReleasingSlot(slot)}
                                      className="g-btn-danger-solid px-3 py-1 text-[11px]"
                                    >
                                      <span>Release & promote</span>
                                    </button>
                                  )}
                                </div>
                              )}

                              {isHost &&
                                checkin &&
                                checkin.status === 'SUBMITTED' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      verifyMilestoneCheckin(checkin.id)
                                    }
                                    className="g-btn-primary mt-2 px-3 py-1 text-[11px]"
                                  >
                                    <MaterialIcon name="check" size={13} />
                                    <span>Verify</span>
                                  </button>
                                )}

                              {isCurrentUsersRow &&
                                (!checkin ||
                                  checkin.status === 'PENDING' ||
                                  checkin.status === 'MISSED') && (
                                  <div className="mt-2.5 space-y-1.5 border-t border-[var(--border)] pt-2">
                                    <input
                                      type="text"
                                      placeholder="Deliverable URL"
                                      value={draft.url}
                                      onChange={(e) =>
                                        setCheckinDrafts((prev) => ({
                                          ...prev,
                                          [draftKey]: {
                                            ...draft,
                                            url: e.target.value,
                                            error: undefined,
                                          },
                                        }))
                                      }
                                      className="g-input px-2.5 py-1.5 text-xs"
                                    />
                                    <input
                                      type="text"
                                      placeholder="Note"
                                      value={draft.note}
                                      onChange={(e) =>
                                        setCheckinDrafts((prev) => ({
                                          ...prev,
                                          [draftKey]: {
                                            ...draft,
                                            note: e.target.value,
                                          },
                                        }))
                                      }
                                      className="g-input px-2.5 py-1.5 text-xs"
                                    />
                                    {draft.error && (
                                      <p className="text-[11px] text-[var(--danger-text)]">
                                        {draft.error}
                                      </p>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCheckinSubmit(
                                          milestone.id,
                                          slot.id
                                        )
                                      }
                                      className="g-btn-primary px-3 py-1 text-[11px]"
                                    >
                                      Submit
                                    </button>
                                  </div>
                                )}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="g-card p-6 text-center text-xs text-[var(--text-secondary)]">
            Activates on first locked slot · Due{' '}
            <span className="font-mono-tabular text-[var(--text)]">
              {formatShortDate(pod.deadlineISO)}
            </span>
          </div>
        )}
      </section>

      {podAudits.length > 0 && (
        <section className="g-card p-5">
          <h3 className="text-sm font-medium text-[var(--text)]">
            Release log
          </h3>
          <div className="mt-3 space-y-2">
            {podAudits.map((audit) => {
              const releasedUser = getUserById(audit.releasedUserId);
              const promotedUser = audit.promotedUserId
                ? getUserById(audit.promotedUserId)
                : undefined;
              return (
                <div
                  key={audit.id}
                  className="g-card-subtle flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-[var(--danger-text)]">
                      {releasedUser?.name ?? 'Member'}
                    </span>{' '}
                    <span className="text-[var(--text-secondary)]">
                      · {audit.reason}
                    </span>
                    {promotedUser && (
                      <span className="ml-2 font-medium text-[var(--ok-text)]">
                        → {promotedUser.name}
                      </span>
                    )}
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                    {formatShortDate(audit.timestampISO)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {claimingSlot && (
        <ProofGateModal
          pod={pod}
          slot={claimingSlot}
          onClose={() => setClaimingSlot(null)}
          onSuccess={() => {
            setClaimingSlot(null);
            setBannerMessage('Proof submitted');
          }}
        />
      )}

      {releasingSlot && (
        <ReleaseSlotModal
          pod={pod}
          slot={releasingSlot}
          onClose={() => setReleasingSlot(null)}
        />
      )}
    </div>
  );
}
