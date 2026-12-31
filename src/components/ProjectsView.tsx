import {useState} from 'react';
import {flushSync} from 'react-dom';
import {motion} from 'motion/react';
import {
  ArrowRight,
  Clock3,
  Code2,
  Cpu,
  LayoutGrid,
  Play,
  Shield,
} from 'lucide-react';
import type {NavSection} from '../types/navigation';
import {EmpireCrestLogo} from './game/EmpireCrestLogo';
import '../styles/projects/projects.css';

interface ProjectsViewProps {
  onSelectSection?: (section: NavSection) => void;
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const CASE_STUDY_ANCHORS = [
  {index: '01', label: 'Project Overview & Goals', targetId: 'case-summary'},
  {index: '02', label: 'What I Built', targetId: 'case-role'},
  {index: '03', label: 'Engine & Kingdom Simulation', targetId: 'case-tech'},
] as const;

const PROJECT_INFO_ITEMS = [
  {
    label: 'Role',
    value: 'Solo Creator & AI-Assisted Dev',
  },
  {
    label: 'Genre',
    value: 'Third-Person Medieval Fantasy Action-Defense',
  },
  {
    label: 'Platform',
    value: 'Desktop Browser Prototype',
  },
  {
    label: 'Stack & Method',
    value: 'Babylon.js, React & TypeScript, Rigged GLB Character, Kingdom Simulation',
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Castle Guard Combat Loop',
    desc: "Defining the guard's role around castle patrols, bow and crossbow combat, monster waves, kill rewards, and upgrades to the player's own weapons.",
  },
  {
    step: '02',
    title: 'Third-Person Character and Castle',
    desc: 'Building the Babylon.js scene, importing the rigged GLB guard, and adding third-person movement through a compact courtyard, wall walk, gate, and access ramp.',
  },
  {
    step: '03',
    title: 'Wave Defense and Guard Progression',
    desc: 'Creating the combat loop with cinder-wraith attack waves, ranged projectiles, weapon selection, coin rewards, and a castle defense meter.',
  },
  {
    step: '04',
    title: 'Autonomous Kingdom Time and Growth',
    desc: 'Making the kingdom advance independently: calendar time, food, treasury, population, defense, and castle tier change without player-directed construction.',
  },
] as const;

const OPTIMIZATION_ITEMS = [
  {
    index: '01',
    title: 'Rigged Guard Animations',
    desc: 'The current slice imports a real rigged GLB guard and plays its idle, walk, run, and jump clips through the third-person controller.',
  },
  {
    index: '02',
    title: 'Compact Castle Defense Arena',
    desc: 'A compact courtyard, wall walk, gate, and ramp form the patrol space. Babylon.js updates the camera, enemies, and projectiles in the 3D scene.',
  },
  {
    index: '03',
    title: 'Wave Combat and Rewards',
    desc: 'Monster waves create direct ranged combat and rewards. Bow and crossbow differ in firing speed, projectile speed, and upgrade damage.',
  },
  {
    index: '04',
    title: 'Independent Kingdom Progression',
    desc: 'The kingdom clock updates resources and allows the castle to expand on its own. The former strategy engines and their dedicated gameplay assets have been removed.',
  },
] as const;

const TECH_STACK = [
  {
    name: 'Babylon.js 3D Engine',
    role: 'Third-person camera, castle scene, projectiles and waves',
    icon: Cpu,
  },
  {
    name: 'Rigged Guard Character',
    role: 'GLB skeletal mesh and imported animation groups',
    icon: Shield,
  },
  {
    name: 'Autonomous Kingdom Clock',
    role: 'Calendar, resources, castle growth and local saves',
    icon: Clock3,
  },
  {
    name: 'Tailwind CSS',
    role: 'Portfolio design system & responsive mobile layout',
    icon: LayoutGrid,
  },
] as const;

export function ProjectsView({onSelectSection}: ProjectsViewProps) {
  const [isGameOpen, setIsGameOpen] = useState(false);
  const [GameModal, setGameModal] = useState<typeof import('./game/EmpireGameModal').EmpireGameModal | null>(null);

  const scrollToTarget = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  // Mount portal synchronously inside click gesture, then requestFullscreen on the modal container
  const handleLaunchGame = async () => {
    flushSync(() => setIsGameOpen(true));
    try {
      if (!document.fullscreenElement && typeof document.documentElement.requestFullscreen === 'function') {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fixed viewport styling remains full-screen where browser fullscreen is unavailable.
    }
    try {
      const orientation = screen.orientation as unknown as {lock?: (type: string) => Promise<void>};
      if (orientation?.lock) await orientation.lock('landscape');
    } catch {
      // CSS rotates the game surface on mobile browsers without orientation locking.
    }
    try {
      const gameModule = await import('./game/EmpireGameModal');
      flushSync(() => setGameModal(() => gameModule.EmpireGameModal));
    } catch {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      setIsGameOpen(false);
    }
  };

  const handleCloseGame = () => {
    setIsGameOpen(false);
    try { screen.orientation?.unlock?.(); } catch { /* Browser may not expose orientation unlock. */ }
    if (document.fullscreenElement === document.documentElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  };

  return (
    <div className="projects-page-root bg-[var(--color-linen)]" style={isGameOpen ? {visibility: 'hidden'} : undefined}>
      {/* Subtle architectural atmosphere */}
      <div
        aria-hidden="true"
        className="projects-page-grid pointer-events-none absolute inset-x-0 top-0 h-[620px]"
      />
      <div
        aria-hidden="true"
        className="projects-page-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 lg:px-12">
        {/* Quiet Editorial Index Bar */}
        <motion.div
          initial={{opacity: 0, y: 6}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.35, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[var(--color-border)] pt-6 pb-4 text-xs text-[var(--color-text-secondary)] sm:pt-24 lg:pt-28"
        >
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-[2px] w-4 bg-[var(--color-amber)]" />
            <span className="font-mono font-medium tracking-[0.06em] text-[var(--color-navy)] tabular-nums">
              Featured Project / 003
            </span>
          </div>
          <span className="font-medium text-[var(--color-text-secondary)]">
            Third-Person Castle Defense &amp; Case Study
          </span>
        </motion.div>

        {/* OPEN EDITORIAL PROJECT INTRODUCTION (Replaces boxed dark showcase card) */}
        <motion.header
          aria-label="Featured project introduction"
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.42, ease: EASE_OUT_CUBIC}}
          className="grid grid-cols-1 gap-10 py-10 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-16"
        >
          {/* Left: Primary Title, Honest Status, Description & Prototype Action */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-2 border border-[#B9851C]/45 bg-[var(--color-amber-soft)] px-2.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-[#7D5508] uppercase">
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-[#B9851C]" />
                In Development
              </span>
              <span aria-hidden="true" className="text-[var(--color-border-strong)]">
                /
              </span>
              <span className="text-[var(--color-text-secondary)]">
                Case Study
              </span>
            </div>

            <h1 className="mt-5 font-[var(--font-display)] text-[clamp(2.35rem,4.7vw,3.9rem)] font-bold leading-[1.04] tracking-[-0.032em] text-[var(--color-navy)] text-balance">
              Empire of Crowns<span className="text-[var(--color-amber)]">.</span>
            </h1>
            <p className="mt-2 font-[var(--font-display)] text-lg font-medium tracking-[-0.012em] text-[var(--color-text-secondary)] sm:text-xl">
              Castle Guard Defense
            </p>

            <p className="mt-5 max-w-[56ch] text-[15.5px] leading-[1.76] text-[var(--color-text-secondary)] sm:text-[16.5px]">
              A third-person medieval fantasy defense game. You play a castle guard who patrols a compact courtyard and wall walk, then uses bows and crossbows to defend the gate from monster waves. You earn coins and improve your own weapons, while the kingdom's resources, calendar, and castle growth continue without player management.
              </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <button
                type="button"
                onClick={() => void handleLaunchGame()}
                className="group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[11px] bg-[var(--color-navy)] px-6 py-3 text-sm font-semibold text-[var(--color-linen)] shadow-[0_8px_22px_rgba(20,33,61,0.16)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[var(--color-navy-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-linen)] sm:text-[15px]"
              >
                <Play
                  className="h-4 w-4 fill-[var(--color-amber)] text-[var(--color-amber)] transition-transform duration-150 group-hover:scale-105"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Enter the Watch</span>
              </button>

              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                Playable guard-defense slice · Active build
              </span>
            </div>
          </div>

          {/* Right: Borderless Compact Concept Visual (Transparent PNG) */}
          <figure className="mx-auto w-full max-w-[480px] lg:col-span-5 lg:ml-auto lg:mr-0 lg:max-w-none">
            <div className="flex w-full items-center justify-center">
              <picture className="flex w-full justify-center">
                <source
                  type="image/webp"
                  srcSet="/assets/aistudio/empire-fortress-preview-400w.webp 400w, /assets/aistudio/empire-fortress-preview-600w.webp 600w"
                  sizes="(max-width: 639px) calc(100vw - 48px), (max-width: 1023px) 480px, 465px"
                />
                <img
                  src="/assets/aistudio/1000330314_b12cef3a.png"
                  alt="Empire of Crowns castle concept illustration"
                  width={600}
                  height={338}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className="aspect-[600/338] h-auto w-full max-w-[480px] object-contain lg:max-w-none lg:origin-center lg:scale-[1.12]"
                />
              </picture>
            </div>

            <figcaption className="mt-6 flex items-center justify-between gap-4 px-1 lg:mt-9">
              <div className="flex min-w-0 items-center gap-2.5">
                <EmpireCrestLogo className="h-7 w-7 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate font-[var(--font-display)] text-xs font-bold tracking-[0.02em] text-[var(--color-navy)]">
                    Empire of Crowns
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                    Early castle concept illustration
                  </p>
                </div>
              </div>

              <span className="shrink-0 font-mono text-[11px] font-semibold tracking-[0.04em] text-[#8F630E]">
                Concept Visual
              </span>
            </figcaption>
          </figure>
        </motion.header>

        {/* METADATA LEDGER — Unboxed Horizontal Hairline Grid */}
        <motion.section
          aria-label="Project information"
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, delay: 0.05, ease: EASE_OUT_CUBIC}}
          className="border-y border-[var(--color-border)]"
        >
          <dl className="grid grid-cols-1 divide-y divide-[var(--color-border)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-12">
            {PROJECT_INFO_ITEMS.map((item, idx) => (
              <div
                key={item.label}
                className={`py-5 sm:py-6 ${
                  idx === 0
                    ? 'lg:col-span-3 lg:pr-6'
                    : idx === 1
                      ? 'sm:border-l sm:border-[var(--color-border)] sm:pl-6 lg:col-span-3 lg:pr-6'
                      : idx === 2
                        ? 'sm:border-t sm:border-[var(--color-border)] lg:col-span-2 lg:border-t-0 lg:border-l lg:px-6'
                        : 'sm:border-t sm:border-l sm:border-[var(--color-border)] sm:pl-6 lg:col-span-4 lg:border-t-0'
                }`}
              >
                <dt className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                  {item.label}
                </dt>
                <dd className="mt-1.5 font-[var(--font-display)] text-sm font-semibold leading-snug text-[var(--color-navy)] sm:text-[15px]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </motion.section>

        {/* COMPACT HORIZONTAL CASE STUDY ANCHOR NAVIGATION */}
        <nav
          aria-label="Case study sections"
          className="border-b border-[var(--color-border)]"
        >
          <ul className="flex items-center gap-6 overflow-x-auto sm:gap-9 lg:gap-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {CASE_STUDY_ANCHORS.map((anchor) => (
              <li key={anchor.targetId} className="shrink-0">
                <button
                  type="button"
                  onClick={() => scrollToTarget(anchor.targetId)}
                  className="group flex min-h-[48px] cursor-pointer items-center gap-2.5 py-3 text-sm font-medium whitespace-nowrap text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-navy)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)]"
                >
                  <span className="font-mono text-xs font-semibold text-[#9A6B12] tabular-nums">
                    {anchor.index}
                  </span>
                  <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:decoration-2 group-hover:underline-offset-4">
                    {anchor.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* EDITORIAL CASE STUDY BODY */}
        <div className="pt-14 sm:pt-16 lg:pt-20">
          {/* 01. Project Overview & Goals — Open Two-Column Composition */}
          <section
            id="case-summary"
            aria-label="Project Overview and Goals"
            className="scroll-mt-24 pb-14 sm:pb-16 lg:pb-20"
          >
            <motion.div
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.2}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-12"
            >
              <div className="lg:col-span-4">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-secondary)]">
                  <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]" />
                  <span className="font-mono text-[var(--color-navy)] tabular-nums">01</span>
                  <span aria-hidden="true">·</span>
                  <span>Project Goal</span>
                </p>
                <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold leading-[1.18] tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[2rem]">
                  Project Overview &amp; Goals
                </h2>
              </div>

              <div className="space-y-5 text-[15.5px] leading-[1.82] text-[var(--color-text-secondary)] sm:text-[16.5px] lg:col-span-8 lg:max-w-[64ch]">
                <p>
                  This project explores what it means to serve inside a living medieval kingdom. The first playable slice focuses on third-person movement, a compact castle arena, monster waves, weapon progression, and an autonomous calendar and resource simulation.
                  </p>
                <p>
                  The rebuild uses Babylon.js for the 3D scene and a rigged GLB character for movement. Kingdom state is saved locally. The player can help defend the castle but never directs construction, the economy, or the kingdom's politics.
                  </p>
              </div>
            </motion.div>
          </section>

          {/* 02. Development Process — Numbered Editorial Timeline */}
          <section
            id="case-role"
            aria-label="What I Built"
            className="scroll-mt-24 border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
          >
            <div className="grid grid-cols-1 gap-4 pb-8 lg:grid-cols-12 lg:items-end lg:gap-12">
              <div className="lg:col-span-8">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-secondary)]">
                  <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]" />
                  <span className="font-mono text-[var(--color-navy)] tabular-nums">02</span>
                  <span aria-hidden="true">·</span>
                  <span>Development Process</span>
                </p>
                <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold leading-[1.18] tracking-[-0.025em] text-[var(--color-navy)] sm:text-[2rem]">
                  What I Built
                </h2>
              </div>
              <p className="text-sm font-medium text-[var(--color-text-muted)] lg:col-span-4 lg:justify-self-end lg:text-right">
                4 structured development stages
              </p>
            </div>

            <motion.ol
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.1}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]"
            >
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="group grid grid-cols-1 gap-4 py-7 sm:py-8 lg:grid-cols-12 lg:items-baseline lg:gap-8"
                >
                  <div className="flex items-baseline gap-3 lg:col-span-2">
                    <span className="font-[var(--font-display)] text-[1.75rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-navy)] tabular-nums transition-colors duration-200 group-hover:text-[#9A6B12] sm:text-[2rem]">
                      {item.step}
                    </span>
                    <span className="font-mono text-xs font-medium text-[var(--color-text-muted)] lg:hidden">
                      Stage {item.step}
                    </span>
                  </div>

                  <h3 className="font-[var(--font-display)] text-[1.125rem] font-bold leading-[1.35] tracking-[-0.015em] text-[var(--color-navy)] sm:text-[1.1875rem] lg:col-span-4">
                    {item.title}
                  </h3>

                  <p className="max-w-[58ch] text-[15px] leading-[1.76] text-[var(--color-text-secondary)] sm:text-[15.5px] lg:col-span-6">
                    {item.desc}
                  </p>
                </li>
              ))}
            </motion.ol>
          </section>

          {/* 03. Technology & Performance — Open Grid + Single Contrasting Tech Stack Band */}
          <section
            id="case-tech"
            aria-label="Engine and Kingdom Simulation"
            className="scroll-mt-24 border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
          >
            <div className="grid grid-cols-1 gap-5 pb-10 lg:grid-cols-12 lg:items-end lg:gap-12">
              <div className="lg:col-span-6">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-secondary)]">
                  <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]" />
                  <span className="font-mono text-[var(--color-navy)] tabular-nums">03</span>
                  <span aria-hidden="true">·</span>
                  <span>Stack &amp; Engineering</span>
                </p>
                <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold leading-[1.18] tracking-[-0.025em] text-[var(--color-navy)] sm:text-[2rem]">
                  Engine &amp; Kingdom Simulation
                </h2>
              </div>

              <p className="max-w-[54ch] text-[15px] leading-[1.72] text-[var(--color-text-secondary)] lg:col-span-6 lg:justify-self-end">
                The prototype focuses on a small set of real-time systems: one rigged guard, one castle space, ranged combat, enemy waves, and a kingdom simulation that continues while the player is on duty.
                </p>
            </div>

            {/* 4 Prototype Systems — Unboxed Hairline Editorial Grid */}
            <motion.div
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.1}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="grid grid-cols-1 border-b border-[var(--color-border)] sm:grid-cols-2 sm:gap-x-10 lg:gap-x-14"
            >
              {OPTIMIZATION_ITEMS.map((item) => (
                <article
                  key={item.title}
                  className="border-t border-[var(--color-border)] py-7 sm:py-8"
                >
                  <p className="font-mono text-xs font-semibold tracking-[0.04em] text-[#9A6B12] tabular-nums">
                    Prototype system {item.index}
                  </p>
                  <h3 className="mt-2.5 font-[var(--font-display)] text-[1.0625rem] font-bold leading-[1.35] tracking-[-0.012em] text-[var(--color-navy)] sm:text-[1.125rem]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 max-w-[52ch] text-[15px] leading-[1.74] text-[var(--color-text-secondary)]">
                    {item.desc}
                  </p>
                </article>
              ))}
            </motion.div>

            {/* Tech Stack — Single Deep Navy Horizontal Ledger with Genuine Icons */}
            <aside
              aria-label="Tech Stack"
              className="mt-10 rounded-2xl bg-[#0F1E36] p-7 text-[#F7F4EE] sm:p-9"
            >
              <div className="flex flex-col gap-1 border-b border-white/12 pb-5 sm:flex-row sm:items-baseline sm:justify-between">
                <h3 className="font-[var(--font-display)] text-lg font-bold tracking-[-0.015em] text-[#FAF8F3]">
                  Tech Stack
                </h3>
                <p className="font-mono text-xs text-[#E0AA3E]">
                  Core Architecture &amp; Tooling
                </p>
              </div>

              <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
                {TECH_STACK.map((stack) => {
                  const Icon = stack.icon;
                  return (
                    <li key={stack.name} className="flex flex-col gap-3">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/12 bg-white/[0.06] text-[#E0AA3E]">
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-[var(--font-display)] text-sm font-semibold leading-snug text-[#FAF8F3]">
                          {stack.name}
                        </p>
                        <p className="mt-1.5 text-[13px] leading-[1.62] text-[#C8D2E1]">
                          {stack.role}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </aside>
          </section>

          {/* 04. Honest Development Documentation Notice (Ready for future real screenshots) */}
          <section
            aria-label="Development documentation status"
            className="border-t border-[var(--color-border)] py-12 sm:py-14"
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-baseline lg:gap-12">
              <div className="lg:col-span-4">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-secondary)]">
                  <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]" />
                  <span>Visual Documentation</span>
                </p>
                <h2 className="mt-2 font-[var(--font-display)] text-lg font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                  Screenshots &amp; Media
                </h2>
              </div>

              <p className="max-w-[60ch] text-[15px] leading-[1.74] text-[var(--color-text-secondary)] lg:col-span-8">
                This rebuild is an early playable slice. The fortress artwork above is a{' '}
                <span className="font-semibold text-[var(--color-navy)]">Concept Visual</span>;
                launch the prototype to patrol the castle and defend the gate.
                </p>
            </div>
          </section>

          {/* Closing Lightweight Editorial CTA */}
          {onSelectSection && (
            <section
              aria-label="Next steps"
              className="flex flex-col items-start justify-between gap-6 border-t border-[var(--color-border)] pt-12 pb-16 sm:flex-row sm:items-center sm:pt-14 sm:pb-24"
            >
              <div>
                <p className="text-xs font-semibold tracking-[0.04em] text-[#9A6B12]">
                  Next Steps
                </p>
                <h2 className="mt-1.5 font-[var(--font-display)] text-[1.375rem] font-bold leading-snug tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.625rem]">
                  Interested in my skills and background?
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
                  onClick={() => onSelectSection('About')}
                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] transition-colors duration-150 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
                >
                  <span>About Me</span>
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Fullscreen Empire of Crowns game portal */}
      {isGameOpen && (GameModal ? (
        <GameModal onClose={handleCloseGame} />
      ) : (
        <div role="status" aria-live="polite" style={{position:'fixed',inset:0,zIndex:10000,display:'grid',placeItems:'center',background:'#111713',color:'#f3e7ca',fontFamily:'Inter,system-ui,sans-serif',visibility:'visible'}}>
          <style>{'@media (orientation:portrait) and (max-width:900px){.empire-launch-loading{width:100dvh!important;height:100vw!important;left:50%!important;top:50%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%) rotate(90deg)!important}}'}</style>
          <div className="empire-launch-loading" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',background:'#111713'}}><div style={{textAlign:'center',padding:24}}><div style={{color:'#d4ad69',fontSize:12,letterSpacing:'.22em',fontWeight:800}}>EMPIRE OF CROWNS</div><div style={{marginTop:14,fontSize:14}}>Preparing the watch menu…</div><div style={{margin:'18px auto 0',width:180,height:3,background:'rgba(243,231,202,.15)',overflow:'hidden'}}><div style={{width:'45%',height:'100%',background:'#d4ad69'}} /></div></div></div>
        </div>
      ))}
    </div>
  );
}
