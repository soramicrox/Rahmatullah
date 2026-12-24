import {useEffect, useRef, useState} from 'react';
import {
  Anchor,
  Castle,
  Coins,
  Flag,
  Frown,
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
  type TradeResource,
  type UnitType,
  type WeaponType,
} from './isoData';
import {ExtremePowerIcon, IsoBuildingIcon, IsoUnitIcon} from './IsoMiniIcon';

interface IsoGameHUDProps {
  snapshot: IsoHudSnapshot;
  onBindMinimap: (canvas: HTMLCanvasElement | null) => void;
  onJumpMinimap: (normX: number, normY: number) => void;
  onSelectBuild: (type: BuildingType | null) => void;
  onSelectPower: (id: ExtremePowerId | null) => void;
  onRecruitUnit: (type: UnitType, qty: 1 | 5) => void;
  onSetStance: (stance: CommandStance) => void;
  onSelectAllArmy: () => void;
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
  onSelectPower,
  onRecruitUnit,
  onSetStance,
  onSelectAllArmy,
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
      ? 'text-emerald-700'
      : snapshot.popularity >= 50
        ? 'text-amber-700'
        : 'text-rose-700';
  const PopMoodIcon =
    snapshot.popularity >= 75 ? Smile : snapshot.popularity >= 50 ? Meh : Frown;

  const curTax = getTaxRateById(snapshot.taxRate);
  const curRation = getRationLevelById(snapshot.rationLevel);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-1.5 sm:p-2.5">
      {/* TOP BAR: Compact Stone Strip — Resources, Outposts, Peace Time, Keep HP, Zoom, Menu */}
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-[#8A7452]/75 bg-[#2C241B]/94 px-2.5 py-1 text-[11px] text-[#F7EBD2] shadow-[0_4px_16px_rgba(0,0,0,0.45)] backdrop-blur-sm sm:gap-3 sm:px-3">
            <div className="flex items-center gap-1" title="Wood">
              <Trees className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.wood}</span>
            </div>
            <div className="flex items-center gap-1" title="Stone">
              <Mountain className="h-3.5 w-3.5 text-slate-300" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.stone}</span>
            </div>
            <div className="flex items-center gap-1" title="Iron Ore">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-400 ring-1 ring-slate-900" />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.iron}</span>
            </div>
            <div className="flex items-center gap-1" title={`Food (Apples ${snapshot.appleStock} / Bread ${snapshot.breadStock})`}>
              <Wheat className="h-3.5 w-3.5 text-amber-300" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.food}</span>
            </div>
            <div className="hidden items-center gap-1 border-l border-white/15 pl-2 sm:flex" title="Outposts Controlled">
              <Flag className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
              <span className="font-mono text-[10.5px] font-bold tabular-nums">
                {snapshot.outpostsOwned}/{snapshot.outpostsTotal}
              </span>
            </div>
            {snapshot.peaceTimeRemaining > 0 && (
              <div className="flex items-center gap-1 rounded bg-sky-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-200 ring-1 ring-sky-300/45 tabular-nums">
                <Shield className="h-3 w-3" strokeWidth={2} />
                <span>Peace {formatDuration(snapshot.peaceTimeRemaining)}</span>
              </div>
            )}
            <div className="hidden items-center gap-1 border-l border-white/15 pl-2 font-mono text-[10px] text-slate-200 tabular-nums md:flex">
              <Castle className="h-3 w-3 text-[#F5A623]" strokeWidth={2} />
              <span>{formatDuration(snapshot.elapsedSeconds)}</span>
              {snapshot.slots.filter((s) => s.alive).map((s) => (
                <span
                  key={s.slotIndex}
                  className="inline-flex items-center gap-1 rounded bg-black/35 px-1.5 py-0.5 text-[9.5px]"
                  title={`${s.name} (Team ${s.team}): ${s.keepHp} HP`}
                >
                  <span className="h-2 w-2 rounded-full" style={{backgroundColor: s.bannerHex}} />
                  <span>{Math.round((s.keepHp / s.keepMaxHp) * 100)}%</span>
                </span>
              ))}
            </div>
          </div>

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

        {/* Transient Build / Power Notice */}
        <div className="flex flex-col items-center gap-1">
          {activeBuild && (
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-[#F5A623]/75 bg-[#2C241B]/95 px-3 py-1 text-[11px] text-[#FAF0D7] shadow-lg">
              <span>
                <strong className="text-[#F5A623]">
                  {activeBuild.id === 'wall' ? 'Drag map:' : 'Tap map:'}
                </strong>{' '}
                {activeBuild.name} ({activeBuild.bonusHint})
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
          {activePower && (
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-sky-400/75 bg-[#0F1E36]/95 px-3 py-1 text-[11px] text-sky-100 shadow-lg">
              <Zap className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2.2} />
              <span>
                <strong>Tap target:</strong> {activePower.name} ({activePower.summary})
              </span>
              <button
                type="button"
                onClick={() => onSelectPower(null)}
                className="cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold hover:bg-white/25"
              >
                Cancel
              </button>
            </div>
          )}
          {snapshot.incomingWaveBanner && (
            <div className="inline-flex animate-pulse items-center gap-1.5 rounded-lg border border-rose-400/85 bg-rose-950/92 px-3 py-1 text-[11px] font-bold text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.45)]">
              <Swords className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2.2} />
              <span>{snapshot.incomingWaveBanner}</span>
            </div>
          )}
          {snapshot.placementNotice && (
            <div className="rounded-md border border-[#8A7452]/65 bg-[#2C241B]/92 px-2.5 py-0.5 text-[11px] font-medium text-[#FAF0D7] shadow">
              {snapshot.placementNotice}
            </div>
          )}
        </div>
      </div>

      {/* LEFT-SIDE TACTICAL AID POWER BAR (Stronghold Crusader Extreme Signature!) */}
      <div className="pointer-events-auto my-auto flex flex-col items-start gap-1.5 self-start">
        <div className="flex flex-col items-center gap-1 rounded-xl border border-[#8A7452]/80 bg-[#2C241B]/92 p-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.5)]">
          <div className="flex items-center gap-1 font-mono text-[9px] font-extrabold text-[#F5A623] tabular-nums">
            <Zap className="h-3 w-3" strokeWidth={2.4} />
            <span>{snapshot.powerCharge}%</span>
          </div>
          <div className="h-1.5 w-11 overflow-hidden rounded-full bg-black/50">
            <div
              className="h-full bg-gradient-to-r from-[#F59E0B] to-[#FDE047] transition-all"
              style={{width: `${snapshot.powerCharge}%`}}
            />
          </div>
          <div className="mt-0.5 flex flex-col gap-1">
            {EXTREME_POWERS.map((pw) => {
              const ready = snapshot.powerCharge >= pw.cost;
              const selected = snapshot.activePower === pw.id;
              return (
                <button
                  key={pw.id}
                  type="button"
                  onClick={() => onSelectPower(pw.id)}
                  title={`${pw.name} (${pw.cost}%): ${pw.summary}`}
                  className={`flex h-9 w-11 cursor-pointer flex-col items-center justify-center rounded-lg border text-[8.5px] font-bold leading-none transition-all ${
                    selected
                      ? 'border-[#FDE047] bg-[#F5A623] text-[#1A130B] shadow-[0_0_12px_rgba(245,166,35,0.6)]'
                      : ready
                        ? 'border-[#C99A4E]/65 bg-[#3D3124] text-[#FAF0D7] hover:border-[#F5A623] hover:bg-[#4F3F2E]'
                        : 'border-white/10 bg-black/35 text-slate-500'
                  }`}
                >
                  <ExtremePowerIcon id={pw.id} />
                  <span className="mt-0.5 font-mono text-[7.5px]">{pw.cost}%</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Popovers + Army Strip + Stone Dock + Minimap + Royal Ledger */}
      <div
        className="pointer-events-auto flex flex-col gap-1.5"
        style={{paddingBottom: 'env(safe-area-inset-bottom, 0px)'}}
      >
        {/* Contextual Popovers: Marketplace / Royal Ledger Tax & Rations */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          {/* Army Selection & Stance Pill */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#8A7452]/70 bg-[#2C241B]/92 px-2 py-1 text-[10px] text-[#F7EBD2] shadow-lg">
            <button
              type="button"
              onClick={onSelectAllArmy}
              className="cursor-pointer rounded-md bg-[#F5A623]/20 px-2 py-1 font-bold text-[#F5A623] hover:bg-[#F5A623]/35"
            >
              All ({snapshot.playerUnits})
            </button>
            {snapshot.selectedUnitCount > 0 && (
              <span className="font-mono text-[9.5px] text-amber-200 tabular-nums">
                Sel:{snapshot.selectedUnitCount}
              </span>
            )}
            <span className="text-white/20">|</span>
            <button
              type="button"
              onClick={() => onSetStance('attack')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 font-bold transition-colors ${
                snapshot.stance === 'attack'
                  ? 'bg-[#F5A623] text-[#23190F]'
                  : 'bg-white/8 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Swords className="h-3 w-3" strokeWidth={2} />
              <span>Attack</span>
            </button>
            <button
              type="button"
              onClick={() => onSetStance('defend')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 font-bold transition-colors ${
                snapshot.stance === 'defend'
                  ? 'bg-sky-500/35 text-sky-100 ring-1 ring-sky-300/60'
                  : 'bg-white/8 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Shield className="h-3 w-3" strokeWidth={2} />
              <span>Defend</span>
            </button>
            <button
              type="button"
              onClick={() => onSetStance('stand')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 font-bold transition-colors ${
                snapshot.stance === 'stand'
                  ? 'bg-emerald-500/35 text-emerald-100 ring-1 ring-emerald-300/60'
                  : 'bg-white/8 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Anchor className="h-3 w-3" strokeWidth={2} />
              <span>Stand</span>
            </button>
          </div>

          {/* Marketplace Trade Popover (Resources + Weapons) */}
          {openPanel === 'market' && (
            <div className="w-full max-w-md rounded-xl border-2 border-[#C99A4E]/80 bg-[#2C241B]/97 p-2.5 text-[#F7EBD2] shadow-2xl">
              <div className="mb-1.5 flex items-center justify-between border-b border-white/15 pb-1">
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#F5A623]">
                  <Store className="h-3.5 w-3.5" strokeWidth={2} />
                  Marketplace Trade {snapshot.marketplaceCount === 0 && '(Build Market!)'}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenPanel('none')}
                  className="cursor-pointer rounded p-0.5 text-slate-300 hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {TRADE_RESOURCES.map((tr) => {
                  const p = MARKET_PRICES[tr.id];
                  return (
                    <div
                      key={tr.id}
                      className="flex flex-col gap-1 rounded-lg border border-white/12 bg-black/25 p-1.5 text-[10px]"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className={tr.color}>{tr.label}</span>
                        <span className="font-mono text-[9.5px] text-slate-300 tabular-nums">
                          {snapshot.resources[tr.id]}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => onTradeResource(tr.id, 'buy')}
                          className="flex-1 cursor-pointer rounded bg-emerald-700/70 px-1 py-0.5 font-mono text-[9.5px] font-bold text-white hover:bg-emerald-600"
                        >
                          Buy {p.buy}G
                        </button>
                        <button
                          type="button"
                          onClick={() => onTradeResource(tr.id, 'sell')}
                          className="flex-1 cursor-pointer rounded bg-amber-700/70 px-1 py-0.5 font-mono text-[9.5px] font-bold text-white hover:bg-amber-600"
                        >
                          +{p.sell}G
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 border-t border-white/12 pt-1.5">
                <div className="mb-1 flex items-center justify-between font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#E6C98C]">
                  <span>Armory Weapons (1 unit)</span>
                  <span>Stock in Armory</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {TRADE_WEAPONS.map((tw) => {
                    const p = MARKET_WEAPON_PRICES[tw.id];
                    return (
                      <div
                        key={tw.id}
                        className="flex flex-col gap-1 rounded-lg border border-[#C99A4E]/30 bg-black/30 p-1.5 text-[9.5px]"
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
                            className="flex-1 cursor-pointer rounded bg-emerald-700/75 px-1 py-0.5 font-mono text-[8.5px] font-bold text-white hover:bg-emerald-600"
                          >
                            {p.buy}G
                          </button>
                          <button
                            type="button"
                            onClick={() => onTradeWeapon(tw.id, 'sell')}
                            className="flex-1 cursor-pointer rounded bg-amber-700/75 px-1 py-0.5 font-mono text-[8.5px] font-bold text-white hover:bg-amber-600"
                          >
                            +{p.sell}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Scribe's Royal Ledger Popover (Taxes + Rations + Popularity Breakdown) */}
          {openPanel === 'ledger' && (
            <div className="w-full max-w-sm rounded-xl border-2 border-[#C99A4E]/80 bg-gradient-to-br from-[#F7EED4] to-[#E8D5AD] p-2.5 text-[#2C2014] shadow-2xl">
              <div className="mb-1.5 flex items-center justify-between border-b border-[#BDA67E] pb-1">
                <span className="flex items-center gap-1.5 font-serif text-xs font-extrabold">
                  <ScrollText className="h-3.5 w-3.5 text-[#8C5B1A]" strokeWidth={2.2} />
                  Scribe&apos;s Royal Ledger
                </span>
                <button
                  type="button"
                  onClick={() => setOpenPanel('none')}
                  className="cursor-pointer rounded p-0.5 text-[#5C4426] hover:bg-black/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mb-2 flex items-center justify-between rounded-lg bg-[#2C2014]/8 px-2 py-1 text-[10px] font-mono">
                <span>Pop Target: <strong>{snapshot.popularityTarget}</strong></span>
                <span>Tax: <strong>{curTax.popularityDelta >= 0 ? `+${curTax.popularityDelta}` : curTax.popularityDelta}</strong></span>
                <span>Food: <strong>{curRation.popularityDelta >= 0 ? `+${curRation.popularityDelta}` : curRation.popularityDelta}</strong></span>
                <span>Shrine: <strong>+{snapshot.sanctuaryBonus}</strong></span>
              </div>

              <div className="space-y-1.5">
                <div>
                  <div className="mb-0.5 flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-[#6D5636]">
                    <span>Food Rations</span>
                    <span>Variety ×{snapshot.foodVarietyCount}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {RATION_LEVELS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onSetRationLevel(r.id)}
                        className={`cursor-pointer rounded border px-1.5 py-1 text-[10px] font-bold transition-all ${
                          snapshot.rationLevel === r.id
                            ? 'border-[#8C5B1A] bg-[#2C2014] text-[#FDE68A]'
                            : 'border-[#BDA67E] bg-white/55 text-[#3B2A1A] hover:bg-white/90'
                        }`}
                      >
                        {r.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-0.5 flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-[#6D5636]">
                    <span>Tax Rate</span>
                    <span className="font-mono text-amber-800">+{snapshot.taxGoldRate}G / cycle</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {TAX_RATES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSetTaxRate(t.id)}
                        className={`cursor-pointer rounded border px-1 py-1 text-[10px] font-bold transition-all ${
                          snapshot.taxRate === t.id
                            ? 'border-[#8C5B1A] bg-[#2C2014] text-[#FDE68A]'
                            : 'border-[#BDA67E] bg-white/55 text-[#3B2A1A] hover:bg-white/90'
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

        {/* MAIN BOTTOM DOCK */}
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
          {/* LEFT-CENTER: Castle Stone Tabs & Build/Troop Tray */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border-2 border-[#7A6547] bg-gradient-to-b from-[#45382B]/96 to-[#2B2219]/98 shadow-[0_8px_28px_rgba(0,0,0,0.55)]">
            <div className="flex items-center justify-between gap-1 border-b border-[#8F7854]/45 bg-[#241C14]/82 px-1.5 py-1">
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

              <div className="flex shrink-0 items-center gap-1">
                {snapshot.trainingCount > 0 && (
                  <span className="mr-1 hidden font-mono text-[10px] text-amber-300 tabular-nums md:inline">
                    {snapshot.trainingLabel} ({snapshot.trainingCount})
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setOpenPanel((p) => (p === 'market' ? 'none' : 'market'))}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                    openPanel === 'market'
                      ? 'bg-[#F5A623] text-[#23190F]'
                      : 'bg-white/10 text-[#F7EBD2] hover:bg-white/20'
                  }`}
                >
                  <Store className="h-3 w-3" strokeWidth={2} />
                  <span>Market</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpenPanel((p) => (p === 'ledger' ? 'none' : 'ledger'))}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                    openPanel === 'ledger'
                      ? 'bg-[#F5A623] text-[#23190F]'
                      : 'bg-white/10 text-[#F7EBD2] hover:bg-white/20'
                  }`}
                >
                  <ScrollText className="h-3 w-3" strokeWidth={2} />
                  <span>Tax</span>
                </button>
              </div>
            </div>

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
                    className={`flex min-w-[58px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg border px-1.5 py-1 transition-all sm:min-w-[64px] ${
                      isSelected
                        ? 'border-[#F5A623] bg-[#F5A623] text-[#241A10] shadow-[0_0_12px_rgba(245,166,35,0.45)]'
                        : afford
                          ? 'border-[#7D6A4C]/70 bg-[#F2E5C7]/12 text-[#F8EED8] hover:border-[#F5A623]/70 hover:bg-[#F2E5C7]/22'
                          : 'border-white/10 bg-black/20 text-[#9B8D76]'
                    }`}
                  >
                    <IsoBuildingIcon type={bld.id} />
                    <span className="mt-0.5 text-[9px] font-bold leading-none sm:text-[10px]">
                      {bld.shortName}
                    </span>
                    <span
                      className={`mt-0.5 font-mono text-[8px] leading-none tabular-nums ${
                        isSelected ? 'font-semibold text-[#241A10]' : 'text-[#D6C4A1]'
                      }`}
                    >
                      {formatCost(bld.cost)}
                    </span>
                  </button>
                );
              })}

              {/* Armory Tab: Live Weapon Stock Counters */}
              {category === 'armory' && (
                <div className="flex shrink-0 items-center gap-1.5 border-l border-[#8F7854]/45 pl-2 text-[10px] text-[#F7EBD2]">
                  {TRADE_WEAPONS.map((tw) => (
                    <div
                      key={tw.id}
                      className="flex flex-col items-center justify-center rounded-lg border border-[#C99A4E]/40 bg-black/30 px-2 py-1"
                    >
                      <span className={`text-[8.5px] font-bold uppercase ${tw.color}`}>
                        {tw.label}
                      </span>
                      <span className="font-mono text-xs font-extrabold tabular-nums">
                        {snapshot.weapons[tw.id]}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Military Tab: Barracks Troops (Gold + Armory), Gold-Only Mercenaries & Engineer's Guild */}
              {category === 'military' && (
                <div className="flex shrink-0 items-stretch gap-1 border-l border-[#8F7854]/45 pl-1.5">
                  <button
                    type="button"
                    onClick={() => setRecruitQty((q) => (q === 1 ? 5 : 1))}
                    className="flex min-w-[32px] cursor-pointer flex-col items-center justify-center rounded-lg border border-[#F5A623]/55 bg-[#F5A623]/18 px-1 font-mono text-[10px] font-extrabold text-[#F5A623] hover:bg-[#F5A623]/30"
                    title="Toggle recruit batch quantity"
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
                        className={`flex min-w-[54px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-1 transition-all ${
                          hasReq && afford
                            ? 'border-emerald-400/45 bg-emerald-950/55 text-[#F8EED8] hover:border-emerald-300'
                            : 'border-white/12 bg-black/25 text-[#9B8D76]'
                        }`}
                      >
                        <IsoUnitIcon type={u.id} />
                        <span className="mt-0.5 text-[9px] font-bold leading-none">{u.shortName}</span>
                        <span className="mt-0.5 font-mono text-[7.5px] leading-none text-[#CBD5E1] tabular-nums">
                          {hasReq ? `${u.cost.gold ?? 0}G` : 'Barr.'}
                        </span>
                        {hasReq && wLabel && (
                          <span className="mt-0.5 font-mono text-[7px] leading-none text-amber-200/90 tabular-nums">
                            {wLabel}
                          </span>
                        )}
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
                        title={`${u.name} (Gold only · Instant hire)`}
                        className={`flex min-w-[48px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-1 transition-all ${
                          hasReq && afford
                            ? 'border-amber-400/55 bg-amber-950/55 text-[#FDE68A] hover:border-amber-300'
                            : 'border-white/12 bg-black/25 text-[#9B8D76]'
                        }`}
                      >
                        <IsoUnitIcon type={u.id} />
                        <span className="mt-0.5 text-[9px] font-bold leading-none">{u.shortName}</span>
                        <span className="mt-0.5 font-mono text-[7.5px] leading-none text-amber-200 tabular-nums">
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
                        title={`${u.name} (Engineer's Guild): ${formatCost(u.cost)}`}
                        className={`flex min-w-[54px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-1 transition-all ${
                          hasReq && afford
                            ? 'border-rose-400/45 bg-rose-950/55 text-[#F8EED8] hover:border-rose-300'
                            : 'border-white/12 bg-black/25 text-[#9B8D76]'
                        }`}
                      >
                        <IsoUnitIcon type={u.id} />
                        <span className="mt-0.5 text-[9px] font-bold leading-none">{u.shortName}</span>
                        <span className="mt-0.5 font-mono text-[7.5px] leading-none text-slate-300 tabular-nums">
                          {hasReq ? formatCost(u.cost) : 'Guild'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDE: Interactive Minimap + Clickable Royal Ledger Book */}
          <div className="flex shrink-0 items-end justify-end gap-1.5">
            <div className="overflow-hidden rounded-xl border-2 border-[#7A6547] bg-[#241C14] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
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
                className="block h-[66px] w-[88px] cursor-crosshair touch-none rounded-md sm:h-[78px] sm:w-[104px]"
                title="Tap or drag minimap to jump across the 64×64 map"
              />
            </div>

            <button
              type="button"
              onClick={() => setOpenPanel((p) => (p === 'ledger' ? 'none' : 'ledger'))}
              title="Open Scribe's Royal Ledger (Taxes & Food Rations)"
              className="flex cursor-pointer overflow-hidden rounded-xl border-2 border-[#7A6547] bg-[#3B2A1A] p-0.5 text-left shadow-[0_8px_24px_rgba(0,0,0,0.55)] transition-transform hover:scale-[1.02]"
            >
              <div className="flex w-[64px] flex-col items-center justify-center rounded-l-lg border-r border-[#BDA67E] bg-gradient-to-br from-[#F7EED4] to-[#E8D6AF] px-1.5 py-1.5 text-[#2C2014] sm:w-[74px] sm:py-2">
                <span className="font-mono text-[7px] font-bold uppercase tracking-wider text-[#6D5636]">
                  Popular
                </span>
                <div className={`mt-0.5 flex items-center gap-0.5 ${popColor}`}>
                  <PopMoodIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
                  <span className="font-serif text-base font-extrabold leading-none tabular-nums sm:text-lg">
                    {snapshot.popularity}
                  </span>
                </div>
                <span className="mt-0.5 font-mono text-[7px] text-[#7A6240]">
                  Food ×{snapshot.foodVarietyCount}
                </span>
              </div>

              <div className="flex w-[74px] flex-col justify-center gap-1 rounded-r-lg bg-gradient-to-bl from-[#F7EED4] to-[#E6D3AA] px-2 py-1.5 text-[#2C2014] sm:w-[86px] sm:py-2">
                <div className="flex items-center justify-between gap-1 text-[11px] font-bold tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-amber-600" strokeWidth={2.2} />
                  <span className="font-serif">{snapshot.resources.gold}</span>
                </div>
                <div className="h-[1px] bg-[#BDA67E]/60" />
                <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold tabular-nums">
                  <Users className="h-3.5 w-3.5 text-[#14213D]" strokeWidth={2.2} />
                  <span className="font-mono text-[9.5px]">
                    {snapshot.populationUsed}/{snapshot.populationCap}
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
