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
  type BuildCategory,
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
  type ToolMode,
  type TradeResource,
  type UnitType,
  type WeaponType,
} from './isoData';
import type {IsoCrusaderEngine} from './IsoCrusaderEngine';
import {EmpireCrestLogo} from './EmpireCrestLogo';
import {IsoGameHUD, type HudOverlayPanel} from './IsoGameHUD';
import {LordPortraitSvg} from './LordPortraitSvg';
import {MapMinimapPreview} from './MapMinimapPreview';
import {DesertKnightHeroSvg} from './StrongholdArt';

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
  const [hudPanel, setHudPanel] = useState<HudOverlayPanel>('none');
  const [hudCategory, setHudCategory] = useState<BuildCategory>('castle');
  const hudPanelRef = useRef<HudOverlayPanel>('none');

  useEffect(() => {
    hudPanelRef.current = hudPanel;
  }, [hudPanel]);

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
      const instance = new mod.IsoCrusaderEngine(
        canvas,
        config,
        (next) => {
          if (engineRef.current !== instance) return;
          setSnapshot(next);
          if (next.phase === 'victory' || next.phase === 'defeat') {
            setStats(loadGameStats());
            setTrailProgress(loadTrailProgress());
            setStage(next.phase);
          }
        },
        {
          onOpenBuildingPanel: (panel) => {
            if (engineRef.current !== instance) return;
            if (panel === 'military') {
              setHudCategory('military');
              setHudPanel('none');
            } else if (panel === 'armory') {
              setHudCategory('armory');
              setHudPanel('none');
            } else {
              setHudPanel(panel);
            }
          },
          onCancelUi: () => {
            if (engineRef.current !== instance) return false;
            if (hudPanelRef.current !== 'none') {
              setHudPanel('none');
              return true;
            }
            return false;
          },
        },
      );

      engineRef.current = instance;
      activeConfigRef.current = config;

      await instance.init((percent, label) => {
        if (engineRef.current !== instance) return;
        setLoadPercent(percent);
        setLoadLabel(label);
      });

      if (engineRef.current !== instance) {
        instance.dispose();
        return;
      }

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

  const handleReturnToMenu = () => {
    engineRef.current?.dispose();
    engineRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#0F1E36';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
    setSnapshot(null);
    setShowPauseMenu(false);
    setHudPanel('none');
    setHudCategory('castle');
    setStage('menu');
  };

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
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-[9999] h-dvh w-screen overflow-hidden select-none bg-[#0F1E36] text-[#FAF8F3]"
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
          openPanel={hudPanel}
          onChangeOpenPanel={setHudPanel}
          category={hudCategory}
          onChangeCategory={setHudCategory}
          onBindMinimap={(c) => engineRef.current?.setMinimapCanvas(c)}
          onJumpMinimap={(nx, ny) => engineRef.current?.jumpCameraFromMinimap(nx, ny)}
          onSelectBuild={(t: BuildingType | null) => engineRef.current?.selectBuild(t)}
          onSetToolMode={(m: ToolMode) => engineRef.current?.setToolMode(m)}
          onSelectPower={(id: ExtremePowerId | null) => engineRef.current?.selectPower(id)}
          onRecruitUnit={(t: UnitType, qty: 1 | 5) => engineRef.current?.recruitUnit(t, qty)}
          onSetStance={(s: CommandStance) => engineRef.current?.setStance(s)}
          onSelectAllArmy={() => engineRef.current?.selectAllArmy()}
          onSelectNearby={() => engineRef.current?.selectNearby()}
          onSelectArchers={() => engineRef.current?.selectArchers()}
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

      {/* 1. AUTHENTIC STRONGHOLD MAIN MENU (Left Stone Banners + Right Desert Knight SVG) */}
      {stage === 'menu' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/76 p-1.5 backdrop-blur-[2px] sm:p-4"
          style={{
            paddingLeft: 'max(0.4rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.4rem, env(safe-area-inset-right, 0px))',
            paddingTop: 'max(0.4rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0.4rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Always-visible Exit button in top-right corner */}
          <button
            type="button"
            onClick={handleExitToPortfolio}
            className="fixed z-40 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#C99A4E]/60 bg-[#1B150E]/92 px-2.5 py-1 text-[10.5px] font-bold text-[#F7EED4] shadow-lg transition-colors hover:border-[#F5A623] hover:bg-[#F5A623] hover:text-[#1D150E] sm:px-3 sm:py-1.5 sm:text-xs"
            style={{
              top: 'max(0.45rem, env(safe-area-inset-top, 0px))',
              right: 'max(0.45rem, env(safe-area-inset-right, 0px))',
            }}
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.3} />
            <span>Keluar ke Portofolio</span>
          </button>

          <div className="sh-menu-panel sh-stone-bar relative grid max-h-[calc(100dvh-12px)] w-full max-w-[min(920px,calc(100vw-16px))] grid-cols-[1.1fr_0.9fr] items-center gap-3 overflow-y-auto rounded-2xl p-2.5 sm:gap-6 sm:rounded-3xl sm:p-7">
            {/* LEFT COLUMN: Crest + Stacked Stone/Bronze Banner Buttons */}
            <div className="flex min-w-0 flex-col justify-between gap-1.5 sm:gap-2">
              <div className="flex items-center gap-2 sm:gap-3.5">
                <EmpireCrestLogo className="sh-menu-crest h-11 w-11 shrink-0 drop-shadow-[0_6px_18px_rgba(245,166,35,0.3)] sm:h-20 sm:w-20" />
                <div className="min-w-0">
                  <p className="font-mono text-[8px] font-bold uppercase tracking-[0.22em] text-[#E6C98C] sm:text-[10px]">
                    Desert Siege RTS
                  </p>
                  <h1 className="sh-menu-title font-serif text-base font-extrabold leading-tight tracking-wide text-[#F9F0D6] sm:text-3xl">
                    EMPIRE OF <span className="text-[#F5A623]">CROWNS</span>
                  </h1>
                  <span className="font-mono text-[8px] font-black tracking-[0.26em] text-[#F5A623] sm:text-[10px]">
                    EXTREME EDITION
                  </span>
                </div>
              </div>

              <div className="mt-0.5 flex flex-col gap-1.5 sm:mt-3 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => setStage('lobby')}
                  className="sh-banner-btn flex cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-left transition-transform hover:translate-x-1 sm:rounded-xl sm:px-4 sm:py-3"
                >
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <Swords className="h-4 w-4 shrink-0 text-[#F5A623] sm:h-5 sm:w-5" strokeWidth={2.2} />
                    <div>
                      <div className="font-serif text-xs font-extrabold text-[#FDE68A] sm:text-base">
                        Crusader Skirmish
                      </div>
                      <div className="hidden text-[10.5px] text-[#D6C3A0] sm:block">
                        Custom 64×64 battles · Up to 4 Lords &amp; Teams
                      </div>
                    </div>
                  </div>
                  <Play className="h-3.5 w-3.5 fill-[#F5A623] text-[#F5A623]" />
                </button>

                <button
                  type="button"
                  onClick={() => setStage('trail')}
                  className="sh-banner-btn flex cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-left transition-transform hover:translate-x-1 sm:rounded-xl sm:px-4 sm:py-3"
                >
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <Flame className="h-4 w-4 shrink-0 text-orange-400 sm:h-5 sm:w-5" strokeWidth={2.2} />
                    <div>
                      <div className="font-serif text-xs font-extrabold text-[#F9F0D6] sm:text-base">
                        Extreme Trail
                      </div>
                      <div className="hidden text-[10.5px] text-[#D6C3A0] sm:block">
                        5 siege challenges · {trailProgress.completedMissions.length}/5 cleared
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-orange-300">
                    {trailProgress.completedMissions.length}/5
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStage('freebuild')}
                  className="sh-banner-btn flex cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-left transition-transform hover:translate-x-1 sm:rounded-xl sm:px-4 sm:py-3"
                >
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <Shield className="h-4 w-4 shrink-0 text-emerald-400 sm:h-5 sm:w-5" strokeWidth={2.2} />
                    <div>
                      <div className="font-serif text-xs font-extrabold text-[#F9F0D6] sm:text-base">
                        Castle Builder
                      </div>
                      <div className="hidden text-[10.5px] text-[#D6C3A0] sm:block">
                        Free Build sandbox without enemies
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              {/* Compact Record Strip */}
              <div className="flex flex-wrap items-center gap-3 border-t border-[#C99A4E]/30 pt-1 text-[9.5px] text-[#E6D3AA] tabular-nums sm:pt-2.5 sm:text-[11px]">
                <span className="inline-flex items-center gap-1">
                  <Trophy className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
                  <strong>{stats.matchesWon}</strong> Wins
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
                  <strong>
                    {stats.fastestVictorySeconds !== null
                      ? formatDuration(stats.fastestVictorySeconds)
                      : '—'}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
                  Tokens: <strong>{trailProgress.skipTokens}</strong>
                </span>
              </div>
            </div>

            {/* RIGHT COLUMN: Dramatic Desert Knight & Fortress Archway SVG */}
            <div className="sh-menu-hero relative flex h-full min-h-[175px] items-center justify-center overflow-hidden rounded-xl border-2 border-[#C99A4E]/75 bg-[#1B140E] shadow-inner sm:min-h-[340px] sm:rounded-2xl">
              <DesertKnightHeroSvg className="h-full w-full object-cover" />
            </div>
          </div>
        </div>
      )}

      {/* 2. CLASSIC STRONGHOLD SKIRMISH LOBBY (Top Map+Minimap, Middle Horizontal Lord Cards, Bottom Controls) */}
      {stage === 'lobby' && (
        <div
          className="fixed inset-0 z-30 flex h-dvh max-h-dvh w-screen max-w-full flex-col justify-between gap-1 overflow-hidden bg-[#0F1E36]/80 p-1.5 backdrop-blur-[2px] sm:gap-2 sm:p-3"
          style={{
            paddingLeft: 'max(0.4rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.4rem, env(safe-area-inset-right, 0px))',
            paddingTop: 'max(0.3rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0.3rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Compact Header */}
          <div className="sh-stone-bar flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1 sm:rounded-xl sm:px-3 sm:py-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStage('menu')}
                className="inline-flex cursor-pointer items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Menu</span>
              </button>
              <h2 className="font-serif text-xs font-extrabold text-[#F9F0D6] sm:text-base">
                Skirmish Lobby · <span className="text-[#F5A623]">{selectedMap.name}</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={handleExitToPortfolio}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-[#F7EED4] hover:bg-[#F5A623] hover:text-[#1E160E]"
            >
              <X className="h-3 w-3" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>

          {/* Scrollable Middle Body: Map+Minimap strip & Full Unclipped Lord Cards */}
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5 sm:gap-2">
            {/* TOP ROW: Map Selector List (left) + Live Minimap Preview (right) */}
            <div className="sh-stone-bar grid shrink-0 grid-cols-[1.3fr_0.7fr] gap-2 rounded-xl p-1.5 sm:grid-cols-12 sm:p-2.5">
              <div className="flex min-w-0 flex-col gap-1 sm:col-span-7">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#F5A623] sm:text-[9.5px]">
                    <MapIcon className="h-3 w-3" />
                    Battlefield Map
                  </span>
                  <span className="font-mono text-[8.5px] text-[#D6C3A0] sm:text-[9px]">
                    {selectedMap.size}×{selectedMap.size}
                  </span>
                </div>
                <div className="sh-lobby-maps grid max-h-[74px] grid-cols-2 gap-1 overflow-y-auto pr-0.5 sm:max-h-[120px]">
                  {MAPS.map((m) => {
                    const active = m.id === mapId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMapId(m.id)}
                        className={`flex cursor-pointer items-center justify-between rounded border px-1.5 py-0.5 text-left transition-all sm:px-2 sm:py-1 ${
                          active
                            ? 'border-[#F5A623] bg-[#F5A623]/22 text-[#FDE68A]'
                            : 'border-white/10 bg-black/25 text-[#EEDBB3] hover:border-white/30'
                        }`}
                      >
                        <div className="min-w-0 pr-1">
                          <p className="truncate text-[10px] font-bold leading-tight sm:text-[10.5px]">
                            {m.name}
                          </p>
                          <p className="hidden truncate text-[9px] text-[#C4B18E] sm:block">
                            {m.tagline}
                          </p>
                        </div>
                        <span className="shrink-0 rounded bg-black/45 px-1 py-0.5 font-mono text-[8px] font-bold sm:text-[8.5px]">
                          {m.size}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-center sm:col-span-5">
                <MapMinimapPreview
                  mapId={mapId}
                  slots={slots}
                  className="sh-lobby-minimap h-[74px] w-full sm:h-[124px]"
                />
              </div>
            </div>

            {/* MIDDLE ROW: Horizontal Row of 4 Lord Portrait Cards (Never Sliced!) */}
            <div className="sh-lobby-lords sh-stone-bar flex min-h-[142px] shrink-0 flex-col gap-1 rounded-xl p-1.5 sm:min-h-0 sm:flex-1 sm:p-2.5">
              <div className="flex shrink-0 items-center justify-between">
                <span className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#F5A623] sm:text-[9.5px]">
                  <Users className="h-3 w-3" />
                  Lords &amp; Teams (1v1 · 2v2 · FFA)
                </span>
                <span className="font-mono text-[8.5px] text-[#D6C3A0] sm:text-[9px]">
                  Slot 1 vs AI Lords
                </span>
              </div>

              <div className="grid flex-1 grid-cols-4 gap-1 sm:gap-2.5">
                {slots.map((slot) => {
                  const fac = getFactionById(playerFaction);
                  const lord = getAiLordById(slot.lordId ?? 'emir_tariq');

                  if (!slot.enabled) {
                    return (
                      <button
                        key={slot.slotIndex}
                        type="button"
                        onClick={() => updateSlot(slot.slotIndex, {enabled: true})}
                        className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#C99A4E]/45 bg-black/25 p-1 text-center text-[10px] font-semibold text-[#C9B38C] hover:border-[#F5A623] hover:text-[#F5A623]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add AI</span>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={slot.slotIndex}
                      className="flex min-w-0 flex-col justify-between gap-1 rounded-lg border border-[#C99A4E]/50 bg-gradient-to-b from-[#33271B] to-[#1D160F] p-1 sm:p-2"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="rounded bg-[#0F1E36] px-1 py-0.5 font-mono text-[8px] font-bold text-[#FDE68A] sm:px-1.5 sm:text-[8.5px]">
                          T{slot.team}
                        </span>
                        {!slot.isHuman ? (
                          <button
                            type="button"
                            onClick={() => updateSlot(slot.slotIndex, {enabled: false})}
                            aria-label="Remove AI Lord"
                            className="cursor-pointer rounded bg-rose-950/60 p-0.5 text-rose-300 hover:bg-rose-800"
                          >
                            <Trash2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          </button>
                        ) : (
                          <span className="rounded bg-[#F5A623] px-1 py-0.5 font-mono text-[7.5px] font-black text-[#1B140C] sm:text-[8px]">
                            YOU
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col items-center text-center">
                        <LordPortraitSvg
                          lordId={slot.isHuman ? 'player' : lord.id}
                          accentHex={slot.isHuman ? fac.bannerHex : lord.bannerHex}
                          className="sh-lord-portrait h-8 w-8 sm:h-14 sm:w-14"
                        />
                        {slot.isHuman ? (
                          <div className="mt-0.5 flex w-full flex-col items-center gap-0.5 sm:mt-1 sm:gap-1">
                            <p className="truncate text-[9.5px] font-extrabold text-[#FDE68A] sm:text-xs">
                              {fac.shortName}
                            </p>
                            <div className="flex flex-wrap justify-center gap-0.5">
                              {FACTIONS.map((f) => (
                                <button
                                  key={f.id}
                                  type="button"
                                  onClick={() => setPlayerFaction(f.id)}
                                  title={f.name}
                                  className={`h-3 w-3 cursor-pointer rounded-full border sm:h-4 sm:w-4 ${
                                    playerFaction === f.id
                                      ? 'scale-110 border-[#FDE047] ring-1 ring-[#F5A623]'
                                      : 'border-white/30 opacity-70 hover:opacity-100'
                                  }`}
                                  style={{backgroundColor: f.bannerHex}}
                                />
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-0.5 w-full sm:mt-1">
                            <select
                              value={lord.id}
                              onChange={(e) =>
                                updateSlot(slot.slotIndex, {
                                  lordId: e.target.value as AiLordId,
                                })
                              }
                              className="w-full cursor-pointer rounded border border-[#C99A4E]/50 bg-[#120E0A] px-1 py-0.5 text-[9px] font-bold text-[#F9F0D6] sm:text-[10.5px]"
                            >
                              {AI_LORDS.map((l) => (
                                <option key={l.id} value={l.id}>
                                  {l.name}
                                </option>
                              ))}
                            </select>
                            <div className="mt-0.5 truncate font-mono text-[8px] text-amber-400 sm:text-[8.5px]">
                              {'★'.repeat(lord.difficultyStars)} · {lord.archetype}
                            </div>
                          </div>
                        )}
                      </div>

                      <select
                        aria-label="Team"
                        value={slot.team}
                        onChange={(e) =>
                          updateSlot(slot.slotIndex, {
                            team: Number(e.target.value) as 1 | 2 | 3 | 4,
                          })
                        }
                        className="w-full cursor-pointer rounded border border-[#C99A4E]/45 bg-[#0F1E36] py-0.5 text-center font-mono text-[8.5px] font-bold text-[#FDE68A] sm:text-[9px]"
                      >
                        <option value={1}>Team 1</option>
                        <option value={2}>Team 2</option>
                        <option value={3}>Team 3</option>
                        <option value={4}>Team 4</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BOTTOM SETUP BAR */}
          <div className="sh-stone-bar flex shrink-0 flex-wrap items-center justify-between gap-1.5 rounded-lg px-2 py-1 sm:gap-2 sm:rounded-xl sm:px-3 sm:py-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1">
                <span className="font-mono text-[9.5px] font-bold uppercase text-[#C9B38C]">
                  Mode:
                </span>
                {(['standard', 'crusader', 'deathmatch'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setStartCondition(sc)}
                    className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold capitalize transition-all ${
                      startCondition === sc
                        ? 'bg-[#F5A623] text-[#1D150E]'
                        : 'bg-white/10 text-[#EEDBB3] hover:bg-white/20'
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <span className="font-mono text-[9.5px] font-bold uppercase text-[#C9B38C]">
                  Peace:
                </span>
                {([0, 120, 300] as const).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setPeaceTimeSec(pt)}
                    className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-all ${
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
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#F5A623] px-5 py-1.5 text-xs font-black text-[#1A130B] shadow-[0_6px_20px_rgba(245,166,35,0.42)] transition-all hover:scale-[1.02] hover:bg-[#FDE047] sm:min-h-[40px] sm:rounded-xl sm:px-6 sm:text-sm"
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
          className="fixed inset-0 z-30 flex flex-col justify-between gap-1.5 overflow-hidden bg-[#0F1E36]/78 p-2 backdrop-blur-[2px] sm:p-4"
          style={{
            paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0px))',
            paddingTop: 'max(0.4rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0.4rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div className="sh-stone-bar flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 sm:rounded-xl sm:px-3.5 sm:py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStage('menu')}
                className="inline-flex cursor-pointer items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[11px] font-bold text-[#F7EED4] hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Menu</span>
              </button>
              <h2 className="font-serif text-xs font-extrabold text-[#F5A623] sm:text-lg">
                Extreme Trail · 5 Challenges
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded border border-[#F5A623]/45 bg-[#1B150E] px-2 py-0.5 font-mono text-[10px] font-bold text-[#FDE68A]">
                Tokens: {trailProgress.skipTokens}
              </span>
              <button
                type="button"
                onClick={handleExitToPortfolio}
                className="inline-flex cursor-pointer items-center rounded border border-white/20 p-1 text-[#F7EED4] hover:bg-[#F5A623] hover:text-[#1E160E]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="my-auto grid max-h-[calc(100dvh-76px)] max-w-[calc(100vw-16px)] grid-cols-1 gap-2 overflow-y-auto py-1 sm:grid-cols-2 lg:grid-cols-5">
            {TRAIL_MISSIONS.map((m) => {
              const unlocked = m.id <= trailProgress.unlockedMission;
              const cleared = trailProgress.completedMissions.includes(m.id);
              const mapDef = getMapById(m.mapId);
              return (
                <div
                  key={m.id}
                  className={`flex flex-col justify-between rounded-xl border-2 p-2.5 shadow-xl sm:rounded-2xl sm:p-3.5 ${
                    cleared
                      ? 'border-emerald-400/70 bg-[#182921]/94'
                      : unlocked
                        ? 'border-[#C99A4E]/75 bg-[#261E16]/95'
                        : 'border-white/10 bg-[#12161E]/85 opacity-65'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9.5px] font-bold uppercase text-[#F5A623]">
                        {mapDef.size}×{mapDef.size}
                      </span>
                      {cleared ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : !unlocked ? (
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                      ) : null}
                    </div>
                    <h3 className="mt-0.5 font-serif text-xs font-extrabold text-[#F9F0D6] sm:text-sm">
                      {m.name}
                    </h3>
                    <p className="mt-0.5 text-[10px] leading-snug text-[#D6C3A0]">{m.subtitle}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {m.enemies.map((en) => (
                        <LordPortraitSvg
                          key={en.slotIndex}
                          lordId={en.lordId}
                          className="h-8 w-8"
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-[9.5px] leading-relaxed text-[#BCA985]">
                      {m.rewardTip}
                    </p>
                  </div>

                  <div className="mt-2 flex flex-col gap-1">
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => void handleStartTrailMission(m.id)}
                      className={`inline-flex min-h-[32px] cursor-pointer items-center justify-center gap-1 rounded-lg text-[11px] font-bold ${
                        unlocked
                          ? 'bg-[#F5A623] text-[#1A130B] hover:bg-[#FDE047]'
                          : 'cursor-not-allowed bg-white/10 text-slate-400'
                      }`}
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>{cleared ? 'Replay' : 'Play'}</span>
                    </button>
                    {unlocked && !cleared && trailProgress.skipTokens > 0 && m.id < TRAIL_MISSIONS.length && (
                      <button
                        type="button"
                        onClick={() => handleSkipMission(m.id)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-amber-400/45 bg-amber-950/40 py-0.5 text-[9.5px] font-bold text-amber-200 hover:bg-amber-900/50"
                      >
                        <SkipForward className="h-3 w-3" />
                        <span>Skip</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 text-center font-mono text-[9.5px] text-[#E6D3AA]/80">
            Progress &amp; Skip Tokens are saved automatically in localStorage.
          </div>
        </div>
      )}

      {/* 4. FREE BUILD PICKER */}
      {stage === 'freebuild' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/75 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-16px)] w-full max-w-[min(512px,calc(100vw-16px))] flex-col gap-2.5 overflow-y-auto rounded-2xl p-3 sm:gap-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#C99A4E]/35 pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStage('menu')}
                  className="cursor-pointer rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-[#F7EED4] hover:bg-white/20"
                >
                  ← Back
                </button>
                <h2 className="font-serif text-sm font-extrabold text-[#F5A623] sm:text-lg">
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
              className="sh-lobby-minimap h-28 w-full sm:h-36"
            />

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMapId(m.id)}
                  className={`cursor-pointer rounded-lg border px-2 py-1 text-left text-[10.5px] font-bold ${
                    mapId === m.id
                      ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#FDE68A]'
                      : 'border-white/12 bg-white/5 text-[#EEDBB3]'
                  }`}
                >
                  <div className="truncate">{m.name}</div>
                  <div className="font-mono text-[8.5px] text-[#C4B18E]">
                    {m.size}×{m.size}
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleStartFreeBuild()}
              className="inline-flex min-h-[38px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-[#0F1E36] hover:bg-emerald-400 sm:min-h-[44px] sm:text-sm"
            >
              <Shield className="h-4 w-4" />
              <span>Start Building on {selectedMap.name}</span>
            </button>
          </div>
        </div>
      )}

      {/* PAUSE MENU */}
      {showPauseMenu && stage === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/75 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-16px)] w-full max-w-[min(320px,calc(100vw-16px))] flex-col gap-2 overflow-y-auto rounded-2xl p-4 text-center sm:p-5">
            <h3 className="font-serif text-lg font-extrabold text-[#F9F0D6] sm:text-xl">Battle Paused</h3>
            <button
              type="button"
              onClick={() => setShowPauseMenu(false)}
              className="min-h-[36px] cursor-pointer rounded-xl bg-[#F5A623] text-xs font-bold text-[#1A130B] hover:bg-[#FDE047] sm:min-h-[42px] sm:text-sm"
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
              onClick={handleReturnToMenu}
              className="min-h-[36px] cursor-pointer rounded-xl border border-[#C99A4E]/45 bg-white/5 text-xs font-semibold text-[#EEDBB3] hover:bg-white/15 sm:min-h-[40px] sm:text-sm"
            >
              Main Menu
            </button>
            <button
              type="button"
              onClick={handleExitToPortfolio}
              className="min-h-[36px] cursor-pointer rounded-xl border border-rose-400/35 bg-rose-950/40 text-xs font-semibold text-rose-200 hover:bg-rose-900/60 sm:min-h-[40px] sm:text-sm"
            >
              Keluar ke Portofolio
            </button>
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT OVERLAY */}
      {(stage === 'victory' || stage === 'defeat') && snapshot?.matchSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/84 p-2 backdrop-blur-[2px]">
          <div className="sh-end-modal flex max-h-[calc(100dvh-16px)] w-full max-w-[min(430px,calc(100vw-16px))] flex-col items-center overflow-y-auto rounded-2xl border-2 border-[#F5A623] bg-gradient-to-b from-[#2E2419] to-[#131E33] p-3 text-center shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="mb-1.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5A623]/20 text-[#F5A623] sm:mb-3 sm:h-14 sm:w-14 sm:rounded-2xl">
              {stage === 'victory' ? (
                <Trophy className="h-5 w-5 sm:h-8 sm:w-8" />
              ) : (
                <X className="h-5 w-5 text-rose-400 sm:h-8 sm:w-8" />
              )}
            </div>
            <h2 className="font-serif text-xl font-extrabold leading-tight text-[#F9F0D6] sm:text-3xl">
              {stage === 'victory' ? 'VICTORY!' : 'DEFEAT'}
            </h2>
            {snapshot.matchSummary.isNewRecord && (
              <span className="mt-1 rounded-full bg-emerald-500/20 px-3 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                New Fastest Record!
              </span>
            )}
            <div className="mt-2.5 grid w-full grid-cols-2 gap-1.5 text-[10.5px] sm:mt-4 sm:gap-2 sm:text-xs">
              <div className="rounded-lg bg-black/30 p-1.5 sm:rounded-xl sm:p-2.5">
                <span className="text-[#C4B18E]">Time</span>
                <p className="font-mono text-sm font-bold text-[#F9F0D6] sm:text-base">
                  {formatDuration(snapshot.matchSummary.elapsedSeconds)}
                </p>
              </div>
              <div className="rounded-lg bg-black/30 p-1.5 sm:rounded-xl sm:p-2.5">
                <span className="text-[#C4B18E]">Defeated</span>
                <p className="font-mono text-sm font-bold text-[#F9F0D6] sm:text-base">
                  {snapshot.matchSummary.enemiesDefeated}
                </p>
              </div>
              <div className="rounded-lg bg-black/30 p-1.5 sm:rounded-xl sm:p-2.5">
                <span className="text-[#C4B18E]">Built</span>
                <p className="font-mono text-sm font-bold text-[#F9F0D6] sm:text-base">
                  {snapshot.matchSummary.buildingsConstructed}
                </p>
              </div>
              <div className="rounded-lg bg-black/30 p-1.5 sm:rounded-xl sm:p-2.5">
                <span className="text-[#C4B18E]">Outposts</span>
                <p className="font-mono text-sm font-bold text-[#F9F0D6] sm:text-base">
                  {snapshot.matchSummary.outpostsCaptured}
                </p>
              </div>
            </div>
            <div className="mt-3 flex w-full gap-2 sm:mt-5">
              <button
                type="button"
                onClick={() => void handleRetryCurrent()}
                className="flex-1 cursor-pointer rounded-lg bg-[#F5A623] py-2 text-xs font-black text-[#1A130B] hover:bg-[#FDE047] sm:rounded-xl sm:py-2.5 sm:text-sm"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={handleReturnToMenu}
                className="flex-1 cursor-pointer rounded-lg border border-[#C99A4E]/60 bg-white/10 py-2 text-xs font-bold text-[#F9F0D6] hover:bg-white/20 sm:rounded-xl sm:py-2.5 sm:text-sm"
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
