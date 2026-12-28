import {motion, useReducedMotion} from 'motion/react';
import {CURRENTLY_LEARNING, HOW_I_WORK_PRINCIPLES} from './skillsData';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function WorkAndLearningSection() {
  const prefersReducedMotion = useReducedMotion();
  const revealInitial = prefersReducedMotion ? false : {opacity: 0, y: 10};
  const revealTransition = {duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT};

  return (
    <>
      {/* How I Work — Open Editorial Principle Strip */}
      <section
        aria-label="How I Work"
        className="border-t border-[var(--color-border)] py-12 sm:py-16"
      >
        <motion.div
          initial={revealInitial}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.05}}
          transition={revealTransition}
        >
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-navy)]/75 uppercase">
              Working Principles
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.025em] text-[var(--color-navy)] sm:text-[1.75rem]">
              How I Work
            </h2>
            <p className="mt-2 text-base leading-[1.65] text-[var(--color-text-secondary)]">
              The principles behind the way I approach work and learning.
            </p>
          </div>

          <ol className="mt-8 grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_I_WORK_PRINCIPLES.map((item) => {
              const PrincipleIcon = item.icon;
              return (
                <li
                  key={item.title}
                  className="border-t border-[var(--color-navy)]/20 pt-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--color-navy)]/70">
                      {item.number}
                    </span>
                    <PrincipleIcon
                      className="h-4 w-4 text-[var(--color-navy)]/75"
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-3.5 font-[var(--font-display)] text-base font-bold tracking-[-0.01em] text-[var(--color-navy)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-[1.65] text-[var(--color-text-secondary)]">
                    {item.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </motion.div>
      </section>

      {/* Currently Learning — Secondary Open Focus Notes */}
      <section
        id="skills-learning"
        aria-label="Currently Learning"
        className="scroll-mt-24 border-t border-[var(--color-border)] py-12 sm:py-16"
      >
        <motion.div
          initial={revealInitial}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.05}}
          transition={revealTransition}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12"
        >
          <div className="lg:col-span-4">
            <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-text-muted)] uppercase">
              03 — Active Focus
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
              Currently Learning
            </h2>
            <p className="mt-2 max-w-[34ch] text-sm leading-[1.68] text-[var(--color-text-muted)]">
              Areas I am actively exploring to sharpen structure and technical depth.
            </p>
          </div>

          <ol className="divide-y divide-[var(--color-border)] border-l-2 border-[var(--color-amber)]/75 pl-6 sm:pl-8 lg:col-span-8">
            {CURRENTLY_LEARNING.map((item) => (
              <li key={item.name} className="py-4 first:pt-0.5 last:pb-0.5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs font-medium tabular-nums text-[var(--color-text-muted)]">
                      {item.index}
                    </span>
                    <h3 className="font-[var(--font-display)] text-base font-semibold text-[var(--color-navy)] sm:text-lg">
                      {item.name}
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] font-medium tracking-[0.04em] text-[var(--color-text-muted)] uppercase">
                    In Progress
                  </span>
                </div>
                <p className="mt-1 pl-7 text-sm leading-[1.65] text-[var(--color-text-muted)]">
                  {item.focus}
                </p>
              </li>
            ))}
          </ol>
        </motion.div>
      </section>
    </>
  );
}
