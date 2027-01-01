import {motion, useReducedMotion} from 'motion/react';
import {Play} from 'lucide-react';
import '../styles/projects/projects.css';

interface ProjectsViewProps {
  onEnterGame: () => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function ProjectsView({onEnterGame}: ProjectsViewProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="projects-page-root flex flex-1 flex-col bg-[var(--color-linen)]">
      <div
        aria-hidden="true"
        className="projects-page-grid pointer-events-none absolute inset-x-0 top-0 h-[520px]"
      />
      <div
        aria-hidden="true"
        className="projects-page-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-10 lg:px-12">
        <motion.div
          initial={prefersReducedMotion ? false : {opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.25, ease: EASE_OUT}}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[var(--color-border)] pt-6 pb-4 text-xs text-[var(--color-text-secondary)] sm:pt-24 lg:pt-28"
        >
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-[2px] w-4 bg-[var(--color-amber)]" />
            <span className="font-mono font-medium tracking-[0.06em] text-[var(--color-navy)] tabular-nums">
              Projects
            </span>
          </div>
          <span className="font-medium text-[var(--color-text-secondary)]">
            Upcoming Game
          </span>
        </motion.div>

        <motion.section
          aria-label="Enter game"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="flex flex-1 flex-col items-start justify-center py-20 sm:py-28"
        >
          <h1 className="font-[var(--font-display)] text-[clamp(2.4rem,5vw,3.8rem)] font-bold leading-[1.04] tracking-[-0.032em] text-[var(--color-navy)] uppercase">
            Projects<span className="text-[var(--color-amber)]">.</span>
          </h1>

          <p className="mt-4 max-w-[44ch] text-[15.5px] leading-[1.7] text-[var(--color-text-secondary)]">
            Reserved space for the next browser game.
          </p>

          <div className="mt-8">
            <button
              type="button"
              onClick={onEnterGame}
              className="group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[11px] bg-[var(--color-navy)] px-6 py-3 text-sm font-semibold text-[var(--color-linen)] shadow-[0_8px_22px_rgba(20,33,61,0.16)] transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:bg-[var(--color-navy-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-linen)] sm:text-[15px]"
            >
              <Play
                className="h-4 w-4 fill-[var(--color-amber)] text-[var(--color-amber)] transition-transform duration-150 group-hover:scale-105"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Enter Game</span>
            </button>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
