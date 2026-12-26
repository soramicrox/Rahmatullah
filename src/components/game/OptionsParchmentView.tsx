import {useState} from 'react';
import type {GraphicsQuality} from './isoData';
import type {GameOptions} from './gameProfiles';
import {AssetFrame, AssetHitbox, EOC_ASSETS} from './AssetFrame';
import {EXTRACTED_ICONS} from './extractedAssets';

interface OptionsParchmentViewProps {
  options: GameOptions;
  onApply: (next: GameOptions) => void;
  onBack: () => void;
  onUiClick: () => void;
  onEditProfile?: () => void;
}

const QUALITY_ORDER: readonly GraphicsQuality[] = ['low', 'medium', 'high'];

interface SliderRowProps {
  label: string;
  midY: string;
  min: number;
  max: number;
  value: number;
  displayText: string;
  onChange: (nextVal: number) => void;
}

function AssetSliderRow({
  label,
  midY,
  min,
  max,
  value,
  displayText,
  onChange,
}: SliderRowProps) {
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));

  return (
    <>
      {/* Dynamic golden fill + compass thumb riding cleanly inside the empty baked bronze groove */}
      <div
        className="pointer-events-none absolute -translate-y-1/2 rounded-full bg-[#150E07]/95 shadow-inner"
        style={{
          left: '46.7%',
          top: midY,
          width: '22.1%',
          height: '1.35%',
        }}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#8D5A12] via-[#E5A728] to-[#F7D065]"
          style={{width: `${ratio * 100}%`}}
        />
        <img
          src={EXTRACTED_ICONS.optSliderKnob}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 select-none rounded-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
          style={{
            left: `${ratio * 100}%`,
            height: '285%',
            aspectRatio: '1 / 1',
          }}
        />
      </div>

      {/* Real invisible accessible range input overlaid across the track */}
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute -translate-y-1/2 cursor-pointer opacity-0"
        style={{
          left: '46.2%',
          top: midY,
          width: '23.2%',
          height: '4.4%',
        }}
      />

      {/* Masked % readout matching exact warm parchment color */}
      <div
        className="eoc-font-body pointer-events-none absolute flex -translate-y-1/2 items-center justify-center bg-[#E4C998] text-[clamp(9px,1.25vw,16px)] font-bold tabular-nums text-[#231507]"
        style={{
          left: '70.4%',
          top: midY,
          width: '5.6%',
          height: '4.0%',
        }}
      >
        {displayText}
      </div>
    </>
  );
}

export function OptionsParchmentView({
  options,
  onApply,
  onBack,
  onUiClick,
  onEditProfile,
}: OptionsParchmentViewProps) {
  const [draft, setDraft] = useState<GameOptions>({...options});

  const cycleQuality = (dir: -1 | 1) => {
    onUiClick();
    const cur = QUALITY_ORDER.indexOf(draft.graphicsQuality);
    const next = QUALITY_ORDER[(cur + dir + QUALITY_ORDER.length) % QUALITY_ORDER.length];
    setDraft((d) => ({...d, graphicsQuality: next}));
  };

  return (
    <AssetFrame src={EOC_ASSETS.options} alt="Game Options">
      {/* Graphics Quality < [High] > */}
      <AssetHitbox
        aria-label="Lower Graphics Quality"
        title="Previous quality"
        left="47.4%"
        top="31.5%"
        width="2.6%"
        height="5.4%"
        variant="subtle"
        onClick={() => cycleQuality(-1)}
      />
      {draft.graphicsQuality !== 'high' && (
        <div
          className="eoc-font-display pointer-events-none absolute flex items-center justify-center rounded-[2px] border border-[#8A6430]/70 bg-[#E5CB9A] text-[clamp(9px,1.25vw,16px)] font-extrabold capitalize text-[#221406]"
          style={{left: '50.8%', top: '31.7%', width: '15.8%', height: '5.0%'}}
        >
          {draft.graphicsQuality}
        </div>
      )}
      <AssetHitbox
        aria-label="Higher Graphics Quality"
        title="Next quality"
        left="67.2%"
        top="31.5%"
        width="2.6%"
        height="5.4%"
        variant="subtle"
        onClick={() => cycleQuality(1)}
      />

      {/* 4 Live Interactive Sliders */}
      <AssetSliderRow
        label="Brightness"
        midY="41.5%"
        min={50}
        max={130}
        value={draft.brightness}
        displayText={`${draft.brightness}%`}
        onChange={(v) => setDraft((d) => ({...d, brightness: v}))}
      />
      <AssetSliderRow
        label="Master Volume"
        midY="48.14%"
        min={0}
        max={100}
        value={Math.round(draft.masterVolume * 100)}
        displayText={`${Math.round(draft.masterVolume * 100)}%`}
        onChange={(v) => setDraft((d) => ({...d, masterVolume: v / 100}))}
      />
      <AssetSliderRow
        label="Music Volume"
        midY="54.78%"
        min={0}
        max={100}
        value={Math.round(draft.musicVolume * 100)}
        displayText={`${Math.round(draft.musicVolume * 100)}%`}
        onChange={(v) => setDraft((d) => ({...d, musicVolume: v / 100}))}
      />
      <AssetSliderRow
        label="SFX Volume"
        midY="61.16%"
        min={0}
        max={100}
        value={Math.round(draft.sfxVolume * 100)}
        displayText={`${Math.round(draft.sfxVolume * 100)}%`}
        onChange={(v) => setDraft((d) => ({...d, sfxVolume: v / 100}))}
      />

      {/* 3 Interactive Checkboxes */}
      {([
        {key: 'fullscreen', label: 'Fullscreen', top: '67.6%', checked: draft.fullscreen},
        {key: 'vsync', label: 'VSync', top: '71.8%', checked: draft.vsync},
        {key: 'showTutorials', label: 'Show Tutorials', top: '76.0%', checked: draft.showTutorials},
      ] as const).map((item) => (
        <AssetHitbox
          key={item.key}
          aria-label={item.label}
          aria-pressed={item.checked}
          left="26.7%"
          top={item.top}
          width="17.5%"
          height="3.8%"
          variant="subtle"
          onClick={() => {
            onUiClick();
            setDraft((d) => ({...d, [item.key]: !d[item.key]}));
          }}
        >
          {/* Render actual extracted checkbox artwork matching original Options design */}
          <img
            src={item.checked ? EXTRACTED_ICONS.optCheckOn : EXTRACTED_ICONS.optCheckOff}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 select-none rounded-[2px] object-contain"
            style={{left: '1.2%', width: '11.4%', aspectRatio: '1 / 1'}}
          />
        </AssetHitbox>
      ))}

      {/* Bottom Buttons: Back & Apply */}
      <AssetHitbox
        aria-label="Back"
        title="Discard & Back to Main Menu"
        left="30.8%"
        top="88.0%"
        width="19.0%"
        height="7.5%"
        onClick={() => {
          onUiClick();
          onBack();
        }}
      />
      {onEditProfile && (
        <button
          type="button"
          onClick={() => {
            onUiClick();
            onEditProfile();
          }}
          className="eoc-btn-dark eoc-font-display absolute z-10 cursor-pointer rounded-md border border-[#C99B44]/80 px-2.5 py-1 text-[clamp(8px,0.95vw,12px)] font-bold uppercase tracking-wider text-[#F7DC8C] shadow-md transition hover:border-[#FFE08A] active:scale-95"
          style={{left: '72.2%', top: '88.8%', height: '5.8%'}}
        >
          Edit Profile
        </button>
      )}
      <AssetHitbox
        aria-label="Apply Options"
        title="Save & Apply Options"
        left="51.0%"
        top="88.0%"
        width="19.4%"
        height="7.5%"
        onClick={() => {
          onUiClick();
          onApply(draft);
        }}
      />
    </AssetFrame>
  );
}
