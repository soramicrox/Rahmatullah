import type {CSSProperties} from 'react';
import {motion} from 'motion/react';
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
  return (
    <motion.article
      initial={{opacity: 0, y: 18}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.15}}
      transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
      className="relative overflow-hidden rounded-3xl border border-[var(--color-navy)] bg-[var(--color-navy)] p-6 text-[#F7F4EE] shadow-[0_20px_50px_rgba(20,33,61,0.18)] sm:p-8 lg:p-10"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-4 left-4 h-4 w-4 border-t border-l border-[var(--color-amber)]/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 bottom-4 h-4 w-4 border-r border-b border-[var(--color-amber)]/50"
      />

      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#060B16] via-[#0B1528] to-[#14213D] shadow-inner">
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

            <div
              aria-hidden="true"
              className="absolute top-[18%] right-[16%] h-20 w-20 rounded-full bg-[radial-gradient(circle,rgba(255,204,102,0.9)_0%,rgba(255,176,32,0.38)_40%,rgba(255,176,32,0)_74%)] blur-[1px]"
            />

            <div
              aria-hidden="true"
              className="absolute -bottom-[42%] -left-[22%] h-[115%] w-[68%] rounded-full border-t-2 border-sky-300/45 bg-[radial-gradient(circle_at_70%_25%,#3B82F6_0%,#1D4ED8_32%,#0B1936_75%,#050B18_100%)] shadow-[0_0_45px_rgba(56,189,248,0.28)]"
            />

            <div
              aria-hidden="true"
              className="absolute top-[42%] left-[38%] -translate-x-1/2 -translate-y-1/2 -rotate-12"
            >
              <svg
                width="92"
                height="44"
                viewBox="0 0 92 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
              >
                <ellipse cx="10" cy="24" rx="7" ry="3" fill="#FFB020" fillOpacity="0.65" />
                <path d="M14 23L34 15L72 19L86 23L70 28L32 30L14 23Z" fill="#CBD5E1" />
                <path d="M26 17L16 8L38 15L26 17Z" fill="#94A3B8" />
                <path d="M26 29L18 37L40 29L26 29Z" fill="#64748B" />
                <path d="M52 18.5C58 18 65 19.5 68 22L54 22.5L52 18.5Z" fill="#38BDF8" />
                <circle cx="58" cy="20.5" r="1.5" fill="#F8FAFC" />
              </svg>
            </div>

            <div
              aria-hidden="true"
              className="absolute inset-y-4 right-4 flex w-[34%] flex-col justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] p-3 backdrop-blur-md"
            >
              <div className="mb-1 h-1.5 w-14 rounded bg-[var(--color-amber)]/80" />
              <div className="h-2 w-full rounded bg-white/25" />
              <div className="h-2 w-4/5 rounded bg-white/15" />
              <div className="h-2 w-5/6 rounded bg-white/15" />
              <div className="h-2 w-3/4 rounded bg-white/10" />
            </div>

            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-white/80 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
              MAIN MENU COMPOSITION PREVIEW
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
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
