import {useState} from 'react';
import {Check, Copy, Palette, RefreshCw} from 'lucide-react';
import {copyText} from './types';

export const COLOR_PRESETS = [
  '#28018a',
  '#0f2447',
  '#4f46e5',
  '#eef1f5',
  '#1e2430',
  '#7c3aed',
] as const;

function parseHexToRgb(hex: string): {r: number; g: number; b: number; label: string} {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) {
    return {r: 40, g: 1, b: 138, label: 'rgb(40, 1, 138)'};
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return {r, g, b, label: `rgb(${r}, ${g}, ${b})`};
}

function getReadableTextColor(hex: string): string {
  const {r, g, b} = parseHexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0f2447' : '#ffffff';
}

interface ColorPlaygroundLabProps {
  color: string;
  onChangeColor: (next: string) => void;
  layout?: 'focused' | 'grid';
}

export function ColorPlaygroundLab({
  color,
  onChangeColor,
  layout = 'focused',
}: ColorPlaygroundLabProps) {
  const [copiedHex, setCopiedHex] = useState(false);
  const [copiedRgb, setCopiedRgb] = useState(false);

  const rgb = parseHexToRgb(color);
  const textColor = getReadableTextColor(color);
  const inkPolarity = textColor === '#0f2447' ? 'Dark ink (#0F2447)' : 'Light ink (#FFFFFF)';

  const handleCopyHex = async () => {
    const ok = await copyText(color.toUpperCase());
    if (ok) {
      setCopiedHex(true);
      window.setTimeout(() => setCopiedHex(false), 1600);
    }
  };

  const handleCopyRgb = async () => {
    const ok = await copyText(rgb.label);
    if (ok) {
      setCopiedRgb(true);
      window.setTimeout(() => setCopiedRgb(false), 1600);
    }
  };

  const handleRandomColor = () => {
    const randomHex = `#${Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0')}`;
    onChangeColor(randomHex);
  };

  const isFocused = layout === 'focused';

  return (
    <article
      className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_2px_16px_rgba(20,33,61,0.04)] transition-colors duration-200 hover:border-[var(--color-navy)]/35 ${
        isFocused ? 'p-5 sm:p-8' : 'p-6'
      }`}
    >
      <div className={isFocused ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8' : 'space-y-5'}>
        {/* Swatch specimen stage */}
        <div className={isFocused ? 'lg:col-span-7' : ''}>
          {!isFocused && (
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[var(--color-navy)]/75 tabular-nums">
                  01 · Surface &amp; Contrast
                </span>
                <h3 className="mt-0.5 font-[var(--font-display)] text-lg font-semibold text-[var(--color-navy)]">
                  Color Playground
                </h3>
              </div>
              <Palette className="h-4 w-4 shrink-0 text-[var(--color-navy)]" strokeWidth={1.75} />
            </div>
          )}

          <div
            className={`relative flex w-full flex-col justify-between overflow-hidden rounded-xl border border-[var(--color-border)] transition-colors duration-200 ${
              isFocused ? 'min-h-[220px] p-6 sm:min-h-[260px] sm:p-7' : 'h-32 p-4'
            }`}
            style={{backgroundColor: color, color: textColor}}
          >
            <div className="flex items-center justify-between text-xs font-medium opacity-80">
              <span>Live swatch preview</span>
              <span>{inkPolarity}</span>
            </div>

            <div className="my-auto py-3">
              <span
                className={`block font-mono font-bold tracking-wider uppercase tabular-nums ${
                  isFocused ? 'text-2xl sm:text-4xl' : 'text-xl'
                }`}
              >
                {color.toUpperCase()}
              </span>
              <span className="mt-1 block font-mono text-xs opacity-85 tabular-nums sm:text-sm">
                {rgb.label}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-current/15 pt-3 font-mono text-[11px] opacity-80 tabular-nums">
              <span>R {rgb.r}</span>
              <span>G {rgb.g}</span>
              <span>B {rgb.b}</span>
            </div>
          </div>
        </div>

        {/* Control bay */}
        <div className={isFocused ? 'flex flex-col justify-between lg:col-span-5' : ''}>
          <div>
            {isFocused && (
              <div className="mb-5 border-b border-[var(--color-border)] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--color-navy)]/75 tabular-nums">
                    Experiment 01 · Surface &amp; Contrast
                  </span>
                  <Palette className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
                </div>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[var(--color-navy)]">
                  Color Playground
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]">
                  Pick a surface color, test contrast, and copy its hex or RGB value.
                </p>
              </div>
            )}

            {!isFocused && (
              <p className="mb-3 text-sm leading-relaxed text-[var(--color-text-muted)]">
                Pick a surface color, test contrast, and copy its hex code.
              </p>
            )}

            <p className="mb-2.5 text-xs font-medium text-[var(--color-text-muted)]">Curated presets &amp; picker</p>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((preset) => {
                const isSelected = color.toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeColor(preset)}
                    aria-label={`Select color ${preset}`}
                    aria-pressed={isSelected}
                    className={`h-9 w-9 cursor-pointer rounded-[10px] border transition-transform duration-150 hover:scale-105 ${
                      isSelected
                        ? 'border-[var(--color-navy)] ring-2 ring-[var(--color-amber)] ring-offset-1 ring-offset-[var(--color-surface)]'
                        : 'border-[var(--color-border)]'
                    }`}
                    style={{backgroundColor: preset}}
                  />
                );
              })}

              <label className="relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-linen)] px-3 text-xs font-medium text-[var(--color-navy)] transition-colors duration-200 hover:border-[var(--color-navy)]">
                <span>Custom</span>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => onChangeColor(e.target.value)}
                  aria-label="Pick custom color"
                  className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-4">
            <button
              type="button"
              onClick={handleCopyHex}
              className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[11px] bg-[var(--color-amber)] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[var(--color-navy)] transition-colors duration-200 hover:bg-[var(--color-amber-hover)]"
            >
              {copiedHex ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Copied {color.toUpperCase()}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Copy Hex</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyRgb}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-linen)] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-[var(--color-navy)] transition-colors duration-200 hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
            >
              {copiedRgb ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Copied RGB</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>RGB</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRandomColor}
              aria-label="Generate random color"
              title="Generate random color"
              className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-linen)] px-3 py-2 text-xs font-medium text-[var(--color-navy)] transition-colors duration-200 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
