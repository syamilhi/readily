'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialSeedState } from '@/data/seed';
import {
  generateCheckinsForPod,
  generateProportionalMilestones,
} from '@/lib/milestones';
import {
  CollaborationMode,
  GoalCategory,
  Pod,
  ReadilyState,
  RoleSlot,
  SlotApplication,
  UserProfile,
} from '@/types/readily';

const STORAGE_KEY = 'readily_mvp_state_v1';

interface CreatePodInput {
  title: string;
  goalSummary: string;
  goalCategory: GoalCategory;
  eventTag: string;
  mode: CollaborationMode;
  commitment: string;
  deadlineISO: string;
  handoffLink: string;
  hostRoleTitle: string;
  hostProofLabel: string;
  openSlots: Array<{
    roleTitle: string;
    requiredProofLabel: string;
    preferredDomains: string[];
  }>;
}

interface ReadilyContextValue {
  state: ReadilyState;
  currentUser: UserProfile;
  isHydrated: boolean;
  switchUser: (userId: string) => void;
  resetDemo: () => void;
  getUserById: (userId: string) => UserProfile | undefined;
  createPod: (input: CreatePodInput) => string;
  submitApplication: (input: {
    podId: string;
    slotId: string;
    proofUrl: string;
    pitch: string;
  }) => { ok: boolean; error?: string };
  reviewApplication: (
    applicationId: string,
    decision: 'ACCEPTED' | 'BACKUP' | 'DECLINED'
  ) => void;
  submitMilestoneCheckin: (input: {
    podId: string;
    milestoneId: string;
    slotId: string;
    deliverableUrl: string;
    note: string;
  }) => void;
  verifyMilestoneCheckin: (checkinId: string) => void;
  releaseSlotAndPromote: (input: {
    podId: string;
    slotId: string;
    reason: string;
    promoteApplicationId?: string;
  }) => void;
  updateProfile: (userId: string, patch: Partial<UserProfile>) => void;
}

const ReadilyContext = createContext<ReadilyContextValue | null>(null);

export function ReadilyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ReadilyState>(() => createInitialSeedState());
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ReadilyState;
        if (parsed && Array.isArray(parsed.pods) && Array.isArray(parsed.users)) {
          setState(parsed);
        }
      }
    } catch {
      // Fallback to fresh seed state
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state, isHydrated]);

  const currentUser = useMemo(() => {
    return (
      state.users.find((u) => u.id === state.currentUserId) ?? state.users[0]
    );
  }, [state.users, state.currentUserId]);

  const getUserById = (userId: string) =>
    state.users.find((u) => u.id === userId);

  const switchUser = (userId: string) => {
    setState((prev) => ({ ...prev, currentUserId: userId }));
  };

  const resetDemo = () => {
    const fresh = createInitialSeedState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  };

  const createPod = (input: CreatePodInput): string => {
    const podId = `pod-${Date.now()}`;
    const nowISO = new Date().toISOString();

    const newPod: Pod = {
      id: podId,
      title: input.title.trim(),
      goalSummary: input.goalSummary.trim(),
      goalCategory: input.goalCategory,
      eventTag: input.eventTag.trim() || 'Custom Goal Pod',
      hostId: state.currentUserId,
      mode: input.mode,
      commitment: input.commitment.trim() || '10 hrs/wk',
      deadlineISO: input.deadlineISO,
      createdAtISO: nowISO,
      status: 'RECRUITING',
      handoffLink: input.handoffLink.trim() || 'https://discord.gg/readily-pod',
    };

    const hostSlot: RoleSlot = {
      id: `slot-${podId}-1`,
      podId,
      roleTitle: input.hostRoleTitle.trim() || currentUser.primaryRole,
      requiredProofLabel: input.hostProofLabel.trim() || 'Host Verified',
      preferredDomains: [],
      status: 'LOCKED',
      lockedUserId: state.currentUserId,
      isHostSlot: true,
    };

    const otherSlots: RoleSlot[] = input.openSlots.map((slot, idx) => ({
      id: `slot-${podId}-${idx + 2}`,
      podId,
      roleTitle: slot.roleTitle.trim(),
      requiredProofLabel: slot.requiredProofLabel.trim(),
      preferredDomains: slot.preferredDomains,
      status: 'OPEN',
      lockedUserId: null,
      isHostSlot: false,
    }));

    const milestones = generateProportionalMilestones(
      podId,
      nowISO,
      input.deadlineISO
    );

    const hostCheckins = generateCheckinsForPod(podId, milestones, [hostSlot]);

    setState((prev) => ({
      ...prev,
      pods: [newPod, ...prev.pods],
      slots: [...prev.slots, hostSlot, ...otherSlots],
      milestones: [...prev.milestones, ...milestones],
      checkins: [...prev.checkins, ...hostCheckins],
    }));

    return podId;
  };

  const submitApplication = ({
    podId,
    slotId,
    proofUrl,
    pitch,
  }: {
    podId: string;
    slotId: string;
    proofUrl: string;
    pitch: string;
  }) => {
    const duplicate = state.applications.find(
      (a) =>
        a.slotId === slotId &&
        a.applicantId === state.currentUserId &&
        (a.status === 'PENDING' || a.status === 'BACKUP')
    );

    if (duplicate) {
      return {
        ok: false,
        error: 'You already have an active proof submission for this slot.',
      };
    }

    const newApp: SlotApplication = {
      id: `app-${Date.now()}`,
      podId,
      slotId,
      applicantId: state.currentUserId,
      proofUrl,
      pitch: pitch.trim(),
      status: 'PENDING',
      submittedAtISO: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      applications: [newApp, ...prev.applications],
    }));

    return { ok: true };
  };

  const reviewApplication = (
    applicationId: string,
    decision: 'ACCEPTED' | 'BACKUP' | 'DECLINED'
  ) => {
    setState((prev) => {
      const targetApp = prev.applications.find((a) => a.id === applicationId);
      if (!targetApp) return prev;

      if (decision !== 'ACCEPTED') {
        return {
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === applicationId ? { ...a, status: decision } : a
          ),
        };
      }

      // Lock the slot to the accepted applicant and mark other pending apps for the slot as BACKUP if not declined
      const updatedSlots = prev.slots.map((slot) =>
        slot.id === targetApp.slotId
          ? { ...slot, status: 'LOCKED' as const, lockedUserId: targetApp.applicantId }
          : slot
      );

      const updatedApps = prev.applications.map((app) => {
        if (app.id === applicationId) {
          return { ...app, status: 'ACCEPTED' as const };
        }
        if (app.slotId === targetApp.slotId && app.status === 'PENDING') {
          return { ...app, status: 'BACKUP' as const };
        }
        return app;
      });

      const podSlots = updatedSlots.filter((s) => s.podId === targetApp.podId);
      const allLocked = podSlots.every((s) => s.status === 'LOCKED');

      // Ensure milestones exist for this pod
      let podMilestones = prev.milestones.filter(
        (m) => m.podId === targetApp.podId
      );
      let nextMilestones = prev.milestones;

      if (podMilestones.length === 0) {
        const pod = prev.pods.find((p) => p.id === targetApp.podId);
        if (pod) {
          podMilestones = generateProportionalMilestones(
            pod.id,
            pod.createdAtISO,
            pod.deadlineISO
          );
          nextMilestones = [...prev.milestones, ...podMilestones];
        }
      }

      // Ensure check-in records exist for newly locked user across all pod milestones
      const newCheckins = [...prev.checkins];
      for (const milestone of podMilestones) {
        const exists = newCheckins.some(
          (c) =>
            c.milestoneId === milestone.id &&
            c.slotId === targetApp.slotId &&
            c.userId === targetApp.applicantId
        );
        if (!exists) {
          newCheckins.push({
            id: `${milestone.id}-${targetApp.slotId}-${targetApp.applicantId}`,
            milestoneId: milestone.id,
            podId: targetApp.podId,
            slotId: targetApp.slotId,
            userId: targetApp.applicantId,
            deliverableUrl: '',
            note: '',
            status: 'PENDING',
            submittedAtISO: null,
          });
        }
      }

      const updatedPods = prev.pods.map((pod) =>
        pod.id === targetApp.podId
          ? { ...pod, status: allLocked ? ('ACTIVE' as const) : pod.status }
          : pod
      );

      return {
        ...prev,
        pods: updatedPods,
        slots: updatedSlots,
        applications: updatedApps,
        milestones: nextMilestones,
        checkins: newCheckins,
      };
    });
  };

  const submitMilestoneCheckin = ({
    podId,
    milestoneId,
    slotId,
    deliverableUrl,
    note,
  }: {
    podId: string;
    milestoneId: string;
    slotId: string;
    deliverableUrl: string;
    note: string;
  }) => {
    setState((prev) => {
      const existingIndex = prev.checkins.findIndex(
        (c) =>
          c.milestoneId === milestoneId &&
          c.slotId === slotId &&
          c.userId === prev.currentUserId
      );

      const nowISO = new Date().toISOString();

      if (existingIndex >= 0) {
        const updated = [...prev.checkins];
        updated[existingIndex] = {
          ...updated[existingIndex],
          deliverableUrl,
          note: note.trim(),
          status: 'SUBMITTED',
          submittedAtISO: nowISO,
        };
        return { ...prev, checkins: updated };
      }

      return {
        ...prev,
        checkins: [
          ...prev.checkins,
          {
            id: `${milestoneId}-${slotId}-${prev.currentUserId}`,
            milestoneId,
            podId,
            slotId,
            userId: prev.currentUserId,
            deliverableUrl,
            note: note.trim(),
            status: 'SUBMITTED',
            submittedAtISO: nowISO,
          },
        ],
      };
    });
  };

  const verifyMilestoneCheckin = (checkinId: string) => {
    setState((prev) => {
      const target = prev.checkins.find((c) => c.id === checkinId);
      if (!target) return prev;

      const updatedCheckins = prev.checkins.map((c) =>
        c.id === checkinId ? { ...c, status: 'VERIFIED' as const } : c
      );

      const updatedUsers = prev.users.map((u) => {
        if (u.id !== target.userId) return u;
        const onTime = u.reliability.milestonesOnTime + 1;
        const total = u.reliability.milestonesTotal + 1;
        return {
          ...u,
          reliability: {
            ...u.reliability,
            milestonesOnTime: onTime,
            milestonesTotal: total,
            score: Math.min(100, Math.round((onTime / total) * 100)),
          },
        };
      });

      return {
        ...prev,
        checkins: updatedCheckins,
        users: updatedUsers,
      };
    });
  };

  const releaseSlotAndPromote = ({
    podId,
    slotId,
    reason,
    promoteApplicationId,
  }: {
    podId: string;
    slotId: string;
    reason: string;
    promoteApplicationId?: string;
  }) => {
    setState((prev) => {
      const slot = prev.slots.find((s) => s.id === slotId);
      if (!slot || !slot.lockedUserId) return prev;

      const releasedUserId = slot.lockedUserId;
      const promotedApp = promoteApplicationId
        ? prev.applications.find((a) => a.id === promoteApplicationId)
        : undefined;
      const promotedUserId = promotedApp ? promotedApp.applicantId : null;

      // Update slot to either OPEN or immediately LOCKED to promoted backup
      const updatedSlots = prev.slots.map((s) => {
        if (s.id !== slotId) return s;
        if (promotedUserId) {
          return { ...s, status: 'LOCKED' as const, lockedUserId: promotedUserId };
        }
        return { ...s, status: 'OPEN' as const, lockedUserId: null };
      });

      const updatedApps = prev.applications.map((a) => {
        if (promoteApplicationId && a.id === promoteApplicationId) {
          return { ...a, status: 'ACCEPTED' as const };
        }
        if (a.slotId === slotId && a.applicantId === releasedUserId && a.status === 'ACCEPTED') {
          return { ...a, status: 'DECLINED' as const };
        }
        return a;
      });

      // Remove pending check-ins for released user (preserve MISSED/VERIFIED history)
      let updatedCheckins = prev.checkins.filter(
        (c) =>
          !(
            c.slotId === slotId &&
            c.userId === releasedUserId &&
            c.status === 'PENDING'
          )
      );

      // Add pending check-ins for promoted backup user
      if (promotedUserId) {
        const podMilestones = prev.milestones.filter((m) => m.podId === podId);
        for (const m of podMilestones) {
          updatedCheckins.push({
            id: `${m.id}-${slotId}-${promotedUserId}`,
            milestoneId: m.id,
            podId,
            slotId,
            userId: promotedUserId,
            deliverableUrl: '',
            note: '',
            status: 'PENDING',
            submittedAtISO: null,
          });
        }
      }

      // Penalize ghost flag if released due to missed milestone / unresponsive
      const isGhostReason =
        reason.toLowerCase().includes('missed') ||
        reason.toLowerCase().includes('unresponsive');

      const updatedUsers = prev.users.map((u) => {
        if (u.id !== releasedUserId || !isGhostReason) return u;
        const total = u.reliability.milestonesTotal + 1;
        const onTime = u.reliability.milestonesOnTime;
        return {
          ...u,
          reliability: {
            ...u.reliability,
            milestonesTotal: total,
            ghostFlags: u.reliability.ghostFlags + 1,
            score: Math.max(0, Math.round((onTime / total) * 100)),
          },
        };
      });

      const updatedPods = prev.pods.map((p) => {
        if (p.id !== podId) return p;
        const allLocked = updatedSlots
          .filter((s) => s.podId === podId)
          .every((s) => s.status === 'LOCKED');
        return {
          ...p,
          status: allLocked ? ('ACTIVE' as const) : ('RECRUITING' as const),
        };
      });

      const audit = {
        id: `audit-${Date.now()}`,
        podId,
        slotId,
        releasedUserId,
        releasedByHostId: prev.currentUserId,
        reason,
        promotedUserId,
        timestampISO: new Date().toISOString(),
      };

      return {
        ...prev,
        pods: updatedPods,
        slots: updatedSlots,
        applications: updatedApps,
        checkins: updatedCheckins,
        users: updatedUsers,
        releaseAudits: [audit, ...prev.releaseAudits],
      };
    });
  };

  const updateProfile = (userId: string, patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
    }));
  };

  const value: ReadilyContextValue = {
    state,
    currentUser,
    isHydrated,
    switchUser,
    resetDemo,
    getUserById,
    createPod,
    submitApplication,
    reviewApplication,
    submitMilestoneCheckin,
    verifyMilestoneCheckin,
    releaseSlotAndPromote,
    updateProfile,
  };

  return (
    <ReadilyContext.Provider value={value}>{children}</ReadilyContext.Provider>
  );
}

export function useReadily() {
  const ctx = useContext(ReadilyContext);
  if (!ctx) {
    throw new Error('useReadily must be used within ReadilyProvider');
  }
  return ctx;
}

