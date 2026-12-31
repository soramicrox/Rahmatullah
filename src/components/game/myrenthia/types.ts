export type MyrenthiaScreen =
  | 'boot_loading'
  | 'main_menu'
  | 'world_loading'
  | 'playing';

export type MyrenthiaLaunchMode = 'new' | 'load';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type TimePeriod = 'Dawn' | 'Morning' | 'Afternoon' | 'Dusk' | 'Night';

export type ThreatType = 'none' | 'monsters' | 'invasion';

export type ThreatPhase = 'peace' | 'warning' | 'combat' | 'victory';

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
  | 'noticeboard'
  | 'guard';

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

export type WeaponId = 'longbow' | 'crossbow' | 'arbalest' | 'ballista';

export type RivalKingdomId = 'ironvale' | 'frostpeak' | 'sunspire' | 'blackthorn';

export type RivalRelationStatus = 'truce' | 'tense' | 'hostile' | 'war';

export interface RivalKingdomState {
  id: RivalKingdomId;
  /** -100 (all-out war) to +100 (friendly truce) */
  relation: number;
  status: RivalRelationStatus;
  strength: number;
  warsFought: number;
  winsAgainst: number;
}

export interface LoadProgress {
  percent: number;
  completed: number;
  total: number;
  label: string;
  done: boolean;
}

export interface MyrenthiaSaveData {
  version: number;
  /** Elapsed in-game hours (24h = 1 day [10 real mins], 7d = 1 week, 28d = 1 month, 112d = 1 year) */
  totalHours: number;
  day: number;
  season: Season;
  gold: number;
  playerHp?: number;
  armorLevel?: number;
  quiverLevel?: number;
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
  rivalKingdoms?: Record<RivalKingdomId, RivalKingdomState>;
  activeRivalId?: RivalKingdomId | null;
  startedAt: string;
  lastPlayedAt: string;
}

export interface AmbientBark {
  id: number;
  speaker: string;
  text: string;
}

export type EnemyArchetypeId =
  | 'kroco'
  | 'climber'
  | 'ranged'
  | 'flier'
  | 'brute'
  | 'hulker'
  | 'boss'
  | 'rival_soldier'
  | 'rival_knight';

export type EnemyBehaviorState =
  | 'approaching'
  | 'climbing'
  | 'telegraphing'
  | 'attacking'
  | 'staggered';

export type WeatherState = 'clear' | 'mist' | 'rain';

export type WaveMutatorId =
  | 'none'
  | 'blood_dusk'
  | 'iron_convoy'
  | 'swarm_tide'
  | 'high_gale';

export interface VictorySummary {
  threatType: ThreatType;
  rivalName: string | null;
  waveNumber: number;
  bonusGold: number;
  bossBonusGold?: number;
  realmBonus: number;
  dayAdvanced: number;
  tierExpanded: number | null;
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
  armorLevel: number;
  damageFlash: number;
  gateHp: number;
  gateMaxHp: number;
  gold: number;
  selectedWeapon: WeaponId;
  weaponLevels: Record<WeaponId, number>;
  unlockedWeapons: Record<WeaponId, boolean>;
  weaponCooldownRatio: number;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  quiverLevel: number;
  castleTier: number;
  castleName: string;
  nextTierName: string | null;
  nextTierTreasuryCost: number | null;
  nextTierFoodReq: number | null;
  boundsHalfW: number;
  boundsMinZ: number;
  population: number;
  citizensVisible: number;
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
  activeRivalId: RivalKingdomId | null;
  activeRivalName: string | null;
  rivalKingdoms: Record<RivalKingdomId, RivalKingdomState>;
  waveElapsedSec: number;
  waveDurationSec: number;
  waveTotalEnemies: number;
  enemiesRemaining: number;
  activeInterior: InteriorId | null;
  nearDoorBuilding: InteriorId | null;
  nearExitDoor: boolean;
  nearbyLandmark: ActiveLandmark;
  openLandmark: ActiveLandmark;
  dialogueSpeaker: string | null;
  dialogueLine: string | null;
  dialogueIndex: number;
  dialogueTotal: number;
  activeBark: AmbientBark | null;
  barksMuted: boolean;
  victorySummary: VictorySummary | null;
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
  inventoryOpen: boolean;
  inventoryAllowed: boolean;
  inventoryLockReason: string;
  autoSaveEnabled: boolean;
  weather: WeatherState;
  weatherOverride: WeatherState | null;
  oilCooldownRemaining: number;
  oilCooldownMax: number;
  activeTurrets: number;
  activeMutatorId: WaveMutatorId;
  activeMutatorName: string;
  activeMutatorDesc: string;
  mutatorOverride: WaveMutatorId | null;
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
