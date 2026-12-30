import React, {useEffect, useRef} from 'react';
import {EOC_ASSETS} from './assetPreloader';

interface EmpireLoadingScreenProps {
  progress: number;
  statusLabel?: string;
  tip: string;
  matchupBadge?: string;
  zIndexClass?: string;
  className?: string;
  onReady?: () => void;
  hideProgress?: boolean;
  children?: React.ReactNode;
}

export const EmpireLoadingScreen: React.FC<EmpireLoadingScreenProps> = ({
  progress,
  statusLabel,
  tip,
  matchupBadge,
  zIndexClass = 'z-30',
  className = '',
  onReady,
  hideProgress = false,
  children,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const bgRef = useRef<HTMLImageElement | null>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const bgDoneRef = useRef(false);
  const logoDoneRef = useRef(false);
  const readyFiredRef = useRef(false);

  const tryFireReady = () => {
    if (readyFiredRef.current) return;
    if (bgDoneRef.current && logoDoneRef.current) {
      readyFiredRef.current = true;
      onReady?.();
    }
  };

  useEffect(() => {
    if (bgRef.current?.complete) bgDoneRef.current = true;
    if (logoRef.current?.complete) logoDoneRef.current = true;
    tryFireReady();
  }, []);

  return (
    <div
      className={`fixed inset-0 overflow-hidden bg-[#0b0907] select-none ${zIndexClass} ${className}`}
      style={{containerType: 'size'}}
    >
      <style>{`
        @keyframes eocLsShimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .eoc-ls-progress-fill {
          background: linear-gradient(90deg, #9e6a11 0%, #f1c446 40%, #ffe694 65%, #d69c25 100%);
          box-shadow: 0 0 12px rgba(241, 196, 70, 0.7);
          position: relative;
          overflow: hidden;
        }
        .eoc-ls-progress-fill::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
          animation: eocLsShimmer 2s infinite linear;
        }
        .eoc-ls-frame {
          border: 3px solid #c99a3b;
          box-shadow:
            inset 0 0 0 1px rgba(0, 0, 0, 0.9),
            inset 0 0 28px rgba(0, 0, 0, 0.65);
        }
      `}</style>

      {/* 1. BACKGROUND POLOS FULL-SCREEN (scale-[1.06] membuang garis bingkai bawaan WA0005) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0b0907]">
        <img
          ref={bgRef}
          src={EOC_ASSETS.loading}
          alt="Empire of Crowns Background"
          fetchPriority="high"
          decoding="async"
          onLoad={() => {
            bgDoneRef.current = true;
            tryFireReady();
          }}
          onError={() => {
            bgDoneRef.current = true;
            tryFireReady();
          }}
          className="h-full w-full scale-[1.06] object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/75" />
      </div>

      {/* 2. BINGKAI EMAS & ORNAMEN SUDUT (selalu presisi di semua rasio layar) */}
      <div className="eoc-ls-frame pointer-events-none absolute inset-0 z-20">
        <svg className="absolute top-0 left-0 h-[clamp(44px,13cqh,104px)] w-[clamp(44px,13cqh,104px)] text-[#d4a64a] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]" viewBox="0 0 100 100" fill="none">
          <path d="M0,0 L78,0 C55,22 22,55 0,78 Z" fill="#140d07" />
          <path d="M0,0 L72,0 C50,20 20,50 0,72 Z" stroke="currentColor" strokeWidth="3" />
          <path d="M10,10 C32,10 34,32 10,44 C30,34 40,42 52,10" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="17" cy="17" r="4" fill="#f3d27a" />
        </svg>
        <svg className="absolute top-0 right-0 h-[clamp(44px,13cqh,104px)] w-[clamp(44px,13cqh,104px)] scale-x-[-1] text-[#d4a64a] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]" viewBox="0 0 100 100" fill="none">
          <path d="M0,0 L78,0 C55,22 22,55 0,78 Z" fill="#140d07" />
          <path d="M0,0 L72,0 C50,20 20,50 0,72 Z" stroke="currentColor" strokeWidth="3" />
          <path d="M10,10 C32,10 34,32 10,44 C30,34 40,42 52,10" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="17" cy="17" r="4" fill="#f3d27a" />
        </svg>
        <svg className="absolute bottom-0 left-0 h-[clamp(44px,13cqh,104px)] w-[clamp(44px,13cqh,104px)] scale-y-[-1] text-[#d4a64a] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]" viewBox="0 0 100 100" fill="none">
          <path d="M0,0 L78,0 C55,22 22,55 0,78 Z" fill="#140d07" />
          <path d="M0,0 L72,0 C50,20 20,50 0,72 Z" stroke="currentColor" strokeWidth="3" />
          <path d="M10,10 C32,10 34,32 10,44 C30,34 40,42 52,10" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="17" cy="17" r="4" fill="#f3d27a" />
        </svg>
        <svg className="absolute right-0 bottom-0 h-[clamp(44px,13cqh,104px)] w-[clamp(44px,13cqh,104px)] scale-[-1] text-[#d4a64a] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]" viewBox="0 0 100 100" fill="none">
          <path d="M0,0 L78,0 C55,22 22,55 0,78 Z" fill="#140d07" />
          <path d="M0,0 L72,0 C50,20 20,50 0,72 Z" stroke="currentColor" strokeWidth="3" />
          <path d="M10,10 C32,10 34,32 10,44 C30,34 40,42 52,10" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="17" cy="17" r="4" fill="#f3d27a" />
        </svg>
      </div>

      {/* 3. KONTEN: LOGO PNG TERPISAH + TIP/PROGRESS BAR */}
      <main className="relative z-10 flex h-full w-full flex-col justify-between px-[clamp(22px,5cqw,60px)] py-[clamp(14px,3.6cqh,40px)]">
        <div className="flex w-full items-start justify-between gap-4">
          <img
            ref={logoRef}
            src="/assets/aistudio/logo_loading_screen.webp"
            alt="Empire of Crowns"
            fetchPriority="high"
            decoding="async"
            onLoad={() => {
              logoDoneRef.current = true;
              tryFireReady();
            }}
            onError={() => {
              logoDoneRef.current = true;
              tryFireReady();
            }}
            className="h-[clamp(68px,26cqh,210px)] w-auto max-w-[46cqw] object-contain object-left-top drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)]"
          />

          {matchupBadge && (
            <div className="eoc-ribbon-dark pointer-events-none mr-[clamp(6px,2cqw,20px)] rounded-md px-3 py-1 text-right">
              <p className="eoc-font-display text-[clamp(9px,2cqh,13px)] font-bold text-[#F5C84C]">
                {matchupBadge}
              </p>
            </div>
          )}
        </div>

        {!hideProgress && (
          <footer className="mx-auto flex w-full max-w-[min(86cqw,680px)] flex-col items-center gap-[clamp(5px,1.4cqh,11px)]">
            <div className="w-full border-y border-[#c99a3b]/55 bg-black/72 px-4 py-[clamp(4px,0.9cqh,8px)] text-center shadow-lg backdrop-blur-[2px]">
              <p
                className="text-[clamp(11px,2.5cqh,18px)] leading-snug tracking-wide text-[#e8dfc8]"
                style={{fontFamily: "'Crimson Pro', serif"}}
              >
                <span className="font-semibold text-[#f0c659]" style={{fontFamily: "'Cinzel', serif"}}>
                  Tip:{' '}
                </span>
                {tip}
              </p>
            </div>

            <div className="relative flex w-full items-center">
              <div className="z-10 -mr-2 h-3 w-3 shrink-0 rotate-45 border-2 border-[#c99a3b] bg-[#1a130b]" />
              <div className="h-[clamp(12px,2.4cqh,20px)] w-full overflow-hidden border-2 border-[#c99a3b] bg-[#140e08]/90 p-[2px] shadow-[0_4px_14px_rgba(0,0,0,0.85)]">
                <div
                  className="eoc-ls-progress-fill h-full transition-[width] duration-200 ease-out"
                  style={{width: `${clamped}%`}}
                />
              </div>
              <div className="z-10 -ml-2 h-3 w-3 shrink-0 rotate-45 border-2 border-[#c99a3b] bg-[#1a130b]" />
            </div>

            <div className="flex w-full max-w-[300px] items-center justify-center gap-2.5">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#d4a64a] to-transparent" />
              <span
                className="whitespace-nowrap text-[clamp(11px,2.2cqh,15px)] font-semibold tracking-[0.18em] text-[#f0d89a] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                style={{fontFamily: "'Cinzel', serif"}}
              >
                {clamped >= 100 ? 'Ready!' : `Loading... ${clamped}%`}
              </span>
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#d4a64a] to-transparent" />
            </div>

            {statusLabel && (
              <p
                className="-mt-1 max-w-full truncate text-[clamp(9px,1.7cqh,12px)] text-[#E8D2A1]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                style={{fontFamily: "'Crimson Pro', serif"}}
              >
                {statusLabel}
              </p>
            )}
          </footer>
        )}
      </main>

      {children}
    </div>
  );
};
