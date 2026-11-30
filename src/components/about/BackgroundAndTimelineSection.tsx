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
      {/* Section 02: My Background (Central Narrative Feature) */}
      <section
        id="about-background"
        aria-label="My Background"
        className="scroll-mt-32 pb-12 sm:scroll-mt-40 sm:pb-14 lg:scroll-mt-24"
      >
        <motion.div
          initial={{opacity: 0, y: 14}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.2}}
          transition={{duration: 0.5, ease: EASE_OUT_CUBIC}}
          className="space-y-6"
        >
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
              Chapter 01 · Story
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.75rem]">
              My Background
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              How everyday curiosity grew into hands-on technical work.
            </p>
          </div>

          <div className="relative rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_26px_rgba(20,33,61,0.04)] sm:p-9 lg:p-10">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3.5 left-3.5 h-3 w-3 border-t border-l border-[var(--color-amber)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 bottom-3.5 h-3 w-3 border-r border-b border-[var(--color-amber)]"
            />

            <p className="font-[var(--font-display)] text-lg leading-[1.75] font-medium tracking-[-0.01em] text-[var(--color-navy)] sm:text-[1.3rem] sm:leading-[1.72]">
              {BACKGROUND_STORY}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--color-border)] pt-4 text-xs font-medium text-[var(--color-text-muted)]">
              <span className="text-[var(--color-navy)]">{EDUCATION_RECORD.degree}</span>
              <span aria-hidden="true" className="text-[var(--color-amber)]">·</span>
              <span className="text-[var(--color-navy)]">{EDUCATION_RECORD.graduation}</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Section 03: Education & Work Experience Timeline */}
      <section
        id="about-experience"
        aria-label="Education and Work Experience"
        className="scroll-mt-32 border-t border-[var(--color-border)] py-12 sm:scroll-mt-40 sm:py-14 lg:scroll-mt-24"
      >
        <div className="space-y-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-lg">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                Chapter 02 · Timeline
              </span>
              <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
                Education &amp; Work Experience
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
                Perjalanan pengalaman kerja profesional dan kontribusi langsung di lapangan.
              </p>
            </div>

            {/* Distinct Education entry */}
            <article
              aria-label="Education"
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[0_2px_12px_rgba(20,33,61,0.03)] sm:min-w-[260px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--color-navy)] uppercase">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                  Education
                </span>
                <GraduationCap className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
              </div>
              <h3 className="mt-2.5 font-[var(--font-display)] text-base font-bold text-[var(--color-navy)] sm:text-lg">
                {EDUCATION_RECORD.degree}
              </h3>
              <p className="mt-1 font-mono text-xs font-medium text-[var(--color-text-muted)]">
                {EDUCATION_RECORD.graduation}
              </p>
            </article>
          </div>

          {/* Work Experience Timeline */}
          <div>
            <div className="mb-5 flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
              <h3 className="font-[var(--font-display)] text-base font-semibold text-[var(--color-navy)]">
                Work Experience
              </h3>
            </div>

            <motion.ol
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.15}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="relative space-y-6 before:absolute before:top-4 before:bottom-4 before:left-[11px] before:w-[1.5px] before:bg-[var(--color-border)]"
            >
              {WORK_EXPERIENCE.map((job) => (
                <li key={job.company} className="relative pl-9 sm:pl-10">
                  <span
                    aria-hidden="true"
                    className={`absolute top-6 left-0 flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                      job.isCurrent
                        ? 'border-[var(--color-navy)] bg-[var(--color-amber)]'
                        : 'border-[var(--color-navy)] bg-[var(--color-surface)]'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full bg-[var(--color-navy)]"
                    />
                  </span>

                  <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_14px_rgba(20,33,61,0.035)] transition-colors duration-200 hover:border-[var(--color-navy)]/30 sm:p-7">
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <h4 className="font-[var(--font-display)] text-lg font-bold text-[var(--color-navy)]">
                        {job.company}
                      </h4>
                      <span className="font-mono text-xs font-semibold text-[var(--color-navy)] sm:shrink-0">
                        {job.period}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[var(--color-text-secondary)]">{job.role}</p>
                    <p className="mt-3 text-sm leading-[1.72] text-[var(--color-text-muted)]">
                      {job.description}
                    </p>
                  </article>
                </li>
              ))}
            </motion.ol>
          </div>
        </div>
      </section>
    </>
  );
}
