'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import {
  COLLABORATION_MODES,
  isCampusEmail,
  isStrongPassword,
  isValidProfileProofUrl,
  MAX_SHIPPED_SUMMARY,
  MIN_APPLICANT_SKILLS,
  MIN_SHIPPED_SUMMARY,
} from '@/lib/domain';
import type { CollaborationMode, UserProfile } from '@/types/readily';
import { EmailOtpModal } from '@/components/EmailOtpModal';
import { MaterialIcon } from '@/components/MaterialIcon';
import { StatusChip } from '@/components/StatusChip';
import { StudentCredibilityCard } from '@/components/StudentCredibilityCard';

const ROLE_TRACKS = [
  'Backend & Systems Engineer',
  'Frontend & Mobile Engineer',
  'UI/UX Designer',
  'ML & Data Engineer',
  'Product & Strategy Lead',
] as const;

const SUGGESTED_SKILLS = [
  'TypeScript',
  'Go',
  'Python',
  'Next.js',
  'PostgreSQL',
  'Figma',
  'Design Systems',
  'PyTorch',
  'Financial Modeling',
  'Pitch Deck',
  'Docker',
  'SQL',
] as const;

type NodeId = 1 | 2 | 3 | 4 | 5 | 6;

const TOTAL_NODES = 6;

interface VettingNode {
  id: NodeId;
  label: string;
  passed: boolean;
  optional?: boolean;
  targetFieldId: string;
}

function StepFooter({
  step,
  canSubmitEarly,
  onPrev,
  onNext,
  submitting,
}: {
  step: NodeId;
  canSubmitEarly?: boolean;
  onPrev: () => void;
  onNext: () => void;
  submitting: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
      {step === 1 ? (
        <Link
          href="/login"
          className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          Already vetted? Sign in
        </Link>
      ) : (
        <button
          type="button"
          onClick={onPrev}
          className="g-btn-secondary px-4 py-2 text-xs"
        >
          <MaterialIcon name="arrow_back" size={15} />
          <span>Previous</span>
        </button>
      )}

      {step === TOTAL_NODES ? (
        <button
          type="submit"
          disabled={submitting}
          className="g-btn-primary px-5 py-2 text-sm"
        >
          <MaterialIcon name="verified_user" size={16} />
          <span>Complete registration</span>
        </button>
      ) : (
        <div className="flex items-center gap-2">
          {canSubmitEarly ? (
            <button
              type="submit"
              disabled={submitting}
              className="g-btn-secondary px-4 py-2 text-xs"
            >
              <MaterialIcon name="verified_user" size={15} />
              <span>Complete registration</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onNext}
            className="g-btn-primary px-4 py-2 text-xs"
          >
            <span>Next</span>
            <MaterialIcon name="arrow_forward" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

function StepHeader({
  step,
  title,
  headingRef,
  active,
}: {
  step: NodeId;
  title: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  active: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2
        ref={active ? headingRef : undefined}
        tabIndex={-1}
        className="text-base font-medium tracking-tight text-[var(--text)]"
      >
        {title}
      </h2>
      <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
        {step}/{TOTAL_NODES}
      </span>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const { handleRegister } = useReadily();

  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const [step, setStep] = useState<NodeId>(1);

  // Node 1: Account & Institutional Email OTP
  const [name, setName] = useState('');
  const [campusEmail, setCampusEmail] = useState('');
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Node 2: Academic ID
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [semester, setSemester] = useState(5);
  const [studentId, setStudentId] = useState('');

  // Node 3: Skills
  const [primaryRole, setPrimaryRole] = useState<string>(ROLE_TRACKS[0]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');

  // Node 4: Work URL
  const [github, setGithub] = useState('');
  const [figma, setFigma] = useState('');
  const [portfolio, setPortfolio] = useState('');

  // Node 5: CV / LinkedIn
  const [linkedin, setLinkedin] = useState('');
  const [resume, setResume] = useState('');

  // Node 6: Shipped Evidence & Anti-Ghosting Pledge (Optional)
  const [shippedSummary, setShippedSummary] = useState('');
  const [preferredMode, setPreferredMode] =
    useState<CollaborationMode>('Hybrid');
  const [contactHandle, setContactHandle] = useState('');
  const [acceptedPledge, setAcceptedPledge] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill)
        ? prev.filter((s) => s !== skill)
        : prev.length < 10
          ? [...prev, skill]
          : prev
    );
    if (formError) setFormError(null);
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!selectedSkills.includes(trimmed) && selectedSkills.length < 10) {
      setSelectedSkills((prev) => [...prev, trimmed]);
    }
    setCustomSkill('');
  };

  // Real-Time Any-Order 6-Node Vetting Checks
  const campusVerified = isCampusEmail(campusEmail);
  const passwordStrong = isStrongPassword(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const gate1Account =
    name.trim().length >= 3 &&
    campusVerified &&
    otpVerified &&
    passwordStrong &&
    passwordsMatch;

  const openOtpModal = () => {
    setFormError(null);
    if (!campusVerified) {
      setFormError('Enter a valid .edu or .ac.id email first.');
      document.getElementById('signup-email')?.focus();
      return;
    }
    setOtpModalOpen(true);
  };

  const handleOtpVerified = () => {
    setOtpVerified(true);
    setOtpModalOpen(false);
    requestAnimationFrame(() => {
      document.getElementById('signup-password')?.focus();
    });
  };

  const unlockCampusEmail = () => {
    setOtpVerified(false);
    setOtpModalOpen(false);
    requestAnimationFrame(() => {
      document.getElementById('signup-email')?.focus();
    });
  };
  const gate2Standing =
    university.trim().length >= 2 &&
    major.trim().length >= 2 &&
    studentId.trim().length >= 4 &&
    semester >= 1 &&
    semester <= 14;
  const gate3Skills =
    primaryRole.trim().length >= 3 &&
    selectedSkills.length >= MIN_APPLICANT_SKILLS;
  const gate4CraftProof =
    (github.trim() ? isValidProfileProofUrl(github) : false) ||
    (figma.trim() ? isValidProfileProofUrl(figma) : false) ||
    (portfolio.trim() ? isValidProfileProofUrl(portfolio) : false);
  const gate5CvProof =
    (linkedin.trim() ? isValidProfileProofUrl(linkedin) : false) ||
    (resume.trim() ? isValidProfileProofUrl(resume) : false);
  const gate6Commitment =
    shippedSummary.trim().length >= MIN_SHIPPED_SUMMARY &&
    shippedSummary.trim().length <= MAX_SHIPPED_SUMMARY &&
    contactHandle.trim().length >= 5 &&
    acceptedPledge;

  const node1FocusId =
    name.trim().length < 3
      ? 'signup-name'
      : !campusVerified
        ? 'signup-email'
        : !otpVerified
          ? 'signup-send-otp'
          : !passwordStrong
            ? 'signup-password'
            : 'signup-password-confirm';

  const node2FocusId =
    university.trim().length < 2
      ? 'signup-university'
      : major.trim().length < 2
        ? 'signup-major'
        : studentId.trim().length < 4
          ? 'signup-student-id'
          : 'signup-semester';

  const node6FocusId =
    shippedSummary.trim().length < MIN_SHIPPED_SUMMARY ||
    shippedSummary.trim().length > MAX_SHIPPED_SUMMARY
      ? 'signup-shipped'
      : contactHandle.trim().length < 5
        ? 'signup-contact'
        : 'signup-pledge';

  const vettingNodes: VettingNode[] = [
    {
      id: 1,
      label: 'Account',
      passed: gate1Account,
      targetFieldId: node1FocusId,
    },
    {
      id: 2,
      label: 'Academic ID',
      passed: gate2Standing,
      targetFieldId: node2FocusId,
    },
    {
      id: 3,
      label: '3+ Skills',
      passed: gate3Skills,
      optional: true,
      targetFieldId: 'signup-custom-skill',
    },
    {
      id: 4,
      label: 'Work URL',
      passed: gate4CraftProof,
      optional: true,
      targetFieldId: 'signup-github',
    },
    {
      id: 5,
      label: 'CV / LinkedIn',
      passed: gate5CvProof,
      optional: true,
      targetFieldId: 'signup-linkedin',
    },
    {
      id: 6,
      label: 'Evidence & pledge',
      passed: gate6Commitment,
      optional: true,
      targetFieldId: node6FocusId,
    },
  ];

  const requiredNodes = vettingNodes.filter((n) => !n.optional);
  const requiredPassedCount = requiredNodes.filter((n) => n.passed).length;

  const previewUser: UserProfile = useMemo(
    () => ({
      id: 'u-student-preview',
      name: name.trim() || 'Student Name',
      campusEmail: campusEmail.trim() || 'name@university.ac.id',
      isCampusVerified: campusVerified && otpVerified,
      university: university.trim() || 'University',
      major: major.trim() || 'Department',
      semester,
      studentId: studentId.trim() || undefined,
      primaryRole: primaryRole || ROLE_TRACKS[0],
      skills: selectedSkills,
      weeklyHours: '',
      preferredMode,
      shippedSummary: shippedSummary.trim() || undefined,
      links: {
        github: isValidProfileProofUrl(github) ? github.trim() : undefined,
        figma: isValidProfileProofUrl(figma) ? figma.trim() : undefined,
        portfolio: isValidProfileProofUrl(portfolio)
          ? portfolio.trim()
          : undefined,
        linkedin: isValidProfileProofUrl(linkedin)
          ? linkedin.trim()
          : undefined,
        resume: isValidProfileProofUrl(resume) ? resume.trim() : undefined,
      },
      contactHandle: contactHandle.trim(),
      reliability: {
        score: 100,
        podsLaunched: 0,
        podsCompleted: 0,
        ghostFlags: 0,
      },
    }),
    [
      name,
      campusEmail,
      campusVerified,
      otpVerified,
      university,
      major,
      semester,
      studentId,
      primaryRole,
      selectedSkills,
      preferredMode,
      shippedSummary,
      github,
      figma,
      portfolio,
      linkedin,
      resume,
      contactHandle,
    ]
  );

  const goToStep = (next: NodeId) => {
    setFormError(null);
    setStep(next);
    requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  };

  const advanceFromStep1 = () => {
    setFormError(null);
    if (name.trim().length < 3) {
      setFormError('Enter your full name (at least 3 characters).');
      document.getElementById('signup-name')?.focus();
      return;
    }
    if (!campusVerified) {
      setFormError('Enter a valid .edu or .ac.id institutional email.');
      document.getElementById('signup-email')?.focus();
      return;
    }
    if (!otpVerified) {
      setFormError('Verify your institutional email OTP code to continue.');
      document.getElementById('signup-send-otp')?.focus();
      return;
    }
    if (!passwordStrong) {
      setFormError('Password needs 8+ characters with a letter and number.');
      document.getElementById('signup-password')?.focus();
      return;
    }
    if (!passwordsMatch) {
      setFormError('Passwords do not match.');
      document.getElementById('signup-password-confirm')?.focus();
      return;
    }
    goToStep(2);
  };

  const focusNode = (node: VettingNode) => {
    setFormError(null);
    setStep(node.id);
    requestAnimationFrame(() => {
      document.getElementById(node.targetFieldId)?.focus();
    });
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const res = handleRegister({
      name,
      campusEmail,
      emailOtpVerified: otpVerified,
      password,
      confirmPassword,
      university,
      major,
      semester,
      studentId,
      primaryRole,
      skills: selectedSkills,
      links: {
        github: github.trim() || undefined,
        figma: figma.trim() || undefined,
        portfolio: portfolio.trim() || undefined,
        linkedin: linkedin.trim() || undefined,
        resume: resume.trim() || undefined,
      },
      shippedSummary,
      preferredMode,
      contactHandle,
      acceptedPledge,
    });

    if (!res.ok) {
      setSubmitting(false);
      setFormError(res.error);
      const firstIncomplete = vettingNodes.find(
        (n) => !n.optional && !n.passed
      );
      if (firstIncomplete) {
        setStep(firstIncomplete.id);
        requestAnimationFrame(() => {
          document.getElementById(firstIncomplete.targetFieldId)?.focus();
        });
      }
      return;
    }

    setSubmitting(true);
    router.push('/');
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-[var(--text)]"
        >
          Student registration
        </h1>

        <StatusChip
          label={`${requiredPassedCount}/${requiredNodes.length} required verified`}
          tone={requiredPassedCount === requiredNodes.length ? 'ok' : 'warn'}
          icon={
            requiredPassedCount === requiredNodes.length
              ? 'verified'
              : 'account_tree'
          }
          mono
        />
      </div>

      {/* Horizontal Connected 6-Node Vetting Progression */}
      <nav
        aria-label="Vetting progression"
        className="g-card overflow-x-auto px-4 py-4 sm:px-6"
      >
        <ol className="flex min-w-[36rem] items-start justify-between sm:min-w-0">
          {vettingNodes.map((node, idx) => {
            const isCurrentStep = step === node.id;
            const nextNode = vettingNodes[idx + 1];
            const lineDone = node.passed && Boolean(nextNode?.passed);
            const lineActive = !lineDone && isCurrentStep;

            return (
              <li
                key={node.id}
                className="flex flex-1 items-start last:flex-none"
              >
                <button
                  type="button"
                  aria-current={isCurrentStep ? 'step' : undefined}
                  onClick={() => focusNode(node)}
                  className="group flex w-20 shrink-0 flex-col items-center text-center sm:w-24"
                >
                  <span
                    className={`font-mono-tabular inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium transition-colors ${
                      node.passed
                        ? 'border-[var(--ok-text)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
                        : isCurrentStep
                          ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-tint-text)] ring-2 ring-[var(--accent-border)]'
                          : 'border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-muted)] group-hover:border-[var(--accent)] group-hover:text-[var(--text)]'
                    }`}
                  >
                    {node.passed ? (
                      <MaterialIcon name="check" size={15} />
                    ) : (
                      node.id
                    )}
                  </span>

                  <span
                    className={`mt-1.5 text-[11px] font-medium leading-tight transition-colors ${
                      node.passed
                        ? 'text-[var(--ok-text)]'
                        : isCurrentStep
                          ? 'text-[var(--text)]'
                          : 'text-[var(--text-secondary)] group-hover:text-[var(--text)]'
                    }`}
                  >
                    {node.label}
                  </span>

                  <span className="visually-hidden">
                    {node.passed
                      ? ' (Verified)'
                      : node.optional
                        ? ' (Optional)'
                        : ' (Required)'}
                  </span>
                </button>

                {nextNode ? (
                  <span
                    aria-hidden="true"
                    className={`mt-4 h-0.5 flex-1 transition-colors ${
                      lineDone
                        ? 'bg-[var(--ok-text)]'
                        : lineActive
                          ? 'bg-[var(--accent-border)]'
                          : 'bg-[var(--border)]'
                    }`}
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* 2-Column Layout: Form Left, Sticky Live Credibility Preview Right */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <form onSubmit={onSubmit} className="g-card space-y-5 p-6" noValidate>
            {/* Node 1: Account */}
            <section hidden={step !== 1} className="space-y-4">
              <StepHeader
                step={1}
                title="Account"
                headingRef={stepHeadingRef}
                active={step === 1}
              />

              <div>
                <label
                  htmlFor="signup-name"
                  className="block text-xs font-medium text-[var(--text)]"
                >
                  Full name *
                </label>
                <input
                  id="signup-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="next"
                  placeholder="Nadia Kusuma"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="signup-email"
                    className="text-xs font-medium text-[var(--text)]"
                  >
                    Institutional email *
                  </label>
                  <StatusChip
                    label={
                      otpVerified
                        ? 'Locked · OTP verified'
                        : campusVerified
                          ? 'Domain valid · Send OTP'
                          : campusEmail.trim()
                            ? 'Requires .edu / .ac.id'
                            : '.edu / .ac.id only'
                    }
                    tone={
                      otpVerified
                        ? 'ok'
                        : campusVerified
                          ? 'warn'
                          : campusEmail.trim()
                            ? 'danger'
                            : 'neutral'
                    }
                    icon={otpVerified ? 'lock' : 'school'}
                  />
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    required
                    disabled={otpVerified}
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder="name@std.stei.itb.ac.id"
                    value={campusEmail}
                    onChange={(e) => {
                      setCampusEmail(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="g-input min-w-0 flex-1 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-secondary)]"
                  />

                  {otpVerified ? (
                    <button
                      type="button"
                      onClick={unlockCampusEmail}
                      className="g-btn-secondary shrink-0 px-3.5 py-2 text-xs"
                    >
                      <MaterialIcon name="lock_open" size={14} />
                      <span>Change</span>
                    </button>
                  ) : (
                    <button
                      id="signup-send-otp"
                      type="button"
                      disabled={!campusVerified}
                      onClick={openOtpModal}
                      className="g-btn-secondary shrink-0 px-3.5 py-2 text-xs disabled:opacity-50"
                    >
                      <MaterialIcon name="mark_email_read" size={14} />
                      <span>Send OTP</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="signup-password"
                      className="text-xs font-medium text-[var(--text)]"
                    >
                      Password *
                    </label>
                    <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                      8+ · letter + num
                    </span>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="signup-password"
                      name="new-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      pattern="(?=.*[A-Za-z])(?=.*\d).{8,}"
                      autoComplete="new-password"
                      enterKeyHint="next"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      className="g-input py-2 pl-3 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-2 my-auto inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                    >
                      <MaterialIcon
                        name={showPassword ? 'visibility_off' : 'visibility'}
                        size={16}
                      />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="signup-password-confirm"
                      className="text-xs font-medium text-[var(--text)]"
                    >
                      Confirm password *
                    </label>
                    {confirmPassword ? (
                      <span
                        className={`font-mono-tabular text-[11px] font-medium ${
                          passwordsMatch
                            ? 'text-[var(--ok-text)]'
                            : 'text-[var(--danger-text)]'
                        }`}
                      >
                        {passwordsMatch ? 'Match' : 'Mismatch'}
                      </span>
                    ) : null}
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="signup-password-confirm"
                      name="confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      enterKeyHint="next"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      className="g-input py-2 pl-3 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      aria-pressed={showConfirmPassword}
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-2 my-auto inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                    >
                      <MaterialIcon
                        name={
                          showConfirmPassword ? 'visibility_off' : 'visibility'
                        }
                        size={16}
                      />
                    </button>
                  </div>
                </div>
              </div>

              <StepFooter
                step={1}
                onPrev={() => goToStep(1)}
                onNext={advanceFromStep1}
                submitting={submitting}
              />
            </section>

            {/* Node 2: Academic ID */}
            <section hidden={step !== 2} className="space-y-4">
              <StepHeader
                step={2}
                title="Academic ID"
                headingRef={stepHeadingRef}
                active={step === 2}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="signup-university"
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    University *
                  </label>
                  <input
                    id="signup-university"
                    name="university"
                    type="text"
                    required
                    autoComplete="organization"
                    enterKeyHint="next"
                    placeholder="ITB"
                    value={university}
                    onChange={(e) => {
                      setUniversity(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="g-input mt-1.5 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-major"
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Major / Department *
                  </label>
                  <input
                    id="signup-major"
                    name="major"
                    type="text"
                    required
                    enterKeyHint="next"
                    placeholder="Informatics"
                    value={major}
                    onChange={(e) => {
                      setMajor(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="g-input mt-1.5 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="signup-student-id"
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Student / Academic ID *
                  </label>
                  <input
                    id="signup-student-id"
                    name="studentId"
                    type="text"
                    required
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    placeholder="13523041"
                    value={studentId}
                    onChange={(e) => {
                      setStudentId(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-semester"
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Current semester *
                  </label>
                  <input
                    id="signup-semester"
                    name="semester"
                    type="number"
                    required
                    min={1}
                    max={14}
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value) || 1)}
                    className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <StepFooter
                step={2}
                canSubmitEarly={
                  requiredPassedCount === requiredNodes.length
                }
                onPrev={() => goToStep(1)}
                onNext={() => goToStep(3)}
                submitting={submitting}
              />
            </section>

            {/* Node 3: Skills */}
            <section hidden={step !== 3} className="space-y-4">
              <StepHeader
                step={3}
                title="Skills"
                headingRef={stepHeadingRef}
                active={step === 3}
              />

              <fieldset>
                <legend className="text-xs font-medium text-[var(--text)]">
                  Primary role track
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ROLE_TRACKS.map((track) => (
                    <label
                      key={track}
                      className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]"
                    >
                      <input
                        type="radio"
                        name="primaryRole"
                        value={track}
                        checked={primaryRole === track}
                        onChange={() => setPrimaryRole(track)}
                        className="visually-hidden"
                      />
                      <span>{track}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text)]">
                    Skills
                  </span>
                  <StatusChip
                    label={gate3Skills ? '3+ skills ready' : 'Optional'}
                    tone={gate3Skills ? 'ok' : 'neutral'}
                  />
                </div>

                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.map((skill) => {
                    const active = selectedSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleSkill(skill)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[var(--accent-border)] bg-[var(--accent-tint)] text-[var(--accent-tint-text)]'
                            : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                        }`}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2 flex gap-2">
                  <label htmlFor="signup-custom-skill" className="visually-hidden">
                    Custom skill
                  </label>
                  <input
                    id="signup-custom-skill"
                    name="customSkill"
                    type="text"
                    placeholder="Add custom skill..."
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        addCustomSkill();
                      }
                    }}
                    className="g-input px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addCustomSkill}
                    className="g-btn-secondary shrink-0 px-3.5 py-1 text-xs"
                  >
                    Add
                  </button>
                </div>
              </div>

              <StepFooter
                step={3}
                canSubmitEarly={
                  requiredPassedCount === requiredNodes.length
                }
                onPrev={() => goToStep(2)}
                onNext={() => goToStep(4)}
                submitting={submitting}
              />
            </section>

            {/* Node 4: Work URL */}
            <section hidden={step !== 4} className="space-y-4">
              <StepHeader
                step={4}
                title="Work URL"
                headingRef={stepHeadingRef}
                active={step === 4}
              />

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text)]">
                    Portfolio links
                  </span>
                  <StatusChip
                    label={gate4CraftProof ? 'Artifact ready' : 'Optional'}
                    tone={gate4CraftProof ? 'ok' : 'neutral'}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="signup-github"
                      className="block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      GitHub URL
                    </label>
                    <input
                      id="signup-github"
                      name="github"
                      type="url"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="https://github.com/username"
                      value={github}
                      onChange={(e) => {
                        setGithub(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      className="g-input mt-1 px-3 py-1.5 text-xs"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-figma"
                      className="block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      Figma / Behance URL
                    </label>
                    <input
                      id="signup-figma"
                      name="figma"
                      type="url"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="https://figma.com/@username"
                      value={figma}
                      onChange={(e) => {
                        setFigma(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      className="g-input mt-1 px-3 py-1.5 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="signup-portfolio"
                      className="block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      Portfolio URL
                    </label>
                    <input
                      id="signup-portfolio"
                      name="portfolio"
                      type="url"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="https://yourname.dev"
                      value={portfolio}
                      onChange={(e) => {
                        setPortfolio(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      className="g-input mt-1 px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              <StepFooter
                step={4}
                canSubmitEarly={
                  requiredPassedCount === requiredNodes.length
                }
                onPrev={() => goToStep(3)}
                onNext={() => goToStep(5)}
                submitting={submitting}
              />
            </section>

            {/* Node 5: CV / LinkedIn */}
            <section hidden={step !== 5} className="space-y-4">
              <StepHeader
                step={5}
                title="CV / LinkedIn"
                headingRef={stepHeadingRef}
                active={step === 5}
              />

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text)]">
                    Profile links
                  </span>
                  <StatusChip
                    label={gate5CvProof ? 'CV / LinkedIn ready' : 'Optional'}
                    tone={gate5CvProof ? 'ok' : 'neutral'}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="signup-linkedin"
                      className="block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      LinkedIn URL
                    </label>
                    <input
                      id="signup-linkedin"
                      name="linkedin"
                      type="url"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="https://linkedin.com/in/username"
                      value={linkedin}
                      onChange={(e) => {
                        setLinkedin(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      className="g-input mt-1 px-3 py-1.5 text-xs"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-resume"
                      className="block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      CV / Resume URL
                    </label>
                    <input
                      id="signup-resume"
                      name="resume"
                      type="url"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="https://drive.google.com/file/..."
                      value={resume}
                      onChange={(e) => {
                        setResume(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      className="g-input mt-1 px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              <StepFooter
                step={5}
                canSubmitEarly={
                  requiredPassedCount === requiredNodes.length
                }
                onPrev={() => goToStep(4)}
                onNext={() => goToStep(6)}
                submitting={submitting}
              />
            </section>

            {/* Node 6: Shipped Evidence & Anti-Ghosting Pledge (Optional) */}
            <section hidden={step !== 6} className="space-y-4">
              <StepHeader
                step={6}
                title="Evidence & pledge"
                headingRef={stepHeadingRef}
                active={step === 6}
              />

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="signup-shipped"
                    className="text-xs font-medium text-[var(--text)]"
                  >
                    Shipped work evidence
                  </label>
                  <StatusChip
                    label={gate6Commitment ? 'Complete' : 'Optional'}
                    tone={gate6Commitment ? 'ok' : 'neutral'}
                  />
                </div>
                <textarea
                  id="signup-shipped"
                  name="shippedSummary"
                  rows={3}
                  maxLength={MAX_SHIPPED_SUMMARY}
                  placeholder="Shipped build, role & outcome..."
                  value={shippedSummary}
                  onChange={(e) => {
                    setShippedSummary(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <fieldset>
                <legend className="text-xs font-medium text-[var(--text)]">
                  Preferred mode
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {COLLABORATION_MODES.map((m) => (
                    <label
                      key={m}
                      className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 text-xs font-medium text-[var(--text-secondary)] has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]"
                    >
                      <input
                        type="radio"
                        name="preferredMode"
                        value={m}
                        checked={preferredMode === m}
                        onChange={() => setPreferredMode(m)}
                        className="visually-hidden"
                      />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="signup-contact"
                    className="text-xs font-medium text-[var(--text)]"
                  >
                    Direct contact handle
                  </label>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                    <MaterialIcon name="lock" size={14} />
                    <span>Members only</span>
                  </span>
                </div>
                <input
                  id="signup-contact"
                  name="contactHandle"
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="done"
                  placeholder="Discord @handle · WA +62..."
                  value={contactHandle}
                  onChange={(e) => {
                    setContactHandle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <label
                htmlFor="signup-pledge"
                className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs text-[var(--text)] has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent-tint)]"
              >
                <input
                  id="signup-pledge"
                  name="acceptedPledge"
                  type="checkbox"
                  checked={acceptedPledge}
                  onChange={(e) => {
                    setAcceptedPledge(e.target.checked);
                    if (formError) setFormError(null);
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <span className="font-medium">
                  I honor locked slots; unexcused drops record +1 ghost flag.
                </span>
              </label>

              <StepFooter
                step={6}
                onPrev={() => goToStep(5)}
                onNext={() => goToStep(6)}
                submitting={submitting}
              />
            </section>

            {formError ? (
              <div
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--danger-text)]"
              >
                <MaterialIcon name="error" size={15} />
                <span>{formError}</span>
              </div>
            ) : null}
          </form>
        </div>

        {/* Right Column: Sticky Live Credibility Preview Only */}
        <aside className="lg:col-span-6">
          <div className="space-y-2 lg:sticky lg:top-6">
            <div className="flex items-baseline justify-between px-1">
              <h2 className="text-sm font-medium text-[var(--text)]">
                Credibility preview
              </h2>
              <span className="text-xs text-[var(--text-muted)]">Live</span>
            </div>
            <StudentCredibilityCard
              user={previewUser}
              canViewContact={Boolean(contactHandle.trim())}
            />
          </div>
        </aside>
      </div>

      <EmailOtpModal
        open={otpModalOpen}
        email={campusEmail.trim()}
        onVerified={handleOtpVerified}
        onClose={() => setOtpModalOpen(false)}
      />
    </div>
  );
}
