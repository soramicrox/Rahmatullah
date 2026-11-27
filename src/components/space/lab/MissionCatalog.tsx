import {useLayoutEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  FlaskConical,
  HelpCircle,
  Info,
  Lightbulb,
  Sparkles,
  X,
} from 'lucide-react';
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
  const introScrollRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!pendingMission && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    if (pendingMission && introScrollRef.current) {
      introScrollRef.current.scrollTop = 0;
    }
  }, [pendingMission]);

  const needsScenarioSwitch = Boolean(
    pendingMission && activePreset !== pendingMission.requiredPreset,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Katalog Laboratorium Astronomi Terpandu"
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
        {/* Pinned Catalog Header (selalu terlihat di atas pada mobile & desktop) */}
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
              <div className="mb-1 inline-flex items-center gap-1.5 rounded border border-white/20 bg-[#0f2447] px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest text-slate-200 uppercase">
                <FlaskConical className="h-3 w-3 shrink-0 text-white" />
                <span>LABORATORIUM ASTRONOMI INTERAKTIF</span>
              </div>
            )}
            <h2
              className={`font-[var(--font-display)] font-bold tracking-tight text-white ${
                isMobileUi && isMobileLandscape
                  ? 'text-base leading-tight'
                  : 'text-lg sm:text-2xl'
              }`}
            >
              LABORATORIUM ASTRONOMI TERPANDU
            </h2>
            {(!isMobileUi || !isMobileLandscape) && (
              <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                Jelajahi alam semesta lewat eksperimen ilmiah langkah demi langkah.
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onCloseLab}
              aria-label="Kembali ke Simulasi Bebas"
              className="hidden sm:inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/30 bg-[#0f2447] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-[#0f2447]"
            >
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>Kembali ke Simulasi Bebas</span>
            </button>
            <button
              type="button"
              onClick={onCloseLab}
              aria-label="Tutup Laboratorium Astronomi"
              title="Tutup Lab"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#0f2447] transition-colors hover:bg-slate-200"
            >
              <X className="h-4 w-4 shrink-0" />
              <span>Tutup Lab</span>
            </button>
          </div>
        </header>

        {/* Kontainer Scroll Vertikal Tunggal untuk Daftar Misi (selalu mulai di scrollTop = 0 pada MISI 01) */}
        <div
          ref={scrollContainerRef}
          className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain touch-pan-y ${
            isMobileUi ? 'pb-[max(1.25rem,env(safe-area-inset-bottom))]' : 'pb-6'
          }`}
        >
          {/* Penjelasan Skala Ilmiah */}
          <div
            className={`flex items-start gap-2.5 border-b border-[#dfe4ec] bg-white py-2.5 text-[11px] leading-relaxed text-[#394d70] ${
              isMobileUi
                ? 'pr-[max(0.875rem,env(safe-area-inset-right))] pl-[max(0.875rem,env(safe-area-inset-left))]'
                : 'px-6'
            }`}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0f2447]" />
            <p>
              Setiap misi mengamati simulator N-body secara langsung. Jarak planet luar dan
              ukuran objek dipadatkan agar nyaman dilihat di layar; nilai simulasi dibedakan
              dari data astronomi nyata di dalam panduan. Menutup Lab akan mengembalikan Anda
              ke simulasi bebas tanpa menghapus eksperimen yang sedang berjalan.
            </p>
          </div>

          {/* Grid 6 Kartu Misi */}
          <div
            className={`pt-4 sm:pt-5 ${
              isMobileUi
                ? 'pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))]'
                : 'px-6'
            }`}
          >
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

            {/* Tombol Keluar Tambahan di Bawah Daftar */}
            <div className="mt-5 flex justify-center border-t border-[#dfe4ec] pt-4">
              <button
                type="button"
                onClick={onCloseLab}
                aria-label="Kembali ke Simulasi Bebas"
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#0f2447]/30 bg-white px-4 py-2 text-xs font-bold text-[#0f2447] hover:bg-[#eef2f7]"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Tutup Lab &amp; Kembali ke Simulasi Bebas</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Pengantar & Konfirmasi Misi Ringkas (Header + Scroll Tengah + Footer Selalu Terlihat) */}
      {pendingMission && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pengantar Misi ${pendingMission.number}: ${pendingMission.title}`}
          className="pointer-events-auto fixed inset-0 z-[100] flex items-end justify-center bg-[#040a17]/75 p-2 sm:items-center sm:p-4"
        >
          <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#dfe4ec] bg-white text-[#0f2447] shadow-2xl">
            {/* Header Ringkas */}
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-[#dfe4ec] bg-[#09152b] px-4 py-3 text-white">
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-bold tracking-wider text-slate-300 uppercase">
                  MISI {pendingMission.number} · {pendingMission.estimatedTime}
                </span>
                <h3 className="truncate font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
                  {pendingMission.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingMission(null)}
                aria-label="Batal dan kembali ke katalog"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white hover:text-[#0f2447]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Konten Pengantar (Scrollable bila layar sangat pendek, misal landscape HP) */}
            <div
              ref={introScrollRef}
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-y-contain touch-pan-y px-4 py-3 text-xs"
            >
              <div className="rounded-xl border border-[#dfe4ec] bg-[#f7f9fc] p-2.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#394d70] uppercase">
                  <HelpCircle className="h-3.5 w-3.5 text-[#0f2447]" />
                  <span>Yang Akan Diselidiki</span>
                </p>
                <p className="mt-1 font-semibold leading-snug text-[#0f2447]">
                  {pendingMission.whatToInvestigate}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[#dfe4ec] bg-white p-2.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#394d70] uppercase">
                    <Sparkles className="h-3.5 w-3.5 text-[#0f2447]" />
                    <span>Mengapa Menarik</span>
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#1e2430]">
                    {pendingMission.whyInteresting}
                  </p>
                </div>
                <div className="rounded-xl border border-[#dfe4ec] bg-white p-2.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#394d70] uppercase">
                    <Lightbulb className="h-3.5 w-3.5 text-[#0f2447]" />
                    <span>Yang Akan Ditemukan</span>
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#1e2430]">
                    {pendingMission.whatToDiscover}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#dfe4ec] bg-[#eef2f7] p-2.5 text-[11.5px] leading-relaxed text-[#1e2430]">
                <strong className="text-[#0f2447]">Konsep Singkat: </strong>
                {pendingMission.scientificConcept}
              </div>

              {/* Konfirmasi Pergantian Skenario HANYA jika skenario berbeda */}
              {needsScenarioSwitch ? (
                <div className="flex items-start gap-2 rounded-xl border border-[#0f2447]/30 bg-[#0f2447]/5 p-2.5 text-[11.5px] leading-relaxed text-[#0f2447]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#0f2447]" />
                  <p>
                    Untuk menjalankan eksperimen ini, simulasi akan beralih ke skenario{' '}
                    <strong>{pendingMission.requiredPresetLabel}</strong>. Kondisi simulasi
                    saat ini dapat digantikan.
                  </p>
                </div>
              ) : (
                <p className="text-[11px] font-medium text-[#394d70]">
                  Skenario <strong>{pendingMission.requiredPresetLabel}</strong> sudah aktif —
                  eksperimen dapat langsung dimulai tanpa mengganti simulasi Anda.
                </p>
              )}
            </div>

            {/* Footer Aksi Dipaku di Bawah agar Selalu Terlihat di Mobile & Desktop */}
            <div className="shrink-0 flex items-center justify-end gap-2 border-t border-[#dfe4ec] bg-[#f7f9fc] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setPendingMission(null)}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-lg border border-[#cfd8e6] bg-white px-4 py-2 text-xs font-semibold text-[#394d70] hover:bg-[#eef2f7]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = pendingMission;
                  const shouldSwitch = activePreset !== chosen.requiredPreset;
                  setPendingMission(null);
                  onStartMissionWithLoad(chosen, shouldSwitch);
                }}
                className="inline-flex min-h-[42px] flex-1 sm:flex-none cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0f2447] px-4 py-2 text-xs font-bold text-white hover:bg-[#19386b]"
              >
                <span>
                  {needsScenarioSwitch ? 'Ganti Skenario & Mulai' : 'Mulai Eksperimen'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
