import {useMemo, useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Lock,
  Play,
  SkipForward,
  Swords,
  X,
} from 'lucide-react';
import {
  TRAIL_MISSIONS,
  getMapById,
  type ExtremeTrailProgress,
  type FactionId,
  type PlayerSlotConfig,
  type TrailMissionDefinition,
} from './isoData';
import {LordPortraitSvg} from './LordPortraitSvg';
import {MapMinimapPreview} from './MapMinimapPreview';

interface ExtremeTrail50ViewProps {
  playerFaction: FactionId;
  progress: ExtremeTrailProgress;
  stepBadge?: string;
  onBack: () => void;
  onExit: () => void;
  onStartMission: (missionId: number) => void;
  onSkipMission: (missionId: number) => void;
  onUiClick: () => void;
}

function buildPreviewSlots(
  mission: TrailMissionDefinition,
  playerFaction: FactionId,
): PlayerSlotConfig[] {
  const slots: PlayerSlotConfig[] = [
    {slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction},
    {slotIndex: 1, enabled: false, isHuman: false, team: 2, lordId: 'the_jackal'},
    {slotIndex: 2, enabled: false, isHuman: false, team: 2, lordId: 'emir_tariq'},
    {slotIndex: 3, enabled: false, isHuman: false, team: 2, lordId: 'lord_vane'},
  ];
  for (const ally of mission.allies ?? []) {
    slots[ally.slotIndex] = {
      slotIndex: ally.slotIndex,
      enabled: true,
      isHuman: false,
      team: 1,
      lordId: ally.lordId,
    };
  }
  for (const en of mission.enemies) {
    slots[en.slotIndex] = {
      slotIndex: en.slotIndex,
      enabled: true,
      isHuman: false,
      team: en.team,
      lordId: en.lordId,
    };
  }
  return slots;
}

/**
 * Scrollable 50-mission winding desert trail map with dotted SVG paths
 * and live tactical minimap / starting gold preview for the selected node.
 */
export function ExtremeTrail50View({
  playerFaction,
  progress,
  stepBadge,
  onBack,
  onExit,
  onStartMission,
  onSkipMission,
  onUiClick,
}: ExtremeTrail50ViewProps) {
  const [selectedId, setSelectedId] = useState<number>(() =>
    Math.min(TRAIL_MISSIONS.length, Math.max(1, progress.unlockedMission)),
  );

  const selectedMission = useMemo(
    () => TRAIL_MISSIONS.find((m) => m.id === selectedId) ?? TRAIL_MISSIONS[0],
    [selectedId],
  );
  const previewSlots = useMemo(
    () => buildPreviewSlots(selectedMission, playerFaction),
    [selectedMission, playerFaction],
  );
  const selectedUnlocked = selectedMission.id <= progress.unlockedMission;
  const selectedCleared = progress.completedMissions.includes(selectedMission.id);
  const selectedMap = getMapById(selectedMission.mapId);

  // Winding node layout along a vertical desert scroll canvas (50 nodes)
  const nodes = useMemo(() => {
    const colW = 360;
    const stepY = 54;
    return TRAIL_MISSIONS.map((m, idx) => {
      const wave = Math.sin(idx * 0.72) * 0.36; // -0.36 .. +0.36
      const x = Math.round(colW * (0.5 + wave));
      const y = 34 + idx * stepY;
      return {mission: m, x, y};
    });
  }, []);

  const svgHeight = 34 + TRAIL_MISSIONS.length * 54 + 28;
  const polylinePath = useMemo(() => {
    if (nodes.length === 0) return '';
    return nodes
      .map((n, i) => `${i === 0 ? 'M' : 'L'} ${n.x} ${n.y}`)
      .join(' ');
  }, [nodes]);

  return (
    <div
      className="fixed inset-0 z-30 flex h-dvh max-h-dvh w-screen max-w-full flex-col gap-1.5 overflow-hidden bg-[#0F1E36]/84 p-1.5 backdrop-blur-[2px] sm:gap-2 sm:p-3"
      style={{
        paddingLeft: 'max(0.45rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.45rem, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(0.35rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* Fixed Header */}
      <div className="sh-stone-bar flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1 sm:rounded-xl sm:px-3.5 sm:py-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onUiClick();
              onBack();
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            {stepBadge && (
              <p className="font-mono text-[8.5px] font-bold uppercase tracking-[0.18em] text-[#F5A623] sm:text-[9px]">
                {stepBadge}
              </p>
            )}
            <h2 className="truncate font-serif text-xs font-extrabold text-[#F5A623] sm:text-base">
              Extreme Trail · {progress.completedMissions.length}/50 Cleared
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded border border-[#F5A623]/45 bg-[#1B150E] px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#FDE68A] sm:text-[10px]">
            Tokens: {progress.skipTokens}
          </span>
          <button
            type="button"
            onClick={() => {
              onUiClick();
              onExit();
            }}
            aria-label="Exit to portfolio"
            className="inline-flex cursor-pointer items-center rounded border border-white/20 p-1 text-[#F7EED4] hover:bg-[#F5A623] hover:text-[#1E160E]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split: Scrollable 50-Node Desert Map (left) + Selected Mission Briefing (right) */}
      <div className="grid min-h-0 flex-1 grid-cols-[1.08fr_0.92fr] gap-1.5 overflow-hidden sm:grid-cols-12 sm:gap-2.5">
        {/* Scrollable Winding Desert Trail */}
        <div className="relative min-h-0 overflow-x-hidden overflow-y-auto rounded-xl border-2 border-[#A8844A] bg-gradient-to-b from-[#DFC18A] via-[#D2AA6E] to-[#B98B52] p-1 shadow-inner sm:col-span-7">
          <div className="relative mx-auto w-full max-w-[360px]" style={{height: svgHeight}}>
            {/* Dotted SVG trail linking nodes 1..50 */}
            <svg
              viewBox={`0 0 360 ${svgHeight}`}
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d={polylinePath}
                fill="none"
                stroke="rgba(60, 38, 18, 0.35)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="6 9"
              />
              {/* Subtle oasis / dune decorations */}
              <circle cx="52" cy="140" r="24" fill="rgba(96,145,72,0.2)" />
              <circle cx="312" cy="390" r="30" fill="rgba(96,145,72,0.18)" />
              <circle cx="64" cy="740" r="28" fill="rgba(110,76,50,0.14)" />
              <circle cx="298" cy="1260" r="34" fill="rgba(47,136,176,0.16)" />
              <circle cx="60" cy="1860" r="26" fill="rgba(110,76,50,0.16)" />
              <circle cx="306" cy="2360" r="30" fill="rgba(245,166,35,0.18)" />
            </svg>

            {nodes.map(({mission, x, y}) => {
              const unlocked = mission.id <= progress.unlockedMission;
              const cleared = progress.completedMissions.includes(mission.id);
              const isSelected = mission.id === selectedMission.id;
              return (
                <button
                  key={mission.id}
                  type="button"
                  onClick={() => {
                    onUiClick();
                    setSelectedId(mission.id);
                  }}
                  style={{left: `${(x / 360) * 100}%`, top: `${y}px`}}
                  className={`absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 font-mono text-[11px] font-black shadow-md transition-transform hover:scale-110 ${
                    isSelected
                      ? 'z-20 scale-110 border-[#FDE047] bg-[#0F1E36] text-[#FDE047] ring-2 ring-[#F5A623]'
                      : cleared
                        ? 'z-10 border-emerald-200 bg-emerald-700 text-white'
                        : unlocked
                          ? 'z-10 border-[#FDE68A] bg-[#523722] text-[#FDE68A]'
                          : 'z-10 border-stone-600/70 bg-stone-800/80 text-stone-400'
                  }`}
                  title={mission.name}
                >
                  {cleared ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-200" />
                  ) : !unlocked ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    mission.id
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Node Tactical Briefing Card */}
        <div className="sh-stone-bar flex min-h-0 flex-col justify-between gap-1.5 overflow-y-auto rounded-xl p-2 sm:col-span-5 sm:gap-2 sm:p-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="rounded bg-[#F5A623] px-1.5 py-0.5 font-mono text-[8.5px] font-black text-[#1A130B]">
                    {selectedMission.matchupLabel}
                  </span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#EEDBB3]">
                    {selectedMap.size}×{selectedMap.size}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-950/60 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#FDE68A]">
                    <Coins className="h-2.5 w-2.5 text-[#F5A623]" />
                    {selectedMission.startingGold}G
                  </span>
                </div>
                <h3 className="mt-1 truncate font-serif text-xs font-extrabold text-[#F9F0D6] sm:text-base">
                  {selectedMission.name}
                </h3>
                <p className="text-[9.5px] leading-snug text-[#D6C3A0] sm:text-[11px]">
                  {selectedMission.subtitle}
                </p>
              </div>
            </div>

            <MapMinimapPreview
              mapId={selectedMission.mapId}
              slots={previewSlots}
              className="sh-lobby-minimap h-[82px] w-full sm:h-[132px]"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {(selectedMission.allies ?? []).map((al) => (
                <div key={`ally-${al.slotIndex}`} className="flex items-center gap-1 rounded border border-emerald-400/50 bg-emerald-950/40 p-0.5 pr-1.5">
                  <LordPortraitSvg lordId={al.lordId} className="h-6 w-6 sm:h-7 sm:w-7" />
                  <span className="font-mono text-[8px] font-bold text-emerald-300">ALLY</span>
                </div>
              ))}
              {selectedMission.enemies.map((en) => (
                <div key={`en-${en.slotIndex}`} className="flex items-center gap-1 rounded border border-rose-400/45 bg-rose-950/35 p-0.5 pr-1.5">
                  <LordPortraitSvg lordId={en.lordId} className="h-6 w-6 sm:h-7 sm:w-7" />
                  <span className="font-mono text-[8px] font-bold text-rose-300">FOE</span>
                </div>
              ))}
            </div>

            <p className="rounded-lg border border-[#C99A4E]/30 bg-black/25 px-2 py-1 text-[9px] leading-relaxed text-[#EEDBB3] sm:text-[10.5px]">
              {selectedMission.rewardTip}
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-1 pt-1">
            <button
              type="button"
              disabled={!selectedUnlocked}
              onClick={() => {
                onUiClick();
                onStartMission(selectedMission.id);
              }}
              className={`inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-black transition-all sm:min-h-[40px] sm:text-sm ${
                selectedUnlocked
                  ? 'bg-[#F5A623] text-[#1A130B] shadow-[0_4px_14px_rgba(245,166,35,0.38)] hover:bg-[#FDE047]'
                  : 'cursor-not-allowed bg-white/10 text-slate-400'
              }`}
            >
              {selectedUnlocked ? (
                <>
                  <Swords className="h-4 w-4" />
                  <span>{selectedCleared ? 'Replay Mission' : `Start Mission ${selectedMission.id}`}</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>Complete Mission {selectedMission.id - 1} First</span>
                </>
              )}
            </button>

            {selectedUnlocked &&
              !selectedCleared &&
              progress.skipTokens > 0 &&
              selectedMission.id < TRAIL_MISSIONS.length && (
                <button
                  type="button"
                  onClick={() => {
                    onUiClick();
                    onSkipMission(selectedMission.id);
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-amber-400/45 bg-amber-950/40 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-900/50"
                >
                  <SkipForward className="h-3 w-3" />
                  <span>Use Skip Token ({progress.skipTokens} left)</span>
                </button>
              )}

            {selectedUnlocked && !selectedCleared && (
              <div className="hidden items-center justify-center gap-1 font-mono text-[9px] text-[#C4B18E] sm:flex">
                <Play className="h-2.5 w-2.5" />
                <span>Progress saves to active Commander Profile</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
