import {motion} from 'motion/react';
import type {NavSection} from '../types/navigation';
import {BackgroundAndTimelineSection} from './about/BackgroundAndTimelineSection';
import {PracticeAndApproachSection} from './about/PracticeAndApproachSection';
import {PersonalNotesAndNarrativeSection} from './about/PersonalNotesAndNarrativeSection';
import {AboutCtaSection} from './about/AboutCtaSection';
import '../styles/about/about.css';

interface AboutViewProps {
  onSelectSection: (section: NavSection) => void;
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const STORY_CHAPTERS = [
  {index: '01', label: 'My Background', targetId: 'about-background'},
  {index: '02', label: 'Education & Experience', targetId: 'about-experience'},
  {index: '03', label: 'Personal Notes', targetId: 'about-notes'},
] as const;

export function AboutView({onSelectSection}: AboutViewProps) {
  const scrollToChapter = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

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
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#dfe4ec]/90 pt-5 pb-4 text-xs font-medium text-[#4b5565] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#28018a]" />
            <span className="font-mono tracking-[0.06em] text-[#0f2447]">
              PERSONAL PROFILE / 004
            </span>
          </div>

          <span className="text-xs text-[#4b5565]">
            Identity &amp; Journey
          </span>
        </motion.div>

        {/* Section 01: Introduction */}
        <motion.section
          aria-label="About introduction"
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div aria-hidden="true" className="mb-6 flex items-center gap-2 sm:mb-7">
                <span className="h-[2px] w-10 bg-[#0f2447]" />
                <span className="h-[2px] w-3 bg-[#28018a]" />
              </div>

              <h1 className="font-[var(--font-display)] text-[clamp(2.25rem,4.6vw,3.9rem)] font-bold leading-[1.08] tracking-[-0.028em] text-[#0f2447] text-balance">
                A Little About Me<span className="text-[#28018a]">.</span>
              </h1>
              <p className="mt-5 max-w-[58ch] text-base leading-[1.72] text-[#2a3240] sm:text-lg lg:text-[1.15rem]">
                I&apos;m someone who enjoys learning, exploring new possibilities, and
                discovering how things work. I believe that personal growth comes from
                curiosity, experience, and the willingness to step beyond what is familiar.
              </p>
            </div>

            {/* Quiet chapter navigation */}
            <nav
              aria-label="About story chapters"
              className="border-t border-[#dfe4ec] pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
            >
              <ul className="space-y-2.5">
                {STORY_CHAPTERS.map((chapter) => (
                  <li key={chapter.targetId}>
                    <button
                      type="button"
                      onClick={() => scrollToChapter(chapter.targetId)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 py-1 text-left text-sm font-medium text-[#0f2447] transition-colors hover:text-[#28018a]"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                          {chapter.index}
                        </span>
                        <span>{chapter.label}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[1px] w-5 bg-[#dfe4ec] transition-all duration-200 group-hover:w-8 group-hover:bg-[#28018a]"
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
          <div className="h-[1px] w-full bg-[#dfe4ec]" />
          <span className="absolute flex h-5 w-5 items-center justify-center bg-[#f7f8fa]">
            <span className="h-1.5 w-1.5 rotate-45 border border-[#28018a]/65 bg-[#f7f8fa]" />
          </span>
        </div>

        {/* Sections 02 & 03: My Background + Education & Work Experience */}
        <BackgroundAndTimelineSection />

        {/* Sections 04 & 05: What I Do + My Approach */}
        <PracticeAndApproachSection />

        {/* Sections 06, 07, 08 & 09: Personal Notes, Exploring, Beyond Work & Looking For */}
        <PersonalNotesAndNarrativeSection />

        {/* Section 10: Collaboration CTA */}
        <AboutCtaSection onSelectSection={onSelectSection} />
      </div>
    </div>
  );
}
