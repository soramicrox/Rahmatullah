import {useState} from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  LayoutGrid,
  X,
} from 'lucide-react';
import type {PresetScenarioId} from '../solarPhysics';
import type {MissionDefinition} from './missionsData';
import type {LabRecordedReading, LabSimulatorTelemetry} from './labTelemetry';
import {MissionStepPanel} from './MissionStepPanel';
import {MissionResults} from './MissionResults';

export type MissionPhase = 'steps' | 'results';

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
    : `pointer-events-auto fixed bottom-16 z-[45] w-[372px] max-w-[calc(100vw-24px)] ${
        hasLeftActionPanel ? 'left-[274px]' : 'left-3'
      }`;

  if (minimized) {
    return (
      <aside
        aria-label={`Bilah Ringkas Lab: Misi ${mission.number}`}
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
                MISI {mission.number} ·{' '}
                {phase === 'results'
                  ? 'Kesimpulan'
                  : `Langkah ${stepIndex + 1}/${mission.steps.length}`}
              </span>
              <span className="block truncate text-[11px] font-bold text-white">
                {phase === 'steps' ? activeStep.shortActionHint : mission.title}
              </span>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setMinimized(false)}
              aria-label="Buka panduan misi"
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 text-[10.5px] font-bold text-[#0f2447] hover:bg-slate-200"
            >
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              <span>Buka</span>
            </button>
            <button
              type="button"
              onClick={onExitToSandbox}
              title="Tutup Lab & kembali ke Simulasi Bebas"
              aria-label="Tutup Lab Astronomi"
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
      aria-label={`Misi ${mission.number}: ${mission.title}`}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className={`${containerClass} flex flex-col overflow-hidden rounded-2xl border border-white/25 bg-[#09152b]/96 text-white shadow-2xl ${
        isMobileUi
          ? isMobileLandscape
            ? 'max-h-[calc(100dvh-96px)]'
            : 'max-h-[56dvh]'
          : 'max-h-[calc(100dvh-200px)]'
      }`}
    >
      {/* Header Panel Misi Dipaku di Atas */}
      <div className="shrink-0 flex items-start justify-between gap-2 border-b border-white/15 bg-[#0f2447] px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-white" />
            <span className="font-mono text-[10px] font-bold tracking-wider text-slate-200 uppercase">
              LAB TERPANDU · MISI {mission.number}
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
            title="Pilih Misi Lain"
            aria-label="Buka Katalog Misi"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white hover:text-[#0f2447]"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="Perkecil panel agar simulasi 3D lebih leluasa"
            aria-label="Perkecil panel misi"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 text-[10.5px] font-semibold text-white hover:bg-white hover:text-[#0f2447]"
          >
            <ChevronUp className="h-3.5 w-3.5 shrink-0" />
            <span>Perkecil</span>
          </button>
          <button
            type="button"
            onClick={onExitToSandbox}
            title="Tutup Lab & kembali ke Simulasi Bebas"
            aria-label="Tutup Lab Astronomi"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-white px-2 text-[10.5px] font-bold text-[#0f2447] hover:bg-slate-200"
          >
            <X className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden min-[400px]:inline">Tutup</span>
          </button>
        </div>
      </div>

      {/* Peringatan Bila Skenario Berubah Selama Eksperimen */}
      {presetMismatch && (
        <div className="shrink-0 border-b border-white/15 bg-[#0f2447] px-3.5 py-2 text-[11px]">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-white">Skenario Aktif Berbeda</p>
              <p className="mt-0.5 text-slate-200">
                Misi ini dirancang untuk skenario{' '}
                <strong>{mission.requiredPresetLabel}</strong>.
              </p>
            </div>
          </div>

          {confirmScenarioSwitch ? (
            <div className="mt-2 rounded-lg border border-white/20 bg-[#09152b] p-2">
              <p className="text-[10.5px] text-slate-200">
                Beralih ke <strong>{mission.requiredPresetLabel}</strong> akan mengganti
                kondisi simulasi saat ini. Lanjutkan?
              </p>
              <div className="mt-2 flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmScenarioSwitch(false)}
                  className="cursor-pointer rounded border border-white/20 px-2.5 py-1 text-[10px] font-semibold text-slate-200"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmScenarioSwitch(false);
                    onRequestScenarioLoad(mission.requiredPreset, false);
                  }}
                  className="cursor-pointer rounded bg-white px-2.5 py-1 text-[10px] font-bold text-[#0f2447]"
                >
                  Ganti Skenario
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmScenarioSwitch(true)}
              className="mt-2 inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#0f2447] hover:bg-slate-200"
            >
              Pindah ke Skenario {mission.requiredPresetLabel}
            </button>
          )}
        </div>
      )}

      {/* Langkah Eksperimen atau Hasil Akhir (keduanya punya footer ter-pin) */}
      {phase === 'steps' ? (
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
          onRestartMission={onRestartMission}
          onExitToSandbox={onExitToSandbox}
          onRequestScenarioReset={(presetId) =>
            onRequestScenarioLoad(presetId, true)
          }
        />
      ) : (
        <MissionResults
          mission={mission}
          readings={readings}
          onRestartMission={onRestartMission}
          onBackToCatalog={onOpenCatalog}
          onReturnToSandbox={onExitToSandbox}
        />
      )}
    </aside>
  );
}
