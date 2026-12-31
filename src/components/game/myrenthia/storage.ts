import {
  ARMOR_MAX_LEVEL,
  CASTLE_TIERS,
  RIVAL_ORDER,
  createInitialRivalStates,
  getPlayerMaxHp,
} from './constants';
import type {
  MyrenthiaSaveData,
  RivalKingdomId,
  RivalKingdomState,
  Season,
  WeaponId,
} from './types';

const SAVE_STORAGE_KEY = 'myrenthia-chronicle-v2';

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
      p.selectedWeapon === 'arbalest' ||
      p.selectedWeapon === 'ballista'
        ? p.selectedWeapon
        : 'longbow';

    const day = Math.max(1, Math.floor(p.day));
    const armorLevel = Math.max(1, Math.min(ARMOR_MAX_LEVEL, Math.floor(p.armorLevel ?? 1)));
    const maxHp = getPlayerMaxHp(armorLevel);

    const defaults = createInitialRivalStates();
    const rivalKingdoms: Record<RivalKingdomId, RivalKingdomState> = {...defaults};
    if (p.rivalKingdoms) {
      for (const rid of RIVAL_ORDER) {
        const raw = p.rivalKingdoms[rid];
        if (raw && typeof raw.relation === 'number') {
          const rel = Math.max(-100, Math.min(100, Math.round(raw.relation)));
          rivalKingdoms[rid] = {
            id: rid,
            relation: rel,
            status:
              rel <= -60 ? 'war' : rel <= -25 ? 'hostile' : rel <= 0 ? 'tense' : 'truce',
            strength: Math.max(40, Math.round(raw.strength ?? defaults[rid].strength)),
            warsFought: Math.max(0, Math.floor(raw.warsFought ?? 0)),
            winsAgainst: Math.max(0, Math.floor(raw.winsAgainst ?? 0)),
          };
        }
      }
    }

    return {
      version: 4,
      totalHours:
        typeof p.totalHours === 'number' ? Math.max(0, p.totalHours) : (day - 1) * 24 + 6.5,
      day,
      season,
      gold: typeof p.gold === 'number' ? Math.max(0, Math.floor(p.gold)) : 60,
      playerHp:
        typeof p.playerHp === 'number' ? Math.max(10, Math.min(maxHp, Math.round(p.playerHp))) : maxHp,
      armorLevel,
      selectedWeapon,
      weaponLevels: {
        longbow: Math.max(1, Math.min(5, Math.floor(p.weaponLevels?.longbow ?? 1))),
        crossbow: Math.max(1, Math.min(5, Math.floor(p.weaponLevels?.crossbow ?? 1))),
        arbalest: Math.max(1, Math.min(5, Math.floor(p.weaponLevels?.arbalest ?? 1))),
        ballista: Math.max(1, Math.min(5, Math.floor(p.weaponLevels?.ballista ?? 1))),
      },
      unlockedWeapons: {
        longbow: true,
        crossbow: true,
        arbalest: Boolean(p.unlockedWeapons?.arbalest),
        ballista: Boolean(p.unlockedWeapons?.ballista),
      },
      castleTier: tier,
      population: typeof p.population === 'number' ? Math.max(18, Math.floor(p.population)) : 38,
      treasury: typeof p.treasury === 'number' ? Math.max(0, Math.floor(p.treasury)) : 80,
      food: typeof p.food === 'number' ? Math.max(0, Math.floor(p.food)) : 140,
      gateHp:
        typeof p.gateHp === 'number'
          ? Math.max(10, Math.min(maxGateHp, Math.floor(p.gateHp)))
          : maxGateHp,
      gateMaxHp: maxGateHp,
      energy: typeof p.energy === 'number' ? Math.max(10, Math.min(100, p.energy)) : 100,
      waveNumber: typeof p.waveNumber === 'number' ? Math.max(0, Math.floor(p.waveNumber)) : 0,
      wavesWon: typeof p.wavesWon === 'number' ? Math.max(0, Math.floor(p.wavesWon)) : 0,
      warsWon: typeof p.warsWon === 'number' ? Math.max(0, Math.floor(p.warsWon)) : 0,
      totalKills: typeof p.totalKills === 'number' ? Math.max(0, Math.floor(p.totalKills)) : 0,
      nextMonsterDay:
        typeof p.nextMonsterDay === 'number' ? Math.max(day + 2, Math.floor(p.nextMonsterDay)) : 22,
      nextWarYear:
        typeof p.nextWarYear === 'number' ? Math.max(5, Math.floor(p.nextWarYear)) : 5,
      rivalKingdoms,
      activeRivalId:
        p.activeRivalId && RIVAL_ORDER.includes(p.activeRivalId) ? p.activeRivalId : null,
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
    version: 4,
    totalHours: 6.5, // Golden dawn on Day 1
    day: 1,
    season: 'Spring',
    gold: 60,
    playerHp: 100,
    armorLevel: 1,
    selectedWeapon: 'longbow',
    weaponLevels: {
      longbow: 1,
      crossbow: 1,
      arbalest: 1,
      ballista: 1,
    },
    unlockedWeapons: {
      longbow: true,
      crossbow: true,
      arbalest: false,
      ballista: false,
    },
    castleTier: 1,
    population: 38,
    treasury: 80,
    food: 140,
    gateHp: baseGate,
    gateMaxHp: baseGate,
    energy: 100,
    waveNumber: 0,
    wavesWon: 0,
    warsWon: 0,
    totalKills: 0,
    nextMonsterDay: 22, // Rare organic monster raid — peaceful early town life!
    nextWarYear: 5, // Major rival kingdom invasion waits until Year 5+ when realm grows big
    rivalKingdoms: createInitialRivalStates(),
    activeRivalId: null,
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

export function resetMyrenthiaSave(): MyrenthiaSaveData {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions cleanly.
  }
  return createNewMyrenthiaSave();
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
