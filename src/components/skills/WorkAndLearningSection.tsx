import {motion} from 'motion/react';
import {CURRENTLY_LEARNING, HOW_I_WORK_PRINCIPLES} from './skillsData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function WorkAndLearningSection() {
  return (
    <>
      {/* How I Work — Open Editorial Principle Strip */}
      <section
        aria-label="How I Work"
        className="border-t border-[var(--color-border)] py-16 sm:py-22"
      >
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-navy)]/75 uppercase">
            Working Principles
          </span>
          <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.025em] text-[var(--color-navy)] sm:text-[1.75rem]">
            How I Work
          </h2>
          <p className="mt-2.5 text-base leading-[1.68] text-[var(--color-text-secondary)]">
            The principles behind the way I approach work and learning.
          </p>
        </div>

        <motion.ol
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.15}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="mt-10 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4"
        >
          {HOW_I_WORK_PRINCIPLES.map((item) => {
            const PrincipleIcon = item.icon;
            return (
              <li
                key={item.title}
                className="border-t border-[var(--color-navy)]/20 pt-5"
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
                <h3 className="mt-4 font-[var(--font-display)] text-base font-bold tracking-[-0.01em] text-[var(--color-navy)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.68] text-[var(--color-text-secondary)]">
                  {item.description}
                </p>
              </li>
            );
          })}
        </motion.ol>
      </section>

      {/* Currently Learning — Secondary Open Focus Notes */}
      <section
        id="skills-learning"
        aria-label="Currently Learning"
        className="scroll-mt-24 border-t border-[var(--color-border)] py-16 sm:py-20"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-text-muted)] uppercase">
              03 · Active Focus
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
              Currently Learning
            </h2>
            <p className="mt-2.5 max-w-[34ch] text-sm leading-[1.7] text-[var(--color-text-muted)]">
              Areas I am actively exploring to sharpen structure and technical depth.
            </p>
          </div>

          <motion.ol
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="divide-y divide-[var(--color-border)] border-l-2 border-[var(--color-amber)]/75 pl-6 sm:pl-8 lg:col-span-8"
          >
            {CURRENTLY_LEARNING.map((item) => (
              <li key={item.name} className="py-5 first:pt-1 last:pb-1">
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
                <p className="mt-1.5 pl-7 text-sm leading-[1.68] text-[var(--color-text-muted)]">
                  {item.focus}
                </p>
              </li>
            ))}
          </motion.ol>
        </div>
      </section>
    </>
  );
}
