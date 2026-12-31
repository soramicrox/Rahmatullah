import {useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BedDouble,
  Beer,
  Calendar,
  Coins,
  Crosshair,
  Hammer,
  Home,
  LogOut,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Timer,
  X,
} from 'lucide-react';
import {
  FESTIVAL_SCHEDULE,
  GATE_REPAIR_AMOUNT,
  GATE_REPAIR_COST,
  INN_STAY_COST,
  TAVERN_DRINK_COST,
  WEAPONS,
  WEAPON_ORDER,
  getUpgradeCost,
  getWeaponDamage,
} from './constants';
import {MyrenthiaCrest} from './MyrenthiaCrest';
import type {MyrenthiaEngine} from './MyrenthiaEngine';
import {playMenuPress} from './uiAudio';
import type {ActiveLandmark, MyrenthiaHudSnapshot, MyrenthiaLaunchMode, WeaponId} from './types';

interface GameHudProps {
  hud: MyrenthiaHudSnapshot;
  launchMode: MyrenthiaLaunchMode;
  engineRef: React.RefObject<MyrenthiaEngine | null>;
  onReturnToMenu: () => void;
  onExit: () => void;
}

const LANDMARK_META: Record<Exclude<ActiveLandmark, 'none'>, {label: string; sub: string}> = {
  blacksmith: {label: 'Blacksmith', sub: 'Buy, upgrade weapons & repair gate'},
  tavern: {label: 'Tavern & Bar', sub: 'Warm ale & supper'},
  inn: {label: "Traveler's Inn", sub: 'Private room until dawn'},
  home: {label: 'Guard House', sub: 'Checkpoint, sleep & save'},
  noticeboard: {label: 'Noticeboard', sub: 'Scheduled festivals'},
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
  const [stick, setStick] = useState({x: 0, y: 0});
  const joyPointer = useRef<number | null>(null);
  const lookPointer = useRef<{id: number; x: number; y: number} | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse), (max-width: 820px)');
    const sync = () => setTouchMode(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  const isCombat = hud.threatPhase === 'combat';
  const isWarning = hud.threatPhase === 'warning';
  const isNight = hud.timePeriod === 'Night' || hud.timePeriod === 'Dusk';

  const selId: WeaponId = hud.selectedWeapon;
  const selSpec = WEAPONS[selId];
  const selLevel = hud.weaponLevels[selId];
  const isMax = selLevel >= selSpec.maxLevel;
  const upgradeCost = getUpgradeCost(selId, selLevel);
  const canUpgrade = !isMax && hud.gold >= upgradeCost;
  const canRepair = hud.gold >= GATE_REPAIR_COST && hud.gateHp < hud.gateMaxHp;
  const gatePct = Math.max(0, Math.min(100, (hud.gateHp / Math.max(1, hud.gateMaxHp)) * 100));

  const waveRemainingSec = Math.max(0, hud.waveDurationSec - hud.waveElapsedSec);
  const waveTimePct =
    hud.waveDurationSec > 0
      ? Math.max(0, Math.min(100, (waveRemainingSec / hud.waveDurationSec) * 100))
      : 0;

  const moveJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = rect.width * 0.36;
    let x = (event.clientX - (rect.left + rect.width / 2)) / radius;
    let y = (event.clientY - (rect.top + rect.height / 2)) / radius;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    const portraitFallback = touchMode && window.innerHeight > window.innerWidth;
    if (portraitFallback) [x, y] = [y, -x];
    setStick({x: x * 24, y: y * 24});
    // X steers left/right; Y walks forward/backward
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
    engineRef.current?.setTouchMove(0, 0);
  };

  const startAimDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    lookPointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Fallback when pointer capture unavailable.
    }
  };

  const moveAimDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!lookPointer.current || lookPointer.current.id !== event.pointerId) return;
    const dx = event.clientX - lookPointer.current.x;
    const dy = event.clientY - lookPointer.current.y;
    lookPointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
    engineRef.current?.lookTouch(dx, dy);
  };

  const endAimDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointer.current?.id === event.pointerId) lookPointer.current = null;
  };

  const openLandmarkMeta = hud.openLandmark !== 'none' ? LANDMARK_META[hud.openLandmark] : null;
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

      {/* AUTOMATIC REAL-TIME DAWN INTRO TITLE (no button!) */}
      <AnimatePresence>
        {hud.introPhase !== 'gameplay' && !hud.webglError && (
          <motion.div
            key="intro-title"
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: hud.introPhase === 'intro' ? 1 : 0}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            transition={{duration: 0.75, ease: [0.22, 1, 0.36, 1]}}
            className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-[#06090D]/42 via-transparent to-[#06090D]/62 px-6 text-center"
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

      {/* Stationary Combat FPV Touch Aim Surface (no walk!) */}
      {hud.introPhase === 'gameplay' && isCombat && touchMode && !hud.paused && !hud.gameOver && (
        <div
          onPointerDown={startAimDrag}
          onPointerMove={moveAimDrag}
          onPointerUp={endAimDrag}
          onPointerCancel={endAimDrag}
          className="pointer-events-auto absolute inset-x-0 top-16 bottom-24 z-10 touch-none"
          aria-label="Drag to aim"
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
              <div className="flex items-center gap-1.5 text-[#F6E8C8]">
                {isNight ? (
                  <Moon className="h-3.5 w-3.5 text-[#9CC0F0]" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-[#F2CA74]" aria-hidden="true" />
                )}
                <span className="font-mono text-xs font-semibold tabular-nums sm:text-[13px]">
                  {hud.clockText}
                </span>
                <span className="text-[11px] text-[#D7D0C2]/80">{hud.timePeriod}</span>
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
                <Swords className="h-3.5 w-3.5 text-[#E88A5F]" aria-hidden="true" />
                <span className="font-mono text-xs font-bold tracking-[0.04em] tabular-nums sm:text-[13px]">
                  {hud.threatType === 'invasion' ? 'WAR' : 'WAVE'} {hud.waveNumber}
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
            </div>
          )}

          {/* Subtle Pause Button */}
          <button
            type="button"
            aria-label={hud.paused ? 'Resume game' : 'Pause game'}
            onClick={() => {
              playMenuPress();
              engineRef.current?.setPaused(!hud.paused);
            }}
            className="pointer-events-auto flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[#E5C17A]/25 bg-[#0A0E14]/38 text-[#E8DEC8] backdrop-blur-md transition hover:border-[#E5C17A]/55"
          >
            {hud.paused ? (
              <Play className="h-4 w-4 text-[#E5C17A]" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </header>
      )}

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
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#F49D78]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-[0.06em] text-[#FAD2C2] sm:text-[13px]">
                  {hud.threatType === 'invasion'
                    ? 'RIVAL KINGDOM INVASION'
                    : 'MONSTERS APPROACHING'}
                </p>
                <p className="truncate text-[11px] text-[#E3C1B3]">
                  Report to the south wall battlements to defend the gate.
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

      {/* ===== TOWN LANDMARK CONTEXT PROMPT (Peace/Warning only) ===== */}
      {hud.introPhase === 'gameplay' && !isCombat && nearbyMeta && hud.openLandmark === 'none' && !hud.paused && !hud.gameOver && (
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
            <span>{nearbyMeta.label}</span>
          </button>
        </div>
      )}

      {/* Spacer pushes bottom controls to bottom edge */}
      <div className="flex-1" />

      {/* ===== BOTTOM AREA ===== */}
      {hud.introPhase === 'gameplay' && (
        <div className="pointer-events-none relative z-30 flex items-end justify-between gap-3 px-3 pb-3 sm:px-5 sm:pb-4">
          {/* PEACE / WARNING MODE: ONLY mobile movement joystick (NO jump, NO fire, NO POV toggle!) */}
          {!isCombat && (
            <>
              {touchMode && !hud.paused && !hud.gameOver && hud.openLandmark === 'none' ? (
                <div
                  onPointerDown={startJoy}
                  onPointerMove={moveJoystick}
                  onPointerUp={endJoy}
                  onPointerCancel={endJoy}
                  aria-label="Movement joystick"
                  className="pointer-events-auto relative flex h-24 w-24 shrink-0 touch-none items-center justify-center rounded-full border border-[#E5C17A]/35 bg-[#0A0E14]/40 backdrop-blur-sm"
                >
                  <div
                    className="h-9 w-9 rounded-full border border-[#E5C17A]/65 bg-[#E5C17A]/28 shadow-[0_2px_10px_rgba(0,0,0,0.4)]"
                    style={{transform: `translate(${stick.x}px, ${stick.y}px)`}}
                  />
                </div>
              ) : (
                <div />
              )}
              {!touchMode && !isWarning && hud.openLandmark === 'none' && (
                <p className="rounded-sm bg-[#0A0E14]/32 px-2.5 py-1 text-[10px] tracking-[0.04em] text-[#E6DEC9]/72 backdrop-blur-sm">
                  W/S walk · A/D turn · Shift run · E interact
                </p>
              )}
            </>
          )}

          {/* COMBAT FPV MODE: Weapon selector pills + mobile FIRE button ONLY (no walk, no jump, no POV!) */}
          {isCombat && (
            <>
              <div className="pointer-events-auto mx-auto flex items-center gap-1.5 rounded-sm border border-[#E5C17A]/25 bg-[#0A0E14]/48 p-1 backdrop-blur-md">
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
                      className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold transition ${
                        selected
                          ? 'bg-[#D7AE5A] text-[#1A1307]'
                          : unlocked
                            ? 'text-[#E5DEC9] hover:bg-white/10'
                            : 'text-[#B5AEA0]/75 hover:bg-white/5'
                      }`}
                    >
                      <span className="font-mono text-[10px] opacity-75">{spec.hotkey}</span>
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

              {touchMode && !hud.paused && !hud.gameOver && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    engineRef.current?.fireWeapon();
                  }}
                  className="pointer-events-auto myrenthia-btn-gold flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center rounded-full text-xs font-bold tracking-[0.08em]"
                >
                  <Crosshair className="h-5 w-5" aria-hidden="true" />
                  <span className="mt-0.5 text-[10px]">FIRE</span>
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* ===== LANDMARK DIALOG MODAL (Blacksmith / Tavern / Inn / Home / Noticeboard) ===== */}
      <AnimatePresence>
        {hud.introPhase === 'gameplay' && openLandmarkMeta && !hud.paused && !hud.gameOver && (
          <motion.div
            key={`landmark-${hud.openLandmark}`}
            initial={prefersReducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={prefersReducedMotion ? undefined : {opacity: 0}}
            className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/52 p-4 backdrop-blur-[2px]"
          >
            <motion.div
              initial={prefersReducedMotion ? false : {scale: 0.96, y: 8}}
              animate={{scale: 1, y: 0}}
              exit={prefersReducedMotion ? undefined : {scale: 0.96, y: 8}}
              className="w-full max-w-md border border-[#C9A052]/40 bg-[#10161F]/96 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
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
                  {hud.openLandmark === 'noticeboard' && (
                    <Calendar className="h-5 w-5 text-[#E5C17A]" aria-hidden="true" />
                  )}
                  <div>
                    <h2 className="myrenthia-title-gold text-base font-bold tracking-[0.08em]">
                      {openLandmarkMeta.label}
                    </h2>
                    <p className="text-[11px] text-[#B8C0C8]">{openLandmarkMeta.sub}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => engineRef.current?.closeLandmark()}
                  aria-label="Close"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 text-[#D8D1C2] hover:border-[#C9A052]/50"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-xs text-[#E4DDD0]">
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
                  </>
                )}

                {/* TAVERN */}
                {hud.openLandmark === 'tavern' && (
                  <>
                    <p className="text-[#C7CFD7]">
                      Share a mug of warm ale with the town watch. Time passes by 1 hour.
                    </p>
                    <button
                      type="button"
                      disabled={hud.gold < TAVERN_DRINK_COST}
                      onClick={() => engineRef.current?.buyTavernDrink()}
                      className="myrenthia-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Beer className="h-4 w-4" aria-hidden="true" />
                      <span>Order Ale & Supper ({TAVERN_DRINK_COST}g)</span>
                    </button>
                  </>
                )}

                {/* INN */}
                {hud.openLandmark === 'inn' && (
                  <>
                    <p className="text-[#C7CFD7]">
                      Rent a warm bed until dawn (06:00) and automatically save your chronicle.
                    </p>
                    <button
                      type="button"
                      disabled={hud.gold < INN_STAY_COST || isWarning}
                      onClick={() => engineRef.current?.restAtInn()}
                      className="myrenthia-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <BedDouble className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isWarning ? 'Cannot sleep during alert' : `Rest Until Dawn (${INN_STAY_COST}g)`}
                      </span>
                    </button>
                  </>
                )}

                {/* GUARD HOUSE (CHECKPOINT / SAVE / SLEEP) */}
                {hud.openLandmark === 'home' && (
                  <div className="space-y-2">
                    <p className="text-[#C7CFD7]">
                      Your quarters in Myrenthia. Save your progress freely or rest to advance the calendar.
                    </p>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.saveCheckpoint()}
                      className="myrenthia-btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      <span>Save Progress Now</span>
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isWarning}
                        onClick={() => engineRef.current?.sleepAtHome('dawn')}
                        className="myrenthia-btn-iron inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sleep to Dawn</span>
                      </button>
                      <button
                        type="button"
                        disabled={isWarning}
                        onClick={() => engineRef.current?.sleepAtHome('week')}
                        className="myrenthia-btn-iron inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Rest 1 Week</span>
                      </button>
                    </div>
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
              <p className="mt-1 text-xs text-[#AEB8C1] tabular-nums">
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
    </div>
  );
}
