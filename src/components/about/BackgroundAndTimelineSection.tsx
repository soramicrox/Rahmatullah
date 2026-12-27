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
        className="scroll-mt-32 pb-14 sm:scroll-mt-40 sm:pb-16 lg:scroll-mt-24 lg:pb-20"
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
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.625rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[1.875rem]">
              My Background
            </h2>
            <p className="mt-2 max-w-[54ch] text-[15px] leading-[1.65] text-[var(--color-text-muted)]">
              How everyday curiosity grew into hands-on technical work.
            </p>
          </div>

          <div className="mt-8 border-y border-[var(--color-border)] py-8 sm:py-10">
            <p className="max-w-[54ch] font-[var(--font-display)] text-[1.1875rem] leading-[1.7] font-medium tracking-[-0.012em] text-[var(--color-navy)] sm:text-[1.375rem] sm:leading-[1.66]">
              {BACKGROUND_STORY}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[var(--color-text-secondary)]">
              <span className="font-semibold text-[var(--color-navy)]">
                {EDUCATION_RECORD.degree}
              </span>
              <span aria-hidden="true" className="text-[var(--color-amber)]">
                ·
              </span>
              <span className="tabular-nums">{EDUCATION_RECORD.graduation}</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Section 03: Education & Work Experience Timeline */}
      <section
        id="about-experience"
        aria-label="Education and Work Experience"
        className="scroll-mt-32 pb-14 sm:scroll-mt-40 sm:pb-16 lg:scroll-mt-24 lg:pb-20"
      >
        <div className="space-y-9">
          <div className="max-w-xl">
            <p className="about-chapter-kicker">
              <span className="about-chapter-kicker-rule" aria-hidden="true" />
              <span className="about-chapter-kicker-num">02</span>
              <span aria-hidden="true">·</span>
              <span>Timeline</span>
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-[1.625rem] font-bold tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[1.875rem]">
              Education &amp; Work Experience
            </h2>
            <p className="mt-2 text-[15px] leading-[1.65] text-[var(--color-text-muted)]">
              Perjalanan pengalaman kerja profesional dan kontribusi langsung di lapangan.
            </p>
          </div>

          {/* Academic foundation strip — calm, integrated, unboxed contrast */}
          <article
            aria-label="Education"
            className="flex flex-col gap-3 border-y border-[var(--color-border)] bg-[var(--color-surface)]/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
          >
            <div className="flex items-start gap-3.5 sm:items-center">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--color-linen)] text-[var(--color-navy)] sm:mt-0">
                <GraduationCap className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-[var(--color-text-muted)]">
                  Education
                </p>
                <h3 className="mt-0.5 font-[var(--font-display)] text-base font-bold text-[var(--color-navy)] sm:text-[1.0625rem]">
                  {EDUCATION_RECORD.degree}
                </h3>
              </div>
            </div>

            <p className="pl-[50px] text-sm font-medium text-[var(--color-text-secondary)] tabular-nums sm:shrink-0 sm:pl-0 sm:text-right">
              {EDUCATION_RECORD.graduation}
            </p>
          </article>

          {/* Work Experience Timeline */}
          <div>
            <div className="mb-6 flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 text-[var(--color-text-muted)]" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="font-[var(--font-display)] text-sm font-semibold tracking-[0.01em] text-[var(--color-navy)]">
                Work Experience
              </h3>
            </div>

            <motion.ol
              initial={{opacity: 0, y: 10}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.15}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="relative space-y-6 sm:space-y-7"
            >
              {WORK_EXPERIENCE.map((job, index) => {
                const isLast = index === WORK_EXPERIENCE.length - 1;
                return (
                <li
                  key={job.company}
                  className={`relative pl-8 sm:pl-10 ${
                    !isLast
                      ? 'before:absolute before:top-[2.45rem] before:-bottom-[3.95rem] before:left-[9px] before:w-px before:bg-[var(--color-border-strong)] sm:before:-bottom-[4.25rem] sm:before:left-[10px]'
                      : ''
                  }`}
                >
                  {/* Timeline marker precisely aligned to rail and card title baseline */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-[1.85rem] left-0 z-10 flex h-[19px] w-[19px] items-center justify-center rounded-full border-[1.5px] sm:h-[21px] sm:w-[21px] ${
                      job.isCurrent
                        ? 'border-[var(--color-navy)] bg-[var(--color-amber)]'
                        : 'border-[var(--color-navy)]/70 bg-[var(--color-linen)]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        job.isCurrent
                          ? 'bg-[var(--color-navy)]'
                          : 'bg-[var(--color-navy)]/70'
                      }`}
                    />
                  </span>

                  <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_12px_rgba(20,33,61,0.03)] transition-colors duration-200 hover:border-[var(--color-border-strong)] sm:p-7">
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                      <h4 className="font-[var(--font-display)] text-lg font-bold tracking-[-0.015em] text-[var(--color-navy)] sm:text-[1.1875rem]">
                        {job.company}
                      </h4>
                      <span className="text-[13px] font-medium text-[var(--color-text-muted)] tabular-nums sm:shrink-0 sm:text-right">
                        {job.period}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[15px] font-semibold text-[var(--color-text-secondary)]">
                      {job.role}
                    </p>

                    <p className="mt-4 max-w-[60ch] border-t border-[var(--color-border)] pt-4 text-[15px] leading-[1.72] text-[var(--color-text-secondary)]">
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
