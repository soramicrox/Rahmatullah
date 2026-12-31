import {useState} from 'react';
import {flushSync} from 'react-dom';
import {motion, useReducedMotion} from 'motion/react';
import {ArrowRight, Play} from 'lucide-react';
import type {NavSection} from '../types/navigation';
import {CastleDefenseSchematic} from './projects/CastleDefenseSchematic';
import {CastleProgressionShowcase} from './projects/CastleProgressionShowcase';
import '../styles/projects/projects.css';

interface ProjectsViewProps {
  onSelectSection?: (section: NavSection) => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const GAMEPLAY_SYSTEMS = [
  {
    index: '01',
    title: 'Autonomous Defense',
    description:
      'Wall defenses operate with low micromanagement to match the player’s role as an ordinary guard. Paired auto-ballistas acquire approaching threats on their own, the overhead gate oil cauldron triggers against climbing or breaching raiders on a cooldown, and allied garrison guards hold the perimeter alongside you.',
  },
  {
    index: '02',
    title: 'Combat & Survival',
    description:
      'Frontline ranged combat centers on upgradable archery and siege bolts across escalating enemy waves. Heavy enemies expose weakpoints with build-up stagger gauges that briefly interrupt telegraphed attacks while you balance ammo, reloads, gate integrity, and your own survival.',
  },
  {
    index: '03',
    title: 'Living Kingdom',
    description:
      'Outside combat, time moves through a continuous day/night cycle, dynamic weather states, and seasonal progression. Behind the south wall, the settlement, townsfolk, and castle fortifications advance autonomously through seven tiers of growth.',
  },
] as const;

const TECH_STACK = [
  {
    name: 'Babylon.js',
    purpose: '3D game engine and rendering.',
  },
  {
    name: 'React',
    purpose: 'HUD and interface.',
  },
  {
    name: 'TypeScript',
    purpose: 'Game systems and application logic.',
  },
  {
    name: 'localStorage',
    purpose: 'Local persistence.',
  },
  {
    name: 'Blender',
    purpose: '3D asset development pipeline.',
  },
] as const;

const TECHNICAL_HIGHLIGHTS = [
  {
    label: 'Shared projectile pooling',
    detail: 'Player bolts and wall turrets reuse fixed mesh pools to avoid per-frame allocations.',
  },
  {
    label: 'Hierarchical pivot rigging',
    detail: 'Characters and weapons animate through nested transform pivots rather than heavy skinning.',
  },
  {
    label: 'Obstacle collision resolution',
    detail: 'Push-out and tangent-slide checks keep guards, citizens, and raiders clear of solid landmarks.',
  },
  {
    label: 'Mobile-focused performance considerations',
    detail: 'Hardware scaling, reduced entity caps, and lightweight shaders target responsive mobile browsers.',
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

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-10 lg:px-12">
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
            Kingdom Survival Game · In Development
          </span>
        </motion.div>

        {/* Hero Section: Two-column editorial intro + Interactive Castle Defense Schematic */}
        <motion.header
          aria-label="Myrenthia project overview"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="py-10 sm:py-14 lg:py-18"
        >
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12">
            {/* Left Column: Title, description, metadata, CTAs */}
            <div className="min-w-0 lg:pt-2">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[var(--color-text-secondary)]">
                <span className="font-semibold text-[#8F630E]">In Development</span>
                <span aria-hidden="true">·</span>
                <span>Kingdom Survival</span>
                <span aria-hidden="true">·</span>
                <span>Babylon.js &amp; React</span>
              </div>

              <h1 className="mt-4 font-[var(--font-display)] text-[clamp(2.5rem,5vw,3.95rem)] font-bold leading-[1.03] tracking-[-0.032em] text-[var(--color-navy)] uppercase text-balance">
                Myrenthia<span className="text-[var(--color-amber)]">.</span>
              </h1>

              <p className="mt-5 max-w-[48ch] text-[15.5px] leading-[1.78] text-[var(--color-text-secondary)] sm:text-[16.5px]">
                A single-player 3D kingdom survival game where you play as an ordinary castle
                guard. Defend your fortress, master ranged combat, and survive increasingly
                dangerous raids while an autonomous kingdom grows around you.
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

              <p className="mt-6 max-w-[46ch] text-xs leading-[1.6] text-[var(--color-text-muted)]">
                Single-player · Mobile-optimized browser WebGL · Select any element on the
                schematic to inspect its role along the south wall.
              </p>
            </div>

            {/* Right Column: Interactive Castle Defense Schematic */}
            <div className="min-w-0">
              <CastleDefenseSchematic />
            </div>
          </div>
        </motion.header>

        {/* Core Gameplay Systems — Three Editorial Columns */}
        <motion.section
          aria-label="Core gameplay systems"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.08}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="border-t border-[var(--color-border)]"
        >
          <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] md:grid-cols-3 md:divide-x md:divide-y-0">
            {GAMEPLAY_SYSTEMS.map((item, idx) => (
              <article
                key={item.index}
                className={`py-8 sm:py-10 ${
                  idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[#9A6B12] tabular-nums">
                    {item.index}
                  </span>
                  <span aria-hidden="true" className="h-px flex-1 bg-[var(--color-border)]" />
                </div>
                <h2 className="mt-4 font-[var(--font-display)] text-[1.08rem] font-bold leading-snug tracking-[-0.018em] text-[var(--color-navy)]">
                  {item.title}
                </h2>
                <p className="mt-2.5 max-w-[38ch] text-[14.5px] leading-[1.72] text-[var(--color-text-secondary)]">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </motion.section>

        {/* Interactive Castle Progression (Tiers 01–07) */}
        <motion.section
          aria-label="Castle progression across seven tiers"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.06}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
        >
          <CastleProgressionShowcase />
        </motion.section>

        {/* Technical Overview — Built Under the Hood */}
        <motion.section
          aria-label="Technical architecture and stack"
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.06}}
          transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
          className="border-b border-[var(--color-border)] py-12 sm:py-16"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
            {/* Left: Heading + Technical Stack Ledger */}
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#9A6B12] uppercase">
                Technical Overview
              </p>
              <h2 className="mt-2 font-[var(--font-display)] text-[clamp(1.6rem,2.8vw,2.1rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[var(--color-navy)] text-balance">
                Built Under the Hood
              </h2>
              <p className="mt-2.5 max-w-[44ch] text-[14.5px] leading-[1.68] text-[var(--color-text-secondary)]">
                A lean browser-first stack focused on keeping 3D rendering, interface state, and
                simulation loops predictable on both desktop and mobile hardware.
              </p>

              <dl className="mt-7 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                {TECH_STACK.map((tech) => (
                  <div
                    key={tech.name}
                    className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                  >
                    <dt className="font-[var(--font-display)] text-[14.5px] font-bold text-[var(--color-navy)]">
                      {tech.name}
                    </dt>
                    <dd className="text-[13.5px] text-[var(--color-text-secondary)] sm:text-right">
                      {tech.purpose}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Right: Engineering Highlights Ledger */}
            <div className="min-w-0 lg:pt-8">
              <p className="font-mono text-[10.5px] font-semibold tracking-[0.09em] text-[var(--color-text-muted)] uppercase">
                Implementation Highlights
              </p>
              <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-6 border-t border-[var(--color-border)] pt-6 sm:grid-cols-2">
                {TECHNICAL_HIGHLIGHTS.map((item) => (
                  <div key={item.label} className="min-w-0">
                    <h3 className="font-[var(--font-display)] text-[14.5px] font-bold leading-snug text-[var(--color-navy)]">
                      {item.label}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-[1.65] text-[var(--color-text-secondary)]">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-7 border-t border-[var(--color-border)] pt-4 text-xs leading-[1.65] text-[var(--color-text-muted)]">
                Note: Myrenthia remains in active development. The interactive wall schematic and
                tier elevation above are explanatory architectural diagrams rather than rendered
                gameplay captures.
              </p>
            </div>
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
