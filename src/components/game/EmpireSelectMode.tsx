import React from 'react';
import './menuButtonEffects.css';
import {menuPressEvents, runMenuPress} from './menuPress';
import type {PlayMode} from './isoData';
import {EOC_ASSETS} from './assetPreloader';

interface EmpireSelectModeProps {
  selectedMode: PlayMode;
  trailClearedCount: number;
  onSelectMode: (mode: PlayMode) => void;
  onBack: () => void;
}

/* =========================================================
   ATUR POSISI TEKS DI TOMBOL MODE (Kalau kurang geser dikit!)
========================================================= */
const MODE_TEXT_LEFT = '31%';                      // Mulai setelah kotak ikon kiri
const MODE_TEXT_RIGHT = '6%';                      // Batas kanan sebelum ujung lancip
const MODE_TEXT_ALIGN: 'left' | 'center' = 'left'; // Ubah ke 'center' kalau mau rata tengah

const BG_URL = '/assets/aistudio/select_mode/polosan.webp';
const TITLE_URL = '/assets/aistudio/select_mode/select_mode.webp';
const BACK_URL = '/assets/aistudio/select_mode/back.webp';

const MODE_ITEMS: ReadonlyArray<{
  mode: PlayMode;
  label: string;
  src: string;
}> = [
  {
    mode: 'skirmish',
    label: 'Crusader Skirmish',
    src: '/assets/aistudio/select_mode/crusader.webp',
  },
  {
    mode: 'trail',
    label: 'Extreme Trail',
    src: '/assets/aistudio/select_mode/ekstrem.webp',
  },
  {
    mode: 'freebuild',
    label: 'Castle Builder',
    src: '/assets/aistudio/select_mode/castle.webp',
  },
];

export const EmpireSelectMode: React.FC<EmpireSelectModeProps> = ({
  selectedMode: _selectedMode,
  trailClearedCount,
  onSelectMode,
  onBack,
}) => {

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-[#0b0805] select-none"
      style={{containerType: 'size'}}>
      <style>{`
        .eoc-sm-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: fit-content;
          max-width: 100%;
          padding: 0;
          border: none;
          outline: none;
          background: transparent;
          cursor: pointer;
        }
        .eoc-sm-mode-text {
          font-family: 'Cinzel', serif;
          font-weight: 800;
          font-size: clamp(13px, 3.6cqh, 24px);
          letter-spacing: 0.02em;
          color: #1a0d02;
          -webkit-text-stroke: 0.45px #1a0d02;
          text-shadow:
            0 1px 0 rgba(255, 244, 210, 0.65),
            0 0 1px rgba(26, 13, 2, 0.45);
          line-height: 1.08;
        }
      `}</style>

      {/* 1. BACKGROUND POLOS FULL-SCREEN */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0b0805]">
        <img
          src={BG_URL}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/22 via-black/10 to-black/42" />
      </div>

      {/* 2. LOGO KIRI ATAS */}
      <div className="pointer-events-none absolute top-[clamp(8px,2.2cqh,22px)] left-[clamp(14px,3cqw,36px)] z-10 w-[clamp(145px,21cqw,265px)]">
        <img
          src={EOC_ASSETS.logoMenu}
          alt="Empire of Crowns"
          fetchPriority="high"
          decoding="async"
          className="h-auto max-h-[clamp(48px,16cqh,122px)] w-full object-contain object-left drop-shadow-[0_5px_12px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* 3. KONTEN UTAMA: HEADER + 3 TOMBOL MODE + BACK */}
      <main className="relative z-10 flex h-full w-full flex-col items-center justify-between px-[clamp(16px,4cqw,48px)] pt-[clamp(18px,5.5cqh,52px)] pb-[clamp(14px,4cqh,38px)]">
        <section className="flex flex-1 flex-col items-center justify-center gap-[clamp(8px,2.2cqh,20px)]">
          {/* Header: Select Game Mode */}
          <div className="pointer-events-none relative inline-flex w-fit items-center justify-center">
            <img
              src={TITLE_URL}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="block h-[clamp(42px,13.5cqh,86px)] w-auto max-w-[68cqw] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.82)]"
            />
            <h1
              className="absolute inset-0 flex items-center justify-center px-[10%] text-[clamp(15px,4.1cqh,29px)] font-extrabold tracking-[0.04em] whitespace-nowrap text-[#1e1104] [-webkit-text-stroke:0.4px_#1e1104] drop-shadow-[0_1px_0_rgba(255,242,205,0.65)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              Select Game Mode
            </h1>
          </div>

          {/* 3 Tombol Mode */}
          <nav
            aria-label="Game Modes"
            className="flex flex-col items-center gap-[clamp(6px,1.5cqh,13px)]"
          >
            {MODE_ITEMS.map((item) => {
              const isTrail = item.mode === 'trail';
              const ariaLabel =
                isTrail && trailClearedCount > 0
                  ? `${item.label} (${trailClearedCount}/50 cleared)`
                  : item.label;
              return (
                <button
                  key={item.mode}
                  type="button"
                  aria-label={ariaLabel}
                  title={isTrail ? `${item.label} · ${trailClearedCount}/50 cleared` : item.label}
                  {...menuPressEvents}
                  onClick={(e) => runMenuPress(e.currentTarget, () => onSelectMode(item.mode))}
                  className="eoc-sm-btn eoc-menu-press"
                >
                  <img
                    src={item.src}
                    alt=""
                    aria-hidden="true"
                    fetchPriority="high"
                    decoding="async"
                    draggable={false}
                    className="pointer-events-none block h-[clamp(52px,16cqh,104px)] w-auto max-w-[72cqw] object-contain"
                  />
                  <span
                    className="eoc-sm-mode-text pointer-events-none absolute inset-y-0 flex items-center"
                    style={{
                      left: MODE_TEXT_LEFT,
                      right: isTrail && trailClearedCount > 0 ? '18%' : MODE_TEXT_RIGHT,
                      justifyContent: ({left: 'flex-start', center: 'center'} as const)[MODE_TEXT_ALIGN],
                    }}
                  >
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isTrail && trailClearedCount > 0 && (
                    <span className="pointer-events-none absolute top-1/2 right-[8%] z-10 -translate-y-1/2 rounded border border-[#5a3b12]/80 bg-[#2a1a09]/92 px-2 py-0.5 font-mono text-[clamp(9px,1.8cqh,12px)] font-bold text-[#f5d88a] shadow">
                      {trailClearedCount}/50
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </section>

        {/* Tombol Bawah: Back */}
        <footer className="mt-[clamp(6px,1.8cqh,16px)] flex shrink-0 items-center justify-center">
          <button
            type="button"
            aria-label="Back to Main Menu"
            title="Back to Main Menu"
            {...menuPressEvents}
            onClick={(e) => runMenuPress(e.currentTarget, onBack)}
            className="eoc-sm-btn eoc-menu-press"
          >
            <img
              src={BACK_URL}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="pointer-events-none block h-[clamp(38px,11.5cqh,68px)] w-auto max-w-[52cqw] object-contain"
            />
            <span
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-[12%] text-[clamp(15px,4cqh,27px)] font-extrabold tracking-[0.05em] whitespace-nowrap text-[#fae9b8] [-webkit-text-stroke:0.35px_#fae9b8] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              <svg className="h-[0.95em] w-[1.15em] shrink-0 text-[#fae9b8] drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5" /><path d="M12 19l-7-7 7-7" /></svg>
              <span>Back</span>
            </span>
          </button>
        </footer>
      </main>
    </div>
  );
};
