import {useState} from 'react';
import {Check, Coins, Grid3X3, Shield, Skull, Sword, Swords, Users, X} from 'lucide-react';
import {AI_LORDS, MAPS, getMapById, type AiLordId, type MapId, type PlayerSlotConfig} from './isoData';
import {BannerShieldSvg, FIVE_KINGDOMS, type BannerSymbolId, type KingdomCardId} from './MedievalUI';
import {LordPortraitSvg} from './LordPortraitSvg';
import {getShowcaseMapByStyle, type MapSceneStyle} from './MapSceneThumbnail';
import {MapMinimapPreview} from './MapMinimapPreview';
import type {MapSizeLabel} from './NewGameWizard';
import {AssetFrame, AssetHitbox, EOC_ASSETS} from './AssetFrame';
import {EXTRACTED_ICONS} from './extractedAssets';

export type SlotTypeMode = 'human' | 'ai' | 'empty';
export type DifficultyLevel = 'Easy' | 'Normal' | 'Hard';
export type StartingResourcePreset = 'Low' | 'Normal' | 'High' | 'Deathmatch';
export type GameSpeedPreset = 'Slow' | 'Normal' | 'Fast' | 'Very Fast';
export type VictoryModePreset = 'Conquest' | 'King of the Hill' | 'Score';
export type TimeLimitPreset = 'None' | '30 min' | '60 min' | '90 min';
export type TeamRulePreset = 'none' | 'choice' | 'fixed';

export interface SkirmishPlayerRow {
  slotIndex: number;
  type: SlotTypeMode;
  lordId: AiLordId;
  team: 1 | 2 | 3 | 4;
  difficulty: DifficultyLevel;
}

interface SkirmishSetupViewProps {
  playerBannerId: BannerSymbolId;
  playerBannerColor: string;
  selectedKingdomId: KingdomCardId;
  rows: SkirmishPlayerRow[];
  selectedMapStyle: MapSceneStyle;
  mapSizeLabel: MapSizeLabel;
  startingRes: StartingResourcePreset;
  speedPreset: GameSpeedPreset;
  victoryMode: VictoryModePreset;
  timeLimit: TimeLimitPreset;
  teamRule: TeamRulePreset;
  allowAllies: boolean;
  peaceTimeSec?: 0 | 120 | 300;
  onChangePeaceTime?: (v: 0 | 120 | 300) => void;
  aiGoldMultiplier?: 1 | 1.5 | 2 | 3;
  onChangeAiGoldMultiplier?: (v: 1 | 1.5 | 2 | 3) => void;
  onUpdateRow: (slotIndex: number, patch: Partial<SkirmishPlayerRow>) => void;
  onSelectShowcaseMap: (style: MapSceneStyle, engineMapId: MapId) => void;
  onChangeMapSize: (v: MapSizeLabel) => void;
  onChangeStartingRes: (v: StartingResourcePreset) => void;
  onChangeSpeed: (v: GameSpeedPreset) => void;
  onChangeVictory: (v: VictoryModePreset) => void;
  onChangeTimeLimit: (v: TimeLimitPreset) => void;
  onChangeTeamRule: (v: TeamRulePreset) => void;
  onChangeAllowAllies: (v: boolean) => void;
  onBack: () => void;
  onStartGame: () => void;
  onUiClick: () => void;
}

const TEAM_BAND_BG: Record<1 | 2 | 3 | 4, string> = {
  1: 'rgba(139,30,30,0.56)', 2: 'rgba(132,114,24,0.56)',
  3: 'rgba(26,92,48,0.56)', 4: 'rgba(36,68,128,0.56)',
};
const TEAM_WEDGE_HEX: Record<1 | 2 | 3 | 4, string> = {
  1: 'rgba(155,28,28,0.78)', 2: 'rgba(165,136,26,0.78)',
  3: 'rgba(24,108,56,0.78)', 4: 'rgba(36,78,152,0.78)',
};
const TEAM_PIN_HEX: Record<1 | 2 | 3 | 4, string> = {1: '#D13B2F', 2: '#D4B738', 3: '#2EA056', 4: '#3D78E0'};
const SLOT_SHIELD_HEX: readonly string[] = ['#C53030', '#DD6B20', '#D69E2E', '#2B6CB0', '#718096', '#805AD5', '#00A3C4', '#2F855A'];
const TEAM_BADGE_SYM: Record<1 | 2 | 3 | 4, string> = {1: '✕', 2: '╲', 3: '●', 4: '◆'};
const TABLE_SEAT_POS = [
  {left: '18%', top: '20%'}, {left: '50%', top: '14%'}, {left: '82%', top: '20%'}, {left: '86%', top: '50%'},
  {left: '80%', top: '79%'}, {left: '50%', top: '84%'}, {left: '20%', top: '79%'}, {left: '14%', top: '50%'},
];
const MODE_PRESETS: ReadonlyArray<{id: StartingResourcePreset; title: string; gold: number; ratio: number}> = [
  {id: 'Normal', title: 'Normal Game', gold: 1000, ratio: 0.2},
  {id: 'High', title: 'Crusader Game', gold: 2800, ratio: 0.55},
  {id: 'Deathmatch', title: 'Deathmatch Game', gold: 3500, ratio: 0.9},
];
const AI_GOLD_MULTS: ReadonlyArray<1 | 1.5 | 2 | 3> = [1, 1.5, 2, 3];
const DIFF_ORDER: readonly DifficultyLevel[] = ['Easy', 'Normal', 'Hard'];
const TEAM_RULE_ORDER: readonly TeamRulePreset[] = ['none', 'choice', 'fixed'];

export function SkirmishSetupView({
  playerBannerId, playerBannerColor, selectedKingdomId, rows, selectedMapStyle, mapSizeLabel: _msl,
  startingRes, speedPreset: _sp, victoryMode: _vm, timeLimit: _tl, teamRule, allowAllies: _aa,
  peaceTimeSec: _pt, onChangePeaceTime: _opt, aiGoldMultiplier = 1, onChangeAiGoldMultiplier,
  onUpdateRow, onSelectShowcaseMap, onChangeMapSize: _oms, onChangeStartingRes, onChangeSpeed: _osp,
  onChangeVictory: _ovm, onChangeTimeLimit: _otl, onChangeTeamRule, onBack, onStartGame, onUiClick,
}: SkirmishSetupViewProps) {
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [popup, setPopup] = useState<'none' | 'lords' | 'alliances'>('none');
  const [allianceOf, setAllianceOf] = useState<Record<number, 1 | 2 | 3 | 4 | null>>({});
  const [draggingSlot, setDraggingSlot] = useState<number | null>(null);
  const [dragPos, setDragPos] = useState<{x: number; y: number} | null>(null);
  const [dropTarget, setDropTarget] = useState<number | 'gate' | null>(null);
  const [highlightedLordId, setHighlightedLordId] = useState<AiLordId>(rows[1]?.lordId ?? 'the_jackal');

  const [selectedMapId, setSelectedMapId] = useState<MapId>(() => getShowcaseMapByStyle(selectedMapStyle).engineMapId);
  const activeMapDef = getMapById(selectedMapId);
  const previewSlots: PlayerSlotConfig[] = rows.map((r, idx) => ({
    slotIndex: idx,
    enabled: r.type !== 'empty',
    isHuman: r.type === 'human',
    team: r.team,
    factionId: r.type === 'human' ? (FIVE_KINGDOMS.find((k) => k.id === selectedKingdomId)?.engineFactionId ?? 'aurelian') : undefined,
    lordId: r.type === 'ai' ? r.lordId : undefined,
  }));
  const playerKingdom = FIVE_KINGDOMS.find((k) => k.id === selectedKingdomId) ?? FIVE_KINGDOMS[0];
  const activeRow = rows[selectedSlot] ?? rows[1];
  const inspectedLord = AI_LORDS.find((l) => l.id === highlightedLordId) ?? AI_LORDS[0];
  const activeModePreset = MODE_PRESETS.find((m) => m.id === startingRes) ??
    (startingRes === 'Low' ? {id: 'Low' as const, title: 'Low Resource Game', gold: 500, ratio: 0.08} : MODE_PRESETS[0]);
  const aiGoldDisplay = Math.round(activeModePreset.gold * aiGoldMultiplier);

  const selectMapById = (nextId: MapId) => {
    onUiClick();
    setSelectedMapId(nextId);
    const fallbackStyle = getShowcaseMapByStyle(selectedMapStyle).style;
    onSelectShowcaseMap(fallbackStyle, nextId);
  };
  const pickRandomMap = () => selectMapById(MAPS[Math.floor(Math.random() * MAPS.length)].id);
  const randomizeOpponents = () => {
    onUiClick();
    rows.forEach((r) => {
      if (r.type === 'human') return;
      const pick = AI_LORDS[Math.floor(Math.random() * AI_LORDS.length)];
      const diff = DIFF_ORDER[Math.floor(Math.random() * DIFF_ORDER.length)];
      onUpdateRow(r.slotIndex, {type: Math.random() > 0.25 ? 'ai' : 'empty', lordId: pick.id, difficulty: diff});
    });
  };
  const assignLordToSlot = (lordId: AiLordId) => {
    onUiClick(); setHighlightedLordId(lordId);
    const target = selectedSlot === 0 ? 1 : selectedSlot;
    setSelectedSlot(target); onUpdateRow(target, {type: 'ai', lordId});
  };
  const cycleTeam = (slotIdx: number) => {
    const r = rows[slotIdx]; if (!r || r.type === 'empty') return;
    onUiClick(); onUpdateRow(slotIdx, {team: ((r.team % 4) + 1) as 1 | 2 | 3 | 4});
  };
  const cycleTeamRule = () => {
    onUiClick(); onChangeTeamRule(TEAM_RULE_ORDER[(TEAM_RULE_ORDER.indexOf(teamRule) + 1) % TEAM_RULE_ORDER.length]);
  };
  const openLordPicker = (slotIdx?: number) => {
    onUiClick();
    const target = slotIdx !== undefined && slotIdx > 0 ? slotIdx : selectedSlot === 0 ? 1 : selectedSlot;
    setSelectedSlot(target);
    if (rows[target]) setHighlightedLordId(rows[target].lordId);
    setPopup('lords');
  };

  const handleSpawnSwap = (targetIdx: number) => {
    if (targetIdx === selectedSlot) return;
    const a = rows[selectedSlot];
    const b = rows[targetIdx];
    if (!a || !b) return;
    onUiClick();
    onUpdateRow(selectedSlot, {type: b.type, lordId: b.lordId, team: b.team, difficulty: b.difficulty});
    onUpdateRow(targetIdx, {type: a.type, lordId: a.lordId, team: a.team, difficulty: a.difficulty});
    setSelectedSlot(targetIdx);
  };

  const getGroup = (slotIdx: number): 1 | 2 | 3 | 4 | null => allianceOf[slotIdx] ?? null;
  const activeGroupCount = (g: 1 | 2 | 3 | 4) => rows.filter((r) => r.type !== 'empty' && getGroup(r.slotIndex) === g).length;
  const visibleTeam = (slotIdx: number): 1 | 2 | 3 | 4 | null => {
    const g = getGroup(slotIdx);
    return g && activeGroupCount(g) >= 2 ? g : null;
  };
  const syncTeamRule = (nextMap: Record<number, 1 | 2 | 3 | 4 | null>) => {
    const hasTeam = ([1, 2, 3, 4] as const).some((g) => rows.filter((r) => r.type !== 'empty' && nextMap[r.slotIndex] === g).length >= 2);
    onChangeTeamRule(hasTeam ? 'choice' : 'none');
  };
  const joinAlliance = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    const a = rows[fromIdx], b = rows[toIdx];
    if (!a || !b || a.type === 'empty' || b.type === 'empty') return;
    onUiClick();
    let g = getGroup(toIdx) ?? getGroup(fromIdx);
    if (!g) {
      g = ([1, 2, 3, 4] as const).find((cand) => activeGroupCount(cand) < 2) ?? 1;
    }
    const nextMap = {...allianceOf, [fromIdx]: g, [toIdx]: g};
    setAllianceOf(nextMap);
    onUpdateRow(fromIdx, {team: g});
    onUpdateRow(toIdx, {team: g});
    syncTeamRule(nextMap);
  };
  const leaveAlliance = (slotIdx: number) => {
    if (!getGroup(slotIdx)) return;
    onUiClick();
    const nextMap: Record<number, 1 | 2 | 3 | 4 | null> = {...allianceOf, [slotIdx]: null};
    // If only 1 member remains in that old team, clear them back to solo too
    const oldG = getGroup(slotIdx)!;
    const leftovers = rows.filter((r) => r.type !== 'empty' && nextMap[r.slotIndex] === oldG);
    if (leftovers.length === 1) nextMap[leftovers[0].slotIndex] = null;
    setAllianceOf(nextMap);
    syncTeamRule(nextMap);
  };
  const handleAlliancePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingSlot === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setDragPos({x, y});
    // Check center Portcullis Gate first
    if (Math.hypot(x - rect.width * 0.5, y - rect.height * 0.5) < Math.min(rect.width, rect.height) * 0.14) {
      setDropTarget('gate'); return;
    }
    // Check nearest player seat
    let hit: number | null = null;
    for (const r of rows) {
      if (r.type === 'empty' || r.slotIndex === draggingSlot) continue;
      const sx = (parseFloat(TABLE_SEAT_POS[r.slotIndex].left) / 100) * rect.width;
      const sy = (parseFloat(TABLE_SEAT_POS[r.slotIndex].top) / 100) * rect.height;
      if (Math.hypot(x - sx, y - sy) < Math.min(rect.width, rect.height) * 0.16) { hit = r.slotIndex; break; }
    }
    setDropTarget(hit);
  };
  const handleAlliancePointerUp = () => {
    if (draggingSlot !== null) {
      if (dropTarget === 'gate') leaveAlliance(draggingSlot);
      else if (typeof dropTarget === 'number') joinAlliance(draggingSlot, dropTarget);
    }
    setDraggingSlot(null); setDragPos(null); setDropTarget(null);
  };

  const teamRuleLabel = teamRule === 'none' ? 'FFA' : teamRule === 'choice' ? 'Choice' : 'Fixed';
  const panelBox = 'rounded-[3px] border border-[#C99B44]/85 bg-[#19110A]/80 shadow-[0_8px_24px_rgba(0,0,0,0.72),inset_0_0_0_1px_rgba(255,222,140,0.16)] backdrop-blur-[2px]';

  return (
    <AssetFrame src={EOC_ASSETS.skirmishSetup} alt="Skirmish Setup">
      <div className="absolute grid grid-cols-[1.52fr_1fr] grid-rows-[1.06fr_1fr] gap-x-[1.6%] gap-y-[2.2%]" style={{left: '5.5%', top: '24.6%', width: '89.0%', height: '60.8%'}}>
        {/* TOP-LEFT: 8-Slot Roster + 3 Side Buttons */}
        <div className={`${panelBox} flex min-h-0 gap-[1.4%] overflow-hidden p-[1.0%]`}>
          <div className="flex min-w-0 flex-1 flex-col justify-between overflow-hidden rounded-[2px] border border-[#7A5423]/60 bg-[#120C07]/58">
            {rows.map((row) => {
              const isHuman = row.type === 'human', isEmpty = row.type === 'empty', isSelected = selectedSlot === row.slotIndex;
              const aiLord = AI_LORDS.find((l) => l.id === row.lordId) ?? AI_LORDS[0];
              return (
                <div
                  key={row.slotIndex}
                  onClick={() => { onUiClick(); setSelectedSlot(row.slotIndex); if (row.type === 'ai') setHighlightedLordId(row.lordId); }}
                  onDoubleClick={() => { if (row.slotIndex > 0) openLordPicker(row.slotIndex); }}
                  className={`flex min-h-0 flex-1 cursor-pointer items-center gap-[1.3%] border-b border-black/30 px-[1.3%] last:border-b-0 transition ${isSelected ? 'ring-1 ring-inset ring-[#FFE38A] brightness-115' : 'hover:brightness-110'}`}
                  style={{backgroundColor: isEmpty ? 'rgba(28,20,13,0.45)' : (visibleTeam(row.slotIndex) ? TEAM_BAND_BG[visibleTeam(row.slotIndex)!] : 'rgba(28,18,10,0.46)')}}
                >
                  <button type="button" disabled={isEmpty} title={isEmpty ? 'Empty' : `Team ${row.team}`} onClick={(e) => { e.stopPropagation(); cycleTeam(row.slotIndex); }} className="flex h-[80%] w-[6.5%] shrink-0 cursor-pointer items-center justify-center disabled:cursor-default">
                    {isHuman ? <BannerShieldSvg symbol={playerBannerId} colorHex={playerBannerColor} className="h-full w-auto" />
                      : isEmpty ? <span className="h-[68%] w-[68%] rounded-[2px] border border-[#8A6A3A]/45 bg-black/35" />
                      : <span className="flex h-[82%] aspect-[4/5] items-center justify-center rounded-b-[45%] border border-[#F3D891]/75 text-[clamp(6px,0.7vw,9px)] font-black text-white shadow-sm" style={{backgroundColor: SLOT_SHIELD_HEX[row.slotIndex]}}>{visibleTeam(row.slotIndex) ? TEAM_BADGE_SYM[visibleTeam(row.slotIndex)!] : ''}</span>}
                  </button>
                  <span className={`eoc-font-display w-[25%] shrink-0 truncate text-[clamp(6.8px,0.88vw,12px)] font-extrabold ${isHuman ? 'text-[#FFE28A]' : isEmpty ? 'text-[#B59B70]/55 italic' : 'text-[#F5E3BB]'}`}>
                    {isHuman ? 'Human' : isEmpty ? 'Empty' : aiLord.name}
                  </span>
                  <span className={`eoc-font-body min-w-0 flex-1 truncate text-[clamp(6.5px,0.80vw,11px)] ${isHuman ? 'font-bold text-[#F5D99B]' : isEmpty ? 'text-[#9A8460]/45 italic' : 'text-[#DFC896]/90'}`}>
                    {isHuman ? playerKingdom.name : isEmpty ? 'Open slot — tap to add' : `"${aiLord.title}"`}
                  </span>
                  <span aria-hidden="true" className={`text-[clamp(6.5px,0.85vw,11px)] font-bold ${isSelected ? 'text-[#FFE28A]' : 'text-[#C99B44]/40'}`}>▶</span>
                </div>
              );
            })}
          </div>
          <div className="flex h-full w-[14.2%] shrink-0 flex-col justify-between gap-[3%] border-l border-[#9E7334]/45 pl-[1.2%]">
            <button type="button" onClick={() => openLordPicker()} className="group flex min-h-0 flex-1 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[3px] border border-[#9B7233]/80 bg-gradient-to-b from-[#3A2715]/92 to-[#21150B]/95 transition hover:border-[#F5CF6B] active:scale-95">
              <Shield className="h-[34%] w-auto text-[#F5D27E]" />
              <span className="eoc-font-display text-[clamp(5.2px,0.62vw,8.5px)] font-bold uppercase text-[#F1DCA8]">Lords (16)</span>
            </button>
            <button type="button" onClick={randomizeOpponents} className="group flex min-h-0 flex-1 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[3px] border border-[#9B7233]/80 bg-gradient-to-b from-[#3A2715]/92 to-[#21150B]/95 transition hover:border-[#F5CF6B] active:scale-95">
              <img src={EXTRACTED_ICONS.btnDiceRandom} alt="" aria-hidden="true" draggable={false} className="h-[40%] w-auto object-contain" />
              <span className="eoc-font-display text-[clamp(5.2px,0.62vw,8.5px)] font-bold uppercase text-[#F1DCA8]">Random</span>
            </button>
            <button type="button" onClick={() => { onUiClick(); setPopup('alliances'); }} className="group flex min-h-0 flex-1 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[3px] border border-[#9B7233]/80 bg-gradient-to-b from-[#3A2715]/92 to-[#21150B]/95 transition hover:border-[#F5CF6B] active:scale-95">
              <Users className="h-[34%] w-auto text-[#F5D27E]" />
              <span className="eoc-font-display text-[clamp(5.2px,0.62vw,8.5px)] font-bold uppercase text-[#F1DCA8]">Alliances</span>
            </button>
          </div>
        </div>
        {/* TOP-RIGHT: Authentic Square Top-Down Satellite Minimap (zero stretching!) */}
        <div className={`${panelBox} flex min-h-0 items-center justify-center gap-[3%] overflow-hidden p-[1.4%]`}>
          <div className="relative aspect-square h-full shrink-0 overflow-hidden rounded-[2px] border border-[#A87F3D]/90 bg-[#1B1209] shadow-[inset_0_0_8px_rgba(0,0,0,0.8)]">
            <MapMinimapPreview mapId={activeMapDef.id} slots={previewSlots} selectedSlotIndex={selectedSlot} playerColorHex={playerBannerColor} onClickSpawn={handleSpawnSwap} className="h-full w-full" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 text-left">
            <p className="eoc-font-display line-clamp-2 text-[clamp(8px,1.02vw,14px)] font-black uppercase leading-tight text-[#F7DC8C]">{activeMapDef.name}</p>
            <div className="h-[1px] w-full bg-[#C99B44]/40" />
            <div className="eoc-font-body flex flex-col gap-0.5 text-[clamp(6.2px,0.74vw,10px)] text-[#E2CFA2]">
              <span>Size: <strong className="text-[#FFF0C4]">{activeMapDef.size}×{activeMapDef.size}</strong></span>
              <span>Players: <strong className="text-[#FFF0C4]">Max 8 Keeps</strong></span>
              <span className="text-[#F5D27E]">Tap shield to move spawn</span>
              <span className="mt-1 flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-full bg-[#2F88B0]" /> Water / Oasis</span>
              <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-full bg-[#3A7A38]" /> Forest / Farm</span>
              <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-full bg-[#B5B0A4]" /> Stone &amp; Iron</span>
            </div>
          </div>
        </div>
        {/* BOTTOM-LEFT: Classic Stronghold Crusader Advantage Slider + 3 Game Modes */}
        <div className={`${panelBox} flex min-h-0 flex-col justify-between gap-[2%] overflow-hidden px-[2.4%] py-[1.8%] text-[#F4E3BC]`}>
          <div className="relative flex h-[clamp(16px,2.2vw,24px)] w-full shrink-0 items-center px-[4%]">
            <div className="h-[clamp(7px,0.9vw,11px)] w-full overflow-hidden rounded-full border border-[#B98B36] bg-gradient-to-r from-[#3B230E] via-[#6D4218] to-[#3B230E] shadow-inner">
              <div className="h-full rounded-full bg-gradient-to-r from-[#9E6818] via-[#E5AA2D] to-[#F8D97A] transition-all duration-150" style={{width: `${(AI_GOLD_MULTS.indexOf(aiGoldMultiplier) / (AI_GOLD_MULTS.length - 1)) * 100}%`}} />
            </div>
            <img src={EXTRACTED_ICONS.optSliderKnob} alt="" aria-hidden="true" draggable={false} className="pointer-events-none absolute top-1/2 h-[clamp(15px,2.0vw,23px)] w-[clamp(15px,2.0vw,23px)] -translate-x-1/2 -translate-y-1/2 rounded-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] transition-all duration-150" style={{left: `calc(4% + ${(AI_GOLD_MULTS.indexOf(aiGoldMultiplier) / (AI_GOLD_MULTS.length - 1)) * 92}%)`}} />
            <input type="range" aria-label="Computer Advantage" min={0} max={AI_GOLD_MULTS.length - 1} step={1} value={AI_GOLD_MULTS.indexOf(aiGoldMultiplier)} onChange={(e) => { onUiClick(); onChangeAiGoldMultiplier?.(AI_GOLD_MULTS[Number(e.target.value)]); }} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </div>
          <div className="flex items-center justify-center gap-[7%]">
            {MODE_PRESETS.map((m) => {
              const selected = startingRes === m.id || (m.id === 'Normal' && startingRes === 'Low');
              const IconComp = m.id === 'Normal' ? Sword : m.id === 'High' ? Swords : Skull;
              return (
                <button key={m.id} type="button" title={m.title} onClick={() => { onUiClick(); onChangeStartingRes(m.id); }} className={`flex aspect-square h-[clamp(24px,3.6vw,48px)] cursor-pointer items-center justify-center rounded-full border-2 transition active:scale-95 ${selected ? 'scale-105 border-[#FFE38A] bg-gradient-to-b from-[#9E6A1C] to-[#56350C] text-[#FFF8E2] shadow-[0_0_16px_rgba(255,204,76,0.75)]' : 'border-[#A88346]/70 bg-gradient-to-b from-[#443120] to-[#23180E] text-[#D9C293] hover:border-[#E5B85B]'}`}>
                  <IconComp className="h-[54%] w-[54%]" />
                </button>
              );
            })}
          </div>
          <div className="flex shrink-0 flex-col items-center gap-[1px] text-center leading-tight">
            <p className="eoc-font-display text-[clamp(9px,1.18vw,16px)] font-black leading-none tracking-wide text-[#F7DC8C]">{activeModePreset.title}</p>
            <p className="eoc-font-body text-[clamp(7px,0.82vw,11px)] font-semibold text-[#DEC58F]">{aiGoldMultiplier > 1 ? `Computer Advantage (AI ${aiGoldMultiplier}×)` : 'Fair Match'}</p>
            <div className="eoc-font-body flex items-center gap-2 text-[clamp(7.5px,0.9vw,12.5px)] font-extrabold leading-none">
              <span className="tabular-nums text-[#FFF2CE]">{activeModePreset.gold}</span>
              <Coins className="h-[clamp(12px,1.5vw,19px)] w-[clamp(12px,1.5vw,19px)] text-[#F6C84C]" />
              <span className={`tabular-nums ${aiGoldMultiplier > 1 ? 'text-[#FCA5A5]' : 'text-[#FFF2CE]'}`}>{aiGoldDisplay}</span>
            </div>
          </div>
        </div>
        {/* BOTTOM-RIGHT: Map Desc + Active 4x2 Grid + Map List */}
        <div className="grid min-h-0 grid-cols-[1.05fr_1fr] grid-rows-[auto_1fr] gap-[2.2%]">
          <div className={`${panelBox} col-span-2 flex flex-col justify-center overflow-hidden px-[2.4%] py-[1.2%]`}>
            <p className="eoc-font-display truncate text-[clamp(7.5px,0.95vw,13px)] font-black text-[#F7DC8C]">{activeMapDef.name} — <span className="font-semibold text-[#DEC58F]">{activeMapDef.size}×{activeMapDef.size}</span></p>
            <p className="eoc-font-body line-clamp-2 text-[clamp(6.0px,0.72vw,10px)] leading-snug text-[#E5D3AC]/90">{activeMapDef.tagline}</p>
          </div>
          <div className={`${panelBox} flex min-h-0 flex-col justify-between gap-[3%] p-[2.2%]`}>
            <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-[4%]">
              {rows.map((r) => {
                const isHuman = r.type === 'human', isEmpty = r.type === 'empty', isSelected = selectedSlot === r.slotIndex;
                return (
                  <button key={r.slotIndex} type="button" onClick={() => { if (r.type === 'human') { onUiClick(); setSelectedSlot(r.slotIndex); } else openLordPicker(r.slotIndex); }} className={`flex min-h-0 cursor-pointer items-center justify-center overflow-hidden rounded-[2px] border transition active:scale-95 ${isSelected ? 'border-[#FFE38A] ring-1 ring-[#F5C64E]' : isEmpty ? 'border-[#6A4C24]/50 bg-[#1B1209]/70 hover:border-[#C99B44]' : 'border-[#8D652A]/80 hover:border-[#F5CF6B]'}`}>
                    {isHuman ? <div className="flex h-full w-full items-center justify-center bg-[#2A1A0E] p-[8%]"><BannerShieldSvg symbol={playerBannerId} colorHex={playerBannerColor} className="h-full w-auto" /></div>
                      : isEmpty ? <span className="text-[clamp(7px,0.9vw,12px)] font-bold text-[#9C8255]/55">+</span>
                      : <LordPortraitSvg lordId={r.lordId} accentHex={TEAM_PIN_HEX[r.team]} className="h-full w-full" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-1 border-t border-[#9B7233]/35 pt-[2%]">
              <button type="button" onClick={() => openLordPicker()} className="eoc-font-display inline-flex min-w-0 cursor-pointer items-center gap-1 truncate text-[clamp(5.8px,0.68vw,9.5px)] font-bold text-[#F5DC98] hover:text-[#FFE99E]">
                <Grid3X3 className="h-[clamp(9px,1vw,12px)] w-[clamp(9px,1vw,12px)] shrink-0" />
                <span className="truncate">{activeRow?.type === 'human' ? playerKingdom.name : inspectedLord.name}</span>
              </button>
              <span className="shrink-0 text-[clamp(6px,0.7vw,9px)] text-[#F5C64E]">{'★'.repeat(inspectedLord.difficultyStars)}</span>
            </div>
          </div>
          <div className={`${panelBox} flex min-h-0 flex-col overflow-hidden p-[1.8%]`}>
            <div className="eoc-font-display mb-[1.2%] flex items-center gap-1.5 border-b border-[#9B7233]/45 px-1 pb-[1%] text-[clamp(5.6px,0.66vw,9px)] font-extrabold uppercase tracking-wider text-[#F7DC8C]">
              <span className="w-3 text-center">No</span><span>Map Name</span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-[2px] overflow-y-auto pr-0.5">
              {MAPS.map((m) => (
                <button key={m.id} type="button" onClick={() => selectMapById(m.id)} className={`eoc-font-body flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[2px] px-1.5 py-[2px] text-left text-[clamp(6.0px,0.74vw,10.5px)] font-semibold transition ${m.id === activeMapDef.id ? 'bg-[#6F7343]/92 text-[#FFF8DE] ring-1 ring-inset ring-[#FFE38A]/70' : 'bg-[#4E1A16]/45 text-[#F0DEC0] hover:bg-[#7A2A22]/65'}`}>
                  <span className="w-3 shrink-0 text-center font-mono text-[clamp(5.5px,0.66vw,9px)] text-[#F5D27E]">8</span>
                  <span className="truncate">{m.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* POPUP 1: 16-LORD PICKER (8x2 Grid) */}
      {popup === 'lords' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-[2.5%] backdrop-blur-[2px]">
          <div className="flex h-[82%] w-[86%] flex-col justify-between gap-[2%] rounded-[4px] border-2 border-[#D4A449] bg-gradient-to-b from-[#2A1D11]/97 via-[#1D130A]/97 to-[#140D07]/98 p-[2%] shadow-[0_18px_50px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between border-b border-[#9B7233]/45 pb-[1%]">
              <h3 className="eoc-font-display text-[clamp(10px,1.35vw,18px)] font-black uppercase tracking-wider text-[#F7DC8C]">Choose Rival Lord — Slot {selectedSlot === 0 ? 2 : selectedSlot + 1}</h3>
              <button type="button" onClick={() => { onUiClick(); setPopup('none'); }} className="flex h-[clamp(22px,2.8vw,32px)] w-[clamp(22px,2.8vw,32px)] cursor-pointer items-center justify-center rounded border border-[#9B7233]/75 bg-[#3A2413] text-[#F5DCA0] hover:border-[#FFE38A]"><X className="h-[60%] w-[60%]" /></button>
            </div>
            <div className="grid h-[56%] shrink-0 grid-cols-8 grid-rows-2 gap-[1.2%]">
              {AI_LORDS.map((lord) => (
                <button key={lord.id} type="button" onMouseEnter={() => setHighlightedLordId(lord.id)} onClick={() => assignLordToSlot(lord.id)} className={`relative flex min-h-0 cursor-pointer flex-col overflow-hidden rounded-[3px] border-2 transition active:scale-95 ${highlightedLordId === lord.id ? 'scale-[1.04] border-[#FFE38A] shadow-[0_0_16px_rgba(255,204,76,0.8)]' : 'border-[#7A5423]/80 hover:border-[#E5B85B]'}`}>
                  <div className="min-h-0 flex-1 overflow-hidden bg-[#1A120A]"><LordPortraitSvg lordId={lord.id} accentHex={lord.bannerHex} className="h-full w-full" /></div>
                  <div className="eoc-font-display truncate px-0.5 py-[2px] text-center text-[clamp(5.2px,0.68vw,9px)] font-extrabold text-white" style={{backgroundColor: lord.bannerHex}}>{lord.name}</div>
                </button>
              ))}
            </div>
            <div className="flex h-[30%] shrink-0 items-center gap-[2%] overflow-hidden rounded-[3px] border border-[#9B7233]/55 bg-[#120C07]/75 px-[2%] py-[1.2%]">
              <div className="aspect-square h-[88%] shrink-0 overflow-hidden rounded-[3px] border border-[#C99B44]/80"><LordPortraitSvg lordId={inspectedLord.id} accentHex={inspectedLord.bannerHex} className="h-full w-full" /></div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="eoc-font-display whitespace-nowrap truncate text-[clamp(9.5px,1.25vw,17px)] font-black text-[#F7DC8C]">{inspectedLord.name}</span>
                  <span className="eoc-font-body whitespace-nowrap truncate text-[clamp(7.5px,0.88vw,11.5px)] italic text-[#D9BE87]">&ldquo;{inspectedLord.title}&rdquo;</span>
                  <span className="shrink-0 whitespace-nowrap rounded bg-[#3B2611] px-1.5 py-0.5 text-[clamp(6px,0.74vw,9.5px)] font-bold text-[#F5D27E]">{inspectedLord.archetype}</span>
                  <span className="ml-auto text-[clamp(8px,1vw,13px)] text-[#F5C64E]">{'★'.repeat(inspectedLord.difficultyStars)}</span>
                </div>
                <p className="eoc-font-body line-clamp-2 text-[clamp(7px,0.88vw,12px)] text-[#E5D3AC]/92">{inspectedLord.description}</p>
                <div className="mt-1 grid grid-cols-3 gap-3 text-[clamp(6.2px,0.74vw,9.5px)] font-bold text-[#D9C08B]">
                  <div><span>Aggression</span><div className="mt-0.5 h-1.5 rounded-full bg-black/55"><div className="h-full rounded-full bg-[#DC2626]" style={{width: `${Math.round(inspectedLord.aggression * 100)}%`}} /></div></div>
                  <div><span>Economy</span><div className="mt-0.5 h-1.5 rounded-full bg-black/55"><div className="h-full rounded-full bg-[#EAB308]" style={{width: `${Math.round(inspectedLord.economyFocus * 100)}%`}} /></div></div>
                  <div><span>Castle</span><div className="mt-0.5 h-1.5 rounded-full bg-black/55"><div className="h-full rounded-full bg-[#38BDF8]" style={{width: `${Math.round(inspectedLord.castleStrength * 100)}%`}} /></div></div>
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                {selectedSlot > 0 && activeRow?.type === 'ai' && (
                  <button type="button" onClick={() => { onUiClick(); onUpdateRow(selectedSlot, {type: 'empty'}); setPopup('none'); }} className="eoc-font-display cursor-pointer rounded border border-[#A84E41] bg-[#591D17] px-3 py-1 text-[clamp(7px,0.82vw,10.5px)] font-bold uppercase text-[#FFDCD5] hover:bg-[#7A271E]">Remove</button>
                )}
                <button type="button" onClick={() => { onUiClick(); setPopup('none'); }} className="eoc-font-display inline-flex cursor-pointer items-center justify-center gap-1 rounded border border-[#FFE38A] bg-gradient-to-b from-[#2F7A3E] to-[#1D4E27] px-3.5 py-1.5 text-[clamp(7.5px,0.9vw,11.5px)] font-extrabold uppercase text-white"><Check className="h-3.5 w-3.5" /><span>Done</span></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POPUP 2: AUTHENTIC DRAG-AND-DROP ROUND TABLE ALLIANCES */}
      {popup === 'alliances' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/62 p-[3%] backdrop-blur-[2px]">
          <div className="relative flex h-[84%] w-[82%] flex-col overflow-hidden rounded-[4px] border-2 border-[#D4A449] bg-[#160E07] shadow-[0_20px_54px_rgba(0,0,0,0.92)]">
            <div
              className="relative flex-1 touch-none select-none overflow-hidden"
              onPointerMove={handleAlliancePointerMove}
              onPointerUp={handleAlliancePointerUp}
              onPointerCancel={handleAlliancePointerUp}
              style={{
                background: 'radial-gradient(ellipse at 50% 52%, #473623 0%, #241910 54%, #110B06 100%)',
              }}
            >
              {/* Soft round table silhouette */}
              <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[53%] h-[62%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-[#5D4932]/55 bg-[radial-gradient(ellipse_at_50%_40%,#574636_0%,#2A2018_70%,#160F0A_100%)] shadow-[0_18px_40px_rgba(0,0,0,0.8)]" />

              {/* SVG Alliance Wedges radiating from center Gate ONLY for allied players! */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
                {rows.map((r) => {
                  const vt = r.type === 'empty' ? null : visibleTeam(r.slotIndex);
                  if (!vt) return null;
                  const sx = parseFloat(TABLE_SEAT_POS[r.slotIndex].left);
                  const sy = parseFloat(TABLE_SEAT_POS[r.slotIndex].top);
                  const dx = sx - 50, dy = sy - 50;
                  const len = Math.hypot(dx, dy) || 1;
                  const px = (-dy / len) * 14, py = (dx / len) * 14;
                  const ex = sx + (dx / len) * 16, ey = sy + (dy / len) * 16;
                  return (
                    <polygon
                      key={r.slotIndex}
                      points={`50,50 ${ex + px},${ey + py} ${ex - px},${ey - py}`}
                      fill={TEAM_WEDGE_HEX[vt]}
                      opacity="0.72"
                    />
                  );
                })}
              </svg>

              {/* Center Iron Portcullis Gate — Drop a player here to leave their team! */}
              <div
                onClick={cycleTeamRule}
                title="Drop a teamed player here to leave a team"
                className={`absolute left-1/2 top-1/2 z-10 flex h-[clamp(38px,6vw,68px)] w-[clamp(34px,5.4vw,60px)] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[4px] border-2 transition ${
                  dropTarget === 'gate'
                    ? 'scale-115 border-[#FFE38A] bg-[#591E16]/95 shadow-[0_0_24px_rgba(255,196,76,0.9)]'
                    : draggingSlot !== null
                      ? 'border-[#E59E7B] bg-[#3B1B14]/88 shadow-[0_0_16px_rgba(239,68,68,0.5)]'
                      : 'border-[#8D6835]/80 bg-[#1B130B]/85'
                }`}
              >
                <svg viewBox="0 0 36 40" className="h-[82%] w-[82%]" aria-hidden="true">
                  <path d="M4 6 H32 M4 14 H32 M4 22 H32 M4 30 H32 M8 3 V36 M14 3 V36 M22 3 V36 M28 3 V36" stroke="#C99B44" strokeWidth="2.4" strokeLinecap="square" />
                  <path d="M8 36 L8 39 M14 36 L14 39 M22 36 L22 39 M28 36 L28 39" stroke="#F5D27E" strokeWidth="2.2" />
                </svg>
              </div>

              {/* 8 Draggable Player Seats */}
              {rows.map((r) => {
                const pos = TABLE_SEAT_POS[r.slotIndex];
                const isHuman = r.type === 'human', isEmpty = r.type === 'empty';
                const aiLord = AI_LORDS.find((l) => l.id === r.lordId) ?? AI_LORDS[0];
                const vt = isEmpty ? null : visibleTeam(r.slotIndex);
                const isDropHere = dropTarget === r.slotIndex;
                return (
                  <div
                    key={r.slotIndex}
                    onPointerDown={(e) => {
                      if (isEmpty) return;
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setDraggingSlot(r.slotIndex);
                    }}
                    style={{left: pos.left, top: pos.top}}
                    className={`absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 transition-transform ${
                      isEmpty ? 'opacity-30' : draggingSlot === r.slotIndex ? 'opacity-50 scale-95 cursor-grabbing' : isDropHere ? 'scale-112 cursor-pointer' : 'cursor-grab hover:scale-105'
                    }`}
                  >
                    <div
                      className={`relative h-[clamp(32px,5.5vw,64px)] aspect-square overflow-hidden rounded-[3px] border-2 bg-[#1B1209] shadow-[0_6px_16px_rgba(0,0,0,0.85)] ${isDropHere ? 'ring-2 ring-[#FFE38A]' : ''}`}
                      style={{borderColor: isEmpty ? '#5B462B' : (vt ? TEAM_PIN_HEX[vt] : SLOT_SHIELD_HEX[r.slotIndex])}}
                    >
                      {isHuman ? <div className="flex h-full w-full items-center justify-center p-1"><BannerShieldSvg symbol={playerBannerId} colorHex={playerBannerColor} className="h-full w-auto" /></div>
                        : isEmpty ? <div className="flex h-full w-full items-center justify-center text-[clamp(8px,1vw,12px)] text-[#B89F72]">—</div>
                        : <LordPortraitSvg lordId={r.lordId} accentHex={SLOT_SHIELD_HEX[r.slotIndex]} className="h-full w-full pointer-events-none" />}
                      {vt && (
                        <span className="pointer-events-none absolute left-0 top-0 rounded-br px-1 text-[clamp(7px,0.85vw,11px)] font-black text-white shadow" style={{backgroundColor: TEAM_PIN_HEX[vt]}}>{TEAM_BADGE_SYM[vt]}</span>
                      )}
                    </div>
                    <span className="eoc-font-display pointer-events-none whitespace-nowrap rounded bg-black/80 px-1.5 py-[1px] text-[clamp(6px,0.74vw,9.5px)] font-bold" style={{color: isEmpty ? '#9C8A6A' : SLOT_SHIELD_HEX[r.slotIndex]}}>
                      {isHuman ? 'Human' : isEmpty ? `Slot ${r.slotIndex + 1}` : aiLord.name}
                    </span>
                  </div>
                );
              })}

              {/* Floating drag ghost indicator */}
              {draggingSlot !== null && dragPos && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute z-30 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FFE38A] opacity-85 shadow-[0_0_16px_rgba(255,204,76,0.9)]"
                  style={{left: dragPos.x, top: dragPos.y, backgroundColor: SLOT_SHIELD_HEX[draggingSlot]}}
                />
              )}
            </div>

            {/* Footer Bar — Dynamic Stronghold Crusader verbatim hint! */}
            <div className="flex items-center justify-between border-t border-[#9B7233]/60 bg-[#1B1209] px-[2.5%] py-[1.4%]">
              <p className="eoc-font-body text-[clamp(7px,0.9vw,12px)] font-semibold text-[#F2E0B6]">
                {draggingSlot !== null ? 'Drop player on center gate to leave a team' : 'Click and drag player over another to make teams'}
              </p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => { onUiClick(); setAllianceOf({}); onChangeTeamRule('none'); }} className="eoc-font-display cursor-pointer rounded border border-[#A84E41] bg-[#591D17] px-2.5 py-1 text-[clamp(6.8px,0.8vw,10.5px)] font-bold uppercase text-[#FFDCD5] hover:bg-[#7A271E]">Reset</button>
                <button type="button" onClick={() => { onUiClick(); setPopup('none'); }} className="eoc-font-display inline-flex cursor-pointer items-center gap-1 rounded border border-[#FFE38A] bg-gradient-to-b from-[#2F7A3E] to-[#1D4E27] px-3 py-1 text-[clamp(7px,0.85vw,11px)] font-extrabold uppercase text-white"><Check className="h-3.5 w-3.5" /><span>Done</span></button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AssetHitbox aria-label="Back" title="Back to Select Game Mode" left="1.5%" top="89.4%" width="17.0%" height="7.3%" onClick={() => { onUiClick(); onBack(); }} />
      <AssetHitbox aria-label="Random Map" title="Random Map" left="19.0%" top="89.4%" width="18.2%" height="7.3%" onClick={pickRandomMap} />
      <AssetHitbox aria-label="Start Game" title="Start Skirmish Battle" left="76.8%" top="89.4%" width="21.2%" height="7.3%" variant="crimson" onClick={() => { onUiClick(); onStartGame(); }} />
    </AssetFrame>
  );
}
