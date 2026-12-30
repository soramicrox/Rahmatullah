import React, {useState} from 'react';
import {
  ArrowLeft, Check, Coins, Crown, Dices, Shield, Skull, Star, Sword, Swords, Users, X,
} from 'lucide-react';
import {
  AI_LORDS, MAPS, getMapById,
  type AiLordId, type MapId, type PlayerSlotConfig,
} from './isoData';
import {
  FIVE_KINGDOMS,
  type BannerSymbolId, type KingdomCardId,
} from './MedievalUI';
import {LordPortraitSvg} from './LordPortraitSvg';
import {getShowcaseMapByStyle, type MapSceneStyle} from './MapSceneThumbnail';
import {MapMinimapPreview} from './MapMinimapPreview';
import type {MapSizeLabel} from './NewGameWizard';
import type {
  GameSpeedPreset, SkirmishPlayerRow, StartingResourcePreset,
  TeamRulePreset, TimeLimitPreset, VictoryModePreset,
} from './SkirmishSetupView';
import {EOC_ASSETS} from './assetPreloader';
import './menuButtonEffects.css';
import {menuPressEvents, runMenuPress} from './menuPress';

interface EmpireSkirmishSetupProps {
  playerBannerId: BannerSymbolId; playerBannerColor: string; selectedKingdomId: KingdomCardId;
  rows: SkirmishPlayerRow[]; selectedMapStyle: MapSceneStyle; mapSizeLabel: MapSizeLabel;
  startingRes: StartingResourcePreset; speedPreset: GameSpeedPreset; victoryMode: VictoryModePreset;
  timeLimit: TimeLimitPreset; teamRule: TeamRulePreset; allowAllies: boolean;
  peaceTimeSec?: 0 | 120 | 300; onChangePeaceTime?: (v: 0 | 120 | 300) => void;
  aiGoldMultiplier?: 1 | 1.5 | 2 | 3; onChangeAiGoldMultiplier?: (v: 1 | 1.5 | 2 | 3) => void;
  advantage?: number; onChangeAdvantage?: (v: number) => void;
  onUpdateRow: (slotIndex: number, patch: Partial<SkirmishPlayerRow>) => void;
  onSelectShowcaseMap: (style: MapSceneStyle, engineMapId: MapId) => void;
  onChangeMapSize: (v: MapSizeLabel) => void; onChangeStartingRes: (v: StartingResourcePreset) => void;
  onChangeSpeed: (v: GameSpeedPreset) => void; onChangeVictory: (v: VictoryModePreset) => void;
  onChangeTimeLimit: (v: TimeLimitPreset) => void; onChangeTeamRule: (v: TeamRulePreset) => void;
  onChangeAllowAllies: (v: boolean) => void; onBack: () => void; onStartGame: () => void; onUiClick: () => void;
}

const BG_URL = '/assets/aistudio/shared/bg_citadel.webp';
const RIBBON_URL = '/assets/aistudio/shared/tabel_informasi.webp';
const BTN_URL = '/assets/aistudio/shared/tombol_informasi.webp';
const PROFILE_BANNER_SRCS: Record<BannerSymbolId, string> = {
  crown: '/assets/aistudio/profile/banner1.webp', lion: '/assets/aistudio/profile/banner2.webp',
  fleur: '/assets/aistudio/profile/banner3.webp', crescent: '/assets/aistudio/profile/banner4.webp',
  eagle: '/assets/aistudio/profile/banner5.webp', maltese: '/assets/aistudio/profile/banner6.webp',
  templar: '/assets/aistudio/profile/banner7.webp', stag: '/assets/aistudio/profile/banner8.webp',
  dragon: '/assets/aistudio/profile/banner9.webp', tower: '/assets/aistudio/profile/banner10.webp',
  skull: '/assets/aistudio/profile/banner11.webp', tree: '/assets/aistudio/profile/banner12.webp',
};
const TABLE_SEAT_POS = [
  {left: '18%', top: '20%'}, {left: '50%', top: '15%'}, {left: '82%', top: '20%'}, {left: '86%', top: '50%'},
  {left: '80%', top: '80%'}, {left: '50%', top: '84%'}, {left: '20%', top: '80%'}, {left: '14%', top: '50%'},
];
const TEAM_WEDGE_HEX: Record<1 | 2 | 3 | 4, string> = {
  1: 'rgba(165,30,30,0.68)', 2: 'rgba(175,142,24,0.66)', 3: 'rgba(28,118,62,0.66)', 4: 'rgba(38,84,162,0.68)',
};
const TEAM_NAME_COLOR: Record<1 | 2 | 3 | 4, string> = {
  1: '#ff9b96', 2: '#ffe680', 3: '#8cf2aa', 4: '#9cc4ff',
};
const TEAM_SYM: Record<1 | 2 | 3 | 4, string> = {1: '✕', 2: '╲', 3: '●', 4: '◆'};
const SLOT_COLORS = ['#C53030','#DD6B20','#D69E2E','#2B6CB0','#718096','#805AD5','#00A3C4','#2F855A'];
const TEAM_HEX: Record<1 | 2 | 3 | 4, string> = {1: '#C53030', 2: '#B7931E', 3: '#257A44', 4: '#2C5FA8'};
const TEAM_RULE_LABEL: Record<TeamRulePreset, string> = {none: 'No Teams', choice: 'Choice Teams', fixed: 'Fixed Teams'};
const MODE_PRESETS: ReadonlyArray<{id: StartingResourcePreset; title: string; baseGold: number; icon: React.ReactNode}> = [
  {id: 'Normal', title: 'Normal Game', baseGold: 2000, icon: <Sword className="h-[1.2em] w-[1.2em]" />},
  {id: 'High', title: 'Crusader Game', baseGold: 2000, icon: <Swords className="h-[1.2em] w-[1.2em]" />},
  {id: 'Deathmatch', title: 'Deathmatch Game', baseGold: 10000, icon: <Skull className="h-[1.2em] w-[1.2em]" />},
];
const NOTCH_PCT = ['8%', '29%', '50%', '71%', '92%'];

export const EmpireSkirmishSetup: React.FC<EmpireSkirmishSetupProps> = ({
  playerBannerId, playerBannerColor, selectedKingdomId, rows, selectedMapStyle,
  startingRes, teamRule, advantage: advProp, onChangeAdvantage,
  onUpdateRow, onSelectShowcaseMap, onChangeStartingRes, onChangeTeamRule,
  onBack, onStartGame, onUiClick,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [popup, setPopup] = useState<'none' | 'lords' | 'random' | 'alliances'>('none');
  const [localAdv, setLocalAdv] = useState<number>(0);
  const [inspectedLordId, setInspectedLordId] = useState<AiLordId>(AI_LORDS[0].id);
  const [allianceOf, setAllianceOf] = useState<Record<number, 1 | 2 | 3 | 4 | null>>({});
  const [draggingSlot, setDraggingSlot] = useState<number | null>(null);
  const [dragPos, setDragPos] = useState<{x: number; y: number} | null>(null);
  const [dropTarget, setDropTarget] = useState<number | 'gate' | null>(null);
  const playerBannerSrc = PROFILE_BANNER_SRCS[playerBannerId] ?? PROFILE_BANNER_SRCS.crown;
  const [selectedMapId, setSelectedMapId] = useState<MapId>(() => getShowcaseMapByStyle(selectedMapStyle).engineMapId);

  const adv = advProp ?? localAdv;
  const setAdv = (v: number) => {
    const clamped = Math.max(-2, Math.min(2, v));
    setLocalAdv(clamped);
    onChangeAdvantage?.(clamped);
  };

  const activeMapDef = getMapById(selectedMapId);
  const playerKingdom = FIVE_KINGDOMS.find((k) => k.id === selectedKingdomId) ?? FIVE_KINGDOMS[0];
  const previewSlots: PlayerSlotConfig[] = rows.map((r, idx) => ({
    slotIndex: idx, enabled: r.type !== 'empty', isHuman: r.type === 'human', team: r.team,
    factionId: r.type === 'human' ? playerKingdom.engineFactionId : undefined,
    lordId: r.type === 'ai' ? r.lordId : undefined,
  }));

  const activePreset = MODE_PRESETS.find((m) => m.id === startingRes) ?? MODE_PRESETS[1];
  const playerGold = activePreset.baseGold + (adv < 0 ? -adv * 2000 : 0);
  const aiGold = activePreset.baseGold + (adv > 0 ? adv * 2000 : 0);
  const sliderLabel =
    adv > 0 ? 'Computer Advantage' : adv < 0 ? 'Player Advantage' : activePreset.title;
  const activeCount = rows.filter((r) => r.type !== 'empty').length;
  const activeAiCount = rows.filter((r) => r.type === 'ai').length;
  const activeRow = rows[selectedSlot];
  const selectedLord = activeRow?.type === 'ai' ? AI_LORDS.find((l) => l.id === activeRow.lordId) : undefined;

  const selectMapById = (nextId: MapId) => {
    onUiClick(); setSelectedMapId(nextId);
    onSelectShowcaseMap(getShowcaseMapByStyle(selectedMapStyle).style, nextId);
  };
  const pickRandomMap = () => selectMapById(MAPS[Math.floor(Math.random() * MAPS.length)].id);

  // Isi tepat N lawan random (1..7)
  const fillRandomOpponents = (count: number) => {
    onUiClick();
    const pool = [...AI_LORDS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const aiSlots = rows.filter((r) => r.type !== 'human').map((r) => r.slotIndex);
    aiSlots.forEach((slotIdx, i) => {
      if (i < count) {
        onUpdateRow(slotIdx, {type: 'ai', lordId: pool[i % pool.length].id});
      } else {
        onUpdateRow(slotIdx, {type: 'empty'});
      }
    });
    setPopup('none');
  };

  const handleSpawnSwap = (targetIdx: number) => {
    if (targetIdx === selectedSlot) return;
    const a = rows[selectedSlot], b = rows[targetIdx];
    if (!a || !b) return;
    onUiClick();
    onUpdateRow(selectedSlot, {type: b.type, lordId: b.lordId, team: b.team, difficulty: b.difficulty});
    onUpdateRow(targetIdx, {type: a.type, lordId: a.lordId, team: a.team, difficulty: a.difficulty});
    setSelectedSlot(targetIdx);
  };
  const removeSlot = (slotIdx: number) => {
    const r = rows[slotIdx]; if (!r || r.type === 'human') return;
    onUiClick(); onUpdateRow(slotIdx, {type: 'empty'});
  };
  const inspectedLord = AI_LORDS.find((l) => l.id === inspectedLordId) ?? AI_LORDS[0];
  const assignLordToSelected = (lordId: AiLordId) => {
    onUiClick();
    setInspectedLordId(lordId);
    const cur = rows[selectedSlot];
    const target =
      cur && cur.type === 'empty'
        ? cur.slotIndex
        : (rows.find((r) => r.type === 'empty')?.slotIndex ?? (selectedSlot === 0 ? 1 : selectedSlot));
    onUpdateRow(target, {type: 'ai', lordId});
    const nextEmpty = rows.find((r) => r.slotIndex !== target && r.type === 'empty');
    setSelectedSlot(nextEmpty ? nextEmpty.slotIndex : target);
  };
  const getGroup = (idx: number): 1 | 2 | 3 | 4 | null => allianceOf[idx] ?? null;
  const groupSize = (g: 1 | 2 | 3 | 4) => rows.filter((r) => r.type !== 'empty' && getGroup(r.slotIndex) === g).length;
  const visibleTeam = (idx: number): 1 | 2 | 3 | 4 | null => {
    const g = getGroup(idx);
    return g && groupSize(g) >= 2 ? g : null;
  };
  const syncRule = (map: Record<number, 1 | 2 | 3 | 4 | null>) => {
    const hasTeam = ([1,2,3,4] as const).some((g) => rows.filter((r) => r.type !== 'empty' && map[r.slotIndex] === g).length >= 2);
    onChangeTeamRule(hasTeam ? 'choice' : 'none');
  };
  const joinAlliance = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    const a = rows[fromIdx], b = rows[toIdx];
    if (!a || !b || a.type === 'empty' || b.type === 'empty') return;
    onUiClick();
    const g = getGroup(toIdx) ?? getGroup(fromIdx) ?? ([1,2,3,4] as const).find((c) => groupSize(c) < 2) ?? 1;
    const next = {...allianceOf, [fromIdx]: g, [toIdx]: g};
    setAllianceOf(next);
    onUpdateRow(fromIdx, {team: g});
    onUpdateRow(toIdx, {team: g});
    syncRule(next);
  };
  const leaveAlliance = (idx: number) => {
    const oldG = getGroup(idx);
    if (!oldG) return;
    onUiClick();
    const next: Record<number, 1 | 2 | 3 | 4 | null> = {...allianceOf, [idx]: null};
    const left = rows.filter((r) => r.type !== 'empty' && next[r.slotIndex] === oldG);
    if (left.length === 1) next[left[0].slotIndex] = null;
    setAllianceOf(next);
    syncRule(next);
  };
  const onTablePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingSlot === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    setDragPos({x, y});
    if (Math.hypot(x - rect.width * 0.5, y - rect.height * 0.5) < Math.min(rect.width, rect.height) * 0.15) {
      setDropTarget('gate'); return;
    }
    let hit: number | null = null;
    for (const r of rows) {
      if (r.type === 'empty' || r.slotIndex === draggingSlot) continue;
      const sx = (parseFloat(TABLE_SEAT_POS[r.slotIndex].left) / 100) * rect.width;
      const sy = (parseFloat(TABLE_SEAT_POS[r.slotIndex].top) / 100) * rect.height;
      if (Math.hypot(x - sx, y - sy) < Math.min(rect.width, rect.height) * 0.17) { hit = r.slotIndex; break; }
    }
    setDropTarget(hit);
  };
  const onTablePointerUp = () => {
    if (draggingSlot !== null) {
      if (dropTarget === 'gate') leaveAlliance(draggingSlot);
      else if (typeof dropTarget === 'number') joinAlliance(draggingSlot, dropTarget);
    }
    setDraggingSlot(null); setDragPos(null); setDropTarget(null);
  };
  const setSlotTeam = (slotIdx: number, team: 1 | 2 | 3 | 4) => {
    onUiClick(); onUpdateRow(slotIdx, {team});
    if (teamRule === 'none') onChangeTeamRule('choice');
  };
  const cycleTeamRule = () => {
    onUiClick();
    const order: TeamRulePreset[] = ['none', 'choice', 'fixed'];
    onChangeTeamRule(order[(order.indexOf(teamRule) + 1) % order.length]);
  };
  const arrowBackSvg = (
    <svg className="h-[0.95em] w-[1.15em] shrink-0 text-[#f5c84c]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
    </svg>
  );
  const boxCls = 'eoc-sk-panel';

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-[#0b0805] select-none" style={{containerType: 'size'}}>
<style>{`
        .eoc-sk-panel {
          position: relative;
          border-radius: 4px;
          border: 1.5px solid #c99a3b;
          background:
            repeating-linear-gradient(180deg, rgba(255,224,150,0.03) 0px, rgba(255,224,150,0.03) 1px, transparent 1px, transparent 5px),
            radial-gradient(ellipse at 50% 0%, rgba(120,82,34,0.38) 0%, rgba(28,18,10,0.86) 65%, rgba(14,9,5,0.92) 100%);
          box-shadow:
            inset 0 0 0 1px rgba(255,232,165,0.22),
            inset 0 1px 0 rgba(255,240,190,0.32),
            inset 0 -2px 8px rgba(0,0,0,0.75),
            0 6px 18px rgba(0,0,0,0.62);
          backdrop-filter: blur(2.5px);
        }
        .eoc-sk-rail-btn {
          background:
            linear-gradient(180deg, rgba(110,76,30,0.52) 0%, rgba(42,27,13,0.94) 55%, rgba(22,14,7,0.98) 100%);
          border: 1.5px solid #c99a3b;
          box-shadow:
            inset 0 1px 0 rgba(255,238,180,0.32),
            inset 0 -2px 6px rgba(0,0,0,0.8),
            0 3px 8px rgba(0,0,0,0.6);
        }
        .eoc-wt-modal {
          background:
            radial-gradient(circle at 15% 15%, rgba(255,180,75,0.12) 0%, transparent 40%),
            radial-gradient(circle at 85% 15%, rgba(255,180,75,0.1) 0%, transparent 40%),
            repeating-linear-gradient(90deg, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0.12) 2px, transparent 2px, transparent 28px),
            radial-gradient(ellipse at 50% 48%, #4d3720 0%, #24170c 58%, #0e0804 100%);
        }
        .eoc-wt-table {
          background:
            repeating-radial-gradient(ellipse at 50% 50%, rgba(255,220,145,0.04) 0px, rgba(255,220,145,0.04) 2px, transparent 2px, transparent 10px),
            repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, transparent 1px, transparent 16px),
            radial-gradient(ellipse at 50% 34%, #825e33 0%, #563a1c 48%, #2a1b0c 82%, #120b05 100%);
          border: 5px solid #3c2610;
          box-shadow:
            0 0 0 2px #c99a3b,
            inset 0 0 0 2px rgba(255,226,145,0.28),
            inset 0 0 28px rgba(0,0,0,0.72),
            0 22px 48px rgba(0,0,0,0.92),
            0 8px 18px rgba(0,0,0,0.85);
        }
        .eoc-wt-portrait {
          border: 2.5px solid #d4a64a;
          box-shadow:
            inset 0 0 0 1px rgba(255,244,195,0.45),
            0 0 0 2px #261608,
            0 8px 18px rgba(0,0,0,0.9);
        }
      `}</style>
            <img src={BG_URL} alt="" aria-hidden="true" fetchPriority="high" decoding="async" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-black/18 to-black/50" />

      <div className="pointer-events-none absolute top-[clamp(4px,1.2cqh,12px)] left-[clamp(10px,2cqw,26px)] z-10 w-[clamp(96px,12.5cqw,185px)]">
        <img src={EOC_ASSETS.logoMenu} alt="Empire of Crowns" className="h-auto max-h-[clamp(28px,8.6cqh,72px)] w-full object-contain object-left drop-shadow-[0_3px_8px_rgba(0,0,0,0.9)]" />
      </div>

      <main className="relative z-10 flex h-full w-full flex-col justify-between gap-[clamp(4px,1.2cqh,10px)] px-[clamp(10px,2cqw,28px)] pt-[clamp(4px,1.2cqh,12px)] pb-[clamp(6px,1.6cqh,16px)]">
        {/* HEADER RIBBON (lebih lebar & tinggi biar teks lega!) */}
        <header className="pointer-events-none relative mx-auto inline-flex shrink-0 items-center justify-center">
          <img src={RIBBON_URL} alt="" aria-hidden="true" draggable={false} className="block h-[clamp(32px,9.6cqh,56px)] w-auto max-w-[58cqw] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]" />
          <h1 className="absolute inset-0 flex items-center justify-center px-[13%] text-[clamp(9.5px,2.35cqh,17px)] font-extrabold tracking-[0.04em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]" style={{fontFamily: "'Cinzel', serif"}}>Skirmish Setup</h1>
        </header>

        {/* BARIS TENGAH: ATAS (8-SLOT + MINIMAP SQUARE PENUH) | BAWAH (ADVANTAGE + MAP/ACTIVE LORDS) */}
        <section className="mx-auto flex min-h-0 w-full max-w-[1220px] flex-1 flex-col gap-[clamp(6px,1.1cqw,12px)]">
          {/* ROW 1 */}
          <div className="grid min-h-0 flex-[1.24] grid-cols-[1fr_auto] gap-[clamp(6px,1.1cqw,12px)]">
            {/* TOP-LEFT: 8 SLOT (tanpa Easy/Normal/Hard) + 3 tombol Stronghold (Lords/Rand/Teams) */}
            <div className={`${boxCls} flex min-h-0 gap-[clamp(6px,1cqw,12px)] p-[clamp(4px,0.9cqh,9px)]`}>
              <div className="grid min-h-0 flex-1 grid-rows-8 gap-[clamp(1.5px,0.4cqh,4px)]">
                {rows.map((r) => {
                  const isSelected = r.slotIndex === selectedSlot;
                  const isHuman = r.type === 'human';
                  const isEmpty = r.type === 'empty';
                  const lord = AI_LORDS.find((l) => l.id === r.lordId);
                  return (
                    <div
                      key={r.slotIndex}
                      onClick={() => { onUiClick(); setSelectedSlot(r.slotIndex); }}
                      className={`flex min-h-0 cursor-pointer items-center gap-[clamp(4px,0.8cqw,10px)] rounded-[2px] border px-[clamp(5px,0.8cqw,10px)] transition-colors ${
                        isSelected ? 'border-[#f5c84c] bg-[#5a3d17]/75' : isEmpty ? 'border-white/10 bg-black/22 opacity-60' : 'border-[#8f6a2e]/45 bg-[#120b05]/45 hover:border-[#d4a64a]'
                      }`}
                    >
                      {isHuman ? (
                        <img src={playerBannerSrc} alt="Player Banner" draggable={false} className="h-[88%] max-h-[24px] w-auto shrink-0 object-contain" />
                      ) : (
                        <span className="inline-flex h-[78%] max-h-[20px] aspect-square shrink-0 items-center justify-center rounded-[2px] border border-[#fff2a8]/45 text-[clamp(7px,1.5cqh,10px)] font-bold text-white" style={{backgroundColor: isEmpty ? '#2a241d' : (lord?.bannerHex ?? SLOT_COLORS[r.slotIndex])}}>
                          {isEmpty ? '' : r.slotIndex}
                        </span>
                      )}
                      <span className={`min-w-0 flex-1 truncate text-[clamp(8.5px,2.1cqh,14px)] font-bold leading-none ${isHuman ? 'text-[#ffe8a3]' : isEmpty ? 'text-[#a39072] italic' : 'text-[#f5e7c6]'}`} style={{fontFamily: "'Crimson Pro', serif"}}>
                        {isHuman ? 'Human' : isEmpty ? 'Empty Slot' : (lord?.name ?? 'AI Lord')}
                      </span>
                      {!isEmpty && teamRule !== 'none' && (
                        <span className="shrink-0 rounded px-1 font-mono text-[clamp(6.5px,1.4cqh,9.5px)] font-bold text-white" style={{backgroundColor: TEAM_HEX[r.team]}}>T{r.team}</span>
                      )}
                      {/* Tombol hapus panah kiri (khas Stronghold Crusader) — tanpa Easy/Normal/Hard! */}
                      {r.type === 'ai' && (
                        <button type="button" title="Remove AI from list" onClick={(e) => { e.stopPropagation(); removeSlot(r.slotIndex); }} className="shrink-0 cursor-pointer rounded border border-[#9e742b]/70 bg-black/55 px-1.5 py-0.5 text-[#f3d27a] hover:border-[#ff8a7a] hover:text-[#ff9c8f]">
                          <ArrowLeft className="h-[clamp(9px,2cqh,13px)] w-[clamp(9px,2cqh,13px)]" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 3 Tombol Kanan: Lords, Rand (1-7), Teams (Clear dihapus!) */}
              <div className="flex w-[clamp(40px,6.4cqw,66px)] shrink-0 flex-col gap-[clamp(4px,0.9cqh,8px)]">
                <button type="button" title="Add / Pick AI Lord" {...menuPressEvents} onClick={() => { onUiClick(); if (popup === 'lords') { setPopup('none'); return; } if (selectedSlot === 0) setSelectedSlot(rows.find((r) => r.type === 'empty')?.slotIndex ?? 1); setPopup('lords'); }} className="eoc-menu-press flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 eoc-sk-rail-btn rounded-[4px] text-[#fae4a2]">
                  <Shield className="h-[clamp(14px,3.6cqh,22px)] w-[clamp(14px,3.6cqh,22px)]" /><span className="text-[clamp(6.5px,1.5cqh,10px)] font-bold">Lords</span>
                </button>
                <button type="button" title="Add 1–7 Random AI" {...menuPressEvents} onClick={() => { onUiClick(); setPopup('random'); }} className="eoc-menu-press flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 eoc-sk-rail-btn rounded-[4px] text-[#fae4a2]">
                  <Dices className="h-[clamp(14px,3.6cqh,22px)] w-[clamp(14px,3.6cqh,22px)]" /><span className="text-[clamp(6.5px,1.5cqh,10px)] font-bold">Rand</span>
                </button>
                <button type="button" title="Teams & Alliances" {...menuPressEvents} onClick={() => { onUiClick(); setPopup('alliances'); }} className="eoc-menu-press flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 eoc-sk-rail-btn rounded-[4px] text-[#fae4a2]">
                  <Users className="h-[clamp(14px,3.6cqh,22px)] w-[clamp(14px,3.6cqh,22px)]" /><span className="text-[clamp(6.5px,1.5cqh,10px)] font-bold">Teams</span>
                </button>
              </div>
            </div>

            {/* TOP-RIGHT: MINIMAP SQUARE FIT 100% PENUH (nol ruang kosong!) */}
            <div className={`${boxCls} relative aspect-square h-full min-h-0 overflow-hidden p-0`}>
              <MapMinimapPreview mapId={activeMapDef.id} slots={previewSlots} selectedSlotIndex={selectedSlot} playerColorHex={playerBannerColor} onClickSpawn={handleSpawnSwap} className="h-full w-full" />
              <button type="button" title="Random Map" {...menuPressEvents} onClick={pickRandomMap} className="eoc-menu-press absolute right-1.5 bottom-1.5 flex h-[clamp(22px,5.2cqh,30px)] w-[clamp(22px,5.2cqh,30px)] cursor-pointer items-center justify-center rounded border border-[#c99a3b] bg-[#1c1309]/92 text-[#f3d27a] shadow">
                <Dices className="h-[62%] w-[62%]" />
              </button>
            </div>
          </div>

          {/* ROW 2: KIRI (ADVANTAGE SLIDER + GOLD) | KANAN (DESC + GRID 4×2 LORD + MAP LIST) */}
          <div className="grid min-h-0 flex-1 grid-cols-[0.47fr_0.53fr] gap-[clamp(6px,1.1cqw,12px)]">
            {/* MID-LEFT: ADVANTAGE SLIDER (-2..+2, MULAI TENGAH!) + 3 MODE */}
            <div className={`${boxCls} flex h-full min-h-0 flex-col items-center justify-between px-[clamp(10px,1.8cqw,22px)] py-[clamp(6px,1.4cqh,13px)] text-center`}>
              <div className="relative flex h-[clamp(14px,3.2cqh,20px)] w-full items-center">
                <div className="relative flex h-[clamp(9px,2.3cqh,14px)] w-full items-center rounded-[2px] border border-[#d4a64a]/80 bg-gradient-to-b from-[#6e3d14] via-[#4a260a] to-[#2d1505] shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]">
                  {NOTCH_PCT.map((pct, i) => (
                    <span key={i} className="absolute top-1/2 h-[48%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#c99a3b]/45 bg-black/75" style={{left: pct}} />
                  ))}
                  <div className="pointer-events-none absolute top-1/2 h-[145%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#fff2a8] bg-[radial-gradient(circle_at_35%_35%,#b8ff6b,#459e1c_65%,#1a4a06)] shadow-[0_0_8px_rgba(145,255,90,0.8)] transition-[left] duration-150" style={{left: NOTCH_PCT[adv + 2]}} />
                </div>
                <input type="range" min={-2} max={2} step={1} value={adv} onChange={(e) => { onUiClick(); setAdv(Number(e.target.value)); }} aria-label="Advantage Slider" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
              </div>

              <div className="flex w-full items-center justify-around">
                {MODE_PRESETS.map((p) => {
                  const active = startingRes === p.id;
                  return (
                    <button key={p.id} type="button" {...menuPressEvents} onClick={() => { onUiClick(); onChangeStartingRes(p.id); }} className={`eoc-menu-press flex h-[clamp(30px,8cqh,48px)] w-[clamp(30px,8cqh,48px)] cursor-pointer items-center justify-center rounded-full border-2 ${active ? 'border-[#fff2a8] bg-[radial-gradient(circle_at_35%_30%,#e6c25b,#7c5412)] text-[#1a0d02]' : 'border-[#b5862e] bg-[radial-gradient(circle_at_35%_30%,#e8d8b5,#8f7448)] text-[#261607]'}`} title={p.title}>
                      {p.icon}
                    </button>
                  );
                })}
              </div>

              <p className="text-[clamp(10.5px,2.5cqh,17px)] leading-none font-extrabold text-[#f7e2a0]" style={{fontFamily: "'Cinzel', serif"}}>{sliderLabel}</p>

              <div className="flex w-full items-center justify-around text-[clamp(9.5px,2.4cqh,16px)] font-bold text-[#f5e7c6]">
                <span className="font-mono text-[#ffe699]">{playerGold}G <span className="text-[0.72em] text-[#d9c596]">You</span></span>
                <Coins className="h-[1.25em] w-[1.25em] text-[#f5c84c]" />
                <span className="font-mono text-[#f7b97c]">{aiGold}G <span className="text-[0.72em] text-[#d9c596]">AI</span></span>
              </div>
            </div>

            {/* MID-RIGHT: DESKRIPSI + GRID 4×2 LORD AKTIF + LIST MAP */}
            <div className="grid min-h-0 grid-cols-[0.46fr_0.54fr] grid-rows-[auto_1fr] gap-[clamp(4px,0.8cqw,8px)]">
              <div className={`${boxCls} col-span-2 px-2.5 py-[clamp(3px,0.8cqh,6px)] text-left`}>
                <p className="truncate text-[clamp(8.5px,2cqh,13px)] text-[#f0e0ba]" style={{fontFamily: "'Crimson Pro', serif"}}>
                  <strong className="text-[#f7dc8c]" style={{fontFamily: "'Cinzel', serif"}}>{activeMapDef.name}</strong> ({activeMapDef.size}×{activeMapDef.size}) — {activeMapDef.tagline}
                </p>
              </div>

              {/* GRID 4×2: daftar jumlah lord yang lagi masuk di match */}
              <div className={`${boxCls} flex min-h-0 flex-col justify-between p-[clamp(4px,0.8cqh,7px)]`}>
                <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-[clamp(2px,0.45cqh,5px)]">
                  {rows.map((r) => {
                    const isEmpty = r.type === 'empty';
                    const isHuman = r.type === 'human';
                    const lord = AI_LORDS.find((l) => l.id === r.lordId);
                    const isSel = r.slotIndex === selectedSlot;
                    return (
                      <button
                        key={r.slotIndex}
                        type="button"
                        onClick={() => { onUiClick(); setSelectedSlot(r.slotIndex); if (isEmpty) setPopup('lords'); }}
                        title={isHuman ? 'Human' : isEmpty ? 'Tap to add AI Lord' : lord?.name}
                        className={`flex min-h-0 cursor-pointer items-center justify-center overflow-hidden rounded-[2px] border p-0.5 transition-colors ${isSel ? 'border-[#ffe28a] bg-[#5a3d17]/75' : isEmpty ? 'border-white/15 bg-black/35' : 'border-[#c99a3b]/70 bg-[#2a1c0e]/85'}`}
                      >
                        {isHuman ? (
                          <img src={playerBannerSrc} alt="Player Banner" draggable={false} className="h-[92%] w-full object-contain" />
                        ) : !isEmpty && lord ? (
                          <LordPortraitSvg lordId={lord.id} className="h-full w-full rounded-[2px]" />
                        ) : (
                          <span className="text-[clamp(8px,1.8cqh,12px)] font-bold text-[#7c6a50]">+</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-0.5 truncate text-center text-[clamp(7px,1.6cqh,10px)] font-bold text-[#f3d27a]" style={{fontFamily: "'Cinzel', serif"}}>
                  {activeAiCount === 0 ? 'Add Opponent' : `${activeCount}/8 · ${selectedLord?.name ?? 'Human'}`}
                </p>
              </div>

              {/* Scrollable Map List */}
              <div className={`${boxCls} flex min-h-0 flex-col overflow-hidden`}>
                <div className="flex shrink-0 items-center gap-1.5 border-b border-[#c99a3b]/70 bg-[#2b1d0f]/95 px-2 py-0.5 text-[clamp(7.5px,1.7cqh,11px)] font-bold text-[#f3d27a]" style={{fontFamily: "'Cinzel', serif"}}>
                  <span className="w-4">No</span><span className="flex-1 truncate">Name</span>
                </div>
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                  {MAPS.map((m) => (
                    <button key={m.id} type="button" onClick={() => selectMapById(m.id)} className={`flex shrink-0 cursor-pointer items-center gap-1.5 border-b border-white/10 px-2 py-[clamp(1.5px,0.5cqh,4px)] text-left text-[clamp(8.5px,1.95cqh,13px)] leading-tight ${m.id === activeMapDef.id ? 'bg-[#6b5d3f]/90 font-bold text-[#fff7d6]' : 'text-[#ead9b0] hover:bg-[#3a2815]/80'}`} style={{fontFamily: "'Crimson Pro', serif"}}>
                      <span className="w-4 font-mono text-[0.9em] text-[#e8c36b]">8</span><span className="flex-1 truncate">{m.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER: BACK KIRI PENUH & START GAME KANAN PENUH */}
        <footer className="flex w-full shrink-0 items-center justify-between px-[clamp(2px,0.8cqw,10px)]">
          <button type="button" aria-label="Back" {...menuPressEvents} onClick={(e) => { onUiClick(); runMenuPress(e.currentTarget, onBack); }} className="eoc-menu-press relative inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0 outline-none">
            <img src={BTN_URL} alt="" aria-hidden="true" draggable={false} className="pointer-events-none block h-[clamp(30px,9cqh,52px)] w-auto max-w-[38cqw] object-contain" />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-[12%] text-[clamp(10px,2.5cqh,17px)] font-extrabold tracking-[0.06em] whitespace-nowrap text-[#fae8b4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]" style={{fontFamily: "'Cinzel', serif"}}>{arrowBackSvg}<span>Back</span></span>
          </button>
          <button type="button" aria-label="Start Game" {...menuPressEvents} onClick={(e) => { onUiClick(); runMenuPress(e.currentTarget, onStartGame); }} className="eoc-menu-press relative inline-flex cursor-pointer items-center justify-center border-none bg-transparent p-0 outline-none">
            <img src={BTN_URL} alt="" aria-hidden="true" draggable={false} className="pointer-events-none block h-[clamp(30px,9cqh,52px)] w-auto max-w-[42cqw] object-contain" />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-[12%] text-[clamp(10px,2.5cqh,17px)] font-extrabold tracking-[0.05em] whitespace-nowrap text-[#ffe9a6] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]" style={{fontFamily: "'Cinzel', serif"}}><Swords className="h-[1em] w-[1em] shrink-0 text-[#f5c84c]" /><span>Start Game</span></span>
          </button>
        </footer>
      </main>

      {/* POPUP: PILIH JUMLAH RANDOM AI (1–7) */}
      {popup === 'random' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-[2px]" onClick={(e) => { if (e.target === e.currentTarget) setPopup('none'); }}>
          <div className="w-full max-w-[360px] overflow-hidden rounded-lg border-2 border-[#c99a3b] bg-[#1b1209] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#8f6829]/70 bg-[#2b1d0f] px-4 py-2">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#fae8b4]" style={{fontFamily: "'Cinzel', serif"}}><Dices className="h-4 w-4 text-[#f5c84c]" /> Random Opponents</h2>
              <button type="button" onClick={() => setPopup('none')} className="cursor-pointer rounded p-1 text-[#f3d27a]"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-4 text-center">
              <p className="mb-3 text-xs text-[#e2cfa2]" style={{fontFamily: "'Crimson Pro', serif"}}>Pilih jumlah lawan acak (1–7):</p>
              <div className="grid grid-cols-7 gap-1.5">
                {[1,2,3,4,5,6,7].map((n) => (
                  <button key={n} type="button" onClick={() => fillRandomOpponents(n)} className="eoc-menu-press flex aspect-square cursor-pointer items-center justify-center rounded border border-[#c99a3b] bg-[#2f2010] text-sm font-extrabold text-[#ffe699] hover:bg-[#5c3e16]" style={{fontFamily: "'Cinzel', serif"}}>{n}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER BAWAH: PILIH LORD (8x2) + DESKRIPSI (8-slot atas tetap kelihatan!) */}
      {popup === 'lords' && (
        <div className="absolute right-0 bottom-0 left-0 z-40 flex h-[47cqh] flex-col gap-[clamp(4px,0.9cqh,8px)] border-t-2 border-[#c99a3b] bg-[#140d06]/96 px-[clamp(8px,1.8cqw,20px)] py-[clamp(6px,1.2cqh,10px)] shadow-[0_-12px_32px_rgba(0,0,0,0.88)] backdrop-blur-[2px]">
          {/* ATAS: Grid 8 kolom × 2 baris (16 karakter) */}
          <div className="grid min-h-0 flex-[1.65] grid-cols-8 grid-rows-2 gap-[clamp(3px,0.6cqw,7px)]">
            {AI_LORDS.slice(0, 16).map((lord) => {
              const isInspected = lord.id === inspectedLord.id;
              return (
                <button
                  key={lord.id}
                  type="button"
                  onClick={() => assignLordToSelected(lord.id)}
                  onMouseEnter={() => setInspectedLordId(lord.id)}
                  className={`eoc-menu-press flex min-h-0 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[3px] border p-[clamp(2px,0.4cqh,4px)] transition-colors ${
                    isInspected
                      ? 'border-[#ffe28a] bg-[#4d3313]/95'
                      : 'border-[#7a5824]/80 bg-[#22160b]/90 hover:border-[#d4a64a]'
                  }`}
                >
                  <div className="aspect-square min-h-0 flex-1 overflow-hidden rounded-full border border-[#c99a3b]/90 bg-[#120b05]">
                    <LordPortraitSvg lordId={lord.id} className="h-full w-full" />
                  </div>
                  <span
                    className="w-full shrink-0 truncate text-center text-[clamp(6.5px,1.5cqh,10.5px)] leading-tight font-bold text-[#f7dc8c]"
                    style={{fontFamily: "'Cinzel', serif"}}
                  >
                    {lord.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* BAWAH: Deskripsi Karakter + Stats + Tombol Tutup kanan bawah */}
          <div className="flex min-h-0 flex-1 items-center gap-[clamp(8px,1.5cqw,16px)] rounded-[3px] border border-[#8f6a2e]/80 bg-[#1e140b]/95 px-[clamp(8px,1.4cqw,16px)] py-[clamp(4px,0.9cqh,8px)]">
            <div className="aspect-square h-full max-h-[82px] shrink-0 overflow-hidden rounded-full border-2 border-[#d4a64a] bg-[#120b05] shadow">
              <LordPortraitSvg lordId={inspectedLord.id} className="h-full w-full" />
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center gap-[clamp(1px,0.4cqh,4px)] overflow-y-auto">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  className="text-[clamp(10px,2.4cqh,16px)] leading-none font-extrabold text-[#fce59c]"
                  style={{fontFamily: "'Cinzel', serif"}}
                >
                  {inspectedLord.name}
                </span>
                <span
                  className="text-[clamp(8.5px,1.9cqh,13px)] font-semibold italic text-[#d9c291]"
                  style={{fontFamily: "'Crimson Pro', serif"}}
                >
                  {inspectedLord.title} · {inspectedLord.archetype}
                </span>
                <span className="inline-flex items-center gap-0.5">
                  {Array.from({length: 5}).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-[clamp(8px,1.6cqh,11px)] w-[clamp(8px,1.6cqh,11px)] ${
                        i < inspectedLord.difficultyStars ? 'fill-[#f5c84c] text-[#f5c84c]' : 'text-[#5b462a]'
                      }`}
                    />
                  ))}
                </span>
              </div>

              <p
                className="line-clamp-2 text-[clamp(8.5px,1.95cqh,13px)] leading-snug text-[#efe0bc]"
                style={{fontFamily: "'Crimson Pro', serif"}}
              >
                {inspectedLord.description}
              </p>

              <div className="flex items-center gap-3 text-[clamp(7.5px,1.6cqh,11px)] font-bold text-[#e5cfa0]">
                <span>ATK <strong className="text-[#ff9c7a]">{Math.round(inspectedLord.aggression * 100)}%</strong></span>
                <span>ECO <strong className="text-[#9be894]">{Math.round(inspectedLord.economyFocus * 100)}%</strong></span>
                <span>CASTLE <strong className="text-[#ffd97a]">{Math.round(inspectedLord.castleStrength * 100)}%</strong></span>
              </div>
            </div>

            <button
              type="button"
              aria-label="Tutup daftar Lord"
              title="Tutup"
              {...menuPressEvents}
              onClick={() => {
                onUiClick();
                setPopup('none');
              }}
              className="eoc-menu-press flex h-[clamp(30px,7.8cqh,46px)] w-[clamp(30px,7.8cqh,46px)] shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-2 border-[#c99a3b] bg-[#361611] text-[#fae8b4] shadow"
            >
              <X className="h-[58%] w-[58%]" strokeWidth={2.8} />
            </button>
          </div>
        </div>
      )}

      {/* POPUP: MEJA BUNDAR WAR-TABLE ALLIANCES */}
      {popup === 'alliances' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-3 backdrop-blur-[3px]"
          onClick={(e) => { if (e.target === e.currentTarget) setPopup('none'); }}
        >
          <div className="relative flex h-[clamp(264px,85cqh,560px)] w-full max-w-[min(94cqw,860px)] flex-col overflow-hidden rounded-[5px] border-2 border-[#d4a449] bg-[#120b05] shadow-[0_24px_64px_rgba(0,0,0,0.95),inset_0_0_0_1px_rgba(255,232,160,0.28)]">
            <svg className="top-0 left-0 pointer-events-none absolute z-30 h-7 w-7 text-[#d4a64a] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" viewBox="0 0 60 60" fill="none"><path d="M2,2 L44,2 C26,16 16,26 2,44 Z" fill="#181008" stroke="currentColor" strokeWidth="2.5"/><path d="M8,8 C20,8 22,20 8,28 C20,22 26,28 34,8" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="2.8" fill="#ffe896"/></svg>
            <svg className="top-0 right-0 scale-x-[-1] pointer-events-none absolute z-30 h-7 w-7 text-[#d4a64a] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" viewBox="0 0 60 60" fill="none"><path d="M2,2 L44,2 C26,16 16,26 2,44 Z" fill="#181008" stroke="currentColor" strokeWidth="2.5"/><path d="M8,8 C20,8 22,20 8,28 C20,22 26,28 34,8" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="2.8" fill="#ffe896"/></svg>

            <div
              className="eoc-wt-modal relative flex-1 touch-none overflow-hidden select-none"
              onPointerMove={onTablePointerMove}
              onPointerUp={onTablePointerUp}
              onPointerCancel={onTablePointerUp}
            >
              {/* Header badge tipis */}
              <div className="pointer-events-none absolute top-2 left-1/2 z-20 -translate-x-1/2 rounded-full border border-[#c99a3b]/80 bg-[#1a1108]/90 px-4 py-0.5 text-[clamp(8.5px,1.9cqh,12px)] font-extrabold tracking-[0.14em] text-[#f7dc8c] shadow-lg" style={{fontFamily: "'Cinzel', serif"}}>
                WAR TABLE · ALLIANCES
              </div>

              {/* Meja Bundar Kayu 3D Berbingkai Emas + Paku Keling */}
              <div aria-hidden="true" className="eoc-wt-table pointer-events-none absolute top-[53%] left-1/2 h-[66%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-[50%]">
                <div className="absolute inset-[10%] rounded-[50%] border border-[#c99a3b]/35" />
                <div className="absolute inset-[24%] rounded-[50%] border border-[#c99a3b]/22" />
                {[0,45,90,135,180,225,270,315].map((deg) => (
                  <span key={deg} className="absolute top-1/2 left-1/2 h-2 w-2 rounded-full border border-[#3a2205] bg-[radial-gradient(circle_at_35%_35%,#fff2b0,#a87418)] shadow" style={{transform: `translate(-50%,-50%) rotate(${deg}deg) translateY(-1050%)`, opacity: 0.7}} />
                ))}
              </div>

              {/* Kipas warna tim dari tengah */}
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <defs>
                  <radialGradient id="eocWtFade" cx="50%" cy="52%" r="48%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                    <stop offset="70%" stopColor="#ffffff" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
                  </radialGradient>
                  <mask id="eocWtMask"><rect width="100" height="100" fill="url(#eocWtFade)" /></mask>
                </defs>
                <g mask="url(#eocWtMask)">
                  {rows.map((r) => {
                    if (r.type === 'empty') return null;
                    const vt = visibleTeam(r.slotIndex);
                    if (!vt) return null;
                    const sx = parseFloat(TABLE_SEAT_POS[r.slotIndex].left);
                    const sy = parseFloat(TABLE_SEAT_POS[r.slotIndex].top);
                    const ang = Math.atan2(sy - 50, sx - 50);
                    const half = 0.34, R = 92;
                    const x1 = 50 + Math.cos(ang - half) * R, y1 = 50 + Math.sin(ang - half) * R;
                    const x2 = 50 + Math.cos(ang + half) * R, y2 = 50 + Math.sin(ang + half) * R;
                    return <polygon key={r.slotIndex} points={`50,50 ${x1},${y1} ${x2},${y2}`} fill={TEAM_WEDGE_HEX[vt]} />;
                  })}
                </g>
              </svg>

              {/* Gerbang Besi Portcullis Tempa Tengah */}
              <div
                className={`pointer-events-none absolute top-[52%] left-1/2 z-10 flex h-[clamp(44px,16cqh,74px)] w-[clamp(38px,13.5cqh,62px)] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-t-[10px] rounded-b-[3px] border-2 transition-all ${
                  dropTarget === 'gate'
                    ? 'scale-110 border-[#ffe690] bg-[radial-gradient(circle,#7a2318,#260805)] shadow-[0_0_26px_rgba(255,190,65,0.95)]'
                    : draggingSlot !== null
                      ? 'border-[#e89c78] bg-[radial-gradient(circle,#4d1b13,#1a0a07)] shadow-[0_0_16px_rgba(239,68,68,0.6)]'
                      : 'border-[#c99a3b] bg-[radial-gradient(circle,#2f2114,#120b05)] shadow-[0_6px_16px_rgba(0,0,0,0.9),inset_0_2px_6px_rgba(0,0,0,0.85)]'
                }`}
              >
                <svg viewBox="0 0 40 46" className="h-[84%] w-[84%]" aria-hidden="true">
                  <defs>
                    <linearGradient id="eocGateMetal" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#6e5631" />
                      <stop offset="45%" stopColor="#e8c878" />
                      <stop offset="100%" stopColor="#5e4520" />
                    </linearGradient>
                  </defs>
                  <path d="M5 10 H35 M5 19 H35 M5 28 H35 M5 36 H35" stroke="url(#eocGateMetal)" strokeWidth="2.8" />
                  <path d="M9 5 V39 L9 44 M16 5 V39 L16 44 M24 5 V39 L24 44 M31 5 V39 L31 44" stroke="url(#eocGateMetal)" strokeWidth="2.8" strokeLinecap="round" />
                  <circle cx="9" cy="10" r="1.4" fill="#fff2b0" /><circle cx="31" cy="10" r="1.4" fill="#fff2b0" />
                  <circle cx="9" cy="28" r="1.4" fill="#fff2b0" /><circle cx="31" cy="28" r="1.4" fill="#fff2b0" />
                </svg>
              </div>

              {/* 8 Kursi Pemain dengan Frame Emas Tempa + Pita Nama */}
              {rows.map((r) => {
                if (r.type === 'empty') return null;
                const pos = TABLE_SEAT_POS[r.slotIndex];
                const isHuman = r.type === 'human';
                const lord = AI_LORDS.find((l) => l.id === r.lordId);
                const vt = visibleTeam(r.slotIndex);
                const isDrag = draggingSlot === r.slotIndex;
                const isHit = dropTarget === r.slotIndex;
                return (
                  <div
                    key={r.slotIndex}
                    onPointerDown={(e) => {
                      e.currentTarget.parentElement?.setPointerCapture?.(e.pointerId);
                      const rect = e.currentTarget.parentElement!.getBoundingClientRect();
                      setDraggingSlot(r.slotIndex);
                      setDragPos({x: e.clientX - rect.left, y: e.clientY - rect.top});
                      setDropTarget(null);
                    }}
                    className={`absolute z-20 flex -translate-x-1/2 -translate-y-1/2 cursor-grab flex-col items-center gap-0.5 active:cursor-grabbing ${isDrag ? 'opacity-35' : 'opacity-100'}`}
                    style={{left: pos.left, top: pos.top}}
                  >
                    <div
                      className={`eoc-wt-portrait relative h-[clamp(40px,14cqh,72px)] w-[clamp(40px,14cqh,72px)] overflow-hidden rounded-[4px] bg-[radial-gradient(circle_at_50%_30%,#382716,#120b05)] transition-transform ${
                        isHit ? 'scale-110 !border-[#fff2a8] shadow-[0_0_20px_rgba(255,216,96,0.95)]' : ''
                      }`}
                    >
                      {isHuman ? (
                        <img src={playerBannerSrc} alt="Human" draggable={false} className="pointer-events-none h-full w-full object-contain p-0.5" />
                      ) : lord ? (
                        <LordPortraitSvg lordId={lord.id} className="pointer-events-none h-full w-full" />
                      ) : null}
                      {vt && (
                        <span
                          className="pointer-events-none absolute top-0 left-0 flex h-[clamp(15px,4cqh,21px)] w-[clamp(15px,4cqh,21px)] items-center justify-center rounded-br-[4px] border-r border-b border-[#fff2a8]/80 text-[clamp(8px,2cqh,11px)] font-extrabold text-white shadow"
                          style={{backgroundColor: TEAM_HEX[vt]}}
                        >
                          {TEAM_SYM[vt]}
                        </span>
                      )}
                    </div>
                    <span
                      className="max-w-[clamp(78px,13.5cqw,126px)] truncate rounded-[2px] border border-[#8f6829]/70 bg-[#120b05]/92 px-2 py-[1px] text-center text-[clamp(7.5px,1.8cqh,11.5px)] font-extrabold shadow"
                      style={{fontFamily: "'Cinzel', serif", color: vt ? TEAM_NAME_COLOR[vt] : (isHuman ? '#ffe8a3' : '#f3e4c3')}}
                    >
                      {isHuman ? 'Human' : (lord?.name ?? 'AI')}
                    </span>
                  </div>
                );
              })}

              {/* Ghost drag */}
              {draggingSlot !== null && dragPos && (
                <div
                  className="eoc-wt-portrait pointer-events-none absolute z-30 h-[clamp(38px,12.5cqh,62px)] w-[clamp(38px,12.5cqh,62px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[4px] bg-[#160f08]/90 !border-[#ffe690]"
                  style={{left: dragPos.x, top: dragPos.y}}
                >
                  {rows[draggingSlot]?.type === 'human' ? (
                    <img src={playerBannerSrc} alt="" className="h-full w-full object-contain p-0.5" />
                  ) : (
                    <LordPortraitSvg lordId={rows[draggingSlot]?.lordId ?? AI_LORDS[0].id} className="h-full w-full" />
                  )}
                </div>
              )}
            </div>

            {/* Footer Besi Tempa */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-[#c99a3b] bg-[linear-gradient(180deg,#261a0e_0%,#120b05_100%)] px-3 py-1.5 shadow-[inset_0_1px_0_rgba(255,232,165,0.2)]">
              <p className="truncate text-[clamp(9px,2cqh,13px)] font-semibold text-[#f3e1bc]" style={{fontFamily: "'Crimson Pro', serif"}}>
                {draggingSlot !== null ? 'Drop player on center gate to leave a team' : 'Click and drag player over another to make teams'}
              </p>
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" onClick={() => { onUiClick(); setAllianceOf({}); onChangeTeamRule('none'); }} className="eoc-menu-press cursor-pointer rounded-[3px] border border-[#c06050] bg-gradient-to-b from-[#6e241b] to-[#3b120d] px-2.5 py-1 text-[clamp(8px,1.8cqh,11px)] font-bold text-[#ffe2db]" style={{fontFamily: "'Cinzel', serif"}}>Reset</button>
                <button type="button" aria-label="Done" onClick={() => { onUiClick(); setPopup('none'); }} className="eoc-menu-press inline-flex cursor-pointer items-center justify-center rounded-[3px] border border-[#ffe38a] bg-gradient-to-b from-[#3b8f4c] to-[#1d4f27] p-1.5 text-white"><Check className="h-3.5 w-3.5" strokeWidth={3} /></button>
                <button type="button" aria-label="Close" onClick={() => { onUiClick(); setPopup('none'); }} className="eoc-menu-press inline-flex cursor-pointer items-center justify-center rounded-[3px] border border-[#d4a64a] bg-gradient-to-b from-[#5e221a] to-[#2e100c] p-1.5 text-[#fae8b4]"><X className="h-3.5 w-3.5" strokeWidth={3} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
