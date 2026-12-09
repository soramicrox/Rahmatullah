import {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Compass,
  Eye,
  Gamepad2,
  Monitor,
  RotateCcw,
  Rocket,
  Volume2,
  X,
} from 'lucide-react';
import {VoidHangarPanel} from './VoidHangarPanel';
import {ALL_CELESTIAL_BODIES, loadDiscoveredIds} from './solarSystemData';
import {
  DEFAULT_ECHOES_SETTINGS,
  type EchoesSettings,
  voidAudio,
} from './echoesSettings';

export type MenuPanelType = 'exploration' | 'codex' | 'hangar' | 'settings' | null;

interface VoidSystemsModalProps {
  panel: MenuPanelType;
  settings: EchoesSettings;
  selectedShipId: string;
  selectedLiveryId: string;
  shipYawOffsetDeg: number;
  onSelectShip: (id: string) => void;
  onSelectLivery: (id: string) => void;
  onChangeYaw: (deg: number) => void;
  onUpdateSettings: (next: EchoesSettings) => void;
  onSelectMode: (mode: 'Free Roam' | 'Expedition') => void;
  onClose: () => void;
}

export function VoidSystemsModal({
  panel,
  settings,
  selectedShipId,
  selectedLiveryId,
  shipYawOffsetDeg,
  onSelectShip,
  onSelectLivery,
  onChangeYaw,
  onUpdateSettings,
  onSelectMode,
  onClose,
}: VoidSystemsModalProps) {
  const [settingsTab, setSettingsTab] = useState<'graphics' | 'audio' | 'controls' | 'hud'>(
    'graphics',
  );

  const handleRestoreDefaults = () => {
    voidAudio.playClick();
    onUpdateSettings(DEFAULT_ECHOES_SETTINGS);
  };

  const handleClose = () => {
    voidAudio.playClose();
    onClose();
  };

  const headerMeta: Record<Exclude<MenuPanelType, null>, {eyebrow: string; title: string}> = {
    exploration: {
      eyebrow: 'Mission Select // Exploration Mode',
      title: 'Choose Exploration Directive',
    },
    codex: {
      eyebrow: 'Astronomical Database // Star Map & Codex',
      title: 'Cataloged Celestial Bodies',
    },
    hangar: {
      eyebrow: 'Fleet Telemetry // Ship Hangar',
      title: 'Fleet Hangar & Customization',
    },
    settings: {
      eyebrow: 'Ship Computer // Systems & Settings',
      title: 'Configuration Matrix',
    },
  };

  return (
    <AnimatePresence>
      {panel && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.16}}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#02050D]/80 p-3 sm:p-5"
          onClick={handleClose}
        >
          <motion.div
            initial={{opacity: 0, y: 10, scale: 0.98}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 8, scale: 0.98}}
            transition={{duration: 0.18}}
            role="dialog"
            aria-modal="true"
            className="pointer-events-auto relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#081224]/95 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dedicated Non-Overlapping Header with Guaranteed-Clickable X Button */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7">
              <div>
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#FFB020] uppercase sm:text-[11px]">
                  {headerMeta[panel].eyebrow}
                </p>
                <h3 className="mt-1 font-[var(--font-display)] text-lg font-bold sm:text-2xl">
                  {headerMeta[panel].title}
                </h3>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close panel"
                className="flex h-10 w-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:border-[#FFB020]/60 hover:bg-white/20 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto p-5 sm:p-7">
              {panel === 'exploration' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => onSelectMode('Free Roam')}
                    className="group cursor-pointer touch-manipulation rounded-xl border border-white/15 bg-white/[0.04] p-5 text-left transition hover:border-[#FFB020]/60 hover:bg-white/[0.08]"
                  >
                    <Compass className="h-6 w-6 text-sky-400" />
                    <h4 className="mt-3 text-base font-bold text-white group-hover:text-[#FFB020]">
                      FREE ROAM / SANDBOX
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                      Unrestricted solar system exploration. Fly freely between planets, moons, and
                      deep-space vistas with zero mission pressure.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectMode('Expedition')}
                    className="group cursor-pointer touch-manipulation rounded-xl border border-white/15 bg-white/[0.04] p-5 text-left transition hover:border-[#FFB020]/60 hover:bg-white/[0.08]"
                  >
                    <Rocket className="h-6 w-6 text-[#FFB020]" />
                    <h4 className="mt-3 text-base font-bold text-white group-hover:text-[#FFB020]">
                      EXPEDITION / MISSION
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                      Guided deep-space objectives: scan five distinct worlds, visit icy moons, and
                      investigate anomalous signals.
                    </p>
                  </button>
                </div>
              )}

              {panel === 'codex' && (
                <div>
                  <p className="mb-3 font-mono text-[10px] tracking-[0.12em] text-white/55 uppercase">
                    Sector 01 & Sector 02 Astronomical Database (Scan objects in flight to unlock)
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {ALL_CELESTIAL_BODIES.map((body) => {
                      const unlocked = loadDiscoveredIds().includes(body.id);
                      return (
                        <div
                          key={body.id}
                          className="rounded-xl border border-white/10 bg-white/[0.04] p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-white">{body.name}</h4>
                            <span
                              className={`font-mono text-[10px] ${
                                unlocked ? 'text-emerald-400' : 'text-[#FFB020]'
                              }`}
                            >
                              {unlocked ? 'SCANNED' : 'UNSCANNED'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-white/65">{body.classification}</p>
                          <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-sky-300/80">
                            <span>Dist: {body.distanceAU}</span>
                            <span>{unlocked ? body.sizeLabel : 'Scan Required'}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {panel === 'hangar' && (
                <VoidHangarPanel
                  selectedShipId={selectedShipId}
                  selectedLiveryId={selectedLiveryId}
                  shipYawOffsetDeg={shipYawOffsetDeg}
                  onSelectShip={onSelectShip}
                  onSelectLivery={onSelectLivery}
                  onChangeYaw={onChangeYaw}
                />
              )}

              {panel === 'settings' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div className="flex flex-wrap gap-2">
                      {[
                        {id: 'graphics' as const, label: 'Graphics', Icon: Monitor},
                        {id: 'audio' as const, label: 'Audio', Icon: Volume2},
                        {id: 'controls' as const, label: 'Controls', Icon: Gamepad2},
                        {id: 'hud' as const, label: 'HUD', Icon: Eye},
                      ].map(({id, label, Icon}) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            voidAudio.playClick();
                            setSettingsTab(id);
                          }}
                          className={`inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            settingsTab === id
                              ? 'bg-[#FFB020] text-[#14213D]'
                              : 'bg-white/5 text-white/75 hover:bg-white/15'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleRestoreDefaults}
                      className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 font-mono text-[11px] text-white/80 hover:bg-white/15"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>RESTORE DEFAULTS</span>
                    </button>
                  </div>

                  <div className="mt-4 space-y-4 text-xs">
                    {settingsTab === 'graphics' && (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>Graphics Quality (Next Scene Load)</span>
                          <div className="flex gap-1.5">
                            {(['low', 'medium', 'high'] as const).map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() =>
                                  onUpdateSettings({
                                    ...settings,
                                    graphics: {...settings.graphics, quality: q},
                                  })
                                }
                                className={`cursor-pointer rounded-md px-3 py-1 uppercase ${
                                  settings.graphics.quality === q
                                    ? 'bg-[#FFB020] font-bold text-[#14213D]'
                                    : 'bg-white/10 text-white/75'
                                }`}
                              >
                                {q}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          <span>Brightness ({settings.graphics.brightness}%)</span>
                          <input
                            type="range"
                            min={50}
                            max={150}
                            value={settings.graphics.brightness}
                            onChange={(e) =>
                              onUpdateSettings({
                                ...settings,
                                graphics: {...settings.graphics, brightness: Number(e.target.value)},
                              })
                            }
                            className="w-40 accent-[#FFB020]"
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <span>Solar Glow / Bloom Effect</span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                ...settings,
                                graphics: {...settings.graphics, bloom: !settings.graphics.bloom},
                              })
                            }
                            className={`cursor-pointer rounded-md px-3 py-1 font-mono ${
                              settings.graphics.bloom
                                ? 'bg-emerald-500/25 text-emerald-300'
                                : 'bg-white/10 text-white/60'
                            }`}
                          >
                            {settings.graphics.bloom ? 'ENABLED' : 'DISABLED'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <span>Starfield Particles</span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                ...settings,
                                graphics: {
                                  ...settings.graphics,
                                  particles: !settings.graphics.particles,
                                },
                              })
                            }
                            className={`cursor-pointer rounded-md px-3 py-1 font-mono ${
                              settings.graphics.particles
                                ? 'bg-emerald-500/25 text-emerald-300'
                                : 'bg-white/10 text-white/60'
                            }`}
                          >
                            {settings.graphics.particles ? 'ENABLED' : 'DISABLED'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <span>FPS Limit</span>
                          <div className="flex gap-1.5">
                            {([30, 60, 0] as const).map((fps) => (
                              <button
                                key={fps}
                                type="button"
                                onClick={() =>
                                  onUpdateSettings({
                                    ...settings,
                                    graphics: {...settings.graphics, fpsLimit: fps},
                                  })
                                }
                                className={`cursor-pointer rounded-md px-2.5 py-1 ${
                                  settings.graphics.fpsLimit === fps
                                    ? 'bg-[#FFB020] font-bold text-[#14213D]'
                                    : 'bg-white/10 text-white/75'
                                }`}
                              >
                                {fps === 0 ? 'Unlimited' : `${fps} FPS`}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {settingsTab === 'audio' && (
                      <>
                        {[
                          {key: 'musicVolume' as const, label: 'Background Music / Ambience'},
                          {key: 'sfxVolume' as const, label: 'UI & Sound Effects'},
                          {key: 'engineVolume' as const, label: 'Engine Hum Volume'},
                          {key: 'radarVolume' as const, label: 'Sonar / Radar Sound'},
                        ].map((item) => (
                          <div key={item.key} className="flex items-center justify-between gap-4">
                            <span>
                              {item.label} ({settings.audio[item.key]}%)
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={settings.audio[item.key]}
                              onChange={(e) =>
                                onUpdateSettings({
                                  ...settings,
                                  audio: {
                                    ...settings.audio,
                                    [item.key]: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-40 accent-[#FFB020]"
                            />
                          </div>
                        ))}
                      </>
                    )}

                    {settingsTab === 'controls' && (
                      <>
                        <div className="flex items-center justify-between gap-4">
                          <span>Camera Sensitivity ({settings.controls.sensitivity}%)</span>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={settings.controls.sensitivity}
                            onChange={(e) =>
                              onUpdateSettings({
                                ...settings,
                                controls: {
                                  ...settings.controls,
                                  sensitivity: Number(e.target.value),
                                },
                              })
                            }
                            className="w-40 accent-[#FFB020]"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span>Joystick Steering Sensitivity ({settings.controls.joystickSensitivity}%)</span>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={settings.controls.joystickSensitivity}
                            onChange={(e) =>
                              onUpdateSettings({
                                ...settings,
                                controls: {
                                  ...settings.controls,
                                  joystickSensitivity: Number(e.target.value),
                                },
                              })
                            }
                            className="w-40 accent-[#FFB020]"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span>Flight Pitch Control (Tuas Naik/Turun)</span>
                            <p className="text-[10px] text-white/45">
                              {settings.controls.invertY
                                ? 'Aircraft Style: Pull Down = Climb Up'
                                : 'Arcade Style: Push Up = Climb Up'}
                            </p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSettings({
                                  ...settings,
                                  controls: {...settings.controls, invertY: false},
                                })
                              }
                              className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[10px] ${
                                !settings.controls.invertY
                                  ? 'bg-[#FFB020] font-bold text-[#14213D]'
                                  : 'bg-white/10 text-white/75'
                              }`}
                            >
                              Arcade
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSettings({
                                  ...settings,
                                  controls: {...settings.controls, invertY: true},
                                })
                              }
                              className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[10px] ${
                                settings.controls.invertY
                                  ? 'bg-[#FFB020] font-bold text-[#14213D]'
                                  : 'bg-white/10 text-white/75'
                              }`}
                            >
                              Aircraft (Invert Y)
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>Virtual Joystick Size</span>
                          <div className="flex gap-1.5">
                            {(['normal', 'large', 'xl'] as const).map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() =>
                                  onUpdateSettings({
                                    ...settings,
                                    controls: {...settings.controls, joystickSize: sz},
                                  })
                                }
                                className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[10px] uppercase ${
                                  settings.controls.joystickSize === sz
                                    ? 'bg-[#FFB020] font-bold text-[#14213D]'
                                    : 'bg-white/10 text-white/75'
                                }`}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Touch / Virtual Joystick</span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                ...settings,
                                controls: {
                                  ...settings.controls,
                                  touchJoystick: !settings.controls.touchJoystick,
                                },
                              })
                            }
                            className={`cursor-pointer rounded-md px-3 py-1 font-mono ${
                              settings.controls.touchJoystick
                                ? 'bg-emerald-500/25 text-emerald-300'
                                : 'bg-white/10 text-white/60'
                            }`}
                          >
                            {settings.controls.touchJoystick ? 'ENABLED' : 'DISABLED'}
                          </button>
                        </div>
                      </>
                    )}

                    {settingsTab === 'hud' && (
                      <>
                        {[
                          {key: 'showHud' as const, label: 'Show In-Game HUD'},
                          {key: 'showMarkers' as const, label: 'Show Navigation Markers'},
                          {key: 'showPanels' as const, label: 'Show Telemetry Info Panels'},
                        ].map((item) => (
                          <div key={item.key} className="flex items-center justify-between">
                            <span>{item.label}</span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSettings({
                                  ...settings,
                                  hud: {...settings.hud, [item.key]: !settings.hud[item.key]},
                                })
                              }
                              className={`cursor-pointer rounded-md px-3 py-1 font-mono ${
                                settings.hud[item.key]
                                  ? 'bg-emerald-500/25 text-emerald-300'
                                  : 'bg-white/10 text-white/60'
                              }`}
                            >
                              {settings.hud[item.key] ? 'VISIBLE' : 'HIDDEN'}
                            </button>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
