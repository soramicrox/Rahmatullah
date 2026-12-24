import {useCallback, useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  ArrowRight,
  Castle,
  Clock,
  Cpu,
  Crown,
  Gamepad2,
  Layers,
  Map as MapIcon,
  Play,
  Shield,
  Smartphone,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import type {NavSection} from '../types/navigation';
import {
  DIFFICULTIES,
  FACTIONS,
  MAPS,
  formatDuration,
  getDifficultyById,
  getFactionById,
  getFavoriteFaction,
  getMapById,
  loadGameStats,
  type Difficulty,
  type FactionId,
  type LocalGameStats,
  type MapId,
  type SkirmishConfig,
} from './game/gameData';
import {GameModal} from './game/GameModal';
import '../styles/projects/projects.css';

interface ProjectsViewProps {
  onSelectSection?: (section: NavSection) => void;
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const CASE_STUDY_ANCHORS = [
  {index: '01', label: 'Game Concept & Mechanics', targetId: 'case-concept'},
  {index: '02', label: 'Mobile 3D Optimization', targetId: 'case-optimization'},
  {index: '03', label: 'Controls & Tech Stack', targetId: 'case-controls'},
] as const;

const OPTIMIZATION_TECHNIQUES = [
  {
    title: 'Procedural Low-Poly Geometry',
    detail:
      'Every keep turret, palm tree, rock outcrop, farm plot, wall, and unit is synthesized from primitive boxes, cylinders, and faceted polyhedra with zero external .glb downloads.',
  },
  {
    title: 'Mesh Instancing & ThinInstances',
    detail:
      'Identical terrain tiles are batched with GPU ThinInstances while repeated trees, boulders, and outer dunes share base geometry via createInstance() to slash WebGL draw calls.',
  },
  {
    title: 'Frozen World Matrices',
    detail:
      'Static terrain, cliffs, props, keeps, and settled buildings call freezeWorldMatrix() after their spawn animation finishes, eliminating per-frame matrix recalculations on mobile CPUs.',
  },
  {
    title: 'Dynamic Lazy-Loading',
    detail:
      'The entire @babylonjs/core engine module is code-split via dynamic import() and downloaded exclusively when the player clicks Launch Battle—keeping portfolio pages instant.',
  },
  {
    title: 'WebGL Shader Pre-Warming',
    detail:
      'Before revealing the battlefield, the loading screen waits for scene.executeWhenReady() and renders 2 real warm-up frames behind the overlay to prevent first-tap stutter.',
  },
  {
    title: 'Adaptive Scaling & Toggleable Shadows',
    detail:
      'Hardware scaling clamps devicePixelRatio to 1.5x (or 1.0x in LQ mode), paired with 1 HemisphericLight, 1 DirectionalLight, and toggleable 512/1024 shadow maps persisted in localStorage.',
  },
] as const;

const MECHANICS_PILLARS = [
  {
    icon: Castle,
    label: 'Stronghold Economy',
    text: 'Woodcutter Huts (+50% near palms), Stone Quarries (+50% near rocks), and Desert Farms (Food, unit cap, and Gold tax).',
  },
  {
    icon: Shield,
    label: 'Tactical Fortifications',
    text: 'Channel invading enemy waves through Stone Walls directly beneath automated Archer Towers with parabolic arrow volleys.',
  },
  {
    icon: Swords,
    label: 'Army & Stance AI',
    text: 'Build Barracks to train Swordsmen and Archers, then switch cleanly between Defend Castle and Charge Keep! orders.',
  },
] as const;

const STACK_ITEMS = [
  {name: 'Babylon.js', role: 'ES6 WebGL 3D engine & shadows'},
  {name: 'React 19', role: 'Responsive HUD & launcher state'},
  {name: 'Tailwind CSS', role: 'Editorial styling & mobile layout'},
  {name: 'LocalStorage', role: 'Saved records & graphics preference'},
] as const;

export function ProjectsView({onSelectSection}: ProjectsViewProps) {
  const [mapId, setMapId] = useState<MapId>('dunes');
  const [playerFaction, setPlayerFaction] = useState<FactionId>('aurelian');
  const [enemyFaction, setEnemyFaction] = useState<FactionId>('ashen');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [isGameOpen, setIsGameOpen] = useState(false);
  const [stats, setStats] = useState<LocalGameStats>(() => loadGameStats());

  const refreshStats = useCallback(() => {
    setStats(loadGameStats());
  }, []);

  const skirmishConfig = useMemo<SkirmishConfig>(
    () => ({mapId, playerFaction, enemyFaction, difficulty}),
    [mapId, playerFaction, enemyFaction, difficulty],
  );

  const selectedMap = getMapById(mapId);
  const selectedPlayer = getFactionById(playerFaction);
  const selectedEnemy = getFactionById(enemyFaction);
  const selectedDifficulty = getDifficultyById(difficulty);
  const favoriteFaction = getFavoriteFaction(stats);

  const scrollToTarget = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  return (
    <div className="projects-page-root">
      {/* Subtle architectural atmosphere matching Skills/About */}
      <div
        aria-hidden="true"
        className="projects-page-grid pointer-events-none absolute inset-x-0 top-0 h-[720px]"
      />
      <div
        aria-hidden="true"
        className="projects-page-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
        {/* Quiet editorial index bar */}
        <motion.div
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--color-border)] pt-5 pb-4 text-xs font-medium text-[var(--color-text-muted)] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
            <span className="font-mono tracking-[0.06em] text-[var(--color-navy)]">
              FEATURED PROJECTS / 003
            </span>
          </div>

          <span className="text-xs text-[var(--color-text-muted)]">
            Interactive 3D RTS &amp; Case Study
          </span>
        </motion.div>

        {/* Hero Introduction */}
        <motion.section
          aria-label="Featured project introduction"
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-12 sm:pt-14 sm:pb-14 lg:pt-16"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div aria-hidden="true" className="mb-6 flex items-center gap-2 sm:mb-7">
                <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
              </div>

              <h1 className="font-[var(--font-display)] text-[clamp(2.25rem,4.6vw,3.9rem)] font-bold leading-[1.08] tracking-[-0.028em] text-[var(--color-navy)] text-balance">
                Sand &amp; Crown<span className="text-[var(--color-amber)]">.</span>
              </h1>
              <p className="mt-5 max-w-[56ch] text-base leading-[1.7] text-[var(--color-text-secondary)] sm:text-lg lg:text-[1.15rem]">
                A lightweight, mobile-friendly 3D desert RTS inspired by classic castle-siege
                skirmishes—built with 100% original lore, procedural low-poly geometry, and
                lazy-loaded Babylon.js rendering.
              </p>
            </div>

            <nav
              aria-label="Case study sections"
              className="border-t border-[var(--color-border)] pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
            >
              <ul className="space-y-2.5">
                {CASE_STUDY_ANCHORS.map((anchor) => (
                  <li key={anchor.targetId}>
                    <button
                      type="button"
                      onClick={() => scrollToTarget(anchor.targetId)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 py-1 text-left text-sm font-medium text-[var(--color-navy)]"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                          {anchor.index}
                        </span>
                        <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:decoration-2 group-hover:underline-offset-4">
                          {anchor.label}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[1px] w-5 bg-[var(--color-border)] transition-all duration-200 group-hover:w-8 group-hover:bg-[var(--color-amber)]"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </motion.section>

        {/* Architectural section divider */}
        <div aria-hidden="true" className="relative flex items-center justify-center">
          <div className="h-[1px] w-full bg-[var(--color-border)]" />
          <span className="absolute flex h-5 w-5 items-center justify-center bg-[var(--color-linen)]">
            <span className="h-1.5 w-1.5 rotate-45 border border-[var(--color-navy)]/50 bg-[var(--color-amber)]" />
          </span>
        </div>

        {/* DEEP NAVY FEATURED GAME LAUNCHER CARD */}
        <motion.section
          aria-label="Sand and Crown skirmish launcher"
          initial={{opacity: 0, y: 16}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.5, delay: 0.08, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-14 sm:pt-12 sm:pb-16"
        >
          <div className="relative overflow-hidden rounded-3xl border border-[#0F1E36] bg-[#0F1E36] text-[#FAF8F3] shadow-[0_22px_60px_rgba(15,30,54,0.22)]">
            {/* Subtle architectural texture inside Deep Navy launcher */}
            <div
              aria-hidden="true"
              className="launcher-grid-pattern pointer-events-none absolute inset-0 opacity-70"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#F5A623]/12 blur-3xl"
            />

            <div className="relative z-10 p-6 sm:p-8 lg:p-10">
              {/* Launcher Header + Badges */}
              <div className="flex flex-col gap-6 border-b border-white/12 pb-7 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5A623]/40 bg-[#F5A623]/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F5A623]">
                      <Zap className="h-3 w-3" strokeWidth={2.2} />
                      Babylon.js 3D
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-200">
                      <Smartphone className="h-3 w-3" strokeWidth={2} />
                      Mobile Optimized
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-200">
                      <Sparkles className="h-3 w-3" strokeWidth={2} />
                      Local Save
                    </span>
                  </div>

                  <h2 className="mt-4 font-[var(--font-display)] text-2xl font-bold tracking-[-0.025em] text-[#FAF8F3] sm:text-3xl lg:text-[2.2rem]">
                    Sand &amp; Crown: Desert Skirmish
                  </h2>
                  <p className="mt-2.5 text-sm leading-[1.68] text-slate-300 sm:text-base">
                    Raise walls around your desert keep, balance wood, stone, food, and gold,
                    hold off escalating siege waves, and march your garrison to shatter the
                    rival citadel.
                  </p>
                </div>

                {/* Local Saved Statistics */}
                <dl className="grid shrink-0 grid-cols-3 gap-3 rounded-2xl border border-white/12 bg-[#0B172B]/85 p-3.5 sm:gap-5 sm:px-5 sm:py-4">
                  <div>
                    <dt className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wide text-slate-400">
                      <Trophy className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
                      <span>Wins</span>
                    </dt>
                    <dd className="mt-1 font-mono text-xl font-bold text-[#FAF8F3] tabular-nums">
                      {stats.matchesWon}
                    </dd>
                  </div>
                  <div className="border-l border-white/10 pl-3 sm:pl-5">
                    <dt className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wide text-slate-400">
                      <Clock className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
                      <span>Best</span>
                    </dt>
                    <dd className="mt-1 font-mono text-xl font-bold text-[#FAF8F3] tabular-nums">
                      {stats.fastestVictorySeconds !== null
                        ? formatDuration(stats.fastestVictorySeconds)
                        : '—'}
                    </dd>
                  </div>
                  <div className="border-l border-white/10 pl-3 sm:pl-5">
                    <dt className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wide text-slate-400">
                      <Crown className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
                      <span>Main</span>
                    </dt>
                    <dd className="mt-1 truncate text-sm font-bold text-[#F5A623] sm:text-base">
                      {favoriteFaction ? favoriteFaction.shortName : 'None'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* SKIRMISH SETUP SELECTOR */}
              <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
                {/* 1. Map Selector (4 procedural maps) */}
                <div className="lg:col-span-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#F5A623]">
                      <MapIcon className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Select Battlefield</span>
                    </h3>
                    <span className="font-mono text-[11px] text-slate-400">4 Maps</span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {MAPS.map((map) => {
                      const active = map.id === mapId;
                      return (
                        <button
                          key={map.id}
                          type="button"
                          onClick={() => setMapId(map.id)}
                          aria-pressed={active}
                          className={`group flex cursor-pointer flex-col rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-[#F5A623] bg-[#F5A623]/14 shadow-[0_0_0_1px_rgba(245,166,35,0.28)]'
                              : 'border-white/12 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-[var(--font-display)] text-sm font-bold text-[#FAF8F3]">
                              {map.name}
                            </span>
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-sm rotate-45"
                              style={{backgroundColor: map.accentHex}}
                            />
                          </div>
                          <p className="mt-1 text-xs text-slate-300">{map.tagline}</p>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {map.terrainTraits.map((trait) => (
                              <span
                                key={trait}
                                className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                              >
                                {trait}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Player Kingdom Selector (4 original factions) */}
                <div className="lg:col-span-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#F5A623]">
                      <Crown className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Player Kingdom</span>
                    </h3>
                    <span className="font-mono text-[11px] text-slate-400">4 Factions</span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {FACTIONS.map((faction) => {
                      const active = faction.id === playerFaction;
                      return (
                        <button
                          key={faction.id}
                          type="button"
                          onClick={() => {
                            setPlayerFaction(faction.id);
                            if (enemyFaction === faction.id) {
                              const fallbackEnemy = FACTIONS.find((f) => f.id !== faction.id);
                              if (fallbackEnemy) setEnemyFaction(fallbackEnemy.id);
                            }
                          }}
                          aria-pressed={active}
                          className={`flex cursor-pointer flex-col rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-[#F5A623] bg-[#F5A623]/14 shadow-[0_0_0_1px_rgba(245,166,35,0.28)]'
                              : 'border-white/12 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-white/25"
                              style={{backgroundColor: faction.primaryHex}}
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{backgroundColor: faction.secondaryHex}}
                              />
                            </span>
                            <span className="font-[var(--font-display)] text-sm font-bold text-[#FAF8F3]">
                              {faction.name}
                            </span>
                          </div>
                          <p className="mt-2 font-mono text-[11px] font-medium text-amber-200/95">
                            {faction.bonusShort}
                          </p>
                          <p className="mt-1 text-[11px] leading-snug text-slate-400">
                            {faction.bonusDetails}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Enemy Kingdom, Difficulty & Launch Bar */}
              <div className="mt-7 flex flex-col gap-5 rounded-2xl border border-white/12 bg-[#0B172B]/80 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
                  {/* Enemy Kingdom */}
                  <div>
                    <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Enemy Kingdom
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {FACTIONS.map((faction) => {
                        const isEnemy = faction.id === enemyFaction;
                        const isPlayer = faction.id === playerFaction;
                        return (
                          <button
                            key={faction.id}
                            type="button"
                            disabled={isPlayer}
                            onClick={() => setEnemyFaction(faction.id)}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-35 ${
                              isEnemy
                                ? 'border-rose-400 bg-rose-500/22 text-white'
                                : 'border-white/12 bg-white/5 text-slate-300 hover:border-white/30'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{backgroundColor: faction.primaryHex}}
                            />
                            <span>{faction.shortName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Difficulty */}
                  <div>
                    <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Difficulty
                    </p>
                    <div className="inline-flex rounded-xl border border-white/12 bg-[#0F1E36] p-1">
                      {DIFFICULTIES.map((diff) => {
                        const active = diff.id === difficulty;
                        return (
                          <button
                            key={diff.id}
                            type="button"
                            onClick={() => setDifficulty(diff.id)}
                            aria-pressed={active}
                            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? 'bg-[#F5A623] text-[#0F1E36]'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {diff.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Summary + Primary Launch Button */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
                  <div className="hidden text-right text-xs text-slate-300 xl:block">
                    <p className="font-semibold text-[#FAF8F3]">{selectedMap.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {selectedPlayer.shortName} vs {selectedEnemy.shortName} ·{' '}
                      {selectedDifficulty.label}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsGameOpen(true)}
                    className="group inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[12px] bg-[#F5A623] px-7 py-3 text-base font-bold whitespace-nowrap text-[#0F1E36] shadow-[0_10px_28px_rgba(245,166,35,0.34)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFB73B] hover:shadow-[0_14px_34px_rgba(245,166,35,0.44)] sm:w-auto"
                  >
                    <Play
                      className="h-4 w-4 fill-[#0F1E36] transition-transform group-hover:scale-110"
                      strokeWidth={2}
                    />
                    <span>Launch Battle</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Architectural Case Study Cards */}
        <section aria-label="Technical case study" className="space-y-6 pb-16 sm:space-y-8 sm:pb-24">
          {/* 01 · Game Concept & Mechanics */}
          <article
            id="case-concept"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:p-8 lg:p-10"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-[var(--color-navy)] tabular-nums">
                  01
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
                  Game Concept &amp; Mechanics
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
                16×16 Grid RTS
              </span>
            </div>

            <p className="mt-5 max-w-[72ch] text-sm leading-[1.72] text-[var(--color-text-secondary)] sm:text-base">
              Inspired by the satisfying castle-building economy and siege defense loop of classic
              desert RTS titles, <strong>Sand &amp; Crown</strong> distills the genre into snappy
              mobile-ready skirmishes with four completely original kingdoms, four procedural map
              layouts, and instant tactile placement feedback.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {MECHANICS_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.label}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/55 p-4.5"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--color-navy)] text-[var(--color-amber)]">
                      <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
                    </span>
                    <h3 className="mt-3 font-[var(--font-display)] text-base font-bold text-[var(--color-navy)]">
                      {pillar.label}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {pillar.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </article>

          {/* 02 · Mobile 3D Optimization Techniques */}
          <article
            id="case-optimization"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:p-8 lg:p-10"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-[var(--color-navy)] tabular-nums">
                  02
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
                  Mobile 3D Optimization Techniques
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--color-text-muted)]">
                <Cpu className="h-3.5 w-3.5" strokeWidth={1.75} />
                Performance Engineering
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {OPTIMIZATION_TECHNIQUES.map((tech, index) => (
                <div
                  key={tech.title}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/45 p-4.5 transition-colors hover:border-[var(--color-navy)]/30"
                >
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[var(--color-navy)] tabular-nums">
                    <span className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
                    <span>OPT-0{index + 1}</span>
                  </div>
                  <h3 className="mt-2 font-[var(--font-display)] text-[15px] font-bold text-[var(--color-navy)]">
                    {tech.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    {tech.detail}
                  </p>
                </div>
              ))}
            </div>
          </article>

          {/* 03 · Controls & Tech Stack */}
          <article
            id="case-controls"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:p-8 lg:p-10"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-[var(--color-navy)] tabular-nums">
                  03
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
                  Controls &amp; Tech Stack
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--color-text-muted)]">
                <Gamepad2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Touch &amp; Desktop
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/45 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--color-navy)]">
                    <Smartphone className="h-3.5 w-3.5 text-[var(--color-amber)]" strokeWidth={2} />
                    Mobile Touch Controls
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--color-text-secondary)]">
                    <li>
                      <strong className="text-[var(--color-navy)]">1-Finger Drag:</strong> Pan smoothly across the desert battlefield.
                    </li>
                    <li>
                      <strong className="text-[var(--color-navy)]">2-Finger Pinch:</strong> Zoom in for castle detail or out for siege overview.
                    </li>
                    <li>
                      <strong className="text-[var(--color-navy)]">Tap Build + Tap Tile:</strong> Construct buildings with bounce-in animation (walls stay active for rapid drawing).
                    </li>
                    <li>
                      <strong className="text-[var(--color-navy)]">Rotate 90° Button:</strong> Quickly cycle camera angles around cliffs and walls.
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/45 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--color-navy)]">
                    <Layers className="h-3.5 w-3.5 text-[var(--color-amber)]" strokeWidth={2} />
                    Desktop Keyboard &amp; Mouse
                  </p>
                  <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                    Click-drag or use <strong className="font-mono text-xs text-[var(--color-navy)]">WASD / Arrows</strong> to pan, scroll wheel to zoom,{' '}
                    <strong className="font-mono text-xs text-[var(--color-navy)]">Q / E</strong> to rotate 90°, and{' '}
                    <strong className="font-mono text-xs text-[var(--color-navy)]">Esc</strong> to cancel placement.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5">
                {STACK_ITEMS.map((item) => (
                  <div
                    key={item.name}
                    className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                  >
                    <p className="font-[var(--font-display)] text-base font-bold text-[var(--color-navy)]">
                      {item.name}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-muted)]">
                      {item.role}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* Editorial Next-Steps Strip */}
          {onSelectSection && (
            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:flex-row sm:items-center sm:p-8">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
                  Continue Exploring
                </p>
                <h3 className="mt-1 font-[var(--font-display)] text-xl font-bold text-[var(--color-navy)]">
                  Want to see how I approach engineering?
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectSection('Skills')}
                  className="group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.14)] transition-all hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)]"
                >
                  <span>View Skills</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.85} />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection('About')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[var(--color-navy)] px-5 py-2.5 text-sm font-medium text-[var(--color-linen)] transition-colors hover:bg-[var(--color-navy-hover)]"
                >
                  <span>About Me</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Fullscreen Game Modal — dynamically imports Babylon.js only on mount */}
      {isGameOpen && (
        <GameModal
          config={skirmishConfig}
          onClose={() => {
            setIsGameOpen(false);
            refreshStats();
          }}
          onStatsUpdated={refreshStats}
        />
      )}
    </div>
  );
}
