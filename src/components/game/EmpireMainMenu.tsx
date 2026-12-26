import React, {useState} from 'react';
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
const MENU_TOP = '28.5vh';                         // Naikin = makin turun
const MENU_LEFT = 'clamp(52px, 8.8vw, 132px)';     // Geser seluruh tombol ke kanan
const BUTTON_HEIGHT = 'clamp(36px, 11.2vh, 66px)'; // Tinggi tombol (lebar ikut rasio asli 600x95)
const BUTTON_GAP = 'clamp(2px, 0.8vh, 7px)';       // Jarak vertikal antar tombol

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
  const [activeKey, setActiveKey] = useState<MenuKey>('new-game');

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
    <div className="fixed inset-0 z-30 overflow-hidden bg-[#0b0805] select-none">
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
          will-change: filter;
          filter: drop-shadow(0 4px 7px rgba(0, 0, 0, 0.78));
          transition: filter 0.16s ease;
        }

        /* Hover hanya aktif di mouse (PC), tidak nyangkut di layar sentuh HP */
        @media (hover: hover) and (pointer: fine) {
          .eoc-png-btn:hover {
            filter:
              brightness(1.06)
              drop-shadow(0 0 1.2px #fff2a8)
              drop-shadow(0 0 3.5px rgba(255, 198, 48, 0.9))
              drop-shadow(0 0 7px rgba(255, 168, 24, 0.52))
              drop-shadow(0 4px 7px rgba(0, 0, 0, 0.78));
          }
        }

        @keyframes eocPngRimGlow {
          0%, 100% {
            filter:
              brightness(1.05)
              drop-shadow(0 0 1.2px #fff4b8)
              drop-shadow(0 0 3.2px rgba(255, 200, 45, 0.95))
              drop-shadow(0 0 6.5px rgba(255, 168, 20, 0.55))
              drop-shadow(0 4px 7px rgba(0, 0, 0, 0.75));
          }
          50% {
            filter:
              brightness(1.1)
              drop-shadow(0 0 1.8px #fff9cc)
              drop-shadow(0 0 4.8px rgba(255, 212, 65, 1))
              drop-shadow(0 0 9.5px rgba(255, 178, 28, 0.72))
              drop-shadow(0 4px 8px rgba(0, 0, 0, 0.78));
          }
        }

        .eoc-png-btn.is-active {
          animation: eocPngRimGlow 1.7s ease-in-out infinite;
        }

        .eoc-png-btn-label {
          font-family: 'Cinzel', serif;
          font-weight: 800;
          font-size: clamp(15px, 4.1vh, 27px);
          letter-spacing: 0.06em;
          color: #1e1004;
          text-shadow:
            0 1px 0 rgba(255, 242, 205, 0.58),
            0 0 1px rgba(30, 16, 4, 0.35);
          line-height: 1;
        }

        .eoc-png-btn.is-active .eoc-png-btn-label {
          color: #180b01;
          text-shadow: 0 1px 1px rgba(255, 246, 198, 0.72);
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
        <div className="absolute top-[clamp(10px,2.8vh,24px)] right-[clamp(14px,3vw,32px)] z-30">
          {profileBadge}
        </div>
      )}

      {/* 3. LOGO TETAP DI POSISI AWAL KIRI ATAS */}
      <div className="pointer-events-none absolute top-[clamp(10px,2.8vh,34px)] left-[clamp(18px,4.5vw,56px)] z-10 w-[clamp(220px,31vw,340px)]">
        <img
          src={EOC_ASSETS.logoMenu}
          alt="Empire of Crowns"
          fetchPriority="high"
          decoding="async"
          className="h-auto max-h-[clamp(62px,23vh,155px)] w-full object-contain object-left drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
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
            onMouseEnter={() => setActiveKey(item.key)}
            onFocus={() => setActiveKey(item.key)}
            onPointerDown={() => setActiveKey(item.key)}
            onClick={item.onClick}
            className={`eoc-png-btn ${activeKey === item.key ? 'is-active' : ''}`}
          >
            <img
              src={item.src}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="pointer-events-none block w-auto max-w-[44vw] object-contain"
              style={{height: BUTTON_HEIGHT}}
            />
            <span
              className="eoc-png-btn-label pointer-events-none absolute inset-y-0 flex items-center"
              style={{
                left: TEXT_LEFT,
                right: TEXT_RIGHT,
                justifyContent: TEXT_ALIGN === 'center' ? 'center' : 'flex-start',
              }}
            >
              <span className="truncate">{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <span className="pointer-events-none absolute top-1/2 right-[6%] z-10 -translate-y-1/2 rounded border border-[#5a3b12]/80 bg-[#2a1a09]/92 px-1.5 py-0.5 font-mono text-[clamp(8px,1.7vh,11px)] font-bold text-[#f5d88a] shadow">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* 5. TAGLINE KIRI BAWAH TETAP DI POSISI AWAL */}
      <footer className="pointer-events-none absolute bottom-[clamp(10px,2.8vh,34px)] left-[clamp(18px,4.5vw,56px)] z-10 w-fit">
        <div className="border-y border-[#c99a3b]/80 bg-gradient-to-r from-[#1a1108]/95 via-[#261a0d]/90 to-transparent px-[clamp(14px,2.5vw,24px)] py-[clamp(3px,0.8vh,6px)]">
          <p
            className="text-[clamp(11px,2.2vh,15px)] font-semibold tracking-wide text-[#ebd59a]"
            style={{fontFamily: "'Crimson Pro', serif"}}
          >
            A Greater Empire Awaits...
          </p>
        </div>
      </footer>
    </div>
  );
};
