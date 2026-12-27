import {motion} from 'motion/react';
import {
  A_FEW_THINGS,
  BEYOND_WORK_TEXT,
  EXPLORING_SUMMARY,
  EXPLORING_THREADS,
  LOOKING_FOR_TEXT,
} from './aboutData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function PersonalNotesAndNarrativeSection() {
  const [leadNote, ...secondaryNotes] = A_FEW_THINGS;

  return (
    <>
      {/* Section 06: A Few Things About Me — Editorial Note Essay */}
      <section
        id="about-notes"
        aria-label="A Few Things About Me"
        className="scroll-mt-32 border-t border-[var(--color-border)] py-14 sm:scroll-mt-40 sm:py-16 lg:scroll-mt-24 lg:py-20"
      >
        <div className="max-w-xl">
          <p className="about-chapter-kicker">
            <span className="about-chapter-kicker-rule" aria-hidden="true" />
            <span className="about-chapter-kicker-num">05</span>
            <span aria-hidden="true">·</span>
            <span>Personal Notes</span>
          </p>
          <h2 className="mt-2.5 font-[var(--font-display)] text-[1.625rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[1.875rem]">
            A Few Things About Me
          </h2>
        </div>

        <motion.div
          initial={{opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.12}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="mt-9"
        >
          {/* Lead Note — open editorial statement without card enclosure */}
          <article className="border-y border-[var(--color-border)] py-8 sm:py-10">
            <p className="font-mono text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
              Note 01
            </p>
            <p className="mt-4 max-w-[46ch] font-[var(--font-display)] text-[1.25rem] leading-[1.58] font-semibold tracking-[-0.018em] text-[var(--color-navy)] sm:text-[1.45rem] sm:leading-[1.55]">
              {leadNote}
            </p>
          </article>

          {/* Secondary Notes — calm asymmetric editorial columns separated by hairline */}
          <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] md:grid-cols-2 md:divide-x md:divide-y-0">
            {secondaryNotes.map((note, idx) => (
              <article
                key={note}
                className={`py-7 md:py-8 ${
                  idx === 0 ? 'md:pr-8 lg:pr-10' : 'md:pl-8 lg:pl-10'
                }`}
              >
                <p className="font-mono text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                  Note 0{idx + 2}
                </p>
                <p className="mt-3.5 max-w-[44ch] text-[15.5px] leading-[1.75] text-[var(--color-text-secondary)]">
                  {note}
                </p>
              </article>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Section 07: Currently Exploring — Structured Two-Column Tonal Band */}
      <section
        aria-label="Currently Exploring"
        className="border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
      >
        <div className="space-y-8">
          <div>
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">06</span>
              <span aria-hidden="true">·</span>
              <span>Exploration</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.625rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[1.875rem]">
              Currently Exploring
            </h2>
          </div>

          <motion.div
            initial={{opacity: 0, y: 10}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.15}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="grid grid-cols-1 gap-8 rounded-2xl bg-[var(--color-surface)]/80 p-6 sm:p-8 lg:grid-cols-12 lg:items-start lg:gap-10 lg:p-9"
          >
            <p className="max-w-[54ch] text-[15.5px] leading-[1.78] text-[var(--color-text-secondary)] sm:text-[16px] lg:col-span-7">
              {EXPLORING_SUMMARY}
            </p>

            <div className="border-t border-[var(--color-border)] pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <p className="mb-3.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                Active Topics
              </p>
              <ul className="divide-y divide-[var(--color-border)]">
                {EXPLORING_THREADS.map((thread, index) => (
                  <li
                    key={thread}
                    className="flex items-baseline gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="font-mono text-xs font-medium text-[var(--color-text-muted)] tabular-nums">
                      0{index + 1}
                    </span>
                    <span className="text-sm font-medium leading-[1.5] text-[var(--color-navy)]">
                      {thread}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Sections 08 & 09: Balanced Contrasting Perspective Cards */}
      <section
        aria-label="Beyond Work and Looking For"
        className="border-t border-[var(--color-border)] pt-14 pb-8 sm:pt-16 sm:pb-10 lg:pt-20 lg:pb-12"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-stretch lg:gap-7">
          {/* Beyond Work — Light Structural Card */}
          <article className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[0_2px_12px_rgba(20,33,61,0.03)] sm:p-8">
            <div>
              <p className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                Personal Perspective
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-[1.375rem] font-bold tracking-[-0.02em] text-[var(--color-navy)]">
                Beyond Work
              </h2>
            </div>

            <p className="mt-6 max-w-[44ch] text-[15px] leading-[1.76] text-[var(--color-text-secondary)]">
              {BEYOND_WORK_TEXT}
            </p>
          </article>

          {/* What I'm Looking For — Contrasting Deep Navy Card */}
          <article className="flex flex-col justify-between rounded-2xl bg-[var(--color-navy)] p-7 text-[var(--color-linen)] shadow-[0_14px_34px_rgba(20,33,61,0.14)] sm:p-8">
            <div>
              <p className="text-xs font-semibold tracking-[0.02em] text-[var(--color-amber)]">
                Looking Forward
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-[1.375rem] font-bold tracking-[-0.02em] text-[var(--color-linen)]">
                What I&apos;m Looking For
              </h2>
            </div>

            <p className="about-dark-prose mt-6 max-w-[44ch] text-[15px] leading-[1.76] text-[#F1ECE3]/90">
              {LOOKING_FOR_TEXT}
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
