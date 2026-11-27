import {Award, BookOpen, CheckCircle2, Compass, Info, RotateCcw} from 'lucide-react';
import type {MissionDefinition} from './missionsData';
import type {LabRecordedReading} from './labTelemetry';

interface MissionResultsProps {
  mission: MissionDefinition;
  readings: LabRecordedReading[];
  onRestartMission: () => void;
  onBackToCatalog: () => void;
  onReturnToSandbox: () => void;
}

export function MissionResults({
  mission,
  readings,
  onRestartMission,
  onBackToCatalog,
  onReturnToSandbox,
}: MissionResultsProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden text-white">
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-y-contain touch-pan-y p-3.5">
        <div className="rounded-xl border border-white/25 bg-[#0f2447] p-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 shrink-0 text-white" />
            <span className="font-mono text-[10px] font-bold tracking-wider text-slate-200 uppercase">
              MISI {mission.number} SELESAI
            </span>
          </div>
          <h4 className="mt-1 font-[var(--font-display)] text-sm font-bold text-white">
            {mission.title}
          </h4>
          <p className="mt-1.5 text-[11px] font-semibold text-slate-300">
            Kesimpulan Sederhana:
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-white">
            {mission.completionTakeaway}
          </p>
        </div>

        <div className="rounded-xl border border-white/15 bg-[#09152b] p-3">
          <p className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">
            Yang Kamu Selidiki
          </p>
          <p className="mt-1 text-xs font-semibold text-white">
            {mission.whatToInvestigate}
          </p>

          <p className="mt-2.5 text-[10px] font-bold tracking-wider text-slate-300 uppercase">
            Yang Kamu Amati &amp; Pelajari
          </p>
          <ul className="mt-1.5 space-y-1.5">
            {mission.conceptSummary.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-200"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-white/15 bg-[#09152b] p-3">
          <div className="flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-slate-300" />
            <span className="text-[10px] font-bold tracking-wider text-slate-300 uppercase">
              Catatan Pengamatanmu ({readings.length})
            </span>
          </div>
          {readings.length > 0 ? (
            <div className="mt-2 space-y-1.5">
              {readings.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-white/10 bg-[#0f2447]/65 px-2.5 py-1.5 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">{r.label}</span>
                    <span className="font-mono text-[9.5px] text-slate-300">
                      {r.timestampLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10.5px] text-slate-200">
                    {r.detail}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
              Kamu tidak menyimpan angka catatan khusus di sesi ini—tidak masalah jika
              kamu mengamatinya langsung di simulasi 3D.
            </p>
          )}
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-white/15 bg-white/5 p-2.5 text-[10.5px] leading-relaxed text-slate-300">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
          <div>
            <span className="font-bold text-white">Catatan Model Simulasi: </span>
            {mission.scientificCaveat}
          </div>
        </div>
      </div>

      {/* Footer Aksi Dipaku di Bawah */}
      <div className="shrink-0 grid grid-cols-2 gap-1.5 border-t border-white/15 bg-[#060f20] px-3.5 py-2.5">
        <button
          type="button"
          onClick={onRestartMission}
          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/25 bg-[#0f2447] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#183769]"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          <span>Ulangi Eksperimen</span>
        </button>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
        >
          Pilih Misi Lain
        </button>
        <button
          type="button"
          onClick={onReturnToSandbox}
          className="col-span-2 inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#0f2447] hover:bg-slate-200"
        >
          <Compass className="h-3.5 w-3.5 shrink-0" />
          <span>Kembali ke Simulasi Bebas</span>
        </button>
      </div>
    </div>
  );
}
