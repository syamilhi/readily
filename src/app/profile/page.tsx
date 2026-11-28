'use client';

import React, { useEffect, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { StatusChip } from '@/components/StatusChip';
import { StudentCredibilityCard } from '@/components/StudentCredibilityCard';
import { useReadily } from '@/context/ReadilyContext';

export default function CredibleProfilePage() {
  const { currentUser, updateProfile } = useReadily();

  const [university, setUniversity] = useState(currentUser.university);
  const [major, setMajor] = useState(currentUser.major);
  const [semester, setSemester] = useState(String(currentUser.semester));
  const [primaryRole, setPrimaryRole] = useState(currentUser.primaryRole);
  const [weeklyHours, setWeeklyHours] = useState(currentUser.weeklyHours);
  const [skillsText, setSkillsText] = useState(currentUser.skills.join(', '));
  const [bio, setBio] = useState(currentUser.bio);
  const [github, setGithub] = useState(currentUser.links.github ?? '');
  const [figma, setFigma] = useState(currentUser.links.figma ?? '');
  const [linkedin, setLinkedin] = useState(currentUser.links.linkedin ?? '');
  const [contactHandle, setContactHandle] = useState(currentUser.contactHandle);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setUniversity(currentUser.university);
    setMajor(currentUser.major);
    setSemester(String(currentUser.semester));
    setPrimaryRole(currentUser.primaryRole);
    setWeeklyHours(currentUser.weeklyHours);
    setSkillsText(currentUser.skills.join(', '));
    setBio(currentUser.bio);
    setGithub(currentUser.links.github ?? '');
    setFigma(currentUser.links.figma ?? '');
    setLinkedin(currentUser.links.linkedin ?? '');
    setContactHandle(currentUser.contactHandle);
    setSavedToast(false);
  }, [currentUser]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(currentUser.id, {
      university: university.trim(),
      major: major.trim(),
      semester: Math.max(1, Number(semester) || 1),
      primaryRole: primaryRole.trim(),
      weeklyHours: weeklyHours.trim(),
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      bio: bio.trim(),
      contactHandle: contactHandle.trim(),
      links: {
        ...currentUser.links,
        github: github.trim() || undefined,
        figma: figma.trim() || undefined,
        linkedin: linkedin.trim() || undefined,
      },
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-medium tracking-tight text-[var(--text)]">
          {currentUser.name}
        </h1>
        <StatusChip variant="locked" mono>
          <MaterialIcon name="verified" size={14} />
          <span>{currentUser.campusEmail}</span>
        </StatusChip>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3">
          <h2 className="text-xs font-medium text-[var(--text-secondary)]">
            Preview
          </h2>
          <StudentCredibilityCard user={currentUser} showContact />
        </div>

        <form onSubmit={handleSave} className="g-card space-y-4 p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--text)]">Details</h2>
            {savedToast && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ok-text)]">
                <MaterialIcon name="check" size={15} />
                <span>Saved</span>
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text)]">
                University
              </label>
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                Semester
              </label>
              <input
                type="number"
                min={1}
                max={14}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                Major
              </label>
              <input
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                Role
              </label>
              <input
                type="text"
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                Availability
              </label>
              <input
                type="text"
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
                className="g-input mt-1.5 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text)]">
              Skills
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Next.js, Figma, Python"
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text)]">
              Bio
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                GitHub
              </label>
              <input
                type="text"
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                placeholder="https://github.com/..."
                className="g-input mt-1.5 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                Figma
              </label>
              <input
                type="text"
                value={figma}
                onChange={(e) => setFigma(e.target.value)}
                placeholder="https://figma.com/@..."
                className="g-input mt-1.5 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text)]">
                LinkedIn
              </label>
              <input
                type="text"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="g-input mt-1.5 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[var(--text)]">
                Contact
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                <MaterialIcon name="lock" size={12} />
                <span>Locked pods only</span>
              </span>
            </div>
            <input
              type="text"
              value={contactHandle}
              onChange={(e) => setContactHandle(e.target.value)}
              className="g-input mt-1.5 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" className="g-btn-primary px-5 py-2 text-sm">
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
