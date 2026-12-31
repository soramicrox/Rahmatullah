import type {SolidCollider} from './collision';
import type {
  ActiveLandmark,
  EnemyArchetypeId,
  InteriorId,
  RivalKingdomId,
  RivalKingdomState,
  Season,
  ThreatPhase,
  TimePeriod,
  WaveMutatorId,
  WeaponId,
  WeatherState,
} from './types';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortLabel: string;
  damage: number;
  cooldownSec: number;
  projectileSpeed: number;
  gravityScale: number;
  unlockCost: number;
  upgradeBaseCost: number;
  maxLevel: number;
  boltColor: [number, number, number];
  hotkey: string;
}

export const WEAPON_ORDER: readonly WeaponId[] = [
  'longbow',
  'crossbow',
  'arbalest',
  'ballista',
] as const;

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  longbow: {
    id: 'longbow',
    name: 'Longbow',
    shortLabel: 'Balanced',
    damage: 28,
    cooldownSec: 0.44,
    projectileSpeed: 56,
    gravityScale: 0.34,
    unlockCost: 0,
    upgradeBaseCost: 70,
    maxLevel: 5,
    boltColor: [0.96, 0.82, 0.46],
    hotkey: '1',
  },
  crossbow: {
    id: 'crossbow',
    name: 'Crossbow',
    shortLabel: 'Heavy bolt',
    damage: 58,
    cooldownSec: 0.8,
    projectileSpeed: 70,
    gravityScale: 0.14,
    unlockCost: 0,
    upgradeBaseCost: 90,
    maxLevel: 5,
    boltColor: [0.98, 0.62, 0.24],
    hotkey: '2',
  },
  arbalest: {
    id: 'arbalest',
    name: 'Arbalest',
    shortLabel: 'Rapid volley',
    damage: 36,
    cooldownSec: 0.26,
    projectileSpeed: 76,
    gravityScale: 0.08,
    unlockCost: 160,
    upgradeBaseCost: 115,
    maxLevel: 5,
    boltColor: [0.68, 0.9, 1.0],
    hotkey: '3',
  },
  ballista: {
    id: 'ballista',
    name: 'Flame Ballista',
    shortLabel: 'Siege bolt',
    damage: 115,
    cooldownSec: 1.05,
    projectileSpeed: 84,
    gravityScale: 0.06,
    unlockCost: 280,
    upgradeBaseCost: 150,
    maxLevel: 5,
    boltColor: [1.0, 0.42, 0.22],
    hotkey: '4',
  },
};

export interface CastleTierSpec {
  tier: number;
  name: string;
  treasuryCost: number | null;
  foodReq: number;
  garrisonGuards: number;
  maxGateHp: number;
  boundsHalfW: number;
  boundsMinZ: number;
  /** Number of 3D citizens rendered on desktop (scaled slightly on touch devices) */
  citizenCapDesktop: number;
  citizenCapTouch: number;
}

export const CASTLE_TIERS: readonly CastleTierSpec[] = [
  {tier: 1, name: 'Timber Outpost', treasuryCost: null, foodReq: 0, garrisonGuards: 6, maxGateHp: 220, boundsHalfW: 39.5, boundsMinZ: -39.5, citizenCapDesktop: 16, citizenCapTouch: 12},
  {tier: 2, name: 'Stone Watch', treasuryCost: 180, foodReq: 110, garrisonGuards: 7, maxGateHp: 310, boundsHalfW: 39.5, boundsMinZ: -39.5, citizenCapDesktop: 20, citizenCapTouch: 15},
  {tier: 3, name: 'Fortified Keep', treasuryCost: 360, foodReq: 160, garrisonGuards: 9, maxGateHp: 430, boundsHalfW: 51.5, boundsMinZ: -49.5, citizenCapDesktop: 25, citizenCapTouch: 18},
  {tier: 4, name: 'Twin Bastion', treasuryCost: 620, foodReq: 220, garrisonGuards: 11, maxGateHp: 580, boundsHalfW: 51.5, boundsMinZ: -49.5, citizenCapDesktop: 30, citizenCapTouch: 21},
  {tier: 5, name: 'Grand Citadel', treasuryCost: 960, foodReq: 300, garrisonGuards: 13, maxGateHp: 760, boundsHalfW: 63.5, boundsMinZ: -60.5, citizenCapDesktop: 35, citizenCapTouch: 24},
  {tier: 6, name: 'Royal Metropolis', treasuryCost: 1420, foodReq: 400, garrisonGuards: 16, maxGateHp: 980, boundsHalfW: 63.5, boundsMinZ: -60.5, citizenCapDesktop: 40, citizenCapTouch: 27},
  {tier: 7, name: 'Imperial Capital', treasuryCost: 2050, foodReq: 520, garrisonGuards: 20, maxGateHp: 1280, boundsHalfW: 74.5, boundsMinZ: -70.5, citizenCapDesktop: 46, citizenCapTouch: 30},
] as const;

export const GATE_REPAIR_COST = 45;
export const GATE_REPAIR_AMOUNT = 65;
export const TAVERN_DRINK_COST = 10;
export const INN_STAY_COST = 15;
export const HOSPITAL_MEDICINE_COST = 20;
export const MARKET_TONIC_COST = 12;
export const MARKET_TIMBER_COST = 35;
export const MARKET_STONE_COST = 60;
export const MARKET_ELIXIR_COST = 35;
export const DIPLOMACY_GIFT_COST = 45;
export const PLAYER_MAX_HP = 100;
export const ARMOR_MAX_LEVEL = 5;

export function getPlayerMaxHp(armorLevel: number): number {
  const clamped = Math.max(1, Math.min(ARMOR_MAX_LEVEL, Math.floor(armorLevel)));
  const table = [100, 125, 150, 180, 220];
  return table[clamped - 1] ?? 100;
}

export function getArmorUpgradeCost(currentLevel: number): number {
  return Math.round(95 * Math.pow(1.6, Math.max(0, currentLevel - 1)));
}

export interface RivalKingdomSpec {
  id: RivalKingdomId;
  name: string;
  short: string;
  specialty: string;
  bannerColor: [number, number, number];
  bodyColor: [number, number, number];
  hex: string;
  baseRelation: number;
  baseStrength: number;
}

export const RIVAL_ORDER: readonly RivalKingdomId[] = [
  'ironvale',
  'frostpeak',
  'sunspire',
  'blackthorn',
] as const;

export const RIVAL_KINGDOMS: Record<RivalKingdomId, RivalKingdomSpec> = {
  ironvale: {
    id: 'ironvale',
    name: 'Ironvale Dominion',
    short: 'Ironvale',
    specialty: 'Heavy Knights',
    bannerColor: [0.84, 0.2, 0.2],
    bodyColor: [0.36, 0.14, 0.14],
    hex: '#D64545',
    baseRelation: -10,
    baseStrength: 62,
  },
  frostpeak: {
    id: 'frostpeak',
    name: 'Frostpeak Clans',
    short: 'Frostpeak',
    specialty: 'Swift Raiders',
    bannerColor: [0.28, 0.68, 0.92],
    bodyColor: [0.16, 0.28, 0.38],
    hex: '#4AA8E8',
    baseRelation: 5,
    baseStrength: 54,
  },
  sunspire: {
    id: 'sunspire',
    name: 'Sunspire Sultanate',
    short: 'Sunspire',
    specialty: 'Siege Hulkers',
    bannerColor: [0.92, 0.68, 0.22],
    bodyColor: [0.38, 0.28, 0.12],
    hex: '#E5A93B',
    baseRelation: 15,
    baseStrength: 70,
  },
  blackthorn: {
    id: 'blackthorn',
    name: 'Blackthorn Order',
    short: 'Blackthorn',
    specialty: 'Dark Vanguard',
    bannerColor: [0.58, 0.36, 0.84],
    bodyColor: [0.18, 0.12, 0.24],
    hex: '#8D5FD3',
    baseRelation: -20,
    baseStrength: 76,
  },
};

export function createInitialRivalStates(): Record<RivalKingdomId, RivalKingdomState> {
  return {
    ironvale: {id: 'ironvale', relation: RIVAL_KINGDOMS.ironvale.baseRelation, status: 'tense', strength: RIVAL_KINGDOMS.ironvale.baseStrength, warsFought: 0, winsAgainst: 0},
    frostpeak: {id: 'frostpeak', relation: RIVAL_KINGDOMS.frostpeak.baseRelation, status: 'truce', strength: RIVAL_KINGDOMS.frostpeak.baseStrength, warsFought: 0, winsAgainst: 0},
    sunspire: {id: 'sunspire', relation: RIVAL_KINGDOMS.sunspire.baseRelation, status: 'truce', strength: RIVAL_KINGDOMS.sunspire.baseStrength, warsFought: 0, winsAgainst: 0},
    blackthorn: {id: 'blackthorn', relation: RIVAL_KINGDOMS.blackthorn.baseRelation, status: 'hostile', strength: RIVAL_KINGDOMS.blackthorn.baseStrength, warsFought: 0, winsAgainst: 0},
  };
}

/** 1 in-game day (24 hours) = 10 real-world minutes (600 seconds). */
export const REAL_SECONDS_PER_GAME_DAY = 10 * 60;
export const GAME_HOURS_PER_REAL_SECOND = 24 / REAL_SECONDS_PER_GAME_DAY;

export interface InventoryGateContext {
  threatPhase: ThreatPhase;
  openLandmark: ActiveLandmark;
  activeInterior: InteriorId | null;
  paused: boolean;
  gameOver: boolean;
  sleeping: boolean;
  respawning: boolean;
  introPhase: 'intro' | 'transition' | 'gameplay';
}

export interface InventoryAccessResult {
  allowed: boolean;
  reason: string;
}

/** Single source of truth gating Inventory UI access by gameplay context. */
export function getInventoryAccess(ctx: InventoryGateContext): InventoryAccessResult {
  if (
    ctx.introPhase !== 'gameplay' ||
    ctx.paused ||
    ctx.gameOver ||
    ctx.sleeping ||
    ctx.respawning
  ) {
    return {allowed: false, reason: 'Inventory unavailable right now.'};
  }
  if (ctx.threatPhase === 'combat') {
    return {allowed: true, reason: 'Active wave combat'};
  }
  if (ctx.openLandmark === 'blacksmith') {
    return {allowed: true, reason: 'Blacksmith / Weapon Shop'};
  }
  if (ctx.openLandmark === 'market') {
    return {allowed: true, reason: 'Market Stall'};
  }
  if (ctx.activeInterior === 'blacksmith') {
    return {allowed: true, reason: 'Inside Blacksmith'};
  }
  if (ctx.activeInterior === 'market') {
    return {allowed: true, reason: 'Market Stall'};
  }
  return {
    allowed: false,
    reason: 'Inventory locked during free roam — open in combat, Blacksmith, or Market.',
  };
}

/** Scheduled town festivals — strictly specific calendar dates, NOT daily! */
export const FESTIVAL_SCHEDULE: ReadonlyArray<{season: Season; dayOfMonth: number; name: string}> = [
  {season: 'Spring', dayOfMonth: 7, name: 'Blossom Market Fair'},
  {season: 'Spring', dayOfMonth: 21, name: 'Founders Lantern Night'},
  {season: 'Summer', dayOfMonth: 14, name: 'Midsummer Harvest Feast'},
  {season: 'Autumn', dayOfMonth: 12, name: 'Autumn Wine & Song Festival'},
  {season: 'Autumn', dayOfMonth: 26, name: 'Hearthfire Remembrance'},
  {season: 'Winter', dayOfMonth: 18, name: 'Midwinter Starlight Eve'},
] as const;

export function getWeaponDamage(id: WeaponId, level: number): number {
  const spec = WEAPONS[id];
  return Math.round(spec.damage * (1 + (level - 1) * 0.34));
}

export function getWeaponCooldown(id: WeaponId, level: number): number {
  const spec = WEAPONS[id];
  return Math.max(0.16, spec.cooldownSec * (1 - (level - 1) * 0.08));
}

export function getUpgradeCost(id: WeaponId, currentLevel: number): number {
  const spec = WEAPONS[id];
  return Math.round(spec.upgradeBaseCost * Math.pow(1.48, currentLevel - 1));
}

export function getCastleTierSpec(tier: number): CastleTierSpec {
  const clamped = Math.max(1, Math.min(CASTLE_TIERS.length, Math.floor(tier)));
  return CASTLE_TIERS[clamped - 1];
}

export function getTimePeriod(hour: number): TimePeriod {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 8) return 'Dawn';
  if (h >= 8 && h < 12) return 'Morning';
  if (h >= 12 && h < 17) return 'Afternoon';
  if (h >= 17 && h < 20) return 'Dusk';
  return 'Night';
}

export function formatClock(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export interface SeasonVisuals {
  skyColor: [number, number, number];
  fogColor: [number, number, number];
  sunColor: [number, number, number];
  groundTint: [number, number, number];
  fogDensity: number;
  sunIntensity: number;
}

export const SEASON_VISUALS: Record<Season, SeasonVisuals> = {
  Spring: {
    skyColor: [0.3, 0.44, 0.6],
    fogColor: [0.46, 0.54, 0.6],
    sunColor: [1.0, 0.92, 0.76],
    groundTint: [0.32, 0.42, 0.27],
    fogDensity: 0.0017,
    sunIntensity: 1.4,
  },
  Summer: {
    skyColor: [0.34, 0.5, 0.68],
    fogColor: [0.54, 0.58, 0.54],
    sunColor: [1.0, 0.9, 0.66],
    groundTint: [0.36, 0.44, 0.24],
    fogDensity: 0.0013,
    sunIntensity: 1.56,
  },
  Autumn: {
    skyColor: [0.38, 0.34, 0.42],
    fogColor: [0.54, 0.44, 0.36],
    sunColor: [0.98, 0.76, 0.48],
    groundTint: [0.42, 0.33, 0.21],
    fogDensity: 0.0021,
    sunIntensity: 1.32,
  },
  Winter: {
    skyColor: [0.24, 0.31, 0.42],
    fogColor: [0.56, 0.62, 0.7],
    sunColor: [0.85, 0.91, 1.0],
    groundTint: [0.68, 0.72, 0.76],
    fogDensity: 0.0026,
    sunIntensity: 1.15,
  },
};

export interface RectObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export const KINGDOM_LAYOUT = {
  wallY: 4.0,
  innerHalfW: 39.5,
  innerMinZ: -39.5,
  innerMaxZ: 33.4,
  wallWalkMinZ: 30.6,
  wallWalkMaxZ: 33.4,
  wallWalkMinX: -37.2,
  wallWalkMaxX: 37.2,
  gateZ: 35.8,
  eastRamp: {minX: 25.0, maxX: 29.2, startZ: 21.0, endZ: 30.3},
  westRamp: {minX: -29.2, maxX: -25.0, startZ: 21.0, endZ: 30.3},
  // Interactive town building doors & landmarks
  homeDoor: {x: -18.8, z: 7.0}, // Guard House / Checkpoint Home (Sleep & Save!)
  forgeSpot: {x: 18.8, z: 7.5}, // Blacksmith Weapon Shop
  tavernDoor: {x: 13.8, z: 16.0}, // Tavern & Ale Bar
  innDoor: {x: -13.5, z: 16.2}, // Traveler's Inn
  hospitalDoor: {x: 18.0, z: -11.2}, // Infirmary / Hospital (Full Heal Medicine!)
  marketDoor: {x: -10.5, z: 1.4}, // Outdoor Market Stall & Supplies (direct Shop, no interior)
  noticeboardSpot: {x: -6.5, z: 10.5}, // Town Festival Calendar Board
  squareCenter: {x: 0, z: 4.0},
  keepEntry: {x: 0, z: -22.8},
} as const;

export const TOWN_OBSTACLES: readonly RectObstacle[] = [
  {minX: -3.2, maxX: 3.2, minZ: 0.8, maxZ: 7.2, label: 'fountain'},
  {minX: -11.5, maxX: 11.5, minZ: -36.5, maxZ: -24.5, label: 'keep'},
  {minX: -31.5, maxX: -19.5, minZ: 1.5, maxZ: 12.5, label: 'home'},
  {minX: 19.5, maxX: 29.5, minZ: 3.0, maxZ: 12.0, label: 'forge'},
  {minX: -34.0, maxX: -23.5, minZ: -16.5, maxZ: -8.0, label: 'cottage'},
  {minX: -33.5, maxX: -23.5, minZ: -28.0, maxZ: -20.0, label: 'cottage'},
  {minX: 22.0, maxX: 33.0, minZ: -15.5, maxZ: -6.5, label: 'cottage'},
  {minX: 22.5, maxX: 33.0, minZ: -27.5, maxZ: -19.0, label: 'granary'},
  {minX: -17.5, maxX: -9.5, minZ: 17.0, maxZ: 24.5, label: 'inn'},
  {minX: 9.5, maxX: 18.0, minZ: 17.0, maxZ: 25.0, label: 'tavern'},
  {minX: 14.5, maxX: 21.5, minZ: -20.5, maxZ: -12.0, label: 'chapel'},
  {minX: -12.5, maxX: -8.5, minZ: -2.5, maxZ: 0.5, label: 'stall'},
  {minX: 8.5, maxX: 12.5, minZ: -2.5, maxZ: 0.5, label: 'stall'},
] as const;

export interface GrowthBuildingSpec {
  id: string;
  minTier: number;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  kind: 'cottage' | 'guild' | 'stall' | 'windmill' | 'obelisk';
  chimney?: boolean;
  label: string;
}

/** Single source of truth for Tier 2–7 town expansion buildings, collisions, and Town Map! */
export const GROWTH_BUILDINGS: readonly GrowthBuildingSpec[] = [
  // Tier 2 — denser inner village + bustling market stalls
  {id: 't2-cot-w', minTier: 2, x: -31.0, z: 21.0, w: 8.4, d: 6.8, h: 3.5, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't2-cot-e', minTier: 2, x: 31.0, z: 20.5, w: 8.4, d: 6.8, h: 3.5, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't2-stall-w', minTier: 2, x: -10.5, z: -7.5, w: 3.8, d: 2.2, h: 2.6, kind: 'stall', label: 'stall'},
  {id: 't2-stall-e', minTier: 2, x: 10.5, z: -7.5, w: 3.8, d: 2.2, h: 2.6, kind: 'stall', label: 'stall'},

  // Tier 3 — FIRST WALL EXPANSION (+12m W/E, +10m N): new residential wards!
  {id: 't3-w1', minTier: 3, x: -45.5, z: 4.5, w: 7.8, d: 9.2, h: 3.9, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't3-w2', minTier: 3, x: -45.5, z: -14.0, w: 7.8, d: 8.6, h: 3.7, kind: 'cottage', label: 'cottage'},
  {id: 't3-e1', minTier: 3, x: 45.5, z: 4.5, w: 7.8, d: 9.2, h: 3.9, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't3-e2', minTier: 3, x: 45.5, z: -14.0, w: 7.8, d: 8.6, h: 3.7, kind: 'cottage', label: 'cottage'},
  {id: 't3-n1', minTier: 3, x: -18.5, z: -43.5, w: 9.6, d: 7.2, h: 3.8, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't3-n2', minTier: 3, x: 18.5, z: -43.5, w: 9.6, d: 7.2, h: 3.8, kind: 'cottage', label: 'cottage'},

  // Tier 4 — Guild halls & expanded market plaza
  {id: 't4-guild-w', minTier: 4, x: -45.5, z: 20.5, w: 8.6, d: 8.2, h: 5.0, kind: 'guild', chimney: true, label: 'guild'},
  {id: 't4-guild-e', minTier: 4, x: 45.5, z: 20.5, w: 8.6, d: 8.2, h: 5.0, kind: 'guild', chimney: true, label: 'guild'},
  {id: 't4-stall-w', minTier: 4, x: -10.5, z: -13.5, w: 3.8, d: 2.2, h: 2.6, kind: 'stall', label: 'stall'},
  {id: 't4-stall-e', minTier: 4, x: 10.5, z: -13.5, w: 3.8, d: 2.2, h: 2.6, kind: 'stall', label: 'stall'},
  {id: 't4-n-guild', minTier: 4, x: 0, z: -44.2, w: 8.4, d: 6.4, h: 4.8, kind: 'guild', label: 'guild'},

  // Tier 5 — SECOND WALL EXPANSION (+24m W/E, +21m N): farms, windmills & outer villas!
  {id: 't5-w-villa', minTier: 5, x: -57.5, z: -2.0, w: 8.8, d: 9.6, h: 4.5, kind: 'guild', chimney: true, label: 'guild'},
  {id: 't5-e-villa', minTier: 5, x: 57.5, z: -2.0, w: 8.8, d: 9.6, h: 4.5, kind: 'guild', chimney: true, label: 'guild'},
  {id: 't5-mill-w', minTier: 5, x: -57.0, z: -26.0, w: 6.2, d: 6.2, h: 8.2, kind: 'windmill', label: 'windmill'},
  {id: 't5-mill-e', minTier: 5, x: 57.0, z: -26.0, w: 6.2, d: 6.2, h: 8.2, kind: 'windmill', label: 'windmill'},
  {id: 't5-cot-nw', minTier: 5, x: -34.0, z: -53.5, w: 9.4, d: 7.4, h: 3.8, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't5-cot-ne', minTier: 5, x: 34.0, z: -53.5, w: 9.4, d: 7.4, h: 3.8, kind: 'cottage', chimney: true, label: 'cottage'},

  // Tier 6 — Royal Metropolis bazaar & villas
  {id: 't6-obelisk', minTier: 6, x: 0, z: -53.8, w: 4.0, d: 4.0, h: 11.2, kind: 'obelisk', label: 'obelisk'},
  {id: 't6-w-cot', minTier: 6, x: -57.5, z: 18.0, w: 8.4, d: 8.4, h: 4.2, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't6-e-cot', minTier: 6, x: 57.5, z: 18.0, w: 8.4, d: 8.4, h: 4.2, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't6-stall-1', minTier: 6, x: -16.5, z: -13.5, w: 3.8, d: 2.2, h: 2.6, kind: 'stall', label: 'stall'},
  {id: 't6-stall-2', minTier: 6, x: 16.5, z: -13.5, w: 3.8, d: 2.2, h: 2.6, kind: 'stall', label: 'stall'},

  // Tier 7 — THIRD WALL EXPANSION (+35m W/E, +31m N): Imperial Capital outer wards!
  {id: 't7-w1', minTier: 7, x: -68.5, z: 12.0, w: 8.6, d: 9.6, h: 5.2, kind: 'guild', chimney: true, label: 'guild'},
  {id: 't7-w2', minTier: 7, x: -68.5, z: -12.0, w: 8.6, d: 9.6, h: 4.8, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't7-e1', minTier: 7, x: 68.5, z: 12.0, w: 8.6, d: 9.6, h: 5.2, kind: 'guild', chimney: true, label: 'guild'},
  {id: 't7-e2', minTier: 7, x: 68.5, z: -12.0, w: 8.6, d: 9.6, h: 4.8, kind: 'cottage', chimney: true, label: 'cottage'},
  {id: 't7-n1', minTier: 7, x: -20.5, z: -64.0, w: 10.2, d: 7.8, h: 5.2, kind: 'guild', chimney: true, label: 'guild'},
  {id: 't7-n2', minTier: 7, x: 20.5, z: -64.0, w: 10.2, d: 7.8, h: 5.2, kind: 'guild', chimney: true, label: 'guild'},
  {id: 't7-mill-n', minTier: 7, x: -46.0, z: -64.0, w: 6.4, d: 6.4, h: 8.6, kind: 'windmill', label: 'windmill'},
  {id: 't7-mill-ne', minTier: 7, x: 46.0, z: -64.0, w: 6.4, d: 6.4, h: 8.6, kind: 'windmill', label: 'windmill'},
] as const;

export interface MapLocationSpec {
  id:
    | 'home'
    | 'blacksmith'
    | 'market'
    | 'tavern'
    | 'inn'
    | 'hospital'
    | 'noticeboard'
    | 'keep'
    | 'fountain'
    | 'gate';
  name: string;
  short: string;
  x: number;
  z: number;
  color: string;
  desc: string;
}

export const MAP_LOCATIONS: readonly MapLocationSpec[] = [
  {id: 'home', name: 'Guard House', short: 'Home', x: KINGDOM_LAYOUT.homeDoor.x, z: KINGDOM_LAYOUT.homeDoor.z, color: '#6DD39C', desc: 'Bed, sleep & save'},
  {id: 'blacksmith', name: 'Blacksmith', short: 'Forge', x: KINGDOM_LAYOUT.forgeSpot.x, z: KINGDOM_LAYOUT.forgeSpot.z, color: '#F08E57', desc: 'Weapons & repairs'},
  {id: 'hospital', name: 'Hospital', short: 'Hospital', x: KINGDOM_LAYOUT.hospitalDoor.x, z: KINGDOM_LAYOUT.hospitalDoor.z, color: '#58D68D', desc: 'Medicine & full heal'},
  {id: 'market', name: 'Market Stall', short: 'Market', x: KINGDOM_LAYOUT.marketDoor.x, z: KINGDOM_LAYOUT.marketDoor.z, color: '#E9C362', desc: 'Tonics & supplies'},
  {id: 'tavern', name: 'Tavern & Bar', short: 'Tavern', x: KINGDOM_LAYOUT.tavernDoor.x, z: KINGDOM_LAYOUT.tavernDoor.z, color: '#E5B05C', desc: 'Ale & supper'},
  {id: 'inn', name: "Traveler's Inn", short: 'Inn', x: KINGDOM_LAYOUT.innDoor.x, z: KINGDOM_LAYOUT.innDoor.z, color: '#A594F5', desc: 'Rest until dawn'},
  {id: 'noticeboard', name: 'Festival Board', short: 'Fest', x: KINGDOM_LAYOUT.noticeboardSpot.x, z: KINGDOM_LAYOUT.noticeboardSpot.z, color: '#F4D57A', desc: 'Event dates'},
  {id: 'keep', name: "Lord's Keep", short: 'Keep', x: KINGDOM_LAYOUT.keepEntry.x, z: KINGDOM_LAYOUT.keepEntry.z, color: '#CBD5E1', desc: 'Great hall'},
  {id: 'gate', name: 'South Gate', short: 'Gate', x: 0, z: 31.5, color: '#E57468', desc: 'Defense wall'},
] as const;

export const QUIVER_MAX_LEVEL = 5;
export const RELOAD_DURATION_SEC = 1.05;

export function getMaxAmmo(quiverLevel: number): number {
  return 14 + Math.max(0, quiverLevel - 1) * 4;
}

export function getQuiverUpgradeCost(quiverLevel: number): number {
  return Math.round(55 * Math.pow(1.42, Math.max(0, quiverLevel - 1)));
}

/**
 * Explicit solid colliders for push-out + tangent slide (used by player, citizens,
 * patrolling guards, and ground enemies). Fountain & windmills use true circle colliders;
 * keep, houses, stalls, gate piers & bridge parapets use AABBs.
 */
export const TOWN_SOLID_COLLIDERS: readonly SolidCollider[] = [
  // Central town fountain (true circle matching cylinder basin diameter 6.2m at (0, 4.0))
  {kind: 'circle', x: 0, z: 4.0, radius: 3.25, label: 'fountain', interiorOnly: true},
  // Inner courtyard trees (trunk colliders)
  {kind: 'circle', x: -17.5, z: -26.5, radius: 0.55, label: 'tree-in-1', interiorOnly: true},
  {kind: 'circle', x: 14.5, z: -29.0, radius: 0.55, label: 'tree-in-2', interiorOnly: true},
  {kind: 'circle', x: -35.5, z: 19.5, radius: 0.55, label: 'tree-in-3', interiorOnly: true},
  {kind: 'circle', x: 35.5, z: 19.5, radius: 0.55, label: 'tree-in-4', interiorOnly: true},
  // Town noticeboard
  {kind: 'aabb', minX: -7.5, maxX: -5.5, minZ: 10.15, maxZ: 10.85, label: 'noticeboard', interiorOnly: true},
  // Base Tier 1 buildings derived from TOWN_OBSTACLES (skipping fountain since it's a circle above)
  ...TOWN_OBSTACLES.filter((b) => b.label !== 'fountain').map((b): SolidCollider => ({
    kind: 'aabb',
    minX: b.minX,
    maxX: b.maxX,
    minZ: b.minZ,
    maxZ: b.maxZ,
    label: b.label ?? 'building',
    interiorOnly: true,
  })),
  // Expansion Tier 2–7 buildings derived from GROWTH_BUILDINGS (windmills use circle colliders)
  ...GROWTH_BUILDINGS.map((b): SolidCollider =>
    b.kind === 'windmill'
      ? {
          kind: 'circle',
          x: b.x,
          z: b.z,
          radius: Math.max(b.w, b.d) * 0.45,
          label: b.id,
          minTier: b.minTier,
          interiorOnly: true,
        }
      : {
          kind: 'aabb',
          minX: b.x - b.w * 0.5,
          maxX: b.x + b.w * 0.5,
          minZ: b.z - b.d * 0.5,
          maxZ: b.z + b.d * 0.5,
          label: b.id,
          minTier: b.minTier,
          interiorOnly: true,
        },
  ),
  // Exterior castle south wall wings, arched gate piers & moat bridge parapets (for ground attackers)
  {kind: 'aabb', minX: -41.7, maxX: -3.2, minZ: 30.1, maxZ: 35.5, label: 'south-wall-west', exteriorOnly: true},
  {kind: 'aabb', minX: 3.2, maxX: 41.7, minZ: 30.1, maxZ: 35.5, label: 'south-wall-east', exteriorOnly: true},
  {kind: 'aabb', minX: -4.8, maxX: -2.6, minZ: 34.05, maxZ: 36.25, label: 'gate-pier-w', exteriorOnly: true},
  {kind: 'aabb', minX: 2.6, maxX: 4.8, minZ: 34.05, maxZ: 36.25, label: 'gate-pier-e', exteriorOnly: true},
  {kind: 'aabb', minX: -4.94, maxX: -4.36, minZ: 35.2, maxZ: 47.2, label: 'bridge-parapet-w', exteriorOnly: true},
  {kind: 'aabb', minX: 4.36, maxX: 4.94, minZ: 35.2, maxZ: 47.2, label: 'bridge-parapet-e', exteriorOnly: true},
] as const;

export interface EnemyArchetypeSpec {
  id: EnemyArchetypeId;
  name: string;
  role: string;
  scale: number;
  baseHp: number;
  baseSpeed: number;
  damage: number;
  /** Base gold reward per kill (scaled per tier/wave by getEnemyGoldReward). */
  goldBase: number;
  /** Extra gold per wave step (before optional cap). */
  goldPerWave: number;
  /** Optional hard cap on gold payout (keeps Kroco strictly within 1–2g). */
  goldMax?: number;
  /** Relative spawn weight in monster waves (0 = milestone/boss slot only). */
  monsterSpawnWeight: number;
  /** Relative spawn weight in rival invasion waves (0 = monster-only / boss slot). */
  invasionSpawnWeight: number;
  /** 0 = easily staggered, 1 = immune to stagger. */
  staggerResist: number;
  /** Telegraph duration before ranged/aerial/heavy attack lands (seconds). */
  telegraphSec: number;
  /** Preferred firing stop distance on Z-axis (null for melee/climber). */
  stopZMin?: number;
  stopZMax?: number;
  /** Flight altitude above ground for fliers. */
  flightAltitude?: number;
  /** True for boss-tier entities that grant WAVE_BOSS_BONUS_GOLD. */
  isBoss?: boolean;
  /** Whether entity bypasses ground colliders (fliers overhead). */
  isAerial?: boolean;
  /** Whether entity uses explicit climbing state on the south castle wall. */
  isClimber?: boolean;
  /** Radius multiplier relative to scale for collision & hit detection. */
  radiusFactor: number;
  /** Primary behavior summary for clarity & HUD/audit tables. */
  behaviorSummary: string;
}

/** Bonus gold granted when the wave boss is defeated. */
export const WAVE_BOSS_BONUS_GOLD = 60;

/** Centralized single source of truth for all enemy archetypes, stats, spawn weights & rewards. */
export const ENEMY_ARCHETYPES: Record<EnemyArchetypeId, EnemyArchetypeSpec> = {
  kroco: {
    id: 'kroco',
    name: 'Kroco Swarmer',
    role: 'Fast swarm fodder',
    scale: 0.68,
    baseHp: 22,
    baseSpeed: 5.8,
    damage: 5,
    goldBase: 1,
    goldPerWave: 0.35,
    goldMax: 2,
    monsterSpawnWeight: 40,
    invasionSpawnWeight: 14,
    staggerResist: 0.0,
    telegraphSec: 0,
    radiusFactor: 0.85,
    behaviorSummary: 'approaching -> attacking (rush gate)',
  },
  climber: {
    id: 'climber',
    name: 'Wall Climber',
    role: 'Scales castle walls',
    scale: 0.86,
    baseHp: 46,
    baseSpeed: 3.9,
    damage: 9,
    goldBase: 9,
    goldPerWave: 1.0,
    monsterSpawnWeight: 18,
    invasionSpawnWeight: 16,
    staggerResist: 0.2,
    telegraphSec: 0.5,
    isClimber: true,
    radiusFactor: 0.82,
    behaviorSummary: 'approaching -> climbing -> attacking (wall top)',
  },
  ranged: {
    id: 'ranged',
    name: 'Dread Marksman',
    role: 'Long-range telegraph caster/archer',
    scale: 0.95,
    baseHp: 38,
    baseSpeed: 3.3,
    damage: 11,
    goldBase: 11,
    goldPerWave: 1.2,
    monsterSpawnWeight: 16,
    invasionSpawnWeight: 14,
    staggerResist: 0.1,
    telegraphSec: 1.15,
    stopZMin: 49,
    stopZMax: 58,
    radiusFactor: 0.84,
    behaviorSummary: 'approaching -> telegraphing -> attacking (ranged)',
  },
  flier: {
    id: 'flier',
    name: 'Ashwing Flier',
    role: 'Aerial flank attacker',
    scale: 0.92,
    baseHp: 42,
    baseSpeed: 4.4,
    damage: 10,
    goldBase: 15,
    goldPerWave: 1.5,
    monsterSpawnWeight: 12,
    invasionSpawnWeight: 12,
    staggerResist: 0.15,
    telegraphSec: 0.95,
    stopZMin: 42,
    stopZMax: 49,
    flightAltitude: 8.2,
    isAerial: true,
    radiusFactor: 0.95,
    behaviorSummary: 'approaching (air lane) -> telegraphing -> attacking',
  },
  brute: {
    id: 'brute',
    name: 'Iron Brute',
    role: 'Heavy melee vanguard',
    scale: 1.24,
    baseHp: 88,
    baseSpeed: 2.8,
    damage: 14,
    goldBase: 17,
    goldPerWave: 1.8,
    monsterSpawnWeight: 14,
    invasionSpawnWeight: 0,
    staggerResist: 0.45,
    telegraphSec: 0.72,
    radiusFactor: 0.9,
    behaviorSummary: 'approaching -> telegraphing -> attacking (heavy slam)',
  },
  hulker: {
    id: 'hulker',
    name: 'Siege Hulker',
    role: 'Towering gate-breaker',
    scale: 1.68,
    baseHp: 210,
    baseSpeed: 2.0,
    damage: 26,
    goldBase: 40,
    goldPerWave: 4.0,
    monsterSpawnWeight: 6,
    invasionSpawnWeight: 8,
    staggerResist: 0.75,
    telegraphSec: 1.05,
    radiusFactor: 0.92,
    behaviorSummary: 'approaching -> telegraphing -> attacking (siege slam)',
  },
  boss: {
    id: 'boss',
    name: 'Dread Warlord',
    role: 'Wave/siege boss',
    scale: 2.18,
    baseHp: 440,
    baseSpeed: 1.75,
    damage: 38,
    goldBase: 95,
    goldPerWave: 10.0,
    monsterSpawnWeight: 0,
    invasionSpawnWeight: 0,
    staggerResist: 0.9,
    telegraphSec: 1.25,
    isBoss: true,
    radiusFactor: 0.96,
    behaviorSummary: 'approaching -> telegraphing -> attacking (slam + volley)',
  },
  rival_soldier: {
    id: 'rival_soldier',
    name: 'Rival Infantry',
    role: 'Invasion line soldier',
    scale: 0.95,
    baseHp: 62,
    baseSpeed: 3.8,
    damage: 10,
    goldBase: 13,
    goldPerWave: 1.2,
    monsterSpawnWeight: 0,
    invasionSpawnWeight: 28,
    staggerResist: 0.25,
    telegraphSec: 0.85,
    radiusFactor: 0.86,
    behaviorSummary: 'approaching -> telegraphing -> attacking (blade/bolt)',
  },
  rival_knight: {
    id: 'rival_knight',
    name: 'Rival Knight',
    role: 'Invasion armored knight',
    scale: 1.28,
    baseHp: 130,
    baseSpeed: 2.75,
    damage: 18,
    goldBase: 26,
    goldPerWave: 2.5,
    monsterSpawnWeight: 0,
    invasionSpawnWeight: 16,
    staggerResist: 0.55,
    telegraphSec: 0.8,
    radiusFactor: 0.9,
    behaviorSummary: 'approaching -> telegraphing -> attacking (shield bash)',
  },
};

export const ENEMY_ARCHETYPE_ORDER: readonly EnemyArchetypeId[] = [
  'kroco',
  'climber',
  'ranged',
  'flier',
  'brute',
  'hulker',
  'boss',
  'rival_soldier',
  'rival_knight',
] as const;

/** Computes scaled gold reward per archetype/wave from centralized config. */
export function getEnemyGoldReward(archetype: EnemyArchetypeId, waveNumber: number): number {
  const spec = ENEMY_ARCHETYPES[archetype];
  const waveIdx = Math.max(0, waveNumber - 1);
  const raw = Math.round(spec.goldBase + waveIdx * spec.goldPerWave);
  return spec.goldMax !== undefined ? Math.min(spec.goldMax, Math.max(spec.goldBase, raw)) : Math.max(1, raw);
}

/** Computes boss bonus gold scaled lightly by wave tier. */
export function getWaveBossBonusGold(waveNumber: number): number {
  return WAVE_BOSS_BONUS_GOLD + Math.max(0, waveNumber - 1) * 15;
}

// ===== Prompt 9: Active Wall Defenses, Weakpoint/Stagger, Weather Effects & Wave Mutators =====

export const GATE_OIL_DROP_CONFIG = {
  id: 'gate-oil',
  label: 'Gate Oil Vat',
  minTier: 1,
  x: 0,
  y: KINGDOM_LAYOUT.wallY,
  z: 34.8,
  cooldownSec: 18,
  halfWidthX: 18,
  minZ: 32.5,
  maxZ: 43.2,
  baseDamage: 26,
  climberMult: 1.6,
  hulkerMult: 2.0,
  burnDps: 7,
  burnDurationSec: 4.5,
  slowMult: 0.48,
} as const;

export interface WallTurretSlotSpec {
  id: string;
  label: string;
  minTier: number;
  x: number;
  y: number;
  z: number;
  cooldownSec: number;
  range: number;
  magSize: number;
  reloadSec: number;
  damage: number;
  projectileSpeed: number;
  preferredRoles: readonly EnemyArchetypeId[];
}

/** Wall-mounted auto-ballista slots cleared strictly inside wallWalkMinX/MaxX (-37.2..37.2). */
export const WALL_DEFENSE_SLOTS: readonly WallTurretSlotSpec[] = [
  {
    id: 'ballista-w1',
    label: 'West Inner Ballista',
    minTier: 2,
    x: -19.0,
    y: KINGDOM_LAYOUT.wallY,
    z: 33.4,
    cooldownSec: 2.6,
    range: 52,
    magSize: 8,
    reloadSec: 4.0,
    damage: 34,
    projectileSpeed: 64,
    preferredRoles: ['flier', 'ranged', 'climber'],
  },
  {
    id: 'ballista-e1',
    label: 'East Inner Ballista',
    minTier: 2,
    x: 19.0,
    y: KINGDOM_LAYOUT.wallY,
    z: 33.4,
    cooldownSec: 2.6,
    range: 52,
    magSize: 8,
    reloadSec: 4.0,
    damage: 34,
    projectileSpeed: 64,
    preferredRoles: ['flier', 'ranged', 'climber'],
  },
  {
    id: 'ballista-w2',
    label: 'West Bastion Arbalest',
    minTier: 4,
    x: -30.5,
    y: KINGDOM_LAYOUT.wallY,
    z: 33.4,
    cooldownSec: 2.2,
    range: 60,
    magSize: 10,
    reloadSec: 3.8,
    damage: 44,
    projectileSpeed: 70,
    preferredRoles: ['hulker', 'brute', 'boss', 'flier'],
  },
  {
    id: 'ballista-e2',
    label: 'East Bastion Arbalest',
    minTier: 4,
    x: 30.5,
    y: KINGDOM_LAYOUT.wallY,
    z: 33.4,
    cooldownSec: 2.2,
    range: 60,
    magSize: 10,
    reloadSec: 3.8,
    damage: 44,
    projectileSpeed: 70,
    preferredRoles: ['hulker', 'brute', 'boss', 'flier'],
  },
] as const;

export interface WeakpointStaggerSpec {
  zoneLabel: string;
  weakpointMinRelY: number;
  weakpointMult: number;
  staggerThreshold: number;
  staggerDurationSec: number;
  staggerBonusDamageMult: number;
  immunityCooldownSec: number;
}

/** Weakpoint multipliers & build-up stagger gauge settings for heavy archetypes. */
export const HEAVY_WEAKPOINT_CONFIG: Partial<Record<EnemyArchetypeId, WeakpointStaggerSpec>> = {
  brute: {
    zoneLabel: 'Head / Upper Torso',
    weakpointMinRelY: 0.62,
    weakpointMult: 1.65,
    staggerThreshold: 90,
    staggerDurationSec: 1.6,
    staggerBonusDamageMult: 1.35,
    immunityCooldownSec: 4.0,
  },
  hulker: {
    zoneLabel: 'Shoulder / Head',
    weakpointMinRelY: 0.6,
    weakpointMult: 1.8,
    staggerThreshold: 150,
    staggerDurationSec: 1.8,
    staggerBonusDamageMult: 1.4,
    immunityCooldownSec: 4.5,
  },
  boss: {
    zoneLabel: 'Crown / Upper Torso',
    weakpointMinRelY: 0.64,
    weakpointMult: 1.9,
    staggerThreshold: 240,
    staggerDurationSec: 2.1,
    staggerBonusDamageMult: 1.45,
    immunityCooldownSec: 5.5,
  },
};

export interface WeatherEffectSpec {
  id: WeatherState;
  label: string;
  fogMult: number;
  rangedRangeMult: number;
  flierSpotMult: number;
  flierTelegraphAddSec: number;
  brazierFlickerSpeedMult: number;
  brazierScaleMult: number;
  tractionLerp: number;
  sprintMult: number;
}

export const WEATHER_ORDER: readonly WeatherState[] = ['clear', 'mist', 'rain'] as const;

export const WEATHER_EFFECTS: Record<WeatherState, WeatherEffectSpec> = {
  clear: {
    id: 'clear',
    label: 'Clear',
    fogMult: 1.0,
    rangedRangeMult: 1.0,
    flierSpotMult: 1.0,
    flierTelegraphAddSec: 0,
    brazierFlickerSpeedMult: 1.0,
    brazierScaleMult: 1.0,
    tractionLerp: 12.0,
    sprintMult: 1.0,
  },
  mist: {
    id: 'mist',
    label: 'Mist',
    fogMult: 1.95,
    rangedRangeMult: 0.78,
    flierSpotMult: 0.84,
    flierTelegraphAddSec: 0.2,
    brazierFlickerSpeedMult: 1.15,
    brazierScaleMult: 1.05,
    tractionLerp: 10.2,
    sprintMult: 0.97,
  },
  rain: {
    id: 'rain',
    label: 'Rain',
    fogMult: 1.45,
    rangedRangeMult: 0.88,
    flierSpotMult: 0.9,
    flierTelegraphAddSec: 0.1,
    brazierFlickerSpeedMult: 1.65,
    brazierScaleMult: 0.78,
    tractionLerp: 6.2,
    sprintMult: 0.92,
  },
};

/** Lightweight deterministic weather state linked to the 10-minute day cycle & season. */
export function computeScheduledWeather(day: number, hourOfDay: number, season: Season): WeatherState {
  const h = ((hourOfDay % 24) + 24) % 24;
  const block = Math.floor(h / 4);
  const hash =
    (day * 37 +
      block * 13 +
      (season === 'Spring' ? 3 : season === 'Autumn' ? 7 : season === 'Winter' ? 11 : 1)) %
    100;
  if (h >= 4.5 && h < 8 && (season === 'Autumn' || season === 'Winter' || hash < 52)) {
    return 'mist';
  }
  const rainChance = season === 'Spring' ? 28 : season === 'Autumn' ? 34 : season === 'Winter' ? 22 : 12;
  if (hash < rainChance) return 'rain';
  const mistChance = rainChance + (season === 'Summer' ? 10 : 22);
  if (hash < mistChance) return 'mist';
  return 'clear';
}

export function getActiveCombatWeatherModifiers(weather: WeatherState, timePeriod: TimePeriod) {
  const base = WEATHER_EFFECTS[weather];
  const isLowLight = timePeriod === 'Night' || timePeriod === 'Dusk';
  return {
    fogMult: base.fogMult + (isLowLight ? 0.25 : 0),
    rangedRangeMult: base.rangedRangeMult * (isLowLight ? 0.86 : 1.0),
    flierSpotMult: base.flierSpotMult * (isLowLight ? 0.88 : 1.0),
    flierTelegraphAddSec: base.flierTelegraphAddSec + (isLowLight ? 0.15 : 0),
    brazierFlickerSpeedMult: base.brazierFlickerSpeedMult + (isLowLight ? 0.3 : 0),
    brazierScaleMult: base.brazierScaleMult + (isLowLight ? 0.12 : 0),
    tractionLerp: base.tractionLerp,
    sprintMult: base.sprintMult,
  };
}

export interface WaveMutatorSpec {
  id: WaveMutatorId;
  name: string;
  shortDesc: string;
  hpMult: number;
  speedMult: number;
  countMult: number;
  goldBonusMult: number;
  forcedWeather?: WeatherState;
  weightMults: Partial<Record<EnemyArchetypeId, number>>;
}

export const WAVE_MUTATOR_ORDER: readonly WaveMutatorId[] = [
  'none',
  'blood_dusk',
  'iron_convoy',
  'swarm_tide',
  'high_gale',
] as const;

export const WAVE_MUTATORS: Record<WaveMutatorId, WaveMutatorSpec> = {
  none: {
    id: 'none',
    name: 'Standard Watch',
    shortDesc: 'Balanced siege · 1.0× gold',
    hpMult: 1.0,
    speedMult: 1.0,
    countMult: 1.0,
    goldBonusMult: 1.0,
    weightMults: {},
  },
  blood_dusk: {
    id: 'blood_dusk',
    name: 'Blood Dusk',
    shortDesc: 'Brute & flier surge · +10% spd · +35%g',
    hpMult: 1.05,
    speedMult: 1.1,
    countMult: 1.0,
    goldBonusMult: 1.35,
    weightMults: {brute: 1.6, flier: 1.5, hulker: 1.35},
  },
  iron_convoy: {
    id: 'iron_convoy',
    name: 'Iron Convoy',
    shortDesc: 'Armored column · +28% HP · -10% spd · +45%g',
    hpMult: 1.28,
    speedMult: 0.9,
    countMult: 0.95,
    goldBonusMult: 1.45,
    weightMults: {brute: 1.8, hulker: 1.7, rival_knight: 1.6, kroco: 0.6},
  },
  swarm_tide: {
    id: 'swarm_tide',
    name: 'Swarm Tide',
    shortDesc: '+30% horde · +16% spd · -16% HP · +25%g',
    hpMult: 0.84,
    speedMult: 1.16,
    countMult: 1.3,
    goldBonusMult: 1.25,
    weightMults: {kroco: 2.1, climber: 1.6, brute: 0.75},
  },
  high_gale: {
    id: 'high_gale',
    name: 'High Gale',
    shortDesc: 'Air & ranged gusts · +8% spd · +30%g',
    hpMult: 0.95,
    speedMult: 1.08,
    countMult: 1.0,
    goldBonusMult: 1.3,
    forcedWeather: 'rain',
    weightMults: {flier: 2.0, ranged: 1.75},
  },
};

export function pickWaveMutator(waveNumber: number, day: number, year: number): WaveMutatorId {
  const pool: readonly WaveMutatorId[] = ['blood_dusk', 'iron_convoy', 'swarm_tide', 'high_gale', 'none'];
  const seed = Math.abs(waveNumber * 73 + day * 19 + year * 7);
  return pool[seed % pool.length] ?? 'none';
}

export const CASTLE_LAYOUT = KINGDOM_LAYOUT;
