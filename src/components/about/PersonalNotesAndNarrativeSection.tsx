import {motion} from 'motion/react';
import {HeartHandshake, Layers, Sparkles} from 'lucide-react';
import {
  A_FEW_THINGS,
  BEYOND_WORK_TEXT,
  EXPLORING_SUMMARY,
  EXPLORING_THREADS,
  LOOKING_FOR_TEXT,
} from './aboutData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function PersonalNotesAndNarrativeSection() {
  return (
    <>
      {/* Section 06: A Few Things About Me */}
      <section
        id="about-notes"
        aria-label="A Few Things About Me"
        className="scroll-mt-32 border-t border-[var(--color-border)] py-12 sm:scroll-mt-40 sm:py-14 lg:scroll-mt-24"
      >
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
            Chapter 05 · Personal Notes
          </span>
          <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
            A Few Things About Me
          </h2>
        </div>

        <motion.div
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.15}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2"
        >
          {A_FEW_THINGS.map((point, index) => (
            <article
              key={point}
              className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_14px_rgba(20,33,61,0.035)] transition-colors duration-200 hover:border-[var(--color-navy)]/30 sm:p-7 ${
                index === 0 ? 'md:col-span-2' : ''
              }`}
            >
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                Note 0{index + 1}
              </span>
              <p
                className={`mt-4 text-[var(--color-text-secondary)] ${
                  index === 0
                    ? 'font-[var(--font-display)] text-lg leading-[1.6] font-medium text-[var(--color-navy)]'
                    : 'text-sm leading-[1.72] sm:text-[15px]'
                }`}
              >
                {point}
              </p>
            </article>
          ))}
        </motion.div>
      </section>

      {/* Section 07: Currently Exploring */}
      <section
        aria-label="Currently Exploring"
        className="border-t border-[var(--color-border)] py-12 sm:py-14"
      >
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold text-[var(--color-navy)]">
                Chapter 06 · Exploration
              </span>
            </div>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
              Currently Exploring
            </h2>
          </div>

          <motion.div
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_14px_rgba(20,33,61,0.035)] sm:p-8"
          >
            <p className="text-base leading-[1.78] text-[var(--color-text-secondary)] sm:text-[17px]">
              {EXPLORING_SUMMARY}
            </p>

            <ul className="mt-6 grid grid-cols-1 gap-3 border-t border-[var(--color-border)] pt-5 sm:grid-cols-2">
              {EXPLORING_THREADS.map((thread) => (
                <li
                  key={thread}
                  className="flex items-center gap-2.5 text-xs font-medium text-[var(--color-text-muted)] sm:text-sm"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--color-amber)]"
                  />
                  <span>{thread}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Sections 08 & 09: Beyond Work & What I'm Looking For */}
      <section
        aria-label="Beyond Work and Looking For"
        className="border-t border-[var(--color-border)] pt-12 pb-6 sm:pt-14 sm:pb-8"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Section 08: Beyond Work */}
          <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_14px_rgba(20,33,61,0.035)] sm:p-7 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold text-[var(--color-navy)]">
                Personal Perspective
              </span>
            </div>
            <h2 className="mt-2 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[var(--color-navy)]">
              Beyond Work
            </h2>
            <p className="mt-3 text-sm leading-[1.75] text-[var(--color-text-secondary)] sm:text-[15px]">
              {BEYOND_WORK_TEXT}
            </p>
          </article>

          {/* Section 09: What I'm Looking For */}
          <article className="rounded-2xl bg-[var(--color-navy)] p-6 text-[var(--color-linen)] shadow-[0_14px_34px_rgba(20,33,61,0.16)] sm:p-7 md:col-span-7">
            <div className="flex items-center gap-2.5">
              <HeartHandshake className="h-4 w-4 text-[var(--color-amber)]" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold text-[var(--color-amber)]">
                Looking Forward
              </span>
            </div>
            <h2 className="mt-2 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[var(--color-linen)]">
              What I&apos;m Looking For
            </h2>
            <p className="mt-3 text-sm leading-[1.75] text-[#F1ECE3]/85 sm:text-base">
              {LOOKING_FOR_TEXT}
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
