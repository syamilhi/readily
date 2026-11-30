import type {
  CollaborationMode,
  Competition,
  CompetitionTier,
  CreateCompetitionInput,
  CreatePodInput,
  DomainResult,
  GoalCategory,
  LoginInput,
  OrganizerType,
  Pod,
  ReadilyState,
  RegisterApplicantInput,
  ReleaseReason,
  ReleaseSlotInput,
  ReviewApplicationInput,
  RoleSlot,
  SlotApplication,
  SlotReleaseAudit,
  StudentLinks,
  SubmitProofInput,
  UpdateProfileInput,
  UserProfile,
} from '../types/readily.ts';

export const COMPETITION_TIERS: readonly CompetitionTier[] = [
  'OFFICIAL',
  'COMMUNITY',
];

export const ORGANIZER_TYPES: readonly OrganizerType[] = [
  'COMPANY',
  'NONPROFIT',
  'UNIVERSITY',
];

const CONSUMER_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.id',
  'ymail.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'mail.com',
  'yandex.com',
  'gmx.com',
]);

export function isValidOrganizerEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  const atIdx = trimmed.indexOf('@');
  if (atIdx < 1 || atIdx !== trimmed.lastIndexOf('@')) return false;
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  if (!local || !domain || !domain.includes('.') || domain.length < 4) {
    return false;
  }
  if (/[^a-z0-9.-]/.test(domain) || domain.startsWith('.') || domain.endsWith('.')) {
    return false;
  }
  return !CONSUMER_EMAIL_DOMAINS.has(domain);
}

export function extractDomainHost(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    return trimmed.split('@')[1]?.replace(/^www\./, '') ?? '';
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

export const GOAL_CATEGORIES: readonly GoalCategory[] = [
  'Hackathon',
  'Case Competition',
  'Datathon',
  'Design & Pitch',
  'Other',
];

export const COLLABORATION_MODES: readonly CollaborationMode[] = [
  'Remote',
  'Hybrid',
  'On-Campus',
];

export const RELEASE_REASONS: readonly ReleaseReason[] = [
  'Unresponsive',
  'Missed early check-in',
  'Mutual withdrawal',
];

export const MAX_RECRUIT_WINDOW_DAYS = 28;
export const MIN_SLOTS = 2;
export const MAX_SLOTS = 6;
export const MIN_PITCH_LENGTH = 20;
export const MAX_PITCH_LENGTH = 240;
export const VERIFYING_WINDOW_HOURS = 48;
export const MIN_APPLICANT_SKILLS = 3;
export const MIN_SHIPPED_SUMMARY = 40;
export const MAX_SHIPPED_SUMMARY = 280;
export const MIN_PASSWORD_LENGTH = 8;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function isValidHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.includes('.') &&
      parsed.hostname.length >= 4
    );
  } catch {
    return false;
  }
}

export function isValidProfileProofUrl(raw: string): boolean {
  if (!isValidHttpsUrl(raw)) return false;
  try {
    const parsed = new URL(raw.trim());
    const pathClean = parsed.pathname.replace(/\/+/g, '').trim();
    // For shared platforms (GitHub, Figma, Behance, LinkedIn, Drive), require a profile/file path
    const sharedHosts = [
      'github.com',
      'www.github.com',
      'figma.com',
      'www.figma.com',
      'behance.net',
      'www.behance.net',
      'linkedin.com',
      'www.linkedin.com',
      'drive.google.com',
      'docs.google.com',
    ];
    if (sharedHosts.includes(parsed.hostname.toLowerCase())) {
      return pathClean.length >= 2;
    }
    return true;
  } catch {
    return false;
  }
}

export function isStrongPassword(password: string): boolean {
  return (
    password.length >= MIN_PASSWORD_LENGTH &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password)
  );
}

export function isCampusEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  const atIdx = trimmed.lastIndexOf('@');
  if (atIdx <= 0) return false;
  const domain = trimmed.slice(atIdx + 1);
  return (
    domain.endsWith('.edu') ||
    domain.endsWith('.ac.id') ||
    /\.edu\.[a-z]{2,3}$/.test(domain) ||
    /\.ac\.[a-z]{2,3}$/.test(domain)
  );
}

export function computeReliabilityScore(
  podsCompleted: number,
  ghostFlags: number
): number {
  const resolved = podsCompleted + ghostFlags;
  if (resolved <= 0) return 100;
  const ratioScore = Math.round((podsCompleted / resolved) * 100);
  const penalized = ratioScore - ghostFlags * 5;
  return Math.max(0, Math.min(100, penalized));
}

export function formatCountdown(
  targetISO: string,
  nowMs: number = Date.now()
): { label: string; isExpired: boolean; isUrgent: boolean } {
  const targetMs = Date.parse(targetISO);
  if (Number.isNaN(targetMs)) {
    return { label: '—', isExpired: false, isUrgent: false };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { label: 'Expired', isExpired: true, isUrgent: false };
  }
  const hours = Math.ceil(diff / HOUR_MS);
  if (hours < 48) {
    return { label: `${hours}h left`, isExpired: false, isUrgent: true };
  }
  const days = Math.ceil(diff / DAY_MS);
  return { label: `${days}d left`, isExpired: false, isUrgent: days <= 3 };
}

export function formatShortDate(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(ms));
}

export function canViewGatedChannel(
  pod: Pod,
  slots: RoleSlot[],
  viewerUserId: string
): boolean {
  if (pod.status !== 'LAUNCHED' && pod.status !== 'COMPLETED') {
    return false;
  }
  return slots.some(
    (s) =>
      s.podId === pod.id &&
      s.status === 'LOCKED' &&
      s.lockedUserId === viewerUserId
  );
}

export function canViewMemberContact(
  state: ReadilyState,
  targetUserId: string,
  viewerUserId: string
): boolean {
  if (targetUserId === viewerUserId) return true;
  for (const pod of state.pods) {
    if (pod.status !== 'LAUNCHED' && pod.status !== 'COMPLETED') continue;
    const podSlots = state.slots.filter(
      (s) => s.podId === pod.id && s.status === 'LOCKED'
    );
    const viewerInPod = podSlots.some((s) => s.lockedUserId === viewerUserId);
    const targetInPod = podSlots.some((s) => s.lockedUserId === targetUserId);
    if (viewerInPod && targetInPod) return true;
  }
  return false;
}

export function reconcileExpirations(
  state: ReadilyState,
  nowISO: string = new Date().toISOString()
): ReadilyState {
  const nowMs = Date.parse(nowISO);
  let changed = false;
  const pods = state.pods.map((pod) => {
    if (
      pod.status === 'RECRUITING' &&
      Date.parse(pod.recruitExpiresISO) <= nowMs
    ) {
      changed = true;
      return { ...pod, status: 'EXPIRED' as const };
    }
    return pod;
  });
  return changed ? { ...state, pods } : state;
}

export function createCompetition(
  state: ReadilyState,
  input: CreateCompetitionInput,
  nowISO: string = new Date().toISOString()
): DomainResult<{ competitionId: string }> {
  if (!ORGANIZER_TYPES.includes(input.organizerType)) {
    return { ok: false, error: 'Select a valid organizer type.' };
  }

  const organizerName = input.organizerName.trim();
  if (organizerName.length < 2 || organizerName.length > 60) {
    return {
      ok: false,
      error: 'Enter an organizer name between 2 and 60 characters.',
    };
  }

  const contactName = input.contactName.trim();
  if (contactName.length < 2 || contactName.length > 60) {
    return {
      ok: false,
      error: 'Enter a representative name between 2 and 60 characters.',
    };
  }

  const contactEmail = input.contactEmail.trim().toLowerCase();
  if (!isValidOrganizerEmail(contactEmail)) {
    return {
      ok: false,
      error: 'Use an official organization or institutional email domain.',
    };
  }

  if (!isValidProfileProofUrl(input.verificationProofUrl)) {
    return {
      ok: false,
      error: 'Provide a public https:// announcement or organization proof URL.',
    };
  }

  if (!input.acceptedDeclaration) {
    return {
      ok: false,
      error: 'Confirm organizer representation before publishing.',
    };
  }

  const title = input.title.trim();
  if (title.length < 4 || title.length > 80) {
    return {
      ok: false,
      error: 'Enter a competition title between 4 and 80 characters.',
    };
  }

  const tier = input.tier ?? 'OFFICIAL';
  if (!COMPETITION_TIERS.includes(tier)) {
    return { ok: false, error: 'Select a valid listing tier.' };
  }

  if (!GOAL_CATEGORIES.includes(input.category)) {
    return { ok: false, error: 'Select a valid competition category.' };
  }

  const summary = input.summary.trim();
  if (summary.length < 12 || summary.length > 240) {
    return {
      ok: false,
      error: 'Enter a competition summary between 12 and 240 characters.',
    };
  }

  if (
    !Number.isInteger(input.minTeamSize) ||
    !Number.isInteger(input.maxTeamSize) ||
    input.minTeamSize < MIN_SLOTS ||
    input.maxTeamSize > MAX_SLOTS ||
    input.minTeamSize > input.maxTeamSize
  ) {
    return {
      ok: false,
      error: `Team size must be between ${MIN_SLOTS} and ${MAX_SLOTS} members.`,
    };
  }

  const nowMs = Date.parse(nowISO);
  const regMs = Date.parse(input.registrationDeadlineISO);
  const subMs = Date.parse(input.submissionDeadlineISO);
  if (Number.isNaN(regMs) || regMs <= nowMs) {
    return {
      ok: false,
      error: 'Registration deadline must be a future date.',
    };
  }
  if (Number.isNaN(subMs) || subMs < regMs) {
    return {
      ok: false,
      error: 'Submission deadline must be on or after registration close.',
    };
  }

  if (!isValidHttpsUrl(input.officialUrl)) {
    return {
      ok: false,
      error: 'Enter a valid https:// official competition or info URL.',
    };
  }

  let flyerImageUrl: string | undefined;
  if (input.flyerImageUrl && input.flyerImageUrl.trim()) {
    const rawFlyer = input.flyerImageUrl.trim();
    if (rawFlyer.startsWith('data:image/') || isValidHttpsUrl(rawFlyer)) {
      flyerImageUrl = rawFlyer;
    } else {
      return {
        ok: false,
        error: 'Flyer must be an uploaded image or valid https:// URL.',
      };
    }
  }

  const competitionId = makeId('comp');
  const variant = (((state.competitions.length % 5) + 1) as
    | 1
    | 2
    | 3
    | 4
    | 5);

  const newCompetition: Competition = {
    id: competitionId,
    title,
    organizerName,
    organizerType: input.organizerType,
    contactName,
    contactEmail,
    verificationProofUrl: input.verificationProofUrl.trim(),
    tier,
    category: input.category,
    summary,
    mode: input.mode,
    scopeLabel: input.scopeLabel.trim() || 'Open · University',
    minTeamSize: input.minTeamSize,
    maxTeamSize: input.maxTeamSize,
    registrationDeadlineISO: new Date(regMs).toISOString(),
    submissionDeadlineISO: new Date(subMs).toISOString(),
    officialUrl: input.officialUrl.trim(),
    flyerImageUrl,
    flyerVariant: variant,
    createdByUserId: input.createdByUserId ?? null,
    createdAtISO: nowISO,
  };

  return {
    ok: true,
    data: { competitionId },
    state: {
      ...state,
      competitions: [newCompetition, ...state.competitions],
    },
  };
}

export function createPod(
  state: ReadilyState,
  input: CreatePodInput,
  nowISO: string = new Date().toISOString()
): DomainResult<{ podId: string }> {
  const host = state.users.find((u) => u.id === input.hostId);
  if (!host) return { ok: false, error: 'Host profile not found.' };

  let linkedComp: Competition | undefined;
  if (input.competitionId) {
    linkedComp = state.competitions.find((c) => c.id === input.competitionId);
    if (!linkedComp) {
      return { ok: false, error: 'Selected competition not found.' };
    }
  }

  const title = input.title.trim();
  if (title.length < 4 || title.length > 90) {
    return { ok: false, error: 'Enter a pod title between 4 and 90 characters.' };
  }

  const goalSummary = input.goalSummary.trim();
  if (goalSummary.length < 12 || goalSummary.length > 260) {
    return {
      ok: false,
      error: 'Enter a concise goal summary between 12 and 260 characters.',
    };
  }

  const hostRoleTitle = input.hostRoleTitle.trim();
  if (hostRoleTitle.length < 2) {
    return { ok: false, error: 'Enter your locked Slot 1 role title.' };
  }

  const minAllowed = linkedComp ? linkedComp.minTeamSize : MIN_SLOTS;
  const maxAllowed = linkedComp ? linkedComp.maxTeamSize : MAX_SLOTS;
  const totalSlots = 1 + input.openSlots.length;
  if (totalSlots < minAllowed || totalSlots > maxAllowed) {
    return {
      ok: false,
      error: `Pods for this competition require ${minAllowed}–${maxAllowed} role slots.`,
    };
  }

  for (let i = 0; i < input.openSlots.length; i++) {
    const slot = input.openSlots[i];
    if (!slot.roleTitle.trim() || !slot.requiredProofLabel.trim()) {
      return {
        ok: false,
        error: `Complete role title and required proof for Slot ${i + 2}.`,
      };
    }
  }

  const effectiveCategory = linkedComp ? linkedComp.category : input.goalCategory;
  if (!GOAL_CATEGORIES.includes(effectiveCategory)) {
    return {
      ok: false,
      error: 'Select a valid competition category.',
    };
  }

  if (
    !Number.isInteger(input.recruitWindowDays) ||
    input.recruitWindowDays < 1 ||
    input.recruitWindowDays > MAX_RECRUIT_WINDOW_DAYS
  ) {
    return {
      ok: false,
      error: `Recruitment window must be between 1 and ${MAX_RECRUIT_WINDOW_DAYS} days.`,
    };
  }

  if (!isValidHttpsUrl(input.handoffLink)) {
    return {
      ok: false,
      error: 'Enter a valid https:// external channel URL.',
    };
  }

  const nowMs = Date.parse(nowISO);
  const recruitExpiresMs = nowMs + input.recruitWindowDays * DAY_MS;
  const rawDeadlineISO =
    input.deadlineISO || linkedComp?.submissionDeadlineISO || '';
  const deadlineMs = Date.parse(rawDeadlineISO);
  if (Number.isNaN(deadlineMs) || deadlineMs <= nowMs) {
    return { ok: false, error: 'Target deadline must be a future date.' };
  }
  const effectiveRecruitMs = Math.min(recruitExpiresMs, deadlineMs);

  const podId = makeId('pod');
  const newPod: Pod = {
    id: podId,
    competitionId: linkedComp ? linkedComp.id : null,
    title,
    goalSummary,
    goalCategory: effectiveCategory,
    eventTag: linkedComp
      ? linkedComp.title
      : input.eventTag.trim() || effectiveCategory,
    hostId: input.hostId,
    mode: linkedComp ? linkedComp.mode : input.mode,
    commitment: input.commitment.trim() || '10 hrs/wk',
    createdAtISO: nowISO,
    recruitExpiresISO: new Date(effectiveRecruitMs).toISOString(),
    verifyingExpiresISO: null,
    deadlineISO: new Date(deadlineMs).toISOString(),
    status: 'RECRUITING',
    handoffLink: input.handoffLink.trim(),
  };

  const hostSlot: RoleSlot = {
    id: `${podId}-slot-1`,
    podId,
    roleTitle: hostRoleTitle,
    requiredProofLabel: input.hostProofLabel.trim() || 'Verified Profile',
    status: 'LOCKED',
    lockedUserId: input.hostId,
    isHostSlot: true,
    launchConfirmed: false,
    completionConfirmed: false,
  };

  const openRoleSlots: RoleSlot[] = input.openSlots.map((draft, idx) => ({
    id: `${podId}-slot-${idx + 2}`,
    podId,
    roleTitle: draft.roleTitle.trim(),
    requiredProofLabel: draft.requiredProofLabel.trim(),
    status: 'OPEN',
    lockedUserId: null,
    isHostSlot: false,
    launchConfirmed: false,
    completionConfirmed: false,
  }));

  return {
    ok: true,
    data: { podId },
    state: {
      ...state,
      pods: [newPod, ...state.pods],
      slots: [...state.slots, hostSlot, ...openRoleSlots],
    },
  };
}

export function submitProofApplication(
  state: ReadilyState,
  input: SubmitProofInput,
  nowISO: string = new Date().toISOString()
): DomainResult<{ applicationId: string }> {
  const reconciled = reconcileExpirations(state, nowISO);
  const pod = reconciled.pods.find((p) => p.id === input.podId);
  if (!pod) return { ok: false, error: 'Pod not found.' };
  if (pod.status !== 'RECRUITING') {
    return { ok: false, error: 'Pod is no longer recruiting.' };
  }
  if (pod.hostId === input.applicantId) {
    return { ok: false, error: 'Host already occupies Slot 1.' };
  }

  const slot = reconciled.slots.find(
    (s) => s.id === input.slotId && s.podId === pod.id
  );
  if (!slot || slot.status !== 'OPEN') {
    return { ok: false, error: 'Selected role slot is not open.' };
  }

  const alreadyLockedInPod = reconciled.slots.some(
    (s) => s.podId === pod.id && s.lockedUserId === input.applicantId
  );
  if (alreadyLockedInPod) {
    return { ok: false, error: 'You already hold a locked slot in this pod.' };
  }

  const existingActiveApp = reconciled.applications.find(
    (a) =>
      a.podId === pod.id &&
      a.applicantId === input.applicantId &&
      (a.status === 'PENDING' || a.status === 'BACKUP' || a.status === 'ACCEPTED')
  );
  if (existingActiveApp) {
    return {
      ok: false,
      error: 'You already have an active submission in this pod.',
    };
  }

  if (!isValidHttpsUrl(input.proofUrl)) {
    return {
      ok: false,
      error: 'Attach a valid https:// proof URL.',
    };
  }

  const pitch = input.pitch.trim();
  if (pitch.length < MIN_PITCH_LENGTH || pitch.length > MAX_PITCH_LENGTH) {
    return {
      ok: false,
      error: `Role note must be between ${MIN_PITCH_LENGTH} and ${MAX_PITCH_LENGTH} characters.`,
    };
  }

  const applicationId = makeId('app');
  const newApp: SlotApplication = {
    id: applicationId,
    podId: pod.id,
    slotId: slot.id,
    applicantId: input.applicantId,
    proofUrl: input.proofUrl.trim(),
    pitch,
    status: 'PENDING',
    submittedAtISO: nowISO,
  };

  return {
    ok: true,
    data: { applicationId },
    state: {
      ...reconciled,
      applications: [newApp, ...reconciled.applications],
    },
  };
}

export function withdrawApplication(
  state: ReadilyState,
  applicationId: string,
  actorUserId: string
): DomainResult {
  const app = state.applications.find((a) => a.id === applicationId);
  if (!app) return { ok: false, error: 'Submission not found.' };
  if (app.applicantId !== actorUserId) {
    return { ok: false, error: 'Only the applicant can withdraw this submission.' };
  }
  if (app.status !== 'PENDING' && app.status !== 'BACKUP') {
    return { ok: false, error: 'Only pending or backup submissions can be withdrawn.' };
  }

  return {
    ok: true,
    data: undefined,
    state: {
      ...state,
      applications: state.applications.map((a) =>
        a.id === applicationId ? { ...a, status: 'WITHDRAWN' } : a
      ),
    },
  };
}

export function reviewApplication(
  state: ReadilyState,
  input: ReviewApplicationInput,
  nowISO: string = new Date().toISOString()
): DomainResult {
  const app = state.applications.find((a) => a.id === input.applicationId);
  if (!app) return { ok: false, error: 'Application not found.' };

  const pod = state.pods.find((p) => p.id === app.podId);
  if (!pod) return { ok: false, error: 'Pod not found.' };
  if (pod.hostId !== input.actorUserId) {
    return { ok: false, error: 'Only the Pod Host can review applications.' };
  }

  const slot = state.slots.find((s) => s.id === app.slotId);
  if (!slot) return { ok: false, error: 'Role slot not found.' };

  if (input.decision === 'ACCEPTED') {
    if (pod.status !== 'RECRUITING') {
      return {
        ok: false,
        error: 'Can only accept into an open slot while recruiting.',
      };
    }
    if (slot.status !== 'OPEN') {
      return { ok: false, error: 'Slot is already locked.' };
    }
    const alreadyLockedElsewhere = state.slots.some(
      (s) => s.podId === pod.id && s.lockedUserId === app.applicantId
    );
    if (alreadyLockedElsewhere) {
      return {
        ok: false,
        error: 'Applicant is already locked in another slot of this pod.',
      };
    }

    const updatedSlots = state.slots.map((s) =>
      s.id === slot.id
        ? {
            ...s,
            status: 'LOCKED' as const,
            lockedUserId: app.applicantId,
            launchConfirmed: false,
            completionConfirmed: false,
          }
        : s
    );

    const updatedApplications = state.applications.map((a) => {
      if (a.id === app.id) return { ...a, status: 'ACCEPTED' as const };
      // Queue other pending applicants on this newly locked slot as Backup automatically so they aren't lost
      if (a.slotId === slot.id && a.status === 'PENDING') {
        return { ...a, status: 'BACKUP' as const };
      }
      return a;
    });

    const podSlots = updatedSlots.filter((s) => s.podId === pod.id);
    const allLocked = podSlots.every((s) => s.status === 'LOCKED');
    const verifyingExpiresISO = allLocked
      ? new Date(Date.parse(nowISO) + VERIFYING_WINDOW_HOURS * HOUR_MS).toISOString()
      : null;

    const updatedPods = state.pods.map((p) =>
      p.id === pod.id
        ? {
            ...p,
            status: allLocked ? ('VERIFYING' as const) : p.status,
            verifyingExpiresISO,
          }
        : p
    );

    return {
      ok: true,
      data: undefined,
      state: {
        ...state,
        pods: updatedPods,
        slots: updatedSlots,
        applications: updatedApplications,
      },
    };
  }

  // BACKUP or DECLINED
  if (app.status === 'ACCEPTED') {
    return {
      ok: false,
      error: 'Use Release slot to remove an already locked member.',
    };
  }

  return {
    ok: true,
    data: undefined,
    state: {
      ...state,
      applications: state.applications.map((a) =>
        a.id === app.id ? { ...a, status: input.decision } : a
      ),
    },
  };
}

export function confirmLaunchReady(
  state: ReadilyState,
  podId: string,
  actorUserId: string
): DomainResult<{ launchedNow: boolean }> {
  const pod = state.pods.find((p) => p.id === podId);
  if (!pod) return { ok: false, error: 'Pod not found.' };
  if (pod.status !== 'VERIFYING') {
    return { ok: false, error: 'Pod is not awaiting readiness confirmation.' };
  }

  const memberSlot = state.slots.find(
    (s) =>
      s.podId === pod.id &&
      s.status === 'LOCKED' &&
      s.lockedUserId === actorUserId
  );
  if (!memberSlot) {
    return { ok: false, error: 'Only locked members can confirm readiness.' };
  }
  if (memberSlot.launchConfirmed) {
    return { ok: true, data: { launchedNow: false }, state };
  }

  const updatedSlots = state.slots.map((s) =>
    s.id === memberSlot.id ? { ...s, launchConfirmed: true } : s
  );

  const podSlots = updatedSlots.filter((s) => s.podId === pod.id);
  const allConfirmed = podSlots.every(
    (s) => s.status === 'LOCKED' && s.launchConfirmed
  );

  if (!allConfirmed) {
    return {
      ok: true,
      data: { launchedNow: false },
      state: {
        ...state,
        slots: updatedSlots,
      },
    };
  }

  // Check if this is the Pod's initial launch vs. a re-verification after a backup swap:
  // Increment podsLaunched only for members who haven't been counted on a prior launch, or track via audit:
  // Specifically: if there are releaseAudits on this pod where promotedUserId === memberId, only the newly promoted backup is launching into this pod for the first time; if zero releaseAudits, all members launch for the first time!
  const priorAudits = state.releaseAudits.filter((a) => a.podId === pod.id);
  const newlyLaunchingIds = new Set<string>();
  if (priorAudits.length === 0) {
    for (const s of podSlots) {
      if (s.lockedUserId) newlyLaunchingIds.add(s.lockedUserId);
    }
  } else {
    const latestAudit = priorAudits[0];
    if (latestAudit?.promotedUserId) {
      newlyLaunchingIds.add(latestAudit.promotedUserId);
    }
  }

  const updatedUsers = state.users.map((u) =>
    newlyLaunchingIds.has(u.id)
      ? {
          ...u,
          reliability: {
            ...u.reliability,
            podsLaunched: u.reliability.podsLaunched + 1,
          },
        }
      : u
  );

  const updatedPods = state.pods.map((p) =>
    p.id === pod.id
      ? {
          ...p,
          status: 'LAUNCHED' as const,
          verifyingExpiresISO: null,
        }
      : p
  );

  return {
    ok: true,
    data: { launchedNow: true },
    state: {
      ...state,
      users: updatedUsers,
      pods: updatedPods,
      slots: updatedSlots,
    },
  };
}

export function releaseSlot(
  state: ReadilyState,
  input: ReleaseSlotInput,
  nowISO: string = new Date().toISOString()
): DomainResult {
  const pod = state.pods.find((p) => p.id === input.podId);
  if (!pod) return { ok: false, error: 'Pod not found.' };
  if (pod.hostId !== input.actorUserId) {
    return { ok: false, error: 'Only the Pod Host can release a slot.' };
  }
  if (
    pod.status !== 'RECRUITING' &&
    pod.status !== 'VERIFYING' &&
    pod.status !== 'LAUNCHED'
  ) {
    return { ok: false, error: 'Cannot release slots on a closed pod.' };
  }

  const slot = state.slots.find(
    (s) => s.id === input.slotId && s.podId === pod.id
  );
  if (!slot || slot.status !== 'LOCKED' || !slot.lockedUserId) {
    return { ok: false, error: 'Slot is not currently locked.' };
  }
  if (slot.isHostSlot) {
    return { ok: false, error: 'Host Slot 1 cannot be released.' };
  }
  if (slot.completionConfirmed) {
    return {
      ok: false,
      error: 'Cannot release a member who already confirmed completion.',
    };
  }

  const releasedUserId = slot.lockedUserId;
  let promotedApp: SlotApplication | undefined;

  if (input.promoteApplicationId) {
    promotedApp = state.applications.find(
      (a) =>
        a.id === input.promoteApplicationId &&
        a.slotId === slot.id &&
        (a.status === 'BACKUP' || a.status === 'PENDING')
    );
    if (!promotedApp) {
      return { ok: false, error: 'Selected backup candidate is unavailable.' };
    }
    const alreadyInPod = state.slots.some(
      (s) =>
        s.podId === pod.id &&
        s.id !== slot.id &&
        s.lockedUserId === promotedApp!.applicantId
    );
    if (alreadyInPod) {
      return {
        ok: false,
        error: 'Backup candidate already occupies another slot in this pod.',
      };
    }
  }

  const promotedUserId = promotedApp ? promotedApp.applicantId : null;

  const auditEntry: SlotReleaseAudit = {
    id: makeId('audit'),
    podId: pod.id,
    slotId: slot.id,
    releasedUserId,
    releasedByHostId: input.actorUserId,
    reason: input.reason,
    promotedUserId,
    timestampISO: nowISO,
  };

  const addsGhostFlag = input.reason !== 'Mutual withdrawal';
  const updatedUsers = state.users.map((u) => {
    if (u.id !== releasedUserId || !addsGhostFlag) return u;
    const nextFlags = u.reliability.ghostFlags + 1;
    return {
      ...u,
      reliability: {
        ...u.reliability,
        ghostFlags: nextFlags,
        score: computeReliabilityScore(u.reliability.podsCompleted, nextFlags),
      },
    };
  });

  const updatedApplications = state.applications.map((a) => {
    if (
      a.slotId === slot.id &&
      a.applicantId === releasedUserId &&
      a.status === 'ACCEPTED'
    ) {
      return { ...a, status: 'DECLINED' as const };
    }
    if (promotedApp && a.id === promotedApp.id) {
      return { ...a, status: 'ACCEPTED' as const };
    }
    return a;
  });

  const updatedSlots = state.slots.map((s) => {
    if (s.id !== slot.id) return s;
    if (promotedUserId) {
      return {
        ...s,
        status: 'LOCKED' as const,
        lockedUserId: promotedUserId,
        launchConfirmed: false,
        completionConfirmed: false,
      };
    }
    return {
      ...s,
      status: 'OPEN' as const,
      lockedUserId: null,
      launchConfirmed: false,
      completionConfirmed: false,
    };
  });

  const podSlots = updatedSlots.filter((s) => s.podId === pod.id);
  const allLocked = podSlots.every((s) => s.status === 'LOCKED');
  const nowMs = Date.parse(nowISO);

  const updatedPods = state.pods.map((p) => {
    if (p.id !== pod.id) return p;
    if (allLocked) {
      return {
        ...p,
        status: 'VERIFYING' as const,
        verifyingExpiresISO: new Date(
          nowMs + VERIFYING_WINDOW_HOURS * HOUR_MS
        ).toISOString(),
      };
    }
    // Reopening a slot returns the pod to RECRUITING; ensure at least 7 days before deadline if window had elapsed
    const existingRecruitMs = Date.parse(p.recruitExpiresISO);
    const deadlineMs = Date.parse(p.deadlineISO);
    const reopenedRecruitMs =
      existingRecruitMs > nowMs
        ? existingRecruitMs
        : Math.min(nowMs + 7 * DAY_MS, Math.max(nowMs + DAY_MS, deadlineMs));
    return {
      ...p,
      status: 'RECRUITING' as const,
      verifyingExpiresISO: null,
      recruitExpiresISO: new Date(reopenedRecruitMs).toISOString(),
    };
  });

  return {
    ok: true,
    data: undefined,
    state: {
      ...state,
      users: updatedUsers,
      pods: updatedPods,
      slots: updatedSlots,
      applications: updatedApplications,
      releaseAudits: [auditEntry, ...state.releaseAudits],
    },
  };
}

export function confirmCompletion(
  state: ReadilyState,
  podId: string,
  actorUserId: string
): DomainResult<{ completedNow: boolean }> {
  const pod = state.pods.find((p) => p.id === podId);
  if (!pod) return { ok: false, error: 'Pod not found.' };
  if (pod.status !== 'LAUNCHED') {
    return {
      ok: false,
      error: 'Only launched pods can confirm completion.',
    };
  }

  const memberSlot = state.slots.find(
    (s) =>
      s.podId === pod.id &&
      s.status === 'LOCKED' &&
      s.lockedUserId === actorUserId
  );
  if (!memberSlot) {
    return { ok: false, error: 'Only locked teammates can confirm completion.' };
  }
  if (memberSlot.completionConfirmed) {
    return { ok: true, data: { completedNow: false }, state };
  }

  const updatedSlots = state.slots.map((s) =>
    s.id === memberSlot.id ? { ...s, completionConfirmed: true } : s
  );

  const podSlots = updatedSlots.filter((s) => s.podId === pod.id);
  const allCompleted = podSlots.every(
    (s) => s.status === 'LOCKED' && s.completionConfirmed
  );

  if (!allCompleted) {
    return {
      ok: true,
      data: { completedNow: false },
      state: {
        ...state,
        slots: updatedSlots,
      },
    };
  }

  const lockedMemberIds = new Set(
    podSlots.map((s) => s.lockedUserId).filter((id): id is string => Boolean(id))
  );

  const updatedUsers = state.users.map((u) => {
    if (!lockedMemberIds.has(u.id)) return u;
    const nextCompleted = u.reliability.podsCompleted + 1;
    return {
      ...u,
      reliability: {
        ...u.reliability,
        podsCompleted: nextCompleted,
        score: computeReliabilityScore(nextCompleted, u.reliability.ghostFlags),
      },
    };
  });

  const updatedPods = state.pods.map((p) =>
    p.id === pod.id ? { ...p, status: 'COMPLETED' as const } : p
  );

  return {
    ok: true,
    data: { completedNow: true },
    state: {
      ...state,
      users: updatedUsers,
      pods: updatedPods,
      slots: updatedSlots,
    },
  };
}

export function updateUserProfile(
  state: ReadilyState,
  input: UpdateProfileInput
): DomainResult {
  const existing = state.users.find((u) => u.id === input.userId);
  if (!existing) return { ok: false, error: 'User profile not found.' };

  const name = input.name.trim();
  if (name.length < 2) {
    return { ok: false, error: 'Enter your full name.' };
  }

  const campusEmail = input.campusEmail.trim();
  if (!campusEmail.includes('@') || !campusEmail.includes('.')) {
    return { ok: false, error: 'Enter a valid email address.' };
  }

  const cleanedLinks: StudentLinks = {};
  const linkKeys: (keyof StudentLinks)[] = [
    'github',
    'figma',
    'behance',
    'linkedin',
    'portfolio',
    'resume',
  ];
  for (const key of linkKeys) {
    const hasKey = Object.prototype.hasOwnProperty.call(input.links, key);
    const raw = hasKey ? input.links[key]?.trim() : existing.links[key]?.trim();
    if (!raw) continue;
    if (!isValidHttpsUrl(raw)) {
      return {
        ok: false,
        error: `Enter a valid https:// URL for ${key}.`,
      };
    }
    cleanedLinks[key] = raw;
  }

  const nextShippedSummary =
    input.shippedSummary !== undefined
      ? input.shippedSummary.trim() || undefined
      : existing.shippedSummary;
  if (
    nextShippedSummary &&
    nextShippedSummary.length > MAX_SHIPPED_SUMMARY
  ) {
    return {
      ok: false,
      error: `Shipped summary cannot exceed ${MAX_SHIPPED_SUMMARY} characters.`,
    };
  }

  const nextStudentId =
    input.studentId !== undefined
      ? input.studentId.trim() || undefined
      : existing.studentId;
  const nextPreferredMode =
    input.preferredMode !== undefined &&
    COLLABORATION_MODES.includes(input.preferredMode)
      ? input.preferredMode
      : existing.preferredMode;

  const semester = Math.max(1, Math.min(14, Math.round(input.semester || 1)));
  const skills = input.skills
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);

  return {
    ok: true,
    data: undefined,
    state: {
      ...state,
      users: state.users.map((u) =>
        u.id === input.userId
          ? {
              ...u,
              name,
              campusEmail,
              isCampusVerified: isCampusEmail(campusEmail),
              university: input.university.trim() || u.university,
              major: input.major.trim() || u.major,
              semester,
              studentId: nextStudentId,
              primaryRole: input.primaryRole.trim() || u.primaryRole,
              skills: skills.length > 0 ? skills : u.skills,
              weeklyHours: input.weeklyHours.trim() || u.weeklyHours,
              preferredMode: nextPreferredMode,
              shippedSummary: nextShippedSummary,
              links: cleanedLinks,
              contactHandle: input.contactHandle.trim() || u.contactHandle,
            }
          : u
      ),
    },
  };
}

export function switchUser(
  state: ReadilyState,
  userId: string
): DomainResult {
  if (!state.users.some((u) => u.id === userId)) {
    return { ok: false, error: 'Selected user not found.' };
  }
  return {
    ok: true,
    data: undefined,
    state: {
      ...state,
      currentUserId: userId,
      isAuthenticated: true,
    },
  };
}

export function signOutUser(state: ReadilyState): DomainResult {
  return {
    ok: true,
    data: undefined,
    state: {
      ...state,
      isAuthenticated: false,
    },
  };
}

export function authenticateUser(
  state: ReadilyState,
  input: LoginInput
): DomainResult<{ userId: string }> {
  const email = input.email.trim().toLowerCase();
  if (!email) {
    return { ok: false, error: 'Enter your campus email address.' };
  }
  if (!input.password) {
    return { ok: false, error: 'Enter your password.' };
  }

  const matchedUser = state.users.find(
    (u) => u.campusEmail.toLowerCase() === email
  );
  if (!matchedUser) {
    return { ok: false, error: 'No verified account matches this email.' };
  }

  const storedSecret = state.credentials?.[email];
  if (storedSecret && storedSecret !== input.password) {
    return { ok: false, error: 'Incorrect password for this account.' };
  }
  if (!storedSecret && input.password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: 'Incorrect password for this account.' };
  }

  return {
    ok: true,
    data: { userId: matchedUser.id },
    state: {
      ...state,
      currentUserId: matchedUser.id,
      isAuthenticated: true,
    },
  };
}

export function registerApplicant(
  state: ReadilyState,
  input: RegisterApplicantInput
): DomainResult<{ userId: string }> {
  const name = input.name.trim();
  if (name.length < 3 || !/\p{L}/u.test(name)) {
    return { ok: false, error: 'Enter your full legal or academic name.' };
  }

  const email = input.campusEmail.trim().toLowerCase();
  if (!isCampusEmail(email)) {
    return {
      ok: false,
      error: 'Registration requires an institutional campus email (.edu / .ac.id).',
    };
  }

  const duplicate = state.users.some(
    (u) => u.campusEmail.toLowerCase() === email
  );
  if (duplicate) {
    return { ok: false, error: 'An account with this campus email already exists.' };
  }

  if (input.emailOtpVerified === false) {
    return {
      ok: false,
      error: 'Verify your institutional email OTP code first.',
    };
  }

  if (!isStrongPassword(input.password)) {
    return {
      ok: false,
      error: 'Password must be 8+ characters with at least one letter and number.',
    };
  }

  if (
    input.confirmPassword !== undefined &&
    input.confirmPassword !== input.password
  ) {
    return {
      ok: false,
      error: 'Passwords do not match.',
    };
  }

  const university = input.university.trim();
  const major = input.major.trim();
  const studentId = input.studentId.trim();
  if (university.length < 2 || major.length < 2) {
    return { ok: false, error: 'Complete your university and major.' };
  }
  if (studentId.length < 4 || studentId.length > 24) {
    return { ok: false, error: 'Enter a valid academic Student ID (4–24 chars).' };
  }

  const semester = Math.round(input.semester);
  if (!Number.isFinite(semester) || semester < 1 || semester > 14) {
    return { ok: false, error: 'Semester must be between 1 and 14.' };
  }

  const primaryRole = input.primaryRole?.trim() || 'Student Builder';

  const uniqueSkills = Array.from(
    new Set((input.skills ?? []).map((s) => s.trim()).filter(Boolean))
  ).slice(0, 10);

  const cleanedLinks: StudentLinks = {};
  const linkKeys: (keyof StudentLinks)[] = [
    'github',
    'figma',
    'behance',
    'portfolio',
    'linkedin',
    'resume',
  ];
  for (const key of linkKeys) {
    const raw = input.links?.[key]?.trim();
    if (!raw) continue;
    if (!isValidProfileProofUrl(raw)) {
      return {
        ok: false,
        error: `Enter a complete https:// profile or file URL for ${key}.`,
      };
    }
    cleanedLinks[key] = raw;
  }

  const rawShipped = input.shippedSummary?.trim() ?? '';
  if (rawShipped.length > MAX_SHIPPED_SUMMARY) {
    return {
      ok: false,
      error: `Shipped work summary must be ${MAX_SHIPPED_SUMMARY} characters or fewer.`,
    };
  }
  const shippedSummary = rawShipped || undefined;

  const weeklyHours = input.weeklyHours?.trim() ?? '';
  const contactHandle = input.contactHandle?.trim() ?? '';

  const userId = makeId('u');
  const newUser: UserProfile = {
    id: userId,
    name,
    campusEmail: email,
    isCampusVerified: true,
    university,
    major,
    semester,
    studentId,
    primaryRole,
    skills: uniqueSkills,
    weeklyHours,
    preferredMode: input.preferredMode,
    shippedSummary,
    links: cleanedLinks,
    contactHandle,
    reliability: {
      score: 100,
      podsLaunched: 0,
      podsCompleted: 0,
      ghostFlags: 0,
    },
  };

  return {
    ok: true,
    data: { userId },
    state: {
      ...state,
      currentUserId: userId,
      isAuthenticated: true,
      credentials: {
        ...(state.credentials ?? {}),
        [email]: input.password,
      },
      users: [newUser, ...state.users],
    },
  };
}
