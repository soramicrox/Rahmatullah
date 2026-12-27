import {useEffect, useRef, useState} from 'react';
import JsBarcode from 'jsbarcode';
import {AlertCircle, Check, Download, Eye, EyeOff, ScanBarcode} from 'lucide-react';

export type BarcodeFormat = 'CODE128' | 'EAN13' | 'UPC';

export interface BarcodeLabState {
  value: string;
  format: BarcodeFormat;
  barWidth: number;
  barHeight: number;
  fgColor: string;
  bgColor: string;
  displayValue: boolean;
}

interface BarcodeGeneratorLabProps {
  state: BarcodeLabState;
  onChange: (next: BarcodeLabState) => void;
  layout?: 'focused' | 'grid';
}

const FORMAT_META: ReadonlyArray<{
  format: BarcodeFormat;
  label: string;
  sample: string;
  hint: string;
}> = [
  {
    format: 'CODE128',
    label: 'CODE128',
    sample: '5901234123457',
    hint: 'Letters, numbers, and ASCII symbols.',
  },
  {
    format: 'EAN13',
    label: 'EAN-13',
    sample: '5901234123457',
    hint: '12 digits (auto check digit) or valid 13 digits.',
  },
  {
    format: 'UPC',
    label: 'UPC-A',
    sample: '036000291452',
    hint: '11 digits (auto check digit) or valid 12 digits.',
  },
];

function computeEan13CheckDigit(digits12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(digits12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return (10 - (sum % 10)) % 10;
}

function computeUpcACheckDigit(digits11: string): number {
  let sum = 0;
  for (let i = 0; i < 11; i += 1) {
    sum += Number(digits11[i]) * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}

function validateBarcodeInput(format: BarcodeFormat, rawValue: string): string | null {
  const value = rawValue.trim();
  if (!value) {
    return 'Enter a value to generate a barcode.';
  }

  if (format === 'CODE128') {
    if (!/^[\x20-\x7E]+$/.test(value)) {
      return 'CODE128 supports standard printable ASCII characters only.';
    }
    return null;
  }

  if (format === 'EAN13') {
    if (!/^\d{12,13}$/.test(value)) {
      return 'EAN-13 requires exactly 12 or 13 numeric digits.';
    }
    if (value.length === 13) {
      const expected = computeEan13CheckDigit(value.slice(0, 12));
      if (Number(value[12]) !== expected) {
        return `Invalid EAN-13 check digit. Expected ${expected} as the 13th digit.`;
      }
    }
    return null;
  }

  if (format === 'UPC') {
    if (!/^\d{11,12}$/.test(value)) {
      return 'UPC-A requires exactly 11 or 12 numeric digits.';
    }
    if (value.length === 12) {
      const expected = computeUpcACheckDigit(value.slice(0, 11));
      if (Number(value[11]) !== expected) {
        return `Invalid UPC-A check digit. Expected ${expected} as the 12th digit.`;
      }
    }
    return null;
  }

  return null;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(parseInt(clean.slice(0, 2), 16));
  const g = toLinear(parseInt(clean.slice(2, 4), 16));
  const b = toLinear(parseInt(clean.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function BarcodeGeneratorLab({
  state,
  onChange,
  layout = 'focused',
}: BarcodeGeneratorLabProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [exportState, setExportState] = useState<'idle' | 'png' | 'svg'>('idle');

  const isFocused = layout === 'focused';
  const trimmed = state.value.trim();
  const isEmpty = trimmed.length === 0;
  const activeMeta = FORMAT_META.find((m) => m.format === state.format) ?? FORMAT_META[0];
  const validationError = isEmpty ? null : validateBarcodeInput(state.format, state.value);
  const errorMessage = validationError ?? renderError;
  const contrastRatio = getContrastRatio(state.fgColor, state.bgColor);
  const lowContrast = contrastRatio < 3.0;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    if (isEmpty || validationError) {
      svg.innerHTML = '';
      setRenderError(null);
      return;
    }

    try {
      JsBarcode(svg, trimmed, {
        format: state.format,
        width: state.barWidth,
        height: state.barHeight,
        lineColor: state.fgColor,
        background: state.bgColor,
        displayValue: state.displayValue,
        margin: 16,
        font: 'monospace',
        fontSize: 15,
        textMargin: 6,
      });
      setRenderError(null);
    } catch {
      svg.innerHTML = '';
      setRenderError(`Unable to render a valid ${activeMeta.label} barcode for this input.`);
    }
  }, [
    trimmed,
    state.format,
    state.barWidth,
    state.barHeight,
    state.fgColor,
    state.bgColor,
    state.displayValue,
    validationError,
    isEmpty,
    activeMeta.label,
  ]);

  const handleFormatChange = (nextFormat: BarcodeFormat) => {
    onChange({
      ...state,
      format: nextFormat,
    });
  };

  const handleDownloadSvg = () => {
    const svg = svgRef.current;
    if (!svg || errorMessage) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const safeName = trimmed.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 32) || 'barcode';
    triggerDownload(url, `barcode-${state.format.toLowerCase()}-${safeName}.svg`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportState('svg');
    window.setTimeout(() => setExportState('idle'), 1600);
  };

  const handleDownloadPng = () => {
    if (errorMessage) return;
    try {
      const canvas = document.createElement('canvas');
      JsBarcode(canvas, trimmed, {
        format: state.format,
        width: state.barWidth,
        height: state.barHeight,
        lineColor: state.fgColor,
        background: state.bgColor,
        displayValue: state.displayValue,
        margin: 16,
        font: 'monospace',
        fontSize: 15,
        textMargin: 6,
      });
      const dataUrl = canvas.toDataURL('image/png');
      const safeName = trimmed.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 32) || 'barcode';
      triggerDownload(dataUrl, `barcode-${state.format.toLowerCase()}-${safeName}.png`);
      setExportState('png');
      window.setTimeout(() => setExportState('idle'), 1600);
    } catch {
      setRenderError(`Failed to export PNG for ${activeMeta.label}.`);
    }
  };

  return (
    <article
      className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_2px_16px_rgba(20,33,61,0.04)] transition-colors duration-200 hover:border-[var(--color-navy)]/35 ${
        isFocused ? 'p-5 sm:p-8' : 'p-6'
      }`}
    >
      <div className={isFocused ? 'grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-9' : 'space-y-5'}>
        {/* Preview Stage */}
        <div className={isFocused ? 'flex flex-col lg:col-span-6' : ''}>
          {!isFocused && (
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[var(--color-navy)]/75 tabular-nums">
                  02 · Utility Generator
                </span>
                <h3 className="mt-0.5 font-[var(--font-display)] text-lg font-semibold text-[var(--color-navy)]">
                  Barcode Generator
                </h3>
              </div>
              <ScanBarcode className="h-4 w-4 shrink-0 text-[var(--color-navy)]" strokeWidth={1.75} />
            </div>
          )}

          <div
            className={`playground-stage-grid relative flex flex-1 flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/75 p-5 ${
              isFocused ? 'min-h-[280px] sm:min-h-[360px] sm:p-8' : 'min-h-[220px]'
            }`}
          >
            {isEmpty ? (
              <div className="flex max-w-[30ch] flex-col items-center gap-3.5 text-center">
                <div
                  aria-hidden="true"
                  className={`flex items-center justify-center rounded-2xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)]/80 ${
                    isFocused ? 'h-24 w-36' : 'h-20 w-32'
                  }`}
                >
                  <ScanBarcode
                    className={`text-[var(--color-navy)]/30 ${
                      isFocused ? 'h-11 w-11' : 'h-9 w-9'
                    }`}
                    strokeWidth={1.35}
                  />
                </div>
                <p className="text-sm font-medium leading-relaxed text-[var(--color-text-secondary)]">
                  Enter a value to generate your barcode.
                </p>
              </div>
            ) : errorMessage ? (
              <div
                role="alert"
                className="flex max-w-[34ch] flex-col items-center gap-2.5 rounded-xl border border-[#B9851C]/45 bg-[var(--color-surface)] px-5 py-4 text-center text-sm text-[var(--color-navy)]"
              >
                <AlertCircle className="h-5 w-5 text-[#9A6B12]" strokeWidth={1.75} aria-hidden="true" />
                <p className="leading-relaxed">{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => onChange({...state, value: activeMeta.sample})}
                  className="cursor-pointer rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-linen)] px-3 py-1 text-xs font-semibold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
                >
                  Use valid {activeMeta.label} sample
                </button>
              </div>
            ) : null}

            <div
              className={`max-w-full overflow-x-auto rounded-xl border border-[var(--color-border)] shadow-[0_8px_24px_rgba(20,33,61,0.08)] ${
                isEmpty || errorMessage ? 'hidden' : 'block'
              }`}
              style={{backgroundColor: state.bgColor}}
            >
              <svg
                ref={svgRef}
                role="img"
                aria-label={`${activeMeta.label} barcode for ${trimmed}`}
                className="block h-auto max-w-none"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] font-medium text-[var(--color-text-muted)] tabular-nums">
              <span>{activeMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>W {state.barWidth}×</span>
              <span aria-hidden="true">·</span>
              <span>H {state.barHeight} px</span>
              <span aria-hidden="true">·</span>
              <span>Contrast {contrastRatio.toFixed(1)}:1</span>
            </div>

            {!isEmpty && !errorMessage && lowContrast && (
              <p className="mt-2.5 flex items-center gap-1.5 text-center text-xs font-medium text-[#8F5F0A]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
                <span>Low contrast may prevent scanners from reading the bars.</span>
              </p>
            )}
          </div>
        </div>

        {/* Control Bay */}
        <div className={isFocused ? 'flex flex-col justify-between lg:col-span-6' : ''}>
          <div className="space-y-5">
            {isFocused && (
              <div className="border-b border-[var(--color-border)] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--color-navy)]/75 tabular-nums">
                    Experiment 02 · Utility Generator
                  </span>
                  <ScanBarcode className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
                </div>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[var(--color-navy)]">
                  Barcode Generator
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]">
                  Generate machine-readable CODE128, EAN-13, and UPC-A barcodes with live
                  validation and PNG/SVG export.
                </p>
              </div>
            )}

            {/* Format selector */}
            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--color-navy)]">Barcode format</p>
              <div
                role="group"
                aria-label="Select barcode format"
                className="grid grid-cols-3 gap-1.5 rounded-[11px] border border-[var(--color-border)] bg-[var(--color-linen)]/60 p-1"
              >
                {FORMAT_META.map((item) => {
                  const isSelected = state.format === item.format;
                  return (
                    <button
                      key={item.format}
                      type="button"
                      onClick={() => handleFormatChange(item.format)}
                      aria-pressed={isSelected}
                      className={`min-h-[36px] cursor-pointer rounded-[8px] px-2.5 py-1 font-mono text-xs whitespace-nowrap transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[var(--color-navy)] font-semibold text-[var(--color-linen)]'
                          : 'font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)] hover:text-[var(--color-navy)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">{activeMeta.hint}</p>
            </div>

            {/* Value input */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor={`barcode-input-${layout}`}
                  className="text-xs font-semibold text-[var(--color-navy)]"
                >
                  Value
                </label>
                <button
                  type="button"
                  onClick={() => onChange({...state, value: activeMeta.sample})}
                  className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-linen)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-navy)] hover:text-[var(--color-navy)]"
                >
                  Try Example
                </button>
              </div>
              <input
                id={`barcode-input-${layout}`}
                type="text"
                value={state.value}
                onChange={(e) => onChange({...state, value: e.target.value})}
                placeholder={activeMeta.sample}
                className={`w-full rounded-[11px] border bg-[var(--color-linen)]/60 px-3.5 py-2.5 font-mono text-sm text-[var(--color-navy)] placeholder:text-[var(--color-text-muted)] focus:outline-none ${
                  !isEmpty && errorMessage
                    ? 'border-[#B9851C] focus:border-[#9A6B12]'
                    : 'border-[var(--color-border)] focus:border-[var(--color-navy)]'
                }`}
              />
            </div>

            {/* Width & height sliders */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`barcode-width-${layout}`}
                    className="text-xs font-semibold text-[var(--color-navy)]"
                  >
                    Bar width
                  </label>
                  <span className="font-mono text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums">
                    {state.barWidth}×
                  </span>
                </div>
                <input
                  id={`barcode-width-${layout}`}
                  type="range"
                  min={1}
                  max={4}
                  step={0.5}
                  value={state.barWidth}
                  onChange={(e) => onChange({...state, barWidth: Number(e.target.value)})}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--color-surface-muted)] accent-[var(--color-navy)]"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`barcode-height-${layout}`}
                    className="text-xs font-semibold text-[var(--color-navy)]"
                  >
                    Bar height
                  </label>
                  <span className="font-mono text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums">
                    {state.barHeight} px
                  </span>
                </div>
                <input
                  id={`barcode-height-${layout}`}
                  type="range"
                  min={40}
                  max={150}
                  step={4}
                  value={state.barHeight}
                  onChange={(e) => onChange({...state, barHeight: Number(e.target.value)})}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--color-surface-muted)] accent-[var(--color-navy)]"
                />
              </div>
            </div>

            {/* Colors & Display Text Toggle */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-linen)]/60 px-3 py-2 text-xs font-medium text-[var(--color-navy)]">
                <span>Bars</span>
                <input
                  type="color"
                  value={state.fgColor}
                  onChange={(e) => onChange({...state, fgColor: e.target.value})}
                  aria-label="Barcode foreground color"
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-linen)]/60 px-3 py-2 text-xs font-medium text-[var(--color-navy)]">
                <span>Background</span>
                <input
                  type="color"
                  value={state.bgColor}
                  onChange={(e) => onChange({...state, bgColor: e.target.value})}
                  aria-label="Barcode background color"
                  className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>

              <button
                type="button"
                onClick={() => onChange({...state, displayValue: !state.displayValue})}
                aria-pressed={state.displayValue}
                className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                  state.displayValue
                    ? 'border-[var(--color-navy)] bg-[var(--color-navy)] text-[var(--color-linen)]'
                    : 'border-[var(--color-border)] bg-[var(--color-linen)]/60 text-[var(--color-text-secondary)] hover:border-[var(--color-navy)] hover:text-[var(--color-navy)]'
                }`}
              >
                {state.displayValue ? (
                  <>
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Text On</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Text Off</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Export actions */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-4">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={Boolean(errorMessage) || !trimmed}
              className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[11px] bg-[var(--color-amber)] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[var(--color-navy)] transition-colors duration-150 hover:bg-[var(--color-amber-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {exportState === 'png' ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>PNG Saved</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Download PNG</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={Boolean(errorMessage) || !trimmed}
              className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[11px] bg-[var(--color-navy)] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[var(--color-linen)] transition-colors duration-150 hover:bg-[var(--color-navy-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {exportState === 'svg' ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>SVG Saved</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Download SVG</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
