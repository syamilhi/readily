import { createSeedState } from '../data/seed.ts';
import { GOAL_CATEGORIES, reconcileExpirations } from './domain.ts';
import type { GoalCategory, ReadilyState } from '../types/readily.ts';

export interface ReadilyRepository {
  load(): ReadilyState;
  save(state: ReadilyState): void;
  reset(): ReadilyState;
}

const STORAGE_KEY = 'readily_clean_slate_v1';

function isValidStoredState(candidate: unknown): candidate is ReadilyState {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  if (
    typeof obj.currentUserId !== 'string' ||
    !Array.isArray(obj.users) ||
    !Array.isArray(obj.competitions) ||
    obj.competitions.length === 0 ||
    !Array.isArray(obj.pods) ||
    !Array.isArray(obj.slots) ||
    !Array.isArray(obj.applications) ||
    !Array.isArray(obj.releaseAudits)
  ) {
    return false;
  }
  const allOfficialComps = obj.competitions.every(
    (comp) =>
      Boolean(comp) &&
      typeof comp === 'object' &&
      (comp as { tier?: unknown }).tier === 'OFFICIAL'
  );
  if (!allOfficialComps) return false;

  return obj.pods.every(
    (pod) =>
      Boolean(pod) &&
      typeof pod === 'object' &&
      ((pod as { competitionId?: unknown }).competitionId === null ||
        typeof (pod as { competitionId?: unknown }).competitionId ===
          'string') &&
      GOAL_CATEGORIES.includes(
        (pod as { goalCategory?: GoalCategory }).goalCategory as GoalCategory
      )
  );
}

export function createLocalStorageRepository(): ReadilyRepository {
  return {
    load(): ReadilyState {
      if (typeof window === 'undefined') {
        return reconcileExpirations(createSeedState());
      }
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          const fresh = reconcileExpirations(createSeedState());
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
          return fresh;
        }
        const parsed: unknown = JSON.parse(raw);
        if (!isValidStoredState(parsed)) {
          const fresh = reconcileExpirations(createSeedState());
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
          return fresh;
        }
        const reconciled = reconcileExpirations(parsed);
        if (reconciled !== parsed) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reconciled));
        }
        return reconciled;
      } catch {
        return reconcileExpirations(createSeedState());
      }
    },

    save(state: ReadilyState): void {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Storage quota or private mode; keep in-memory state responsive
      }
    },

    reset(): ReadilyState {
      const fresh = reconcileExpirations(createSeedState());
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        } catch {
          // Ignore storage restrictions
        }
      }
      return fresh;
    },
  };
}
