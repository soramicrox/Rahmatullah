import {motion} from 'motion/react';
import {APPROACH_PRINCIPLES, WHAT_I_DO} from './aboutData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function PracticeAndApproachSection() {
  return (
    <>
      {/* Section 04: What I Do */}
      <section
        aria-label="What I Do"
        className="border-t border-[var(--color-border)] py-12 sm:py-14"
      >
        <div className="space-y-7">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
              Chapter 03 · Practice
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
              What I Do
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              Two areas where hands-on problem solving and web exploration meet in my work.
            </p>
          </div>

          <motion.div
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.05}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="grid grid-cols-1 gap-6 md:grid-cols-2"
          >
            {WHAT_I_DO.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_14px_rgba(20,33,61,0.035)] transition-colors duration-200 hover:border-[var(--color-navy)]/30 sm:p-7"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                        {item.index}
                      </span>
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--color-linen)] text-[var(--color-navy)]">
                        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="mt-5 font-[var(--font-display)] text-lg font-bold text-[var(--color-navy)]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-[1.7] text-[var(--color-text-muted)] sm:text-[15px]">
                      {item.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Section 05: My Approach — Editorial Numbered Narrative Manifest (distinct from Skills) */}
      <section
        aria-label="My Approach"
        className="border-t border-[var(--color-border)] py-12 sm:py-14"
      >
        <div className="space-y-7">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
              Chapter 04 · Perspective
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
              My Approach
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              How I stay grounded when learning, building, and solving everyday technical challenges.
            </p>
          </div>

          <motion.ol
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.05}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]"
          >
            {APPROACH_PRINCIPLES.map((item) => {
              const PrincipleIcon = item.icon;
              return (
                <li
                  key={item.title}
                  className="group flex flex-col gap-3 py-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <div className="flex items-center gap-3.5 sm:w-56 sm:shrink-0">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                      {item.number}
                    </span>
                    <PrincipleIcon
                      className="h-4 w-4 text-[var(--color-text-muted)] transition-colors group-hover:text-[var(--color-navy)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h3 className="font-[var(--font-display)] text-base font-bold text-[var(--color-navy)]">
                      {item.title}
                    </h3>
                  </div>

                  <p className="text-sm leading-[1.7] text-[var(--color-text-muted)] sm:flex-1 sm:text-[15px]">
                    {item.description}
                  </p>
                </li>
              );
            })}
          </motion.ol>
        </div>
      </section>
    </>
  );
}
