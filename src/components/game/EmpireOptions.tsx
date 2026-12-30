import React, {useEffect, useState} from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Gauge,
  MonitorCog,
  Music,
  Shield,
  Sun,
  Volume1,
  Volume2,
} from 'lucide-react';
import type {GameOptions} from './gameProfiles';
import type {GameSpeed, GraphicsQuality} from './isoData';
import {EOC_ASSETS} from './assetPreloader';
import './menuButtonEffects.css';
import {menuPressEvents, runMenuPress} from './menuPress';

interface EmpireOptionsProps {
  options: GameOptions;
  onApply: (next: GameOptions) => void;
  onBack: () => void;
  onUiClick: () => void;
  onEditProfile: () => void;
}

const BG_URL = '/assets/aistudio/shared/bg_citadel.webp';
const TITLE_URL = '/assets/aistudio/shared/tabel_informasi.webp';
const PANEL_URL = '/assets/aistudio/options/tabel_besar.webp';
const BACK_URL = '/assets/aistudio/shared/tombol_informasi.webp';
const APPLY_URL = '/assets/aistudio/shared/tombol_informasi.webp';

const QUALITY_ORDER: ReadonlyArray<GraphicsQuality> = ['low', 'medium', 'high'];
const QUALITY_LABEL: Record<GraphicsQuality, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};
const SPEED_ORDER: ReadonlyArray<GameSpeed> = [0.5, 1, 1.5, 2];

export const EmpireOptions: React.FC<EmpireOptionsProps> = ({
  options,
  onApply,
  onBack,
  onUiClick,
  onEditProfile,
}) => {
  const [draft, setDraft] = useState<GameOptions>(options);
  const [appliedToast, setAppliedToast] = useState(false);

  useEffect(() => {
    setDraft(options);
  }, [options]);

  const cycleQuality = (dir: -1 | 1) => {
    onUiClick();
    const cur = Math.max(0, QUALITY_ORDER.indexOf(draft.graphicsQuality));
    const next = QUALITY_ORDER[(cur + dir + QUALITY_ORDER.length) % QUALITY_ORDER.length];
    setDraft((d) => ({...d, graphicsQuality: next}));
  };

  const cycleSpeed = (dir: -1 | 1) => {
    onUiClick();
    const cur = Math.max(0, SPEED_ORDER.indexOf(draft.defaultSpeed));
    const next = SPEED_ORDER[(cur + dir + SPEED_ORDER.length) % SPEED_ORDER.length];
    setDraft((d) => ({...d, defaultSpeed: next}));
  };

  const handleApply = () => {
    onUiClick();
    onApply(draft);
    setAppliedToast(true);
    window.setTimeout(() => setAppliedToast(false), 1200);
  };

  const sliderPercent = (val: number, min: number, max: number) =>
    Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));

  const renderSliderRow = (
    key: string,
    icon: React.ReactNode,
    label: string,
    value: number,
    min: number,
    max: number,
    step: number,
    displayText: string,
    onChange: (v: number) => void,
  ) => {
    const pct = sliderPercent(value, min, max);
    return (
      <div key={key} className="flex items-center gap-[clamp(6px,1.4cqw,14px)]">
        <div className="flex w-[clamp(132px,36%,195px)] shrink-0 items-center gap-[clamp(5px,1cqw,10px)]">
          <span className="shrink-0 text-[#241506]">{icon}</span>
          <span
            className="truncate text-[clamp(13px,3.2cqh,19px)] font-extrabold text-[#1a0d02]"
            style={{fontFamily: "'Crimson Pro', serif"}}
          >
            {label}
          </span>
        </div>

        <div className="relative flex flex-1 items-center">
          <div className="pointer-events-none relative h-[clamp(7px,1.9cqh,11px)] w-full overflow-hidden rounded-full border border-[#c99a3b] bg-[#1a1209] shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]">
            <div
              className="h-full bg-gradient-to-r from-[#8c5a12] via-[#d9a73a] to-[#f7d872]"
              style={{width: `${pct}%`}}
            />
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            aria-label={label}
            className="eoc-opt-range absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <div
            className="pointer-events-none absolute top-1/2 h-[clamp(14px,3.8cqh,22px)] w-[clamp(14px,3.8cqh,22px)] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#fff2a8] bg-[radial-gradient(circle_at_35%_35%,#ffe896,#b87d14_70%,#593806)] shadow-[0_2px_5px_rgba(0,0,0,0.8)]"
            style={{left: `${pct}%`}}
          />
        </div>

        <span
          className="w-[clamp(42px,11%,56px)] shrink-0 text-right font-mono text-[clamp(12px,2.9cqh,17px)] font-extrabold text-[#1a0d02]"
        >
          {displayText}
        </span>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 overflow-hidden bg-[#0b0805] select-none"
      style={{
        containerType: 'size',
        filter: `brightness(${options.brightness > 0 ? draft.brightness / options.brightness : 1})`,
      }}
    >
      <style>{`
        .eoc-opt-arrow {
          display: flex;
          align-items: center;
          justify-content: center;
          width: clamp(24px, 5.8cqh, 34px);
          height: clamp(24px, 5.8cqh, 34px);
          border: 1.5px solid #c99a3b;
          border-radius: 3px;
          background: linear-gradient(180deg, #3b2a17 0%, #1d140b 100%);
          color: #f3d27a;
          cursor: pointer;
          box-shadow: inset 0 1px 0 rgba(255, 232, 160, 0.25), 0 2px 4px rgba(0, 0, 0, 0.5);
        }
        .eoc-opt-check {
          display: flex;
          align-items: center;
          justify-content: center;
          width: clamp(19px, 4.6cqh, 25px);
          height: clamp(19px, 4.6cqh, 25px);
          border: 1.5px solid #b5862e;
          border-radius: 3px;
          background: #1a1209;
          color: #f8d76d;
          box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.8);
          flex-shrink: 0;
        }
        .eoc-opt-check.is-checked {
          border-color: #f5ce62;
          background: linear-gradient(180deg, #4b3314 0%, #241608 100%);
        }
      `}</style>

      {/* 1. BACKGROUND FULL-SCREEN */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0b0805]">
        <img
          src={BG_URL}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/22 via-black/12 to-black/45" />
      </div>

      {/* 2. LOGO KIRI ATAS */}
      <div className="pointer-events-none absolute top-[clamp(8px,2.2cqh,22px)] left-[clamp(14px,3cqw,36px)] z-10 w-[clamp(138px,20cqw,255px)]">
        <img
          src={EOC_ASSETS.logoMenu}
          alt="Empire of Crowns"
          fetchPriority="high"
          decoding="async"
          className="h-auto max-h-[clamp(46px,15cqh,118px)] w-full object-contain object-left drop-shadow-[0_5px_12px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* 3. KONTEN UTAMA */}
      <main className="relative z-10 flex h-full w-full flex-col items-center justify-center px-[clamp(14px,3.5cqw,48px)] pt-[clamp(56px,16cqh,104px)] pb-[clamp(10px,2.8cqh,28px)]">
        {/* PANEL PERKAMEN BESAR */}
        <div className="relative flex h-full max-h-[clamp(230px,65cqh,480px)] w-[clamp(330px,58cqw,650px)] flex-col justify-center">
          <img
            src={PANEL_URL}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
          />

          {/* Header PNG: "Options" (dinaikkan rapi di atas tepi panel) */}
          <div className="pointer-events-none absolute top-0 left-1/2 z-20 flex -translate-x-1/2 -translate-y-[106%] items-center justify-center">
            <img
              src={TITLE_URL}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="block h-[clamp(34px,10.8cqh,62px)] w-auto max-w-[46cqw] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.82)]"
            />
            <h1
              className="absolute inset-0 flex items-center justify-center px-[12%] text-[clamp(13px,3.5cqh,25px)] font-extrabold tracking-[0.08em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              Options
            </h1>
          </div>

          {/* ISI OPTIONS */}
          <div className="relative z-10 flex h-full w-full flex-col justify-between gap-[clamp(2px,0.75cqh,6px)] overflow-y-auto px-[clamp(18px,7%,48px)] pt-[clamp(16px,4.6cqh,32px)] pb-[clamp(24px,6.8cqh,44px)]">
            {/* Row 1: Graphics Quality */}
            <div className="flex items-center gap-[clamp(6px,1.4cqw,14px)]">
              <div className="flex w-[clamp(132px,36%,195px)] shrink-0 items-center gap-[clamp(5px,1cqw,10px)]">
                <MonitorCog className="h-[clamp(16px,3.8cqh,22px)] w-[clamp(16px,3.8cqh,22px)] stroke-[2.3] shrink-0 text-[#241506]" />
                <span
                  className="truncate text-[clamp(13px,3.2cqh,19px)] font-extrabold text-[#1a0d02]"
                  style={{fontFamily: "'Crimson Pro', serif"}}
                >
                  Graphics Quality
                </span>
              </div>
              <div className="flex flex-1 items-center justify-center gap-[clamp(6px,1.2cqw,10px)]">
                <button
                  type="button"
                  aria-label="Previous Graphics Quality"
                  {...menuPressEvents}
                  onClick={() => cycleQuality(-1)}
                  className="eoc-opt-arrow eoc-menu-press"
                >
                  <ChevronLeft className="h-[72%] w-[72%]" />
                </button>
                <div
                  className="flex h-[clamp(24px,5.8cqh,34px)] flex-1 items-center justify-center rounded-[3px] border border-[#9e7328] bg-[#e9d3a3]/80 text-[clamp(12px,3cqh,18px)] font-extrabold text-[#1a0d02] [-webkit-text-stroke:0.25px_#1a0d02] shadow-[inset_0_1px_4px_rgba(72,44,12,0.3)]"
                  style={{fontFamily: "'Cinzel', serif"}}
                >
                  {QUALITY_LABEL[draft.graphicsQuality]}
                </div>
                <button
                  type="button"
                  aria-label="Next Graphics Quality"
                  {...menuPressEvents}
                  onClick={() => cycleQuality(1)}
                  className="eoc-opt-arrow eoc-menu-press"
                >
                  <ChevronRight className="h-[72%] w-[72%]" />
                </button>
              </div>
            </div>

            {/* Row 2: Default Game Speed (pengganti VSync, 100% real!) */}
            <div className="flex items-center gap-[clamp(6px,1.4cqw,14px)]">
              <div className="flex w-[clamp(132px,36%,195px)] shrink-0 items-center gap-[clamp(5px,1cqw,10px)]">
                <Gauge className="h-[clamp(16px,3.8cqh,22px)] w-[clamp(16px,3.8cqh,22px)] stroke-[2.3] shrink-0 text-[#241506]" />
                <span
                  className="truncate text-[clamp(13px,3.2cqh,19px)] font-extrabold text-[#1a0d02]"
                  style={{fontFamily: "'Crimson Pro', serif"}}
                >
                  Default Speed
                </span>
              </div>
              <div className="flex flex-1 items-center justify-center gap-[clamp(6px,1.2cqw,10px)]">
                <button
                  type="button"
                  aria-label="Slower Default Speed"
                  {...menuPressEvents}
                  onClick={() => cycleSpeed(-1)}
                  className="eoc-opt-arrow eoc-menu-press"
                >
                  <ChevronLeft className="h-[72%] w-[72%]" />
                </button>
                <div
                  className="flex h-[clamp(24px,5.8cqh,34px)] flex-1 items-center justify-center rounded-[3px] border border-[#9e7328] bg-[#e9d3a3]/80 text-[clamp(12px,3cqh,18px)] font-extrabold text-[#1a0d02] [-webkit-text-stroke:0.25px_#1a0d02] shadow-[inset_0_1px_4px_rgba(72,44,12,0.3)]"
                  style={{fontFamily: "'Cinzel', serif"}}
                >
                  {draft.defaultSpeed}x
                </div>
                <button
                  type="button"
                  aria-label="Faster Default Speed"
                  {...menuPressEvents}
                  onClick={() => cycleSpeed(1)}
                  className="eoc-opt-arrow eoc-menu-press"
                >
                  <ChevronRight className="h-[72%] w-[72%]" />
                </button>
              </div>
            </div>

            {/* Rows 3-6: Sliders */}
            {renderSliderRow(
              'brightness',
              <Sun className="h-[clamp(16px,3.8cqh,22px)] w-[clamp(16px,3.8cqh,22px)] stroke-[2.3]" />,
              'Brightness',
              draft.brightness,
              50,
              130,
              1,
              `${draft.brightness}%`,
              (v) => setDraft((d) => ({...d, brightness: v})),
            )}
            {renderSliderRow(
              'master',
              <Volume2 className="h-[clamp(16px,3.8cqh,22px)] w-[clamp(16px,3.8cqh,22px)] stroke-[2.3]" />,
              'Master Volume',
              Math.round(draft.masterVolume * 100),
              0,
              100,
              1,
              `${Math.round(draft.masterVolume * 100)}%`,
              (v) => setDraft((d) => ({...d, masterVolume: v / 100})),
            )}
            {renderSliderRow(
              'music',
              <Music className="h-[clamp(16px,3.8cqh,22px)] w-[clamp(16px,3.8cqh,22px)] stroke-[2.3]" />,
              'Music Volume',
              Math.round(draft.musicVolume * 100),
              0,
              100,
              1,
              `${Math.round(draft.musicVolume * 100)}%`,
              (v) => setDraft((d) => ({...d, musicVolume: v / 100})),
            )}
            {renderSliderRow(
              'sfx',
              <Volume1 className="h-[clamp(16px,3.8cqh,22px)] w-[clamp(16px,3.8cqh,22px)] stroke-[2.3]" />,
              'SFX Volume',
              Math.round(draft.sfxVolume * 100),
              0,
              100,
              1,
              `${Math.round(draft.sfxVolume * 100)}%`,
              (v) => setDraft((d) => ({...d, sfxVolume: v / 100})),
            )}

            {/* Divider tipis emas-cokelat */}
            <div className="my-[clamp(1px,0.4cqh,4px)] h-[1px] w-full bg-gradient-to-r from-transparent via-[#8a6020]/70 to-transparent" />

            {/* Baris Bawah: Checkboxes (kiri) + Tombol Edit Profile (kanan) */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-[clamp(3px,0.9cqh,7px)]">
                <button
                  type="button"
                  onClick={() => {
                    onUiClick();
                    setDraft((d) => ({...d, showTutorials: !d.showTutorials}));
                  }}
                  className="flex cursor-pointer items-center gap-[clamp(6px,1.2cqw,10px)] text-left"
                >
                  <span className={`eoc-opt-check ${draft.showTutorials ? 'is-checked' : ''}`}>
                    {draft.showTutorials && <Check className="h-[78%] w-[78%]" strokeWidth={3} />}
                  </span>
                  <span
                    className="text-[clamp(13px,3.1cqh,18px)] font-extrabold text-[#1a0d02]"
                    style={{fontFamily: "'Crimson Pro', serif"}}
                  >
                    Show Tutorials
                  </span>
                </button>
              </div>

              <button
                type="button"
                {...menuPressEvents}
                onClick={(e) => {
                  onUiClick();
                  runMenuPress(e.currentTarget, onEditProfile);
                }}
                className="eoc-menu-press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] border-2 border-[#c99a3b] bg-gradient-to-b from-[#3d2914] to-[#1b1209] px-[clamp(12px,2.2cqw,20px)] py-[clamp(6px,1.5cqh,10px)] text-[clamp(11px,2.7cqh,16px)] font-extrabold tracking-[0.05em] text-[#fae6a6] shadow-[0_3px_8px_rgba(0,0,0,0.65)]"
                style={{fontFamily: "'Cinzel', serif"}}
              >
                <Shield className="h-[1.1em] w-[1.1em] text-[#f5c84c]" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>

          {appliedToast && (
            <div className="pointer-events-none absolute -bottom-[clamp(14px,3.2cqh,20px)] left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-[#5be38c]/60 bg-[#1B4E2A]/95 px-3 py-0.5 text-[clamp(9px,1.8cqh,12px)] font-bold text-[#DCFCE4] shadow-lg">
              <Check className="h-3 w-3" />
              Settings Applied
            </div>
          )}
        </div>

        {/* TOMBOL BAWAH: BACK & APPLY */}
        <div className="mt-[clamp(8px,2.2cqh,20px)] flex shrink-0 items-center justify-center gap-[clamp(14px,3cqw,38px)]">
          <button
            type="button"
            aria-label="Back to Main Menu"
            {...menuPressEvents}
            onClick={(e) => {
              onUiClick();
              runMenuPress(e.currentTarget, onBack);
            }}
            className="eoc-menu-press relative inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0 outline-none"
          >
            <img
              src={BACK_URL}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="pointer-events-none block h-[clamp(34px,10.2cqh,58px)] w-auto max-w-[40cqw] object-contain"
            />
            <span
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-[12%] text-[clamp(12px,2.9cqh,19px)] font-extrabold tracking-[0.06em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              <svg className="h-[0.95em] w-[1.15em] shrink-0 text-[#f5c84c]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5" /><path d="M12 19l-7-7 7-7" /></svg>
              <span>Back</span>
            </span>
          </button>

          <button
            type="button"
            aria-label="Apply Options"
            {...menuPressEvents}
            onClick={handleApply}
            className="eoc-menu-press relative inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0 outline-none"
          >
            <img
              src={APPLY_URL}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="pointer-events-none block h-[clamp(34px,10.2cqh,58px)] w-auto max-w-[40cqw] object-contain"
            />
            <span
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-[12%] text-[clamp(12px,2.9cqh,19px)] font-extrabold tracking-[0.06em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              <svg className="h-[0.95em] w-[0.95em] shrink-0 text-[#f5c84c]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
              <span>Apply</span>
            </span>
          </button>
        </div>
      </main>
    </div>
  );
};
