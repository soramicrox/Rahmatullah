import type {Season, WeaponId} from './types';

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
    damage: 26,
    cooldownSec: 0.46,
    projectileSpeed: 46,
    gravityScale: 0.42,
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
    damage: 56,
    cooldownSec: 0.84,
    projectileSpeed: 62,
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
    damage: 34,
    cooldownSec: 0.27,
    projectileSpeed: 66,
    gravityScale: 0.1,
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
  garrisonArchers: number;
  maxGateHp: number;
}

export const CASTLE_TIERS: readonly CastleTierSpec[] = [
  {tier: 1, name: 'Timber Outpost', treasuryCost: null, foodReq: 0, garrisonArchers: 0, maxGateHp: 140},
  {tier: 2, name: 'Stone Watch', treasuryCost: 150, foodReq: 100, garrisonArchers: 1, maxGateHp: 210},
  {tier: 3, name: 'Fortified Keep', treasuryCost: 300, foodReq: 140, garrisonArchers: 2, maxGateHp: 290},
  {tier: 4, name: 'Twin Bastion', treasuryCost: 500, foodReq: 190, garrisonArchers: 3, maxGateHp: 380},
  {tier: 5, name: 'Grand Citadel', treasuryCost: 780, foodReq: 250, garrisonArchers: 4, maxGateHp: 500},
] as const;

export const GATE_REPAIR_COST = 45;
export const GATE_REPAIR_AMOUNT = 55;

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
    skyColor: [0.22, 0.3, 0.4],
    fogColor: [0.36, 0.42, 0.46],
    sunColor: [1.0, 0.9, 0.72],
    groundTint: [0.3, 0.38, 0.25],
    fogDensity: 0.011,
    sunIntensity: 1.35,
  },
  Summer: {
    skyColor: [0.28, 0.38, 0.5],
    fogColor: [0.46, 0.48, 0.44],
    sunColor: [1.0, 0.88, 0.62],
    groundTint: [0.34, 0.4, 0.22],
    fogDensity: 0.0085,
    sunIntensity: 1.5,
  },
  Autumn: {
    skyColor: [0.27, 0.26, 0.32],
    fogColor: [0.44, 0.37, 0.32],
    sunColor: [0.98, 0.74, 0.48],
    groundTint: [0.38, 0.31, 0.2],
    fogDensity: 0.0125,
    sunIntensity: 1.25,
  },
  Winter: {
    skyColor: [0.18, 0.23, 0.31],
    fogColor: [0.5, 0.56, 0.64],
    sunColor: [0.82, 0.89, 1.0],
    groundTint: [0.64, 0.68, 0.72],
    fogDensity: 0.0155,
    sunIntensity: 1.1,
  },
};

// Castle world coordinates (small, compact, grounded medieval outpost!)
// Player looks toward +Z (the valley approach road where monster waves march in!)
export const CASTLE_LAYOUT = {
  wallY: 3.1,
  courtyardHalfW: 6.4,
  courtyardMinZ: -5.4,
  courtyardMaxZ: 3.1,
  wallMinX: -6.4,
  wallMaxX: 6.4,
  wallMinZ: 3.1,
  wallMaxZ: 5.55,
  // East-side stone ramp climbing smoothly from courtyard (z = -1.7, y = 0) up to wall walk (z = 3.1, y = 3.1)
  rampMinX: 3.8,
  rampMaxX: 6.1,
  rampStartZ: -1.7,
  rampEndZ: 3.1,
  gateZ: 6.1,
  // Keep / barracks footprint obstacle in back-left courtyard so player walks around it
  shelterBox: {minX: -6.4, maxX: -2.3, minZ: -5.4, maxZ: -2.1},
} as const;
