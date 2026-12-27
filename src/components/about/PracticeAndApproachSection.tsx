import {motion} from 'motion/react';
import {APPROACH_PRINCIPLES, WHAT_I_DO} from './aboutData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function PracticeAndApproachSection() {
  return (
    <>
      {/* Section 04: What I Do — Open Hairline-Anchored Two-Column Feature */}
      <section
        aria-label="What I Do"
        className="border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
      >
        <div className="space-y-9">
          <div className="max-w-xl">
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">03</span>
              <span aria-hidden="true">·</span>
              <span>Practice</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.625rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[1.875rem]">
              What I Do
            </h2>
            <p className="mt-2 text-[15px] leading-[1.65] text-[var(--color-text-muted)]">
              Two areas where hands-on problem solving and web exploration meet in my work.
            </p>
          </div>

          <motion.div
            initial={{opacity: 0, y: 10}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.1}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10"
          >
            {WHAT_I_DO.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="flex min-w-0 flex-col border-t border-[var(--color-navy)]/20 pt-6"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                      {item.index}
                    </span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--color-surface)] text-[var(--color-navy)]">
                      <Icon className="h-[19px] w-[19px]" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="mt-5 font-[var(--font-display)] text-[1.25rem] font-bold tracking-[-0.018em] text-[var(--color-navy)]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 max-w-[44ch] text-[15px] leading-[1.72] text-[var(--color-text-secondary)]">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Section 05: My Approach — Balanced 2x2 Architectural Grid */}
      <section
        aria-label="My Approach"
        className="border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
      >
        <div className="space-y-9">
          <div className="max-w-xl">
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">04</span>
              <span aria-hidden="true">·</span>
              <span>Perspective</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.625rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[1.875rem]">
              My Approach
            </h2>
            <p className="mt-2 text-[15px] leading-[1.65] text-[var(--color-text-muted)]">
              How I stay grounded when learning, building, and solving everyday technical challenges.
            </p>
          </div>

          <motion.ol
            initial={{opacity: 0, y: 10}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.1}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="grid grid-cols-1 gap-x-10 gap-y-0 sm:grid-cols-2 lg:gap-x-12"
          >
            {APPROACH_PRINCIPLES.map((item) => {
              const PrincipleIcon = item.icon;
              return (
                <li
                  key={item.title}
                  className="group border-t border-[var(--color-border)] py-7 sm:py-8"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-[var(--font-display)] text-2xl font-bold leading-none tracking-[-0.03em] text-[var(--color-navy)]/25 tabular-nums transition-colors duration-200 group-hover:text-[var(--color-amber)]">
                      {item.number}
                    </span>
                    <PrincipleIcon
                      className="h-[18px] w-[18px] text-[var(--color-text-muted)] transition-colors duration-200 group-hover:text-[var(--color-navy)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="mt-4 font-[var(--font-display)] text-[1.0625rem] font-bold tracking-[-0.012em] text-[var(--color-navy)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-[36ch] text-[15px] leading-[1.68] text-[var(--color-text-secondary)]">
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
