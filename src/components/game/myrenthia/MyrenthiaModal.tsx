import {useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {ChevronRight, LogOut, RotateCcw} from 'lucide-react';
import {AmbientCanvas} from './AmbientCanvas';
import {GameHud} from './GameHud';
import {MyrenthiaEngine} from './MyrenthiaEngine';
import {MyrenthiaCrest} from './MyrenthiaCrest';
import {
  bootBgUrl,
  menuBgUrl,
  preloadMenuAssets,
  preloadWorldAssets,
  worldLoadingBgUrl,
} from './preloader';
import {createInitialRivalStates} from './constants';
import {formatSaveDate, readMyrenthiaSave} from './storage';
import {playMenuConfirm, playMenuHover, playMenuPress} from './uiAudio';
import type {
  LoadProgress,
  MenuAssets,
  MyrenthiaHudSnapshot,
  MyrenthiaLaunchMode,
  MyrenthiaSaveData,
  MyrenthiaScreen,
  WorldAssets,
} from './types';

interface MyrenthiaModalProps {
  onClose: () => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const BOOT_FIRES = [
  {x: 0.289, y: 0.435, radius: 0.115, intensity: 0.52},
  {x: 0.362, y: 0.642, radius: 0.068, intensity: 0.44},
] as const;

const MENU_FIRES = [
  {x: 0.583, y: 0.422, radius: 0.055, intensity: 0.44},
  {x: 0.692, y: 0.505, radius: 0.075, intensity: 0.4},
  {x: 0.778, y: 0.405, radius: 0.05, intensity: 0.34},
  {x: 0.873, y: 0.495, radius: 0.048, intensity: 0.38},
  {x: 0.909, y: 0.385, radius: 0.042, intensity: 0.35},
] as const;

const WORLD_FIRES = [{x: 0.286, y: 0.548, radius: 0.115, intensity: 0.48}] as const;

const INITIAL_PROGRESS: LoadProgress = {
  percent: 0,
  completed: 0,
  total: 1,
  label: 'Preparing assets',
  done: false,
};

const INITIAL_HUD: MyrenthiaHudSnapshot = {
  totalHours: 6.5,
  day: 1,
  week: 1,
  month: 1,
  year: 1,
  dayOfMonth: 1,
  season: 'Spring',
  hourOfDay: 6.5,
  timePeriod: 'Dawn',
  clockText: '06:30',
  playerHp: 100,
  playerMaxHp: 100,
  armorLevel: 1,
  damageFlash: 0,
  gateHp: 220,
  gateMaxHp: 220,
  gold: 60,
  selectedWeapon: 'longbow',
  weaponLevels: {longbow: 1, crossbow: 1, arbalest: 1, ballista: 1},
  unlockedWeapons: {longbow: true, crossbow: true, arbalest: false, ballista: false},
  weaponCooldownRatio: 0,
  ammo: 14,
  maxAmmo: 14,
  reloading: false,
  quiverLevel: 1,
  castleTier: 1,
  castleName: 'Timber Outpost',
  nextTierName: 'Stone Watch',
  nextTierTreasuryCost: 180,
  nextTierFoodReq: 110,
  boundsHalfW: 39.5,
  boundsMinZ: -39.5,
  population: 38,
  citizensVisible: 16,
  treasury: 80,
  food: 140,
  garrisonGuards: 6,
  festivalName: null,
  nextFestivalText: 'Blossom Market Fair · Spring Day 7 (in 6d)',
  waveNumber: 0,
  wavesWon: 0,
  warsWon: 0,
  totalKills: 0,
  threatPhase: 'peace',
  threatType: 'none',
  activeRivalId: null,
  activeRivalName: null,
  rivalKingdoms: createInitialRivalStates(),
  waveElapsedSec: 0,
  waveDurationSec: 0,
  waveTotalEnemies: 0,
  enemiesRemaining: 0,
  activeInterior: null,
  nearDoorBuilding: null,
  nearExitDoor: false,
  nearbyLandmark: 'none',
  openLandmark: 'none',
  dialogueSpeaker: null,
  dialogueLine: null,
  dialogueIndex: 0,
  dialogueTotal: 0,
  activeBark: null,
  barksMuted: false,
  victorySummary: null,
  playerX: 0,
  playerZ: 14.5,
  playerYaw: Math.PI,
  activeWaypoint: null,
  waypointDistance: 0,
  sleeping: false,
  sleepLabel: null,
  respawning: false,
  respawnLostGold: 0,
  gameOver: false,
  banner: null,
  webglError: null,
  paused: false,
  inventoryOpen: false,
  inventoryAllowed: false,
  inventoryLockReason: 'Inventory locked during free roam — open in combat, Blacksmith, or Market.',
  autoSaveEnabled: true,
  weather: 'clear',
  weatherOverride: null,
  oilCooldownRemaining: 0,
  oilCooldownMax: 18,
  activeTurrets: 0,
  activeMutatorId: 'none',
  activeMutatorName: 'Standard Watch',
  activeMutatorDesc: 'Balanced siege · 1.0× gold',
  mutatorOverride: null,
  introPhase: 'intro',
};

function settleDelay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Cancelled', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, {once: true});
  });
}

function OrnateProgressBar({
  progress,
  label,
  metaRight,
  ariaLabel,
}: {
  progress: LoadProgress;
  label: string;
  metaRight: string;
  ariaLabel: string;
}) {
  return (
    <div className="w-full">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium tracking-[0.03em] text-[#DDD6C7] sm:text-[13px]">
            {label}
          </p>
        </div>
        <span className="shrink-0 font-mono text-sm font-semibold tracking-[0.04em] text-[#F1D593] tabular-nums sm:text-base">
          {progress.percent}%
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-2.5">
        <span className="myrenthia-diamond" aria-hidden="true" />
        <div
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={ariaLabel}
          className="myrenthia-rail-track flex-1 overflow-hidden"
        >
          <div
            className="myrenthia-rail-fill"
            style={{transform: `scaleX(${Math.max(0.02, progress.percent / 100)})`}}
          />
        </div>
        <span className="myrenthia-diamond" aria-hidden="true" />
      </div>

      <div className="mt-2 flex items-center justify-between gap-4 text-[11px] text-[#A8B2BA] tabular-nums">
        <span>{metaRight}</span>
        <span>{progress.completed} / {progress.total} ready</span>
      </div>
    </div>
  );
}

export function MyrenthiaModal({onClose}: MyrenthiaModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [screen, setScreen] = useState<MyrenthiaScreen>('boot_loading');
  const [bootProgress, setBootProgress] = useState<LoadProgress>(INITIAL_PROGRESS);
  const [worldProgress, setWorldProgress] = useState<LoadProgress>(INITIAL_PROGRESS);
  const [menuAssets, setMenuAssets] = useState<MenuAssets | null>(null);
  const [worldAssets, setWorldAssets] = useState<WorldAssets | null>(null);
  const [saveData, setSaveData] = useState<MyrenthiaSaveData | null>(() => readMyrenthiaSave());
  const [launchMode, setLaunchMode] = useState<MyrenthiaLaunchMode>('new');
  const [bootError, setBootError] = useState<string | null>(null);
  const [worldError, setWorldError] = useState<string | null>(null);
  const [parallax, setParallax] = useState({x: 0, y: 0});
  const [hud, setHud] = useState<MyrenthiaHudSnapshot>(INITIAL_HUD);

  const bootAbortRef = useRef<AbortController | null>(null);
  const worldAbortRef = useRef<AbortController | null>(null);
  const [gameCanvas, setGameCanvas] = useState<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MyrenthiaEngine | null>(null);

  const handleExit = useCallback(() => {
    playMenuPress();
    engineRef.current?.dispose();
    engineRef.current = null;
    onClose();
  }, [onClose]);

  // Lock body scroll and clean up active preloaders / 3D engine strictly on modal unmount
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
      bootAbortRef.current?.abort();
      worldAbortRef.current?.abort();
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Escape key behavior follows the active screen without aborting loaders or disposing the engine
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (screen === 'playing' && engineRef.current) {
          engineRef.current.setPaused(!hud.paused);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [hud.paused, onClose, screen]);

  // Mount & cleanly dispose Babylon.js engine while Loading Screen 2 stays visible until shaders & first frame render
  useEffect(() => {
    if (!worldAssets || !gameCanvas) {
      return;
    }

    let revealTimer: number | null = null;
    const engine = new MyrenthiaEngine(
      gameCanvas,
      worldAssets.saveData,
      setHud,
      (engProg) => {
        // Real 3D engine milestones occupy 20% -> 100% of Loading Screen 2
        const mappedPct = Math.round(20 + (engProg.percent / 100) * 80);
        setWorldProgress({
          percent: Math.min(100, mappedPct),
          completed: 3 + engProg.completed,
          total: 3 + engProg.total,
          label: engProg.label,
          done: engProg.percent >= 100,
        });
      },
      () => {
        revealTimer = window.setTimeout(() => {
          setScreen((prev) => (prev === 'world_loading' ? 'playing' : prev));
        }, 200);
      },
    );
    engineRef.current = engine;

    return () => {
      if (revealTimer !== null) window.clearTimeout(revealTimer);
      engine.dispose();
      if (engineRef.current === engine) {
        engineRef.current = null;
      }
    };
  }, [gameCanvas, worldAssets]);

  // Loading Screen 1: Real boot preloader
  const runBootLoader = useCallback(async () => {
    bootAbortRef.current?.abort();
    const controller = new AbortController();
    bootAbortRef.current = controller;
    const {signal} = controller;

    setBootError(null);
    setBootProgress(INITIAL_PROGRESS);
    try {
      const assets = await preloadMenuAssets((progress) => {
        if (!signal.aborted) setBootProgress(progress);
      }, signal);
      if (signal.aborted) return;
      setMenuAssets(assets);
      setSaveData(assets.saveData);
      await settleDelay(300, signal);
      if (!signal.aborted) setScreen('main_menu');
    } catch (error) {
      if (signal.aborted) return;
      setBootError(
        error instanceof Error ? error.message : 'Unable to load menu resources.',
      );
    }
  }, []);

  useEffect(() => {
    void runBootLoader();
    return () => {
      bootAbortRef.current?.abort();
    };
  }, [runBootLoader]);

  // Loading Screen 2: Real world asset & save preloader
  const startWorldLoad = useCallback(async (mode: MyrenthiaLaunchMode) => {
    playMenuConfirm();
    worldAbortRef.current?.abort();
    const controller = new AbortController();
    worldAbortRef.current = controller;

    setLaunchMode(mode);
    setWorldError(null);
    setWorldAssets(null);
    setWorldProgress(INITIAL_PROGRESS);
    setHud(INITIAL_HUD);
    setScreen('world_loading');

    try {
      const loaded = await preloadWorldAssets(
        mode,
        (progress) => {
          // Preloader (backdrop, audio, save) occupies 0% -> 20% before real 3D build takes over
          if (!controller.signal.aborted) {
            setWorldProgress({
              percent: Math.round((progress.percent / 100) * 20),
              completed: progress.completed,
              total: progress.total + 8,
              label: progress.label,
              done: false,
            });
          }
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setSaveData(loaded.saveData);
      // Mounting worldAssets spins up the real Babylon.js canvas behind Loading Screen 2;
      // onReady() transitions to 'playing' only after the first real 3D frame is rendered!
      setWorldAssets(loaded);
    } catch (error) {
      if (controller.signal.aborted) return;
      setWorldError(
        error instanceof Error ? error.message : 'Failed to prepare game assets.',
      );
    }
  }, []);

  const handleReturnToMenu = () => {
    playMenuPress();
    worldAbortRef.current?.abort();
    engineRef.current?.dispose();
    engineRef.current = null;
    setWorldAssets(null);
    setSaveData(readMyrenthiaSave());
    setWorldError(null);
    setScreen('main_menu');
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || event.pointerType !== 'mouse' || screen !== 'main_menu') {
      return;
    }
    const nx = (event.clientX / window.innerWidth - 0.5) * 2;
    const ny = (event.clientY / window.innerHeight - 0.5) * 2;
    setParallax({x: nx * -10, y: ny * -6});
  };

  const savedLabel = saveData
    ? `Year ${Math.floor((saveData.day - 1) / 112) + 1} · Day ${saveData.day} · Tier ${saveData.castleTier}${
        formatSaveDate(saveData.lastPlayedAt) ? ` · ${formatSaveDate(saveData.lastPlayedAt)}` : ''
      }`
    : '';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Myrenthia"
      onPointerMove={handlePointerMove}
      className="myrenthia-landscape-shell fixed inset-0 z-[10000] overflow-hidden bg-[#080B0F] text-[#F3EEE2] select-none"
    >
      {/* PERSISTENT 3D CANVAS: mounted behind Loading Screen 2 so real shaders & meshes compile before reveal! */}
      {(screen === 'world_loading' || screen === 'playing') && worldAssets && (
        <section
          aria-label="Myrenthia castle wall defense"
          className="absolute inset-0 z-0 h-full w-full overflow-hidden bg-[#18212C]"
        >
          <canvas
            ref={setGameCanvas}
            aria-label="Myrenthia 3D castle defense canvas"
            className="block h-full w-full touch-none outline-none"
          />
          {screen === 'playing' && (
            <GameHud
              hud={hud}
              launchMode={launchMode}
              engineRef={engineRef}
              onReturnToMenu={handleReturnToMenu}
              onExit={handleExit}
            />
          )}
        </section>
      )}

      <AnimatePresence mode="wait">
        {/* SCREEN 1: AAA BOOT LOADING SCREEN */}
        {screen === 'boot_loading' && (
          <motion.section
            key="boot_loading"
            aria-label="Loading Myrenthia"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: prefersReducedMotion ? 0 : 0.4, ease: EASE_OUT}}
            className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#080B0F]"
          >
            <img
              src={bootBgUrl}
              alt="Ancient beacon tower burning above misty mountain highlands at twilight"
              referrerPolicy="no-referrer"
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center ${
                prefersReducedMotion ? '' : 'myrenthia-kenburns'
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 88% 72% at 52% 40%, rgba(0, 0, 0, 0) 28%, rgba(6, 9, 13, 0.56) 100%), linear-gradient(180deg, rgba(6, 9, 13, 0.52) 0%, rgba(6, 9, 13, 0.04) 26%, rgba(6, 9, 13, 0.14) 58%, rgba(6, 9, 13, 0.88) 84%, rgba(6, 9, 13, 0.97) 100%)',
              }}
            />
            <AmbientCanvas
              fogCanvas={menuAssets?.fogCanvas}
              glowCanvas={menuAssets?.glowCanvas}
              fires={BOOT_FIRES}
              emberCount={36}
              fogOpacity={0.34}
              reducedMotion={Boolean(prefersReducedMotion)}
            />

            <div className="relative z-10 flex items-center gap-3 px-6 pt-5 sm:px-10 sm:pt-8">
              <MyrenthiaCrest className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" />
              <h1 className="myrenthia-title-gold text-xl font-bold leading-none tracking-[0.18em] sm:text-2xl">
                Myrenthia
              </h1>
            </div>

            <div className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-6 sm:px-12 sm:pb-10">
              <p className="mb-3.5 text-center text-xs italic tracking-[0.03em] text-[#D7D0C2]/80 sm:mb-4 sm:text-[13.5px]">
                “When the last beacon fades, only stone and resolve remain.”
              </p>
              <OrnateProgressBar
                progress={bootProgress}
                label={bootError ?? bootProgress.label}
                metaRight="Preparing title realm"
                ariaLabel="Menu loading progress"
              />
              {bootError && (
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void runBootLoader()}
                    className="myrenthia-btn-gold inline-flex min-h-[40px] cursor-pointer items-center gap-2 px-5 py-2 text-xs font-bold tracking-[0.04em]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExit}
                    className="myrenthia-btn-exit inline-flex min-h-[40px] cursor-pointer items-center px-4 py-2 text-xs font-medium"
                  >
                    Exit
                  </button>
                </div>
              )}
            </div>
          </motion.section>
        )}

        {/* SCREEN 2: AAA MAIN MENU */}
        {screen === 'main_menu' && (
          <motion.section
            key="main_menu"
            aria-label="Myrenthia main menu"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: prefersReducedMotion ? 0 : 0.42, ease: EASE_OUT}}
            className="relative flex h-full w-full items-center overflow-hidden bg-[#080B0F]"
          >
            <div
              className="pointer-events-none absolute -inset-5 transition-transform duration-300 ease-out"
              style={{transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`}}
            >
              <img
                src={menuAssets?.menuBgUrl ?? menuBgUrl}
                alt="Grand twilight stone citadel of Myrenthia overlooking a misty golden river valley"
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover object-center ${
                  prefersReducedMotion ? '' : 'myrenthia-kenburns'
                }`}
              />
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(8, 11, 16, 0.86) 0%, rgba(8, 11, 16, 0.62) 26%, rgba(8, 11, 16, 0.24) 48%, rgba(8, 11, 16, 0.04) 70%, rgba(8, 11, 16, 0.28) 100%), linear-gradient(180deg, rgba(7, 10, 14, 0.36) 0%, rgba(7, 10, 14, 0) 24%, rgba(7, 10, 14, 0) 72%, rgba(7, 10, 14, 0.68) 100%)',
              }}
            />

            <AmbientCanvas
              fogCanvas={menuAssets?.fogCanvas}
              glowCanvas={menuAssets?.glowCanvas}
              fires={MENU_FIRES}
              emberCount={46}
              fogOpacity={0.34}
              reducedMotion={Boolean(prefersReducedMotion)}
            />

            <motion.div
              initial={prefersReducedMotion ? false : {opacity: 0, x: -18}}
              animate={{opacity: 1, x: 0}}
              transition={{duration: prefersReducedMotion ? 0 : 0.45, ease: EASE_OUT}}
              className="relative z-10 flex w-full max-w-[470px] flex-col justify-center px-7 py-6 sm:px-14 lg:ml-10 lg:px-12"
            >
              <div className="flex items-center gap-3.5 sm:gap-4">
                <MyrenthiaCrest className="h-11 w-11 shrink-0 drop-shadow-[0_6px_18px_rgba(0,0,0,0.75)] sm:h-16 sm:w-16" />
                <h1 className="myrenthia-title-gold text-[clamp(1.95rem,4.7vw,3.75rem)] font-bold leading-none tracking-[0.14em]">
                  Myrenthia
                </h1>
              </div>

              <div className="myrenthia-ornament-rule mt-3.5 w-60 max-w-full sm:mt-4 sm:w-72" aria-hidden="true">
                <span className="myrenthia-diamond" />
              </div>

              <p className="mt-2.5 max-w-[34ch] text-[13px] leading-[1.5] text-[#DCD5C7] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] sm:mt-3 sm:text-[15px]">
                Hold the south wall. Let the realm endure.
              </p>

              <nav aria-label="Main menu actions" className="mt-5 flex w-full max-w-[285px] flex-col gap-3 sm:mt-8 sm:gap-3.5">
                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onMouseDown={playMenuPress}
                  onClick={() => void startWorldLoad('new')}
                  className="myrenthia-btn-gold group inline-flex min-h-[46px] w-full cursor-pointer items-center justify-between whitespace-nowrap px-5 py-2.5 text-sm font-bold tracking-[0.06em] sm:min-h-[54px] sm:px-6 sm:text-[15px]"
                >
                  <span>New Game</span>
                  <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" strokeWidth={2.5} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={!saveData}
                  onMouseEnter={() => {
                    if (saveData) playMenuHover();
                  }}
                  onMouseDown={() => {
                    if (saveData) playMenuPress();
                  }}
                  onClick={() => void startWorldLoad('load')}
                  className="myrenthia-btn-iron group inline-flex min-h-[46px] w-full items-center justify-between whitespace-nowrap px-5 py-2.5 text-sm font-semibold tracking-[0.05em] sm:min-h-[52px] sm:px-6 sm:text-[15px]"
                >
                  <span>Load Game</span>
                  {saveData ? (
                    <ChevronRight className="h-4 w-4 text-[#DFBC72] transition-transform duration-150 group-hover:translate-x-1" strokeWidth={2.2} aria-hidden="true" />
                  ) : (
                    <span className="text-[11px] font-normal tracking-normal text-[#8E98A2]">
                      No save yet
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onMouseEnter={playMenuHover}
                  onClick={handleExit}
                  className="myrenthia-btn-exit inline-flex min-h-[42px] w-full cursor-pointer items-center justify-between whitespace-nowrap px-5 py-2 text-sm font-medium tracking-[0.04em] sm:min-h-[46px] sm:px-6"
                >
                  <span>Exit</span>
                  <LogOut className="h-4 w-4 opacity-75" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </nav>

              {saveData && (
                <p className="mt-4 text-xs text-[#C6CFD7]/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] tabular-nums sm:mt-5">
                  Last chronicle · {savedLabel}
                </p>
              )}
            </motion.div>
          </motion.section>
        )}

        {/* SCREEN 3: AAA WORLD ASSET LOADING SCREEN (floats above real 3D canvas while assets build!) */}
        {screen === 'world_loading' && (
          <motion.section
            key="world_loading"
            aria-label="Loading game world assets"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: prefersReducedMotion ? 0 : 0.42, ease: EASE_OUT}}
            className="relative z-40 flex h-full w-full flex-col justify-between overflow-hidden bg-[#080B0F]"
          >
            <img
              src={worldLoadingBgUrl}
              alt="Misty frontier outpost gate and cobblestone road leading into Myrenthia at dawn"
              referrerPolicy="no-referrer"
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center ${
                prefersReducedMotion ? '' : 'myrenthia-kenburns'
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 90% 72% at 50% 42%, rgba(0, 0, 0, 0) 30%, rgba(6, 9, 13, 0.5) 100%), linear-gradient(180deg, rgba(6, 9, 13, 0.46) 0%, rgba(6, 9, 13, 0.05) 32%, rgba(6, 9, 13, 0.58) 70%, rgba(6, 9, 13, 0.96) 100%)',
              }}
            />
            <AmbientCanvas
              fogCanvas={menuAssets?.fogCanvas}
              glowCanvas={menuAssets?.glowCanvas}
              fires={WORLD_FIRES}
              emberCount={34}
              fogOpacity={0.36}
              reducedMotion={Boolean(prefersReducedMotion)}
            />

            <div className="relative z-10 flex items-center gap-3 px-6 pt-5 sm:px-10 sm:pt-8">
              <MyrenthiaCrest className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
              <div>
                <p className="text-[11px] font-medium tracking-[0.08em] text-[#E5C17A]">
                  {launchMode === 'new' ? 'New Chronicle' : 'Saved Chronicle'}
                </p>
                <h2 className="myrenthia-title-gold text-lg font-bold leading-none tracking-[0.14em] sm:text-xl">
                  Myrenthia
                </h2>
              </div>
            </div>

            <div className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-6 sm:px-12 sm:pb-10">
              <p className="mb-3.5 text-center text-xs italic tracking-[0.03em] text-[#D7D0C2]/80 sm:mb-4 sm:text-[13.5px]">
                “You are not the king. Hold the gate long enough for the kingdom to grow.”
              </p>
              <OrnateProgressBar
                progress={worldProgress}
                label={worldError ?? worldProgress.label}
                metaRight="Building 3D castle, PBR textures & shaders"
                ariaLabel="World asset loading progress"
              />
              {worldError && (
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void startWorldLoad(launchMode)}
                    className="myrenthia-btn-gold inline-flex min-h-[40px] cursor-pointer items-center gap-2 px-5 py-2 text-xs font-bold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry Load</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReturnToMenu}
                    className="myrenthia-btn-exit inline-flex min-h-[40px] cursor-pointer items-center px-4 py-2 text-xs font-medium"
                  >
                    Main Menu
                  </button>
                </div>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
