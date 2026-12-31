import type {MyrenthiaSaveData} from './types';

const SAVE_STORAGE_KEY = 'myrenthia-chronicle-v1';

export function readMyrenthiaSave(): MyrenthiaSaveData | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MyrenthiaSaveData>;
    if (
      typeof parsed.day !== 'number' ||
      typeof parsed.season !== 'string' ||
      typeof parsed.startedAt !== 'string'
    ) {
      return null;
    }
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      day: Math.max(1, Math.floor(parsed.day)),
      season:
        parsed.season === 'Spring' ||
        parsed.season === 'Summer' ||
        parsed.season === 'Autumn' ||
        parsed.season === 'Winter'
          ? parsed.season
          : 'Spring',
      startedAt: parsed.startedAt,
      lastPlayedAt:
        typeof parsed.lastPlayedAt === 'string'
          ? parsed.lastPlayedAt
          : parsed.startedAt,
    };
  } catch {
    return null;
  }
}

export function createNewMyrenthiaSave(): MyrenthiaSaveData {
  const now = new Date().toISOString();
  const data: MyrenthiaSaveData = {
    version: 1,
    day: 1,
    season: 'Spring',
    startedAt: now,
    lastPlayedAt: now,
  };
  writeMyrenthiaSave(data);
  return data;
}

export function touchMyrenthiaSave(existing: MyrenthiaSaveData): MyrenthiaSaveData {
  const updated: MyrenthiaSaveData = {
    ...existing,
    lastPlayedAt: new Date().toISOString(),
  };
  writeMyrenthiaSave(updated);
  return updated;
}

function writeMyrenthiaSave(data: MyrenthiaSaveData): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode restrictions; session still runs in memory.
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
