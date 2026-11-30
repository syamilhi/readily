export type GoalCategory =
  | 'Hackathon'
  | 'Case Competition'
  | 'Datathon'
  | 'Design & Pitch'
  | 'Other';

export type CollaborationMode = 'Remote' | 'Hybrid' | 'On-Campus';

export type PodStatus =
  | 'RECRUITING'
  | 'VERIFYING'
  | 'LAUNCHED'
  | 'COMPLETED'
  | 'EXPIRED';

export type SlotStatus = 'OPEN' | 'LOCKED';

export type ApplicationStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'BACKUP'
  | 'DECLINED'
  | 'WITHDRAWN';

export type ReleaseReason =
  | 'Unresponsive'
  | 'Missed early check-in'
  | 'Mutual withdrawal';

export interface StudentLinks {
  github?: string;
  figma?: string;
  behance?: string;
  linkedin?: string;
  portfolio?: string;
  resume?: string;
}

export interface ReliabilityLedger {
  score: number;
  podsLaunched: number;
  podsCompleted: number;
  ghostFlags: number;
}

export interface UserProfile {
  id: string;
  name: string;
  campusEmail: string;
  isCampusVerified: boolean;
  university: string;
  major: string;
  semester: number;
  primaryRole: string;
  skills: string[];
  weeklyHours: string;
  links: StudentLinks;
  contactHandle: string;
  studentId?: string;
  shippedSummary?: string;
  preferredMode?: CollaborationMode;
  reliability: ReliabilityLedger;
}

export type CompetitionTier = 'OFFICIAL' | 'COMMUNITY';

export type OrganizerType = 'COMPANY' | 'NONPROFIT' | 'UNIVERSITY';

export interface Competition {
  id: string;
  title: string;
  organizerName: string;
  organizerType?: OrganizerType;
  contactName?: string;
  contactEmail?: string;
  verificationProofUrl?: string;
  tier: CompetitionTier;
  category: GoalCategory;
  summary: string;
  mode: CollaborationMode;
  scopeLabel: string;
  minTeamSize: number;
  maxTeamSize: number;
  registrationDeadlineISO: string;
  submissionDeadlineISO: string;
  officialUrl: string;
  flyerImageUrl?: string;
  flyerVariant: 1 | 2 | 3 | 4 | 5;
  createdByUserId: string | null;
  createdAtISO: string;
}

export interface Pod {
  id: string;
  competitionId: string | null;
  title: string;
  goalSummary: string;
  goalCategory: GoalCategory;
  eventTag: string;
  hostId: string;
  mode: CollaborationMode;
  commitment: string;
  createdAtISO: string;
  recruitExpiresISO: string;
  verifyingExpiresISO: string | null;
  deadlineISO: string;
  status: PodStatus;
  handoffLink: string;
}

export interface RoleSlot {
  id: string;
  podId: string;
  roleTitle: string;
  requiredProofLabel: string;
  status: SlotStatus;
  lockedUserId: string | null;
  isHostSlot: boolean;
  launchConfirmed: boolean;
  completionConfirmed: boolean;
}

export interface SlotApplication {
  id: string;
  podId: string;
  slotId: string;
  applicantId: string;
  proofUrl: string;
  pitch: string;
  status: ApplicationStatus;
  submittedAtISO: string;
}

export interface SlotReleaseAudit {
  id: string;
  podId: string;
  slotId: string;
  releasedUserId: string;
  releasedByHostId: string;
  reason: ReleaseReason;
  promotedUserId: string | null;
  timestampISO: string;
}

export interface ReadilyState {
  currentUserId: string;
  isAuthenticated?: boolean;
  credentials?: Record<string, string>;
  users: UserProfile[];
  competitions: Competition[];
  pods: Pod[];
  slots: RoleSlot[];
  applications: SlotApplication[];
  releaseAudits: SlotReleaseAudit[];
}

export interface CreateCompetitionInput {
  createdByUserId?: string | null;
  title: string;
  organizerName: string;
  organizerType: OrganizerType;
  contactName: string;
  contactEmail: string;
  verificationProofUrl: string;
  acceptedDeclaration: boolean;
  tier?: CompetitionTier;
  category: GoalCategory;
  summary: string;
  mode: CollaborationMode;
  scopeLabel: string;
  minTeamSize: number;
  maxTeamSize: number;
  registrationDeadlineISO: string;
  submissionDeadlineISO: string;
  officialUrl: string;
  flyerImageUrl?: string;
}

export interface OpenSlotDraft {
  roleTitle: string;
  requiredProofLabel: string;
}

export interface CreatePodInput {
  competitionId?: string | null;
  hostId: string;
  hostRoleTitle: string;
  hostProofLabel: string;
  title: string;
  goalSummary: string;
  goalCategory: GoalCategory;
  eventTag: string;
  mode: CollaborationMode;
  commitment: string;
  recruitWindowDays: number;
  deadlineISO: string;
  handoffLink: string;
  openSlots: OpenSlotDraft[];
}

export interface SubmitProofInput {
  podId: string;
  slotId: string;
  applicantId: string;
  proofUrl: string;
  pitch: string;
}

export interface ReviewApplicationInput {
  applicationId: string;
  decision: 'ACCEPTED' | 'BACKUP' | 'DECLINED';
  actorUserId: string;
}

export interface ReleaseSlotInput {
  podId: string;
  slotId: string;
  reason: ReleaseReason;
  promoteApplicationId: string | null;
  actorUserId: string;
}

export interface UpdateProfileInput {
  userId: string;
  name: string;
  campusEmail: string;
  university: string;
  major: string;
  semester: number;
  studentId?: string;
  primaryRole: string;
  skills: string[];
  weeklyHours: string;
  preferredMode?: CollaborationMode;
  shippedSummary?: string;
  links: StudentLinks;
  contactHandle: string;
}

export interface RegisterApplicantInput {
  name: string;
  campusEmail: string;
  emailOtpVerified?: boolean;
  password: string;
  confirmPassword?: string;
  university: string;
  major: string;
  semester: number;
  studentId: string;
  primaryRole?: string;
  skills?: string[];
  links?: StudentLinks;
  shippedSummary?: string;
  weeklyHours?: string;
  preferredMode?: CollaborationMode;
  contactHandle?: string;
  acceptedPledge?: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export type DomainResult<T = undefined> =
  | { ok: true; state: ReadilyState; data: T }
  | { ok: false; error: string };
