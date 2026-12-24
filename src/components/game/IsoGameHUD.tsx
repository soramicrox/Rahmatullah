import {useEffect, useRef, useState} from 'react';
import {
  Castle,
  Coins,
  Crosshair,
  Flag,
  Frown,
  Hammer,
  HelpCircle,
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
  type GameSpeed,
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

export type HudOverlayPanel = 'none' | 'market' | 'ledger' | 'help';

interface IsoGameHUDProps {
  snapshot: IsoHudSnapshot;
  openPanel: HudOverlayPanel;
  onChangeOpenPanel: (panel: HudOverlayPanel) => void;
  category: BuildCategory;
  onChangeCategory: (cat: BuildCategory) => void;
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
  onSetGameSpeed: (speed: GameSpeed) => void;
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
  openPanel,
  onChangeOpenPanel,
  category,
  onChangeCategory,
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
  onSetGameSpeed,
  onToggleMute,
  onRequestExit,
}: IsoGameHUDProps) {
  const [recruitQty, setRecruitQty] = useState<1 | 5>(1);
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

  const togglePanel = (target: Exclude<HudOverlayPanel, 'none'>) => {
    onChangeOpenPanel(openPanel === target ? 'none' : target);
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
      className="pointer-events-none fixed inset-0 z-20 flex h-dvh w-screen max-w-full flex-col justify-between overflow-hidden px-1 py-1 sm:p-2"
      style={{
        paddingLeft: 'max(0.25rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.25rem, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(0.2rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(0.2rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* TOP BAR: Compact Icon-First Stone Strip (28px on mobile landscape) */}
      <div className="flex w-full max-w-full flex-col gap-0.5 overflow-hidden">
        <div className="flex w-full items-center justify-between gap-1">
          <div className="sh-top-bar sh-stone-bar pointer-events-auto flex min-w-0 items-center gap-2 overflow-x-auto rounded-lg px-2 py-0.5 text-[10.5px] text-[#F7EBD2] sm:gap-3 sm:px-3 sm:py-1 sm:text-[11px]">
            <div className="flex shrink-0 items-center gap-0.5" title="Wood">
              <Trees className="h-3 w-3 text-emerald-400 sm:h-3.5 sm:w-3.5" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.wood}</span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5" title="Stone">
              <Mountain className="h-3 w-3 text-slate-300 sm:h-3.5 sm:w-3.5" strokeWidth={2} />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.stone}</span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5" title="Iron Ore">
              <span className="inline-block h-2 w-2 rounded-sm bg-sky-400 ring-1 ring-slate-900 sm:h-2.5 sm:w-2.5" />
              <span className="font-mono font-bold tabular-nums">{snapshot.resources.iron}</span>
            </div>
            <div
              className="flex shrink-0 items-center gap-0.5"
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
              <div className="flex shrink-0 items-center gap-0.5 rounded bg-sky-500/25 px-1 py-0.5 font-mono text-[9px] font-bold text-sky-200 ring-1 ring-sky-300/45 tabular-nums">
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
              onClick={() => {
                const speeds: GameSpeed[] = [0.5, 1, 1.5, 2];
                const idx = speeds.indexOf(snapshot.gameSpeed);
                onSetGameSpeed(speeds[(idx + 1) % speeds.length]);
              }}
              aria-label="Game speed"
              title="Toggle Game Speed (0.5x / 1x / 1.5x / 2x)"
              className="sh-stone-bar inline-flex h-7 cursor-pointer items-center justify-center rounded-md px-1.5 font-mono text-[9.5px] font-black text-[#F5A623] hover:border-[#F5A623] sm:h-8 sm:px-2 sm:text-[10.5px]"
            >
              {snapshot.gameSpeed}×
            </button>
            <button
              type="button"
              onClick={() => togglePanel('help')}
              aria-label="Controls help"
              title="PC & Mobile Controls"
              className={`sh-stone-bar inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#FDE68A] hover:border-[#F5A623] sm:h-8 sm:w-8 ${
                openPanel === 'help' ? 'ring-1 ring-[#F5A623]' : ''
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={() => onZoom(-0.14)}
              aria-label="Zoom out"
              className="sh-stone-bar hidden h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#F7EBD2] hover:border-[#F5A623] sm:inline-flex sm:h-8 sm:w-8"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={() => onZoom(0.14)}
              aria-label="Zoom in"
              className="sh-stone-bar hidden h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#F7EBD2] hover:border-[#F5A623] sm:inline-flex sm:h-8 sm:w-8"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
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
              className="sh-parchment inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[10px] font-extrabold text-[#2C2115] hover:brightness-105 sm:h-8 sm:px-2.5 sm:text-[11px]"
            >
              <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.4} />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>

        {/* Transient Build / Tool / Power / Wave Notice */}
        <div className="flex flex-col items-center gap-0.5">
          {activeBuild && (
            <div className="pointer-events-auto inline-flex max-w-[calc(100vw-24px)] items-center gap-1.5 truncate rounded-md border border-[#F5A623]/80 bg-[#2C241B]/95 px-2 py-0.5 text-[9.5px] text-[#FAF0D7] shadow-lg sm:text-[11px]">
              <span className="truncate">
                <strong className="text-[#F5A623]">
                  {activeBuild.id === 'wall' ? 'Drag/2xTap:' : 'Place:'}
                </strong>{' '}
                {activeBuild.name}
              </span>
              <button
                type="button"
                onClick={() => onSelectBuild(null)}
                className="shrink-0 cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold hover:bg-white/25"
              >
                Cancel
              </button>
            </div>
          )}
          {snapshot.toolMode !== 'none' && (
            <div
              className={`pointer-events-auto inline-flex max-w-[calc(100vw-24px)] items-center gap-1.5 rounded-md border px-2 py-0.5 text-[9.5px] font-bold shadow-lg ${
                snapshot.toolMode === 'repair'
                  ? 'border-sky-400/80 bg-[#0F2438]/95 text-sky-100'
                  : 'border-rose-400/80 bg-rose-950/95 text-rose-100'
              }`}
            >
              <span className="truncate">
                {snapshot.toolMode === 'repair'
                  ? 'Repair: Tap damaged building'
                  : 'Demolish: Tap building (50% refund)'}
              </span>
              <button
                type="button"
                onClick={() => onSetToolMode('none')}
                className="shrink-0 cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[9px] hover:bg-white/25"
              >
                Done
              </button>
            </div>
          )}
          {activePower && (
            <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-sky-400/75 bg-[#0F1E36]/95 px-2 py-0.5 text-[9.5px] text-sky-100 shadow-lg sm:text-[11px]">
              <Zap className="h-3 w-3 text-[#F5A623]" strokeWidth={2.2} />
              <span>
                <strong>Target:</strong> {activePower.name}
              </span>
              <button
                type="button"
                onClick={() => onSelectPower(null)}
                className="cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold hover:bg-white/25"
              >
                Cancel
              </button>
            </div>
          )}
          {snapshot.incomingWaveBanner && (
            <div className="inline-flex animate-pulse items-center gap-1 rounded-md border border-rose-400/85 bg-rose-950/92 px-2 py-0.5 text-[9.5px] font-bold text-rose-100 shadow-lg">
              <Swords className="h-3 w-3 text-[#F5A623]" strokeWidth={2.2} />
              <span>{snapshot.incomingWaveBanner}</span>
            </div>
          )}
          {snapshot.placementNotice && !activeBuild && !activePower && snapshot.toolMode === 'none' && (
            <div className="max-w-[calc(100vw-24px)] truncate rounded border border-[#8A7452]/70 bg-[#2C241B]/90 px-2 py-0.5 text-[9.5px] font-medium text-[#FAF0D7] shadow">
              {snapshot.placementNotice}
            </div>
          )}
        </div>
      </div>

      {/* LEFT-SIDE EXTREME POWER RAIL (max 34px wide on mobile landscape) */}
      <div className="pointer-events-auto my-auto flex flex-col items-start self-start">
        <div className="sh-power-rail sh-stone-bar flex flex-col items-center gap-0.5 rounded-lg p-1">
          <div className="flex items-center gap-0.5 font-mono text-[8px] font-extrabold text-[#F5A623] tabular-nums">
            <Zap className="h-2.5 w-2.5 shrink-0" strokeWidth={2.4} />
            <span>{snapshot.powerCharge}</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-black/55">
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
                  className={`sh-power-btn flex h-8 w-8 cursor-pointer flex-col items-center justify-center rounded border text-[7px] font-bold leading-none transition-all sm:h-9 sm:w-9 ${
                    selected
                      ? 'border-[#FDE047] bg-[#F5A623] text-[#1A130B] shadow-[0_0_8px_rgba(245,166,35,0.6)]'
                      : ready
                        ? 'border-[#C99A4E]/65 bg-[#3D3124] text-[#FAF0D7] hover:border-[#F5A623]'
                        : 'border-white/10 bg-black/35 text-slate-500'
                  }`}
                >
                  <ExtremePowerIcon id={pw.id} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* CONTROLS HELP CHEAT-SHEET POPOVER */}
      {openPanel === 'help' && (
        <div className="pointer-events-auto fixed top-10 right-2 z-40 max-h-[calc(100dvh-16px)] w-[min(320px,calc(100vw-16px))] overflow-y-auto rounded-xl border-2 border-[#C99A4E] bg-[#1D160F]/97 p-2.5 text-[10.5px] leading-snug text-[#F7EBD2] shadow-2xl">
          <div className="mb-1 flex items-center justify-between border-b border-white/15 pb-1">
            <span className="font-serif text-xs font-extrabold text-[#F5A623]">
              PC &amp; Mobile Controls
            </span>
            <button
              type="button"
              onClick={() => onChangeOpenPanel('none')}
              className="cursor-pointer rounded p-0.5 text-slate-300 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1 text-[10px]">
            <p><strong className="text-[#FDE68A]">PC Left-Click / Drag:</strong> Box select, place buildings/walls, move, attack, climb towers, or open Keep/Barracks/Market.</p>
            <p><strong className="text-[#FDE68A]">PC Right-Click / Esc:</strong> Universal Cancel (stops build/tool/power, closes panel, or deselects troops).</p>
            <p><strong className="text-[#FDE68A]">PC Camera:</strong> WASD / Arrows, Middle-Drag, Wheel Zoom, <kbd className="rounded bg-white/15 px-1">Space</kbd> center Keep.</p>
            <p><strong className="text-[#86EFAC]">Touch:</strong> 1-Finger Drag Pan · 2-Finger Pinch Zoom · Quick Double-Tap = Cancel · <strong>Hold (0.25s) + Drag</strong> = Box Select / Wall Drag.</p>
          </div>
        </div>
      )}

      {/* BOTTOM SECTION: Popovers + Quick Chips + Strict Overflow-Free Bottom Dock */}
      <div className="pointer-events-auto flex w-full max-w-full flex-col gap-0.5 overflow-hidden">
        {/* Contextual Row: Quick Unit Selection Chips + Popovers */}
        <div className="flex w-full max-w-full flex-wrap items-end justify-between gap-1">
          <div className="sh-stone-bar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg px-1.5 py-0.5 text-[9px] text-[#F7EBD2] sm:gap-1 sm:px-2 sm:py-1 sm:text-[10px]">
            <button
              type="button"
              onClick={onSelectNearby}
              className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 font-bold text-emerald-200 hover:bg-emerald-500/35"
              title="Select soldiers near screen center"
            >
              <Crosshair className="h-2.5 w-2.5" strokeWidth={2.2} />
              <span>Near</span>
            </button>
            <button
              type="button"
              onClick={onSelectArchers}
              className="shrink-0 cursor-pointer rounded bg-amber-500/20 px-1.5 py-0.5 font-bold text-amber-200 hover:bg-amber-500/35"
              title="Select all archers & ranged units"
            >
              Arch({snapshot.archerCount})
            </button>
            <button
              type="button"
              onClick={onSelectAllArmy}
              className="shrink-0 cursor-pointer rounded bg-[#F5A623]/25 px-1.5 py-0.5 font-bold text-[#F5A623] hover:bg-[#F5A623]/40"
              title="Select entire army"
            >
              All({snapshot.playerUnits})
            </button>
            {snapshot.selectedUnitCount > 0 && (
              <span className="shrink-0 rounded bg-emerald-900/75 px-1 font-mono text-[8.5px] font-bold text-emerald-300 tabular-nums">
                {snapshot.selectedUnitCount}
              </span>
            )}
            <span className="text-white/20">|</span>
            <button
              type="button"
              onClick={() => onSetStance('defend')}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 font-bold transition-colors ${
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
              className={`inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 font-bold transition-colors ${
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
            <div className="sh-stone-bar max-h-[calc(100dvh-110px)] w-full max-w-[min(430px,calc(100vw-16px))] overflow-y-auto rounded-xl p-2 text-[#F7EBD2]">
              <div className="mb-1 flex items-center justify-between border-b border-white/15 pb-1">
                <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-[#F5A623]">
                  <Store className="h-3 w-3" strokeWidth={2} />
                  Marketplace {snapshot.marketplaceCount === 0 && '(Build Market!)'}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeOpenPanel('none')}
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

          {/* Scribe's Royal Ledger Popover */}
          {openPanel === 'ledger' && (
            <div className="sh-parchment max-h-[calc(100dvh-110px)] w-full max-w-[min(320px,calc(100vw-16px))] overflow-y-auto rounded-xl p-2 text-[#2C2014] shadow-2xl">
              <div className="mb-1 flex items-center justify-between border-b border-[#A88C5F] pb-1">
                <span className="flex items-center gap-1 font-serif text-xs font-extrabold">
                  <ScrollText className="h-3.5 w-3.5 text-[#8C5B1A]" strokeWidth={2.2} />
                  Royal Ledger
                </span>
                <button
                  type="button"
                  onClick={() => onChangeOpenPanel('none')}
                  className="cursor-pointer rounded p-0.5 text-[#5C4426] hover:bg-black/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mb-1 flex items-center justify-between rounded bg-[#2C2014]/10 px-2 py-0.5 font-mono text-[9px]">
                <span>Tgt <strong>{snapshot.popularityTarget}</strong></span>
                <span>Tax <strong>{curTax.popularityDelta >= 0 ? `+${curTax.popularityDelta}` : curTax.popularityDelta}</strong></span>
                <span>Food <strong>{curRation.popularityDelta >= 0 ? `+${curRation.popularityDelta}` : curRation.popularityDelta}</strong></span>
                <span>+{snapshot.sanctuaryBonus}</span>
              </div>
              <div className="space-y-1">
                <div>
                  <div className="mb-0.5 flex items-center justify-between text-[8.5px] font-bold uppercase text-[#6D5636]">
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
                  <div className="mb-0.5 flex items-center justify-between text-[8.5px] font-bold uppercase text-[#6D5636]">
                    <span>Tax Rate</span>
                    <span className="font-mono text-amber-900">+{snapshot.taxGoldRate}G</span>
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

        {/* STRICT HORIZONTAL FLEX BOTTOM DOCK (ZERO OVERFLOW EVEN AT 640×360!) */}
        <div className="sh-bottom-dock flex w-full max-w-full flex-nowrap items-end gap-1 overflow-hidden">
          {/* 1. LEFT TOOL STRIP (shrink-0) */}
          <div className="sh-tool-strip sh-stone-bar flex h-full shrink-0 flex-col justify-center gap-0.5 rounded-lg p-0.5 sm:gap-1 sm:p-1">
            <button
              type="button"
              onClick={() => onSetToolMode('repair')}
              title="Repair damaged friendly building"
              className={`sh-tool-btn flex h-7 w-7 cursor-pointer items-center justify-center rounded border transition-colors ${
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
              className={`sh-tool-btn flex h-7 w-7 cursor-pointer items-center justify-center rounded border transition-colors ${
                snapshot.toolMode === 'demolish'
                  ? 'border-rose-300 bg-rose-700 text-white'
                  : 'border-[#7A6547]/60 bg-[#3B2F23] text-rose-300 hover:border-rose-400'
              }`}
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.4} />
            </button>
          </div>

          {/* 2. CENTER PARCHMENT BUILDING / TROOP PANEL (flex-1 min-w-0 overflow-hidden) */}
          <div className="sh-stone-bar flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-lg sm:rounded-xl">
            {/* Tab Row */}
            <div className="sh-dock-tab-row flex shrink-0 items-center justify-between gap-1 border-b border-[#8F7854]/45 bg-[#231B14]/85 px-1 py-0.5 sm:px-1.5 sm:py-1">
              <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto sm:gap-1">
                {BUILD_CATEGORIES.map((tab) => {
                  const active = tab.id === category;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onChangeCategory(tab.id)}
                      className={`sh-dock-tab-btn shrink-0 cursor-pointer rounded px-1.5 py-0.5 text-[9.5px] font-bold whitespace-nowrap transition-colors sm:px-2.5 sm:text-[10.5px] ${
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

              <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                {snapshot.trainingCount > 0 && (
                  <span className="hidden font-mono text-[9.5px] text-amber-300 tabular-nums lg:inline">
                    {snapshot.trainingLabel} ({snapshot.trainingCount})
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => togglePanel('market')}
                  title="Marketplace Trade"
                  className={`inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold transition-colors ${
                    openPanel === 'market'
                      ? 'bg-[#F5A623] text-[#23190F]'
                      : 'bg-white/10 text-[#F7EBD2] hover:bg-white/20'
                  }`}
                >
                  <Store className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={2} />
                  <span className="hidden md:inline">Market</span>
                </button>
                <button
                  type="button"
                  onClick={() => togglePanel('ledger')}
                  title="Taxes & Rations"
                  className={`inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold transition-colors ${
                    openPanel === 'ledger'
                      ? 'bg-[#F5A623] text-[#23190F]'
                      : 'bg-white/10 text-[#F7EBD2] hover:bg-white/20'
                  }`}
                >
                  <ScrollText className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={2} />
                  <span className="hidden md:inline">Tax</span>
                </button>
              </div>
            </div>

            {/* Horizontally Scrollable Building & Unit Buttons Tray */}
            <div className="sh-dock-tray flex min-w-0 flex-1 items-stretch gap-1 overflow-x-auto overflow-y-hidden p-1 sm:gap-1.5 sm:p-1.5">
              {categoryBuildings.map((bld) => {
                const isSelected = snapshot.selectedBuild === bld.id;
                const afford = canAfford(snapshot.resources, bld.cost, 1);
                return (
                  <button
                    key={bld.id}
                    type="button"
                    onClick={() => onSelectBuild(bld.id)}
                    title={`${bld.name}: ${bld.summary}`}
                    className={`sh-build-btn flex min-w-[50px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border px-1 py-0.5 transition-all sm:min-w-[60px] sm:py-1 ${
                      isSelected
                        ? 'border-[#F5A623] bg-[#F5A623] text-[#241A10] shadow-[0_0_8px_rgba(245,166,35,0.45)]'
                        : afford
                          ? 'border-[#8D7554]/75 bg-[#F2E5C7]/14 text-[#F8EED8] hover:border-[#F5A623]/75 hover:bg-[#F2E5C7]/24'
                          : 'border-white/10 bg-black/25 text-[#9B8D76]'
                    }`}
                  >
                    <IsoBuildingIcon type={bld.id} />
                    <span className="mt-0.5 text-[8px] font-bold leading-none sm:text-[9.5px]">
                      {bld.shortName}
                    </span>
                    <span
                      className={`font-mono text-[6.5px] leading-none tabular-nums sm:text-[7.5px] ${
                        isSelected ? 'font-bold text-[#241A10]' : 'text-[#D6C4A1]'
                      }`}
                    >
                      {formatCost(bld.cost)}
                    </span>
                  </button>
                );
              })}

              {category === 'armory' && (
                <div className="flex shrink-0 items-center gap-1 border-l border-[#8F7854]/45 pl-1.5 text-[9px] text-[#F7EBD2]">
                  {TRADE_WEAPONS.map((tw) => (
                    <div
                      key={tw.id}
                      className="flex flex-col items-center justify-center rounded border border-[#C99A4E]/45 bg-black/30 px-1.5 py-0.5"
                    >
                      <span className={`text-[7.5px] font-bold uppercase ${tw.color}`}>
                        {tw.label}
                      </span>
                      <span className="font-mono text-[10.5px] font-extrabold tabular-nums">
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
                    className="flex min-w-[26px] shrink-0 cursor-pointer flex-col items-center justify-center rounded border border-[#F5A623]/55 bg-[#F5A623]/20 px-1 font-mono text-[9px] font-extrabold text-[#F5A623]"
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
                        className={`sh-build-btn flex min-w-[46px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border px-1 py-0.5 ${
                          hasReq && afford
                            ? 'border-emerald-400/45 bg-emerald-950/55 text-[#F8EED8] hover:border-emerald-300'
                            : 'border-white/12 bg-black/25 text-[#9B8D76]'
                        }`}
                      >
                        <IsoUnitIcon type={u.id} />
                        <span className="mt-0.5 text-[7.5px] font-bold leading-none sm:text-[9px]">
                          {u.shortName}
                        </span>
                        <span className="font-mono text-[6.5px] leading-none text-amber-200 tabular-nums">
                          {hasReq ? `${u.cost.gold ?? 0}G` : 'Barr.'}
                        </span>
                      </button>
                    );
                  })}
                  <div className="mx-0.5 w-[1px] shrink-0 bg-amber-500/35" />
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
                        <span className="mt-0.5 text-[7.5px] font-bold leading-none sm:text-[9px]">
                          {u.shortName}
                        </span>
                        <span className="font-mono text-[6.5px] leading-none text-amber-200 tabular-nums">
                          {hasReq ? `${u.cost.gold}G` : 'Merc'}
                        </span>
                      </button>
                    );
                  })}
                  <div className="mx-0.5 w-[1px] shrink-0 bg-rose-500/35" />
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
                        <span className="mt-0.5 text-[7.5px] font-bold leading-none sm:text-[9px]">
                          {u.shortName}
                        </span>
                        <span className="font-mono text-[6.5px] leading-none text-slate-300 tabular-nums">
                          {hasReq ? formatCost(u.cost) : 'Guild'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 3. MINIMAP (shrink-0, 54×54px on mobile landscape) */}
          <div className="sh-minimap-box sh-stone-bar shrink-0 overflow-hidden rounded-lg p-0.5 sm:rounded-xl sm:p-1">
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
              className="block h-[54px] w-[54px] cursor-crosshair touch-none rounded sm:h-[78px] sm:w-[104px]"
              title="Tap or drag minimap to pan camera"
            />
          </div>

          {/* 4. SCRIBE LEDGER (shrink-0, ~96px wide on mobile landscape) */}
          <button
            type="button"
            onClick={() => togglePanel('ledger')}
            title="Open Royal Ledger (Taxes & Food Rations)"
            className="sh-scribe-card sh-stone-bar relative flex shrink-0 cursor-pointer items-center gap-1 rounded-lg p-0.5 text-left transition-transform hover:scale-[1.02] sm:rounded-xl sm:p-1"
          >
            <div className="sh-scribe-avatar -ml-0.5 hidden shrink-0 self-end lg:block">
              <ScribeAdvisorSvg className="h-[68px] w-[52px]" />
            </div>

            <div className="sh-parchment flex h-full w-full overflow-hidden rounded-md text-[#2C2014] sm:rounded-lg">
              <div className="sh-scribe-col-pop flex w-[50px] flex-col items-center justify-center border-r border-[#B59867] px-1 py-0.5 sm:w-[58px] sm:py-1.5">
                <span className="font-mono text-[6px] font-bold uppercase tracking-wider text-[#6D5636]">
                  Pop
                </span>
                <div className={`flex items-center gap-0.5 ${popColor}`}>
                  <PopMoodIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={2.2} />
                  <span className="font-serif text-xs font-extrabold leading-none tabular-nums sm:text-base">
                    {snapshot.popularity}
                  </span>
                </div>
                <span className="font-mono text-[6px] text-[#7A6240]">
                  ×{snapshot.foodVarietyCount}
                </span>
              </div>

              <div className="sh-scribe-col-gold flex w-[56px] flex-col justify-center gap-0.5 px-1 py-0.5 sm:w-[68px] sm:px-1.5 sm:py-1.5">
                <div className="flex items-center justify-between gap-0.5 text-[9.5px] font-bold tabular-nums sm:text-[10px]">
                  <Coins className="h-2.5 w-2.5 shrink-0 text-amber-700 sm:h-3 sm:w-3" strokeWidth={2.2} />
                  <span className="font-serif">{snapshot.resources.gold}</span>
                </div>
                <div className="h-[1px] bg-[#B59867]/65" />
                <div className="flex items-center justify-between gap-0.5 text-[8.5px] font-bold tabular-nums sm:text-[9.5px]">
                  <Users className="h-2.5 w-2.5 shrink-0 text-[#14213D] sm:h-3 sm:w-3" strokeWidth={2.2} />
                  <span className="font-mono">
                    {snapshot.populationUsed}/{snapshot.populationCap}
                  </span>
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
