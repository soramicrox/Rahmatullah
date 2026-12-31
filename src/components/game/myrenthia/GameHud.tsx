import {useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  ArrowLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Crosshair,
  Hammer,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Users,
  Volume2,
} from 'lucide-react';
import {
  GATE_REPAIR_COST,
  WEAPONS,
  WEAPON_ORDER,
  getUpgradeCost,
  getWeaponDamage,
} from './constants';
import {MyrenthiaCrest} from './MyrenthiaCrest';
import type {MyrenthiaEngine} from './MyrenthiaEngine';
import {playMenuHover, playMenuPress} from './uiAudio';
import type {MyrenthiaHudSnapshot, MyrenthiaLaunchMode, WeaponId} from './types';

interface GameHudProps {
  hud: MyrenthiaHudSnapshot;
  launchMode: MyrenthiaLaunchMode;
  engineRef: React.RefObject<MyrenthiaEngine | null>;
  onReturnToMenu: () => void;
  onExit: () => void;
}

export function GameHud({hud, launchMode, engineRef, onReturnToMenu, onExit}: GameHudProps) {
  const prefersReducedMotion = useReducedMotion();
  const [touchMode, setTouchMode] = useState(false);
  const [kitOpen, setKitOpen] = useState(false);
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

  const selId: WeaponId = hud.selectedWeapon;
  const selSpec = WEAPONS[selId];
  const selLevel = hud.weaponLevels[selId];
  const isMax = selLevel >= selSpec.maxLevel;
  const upgradeCost = getUpgradeCost(selId, selLevel);
  const canUpgrade = !isMax && hud.gold >= upgradeCost;
  const canRepair = hud.gold >= GATE_REPAIR_COST && hud.gateHp < hud.gateMaxHp;
  const gatePct = Math.max(0, Math.min(100, (hud.gateHp / Math.max(1, hud.gateMaxHp)) * 100));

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

  const startLook = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    lookPointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore.
    }
  };

  const moveLook = (event: ReactPointerEvent<HTMLDivElement>) => {
    const p = lookPointer.current;
    if (!p || p.id !== event.pointerId) return;
    const dx = event.clientX - p.x;
    const dy = event.clientY - p.y;
    lookPointer.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
    const portraitFallback = touchMode && window.innerHeight > window.innerWidth;
    engineRef.current?.lookTouch(portraitFallback ? dy : dx, portraitFallback ? -dx : dy);
  };

  const endLook = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointer.current?.id === event.pointerId) lookPointer.current = null;
  };

  if (hud.webglError) {
    return (
      <div className="pointer-events-auto absolute inset-0 z-20 grid place-items-center bg-[#080B0F]/95 p-6 text-center">
        <div className="max-w-md rounded-md border border-[#C89B49]/40 bg-[#10161D] p-7">
          <h2 className="myrenthia-title-gold text-xl font-bold tracking-[0.1em]">Renderer Unavailable</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#C6CFD7]">{hud.webglError}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" onClick={onReturnToMenu} className="myrenthia-btn-iron px-5 py-2.5 text-sm font-semibold">
              Main Menu
            </button>
            <button type="button" onClick={onExit} className="myrenthia-btn-exit px-5 py-2.5 text-sm font-medium">
              Exit
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Real-time in-engine dawn intro & 1.5s camera lerp overlay
  if (hud.introPhase !== 'gameplay') {
    return (
      <AnimatePresence>
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between overflow-hidden select-none">
          {/* Subtle cinematic top matte band */}
          <motion.div
            aria-hidden="true"
            initial={prefersReducedMotion ? false : {opacity: 0, y: -16}}
            animate={{
              opacity: hud.introPhase === 'intro' ? 1 : 0,
              y: hud.introPhase === 'intro' ? 0 : -24,
            }}
            transition={{duration: prefersReducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1]}}
            className="h-10 w-full bg-gradient-to-b from-[#06090D]/88 to-transparent sm:h-16"
          />

          {/* Subtle cinematic title & Start Watch action */}
          <motion.div
            initial={prefersReducedMotion ? false : {opacity: 0, y: 18}}
            animate={{
              opacity: hud.introPhase === 'intro' ? 1 : 0,
              y: hud.introPhase === 'intro' ? 0 : 12,
            }}
            transition={{
              duration: prefersReducedMotion ? 0 : hud.introPhase === 'intro' ? 0.95 : 0.45,
              delay: hud.introPhase === 'intro' && !prefersReducedMotion ? 0.35 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex flex-col items-center px-6 pb-8 text-center sm:pb-12"
          >
            <MyrenthiaCrest className="h-10 w-10 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] sm:h-12 sm:w-12" />
            <h1 className="myrenthia-title-gold mt-3 text-[clamp(2rem,5.2vw,4rem)] font-bold leading-none tracking-[0.22em]">
              Myrenthia
            </h1>
            <p className="mt-2.5 text-xs tracking-[0.06em] text-[#EFE8D9]/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-sm">
              {launchMode === 'new'
                ? 'Dawn breaks over the south wall. Your watch begins.'
                : `Year ${hud.year} · ${hud.season} · ${hud.castleName}`}
            </p>

            <button
              type="button"
              onMouseEnter={playMenuHover}
              onMouseDown={playMenuPress}
              onClick={() => engineRef.current?.startWatch()}
              className={`myrenthia-btn-gold group mt-6 inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap px-8 py-3 text-sm font-bold tracking-[0.08em] sm:min-h-[52px] sm:px-10 sm:text-[15px] ${
                hud.introPhase === 'intro' ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
              }`}
            >
              <span>{launchMode === 'new' ? 'Start Watch' : 'Resume Watch'}</span>
              <ChevronRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </button>
          </motion.div>

          {/* Subtle bottom gradient grounding the title legibly over dawn stone */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-56 bg-gradient-to-t from-[#070A0F]/82 via-[#070A0F]/38 to-transparent transition-opacity duration-500"
            style={{opacity: hud.introPhase === 'intro' ? 1 : 0}}
          />
        </div>
      </AnimatePresence>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden text-[#F3EEE2] select-none">
      {/* Touch open-screen orbit drag surface */}
      {touchMode && !hud.gameOver && !hud.paused && (
        <div
          aria-label="Drag to aim camera"
          onPointerDown={startLook}
          onPointerMove={moveLook}
          onPointerUp={endLook}
          onPointerCancel={endLook}
          className="pointer-events-auto fixed top-12 right-24 bottom-20 left-24 z-0 touch-none"
        />
      )}

      {/* Subtle center aim reticle */}
      {!hud.gameOver && !hud.paused && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{opacity: hud.weaponCooldownRatio > 0.15 ? 0.38 : 0.82}}
        >
          <Crosshair className="h-6 w-6 text-[#F4DDA1] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]" strokeWidth={1.5} />
        </div>
      )}

      {/* TOP BAR — Single clean AAA dark-iron ledger */}
      <header className="pointer-events-auto absolute top-2.5 right-3 left-3 flex items-center justify-between gap-2 rounded-md border border-[#C89B49]/35 bg-[#0C1117]/88 px-3 py-1.5 backdrop-blur-md sm:top-3.5 sm:right-5 sm:left-5 sm:px-4 sm:py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => engineRef.current?.setPaused(!hud.paused)}
            aria-label={hud.paused ? 'Resume game' : 'Pause game'}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/[0.04] text-[#F3EEE2] transition-colors hover:border-[#C89B49]/65"
          >
            {hud.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <span className="myrenthia-font-display hidden text-xs font-bold tracking-[0.14em] text-[#E5C17A] sm:inline">
            Myrenthia
          </span>
          <span className="truncate text-[11px] font-medium text-[#CFD6DC] tabular-nums sm:text-xs">
            Year {hud.year} · Mo {hud.month} · Day {hud.day} · {hud.season}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-[11px] font-semibold tabular-nums sm:gap-5 sm:text-xs">
          <span className="hidden items-center gap-1.5 text-[#D8CFC0] md:inline-flex">
            <Shield className="h-3.5 w-3.5 text-[#C89B49]" aria-hidden="true" />
            {hud.castleName} (T{hud.castleTier})
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#F1D593]">
            <Swords className="h-3.5 w-3.5" aria-hidden="true" />
            {hud.waveActive ? `Wave ${hud.waveNumber} · ${hud.enemiesRemaining}` : `Wave in ${hud.nextWaveDays}d`}
          </span>
          <span className="inline-flex items-center gap-1 text-[#F6D37C]">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            {hud.gold}g
          </span>
        </div>
      </header>

      {/* LEFT STATUS — Compact Guard & Autonomous AI Kingdom Ledger */}
      <aside className={`absolute top-14 left-3 z-10 w-[190px] sm:top-[64px] sm:left-5 sm:w-[224px] ${touchMode ? 'pointer-events-none' : 'pointer-events-auto'}`}>
        <div className="rounded-md border border-[#C89B49]/30 bg-[#0C1117]/84 p-2.5 backdrop-blur-md sm:p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#D9D2C4] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[#C89B49]" aria-hidden="true" />
              Gate
            </span>
            <span>{hud.gateHp}/{hud.gateMaxHp}</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
            <div
              className="h-full rounded-full transition-[width] duration-150"
              style={{
                width: `${gatePct}%`,
                background: gatePct > 45 ? '#C89B49' : '#D9534F',
              }}
            />
          </div>

          {!touchMode && (
            <>
              <div className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-[#C2CCD4] tabular-nums">
                <p className="font-semibold text-[#E5C17A]">Autonomous Realm</p>
                <div className="mt-1.5 flex justify-between"><span>Population</span><strong className="text-[#F3EEE2]">{hud.population}</strong></div>
                <div className="mt-1 flex justify-between"><span>Treasury</span><strong className="text-[#F3EEE2]">{hud.treasury}g{hud.nextTierCost ? ` / ${hud.nextTierCost}g` : ''}</strong></div>
                <div className="mt-1 flex justify-between"><span>Food stores</span><strong className="text-[#F3EEE2]">{hud.food}</strong></div>
                <div className="mt-1 flex justify-between">
                  <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />AI Archers</span>
                  <strong className="text-[#F3EEE2]">{hud.garrisonArchers}</strong>
                </div>
                <div className="mt-1 flex justify-between"><span>Kills · Wins</span><strong className="text-[#F3EEE2]">{hud.totalKills} · {hud.wavesWon}</strong></div>
              </div>
            </>
          )}

          {!hud.waveActive && !hud.gameOver && (
            <button
              type="button"
              onClick={() => engineRef.current?.callWaveNow()}
              className="pointer-events-auto myrenthia-btn-gold mt-2.5 inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-bold tracking-[0.04em]"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sound Horn (Wave)</span>
            </button>
          )}
        </div>
      </aside>

      {/* RIGHT ARMORY — Weapons, Upgrade & Gate Repair */}
      <aside className="pointer-events-auto absolute top-14 right-3 z-10 w-[166px] sm:top-[64px] sm:right-5 sm:w-[228px]">
        {touchMode && (
          <button
            type="button"
            onClick={() => setKitOpen((o) => !o)}
            className="myrenthia-btn-iron inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center px-3 py-1 text-[11px] font-semibold"
          >
            {kitOpen ? 'Close Kit' : `${selSpec.name} · Lv.${selLevel}`}
          </button>
        )}

        <div className={`rounded-md border border-[#C89B49]/30 bg-[#0C1117]/84 p-3 backdrop-blur-md ${touchMode ? (kitOpen ? 'mt-1.5 block' : 'hidden') : 'block'}`}>
          <p className="text-[11px] font-semibold text-[#E5C17A]">Guard Armory</p>

          <div className="mt-2 flex flex-col gap-1.5">
            {WEAPON_ORDER.map((id) => {
              const spec = WEAPONS[id];
              const unlocked = hud.unlockedWeapons[id];
              const active = hud.selectedWeapon === id;
              const lvl = hud.weaponLevels[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => engineRef.current?.selectWeapon(id)}
                  className={`flex min-h-[34px] w-full cursor-pointer items-center justify-between rounded border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                    active
                      ? 'border-[#E5C17A]/85 bg-[#C89B49]/22 text-[#FAF4E8]'
                      : 'border-white/12 bg-white/[0.03] text-[#C6CFD7] hover:border-[#C89B49]/45'
                  }`}
                >
                  <span className="font-semibold">
                    {spec.hotkey}. {spec.name}
                  </span>
                  <span className="font-mono text-[10px] text-[#E5C17A] tabular-nums">
                    {unlocked ? `Lv.${lvl} · ${getWeaponDamage(id, lvl)}` : `${spec.unlockCost}g`}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!canUpgrade}
            onClick={() => engineRef.current?.upgradeSelectedWeapon()}
            className="myrenthia-btn-iron mt-2.5 inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold"
          >
            <ChevronUp className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
            <span>{isMax ? `${selSpec.name} Max` : `Upgrade · ${upgradeCost}g`}</span>
          </button>

          <button
            type="button"
            disabled={!canRepair}
            onClick={() => engineRef.current?.repairGate()}
            className="myrenthia-btn-iron mt-1.5 inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold"
          >
            <Hammer className="h-3.5 w-3.5 text-[#E5C17A]" aria-hidden="true" />
            <span>Repair Gate · {GATE_REPAIR_COST}g</span>
          </button>

          {!touchMode && (
            <p className="mt-2.5 border-t border-white/10 pt-2 text-[10.5px] leading-relaxed text-[#9DA7B0]">
              WASD move · Shift run · Space jump · Drag aim · Click / F fire
            </p>
          )}
        </div>
      </aside>

      {/* Bottom Event Banner */}
      {hud.banner && !hud.gameOver && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 max-w-[min(560px,calc(100%-24px))] -translate-x-1/2 rounded-md border border-[#C89B49]/40 bg-[#0B1016]/88 px-4 py-2 text-center text-xs font-medium text-[#F2E9D8] backdrop-blur-md sm:bottom-5 sm:text-[13px]">
          {hud.banner}
        </div>
      )}

      {/* MOBILE LANDSCAPE TOUCH CONTROLS */}
      {touchMode && !hud.gameOver && !hud.paused && (
        <>
          <div
            role="application"
            aria-label="Movement joystick"
            onPointerDown={startJoy}
            onPointerMove={(e) => {
              if (joyPointer.current === e.pointerId) moveJoystick(e);
            }}
            onPointerUp={endJoy}
            onPointerCancel={endJoy}
            className="pointer-events-auto absolute bottom-3 left-3 z-20 grid h-20 w-20 touch-none place-items-center rounded-full border border-[#E5C17A]/45 bg-[#0A0E13]/58 backdrop-blur-sm"
          >
            <div
              className="h-10 w-10 rounded-full border border-[#F3DCA2]/70 bg-[#C89B49]/45"
              style={{transform: `translate(${stick.x}px, ${stick.y}px)`}}
            />
          </div>

          <div className="pointer-events-auto absolute right-3 bottom-3 z-20 flex items-end gap-2">
            <button
              type="button"
              aria-label="Jump"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.jump();
              }}
              className="myrenthia-btn-iron grid h-12 w-14 touch-none place-items-center text-[10px] font-bold"
            >
              JUMP
            </button>
            <button
              type="button"
              aria-label="Fire weapon"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.fireWeapon();
              }}
              className="myrenthia-btn-gold grid h-14 w-16 touch-none place-items-center text-[11px] font-bold"
            >
              FIRE
            </button>
          </div>
        </>
      )}

      {/* PAUSE OVERLAY */}
      {hud.paused && !hud.gameOver && (
        <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-[#070A0E]/72 p-6 backdrop-blur-sm">
          <div className="flex w-full max-w-xs flex-col items-center rounded-md border border-[#C89B49]/45 bg-[#0D131A]/95 p-7 text-center">
            <h2 className="myrenthia-title-gold text-2xl font-bold tracking-[0.14em]">Paused</h2>
            <p className="mt-1.5 text-xs text-[#B9C3CC] tabular-nums">
              Year {hud.year} · Day {hud.day} · {hud.castleName}
            </p>
            <div className="mt-6 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.setPaused(false)}
                className="myrenthia-btn-gold min-h-[44px] w-full cursor-pointer text-sm font-bold"
              >
                Resume Watch
              </button>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="myrenthia-btn-iron inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 text-sm font-semibold"
              >
                <ArrowLeft className="h-4 w-4 text-[#E5C17A]" />
                Main Menu
              </button>
              <button
                type="button"
                onClick={onExit}
                className="myrenthia-btn-exit inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 text-sm font-medium"
              >
                <LogOut className="h-4 w-4" />
                Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEFEAT OVERLAY */}
      {hud.gameOver && (
        <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-[#070A0E]/78 p-6 backdrop-blur-sm">
          <div className="flex w-full max-w-sm flex-col items-center rounded-md border border-[#C89B49]/50 bg-[#0D131A]/96 p-7 text-center">
            <h2 className="myrenthia-title-gold text-2xl font-bold tracking-[0.14em]">Gate Fallen</h2>
            <p className="mt-2 text-sm text-[#CFD6DC]">
              The south gate broke on Wave {hud.waveNumber} (Year {hud.year}, Day {hud.day}).
            </p>
            <p className="mt-1 text-xs text-[#9EA9B3] tabular-nums">
              {hud.totalKills} enemies defeated · {hud.wavesWon} waves held
            </p>
            <div className="mt-6 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.retryAfterDefeat()}
                className="myrenthia-btn-gold inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 text-sm font-bold"
              >
                <RotateCcw className="h-4 w-4" />
                Rebuild &amp; Hold Again
              </button>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="myrenthia-btn-iron inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 text-sm font-semibold"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
