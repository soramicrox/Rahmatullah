import {useCallback, useEffect, useState} from 'react';
import {ArrowRight, Eye, EyeOff, Orbit, RotateCw, Smartphone, Sun, X} from 'lucide-react';
import {MilkyWaySim} from './MilkyWaySim';
import {SolarSystemSim} from './SolarSystemSim';
import {SpaceAudioControl} from './SpaceAudioControl';
import {spaceAudio} from './spaceAudio';
import {
  detectLikelyMobile,
  detectMobileSpaceLayout,
  preloadPrioritySpaceTextures,
} from './threeSpaceHelpers';

interface SpaceEmulatorModalProps {
  onClose: () => void;
}

type EmulatorMode = 'select' | 'milkyway' | 'solar';

interface OrientationLockApi {
  lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
  unlock?: () => void;
}

function isLikelyMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const smallEdge = Math.min(window.innerWidth, window.innerHeight) < 768;
  return coarse || smallEdge;
}

export function SpaceEmulatorModal({onClose}: SpaceEmulatorModalProps) {
  const [mode, setMode] = useState<EmulatorMode>('select');
  const [hudVisible, setHudVisible] = useState(true);
  const [enteredFromGalaxy, setEnteredFromGalaxy] = useState(false);
  const [solarEntryBloom, setSolarEntryBloom] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isLikelyMobileDevice() && window.innerHeight > window.innerWidth;
  });
  const [portraitDismissed, setPortraitDismissed] = useState(false);
  const [isMobileUi, setIsMobileUi] = useState<boolean>(() => detectMobileSpaceLayout());
  const [isMobileLandscape, setIsMobileLandscape] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return detectMobileSpaceLayout() && window.innerWidth > window.innerHeight;
  });

  useEffect(() => {
    spaceAudio.cancelPendingShutdown();
    preloadPrioritySpaceTextures(detectLikelyMobile() ? 2 : 4);
    return () => {
      spaceAudio.scheduleShutdown(90);
    };
  }, []);

  useEffect(() => {
    spaceAudio.setMode(mode);
  }, [mode]);

  useEffect(() => {
    if (!solarEntryBloom) return;
    let raf1 = 0;
    let raf2 = 0;
    let timer = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        timer = window.setTimeout(() => {
          setSolarEntryBloom(false);
        }, 120);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [solarEntryBloom]);

  const restoreOrientationAndExit = useCallback(async () => {
    spaceAudio.playMenuClick();
    spaceAudio.shutdown();
    try {
      const orientation = screen.orientation as unknown as OrientationLockApi | undefined;
      if (orientation?.lock && isLikelyMobileDevice()) {
        await orientation.lock('portrait').catch(() => {});
      }
      orientation?.unlock?.();
    } catch {
      // Orientation lock/unlock not supported in all browsers
    }

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen exit error
    }

    onClose();
  }, [onClose]);

  useEffect(() => {
    const enterFullscreenAndLockLandscape = async () => {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Fallback: fixed inset-0 overlay still provides full-viewport game mode
      }

      if (isLikelyMobileDevice()) {
        try {
          const orientation = screen.orientation as unknown as OrientationLockApi | undefined;
          if (orientation?.lock) {
            await orientation.lock('landscape');
          }
        } catch {
          // If OS/browser blocks orientation lock, portrait prompt guides user to rotate
        }
      }
    };

    void enterFullscreenAndLockLandscape();

    const checkOrientation = () => {
      setIsPortraitMobile(
        isLikelyMobileDevice() && window.innerHeight > window.innerWidth,
      );
      const mobileLayout = detectMobileSpaceLayout();
      setIsMobileUi(mobileLayout);
      setIsMobileLandscape(mobileLayout && window.innerWidth > window.innerHeight);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    screen.orientation?.addEventListener?.('change', checkOrientation);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        void restoreOrientationAndExit();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (mode !== 'select' && (e.key === 'h' || e.key === 'H' || e.key === 'Tab')) {
        e.preventDefault();
        spaceAudio.playTogglePanel(!hudVisible);
        setHudVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // Lock background body scroll while emulator is open
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
      screen.orientation?.removeEventListener?.('change', checkOrientation);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode, restoreOrientationAndExit]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SPACE EMULATOR - Jelajahi Bima Sakti" onPointerDownCapture={() => spaceAudio.unlockOnGesture()}
      className="fixed inset-0 z-50 overflow-hidden bg-[#04060e] text-white"
    >
      {/* Reserved Top-Right Shell Control Cluster (Audio, Hide/Show HUD, Keluar) */}
      <div
        className={`pointer-events-none fixed z-[90] flex items-center ${
          isMobileUi
            ? 'top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] gap-1'
            : 'top-3 right-3 gap-2 sm:top-4 sm:right-4'
        }`}
      >
        <SpaceAudioControl
          mode={mode}
          hudVisible={hudVisible}
          isMobileUi={isMobileUi}
          inline
        />

        {mode !== 'select' && (
          <button
            type="button"
            onClick={() => {
              spaceAudio.playTogglePanel(!hudVisible);
              setHudVisible((v) => !v);
            }}
            title="Sembunyikan / Tampilkan Semua Menu (H / Tab)"
            aria-label={hudVisible ? 'Sembunyikan semua menu' : 'Tampilkan semua menu'}
            className={`pointer-events-auto inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-white shadow-lg transition-colors hover:border-violet-400 hover:bg-[#28018a] ${
              isMobileUi
                ? hudVisible
                  ? 'h-8 border-white/20 bg-[#0b1022]/95 px-2 min-[420px]:px-2.5 text-[11px] font-semibold'
                  : 'h-8 border-white/15 bg-[#0b1022]/55 px-2.5 text-[11px] font-semibold'
                : `min-h-[42px] border-white/20 px-3 py-2 text-xs font-semibold sm:text-sm ${
                    hudVisible ? 'bg-[#0b1022]/95' : 'bg-[#0b1022]/60'
                  }`
            }`}
          >
            {hudVisible ? (
              <>
                <EyeOff
                  className={isMobileUi ? 'h-3.5 w-3.5 text-violet-300' : 'h-4 w-4 text-violet-300'}
                  strokeWidth={2.1}
                />
                {isMobileUi ? (
                  <span className="hidden min-[420px]:inline">Hide</span>
                ) : (
                  <span>Sembunyikan Menu</span>
                )}
              </>
            ) : (
              <>
                <Eye
                  className={isMobileUi ? 'h-3.5 w-3.5 text-violet-300' : 'h-4 w-4 text-violet-300'}
                  strokeWidth={2.1}
                />
                <span>{isMobileUi ? 'Menu' : 'Tampilkan Menu'}</span>
              </>
            )}
          </button>
        )}

        {(mode === 'select' || hudVisible) && (
          <button
            type="button"
            onClick={() => void restoreOrientationAndExit()}
            aria-label="Keluar dari Space Emulator"
            className={`pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-[#0b1022]/95 font-semibold text-white shadow-lg transition-colors hover:border-rose-400 hover:bg-rose-600 ${
              isMobileUi
                ? 'h-8 px-2 text-[11px]'
                : 'min-h-[42px] px-3.5 py-2 text-xs sm:text-sm'
            }`}
          >
            <X className={isMobileUi ? 'h-3.5 w-3.5' : 'h-4 w-4'} strokeWidth={2.2} />
            <span>Keluar</span>
          </button>
        )}
      </div>

      {/* Mobile Portrait Guidance Overlay (dismissible so portrait mode also works) */}
      {isPortraitMobile && !portraitDismissed && (
        <div className="fixed inset-0 z-[85] flex flex-col items-center justify-center bg-black/95 p-6 text-center">
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-violet-500/40 bg-violet-950/30">
            <Smartphone
              className="h-12 w-12 animate-[spin_2.8s_ease-in-out_infinite] text-violet-300"
              strokeWidth={1.6}
            />
            <RotateCw
              className="absolute -right-2 -bottom-2 h-7 w-7 rounded-full bg-black p-1 text-amber-300"
              strokeWidth={2}
            />
          </div>
          <h2 className="mt-7 font-[var(--font-display)] text-3xl font-bold tracking-wide text-white">
            PUTAR HP KAMU
          </h2>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-300">
            Putar HP ke Landscape untuk pengalaman terbaik seperti main game, atau lanjutkan dalam mode portrait.
          </p>
          <button
            type="button"
            onClick={() => {
              spaceAudio.playTogglePanel(false);
              setPortraitDismissed(true);
            }}
            className="mt-6 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border border-violet-400/50 bg-[#28018a] px-4 py-2 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-[#3a05bd]"
          >
            Lanjut di Mode Portrait
          </button>
        </div>
      )}

      {/* Mode Selection Screen â€” Launch Chamber */}
      {mode === 'select' && (
        <div
          className={`relative flex h-full w-full flex-col items-center overflow-y-auto overscroll-contain bg-[linear-gradient(160deg,#040712_0%,#080d20_52%,#110d2a_100%)] ${
            isMobileUi
              ? isMobileLandscape
                ? 'justify-start px-4 pt-9 pb-3'
                : 'justify-start px-4 pt-14 pb-7 sm:justify-center'
              : 'justify-center px-6 py-10 lg:px-10'
          }`}
        >
          {/* Subtle Deep-Navy Radial Atmosphere & Sparse Fine Starfield */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_68%_46%_at_50%_16%,rgba(109,40,217,0.18),rgba(37,99,235,0.08)_46%,transparent_76%),radial-gradient(circle_at_18%_84%,rgba(124,58,237,0.1),transparent_42%),radial-gradient(circle_at_84%_82%,rgba(245,158,11,0.07),transparent_42%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                'radial-gradient(1px 1px at 12% 18%, rgba(255,255,255,0.7) 50%, transparent 100%), radial-gradient(1px 1px at 27% 64%, rgba(226,232,240,0.45) 50%, transparent 100%), radial-gradient(1.2px 1.2px at 44% 12%, rgba(255,255,255,0.6) 50%, transparent 100%), radial-gradient(1px 1px at 63% 32%, rgba(196,181,253,0.5) 50%, transparent 100%), radial-gradient(1px 1px at 78% 16%, rgba(255,255,255,0.65) 50%, transparent 100%), radial-gradient(1.2px 1.2px at 89% 54%, rgba(253,230,138,0.45) 50%, transparent 100%), radial-gradient(1px 1px at 35% 86%, rgba(255,255,255,0.45) 50%, transparent 100%), radial-gradient(1px 1px at 71% 88%, rgba(226,232,240,0.5) 50%, transparent 100%)',
            }}
          />

          <div className="relative z-10 my-auto w-full max-w-5xl">
            {/* Editorial Launch Chamber Header */}
            <header className="mx-auto max-w-2xl text-center">
              <p
                className={`font-mono font-semibold tracking-[0.22em] text-violet-300/90 uppercase ${
                  isMobileUi ? 'text-[10px]' : 'text-[11px]'
                }`}
              >
                SPACE EMULATOR
              </p>

              <h1
                className={`font-[var(--font-display)] font-bold tracking-[-0.025em] text-white text-balance ${
                  isMobileUi
                    ? isMobileLandscape
                      ? 'mt-1 text-xl leading-tight'
                      : 'mt-1.5 text-2xl leading-tight'
                    : 'mt-2.5 text-3xl leading-[1.12] sm:text-4xl lg:text-[2.65rem]'
                }`}
              >
                Pilih Ekspedisi
              </h1>

              <p
                className={`mx-auto max-w-xl text-slate-300/90 ${
                  isMobileUi
                    ? isMobileLandscape
                      ? 'mt-1 text-[11px] leading-snug'
                      : 'mt-2 text-xs leading-relaxed'
                    : 'mt-3 text-sm leading-relaxed sm:text-[15px]'
                }`}
              >
                Masuki simulasi 3D dan jelajahi struktur galaksi atau dinamika Tata Surya.
              </p>
            </header>

            {/* Interactive Experience Cards */}
            <div
              className={`grid items-stretch ${
                isMobileUi && !isMobileLandscape
                  ? 'mt-5 grid-cols-1 gap-4'
                  : isMobileUi
                    ? 'mt-2.5 grid-cols-2 gap-3.5'
                    : 'mt-8 grid-cols-1 gap-6 md:grid-cols-2 lg:mt-10 lg:gap-7'
              }`}
            >
              {/* CARD 01 â€” GALAXY EXPLORER */}
              <button
                type="button"
                onClick={() => {
                  spaceAudio.playModeSwitch();
                  setEnteredFromGalaxy(false);
                  setMode('milkyway');
                }}
                className="group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#080c1c]/92 text-left shadow-[0_12px_36px_rgba(2,4,12,0.55)] transition-[border-color,box-shadow,transform,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-violet-400/70 hover:bg-[#0d1229] hover:shadow-[0_18px_48px_rgba(124,58,237,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 active:translate-y-0 motion-reduce:hover:translate-y-0"
              >
                {/* Visual Scene Preview */}
                <div
                  className={`relative w-full overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_50%_55%,rgba(124,58,237,0.32),rgba(15,23,42,0.95)_70%)] ${
                    isMobileUi && isMobileLandscape ? 'h-24' : 'aspect-[16/9]'
                  }`}
                >
                  <img
                    src="/assets/space/galaxy_preview.jpg"
                    alt="Pratinjau visual 3D Galaxy Explorer menampilkan struktur spiral Galaksi Bima Sakti"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080c1c] via-[#080c1c]/28 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_48%,rgba(4,7,18,0.52)_100%)]"
                  />
                </div>

                {/* Card Content */}
                <div
                  className={`flex flex-1 flex-col justify-between ${
                    isMobileUi
                      ? isMobileLandscape
                        ? 'p-3'
                        : 'p-4'
                      : 'p-5 sm:p-6 lg:p-7'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-violet-300/95 uppercase tabular-nums">
                        01 / GALAXY
                      </span>
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/12 text-violet-200 transition-colors duration-200 group-hover:border-violet-400/55 group-hover:bg-violet-500/22 group-hover:text-white">
                        <Orbit
                          className="h-[18px] w-[18px] transition-transform duration-300 ease-out group-hover:scale-105 group-hover:rotate-12 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>
                    </div>

                    <h2
                      className={`font-[var(--font-display)] font-bold tracking-[-0.015em] text-white ${
                        isMobileUi && isMobileLandscape
                          ? 'mt-2 text-base leading-snug'
                          : 'mt-3 text-lg leading-snug sm:text-[1.35rem]'
                      }`}
                    >
                      Galaxy Explorer
                    </h2>

                    <p
                      className={`text-slate-300/90 ${
                        isMobileUi && isMobileLandscape
                          ? 'mt-1 text-[11.5px] leading-relaxed'
                          : 'mt-2 text-xs leading-[1.65] sm:text-sm'
                      }`}
                    >
                      Jelajahi struktur spiral Bima Sakti, bintang, nebula, gugus bintang,
                      dan landmark kosmik.
                    </p>
                  </div>

                  <div
                    className={`flex items-center justify-between border-t border-white/10 ${
                      isMobileUi && isMobileLandscape
                        ? 'mt-2 pt-2'
                        : 'mt-5 pt-3.5'
                    }`}
                  >
                    <span className="text-xs font-semibold text-violet-200 transition-colors duration-200 group-hover:text-white">
                      Buka Simulasi
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-violet-300 transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:text-white motion-reduce:transition-none motion-reduce:group-hover:transform-none"
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>

              {/* CARD 02 â€” SOLAR SYSTEM SIMULATOR */}
              <button
                type="button"
                onClick={() => {
                  spaceAudio.playModeSwitch();
                  setEnteredFromGalaxy(false);
                  setMode('solar');
                }}
                className="group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#080c1c]/92 text-left shadow-[0_12px_36px_rgba(2,4,12,0.55)] transition-[border-color,box-shadow,transform,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-amber-400/70 hover:bg-[#111326] hover:shadow-[0_18px_48px_rgba(245,158,11,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 active:translate-y-0 motion-reduce:hover:translate-y-0"
              >
                {/* Visual Scene Preview */}
                <div
                  className={`relative w-full overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_50%_55%,rgba(245,158,11,0.28),rgba(15,23,42,0.95)_70%)] ${
                    isMobileUi && isMobileLandscape ? 'h-24' : 'aspect-[16/9]'
                  }`}
                >
                  <img
                    src="/assets/space/solar_preview.jpg"
                    alt="Pratinjau visual 3D Solar System Simulator menampilkan Matahari dan lintasan orbit planet"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080c1c] via-[#080c1c]/28 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_48%,rgba(4,7,18,0.52)_100%)]"
                  />
                </div>

                {/* Card Content */}
                <div
                  className={`flex flex-1 flex-col justify-between ${
                    isMobileUi
                      ? isMobileLandscape
                        ? 'p-3'
                        : 'p-4'
                      : 'p-5 sm:p-6 lg:p-7'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-amber-300/95 uppercase tabular-nums">
                        02 / SOLAR SYSTEM
                      </span>
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-500/12 text-amber-200 transition-colors duration-200 group-hover:border-amber-400/55 group-hover:bg-amber-500/22 group-hover:text-amber-100">
                        <Sun
                          className="h-[18px] w-[18px] transition-transform duration-300 ease-out group-hover:scale-105 group-hover:rotate-12 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>
                    </div>

                    <h2
                      className={`font-[var(--font-display)] font-bold tracking-[-0.015em] text-white ${
                        isMobileUi && isMobileLandscape
                          ? 'mt-2 text-base leading-snug'
                          : 'mt-3 text-lg leading-snug sm:text-[1.35rem]'
                      }`}
                    >
                      Solar System Simulator
                    </h2>

                    <p
                      className={`text-slate-300/90 ${
                        isMobileUi && isMobileLandscape
                          ? 'mt-1 text-[11.5px] leading-relaxed'
                          : 'mt-2 text-xs leading-[1.65] sm:text-sm'
                      }`}
                    >
                      Amati orbit planet, interaksi gravitasi, dan dinamika sistem planet
                      melalui simulasi N-Body.
                    </p>
                  </div>

                  <div
                    className={`flex items-center justify-between border-t border-white/10 ${
                      isMobileUi && isMobileLandscape
                        ? 'mt-2 pt-2'
                        : 'mt-5 pt-3.5'
                    }`}
                  >
                    <span className="text-xs font-semibold text-amber-200 transition-colors duration-200 group-hover:text-amber-100">
                      Buka Simulasi
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-amber-300 transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:text-amber-100 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Simulation */}
      {mode === 'milkyway' && (
        <MilkyWaySim
          hudVisible={hudVisible}
          onToggleHud={() => setHudVisible((v) => !v)}
          onBackToModes={() => {
            spaceAudio.playModeSwitch();
            setHudVisible(true);
            setEnteredFromGalaxy(false);
            setMode('select');
          }}
          onEnterSolarSystem={() => {
            spaceAudio.playWarpToSolar();
            setEnteredFromGalaxy(true);
            setSolarEntryBloom(true);
            setMode('solar');
          }}
        />
      )}

      {mode === 'solar' && (
        <SolarSystemSim
          hudVisible={hudVisible}
          onToggleHud={() => setHudVisible((v) => !v)}
          enteredFromGalaxy={enteredFromGalaxy}
          onBackToModes={() => {
            spaceAudio.playModeSwitch();
            setHudVisible(true);
            setEnteredFromGalaxy(false);
            setMode('select');
          }}
          onSwitchToGalaxy={() => {
            spaceAudio.playModeSwitch();
            setEnteredFromGalaxy(false);
            setMode('milkyway');
          }}
        />
      )}

      {/* Persistent Optical Starlight Dissolve Scrim bridging Milky Way -> Solar System */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[72] bg-[radial-gradient(circle_at_center,rgba(254,240,138,0.96),rgba(251,191,36,0.7)_44%,rgba(124,58,237,0.38)_100%)] transition-opacity duration-700 ${
          solarEntryBloom ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

