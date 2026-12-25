import {useState} from 'react';
import {AI_LORDS, type AiLordId, type MapId} from './isoData';
import {
  BannerShieldSvg,
  FIVE_KINGDOMS,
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
import {AssetFrame, AssetHitbox, EOC_ASSETS} from './AssetFrame';
import {EXTRACTED_DECORATIONS, EXTRACTED_ICONS} from './extractedAssets';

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

/** Exact vertical positions matching the 8 rows in skirmish_setup_3e925b73.png */
const ROW_RECTS: ReadonlyArray<{top: string; height: string; midY: string}> = [
  {top: '30.5%', height: '7.1%', midY: '34.05%'},
  {top: '38.0%', height: '7.1%', midY: '41.55%'},
  {top: '45.5%', height: '7.1%', midY: '49.05%'},
  {top: '53.0%', height: '7.0%', midY: '56.50%'},
  {top: '60.4%', height: '5.1%', midY: '62.95%'},
  {top: '65.8%', height: '5.1%', midY: '68.35%'},
  {top: '71.2%', height: '5.1%', midY: '73.75%'},
  {top: '76.6%', height: '5.1%', midY: '79.15%'},
];

const INITIAL_DEFAULTS: ReadonlyArray<{
  type: SlotTypeMode;
  lordId: AiLordId;
  team: 1 | 2 | 3 | 4;
  difficulty: DifficultyLevel;
}> = [
  {type: 'human', lordId: 'emir_tariq', team: 1, difficulty: 'Normal'},
  {type: 'ai', lordId: 'the_jackal', team: 2, difficulty: 'Hard'},
  {type: 'ai', lordId: 'emir_tariq', team: 3, difficulty: 'Normal'},
  {type: 'ai', lordId: 'lady_valeria', team: 4, difficulty: 'Easy'},
  {type: 'empty', lordId: 'lord_vane', team: 1, difficulty: 'Normal'},
  {type: 'empty', lordId: 'kaelen_mason', team: 2, difficulty: 'Normal'},
  {type: 'empty', lordId: 'malakor', team: 3, difficulty: 'Hard'},
  {type: 'empty', lordId: 'the_jackal', team: 4, difficulty: 'Easy'},
];

const TEAM_RADIO_TOPS: Record<TeamRulePreset, string> = {
  none: '64.6%',
  choice: '68.4%',
  fixed: '72.2%',
};

export function SkirmishSetupView({
  playerBannerId,
  playerBannerColor,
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

  return (
    <AssetFrame src={EOC_ASSETS.skirmishSetup} alt="Skirmish Setup">
      {/* LEFT TABLE: 8 Interactive Player Rows overlaid on exact artwork */}
      {rows.map((row) => {
        const rect = ROW_RECTS[row.slotIndex];
        const def = INITIAL_DEFAULTS[row.slotIndex];
        if (!rect || !def) return null;

        const isHuman = row.slotIndex === 0 || row.type === 'human';
        const isEmpty = row.type === 'empty' && !isHuman;
        const aiLord = AI_LORDS.find((l) => l.id === row.lordId) ?? AI_LORDS[0];
        const lordChanged = row.slotIndex > 0 && (row.lordId !== def.lordId || row.type !== def.type);
        const teamChanged = row.team !== def.team || (row.slotIndex >= 4 && !isEmpty);
        const typeChanged = row.slotIndex > 0 && row.type !== def.type;
        const diffChanged = row.slotIndex > 0 && (row.difficulty !== def.difficulty || row.type !== def.type);
        const showCustomBanner =
          row.slotIndex === 0 &&
          (playerBannerId !== 'crown' || playerBannerColor.toLowerCase() !== '#1e3a70');

        return (
          <div key={row.slotIndex}>
            {/* Optional custom Player 1 shield tint when user picked non-default banner */}
            {showCustomBanner && (
              <div
                className="pointer-events-none absolute flex items-center justify-center"
                style={{left: '4.4%', top: rect.top, width: '3.6%', height: rect.height}}
              >
                <BannerShieldSvg
                  symbol={playerBannerId}
                  colorHex={playerBannerColor}
                  className="h-[82%] w-auto"
                />
              </div>
            )}

            {/* Lord < Portrait > controls for slots 2..8 */}
            {row.slotIndex > 0 && (
              <>
                <AssetHitbox
                  aria-label={`Player ${row.slotIndex + 1} Previous Lord`}
                  left="18.2%"
                  top={rect.top}
                  width="2.1%"
                  height={rect.height}
                  variant="subtle"
                  onClick={() => cycleAiLord(row, -1)}
                />
                {lordChanged && (
                  <div
                    className="pointer-events-none absolute flex items-center justify-center rounded-[3px] bg-[#E2C692] px-[0.2%]"
                    style={{left: '20.6%', top: rect.top, width: '5.3%', height: rect.height}}
                  >
                    {isEmpty ? (
                      <span className="eoc-font-body text-[clamp(8px,1vw,12px)] font-bold text-[#5B4121]">
                        -
                      </span>
                    ) : (
                      <div className="flex h-[88%] items-center justify-center gap-0.5 overflow-hidden rounded border border-[#6E4B1E] bg-[#140E08]">
                        <LordPortraitSvg
                          lordId={row.lordId}
                          accentHex={aiLord.bannerHex}
                          className="h-full w-auto"
                        />
                      </div>
                    )}
                  </div>
                )}
                {row.slotIndex >= 4 && !isEmpty && !lordChanged && (
                  <div
                    className="pointer-events-none absolute flex items-center justify-center rounded-[3px] bg-[#E2C692]"
                    style={{left: '20.6%', top: rect.top, width: '5.3%', height: rect.height}}
                  >
                    <LordPortraitSvg
                      lordId={row.lordId}
                      accentHex={aiLord.bannerHex}
                      className="h-[86%] w-auto rounded border border-[#6E4B1E] bg-[#140E08]"
                    />
                  </div>
                )}
                {row.slotIndex >= 4 && !isEmpty && (
                  <div
                    className="pointer-events-none absolute flex items-center justify-center"
                    style={{left: '4.4%', top: rect.top, width: '3.6%', height: rect.height}}
                  >
                    <BannerShieldSvg
                      symbol={FIVE_KINGDOMS[row.slotIndex % FIVE_KINGDOMS.length].bannerSymbol}
                      colorHex={aiLord.bannerHex}
                      className="h-[82%] w-auto"
                    />
                  </div>
                )}
                <AssetHitbox
                  aria-label={`Player ${row.slotIndex + 1} Next Lord`}
                  left="26.3%"
                  top={rect.top}
                  width="2.1%"
                  height={rect.height}
                  variant="subtle"
                  onClick={() => cycleAiLord(row, 1)}
                />
              </>
            )}

            {/* Team Dropdown */}
            <select
              aria-label={`Player ${row.slotIndex + 1} Team`}
              disabled={isEmpty}
              value={row.team}
              onChange={(e) => {
                onUiClick();
                onUpdateRow(row.slotIndex, {team: Number(e.target.value) as 1 | 2 | 3 | 4});
              }}
              className={`eoc-font-body absolute -translate-y-1/2 cursor-pointer rounded-[2px] px-[0.3%] text-center text-[clamp(8px,0.95vw,12px)] font-bold outline-none disabled:cursor-default ${
                teamChanged
                  ? 'border border-[#6B4A1E] bg-[#EAD2A2] text-[#221406]'
                  : 'bg-transparent text-transparent'
              }`}
              style={{left: '30.5%', top: rect.midY, width: '4.4%', height: '3.4%'}}
            >
              <option value={1} className="bg-[#EAD2A2] text-[#221406]">1</option>
              <option value={2} className="bg-[#EAD2A2] text-[#221406]">2</option>
              <option value={3} className="bg-[#EAD2A2] text-[#221406]">3</option>
              <option value={4} className="bg-[#EAD2A2] text-[#221406]">4</option>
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
              className={`eoc-font-body absolute -translate-y-1/2 cursor-pointer rounded-[2px] px-[0.3%] text-center text-[clamp(8px,0.95vw,12px)] font-bold outline-none disabled:cursor-default ${
                typeChanged
                  ? 'border border-[#6B4A1E] bg-[#EAD2A2] text-[#221406]'
                  : 'bg-transparent text-transparent'
              }`}
              style={{left: '36.8%', top: rect.midY, width: '6.8%', height: '3.4%'}}
            >
              {row.slotIndex === 0 ? (
                <option value="human" className="bg-[#EAD2A2] text-[#221406]">Human</option>
              ) : (
                <>
                  <option value="ai" className="bg-[#EAD2A2] text-[#221406]">AI</option>
                  <option value="empty" className="bg-[#EAD2A2] text-[#221406]">-</option>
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
                onUpdateRow(row.slotIndex, {difficulty: e.target.value as DifficultyLevel});
              }}
              className={`eoc-font-body absolute -translate-y-1/2 cursor-pointer rounded-[2px] px-[0.3%] text-center text-[clamp(8px,0.95vw,12px)] font-bold outline-none disabled:cursor-default ${
                diffChanged
                  ? 'border border-[#6B4A1E] bg-[#EAD2A2] text-[#221406]'
                  : 'bg-transparent text-transparent'
              }`}
              style={{left: '44.8%', top: rect.midY, width: '6.8%', height: '3.4%'}}
            >
              {isHuman || isEmpty ? (
                <option value={row.difficulty} className="bg-[#EAD2A2] text-[#221406]">-</option>
              ) : (
                <>
                  <option value="Easy" className="bg-[#EAD2A2] text-[#221406]">Easy</option>
                  <option value="Normal" className="bg-[#EAD2A2] text-[#221406]">Normal</option>
                  <option value="Hard" className="bg-[#EAD2A2] text-[#221406]">Hard</option>
                </>
              )}
            </select>
          </div>
        );
      })}

      {/* RIGHT TOP: Map Preview Card (untouched original when index 0!) */}
      {showcaseMapIndex !== 0 && (
        <>
          <div
            className="pointer-events-none absolute overflow-hidden rounded-[2px] border border-[#6D4B20] bg-[#140F0A]"
            style={{left: '55.7%', top: '28.9%', width: '29.2%', height: '24.6%'}}
          >
            <MapSceneThumbnail
              style={activeMap.style}
              flickerKey={`${activeMap.index}-${flickerKey}`}
              className="h-full w-full"
            />
          </div>
          <div
            className="eoc-font-display pointer-events-none absolute flex items-center justify-center bg-[#18110B] text-[clamp(8px,1vw,13px)] font-bold text-[#F5DEAA]"
            style={{left: '67.4%', top: '53.6%', width: '7.4%', height: '3.3%'}}
          >
            {activeMap.index + 1} / {SHOWCASE_MAPS.length}
          </div>
          <div
            className="eoc-parchment-panel pointer-events-none absolute flex flex-col justify-center gap-[3%] overflow-hidden rounded-[2px] p-[0.6%] text-center text-[#221406]"
            style={{left: '86.0%', top: '28.6%', width: '10.6%', height: '25.5%'}}
          >
            <h4 className="eoc-font-display text-[clamp(8px,0.9vw,12px)] font-extrabold leading-tight">
              {activeMap.name}
            </h4>
            <p className="eoc-font-body line-clamp-5 text-[clamp(6.5px,0.72vw,9.5px)] leading-snug text-[#3A2611]">
              {activeMap.description}
            </p>
          </div>
        </>
      )}

      {/* Map Preview < > arrows */}
      <AssetHitbox
        aria-label="Previous Map"
        title="Previous Map"
        left="64.9%"
        top="53.3%"
        width="2.1%"
        height="3.9%"
        variant="subtle"
        onClick={() => switchMap(showcaseMapIndex - 1)}
      />
      <AssetHitbox
        aria-label="Next Map"
        title="Next Map"
        left="75.3%"
        top="53.3%"
        width="2.1%"
        height="3.9%"
        variant="subtle"
        onClick={() => switchMap(showcaseMapIndex + 1)}
      />

      {/* RIGHT BOTTOM LEFT: Game Settings Dropdowns (transparent when default!) */}
      <select
        aria-label="Map Size"
        value={mapSizeLabel}
        onChange={(e) => {
          onUiClick();
          onChangeMapSize(e.target.value as MapSizeLabel);
        }}
        className={`eoc-font-body absolute cursor-pointer rounded-[2px] px-[0.4%] text-[clamp(7.5px,0.9vw,11.5px)] font-bold outline-none ${
          mapSizeLabel === 'Large'
            ? 'bg-transparent text-transparent'
            : 'border border-[#6B4A1E] bg-[#E8CFA0] text-[#221406]'
        }`}
        style={{left: '67.1%', top: '64.4%', width: '10.3%', height: '3.2%'}}
      >
        <option value="Small" className="bg-[#EAD2A2] text-[#221406]">Small</option>
        <option value="Medium" className="bg-[#EAD2A2] text-[#221406]">Medium</option>
        <option value="Large" className="bg-[#EAD2A2] text-[#221406]">Large</option>
        <option value="Huge" className="bg-[#EAD2A2] text-[#221406]">Huge</option>
      </select>

      <select
        aria-label="Starting Resources"
        value={startingRes}
        onChange={(e) => {
          onUiClick();
          onChangeStartingRes(e.target.value as StartingResourcePreset);
        }}
        className={`eoc-font-body absolute cursor-pointer rounded-[2px] px-[0.4%] text-[clamp(7.5px,0.9vw,11.5px)] font-bold outline-none ${
          startingRes === 'Normal'
            ? 'bg-transparent text-transparent'
            : 'border border-[#6B4A1E] bg-[#E8CFA0] text-[#221406]'
        }`}
        style={{left: '67.1%', top: '68.1%', width: '10.3%', height: '3.2%'}}
      >
        <option value="Low" className="bg-[#EAD2A2] text-[#221406]">Low</option>
        <option value="Normal" className="bg-[#EAD2A2] text-[#221406]">Normal</option>
        <option value="High" className="bg-[#EAD2A2] text-[#221406]">High</option>
        <option value="Deathmatch" className="bg-[#EAD2A2] text-[#221406]">Deathmatch</option>
      </select>

      <select
        aria-label="Game Speed"
        value={speedPreset}
        onChange={(e) => {
          onUiClick();
          onChangeSpeed(e.target.value as GameSpeedPreset);
        }}
        className={`eoc-font-body absolute cursor-pointer rounded-[2px] px-[0.4%] text-[clamp(7.5px,0.9vw,11.5px)] font-bold outline-none ${
          speedPreset === 'Normal'
            ? 'bg-transparent text-transparent'
            : 'border border-[#6B4A1E] bg-[#E8CFA0] text-[#221406]'
        }`}
        style={{left: '67.1%', top: '71.7%', width: '10.3%', height: '3.2%'}}
      >
        <option value="Slow" className="bg-[#EAD2A2] text-[#221406]">Slow</option>
        <option value="Normal" className="bg-[#EAD2A2] text-[#221406]">Normal</option>
        <option value="Fast" className="bg-[#EAD2A2] text-[#221406]">Fast</option>
        <option value="Very Fast" className="bg-[#EAD2A2] text-[#221406]">Very Fast</option>
      </select>

      <select
        aria-label="Victory Condition"
        value={victoryMode}
        onChange={(e) => {
          onUiClick();
          onChangeVictory(e.target.value as VictoryModePreset);
        }}
        className={`eoc-font-body absolute cursor-pointer rounded-[2px] px-[0.4%] text-[clamp(7.5px,0.9vw,11.5px)] font-bold outline-none ${
          victoryMode === 'Conquest'
            ? 'bg-transparent text-transparent'
            : 'border border-[#6B4A1E] bg-[#E8CFA0] text-[#221406]'
        }`}
        style={{left: '67.1%', top: '75.3%', width: '10.3%', height: '3.2%'}}
      >
        <option value="Conquest" className="bg-[#EAD2A2] text-[#221406]">Conquest</option>
        <option value="King of the Hill" className="bg-[#EAD2A2] text-[#221406]">King of the Hill</option>
        <option value="Score" className="bg-[#EAD2A2] text-[#221406]">Score</option>
      </select>

      <select
        aria-label="Time Limit"
        value={timeLimit}
        onChange={(e) => {
          onUiClick();
          onChangeTimeLimit(e.target.value as TimeLimitPreset);
        }}
        className={`eoc-font-body absolute cursor-pointer rounded-[2px] px-[0.4%] text-[clamp(7.5px,0.9vw,11.5px)] font-bold outline-none ${
          timeLimit === 'None'
            ? 'bg-transparent text-transparent'
            : 'border border-[#6B4A1E] bg-[#E8CFA0] text-[#221406]'
        }`}
        style={{left: '67.1%', top: '78.9%', width: '10.3%', height: '3.2%'}}
      >
        <option value="None" className="bg-[#EAD2A2] text-[#221406]">None</option>
        <option value="30 min" className="bg-[#EAD2A2] text-[#221406]">30 min</option>
        <option value="60 min" className="bg-[#EAD2A2] text-[#221406]">60 min</option>
        <option value="90 min" className="bg-[#EAD2A2] text-[#221406]">90 min</option>
      </select>

      {/* RIGHT BOTTOM RIGHT: Teams Radio Buttons + Allies Checkbox */}
      {(['none', 'choice', 'fixed'] as const).map((id) => {
        const selected = teamRule === id;
        return (
          <AssetHitbox
            key={id}
            aria-label={id === 'none' ? 'No Teams' : id === 'choice' ? 'Teams by Choice' : 'Fixed Teams'}
            left="81.1%"
            top={TEAM_RADIO_TOPS[id]}
            width="14.5%"
            height="3.4%"
            variant="subtle"
            onClick={() => {
              onUiClick();
              onChangeTeamRule(id);
            }}
          >
            {/* Replace unselected default dot or render actual extracted golden radio orb on active option */}
            {id === 'none' && !selected && (
              <img
                src={EXTRACTED_DECORATIONS.radioUnselected}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 select-none object-contain"
                style={{left: '3.8%', width: '10.2%', aspectRatio: '1 / 1'}}
              />
            )}
            {id !== 'none' && selected && (
              <img
                src={EXTRACTED_DECORATIONS.radioSelected}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 select-none object-contain"
                style={{left: '3.8%', width: '10.2%', aspectRatio: '1 / 1'}}
              />
            )}
          </AssetHitbox>
        );
      })}

      {/* Allies Checkbox */}
      <AssetHitbox
        aria-label="Allow Allies"
        aria-pressed={allowAllies}
        left="81.1%"
        top="77.9%"
        width="10.5%"
        height="4.0%"
        variant="subtle"
        onClick={() => {
          onUiClick();
          onChangeAllowAllies(!allowAllies);
        }}
      >
        {allowAllies && (
          <img
            src={EXTRACTED_ICONS.optCheckOn}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 select-none rounded-[2px] object-contain"
            style={{left: '3.4%', width: '18.5%', aspectRatio: '1 / 1'}}
          />
        )}
      </AssetHitbox>

      {/* Bottom Action Bar */}
      <AssetHitbox
        aria-label="Back"
        title="Back to Map Selection"
        left="1.5%"
        top="89.4%"
        width="16.8%"
        height="7.3%"
        onClick={() => {
          onUiClick();
          onBack();
        }}
      />
      <AssetHitbox
        aria-label="Random Map"
        title="Random Map"
        left="19.0%"
        top="89.4%"
        width="18.2%"
        height="7.3%"
        onClick={pickRandomMap}
      />
      <AssetHitbox
        aria-label="Start Game"
        title="Start Skirmish Battle"
        left="76.8%"
        top="89.4%"
        width="21.2%"
        height="7.3%"
        variant="crimson"
        onClick={() => {
          onUiClick();
          onStartGame();
        }}
      />
    </AssetFrame>
  );
}
