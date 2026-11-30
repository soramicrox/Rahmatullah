import {useRef} from 'react';
import {motion, useScroll, useTransform} from 'motion/react';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

interface HomeQuoteSectionProps {
  parallaxScale?: number;
}

export function HomeQuoteSection({parallaxScale = 1}: HomeQuoteSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const {scrollYProgress} = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const quoteMarkY = useTransform(
    scrollYProgress,
    (p) => Math.round((0.5 - p) * 12 * parallaxScale * 100) / 100,
  );

  return (
    <section
      ref={sectionRef}
      id="home-reflection"
      aria-label="Personal quote"
      className="scroll-mt-24 pt-14 pb-20 sm:pt-20 sm:pb-28 lg:pt-24 lg:pb-32"
    >
      <motion.div
        initial={{opacity: 0, y: 22}}
        whileInView={{opacity: 1, y: 0}}
        viewport={{once: true, amount: 0.25}}
        transition={{duration: 0.65, ease: EASE_OUT_CUBIC}}
        className="group relative mx-auto max-w-4xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-6 py-12 text-center shadow-[0_8px_30px_rgba(20,33,61,0.04)] transition-[border-color,box-shadow,background-color] duration-200 ease-out hover:border-[var(--color-navy)]/30 hover:bg-[var(--color-surface)] hover:shadow-[0_14px_38px_rgba(20,33,61,0.07)] sm:px-12 sm:py-16 lg:px-16"
      >
        {/* Subtle corner hairlines */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l border-[var(--color-amber)]/75 transition-colors duration-200 group-hover:border-[var(--color-amber)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r border-b border-[var(--color-amber)]/75 transition-colors duration-200 group-hover:border-[var(--color-amber)]"
        />

        <motion.div
          style={{y: quoteMarkY}}
          aria-hidden="true"
          className="mx-auto mb-5 font-[var(--font-display)] text-5xl leading-none font-bold text-[var(--color-amber)]/55 select-none will-change-transform transition-colors duration-200 group-hover:text-[var(--color-amber)]/85"
        >
          &ldquo;
        </motion.div>

        <blockquote className="font-[var(--font-display)] text-[clamp(1.32rem,2.5vw,2.05rem)] font-medium leading-[1.52] tracking-[-0.015em] text-[var(--color-navy)] text-balance">
          &ldquo;I believe that who we become matters just as much as what we achieve. Every experience is a lesson, every challenge is an opportunity, and every step forward is part of a journey that never truly ends.&rdquo;
        </blockquote>

        <motion.div
          initial={{opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.3}}
          transition={{duration: 0.5, delay: 0.16, ease: EASE_OUT_CUBIC}}
          className="mt-9 flex items-center justify-center gap-3 text-sm font-medium text-[var(--color-navy)]"
        >
          <span aria-hidden="true" className="h-[1.5px] w-7 bg-[var(--color-amber)]" />
          <span className="tracking-[0.01em] text-[var(--color-navy)]">Rahmatullah</span>
          <span aria-hidden="true" className="h-[1.5px] w-7 bg-[var(--color-amber)]" />
        </motion.div>
      </motion.div>
    </section>
  );
}
