import {useState} from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Compass,
  FlaskConical,
  HelpCircle,
  LayoutGrid,
  RotateCcw,
  Target,
  X,
} from 'lucide-react';
import type {PresetScenarioId} from '../solarPhysics';
import type {MissionDefinition} from './missionsData';
import type {LabRecordedReading, LabSimulatorTelemetry} from './labTelemetry';
import {MissionStepPanel} from './MissionStepPanel';
import {MissionResults} from './MissionResults';

export type MissionPhase = 'intro' | 'steps' | 'results';

interface MissionExperienceProps {
  mission: MissionDefinition;
  phase: MissionPhase;
  stepIndex: number;
  confirmedStepIds: string[];
  readings: LabRecordedReading[];
  telemetry: LabSimulatorTelemetry;
  isMobileUi: boolean;
  isMobileLandscape: boolean;
  hasLeftActionPanel: boolean;
  onStartSteps: () => void;
  onRecordReading: (label: string, detail: string) => void;
  onConfirmStep: (stepId: string) => void;
  onChangeStepIndex: (nextIndex: number) => void;
  onShowResults: () => void;
  onRestartMission: () => void;
  onOpenCatalog: () => void;
  onExitToSandbox: () => void;
  onRequestScenarioLoad: (presetId: PresetScenarioId, isReset?: boolean) => void;
}

export function MissionExperience({
  mission,
  phase,
  stepIndex,
  confirmedStepIds,
  readings,
  telemetry,
  isMobileUi,
  isMobileLandscape,
  hasLeftActionPanel,
  onStartSteps,
  onRecordReading,
  onConfirmStep,
  onChangeStepIndex,
  onShowResults,
  onRestartMission,
  onOpenCatalog,
  onExitToSandbox,
  onRequestScenarioLoad,
}: MissionExperienceProps) {
  const [minimized, setMinimized] = useState(false);
  const [confirmScenarioSwitch, setConfirmScenarioSwitch] = useState(false);

  const activeStep =
    mission.steps[Math.max(0, Math.min(mission.steps.length - 1, stepIndex))];
  const isStepConfirmed = confirmedStepIds.includes(activeStep.id);
  const presetMismatch = telemetry.activePreset !== mission.requiredPreset;

  const containerClass = isMobileUi
    ? minimized
      ? 'pointer-events-auto fixed left-2 top-[calc(2.65rem+max(0.5rem,env(safe-area-inset-top)))] z-[45] max-w-[calc(100vw-16px)]'
      : 'pointer-events-auto fixed inset-x-2 top-[calc(2.65rem+max(0.5rem,env(safe-area-inset-top)))] z-[45] mx-auto max-w-md'
    : `pointer-events-auto fixed bottom-16 z-[45] w-[356px] max-w-[calc(100vw-24px)] ${
        hasLeftActionPanel ? 'left-[274px]' : 'left-3'
      }`;

  if (minimized) {
    return (
      <aside
        aria-label={`Guided Lab Compact Bar: Mission ${mission.number}`}
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className={containerClass}
      >
        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/25 bg-[#09152b]/96 px-3 py-2 text-white shadow-xl">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
          >
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-white" />
            <div className="min-w-0">
              <span className="block truncate font-mono text-[10px] font-bold text-slate-300 uppercase">
                MISSION {mission.number} ·{' '}
                {phase === 'intro'
                  ? 'Intro'
                  : phase === 'results'
                    ? 'Summary'
                    : `Step ${stepIndex + 1}/${mission.steps.length}`}
              </span>
              <span className="block truncate text-[11px] font-bold text-white">
                {phase === 'steps' ? activeStep.title : mission.title}
              </span>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setMinimized(false)}
              aria-label="Expand mission guide"
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 text-[10.5px] font-bold text-[#0f2447] hover:bg-slate-200"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Open</span>
            </button>
            <button
              type="button"
              onClick={onExitToSandbox}
              title="Return to Free Sandbox"
              aria-label="Return to Free Sandbox"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white hover:text-[#0f2447]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label={`Mission ${mission.number}: ${mission.title}`}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className={`${containerClass} flex flex-col overflow-hidden rounded-2xl border border-white/25 bg-[#09152b]/96 text-white shadow-2xl ${
        isMobileUi
          ? isMobileLandscape
            ? 'max-h-[calc(100dvh-105px)]'
            : 'max-h-[54dvh]'
          : 'max-h-[calc(100dvh-215px)]'
      }`}
    >
      {/* Header Bar */}
      <div className="shrink-0 flex items-start justify-between gap-2 border-b border-white/15 bg-[#0f2447] px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-white" />
            <span className="font-mono text-[10px] font-bold tracking-wider text-slate-200 uppercase">
              GUIDED LAB · MISSION {mission.number}
            </span>
          </div>
          <h3 className="mt-0.5 truncate font-[var(--font-display)] text-sm font-bold text-white">
            {mission.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onOpenCatalog}
            title="Mission Catalog"
            aria-label="Open Mission Catalog"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white hover:text-[#0f2447]"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="Minimize panel to observe 3D canvas"
            aria-label="Minimize mission panel"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 text-[10.5px] font-semibold text-white hover:bg-white hover:text-[#0f2447]"
          >
            <ChevronUp className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Minimize</span>
          </button>
          <button
            type="button"
            onClick={onExitToSandbox}
            title="Tutup Astronomy Lab & kembali ke Free Sandbox"
            aria-label="Tutup Astronomy Lab"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-white px-2 text-[10.5px] font-bold text-[#0f2447] hover:bg-slate-200"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden min-[380px]:inline">Tutup</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-y-contain touch-pan-y p-3.5">
        {presetMismatch && (
          <div className="rounded-xl border border-white/25 bg-[#0f2447] p-2.5 text-[11px]">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-white">
                  Different Scenario Currently Active
                </p>
                <p className="mt-0.5 text-slate-200">
                  This mission is designed for{' '}
                  <strong>{mission.requiredPresetLabel}</strong>.
                </p>
              </div>
            </div>

            {confirmScenarioSwitch ? (
              <div className="mt-2 rounded-lg border border-white/20 bg-[#09152b] p-2">
                <p className="text-[10.5px] text-slate-200">
                  Loading <strong>{mission.requiredPresetLabel}</strong> will replace the
                  current simulation state. Continue?
                </p>
                <div className="mt-2 flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmScenarioSwitch(false)}
                    className="cursor-pointer rounded border border-white/20 px-2.5 py-1 text-[10px] font-semibold text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmScenarioSwitch(false);
                      onRequestScenarioLoad(mission.requiredPreset, false);
                    }}
                    className="cursor-pointer rounded bg-white px-2.5 py-1 text-[10px] font-bold text-[#0f2447]"
                  >
                    Confirm &amp; Load
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmScenarioSwitch(true)}
                className="mt-2 inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#0f2447] hover:bg-slate-200"
              >
                Switch to {mission.requiredPresetLabel}
              </button>
            )}
          </div>
        )}

        {phase === 'intro' && (
          <div className="space-y-3 text-white">
            <div className="rounded-xl border border-white/15 bg-[#0d1d3a] p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-slate-300 uppercase">
                <HelpCircle className="h-3.5 w-3.5 text-white" />
                <span>Scientific Question</span>
              </div>
              <p className="mt-1 font-[var(--font-display)] text-sm font-bold text-white">
                {mission.scientificQuestion}
              </p>
            </div>

            <div className="rounded-xl border border-white/15 bg-[#0d1d3a] p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-slate-300 uppercase">
                <Target className="h-3.5 w-3.5 text-white" />
                <span>Learning Objective</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {mission.learningObjective}
              </p>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/5 p-3">
              <p className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">
                Hypothesis Prompt
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {mission.hypothesisPrompt}
              </p>
            </div>

            <button
              type="button"
              onClick={onStartSteps}
              className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#0f2447] hover:bg-slate-200"
            >
              Begin Experiment (Step 1 of {mission.steps.length})
            </button>
          </div>
        )}

        {phase === 'steps' && (
          <MissionStepPanel
            mission={mission}
            step={activeStep}
            stepIndex={stepIndex}
            totalSteps={mission.steps.length}
            isStepConfirmed={isStepConfirmed}
            isMobileUi={isMobileUi}
            telemetry={telemetry}
            readings={readings}
            onRecordReading={onRecordReading}
            onConfirmStep={() => onConfirmStep(activeStep.id)}
            onPrevStep={() => onChangeStepIndex(Math.max(0, stepIndex - 1))}
            onNextStep={() => {
              if (stepIndex < mission.steps.length - 1) {
                onChangeStepIndex(stepIndex + 1);
              } else {
                onShowResults();
              }
            }}
            onRequestScenarioReset={(presetId) =>
              onRequestScenarioLoad(presetId, true)
            }
          />
        )}

        {phase === 'results' && (
          <MissionResults
            mission={mission}
            readings={readings}
            onRestartMission={onRestartMission}
            onBackToCatalog={onOpenCatalog}
            onReturnToSandbox={onExitToSandbox}
          />
        )}
      </div>

      {/* Footer Quick Exit / Restart */}
      {phase !== 'results' && (
        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-white/15 bg-[#060f20] px-3.5 py-2">
          <button
            type="button"
            onClick={onRestartMission}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Restart Mission</span>
          </button>

          <button
            type="button"
            onClick={onExitToSandbox}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-md border border-white/20 bg-[#0f2447] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white hover:text-[#0f2447]"
          >
            <Compass className="h-3 w-3" />
            <span>Exit to Sandbox</span>
          </button>
        </div>
      )}
    </aside>
  );
}
