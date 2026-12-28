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
      {/* Section 05: A Few Things About Me — Full-Width Editorial Essay */}
      <section
        id="about-notes"
        aria-label="A Few Things About Me"
        className="scroll-mt-24 border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
      >
        <div className="max-w-xl">
          <p className="about-chapter-kicker">
            <span className="about-chapter-kicker-rule" aria-hidden="true" />
            <span className="about-chapter-kicker-num">05</span>
            <span aria-hidden="true">·</span>
            <span>Personal Notes</span>
          </p>
          <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[2rem]">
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
          {/* Lead Note — full-width editorial statement */}
          <article className="border-y border-[var(--color-border)] py-8 sm:py-10 lg:grid lg:grid-cols-12 lg:items-baseline lg:gap-12">
            <p className="font-mono text-xs font-semibold text-[var(--color-text-muted)] tabular-nums lg:col-span-2">
              Note 01
            </p>
            <p className="mt-3.5 max-w-[54ch] font-[var(--font-display)] text-[1.25rem] leading-[1.56] font-semibold tracking-[-0.018em] text-[var(--color-navy)] sm:text-[1.5rem] sm:leading-[1.52] lg:col-span-10 lg:mt-0">
              {leadNote}
            </p>
          </article>

          {/* Secondary Notes — matching typography for 2 total notes, 2-col split for 3+ */}
          {secondaryNotes.length === 1 ? (
            <article className="border-b border-[var(--color-border)] py-8 sm:py-10 lg:grid lg:grid-cols-12 lg:items-baseline lg:gap-12">
              <p className="font-mono text-xs font-semibold text-[var(--color-text-muted)] tabular-nums lg:col-span-2">
                Note 02
              </p>
              <p className="mt-3.5 max-w-[54ch] font-[var(--font-display)] text-[1.25rem] leading-[1.56] font-semibold tracking-[-0.018em] text-[var(--color-navy)] sm:text-[1.5rem] sm:leading-[1.52] lg:col-span-10 lg:mt-0">
                {secondaryNotes[0]}
              </p>
            </article>
          ) : (
            <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] md:grid-cols-2 md:divide-x md:divide-y-0">
              {secondaryNotes.map((note, idx) => (
                <article
                  key={note}
                  className={`py-7 md:py-9 ${
                    idx === 0 ? 'md:pr-10 lg:pr-12' : 'md:pl-10 lg:pl-12'
                  }`}
                >
                  <p className="font-mono text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                    Note 0{idx + 2}
                  </p>
                  <p className="mt-3.5 max-w-[50ch] text-[15.5px] leading-[1.75] text-[var(--color-text-secondary)] sm:text-[16px]">
                    {note}
                  </p>
                </article>
              ))}
            </div>
          )}
        </motion.div>
      </section>

      {/* Section 06: Currently Exploring — Full-Width Recessed Tonal Band */}
      <section
        aria-label="Currently Exploring"
        className="border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
      >
        <motion.div
          initial={{opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.15}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="grid grid-cols-1 gap-8 rounded-2xl bg-[var(--color-surface)]/85 p-7 sm:p-9 lg:grid-cols-12 lg:items-start lg:gap-12 lg:p-11"
        >
          <div className="lg:col-span-7">
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">06</span>
              <span aria-hidden="true">·</span>
              <span>Exploration</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[2rem]">
              Currently Exploring
            </h2>
            <p className="mt-4 max-w-[56ch] text-[15.5px] leading-[1.76] text-[var(--color-text-secondary)] sm:text-[16.5px]">
              {EXPLORING_SUMMARY}
            </p>
          </div>

          <div className="border-t border-[var(--color-border)] pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-1 lg:pl-10">
            <p className="mb-4 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
              Active Topics
            </p>
            <ul className="divide-y divide-[var(--color-border)]">
              {EXPLORING_THREADS.map((thread, index) => (
                <li
                  key={thread}
                  className="flex items-baseline gap-3.5 py-3 first:pt-0 last:pb-0"
                >
                  <span className="font-mono text-xs font-semibold text-[var(--color-navy)]/70 tabular-nums">
                    0{index + 1}
                  </span>
                  <span className="text-[15px] font-medium leading-[1.5] text-[var(--color-navy)]">
                    {thread}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </section>

      {/* Sections 07 & 08: Balanced Contrasting Perspective Cards */}
      <section
        aria-label="Beyond Work and Looking For"
        className="border-t border-[var(--color-border)] pt-14 pb-10 sm:pt-16 sm:pb-12 lg:pt-20 lg:pb-14"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-stretch lg:gap-8">
          {/* Beyond Work — Light Structural Card */}
          <article className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[0_2px_12px_rgba(20,33,61,0.03)] sm:p-9">
            <div>
              <p className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                Personal Perspective
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-[1.4375rem] font-bold tracking-[-0.02em] text-[var(--color-navy)]">
                Beyond Work
              </h2>
            </div>

            <p className="mt-6 max-w-[48ch] text-[15.5px] leading-[1.76] text-[var(--color-text-secondary)]">
              {BEYOND_WORK_TEXT}
            </p>
          </article>

          {/* What I'm Looking For — Contrasting Deep Navy Card */}
          <article className="flex flex-col justify-between rounded-2xl bg-[var(--color-navy)] p-7 text-[var(--color-linen)] shadow-[0_14px_34px_rgba(20,33,61,0.14)] sm:p-9">
            <div>
              <p className="text-xs font-semibold tracking-[0.02em] text-[var(--color-amber)]">
                Looking Forward
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-[1.4375rem] font-bold tracking-[-0.02em] text-[var(--color-linen)]">
                What I&apos;m Looking For
              </h2>
            </div>

            <p className="about-dark-prose mt-6 max-w-[48ch] text-[15.5px] leading-[1.76] text-[#F1ECE3]/92">
              {LOOKING_FOR_TEXT}
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
