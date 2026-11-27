import {useState} from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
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
  onRequestScenarioReset,
}: MissionStepPanelProps) {
  const [showRealRefTable, setShowRealRefTable] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const stampTime = `Yr ${telemetry.simYearsDisplay.toFixed(2)}`;

  const earthBody =
    telemetry.planets.find((p) => p.id === 'earth') ?? telemetry.planets[0];
  const marsBody = telemetry.planets.find((p) => p.id === 'mars');
  const selectedPlanet = telemetry.inspectorData;

  const canCaptureInspector = Boolean(
    selectedPlanet &&
      selectedPlanet.kind !== 'rocket' &&
      selectedPlanet.kind !== 'blackhole',
  );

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
          ? `${target.name}: v = ${target.speed.toFixed(2)} km/s · r = ${target.dist.toFixed(3)} AU (sim)`
          : `Gravity ${telemetry.gravityMultiplier.toFixed(2)}× G · ${telemetry.isPlaying ? 'Playing' : 'Paused'}`,
      );
      return;
    }

    if (mission.id === 'mission-02' && selectedPlanet) {
      const m = selectedPlanet.metrics;
      const hasPeriod =
        selectedPlanet.kind !== 'sun' && Number.isFinite(m.orbitalPeriodDays);
      const periodText = hasPeriod
        ? m.orbitalPeriodDays >= 730
          ? `${m.orbitalPeriodYears.toFixed(2)} yr (sim)`
          : `${m.orbitalPeriodDays.toFixed(1)} d (sim)`
        : 'Central star / unbound';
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
            .join(' · ') || 'Impulse applied';
        onRecordReading(
          `Δv on ${selectedPlanet?.name ?? 'Object'}`,
          deltaText,
        );
      } else if (selectedPlanet) {
        onRecordReading(
          `${selectedPlanet.name} (${telemetry.activeTool})`,
          `v = ${selectedPlanet.metrics.orbitalVelocityKmS.toFixed(2)} km/s · r = ${selectedPlanet.metrics.distanceAu.toFixed(3)} AU_sim`,
        );
      }
      return;
    }

    if (mission.id === 'mission-04') {
      const energyStr =
        telemetry.lastCollisionEnergyJ !== null
          ? `E_est ≈ ${formatSci(telemetry.lastCollisionEnergyJ)} J`
          : 'No impact launched yet';
      onRecordReading(
        `Mode: ${telemetry.collisionMode === 'merge' ? 'Merge' : 'Bounce'}`,
        `Earth: ${earthBody ? `${earthBody.massEarth.toFixed(2)} M⊕ (${Math.round(earthBody.surfaceTempC)}°C)` : 'N/A'} · Mars: ${marsBody ? 'Present' : 'Merged/Gone'} · ${energyStr}`,
      );
      return;
    }

    if (mission.id === 'mission-05' && selectedPlanet) {
      const m = selectedPlanet.metrics;
      const periodText =
        selectedPlanet.kind !== 'sun' && Number.isFinite(m.orbitalPeriodDays)
          ? `${m.orbitalPeriodDays.toFixed(2)} d`
          : 'Host star';
      onRecordReading(
        selectedPlanet.name,
        `r = ${m.distanceAu.toFixed(4)} AU · T = ${periodText} · T_eq = ${Math.round(m.equilibriumTempC)}°C (model)`,
      );
      return;
    }

    if (mission.id === 'mission-06' && selectedPlanet) {
      const m = selectedPlanet.metrics;
      onRecordReading(
        selectedPlanet.name,
        selectedPlanet.kind === 'sun'
          ? `Star mass: ${(selectedPlanet.massEarth / 332946).toFixed(3)} M☉ · v = ${m.orbitalVelocityKmS.toFixed(2)} km/s`
          : `r = ${m.distanceAu.toFixed(3)} AU_sim · v = ${m.orbitalVelocityKmS.toFixed(2)} km/s`,
      );
    }
  };

  const renderLiveTelemetryBlock = () => {
    if (mission.id === 'mission-01') {
      return (
        <div className="space-y-1.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">Gravity Setting:</span>
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-white">
              {telemetry.gravityMultiplier.toFixed(2)}× G{' '}
              {telemetry.gravityMultiplier === 0
                ? '(Zero Gravity)'
                : telemetry.gravityMultiplier >= 1.8
                  ? '(High Gravity)'
                  : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">Simulation State:</span>
            <span className="font-mono text-white">
              {telemetry.isPlaying ? 'Playing' : 'Paused'} · {telemetry.timeScale}×
            </span>
          </div>
          {earthBody && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-300">{earthBody.name} (live):</span>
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
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>Record Current Gravity Reading ({stampTime})</span>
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
                  Simulated Model (Compressed)
                </span>
              </div>
              {selectedPlanet.kind === 'sun' ? (
                <p className="mt-1 text-[10.5px] text-slate-300">
                  Central star selected. Click an orbiting planet (e.g., Mercury, Earth,
                  or Jupiter) to compare Kepler orbital distance and period.
                </p>
              ) : (
                <div className="mt-1.5 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                  <div className="rounded bg-white/5 p-1.5">
                    <span className="block text-[9px] text-slate-400">Dist (Sim)</span>
                    <span className="font-bold text-white">
                      {m.distanceAu.toFixed(2)} AU
                    </span>
                  </div>
                  <div className="rounded bg-white/5 p-1.5">
                    <span className="block text-[9px] text-slate-400">Speed (Sim)</span>
                    <span className="font-bold text-white">
                      {m.orbitalVelocityKmS.toFixed(1)} km/s
                    </span>
                  </div>
                  <div className="rounded bg-white/5 p-1.5">
                    <span className="block text-[9px] text-slate-400">Period (Sim)</span>
                    <span className="font-bold text-white">
                      {validPeriod
                        ? m.orbitalPeriodDays >= 730
                          ? `${m.orbitalPeriodYears.toFixed(2)} yr`
                          : `${m.orbitalPeriodDays.toFixed(0)} d`
                        : 'N/A'}
                    </span>
                  </div>
                </div>
              )}
              {!validPeriod && selectedPlanet.kind !== 'sun' && (
                <p className="mt-1 text-[10px] text-slate-300">
                  Closed orbital period is unavailable (no bound host star or gravity is
                  disabled). Qualitatively: farther orbits require larger circumferences
                  and move more slowly.
                </p>
              )}
            </div>
          ) : (
            <p className="text-[10.5px] text-slate-300">
              Click any planet in the 3D Solar System to view its live simulated distance
              and Kepler period.
            </p>
          )}

          <div className="flex flex-wrap gap-1.5">
            {canCaptureInspector && selectedPlanet?.kind !== 'sun' && (
              <button
                type="button"
                onClick={handleCaptureMissionReading}
                className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#19386b]"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Capture {selectedPlanet?.name}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRealRefTable((v) => !v)}
              className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-white hover:bg-white/20"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{showRealRefTable ? 'Hide Real Ref' : 'Real Astronomy Ref'}</span>
            </button>
          </div>

          {showRealRefTable && (
            <div className="max-h-40 overflow-y-auto rounded-lg border border-white/15 bg-[#060f20] p-2">
              <p className="mb-1 text-[9.5px] font-bold tracking-wider text-slate-300 uppercase">
                Real Astronomical Reference (Uncompressed)
              </p>
              <table className="w-full text-left font-mono text-[10px]">
                <thead>
                  <tr className="border-b border-white/15 text-slate-400">
                    <th className="py-1">Planet</th>
                    <th className="py-1">Real AU</th>
                    <th className="py-1">Real Speed</th>
                    <th className="py-1">Real Period</th>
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
            <span className="text-slate-300">Active Sandbox Tool:</span>
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-white">
              {telemetry.activeTool === 'force'
                ? 'Force / Dorong (Δv)'
                : telemetry.activeTool}
            </span>
          </div>
          {selectedPlanet && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-300">Selected Body:</span>
              <span className="font-mono text-white">
                {selectedPlanet.name} ·{' '}
                {selectedPlanet.metrics.orbitalVelocityKmS.toFixed(2)} km/s
              </span>
            </div>
          )}
          {hasForceDelta && telemetry.actionSummary && (
            <div className="rounded-lg border border-white/20 bg-[#09152b] p-2">
              <span className="block text-[9.5px] font-bold tracking-wider text-slate-300 uppercase">
                Latest Measured Δv Result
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
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>Record Trajectory Snapshot</span>
            </button>
          )}
        </div>
      );
    }

    if (mission.id === 'mission-04') {
      return (
        <div className="space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-300">Collision Mode:</span>
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-white">
              {telemetry.collisionMode === 'merge' ? 'Merge (Gabung)' : 'Bounce (Mental)'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-300">Bodies Status:</span>
            <span className="font-mono text-white">
              Earth: {earthBody ? `${earthBody.massEarth.toFixed(3)} M⊕` : 'N/A'} · Mars:{' '}
              {marsBody ? 'Separate' : 'Merged / Absent'}
            </span>
          </div>
          {telemetry.lastCollisionEnergyJ !== null && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-300">Energy (Sim Estimate):</span>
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
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>Record Outcome</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-white hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Collision</span>
            </button>
          </div>

          {confirmResetOpen && (
            <div className="rounded-lg border border-white/25 bg-[#060f20] p-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
                <p className="text-[10.5px] leading-snug text-slate-200">
                  Resetting the Earth–Mars Collision preset will replace the current
                  simulation state. Proceed?
                </p>
              </div>
              <div className="mt-2 flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="cursor-pointer rounded border border-white/20 px-2.5 py-1 text-[10px] font-semibold text-slate-200 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmResetOpen(false);
                    onRequestScenarioReset('earth-mars-collision');
                  }}
                  className="cursor-pointer rounded bg-white px-2.5 py-1 text-[10px] font-bold text-[#0f2447] hover:bg-slate-200"
                >
                  Confirm Reset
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
              <span className="text-slate-300">Host Star:</span>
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
                    Period:{' '}
                    {Number.isFinite(selectedPlanet.metrics.orbitalPeriodDays)
                      ? `${selectedPlanet.metrics.orbitalPeriodDays.toFixed(2)} d`
                      : 'N/A'}
                  </span>
                  <span>
                    T_eq (est): {Math.round(selectedPlanet.metrics.equilibriumTempC)}°C
                  </span>
                </div>
              )}
              <p className="mt-1 text-[9.5px] text-slate-400">
                Note: Temperature readouts are simplified radiative model estimates, not
                definitive proof of habitability.
              </p>
            </div>
          ) : (
            <p className="text-[10.5px] text-slate-300">
              Click any TRAPPIST-1 planet (b–h) or the star to inspect its simulated
              properties.
            </p>
          )}
          {canCaptureInspector && (
            <button
              type="button"
              onClick={handleCaptureMissionReading}
              className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#19386b]"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>Log {selectedPlanet?.name} Reading</span>
            </button>
          )}
        </div>
      );
    }

    // Mission 06 — Binary Star System (Kepler-16)
    return (
      <div className="space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-300">Active Stars Detected:</span>
          <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-white">
            {telemetry.starCount} {telemetry.starCount === 2 ? '(Binary Pair)' : 'Star(s)'}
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
            <span className="text-slate-300">Selected:</span>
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
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>Capture {selectedPlanet?.name} Reading</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2.5 text-white">
      {/* Step Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2">
        <div>
          <span className="font-mono text-[10px] font-bold tracking-wider text-slate-300 uppercase">
            Step {stepIndex + 1} of {totalSteps}
          </span>
          <h4 className="font-[var(--font-display)] text-sm font-bold text-white">
            {step.title}
          </h4>
        </div>
        {isStepConfirmed && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded border border-white/25 bg-[#0f2447] px-2 py-0.5 text-[10px] font-bold text-white">
            <CheckCircle2 className="h-3 w-3" />
            <span>Observed</span>
          </span>
        )}
      </div>

      {/* Instruction */}
      <p className="text-xs leading-relaxed text-slate-100">{step.instruction}</p>

      {/* Where to find the existing control */}
      <div className="rounded-lg border border-white/15 bg-[#0f2447]/65 px-2.5 py-1.5 text-[10.5px] text-slate-200">
        <span className="font-bold text-white">Simulator Control: </span>
        {isMobileUi ? step.controlHintMobile : step.controlHintDesktop}
      </div>

      {/* Live Simulator State Telemetry */}
      <div className="rounded-xl border border-white/20 bg-[#0d1d3a] p-2.5">
        <p className="mb-1.5 font-mono text-[9.5px] font-bold tracking-wider text-slate-300 uppercase">
          Live Simulator Observation
        </p>
        {renderLiveTelemetryBlock()}
      </div>

      {/* Recorded Readings Log */}
      {readings.length > 0 && (
        <div className="rounded-lg border border-white/15 bg-[#060f20] p-2">
          <p className="text-[9.5px] font-bold tracking-wider text-slate-300 uppercase">
            Recorded Lab Log ({readings.length})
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

      {/* What to look for & Concept */}
      <div className="space-y-1.5 rounded-lg border border-white/15 bg-white/5 p-2.5 text-[11px] leading-relaxed">
        <p className="text-slate-200">
          <strong className="text-white">What to observe: </strong>
          {step.whatToObserve}
        </p>
        <p className="text-slate-300">
          <strong className="text-white">Scientific concept: </strong>
          {step.conceptNote}
        </p>
      </div>

      {/* Explicit Manual Confirmation & Step Navigation */}
      <div className="space-y-1.5 pt-0.5">
        {!isStepConfirmed ? (
          <button
            type="button"
            onClick={onConfirmStep}
            className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#0f2447] hover:bg-slate-200"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{step.confirmationLabel}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#0f2447] hover:bg-slate-200"
          >
            <span>
              {stepIndex < totalSteps - 1
                ? 'Continue to Next Step'
                : 'View Mission Summary'}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={onPrevStep}
            className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
              stepIndex === 0
                ? 'cursor-not-allowed border-white/10 text-slate-500'
                : 'cursor-pointer border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>

          {isStepConfirmed && stepIndex < totalSteps - 1 && (
            <span className="font-mono text-[10px] text-slate-300">
              Step confirmed · ready to continue
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
