'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useReadily } from '@/context/ReadilyContext';
import { SSR_ANCHOR_DATE } from '@/data/seed';
import {
  COLLABORATION_MODES,
  extractDomainHost,
  formatShortDate,
  GOAL_CATEGORIES,
  isValidHttpsUrl,
  isValidOrganizerEmail,
  isValidProfileProofUrl,
  MAX_SLOTS,
  MIN_SLOTS,
} from '@/lib/domain';
import type {
  CollaborationMode,
  Competition,
  GoalCategory,
  OrganizerType,
} from '@/types/readily';
import { CompetitionFlyer } from '@/components/CompetitionFlyer';
import { MaterialIcon } from '@/components/MaterialIcon';
import { StatusChip } from '@/components/StatusChip';

type GateStep = 1 | 2 | 3 | 4;

const ORGANIZER_TYPE_OPTIONS: readonly {
  value: OrganizerType;
  label: string;
  icon: string;
}[] = [
  { value: 'COMPANY', label: 'Company', icon: 'apartment' },
  { value: 'NONPROFIT', label: 'Nonprofit', icon: 'volunteer_activism' },
  { value: 'UNIVERSITY', label: 'University / Org', icon: 'school' },
];

function futureDateInput(baseMs: number, daysAhead: number): string {
  return new Date(baseMs + daysAhead * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function inferTitleFromFile(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 70);
}

export default function PostCompetitionPage() {
  const router = useRouter();
  const { handleCreateCompetition } = useReadily();
  const baseId = useId();
  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const [step, setStep] = useState<GateStep>(1);

  // Gate 1: Organization & Representative Identity
  const [organizerType, setOrganizerType] = useState<OrganizerType>('COMPANY');
  const [organizerName, setOrganizerName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  // Gate 2: Public Verification Proof
  const [officialUrl, setOfficialUrl] = useState('');
  const [verificationProofUrl, setVerificationProofUrl] = useState('');

  // Gate 3: Event Details & Poster
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Hackathon');
  const [mode, setMode] = useState<CollaborationMode>('Hybrid');
  const [scopeLabel, setScopeLabel] = useState('National · Undergrad');
  const [summary, setSummary] = useState('');
  const [fileName, setFileName] = useState('');
  const [flyerImageUrl, setFlyerImageUrl] = useState<string | undefined>(
    undefined
  );

  // Gate 4: Rules, Deadlines & Declaration
  const [minTeamSize, setMinTeamSize] = useState(2);
  const [maxTeamSize, setMaxTeamSize] = useState(4);
  const [regDate, setRegDate] = useState(() =>
    futureDateInput(SSR_ANCHOR_DATE.getTime(), 12)
  );
  const [subDate, setSubDate] = useState(() =>
    futureDateInput(SSR_ANCHOR_DATE.getTime(), 21)
  );
  const [acceptedDeclaration, setAcceptedDeclaration] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailDomainOk = isValidOrganizerEmail(contactEmail);
  const officialUrlOk = isValidHttpsUrl(officialUrl);
  const proofUrlOk = isValidProfileProofUrl(verificationProofUrl);

  const emailHost = extractDomainHost(contactEmail);
  const officialHost = extractDomainHost(officialUrl);
  const proofHost = extractDomainHost(verificationProofUrl);
  const domainMatched =
    Boolean(emailHost) &&
    ((Boolean(officialHost) &&
      (officialHost === emailHost || officialHost.endsWith(`.${emailHost}`))) ||
      (Boolean(proofHost) &&
        (proofHost === emailHost || proofHost.endsWith(`.${emailHost}`))));

  const regMs = regDate ? Date.parse(`${regDate}T23:59:59`) : Number.NaN;
  const subMs = subDate ? Date.parse(`${subDate}T23:59:59`) : Number.NaN;
  const datesOk = !Number.isNaN(regMs) && !Number.isNaN(subMs) && subMs >= regMs;

  const gates = useMemo(
    () => [
      {
        id: 1 as GateStep,
        label: 'Organization',
        passed:
          organizerName.trim().length >= 2 &&
          contactName.trim().length >= 2 &&
          emailDomainOk,
      },
      {
        id: 2 as GateStep,
        label: 'Verification',
        passed: officialUrlOk && proofUrlOk,
      },
      {
        id: 3 as GateStep,
        label: 'Event & Flyer',
        passed: title.trim().length >= 4 && summary.trim().length >= 12,
      },
      {
        id: 4 as GateStep,
        label: 'Rules & Publish',
        passed:
          minTeamSize >= MIN_SLOTS &&
          maxTeamSize <= MAX_SLOTS &&
          minTeamSize <= maxTeamSize &&
          datesOk &&
          acceptedDeclaration,
      },
    ],
    [
      organizerName,
      contactName,
      emailDomainOk,
      officialUrlOk,
      proofUrlOk,
      title,
      summary,
      minTeamSize,
      maxTeamSize,
      datesOk,
      acceptedDeclaration,
    ]
  );

  const passedCount = gates.filter((g) => g.passed).length;

  const previewCompetition = useMemo<Competition>(() => {
    const regISO = !Number.isNaN(regMs)
      ? new Date(regMs).toISOString()
      : new Date(SSR_ANCHOR_DATE.getTime() + 12 * 86400000).toISOString();
    const subISO = !Number.isNaN(subMs)
      ? new Date(subMs).toISOString()
      : new Date(SSR_ANCHOR_DATE.getTime() + 21 * 86400000).toISOString();

    return {
      id: 'preview',
      title: title.trim() || 'Competition Title',
      organizerName: organizerName.trim() || 'Organizer Name',
      organizerType,
      contactName: contactName.trim() || undefined,
      contactEmail: contactEmail.trim() || undefined,
      verificationProofUrl: verificationProofUrl.trim() || undefined,
      tier: 'OFFICIAL',
      category,
      summary:
        summary.trim() || 'Theme, tracks, and evaluation focus.',
      mode,
      scopeLabel: scopeLabel.trim() || 'Open · University',
      minTeamSize,
      maxTeamSize,
      registrationDeadlineISO: regISO,
      submissionDeadlineISO: subISO,
      officialUrl: officialUrl.trim() || 'https://example.org',
      flyerImageUrl,
      flyerVariant: 1,
      createdByUserId: null,
      createdAtISO: SSR_ANCHOR_DATE.toISOString(),
    };
  }, [
    title,
    organizerName,
    organizerType,
    contactName,
    contactEmail,
    verificationProofUrl,
    category,
    summary,
    mode,
    scopeLabel,
    minTeamSize,
    maxTeamSize,
    regMs,
    subMs,
    officialUrl,
    flyerImageUrl,
  ]);

  const goToStep = (next: GateStep) => {
    setFormError(null);
    setStep(next);
    requestAnimationFrame(() => stepHeadingRef.current?.focus());
  };

  const validateCurrentStep = (): boolean => {
    setFormError(null);
    if (step === 1) {
      if (organizerName.trim().length < 2) {
        setFormError('Enter organizer name (2–60 characters).');
        return false;
      }
      if (contactName.trim().length < 2) {
        setFormError('Enter representative name.');
        return false;
      }
      if (!emailDomainOk) {
        setFormError('Use an official org or .edu email domain.');
        return false;
      }
    }
    if (step === 2) {
      if (!officialUrlOk) {
        setFormError('Enter an https:// official event URL.');
        return false;
      }
      if (!proofUrlOk) {
        setFormError('Enter an https:// public announcement URL.');
        return false;
      }
    }
    if (step === 3) {
      if (title.trim().length < 4) {
        setFormError('Title requires 4–80 characters.');
        return false;
      }
      if (summary.trim().length < 12) {
        setFormError('Summary requires 12–240 characters.');
        return false;
      }
    }
    return true;
  };

  const onNext = () => {
    if (!validateCurrentStep()) return;
    if (step < 4) {
      goToStep((step + 1) as GateStep);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (!title.trim()) {
      setTitle(inferTitleFromFile(file.name));
    }
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setFlyerImageUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setFlyerImageUrl(undefined);
    }
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const firstFailed = gates.find((g) => !g.passed);
    if (firstFailed && firstFailed.id !== step) {
      setStep(firstFailed.id);
      setFormError(`Complete ${firstFailed.label} checks first.`);
      return;
    }

    if (!datesOk) {
      setFormError('Submission deadline must follow registration.');
      return;
    }
    if (!acceptedDeclaration) {
      setFormError('Confirm organizer representation to publish.');
      return;
    }

    setSubmitting(true);
    const res = handleCreateCompetition({
      title,
      organizerName,
      organizerType,
      contactName,
      contactEmail,
      verificationProofUrl,
      acceptedDeclaration,
      tier: 'OFFICIAL',
      category,
      summary,
      mode,
      scopeLabel,
      minTeamSize,
      maxTeamSize,
      registrationDeadlineISO: new Date(`${regDate}T23:59:59`).toISOString(),
      submissionDeadlineISO: new Date(`${subDate}T23:59:59`).toISOString(),
      officialUrl,
      flyerImageUrl,
    });

    if (!res.ok) {
      setSubmitting(false);
      setFormError(res.error);
      return;
    }

    router.push(`/competitions/${res.data.competitionId}`);
  };

  const orgTypeLabel =
    ORGANIZER_TYPE_OPTIONS.find((o) => o.value === organizerType)?.label ??
    'Organization';

  return (
    <div className="space-y-6">
      {/* Page Title & Verification Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-[var(--text)]"
        >
          Post competition
        </h1>

        <StatusChip
          label={`${passedCount}/4 gates verified`}
          tone={passedCount === 4 ? 'ok' : 'warn'}
          icon={passedCount === 4 ? 'verified' : 'verified_user'}
          mono
        />
      </div>

      {/* Horizontal Connected 4-Gate Credibility Stepper */}
      <nav
        aria-label="Organizer verification"
        className="g-card overflow-x-auto px-4 py-4 sm:px-6"
      >
        <ol className="flex min-w-[28rem] items-start justify-between sm:min-w-0">
          {gates.map((node, idx) => {
            const isCurrent = step === node.id;
            const nextNode = gates[idx + 1];
            const lineDone = node.passed && Boolean(nextNode?.passed);
            const lineActive = !lineDone && isCurrent;

            return (
              <li
                key={node.id}
                className="flex flex-1 items-start last:flex-none"
              >
                <button
                  type="button"
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => goToStep(node.id)}
                  className="group flex w-24 shrink-0 flex-col items-center text-center sm:w-28"
                >
                  <span
                    className={`font-mono-tabular inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium transition-colors ${
                      node.passed
                        ? 'border-[var(--ok-text)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
                        : isCurrent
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
                        : isCurrent
                          ? 'text-[var(--text)]'
                          : 'text-[var(--text-secondary)] group-hover:text-[var(--text)]'
                    }`}
                  >
                    {node.label}
                  </span>

                  <span className="visually-hidden">
                    {node.passed ? ' (Verified)' : ' (Required)'}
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

      {/* 2-Column Layout: Form Left, Sticky Live Listing Preview Right */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <form onSubmit={onSubmit} className="g-card space-y-5 p-6" noValidate>
            {/* Gate 1: Organization & Representative */}
            <section hidden={step !== 1} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  ref={step === 1 ? stepHeadingRef : undefined}
                  tabIndex={-1}
                  className="text-base font-medium tracking-tight text-[var(--text)]"
                >
                  Organization
                </h2>
                <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                  1/4
                </span>
              </div>

              <fieldset>
                <legend className="text-xs font-medium text-[var(--text)]">
                  Organizer type *
                </legend>
                <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                  {ORGANIZER_TYPE_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-medium text-[var(--text-secondary)] has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]"
                    >
                      <input
                        type="radio"
                        name="organizerType"
                        value={opt.value}
                        checked={organizerType === opt.value}
                        onChange={() => setOrganizerType(opt.value)}
                        className="visually-hidden"
                      />
                      <MaterialIcon name={opt.icon} size={16} />
                      <span className="truncate">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${baseId}-org`}
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Organizer name *
                  </label>
                  <input
                    id={`${baseId}-org`}
                    name="organizerName"
                    type="text"
                    required
                    maxLength={60}
                    placeholder="GDG Bandung / Acme Corp"
                    value={organizerName}
                    onChange={(e) => setOrganizerName(e.target.value)}
                    className="g-input mt-1.5 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-rep`}
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Representative *
                  </label>
                  <input
                    id={`${baseId}-rep`}
                    name="contactName"
                    type="text"
                    required
                    maxLength={60}
                    placeholder="Rina Kusuma · Program Lead"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="g-input mt-1.5 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${baseId}-email`}
                    className="text-xs font-medium text-[var(--text)]"
                  >
                    Official contact email *
                  </label>
                  <StatusChip
                    label={emailDomainOk ? 'Domain verified' : 'Org / .edu domain'}
                    tone={emailDomainOk ? 'ok' : 'neutral'}
                    icon={emailDomainOk ? 'verified' : 'domain'}
                  />
                </div>
                <input
                  id={`${baseId}-email`}
                  name="contactEmail"
                  type="email"
                  required
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="programs@organization.org"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>
            </section>

            {/* Gate 2: Public Verification Proof */}
            <section hidden={step !== 2} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  ref={step === 2 ? stepHeadingRef : undefined}
                  tabIndex={-1}
                  className="text-base font-medium tracking-tight text-[var(--text)]"
                >
                  Verification
                </h2>
                <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                  2/4
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${baseId}-official-url`}
                    className="text-xs font-medium text-[var(--text)]"
                  >
                    Official event URL *
                  </label>
                  {officialUrlOk ? (
                    <StatusChip label={officialHost} tone="ok" icon="link" />
                  ) : null}
                </div>
                <input
                  id={`${baseId}-official-url`}
                  name="officialUrl"
                  type="url"
                  required
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="https://organization.org/hackfest"
                  value={officialUrl}
                  onChange={(e) => setOfficialUrl(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${baseId}-proof-url`}
                    className="text-xs font-medium text-[var(--text)]"
                  >
                    Public announcement URL *
                  </label>
                  {proofUrlOk ? (
                    <StatusChip
                      label={domainMatched ? 'Domain match' : 'Proof linked'}
                      tone="ok"
                      icon={domainMatched ? 'verified' : 'check_circle'}
                    />
                  ) : null}
                </div>
                <input
                  id={`${baseId}-proof-url`}
                  name="verificationProofUrl"
                  type="url"
                  required
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="https://linkedin.com/company/..."
                  value={verificationProofUrl}
                  onChange={(e) => setVerificationProofUrl(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>
            </section>

            {/* Gate 3: Event & Flyer */}
            <section hidden={step !== 3} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  ref={step === 3 ? stepHeadingRef : undefined}
                  tabIndex={-1}
                  className="text-base font-medium tracking-tight text-[var(--text)]"
                >
                  Event & Flyer
                </h2>
                <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                  3/4
                </span>
              </div>

              <div>
                <label
                  htmlFor={`${baseId}-flyer`}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <MaterialIcon
                      name="image"
                      size={20}
                      className="text-[var(--accent)]"
                    />
                    <span className="truncate font-medium text-[var(--text)]">
                      {fileName || 'Upload poster flyer (optional)'}
                    </span>
                  </span>
                  <span className="shrink-0 text-[var(--text-muted)]">
                    PNG, JPG
                  </span>
                  <input
                    id={`${baseId}-flyer`}
                    name="flyerFile"
                    type="file"
                    accept="image/*"
                    onChange={onFileChange}
                    className="visually-hidden"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${baseId}-title`}
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Competition title *
                  </label>
                  <input
                    id={`${baseId}-title`}
                    name="title"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="ASEAN Fintech Cup 2026"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="g-input mt-1.5 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-scope`}
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Scope
                  </label>
                  <input
                    id={`${baseId}-scope`}
                    name="scopeLabel"
                    type="text"
                    maxLength={40}
                    placeholder="National · Undergrad"
                    value={scopeLabel}
                    onChange={(e) => setScopeLabel(e.target.value)}
                    className="g-input mt-1.5 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="text-xs font-medium text-[var(--text)]">
                  Category *
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {GOAL_CATEGORIES.map((cat) => (
                    <label
                      key={cat}
                      className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]"
                    >
                      <input
                        type="radio"
                        name="compCategory"
                        value={cat}
                        checked={category === cat}
                        onChange={() => setCategory(cat)}
                        className="visually-hidden"
                      />
                      <span>{cat}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-xs font-medium text-[var(--text)]">
                  Mode *
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {COLLABORATION_MODES.map((m) => (
                    <label
                      key={m}
                      className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] has-[:checked]:border-[var(--accent-border)] has-[:checked]:bg-[var(--accent-tint)] has-[:checked]:text-[var(--accent-tint-text)]"
                    >
                      <input
                        type="radio"
                        name="compMode"
                        value={m}
                        checked={mode === m}
                        onChange={() => setMode(m)}
                        className="visually-hidden"
                      />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor={`${baseId}-summary`}
                    className="text-xs font-medium text-[var(--text)]"
                  >
                    Summary *
                  </label>
                  <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                    {summary.trim().length}/240
                  </span>
                </div>
                <textarea
                  id={`${baseId}-summary`}
                  name="summary"
                  rows={3}
                  required
                  minLength={12}
                  maxLength={240}
                  placeholder="Theme, tracks & judging focus..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="g-input mt-1.5 px-3 py-2 text-sm"
                />
              </div>
            </section>

            {/* Gate 4: Rules, Deadlines & Declaration */}
            <section hidden={step !== 4} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  ref={step === 4 ? stepHeadingRef : undefined}
                  tabIndex={-1}
                  className="text-base font-medium tracking-tight text-[var(--text)]"
                >
                  Rules & Publish
                </h2>
                <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                  4/4
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${baseId}-min`}
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Min team *
                  </label>
                  <input
                    id={`${baseId}-min`}
                    name="minTeamSize"
                    type="number"
                    min={MIN_SLOTS}
                    max={maxTeamSize}
                    value={minTeamSize}
                    onChange={(e) =>
                      setMinTeamSize(
                        Math.max(
                          MIN_SLOTS,
                          Math.min(
                            maxTeamSize,
                            Number(e.target.value) || MIN_SLOTS
                          )
                        )
                      )
                    }
                    className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-max`}
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Max team *
                  </label>
                  <input
                    id={`${baseId}-max`}
                    name="maxTeamSize"
                    type="number"
                    min={minTeamSize}
                    max={MAX_SLOTS}
                    value={maxTeamSize}
                    onChange={(e) =>
                      setMaxTeamSize(
                        Math.max(
                          minTeamSize,
                          Math.min(
                            MAX_SLOTS,
                            Number(e.target.value) || MAX_SLOTS
                          )
                        )
                      )
                    }
                    className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${baseId}-reg`}
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Registration closes *
                  </label>
                  <input
                    id={`${baseId}-reg`}
                    name="regDate"
                    type="date"
                    required
                    value={regDate}
                    onChange={(e) => setRegDate(e.target.value)}
                    className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-sub`}
                    className="block text-xs font-medium text-[var(--text)]"
                  >
                    Submission due *
                  </label>
                  <input
                    id={`${baseId}-sub`}
                    name="subDate"
                    type="date"
                    required
                    value={subDate}
                    onChange={(e) => setSubDate(e.target.value)}
                    className="g-input font-mono-tabular mt-1.5 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="g-card-subtle flex cursor-pointer items-start gap-3 p-3.5 text-xs text-[var(--text)]">
                <input
                  type="checkbox"
                  name="acceptedDeclaration"
                  checked={acceptedDeclaration}
                  onChange={(e) => setAcceptedDeclaration(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <span>
                  I represent this organizer and confirm public rules.
                </span>
              </label>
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

            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => goToStep((step - 1) as GateStep)}
                  className="g-btn-secondary px-4 py-1.5 text-sm"
                >
                  <MaterialIcon name="arrow_back" size={15} />
                  <span>Back</span>
                </button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={onNext}
                  className="g-btn-primary px-5 py-1.5 text-sm"
                >
                  <span>Next</span>
                  <MaterialIcon name="arrow_forward" size={15} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="g-btn-primary px-5 py-1.5 text-sm"
                >
                  <MaterialIcon name="campaign" size={16} />
                  <span>Publish competition</span>
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right Column: Live Listing & Credibility Preview */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="g-card sticky top-6 overflow-hidden p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Live preview
              </span>
              <StatusChip
                label={
                  gates[0].passed && gates[1].passed
                    ? 'Verified organizer'
                    : 'Pending checks'
                }
                tone={gates[0].passed && gates[1].passed ? 'ok' : 'neutral'}
                icon={
                  gates[0].passed && gates[1].passed ? 'verified' : 'schedule'
                }
              />
            </div>

            <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
              <CompetitionFlyer competition={previewCompetition} variant="card" />
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="text-base font-semibold tracking-tight text-[var(--text)]">
                {previewCompetition.title}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <StatusChip label={category} tone="neutral" />
                <StatusChip label={mode} tone="neutral" />
                <StatusChip label={orgTypeLabel} tone="neutral" />
              </div>

              <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {previewCompetition.summary}
              </p>

              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center justify-between gap-2">
                  <span>Organizer</span>
                  <span className="truncate font-medium text-[var(--text)]">
                    {previewCompetition.organizerName}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Domain</span>
                  <span className="font-mono-tabular truncate text-[var(--text)]">
                    {emailHost || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Team size</span>
                  <span className="font-mono-tabular text-[var(--text)]">
                    {minTeamSize}–{maxTeamSize}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Dates</span>
                  <span className="font-mono-tabular text-[var(--text)]">
                    {formatShortDate(previewCompetition.registrationDeadlineISO)}{' '}
                    – {formatShortDate(previewCompetition.submissionDeadlineISO)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
