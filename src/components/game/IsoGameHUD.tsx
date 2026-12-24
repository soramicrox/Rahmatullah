import {useEffect, useRef, useState} from 'react';
import {
  Castle,
  Coins,
  Frown,
  Meh,
  Minus,
  Plus,
  Shield,
  Smile,
  Swords,
  Trees,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  Mountain,
  X,
} from 'lucide-react';
import {
  BUILDINGS,
  BUILD_CATEGORIES,
  UNITS,
  canAfford,
  formatCost,
  formatDuration,
  getBuildingById,
  getFactionById,
  type BuildCategory,
  type BuildingType,
  type CommandStance,
  type IsoHudSnapshot,
  type SkirmishConfig,
  type UnitType,
} from './isoData';
import {IsoBuildingIcon, IsoUnitIcon} from './IsoMiniIcon';

interface IsoGameHUDProps {
  snapshot: IsoHudSnapshot;
  config: SkirmishConfig;
  onBindMinimap: (canvas: HTMLCanvasElement | null) => void;
  onJumpMinimap: (normX: number, normY: number) => void;
  onSelectBuild: (type: BuildingType | null) => void;
  onRecruitUnit: (type: UnitType, qty: 1 | 5) => void;
  onSetStance: (stance: CommandStance) => void;
  onZoom: (delta: number) => void;
  onToggleMute: () => void;
  onRequestExit: () => void;
}

export function IsoGameHUD({
  snapshot,
  config,
  onBindMinimap,
  onJumpMinimap,
  onSelectBuild,
  onRecruitUnit,
  onSetStance,
  onZoom,
  onToggleMute,
  onRequestExit,
}: IsoGameHUDProps) {
  const [category, setCategory] = useState<BuildCategory>('castle');
  const [recruitQty, setRecruitQty] = useState<1 | 5>(1);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const draggingMiniRef = useRef(false);

  useEffect(() => {
    onBindMinimap(minimapRef.current);
    return () => onBindMinimap(null);
  }, [onBindMinimap]);

  const playerFaction = getFactionById(config.playerFaction);
  const enemyFaction = getFactionById(config.enemyFaction);

  const playerKeepPct = Math.max(0, Math.min(100, (snapshot.playerKeepHp / snapshot.playerKeepMaxHp) * 100));
  const enemyKeepPct = Math.max(0, Math.min(100, (snapshot.enemyKeepHp / snapshot.enemyKeepMaxHp) * 100));

  const activeBuild = snapshot.selectedBuild ? getBuildingById(snapshot.selectedBuild) : null;
  const categoryBuildings = BUILDINGS.filter((b) => b.category === category);

  const handleMinimapPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    onJumpMinimap(nx, ny);
  };

  const popColor =
    snapshot.popularity >= 75
      ? 'text-emerald-700'
      : snapshot.popularity >= 50
        ? 'text-amber-700'
        : 'text-rose-700';

  const PopMoodIcon =
    snapshot.popularity >= 75 ? Smile : snapshot.popularity >= 50 ? Meh : Frown;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-1.5 sm:p-2.5">
      {/* TOP BAR: Compact Stone Strip — Keep HP, Materials, Wave, Zoom, Exit */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {/* Keep HP + Core Material Stock */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-[#8A7452]/70 bg-[#2C241B]/92 px-2.5 py-1 text-[11px] text-[#F7EBD2] shadow-[0_4px_16px_rgba(0,0,0,0.45)] backdrop-blur-sm sm:gap-3 sm:px-3">
            <div className="flex items-center gap-1.5" title="Wood">
              <Trees className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.wood}</span>
            </div>
            <div className="flex items-center gap-1.5" title="Stone">
              <Mountain className="h-3.5 w-3.5 text-slate-300" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.stone}</span>
            </div>
            <div className="flex items-center gap-1.5" title="Food">
              <Wheat className="h-3.5 w-3.5 text-amber-300" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.food}</span>
            </div>

            <span className="hidden text-white/20 sm:inline">|</span>

            <div className="hidden items-center gap-1.5 sm:flex">
              <span className="h-2 w-2 rounded-full" style={{backgroundColor: playerFaction.bannerHex}} />
              <div className="h-2 w-14 overflow-hidden rounded-full bg-black/45 md:w-20">
                <div className="h-full bg-emerald-400 transition-all" style={{width: `${playerKeepPct}%`}} />
              </div>
              <span className="font-mono text-[10px] text-white/70">vs</span>
              <div className="h-2 w-14 overflow-hidden rounded-full bg-black/45 md:w-20">
                <div className="h-full bg-rose-400 transition-all" style={{width: `${enemyKeepPct}%`}} />
              </div>
              <span className="h-2 w-2 rounded-full" style={{backgroundColor: enemyFaction.bannerHex}} />
            </div>

            <div className="flex items-center gap-1 border-l border-white/15 pl-2 font-mono text-[10.5px] tabular-nums">
              <Castle className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
              <span>{formatDuration(snapshot.elapsedSeconds)}</span>
              <span className="text-amber-300">W{snapshot.waveNumber + 1}:{snapshot.nextWaveIn}s</span>
            </div>
          </div>

          {/* Right Utility Buttons */}
          <div className="pointer-events-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => onZoom(-0.14)}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#8A7452]/70 bg-[#2C241B]/92 text-[#F7EBD2] hover:bg-[#3F3426]"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={() => onZoom(0.14)}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#8A7452]/70 bg-[#2C241B]/92 text-[#F7EBD2] hover:bg-[#3F3426]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label="Toggle mute"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#8A7452]/70 bg-[#2C241B]/92 text-[#F7EBD2] hover:bg-[#3F3426]"
            >
              {snapshot.muted ? (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" strokeWidth={2} />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
              )}
            </button>
            <button
              type="button"
              onClick={onRequestExit}
              aria-label="Menu"
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#C99A4E]/75 bg-[#F5E9CE] px-2.5 text-[11px] font-bold text-[#2C2115] shadow-md hover:bg-[#F5A623]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>

        {/* Transient Build Notice / Active Placement Tip */}
        <div className="flex flex-col items-center gap-1">
          {activeBuild && (
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-[#F5A623]/75 bg-[#2C241B]/94 px-3 py-1 text-[11px] text-[#FAF0D7] shadow-lg">
              <span>
                <strong className="text-[#F5A623]">Tap map:</strong> {activeBuild.name} ({activeBuild.bonusHint})
              </span>
              <button
                type="button"
                onClick={() => onSelectBuild(null)}
                className="cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold hover:bg-white/25"
              >
                Cancel
              </button>
            </div>
          )}
          {snapshot.placementNotice && (
            <div className="rounded-md border border-[#8A7452]/60 bg-[#2C241B]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#FAF0D7]">
              {snapshot.placementNotice}
            </div>
          )}
        </div>
      </div>

      {/* CLASSIC STRONGHOLD STONE & PARCHMENT BOTTOM DOCK */}
      <div
        className="pointer-events-auto flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between"
        style={{paddingBottom: 'env(safe-area-inset-bottom, 0px)'}}
      >
        {/* LEFT-CENTER: Castle Stone Category Tabs & Building/Troop Bar */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border-2 border-[#7A6547] bg-gradient-to-b from-[#45382B]/96 to-[#2B2219]/98 shadow-[0_8px_28px_rgba(0,0,0,0.55)]">
          {/* Category Tab Bar + Quick Army Stance Buttons */}
          <div className="flex items-center justify-between gap-1 border-b border-[#8F7854]/45 bg-[#241C14]/80 px-1.5 py-1">
            <div className="flex items-center gap-1 overflow-x-auto">
              {BUILD_CATEGORIES.map((tab) => {
                const active = tab.id === category;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id)}
                    className={`cursor-pointer rounded-md px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap transition-colors sm:px-2.5 sm:text-[11px] ${
                      active
                        ? 'bg-[#EEDBB3] text-[#2A1F14] shadow-inner'
                        : 'text-[#D6C3A0] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden shrink-0 items-center gap-1 sm:flex">
              {snapshot.trainingCount > 0 && (
                <span className="mr-1 font-mono text-[10px] text-amber-300 tabular-nums">
                  {snapshot.trainingLabel} ({snapshot.trainingCount})
                </span>
              )}
              <button
                type="button"
                onClick={() => onSetStance('defend')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  snapshot.stance === 'defend'
                    ? 'bg-sky-500/30 text-sky-200 ring-1 ring-sky-300/70'
                    : 'bg-white/8 text-slate-300 hover:bg-white/15'
                }`}
              >
                <Shield className="h-3 w-3" strokeWidth={2} />
                <span>Defend</span>
              </button>
              <button
                type="button"
                onClick={() => onSetStance('charge')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  snapshot.stance === 'charge'
                    ? 'bg-[#F5A623] text-[#23190F]'
                    : 'bg-[#F5A623]/20 text-[#F5A623] hover:bg-[#F5A623]/35'
                }`}
              >
                <Swords className="h-3 w-3" strokeWidth={2} />
                <span>Charge Keep!</span>
              </button>
            </div>
          </div>

          {/* Building & Troop Selection Tray */}
          <div className="flex items-stretch gap-1 overflow-x-auto p-1.5 sm:gap-1.5">
            {categoryBuildings.map((bld) => {
              const isSelected = snapshot.selectedBuild === bld.id;
              const afford = canAfford(snapshot.resources, bld.cost, 1);
              return (
                <button
                  key={bld.id}
                  type="button"
                  onClick={() => onSelectBuild(bld.id)}
                  title={`${bld.name}: ${bld.summary}`}
                  className={`flex min-w-[60px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg border px-1.5 py-1 transition-all sm:min-w-[68px] ${
                    isSelected
                      ? 'border-[#F5A623] bg-[#F5A623] text-[#241A10] shadow-[0_0_12px_rgba(245,166,35,0.45)]'
                      : afford
                        ? 'border-[#7D6A4C]/70 bg-[#F2E5C7]/12 text-[#F8EED8] hover:border-[#F5A623]/70 hover:bg-[#F2E5C7]/22'
                        : 'border-white/10 bg-black/20 text-[#9B8D76]'
                  }`}
                >
                  <IsoBuildingIcon type={bld.id} />
                  <span className="mt-0.5 text-[9.5px] font-bold leading-none sm:text-[10px]">
                    {bld.shortName}
                  </span>
                  <span
                    className={`mt-0.5 font-mono text-[8.5px] leading-none tabular-nums ${
                      isSelected ? 'text-[#241A10] font-semibold' : 'text-[#D6C4A1]'
                    }`}
                  >
                    {formatCost(bld.cost)}
                  </span>
                </button>
              );
            })}

            {/* Military Tab: Troop Recruit Buttons + x1/x5 toggle */}
            {category === 'military' && (
              <div className="flex shrink-0 items-stretch gap-1 border-l border-[#8F7854]/45 pl-1.5">
                <button
                  type="button"
                  onClick={() => setRecruitQty((q) => (q === 1 ? 5 : 1))}
                  className="flex min-w-[34px] cursor-pointer flex-col items-center justify-center rounded-lg border border-[#F5A623]/55 bg-[#F5A623]/18 px-1 font-mono text-[10px] font-extrabold text-[#F5A623] hover:bg-[#F5A623]/30"
                  title="Toggle recruit batch quantity"
                >
                  x{recruitQty}
                </button>
                {UNITS.map((u) => {
                  const hasReq =
                    u.buildingReq === 'barracks'
                      ? snapshot.barracksCount > 0
                      : snapshot.workshopCount > 0;
                  const afford = canAfford(snapshot.resources, u.cost, 1);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onRecruitUnit(u.id, recruitQty)}
                      className={`flex min-w-[54px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg border px-1.5 py-1 transition-all ${
                        hasReq && afford
                          ? 'border-emerald-400/45 bg-emerald-950/55 text-[#F8EED8] hover:border-emerald-300 hover:bg-emerald-900/65'
                          : 'border-white/12 bg-black/25 text-[#9B8D76]'
                      }`}
                    >
                      <IsoUnitIcon type={u.id} />
                      <span className="mt-0.5 text-[9.5px] font-bold leading-none">
                        {u.shortName}
                      </span>
                      <span className="mt-0.5 font-mono text-[8px] leading-none text-[#CBD5E1] tabular-nums">
                        {hasReq ? `${u.cost.gold ?? 0}G` : u.buildingReq === 'barracks' ? 'Barr.' : 'Siege'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDE: Live Interactive Minimap + Royal Ledger (Open Parchment Book) */}
        <div className="flex shrink-0 items-end justify-end gap-1.5">
          {/* Interactive Minimap */}
          <div className="overflow-hidden rounded-xl border-2 border-[#7A6547] bg-[#241C14] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
            <canvas
              ref={minimapRef}
              width={104}
              height={76}
              onPointerDown={(e) => {
                draggingMiniRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                handleMinimapPointer(e);
              }}
              onPointerMove={(e) => {
                if (draggingMiniRef.current) handleMinimapPointer(e);
              }}
              onPointerUp={() => {
                draggingMiniRef.current = false;
              }}
              onPointerCancel={() => {
                draggingMiniRef.current = false;
              }}
              className="block h-[66px] w-[90px] cursor-crosshair touch-none rounded-md sm:h-[76px] sm:w-[104px]"
              title="Tap or drag minimap to jump camera"
            />
          </div>

          {/* Open Parchment Royal Ledger (Book UI) */}
          <div className="flex overflow-hidden rounded-xl border-2 border-[#7A6547] bg-[#3B2A1A] p-0.5 shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
            {/* Left Page: Popularity */}
            <div className="flex w-[64px] flex-col items-center justify-center rounded-l-lg border-r border-[#BDA67E] bg-gradient-to-br from-[#F7EED4] to-[#E8D6AF] px-1.5 py-1.5 text-[#2C2014] sm:w-[76px] sm:py-2">
              <span className="font-mono text-[7.5px] font-bold uppercase tracking-wider text-[#6D5636]">
                Popular
              </span>
              <div className={`mt-0.5 flex items-center gap-1 ${popColor}`}>
                <PopMoodIcon className="h-4 w-4" strokeWidth={2.2} />
                <span className="font-serif text-base font-extrabold leading-none tabular-nums sm:text-lg">
                  {snapshot.popularity}
                </span>
              </div>
              <span className="mt-0.5 font-mono text-[7.5px] text-[#7A6240]">
                Food ×{snapshot.foodVarietyCount}
              </span>
            </div>

            {/* Right Page: Gold & Population */}
            <div className="flex w-[74px] flex-col justify-center gap-1 rounded-r-lg bg-gradient-to-bl from-[#F7EED4] to-[#E6D3AA] px-2 py-1.5 text-[#2C2014] sm:w-[88px] sm:py-2">
              <div className="flex items-center justify-between gap-1 text-[11px] font-bold tabular-nums">
                <Coins className="h-3.5 w-3.5 text-amber-600" strokeWidth={2.2} />
                <span className="font-serif">{snapshot.resources.gold}</span>
              </div>
              <div className="h-[1px] bg-[#BDA67E]/60" />
              <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold tabular-nums">
                <Users className="h-3.5 w-3.5 text-[#14213D]" strokeWidth={2.2} />
                <span className="font-mono text-[10px]">
                  {snapshot.populationUsed}/{snapshot.populationCap}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
