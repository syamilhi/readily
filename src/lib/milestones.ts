import { Milestone, MilestoneCheckin, RoleSlot } from '@/types/readily';

const MILESTONE_TEMPLATES: Array<{
  stage: 1 | 2 | 3;
  title: string;
  description: string;
  offsetRatio: number;
}> = [
  {
    stage: 1,
    title: 'Problem Outline & Architecture Plan',
    description:
      'Submit scope outline, role task split, or initial user flow link to confirm active commitment.',
    offsetRatio: 0.25,
  },
  {
    stage: 2,
    title: 'Prototype / Working Draft',
    description:
      'Submit testable prototype, Figma wireframe, API repo, or draft slide deck link.',
    offsetRatio: 0.65,
  },
  {
    stage: 3,
    title: 'Final Submission Check',
    description:
      'Verify final deliverable link, demo script, and submission compliance before deadline.',
    offsetRatio: 0.9,
  },
];

/**
 * Generates 3 proportional milestones scaled between startISO and deadlineISO.
 * Supports both multi-week competitions and 48h sprints cleanly.
 */
export function generateProportionalMilestones(
  podId: string,
  startISO: string,
  deadlineISO: string
): Milestone[] {
  const startMs = new Date(startISO).getTime();
  const deadlineMs = new Date(deadlineISO).getTime();
  const minWindow = 24 * 60 * 60 * 1000;
  const spanMs = Math.max(deadlineMs - startMs, minWindow);

  return MILESTONE_TEMPLATES.map((tpl) => ({
    id: `${podId}-m${tpl.stage}`,
    podId,
    stage: tpl.stage,
    title: tpl.title,
    description: tpl.description,
    dueDateISO: new Date(startMs + spanMs * tpl.offsetRatio).toISOString(),
  }));
}

/**
 * Builds pending milestone check-in rows for every currently locked slot in a Pod.
 */
export function generateCheckinsForPod(
  podId: string,
  milestones: Milestone[],
  slots: RoleSlot[]
): MilestoneCheckin[] {
  const lockedSlots = slots.filter((s) => s.podId === podId && s.lockedUserId);
  const checkins: MilestoneCheckin[] = [];

  for (const milestone of milestones) {
    for (const slot of lockedSlots) {
      if (!slot.lockedUserId) continue;
      checkins.push({
        id: `${milestone.id}-${slot.id}`,
        milestoneId: milestone.id,
        podId,
        slotId: slot.id,
        userId: slot.lockedUserId,
        deliverableUrl: '',
        note: '',
        status: 'PENDING',
        submittedAtISO: null,
      });
    }
  }

  return checkins;
}

/**
 * Validates that a proof or deliverable string is a well-formed http(s) URL.
 */
export function validateProofUrl(raw: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Proof link is required.' };
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (!parsed.hostname.includes('.')) {
      return { valid: false, normalized: '', error: 'Enter a valid domain URL (e.g. figma.com/...).' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: '', error: 'Invalid URL format.' };
  }
}

export function extractDomainLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (host.includes('github.com')) return 'GitHub';
    if (host.includes('figma.com')) return 'Figma';
    if (host.includes('behance.net')) return 'Behance';
    if (host.includes('drive.google.com') || host.includes('docs.google.com')) return 'Google Workspace';
    if (host.includes('linkedin.com')) return 'LinkedIn';
    if (host.includes('notion.so') || host.includes('notion.site')) return 'Notion';
    return host;
  } catch {
    return 'Link';
  }
}

export function formatCountdown(deadlineISO: string, nowMs: number = Date.now()): string {
  const diffMs = new Date(deadlineISO).getTime() - nowMs;
  if (diffMs <= 0) return 'Deadline passed';
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days >= 1) return `${days}d ${hours}h left`;
  return `${Math.max(1, totalHours)}h left`;
}

export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

