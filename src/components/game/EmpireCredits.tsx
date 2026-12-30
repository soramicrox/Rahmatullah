import React from 'react';
import {Clock, Swords, Trophy} from 'lucide-react';
import {EOC_ASSETS} from './assetPreloader';
import './menuButtonEffects.css';
import {menuPressEvents, runMenuPress} from './menuPress';

interface EmpireCreditsProps {
  matchesWon: number;
  trailCleared: number;
  fastestVictory: string;
  onBack: () => void;
}

const BG_URL = '/assets/aistudio/shared/bg_citadel.webp';
const PANEL_URL = '/assets/aistudio/credits/tabel_dan_logo.webp';
const RIBBON_URL = '/assets/aistudio/shared/tabel_informasi.webp';
const BTN_URL = '/assets/aistudio/shared/tombol_informasi.webp';

export const EmpireCredits: React.FC<EmpireCreditsProps> = ({
  matchesWon,
  trailCleared,
  fastestVictory,
  onBack,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 overflow-hidden bg-[#0b0805] select-none"
      style={{containerType: 'size'}}
    >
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
        <div className="absolute inset-0 bg-gradient-to-b from-black/22 via-black/10 to-black/44" />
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
      <main className="relative z-10 flex h-full w-full flex-col items-center justify-between px-[clamp(14px,3.5cqw,48px)] pt-[clamp(10px,2.8cqh,28px)] pb-[clamp(10px,3cqh,28px)]">
        {/* HEADER: CREDITS */}
        <header className="pointer-events-none relative z-20 inline-flex shrink-0 items-center justify-center">
          <img
            src={RIBBON_URL}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className="block h-[clamp(34px,10.2cqh,60px)] w-auto max-w-[48cqw] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
          />
          <h1
            className="absolute inset-0 flex items-center justify-center px-[12%] text-[clamp(13px,3.5cqh,25px)] font-extrabold tracking-[0.09em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
            style={{fontFamily: "'Cinzel', serif"}}
          >
            Credits
          </h1>
        </header>

        {/* PANEL PERKAMEN + LOGO BAWAAN (rasio terkunci object-contain, teks aman di bawah logo!) */}
        <section className="relative my-auto flex w-fit max-w-[min(86cqw,860px)] items-center justify-center">
          <img
            src={PANEL_URL}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className="pointer-events-none block h-[clamp(215px,63cqh,455px)] w-auto max-w-full object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
          />

          {/* Teks Credits & Live Stats (posisinya terkunci di area kosong bawah logo) */}
          <div className="pointer-events-none absolute inset-x-[9%] top-[43%] bottom-[9%] z-10 flex flex-col items-center justify-between text-center">
            <div className="flex flex-col items-center gap-[clamp(1px,0.5cqh,5px)]">
              <h2
                className="text-[clamp(11px,3.1cqh,22px)] leading-tight font-extrabold tracking-[0.03em] text-[#1e1004] drop-shadow-[0_1px_0_rgba(255,242,205,0.55)]"
                style={{fontFamily: "'Cinzel', serif"}}
              >
                Empire of Crowns — Desert Siege RTS
              </h2>
              <p
                className="text-[clamp(10px,2.7cqh,19px)] font-bold italic text-[#3d230a]"
                style={{fontFamily: "'Crimson Pro', serif"}}
              >
                Created &amp; Directed by Rahmatullah (2026)
              </p>
            </div>

            <div className="flex w-[80%] items-center gap-2">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#8a6020]/85" />
              <div className="h-[clamp(4px,1.1cqh,7px)] w-[clamp(4px,1.1cqh,7px)] rotate-45 border border-[#5a3b0e] bg-[#d4a64a]" />
              <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#8a6020]/85" />
            </div>

            <p
              className="max-w-[92%] text-[clamp(9px,2.2cqh,15.5px)] leading-snug font-semibold text-[#3c250d]"
              style={{fontFamily: "'Crimson Pro', serif"}}
            >
              AI-Assisted Web Development · React, TypeScript, Tailwind CSS,
              Procedural Canvas 2D Engine &amp; Web Audio API
            </p>

            <div className="h-[1px] w-[76%] bg-gradient-to-r from-transparent via-[#8a6020]/75 to-transparent" />

            <div className="flex w-full items-center justify-center gap-[clamp(10px,3cqw,28px)] text-[clamp(10px,2.6cqh,18px)] font-extrabold text-[#1e1004]">
              <span
                className="inline-flex items-center gap-1.5 whitespace-nowrap"
                style={{fontFamily: "'Crimson Pro', serif"}}
              >
                <Trophy className="h-[1.05em] w-[1.05em] text-[#8f5b0d]" />
                {matchesWon} Wins
              </span>
              <span
                className="inline-flex items-center gap-1.5 whitespace-nowrap"
                style={{fontFamily: "'Crimson Pro', serif"}}
              >
                <Swords className="h-[1.05em] w-[1.05em] text-[#8f5b0d]" />
                {trailCleared}/50 Trail
              </span>
              <span
                className="inline-flex items-center gap-1.5 whitespace-nowrap"
                style={{fontFamily: "'Crimson Pro', serif"}}
              >
                <Clock className="h-[1.05em] w-[1.05em] text-[#8f5b0d]" />
                {fastestVictory}
              </span>
            </div>
          </div>
        </section>

        {/* TOMBOL BAWAH: Back to Main Menu */}
        <footer className="shrink-0">
          <button
            type="button"
            aria-label="Back to Main Menu"
            {...menuPressEvents}
            onClick={(e) => runMenuPress(e.currentTarget, onBack)}
            className="eoc-menu-press relative inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0 outline-none"
          >
            <img
              src={BTN_URL}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="pointer-events-none block h-[clamp(34px,10.2cqh,60px)] w-auto max-w-[60cqw] object-contain"
            />
            <span
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-[9%] text-[clamp(11px,2.8cqh,19px)] font-extrabold tracking-[0.04em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              <svg
                className="h-[0.95em] w-[1.15em] shrink-0 text-[#f5c84c]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 12H5" />
                <path d="M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Main Menu</span>
            </span>
          </button>
        </footer>
      </main>
    </div>
  );
};
