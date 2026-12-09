import {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Camera,
  CheckCircle2,
  Compass,
  Crosshair,
  Eye,
  LogOut,
  Navigation,
  Pause,
  Play,
  Scan,
  Settings,
  X,
  Zap,
} from 'lucide-react';
import {type EchoesSettings, voidAudio} from './echoesSettings';
import {isBodyLandable} from './surfaceWorldData';
import {
  ALL_CELESTIAL_BODIES,
  getBodiesForSector,
  loadDiscoveredIds,
  saveDiscoveredId,
  type SectorId,
} from './solarSystemData';
import type {CameraViewMode, FlightInputState, FlightTelemetry} from './VoidFlightCanvas';
import {type MenuPanelType, VoidSystemsModal} from './VoidSystemsModal';

interface VoidFlightHudProps {
  missionMode: 'Free Roam' | 'Expedition';
  activeSector: SectorId;
  settings: EchoesSettings;
  selectedShipId: string;
  selectedLiveryId: string;
  shipYawOffsetDeg: number;
  cameraMode: CameraViewMode;
  isPhotoMode: boolean;
  isPaused: boolean;
  telemetry: FlightTelemetry | null;
  trafficAlert: string | null;
  inputRef: React.MutableRefObject<FlightInputState>;
  onCycleCamera: () => void;
  onTogglePhotoMode: () => void;
  onCapturePhoto: () => void;
  onSetPaused: (paused: boolean) => void;
  onWarpTo: (bodyId: string) => void;
  onSwitchSectorAndWarp: (sector: SectorId, bodyId: string) => void;
  onUpdateSettings: (next: EchoesSettings) => void;
  onSelectShip: (id: string) => void;
  onSelectLivery: (id: string) => void;
  onChangeYaw: (deg: number) => void;
  onLandOnSurface: (bodyId: string) => void;
  onReturnToMenu: () => void;
}

export function VoidFlightHud({
  missionMode,
  activeSector,
  settings,
  selectedShipId,
  selectedLiveryId,
  shipYawOffsetDeg,
  cameraMode,
  isPhotoMode,
  isPaused,
  telemetry,
  trafficAlert,
  inputRef,
  onCycleCamera,
  onTogglePhotoMode,
  onCapturePhoto,
  onSetPaused,
  onWarpTo,
  onSwitchSectorAndWarp,
  onUpdateSettings,
  onSelectShip,
  onSelectLivery,
  onChangeYaw,
  onLandOnSurface,
  onReturnToMenu,
}: VoidFlightHudProps) {
  const [showNavModal, setShowNavModal] = useState(false);
  const [navSectorTab, setNavSectorTab] = useState<SectorId>(activeSector);
  const [settingsPanel, setSettingsPanel] = useState<MenuPanelType>(null);
  const [cruiseActive, setCruiseActive] = useState(false);
  const [boostActive, setBoostActive] = useState(false);
  const [warpFlash, setWarpFlash] = useState(false);
  const [scanPulse, setScanPulse] = useState(false);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>(() => loadDiscoveredIds());
  const [discoveryToast, setDiscoveryToast] = useState<string | null>(null);
  const [hideTelemetryCard, setHideTelemetryCard] = useState(false);

  // Virtual Joystick direct DOM ref (60fps zero React re-renders!)
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);

  // Sync cruise & boost to flight inputRef
  useEffect(() => {
    inputRef.current.thrust = cruiseActive;
  }, [cruiseActive, inputRef]);

  useEffect(() => {
    inputRef.current.boost = boostActive;
  }, [boostActive, inputRef]);

  // PC Keyboard Flight Controls
  useEffect(() => {
    const keys = new Set<string>();
    const updateFromKeys = () => {
      let pitch = 0;
      let yaw = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) pitch -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) pitch += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) yaw -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) yaw += 1;
      if (joyPointerIdRef.current === null) {
        inputRef.current.pitch = pitch;
        inputRef.current.yaw = yaw;
      }
      inputRef.current.boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space');
      inputRef.current.reverse = keys.has('KeyR') || keys.has('KeyX');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (isPhotoMode) onTogglePhotoMode();
        else if (showNavModal) setShowNavModal(false);
        else onSetPaused(!isPaused);
        return;
      }
      if (e.code === 'KeyC') {
        onCycleCamera();
        return;
      }
      if (e.code === 'KeyP') {
        onTogglePhotoMode();
        return;
      }
      if (e.code === 'KeyF') {
        setCruiseActive((prev) => !prev);
        return;
      }
      keys.add(e.code);
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') && !e.repeat) {
        voidAudio.startBoost();
      }
      updateFromKeys();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') {
        voidAudio.stopBoost();
      }
      updateFromKeys();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [inputRef, isPaused, isPhotoMode, onCycleCamera, onSetPaused, onTogglePhotoMode, showNavModal]);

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

    const travel = settings.controls.joystickSize === 'xl' ? 38 : settings.controls.joystickSize === 'large' ? 32 : 26;
    if (joyKnobRef.current) joyKnobRef.current.style.transform = `translate(${dx * travel}px, ${dy * travel}px)`;
    // Apply 8% deadzone + smooth precision curve so slight thumb nudges don't jerk sharply
    const applyCurve = (v: number) => {
      const abs = Math.abs(v);
      if (abs < 0.08) return 0;
      const norm = (abs - 0.08) / 0.92;
      return Math.sign(v) * Math.pow(norm, 1.65);
    };
    inputRef.current.yaw = applyCurve(dx);
    inputRef.current.pitch = applyCurve(dy);
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    if (joyKnobRef.current) joyKnobRef.current.style.transform = "translate(0px, 0px)";
    inputRef.current.yaw = 0;
    inputRef.current.pitch = 0;
  };

  const handleScanNearest = () => {
    if (!telemetry?.canScan) return;
    const target = telemetry.nearestBody;
    voidAudio.playScanner();
    setScanPulse(true);
    window.setTimeout(() => setScanPulse(false), 900);

    if (!discoveredIds.includes(target.id)) {
      const updated = saveDiscoveredId(target.id);
      setDiscoveredIds(updated);
      window.setTimeout(() => voidAudio.playDiscovery(), 320);
      setDiscoveryToast(`CODEX UNLOCKED: ${target.name.toUpperCase()}`);
      window.setTimeout(() => setDiscoveryToast(null), 3600);
    }
  };

  const handleTriggerWarp = (bodyId: string) => {
    voidAudio.playWarp();
    setShowNavModal(false);
    setCruiseActive(false);
    setWarpFlash(true);
    onWarpTo(bodyId);
    window.setTimeout(() => setWarpFlash(false), 650);
  };

  const nearest = telemetry?.nearestBody;
  const isNearestScanned = nearest ? discoveredIds.includes(nearest.id) : false;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden text-white select-none">
      {/* Hyperdrive Warp Flash */}
      <AnimatePresence>
        {warpFlash && (
          <motion.div
            initial={{opacity: 0.9}}
            animate={{opacity: 0}}
            exit={{opacity: 0}}
            transition={{duration: 0.65}}
            className="pointer-events-none fixed inset-0 z-50 bg-sky-200/80"
          />
        )}
      </AnimatePresence>

      {/* Cockpit HUD Canopy Overlay */}
      {cameraMode === 'cockpit' && !isPhotoMode && settings.hud.showHud && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10">
          <div className="absolute inset-x-0 top-0 h-14 border-b border-sky-400/20 bg-gradient-to-b from-[#040914]/60 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-16 border-t border-sky-400/20 bg-gradient-to-t from-[#040914]/70 to-transparent" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-45">
            <Crosshair className="h-9 w-9 text-sky-300" strokeWidth={1.2} />
          </div>
        </div>
      )}

      {/* PHOTO MODE OVERLAY */}
      {isPhotoMode ? (
        <>
          <div className="absolute top-3 left-3 rounded-lg border border-white/15 bg-black/60 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] text-[#FFB020]">
            PHOTO MODE • DRAG OR PINCH TO FRAME SHOT
          </div>

          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                voidAudio.playShutter();
                onCapturePhoto();
              }}
              className="pointer-events-auto inline-flex cursor-pointer touch-manipulation items-center gap-2 rounded-xl bg-[#FFB020] px-5 py-2.5 text-xs font-bold text-[#14213D] shadow-lg hover:bg-amber-400"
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
              className="pointer-events-auto inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/25 bg-black/70 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15"
            >
              <X className="h-4 w-4" />
              <span>EXIT PHOTO</span>
            </button>
          </div>
        </>
      ) : (
        <>
          {/* TOP-LEFT: Mode & Telemetry Pill */}
          {settings.hud.showHud && (
            <div className="pointer-events-auto absolute top-3 left-3 z-20 flex flex-col gap-1.5 sm:top-4 sm:left-4">
              <div className="rounded-xl border border-white/12 bg-[#040914]/75 px-3 py-1.5">
                <p className="font-mono text-[9px] tracking-[0.12em] text-[#FFB020] uppercase">
                  {activeSector === 'exo' ? 'SECTOR 02' : 'SECTOR 01'} • {missionMode} • {selectedShipId.toUpperCase()}
                </p>
                <p className="mt-0.5 font-mono text-xs font-bold text-white tabular-nums">
                  {telemetry?.speedKms ?? 0} KM/S
                  <span className="ml-2 text-[10px] font-normal text-sky-300">
                    • {nearest?.name ?? 'Space'} ({telemetry?.distanceUnits ?? 0}u)
                  </span>
                </p>
              </div>

              {missionMode === 'Expedition' && (
                <div className="rounded-lg border border-sky-400/25 bg-[#040914]/75 px-2.5 py-1 font-mono text-[9px] text-sky-200">
                  EXPEDITION: {discoveredIds.length}/{ALL_CELESTIAL_BODIES.length} Scanned
                </div>
              )}
            </div>
          )}

          {/* TOP-RIGHT: Quick Action Bar */}
          <div className="pointer-events-auto absolute top-3 right-3 z-20 flex flex-wrap items-center gap-1.5 sm:top-4 sm:right-4">
            <button
              type="button"
              onClick={() => {
                voidAudio.playClick();
                setNavSectorTab(activeSector);
                setShowNavModal(true);
              }}
              className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-[#FFB020]/65 bg-[#040914]/85 px-3 py-2 font-mono text-[10px] font-semibold text-[#FFD074] hover:bg-[#FFB020] hover:text-[#14213D]"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>WARP / NAV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                voidAudio.playClick();
                onCycleCamera();
              }}
              className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/15 bg-[#040914]/80 px-2.5 py-2 font-mono text-[10px] text-white/85 hover:bg-white/15"
            >
              <Eye className="h-3.5 w-3.5 text-sky-400" />
              <span className="uppercase">{cameraMode === 'third-person' ? '3RD' : cameraMode}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                voidAudio.playClick();
                onTogglePhotoMode();
              }}
              aria-label="Photo Mode"
              className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/15 bg-[#040914]/80 px-2.5 py-2 font-mono text-[10px] text-white/85 hover:bg-white/15"
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PHOTO</span>
            </button>

            <button
              type="button"
              onClick={() => {
                voidAudio.playClick();
                onSetPaused(true);
              }}
              aria-label="Pause Game"
              className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-white/15 bg-[#040914]/80 px-2.5 py-2 font-mono text-[10px] text-white/85 hover:bg-white/15"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* NON-BLOCKING FLOATING ALERTS (Top-Center, never shifts buttons!) */}
          <div className="pointer-events-none absolute top-14 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1.5">
            {trafficAlert && (
              <motion.div
                initial={{opacity: 0, y: -6}}
                animate={{opacity: 1, y: 0}}
                className="flex items-center gap-2 rounded-lg border border-sky-400/45 bg-[#040914]/85 px-3 py-1 font-mono text-[9px] whitespace-nowrap text-sky-200 shadow-lg"
              >
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-sky-400" />
                <span>{trafficAlert}</span>
              </motion.div>
            )}
            {discoveryToast && (
              <motion.div
                initial={{opacity: 0, y: -6}}
                animate={{opacity: 1, y: 0}}
                className="flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-950/90 px-3 py-1 font-mono text-[10px] font-semibold whitespace-nowrap text-emerald-200 shadow-lg"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>{discoveryToast}</span>
              </motion.div>
            )}
          </div>

          {/* COMPACT SCANNER CARD (Locked Top-Right under buttons, never pushes Joystick!) */}
          {settings.hud.showPanels && telemetry?.canScan && nearest && !hideTelemetryCard && (
            <div className="pointer-events-auto absolute top-14 right-3 z-20 w-[200px] rounded-xl border border-sky-400/30 bg-[#040914]/85 p-2.5 shadow-xl sm:top-16 sm:right-4 sm:w-[225px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[8px] tracking-[0.1em] text-sky-300 uppercase">
                  SCANNER • {isNearestScanned ? 'SCANNED' : 'IN RANGE'}
                </span>
                <button
                  type="button"
                  onClick={() => setHideTelemetryCard(true)}
                  className="cursor-pointer touch-manipulation rounded px-1 font-mono text-[10px] text-white/60 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <h4 className="mt-0.5 truncate text-xs font-bold text-white">{nearest.name}</h4>
              {isNearestScanned ? (
                <div className="mt-1.5 space-y-0.5 border-t border-white/10 pt-1.5 font-mono text-[9px] text-white/80">
                  <p>Temp: {nearest.temperature}</p>
                  <p>Size: {nearest.sizeLabel}</p>
                  <p className="line-clamp-2 text-sky-200/80">{nearest.composition}</p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleScanNearest}
                  className={`mt-2 inline-flex w-full cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg py-1.5 font-mono text-[10px] font-bold transition ${
                    scanPulse
                      ? 'bg-sky-400 text-[#040914]'
                      : 'bg-[#FFB020] text-[#14213D] hover:bg-amber-400'
                  }`}
                >
                  <Scan className="h-3.5 w-3.5" />
                  <span>{scanPulse ? 'SCANNING...' : 'SCAN OBJECT'}</span>
                </button>
              )}
              {nearest.isWormhole ? (
                <button
                  type="button"
                  onClick={() => {
                    voidAudio.stopBoost();
                    voidAudio.playWarp();
                    setWarpFlash(true);
                    onSwitchSectorAndWarp(
                      activeSector === 'solar' ? 'exo' : 'solar',
                      activeSector === 'solar' ? 'elysia-prime' : 'earth',
                    );
                    window.setTimeout(() => setWarpFlash(false), 650);
                  }}
                  className="mt-1.5 inline-flex w-full cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-purple-400/70 bg-purple-500/25 py-1.5 font-mono text-[10px] font-bold text-purple-200 hover:bg-purple-500 hover:text-white"
                >
                  <span>ENTER WORMHOLE → {activeSector === 'solar' ? 'SECTOR 02' : 'SECTOR 01'}</span>
                </button>
              ) : isBodyLandable(nearest.id) ? (
                <button
                  type="button"
                  onClick={() => {
                    voidAudio.stopBoost();
                    voidAudio.playWarp();
                    onLandOnSurface(nearest.id);
                  }}
                  className="mt-1.5 inline-flex w-full cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/20 py-1.5 font-mono text-[10px] font-bold text-emerald-300 hover:bg-emerald-500 hover:text-[#04140E]"
                >
                  <span>LAND ON SURFACE</span>
                </button>
              ) : (
                <p className="mt-1.5 text-center font-mono text-[8px] text-white/45">
                  {nearest.id === 'earth' ? 'Protected Biosphere • Orbital Scan Only' : 'Orbital Scan Only (No Solid Surface)'}
                </p>
              )}
            </div>
          )}

          {/* BOTTOM-LEFT: Locked Virtual Joystick */}
          {settings.controls.touchJoystick ? (
            <div
              ref={joyBaseRef}
              onPointerDown={(e) => {
                joyPointerIdRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyPointerIdRef.current !== e.pointerId) return;
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (joyPointerIdRef.current !== e.pointerId) return;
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
                className="absolute h-10 w-10 rounded-full border border-[#FFB020]/80 bg-[#FFB020]/35 shadow-[0_0_15px_rgba(255,176,32,0.4)] will-change-transform"
              />
            </div>
          ) : (
            <div className="absolute bottom-3 left-3 z-20 rounded-lg bg-black/55 px-2.5 py-1 font-mono text-[10px] text-white/55">
              WASD Steer • R Reverse • F Cruise • Shift Boost
            </div>
          )}

          {/* BOTTOM-RIGHT: Locked Flight Controls (REV, BRAKE, CRUISE, BOOST) */}
          <div className="pointer-events-auto absolute right-3 bottom-3 z-20 flex items-end gap-1.5 sm:right-4 sm:bottom-4 sm:gap-2">
            <button
              type="button"
              onPointerDown={() => {
                setCruiseActive(false);
                inputRef.current.reverse = true;
              }}
              onPointerUp={() => {
                inputRef.current.reverse = false;
              }}
              onPointerCancel={() => {
                inputRef.current.reverse = false;
              }}
              className="flex h-12 w-12 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/20 bg-[#040914]/80 font-mono text-[10px] font-semibold text-white/85 active:border-amber-400 active:bg-amber-500/30 sm:w-14"
            >
              REV
            </button>

            <button
              type="button"
              onPointerDown={() => {
                setCruiseActive(false);
                inputRef.current.brake = true;
              }}
              onPointerUp={() => {
                inputRef.current.brake = false;
              }}
              onPointerCancel={() => {
                inputRef.current.brake = false;
              }}
              className="flex h-12 w-14 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/20 bg-[#040914]/80 font-mono text-[10px] font-semibold text-white/85 active:bg-rose-500/35"
            >
              BRAKE
            </button>

            <button
              type="button"
              onClick={() => {
                voidAudio.playClick();
                setCruiseActive((prev) => !prev);
              }}
              className={`flex h-12 w-16 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border font-mono text-[10px] font-bold transition ${
                cruiseActive
                  ? 'border-sky-400 bg-sky-500/35 text-sky-200'
                  : 'border-white/20 bg-[#040914]/80 text-white/85'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{cruiseActive ? 'CRUISE ON' : 'CRUISE'}</span>
            </button>

            <button
              type="button"
              onPointerDown={() => {
                voidAudio.startBoost();
                setBoostActive(true);
              }}
              onPointerUp={() => {
                voidAudio.stopBoost();
                setBoostActive(false);
              }}
              onPointerCancel={() => {
                voidAudio.stopBoost();
                setBoostActive(false);
              }}
              className={`flex h-14 w-16 cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border font-mono text-[10px] font-bold transition ${
                boostActive
                  ? 'border-[#FFB020] bg-[#FFB020] text-[#14213D] shadow-[0_0_24px_rgba(255,176,32,0.65)]'
                  : 'border-[#FFB020]/55 bg-[#040914]/85 text-[#FFD074]'
              }`}
            >
              <Zap className="h-4 w-4" />
              <span>BOOST</span>
            </button>
          </div>
        </>
      )}

      {/* NAVIGATION / WARP MENU MODAL */}
      <AnimatePresence>
        {showNavModal && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#02050D]/80 p-3"
            onClick={() => setShowNavModal(false)}
          >
            <div
              className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#081224]/95 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#FFB020] uppercase">
                    Hyperdrive Computer // Star Chart
                  </p>
                  <h3 className="text-lg font-bold text-white">Select Warp Destination</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    voidAudio.playClose();
                    setShowNavModal(false);
                  }}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex gap-2 border-b border-white/10 px-4 py-2.5">
                {[
                  {id: 'solar' as const, label: 'SECTOR 01: SOLAR SYSTEM'},
                  {id: 'exo' as const, label: 'SECTOR 02: DEEP SPACE EXOPLANETS'},
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      voidAudio.playClick();
                      setNavSectorTab(tab.id);
                    }}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 font-mono text-[10px] font-bold transition ${
                      navSectorTab === tab.id
                        ? 'bg-[#FFB020] text-[#14213D]'
                        : 'bg-white/5 text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 overflow-y-auto p-4 sm:grid-cols-2">
                {getBodiesForSector(navSectorTab).map((body) => {
                  const sameSector = navSectorTab === activeSector;
                  const dist = telemetry?.bodyDistances[body.id] ?? 0;
                  const scanned = discoveredIds.includes(body.id);
                  return (
                    <div
                      key={body.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">{body.name}</p>
                        <p className="font-mono text-[10px] text-white/55">
                          {body.distanceAU} • {sameSector ? `${dist}u away` : 'Wormhole Jump'}{' '}
                          {scanned && <span className="text-emerald-400">• SCANNED</span>}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (sameSector) {
                            handleTriggerWarp(body.id);
                          } else {
                            voidAudio.playWarp();
                            setShowNavModal(false);
                            setCruiseActive(false);
                            setWarpFlash(true);
                            onSwitchSectorAndWarp(navSectorTab, body.id);
                            window.setTimeout(() => setWarpFlash(false), 650);
                          }
                        }}
                        className="shrink-0 cursor-pointer rounded-lg bg-[#FFB020] px-3 py-1.5 font-mono text-[10px] font-bold text-[#14213D] hover:bg-amber-400"
                      >
                        {sameSector ? 'WARP' : 'JUMP'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PAUSE MENU MODAL (GDD 7.E) */}
      <AnimatePresence>
        {isPaused && !settingsPanel && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#02050D]/80 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#081224]/95 p-6 text-center shadow-2xl">
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#FFB020] uppercase">
                Flight Suspended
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
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FFB020] py-2.5 font-mono text-xs font-bold text-[#14213D] hover:bg-amber-400"
                >
                  <Play className="h-4 w-4" />
                  <span>RESUME FLIGHT</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    voidAudio.playClick();
                    setSettingsPanel('settings');
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 font-mono text-xs font-semibold text-white hover:bg-white/15"
                >
                  <Settings className="h-4 w-4" />
                  <span>SYSTEMS / SETTINGS</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    voidAudio.stopBoost();
                    voidAudio.playClose();
                    onReturnToMenu();
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/15 py-2.5 font-mono text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                >
                  <LogOut className="h-4 w-4" />
                  <span>RETURN TO MAIN MENU</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Systems / Settings inside Pause Menu */}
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
