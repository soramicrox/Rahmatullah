import {ArrowRight, CheckCircle2, Clock, Target} from 'lucide-react';
import type {MissionDefinition} from './missionsData';

interface MissionCardProps {
  mission: MissionDefinition;
  currentStepIndex: number;
  isCompleted: boolean;
  isActivePresetMatch: boolean;
  onSelectMission: (mission: MissionDefinition) => void;
}

export function MissionCard({
  mission,
  currentStepIndex,
  isCompleted,
  isActivePresetMatch,
  onSelectMission,
}: MissionCardProps) {
  const hasStarted = currentStepIndex > 0 && !isCompleted;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-[#dfe4ec] bg-white p-4 text-[#0f2447] shadow-sm transition-colors hover:border-[#0f2447]/45">
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-[#e5eaf2] pb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex h-6 items-center rounded bg-[#0f2447] px-2 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
              MISI {mission.number}
            </span>
            {isCompleted && (
              <span className="inline-flex items-center gap-1 rounded border border-[#0f2447]/20 bg-[#eef2f8] px-1.5 py-0.5 text-[10px] font-semibold text-[#0f2447]">
                <CheckCircle2 className="h-3 w-3 text-[#0f2447]" />
                <span>Selesai</span>
              </span>
            )}
            {hasStarted && (
              <span className="inline-flex items-center rounded border border-[#0f2447]/20 bg-[#f4f6fa] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2447]">
                Langkah {currentStepIndex + 1}/{mission.steps.length}
              </span>
            )}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-medium text-[#4b5565]">
            <Clock className="h-3 w-3" />
            <span>{mission.estimatedTime}</span>
          </span>
        </div>

        <h3 className="mt-3 font-[var(--font-display)] text-base font-bold tracking-tight text-[#0f2447]">
          {mission.title}
        </h3>
        <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-[#394d70] uppercase">
          {mission.topic}
        </p>

        <p className="mt-2 text-xs leading-relaxed text-[#1e2430]">
          {mission.shortDescription}
        </p>

        <div className="mt-3 rounded-lg border border-[#e5eaf2] bg-[#f7f9fc] p-2.5">
          <div className="flex items-start gap-1.5">
            <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f2447]" />
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-wider text-[#394d70] uppercase">
                Tujuan Eksperimen
              </p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#1e2430]">
                {mission.whatToInvestigate}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#e5eaf2] pt-3">
        <div className="min-w-0">
          <span className="block text-[9.5px] font-semibold tracking-wider text-[#4b5565] uppercase">
            Skenario
          </span>
          <span className="block truncate text-[11px] font-bold text-[#0f2447]">
            {mission.requiredPresetLabel}
            {isActivePresetMatch ? ' · Aktif' : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectMission(mission)}
          className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0f2447] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#19386b]"
        >
          <span>
            {isCompleted
              ? 'Ulas / Ulangi'
              : hasStarted
                ? 'Lanjutkan'
                : 'Mulai Eksperimen'}
          </span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
