import {motion} from 'motion/react';
import {APPROACH_PRINCIPLES, WHAT_I_DO} from './aboutData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function PracticeAndApproachSection() {
  return (
    <>
      {/* Section 04: What I Do */}
      <section
        aria-label="What I Do"
        className="border-t border-[#dfe4ec] py-14 sm:py-18"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <span className="font-mono text-xs font-semibold text-[#28018a]">
              Chapter 03 · Practice
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
              What I Do
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4b5565]">
              Two areas where hands-on problem solving and web exploration meet in my work.
            </p>
          </div>

          <motion.div
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-8"
          >
            {WHAT_I_DO.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-colors duration-200 hover:border-[#28018a]/30 sm:p-7"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                        {item.index}
                      </span>
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#f7f8fa] text-[#28018a]">
                        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="mt-5 font-[var(--font-display)] text-lg font-bold text-[#0f2447]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-[1.7] text-[#4b5565] sm:text-[15px]">
                      {item.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Section 05: My Approach — Editorial Numbered Narrative Manifest (distinct from Skills) */}
      <section
        aria-label="My Approach"
        className="border-t border-[#dfe4ec] py-14 sm:py-18"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <span className="font-mono text-xs font-semibold text-[#28018a]">
              Chapter 04 · Perspective
            </span>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
              My Approach
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4b5565]">
              How I stay grounded when learning, building, and solving everyday technical challenges.
            </p>
          </div>

          <motion.ol
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.15}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="divide-y divide-[#dfe4ec] border-y border-[#dfe4ec] lg:col-span-8"
          >
            {APPROACH_PRINCIPLES.map((item) => {
              const PrincipleIcon = item.icon;
              return (
                <li
                  key={item.title}
                  className="group flex flex-col gap-3 py-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <div className="flex items-center gap-3.5 sm:w-56 sm:shrink-0">
                    <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                      {item.number}
                    </span>
                    <PrincipleIcon
                      className="h-4 w-4 text-[#394d70] transition-colors group-hover:text-[#28018a]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h3 className="font-[var(--font-display)] text-base font-bold text-[#0f2447]">
                      {item.title}
                    </h3>
                  </div>

                  <p className="text-sm leading-[1.7] text-[#4b5565] sm:flex-1 sm:text-[15px]">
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
