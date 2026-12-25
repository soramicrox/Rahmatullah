import {
  TRAIL_MISSIONS,
  type AiLordId,
  type BuildingType,
  type CommandStance,
  type ExtremeTrailProgress,
  type FactionId,
  type GameSpeed,
  type GraphicsQuality,
  type LocalGameStats,
  type MapId,
  type PlayMode,
  type PlayerSlotConfig,
  type RationLevelId,
  type Resources,
  type SkirmishConfig,
  type TaxRateId,
  type UnitType,
  type WeaponStock,
} from './isoData';
import type {WorkerCarryType} from './IsoSpriteAtlas';
import type {BannerSymbolId} from './MedievalUI';

export interface GameOptions {
  brightness: number; // 50..130 (%)
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  defaultSpeed: GameSpeed;
  graphicsQuality: GraphicsQuality;
  fullscreen: boolean;
  vsync: boolean;
  showTutorials: boolean;
}

export interface CommanderProfile {
  id: string;
  name: string;
  portraitId: 'player' | AiLordId;
  shieldColorHex: string;
  bannerId?: BannerSymbolId;
  bannerColorHex?: string;
  createdAt: number;
  stats: LocalGameStats;
  trailProgress: ExtremeTrailProgress;
  options: GameOptions;
}

export interface SerializedSlotState {
  config: PlayerSlotConfig;
  name: string;
  team: number;
  primaryHex: string;
  secondaryHex: string;
  bannerHex: string;
  isHuman: boolean;
  lordId: AiLordId | null;
  keepCol: number;
  keepRow: number;
  keepHp: number;
  keepMaxHp: number;
  alive: boolean;
  resources: Resources;
  aiBuildTimer: number;
  aiTrainTimer: number;
  aiAttackTimer: number;
  aiWallRingBuilt: number;
  aiPhase: number;
}

export interface SerializedBuilding {
  id: number;
  slotIndex: number;
  team: number;
  type: BuildingType;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
}

export interface SerializedOutpost {
  id: number;
  col: number;
  row: number;
  ownerSlot: number | null;
  team: number;
  hp: number;
  maxHp: number;
  spawnTimer: number;
  spawnInterval: number;
}

export interface SerializedWorker {
  id: number;
  slotIndex: number;
  buildingId: number;
  workCol: number;
  workRow: number;
  outputType:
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
  yieldAmount: number;
  col: number;
  row: number;
  targetCol: number;
  targetRow: number;
  state: 'to_work' | 'gathering' | 'to_depot' | 'to_stockpile' | 'crafting';
  carry: WorkerCarryType;
  timer: number;
  bob: number;
  hasRaw?: boolean;
}

export interface SerializedUnit {
  id: number;
  slotIndex: number;
  team: number;
  type: UnitType;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  damage: number;
  range: number;
  speed: number;
  attackCooldown: number;
  attackTimer: number;
  bob: number;
  selected: boolean;
  orderCol: number | null;
  orderRow: number | null;
  focusTargetType: 'unit' | 'building' | 'outpost' | 'keep' | null;
  focusTargetId: number | null;
  garrisonBuildingId: number | null;
  elevationPx: number;
}

export interface SerializedMatchState {
  nextEntityId: number;
  elapsedTime: number;
  humanSlotIndex: number;
  slots: SerializedSlotState[];
  buildings: SerializedBuilding[];
  outposts: SerializedOutpost[];
  workers: SerializedWorker[];
  units: SerializedUnit[];
  weapons: WeaponStock;
  appleStock: number;
  breadStock: number;
  taxRate: TaxRateId;
  rationLevel: RationLevelId;
  popularity: number;
  popularityTarget: number;
  populationUsed: number;
  populationCap: number;
  stance: CommandStance;
  powerCharge: number;
  peaceTimeRemaining: number;
  trainingQueue: Array<{type: UnitType; remaining: number; total: number}>;
  buildingsConstructed: number;
  unitsTrained: number;
  enemiesDefeated: number;
  outpostsCaptured: number;
  camX: number;
  camY: number;
  zoom: number;
  gameSpeed: GameSpeed;
}

export interface SavedBattleRecord {
  id: string;
  profileId: string;
  title: string;
  mapId: MapId;
  mapName: string;
  playMode: PlayMode;
  trailMissionId?: number;
  savedAt: number;
  elapsedSeconds: number;
  gold: number;
  unitCount: number;
  config: SkirmishConfig;
  state: SerializedMatchState;
}

interface ProfilesStoreV1 {
  activeProfileId: string | null;
  profiles: CommanderProfile[];
}

const PROFILES_STORAGE_KEY = 'empire_of_crowns_profiles_v1';
const SAVES_STORAGE_PREFIX = 'empire_of_crowns_saves_v1_';
const MAX_SAVES_PER_PROFILE = 8;

export const SHIELD_COLOR_OPTIONS: readonly string[] = [
  '#F5A623', // Royal Gold
  '#3B82F6', // Cobalt Steel
  '#22C55E', // Emerald Oasis
  '#EF4444', // Crimson Siege
  '#A855F7', // Imperial Violet
  '#14B8A6', // Desert Teal
];

export const PORTRAIT_OPTIONS: ReadonlyArray<{id: 'player' | AiLordId; label: string}> = [
  {id: 'player', label: 'Royal Crown'},
  {id: 'emir_tariq', label: 'Emir'},
  {id: 'lord_vane', label: 'Iron Helm'},
  {id: 'lady_valeria', label: 'Paladin'},
  {id: 'kaelen_mason', label: 'Architect'},
  {id: 'the_jackal', label: 'Nomad'},
  {id: 'malakor', label: 'Warlord'},
];

export const DEFAULT_GAME_OPTIONS: GameOptions = {
  brightness: 100,
  masterVolume: 0.8,
  musicVolume: 0.7,
  sfxVolume: 0.8,
  defaultSpeed: 1,
  graphicsQuality: 'high',
  fullscreen: true,
  vsync: true,
  showTutorials: false,
};

function makeEmptyStats(): LocalGameStats {
  return {
    matchesWon: 0,
    matchesPlayed: 0,
    fastestVictorySeconds: null,
    winsByFaction: {},
  };
}

function makeDefaultTrailProgress(): ExtremeTrailProgress {
  return {
    unlockedMission: 1,
    completedMissions: [],
    skipTokens: 2,
  };
}

export function loadProfilesStore(): ProfilesStoreV1 {
  if (typeof window === 'undefined') {
    return {activeProfileId: null, profiles: []};
  }
  try {
    const raw = window.localStorage.getItem(PROFILES_STORAGE_KEY);
    if (!raw) return {activeProfileId: null, profiles: []};
    const parsed = JSON.parse(raw) as Partial<ProfilesStoreV1>;
    const profiles = Array.isArray(parsed.profiles)
      ? parsed.profiles
          .filter((p): p is CommanderProfile => Boolean(p && typeof p.id === 'string' && typeof p.name === 'string'))
          .map((p) => ({
            ...p,
            stats: p.stats ?? makeEmptyStats(),
            trailProgress: {
              unlockedMission: Math.min(
                TRAIL_MISSIONS.length,
                Math.max(1, p.trailProgress?.unlockedMission ?? 1),
              ),
              completedMissions: Array.isArray(p.trailProgress?.completedMissions)
                ? p.trailProgress.completedMissions
                : [],
              skipTokens: Math.max(0, p.trailProgress?.skipTokens ?? 2),
            },
            options: {
              brightness:
                typeof p.options?.brightness === 'number'
                  ? Math.max(50, Math.min(130, p.options.brightness))
                  : DEFAULT_GAME_OPTIONS.brightness,
              masterVolume:
                typeof p.options?.masterVolume === 'number'
                  ? Math.max(0, Math.min(1, p.options.masterVolume))
                  : DEFAULT_GAME_OPTIONS.masterVolume,
              musicVolume:
                typeof p.options?.musicVolume === 'number'
                  ? Math.max(0, Math.min(1, p.options.musicVolume))
                  : DEFAULT_GAME_OPTIONS.musicVolume,
              sfxVolume:
                typeof p.options?.sfxVolume === 'number'
                  ? Math.max(0, Math.min(1, p.options.sfxVolume))
                  : DEFAULT_GAME_OPTIONS.sfxVolume,
              defaultSpeed:
                p.options?.defaultSpeed === 0.5 ||
                p.options?.defaultSpeed === 1 ||
                p.options?.defaultSpeed === 1.5 ||
                p.options?.defaultSpeed === 2
                  ? p.options.defaultSpeed
                  : DEFAULT_GAME_OPTIONS.defaultSpeed,
              graphicsQuality:
                p.options?.graphicsQuality === 'low' ||
                p.options?.graphicsQuality === 'medium' ||
                p.options?.graphicsQuality === 'high'
                  ? p.options.graphicsQuality
                  : DEFAULT_GAME_OPTIONS.graphicsQuality,
              fullscreen:
                typeof p.options?.fullscreen === 'boolean'
                  ? p.options.fullscreen
                  : DEFAULT_GAME_OPTIONS.fullscreen,
              vsync:
                typeof p.options?.vsync === 'boolean'
                  ? p.options.vsync
                  : DEFAULT_GAME_OPTIONS.vsync,
              showTutorials:
                typeof p.options?.showTutorials === 'boolean'
                  ? p.options.showTutorials
                  : DEFAULT_GAME_OPTIONS.showTutorials,
            },
          }))
      : [];
    const activeValid =
      parsed.activeProfileId && profiles.some((p) => p.id === parsed.activeProfileId)
        ? parsed.activeProfileId
        : profiles[0]?.id ?? null;
    return {activeProfileId: activeValid, profiles};
  } catch {
    return {activeProfileId: null, profiles: []};
  }
}

function saveProfilesStore(store: ProfilesStoreV1): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

export function createCommanderProfile(
  name: string,
  portraitId: 'player' | AiLordId,
  shieldColorHex: string,
  bannerId?: BannerSymbolId,
  bannerColorHex?: string,
): {store: ProfilesStoreV1; profile: CommanderProfile} {
  const store = loadProfilesStore();
  const cleanName = name.trim().slice(0, 22) || 'Commander';
  const profile: CommanderProfile = {
    id: `cmd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    portraitId,
    shieldColorHex,
    bannerId: bannerId ?? 'crown',
    bannerColorHex: bannerColorHex ?? shieldColorHex,
    createdAt: Date.now(),
    stats: makeEmptyStats(),
    trailProgress: makeDefaultTrailProgress(),
    options: {...DEFAULT_GAME_OPTIONS},
  };
  const next: ProfilesStoreV1 = {
    activeProfileId: profile.id,
    profiles: [...store.profiles, profile],
  };
  saveProfilesStore(next);
  return {store: next, profile};
}

export function setActiveProfile(profileId: string): ProfilesStoreV1 {
  const store = loadProfilesStore();
  if (!store.profiles.some((p) => p.id === profileId)) return store;
  const next: ProfilesStoreV1 = {...store, activeProfileId: profileId};
  saveProfilesStore(next);
  return next;
}

export function updateProfileIdentity(
  profileId: string,
  patch: {
    name?: string;
    portraitId?: 'player' | AiLordId;
    shieldColorHex?: string;
    bannerId?: BannerSymbolId;
    bannerColorHex?: string;
  },
): ProfilesStoreV1 {
  const store = loadProfilesStore();
  const next: ProfilesStoreV1 = {
    ...store,
    profiles: store.profiles.map((p) =>
      p.id === profileId
        ? {
            ...p,
            name: patch.name !== undefined ? patch.name.trim().slice(0, 22) || p.name : p.name,
            portraitId: patch.portraitId ?? p.portraitId,
            shieldColorHex: patch.shieldColorHex ?? p.shieldColorHex,
            bannerId: patch.bannerId ?? p.bannerId,
            bannerColorHex: patch.bannerColorHex ?? p.bannerColorHex,
          }
        : p,
    ),
  };
  saveProfilesStore(next);
  return next;
}

export function updateProfileOptions(
  profileId: string,
  patch: Partial<GameOptions>,
): ProfilesStoreV1 {
  const store = loadProfilesStore();
  const next: ProfilesStoreV1 = {
    ...store,
    profiles: store.profiles.map((p) =>
      p.id === profileId
        ? {
            ...p,
            options: {...p.options, ...patch},
          }
        : p,
    ),
  };
  saveProfilesStore(next);
  return next;
}

export function deleteCommanderProfile(profileId: string): ProfilesStoreV1 {
  const store = loadProfilesStore();
  const remaining = store.profiles.filter((p) => p.id !== profileId);
  const nextActive =
    store.activeProfileId === profileId ? (remaining[0]?.id ?? null) : store.activeProfileId;
  const next: ProfilesStoreV1 = {activeProfileId: nextActive, profiles: remaining};
  saveProfilesStore(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(`${SAVES_STORAGE_PREFIX}${profileId}`);
    } catch {
      // ignore
    }
  }
  return next;
}

export function recordProfileMatchResult(
  profileId: string,
  factionId: FactionId,
  victory: boolean,
  elapsedSeconds: number,
  trailMissionId?: number,
): ProfilesStoreV1 {
  const store = loadProfilesStore();
  const next: ProfilesStoreV1 = {
    ...store,
    profiles: store.profiles.map((p) => {
      if (p.id !== profileId) return p;
      const stats: LocalGameStats = {
        matchesWon: p.stats.matchesWon + (victory ? 1 : 0),
        matchesPlayed: p.stats.matchesPlayed + 1,
        fastestVictorySeconds: p.stats.fastestVictorySeconds,
        winsByFaction: {...p.stats.winsByFaction},
      };
      if (victory) {
        const sec = Math.max(1, Math.round(elapsedSeconds));
        if (stats.fastestVictorySeconds === null || sec < stats.fastestVictorySeconds) {
          stats.fastestVictorySeconds = sec;
        }
        stats.winsByFaction[factionId] = (stats.winsByFaction[factionId] ?? 0) + 1;
      }
      let trailProgress = p.trailProgress;
      if (victory && trailMissionId) {
        const done = new Set(p.trailProgress.completedMissions);
        done.add(trailMissionId);
        trailProgress = {
          unlockedMission: Math.min(
            TRAIL_MISSIONS.length,
            Math.max(p.trailProgress.unlockedMission, trailMissionId + 1),
          ),
          completedMissions: Array.from(done).sort((a, b) => a - b),
          skipTokens: p.trailProgress.skipTokens,
        };
      }
      return {...p, stats, trailProgress};
    }),
  };
  saveProfilesStore(next);
  return next;
}

export function consumeProfileSkipToken(profileId: string, missionId: number): ProfilesStoreV1 {
  const store = loadProfilesStore();
  const next: ProfilesStoreV1 = {
    ...store,
    profiles: store.profiles.map((p) => {
      if (p.id !== profileId) return p;
      if (p.trailProgress.skipTokens <= 0 || missionId > p.trailProgress.unlockedMission) {
        return p;
      }
      return {
        ...p,
        trailProgress: {
          ...p.trailProgress,
          unlockedMission: Math.min(
            TRAIL_MISSIONS.length,
            Math.max(p.trailProgress.unlockedMission, missionId + 1),
          ),
          skipTokens: Math.max(0, p.trailProgress.skipTokens - 1),
        },
      };
    }),
  };
  saveProfilesStore(next);
  return next;
}

export function loadProfileSaves(profileId: string): SavedBattleRecord[] {
  if (typeof window === 'undefined' || !profileId) return [];
  try {
    const raw = window.localStorage.getItem(`${SAVES_STORAGE_PREFIX}${profileId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedBattleRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveBattleForProfile(record: SavedBattleRecord): SavedBattleRecord[] {
  const existing = loadProfileSaves(record.profileId);
  const next = [record, ...existing].slice(0, MAX_SAVES_PER_PROFILE);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${SAVES_STORAGE_PREFIX}${record.profileId}`, JSON.stringify(next));
    } catch {
      // If quota exceeded, drop oldest save and retry once
      try {
        const trimmed = [record, ...existing].slice(0, 3);
        window.localStorage.setItem(
          `${SAVES_STORAGE_PREFIX}${record.profileId}`,
          JSON.stringify(trimmed),
        );
        return trimmed;
      } catch {
        return existing;
      }
    }
  }
  return next;
}

export function deleteSavedBattle(profileId: string, saveId: string): SavedBattleRecord[] {
  const next = loadProfileSaves(profileId).filter((s) => s.id !== saveId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${SAVES_STORAGE_PREFIX}${profileId}`, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
