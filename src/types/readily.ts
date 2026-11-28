export type GoalCategory =
  | 'Hackathon'
  | 'Case Competition'
  | 'Research'
  | 'Quick Build';

export type CollaborationMode = 'Remote' | 'Hybrid' | 'On-Campus';

export type PodStatus = 'RECRUITING' | 'ACTIVE' | 'COMPLETED';

export type SlotStatus = 'OPEN' | 'LOCKED';

export type ApplicationStatus = 'PENDING' | 'ACCEPTED' | 'BACKUP' | 'DECLINED';

export type CheckinStatus = 'PENDING' | 'SUBMITTED' | 'VERIFIED' | 'MISSED';

export interface StudentLinks {
  github?: string;
  figma?: string;
  behance?: string;
  linkedin?: string;
  portfolio?: string;
}

export interface ReliabilityMetrics {
  score: number; // 0-100
  podsCompleted: number;
  milestonesOnTime: number;
  milestonesTotal: number;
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
  bio: string;
  links: StudentLinks;
  contactHandle: string; // Gated until slot lock
  reliability: ReliabilityMetrics;
}

export interface RoleSlot {
  id: string;
  podId: string;
  roleTitle: string;
  requiredProofLabel: string;
  preferredDomains: string[];
  status: SlotStatus;
  lockedUserId: string | null;
  isHostSlot: boolean;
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

export interface Milestone {
  id: string;
  podId: string;
  stage: 1 | 2 | 3;
  title: string;
  description: string;
  dueDateISO: string;
}

export interface MilestoneCheckin {
  id: string;
  milestoneId: string;
  podId: string;
  slotId: string;
  userId: string;
  deliverableUrl: string;
  note: string;
  status: CheckinStatus;
  submittedAtISO: string | null;
}

export interface SlotReleaseAudit {
  id: string;
  podId: string;
  slotId: string;
  releasedUserId: string;
  releasedByHostId: string;
  reason: string;
  promotedUserId: string | null;
  timestampISO: string;
}

export interface Pod {
  id: string;
  title: string;
  goalSummary: string;
  goalCategory: GoalCategory;
  eventTag: string;
  hostId: string;
  mode: CollaborationMode;
  commitment: string;
  deadlineISO: string;
  createdAtISO: string;
  status: PodStatus;
  handoffLink: string;
}

export interface ReadilyState {
  currentUserId: string;
  users: UserProfile[];
  pods: Pod[];
  slots: RoleSlot[];
  applications: SlotApplication[];
  milestones: Milestone[];
  checkins: MilestoneCheckin[];
  releaseAudits: SlotReleaseAudit[];
}

