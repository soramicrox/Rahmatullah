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

const NEXT_STEPS = [
  {
    index: '01',
    title: 'Fresh Concept',
    description:
      'Previous prototype, 3D engine, and assets have been completely cleared to make room for a new direction.',
    icon: Compass,
  },
  {
    index: '02',
    title: 'Lightweight Build',
    description:
      'Starting from a clean foundation so the next game stays focused, responsive, and easy to iterate on.',
    icon: Layers3,
  },
  {
    index: '03',
    title: 'More Live Experiments',
    description:
      'While the new project takes shape, the interactive web utilities remain live inside the Playground.',
    icon: SlidersHorizontal,
  },
] as const;

export function ProjectsView({onSelectSection}: ProjectsViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isGameOpen, setIsGameOpen] = useState(false);
  const [GameModal, setGameModal] = useState<
    typeof import('./game/GamePortalModal').GamePortalModal | null
  >(null);

  const handleEnterGame = async () => {
    flushSync(() => setIsGameOpen(true));
    try {
      if (!GameModal) {
        const mod = await import('./game/GamePortalModal');
        setGameModal(() => mod.GamePortalModal);
      }
    } catch {
      setIsGameOpen(false);
    }
  };

  const handleCloseGame = () => {
    setIsGameOpen(false);
    if (document.fullscreenElement === document.documentElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  };

  return (
    <div className="projects-page-root bg-[var(--color-linen)]">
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
            Clean Slate &amp; Upcoming Builds
          </span>
        </motion.div>

        {/* Clean Slate Header */}
        <motion.header
          aria-label="Projects overview"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="py-12 sm:py-16 lg:py-20"
        >
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-2 border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-[var(--color-navy)] uppercase">
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-[var(--color-amber)]" />
                Planning Next Build
              </span>
            </div>

            <h1 className="mt-5 font-[var(--font-display)] text-[clamp(2.25rem,4.5vw,3.65rem)] font-bold leading-[1.06] tracking-[-0.032em] text-[var(--color-navy)] text-balance">
              Starting fresh<span className="text-[var(--color-amber)]">.</span>
            </h1>

            <p className="mt-5 max-w-[58ch] text-[15.5px] leading-[1.78] text-[var(--color-text-secondary)] sm:text-[17px]">
              The previous game prototype, heavy engine dependencies, and assets have been removed
              from this page. This space is now clear and ready for a brand-new interactive game
              concept built from the ground up.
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
          aria-label="Current status"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.05}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="border-y border-[var(--color-border)]"
        >
          <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] md:grid-cols-3 md:divide-x md:divide-y-0">
            {NEXT_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.index}
                  className={`py-7 sm:py-8 ${
                    idx === 0
                      ? 'md:pr-8'
                      : idx === 1
                        ? 'md:px-8'
                        : 'md:pl-8'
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
            className="fixed inset-0 z-[10000] grid place-items-center bg-[#0F172A] text-sm font-medium text-[#F7F4EE]"
          >
            Opening game viewport…
          </div>
        ))}
    </div>
  );
}
