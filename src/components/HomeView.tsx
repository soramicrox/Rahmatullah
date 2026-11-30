import {useRef} from 'react';
import {motion, useScroll, useTransform} from 'motion/react';
import {ArrowDown, ArrowRight} from 'lucide-react';
import {HomePortraitFrame} from './home/HomePortraitFrame';
import {HomeQuoteSection} from './home/HomeQuoteSection';
import {useEditorialViewport} from '../hooks/useEditorialLayout';
import '../styles/home/home.css';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const GUIDING_THEMES = [
  {index: '01', label: 'Curiosity'},
  {index: '02', label: 'Purpose'},
  {index: '03', label: 'Continuous Growth'},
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

  const scrollToReflection = () => {
    const target = document.getElementById('home-reflection');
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
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#dfe4ec]/90 pt-5 pb-4 text-xs font-medium text-[#4b5565] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#28018a]" />
            <span className="font-mono tracking-[0.06em] text-[#0f2447]">
              INTRODUCTION / 001
            </span>
          </div>

          <button
            type="button"
            onClick={scrollToReflection}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 text-xs font-medium whitespace-nowrap text-[#394d70] transition-colors duration-200 hover:text-[#28018a]"
          >
            <span>Reflection</span>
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
                <span className="h-[2px] w-10 bg-[#0f2447]" />
                <span className="h-[2px] w-3 bg-[#28018a]" />
              </motion.div>

              <motion.h1
                initial={{opacity: 0, y: 16}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.55, delay: 0.05, ease: EASE_OUT_CUBIC}}
                className="font-[var(--font-display)] text-[clamp(2.45rem,4.8vw,4.35rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#0f2447] text-balance"
              >
                <span className="block font-semibold text-[#394d70] text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.2] tracking-[-0.02em]">
                  Hello, I&apos;m
                </span>
                <span className="mt-1 block">
                  Rahmatullah<span className="text-[#28018a]">.</span>
                </span>
              </motion.h1>

              <motion.p
                initial={{opacity: 0, y: 14}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.55, delay: 0.14, ease: EASE_OUT_CUBIC}}
                className="mt-6 max-w-[38ch] text-lg leading-[1.68] text-[#2a3240] sm:text-xl lg:text-[1.32rem]"
              >
                Driven by curiosity, guided by purpose, and committed to continuous growth.
              </motion.p>

              {/* Action links */}
              <motion.div
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5, delay: 0.22, ease: EASE_OUT_CUBIC}}
                className="mt-8 flex flex-wrap items-center gap-3.5"
              >
                <a
                  href="#about"
                  onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                  className="group inline-flex min-h-[44px] items-center gap-2 rounded-[11px] bg-[#28018a] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-white shadow-[0_6px_18px_rgba(40,1,138,0.18)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#1e016b] hover:shadow-[0_10px_24px_rgba(40,1,138,0.24)]"
                >
                  <span>About Me</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                  />
                </a>
                <a
                  href="#projects"
                  onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[11px] border border-[#dfe4ec] bg-white px-5 py-2.5 text-sm font-medium whitespace-nowrap text-[#0f2447] transition-[border-color,color,background-color] duration-200 ease-out hover:border-[#28018a] hover:text-[#28018a]"
                >
                  <span>Explore Projects</span>
                </a>
              </motion.div>

              {/* Editorial themes baseline derived directly from personal statement */}
              <motion.div
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.55, delay: 0.28, ease: EASE_OUT_CUBIC}}
                className="mt-10 border-t border-[#dfe4ec] pt-6 sm:mt-12"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
                  {GUIDING_THEMES.map((item) => (
                    <div
                      key={item.index}
                      className="group flex items-baseline gap-2.5"
                    >
                      <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                        {item.index}
                      </span>
                      <span className="text-sm font-medium text-[#0f2447] transition-colors duration-200 group-hover:text-[#28018a]">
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
          <div className="h-[1px] w-full bg-[#dfe4ec]" />
          <span className="absolute flex h-5 w-5 items-center justify-center bg-[#f7f8fa]">
            <span className="h-1.5 w-1.5 rotate-45 border border-[#28018a]/65 bg-[#f7f8fa]" />
          </span>
        </div>

        {/* Scroll-triggered quote section */}
        <HomeQuoteSection parallaxScale={parallaxScale} />
      </div>
    </div>
  );
}
