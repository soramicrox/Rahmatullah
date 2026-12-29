export type MapId =
  | 'valley_of_kings'
  | 'twin_oasis'
  | 'canyon_fortress'
  | 'iron_ridge'
  | 'salt_basin'
  | 'desert_stronghold'
  | 'mountain_pass'
  | 'river_valley'
  | 'great_desert'
  | 'coastal_haven'
  | 'green_plains'
  | 'arabian_city'
  | 'island_hopping'
  | 'twin_peninsulas'
  | 'bullseye_crater'
  | 'iron_labyrinth'
  | 'marsh_delta'
  | 'sun_mesa'
  | 'scarlet_divide'
  | 'imperial_ring';

export type FactionId = 'aurelian' | 'ironcrest' | 'verdant' | 'ashen';

export type AiLordId =
  | 'emir_tariq'
  | 'lord_vane'
  | 'the_jackal'
  | 'lady_valeria'
  | 'kaelen_mason'
  | 'malakor'
  | 'baron_vess'
  | 'brother_cain'
  | 'duke_merek'
  | 'matron_sera'
  | 'warden_holt'
  | 'sheik_darin'
  | 'general_korr'
  | 'abbot_orren'
  | 'grand_vizier'
  | 'dread_caldrin';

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
  difficulty?: 'Easy' | 'Normal' | 'Hard';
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
  aiStartingGold?: number;
  timeLimitSec?: number;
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
    size: 400,
    tagline: '400×400 · Balanced desert basin with twin oases',
    accentHex: '#F5A623',
    sandBase: '#E2C58E',
    sandAlt: '#D8B97F',
    cliffColor: '#B58958',
    traits: ['400×400', 'Balanced', '4 Outposts'],
  },
  {
    id: 'twin_oasis',
    name: 'Twin Oasis',
    size: 400,
    tagline: '400×400 · Lush central twin lakes & palms',
    accentHex: '#2F9A70',
    sandBase: '#DCC18B',
    sandAlt: '#D1B37A',
    cliffColor: '#A8865A',
    traits: ['400×400', 'Lush Food', 'Fast Wood'],
  },
  {
    id: 'canyon_fortress',
    name: 'Canyon Fortress',
    size: 400,
    tagline: '400×400 · River crossing & cliff chokepoints',
    accentHex: '#C97B4B',
    sandBase: '#D9AE78',
    sandAlt: '#CE9F66',
    cliffColor: '#98633E',
    traits: ['400×400', 'Chokepoints', 'River Ford'],
  },
  {
    id: 'iron_ridge',
    name: 'Iron Ridge',
    size: 400,
    tagline: '400×400 · Rich iron & stone mesas, contested center',
    accentHex: '#64748B',
    sandBase: '#CFA079',
    sandAlt: '#C2916A',
    cliffColor: '#7C5342',
    traits: ['400×400', 'Rich Iron', 'Rich Stone'],
  },
  {
    id: 'salt_basin',
    name: 'Great Salt Basin',
    size: 400,
    tagline: '400×400 · Epic 4-lord salt flats & desert dunes',
    accentHex: '#38BDF8',
    sandBase: '#DFCCA1',
    sandAlt: '#D3BE90',
    cliffColor: '#9F8A6B',
    traits: ['400×400', 'Epic Scale', '6 Outposts'],
  },
  {
    id: 'desert_stronghold',
    name: 'Desert Stronghold',
    size: 400,
    tagline: '400×400 · Diagonal dunes & central quarry citadel',
    accentHex: '#D97706',
    sandBase: '#E0BD82',
    sandAlt: '#D2AA6E',
    cliffColor: '#9C6B3B',
    traits: ['400×400', '8 Spawns', 'Quarry Ring'],
  },
  {
    id: 'mountain_pass',
    name: 'Mountain Pass',
    size: 400,
    tagline: '400×400 · Narrow cliff gorge & twin iron passes',
    accentHex: '#78716C',
    sandBase: '#CBB18B',
    sandAlt: '#BEA076',
    cliffColor: '#69513E',
    traits: ['400×400', '8 Spawns', 'Narrow Gorge'],
  },
  {
    id: 'river_valley',
    name: 'River Valley',
    size: 400,
    tagline: '400×400 · Diagonal winding river & fertile banks',
    accentHex: '#0284C7',
    sandBase: '#DBC38C',
    sandAlt: '#CFB47B',
    cliffColor: '#8B6D4B',
    traits: ['400×400', '8 Spawns', 'Lush Banks'],
  },
  {
    id: 'great_desert',
    name: 'The Great Desert',
    size: 400,
    tagline: '400×400 · Open sand expanse with outer oases',
    accentHex: '#CA8A04',
    sandBase: '#E5CA90',
    sandAlt: '#D8BA7E',
    cliffColor: '#A67C4B',
    traits: ['400×400', '8 Spawns', 'Open Field'],
  },
  {
    id: 'coastal_haven',
    name: 'Coastal Haven',
    size: 400,
    tagline: '400×400 · Western bay coast & eastern farmlands',
    accentHex: '#0E7490',
    sandBase: '#E3CAA0',
    sandAlt: '#D6B889',
    cliffColor: '#8C6B4A',
    traits: ['400×400', '8 Spawns', 'Sea Coast'],
  },
  {
    id: 'green_plains',
    name: 'Green Plains',
    size: 400,
    tagline: '400×400 · Lush meadow arena for 8-lord wars',
    accentHex: '#15803D',
    sandBase: '#A9B675',
    sandAlt: '#9AA867',
    cliffColor: '#6E6648',
    traits: ['400×400', '8 Spawns', 'Rich Farms'],
  },
  {
    id: 'arabian_city',
    name: 'The Arabian City',
    size: 400,
    tagline: '400×400 · Cross-canal oasis dividing 4 districts',
    accentHex: '#B45309',
    sandBase: '#DEC18A',
    sandAlt: '#D2B278',
    cliffColor: '#8E623C',
    traits: ['400×400', '8 Spawns', '4 Canals'],
  },
  {
    id: 'island_hopping',
    name: 'Island Archipelago',
    size: 400,
    tagline: '400×400 · 8 desert islands linked by shallow sandbars',
    accentHex: '#0284C7',
    sandBase: '#E2C992',
    sandAlt: '#D6B97D',
    cliffColor: '#8B6D4B',
    traits: ['400×400', '8 Islands', 'Sea Crossings'],
  },
  {
    id: 'twin_peninsulas',
    name: 'Twin Peninsulas',
    size: 400,
    tagline: '400×400 · Two curving bays built for 4 vs 4 sieges',
    accentHex: '#0E7490',
    sandBase: '#DFC48D',
    sandAlt: '#D2B47A',
    cliffColor: '#7F6040',
    traits: ['400×400', '4 vs 4', 'Bay Bridges'],
  },
  {
    id: 'bullseye_crater',
    name: 'The Bulls Crater',
    size: 400,
    tagline: '400×400 · River cutting past a fortified central island',
    accentHex: '#B45309',
    sandBase: '#DEC08A',
    sandAlt: '#D1B177',
    cliffColor: '#8E5F3A',
    traits: ['400×400', 'Unbalanced', 'Center Island'],
  },
  {
    id: 'iron_labyrinth',
    name: 'Iron Labyrinth',
    size: 400,
    tagline: '400×400 · Concentric cliff rings & contested iron halls',
    accentHex: '#475569',
    sandBase: '#CCA379',
    sandAlt: '#BF9368',
    cliffColor: '#6B503E',
    traits: ['400×400', 'Chokepoints', 'Rich Iron'],
  },
  {
    id: 'marsh_delta',
    name: 'Marsh Delta',
    size: 400,
    tagline: '400×400 · Three branching rivers & lush palm groves',
    accentHex: '#15803D',
    sandBase: '#C8B97F',
    sandAlt: '#B9AA6E',
    cliffColor: '#6C6447',
    traits: ['400×400', '3 Rivers', 'Boom Economy'],
  },
  {
    id: 'sun_mesa',
    name: 'Sun Mesa',
    size: 400,
    tagline: '400×400 · High central plateau ringed by 8 oasis pools',
    accentHex: '#D97706',
    sandBase: '#E0BD80',
    sandAlt: '#D2AD6E',
    cliffColor: '#9C5F34',
    traits: ['400×400', 'High Ground', '8 Oases'],
  },
  {
    id: 'scarlet_divide',
    name: 'Scarlet Divide',
    size: 400,
    tagline: '400×400 · Diagonal cliff wall with only two deadly passes',
    accentHex: '#B91C1C',
    sandBase: '#D9A77A',
    sandAlt: '#CA9567',
    cliffColor: '#844632',
    traits: ['400×400', '2 Passes', 'Extreme Siege'],
  },
  {
    id: 'imperial_ring',
    name: 'Imperial Ring',
    size: 400,
    tagline: '400×400 · Grand circular lagoon around a crown island',
    accentHex: '#CA8A04',
    sandBase: '#E0C690',
    sandAlt: '#D4B67B',
    cliffColor: '#8E6A42',
    traits: ['400×400', 'Lagoon', 'Rich Center'],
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
    title: 'Scavenger Chief',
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
    title: 'Dune Prince',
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
    name: 'Kaelen',
    title: 'Guild Mason',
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
    name: 'Sir Valen',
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
  {
    id: 'baron_vess',
    name: 'Baron Vess',
    title: 'Blood Hound',
    archetype: 'Raider Skirmish',
    primaryHex: '#78522E',
    secondaryHex: '#C9AE7E',
    bannerHex: '#C2782A',
    description: 'Harasses early with fast raiders and light spearmen before fortifying.',
    difficultyStars: 1,
    aggression: 0.68,
    economyFocus: 0.38,
    castleStrength: 0.28,
    preferredUnits: ['raider', 'spearman', 'desert_bowman'],
    mercenaryBias: 0.78,
    siegeBias: 0.08,
    attackWaveBase: 5,
    goldBoost: 0.95,
  },
  {
    id: 'brother_cain',
    name: 'Brother Cain',
    title: 'Blind Seer',
    archetype: 'Cheap Swarm',
    primaryHex: '#5E5346',
    secondaryHex: '#B9AA96',
    bannerHex: '#8A755E',
    description: 'Spams inexpensive infantry waves and torches outer woodcutters.',
    difficultyStars: 2,
    aggression: 0.74,
    economyFocus: 0.48,
    castleStrength: 0.36,
    preferredUnits: ['spearman', 'archer', 'fire_thrower'],
    mercenaryBias: 0.45,
    siegeBias: 0.15,
    attackWaveBase: 6,
    goldBoost: 1.0,
  },
  {
    id: 'duke_merek',
    name: 'Duke Merek',
    title: 'Stonewright',
    archetype: 'Turtle Builder',
    primaryHex: '#4B5563',
    secondaryHex: '#CBD5E1',
    bannerHex: '#64748B',
    description: 'Raises thick stone curtain walls and patiently builds a steady treasury.',
    difficultyStars: 2,
    aggression: 0.42,
    economyFocus: 0.78,
    castleStrength: 0.86,
    preferredUnits: ['archer', 'spearman', 'swordsman'],
    mercenaryBias: 0.18,
    siegeBias: 0.25,
    attackWaveBase: 6,
    goldBoost: 1.1,
  },
  {
    id: 'matron_sera',
    name: 'Lady Sera',
    title: 'Silk Broker',
    archetype: 'Trade & Mercs',
    primaryHex: '#6D2856',
    secondaryHex: '#E4C2D9',
    bannerHex: '#A83E84',
    description: 'Turns rich desert trade routes into sudden mercenary ambushes.',
    difficultyStars: 3,
    aggression: 0.62,
    economyFocus: 0.88,
    castleStrength: 0.52,
    preferredUnits: ['desert_bowman', 'raider', 'assassin'],
    mercenaryBias: 0.9,
    siegeBias: 0.3,
    attackWaveBase: 7,
    goldBoost: 1.25,
  },
  {
    id: 'warden_holt',
    name: 'Sir Holt',
    title: 'Blue Knight',
    archetype: 'Tower Defense',
    primaryHex: '#2E4F4F',
    secondaryHex: '#9EC5C5',
    bannerHex: '#1D6E6E',
    description: 'Locks down chokepoints with dense archery towers and long-range catapults.',
    difficultyStars: 3,
    aggression: 0.5,
    economyFocus: 0.72,
    castleStrength: 0.9,
    preferredUnits: ['archer', 'spearman', 'catapult'],
    mercenaryBias: 0.22,
    siegeBias: 0.58,
    attackWaveBase: 7,
    goldBoost: 1.18,
  },
  {
    id: 'sheik_darin',
    name: 'The Shade',
    title: 'Silent Blade',
    archetype: 'Fire & Ambush',
    primaryHex: '#9A3412',
    secondaryHex: '#FDBA74',
    bannerHex: '#EA580C',
    description: 'Strikes unseen with assassins, fire throwers, and deadly desert bowmen.',
    difficultyStars: 3,
    aggression: 0.84,
    economyFocus: 0.6,
    castleStrength: 0.55,
    preferredUnits: ['fire_thrower', 'desert_bowman', 'assassin'],
    mercenaryBias: 0.86,
    siegeBias: 0.35,
    attackWaveBase: 8,
    goldBoost: 1.22,
  },
  {
    id: 'general_korr',
    name: 'Iron Korr',
    title: 'Masked Tyrant',
    archetype: 'Heavy Assault',
    primaryHex: '#3F3F46',
    secondaryHex: '#A1A1AA',
    bannerHex: '#B91C1C',
    description: 'Marches disciplined swordsmen behind battering rams and siege stones.',
    difficultyStars: 4,
    aggression: 0.86,
    economyFocus: 0.74,
    castleStrength: 0.76,
    preferredUnits: ['swordsman', 'spearman', 'ram', 'catapult'],
    mercenaryBias: 0.25,
    siegeBias: 0.82,
    attackWaveBase: 9,
    goldBoost: 1.38,
  },
  {
    id: 'abbot_orren',
    name: 'Abbot Orren',
    title: 'Bell of Wrath',
    archetype: 'Fanatic Rush',
    primaryHex: '#4C1D95',
    secondaryHex: '#DDD6FE',
    bannerHex: '#7C3AED',
    description: 'Overwhelms enemy gates with relentless waves of zealous warriors and flame.',
    difficultyStars: 4,
    aggression: 0.92,
    economyFocus: 0.68,
    castleStrength: 0.66,
    preferredUnits: ['swordsman', 'archer', 'fire_thrower', 'ram'],
    mercenaryBias: 0.52,
    siegeBias: 0.62,
    attackWaveBase: 10,
    goldBoost: 1.4,
  },
  {
    id: 'grand_vizier',
    name: 'Grand Vizier',
    title: 'Golden Viper',
    archetype: 'Balanced Empire',
    primaryHex: '#14532D',
    secondaryHex: '#FDE047',
    bannerHex: '#CA8A04',
    description: 'Combines booming oasis industry, royal knights, assassins, and siege craft.',
    difficultyStars: 5,
    aggression: 0.82,
    economyFocus: 0.94,
    castleStrength: 0.88,
    preferredUnits: ['desert_bowman', 'swordsman', 'knight', 'assassin', 'catapult'],
    mercenaryBias: 0.66,
    siegeBias: 0.78,
    attackWaveBase: 11,
    goldBoost: 1.55,
  },
  {
    id: 'dread_caldrin',
    name: 'King Caldrin',
    title: 'High Monarch',
    archetype: 'Citadel Juggernaut',
    primaryHex: '#18181B',
    secondaryHex: '#D4AF37',
    bannerHex: '#374151',
    description: 'Commands an iron fortress backed by knights, catapult batteries, and heavy rams.',
    difficultyStars: 5,
    aggression: 0.9,
    economyFocus: 0.86,
    castleStrength: 0.96,
    preferredUnits: ['knight', 'swordsman', 'archer', 'catapult', 'ram'],
    mercenaryBias: 0.35,
    siegeBias: 0.92,
    attackWaveBase: 12,
    goldBoost: 1.65,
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
      subtitle: 'Survive Malakor, Lady Valeria & Lord Vane (400×400)',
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
  'Capture neutral or enemy Outposts to spawn free reinforcement troops across the 400×400 battlefield!',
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

const BASE_64_MAP_IDS = new Set<string>(["valley_of_kings","twin_oasis","canyon_fortress","iron_ridge","mountain_pass"]);
function generateIsoMapBase(mapId: MapId): IsoMapLayout {
  const mapDef = getMapById(mapId);
  const size = BASE_64_MAP_IDS.has(mapId) ? 64 : 80;
  const mid = Math.floor(size / 2);

  // Unique asymmetric / geographic spawn coordinates per map (just like Stronghold Crusader!)
  const lo = size >= 80 ? 11 : 9;
  const hi = size - lo - 1;
  const pickSpawns = (): Array<{col: number; row: number}> => {
    switch (mapId) {
      case 'river_valley': // 4 SW bank vs 4 NE bank across the winding river
        return [
          {col: lo + 2, row: hi - 2}, {col: mid - 12, row: hi - 1},
          {col: mid - 4, row: hi - 10}, {col: lo + 1, row: mid + 5},
          {col: hi - 2, row: lo + 2}, {col: mid + 14, row: lo + 1},
          {col: mid + 5, row: lo + 11}, {col: hi - 1, row: mid - 4},
        ];
      case 'canyon_fortress': // 4 South vs 4 North flanking the cliff gorge
        return [
          {col: lo + 3, row: hi - 2}, {col: mid - 6, row: hi - 6},
          {col: mid + 11, row: hi - 1}, {col: hi - 2, row: hi - 8},
          {col: lo + 5, row: lo + 6}, {col: mid - 11, row: lo + 1},
          {col: mid + 5, row: lo + 5}, {col: hi - 3, row: lo + 2},
        ];
      case 'mountain_pass': // 4 West vs 4 East, unequal distances to the iron pass
        return [
          {col: lo + 1, row: hi - 3}, {col: lo + 8, row: mid + 6},
          {col: lo + 2, row: lo + 5}, {col: lo + 11, row: mid - 8},
          {col: hi - 1, row: lo + 3}, {col: hi - 8, row: mid - 6},
          {col: hi - 2, row: hi - 5}, {col: hi - 11, row: mid + 8},
        ];
      case 'coastal_haven': // Asymmetric: 3 coastal beachlords vs 5 eastern farmland lords
        return [
          {col: 20, row: hi - 3}, {col: 19, row: mid - 2}, {col: 21, row: lo + 4},
          {col: mid + 8, row: lo + 2}, {col: hi - 3, row: lo + 6},
          {col: hi - 2, row: mid + 1}, {col: hi - 4, row: hi - 6}, {col: mid + 4, row: hi - 1},
        ];
      case 'great_desert': // Unbalanced open-dune scatter (tight pairs + isolated loners)
        return [
          {col: mid + 4, row: hi - 2}, {col: lo + 3, row: hi - 10},
          {col: lo + 2, row: lo + 3}, {col: lo + 18, row: lo + 10},
          {col: hi - 11, row: lo + 2}, {col: hi - 2, row: mid - 9},
          {col: hi - 5, row: hi - 4}, {col: mid - 14, row: mid + 9},
        ];
      case 'desert_stronghold': // Asymmetric clusters around the central quarry ring
        return [
          {col: mid - 4, row: hi - 2}, {col: lo + 2, row: hi - 5},
          {col: lo + 6, row: mid - 14}, {col: mid - 14, row: lo + 4},
          {col: hi - 4, row: lo + 2}, {col: hi - 2, row: lo + 16},
          {col: hi - 8, row: hi - 3}, {col: mid + 15, row: mid + 11},
        ];
      case 'arabian_city': // 4 quadrants with staggered inner/outer offsets
        return [
          {col: lo + 3, row: hi - 2}, {col: lo + 12, row: hi - 13},
          {col: hi - 3, row: hi - 5}, {col: hi - 14, row: mid + 11},
          {col: lo + 2, row: lo + 6}, {col: mid - 13, row: lo + 3},
          {col: hi - 4, row: lo + 2}, {col: hi - 12, row: lo + 15},
        ];
      case 'green_plains': // 4 staggered West vs 4 staggered East across meadow
        return [
          {col: lo + 2, row: hi - 1}, {col: lo + 11, row: mid + 9},
          {col: lo + 3, row: mid - 7}, {col: lo + 13, row: lo + 3},
          {col: hi - 2, row: lo + 1}, {col: hi - 11, row: mid - 9},
          {col: hi - 3, row: mid + 7}, {col: hi - 13, row: hi - 3},
        ];
      case 'iron_ridge': // Asymmetric pockets tucked between cliff mesas
        return [
          {col: lo + 2, row: hi - 2}, {col: mid + 5, row: hi - 3},
          {col: hi - 2, row: mid + 8}, {col: hi - 4, row: lo + 3},
          {col: mid - 6, row: lo + 2}, {col: lo + 3, row: mid - 8},
          {col: lo + 11, row: mid + 2}, {col: hi - 11, row: mid - 3},
        ];
      case 'twin_oasis': // Clustered west vs east hugging the twin lakes
        return [
          {col: mid - 14, row: hi - 3}, {col: mid - 20, row: mid + 4},
          {col: lo + 3, row: mid - 9}, {col: mid - 12, row: lo + 3},
          {col: mid + 14, row: lo + 3}, {col: mid + 20, row: mid - 4},
          {col: hi - 3, row: mid + 9}, {col: mid + 12, row: hi - 3},
        ];
      case 'island_hopping': // Centered on 8 separate ocean islands
        return [
          {col: 16, row: 16}, {col: 40, row: 15}, {col: 64, row: 17},
          {col: 15, row: 42}, {col: 65, row: 40},
          {col: 18, row: 64}, {col: 41, row: 65}, {col: 63, row: 63},
        ];
      case 'twin_peninsulas': // 4 West peninsula vs 4 East peninsula
        return [
          {col: 17, row: 18}, {col: 23, row: 34}, {col: 16, row: 50}, {col: 24, row: 64},
          {col: 62, row: 17}, {col: 56, row: 34}, {col: 64, row: 49}, {col: 55, row: 64},
        ];
      case 'bullseye_crater': // Unbalanced scatter around central river island
        return [
          {col: 66, row: 62}, {col: 62, row: 16}, {col: 66, row: 36},
          {col: 18, row: 44}, {col: 50, row: 15}, {col: 31, row: 65},
          {col: 16, row: 63}, {col: 51, row: 66},
        ];
      case 'iron_labyrinth': // Alternating inner/outer canyon pockets
        return [
          {col: lo + 2, row: hi - 2}, {col: mid, row: lo + 1},
          {col: lo + 2, row: mid - 4}, {col: hi - 2, row: mid + 4},
          {col: mid + 14, row: hi - 2}, {col: mid - 14, row: lo + 2},
          {col: hi - 4, row: lo + 4}, {col: lo + 4, row: hi - 14},
        ];
      case 'marsh_delta': // Spread along 3 branching river deltas
        return [
          {col: 14, row: 64}, {col: 30, row: 66}, {col: 52, row: 66}, {col: 66, row: 60},
          {col: 15, row: 24}, {col: 34, row: 14}, {col: 52, row: 16}, {col: 66, row: 28},
        ];
      case 'sun_mesa': // 8 irregular perches ringing the plateau
        return [
          {col: 40, row: 66}, {col: 16, row: 56}, {col: 14, row: 30}, {col: 28, row: 13},
          {col: 53, row: 14}, {col: 66, row: 28}, {col: 65, row: 53}, {col: 52, row: 66},
        ];
      case 'scarlet_divide': // 4 NW side vs 4 SE side of diagonal cliff wall
        return [
          {col: 14, row: 16}, {col: 32, row: 14}, {col: 14, row: 36}, {col: 24, row: 28},
          {col: 65, row: 64}, {col: 48, row: 66}, {col: 66, row: 44}, {col: 55, row: 52},
        ];
      case 'imperial_ring': // Outer ring surrounding the grand lagoon
        return [
          {col: 40, row: 67}, {col: 19, row: 61}, {col: 13, row: 40}, {col: 20, row: 19},
          {col: 40, row: 13}, {col: 61, row: 19}, {col: 67, row: 40}, {col: 60, row: 61},
        ];
      default: // valley_of_kings & salt_basin — irregular tactical distances
        return [
          {col: mid - 2, row: hi - 1}, {col: lo + 5, row: hi - 9},
          {col: lo + 2, row: mid - 4}, {col: lo + 10, row: lo + 3},
          {col: mid + 8, row: lo + 1}, {col: hi - 3, row: lo + 11},
          {col: hi - 1, row: mid + 6}, {col: hi - 9, row: hi - 4},
        ];
    }
  };
  const keepSpawns = pickSpawns().map((p) => ({
    col: Math.max(6, Math.min(size - 7, Math.floor(p.col))),
    row: Math.max(6, Math.min(size - 7, Math.floor(p.row))),
  }));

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
  } else if (mapId === 'desert_stronghold') {
    // Diagonal cliff ridges + central quarry ring + corner oases
    paintPool(mid, mid, 0.0, 5.2);
    scatterCluster(mid, mid, 3.6, 'stone', 71, 0.78);
    for (let i = -9; i <= 9; i++) {
      if (Math.abs(i) > 2 && Math.abs(i) < 7) {
        setTerrain(mid + i, mid - 12, 'cliff');
        setTerrain(mid + i, mid + 12, 'cliff');
      }
    }
    for (const [ox, oy] of [[-18, 0], [18, 0], [0, -18], [0, 18]]) {
      paintPool(mid + ox, mid + oy, 2.2, 4.8);
      scatterCluster(mid + ox + 4, mid + oy, 2.4, 'tree', 72 + ox + oy, 0.72);
    }
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col + (k.col > mid ? -7 : 7), k.row, 2.3, 'tree', 80 + i, 0.72);
      scatterCluster(k.col, k.row + (k.row > mid ? -7 : 7), 2.1, 'iron', 90 + i, 0.7);
    }
    outpostSpawns = [
      {col: mid - 9, row: mid, initialSlot: null},
      {col: mid + 9, row: mid, initialSlot: null},
      {col: mid, row: mid - 9, initialSlot: null},
      {col: mid, row: mid + 9, initialSlot: null},
    ];
  } else if (mapId === 'mountain_pass') {
    // Two vertical cliff walls forming a tight central mountain pass with rich iron
    for (let r = 8; r < size - 8; r++) {
      const isGate = (r >= mid - 3 && r <= mid + 3) || r <= 12 || r >= size - 13;
      if (!isGate) {
        setTerrain(mid - 6, r, 'cliff');
        setTerrain(mid - 5, r, 'rock_ground');
        setTerrain(mid + 6, r, 'cliff');
        setTerrain(mid + 5, r, 'rock_ground');
      }
    }
    scatterCluster(mid, mid, 3.2, 'iron', 101, 0.8);
    scatterCluster(mid, mid - 9, 2.5, 'stone', 102, 0.78);
    scatterCluster(mid, mid + 9, 2.5, 'stone', 103, 0.78);
    paintPool(mid - 14, mid, 1.9, 4.4);
    paintPool(mid + 14, mid, 1.9, 4.4);
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col + (k.col > mid ? -6 : 6), k.row, 2.2, 'tree', 110 + i, 0.7);
    }
    outpostSpawns = [
      {col: mid, row: mid - 5, initialSlot: null},
      {col: mid, row: mid + 5, initialSlot: null},
    ];
  } else if (mapId === 'river_valley') {
    // Sweeping diagonal winding river from NW-ish to SE-ish with 3 wide crossings
    for (let c = 0; c < size; c++) {
      const wave = Math.round(Math.sin(c * 0.09) * 4);
      const ry = Math.round(c * 0.85) + 6 + wave;
      const isFord = (c >= 18 && c <= 23) || (c >= mid - 3 && c <= mid + 3) || (c >= size - 24 && c <= size - 19);
      for (let d = -2; d <= 2; d++) {
        if (isFord) setTerrain(c, ry + d, 'oasis');
        else if (Math.abs(d) <= 1) setTerrain(c, ry + d, 'water');
        else setTerrain(c, ry + d, 'oasis');
      }
      if (c % 5 === 0 && !isFord) scatterCluster(c, ry - 4, 1.8, 'tree', c, 0.65);
    }
    paintPool(size - 20, 18, 2.8, 7.0);
    paintPool(19, size - 19, 2.8, 7.0);
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col + (k.col > mid ? -7 : 7), k.row, 2.4, 'stone', 120 + i, 0.74);
      scatterCluster(k.col, k.row + (k.row > mid ? -7 : 7), 2.1, 'iron', 130 + i, 0.66);
    }
    outpostSpawns = [
      {col: 21, row: 24, initialSlot: null},
      {col: mid, row: mid + 6, initialSlot: null},
      {col: size - 21, row: size - 24, initialSlot: null},
    ];
  } else if (mapId === 'great_desert') {
    // Endless golden sand dunes with minimal oasis wells & rocky central ruin
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (Math.abs(Math.hypot(c - mid, r - mid) - 18) < 1.2) setTerrain(c, r, 'rock_ground');
      }
    }
    paintPool(mid, mid, 2.6, 5.2);
    for (const [ox, oy] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) {
      paintPool(mid + ox, mid + oy, 1.6, 3.8);
      scatterCluster(mid + ox, mid + oy + 4, 1.8, 'tree', 140 + ox, 0.62);
    }
    scatterCluster(mid - 14, mid, 2.4, 'iron', 145, 0.72);
    scatterCluster(mid + 14, mid, 2.4, 'stone', 146, 0.72);
    for (let i = 0; i < keepSpawns.length; i++) {
      const k = keepSpawns[i];
      scatterCluster(k.col + (k.col > mid ? -6 : 6), k.row, 2.0, 'tree', 150 + i, 0.58);
      scatterCluster(k.col, k.row + (k.row > mid ? -6 : 6), 1.9, 'stone', 160 + i, 0.65);
    }
    outpostSpawns = [
      {col: mid, row: mid - 11, initialSlot: null},
      {col: mid, row: mid + 11, initialSlot: null},
      {col: mid - 11, row: mid, initialSlot: null},
      {col: mid + 11, row: mid, initialSlot: null},
    ];
  } else if (mapId === 'coastal_haven') {
    // Western ocean bay coastline + lush eastern farmlands & hills
    for (let r = 0; r < size; r++) {
      const shore = 7 + Math.round(Math.sin(r * 0.14) * 3.5);
      for (let c = 0; c < shore; c++) setTerrain(c, r, 'water');
      for (let c = shore; c < shore + 4; c++) setTerrain(c, r, 'salt');
      for (let c = size - 18; c < size - 4; c++) {
        if ((c + r) % 3 !== 0) setTerrain(c, r, 'oasis');
      }
    }
    paintPool(mid + 8, mid, 3.0, 8.2);
    scatterCluster(mid + 10, mid - 8, 3.0, 'tree', 171, 0.78);
    scatterCluster(mid + 10, mid + 8, 3.0, 'tree', 172, 0.78);
    scatterCluster(mid - 6, mid - 10, 2.8, 'iron', 173, 0.76);
    scatterCluster(mid - 6, mid + 10, 2.8, 'stone', 174, 0.76);
    outpostSpawns = [
      {col: mid, row: mid - 12, initialSlot: null},
      {col: mid, row: mid + 12, initialSlot: null},
      {col: mid + 14, row: mid, initialSlot: null},
    ];
  } else if (mapId === 'green_plains') {
    // Lush 8-player meadow checkerboard with fertile center crossroads
    for (let r = 4; r < size - 4; r++) {
      for (let c = 4; c < size - 4; c++) {
        const block = (Math.floor(c / 10) + Math.floor(r / 10)) % 2 === 0;
        if (block || Math.hypot(c - mid, r - mid) < 12) setTerrain(c, r, 'oasis');
      }
    }
    paintPool(mid, mid, 2.8, 6.8);
    for (const [ox, oy] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) {
      scatterCluster(mid + ox, mid + oy, 3.2, 'tree', 180 + ox + oy, 0.75);
    }
    scatterCluster(mid - 9, mid, 2.2, 'stone', 185, 0.74);
    scatterCluster(mid + 9, mid, 2.2, 'iron', 186, 0.74);
    outpostSpawns = [
      {col: mid - 8, row: mid - 8, initialSlot: null},
      {col: mid + 8, row: mid - 8, initialSlot: null},
      {col: mid - 8, row: mid + 8, initialSlot: null},
      {col: mid + 8, row: mid + 8, initialSlot: null},
    ];
  } else if (mapId === 'arabian_city') {
    // Cross-shaped grand oasis canals splitting map into 4 distinct districts
    for (let i = 0; i < size; i++) {
      const ford = (i >= mid - 3 && i <= mid + 3) || (i >= 18 && i <= 22) || (i >= size - 23 && i <= size - 19);
      if (!ford) {
        setTerrain(mid, i, 'water'); setTerrain(mid + 1, i, 'water');
        setTerrain(i, mid, 'water'); setTerrain(i, mid + 1, 'water');
      }
      setTerrain(mid - 2, i, 'oasis'); setTerrain(mid + 3, i, 'oasis');
      setTerrain(i, mid - 2, 'oasis'); setTerrain(i, mid + 3, 'oasis');
    }
    paintPool(mid, mid, 4.2, 8.8);
    scatterCluster(mid - 14, mid - 14, 3.0, 'tree', 191, 0.74);
    scatterCluster(mid + 14, mid - 14, 3.0, 'tree', 192, 0.74);
    scatterCluster(mid - 14, mid + 14, 3.0, 'stone', 193, 0.74);
    scatterCluster(mid + 14, mid + 14, 3.0, 'iron', 194, 0.74);
    outpostSpawns = [
      {col: mid - 10, row: mid - 10, initialSlot: null},
      {col: mid + 10, row: mid - 10, initialSlot: null},
      {col: mid - 10, row: mid + 10, initialSlot: null},
      {col: mid + 10, row: mid + 10, initialSlot: null},
    ];
  } else if (mapId === 'island_hopping') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) setTerrain(c, r, 'water');
    }
    const islands = [
      [16,16,10],[40,15,10],[64,17,10],[15,42,10],[65,40,10],[18,64,10],[41,65,10],[63,63,10],[40,40,8],
    ];
    for (const [ix, iy, rad] of islands) {
      paintPool(ix, iy, 0, rad + 1.2);
      for (let r = iy - rad; r <= iy + rad; r++) {
        for (let c = ix - rad; c <= ix + rad; c++) {
          const d = Math.hypot(c - ix, r - iy);
          if (d < rad - 1.5) setTerrain(c, r, 'sand');
          else if (d < rad) setTerrain(c, r, 'oasis');
        }
      }
      scatterCluster(ix + (ix < mid ? 4 : -4), iy, 2.0, 'tree', ix + iy, 0.7);
      scatterCluster(ix, iy + (iy < mid ? 4 : -4), 1.6, 'stone', ix * 2, 0.72);
    }
    // Shallow sandbar causeways linking islands
    for (let i = 0; i < size; i++) {
      if (i > 12 && i < 68) { setTerrain(i, 40, 'sand'); setTerrain(i, 41, 'sand'); setTerrain(40, i, 'sand'); setTerrain(41, i, 'sand'); }
    }
    for (let r = 14; r < 66; r++) { setTerrain(16, r, 'sand'); setTerrain(64, r, 'sand'); }
    for (let c = 14; c < 66; c++) { setTerrain(c, 16, 'sand'); setTerrain(c, 64, 'sand'); }
    scatterCluster(mid, mid, 2.6, 'iron', 201, 0.8);
    outpostSpawns = [{col: 40, row: 40, initialSlot: null}];
  } else if (mapId === 'twin_peninsulas') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (Math.abs(c - mid) < 8 && r > 14 && r < size - 6) setTerrain(c, r, 'water');
        if ((c < 6 || c >= size - 6 || r < 6) && Math.hypot(c - mid, r - mid) > 22) setTerrain(c, r, 'water');
      }
    }
    // Northern & southern land bridges connecting both peninsulas
    for (let r = 7; r <= 14; r++) for (let c = 26; c <= 54; c++) setTerrain(c, r, 'oasis');
    for (let r = 39; r <= 43; r++) for (let c = 29; c <= 51; c++) setTerrain(c, r, 'sand');
    scatterCluster(mid, 10, 3.0, 'iron', 211, 0.78);
    scatterCluster(mid - 16, mid, 2.8, 'tree', 212, 0.75);
    scatterCluster(mid + 16, mid, 2.8, 'tree', 213, 0.75);
    scatterCluster(24, 58, 2.5, 'stone', 214, 0.75);
    scatterCluster(56, 58, 2.5, 'stone', 215, 0.75);
    outpostSpawns = [{col: mid, row: 11, initialSlot: null}, {col: mid, row: 41, initialSlot: null}];
  } else if (mapId === 'bullseye_crater') {
    for (let r = 0; r < size; r++) {
      const rx = mid + Math.round(Math.sin(r * 0.1) * 4);
      const isCross = (r > 12 && r < 18) || (r > 62 && r < 68);
      for (let d = -3; d <= 3; d++) {
        if (isCross) setTerrain(rx + d, r, 'sand');
        else if (Math.abs(d) <= 1) setTerrain(rx + d, r, 'water');
        else setTerrain(rx + d, r, 'oasis');
      }
    }
    paintPool(mid, mid, 9.5, 13.0);
    for (let r = mid - 6; r <= mid + 6; r++) for (let c = mid - 6; c <= mid + 6; c++) {
      if (Math.hypot(c - mid, r - mid) < 5.8) setTerrain(c, r, 'rock_ground');
    }
    scatterCluster(mid, mid, 3.4, 'iron', 221, 0.8);
    scatterCluster(mid, mid, 2.4, 'stone', 222, 0.72);
    for (let c = mid - 12; c <= mid + 12; c++) { setTerrain(c, mid, 'sand'); }
    for (const k of keepSpawns) {
      scatterCluster(k.col + (k.col > mid ? -6 : 6), k.row, 2.0, 'tree', k.col + k.row, 0.7);
    }
    outpostSpawns = [{col: mid, row: mid - 4, initialSlot: null}, {col: mid, row: mid + 4, initialSlot: null}];
  } else if (mapId === 'iron_labyrinth') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const d = Math.hypot(c - mid, r - mid);
        const gate = Math.abs(c - mid) < 4 || Math.abs(r - mid) < 4;
        if (!gate && ((d > 14 && d < 16.5) || (d > 26 && d < 28.2))) setTerrain(c, r, 'cliff');
        else if (d < 14) setTerrain(c, r, 'rock_ground');
      }
    }
    paintPool(mid, mid, 3.0, 6.2);
    scatterCluster(mid - 8, mid, 2.8, 'iron', 231, 0.82);
    scatterCluster(mid + 8, mid, 2.8, 'iron', 232, 0.82);
    scatterCluster(mid, mid - 8, 2.6, 'stone', 233, 0.8);
    scatterCluster(mid, mid + 8, 2.6, 'stone', 234, 0.8);
    for (const k of keepSpawns) scatterCluster(k.col + (k.col > mid ? -6 : 6), k.row, 2.2, 'tree', k.col, 0.68);
    outpostSpawns = [{col: mid - 10, row: mid - 10, initialSlot: null}, {col: mid + 10, row: mid + 10, initialSlot: null}];
  } else if (mapId === 'marsh_delta') {
    for (let r = 0; r < size; r++) {
      const branches = r < mid ? [mid + Math.round(Math.sin(r * 0.12) * 3)] : [mid - Math.round((r - mid) * 0.62), mid, mid + Math.round((r - mid) * 0.62)];
      for (const bx of branches) {
        const isFord = (r > 26 && r < 31) || (r > 52 && r < 57);
        for (let d = -2; d <= 2; d++) {
          if (isFord) setTerrain(bx + d, r, 'oasis');
          else if (Math.abs(d) <= 1) setTerrain(bx + d, r, 'water');
          else setTerrain(bx + d, r, 'oasis');
        }
      }
    }
    for (const [tx, ty] of [[22,30],[58,30],[28,50],[52,50],[40,22]]) {
      paintPool(tx, ty, 1.5, 6.2); scatterCluster(tx, ty, 3.0, 'tree', tx + ty, 0.78);
    }
    scatterCluster(mid - 16, mid + 4, 2.4, 'stone', 241, 0.75);
    scatterCluster(mid + 16, mid + 4, 2.4, 'iron', 242, 0.75);
    outpostSpawns = [{col: mid, row: 28, initialSlot: null}, {col: mid, row: 55, initialSlot: null}];
  } else if (mapId === 'sun_mesa') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const d = Math.hypot(c - mid, r - mid);
        const ramp = Math.abs(c - mid) < 4 || Math.abs(r - mid) < 4;
        if (d < 15) setTerrain(c, r, 'rock_ground');
        else if (d < 18 && !ramp) setTerrain(c, r, 'cliff');
      }
    }
    for (const k of keepSpawns) {
      paintPool(k.col + (mid - k.col) * 0.35, k.row + (mid - k.row) * 0.35, 1.9, 4.4);
      scatterCluster(k.col + (k.col > mid ? -5 : 5), k.row, 2.0, 'tree', k.col + k.row, 0.72);
    }
    scatterCluster(mid - 6, mid - 5, 3.0, 'iron', 251, 0.8);
    scatterCluster(mid + 6, mid + 5, 3.0, 'stone', 252, 0.8);
    outpostSpawns = [{col: mid, row: mid, initialSlot: null}];
  } else if (mapId === 'scarlet_divide') {
    for (let i = 0; i < size; i++) {
      const cy = size - 1 - i;
      const isPass = (i > 17 && i < 24) || (i > size - 25 && i < size - 18);
      for (let d = -2; d <= 2; d++) {
        if (isPass) setTerrain(i + d, cy, 'rock_ground');
        else if (Math.abs(d) <= 1) setTerrain(i + d, cy, 'cliff');
        else setTerrain(i + d, cy, 'rock_ground');
      }
    }
    paintPool(22, 22, 2.6, 6.2); paintPool(58, 58, 2.6, 6.2);
    scatterCluster(24, 28, 2.6, 'tree', 261, 0.74); scatterCluster(56, 52, 2.6, 'tree', 262, 0.74);
    scatterCluster(20, 58, 2.6, 'iron', 263, 0.8); scatterCluster(60, 22, 2.6, 'stone', 264, 0.8);
    outpostSpawns = [{col: 20, row: 59, initialSlot: null}, {col: 59, row: 20, initialSlot: null}];
  } else if (mapId === 'imperial_ring') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const d = Math.hypot(c - mid, r - mid);
        const bridge = Math.abs(c - mid) < 3 || Math.abs(r - mid) < 3;
        if (d > 11 && d < 18 && !bridge) setTerrain(c, r, 'water');
        else if (d >= 18 && d < 22) setTerrain(c, r, 'oasis');
        else if (d <= 11) setTerrain(c, r, 'oasis');
      }
    }
    scatterCluster(mid, mid, 3.2, 'iron', 271, 0.8);
    scatterCluster(mid, mid - 6, 2.2, 'stone', 272, 0.76);
    scatterCluster(mid, mid + 6, 2.2, 'tree', 273, 0.76);
    for (const k of keepSpawns) scatterCluster(k.col + (k.col > mid ? -6 : 6), k.row, 2.2, 'tree', k.col, 0.72);
    outpostSpawns = [{col: mid - 6, row: mid, initialSlot: null}, {col: mid + 6, row: mid, initialSlot: null}];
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

function eocMapHash(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function generateIsoMap(mapId: MapId): IsoMapLayout {
  const base = generateIsoMapBase(mapId);
  const targetSize = getMapById(mapId).size;
  if (targetSize <= base.size) return base;

  const scale = targetSize / base.size;
  let seed = 2166136261;
  for (let i = 0; i < mapId.length; i++) {
    seed ^= mapId.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  seed = seed >>> 0;

  const inB = (c: number, r: number) => c >= 0 && r >= 0 && c < targetSize && r < targetSize;
  const keepSpawns = base.keepSpawns.map((k) => ({
    col: Math.max(16, Math.min(targetSize - 17, Math.round(k.col * scale))),
    row: Math.max(16, Math.min(targetSize - 17, Math.round(k.row * scale))),
  }));
  const outpostSpawns = base.outpostSpawns.map((op) => ({
    ...op,
    col: Math.max(12, Math.min(targetSize - 13, Math.round(op.col * scale))),
    row: Math.max(12, Math.min(targetSize - 13, Math.round(op.row * scale))),
  }));

  // Domain-warped upscale -> pantai, sungai, & tebing bergelombang organik
  const tiles: GridTile[][] = new Array(targetSize);
  const ph1 = seed & 15, ph2 = (seed >>> 4) & 15;
  for (let r = 0; r < targetSize; r++) {
    const rowArr: GridTile[] = new Array(targetSize);
    const sR = Math.sin(r * 0.085 + ph1) * 2.2;
    const cR = Math.cos(r * 0.05) * 1.4;
    for (let c = 0; c < targetSize; c++) {
      const wx = sR + Math.cos(c * 0.065 - r * 0.04) * 1.6;
      const wy = Math.cos(c * 0.085 + ph2) * 2.2 + cR;
      const sc = Math.max(0, Math.min(base.size - 1, Math.floor((c + wx) / scale)));
      const sr = Math.max(0, Math.min(base.size - 1, Math.floor((r + wy) / scale)));
      const bt = base.tiles[sr][sc];
      let resource: ResourceNodeType = "none";
      if (bt.resource !== "none") {
        const keepProb = bt.resource === "tree" ? 0.44 : bt.resource === "stone" ? 0.36 : 0.32;
        if (eocMapHash(c, r, seed ^ 0x9e37) < keepProb) resource = bt.resource;
      }
      rowArr[c] = {col: c, row: r, terrain: bt.terrain, resource, variant: (c * 17 + r * 31) % 6, reserved: false};
    }
    tiles[r] = rowArr;
  }

  const distKeep = (c: number, r: number) => {
    let best = 9999;
    for (let i = 0; i < keepSpawns.length; i++) {
      const d = Math.hypot(c - keepSpawns[i].col, r - keepSpawns[i].row);
      if (d < best) best = d;
    }
    return best;
  };

  const paintBlob = (cx: number, cy: number, rad: number, terrain: TileTerrain, res: ResourceNodeType, density: number, bSeed: number) => {
    const ri = Math.ceil(rad * 1.2);
    const r0 = Math.max(0, cy - ri), r1 = Math.min(targetSize - 1, cy + ri);
    const c0 = Math.max(0, cx - ri), c1 = Math.min(targetSize - 1, cx + ri);
    for (let r = r0; r <= r1; r++) {
      const rowArr = tiles[r];
      for (let c = c0; c <= c1; c++) {
        const d = Math.hypot(c - cx, r - cy) / rad;
        if (d <= 0.78 + eocMapHash(c, r, bSeed) * 0.44) {
          const t = rowArr[c];
          if (terrain === "water") t.terrain = "water";
          else if (t.terrain !== "water" && (terrain === "cliff" || t.terrain !== "cliff")) t.terrain = terrain;
          if (res !== "none" && t.terrain !== "water" && t.terrain !== "cliff" && eocMapHash(c, r, bSeed ^ 0x71) < density) {
            t.resource = res;
          }
        }
      }
    }
  };

  // Rantai pegunungan / tebing memanjang ala Stronghold Crusader
  const paintRidge = (sx: number, sy: number, ang: number, len: number, thick: number, rSeed: number) => {
    const steps = Math.max(3, Math.round(len / 3));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const wob = Math.sin(t * Math.PI * 2.5 + (rSeed & 7)) * 4;
      const px = Math.round(sx + Math.cos(ang) * len * t + Math.cos(ang + 1.57) * wob);
      const py = Math.round(sy + Math.sin(ang) * len * t + Math.sin(ang + 1.57) * wob);
      if (distKeep(px, py) < 24) continue;
      paintBlob(px, py, thick * 1.9, "rock_ground", "none", 0, rSeed + i);
      paintBlob(px, py, thick, "cliff", "none", 0, rSeed + i * 3);
      if (i % 2 === 0) paintBlob(px + Math.round(thick * 1.3), py + 2, thick * 1.1, "rock_ground", i % 4 === 0 ? "iron" : "stone", 0.52, rSeed + i * 7);
    }
  };

  // Tebing gunung, oasis, hutan palem lebat, salt flat, tambang batu & besi (~180 formasi!)
  const totalFeatures = Math.round((targetSize * targetSize) / 890); // ~180 di 400x400
  for (let i = 0; i < totalFeatures; i++) {
    const fx = 14 + Math.floor(eocMapHash(i, 1, seed) * (targetSize - 28));
    const fy = 14 + Math.floor(eocMapHash(i, 2, seed) * (targetSize - 28));
    if (distKeep(fx, fy) < 24) continue;
    const roll = eocMapHash(i, 3, seed);
    if (roll < 0.19) {
      // Pegunungan / tebing memanjang + urat besi & batu
      const ang = eocMapHash(i, 4, seed) * Math.PI * 2;
      paintRidge(fx, fy, ang, 16 + (i % 18), 3.2 + (i % 3), seed + i * 11);
    } else if (roll < 0.48) {
      // Hutan palem lebat
      const rad = 7 + (i % 7);
      paintBlob(fx, fy, rad, "oasis", "tree", 0.5, seed + i * 5);
    } else if (roll < 0.63) {
      // Kolam oasis liar + hutan di tepinya
      paintBlob(fx, fy, 9 + (i % 5), "oasis", "tree", 0.36, seed + i * 13);
      paintBlob(fx, fy, 4 + (i % 4), "water", "none", 0, seed + i * 17);
    } else if (roll < 0.77) {
      // Tambang batu besar
      paintBlob(fx, fy, 5.5 + (i % 4), "rock_ground", "stone", 0.58, seed + i * 19);
    } else if (roll < 0.90) {
      // Urat tambang besi kaya
      paintBlob(fx, fy, 4.8 + (i % 3), "rock_ground", "iron", 0.55, seed + i * 23);
    } else {
      // Dataran garam / alkali gurun
      paintBlob(fx, fy, 8 + (i % 7), "salt", "none", 0, seed + i * 29);
    }
  }

  // Apron rock_ground cepat pakai Uint8Array di sekitar semua cliff
  const cliffMask = new Uint8Array(targetSize * targetSize);
  for (let r = 0; r < targetSize; r++) {
    const row = tiles[r], off = r * targetSize;
    for (let c = 0; c < targetSize; c++) if (row[c].terrain === "cliff") cliffMask[off + c] = 1;
  }
  for (let r = 2; r < targetSize - 2; r++) {
    const row = tiles[r];
    for (let c = 2; c < targetSize - 2; c++) {
      if (row[c].terrain !== "sand") continue;
      if (cliffMask[(r - 2) * targetSize + c] || cliffMask[(r + 2) * targetSize + c] || cliffMask[r * targetSize + c - 2] || cliffMask[r * targetSize + c + 2]) {
        if (eocMapHash(c, r, seed ^ 0x33) < 0.7) row[c].terrain = "rock_ground";
      }
    }
  }

  // Halaman Keep super lega (radius 12) + resource awal melimpah di luar halaman
  const mid = targetSize / 2;
  keepSpawns.forEach((k, idx) => {
    const ang = Math.atan2(mid - k.row, mid - k.col);
    paintBlob(Math.round(k.col + Math.cos(ang + 0.85) * 19), Math.round(k.row + Math.sin(ang + 0.85) * 19), 7, "oasis", "tree", 0.54, seed + idx * 31);
    paintBlob(Math.round(k.col + Math.cos(ang + 1.55) * 23), Math.round(k.row + Math.sin(ang + 1.55) * 23), 6, "oasis", "tree", 0.48, seed + idx * 43);
    paintBlob(Math.round(k.col + Math.cos(ang - 0.85) * 20), Math.round(k.row + Math.sin(ang - 0.85) * 20), 5.5, "rock_ground", "stone", 0.6, seed + idx * 37);
    paintBlob(Math.round(k.col + Math.cos(ang - 1.55) * 22), Math.round(k.row + Math.sin(ang - 1.55) * 22), 4.5, "rock_ground", "iron", 0.55, seed + idx * 41);

    for (let r = k.row - 12; r <= k.row + 12; r++) {
      for (let c = k.col - 12; c <= k.col + 12; c++) {
        if (!inB(c, r) || Math.hypot(c - k.col, r - k.row) > 12.2) continue;
        tiles[r][c].terrain = "sand";
        tiles[r][c].resource = "none";
        if (Math.abs(r - k.row) <= 2 && Math.abs(c - k.col) <= 2) tiles[r][c].reserved = true;
      }
    }
  });

  // Pad outpost bersih
  for (const op of outpostSpawns) {
    for (let r = op.row - 3; r <= op.row + 3; r++) {
      for (let c = op.col - 3; c <= op.col + 3; c++) {
        if (!inB(c, r)) continue;
        if (tiles[r][c].terrain === "water" || tiles[r][c].terrain === "cliff") tiles[r][c].terrain = "sand";
        tiles[r][c].resource = "none";
      }
    }
  }

  return {id: mapId, size: targetSize, tiles, keepSpawns, outpostSpawns};
}
