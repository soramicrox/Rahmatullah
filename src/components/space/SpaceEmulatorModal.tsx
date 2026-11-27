import {useCallback, useEffect, useState} from 'react';
import {Eye, EyeOff, Orbit, RotateCw, Smartphone, Sparkles, Sun, X} from 'lucide-react';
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
    preloadPrioritySpaceTextures(detectLikelyMobile() ? 2 : 4);
    return () => {
      spaceAudio.shutdown();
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
      aria-label="SPACE EMULATOR - Jelajahi Bima Sakti"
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

      {/* Mode Selection Screen */}
      {mode === 'select' && (
        <div
          className={`relative flex h-full w-full flex-col items-center justify-center overflow-y-auto ${
            isMobileUi
              ? isMobileLandscape
                ? 'px-4 pt-12 pb-3'
                : 'px-3.5 pt-14 pb-5'
              : 'px-6 py-10'
          }`}
        >
          {/* Ambient Space Glow & Stars */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(124,58,237,0.22),transparent_48%),radial-gradient(circle_at_75%_75%,rgba(37,99,235,0.18),transparent_48%)]"
          />

          <div className="relative z-10 w-full max-w-3xl text-center">
            <div
              className={`inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-950/40 font-semibold tracking-wider text-violet-200 uppercase ${
                isMobileUi ? 'px-3 py-1 text-[10px]' : 'px-4 py-1.5 text-xs'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>SPACE EMULATOR</span>
            </div>

            <h1
              className={`font-[var(--font-display)] font-bold tracking-tight text-white ${
                isMobileUi ? 'mt-2 text-xl' : 'mt-4 text-2xl sm:text-4xl'
              }`}
            >
              Pilih Mode Penjelajahan
            </h1>
            <p
              className={`mx-auto max-w-xl text-slate-300 ${
                isMobileUi ? 'mt-1 text-[11px] leading-snug' : 'mt-2 text-xs sm:text-base'
              }`}
            >
              Pilih simulasi Galaksi Bima Sakti 3D atau Tata Surya dengan fisika gravitasi
              N-Body nyata.
            </p>

            <div
              className={`grid ${
                isMobileUi && !isMobileLandscape
                  ? 'mt-4 grid-cols-1 gap-3'
                  : isMobileUi
                    ? 'mt-3 grid-cols-2 gap-3'
                    : 'mt-6 grid-cols-2 gap-4 sm:mt-8 sm:gap-6'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  spaceAudio.playModeSwitch();
                  setEnteredFromGalaxy(false);
                  setMode('milkyway');
                }}
                className={`group flex cursor-pointer items-start justify-between rounded-2xl border border-white/15 bg-[#0b1024]/90 text-left transition-all duration-200 hover:border-violet-400 hover:bg-[#16103a] hover:shadow-[0_0_32px_rgba(124,58,237,0.28)] ${
                  isMobileUi && !isMobileLandscape
                    ? 'min-h-[96px] flex-row items-center gap-3.5 p-3.5'
                    : isMobileUi
                      ? 'min-h-[112px] flex-col p-3.5'
                      : 'min-h-[160px] flex-col p-5 sm:min-h-[210px] sm:p-7'
                }`}
              >
                <span
                  className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300 transition-colors group-hover:bg-[#28018a] group-hover:text-white ${
                    isMobileUi ? 'h-10 w-10' : 'h-12 w-12'
                  }`}
                >
                  <Orbit className={isMobileUi ? 'h-5 w-5' : 'h-6 w-6'} strokeWidth={1.75} />
                </span>
                <div className={isMobileUi && !isMobileLandscape ? 'min-w-0 flex-1' : isMobileUi ? 'mt-2.5' : 'mt-4'}>
                  <h2
                    className={`font-[var(--font-display)] font-bold text-white ${
                      isMobileUi ? 'text-sm leading-tight' : 'text-base sm:text-xl'
                    }`}
                  >
                    Jelajahi Galaksi Bima Sakti
                  </h2>
                  <p
                    className={`leading-relaxed text-slate-300 ${
                      isMobileUi ? 'mt-1 text-[11px]' : 'mt-1.5 text-xs sm:text-sm'
                    }`}
                  >
                    Galaksi spiral 3D dengan ribuan bintang, zoom bebas, rotasi drag, dan
                    penanda posisi Matahari.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  spaceAudio.playModeSwitch();
                  setEnteredFromGalaxy(false);
                  setMode('solar');
                }}
                className={`group flex cursor-pointer items-start justify-between rounded-2xl border border-white/15 bg-[#0b1024]/90 text-left transition-all duration-200 hover:border-amber-400 hover:bg-[#1b1530] hover:shadow-[0_0_32px_rgba(245,158,11,0.22)] ${
                  isMobileUi && !isMobileLandscape
                    ? 'min-h-[96px] flex-row items-center gap-3.5 p-3.5'
                    : isMobileUi
                      ? 'min-h-[112px] flex-col p-3.5'
                      : 'min-h-[160px] flex-col p-5 sm:min-h-[210px] sm:p-7'
                }`}
              >
                <span
                  className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 transition-colors group-hover:bg-amber-500 group-hover:text-slate-950 ${
                    isMobileUi ? 'h-10 w-10' : 'h-12 w-12'
                  }`}
                >
                  <Sun className={isMobileUi ? 'h-5 w-5' : 'h-6 w-6'} strokeWidth={1.75} />
                </span>
                <div className={isMobileUi && !isMobileLandscape ? 'min-w-0 flex-1' : isMobileUi ? 'mt-2.5' : 'mt-4'}>
                  <h2
                    className={`font-[var(--font-display)] font-bold text-white ${
                      isMobileUi ? 'text-sm leading-tight' : 'text-base sm:text-xl'
                    }`}
                  >
                    Jelajahi Tata Surya
                  </h2>
                  <p
                    className={`leading-relaxed text-slate-300 ${
                      isMobileUi ? 'mt-1 text-[11px]' : 'mt-1.5 text-xs sm:text-sm'
                    }`}
                  >
                    8 planet mengorbit dengan gravitasi nyata. Tambah black hole, ledakkan
                    planet, tabrakan, dan kontrol waktu.
                  </p>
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
