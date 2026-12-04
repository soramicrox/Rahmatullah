import {Compass, Palette, Shield} from 'lucide-react';
import {voidAudio} from './echoesSettings';
import {SHIP_CATALOG, SHIP_LIVERIES} from './shipCatalog';

interface VoidHangarPanelProps {
  selectedShipId: string;
  selectedLiveryId: string;
  shipYawOffsetDeg: number;
  onSelectShip: (id: string) => void;
  onSelectLivery: (id: string) => void;
  onChangeYaw: (deg: number) => void;
}

export function VoidHangarPanel({
  selectedShipId,
  selectedLiveryId,
  shipYawOffsetDeg,
  onSelectShip,
  onSelectLivery,
  onChangeYaw,
}: VoidHangarPanelProps) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2.5 font-mono text-[10px] tracking-[0.12em] text-white/55 uppercase">
          Select Active Vessel (Live 3D Preview)
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SHIP_CATALOG.map((ship) => {
            const active = ship.id === selectedShipId;
            return (
              <button
                key={ship.id}
                type="button"
                onClick={() => {
                  voidAudio.playClick();
                  onSelectShip(ship.id);
                }}
                className={`cursor-pointer touch-manipulation rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-[#FFB020] bg-[#FFB020]/15'
                    : 'border-white/12 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{ship.name}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      active ? 'text-[#FFB020]' : 'text-white/45'
                    }`}
                  >
                    {active ? 'ACTIVE' : 'SELECT'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-white/65">
                  {ship.shipClass} • {ship.propulsion}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Multi-Tone Aero Livery Selector */}
      <div className="border-t border-white/10 pt-4">
        <div className="mb-2.5 flex items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-white/55 uppercase">
          <Palette className="h-3.5 w-3.5 text-[#FFB020]" />
          <span>Fleet Livery &amp; Markings</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SHIP_LIVERIES.map((liv) => {
            const active = liv.id === selectedLiveryId;
            return (
              <button
                key={liv.id}
                type="button"
                onClick={() => {
                  voidAudio.playClick();
                  onSelectLivery(liv.id);
                }}
                className={`flex cursor-pointer touch-manipulation items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-[#FFB020] bg-[#FFB020]/18 text-white'
                    : 'border-white/12 bg-white/[0.04] text-white/80 hover:border-white/30 hover:bg-white/[0.08]'
                }`}
              >
                {/* 3-Tone Split Livery Badge */}
                <div className="flex h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/25">
                  <span
                    className="h-full w-1/2"
                    style={{backgroundColor: liv.primaryHex ?? '#CBD5E1'}}
                  />
                  <span className="h-full w-1/4" style={{backgroundColor: liv.secondaryHex}} />
                  <span className="h-full w-1/4" style={{backgroundColor: liv.accentHex}} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{liv.label}</p>
                  <p className="truncate font-mono text-[9px] text-white/55">
                    {liv.teamTag} • {liv.sponsors[0]}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Heading Calibration */}
      <div className="border-t border-white/10 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-white/55 uppercase">
            <Compass className="h-3.5 w-3.5 text-sky-400" />
            <span>Model Heading Adjust ({shipYawOffsetDeg}°)</span>
          </div>
          <div className="flex gap-1.5">
            {[-90, 0, 90, 180].map((deg) => (
              <button
                key={deg}
                type="button"
                onClick={() => {
                  voidAudio.playClick();
                  onChangeYaw(deg);
                }}
                className={`cursor-pointer rounded-md px-2 py-1 font-mono text-[10px] ${
                  shipYawOffsetDeg === deg
                    ? 'bg-[#FFB020] font-bold text-[#14213D]'
                    : 'bg-white/10 text-white/75 hover:bg-white/20'
                }`}
              >
                {deg}°
              </button>
            ))}
          </div>
        </div>
        <input
          type="range"
          min={-180}
          max={180}
          step={5}
          value={shipYawOffsetDeg}
          onChange={(e) => onChangeYaw(Number(e.target.value))}
          className="mt-2.5 w-full accent-[#FFB020]"
        />
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-sky-400/25 bg-sky-400/10 p-3 text-xs text-sky-200">
        <Shield className="h-4 w-4 shrink-0 text-sky-400" />
        <span>Close this panel to inspect your chosen vessel &amp; livery in orbit.</span>
      </div>
    </div>
  );
}
