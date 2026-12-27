import React from 'react';
import './menuButtonEffects.css';
import {menuPressEvents, runMenuPress} from './menuPress';
import {EOC_ASSETS} from './assetPreloader';

type MenuKey = 'new-game' | 'load-game' | 'options' | 'credits' | 'exit';

interface EmpireMainMenuProps {
  onNewGame: () => void;
  onLoadGame: () => void;
  onOptions: () => void;
  onCredits: () => void;
  onExit: () => void;
  savedCount?: number;
  profileBadge?: React.ReactNode;
}

/* =========================================================
   ATUR POSISI TOMBOL & TEKS (Terkunci presisi ke ukuran PNG)
========================================================= */
const MENU_TOP = '28.5cqh';                         // Naikin = makin turun
const MENU_LEFT = 'clamp(52px, 8.8cqw, 132px)';     // Geser seluruh tombol ke kanan
const BUTTON_HEIGHT = 'clamp(36px, 11.2cqh, 66px)'; // Tinggi tombol (lebar ikut rasio asli 600x95)
const BUTTON_GAP = 'clamp(2px, 0.8cqh, 7px)';       // Jarak vertikal antar tombol

// Posisi teks relatif terhadap lebar ASLI gambar 600x95
const TEXT_LEFT = '33%';                           // Sudah lewat dari area gelap ikon!
const TEXT_RIGHT = '7%';                           // Batas kanan sebelum ujung lancip
const TEXT_ALIGN: 'left' | 'center' = 'left';      // Ubah ke 'center' kalau mau rata tengah

export const EmpireMainMenu: React.FC<EmpireMainMenuProps> = ({
  onNewGame,
  onLoadGame,
  onOptions,
  onCredits,
  onExit,
  savedCount = 0,
  profileBadge,
}) => {

  const items: Array<{
    key: MenuKey;
    label: string;
    src: string;
    onClick: () => void;
    badge?: number;
  }> = [
    {
      key: 'new-game',
      label: 'New Game',
      src: EOC_ASSETS.menuBtnNewGame,
      onClick: onNewGame,
    },
    {
      key: 'load-game',
      label: 'Load Game',
      src: EOC_ASSETS.menuBtnLoad,
      onClick: onLoadGame,
      badge: savedCount > 0 ? savedCount : undefined,
    },
    {
      key: 'options',
      label: 'Options',
      src: EOC_ASSETS.menuBtnOption,
      onClick: onOptions,
    },
    {
      key: 'credits',
      label: 'Credits',
      src: EOC_ASSETS.menuBtnCredit,
      onClick: onCredits,
    },
    {
      key: 'exit',
      label: 'Exit',
      src: EOC_ASSETS.menuBtnExit,
      onClick: onExit,
    },
  ];

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-[#0b0805] select-none"
      style={{containerType: 'size'}}>
      <style>{`
        .eoc-png-btn {
          position: relative;
          display: inline-block;
          width: fit-content;
          padding: 0;
          border: none;
          outline: none;
          background: transparent;
          cursor: pointer;
        }
        .eoc-png-btn-label {
          font-family: 'Cinzel', serif;
          font-weight: 800;
          font-size: clamp(15px, 4.1cqh, 27px);
          letter-spacing: 0.06em;
          color: #1e1004;
          text-shadow:
            0 1px 0 rgba(255, 242, 205, 0.58),
            0 0 1px rgba(30, 16, 4, 0.35);
          line-height: 1;
        }
      `}</style>

      {/* 1. BACKGROUND POLOS FULL-SCREEN */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0b0805]">
        <img
          src={EOC_ASSETS.mainMenu}
          alt="Empire of Crowns Main Menu"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/32 via-transparent to-black/15" />
      </div>

      {/* 2. BADGE PROFIL AKTIF (POJOK KANAN ATAS) */}
      {profileBadge && (
        <div className="absolute top-[clamp(10px,2.8cqh,24px)] right-[clamp(14px,3cqw,32px)] z-30">
          {profileBadge}
        </div>
      )}

      {/* 3. LOGO TETAP DI POSISI AWAL KIRI ATAS */}
      <div className="pointer-events-none absolute top-[clamp(10px,2.8cqh,34px)] left-[clamp(18px,4.5cqw,56px)] z-10 w-[clamp(220px,31cqw,340px)]">
        <img
          src={EOC_ASSETS.logoMenu}
          alt="Empire of Crowns"
          fetchPriority="high"
          decoding="async"
          className="h-auto max-h-[clamp(62px,23cqh,155px)] w-full object-contain object-left drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* 4. 5 TOMBOL PNG 600x95 + TEKS HTML TAJAM */}
      <nav
        aria-label="Main Menu"
        className="absolute z-20 flex flex-col items-start"
        style={{
          top: MENU_TOP,
          left: MENU_LEFT,
          gap: BUTTON_GAP,
        }}
      >
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-label={item.label}
            title={item.label}
            {...menuPressEvents}
            onClick={(e) => runMenuPress(e.currentTarget, item.onClick)}
            className="eoc-png-btn eoc-menu-press"
          >
            <img
              src={item.src}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="pointer-events-none block w-auto max-w-[44cqw] object-contain"
              style={{height: BUTTON_HEIGHT}}
            />
            <span
              className="eoc-png-btn-label pointer-events-none absolute inset-y-0 flex items-center"
              style={{
                left: TEXT_LEFT,
                right: TEXT_RIGHT,
                justifyContent: ({left: 'flex-start', center: 'center'} as const)[TEXT_ALIGN],
              }}
            >
              <span className="truncate">{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <span className="pointer-events-none absolute top-1/2 right-[6%] z-10 -translate-y-1/2 rounded border border-[#5a3b12]/80 bg-[#2a1a09]/92 px-1.5 py-0.5 font-mono text-[clamp(8px,1.7cqh,11px)] font-bold text-[#f5d88a] shadow">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* 5. TAGLINE KIRI BAWAH TETAP DI POSISI AWAL */}
      <footer className="pointer-events-none absolute bottom-[clamp(10px,2.8cqh,34px)] left-[clamp(18px,4.5cqw,56px)] z-10 w-fit">
        <div className="border-y border-[#c99a3b]/80 bg-gradient-to-r from-[#1a1108]/95 via-[#261a0d]/90 to-transparent px-[clamp(14px,2.5cqw,24px)] py-[clamp(3px,0.8cqh,6px)]">
          <p
            className="text-[clamp(11px,2.2cqh,15px)] font-semibold tracking-wide text-[#ebd59a]"
            style={{fontFamily: "'Crimson Pro', serif"}}
          >
            A Greater Empire Awaits...
          </p>
        </div>
      </footer>
    </div>
  );
};
