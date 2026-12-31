import {useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {ArrowLeft, Check, LogOut, Play, RotateCcw} from 'lucide-react';
import {AmbientCanvas} from './AmbientCanvas';
import {MyrenthiaCrest} from './MyrenthiaCrest';
import {
  menuBgUrl,
  preloadMenuAssets,
  preloadWorldAssets,
  worldLoadingBgUrl,
} from './preloader';
import {formatSaveDate, readMyrenthiaSave} from './storage';
import type {
  LoadProgress,
  MenuAssets,
  MyrenthiaLaunchMode,
  MyrenthiaSaveData,
  MyrenthiaScreen,
  WorldAssets,
} from './types';

interface MyrenthiaModalProps {
  onClose: () => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const MENU_FIRES = [
  {x: 0.548, y: 0.435, radius: 0.085, intensity: 0.42},
  {x: 0.752, y: 0.43, radius: 0.075, intensity: 0.36},
  {x: 0.802, y: 0.648, radius: 0.045, intensity: 0.25},
] as const;

const WORLD_FIRES = [{x: 0.286, y: 0.548, radius: 0.11, intensity: 0.45}] as const;

const INITIAL_PROGRESS: LoadProgress = {
  percent: 0,
  completed: 0,
  total: 1,
  label: 'Preparing assets',
  done: false,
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
  const bootAbortRef = useRef<AbortController | null>(null);
  const worldAbortRef = useRef<AbortController | null>(null);

  // Lock body scroll and wire Escape exit
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      bootAbortRef.current?.abort();
      worldAbortRef.current?.abort();
    };
  }, [onClose]);

  // Loading Screen 1: Real menu asset & font preloader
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
      // Short settle so users see the bar hit 100% smoothly
      await settleDelay(260, signal);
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
    worldAbortRef.current?.abort();
    const controller = new AbortController();
    worldAbortRef.current = controller;

    setLaunchMode(mode);
    setWorldError(null);
    setWorldAssets(null);
    setWorldProgress(INITIAL_PROGRESS);
    setScreen('world_loading');

    try {
      const loaded = await preloadWorldAssets(
        mode,
        (progress) => {
          if (!controller.signal.aborted) setWorldProgress(progress);
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setWorldAssets(loaded);
      setSaveData(loaded.saveData);
      await settleDelay(300, controller.signal);
      if (!controller.signal.aborted) setScreen('world_ready');
    } catch (error) {
      if (controller.signal.aborted) return;
      setWorldError(
        error instanceof Error ? error.message : 'Failed to prepare game assets.',
      );
    }
  }, []);

  const handleReturnToMenu = () => {
    worldAbortRef.current?.abort();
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
    setParallax({x: nx * -8, y: ny * -5});
  };

  const savedLabel = saveData
    ? `Day ${saveData.day} · ${saveData.season}${
        formatSaveDate(saveData.lastPlayedAt) ? ` · ${formatSaveDate(saveData.lastPlayedAt)}` : ''
      }`
    : '';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Myrenthia"
      onPointerMove={handlePointerMove}
      className="myrenthia-landscape-shell fixed inset-0 z-[10000] overflow-hidden bg-[#0A0E13] text-[#F3EEE2] select-none"
    >
      <AnimatePresence mode="wait">
        {/* ================================================================
            SCREEN 1: BOOT LOADING SCREEN (Preloads fonts, menu art, canvas)
            ================================================================ */}
        {screen === 'boot_loading' && (
          <motion.section
            key="boot_loading"
            aria-label="Loading Myrenthia menu"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: prefersReducedMotion ? 0 : 0.35, ease: EASE_OUT}}
            className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#0A0E13] px-8"
          >
            {/* Subtle deep hearth illumination */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 56% 48% at 50% 46%, rgba(200, 155, 73, 0.14) 0%, rgba(26, 36, 46, 0.22) 48%, rgba(8, 12, 16, 0.96) 100%)',
              }}
            />

            {/* Live atmospheric canvas warming up during load */}
            <AmbientCanvas
              fogCanvas={menuAssets?.fogCanvas}
              glowCanvas={menuAssets?.glowCanvas}
              emberCount={26}
              fogOpacity={0.28}
              reducedMotion={Boolean(prefersReducedMotion)}
            />

            <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center text-center">
              <motion.div
                initial={prefersReducedMotion ? false : {opacity: 0, y: 10, scale: 0.96}}
                animate={{opacity: 1, y: 0, scale: 1}}
                transition={{duration: prefersReducedMotion ? 0 : 0.45, ease: EASE_OUT}}
              >
                <MyrenthiaCrest className="h-14 w-14 sm:h-16 sm:w-16" />
              </motion.div>

              <h1 className="myrenthia-font-display mt-5 text-[clamp(2rem,4.5vw,3.1rem)] font-bold leading-none tracking-[0.16em] text-[#F4EFE4]">
                Myrenthia
              </h1>

              <p className="mt-2.5 text-xs font-medium tracking-[0.04em] text-[#B8C1C9] sm:text-[13px]">
                Stone, hearth, and endurance
              </p>

              {/* Hairline progress rail */}
              <div className="mt-9 w-full">
                <div className="flex items-baseline justify-between gap-4 text-xs text-[#C7CED4]">
                  <span className="truncate">{bootError ?? bootProgress.label}</span>
                  <span className="shrink-0 font-mono text-[11px] font-medium text-[#E5C17A] tabular-nums">
                    {bootProgress.percent}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={bootProgress.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Menu loading progress"
                  className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-white/12"
                >
                  <div
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#8E6526] via-[#D6AD60] to-[#F3DCA2] transition-transform duration-150 ease-out"
                    style={{transform: `scaleX(${Math.max(0.02, bootProgress.percent / 100)})`}}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#8E98A1] tabular-nums">
                  <span>
                    {bootProgress.completed} / {bootProgress.total} ready
                  </span>
                  <span>Initializing menu scene</span>
                </div>
              </div>

              {bootError && (
                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void runBootLoader()}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-[#C89B49]/60 bg-[#C89B49]/15 px-4 py-2 text-xs font-semibold text-[#F4EFE4] transition-colors hover:bg-[#C89B49]/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[40px] cursor-pointer items-center px-3 py-2 text-xs font-medium text-[#B8C1C9] hover:text-white"
                  >
                    Exit
                  </button>
                </div>
              )}
            </div>
          </motion.section>
        )}

        {/* ================================================================
            SCREEN 2: MAIN MENU (Painterly citadel + living embers + 3 CTAs)
            ================================================================ */}
        {screen === 'main_menu' && (
          <motion.section
            key="main_menu"
            aria-label="Myrenthia main menu"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: prefersReducedMotion ? 0 : 0.4, ease: EASE_OUT}}
            className="relative flex h-full w-full items-center overflow-hidden bg-[#0A0E13]"
          >
            {/* Full-bleed painterly backdrop with gentle parallax & slow breathe */}
            <div
              className="pointer-events-none absolute -inset-4 transition-transform duration-300 ease-out"
              style={{
                transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
              }}
            >
              <img
                src={menuAssets?.menuBgUrl ?? menuBgUrl}
                alt="Twilight view of the stone citadel of Myrenthia overlooking a misty pine valley"
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover object-center ${
                  prefersReducedMotion ? '' : 'myrenthia-kenburns'
                }`}
              />
            </div>

            {/* Atmospheric multi-stop slate scrim (ensures crisp left typography & seamless blend) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(9, 13, 18, 0.97) 0%, rgba(9, 13, 18, 0.94) 31%, rgba(9, 13, 18, 0.68) 46%, rgba(9, 13, 18, 0.24) 68%, rgba(9, 13, 18, 0.28) 100%), linear-gradient(180deg, rgba(8, 11, 15, 0.42) 0%, rgba(8, 11, 15, 0) 24%, rgba(8, 11, 15, 0) 72%, rgba(8, 11, 15, 0.68) 100%)',
              }}
            />

            {/* Live atmospheric mist, watchfire glow halos & rising embers */}
            <AmbientCanvas
              fogCanvas={menuAssets?.fogCanvas}
              glowCanvas={menuAssets?.glowCanvas}
              fires={MENU_FIRES}
              emberCount={42}
              fogOpacity={0.34}
              reducedMotion={Boolean(prefersReducedMotion)}
            />

            {/* Left-anchored regal menu lockup — clean, unboxed, cinema-grade */}
            <motion.div
              initial={prefersReducedMotion ? false : {opacity: 0, x: -16}}
              animate={{opacity: 1, x: 0}}
              transition={{duration: prefersReducedMotion ? 0 : 0.45, ease: EASE_OUT}}
              className="relative z-10 flex w-full max-w-[460px] flex-col justify-center px-8 sm:px-14 lg:ml-8 lg:px-12"
            >
              <div className="flex items-center gap-4">
                <MyrenthiaCrest className="h-11 w-11 shrink-0 sm:h-14 sm:w-14" />
                <div className="min-w-0">
                  <h1 className="myrenthia-font-display text-[clamp(1.85rem,4.4vw,3.35rem)] font-bold leading-[1.02] tracking-[0.14em] text-[#F5EFE3]">
                    Myrenthia
                  </h1>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="mt-4 h-[1px] w-44 bg-gradient-to-r from-[#C89B49]/85 via-[#C89B49]/35 to-transparent"
              />

              <p className="mt-3 max-w-[34ch] text-[13px] leading-[1.55] text-[#C6CFD7] sm:text-[15px]">
                Build what lasts through winter, shadow, and the long watch.
              </p>

              {/* Exactly the 3 requested menu actions */}
              <nav aria-label="Main menu actions" className="mt-7 flex w-full max-w-[270px] flex-col gap-3 sm:mt-8">
                <button
                  type="button"
                  onClick={() => void startWorldLoad('new')}
                  className="group inline-flex min-h-[48px] w-full cursor-pointer items-center justify-between whitespace-nowrap rounded-md border border-[#E7C980]/80 bg-gradient-to-b from-[#DFBC72] via-[#C89B49] to-[#A67A30] px-5 py-3 text-sm font-bold tracking-[0.04em] text-[#111519] shadow-[0_10px_28px_rgba(0,0,0,0.42)] transition-[filter,transform] duration-150 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DCA2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0E13] sm:min-h-[52px] sm:text-[15px]"
                >
                  <span>New Game</span>
                  <Play
                    className="h-4 w-4 fill-[#111519] text-[#111519] transition-transform duration-150 group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  disabled={!saveData}
                  onClick={() => void startWorldLoad('load')}
                  className={`inline-flex min-h-[48px] w-full items-center justify-between whitespace-nowrap rounded-md border px-5 py-3 text-sm font-semibold tracking-[0.03em] transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0E13] sm:min-h-[50px] sm:text-[15px] ${
                    saveData
                      ? 'cursor-pointer border-[#C89B49]/40 bg-[#121922]/85 text-[#F2ECE0] hover:-translate-y-0.5 hover:border-[#E5C17A]/75 hover:bg-[#19222E]/95'
                      : 'cursor-not-allowed border-white/12 bg-[#10161D]/55 text-[#8A949D]'
                  }`}
                >
                  <span>Load Game</span>
                  {!saveData && (
                    <span className="text-[11px] font-normal tracking-normal text-[#7E8891]">
                      No save yet
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-between whitespace-nowrap rounded-md border border-white/14 bg-transparent px-5 py-2.5 text-sm font-medium tracking-[0.03em] text-[#C6CFD7] transition-colors duration-150 hover:border-white/30 hover:bg-white/[0.06] hover:text-[#F5EFE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0E13]"
                >
                  <span>Exit</span>
                  <LogOut className="h-4 w-4 opacity-75" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </nav>

              {saveData && (
                <p className="mt-5 text-xs text-[#9AA5AF] tabular-nums">
                  Saved chronicle · {savedLabel}
                </p>
              )}
            </motion.div>
          </motion.section>
        )}

        {/* ================================================================
            SCREEN 3: WORLD ASSET LOADING SCREEN (Heavy asset preloader)
            ================================================================ */}
        {screen === 'world_loading' && (
          <motion.section
            key="world_loading"
            aria-label="Loading game world assets"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: prefersReducedMotion ? 0 : 0.35, ease: EASE_OUT}}
            className="relative flex h-full w-full flex-col justify-end overflow-hidden bg-[#0A0E13]"
          >
            {/* Full-bleed painterly frontier dawn backdrop */}
            <img
              src={worldLoadingBgUrl}
              alt="Misty frontier outpost gate and cobblestone road leading into Myrenthia at dawn"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
            />

            {/* Measured bottom contrast scrim for crystal-clear loading dock legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(8, 12, 16, 0.38) 0%, rgba(8, 12, 16, 0.1) 36%, rgba(8, 12, 16, 0.72) 72%, rgba(8, 12, 16, 0.96) 100%)',
              }}
            />

            <AmbientCanvas
              fogCanvas={menuAssets?.fogCanvas}
              glowCanvas={menuAssets?.glowCanvas}
              fires={WORLD_FIRES}
              emberCount={30}
              fogOpacity={0.36}
              reducedMotion={Boolean(prefersReducedMotion)}
            />

            {/* Bottom-anchored editorial loading dock */}
            <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-8 sm:px-10 sm:pb-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium tracking-[0.06em] text-[#E5C17A]">
                    {launchMode === 'new' ? 'Starting New Chronicle' : 'Resuming Saved Chronicle'}
                  </p>
                  <h2 className="myrenthia-font-display mt-1 text-xl font-bold tracking-[0.1em] text-[#F5EFE3] sm:text-2xl">
                    Preparing Myrenthia
                  </h2>
                </div>

                <div className="text-right font-mono tabular-nums">
                  <span className="text-xl font-semibold text-[#F2D593] sm:text-2xl">
                    {worldProgress.percent}%
                  </span>
                </div>
              </div>

              {/* Crisp full-width gold progress bar */}
              <div
                role="progressbar"
                aria-valuenow={worldProgress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="World asset loading progress"
                className="mt-3.5 h-[4px] w-full overflow-hidden rounded-full bg-white/15"
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#8E6526] via-[#D8B063] to-[#F5E0A8] transition-transform duration-150 ease-out"
                  style={{transform: `scaleX(${Math.max(0.02, worldProgress.percent / 100)})`}}
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#C6CFD7]">
                <span className="truncate">{worldError ?? worldProgress.label}</span>
                <span className="shrink-0 font-mono text-[11px] text-[#9AA5AF] tabular-nums">
                  {worldProgress.completed} / {worldProgress.total} assets cached
                </span>
              </div>

              {worldError && (
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void startWorldLoad(launchMode)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-[#C89B49]/60 bg-[#C89B49]/20 px-4 py-2 text-xs font-semibold text-[#F5EFE3] hover:bg-[#C89B49]/30"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry Load</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReturnToMenu}
                    className="inline-flex min-h-[40px] cursor-pointer items-center px-3 py-2 text-xs font-medium text-[#C6CFD7] hover:text-white"
                  >
                    Back to Menu
                  </button>
                </div>
              )}
            </div>
          </motion.section>
        )}

        {/* ================================================================
            SCREEN 4: WORLD READY HANDOFF (Clean stage for future gameplay)
            ================================================================ */}
        {screen === 'world_ready' && (
          <motion.section
            key="world_ready"
            aria-label="Myrenthia world ready"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: prefersReducedMotion ? 0 : 0.35, ease: EASE_OUT}}
            className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#0A0E13] px-6 text-center"
          >
            <img
              src={worldAssets?.worldBgUrl ?? worldLoadingBgUrl}
              alt="Frontier outpost ready for Myrenthia gameplay"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D12]/90 via-[#090D12]/60 to-[#090D12]/80"
            />

            <AmbientCanvas
              fogCanvas={worldAssets?.textures.fogVeil ?? menuAssets?.fogCanvas}
              glowCanvas={menuAssets?.glowCanvas}
              emberCount={24}
              fogOpacity={0.3}
              reducedMotion={Boolean(prefersReducedMotion)}
            />

            <div className="relative z-10 flex max-w-md flex-col items-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#C89B49]/50 bg-[#C89B49]/15 text-[#E5C17A]">
                <Check className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </span>

              <h2 className="myrenthia-font-display mt-5 text-2xl font-bold tracking-[0.12em] text-[#F5EFE3] sm:text-3xl">
                World Stage Ready
              </h2>

              <p className="mt-2.5 text-sm leading-[1.7] text-[#C6CFD7]">
                {worldAssets
                  ? `${worldAssets.loadedAssetCount} core asset bundles are decoded and cached (${worldAssets.saveData.season}, Day ${worldAssets.saveData.day}). Ready to mount the gameplay engine next.`
                  : 'All initial assets are ready for gameplay.'}
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleReturnToMenu}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[#C89B49]/55 bg-[#141C24]/90 px-5 py-2.5 text-sm font-semibold text-[#F5EFE3] transition-colors hover:border-[#E5C17A] hover:bg-[#1C2632]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  <span>Main Menu</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-white/15 bg-transparent px-5 py-2.5 text-sm font-medium text-[#C6CFD7] transition-colors hover:border-white/35 hover:text-[#F5EFE3]"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  <span>Exit</span>
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
