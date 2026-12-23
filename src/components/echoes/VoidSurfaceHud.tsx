import {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Gauge,
  Zap,
  LogOut,
  Pause,
  Play,
  Rocket,
  Settings,
  User,
  X,
  Scan,
  Sparkles,
} from 'lucide-react';
import {type EchoesSettings, voidAudio} from './echoesSettings';
import {ALL_CELESTIAL_BODIES} from './solarSystemData';
import {CHARACTER_CATALOG, SURFACE_PROFILES} from './surfaceWorldData';
import type {SurfaceInputState} from './VoidSurfaceCanvas';
import {type MenuPanelType, VoidSystemsModal} from './VoidSystemsModal';

interface VoidSurfaceHudProps {
  bodyId: string;
  settings: EchoesSettings;
  selectedShipId: string;
  selectedLiveryId: string;
  shipYawOffsetDeg: number;
  selectedCharId: string;
  isPhotoMode: boolean;
  isPaused: boolean;
  coords: {x: number; z: number; alt: number; nearShip: boolean};
  inputRef: React.MutableRefObject<SurfaceInputState>;
  onCycleCharacter: () => void;
  onTogglePhotoMode: () => void;
  onCapturePhoto: () => void;
  onTriggerScan: () => void;
  onSummonBlackHole: () => void;
  onSetPaused: (paused: boolean) => void;
  onTakeOff: () => void;
  onUpdateSettings: (next: EchoesSettings) => void;
  onSelectShip: (id: string) => void;
  onSelectLivery: (id: string) => void;
  onChangeYaw: (deg: number) => void;
  onReturnToMenu: () => void;
}

export function VoidSurfaceHud({
  bodyId,
  settings,
  selectedShipId,
  selectedLiveryId,
  shipYawOffsetDeg,
  selectedCharId,
  isPhotoMode,
  isPaused,
  coords,
  inputRef,
  onCycleCharacter,
  onTogglePhotoMode,
  onCapturePhoto,
  onTriggerScan,
  onSummonBlackHole,
  onSetPaused,
  onTakeOff,
  onUpdateSettings,
  onSelectShip,
  onSelectLivery,
  onChangeYaw,
  onReturnToMenu,
}: VoidSurfaceHudProps) {
  const [jetpackOn, setJetpackOn] = useState(false);
  const [descendOn, setDescendOn] = useState(false);
  const [boostOn, setBoostOn] = useState(false);
  const SPEED_TIERS = [1, 3, 8, 18] as const;
  const [speedIdx, setSpeedIdx] = useState(0);
  const [settingsPanel, setSettingsPanel] = useState<MenuPanelType>(null);

  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyPtrRef = useRef<number | null>(null);

  useEffect(() => {
    inputRef.current.jetpack = jetpackOn;
  }, [jetpackOn, inputRef]);

  useEffect(() => {
    inputRef.current.descend = descendOn;
  }, [descendOn, inputRef]);

  useEffect(() => {
    inputRef.current.boostForward = boostOn;
  }, [boostOn, inputRef]);

  useEffect(() => {
    inputRef.current.speedMultiplier = SPEED_TIERS[speedIdx];
  }, [speedIdx, inputRef]);

  // PC Keyboard Walk & Jetpack
  useEffect(() => {
    const keys = new Set<string>();
    const syncKeys = () => {
      let mx = 0;
      let my = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
      if (joyPtrRef.current === null) {
        inputRef.current.moveX = mx;
        inputRef.current.moveY = my;
      }
      inputRef.current.sprint = false;
      inputRef.current.boostForward = keys.has('ShiftLeft') || keys.has('ShiftRight') || boostOn;
      inputRef.current.jetpack = keys.has('Space') || jetpackOn;
      inputRef.current.descend = keys.has('KeyQ') || keys.has('ControlLeft') || descendOn;
    };

    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (isPhotoMode) onTogglePhotoMode();
        else onSetPaused(!isPaused);
        return;
      }
      if (e.code === 'KeyP') {
        onTogglePhotoMode();
        return;
      }
      if (e.code === 'KeyG' && !e.repeat) {
        voidAudio.playWarp();
        onSummonBlackHole();
        return;
      }
      if (e.code === 'KeyV' && !e.repeat) {
        setSpeedIdx((prev) => (prev + 1) % 4);
        return;
      }
      if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) voidAudio.startBoost();
      keys.add(e.code);
      syncKeys();
    };
    const onUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') voidAudio.stopBoost();
      syncKeys();
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [inputRef, isPaused, isPhotoMode, jetpackOn, onSetPaused, onSummonBlackHole, onTogglePhotoMode]);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;

    let dx = (clientX - cx) / maxR;
    let dy = (clientY - cy) / maxR;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }

    const travel =
      settings.controls.joystickSize === 'xl'
        ? 38
        : settings.controls.joystickSize === 'large'
          ? 32
          : 26;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate(${dx * travel}px, ${dy * travel}px)`;
    }

    const dead = 0.08;
    inputRef.current.moveX = Math.abs(dx) < dead ? 0 : dx;
    inputRef.current.moveY = Math.abs(dy) < dead ? 0 : dy;
  };

  const resetJoystick = () => {
    joyPtrRef.current = null;
    if (joyKnobRef.current) joyKnobRef.current.style.transform = 'translate(0px, 0px)';
    inputRef.current.moveX = 0;
    inputRef.current.moveY = 0;
  };

  const body = ALL_CELESTIAL_BODIES.find((b) => b.id === bodyId);
  const profile = SURFACE_PROFILES[bodyId] ?? SURFACE_PROFILES.moon;
  const charDef = CHARACTER_CATALOG.find((c) => c.id === selectedCharId) ?? CHARACTER_CATALOG[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden text-white select-none">
      {isPhotoMode ? (
        <>
          <div className="absolute top-3 left-3 rounded-lg border border-white/15 bg-black/60 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] text-[#FFB020]">
            SURFACE PHOTO MODE • DRAG OR PINCH TO FRAME
          </div>
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                voidAudio.playShutter();
                onCapturePhoto();
              }}
              className="pointer-events-auto inline-flex cursor-pointer touch-manipulation items-center gap-2 rounded-xl bg-[#FFB020] px-5 py-2.5 text-xs font-bold text-[#14213D] shadow-lg"
            >
              <Camera className="h-4 w-4" />
              <span>CAPTURE PHOTO (PNG)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                voidAudio.playClose();
                onTogglePhotoMode();
              }}
              className="pointer-events-auto inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/25 bg-black/70 px-4 py-2.5 text-xs font-semibold text-white"
            >
              <X className="h-4 w-4" />
              <span>EXIT PHOTO</span>
            </button>
          </div>
        </>
      ) : (
        <>
          {/* TOP-LEFT: Surface Telemetry */}
          {settings.hud.showHud && (
            <div className="pointer-events-auto absolute top-3 left-3 z-20 sm:top-4 sm:left-4">
              <div className="rounded-xl border border-white/12 bg-[#040914]/75 px-3 py-1.5">
                <p className="font-mono text-[9px] tracking-[0.12em] text-emerald-400 uppercase">
                  SURFACE EVA • {body?.name ?? bodyId}
                </p>
                <p className="mt-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                  {charDef.name}
                  <span className="ml-2 text-[10px] font-normal text-sky-300">
                    • {profile.gravityG}G • ALT {coords.alt}m
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* TOP-RIGHT: Avatar Switch, Photo, Take Off, Pause */}
          <div className="pointer-events-auto absolute top-3 right-3 z-20 flex flex-wrap items-center gap-1.5 sm:top-4 sm:right-4">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#040914]/80 px-2.5 py-2 font-mono text-[10px] text-white/90">
              <User className="h-3.5 w-3.5 text-sky-400" />
              <span>{charDef.name.toUpperCase()}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                voidAudio.stopBoost();
                voidAudio.playWarp();
                onTakeOff();
              }}
              className={`inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-[10px] font-bold transition ${
                coords.nearShip
                  ? 'border-emerald-400 bg-emerald-500 text-[#04140E] shadow-[0_0_18px_rgba(16,185,129,0.55)]'
                  : 'border-[#FFB020]/60 bg-[#040914]/85 text-[#FFD074] hover:bg-[#FFB020] hover:text-[#14213D]'
              }`}
            >
              <Rocket className="h-3.5 w-3.5" />
              <span>{coords.nearShip ? 'BOARD & TAKE OFF' : 'TAKE OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                voidAudio.playClick();
                onTogglePhotoMode();
              }}
              aria-label="Photo Mode"
              className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/15 bg-[#040914]/80 px-2.5 py-2 font-mono text-[10px] text-white/85"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                voidAudio.stopBoost();
                voidAudio.playClick();
                onSetPaused(true);
              }}
              aria-label="Pause"
              className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/15 bg-[#040914]/80 px-2.5 py-2 font-mono text-[10px] text-white/85"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* BOTTOM-LEFT: Virtual Walk Joystick */}
          {settings.controls.touchJoystick ? (
            <div
              ref={joyBaseRef}
              onPointerDown={(e) => {
                joyPtrRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyPtrRef.current !== e.pointerId) return;
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (joyPtrRef.current !== e.pointerId) return;
                e.currentTarget.releasePointerCapture(e.pointerId);
                resetJoystick();
              }}
              onPointerCancel={resetJoystick}
              className={`pointer-events-auto absolute bottom-3 left-3 z-20 flex touch-none items-center justify-center rounded-full border border-white/25 bg-[#040914]/65 sm:bottom-4 sm:left-4 ${
                settings.controls.joystickSize === 'xl'
                  ? 'h-32 w-32'
                  : settings.controls.joystickSize === 'large'
                    ? 'h-28 w-28'
                    : 'h-24 w-24'
              }`}
            >
              <div className="h-10 w-10 rounded-full border border-white/10" />
              <div
                ref={joyKnobRef}
                className="absolute h-10 w-10 rounded-full border border-emerald-400/80 bg-emerald-400/35 shadow-[0_0_15px_rgba(52,211,153,0.4)] will-change-transform"
              />
            </div>
          ) : (
            <div className="absolute bottom-3 left-3 z-20 rounded-lg bg-black/55 px-2.5 py-1 font-mono text-[10px] text-white/55">
              WASD Walk • Space Jetpack
            </div>
          )}

          {/* BOTTOM-RIGHT: Speed Tier, Powers, Boost Glide, Down & Up Jetpack */}
          <div className="pointer-events-auto absolute right-3 bottom-3 z-20 flex flex-col items-end gap-1.5 sm:right-4 sm:bottom-4">
            {/* Top sub-row: Speed Tier Switcher + Void + Scan */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  voidAudio.playClick();
                  setSpeedIdx((prev) => (prev + 1) % 4);
                }}
                className="flex h-10 cursor-pointer touch-manipulation items-center gap-1 rounded-xl border border-amber-400/55 bg-[#040914]/85 px-2.5 font-mono text-[10px] font-bold text-[#FFD074] active:bg-amber-400 active:text-[#14213D]"
              >
                <Gauge className="h-3.5 w-3.5" />
                <span>{SPEED_TIERS[speedIdx]}X</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  voidAudio.playWarp();
                  onSummonBlackHole();
                }}
                className="flex h-10 w-13 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border border-purple-400/60 bg-[#0D081D]/85 font-mono text-[8px] font-bold text-purple-300 shadow-[0_0_14px_rgba(168,85,247,0.3)] active:bg-purple-500 active:text-white"
              >
                <Sparkles className="h-3 w-3" />
                <span>VOID</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  voidAudio.playScanner();
                  onTriggerScan();
                }}
                className="flex h-10 w-13 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border border-sky-400/55 bg-[#040914]/85 font-mono text-[8px] font-bold text-sky-300 active:bg-sky-400 active:text-[#04101C]"
              >
                <Scan className="h-3 w-3" />
                <span>SCAN</span>
              </button>
            </div>

            {/* Bottom main flight row: BOOST GLIDE, DOWN, & UP JETPACK */}
            <div className="flex items-end gap-1.5">
              <button
                type="button"
                onPointerDown={() => {
                  voidAudio.startBoost();
                  setBoostOn(true);
                }}
                onPointerUp={() => {
                  voidAudio.stopBoost();
                  setBoostOn(false);
                }}
                onPointerCancel={() => {
                  voidAudio.stopBoost();
                  setBoostOn(false);
                }}
                className={`flex h-12 w-16 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border font-mono text-[9px] font-bold transition ${
                  boostOn
                    ? 'border-[#FFB020] bg-[#FFB020] text-[#14213D] shadow-[0_0_20px_rgba(255,176,32,0.6)]'
                    : 'border-[#FFB020]/55 bg-[#040914]/85 text-[#FFD074]'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>BOOST</span>
              </button>

              <button
                type="button"
                onPointerDown={() => setDescendOn(true)}
                onPointerUp={() => setDescendOn(false)}
                onPointerCancel={() => setDescendOn(false)}
                className={`flex h-12 w-13 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border font-mono text-[9px] font-bold transition ${
                  descendOn
                    ? 'border-sky-400 bg-sky-400 text-[#04101C]'
                    : 'border-white/25 bg-[#040914]/85 text-white/85'
                }`}
              >
                <ArrowDown className="h-3.5 w-3.5" />
                <span>DOWN</span>
              </button>

              <button
                type="button"
                onPointerDown={() => {
                  voidAudio.startBoost();
                  setJetpackOn(true);
                }}
                onPointerUp={() => {
                  voidAudio.stopBoost();
                  setJetpackOn(false);
                }}
                onPointerCancel={() => {
                  voidAudio.stopBoost();
                  setJetpackOn(false);
                }}
                className={`flex h-14 w-16 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border font-mono text-[9px] font-bold transition ${
                  jetpackOn
                    ? 'border-emerald-400 bg-emerald-400 text-[#04140E] shadow-[0_0_24px_rgba(52,211,153,0.65)]'
                    : 'border-emerald-400/55 bg-[#040914]/85 text-emerald-300'
                }`}
              >
                <ArrowUp className="h-4 w-4" />
                <span>UP</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* PAUSE MENU */}
      <AnimatePresence>
        {isPaused && !settingsPanel && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#02050D]/80 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#081224]/95 p-6 text-center shadow-2xl">
              <p className="font-mono text-[10px] tracking-[0.18em] text-emerald-400 uppercase">
                Surface EVA Paused
              </p>
              <h3 className="mt-1 font-[var(--font-display)] text-2xl font-bold text-white">
                PAUSE MENU
              </h3>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    voidAudio.playClick();
                    onSetPaused(false);
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FFB020] py-2.5 font-mono text-xs font-bold text-[#14213D]"
                >
                  <Play className="h-4 w-4" />
                  <span>RESUME EVA</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    voidAudio.playWarp();
                    onTakeOff();
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 py-2.5 font-mono text-xs font-semibold text-emerald-200"
                >
                  <Rocket className="h-4 w-4" />
                  <span>TAKE OFF TO ORBIT</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    voidAudio.playClick();
                    setSettingsPanel('settings');
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 font-mono text-xs font-semibold text-white"
                >
                  <Settings className="h-4 w-4" />
                  <span>SYSTEMS / SETTINGS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    voidAudio.playClose();
                    onReturnToMenu();
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/15 py-2.5 font-mono text-xs font-semibold text-rose-200"
                >
                  <LogOut className="h-4 w-4" />
                  <span>RETURN TO MAIN MENU</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <VoidSystemsModal
        panel={settingsPanel}
        settings={settings}
        selectedShipId={selectedShipId}
        selectedLiveryId={selectedLiveryId}
        shipYawOffsetDeg={shipYawOffsetDeg}
        onSelectShip={onSelectShip}
        onSelectLivery={onSelectLivery}
        onChangeYaw={onChangeYaw}
        onUpdateSettings={onUpdateSettings}
        onSelectMode={() => setSettingsPanel(null)}
        onClose={() => setSettingsPanel(null)}
      />
    </div>
  );
}
