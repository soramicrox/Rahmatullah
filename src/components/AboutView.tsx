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
  const profileCardRef = useRef<HTMLElement | null>(null);
  const [activeChapter, setActiveChapter] = useState<ChapterTargetId>('about-background');

  const metrics = useEditorialViewport();
  const isDesktop = metrics.tier === 'desktop';
  const desktopSticky = useAdaptiveStickyPanel(profileCardRef, metrics, {
    mode: 'desktop',
    maxHeightRatio: 0.88,
    minRemainingHeight: 40,
    minViewportHeight: 540,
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

        {/* EDITORIAL TWO-COLUMN LAYOUT — Self-contained compact profile card + fluid main content */}
        <div className="grid grid-cols-1 gap-10 pt-8 pb-6 sm:pt-10 lg:grid-cols-[276px_minmax(0,1fr)] lg:items-start lg:gap-10 lg:pt-12 lg:pb-12 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-14">
          {/* COMPACT SELF-CONTAINED PROFILE CARD (Natural flow on mobile/tablet, sticky on desktop) */}
          <aside
            ref={profileCardRef}
            aria-label="About profile panel"
            style={
              isDesktop && desktopSticky.isPinned
                ? {top: `${desktopSticky.stickyTopOffset}px`}
                : undefined
            }
            className={`h-auto self-start ${
              isDesktop && desktopSticky.isPinned ? 'lg:sticky' : ''
            }`}
          >
            <motion.div
              initial={{opacity: 0, y: 10}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_4px_20px_rgba(20,33,61,0.04)] sm:p-7 lg:p-6 xl:p-7"
            >
              {/* Zone 1: Identity Introduction */}
              <div>
                <div aria-hidden="true" className="mb-5 flex items-center gap-2">
                  <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                  <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
                </div>

                <h1 className="font-[var(--font-display)] text-[clamp(1.9rem,3.4vw,2.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--color-navy)] text-balance lg:text-[clamp(1.85rem,2.4vw,2.35rem)]">
                  A Little About Me<span className="text-[var(--color-amber)]">.</span>
                </h1>

                <p className="mt-3.5 max-w-[60ch] text-[14.5px] leading-[1.68] text-[var(--color-text-secondary)]">
                  I&apos;m someone who enjoys learning, exploring new possibilities, and
                  discovering how things work. I believe that personal growth comes from
                  curiosity, experience, and the willingness to step beyond what is familiar.
                </p>
              </div>

              {/* Zone 2: Compact profile metadata */}
              <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--color-border)] pt-5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-1 lg:gap-4">
                <div>
                  <dt className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                    Role
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold leading-[1.4] text-[var(--color-navy)]">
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
                  <dd className="mt-1 text-[14px] font-semibold leading-[1.4] text-[var(--color-navy)]">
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
                  <dd className="mt-1 text-[14px] font-semibold leading-[1.4] text-[var(--color-navy)]">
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
                className="mt-6 border-t border-[var(--color-border)] pt-5"
              >
                <p className="mb-2 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                  Sections
                </p>
                <ul className="grid grid-cols-1 gap-0.5 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-1 lg:grid lg:grid-cols-1 lg:gap-0.5">
                  {STORY_CHAPTERS.map((chapter) => {
                    const isActive = activeChapter === chapter.targetId;
                    return (
                      <li key={chapter.targetId}>
                        <button
                          type="button"
                          onClick={() => scrollToChapter(chapter.targetId)}
                          aria-current={isActive ? 'location' : undefined}
                          className="group flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg py-1.5 text-left text-sm whitespace-nowrap transition-colors duration-200 sm:w-auto sm:justify-start lg:w-full lg:justify-between"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`shrink-0 font-mono text-xs font-semibold tabular-nums transition-colors duration-200 ${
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
                            className={`h-[1.5px] shrink-0 transition-all duration-200 sm:hidden lg:block ${
                              isActive
                                ? 'w-5 bg-[var(--color-amber)]'
                                : 'w-3 bg-[var(--color-border-strong)] group-hover:w-5 group-hover:bg-[var(--color-amber)]'
                            }`}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </motion.div>
          </aside>

          {/* RIGHT NARRATIVE & TIMELINE COLUMN — no stretched side divider */}
          <div className="min-w-0">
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
