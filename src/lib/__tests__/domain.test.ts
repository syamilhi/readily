import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from '../../data/seed.ts';
import {
  authenticateUser,
  canViewGatedChannel,
  canViewMemberContact,
  computeReliabilityScore,
  confirmCompletion,
  confirmLaunchReady,
  createCompetition,
  createPod,
  isCampusEmail,
  isValidHttpsUrl,
  isValidOrganizerEmail,
  isValidProfileProofUrl,
  reconcileExpirations,
  registerApplicant,
  releaseSlot,
  reviewApplication,
  signOutUser,
  submitProofApplication,
  updateUserProfile,
  withdrawApplication,
} from '../domain.ts';

const FIXED_NOW = new Date('2026-11-28T12:00:00.000Z');
const FIXED_ISO = FIXED_NOW.toISOString();

describe('Readily Domain Engine', () => {
  it('validates https URLs and campus emails accurately', () => {
    assert.equal(isValidHttpsUrl('https://github.com/user/repo'), true);
    assert.equal(isValidHttpsUrl('https://figma.com/file/123'), true);
    assert.equal(isValidHttpsUrl('http://github.com/user/repo'), false);
    assert.equal(isValidHttpsUrl('javascript:alert(1)'), false);
    assert.equal(isValidHttpsUrl('https://localhost'), false);

    assert.equal(isCampusEmail('nadia@std.stei.itb.ac.id'), true);
    assert.equal(isCampusEmail('dion@stanford.edu'), true);
    assert.equal(isCampusEmail('alicia@u.nus.edu.sg'), true);
    assert.equal(isCampusEmail('builder@ox.ac.uk'), true);
    assert.equal(isCampusEmail('random@gmail.com'), false);
  });

  it('computes reliability scores without penalizing new or in-flight builders', () => {
    assert.equal(computeReliabilityScore(0, 0), 100);
    assert.equal(computeReliabilityScore(4, 0), 100);
    assert.equal(computeReliabilityScore(3, 1), 70);
    assert.equal(computeReliabilityScore(0, 2), 0);
  });

  it('enforces organizer credibility gates without requiring student login and bounds linked pods', () => {
    const seed = createSeedState(FIXED_NOW);

    assert.equal(isValidOrganizerEmail('programs@gdg.dev'), true);
    assert.equal(isValidOrganizerEmail('events@acme.com'), true);
    assert.equal(isValidOrganizerEmail('bem@std.stei.itb.ac.id'), true);
    assert.equal(isValidOrganizerEmail('random@gmail.com'), false);
    assert.equal(isValidOrganizerEmail('host@yahoo.com'), false);

    const baseComp = {
      title: 'ASEAN Robotics Sprint 2026',
      organizerName: 'ASEAN Robotics Council',
      organizerType: 'NONPROFIT' as const,
      contactName: 'Rina Kusuma · Program Lead',
      contactEmail: 'programs@robotics.org',
      verificationProofUrl: 'https://linkedin.com/company/asean-robotics',
      acceptedDeclaration: true,
      tier: 'OFFICIAL' as const,
      category: 'Hackathon' as const,
      summary: 'Build autonomous navigation stacks for campus micro-rovers.',
      scopeLabel: 'Regional · ASEAN',
      mode: 'Hybrid' as const,
      minTeamSize: 2,
      maxTeamSize: 3,
      registrationDeadlineISO: '2026-12-08T23:59:59.000Z',
      submissionDeadlineISO: '2026-12-22T23:59:59.000Z',
      officialUrl: 'https://robotics.example.org',
      createdByUserId: null,
    };

    // Rejects consumer webmail
    assert.equal(
      createCompetition(
        seed,
        { ...baseComp, contactEmail: 'organizer@gmail.com' },
        FIXED_ISO
      ).ok,
      false
    );

    // Rejects bare-root proof URL
    assert.equal(
      createCompetition(
        seed,
        { ...baseComp, verificationProofUrl: 'https://linkedin.com/' },
        FIXED_ISO
      ).ok,
      false
    );

    // Rejects unchecked organizer representation pledge
    assert.equal(
      createCompetition(
        seed,
        { ...baseComp, acceptedDeclaration: false },
        FIXED_ISO
      ).ok,
      false
    );

    // Rejects non-https officialUrl
    assert.equal(
      createCompetition(
        seed,
        { ...baseComp, officialUrl: 'http://robotics.example.org' },
        FIXED_ISO
      ).ok,
      false
    );

    // Rejects minTeamSize > maxTeamSize
    assert.equal(
      createCompetition(
        seed,
        { ...baseComp, minTeamSize: 5, maxTeamSize: 3 },
        FIXED_ISO
      ).ok,
      false
    );

    // Rejects submission deadline before registration deadline
    assert.equal(
      createCompetition(
        seed,
        {
          ...baseComp,
          registrationDeadlineISO: '2026-12-25T23:59:59.000Z',
          submissionDeadlineISO: '2026-12-10T23:59:59.000Z',
        },
        FIXED_ISO
      ).ok,
      false
    );

    // Valid external org competition succeeds with createdByUserId: null (no student login needed)
    const validComp = createCompetition(seed, baseComp, FIXED_ISO);
    assert.equal(validComp.ok, true);
    if (!validComp.ok) return;

    const addedComp = validComp.state.competitions.find(
      (c) => c.id === validComp.data.competitionId
    );
    assert.ok(addedComp);
    assert.equal(addedComp.tier, 'OFFICIAL');
    assert.equal(addedComp.createdByUserId, null);
    assert.equal(addedComp.maxTeamSize, 3);

    // Rejects pod exceeding competition maxTeamSize (4 slots > maxTeamSize 3)
    const overCap = createPod(
      validComp.state,
      {
        competitionId: addedComp.id,
        hostId: 'u-nadia',
        hostRoleTitle: 'Robotics Lead',
        hostProofLabel: 'GitHub Repo',
        title: 'Micro-Rover Vision Pod',
        goalSummary: 'Stereo odometry and path planning stack for micro-rovers.',
        goalCategory: 'Hackathon',
        eventTag: 'Ignored Custom Tag',
        mode: 'Remote',
        commitment: '12 hrs/wk',
        recruitWindowDays: 10,
        deadlineISO: '2026-12-22T00:00:00.000Z',
        handoffLink: 'https://discord.gg/rover-pod',
        openSlots: [
          { roleTitle: 'CV Engineer', requiredProofLabel: 'GitHub Repo' },
          { roleTitle: 'Embedded Eng', requiredProofLabel: 'Firmware Repo' },
          { roleTitle: 'Pitch Lead', requiredProofLabel: 'Deck URL' },
        ],
      },
      FIXED_ISO
    );
    assert.equal(overCap.ok, false);
  });

  it('creates a Role-Locked Pod with Slot 1 locked to Host and enforces <=28d window', () => {
    const seed = createSeedState(FIXED_NOW);

    const invalidWindow = createPod(
      seed,
      {
        competitionId: 'comp-gdg',
        hostId: 'u-nadia',
        hostRoleTitle: 'Backend Lead',
        hostProofLabel: 'GitHub Repo',
        title: 'Autonomous Drone Mapping Sprint',
        goalSummary: 'Building real-time SLAM telemetry dashboard for finals.',
        goalCategory: 'Hackathon',
        eventTag: 'GDG Hackfest 2026',
        mode: 'Hybrid',
        commitment: '12 hrs/wk',
        recruitWindowDays: 35,
        deadlineISO: '2026-12-20T00:00:00.000Z',
        handoffLink: 'https://discord.gg/aerohack',
        openSlots: [
          { roleTitle: 'UI/UX Designer', requiredProofLabel: 'Figma URL' },
        ],
      },
      FIXED_ISO
    );
    assert.equal(invalidWindow.ok, false);

    const created = createPod(
      seed,
      {
        competitionId: 'comp-gdg',
        hostId: 'u-nadia',
        hostRoleTitle: 'Backend Lead',
        hostProofLabel: 'GitHub Repo',
        title: 'Autonomous Drone Mapping Sprint',
        goalSummary: 'Building real-time SLAM telemetry dashboard for finals.',
        goalCategory: 'Hackathon',
        eventTag: 'GDG Hackfest 2026',
        mode: 'Hybrid',
        commitment: '12 hrs/wk',
        recruitWindowDays: 14,
        deadlineISO: '2026-12-20T00:00:00.000Z',
        handoffLink: 'https://discord.gg/aerohack',
        openSlots: [
          { roleTitle: 'UI/UX Designer', requiredProofLabel: 'Figma URL' },
          { roleTitle: 'Pitch Lead', requiredProofLabel: 'Deck URL' },
        ],
      },
      FIXED_ISO
    );
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const newPod = created.state.pods.find((p) => p.id === created.data.podId);
    assert.ok(newPod);
    assert.equal(newPod.status, 'RECRUITING');
    assert.equal(newPod.competitionId, 'comp-gdg');
    assert.equal(newPod.eventTag, 'GDG Hackfest 2026');

    // Unlisted community pod (competitionId: null) lives in Open Pods
    const communityPod = createPod(
      seed,
      {
        competitionId: null,
        hostId: 'u-nadia',
        hostRoleTitle: 'Backend Lead',
        hostProofLabel: 'GitHub Repo',
        title: 'Local Campus Mobility Sprint',
        goalSummary: 'Shipping a real-time campus shuttle ETA map for weekend buildathon.',
        goalCategory: 'Hackathon',
        eventTag: 'Campus Mobility Weekend',
        mode: 'On-Campus',
        commitment: '10 hrs/wk',
        recruitWindowDays: 7,
        deadlineISO: '2026-12-20T00:00:00.000Z',
        handoffLink: 'https://discord.gg/campus-mobility',
        openSlots: [
          { roleTitle: 'UI/UX Designer', requiredProofLabel: 'Figma URL' },
        ],
      },
      FIXED_ISO
    );
    assert.equal(communityPod.ok, true);
    if (communityPod.ok) {
      const unlisted = communityPod.state.pods.find(
        (p) => p.id === communityPod.data.podId
      );
      assert.equal(unlisted?.competitionId, null);
      assert.equal(unlisted?.eventTag, 'Campus Mobility Weekend');
    }

    const podSlots = created.state.slots.filter((s) => s.podId === newPod.id);
    assert.equal(podSlots.length, 3);
    assert.equal(podSlots[0].isHostSlot, true);
    assert.equal(podSlots[0].status, 'LOCKED');
    assert.equal(podSlots[0].lockedUserId, 'u-nadia');
    assert.equal(podSlots[1].status, 'OPEN');
    assert.equal(podSlots[2].status, 'OPEN');
  });

  it('enforces Proof-of-Readiness Gate constraints and prevents duplicate Pod applications', () => {
    const seed = createSeedState(FIXED_NOW);

    // Host cannot apply to own pod
    const hostSelfApply = submitProofApplication(
      seed,
      {
        podId: 'pod-gdg',
        slotId: 'pod-gdg-slot-2',
        applicantId: 'u-nadia',
        proofUrl: 'https://github.com/nadiakusuma/repo',
        pitch: 'Trying to apply to my own hosted pod slot.',
      },
      FIXED_ISO
    );
    assert.equal(hostSelfApply.ok, false);

    // Rejects non-https URL
    const httpUrl = submitProofApplication(
      seed,
      {
        podId: 'pod-fintech',
        slotId: 'pod-fintech-slot-3',
        applicantId: 'u-nadia',
        proofUrl: 'http://github.com/nadiakusuma/settlement',
        pitch: 'Built ISO-20022 settlement sandbox in Go with sub-50ms p99.',
      },
      FIXED_ISO
    );
    assert.equal(httpUrl.ok, false);

    // Rejects too-short role note
    const shortNote = submitProofApplication(
      seed,
      {
        podId: 'pod-fintech',
        slotId: 'pod-fintech-slot-3',
        applicantId: 'u-nadia',
        proofUrl: 'https://github.com/nadiakusuma/settlement',
        pitch: 'Too short',
      },
      FIXED_ISO
    );
    assert.equal(shortNote.ok, false);

    // Valid proof submission succeeds
    const valid = submitProofApplication(
      seed,
      {
        podId: 'pod-fintech',
        slotId: 'pod-fintech-slot-3',
        applicantId: 'u-nadia',
        proofUrl: 'https://github.com/nadiakusuma/settlement',
        pitch: 'Built ISO-20022 settlement sandbox in Go with sub-50ms p99.',
      },
      FIXED_ISO
    );
    assert.equal(valid.ok, true);
    if (!valid.ok) return;

    // Duplicate submission in same Pod rejected
    const duplicate = submitProofApplication(
      valid.state,
      {
        podId: 'pod-fintech',
        slotId: 'pod-fintech-slot-3',
        applicantId: 'u-nadia',
        proofUrl: 'https://github.com/nadiakusuma/other',
        pitch: 'Submitting a second active application in the same pod.',
      },
      FIXED_ISO
    );
    assert.equal(duplicate.ok, false);

    // Applicant can withdraw pending submission
    const withdrawn = withdrawApplication(
      valid.state,
      valid.data.applicationId,
      'u-nadia'
    );
    assert.equal(withdrawn.ok, true);
  });

  it('transitions RECRUITING -> VERIFYING -> LAUNCHED -> COMPLETED and gates channel/contact until LAUNCHED', () => {
    let state = createSeedState(FIXED_NOW);

    // Lock Slot 2 on pod-gdg (Alicia accepted, Maya auto-queued as BACKUP)
    const lockSlot2 = reviewApplication(
      state,
      {
        applicationId: 'app-gdg-alicia',
        decision: 'ACCEPTED',
        actorUserId: 'u-nadia',
      },
      FIXED_ISO
    );
    assert.equal(lockSlot2.ok, true);
    if (!lockSlot2.ok) return;
    state = lockSlot2.state;

    const mayaApp = state.applications.find((a) => a.id === 'app-gdg-maya');
    assert.equal(mayaApp?.status, 'BACKUP');
    assert.equal(
      state.pods.find((p) => p.id === 'pod-gdg')?.status,
      'RECRUITING'
    );

    // Lock Slot 3 on pod-gdg -> all 3 slots locked -> transitions to VERIFYING
    const lockSlot3 = reviewApplication(
      state,
      {
        applicationId: 'app-gdg-rafa',
        decision: 'ACCEPTED',
        actorUserId: 'u-nadia',
      },
      FIXED_ISO
    );
    assert.equal(lockSlot3.ok, true);
    if (!lockSlot3.ok) return;
    state = lockSlot3.state;

    const verifyingPod = state.pods.find((p) => p.id === 'pod-gdg')!;
    const verifyingSlots = state.slots.filter((s) => s.podId === 'pod-gdg');
    assert.equal(verifyingPod.status, 'VERIFYING');
    assert.ok(verifyingPod.verifyingExpiresISO);

    // Gated channel remains hidden during VERIFYING even for Host/members
    assert.equal(
      canViewGatedChannel(verifyingPod, verifyingSlots, 'u-nadia'),
      false
    );

    // Mutual readiness confirmation across all 3 locked members
    const r1 = confirmLaunchReady(state, 'pod-gdg', 'u-nadia');
    assert.equal(r1.ok && r1.data.launchedNow, false);
    if (!r1.ok) return;

    const r2 = confirmLaunchReady(r1.state, 'pod-gdg', 'u-alicia');
    assert.equal(r2.ok && r2.data.launchedNow, false);
    if (!r2.ok) return;

    const r3 = confirmLaunchReady(r2.state, 'pod-gdg', 'u-rafa');
    assert.equal(r3.ok && r3.data.launchedNow, true);
    if (!r3.ok) return;
    state = r3.state;

    const launchedPod = state.pods.find((p) => p.id === 'pod-gdg')!;
    const launchedSlots = state.slots.filter((s) => s.podId === 'pod-gdg');
    assert.equal(launchedPod.status, 'LAUNCHED');

    // Channel unlocked for locked members, still gated for outsiders (u-dion)
    assert.equal(
      canViewGatedChannel(launchedPod, launchedSlots, 'u-nadia'),
      true
    );
    assert.equal(
      canViewGatedChannel(launchedPod, launchedSlots, 'u-alicia'),
      true
    );
    assert.equal(
      canViewGatedChannel(launchedPod, launchedSlots, 'u-dion'),
      false
    );
    assert.equal(canViewMemberContact(state, 'u-alicia', 'u-dion'), false);
    assert.equal(canViewMemberContact(state, 'u-alicia', 'u-nadia'), true);

    // 1-Click Wrap-Up across all 3 members -> COMPLETED + Reliability Ledger +1
    const beforeCompleted = state.users.find((u) => u.id === 'u-nadia')!
      .reliability.podsCompleted;

    const c1 = confirmCompletion(state, 'pod-gdg', 'u-nadia');
    assert.equal(c1.ok && c1.data.completedNow, false);
    if (!c1.ok) return;

    const c2 = confirmCompletion(c1.state, 'pod-gdg', 'u-alicia');
    assert.equal(c2.ok && c2.data.completedNow, false);
    if (!c2.ok) return;

    const c3 = confirmCompletion(c2.state, 'pod-gdg', 'u-rafa');
    assert.equal(c3.ok && c3.data.completedNow, true);
    if (!c3.ok) return;

    const completedPod = c3.state.pods.find((p) => p.id === 'pod-gdg')!;
    assert.equal(completedPod.status, 'COMPLETED');
    assert.equal(
      c3.state.users.find((u) => u.id === 'u-nadia')!.reliability.podsCompleted,
      beforeCompleted + 1
    );
  });

  it('handles Ghost Recovery (audit log + ghost flag vs mutual withdrawal + backup promotion)', () => {
    const seed = createSeedState(FIXED_NOW);

    // Host releases Slot 2 (Maya) on launched pod-transit due to Unresponsive and promotes backup Alicia
    const mayaBefore = seed.users.find((u) => u.id === 'u-maya')!.reliability;
    const nadiaBefore = seed.users.find((u) => u.id === 'u-nadia')!.reliability;
    const aliciaBefore = seed.users.find((u) => u.id === 'u-alicia')!.reliability;

    const released = releaseSlot(
      seed,
      {
        podId: 'pod-transit',
        slotId: 'pod-transit-slot-2',
        reason: 'Unresponsive',
        promoteApplicationId: 'app-transit-alicia-backup',
        actorUserId: 'u-nadia',
      },
      FIXED_ISO
    );
    assert.equal(released.ok, true);
    if (!released.ok) return;

    // Audit recorded
    assert.equal(released.state.releaseAudits.length, 1);
    assert.equal(released.state.releaseAudits[0].releasedUserId, 'u-maya');
    assert.equal(released.state.releaseAudits[0].promotedUserId, 'u-alicia');

    // Maya received +1 ghost flag; Pod moved to VERIFYING for Alicia's readiness check
    const mayaAfter = released.state.users.find((u) => u.id === 'u-maya')!
      .reliability;
    assert.equal(mayaAfter.ghostFlags, mayaBefore.ghostFlags + 1);
    assert.ok(mayaAfter.score < mayaBefore.score);

    const transitPod = released.state.pods.find((p) => p.id === 'pod-transit')!;
    assert.equal(transitPod.status, 'VERIFYING');

    // Promoted backup Alicia confirms readiness -> Pod returns to LAUNCHED without double-counting Nadia's podsLaunched
    const relaunched = confirmLaunchReady(
      released.state,
      'pod-transit',
      'u-alicia'
    );
    assert.equal(relaunched.ok && relaunched.data.launchedNow, true);
    if (!relaunched.ok) return;

    assert.equal(
      relaunched.state.pods.find((p) => p.id === 'pod-transit')?.status,
      'LAUNCHED'
    );
    assert.equal(
      relaunched.state.users.find((u) => u.id === 'u-nadia')!.reliability
        .podsLaunched,
      nadiaBefore.podsLaunched
    );
    assert.equal(
      relaunched.state.users.find((u) => u.id === 'u-alicia')!.reliability
        .podsLaunched,
      aliciaBefore.podsLaunched + 1
    );

    // Mutual withdrawal imposes zero ghostFlags penalty and reopens slot when no backup selected
    const mutualRelease = releaseSlot(
      relaunched.state,
      {
        podId: 'pod-transit',
        slotId: 'pod-transit-slot-3',
        reason: 'Mutual withdrawal',
        promoteApplicationId: null,
        actorUserId: 'u-nadia',
      },
      FIXED_ISO
    );
    assert.equal(mutualRelease.ok, true);
    if (!mutualRelease.ok) return;

    assert.equal(
      mutualRelease.state.users.find((u) => u.id === 'u-dion')!.reliability
        .ghostFlags,
      0
    );
    assert.equal(
      mutualRelease.state.pods.find((p) => p.id === 'pod-transit')?.status,
      'RECRUITING'
    );

    // Cannot release a teammate who has already confirmed completion
    const confirmedMaya = confirmCompletion(seed, 'pod-transit', 'u-maya');
    assert.equal(confirmedMaya.ok, true);
    if (!confirmedMaya.ok) return;
    const blockedRelease = releaseSlot(
      confirmedMaya.state,
      {
        podId: 'pod-transit',
        slotId: 'pod-transit-slot-2',
        reason: 'Unresponsive',
        promoteApplicationId: null,
        actorUserId: 'u-nadia',
      },
      FIXED_ISO
    );
    assert.equal(blockedRelease.ok, false);
  });

  it('auto-expires stale RECRUITING pods and validates profile updates', () => {
    const seed = createSeedState(FIXED_NOW);
    // Advance clock 20 days past recruitment windows
    const futureISO = new Date(
      FIXED_NOW.getTime() + 20 * 24 * 60 * 60 * 1000
    ).toISOString();

    const reconciled = reconcileExpirations(seed, futureISO);
    assert.equal(
      reconciled.pods.find((p) => p.id === 'pod-gdg')?.status,
      'EXPIRED'
    );
    // Launched and Verifying pods do not expire via recruitExpiresISO
    assert.equal(
      reconciled.pods.find((p) => p.id === 'pod-transit')?.status,
      'LAUNCHED'
    );

    const updatedProfile = updateUserProfile(seed, {
      userId: 'u-dion',
      name: 'Dion Mahendra',
      campusEmail: 'dion@gmail.com',
      university: 'Stanford University',
      major: 'Symbolic Systems',
      semester: 5,
      studentId: 'SU-2048',
      primaryRole: 'Frontend Engineer',
      skills: ['Next.js', 'TypeScript'],
      weeklyHours: '12 hrs/wk',
      preferredMode: 'Remote',
      shippedSummary: 'Shipped interactive visualization dashboard for regional datathon.',
      links: {
        github: 'https://github.com/dionmahendra',
        resume: 'https://drive.google.com/file/d/dion-cv',
      },
      contactHandle: 'Discord @dionm',
    });
    assert.equal(updatedProfile.ok, true);
    if (updatedProfile.ok) {
      const dion = updatedProfile.state.users.find((u) => u.id === 'u-dion');
      assert.equal(dion?.isCampusVerified, false);
      assert.equal(dion?.studentId, 'SU-2048');
      assert.equal(dion?.preferredMode, 'Remote');
      assert.equal(dion?.links.resume, 'https://drive.google.com/file/d/dion-cv');

      // Omitting resume key on a subsequent profile save preserves existing resume URL
      const preserved = updateUserProfile(updatedProfile.state, {
        userId: 'u-dion',
        name: 'Dion Mahendra',
        campusEmail: 'dion@stanford.edu',
        university: 'Stanford University',
        major: 'Symbolic Systems',
        semester: 5,
        primaryRole: 'Frontend Engineer',
        skills: ['Next.js', 'TypeScript'],
        weeklyHours: '12 hrs/wk',
        links: { github: 'https://github.com/dionmahendra' },
        contactHandle: 'Discord @dionm',
      });
      assert.equal(preserved.ok, true);
      if (preserved.ok) {
        assert.equal(
          preserved.state.users.find((u) => u.id === 'u-dion')?.links.resume,
          'https://drive.google.com/file/d/dion-cv'
        );
      }
    }
  });

  it('enforces strict job-seeker vetting gates on registration and authenticates credentials', () => {
    const seed = createSeedState(FIXED_NOW);

    assert.equal(isValidProfileProofUrl('https://github.com'), false);
    assert.equal(isValidProfileProofUrl('https://github.com/builder'), true);

    const baseApplication = {
      name: 'Farhan Pradipta',
      campusEmail: 'farhan.pradipta@cs.ui.ac.id',
      emailOtpVerified: true,
      password: 'Password99',
      confirmPassword: 'Password99',
      university: 'Universitas Indonesia',
      major: 'Computer Science',
      semester: 6,
      studentId: '2106750112',
      primaryRole: 'Backend & Systems Engineer',
      skills: ['Go', 'PostgreSQL', 'Docker'],
      links: {
        github: 'https://github.com/farhanpradipta',
        linkedin: 'https://linkedin.com/in/farhanpradipta',
      },
      shippedSummary:
        'Built distributed Raft key-value store in Go handling 18k ops/sec for systems lab.',
      weeklyHours: '12–16 hrs/wk',
      preferredMode: 'Hybrid' as const,
      contactHandle: 'Discord @farhanp · WA +62 812-0000-1111',
      acceptedPledge: true,
    };

    // Gate 1: Rejects non-campus consumer email, unverified OTP, weak or mismatched password
    assert.equal(
      registerApplicant(seed, {
        ...baseApplication,
        campusEmail: 'farhan@gmail.com',
      }).ok,
      false
    );
    assert.equal(
      registerApplicant(seed, {
        ...baseApplication,
        emailOtpVerified: false,
      }).ok,
      false
    );
    assert.equal(
      registerApplicant(seed, {
        ...baseApplication,
        confirmPassword: 'DifferentPassword99',
      }).ok,
      false
    );

    // Gate 2: Rejects weak password or missing Student ID
    assert.equal(
      registerApplicant(seed, {
        ...baseApplication,
        password: 'short',
      }).ok,
      false
    );
    assert.equal(
      registerApplicant(seed, {
        ...baseApplication,
        studentId: '12',
      }).ok,
      false
    );

    // Only Nodes 1 & 2 required — Nodes 3, 4, 5, and 6 (skills, links, evidence, pledge) are optional
    const minimalRegistered = registerApplicant(seed, {
      name: 'Farhan Pradipta',
      campusEmail: 'farhan.minimal@cs.ui.ac.id',
      emailOtpVerified: true,
      password: 'Password99',
      confirmPassword: 'Password99',
      university: 'Universitas Indonesia',
      major: 'Computer Science',
      semester: 6,
      studentId: '2106750112',
    });
    assert.equal(minimalRegistered.ok, true);

    // Rejects malformed bare-domain URL if supplied on optional Node 4/5
    assert.equal(
      registerApplicant(seed, {
        ...baseApplication,
        links: {
          github: 'https://github.com/',
          linkedin: 'https://linkedin.com/in/farhanpradipta',
        },
      }).ok,
      false
    );

    // Full vetted application succeeds -> sign out -> sign back in with credentials
    const registered = registerApplicant(seed, baseApplication);
    assert.equal(registered.ok, true);
    if (!registered.ok) return;

    assert.equal(registered.state.currentUserId, registered.data.userId);
    assert.equal(registered.state.isAuthenticated, true);

    const signedOut = signOutUser(registered.state);
    assert.equal(signedOut.ok, true);
    if (!signedOut.ok) return;
    assert.equal(signedOut.state.isAuthenticated, false);

    const wrongPass = authenticateUser(signedOut.state, {
      email: 'farhan.pradipta@cs.ui.ac.id',
      password: 'WrongPassword1',
    });
    assert.equal(wrongPass.ok, false);

    const signedIn = authenticateUser(signedOut.state, {
      email: 'farhan.pradipta@cs.ui.ac.id',
      password: 'Password99',
    });
    assert.equal(signedIn.ok, true);
    if (signedIn.ok) {
      assert.equal(signedIn.state.currentUserId, registered.data.userId);
      assert.equal(signedIn.state.isAuthenticated, true);
    }
  });
});
