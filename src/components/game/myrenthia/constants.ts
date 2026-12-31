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
};

export interface CastleTierSpec {
  tier: number;
  name: string;
  treasuryCost: number | null;
  foodReq: number;
  garrisonGuards: number;
  maxGateHp: number;
}

export const CASTLE_TIERS: readonly CastleTierSpec[] = [
  {tier: 1, name: 'Timber Outpost', treasuryCost: null, foodReq: 0, garrisonGuards: 6, maxGateHp: 220},
  {tier: 2, name: 'Stone Watch', treasuryCost: 180, foodReq: 110, garrisonGuards: 7, maxGateHp: 310},
  {tier: 3, name: 'Fortified Keep', treasuryCost: 360, foodReq: 160, garrisonGuards: 8, maxGateHp: 420},
  {tier: 4, name: 'Twin Bastion', treasuryCost: 620, foodReq: 220, garrisonGuards: 9, maxGateHp: 560},
  {tier: 5, name: 'Grand Citadel', treasuryCost: 960, foodReq: 300, garrisonGuards: 11, maxGateHp: 740},
] as const;

export const GATE_REPAIR_COST = 45;
export const GATE_REPAIR_AMOUNT = 65;
export const TAVERN_DRINK_COST = 10;
export const INN_STAY_COST = 15;
export const HOSPITAL_MEDICINE_COST = 20;
export const MARKET_TONIC_COST = 12;
export const MARKET_TIMBER_COST = 35;
export const PLAYER_MAX_HP = 100;

/** 1 in-game day (24 hours) = 30 real-world minutes (1800 seconds). */
export const REAL_SECONDS_PER_GAME_DAY = 30 * 60;
export const GAME_HOURS_PER_REAL_SECOND = 24 / REAL_SECONDS_PER_GAME_DAY;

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
  eastRamp: {minX: 25.0, maxX: 29.2, startZ: 21.0, endZ: 30.3},
  westRamp: {minX: -29.2, maxX: -25.0, startZ: 21.0, endZ: 30.3},
  // Interactive town building doors & landmarks
  homeDoor: {x: -18.8, z: 7.0}, // Guard House / Checkpoint Home (Sleep & Save!)
  forgeSpot: {x: 18.8, z: 7.5}, // Blacksmith Weapon Shop
  tavernDoor: {x: 13.8, z: 16.0}, // Tavern & Ale Bar
  innDoor: {x: -13.5, z: 16.2}, // Traveler's Inn
  hospitalDoor: {x: 18.0, z: -11.2}, // Infirmary / Hospital (Full Heal Medicine!)
  marketDoor: {x: -10.5, z: 1.4}, // Market Hall & Supplies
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
  {id: 'market', name: 'Market Hall', short: 'Market', x: KINGDOM_LAYOUT.marketDoor.x, z: KINGDOM_LAYOUT.marketDoor.z, color: '#E9C362', desc: 'Tonics & supplies'},
  {id: 'tavern', name: 'Tavern & Bar', short: 'Tavern', x: KINGDOM_LAYOUT.tavernDoor.x, z: KINGDOM_LAYOUT.tavernDoor.z, color: '#E5B05C', desc: 'Ale & supper'},
  {id: 'inn', name: "Traveler's Inn", short: 'Inn', x: KINGDOM_LAYOUT.innDoor.x, z: KINGDOM_LAYOUT.innDoor.z, color: '#A594F5', desc: 'Rest until dawn'},
  {id: 'noticeboard', name: 'Festival Board', short: 'Fest', x: KINGDOM_LAYOUT.noticeboardSpot.x, z: KINGDOM_LAYOUT.noticeboardSpot.z, color: '#F4D57A', desc: 'Event dates'},
  {id: 'keep', name: "Lord's Keep", short: 'Keep', x: KINGDOM_LAYOUT.keepEntry.x, z: KINGDOM_LAYOUT.keepEntry.z, color: '#CBD5E1', desc: 'Great hall'},
  {id: 'gate', name: 'South Gate', short: 'Gate', x: 0, z: 31.5, color: '#E57468', desc: 'Defense wall'},
] as const;

export const CASTLE_LAYOUT = KINGDOM_LAYOUT;
