import type {PointerEvent} from 'react';
import {Shapes} from 'lucide-react';

export interface InteractiveVisualsState {
  offset: {x: number; y: number};
  pulseCount: number;
}

interface InteractiveVisualsLabProps {
  state: InteractiveVisualsState;
  onChange: (updater: (prev: InteractiveVisualsState) => InteractiveVisualsState) => void;
  layout?: 'focused' | 'grid';
}

export function InteractiveVisualsLab({
  state,
  onChange,
  layout = 'focused',
}: InteractiveVisualsLabProps) {
  const updateOffset = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    onChange((prev) => ({
      ...prev,
      offset: {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      },
    }));
  };

  const isFocused = layout === 'focused';

  return (
    <article
      className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white shadow-[0_2px_16px_rgba(15,36,71,0.03)] transition-colors duration-200 hover:border-[#28018a]/35 ${
        isFocused ? 'p-5 sm:p-8' : 'p-6'
      }`}
    >
      <div className={isFocused ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8' : 'space-y-4'}>
        {/* Kinetic stage */}
        <div className={isFocused ? 'lg:col-span-7' : ''}>
          {!isFocused && (
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[#28018a] tabular-nums">
                  05 · Pointer Kinetics
                </span>
                <h3 className="mt-0.5 font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
                  Interactive Visuals
                </h3>
              </div>
              <Shapes className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
            </div>
          )}

          <div
            onPointerMove={updateOffset}
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
              const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
              onChange((prev) => ({
                offset: {
                  x: Math.max(-1, Math.min(1, nx)),
                  y: Math.max(-1, Math.min(1, ny)),
                },
                pulseCount: prev.pulseCount + 1,
              }));
            }}
            onPointerLeave={() =>
              onChange((prev) => ({...prev, offset: {x: 0, y: 0}}))
            }
            className={`playground-stage-grid relative flex w-full cursor-crosshair touch-none items-center justify-center overflow-hidden rounded-xl border border-[#dfe4ec] bg-[#f7f8fa] ${
              isFocused ? 'h-[240px] sm:h-[268px]' : 'h-48'
            }`}
          >
            {/* Subtle axis crosshairs */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 w-[1px] bg-[#dfe4ec]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] bg-[#dfe4ec]"
            />

            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 left-3 font-mono text-[10px] font-medium text-[#4b5565]"
            >
              Move or tap to pulse
            </span>

            <div
              className="pointer-events-none absolute h-28 w-28 rounded-full border-2 border-[#28018a]/25 transition-transform duration-300 ease-out"
              style={{
                transform: `translate(${state.offset.x * 22}px, ${state.offset.y * 16}px) scale(${
                  1 + (state.pulseCount % 2) * 0.08
                })`,
              }}
            />
            <div
              className="pointer-events-none absolute h-16 w-16 rounded-2xl bg-[#28018a]/15 transition-transform duration-200 ease-out"
              style={{
                transform: `translate(${state.offset.x * 38}px, ${state.offset.y * 28}px) rotate(${
                  45 + state.offset.x * 30
                }deg)`,
              }}
            />
            <div
              className="pointer-events-none absolute h-9 w-9 rounded-full bg-[#28018a] shadow-md transition-transform duration-150 ease-out"
              style={{
                transform: `translate(${state.offset.x * 54}px, ${state.offset.y * 38}px)`,
              }}
            />
            <div
              className="pointer-events-none absolute h-4 w-4 rounded-sm bg-[#0f2447] transition-transform duration-100 ease-out"
              style={{
                transform: `translate(${-state.offset.x * 42}px, ${-state.offset.y * 26}px) rotate(${
                  state.offset.y * 45
                }deg)`,
              }}
            />
          </div>
        </div>

        {/* Control bay */}
        <div className={isFocused ? 'flex flex-col justify-between lg:col-span-5' : ''}>
          <div>
            {isFocused && (
              <div className="mb-5 border-b border-[#eef1f5] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                    Experiment 05 · Pointer Kinetics
                  </span>
                  <Shapes className="h-4 w-4 text-[#28018a]" strokeWidth={1.75} />
                </div>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[#0f2447]">
                  Interactive Visuals
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#4b5565]">
                  Move your cursor or touch inside the frame to guide the shapes.
                </p>
              </div>
            )}

            {!isFocused && (
              <p className="mb-3 text-sm leading-relaxed text-[#4b5565]">
                Move your cursor or touch inside the frame to guide the shapes.
              </p>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-[#eef1f5] bg-[#f7f8fa] px-3 py-2.5">
                <span className="block text-[11px] font-medium text-[#4b5565]">Axis X</span>
                <span className="mt-0.5 block font-mono text-xs font-semibold text-[#0f2447] tabular-nums sm:text-sm">
                  {state.offset.x.toFixed(2)}
                </span>
              </div>
              <div className="rounded-xl border border-[#eef1f5] bg-[#f7f8fa] px-3 py-2.5">
                <span className="block text-[11px] font-medium text-[#4b5565]">Axis Y</span>
                <span className="mt-0.5 block font-mono text-xs font-semibold text-[#0f2447] tabular-nums sm:text-sm">
                  {state.offset.y.toFixed(2)}
                </span>
              </div>
              <div className="rounded-xl border border-[#eef1f5] bg-[#f7f8fa] px-3 py-2.5">
                <span className="block text-[11px] font-medium text-[#4b5565]">Pulses</span>
                <span className="mt-0.5 block font-mono text-xs font-semibold text-[#28018a] tabular-nums sm:text-sm">
                  {state.pulseCount}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#eef1f5] pt-4">
            <span className="font-mono text-xs text-[#4b5565] tabular-nums">
              X {state.offset.x.toFixed(2)} · Y {state.offset.y.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  offset: {x: 0, y: 0},
                  pulseCount: prev.pulseCount + 1,
                }))
              }
              className="min-h-[38px] cursor-pointer rounded-[10px] border border-[#dfe4ec] bg-[#f7f8fa] px-4 py-1.5 text-xs font-medium whitespace-nowrap text-[#2a3240] transition-colors duration-200 hover:border-[#28018a] hover:bg-[#28018a] hover:text-white"
            >
              Center
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
