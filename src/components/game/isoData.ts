export type MapId =
  | 'valley_of_kings'
  | 'twin_oasis'
  | 'canyon_fortress'
  | 'iron_ridge'
  | 'salt_basin';

export type FactionId = 'aurelian' | 'ironcrest' | 'verdant' | 'ashen';

export type AiLordId =
  | 'emir_tariq'
  | 'lord_vane'
  | 'the_jackal'
  | 'lady_valeria'
  | 'kaelen_mason'
  | 'malakor';

export type StartCondition = 'standard' | 'crusader' | 'deathmatch';
export type PeaceTimeOption = 0 | 120 | 300;
export type PlayMode = 'skirmish' | 'trail' | 'freebuild';

export type BuildCategory = 'castle' | 'industry' | 'food' | 'town' | 'armory' | 'military';

export type BuildingType =
  | 'wall'
  | 'gatehouse'
  | 'watchtower'
  | 'bastion'
  | 'stockpile'
  | 'woodcutter'
  | 'quarry'
  | 'ironmine'
  | 'marketplace'
  | 'granary'
  | 'orchard'
  | 'farm'
  | 'windmill'
  | 'bakery'
  | 'hovel'
  | 'sanctuary'
  | 'armory'
  | 'fletcher'
  | 'poleturner'
  | 'blacksmith'
  | 'barracks'
  | 'mercenary'
  | 'workshop';

export type UnitType =
  | 'lord'
  | 'archer'
  | 'spearman'
  | 'swordsman'
  | 'knight'
  | 'desert_bowman'
  | 'raider'
  | 'fire_thrower'
  | 'assassin'
  | 'catapult'
  | 'ram';

export type WeaponType = 'bows' | 'spears' | 'swords' | 'armor';

export interface WeaponStock {
  bows: number;
  spears: number;
  swords: number;
  armor: number;
}

export type CommandStance = 'attack' | 'defend' | 'stand';
export type ToolMode = 'none' | 'repair' | 'demolish';
export type GamePhase = 'loading' | 'menu' | 'playing' | 'victory' | 'defeat';
export type GameSpeed = 0.5 | 1 | 1.5 | 2;
export type GraphicsQuality = 'low' | 'medium' | 'high';

export type TileTerrain = 'sand' | 'oasis' | 'water' | 'rock_ground' | 'cliff' | 'salt';
export type ResourceNodeType = 'none' | 'tree' | 'stone' | 'iron';

export type TaxRateId = 'no_tax' | 'low' | 'average' | 'high' | 'extortionate';
export type RationLevelId = 'none' | 'half' | 'normal' | 'double';

export type ExtremePowerId =
  | 'arrow_volley'
  | 'boulder_strike'
  | 'reinforcements'
  | 'field_heal';

export type TradeResource = 'wood' | 'stone' | 'iron' | 'food';

export interface Resources {
  wood: number;
  stone: number;
  iron: number;
  food: number;
  gold: number;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  size: number;
  tagline: string;
  accentHex: string;
  sandBase: string;
  sandAlt: string;
  cliffColor: string;
  traits: string[];
}

export interface FactionDefinition {
  id: FactionId;
  name: string;
  shortName: string;
  primaryHex: string;
  secondaryHex: string;
  bannerHex: string;
  bonusShort: string;
}

export interface AiLordDefinition {
  id: AiLordId;
  name: string;
  title: string;
  archetype: string;
  primaryHex: string;
  secondaryHex: string;
  bannerHex: string;
  description: string;
  difficultyStars: 1 | 2 | 3 | 4 | 5;
  aggression: number; // 0.3..1.0
  economyFocus: number; // 0.3..1.0
  castleStrength: number; // 0.3..1.0
  preferredUnits: UnitType[];
  mercenaryBias: number; // 0..1
  siegeBias: number; // 0..1
  attackWaveBase: number;
  goldBoost: number;
}

export interface PlayerSlotConfig {
  slotIndex: number;
  enabled: boolean;
  isHuman: boolean;
  team: 1 | 2 | 3 | 4;
  factionId?: FactionId;
  lordId?: AiLordId;
}

export interface SkirmishConfig {
  playMode: PlayMode;
  mapId: MapId;
  playerFaction: FactionId;
  startCondition: StartCondition;
  peaceTimeSec: PeaceTimeOption;
  slots: PlayerSlotConfig[];
  trailMissionId?: number;
  startingGold?: number;
}

export interface TrailMissionDefinition {
  id: number;
  name: string;
  subtitle: string;
  mapId: MapId;
  startCondition: StartCondition;
  peaceTimeSec: PeaceTimeOption;
  startingGold: number;
  matchupLabel: '1v1' | '1v2' | '2v2' | '1v3';
  enemies: Array<{lordId: AiLordId; team: 2 | 3 | 4; slotIndex: number}>;
  allies?: Array<{lordId: AiLordId; slotIndex: number}>;
  rewardTip: string;
}

export interface TaxRateDefinition {
  id: TaxRateId;
  label: string;
  shortLabel: string;
  popularityDelta: number;
  goldPerPopPerSec: number;
}

export interface RationLevelDefinition {
  id: RationLevelId;
  label: string;
  shortLabel: string;
  popularityDelta: number;
  foodPerPopPerSec: number;
}

export interface ExtremePowerDefinition {
  id: ExtremePowerId;
  name: string;
  shortName: string;
  cost: number;
  radius: number;
  summary: string;
  accentHex: string;
}

export interface BuildingDefinition {
  id: BuildingType;
  category: BuildCategory;
  name: string;
  shortName: string;
  cost: Partial<Resources>;
  maxHp: number;
  summary: string;
  bonusHint: string;
  hasWorker?: boolean;
  workerOutput?:
    | 'wood'
    | 'stone'
    | 'iron'
    | 'apple'
    | 'wheat'
    | 'flour'
    | 'bread'
    | 'bow'
    | 'spear'
    | 'sword_armor';
  workerYield?: number;
  popCapBonus?: number;
  popularityBonus?: number;
  range?: number;
  attackDamage?: number;
  attackCooldown?: number;
  canGarrison?: boolean;
  garrisonCap?: number;
}

export interface UnitDefinition {
  id: UnitType;
  name: string;
  shortName: string;
  cost: Partial<Resources>;
  weaponCost?: Partial<WeaponStock>;
  maxHp: number;
  damage: number;
  range: number;
  speed: number;
  attackCooldown: number;
  trainTime: number;
  buildingReq: 'barracks' | 'mercenary' | 'workshop' | 'none';
  isRanged?: boolean;
  canClimb?: boolean;
  canScaleWalls?: boolean;
  splashRadius?: number;
  buildingDamageMult?: number;
  arrowResistance?: number; // 0..1 fraction of arrow damage ignored
  goldOnly?: boolean;
}

export interface LocalGameStats {
  matchesWon: number;
  matchesPlayed: number;
  fastestVictorySeconds: number | null;
  winsByFaction: Partial<Record<FactionId, number>>;
}

export interface ExtremeTrailProgress {
  unlockedMission: number; // 1..5
  completedMissions: number[];
  skipTokens: number;
}

export interface MatchSummary {
  victory: boolean;
  elapsedSeconds: number;
  buildingsConstructed: number;
  unitsTrained: number;
  enemiesDefeated: number;
  outpostsCaptured: number;
  isNewRecord: boolean;
  trailMissionId?: number;
}

export interface SlotHudSummary {
  slotIndex: number;
  name: string;
  team: number;
  bannerHex: string;
  isHuman: boolean;
  keepHp: number;
  keepMaxHp: number;
  alive: boolean;
  unitCount: number;
  outpostCount: number;
}

export interface IsoHudSnapshot {
  phase: GamePhase;
  playMode: PlayMode;
  resources: Resources;
  weapons: WeaponStock;
  appleStock: number;
  breadStock: number;
  popularity: number; // 0..100
  popularityTarget: number;
  taxRate: TaxRateId;
  rationLevel: RationLevelId;
  taxGoldRate: number;
  foodVarietyCount: number;
  housingBonus: number;
  sanctuaryBonus: number;
  populationUsed: number;
  populationCap: number;
  workerCount: number;
  slots: SlotHudSummary[];
  playerUnits: number;
  archerCount: number;
  selectedUnitCount: number;
  armoryCount: number;
  barracksCount: number;
  mercenaryCount: number;
  workshopCount: number;
  marketplaceCount: number;
  trainingCount: number;
  trainingProgress: number;
  trainingLabel: string | null;
  stance: CommandStance;
  toolMode: ToolMode;
  selectedBuild: BuildingType | null;
  activePower: ExtremePowerId | null;
  powerCharge: number; // 0..100
  peaceTimeRemaining: number;
  elapsedSeconds: number;
  gameSpeed: GameSpeed;
  muted: boolean;
  zoom: number;
  placementNotice: string | null;
  incomingWaveBanner: string | null;
  outpostsOwned: number;
  outpostsTotal: number;
  matchSummary: MatchSummary | null;
}

export interface GridTile {
  col: number;
  row: number;
  terrain: TileTerrain;
  resource: ResourceNodeType;
  variant: number;
  reserved: boolean;
}

export interface MapOutpostSpawn {
  col: number;
  row: number;
  initialSlot: number | null; // null = neutral
}

export interface IsoMapLayout {
  id: MapId;
  size: number;
  tiles: GridTile[][];
  keepSpawns: Array<{col: number; row: number}>; // 4 slots: 0=S, 1=N, 2=W, 3=E
  outpostSpawns: MapOutpostSpawn[];
}

export const TILE_W = 76;
export const TILE_H = 38;

export const STATS_STORAGE_KEY = 'sand_and_crown_iso_stats_v1';
export const TRAIL_STORAGE_KEY = 'sand_and_crown_extreme_progress_v1';

export const MARKET_PRICES: Record<TradeResource, {buy: number; sell: number; batch: number}> = {
  wood: {buy: 16, sell: 10, batch: 20},
  stone: {buy: 26, sell: 16, batch: 20},
  iron: {buy: 48, sell: 30, batch: 15},
  food: {buy: 18, sell: 11, batch: 20},
};

export const MARKET_WEAPON_PRICES: Record<WeaponType, {buy: number; sell: number; batch: number; label: string}> = {
  bows: {buy: 28, sell: 18, batch: 1, label: 'Bow'},
  spears: {buy: 24, sell: 15, batch: 1, label: 'Spear'},
  swords: {buy: 42, sell: 26, batch: 1, label: 'Sword'},
  armor: {buy: 46, sell: 28, batch: 1, label: 'Armor'},
};

export const TAX_RATES: readonly TaxRateDefinition[] = [
  {id: 'no_tax', label: 'No Tax (Gift +)', shortLabel: '0%', popularityDelta: 12, goldPerPopPerSec: 0},
  {id: 'low', label: 'Low Tax', shortLabel: 'Low', popularityDelta: 4, goldPerPopPerSec: 0.28},
  {id: 'average', label: 'Average Tax', shortLabel: 'Avg', popularityDelta: 0, goldPerPopPerSec: 0.56},
  {id: 'high', label: 'High Tax', shortLabel: 'High', popularityDelta: -10, goldPerPopPerSec: 0.92},
  {id: 'extortionate', label: 'Extortionate', shortLabel: 'Max', popularityDelta: -22, goldPerPopPerSec: 1.45},
] as const;

export const RATION_LEVELS: readonly RationLevelDefinition[] = [
  {id: 'none', label: 'No Rations', shortLabel: 'None', popularityDelta: -20, foodPerPopPerSec: 0},
  {id: 'half', label: 'Half Rations', shortLabel: 'Half', popularityDelta: -8, foodPerPopPerSec: 0.14},
  {id: 'normal', label: 'Normal Rations', shortLabel: 'Norm', popularityDelta: 6, foodPerPopPerSec: 0.28},
  {id: 'double', label: 'Double Rations', shortLabel: '2x', popularityDelta: 18, foodPerPopPerSec: 0.54},
] as const;

export const EXTREME_POWERS: readonly ExtremePowerDefinition[] = [
  {
    id: 'arrow_volley',
    name: 'Arrow Volley',
    shortName: 'Volley',
    cost: 30,
    radius: 3.6,
    summary: 'Hujan panah cepat pada area target',
    accentHex: '#F59E0B',
  },
  {
    id: 'boulder_strike',
    name: 'Boulder Strike',
    shortName: 'Boulder',
    cost: 45,
    radius: 3.2,
    summary: 'Hantam pasukan, tembok & outpost musuh',
    accentHex: '#94A3B8',
  },
  {
    id: 'reinforcements',
    name: 'Reinforcement Squad',
    shortName: 'Squad',
    cost: 50,
    radius: 2.2,
    summary: 'Panggil 4 prajurit bantuan instan',
    accentHex: '#3B82F6',
  },
  {
    id: 'field_heal',
    name: 'Field Heal',
    shortName: 'Heal',
    cost: 35,
    radius: 4.5,
    summary: 'Pulihkan HP pasukan kawan di radius',
    accentHex: '#10B981',
  },
] as const;

export const MAPS: readonly MapDefinition[] = [
  {
    id: 'valley_of_kings',
    name: 'Valley of Kings',
    size: 64,
    tagline: '64×64 · Balanced desert basin with twin oases',
    accentHex: '#F5A623',
    sandBase: '#E2C58E',
    sandAlt: '#D8B97F',
    cliffColor: '#B58958',
    traits: ['64×64', 'Balanced', '4 Outposts'],
  },
  {
    id: 'twin_oasis',
    name: 'Twin Oasis',
    size: 64,
    tagline: '64×64 · Lush central twin lakes & palms',
    accentHex: '#2F9A70',
    sandBase: '#DCC18B',
    sandAlt: '#D1B37A',
    cliffColor: '#A8865A',
    traits: ['64×64', 'Lush Food', 'Fast Wood'],
  },
  {
    id: 'canyon_fortress',
    name: 'Canyon Fortress',
    size: 64,
    tagline: '64×64 · River crossing & cliff chokepoints',
    accentHex: '#C97B4B',
    sandBase: '#D9AE78',
    sandAlt: '#CE9F66',
    cliffColor: '#98633E',
    traits: ['64×64', 'Chokepoints', 'River Ford'],
  },
  {
    id: 'iron_ridge',
    name: 'Iron Ridge',
    size: 64,
    tagline: '64×64 · Rich iron & stone mesas, contested center',
    accentHex: '#64748B',
    sandBase: '#CFA079',
    sandAlt: '#C2916A',
    cliffColor: '#7C5342',
    traits: ['64×64', 'Rich Iron', 'Rich Stone'],
  },
  {
    id: 'salt_basin',
    name: 'Great Salt Basin',
    size: 80,
    tagline: '80×80 · Epic 4-lord salt flats & desert dunes',
    accentHex: '#38BDF8',
    sandBase: '#DFCCA1',
    sandAlt: '#D3BE90',
    cliffColor: '#9F8A6B',
    traits: ['80×80', 'Epic Scale', '6 Outposts'],
  },
] as const;

export const FACTIONS: readonly FactionDefinition[] = [
  {
    id: 'aurelian',
    name: 'Aurelian Sun',
    shortName: 'Aurelian',
    primaryHex: '#E09B1F',
    secondaryHex: '#F7F1E1',
    bannerHex: '#F5A623',
    bonusShort: 'Royal Gold & Sun Banner',
  },
  {
    id: 'ironcrest',
    name: 'Ironcrest Wardens',
    shortName: 'Ironcrest',
    primaryHex: '#2A4E82',
    secondaryHex: '#CBD5E1',
    bannerHex: '#3B82F6',
    bonusShort: 'Cobalt Steel & Strongholds',
  },
  {
    id: 'verdant',
    name: 'Verdant Nomads',
    shortName: 'Verdant',
    primaryHex: '#227D5B',
    secondaryHex: '#EFE2C6',
    bannerHex: '#22C55E',
    bonusShort: 'Emerald Oases & Swift Riders',
  },
  {
    id: 'ashen',
    name: 'Ashen Dominion',
    shortName: 'Ashen',
    primaryHex: '#A62B3A',
    secondaryHex: '#22262E',
    bannerHex: '#EF4444',
    bonusShort: 'Crimson Siege & Vanguard',
  },
] as const;

export const AI_LORDS: readonly AiLordDefinition[] = [
  {
    id: 'the_jackal',
    name: 'The Jackal',
    title: 'Scavenger Chieftain',
    archetype: 'Cheap Rush',
    primaryHex: '#8C6239',
    secondaryHex: '#D6B88A',
    bannerHex: '#D97706',
    description: 'Swarms early with Raiders and Fire Throwers from Mercenary Camps.',
    difficultyStars: 1,
    aggression: 0.72,
    economyFocus: 0.4,
    castleStrength: 0.3,
    preferredUnits: ['raider', 'desert_bowman', 'fire_thrower'],
    mercenaryBias: 0.85,
    siegeBias: 0.1,
    attackWaveBase: 5,
    goldBoost: 1.0,
  },
  {
    id: 'emir_tariq',
    name: 'Emir Tariq',
    title: 'Prince of the Dunes',
    archetype: 'Fast Raiders',
    primaryHex: '#0F766E',
    secondaryHex: '#FDE68A',
    bannerHex: '#14B8A6',
    description: 'Rapid desert bowmen, swift raiders, and cunning wall-scaling assassins.',
    difficultyStars: 2,
    aggression: 0.78,
    economyFocus: 0.65,
    castleStrength: 0.52,
    preferredUnits: ['desert_bowman', 'raider', 'assassin', 'archer'],
    mercenaryBias: 0.75,
    siegeBias: 0.25,
    attackWaveBase: 6,
    goldBoost: 1.15,
  },
  {
    id: 'kaelen_mason',
    name: 'Kaelen the Mason',
    title: 'Guild Architect',
    archetype: 'Mega Economy',
    primaryHex: '#334155',
    secondaryHex: '#F59E0B',
    bannerHex: '#64748B',
    description: 'Builds thriving stone fortresses, booming farms, and late-game legions.',
    difficultyStars: 3,
    aggression: 0.46,
    economyFocus: 1.0,
    castleStrength: 0.88,
    preferredUnits: ['spearman', 'archer', 'swordsman', 'catapult'],
    mercenaryBias: 0.2,
    siegeBias: 0.45,
    attackWaveBase: 7,
    goldBoost: 1.32,
  },
  {
    id: 'lord_vane',
    name: 'Lord Vane',
    title: 'Iron Warden',
    archetype: 'Fortress Wall',
    primaryHex: '#1D4ED8',
    secondaryHex: '#E2E8F0',
    bannerHex: '#3B82F6',
    description: 'Constructs massive ringed castles bristling with towers and bowmen.',
    difficultyStars: 4,
    aggression: 0.58,
    economyFocus: 0.75,
    castleStrength: 1.0,
    preferredUnits: ['archer', 'spearman', 'swordsman', 'knight'],
    mercenaryBias: 0.25,
    siegeBias: 0.5,
    attackWaveBase: 8,
    goldBoost: 1.38,
  },
  {
    id: 'lady_valeria',
    name: 'Lady Valeria',
    title: 'Solar Paladin',
    archetype: 'Heavy Knights',
    primaryHex: '#7E22CE',
    secondaryHex: '#FDE047',
    bannerHex: '#A855F7',
    description: 'Disciplined armies of armored Knights, Swordsmen, and bastion archers.',
    difficultyStars: 4,
    aggression: 0.74,
    economyFocus: 0.8,
    castleStrength: 0.82,
    preferredUnits: ['knight', 'swordsman', 'archer', 'catapult'],
    mercenaryBias: 0.15,
    siegeBias: 0.6,
    attackWaveBase: 9,
    goldBoost: 1.45,
  },
  {
    id: 'malakor',
    name: 'Malakor',
    title: 'Siege Sovereign',
    archetype: 'Extreme Siege',
    primaryHex: '#991B1B',
    secondaryHex: '#1F2937',
    bannerHex: '#EF4444',
    description: 'Relentless warlord combining catapult barrages, assassins, and outposts.',
    difficultyStars: 5,
    aggression: 0.96,
    economyFocus: 0.82,
    castleStrength: 0.78,
    preferredUnits: ['swordsman', 'knight', 'assassin', 'fire_thrower', 'catapult'],
    mercenaryBias: 0.6,
    siegeBias: 0.85,
    attackWaveBase: 11,
    goldBoost: 1.6,
  },
] as const;

const TRAIL_REGION_NAMES: readonly string[] = [
  'Sands of Awakening',
  'The Twin Lakes',
  'Ford of Iron',
  'Iron Ridge Siege',
  'Crown of Extremes',
  'Sunlit Outpost',
  'Red Dune Crossing',
  'Jackal’s Ambush',
  'Oasis of Blades',
  'Broken Causeway',
  'Saffron Garrison',
  'Mirage Pass',
  'Stonewell Basin',
  'Ashen Caravan',
  'Scorpion Watch',
  'Dry Riverbank',
  'Golden Spire',
  'Ramparts of Dust',
  'Twin Bastions',
  'Siege of the Ford',
  'Emerald Palms',
  'Iron Mesa Gate',
  'Saltwind Plains',
  'Vanguard’s Reach',
  'Sunburst Citadel',
  'Cracked Monolith',
  'Amber Canyon',
  'Warlord’s Bridge',
  'Shadowed Palms',
  'Crimson Horsemen',
  'Palisade of Ash',
  'Dune Keep Assault',
  'Quarry Stronghold',
  'Threefold Banner',
  'Ironcrest Stand',
  'Storm of Arrows',
  'Desert Gauntlet',
  'Gilded Bastion',
  'Sovereign’s Trail',
  'Siege of Salt Basin',
  'Scorched Ramparts',
  'Crownbreakers',
  'Ashen Vanguard',
  'Twin Warlords',
  'Pillars of Fire',
  'Final Outpost',
  'Royal Reckoning',
  'Kingslayer Ford',
  'Last Fortress',
  'Emperor of Sands',
];

const TRAIL_TIPS: readonly string[] = [
  'Build Woodcutters, Orchards, and a Watchtower near your front gate.',
  'Use Marketplace trades and Mercenary Raiders to seize central Outposts.',
  'Drag-draw stone walls across the river ford and station archers aloft!',
  'Mine Iron for Knights and breach fortified walls with Catapults.',
  'Unleash Arrow Volleys and Boulder Strikes on clustered siege engines!',
  'Balance Tax Rates & Food Rations in the Royal Ledger to keep Pop > 50.',
  'Hire Assassins from the Mercenary Camp to scale walls and ambush archers.',
  'Protect your Granary and Stockpile with a front Gatehouse & Bastion.',
];

const TRAIL_MAP_CYCLE: readonly MapId[] = [
  'valley_of_kings',
  'twin_oasis',
  'canyon_fortress',
  'iron_ridge',
  'salt_basin',
];

const TRAIL_LORD_POOL: readonly AiLordId[] = [
  'the_jackal',
  'emir_tariq',
  'kaelen_mason',
  'lord_vane',
  'lady_valeria',
  'malakor',
];

function buildTrailMissions50(): TrailMissionDefinition[] {
  const iconic: TrailMissionDefinition[] = [
    {
      id: 1,
      name: 'I · Sands of Awakening',
      subtitle: 'Defeat The Jackal in Valley of Kings',
      mapId: 'valley_of_kings',
      startCondition: 'crusader',
      peaceTimeSec: 120,
      startingGold: 1000,
      matchupLabel: '1v1',
      enemies: [{lordId: 'the_jackal', team: 2, slotIndex: 1}],
      rewardTip: TRAIL_TIPS[0],
    },
    {
      id: 2,
      name: 'II · The Twin Lakes',
      subtitle: 'Outflank Emir Tariq across Twin Oasis',
      mapId: 'twin_oasis',
      startCondition: 'crusader',
      peaceTimeSec: 120,
      startingGold: 1200,
      matchupLabel: '1v1',
      enemies: [{lordId: 'emir_tariq', team: 2, slotIndex: 1}],
      rewardTip: TRAIL_TIPS[1],
    },
    {
      id: 3,
      name: 'III · Ford of Iron',
      subtitle: 'Crush Kaelen & The Jackal in Canyon Fortress',
      mapId: 'canyon_fortress',
      startCondition: 'crusader',
      peaceTimeSec: 120,
      startingGold: 1600,
      matchupLabel: '1v2',
      enemies: [
        {lordId: 'kaelen_mason', team: 2, slotIndex: 1},
        {lordId: 'the_jackal', team: 2, slotIndex: 2},
      ],
      rewardTip: TRAIL_TIPS[2],
    },
    {
      id: 4,
      name: 'IV · Iron Ridge Siege',
      subtitle: 'Break Lord Vane & Lady Valeria with an allied Emir',
      mapId: 'iron_ridge',
      startCondition: 'deathmatch',
      peaceTimeSec: 120,
      startingGold: 2400,
      matchupLabel: '2v2',
      allies: [{lordId: 'emir_tariq', slotIndex: 2}],
      enemies: [
        {lordId: 'lord_vane', team: 2, slotIndex: 1},
        {lordId: 'lady_valeria', team: 2, slotIndex: 3},
      ],
      rewardTip: TRAIL_TIPS[3],
    },
    {
      id: 5,
      name: 'V · Crown of Extremes',
      subtitle: 'Survive Malakor, Lady Valeria & Lord Vane (80×80)',
      mapId: 'salt_basin',
      startCondition: 'deathmatch',
      peaceTimeSec: 120,
      startingGold: 3500,
      matchupLabel: '1v3',
      enemies: [
        {lordId: 'malakor', team: 2, slotIndex: 1},
        {lordId: 'lord_vane', team: 2, slotIndex: 2},
        {lordId: 'lady_valeria', team: 2, slotIndex: 3},
      ],
      rewardTip: TRAIL_TIPS[4],
    },
  ];

  const list: TrailMissionDefinition[] = [...iconic];
  for (let id = 6; id <= 50; id++) {
    const mapId = TRAIL_MAP_CYCLE[(id * 3 + Math.floor(id / 5)) % TRAIL_MAP_CYCLE.length];
    const mapDef = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
    const tier = Math.min(5, Math.floor((id - 1) / 10) + 1); // 1..5
    const pattern = id % 4; // cycles 1v1, 1v2, 2v2, 1v3

    const pickLord = (offset: number): AiLordId => {
      const minIdx = Math.min(4, Math.floor((id - 1) / 12));
      const maxIdx = Math.min(5, 2 + Math.floor(tier * 0.8));
      const span = Math.max(1, maxIdx - minIdx + 1);
      return TRAIL_LORD_POOL[minIdx + ((id * 7 + offset * 3) % span)];
    };

    let matchupLabel: '1v1' | '1v2' | '2v2' | '1v3' = '1v1';
    let enemies: TrailMissionDefinition['enemies'] = [];
    let allies: TrailMissionDefinition['allies'] | undefined;
    let startingGold = 1000 + tier * 350 + (id % 5) * 100;
    let startCondition: StartCondition = id >= 28 ? 'deathmatch' : id >= 12 ? 'crusader' : 'standard';

    if (id === 50) {
      matchupLabel = '1v3';
      startCondition = 'deathmatch';
      startingGold = 4500;
      enemies = [
        {lordId: 'malakor', team: 2, slotIndex: 1},
        {lordId: 'lady_valeria', team: 2, slotIndex: 2},
        {lordId: 'lord_vane', team: 2, slotIndex: 3},
      ];
    } else if (pattern === 1) {
      matchupLabel = '1v1';
      enemies = [{lordId: pickLord(1), team: 2, slotIndex: 1}];
      startingGold = Math.max(900, startingGold - 200);
    } else if (pattern === 2) {
      matchupLabel = '1v2';
      enemies = [
        {lordId: pickLord(1), team: 2, slotIndex: 1},
        {lordId: pickLord(2), team: 2, slotIndex: 2},
      ];
    } else if (pattern === 3) {
      matchupLabel = '2v2';
      allies = [{lordId: pickLord(0), slotIndex: 2}];
      enemies = [
        {lordId: pickLord(1), team: 2, slotIndex: 1},
        {lordId: pickLord(3), team: 2, slotIndex: 3},
      ];
    } else {
      matchupLabel = '1v3';
      enemies = [
        {lordId: pickLord(1), team: 2, slotIndex: 1},
        {lordId: pickLord(2), team: 2, slotIndex: 2},
        {lordId: pickLord(3), team: 2, slotIndex: 3},
      ];
      startingGold += 600;
      if (id >= 18) startCondition = 'deathmatch';
    }

    const title = TRAIL_REGION_NAMES[id - 1] ?? `Desert Siege ${id}`;
    const enemyNames = enemies
      .map((e) => AI_LORDS.find((l) => l.id === e.lordId)?.name ?? e.lordId)
      .join(' & ');

    list.push({
      id,
      name: `${id} · ${title}`,
      subtitle: `${matchupLabel} vs ${enemyNames} on ${mapDef.name}`,
      mapId: id === 50 ? 'salt_basin' : mapId,
      startCondition,
      peaceTimeSec: id >= 36 ? 0 : 120,
      startingGold,
      matchupLabel,
      enemies,
      allies,
      rewardTip: TRAIL_TIPS[(id - 1) % TRAIL_TIPS.length],
    });
  }
  return list;
}

export const TRAIL_MISSIONS: readonly TrailMissionDefinition[] = buildTrailMissions50();

export function getTrailMissionById(id: number): TrailMissionDefinition {
  return TRAIL_MISSIONS.find((m) => m.id === id) ?? TRAIL_MISSIONS[0];
}

export const START_CONDITION_RESOURCES: Record<StartCondition, Resources> = {
  standard: {wood: 200, stone: 130, iron: 30, food: 90, gold: 280},
  crusader: {wood: 300, stone: 230, iron: 75, food: 160, gold: 1000},
  deathmatch: {wood: 700, stone: 650, iron: 260, food: 380, gold: 3500},
};

export const START_CONDITION_WEAPONS: Record<StartCondition, WeaponStock> = {
  standard: {bows: 3, spears: 3, swords: 1, armor: 1},
  crusader: {bows: 6, spears: 6, swords: 4, armor: 4},
  deathmatch: {bows: 16, spears: 16, swords: 12, armor: 12},
};

export const BUILD_CATEGORIES: ReadonlyArray<{id: BuildCategory; label: string}> = [
  {id: 'castle', label: 'Castle'},
  {id: 'industry', label: 'Industry'},
  {id: 'food', label: 'Food'},
  {id: 'town', label: 'Town'},
  {id: 'armory', label: 'Weapons'},
  {id: 'military', label: 'Military'},
] as const;

export const BUILDINGS: readonly BuildingDefinition[] = [
  // CASTLE
  {
    id: 'wall',
    category: 'castle',
    name: 'Stone Wall',
    shortName: 'Wall',
    cost: {stone: 10},
    maxHp: 380,
    summary: 'Drag across tiles to draw walls. Archers can climb!',
    bonusHint: 'Drag-to-draw connected battlements',
    canGarrison: true,
    garrisonCap: 1,
  },
  {
    id: 'gatehouse',
    category: 'castle',
    name: 'Gatehouse',
    shortName: 'Gate',
    cost: {wood: 15, stone: 30},
    maxHp: 520,
    summary: 'Auto-opens for allies, blocks enemy troops',
    bonusHint: 'Connects seamlessly with stone walls',
  },
  {
    id: 'watchtower',
    category: 'castle',
    name: 'Watchtower',
    shortName: 'Tower',
    cost: {wood: 20, stone: 42, gold: 18},
    maxHp: 420,
    summary: 'Garrison archers for +2.5 range & protection',
    bonusHint: 'Fires defensive arrows automatically',
    range: 8.4,
    attackDamage: 16,
    attackCooldown: 0.9,
    canGarrison: true,
    garrisonCap: 3,
  },
  {
    id: 'bastion',
    category: 'castle',
    name: 'Grand Bastion',
    shortName: 'Bastion',
    cost: {wood: 35, stone: 85, gold: 45},
    maxHp: 780,
    summary: 'Massive fortress tower holding 6 elevated troops',
    bonusHint: 'Heavy HP & wide firing arc',
    range: 9.8,
    attackDamage: 24,
    attackCooldown: 0.72,
    canGarrison: true,
    garrisonCap: 6,
  },
  // INDUSTRY
  {
    id: 'stockpile',
    category: 'industry',
    name: 'Stockpile',
    shortName: 'Stock',
    cost: {wood: 16},
    maxHp: 220,
    summary: 'Drop-off depot for Wood, Stone & Iron workers',
    bonusHint: 'Place close to resources for faster output',
  },
  {
    id: 'woodcutter',
    category: 'industry',
    name: 'Woodcutter Hut',
    shortName: 'Lumber',
    cost: {wood: 22, gold: 8},
    maxHp: 160,
    summary: 'Spawns a worker chopping nearby palms to Stockpile',
    bonusHint: 'Faster near both trees & Stockpile',
    hasWorker: true,
    workerOutput: 'wood',
    workerYield: 14,
  },
  {
    id: 'quarry',
    category: 'industry',
    name: 'Stone Quarry',
    shortName: 'Quarry',
    cost: {wood: 38, gold: 16},
    maxHp: 220,
    summary: 'Worker hauls stone blocks from rock deposits',
    bonusHint: 'Best near stone outcrops & Stockpile',
    hasWorker: true,
    workerOutput: 'stone',
    workerYield: 12,
  },
  {
    id: 'ironmine',
    category: 'industry',
    name: 'Iron Mine',
    shortName: 'Iron',
    cost: {wood: 44, stone: 12, gold: 26},
    maxHp: 230,
    summary: 'Extracts Iron ore for Knights & heavy armor',
    bonusHint: 'Place near dark Iron veins',
    hasWorker: true,
    workerOutput: 'iron',
    workerYield: 9,
  },
  {
    id: 'marketplace',
    category: 'industry',
    name: 'Marketplace',
    shortName: 'Market',
    cost: {wood: 36, gold: 30},
    maxHp: 190,
    summary: 'Unlocks instant Buy/Sell trading for Gold',
    bonusHint: 'Trade Wood, Stone, Iron & Food anytime',
  },
  // FOOD
  {
    id: 'granary',
    category: 'food',
    name: 'Granary',
    shortName: 'Granary',
    cost: {wood: 24},
    maxHp: 210,
    summary: 'Food drop-off store for Apple & Bread workers',
    bonusHint: 'Place near farms & bakeries',
  },
  {
    id: 'orchard',
    category: 'food',
    name: 'Apple Orchard',
    shortName: 'Apple',
    cost: {wood: 22, gold: 10},
    maxHp: 130,
    summary: 'Fast early Apple supply carried to Granary',
    bonusHint: '+50% yield on oasis grass',
    hasWorker: true,
    workerOutput: 'apple',
    workerYield: 14,
  },
  {
    id: 'farm',
    category: 'food',
    name: 'Wheat Farm',
    shortName: 'Wheat',
    cost: {wood: 28, gold: 12},
    maxHp: 135,
    summary: 'Harvests wheat for Windmill -> Bakery bread chain',
    bonusHint: 'Feeds your Windmills & Bakeries',
    hasWorker: true,
    workerOutput: 'wheat',
    workerYield: 12,
  },
  {
    id: 'windmill',
    category: 'food',
    name: 'Windmill',
    shortName: 'Mill',
    cost: {wood: 46, stone: 22, gold: 22},
    maxHp: 200,
    summary: 'Grinds wheat into flour (+Popularity bonus)',
    bonusHint: 'Pairs with Wheat Farm & Bakery',
    hasWorker: true,
    workerOutput: 'flour',
    workerYield: 12,
    popularityBonus: 4,
  },
  {
    id: 'bakery',
    category: 'food',
    name: 'Bakery',
    shortName: 'Bakery',
    cost: {wood: 34, stone: 18, gold: 18},
    maxHp: 165,
    summary: 'Bakes high-output Bread for the Granary',
    bonusHint: 'Huge food supply + Food Variety bonus',
    hasWorker: true,
    workerOutput: 'bread',
    workerYield: 20,
    popularityBonus: 6,
  },
  // TOWN
  {
    id: 'hovel',
    category: 'town',
    name: 'Hovel',
    shortName: 'Hovel',
    cost: {wood: 20, stone: 8},
    maxHp: 150,
    summary: 'Houses +8 peasants so taxes & army grow',
    bonusHint: 'Expands Max Population',
    popCapBonus: 8,
  },
  {
    id: 'sanctuary',
    category: 'town',
    name: 'Golden Shrine',
    shortName: 'Shrine',
    cost: {stone: 55, gold: 55},
    maxHp: 310,
    summary: 'Boosts Popularity & draws eager peasants',
    bonusHint: '+12 Popularity aura',
    popularityBonus: 12,
  },
  // ARMORY & WEAPON PRODUCTION CHAIN
  {
    id: 'armory',
    category: 'armory',
    name: 'Armory',
    shortName: 'Armory',
    cost: {wood: 28, stone: 14},
    maxHp: 260,
    summary: 'Stores Bows, Spears, Swords & Armor on live racks',
    bonusHint: 'Required for weapon workshops & Barracks',
  },
  {
    id: 'fletcher',
    category: 'armory',
    name: "Fletcher's Workshop",
    shortName: 'Fletcher',
    cost: {wood: 34, gold: 20},
    maxHp: 175,
    summary: 'Wood -> crafts Bows for Barracks Archers',
    bonusHint: 'Worker hauls Wood from Stockpile to Armory',
    hasWorker: true,
    workerOutput: 'bow',
    workerYield: 1,
  },
  {
    id: 'poleturner',
    category: 'armory',
    name: "Poleturner's Workshop",
    shortName: 'Poleturn',
    cost: {wood: 30, gold: 18},
    maxHp: 175,
    summary: 'Wood -> crafts Spears & Pikes for Spearmen',
    bonusHint: 'Worker hauls Wood from Stockpile to Armory',
    hasWorker: true,
    workerOutput: 'spear',
    workerYield: 1,
  },
  {
    id: 'blacksmith',
    category: 'armory',
    name: 'Blacksmith',
    shortName: 'Smithy',
    cost: {wood: 42, stone: 18, gold: 32},
    maxHp: 210,
    summary: 'Iron -> forges Swords & Steel Armor for elite troops',
    bonusHint: 'Worker hauls Iron from Stockpile to Armory',
    hasWorker: true,
    workerOutput: 'sword_armor',
    workerYield: 1,
  },
  // MILITARY
  {
    id: 'barracks',
    category: 'military',
    name: 'Barracks',
    shortName: 'Barracks',
    cost: {wood: 55, stone: 34, gold: 30},
    maxHp: 360,
    summary: 'Trains troops using Gold + Armory Weapons',
    bonusHint: 'More barracks = faster recruitment',
    popCapBonus: 4,
  },
  {
    id: 'mercenary',
    category: 'military',
    name: 'Mercenary Camp',
    shortName: 'Mercs',
    cost: {wood: 38, gold: 45},
    maxHp: 240,
    summary: 'Hires instant desert troops with Gold only!',
    bonusHint: 'Desert Bow, Raiders, Fire & Assassins',
  },
  {
    id: 'workshop',
    category: 'military',
    name: "Engineer's Guild",
    shortName: 'Guild',
    cost: {wood: 75, stone: 44, gold: 52},
    maxHp: 330,
    summary: 'Builds Catapults & Armored Battering Rams',
    bonusHint: 'Essential for breaching walls & Gatehouses',
  },
] as const;

export const UNITS: readonly UnitDefinition[] = [
  {
    id: 'lord',
    name: 'The Lord',
    shortName: 'Lord',
    cost: {},
    maxHp: 520,
    damage: 34,
    range: 1.35,
    speed: 2.3,
    attackCooldown: 0.78,
    trainTime: 0,
    buildingReq: 'none',
  },
  // BARRACKS (Gold + Armory Weapon!)
  {
    id: 'archer',
    name: 'Archer',
    shortName: 'Archer',
    cost: {gold: 16},
    weaponCost: {bows: 1},
    maxHp: 68,
    damage: 13,
    range: 6.5,
    speed: 2.4,
    attackCooldown: 1.0,
    trainTime: 1.9,
    buildingReq: 'barracks',
    isRanged: true,
    canClimb: true,
  },
  {
    id: 'spearman',
    name: 'Spearman',
    shortName: 'Spear',
    cost: {gold: 14},
    weaponCost: {spears: 1},
    maxHp: 118,
    damage: 16,
    range: 1.35,
    speed: 2.65,
    attackCooldown: 0.9,
    trainTime: 1.7,
    buildingReq: 'barracks',
  },
  {
    id: 'swordsman',
    name: 'Swordsman',
    shortName: 'Sword',
    cost: {gold: 30},
    weaponCost: {swords: 1, armor: 1},
    maxHp: 210,
    damage: 25,
    range: 1.2,
    speed: 2.2,
    attackCooldown: 0.88,
    trainTime: 2.3,
    buildingReq: 'barracks',
  },
  {
    id: 'knight',
    name: 'Knight',
    shortName: 'Knight',
    cost: {gold: 58},
    weaponCost: {swords: 1, armor: 1},
    maxHp: 285,
    damage: 36,
    range: 1.35,
    speed: 3.15,
    attackCooldown: 0.86,
    trainTime: 2.8,
    buildingReq: 'barracks',
  },
  // MERCENARY CAMP (Gold only!)
  {
    id: 'desert_bowman',
    name: 'Desert Bowman',
    shortName: 'D.Bow',
    cost: {gold: 28},
    maxHp: 64,
    damage: 14,
    range: 6.8,
    speed: 2.75,
    attackCooldown: 0.94,
    trainTime: 0.25,
    buildingReq: 'mercenary',
    isRanged: true,
    canClimb: true,
    goldOnly: true,
  },
  {
    id: 'raider',
    name: 'Desert Raider',
    shortName: 'Raider',
    cost: {gold: 24},
    maxHp: 105,
    damage: 19,
    range: 1.2,
    speed: 3.25,
    attackCooldown: 0.78,
    trainTime: 0.2,
    buildingReq: 'mercenary',
    goldOnly: true,
  },
  {
    id: 'fire_thrower',
    name: 'Fire Thrower',
    shortName: 'Fire',
    cost: {gold: 48},
    maxHp: 85,
    damage: 22,
    range: 5.2,
    speed: 2.4,
    attackCooldown: 1.35,
    trainTime: 0.3,
    buildingReq: 'mercenary',
    isRanged: true,
    canClimb: true,
    splashRadius: 1.15,
    buildingDamageMult: 1.65,
    goldOnly: true,
  },
  {
    id: 'assassin',
    name: 'Assassin',
    shortName: 'Assn',
    cost: {gold: 58},
    maxHp: 120,
    damage: 29,
    range: 1.2,
    speed: 3.35,
    attackCooldown: 0.68,
    trainTime: 0.3,
    buildingReq: 'mercenary',
    canScaleWalls: true,
    goldOnly: true,
  },
  // ENGINEER'S GUILD (SIEGE ENGINES)
  {
    id: 'catapult',
    name: 'Catapult',
    shortName: 'Catapult',
    cost: {wood: 50, stone: 20, gold: 75},
    maxHp: 240,
    damage: 54,
    range: 9.8,
    speed: 1.4,
    attackCooldown: 2.75,
    trainTime: 3.6,
    buildingReq: 'workshop',
    isRanged: true,
    splashRadius: 1.9,
    buildingDamageMult: 2.6,
  },
  {
    id: 'ram',
    name: 'Battering Ram',
    shortName: 'Ram',
    cost: {wood: 65, iron: 10, gold: 60},
    maxHp: 460,
    damage: 44,
    range: 1.35,
    speed: 1.65,
    attackCooldown: 1.45,
    trainTime: 3.2,
    buildingReq: 'workshop',
    buildingDamageMult: 3.4,
    arrowResistance: 0.72,
  },
] as const;

export const RECRUITABLE_BARRACKS_UNITS: readonly UnitDefinition[] = UNITS.filter(
  (u) => u.buildingReq === 'barracks',
);
export const RECRUITABLE_MERC_UNITS: readonly UnitDefinition[] = UNITS.filter(
  (u) => u.buildingReq === 'mercenary',
);
export const RECRUITABLE_SIEGE_UNITS: readonly UnitDefinition[] = UNITS.filter(
  (u) => u.buildingReq === 'workshop',
);

export const LOADING_TIPS: readonly string[] = [
  'Build Fletcher, Poleturner & Blacksmith workshops so workers craft Bows, Spears, Swords & Armor for your Armory!',
  'Barracks troops need Gold + Armory weapons, while the Mercenary Camp hires desert troops for Gold only!',
  'Armored Battering Rams resist 72% of arrow fire—use them with Catapults to smash Gatehouses and Stone Walls!',
  'Drag across the desert with Stone Wall selected to build continuous crenellated walls in one swipe!',
  'Tap your Royal Ledger book to balance Tax Rates & Food Rations and keep Popularity above 50.',
  'Capture neutral or enemy Outposts to spawn free reinforcement troops across the 64×64 battlefield!',
  'Spend your Extreme Power Bar on Arrow Volley, Boulder Strike, Squad, or Field Heal anywhere on the map!',
] as const;

export function getMapById(id: MapId): MapDefinition {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

export function getFactionById(id: FactionId): FactionDefinition {
  return FACTIONS.find((f) => f.id === id) ?? FACTIONS[0];
}

export function getAiLordById(id: AiLordId): AiLordDefinition {
  return AI_LORDS.find((l) => l.id === id) ?? AI_LORDS[0];
}

export function getBuildingById(id: BuildingType): BuildingDefinition {
  return BUILDINGS.find((b) => b.id === id) ?? BUILDINGS[0];
}

export function getUnitById(id: UnitType): UnitDefinition {
  return UNITS.find((u) => u.id === id) ?? UNITS[0];
}

export function getTaxRateById(id: TaxRateId): TaxRateDefinition {
  return TAX_RATES.find((t) => t.id === id) ?? TAX_RATES[2];
}

export function getRationLevelById(id: RationLevelId): RationLevelDefinition {
  return RATION_LEVELS.find((r) => r.id === id) ?? RATION_LEVELS[2];
}

export function getPowerById(id: ExtremePowerId): ExtremePowerDefinition {
  return EXTREME_POWERS.find((p) => p.id === id) ?? EXTREME_POWERS[0];
}

export function createDefaultSlots(playerFaction: FactionId = 'aurelian'): PlayerSlotConfig[] {
  return [
    {slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction},
    {slotIndex: 1, enabled: true, isHuman: false, team: 2, lordId: 'emir_tariq'},
    {slotIndex: 2, enabled: false, isHuman: false, team: 2, lordId: 'the_jackal'},
    {slotIndex: 3, enabled: false, isHuman: false, team: 3, lordId: 'lord_vane'},
  ];
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCost(cost: Partial<Resources>): string {
  const parts: string[] = [];
  if (cost.wood) parts.push(`${cost.wood}W`);
  if (cost.stone) parts.push(`${cost.stone}S`);
  if (cost.iron) parts.push(`${cost.iron}I`);
  if (cost.food) parts.push(`${cost.food}F`);
  if (cost.gold) parts.push(`${cost.gold}G`);
  return parts.join(' ');
}

export function canAfford(resources: Resources, cost: Partial<Resources>, qty = 1): boolean {
  return (
    resources.wood >= (cost.wood ?? 0) * qty &&
    resources.stone >= (cost.stone ?? 0) * qty &&
    resources.iron >= (cost.iron ?? 0) * qty &&
    resources.food >= (cost.food ?? 0) * qty &&
    resources.gold >= (cost.gold ?? 0) * qty
  );
}

export function canAffordWeapons(weapons: WeaponStock, cost?: Partial<WeaponStock>, qty = 1): boolean {
  if (!cost) return true;
  return (
    weapons.bows >= (cost.bows ?? 0) * qty &&
    weapons.spears >= (cost.spears ?? 0) * qty &&
    weapons.swords >= (cost.swords ?? 0) * qty &&
    weapons.armor >= (cost.armor ?? 0) * qty
  );
}

export function formatWeaponCost(cost?: Partial<WeaponStock>): string {
  if (!cost) return '';
  const parts: string[] = [];
  if (cost.bows) parts.push(`${cost.bows}Bw`);
  if (cost.spears) parts.push(`${cost.spears}Sp`);
  if (cost.swords) parts.push(`${cost.swords}Sw`);
  if (cost.armor) parts.push(`${cost.armor}Ar`);
  return parts.join(' ');
}

export function loadGameStats(): LocalGameStats {
  const fallback: LocalGameStats = {
    matchesWon: 0,
    matchesPlayed: 0,
    fastestVictorySeconds: null,
    winsByFaction: {},
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalGameStats>;
    return {
      matchesWon: typeof parsed.matchesWon === 'number' ? parsed.matchesWon : 0,
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? parsed.matchesPlayed : 0,
      fastestVictorySeconds:
        typeof parsed.fastestVictorySeconds === 'number' ? parsed.fastestVictorySeconds : null,
      winsByFaction:
        parsed.winsByFaction && typeof parsed.winsByFaction === 'object'
          ? parsed.winsByFaction
          : {},
    };
  } catch {
    return fallback;
  }
}

export function recordMatchResult(
  factionId: FactionId,
  victory: boolean,
  elapsedSeconds: number,
): {stats: LocalGameStats; isNewRecord: boolean} {
  const prev = loadGameStats();
  const next: LocalGameStats = {
    matchesWon: prev.matchesWon + (victory ? 1 : 0),
    matchesPlayed: prev.matchesPlayed + 1,
    fastestVictorySeconds: prev.fastestVictorySeconds,
    winsByFaction: {...prev.winsByFaction},
  };
  let isNewRecord = false;
  if (victory) {
    const rounded = Math.max(1, Math.round(elapsedSeconds));
    if (next.fastestVictorySeconds === null || rounded < next.fastestVictorySeconds) {
      next.fastestVictorySeconds = rounded;
      isNewRecord = true;
    }
    next.winsByFaction[factionId] = (next.winsByFaction[factionId] ?? 0) + 1;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return {stats: next, isNewRecord};
}

export function loadTrailProgress(): ExtremeTrailProgress {
  const fallback: ExtremeTrailProgress = {
    unlockedMission: 1,
    completedMissions: [],
    skipTokens: 1,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(TRAIL_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ExtremeTrailProgress>;
    return {
      unlockedMission:
        typeof parsed.unlockedMission === 'number'
          ? Math.min(TRAIL_MISSIONS.length, Math.max(1, parsed.unlockedMission))
          : 1,
      completedMissions: Array.isArray(parsed.completedMissions)
        ? parsed.completedMissions.filter((n): n is number => typeof n === 'number')
        : [],
      skipTokens: typeof parsed.skipTokens === 'number' ? Math.max(0, parsed.skipTokens) : 1,
    };
  } catch {
    return fallback;
  }
}

export function saveTrailProgress(progress: ExtremeTrailProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TRAIL_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota errors
  }
}

export function markTrailMissionComplete(missionId: number): ExtremeTrailProgress {
  const prev = loadTrailProgress();
  const completedSet = new Set(prev.completedMissions);
  completedSet.add(missionId);
  const next: ExtremeTrailProgress = {
    unlockedMission: Math.min(
      TRAIL_MISSIONS.length,
      Math.max(prev.unlockedMission, missionId + 1),
    ),
    completedMissions: Array.from(completedSet).sort((a, b) => a - b),
    skipTokens: prev.skipTokens,
  };
  saveTrailProgress(next);
  return next;
}

export function consumeSkipMissionToken(missionId: number): ExtremeTrailProgress {
  const prev = loadTrailProgress();
  if (prev.skipTokens <= 0 || missionId > prev.unlockedMission) return prev;
  const next: ExtremeTrailProgress = {
    unlockedMission: Math.min(
      TRAIL_MISSIONS.length,
      Math.max(prev.unlockedMission, missionId + 1),
    ),
    completedMissions: prev.completedMissions,
    skipTokens: Math.max(0, prev.skipTokens - 1),
  };
  saveTrailProgress(next);
  return next;
}

export function generateIsoMap(mapId: MapId): IsoMapLayout {
  const mapDef = getMapById(mapId);
  const size = mapDef.size;
  const mid = Math.floor(size / 2);

  // 4 well-spaced keep spawns (South, North, West, East) — strictly integer grid coordinates
  const keepSpawns = (
    size >= 80
      ? [
          {col: mid, row: size - 13}, // Slot 0: Human South
          {col: mid, row: 12}, // Slot 1: North
          {col: 13, row: mid}, // Slot 2: West
          {col: size - 14, row: mid}, // Slot 3: East
        ]
      : [
          {col: mid, row: size - 10}, // Slot 0: Human South
          {col: mid, row: 9}, // Slot 1: North
          {col: 10, row: mid}, // Slot 2: West
          {col: size - 11, row: mid}, // Slot 3: East
        ]
  ).map((p) => ({col: Math.floor(p.col), row: Math.floor(p.row)}));

  const tiles: GridTile[][] = [];
  for (let row = 0; row < size; row++) {
    const arr: GridTile[] = [];
    for (let col = 0; col < size; col++) {
      arr.push({
        col,
        row,
        terrain: 'sand',
        resource: 'none',
        variant: (col * 17 + row * 31) % 6,
        reserved: false,
      });
    }
    tiles.push(arr);
  }

  const inBounds = (c: number, r: number): boolean =>
    Number.isInteger(c) && Number.isInteger(r) && c >= 0 && r >= 0 && c < size && r < size;
  const setTerrain = (c: number, r: number, terrain: TileTerrain): void => {
    const ic = Math.floor(c);
    const ir = Math.floor(r);
    if (!inBounds(ic, ir)) return;
    const rowArr = tiles[ir];
    if (rowArr?.[ic]) rowArr[ic].terrain = terrain;
  };
  const setResource = (c: number, r: number, resource: ResourceNodeType): void => {
    const ic = Math.floor(c);
    const ir = Math.floor(r);
    if (!inBounds(ic, ir)) return;
    const t = tiles[ir]?.[ic];
    if (t && !t.reserved && t.terrain !== 'water' && t.terrain !== 'cliff') {
      t.resource = resource;
    }
  };
  const scatterCluster = (
    cx: number,
    cy: number,
    radius: number,
    resource: ResourceNodeType,
    seed: number,
    density = 0.65,
  ): void => {
    const icx = Math.floor(cx);
    const icy = Math.floor(cy);
    const rad = Math.ceil(radius);
    const iseed = Math.floor(seed);
    for (let r = icy - rad; r <= icy + rad; r++) {
      if (r < 0 || r >= size) continue;
      for (let c = icx - rad; c <= icx + rad; c++) {
        if (c < 0 || c >= size) continue;
        const d = Math.hypot(c - icx, r - icy);
        const h = ((c * 37 + r * 73 + iseed * 19) & 0xff) / 255;
        if (d <= radius && h < density) {
          setResource(c, r, resource);
        }
      }
    }
  };
  const paintPool = (cx: number, cy: number, waterR: number, grassR: number): void => {
    const icx = Math.floor(cx);
    const icy = Math.floor(cy);
    const rad = Math.ceil(grassR) + 1;
    for (let r = icy - rad; r <= icy + rad; r++) {
      if (r < 0 || r >= size) continue;
      for (let c = icx - rad; c <= icx + rad; c++) {
        if (c < 0 || c >= size) continue;
        const d = Math.hypot(c - icx, r - icy);
        if (d < waterR) setTerrain(c, r, 'water');
        else if (d < grassR) setTerrain(c, r, 'oasis');
      }
    }
  };

  let outpostSpawns: MapOutpostSpawn[] = [];

  if (mapId === 'valley_of_kings') {
    paintPool(mid - 11, mid - 3, 2.8, 6.2);
    paintPool(mid + 11, mid + 3, 2.8, 6.2);
    scatterCluster(mid - 12, mid + 4, 3, 'tree', 1, 0.72);
    scatterCluster(mid + 12, mid - 4, 3, 'tree', 2, 0.72);
    // Home resources near each keep
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col - 8, k.row + (i === 1 ? 3 : -2), 2.5, 'tree', 10 + i, 0.72);
      scatterCluster(k.col + 9, k.row + (i === 1 ? 2 : -1), 2.3, 'stone', 20 + i, 0.72);
      scatterCluster(k.col + (i % 2 === 0 ? -9 : 9), k.row + (i === 1 ? 6 : -6), 1.9, 'iron', 30 + i, 0.68);
    }
    // Contested center stone/iron ring
    scatterCluster(mid, mid - 6, 2.2, 'iron', 40, 0.75);
    scatterCluster(mid, mid + 6, 2.2, 'stone', 41, 0.75);
    outpostSpawns = [
      {col: mid - 6, row: mid - 2, initialSlot: null},
      {col: mid + 6, row: mid + 2, initialSlot: null},
      {col: mid, row: size - 19, initialSlot: 0},
      {col: mid, row: 18, initialSlot: 1},
    ];
  } else if (mapId === 'twin_oasis') {
    paintPool(mid - 8, mid, 3.6, 8.8);
    paintPool(mid + 8, mid, 3.6, 8.8);
    paintPool(mid, mid, 1.5, 5.5);
    scatterCluster(mid - 10, mid - 6, 3.2, 'tree', 1, 0.78);
    scatterCluster(mid + 10, mid + 6, 3.2, 'tree', 2, 0.78);
    scatterCluster(mid - 10, mid + 7, 3.0, 'tree', 3, 0.72);
    scatterCluster(mid + 10, mid - 7, 3.0, 'tree', 4, 0.72);
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col - 8, k.row, 2.4, 'tree', 15 + i, 0.75);
      scatterCluster(k.col + 8, k.row, 2.2, 'stone', 25 + i, 0.72);
      scatterCluster(k.col + 10, k.row - 5, 1.8, 'iron', 35 + i, 0.65);
    }
    outpostSpawns = [
      {col: mid, row: mid - 7, initialSlot: null},
      {col: mid, row: mid + 7, initialSlot: null},
      {col: mid - 18, row: mid, initialSlot: null},
      {col: mid + 18, row: mid, initialSlot: null},
    ];
  } else if (mapId === 'canyon_fortress') {
    // River splitting map horizontally with 3 ford crossings
    for (let c = 0; c < size; c++) {
      const isFord =
        (c >= mid - 3 && c <= mid + 3) ||
        (c >= 12 && c <= 16) ||
        (c >= size - 17 && c <= size - 13);
      if (!isFord) {
        setTerrain(c, mid - 1, 'water');
        setTerrain(c, mid, 'water');
        setTerrain(c, mid + 1, 'water');
      } else {
        setTerrain(c, mid - 2, 'oasis');
        setTerrain(c, mid + 2, 'oasis');
      }
      if (c <= 9 || (c >= mid + 6 && c <= size - 20) || (c >= 19 && c <= mid - 7) || c >= size - 10) {
        setTerrain(c, mid - 4, 'cliff');
        setTerrain(c, mid + 4, 'cliff');
      }
    }
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col - 7, k.row + (i === 1 ? 3 : -2), 2.5, 'tree', 10 + i, 0.7);
      scatterCluster(k.col + 8, k.row + (i === 1 ? 3 : -2), 2.5, 'stone', 20 + i, 0.75);
      scatterCluster(k.col + (i % 2 === 0 ? -10 : 10), k.row, 1.9, 'iron', 30 + i, 0.7);
    }
    scatterCluster(mid, mid - 7, 2.2, 'tree', 55, 0.7);
    scatterCluster(mid, mid + 7, 2.2, 'tree', 56, 0.7);
    outpostSpawns = [
      {col: mid, row: mid - 6, initialSlot: 1},
      {col: mid, row: mid + 6, initialSlot: 0},
      {col: 14, row: mid - 8, initialSlot: null},
      {col: size - 15, row: mid + 8, initialSlot: null},
    ];
  } else if (mapId === 'iron_ridge') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const d = Math.hypot(c - mid, r - mid);
        if (d < 15 || (c * 3 + r * 5) % 9 === 0) {
          setTerrain(c, r, 'rock_ground');
        }
      }
    }
    // Rocky canyon ridge pillars
    for (const [ox, oy] of [
      [-9, -9],
      [9, -9],
      [-9, 9],
      [9, 9],
      [0, -1],
      [0, 1],
    ]) {
      setTerrain(mid + ox, mid + oy, 'cliff');
      setTerrain(mid + ox + 1, mid + oy, 'cliff');
    }
    scatterCluster(mid - 5, mid, 3.0, 'iron', 1, 0.8);
    scatterCluster(mid + 5, mid, 3.0, 'iron', 2, 0.8);
    scatterCluster(mid, mid - 5, 2.8, 'stone', 3, 0.8);
    scatterCluster(mid, mid + 5, 2.8, 'stone', 4, 0.8);
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col - 8, k.row, 2.4, 'tree', 12 + i, 0.65);
      scatterCluster(k.col + 8, k.row, 2.5, 'stone', 22 + i, 0.78);
      scatterCluster(k.col + 5, k.row + (i === 1 ? 7 : -7), 2.1, 'iron', 32 + i, 0.75);
    }
    paintPool(mid - 16, mid + 14, 1.8, 4.2);
    paintPool(mid + 16, mid - 14, 1.8, 4.2);
    outpostSpawns = [
      {col: mid - 6, row: mid - 6, initialSlot: null},
      {col: mid + 6, row: mid + 6, initialSlot: null},
      {col: mid + 6, row: mid - 6, initialSlot: null},
      {col: mid - 6, row: mid + 6, initialSlot: null},
    ];
  } else {
    // Great Salt Basin (80x80)
    for (let r = 14; r < size - 14; r++) {
      for (let c = 14; c < size - 14; c++) {
        const d = Math.hypot(c - mid, r - mid);
        if (d < 22 && d > 5.5) setTerrain(c, r, 'salt');
      }
    }
    paintPool(mid, mid, 3.4, 7.2);
    paintPool(mid - 20, mid - 18, 2.2, 5.2);
    paintPool(mid + 20, mid + 18, 2.2, 5.2);
    paintPool(mid + 20, mid - 18, 2.2, 5.2);
    paintPool(mid - 20, mid + 18, 2.2, 5.2);
    scatterCluster(mid - 18, mid, 3.2, 'iron', 1, 0.74);
    scatterCluster(mid + 18, mid, 3.2, 'iron', 2, 0.74);
    scatterCluster(mid, mid - 18, 3.2, 'stone', 3, 0.76);
    scatterCluster(mid, mid + 18, 3.2, 'stone', 4, 0.76);
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col - 10, k.row, 2.8, 'tree', 10 + i, 0.74);
      scatterCluster(k.col + 10, k.row, 2.8, 'stone', 20 + i, 0.74);
      scatterCluster(k.col + (i % 2 === 0 ? -12 : 12), k.row + (i === 1 ? 7 : -7), 2.3, 'iron', 30 + i, 0.7);
    }
    outpostSpawns = [
      {col: mid - 10, row: mid - 10, initialSlot: null},
      {col: mid + 10, row: mid + 10, initialSlot: null},
      {col: mid + 10, row: mid - 10, initialSlot: null},
      {col: mid - 10, row: mid + 10, initialSlot: null},
      {col: mid, row: size - 23, initialSlot: 0},
      {col: mid, row: 22, initialSlot: 1},
    ];
  }

  // Ensure all outpost spawn coordinates are strictly integers
  outpostSpawns = outpostSpawns.map((op) => ({
    ...op,
    col: Math.floor(op.col),
    row: Math.floor(op.row),
  }));

  // Reserve clear sandy buildable pads around all 4 Keep spawns
  for (const k of keepSpawns) {
    const kc = Math.floor(k.col);
    const kr = Math.floor(k.row);
    for (let r = kr - 5; r <= kr + 5; r++) {
      for (let c = kc - 5; c <= kc + 5; c++) {
        const tile = inBounds(c, r) ? tiles[r]?.[c] : undefined;
        if (tile) {
          tile.terrain = 'sand';
          tile.resource = 'none';
          if (Math.abs(r - kr) <= 2 && Math.abs(c - kc) <= 2) {
            tile.reserved = true;
          }
        }
      }
    }
  }

  // Clear outpost pads
  for (const op of outpostSpawns) {
    const oc = Math.floor(op.col);
    const or = Math.floor(op.row);
    for (let r = or - 1; r <= or + 1; r++) {
      for (let c = oc - 1; c <= oc + 1; c++) {
        const tile = inBounds(c, r) ? tiles[r]?.[c] : undefined;
        if (tile) {
          if (tile.terrain === 'water' || tile.terrain === 'cliff') {
            tile.terrain = 'sand';
          }
          tile.resource = 'none';
        }
      }
    }
  }

  return {id: mapId, size, tiles, keepSpawns, outpostSpawns};
}
