import {useState} from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Dices,
  Swords,
} from 'lucide-react';
import {
  AI_LORDS,
  type AiLordId,
  type MapId,
} from './isoData';
import {
  BannerShieldSvg,
  DesertCitadelBackdrop,
  EmpireTitleLogo,
  FIVE_KINGDOMS,
  OrnateHeaderPlaque,
  getKingdomById,
  type BannerSymbolId,
  type KingdomCardId,
} from './MedievalUI';
import {LordPortraitSvg} from './LordPortraitSvg';
import {
  MapSceneThumbnail,
  SHOWCASE_MAPS,
  getShowcaseMapByIndex,
} from './MapSceneThumbnail';
import type {MapSizeLabel} from './NewGameWizard';

export type SlotTypeMode = 'human' | 'ai' | 'empty';
export type DifficultyLevel = 'Easy' | 'Normal' | 'Hard';
export type StartingResourcePreset = 'Low' | 'Normal' | 'High' | 'Deathmatch';
export type GameSpeedPreset = 'Slow' | 'Normal' | 'Fast' | 'Very Fast';
export type VictoryModePreset = 'Conquest' | 'King of the Hill' | 'Score';
export type TimeLimitPreset = 'None' | '30 min' | '60 min' | '90 min';
export type TeamRulePreset = 'none' | 'choice' | 'fixed';

export interface SkirmishPlayerRow {
  slotIndex: number; // 0..7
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
  showcaseMapIndex: number;
  mapSizeLabel: MapSizeLabel;
  startingRes: StartingResourcePreset;
  speedPreset: GameSpeedPreset;
  victoryMode: VictoryModePreset;
  timeLimit: TimeLimitPreset;
  teamRule: TeamRulePreset;
  allowAllies: boolean;
  onUpdateRow: (slotIndex: number, patch: Partial<SkirmishPlayerRow>) => void;
  onSelectShowcaseMap: (index: number, engineMapId: MapId) => void;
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

export function SkirmishSetupView({
  playerBannerId,
  playerBannerColor,
  selectedKingdomId,
  rows,
  showcaseMapIndex,
  mapSizeLabel,
  startingRes,
  speedPreset,
  victoryMode,
  timeLimit,
  teamRule,
  allowAllies,
  onUpdateRow,
  onSelectShowcaseMap,
  onChangeMapSize,
  onChangeStartingRes,
  onChangeSpeed,
  onChangeVictory,
  onChangeTimeLimit,
  onChangeTeamRule,
  onChangeAllowAllies,
  onBack,
  onStartGame,
  onUiClick,
}: SkirmishSetupViewProps) {
  const [flickerKey, setFlickerKey] = useState(0);
  const activeMap = getShowcaseMapByIndex(showcaseMapIndex);
  const humanKingdom = getKingdomById(selectedKingdomId);

  const switchMap = (nextIdx: number) => {
    onUiClick();
    const m = getShowcaseMapByIndex(nextIdx);
    setFlickerKey((k) => k + 1);
    onSelectShowcaseMap(m.index, m.engineMapId);
  };

  const pickRandomMap = () => {
    const r = Math.floor(Math.random() * SHOWCASE_MAPS.length);
    switchMap(r);
  };

  const cycleAiLord = (row: SkirmishPlayerRow, dir: -1 | 1) => {
    onUiClick();
    const idx = Math.max(0, AI_LORDS.findIndex((l) => l.id === row.lordId));
    const next = AI_LORDS[(idx + dir + AI_LORDS.length) % AI_LORDS.length];
    onUpdateRow(row.slotIndex, {
      lordId: next.id,
      type: row.type === 'empty' ? 'ai' : row.type,
    });
  };

  const getAiShieldMeta = (lordId: AiLordId, fallbackIdx: number) => {
    const lord = AI_LORDS.find((l) => l.id === lordId) ?? AI_LORDS[0];
    const kd = FIVE_KINGDOMS[fallbackIdx % FIVE_KINGDOMS.length];
    return {color: lord.bannerHex, symbol: kd.bannerSymbol};
  };

  return (
    <div
      className="fixed inset-0 z-30 flex h-dvh max-h-dvh w-screen max-w-full flex-col justify-between overflow-hidden"
      style={{
        paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(0.4rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(0.4rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      <DesertCitadelBackdrop variant="citadel" framed dim />

      {/* Top Header Row */}
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 px-1">
        <div className="eoc-mobile-compact-logo shrink-0">
          <EmpireTitleLogo compact />
        </div>
        <div className="flex flex-1 justify-center">
          <OrnateHeaderPlaque dark title="Skirmish Setup" />
        </div>
        <div className="hidden min-w-[170px] justify-end text-right md:flex">
          <p className="eoc-font-body text-xs italic text-[#F6E8C2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
            Choose your rivals, prepare for battle...
          </p>
        </div>
      </div>

      {/* Main Split: Player 1..8 Table (Left) + Map Preview / Game Settings / Teams (Right) */}
      <div className="relative z-10 grid min-h-0 flex-1 grid-cols-[1.22fr_0.98fr] items-stretch gap-2 overflow-hidden px-1 py-1 sm:gap-3">
        {/* LEFT: Aged Parchment 8-Player Table */}
        <div className="eoc-parchment-panel flex min-h-0 flex-col overflow-hidden rounded-lg p-1.5 text-[#231507] sm:p-2.5">
          {/* Column Headers */}
          <div className="eoc-font-body grid shrink-0 grid-cols-[1.15fr_1.1fr_0.55fr_0.75fr_0.75fr] items-center gap-1 border-b-2 border-[#7E5B2B]/65 px-1 pb-1 text-[10px] font-bold text-[#2F1D0A] sm:text-xs">
            <span>Player</span>
            <span className="text-center">Lord</span>
            <span className="text-center">Team</span>
            <span className="text-center">Type</span>
            <span className="text-center">Difficulty</span>
          </div>

          {/* 8 Rows (scroll-safe on tiny phones) */}
          <div className="flex min-h-0 flex-1 flex-col divide-y divide-[#8E6A36]/35 overflow-y-auto pr-0.5">
            {rows.map((row) => {
              const isHuman = row.slotIndex === 0 || row.type === 'human';
              const isEmpty = row.type === 'empty' && !isHuman;
              const aiMeta = getAiShieldMeta(row.lordId, row.slotIndex);
              const aiLord = AI_LORDS.find((l) => l.id === row.lordId) ?? AI_LORDS[0];

              return (
                <div
                  key={row.slotIndex}
                  className={`grid min-h-[29px] flex-1 grid-cols-[1.15fr_1.1fr_0.55fr_0.75fr_0.75fr] items-center gap-1 px-1 py-0.5 transition-colors sm:min-h-[34px] ${
                    row.slotIndex === 0
                      ? 'rounded bg-gradient-to-r from-[#F9DC87]/75 via-[#F4C858]/55 to-[#EFC04D]/40'
                      : isEmpty
                        ? 'opacity-60'
                        : 'hover:bg-[#FFF5D4]/30'
                  }`}
                >
                  {/* Shield + Player Name */}
                  <div className="flex min-w-0 items-center gap-1.5">
                    <BannerShieldSvg
                      symbol={isHuman ? playerBannerId : aiMeta.symbol}
                      colorHex={isHuman ? playerBannerColor : aiMeta.color}
                      disabled={isEmpty}
                      className="h-5 w-4 shrink-0 sm:h-6 sm:w-5"
                    />
                    <span className="eoc-font-body truncate text-[10px] font-bold text-[#221406] sm:text-xs">
                      Player {row.slotIndex + 1}
                    </span>
                  </div>

                  {/* Lord Switcher < Portrait > */}
                  <div className="flex items-center justify-center gap-0.5 sm:gap-1">
                    {row.slotIndex === 0 ? (
                      <>
                        <div className="h-5 w-5 overflow-hidden rounded border border-[#6E4B1E] bg-[#140E08] sm:h-6 sm:w-6">
                          <LordPortraitSvg
                            lordId="player"
                            accentHex={humanKingdom.bannerColor}
                            className="h-full w-full"
                          />
                        </div>
                        <span className="eoc-font-body hidden truncate text-[10px] font-bold text-[#2B1B0A] lg:inline">
                          {humanKingdom.name.split(' ')[0]}
                        </span>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label="Previous lord"
                          onClick={() => cycleAiLord(row, -1)}
                          className="eoc-btn-dark flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-sm sm:h-5 sm:w-5"
                        >
                          <ChevronLeft className="h-2.5 w-2.5" />
                        </button>
                        {isEmpty ? (
                          <span className="eoc-font-body w-7 text-center text-xs font-bold text-[#5E4526]">
                            -
                          </span>
                        ) : (
                          <div
                            className="h-5 w-5 shrink-0 overflow-hidden rounded border border-[#6E4B1E] bg-[#140E08] sm:h-6 sm:w-6"
                            title={aiLord.name}
                          >
                            <LordPortraitSvg
                              lordId={row.lordId}
                              accentHex={aiLord.bannerHex}
                              className="h-full w-full"
                            />
                          </div>
                        )}
                        <button
                          type="button"
                          aria-label="Next lord"
                          onClick={() => cycleAiLord(row, 1)}
                          className="eoc-btn-dark flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-sm sm:h-5 sm:w-5"
                        >
                          <ChevronRight className="h-2.5 w-2.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Team Dropdown */}
                  <select
                    aria-label={`Player ${row.slotIndex + 1} Team`}
                    disabled={isEmpty}
                    value={row.team}
                    onChange={(e) => {
                      onUiClick();
                      onUpdateRow(row.slotIndex, {
                        team: Number(e.target.value) as 1 | 2 | 3 | 4,
                      });
                    }}
                    className="eoc-select eoc-font-body w-full cursor-pointer rounded px-0.5 py-0 text-center text-[9.5px] font-bold disabled:opacity-45 sm:text-[11px]"
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                  </select>

                  {/* Type Dropdown */}
                  <select
                    aria-label={`Player ${row.slotIndex + 1} Type`}
                    disabled={row.slotIndex === 0}
                    value={row.slotIndex === 0 ? 'human' : row.type}
                    onChange={(e) => {
                      onUiClick();
                      onUpdateRow(row.slotIndex, {type: e.target.value as SlotTypeMode});
                    }}
                    className="eoc-select eoc-font-body w-full cursor-pointer rounded px-0.5 py-0 text-center text-[9.5px] font-bold disabled:opacity-80 sm:text-[11px]"
                  >
                    {row.slotIndex === 0 ? (
                      <option value="human">Human</option>
                    ) : (
                      <>
                        <option value="ai">AI</option>
                        <option value="empty">-</option>
                      </>
                    )}
                  </select>

                  {/* Difficulty Dropdown */}
                  <select
                    aria-label={`Player ${row.slotIndex + 1} Difficulty`}
                    disabled={isHuman || isEmpty}
                    value={row.difficulty}
                    onChange={(e) => {
                      onUiClick();
                      onUpdateRow(row.slotIndex, {
                        difficulty: e.target.value as DifficultyLevel,
                      });
                    }}
                    className="eoc-select eoc-font-body w-full cursor-pointer rounded px-0.5 py-0 text-center text-[9.5px] font-bold disabled:opacity-45 sm:text-[11px]"
                  >
                    {isHuman || isEmpty ? (
                      <option value={row.difficulty}>-</option>
                    ) : (
                      <>
                        <option value="Easy">Easy</option>
                        <option value="Normal">Normal</option>
                        <option value="Hard">Hard</option>
                      </>
                    )}
                  </select>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Map Preview + Game Settings + Teams */}
        <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto sm:gap-2">
          {/* Map Preview Card */}
          <div className="eoc-parchment-panel grid shrink-0 grid-cols-[1.2fr_0.8fr] gap-2 rounded-lg p-1.5 text-[#231507] sm:p-2.5">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="eoc-font-display text-[9.5px] font-extrabold text-[#2B1B0A] sm:text-xs">
                Map Preview
              </div>
              <div className="overflow-hidden rounded border-2 border-[#6D4B20] bg-[#140F0A]">
                <MapSceneThumbnail
                  style={activeMap.style}
                  flickerKey={`${activeMap.index}-${flickerKey}`}
                  className="h-[68px] w-full sm:h-[104px]"
                />
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  aria-label="Previous map"
                  onClick={() => switchMap(showcaseMapIndex - 1)}
                  className="eoc-btn-dark flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm"
                >
                  <ChevronLeft className="h-3 w-3" />
                </button>
                <span className="eoc-font-display min-w-[42px] text-center text-[10px] font-extrabold text-[#241506] sm:text-xs">
                  {activeMap.index + 1} / {SHOWCASE_MAPS.length}
                </span>
                <button
                  type="button"
                  aria-label="Next map"
                  onClick={() => switchMap(showcaseMapIndex + 1)}
                  className="eoc-btn-dark flex h-5 w-5 cursor-pointer items-center justify-center rounded-sm"
                >
                  <ChevronRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-center gap-1">
              <h4 className="eoc-font-display truncate text-xs font-extrabold text-[#1E1205] sm:text-sm">
                {activeMap.name}
              </h4>
              <p className="eoc-font-body line-clamp-4 text-[9.5px] leading-snug text-[#3A2611] sm:text-[11px]">
                {activeMap.description}
              </p>
            </div>
          </div>

          {/* Bottom Split: Game Settings + Teams */}
          <div className="grid min-h-0 flex-1 grid-cols-[1.35fr_0.65fr] gap-1.5 sm:gap-2">
            {/* Game Settings */}
            <div className="eoc-parchment-panel flex flex-col justify-between gap-1 rounded-lg p-1.5 text-[#231507] sm:p-2.5">
              <p className="eoc-font-display border-b border-[#7E5B2B]/45 pb-0.5 text-center text-[9.5px] font-extrabold sm:text-xs">
                Game Settings
              </p>
              <div className="eoc-font-body flex flex-col gap-0.5 text-[9.5px] font-bold sm:gap-1 sm:text-[11px]">
                <label className="grid grid-cols-[1fr_1fr] items-center gap-1">
                  <span>Map Size:</span>
                  <select
                    value={mapSizeLabel}
                    onChange={(e) => {
                      onUiClick();
                      onChangeMapSize(e.target.value as MapSizeLabel);
                    }}
                    className="eoc-select cursor-pointer rounded px-1 py-0 text-[9.5px] font-bold sm:text-[11px]"
                  >
                    <option value="Small">Small</option>
                    <option value="Medium">Medium</option>
                    <option value="Large">Large</option>
                    <option value="Huge">Huge</option>
                  </select>
                </label>
                <label className="grid grid-cols-[1fr_1fr] items-center gap-1">
                  <span>Starting Resources:</span>
                  <select
                    value={startingRes}
                    onChange={(e) => {
                      onUiClick();
                      onChangeStartingRes(e.target.value as StartingResourcePreset);
                    }}
                    className="eoc-select cursor-pointer rounded px-1 py-0 text-[9.5px] font-bold sm:text-[11px]"
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Deathmatch">Deathmatch</option>
                  </select>
                </label>
                <label className="grid grid-cols-[1fr_1fr] items-center gap-1">
                  <span>Game Speed:</span>
                  <select
                    value={speedPreset}
                    onChange={(e) => {
                      onUiClick();
                      onChangeSpeed(e.target.value as GameSpeedPreset);
                    }}
                    className="eoc-select cursor-pointer rounded px-1 py-0 text-[9.5px] font-bold sm:text-[11px]"
                  >
                    <option value="Slow">Slow</option>
                    <option value="Normal">Normal</option>
                    <option value="Fast">Fast</option>
                    <option value="Very Fast">Very Fast</option>
                  </select>
                </label>
                <label className="grid grid-cols-[1fr_1fr] items-center gap-1">
                  <span>Victory Condition:</span>
                  <select
                    value={victoryMode}
                    onChange={(e) => {
                      onUiClick();
                      onChangeVictory(e.target.value as VictoryModePreset);
                    }}
                    className="eoc-select cursor-pointer rounded px-1 py-0 text-[9.5px] font-bold sm:text-[11px]"
                  >
                    <option value="Conquest">Conquest</option>
                    <option value="King of the Hill">King of the Hill</option>
                    <option value="Score">Score</option>
                  </select>
                </label>
                <label className="grid grid-cols-[1fr_1fr] items-center gap-1">
                  <span>Time Limit:</span>
                  <select
                    value={timeLimit}
                    onChange={(e) => {
                      onUiClick();
                      onChangeTimeLimit(e.target.value as TimeLimitPreset);
                    }}
                    className="eoc-select cursor-pointer rounded px-1 py-0 text-[9.5px] font-bold sm:text-[11px]"
                  >
                    <option value="None">None</option>
                    <option value="30 min">30 min</option>
                    <option value="60 min">60 min</option>
                    <option value="90 min">90 min</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Teams Radio Panel */}
            <div className="eoc-parchment-panel flex flex-col justify-between gap-1 rounded-lg p-1.5 text-[#231507] sm:p-2.5">
              <p className="eoc-font-display border-b border-[#7E5B2B]/45 pb-0.5 text-center text-[9.5px] font-extrabold sm:text-xs">
                Teams
              </p>
              <div className="eoc-font-body flex flex-col gap-1 text-[9.5px] font-bold sm:text-[11px]">
                {([
                  {id: 'none', label: 'No Teams'},
                  {id: 'choice', label: 'Teams by Choice'},
                  {id: 'fixed', label: 'Fixed Teams'},
                ] as const).map((opt) => (
                  <label key={opt.id} className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      name="eoc-team-rule"
                      checked={teamRule === opt.id}
                      onChange={() => {
                        onUiClick();
                        onChangeTeamRule(opt.id);
                      }}
                      className="h-3 w-3 accent-[#C9881B]"
                    />
                    <span className="truncate">{opt.label}</span>
                  </label>
                ))}
              </div>
              <label className="eoc-font-body flex cursor-pointer items-center gap-1.5 border-t border-[#7E5B2B]/40 pt-1 text-[9.5px] font-bold sm:text-[11px]">
                <input
                  type="checkbox"
                  checked={allowAllies}
                  onChange={(e) => {
                    onUiClick();
                    onChangeAllowAllies(e.target.checked);
                  }}
                  className="eoc-checkbox"
                />
                <span>Allies</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 px-1 pt-0.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onUiClick();
              onBack();
            }}
            className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-bold sm:min-w-[140px] sm:py-2 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#F2CB6B]" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={pickRandomMap}
            className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold sm:px-5 sm:py-2 sm:text-sm"
          >
            <Dices className="h-3.5 w-3.5 text-[#F2CB6B]" />
            <span>Random Map</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onUiClick();
            onStartGame();
          }}
          className="eoc-btn-crimson eoc-font-display eoc-mobile-btn inline-flex min-w-[155px] cursor-pointer items-center justify-center gap-2 rounded-md px-6 py-1.5 text-xs font-extrabold sm:min-w-[215px] sm:py-2.5 sm:text-sm"
        >
          <Swords className="h-4 w-4 text-[#F7DC94]" />
          <span>Start Game</span>
        </button>
      </div>
    </div>
  );
}
