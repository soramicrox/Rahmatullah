import {useLayoutEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  RotateCcw,
} from 'lucide-react';
import {formatSci, type PresetScenarioId} from '../solarPhysics';
import {
  REAL_SOLAR_REFERENCE,
  type MissionDefinition,
  type MissionStep,
} from './missionsData';
import type {LabRecordedReading, LabSimulatorTelemetry} from './labTelemetry';

interface MissionStepPanelProps {
  mission: MissionDefinition;
  step: MissionStep;
  stepIndex: number;
  totalSteps: number;
  isStepConfirmed: boolean;
  isMobileUi: boolean;
  telemetry: LabSimulatorTelemetry;
  readings: LabRecordedReading[];
  onRecordReading: (label: string, detail: string) => void;
  onConfirmStep: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onRestartMission: () => void;
  onExitToSandbox: () => void;
  onRequestScenarioReset: (presetId: PresetScenarioId) => void;
}

export function MissionStepPanel({
  mission,
  step,
  stepIndex,
  totalSteps,
  isStepConfirmed,
  isMobileUi,
  telemetry,
  readings,
  onRecordReading,
  onConfirmStep,
  onPrevStep,
  onNextStep,
  onRestartMission,
  onExitToSandbox,
  onRequestScenarioReset,
}: MissionStepPanelProps) {
  const [showRealRefTable, setShowRealRefTable] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const stepScrollRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (stepScrollRef.current) {
      stepScrollRef.current.scrollTop = 0;
    }
  }, [mission.id, step.id]);

  const stampTime = `Thn ${telemetry.simYearsDisplay.toFixed(2)}`;

  const earthBody =
    telemetry.planets.find((p) => p.id === 'earth') ?? telemetry.planets[0];
  const marsBody = telemetry.planets.find((p) => p.id === 'mars');
  const selectedPlanet = telemetry.inspectorData;

  const canCaptureInspector = Boolean(
    selectedPlanet &&
      selectedPlanet.kind !== 'rocket' &&
      selectedPlanet.kind !== 'blackhole',
  );

  const translateToolName = (tool: string) => {
    switch (tool) {
      case 'select':
        return 'Pilih / Amati Objek';
      case 'force':
        return 'Alat Dorong (Δv)';
      case 'laser':
        return 'Laser Panas';
      case 'collide':
        return 'Tabrak Objek';
      case 'add':
        return 'Tambah Objek';
      case 'explode':
        return 'Ledakkan';
      case 'delete':
        return 'Hapus Objek';
      default:
        return tool;
    }
  };

  const handleCaptureMissionReading = () => {
    if (mission.id === 'mission-01') {
      const target =
        selectedPlanet && selectedPlanet.kind !== 'sun'
          ? {
              name: selectedPlanet.name,
              speed: selectedPlanet.metrics.orbitalVelocityKmS,
              dist: selectedPlanet.metrics.distanceAu,
            }
          : earthBody
            ? {
                name: earthBody.name,
                speed: earthBody.orbitalVelocityKmS,
                dist: earthBody.distanceAuSim,
              }
            : null;
      onRecordReading(
        `G = ${telemetry.gravityMultiplier.toFixed(2)}×`,
        target
          ? `${target.name}: v = ${target.speed.toFixed(2)} km/s · jarak = ${target.dist.toFixed(3)} AU (sim)`
          : `Gravitasi ${telemetry.gravityMultiplier.toFixed(2)}× G · ${telemetry.isPlaying ? 'Berjalan' : 'Dijeda'}`,
      );
      return;
    }

    if (mission.id === 'mission-02' && selectedPlanet) {
      const m = selectedPlanet.metrics;
      const hasPeriod =
        selectedPlanet.kind !== 'sun' && Number.isFinite(m.orbitalPeriodDays);
      const periodText = hasPeriod
        ? m.orbitalPeriodDays >= 730
          ? `${m.orbitalPeriodYears.toFixed(2)} thn (sim)`
          : `${m.orbitalPeriodDays.toFixed(1)} hr (sim)`
        : 'Bintang pusat / tidak terikat';
      onRecordReading(
        `${selectedPlanet.name} (Sim)`,
        `r = ${m.distanceAu.toFixed(3)} AU_sim · v = ${m.orbitalVelocityKmS.toFixed(2)} km/s · T = ${periodText}`,
      );
      return;
    }

    if (mission.id === 'mission-03') {
      if (telemetry.actionSummary?.actionLabel === 'Dorongan Δv') {
        const deltaText =
          telemetry.actionSummary.changes
            .map((c) => `${c.label}: ${c.before} → ${c.after}`)
            .join(' · ') || 'Dorongan diberikan';
        onRecordReading(
          `Δv pada ${selectedPlanet?.name ?? 'Objek'}`,
          deltaText,
        );
      } else if (selectedPlanet) {
        onRecordReading(
          `${selectedPlanet.name} (${translateToolName(telemetry.activeTool)})`,
          `v = ${selectedPlanet.metrics.orbitalVelocityKmS.toFixed(2)} km/s · jarak = ${selectedPlanet.metrics.distanceAu.toFixed(3)} AU_sim`,
        );
      }
      return;
    }

    if (mission.id === 'mission-04') {
      const energyStr =
        telemetry.lastCollisionEnergyJ !== null
          ? `Energi ≈ ${formatSci(telemetry.lastCollisionEnergyJ)} J`
          : 'Belum terjadi tabrakan';
      onRecordReading(
        `Mode: ${telemetry.collisionMode === 'merge' ? 'Gabung' : 'Mental'}`,
        `Bumi: ${earthBody ? `${earthBody.massEarth.toFixed(2)} M⊕ (${Math.round(earthBody.surfaceTempC)}°C)` : 'Tidak ada'} · Mars: ${marsBody ? 'Terpisah' : 'Menyatu / Hilang'} · ${energyStr}`,
      );
      return;
    }

    if (mission.id === 'mission-05' && selectedPlanet) {
      const m = selectedPlanet.metrics;
      const periodText =
        selectedPlanet.kind !== 'sun' && Number.isFinite(m.orbitalPeriodDays)
          ? `${m.orbitalPeriodDays.toFixed(2)} hari`
          : 'Bintang induk';
      onRecordReading(
        selectedPlanet.name,
        `jarak = ${m.distanceAu.toFixed(4)} AU · T = ${periodText} · suhu ≈ ${Math.round(m.equilibriumTempC)}°C`,
      );
      return;
    }

    if (mission.id === 'mission-06' && selectedPlanet) {
      const m = selectedPlanet.metrics;
      onRecordReading(
        selectedPlanet.name,
        selectedPlanet.kind === 'sun'
          ? `Massa: ${(selectedPlanet.massEarth / 332946).toFixed(3)} M☉ · v = ${m.orbitalVelocityKmS.toFixed(2)} km/s`
          : `jarak = ${m.distanceAu.toFixed(3)} AU_sim · v = ${m.orbitalVelocityKmS.toFixed(2)} km/s`,
      );
    }
  };

  const renderLiveTelemetryBlock = () => {
    if (mission.id === 'mission-01') {
      return (
        <div className="space-y-1.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">Gravitasi Saat Ini:</span>
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-white">
              {telemetry.gravityMultiplier.toFixed(2)}× G{' '}
              {telemetry.gravityMultiplier === 0
                ? '(Tanpa Gravitasi)'
                : telemetry.gravityMultiplier >= 1.8
                  ? '(Gravitasi Kuat)'
                  : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">Status Simulasi:</span>
            <span className="font-mono text-white">
              {telemetry.isPlaying ? 'Berjalan' : 'Dijeda'} · {telemetry.timeScale}×
            </span>
          </div>
          {earthBody && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-300">{earthBody.name} (langsung):</span>
              <span className="font-mono text-slate-100">
                {earthBody.distanceAuSim.toFixed(3)} AU_sim ·{' '}
                {earthBody.orbitalVelocityKmS.toFixed(1)} km/s
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleCaptureMissionReading}
            className="mt-1 inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#19386b]"
          >
            <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
            <span>Catat Pengamatan Gravitasi ({stampTime})</span>
          </button>
        </div>
      );
    }

    if (mission.id === 'mission-02') {
      const m = selectedPlanet?.metrics;
      const validPeriod =
        selectedPlanet &&
        selectedPlanet.kind !== 'sun' &&
        m &&
        Number.isFinite(m.orbitalPeriodDays) &&
        telemetry.starCount > 0;

      return (
        <div className="space-y-2 text-[11px]">
          {selectedPlanet && m ? (
            <div className="rounded-lg border border-white/15 bg-[#09152b] p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{selectedPlanet.name}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-200">
                  Skala Simulasi
                </span>
              </div>
              {selectedPlanet.kind === 'sun' ? (
                <p className="mt-1 text-[10.5px] text-slate-300">
                  Matahari dipilih. Ketuk planet yang mengorbit (misal Merkurius, Bumi,
                  atau Jupiter) untuk membandingkan jarak dan lama orbitnya.
                </p>
              ) : (
                <div className="mt-1.5 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                  <div className="rounded bg-white/5 p-1.5">
                    <span className="block text-[9px] text-slate-400">Jarak (Sim)</span>
                    <span className="font-bold text-white">
                      {m.distanceAu.toFixed(2)} AU
                    </span>
                  </div>
                  <div className="rounded bg-white/5 p-1.5">
                    <span className="block text-[9px] text-slate-400">Laju (Sim)</span>
                    <span className="font-bold text-white">
                      {m.orbitalVelocityKmS.toFixed(1)} km/s
                    </span>
                  </div>
                  <div className="rounded bg-white/5 p-1.5">
                    <span className="block text-[9px] text-slate-400">Periode (Sim)</span>
                    <span className="font-bold text-white">
                      {validPeriod
                        ? m.orbitalPeriodDays >= 730
                          ? `${m.orbitalPeriodYears.toFixed(2)} thn`
                          : `${m.orbitalPeriodDays.toFixed(0)} hr`
                        : 'Tidak ada'}
                    </span>
                  </div>
                </div>
              )}
              {!validPeriod && selectedPlanet.kind !== 'sun' && (
                <p className="mt-1 text-[10px] text-slate-300">
                  Periode orbit tertutup tidak tersedia (bintang tidak aktif atau gravitasi
                  nol). Secara umum: orbit yang lebih jauh lebih panjang dan lebih lambat.
                </p>
              )}
            </div>
          ) : (
            <p className="text-[10.5px] text-slate-300">
              Ketuk planet mana saja di Tata Surya 3D (misal Merkurius atau Jupiter) untuk
              melihat jarak, kecepatan, dan lama satu putarannya.
            </p>
          )}

          <div className="flex flex-wrap gap-1.5">
            {canCaptureInspector && selectedPlanet?.kind !== 'sun' && (
              <button
                type="button"
                onClick={handleCaptureMissionReading}
                className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#19386b]"
              >
                <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
                <span>Catat {selectedPlanet?.name}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRealRefTable((v) => !v)}
              className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-white hover:bg-white/20"
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>
                {showRealRefTable ? 'Tutup Data Nyata' : 'Lihat Data Astronomi Nyata'}
              </span>
            </button>
          </div>

          {showRealRefTable && (
            <div className="max-h-40 overflow-y-auto rounded-lg border border-white/15 bg-[#060f20] p-2">
              <p className="mb-1 text-[9.5px] font-bold tracking-wider text-slate-300 uppercase">
                Data Astronomi Nyata (Tanpa Kompresi)
              </p>
              <table className="w-full text-left font-mono text-[10px]">
                <thead>
                  <tr className="border-b border-white/15 text-slate-400">
                    <th className="py-1">Planet</th>
                    <th className="py-1">Jarak AU</th>
                    <th className="py-1">Laju</th>
                    <th className="py-1">Periode</th>
                  </tr>
                </thead>
                <tbody>
                  {REAL_SOLAR_REFERENCE.map((row) => (
                    <tr key={row.id} className="border-b border-white/5 text-slate-200">
                      <td className="py-1 font-sans font-semibold text-white">
                        {row.name}
                      </td>
                      <td className="py-1">{row.realDistanceAu.toFixed(2)}</td>
                      <td className="py-1">{row.realOrbitalSpeedKmS.toFixed(1)} km/s</td>
                      <td className="py-1">{row.realPeriodLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    if (mission.id === 'mission-03') {
      const hasForceDelta = telemetry.actionSummary?.actionLabel === 'Dorongan Δv';
      return (
        <div className="space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-300">Alat Aktif Sekarang:</span>
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-white">
              {translateToolName(telemetry.activeTool)}
            </span>
          </div>
          {selectedPlanet && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-300">Objek Dipilih:</span>
              <span className="font-mono text-white">
                {selectedPlanet.name} ·{' '}
                {selectedPlanet.metrics.orbitalVelocityKmS.toFixed(2)} km/s
              </span>
            </div>
          )}
          {hasForceDelta && telemetry.actionSummary && (
            <div className="rounded-lg border border-white/20 bg-[#09152b] p-2">
              <span className="block text-[9.5px] font-bold tracking-wider text-slate-300 uppercase">
                Hasil Dorongan Δv Terakhir
              </span>
              {telemetry.actionSummary.changes.map((c) => (
                <div
                  key={c.label}
                  className="mt-0.5 flex items-center justify-between font-mono text-[10.5px] text-white"
                >
                  <span>{c.label}</span>
                  <span>
                    {c.before} → {c.after}
                  </span>
                </div>
              ))}
            </div>
          )}
          {(selectedPlanet || hasForceDelta) && (
            <button
              type="button"
              onClick={handleCaptureMissionReading}
              className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#19386b]"
            >
              <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
              <span>Catat Perubahan Kecepatan</span>
            </button>
          )}
        </div>
      );
    }

    if (mission.id === 'mission-04') {
      return (
        <div className="space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-300">Mode Tabrakan:</span>
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-white">
              {telemetry.collisionMode === 'merge' ? 'Gabung (Merge)' : 'Mental (Bounce)'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-300">Status Planet:</span>
            <span className="font-mono text-white">
              Bumi: {earthBody ? `${earthBody.massEarth.toFixed(3)} M⊕` : 'Tidak ada'} ·
              Mars: {marsBody ? 'Terpisah' : 'Menyatu / Hilang'}
            </span>
          </div>
          {telemetry.lastCollisionEnergyJ !== null && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-300">Perkiraan Energi:</span>
              <span className="font-mono text-slate-100">
                {formatSci(telemetry.lastCollisionEnergyJ)} J
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={handleCaptureMissionReading}
              className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#19386b]"
            >
              <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
              <span>Catat Hasil</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-white hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>Reset Tabrakan</span>
            </button>
          </div>

          {confirmResetOpen && (
            <div className="rounded-lg border border-white/25 bg-[#060f20] p-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
                <p className="text-[10.5px] leading-snug text-slate-200">
                  Reset skenario Tabrakan Bumi vs Mars ke posisi sebelum tumbukan?
                </p>
              </div>
              <div className="mt-2 flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="cursor-pointer rounded border border-white/20 px-2.5 py-1 text-[10px] font-semibold text-slate-200 hover:bg-white/10"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmResetOpen(false);
                    onRequestScenarioReset('earth-mars-collision');
                  }}
                  className="cursor-pointer rounded bg-white px-2.5 py-1 text-[10px] font-bold text-[#0f2447] hover:bg-slate-200"
                >
                  Ya, Reset
                </button>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (mission.id === 'mission-05') {
      const host = telemetry.stars[0];
      return (
        <div className="space-y-1.5 text-[11px]">
          {host && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-300">Bintang Induk:</span>
              <span className="font-mono text-white">
                {host.name} · {(host.massEarth / 332946).toFixed(3)} M☉ ·{' '}
                {Math.round(host.surfaceTempC + 273.15)} K
              </span>
            </div>
          )}
          {selectedPlanet ? (
            <div className="rounded-lg border border-white/15 bg-[#09152b] p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{selectedPlanet.name}</span>
                <span className="font-mono text-[10px] text-slate-300">
                  {selectedPlanet.metrics.distanceAu.toFixed(4)} AU
                </span>
              </div>
              {selectedPlanet.kind !== 'sun' && (
                <div className="mt-1 grid grid-cols-2 gap-1 font-mono text-[10px] text-slate-200">
                  <span>
                    Periode:{' '}
                    {Number.isFinite(selectedPlanet.metrics.orbitalPeriodDays)
                      ? `${selectedPlanet.metrics.orbitalPeriodDays.toFixed(2)} hr`
                      : 'N/A'}
                  </span>
                  <span>
                    Perkiraan Suhu:{' '}
                    {Math.round(selectedPlanet.metrics.equilibriumTempC)}°C
                  </span>
                </div>
              )}
              <p className="mt-1 text-[9.5px] text-slate-400">
                Catatan: Suhu adalah perkiraan model sederhana, bukan bukti kelayakan huni.
              </p>
            </div>
          ) : (
            <p className="text-[10.5px] text-slate-300">
              Ketuk bintang TRAPPIST-1 atau salah satu planetnya (b–h) di layar 3D untuk
              melihat data jarak dan perkiraan suhunya.
            </p>
          )}
          {canCaptureInspector && (
            <button
              type="button"
              onClick={handleCaptureMissionReading}
              className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#19386b]"
            >
              <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
              <span>Catat Data {selectedPlanet?.name}</span>
            </button>
          )}
        </div>
      );
    }

    // Misi 06 — Sistem Bintang Ganda (Kepler-16)
    return (
      <div className="space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-300">Jumlah Bintang Terlihat:</span>
          <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-white">
            {telemetry.starCount}{' '}
            {telemetry.starCount === 2 ? '(Pasangan Bintang Ganda)' : 'Bintang'}
          </span>
        </div>
        {telemetry.stars.length > 0 && (
          <div className="space-y-1 rounded-lg border border-white/15 bg-[#09152b] p-2 font-mono text-[10px]">
            {telemetry.stars.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2">
                <span className="font-sans font-bold text-white">{s.name}</span>
                <span className="text-slate-200">
                  {(s.massEarth / 332946).toFixed(3)} M☉ · {s.orbitalVelocityKmS.toFixed(1)}{' '}
                  km/s
                </span>
              </div>
            ))}
          </div>
        )}
        {selectedPlanet && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-300">Objek Dipilih:</span>
            <span className="font-mono text-white">
              {selectedPlanet.name} ·{' '}
              {selectedPlanet.metrics.orbitalVelocityKmS.toFixed(1)} km/s
            </span>
          </div>
        )}
        {canCaptureInspector && (
          <button
            type="button"
            onClick={handleCaptureMissionReading}
            className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#19386b]"
          >
            <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
            <span>Catat Data {selectedPlanet?.name}</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden text-white">
      {/* Konten Langkah yang Bisa Di-scroll secara Bersih */}
      <div
        ref={stepScrollRef}
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-y-contain touch-pan-y p-3.5"
      >
        {/* Judul Langkah */}
        <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2">
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-bold tracking-wider text-slate-300 uppercase">
              Langkah {stepIndex + 1} dari {totalSteps}
            </span>
            <h4 className="font-[var(--font-display)] text-sm font-bold text-white">
              {step.title}
            </h4>
          </div>
          {isStepConfirmed && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded border border-white/25 bg-[#0f2447] px-2 py-0.5 text-[10px] font-bold text-white">
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              <span>Sudah Dicoba</span>
            </span>
          )}
        </div>

        {/* 1. Yang Harus Dilakukan */}
        <div className="rounded-lg border border-white/15 bg-[#0f2447]/65 p-2.5">
          <p className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">
            Yang Harus Dilakukan
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white">{step.whatToDo}</p>
        </div>

        {/* 2. Kontrol Simulator yang Dipakai */}
        <div className="rounded-lg border border-white/15 bg-[#0d1d3a] px-2.5 py-2 text-[11px] text-slate-200">
          <p className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">
            Kontrol yang Dipakai: <span className="text-white">{step.controlName}</span>
          </p>
          <p className="mt-0.5 leading-snug">
            {isMobileUi ? step.controlHintMobile : step.controlHintDesktop}
          </p>
        </div>

        {/* 3. Data Simulator Langsung */}
        <div className="rounded-xl border border-white/20 bg-[#0d1d3a] p-2.5">
          <p className="mb-1.5 font-mono text-[9.5px] font-bold tracking-wider text-slate-300 uppercase">
            Data Simulator Langsung
          </p>
          {renderLiveTelemetryBlock()}
        </div>

        {/* Catatan Pengamatan yang Direkam */}
        {readings.length > 0 && (
          <div className="rounded-lg border border-white/15 bg-[#060f20] p-2">
            <p className="text-[9.5px] font-bold tracking-wider text-slate-300 uppercase">
              Catatan Pengamatan ({readings.length})
            </p>
            <ul className="mt-1 max-h-24 space-y-1 overflow-y-auto">
              {readings.map((r) => (
                <li
                  key={r.id}
                  className="flex items-baseline justify-between gap-2 border-b border-white/5 pb-0.5 text-[10px]"
                >
                  <span className="shrink-0 font-bold text-white">{r.label}</span>
                  <span className="truncate font-mono text-slate-300">{r.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 4. Yang Perlu Diamati, Mengapa Penting & Penjelasan Sederhana */}
        <div className="space-y-1.5 rounded-lg border border-white/15 bg-white/5 p-2.5 text-[11px] leading-relaxed">
          <p className="text-slate-100">
            <strong className="text-white">Yang perlu diamati: </strong>
            {step.whatToObserve}
          </p>
          <p className="text-slate-200">
            <strong className="text-white">Mengapa ini penting: </strong>
            {step.whyItMatters}
          </p>
          <p className="text-slate-300">
            <strong className="text-white">Penjelasan sederhana: </strong>
            {step.conceptExplanation}
          </p>
        </div>
      </div>

      {/* Footer Progresi Langkah Dipaku di Bawah agar Tombol Utama Selalu Terjangkau */}
      <div className="shrink-0 space-y-1.5 border-t border-white/15 bg-[#060f20] px-3.5 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={onPrevStep}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
              stepIndex === 0
                ? 'cursor-not-allowed border-white/10 text-slate-500'
                : 'cursor-pointer border-white/25 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
            <span>Langkah Sebelumnya</span>
          </button>

          {!isStepConfirmed ? (
            <button
              type="button"
              onClick={onConfirmStep}
              className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0f2447] hover:bg-slate-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{step.confirmationLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNextStep}
              className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0f2447] hover:bg-slate-200"
            >
              <span>
                {stepIndex < totalSteps - 1
                  ? 'Langkah Berikutnya'
                  : 'Lihat Kesimpulan'}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[10.5px]">
          <button
            type="button"
            onClick={onRestartMission}
            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-medium text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3 w-3 shrink-0" />
            <span>Ulangi Eksperimen</span>
          </button>

          <button
            type="button"
            onClick={onExitToSandbox}
            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-semibold text-slate-200 hover:bg-white/10 hover:text-white"
          >
            <Compass className="h-3 w-3 shrink-0" />
            <span>Kembali ke Simulasi Bebas</span>
          </button>
        </div>
      </div>
    </div>
  );
}
