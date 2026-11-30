'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createSeedState, SSR_ANCHOR_DATE } from '@/data/seed';
import {
  authenticateUser,
  confirmCompletion,
  confirmLaunchReady,
  createCompetition,
  createPod,
  reconcileExpirations,
  registerApplicant,
  releaseSlot,
  reviewApplication,
  signOutUser,
  submitProofApplication,
  switchUser,
  updateUserProfile,
  withdrawApplication,
} from '@/lib/domain';
import {
  createLocalStorageRepository,
  type ReadilyRepository,
} from '@/lib/repository';
import type {
  CreateCompetitionInput,
  CreatePodInput,
  DomainResult,
  LoginInput,
  ReadilyState,
  RegisterApplicantInput,
  ReleaseSlotInput,
  ReviewApplicationInput,
  SubmitProofInput,
  UpdateProfileInput,
  UserProfile,
} from '@/types/readily';

export interface TransientNotice {
  id: number;
  tone: 'ok' | 'error';
  message: string;
}

interface ReadilyContextValue {
  state: ReadilyState;
  currentUser: UserProfile;
  viewerId: string;
  isAuthenticated: boolean;
  nowMs: number;
  hydrated: boolean;
  notice: TransientNotice | null;
  dismissNotice: () => void;
  setActiveUser: (userId: string) => void;
  handleLogin: (input: LoginInput) => DomainResult<{ userId: string }>;
  handleRegister: (input: RegisterApplicantInput) => DomainResult<{ userId: string }>;
  handleSignOut: () => DomainResult;
  resetData: () => void;
  handleCreateCompetition: (
    input: Omit<CreateCompetitionInput, 'createdByUserId'>
  ) => DomainResult<{ competitionId: string }>;
  handleCreatePod: (input: Omit<CreatePodInput, 'hostId'>) => DomainResult<{ podId: string }>;
  handleSubmitProof: (input: Omit<SubmitProofInput, 'applicantId'>) => DomainResult<{ applicationId: string }>;
  handleWithdrawApplication: (applicationId: string) => DomainResult;
  handleReviewApplication: (input: Omit<ReviewApplicationInput, 'actorUserId'>) => DomainResult;
  handleConfirmReady: (podId: string) => DomainResult<{ launchedNow: boolean }>;
  handleReleaseSlot: (input: Omit<ReleaseSlotInput, 'actorUserId'>) => DomainResult;
  handleConfirmCompletion: (podId: string) => DomainResult<{ completedNow: boolean }>;
  handleUpdateProfile: (input: Omit<UpdateProfileInput, 'userId'>) => DomainResult;
}

const ReadilyContext = createContext<ReadilyContextValue | null>(null);

export function ReadilyProvider({
  children,
  repository,
}: {
  children: React.ReactNode;
  repository?: ReadilyRepository;
}) {
  const repo = useMemo(
    () => repository ?? createLocalStorageRepository(),
    [repository]
  );

  const [state, setState] = useState<ReadilyState>(() =>
    reconcileExpirations(
      createSeedState(SSR_ANCHOR_DATE),
      SSR_ANCHOR_DATE.toISOString()
    )
  );
  const [nowMs, setNowMs] = useState<number>(() => SSR_ANCHOR_DATE.getTime());
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<TransientNotice | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pushNotice = useCallback((tone: 'ok' | 'error', message: string) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    const id = Date.now();
    setNotice({ id, tone, message });
    noticeTimerRef.current = setTimeout(() => {
      setNotice((curr) => (curr?.id === id ? null : curr));
    }, 4000);
  }, []);

  const dismissNotice = useCallback(() => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice(null);
  }, []);

  useEffect(() => {
    const loaded = repo.load();
    setState(loaded);
    setNowMs(Date.now());
    setHydrated(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'readily_clean_slate_v1') {
        setState(repo.load());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [repo]);

  const commitResult = useCallback(
    <T,>(res: DomainResult<T>, successMessage?: string | ((data: T) => string)): DomainResult<T> => {
      if (!res.ok) {
        pushNotice('error', res.error);
        return res;
      }
      setState(res.state);
      repo.save(res.state);
      if (successMessage) {
        const msg =
          typeof successMessage === 'function'
            ? successMessage(res.data)
            : successMessage;
        if (msg) pushNotice('ok', msg);
      }
      return res;
    },
    [repo, pushNotice]
  );

  const currentUser = useMemo(() => {
    return (
      state.users.find((u) => u.id === state.currentUserId) ?? state.users[0]
    );
  }, [state.users, state.currentUserId]);

  const isAuthenticated = state.isAuthenticated !== false;
  const viewerId = isAuthenticated ? currentUser.id : '';

  const requireAuth = useCallback(<T = undefined,>(): DomainResult<T> => {
    const err: DomainResult<T> = { ok: false, error: 'Sign in required.' };
    pushNotice('error', err.error);
    return err;
  }, [pushNotice]);

  const setActiveUser = useCallback(
    (userId: string) => {
      const res = switchUser(state, userId);
      if (res.ok) {
        setState(res.state);
        repo.save(res.state);
      }
    },
    [state, repo]
  );

  const handleLogin = useCallback(
    (input: LoginInput) => {
      const res = authenticateUser(state, input);
      return commitResult(res, 'Signed in');
    },
    [state, commitResult]
  );

  const handleRegister = useCallback(
    (input: RegisterApplicantInput) => {
      const res = registerApplicant(state, input);
      return commitResult(res, 'Application verified · Welcome');
    },
    [state, commitResult]
  );

  const handleSignOut = useCallback(() => {
    const res = signOutUser(state);
    return commitResult(res, 'Signed out');
  }, [state, commitResult]);

  const resetData = useCallback(() => {
    const fresh = repo.reset();
    setState(fresh);
    pushNotice('ok', 'Workspace reset');
  }, [repo, pushNotice]);

  const handleCreateCompetition = useCallback(
    (input: Omit<CreateCompetitionInput, 'createdByUserId'>) => {
      if (!isAuthenticated) return requireAuth<{ competitionId: string }>();
      const res = createCompetition(state, {
        ...input,
        createdByUserId: currentUser.id,
      });
      return commitResult(res, 'Competition published');
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const handleCreatePod = useCallback(
    (input: Omit<CreatePodInput, 'hostId'>) => {
      if (!isAuthenticated) return requireAuth<{ podId: string }>();
      const res = createPod(state, { ...input, hostId: currentUser.id });
      return commitResult(res, 'Pod published');
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const handleSubmitProof = useCallback(
    (input: Omit<SubmitProofInput, 'applicantId'>) => {
      if (!isAuthenticated) return requireAuth<{ applicationId: string }>();
      const res = submitProofApplication(state, {
        ...input,
        applicantId: currentUser.id,
      });
      return commitResult(res, 'Proof submitted');
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const handleWithdrawApplication = useCallback(
    (applicationId: string) => {
      if (!isAuthenticated) return requireAuth();
      const res = withdrawApplication(state, applicationId, currentUser.id);
      return commitResult(res, 'Submission withdrawn');
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const handleReviewApplication = useCallback(
    (input: Omit<ReviewApplicationInput, 'actorUserId'>) => {
      if (!isAuthenticated) return requireAuth();
      const res = reviewApplication(state, {
        ...input,
        actorUserId: currentUser.id,
      });
      const label =
        input.decision === 'ACCEPTED'
          ? 'Slot locked'
          : input.decision === 'BACKUP'
            ? 'Queued as backup'
            : 'Declined';
      return commitResult(res, label);
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const handleConfirmReady = useCallback(
    (podId: string) => {
      if (!isAuthenticated) return requireAuth<{ launchedNow: boolean }>();
      const res = confirmLaunchReady(state, podId, currentUser.id);
      return commitResult(res, (d) =>
        d.launchedNow ? 'Pod launched · Channel unlocked' : 'Readiness confirmed'
      );
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const handleReleaseSlot = useCallback(
    (input: Omit<ReleaseSlotInput, 'actorUserId'>) => {
      if (!isAuthenticated) return requireAuth();
      const res = releaseSlot(state, { ...input, actorUserId: currentUser.id });
      return commitResult(
        res,
        input.promoteApplicationId
          ? 'Slot released · Backup promoted'
          : 'Slot reopened'
      );
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const handleConfirmCompletion = useCallback(
    (podId: string) => {
      if (!isAuthenticated) return requireAuth<{ completedNow: boolean }>();
      const res = confirmCompletion(state, podId, currentUser.id);
      return commitResult(res, (d) =>
        d.completedNow ? 'Pod completed · Ledger updated' : 'Completion recorded'
      );
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const handleUpdateProfile = useCallback(
    (input: Omit<UpdateProfileInput, 'userId'>) => {
      if (!isAuthenticated) return requireAuth();
      const res = updateUserProfile(state, {
        ...input,
        userId: currentUser.id,
      });
      return commitResult(res, 'Profile saved');
    },
    [isAuthenticated, requireAuth, state, currentUser.id, commitResult]
  );

  const value = useMemo<ReadilyContextValue>(
    () => ({
      state,
      currentUser,
      viewerId,
      isAuthenticated,
      nowMs,
      hydrated,
      notice,
      dismissNotice,
      setActiveUser,
      handleLogin,
      handleRegister,
      handleSignOut,
      resetData,
      handleCreateCompetition,
      handleCreatePod,
      handleSubmitProof,
      handleWithdrawApplication,
      handleReviewApplication,
      handleConfirmReady,
      handleReleaseSlot,
      handleConfirmCompletion,
      handleUpdateProfile,
    }),
    [
      state,
      currentUser,
      viewerId,
      isAuthenticated,
      nowMs,
      hydrated,
      notice,
      dismissNotice,
      setActiveUser,
      handleLogin,
      handleRegister,
      handleSignOut,
      resetData,
      handleCreateCompetition,
      handleCreatePod,
      handleSubmitProof,
      handleWithdrawApplication,
      handleReviewApplication,
      handleConfirmReady,
      handleReleaseSlot,
      handleConfirmCompletion,
      handleUpdateProfile,
    ]
  );

  return (
    <ReadilyContext.Provider value={value}>{children}</ReadilyContext.Provider>
  );
}

export function useReadily(): ReadilyContextValue {
  const ctx = useContext(ReadilyContext);
  if (!ctx) {
    throw new Error('useReadily must be used within a ReadilyProvider');
  }
  return ctx;
}
