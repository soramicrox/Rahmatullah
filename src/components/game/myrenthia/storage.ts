import {CASTLE_TIERS} from './constants';
import type {MyrenthiaSaveData, Season, WeaponId} from './types';

const SAVE_STORAGE_KEY = 'myrenthia-chronicle-v1';

const VALID_SEASONS: readonly Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function readMyrenthiaSave(): MyrenthiaSaveData | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<MyrenthiaSaveData>;
    if (typeof p.day !== 'number' || typeof p.startedAt !== 'string') {
      return null;
    }

    const tier = Math.max(1, Math.min(CASTLE_TIERS.length, Math.floor(p.castleTier ?? 1)));
    const maxGateHp = CASTLE_TIERS[tier - 1].maxGateHp;
    const season: Season = VALID_SEASONS.includes(p.season as Season)
      ? (p.season as Season)
      : 'Spring';

    const selectedWeapon: WeaponId =
      p.selectedWeapon === 'longbow' ||
      p.selectedWeapon === 'crossbow' ||
      p.selectedWeapon === 'arbalest'
        ? p.selectedWeapon
        : 'longbow';

    return {
      version: 2,
      totalHours: typeof p.totalHours === 'number' ? Math.max(0, p.totalHours) : (Math.max(1, p.day) - 1) * 24,
      day: Math.max(1, Math.floor(p.day)),
      season,
      gold: typeof p.gold === 'number' ? Math.max(0, Math.floor(p.gold)) : 40,
      selectedWeapon,
      weaponLevels: {
        longbow: Math.max(1, Math.min(5, Math.floor(p.weaponLevels?.longbow ?? 1))),
        crossbow: Math.max(1, Math.min(5, Math.floor(p.weaponLevels?.crossbow ?? 1))),
        arbalest: Math.max(1, Math.min(5, Math.floor(p.weaponLevels?.arbalest ?? 1))),
      },
      unlockedWeapons: {
        longbow: true,
        crossbow: true,
        arbalest: Boolean(p.unlockedWeapons?.arbalest),
      },
      castleTier: tier,
      population: typeof p.population === 'number' ? Math.max(12, Math.floor(p.population)) : 26,
      treasury: typeof p.treasury === 'number' ? Math.max(0, Math.floor(p.treasury)) : 65,
      food: typeof p.food === 'number' ? Math.max(0, Math.floor(p.food)) : 120,
      gateHp: typeof p.gateHp === 'number' ? Math.max(10, Math.min(maxGateHp, Math.floor(p.gateHp))) : maxGateHp,
      gateMaxHp: maxGateHp,
      waveNumber: typeof p.waveNumber === 'number' ? Math.max(0, Math.floor(p.waveNumber)) : 0,
      wavesWon: typeof p.wavesWon === 'number' ? Math.max(0, Math.floor(p.wavesWon)) : 0,
      totalKills: typeof p.totalKills === 'number' ? Math.max(0, Math.floor(p.totalKills)) : 0,
      startedAt: p.startedAt,
      lastPlayedAt: typeof p.lastPlayedAt === 'string' ? p.lastPlayedAt : p.startedAt,
    };
  } catch {
    return null;
  }
}

export function createNewMyrenthiaSave(): MyrenthiaSaveData {
  const now = new Date().toISOString();
  const baseGate = CASTLE_TIERS[0].maxGateHp;
  const data: MyrenthiaSaveData = {
    version: 2,
    totalHours: 6.5, // Starts at golden dawn matching the real-time castle intro
    day: 1,
    season: 'Spring',
    gold: 40,
    selectedWeapon: 'longbow',
    weaponLevels: {
      longbow: 1,
      crossbow: 1,
      arbalest: 1,
    },
    unlockedWeapons: {
      longbow: true,
      crossbow: true,
      arbalest: false,
    },
    castleTier: 1,
    population: 26,
    treasury: 65,
    food: 120,
    gateHp: baseGate,
    gateMaxHp: baseGate,
    waveNumber: 0,
    wavesWon: 0,
    totalKills: 0,
    startedAt: now,
    lastPlayedAt: now,
  };
  saveMyrenthiaState(data);
  return data;
}

export function touchMyrenthiaSave(existing: MyrenthiaSaveData): MyrenthiaSaveData {
  const updated: MyrenthiaSaveData = {
    ...existing,
    lastPlayedAt: new Date().toISOString(),
  };
  saveMyrenthiaState(updated);
  return updated;
}

export function saveMyrenthiaState(data: MyrenthiaSaveData): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode restrictions cleanly.
  }
}

export function formatSaveDate(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return '';
  }
}
