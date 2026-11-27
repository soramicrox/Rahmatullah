import {useLayoutEffect, useRef, useState} from 'react';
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
  isMobileLandscape: boolean;
  onStartMissionWithLoad: (mission: MissionDefinition, loadFresh: boolean) => void;
  onCloseLab: () => void;
}

export function MissionCatalog({
  activePreset,
  progressByMission,
  isMobileUi,
  isMobileLandscape,
  onStartMissionWithLoad,
  onCloseLab,
}: MissionCatalogProps) {
  const [pendingMission, setPendingMission] = useState<MissionDefinition | null>(
    null,
  );
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [pendingMission]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guided Astronomy Lab Mission Catalog"
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed inset-0 z-[95] flex justify-center overflow-hidden bg-[#040a17]/86 ${
        isMobileUi ? 'items-stretch p-0' : 'items-center p-4 md:p-6'
      }`}
    >
      <div
        className={`relative flex w-full flex-col overflow-hidden bg-[#f7f9fc] text-[#0f2447] shadow-2xl ${
          isMobileUi
            ? 'h-[100dvh] max-h-[100dvh] rounded-none border-0'
            : 'max-h-[90dvh] max-w-5xl rounded-2xl border border-[#dfe4ec]'
        }`}
      >
        {/* Pinned Catalog Header (always visible & reachable on mobile portrait/landscape and desktop) */}
        <header
          className={`shrink-0 flex items-center justify-between gap-3 border-b border-[#dfe4ec] bg-[#09152b] text-white ${
            isMobileUi
              ? isMobileLandscape
                ? 'pt-[max(0.55rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-2.5 pl-[max(0.75rem,env(safe-area-inset-left))]'
                : 'pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.875rem,env(safe-area-inset-right))] pb-3 pl-[max(0.875rem,env(safe-area-inset-left))]'
              : 'rounded-t-2xl px-6 py-4'
          }`}
        >
          <div className="min-w-0">
            {(!isMobileUi || !isMobileLandscape) && (
              <div className="mb-1.5 inline-flex items-center gap-1.5 rounded border border-white/20 bg-[#0f2447] px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest text-slate-200 uppercase">
                <FlaskConical className="h-3 w-3 shrink-0 text-white" />
                <span>INTERACTIVE ASTRONOMY LABORATORY</span>
              </div>
            )}
            <h2
              className={`font-[var(--font-display)] font-bold tracking-tight text-white ${
                isMobileUi && isMobileLandscape
                  ? 'text-base leading-tight'
                  : 'text-lg sm:text-2xl'
              }`}
            >
              GUIDED ASTRONOMY LAB
            </h2>
            {(!isMobileUi || !isMobileLandscape) && (
              <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                Explore the universe through guided scientific experiments.
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onCloseLab}
              aria-label="Return to Free Sandbox"
              className="hidden sm:inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/30 bg-[#0f2447] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-[#0f2447]"
            >
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>Return to Free Sandbox</span>
            </button>
            <button
              type="button"
              onClick={onCloseLab}
              aria-label="Tutup Astronomy Lab"
              title="Tutup Astronomy Lab"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#0f2447] transition-colors hover:bg-slate-200"
            >
              <X className="h-4 w-4 shrink-0" />
              <span>Tutup Lab</span>
            </button>
          </div>
        </header>

        {/* Dedicated Vertical Scroll Container (only this element owns vertical scrolling) */}
        <div
          ref={scrollContainerRef}
          className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain touch-pan-y ${
            isMobileUi ? 'pb-[max(1.25rem,env(safe-area-inset-bottom))]' : 'pb-6'
          }`}
        >
          {/* Scientific Transparency Banner */}
          <div
            className={`flex items-start gap-2.5 border-b border-[#dfe4ec] bg-white py-2.5 text-[11px] leading-relaxed text-[#394d70] ${
              isMobileUi
                ? 'pr-[max(0.875rem,env(safe-area-inset-right))] pl-[max(0.875rem,env(safe-area-inset-left))]'
                : 'px-6'
            }`}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0f2447]" />
            <p>
              Missions observe the live N-body simulator directly. Outer-planet
              distances and body sizes are scaled for screen visibility; simulated model
              values are distinguished from real astronomical reference data inside each
              experiment. Closing the Lab returns you directly to your current Free
              Sandbox simulation.
            </p>
          </div>

          <div
            className={
              isMobileUi
                ? 'pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))]'
                : 'px-6'
            }
          >

          {/* Explicit Scenario Switch Confirmation Panel */}
          {pendingMission ? (
            <div className="pt-4 sm:pt-6">
              <div className="mx-auto max-w-xl rounded-xl border border-[#0f2447]/25 bg-white p-4 shadow-sm sm:p-5">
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
            /* Six Mission Cards Grid — always starts at MISSION 01 at scrollTop = 0 */
            <div className="pt-4 sm:pt-5">
              <div
                className={`grid gap-3.5 sm:gap-4 ${
                  isMobileUi
                    ? isMobileLandscape
                      ? 'grid-cols-2'
                      : 'grid-cols-1'
                    : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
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

              {/* Bottom Convenience Exit */}
              <div className="mt-5 flex justify-center border-t border-[#dfe4ec] pt-4">
                <button
                  type="button"
                  onClick={onCloseLab}
                  aria-label="Tutup Astronomy Lab"
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#0f2447]/30 bg-white px-4 py-2 text-xs font-bold text-[#0f2447] hover:bg-[#eef2f7]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Tutup Astronomy Lab &amp; Return to Free Sandbox</span>
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
