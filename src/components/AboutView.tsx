import {useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';
import type {NavSection} from '../types/navigation';
import {BackgroundAndTimelineSection} from './about/BackgroundAndTimelineSection';
import {PracticeAndApproachSection} from './about/PracticeAndApproachSection';
import {PersonalNotesAndNarrativeSection} from './about/PersonalNotesAndNarrativeSection';
import {AboutCtaSection} from './about/AboutCtaSection';
import {EDUCATION_RECORD, WHAT_I_DO, WORK_EXPERIENCE} from './about/aboutData';
import {
  useAdaptiveStickyPanel,
  useEditorialViewport,
} from '../hooks/useEditorialLayout';
import '../styles/about/about.css';

interface AboutViewProps {
  onSelectSection: (section: NavSection) => void;
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const STORY_CHAPTERS = [
  {index: '01', label: 'My Background', shortLabel: 'Background', targetId: 'about-background'},
  {index: '02', label: 'Education & Experience', shortLabel: 'Experience', targetId: 'about-experience'},
  {index: '03', label: 'Personal Notes', shortLabel: 'Notes', targetId: 'about-notes'},
] as const;

type ChapterTargetId = (typeof STORY_CHAPTERS)[number]['targetId'];

export function AboutView({onSelectSection}: AboutViewProps) {
  const desktopContextRef = useRef<HTMLElement | null>(null);
  const mobileContextRef = useRef<HTMLDivElement | null>(null);
  const [activeChapter, setActiveChapter] = useState<ChapterTargetId>('about-background');

  const metrics = useEditorialViewport();
  const desktopSticky = useAdaptiveStickyPanel(desktopContextRef, metrics, {
    mode: 'desktop',
    maxHeightRatio: 0.88,
    minRemainingHeight: 60,
    minViewportHeight: 540,
  });
  const mobileSticky = useAdaptiveStickyPanel(mobileContextRef, metrics, {
    mode: 'compact',
    maxHeightRatio: 0.14,
    minRemainingHeight: 420,
    minViewportHeight: 640,
  });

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
        className="about-story-grid pointer-events-none absolute inset-x-0 top-0 h-[680px]"
      />
      <div
        aria-hidden="true"
        className="about-story-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-10 lg:px-12 xl:px-16">
        {/* Quiet editorial index bar */}
        <motion.div
          initial={{opacity: 0, y: 6}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.35, ease: EASE_OUT_CUBIC}}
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

        {/* Mobile & Tablet Portrait Introduction */}
        <motion.section
          aria-label="About introduction"
          initial={{opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
          className="pt-8 pb-8 sm:pt-12 sm:pb-10 lg:hidden"
        >
          <div aria-hidden="true" className="mb-5 flex items-center gap-2">
            <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
            <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
          </div>

          <h1 className="font-[var(--font-display)] text-[clamp(2.25rem,5.2vw,3.35rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[var(--color-navy)] text-balance">
            A Little About Me<span className="text-[var(--color-amber)]">.</span>
          </h1>
          <p className="mt-4 max-w-[62ch] text-[15.5px] leading-[1.72] text-[var(--color-text-secondary)] sm:text-lg sm:leading-[1.68]">
            I&apos;m someone who enjoys learning, exploring new possibilities, and
            discovering how things work. I believe that personal growth comes from
            curiosity, experience, and the willingness to step beyond what is familiar.
          </p>

          {/* Readable stacked profile metadata on mobile/tablet */}
          <dl className="mt-7 grid grid-cols-1 gap-4 border-t border-[var(--color-border)] pt-6 sm:grid-cols-3 sm:gap-6">
            <div>
              <dt className="text-xs font-semibold text-[var(--color-text-muted)]">
                Role
              </dt>
              <dd className="mt-1 text-sm font-semibold leading-[1.45] text-[var(--color-navy)]">
                {currentWork.role}
                <span className="block font-normal text-[var(--color-text-secondary)]">
                  {currentWork.company}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[var(--color-text-muted)]">
                Education
              </dt>
              <dd className="mt-1 text-sm font-semibold leading-[1.45] text-[var(--color-navy)]">
                {EDUCATION_RECORD.degree}
                <span className="block font-normal text-[var(--color-text-secondary)] tabular-nums">
                  {EDUCATION_RECORD.graduation}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[var(--color-text-muted)]">
                Focus
              </dt>
              <dd className="mt-1 text-sm font-semibold leading-[1.45] text-[var(--color-navy)]">
                {WHAT_I_DO[0].title}
                <span className="block font-normal text-[var(--color-text-secondary)]">
                  {WHAT_I_DO[1].title}
                </span>
              </dd>
            </div>
          </dl>

          {/* Chapter navigation */}
          <nav
            aria-label="About story chapters"
            className="mt-7 border-t border-[var(--color-border)] pt-4"
          >
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-3 sm:gap-5">
              {STORY_CHAPTERS.map((chapter) => {
                const isActive = activeChapter === chapter.targetId;
                return (
                  <li key={chapter.targetId}>
                    <button
                      type="button"
                      onClick={() => scrollToChapter(chapter.targetId)}
                      aria-current={isActive ? 'location' : undefined}
                      className="group flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-2 py-2 text-left text-sm transition-colors duration-200"
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums transition-colors duration-200 ${
                            isActive
                              ? 'text-[var(--color-navy)]'
                              : 'text-[var(--color-text-muted)] group-hover:text-[var(--color-navy)]'
                          }`}
                        >
                          {chapter.index}
                        </span>
                        <span
                          className={`transition-colors duration-200 ${
                            isActive
                              ? 'font-semibold text-[var(--color-navy)] underline decoration-[var(--color-amber)] decoration-2 underline-offset-4'
                              : 'font-medium text-[var(--color-text-secondary)] group-hover:text-[var(--color-navy)]'
                          }`}
                        >
                          {chapter.label}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-[1.5px] transition-all duration-200 ${
                          isActive
                            ? 'w-6 bg-[var(--color-amber)]'
                            : 'w-4 bg-[var(--color-border-strong)] group-hover:w-6 group-hover:bg-[var(--color-amber)]'
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </motion.section>

        {/* Architectural hairline divider (Mobile & Tablet Portrait) */}
        <div
          aria-hidden="true"
          className="relative mb-6 flex items-center justify-center lg:hidden"
        >
          <div className="h-px w-full bg-[var(--color-border)]" />
          <span className="absolute flex h-4 w-4 items-center justify-center bg-[var(--color-linen)]">
            <span className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
          </span>
        </div>

        {/* EDITORIAL TWO-COLUMN LAYOUT — Compact sticky profile rail + generous main content */}
        <div className="grid grid-cols-1 gap-8 pb-6 lg:grid-cols-[256px_minmax(0,1fr)] lg:items-start lg:gap-10 lg:pt-12 lg:pb-12 xl:grid-cols-[288px_minmax(0,1fr)] xl:gap-12">
          {/* DESKTOP — NATURALLY PROPORTIONED STICKY PROFILE SIDEBAR */}
          <aside
            ref={desktopContextRef}
            aria-label="About context panel"
            style={
              desktopSticky.isPinned
                ? {top: `${desktopSticky.stickyTopOffset}px`}
                : undefined
            }
            className={`hidden lg:block lg:self-start ${
              desktopSticky.isPinned ? 'lg:sticky' : ''
            }`}
          >
            <div className="border-b border-[var(--color-border)] pb-6 lg:border-b-0 lg:pb-0">
              {/* Zone 1: Identity Introduction */}
              <div>
                <div aria-hidden="true" className="mb-5 flex items-center gap-2">
                  <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                  <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
                </div>

                <h1 className="font-[var(--font-display)] text-[clamp(2rem,2.6vw,2.65rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[var(--color-navy)] text-balance">
                  A Little About Me<span className="text-[var(--color-amber)]">.</span>
                </h1>

                <p className="mt-4 text-[14.5px] leading-[1.68] text-[var(--color-text-secondary)]">
                  I&apos;m someone who enjoys learning, exploring new possibilities, and
                  discovering how things work. I believe that personal growth comes from
                  curiosity, experience, and the willingness to step beyond what is familiar.
                </p>
              </div>

              {/* Zone 2: Stacked, compact profile metadata */}
              <dl className="mt-7 space-y-4 border-t border-[var(--color-border)] pt-5">
                <div>
                  <dt className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                    Role
                  </dt>
                  <dd className="mt-1 text-[14.5px] font-semibold leading-[1.38] text-[var(--color-navy)]">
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
                  <dd className="mt-1 text-[14.5px] font-semibold leading-[1.38] text-[var(--color-navy)]">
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
                  <dd className="mt-1 text-[14.5px] font-semibold leading-[1.38] text-[var(--color-navy)]">
                    {WHAT_I_DO[0].title}
                    <span className="mt-0.5 block text-[13.5px] font-normal text-[var(--color-text-secondary)]">
                      {WHAT_I_DO[1].title}
                    </span>
                  </dd>
                </div>
              </dl>

              {/* Zone 3: Chapter Navigation */}
              <nav
                aria-label="About story chapters navigation"
                className="mt-7 border-t border-[var(--color-border)] pt-5"
              >
                <p className="mb-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                  Sections
                </p>
                <ul className="space-y-0.5">
                  {STORY_CHAPTERS.map((chapter) => {
                    const isActive = activeChapter === chapter.targetId;
                    return (
                      <li key={chapter.targetId}>
                        <button
                          type="button"
                          onClick={() => scrollToChapter(chapter.targetId)}
                          aria-current={isActive ? 'location' : undefined}
                          className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg py-1.5 text-left text-sm transition-colors duration-200"
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums transition-colors duration-200 ${
                                isActive
                                  ? 'text-[var(--color-navy)]'
                                  : 'text-[var(--color-text-muted)] group-hover:text-[var(--color-navy)]'
                              }`}
                            >
                              {chapter.index}
                            </span>
                            <span
                              className={`transition-colors duration-200 ${
                                isActive
                                  ? 'font-semibold text-[var(--color-navy)]'
                                  : 'font-medium text-[var(--color-text-secondary)] group-hover:text-[var(--color-navy)]'
                              }`}
                            >
                              {chapter.label}
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={`h-[1.5px] shrink-0 transition-all duration-200 ${
                              isActive
                                ? 'w-6 bg-[var(--color-amber)]'
                                : 'w-3.5 bg-[var(--color-border-strong)] group-hover:w-6 group-hover:bg-[var(--color-amber)]'
                            }`}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          </aside>

          {/* RIGHT NARRATIVE & TIMELINE COLUMN */}
          <div className="min-w-0 lg:border-l lg:border-[var(--color-border)] lg:pl-10 xl:pl-12">
            {/* MOBILE & TABLET PORTRAIT — COMPACT TOP-PINNED CONTEXT BAR */}
            <div
              ref={mobileContextRef}
              data-pinned={mobileSticky.isPinned ? 'true' : 'false'}
              style={
                mobileSticky.isPinned
                  ? {top: `${mobileSticky.stickyTopOffset}px`}
                  : undefined
              }
              className={`z-30 mb-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/95 px-4 py-2.5 shadow-[0_6px_20px_rgba(20,33,61,0.06)] backdrop-blur-md lg:hidden ${
                mobileSticky.isPinned ? 'sticky' : 'relative'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-[var(--font-display)] text-sm font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                    A Little About Me<span className="text-[var(--color-amber)]">.</span>
                  </p>
                  <p className="truncate text-xs text-[var(--color-text-muted)]">
                    {currentWork.role} · {EDUCATION_RECORD.degree}
                  </p>
                </div>

                <nav aria-label="Quick story chapters" className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                  {STORY_CHAPTERS.map((chapter) => {
                    const isActive = activeChapter === chapter.targetId;
                    return (
                      <button
                        key={chapter.targetId}
                        type="button"
                        onClick={() => scrollToChapter(chapter.targetId)}
                        aria-label={`Jump to ${chapter.label}`}
                        aria-current={isActive ? 'location' : undefined}
                        className={`inline-flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-200 sm:px-2.5 ${
                          isActive
                            ? 'bg-[var(--color-navy)] text-[var(--color-linen)]'
                            : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-navy)] hover:border-[var(--color-navy)]'
                        }`}
                      >
                        <span className="font-mono tabular-nums sm:hidden">{chapter.index}</span>
                        <span className="hidden sm:inline">{chapter.shortLabel}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Sections 02 & 03: My Background + Education & Work Experience */}
            <BackgroundAndTimelineSection />

            {/* Sections 04 & 05: What I Do + My Approach */}
            <PracticeAndApproachSection />

            {/* Sections 06, 07, 08 & 09: Personal Notes, Exploring, Beyond Work & Looking For */}
            <PersonalNotesAndNarrativeSection />
          </div>
        </div>

        {/* Section 10: Collaboration CTA (Outside sticky boundary) */}
        <AboutCtaSection onSelectSection={onSelectSection} />
      </div>
    </div>
  );
}
