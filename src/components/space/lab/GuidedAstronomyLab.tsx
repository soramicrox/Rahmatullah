import {useCallback, useState} from 'react';
import type {PresetScenarioId} from '../solarPhysics';
import {
  ASTRONOMY_MISSIONS,
  type MissionDefinition,
  type MissionId,
} from './missionsData';
import type {LabRecordedReading, LabSimulatorTelemetry} from './labTelemetry';
import {MissionCatalog} from './MissionCatalog';
import {MissionExperience, type MissionPhase} from './MissionExperience';

export interface GuidedAstronomyLabProps {
  isCatalogOpen: boolean;
  hasActiveMission: boolean;
  hudVisible: boolean;
  isMobileUi: boolean;
  isMobileLandscape: boolean;
  hasLeftActionPanel: boolean;
  telemetry: LabSimulatorTelemetry | null;
  onOpenCatalog: () => void;
  onCloseCatalogOnly: () => void;
  onStartActiveMission: () => void;
  onExitLab: () => void;
  onLoadScenario: (presetId: PresetScenarioId, isReset?: boolean) => void;
}

interface MissionSessionState {
  phase: MissionPhase;
  stepIndex: number;
  confirmedStepIds: string[];
  readings: LabRecordedReading[];
  completed: boolean;
}

function createInitialMissionMap(): Record<MissionId, MissionSessionState> {
  return {
    'mission-01': {phase: 'steps', stepIndex: 0, confirmedStepIds: [], readings: [], completed: false},
    'mission-02': {phase: 'steps', stepIndex: 0, confirmedStepIds: [], readings: [], completed: false},
    'mission-03': {phase: 'steps', stepIndex: 0, confirmedStepIds: [], readings: [], completed: false},
    'mission-04': {phase: 'steps', stepIndex: 0, confirmedStepIds: [], readings: [], completed: false},
    'mission-05': {phase: 'steps', stepIndex: 0, confirmedStepIds: [], readings: [], completed: false},
    'mission-06': {phase: 'steps', stepIndex: 0, confirmedStepIds: [], readings: [], completed: false},
  };
}

export function GuidedAstronomyLab({
  isCatalogOpen,
  hasActiveMission,
  hudVisible,
  isMobileUi,
  isMobileLandscape,
  hasLeftActionPanel,
  telemetry,
  onOpenCatalog,
  onCloseCatalogOnly,
  onStartActiveMission,
  onExitLab,
  onLoadScenario,
}: GuidedAstronomyLabProps) {
  const [activeMissionId, setActiveMissionId] = useState<MissionId>('mission-01');
  const [sessionByMission, setSessionByMission] = useState<
    Record<MissionId, MissionSessionState>
  >(() => createInitialMissionMap());

  const activeMission =
    ASTRONOMY_MISSIONS.find((m) => m.id === activeMissionId) ?? ASTRONOMY_MISSIONS[0];
  const activeState = sessionByMission[activeMission.id];

  const handleStartMissionWithLoad = useCallback(
    (mission: MissionDefinition, loadFresh: boolean) => {
      if (loadFresh) {
        onLoadScenario(mission.requiredPreset, false);
      }
      setActiveMissionId(mission.id);
      setSessionByMission((prev) => {
        const cur = prev[mission.id];
        if (cur.completed) {
          return {
            ...prev,
            [mission.id]: {
              phase: 'steps',
              stepIndex: 0,
              confirmedStepIds: [],
              readings: [],
              completed: false,
            },
          };
        }
        return prev;
      });
      onCloseCatalogOnly();
      onStartActiveMission();
    },
    [onCloseCatalogOnly, onLoadScenario, onStartActiveMission],
  );

  const handleRecordReading = useCallback(
    (label: string, detail: string) => {
      const years = telemetry?.simYearsDisplay ?? 0;
      const entry: LabRecordedReading = {
        id: `reading-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        detail,
        timestampLabel: `Thn ${years.toFixed(2)}`,
      };
      setSessionByMission((prev) => {
        const cur = prev[activeMission.id];
        return {
          ...prev,
          [activeMission.id]: {
            ...cur,
            readings: [...cur.readings, entry].slice(-12),
          },
        };
      });
    },
    [activeMission.id, telemetry?.simYearsDisplay],
  );

  const handleConfirmStep = useCallback(
    (stepId: string) => {
      setSessionByMission((prev) => {
        const cur = prev[activeMission.id];
        const nextConfirmed = cur.confirmedStepIds.includes(stepId)
          ? cur.confirmedStepIds
          : [...cur.confirmedStepIds, stepId];
        return {
          ...prev,
          [activeMission.id]: {
            ...cur,
            confirmedStepIds: nextConfirmed,
          },
        };
      });
    },
    [activeMission.id],
  );

  const handleRestartMission = useCallback(() => {
    setSessionByMission((prev) => ({
      ...prev,
      [activeMission.id]: {
        phase: 'steps',
        stepIndex: 0,
        confirmedStepIds: [],
        readings: [],
        completed: false,
      },
    }));
  }, [activeMission.id]);

  const progressSummary = ASTRONOMY_MISSIONS.reduce(
    (acc, m) => {
      const st = sessionByMission[m.id];
      acc[m.id] = {stepIndex: st.stepIndex, completed: st.completed};
      return acc;
    },
    {} as Record<MissionId, {stepIndex: number; completed: boolean}>,
  );

  if (!telemetry || (!isCatalogOpen && !hasActiveMission)) {
    return null;
  }

  return (
    <>
      {isCatalogOpen && (
        <MissionCatalog
          activePreset={telemetry.activePreset}
          progressByMission={progressSummary}
          isMobileUi={isMobileUi}
          isMobileLandscape={isMobileLandscape}
          onStartMissionWithLoad={handleStartMissionWithLoad}
          onCloseLab={onExitLab}
        />
      )}

      {!isCatalogOpen && hasActiveMission && hudVisible && (
        <MissionExperience
          mission={activeMission}
          phase={activeState.phase}
          stepIndex={activeState.stepIndex}
          confirmedStepIds={activeState.confirmedStepIds}
          readings={activeState.readings}
          telemetry={telemetry}
          isMobileUi={isMobileUi}
          isMobileLandscape={isMobileLandscape}
          hasLeftActionPanel={hasLeftActionPanel}
          onRecordReading={handleRecordReading}
          onConfirmStep={handleConfirmStep}
          onChangeStepIndex={(nextIndex) =>
            setSessionByMission((prev) => ({
              ...prev,
              [activeMission.id]: {
                ...prev[activeMission.id],
                phase: 'steps',
                stepIndex: nextIndex,
              },
            }))
          }
          onShowResults={() =>
            setSessionByMission((prev) => {
              const cur = prev[activeMission.id];
              const allStepsConfirmed = activeMission.steps.every((s) =>
                cur.confirmedStepIds.includes(s.id),
              );
              return {
                ...prev,
                [activeMission.id]: {
                  ...cur,
                  phase: 'results',
                  completed: allStepsConfirmed,
                },
              };
            })
          }
          onRestartMission={handleRestartMission}
          onOpenCatalog={onOpenCatalog}
          onExitToSandbox={onExitLab}
          onRequestScenarioLoad={onLoadScenario}
        />
      )}
    </>
  );
}
