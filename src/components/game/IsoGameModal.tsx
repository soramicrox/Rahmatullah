import {forwardRef, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  Map as MapIcon,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Shield,
  SkipForward,
  Swords,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  AI_LORDS,
  FACTIONS,
  LOADING_TIPS,
  MAPS,
  TRAIL_MISSIONS,
  consumeSkipMissionToken,
  createDefaultSlots,
  formatDuration,
  getAiLordById,
  getFactionById,
  getMapById,
  loadGameStats,
  loadTrailProgress,
  type AiLordId,
  type BuildingType,
  type CommandStance,
  type ExtremePowerId,
  type ExtremeTrailProgress,
  type FactionId,
  type IsoHudSnapshot,
  type LocalGameStats,
  type MapId,
  type PeaceTimeOption,
  type PlayerSlotConfig,
  type RationLevelId,
  type SkirmishConfig,
  type StartCondition,
  type TaxRateId,
  type TradeResource,
  type UnitType,
  type WeaponType,
} from './isoData';
import type {IsoCrusaderEngine} from './IsoCrusaderEngine';
import {EmpireCrestLogo} from './EmpireCrestLogo';
import {IsoGameHUD} from './IsoGameHUD';
import {LordPortraitSvg} from './LordPortraitSvg';
import {MapMinimapPreview} from './MapMinimapPreview';

type ModalStage =
  | 'loading'
  | 'menu'
  | 'lobby'
  | 'trail'
  | 'freebuild'
  | 'switching'
  | 'playing'
  | 'victory'
  | 'defeat';

interface IsoGameModalProps {
  onClose: () => void;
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

export const IsoGameModal = forwardRef<HTMLDivElement, IsoGameModalProps>(function IsoGameModal(
  {onClose},
  forwardedRef,
) {
  const localContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IsoCrusaderEngine | null>(null);
  const activeConfigRef = useRef<SkirmishConfig | null>(null);

  const setContainerRefs = (node: HTMLDivElement | null) => {
    localContainerRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };

  const [stage, setStage] = useState<ModalStage>('loading');
  const [loadPercent, setLoadPercent] = useState(0);
  const [loadLabel, setLoadLabel] = useState('Preparing Procedural Isometric Canvas...');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);

  // Skirmish & Builder state
  const [mapId, setMapId] = useState<MapId>('valley_of_kings');
  const [playerFaction, setPlayerFaction] = useState<FactionId>('aurelian');
  const [startCondition, setStartCondition] = useState<StartCondition>('crusader');
  const [peaceTimeSec, setPeaceTimeSec] = useState<PeaceTimeOption>(120);
  const [slots, setSlots] = useState<PlayerSlotConfig[]>(() => createDefaultSlots('aurelian'));

  const [stats, setStats] = useState<LocalGameStats>(() => loadGameStats());
  const [trailProgress, setTrailProgress] = useState<ExtremeTrailProgress>(() =>
    loadTrailProgress(),
  );
  const [snapshot, setSnapshot] = useState<IsoHudSnapshot | null>(null);
  const [showPauseMenu, setShowPauseMenu] = useState(false);

  const [isMobilePortrait, setIsMobilePortrait] = useState<boolean>(() => detectMobilePortrait());
  const [allowPortraitOverride, setAllowPortraitOverride] = useState(false);

  const selectedMap = getMapById(mapId);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const onCheck = () => setIsMobilePortrait(detectMobilePortrait());
    window.addEventListener('resize', onCheck);
    window.addEventListener('orientationchange', onCheck);
    return () => {
      window.removeEventListener('resize', onCheck);
      window.removeEventListener('orientationchange', onCheck);
    };
  }, []);

  useEffect(() => {
    if (stage !== 'loading' && stage !== 'switching') return;
    const id = window.setInterval(() => {
      setTipIndex((p) => (p + 1) % LOADING_TIPS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, [stage]);

  const makeInitialBackdropConfig = (): SkirmishConfig => ({
    playMode: 'skirmish',
    mapId: 'valley_of_kings',
    playerFaction: 'aurelian',
    startCondition: 'crusader',
    peaceTimeSec: 120,
    slots: createDefaultSlots('aurelian'),
  });

  const bootEngine = async (
    config: SkirmishConfig,
    targetStageAfterReady: 'menu' | 'playing',
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    engineRef.current?.dispose();
    engineRef.current = null;
    setSnapshot(null);
    setLoadError(null);
    setLoadPercent(0);
    setLoadLabel('Preparing Procedural Isometric Canvas...');
    setStage(targetStageAfterReady === 'menu' ? 'loading' : 'switching');

    try {
      const mod = await import('./IsoCrusaderEngine');
      const instance = new mod.IsoCrusaderEngine(canvas, config, (next) => {
        setSnapshot(next);
        if (next.phase === 'victory' || next.phase === 'defeat') {
          setStats(loadGameStats());
          setTrailProgress(loadTrailProgress());
          setStage(next.phase);
        }
      });

      engineRef.current = instance;
      activeConfigRef.current = config;

      await instance.init((percent, label) => {
        setLoadPercent(percent);
        setLoadLabel(label);
      });

      if (targetStageAfterReady === 'playing') {
        instance.enterBattlefield();
        setStage('playing');
      } else {
        setStage('menu');
      }
    } catch (err) {
      console.error('[Empire of Crowns] Isometric Canvas init failed:', err);
      const detail = err instanceof Error ? err.stack || err.message : String(err);
      setLoadError(detail);
    }
  };

  useEffect(() => {
    let active = true;
    let rafId = 0;

    const start = () => {
      if (!active) return;
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = window.requestAnimationFrame(start);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        rafId = window.requestAnimationFrame(start);
        return;
      }
      void bootEngine(makeInitialBackdropConfig(), 'menu');
    };

    rafId = window.requestAnimationFrame(start);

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
    onClose();
  };

  const updateSlot = (idx: number, patch: Partial<PlayerSlotConfig>) => {
    setSlots((prev) =>
      prev.map((s) => (s.slotIndex === idx ? {...s, ...patch} : s)),
    );
  };

  const handleStartSkirmish = async () => {
    const syncedSlots = slots.map((s) =>
      s.isHuman ? {...s, factionId: playerFaction, enabled: true} : s,
    );
    const hasEnemy = syncedSlots.some(
      (s) => !s.isHuman && s.enabled && s.team !== syncedSlots[0].team,
    );
    if (!hasEnemy) {
      // Auto-enable slot 1 enemy so skirmish is valid
      syncedSlots[1] = {
        ...syncedSlots[1],
        enabled: true,
        team: syncedSlots[0].team === 1 ? 2 : 1,
        lordId: syncedSlots[1].lordId ?? 'emir_tariq',
      };
    }
    const desired: SkirmishConfig = {
      playMode: 'skirmish',
      mapId,
      playerFaction,
      startCondition,
      peaceTimeSec,
      slots: syncedSlots,
    };
    setShowPauseMenu(false);
    await bootEngine(desired, 'playing');
  };

  const handleStartTrailMission = async (missionId: number) => {
    const m = TRAIL_MISSIONS.find((t) => t.id === missionId);
    if (!m) return;
    const missionSlots: PlayerSlotConfig[] = [
      {slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction},
      {slotIndex: 1, enabled: false, isHuman: false, team: 2, lordId: 'the_jackal'},
      {slotIndex: 2, enabled: false, isHuman: false, team: 2, lordId: 'emir_tariq'},
      {slotIndex: 3, enabled: false, isHuman: false, team: 2, lordId: 'lord_vane'},
    ];
    for (const ally of m.allies ?? []) {
      missionSlots[ally.slotIndex] = {
        slotIndex: ally.slotIndex,
        enabled: true,
        isHuman: false,
        team: 1,
        lordId: ally.lordId,
      };
    }
    for (const en of m.enemies) {
      missionSlots[en.slotIndex] = {
        slotIndex: en.slotIndex,
        enabled: true,
        isHuman: false,
        team: en.team,
        lordId: en.lordId,
      };
    }
    const desired: SkirmishConfig = {
      playMode: 'trail',
      mapId: m.mapId,
      playerFaction,
      startCondition: m.startCondition,
      peaceTimeSec: m.peaceTimeSec,
      slots: missionSlots,
      trailMissionId: m.id,
    };
    setShowPauseMenu(false);
    await bootEngine(desired, 'playing');
  };

  const handleStartFreeBuild = async () => {
    const desired: SkirmishConfig = {
      playMode: 'freebuild',
      mapId,
      playerFaction,
      startCondition: 'deathmatch',
      peaceTimeSec: 0,
      slots: [{slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction}],
    };
    setShowPauseMenu(false);
    await bootEngine(desired, 'playing');
  };

  const handleSkipMission = (missionId: number) => {
    setTrailProgress(consumeSkipMissionToken(missionId));
  };

  const handleRetryCurrent = async () => {
    if (activeConfigRef.current) {
      setShowPauseMenu(false);
      await bootEngine(activeConfigRef.current, 'playing');
    }
  };

  const showPortraitGuard = isMobilePortrait && !allowPortraitOverride;

  const modalContent = (
    <div
      ref={setContainerRefs}
      role="dialog"
      aria-modal="true"
      aria-label="Empire of Crowns Desert Siege RTS"
      className="fixed inset-0 z-[9999] h-dvh w-screen overflow-hidden bg-[#0F1E36] text-[#FAF8F3]"
    >
      {/* Always-mounted full-size HTML5 2D Isometric Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block h-full w-full touch-none outline-none"
      />

      {/* ACTIVE STRONGHOLD HUD */}
      {snapshot && stage === 'playing' && (
        <IsoGameHUD
          snapshot={snapshot}
          onBindMinimap={(c) => engineRef.current?.setMinimapCanvas(c)}
          onJumpMinimap={(nx, ny) => engineRef.current?.jumpCameraFromMinimap(nx, ny)}
          onSelectBuild={(t: BuildingType | null) => engineRef.current?.selectBuild(t)}
          onSelectPower={(id: ExtremePowerId | null) => engineRef.current?.selectPower(id)}
          onRecruitUnit={(t: UnitType, qty: 1 | 5) => engineRef.current?.recruitUnit(t, qty)}
          onSetStance={(s: CommandStance) => engineRef.current?.setStance(s)}
          onSelectAllArmy={() => engineRef.current?.selectAllArmy()}
          onSetTaxRate={(id: TaxRateId) => engineRef.current?.setTaxRate(id)}
          onSetRationLevel={(id: RationLevelId) => engineRef.current?.setRationLevel(id)}
          onTradeResource={(res: TradeResource, act: 'buy' | 'sell') =>
            engineRef.current?.tradeResource(res, act)
          }
          onTradeWeapon={(weapon: WeaponType, act: 'buy' | 'sell') =>
            engineRef.current?.tradeWeapon(weapon, act)
          }
          onZoom={(d) => engineRef.current?.adjustZoom(d)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onRequestExit={() => setShowPauseMenu(true)}
        />
      )}

      {/* REAL PRE-RENDER SPRITE ATLAS LOADING SCREEN */}
      {(stage === 'loading' || stage === 'switching') && (
        <div className="fixed inset-0 z-10 flex flex-col items-center justify-center bg-[#0F1E36] px-6">
          <div
            aria-hidden="true"
            className="launcher-grid-pattern pointer-events-none absolute inset-0 opacity-55"
          />
          <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
            <EmpireCrestLogo className="mb-3 h-24 w-24 drop-shadow-[0_12px_28px_rgba(245,166,35,0.28)]" />
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5A623]">
              {stage === 'loading' ? 'Desert Siege Engine Boot' : selectedMap.name}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-extrabold tracking-wide text-[#F7EED4] sm:text-3xl">
              EMPIRE OF <span className="text-[#F5A623]">CROWNS</span>
            </h2>

            {loadError ? (
              <div className="mt-6 w-full rounded-2xl border border-rose-400/35 bg-rose-950/55 p-5 text-left">
                <p className="text-sm font-semibold text-rose-200">Canvas Error</p>
                <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/35 p-2 font-mono text-[10px] leading-relaxed text-rose-100/85">
                  {loadError}
                </pre>
                <button
                  type="button"
                  onClick={handleExitToPortfolio}
                  className="mt-4 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FAF8F3] px-4 py-2 text-sm font-semibold text-[#0F1E36]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                  <span>Keluar ke Portofolio</span>
                </button>
              </div>
            ) : (
              <>
                <div className="mt-7 w-full">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#EEDBB3]">{loadLabel}</span>
                    <span className="font-mono font-bold text-[#F5A623] tabular-nums">
                      {loadPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#C99A4E]/45 bg-[#1B150E]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D97706] to-[#F5A623] transition-all duration-300"
                      style={{width: `${loadPercent}%`}}
                    />
                  </div>
                </div>
                <div className="mt-5 w-full rounded-xl border border-[#C99A4E]/30 bg-[#1B150E]/75 px-4 py-2.5 text-xs leading-relaxed text-[#EEDBB3]">
                  <span className="mr-1.5 font-mono font-bold text-[#F5A623]">TIP</span>
                  {LOADING_TIPS[tipIndex]}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 1. TRUE GAME MAIN MENU (Desert Stone, Parchment & Navy/Gold Crest) */}
      {stage === 'menu' && (
        <div
          className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0F1E36]/62 p-4 backdrop-blur-[2px]"
          style={{
            paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Top-right Exit Button */}
          <button
            type="button"
            onClick={handleExitToPortfolio}
            className="fixed top-3 right-3 z-40 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C99A4E]/75 bg-[#2A2016]/92 px-3 py-2 text-xs font-bold text-[#F7EED4] shadow-lg transition-colors hover:bg-[#F5A623] hover:text-[#1F170E] sm:top-4 sm:right-5"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span>Keluar ke Portofolio</span>
          </button>

          <div className="relative flex w-full max-w-2xl flex-col items-center rounded-3xl border-2 border-[#C99A4E]/80 bg-gradient-to-b from-[#2B2219]/94 via-[#1F1A14]/96 to-[#0F1E36]/96 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:p-8">
            {/* Title Crest */}
            <div className="flex flex-col items-center text-center">
              <EmpireCrestLogo className="mb-2 h-24 w-24 drop-shadow-[0_10px_24px_rgba(245,166,35,0.3)] sm:h-28 sm:w-28" />
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#E6C98C]">
                Desert Siege RTS
              </p>
              <h1 className="mt-1 font-serif text-3xl font-extrabold tracking-wide text-[#F9F0D6] drop-shadow sm:text-5xl">
                EMPIRE OF CROWNS
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <span className="h-[1px] w-10 bg-[#C99A4E]" />
                <span className="font-mono text-xs font-black tracking-[0.3em] text-[#F5A623]">
                  EXTREME EDITION
                </span>
                <span className="h-[1px] w-10 bg-[#C99A4E]" />
              </div>
            </div>

            {/* 3 Game Mode Cards */}
            <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
              <button
                type="button"
                onClick={() => setStage('lobby')}
                className="group flex cursor-pointer flex-col items-center rounded-2xl border-2 border-[#F5A623]/80 bg-gradient-to-b from-[#3E3022] to-[#261D14] p-4 text-center shadow-lg transition-all hover:-translate-y-0.5 hover:border-[#FDE047] hover:shadow-[0_12px_28px_rgba(245,166,35,0.28)]"
              >
                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5A623]/20 text-[#F5A623] transition-transform group-hover:scale-110">
                  <Swords className="h-6 w-6" strokeWidth={2} />
                </div>
                <span className="font-serif text-base font-extrabold text-[#F9F0D6]">
                  Skirmish
                </span>
                <span className="mt-1 text-[11px] leading-snug text-[#D6C3A0]">
                  Custom 64×64 / 80×80 battles · Up to 4 Lords &amp; Teams
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStage('trail')}
                className="group flex cursor-pointer flex-col items-center rounded-2xl border-2 border-[#C99A4E]/60 bg-gradient-to-b from-[#38231E] to-[#211512] p-4 text-center shadow-lg transition-all hover:-translate-y-0.5 hover:border-[#F97316]"
              >
                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400 transition-transform group-hover:scale-110">
                  <Flame className="h-6 w-6" strokeWidth={2} />
                </div>
                <span className="font-serif text-base font-extrabold text-[#F9F0D6]">
                  Extreme Trail
                </span>
                <span className="mt-1 text-[11px] leading-snug text-[#D6C3A0]">
                  5 preset siege challenges · {trailProgress.completedMissions.length}/5 cleared
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStage('freebuild')}
                className="group flex cursor-pointer flex-col items-center rounded-2xl border-2 border-[#C99A4E]/60 bg-gradient-to-b from-[#1F3128] to-[#131F19] p-4 text-center shadow-lg transition-all hover:-translate-y-0.5 hover:border-emerald-400"
              >
                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 transition-transform group-hover:scale-110">
                  <Shield className="h-6 w-6" strokeWidth={2} />
                </div>
                <span className="font-serif text-base font-extrabold text-[#F9F0D6]">
                  Free Build
                </span>
                <span className="mt-1 text-[11px] leading-snug text-[#D6C3A0]">
                  Peaceful castle builder sandbox without enemies
                </span>
              </button>
            </div>

            {/* Footer Record Strip */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t border-[#C99A4E]/25 pt-3.5 text-[11px] text-[#E6D3AA] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
                <strong>{stats.matchesWon}</strong> Wins
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
                Best:{' '}
                <strong>
                  {stats.fastestVictorySeconds !== null
                    ? formatDuration(stats.fastestVictorySeconds)
                    : '—'}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
                Skip Tokens: <strong>{trailProgress.skipTokens}</strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 2. CLASSIC STRONGHOLD SKIRMISH LOBBY (Compact Landscape 2-Panel + Bottom Setup Bar) */}
      {stage === 'lobby' && (
        <div
          className="fixed inset-0 z-30 flex flex-col justify-between bg-[#0F1E36]/75 p-2 backdrop-blur-[2px] sm:p-3.5"
          style={{
            paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C99A4E]/65 bg-[#2A2016]/95 px-3 py-1.5 shadow-lg">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStage('menu')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-[#F7EED4] hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Menu</span>
              </button>
              <h2 className="font-serif text-sm font-extrabold text-[#F9F0D6] sm:text-base">
                Skirmish Lobby · <span className="text-[#F5A623]">{selectedMap.name}</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={handleExitToPortfolio}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-[#F7EED4] hover:bg-[#F5A623] hover:text-[#1E160E]"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar ke Portofolio</span>
            </button>
          </div>

          {/* Center 2-Panel Layout */}
          <div className="my-1.5 grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-12 sm:overflow-hidden">
            {/* LEFT PANEL: Map Selection + Live 2D Minimap Preview */}
            <div className="flex flex-col gap-2 overflow-y-auto rounded-2xl border border-[#C99A4E]/50 bg-[#1B1610]/94 p-2.5 sm:col-span-5 sm:p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5A623]">
                  <MapIcon className="h-3.5 w-3.5" />
                  Select Map
                </span>
                <span className="font-mono text-[10px] text-[#D6C3A0]">
                  {selectedMap.size}×{selectedMap.size} Grid
                </span>
              </div>

              <MapMinimapPreview mapId={mapId} slots={slots} className="h-32 w-full sm:h-36" />

              <div className="grid grid-cols-1 gap-1 overflow-y-auto pr-0.5">
                {MAPS.map((m) => {
                  const active = m.id === mapId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMapId(m.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition-all ${
                        active
                          ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#FDE68A]'
                          : 'border-white/10 bg-white/[0.04] text-[#EEDBB3] hover:border-white/25'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold leading-tight">{m.name}</p>
                        <p className="text-[10px] text-[#C4B18E]">{m.tagline}</p>
                      </div>
                      <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[9.5px] font-bold">
                        {m.size}×{m.size}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT PANEL: 4 Slots (You + up to 3 AI Lords with SVG Portraits & Teams 1-4) */}
            <div className="flex flex-col gap-2 overflow-y-auto rounded-2xl border border-[#C99A4E]/50 bg-[#1B1610]/94 p-2.5 sm:col-span-7 sm:p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5A623]">
                  <Users className="h-3.5 w-3.5" />
                  Players, Teams &amp; AI Lords (Up to 4)
                </span>
                <span className="font-mono text-[10px] text-[#D6C3A0]">
                  1v1 · 1v2 · 2v2 · FFA
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {slots.map((slot) => {
                  const fac = getFactionById(playerFaction);
                  const lord = getAiLordById(slot.lordId ?? 'emir_tariq');

                  if (!slot.enabled) {
                    return (
                      <button
                        key={slot.slotIndex}
                        type="button"
                        onClick={() => updateSlot(slot.slotIndex, {enabled: true})}
                        className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#C99A4E]/40 bg-white/[0.03] py-2.5 text-xs font-semibold text-[#C9B38C] hover:border-[#F5A623] hover:text-[#F5A623]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add AI Lord (Slot {slot.slotIndex + 1})</span>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={slot.slotIndex}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C99A4E]/40 bg-gradient-to-r from-[#2D2318] to-[#211A12] p-2 sm:flex-nowrap"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <LordPortraitSvg
                          lordId={slot.isHuman ? 'player' : lord.id}
                          accentHex={slot.isHuman ? fac.bannerHex : lord.bannerHex}
                          className="h-10 w-10 shrink-0"
                        />
                        <div className="min-w-0">
                          {slot.isHuman ? (
                            <>
                              <p className="text-xs font-extrabold text-[#FDE68A]">
                                You · Commander
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {FACTIONS.map((f) => (
                                  <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setPlayerFaction(f.id)}
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                                      playerFaction === f.id
                                        ? 'bg-[#F5A623] text-[#1D150E]'
                                        : 'bg-black/35 text-[#D6C3A0] hover:bg-black/55'
                                    }`}
                                  >
                                    <span
                                      className="h-2 w-2 rounded-full"
                                      style={{backgroundColor: f.bannerHex}}
                                    />
                                    {f.shortName}
                                  </button>
                                ))}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={lord.id}
                                  onChange={(e) =>
                                    updateSlot(slot.slotIndex, {
                                      lordId: e.target.value as AiLordId,
                                    })
                                  }
                                  className="cursor-pointer rounded border border-[#C99A4E]/50 bg-[#14100B] px-1.5 py-0.5 text-xs font-bold text-[#F9F0D6]"
                                >
                                  {AI_LORDS.map((l) => (
                                    <option key={l.id} value={l.id}>
                                      {l.name} ({l.archetype})
                                    </option>
                                  ))}
                                </select>
                                <span className="font-mono text-[9.5px] text-amber-400">
                                  {'★'.repeat(lord.difficultyStars)}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[10px] text-[#C4B18E]">
                                {lord.description}
                              </p>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <select
                          aria-label="Team"
                          value={slot.team}
                          onChange={(e) =>
                            updateSlot(slot.slotIndex, {
                              team: Number(e.target.value) as 1 | 2 | 3 | 4,
                            })
                          }
                          className="cursor-pointer rounded-lg border border-[#C99A4E]/50 bg-[#0F1E36] px-2 py-1 font-mono text-[10.5px] font-bold text-[#FDE68A]"
                        >
                          <option value={1}>Team 1</option>
                          <option value={2}>Team 2</option>
                          <option value={3}>Team 3</option>
                          <option value={4}>Team 4</option>
                        </select>
                        {!slot.isHuman && (
                          <button
                            type="button"
                            onClick={() => updateSlot(slot.slotIndex, {enabled: false})}
                            aria-label="Remove AI Lord"
                            className="cursor-pointer rounded-lg border border-rose-400/35 bg-rose-950/40 p-1.5 text-rose-300 hover:bg-rose-900/60"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BOTTOM SETUP BAR */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#C99A4E]/75 bg-[#2A2016]/96 px-3 py-2 shadow-xl">
            <div className="flex flex-wrap items-center gap-3">
              {/* Game Condition */}
              <div className="flex items-center gap-1">
                <span className="mr-1 font-mono text-[10px] font-bold uppercase text-[#C9B38C]">
                  Mode:
                </span>
                {(['standard', 'crusader', 'deathmatch'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setStartCondition(sc)}
                    className={`cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold capitalize transition-all ${
                      startCondition === sc
                        ? 'bg-[#F5A623] text-[#1D150E]'
                        : 'bg-white/10 text-[#EEDBB3] hover:bg-white/20'
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>

              {/* Peace Time */}
              <div className="flex items-center gap-1">
                <span className="mr-1 font-mono text-[10px] font-bold uppercase text-[#C9B38C]">
                  Peace:
                </span>
                {([0, 120, 300] as const).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setPeaceTimeSec(pt)}
                    className={`cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition-all ${
                      peaceTimeSec === pt
                        ? 'bg-sky-500 text-white'
                        : 'bg-white/10 text-[#EEDBB3] hover:bg-white/20'
                    }`}
                  >
                    {pt === 0 ? 'Off' : `${pt / 60}m`}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleStartSkirmish()}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#F5A623] px-6 py-2 text-sm font-black text-[#1A130B] shadow-[0_6px_22px_rgba(245,166,35,0.42)] transition-all hover:scale-[1.02] hover:bg-[#FDE047]"
            >
              <Swords className="h-4 w-4" strokeWidth={2.3} />
              <span>Start Battle</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. EXTREME TRAIL (5 Progressive Missions + Skip Mission Token) */}
      {stage === 'trail' && (
        <div
          className="fixed inset-0 z-30 flex flex-col justify-between bg-[#0F1E36]/78 p-3 backdrop-blur-[2px] sm:p-5"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C99A4E]/65 bg-[#2A2016]/95 px-3.5 py-2 shadow-lg">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStage('menu')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-[#F7EED4] hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Menu</span>
              </button>
              <h2 className="font-serif text-base font-extrabold text-[#F5A623] sm:text-lg">
                Extreme Trail · 5 Challenges
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-[#F5A623]/45 bg-[#1B150E] px-2.5 py-1 font-mono text-xs font-bold text-[#FDE68A]">
                Skip Tokens: {trailProgress.skipTokens}
              </span>
              <button
                type="button"
                onClick={handleExitToPortfolio}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1 text-xs font-semibold text-[#F7EED4] hover:bg-[#F5A623] hover:text-[#1E160E]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="my-auto grid max-h-[calc(100vh-120px)] grid-cols-1 gap-2.5 overflow-y-auto py-3 sm:grid-cols-2 lg:grid-cols-5">
            {TRAIL_MISSIONS.map((m) => {
              const unlocked = m.id <= trailProgress.unlockedMission;
              const cleared = trailProgress.completedMissions.includes(m.id);
              const mapDef = getMapById(m.mapId);
              return (
                <div
                  key={m.id}
                  className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 shadow-xl ${
                    cleared
                      ? 'border-emerald-400/70 bg-[#182921]/94'
                      : unlocked
                        ? 'border-[#C99A4E]/75 bg-[#261E16]/95'
                        : 'border-white/10 bg-[#12161E]/85 opacity-65'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase text-[#F5A623]">
                        {mapDef.size}×{mapDef.size}
                      </span>
                      {cleared ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : !unlocked ? (
                        <Lock className="h-4 w-4 text-slate-400" />
                      ) : null}
                    </div>
                    <h3 className="mt-1 font-serif text-sm font-extrabold text-[#F9F0D6]">
                      {m.name}
                    </h3>
                    <p className="mt-1 text-[11px] leading-snug text-[#D6C3A0]">{m.subtitle}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {m.enemies.map((en) => (
                        <LordPortraitSvg
                          key={en.slotIndex}
                          lordId={en.lordId}
                          className="h-9 w-9"
                        />
                      ))}
                    </div>
                    <p className="mt-2.5 text-[10px] leading-relaxed text-[#BCA985]">
                      {m.rewardTip}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => void handleStartTrailMission(m.id)}
                      className={`inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-bold ${
                        unlocked
                          ? 'bg-[#F5A623] text-[#1A130B] hover:bg-[#FDE047]'
                          : 'cursor-not-allowed bg-white/10 text-slate-400'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>{cleared ? 'Replay' : 'Play Mission'}</span>
                    </button>
                    {unlocked && !cleared && trailProgress.skipTokens > 0 && m.id < TRAIL_MISSIONS.length && (
                      <button
                        type="button"
                        onClick={() => handleSkipMission(m.id)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-amber-400/45 bg-amber-950/40 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-900/50"
                      >
                        <SkipForward className="h-3 w-3" />
                        <span>Use Skip Token</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center font-mono text-[10px] text-[#E6D3AA]/80">
            Progress &amp; Skip Tokens are saved automatically in localStorage.
          </div>
        </div>
      )}

      {/* 4. FREE BUILD PICKER */}
      {stage === 'freebuild' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/75 p-4 backdrop-blur-[2px]">
          <div className="flex w-full max-w-lg flex-col gap-4 rounded-2xl border-2 border-[#C99A4E]/75 bg-[#231C14]/96 p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#C99A4E]/35 pb-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStage('menu')}
                  className="cursor-pointer rounded-lg bg-white/10 px-2 py-1 text-xs font-bold text-[#F7EED4] hover:bg-white/20"
                >
                  ← Back
                </button>
                <h2 className="font-serif text-lg font-extrabold text-[#F5A623]">
                  Free Build Sandbox
                </h2>
              </div>
              <button
                type="button"
                onClick={handleExitToPortfolio}
                className="cursor-pointer rounded-lg p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <MapMinimapPreview
              mapId={mapId}
              slots={[{slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction}]}
              className="h-36 w-full"
            />

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMapId(m.id)}
                  className={`cursor-pointer rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold ${
                    mapId === m.id
                      ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#FDE68A]'
                      : 'border-white/12 bg-white/5 text-[#EEDBB3]'
                  }`}
                >
                  <div>{m.name}</div>
                  <div className="font-mono text-[9px] text-[#C4B18E]">
                    {m.size}×{m.size}
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleStartFreeBuild()}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-black text-[#0F1E36] hover:bg-emerald-400"
            >
              <Shield className="h-4 w-4" />
              <span>Start Building on {selectedMap.name}</span>
            </button>
          </div>
        </div>
      )}

      {/* PAUSE MENU */}
      {showPauseMenu && stage === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/75 p-4 backdrop-blur-[2px]">
          <div className="flex w-full max-w-xs flex-col gap-2.5 rounded-2xl border-2 border-[#C99A4E]/75 bg-[#261E16] p-5 text-center shadow-2xl">
            <h3 className="font-serif text-xl font-extrabold text-[#F9F0D6]">Battle Paused</h3>
            <button
              type="button"
              onClick={() => setShowPauseMenu(false)}
              className="min-h-[42px] cursor-pointer rounded-xl bg-[#F5A623] font-bold text-[#1A130B] hover:bg-[#FDE047]"
            >
              Resume Battle
            </button>
            <button
              type="button"
              onClick={() => void handleRetryCurrent()}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 text-sm font-semibold text-[#F9F0D6] hover:bg-white/20"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPauseMenu(false);
                setStage('menu');
              }}
              className="min-h-[40px] cursor-pointer rounded-xl border border-[#C99A4E]/45 bg-white/5 text-sm font-semibold text-[#EEDBB3] hover:bg-white/15"
            >
              Main Menu
            </button>
            <button
              type="button"
              onClick={handleExitToPortfolio}
              className="min-h-[40px] cursor-pointer rounded-xl border border-rose-400/35 bg-rose-950/40 text-sm font-semibold text-rose-200 hover:bg-rose-900/60"
            >
              Keluar ke Portofolio
            </button>
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT OVERLAY */}
      {(stage === 'victory' || stage === 'defeat') && snapshot?.matchSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/82 p-4 backdrop-blur-[2px]">
          <div className="flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-[#F5A623] bg-gradient-to-b from-[#2E2419] to-[#131E33] p-6 text-center shadow-2xl">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/20 text-[#F5A623]">
              {stage === 'victory' ? (
                <Trophy className="h-8 w-8" />
              ) : (
                <X className="h-8 w-8 text-rose-400" />
              )}
            </div>
            <h2 className="font-serif text-3xl font-extrabold text-[#F9F0D6]">
              {stage === 'victory' ? 'VICTORY!' : 'DEFEAT'}
            </h2>
            {snapshot.matchSummary.isNewRecord && (
              <span className="mt-1 rounded-full bg-emerald-500/20 px-3 py-0.5 font-mono text-[10.5px] font-bold text-emerald-300">
                New Fastest Record!
              </span>
            )}
            <div className="mt-4 grid w-full grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-black/30 p-2.5">
                <span className="text-[#C4B18E]">Time</span>
                <p className="font-mono text-base font-bold text-[#F9F0D6]">
                  {formatDuration(snapshot.matchSummary.elapsedSeconds)}
                </p>
              </div>
              <div className="rounded-xl bg-black/30 p-2.5">
                <span className="text-[#C4B18E]">Defeated</span>
                <p className="font-mono text-base font-bold text-[#F9F0D6]">
                  {snapshot.matchSummary.enemiesDefeated}
                </p>
              </div>
              <div className="rounded-xl bg-black/30 p-2.5">
                <span className="text-[#C4B18E]">Built</span>
                <p className="font-mono text-base font-bold text-[#F9F0D6]">
                  {snapshot.matchSummary.buildingsConstructed}
                </p>
              </div>
              <div className="rounded-xl bg-black/30 p-2.5">
                <span className="text-[#C4B18E]">Outposts</span>
                <p className="font-mono text-base font-bold text-[#F9F0D6]">
                  {snapshot.matchSummary.outpostsCaptured}
                </p>
              </div>
            </div>
            <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void handleRetryCurrent()}
                className="flex-1 cursor-pointer rounded-xl bg-[#F5A623] py-2.5 text-sm font-black text-[#1A130B] hover:bg-[#FDE047]"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => setStage('menu')}
                className="flex-1 cursor-pointer rounded-xl border border-[#C99A4E]/60 bg-white/10 py-2.5 text-sm font-bold text-[#F9F0D6] hover:bg-white/20"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE PORTRAIT GUARD */}
      {showPortraitGuard && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0F1E36]/96 p-6 text-center">
          <RotateCw className="mb-4 h-12 w-12 animate-spin text-[#F5A623]" style={{animationDuration: '4s'}} />
          <h3 className="font-serif text-xl font-bold text-[#F9F0D6]">
            Putar Ponsel ke Posisi Landscape ↻
          </h3>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#D6C3A0]">
            Mode landscape memberi pandangan penuh atas medan perang 64×64 dan HUD kastil klasik.
          </p>
          <button
            type="button"
            onClick={() => setAllowPortraitOverride(true)}
            className="mt-5 cursor-pointer rounded-xl border border-[#C99A4E]/55 bg-white/10 px-4 py-2 text-xs font-bold text-[#F9F0D6]"
          >
            Lanjut Portrait
          </button>
        </div>
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
});
