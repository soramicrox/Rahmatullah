import {motion, useReducedMotion} from 'motion/react';
import type {NavSection} from '../types/navigation';
import {CapabilityMapSection} from './skills/CapabilityMapSection';
import {ToolsEcosystemSection} from './skills/ToolsEcosystemSection';
import {WorkAndLearningSection} from './skills/WorkAndLearningSection';
import {CollaborationCtaSection} from './skills/CollaborationCtaSection';
import '../styles/skills/skills.css';

interface SkillsViewProps {
  onSelectSection: (section: NavSection) => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const PROFILE_ANCHORS = [
  {index: '01', label: 'Core Competencies', targetId: 'skills-competencies'},
  {index: '02', label: 'Tools & Technologies', targetId: 'skills-tools'},
  {index: '03', label: 'Currently Learning', targetId: 'skills-learning'},
] as const;

export function SkillsView({onSelectSection}: SkillsViewProps) {
  const prefersReducedMotion = useReducedMotion();

  const scrollToTarget = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  return (
    <div className="skills-profile-root">
      {/* Subtle architectural atmosphere scoped to Skills */}
      <div
        aria-hidden="true"
        className="skills-profile-grid pointer-events-none absolute inset-x-0 top-0 h-[720px]"
      />
      <div
        aria-hidden="true"
        className="skills-profile-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
        {/* Quiet editorial index bar */}
        <motion.div
          initial={prefersReducedMotion ? false : {opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.25, ease: EASE_OUT}}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--color-border)] pt-5 pb-4 text-xs font-medium text-[var(--color-text-muted)] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
            <span className="font-mono tracking-[0.06em] text-[var(--color-navy)]">
              CAPABILITIES / 004
            </span>
          </div>

          <span className="text-xs text-[var(--color-text-muted)]">
            Capability &amp; Technology Profile
          </span>
        </motion.div>

        {/* Section 01: Introduction */}
        <motion.section
          aria-label="Skills introduction"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="pt-9 pb-10 sm:pt-12 sm:pb-14 lg:pt-14"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div aria-hidden="true" className="mb-6 flex items-center gap-2 sm:mb-7">
                <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
              </div>

              <h1 className="font-[var(--font-display)] text-[clamp(2.25rem,4.6vw,3.9rem)] font-bold leading-[1.08] tracking-[-0.028em] text-[var(--color-navy)] text-balance">
                Skills &amp; Expertise<span className="text-[var(--color-amber)]">.</span>
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-[1.7] text-[var(--color-text-secondary)] sm:text-lg lg:text-[1.15rem]">
                A combination of technical knowledge, creative thinking, and continuous
                learning.
              </p>
            </div>

            {/* Quiet section index jump links */}
            <nav
              aria-label="Skills profile sections"
              className="border-t border-[var(--color-border)] pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
            >
              <ul className="space-y-2.5">
                {PROFILE_ANCHORS.map((anchor) => (
                  <li key={anchor.targetId}>
                    <button
                      type="button"
                      onClick={() => scrollToTarget(anchor.targetId)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 py-1 text-left text-sm font-medium text-[var(--color-navy)] transition-colors hover:text-[var(--color-navy)]"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                          {anchor.index}
                        </span>
                        <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:decoration-2 group-hover:underline-offset-4">
                          {anchor.label}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[1px] w-5 bg-[var(--color-border)] transition-all duration-200 group-hover:w-8 group-hover:bg-[var(--color-amber)]"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </motion.section>

        {/* Architectural transition divider */}
        <div aria-hidden="true" className="relative flex items-center justify-center">
          <div className="h-[1px] w-full bg-[var(--color-border)]" />
          <span className="absolute flex h-5 w-5 items-center justify-center bg-[var(--color-linen)]">
            <span className="h-1.5 w-1.5 rotate-45 border border-[var(--color-navy)]/50 bg-[var(--color-amber)]" />
          </span>
        </div>

        {/* Sections 02 & 03: Core Specialty + Technical Capabilities */}
        <CapabilityMapSection />

        {/* Section 04: Tools & Technologies */}
        <ToolsEcosystemSection />

        {/* Sections 05 & 06: How I Work + Currently Learning */}
        <WorkAndLearningSection />

        {/* Section 07: Collaboration CTA */}
        <CollaborationCtaSection onSelectSection={onSelectSection} />
      </div>
    </div>
  );
}
