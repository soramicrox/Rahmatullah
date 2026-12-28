import {motion, useReducedMotion} from 'motion/react';
import {APPROACH_PRINCIPLES, WHAT_I_DO} from './aboutData';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function PracticeAndApproachSection() {
  const prefersReducedMotion = useReducedMotion();
  const revealInitial = prefersReducedMotion ? false : {opacity: 0, y: 10};
  const revealTransition = {duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT};

  return (
    <>
      {/* Section 03: What I Do — Full-Width Editorial Split */}
      <section
        aria-label="What I Do"
        className="border-t border-[var(--color-border)] py-10 sm:py-12 lg:py-14"
      >
        <motion.div
          initial={revealInitial}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.05}}
          transition={revealTransition}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12"
        >
          <div className="lg:col-span-4">
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">03</span>
              <span aria-hidden="true">·</span>
              <span>Practice</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[2rem]">
              What I Do
            </h2>
            <p className="mt-2 text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)]">
              Two areas where hands-on problem solving and web exploration meet in my work.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 lg:col-span-8">
            {WHAT_I_DO.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="flex min-w-0 flex-col border-t border-[var(--color-navy)]/20 pt-5"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-[var(--color-navy)]/75 tabular-nums">
                      {item.index}
                    </span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--color-surface)] text-[var(--color-navy)]">
                      <Icon className="h-[19px] w-[19px]" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="mt-4 font-[var(--font-display)] text-[1.25rem] font-bold tracking-[-0.018em] text-[var(--color-navy)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.7] text-[var(--color-text-secondary)]">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* Section 04: My Approach — Full-Width Four-Column Architectural Row */}
      <section
        aria-label="My Approach"
        className="border-t border-[var(--color-border)] py-10 sm:py-12 lg:py-14"
      >
        <motion.div
          initial={revealInitial}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.05}}
          transition={revealTransition}
          className="space-y-7"
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-7">
              <p className="about-chapter-kicker">
                <span className="about-chapter-kicker-rule" aria-hidden="true" />
                <span className="about-chapter-kicker-num">04</span>
                <span aria-hidden="true">·</span>
                <span>Perspective</span>
              </p>
              <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[2rem]">
                My Approach
              </h2>
            </div>

            <p className="max-w-[46ch] text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)] lg:col-span-5 lg:justify-self-end lg:text-right">
              How I stay grounded when learning, building, and solving everyday technical challenges.
            </p>
          </div>

          <ol className="grid grid-cols-1 border-b border-[var(--color-border)] sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-4 lg:gap-x-8">
            {APPROACH_PRINCIPLES.map((item) => {
              const PrincipleIcon = item.icon;
              return (
                <li
                  key={item.title}
                  className="group flex flex-col border-t border-[var(--color-border)] py-6 sm:py-7"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="block font-[var(--font-display)] text-[1.75rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-navy)] tabular-nums">
                        {item.number}
                      </span>
                      <span aria-hidden="true" className="about-approach-rule mt-2.5 block" />
                    </div>

                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--color-surface)] text-[var(--color-navy)]/75 transition-colors duration-200 group-hover:text-[var(--color-navy)]">
                      <PrincipleIcon
                        className="h-[18px] w-[18px]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  <h3 className="mt-4 font-[var(--font-display)] text-[1.0625rem] font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.66] text-[var(--color-text-secondary)]">
                    {item.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </motion.div>
      </section>
    </>
  );
}
