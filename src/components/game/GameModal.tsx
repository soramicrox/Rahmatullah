import {forwardRef, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowLeft,
  Award,
  Clock,
  Crown,
  Map as MapIcon,
  Play,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Trophy,
  X,
} from 'lucide-react';
import {
  DIFFICULTIES,
  FACTIONS,
  LOADING_TIPS,
  MAPS,
  formatDuration,
  getDifficultyById,
  getFactionById,
  getFavoriteFaction,
  getMapById,
  loadGameStats,
  loadGraphicsQuality,
  type BuildingType,
  type CommandStance,
  type Difficulty,
  type FactionId,
  type GameHudSnapshot,
  type LocalGameStats,
  type MapId,
  type SkirmishConfig,
  type UnitType,
} from './gameData';
import type {CrusaderEngine} from './CrusaderEngine';
import {GameHUD} from './GameHUD';

type ModalStage = 'loading' | 'lobby' | 'switching' | 'playing' | 'victory' | 'defeat';

interface GameModalProps {
  onClose: () => void;
  onStatsUpdated: () => void;
}

const DEFAULT_CONFIG: SkirmishConfig = {
  mapId: 'dunes',
  playerFaction: 'aurelian',
  enemyFaction: 'ashen',
  difficulty: 'normal',
};

function configsEqual(a: SkirmishConfig, b: SkirmishConfig): boolean {
  return (
    a.mapId === b.mapId &&
    a.playerFaction === b.playerFaction &&
    a.enemyFaction === b.enemyFaction &&
    a.difficulty === b.difficulty
  );
}

function detectMobilePortrait(): boolean {
  if (typeof window === 'undefined') return false;
  const isPortrait = window.innerHeight > window.innerWidth;
  const isTouchLike =
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  return isPortrait && isTouchLike;
}

function exitFullscreenAndOrientation(): void {
  try {
    const orientation = screen.orientation as unknown as {unlock?: () => void};
    orientation?.unlock?.();
  } catch {
    // ignore unsupported orientation API
  }
  try {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    }
  } catch {
    // ignore unsupported fullscreen API
  }
}

export const GameModal = forwardRef<HTMLDivElement, GameModalProps>(function GameModal(
  {onClose, onStatsUpdated},
  forwardedRef,
) {
  const localContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CrusaderEngine | null>(null);
  const activeConfigRef = useRef<SkirmishConfig | null>(null);

  const setContainerRefs = (node: HTMLDivElement | null) => {
    localContainerRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };

  const [stage, setStage] = useState<ModalStage>('loading');
  const [loadPercent, setLoadPercent] = useState(0);
  const [loadLabel, setLoadLabel] = useState('Initializing WebGL Engine...');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);

  // Lobby skirmish selection (moved inside fullscreen overlay)
  const [mapId, setMapId] = useState<MapId>(DEFAULT_CONFIG.mapId);
  const [playerFaction, setPlayerFaction] = useState<FactionId>(DEFAULT_CONFIG.playerFaction);
  const [enemyFaction, setEnemyFaction] = useState<FactionId>(DEFAULT_CONFIG.enemyFaction);
  const [difficulty, setDifficulty] = useState<Difficulty>(DEFAULT_CONFIG.difficulty);

  const [stats, setStats] = useState<LocalGameStats>(() => loadGameStats());
  const [snapshot, setSnapshot] = useState<GameHudSnapshot | null>(null);
  const [showPauseMenu, setShowPauseMenu] = useState(false);

  // Mobile portrait fallback guard
  const [isMobilePortrait, setIsMobilePortrait] = useState<boolean>(() => detectMobilePortrait());
  const [allowPortraitOverride, setAllowPortraitOverride] = useState(false);

  const selectedMap = getMapById(mapId);
  const selectedPlayer = getFactionById(playerFaction);
  const selectedEnemy = getFactionById(enemyFaction);
  const selectedDifficulty = getDifficultyById(difficulty);
  const favoriteFaction = getFavoriteFaction(stats);

  // Lock page scrolling while fullscreen overlay is active
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Track orientation / viewport changes so portrait prompt auto-hides in landscape
  useEffect(() => {
    const handleOrientationCheck = () => {
      setIsMobilePortrait(detectMobilePortrait());
    };
    window.addEventListener('resize', handleOrientationCheck);
    window.addEventListener('orientationchange', handleOrientationCheck);
    return () => {
      window.removeEventListener('resize', handleOrientationCheck);
      window.removeEventListener('orientationchange', handleOrientationCheck);
    };
  }, []);

  // Rotate tips during loading/switching
  useEffect(() => {
    if (stage !== 'loading' && stage !== 'switching') return;
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % LOADING_TIPS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, [stage]);

  // Mount & initialize a Babylon.js engine instance lazily
  const bootEngine = async (
    config: SkirmishConfig,
    targetStageAfterReady: 'lobby' | 'playing',
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    engineRef.current?.dispose();
    engineRef.current = null;
    setSnapshot(null);
    setLoadError(null);
    setLoadPercent(0);
    setLoadLabel('Initializing WebGL Engine...');
    setStage(targetStageAfterReady === 'lobby' ? 'loading' : 'switching');

    try {
      const mod = await import('./CrusaderEngine');
      const quality = loadGraphicsQuality();
      const instance = new mod.CrusaderEngine(canvas, config, quality, (next) => {
        setSnapshot(next);
        if (next.phase === 'victory' || next.phase === 'defeat') {
          setStats(loadGameStats());
          onStatsUpdated();
          setStage(next.phase);
        }
      });

      engineRef.current = instance;
      activeConfigRef.current = config;

      await instance.init(({percent, label}) => {
        setLoadPercent(percent);
        setLoadLabel(label);
      });

      if (targetStageAfterReady === 'playing') {
        instance.enterBattlefield();
        setStage('playing');
      } else {
        setStage('lobby');
      }
    } catch (err) {
      console.error('[Sand & Crown] WebGL Engine initialization failed:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : String(err || 'Unable to initialize WebGL 3D engine.');
      setLoadError(message);
    }
  };

  // Pre-warm Babylon.js dynamically after portal commits and canvas has non-zero layout dimensions
  useEffect(() => {
    let active = true;
    let rafId = 0;

    const startInitialWarmup = () => {
      if (!active) return;
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = window.requestAnimationFrame(startInitialWarmup);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        rafId = window.requestAnimationFrame(startInitialWarmup);
        return;
      }
      void bootEngine(DEFAULT_CONFIG, 'lobby');
    };

    rafId = window.requestAnimationFrame(startInitialWarmup);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      engineRef.current?.dispose();
      engineRef.current = null;
      exitFullscreenAndOrientation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExitToPortfolio = () => {
    engineRef.current?.dispose();
    engineRef.current = null;
    exitFullscreenAndOrientation();
    onStatsUpdated();
    onClose();
  };

  const handleStartBattle = async () => {
    const desiredConfig: SkirmishConfig = {
      mapId,
      playerFaction,
      enemyFaction,
      difficulty,
    };

    // Reuse the already pre-warmed engine immediately when config matches!
    if (
      engineRef.current &&
      activeConfigRef.current &&
      configsEqual(activeConfigRef.current, desiredConfig)
    ) {
      engineRef.current.enterBattlefield();
      setShowPauseMenu(false);
      setStage('playing');
      return;
    }

    await bootEngine(desiredConfig, 'playing');
  };

  const handleRetryBattle = async () => {
    const currentConfig: SkirmishConfig = {
      mapId,
      playerFaction,
      enemyFaction,
      difficulty,
    };
    await bootEngine(currentConfig, 'playing');
  };

  const handleReturnToLobby = async () => {
    setShowPauseMenu(false);
    setStats(loadGameStats());
    await bootEngine(
      {mapId, playerFaction, enemyFaction, difficulty},
      'lobby',
    );
  };

  const showPortraitGuard = isMobilePortrait && !allowPortraitOverride;

  const modalContent = (
    <div
      ref={setContainerRefs}
      role="dialog"
      aria-modal="true"
      aria-label="Sand & Crown 3D RTS"
      className="fixed inset-0 z-[9999] h-dvh w-screen overflow-hidden bg-[#0F1E36] text-[#FAF8F3]"
    >
      {/* Always-mounted visible WebGL Canvas at z-0 behind overlays */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block h-full w-full touch-none outline-none"
      />

      {/* Active Gameplay HUD */}
      {snapshot && stage === 'playing' && (
        <GameHUD
          snapshot={snapshot}
          config={{mapId, playerFaction, enemyFaction, difficulty}}
          onSelectBuild={(t: BuildingType | null) => engineRef.current?.selectBuild(t)}
          onRecruitUnit={(t: UnitType) => engineRef.current?.recruitUnit(t)}
          onSetStance={(s: CommandStance) => engineRef.current?.setStance(s)}
          onRotateCamera={() => engineRef.current?.rotateCamera90(1)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleQuality={() => engineRef.current?.toggleGraphicsQuality()}
          onRequestExit={() => setShowPauseMenu(true)}
        />
      )}

      {/* REAL PRE-RENDER LOADING SCREEN (0% -> 100%) */}
      {(stage === 'loading' || stage === 'switching') && (
        <div className="fixed inset-0 z-10 flex flex-col items-center justify-center bg-[#0F1E36] px-6">
          <div
            aria-hidden="true"
            className="launcher-grid-pattern pointer-events-none absolute inset-0 opacity-60"
          />

          <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
            {/* Inline SVG Castle Crest Emblem */}
            <div className="relative mb-5 flex h-18 w-18 items-center justify-center rounded-2xl border border-[#F5A623]/45 bg-[#15294A] shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
              <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
                <path
                  d="M8 38V16h6v5h5v-7h10v7h5v-5h6v22H8Z"
                  fill="#E3CCA0"
                />
                <rect x="8" y="21" width="32" height="3" fill="#F5A623" />
                <path d="M20 38v-8a4 4 0 0 1 8 0v8h-8Z" fill="#0F1E36" />
                <line x1="24" y1="14" x2="24" y2="5" stroke="#F5A623" strokeWidth="2" />
                <polygon points="24,5 34,8 24,11" fill="#F5A623" />
              </svg>
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 h-3 w-3 rotate-45 border border-[#0F1E36] bg-[#F5A623]"
              />
            </div>

            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5A623]">
              {stage === 'loading' ? 'Pre-Rendering WebGL' : selectedMap.name}
            </p>
            <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#FAF8F3] sm:text-3xl">
              Sand &amp; Crown<span className="text-[#F5A623]">.</span>
            </h2>

            {loadError ? (
              <div className="mt-6 w-full rounded-2xl border border-rose-400/35 bg-rose-950/55 p-5 text-left">
                <p className="text-sm font-semibold text-rose-200">WebGL Error</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-100/80">{loadError}</p>
                <button
                  type="button"
                  onClick={handleExitToPortfolio}
                  className="mt-4 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[#FAF8F3] px-4 py-2 text-sm font-semibold text-[#0F1E36]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                  <span>Keluar ke Portofolio</span>
                </button>
              </div>
            ) : (
              <>
                <div className="mt-7 w-full">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{loadLabel}</span>
                    <span className="font-mono font-bold text-[#F5A623] tabular-nums">
                      {loadPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-[#0A1527]">
                    <div
                      className="h-full rounded-full bg-[#F5A623] shadow-[0_0_14px_rgba(245,166,35,0.65)] transition-all duration-300 ease-out"
                      style={{width: `${loadPercent}%`}}
                    />
                  </div>
                </div>

                <div className="mt-6 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs leading-relaxed text-slate-300">
                  <span className="mr-1.5 font-mono font-bold text-[#F5A623]">TIP</span>
                  {LOADING_TIPS[tipIndex]}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* IN-GAME SKIRMISH LOBBY (Compact Landscape Layout over Live 3D Backdrop) */}
      {stage === 'lobby' && (
        <div
          className="fixed inset-0 z-30 flex flex-col justify-between bg-[#0F1E36]/74 p-2.5 backdrop-blur-[2px] sm:p-4"
          style={{
            paddingTop: 'max(0.625rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Lobby Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#0F1E36]/92 px-3 py-2 shadow-lg sm:px-4">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-[#F5A623]" />
              <div>
                <h2 className="font-[var(--font-display)] text-sm font-bold leading-tight text-[#FAF8F3] sm:text-lg">
                  Sand &amp; Crown: Skirmish Lobby
                </h2>
                <p className="hidden text-[11px] text-slate-400 sm:block">
                  Pilih peta, kerajaan, musuh, dan tingkat kesulitan sebelum bertempur
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Saved Stats Compact Strip */}
              <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B172B] px-2.5 py-1 text-[11px] tabular-nums">
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <Trophy className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
                  <strong>{stats.matchesWon}</strong>
                  <span className="hidden text-slate-400 md:inline">Menang</span>
                </span>
                <span className="text-white/20">|</span>
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <Clock className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
                  <strong>
                    {stats.fastestVictorySeconds !== null
                      ? formatDuration(stats.fastestVictorySeconds)
                      : '—'}
                  </strong>
                </span>
                {favoriteFaction && (
                  <>
                    <span className="hidden text-white/20 sm:inline">|</span>
                    <span className="hidden items-center gap-1 font-semibold text-[#F5A623] sm:inline-flex">
                      <Crown className="h-3 w-3" strokeWidth={2} />
                      {favoriteFaction.shortName}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleExitToPortfolio}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/8 px-2.5 py-1 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[#FAF8F3] hover:text-[#0F1E36]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span className="hidden sm:inline">Keluar ke Portofolio</span>
                <span className="sm:hidden">Keluar</span>
              </button>
            </div>
          </div>

          {/* Center Two-Column Compact Landscape Setup Grid */}
          <div className="my-auto grid max-h-[calc(100vh-132px)] grid-cols-1 gap-2 overflow-y-auto py-1.5 sm:grid-cols-12 sm:gap-3 sm:overflow-visible sm:py-2">
            {/* Left Panel: 4 Maps + Difficulty */}
            <div className="flex flex-col gap-2 rounded-2xl border border-white/14 bg-[#0F1E36]/90 p-2.5 shadow-xl sm:col-span-6 sm:p-3.5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#F5A623] sm:text-[11px]">
                  <MapIcon className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Peta Pertempuran</span>
                </h3>
                <span className="font-mono text-[10px] text-slate-400">4 Maps</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                {MAPS.map((map) => {
                  const active = map.id === mapId;
                  return (
                    <button
                      key={map.id}
                      type="button"
                      onClick={() => setMapId(map.id)}
                      aria-pressed={active}
                      className={`flex cursor-pointer flex-col rounded-xl border px-2.5 py-2 text-left transition-all sm:px-3 sm:py-2.5 ${
                        active
                          ? 'border-[#F5A623] bg-[#F5A623]/16 shadow-[0_0_0_1px_rgba(245,166,35,0.28)]'
                          : 'border-white/12 bg-white/[0.04] hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="truncate font-[var(--font-display)] text-xs font-bold text-[#FAF8F3] sm:text-[13px]">
                          {map.name}
                        </span>
                        <span
                          className="h-2 w-2 shrink-0 rotate-45"
                          style={{backgroundColor: map.accentHex}}
                        />
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-300 sm:text-[11px]">
                        {map.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Difficulty */}
              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-slate-300">
                  Kesulitan
                </span>
                <div className="inline-flex rounded-lg border border-white/12 bg-[#0A1527] p-0.5">
                  {DIFFICULTIES.map((diff) => {
                    const active = diff.id === difficulty;
                    return (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() => setDifficulty(diff.id)}
                        aria-pressed={active}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors sm:px-3 ${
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

            {/* Right Panel: 4 Player Kingdoms + Enemy Selector */}
            <div className="flex flex-col gap-2 rounded-2xl border border-white/14 bg-[#0F1E36]/90 p-2.5 shadow-xl sm:col-span-6 sm:p-3.5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#F5A623] sm:text-[11px]">
                  <Crown className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Kerajaan Anda</span>
                </h3>
                <span className="font-mono text-[10px] text-slate-400">4 Factions</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                {FACTIONS.map((faction) => {
                  const active = faction.id === playerFaction;
                  return (
                    <button
                      key={faction.id}
                      type="button"
                      onClick={() => {
                        setPlayerFaction(faction.id);
                        if (enemyFaction === faction.id) {
                          const fallback = FACTIONS.find((f) => f.id !== faction.id);
                          if (fallback) setEnemyFaction(fallback.id);
                        }
                      }}
                      aria-pressed={active}
                      className={`flex cursor-pointer flex-col rounded-xl border px-2.5 py-2 text-left transition-all sm:px-3 sm:py-2.5 ${
                        active
                          ? 'border-[#F5A623] bg-[#F5A623]/16 shadow-[0_0_0_1px_rgba(245,166,35,0.28)]'
                          : 'border-white/12 bg-white/[0.04] hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded border border-white/30"
                          style={{backgroundColor: faction.primaryHex}}
                        />
                        <span className="truncate font-[var(--font-display)] text-xs font-bold text-[#FAF8F3] sm:text-[13px]">
                          {faction.shortName}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 font-mono text-[9.5px] font-medium text-amber-200 sm:text-[10px]">
                        {faction.bonusShort}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Enemy Kingdom */}
              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 pt-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-slate-300">
                  Lawan
                </span>
                <div className="flex flex-wrap gap-1">
                  {FACTIONS.map((faction) => {
                    const isEnemy = faction.id === enemyFaction;
                    const isPlayer = faction.id === playerFaction;
                    return (
                      <button
                        key={faction.id}
                        type="button"
                        disabled={isPlayer}
                        onClick={() => setEnemyFaction(faction.id)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-30 ${
                          isEnemy
                            ? 'border-rose-400 bg-rose-500/24 text-white'
                            : 'border-white/12 bg-white/5 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{backgroundColor: faction.primaryHex}}
                        />
                        <span>{faction.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Lobby Footer Action Bar */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#0F1E36]/94 px-3 py-2 shadow-lg sm:px-4">
            <p className="min-w-0 truncate text-xs text-slate-300">
              <strong className="text-[#FAF8F3]">{selectedMap.name}</strong> ·{' '}
              <span style={{color: selectedPlayer.bannerHex}} className="font-semibold">
                {selectedPlayer.shortName}
              </span>{' '}
              vs{' '}
              <span style={{color: selectedEnemy.bannerHex}} className="font-semibold">
                {selectedEnemy.shortName}
              </span>{' '}
              · {selectedDifficulty.label}
            </p>

            <button
              type="button"
              onClick={() => void handleStartBattle()}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 rounded-[11px] bg-[#F5A623] px-5 py-2 text-sm font-bold text-[#0F1E36] shadow-[0_8px_22px_rgba(245,166,35,0.38)] transition-all hover:bg-[#FFB73B]"
            >
              <Play className="h-3.5 w-3.5 fill-[#0F1E36]" strokeWidth={2} />
              <span>Start Battle</span>
            </button>
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT OVERLAY */}
      {(stage === 'victory' || stage === 'defeat') && snapshot?.matchSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/82 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#F5A623]/35 bg-[#122442] p-5 text-center shadow-[0_24px_60px_rgba(0,0,0,0.5)] sm:p-7">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                snapshot.matchSummary.victory
                  ? 'bg-[#F5A623]/20 text-[#F5A623]'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {snapshot.matchSummary.victory ? (
                <Trophy className="h-7 w-7" strokeWidth={1.85} />
              ) : (
                <ShieldAlert className="h-7 w-7" strokeWidth={1.85} />
              )}
            </div>

            <h2 className="mt-3 font-[var(--font-display)] text-2xl font-bold text-[#FAF8F3] sm:text-3xl">
              {snapshot.matchSummary.victory ? 'Kemenangan!' : 'Benteng Runtuh'}
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {snapshot.matchSummary.victory
                ? `Benteng lawan di ${selectedMap.name} berhasil ditaklukkan.`
                : 'Pertahanan berhasil ditembus. Atur ulang strategi dan coba lagi.'}
            </p>

            {snapshot.matchSummary.isNewRecord && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#F5A623]/40 bg-[#F5A623]/15 px-3 py-1 text-xs font-bold text-[#F5A623]">
                <Award className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Rekor Waktu Tercepat!</span>
              </div>
            )}

            <dl className="mt-4 grid grid-cols-4 gap-2 rounded-xl border border-white/10 bg-[#0B172B] p-3 text-center">
              <div>
                <dt className="font-mono text-[9px] uppercase text-slate-400">Waktu</dt>
                <dd className="mt-0.5 font-mono text-sm font-bold text-[#FAF8F3] tabular-nums">
                  {formatDuration(snapshot.matchSummary.elapsedSeconds)}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] uppercase text-slate-400">Musuh</dt>
                <dd className="mt-0.5 font-mono text-sm font-bold text-[#F5A623] tabular-nums">
                  {snapshot.matchSummary.enemiesDefeated}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] uppercase text-slate-400">Bangun</dt>
                <dd className="mt-0.5 font-mono text-sm font-bold text-[#FAF8F3] tabular-nums">
                  {snapshot.matchSummary.buildingsConstructed}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] uppercase text-slate-400">Pasukan</dt>
                <dd className="mt-0.5 font-mono text-sm font-bold text-[#FAF8F3] tabular-nums">
                  {snapshot.matchSummary.unitsTrained}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleRetryBattle()}
                className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[11px] bg-[#F5A623] px-4 py-2 text-xs font-bold text-[#0F1E36] hover:bg-[#FFB73B]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Main Lagi</span>
              </button>
              <button
                type="button"
                onClick={() => void handleReturnToLobby()}
                className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-[11px] border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-white/20"
              >
                Lobby
              </button>
              <button
                type="button"
                onClick={handleExitToPortfolio}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-white/15 bg-[#0B172B] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/12 sm:w-auto"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Keluar ke Portofolio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE / EXIT CONFIRMATION MENU */}
      {showPauseMenu && stage === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/78 p-5 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#122442] p-6 text-center shadow-2xl">
            <h3 className="font-[var(--font-display)] text-xl font-bold text-[#FAF8F3]">
              Menu Pertempuran
            </h3>
            <p className="mt-1.5 text-sm text-slate-300">
              Pilih untuk melanjutkan, kembali ke Lobby, atau keluar ke halaman portofolio.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowPauseMenu(false)}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[11px] bg-[#F5A623] px-4 text-sm font-bold text-[#0F1E36] hover:bg-[#FFB73B]"
              >
                Lanjutkan Pertempuran
              </button>
              <button
                type="button"
                onClick={() => void handleReturnToLobby()}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[11px] border border-white/20 bg-white/10 px-4 text-sm font-semibold text-[#FAF8F3] hover:bg-white/18"
              >
                Kembali ke Skirmish Lobby
              </button>
              <button
                type="button"
                onClick={handleExitToPortfolio}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-rose-400/35 bg-rose-500/15 px-4 text-sm font-semibold text-rose-200 hover:bg-rose-500/25"
              >
                <X className="h-4 w-4" strokeWidth={2} />
                <span>Keluar ke Portofolio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE PORTRAIT FALLBACK GUARD (auto-hides on landscape rotation) */}
      {showPortraitGuard && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0F1E36] px-6 text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#F5A623]/40 bg-[#15294A] shadow-xl">
            <RotateCw className="h-9 w-9 animate-spin text-[#F5A623]" style={{animationDuration: '3.2s'}} strokeWidth={1.8} />
          </div>
          <h2 className="font-[var(--font-display)] text-xl font-bold text-[#FAF8F3]">
            Putar Ponsel ke Posisi Landscape ↻
          </h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-300">
            Pengalaman RTS 3D Sand &amp; Crown dirancang optimal untuk layar horizontal agar medan perang dan kontrol lebih lega.
          </p>
          <button
            type="button"
            onClick={() => setAllowPortraitOverride(true)}
            className="mt-6 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-white/20 bg-white/8 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/15"
          >
            Lanjut Portrait
          </button>
        </div>
      )}
    </div>
  );

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(modalContent, document.body);
});
