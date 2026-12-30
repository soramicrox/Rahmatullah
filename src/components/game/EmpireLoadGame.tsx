import React from 'react';
import {Trash2} from 'lucide-react';
import {EOC_ASSETS} from './assetPreloader';
import './menuButtonEffects.css';
import {menuPressEvents, runMenuPress} from './menuPress';

export interface SavedBattleItem {
  id: string;
  title: string;
  elapsedSeconds: number;
  gold: number;
  unitCount: number;
  savedAt: string | number;
}

interface EmpireLoadGameProps<T extends SavedBattleItem> {
  savedBattles: T[];
  formatDuration: (seconds: number) => string;
  onLoadBattle: (save: T) => void;
  onDeleteBattle: (saveId: string) => void;
  onBack: () => void;
}

const BG_URL = '/assets/aistudio/shared/bg_citadel.webp';
const TITLE_URL = '/assets/aistudio/shared/tabel_informasi.webp';
const PANEL_URL = '/assets/aistudio/load/tabel.webp';
const BACK_URL = '/assets/aistudio/shared/tombol_informasi.webp';

export function EmpireLoadGame<T extends SavedBattleItem>({
  savedBattles,
  formatDuration,
  onLoadBattle,
  onDeleteBattle,
  onBack,
}: EmpireLoadGameProps<T>) {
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
        <div className="absolute inset-0 bg-gradient-to-b from-black/22 via-black/10 to-black/42" />
      </div>

      {/* 2. LOGO KIRI ATAS */}
      <div className="pointer-events-none absolute top-[clamp(8px,2.2cqh,22px)] left-[clamp(14px,3cqw,36px)] z-10 w-[clamp(140px,20cqw,255px)]">
        <img
          src={EOC_ASSETS.logoMenu}
          alt="Empire of Crowns"
          fetchPriority="high"
          decoding="async"
          className="h-auto max-h-[clamp(46px,15cqh,118px)] w-full object-contain object-left drop-shadow-[0_5px_12px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* 3. KONTEN UTAMA: HEADER LOAD GAME + PANEL TENGAH + BACK */}
      <main className="relative z-10 flex h-full w-full flex-col items-center justify-between px-[clamp(14px,3.5cqw,48px)] pt-[clamp(10px,3cqh,34px)] pb-[clamp(12px,3.4cqh,32px)]">
        {/* Header PNG (sudah ada teks "Load Game") */}
        <header className="pointer-events-none relative inline-flex shrink-0 items-center justify-center">
          <img
            src={TITLE_URL}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className="block h-[clamp(36px,11cqh,64px)] w-auto max-w-[54cqw] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
          />
          <h1
            className="absolute inset-0 flex items-center justify-center px-[10%] text-[clamp(13px,3.4cqh,24px)] font-extrabold tracking-[0.07em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
            style={{fontFamily: "'Cinzel', serif"}}
          >
            Load Game
          </h1>
        </header>

        {/* Panel Tengah (tabel.png — sudah ada ikon folder di atas tengah!) */}
        <section className="relative my-auto flex w-fit max-w-[min(86cqw,880px)] items-center justify-center">
          <img
            src={PANEL_URL}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className="pointer-events-none block h-[clamp(185px,56cqh,390px)] w-auto max-w-full object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
          />

          {savedBattles.length === 0 ? (
            /* Empty state: duduk rapi tepat di bawah ikon folder bawaan tabel.png */
            <div className="pointer-events-none absolute inset-x-[9%] top-[44%] bottom-[11%] flex flex-col items-center justify-center text-center">
              <h2
                className="text-[clamp(13px,3.9cqh,28px)] leading-tight font-extrabold tracking-[0.03em] text-[#211406] drop-shadow-[0_1px_0_rgba(255,242,205,0.55)]"
                style={{fontFamily: "'Cinzel', serif"}}
              >
                No Saved Battles Yet
              </h2>
              <p
                className="mt-[clamp(3px,1cqh,8px)] max-w-[420px] text-[clamp(10px,2.7cqh,19px)] leading-snug font-semibold text-[#472e13]"
                style={{fontFamily: "'Crimson Pro', serif"}}
              >
                Pause during any match and choose “Save Match”
                <br />
                to store your campaign here.
              </p>
            </div>
          ) : (
            /* Daftar save game jika ada */
            <div
              className="absolute inset-x-[6.5%] inset-y-[10%] flex flex-col gap-[clamp(5px,1.4cqh,10px)] overflow-y-auto rounded-[4px] p-[clamp(8px,2cqh,16px)] text-[#231507]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(235,213,170,0.92) 0%, rgba(212,182,126,0.94) 100%)',
                boxShadow: 'inset 0 0 18px rgba(72,44,12,0.38)',
              }}
            >
              {savedBattles.map((sav) => (
                <div
                  key={sav.id}
                  className="eoc-parchment-inset flex shrink-0 items-center justify-between gap-2 rounded-md p-[clamp(6px,1.6cqh,10px)]"
                >
                  <button
                    type="button"
                    {...menuPressEvents}
                    onClick={(e) => runMenuPress(e.currentTarget, () => onLoadBattle(sav))}
                    className="eoc-menu-press flex min-w-0 flex-1 cursor-pointer flex-col text-left"
                  >
                    <p
                      className="truncate text-[clamp(11px,2.8cqh,16px)] font-extrabold text-[#211406]"
                      style={{fontFamily: "'Cinzel', serif"}}
                    >
                      {sav.title}
                    </p>
                    <p
                      className="text-[clamp(9px,2.2cqh,13px)] font-semibold text-[#54391A]"
                      style={{fontFamily: "'Crimson Pro', serif"}}
                    >
                      {formatDuration(sav.elapsedSeconds)} · {sav.gold}G · {sav.unitCount} Troops ·{' '}
                      {new Date(sav.savedAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    {...menuPressEvents}
                    onClick={(e) => runMenuPress(e.currentTarget, () => onLoadBattle(sav))}
                    className="eoc-btn-crimson eoc-menu-press shrink-0 cursor-pointer rounded px-[clamp(10px,1.8cqw,16px)] py-[clamp(4px,1cqh,6px)] text-[clamp(9px,2.1cqh,12px)] font-bold"
                    style={{fontFamily: "'Cinzel', serif"}}
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    aria-label="Delete save"
                    {...menuPressEvents}
                    onClick={() => onDeleteBattle(sav.id)}
                    className="eoc-menu-press shrink-0 cursor-pointer rounded bg-[#6E1F1A] p-[clamp(5px,1.3cqh,7px)] text-[#F6E2CE] hover:bg-[#9E241C]"
                  >
                    <Trash2 className="h-[clamp(12px,2.8cqh,16px)] w-[clamp(12px,2.8cqh,16px)]" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Tombol Back PNG (sudah ada teks "← Back") */}
        <footer className="shrink-0">
          <button
            type="button"
            aria-label="Back to Main Menu"
            title="Back"
            {...menuPressEvents}
            onClick={(e) => runMenuPress(e.currentTarget, onBack)}
            className="eoc-menu-press relative inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0 outline-none"
          >
            <img
              src={BACK_URL}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="pointer-events-none block h-[clamp(36px,10.5cqh,62px)] w-auto max-w-[54cqw] object-contain"
            />
            <span
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-[12%] text-[clamp(12px,3cqh,20px)] font-extrabold tracking-[0.06em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              <svg className="h-[0.95em] w-[1.15em] shrink-0 text-[#f5c84c]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5" /><path d="M12 19l-7-7 7-7" /></svg>
              <span>Back</span>
            </span>
          </button>
        </footer>
      </main>
    </div>
  );
}
