import {useState} from 'react';
import {flushSync} from 'react-dom';
import {motion, useReducedMotion} from 'motion/react';
import {ArrowRight, Compass, Layers3, Play, SlidersHorizontal} from 'lucide-react';
import type {NavSection} from '../types/navigation';
import '../styles/projects/projects.css';

interface ProjectsViewProps {
  onSelectSection?: (section: NavSection) => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const BUILD_STAGES = [
  {
    index: '01',
    title: 'Boot & Menu Shell',
    description:
      'Fullscreen landscape experience with real asset preloading, twilight citadel backdrop, and live atmospheric canvas.',
    icon: Compass,
  },
  {
    index: '02',
    title: 'World Asset Pipeline',
    description:
      'Dedicated second loading screen that decodes textures, audio context, and chronicle saves before gameplay starts.',
    icon: Layers3,
  },
  {
    index: '03',
    title: 'Babylon.js Defense Slice',
    description:
      'Playable castle guard defense with ranged weapons, upgrades, enemy waves, and a 5-tier AI kingdom that grows over seasons.',
    icon: SlidersHorizontal,
  },
] as const;

export function ProjectsView({onSelectSection}: ProjectsViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isGameOpen, setIsGameOpen] = useState(false);
  const [GameModal, setGameModal] = useState<
    typeof import('./game/myrenthia/MyrenthiaModal').MyrenthiaModal | null
  >(null);

  const handleEnterGame = async () => {
    flushSync(() => setIsGameOpen(true));

    try {
      if (
        !document.fullscreenElement &&
        typeof document.documentElement.requestFullscreen === 'function'
      ) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fixed fullscreen shell still covers the viewport if browser blocks fullscreen.
    }

    try {
      const orientation = screen.orientation as unknown as {
        lock?: (type: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
      }
    } catch {
      // CSS 90deg landscape shell handles mobile portrait browsers without orientation lock.
    }

    try {
      if (!GameModal) {
        const mod = await import('./game/myrenthia/MyrenthiaModal');
        flushSync(() => setGameModal(() => mod.MyrenthiaModal));
      }
    } catch {
      if (document.fullscreenElement === document.documentElement) {
        void document.exitFullscreen().catch(() => undefined);
      }
      setIsGameOpen(false);
    }
  };

  const handleCloseGame = () => {
    setIsGameOpen(false);
    try {
      screen.orientation?.unlock?.();
    } catch {
      // Ignore browsers without orientation unlock.
    }
    if (document.fullscreenElement === document.documentElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  };

  return (
    <div
      className="projects-page-root bg-[var(--color-linen)]"
      style={isGameOpen ? {visibility: 'hidden'} : undefined}
    >
      {/* Subtle architectural atmosphere */}
      <div
        aria-hidden="true"
        className="projects-page-grid pointer-events-none absolute inset-x-0 top-0 h-[560px]"
      />
      <div
        aria-hidden="true"
        className="projects-page-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 lg:px-12">
        {/* Quiet Editorial Index Bar */}
        <motion.div
          initial={prefersReducedMotion ? false : {opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.25, ease: EASE_OUT}}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[var(--color-border)] pt-6 pb-4 text-xs text-[var(--color-text-secondary)] sm:pt-24 lg:pt-28"
        >
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-[2px] w-4 bg-[var(--color-amber)]" />
            <span className="font-mono font-medium tracking-[0.06em] text-[var(--color-navy)] tabular-nums">
              Projects / 003
            </span>
          </div>
          <span className="font-medium text-[var(--color-text-secondary)]">
            Kingdom Survival Game · In Progress
          </span>
        </motion.div>

        {/* Project Hero */}
        <motion.header
          aria-label="Myrenthia project overview"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="py-12 sm:py-16 lg:py-20"
        >
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[var(--color-text-secondary)]">
              <span className="font-semibold text-[#8F630E]">In Development</span>
              <span aria-hidden="true">·</span>
              <span>Kingdom Survival</span>
              <span aria-hidden="true">·</span>
              <span>Browser Fullscreen</span>
            </div>

            <h1 className="mt-4 font-[var(--font-display)] text-[clamp(2.35rem,4.7vw,3.8rem)] font-bold leading-[1.05] tracking-[-0.032em] text-[var(--color-navy)] text-balance">
              Myrenthia<span className="text-[var(--color-amber)]">.</span>
            </h1>

            <p className="mt-5 max-w-[58ch] text-[15.5px] leading-[1.78] text-[var(--color-text-secondary)] sm:text-[17px]">
              A single-player Babylon.js kingdom survival game. Play as an ordinary castle guard
              defending the front wall with upgradable ranged weapons while the AI kingdom advances
              through days, seasons, years, and five stages of castle growth on its own.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleEnterGame()}
                className="group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[11px] bg-[var(--color-navy)] px-6 py-3 text-sm font-semibold text-[var(--color-linen)] shadow-[0_8px_22px_rgba(20,33,61,0.16)] transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:bg-[var(--color-navy-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-linen)] sm:text-[15px]"
              >
                <Play
                  className="h-4 w-4 fill-[var(--color-amber)] text-[var(--color-amber)] transition-transform duration-150 group-hover:scale-105"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Enter Game</span>
              </button>
              {onSelectSection && (
                <button
                  type="button"
                  onClick={() => onSelectSection('Playground')}
                  className="group inline-flex min-h-[48px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] transition-colors duration-150 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
                >
                  <span>Open Playground</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
          </div>
        </motion.header>

        {/* Simple Open Status Ledger */}
        <motion.section
          aria-label="Current progress"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.05}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="border-y border-[var(--color-border)]"
        >
          <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] md:grid-cols-3 md:divide-x md:divide-y-0">
            {BUILD_STAGES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.index}
                  className={`py-7 sm:py-8 ${
                    idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold tracking-[0.04em] text-[#9A6B12] tabular-nums">
                      {item.index}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-navy)]">
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>
                  <h2 className="mt-4 font-[var(--font-display)] text-[1.0625rem] font-bold leading-snug tracking-[-0.015em] text-[var(--color-navy)]">
                    {item.title}
                  </h2>
                  <p className="mt-2 max-w-[38ch] text-[14.5px] leading-[1.7] text-[var(--color-text-secondary)]">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </motion.section>

        {/* Closing Lightweight Editorial CTA */}
        {onSelectSection && (
          <motion.section
            aria-label="Explore portfolio"
            initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.05}}
            transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
            className="flex flex-col items-start justify-between gap-6 pt-12 pb-16 sm:flex-row sm:items-center sm:pt-14 sm:pb-24"
          >
            <div>
              <p className="text-xs font-semibold tracking-[0.04em] text-[#9A6B12]">
                Explore More
              </p>
              <h2 className="mt-1.5 font-[var(--font-display)] text-[1.375rem] font-bold leading-snug tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.625rem]">
                Check out my skills and live browser tools.
              </h2>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectSection('Skills')}
                className="group inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.12)] transition-[background-color,transform] duration-150 hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)]"
              >
                <span>View Skills</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('Home')}
                className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] transition-colors duration-150 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
              >
                <span>Back to Home</span>
              </button>
            </div>
          </motion.section>
        )}
      </div>

      {isGameOpen &&
        (GameModal ? (
          <GameModal onClose={handleCloseGame} />
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="myrenthia-landscape-shell fixed inset-0 z-[10000] grid place-items-center bg-[#0A0E13] text-[#F3EEE2]"
            style={{visibility: 'visible'}}
          >
            <div className="text-center">
              <p className="myrenthia-font-display text-sm font-semibold tracking-[0.2em] text-[#E5C17A]">
                MYRENTHIA
              </p>
              <p className="mt-2.5 text-xs text-[#C6CFD7]">Opening fullscreen view…</p>
            </div>
          </div>
        ))}
    </div>
  );
}
