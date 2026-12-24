export type MapId = 'dunes' | 'canyons' | 'badlands' | 'oasis';
export type FactionId = 'aurelian' | 'ironcrest' | 'verdant' | 'ashen';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type GraphicsQuality = 'low' | 'high';
export type BuildingType = 'woodcutter' | 'quarry' | 'farm' | 'wall' | 'tower' | 'barracks';
export type UnitType = 'swordsman' | 'archer';
export type CommandStance = 'defend' | 'charge';
export type GamePhase = 'loading' | 'ready' | 'playing' | 'victory' | 'defeat';

export type TileTerrain = 'sand' | 'oasis' | 'grass' | 'rock_ground' | 'cliff' | 'water';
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
  description: string;
  startingResources: Resources;
  accentHex: string;
  groundTint: string;
  skyTint: string;
  fogTint: string;
  terrainTraits: string[];
}

export interface FactionDefinition {
  id: FactionId;
  name: string;
  shortName: string;
  primaryHex: string;
  secondaryHex: string;
  bannerHex: string;
  bonusShort: string;
  bonusDetails: string;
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
  description: string;
  enemyKeepHp: number;
  waveIntervalSec: number;
  initialWaveDelaySec: number;
  waveBaseSize: number;
  enemyUnitStatMult: number;
  enemyArcherRatio: number;
}

export interface BuildingDefinition {
  id: BuildingType;
  name: string;
  shortName: string;
  cost: Partial<Resources>;
  maxHp: number;
  summary: string;
  bonusHint: string;
  income?: Partial<Resources>;
  unitCapBonus?: number;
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
  popCost: number;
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

export interface GameHudSnapshot {
  phase: GamePhase;
  resources: Resources;
  incomePerSec: Resources;
  populationUsed: number;
  populationCap: number;
  playerKeepHp: number;
  playerKeepMaxHp: number;
  enemyKeepHp: number;
  enemyKeepMaxHp: number;
  playerUnits: number;
  enemyUnits: number;
  barracksCount: number;
  trainingQueue: Array<{type: UnitType; progress: number}>;
  stance: CommandStance;
  selectedBuild: BuildingType | null;
  elapsedSeconds: number;
  waveNumber: number;
  nextWaveIn: number;
  muted: boolean;
  quality: GraphicsQuality;
  buildingsConstructed: number;
  unitsTrained: number;
  enemiesDefeated: number;
  placementNotice: string | null;
  matchSummary: MatchSummary | null;
}

export interface GridTileData {
  col: number;
  row: number;
  terrain: TileTerrain;
  elevation: number;
  resource: ResourceNodeType;
  reserved: boolean;
}

export interface MapLayout {
  size: number;
  tiles: GridTileData[][];
  playerKeep: {col: number; row: number};
  enemyKeep: {col: number; row: number};
}

export const GRID_SIZE = 16;
export const TILE_SIZE = 2.0;

export const STATS_STORAGE_KEY = 'sand_and_crown_stats_v1';
export const QUALITY_STORAGE_KEY = 'sand_and_crown_quality_v1';

export const MAPS: readonly MapDefinition[] = [
  {
    id: 'dunes',
    name: 'Dunes of Al-Qasr',
    tagline: 'Balanced desert with central oasis',
    description:
      'Sweeping golden dunes divided by a sunlit central oasis. Balanced timber groves and rocky ridges reward steady expansion.',
    startingResources: {wood: 180, stone: 130, food: 120, gold: 150},
    accentHex: '#F5A623',
    groundTint: '#DFC38E',
    skyTint: '#D8C7A4',
    fogTint: '#DFCFAF',
    terrainTraits: ['Balanced Wood & Stone', 'Central Oasis'],
  },
  {
    id: 'canyons',
    name: 'Twin Canyons',
    tagline: 'Cliff chokepoint & river crossing',
    description:
      'Steep sandstone mesas funnel enemy armies through a narrow river ford—ideal for layered stone walls and archer towers.',
    startingResources: {wood: 160, stone: 170, food: 120, gold: 150},
    accentHex: '#C97B4B',
    groundTint: '#D4A874',
    skyTint: '#D3BFA0',
    fogTint: '#DCC8AB',
    terrainTraits: ['Narrow Chokepoint', 'Strong Defense'],
  },
  {
    id: 'badlands',
    name: 'Crimson Badlands',
    tagline: 'Stone-rich rocky terrain, scarce wood',
    description:
      'Sun-baked red plateaus packed with dense granite outcrops and sparse desert palms. Fortify early and protect your lumber.',
    startingResources: {wood: 140, stone: 210, food: 110, gold: 170},
    accentHex: '#B84A39',
    groundTint: '#C99672',
    skyTint: '#CEB094',
    fogTint: '#D5B89E',
    terrainTraits: ['Rich Stone', 'Scarce Wood'],
  },
  {
    id: 'oasis',
    name: 'Sunken Oasis',
    tagline: 'Lush center with contested resources',
    description:
      'A fertile emerald basin ringed by warm sands. Abundant groves and stone invite fast clashes over the middle basin.',
    startingResources: {wood: 200, stone: 140, food: 150, gold: 150},
    accentHex: '#3B9A72',
    groundTint: '#D6BE88',
    skyTint: '#C9D3C2',
    fogTint: '#D1D6C0',
    terrainTraits: ['Lush Basin', 'Fast Economy'],
  },
] as const;

export const FACTIONS: readonly FactionDefinition[] = [
  {
    id: 'aurelian',
    name: 'Aurelian Sun',
    shortName: 'Aurelian',
    primaryHex: '#E5A124',
    secondaryHex: '#F7F1E1',
    bannerHex: '#F5A623',
    bonusShort: '+20% Gold · +15% Archer range',
    bonusDetails: 'Higher tax efficiency and long-range desert bowmen.',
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
    primaryHex: '#25426B',
    secondaryHex: '#CBD5E1',
    bannerHex: '#3B6CB7',
    bonusShort: '+30% Wall & Tower HP',
    bonusDetails: 'Master masons whose fortifications withstand prolonged sieges.',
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
    primaryHex: '#1F7A5A',
    secondaryHex: '#EFE2C6',
    bannerHex: '#2BA379',
    bonusShort: '+25% Wood & Food · +15% Speed',
    bonusDetails: 'Resourceful outriders with booming camps and swift columns.',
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
    bannerHex: '#D13B4E',
    bonusShort: '+20% Melee · Faster Barracks',
    bonusDetails: 'Hardened shock troops drilled rapidly inside citadel courtyards.',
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
    description: 'Relaxed waves for castle-building',
    enemyKeepHp: 560,
    waveIntervalSec: 36,
    initialWaveDelaySec: 32,
    waveBaseSize: 2,
    enemyUnitStatMult: 0.85,
    enemyArcherRatio: 0.25,
  },
  {
    id: 'normal',
    label: 'Normal',
    description: 'Balanced siege pressure',
    enemyKeepHp: 760,
    waveIntervalSec: 28,
    initialWaveDelaySec: 24,
    waveBaseSize: 3,
    enemyUnitStatMult: 1.0,
    enemyArcherRatio: 0.35,
  },
  {
    id: 'hard',
    label: 'Hard',
    description: 'Relentless desert raiders',
    enemyKeepHp: 980,
    waveIntervalSec: 22,
    initialWaveDelaySec: 18,
    waveBaseSize: 4,
    enemyUnitStatMult: 1.18,
    enemyArcherRatio: 0.42,
  },
] as const;

export const BUILDINGS: readonly BuildingDefinition[] = [
  {
    id: 'woodcutter',
    name: 'Woodcutter Hut',
    shortName: 'Lumber',
    cost: {wood: 30, gold: 10},
    maxHp: 130,
    summary: 'Generates Wood over time',
    bonusHint: '+50% adjacent to trees',
    income: {wood: 4.5},
  },
  {
    id: 'quarry',
    name: 'Stone Quarry',
    shortName: 'Quarry',
    cost: {wood: 45, gold: 20},
    maxHp: 170,
    summary: 'Generates Stone over time',
    bonusHint: '+50% adjacent to rocks',
    income: {stone: 3.6},
  },
  {
    id: 'farm',
    name: 'Desert Farm',
    shortName: 'Farm',
    cost: {wood: 35, gold: 15},
    maxHp: 120,
    summary: 'Generates Food, +6 Cap & Gold tax',
    bonusHint: '+50% on oasis grass',
    income: {food: 5.0, gold: 2.2},
    unitCapBonus: 6,
  },
  {
    id: 'wall',
    name: 'Stone Wall',
    shortName: 'Wall',
    cost: {stone: 18},
    maxHp: 300,
    summary: 'Blocks & channels enemy waves',
    bonusHint: 'Cheap chokepoint barrier',
  },
  {
    id: 'tower',
    name: 'Archer Tower',
    shortName: 'Tower',
    cost: {wood: 30, stone: 45, gold: 25},
    maxHp: 260,
    summary: 'Fires arrows at enemies in range',
    bonusHint: 'Long-range garrison defense',
  },
  {
    id: 'barracks',
    name: 'Barracks',
    shortName: 'Barracks',
    cost: {wood: 70, stone: 35, gold: 35},
    maxHp: 250,
    summary: 'Recruits Swordsmen & Archers',
    bonusHint: 'Extra barracks speed training',
    unitCapBonus: 4,
  },
] as const;

export const UNITS: readonly UnitDefinition[] = [
  {
    id: 'swordsman',
    name: 'Swordsman',
    shortName: 'Sword',
    cost: {food: 16, gold: 22},
    maxHp: 105,
    damage: 16,
    range: 1.55,
    speed: 2.45,
    attackCooldown: 0.95,
    trainTime: 3.4,
    popCost: 1,
  },
  {
    id: 'archer',
    name: 'Archer',
    shortName: 'Archer',
    cost: {wood: 12, food: 12, gold: 28},
    maxHp: 68,
    damage: 13,
    range: 7.4,
    speed: 2.35,
    attackCooldown: 1.15,
    trainTime: 3.8,
    popCost: 1,
  },
] as const;

export const LOADING_TIPS: readonly string[] = [
  'Place Woodcutter Huts next to palm groves for a +50% lumber bonus.',
  'Stone Quarries adjacent to granite outcrops extract stone 50% faster.',
  'Desert Farms raise your unit cap and generate passive Gold tax.',
  'Channel enemy waves through Stone Walls directly beneath your Archer Towers.',
  'Use Defend Castle to rally forces before toggling Charge Keep! for the push.',
  'Drag with one finger to pan, pinch to zoom, or tap Rotate 90° anytime.',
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

export function canAfford(resources: Resources, cost: Partial<Resources>): boolean {
  return (
    resources.wood >= (cost.wood ?? 0) &&
    resources.stone >= (cost.stone ?? 0) &&
    resources.food >= (cost.food ?? 0) &&
    resources.gold >= (cost.gold ?? 0)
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
        typeof parsed.fastestVictorySeconds === 'number'
          ? parsed.fastestVictorySeconds
          : null,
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
      // ignore storage quota errors
    }
  }
  return {stats: next, isNewRecord};
}

export function getFavoriteFaction(stats: LocalGameStats): FactionDefinition | null {
  let bestId: FactionId | null = null;
  let bestWins = 0;
  for (const faction of FACTIONS) {
    const wins = stats.winsByFaction[faction.id] ?? 0;
    if (wins > bestWins) {
      bestWins = wins;
      bestId = faction.id;
    }
  }
  return bestId ? getFactionById(bestId) : null;
}

export function loadGraphicsQuality(): GraphicsQuality {
  if (typeof window === 'undefined') return 'high';
  try {
    const val = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    if (val === 'low' || val === 'high') return val;
    const isNarrowMobile = window.matchMedia('(max-width: 767px)').matches;
    return isNarrowMobile ? 'low' : 'high';
  } catch {
    return 'high';
  }
}

export function saveGraphicsQuality(quality: GraphicsQuality): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUALITY_STORAGE_KEY, quality);
  } catch {
    // ignore storage quota errors
  }
}

export function generateMapLayout(mapId: MapId): MapLayout {
  const size = GRID_SIZE;
  const playerKeep = {col: 8, row: 13};
  const enemyKeep = {col: 7, row: 2};

  const tiles: GridTileData[][] = [];
  for (let row = 0; row < size; row++) {
    const rowArr: GridTileData[] = [];
    for (let col = 0; col < size; col++) {
      rowArr.push({
        col,
        row,
        terrain: 'sand',
        elevation: 0,
        resource: 'none',
        reserved: false,
      });
    }
    tiles.push(rowArr);
  }

  const inBounds = (c: number, r: number) => c >= 0 && r >= 0 && c < size && r < size;
  const setTile = (
    c: number,
    r: number,
    patch: Partial<Pick<GridTileData, 'terrain' | 'elevation' | 'resource'>>,
  ) => {
    if (!inBounds(c, r)) return;
    Object.assign(tiles[r][c], patch);
  };

  // Reserve Keep footprints (2x2 centered around Keep anchors) and immediate courtyard
  const reserveKeepArea = (cx: number, cz: number) => {
    for (let r = cz - 1; r <= cz + 1; r++) {
      for (let c = cx - 1; c <= cx + 1; c++) {
        if (inBounds(c, r)) {
          tiles[r][c].reserved = true;
          tiles[r][c].terrain = 'sand';
          tiles[r][c].elevation = 0;
          tiles[r][c].resource = 'none';
        }
      }
    }
  };

  const placeTrees = (coords: Array<[number, number]>) => {
    for (const [c, r] of coords) {
      if (inBounds(c, r) && !tiles[r][c].reserved && tiles[r][c].terrain !== 'water' && tiles[r][c].terrain !== 'cliff') {
        tiles[r][c].resource = 'tree';
      }
    }
  };

  const placeRocks = (coords: Array<[number, number]>) => {
    for (const [c, r] of coords) {
      if (inBounds(c, r) && !tiles[r][c].reserved && tiles[r][c].terrain !== 'water' && tiles[r][c].terrain !== 'cliff') {
        tiles[r][c].resource = 'stone';
      }
    }
  };

  if (mapId === 'dunes') {
    // Central oasis pond surrounded by fertile grass ring
    for (let r = 6; r <= 9; r++) {
      for (let c = 6; c <= 9; c++) {
        const dist = Math.hypot(c - 7.5, r - 7.5);
        if (dist < 1.25) {
          setTile(c, r, {terrain: 'water', elevation: -0.18});
        } else if (dist < 2.35) {
          setTile(c, r, {terrain: 'oasis', elevation: 0});
        }
      }
    }
    // Gentle dune corners
    for (const [c, r] of [
      [0, 6], [0, 7], [1, 7], [15, 7], [15, 8], [14, 8],
    ]) {
      setTile(c, r, {terrain: 'rock_ground', elevation: 0.14});
    }
    placeTrees([
      [5, 8], [5, 7], [10, 7], [10, 8], [6, 10], [9, 5],
      [2, 12], [3, 12], [2, 13], [12, 11], [13, 11],
      [3, 3], [4, 3], [12, 3], [13, 4],
    ]);
    placeRocks([
      [1, 9], [1, 10], [2, 10], [13, 12], [14, 12], [14, 13],
      [1, 4], [2, 4], [14, 5], [14, 6], [13, 5],
    ]);
  } else if (mapId === 'canyons') {
    // River crossing horizontally across rows 7-8 with a wide central ford (cols 6..9)
    for (let c = 0; c < size; c++) {
      if (c <= 4 || c >= 11) {
        setTile(c, 7, {terrain: 'water', elevation: -0.2});
        setTile(c, 8, {terrain: 'water', elevation: -0.2});
      }
    }
    // Twin canyon cliffs framing the central crossing
    for (let c = 0; c <= 4; c++) {
      setTile(c, 6, {terrain: 'cliff', elevation: 0.95});
      setTile(c, 9, {terrain: 'cliff', elevation: 0.95});
    }
    for (let c = 11; c < size; c++) {
      setTile(c, 6, {terrain: 'cliff', elevation: 0.95});
      setTile(c, 9, {terrain: 'cliff', elevation: 0.95});
    }
    // Oasis grass along the ford banks
    for (const c of [5, 6, 9, 10]) {
      setTile(c, 7, {terrain: 'oasis'});
      setTile(c, 8, {terrain: 'oasis'});
    }
    placeTrees([
      [5, 10], [5, 11], [10, 10], [10, 11], [3, 13], [4, 13],
      [4, 4], [5, 4], [10, 4], [11, 4],
    ]);
    placeRocks([
      [1, 12], [2, 12], [1, 11], [13, 11], [14, 11], [14, 12],
      [1, 3], [2, 3], [13, 3], [14, 3],
    ]);
  } else if (mapId === 'badlands') {
    // Rocky crimson plateaus
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if ((c + r) % 3 === 0 || (c >= 4 && c <= 11 && r >= 6 && r <= 9)) {
          setTile(c, r, {terrain: 'rock_ground', elevation: 0.04});
        }
      }
    }
    // Dramatic flanking rock pillars
    for (const [c, r] of [
      [3, 7], [3, 8], [12, 7], [12, 8], [7, 7], [8, 8],
    ]) {
      setTile(c, r, {terrain: 'cliff', elevation: 1.05});
    }
    placeRocks([
      [2, 11], [3, 11], [1, 12], [12, 11], [13, 11], [14, 12],
      [5, 9], [10, 9], [6, 6], [9, 6], [1, 4], [2, 5], [13, 4], [14, 5],
      [5, 13], [11, 13], [4, 2], [11, 2],
    ]);
    // Scarce wood — only a few precious clusters
    placeTrees([
      [4, 11], [11, 12], [14, 9], [1, 7], [5, 3], [11, 4],
    ]);
  } else {
    // Sunken Oasis — lush center basin
    for (let r = 4; r <= 11; r++) {
      for (let c = 3; c <= 12; c++) {
        const dist = Math.hypot(c - 7.5, r - 7.5);
        if (dist < 1.55) {
          setTile(c, r, {terrain: 'water', elevation: -0.22});
        } else if (dist < 4.6) {
          setTile(c, r, {terrain: 'oasis', elevation: 0});
        }
      }
    }
    placeTrees([
      [4, 7], [4, 8], [5, 6], [5, 9], [10, 6], [10, 9], [11, 7], [11, 8],
      [3, 11], [4, 11], [11, 11], [12, 11], [3, 4], [12, 4],
      [6, 10], [9, 5], [2, 13], [13, 13],
    ]);
    placeRocks([
      [1, 10], [1, 11], [14, 10], [14, 11],
      [1, 5], [2, 5], [13, 5], [14, 5],
      [6, 11], [9, 4],
    ]);
  }

  reserveKeepArea(playerKeep.col, playerKeep.row);
  reserveKeepArea(enemyKeep.col, enemyKeep.row);

  return {size, tiles, playerKeep, enemyKeep};
}

export function gridToWorld(col: number, row: number): {x: number; z: number} {
  const half = (GRID_SIZE - 1) / 2;
  return {
    x: (col - half) * TILE_SIZE,
    z: (half - row) * TILE_SIZE,
  };
}

export function worldToGrid(x: number, z: number): {col: number; row: number} {
  const half = (GRID_SIZE - 1) / 2;
  const col = Math.round(x / TILE_SIZE + half);
  const row = Math.round(half - z / TILE_SIZE);
  return {col, row};
}
