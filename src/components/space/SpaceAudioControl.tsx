import {useEffect, useRef, useState} from 'react';
import {Music2, Sparkles, Volume2, VolumeX, X} from 'lucide-react';
import {spaceAudio, type SpaceAudioSettings} from './spaceAudio';

interface SpaceAudioControlProps {
  mode: 'select' | 'milkyway' | 'solar';
  hudVisible: boolean;
  isMobileUi: boolean;
  inline?: boolean;
}

export function SpaceAudioControl({
  mode,
  hudVisible,
  isMobileUi,
  inline = false,
}: SpaceAudioControlProps) {
  const [settings, setSettings] = useState<SpaceAudioSettings>(() =>
    spaceAudio.getSettings(),
  );
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return spaceAudio.subscribe(() => {
      setSettings(spaceAudio.getSettings());
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [open]);

  const positionClass = inline
    ? 'relative z-[90] pointer-events-auto'
    : isMobileUi
      ? mode === 'select'
        ? 'fixed z-[90] top-2 right-[82px]'
        : hudVisible
          ? 'fixed z-[90] max-[419px]:top-11 max-[419px]:right-2 min-[420px]:top-2 min-[420px]:right-[138px]'
          : 'fixed z-[90] top-2 right-[130px]'
      : mode === 'select'
        ? 'fixed z-[90] top-3 right-[108px] sm:top-4 sm:right-[116px]'
        : hudVisible
          ? 'fixed z-[90] top-3 right-[170px] sm:top-4 sm:right-[286px]'
          : 'fixed z-[90] top-3 right-[170px] sm:top-4 sm:right-[180px]';

  const isAudible =
    !settings.muted && (settings.musicVolume > 0 || settings.sfxVolume > 0);

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className={positionClass}
    >
      <button
        type="button"
        onClick={() => {
          spaceAudio.playMenuClick();
          setOpen((v) => !v);
        }}
        title={isAudible ? 'Pengaturan Audio Space (Aktif)' : 'Audio Space (Mute)'}
        aria-label="Pengaturan Audio Space"
        aria-expanded={open}
        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-white shadow-lg backdrop-blur-md transition-colors ${
          isMobileUi
            ? hudVisible || mode === 'select'
              ? 'h-8 w-8 text-[11px]'
              : 'h-8 w-8 bg-[#0b1022]/45 text-[11px]'
            : 'min-h-[42px] px-3 py-2 text-xs font-semibold sm:text-sm'
        } ${
          open
            ? 'border-violet-400 bg-[#28018a] text-white'
            : isAudible
              ? 'border-white/20 bg-[#0b1022]/92 hover:border-violet-400 hover:bg-[#28018a]'
              : 'border-rose-400/40 bg-[#1a0d1c]/90 text-rose-200 hover:border-rose-400'
        }`}
      >
        {isAudible ? (
          <Volume2
            className={
              isMobileUi ? 'h-3.5 w-3.5 text-sky-300' : 'h-4 w-4 text-sky-300'
            }
            strokeWidth={2.1}
          />
        ) : (
          <VolumeX
            className={
              isMobileUi ? 'h-3.5 w-3.5 text-rose-300' : 'h-4 w-4 text-rose-300'
            }
            strokeWidth={2.1}
          />
        )}
        {!isMobileUi && (
          <span className="hidden lg:inline">
            {settings.muted ? 'Mute' : 'Audio'}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Kontrol Volume Audio"
          className={
            isMobileUi
              ? 'fixed top-[max(3rem,calc(env(safe-area-inset-top)+2.75rem))] right-[max(0.5rem,env(safe-area-inset-right))] z-[95] w-[min(248px,calc(100vw-1rem))] rounded-2xl border border-white/15 bg-[#0a0f22]/96 p-3.5 text-left text-white shadow-[0_14px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl'
              : 'absolute top-[calc(100%+8px)] right-0 z-[95] w-[248px] rounded-2xl border border-white/15 bg-[#0a0f22]/96 p-3.5 text-left text-white shadow-[0_14px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl'
          }
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-xs font-bold tracking-wide text-violet-200 uppercase">
              Audio Simulasi
            </span>
            <button
              type="button"
              onClick={() => {
                spaceAudio.playMenuClick();
                setOpen(false);
              }}
              aria-label="Tutup kontrol audio"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-3.5">
            {/* Background Music Volume */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="space-music-vol"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-200"
                >
                  <Music2 className="h-3.5 w-3.5 text-violet-300" />
                  <span>Musik Latar</span>
                </label>
                <span className="font-mono text-[11px] text-violet-200">
                  {settings.musicVolume}%
                </span>
              </div>
              <input
                id="space-music-vol"
                type="range"
                min={0}
                max={100}
                step={1}
                value={settings.musicVolume}
                onChange={(e) => spaceAudio.setMusicVolume(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-violet-500"
              />
            </div>

            {/* Sound Effects Volume */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="space-sfx-vol"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-200"
                >
                  <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                  <span>Efek Suara</span>
                </label>
                <span className="font-mono text-[11px] text-sky-200">
                  {settings.sfxVolume}%
                </span>
              </div>
              <input
                id="space-sfx-vol"
                type="range"
                min={0}
                max={100}
                step={1}
                value={settings.sfxVolume}
                onChange={(e) => spaceAudio.setSfxVolume(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-sky-400"
              />
            </div>

            {/* Master Mute / Unmute Toggle */}
            <button
              type="button"
              onClick={() => spaceAudio.toggleMuted()}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                settings.muted
                  ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                  : 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
              }`}
            >
              {settings.muted ? (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Aktifkan Semua Suara</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  <span>Bisukan Semua (Mute)</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
