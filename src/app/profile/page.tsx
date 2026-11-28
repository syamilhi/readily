'use client';

import React, { useEffect, useId, useMemo, useState } from 'react';
import { useReadily } from '@/context/ReadilyContext';
import { isCampusEmail } from '@/lib/domain';
import type { UserProfile } from '@/types/readily';
import { MaterialIcon } from '@/components/MaterialIcon';
import { StatusChip } from '@/components/StatusChip';
import { StudentCredibilityCard } from '@/components/StudentCredibilityCard';

export default function ProfilePage() {
  const { currentUser, handleUpdateProfile, resetData } = useReadily();
  const baseId = useId();

  const [name, setName] = useState(currentUser.name);
  const [campusEmail, setCampusEmail] = useState(currentUser.campusEmail);
  const [university, setUniversity] = useState(currentUser.university);
  const [major, setMajor] = useState(currentUser.major);
  const [semester, setSemester] = useState(currentUser.semester);
  const [primaryRole, setPrimaryRole] = useState(currentUser.primaryRole);
  const [weeklyHours, setWeeklyHours] = useState(currentUser.weeklyHours);
  const [skillsRaw, setSkillsRaw] = useState(currentUser.skills.join(', '));
  const [github, setGithub] = useState(currentUser.links.github ?? '');
  const [figma, setFigma] = useState(currentUser.links.figma ?? '');
  const [behance, setBehance] = useState(currentUser.links.behance ?? '');
  const [portfolio, setPortfolio] = useState(
    currentUser.links.portfolio ?? ''
  );
  const [linkedin, setLinkedin] = useState(currentUser.links.linkedin ?? '');
  const [contactHandle, setContactHandle] = useState(
    currentUser.contactHandle
  );

  useEffect(() => {
    setName(currentUser.name);
    setCampusEmail(currentUser.campusEmail);
    setUniversity(currentUser.university);
    setMajor(currentUser.major);
    setSemester(currentUser.semester);
    setPrimaryRole(currentUser.primaryRole);
    setWeeklyHours(currentUser.weeklyHours);
    setSkillsRaw(currentUser.skills.join(', '));
    setGithub(currentUser.links.github ?? '');
    setFigma(currentUser.links.figma ?? '');
    setBehance(currentUser.links.behance ?? '');
    setPortfolio(currentUser.links.portfolio ?? '');
    setLinkedin(currentUser.links.linkedin ?? '');
    setContactHandle(currentUser.contactHandle);
  }, [currentUser]);

  const parsedSkills = useMemo(
    () =>
      skillsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [skillsRaw]
  );

  const previewProfile: UserProfile = useMemo(
    () => ({
      ...currentUser,
      name: name.trim() || currentUser.name,
      campusEmail: campusEmail.trim() || currentUser.campusEmail,
      isCampusVerified: isCampusEmail(campusEmail),
      university: university.trim() || currentUser.university,
      major: major.trim() || currentUser.major,
      semester,
      primaryRole: primaryRole.trim() || currentUser.primaryRole,
      weeklyHours: weeklyHours.trim() || currentUser.weeklyHours,
      skills: parsedSkills.length > 0 ? parsedSkills : currentUser.skills,
      links: {
        github: github.trim() || undefined,
        figma: figma.trim() || undefined,
        behance: behance.trim() || undefined,
        portfolio: portfolio.trim() || undefined,
        linkedin: linkedin.trim() || undefined,
      },
      contactHandle: contactHandle.trim() || currentUser.contactHandle,
    }),
    [
      currentUser,
      name,
      campusEmail,
      university,
      major,
      semester,
      primaryRole,
      weeklyHours,
      parsedSkills,
      github,
      figma,
      behance,
      portfolio,
      linkedin,
      contactHandle,
    ]
  );

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleUpdateProfile({
      name,
      campusEmail,
      university,
      major,
      semester,
      primaryRole,
      skills: parsedSkills,
      weeklyHours,
      links: {
        github: github.trim() || undefined,
        figma: figma.trim() || undefined,
        behance: behance.trim() || undefined,
        portfolio: portfolio.trim() || undefined,
        linkedin: linkedin.trim() || undefined,
      },
      contactHandle,
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1
          id="main-title"
          tabIndex={-1}
          className="text-2xl font-medium tracking-tight text-[var(--text)]"
        >
          Profile
        </h1>

        <button
          type="button"
          onClick={resetData}
          className="g-btn-secondary px-3.5 py-1.5 text-xs"
        >
          <MaterialIcon name="restart_alt" size={15} />
          <span>Reset workspace</span>
        </button>
      </div>

      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
            Credibility card
          </h2>
          <span className="text-xs text-[var(--text-secondary)]">Preview</span>
        </div>
        <StudentCredibilityCard user={previewProfile} canViewContact />
      </section>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <section className="g-card space-y-4 p-5">
          <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
            Identity
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${baseId}-name`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Full name *
              </label>
              <input
                id={`${baseId}-name`}
                name="name"
                type="text"
                required
                autoComplete="name"
                placeholder="Nadia Kusuma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${baseId}-email`}
                  className="text-xs font-medium text-[var(--text)]"
                >
                  Campus email *
                </label>
                <StatusChip
                  label={isCampusEmail(campusEmail) ? 'Verified' : 'Unverified'}
                  tone={isCampusEmail(campusEmail) ? 'ok' : 'neutral'}
                  icon={isCampusEmail(campusEmail) ? 'verified' : undefined}
                />
              </div>
              <input
                id={`${baseId}-email`}
                name="campusEmail"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="name@university.ac.id"
                value={campusEmail}
                onChange={(e) => setCampusEmail(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor={`${baseId}-uni`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                University *
              </label>
              <input
                id={`${baseId}-uni`}
                name="university"
                type="text"
                required
                autoComplete="organization"
                placeholder="ITB"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-major`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Major *
              </label>
              <input
                id={`${baseId}-major`}
                name="major"
                type="text"
                required
                placeholder="Informatics"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-semester`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Semester *
              </label>
              <input
                id={`${baseId}-semester`}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${baseId}-role`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Primary role *
              </label>
              <input
                id={`${baseId}-role`}
                name="primaryRole"
                type="text"
                required
                placeholder="Backend Engineer"
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-hours`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Weekly availability *
              </label>
              <input
                id={`${baseId}-hours`}
                name="weeklyHours"
                type="text"
                required
                placeholder="10–14 hrs/wk"
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-skills`}
              className="block text-xs font-medium text-[var(--text)]"
            >
              Skills
            </label>
            <input
              id={`${baseId}-skills`}
              name="skills"
              type="text"
              placeholder="Go, TypeScript, Figma"
              value={skillsRaw}
              onChange={(e) => setSkillsRaw(e.target.value)}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
          </div>
        </section>

        <section className="g-card space-y-4 p-5">
          <h2 className="text-base font-medium tracking-tight text-[var(--text)]">
            Work & contact
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${baseId}-github`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                GitHub URL
              </label>
              <input
                id={`${baseId}-github`}
                name="github"
                type="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://github.com/..."
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-figma`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Figma URL
              </label>
              <input
                id={`${baseId}-figma`}
                name="figma"
                type="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://figma.com/@..."
                value={figma}
                onChange={(e) => setFigma(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-behance`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Behance URL
              </label>
              <input
                id={`${baseId}-behance`}
                name="behance"
                type="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://behance.net/..."
                value={behance}
                onChange={(e) => setBehance(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor={`${baseId}-portfolio`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                Portfolio URL
              </label>
              <input
                id={`${baseId}-portfolio`}
                name="portfolio"
                type="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://yourname.dev"
                value={portfolio}
                onChange={(e) => setPortfolio(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor={`${baseId}-linkedin`}
                className="block text-xs font-medium text-[var(--text)]"
              >
                LinkedIn URL
              </label>
              <input
                id={`${baseId}-linkedin`}
                name="linkedin"
                type="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://linkedin.com/in/..."
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${baseId}-contact`}
                className="text-xs font-medium text-[var(--text)]"
              >
                Direct contact *
              </label>
              <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                <MaterialIcon name="lock" size={14} />
                <span>Members only</span>
              </span>
            </div>
            <input
              id={`${baseId}-contact`}
              name="contactHandle"
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Discord @handle · WA +62..."
              value={contactHandle}
              onChange={(e) => setContactHandle(e.target.value)}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" className="g-btn-primary px-5 py-2 text-sm">
            <MaterialIcon name="check" size={16} />
            <span>Save profile</span>
          </button>
        </div>
      </form>
    </div>
  );
}
