import {Flame, Focus, Orbit, Thermometer, X} from 'lucide-react';
import type {BodyKind} from './solarPhysics';

export interface PlanetInspectorData {
  id: string;
  name: string;
  kind: BodyKind;
  color: string;
  temperatureC: number;
  baseTemperatureC: number;
  rotationRate: number;
  orbitSpeedFactor: number;
  massMultiplier: number;
  hasRings: boolean;
  massLabel: string;
  diameterLabel: string;
  temperatureLabel: string;
  gravityLabel: string;
  distanceLabel: string;
  orbitSpeedLabel: string;
  rotationPeriodLabel: string;
}

interface PlanetInspectorPanelProps {
  data: PlanetInspectorData;
  onClose: () => void;
  onFocusCamera: () => void;
  onChangeTemperature: (newTempC: number) => void;
  onChangeRotationRate: (newRate: number) => void;
  onApplyOrbitVelocityScale: (factor: number) => void;
  onChangeMassScale: (multiplier: number) => void;
  onToggleRings: () => void;
  onExplodeThisPlanet: () => void;
}

function getPreviewGradient(baseColor: string, tempC: number, baseTempC: number): string {
  if (tempC >= 180) {
    return `radial-gradient(circle at 32% 30%, #fef08a, #f97316 42%, #b91c1c 80%, #450a0a)`;
  }
  if (tempC <= -90 && tempC < baseTempC - 25) {
    return `radial-gradient(circle at 32% 30%, #f0f9ff, #7dd3fc 48%, #0284c7 84%, #0c4a6e)`;
  }
  return `radial-gradient(circle at 32% 30%, #ffffff55, ${baseColor} 52%, #090d1a 96%)`;
}

export function PlanetInspectorPanel({
  data,
  onClose,
  onFocusCamera,
  onChangeTemperature,
  onChangeRotationRate,
  onApplyOrbitVelocityScale,
  onChangeMassScale,
  onToggleRings,
  onExplodeThisPlanet,
}: PlanetInspectorPanelProps) {
  const isSun = data.kind === 'sun';
  const isBlackHole = data.kind === 'blackhole';
  const isRocket = data.kind === 'rocket';

  return (
    <aside
      aria-label={`Informasi dan Kontrol ${data.name}`}
      className="pointer-events-auto fixed top-16 right-2 z-30 flex max-h-[calc(100dvh-195px)] w-[290px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0a0f22]/95 text-white shadow-2xl sm:top-16 sm:right-4 sm:max-h-[calc(100dvh-175px)] sm:w-[325px]"
    >
      {/* Header + Planet Preview */}
      <div className="flex items-center justify-between gap-2.5 border-b border-white/10 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            {isBlackHole ? (
              <div className="h-9 w-9 rounded-full bg-black shadow-[0_0_16px_rgba(168,85,247,0.95)] ring-2 ring-purple-400" />
            ) : (
              <div
                className="h-10 w-10 rounded-full shadow-inner ring-1 ring-white/25"
                style={{
                  background: getPreviewGradient(
                    data.color,
                    data.temperatureC,
                    data.baseTemperatureC,
                  ),
                }}
              />
            )}
            {data.hasRings && !isBlackHole && (
              <div className="pointer-events-none absolute h-3.5 w-14 -rotate-12 rounded-full border-2 border-amber-200/75" />
            )}
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
              {data.name}
            </h3>
            <p className="text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
              {isBlackHole
                ? 'Black Hole'
                : isSun
                  ? 'Bintang'
                  : isRocket
                    ? 'Wahana Roket'
                    : data.kind === 'moon'
                      ? 'Bulan'
                      : data.kind === 'dwarf'
                        ? 'Planet Kerdil'
                        : data.kind === 'asteroid'
                          ? 'Asteroid / Kuiper'
                          : 'Planet'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onFocusCamera}
            title="Fokus kamera ke objek"
            aria-label="Fokus kamera ke objek"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-violet-200 transition-colors hover:bg-[#28018a] hover:text-white"
          >
            <Focus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel objek"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 transition-colors hover:bg-rose-600 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-3">
        {/* Complete Biodata Grid */}
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Biodata Objek
          </p>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-xs">
            <div>
              <dt className="text-[10px] text-slate-400">Nama</dt>
              <dd className="truncate font-semibold text-white">{data.name}</dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Massa</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {data.massLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Diameter</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {data.diameterLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Suhu</dt>
              <dd
                className={`font-mono font-semibold tabular-nums ${
                  data.temperatureC >= 200
                    ? 'text-orange-300'
                    : data.temperatureC <= -80
                      ? 'text-sky-300'
                      : 'text-white'
                }`}
              >
                {data.temperatureLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Gravitasi</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {data.gravityLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Jarak Matahari</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {data.distanceLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Kecepatan Orbit</dt>
              <dd className="font-mono font-semibold text-violet-200 tabular-nums">
                {data.orbitSpeedLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Lama Rotasi</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {data.rotationPeriodLabel}
              </dd>
            </div>
          </dl>
        </div>

        {/* Planet Control Panel (no "God Mode" label) */}
        <div className="space-y-3 border-t border-white/10 pt-3">
          <p className="text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
            Panel Kontrol Planet
          </p>

          {!isBlackHole && !isRocket && (
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <Thermometer className="h-3.5 w-3.5 text-orange-300" />
                  <span>Ubah Suhu</span>
                </span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {Math.round(data.temperatureC)} °C
                </span>
              </div>
              <input
                type="range"
                min={-250}
                max={3000}
                step={10}
                value={Math.max(-250, Math.min(3000, data.temperatureC))}
                onChange={(e) => onChangeTemperature(Number(e.target.value))}
                aria-label="Ubah Suhu"
                className="mt-1.5 h-2 w-full cursor-pointer accent-orange-400"
              />
              <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                <span>Beku (-250°C)</span>
                <span>Panas (+3000°C)</span>
              </div>
            </div>
          )}

          {!isBlackHole && !isRocket && (
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200">Kecepatan Rotasi</span>
                <span className="font-mono font-semibold text-violet-200 tabular-nums">
                  {data.rotationRate.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={-6}
                max={12}
                step={0.2}
                value={data.rotationRate}
                onChange={(e) => onChangeRotationRate(Number(e.target.value))}
                aria-label="Ubah Kecepatan Rotasi"
                className="mt-1.5 h-2 w-full cursor-pointer accent-violet-500"
              />
            </div>
          )}

          {!isSun && (
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200">Kecepatan Orbit</span>
                <span className="font-mono font-semibold text-sky-200 tabular-nums">
                  {data.orbitSpeedLabel}
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={2.2}
                step={0.05}
                value={data.orbitSpeedFactor}
                onChange={(e) => onApplyOrbitVelocityScale(Number(e.target.value))}
                aria-label="Ubah Kecepatan Orbit"
                className="mt-1.5 h-2 w-full cursor-pointer accent-sky-400"
              />
              <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                <span>Jatuh ke Matahari</span>
                <span>Keluar Orbit</span>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-200">Massa / Ukuran</span>
              <span className="font-mono font-semibold text-amber-200 tabular-nums">
                {data.massMultiplier.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={25}
              step={0.2}
              value={data.massMultiplier}
              onChange={(e) => onChangeMassScale(Number(e.target.value))}
              aria-label="Ubah Massa dan Ukuran"
              className="mt-1.5 h-2 w-full cursor-pointer accent-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 pt-1">
            {(data.kind === 'planet' || data.kind === 'dwarf' || data.kind === 'moon') && (
              <button
                type="button"
                onClick={onToggleRings}
                className={`inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  data.hasRings
                    ? 'bg-[#28018a] text-white ring-1 ring-violet-400'
                    : 'bg-white/12 text-white hover:bg-[#28018a]'
                }`}
              >
                <Orbit className="h-4 w-4 text-amber-300" />
                <span>{data.hasRings ? 'Hapus Cincin' : 'Tambah Cincin'}</span>
              </button>
            )}

            {!isBlackHole && (
              <button
                type="button"
                onClick={onExplodeThisPlanet}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600/95 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-500"
              >
                <Flame className="h-4 w-4" />
                <span>Ledakkan Planet Ini</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
