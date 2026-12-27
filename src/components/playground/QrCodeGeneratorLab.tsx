import {useEffect, useRef, useState} from 'react';
import QRCode from 'qrcode';
import {AlertCircle, Check, Copy, Download, QrCode} from 'lucide-react';
import {copyText} from './types';

export type QrErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface QrCodeLabState {
  text: string;
  fgColor: string;
  bgColor: string;
  size: number;
  errorCorrectionLevel: QrErrorCorrection;
}

interface QrCodeGeneratorLabProps {
  state: QrCodeLabState;
  onChange: (next: QrCodeLabState) => void;
  layout?: 'focused' | 'grid';
}

const EC_LEVELS: ReadonlyArray<{level: QrErrorCorrection; label: string; hint: string}> = [
  {level: 'L', label: 'L', hint: '7%'},
  {level: 'M', label: 'M', hint: '15%'},
  {level: 'Q', label: 'Q', hint: '25%'},
  {level: 'H', label: 'H', hint: '30%'},
];

const DEFAULT_EXAMPLE_URL = 'https://example.com';

const QUICK_TEMPLATES: ReadonlyArray<{label: string; value: string}> = [
  {label: 'Try Example', value: DEFAULT_EXAMPLE_URL},
  {label: 'Plain Text', value: 'Hello, world! Sample QR code text.'},
  {
    label: 'Contact',
    value: 'BEGIN:VCARD\nVERSION:3.0\nFN:Alex Rivera\nEMAIL:hello@example.com\nEND:VCARD',
  },
];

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
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function QrCodeGeneratorLab({
  state,
  onChange,
  layout = 'focused',
}: QrCodeGeneratorLabProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportState, setExportState] = useState<'idle' | 'png' | 'svg'>('idle');
  const [copiedText, setCopiedText] = useState(false);

  const trimmed = state.text.trim();
  const isEmpty = trimmed.length === 0;
  const isFocused = layout === 'focused';
  const contrastRatio = getContrastRatio(state.fgColor, state.bgColor);
  const lowContrast = contrastRatio < 3.0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!trimmed) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      setError(null);
      return;
    }

    let cancelled = false;
    const renderWidth = isFocused ? Math.min(state.size, 320) : Math.min(state.size, 220);

    QRCode.toCanvas(
      canvas,
      trimmed,
      {
        width: renderWidth,
        margin: 4,
        errorCorrectionLevel: state.errorCorrectionLevel,
        color: {
          dark: state.fgColor,
          light: state.bgColor,
        },
      },
      (err) => {
        if (cancelled) return;
        if (err) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }
          setError(
            'Unable to encode this input. Try shorter text or a lower error correction level.',
          );
        } else {
          setError(null);
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [trimmed, state.fgColor, state.bgColor, state.size, state.errorCorrectionLevel, isFocused]);

  const handleDownloadPng = async () => {
    if (!trimmed || error) return;
    try {
      const dataUrl = await QRCode.toDataURL(trimmed, {
        width: state.size,
        margin: 4,
        errorCorrectionLevel: state.errorCorrectionLevel,
        color: {
          dark: state.fgColor,
          light: state.bgColor,
        },
      });
      triggerDownload(dataUrl, `qr-code-${state.size}px.png`);
      setExportState('png');
      window.setTimeout(() => setExportState('idle'), 1600);
    } catch {
      setError('Failed to export PNG. Please adjust your input and try again.');
    }
  };

  const handleDownloadSvg = async () => {
    if (!trimmed || error) return;
    try {
      const svgString = await QRCode.toString(trimmed, {
        type: 'svg',
        width: state.size,
        margin: 4,
        errorCorrectionLevel: state.errorCorrectionLevel,
        color: {
          dark: state.fgColor,
          light: state.bgColor,
        },
      });
      const blob = new Blob([svgString], {type: 'image/svg+xml;charset=utf-8'});
      const objectUrl = URL.createObjectURL(blob);
      triggerDownload(objectUrl, `qr-code-${state.size}px.svg`);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setExportState('svg');
      window.setTimeout(() => setExportState('idle'), 1600);
    } catch {
      setError('Failed to export SVG. Please adjust your input and try again.');
    }
  };

  const handleCopyContent = async () => {
    if (!trimmed) return;
    const ok = await copyText(trimmed);
    if (ok) {
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 1600);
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
                  01 · Utility Generator
                </span>
                <h3 className="mt-0.5 font-[var(--font-display)] text-lg font-semibold text-[var(--color-navy)]">
                  QR Code Generator
                </h3>
              </div>
              <QrCode className="h-4 w-4 shrink-0 text-[var(--color-navy)]" strokeWidth={1.75} />
            </div>
          )}

          <div
            className={`playground-stage-grid relative flex flex-1 flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/75 p-5 ${
              isFocused ? 'min-h-[300px] sm:min-h-[380px] sm:p-8' : 'min-h-[240px]'
            }`}
          >
            {isEmpty ? (
              <div className="flex max-w-[30ch] flex-col items-center gap-3.5 text-center">
                <div
                  aria-hidden="true"
                  className={`flex items-center justify-center rounded-2xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)]/80 ${
                    isFocused ? 'h-24 w-24' : 'h-20 w-20'
                  }`}
                >
                  <QrCode
                    className={`text-[var(--color-navy)]/30 ${
                      isFocused ? 'h-11 w-11' : 'h-9 w-9'
                    }`}
                    strokeWidth={1.35}
                  />
                </div>
                <p className="text-sm font-medium leading-relaxed text-[var(--color-text-secondary)]">
                  Enter text or a URL to generate your QR Code.
                </p>
              </div>
            ) : error ? (
              <div
                role="alert"
                className="flex max-w-[30ch] flex-col items-center gap-2 rounded-xl border border-[#B9851C]/40 bg-[var(--color-surface)] px-5 py-4 text-center text-sm text-[var(--color-navy)]"
              >
                <AlertCircle className="h-5 w-5 text-[#9A6B12]" strokeWidth={1.75} aria-hidden="true" />
                <p className="leading-relaxed">{error}</p>
              </div>
            ) : (
              <div
                className="flex items-center justify-center rounded-xl border border-[var(--color-border)] shadow-[0_8px_24px_rgba(20,33,61,0.08)]"
                style={{backgroundColor: state.bgColor}}
              >
                <canvas
                  ref={canvasRef}
                  aria-label="Generated QR code preview"
                  className="block h-auto max-w-full rounded-xl"
                />
              </div>
            )}

            {/* Keep canvas mounted cleanly when switching back from empty or error */}
            {(isEmpty || error) && <canvas ref={canvasRef} className="hidden" aria-hidden="true" />}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] font-medium text-[var(--color-text-muted)] tabular-nums">
              <span>{state.size}×{state.size} px</span>
              <span aria-hidden="true">·</span>
              <span>Level {state.errorCorrectionLevel}</span>
              <span aria-hidden="true">·</span>
              <span>Contrast {contrastRatio.toFixed(1)}:1</span>
            </div>

            {!isEmpty && !error && lowContrast && (
              <p className="mt-2.5 flex items-center gap-1.5 text-center text-xs font-medium text-[#8F5F0A]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
                <span>Low contrast may affect scanning on some cameras.</span>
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
                    Experiment 01 · Utility Generator
                  </span>
                  <QrCode className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
                </div>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[var(--color-navy)]">
                  QR Code Generator
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]">
                  Encode URLs, plain text, or contact cards locally with custom colors, error
                  correction, and PNG/SVG export.
                </p>
              </div>
            )}

            {/* Content input */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`qr-input-${layout}`}
                  className="text-xs font-semibold text-[var(--color-navy)]"
                >
                  Content (URL, text, or vCard)
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => onChange({...state, text: tpl.value})}
                      className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-linen)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-navy)] hover:text-[var(--color-navy)]"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id={`qr-input-${layout}`}
                rows={isFocused ? 3 : 2}
                value={state.text}
                onChange={(e) => onChange({...state, text: e.target.value})}
                placeholder="https://example.com or enter your text here"
                className="w-full resize-y rounded-[11px] border border-[var(--color-border)] bg-[var(--color-linen)]/60 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--color-navy)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-navy)] focus:outline-none"
              />
            </div>

            {/* Colors & Output size */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--color-navy)]">Colors</p>
                <div className="flex items-center gap-2.5">
                  <label className="flex flex-1 cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-linen)]/60 px-3 py-2 text-xs font-medium text-[var(--color-navy)]">
                    <span>Foreground</span>
                    <input
                      type="color"
                      value={state.fgColor}
                      onChange={(e) => onChange({...state, fgColor: e.target.value})}
                      aria-label="QR foreground color"
                      className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                  <label className="flex flex-1 cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-linen)]/60 px-3 py-2 text-xs font-medium text-[var(--color-navy)]">
                    <span>Background</span>
                    <input
                      type="color"
                      value={state.bgColor}
                      onChange={(e) => onChange({...state, bgColor: e.target.value})}
                      aria-label="QR background color"
                      className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`qr-size-${layout}`}
                    className="text-xs font-semibold text-[var(--color-navy)]"
                  >
                    Output size
                  </label>
                  <span className="font-mono text-xs font-semibold text-[var(--color-text-secondary)] tabular-nums">
                    {state.size} px
                  </span>
                </div>
                <input
                  id={`qr-size-${layout}`}
                  type="range"
                  min={128}
                  max={512}
                  step={16}
                  value={state.size}
                  onChange={(e) => onChange({...state, size: Number(e.target.value)})}
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--color-surface-muted)] accent-[var(--color-navy)]"
                />
              </div>
            </div>

            {/* Error correction level */}
            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--color-navy)]">
                Error correction level
              </p>
              <div
                role="group"
                aria-label="QR error correction level"
                className="grid grid-cols-4 gap-1.5 rounded-[11px] border border-[var(--color-border)] bg-[var(--color-linen)]/60 p-1"
              >
                {EC_LEVELS.map((item) => {
                  const isSelected = state.errorCorrectionLevel === item.level;
                  return (
                    <button
                      key={item.level}
                      type="button"
                      onClick={() => onChange({...state, errorCorrectionLevel: item.level})}
                      aria-pressed={isSelected}
                      className={`flex min-h-[36px] cursor-pointer flex-col items-center justify-center rounded-[8px] px-2 py-1 text-xs transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[var(--color-navy)] font-semibold text-[var(--color-linen)]'
                          : 'font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)] hover:text-[var(--color-navy)]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isSelected ? 'text-[var(--color-amber)]' : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        {item.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Export actions */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-4">
            <button
              type="button"
              onClick={() => void handleDownloadPng()}
              disabled={Boolean(error) || !trimmed}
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
              onClick={() => void handleDownloadSvg()}
              disabled={Boolean(error) || !trimmed}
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

            <button
              type="button"
              onClick={() => void handleCopyContent()}
              disabled={!trimmed}
              aria-label="Copy QR content"
              title="Copy QR content"
              className="inline-flex min-h-[42px] min-w-[42px] cursor-pointer items-center justify-center rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-linen)] px-3 py-2 text-xs font-medium text-[var(--color-navy)] transition-colors duration-150 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {copiedText ? (
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
