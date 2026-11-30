import {useRef} from 'react';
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

export function AboutView({onSelectSection}: AboutViewProps) {
  const desktopContextRef = useRef<HTMLElement | null>(null);
  const mobileContextRef = useRef<HTMLDivElement | null>(null);

  const metrics = useEditorialViewport();
  const desktopSticky = useAdaptiveStickyPanel(desktopContextRef, metrics, {
    mode: 'desktop',
    maxHeightRatio: 0.88,
    minRemainingHeight: 60,
    minViewportHeight: 540,
  });
  const mobileSticky = useAdaptiveStickyPanel(mobileContextRef, metrics, {
    mode: 'compact',
    maxHeightRatio: 0.16,
    minRemainingHeight: 420,
    minViewportHeight: 640,
  });

  const scrollToChapter = (targetId: string) => {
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
        className="about-story-grid pointer-events-none absolute inset-x-0 top-0 h-[720px]"
      />
      <div
        aria-hidden="true"
        className="about-story-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
        {/* Quiet editorial index bar */}
        <motion.div
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--color-border)] pt-5 pb-4 text-xs font-medium text-[var(--color-text-muted)] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
            <span className="font-mono tracking-[0.06em] text-[var(--color-navy)]">
              PERSONAL PROFILE / 005
            </span>
          </div>

          <span className="text-xs text-[var(--color-text-muted)]">
            Identity &amp; Journey
          </span>
        </motion.div>

        {/* Section 01: Mobile & Tablet Portrait Introduction */}
        <motion.section
          aria-label="About introduction"
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="pt-8 pb-8 sm:pt-12 sm:pb-10 lg:hidden"
        >
          <div aria-hidden="true" className="mb-5 flex items-center gap-2">
            <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
            <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
          </div>

          <h1 className="font-[var(--font-display)] text-[clamp(2.2rem,4.6vw,3.4rem)] font-bold leading-[1.08] tracking-[-0.028em] text-[var(--color-navy)] text-balance">
            A Little About Me<span className="text-[var(--color-amber)]">.</span>
          </h1>
          <p className="mt-4 max-w-[58ch] text-base leading-[1.72] text-[var(--color-text-secondary)] sm:text-lg">
            I&apos;m someone who enjoys learning, exploring new possibilities, and
            discovering how things work. I believe that personal growth comes from
            curiosity, experience, and the willingness to step beyond what is familiar.
          </p>

          <nav
            aria-label="About story chapters"
            className="mt-6 border-t border-[var(--color-border)] pt-4"
          >
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-4">
              {STORY_CHAPTERS.map((chapter) => (
                <li key={chapter.targetId}>
                  <button
                    type="button"
                    onClick={() => scrollToChapter(chapter.targetId)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-2 py-1 text-left text-xs font-medium text-[var(--color-navy)] transition-colors hover:text-[var(--color-navy)] sm:text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                        {chapter.index}
                      </span>
                      <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:decoration-2 group-hover:underline-offset-4">
                        {chapter.label}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-[1px] w-4 bg-[var(--color-border)] transition-all duration-200 group-hover:w-6 group-hover:bg-[var(--color-amber)]"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </motion.section>

        {/* Architectural transition divider (Mobile & Tablet Portrait) */}
        <div
          aria-hidden="true"
          className="relative mb-6 flex items-center justify-center lg:hidden"
        >
          <div className="h-[1px] w-full bg-[var(--color-border)]" />
          <span className="absolute flex h-5 w-5 items-center justify-center bg-[var(--color-linen)]">
            <span className="h-1.5 w-1.5 rotate-45 border border-[var(--color-navy)]/50 bg-[var(--color-amber)]" />
          </span>
        </div>

        {/* EDITORIAL TWO-COLUMN PINNED PROFILE (Desktop sticky left / Mobile compact top-pinned) */}
        <div className="grid grid-cols-1 gap-8 pb-6 lg:grid-cols-12 lg:items-start lg:gap-12 lg:pt-14 lg:pb-10">
          {/* DESKTOP & TABLET LANDSCAPE — STICKY IDENTITY CONTEXT PANEL */}
          <aside
            ref={desktopContextRef}
            aria-label="About context panel"
            style={
              desktopSticky.isPinned
                ? {top: `${desktopSticky.stickyTopOffset}px`}
                : undefined
            }
            className={`hidden lg:col-span-4 lg:block ${
              desktopSticky.isPinned ? 'lg:sticky' : ''
            }`}
          >
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-7 shadow-[0_6px_24px_rgba(20,33,61,0.045)] backdrop-blur-sm xl:p-8">
              <div aria-hidden="true" className="mb-5 flex items-center gap-2">
                <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
              </div>

              <h1 className="font-[var(--font-display)] text-[clamp(2rem,3.1vw,2.85rem)] font-bold leading-[1.08] tracking-[-0.028em] text-[var(--color-navy)] text-balance">
                A Little About Me<span className="text-[var(--color-amber)]">.</span>
              </h1>

              <p className="mt-4 text-sm leading-[1.72] text-[var(--color-text-secondary)] xl:text-[15px]">
                I&apos;m someone who enjoys learning, exploring new possibilities, and
                discovering how things work. I believe that personal growth comes from
                curiosity, experience, and the willingness to step beyond what is familiar.
              </p>

              {/* Authentic Identity Summary */}
              <dl className="mt-6 space-y-3 border-t border-[var(--color-border)] pt-5 text-xs">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono text-[11px] font-medium text-[var(--color-text-muted)] uppercase">
                    Role
                  </dt>
                  <dd className="text-right font-semibold text-[var(--color-navy)]">
                    {currentWork.role} · {currentWork.company}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono text-[11px] font-medium text-[var(--color-text-muted)] uppercase">
                    Education
                  </dt>
                  <dd className="text-right font-medium text-[var(--color-text-secondary)]">
                    {EDUCATION_RECORD.degree} ({EDUCATION_RECORD.graduation})
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono text-[11px] font-medium text-[var(--color-text-muted)] uppercase">
                    Focus
                  </dt>
                  <dd className="text-right font-medium text-[var(--color-text-secondary)]">
                    {WHAT_I_DO[0].title} &amp; {WHAT_I_DO[1].title}
                  </dd>
                </div>
              </dl>

              {/* Chapter Anchor Navigation */}
              <nav
                aria-label="About story chapters navigation"
                className="mt-6 border-t border-[var(--color-border)] pt-5"
              >
                <ul className="space-y-2">
                  {STORY_CHAPTERS.map((chapter) => (
                    <li key={chapter.targetId}>
                      <button
                        type="button"
                        onClick={() => scrollToChapter(chapter.targetId)}
                        className="group flex w-full cursor-pointer items-center justify-between gap-3 py-1 text-left text-sm font-medium text-[var(--color-navy)] transition-colors hover:text-[var(--color-navy)]"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                            {chapter.index}
                          </span>
                          <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:decoration-2 group-hover:underline-offset-4">
                            {chapter.label}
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
          </aside>

          {/* RIGHT NARRATIVE & TIMELINE COLUMN */}
          <div className="min-w-0 lg:col-span-8">
            {/* MOBILE & TABLET PORTRAIT — COMPACT TOP-PINNED CONTEXT BAR */}
            <div
              ref={mobileContextRef}
              data-pinned={mobileSticky.isPinned ? 'true' : 'false'}
              style={
                mobileSticky.isPinned
                  ? {top: `${mobileSticky.stickyTopOffset}px`}
                  : undefined
              }
              className={`z-30 mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/95 px-4 py-2.5 shadow-[0_6px_20px_rgba(20,33,61,0.07)] backdrop-blur-md lg:hidden ${
                mobileSticky.isPinned ? 'sticky' : 'relative'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-[var(--font-display)] text-sm font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                    A Little About Me<span className="text-[var(--color-amber)]">.</span>
                  </p>
                  <p className="truncate text-[11px] font-medium text-[var(--color-text-muted)]">
                    {currentWork.role} · {EDUCATION_RECORD.degree}
                  </p>
                </div>

                <nav aria-label="Quick story chapters" className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                  {STORY_CHAPTERS.map((chapter) => (
                    <button
                      key={chapter.targetId}
                      type="button"
                      onClick={() => scrollToChapter(chapter.targetId)}
                      aria-label={`Jump to ${chapter.label}`}
                      className="inline-flex min-h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 font-mono text-[11px] font-semibold text-[var(--color-navy)] transition-colors hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)] sm:px-2.5"
                    >
                      <span className="sm:hidden">{chapter.index}</span>
                      <span className="hidden sm:inline">{chapter.shortLabel}</span>
                    </button>
                  ))}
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

        {/* Section 10: Collaboration CTA (Outside sticky boundary so pinned panel stops cleanly above it) */}
        <AboutCtaSection onSelectSection={onSelectSection} />
      </div>
    </div>
  );
}
