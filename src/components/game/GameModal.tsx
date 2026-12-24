import {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  Award,
  Castle,
  Play,
  RotateCcw,
  ShieldAlert,
  Trophy,
} from 'lucide-react';
import {
  LOADING_TIPS,
  formatDuration,
  getDifficultyById,
  getFactionById,
  getMapById,
  loadGraphicsQuality,
  type BuildingType,
  type CommandStance,
  type GameHudSnapshot,
  type SkirmishConfig,
  type UnitType,
} from './gameData';
import type {CrusaderEngine} from './CrusaderEngine';
import {GameHUD} from './GameHUD';

interface GameModalProps {
  config: SkirmishConfig;
  onClose: () => void;
  onStatsUpdated: () => void;
}

export function GameModal({config, onClose, onStatsUpdated}: GameModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CrusaderEngine | null>(null);

  const [sessionId, setSessionId] = useState(0);
  const [loadPercent, setLoadPercent] = useState(0);
  const [loadLabel, setLoadLabel] = useState('Initializing WebGL Engine...');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);
  const [snapshot, setSnapshot] = useState<GameHudSnapshot | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const mapDef = getMapById(config.mapId);
  const playerFaction = getFactionById(config.playerFaction);
  const difficultyDef = getDifficultyById(config.difficulty);

  // Lock page scrolling while fullscreen game modal is mounted
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Rotate loading screen tips every 2.8s while loading/ready
  useEffect(() => {
    if (snapshot?.phase === 'playing' || snapshot?.phase === 'victory' || snapshot?.phase === 'defeat') {
      return;
    }
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % LOADING_TIPS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [snapshot?.phase]);

  // Dynamic import of Babylon.js engine ONLY when Launch Battle opens this modal
  useEffect(() => {
    let cancelled = false;
    setLoadPercent(0);
    setLoadLabel('Initializing WebGL Engine...');
    setLoadError(null);
    setSnapshot(null);
    setShowExitConfirm(false);

    const mountEngine = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      try {
        const mod = await import('./CrusaderEngine');
        if (cancelled) return;

        const quality = loadGraphicsQuality();
        const instance = new mod.CrusaderEngine(canvas, config, quality, (next) => {
          if (cancelled) return;
          setSnapshot(next);
          if (next.phase === 'victory' || next.phase === 'defeat') {
            onStatsUpdated();
          }
        });
        engineRef.current = instance;

        await instance.init(({percent, label}) => {
          if (cancelled) return;
          setLoadPercent(percent);
          setLoadLabel(label);
        });
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : 'Unable to initialize WebGL 3D engine on this device.';
          setLoadError(message);
        }
      }
    };

    void mountEngine();

    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [config, sessionId, onStatsUpdated]);

  const handleEnterBattlefield = () => {
    engineRef.current?.enterBattlefield();
  };

  const handleRetry = () => {
    engineRef.current?.dispose();
    engineRef.current = null;
    setSessionId((prev) => prev + 1);
  };

  const handleRequestExit = () => {
    if (snapshot?.phase === 'playing') {
      setShowExitConfirm(true);
    } else {
      onClose();
    }
  };

  const phase = snapshot?.phase ?? 'loading';
  const showLoadingOverlay = phase === 'loading' || phase === 'ready';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sand & Crown 3D Battle"
      className="fixed inset-0 z-50 overflow-hidden bg-[#0F1E36] text-[#FAF8F3]"
    >
      {/* Fullscreen WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none outline-none"
      />

      {/* Gameplay HUD */}
      {snapshot && phase === 'playing' && (
        <GameHUD
          snapshot={snapshot}
          config={config}
          onSelectBuild={(t: BuildingType | null) => engineRef.current?.selectBuild(t)}
          onRecruitUnit={(t: UnitType) => engineRef.current?.recruitUnit(t)}
          onSetStance={(s: CommandStance) => engineRef.current?.setStance(s)}
          onRotateCamera={() => engineRef.current?.rotateCamera90(1)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleQuality={() => engineRef.current?.toggleGraphicsQuality()}
          onRequestExit={handleRequestExit}
        />
      )}

      {/* REAL PRE-RENDER LOADING SCREEN */}
      {showLoadingOverlay && (
        <div
          className={`fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0F1E36] px-6 transition-opacity duration-500 ${
            phase === 'ready' ? 'bg-[#0F1E36]/86 backdrop-blur-sm' : ''
          }`}
        >
          {/* Subtle geometric backdrop lines */}
          <div
            aria-hidden="true"
            className="launcher-grid-pattern pointer-events-none absolute inset-0 opacity-60"
          />

          <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
            {/* Stylized Castle Crest Emblem */}
            <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#F5A623]/40 bg-[#15294A] shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
              <div
                aria-hidden="true"
                className="absolute inset-1.5 rounded-xl border border-[#FAF8F3]/10"
              />
              <Castle className="h-10 w-10 text-[#F5A623]" strokeWidth={1.6} />
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 h-3 w-3 rotate-45 border border-[#0F1E36] bg-[#F5A623]"
              />
            </div>

            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5A623]">
              {mapDef.name} · {difficultyDef.label}
            </p>
            <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#FAF8F3] sm:text-3xl">
              Sand &amp; Crown<span className="text-[#F5A623]">.</span>
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Leading the <span className="font-semibold text-white">{playerFaction.name}</span>
            </p>

            {loadError ? (
              <div className="mt-7 w-full rounded-2xl border border-rose-400/35 bg-rose-950/50 p-5 text-left">
                <p className="text-sm font-semibold text-rose-200">WebGL Error</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-100/80">{loadError}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-4 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[#FAF8F3] px-4 py-2 text-sm font-semibold text-[#0F1E36]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                  <span>Return to Projects</span>
                </button>
              </div>
            ) : (
              <>
                {/* Animated Amber Progress Bar */}
                <div className="mt-8 w-full">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{loadLabel}</span>
                    <span className="font-mono font-bold text-[#F5A623] tabular-nums">
                      {loadPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-[#0A1527]">
                    <div
                      className="h-full rounded-full bg-[#F5A623] shadow-[0_0_14px_rgba(245,166,35,0.65)] transition-all duration-300 ease-out"
                      style={{width: `${loadPercent}%`}}
                    />
                  </div>
                </div>

                {/* Action Button at 100% */}
                {phase === 'ready' ? (
                  <button
                    type="button"
                    onClick={handleEnterBattlefield}
                    className="mt-7 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[12px] bg-[#F5A623] px-6 py-3 text-base font-bold text-[#0F1E36] shadow-[0_10px_28px_rgba(245,166,35,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#FFB73B]"
                  >
                    <Play className="h-4.5 w-4.5 fill-[#0F1E36]" strokeWidth={2} />
                    <span>Tap to Enter Battlefield</span>
                  </button>
                ) : (
                  <div className="mt-6 flex items-center gap-2 text-xs text-slate-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F5A623]" />
                    <span>Pre-warming shaders &amp; shadow buffers</span>
                  </div>
                )}

                {/* Rotating Gameplay Tip */}
                <div className="mt-8 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs leading-relaxed text-slate-300">
                  <span className="mr-1.5 font-mono font-bold text-[#F5A623]">TIP</span>
                  {LOADING_TIPS[tipIndex]}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT OVERLAY */}
      {(phase === 'victory' || phase === 'defeat') && snapshot?.matchSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/82 p-5 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#F5A623]/35 bg-[#122442] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.5)] sm:p-8">
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
                snapshot.matchSummary.victory
                  ? 'bg-[#F5A623]/20 text-[#F5A623]'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {snapshot.matchSummary.victory ? (
                <Trophy className="h-8 w-8" strokeWidth={1.85} />
              ) : (
                <ShieldAlert className="h-8 w-8" strokeWidth={1.85} />
              )}
            </div>

            <h2 className="mt-4 font-[var(--font-display)] text-3xl font-bold tracking-[-0.02em] text-[#FAF8F3]">
              {snapshot.matchSummary.victory ? 'Victory!' : 'Keep Fallen'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              {snapshot.matchSummary.victory
                ? `The enemy citadel at ${mapDef.name} has crumbled before your banner.`
                : 'Your stronghold was breached. Rebuild and hold the chokepoint.'}
            </p>

            {snapshot.matchSummary.isNewRecord && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#F5A623]/40 bg-[#F5A623]/15 px-3 py-1 text-xs font-bold text-[#F5A623]">
                <Award className="h-3.5 w-3.5" strokeWidth={2} />
                <span>New Fastest Victory!</span>
              </div>
            )}

            <dl className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#0B172B] p-4 text-left">
              <div>
                <dt className="font-mono text-[10px] uppercase text-slate-400">Time</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold text-[#FAF8F3] tabular-nums">
                  {formatDuration(snapshot.matchSummary.elapsedSeconds)}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-slate-400">Defeated</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold text-[#F5A623] tabular-nums">
                  {snapshot.matchSummary.enemiesDefeated}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-slate-400">Buildings</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold text-[#FAF8F3] tabular-nums">
                  {snapshot.matchSummary.buildingsConstructed}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-slate-400">Trained</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold text-[#FAF8F3] tabular-nums">
                  {snapshot.matchSummary.unitsTrained}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[#F5A623] px-4 py-2.5 text-sm font-bold text-[#0F1E36] transition-colors hover:bg-[#FFB73B]"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2} />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-white/20 bg-white/8 px-4 py-2.5 text-sm font-semibold text-[#FAF8F3] transition-colors hover:bg-white/15"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                <span>Projects</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INLINE EXIT CONFIRMATION */}
      {showExitConfirm && phase === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/75 p-5 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#122442] p-6 text-center shadow-2xl">
            <h3 className="font-[var(--font-display)] text-xl font-bold text-[#FAF8F3]">
              Abandon Skirmish?
            </h3>
            <p className="mt-2 text-sm text-slate-300">
              Current battlefield progress will be lost when returning to the Projects page.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-[11px] bg-[#F5A623] px-4 text-sm font-bold text-[#0F1E36] hover:bg-[#FFB73B]"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-[11px] border border-white/20 bg-white/10 px-4 text-sm font-semibold text-[#FAF8F3] hover:bg-white/20"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
