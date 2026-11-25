import {motion} from 'motion/react';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function HomeQuoteSection() {
  return (
    <section
      id="home-reflection"
      aria-label="Personal quote"
      className="scroll-mt-24 pt-14 pb-20 sm:pt-20 sm:pb-28 lg:pt-24 lg:pb-32"
    >
      <motion.div
        initial={{opacity: 0, y: 22}}
        whileInView={{opacity: 1, y: 0}}
        viewport={{once: true, amount: 0.25}}
        transition={{duration: 0.65, ease: EASE_OUT_CUBIC}}
        className="group relative mx-auto max-w-4xl rounded-2xl border border-[#dfe4ec] bg-white/75 px-6 py-12 text-center shadow-[0_8px_30px_rgba(15,36,71,0.03)] transition-[border-color,box-shadow,background-color] duration-200 ease-out hover:border-[#28018a]/30 hover:bg-white hover:shadow-[0_14px_38px_rgba(40,1,138,0.06)] sm:px-12 sm:py-16 lg:px-16"
      >
        {/* Subtle corner hairlines */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l border-[#28018a]/35 transition-colors duration-200 group-hover:border-[#28018a]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r border-b border-[#28018a]/35 transition-colors duration-200 group-hover:border-[#28018a]"
        />

        <motion.div
          initial={{opacity: 0, scale: 0.92}}
          whileInView={{opacity: 1, scale: 1}}
          viewport={{once: true, amount: 0.3}}
          transition={{duration: 0.45, delay: 0.08, ease: EASE_OUT_CUBIC}}
          aria-hidden="true"
          className="mx-auto mb-5 font-[var(--font-display)] text-5xl leading-none font-bold text-[#28018a]/20 select-none transition-colors duration-200 group-hover:text-[#28018a]/35"
        >
          &ldquo;
        </motion.div>

        <blockquote className="font-[var(--font-display)] text-[clamp(1.32rem,2.5vw,2.05rem)] font-medium leading-[1.52] tracking-[-0.015em] text-[#0f2447] text-balance">
          &ldquo;I believe that who we become matters just as much as what we achieve. Every experience is a lesson, every challenge is an opportunity, and every step forward is part of a journey that never truly ends.&rdquo;
        </blockquote>

        <motion.div
          initial={{opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.3}}
          transition={{duration: 0.5, delay: 0.16, ease: EASE_OUT_CUBIC}}
          className="mt-9 flex items-center justify-center gap-3 text-sm font-medium text-[#4b5565]"
        >
          <span aria-hidden="true" className="h-[1px] w-7 bg-[#28018a]/40" />
          <span className="tracking-[0.01em] text-[#0f2447]">Rahmatullah</span>
          <span aria-hidden="true" className="h-[1px] w-7 bg-[#28018a]/40" />
        </motion.div>
      </motion.div>
    </section>
  );
}
