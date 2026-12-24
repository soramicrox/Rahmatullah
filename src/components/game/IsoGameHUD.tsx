import {useEffect, useRef, useState} from 'react';
import {
  Castle,
  Coins,
  Crosshair,
  Flag,
  Frown,
  Hammer,
  Meh,
  Minus,
  Mountain,
  Plus,
  ScrollText,
  Shield,
  Smile,
  Store,
  Swords,
  Trees,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  X,
  Zap,
} from 'lucide-react';
import {
  BUILDINGS,
  BUILD_CATEGORIES,
  EXTREME_POWERS,
  MARKET_PRICES,
  MARKET_WEAPON_PRICES,
  RATION_LEVELS,
  RECRUITABLE_BARRACKS_UNITS,
  RECRUITABLE_MERC_UNITS,
  RECRUITABLE_SIEGE_UNITS,
  TAX_RATES,
  canAfford,
  canAffordWeapons,
  formatCost,
  formatDuration,
  formatWeaponCost,
  getBuildingById,
  getPowerById,
  getRationLevelById,
  getTaxRateById,
  type BuildCategory,
  type BuildingType,
  type CommandStance,
  type ExtremePowerId,
  type IsoHudSnapshot,
  type RationLevelId,
  type TaxRateId,
  type ToolMode,
  type TradeResource,
  type UnitType,
  type WeaponType,
} from './isoData';
import {ExtremePowerIcon, IsoBuildingIcon, IsoUnitIcon} from './IsoMiniIcon';
import {ScribeAdvisorSvg} from './StrongholdArt';

interface IsoGameHUDProps {
  snapshot: IsoHudSnapshot;
  onBindMinimap: (canvas: HTMLCanvasElement | null) => void;
  onJumpMinimap: (normX: number, normY: number) => void;
  onSelectBuild: (type: BuildingType | null) => void;
  onSetToolMode: (mode: ToolMode) => void;
  onSelectPower: (id: ExtremePowerId | null) => void;
  onRecruitUnit: (type: UnitType, qty: 1 | 5) => void;
  onSetStance: (stance: CommandStance) => void;
  onSelectAllArmy: () => void;
  onSelectNearby: () => void;
  onSelectArchers: () => void;
  onSetTaxRate: (id: TaxRateId) => void;
  onSetRationLevel: (id: RationLevelId) => void;
  onTradeResource: (res: TradeResource, action: 'buy' | 'sell') => void;
  onTradeWeapon: (weapon: WeaponType, action: 'buy' | 'sell') => void;
  onZoom: (delta: number) => void;
  onToggleMute: () => void;
  onRequestExit: () => void;
}

const TRADE_RESOURCES: ReadonlyArray<{id: TradeResource; label: string; color: string}> = [
  {id: 'wood', label: 'Wood', color: 'text-emerald-300'},
  {id: 'stone', label: 'Stone', color: 'text-slate-200'},
  {id: 'iron', label: 'Iron', color: 'text-sky-300'},
  {id: 'food', label: 'Food', color: 'text-amber-300'},
];

const TRADE_WEAPONS: ReadonlyArray<{id: WeaponType; label: string; color: string}> = [
  {id: 'bows', label: 'Bow', color: 'text-amber-200'},
  {id: 'spears', label: 'Spear', color: 'text-orange-200'},
  {id: 'swords', label: 'Sword', color: 'text-sky-200'},
  {id: 'armor', label: 'Armor', color: 'text-slate-200'},
];

export function IsoGameHUD({
  snapshot,
  onBindMinimap,
  onJumpMinimap,
  onSelectBuild,
  onSetToolMode,
  onSelectPower,
  onRecruitUnit,
  onSetStance,
  onSelectAllArmy,
  onSelectNearby,
  onSelectArchers,
  onSetTaxRate,
  onSetRationLevel,
  onTradeResource,
  onTradeWeapon,
  onZoom,
  onToggleMute,
  onRequestExit,
}: IsoGameHUDProps) {
  const [category, setCategory] = useState<BuildCategory>('castle');
  const [recruitQty, setRecruitQty] = useState<1 | 5>(1);
  const [openPanel, setOpenPanel] = useState<'none' | 'market' | 'ledger'>('none');
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const draggingMiniRef = useRef(false);

  useEffect(() => {
    onBindMinimap(minimapRef.current);
    return () => onBindMinimap(null);
  }, [onBindMinimap]);

  const activeBuild = snapshot.selectedBuild ? getBuildingById(snapshot.selectedBuild) : null;
  const activePower = snapshot.activePower ? getPowerById(snapshot.activePower) : null;
  const categoryBuildings = BUILDINGS.filter((b) => b.category === category);

  const handleMinimapPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    onJumpMinimap(nx, ny);
  };

  const popColor =
    snapshot.popularity >= 75
      ? 'text-emerald-800'
      : snapshot.popularity >= 50
        ? 'text-amber-800'
        : 'text-rose-800';
  const PopMoodIcon =
    snapshot.popularity >= 75 ? Smile : snapshot.popularity >= 50 ? Meh : Frown;

  const curTax = getTaxRateById(snapshot.taxRate);
  const curRation = getRationLevelById(snapshot.rationLevel);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-1 py-1 sm:p-2"
      style={{
        paddingLeft: 'max(0.25rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.25rem, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(0.2rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(0.2rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* TOP BAR: Compact Stone Strip (28–30px on mobile landscape) */}
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center justify-between gap-1">
          <div className="sh-top-bar sh-stone-bar pointer-events-auto flex min-w-0 items-center gap-2 overflow-x-auto rounded-lg px-2 py-0.5 text-[10.5px] text-[#F7EBD2] sm:gap-3 sm:px-3 sm:py-1 sm:text-[11px]">
            <div className="flex shrink-0 items-center gap-1" title="Wood">
              <Trees className="h-3 w-3 text-emerald-400 sm:h-3.5 sm:w-3.5" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.wood}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1" title="Stone">
              <Mountain className="h-3 w-3 text-slate-300 sm:h-3.5 sm:w-3.5" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.stone}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1" title="Iron Ore">
              <span className="inline-block h-2 w-2 rounded-sm bg-sky-400 ring-1 ring-slate-900 sm:h-2.5 sm:w-2.5" />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.iron}</span>
            </div>
            <div
              className="flex shrink-0 items-center gap-1"
              title={`Food (Apples ${snapshot.appleStock} / Bread ${snapshot.breadStock})`}
            >
              <Wheat className="h-3 w-3 text-amber-300 sm:h-3.5 sm:w-3.5" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.food}</span>
            </div>
            <div className="hidden shrink-0 items-center gap-1 border-l border-white/15 pl-2 sm:flex" title="Outposts Controlled">
              <Flag className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
              <span className="font-mono text-[10px] font-bold tabular-nums">
                {snapshot.outpostsOwned}/{snapshot.outpostsTotal}
              </span>
            </div>
            {snapshot.peaceTimeRemaining > 0 && (
              <div className="flex shrink-0 items-center gap-1 rounded bg-sky-500/25 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-sky-200 ring-1 ring-sky-300/45 tabular-nums">
                <Shield className="h-2.5 w-2.5" strokeWidth={2} />
                <span>{formatDuration(snapshot.peaceTimeRemaining)}</span>
              </div>
            )}
            <div className="hidden shrink-0 items-center gap-1 border-l border-white/15 pl-2 font-mono text-[10px] text-slate-200 tabular-nums lg:flex">
              <Castle className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
              <span>{formatDuration(snapshot.elapsedSeconds)}</span>
              {snapshot.slots.filter((s) => s.alive).map((s) => (
                <span
                  key={s.slotIndex}
                  className="inline-flex items-center gap-1 rounded bg-black/35 px-1.5 py-0.5 text-[9px]"
                  title={`${s.name} (Team ${s.team}): ${s.keepHp} HP`}
                >
                  <span className="h-2 w-2 rounded-full" style={{backgroundColor: s.bannerHex}} />
                  <span>{Math.round((s.keepHp / s.keepMaxHp) * 100)}%</span>
                </span>
              ))}
            </div>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onZoom(-0.14)}
              aria-label="Zoom out"
              className="sh-stone-bar inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#F7EBD2] hover:border-[#F5A623] sm:h-8 sm:w-8"
            >
              <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={() => onZoom(0.14)}
              aria-label="Zoom in"
              className="sh-stone-bar inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#F7EBD2] hover:border-[#F5A623] sm:h-8 sm:w-8"
            >
              <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label="Toggle mute"
              className="sh-stone-bar inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#F7EBD2] hover:border-[#F5A623] sm:h-8 sm:w-8"
            >
              {snapshot.muted ? (
                <VolumeX className="h-3 w-3 text-slate-400 sm:h-3.5 sm:w-3.5" strokeWidth={2} />
              ) : (
                <Volume2 className="h-3 w-3 text-[#F5A623] sm:h-3.5 sm:w-3.5" strokeWidth={2} />
              )}
            </button>
            <button
              type="button"
              onClick={onRequestExit}
              aria-label="Menu"
              className="sh-parchment inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-[10px] font-extrabold text-[#2C2115] hover:brightness-105 sm:h-8 sm:px-2.5 sm:text-[11px]"
            >
              <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.4} />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>

        {/* Transient Build / Tool / Power / Wave Notice */}
        <div className="flex flex-col items-center gap-0.5">
          {activeBuild && (
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-[#F5A623]/80 bg-[#2C241B]/95 px-2.5 py-0.5 text-[10px] text-[#FAF0D7] shadow-lg sm:text-[11px]">
              <span>
                <strong className="text-[#F5A623]">
                  {activeBuild.id === 'wall' ? 'Drag map:' : 'Tap map:'}
                </strong>{' '}
                {activeBuild.name}
              </span>
              <button
                type="button"
                onClick={() => onSelectBuild(null)}
                className="cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[9.5px] font-bold hover:bg-white/25"
              >
                Done
              </button>
            </div>
          )}
          {snapshot.toolMode !== 'none' && (
            <div
              className={`pointer-events-auto inline-flex items-center gap-2 rounded-md border px-2.5 py-0.5 text-[10px] font-bold shadow-lg ${
                snapshot.toolMode === 'repair'
                  ? 'border-sky-400/80 bg-[#0F2438]/95 text-sky-100'
                  : 'border-rose-400/80 bg-rose-950/95 text-rose-100'
              }`}
            >
              <span>
                {snapshot.toolMode === 'repair'
                  ? 'Repair Mode: Tap damaged building'
                  : 'Demolish Mode: Tap friendly building (50% refund)'}
              </span>
              <button
                type="button"
                onClick={() => onSetToolMode('none')}
                className="cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[9.5px] hover:bg-white/25"
              >
                Done
              </button>
            </div>
          )}
          {activePower && (
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-sky-400/75 bg-[#0F1E36]/95 px-2.5 py-0.5 text-[10px] text-sky-100 shadow-lg sm:text-[11px]">
              <Zap className="h-3 w-3 text-[#F5A623]" strokeWidth={2.2} />
              <span>
                <strong>Tap target:</strong> {activePower.name}
              </span>
              <button
                type="button"
                onClick={() => onSelectPower(null)}
                className="cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[9.5px] font-bold hover:bg-white/25"
              >
                Cancel
              </button>
            </div>
          )}
          {snapshot.incomingWaveBanner && (
            <div className="inline-flex animate-pulse items-center gap-1 rounded-md border border-rose-400/85 bg-rose-950/92 px-2.5 py-0.5 text-[10px] font-bold text-rose-100 shadow-lg">
              <Swords className="h-3 w-3 text-[#F5A623]" strokeWidth={2.2} />
              <span>{snapshot.incomingWaveBanner}</span>
            </div>
          )}
          {snapshot.placementNotice && !activeBuild && !activePower && snapshot.toolMode === 'none' && (
            <div className="rounded border border-[#8A7452]/70 bg-[#2C241B]/90 px-2 py-0.5 text-[10px] font-medium text-[#FAF0D7] shadow">
              {snapshot.placementNotice}
            </div>
          )}
        </div>
      </div>

      {/* LEFT-SIDE EXTREME POWER RAIL */}
      <div className="sh-power-rail pointer-events-auto my-auto flex flex-col items-start self-start">
        <div className="sh-stone-bar flex flex-col items-center gap-1 rounded-lg p-1">
          <div className="flex items-center gap-0.5 font-mono text-[8.5px] font-extrabold text-[#F5A623] tabular-nums">
            <Zap className="h-2.5 w-2.5" strokeWidth={2.4} />
            <span>{snapshot.powerCharge}%</span>
          </div>
          <div className="h-1 w-9 overflow-hidden rounded-full bg-black/55">
            <div
              className="h-full bg-gradient-to-r from-[#F59E0B] to-[#FDE047] transition-all"
              style={{width: `${snapshot.powerCharge}%`}}
            />
          </div>
          <div className="flex flex-col gap-0.5">
            {EXTREME_POWERS.map((pw) => {
              const ready = snapshot.powerCharge >= pw.cost;
              const selected = snapshot.activePower === pw.id;
              return (
                <button
                  key={pw.id}
                  type="button"
                  onClick={() => onSelectPower(pw.id)}
                  title={`${pw.name} (${pw.cost}%): ${pw.summary}`}
                  className={`flex h-8 w-9 cursor-pointer flex-col items-center justify-center rounded border text-[7.5px] font-bold leading-none transition-all sm:h-9 sm:w-10 ${
                    selected
                      ? 'border-[#FDE047] bg-[#F5A623] text-[#1A130B] shadow-[0_0_10px_rgba(245,166,35,0.6)]'
                      : ready
                        ? 'border-[#C99A4E]/65 bg-[#3D3124] text-[#FAF0D7] hover:border-[#F5A623]'
                        : 'border-white/10 bg-black/35 text-slate-500'
                  }`}
                >
                  <ExtremePowerIcon id={pw.id} />
                  <span className="mt-0.5 font-mono text-[7px]">{pw.cost}%</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Popovers + Quick Unit Chips + Compact Stone & Parchment Dock */}
      <div className="pointer-events-auto flex flex-col gap-1">
        {/* Contextual Row: Quick Unit Selection Chips + Popovers */}
        <div className="flex flex-wrap items-end justify-between gap-1.5">
          {/* Quick Touch/PC Army Selection & Stance Bar */}
          <div className="sh-stone-bar flex flex-wrap items-center gap-1 rounded-lg px-1.5 py-0.5 text-[9.5px] text-[#F7EBD2] sm:px-2 sm:py-1 sm:text-[10px]">
            <button
              type="button"
              onClick={onSelectNearby}
              className="inline-flex cursor-pointer items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 font-bold text-emerald-200 hover:bg-emerald-500/35"
              title="Select soldiers near screen center"
            >
              <Crosshair className="h-2.5 w-2.5" strokeWidth={2.2} />
              <span>Nearby</span>
            </button>
            <button
              type="button"
              onClick={onSelectArchers}
              className="cursor-pointer rounded bg-amber-500/20 px-1.5 py-0.5 font-bold text-amber-200 hover:bg-amber-500/35"
              title="Select all archers & ranged units"
            >
              Archers ({snapshot.archerCount})
            </button>
            <button
              type="button"
              onClick={onSelectAllArmy}
              className="cursor-pointer rounded bg-[#F5A623]/25 px-1.5 py-0.5 font-bold text-[#F5A623] hover:bg-[#F5A623]/40"
              title="Select entire army"
            >
              All ({snapshot.playerUnits})
            </button>
            {snapshot.selectedUnitCount > 0 && (
              <span className="rounded bg-emerald-900/70 px-1 font-mono text-[9px] font-bold text-emerald-300 tabular-nums">
                {snapshot.selectedUnitCount} sel
              </span>
            )}
            <span className="text-white/20">|</span>
            <button
              type="button"
              onClick={() => onSetStance('defend')}
              className={`inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 font-bold transition-colors ${
                snapshot.stance === 'defend'
                  ? 'bg-sky-500/40 text-sky-100 ring-1 ring-sky-300/60'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Shield className="h-2.5 w-2.5" strokeWidth={2} />
              <span>Hold</span>
            </button>
            <button
              type="button"
              onClick={() => onSetStance('attack')}
              className={`inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 font-bold transition-colors ${
                snapshot.stance === 'attack'
                  ? 'bg-[#F5A623] text-[#23190F]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Swords className="h-2.5 w-2.5" strokeWidth={2} />
              <span>Charge</span>
            </button>
          </div>

          {/* Marketplace Trade Popover */}
          {openPanel === 'market' && (
            <div className="sh-stone-bar max-h-[55dvh] w-full max-w-md overflow-y-auto rounded-xl p-2 text-[#F7EBD2]">
              <div className="mb-1 flex items-center justify-between border-b border-white/15 pb-1">
                <span className="flex items-center gap-1 font-mono text-[10.5px] font-bold text-[#F5A623]">
                  <Store className="h-3 w-3" strokeWidth={2} />
                  Marketplace {snapshot.marketplaceCount === 0 && '(Build Market!)'}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenPanel('none')}
                  className="cursor-pointer rounded p-0.5 text-slate-300 hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {TRADE_RESOURCES.map((tr) => {
                  const p = MARKET_PRICES[tr.id];
                  return (
                    <div
                      key={tr.id}
                      className="flex flex-col gap-0.5 rounded border border-white/12 bg-black/30 p-1 text-[9px]"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className={tr.color}>{tr.label}</span>
                        <span className="font-mono text-slate-300 tabular-nums">
                          {snapshot.resources[tr.id]}
                        </span>
                      </div>
                      <div className="flex gap-0.5">
                        <button
                          type="button"
                          onClick={() => onTradeResource(tr.id, 'buy')}
                          className="flex-1 cursor-pointer rounded bg-emerald-700/80 py-0.5 font-mono text-[8.5px] font-bold text-white hover:bg-emerald-600"
                        >
                          {p.buy}G
                        </button>
                        <button
                          type="button"
                          onClick={() => onTradeResource(tr.id, 'sell')}
                          className="flex-1 cursor-pointer rounded bg-amber-700/80 py-0.5 font-mono text-[8.5px] font-bold text-white hover:bg-amber-600"
                        >
                          +{p.sell}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-1.5 grid grid-cols-4 gap-1 border-t border-white/12 pt-1.5">
                {TRADE_WEAPONS.map((tw) => {
                  const p = MARKET_WEAPON_PRICES[tw.id];
                  return (
                    <div
                      key={tw.id}
                      className="flex flex-col gap-0.5 rounded border border-[#C99A4E]/30 bg-black/35 p-1 text-[9px]"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className={tw.color}>{tw.label}</span>
                        <span className="font-mono text-amber-200 tabular-nums">
                          {snapshot.weapons[tw.id]}
                        </span>
                      </div>
                      <div className="flex gap-0.5">
                        <button
                          type="button"
                          onClick={() => onTradeWeapon(tw.id, 'buy')}
                          className="flex-1 cursor-pointer rounded bg-emerald-700/80 py-0.5 font-mono text-[8.5px] font-bold text-white hover:bg-emerald-600"
                        >
                          {p.buy}G
                        </button>
                        <button
                          type="button"
                          onClick={() => onTradeWeapon(tw.id, 'sell')}
                          className="flex-1 cursor-pointer rounded bg-amber-700/80 py-0.5 font-mono text-[8.5px] font-bold text-white hover:bg-amber-600"
                        >
                          +{p.sell}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Scribe's Royal Ledger Popover (Taxes & Food Rations) */}
          {openPanel === 'ledger' && (
            <div className="sh-parchment w-full max-w-xs rounded-xl p-2.5 text-[#2C2014] shadow-2xl">
              <div className="mb-1 flex items-center justify-between border-b border-[#A88C5F] pb-1">
                <span className="flex items-center gap-1 font-serif text-xs font-extrabold">
                  <ScrollText className="h-3.5 w-3.5 text-[#8C5B1A]" strokeWidth={2.2} />
                  Royal Ledger
                </span>
                <button
                  type="button"
                  onClick={() => setOpenPanel('none')}
                  className="cursor-pointer rounded p-0.5 text-[#5C4426] hover:bg-black/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mb-1.5 flex items-center justify-between rounded bg-[#2C2014]/10 px-2 py-0.5 font-mono text-[9.5px]">
                <span>Target <strong>{snapshot.popularityTarget}</strong></span>
                <span>Tax <strong>{curTax.popularityDelta >= 0 ? `+${curTax.popularityDelta}` : curTax.popularityDelta}</strong></span>
                <span>Food <strong>{curRation.popularityDelta >= 0 ? `+${curRation.popularityDelta}` : curRation.popularityDelta}</strong></span>
                <span>+{snapshot.sanctuaryBonus}</span>
              </div>
              <div className="space-y-1">
                <div>
                  <div className="mb-0.5 flex items-center justify-between text-[9px] font-bold uppercase text-[#6D5636]">
                    <span>Food Rations</span>
                    <span>Variety ×{snapshot.foodVarietyCount}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {RATION_LEVELS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onSetRationLevel(r.id)}
                        className={`cursor-pointer rounded border py-0.5 text-[9.5px] font-bold ${
                          snapshot.rationLevel === r.id
                            ? 'border-[#7C4E12] bg-[#2C2014] text-[#FDE68A]'
                            : 'border-[#B59867] bg-white/55 text-[#3B2A1A] hover:bg-white/90'
                        }`}
                      >
                        {r.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-0.5 flex items-center justify-between text-[9px] font-bold uppercase text-[#6D5636]">
                    <span>Tax Rate</span>
                    <span className="font-mono text-amber-900">+{snapshot.taxGoldRate}G/cycle</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {TAX_RATES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSetTaxRate(t.id)}
                        className={`cursor-pointer rounded border py-0.5 text-[9.5px] font-bold ${
                          snapshot.taxRate === t.id
                            ? 'border-[#7C4E12] bg-[#2C2014] text-[#FDE68A]'
                            : 'border-[#B59867] bg-white/55 text-[#3B2A1A] hover:bg-white/90'
                        }`}
                      >
                        {t.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* MAIN STRONGHOLD BOTTOM DOCK (Ultra-compact in landscape mobile!) */}
        <div className="sh-bottom-dock flex items-end justify-between gap-1">
          {/* LEFT-CENTER: Stone Tabs + Parchment Tray + Vertical Repair/Demolish Tool Strip */}
          <div className="sh-stone-bar flex min-w-0 flex-1 overflow-hidden rounded-xl">
            {/* Vertical Tool Strip: Repair (Hammer) & Demolish (X) */}
            <div className="flex shrink-0 flex-col justify-center gap-0.5 border-r border-[#8F7854]/55 bg-[#231B14]/90 p-0.5 sm:p-1">
              <button
                type="button"
                onClick={() => onSetToolMode('repair')}
                title="Repair damaged friendly building"
                className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded border transition-colors sm:h-8 sm:w-7 ${
                  snapshot.toolMode === 'repair'
                    ? 'border-sky-300 bg-sky-600 text-white'
                    : 'border-[#7A6547]/60 bg-[#3B2F23] text-sky-200 hover:border-sky-400'
                }`}
              >
                <Hammer className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => onSetToolMode('demolish')}
                title="Demolish friendly building (50% refund)"
                className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded border transition-colors sm:h-8 sm:w-7 ${
                  snapshot.toolMode === 'demolish'
                    ? 'border-rose-300 bg-rose-700 text-white'
                    : 'border-[#7A6547]/60 bg-[#3B2F23] text-rose-300 hover:border-rose-400'
                }`}
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.4} />
              </button>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              {/* Tab Strip */}
              <div className="sh-dock-tab-row flex items-center justify-between gap-1 border-b border-[#8F7854]/45 bg-[#231B14]/82 px-1 py-0.5 sm:px-1.5 sm:py-1">
                <div className="flex items-center gap-0.5 overflow-x-auto sm:gap-1">
                  {BUILD_CATEGORIES.map((tab) => {
                    const active = tab.id === category;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setCategory(tab.id)}
                        className={`cursor-pointer rounded px-1.5 py-0.5 text-[9.5px] font-bold whitespace-nowrap transition-colors sm:px-2.5 sm:text-[10.5px] ${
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

                <div className="flex shrink-0 items-center gap-1">
                  {snapshot.trainingCount > 0 && (
                    <span className="hidden font-mono text-[9.5px] text-amber-300 tabular-nums md:inline">
                      {snapshot.trainingLabel} ({snapshot.trainingCount})
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpenPanel((p) => (p === 'market' ? 'none' : 'market'))}
                    className={`inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[9.5px] font-bold transition-colors ${
                      openPanel === 'market'
                        ? 'bg-[#F5A623] text-[#23190F]'
                        : 'bg-white/10 text-[#F7EBD2] hover:bg-white/20'
                    }`}
                  >
                    <Store className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={2} />
                    <span className="hidden sm:inline">Market</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenPanel((p) => (p === 'ledger' ? 'none' : 'ledger'))}
                    className={`inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[9.5px] font-bold transition-colors ${
                      openPanel === 'ledger'
                        ? 'bg-[#F5A623] text-[#23190F]'
                        : 'bg-white/10 text-[#F7EBD2] hover:bg-white/20'
                    }`}
                  >
                    <ScrollText className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={2} />
                    <span className="hidden sm:inline">Tax</span>
                  </button>
                </div>
              </div>

              {/* Build & Troop Buttons Tray */}
              <div className="sh-dock-tray flex items-stretch gap-1 overflow-x-auto p-1 sm:gap-1.5 sm:p-1.5">
                {categoryBuildings.map((bld) => {
                  const isSelected = snapshot.selectedBuild === bld.id;
                  const afford = canAfford(snapshot.resources, bld.cost, 1);
                  return (
                    <button
                      key={bld.id}
                      type="button"
                      onClick={() => onSelectBuild(bld.id)}
                      title={`${bld.name}: ${bld.summary}`}
                      className={`sh-build-btn flex min-w-[52px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border px-1 py-0.5 transition-all sm:min-w-[60px] sm:py-1 ${
                        isSelected
                          ? 'border-[#F5A623] bg-[#F5A623] text-[#241A10] shadow-[0_0_10px_rgba(245,166,35,0.45)]'
                          : afford
                            ? 'border-[#8D7554]/75 bg-[#F2E5C7]/14 text-[#F8EED8] hover:border-[#F5A623]/75 hover:bg-[#F2E5C7]/24'
                            : 'border-white/10 bg-black/25 text-[#9B8D76]'
                      }`}
                    >
                      <IsoBuildingIcon type={bld.id} />
                      <span className="mt-0.5 text-[8.5px] font-bold leading-none sm:text-[9.5px]">
                        {bld.shortName}
                      </span>
                      <span
                        className={`font-mono text-[7px] leading-none tabular-nums sm:text-[7.5px] ${
                          isSelected ? 'font-bold text-[#241A10]' : 'text-[#D6C4A1]'
                        }`}
                      >
                        {formatCost(bld.cost)}
                      </span>
                    </button>
                  );
                })}

                {category === 'armory' && (
                  <div className="flex shrink-0 items-center gap-1 border-l border-[#8F7854]/45 pl-1.5 text-[9.5px] text-[#F7EBD2]">
                    {TRADE_WEAPONS.map((tw) => (
                      <div
                        key={tw.id}
                        className="flex flex-col items-center justify-center rounded border border-[#C99A4E]/45 bg-black/30 px-1.5 py-0.5"
                      >
                        <span className={`text-[8px] font-bold uppercase ${tw.color}`}>
                          {tw.label}
                        </span>
                        <span className="font-mono text-[11px] font-extrabold tabular-nums">
                          {snapshot.weapons[tw.id]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {category === 'military' && (
                  <div className="flex shrink-0 items-stretch gap-1 border-l border-[#8F7854]/45 pl-1">
                    <button
                      type="button"
                      onClick={() => setRecruitQty((q) => (q === 1 ? 5 : 1))}
                      className="flex min-w-[28px] cursor-pointer flex-col items-center justify-center rounded border border-[#F5A623]/55 bg-[#F5A623]/20 px-1 font-mono text-[9.5px] font-extrabold text-[#F5A623]"
                    >
                      x{recruitQty}
                    </button>
                    {RECRUITABLE_BARRACKS_UNITS.map((u) => {
                      const hasReq = snapshot.barracksCount > 0;
                      const afford =
                        canAfford(snapshot.resources, u.cost, 1) &&
                        canAffordWeapons(snapshot.weapons, u.weaponCost, 1);
                      const wLabel = formatWeaponCost(u.weaponCost);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => onRecruitUnit(u.id, recruitQty)}
                          title={`${u.name}: ${formatCost(u.cost)}${wLabel ? ` + ${wLabel}` : ''}`}
                          className={`sh-build-btn flex min-w-[48px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border px-1 py-0.5 ${
                            hasReq && afford
                              ? 'border-emerald-400/45 bg-emerald-950/55 text-[#F8EED8] hover:border-emerald-300'
                              : 'border-white/12 bg-black/25 text-[#9B8D76]'
                          }`}
                        >
                          <IsoUnitIcon type={u.id} />
                          <span className="mt-0.5 text-[8px] font-bold leading-none sm:text-[9px]">
                            {u.shortName}
                          </span>
                          <span className="font-mono text-[7px] leading-none text-amber-200 tabular-nums">
                            {hasReq ? `${u.cost.gold ?? 0}G` : 'Barr.'}
                          </span>
                        </button>
                      );
                    })}
                    <div className="mx-0.5 w-[1px] bg-amber-500/35" />
                    {RECRUITABLE_MERC_UNITS.map((u) => {
                      const hasReq = snapshot.mercenaryCount > 0;
                      const afford = canAfford(snapshot.resources, u.cost, 1);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => onRecruitUnit(u.id, recruitQty)}
                          title={`${u.name} (Gold only)`}
                          className={`sh-build-btn flex min-w-[44px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border px-1 py-0.5 ${
                            hasReq && afford
                              ? 'border-amber-400/55 bg-amber-950/55 text-[#FDE68A]'
                              : 'border-white/12 bg-black/25 text-[#9B8D76]'
                          }`}
                        >
                          <IsoUnitIcon type={u.id} />
                          <span className="mt-0.5 text-[8px] font-bold leading-none sm:text-[9px]">
                            {u.shortName}
                          </span>
                          <span className="font-mono text-[7px] leading-none text-amber-200 tabular-nums">
                            {hasReq ? `${u.cost.gold}G` : 'Merc'}
                          </span>
                        </button>
                      );
                    })}
                    <div className="mx-0.5 w-[1px] bg-rose-500/35" />
                    {RECRUITABLE_SIEGE_UNITS.map((u) => {
                      const hasReq = snapshot.workshopCount > 0;
                      const afford = canAfford(snapshot.resources, u.cost, 1);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => onRecruitUnit(u.id, 1)}
                          title={`${u.name}: ${formatCost(u.cost)}`}
                          className={`sh-build-btn flex min-w-[46px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border px-1 py-0.5 ${
                            hasReq && afford
                              ? 'border-rose-400/45 bg-rose-950/55 text-[#F8EED8]'
                              : 'border-white/12 bg-black/25 text-[#9B8D76]'
                          }`}
                        >
                          <IsoUnitIcon type={u.id} />
                          <span className="mt-0.5 text-[8px] font-bold leading-none sm:text-[9px]">
                            {u.shortName}
                          </span>
                          <span className="font-mono text-[7px] leading-none text-slate-300 tabular-nums">
                            {hasReq ? formatCost(u.cost) : 'Guild'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE: Stone-framed Interactive Minimap + Scribe Advisor Holding Open Ledger */}
          <div className="flex shrink-0 items-end gap-1">
            <div className="sh-minimap-box sh-stone-bar overflow-hidden rounded-xl p-0.5 sm:p-1">
              <canvas
                ref={minimapRef}
                width={160}
                height={120}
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
                className="block h-[60px] w-[80px] cursor-crosshair touch-none rounded sm:h-[78px] sm:w-[104px]"
                title="Tap or drag minimap to pan camera"
              />
            </div>

            <button
              type="button"
              onClick={() => setOpenPanel((p) => (p === 'ledger' ? 'none' : 'ledger'))}
              title="Open Royal Ledger (Taxes & Food Rations)"
              className="sh-scribe-card sh-stone-bar relative flex cursor-pointer items-center gap-1 rounded-xl p-1 text-left transition-transform hover:scale-[1.02]"
            >
              {/* Hooded Scribe Advisor Avatar (hidden on compact mobile landscape) */}
              <div className="sh-scribe-avatar -ml-0.5 hidden shrink-0 self-end sm:block">
                <ScribeAdvisorSvg className="h-[68px] w-[52px]" />
              </div>

              {/* Open Aged Parchment Ledger Book */}
              <div className="sh-parchment flex overflow-hidden rounded-lg text-[#2C2014]">
                <div className="flex w-[52px] flex-col items-center justify-center border-r border-[#B59867] px-1 py-1 sm:w-[60px] sm:py-1.5">
                  <span className="font-mono text-[6.5px] font-bold uppercase tracking-wider text-[#6D5636]">
                    Pop
                  </span>
                  <div className={`flex items-center gap-0.5 ${popColor}`}>
                    <PopMoodIcon className="h-3 w-3" strokeWidth={2.2} />
                    <span className="font-serif text-sm font-extrabold leading-none tabular-nums sm:text-base">
                      {snapshot.popularity}
                    </span>
                  </div>
                  <span className="font-mono text-[6.5px] text-[#7A6240]">
                    Food×{snapshot.foodVarietyCount}
                  </span>
                </div>

                <div className="flex w-[60px] flex-col justify-center gap-0.5 px-1.5 py-1 sm:w-[70px] sm:py-1.5">
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold tabular-nums">
                    <Coins className="h-3 w-3 text-amber-700" strokeWidth={2.2} />
                    <span className="font-serif">{snapshot.resources.gold}</span>
                  </div>
                  <div className="h-[1px] bg-[#B59867]/65" />
                  <div className="flex items-center justify-between gap-1 text-[9.5px] font-bold tabular-nums">
                    <Users className="h-3 w-3 text-[#14213D]" strokeWidth={2.2} />
                    <span className="font-mono text-[8.5px]">
                      {snapshot.populationUsed}/{snapshot.populationCap}
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
