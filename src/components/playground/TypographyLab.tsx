import {Type} from 'lucide-react';

export const FONT_OPTIONS = [
  {label: 'Jakarta', value: '"Plus Jakarta Sans", sans-serif'},
  {label: 'DM Sans', value: '"DM Sans", sans-serif'},
  {label: 'Serif', value: 'Georgia, "Times New Roman", serif'},
  {label: 'Mono', value: 'ui-monospace, SFMono-Regular, Menlo, monospace'},
] as const;

export const WEIGHT_OPTIONS = [
  {label: 'Regular', value: 400},
  {label: 'Medium', value: 500},
  {label: 'Bold', value: 700},
] as const;

export interface TypographyLabState {
  fontIndex: number;
  fontSize: number;
  fontWeight: number;
  sampleText: string;
}

interface TypographyLabProps {
  state: TypographyLabState;
  onChange: (next: TypographyLabState) => void;
  layout?: 'focused' | 'grid';
}

export function TypographyLab({
  state,
  onChange,
  layout = 'focused',
}: TypographyLabProps) {
  const activeFont = FONT_OPTIONS[state.fontIndex] ?? FONT_OPTIONS[0];
  const isFocused = layout === 'focused';

  return (
    <article
      className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white shadow-[0_2px_16px_rgba(15,36,71,0.03)] transition-colors duration-200 hover:border-[#28018a]/35 ${
        isFocused ? 'p-5 sm:p-8' : 'p-6'
      }`}
    >
      <div className={isFocused ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8' : 'space-y-4'}>
        {/* Type specimen preview stage */}
        <div className={isFocused ? 'lg:col-span-7' : ''}>
          {!isFocused && (
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[#28018a] tabular-nums">
                  02 · Type Specimen
                </span>
                <h3 className="mt-0.5 font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
                  Typography Lab
                </h3>
              </div>
              <Type className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
            </div>
          )}

          <div
            className={`playground-stage-grid flex flex-col justify-between overflow-hidden rounded-xl border border-[#dfe4ec] bg-[#f7f8fa] ${
              isFocused ? 'min-h-[220px] p-6 sm:min-h-[260px]' : 'min-h-[126px] p-4'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#4b5565]">
              <span>{activeFont.label}</span>
              <span className="font-mono tabular-nums">
                {state.fontSize}px · {state.fontWeight}
              </span>
            </div>

            <div className="my-auto flex items-center justify-center py-4 text-center">
              <p
                className="w-full break-words text-[#0f2447] transition-all duration-150"
                style={{
                  fontFamily: activeFont.value,
                  fontSize: `${state.fontSize}px`,
                  fontWeight: state.fontWeight,
                  lineHeight: 1.25,
                }}
              >
                {state.sampleText || 'Type something...'}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-[#dfe4ec]/80 pt-2.5 text-[11px] text-[#4b5565]">
              <span>Specimen live render</span>
              <span className="font-mono tabular-nums">
                {state.sampleText.length}/42
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className={isFocused ? 'flex flex-col justify-between lg:col-span-5' : ''}>
          <div>
            {isFocused && (
              <div className="mb-4 border-b border-[#eef1f5] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                    Experiment 02 · Type Specimen
                  </span>
                  <Type className="h-4 w-4 text-[#28018a]" strokeWidth={1.75} />
                </div>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[#0f2447]">
                  Typography Lab
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#4b5565]">
                  Adjust typeface, size, and weight to test hierarchy in real time.
                </p>
              </div>
            )}

            {!isFocused && (
              <p className="mb-3 text-sm leading-relaxed text-[#4b5565]">
                Adjust typeface, size, and weight to test hierarchy in real time.
              </p>
            )}

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#4b5565]">
                Preview text
              </span>
              <input
                type="text"
                value={state.sampleText}
                onChange={(e) => onChange({...state, sampleText: e.target.value})}
                maxLength={42}
                aria-label="Sample preview text"
                placeholder="Write sample text..."
                className="w-full rounded-[10px] border border-[#dfe4ec] bg-white px-3 py-2 text-xs text-[#1e2430] transition-colors focus:border-[#28018a] focus:outline-none sm:text-sm"
              />
            </label>

            <div className="mt-3.5">
              <span className="mb-1.5 block text-xs font-medium text-[#4b5565]">
                Typeface
              </span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {FONT_OPTIONS.map((font, idx) => {
                  const isSelected = idx === state.fontIndex;
                  return (
                    <button
                      key={font.label}
                      type="button"
                      onClick={() => onChange({...state, fontIndex: idx})}
                      aria-pressed={isSelected}
                      className={`min-h-[38px] cursor-pointer rounded-[10px] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                        isSelected
                          ? 'bg-[#28018a] text-white'
                          : 'bg-[#f7f8fa] text-[#2a3240] hover:bg-[#28018a] hover:text-white'
                      }`}
                    >
                      {font.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3 border-t border-[#eef1f5] pt-4">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor={`type-size-slider-${layout}`}
                className="text-xs font-medium text-[#4b5565]"
              >
                Size
              </label>
              <input
                id={`type-size-slider-${layout}`}
                type="range"
                min={16}
                max={34}
                value={state.fontSize}
                onChange={(e) =>
                  onChange({...state, fontSize: Number(e.target.value)})
                }
                className="h-1.5 flex-1 cursor-pointer accent-[#28018a]"
              />
              <span className="w-11 text-right font-mono text-xs font-medium text-[#0f2447] tabular-nums">
                {state.fontSize}px
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {WEIGHT_OPTIONS.map((weight) => {
                const isSelected = state.fontWeight === weight.value;
                return (
                  <button
                    key={weight.value}
                    type="button"
                    onClick={() => onChange({...state, fontWeight: weight.value})}
                    aria-pressed={isSelected}
                    className={`min-h-[38px] cursor-pointer rounded-[10px] px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                      isSelected
                        ? 'bg-[#28018a] text-white'
                        : 'bg-[#f7f8fa] text-[#2a3240] hover:bg-[#28018a] hover:text-white'
                    }`}
                  >
                    {weight.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
