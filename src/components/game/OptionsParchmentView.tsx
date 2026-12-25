import {useState} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Music2,
  Sun,
  Volume1,
  Volume2,
} from 'lucide-react';
import type {GraphicsQuality} from './isoData';
import type {GameOptions} from './gameProfiles';
import {
  DesertCitadelBackdrop,
  EmpireTitleLogo,
  OrnateHeaderPlaque,
} from './MedievalUI';

interface OptionsParchmentViewProps {
  options: GameOptions;
  onApply: (next: GameOptions) => void;
  onBack: () => void;
  onUiClick: () => void;
}

const QUALITY_ORDER: readonly GraphicsQuality[] = ['low', 'medium', 'high'];

export function OptionsParchmentView({
  options,
  onApply,
  onBack,
  onUiClick,
}: OptionsParchmentViewProps) {
  const [draft, setDraft] = useState<GameOptions>({...options});

  const cycleQuality = (dir: -1 | 1) => {
    onUiClick();
    const cur = QUALITY_ORDER.indexOf(draft.graphicsQuality);
    const next = QUALITY_ORDER[(cur + dir + QUALITY_ORDER.length) % QUALITY_ORDER.length];
    setDraft((d) => ({...d, graphicsQuality: next}));
  };

  return (
    <div
      className="fixed inset-0 z-30 flex h-dvh max-h-dvh w-screen max-w-full flex-col justify-between overflow-hidden"
      style={{
        paddingLeft: 'max(0.55rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.55rem, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(0.45rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(0.45rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      <DesertCitadelBackdrop variant="citadel" dim />

      {/* Top Row: Logo + Options Plaque */}
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 px-1">
        <div className="eoc-mobile-compact-logo shrink-0">
          <EmpireTitleLogo compact />
        </div>
        <div className="flex flex-1 justify-center">
          <OrnateHeaderPlaque title="Options" />
        </div>
        <div className="hidden w-[160px] md:block" />
      </div>

      {/* Centered Aged Parchment Options Panel */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-y-auto py-1">
        <div className="eoc-parchment-panel flex w-full max-w-[600px] flex-col gap-2 rounded-lg p-3 text-[#231507] sm:gap-3 sm:p-6">
          {/* Graphics Quality */}
          <div className="grid grid-cols-[1.1fr_1.4fr] items-center gap-2 sm:gap-4">
            <span className="eoc-font-body flex items-center gap-2 text-xs font-bold sm:text-sm">
              <Monitor className="h-4 w-4 text-[#3A240D]" />
              <span>Graphics Quality</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Lower graphics quality"
                onClick={() => cycleQuality(-1)}
                className="eoc-btn-dark flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm sm:h-7 sm:w-7"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <div className="eoc-parchment-inset eoc-font-display flex h-6 flex-1 items-center justify-center rounded text-xs font-extrabold capitalize text-[#221406] sm:h-7 sm:text-sm">
                {draft.graphicsQuality}
              </div>
              <button
                type="button"
                aria-label="Higher graphics quality"
                onClick={() => cycleQuality(1)}
                className="eoc-btn-dark flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm sm:h-7 sm:w-7"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Brightness */}
          <div className="grid grid-cols-[1.1fr_1.4fr_38px] items-center gap-2 sm:gap-3">
            <span className="eoc-font-body flex items-center gap-2 text-xs font-bold sm:text-sm">
              <Sun className="h-4 w-4 text-[#3A240D]" />
              <span>Brightness</span>
            </span>
            <input
              type="range"
              min={50}
              max={130}
              value={draft.brightness}
              onChange={(e) => setDraft((d) => ({...d, brightness: Number(e.target.value)}))}
              className="eoc-slider w-full"
            />
            <span className="eoc-font-body text-right text-xs font-bold tabular-nums sm:text-sm">
              {draft.brightness}%
            </span>
          </div>

          {/* Master Volume */}
          <div className="grid grid-cols-[1.1fr_1.4fr_38px] items-center gap-2 sm:gap-3">
            <span className="eoc-font-body flex items-center gap-2 text-xs font-bold sm:text-sm">
              <Volume2 className="h-4 w-4 text-[#3A240D]" />
              <span>Master Volume</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(draft.masterVolume * 100)}
              onChange={(e) =>
                setDraft((d) => ({...d, masterVolume: Number(e.target.value) / 100}))
              }
              className="eoc-slider w-full"
            />
            <span className="eoc-font-body text-right text-xs font-bold tabular-nums sm:text-sm">
              {Math.round(draft.masterVolume * 100)}%
            </span>
          </div>

          {/* Music Volume */}
          <div className="grid grid-cols-[1.1fr_1.4fr_38px] items-center gap-2 sm:gap-3">
            <span className="eoc-font-body flex items-center gap-2 text-xs font-bold sm:text-sm">
              <Music2 className="h-4 w-4 text-[#3A240D]" />
              <span>Music Volume</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(draft.musicVolume * 100)}
              onChange={(e) =>
                setDraft((d) => ({...d, musicVolume: Number(e.target.value) / 100}))
              }
              className="eoc-slider w-full"
            />
            <span className="eoc-font-body text-right text-xs font-bold tabular-nums sm:text-sm">
              {Math.round(draft.musicVolume * 100)}%
            </span>
          </div>

          {/* SFX Volume */}
          <div className="grid grid-cols-[1.1fr_1.4fr_38px] items-center gap-2 sm:gap-3">
            <span className="eoc-font-body flex items-center gap-2 text-xs font-bold sm:text-sm">
              <Volume1 className="h-4 w-4 text-[#3A240D]" />
              <span>SFX Volume</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(draft.sfxVolume * 100)}
              onChange={(e) =>
                setDraft((d) => ({...d, sfxVolume: Number(e.target.value) / 100}))
              }
              className="eoc-slider w-full"
            />
            <span className="eoc-font-body text-right text-xs font-bold tabular-nums sm:text-sm">
              {Math.round(draft.sfxVolume * 100)}%
            </span>
          </div>

          {/* Checkboxes */}
          <div className="flex flex-col gap-1.5 border-t border-[#7F5A29]/45 pt-2 sm:gap-2">
            <label className="eoc-font-body flex cursor-pointer items-center gap-2.5 text-xs font-bold sm:text-sm">
              <input
                type="checkbox"
                checked={draft.fullscreen}
                onChange={(e) => {
                  onUiClick();
                  setDraft((d) => ({...d, fullscreen: e.target.checked}));
                }}
                className="eoc-checkbox"
              />
              <span>Fullscreen</span>
            </label>
            <label className="eoc-font-body flex cursor-pointer items-center gap-2.5 text-xs font-bold sm:text-sm">
              <input
                type="checkbox"
                checked={draft.vsync}
                onChange={(e) => {
                  onUiClick();
                  setDraft((d) => ({...d, vsync: e.target.checked}));
                }}
                className="eoc-checkbox"
              />
              <span>VSync</span>
            </label>
            <label className="eoc-font-body flex cursor-pointer items-center gap-2.5 text-xs font-bold sm:text-sm">
              <input
                type="checkbox"
                checked={draft.showTutorials}
                onChange={(e) => {
                  onUiClick();
                  setDraft((d) => ({...d, showTutorials: e.target.checked}));
                }}
                className="eoc-checkbox"
              />
              <span>Show Tutorials</span>
            </label>
          </div>
        </div>
      </div>

      {/* Bottom Buttons */}
      <div className="relative z-10 flex shrink-0 items-center justify-center gap-3 pt-0.5 sm:gap-5">
        <button
          type="button"
          onClick={() => {
            onUiClick();
            onBack();
          }}
          className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex min-w-[130px] cursor-pointer items-center justify-center gap-2 rounded-md px-5 py-1.5 text-xs font-bold sm:min-w-[170px] sm:py-2 sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#F2CB6B]" />
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onUiClick();
            onApply(draft);
          }}
          className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex min-w-[130px] cursor-pointer items-center justify-center gap-2 rounded-md border-[#F2C75C] px-5 py-1.5 text-xs font-bold text-[#FCE59E] sm:min-w-[170px] sm:py-2 sm:text-sm"
        >
          <Check className="h-4 w-4 text-[#F5C64E]" strokeWidth={2.8} />
          <span>Apply</span>
        </button>
      </div>
    </div>
  );
}
