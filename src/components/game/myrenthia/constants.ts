import type {Season, TimePeriod, WeaponId} from './types';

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
] as const;

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  longbow: {
    id: 'longbow',
    name: 'Longbow',
    shortLabel: 'Balanced',
    damage: 28,
    cooldownSec: 0.45,
    projectileSpeed: 54,
    gravityScale: 0.36,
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
    cooldownSec: 0.82,
    projectileSpeed: 68,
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
    cooldownSec: 0.27,
    projectileSpeed: 74,
    gravityScale: 0.08,
    unlockCost: 160,
    upgradeBaseCost: 115,
    maxLevel: 5,
    boltColor: [0.68, 0.9, 1.0],
    hotkey: '3',
  },
};

export interface CastleTierSpec {
  tier: number;
  name: string;
  treasuryCost: number | null;
  foodReq: number;
  garrisonGuards: number;
  maxGateHp: number;
}

/** Autonomous kingdom tiers — starts with 6 allied guards on Day 1! */
export const CASTLE_TIERS: readonly CastleTierSpec[] = [
  {tier: 1, name: 'Timber Outpost', treasuryCost: null, foodReq: 0, garrisonGuards: 6, maxGateHp: 220},
  {tier: 2, name: 'Stone Watch', treasuryCost: 180, foodReq: 110, garrisonGuards: 7, maxGateHp: 310},
  {tier: 3, name: 'Fortified Keep', treasuryCost: 360, foodReq: 160, garrisonGuards: 8, maxGateHp: 420},
  {tier: 4, name: 'Twin Bastion', treasuryCost: 620, foodReq: 220, garrisonGuards: 9, maxGateHp: 560},
  {tier: 5, name: 'Grand Citadel', treasuryCost: 960, foodReq: 300, garrisonGuards: 11, maxGateHp: 740},
] as const;

export const GATE_REPAIR_COST = 45;
export const GATE_REPAIR_AMOUNT = 65;

/** 1 in-game day (24 hours) = 30 real-world minutes (1800 seconds). */
export const REAL_SECONDS_PER_GAME_DAY = 30 * 60;
export const GAME_HOURS_PER_REAL_SECOND = 24 / REAL_SECONDS_PER_GAME_DAY;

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
    fogDensity: 0.0058,
    sunIntensity: 1.4,
  },
  Summer: {
    skyColor: [0.34, 0.5, 0.68],
    fogColor: [0.54, 0.58, 0.54],
    sunColor: [1.0, 0.9, 0.66],
    groundTint: [0.36, 0.44, 0.24],
    fogDensity: 0.0046,
    sunIntensity: 1.56,
  },
  Autumn: {
    skyColor: [0.38, 0.34, 0.42],
    fogColor: [0.54, 0.44, 0.36],
    sunColor: [0.98, 0.76, 0.48],
    groundTint: [0.42, 0.33, 0.21],
    fogDensity: 0.0068,
    sunIntensity: 1.32,
  },
  Winter: {
    skyColor: [0.24, 0.31, 0.42],
    fogColor: [0.56, 0.62, 0.7],
    sunColor: [0.85, 0.91, 1.0],
    groundTint: [0.68, 0.72, 0.76],
    fogDensity: 0.0085,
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

/**
 * Expansive walled small kingdom layout (~84 x 78 units interior).
 * South gate & front battlements face +Z toward the valley road where rare raids & Year-5+ invasions march in.
 */
export const KINGDOM_LAYOUT = {
  wallY: 4.0,
  innerHalfW: 39.5,
  innerMinZ: -39.5,
  innerMaxZ: 34.5,
  wallWalkMinZ: 30.2,
  wallWalkMaxZ: 34.6,
  wallWalkMinX: -39.2,
  wallWalkMaxX: 39.2,
  gateZ: 35.8,
  // Dual stone access ramps up to the front south battlements (West & East)
  eastRamp: {minX: 25.0, maxX: 29.2, startZ: 21.0, endZ: 30.3},
  westRamp: {minX: -29.2, maxX: -25.0, startZ: 21.0, endZ: 30.3},
  // Key interactive landmarks inside the walled town
  barracksDoor: {x: -21.5, z: 7.0},
  forgeSpot: {x: 20.0, z: 8.5},
  squareCenter: {x: 0, z: 4.0},
  noticeboardSpot: {x: -6.5, z: 10.5},
  keepEntry: {x: 0, z: -21.5},
} as const;

/** Solid building footprints inside the town so player & NPCs navigate cleanly around them. */
export const TOWN_OBSTACLES: readonly RectObstacle[] = [
  // Central stone fountain basin
  {minX: -3.2, maxX: 3.2, minZ: 0.8, maxZ: 7.2, label: 'fountain'},
  // Northern Lord's Keep & Great Hall
  {minX: -11.5, maxX: 11.5, minZ: -36.5, maxZ: -24.5, label: 'keep'},
  // West Guard Barracks (Sleep Quarters)
  {minX: -31.5, maxX: -19.5, minZ: 1.5, maxZ: 12.5, label: 'barracks'},
  // East Blacksmith Forge
  {minX: 19.5, maxX: 29.5, minZ: 3.0, maxZ: 12.0, label: 'forge'},
  // West Cottages
  {minX: -34.0, maxX: -23.5, minZ: -16.5, maxZ: -8.0, label: 'cottage'},
  {minX: -33.5, maxX: -23.5, minZ: -28.0, maxZ: -20.0, label: 'cottage'},
  // East Cottages & Granary
  {minX: 22.0, maxX: 33.0, minZ: -15.5, maxZ: -6.5, label: 'cottage'},
  {minX: 22.5, maxX: 33.0, minZ: -27.5, maxZ: -19.0, label: 'granary'},
  // South-west bakery & market hall
  {minX: -17.5, maxX: -9.5, minZ: 17.0, maxZ: 24.5, label: 'bakery'},
  // South-east timber inn / tavern
  {minX: 9.5, maxX: 18.0, minZ: 17.0, maxZ: 25.0, label: 'tavern'},
  // Chapel / gathering hall east of keep
  {minX: 14.5, maxX: 21.5, minZ: -20.5, maxZ: -12.0, label: 'chapel'},
  // Market stalls flanking the square
  {minX: -12.5, maxX: -8.5, minZ: -2.5, maxZ: 0.5, label: 'stall'},
  {minX: 8.5, maxX: 12.5, minZ: -2.5, maxZ: 0.5, label: 'stall'},
] as const;

/** Keep legacy alias minimal so any import stays clear */
export const CASTLE_LAYOUT = KINGDOM_LAYOUT;
