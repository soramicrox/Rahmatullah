import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {motion} from 'motion/react';
import {
  ArrowDown,
  Box,
  Check,
  Clock,
  Copy,
  Dices,
  Palette,
  RefreshCw,
  Shapes,
  Type,
} from 'lucide-react';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const COLOR_PRESETS = [
  '#28018a',
  '#0f2447',
  '#4f46e5',
  '#eef1f5',
  '#1e2430',
  '#7c3aed',
] as const;

const FONT_OPTIONS = [
  {label: 'Jakarta', value: '"Plus Jakarta Sans", sans-serif'},
  {label: 'DM Sans', value: '"DM Sans", sans-serif'},
  {label: 'Serif', value: 'Georgia, "Times New Roman", serif'},
  {label: 'Mono', value: 'ui-monospace, SFMono-Regular, Menlo, monospace'},
] as const;

const WEIGHT_OPTIONS = [
  {label: 'Regular', value: 400},
  {label: 'Medium', value: 500},
  {label: 'Bold', value: 700},
] as const;

const WORD_ADJECTIVES = [
  'Quiet',
  'Kinetic',
  'Luminous',
  'Tactile',
  'Crisp',
  'Fluid',
  'Modular',
  'Velvet',
  'Balanced',
  'Lucid',
  'Minimal',
  'Nordic',
] as const;

const WORD_NOUNS = [
  'Grid',
  'Prism',
  'Canvas',
  'Horizon',
  'Vector',
  'Pulse',
  'Surface',
  'Frame',
  'Motion',
  'Orbit',
  'Compass',
  'Studio',
] as const;

function getReadableTextColor(hex: string): string {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return '#ffffff';
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0f2447' : '#ffffff';
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
}

function ColorPlaygroundCard() {
  const [color, setColor] = useState<string>('#28018a');
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyText(color.toUpperCase());
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleRandomColor = () => {
    const randomHex = `#${Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0')}`;
    setColor(randomHex);
  };

  const textColor = getReadableTextColor(color);

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-all duration-[250ms] ease-out hover:border-[#28018a]/35 hover:shadow-[0_10px_28px_rgba(40,1,138,0.08)]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
            Color Playground
          </h2>
          <Palette className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4b5565]">
          Pick a surface color, test contrast, and copy its hex code.
        </p>

        <div
          className="mt-5 flex h-28 w-full flex-col items-center justify-center rounded-xl border border-[#dfe4ec] transition-colors duration-200"
          style={{backgroundColor: color, color: textColor}}
        >
          <span className="font-mono text-lg font-semibold tracking-wider uppercase tabular-nums">
            {color}
          </span>
          <span className="mt-1 text-xs opacity-80">Live swatch preview</span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {COLOR_PRESETS.map((preset) => {
            const isSelected = color.toLowerCase() === preset.toLowerCase();
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setColor(preset)}
                aria-label={`Select color ${preset}`}
                className={`h-8 w-8 cursor-pointer rounded-[10px] border transition-transform duration-150 hover:scale-105 ${
                  isSelected
                    ? 'border-[#28018a] ring-2 ring-[#28018a]/30 ring-offset-1'
                    : 'border-[#dfe4ec]'
                }`}
                style={{backgroundColor: preset}}
              />
            );
          })}
          <label className="relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#dfe4ec] bg-[#f7f8fa] px-2.5 text-xs font-medium text-[#1e2430] transition-colors duration-200 hover:border-[#28018a]">
            <span>Custom</span>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              aria-label="Pick custom color"
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 border-t border-[#eef1f5] pt-4">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[#28018a] px-4 py-2 text-xs font-medium text-white transition-all duration-[250ms] ease-out hover:bg-[#1e016b]"
        >
          {copied ? (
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
          onClick={handleRandomColor}
          aria-label="Generate random color"
          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-[11px] border border-[#dfe4ec] bg-[#f7f8fa] px-3 py-2 text-xs font-medium text-[#0f2447] transition-all duration-[250ms] ease-out hover:border-[#28018a] hover:bg-[#28018a] hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </article>
  );
}

function TypographyLabCard() {
  const [fontIndex, setFontIndex] = useState(0);
  const [fontSize, setFontSize] = useState(24);
  const [fontWeight, setFontWeight] = useState(600);
  const [sampleText, setSampleText] = useState('Clarity through type.');

  const activeFont = FONT_OPTIONS[fontIndex];

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-all duration-[250ms] ease-out hover:border-[#28018a]/35 hover:shadow-[0_10px_28px_rgba(40,1,138,0.08)]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
            Typography Lab
          </h2>
          <Type className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4b5565]">
          Adjust typeface, size, and weight to test hierarchy in real time.
        </p>

        <div className="mt-5 flex min-h-[112px] items-center justify-center overflow-hidden rounded-xl border border-[#dfe4ec] bg-[#f7f8fa] p-4 text-center">
          <p
            className="w-full break-words text-[#0f2447] transition-all duration-150"
            style={{
              fontFamily: activeFont.value,
              fontSize: `${fontSize}px`,
              fontWeight,
              lineHeight: 1.25,
            }}
          >
            {sampleText || 'Type something...'}
          </p>
        </div>

        <input
          type="text"
          value={sampleText}
          onChange={(e) => setSampleText(e.target.value)}
          maxLength={42}
          aria-label="Sample preview text"
          placeholder="Write sample text..."
          className="mt-3 w-full rounded-[10px] border border-[#dfe4ec] bg-white px-3 py-2 text-xs text-[#1e2430] transition-colors focus:border-[#28018a] focus:outline-none"
        />

        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {FONT_OPTIONS.map((font, idx) => {
            const isSelected = idx === fontIndex;
            return (
              <button
                key={font.label}
                type="button"
                onClick={() => setFontIndex(idx)}
                className={`min-h-[36px] cursor-pointer rounded-[10px] px-2 py-1.5 text-xs font-medium transition-all duration-[250ms] ease-out ${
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

      <div className="mt-4 space-y-3 border-t border-[#eef1f5] pt-4">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="type-size-slider" className="text-xs font-medium text-[#4b5565]">
            Size
          </label>
          <input
            id="type-size-slider"
            type="range"
            min={16}
            max={34}
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-[#28018a]"
          />
          <span className="w-10 text-right font-mono text-xs font-medium text-[#0f2447] tabular-nums">
            {fontSize}px
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {WEIGHT_OPTIONS.map((weight) => {
            const isSelected = fontWeight === weight.value;
            return (
              <button
                key={weight.value}
                type="button"
                onClick={() => setFontWeight(weight.value)}
                className={`min-h-[36px] cursor-pointer rounded-[10px] px-2 py-1.5 text-xs font-medium transition-all duration-[250ms] ease-out ${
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
    </article>
  );
}

function TimeClockCard() {
  const [now, setNow] = useState(() => new Date());
  const [is24Hour, setIs24Hour] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const rawHours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const displayHours = is24Hour
    ? String(rawHours).padStart(2, '0')
    : String(rawHours % 12 || 12).padStart(2, '0');

  const secondProgress = ((now.getSeconds() + 1) / 60) * 100;
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-all duration-[250ms] ease-out hover:border-[#28018a]/35 hover:shadow-[0_10px_28px_rgba(40,1,138,0.08)]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
            Time &amp; Clock Experiment
          </h2>
          <Clock className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4b5565]">
          Live digital timepiece with ticking seconds and format switching.
        </p>

        <div className="mt-5 rounded-xl border border-[#dfe4ec] bg-[#f7f8fa] px-4 py-6 text-center">
          <div className="inline-flex items-baseline justify-center gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight text-[#0f2447] tabular-nums sm:text-4xl">
              {displayHours}:{minutes}
              <span className="text-[#28018a]">:{seconds}</span>
            </span>
            {!is24Hour && (
              <span className="text-xs font-semibold tracking-wide text-[#28018a]">
                {period}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs font-medium text-[#4b5565]">{formattedDate}</p>

          <div
            aria-hidden="true"
            className="mx-auto mt-4 h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-[#dfe4ec]"
          >
            <div
              className="h-full rounded-full bg-[#28018a] transition-all duration-300 ease-out"
              style={{width: `${secondProgress}%`}}
            />
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#eef1f5] pt-4">
        <span className="text-xs font-medium text-[#4b5565]">Clock format</span>
        <div className="inline-flex rounded-[11px] bg-[#f7f8fa] p-1">
          <button
            type="button"
            onClick={() => setIs24Hour(false)}
            className={`min-h-[34px] cursor-pointer rounded-[9px] px-3 py-1 text-xs font-medium transition-all duration-[250ms] ease-out ${
              !is24Hour
                ? 'bg-[#28018a] text-white'
                : 'text-[#2a3240] hover:bg-[#28018a] hover:text-white'
            }`}
          >
            12H
          </button>
          <button
            type="button"
            onClick={() => setIs24Hour(true)}
            className={`min-h-[34px] cursor-pointer rounded-[9px] px-3 py-1 text-xs font-medium transition-all duration-[250ms] ease-out ${
              is24Hour
                ? 'bg-[#28018a] text-white'
                : 'text-[#2a3240] hover:bg-[#28018a] hover:text-white'
            }`}
          >
            24H
          </button>
        </div>
      </div>
    </article>
  );
}

function Cube3DLabCard() {
  const [rotation, setRotation] = useState({x: -22, y: 34});
  const [autoSpin, setAutoSpin] = useState(() =>
    typeof window !== 'undefined'
      ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : true,
  );
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({x: 0, y: 0});

  useEffect(() => {
    if (!autoSpin) return;
    let frameId = 0;
    let lastTime = performance.now();

    const tick = (time: number) => {
      const delta = time - lastTime;
      lastTime = time;
      if (!draggingRef.current) {
        setRotation((prev) => ({
          x: prev.x,
          y: prev.y + delta * 0.035,
        }));
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [autoSpin]);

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

    setRotation((prev) => ({
      x: Math.max(-85, Math.min(85, prev.x - dy * 0.65)),
      y: prev.y + dx * 0.65,
    }));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const faceBase =
    'absolute inset-0 flex items-center justify-center rounded-lg border border-[#28018a]/40 text-xs font-semibold tracking-wide select-none';

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-all duration-[250ms] ease-out hover:border-[#28018a]/35 hover:shadow-[0_10px_28px_rgba(40,1,138,0.08)]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
            3D Interactive Lab
          </h2>
          <Box className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4b5565]">
          Drag the cube with your mouse or finger to rotate it in 3D space.
        </p>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="application"
          aria-label="Interactive 3D cube stage. Drag to rotate."
          className="mt-5 flex h-44 w-full cursor-grab touch-none items-center justify-center overflow-hidden rounded-xl border border-[#dfe4ec] bg-[#f7f8fa] active:cursor-grabbing"
          style={{perspective: '620px'}}
        >
          <div
            className="relative h-24 w-24"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
            }}
          >
            <div
              className={`${faceBase} bg-[#28018a]/90 text-white`}
              style={{transform: 'translateZ(48px)'}}
            >
              Front
            </div>
            <div
              className={`${faceBase} bg-[#0f2447]/90 text-white`}
              style={{transform: 'rotateY(180deg) translateZ(48px)'}}
            >
              Back
            </div>
            <div
              className={`${faceBase} bg-[#4338ca]/85 text-white`}
              style={{transform: 'rotateY(90deg) translateZ(48px)'}}
            >
              Right
            </div>
            <div
              className={`${faceBase} bg-[#ede9fe]/95 text-[#28018a]`}
              style={{transform: 'rotateY(-90deg) translateZ(48px)'}}
            >
              Left
            </div>
            <div
              className={`${faceBase} bg-white/95 text-[#0f2447]`}
              style={{transform: 'rotateX(90deg) translateZ(48px)'}}
            >
              Top
            </div>
            <div
              className={`${faceBase} bg-[#dfe4ec]/95 text-[#0f2447]`}
              style={{transform: 'rotateX(-90deg) translateZ(48px)'}}
            >
              Base
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#eef1f5] pt-4">
        <span className="font-mono text-xs text-[#4b5565] tabular-nums">
          X {Math.round(rotation.x)}° · Y {Math.round(((rotation.y % 360) + 360) % 360)}°
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoSpin((prev) => !prev)}
            className={`min-h-[36px] cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-medium transition-all duration-[250ms] ease-out ${
              autoSpin
                ? 'bg-[#28018a] text-white'
                : 'bg-[#f7f8fa] text-[#2a3240] hover:bg-[#28018a] hover:text-white'
            }`}
          >
            {autoSpin ? 'Auto On' : 'Auto Off'}
          </button>
          <button
            type="button"
            onClick={() => setRotation({x: -22, y: 34})}
            className="min-h-[36px] cursor-pointer rounded-[10px] bg-[#f7f8fa] px-3 py-1.5 text-xs font-medium text-[#2a3240] transition-all duration-[250ms] ease-out hover:bg-[#28018a] hover:text-white"
          >
            Reset
          </button>
        </div>
      </div>
    </article>
  );
}

function InteractiveVisualsCard() {
  const [offset, setOffset] = useState({x: 0, y: 0});
  const [pulseCount, setPulseCount] = useState(0);

  const updateOffset = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setOffset({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  };

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-all duration-[250ms] ease-out hover:border-[#28018a]/35 hover:shadow-[0_10px_28px_rgba(40,1,138,0.08)]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
            Interactive Visuals
          </h2>
          <Shapes className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4b5565]">
          Move your cursor or touch inside the frame to guide the shapes.
        </p>

        <div
          onPointerMove={updateOffset}
          onPointerDown={(e) => {
            updateOffset(e);
            setPulseCount((c) => c + 1);
          }}
          onPointerLeave={() => setOffset({x: 0, y: 0})}
          className="relative mt-5 flex h-44 w-full cursor-crosshair touch-none items-center justify-center overflow-hidden rounded-xl border border-[#dfe4ec] bg-[#f7f8fa]"
        >
          <div
            className="pointer-events-none absolute h-28 w-28 rounded-full border-2 border-[#28018a]/25 transition-transform duration-300 ease-out"
            style={{
              transform: `translate(${offset.x * 22}px, ${offset.y * 16}px) scale(${
                1 + (pulseCount % 2) * 0.08
              })`,
            }}
          />
          <div
            className="pointer-events-none absolute h-16 w-16 rounded-2xl bg-[#28018a]/15 transition-transform duration-200 ease-out"
            style={{
              transform: `translate(${offset.x * 38}px, ${offset.y * 28}px) rotate(${
                45 + offset.x * 30
              }deg)`,
            }}
          />
          <div
            className="pointer-events-none absolute h-9 w-9 rounded-full bg-[#28018a] shadow-md transition-transform duration-150 ease-out"
            style={{
              transform: `translate(${offset.x * 54}px, ${offset.y * 38}px)`,
            }}
          />
          <div
            className="pointer-events-none absolute h-4 w-4 rounded-sm bg-[#0f2447] transition-transform duration-100 ease-out"
            style={{
              transform: `translate(${-offset.x * 42}px, ${-offset.y * 26}px) rotate(${
                offset.y * 45
              }deg)`,
            }}
          />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#eef1f5] pt-4">
        <span className="font-mono text-xs text-[#4b5565] tabular-nums">
          X {offset.x.toFixed(2)} · Y {offset.y.toFixed(2)}
        </span>
        <button
          type="button"
          onClick={() => {
            setOffset({x: 0, y: 0});
            setPulseCount((c) => c + 1);
          }}
          className="min-h-[36px] cursor-pointer rounded-[10px] bg-[#f7f8fa] px-3 py-1.5 text-xs font-medium text-[#2a3240] transition-all duration-[250ms] ease-out hover:bg-[#28018a] hover:text-white"
        >
          Center
        </button>
      </div>
    </article>
  );
}

function ToyToolsCard() {
  const [word, setWord] = useState('Quiet Prism');
  const [history, setHistory] = useState<string[]>(['Kinetic Grid', 'Crisp Orbit']);
  const [copied, setCopied] = useState(false);

  const generateWord = () => {
    const adj = WORD_ADJECTIVES[Math.floor(Math.random() * WORD_ADJECTIVES.length)];
    const noun = WORD_NOUNS[Math.floor(Math.random() * WORD_NOUNS.length)];
    const nextWord = `${adj} ${noun}`;
    setHistory((prev) => [word, ...prev].slice(0, 2));
    setWord(nextWord);
  };

  const handleCopyWord = async () => {
    const ok = await copyText(word);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] transition-all duration-[250ms] ease-out hover:border-[#28018a]/35 hover:shadow-[0_10px_28px_rgba(40,1,138,0.08)]">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
            Toy Tools
          </h2>
          <Dices className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4b5565]">
          Playful random idea &amp; project name generator for quick sparks.
        </p>

        <div className="mt-5 flex min-h-[120px] flex-col items-center justify-center rounded-xl border border-[#dfe4ec] bg-[#f7f8fa] px-4 py-5 text-center">
          <span className="font-[var(--font-display)] text-2xl font-bold tracking-tight text-[#0f2447]">
            {word}
          </span>
          <p className="mt-2.5 text-xs text-[#4b5565]">
            Previous: {history.join(' · ')}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 border-t border-[#eef1f5] pt-4">
        <button
          type="button"
          onClick={generateWord}
          className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[#28018a] px-4 py-2 text-xs font-medium text-white transition-all duration-[250ms] ease-out hover:bg-[#1e016b]"
        >
          <Dices className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Generate Word</span>
        </button>
        <button
          type="button"
          onClick={handleCopyWord}
          aria-label="Copy generated word"
          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-[11px] border border-[#dfe4ec] bg-[#f7f8fa] px-3 py-2 text-xs font-medium text-[#0f2447] transition-all duration-[250ms] ease-out hover:border-[#28018a] hover:bg-[#28018a] hover:text-white"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" strokeWidth={2} />
          ) : (
            <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
          )}
        </button>
      </div>
    </article>
  );
}

const CURRENTLY_EXPLORING = [
  'Exploring modern interface design',
  'Experimenting with interactive web',
  'Learning new digital tools',
] as const;

export function PlaygroundView() {
  const handleExploreClick = () => {
    const target = document.getElementById('playground-experiments');
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
      <motion.section
        aria-label="Playground introduction"
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
        className="pt-5 pb-12 sm:pt-28 sm:pb-16 lg:pt-32"
      >
        <div className="max-w-2xl">
          <div aria-hidden="true" className="mb-5 h-[2px] w-10 bg-[#0f2447] sm:mb-8" />
          <h1 className="font-[var(--font-display)] text-[clamp(2.2rem,4.4vw,3.6rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0f2447] text-balance">
            A place to experiment.
          </h1>
          <p className="mt-5 max-w-[44ch] text-lg leading-[1.65] text-[#2a3240] sm:text-xl">
            Ideas don&apos;t always need to be finished to be worth exploring.
          </p>
          <button
            type="button"
            onClick={handleExploreClick}
            className="mt-8 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[#28018a] px-5 py-2.5 text-[15px] font-medium text-white transition-all duration-[250ms] ease-out hover:bg-[#1e016b]"
          >
            <span>Explore the Playground</span>
            <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </motion.section>

      <section
        id="playground-experiments"
        aria-label="Interactive experiments"
        className="scroll-mt-24 pb-16 sm:pb-24"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          <ColorPlaygroundCard />
          <TypographyLabCard />
          <TimeClockCard />
          <Cube3DLabCard />
          <InteractiveVisualsCard />
          <ToyToolsCard />
        </div>
      </section>

      <section
        aria-label="Currently Exploring"
        className="border-t border-[#dfe4ec] py-14 sm:py-20"
      >
        <div className="max-w-xl">
          <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
            Currently Exploring
          </h2>
          <ul className="mt-5 divide-y divide-[#dfe4ec] border-y border-[#dfe4ec]">
            {CURRENTLY_EXPLORING.map((topic, index) => (
              <li
                key={topic}
                className="flex items-center gap-4 py-4 text-[15px] font-medium text-[#1e2430] sm:text-base"
              >
                <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                  0{index + 1}
                </span>
                <span>{topic}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
