'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useReadily } from '@/context/ReadilyContext';
import {
  canViewGatedChannel,
  canViewMemberContact,
  formatCountdown,
  formatShortDate,
  isValidHttpsUrl,
  MAX_PITCH_LENGTH,
  MIN_PITCH_LENGTH,
} from '@/lib/domain';
import { attachDialogDismissal, closeDialogSmoothly } from '@/lib/topLayer';
import type {
  PodStatus,
  ReleaseReason,
  RoleSlot,
  StudentLinks,
} from '@/types/readily';
import { MaterialIcon } from './MaterialIcon';
import { ReleaseSlotModal } from './ReleaseSlotModal';
import { ApplicationStatusChip, PodStatusChip, StatusChip } from './StatusChip';
import { ReliabilityBadge } from './StudentCredibilityCard';
import { UserAvatar } from './UserAvatar';

interface PodDetailModalProps {
  podId: string | null;
  onClose: () => void;
}

const QUICK_LINKS: { key: keyof StudentLinks; label: string }[] = [
  { key: 'github', label: 'GitHub' },
  { key: 'figma', label: 'Figma' },
  { key: 'portfolio', label: 'Portfolio' },
  { key: 'behance', label: 'Behance' },
  { key: 'resume', label: 'CV' },
];

function placeholderForProof(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes('figma') || lower.includes('flow') || lower.includes('ui')) {
    return 'https://figma.com/file/...';
  }
  if (lower.includes('behance')) {
    return 'https://behance.net/gallery/...';
  }
  if (lower.includes('deck') || lower.includes('case') || lower.includes('pitch')) {
    return 'https://docs.google.com/presentation/...';
  }
  return 'https://github.com/...';
}

function channelLabelForUrl(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.includes('discord')) return 'Open Discord';
    if (host.includes('whatsapp') || host.includes('wa.me')) return 'Open WhatsApp';
    if (host.includes('meet.google')) return 'Open Meet';
    if (host.includes('t.me') || host.includes('telegram')) return 'Open Telegram';
  } catch {
    // Fallback below
  }
  return 'Open channel';
}

type StageState = 'done' | 'active' | 'upcoming';

function getLifecycleStages(status: PodStatus): {
  stage: number;
  title: string;
  subtitle: string;
  state: StageState;
}[] {
  const s1: StageState = status === 'RECRUITING' ? 'active' : 'done';
  const s2: StageState =
    status === 'RECRUITING' || status === 'EXPIRED'
      ? 'upcoming'
      : status === 'VERIFYING'
        ? 'active'
        : 'done';
  const s3: StageState =
    status === 'COMPLETED'
      ? 'done'
      : status === 'LAUNCHED'
        ? 'active'
        : 'upcoming';

  return [
    {
      stage: 1,
      title: '1. Role-Locked Lobby',
      subtitle: 'Proof-gated slots',
      state: s1,
    },
    {
      stage: 2,
      title: '2. Mutual Launch Check',
      subtitle: '48h readiness check',
      state: s2,
    },
    {
      stage: 3,
      title: '3. Launched & Wrap-Up',
      subtitle: 'Channel unlocked · Ledger',
      state: s3,
    },
  ];
}

export function PodDetailModal({ podId, onClose }: PodDetailModalProps) {
  const {
    state,
    currentUser,
    isAuthenticated,
    nowMs,
    handleSubmitProof,
    handleWithdrawApplication,
    handleReviewApplication,
    handleConfirmReady,
    handleReleaseSlot,
    handleConfirmCompletion,
  } = useReadily();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const baseFieldId = useId();

  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [proofNotes, setProofNotes] = useState<Record<string, string>>({});
  const [slotErrors, setSlotErrors] = useState<Record<string, string>>({});
  const [releaseTargetSlot, setReleaseTargetSlot] = useState<RoleSlot | null>(
    null
  );
  const [copiedChannel, setCopiedChannel] = useState(false);

  const pod = useMemo(
    () => (podId ? state.pods.find((p) => p.id === podId) ?? null : null),
    [state.pods, podId]
  );

  const podSlots = useMemo(
    () => (pod ? state.slots.filter((s) => s.podId === pod.id) : []),
    [state.slots, pod]
  );

  const podApplications = useMemo(
    () => (pod ? state.applications.filter((a) => a.podId === pod.id) : []),
    [state.applications, pod]
  );

  const podAudits = useMemo(
    () => (pod ? state.releaseAudits.filter((a) => a.podId === pod.id) : []),
    [state.releaseAudits, pod]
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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (pod) {
      setProofUrls({});
      setProofNotes({});
      setSlotErrors({});
      setCopiedChannel(false);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      void closeDialogSmoothly(dialog);
    }
  }, [pod]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return attachDialogDismissal(dialog, onClose);
  }, [onClose]);

  const host = pod ? state.users.find((u) => u.id === pod.hostId) : undefined;
  const viewerId = isAuthenticated ? currentUser.id : '';
  const isHost = pod ? isAuthenticated && pod.hostId === viewerId : false;

  const myLockedSlot = isAuthenticated
    ? podSlots.find(
        (s) => s.status === 'LOCKED' && s.lockedUserId === viewerId
      )
    : undefined;
  const myActiveApp = isAuthenticated
    ? podApplications.find(
        (a) =>
          a.applicantId === viewerId &&
          (a.status === 'PENDING' || a.status === 'BACKUP')
      )
    : undefined;

  const channelUnlocked =
    pod && isAuthenticated
      ? canViewGatedChannel(pod, podSlots, viewerId)
      : false;

  const countdownTarget = pod
    ? pod.status === 'RECRUITING'
      ? pod.recruitExpiresISO
      : pod.status === 'VERIFYING' && pod.verifyingExpiresISO
        ? pod.verifyingExpiresISO
        : pod.deadlineISO
    : '';

  const countdown = pod ? formatCountdown(countdownTarget, nowMs) : null;
  const roadmapStages = pod ? getLifecycleStages(pod.status) : [];
  const savedLinks = QUICK_LINKS.filter((item) =>
    Boolean(currentUser.links[item.key])
  );

  const submitInlineProof = (slot: RoleSlot) => {
    if (!pod) return;
    const rawUrl = (proofUrls[slot.id] ?? '').trim();
    if (!isValidHttpsUrl(rawUrl)) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot.id]: 'Enter an https:// proof URL.',
      }));
      return;
    }

    const pitch = (proofNotes[slot.id] ?? '').trim();
    if (pitch.length < MIN_PITCH_LENGTH || pitch.length > MAX_PITCH_LENGTH) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot.id]: `Note requires ${MIN_PITCH_LENGTH}–${MAX_PITCH_LENGTH} chars.`,
      }));
      return;
    }

    const res = handleSubmitProof({
      podId: pod.id,
      slotId: slot.id,
      proofUrl: rawUrl,
      pitch,
    });

    if (res.ok) {
      setProofUrls((prev) => ({ ...prev, [slot.id]: '' }));
      setProofNotes((prev) => ({ ...prev, [slot.id]: '' }));
      setSlotErrors((prev) => ({ ...prev, [slot.id]: '' }));
    } else {
      setSlotErrors((prev) => ({ ...prev, [slot.id]: res.error }));
    }
  };

  const copyChannelUrl = async () => {
    if (!pod) return;
    try {
      await navigator.clipboard.writeText(pod.handoffLink);
      setCopiedChannel(true);
      setTimeout(() => setCopiedChannel(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const releaseLockedMember = releaseTargetSlot?.lockedUserId
    ? state.users.find((u) => u.id === releaseTargetSlot.lockedUserId)
    : undefined;

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="dialog-wide"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        {pod ? (
          <div className="flex max-h-[calc(100svh-2rem)] flex-col">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <PodStatusChip status={pod.status} />
                  <StatusChip label={pod.goalCategory} tone="neutral" />
                </div>
                <h1
                  id={titleId}
                  className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--text)]"
                >
                  {pod.title}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => void closeDialogSmoothly(dialogRef.current)}
                aria-label="Close"
                className="g-btn-secondary h-8 w-8 shrink-0 p-0"
              >
                <MaterialIcon name="close" size={16} />
              </button>
            </div>

            {/* Scrollable 2-Column Body */}
            <div className="grid gap-6 overflow-y-auto px-6 py-5 md:grid-cols-12">
              {/* Left Column: Event, Description, Eligibility & Readiness Roadmap */}
              <div className="space-y-5 md:col-span-7 md:border-r md:border-[var(--border-subtle)] md:pr-6">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {pod.competitionId ? (
                    <Link
                      href={`/competitions/${pod.competitionId}`}
                      onClick={() => void closeDialogSmoothly(dialogRef.current)}
                      className="inline-flex items-center gap-1.5 font-medium text-[var(--text)] hover:text-[var(--accent)] hover:underline"
                    >
                      <MaterialIcon
                        name="emoji_events"
                        size={15}
                        className="text-[var(--text-secondary)]"
                      />
                      <span>{pod.eventTag}</span>
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text)]">
                      <MaterialIcon
                        name="emoji_events"
                        size={15}
                        className="text-[var(--text-secondary)]"
                      />
                      <span>{pod.eventTag}</span>
                    </span>
                  )}
                  <span className="text-[var(--text-muted)]">·</span>
                  {countdown ? (
                    <span
                      className={`font-mono-tabular font-medium ${
                        pod.status === 'COMPLETED'
                          ? 'text-[var(--ok-text)]'
                          : countdown.isUrgent
                            ? 'text-[var(--danger-text)]'
                            : 'text-[var(--warn-text)]'
                      }`}
                    >
                      {pod.status === 'COMPLETED'
                        ? formatShortDate(pod.deadlineISO)
                        : countdown.label}
                    </span>
                  ) : null}
                </div>

                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {pod.goalSummary}
                </p>

                {/* Host & Commitment */}
                <section className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                  <h2 className="text-sm font-medium text-[var(--text)]">
                    Host & pace
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    {host ? (
                      <>
                        {host.isCampusVerified ? (
                          <MaterialIcon
                            name="verified"
                            size={15}
                            className="text-[var(--ok-text)]"
                          />
                        ) : null}
                        <span className="font-medium text-[var(--text)]">
                          {host.name}
                        </span>
                        <span>· {host.university}</span>
                        <ReliabilityBadge user={host} />
                      </>
                    ) : null}
                    <span>· {pod.mode}</span>
                    <span className="font-mono-tabular">· {pod.commitment}</span>
                  </div>
                </section>

                {/* Launch Lifecycle */}
                <section className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <h2 className="text-sm font-medium text-[var(--text)]">
                    Launchpad flow
                  </h2>

                  <ol role="list" className="space-y-3">
                    {roadmapStages.map((item, idx) => {
                      const isLast = idx === roadmapStages.length - 1;
                      return (
                        <li key={item.stage} className="relative flex gap-3">
                          <div className="flex flex-col items-center">
                            {item.state === 'done' ? (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ok-bg)] text-[var(--ok-text)]">
                                <MaterialIcon name="check" size={13} />
                              </span>
                            ) : item.state === 'active' ? (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-tint)] text-[var(--accent-tint-text)]">
                                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                              </span>
                            ) : (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface-subtle)]">
                                <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                              </span>
                            )}
                            {!isLast ? (
                              <span className="mt-1 w-px flex-1 bg-[var(--border)]" />
                            ) : null}
                          </div>

                          <div className="pb-1">
                            <div className="text-xs font-medium text-[var(--text)]">
                              {item.title}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                              {item.subtitle}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </section>

                {podAudits.length > 0 ? (
                  <section className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                    <h2 className="text-sm font-medium text-[var(--text)]">
                      Timeline
                    </h2>
                    <ul role="list" className="space-y-1.5">
                      {podAudits.map((audit) => {
                        const released = state.users.find(
                          (u) => u.id === audit.releasedUserId
                        );
                        return (
                          <li
                            key={audit.id}
                            className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]"
                          >
                            <MaterialIcon name="history" size={14} />
                            <span>Released {released?.name ?? 'member'}</span>
                            <StatusChip
                              label={audit.reason}
                              tone={
                                audit.reason === 'Mutual withdrawal'
                                  ? 'neutral'
                                  : 'danger'
                              }
                            />
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ) : null}
              </div>

              {/* Right Column: Role-Locked Pod Slots */}
              <div className="space-y-3 md:col-span-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm font-medium text-[var(--text)]">
                    Role-Locked Pod
                  </h2>
                  <Link
                    href={`/pods/${pod.id}`}
                    onClick={() => void closeDialogSmoothly(dialogRef.current)}
                    className="text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    Full view
                  </Link>
                </div>

                <ol role="list" className="space-y-2.5">
                  {podSlots.map((slot, idx) => {
                    const member = slot.lockedUserId
                      ? state.users.find((u) => u.id === slot.lockedUserId)
                      : undefined;

                    const slotQueue = podApplications.filter(
                      (a) =>
                        a.slotId === slot.id &&
                        (a.status === 'PENDING' || a.status === 'BACKUP')
                    );

                    const acceptedApp = podApplications.find(
                      (a) =>
                        a.slotId === slot.id &&
                        a.applicantId === slot.lockedUserId &&
                        a.status === 'ACCEPTED'
                    );

                    const mySlotSub = isAuthenticated
                      ? podApplications.find(
                          (a) =>
                            a.slotId === slot.id &&
                            a.applicantId === viewerId &&
                            (a.status === 'PENDING' || a.status === 'BACKUP')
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

                    if (slot.status === 'LOCKED' && member) {
                      const showContact = isAuthenticated
                        ? canViewMemberContact(state, member.id, viewerId)
                        : false;

                      return (
                        <li
                          key={slot.id}
                          className="g-card-subtle space-y-2.5 p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="font-mono-tabular text-xs font-medium text-[var(--text-muted)]">
                                {idx + 1}
                              </span>
                              <UserAvatar
                                user={member}
                                size="sm"
                                ring={slot.isHostSlot ? 'host' : 'none'}
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-medium text-[var(--text)]">
                                  {slot.roleTitle}
                                </div>
                                <div className="truncate text-[11px] text-[var(--text-secondary)]">
                                  Taken: {member.name.split(' ')[0]}
                                  {slot.isHostSlot ? ' · Host' : ''}
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              {pod.status === 'VERIFYING' ? (
                                <StatusChip
                                  label={slot.launchConfirmed ? 'Ready' : 'Wait'}
                                  tone={slot.launchConfirmed ? 'ok' : 'warn'}
                                />
                              ) : null}
                              {acceptedApp ? (
                                <a
                                  href={acceptedApp.proofUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Proof — ${slot.roleTitle}`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--accent)] hover:bg-[var(--surface)]"
                                >
                                  <MaterialIcon name="open_in_new" size={14} />
                                </a>
                              ) : null}
                              {canRelease ? (
                                <button
                                  type="button"
                                  onClick={() => setReleaseTargetSlot(slot)}
                                  aria-label={`Release slot — ${slot.roleTitle}`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--danger-text)] hover:bg-[var(--danger-bg)]"
                                >
                                  <MaterialIcon name="person_remove" size={15} />
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {showContact ? (
                            <div className="truncate border-t border-[var(--border-subtle)] pt-2 text-[11px] font-medium text-[var(--ok-text)]">
                              {member.contactHandle}
                            </div>
                          ) : null}

                          {slotQueue.length > 0 ? (
                            <div className="flex items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                              {slotQueue.slice(0, 3).map((q) => {
                                const bu = state.users.find(
                                  (u) => u.id === q.applicantId
                                );
                                return (
                                  <UserAvatar key={q.id} user={bu} size="xs" />
                                );
                              })}
                              <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                                {slotQueue.length} backup
                              </span>
                            </div>
                          ) : null}
                        </li>
                      );
                    }

                    // OPEN SLOT
                    const urlFieldId = `${baseFieldId}-url-${slot.id}`;
                    const noteFieldId = `${baseFieldId}-note-${slot.id}`;

                    return (
                      <li
                        key={slot.id}
                        className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-tint)] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-baseline gap-2">
                            <span className="font-mono-tabular text-xs font-medium text-[var(--accent-tint-text)]">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-[var(--text)]">
                                {slot.roleTitle}
                              </div>
                              <div className="text-[11px] font-medium text-[var(--ok-text)]">
                                Open · {slot.requiredProofLabel}
                              </div>
                            </div>
                          </div>
                        </div>

                        {pod.status !== 'RECRUITING' ? (
                          <StatusChip label="Closed" tone="neutral" />
                        ) : !isAuthenticated ? (
                          <div className="flex items-center gap-2 pt-1">
                            <Link
                              href="/login"
                              onClick={() =>
                                void closeDialogSmoothly(dialogRef.current)
                              }
                              className="g-btn-secondary flex-1 py-1 text-xs"
                            >
                              Sign in
                            </Link>
                            <Link
                              href="/register"
                              onClick={() =>
                                void closeDialogSmoothly(dialogRef.current)
                              }
                              className="g-btn-primary flex-1 py-1 text-xs"
                            >
                              Apply
                            </Link>
                          </div>
                        ) : isHost ? (
                          slotQueue.length > 0 ? (
                            <ul role="list" className="space-y-2 pt-1">
                              {slotQueue.map((app) => {
                                const applicant = state.users.find(
                                  (u) => u.id === app.applicantId
                                );
                                if (!applicant) return null;
                                return (
                                  <li
                                    key={app.id}
                                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-2 text-xs"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex min-w-0 items-center gap-2">
                                        <UserAvatar user={applicant} size="xs" />
                                        <span className="truncate font-medium text-[var(--text)]">
                                          {applicant.name}
                                        </span>
                                      </div>
                                      <a
                                        href={app.proofUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`Proof (${applicant.name})`}
                                        className="font-medium text-[var(--accent)] hover:underline"
                                      >
                                        Proof
                                      </a>
                                    </div>
                                    <p className="line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                                      {app.pitch}
                                    </p>
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleReviewApplication({
                                            applicationId: app.id,
                                            decision: 'ACCEPTED',
                                          })
                                        }
                                        aria-label={`Accept & lock ${applicant.name}`}
                                        className="g-btn-primary min-h-7 px-2.5 py-0.5 text-[11px]"
                                      >
                                        Accept & lock
                                      </button>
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
                                          className="g-btn-secondary min-h-7 px-2.5 py-0.5 text-[11px]"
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
                                        className="g-btn-secondary min-h-7 px-2.5 py-0.5 text-[11px]"
                                      >
                                        Decline
                                      </button>
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <span className="block text-[11px] text-[var(--text-secondary)]">
                              0 submissions
                            </span>
                          )
                        ) : mySlotSub ? (
                          <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface)] px-3 py-2 text-xs">
                            <ApplicationStatusChip status={mySlotSub.status} />
                            <button
                              type="button"
                              onClick={() =>
                                handleWithdrawApplication(mySlotSub.id)
                              }
                              aria-label={`Withdraw — ${slot.roleTitle}`}
                              className="font-medium text-[var(--danger-text)] hover:underline"
                            >
                              Withdraw
                            </button>
                          </div>
                        ) : myLockedSlot || myActiveApp ? (
                          <StatusChip
                            label={myLockedSlot ? 'Locked in pod' : 'Applied'}
                            tone="neutral"
                          />
                        ) : (
                          <div className="space-y-2 pt-0.5">
                            <div>
                              <label
                                htmlFor={urlFieldId}
                                className="block text-[11px] font-medium text-[var(--text)]"
                              >
                                {slot.requiredProofLabel} URL *
                              </label>
                              <input
                                id={urlFieldId}
                                name={`proofUrl_${slot.id}`}
                                type="url"
                                autoCorrect="off"
                                autoCapitalize="none"
                                spellCheck={false}
                                placeholder={placeholderForProof(
                                  slot.requiredProofLabel
                                )}
                                value={proofUrls[slot.id] ?? ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setProofUrls((prev) => ({
                                    ...prev,
                                    [slot.id]: val,
                                  }));
                                  if (slotErrors[slot.id]) {
                                    setSlotErrors((prev) => ({
                                      ...prev,
                                      [slot.id]: '',
                                    }));
                                  }
                                }}
                                className="g-input mt-1 px-2.5 py-1.5 text-xs"
                              />
                            </div>

                            {savedLinks.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {savedLinks.map(({ key, label }) => {
                                  const href = currentUser.links[key];
                                  if (!href) return null;
                                  return (
                                    <button
                                      key={key}
                                      type="button"
                                      onClick={() =>
                                        setProofUrls((prev) => ({
                                          ...prev,
                                          [slot.id]: href,
                                        }))
                                      }
                                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
                                    >
                                      {label}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : null}

                            <div>
                              <div className="flex items-baseline justify-between gap-2">
                                <label
                                  htmlFor={noteFieldId}
                                  className="text-[11px] font-medium text-[var(--text)]"
                                >
                                  Role note *
                                </label>
                                <span className="font-mono-tabular text-[10px] text-[var(--text-muted)]">
                                  {(proofNotes[slot.id] ?? '').trim().length}/
                                  {MAX_PITCH_LENGTH} · min {MIN_PITCH_LENGTH}
                                </span>
                              </div>
                              <input
                                id={noteFieldId}
                                name={`proofNote_${slot.id}`}
                                type="text"
                                maxLength={MAX_PITCH_LENGTH}
                                placeholder="Relevant build & availability..."
                                value={proofNotes[slot.id] ?? ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setProofNotes((prev) => ({
                                    ...prev,
                                    [slot.id]: val,
                                  }));
                                  if (slotErrors[slot.id]) {
                                    setSlotErrors((prev) => ({
                                      ...prev,
                                      [slot.id]: '',
                                    }));
                                  }
                                }}
                                className="g-input mt-1 px-2.5 py-1.5 text-xs"
                              />
                            </div>

                            {slotErrors[slot.id] ? (
                              <p
                                role="alert"
                                className="text-[11px] font-medium text-[var(--danger-text)]"
                              >
                                {slotErrors[slot.id]}
                              </p>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => submitInlineProof(slot)}
                              aria-label={`Submit proof — ${slot.roleTitle}`}
                              className="g-btn-primary w-full py-1.5 text-xs"
                            >
                              <MaterialIcon name="send" size={14} />
                              <span>Submit proof</span>
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] px-6 py-3.5">
              {pod.status === 'VERIFYING' && myLockedSlot ? (
                myLockedSlot.launchConfirmed ? (
                  <StatusChip
                    label="Ready confirmed"
                    tone="ok"
                    icon="check_circle"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleConfirmReady(pod.id)}
                    className="g-btn-primary px-4 py-1.5 text-xs"
                  >
                    <MaterialIcon name="check_circle" size={16} />
                    <span>Confirm Ready</span>
                  </button>
                )
              ) : pod.status === 'LAUNCHED' &&
                myLockedSlot &&
                !myLockedSlot.completionConfirmed ? (
                <button
                  type="button"
                  onClick={() => handleConfirmCompletion(pod.id)}
                  className="g-btn-primary px-4 py-1.5 text-xs"
                >
                  <MaterialIcon name="task_alt" size={16} />
                  <span>Confirm Completed</span>
                </button>
              ) : null}

              {channelUnlocked ? (
                <>
                  <a
                    href={pod.handoffLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="g-btn-ok px-4 py-1.5 text-xs"
                  >
                    <MaterialIcon name="open_in_new" size={15} />
                    <span>{channelLabelForUrl(pod.handoffLink)}</span>
                  </a>
                  <button
                    type="button"
                    onClick={copyChannelUrl}
                    className="g-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <MaterialIcon
                      name={copiedChannel ? 'check' : 'content_copy'}
                      size={14}
                    />
                    <span>{copiedChannel ? 'Copied' : 'Copy link'}</span>
                  </button>
                </>
              ) : (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 text-xs font-medium text-[var(--text-muted)]">
                  <MaterialIcon name="lock" size={14} />
                  <span>Channel locked</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => void closeDialogSmoothly(dialogRef.current)}
                className="g-btn-secondary px-4 py-1.5 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </dialog>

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
          if (!pod) return false;
          const res = handleReleaseSlot({
            podId: pod.id,
            slotId,
            reason,
            promoteApplicationId,
          });
          return res.ok;
        }}
      />
    </>
  );
}
