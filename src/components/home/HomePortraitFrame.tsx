import {useRef, useState} from 'react';
import {motion, useScroll, useTransform} from 'motion/react';
import {User} from 'lucide-react';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;
const HERO_PORTRAIT_SRC = '/assets/aistudio/20251005_191147_496.jpg__1__3912b29f.jpeg';

interface HomePortraitFrameProps {
  parallaxScale?: number;
}

export function HomePortraitFrame({parallaxScale = 1}: HomePortraitFrameProps) {
  const [imageError, setImageError] = useState(false);
  const frameRef = useRef<HTMLElement | null>(null);

  const {scrollYProgress} = useScroll({
    target: frameRef,
    offset: ['start start', 'end start'],
  });

  const bracketsY = useTransform(
    scrollYProgress,
    (p) => Math.round(-p * 8 * parallaxScale * 100) / 100,
  );
  const cardY = useTransform(
    scrollYProgress,
    (p) => Math.round(p * 10 * parallaxScale * 100) / 100,
  );

  return (
    <motion.figure
      ref={frameRef}
      initial={{opacity: 0, y: 18, scale: 0.98}}
      animate={{opacity: 1, y: 0, scale: 1}}
      transition={{duration: 0.65, delay: 0.14, ease: EASE_OUT_CUBIC}}
      className="relative w-full max-w-[360px] sm:max-w-[430px] lg:max-w-[470px]"
    >
      {/* Subtle precision corner brackets drifting slightly opposite to portrait mat */}
      <motion.div
        aria-hidden="true"
        style={{y: bracketsY}}
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <span className="absolute -top-2 -left-2 h-4 w-4 border-t-[1.5px] border-l-[1.5px] border-[var(--color-amber)]" />
        <span className="absolute -top-2 -right-2 h-4 w-4 border-t-[1.5px] border-r-[1.5px] border-[var(--color-navy)]/45" />
        <span className="absolute -right-2 -bottom-2 h-4 w-4 border-r-[1.5px] border-b-[1.5px] border-[var(--color-amber)]" />
        <span className="absolute -bottom-2 -left-2 h-4 w-4 border-b-[1.5px] border-l-[1.5px] border-[var(--color-navy)]/45" />
      </motion.div>

      {/* Outer gallery mat (r_outer = 22px, p-2.5 = 10px -> r_inner = 12px) */}
      <motion.div
        style={{y: cardY}}
        className="home-portrait-card group relative rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 shadow-[0_14px_38px_rgba(20,33,61,0.07)] transition-[border-color,box-shadow] duration-200 ease-out hover:border-[var(--color-navy)]/30 hover:shadow-[0_18px_44px_rgba(20,33,61,0.11)] will-change-transform"
      >
        <div className="relative aspect-square w-full overflow-hidden rounded-[12px] bg-[var(--color-surface-muted)]">
          {imageError ? (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[var(--color-linen)] to-[var(--color-surface-muted)]">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-navy)]">
                <User className="h-7 w-7" strokeWidth={1.5} />
              </div>
              <span className="mt-3.5 text-sm font-medium tracking-[0.01em] text-[var(--color-navy)]">
                Rahmatullah
              </span>
            </div>
          ) : (
            <motion.div
              initial={{scale: 1.06, opacity: 0.75}}
              animate={{scale: 1, opacity: 1}}
              transition={{duration: 0.85, delay: 0.16, ease: EASE_OUT_CUBIC}}
              className="h-full w-full"
            >
              <img
                src={HERO_PORTRAIT_SRC}
                alt="Portrait of Rahmatullah"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.025]"
              />
            </motion.div>
          )}

          {/* Subtle optical sheen sweep on hover */}
          <div
            aria-hidden="true"
            className="home-portrait-sheen pointer-events-none absolute inset-0"
          />
        </div>

        {/* Clean unboxed editorial caption */}
        <figcaption className="mt-3 flex items-center justify-between px-1.5 pb-1 text-xs font-medium text-[var(--color-text-muted)]">
          <span className="tracking-[0.01em] text-[var(--color-navy)]">Rahmatullah</span>
          <span className="flex items-center gap-2 text-[var(--color-text-muted)]">
            <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]/75 transition-[width] duration-200 group-hover:w-9 group-hover:bg-[var(--color-amber)]" />
            <span>Taken in 2026</span>
          </span>
        </figcaption>
      </motion.div>
    </motion.figure>
  );
}
