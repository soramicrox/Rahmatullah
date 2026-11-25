import {motion} from 'motion/react';
import {HeartHandshake, Layers, Sparkles} from 'lucide-react';
import {
  A_FEW_THINGS,
  BEYOND_WORK_TEXT,
  EXPLORING_SUMMARY,
  EXPLORING_THREADS,
  LOOKING_FOR_TEXT,
} from './aboutData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function PersonalNotesAndNarrativeSection() {
  return (
    <>
      {/* Section 06: A Few Things About Me */}
      <section
        id="about-notes"
        aria-label="A Few Things About Me"
        className="scroll-mt-24 border-t border-[#dfe4ec] py-14 sm:py-18"
      >
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold text-[#28018a]">
            Chapter 05 · Personal Notes
          </span>
          <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
            A Few Things About Me
          </h2>
        </div>

        <motion.div
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.15}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          {A_FEW_THINGS.map((point, index) => (
            <article
              key={point}
              className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-colors duration-200 hover:border-[#28018a]/30 sm:p-7 ${
                index === 0 ? 'lg:col-span-6' : 'lg:col-span-3'
              }`}
            >
              <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                Note 0{index + 1}
              </span>
              <p
                className={`mt-5 text-[#1e2430] ${
                  index === 0
                    ? 'font-[var(--font-display)] text-lg leading-[1.6] font-medium text-[#0f2447]'
                    : 'text-sm leading-[1.72] sm:text-[15px]'
                }`}
              >
                {point}
              </p>
            </article>
          ))}
        </motion.div>
      </section>

      {/* Section 07: Currently Exploring */}
      <section
        aria-label="Currently Exploring"
        className="border-t border-[#dfe4ec] py-14 sm:py-18"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#28018a]" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold text-[#28018a]">
                Chapter 06 · Exploration
              </span>
            </div>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
              Currently Exploring
            </h2>
          </div>

          <motion.div
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] sm:p-8 lg:col-span-8"
          >
            <p className="text-base leading-[1.78] text-[#1e2430] sm:text-[17px]">
              {EXPLORING_SUMMARY}
            </p>

            <ul className="mt-6 grid grid-cols-1 gap-3 border-t border-[#eef1f5] pt-5 sm:grid-cols-2">
              {EXPLORING_THREADS.map((thread) => (
                <li
                  key={thread}
                  className="flex items-center gap-2.5 text-xs font-medium text-[#4b5565] sm:text-sm"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[#28018a]"
                  />
                  <span>{thread}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Sections 08 & 09: Beyond Work & What I'm Looking For */}
      <section
        aria-label="Beyond Work and Looking For"
        className="border-t border-[#dfe4ec] py-14 sm:py-18"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Section 08: Beyond Work */}
          <article className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] sm:p-8 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[#28018a]" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold text-[#28018a]">
                Personal Perspective
              </span>
            </div>
            <h2 className="mt-2 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[#0f2447]">
              Beyond Work
            </h2>
            <p className="mt-3 text-sm leading-[1.75] text-[#2a3240] sm:text-[15px]">
              {BEYOND_WORK_TEXT}
            </p>
          </article>

          {/* Section 09: What I'm Looking For */}
          <article className="rounded-2xl bg-[#0f2447] p-6 text-white shadow-[0_14px_34px_rgba(15,36,71,0.14)] sm:p-8 lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <HeartHandshake className="h-4 w-4 text-violet-300" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold text-violet-200">
                Looking Forward
              </span>
            </div>
            <h2 className="mt-2 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-white">
              What I&apos;m Looking For
            </h2>
            <p className="mt-3 text-sm leading-[1.75] text-white/85 sm:text-base">
              {LOOKING_FOR_TEXT}
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
