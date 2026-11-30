import {useEffect, useRef, type PointerEvent} from 'react';
import {Box} from 'lucide-react';

export interface Cube3DState {
  rotation: {x: number; y: number};
  autoSpin: boolean;
}

interface Cube3DLabProps {
  state: Cube3DState;
  onChange: (updater: (prev: Cube3DState) => Cube3DState) => void;
  layout?: 'focused' | 'grid';
}

export function Cube3DLab({state, onChange, layout = 'focused'}: Cube3DLabProps) {
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({x: 0, y: 0});

  useEffect(() => {
    if (!state.autoSpin) return;
    let frameId = 0;
    let lastTime = performance.now();

    const tick = (time: number) => {
      const delta = time - lastTime;
      lastTime = time;
      if (!draggingRef.current) {
        onChange((prev) => ({
          ...prev,
          rotation: {
            x: prev.rotation.x,
            y: prev.rotation.y + delta * 0.035,
          },
        }));
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [state.autoSpin, onChange]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = {x: e.clientX, y: e.clientY};
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = {x: e.clientX, y: e.clientY};

    onChange((prev) => ({
      ...prev,
      rotation: {
        x: Math.max(-85, Math.min(85, prev.rotation.x - dy * 0.65)),
        y: prev.rotation.y + dx * 0.65,
      },
    }));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const faceBase =
    'absolute inset-0 flex items-center justify-center rounded-lg border border-[var(--color-navy)]/45 text-xs font-semibold tracking-wide select-none';
  const isFocused = layout === 'focused';
  const displayY = Math.round(((state.rotation.y % 360) + 360) % 360);

  return (
    <article
      className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_2px_16px_rgba(20,33,61,0.04)] transition-colors duration-200 hover:border-[var(--color-navy)]/35 ${
        isFocused ? 'p-5 sm:p-8' : 'p-6'
      }`}
    >
      <div className={isFocused ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8' : 'space-y-4'}>
        {/* CSS 3D Stage */}
        <div className={isFocused ? 'lg:col-span-7' : ''}>
          {!isFocused && (
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--color-navy)] tabular-nums">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                  04 · CSS Spatial
                </span>
                <h3 className="mt-0.5 font-[var(--font-display)] text-lg font-semibold text-[var(--color-navy)]">
                  3D Interactive Lab
                </h3>
              </div>
              <Box className="h-4 w-4 shrink-0 text-[var(--color-navy)]" strokeWidth={1.75} />
            </div>
          )}

          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="application"
            aria-label="Interactive 3D cube stage. Drag to rotate."
            className={`playground-stage-grid relative flex w-full cursor-grab touch-none items-center justify-center overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)] active:cursor-grabbing ${
              isFocused ? 'h-[240px] sm:h-[268px]' : 'h-48'
            }`}
            style={{perspective: '620px'}}
          >
            {/* Subtle corner coordinate ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 left-3 font-mono text-[10px] font-medium text-[var(--color-text-muted)] tabular-nums"
            >
              Drag to orbit
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 right-3 font-mono text-[10px] font-semibold text-[var(--color-navy)] tabular-nums"
            >
              {state.autoSpin ? 'Auto-spin' : 'Manual'}
            </span>

            <div
              className="relative h-24 w-24"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${state.rotation.x}deg) rotateY(${state.rotation.y}deg)`,
              }}
            >
              <div
                className={`${faceBase} bg-[#14213D]/95 text-[#F1ECE3]`}
                style={{transform: 'translateZ(48px)'}}
              >
                Front
              </div>
              <div
                className={`${faceBase} bg-[#1D2F54]/95 text-[#F1ECE3]`}
                style={{transform: 'rotateY(180deg) translateZ(48px)'}}
              >
                Back
              </div>
              <div
                className={`${faceBase} bg-[#FFB020]/95 text-[#14213D]`}
                style={{transform: 'rotateY(90deg) translateZ(48px)'}}
              >
                Right
              </div>
              <div
                className={`${faceBase} bg-[#E6DFD3]/95 text-[#14213D]`}
                style={{transform: 'rotateY(-90deg) translateZ(48px)'}}
              >
                Left
              </div>
              <div
                className={`${faceBase} bg-[#F7F4EE]/95 text-[#14213D]`}
                style={{transform: 'rotateX(90deg) translateZ(48px)'}}
              >
                Top
              </div>
              <div
                className={`${faceBase} bg-[#D8CFC0]/95 text-[#14213D]`}
                style={{transform: 'rotateX(-90deg) translateZ(48px)'}}
              >
                Base
              </div>
            </div>
          </div>
        </div>

        {/* Control bay */}
        <div className={isFocused ? 'flex flex-col justify-between lg:col-span-5' : ''}>
          <div>
            {isFocused && (
              <div className="mb-5 border-b border-[var(--color-border)] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                    Experiment 04 · CSS Spatial
                  </span>
                  <Box className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
                </div>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[var(--color-navy)]">
                  3D Interactive Lab
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]">
                  Drag the cube with your mouse or finger to rotate it in 3D space.
                </p>
              </div>
            )}

            {!isFocused && (
              <p className="mb-3 text-sm leading-relaxed text-[var(--color-text-muted)]">
                Drag the cube with your mouse or finger to rotate it in 3D space.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)] px-3.5 py-2.5">
                <span className="block text-[11px] font-medium text-[var(--color-text-muted)]">Pitch (X)</span>
                <span className="mt-0.5 block font-mono text-sm font-semibold text-[var(--color-navy)] tabular-nums">
                  {Math.round(state.rotation.x)}°
                </span>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)] px-3.5 py-2.5">
                <span className="block text-[11px] font-medium text-[var(--color-text-muted)]">Yaw (Y)</span>
                <span className="mt-0.5 block font-mono text-sm font-semibold text-[var(--color-navy)] tabular-nums">
                  {displayY}°
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-4">
            <span className="font-mono text-xs text-[var(--color-text-muted)] tabular-nums">
              X {Math.round(state.rotation.x)}° · Y {displayY}°
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({...prev, autoSpin: !prev.autoSpin}))
                }
                aria-pressed={state.autoSpin}
                className={`min-h-[38px] cursor-pointer rounded-[10px] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-200 ${
                  state.autoSpin
                    ? 'bg-[var(--color-amber)] text-[var(--color-navy)] hover:bg-[var(--color-amber-hover)]'
                    : 'border border-[var(--color-border)] bg-[var(--color-linen)] text-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]'
                }`}
              >
                {state.autoSpin ? 'Auto On' : 'Auto Off'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({...prev, rotation: {x: -22, y: 34}}))
                }
                className="min-h-[38px] cursor-pointer rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-linen)] px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-[var(--color-navy)] transition-colors duration-200 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
