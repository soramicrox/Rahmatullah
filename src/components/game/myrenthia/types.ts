export type MyrenthiaScreen =
  | 'boot_loading'
  | 'main_menu'
  | 'world_loading'
  | 'playing';

export type MyrenthiaLaunchMode = 'new' | 'load';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type TimePeriod = 'Dawn' | 'Morning' | 'Afternoon' | 'Dusk' | 'Night';

export type ThreatType = 'none' | 'monsters' | 'invasion';

export type ThreatPhase = 'peace' | 'warning' | 'combat';

export type InteriorId =
  | 'home'
  | 'blacksmith'
  | 'tavern'
  | 'inn'
  | 'hospital'
  | 'market'
  | 'keep';

export type ActiveLandmark =
  | 'none'
  | 'blacksmith'
  | 'tavern'
  | 'inn'
  | 'home'
  | 'hospital'
  | 'market'
  | 'keep'
  | 'noticeboard';

export type MapLocationId =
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

export type WeaponId = 'longbow' | 'crossbow' | 'arbalest';

export interface LoadProgress {
  percent: number;
  completed: number;
  total: number;
  label: string;
  done: boolean;
}

export interface MyrenthiaSaveData {
  version: number;
  /** Elapsed in-game hours (24h = 1 day [30 real mins], 7d = 1 week, 28d = 1 month, 112d = 1 year) */
  totalHours: number;
  day: number;
  season: Season;
  gold: number;
  playerHp?: number;
  selectedWeapon: WeaponId;
  weaponLevels: Record<WeaponId, number>;
  unlockedWeapons: Record<WeaponId, boolean>;
  castleTier: number;
  population: number;
  treasury: number;
  food: number;
  gateHp: number;
  gateMaxHp: number;
  energy: number;
  waveNumber: number;
  wavesWon: number;
  warsWon: number;
  totalKills: number;
  nextMonsterDay: number;
  nextWarYear: number;
  startedAt: string;
  lastPlayedAt: string;
}

export interface MyrenthiaHudSnapshot {
  totalHours: number;
  day: number;
  week: number;
  month: number;
  year: number;
  dayOfMonth: number;
  season: Season;
  hourOfDay: number;
  timePeriod: TimePeriod;
  clockText: string;
  playerHp: number;
  playerMaxHp: number;
  damageFlash: number;
  gateHp: number;
  gateMaxHp: number;
  gold: number;
  selectedWeapon: WeaponId;
  weaponLevels: Record<WeaponId, number>;
  unlockedWeapons: Record<WeaponId, boolean>;
  weaponCooldownRatio: number;
  castleTier: number;
  castleName: string;
  population: number;
  treasury: number;
  food: number;
  garrisonGuards: number;
  festivalName: string | null;
  nextFestivalText: string;
  waveNumber: number;
  wavesWon: number;
  warsWon: number;
  totalKills: number;
  threatPhase: ThreatPhase;
  threatType: ThreatType;
  waveElapsedSec: number;
  waveDurationSec: number;
  waveTotalEnemies: number;
  enemiesRemaining: number;
  activeInterior: InteriorId | null;
  nearDoorBuilding: InteriorId | null;
  nearExitDoor: boolean;
  nearbyLandmark: ActiveLandmark;
  openLandmark: ActiveLandmark;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  activeWaypoint: MapLocationId | null;
  waypointDistance: number;
  sleeping: boolean;
  sleepLabel: string | null;
  respawning: boolean;
  respawnLostGold: number;
  gameOver: boolean;
  banner: string | null;
  webglError: string | null;
  paused: boolean;
  introPhase: 'intro' | 'transition' | 'gameplay';
}

export interface MenuAssets {
  bootBgUrl: string;
  menuBgUrl: string;
  fogCanvas: HTMLCanvasElement;
  glowCanvas: HTMLCanvasElement;
  saveData: MyrenthiaSaveData | null;
}

export interface WorldTextureCache {
  stoneGrain: HTMLCanvasElement;
  fogVeil: HTMLCanvasElement;
  soilNoise: HTMLCanvasElement;
}

export interface WorldAssets {
  mode: MyrenthiaLaunchMode;
  worldBgUrl: string;
  textures: WorldTextureCache;
  audioReady: boolean;
  saveData: MyrenthiaSaveData;
  loadedAssetCount: number;
}
