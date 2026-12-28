import {useEffect, useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import type {NavSection} from '../types/navigation';
import {BackgroundAndTimelineSection} from './about/BackgroundAndTimelineSection';
import {PracticeAndApproachSection} from './about/PracticeAndApproachSection';
import {PersonalNotesAndNarrativeSection} from './about/PersonalNotesAndNarrativeSection';
import {AboutCtaSection} from './about/AboutCtaSection';
import {EDUCATION_RECORD, WHAT_I_DO, WORK_EXPERIENCE} from './about/aboutData';
import '../styles/about/about.css';

interface AboutViewProps {
  onSelectSection: (section: NavSection) => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const STORY_CHAPTERS = [
  {index: '01', label: 'My Background', targetId: 'about-background'},
  {index: '02', label: 'Education & Experience', targetId: 'about-experience'},
  {index: '03', label: 'Personal Notes', targetId: 'about-notes'},
] as const;

type ChapterTargetId = (typeof STORY_CHAPTERS)[number]['targetId'];

export function AboutView({onSelectSection}: AboutViewProps) {
  const [activeChapter, setActiveChapter] = useState<ChapterTargetId>('about-background');
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const sections = STORY_CHAPTERS.map((ch) => document.getElementById(ch.targetId)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (sections.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveChapter(visible[0].target.id as ChapterTargetId);
        }
      },
      {
        rootMargin: '-18% 0px -60% 0px',
        threshold: 0,
      },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const scrollToChapter = (targetId: ChapterTargetId) => {
    setActiveChapter(targetId);
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const currentWork = WORK_EXPERIENCE[0];

  return (
    <div className="about-story-root">
      {/* Subtle architectural atmosphere scoped to About */}
      <div
        aria-hidden="true"
        className="about-story-grid pointer-events-none absolute inset-x-0 top-0 h-[620px]"
      />
      <div
        aria-hidden="true"
        className="about-story-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 lg:px-12">
        {/* Quiet editorial index bar */}
        <motion.div
          initial={prefersReducedMotion ? false : {opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.25, ease: EASE_OUT}}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--color-border)] pt-6 pb-4 text-xs text-[var(--color-text-secondary)] sm:pt-24 lg:pt-28"
        >
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-[2px] w-4 bg-[var(--color-amber)]" />
            <span className="font-mono font-medium tracking-[0.04em] text-[var(--color-navy)] tabular-nums">
              Personal Profile / 005
            </span>
          </div>

          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
            Identity &amp; Journey
          </span>
        </motion.div>

        {/* FULL-WIDTH PROFILE INTRODUCTION HEADER */}
        <motion.header
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="grid grid-cols-1 gap-8 py-8 sm:py-10 lg:grid-cols-12 lg:items-end lg:gap-12 lg:py-12"
        >
          {/* Primary Focus: Heading & Lead Introduction */}
          <div className="lg:col-span-7 xl:col-span-8">
            <div aria-hidden="true" className="mb-5 flex items-center gap-2">
              <span className="h-[2px] w-11 bg-[var(--color-navy)]" />
              <span className="h-[2px] w-3.5 bg-[var(--color-amber)]" />
            </div>

            <h1 className="font-[var(--font-display)] text-[clamp(2.35rem,4.8vw,3.75rem)] font-bold leading-[1.04] tracking-[-0.032em] text-[var(--color-navy)] text-balance">
              A Little About Me<span className="text-[var(--color-amber)]">.</span>
            </h1>

            <p className="mt-5 max-w-[58ch] text-[16px] leading-[1.7] text-[var(--color-text-secondary)] sm:text-[17.5px] sm:leading-[1.68]">
              I&apos;m an Information Systems graduate and IT Support specialist who enjoys
              building small web tools, designing clean interfaces, and exploring AI-assisted
              workflows.
            </p>
          </div>

          {/* Secondary Supporting Metadata: Compact & Balanced */}
          <dl className="grid grid-cols-1 gap-5 border-t border-[var(--color-border)] pt-6 sm:grid-cols-3 sm:gap-6 lg:col-span-5 lg:grid-cols-1 lg:gap-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10 xl:col-span-4">
            <div>
              <dt className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                Role
              </dt>
              <dd className="mt-1 text-[14.5px] font-semibold leading-[1.4] text-[var(--color-navy)]">
                {currentWork.role}
                <span className="mt-0.5 block text-[13.5px] font-normal text-[var(--color-text-secondary)]">
                  {currentWork.company}
                </span>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                Education
              </dt>
              <dd className="mt-1 text-[14.5px] font-semibold leading-[1.4] text-[var(--color-navy)]">
                {EDUCATION_RECORD.degree}
                <span className="mt-0.5 block text-[13.5px] font-normal text-[var(--color-text-secondary)] tabular-nums">
                  {EDUCATION_RECORD.graduation}
                </span>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                Focus
              </dt>
              <dd className="mt-1 text-[14.5px] font-semibold leading-[1.4] text-[var(--color-navy)]">
                {WHAT_I_DO[0].title}
                <span className="mt-0.5 block text-[13.5px] font-normal text-[var(--color-text-secondary)]">
                  {WHAT_I_DO[1].title}
                </span>
              </dd>
            </div>
          </dl>
        </motion.header>

        {/* COMPACT HORIZONTAL SECTION NAVIGATION */}
        <nav
          aria-label="About section navigation"
          className="border-y border-[var(--color-border)]"
        >
          <ul className="about-anchor-scroll flex items-center gap-6 overflow-x-auto sm:gap-9 lg:gap-12">
            {STORY_CHAPTERS.map((chapter) => {
              const isActive = activeChapter === chapter.targetId;
              return (
                <li key={chapter.targetId} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollToChapter(chapter.targetId)}
                    aria-current={isActive ? 'location' : undefined}
                    className={`group relative flex min-h-[48px] cursor-pointer items-center gap-2.5 py-3.5 text-sm whitespace-nowrap transition-colors duration-200 ${
                      isActive
                        ? 'font-semibold text-[var(--color-navy)]'
                        : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-navy)]'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums transition-colors duration-200 ${
                        isActive
                          ? 'text-[var(--color-navy)]'
                          : 'text-[var(--color-text-muted)] group-hover:text-[var(--color-navy)]'
                      }`}
                    >
                      {chapter.index}
                    </span>
                    <span>{chapter.label}</span>
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-[2px] transition-opacity duration-200 ${
                        isActive
                          ? 'bg-[var(--color-amber)] opacity-100'
                          : 'bg-[var(--color-navy)]/25 opacity-0 group-hover:opacity-100'
                      }`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* FULL-WIDTH SINGLE-COLUMN EDITORIAL CONTENT */}
        <div className="pt-10 sm:pt-12 lg:pt-14">
          {/* Sections 01 & 02: My Background + Education & Work Experience */}
          <BackgroundAndTimelineSection />

          {/* Sections 03 & 04: What I Do + My Approach */}
          <PracticeAndApproachSection />

          {/* Sections 05, 06, 07 & 08: Personal Notes, Exploring, Beyond Work & Looking For */}
          <PersonalNotesAndNarrativeSection />

          {/* Closing Collaboration CTA */}
          <AboutCtaSection onSelectSection={onSelectSection} />
        </div>
      </div>
    </div>
  );
}
