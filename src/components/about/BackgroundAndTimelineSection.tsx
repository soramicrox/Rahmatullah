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
        className="scroll-mt-24 pt-12 pb-14 sm:pt-16 sm:pb-18"
      >
        <motion.div
          initial={{opacity: 0, y: 14}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.2}}
          transition={{duration: 0.5, ease: EASE_OUT_CUBIC}}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12"
        >
          <div className="lg:col-span-4">
            <span className="font-mono text-xs font-semibold text-[#28018a]">
              Chapter 01 · Story
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447] sm:text-[1.75rem]">
              My Background
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4b5565]">
              How everyday curiosity grew into hands-on technical work.
            </p>
          </div>

          <div className="lg:col-span-8">
            <div className="relative rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_6px_26px_rgba(15,36,71,0.035)] sm:p-9 lg:p-10">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3.5 left-3.5 h-3 w-3 border-t border-l border-[#28018a]/40"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 bottom-3.5 h-3 w-3 border-r border-b border-[#28018a]/40"
              />

              <p className="font-[var(--font-display)] text-lg leading-[1.75] font-medium tracking-[-0.01em] text-[#0f2447] sm:text-[1.3rem] sm:leading-[1.72]">
                {BACKGROUND_STORY}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#eef1f5] pt-4 text-xs font-medium text-[#4b5565]">
                <span className="text-[#0f2447]">{EDUCATION_RECORD.degree}</span>
                <span aria-hidden="true" className="text-[#94a3b8]">·</span>
                <span className="text-[#28018a]">{EDUCATION_RECORD.graduation}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Section 03: Education & Work Experience Timeline */}
      <section
        id="about-experience"
        aria-label="Education and Work Experience"
        className="scroll-mt-24 border-t border-[#dfe4ec] py-14 sm:py-18"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Education separation & summary */}
          <div className="space-y-6 lg:col-span-4">
            <div>
              <span className="font-mono text-xs font-semibold text-[#28018a]">
                Chapter 02 · Timeline
              </span>
              <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
                Education &amp; Work Experience
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4b5565]">
                Perjalanan pengalaman kerja profesional dan kontribusi langsung di lapangan.
              </p>
            </div>

            {/* Distinct Education entry */}
            <article
              aria-label="Education"
              className="rounded-2xl border border-[#dfe4ec] bg-white p-5 shadow-[0_2px_12px_rgba(15,36,71,0.025)] sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#28018a] uppercase">
                  Education
                </span>
                <GraduationCap className="h-4 w-4 text-[#28018a]" strokeWidth={1.75} />
              </div>
              <h3 className="mt-3 font-[var(--font-display)] text-lg font-bold text-[#0f2447]">
                {EDUCATION_RECORD.degree}
              </h3>
              <p className="mt-1 font-mono text-xs font-medium text-[#4b5565]">
                {EDUCATION_RECORD.graduation}
              </p>
            </article>
          </div>

          {/* Right column: Work Experience Timeline */}
          <div className="lg:col-span-8">
            <div className="mb-5 flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 text-[#28018a]" strokeWidth={1.75} />
              <h3 className="font-[var(--font-display)] text-base font-semibold text-[#0f2447]">
                Work Experience
              </h3>
            </div>

            <motion.ol
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.15}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="relative space-y-6 before:absolute before:top-4 before:bottom-4 before:left-[11px] before:w-[1.5px] before:bg-[#dfe4ec]"
            >
              {WORK_EXPERIENCE.map((job) => (
                <li key={job.company} className="relative pl-9 sm:pl-10">
                  <span
                    aria-hidden="true"
                    className={`absolute top-6 left-0 flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                      job.isCurrent
                        ? 'border-[#28018a] bg-[#28018a]'
                        : 'border-[#0f2447] bg-white'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        job.isCurrent ? 'bg-white' : 'bg-[#0f2447]'
                      }`}
                    />
                  </span>

                  <article className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-colors duration-200 hover:border-[#28018a]/30 sm:p-7">
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <h4 className="font-[var(--font-display)] text-lg font-bold text-[#0f2447]">
                        {job.company}
                      </h4>
                      <span className="font-mono text-xs font-medium text-[#28018a] sm:shrink-0">
                        {job.period}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#1e2430]">{job.role}</p>
                    <p className="mt-3 text-sm leading-[1.72] text-[#4b5565]">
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
