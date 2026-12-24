export type MapId = 'dunes' | 'canyons' | 'badlands' | 'oasis';
export type FactionId = 'aurelian' | 'ironcrest' | 'verdant' | 'ashen';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type BuildCategory = 'castle' | 'industry' | 'food' | 'town' | 'military';

export type BuildingType =
  | 'wall'
  | 'gatehouse'
  | 'watchtower'
  | 'bastion'
  | 'stockpile'
  | 'woodcutter'
  | 'quarry'
  | 'farm'
  | 'windmill'
  | 'bakery'
  | 'hovel'
  | 'sanctuary'
  | 'barracks'
  | 'workshop';

export type UnitType = 'swordsman' | 'archer' | 'pikeman' | 'catapult';
export type CommandStance = 'defend' | 'charge';
export type GamePhase = 'loading' | 'lobby' | 'playing' | 'victory' | 'defeat';

export type TileTerrain = 'sand' | 'oasis' | 'water' | 'rock_ground' | 'cliff';
export type ResourceNodeType = 'none' | 'tree' | 'stone';

export interface Resources {
  wood: number;
  stone: number;
  food: number;
  gold: number;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  tagline: string;
  startingResources: Resources;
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
  goldRateMult: number;
  archerRangeMult: number;
  structureHpMult: number;
  woodFoodRateMult: number;
  unitSpeedMult: number;
  meleeDamageMult: number;
  trainTimeMult: number;
}

export interface DifficultyDefinition {
  id: Difficulty;
  label: string;
  enemyKeepHp: number;
  waveIntervalSec: number;
  initialWaveDelaySec: number;
  waveBaseSize: number;
  enemyStatMult: number;
  siegeWaveStart: number;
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
  income?: Partial<Resources>;
  popCapBonus?: number;
  popularityBonus?: number;
  range?: number;
  attackDamage?: number;
  attackCooldown?: number;
}

export interface UnitDefinition {
  id: UnitType;
  name: string;
  shortName: string;
  cost: Partial<Resources>;
  maxHp: number;
  damage: number;
  range: number;
  speed: number;
  attackCooldown: number;
  trainTime: number;
  buildingReq: 'barracks' | 'workshop';
  splashRadius?: number;
  buildingDamageMult?: number;
}

export interface SkirmishConfig {
  mapId: MapId;
  playerFaction: FactionId;
  enemyFaction: FactionId;
  difficulty: Difficulty;
}

export interface LocalGameStats {
  matchesWon: number;
  matchesPlayed: number;
  fastestVictorySeconds: number | null;
  winsByFaction: Partial<Record<FactionId, number>>;
}

export interface MatchSummary {
  victory: boolean;
  elapsedSeconds: number;
  buildingsConstructed: number;
  unitsTrained: number;
  enemiesDefeated: number;
  isNewRecord: boolean;
}

export interface IsoHudSnapshot {
  phase: GamePhase;
  resources: Resources;
  incomePerSec: Resources;
  popularity: number; // 0..100
  foodVarietyCount: number;
  populationUsed: number;
  populationCap: number;
  playerKeepHp: number;
  playerKeepMaxHp: number;
  enemyKeepHp: number;
  enemyKeepMaxHp: number;
  playerUnits: number;
  enemyUnits: number;
  barracksCount: number;
  workshopCount: number;
  trainingCount: number;
  trainingProgress: number;
  trainingLabel: string | null;
  stance: CommandStance;
  selectedBuild: BuildingType | null;
  elapsedSeconds: number;
  waveNumber: number;
  nextWaveIn: number;
  muted: boolean;
  zoom: number;
  placementNotice: string | null;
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

export interface IsoMapLayout {
  size: number;
  tiles: GridTile[][];
  playerKeep: {col: number; row: number};
  enemyKeep: {col: number; row: number};
}

export const MAP_SIZE = 28;
export const TILE_W = 64;
export const TILE_H = 32;

export const STATS_STORAGE_KEY = 'sand_and_crown_iso_stats_v1';

export const MAPS: readonly MapDefinition[] = [
  {
    id: 'dunes',
    name: 'Dunes of Al-Qasr',
    tagline: 'Balanced desert with twin oases',
    startingResources: {wood: 220, stone: 180, food: 140, gold: 220},
    accentHex: '#F5A623',
    sandBase: '#E2C58E',
    sandAlt: '#D8B97F',
    cliffColor: '#B58958',
    traits: ['Balanced', 'Twin Oases'],
  },
  {
    id: 'canyons',
    name: 'Twin Canyons',
    tagline: 'Cliff chokepoint & river ford',
    startingResources: {wood: 200, stone: 220, food: 140, gold: 220},
    accentHex: '#C97B4B',
    sandBase: '#D9AE78',
    sandAlt: '#CFA169',
    cliffColor: '#9E6842',
    traits: ['Chokepoint', 'River Crossing'],
  },
  {
    id: 'badlands',
    name: 'Crimson Badlands',
    tagline: 'Stone-rich mesas, scarce wood',
    startingResources: {wood: 180, stone: 260, food: 130, gold: 240},
    accentHex: '#B84A39',
    sandBase: '#CF9C77',
    sandAlt: '#C48E68',
    cliffColor: '#8B4F3B',
    traits: ['Rich Stone', 'Scarce Palms'],
  },
  {
    id: 'oasis',
    name: 'Sunken Oasis',
    tagline: 'Lush contested central basin',
    startingResources: {wood: 240, stone: 190, food: 170, gold: 220},
    accentHex: '#2F9A70',
    sandBase: '#DCC18B',
    sandAlt: '#D2B57D',
    cliffColor: '#A8875B',
    traits: ['Lush Center', 'High Food'],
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
    bonusShort: '+20% Gold · +15% Bow Range',
    goldRateMult: 1.2,
    archerRangeMult: 1.15,
    structureHpMult: 1.0,
    woodFoodRateMult: 1.0,
    unitSpeedMult: 1.0,
    meleeDamageMult: 1.0,
    trainTimeMult: 1.0,
  },
  {
    id: 'ironcrest',
    name: 'Ironcrest Wardens',
    shortName: 'Ironcrest',
    primaryHex: '#2A4E82',
    secondaryHex: '#CBD5E1',
    bannerHex: '#4379C7',
    bonusShort: '+30% Wall & Tower HP',
    goldRateMult: 1.0,
    archerRangeMult: 1.0,
    structureHpMult: 1.3,
    woodFoodRateMult: 1.0,
    unitSpeedMult: 1.0,
    meleeDamageMult: 1.0,
    trainTimeMult: 1.0,
  },
  {
    id: 'verdant',
    name: 'Verdant Nomads',
    shortName: 'Verdant',
    primaryHex: '#227D5B',
    secondaryHex: '#EFE2C6',
    bannerHex: '#31AE7E',
    bonusShort: '+25% Wood & Food · +15% Speed',
    goldRateMult: 1.0,
    archerRangeMult: 1.0,
    structureHpMult: 1.0,
    woodFoodRateMult: 1.25,
    unitSpeedMult: 1.15,
    meleeDamageMult: 1.0,
    trainTimeMult: 1.0,
  },
  {
    id: 'ashen',
    name: 'Ashen Dominion',
    shortName: 'Ashen',
    primaryHex: '#A62B3A',
    secondaryHex: '#22262E',
    bannerHex: '#D84356',
    bonusShort: '+20% Melee · Faster Training',
    goldRateMult: 1.0,
    archerRangeMult: 1.0,
    structureHpMult: 1.0,
    woodFoodRateMult: 1.0,
    unitSpeedMult: 1.0,
    meleeDamageMult: 1.2,
    trainTimeMult: 0.72,
  },
] as const;

export const DIFFICULTIES: readonly DifficultyDefinition[] = [
  {
    id: 'easy',
    label: 'Easy',
    enemyKeepHp: 900,
    waveIntervalSec: 36,
    initialWaveDelaySec: 30,
    waveBaseSize: 3,
    enemyStatMult: 0.84,
    siegeWaveStart: 4,
  },
  {
    id: 'normal',
    label: 'Normal',
    enemyKeepHp: 1200,
    waveIntervalSec: 28,
    initialWaveDelaySec: 24,
    waveBaseSize: 4,
    enemyStatMult: 1.0,
    siegeWaveStart: 3,
  },
  {
    id: 'hard',
    label: 'Hard',
    enemyKeepHp: 1600,
    waveIntervalSec: 22,
    initialWaveDelaySec: 18,
    waveBaseSize: 6,
    enemyStatMult: 1.18,
    siegeWaveStart: 2,
  },
] as const;

export const BUILD_CATEGORIES: ReadonlyArray<{id: BuildCategory; label: string}> = [
  {id: 'castle', label: 'Castle'},
  {id: 'industry', label: 'Industry'},
  {id: 'food', label: 'Food'},
  {id: 'town', label: 'Town'},
  {id: 'military', label: 'Military'},
] as const;

export const BUILDINGS: readonly BuildingDefinition[] = [
  // CASTLE
  {
    id: 'wall',
    category: 'castle',
    name: 'Stone Wall',
    shortName: 'Wall',
    cost: {stone: 14},
    maxHp: 320,
    summary: 'Auto-connecting battlement wall',
    bonusHint: 'Channels enemy siege waves',
  },
  {
    id: 'gatehouse',
    category: 'castle',
    name: 'Gatehouse',
    shortName: 'Gate',
    cost: {wood: 20, stone: 36},
    maxHp: 420,
    summary: 'Friendly units pass through freely',
    bonusHint: 'Connects cleanly with walls',
  },
  {
    id: 'watchtower',
    category: 'castle',
    name: 'Watchtower',
    shortName: 'Tower',
    cost: {wood: 25, stone: 48, gold: 20},
    maxHp: 340,
    summary: 'Stationed archers fire arrows',
    bonusHint: 'Long-range wall defense',
    range: 7.4,
    attackDamage: 16,
    attackCooldown: 0.9,
  },
  {
    id: 'bastion',
    category: 'castle',
    name: 'Grand Bastion',
    shortName: 'Bastion',
    cost: {wood: 40, stone: 90, gold: 45},
    maxHp: 620,
    summary: 'Heavy turret with twin archers',
    bonusHint: 'Massive HP & wide fire arc',
    range: 8.8,
    attackDamage: 24,
    attackCooldown: 0.72,
  },
  // INDUSTRY
  {
    id: 'stockpile',
    category: 'industry',
    name: 'Stockpile',
    shortName: 'Stock',
    cost: {wood: 20},
    maxHp: 180,
    summary: 'Shows live stacked resources',
    bonusHint: '+12% local Wood/Stone boost',
    income: {wood: 1.0, stone: 0.8},
  },
  {
    id: 'woodcutter',
    category: 'industry',
    name: 'Woodcutter',
    shortName: 'Lumber',
    cost: {wood: 28, gold: 10},
    maxHp: 150,
    summary: 'Produces Wood over time',
    bonusHint: '+50% adjacent to palms',
    income: {wood: 5.2},
  },
  {
    id: 'quarry',
    category: 'industry',
    name: 'Stone Quarry',
    shortName: 'Quarry',
    cost: {wood: 42, gold: 18},
    maxHp: 210,
    summary: 'Carves Stone blocks',
    bonusHint: '+50% adjacent to rocks',
    income: {stone: 4.4},
  },
  // FOOD
  {
    id: 'farm',
    category: 'food',
    name: 'Wheat Farm',
    shortName: 'Farm',
    cost: {wood: 32, gold: 12},
    maxHp: 130,
    summary: 'Swaying wheat field',
    bonusHint: '+50% on oasis grass',
    income: {food: 5.5},
  },
  {
    id: 'windmill',
    category: 'food',
    name: 'Windmill',
    shortName: 'Mill',
    cost: {wood: 55, stone: 25, gold: 24},
    maxHp: 190,
    summary: 'Grinds wheat into flour',
    bonusHint: 'Boosts Farm output & Popularity',
    income: {food: 3.5, gold: 2.0},
    popularityBonus: 8,
  },
  {
    id: 'bakery',
    category: 'food',
    name: 'Bakery',
    shortName: 'Bakery',
    cost: {wood: 38, stone: 20, gold: 20},
    maxHp: 160,
    summary: 'Bakes bread for high morale',
    bonusHint: 'Raises Food & Gold tax',
    income: {food: 4.8, gold: 3.0},
    popularityBonus: 10,
  },
  // TOWN
  {
    id: 'hovel',
    category: 'town',
    name: 'Hovel',
    shortName: 'Hovel',
    cost: {wood: 24, stone: 10},
    maxHp: 140,
    summary: 'Desert house (+10 Max Pop)',
    bonusHint: 'Supports larger armies',
    popCapBonus: 10,
  },
  {
    id: 'sanctuary',
    category: 'town',
    name: 'Golden Dome',
    shortName: 'Dome',
    cost: {stone: 65, gold: 60},
    maxHp: 300,
    summary: 'Boosts Popularity & Gold tax',
    bonusHint: '+18 Popularity aura',
    income: {gold: 4.5},
    popularityBonus: 18,
  },
  // MILITARY
  {
    id: 'barracks',
    category: 'military',
    name: 'Barracks',
    shortName: 'Barracks',
    cost: {wood: 65, stone: 38, gold: 35},
    maxHp: 320,
    summary: 'Trains Swords, Archers, Pikes',
    bonusHint: 'Extra barracks speed recruiting',
    popCapBonus: 6,
  },
  {
    id: 'workshop',
    category: 'military',
    name: 'Siege Workshop',
    shortName: 'Siege',
    cost: {wood: 85, stone: 48, gold: 55},
    maxHp: 310,
    summary: 'Builds Catapult siege engines',
    bonusHint: 'Hurls boulders at walls & keeps',
  },
] as const;

export const UNITS: readonly UnitDefinition[] = [
  {
    id: 'swordsman',
    name: 'Swordsman',
    shortName: 'Sword',
    cost: {food: 10, gold: 18},
    maxHp: 110,
    damage: 16,
    range: 1.15,
    speed: 2.35,
    attackCooldown: 0.9,
    trainTime: 2.1,
    buildingReq: 'barracks',
  },
  {
    id: 'archer',
    name: 'Archer',
    shortName: 'Archer',
    cost: {wood: 10, food: 8, gold: 22},
    maxHp: 68,
    damage: 13,
    range: 6.4,
    speed: 2.25,
    attackCooldown: 1.05,
    trainTime: 2.3,
    buildingReq: 'barracks',
  },
  {
    id: 'pikeman',
    name: 'Pikeman',
    shortName: 'Pike',
    cost: {wood: 8, food: 12, gold: 28},
    maxHp: 165,
    damage: 21,
    range: 1.45,
    speed: 1.95,
    attackCooldown: 1.05,
    trainTime: 2.7,
    buildingReq: 'barracks',
  },
  {
    id: 'catapult',
    name: 'Catapult',
    shortName: 'Catapult',
    cost: {wood: 55, stone: 25, gold: 65},
    maxHp: 210,
    damage: 42,
    range: 8.6,
    speed: 1.35,
    attackCooldown: 2.8,
    trainTime: 4.4,
    buildingReq: 'workshop',
    splashRadius: 1.5,
    buildingDamageMult: 2.2,
  },
] as const;

export const LOADING_TIPS: readonly string[] = [
  'Connect Stone Walls next to Gatehouses so friendly troops march straight out while raiders are funneled!',
  'Build a Windmill and Bakery to boost Food variety and skyrocket Popularity in the Royal Ledger.',
  'Place Golden Dome Sanctuaries to raise Popularity and accelerate Gold tax income.',
  'Tap or drag the live minimap to leap instantly across the 28×28 desert battlefield.',
  'Use Catapults from your Siege Workshop to shatter enemy walls, towers, and the rival Keep!',
  'Toggle x1 / x5 in the Military tab to muster massive Crusader-scale armies fast.',
] as const;

export function getMapById(id: MapId): MapDefinition {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

export function getFactionById(id: FactionId): FactionDefinition {
  return FACTIONS.find((f) => f.id === id) ?? FACTIONS[0];
}

export function getDifficultyById(id: Difficulty): DifficultyDefinition {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

export function getBuildingById(id: BuildingType): BuildingDefinition {
  return BUILDINGS.find((b) => b.id === id) ?? BUILDINGS[0];
}

export function getUnitById(id: UnitType): UnitDefinition {
  return UNITS.find((u) => u.id === id) ?? UNITS[0];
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
  if (cost.food) parts.push(`${cost.food}F`);
  if (cost.gold) parts.push(`${cost.gold}G`);
  return parts.join(' ');
}

export function canAfford(resources: Resources, cost: Partial<Resources>, qty = 1): boolean {
  return (
    resources.wood >= (cost.wood ?? 0) * qty &&
    resources.stone >= (cost.stone ?? 0) * qty &&
    resources.food >= (cost.food ?? 0) * qty &&
    resources.gold >= (cost.gold ?? 0) * qty
  );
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

export function getFavoriteFaction(stats: LocalGameStats): FactionDefinition | null {
  let bestId: FactionId | null = null;
  let bestWins = 0;
  for (const f of FACTIONS) {
    const w = stats.winsByFaction[f.id] ?? 0;
    if (w > bestWins) {
      bestWins = w;
      bestId = f.id;
    }
  }
  return bestId ? getFactionById(bestId) : null;
}

export function generateIsoMap(mapId: MapId): IsoMapLayout {
  const size = MAP_SIZE;
  const playerKeep = {col: 14, row: 23};
  const enemyKeep = {col: 13, row: 4};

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

  const inBounds = (c: number, r: number) => c >= 0 && r >= 0 && c < size && r < size;
  const setTerrain = (c: number, r: number, terrain: TileTerrain) => {
    if (inBounds(c, r)) tiles[r][c].terrain = terrain;
  };
  const setResource = (c: number, r: number, resource: ResourceNodeType) => {
    if (!inBounds(c, r)) return;
    const t = tiles[r][c];
    if (!t.reserved && t.terrain !== 'water' && t.terrain !== 'cliff') {
      t.resource = resource;
    }
  };
  const scatterCluster = (cx: number, cy: number, radius: number, resource: ResourceNodeType, seed: number) => {
    for (let r = cy - radius; r <= cy + radius; r++) {
      for (let c = cx - radius; c <= cx + radius; c++) {
        const d = Math.hypot(c - cx, r - cy);
        if (d <= radius && ((c * 13 + r * 7 + seed) % 3 !== 0)) {
          setResource(c, r, resource);
        }
      }
    }
  };

  if (mapId === 'dunes') {
    // Two scenic oasis pools framing central desert highway
    const pools = [{cx: 8, cy: 14, rx: 2.5}, {cx: 19, cy: 13, rx: 2.5}];
    for (const p of pools) {
      for (let r = p.cy - 4; r <= p.cy + 4; r++) {
        for (let c = p.cx - 4; c <= p.cx + 4; c++) {
          const d = Math.hypot(c - p.cx, r - p.cy);
          if (d < p.rx * 0.58) setTerrain(c, r, 'water');
          else if (d < p.rx * 1.45) setTerrain(c, r, 'oasis');
        }
      }
      scatterCluster(p.cx - 2, p.cy + 1, 2, 'tree', 1);
      scatterCluster(p.cx + 2, p.cy - 1, 2, 'tree', 2);
    }
    scatterCluster(5, 22, 2, 'tree', 3);
    scatterCluster(22, 21, 2, 'tree', 4);
    scatterCluster(3, 18, 2, 'stone', 5);
    scatterCluster(24, 17, 2, 'stone', 6);
    scatterCluster(5, 7, 2, 'stone', 7);
    scatterCluster(22, 8, 2, 'stone', 8);
    // Subtle rocky patches
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if ((c === 0 || c === size - 1) && r >= 11 && r <= 16) setTerrain(c, r, 'rock_ground');
      }
    }
  } else if (mapId === 'canyons') {
    // River splitting map horizontally with central wide ford (cols 11..16)
    for (let c = 0; c < size; c++) {
      if (c <= 10 || c >= 17) {
        setTerrain(c, 13, 'water');
        setTerrain(c, 14, 'water');
      }
      if (c <= 8 || c >= 19) {
        setTerrain(c, 11, 'cliff');
        setTerrain(c, 16, 'cliff');
      }
    }
    for (let c = 9; c <= 18; c++) {
      setTerrain(c, 12, 'oasis');
      setTerrain(c, 15, 'oasis');
    }
    scatterCluster(9, 17, 2, 'tree', 1);
    scatterCluster(18, 17, 2, 'tree', 2);
    scatterCluster(4, 21, 2, 'stone', 3);
    scatterCluster(23, 21, 2, 'stone', 4);
    scatterCluster(5, 7, 2, 'stone', 5);
    scatterCluster(22, 7, 2, 'stone', 6);
    scatterCluster(10, 9, 2, 'tree', 7);
    scatterCluster(18, 9, 2, 'tree', 8);
  } else if (mapId === 'badlands') {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if ((c * 3 + r * 5) % 4 === 0 || (c >= 6 && c <= 21 && r >= 10 && r <= 17)) {
          setTerrain(c, r, 'rock_ground');
        }
      }
    }
    // Flanking canyon spires
    for (const [cx, cy] of [[6, 13], [6, 14], [21, 13], [21, 14], [13, 13], [14, 14]]) {
      setTerrain(cx, cy, 'cliff');
    }
    scatterCluster(4, 19, 2, 'stone', 1);
    scatterCluster(23, 19, 2, 'stone', 2);
    scatterCluster(9, 16, 2, 'stone', 3);
    scatterCluster(18, 16, 2, 'stone', 4);
    scatterCluster(4, 8, 2, 'stone', 5);
    scatterCluster(23, 8, 2, 'stone', 6);
    // Scarce precious palm clusters
    setResource(9, 21, 'tree');
    setResource(10, 22, 'tree');
    setResource(19, 21, 'tree');
    setResource(18, 22, 'tree');
    setResource(8, 6, 'tree');
    setResource(19, 6, 'tree');
  } else {
    // Sunken Oasis — lush central emerald basin
    for (let r = 7; r <= 20; r++) {
      for (let c = 7; c <= 20; c++) {
        const d = Math.hypot(c - 13.5, r - 13.5);
        if (d < 2.2) setTerrain(c, r, 'water');
        else if (d < 6.4) setTerrain(c, r, 'oasis');
      }
    }
    scatterCluster(9, 14, 2, 'tree', 1);
    scatterCluster(18, 14, 2, 'tree', 2);
    scatterCluster(10, 19, 2, 'tree', 3);
    scatterCluster(17, 9, 2, 'tree', 4);
    scatterCluster(4, 21, 2, 'stone', 5);
    scatterCluster(23, 21, 2, 'stone', 6);
    scatterCluster(4, 7, 2, 'stone', 7);
    scatterCluster(23, 7, 2, 'stone', 8);
  }

  const reserveKeep = (cx: number, cy: number) => {
    for (let r = cy - 2; r <= cy + 2; r++) {
      for (let c = cx - 2; c <= cx + 2; c++) {
        if (inBounds(c, r)) {
          tiles[r][c].reserved = true;
          tiles[r][c].terrain = 'sand';
          tiles[r][c].resource = 'none';
        }
      }
    }
  };
  reserveKeep(playerKeep.col, playerKeep.row);
  reserveKeep(enemyKeep.col, enemyKeep.row);

  return {size, tiles, playerKeep, enemyKeep};
}
