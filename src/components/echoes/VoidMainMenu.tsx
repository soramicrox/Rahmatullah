import {useState} from 'react';
import {motion} from 'motion/react';
import {
  Compass,
  Database,
  LogOut,
  Play,
  Rocket,
  Settings,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {type EchoesSettings, voidAudio} from './echoesSettings';
import {type MenuPanelType, VoidSystemsModal} from './VoidSystemsModal';

interface VoidMainMenuProps {
  settings: EchoesSettings;
  selectedShipId: string;
  selectedLiveryId: string;
  shipYawOffsetDeg: number;
  hasSaveData: boolean;
  savedLocationLabel: string | null;
  isMuted: boolean;
  onSelectShip: (id: string) => void;
  onSelectLivery: (id: string) => void;
  onChangeYaw: (deg: number) => void;
  onToggleMute: () => void;
  onUpdateSettings: (next: EchoesSettings) => void;
  onStartMission: (mode: 'Free Roam' | 'Expedition') => void;
  onResumeMission: () => void;
  onExit: () => void;
}

export function VoidMainMenu({
  settings,
  selectedShipId,
  selectedLiveryId,
  shipYawOffsetDeg,
  hasSaveData,
  savedLocationLabel,
  isMuted,
  onSelectShip,
  onSelectLivery,
  onChangeYaw,
  onToggleMute,
  onUpdateSettings,
  onStartMission,
  onResumeMission,
  onExit,
}: VoidMainMenuProps) {
  const [activePanel, setActivePanel] = useState<MenuPanelType>(null);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  

  const triggerMission = (mode: 'Free Roam' | 'Expedition') => {
    voidAudio.playWarp();
    setActivePanel(null);
    onStartMission(mode);
  };

  const menuItems = [
    {
      id: 'continue',
      label: 'CONTINUE / RESUME JOURNEY',
      Icon: Play,
      disabled: !hasSaveData,
      onClick: () => {
        voidAudio.playWarp();
        onResumeMission();
      },
    },
    {
      id: 'newgame',
      label: 'NEW GAME / LAUNCH',
      Icon: Rocket,
      accent: true,
      onClick: () => {
        if (hasSaveData) {
          voidAudio.playClick();
          setConfirmNewGame(true);
        } else {
          triggerMission('Free Roam');
        }
      },
    },
    {
      id: 'exploration',
      label: 'EXPLORATION MODE',
      Icon: Compass,
      onClick: () => {
        voidAudio.playClick();
        setActivePanel('exploration');
      },
    },
    {
      id: 'codex',
      label: 'STAR MAP / CODEX',
      Icon: Database,
      onClick: () => {
        voidAudio.playClick();
        setActivePanel('codex');
      },
    },
    {
      id: 'hangar',
      label: 'SHIP HANGAR / FLEET',
      Icon: Shield,
      onClick: () => {
        voidAudio.playClick();
        setActivePanel('hangar');
      },
    },
    {
      id: 'settings',
      label: 'SYSTEMS / SETTINGS',
      Icon: Settings,
      onClick: () => {
        voidAudio.playClick();
        setActivePanel('settings');
      },
    },
    {
      id: 'exit',
      label: 'EXIT / ABORT MISSION',
      Icon: LogOut,
      danger: true,
      onClick: () => {
        voidAudio.playClose();
        onExit();
      },
    },
  ];

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      transition={{duration: 0.9, ease: 'easeOut'}}
      className="pointer-events-none relative z-20 flex h-full w-full items-center justify-between p-3 [@media(min-height:640px)]:p-8"
    >
      {/* Left Side Telemetry & Quick Mute */}
      <div className="flex h-full flex-col justify-between">
        {settings.hud.showHud ? (
          <div className="pointer-events-auto inline-flex items-center gap-2 self-start rounded-lg border border-white/10 bg-[#040914]/55 px-2.5 py-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FFB020]" />
            <span className="font-mono text-[9px] tracking-[0.12em] text-white/80 uppercase [@media(min-height:640px)]:text-[10px]">
              ORBITAL LINK // {selectedShipId.toUpperCase()}
            </span>
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-col gap-2">
          

          <button
            type="button"
            onClick={() => {
              voidAudio.playClick();
              onToggleMute();
            }}
            aria-label={isMuted ? 'Unmute ambient audio' : 'Mute ambient audio'}
            className="pointer-events-auto inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-[#040914]/55 px-2.5 py-1.5 font-mono text-[10px] text-white/80 transition hover:border-white/35 hover:text-white"
          >
            {isMuted ? (
              <VolumeX className="h-3 w-3 text-white/50" />
            ) : (
              <Volume2 className="h-3 w-3 text-[#FFB020]" />
            )}
            <span>{isMuted ? 'MUTED' : 'AMBIENT ON'}</span>
          </button>
        </div>
      </div>

      {/* Right Translucent Menu Panel */}
      <motion.aside
        initial={{opacity: 0, x: 20}}
        animate={{opacity: 1, x: 0}}
        transition={{duration: 0.7, delay: 0.15}}
        className="pointer-events-auto flex max-h-[calc(100vh-1rem)] w-full max-w-[270px] flex-col justify-between overflow-y-auto rounded-2xl border border-white/12 bg-[#040914]/55 p-3.5 shadow-[0_16px_48px_rgba(0,0,0,0.45)] [@media(min-height:640px)]:max-w-[355px] [@media(min-height:640px)]:p-6"
      >
        <div className="border-b border-white/12 pb-2 [@media(min-height:640px)]:pb-3.5">
          <p className="font-mono text-[8px] tracking-[0.2em] text-[#FFB020] uppercase [@media(min-height:640px)]:text-[10px]">
            Deep Space Exploration
          </p>
          <h1 className="mt-0.5 font-[var(--font-display)] text-base font-bold tracking-[0.1em] text-white uppercase [@media(min-height:640px)]:text-2xl">
            Echoes of the Void
          </h1>
          <p className="hidden text-[11px] tracking-[0.06em] text-white/55 [@media(min-height:640px)]:mt-1 [@media(min-height:640px)]:block">
            Explore the Unknown. Discover the Infinite.
          </p>
        </div>

        <nav
          aria-label="Game Main Menu"
          className="my-1.5 flex flex-col gap-1 [@media(min-height:640px)]:my-3.5 [@media(min-height:640px)]:gap-1.5"
        >
          {menuItems.map(({id, label, Icon, disabled, accent, danger, onClick}) => (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && !disabled) voidAudio.playHover();
              }}
              onClick={() => {
                if (disabled) return;
                onClick();
              }}
              className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1 text-left font-mono text-[10px] tracking-[0.06em] transition-all duration-200 [@media(min-height:640px)]:rounded-xl [@media(min-height:640px)]:px-3.5 [@media(min-height:640px)]:py-2.5 [@media(min-height:640px)]:text-xs ${
                disabled
                  ? 'cursor-not-allowed border-transparent bg-white/[0.02] text-white/25'
                  : accent
                    ? 'cursor-pointer border-[#FFB020]/45 bg-[#FFB020]/18 font-semibold text-[#FFD074] hover:border-[#FFB020] hover:bg-[#FFB020] hover:text-[#14213D]'
                    : danger
                      ? 'cursor-pointer border-transparent bg-white/[0.03] text-rose-300/85 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200'
                      : 'cursor-pointer border-transparent bg-white/[0.04] text-white/85 hover:translate-x-1 hover:border-white/20 hover:bg-white/[0.12] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-3 w-3 shrink-0 opacity-80 [@media(min-height:640px)]:h-3.5 [@media(min-height:640px)]:w-3.5" />
                <span className="truncate">{label}</span>
              </span>
              {disabled && <span className="ml-1 shrink-0 text-[8px] text-white/30">EMPTY</span>}
            </button>
          ))}
        </nav>

        <div className="flex items-center justify-between border-t border-white/10 pt-1.5 font-mono text-[8px] text-white/40 [@media(min-height:640px)]:pt-2.5 [@media(min-height:640px)]:text-[10px]">
          <span>VER 0.2 • FRONT-END</span>
          <span>THREE.JS NASA PBR</span>
        </div>
      </motion.aside>

      {confirmNewGame && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#02050D]/80 p-4"
          onClick={() => setConfirmNewGame(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#FFB020]/35 bg-[#081224]/95 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#FFB020] uppercase">
              Save Protection
            </p>
            <h3 className="mt-1 font-[var(--font-display)] text-lg font-bold">
              Start a New Journey?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-white/75">
              Your saved position{' '}
              {savedLocationLabel && (
                <span className="font-mono text-sky-300">({savedLocationLabel})</span>
              )}{' '}
              will be overwritten and reset to Earth orbit.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  voidAudio.playClose();
                  setConfirmNewGame(false);
                }}
                className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-4 py-2 font-mono text-[11px] font-semibold text-white hover:bg-white/15"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmNewGame(false);
                  triggerMission('Free Roam');
                }}
                className="cursor-pointer rounded-xl bg-[#FFB020] px-4 py-2 font-mono text-[11px] font-bold text-[#14213D] hover:bg-amber-400"
              >
                NEW GAME
              </button>
            </div>
          </div>
        </div>
      )}

      <VoidSystemsModal
        panel={activePanel}
        settings={settings}
        selectedShipId={selectedShipId}
        selectedLiveryId={selectedLiveryId}
        shipYawOffsetDeg={shipYawOffsetDeg}
        onSelectShip={onSelectShip}
        onSelectLivery={onSelectLivery}
        onChangeYaw={onChangeYaw}
        onUpdateSettings={onUpdateSettings}
        onSelectMode={triggerMission}
        onClose={() => setActivePanel(null)}
      />
    </motion.div>
  );
}
