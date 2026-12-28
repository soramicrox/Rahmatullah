import {motion, useReducedMotion} from 'motion/react';
import {Briefcase, GraduationCap} from 'lucide-react';
import {
  BACKGROUND_STORY,
  EDUCATION_RECORD,
  WORK_EXPERIENCE,
} from './aboutData';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function BackgroundAndTimelineSection() {
  const prefersReducedMotion = useReducedMotion();
  const revealInitial = prefersReducedMotion ? false : {opacity: 0, y: 10};
  const revealTransition = {duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT};

  return (
    <>
      {/* Section 01: My Background — Full-Width Editorial Split */}
      <section
        id="about-background"
        aria-label="My Background"
        className="scroll-mt-24 pb-10 sm:pb-12 lg:pb-14"
      >
        <motion.div
          initial={revealInitial}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.05}}
          transition={revealTransition}
          className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-12"
        >
          <div className="lg:col-span-4">
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">01</span>
              <span aria-hidden="true">·</span>
              <span>Story</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[2rem]">
              My Background
            </h2>
            <p className="mt-2 text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)]">
              How everyday curiosity grew into hands-on technical work.
            </p>
          </div>

          <div className="border-t border-[var(--color-border)] pt-6 lg:col-span-8 lg:border-t-0 lg:pt-1">
            <p className="max-w-[56ch] font-[var(--font-display)] text-[1.2rem] leading-[1.66] font-medium tracking-[-0.014em] text-[var(--color-navy)] sm:text-[1.425rem] sm:leading-[1.62]">
              {BACKGROUND_STORY}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[var(--color-border)] pt-5 text-sm text-[var(--color-text-secondary)]">
              <span className="font-semibold text-[var(--color-navy)]">
                {EDUCATION_RECORD.degree}
              </span>
              <span aria-hidden="true" className="text-[var(--color-amber)]">
                ·
              </span>
              <span className="font-medium tabular-nums">{EDUCATION_RECORD.graduation}</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Section 02: Education & Work Experience Timeline */}
      <section
        id="about-experience"
        aria-label="Education and Work Experience"
        className="scroll-mt-24 border-t border-[var(--color-border)] py-10 sm:py-12 lg:py-14"
      >
        <div className="space-y-7">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-7">
              <p className="about-chapter-kicker">
                <span className="about-chapter-kicker-rule" aria-hidden="true" />
                <span className="about-chapter-kicker-num">02</span>
                <span aria-hidden="true">·</span>
                <span>Timeline</span>
              </p>
              <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[2rem]">
                Education &amp; Work Experience
              </h2>
            </div>

            <p className="max-w-[46ch] text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)] lg:col-span-5 lg:justify-self-end lg:text-right">
              Hands-on roles in IT support and project administration.
            </p>
          </div>

          {/* Education — flat recessed academic foundation strip */}
          <article
            aria-label="Education"
            className="flex flex-col gap-3 rounded-xl bg-[var(--color-surface-muted)]/60 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-7"
          >
            <div className="flex items-start gap-4 sm:items-center">
              <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--color-surface)] text-[var(--color-navy)] sm:mt-0">
                <GraduationCap className="h-[19px] w-[19px]" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                  Education
                </p>
                <h3 className="mt-0.5 font-[var(--font-display)] text-[1.0625rem] font-bold tracking-[-0.015em] text-[var(--color-navy)] sm:text-[1.125rem]">
                  {EDUCATION_RECORD.degree}
                </h3>
              </div>
            </div>

            <p className="pl-[56px] text-sm font-semibold text-[var(--color-navy)] tabular-nums sm:shrink-0 sm:pl-0 sm:text-right">
              {EDUCATION_RECORD.graduation}
            </p>
          </article>

          {/* Work Experience Timeline — wide desktop internal split per role */}
          <div>
            <div className="mb-6 flex items-center gap-3">
              <Briefcase className="h-4 w-4 shrink-0 text-[var(--color-navy)]/75" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="font-[var(--font-display)] text-sm font-semibold whitespace-nowrap tracking-[0.015em] text-[var(--color-navy)]">
                Work Experience
              </h3>
              <span aria-hidden="true" className="h-px flex-1 bg-[var(--color-border)]" />
            </div>

            <motion.ol
              initial={revealInitial}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.05}}
              transition={revealTransition}
              className="space-y-5 sm:space-y-6"
            >
              {WORK_EXPERIENCE.map((job, index) => {
                const isLast = index === WORK_EXPERIENCE.length - 1;
                return (
                  <li
                    key={job.company}
                    className="grid grid-cols-[22px_minmax(0,1fr)] gap-x-4 sm:gap-x-6"
                  >
                    <div className="relative flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className={`relative z-10 mt-[2.05rem] flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                          job.isCurrent
                            ? 'border-[var(--color-navy)] bg-[var(--color-amber)]'
                            : 'border-[var(--color-navy)]/75 bg-[var(--color-linen)]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            job.isCurrent
                              ? 'bg-[var(--color-navy)]'
                              : 'bg-[var(--color-navy)]/75'
                          }`}
                        />
                      </span>

                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="absolute top-[3.3rem] -bottom-[4.15rem] w-px bg-[var(--color-border-strong)] sm:-bottom-[4.4rem]"
                        />
                      )}
                    </div>

                    <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_12px_rgba(20,33,61,0.03)] transition-colors duration-200 hover:border-[var(--color-border-strong)] sm:p-8 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
                      <div className="lg:col-span-4">
                        <h4 className="font-[var(--font-display)] text-[1.1875rem] font-bold tracking-[-0.018em] text-[var(--color-navy)] sm:text-[1.25rem]">
                          {job.company}
                        </h4>
                        <p className="mt-1.5 text-[15px] font-semibold text-[var(--color-text-secondary)]">
                          {job.role}
                        </p>
                        <p className="mt-2 text-[13px] font-semibold text-[var(--color-navy)]/75 tabular-nums">
                          {job.period}
                        </p>
                      </div>

                      <p className="mt-4 max-w-[60ch] border-t border-[var(--color-border)] pt-4 text-[15.5px] leading-[1.72] text-[var(--color-text-secondary)] lg:col-span-8 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                        {job.description}
                      </p>
                    </article>
                  </li>
                );
              })}
            </motion.ol>
          </div>
        </div>
      </section>
    </>
  );
}
