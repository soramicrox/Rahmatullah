import {useRef} from 'react';
import {motion, useScroll, useTransform} from 'motion/react';
import {ArrowDown, ArrowRight} from 'lucide-react';
import {HomePortraitFrame} from './home/HomePortraitFrame';
import {HomeQuoteSection} from './home/HomeQuoteSection';
import {useEditorialViewport} from '../hooks/useEditorialLayout';
import '../styles/home/home.css';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const PROFILE_HIGHLIGHTS = [
  {index: '01', label: 'IT Support & Troubleshooting'},
  {index: '02', label: 'AI-Assisted Web Dev'},
  {index: '03', label: 'Based in Indonesia'},
] as const;

export function HomeView() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const {parallaxScale} = useEditorialViewport();

  const {scrollYProgress} = useScroll({
    target: rootRef,
    offset: ['start start', 'end start'],
  });

  const gridY = useTransform(
    scrollYProgress,
    (p) => Math.round(p * 16 * parallaxScale * 100) / 100,
  );
  const glowY = useTransform(
    scrollYProgress,
    (p) => Math.round(p * 10 * parallaxScale * 100) / 100,
  );

  const scrollToBuilding = () => {
    const target = document.getElementById('currently-building');
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  };

  return (
    <div ref={rootRef} className="home-editorial-root">
      {/* Subtle architectural surface atmosphere scoped to Home */}
      <motion.div
        aria-hidden="true"
        style={{y: gridY}}
        className="home-editorial-grid pointer-events-none absolute inset-x-0 top-0 h-[760px] will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        style={{y: glowY}}
        className="home-editorial-glow pointer-events-none absolute inset-0 will-change-transform"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
        {/* Quiet editorial index bar */}
        <motion.div
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--color-border)] pt-5 pb-4 text-xs font-medium text-[var(--color-text-muted)] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
            <span className="font-mono tracking-[0.06em] text-[var(--color-navy)]">
              INTRODUCTION / 001
            </span>
          </div>

          <button
            type="button"
            onClick={scrollToBuilding}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[var(--color-navy)] transition-colors duration-200 hover:bg-[var(--color-hover)] hover:underline hover:decoration-[var(--color-amber)] hover:underline-offset-4"
          >
            <span>Currently Building</span>
            <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </motion.div>

        {/* Hero split section */}
        <section
          aria-label="Introduction"
          className="pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24"
        >
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left column: Typographic hierarchy */}
            <div className="lg:col-span-7">
              <motion.div
                initial={{opacity: 0, scaleX: 0.4}}
                animate={{opacity: 1, scaleX: 1}}
                transition={{duration: 0.5, ease: EASE_OUT_CUBIC}}
                style={{transformOrigin: 'left'}}
                aria-hidden="true"
                className="mb-6 flex items-center gap-2 sm:mb-8"
              >
                <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
              </motion.div>

              <motion.h1
                initial={{opacity: 0, y: 16}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.55, delay: 0.05, ease: EASE_OUT_CUBIC}}
                className="font-[var(--font-display)] text-[clamp(2.45rem,4.8vw,4.35rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[var(--color-navy)] text-balance"
              >
                <span className="block font-semibold text-[var(--color-text-secondary)] text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.2] tracking-[-0.02em]">
                  Hello, I&apos;m
                </span>
                <span className="mt-1 block">
                  Rahmatullah<span className="text-[var(--color-amber)]">.</span>
                </span>
              </motion.h1>

              <motion.p
                initial={{opacity: 0, y: 14}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.55, delay: 0.14, ease: EASE_OUT_CUBIC}}
                className="mt-6 max-w-[44ch] text-lg leading-[1.68] text-[var(--color-text-secondary)] sm:text-xl lg:text-[1.32rem]"
              >
                IT Support by day, building web apps and small interactive tools with AI on the side.
              </motion.p>

              {/* Action links */}
              <motion.div
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5, delay: 0.22, ease: EASE_OUT_CUBIC}}
                className="mt-8 flex flex-wrap items-center gap-3.5"
              >
                <a
                  href="#projects"
                  onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                  className="group inline-flex min-h-[44px] items-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.14)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)] hover:shadow-[0_10px_24px_rgba(20,33,61,0.18)]"
                >
                  <span>Explore Projects</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={1.85}
                  />
                </a>
                <a
                  href="#about"
                  onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[11px] bg-[var(--color-navy)] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-[var(--color-linen)] shadow-[0_4px_14px_rgba(20,33,61,0.12)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-navy-hover)]"
                >
                  <span>About Me</span>
                </a>
              </motion.div>

              {/* Profile highlights baseline */}
              <motion.div
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.55, delay: 0.28, ease: EASE_OUT_CUBIC}}
                className="mt-10 border-t border-[var(--color-border)] pt-6 sm:mt-12"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
                  {PROFILE_HIGHLIGHTS.map((item) => (
                    <div
                      key={item.index}
                      className="group flex items-baseline gap-2.5"
                    >
                      <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]"
                        />
                        {item.index}
                      </span>
                      <span className="text-sm font-medium leading-snug text-[var(--color-navy)] transition-colors duration-200 group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:underline-offset-4">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Right column: Portrait frame */}
            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <HomePortraitFrame parallaxScale={parallaxScale} />
            </div>
          </div>
        </section>

        {/* Architectural section divider */}
        <div aria-hidden="true" className="relative flex items-center justify-center">
          <div className="h-[1px] w-full bg-[var(--color-border)]" />
          <span className="absolute flex h-5 w-5 items-center justify-center bg-[var(--color-linen)]">
            <span className="h-1.5 w-1.5 rotate-45 border border-[var(--color-navy)]/50 bg-[var(--color-amber)]" />
          </span>
        </div>

        {/* Compact Currently Building showcase */}
        <HomeQuoteSection />
      </div>
    </div>
  );
}
