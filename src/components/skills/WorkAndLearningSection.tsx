import {motion} from 'motion/react';
import {Sparkles} from 'lucide-react';
import {CURRENTLY_LEARNING, HOW_I_WORK_PRINCIPLES} from './skillsData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function WorkAndLearningSection() {
  return (
    <>
      {/* Section 05: How I Work — Numbered Process Strip */}
      <section
        aria-label="How I Work"
        className="border-t border-[#dfe4ec] py-14 sm:py-18"
      >
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold text-[#28018a]">
            Working Principles
          </span>
          <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
            How I Work
          </h2>
          <p className="mt-2.5 text-base leading-[1.6] text-[#4b5565]">
            The principles behind the way I approach work and learning.
          </p>
        </div>

        <motion.ol
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.15}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="relative mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* Subtle connecting horizontal line on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[18px] right-12 left-12 hidden h-[1px] bg-[#dfe4ec] lg:block"
          />

          {HOW_I_WORK_PRINCIPLES.map((item) => {
            const PrincipleIcon = item.icon;
            return (
              <li key={item.title} className="relative flex min-w-0 flex-col">
                <div className="relative z-10 mb-4 flex items-center justify-between gap-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#dfe4ec] bg-white font-mono text-xs font-semibold text-[#28018a] tabular-nums shadow-[0_1px_4px_rgba(15,36,71,0.03)]">
                    {item.number}
                  </span>
                </div>

                <div className="flex flex-1 flex-col rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.025)] transition-colors duration-200 hover:border-[#28018a]/30">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-[var(--font-display)] text-base font-semibold text-[#0f2447]">
                      {item.title}
                    </h3>
                    <PrincipleIcon
                      className="h-4 w-4 shrink-0 text-[#28018a]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2.5 text-sm leading-[1.65] text-[#4b5565]">
                    {item.description}
                  </p>
                </div>
              </li>
            );
          })}
        </motion.ol>
      </section>

      {/* Section 06: Currently Learning — Evolving Exploration Timeline */}
      <section
        id="skills-learning"
        aria-label="Currently Learning"
        className="scroll-mt-24 border-t border-[#dfe4ec] py-14 sm:py-18"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#28018a]" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold text-[#28018a]">
                Active Focus
              </span>
            </div>
            <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
              Currently Learning
            </h2>
            <p className="mt-2.5 text-sm leading-[1.65] text-[#4b5565]">
              Areas I am actively exploring to sharpen structure and technical depth.
            </p>
          </div>

          <div className="lg:col-span-8">
            <ol className="relative space-y-4 before:absolute before:top-4 before:bottom-4 before:left-[11px] before:w-[1px] before:bg-[#dfe4ec]">
              {CURRENTLY_LEARNING.map((item) => (
                <li key={item.name} className="relative pl-9 sm:pl-10">
                  <span
                    aria-hidden="true"
                    className="absolute top-6 left-[5px] flex h-3.5 w-3.5 items-center justify-center bg-[#f7f8fa]"
                  >
                    <span className="h-2 w-2 rotate-45 border border-[#28018a] bg-white" />
                  </span>

                  <article className="rounded-2xl border border-[#dfe4ec] bg-white p-5 shadow-[0_2px_12px_rgba(15,36,71,0.025)] transition-colors duration-200 hover:border-[#28018a]/30 sm:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
                        {item.name}
                      </h3>
                      <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                        Focus {item.index}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-[1.65] text-[#4b5565]">
                      {item.focus}
                    </p>
                  </article>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
