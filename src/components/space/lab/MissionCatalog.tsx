import {useState} from 'react';
import {AlertTriangle, Compass, FlaskConical, Info, X} from 'lucide-react';
import type {PresetScenarioId} from '../solarPhysics';
import {ASTRONOMY_MISSIONS, type MissionDefinition, type MissionId} from './missionsData';
import {MissionCard} from './MissionCard';

interface MissionCatalogProps {
  activePreset: PresetScenarioId;
  progressByMission: Record<
    MissionId,
    {stepIndex: number; completed: boolean}
  >;
  isMobileUi: boolean;
  onStartMissionWithLoad: (mission: MissionDefinition, loadFresh: boolean) => void;
  onCloseLab: () => void;
}

export function MissionCatalog({
  activePreset,
  progressByMission,
  isMobileUi,
  onStartMissionWithLoad,
  onCloseLab,
}: MissionCatalogProps) {
  const [pendingMission, setPendingMission] = useState<MissionDefinition | null>(
    null,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guided Astronomy Lab Mission Catalog"
      className="pointer-events-auto fixed inset-0 z-[80] flex items-start justify-center overflow-x-hidden overflow-y-auto bg-[#040a17]/82 px-3 pt-14 pb-6 sm:items-center sm:px-6 sm:pt-16 sm:pb-8"
    >
      <div className="relative w-full max-w-5xl rounded-2xl border border-[#dfe4ec] bg-[#f7f9fc] text-[#0f2447] shadow-2xl">
        {/* Catalog Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-t-2xl border-b border-[#dfe4ec] bg-[#09152b] px-4 py-4 text-white sm:px-6 sm:py-5">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded border border-white/20 bg-[#0f2447] px-2.5 py-1 font-mono text-[10px] font-bold tracking-widest text-slate-200 uppercase">
              <FlaskConical className="h-3.5 w-3.5 text-white" />
              <span>INTERACTIVE ASTRONOMY LABORATORY</span>
            </div>
            <h2 className="mt-2 font-[var(--font-display)] text-lg font-bold tracking-tight text-white sm:text-2xl">
              GUIDED ASTRONOMY LAB
            </h2>
            <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
              Explore the universe through guided scientific experiments.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCloseLab}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-[#0f2447] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-[#0f2447]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Return to Free Sandbox</span>
            </button>
            <button
              type="button"
              onClick={onCloseLab}
              aria-label="Close Guided Astronomy Lab"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white hover:text-[#0f2447]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scientific Transparency Banner */}
        <div className="flex items-start gap-2.5 border-b border-[#dfe4ec] bg-white px-4 py-2.5 text-[11px] leading-relaxed text-[#394d70] sm:px-6">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0f2447]" />
          <p>
            Missions observe the live N-body simulator directly. Note that outer-planet
            distances and body sizes are scaled for screen visibility; simulated model
            values are distinguished from real astronomical reference data inside each
            experiment. Returning to Free Sandbox preserves your current simulation.
          </p>
        </div>

        {/* Explicit Scenario Switch Confirmation Panel */}
        {pendingMission ? (
          <div className="p-4 sm:p-6">
            <div className="mx-auto max-w-xl rounded-xl border border-[#0f2447]/25 bg-white p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0f2447] text-white">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#394d70] uppercase">
                    Scenario Confirmation · Mission {pendingMission.number}
                  </span>
                  <h3 className="mt-0.5 font-[var(--font-display)] text-base font-bold text-[#0f2447]">
                    {pendingMission.title}
                  </h3>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#1e2430] sm:text-sm">
                This mission uses the{' '}
                <strong className="text-[#0f2447]">
                  {pendingMission.requiredPresetLabel}
                </strong>{' '}
                scenario.
              </p>

              <div className="mt-3 rounded-lg border border-[#dfe4ec] bg-[#f7f9fc] p-3 text-xs leading-relaxed text-[#394d70]">
                Loading a fresh scenario will replace the current simulation state
                (object positions, custom bodies, velocity impulses, and damage).
                {activePreset === pendingMission.requiredPreset
                  ? ' You are already in this scenario preset, so you may load a clean reset or continue with your current simulation state.'
                  : ''}
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPendingMission(null)}
                  className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg border border-[#dfe4ec] bg-white px-4 py-2 text-xs font-semibold text-[#394d70] hover:bg-[#eef2f7]"
                >
                  Cancel
                </button>
                {activePreset === pendingMission.requiredPreset && (
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = pendingMission;
                      setPendingMission(null);
                      onStartMissionWithLoad(chosen, false);
                    }}
                    className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg border border-[#0f2447] bg-white px-4 py-2 text-xs font-bold text-[#0f2447] hover:bg-[#eef2f7]"
                  >
                    Use Current Simulation State
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const chosen = pendingMission;
                    setPendingMission(null);
                    onStartMissionWithLoad(chosen, true);
                  }}
                  className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg bg-[#0f2447] px-4 py-2 text-xs font-bold text-white hover:bg-[#19386b]"
                >
                  Confirm &amp; Load Scenario
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Six Mission Cards Grid */
          <div
            className={`grid gap-3.5 p-4 sm:gap-4 sm:p-6 ${
              isMobileUi ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {ASTRONOMY_MISSIONS.map((mission) => {
              const prog = progressByMission[mission.id];
              return (
                <MissionCard
                  key={mission.id}
                  mission={mission}
                  currentStepIndex={prog?.stepIndex ?? 0}
                  isCompleted={Boolean(prog?.completed)}
                  isActivePresetMatch={activePreset === mission.requiredPreset}
                  onSelectMission={(m) => setPendingMission(m)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
