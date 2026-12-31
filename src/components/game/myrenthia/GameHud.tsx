import {useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  Backpack,
  BedDouble,
  Beer,
  Calendar,
  ChevronRight,
  CloudFog,
  CloudRain,
  Coins,
  Crosshair,
  Crown,
  DoorOpen,
  Flag,
  Flame,
  Footprints,
  Gift,
  Hammer,
  Heart,
  Home,
  Lock,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  Moon,
  Navigation,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  Skull,
  Sparkles,
  Store,
  Sun,
  Swords,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ARMOR_MAX_LEVEL,
  DIPLOMACY_GIFT_COST,
  FESTIVAL_SCHEDULE,
  GATE_REPAIR_AMOUNT,
  GATE_REPAIR_COST,
  GROWTH_BUILDINGS,
  HOSPITAL_MEDICINE_COST,
  INN_STAY_COST,
  MAP_LOCATIONS,
  MARKET_ELIXIR_COST,
  MARKET_STONE_COST,
  MARKET_TIMBER_COST,
  MARKET_TONIC_COST,
  QUIVER_MAX_LEVEL,
  RIVAL_KINGDOMS,
  RIVAL_ORDER,
  TAVERN_DRINK_COST,
  TOWN_OBSTACLES,
  WAVE_MUTATORS,
  WAVE_MUTATOR_ORDER,
  WEAPONS,
  WEAPON_ORDER,
  WEATHER_EFFECTS,
  WEATHER_ORDER,
  getArmorUpgradeCost,
  getMaxAmmo,
  getPlayerMaxHp,
  getQuiverUpgradeCost,
  getUpgradeCost,
  getWeaponDamage,
} from './constants';
import {INTERIOR_SPECS} from './interiors';
import {MyrenthiaCrest} from './MyrenthiaCrest';
import type {MyrenthiaEngine} from './MyrenthiaEngine';
import {playMenuPress} from './uiAudio';
import type {
  ActiveLandmark,
  MapLocationId,
  MyrenthiaHudSnapshot,
  MyrenthiaLaunchMode,
  Season,
  WaveMutatorId,
  WeaponId,
  WeatherState,
} from './types';

const DEV_UNLOCK_KEY = 'myrenthia-dev-unlock';
const DEV_SEASONS: readonly Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
const DEV_TIERS = [1, 2, 3, 4, 5, 6, 7] as const;

interface GameHudProps {
  hud: MyrenthiaHudSnapshot;
  launchMode: MyrenthiaLaunchMode;
  engineRef: React.RefObject<MyrenthiaEngine | null>;
  onReturnToMenu: () => void;
  onExit: () => void;
}

const LANDMARK_META: Record<
  Exclude<ActiveLandmark, 'none'>,
  {label: string; actionLabel?: string; sub: string}
> = {
  blacksmith: {label: 'Blacksmith', sub: 'Buy, upgrade weapons & repair gate'},
  tavern: {label: 'Tavern & Bar', sub: 'Warm ale & supper (+15 HP)'},
  inn: {label: "Traveler's Inn", sub: 'Private room until dawn (+35 HP)'},
  home: {label: 'Guard House Bed', sub: 'Sleep, save progress, or checkpoint'},
  hospital: {label: 'Royal Infirmary', sub: 'Doctor & full healing medicine'},
  market: {label: 'Market Stall', actionLabel: 'Shop', sub: 'Travel tonics & repair timber'},
  keep: {label: "Lord's Keep", sub: 'Realm overview & garrison status'},
  noticeboard: {label: 'Noticeboard', sub: 'Scheduled festivals'},
  guard: {label: 'Watch Guard', sub: 'Gate report & patrol briefing'},
};

const SHELL_ROTATED_QUERY = '(orientation: portrait) and (max-width: 900px)';

function isShellRotated(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(SHELL_ROTATED_QUERY).matches;
}

/** Converts viewport clientX/clientY deltas into .myrenthia-landscape-shell local axes. */
function toShellDelta(dx: number, dy: number): {x: number; y: number} {
  if (isShellRotated()) {
    return {x: dy, y: -dx};
  }
  return {x: dx, y: dy};
}

const MOBILE_SHORT_LABEL: Record<Exclude<ActiveLandmark, 'none'>, string> = {
  blacksmith: 'Forge',
  tavern: 'Tavern',
  inn: 'Inn',
  home: 'Bed',
  hospital: 'Doctor',
  market: 'Shop',
  keep: 'Steward',
  noticeboard: 'Board',
  guard: 'Talk',
};

function formatWaveTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mm = Math.floor(safe / 60);
  const ss = safe % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function GameHud({hud, launchMode, engineRef, onReturnToMenu, onExit}: GameHudProps) {
  const prefersReducedMotion = useReducedMotion();
  const [touchMode, setTouchMode] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [keepTab, setKeepTab] = useState<'ledger' | 'kingdoms'>('ledger');
  const [stick, setStick] = useState({x: 0, y: 0});
  const [joySprinting, setJoySprinting] = useState(false);
  const [firingHeld, setFiringHeld] = useState(false);
  const joyPointer = useRef<number | null>(null);
  const lookPointer = useRef<{id: number; x: number; y: number; startX: number; startY: number; moved: boolean} | null>(null);
  const camDragPointer = useRef<{id: number; x: number; y: number} | null>(null);
  const firePointer = useRef<number | null>(null);
  const fireInterval = useRef<number | null>(null);

  // Hidden developer drawer state (ZERO visible trigger buttons anywhere in normal HUD)
  const [devDrawerOpen, setDevDrawerOpen] = useState(false);
  const [devGoldInput, setDevGoldInput] = useState('2500');
  const [devResetConfirm, setDevResetConfirm] = useState(false);
  const [devUnlocked, setDevUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return Boolean(import.meta.env.DEV) || window.localStorage.getItem(DEV_UNLOCK_KEY) === '1';
    } catch {
      return Boolean(import.meta.env.DEV);
    }
  });
  const devKeyBuffer = useRef('');
  const devTapTimes = useRef<number[]>([]);
  const pauseLongPressTimer = useRef<number | null>(null);
  const pauseLongPressTriggered = useRef(false);

  const unlockAndOpenDevDrawer = () => {
    setDevUnlocked(true);
    setDevDrawerOpen(true);
    setDevResetConfirm(false);
    try {
      window.localStorage.setItem(DEV_UNLOCK_KEY, '1');
    } catch {
      // Ignore storage errors cleanly.
    }
  };

  const lockDevDrawer = () => {
    setDevDrawerOpen(false);
    setDevResetConfirm(false);
    setDevUnlocked(Boolean(import.meta.env.DEV));
    try {
      window.localStorage.removeItem(DEV_UNLOCK_KEY);
    } catch {
      // Ignore storage errors cleanly.
    }
  };

  const registerDevClockTap = () => {
    if (hud.introPhase !== 'gameplay') return;
    const now = Date.now();
    const recent = devTapTimes.current.filter((t) => now - t <= 2000);
    recent.push(now);
    devTapTimes.current = recent;
    if (recent.length >= 5) {
      devTapTimes.current = [];
      unlockAndOpenDevDrawer();
    }
  };

  const clearPauseLongPress = () => {
    if (pauseLongPressTimer.current !== null) {
      window.clearTimeout(pauseLongPressTimer.current);
      pauseLongPressTimer.current = null;
    }
  };

  const startPauseLongPress = () => {
    clearPauseLongPress();
    pauseLongPressTriggered.current = false;
    pauseLongPressTimer.current = window.setTimeout(() => {
      pauseLongPressTimer.current = null;
      pauseLongPressTriggered.current = true;
      unlockAndOpenDevDrawer();
    }, 2500);
  };

  const isCombat = hud.threatPhase === 'combat';
  const isWarning = hud.threatPhase === 'warning';
  const isNight = hud.timePeriod === 'Night' || hud.timePeriod === 'Dusk';

  const stopAutoFire = () => {
    firePointer.current = null;
    if (fireInterval.current !== null) {
      window.clearInterval(fireInterval.current);
      fireInterval.current = null;
    }
    setFiringHeld(false);
  };

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse), (max-width: 960px)');
    const sync = () => {
      const coarse = media.matches || navigator.maxTouchPoints > 0;
      setTouchMode(coarse);
      engineRef.current?.setTouchDevice(coarse);
    };
    sync();
    media.addEventListener('change', sync);
    const onTouchPointer = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') {
        setTouchMode(true);
        engineRef.current?.setTouchDevice(true);
      }
    };
    window.addEventListener('pointerdown', onTouchPointer, {passive: true});
    return () => {
      media.removeEventListener('change', sync);
      window.removeEventListener('pointerdown', onTouchPointer);
    };
  }, [engineRef]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);

      if (e.key === 'Escape' && devDrawerOpen) {
        e.preventDefault();
        setDevDrawerOpen(false);
        setDevResetConfirm(false);
        return;
      }

      if (e.key === 'Escape' && mapOpen) {
        e.preventDefault();
        setMapOpen(false);
        return;
      }

      if (e.shiftKey && e.key === 'F9' && hud.introPhase === 'gameplay') {
        e.preventDefault();
        if (devDrawerOpen) {
          setDevDrawerOpen(false);
          setDevResetConfirm(false);
        } else {
          unlockAndOpenDevDrawer();
        }
        return;
      }

      if (!inInput && hud.introPhase === 'gameplay' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const allowTyped = hud.paused || hud.openLandmark === 'none';
        if (allowTyped && e.key.length === 1) {
          const next = (devKeyBuffer.current + e.key.toLowerCase()).slice(-6);
          devKeyBuffer.current = next;
          if (next === 'myrdev') {
            devKeyBuffer.current = '';
            unlockAndOpenDevDrawer();
            return;
          }
        }
      }

      if (
        !inInput &&
        e.key.toLowerCase() === 'm' &&
        hud.introPhase === 'gameplay' &&
        hud.threatPhase !== 'combat' &&
        !hud.paused
      ) {
        setMapOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.introPhase, hud.threatPhase, hud.paused, hud.openLandmark, devDrawerOpen, mapOpen]);

  useEffect(() => {
    if (hud.threatPhase === 'combat') {
      setMapOpen(false);
    }
  }, [hud.threatPhase]);

  // Reset active touch gestures whenever overlays open or mode switches so controls never get stuck
  useEffect(() => {
    joyPointer.current = null;
    camDragPointer.current = null;
    lookPointer.current = null;
    setStick({x: 0, y: 0});
    setJoySprinting(false);
    stopAutoFire();
    engineRef.current?.setTouchMove(0, 0);
    engineRef.current?.endCameraOrbit();
  }, [
    engineRef,
    hud.threatPhase,
    hud.openLandmark,
    hud.inventoryOpen,
    hud.paused,
    hud.sleeping,
    hud.respawning,
    hud.gameOver,
  ]);

  useEffect(() => {
    return () => {
      if (fireInterval.current !== null) {
        window.clearInterval(fireInterval.current);
      }
      if (pauseLongPressTimer.current !== null) {
        window.clearTimeout(pauseLongPressTimer.current);
      }
    };
  }, []);

  const selId: WeaponId = hud.selectedWeapon;
  const selSpec = WEAPONS[selId];
  const selLevel = hud.weaponLevels[selId];
  const isMax = selLevel >= selSpec.maxLevel;
  const upgradeCost = getUpgradeCost(selId, selLevel);
  const canUpgrade = !isMax && hud.gold >= upgradeCost;
  const canRepair = hud.gold >= GATE_REPAIR_COST && hud.gateHp < hud.gateMaxHp;
  const gatePct = Math.max(0, Math.min(100, (hud.gateHp / Math.max(1, hud.gateMaxHp)) * 100));
  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100));
  const isHurt = hud.playerHp < hud.playerMaxHp;
  const armorMaxed = hud.armorLevel >= ARMOR_MAX_LEVEL;
  const armorCost = getArmorUpgradeCost(hud.armorLevel);
  const canUpgradeArmor = !armorMaxed && hud.gold >= armorCost;
  const quiverMaxed = hud.quiverLevel >= QUIVER_MAX_LEVEL;
  const quiverCost = getQuiverUpgradeCost(hud.quiverLevel);
  const canUpgradeQuiver = !quiverMaxed && hud.gold >= quiverCost;
  const activeRivalSpec = hud.activeRivalId ? RIVAL_KINGDOMS[hud.activeRivalId] : null;

  const waveRemainingSec = Math.max(0, hud.waveDurationSec - hud.waveElapsedSec);
  const waveTimePct =
    hud.waveDurationSec > 0
      ? Math.max(0, Math.min(100, (waveRemainingSec / hud.waveDurationSec) * 100))
      : 0;

  const moveJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = rect.width * 0.36;
    const rawDx = (event.clientX - (rect.left + rect.width / 2)) / radius;
    const rawDy = (event.clientY - (rect.top + rect.height / 2)) / radius;
    const mapped = toShellDelta(rawDx, rawDy);
    let x = mapped.x;
    let y = mapped.y;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    setStick({x: x * 28, y: y * 28});
    const sprintActive = -y > 0.72 && Math.hypot(x, -y) > 0.85;
    setJoySprinting(sprintActive);
    // X steers left/right; -Y walks forward (up on stick)
    engineRef.current?.setTouchMove(x, -y);
  };

  const startJoy = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    joyPointer.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Fallback when pointer capture unavailable.
    }
    moveJoystick(event);
  };

  const endJoy = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointer.current !== event.pointerId) return;
    joyPointer.current = null;
    setStick({x: 0, y: 0});
    setJoySprinting(false);
    engineRef.current?.setTouchMove(0, 0);
  };

  const startAimDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId === firePointer.current) return;
    lookPointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Fallback when pointer capture unavailable.
    }
  };

  const moveAimDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!lookPointer.current || lookPointer.current.id !== event.pointerId) return;
    const totalMove = Math.hypot(
      event.clientX - lookPointer.current.startX,
      event.clientY - lookPointer.current.startY,
    );
    const delta = toShellDelta(
      event.clientX - lookPointer.current.x,
      event.clientY - lookPointer.current.y,
    );
    lookPointer.current = {
      ...lookPointer.current,
      x: event.clientX,
      y: event.clientY,
      moved: lookPointer.current.moved || totalMove > 9,
    };
    engineRef.current?.lookTouch(delta.x, delta.y);
  };

  const endAimDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!lookPointer.current || lookPointer.current.id !== event.pointerId) return;
    const wasTap = !lookPointer.current.moved && event.type === 'pointerup';
    lookPointer.current = null;
    if (wasTap && !hud.paused && !hud.gameOver) {
      engineRef.current?.fireWeapon();
    }
  };

  // Dedicated Peace Mode camera orbit drag (completely separate from joystick!)
  const startCamDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId === joyPointer.current) return;
    camDragPointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Fallback when pointer capture unavailable.
    }
    engineRef.current?.beginCameraOrbit();
  };

  const moveCamDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!camDragPointer.current || camDragPointer.current.id !== event.pointerId) return;
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      camDragPointer.current = null;
      engineRef.current?.endCameraOrbit();
      return;
    }
    const delta = toShellDelta(
      event.clientX - camDragPointer.current.x,
      event.clientY - camDragPointer.current.y,
    );
    camDragPointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
    engineRef.current?.orbitCameraTouch(delta.x, delta.y);
  };

  const endCamDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (camDragPointer.current?.id === event.pointerId) {
      camDragPointer.current = null;
      engineRef.current?.endCameraOrbit();
    }
  };

  const startAutoFire = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    stopAutoFire();
    firePointer.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Fallback when pointer capture unavailable.
    }
    setFiringHeld(true);
    engineRef.current?.fireWeapon();
    fireInterval.current = window.setInterval(() => {
      engineRef.current?.fireWeapon();
    }, 95);
  };

  const endAutoFire = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (firePointer.current === event.pointerId) {
      stopAutoFire();
    }
  };

  const handleSelectWaypoint = (id: MapLocationId) => {
    playMenuPress();
    if (hud.activeWaypoint === id) {
      engineRef.current?.clearWaypoint();
    } else {
      engineRef.current?.setWaypoint(id);
    }
  };

  const activeWaypointSpec = hud.activeWaypoint
    ? MAP_LOCATIONS.find((l) => l.id === hud.activeWaypoint) ?? null
    : null;

  // SVG minimap coordinate projection matching exact Babylon.js handedness:
  // Facing Keep (-Z) = UP; turning Right (D, -X) = RIGHT; Blacksmith (+X) = LEFT; Gate (+Z) = DOWN
  const mapPlayerX = -hud.playerX;
  const mapPlayerY = hud.playerZ;
  const playerDeg =
    (Math.atan2(-Math.sin(hud.playerYaw), -Math.cos(hud.playerYaw)) * 180) / Math.PI;
  const mapMinX = -hud.boundsHalfW - 4;
  const mapMinY = hud.boundsMinZ - 3.5;
  const mapViewW = hud.boundsHalfW * 2 + 8;
  const mapViewH = 38.5 - hud.boundsMinZ;
  const activeGrowthBuildings = GROWTH_BUILDINGS.filter((b) => b.minTier <= hud.castleTier);

  const openLandmarkMeta = hud.openLandmark !== 'none' ? LANDMARK_META[hud.openLandmark] : null;
  const isBottomDialogue =
    hud.openLandmark === 'guard' || hud.openLandmark === 'tavern' || hud.openLandmark === 'inn';
  const nearbyMeta = hud.nearbyLandmark !== 'none' ? LANDMARK_META[hud.nearbyLandmark] : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* WebGL Error */}
      {hud.webglError && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-[#080B0F]/95 p-6">
          <div className="w-full max-w-md border border-[#C9A052]/35 bg-[#111720] p-6 text-center">
            <h2 className="myrenthia-title-gold text-xl font-bold tracking-[0.08em]">
              Renderer Unavailable
            </h2>
            <p className="mt-2 text-sm text-[#CDD4DA]">{hud.webglError}</p>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="myrenthia-btn-gold mt-5 inline-flex min-h-[42px] cursor-pointer items-center gap-2 px-5 py-2 text-xs font-bold"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Menu</span>
            </button>
          </div>
        </div>
      )}

      {/* AUTOMATIC REAL-TIME DAWN INTRO TITLE (no button; tap screen to skip ahead) */}
      <AnimatePresence>
        {hud.introPhase !== 'gameplay' && !hud.webglError && (
          <motion.div
            key="intro-title"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: hud.introPhase === 'intro' ? 1 : 0}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: 0.75, ease: [0.22, 1, 0.36, 1]}}
            onPointerDown={() => {
              if (hud.introPhase === 'intro') {
                engineRef.current?.skipIntro();
              }
            }}
            className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-[#06090D]/42 via-transparent to-[#06090D]/62 px-6 text-center"
          >
            <div className="flex flex-col items-center">
              <MyrenthiaCrest className="h-14 w-14 drop-shadow-[0_10px_28px_rgba(0,0,0,0.8)] sm:h-20 sm:w-20" />
              <h1 className="myrenthia-title-gold mt-3 text-[clamp(2.4rem,7.2vw,5.4rem)] font-bold leading-none tracking-[0.26em] drop-shadow-[0_10px_26px_rgba(0,0,0,0.9)]">
                MYRENTHIA
              </h1>
              <div className="myrenthia-ornament-rule mt-3 w-52 max-w-full sm:w-72" aria-hidden="true">
                <span className="myrenthia-diamond" />
              </div>
              <p className="mt-2.5 text-xs italic tracking-[0.06em] text-[#ECE4D2]/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-sm">
                {launchMode === 'load'
                  ? `Year ${hud.year} · ${hud.season} Day ${hud.dayOfMonth} · ${hud.castleName}`
                  : 'Dawn over the Realm'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Red Damage Vignette Flash when enemy projectiles hit the player */}
      {hud.damageFlash > 0.02 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-25"
          style={{
            opacity: Math.min(1, hud.damageFlash) * 0.45,
            background:
              'radial-gradient(circle at center, transparent 36%, rgba(185, 24, 24, 0.85) 100%)',
          }}
        />
      )}

      {/* Sleep / Overnight transition */}
      <AnimatePresence>
        {hud.sleeping && (
          <motion.div
            key="sleeping-veil"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.35}}
            className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#070A0E]/96 text-center"
          >
            <Moon className="h-7 w-7 text-[#E5C17A]" aria-hidden="true" />
            <p className="myrenthia-title-gold mt-3 text-lg font-bold tracking-[0.14em]">
              {hud.sleepLabel ?? 'Resting…'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Player Death & Respawn Veil */}
      <AnimatePresence>
        {hud.respawning && (
          <motion.div
            key="respawning-veil"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.38}}
            className="pointer-events-auto absolute inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#1A0808]/96 via-[#120607]/98 to-[#090405]/98 px-6 text-center"
          >
            <Skull className="h-9 w-9 text-[#E06868]" aria-hidden="true" />
            <h2 className="myrenthia-title-gold mt-3 text-2xl font-bold tracking-[0.14em]">
              You Have Fallen
            </h2>
            <p className="mt-2 text-xs text-[#DFC4BE]">
              Waking in Guard House · Day +1
              {hud.respawnLostGold > 0 ? ` · -${hud.respawnLostGold}g respawn fee` : ''}
            </p>
            <p className="mt-1 text-[11px] text-[#B89790]">
              Visit the Hospital to drink medicine and restore full HP.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Peace / Warning Mode Full-Screen Camera Orbit Drag Layer (separate from joystick; auto-returns behind guard on release) */}
      {hud.introPhase === 'gameplay' &&
        !isCombat &&
        hud.openLandmark === 'none' &&
        !hud.inventoryOpen &&
        !hud.paused &&
        !hud.respawning &&
        !hud.gameOver && (
          <div
            onPointerDown={startCamDrag}
            onPointerMove={moveCamDrag}
            onPointerUp={endCamDrag}
            onPointerCancel={endCamDrag}
            onLostPointerCapture={endCamDrag}
            className="pointer-events-auto absolute inset-0 z-10 touch-none"
            aria-label="Drag to look around"
          />
        )}

      {/* Stationary Combat FPV Touch Aim Surface (no walk; drag to aim, tap to shoot!) */}
      {hud.introPhase === 'gameplay' &&
        isCombat &&
        touchMode &&
        !hud.inventoryOpen &&
        !hud.paused &&
        !hud.gameOver && (
          <div
            onPointerDown={startAimDrag}
            onPointerMove={moveAimDrag}
            onPointerUp={endAimDrag}
            onPointerCancel={endAimDrag}
            onLostPointerCapture={endAimDrag}
            className="pointer-events-auto absolute inset-x-0 top-14 bottom-32 z-10 touch-none"
            aria-label="Drag to aim, tap to fire"
          />
        )}

      {/* Center Reticle — COMBAT FPV ONLY */}
      {hud.introPhase === 'gameplay' && isCombat && !hud.paused && !hud.gameOver && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="relative flex items-center justify-center">
            <Crosshair className="h-7 w-7 text-[#F5D68F]/90 drop-shadow-[0_1px_5px_rgba(0,0,0,0.95)]" strokeWidth={1.6} />
            {hud.weaponCooldownRatio > 0.04 && (
              <div className="absolute -bottom-3.5 h-0.5 w-9 overflow-hidden bg-black/60">
                <div
                  className="h-full bg-[#F1C973]"
                  style={{width: `${(1 - hud.weaponCooldownRatio) * 100}%`}}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== TOP TRANSPARENT STATUS BAR ===== */}
      {hud.introPhase === 'gameplay' && (
        <header className="pointer-events-none relative z-30 flex items-start justify-between gap-2 px-3 pt-2.5 sm:px-5 sm:pt-3">
          {!isCombat ? (
            /* PEACE / WARNING: ultra-clean transparent bar (Time, Date, Realm, Gold — NO HP/Energy!) */
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-sm border border-[#E5C17A]/20 bg-[#0A0E14]/38 px-3.5 py-2 backdrop-blur-md">
              <div
                onPointerDown={registerDevClockTap}
                className="pointer-events-auto flex select-none items-center gap-1.5 text-[#F6E8C8]"
              >
                {isNight ? (
                  <Moon className="h-3.5 w-3.5 text-[#9CC0F0]" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-[#F2CA74]" aria-hidden="true" />
                )}
                <span className="font-mono text-xs font-semibold tabular-nums sm:text-[13px]">
                  {hud.clockText}
                </span>
                <span className="text-[11px] text-[#D7D0C2]/80">{hud.timePeriod}</span>
                {hud.weather !== 'clear' && (
                  <span className="ml-1 inline-flex items-center gap-0.5 text-[10px] font-medium text-[#A9CBEB]">
                    {hud.weather === 'rain' ? (
                      <CloudRain className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <CloudFog className="h-3 w-3" aria-hidden="true" />
                    )}
                    {WEATHER_EFFECTS[hud.weather].label}
                  </span>
                )}
              </div>

              <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />

              <div className="flex items-center gap-1.5 text-[11px] text-[#EAE2D0] tabular-nums sm:text-xs">
                <Calendar className="h-3.5 w-3.5 text-[#DFBC72]" aria-hidden="true" />
                <span>
                  Year {hud.year} · {hud.season} Day {hud.dayOfMonth}
                </span>
              </div>

              <span className="hidden h-3.5 w-px bg-[#E5C17A]/22 sm:inline-block" aria-hidden="true" />

              <span className="hidden text-[11px] font-medium tracking-[0.04em] text-[#DDD5C4]/90 sm:inline sm:text-xs">
                {hud.castleName}
              </span>

              <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />

              <div className="flex items-center gap-1 text-[#F4D58D]">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono text-xs font-bold tabular-nums sm:text-[13px]">
                  {hud.gold}g
                </span>
              </div>

              {hud.activeInterior && (
                <>
                  <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />
                  <div className="pointer-events-auto inline-flex items-center gap-1.5 text-[11px] font-medium text-[#EBD6A7]">
                    <DoorOpen className="h-3 w-3 text-[#DFBC72]" aria-hidden="true" />
                    <span>Inside {INTERIOR_SPECS[hud.activeInterior].label}</span>
                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.exitBuilding();
                      }}
                      className="ml-0.5 cursor-pointer rounded-sm border border-[#E5C17A]/45 bg-[#C9A052]/18 px-1.5 py-0.5 text-[10px] font-semibold text-[#FCE7B3] active:scale-95"
                    >
                      Exit
                    </button>
                  </div>
                </>
              )}

              {isHurt && (
                <>
                  <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />
                  <div className="inline-flex items-center gap-1 text-[#F4938E]">
                    <Heart className="h-3.5 w-3.5 fill-[#D95050] text-[#F4938E]" aria-hidden="true" />
                    <span className="font-mono text-xs font-bold tabular-nums">
                      {hud.playerHp}/{hud.playerMaxHp}
                    </span>
                  </div>
                </>
              )}

              {hud.festivalName && (
                <>
                  <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F8DA8D]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {hud.festivalName}
                  </span>
                </>
              )}
            </div>
          ) : (
            /* COMBAT FPV: transparent bar with Wave #, Wave Timer, Enemies Left, Gate HP & Gold */
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-sm border border-[#E5C17A]/25 bg-[#0A0E14]/42 px-3.5 py-2 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[#F6E2B3]">
                <Swords
                  className="h-3.5 w-3.5"
                  style={{color: activeRivalSpec && hud.threatType === 'invasion' ? activeRivalSpec.hex : '#E88A5F'}}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs font-bold tracking-[0.04em] tabular-nums sm:text-[13px]">
                  {hud.threatType === 'invasion'
                    ? `${activeRivalSpec ? activeRivalSpec.short.toUpperCase() : 'WAR'} ${hud.waveNumber}`
                    : `WAVE ${hud.waveNumber}`}
                </span>
              </div>

              <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />

              <div className="flex items-center gap-1.5">
                <Timer className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="font-mono text-xs font-semibold leading-none text-[#F6EBD4] tabular-nums">
                    {formatWaveTimer(waveRemainingSec)}
                  </span>
                  <div className="mt-0.5 h-1 w-14 overflow-hidden bg-white/15">
                    <div
                      className="h-full bg-[#E5B85C] transition-all duration-200"
                      style={{width: `${waveTimePct}%`}}
                    />
                  </div>
                </div>
              </div>

              <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />

              <div className="flex items-center gap-1.5 text-xs text-[#F3D0C4] tabular-nums">
                <span className="font-mono font-bold text-[#F59A7C]">{hud.enemiesRemaining}</span>
                <span className="text-[11px] text-[#E6DBD2]/80">/ {hud.waveTotalEnemies}</span>
              </div>

              <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />

              <div className="flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 fill-[#C93B3B] text-[#F28C8C]" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="font-mono text-[10px] leading-none text-[#FAD4D4] tabular-nums">
                    {hud.playerHp}/{hud.playerMaxHp}
                  </span>
                  <div className="mt-0.5 h-1.5 w-16 overflow-hidden bg-black/55">
                    <div
                      className="h-full bg-gradient-to-r from-[#9E2A2A] to-[#EF6B6B] transition-all duration-150"
                      style={{width: `${hpPct}%`}}
                    />
                  </div>
                </div>
              </div>

              <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />

              <div className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-[#DFBC72]" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="font-mono text-[10px] leading-none text-[#EAE2D0] tabular-nums">
                    {hud.gateHp}/{hud.gateMaxHp}
                  </span>
                  <div className="mt-0.5 h-1.5 w-16 overflow-hidden bg-black/55">
                    <div
                      className="h-full bg-gradient-to-r from-[#A56A2C] to-[#ECC978] transition-all duration-150"
                      style={{width: `${gatePct}%`}}
                    />
                  </div>
                </div>
              </div>

              <span className="h-3.5 w-px bg-[#E5C17A]/22" aria-hidden="true" />

              <div className="flex items-center gap-1 text-[#F4D58D]">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono text-xs font-bold tabular-nums">{hud.gold}g</span>
              </div>

              {(hud.activeMutatorId !== 'none' || hud.weather !== 'clear' || hud.activeTurrets > 0) && (
                <>
                  <span className="hidden h-3.5 w-px bg-[#E5C17A]/22 sm:inline-block" aria-hidden="true" />
                  <div className="hidden items-center gap-2 text-[10px] font-medium sm:flex">
                    {hud.activeMutatorId !== 'none' && (
                      <span
                        className="rounded-sm border border-[#E88A5F]/45 bg-[#3D1B14]/70 px-1.5 py-0.5 font-mono uppercase tracking-[0.04em] text-[#FAD1BC]"
                        title={hud.activeMutatorDesc}
                      >
                        {hud.activeMutatorName}
                      </span>
                    )}
                    {hud.weather !== 'clear' && (
                      <span className="inline-flex items-center gap-0.5 text-[#A9CBEB]">
                        {hud.weather === 'rain' ? (
                          <CloudRain className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <CloudFog className="h-3 w-3" aria-hidden="true" />
                        )}
                        {WEATHER_EFFECTS[hud.weather].label}
                      </span>
                    )}
                    {hud.activeTurrets > 0 && (
                      <span className="font-mono text-[#D5E1EC]/85" title="Active wall ballista turrets">
                        {hud.activeTurrets} TURRET{hud.activeTurrets > 1 ? 'S' : ''}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Right corner controls: Context-gated Inventory + Map toggle (Peace/Warning only) + Pause */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-label={hud.inventoryAllowed ? (hud.inventoryOpen ? 'Close inventory' : 'Open inventory') : hud.inventoryLockReason}
              aria-expanded={hud.inventoryOpen}
              aria-disabled={!hud.inventoryAllowed}
              title={hud.inventoryAllowed ? (touchMode ? 'Inventory' : 'Inventory (I)') : hud.inventoryLockReason}
              onClick={() => {
                playMenuPress();
                engineRef.current?.toggleInventory();
              }}
              className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-sm border px-3 text-[11px] font-semibold backdrop-blur-md transition active:scale-95 ${
                hud.inventoryOpen
                  ? 'border-[#E5C17A]/75 bg-[#C9A052]/32 text-[#FCE7B3]'
                  : hud.inventoryAllowed
                    ? 'border-[#E5C17A]/35 bg-[#0A0E14]/42 text-[#F1E6CE] hover:border-[#E5C17A]/65'
                    : 'border-white/12 bg-[#0A0E14]/32 text-[#9BA3AC]/70 hover:border-white/25'
              }`}
            >
              {hud.inventoryAllowed ? (
                <Backpack className="h-4 w-4 text-[#E5C17A]" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-[#9BA3AC]/75" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {hud.inventoryAllowed ? 'Bag' : 'Locked'}
              </span>
            </button>

            {!isCombat && (
              <button
                type="button"
                aria-label={mapOpen ? 'Close town map' : 'Open town map'}
                aria-expanded={mapOpen}
                onClick={() => {
                  playMenuPress();
                  setMapOpen((prev) => !prev);
                }}
                className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-sm border px-3 text-[11px] font-semibold backdrop-blur-md transition active:scale-95 ${
                  mapOpen
                    ? 'border-[#E5C17A]/70 bg-[#C9A052]/28 text-[#FCE7B3]'
                    : 'border-[#E5C17A]/25 bg-[#0A0E14]/38 text-[#E8DEC8] hover:border-[#E5C17A]/55'
                }`}
              >
                <MapIcon className="h-4 w-4 text-[#E5C17A]" aria-hidden="true" />
                <span className="hidden sm:inline">Map</span>
              </button>
            )}

            <button
              type="button"
              aria-label={hud.paused ? 'Resume game' : 'Pause game'}
              onPointerDown={startPauseLongPress}
              onPointerUp={clearPauseLongPress}
              onPointerLeave={clearPauseLongPress}
              onPointerCancel={clearPauseLongPress}
              onClick={() => {
                if (pauseLongPressTriggered.current) {
                  pauseLongPressTriggered.current = false;
                  return;
                }
                playMenuPress();
                engineRef.current?.setPaused(!hud.paused);
              }}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[#E5C17A]/25 bg-[#0A0E14]/38 text-[#E8DEC8] backdrop-blur-md transition hover:border-[#E5C17A]/55 active:scale-95"
            >
              {hud.paused ? (
                <Play className="h-4 w-4 text-[#E5C17A]" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>
      )}

      {/* ===== COMPACT ACTIVE WAYPOINT PILL (Peace/Warning only) ===== */}
      {hud.introPhase === 'gameplay' && !isCombat && activeWaypointSpec && !hud.paused && !hud.gameOver && (
        <div className="pointer-events-auto relative z-30 ml-3 mt-1.5 flex w-fit items-center gap-2 rounded-sm border border-[#E5C17A]/40 bg-[#0A0E14]/56 px-2.5 py-1 text-[11px] text-[#F6E6BC] backdrop-blur-md sm:ml-5">
          <Navigation className="h-3 w-3 text-[#F2CA74]" aria-hidden="true" />
          <span className="font-semibold">{activeWaypointSpec.name}</span>
          <span className="font-mono text-[10px] text-[#DFBC72] tabular-nums">
            {hud.waypointDistance}m
          </span>
          <button
            type="button"
            aria-label="Clear destination"
            onClick={() => {
              playMenuPress();
              engineRef.current?.clearWaypoint();
            }}
            className="ml-0.5 cursor-pointer text-[#C9C1B0] hover:text-[#FCE7B3]"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ===== TOGGLEABLE INTERACTIVE TOWN MINIMAP (tap outside or X to close; compact side-by-side on mobile landscape!) ===== */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' && !isCombat && mapOpen && !hud.paused && !hud.gameOver && (
          <>
            <div
              onPointerDown={() => setMapOpen(false)}
              className="pointer-events-auto fixed inset-0 z-35"
              aria-hidden="true"
            />
            <motion.aside
              key="town-minimap"
              initial={prefersReducedMotion ? false : {opacity: 0, scale: 0.94, y: -6}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={prefersReducedMotion ? undefined : {opacity: 0, scale: 0.94, y: -6}}
              transition={{duration: 0.18}}
              className="pointer-events-auto fixed top-14 right-3 z-40 max-h-[calc(100%-4.5rem)] w-[min(440px,calc(100%-1.5rem))] overflow-y-auto rounded-sm border border-[#C9A052]/45 bg-[#0C1118]/94 p-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.62)] backdrop-blur-md sm:right-5"
              aria-label="Myrenthia town map"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <MapIcon className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                  <span className="text-[11px] font-bold tracking-[0.06em] text-[#F1D593]">
                    Town Map
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {activeWaypointSpec && (
                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.clearWaypoint();
                      }}
                      className="min-h-[28px] cursor-pointer rounded-sm border border-white/15 px-2 py-0.5 text-[10px] text-[#D7CFC0] hover:border-[#E5C17A]/55"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Close map"
                    onClick={() => setMapOpen(false)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-white/15 text-[#C6BEB0] hover:border-[#E5C17A]/55 hover:text-[#F6EBD4] sm:h-8 sm:w-8"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                {/* Interactive SVG Map (Keep/North on top, Gate/South on bottom; grows dynamically with Castle Tier!) */}
                <svg
                  viewBox={`${mapMinX} ${mapMinY} ${mapViewW} ${mapViewH}`}
                  className="aspect-square w-[190px] shrink-0 rounded-sm border border-[#C9A052]/25 bg-[#151D23] sm:w-[220px]"
                  role="img"
                  aria-label="Interactive map of Myrenthia town landmarks"
                >
                  {/* Dynamically expanded outer grass ground */}
                  <rect
                    x={-hud.boundsHalfW}
                    y={hud.boundsMinZ}
                    width={hud.boundsHalfW * 2}
                    height={34.5 - hud.boundsMinZ}
                    fill="#1F2C24"
                  />

                  {/* Stone roads */}
                  <rect x="-3.4" y={Math.min(-24, hud.boundsMinZ + 4)} width="6.8" height={35 - Math.min(-24, hud.boundsMinZ + 4)} fill="#3C3B37" />
                  <rect x={-Math.max(22, hud.boundsHalfW - 6)} y="1" width={Math.max(22, hud.boundsHalfW - 6) * 2} height="6" fill="#3C3B37" />
                  <rect x="-15" y="13" width="30" height="4.2" fill="#353430" />

                  {/* Outer expanding castle walls */}
                  <rect
                    x={-hud.boundsHalfW}
                    y={hud.boundsMinZ}
                    width={hud.boundsHalfW * 2}
                    height={34.5 - hud.boundsMinZ}
                    fill="none"
                    stroke="#8B8D8F"
                    strokeWidth={hud.boundsHalfW > 55 ? '3.0' : '2.2'}
                  />
                  {/* South Gate opening */}
                  <rect x="-5.5" y="33.5" width="11" height="3.2" fill="#D28E56" />

                  {/* Growth buildings unlocked across Tiers 2-7 */}
                  {activeGrowthBuildings.map((b) => {
                    const left = -b.x - b.w * 0.5;
                    const top = b.z - b.d * 0.5;
                    const fill =
                      b.kind === 'guild'
                        ? '#56647B'
                        : b.kind === 'windmill'
                          ? '#9E8E6E'
                          : b.kind === 'stall'
                            ? '#B8954B'
                            : b.kind === 'obelisk'
                              ? '#E5C17A'
                              : '#4E5D4A';
                    return b.kind === 'windmill' ? (
                      <circle
                        key={b.id}
                        cx={-b.x}
                        cy={b.z}
                        r={b.w * 0.45}
                        fill={fill}
                        stroke="#24272D"
                        strokeWidth="0.6"
                      />
                    ) : (
                      <rect
                        key={b.id}
                        x={left}
                        y={top}
                        width={b.w}
                        height={b.d}
                        rx="0.6"
                        fill={fill}
                        stroke="#24272D"
                        strokeWidth="0.5"
                      />
                    );
                  })}

              {/* Real buildings mapped via svgX = -worldX, svgY = worldZ */}
              {TOWN_OBSTACLES.map((b, i) => {
                const left = -b.maxX;
                const width = b.maxX - b.minX;
                const top = b.minZ;
                const height = b.maxZ - b.minZ;
                if (b.label === 'fountain') {
                  return (
                    <circle
                      key={`obs-${i}`}
                      cx="0"
                      cy="4"
                      r="3.2"
                      fill="#3B799E"
                      stroke="#9BC7E3"
                      strokeWidth="0.6"
                    />
                  );
                }
                const fill =
                  b.label === 'keep'
                    ? '#656C78'
                    : b.label === 'stall'
                      ? '#B8954B'
                      : b.label === 'home'
                        ? '#3E6E58'
                        : b.label === 'forge'
                          ? '#7A4632'
                          : b.label === 'tavern'
                            ? '#7D6034'
                            : b.label === 'inn'
                              ? '#50477D'
                              : '#4A4E55';
                return (
                  <rect
                    key={`obs-${i}`}
                    x={left}
                    y={top}
                    width={width}
                    height={height}
                    rx="0.6"
                    fill={fill}
                    stroke="#24272D"
                    strokeWidth="0.5"
                  />
                );
              })}

              {/* Dashed gold route line from player to active waypoint */}
              {activeWaypointSpec && (
                <line
                  x1={mapPlayerX}
                  y1={mapPlayerY}
                  x2={-activeWaypointSpec.x}
                  y2={activeWaypointSpec.z}
                  stroke="#F4CF74"
                  strokeWidth="1.2"
                  strokeDasharray="2.6 1.8"
                />
              )}

              {/* Compass N marker */}
              <text
                x="0"
                y={hud.boundsMinZ + 5.6}
                textAnchor="middle"
                fontSize={hud.boundsHalfW > 55 ? '5.4' : '4.2'}
                fill="#E5C17A"
                fontWeight="700"
              >
                N
              </text>

              {/* Clickable Landmark Pins */}
              {MAP_LOCATIONS.map((loc) => {
                const lx = -loc.x;
                const ly = loc.z;
                const isActive = hud.activeWaypoint === loc.id;
                return (
                  <g
                    key={loc.id}
                    onClick={() => handleSelectWaypoint(loc.id)}
                    className="cursor-pointer"
                  >
                    {isActive && (
                      <circle
                        cx={lx}
                        cy={ly}
                        r="4.8"
                        fill="none"
                        stroke="#F8D882"
                        strokeWidth="1.1"
                      />
                    )}
                    <circle
                      cx={lx}
                      cy={ly}
                      r={isActive ? '3.1' : '2.4'}
                      fill={loc.color}
                      stroke="#0A0E14"
                      strokeWidth="0.8"
                    />
                    <text
                      x={lx}
                      y={ly - 4.0}
                      textAnchor="middle"
                      fontSize="3.8"
                      fontWeight={isActive ? '700' : '600'}
                      fill={isActive ? '#FCE6A4' : '#ECE4D2'}
                      style={{paintOrder: 'stroke', stroke: '#0A0E14', strokeWidth: '1.1px'}}
                    >
                      {loc.short}
                    </text>
                  </g>
                );
              })}

              {/* Live Player Marker (oriented toward guard facing direction) */}
              <g transform={`translate(${mapPlayerX}, ${mapPlayerY}) rotate(${playerDeg})`}>
                <polygon
                  points="0,-4.2 2.8,3.2 0,1.6 -2.8,3.2"
                  fill="#FFFFFF"
                  stroke="#0A0E14"
                  strokeWidth="0.7"
                />
              </g>
            </svg>

                {/* Quick-tap destination buttons for mobile */}
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p className="text-[10px] leading-tight text-[#B8C0C8]">
                    Tap a pin or place for the 3D arrow guide.
                  </p>
                  <div className="grid grid-cols-2 gap-1 sm:grid-cols-2">
                    {MAP_LOCATIONS.map((loc) => {
                      const isActive = hud.activeWaypoint === loc.id;
                      return (
                        <button
                          key={`chip-${loc.id}`}
                          type="button"
                          onClick={() => handleSelectWaypoint(loc.id)}
                          className={`min-h-[34px] cursor-pointer truncate rounded-sm border px-2 py-1 text-[10px] font-medium transition active:scale-95 ${
                            isActive
                              ? 'border-[#E5C17A] bg-[#C9A052]/28 text-[#FCE7B3]'
                              : 'border-white/10 bg-white/[0.04] text-[#DAD3C4] hover:border-[#E5C17A]/45'
                          }`}
                        >
                          {loc.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ===== WARNING ALERT BANNER (shows BEFORE combat with Go to Post button!) ===== */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' && isWarning && !hud.paused && !hud.gameOver && (
          <motion.div
            key="threat-warning"
            initial={prefersReducedMotion ? false : {opacity: 0, y: -12}}
            animate={{opacity: 1, y: 0}}
            exit={prefersReducedMotion ? undefined : {opacity: 0, y: -12}}
            className="pointer-events-auto mx-auto mt-2.5 flex w-[calc(100%-1.5rem)] max-w-lg items-center justify-between gap-3 rounded-sm border border-[#D46B48]/70 bg-[#23100E]/88 px-4 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-md"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <AlertTriangle
                className="h-5 w-5 shrink-0"
                style={{color: activeRivalSpec && hud.threatType === 'invasion' ? activeRivalSpec.hex : '#F49D78'}}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-[0.06em] text-[#FAD2C2] sm:text-[13px]">
                  {hud.threatType === 'invasion'
                    ? `${(hud.activeRivalName ?? 'Rival Kingdom').toUpperCase()} INVASION`
                    : 'MONSTERS APPROACHING'}
                </p>
                <p className="truncate text-[11px] text-[#E3C1B3]">
                  {activeRivalSpec && hud.threatType === 'invasion'
                    ? `${activeRivalSpec.specialty} marching on the south gate.`
                    : 'Report to the south wall battlements to defend the gate.'}
                </p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-[#F7D794]">
                  Mutator: {hud.activeMutatorName} — {hud.activeMutatorDesc}
                  {hud.weather !== 'clear' ? ` · ${WEATHER_EFFECTS[hud.weather].label}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playMenuPress();
                engineRef.current?.goToPost();
              }}
              className="myrenthia-btn-gold shrink-0 cursor-pointer whitespace-nowrap px-4 py-2 text-xs font-bold tracking-[0.05em]"
            >
              Go to Post
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Toast Event Banner */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' && hud.banner && !isWarning && (
          <motion.div
            key={hud.banner}
            initial={prefersReducedMotion ? false : {opacity: 0, y: -8}}
            animate={{opacity: 1, y: 0}}
            exit={prefersReducedMotion ? undefined : {opacity: 0, y: -8}}
            className="pointer-events-none mx-auto mt-2 rounded-sm border border-[#C9A052]/30 bg-[#0A0E14]/62 px-3.5 py-1.5 text-center text-[11px] font-medium text-[#F4E7C8] backdrop-blur-sm sm:text-xs"
          >
            {hud.banner}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== DESKTOP CONTEXTUAL INTERACT PROMPT (mobile uses big bottom-right thumb button!) ===== */}
      {!touchMode &&
        hud.introPhase === 'gameplay' &&
        !isCombat &&
        hud.openLandmark === 'none' &&
        !hud.paused &&
        !hud.respawning &&
        !hud.gameOver &&
        (hud.nearExitDoor && hud.activeInterior ? (
          <div className="pointer-events-auto mx-auto mb-auto mt-4">
            <button
              type="button"
              onClick={() => {
                playMenuPress();
                engineRef.current?.exitBuilding();
              }}
              className="myrenthia-btn-gold inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-bold tracking-[0.04em]"
            >
              <span className="border border-[#1A1308]/40 bg-[#1A1308]/15 px-1.5 py-0.5 font-mono text-[10px]">
                E
              </span>
              <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exit {INTERIOR_SPECS[hud.activeInterior].label}</span>
            </button>
          </div>
        ) : nearbyMeta ? (
          <div className="pointer-events-auto mx-auto mb-auto mt-4">
            <button
              type="button"
              onClick={() => {
                playMenuPress();
                engineRef.current?.interactNearby();
              }}
              className="myrenthia-btn-gold inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-bold tracking-[0.04em]"
            >
              <span className="border border-[#1A1308]/40 bg-[#1A1308]/15 px-1.5 py-0.5 font-mono text-[10px]">
                E
              </span>
              <span>{nearbyMeta.actionLabel ?? nearbyMeta.label}</span>
            </button>
          </div>
        ) : hud.nearDoorBuilding ? (
          <div className="pointer-events-auto mx-auto mb-auto mt-4">
            <button
              type="button"
              onClick={() => {
                playMenuPress();
                if (hud.nearDoorBuilding) {
                  engineRef.current?.enterBuilding(hud.nearDoorBuilding);
                }
              }}
              className="myrenthia-btn-gold inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-bold tracking-[0.04em]"
            >
              <span className="border border-[#1A1308]/40 bg-[#1A1308]/15 px-1.5 py-0.5 font-mono text-[10px]">
                E
              </span>
              <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Enter {INTERIOR_SPECS[hud.nearDoorBuilding].label}</span>
            </button>
          </div>
        ) : null)}

      {/* Spacer pushes bottom controls to bottom edge */}
      <div className="flex-1" />

      {/* ===== BOTTOM AREA ===== */}
      {hud.introPhase === 'gameplay' && (
        <div className="pointer-events-none relative z-30 flex items-end justify-between gap-3 px-4 pb-3.5 sm:px-6 sm:pb-4">
          {/* PEACE / WARNING MODE: Left joystick (auto-sprint on edge) + Right thumb contextual action button */}
          {!isCombat && (
            <>
              {touchMode && !hud.paused && !hud.respawning && !hud.gameOver && hud.openLandmark === 'none' ? (
                <div
                  onPointerDown={startJoy}
                  onPointerMove={moveJoystick}
                  onPointerUp={endJoy}
                  onPointerCancel={endJoy}
                  onLostPointerCapture={endJoy}
                  aria-label="Movement joystick"
                  className={`pointer-events-auto relative flex h-28 w-28 shrink-0 touch-none items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                    joySprinting
                      ? 'border-[#F5CF76]/85 bg-[#C9A052]/22 shadow-[0_0_22px_rgba(229,193,122,0.4)]'
                      : 'border-[#E5C17A]/38 bg-[#0A0E14]/42'
                  }`}
                >
                  <span className="pointer-events-none absolute top-2 text-[9px] text-[#E5C17A]/55" aria-hidden="true">▲</span>
                  <span className="pointer-events-none absolute bottom-2 text-[9px] text-[#E5C17A]/55" aria-hidden="true">▼</span>
                  <span className="pointer-events-none absolute left-2 text-[9px] text-[#E5C17A]/55" aria-hidden="true">◀</span>
                  <span className="pointer-events-none absolute right-2 text-[9px] text-[#E5C17A]/55" aria-hidden="true">▶</span>
                  {joySprinting && (
                    <Footprints
                      className="pointer-events-none absolute -top-5 h-3.5 w-3.5 text-[#F5D68F]"
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className={`h-11 w-11 rounded-full border shadow-[0_2px_10px_rgba(0,0,0,0.45)] ${
                      joySprinting
                        ? 'border-[#FCE7B3] bg-[#E5C17A]/55'
                        : 'border-[#E5C17A]/70 bg-[#E5C17A]/30'
                    }`}
                    style={{transform: `translate(${stick.x}px, ${stick.y}px)`}}
                  />
                </div>
              ) : (
                <div />
              )}

              {/* Mobile Right-Thumb Contextual Action Button (NO keyboard E key!) */}
              {touchMode &&
              !hud.paused &&
              !hud.respawning &&
              !hud.gameOver &&
              hud.openLandmark === 'none' ? (
                hud.nearExitDoor && hud.activeInterior ? (
                  <button
                    type="button"
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.exitBuilding();
                    }}
                    className="pointer-events-auto myrenthia-btn-gold flex h-[78px] w-[78px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-full text-[10px] font-bold tracking-[0.04em] active:scale-95"
                  >
                    <DoorOpen className="h-5 w-5" aria-hidden="true" />
                    <span className="mt-0.5">Exit</span>
                  </button>
                ) : nearbyMeta && hud.nearbyLandmark !== 'none' ? (
                  <button
                    type="button"
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.interactNearby();
                    }}
                    className="pointer-events-auto myrenthia-btn-gold flex h-[78px] w-[78px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-full text-[10px] font-bold tracking-[0.04em] active:scale-95"
                  >
                    {hud.nearbyLandmark === 'blacksmith' && <Hammer className="h-5 w-5" aria-hidden="true" />}
                    {hud.nearbyLandmark === 'tavern' && <Beer className="h-5 w-5" aria-hidden="true" />}
                    {hud.nearbyLandmark === 'inn' && <BedDouble className="h-5 w-5" aria-hidden="true" />}
                    {hud.nearbyLandmark === 'home' && <BedDouble className="h-5 w-5" aria-hidden="true" />}
                    {hud.nearbyLandmark === 'hospital' && <Plus className="h-5 w-5" aria-hidden="true" />}
                    {hud.nearbyLandmark === 'market' && <Store className="h-5 w-5" aria-hidden="true" />}
                    {hud.nearbyLandmark === 'keep' && <Crown className="h-5 w-5" aria-hidden="true" />}
                    {hud.nearbyLandmark === 'noticeboard' && <Calendar className="h-5 w-5" aria-hidden="true" />}
                    {hud.nearbyLandmark === 'guard' && <MessageSquare className="h-5 w-5" aria-hidden="true" />}
                    <span className="mt-0.5">{MOBILE_SHORT_LABEL[hud.nearbyLandmark]}</span>
                  </button>
                ) : hud.nearDoorBuilding ? (
                  <button
                    type="button"
                    onClick={() => {
                      playMenuPress();
                      if (hud.nearDoorBuilding) {
                        engineRef.current?.enterBuilding(hud.nearDoorBuilding);
                      }
                    }}
                    className="pointer-events-auto myrenthia-btn-gold flex h-[78px] w-[78px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-full text-[10px] font-bold tracking-[0.04em] active:scale-95"
                  >
                    <DoorOpen className="h-5 w-5" aria-hidden="true" />
                    <span className="mt-0.5">Enter</span>
                  </button>
                ) : hud.activeInterior ? (
                  <button
                    type="button"
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.exitBuilding();
                    }}
                    className="pointer-events-auto flex h-[62px] w-[62px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-full border border-[#E5C17A]/45 bg-[#0A0E14]/55 text-[10px] font-semibold text-[#F4E4BE] backdrop-blur-sm active:scale-95"
                  >
                    <DoorOpen className="h-4 w-4 text-[#E5C17A]" aria-hidden="true" />
                    <span className="mt-0.5">Exit</span>
                  </button>
                ) : (
                  <div className="pointer-events-none flex flex-col items-end gap-0.5 rounded-sm bg-[#0A0E14]/28 px-2 py-1 text-[9.5px] text-[#E6DEC9]/65 backdrop-blur-sm">
                    <span>Drag screen to look</span>
                    <span>Push edge to sprint</span>
                  </div>
                )
              ) : null}

              {touchMode &&
                !hud.paused &&
                !hud.respawning &&
                !hud.gameOver &&
                hud.openLandmark === 'none' &&
                hud.threatPhase !== 'victory' && (
                  <button
                    type="button"
                    aria-label="Jump"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      engineRef.current?.triggerJump();
                    }}
                    className="pointer-events-auto absolute right-[104px] bottom-5 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-[#E5C17A]/40 bg-[#0A0E14]/48 text-[#F4E4BE] backdrop-blur-sm active:scale-90"
                  >
                    <ArrowUp className="h-4 w-4 text-[#E5C17A]" aria-hidden="true" />
                  </button>
                )}

              {!touchMode && !isWarning && hud.openLandmark === 'none' && (
                <p className="rounded-sm bg-[#0A0E14]/32 px-2.5 py-1 text-[10px] tracking-[0.04em] text-[#E6DEC9]/72 backdrop-blur-sm">
                  W/S walk · A/D turn · Space jump · Drag look · M map · E interact
                </p>
              )}
            </>
          )}

          {/* COMBAT FPV MODE: Stacked touch layout to prevent narrow-phone overlap; inline bar on desktop */}
          {isCombat && (
            <>
              <div
                className={`pointer-events-auto flex min-w-0 flex-1 gap-1.5 ${
                  touchMode ? 'flex-col items-stretch' : 'flex-row items-center justify-between'
                }`}
              >
                {touchMode && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={hud.oilCooldownRemaining > 0.05}
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.triggerGateOilDrop();
                      }}
                      title="Pour boiling oil over the south gate (auto-triggers on breach)"
                      className={`relative flex min-h-[44px] flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-sm border px-2.5 py-1.5 font-mono text-[11px] font-bold backdrop-blur-md transition ${
                        hud.oilCooldownRemaining > 0.05
                          ? 'cursor-not-allowed border-white/15 bg-[#0A0E14]/45 text-[#9AA2AC]'
                          : 'cursor-pointer border-[#E88A5F]/75 bg-[#4B1D10]/78 text-[#FFD6AE] active:scale-95'
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {hud.oilCooldownRemaining > 0.05
                          ? `OIL ${Math.ceil(hud.oilCooldownRemaining)}s`
                          : 'OIL READY'}
                      </span>
                      {hud.oilCooldownRemaining > 0.05 && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-1 bg-[#E88A5F]/55 transition-all duration-150"
                          style={{
                            width: `${Math.max(0, Math.min(100, (1 - hud.oilCooldownRemaining / Math.max(1, hud.oilCooldownMax)) * 100))}%`,
                          }}
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.reloadAmmo();
                      }}
                      className={`flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm border px-2.5 py-1.5 font-mono text-[11px] font-bold backdrop-blur-md transition active:scale-95 ${
                        hud.reloading
                          ? 'border-[#E5C17A]/70 bg-[#C9A052]/28 text-[#FCE7B3]'
                          : hud.ammo <= 3
                            ? 'border-[#E06868]/70 bg-[#2C0E0E]/75 text-[#FAD4D4]'
                            : 'border-[#E5C17A]/30 bg-[#0A0E14]/56 text-[#F4E6C4]'
                      }`}
                    >
                      <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${hud.reloading ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>{hud.reloading ? 'RELOAD' : `${hud.ammo}/${hud.maxAmmo}`}</span>
                    </button>
                  </div>
                )}

                <div className="flex min-w-0 max-w-full items-center gap-1 overflow-x-auto rounded-sm border border-[#E5C17A]/25 bg-[#0A0E14]/52 p-1 backdrop-blur-md">
                  {WEAPON_ORDER.map((id) => {
                    const spec = WEAPONS[id];
                    const unlocked = hud.unlockedWeapons[id];
                    const selected = hud.selectedWeapon === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          playMenuPress();
                          engineRef.current?.selectWeapon(id);
                        }}
                        className={`inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold transition active:scale-95 sm:px-3 ${
                          selected
                            ? 'bg-[#D7AE5A] text-[#1A1307]'
                            : unlocked
                              ? 'text-[#E5DEC9] hover:bg-white/10'
                              : 'text-[#B5AEA0]/75 hover:bg-white/5'
                        }`}
                      >
                        {!touchMode && (
                          <span className="font-mono text-[10px] opacity-75">{spec.hotkey}</span>
                        )}
                        <span>{spec.name}</span>
                        {unlocked ? (
                          <span className="font-mono text-[10px] opacity-80">
                            Lv.{hud.weaponLevels[id]}
                          </span>
                        ) : (
                          <span className="font-mono text-[10px]">{spec.unlockCost}g</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {!touchMode && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={hud.oilCooldownRemaining > 0.05}
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.triggerGateOilDrop();
                      }}
                      title="Pour boiling oil over the south gate (Q) · auto-triggers on breach"
                      className={`relative flex min-h-[44px] shrink-0 items-center gap-1.5 overflow-hidden rounded-sm border px-2.5 py-1.5 font-mono text-[11px] font-bold backdrop-blur-md transition ${
                        hud.oilCooldownRemaining > 0.05
                          ? 'cursor-not-allowed border-white/15 bg-[#0A0E14]/45 text-[#9AA2AC]'
                          : 'cursor-pointer border-[#E88A5F]/75 bg-[#4B1D10]/78 text-[#FFD6AE] hover:bg-[#642615]/85 active:scale-95'
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      {hud.oilCooldownRemaining <= 0.05 && (
                        <span className="text-[10px] opacity-75">Q</span>
                      )}
                      <span>
                        {hud.oilCooldownRemaining > 0.05
                          ? `OIL ${Math.ceil(hud.oilCooldownRemaining)}s`
                          : 'OIL'}
                      </span>
                      {hud.oilCooldownRemaining > 0.05 && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-1 bg-[#E88A5F]/55 transition-all duration-150"
                          style={{
                            width: `${Math.max(0, Math.min(100, (1 - hud.oilCooldownRemaining / Math.max(1, hud.oilCooldownMax)) * 100))}%`,
                          }}
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.reloadAmmo();
                      }}
                      title="Reload (R)"
                      className={`flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border px-2.5 py-1.5 font-mono text-[11px] font-bold backdrop-blur-md transition active:scale-95 ${
                        hud.reloading
                          ? 'border-[#E5C17A]/70 bg-[#C9A052]/28 text-[#FCE7B3]'
                          : hud.ammo <= 3
                            ? 'border-[#E06868]/70 bg-[#2C0E0E]/75 text-[#FAD4D4]'
                            : 'border-[#E5C17A]/30 bg-[#0A0E14]/56 text-[#F4E6C4]'
                      }`}
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${hud.reloading ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>{hud.reloading ? 'RELOAD' : `${hud.ammo}/${hud.maxAmmo}`}</span>
                    </button>
                  </div>
                )}
              </div>

              {touchMode && !hud.paused && !hud.gameOver && (
                <button
                  type="button"
                  onPointerDown={startAutoFire}
                  onPointerUp={endAutoFire}
                  onPointerCancel={endAutoFire}
                  onLostPointerCapture={endAutoFire}
                  className={`pointer-events-auto myrenthia-btn-gold flex h-24 w-24 shrink-0 cursor-pointer touch-none flex-col items-center justify-center rounded-full text-xs font-bold tracking-[0.08em] transition-transform ${
                    firingHeld ? 'scale-95 ring-4 ring-[#F5CF76]/45' : ''
                  }`}
                >
                  <Crosshair className="h-6 w-6" aria-hidden="true" />
                  <span className="mt-0.5 text-[10px]">{firingHeld ? 'FIRING' : 'FIRE'}</span>
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* ===== AMBIENT NPC BARK PILL (Subtle, non-blocking, distinct from active dialogue) ===== */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' &&
          hud.activeBark &&
          !hud.barksMuted &&
          hud.openLandmark === 'none' &&
          !hud.inventoryOpen &&
          hud.threatPhase !== 'combat' &&
          hud.threatPhase !== 'victory' &&
          !hud.paused &&
          !hud.gameOver && (
            <motion.div
              key={`bark-${hud.activeBark.id}`}
              initial={prefersReducedMotion ? false : {opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              exit={prefersReducedMotion ? undefined : {opacity: 0, y: 4}}
              transition={{duration: 0.2}}
              className="pointer-events-none absolute bottom-[124px] left-1/2 z-25 flex w-fit max-w-[min(360px,calc(100%-2rem))] -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#0A0E14]/56 py-1 pl-3 pr-1.5 backdrop-blur-sm sm:bottom-5 sm:max-w-[min(360px,calc(100%-17rem))]"
            >
              <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#9FB2C5]">
                {hud.activeBark.speaker}
              </span>
              <span className="h-2.5 w-px shrink-0 bg-white/18" aria-hidden="true" />
              <p className="truncate text-[10.5px] italic leading-tight text-[#E3DED3]/90">
                “{hud.activeBark.text}”
              </p>
              <button
                type="button"
                aria-label="Mute ambient NPC barks"
                title="Mute ambient chatter"
                onClick={() => {
                  playMenuPress();
                  engineRef.current?.toggleBarksMuted();
                }}
                className="pointer-events-auto flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#9FB2C5] transition hover:bg-white/10 hover:text-[#ECE4D2] sm:h-5 sm:w-5"
              >
                <Volume2 className="h-3 w-3" aria-hidden="true" />
              </button>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Tiny unmute chip only when ambient barks are muted */}
      {hud.introPhase === 'gameplay' &&
        hud.barksMuted &&
        hud.openLandmark === 'none' &&
        !hud.inventoryOpen &&
        hud.threatPhase === 'peace' &&
        !hud.paused &&
        !hud.gameOver && (
          <button
            type="button"
            aria-label="Unmute ambient NPC barks"
            title="Enable ambient chatter"
            onClick={() => {
              playMenuPress();
              engineRef.current?.toggleBarksMuted();
            }}
            className="pointer-events-auto absolute top-14 left-3 z-25 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#0A0E14]/45 text-[#9BA3AC] backdrop-blur-sm transition hover:border-[#E5C17A]/45 hover:text-[#F4E6C4] sm:left-5 sm:h-6 sm:w-6"
          >
            <VolumeX className="h-3 w-3" aria-hidden="true" />
          </button>
        )}

      {/* ===== WAVE VICTORY / REPAIR PHASE MODAL ===== */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' &&
          hud.threatPhase === 'victory' &&
          hud.victorySummary &&
          !hud.paused &&
          !hud.gameOver && (
            <motion.div
              key="wave-victory-modal"
              initial={prefersReducedMotion ? false : {opacity: 0}}
              animate={{opacity: 1}}
              exit={prefersReducedMotion ? undefined : {opacity: 0}}
              className="pointer-events-auto absolute inset-0 z-45 flex items-center justify-center bg-[#06090D]/72 p-4 backdrop-blur-[3px]"
            >
              <div className="w-full max-w-md border border-[#E5C17A]/45 bg-[#10161F]/96 p-5 text-center shadow-[0_22px_64px_rgba(0,0,0,0.72)]">
                <Crown className="mx-auto h-7 w-7 text-[#F2CA74]" aria-hidden="true" />
                <h2 className="myrenthia-title-gold mt-2 text-xl font-bold tracking-[0.14em]">
                  {hud.victorySummary.threatType === 'invasion'
                    ? 'INVASION REPELLED'
                    : `WAVE ${hud.victorySummary.waveNumber} CLEARED`}
                </h2>
                <p className="mt-1 text-xs text-[#D5CFC2]">
                  {hud.victorySummary.rivalName
                    ? `${hud.victorySummary.rivalName} forces retreated beyond the valley.`
                    : `The south gate holds · +${hud.victorySummary.dayAdvanced} day(s) passed.`}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#E5C17A]/18 py-3 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#A9B3BC]">Gold</p>
                    <p className="mt-0.5 font-mono font-bold text-[#F5D68F]">+{hud.victorySummary.bonusGold}g</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#A9B3BC]">Treasury</p>
                    <p className="mt-0.5 font-mono font-bold text-[#9BC7E3]">+{hud.victorySummary.realmBonus}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#A9B3BC]">Gate HP</p>
                    <p className="mt-0.5 font-mono font-bold text-[#EAE2D0]">
                      {hud.gateHp}/{hud.gateMaxHp}
                    </p>
                  </div>
                </div>

                {hud.victorySummary.tierExpanded !== null && (
                  <p className="mt-3 rounded-sm border border-[#E5C17A]/35 bg-[#C9A052]/14 px-3 py-1.5 text-[11px] font-semibold text-[#FCE7B3]">
                    Castle Evolved → {hud.castleName} (Tier {hud.victorySummary.tierExpanded})!
                  </p>
                )}

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={!canRepair}
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.closeVictory('repair');
                    }}
                    className="myrenthia-btn-iron inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Shield className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                    <span>Repair ({GATE_REPAIR_COST}g)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.closeVictory('forge');
                    }}
                    className="myrenthia-btn-iron inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold"
                  >
                    <Hammer className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                    <span>Blacksmith</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.closeVictory('town');
                    }}
                    className="myrenthia-btn-gold inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-bold"
                  >
                    <span>Return to Town</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* ===== COMPACT BOTTOM-ANCHORED RPG DIALOGUE BAR (Guard, Tavern, Inn — NO full-screen blur!) ===== */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' &&
          isBottomDialogue &&
          !hud.inventoryOpen &&
          !hud.paused &&
          !hud.gameOver && (
            <motion.section
              key={`dialogue-bar-${hud.openLandmark}`}
              initial={prefersReducedMotion ? false : {opacity: 0, y: 14}}
              animate={{opacity: 1, y: 0}}
              exit={prefersReducedMotion ? undefined : {opacity: 0, y: 10}}
              transition={{duration: 0.18, ease: [0.22, 1, 0.36, 1]}}
              aria-label="NPC Dialogue"
              className="pointer-events-auto absolute inset-x-0 bottom-3 z-40 mx-auto w-[min(640px,calc(100%-1.5rem))] rounded-sm border border-[#E5C17A]/48 bg-[#0B1018]/90 px-4 py-3 shadow-[0_14px_38px_rgba(0,0,0,0.6)] backdrop-blur-md sm:bottom-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 border border-[#E5C17A]/38 bg-[#C9A052]/16 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#F6DFA2]">
                    {hud.openLandmark === 'guard' && <MessageSquare className="h-3 w-3" aria-hidden="true" />}
                    {hud.openLandmark === 'tavern' && <Beer className="h-3 w-3" aria-hidden="true" />}
                    {hud.openLandmark === 'inn' && <BedDouble className="h-3 w-3" aria-hidden="true" />}
                    {hud.dialogueSpeaker ?? openLandmarkMeta?.label}
                  </span>
                  {hud.dialogueTotal > 1 && (
                    <span className="font-mono text-[10px] text-[#AEB6C0] tabular-nums">
                      {hud.dialogueIndex + 1}/{hud.dialogueTotal}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Close dialogue"
                  onClick={() => {
                    playMenuPress();
                    engineRef.current?.closeLandmark();
                  }}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-white/12 text-[#C8C0B2] transition hover:border-[#E5C17A]/50 hover:text-[#F6EBD4] sm:h-7 sm:w-7"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playMenuPress();
                  engineRef.current?.advanceDialogue();
                }}
                className="mt-2 flex w-full cursor-pointer items-end justify-between gap-3 text-left"
              >
                <p className="text-[13px] leading-snug text-[#F2EBDC] sm:text-sm">
                  {hud.dialogueLine}
                </p>
                <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#E5C17A]">
                  {hud.dialogueIndex + 1 < hud.dialogueTotal ? 'Next' : 'Done'}
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>

              {/* Inline compact action chips */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2">
                {hud.openLandmark === 'guard' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.setWaypoint('blacksmith');
                        engineRef.current?.closeLandmark();
                      }}
                      className="myrenthia-btn-iron inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 px-3 py-1 text-[11px] font-semibold"
                    >
                      <Hammer className="h-3 w-3 text-[#E5C17A]" aria-hidden="true" />
                      <span>Guide to Forge</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.setWaypoint('keep');
                        engineRef.current?.closeLandmark();
                      }}
                      className="myrenthia-btn-iron inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 px-3 py-1 text-[11px] font-semibold"
                    >
                      <Crown className="h-3 w-3 text-[#E5C17A]" aria-hidden="true" />
                      <span>Guide to Keep</span>
                    </button>
                  </>
                )}
                {hud.openLandmark === 'tavern' && (
                  <button
                    type="button"
                    disabled={hud.gold < TAVERN_DRINK_COST}
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.buyTavernDrink();
                    }}
                    className="myrenthia-btn-gold inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 px-3 py-1 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Beer className="h-3 w-3" aria-hidden="true" />
                    <span>Order Ale & Supper ({TAVERN_DRINK_COST}g · +1h · +15 HP)</span>
                  </button>
                )}
                {hud.openLandmark === 'inn' && (
                  <button
                    type="button"
                    disabled={hud.gold < INN_STAY_COST || isWarning}
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.restAtInn();
                    }}
                    className="myrenthia-btn-gold inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 px-3 py-1 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <BedDouble className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {isWarning
                        ? 'Cannot sleep during alert'
                        : `Rest Until Dawn (${INN_STAY_COST}g · +35 HP)`}
                    </span>
                  </button>
                )}
              </div>
            </motion.section>
          )}
      </AnimatePresence>

      {/* ===== LANDMARK MULTI-ACTION MODAL (Blacksmith, Market, Hospital, Keep, Home, Noticeboard) ===== */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' &&
          openLandmarkMeta &&
          !isBottomDialogue &&
          !hud.paused &&
          !hud.gameOver && (
          <motion.div
            key={`landmark-${hud.openLandmark}`}
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                playMenuPress();
                engineRef.current?.closeLandmark();
              }
            }}
            className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/52 p-3 backdrop-blur-[2px] sm:p-4"
          >
            <motion.div
              initial={prefersReducedMotion ? false : {scale: 0.96, y: 8}}
              animate={{scale: 1, y: 0}}
              exit={prefersReducedMotion ? undefined : {scale: 0.96, y: 8}}
              className="max-h-[88%] w-full max-w-md overflow-y-auto border border-[#C9A052]/40 bg-[#10161F]/96 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.65)] sm:p-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#C9A052]/20 pb-3">
                <div className="flex items-center gap-2.5">
                  {hud.openLandmark === 'blacksmith' && (
                    <Hammer className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  {hud.openLandmark === 'tavern' && (
                    <Beer className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  {hud.openLandmark === 'inn' && (
                    <BedDouble className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  {hud.openLandmark === 'home' && (
                    <Home className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  {hud.openLandmark === 'hospital' && (
                    <Plus className="h-5 w-5 text-[#67D9A1]" aria-hidden="true" />
                  )}
                  {hud.openLandmark === 'market' && (
                    <Store className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  {hud.openLandmark === 'keep' && (
                    <Crown className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  {hud.openLandmark === 'noticeboard' && (
                    <Calendar className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  {hud.openLandmark === 'guard' && (
                    <MessageSquare className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  <div>
                    <h2 className="myrenthia-title-gold text-base font-bold tracking-[0.08em]">
                      {openLandmarkMeta.label}
                    </h2>
                    <p className="text-[11px] text-[#B8C0C8]">{openLandmarkMeta.sub}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {(hud.openLandmark === 'blacksmith' || hud.openLandmark === 'market') && (
                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.openInventory();
                      }}
                      className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-[#E5C17A]/40 bg-[#C9A052]/16 px-2.5 text-[11px] font-semibold text-[#F6E2B3] hover:border-[#E5C17A]/70 active:scale-95"
                    >
                      <Backpack className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                      <span>Bag</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => engineRef.current?.closeLandmark()}
                    aria-label="Close"
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-white/15 text-[#D8D1C2] hover:border-[#C9A052]/50 active:scale-95"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-3 text-xs text-[#E4DDD0]">
                {hud.dialogueLine && (
                  <p className="border-l-2 border-[#E5C17A]/60 bg-white/[0.03] px-3 py-2 text-[11px] italic leading-relaxed text-[#EFE6D2]">
                    {hud.dialogueLine}
                  </p>
                )}

                {/* ALLY GUARD DIALOGUE */}
                {hud.openLandmark === 'guard' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.setWaypoint('blacksmith');
                        engineRef.current?.closeLandmark();
                      }}
                      className="myrenthia-btn-iron inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold"
                    >
                      <Hammer className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                      <span>Guide to Forge</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playMenuPress();
                        engineRef.current?.setWaypoint('keep');
                        engineRef.current?.closeLandmark();
                      }}
                      className="myrenthia-btn-iron inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold"
                    >
                      <Crown className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                      <span>Guide to Keep</span>
                    </button>
                  </div>
                )}

                {/* BLACKSMITH */}
                {hud.openLandmark === 'blacksmith' && (
                  <>
                    <div className="flex items-center justify-between text-[11px] text-[#F1D593]">
                      <span>Your Gold</span>
                      <span className="font-mono font-bold">{hud.gold}g</span>
                    </div>
                    <div className="space-y-1.5">
                      {WEAPON_ORDER.map((id) => {
                        const spec = WEAPONS[id];
                        const unlocked = hud.unlockedWeapons[id];
                        const lvl = hud.weaponLevels[id];
                        const active = hud.selectedWeapon === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => engineRef.current?.selectWeapon(id)}
                            className={`flex w-full cursor-pointer items-center justify-between border px-3 py-2 text-left transition ${
                              active
                                ? 'border-[#E5C17A]/70 bg-[#C9A052]/16'
                                : 'border-white/10 bg-white/[0.03] hover:border-[#C9A052]/40'
                            }`}
                          >
                            <div>
                              <p className="font-semibold text-[#F4ECDA]">
                                {spec.name}{' '}
                                {unlocked && (
                                  <span className="font-mono text-[10px] text-[#E5C17A]">
                                    Lv.{lvl}
                                  </span>
                                )}
                              </p>
                              <p className="text-[10px] text-[#A9B3BC]">
                                {spec.shortLabel} · {getWeaponDamage(id, lvl)} dmg
                              </p>
                            </div>
                            <span className="font-mono text-[11px] font-semibold text-[#F1D593]">
                              {unlocked ? (active ? 'Equipped' : 'Equip') : `Buy ${spec.unlockCost}g`}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={() => engineRef.current?.upgradeSelectedWeapon()}
                        className="myrenthia-btn-gold inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMax ? 'Max Level' : `Upgrade (${upgradeCost}g)`}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canRepair}
                        onClick={() => engineRef.current?.repairGate()}
                        className="myrenthia-btn-iron inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Repair +{GATE_REPAIR_AMOUNT} ({GATE_REPAIR_COST}g)</span>
                      </button>
                    </div>

                    <div className="border border-white/10 bg-white/[0.03] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold text-[#F4ECDA]">
                            Guard Armor{' '}
                            <span className="font-mono text-[10px] text-[#E5C17A]">
                              Lv.{hud.armorLevel}/{ARMOR_MAX_LEVEL}
                            </span>
                          </p>
                          <p className="text-[10px] text-[#A9B3BC]">
                            Max HP: {hud.playerMaxHp}
                            {!armorMaxed ? ` → ${getPlayerMaxHp(hud.armorLevel + 1)}` : ' (Maxed)'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!canUpgradeArmor}
                          onClick={() => engineRef.current?.upgradeArmor()}
                          className="myrenthia-btn-iron inline-flex shrink-0 cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Shield className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                          <span>{armorMaxed ? 'Maxed' : `Forge (${armorCost}g)`}</span>
                        </button>
                      </div>
                    </div>

                    <div className="border border-white/10 bg-white/[0.03] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold text-[#F4ECDA]">
                            Quiver Capacity{' '}
                            <span className="font-mono text-[10px] text-[#E5C17A]">
                              Lv.{hud.quiverLevel}/{QUIVER_MAX_LEVEL}
                            </span>
                          </p>
                          <p className="text-[10px] text-[#A9B3BC]">
                            Bolts per reload: {hud.maxAmmo}
                            {!quiverMaxed ? ` → ${getMaxAmmo(hud.quiverLevel + 1)}` : ' (Maxed)'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!canUpgradeQuiver}
                          onClick={() => engineRef.current?.upgradeQuiver()}
                          className="myrenthia-btn-iron inline-flex shrink-0 cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                          <span>{quiverMaxed ? 'Maxed' : `Expand (${quiverCost}g)`}</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* TAVERN */}
                {hud.openLandmark === 'tavern' && (
                  <>
                    <p className="text-[#C7CFD7]">
                      Share a mug of warm ale with the town watch. Passes 1 hour and restores +15 HP.
                    </p>
                    <button
                      type="button"
                      disabled={hud.gold < TAVERN_DRINK_COST}
                      onClick={() => engineRef.current?.buyTavernDrink()}
                      className="myrenthia-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Beer className="h-4 w-4" aria-hidden="true" />
                      <span>Order Ale & Supper ({TAVERN_DRINK_COST}g · +1h · +15 HP)</span>
                    </button>
                  </>
                )}

                {/* INN */}
                {hud.openLandmark === 'inn' && (
                  <>
                    <p className="text-[#C7CFD7]">
                      Rent a warm bed until dawn (06:00), save your chronicle, and restore +35 HP.
                    </p>
                    <button
                      type="button"
                      disabled={hud.gold < INN_STAY_COST || isWarning}
                      onClick={() => engineRef.current?.restAtInn()}
                      className="myrenthia-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <BedDouble className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isWarning
                          ? 'Cannot sleep during alert'
                          : `Rest Until Dawn (${INN_STAY_COST}g · save · +35 HP)`}
                      </span>
                    </button>
                  </>
                )}

                {/* GUARD HOUSE (BED: Sleep & Save / Sleep No Save / Save Only) */}
                {hud.openLandmark === 'home' && (
                  <div className="space-y-2">
                    <p className="text-[#C7CFD7]">
                      Your bed inside the Guard House. Choose how you wish to rest or save your watch.
                    </p>
                    <button
                      type="button"
                      disabled={isWarning}
                      onClick={() => engineRef.current?.sleepAtHome('dawn', true)}
                      className="myrenthia-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <BedDouble className="h-4 w-4" aria-hidden="true" />
                      <span>{isWarning ? 'Cannot sleep during alert' : 'Sleep & Save'}</span>
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isWarning}
                        onClick={() => engineRef.current?.sleepAtHome('dawn', false)}
                        className="myrenthia-btn-iron inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sleep (No Save)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.saveCheckpoint()}
                        className="myrenthia-btn-iron inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Only</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={isWarning}
                      onClick={() => engineRef.current?.sleepAtHome('week', true)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 border border-white/12 bg-white/[0.03] px-3 py-1.5 text-[11px] text-[#CFC7B8] transition hover:border-[#E5C17A]/45 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rest 1 Week (Save)</span>
                    </button>
                  </div>
                )}

                {/* HOSPITAL / INFIRMARY */}
                {hud.openLandmark === 'hospital' && (
                  <div className="space-y-2.5">
                    <div className="border border-[#67D9A1]/30 bg-[#123024]/45 px-3 py-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1.5 text-[#AEE8CB]">
                          <Heart className="h-3.5 w-3.5 fill-[#4AC789] text-[#AEE8CB]" aria-hidden="true" />
                          Your Health
                        </span>
                        <span className="font-mono font-bold text-[#E6FAF0] tabular-nums">
                          {hud.playerHp}/{hud.playerMaxHp} HP
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden bg-black/50">
                        <div
                          className="h-full bg-gradient-to-r from-[#2D8E63] to-[#67E5A9] transition-all duration-200"
                          style={{width: `${hpPct}%`}}
                        />
                      </div>
                    </div>

                    <p className="text-[#C7CFD7]">
                      The royal physician brews restorative tonics. Drink immediately to recover to full strength.
                    </p>

                    <button
                      type="button"
                      disabled={!isHurt || hud.gold < HOSPITAL_MEDICINE_COST}
                      onClick={() => engineRef.current?.buyHospitalMedicine()}
                      className="myrenthia-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {!isHurt
                          ? 'Already at Full Health'
                          : `Buy & Drink Medicine (${HOSPITAL_MEDICINE_COST}g · Full HP)`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!isHurt}
                      onClick={() => engineRef.current?.useFreeBandage()}
                      className="myrenthia-btn-iron inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Basic Herbal Bandage (Free · +25 HP)</span>
                    </button>
                  </div>
                )}

                {/* MARKET HALL */}
                {hud.openLandmark === 'market' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#F1D593]">
                      <span>Your Gold</span>
                      <span className="font-mono font-bold">{hud.gold}g</span>
                    </div>
                    <p className="text-[#C7CFD7]">
                      Merchants sell traveling remedies, vitality elixirs, and masonry for the south gate.
                    </p>
                    <button
                      type="button"
                      disabled={!isHurt || hud.gold < MARKET_TONIC_COST}
                      onClick={() => engineRef.current?.buyMarketTonic()}
                      className="myrenthia-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Heart className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {!isHurt
                          ? 'Travel Tonic (Health Full)'
                          : `Travel Tonic (${MARKET_TONIC_COST}g · +40 HP)`}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={!isHurt || hud.gold < MARKET_ELIXIR_COST}
                      onClick={() => engineRef.current?.buyMarketElixir()}
                      className="myrenthia-btn-iron inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#67D9A1]" aria-hidden="true" />
                      <span>
                        {!isHurt
                          ? 'Elixir of Vitality (Health Full)'
                          : `Elixir of Vitality (${MARKET_ELIXIR_COST}g · Full HP)`}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={hud.gateHp >= hud.gateMaxHp || hud.gold < MARKET_TIMBER_COST}
                      onClick={() => engineRef.current?.buyMarketTimber()}
                      className="myrenthia-btn-iron inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {hud.gateHp >= hud.gateMaxHp
                          ? 'Timber Crate (Gate Full)'
                          : `Timber Crate (${MARKET_TIMBER_COST}g · +50 Gate HP)`}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={hud.gateHp >= hud.gateMaxHp || hud.gold < MARKET_STONE_COST}
                      onClick={() => engineRef.current?.buyMarketStone()}
                      className="myrenthia-btn-iron inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Shield className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                      <span>
                        {hud.gateHp >= hud.gateMaxHp
                          ? 'Fortress Stone (Gate Full)'
                          : `Fortress Stone (${MARKET_STONE_COST}g · +110 Gate HP)`}
                      </span>
                    </button>
                  </div>
                )}

                {/* LORD'S KEEP / GREAT HALL (2 tabs: Ledger & Rival Kingdoms Diplomacy) */}
                {hud.openLandmark === 'keep' && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-1.5 border border-white/10 bg-black/25 p-1">
                      <button
                        type="button"
                        onClick={() => {
                          playMenuPress();
                          setKeepTab('ledger');
                        }}
                        className={`cursor-pointer py-1.5 text-[11px] font-semibold transition ${
                          keepTab === 'ledger'
                            ? 'bg-[#D7AE5A] text-[#1A1307]'
                            : 'text-[#C8C0B2] hover:bg-white/5'
                        }`}
                      >
                        Ledger
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playMenuPress();
                          setKeepTab('kingdoms');
                        }}
                        className={`inline-flex cursor-pointer items-center justify-center gap-1 py-1.5 text-[11px] font-semibold transition ${
                          keepTab === 'kingdoms'
                            ? 'bg-[#D7AE5A] text-[#1A1307]'
                            : 'text-[#C8C0B2] hover:bg-white/5'
                        }`}
                      >
                        <Flag className="h-3 w-3" aria-hidden="true" />
                        <span>Kingdoms</span>
                      </button>
                    </div>

                    {keepTab === 'ledger' ? (
                      <>
                        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                          <div className="border border-white/10 bg-white/[0.03] px-2.5 py-2">
                            <p className="text-[10px] text-[#9EA8B3]">Realm Tier</p>
                            <p className="font-semibold text-[#F4E6C3]">
                              Tier {hud.castleTier}/7 · {hud.castleName}
                            </p>
                          </div>
                          <div className="border border-white/10 bg-white/[0.03] px-2.5 py-2">
                            <p className="text-[10px] text-[#9EA8B3]">Territory</p>
                            <p className="font-mono font-semibold text-[#F4E6C3] tabular-nums">
                              {Math.round(hud.boundsHalfW * 2)}×{Math.round(34.5 - hud.boundsMinZ)}m
                            </p>
                          </div>
                          <div className="border border-white/10 bg-white/[0.03] px-2.5 py-2">
                            <p className="text-[10px] text-[#9EA8B3]">Population</p>
                            <p className="font-mono font-semibold text-[#F4E6C3] tabular-nums">
                              {hud.population}{' '}
                              <span className="text-[9.5px] font-normal text-[#A9B3BC]">
                                ({hud.citizensVisible} live)
                              </span>
                            </p>
                          </div>
                          <div className="border border-white/10 bg-white/[0.03] px-2.5 py-2">
                            <p className="text-[10px] text-[#9EA8B3]">Garrison Guards</p>
                            <p className="font-mono font-semibold text-[#F4E6C3] tabular-nums">
                              {hud.garrisonGuards}
                            </p>
                          </div>
                          <div className="border border-white/10 bg-white/[0.03] px-2.5 py-2">
                            <p className="text-[10px] text-[#9EA8B3]">Treasury</p>
                            <p className="font-mono font-semibold text-[#F1D593] tabular-nums">
                              {hud.treasury}g
                            </p>
                          </div>
                          <div className="border border-white/10 bg-white/[0.03] px-2.5 py-2">
                            <p className="text-[10px] text-[#9EA8B3]">Food Stock</p>
                            <p className="font-mono font-semibold text-[#F4E6C3] tabular-nums">
                              {hud.food}
                            </p>
                          </div>
                        </div>

                        {hud.nextTierName && hud.nextTierTreasuryCost !== null && hud.nextTierFoodReq !== null && (
                          <div className="space-y-1.5 border border-[#E5C17A]/25 bg-white/[0.03] px-3 py-2 text-[10.5px]">
                            <p className="font-semibold text-[#F1D593]">
                              Next Expansion: {hud.nextTierName}
                            </p>
                            <div>
                              <div className="flex justify-between text-[#C9C1B0] tabular-nums">
                                <span>Treasury</span>
                                <span>{hud.treasury} / {hud.nextTierTreasuryCost}g</span>
                              </div>
                              <div className="mt-0.5 h-1.5 overflow-hidden bg-black/50">
                                <div
                                  className="h-full bg-[#DFBC72]"
                                  style={{width: `${Math.min(100, (hud.treasury / Math.max(1, hud.nextTierTreasuryCost)) * 100)}%`}}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-[#C9C1B0] tabular-nums">
                                <span>Food Stock</span>
                                <span>{hud.food} / {hud.nextTierFoodReq}</span>
                              </div>
                              <div className="mt-0.5 h-1.5 overflow-hidden bg-black/50">
                                <div
                                  className="h-full bg-[#69C78F]"
                                  style={{width: `${Math.min(100, (hud.food / Math.max(1, hud.nextTierFoodReq)) * 100)}%`}}
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-[11px]">
                          <span className="text-[#9EA8B3]">Waves / Wars Won</span>
                          <span className="font-mono font-semibold text-[#F4E6C3] tabular-nums">
                            {hud.wavesWon} / {hud.warsWon}
                          </span>
                        </div>

                        <div className="border border-[#E5C17A]/25 bg-[#C9A052]/10 px-3 py-2 text-[11px]">
                          <span className="text-[#E5C17A]">Next Festival: </span>
                          <span className="text-[#F6EBD4]">{hud.nextFestivalText}</span>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-[#F1D593]">
                          <span>Your Gold (Diplomacy)</span>
                          <span className="font-mono font-bold">{hud.gold}g</span>
                        </div>
                        <div className="max-h-60 space-y-2 overflow-y-auto pr-0.5">
                          {RIVAL_ORDER.map((rid) => {
                            const spec = RIVAL_KINGDOMS[rid];
                            const st = hud.rivalKingdoms[rid];
                            const relPct = Math.max(0, Math.min(100, ((st.relation + 100) / 200) * 100));
                            const statusColor =
                              st.status === 'war'
                                ? 'bg-[#8F2424] text-[#FFD1D1]'
                                : st.status === 'hostile'
                                  ? 'bg-[#6E3420] text-[#FAD0B8]'
                                  : st.status === 'tense'
                                    ? 'bg-[#5E4E1E] text-[#F5DF9B]'
                                    : 'bg-[#1D4F39] text-[#B7F2D2]';
                            return (
                              <div
                                key={rid}
                                className="border border-white/10 bg-white/[0.03] p-2.5 text-[11px]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span
                                      className="h-3 w-3 shrink-0 rounded-full border border-white/30"
                                      style={{backgroundColor: spec.hex}}
                                      aria-hidden="true"
                                    />
                                    <div className="min-w-0">
                                      <p className="truncate font-semibold text-[#F4ECDA]">
                                        {spec.name}
                                      </p>
                                      <p className="text-[10px] text-[#A9B3BC]">
                                        {spec.specialty} · Str {st.strength}
                                      </p>
                                    </div>
                                  </div>
                                  <span
                                    className={`shrink-0 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] ${statusColor}`}
                                  >
                                    {st.status}
                                  </span>
                                </div>
                                <div className="mt-2">
                                  <div className="flex justify-between text-[10px] text-[#C6BEB0] tabular-nums">
                                    <span>Relation: {st.relation > 0 ? `+${st.relation}` : st.relation}</span>
                                    <span>Wars {st.warsFought} · Won {st.winsAgainst}</span>
                                  </div>
                                  <div className="mt-0.5 h-1.5 overflow-hidden bg-black/50">
                                    <div
                                      className="h-full transition-all duration-200"
                                      style={{width: `${relPct}%`, backgroundColor: spec.hex}}
                                    />
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={hud.gold < DIPLOMACY_GIFT_COST || st.relation >= 95}
                                  onClick={() => engineRef.current?.sendDiplomaticGift(rid)}
                                  className="myrenthia-btn-iron mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 px-2.5 py-1.5 text-[10.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                  <Gift className="h-3 w-3 text-[#E5C17A]" aria-hidden="true" />
                                  <span>
                                    {st.relation >= 95
                                      ? 'Allied Truce Secured'
                                      : `Send Diplomatic Gift (${DIPLOMACY_GIFT_COST}g · +28 rel)`}
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* NOTICEBOARD (FESTIVAL SCHEDULE) */}
                {hud.openLandmark === 'noticeboard' && (
                  <div className="space-y-2.5">
                    <div className="border border-[#E5C17A]/30 bg-[#C9A052]/10 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-[0.08em] text-[#E5C17A]">
                        Next Celebration
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#F6EBD4]">
                        {hud.nextFestivalText}
                      </p>
                    </div>
                    <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                      {FESTIVAL_SCHEDULE.map((f) => {
                        const isToday = f.season === hud.season && f.dayOfMonth === hud.dayOfMonth;
                        return (
                          <div
                            key={`${f.season}-${f.dayOfMonth}`}
                            className={`flex items-center justify-between border px-2.5 py-1.5 text-[11px] ${
                              isToday
                                ? 'border-[#E5C17A]/65 bg-[#C9A052]/18 text-[#FCE7B3]'
                                : 'border-white/10 bg-white/[0.02] text-[#CFD6DD]'
                            }`}
                          >
                            <span>{f.name}</span>
                            <span className="font-mono text-[10px] opacity-80">
                              {f.season} D{f.dayOfMonth}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== CONTEXT-GATED INVENTORY DRAWER (Combat, Blacksmith, or Market ONLY) ===== */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' &&
          hud.inventoryOpen &&
          hud.inventoryAllowed &&
          !hud.paused &&
          !hud.gameOver && (
            <motion.div
              key="gated-inventory-modal"
              initial={prefersReducedMotion ? false : {opacity: 0}}
              animate={{opacity: 1}}
              exit={prefersReducedMotion ? undefined : {opacity: 0}}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) {
                  playMenuPress();
                  engineRef.current?.closeInventory();
                }
              }}
              className="pointer-events-auto absolute inset-0 z-45 flex items-center justify-center bg-black/58 p-3 backdrop-blur-[2px] sm:p-4"
            >
              <motion.div
                initial={prefersReducedMotion ? false : {scale: 0.96, y: 8}}
                animate={{scale: 1, y: 0}}
                exit={prefersReducedMotion ? undefined : {scale: 0.96, y: 8}}
                className="max-h-[88%] w-full max-w-md overflow-y-auto border border-[#E5C17A]/45 bg-[#10161F]/97 p-4 shadow-[0_22px_64px_rgba(0,0,0,0.72)] sm:p-5"
                aria-label="Inventory"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#C9A052]/20 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Backpack className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                    <div>
                      <h2 className="myrenthia-title-gold text-base font-bold tracking-[0.08em]">
                        Inventory
                      </h2>
                      <p className="text-[11px] text-[#C8BEAA]">{hud.inventoryLockReason}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playMenuPress();
                      engineRef.current?.closeInventory();
                    }}
                    aria-label="Close inventory"
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-white/15 text-[#D8D1C2] hover:border-[#C9A052]/50 active:scale-95"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-3.5 space-y-3 text-xs text-[#E4DDD0]">
                  <div className="grid grid-cols-3 gap-2 border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px]">
                    <div>
                      <p className="text-[9.5px] uppercase tracking-[0.06em] text-[#9EA8B3]">Gold</p>
                      <p className="font-mono font-bold text-[#F5D68F]">{hud.gold}g</p>
                    </div>
                    <div>
                      <p className="text-[9.5px] uppercase tracking-[0.06em] text-[#9EA8B3]">Armor</p>
                      <p className="font-mono font-semibold text-[#F4ECDA]">
                        Lv.{hud.armorLevel} ({hud.playerMaxHp} HP)
                      </p>
                    </div>
                    <div>
                      <p className="text-[9.5px] uppercase tracking-[0.06em] text-[#9EA8B3]">Quiver</p>
                      <p className="font-mono font-semibold text-[#F4ECDA]">
                        {hud.ammo}/{hud.maxAmmo}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#E5C17A]">
                      Weapons
                    </p>
                    {WEAPON_ORDER.map((id) => {
                      const spec = WEAPONS[id];
                      const unlocked = hud.unlockedWeapons[id];
                      const lvl = hud.weaponLevels[id];
                      const active = hud.selectedWeapon === id;
                      return (
                        <button
                          key={`inv-${id}`}
                          type="button"
                          onClick={() => {
                            playMenuPress();
                            engineRef.current?.selectWeapon(id);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between border px-3 py-2 text-left transition ${
                            active
                              ? 'border-[#E5C17A]/70 bg-[#C9A052]/16'
                              : 'border-white/10 bg-white/[0.03] hover:border-[#C9A052]/40'
                          }`}
                        >
                          <div>
                            <p className="font-semibold text-[#F4ECDA]">
                              {spec.name}{' '}
                              {unlocked && (
                                <span className="font-mono text-[10px] text-[#E5C17A]">
                                  Lv.{lvl}
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-[#A9B3BC]">
                              {spec.shortLabel} · {getWeaponDamage(id, lvl)} dmg
                            </p>
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-[#F1D593]">
                            {unlocked ? (active ? 'Equipped' : 'Equip') : `Buy ${spec.unlockCost}g`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {(hud.openLandmark === 'blacksmith' || hud.activeInterior === 'blacksmith') && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={() => {
                          playMenuPress();
                          engineRef.current?.upgradeSelectedWeapon();
                        }}
                        className="myrenthia-btn-gold inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMax ? 'Max Level' : `Upgrade (${upgradeCost}g)`}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canUpgradeQuiver}
                        onClick={() => {
                          playMenuPress();
                          engineRef.current?.upgradeQuiver();
                        }}
                        className="myrenthia-btn-iron inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <RefreshCw className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
                        <span>{quiverMaxed ? 'Quiver Max' : `Quiver (${quiverCost}g)`}</span>
                      </button>
                    </div>
                  )}

                  {(hud.openLandmark === 'market' || hud.activeInterior === 'market') && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#E5C17A]">
                        Market Supplies
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!isHurt || hud.gold < MARKET_TONIC_COST}
                          onClick={() => {
                            playMenuPress();
                            engineRef.current?.buyMarketTonic();
                          }}
                          className="myrenthia-btn-gold inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 px-2 py-1.5 text-[10.5px] font-bold disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Heart className="h-3 w-3" aria-hidden="true" />
                          <span>Tonic ({MARKET_TONIC_COST}g)</span>
                        </button>
                        <button
                          type="button"
                          disabled={!isHurt || hud.gold < MARKET_ELIXIR_COST}
                          onClick={() => {
                            playMenuPress();
                            engineRef.current?.buyMarketElixir();
                          }}
                          className="myrenthia-btn-iron inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 px-2 py-1.5 text-[10.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Sparkles className="h-3 w-3 text-[#67D9A1]" aria-hidden="true" />
                          <span>Elixir ({MARKET_ELIXIR_COST}g)</span>
                        </button>
                        <button
                          type="button"
                          disabled={hud.gateHp >= hud.gateMaxHp || hud.gold < MARKET_TIMBER_COST}
                          onClick={() => {
                            playMenuPress();
                            engineRef.current?.buyMarketTimber();
                          }}
                          className="myrenthia-btn-iron inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 px-2 py-1.5 text-[10.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Shield className="h-3 w-3" aria-hidden="true" />
                          <span>Timber ({MARKET_TIMBER_COST}g)</span>
                        </button>
                        <button
                          type="button"
                          disabled={hud.gateHp >= hud.gateMaxHp || hud.gold < MARKET_STONE_COST}
                          onClick={() => {
                            playMenuPress();
                            engineRef.current?.buyMarketStone();
                          }}
                          className="myrenthia-btn-iron inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 px-2 py-1.5 text-[10.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Shield className="h-3 w-3 text-[#E5C17A]" aria-hidden="true" />
                          <span>Stone ({MARKET_STONE_COST}g)</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Pause Overlay */}
      <AnimatePresence>
        {hud.paused && !hud.gameOver && (
          <motion.div
            key="pause"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/62 backdrop-blur-sm"
          >
            <div className="w-full max-w-xs border border-[#C9A052]/40 bg-[#0F151E]/95 p-6 text-center shadow-2xl">
              <h2 className="myrenthia-title-gold text-xl font-bold tracking-[0.14em]">Paused</h2>
              <p
                onPointerDown={registerDevClockTap}
                className="mt-1 select-none text-xs text-[#AEB8C1] tabular-nums"
              >
                Year {hud.year} · {hud.season} Day {hud.dayOfMonth} · {hud.clockText}
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playMenuPress();
                    engineRef.current?.setPaused(false);
                  }}
                  className="myrenthia-btn-gold inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 text-xs font-bold"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resume Watch</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToMenu}
                  className="myrenthia-btn-iron inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 text-xs font-semibold"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Main Menu</span>
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="myrenthia-btn-exit inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-2 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Exit Game</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Defeat Overlay */}
      <AnimatePresence>
        {hud.gameOver && (
          <motion.div
            key="gameover"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[#09080A]/78 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm border border-[#B2674A]/50 bg-[#151113]/96 p-6 text-center shadow-2xl">
              <h2 className="myrenthia-title-gold text-2xl font-bold tracking-[0.12em]">
                Gate Breached
              </h2>
              <p className="mt-2 text-xs text-[#D5C9BE] tabular-nums">
                Year {hud.year} · Wave {hud.waveNumber} · {hud.totalKills} enemies defeated
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playMenuPress();
                    engineRef.current?.retryAfterDefeat();
                  }}
                  className="myrenthia-btn-gold inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Rebuild Gate</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToMenu}
                  className="myrenthia-btn-exit inline-flex min-h-[38px] cursor-pointer items-center justify-center text-xs"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Hidden Developer Cheat Drawer (mounts ONLY when unlocked & triggered; zero normal HUD buttons) */}
      <AnimatePresence>
        {devUnlocked && devDrawerOpen && hud.introPhase === 'gameplay' && (
          <>
            <div
              onPointerDown={() => {
                setDevDrawerOpen(false);
                setDevResetConfirm(false);
              }}
              className="pointer-events-auto fixed inset-0 z-45"
              aria-hidden="true"
            />
            <motion.aside
              key="dev-cheat-drawer"
              initial={prefersReducedMotion ? false : {opacity: 0, x: 24}}
              animate={{opacity: 1, x: 0}}
              exit={prefersReducedMotion ? undefined : {opacity: 0, x: 24}}
              transition={{duration: 0.16, ease: [0.22, 1, 0.36, 1]}}
              aria-label="Developer tools"
              className="pointer-events-auto fixed inset-y-2 right-2 z-50 flex w-[min(320px,calc(100%-1rem))] flex-col overflow-hidden rounded-sm border border-[#E5C17A]/48 bg-[#0B1018]/96 text-[#EAE2D0] shadow-[0_18px_48px_rgba(0,0,0,0.72)] backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#E5C17A]/22 px-3 py-2">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-bold tracking-[0.12em] text-[#F6DFA2]">
                    DEV CONSOLE
                  </p>
                  <p className="truncate font-mono text-[9.5px] text-[#AEB6C0]">
                    Holster &amp; Bag gates intact · {hud.autoSaveEnabled ? 'Auto-Save ON' : 'Auto-Save OFF'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={lockDevDrawer}
                    className="cursor-pointer rounded-sm border border-white/15 bg-white/5 px-2 py-2 font-mono text-[9.5px] text-[#CBD2DA] hover:border-[#E5C17A]/45 sm:py-1"
                  >
                    Lock
                  </button>
                  <button
                    type="button"
                    aria-label="Close developer console"
                    onClick={() => {
                      setDevDrawerOpen(false);
                      setDevResetConfirm(false);
                    }}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-white/15 bg-white/5 text-[#E8DEC8] hover:border-[#E5C17A]/55 sm:h-7 sm:w-7"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-3 py-2.5 text-[10.5px]">
              {/* Gold */}
              <section className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.09em] text-[#DFBC72]">
                  <span>Gold</span>
                  <span className="tabular-nums text-[#F6EBD4]">{hud.gold}g</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devAddGold(500)}
                    className="myrenthia-btn-iron min-h-[30px] cursor-pointer px-2 font-mono text-[10.5px] font-semibold"
                  >
                    +500g
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devAddGold(5000)}
                    className="myrenthia-btn-gold min-h-[30px] cursor-pointer px-2 font-mono text-[10.5px] font-bold"
                  >
                    +5000g
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={devGoldInput}
                    onChange={(e) => setDevGoldInput(e.target.value)}
                    aria-label="Set gold amount"
                    className="min-w-0 flex-1 rounded-sm border border-[#E5C17A]/28 bg-black/40 px-2 py-1 font-mono text-[11px] text-[#F6EBD4] tabular-nums focus:border-[#E5C17A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(devGoldInput);
                      if (Number.isFinite(val)) engineRef.current?.devSetGold(val);
                    }}
                    className="myrenthia-btn-iron cursor-pointer px-3 font-mono text-[10px] font-semibold"
                  >
                    Set
                  </button>
                </div>
              </section>

              {/* Gear & Ammo */}
              <section className="space-y-1.5 border-t border-white/10 pt-2">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.09em] text-[#DFBC72]">
                  Gear &amp; Ammo
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devMaxQuiver()}
                    className="myrenthia-btn-iron min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px]"
                  >
                    Max Quiver Lv.5
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devUnlockAndMaxWeapons()}
                    className="myrenthia-btn-iron min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px]"
                  >
                    Max Weapons
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devRefillAmmo()}
                    className="myrenthia-btn-iron min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px]"
                  >
                    Refill Ammo
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devFullHeal()}
                    className="myrenthia-btn-iron min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px]"
                  >
                    Full Heal
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devRepairGate()}
                    className="myrenthia-btn-iron col-span-2 min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px]"
                  >
                    Repair Gate ({hud.gateHp}/{hud.gateMaxHp})
                  </button>
                </div>
              </section>

              {/* Time & Cycle */}
              <section className="space-y-1.5 border-t border-white/10 pt-2">
                <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.09em] text-[#DFBC72]">
                  <span>Time &amp; Cycle</span>
                  <span className="tabular-nums text-[#C9D0D8]">
                    {hud.clockText} · {hud.season} D{hud.dayOfMonth}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devAdvanceHours(1)}
                    className="myrenthia-btn-iron min-h-[28px] cursor-pointer font-mono text-[10px]"
                  >
                    +1h
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devAdvanceHours(6)}
                    className="myrenthia-btn-iron min-h-[28px] cursor-pointer font-mono text-[10px]"
                  >
                    +6h
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devAdvanceDays(1)}
                    className="myrenthia-btn-iron min-h-[28px] cursor-pointer font-mono text-[10px]"
                  >
                    +1 Day
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devJumpTimeOfDay('dawn')}
                    className="myrenthia-btn-iron min-h-[28px] cursor-pointer font-mono text-[10px]"
                  >
                    Dawn
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devJumpTimeOfDay('dusk')}
                    className="myrenthia-btn-iron min-h-[28px] cursor-pointer font-mono text-[10px]"
                  >
                    Dusk
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devJumpTimeOfDay('night')}
                    className="myrenthia-btn-iron min-h-[28px] cursor-pointer font-mono text-[10px]"
                  >
                    Night
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {DEV_SEASONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => engineRef.current?.devSetSeason(s)}
                      className={`min-h-[26px] cursor-pointer rounded-sm border font-mono text-[9.5px] font-semibold transition ${
                        hud.season === s
                          ? 'border-[#E5C17A] bg-[#C9A052]/32 text-[#FCE7B3]'
                          : 'border-white/15 bg-white/5 text-[#CBD2DA] hover:border-[#E5C17A]/45'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </section>

              {/* Castle Tier & Wave */}
              <section className="space-y-1.5 border-t border-white/10 pt-2">
                <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.09em] text-[#DFBC72]">
                  <span>Castle Tier &amp; Wave</span>
                  <span className="tabular-nums text-[#C9D0D8]">
                    T{hud.castleTier} · {hud.threatPhase}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {DEV_TIERS.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => engineRef.current?.devSetCastleTier(tier)}
                      className={`min-h-[28px] cursor-pointer rounded-sm border font-mono text-[10.5px] font-bold tabular-nums transition ${
                        hud.castleTier === tier
                          ? 'border-[#E5C17A] bg-[#C9A052]/36 text-[#FCE7B3]'
                          : 'border-white/15 bg-white/5 text-[#CBD2DA] hover:border-[#E5C17A]/45'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devTriggerWave('monsters')}
                    className="myrenthia-btn-iron min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px]"
                  >
                    Monster Wave
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devTriggerWave('invasion')}
                    className="myrenthia-btn-iron min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px]"
                  >
                    Invasion
                  </button>
                  {isWarning && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.goToPost()}
                      className="myrenthia-btn-gold col-span-2 min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px] font-bold"
                    >
                      Launch Active Warning
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devClearWaveVictory()}
                    className="myrenthia-btn-gold col-span-2 min-h-[30px] cursor-pointer px-1.5 font-mono text-[10px] font-bold"
                  >
                    Clear / Victory
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devResetOilCooldown()}
                    className="myrenthia-btn-iron col-span-2 min-h-[28px] cursor-pointer px-1.5 font-mono text-[10px]"
                  >
                    Reset Oil CD ({hud.activeTurrets} turrets active)
                  </button>
                </div>

                {/* Weather Override */}
                <div className="pt-1">
                  <div className="mb-1 flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.08em] text-[#DFBC72]">
                    <span>Weather</span>
                    <span className="text-[#C9D0D8]">
                      {WEATHER_EFFECTS[hud.weather].label}
                      {hud.weatherOverride ? ' (pinned)' : ' (auto)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.devSetWeather(null)}
                      className={`min-h-[26px] cursor-pointer rounded-sm border font-mono text-[9.5px] font-semibold transition ${
                        hud.weatherOverride === null
                          ? 'border-[#E5C17A] bg-[#C9A052]/32 text-[#FCE7B3]'
                          : 'border-white/15 bg-white/5 text-[#CBD2DA] hover:border-[#E5C17A]/45'
                      }`}
                    >
                      Auto
                    </button>
                    {WEATHER_ORDER.map((w: WeatherState) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => engineRef.current?.devSetWeather(w)}
                        className={`min-h-[26px] cursor-pointer rounded-sm border font-mono text-[9.5px] font-semibold transition ${
                          hud.weatherOverride === w
                            ? 'border-[#E5C17A] bg-[#C9A052]/32 text-[#FCE7B3]'
                            : 'border-white/15 bg-white/5 text-[#CBD2DA] hover:border-[#E5C17A]/45'
                        }`}
                      >
                        {WEATHER_EFFECTS[w].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Wave Mutator Override */}
                <div className="pt-1">
                  <div className="mb-1 flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.08em] text-[#DFBC72]">
                    <span>Wave Mutator</span>
                    <span className="truncate pl-2 text-[#C9D0D8]">
                      {hud.mutatorOverride ? WAVE_MUTATORS[hud.mutatorOverride].name : 'Auto'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.devSetMutator(null)}
                      className={`min-h-[26px] cursor-pointer rounded-sm border px-1 font-mono text-[9.5px] font-semibold transition ${
                        hud.mutatorOverride === null
                          ? 'border-[#E5C17A] bg-[#C9A052]/32 text-[#FCE7B3]'
                          : 'border-white/15 bg-white/5 text-[#CBD2DA] hover:border-[#E5C17A]/45'
                      }`}
                    >
                      Auto
                    </button>
                    {WAVE_MUTATOR_ORDER.map((m: WaveMutatorId) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => engineRef.current?.devSetMutator(m)}
                        className={`min-h-[26px] cursor-pointer truncate rounded-sm border px-1 font-mono text-[9px] font-semibold transition ${
                          hud.mutatorOverride === m
                            ? 'border-[#E5C17A] bg-[#C9A052]/32 text-[#FCE7B3]'
                            : 'border-white/15 bg-white/5 text-[#CBD2DA] hover:border-[#E5C17A]/45'
                        }`}
                      >
                        {m === 'none' ? 'Standard' : WAVE_MUTATORS[m].name}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Safety */}
              <section className="space-y-1.5 border-t border-white/10 pt-2">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.09em] text-[#DFBC72]">
                  Safety
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devToggleAutoSave()}
                    className={`min-h-[30px] cursor-pointer rounded-sm border font-mono text-[10px] font-semibold transition ${
                      hud.autoSaveEnabled
                        ? 'border-[#67D9A1]/50 bg-[#1B4A37]/45 text-[#B4F0D1]'
                        : 'border-[#E88A5F]/50 bg-[#4E2318]/45 text-[#FAD0BE]'
                    }`}
                  >
                    Auto-Save: {hud.autoSaveEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.devForceSave()}
                    className="myrenthia-btn-iron min-h-[30px] cursor-pointer font-mono text-[10px]"
                  >
                    Save Now
                  </button>
                </div>
                {!devResetConfirm ? (
                  <button
                    type="button"
                    onClick={() => setDevResetConfirm(true)}
                    className="myrenthia-btn-exit w-full min-h-[30px] cursor-pointer font-mono text-[10px]"
                  >
                    Reset Save (Day 1)
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDevResetConfirm(false);
                        engineRef.current?.devResetSave();
                      }}
                      className="min-h-[30px] cursor-pointer rounded-sm border border-[#E26A5A] bg-[#6A2018]/80 font-mono text-[10px] font-bold text-[#FFE3DE]"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevResetConfirm(false)}
                      className="myrenthia-btn-iron min-h-[30px] cursor-pointer font-mono text-[10px]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </section>
            </div>
          </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
