import {
  BrickWall,
  Castle,
  Coins,
  Crosshair,
  Hammer,
  Mountain,
  RotateCw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trees,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  BUILDINGS,
  UNITS,
  canAfford,
  formatCost,
  formatDuration,
  getBuildingById,
  getFactionById,
  type BuildingType,
  type CommandStance,
  type GameHudSnapshot,
  type SkirmishConfig,
  type UnitType,
} from './gameData';

interface GameHUDProps {
  snapshot: GameHudSnapshot;
  config: SkirmishConfig;
  onSelectBuild: (type: BuildingType | null) => void;
  onRecruitUnit: (type: UnitType) => void;
  onSetStance: (stance: CommandStance) => void;
  onRotateCamera: () => void;
  onToggleMute: () => void;
  onToggleQuality: () => void;
  onRequestExit: () => void;
}

const BUILDING_ICONS: Record<BuildingType, LucideIcon> = {
  woodcutter: Trees,
  quarry: Mountain,
  farm: Wheat,
  wall: BrickWall,
  tower: Crosshair,
  barracks: Hammer,
};

const UNIT_ICONS: Record<UnitType, LucideIcon> = {
  swordsman: Swords,
  archer: Crosshair,
};

export function GameHUD({
  snapshot,
  config,
  onSelectBuild,
  onRecruitUnit,
  onSetStance,
  onRotateCamera,
  onToggleMute,
  onToggleQuality,
  onRequestExit,
}: GameHUDProps) {
  const playerFaction = getFactionById(config.playerFaction);
  const enemyFaction = getFactionById(config.enemyFaction);

  const playerKeepPct = Math.max(
    0,
    Math.min(100, (snapshot.playerKeepHp / snapshot.playerKeepMaxHp) * 100),
  );
  const enemyKeepPct = Math.max(
    0,
    Math.min(100, (snapshot.enemyKeepHp / snapshot.enemyKeepMaxHp) * 100),
  );

  const activeBuildDef = snapshot.selectedBuild
    ? getBuildingById(snapshot.selectedBuild)
    : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* TOP BAR: Resources, Keep HP Bars, Controls */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {/* Resource Counters */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-[#FAF8F3]/15 bg-[#0F1E36]/88 px-2.5 py-1.5 text-[#FAF8F3] shadow-[0_6px_24px_rgba(4,10,22,0.35)] backdrop-blur-md sm:gap-3 sm:px-3.5 sm:py-2">
            <ResourceChip
              icon={Trees}
              iconColor="text-emerald-400"
              value={snapshot.resources.wood}
              rate={snapshot.incomePerSec.wood}
              label="Wood"
            />
            <ResourceChip
              icon={Mountain}
              iconColor="text-slate-300"
              value={snapshot.resources.stone}
              rate={snapshot.incomePerSec.stone}
              label="Stone"
            />
            <ResourceChip
              icon={Wheat}
              iconColor="text-amber-300"
              value={snapshot.resources.food}
              rate={snapshot.incomePerSec.food}
              label="Food"
            />
            <ResourceChip
              icon={Coins}
              iconColor="text-[#F5A623]"
              value={snapshot.resources.gold}
              rate={snapshot.incomePerSec.gold}
              label="Gold"
            />
            <div className="flex items-center gap-1 border-l border-white/15 pl-2 text-xs font-semibold tabular-nums sm:pl-3">
              <Users className="h-3.5 w-3.5 text-sky-300" strokeWidth={2} />
              <span>
                {snapshot.populationUsed}/{snapshot.populationCap}
              </span>
            </div>
          </div>

          {/* Right Utilities */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRotateCamera}
              title="Rotate Camera 90° (Q/E)"
              aria-label="Rotate camera 90 degrees"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/15 bg-[#0F1E36]/88 px-2.5 text-xs font-semibold text-[#FAF8F3] shadow-md backdrop-blur-md transition-colors hover:border-[#F5A623]/60 hover:bg-[#172C4F]"
            >
              <RotateCw className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
              <span className="hidden sm:inline">90°</span>
            </button>
            <button
              type="button"
              onClick={onToggleQuality}
              title={`Graphics Quality: ${snapshot.quality}`}
              aria-label="Toggle graphics quality"
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-[10px] border border-white/15 bg-[#0F1E36]/88 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-[#FAF8F3] shadow-md backdrop-blur-md transition-colors hover:border-[#F5A623]/60 hover:bg-[#172C4F]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
              <span>{snapshot.quality === 'high' ? 'HQ' : 'LQ'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={snapshot.muted ? 'Unmute Audio' : 'Mute Audio'}
              aria-label={snapshot.muted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-white/15 bg-[#0F1E36]/88 text-[#FAF8F3] shadow-md backdrop-blur-md transition-colors hover:border-[#F5A623]/60 hover:bg-[#172C4F]"
            >
              {snapshot.muted ? (
                <VolumeX className="h-4 w-4 text-slate-400" strokeWidth={2} />
              ) : (
                <Volume2 className="h-4 w-4 text-[#F5A623]" strokeWidth={2} />
              )}
            </button>
            <button
              type="button"
              onClick={onRequestExit}
              aria-label="Exit battle"
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-[10px] border border-white/20 bg-[#FAF8F3] px-2.5 text-xs font-bold text-[#0F1E36] shadow-md transition-colors hover:bg-[#F5A623]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.25} />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>

        {/* Keep HP Strip + Match Timer / Next Wave */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-white/12 bg-[#0F1E36]/80 px-2.5 py-1 text-[11px] text-[#FAF8F3] backdrop-blur-md sm:gap-3">
            <div className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{backgroundColor: playerFaction.bannerHex}}
              />
              <span className="hidden font-semibold sm:inline">{playerFaction.shortName}</span>
              <div className="h-2 w-16 overflow-hidden rounded-full bg-white/15 sm:w-24">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-150"
                  style={{width: `${playerKeepPct}%`}}
                />
              </div>
              <span className="font-mono text-[10px] tabular-nums text-slate-200">
                {snapshot.playerKeepHp}
              </span>
            </div>

            <span className="text-white/30">vs</span>

            <div className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{backgroundColor: enemyFaction.bannerHex}}
              />
              <span className="hidden font-semibold sm:inline">{enemyFaction.shortName}</span>
              <div className="h-2 w-16 overflow-hidden rounded-full bg-white/15 sm:w-24">
                <div
                  className="h-full rounded-full bg-rose-400 transition-all duration-150"
                  style={{width: `${enemyKeepPct}%`}}
                />
              </div>
              <span className="font-mono text-[10px] tabular-nums text-slate-200">
                {snapshot.enemyKeepHp}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#0F1E36]/80 px-2.5 py-1 font-mono text-[11px] text-[#FAF8F3] tabular-nums backdrop-blur-md">
            <Castle className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={1.85} />
            <span>{formatDuration(snapshot.elapsedSeconds)}</span>
            <span className="text-white/25">|</span>
            <span className="text-amber-300">
              Wave {snapshot.waveNumber + 1}: {snapshot.nextWaveIn}s
            </span>
          </div>
        </div>

        {/* Transient Build Notice or Selected Building Hint */}
        <div className="flex flex-col items-center gap-1.5">
          {activeBuildDef && (
            <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-xl border border-[#F5A623]/55 bg-[#0F1E36]/92 px-3.5 py-1.5 text-xs text-[#FAF8F3] shadow-lg backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F5A623]" strokeWidth={2} />
              <span>
                <strong className="text-[#F5A623]">Tap a valid tile</strong> to place{' '}
                {activeBuildDef.name} ({activeBuildDef.bonusHint})
              </span>
              <button
                type="button"
                onClick={() => onSelectBuild(null)}
                className="cursor-pointer rounded-md bg-white/12 px-2 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/25"
              >
                Cancel
              </button>
            </div>
          )}

          {snapshot.placementNotice && (
            <div className="rounded-lg border border-white/15 bg-[#0F1E36]/90 px-3 py-1 text-xs font-medium text-[#FAF8F3] shadow-md backdrop-blur-sm">
              {snapshot.placementNotice}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM DOCK: Buildings, Recruit, & Unit Commands */}
      <div
        className="flex flex-col gap-2"
        style={{paddingBottom: 'env(safe-area-inset-bottom, 0px)'}}
      >
        {/* Training Progress Indicator */}
        {snapshot.trainingQueue.length > 0 && (
          <div className="flex justify-center">
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#0F1E36]/88 px-3 py-1 text-[11px] text-[#FAF8F3] backdrop-blur-md">
              <span className="font-semibold text-[#F5A623]">
                Training {snapshot.trainingQueue[0].type} ({snapshot.trainingQueue.length})
              </span>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#F5A623] transition-all duration-100"
                  style={{width: `${Math.round(snapshot.trainingQueue[0].progress * 100)}%`}}
                />
              </div>
            </div>
          </div>
        )}

        <div className="pointer-events-auto flex flex-col gap-2 rounded-2xl border border-[#FAF8F3]/16 bg-[#0F1E36]/90 p-2 shadow-[0_-4px_28px_rgba(4,10,22,0.42)] backdrop-blur-md lg:flex-row lg:items-center lg:justify-between lg:p-2.5">
          {/* Constructible Buildings Row (horizontally scrollable on very narrow phones) */}
          <div className="flex items-stretch gap-1.5 overflow-x-auto pb-0.5 lg:pb-0">
            {BUILDINGS.map((bld) => {
              const Icon = BUILDING_ICONS[bld.id];
              const isSelected = snapshot.selectedBuild === bld.id;
              const affordable = canAfford(snapshot.resources, bld.cost);

              return (
                <button
                  key={bld.id}
                  type="button"
                  onClick={() => onSelectBuild(bld.id)}
                  className={`flex min-w-[66px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-all sm:min-w-[82px] sm:py-2 ${
                    isSelected
                      ? 'border-[#F5A623] bg-[#F5A623] text-[#0F1E36] shadow-[0_0_16px_rgba(245,166,35,0.4)]'
                      : affordable
                        ? 'border-white/15 bg-white/6 text-[#FAF8F3] hover:border-[#F5A623]/60 hover:bg-white/12'
                        : 'border-white/8 bg-white/[0.025] text-slate-400'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${isSelected ? 'text-[#0F1E36]' : 'text-[#F5A623]'}`}
                    strokeWidth={1.9}
                  />
                  <span className="mt-1 text-[10.5px] font-bold leading-none sm:text-[11px]">
                    {bld.shortName}
                  </span>
                  <span
                    className={`mt-1 font-mono text-[9px] leading-none tabular-nums ${
                      isSelected ? 'text-[#0F1E36]/85 font-semibold' : 'text-slate-300'
                    }`}
                  >
                    {formatCost(bld.cost)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Group: Recruit Troops + Unit Command Stance */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/12 pt-2 sm:flex-nowrap lg:border-t-0 lg:border-l lg:pt-0 lg:pl-2.5">
            {/* Recruit */}
            <div className="flex items-center gap-1.5">
              {UNITS.map((unit) => {
                const Icon = UNIT_ICONS[unit.id];
                const hasBarracks = snapshot.barracksCount > 0;
                const affordable = canAfford(snapshot.resources, unit.cost);
                const disabled = !hasBarracks || !affordable || snapshot.populationUsed >= snapshot.populationCap;

                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => onRecruitUnit(unit.id)}
                    title={
                      hasBarracks
                        ? `Recruit ${unit.name} (${formatCost(unit.cost)})`
                        : 'Build a Barracks first'
                    }
                    className={`flex min-h-[44px] min-w-[68px] cursor-pointer flex-col items-center justify-center rounded-xl border px-2.5 py-1.5 transition-all sm:min-w-[82px] ${
                      !disabled
                        ? 'border-emerald-400/35 bg-emerald-500/18 text-[#FAF8F3] hover:border-emerald-300 hover:bg-emerald-500/30'
                        : 'border-white/10 bg-white/[0.03] text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                      <span className="text-[10.5px] font-bold">{unit.shortName}</span>
                    </div>
                    <span className="mt-0.5 font-mono text-[9px] tabular-nums text-slate-200/85">
                      {hasBarracks ? formatCost(unit.cost) : 'Barracks'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Defend / Charge Commands */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetStance('defend')}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap transition-all sm:px-3 ${
                  snapshot.stance === 'defend'
                    ? 'border-sky-300 bg-sky-500/25 text-white shadow-[0_0_12px_rgba(56,189,248,0.28)]'
                    : 'border-white/14 bg-white/5 text-slate-200 hover:bg-white/12'
                }`}
              >
                <Shield className="h-3.5 w-3.5 text-sky-300" strokeWidth={2} />
                <span>Defend</span>
                <span className="hidden xl:inline">Castle</span>
              </button>
              <button
                type="button"
                onClick={() => onSetStance('charge')}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap transition-all sm:px-3 ${
                  snapshot.stance === 'charge'
                    ? 'border-[#F5A623] bg-[#F5A623] text-[#0F1E36] shadow-[0_0_14px_rgba(245,166,35,0.45)]'
                    : 'border-[#F5A623]/40 bg-[#F5A623]/15 text-[#F5A623] hover:bg-[#F5A623]/28'
                }`}
              >
                <Swords className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Charge Keep!</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ResourceChipProps {
  icon: LucideIcon;
  iconColor: string;
  value: number;
  rate: number;
  label: string;
}

function ResourceChip({icon: Icon, iconColor, value, rate, label}: ResourceChipProps) {
  return (
    <div className="flex items-center gap-1 text-xs tabular-nums" title={`${label} (+${rate}/s)`}>
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconColor}`} strokeWidth={2} />
      <span className="font-bold">{value}</span>
      <span className="hidden font-mono text-[10px] text-slate-300/80 md:inline">
        +{rate}/s
      </span>
    </div>
  );
}
