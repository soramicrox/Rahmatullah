import {motion} from 'motion/react';
import {Briefcase, GraduationCap} from 'lucide-react';
import {
  BACKGROUND_STORY,
  EDUCATION_RECORD,
  WORK_EXPERIENCE,
} from './aboutData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function BackgroundAndTimelineSection() {
  return (
    <>
      {/* Section 02: My Background — Open Editorial Feature */}
      <section
        id="about-background"
        aria-label="My Background"
        className="scroll-mt-32 pb-12 sm:scroll-mt-40 sm:pb-14 lg:scroll-mt-24 lg:pb-16"
      >
        <motion.div
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.2}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
        >
          <div>
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">01</span>
              <span aria-hidden="true">·</span>
              <span>Story</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.625rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[1.9375rem]">
              My Background
            </h2>
            <p className="mt-2 max-w-[65ch] text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)]">
              How everyday curiosity grew into hands-on technical work.
            </p>
          </div>

          <div className="mt-7 border-y border-[var(--color-border)] py-8 sm:py-9">
            <p className="max-w-[62ch] font-[var(--font-display)] text-[1.1875rem] leading-[1.68] font-medium tracking-[-0.012em] text-[var(--color-navy)] sm:text-[1.35rem] sm:leading-[1.64]">
              {BACKGROUND_STORY}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[var(--color-text-secondary)]">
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

      {/* Section 03: Education & Work Experience Timeline */}
      <section
        id="about-experience"
        aria-label="Education and Work Experience"
        className="scroll-mt-32 pb-12 sm:scroll-mt-40 sm:pb-14 lg:scroll-mt-24 lg:pb-16"
      >
        <div className="space-y-8">
          <div className="max-w-[65ch]">
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">02</span>
              <span aria-hidden="true">·</span>
              <span>Timeline</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.625rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[1.9375rem]">
              Education &amp; Work Experience
            </h2>
            <p className="mt-2 text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)]">
              Perjalanan pengalaman kerja profesional dan kontribusi langsung di lapangan.
            </p>
          </div>

          {/* Education — flat, recessed foundation strip visually distinct from timeline cards */}
          <article
            aria-label="Education"
            className="flex flex-col gap-3 rounded-xl bg-[var(--color-surface-muted)]/60 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
          >
            <div className="flex items-start gap-3.5 sm:items-center">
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

            <p className="pl-[54px] text-sm font-semibold text-[var(--color-navy)] tabular-nums sm:shrink-0 sm:pl-0 sm:text-right">
              {EDUCATION_RECORD.graduation}
            </p>
          </article>

          {/* Work Experience Timeline — dedicated label rule + grid-aligned markers */}
          <div>
            <div className="mb-6 flex items-center gap-3">
              <Briefcase className="h-4 w-4 shrink-0 text-[var(--color-navy)]/75" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="font-[var(--font-display)] text-sm font-semibold whitespace-nowrap tracking-[0.015em] text-[var(--color-navy)]">
                Work Experience
              </h3>
              <span aria-hidden="true" className="h-px flex-1 bg-[var(--color-border)]" />
            </div>

            <motion.ol
              initial={{opacity: 0, y: 10}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.15}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="space-y-6 sm:space-y-7"
            >
              {WORK_EXPERIENCE.map((job, index) => {
                const isLast = index === WORK_EXPERIENCE.length - 1;
                return (
                  <li
                    key={job.company}
                    className="grid grid-cols-[22px_minmax(0,1fr)] gap-x-4 sm:gap-x-6"
                  >
                    {/* Centered rail & marker track — exact alignment at every breakpoint */}
                    <div className="relative flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className={`relative z-10 mt-[1.95rem] flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${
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
                          className="absolute top-[3.2rem] -bottom-[3.6rem] w-px bg-[var(--color-border-strong)] sm:-bottom-[3.85rem]"
                        />
                      )}
                    </div>

                    <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_12px_rgba(20,33,61,0.03)] transition-colors duration-200 hover:border-[var(--color-border-strong)] sm:p-7">
                      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                        <h4 className="font-[var(--font-display)] text-[1.1875rem] font-bold tracking-[-0.018em] text-[var(--color-navy)] sm:text-[1.25rem]">
                          {job.company}
                        </h4>
                        <span className="text-[13px] font-semibold text-[var(--color-navy)]/75 tabular-nums sm:shrink-0 sm:text-right">
                          {job.period}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[15px] font-semibold text-[var(--color-text-secondary)]">
                        {job.role}
                      </p>

                      <p className="mt-4 max-w-[68ch] border-t border-[var(--color-border)] pt-4 text-[15px] leading-[1.72] text-[var(--color-text-secondary)]">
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
