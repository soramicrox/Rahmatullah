import {type CSSProperties, useRef} from 'react';
import {motion, useMotionValue, useScroll, useSpring, useTransform} from 'motion/react';
import {FileText, Rocket, Sparkles} from 'lucide-react';
import {FLAGSHIP_PROJECT} from './projectsData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const PREVIEW_STARS = [
  {top: '14%', left: '18%', size: 2, duration: '3.6s', delay: '0.2s'},
  {top: '22%', left: '46%', size: 3, duration: '4.4s', delay: '1.1s'},
  {top: '16%', left: '72%', size: 2, duration: '3.2s', delay: '0.6s'},
  {top: '34%', left: '62%', size: 2, duration: '5.1s', delay: '1.8s'},
  {top: '44%', left: '30%', size: 2, duration: '4.1s', delay: '0.4s'},
  {top: '56%', left: '78%', size: 3, duration: '3.8s', delay: '1.4s'},
  {top: '68%', left: '54%', size: 2, duration: '4.6s', delay: '0.9s'},
  {top: '76%', left: '22%', size: 2, duration: '3.5s', delay: '2.1s'},
  {top: '28%', left: '84%', size: 2, duration: '4.8s', delay: '0.3s'},
  {top: '82%', left: '68%', size: 2, duration: '4.2s', delay: '1.6s'},
] as const;

interface VoidShowcaseCardProps {
  onLaunch: () => void;
  onOpenGdd: () => void;
}

export function VoidShowcaseCard({onLaunch, onOpenGdd}: VoidShowcaseCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);

  // Scroll-driven depth parallax & scale reveal
  const {scrollYProgress} = useScroll({
    target: cardRef,
    offset: ['start end', 'end start'],
  });
  const cardScale = useTransform(scrollYProgress, [0, 0.35, 0.7, 1], [0.96, 1, 1, 0.98]);
  const earthParallaxY = useTransform(scrollYProgress, [0, 1], [22, -22]);
  const shipParallaxY = useTransform(scrollYProgress, [0, 1], [14, -18]);
  const sunParallaxY = useTransform(scrollYProgress, [0, 1], [-12, 16]);

  // Pointer 3D tilt on desktop hover
  const tiltXRaw = useMotionValue(0);
  const tiltYRaw = useMotionValue(0);
  const rotateX = useSpring(tiltXRaw, {stiffness: 140, damping: 18});
  const rotateY = useSpring(tiltYRaw, {stiffness: 140, damping: 18});

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    tiltXRaw.set(-ny * 5.5);
    tiltYRaw.set(nx * 5.5);
  };

  const handlePointerLeave = () => {
    tiltXRaw.set(0);
    tiltYRaw.set(0);
  };

  return (
    <motion.article
      ref={cardRef}
      initial={{opacity: 0, y: 22}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.15}}
      transition={{duration: 0.5, ease: EASE_OUT_CUBIC}}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        scale: cardScale,
        rotateX,
        rotateY,
        transformPerspective: 1200,
      }}
      className="relative overflow-hidden rounded-3xl border border-[var(--color-navy)] bg-[var(--color-navy)] p-6 text-[#F7F4EE] shadow-[0_24px_60px_rgba(20,33,61,0.22)] will-change-transform sm:p-8 lg:p-10"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-4 left-4 h-4 w-4 border-t border-l border-[var(--color-amber)]/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 bottom-4 h-4 w-4 border-r border-b border-[var(--color-amber)]/50"
      />

      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 lg:gap-10">
        {/* Left Column: Multi-Layer Parallax Orbital Telemetry Preview */}
        <div className="md:col-span-6">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#040812] via-[#091326] to-[#14213D] shadow-inner">
            {PREVIEW_STARS.map((star, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className="void-star absolute rounded-full bg-white"
                style={
                  {
                    top: star.top,
                    left: star.left,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    '--twinkle-duration': star.duration,
                    '--twinkle-delay': star.delay,
                  } as CSSProperties
                }
              />
            ))}

            {/* Animated Orbital Radar Rings */}
            <motion.div
              aria-hidden="true"
              animate={{rotate: 360}}
              transition={{duration: 38, repeat: Infinity, ease: 'linear'}}
              className="absolute top-1/2 left-[42%] h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-sky-400/20"
            />
            <motion.div
              aria-hidden="true"
              animate={{rotate: -360}}
              transition={{duration: 24, repeat: Infinity, ease: 'linear'}}
              className="absolute top-1/2 left-[42%] h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10"
            />

            {/* Distant Sun with parallax */}
            <motion.div
              aria-hidden="true"
              style={{y: sunParallaxY}}
              className="absolute top-[16%] right-[36%] h-16 w-16 rounded-full bg-[radial-gradient(circle,#FFFBEB_0%,rgba(255,204,102,0.85)_26%,rgba(255,176,32,0.32)_52%,rgba(255,176,32,0)_76%)] will-change-transform"
            />

            {/* Curved Earth Horizon with parallax */}
            <motion.div
              aria-hidden="true"
              style={{y: earthParallaxY}}
              className="absolute -bottom-[44%] -left-[22%] h-[118%] w-[70%] rounded-full border-t-2 border-sky-300/55 bg-[radial-gradient(circle_at_70%_25%,#3B82F6_0%,#1D4ED8_32%,#0B1936_75%,#040914_100%)] shadow-[0_0_50px_rgba(56,189,248,0.3)] will-change-transform"
            />

            {/* Orbital Vessel Target Reticle & Silhouette with parallax */}
            <motion.div
              aria-hidden="true"
              style={{y: shipParallaxY}}
              className="absolute top-[42%] left-[41%] -translate-x-1/2 -translate-y-1/2 will-change-transform"
            >
              <div className="relative flex items-center justify-center">
                <span className="absolute h-16 w-16 rounded-full border border-[#FFB020]/35" />
                <span className="absolute -top-3 -right-7 font-mono text-[8px] tracking-widest text-[#FFB020]/80">
                  AEGIS-01
                </span>
                <svg
                  width="64"
                  height="32"
                  viewBox="0 0 92 44"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="-rotate-12 drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]"
                >
                  <ellipse cx="12" cy="24" rx="9" ry="3.2" fill="#38BDF8" fillOpacity="0.75" />
                  <path d="M16 23L36 15L74 19L86 23L70 28L34 30L16 23Z" fill="#E2E8F0" />
                  <path d="M28 17L16 7L40 15L28 17Z" fill="#64748B" />
                  <path d="M28 29L18 38L42 29L28 29Z" fill="#475569" />
                  <path d="M52 18.5C58 18 65 19.5 68 22L54 22.5L52 18.5Z" fill="#38BDF8" />
                </svg>
              </div>
            </motion.div>

            {/* Translucent Right Mini Menu Concept */}
            <div
              aria-hidden="true"
              className="absolute inset-y-4 right-4 flex w-[31%] flex-col justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] p-3 backdrop-blur-md"
            >
              <div className="mb-1 h-1.5 w-12 rounded bg-[var(--color-amber)]/85" />
              <div className="h-2 w-full rounded bg-white/25" />
              <div className="h-2 w-4/5 rounded bg-white/15" />
              <div className="h-2 w-5/6 rounded bg-white/15" />
              <div className="h-2 w-3/4 rounded bg-white/10" />
            </div>

            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 font-mono text-[9px] tracking-[0.06em] text-white/85 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              INTERACTIVE 3D WEBGL LIVE
            </div>
          </div>
        </div>

        {/* Right Column: Info & Actions */}
        <div className="md:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-amber)]/35 bg-[var(--color-amber)]/10 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.06em] text-[var(--color-amber)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{FLAGSHIP_PROJECT.badge}</span>
          </div>

          <h3 className="mt-4 font-[var(--font-display)] text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl">
            {FLAGSHIP_PROJECT.title}
          </h3>

          <p className="mt-1.5 font-mono text-xs tracking-[0.05em] text-[var(--color-amber)]/90 uppercase">
            {FLAGSHIP_PROJECT.tagline}
          </p>

          <p className="mt-4 text-sm leading-[1.7] text-white/80 sm:text-base">
            {FLAGSHIP_PROJECT.description}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-3">
            {FLAGSHIP_PROJECT.specs.map((spec) => (
              <div key={spec.label}>
                <p className="font-mono text-[10px] tracking-[0.06em] text-white/50 uppercase">
                  {spec.label}
                </p>
                <p className="mt-0.5 text-xs font-medium text-white/90">{spec.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {FLAGSHIP_PROJECT.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-white/85"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onLaunch}
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-[11px] bg-[var(--color-amber)] px-6 py-2.5 text-sm font-bold tracking-[0.04em] text-[var(--color-navy)] shadow-[0_8px_24px_rgba(255,176,32,0.28)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)]"
            >
              <Rocket className="h-4 w-4" strokeWidth={2} />
              <span>LAUNCH</span>
            </button>

            <button
              type="button"
              onClick={onOpenGdd}
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-[11px] border border-white/25 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/[0.12]"
            >
              <FileText className="h-4 w-4" strokeWidth={1.85} />
              <span>Read Concept (GDD)</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
