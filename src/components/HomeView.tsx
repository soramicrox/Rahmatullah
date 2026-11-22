import {useState} from 'react';
import {motion} from 'motion/react';
import {User} from 'lucide-react';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;
const HERO_PORTRAIT_SRC = '/assets/aistudio/20251005_191147_496.jpg__1__3912b29f.jpeg';

export function HomeView() {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
      <section
        aria-label="Introduction"
        className="pt-5 pb-20 sm:pt-28 sm:pb-28 lg:pt-32 lg:pb-32"
      >
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <motion.div
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="lg:col-span-6"
          >
            <div aria-hidden="true" className="mb-5 h-[2px] w-10 bg-[#0f2447] sm:mb-8" />
            <h1 className="font-[var(--font-display)] text-[clamp(2.4rem,4.6vw,4rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0f2447] text-balance">
              Hello, I&apos;m Rahmatullah.
            </h1>
            <p className="mt-6 max-w-[36ch] text-lg leading-[1.65] text-[#2a3240] sm:text-xl lg:text-[1.3rem]">
              Driven by curiosity, guided by purpose, and committed to continuous growth.
            </p>
          </motion.div>

          <motion.div
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.45, delay: 0.08, ease: EASE_OUT_CUBIC}}
            className="flex lg:col-span-6 lg:justify-end"
          >
            <div className="relative aspect-square w-full max-w-[380px] overflow-hidden rounded-2xl border border-[#dce2eb] bg-[#eef1f5] sm:max-w-[440px] lg:max-w-[500px] xl:max-w-[520px]">
              {imageError ? (
                <div className="flex h-full w-full flex-col items-center justify-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#d3dae6] bg-[#f7f8fa] text-[#526584]">
                    <User className="h-7 w-7" strokeWidth={1.5} />
                  </div>
                  <span className="mt-3.5 text-sm font-medium tracking-[0.01em] text-[#526584]">
                    Rahmatullah
                  </span>
                </div>
              ) : (
                <img
                  src={HERO_PORTRAIT_SRC}
                  alt="Portrait of Rahmatullah"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="h-full w-full object-cover object-center"
                />
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <motion.section
        aria-label="Personal quote"
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.5, delay: 0.14, ease: EASE_OUT_CUBIC}}
        className="mx-auto max-w-4xl pt-6 pb-24 text-center sm:pt-12 sm:pb-32"
      >
        <div aria-hidden="true" className="mx-auto mb-10 h-[1.5px] w-12 bg-[#0f2447]/25" />
        <blockquote className="font-[var(--font-display)] text-[clamp(1.5rem,2.7vw,2.25rem)] font-medium leading-[1.45] tracking-[-0.015em] text-[#0f2447] text-balance">
          &ldquo;I believe that who we become matters just as much as what we achieve. Every experience is a lesson, every challenge is an opportunity, and every step forward is part of a journey that never truly ends.&rdquo;
        </blockquote>
      </motion.section>
    </div>
  );
}
