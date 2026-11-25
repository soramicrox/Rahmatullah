export type BodyKind =
  | 'sun'
  | 'planet'
  | 'dwarf'
  | 'moon'
  | 'asteroid'
  | 'blackhole'
  | 'rocket';

export type PlanetTextureKind =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'jupiter'
  | 'io'
  | 'europa'
  | 'saturn'
  | 'titan'
  | 'uranus'
  | 'neptune'
  | 'pluto'
  | 'ice'
  | 'rock'
  | 'custom'
  | 'blackhole'
  | 'rocket';

export interface TrailPoint {
  x: number;
  y: number;
  z: number;
}

export type RocketVariant = 'explorer' | 'small_destroyer' | 'nuclear';

export interface CelestialBody {
  id: string;
  name: string;
  kind: BodyKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** For moons: orbital position & velocity relative to parentId */
  parentId?: string;
  localGm?: number;
  relX?: number;
  relY?: number;
  relZ?: number;
  relVx?: number;
  relVy?: number;
  relVz?: number;
  mass: number;
  baseMass: number;
  radius: number;
  baseRadius: number;
  diameterKm: number;
  baseDiameterKm: number;
  temperatureC: number;
  baseTemperatureC: number;
  gravityMs2: number;
  baseGravityMs2: number;
  rotationPeriodHours: number;
  rotationRate: number;
  color: string;
  glowColor: string;
  textureKind: PlanetTextureKind;
  hasRings?: boolean;
  axialTiltRad: number;
  trail: TrailPoint[];
  /** True when spawned or altered by user (mass, velocity, explosion) */
  userPerturbed?: boolean;
  /** Rocket launcher variant when kind === 'rocket' */
  rocketVariant?: RocketVariant;
  /** Planetary structural integrity (100 = Sehat, <=55 = Retak, 0 = Hancur) */
  hp?: number;
  maxHp?: number;
  rocketHits?: number;
  /** Detailed visual & structural damage metrics */
  crackPct?: number;
  slicePct?: number;
  holeCount?: number;
  damagedRegions?: string[];
  damageSummaryText?: string;
  /** Split-in-two planet hemisphere metadata */
  splitHemisphere?: 'pos' | 'neg';
  splitNormal?: {x: number; y: number; z: number};
  isSplit?: boolean;
  /** Physical radiative & interior metadata for live Universe Sandbox calculations */
  albedo?: number;
  greenhouseK?: number;
  starTempK?: number;
  starRadiusSolar?: number;
  pressureAtm?: number;
  surfaceTypeLabel?: string;
  composition?: {
    corePct: number;
    mantlePct: number;
    crustPct: number;
    atmoPct: number;
  };
  hasCutaway?: boolean;
  /** Incoming impactor metadata for Tabrak Meteor / Tabrak Planet */
  isIncomingImpactor?: boolean;
  meteorKind?: MeteorKind;
  meteorSize?: MeteorSize;
  impactorCollisionMode?: CollisionMode;
  impactTargetId?: string;
  impactLocalOffset?: {x: number; y: number; z: number};
  impactTargetPoint?: {x: number; y: number; z: number};
  /** Tap-to-target rocket destination (empty space point or tracked body) */
  rocketTargetPoint?: {x: number; y: number; z: number};
  rocketTargetBodyId?: string;
  rocketTargetLocalOffset?: {x: number; y: number; z: number};
  rocketFlightDurationSec?: number;
  rocketFlightElapsedSec?: number;
  rocketPrevTargetPos?: {x: number; y: number; z: number};
  rocketSpeedSim?: number;
  lastRocketHitInfo?: string;
  /** Real astronomical metadata for Black Holes & merged remnants */
  realMassSolar?: number;
  realMassSolarLabel?: string;
  schwarzschildLabel?: string;
  distanceEarthLabel?: string;
  astronomicalDesc?: string;
  tintHotHex?: string;
  tintOuterHex?: string;
  accretionIntensity?: number;
}

export type MeteorKind = 'stone' | 'iron' | 'ice' | 'comet';
export type MeteorSize = 'small' | 'medium' | 'large' | 'giant';
export type ImpactSpeedPreset = 'slow' | 'medium' | 'fast';

export type RockyPlanetPresetId = 'mars_small' | 'earth_medium' | 'super_earth';
export type GasPlanetPresetId = 'neptune_small' | 'jupiter_large' | 'super_jupiter';
export type StarPresetId = 'red_dwarf' | 'sun_gtype' | 'blue_giant';
export type BlackHolePresetId =
  | 'cygnus_x1'
  | 'sgr_a'
  | 'm87'
  | 'ton_618'
  | 'phoenix_a';
export type MoonPresetId = 'small_moon' | 'earth_moon' | 'large_moon';
export type AsteroidPresetId = 'small_ast' | 'medium_ast' | 'large_ast';
export type ToolPowerLevel = 'low' | 'medium' | 'high';

export interface SpawnPresetSpec<TId extends string = string> {
  id: TId;
  label: string;
  shortLabel: string;
  badge: string;
  massEarth: number;
  radius: number;
  diameterKm: number;
  temperatureC: number;
  gravityMs2: number;
  color: string;
  glowColor: string;
  textureKind: PlanetTextureKind;
  hasRings?: boolean;
  starTempK?: number;
  starRadiusSolar?: number;
  rotationPeriodHours?: number;
  albedo?: number;
  pressureAtm?: number;
  realMassSolar?: number;
  realMassSolarLabel?: string;
  schwarzschildLabel?: string;
  distanceEarthLabel?: string;
  astronomicalDesc?: string;
  tintHotHex?: string;
  tintOuterHex?: string;
  accretionIntensity?: number;
}

export const ROCKY_PLANET_PRESETS: SpawnPresetSpec<RockyPlanetPresetId>[] = [
  {
    id: 'mars_small',
    label: 'Kecil (seperti Mars)',
    shortLabel: 'Kecil · Mars',
    badge: '0,11 M⊕ · Ø 6.780 km',
    massEarth: 0.107,
    radius: 3.7,
    diameterKm: 6779,
    temperatureC: -55,
    gravityMs2: 3.72,
    color: '#f87171',
    glowColor: '#fb7185',
    textureKind: 'mars',
    rotationPeriodHours: 24.6,
    albedo: 0.25,
    pressureAtm: 0.01,
  },
  {
    id: 'earth_medium',
    label: 'Sedang (seukuran Bumi)',
    shortLabel: 'Sedang · Bumi',
    badge: '1,0 M⊕ · Ø 12.742 km',
    massEarth: 1.0,
    radius: 5.0,
    diameterKm: 12742,
    temperatureC: 15,
    gravityMs2: 9.81,
    color: '#38bdf8',
    glowColor: '#60a5fa',
    textureKind: 'earth',
    rotationPeriodHours: 23.9,
    albedo: 0.3,
    pressureAtm: 1.0,
  },
  {
    id: 'super_earth',
    label: 'Besar (Super-Earth)',
    shortLabel: 'Besar · Super-Earth',
    badge: '5,5 M⊕ · Ø 21.800 km',
    massEarth: 5.5,
    radius: 7.4,
    diameterKm: 21800,
    temperatureC: 42,
    gravityMs2: 18.4,
    color: '#a78bfa',
    glowColor: '#c4b5fd',
    textureKind: 'custom',
    rotationPeriodHours: 18.2,
    albedo: 0.28,
    pressureAtm: 2.8,
  },
];

export const GAS_PLANET_PRESETS: SpawnPresetSpec<GasPlanetPresetId>[] = [
  {
    id: 'neptune_small',
    label: 'Gas Kecil (Neptunus)',
    shortLabel: 'Kecil · Neptunus',
    badge: '17 M⊕ · Ø 49.500 km',
    massEarth: 17.1,
    radius: 7.0,
    diameterKm: 49500,
    temperatureC: -195,
    gravityMs2: 11.15,
    color: '#60a5fa',
    glowColor: '#93c5fd',
    textureKind: 'neptune',
    rotationPeriodHours: 16.1,
    albedo: 0.44,
    pressureAtm: 1000,
  },
  {
    id: 'jupiter_large',
    label: 'Gas Besar (Jupiter)',
    shortLabel: 'Besar · Jupiter',
    badge: '318 M⊕ · Ø 140.000 km',
    massEarth: 317.8,
    radius: 11.4,
    diameterKm: 139820,
    temperatureC: -110,
    gravityMs2: 24.79,
    color: '#f59e0b',
    glowColor: '#fbbf24',
    textureKind: 'jupiter',
    rotationPeriodHours: 9.9,
    albedo: 0.54,
    pressureAtm: 1000,
  },
  {
    id: 'super_jupiter',
    label: 'Super-Jupiter Bercincin',
    shortLabel: 'Super-Jupiter',
    badge: '1.500 M⊕ · Ø 168.000 km',
    massEarth: 1500,
    radius: 14.4,
    diameterKm: 168000,
    temperatureC: 185,
    gravityMs2: 84.5,
    color: '#e6c28b',
    glowColor: '#fde68a',
    textureKind: 'saturn',
    hasRings: true,
    rotationPeriodHours: 7.4,
    albedo: 0.46,
    pressureAtm: 1000,
  },
];

export const STAR_PRESETS: SpawnPresetSpec<StarPresetId>[] = [
  {
    id: 'red_dwarf',
    label: 'Katai Merah (0,25 M☉)',
    shortLabel: 'Katai Merah',
    badge: '0,25 M☉ · 3.200 K',
    massEarth: 0.25 * 332946,
    radius: 11.5,
    diameterKm: 348000,
    temperatureC: 2927,
    gravityMs2: 680,
    color: '#ef4444',
    glowColor: '#fb7185',
    textureKind: 'sun',
    starTempK: 3200,
    starRadiusSolar: 0.25,
    rotationPeriodHours: 780,
  },
  {
    id: 'sun_gtype',
    label: 'Bintang G-Type / Matahari (1 M☉)',
    shortLabel: 'Matahari (1 M☉)',
    badge: '1,00 M☉ · 5.778 K',
    massEarth: 332946,
    radius: 18.0,
    diameterKm: 1392700,
    temperatureC: 5505,
    gravityMs2: 274,
    color: '#fbbf24',
    glowColor: '#f59e0b',
    textureKind: 'sun',
    starTempK: 5778,
    starRadiusSolar: 1.0,
    rotationPeriodHours: 609,
  },
  {
    id: 'blue_giant',
    label: 'Raksasa Biru (4,5 M☉)',
    shortLabel: 'Raksasa Biru',
    badge: '4,50 M☉ · 18.500 K',
    massEarth: 4.5 * 332946,
    radius: 25.0,
    diameterKm: 3900000,
    temperatureC: 18227,
    gravityMs2: 158,
    color: '#60a5fa',
    glowColor: '#93c5fd',
    textureKind: 'sun',
    starTempK: 18500,
    starRadiusSolar: 2.8,
    rotationPeriodHours: 140,
  },
];

export function formatRealSolarMassLabel(massSolar: number): string {
  if (massSolar >= 1e9) {
    return `${(massSolar / 1e9).toFixed(1).replace('.', ',')} miliar M☉`;
  }
  if (massSolar >= 1e6) {
    return `${(massSolar / 1e6).toFixed(1).replace('.', ',')} juta M☉`;
  }
  if (massSolar >= 1000) {
    return `${Math.round(massSolar).toLocaleString('id-ID')} M☉`;
  }
  return `${massSolar.toFixed(1).replace('.', ',')} M☉`;
}

export function formatSchwarzschildFromSolarMass(massSolar: number): string {
  const rsKm = massSolar * 2.95325;
  if (rsKm >= 1.496e8 * 0.05) {
    const au = rsKm / 1.496e8;
    const fmt = au >= 100 ? Math.round(au).toLocaleString('id-ID') : au.toFixed(2).replace('.', ',');
    return `~${fmt} AU (${formatSci(rsKm, 1)} km)`;
  }
  if (rsKm >= 1e6) {
    return `~${(rsKm / 1e6).toFixed(1).replace('.', ',')} juta km`;
  }
  return `~${Math.round(rsKm).toLocaleString('id-ID')} km`;
}

export const BLACK_HOLE_PRESETS: SpawnPresetSpec<BlackHolePresetId>[] = [
  {
    id: 'cygnus_x1',
    label: 'Cygnus X-1 (Stellar BH)',
    shortLabel: 'Cygnus X-1',
    badge: '21,2 M☉ · Rs ~63 km',
    massEarth: 45 * 332946,
    radius: 4.8,
    diameterKm: 126,
    temperatureC: -273,
    gravityMs2: 99999,
    color: '#050507',
    glowColor: '#38bdf8',
    textureKind: 'blackhole',
    rotationPeriodHours: 0.1,
    realMassSolar: 21.2,
    realMassSolarLabel: '21,2 M☉',
    schwarzschildLabel: '~63 km (Ø ~126 km)',
    distanceEarthLabel: '~7.200 tahun cahaya',
    astronomicalDesc: 'Lubang hitam bermassa bintang paling terkenal di rasi Cygnus yang menyedot angin bintang pendampingnya.',
    tintHotHex: '#e0f2fe',
    tintOuterHex: '#38bdf8',
    accretionIntensity: 0.95,
  },
  {
    id: 'sgr_a',
    label: 'Sagittarius A* (Pusat Bima Sakti)',
    shortLabel: 'Sagittarius A*',
    badge: '4,3 juta M☉ · Rs ~0,085 AU',
    massEarth: 120 * 332946,
    radius: 9.2,
    diameterKm: 25400000,
    temperatureC: -273,
    gravityMs2: 99999,
    color: '#050507',
    glowColor: '#fb923c',
    textureKind: 'blackhole',
    rotationPeriodHours: 0.1,
    realMassSolar: 4.3e6,
    realMassSolarLabel: '4,3 juta M☉',
    schwarzschildLabel: '~12,7 juta km (~0,085 AU)',
    distanceEarthLabel: '~26.670 tahun cahaya',
    astronomicalDesc: 'Lubang hitam supermasif di pusat Galaksi Bima Sakti yang mengikat orbit ratusan miliar bintang.',
    tintHotHex: '#fef3c7',
    tintOuterHex: '#f97316',
    accretionIntensity: 1.05,
  },
  {
    id: 'm87',
    label: 'M87* (Galaksi Messier 87)',
    shortLabel: 'M87*',
    badge: '6,5 miliar M☉ · Rs ~128 AU',
    massEarth: 320 * 332946,
    radius: 15.5,
    diameterKm: 38400000000,
    temperatureC: -273,
    gravityMs2: 99999,
    color: '#050507',
    glowColor: '#f97316',
    textureKind: 'blackhole',
    rotationPeriodHours: 0.1,
    realMassSolar: 6.5e9,
    realMassSolarLabel: '6,5 miliar M☉',
    schwarzschildLabel: '~19,2 miliar km (~128 AU)',
    distanceEarthLabel: '~53,5 juta tahun cahaya',
    astronomicalDesc: 'Lubang hitam pertama yang berhasil difoto EHT, memancarkan jet plasma relativistik sepanjang ribuan tahun cahaya.',
    tintHotHex: '#ffedd5',
    tintOuterHex: '#ea580c',
    accretionIntensity: 1.28,
  },
  {
    id: 'ton_618',
    label: 'TON 618 (Ultramassive Quasar)',
    shortLabel: 'TON 618',
    badge: '66 miliar M☉ · Rs ~1.300 AU',
    massEarth: 750 * 332946,
    radius: 22.5,
    diameterKm: 390000000000,
    temperatureC: -273,
    gravityMs2: 99999,
    color: '#050507',
    glowColor: '#c084fc',
    textureKind: 'blackhole',
    rotationPeriodHours: 0.1,
    realMassSolar: 6.6e10,
    realMassSolarLabel: '66 miliar M☉',
    schwarzschildLabel: '~195 miliar km (~1.300 AU)',
    distanceEarthLabel: '~10,4 miliar tahun cahaya',
    astronomicalDesc: 'Quasar hiper-terang dengan salah satu lubang hitam terbesar yang diketahui; cakram akresinya lebih terang dari triliunan matahari.',
    tintHotHex: '#fae8ff',
    tintOuterHex: '#a855f7',
    accretionIntensity: 1.75,
  },
  {
    id: 'phoenix_a',
    label: 'Phoenix A* (Terbesar Diketahui)',
    shortLabel: 'Phoenix A*',
    badge: '100 miliar M☉ · Rs ~1.970 AU',
    massEarth: 1250 * 332946,
    radius: 28.5,
    diameterKm: 590000000000,
    temperatureC: -273,
    gravityMs2: 99999,
    color: '#050507',
    glowColor: '#e879f9',
    textureKind: 'blackhole',
    rotationPeriodHours: 0.1,
    realMassSolar: 1.0e11,
    realMassSolarLabel: '100 miliar M☉',
    schwarzschildLabel: '~295 miliar km (~1.970 AU)',
    distanceEarthLabel: '~5,7 miliar tahun cahaya',
    astronomicalDesc: 'Monster kosmik ultramasif di pusat Gugus Galaksi Phoenix dengan cakram akresi paling ekstrem dan terang.',
    tintHotHex: '#ffffff',
    tintOuterHex: '#c084fc',
    accretionIntensity: 2.15,
  },
];

export const MOON_PRESETS: SpawnPresetSpec<MoonPresetId>[] = [
  {
    id: 'small_moon',
    label: 'Bulan Kecil (Phobos+)',
    shortLabel: 'Kecil',
    badge: '0,002 M⊕ · Ø 1.400 km',
    massEarth: 0.002,
    radius: 1.0,
    diameterKm: 1400,
    temperatureC: -65,
    gravityMs2: 0.55,
    color: '#9ca3af',
    glowColor: '#cbd5e1',
    textureKind: 'rock',
    rotationPeriodHours: 140,
  },
  {
    id: 'earth_moon',
    label: 'Bulan Bumi (Standar)',
    shortLabel: 'Sedang · Bulan',
    badge: '0,012 M⊕ · Ø 3.474 km',
    massEarth: 0.0123,
    radius: 1.48,
    diameterKm: 3474,
    temperatureC: -20,
    gravityMs2: 1.62,
    color: '#9e9b95',
    glowColor: '#b8b4ac',
    textureKind: 'moon',
    rotationPeriodHours: 655,
  },
  {
    id: 'large_moon',
    label: 'Bulan Raksasa (Ganymede)',
    shortLabel: 'Besar · Ganymede',
    badge: '0,030 M⊕ · Ø 5.270 km',
    massEarth: 0.03,
    radius: 2.15,
    diameterKm: 5270,
    temperatureC: -155,
    gravityMs2: 1.43,
    color: '#a8a29e',
    glowColor: '#d6d3d1',
    textureKind: 'europa',
    rotationPeriodHours: 171,
  },
];

export const ASTEROID_PRESETS: SpawnPresetSpec<AsteroidPresetId>[] = [
  {
    id: 'small_ast',
    label: 'Asteroid Kecil',
    shortLabel: 'Kecil',
    badge: '0,005 M⊕ · Ø 120 km',
    massEarth: 0.005,
    radius: 1.45,
    diameterKm: 120,
    temperatureC: -140,
    gravityMs2: 0.14,
    color: '#94a3b8',
    glowColor: '#cbd5e1',
    textureKind: 'rock',
    rotationPeriodHours: 5.5,
  },
  {
    id: 'medium_ast',
    label: 'Asteroid Sedang',
    shortLabel: 'Sedang',
    badge: '0,04 M⊕ · Ø 420 km',
    massEarth: 0.04,
    radius: 2.2,
    diameterKm: 420,
    temperatureC: -145,
    gravityMs2: 0.28,
    color: '#9b8d7e',
    glowColor: '#cbd5e1',
    textureKind: 'rock',
    rotationPeriodHours: 7.4,
  },
  {
    id: 'large_ast',
    label: 'Asteroid Besar (Ceres)',
    shortLabel: 'Besar · Ceres',
    badge: '0,16 M⊕ · Ø 950 km',
    massEarth: 0.16,
    radius: 3.1,
    diameterKm: 950,
    temperatureC: -110,
    gravityMs2: 0.48,
    color: '#78716c',
    glowColor: '#d6d3d1',
    textureKind: 'mercury',
    rotationPeriodHours: 9.1,
  },
];

export const TOOL_POWER_LABELS: Record<ToolPowerLevel, {label: string; mult: number}> = {
  low: {label: 'Kecil', mult: 0.45},
  medium: {label: 'Sedang', mult: 1.0},
  high: {label: 'Ekstrem', mult: 2.6},
};

export interface BeltObject {
  id: string;
  name: string;
  belt: 'asteroid' | 'kuiper';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  rotX: number;
  rotY: number;
  diameterKm: number;
  mass: number;
  temperatureC: number;
  gravityMs2: number;
  rotationPeriodHours: number;
  color: string;
  detached: boolean;
}

export interface CometObject {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  color: string;
  tailColor: string;
  /** Anti-solar tail only illuminates when distance to Sun is below this threshold */
  tailActivateDist: number;
  /** Max visual tail length near perihelion */
  maxTailLength: number;
}

export interface DebrisParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  decayRate?: number;
}

export interface Shockwave {
  x: number;
  y: number;
  z: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  isStarburst?: boolean;
  expandSpeed?: number;
  alphaDecay?: number;
}

export interface SimSnapshot {
  simYears: number;
  bodies: CelestialBody[];
  particles: DebrisParticle[];
  shockwaves: Shockwave[];
}

// Real SI Physics Constants
export const G_SI = 6.6743e-11; // N m^2 / kg^2
export const M_EARTH_KG = 5.9722e24;
export const M_SUN_KG = 1.98847e30;
export const R_EARTH_M = 6.371e6;
export const R_SUN_M = 6.9634e8;
export const AU_METERS = 1.495978707e11;

// Real Sun mass in Earth masses (~99.87% of total Solar System mass)
export const SUN_MASS = 332946;
// Scaled G so G * SUN_MASS = 10000 exactly while keeping real planetary mass ratios
export const G_CONST = 10000 / SUN_MASS;
export const SOFTENING_SQ = 0.04;
// Spacious logarithmic/proportional Earth orbital radius (1.00 AU)
export const AU_IN_WORLD_UNITS = 210;

// Earth orbital period in simulation units: T = 2 * pi * sqrt(210^3 / 10000) = ~191.2
export const EARTH_ORBIT_SIM_TIME =
  2 * Math.PI * Math.sqrt(Math.pow(AU_IN_WORLD_UNITS, 3) / (G_CONST * SUN_MASS));

// At 1x speed, Earth takes ~60 real seconds (1 minute) for 1 full orbit; others follow Kepler's 3rd Law (T^2 ~ r^3)
export const YEARS_PER_REAL_SEC_AT_1X = 1 / 60;

export type PresetScenarioId =
  | 'solar'
  | 'trappist-1'
  | 'earth-mars-collision'
  | 'kepler-16';

export type CollisionMode = 'merge' | 'bounce';

export interface BodyPhysicsMetrics {
  distanceAu: number;
  distanceKm: number;
  orbitalVelocityKmS: number;
  circularVelocityKmS: number;
  orbitalPeriodDays: number;
  orbitalPeriodYears: number;
  gravitationalForceN: number;
  escapeVelocityKmS: number;
  surfaceGravityMs2: number;
  surfaceGravityEarthG: number;
  equilibriumTempK: number;
  equilibriumTempC: number;
  surfaceTempK: number;
  surfaceTempC: number;
  habitableZone: boolean;
  habitableReason: string;
  earthLike: boolean;
  earthSimilarityPct: number;
  waterStatus: string;
  typeLabel: string;
  surfaceTypeLabel: string;
  pressureLabel: string;
  composition: {
    corePct: number;
    mantlePct: number;
    crustPct: number;
    atmoPct: number;
  };
  formulas: {
    gravityForce: string;
    orbitalVelocity: string;
    keplerPeriod: string;
    escapeVelocity: string;
    surfaceGravity: string;
    temperature: string;
  };
}

export function formatSci(val: number, digits = 2): string {
  if (!Number.isFinite(val)) return '∞';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 0.01 && abs < 10000) {
    return val.toLocaleString('id-ID', {maximumFractionDigits: digits});
  }
  const exp = Math.floor(Math.log10(abs));
  const mant = val / Math.pow(10, exp);
  return `${mant.toFixed(digits)} × 10^${exp}`;
}

export function computeSimToRealDaysFactor(auWorldUnits: number): number {
  const real1AuSec =
    2 * Math.PI * Math.sqrt(Math.pow(AU_METERS, 3) / (G_SI * M_SUN_KG));
  const sim1AuTime =
    2 * Math.PI * Math.sqrt(Math.pow(auWorldUnits, 3) / (G_CONST * SUN_MASS));
  return real1AuSec / 86400 / sim1AuTime;
}

export function computeSimVelocityToKmS(
  simSpeed: number,
  auWorldUnits: number,
): number {
  const realPerSimDays = computeSimToRealDaysFactor(auWorldUnits);
  const realPerSimSec = realPerSimDays * 86400;
  const kmPerWorldUnit = AU_METERS / 1000 / auWorldUnits;
  return (simSpeed * kmPerWorldUnit) / realPerSimSec;
}

export function computeBodyPhysicsMetrics(
  body: CelestialBody,
  hostStar: CelestialBody | undefined,
  parentBody: CelestialBody | undefined,
  auWorldUnits: number,
  gravityMultiplier: number,
  secondaryStar?: CelestialBody,
): BodyPhysicsMetrics {
  const gEff = G_SI * Math.max(0, gravityMultiplier);
  const mBodyKg = Math.max(1e12, body.mass * M_EARTH_KG);
  const rBodyM = Math.max(500, body.diameterKm * 0.5 * 1000);

  // Use parent body if moon, else host star(s)
  const primaryAttractor =
    body.parentId && parentBody ? parentBody : hostStar;
  const isStar = body.kind === 'sun';
  const isBlackHole = body.kind === 'blackhole';

  const hostMassEarth = primaryAttractor
    ? primaryAttractor.mass + (secondaryStar && !body.parentId ? secondaryStar.mass : 0)
    : SUN_MASS;
  const mHostKg = Math.max(1e15, hostMassEarth * M_EARTH_KG);

  const ax = primaryAttractor ? primaryAttractor.x : 0;
  const ay = primaryAttractor ? primaryAttractor.y : 0;
  const az = primaryAttractor ? primaryAttractor.z : 0;
  const distWorld = isStar
    ? 0
    : Math.max(0.05, Math.hypot(body.x - ax, body.y - ay, body.z - az));

  const distanceAu = body.parentId && parentBody
    ? (Math.hypot(body.x - parentBody.x, body.y - parentBody.y, body.z - parentBody.z) * 384400 / 42.0) / (AU_METERS / 1000)
    : distWorld / Math.max(1, auWorldUnits);

  const distanceKm = body.parentId && parentBody
    ? Math.max(1000, Math.hypot(body.x - parentBody.x, body.y - parentBody.y, body.z - parentBody.z) * (384400 / 42.0))
    : distanceAu * (AU_METERS / 1000);

  const rMeters = Math.max(1e6, distanceKm * 1000);

  // Instantaneous velocity in km/s relative to parent or barycenter/star
  const relVx = primaryAttractor ? body.vx - primaryAttractor.vx : body.vx;
  const relVy = primaryAttractor ? body.vy - primaryAttractor.vy : body.vy;
  const relVz = primaryAttractor ? body.vz - primaryAttractor.vz : body.vz;
  const simRelSpeed = Math.hypot(relVx, relVy, relVz);
  const orbitalVelocityKmS = isStar
    ? computeSimVelocityToKmS(Math.hypot(body.vx, body.vy, body.vz), auWorldUnits)
    : body.parentId && parentBody
      ? (simRelSpeed / Math.max(0.01, Math.sqrt((body.localGm ?? 1150) / Math.max(1, distWorld)))) * 1.022
      : computeSimVelocityToKmS(simRelSpeed, auWorldUnits);

  // 1. Newton's Law of Gravitation: F = G * (m1 * m2) / r^2
  const gravitationalForceN =
    isStar && !secondaryStar
      ? 0
      : (gEff * mHostKg * mBodyKg) / (rMeters * rMeters);

  // 2. Orbital Velocity: v = sqrt(G * M / r)
  const circularVelocityKmS =
    isStar || gEff === 0 ? 0 : Math.sqrt((gEff * mHostKg) / rMeters) / 1000;

  // 3. Kepler's 3rd Law: T^2 = (4 * pi^2 / (G * M)) * r^3
  const periodSec =
    isStar || gEff <= 1e-18
      ? Infinity
      : 2 * Math.PI * Math.sqrt(Math.pow(rMeters, 3) / (gEff * mHostKg));
  const orbitalPeriodDays = periodSec / 86400;
  const orbitalPeriodYears = orbitalPeriodDays / 365.25;

  // 4. Escape Velocity: v_esc = sqrt(2 * G * M / R)
  const escapeVelocityKmS = isBlackHole
    ? 299792
    : Math.sqrt((2 * gEff * mBodyKg) / rBodyM) / 1000;

  // 5. Surface Gravity: g = G * M / R^2
  const surfaceGravityMs2 = isBlackHole
    ? Infinity
    : (gEff * mBodyKg) / (rBodyM * rBodyM);
  const surfaceGravityEarthG = Number.isFinite(surfaceGravityMs2)
    ? surfaceGravityMs2 / 9.80665
    : Infinity;

  // 6. Surface Equilibrium Temperature: T = 278K * sqrt(R_star / (2 * r)) * (1 - albedo)^0.25
  // Normalized cleanly with host star T_star & R_star so changing star size/distance updates T live
  const albedo = body.albedo ?? (body.textureKind === 'ice' ? 0.55 : body.textureKind === 'venus' ? 0.75 : 0.28);
  const starRef = hostStar ?? body;
  const baseStarMass = Math.max(1, starRef.baseMass || SUN_MASS);
  const starMassRatio = Math.max(0.05, starRef.mass / baseStarMass);
  const baseStarRadiusSolar = starRef.starRadiusSolar ?? 1.0;
  const effectiveStarRadiusSolar = baseStarRadiusSolar * Math.pow(starMassRatio, 0.75);
  const baseStarTempK = starRef.starTempK ?? (starRef.temperatureC + 273.15);
  const effectiveStarTempK = Math.max(1800, baseStarTempK * Math.pow(starMassRatio, 0.45));

  const starDistAu = Math.max(
    0.004,
    distWorld / Math.max(1, auWorldUnits),
  );
  const starRadiusMeters = effectiveStarRadiusSolar * R_SUN_M;
  const starDistMeters = starDistAu * AU_METERS;
  // Stefan-Boltzmann radiative equilibrium using exact star radius & distance
  const rawEqK = isStar
    ? effectiveStarTempK
    : isBlackHole
      ? 2.7
      : effectiveStarTempK *
        Math.sqrt(starRadiusMeters / (2 * starDistMeters)) *
        Math.pow(Math.max(0.02, 1 - albedo), 0.25);

  const equilibriumTempK = Number.isFinite(rawEqK) ? rawEqK : 278;
  const equilibriumTempC = equilibriumTempK - 273.15;
  const surfaceTempC = body.temperatureC;
  const surfaceTempK = Math.max(0, surfaceTempC + 273.15);

  // Habitable Zone check (liquid water window 0°C .. 100°C & rock/terrestrial mass)
  const isRockyCandidate =
    body.kind === 'planet' &&
    body.mass >= 0.08 &&
    body.mass <= 10 &&
    body.textureKind !== 'jupiter' &&
    body.textureKind !== 'saturn' &&
    body.textureKind !== 'uranus' &&
    body.textureKind !== 'neptune';

  let habitableZone = false;
  let habitableReason = '';
  if (isStar) {
    habitableReason = 'Bintang plasma bersuhu ribuan Kelvin.';
  } else if (isBlackHole) {
    habitableReason = 'Singularitas gravitasi ekstrem.';
  } else if (!isRockyCandidate) {
    habitableReason =
      body.mass > 10
        ? 'Raksasa gas tanpa permukaan padat.'
        : 'Massa terlalu kecil untuk menahan atmosfer stabil.';
  } else if (surfaceTempC >= -5 && surfaceTempC <= 55) {
    habitableZone = true;
    habitableReason = `Air cair stabil (${Math.round(surfaceTempC)}°C) di zona Goldilocks.`;
  } else if (surfaceTempC < -5) {
    habitableReason = `Terlalu dingin (${Math.round(surfaceTempC)}°C), air membeku total.`;
  } else {
    habitableReason = `Terlalu panas (${Math.round(surfaceTempC)}°C), lautan menguap habis.`;
  }

  // Earth Similarity Index (ESI approximation based on radius, gravity, and temperature)
  let earthSimilarityPct = 0;
  if (!isStar && !isBlackHole && body.kind !== 'rocket') {
    const rEarthRatio = body.diameterKm / 12742;
    const gSim = 1 - Math.abs(surfaceGravityMs2 - 9.81) / (surfaceGravityMs2 + 9.81);
    const rSim = 1 - Math.abs(rEarthRatio - 1) / (rEarthRatio + 1);
    const tSim = 1 - Math.min(1, Math.abs(surfaceTempK - 288) / 288);
    const massSim = 1 - Math.abs(body.mass - 1) / (body.mass + 1);
    const rawEsi = Math.pow(
      Math.max(0.01, rSim) *
        Math.max(0.01, gSim) *
        Math.max(0.01, tSim) *
        Math.max(0.01, massSim),
      0.25,
    );
    earthSimilarityPct =
      body.id === 'earth' && Math.abs(body.mass - 1) < 0.05 && Math.abs(surfaceTempC - 15) < 5
        ? 100
        : Math.max(1, Math.min(99, Math.round(rawEsi * 100)));
  }
  const earthLike = isRockyCandidate && earthSimilarityPct >= 70;

  const waterStatus =
    isStar
      ? 'Plasma Ionisasi'
      : isBlackHole
        ? 'Tidak Berlaku'
        : surfaceTempC > 350
          ? 'Permukaan Magma / Kering Ekstrem'
          : surfaceTempC > 100
            ? 'Uap Panas / Efek Rumah Kaca'
            : surfaceTempC >= -2
              ? body.textureKind === 'earth' || habitableZone
                ? 'Air Cair Stabil (Lautan)'
                : 'Kering / Potensi Air Cair'
              : 'Membeku (Lapisan Es)';

  const typeLabel =
    isBlackHole
      ? 'Black Hole'
      : isStar
        ? 'Bintang'
        : body.kind === 'rocket'
          ? 'Wahana Roket'
          : body.kind === 'moon'
            ? 'Bulan'
            : body.kind === 'asteroid'
              ? 'Asteroid'
              : body.mass > 40
                ? 'Raksasa Gas'
                : body.mass > 10
                  ? 'Raksasa Es'
                  : 'Planet Batuan';

  const surfaceTypeLabel =
    body.surfaceTypeLabel ??
    (isStar
      ? 'Plasma Hidrogen-Helium'
      : isBlackHole
        ? 'Horizon Peristiwa Relativistik'
        : body.mass > 40
          ? 'Atmosfer Hidrogen-Helium Dalam'
          : body.mass > 10
            ? 'Mantel Es Metana & Amonia'
            : body.textureKind === 'earth'
              ? 'Kerak Silikat & Samudra Air'
              : body.textureKind === 'ice' || body.textureKind === 'europa'
                ? 'Kerak Es & Samudra Bawah'
                : 'Kerak Batuan Silikat & Kawah');

  const pAtm = body.pressureAtm ?? (body.mass > 10 ? 1000 : body.id === 'venus' ? 92 : body.id === 'earth' ? 1 : body.id === 'mars' ? 0.006 : 0.0001);
  const pressureLabel =
    isStar
      ? 'Plasma Korona'
      : isBlackHole
        ? '∞'
        : pAtm >= 100
          ? '> 1.000 atm (Atmosfer Dalam)'
          : pAtm >= 0.01
            ? `${pAtm.toLocaleString('id-ID', {maximumFractionDigits: 2})} atm`
            : `${pAtm.toExponential(1)} atm (Vakum Tipis)`;

  const composition =
    body.composition ??
    (isStar
      ? {corePct: 35, mantlePct: 55, crustPct: 0, atmoPct: 10}
      : body.mass > 25
        ? {corePct: 12, mantlePct: 48, crustPct: 0, atmoPct: 40}
        : body.textureKind === 'earth' || habitableZone
          ? {corePct: 32, mantlePct: 58, crustPct: 8, atmoPct: 2}
          : {corePct: 28, mantlePct: 60, crustPct: 11, atmoPct: 1});

  const sunScaledEq = `278K × √(R☉ / r) × (1 - A)^0.25`;
  const tempFormula =
    starRef.id === 'sun' && Math.abs(starMassRatio - 1) < 0.02
      ? `${sunScaledEq} = ${Math.round(equilibriumTempK)} K`
      : `${Math.round(effectiveStarTempK)}K × √(${formatSci(starRadiusMeters, 1)} / 2·${formatSci(starDistMeters, 1)}) × (1-${albedo.toFixed(2)})^0.25 = ${Math.round(equilibriumTempK)} K`;

  return {
    distanceAu,
    distanceKm,
    orbitalVelocityKmS,
    circularVelocityKmS,
    orbitalPeriodDays,
    orbitalPeriodYears,
    gravitationalForceN,
    escapeVelocityKmS,
    surfaceGravityMs2,
    surfaceGravityEarthG,
    equilibriumTempK,
    equilibriumTempC,
    surfaceTempK,
    surfaceTempC,
    habitableZone,
    habitableReason,
    earthLike,
    earthSimilarityPct,
    waterStatus,
    typeLabel,
    surfaceTypeLabel,
    pressureLabel,
    composition,
    formulas: {
      gravityForce: isStar && !secondaryStar
        ? 'Pusat Gravitasi Sistem'
        : `F = G·m₁·m₂/r² = ${formatSci(gravitationalForceN)} N`,
      orbitalVelocity: isStar
        ? 'Mengorbit Pusat Galaksi'
        : `v = √(G·M/r) = ${circularVelocityKmS.toFixed(2)} km/s`,
      keplerPeriod: isStar || !Number.isFinite(orbitalPeriodDays)
        ? 'T = ∞'
        : `T² = (4π²/GM)r³ → T = ${orbitalPeriodDays >= 730 ? `${orbitalPeriodYears.toFixed(2)} thn` : `${orbitalPeriodDays.toFixed(1)} hr`}`,
      escapeVelocity: `v_esc = √(2GM/R) = ${escapeVelocityKmS.toFixed(2)} km/s`,
      surfaceGravity: Number.isFinite(surfaceGravityMs2)
        ? `g = GM/R² = ${surfaceGravityMs2.toFixed(2)} m/s²`
        : 'g = ∞',
      temperature: tempFormula,
    },
  };
}

interface InitialPlanetSpec {
  id: string;
  name: string;
  kind: 'planet' | 'dwarf';
  distance: number;
  mass: number;
  radius: number;
  diameterKm: number;
  temperatureC: number;
  gravityMs2: number;
  rotationPeriodHours: number;
  color: string;
  glowColor: string;
  textureKind: PlanetTextureKind;
  angle: number;
  inclinationDeg: number;
  axialTiltDeg: number;
  eccentricityBoost?: number;
  hasRings?: boolean;
}

// Spacious proportional/logarithmic layout with wide gap between Mars (285) and Jupiter (540)
const INITIAL_PLANETS: InitialPlanetSpec[] = [
  {
    id: 'mercury',
    name: 'Merkurius',
    kind: 'planet',
    distance: 95,
    mass: 0.055,
    radius: 3.0,
    diameterKm: 4879,
    temperatureC: 167,
    gravityMs2: 3.7,
    rotationPeriodHours: 1407.6,
    color: '#b8b2a6',
    glowColor: '#d6d3d1',
    textureKind: 'mercury',
    angle: 0.55,
    inclinationDeg: 3.5,
    axialTiltDeg: 0.03,
  },
  {
    id: 'venus',
    name: 'Venus',
    kind: 'planet',
    distance: 145,
    mass: 0.815,
    radius: 4.5,
    diameterKm: 12104,
    temperatureC: 464,
    gravityMs2: 8.87,
    rotationPeriodHours: -5832.5,
    color: '#eab676',
    glowColor: '#fdba74',
    textureKind: 'venus',
    angle: 2.1,
    inclinationDeg: 2.2,
    axialTiltDeg: 177.4,
  },
  {
    id: 'earth',
    name: 'Bumi',
    kind: 'planet',
    distance: 210,
    mass: 1.0,
    radius: 5.0,
    diameterKm: 12742,
    temperatureC: 15,
    gravityMs2: 9.81,
    rotationPeriodHours: 23.9,
    color: '#38bdf8',
    glowColor: '#60a5fa',
    textureKind: 'earth',
    angle: 3.6,
    inclinationDeg: 0.0,
    axialTiltDeg: 23.4,
  },
  {
    id: 'mars',
    name: 'Mars',
    kind: 'planet',
    distance: 285,
    mass: 0.107,
    radius: 3.8,
    diameterKm: 6779,
    temperatureC: -65,
    gravityMs2: 3.72,
    rotationPeriodHours: 24.6,
    color: '#f87171',
    glowColor: '#fb7185',
    textureKind: 'mars',
    angle: 5.0,
    inclinationDeg: 1.85,
    axialTiltDeg: 25.2,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    kind: 'planet',
    distance: 540,
    mass: 317.8,
    radius: 11.4,
    diameterKm: 139820,
    temperatureC: -110,
    gravityMs2: 24.79,
    rotationPeriodHours: 9.9,
    color: '#f59e0b',
    glowColor: '#fbbf24',
    textureKind: 'jupiter',
    angle: 1.15,
    inclinationDeg: 1.3,
    axialTiltDeg: 3.1,
  },
  {
    id: 'saturn',
    name: 'Saturnus',
    kind: 'planet',
    distance: 740,
    mass: 95.2,
    radius: 9.6,
    diameterKm: 116460,
    temperatureC: -140,
    gravityMs2: 10.44,
    rotationPeriodHours: 10.7,
    color: '#fcd34d',
    glowColor: '#fde68a',
    textureKind: 'saturn',
    angle: 4.15,
    inclinationDeg: 2.2,
    axialTiltDeg: 26.7,
    hasRings: true,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    kind: 'planet',
    distance: 960,
    mass: 14.5,
    radius: 7.2,
    diameterKm: 50724,
    temperatureC: -195,
    gravityMs2: 8.69,
    rotationPeriodHours: -17.2,
    color: '#22d3ee',
    glowColor: '#67e8f9',
    textureKind: 'uranus',
    angle: 2.85,
    inclinationDeg: 0.8,
    axialTiltDeg: 97.8,
    hasRings: true,
  },
  {
    id: 'neptune',
    name: 'Neptunus',
    kind: 'planet',
    distance: 1180,
    mass: 17.1,
    radius: 7.0,
    diameterKm: 49244,
    temperatureC: -200,
    gravityMs2: 11.15,
    rotationPeriodHours: 16.1,
    color: '#60a5fa',
    glowColor: '#93c5fd',
    textureKind: 'neptune',
    angle: 5.7,
    inclinationDeg: 1.77,
    axialTiltDeg: 28.3,
  },
  {
    id: 'pluto',
    name: 'Pluto',
    kind: 'dwarf',
    distance: 1340,
    mass: 0.00218,
    radius: 2.8,
    diameterKm: 2377,
    temperatureC: -229,
    gravityMs2: 0.62,
    rotationPeriodHours: -153.3,
    color: '#d6bfa9',
    glowColor: '#e7d5c3',
    textureKind: 'pluto',
    angle: 0.95,
    inclinationDeg: 17.1,
    axialTiltDeg: 122.5,
    // Elliptical eccentric orbit beyond Neptune (~1340 perihelion to ~1940 aphelion)
    eccentricityBoost: 1.09,
  },
];

interface InitialMoonSpec {
  id: string;
  name: string;
  parentId: string;
  orbitRadius: number;
  localGm: number;
  mass: number;
  radius: number;
  diameterKm: number;
  temperatureC: number;
  gravityMs2: number;
  rotationPeriodHours: number;
  color: string;
  glowColor: string;
  textureKind: PlanetTextureKind;
  angle: number;
  inclinationDeg: number;
  retrograde?: boolean;
}

const INITIAL_MOONS: InitialMoonSpec[] = [
  // Earth (far enough out that Moon never blocks Earth or Laser shots)
  {
    id: 'moon',
    name: 'Bulan',
    parentId: 'earth',
    orbitRadius: 42.0,
    localGm: 1150,
    mass: 0.0123,
    radius: 1.45,
    diameterKm: 3474,
    temperatureC: -20,
    gravityMs2: 1.62,
    rotationPeriodHours: 655.7,
    color: '#9e9b95',
    glowColor: '#b8b4ac',
    textureKind: 'moon',
    angle: 0.8,
    inclinationDeg: 5.1,
  },
  // Mars
  {
    id: 'phobos',
    name: 'Phobos',
    parentId: 'mars',
    orbitRadius: 22.0,
    localGm: 340,
    mass: 0.0000018,
    radius: 0.85,
    diameterKm: 22,
    temperatureC: -40,
    gravityMs2: 0.0057,
    rotationPeriodHours: 7.7,
    color: '#8f867e',
    glowColor: '#b0a79e',
    textureKind: 'rock',
    angle: 1.2,
    inclinationDeg: 1.1,
  },
  {
    id: 'deimos',
    name: 'Deimos',
    parentId: 'mars',
    orbitRadius: 34.0,
    localGm: 340,
    mass: 0.00000025,
    radius: 0.72,
    diameterKm: 12,
    temperatureC: -40,
    gravityMs2: 0.003,
    rotationPeriodHours: 30.3,
    color: '#8e8b85',
    glowColor: '#aba7a0',
    textureKind: 'rock',
    angle: 4.1,
    inclinationDeg: 1.8,
  },
  // Jupiter Galilean Moons
  {
    id: 'io',
    name: 'Io',
    parentId: 'jupiter',
    orbitRadius: 44.0,
    localGm: 2200,
    mass: 0.015,
    radius: 1.55,
    diameterKm: 3643,
    temperatureC: -143,
    gravityMs2: 1.8,
    rotationPeriodHours: 42.5,
    color: '#e5c158',
    glowColor: '#fef08a',
    textureKind: 'io',
    angle: 0.4,
    inclinationDeg: 0.05,
  },
  {
    id: 'europa',
    name: 'Europa',
    parentId: 'jupiter',
    orbitRadius: 56.0,
    localGm: 2200,
    mass: 0.008,
    radius: 1.38,
    diameterKm: 3122,
    temperatureC: -171,
    gravityMs2: 1.31,
    rotationPeriodHours: 85.2,
    color: '#c9c6bf',
    glowColor: '#bae6fd',
    textureKind: 'europa',
    angle: 2.0,
    inclinationDeg: 0.47,
  },
  {
    id: 'ganymede',
    name: 'Ganymede',
    parentId: 'jupiter',
    orbitRadius: 70.0,
    localGm: 2200,
    mass: 0.025,
    radius: 2.05,
    diameterKm: 5268,
    temperatureC: -163,
    gravityMs2: 1.43,
    rotationPeriodHours: 171.7,
    color: '#9c968e',
    glowColor: '#bab4ab',
    textureKind: 'moon',
    angle: 3.9,
    inclinationDeg: 0.2,
  },
  {
    id: 'callisto',
    name: 'Callisto',
    parentId: 'jupiter',
    orbitRadius: 84.0,
    localGm: 2200,
    mass: 0.018,
    radius: 1.85,
    diameterKm: 4821,
    temperatureC: -139,
    gravityMs2: 1.24,
    rotationPeriodHours: 400.5,
    color: '#807c76',
    glowColor: '#a39e96',
    textureKind: 'mercury',
    angle: 5.3,
    inclinationDeg: 0.5,
  },
  // Saturn (far outside Saturn's rings!)
  {
    id: 'rhea',
    name: 'Rhea',
    parentId: 'saturn',
    orbitRadius: 52.0,
    localGm: 1800,
    mass: 0.00039,
    radius: 1.15,
    diameterKm: 1527,
    temperatureC: -174,
    gravityMs2: 0.26,
    rotationPeriodHours: 108.4,
    color: '#c2c0bc',
    glowColor: '#dedcd7',
    textureKind: 'ice',
    angle: 1.5,
    inclinationDeg: 0.35,
  },
  {
    id: 'titan',
    name: 'Titan',
    parentId: 'saturn',
    orbitRadius: 72.0,
    localGm: 1800,
    mass: 0.0225,
    radius: 1.95,
    diameterKm: 5150,
    temperatureC: -179,
    gravityMs2: 1.35,
    rotationPeriodHours: 382.7,
    color: '#d99643',
    glowColor: '#fcd34d',
    textureKind: 'titan',
    angle: 4.4,
    inclinationDeg: 0.35,
  },
  // Uranus (far outside Uranus's rings!)
  {
    id: 'titania',
    name: 'Titania',
    parentId: 'uranus',
    orbitRadius: 42.0,
    localGm: 1050,
    mass: 0.00059,
    radius: 1.18,
    diameterKm: 1578,
    temperatureC: -203,
    gravityMs2: 0.37,
    rotationPeriodHours: 208.9,
    color: '#b4b8bd',
    glowColor: '#bae6fd',
    textureKind: 'ice',
    angle: 0.9,
    inclinationDeg: 0.34,
  },
  {
    id: 'oberon',
    name: 'Oberon',
    parentId: 'uranus',
    orbitRadius: 58.0,
    localGm: 1050,
    mass: 0.0005,
    radius: 1.12,
    diameterKm: 1523,
    temperatureC: -198,
    gravityMs2: 0.35,
    rotationPeriodHours: 323.1,
    color: '#918e8a',
    glowColor: '#b5b1ac',
    textureKind: 'moon',
    angle: 3.4,
    inclinationDeg: 0.1,
  },
  // Neptune (Triton orbits RETROGRADE, clearly separated from planet)
  {
    id: 'triton',
    name: 'Triton',
    parentId: 'neptune',
    orbitRadius: 44.0,
    localGm: 1100,
    mass: 0.00359,
    radius: 1.48,
    diameterKm: 2707,
    temperatureC: -235,
    gravityMs2: 0.78,
    rotationPeriodHours: -141.0,
    color: '#b8c8d4',
    glowColor: '#94b8cf',
    textureKind: 'ice',
    angle: 2.2,
    inclinationDeg: 23.0,
    retrograde: true,
  },
];

export interface PlanetAttackTemplate {
  id: string;
  name: string;
  kind: 'planet' | 'dwarf';
  mass: number;
  radius: number;
  diameterKm: number;
  temperatureC: number;
  gravityMs2: number;
  rotationPeriodHours: number;
  color: string;
  glowColor: string;
  textureKind: PlanetTextureKind;
  hasRings?: boolean;
  albedo: number;
}

export const PLANET_ATTACK_TEMPLATES: PlanetAttackTemplate[] = INITIAL_PLANETS.map((p) => ({
  id: p.id,
  name: p.name,
  kind: p.kind,
  mass: p.mass,
  radius: p.radius,
  diameterKm: p.diameterKm,
  temperatureC: p.temperatureC,
  gravityMs2: p.gravityMs2,
  rotationPeriodHours: p.rotationPeriodHours,
  color: p.color,
  glowColor: p.glowColor,
  textureKind: p.textureKind,
  hasRings: p.hasRings,
  albedo: p.id === 'venus' ? 0.76 : p.id === 'earth' ? 0.3 : p.id === 'mars' ? 0.25 : 0.45,
}));

export function getImpactSpeedSim(preset: ImpactSpeedPreset): number {
  return preset === 'fast' ? 17.6 : preset === 'medium' ? 8.8 : 4.2;
}

export interface MeteorProfile {
  label: string;
  sizeTag: string;
  densityGcm3: number;
  massEarth: number;
  radius: number;
  diameterKm: number;
  color: string;
  glowColor: string;
  textureKind: PlanetTextureKind;
  temperatureC: number;
}

export function computeMeteorProfile(kind: MeteorKind, size: MeteorSize): MeteorProfile {
  const sizeTable: Record<
    MeteorSize,
    {stoneMass: number; radius: number; diameterKm: number; label: string; sizeTag: string}
  > = {
    small: {stoneMass: 0.00018, radius: 1.35, diameterKm: 28, label: 'Kecil', sizeTag: '~10m'},
    medium: {stoneMass: 0.0018, radius: 2.1, diameterKm: 180, label: 'Sedang', sizeTag: '~100m'},
    large: {stoneMass: 0.018, radius: 3.15, diameterKm: 920, label: 'Besar', sizeTag: '~1km'},
    giant: {stoneMass: 0.115, radius: 4.45, diameterKm: 3100, label: 'Raksasa', sizeTag: '~10km'},
  };
  const kindTable: Record<
    MeteorKind,
    {
      label: string;
      densityMul: number;
      densityGcm3: number;
      color: string;
      glowColor: string;
      textureKind: PlanetTextureKind;
      temperatureC: number;
    }
  > = {
    stone: {
      label: 'Meteor Batu',
      densityMul: 1.0,
      densityGcm3: 3.3,
      color: '#9b8d7e',
      glowColor: '#fb923c',
      textureKind: 'rock',
      temperatureC: -95,
    },
    iron: {
      label: 'Meteor Besi',
      densityMul: 2.4,
      densityGcm3: 7.8,
      color: '#8f96a3',
      glowColor: '#fde047',
      textureKind: 'mercury',
      temperatureC: -70,
    },
    ice: {
      label: 'Meteor Es',
      densityMul: 0.36,
      densityGcm3: 1.1,
      color: '#bae6fd',
      glowColor: '#7dd3fc',
      textureKind: 'ice',
      temperatureC: -195,
    },
    comet: {
      label: 'Komet Aktif',
      densityMul: 0.58,
      densityGcm3: 1.4,
      color: '#7dd3fc',
      glowColor: '#38bdf8',
      textureKind: 'ice',
      temperatureC: -205,
    },
  };

  const s = sizeTable[size];
  const k = kindTable[kind];
  return {
    label: `${k.label} (${s.label})`,
    sizeTag: s.sizeTag,
    densityGcm3: k.densityGcm3,
    massEarth: Number((s.stoneMass * k.densityMul).toPrecision(3)),
    radius: s.radius,
    diameterKm: s.diameterKm,
    color: k.color,
    glowColor: k.glowColor,
    textureKind: k.textureKind,
    temperatureC: k.temperatureC,
  };
}

export function estimateMeteorImpactDamagePct(
  kind: MeteorKind,
  size: MeteorSize,
  targetMassEarth: number,
  targetDiameterKm: number,
  speedKmS: number,
): {energyJ: number; damagePct: number; craterPct: number} {
  const prof = computeMeteorProfile(kind, size);
  const m1Kg = Math.max(1e12, prof.massEarth * M_EARTH_KG);
  const m2Kg = Math.max(1e12, targetMassEarth * M_EARTH_KG);
  const mRed = (m1Kg * m2Kg) / (m1Kg + m2Kg);
  const vMs = speedKmS * 1000;
  const energyJ = 0.5 * mRed * vMs * vMs;
  const rM = Math.max(1e4, targetDiameterKm * 0.5 * 1000);
  const uSurv = (0.6 * G_SI * m2Kg * m2Kg) / rM;
  const bindRatio = energyJ / Math.max(1e24, uSurv);
  const sizeBoost = size === 'giant' ? 1.45 : size === 'large' ? 1.15 : 1.0;
  const damagePct = Math.round(
    Math.min(100, Math.max(10, 92 * Math.pow(bindRatio, 0.45) * sizeBoost)),
  );
  const craterBase =
    size === 'small' ? 8.5 : size === 'medium' ? 14 : size === 'large' ? 22 : 34;
  const craterPct = Math.round(
    Math.min(45, kind === 'iron' ? craterBase * 1.18 : craterBase),
  );
  return {energyJ, damagePct, craterPct};
}

/**
 * Solves a 2nd-order Newton ballistic intercept from deep space toward a moving target body,
 * compensating solar/barycenter gravity along the incoming flight arc.
 */
export function computeImpactorLaunchState(
  bodies: CelestialBody[],
  target: CelestialBody,
  spawnDirUnit: {x: number; y: number; z: number},
  spawnDistance: number,
  closingSpeedSim: number,
  gravityMultiplier = 1,
  aimOffset?: {x: number; y: number; z: number},
): {x: number; y: number; z: number; vx: number; vy: number; vz: number; flightSimTime: number} {
  const dLen = Math.max(0.001, Math.hypot(spawnDirUnit.x, spawnDirUnit.y, spawnDirUnit.z));
  const ux = spawnDirUnit.x / dLen;
  const uy = spawnDirUnit.y / dLen;
  const uz = spawnDirUnit.z / dLen;

  const offX = aimOffset?.x ?? 0;
  const offY = aimOffset?.y ?? 0;
  const offZ = aimOffset?.z ?? 0;

  const sx = target.x + offX + ux * spawnDistance;
  const sy = target.y + offY + uy * spawnDistance;
  const sz = target.z + offZ + uz * spawnDistance;

  const gEff = G_CONST * Math.max(0, gravityMultiplier);
  const stars = bodies.filter((b) => b.kind === 'sun' || b.kind === 'blackhole');

  const sampleGravityAt = (px: number, py: number, pz: number) => {
    let ax = 0;
    let ay = 0;
    let az = 0;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (s.id === target.id) continue;
      const dx = s.x - px;
      const dy = s.y - py;
      const dz = s.z - pz;
      const r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
      const invR3 = (gEff * s.mass) / (r2 * Math.sqrt(r2));
      ax += dx * invR3;
      ay += dy * invR3;
      az += dz * invR3;
    }
    return {ax, ay, az};
  };

  const propagateUnderStarGravity = (
    x0: number,
    y0: number,
    z0: number,
    vx0: number,
    vy0: number,
    vz0: number,
    totalT: number,
    steps = 16,
  ) => {
    const dt = totalT / steps;
    let px = x0;
    let py = y0;
    let pz = z0;
    let pvx = vx0;
    let pvy = vy0;
    let pvz = vz0;
    let acc = sampleGravityAt(px, py, pz);
    for (let k = 0; k < steps; k++) {
      pvx += acc.ax * dt * 0.5;
      pvy += acc.ay * dt * 0.5;
      pvz += acc.az * dt * 0.5;
      px += pvx * dt;
      py += pvy * dt;
      pz += pvz * dt;
      acc = sampleGravityAt(px, py, pz);
      pvx += acc.ax * dt * 0.5;
      pvy += acc.ay * dt * 0.5;
      pvz += acc.az * dt * 0.5;
    }
    return {x: px, y: py, z: pz};
  };

  let tHit = Math.max(1.4, spawnDistance / Math.max(1.0, closingSpeedSim));
  let vx = target.vx - ux * closingSpeedSim;
  let vy = target.vy - uy * closingSpeedSim;
  let vz = target.vz - uz * closingSpeedSim;

  for (let iter = 0; iter < 5; iter++) {
    const tFutRaw = propagateUnderStarGravity(
      target.x,
      target.y,
      target.z,
      target.vx,
      target.vy,
      target.vz,
      tHit,
    );
    const tFut = {x: tFutRaw.x + offX, y: tFutRaw.y + offY, z: tFutRaw.z + offZ};
    if (iter === 0) {
      const chord = Math.hypot(tFut.x - sx, tFut.y - sy, tFut.z - sz);
      tHit = Math.max(1.2, chord / Math.max(1.0, closingSpeedSim));
      const tFut2Raw = propagateUnderStarGravity(
        target.x,
        target.y,
        target.z,
        target.vx,
        target.vy,
        target.vz,
        tHit,
      );
      const tFut2 = {x: tFut2Raw.x + offX, y: tFut2Raw.y + offY, z: tFut2Raw.z + offZ};
      vx = (tFut2.x - sx) / tHit;
      vy = (tFut2.y - sy) / tHit;
      vz = (tFut2.z - sz) / tHit;
      continue;
    }

    const sEnd = propagateUnderStarGravity(sx, sy, sz, vx, vy, vz, tHit);
    vx += (tFut.x - sEnd.x) / tHit;
    vy += (tFut.y - sEnd.y) / tHit;
    vz += (tFut.z - sEnd.z) / tHit;
  }

  return {x: sx, y: sy, z: sz, vx, vy, vz, flightSimTime: tHit};
}

export const ORBIT_GUIDE_RADII = INITIAL_PLANETS.map((p) => p.distance);

export function createInitialSolarSystem(): CelestialBody[] {
  const sun: CelestialBody = {
    id: 'sun',
    name: 'Matahari',
    kind: 'sun',
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    mass: SUN_MASS,
    baseMass: SUN_MASS,
    radius: 22,
    baseRadius: 22,
    diameterKm: 1392700,
    baseDiameterKm: 1392700,
    temperatureC: 5505,
    baseTemperatureC: 5505,
    gravityMs2: 274,
    baseGravityMs2: 274,
    rotationPeriodHours: 609.1,
    rotationRate: 1.0,
    color: '#fbbf24',
    glowColor: '#f59e0b',
    textureKind: 'sun',
    axialTiltRad: (7.25 * Math.PI) / 180,
    trail: [],
    userPerturbed: false,
    albedo: 0,
    starTempK: 5778,
    starRadiusSolar: 1.0,
  };

  const planets: CelestialBody[] = INITIAL_PLANETS.map((spec) => {
    const incRad = (spec.inclinationDeg * Math.PI) / 180;
    const x = Math.cos(spec.angle) * spec.distance;
    const z = Math.sin(spec.angle) * spec.distance * Math.cos(incRad);
    const y = Math.sin(spec.angle) * spec.distance * Math.sin(incRad);

    const rSq = spec.distance * spec.distance;
    const circularSpeed = Math.sqrt(
      (G_CONST * SUN_MASS * rSq) / Math.pow(rSq + SOFTENING_SQ, 1.5),
    );
    const speed = circularSpeed * (spec.eccentricityBoost ?? 1);
    const vx = -Math.sin(spec.angle) * speed;
    const vz = Math.cos(spec.angle) * speed * Math.cos(incRad);
    const vy = Math.cos(spec.angle) * speed * Math.sin(incRad);

    return {
      id: spec.id,
      name: spec.name,
      kind: spec.kind,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      mass: spec.mass,
      baseMass: spec.mass,
      radius: spec.radius,
      baseRadius: spec.radius,
      diameterKm: spec.diameterKm,
      baseDiameterKm: spec.diameterKm,
      temperatureC: spec.temperatureC,
      baseTemperatureC: spec.temperatureC,
      gravityMs2: spec.gravityMs2,
      baseGravityMs2: spec.gravityMs2,
      rotationPeriodHours: spec.rotationPeriodHours,
      rotationRate: 1.0,
      color: spec.color,
      glowColor: spec.glowColor,
      textureKind: spec.textureKind,
      hasRings: spec.hasRings,
      axialTiltRad: (spec.axialTiltDeg * Math.PI) / 180,
      trail: [],
      userPerturbed: false,
      hp: 100,
      maxHp: 100,
      rocketHits: 0,
      albedo:
        spec.id === 'venus'
          ? 0.76
          : spec.id === 'earth'
            ? 0.30
            : spec.id === 'mars'
              ? 0.25
              : spec.id === 'mercury'
                ? 0.088
                : spec.id === 'jupiter'
                  ? 0.54
                  : spec.id === 'saturn'
                    ? 0.50
                    : spec.id === 'uranus'
                      ? 0.48
                      : spec.id === 'neptune'
                        ? 0.44
                        : 0.52,
      greenhouseK: spec.id === 'venus' ? 505 : spec.id === 'earth' ? 33 : spec.id === 'mars' ? 5 : 0,
      pressureAtm:
        spec.id === 'earth'
          ? 1
          : spec.id === 'venus'
            ? 92
            : spec.id === 'mars'
              ? 0.006
              : spec.mass > 10
                ? 1000
                : 0.00001,
      hasCutaway: spec.id === 'earth',
    };
  });

  const planetMap = new Map(planets.map((p) => [p.id, p]));

  const moons: CelestialBody[] = INITIAL_MOONS.map((spec) => {
    const parent = planetMap.get(spec.parentId)!;
    const incRad = (spec.inclinationDeg * Math.PI) / 180;
    const dirSign = spec.retrograde ? -1 : 1;

    const relX = Math.cos(spec.angle) * spec.orbitRadius;
    const relZ = Math.sin(spec.angle) * spec.orbitRadius * Math.cos(incRad);
    const relY = Math.sin(spec.angle) * spec.orbitRadius * Math.sin(incRad);

    const speed = Math.sqrt(spec.localGm / spec.orbitRadius) * dirSign;
    const relVx = -Math.sin(spec.angle) * speed;
    const relVz = Math.cos(spec.angle) * speed * Math.cos(incRad);
    const relVy = Math.cos(spec.angle) * speed * Math.sin(incRad);

    return {
      id: spec.id,
      name: spec.name,
      kind: 'moon',
      parentId: spec.parentId,
      localGm: spec.localGm,
      relX,
      relY,
      relZ,
      relVx,
      relVy,
      relVz,
      x: parent.x + relX,
      y: parent.y + relY,
      z: parent.z + relZ,
      vx: parent.vx + relVx,
      vy: parent.vy + relVy,
      vz: parent.vz + relVz,
      mass: spec.mass,
      baseMass: spec.mass,
      radius: spec.radius,
      baseRadius: spec.radius,
      diameterKm: spec.diameterKm,
      baseDiameterKm: spec.diameterKm,
      temperatureC: spec.temperatureC,
      baseTemperatureC: spec.temperatureC,
      gravityMs2: spec.gravityMs2,
      baseGravityMs2: spec.gravityMs2,
      rotationPeriodHours: spec.rotationPeriodHours,
      rotationRate: 1.0,
      color: spec.color,
      glowColor: spec.glowColor,
      textureKind: spec.textureKind,
      axialTiltRad: 0.08,
      trail: [],
      userPerturbed: false,
      hp: 100,
      maxHp: 100,
      rocketHits: 0,
    };
  });

  return [sun, ...planets, ...moons];
}

export function createInitialBeltObjects(
  asteroidCount = 340,
  kuiperCount = 300,
): BeltObject[] {
  const list: BeltObject[] = [];

  // Main Asteroid Belt between Mars (285) and Jupiter (540): 350 .. 460
  for (let i = 0; i < asteroidCount; i++) {
    const r = 350 + Math.random() * 112;
    const angle = Math.random() * Math.PI * 2;
    const inc = (Math.random() - 0.5) * 0.14;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r * Math.cos(inc);
    const y = Math.sin(angle) * r * Math.sin(inc) + (Math.random() - 0.5) * 8;
    const r3d = Math.hypot(x, y, z);
    const rXZ = Math.hypot(x, z);
    const speed = Math.sqrt(
      (G_CONST * SUN_MASS * r3d * r3d) / Math.pow(r3d * r3d + SOFTENING_SQ, 1.5),
    );
    const vx = (-z / rXZ) * speed;
    const vz = (x / rXZ) * speed;

    list.push({
      id: `belt-ast-${i}`,
      name: `Sabuk Asteroid #${i + 1}`,
      belt: 'asteroid',
      x,
      y,
      z,
      vx,
      vy: 0,
      vz,
      scale: 0.65 + Math.random() * 1.15,
      rotX: Math.random() * Math.PI * 2,
      rotY: Math.random() * Math.PI * 2,
      diameterKm: Math.round(18 + Math.random() * 320),
      mass: 0.0005,
      temperatureC: -105,
      gravityMs2: 0.14,
      rotationPeriodHours: Number((4.5 + Math.random() * 14).toFixed(1)),
      color: '#94a3b8',
      detached: false,
      });
  }

  // Kuiper Belt beyond Neptune (1180): 1255 .. 1660
  for (let i = 0; i < kuiperCount; i++) {
    const r = 1255 + Math.random() * 405;
    const angle = Math.random() * Math.PI * 2;
    const inc = (Math.random() - 0.5) * 0.24;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r * Math.cos(inc);
    const y = Math.sin(angle) * r * Math.sin(inc) + (Math.random() - 0.5) * 26;
    const r3d = Math.hypot(x, y, z);
    const rXZ = Math.hypot(x, z);
    const speed = Math.sqrt(
      (G_CONST * SUN_MASS * r3d * r3d) / Math.pow(r3d * r3d + SOFTENING_SQ, 1.5),
    );
    const vx = (-z / rXZ) * speed;
    const vz = (x / rXZ) * speed;

    list.push({
      id: `belt-kuiper-${i}`,
      name: `Objek Kuiper #${i + 1}`,
      belt: 'kuiper',
      x,
      y,
      z,
      vx,
      vy: 0,
      vz,
      scale: 0.85 + Math.random() * 1.35,
      rotX: Math.random() * Math.PI * 2,
      rotY: Math.random() * Math.PI * 2,
      diameterKm: Math.round(65 + Math.random() * 780),
      mass: 0.0009,
      temperatureC: -225,
      gravityMs2: 0.22,
      rotationPeriodHours: Number((6.2 + Math.random() * 18).toFixed(1)),
      color: '#bae6fd',
      detached: false,
    });
  }

  return list;
}

export function computeSurfaceGravity(body: CelestialBody): number {
  const massRatio = body.mass / Math.max(0.0001, body.baseMass);
  const radiusRatio = body.radius / Math.max(0.1, body.baseRadius);
  return body.baseGravityMs2 * (massRatio / (radiusRatio * radiusRatio));
}

export function spawnExplosion3D(
  particles: DebrisParticle[],
  shockwaves: Shockwave[],
  x: number,
  y: number,
  z: number,
  baseVx: number,
  baseVy: number,
  baseVz: number,
  color: string,
  radius: number,
  count = 56,
  isSupernova = false,
): void {
  const isMajorBlast = isSupernova || radius >= 6.5;
  const maxRingR = isSupernova
    ? 1750
    : radius >= 12
      ? Math.max(480, radius * 28)
      : isMajorBlast
        ? Math.max(240, radius * 20)
        : Math.max(22, radius * 6.8);

  shockwaves.push({
    x,
    y,
    z,
    radius: Math.max(2.0, radius * 0.55),
    maxRadius: maxRingR,
    color: isSupernova ? '#fde047' : color,
    alpha: 0.96,
    isStarburst: isSupernova,
    expandSpeed: isSupernova ? 260 : isMajorBlast ? Math.max(85, maxRingR * 0.22) : undefined,
    alphaDecay: isSupernova ? 0.14 : isMajorBlast ? 0.19 : 0.65,
  });

  if (isSupernova || radius >= 4.2) {
    shockwaves.push({
      x,
      y,
      z,
      radius: Math.max(1.4, radius * 0.35),
      maxRadius: maxRingR * 0.72,
      color: isSupernova ? '#fb7185' : '#fff7d6',
      alpha: 0.88,
      isStarburst: isSupernova,
      expandSpeed: isSupernova ? 195 : isMajorBlast ? Math.max(65, maxRingR * 0.17) : undefined,
      alphaDecay: isSupernova ? 0.16 : isMajorBlast ? 0.22 : 0.72,
    });
  }

  const blastColors = isSupernova
    ? ['#ffffff', '#fef08a', '#fb923c', '#ef4444', '#c084fc']
    : ['#ffffff', '#fef08a', '#fb923c', '#ef4444', '#57534e', color];

  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const theta = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const dirX = s * Math.cos(theta);
    const dirY = u * (isSupernova ? 0.68 : 0.88);
    const dirZ = s * Math.sin(theta);

    const isCoreSpark = i % 6 === 0;
    const isSmokeEmber = !isSupernova && i % 6 === 4;
    const blastSpeed = isSupernova
      ? 12 + Math.random() * 44
      : isMajorBlast
        ? 6 + Math.random() * 26
        : isCoreSpark
          ? 2.8 + Math.random() * 6.5
          : isSmokeEmber
            ? 0.9 + Math.random() * 2.8
            : 1.6 + Math.random() * 5.2;
    const life = isSupernova
      ? 3.2 + Math.random() * 3.8
      : isMajorBlast
        ? 2.4 + Math.random() * 3.2
        : isSmokeEmber
          ? 1.3 + Math.random() * 1.4
          : 0.85 + Math.random() * 1.15;
    const decayRate = isSupernova
      ? 0.16 + Math.random() * 0.08
      : isMajorBlast
        ? 0.2 + Math.random() * 0.12
        : 0.68;

    particles.push({
      x: x + dirX * radius * 0.35,
      y: y + dirY * radius * 0.35,
      z: z + dirZ * radius * 0.35,
      vx: baseVx * 0.25 + dirX * blastSpeed,
      vy: baseVy * 0.25 + dirY * blastSpeed,
      vz: baseVz * 0.25 + dirZ * blastSpeed,
      size: isSupernova
        ? 2.5 + Math.random() * 4.5
        : isSmokeEmber
          ? 2.2 + Math.random() * 3.4
          : 1.2 + Math.random() * 2.4,
      color: blastColors[i % blastColors.length],
      life,
      maxLife: life,
      decayRate,
    });
  }
}

export function shatterBodyIntoDebris(
  target: Pick<
    CelestialBody,
    'id' | 'name' | 'kind' | 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz' | 'radius' | 'color'
  >,
  beltObjects: BeltObject[] | undefined,
  particles: DebrisParticle[],
  shockwaves: Shockwave[],
  fragCountOverride?: number,
  speedBoost = 1.0,
): void {
  spawnExplosion3D(
    particles,
    shockwaves,
    target.x,
    target.y,
    target.z,
    target.vx,
    target.vy,
    target.vz,
    target.color,
    target.radius,
    target.kind === 'planet' ? 130 : 75,
    false,
  );
  // Secondary dark smoke/ember burst
  spawnExplosion3D(
    particles,
    shockwaves,
    target.x,
    target.y,
    target.z,
    target.vx,
    target.vy,
    target.vz,
    '#78716c',
    target.radius * 0.85,
    40,
    false,
  );

  if (!beltObjects) return;
  const fragCount =
    fragCountOverride ??
    (target.kind === 'moon' || target.kind === 'asteroid' ? 10 : 24);
  const stamp = Date.now();
  for (let f = 0; f < fragCount; f++) {
    const theta = (f / fragCount) * Math.PI * 2 + Math.random() * 0.42;
    const phi = (Math.random() - 0.5) * 0.72;
    const scatterDist = target.radius * (0.3 + Math.random() * 1.45);
    const scatterSpeed = (1.6 + Math.random() * 4.8) * speedBoost;
    const dx = Math.cos(theta) * Math.cos(phi);
    const dy = Math.sin(phi);
    const dz = Math.sin(theta) * Math.cos(phi);
    beltObjects.push({
      id: `debris-${target.id}-${stamp}-${f}`,
      name: `Serpihan ${target.name} #${f + 1}`,
      belt: 'asteroid',
      x: target.x + dx * scatterDist,
      y: target.y + dy * scatterDist,
      z: target.z + dz * scatterDist,
      vx: target.vx + dx * scatterSpeed,
      vy: target.vy + dy * scatterSpeed,
      vz: target.vz + dz * scatterSpeed,
      scale: Math.max(
        0.55,
        Math.min(2.4, target.radius * (0.12 + Math.random() * 0.18)),
      ),
      rotX: Math.random() * Math.PI * 2,
      rotY: Math.random() * Math.PI * 2,
      diameterKm: Math.round(90 + Math.random() * 520),
      mass: 0.0006,
      temperatureC: 580,
      gravityMs2: 0.15,
      rotationPeriodHours: 6.5,
      color: target.color,
      detached: false,
    });
  }
}

export function triggerStarExplosion3D(
  bodies: CelestialBody[],
  particles: DebrisParticle[],
  shockwaves: Shockwave[],
): {explodedName: string} {
  let star = bodies.find((b) => b.kind === 'sun');

  if (!star) {
    star = {
      id: `supergiant-${Date.now()}`,
      name: 'Bintang Superraksasa',
      kind: 'sun',
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      mass: SUN_MASS,
      baseMass: SUN_MASS,
      radius: 26,
      baseRadius: 26,
      diameterKm: 2800000,
      baseDiameterKm: 2800000,
      temperatureC: 12000,
      baseTemperatureC: 12000,
      gravityMs2: 180,
      baseGravityMs2: 180,
      rotationPeriodHours: 420,
      rotationRate: 2.5,
      color: '#fb7185',
      glowColor: '#f97316',
      textureKind: 'sun',
      axialTiltRad: 0.12,
      trail: [],
      userPerturbed: true,
    };
    bodies.unshift(star);
  }

  const sx = star.x;
  const sy = star.y;
  const sz = star.z;
  const svx = star.vx;
  const svy = star.vy;
  const svz = star.vz;
  const explodedName = star.name;

  spawnExplosion3D(
    particles,
    shockwaves,
    sx,
    sy,
    sz,
    svx,
    svy,
    svz,
    '#fbbf24',
    star.radius,
    220,
    true,
  );

  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (b.id === star.id || b.kind === 'blackhole' || b.parentId) continue;
    const dx = b.x - sx;
    const dy = b.y - sy;
    const dz = b.z - sz;
    const dist = Math.max(25, Math.hypot(dx, dy, dz));
    const blastImpulse = Math.min(18, 3500 / (dist * dist + 180));
    b.vx += (dx / dist) * blastImpulse;
    b.vy += (dy / dist) * blastImpulse * 0.4 + (Math.random() - 0.5) * 1.2;
    b.vz += (dz / dist) * blastImpulse;
    b.userPerturbed = true;
    const heatSpike = Math.round(Math.min(2600, 240000 / Math.max(40, dist)));
    b.temperatureC = Math.min(3500, b.temperatureC + heatSpike);
  }

  star.name = 'Katai Putih (Sisa Supernova)';
  star.mass = SUN_MASS * 0.12;
  star.radius = 5.5;
  star.diameterKm = 18000;
  star.temperatureC = 28000;
  star.color = '#e0f2fe';
  star.glowColor = '#7dd3fc';
  star.rotationRate = 8.0;
  star.userPerturbed = true;

  return {explodedName};
}

// 4th-Order Yoshida Symplectic Integrator Coefficients
const CBRT2 = Math.cbrt(2);
const YOSHIDA_W1 = 1 / (2 - CBRT2);
const YOSHIDA_W0 = -CBRT2 / (2 - CBRT2);
const Y_C1 = YOSHIDA_W1 * 0.5;
const Y_C2 = (YOSHIDA_W0 + YOSHIDA_W1) * 0.5;
const Y_C3 = Y_C2;
const Y_C4 = Y_C1;
const Y_D1 = YOSHIDA_W1;
const Y_D2 = YOSHIDA_W0;
const Y_D3 = YOSHIDA_W1;

const MAX_FLAT_BODIES = 128;
const bufX = new Float64Array(MAX_FLAT_BODIES);
const bufY = new Float64Array(MAX_FLAT_BODIES);
const bufZ = new Float64Array(MAX_FLAT_BODIES);
const bufVx = new Float64Array(MAX_FLAT_BODIES);
const bufVy = new Float64Array(MAX_FLAT_BODIES);
const bufVz = new Float64Array(MAX_FLAT_BODIES);
const bufMass = new Float64Array(MAX_FLAT_BODIES);
const bufPinned = new Uint8Array(MAX_FLAT_BODIES);
const bufUserPerturbed = new Uint8Array(MAX_FLAT_BODIES);
const bufRadius = new Float64Array(MAX_FLAT_BODIES);
const bufIsCompact = new Uint8Array(MAX_FLAT_BODIES);
const bufAx = new Float64Array(MAX_FLAT_BODIES);
const bufAy = new Float64Array(MAX_FLAT_BODIES);
const bufAz = new Float64Array(MAX_FLAT_BODIES);

function computeClosePairScale(i: number, j: number, dist: number): number {
  if (
    !bufIsCompact[i] ||
    !bufIsCompact[j] ||
    (!bufUserPerturbed[i] && !bufUserPerturbed[j])
  ) {
    return 1;
  }
  const encR = Math.max(52, (bufRadius[i] + bufRadius[j]) * 5.5);
  if (dist >= encR) return 1;
  const u = Math.max(0, Math.min(1, 1 - dist / encR));
  const smooth = u * u * (3 - 2 * u);
  // Scales close planetary/asteroid encounters smoothly to match visual 3D radii while preserving F ∝ m1*m2/r^2
  return 1 + 920 * smooth;
}

function computeFlatAcc(n: number, gEff = G_CONST): void {
  bufAx.fill(0, 0, n);
  bufAy.fill(0, 0, n);
  bufAz.fill(0, 0, n);

  if (gEff === 0) return;

  for (let i = 0; i < n; i++) {
    const xi = bufX[i];
    const yi = bufY[i];
    const zi = bufZ[i];
    const mi = bufMass[i];

    for (let j = i + 1; j < n; j++) {
      const dx = bufX[j] - xi;
      const dy = bufY[j] - yi;
      const dz = bufZ[j] - zi;
      const rawDistSq = dx * dx + dy * dy + dz * dz;
      const distSq = rawDistSq + SOFTENING_SQ;
      const dist = Math.sqrt(distSq);
      const invDistCube = 1 / (distSq * dist);
      const pairScale = computeClosePairScale(i, j, Math.sqrt(rawDistSq));

      const fI = gEff * bufMass[j] * invDistCube * pairScale;
      const fJ = gEff * mi * invDistCube * pairScale;

      if (!bufPinned[i]) {
        bufAx[i] += dx * fI;
        bufAy[i] += dy * fI;
        bufAz[i] += dz * fI;
      }
      if (!bufPinned[j]) {
        bufAx[j] -= dx * fJ;
        bufAy[j] -= dy * fJ;
        bufAz[j] -= dz * fJ;
      }
    }
  }
}

export interface GravitationalInteractionInfo {
  bodyId: string;
  bodyName: string;
  attractorId: string;
  attractorName: string;
  distanceUnits: number;
  distanceKm: number;
  forceN: number;
  closingSpeedKmS: number;
  isApproaching: boolean;
  etaSeconds: number | null;
  willCollideSoon: boolean;
  summaryText: string;
}

function formatEtaIndonesian(sec: number): string {
  if (sec < 1) return '<1 dtk';
  if (sec < 60) return `±${Math.round(sec)} dtk`;
  const mins = Math.round(sec / 60);
  return `±${mins} mnt`;
}

/**
 * Evaluates live Newton gravitational pull and collision ETA for a specific body
 * or across all bodies when targetBodyId is omitted.
 */
export function computeGravitationalInteractionInfo(
  bodies: CelestialBody[],
  targetBodyId?: string | null,
  auWorldUnits = AU_IN_WORLD_UNITS,
  gravityMultiplier = 1,
  timeScale = 1,
): GravitationalInteractionInfo | null {
  if (bodies.length < 2 || gravityMultiplier <= 0.01) return null;

  const sim1AuPeriod =
    2 * Math.PI * Math.sqrt(Math.pow(AU_IN_WORLD_UNITS, 3) / (G_CONST * SUN_MASS));
  const simUnitsPerRealSec = (1 / 60) * Math.max(0.1, timeScale) * sim1AuPeriod;
  const gEff = G_CONST * gravityMultiplier;
  const kmPerUnit = (AU_METERS / 1000) / Math.max(1, auWorldUnits);

  const candidates = targetBodyId
    ? bodies.filter((b) => b.id === targetBodyId && b.kind !== 'rocket')
    : bodies.filter((b) => b.kind !== 'rocket');

  let best: GravitationalInteractionInfo | null = null;
  let bestScore = 0;

  for (let c = 0; c < candidates.length; c++) {
    const a = candidates[c];
    for (let j = 0; j < bodies.length; j++) {
      const b = bodies[j];
      if (a.id === b.id || b.kind === 'rocket') continue;
      if (a.parentId === b.id && !a.userPerturbed) continue;
      if (b.parentId === a.id && !b.userPerturbed) continue;
      if (a.parentId && a.parentId === b.parentId && !a.userPerturbed && !b.userPerturbed) {
        continue;
      }

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 0.001) continue;

      const touchR = a.radius + b.radius;
      const gap = Math.max(0, dist - touchR);
      const nx = dx / dist;
      const ny = dy / dist;
      const nz = dz / dist;

      // Positive closingSpeedSim means bodies are moving closer together
      const relVx = a.vx - b.vx;
      const relVy = a.vy - b.vy;
      const relVz = a.vz - b.vz;
      const closingSpeedSim = relVx * nx + relVy * ny + relVz * nz;

      const compactA =
        a.kind === 'planet' || a.kind === 'dwarf' || a.kind === 'moon' || a.kind === 'asteroid';
      const compactB =
        b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon' || b.kind === 'asteroid';
      let pairScale = 1;
      if (compactA && compactB && (a.userPerturbed || b.userPerturbed)) {
        const encR = Math.max(52, (a.radius + b.radius) * 5.5);
        if (dist < encR) {
          const u = Math.max(0, Math.min(1, 1 - dist / encR));
          pairScale = 1 + 920 * u * u * (3 - 2 * u);
        }
      }

      const distSq = dist * dist + SOFTENING_SQ;
      const accelRelSim = (gEff * (a.mass + b.mass) * pairScale) / distSq;
      const accelOnASim = (gEff * b.mass * pairScale) / distSq;

      const isClosePerturbed =
        Boolean(a.userPerturbed || b.userPerturbed) &&
        dist < Math.max(145, touchR * 10);

      // Only surface if it's either a strong close encounter or specifically queried target
      if (!targetBodyId && !isClosePerturbed && b.kind !== 'blackhole') continue;
      if (!targetBodyId && b.kind === 'blackhole' && dist > Math.max(260, b.radius * 18)) {
        continue;
      }

      // Compute kinematic collision ETA when gap is closing or mutual acceleration pulls inward
      let etaSeconds: number | null = null;
      const isApproaching = closingSpeedSim > 0.08 || (isClosePerturbed && accelRelSim > 0.008);
      if (isApproaching && accelRelSim > 1e-6) {
        const v0 = Math.max(0, closingSpeedSim);
        const disc = v0 * v0 + 2 * accelRelSim * gap;
        const tSim = (-v0 + Math.sqrt(disc)) / accelRelSim;
        const realSec = tSim / Math.max(0.01, simUnitsPerRealSec);
        if (Number.isFinite(realSec) && realSec <= 45) {
          etaSeconds = Math.max(0.5, realSec);
        }
      }

      const willCollideSoon =
        etaSeconds !== null && (closingSpeedSim > 0.05 || (isClosePerturbed && etaSeconds <= 22));
      const forceN =
        (G_SI * (a.mass * M_EARTH_KG) * (b.mass * M_EARTH_KG)) /
        Math.pow(Math.max(1e6, dist * kmPerUnit * 1000), 2);
      const closingKmS = computeSimVelocityToKmS(closingSpeedSim, auWorldUnits);

      const score =
        (willCollideSoon ? 1e6 / Math.max(0.5, etaSeconds ?? 10) : 0) +
        accelOnASim * 1000 +
        (isClosePerturbed ? 50 : 0);

      if (score > bestScore && (targetBodyId || willCollideSoon || (isClosePerturbed && closingSpeedSim > 0.15))) {
        bestScore = score;
        const summaryText = willCollideSoon && etaSeconds !== null
          ? `${a.name} tertarik gravitasi ${b.name}, jarak mengecil — tabrakan ${formatEtaIndonesian(etaSeconds)}`
          : isApproaching
            ? `${a.name} ditarik gravitasi ${b.name} (${Math.round(dist * kmPerUnit).toLocaleString('id-ID')} km, F = ${formatSci(forceN, 1)} N)`
            : `${a.name} dipengaruhi gravitasi ${b.name} (F = ${formatSci(forceN, 1)} N)`;
        best = {
          bodyId: a.id,
          bodyName: a.name,
          attractorId: b.id,
          attractorName: b.name,
          distanceUnits: dist,
          distanceKm: dist * kmPerUnit,
          forceN,
          closingSpeedKmS: closingKmS,
          isApproaching,
          etaSeconds,
          willCollideSoon,
          summaryText,
        };
      }
    }
  }

  return best;
}

export function computeRocketDamage(
  target: Pick<CelestialBody, 'kind' | 'mass'>,
  variant: RocketVariant,
): number {
  if (variant === 'explorer' || target.kind === 'blackhole' || target.kind === 'sun') {
    return 0;
  }
  if (variant === 'small_destroyer') {
    if (target.kind === 'asteroid') return 15; // ~7x tembakan
    if (target.kind === 'moon') return 8; // ~13x tembakan
    if (target.mass >= 50) return 2; // Raksasa gas: 50x tembakan (2% HP)
    if (target.mass < 0.5) return 5; // Planet batuan kecil (Mars/Merkurius/Pluto): 20x tembakan (5% HP)
    return 4; // Planet seukuran Bumi/Venus/Uranus/Neptunus: 25x tembakan (4% HP)
  }
  // nuclear: realistis 10-20% per tembak untuk planet (5-10x tembakan)
  if (target.kind === 'asteroid') return 35; // 3x
  if (target.kind === 'moon') return 25; // 4x
  if (target.mass >= 50) return 10; // Saturnus / Jupiter: 10x (10% HP)
  if (target.mass < 0.5) return 20; // Merkurius / Mars / Pluto: 5x (20% HP)
  return 15; // Venus / Bumi / Uranus / Neptunus: 7x (15% HP)
}

export interface RocketTrajectoryPrediction {
  points: TrailPoint[];
  impactBodyId: string | null;
  impactBodyName: string | null;
  impactPoint: TrailPoint | null;
}

/**
 * Predicts curved gravitational trajectory for a rocket before firing using Yoshida-accurate steps.
 */
export function predictRocketTrajectory3D(
  bodies: CelestialBody[],
  originX: number,
  originY: number,
  originZ: number,
  vx0: number,
  vy0: number,
  vz0: number,
  steps = 150,
  stepDt = 0.45,
  gravityMultiplier = 1,
): RocketTrajectoryPrediction {
  const points: TrailPoint[] = [{x: originX, y: originY, z: originZ}];
  let x = originX;
  let y = originY;
  let z = originZ;
  let vx = vx0;
  let vy = vy0;
  let vz = vz0;
  const gEff = G_CONST * Math.max(0, gravityMultiplier);

  const attractors = bodies.filter((b) => b.kind !== 'rocket');
  let impactBodyId: string | null = null;
  let impactBodyName: string | null = null;
  let impactPoint: TrailPoint | null = null;

  for (let s = 0; s < steps; s++) {
    const tFuture = (s + 0.5) * stepDt;
    const prevX = x;
    const prevY = y;
    const prevZ = z;

    let ax = 0;
    let ay = 0;
    let az = 0;
    for (let j = 0; j < attractors.length; j++) {
      const a = attractors[j];
      const bx = a.x + a.vx * tFuture;
      const by = a.y + a.vy * tFuture;
      const bz = a.z + a.vz * tFuture;
      const dx = bx - x;
      const dy = by - y;
      const dz = bz - z;
      const r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
      const invR3 = (gEff * a.mass) / (r2 * Math.sqrt(r2));
      ax += dx * invR3;
      ay += dy * invR3;
      az += dz * invR3;
    }

    vx += ax * stepDt * 0.5;
    vy += ay * stepDt * 0.5;
    vz += az * stepDt * 0.5;
    x += vx * stepDt;
    y += vy * stepDt;
    z += vz * stepDt;

    let ax2 = 0;
    let ay2 = 0;
    let az2 = 0;
    const tEnd = (s + 1) * stepDt;
    for (let j = 0; j < attractors.length; j++) {
      const a = attractors[j];
      const bx = a.x + a.vx * tEnd;
      const by = a.y + a.vy * tEnd;
      const bz = a.z + a.vz * tEnd;
      const dx = bx - x;
      const dy = by - y;
      const dz = bz - z;
      const r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
      const invR3 = (gEff * a.mass) / (r2 * Math.sqrt(r2));
      ax2 += dx * invR3;
      ay2 += dy * invR3;
      az2 += dz * invR3;
    }
    vx += ax2 * stepDt * 0.5;
    vy += ay2 * stepDt * 0.5;
    vz += az2 * stepDt * 0.5;

    // Swept segment-sphere check so preview stops right at predicted surface
    const segDx = x - prevX;
    const segDy = y - prevY;
    const segDz = z - prevZ;
    const segLenSq = segDx * segDx + segDy * segDy + segDz * segDz;

    for (let j = 0; j < attractors.length; j++) {
      const a = attractors[j];
      const cx = a.x + a.vx * tEnd;
      const cy = a.y + a.vy * tEnd;
      const cz = a.z + a.vz * tEnd;
      const tProj =
        segLenSq > 1e-8
          ? Math.max(
              0,
              Math.min(
                1,
                ((cx - prevX) * segDx + (cy - prevY) * segDy + (cz - prevZ) * segDz) /
                  segLenSq,
              ),
            )
          : 0;
      const px = prevX + segDx * tProj;
      const py = prevY + segDy * tProj;
      const pz = prevZ + segDz * tProj;
      const distToCenter = Math.hypot(px - cx, py - cy, pz - cz);
      if (distToCenter <= a.radius + 0.6) {
        const pt = {x: px, y: py, z: pz};
        points.push(pt);
        impactBodyId = a.id;
        impactBodyName = a.name;
        impactPoint = pt;
        return {points, impactBodyId, impactBodyName, impactPoint};
      }
    }

    points.push({x, y, z});
  }

  return {points, impactBodyId, impactBodyName, impactPoint};
}

export interface SurfaceImpactEvent {
  bodyId: string;
  hitX: number;
  hitY: number;
  hitZ: number;
  relDirX?: number;
  relDirY?: number;
  relDirZ?: number;
  radiusFrac: number;
  heatIntensity: number;
  isLandingMark?: boolean;
  isRingHit?: boolean;
  rocketVariant?: RocketVariant;
  prevHp?: number;
  nextHp?: number;
}

export type BlastAudioCategory =
  | 'small_asteroid'
  | 'small_planet'
  | 'large_planet'
  | 'star_merger'
  | 'rocket_nuclear'
  | 'rocket_destroyer'
  | 'meteor_impact'
  | 'planet_impact';

export interface BlastEvent {
  kind: 'collision' | 'shatter' | 'rocket' | 'bh_swallow' | 'bh_mega';
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  intensity: number;
  bhId?: string;
  audioCategory?: BlastAudioCategory;
}

export interface StepBatchResult {
  removedIds: Set<string>;
  collisionIntensity: number;
  lastEventMessage: string | null;
  lastHitBodyId: string | null;
  lastCollisionEnergyJ: number | null;
  impactEvents: SurfaceImpactEvent[];
  blastEvents: BlastEvent[];
}

function segmentToPointDistSq(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): {distSq: number; hitX: number; hitY: number; hitZ: number} {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const lenSq = dx * dx + dy * dy + dz * dz;
  const t =
    lenSq > 1e-9
      ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy + (cz - az) * dz) / lenSq))
      : 0;
  const px = ax + dx * t;
  const py = ay + dy * t;
  const pz = az + dz * t;
  const ex = px - cx;
  const ey = py - cy;
  const ez = pz - cz;
  return {distSq: ex * ex + ey * ey + ez * ez, hitX: px, hitY: py, hitZ: pz};
}

/**
 * 4th-order Symplectic Yoshida N-Body physics + hierarchical moon orbits + asteroid/Kuiper belts
 * + continuous per-substep swept gravity & collision physics for rockets.
 */
export function stepPhysicsBatch3D(
  bodies: CelestialBody[],
  particles: DebrisParticle[],
  shockwaves: Shockwave[],
  totalSimDt: number,
  visualDt: number,
  substeps: number,
  collisionsEnabled: boolean,
  beltObjects?: BeltObject[],
  gravityMultiplier = 1,
  collisionMode: CollisionMode = 'merge',
  auWorldUnits = AU_IN_WORLD_UNITS,
): StepBatchResult {
  const removedIds = new Set<string>();
  const impactEvents: SurfaceImpactEvent[] = [];
  const blastEvents: BlastEvent[] = [];
  let collisionIntensity = 0;
  let lastEventMessage: string | null = null;
  let lastHitBodyId: string | null = null;
  let lastCollisionEnergyJ: number | null = null;
  const gEff = G_CONST * Math.max(0, gravityMultiplier);

  // 1. Separate free N-Body objects vs hierarchical parent-bound moons
  const freeBodies: CelestialBody[] = [];
  const moons: CelestialBody[] = [];
  let starCount = 0;
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (b.kind === 'sun') starCount++;
    if (b.parentId) {
      moons.push(b);
    } else {
      freeBodies.push(b);
    }
  }

  const hasSeverePerturbation =
    starCount > 1 ||
    freeBodies.some(
      (b) =>
        b.kind === 'blackhole' ||
        (b.kind === 'sun' && b.userPerturbed) ||
        (b.kind !== 'sun' && b.mass > 5000),
    );

  // 2. Integrate free N-Body objects (Sun, Planets, Pluto, Rockets, Black Holes, Detached Moons/Asteroids)
  const n = Math.min(freeBodies.length, MAX_FLAT_BODIES);
  const rocketPrevX = new Float64Array(n);
  const rocketPrevY = new Float64Array(n);
  const rocketPrevZ = new Float64Array(n);
  const rocketRetired = new Uint8Array(n);

  const resolveRocketHit = (
    rIdx: number,
    target: CelestialBody,
    hitX: number,
    hitY: number,
    hitZ: number,
  ) => {
    const rocket = freeBodies[rIdx];
    const rvx = rIdx >= 0 ? bufVx[rIdx] : rocket.vx;
    const rvy = rIdx >= 0 ? bufVy[rIdx] : rocket.vy;
    const rvz = rIdx >= 0 ? bufVz[rIdx] : rocket.vz;
    const variant: RocketVariant = rocket.rocketVariant ?? 'explorer';

    if (rIdx >= 0) rocketRetired[rIdx] = 1;
    removedIds.add(rocket.id);
    lastHitBodyId = target.id;

    // Exact surface impact normal from target center
    let dirX = hitX - target.x;
    let dirY = hitY - target.y;
    let dirZ = hitZ - target.z;
    const dirLen = Math.hypot(dirX, dirY, dirZ);
    if (dirLen > 0.0001) {
      dirX /= dirLen;
      dirY /= dirLen;
      dirZ /= dirLen;
    } else if (rocket.rocketTargetLocalOffset) {
      const ox = rocket.rocketTargetLocalOffset.x;
      const oy = rocket.rocketTargetLocalOffset.y;
      const oz = rocket.rocketTargetLocalOffset.z;
      const oLen = Math.max(0.0001, Math.hypot(ox, oy, oz));
      dirX = ox / oLen;
      dirY = oy / oLen;
      dirZ = oz / oLen;
    } else {
      dirX = 0;
      dirY = 0;
      dirZ = 1;
    }

    const surfHitX = target.x + dirX * target.radius;
    const surfHitY = target.y + dirY * target.radius;
    const surfHitZ = target.z + dirZ * target.radius;

    const isGuidedRealTime = Boolean(rocket.rocketFlightDurationSec);
    const relSpeed = Math.hypot(rvx - target.vx, rvy - target.vy, rvz - target.vz);
    const speedFactor = isGuidedRealTime
      ? 1.0
      : Math.max(0.75, Math.min(2.2, relSpeed / 14));

    // Tiny orbital impulse only for explosive warheads (explorer lands softly)
    if (target.kind !== 'sun' && target.kind !== 'blackhole' && variant !== 'explorer') {
      const warheadImpulseMass = variant === 'nuclear' ? 0.025 : 0.006;
      const denom = Math.max(0.25, target.mass);
      const kick = Math.min(0.25, (warheadImpulseMass * speedFactor) / denom);
      const tIdx = freeBodies.indexOf(target);
      const rDirX = -dirX;
      const rDirY = -dirY;
      const rDirZ = -dirZ;
      const dvx = rDirX * 12 * kick;
      const dvy = rDirY * 12 * kick;
      const dvz = rDirZ * 12 * kick;
      if (tIdx >= 0) {
        bufVx[tIdx] += dvx;
        bufVy[tIdx] += dvy;
        bufVz[tIdx] += dvz;
      } else {
        target.vx += dvx;
        target.vy += dvy;
        target.vz += dvz;
      }
      target.userPerturbed = true;
    }

    if (target.kind === 'blackhole') {
      spawnExplosion3D(
        particles,
        shockwaves,
        surfHitX,
        surfHitY,
        surfHitZ,
        target.vx,
        target.vy,
        target.vz,
        '#c084fc',
        Math.max(8.5, target.radius * 1.15),
        88,
        false,
      );
      blastEvents.push({
        kind: 'bh_swallow',
        x: target.x,
        y: target.y,
        z: target.z,
        radius: Math.max(10, target.radius * 1.65),
        color: '#c084fc',
        intensity: 1.55,
        bhId: target.id,
      });
      target.lastRocketHitInfo = `${target.name}: Menelan ${rocket.name}`;
      lastEventMessage = `${rocket.name} tersedot masuk ke ${target.name}!`;
      return;
    }

    const dmg = computeRocketDamage(target, variant);
    const prevHp = target.hp ?? 100;
    const nextHp = Math.max(0, prevHp - dmg);

    if (variant === 'explorer') {
      if (target.kind !== 'sun') {
        impactEvents.push({
          bodyId: target.id,
          hitX: surfHitX,
          hitY: surfHitY,
          hitZ: surfHitZ,
          relDirX: dirX,
          relDirY: dirY,
          relDirZ: dirZ,
          radiusFrac: 0.015,
          heatIntensity: 0,
          isLandingMark: true,
          rocketVariant: variant,
          prevHp,
          nextHp: prevHp,
        });
      }
      target.lastRocketHitInfo =
        target.kind === 'sun'
          ? `${target.name}: Penjelajah terbakar di fotosfer (0% damage)`
          : `${target.name}: ${Math.round(prevHp)}% HP (Mendarat Penjelajah — 0% damage)`;
    } else if (dmg > 0) {
      target.hp = nextHp;
      target.maxHp = target.maxHp ?? 100;
      target.rocketHits = (target.rocketHits ?? 0) + 1;
      const isNuclear = variant === 'nuclear';
      target.temperatureC = Math.min(
        2800,
        target.temperatureC + (isNuclear ? dmg * 1.85 : dmg * 1.15),
      );
      impactEvents.push({
        bodyId: target.id,
        hitX: surfHitX,
        hitY: surfHitY,
        hitZ: surfHitZ,
        relDirX: dirX,
        relDirY: dirY,
        relDirZ: dirZ,
        radiusFrac: isNuclear ? 0.056 : 0.022,
        heatIntensity: isNuclear ? 0.44 : 0.12,
        rocketVariant: variant,
        prevHp,
        nextHp,
      });
      const hitLabel = isNuclear ? 'Nuklir' : 'Penghancur';
      target.lastRocketHitInfo = `${target.name}: ${Math.round(prevHp)}% HP → ${Math.round(nextHp)}% HP (Kena 1x ${hitLabel})`;
    }

    // Impact fireball, crater sparks & shockwave scaled proportionally to warhead
    const isNuclear = variant === 'nuclear';
    const isSmallDestroyer = variant === 'small_destroyer';
    const blastRadius = isNuclear
      ? Math.max(3.8, target.radius * 0.68)
      : isSmallDestroyer
        ? Math.max(1.6, target.radius * 0.24)
        : Math.max(0.9, target.radius * 0.14);
    const sparkCount = isNuclear ? 84 : isSmallDestroyer ? 34 : 16;
    const blastCol = isNuclear ? '#fde047' : isSmallDestroyer ? '#fb923c' : '#7dd3fc';

    spawnExplosion3D(
      particles,
      shockwaves,
      surfHitX,
      surfHitY,
      surfHitZ,
      target.vx,
      target.vy,
      target.vz,
      blastCol,
      blastRadius,
      sparkCount,
      isNuclear && nextHp <= 0,
    );

    if (isNuclear || isSmallDestroyer || nextHp <= 0) {
      blastEvents.push({
        kind: nextHp <= 0 ? 'shatter' : 'rocket',
        x: surfHitX,
        y: surfHitY,
        z: surfHitZ,
        radius: nextHp <= 0 ? Math.max(10, target.radius * 1.9) : blastRadius,
        color: blastCol,
        intensity: nextHp <= 0 ? 1.95 : isNuclear ? 1.35 : 0.45,
        audioCategory:
          nextHp <= 0
            ? target.kind === 'moon' || target.kind === 'asteroid' || target.kind === 'dwarf'
              ? 'small_asteroid'
              : target.mass >= 15
                ? 'large_planet'
                : 'small_planet'
            : isNuclear
              ? 'rocket_nuclear'
              : 'rocket_destroyer',
      });
    }

    collisionIntensity = Math.max(
      collisionIntensity,
      isNuclear ? 0.85 : isSmallDestroyer ? 0.25 : 0.05,
    );

    if (dmg === 0) {
      lastEventMessage =
        target.kind === 'sun'
          ? `${rocket.name} terbakar di permukaan ${target.name}!`
          : `${rocket.name} mendarat di ${target.name} (${Math.round(prevHp)}% HP — tanpa kerusakan).`;
      return;
    }

    if (nextHp <= 0) {
      removedIds.add(target.id);
      shatterBodyIntoDebris(
        target,
        beltObjects,
        particles,
        shockwaves,
        target.kind === 'moon' || target.kind === 'asteroid' ? 12 : 24,
        isNuclear ? 1.45 : 1.0,
      );
      lastEventMessage = `HANCUR! ${target.name} hancur menjadi serpihan asteroid!`;
    } else {
      const hitLabel = isNuclear ? 'Nuklir' : 'Penghancur';
      lastEventMessage = `${target.name}: ${Math.round(prevHp)}% → ${Math.round(nextHp)}% HP (Kena 1x ${hitLabel})`;
    }
  };

  if (n > 0 && totalSimDt !== 0) {
    for (let i = 0; i < n; i++) {
      const b = freeBodies[i];
      const isGuidedRocket =
        b.kind === 'rocket' &&
        !b.parentId &&
        Boolean(b.rocketFlightDurationSec);
      bufX[i] = b.x;
      bufY[i] = b.y;
      bufZ[i] = b.z;
      bufVx[i] = b.vx;
      bufVy[i] = b.vy;
      bufVz[i] = b.vz;
      bufMass[i] = b.mass;
      bufPinned[i] =
        (b.kind === 'sun' && !hasSeverePerturbation) || isGuidedRocket ? 1 : 0;
      bufUserPerturbed[i] = b.userPerturbed ? 1 : 0;
      bufRadius[i] = b.radius;
      bufIsCompact[i] =
        b.kind === 'planet' ||
        b.kind === 'dwarf' ||
        b.kind === 'moon' ||
        b.kind === 'asteroid'
          ? 1
          : 0;
    }

    const safeSub = Math.max(1, substeps);
    const dt = totalSimDt / safeSub;

    for (let s = 0; s < safeSub; s++) {
      for (let i = 0; i < n; i++) {
        if (bufPinned[i] || rocketRetired[i]) continue;
        bufX[i] += Y_C1 * dt * bufVx[i];
        bufY[i] += Y_C1 * dt * bufVy[i];
        bufZ[i] += Y_C1 * dt * bufVz[i];
      }
      computeFlatAcc(n, gEff);
      for (let i = 0; i < n; i++) {
        if (bufPinned[i] || rocketRetired[i]) continue;
        bufVx[i] += Y_D1 * dt * bufAx[i];
        bufVy[i] += Y_D1 * dt * bufAy[i];
        bufVz[i] += Y_D1 * dt * bufAz[i];
      }

      for (let i = 0; i < n; i++) {
        if (bufPinned[i] || rocketRetired[i]) continue;
        bufX[i] += Y_C2 * dt * bufVx[i];
        bufY[i] += Y_C2 * dt * bufVy[i];
        bufZ[i] += Y_C2 * dt * bufVz[i];
      }
      computeFlatAcc(n, gEff);
      for (let i = 0; i < n; i++) {
        if (bufPinned[i] || rocketRetired[i]) continue;
        bufVx[i] += Y_D2 * dt * bufAx[i];
        bufVy[i] += Y_D2 * dt * bufAy[i];
        bufVz[i] += Y_D2 * dt * bufAz[i];
      }

      for (let i = 0; i < n; i++) {
        if (bufPinned[i] || rocketRetired[i]) continue;
        bufX[i] += Y_C3 * dt * bufVx[i];
        bufY[i] += Y_C3 * dt * bufVy[i];
        bufZ[i] += Y_C3 * dt * bufVz[i];
      }
      computeFlatAcc(n, gEff);
      for (let i = 0; i < n; i++) {
        if (bufPinned[i] || rocketRetired[i]) continue;
        bufVx[i] += Y_D3 * dt * bufAx[i];
        bufVy[i] += Y_D3 * dt * bufAy[i];
        bufVz[i] += Y_D3 * dt * bufAz[i];
      }

      for (let i = 0; i < n; i++) {
        if (bufPinned[i] || rocketRetired[i]) continue;
        bufX[i] += Y_C4 * dt * bufVx[i];
        bufY[i] += Y_C4 * dt * bufVy[i];
        bufZ[i] += Y_C4 * dt * bufVz[i];
      }

      // Free non-guided rockets (if any) still check swept collisions in sim time
      for (let i = 0; i < n; i++) {
        const rb = freeBodies[i];
        if (rocketRetired[i] || rb.kind !== 'rocket' || rb.rocketFlightDurationSec) continue;
        for (let j = 0; j < n; j++) {
          if (i === j || rocketRetired[j]) continue;
          const target = freeBodies[j];
          if (removedIds.has(target.id) || target.kind === 'rocket') continue;
          const hitR = target.radius + rb.radius * 0.45;
          const seg = segmentToPointDistSq(
            rocketPrevX[i],
            rocketPrevY[i],
            rocketPrevZ[i],
            bufX[i],
            bufY[i],
            bufZ[i],
            bufX[j],
            bufY[j],
            bufZ[j],
          );
          if (seg.distSq <= hitR * hitR) {
            resolveRocketHit(i, target, seg.hitX, seg.hitY, seg.hitZ);
            break;
          }
        }
      }
    }

    for (let i = 0; i < n; i++) {
      const b = freeBodies[i];
      if (b.kind === 'rocket' && b.rocketFlightDurationSec) continue;
      b.x = bufX[i];
      b.y = bufY[i];
      b.z = bufZ[i];
      b.vx = bufVx[i];
      b.vy = bufVy[i];
      b.vz = bufVz[i];
    }
  }

  // 3. Integrate Moons around their parent planet using 4th-order Symplectic Yoshida
  const bodyById = new Map<string, CelestialBody>(bodies.map((b) => [b.id, b]));
  if (moons.length > 0 && totalSimDt !== 0) {
    const mSub = Math.max(2, Math.min(120, Math.ceil(Math.abs(totalSimDt) / 0.15)));
    const mDt = totalSimDt / mSub;

    for (let i = 0; i < moons.length; i++) {
      const m = moons[i];
      const parent = m.parentId ? bodyById.get(m.parentId) : undefined;
      if (!parent) {
        // Parent lost — detach into solar space
        m.parentId = undefined;
        continue;
      }

      // Scale localGM dynamically with parent planet's mass AND global gravityMultiplier
      const gm =
        (m.localGm ?? 160) *
        (parent.mass / Math.max(0.0001, parent.baseMass)) *
        Math.max(0, gravityMultiplier);
      let rx = m.relX ?? m.x - parent.x;
      let ry = m.relY ?? m.y - parent.y;
      let rz = m.relZ ?? m.z - parent.z;
      let rvx = m.relVx ?? 0;
      let rvy = m.relVy ?? 0;
      let rvz = m.relVz ?? 0;

      for (let s = 0; s < mSub; s++) {
        rx += Y_C1 * mDt * rvx;
        ry += Y_C1 * mDt * rvy;
        rz += Y_C1 * mDt * rvz;
        let r2 = rx * rx + ry * ry + rz * rz + 0.04;
        let a = -gm / (r2 * Math.sqrt(r2));
        rvx += Y_D1 * mDt * rx * a;
        rvy += Y_D1 * mDt * ry * a;
        rvz += Y_D1 * mDt * rz * a;

        rx += Y_C2 * mDt * rvx;
        ry += Y_C2 * mDt * rvy;
        rz += Y_C2 * mDt * rvz;
        r2 = rx * rx + ry * ry + rz * rz + 0.04;
        a = -gm / (r2 * Math.sqrt(r2));
        rvx += Y_D2 * mDt * rx * a;
        rvy += Y_D2 * mDt * ry * a;
        rvz += Y_D2 * mDt * rz * a;

        rx += Y_C3 * mDt * rvx;
        ry += Y_C3 * mDt * rvy;
        rz += Y_C3 * mDt * rvz;
        r2 = rx * rx + ry * ry + rz * rz + 0.04;
        a = -gm / (r2 * Math.sqrt(r2));
        rvx += Y_D3 * mDt * rx * a;
        rvy += Y_D3 * mDt * ry * a;
        rvz += Y_D3 * mDt * rz * a;

        rx += Y_C4 * mDt * rvx;
        ry += Y_C4 * mDt * rvy;
        rz += Y_C4 * mDt * rvz;
      }

      m.relX = rx;
      m.relY = ry;
      m.relZ = rz;
      m.relVx = rvx;
      m.relVy = rvy;
      m.relVz = rvz;

      m.x = parent.x + rx;
      m.y = parent.y + ry;
      m.z = parent.z + rz;
      m.vx = parent.vx + rvx;
      m.vy = parent.vy + rvy;
      m.vz = parent.vz + rvz;

      const relDist = Math.hypot(rx, ry, rz);
      if ((m.userPerturbed && relDist > Math.max(parent.radius * 10 + 70, 145)) || (gravityMultiplier < 0.08 && relDist > Math.max(parent.radius * 12 + 80, 165))) {
        // Moon escaped parent planet's gravity well into open space!
        m.parentId = undefined;
      } else if (m.userPerturbed && relDist < parent.radius + m.radius * 0.7) {
        spawnExplosion3D(
          particles,
          shockwaves,
          m.x,
          m.y,
          m.z,
          parent.vx,
          parent.vy,
          parent.vz,
          m.color,
          m.radius,
          45,
          false,
        );
        removedIds.add(m.id);
        blastEvents.push({
          kind: 'collision',
          x: m.x,
          y: m.y,
          z: m.z,
          radius: Math.max(3, m.radius * 1.6),
          color: m.color,
          intensity: 0.85,
          audioCategory: 'small_asteroid',
        });
        collisionIntensity = Math.max(collisionIntensity, 0.9);
        lastEventMessage = `${m.name} menabrak ${parent.name}!`;
      }
    }
  }

  // 3b. Real-Time Guided Rocket Flight (1.65s - 3.8s visible flight regardless of timeScale!)
  const rRealDt = Math.min(0.05, Math.max(0.001, visualDt));
  for (let i = 0; i < freeBodies.length; i++) {
    const rocket = freeBodies[i];
    if (
      rocket.kind !== 'rocket' ||
      rocket.parentId ||
      removedIds.has(rocket.id) ||
      !rocket.rocketFlightDurationSec
    ) {
      continue;
    }

    const rIdx = i < n ? i : -1;
    const tgtBody = rocket.rocketTargetBodyId
      ? bodyById.get(rocket.rocketTargetBodyId)
      : undefined;

    // Co-move slightly with orbiting target body so high timeScale never leaves rocket behind
    if (tgtBody && !removedIds.has(tgtBody.id)) {
      if (rocket.rocketPrevTargetPos) {
        rocket.x += tgtBody.x - rocket.rocketPrevTargetPos.x;
        rocket.y += tgtBody.y - rocket.rocketPrevTargetPos.y;
        rocket.z += tgtBody.z - rocket.rocketPrevTargetPos.z;
      }
      rocket.rocketPrevTargetPos = {x: tgtBody.x, y: tgtBody.y, z: tgtBody.z};
    }

    const prevElapsed = rocket.rocketFlightElapsedSec ?? 0;
    const totalDur = Math.max(1.5, rocket.rocketFlightDurationSec);
    const nextElapsed = prevElapsed + rRealDt;
    rocket.rocketFlightElapsedSec = nextElapsed;

    const off = rocket.rocketTargetLocalOffset;
    const aimX =
      tgtBody && !removedIds.has(tgtBody.id)
        ? tgtBody.x + (off ? off.x : 0)
        : rocket.rocketTargetPoint
          ? rocket.rocketTargetPoint.x
          : rocket.x + rocket.vx;
    const aimY =
      tgtBody && !removedIds.has(tgtBody.id)
        ? tgtBody.y + (off ? off.y : 0)
        : rocket.rocketTargetPoint
          ? rocket.rocketTargetPoint.y
          : rocket.y + rocket.vy;
    const aimZ =
      tgtBody && !removedIds.has(tgtBody.id)
        ? tgtBody.z + (off ? off.z : 0)
        : rocket.rocketTargetPoint
          ? rocket.rocketTargetPoint.z
          : rocket.z + rocket.vz;

    const dxA = aimX - rocket.x;
    const dyA = aimY - rocket.y;
    const dzA = aimZ - rocket.z;
    const distA = Math.hypot(dxA, dyA, dzA);
    const remTime = Math.max(0.04, totalDur - prevElapsed);
    const desiredSpeed = Math.max(4, distA / remTime);

    if (distA > 0.001) {
      const progress = Math.min(1, nextElapsed / totalDur);
      // Gentle boost curve at launch that locks sharply onto target in final 40%
      const arcBoost = Math.max(0, 1 - progress * 1.6) * 0.14;
      const dirX = dxA / distA;
      const dirY = dyA / distA + arcBoost;
      const dirZ = dzA / distA;
      const dNorm = Math.max(0.001, Math.hypot(dirX, dirY, dirZ));
      const desVx = (dirX / dNorm) * desiredSpeed;
      const desVy = (dirY / dNorm) * desiredSpeed;
      const desVz = (dirZ / dNorm) * desiredSpeed;
      const steer = Math.min(1, rRealDt * (progress > 0.5 ? 14 : 6.5));
      rocket.vx += (desVx - rocket.vx) * steer;
      rocket.vy += (desVy - rocket.vy) * steer;
      rocket.vz += (desVz - rocket.vz) * steer;
    }

    const prevX = rocket.x;
    const prevY = rocket.y;
    const prevZ = rocket.z;
    rocket.x += rocket.vx * rRealDt;
    rocket.y += rocket.vy * rRealDt;
    rocket.z += rocket.vz * rRealDt;
    if (rIdx >= 0) {
      bufX[rIdx] = rocket.x;
      bufY[rIdx] = rocket.y;
      bufZ[rIdx] = rocket.z;
      bufVx[rIdx] = rocket.vx;
      bufVy[rIdx] = rocket.vy;
      bufVz[rIdx] = rocket.vz;
    }

    // Swept collision check against ALL bodies (planets, moons, stars, blackholes, asteroids)
    let hitAnyBody = false;
    const targetRingOffsetLen = off ? Math.hypot(off.x, off.y, off.z) : 0;
    const isTargetingRing =
      Boolean(tgtBody?.hasRings) &&
      targetRingOffsetLen > (tgtBody?.radius ?? 0) * 1.1;

    for (let j = 0; j < bodies.length; j++) {
      const target = bodies[j];
      if (
        target.id === rocket.id ||
        removedIds.has(target.id) ||
        target.kind === 'rocket'
      ) {
        continue;
      }
      // When specifically aiming at a planetary ring, only intercept on the planet globe itself if literally inside its surface
      const hitR =
        isTargetingRing && tgtBody && target.id === tgtBody.id
          ? target.radius * 0.96
          : target.radius + rocket.radius * 0.45;
      const seg = segmentToPointDistSq(
        prevX,
        prevY,
        prevZ,
        rocket.x,
        rocket.y,
        rocket.z,
        target.x,
        target.y,
        target.z,
      );
      if (seg.distSq <= hitR * hitR) {
        resolveRocketHit(rIdx, target, seg.hitX, seg.hitY, seg.hitZ);
        hitAnyBody = true;
        break;
      }
    }

    // Ring-target arrival detonation (explodes on the exact ring coordinate without touching planet center)
    if (!hitAnyBody && isTargetingRing && tgtBody && !removedIds.has(tgtBody.id)) {
      const segRing = segmentToPointDistSq(
        prevX,
        prevY,
        prevZ,
        rocket.x,
        rocket.y,
        rocket.z,
        aimX,
        aimY,
        aimZ,
      );
      const ringArriveR = Math.max(1.4, rocket.radius * 2.4);
      if (segRing.distSq <= ringArriveR * ringArriveR || nextElapsed >= totalDur) {
        const variant: RocketVariant = rocket.rocketVariant ?? 'explorer';
        const isNuclear = variant === 'nuclear';
        const isDestroyer = variant === 'small_destroyer';
        const bRadius = isNuclear ? 8.2 : isDestroyer ? 3.8 : 1.9;
        const bColor = isNuclear ? '#fde047' : isDestroyer ? '#fb923c' : '#7dd3fc';
        if (rIdx >= 0) rocketRetired[rIdx] = 1;
        removedIds.add(rocket.id);
        spawnExplosion3D(
          particles,
          shockwaves,
          aimX,
          aimY,
          aimZ,
          tgtBody.vx,
          tgtBody.vy,
          tgtBody.vz,
          bColor,
          bRadius,
          isNuclear ? 88 : isDestroyer ? 42 : 20,
          false,
        );
        blastEvents.push({
          kind: 'rocket',
          x: aimX,
          y: aimY,
          z: aimZ,
          radius: bRadius * 1.2,
          color: bColor,
          intensity: isNuclear ? 1.3 : isDestroyer ? 0.65 : 0.3,
          audioCategory: isNuclear
            ? 'rocket_nuclear'
            : isDestroyer
              ? 'rocket_destroyer'
              : undefined,
        });
        impactEvents.push({
          bodyId: tgtBody.id,
          hitX: aimX,
          hitY: aimY,
          hitZ: aimZ,
          radiusFrac: isNuclear ? 0.04 : 0.02,
          heatIntensity: isNuclear ? 0.35 : 0.12,
          isRingHit: true,
          rocketVariant: variant,
          prevHp: tgtBody.hp ?? 100,
          nextHp: tgtBody.hp ?? 100,
        });
        lastEventMessage = `${rocket.name} menghantam cincin ${tgtBody.name}!`;
        hitAnyBody = true;
      }
    }

    // Also resolve arrival if flight duration finished while targeting a body surface
    if (!hitAnyBody && tgtBody && !removedIds.has(tgtBody.id) && nextElapsed >= totalDur) {
      resolveRocketHit(rIdx, tgtBody, aimX, aimY, aimZ);
      hitAnyBody = true;
    }

    // Empty-space tap-to-target arrival detonation
    if (!hitAnyBody && rocket.rocketTargetPoint) {
      const tp = rocket.rocketTargetPoint;
      const arriveR = Math.max(1.2, rocket.radius * 2.5);
      const segTp = segmentToPointDistSq(
        prevX,
        prevY,
        prevZ,
        rocket.x,
        rocket.y,
        rocket.z,
        tp.x,
        tp.y,
        tp.z,
      );
      if (segTp.distSq <= arriveR * arriveR || nextElapsed >= totalDur) {
        const variant: RocketVariant = rocket.rocketVariant ?? 'explorer';
        const isNuclear = variant === 'nuclear';
        const isDestroyer = variant === 'small_destroyer';
        const bRadius = isNuclear ? 9.5 : isDestroyer ? 4.2 : 2.2;
        const bColor = isNuclear ? '#fde047' : isDestroyer ? '#fb923c' : '#38bdf8';
        if (rIdx >= 0) rocketRetired[rIdx] = 1;
        removedIds.add(rocket.id);
        spawnExplosion3D(
          particles,
          shockwaves,
          tp.x,
          tp.y,
          tp.z,
          0,
          0,
          0,
          bColor,
          bRadius,
          isNuclear ? 96 : isDestroyer ? 48 : 24,
          isNuclear,
        );
        blastEvents.push({
          kind: 'rocket',
          x: tp.x,
          y: tp.y,
          z: tp.z,
          radius: bRadius * 1.2,
          color: bColor,
          intensity: isNuclear ? 1.45 : isDestroyer ? 0.75 : 0.35,
          audioCategory: isNuclear
            ? 'rocket_nuclear'
            : isDestroyer
              ? 'rocket_destroyer'
              : undefined,
        });
        collisionIntensity = Math.max(
          collisionIntensity,
          isNuclear ? 0.95 : isDestroyer ? 0.35 : 0.1,
        );
        lastEventMessage = `${rocket.name} mencapai titik sasaran!`;
      }
    }
  }

  // 4. Integrate Asteroid Belt & Kuiper Belt around Sun (+ any active Black Holes)
  if (beltObjects && beltObjects.length > 0 && totalSimDt !== 0) {
    const sun = bodies.find((b) => b.kind === 'sun');
    const sunX = sun ? sun.x : 0;
    const sunY = sun ? sun.y : 0;
    const sunZ = sun ? sun.z : 0;
    const sunGM = gEff * (sun ? sun.mass : SUN_MASS);
    const blackHoles = freeBodies.filter((b) => b.kind === 'blackhole');

    const bSub = Math.max(1, Math.min(32, Math.ceil(Math.abs(totalSimDt) / 2.0)));
    const bDt = totalSimDt / bSub;

    for (let i = 0; i < beltObjects.length; i++) {
      const obj = beltObjects[i];
      if (obj.detached) continue;

      let x = obj.x;
      let y = obj.y;
      let z = obj.z;
      let vx = obj.vx;
      let vy = obj.vy;
      let vz = obj.vz;

      for (let s = 0; s < bSub; s++) {
        // Drift 1
        x += Y_C1 * bDt * vx;
        y += Y_C1 * bDt * vy;
        z += Y_C1 * bDt * vz;

        // Kick 1
        let dx = sunX - x;
        let dy = sunY - y;
        let dz = sunZ - z;
        let r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
        let a = sunGM / (r2 * Math.sqrt(r2));
        let ax = dx * a;
        let ay = dy * a;
        let az = dz * a;
        for (let h = 0; h < blackHoles.length; h++) {
          const bh = blackHoles[h];
          const bdx = bh.x - x;
          const bdy = bh.y - y;
          const bdz = bh.z - z;
          const br2 = bdx * bdx + bdy * bdy + bdz * bdz + 4;
          const ba = (gEff * bh.mass) / (br2 * Math.sqrt(br2));
          ax += bdx * ba;
          ay += bdy * ba;
          az += bdz * ba;
        }
        vx += Y_D1 * bDt * ax;
        vy += Y_D1 * bDt * ay;
        vz += Y_D1 * bDt * az;

        // Drift 2
        x += Y_C2 * bDt * vx;
        y += Y_C2 * bDt * vy;
        z += Y_C2 * bDt * vz;

        // Kick 2
        dx = sunX - x;
        dy = sunY - y;
        dz = sunZ - z;
        r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
        a = sunGM / (r2 * Math.sqrt(r2));
        ax = dx * a;
        ay = dy * a;
        az = dz * a;
        for (let h = 0; h < blackHoles.length; h++) {
          const bh = blackHoles[h];
          const bdx = bh.x - x;
          const bdy = bh.y - y;
          const bdz = bh.z - z;
          const br2 = bdx * bdx + bdy * bdy + bdz * bdz + 4;
          const ba = (gEff * bh.mass) / (br2 * Math.sqrt(br2));
          ax += bdx * ba;
          ay += bdy * ba;
          az += bdz * ba;
        }
        vx += Y_D2 * bDt * ax;
        vy += Y_D2 * bDt * ay;
        vz += Y_D2 * bDt * az;

        // Drift 3
        x += Y_C3 * bDt * vx;
        y += Y_C3 * bDt * vy;
        z += Y_C3 * bDt * vz;

        // Kick 3
        dx = sunX - x;
        dy = sunY - y;
        dz = sunZ - z;
        r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
        a = sunGM / (r2 * Math.sqrt(r2));
        ax = dx * a;
        ay = dy * a;
        az = dz * a;
        for (let h = 0; h < blackHoles.length; h++) {
          const bh = blackHoles[h];
          const bdx = bh.x - x;
          const bdy = bh.y - y;
          const bdz = bh.z - z;
          const br2 = bdx * bdx + bdy * bdy + bdz * bdz + 4;
          const ba = (gEff * bh.mass) / (br2 * Math.sqrt(br2));
          ax += bdx * ba;
          ay += bdy * ba;
          az += bdz * ba;
        }
        vx += Y_D3 * bDt * ax;
        vy += Y_D3 * bDt * ay;
        vz += Y_D3 * bDt * az;

        // Drift 4
        x += Y_C4 * bDt * vx;
        y += Y_C4 * bDt * vy;
        z += Y_C4 * bDt * vz;
      }

      // Check black hole swallowing belt objects (emit accretion flare + expanding cosmic wave)
      for (let h = 0; h < blackHoles.length; h++) {
        const bh = blackHoles[h];
        if (Math.hypot(bh.x - x, bh.y - y, bh.z - z) < bh.radius * 1.18) {
          obj.detached = true;
          spawnExplosion3D(
            particles,
            shockwaves,
            x,
            y,
            z,
            bh.vx,
            bh.vy,
            bh.vz,
            '#c084fc',
            Math.max(7.2, bh.radius * 0.95),
            28,
            false,
          );
          if (!blastEvents.some((ev) => ev.bhId === bh.id && ev.kind === 'bh_swallow')) {
            blastEvents.push({
              kind: 'bh_swallow',
              x: bh.x,
              y: bh.y,
              z: bh.z,
              radius: Math.max(10, bh.radius * 1.8),
              color: '#c084fc',
              intensity: 1.35,
              bhId: bh.id,
            });
          }
          break;
        }
      }

      obj.x = x;
      obj.y = y;
      obj.z = z;
      obj.vx = vx;
      obj.vy = vy;
      obj.vz = vz;
    }
  }

  // 5. Update 3D debris particles
  const pDt = Math.min(0.05, Math.max(0.004, visualDt));
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= pDt * (p.decayRate ?? 0.65);
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }

    for (let j = 0; j < freeBodies.length; j++) {
      const b = freeBodies[j];
      if (b.mass < 200) continue;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const dz = b.z - p.z;
      const dSq = dx * dx + dy * dy + dz * dz + 80;
      const invD3 = 1 / (dSq * Math.sqrt(dSq));
      const gPull = gEff * b.mass * invD3 * pDt * 0.25;
      p.vx += dx * gPull;
      p.vy += dy * gPull;
      p.vz += dz * gPull;
    }

    p.x += p.vx * pDt * 3.8;
    p.y += p.vy * pDt * 3.8;
    p.z += p.vz * pDt * 3.8;
  }

  // 6. Update 3D shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    if (sw.expandSpeed) {
      sw.radius = Math.min(sw.maxRadius, sw.radius + sw.expandSpeed * pDt);
    } else {
      const rate = sw.isStarburst ? 1.4 : 2.6;
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, pDt * rate);
    }
    const decay = sw.alphaDecay ?? (sw.isStarburst ? 0.24 : 0.68);
    sw.alpha -= pDt * decay;
    if (sw.alpha <= 0.015) {
      shockwaves.splice(i, 1);
    }
  }

  // 7. Collisions (Merge or Bounce) with Kinetic Energy E = 1/2 m v^2 + real craters & rocky ejecta
  const anyUserPerturbation = bodies.some((b) => b.userPerturbed);
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    if (removedIds.has(a.id)) continue;

    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (removedIds.has(b.id)) continue;

      if (
        (a.parentId && a.parentId === b.id && !a.userPerturbed) ||
        (b.parentId && b.parentId === a.id && !b.userPerturbed)
      ) {
        continue;
      }
      if (a.parentId && b.parentId && a.parentId === b.parentId && !a.userPerturbed && !b.userPerturbed) {
        continue;
      }

      const isBlackHolePair = a.kind === 'blackhole' || b.kind === 'blackhole';
      const isRocketPair = a.kind === 'rocket' || b.kind === 'rocket';
      if (isRocketPair && a.kind !== 'moon' && b.kind !== 'moon') {
        continue;
      }
      const pairInvolvedUserChange =
        a.userPerturbed || b.userPerturbed || hasSeverePerturbation;

      if (!pairInvolvedUserChange && !anyUserPerturbation) continue;
      if (!collisionsEnabled && !isBlackHolePair && !isRocketPair) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dy, dz);

      const triggerDist = isBlackHolePair
        ? Math.max(a.radius, b.radius) * 1.05 + Math.min(a.radius, b.radius) * 0.35
        : isRocketPair
          ? Math.max(a.radius, b.radius) + Math.min(a.radius, b.radius) * 0.45
          : (a.radius + b.radius) * 0.96;

      // Swept check across current batch motion so fast collisions never tunnel past each other
      const rvx = (b.vx - a.vx) * totalSimDt;
      const rvy = (b.vy - a.vy) * totalSimDt;
      const rvz = (b.vz - a.vz) * totalSimDt;
      const rSq = rvx * rvx + rvy * rvy + rvz * rvz;
      let closestDist = dist;
      if (dist >= triggerDist && rSq > 1e-6) {
        const tClose = Math.max(0, Math.min(1, ((dx * rvx + dy * rvy + dz * rvz) / rSq)));
        const px = dx - rvx * tClose;
        const py = dy - rvy * tClose;
        const pz = dz - rvz * tClose;
        closestDist = Math.hypot(px, py, pz);
      }

      if (closestDist < triggerDist) {
        if (isRocketPair) {
          const rocket = a.kind === 'rocket' ? a : b;
          const target = a.kind === 'rocket' ? b : a;
          const rIdx = freeBodies.indexOf(rocket);
          if (rIdx >= 0 && !rocketRetired[rIdx]) {
            resolveRocketHit(rIdx, target, rocket.x, rocket.y, rocket.z);
          }
          continue;
        }

        // Compute real SI Collision Kinetic Energy E = 1/2 * m_reduced * v_rel^2
        const vRelSim = Math.hypot(b.vx - a.vx, b.vy - a.vy, b.vz - a.vz);
        const vRelMs = computeSimVelocityToKmS(vRelSim, auWorldUnits) * 1000;
        const m1Kg = Math.max(1e12, a.mass * M_EARTH_KG);
        const m2Kg = Math.max(1e12, b.mass * M_EARTH_KG);
        const mRedKg = (m1Kg * m2Kg) / (m1Kg + m2Kg);
        const energyJ = 0.5 * mRedKg * vRelMs * vRelMs;
        lastCollisionEnergyJ = energyJ;

        const safeDist = Math.max(0.001, dist);
        const nx = dx / safeDist;
        const ny = dy / safeDist;
        const nz = dz / safeDist;
        const cx = a.x + nx * a.radius;
        const cy = a.y + ny * a.radius;
        const cz = a.z + nz * a.radius;

        const isMeteorHit =
          (a.kind === 'asteroid' && a.isIncomingImpactor) ||
          (b.kind === 'asteroid' && b.isIncomingImpactor);
        const pairMode: CollisionMode = isMeteorHit
          ? 'merge'
          : (a.impactorCollisionMode ?? b.impactorCollisionMode ?? collisionMode);

        // Gravitational binding energy helper U = 3GM^2 / (5R)
        const computeBindingEnergyJ = (body: CelestialBody): number => {
          const mKg = Math.max(1e12, body.mass * M_EARTH_KG);
          const rM = Math.max(1e4, body.diameterKm * 0.5 * 1000);
          return (0.6 * G_SI * mKg * mKg) / rM;
        };

        if (pairMode === 'bounce' && !isBlackHolePair) {
          // True 3D momentum-conserving elastic/restitution bounce + energy-scaled craters & shattering
          const vRelDotN =
            (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
          if (vRelDotN < 0) {
            const restitution = 0.8;
            const invMassA = 1 / Math.max(0.0001, a.mass);
            const invMassB = 1 / Math.max(0.0001, b.mass);
            const jImp = (-(1 + restitution) * vRelDotN) / (invMassA + invMassB);
            a.vx -= jImp * invMassA * nx;
            a.vy -= jImp * invMassA * ny;
            a.vz -= jImp * invMassA * nz;
            b.vx += jImp * invMassB * nx;
            b.vy += jImp * invMassB * ny;
            b.vz += jImp * invMassB * nz;
          }
          // Separate spheres cleanly so they don't tunnel/re-trigger continuously
          const overlap = Math.max(0.35, triggerDist * 1.12 - dist);
          const ratioA = b.mass / Math.max(0.0001, a.mass + b.mass);
          const ratioB = a.mass / Math.max(0.0001, a.mass + b.mass);
          a.x -= nx * overlap * ratioA;
          a.y -= ny * overlap * ratioA;
          a.z -= nz * overlap * ratioA;
          b.x += nx * overlap * ratioB;
          b.y += ny * overlap * ratioB;
          b.z += nz * overlap * ratioB;

          const uA = computeBindingEnergyJ(a);
          const uB = computeBindingEnergyJ(b);
          const ratioBindA = energyJ / Math.max(1e24, uA);
          const ratioBindB = energyJ / Math.max(1e24, uB);
          const dmgA =
            a.kind === 'sun'
              ? 0
              : Math.round(Math.min(100, Math.max(16, 85 * Math.pow(ratioBindA, 0.42))));
          const dmgB =
            b.kind === 'sun'
              ? 0
              : Math.round(Math.min(100, Math.max(16, 85 * Math.pow(ratioBindB, 0.42))));

          const heatA = Math.min(2600, 260 + Math.pow(ratioBindA, 0.45) * 650);
          const heatB = Math.min(2600, 260 + Math.pow(ratioBindB, 0.45) * 650);
          a.temperatureC = Math.min(3400, a.temperatureC + heatA);
          b.temperatureC = Math.min(3400, b.temperatureC + heatB);
          a.userPerturbed = true;
          b.userPerturbed = true;
          a.hp = Math.max(0, (a.hp ?? 100) - dmgA);
          b.hp = Math.max(0, (b.hp ?? 100) - dmgB);

          // Check catastrophic shattering on violent bounces
          const craterFrac = Math.max(0.18, Math.min(0.4, 0.16 + Math.pow(Math.max(ratioBindA, ratioBindB), 0.25) * 0.12));
          if (a.hp <= 0 && a.kind !== 'sun') {
            removedIds.add(a.id);
            shatterBodyIntoDebris(a, beltObjects, particles, shockwaves, 28, 1.35);
          } else if (a.kind !== 'sun') {
            impactEvents.push({
              bodyId: a.id,
              hitX: cx,
              hitY: cy,
              hitZ: cz,
              radiusFrac: craterFrac,
              heatIntensity: 1.35,
            });
          }

          if (b.hp <= 0 && b.kind !== 'sun') {
            removedIds.add(b.id);
            shatterBodyIntoDebris(b, beltObjects, particles, shockwaves, 28, 1.35);
          } else if (b.kind !== 'sun') {
            impactEvents.push({
              bodyId: b.id,
              hitX: cx,
              hitY: cy,
              hitZ: cz,
              radiusFrac: craterFrac,
              heatIntensity: 1.35,
            });
          }

          const ejectaCount = ratioBindA > 0.8 || ratioBindB > 0.8 ? 20 : 12;
          if (beltObjects) {
            for (let f = 0; f < ejectaCount; f++) {
              const theta = Math.random() * Math.PI * 2;
              const phi = (Math.random() - 0.5) * 0.95;
              const sp = 2.4 + Math.random() * 5.2;
              beltObjects.push({
                id: `ejecta-${Date.now()}-${f}-${i}-${j}`,
                name: `Pecahan Tabrakan #${f + 1}`,
                belt: 'asteroid',
                x: cx + (Math.random() - 0.5) * 2.5,
                y: cy + (Math.random() - 0.5) * 2.5,
                z: cz + (Math.random() - 0.5) * 2.5,
                vx: (a.vx + b.vx) * 0.5 + Math.cos(theta) * Math.cos(phi) * sp,
                vy: (a.vy + b.vy) * 0.5 + Math.sin(phi) * sp,
                vz: (a.vz + b.vz) * 0.5 + Math.sin(theta) * Math.cos(phi) * sp,
                scale: 0.75 + Math.random() * 1.25,
                rotX: Math.random() * Math.PI,
                rotY: Math.random() * Math.PI,
                diameterKm: 280,
                mass: 0.0005,
                temperatureC: 850,
                gravityMs2: 0.1,
                rotationPeriodHours: 5,
                color: f % 2 === 0 ? a.color : b.color,
                detached: false,
              });
            }
          }

          spawnExplosion3D(
            particles,
            shockwaves,
            cx,
            cy,
            cz,
            (a.vx + b.vx) * 0.5,
            (a.vy + b.vy) * 0.5,
            (a.vz + b.vz) * 0.5,
            '#fb923c',
            Math.max(a.radius, b.radius) * 1.25,
            115,
            false,
          );
          const anyBounceShatter =
            (a.hp <= 0 && a.kind !== 'sun') || (b.hp <= 0 && b.kind !== 'sun');
          blastEvents.push({
            kind: anyBounceShatter ? 'shatter' : 'collision',
            x: cx,
            y: cy,
            z: cz,
            radius: Math.max(a.radius, b.radius) * (anyBounceShatter ? 2.2 : 1.5),
            color: anyBounceShatter ? '#fde047' : '#fb923c',
            intensity: anyBounceShatter ? 2.1 : 1.45,
            audioCategory: anyBounceShatter
              ? Math.max(a.mass, b.mass) >= 15
                ? 'large_planet'
                : 'small_planet'
              : 'planet_impact',
          });
          collisionIntensity = Math.max(collisionIntensity, 1.35);
          const shatteredNames = [
            a.hp <= 0 && a.kind !== 'sun' ? a.name : null,
            b.hp <= 0 && b.kind !== 'sun' ? b.name : null,
          ].filter(Boolean);
          lastEventMessage =
            shatteredNames.length > 0
              ? `TABRAKAN KERAS! ${shatteredNames.join(' & ')} HANCUR! (E = ${formatSci(energyJ)} J)`
              : `PANTULAN! ${a.name} ↔ ${b.name} (E = ${formatSci(energyJ)} J)`;
          continue;
        }

        // MERGE / METEOR IMPACT MODE (or Black Hole absorption)
        let survivor = a;
        let victim = b;

        if (b.kind === 'blackhole' && a.kind !== 'blackhole') {
          survivor = b;
          victim = a;
        } else if (
          !(a.kind === 'blackhole' && b.kind !== 'blackhole') &&
          b.mass > a.mass
        ) {
          survivor = b;
          victim = a;
        }

        const prevSurvMass = survivor.mass;
        const prevSurvRadius = survivor.radius;
        const isBhBhMerger =
          survivor.kind === 'blackhole' && victim.kind === 'blackhole';
        const isStarStarMerger =
          survivor.kind === 'sun' && victim.kind === 'sun';

        const totalMass = survivor.mass + victim.mass;
        survivor.vx = (survivor.vx * prevSurvMass + victim.vx * victim.mass) / totalMass;
        survivor.vy = (survivor.vy * prevSurvMass + victim.vy * victim.mass) / totalMass;
        survivor.vz = (survivor.vz * prevSurvMass + victim.vz * victim.mass) / totalMass;
        survivor.mass = isBhBhMerger ? totalMass * 0.96 : totalMass;
        survivor.userPerturbed = true;

        const isIceVictim =
          victim.meteorKind === 'ice' ||
          survivor.meteorKind === 'ice' ||
          victim.meteorKind === 'comet' ||
          survivor.meteorKind === 'comet';
        const isIronVictim = victim.meteorKind === 'iron' || survivor.meteorKind === 'iron';
        const uSurv = computeBindingEnergyJ(survivor);
        const bindRatio = energyJ / Math.max(1e24, uSurv);

        let targetShattered = false;
        if (survivor.kind === 'planet' || survivor.kind === 'dwarf' || survivor.kind === 'moon') {
          const isRockyWorld =
            survivor.mass < 14 &&
            survivor.textureKind !== 'jupiter' &&
            survivor.textureKind !== 'saturn' &&
            survivor.textureKind !== 'uranus' &&
            survivor.textureKind !== 'neptune';

          const sizeBoost =
            victim.meteorSize === 'giant'
              ? 1.45
              : victim.meteorSize === 'large'
                ? 1.15
                : 1.0;

          const hpLoss = Math.round(
            Math.min(
              100,
              Math.max(
                victim.kind === 'asteroid' ? 10 : 28,
                92 * Math.pow(bindRatio, 0.45) * sizeBoost,
              ),
            ),
          );

          survivor.radius = Math.min(
            24,
            Math.cbrt(Math.pow(survivor.radius, 3) + Math.pow(victim.radius, 3) * (victim.kind === 'asteroid' ? 0.15 : 0.72)),
          );
          survivor.diameterKm = Math.round(
            survivor.baseDiameterKm * (survivor.radius / Math.max(0.2, survivor.baseRadius)),
          );
          survivor.gravityMs2 = computeSurfaceGravity(survivor) * Math.max(0, gravityMultiplier);

          const rawHeat = isIceVictim
            ? Math.min(620, 60 + Math.pow(bindRatio, 0.45) * 420)
            : Math.min(2800, 140 + Math.pow(bindRatio, 0.45) * 950 + (isIronVictim ? 160 : 0));
          survivor.temperatureC = Math.min(3500, survivor.temperatureC + rawHeat);
          const prevHp = survivor.hp ?? 100;
          const isPlanetMerge = victim.kind === 'planet' || victim.kind === 'dwarf';
          const effectiveHpLoss = isPlanetMerge && bindRatio < 3.4 ? Math.min(76, hpLoss) : hpLoss;
          survivor.hp = Math.max(0, prevHp - effectiveHpLoss);

          // Giant/Fast meteor or extreme hypervelocity (bindRatio >= 3.4) shatters rocky worlds completely!
          const catastrophicPlanetSmash =
            isPlanetMerge && (bindRatio >= 3.4 || (prevHp <= 30 && bindRatio >= 1.3));
          const catastrophicMeteorSmash =
            victim.kind === 'asteroid' &&
            survivor.hp <= 0 &&
            (isRockyWorld || victim.meteorSize === 'giant');

          if (catastrophicPlanetSmash || catastrophicMeteorSmash) {
            survivor.hp = 0;
            targetShattered = true;
          } else {
            const craterFrac = Math.max(
              0.08,
              Math.min(
                0.44,
                victim.meteorSize === 'small'
                  ? 0.085
                  : victim.meteorSize === 'medium'
                    ? 0.14
                    : victim.meteorSize === 'large'
                      ? 0.22
                      : victim.meteorSize === 'giant'
                        ? 0.34
                        : 0.24 + Math.min(0.18, Math.pow(bindRatio, 0.3) * 0.12),
              ),
            );
            impactEvents.push({
              bodyId: survivor.id,
              hitX: cx,
              hitY: cy,
              hitZ: cz,
              radiusFrac: isIronVictim ? Math.min(0.45, craterFrac * 1.18) : craterFrac,
              heatIntensity: isIceVictim ? 0.65 : isIronVictim ? 1.65 : 1.35,
            });
          }
        } else if (survivor.kind === 'blackhole') {
          if (isBhBhMerger) {
            const massGrow = Math.max(1.06, survivor.mass / Math.max(1, prevSurvMass));
            const maxBaseR = Math.max(prevSurvRadius, victim.radius);
            survivor.radius = Math.min(
              85,
              Math.max(maxBaseR * 1.16, prevSurvRadius * Math.pow(massGrow, 0.72)),
            );
            const mergedRealSolar =
              ((survivor.realMassSolar ?? prevSurvMass / SUN_MASS) +
                (victim.realMassSolar ?? victim.mass / SUN_MASS)) *
              0.96;
            survivor.realMassSolar = mergedRealSolar;
            survivor.realMassSolarLabel = formatRealSolarMassLabel(mergedRealSolar);
            survivor.schwarzschildLabel = formatSchwarzschildFromSolarMass(mergedRealSolar);
            survivor.diameterKm = Math.round(
              Math.max(survivor.diameterKm, victim.diameterKm) * massGrow,
            );
            survivor.accretionIntensity = Math.min(
              2.6,
              Math.max(survivor.accretionIntensity ?? 1.0, victim.accretionIntensity ?? 1.0) +
                0.45,
            );
            const cleanBase = survivor.name.replace(/\s*\(Gabungan\)$/, '');
            survivor.name = `${cleanBase} (Gabungan)`;
          } else {
            const starBoost = victim.kind === 'sun' ? 0.3 : 0.14;
            survivor.radius = Math.min(
              85,
              prevSurvRadius + Math.min(4.8, victim.radius * starBoost),
            );
            survivor.accretionIntensity = Math.min(
              2.6,
              (survivor.accretionIntensity ?? 1.0) + (victim.kind === 'sun' ? 0.25 : 0.06),
            );
          }
        } else if (survivor.kind === 'sun') {
          const massGrow = Math.max(1.0, survivor.mass / Math.max(1, prevSurvMass));
          survivor.radius = Math.min(
            72,
            Math.cbrt(
              Math.pow(prevSurvRadius, 3) +
                Math.pow(victim.radius, 3) * (isStarStarMerger ? 0.92 : 0.08),
            ),
          );
          const radiusScale = survivor.radius / Math.max(0.5, prevSurvRadius);
          survivor.diameterKm = Math.round(survivor.diameterKm * radiusScale);
          survivor.starRadiusSolar = Number(
            ((survivor.starRadiusSolar ?? 1.0) * radiusScale).toFixed(2),
          );
          if (isStarStarMerger) {
            const baseMaxK = Math.max(
              survivor.starTempK ?? 5778,
              victim.starTempK ?? 5778,
            );
            const newTempK = Math.round(
              Math.min(34000, baseMaxK * Math.pow(massGrow, 0.38)),
            );
            survivor.starTempK = newTempK;
            survivor.temperatureC = newTempK - 273;
            survivor.color =
              newTempK >= 10000
                ? '#93c5fd'
                : newTempK >= 6800
                  ? '#fef9c3'
                  : '#fbbf24';
            survivor.glowColor = newTempK >= 10000 ? '#bfdbfe' : '#fde047';
            const cleanStar = survivor.name.replace(/\s*\(Gabungan\)$/, '');
            survivor.name = `${cleanStar} (Gabungan)`;
          } else {
            survivor.temperatureC = Math.min(34000, survivor.temperatureC + 140);
          }
        }

        const impactFlashColor = isIceVictim
          ? '#7dd3fc'
          : isIronVictim
            ? '#fde047'
            : victim.color;

        if (targetShattered) {
          shatterBodyIntoDebris(
            survivor,
            beltObjects,
            particles,
            shockwaves,
            32,
            1.45,
          );
          removedIds.add(survivor.id);
        } else if (isBhBhMerger) {
          // Concentric expanding gravitational-wave spacetime ripples + merger flash
          const gwMaxR = Math.max(950, survivor.radius * 44);
          shockwaves.push(
            {
              x: survivor.x,
              y: survivor.y,
              z: survivor.z,
              radius: Math.max(4, survivor.radius * 1.25),
              maxRadius: gwMaxR,
              color: '#38bdf8',
              alpha: 0.98,
              isStarburst: true,
              expandSpeed: 240,
              alphaDecay: 0.22,
            },
            {
              x: survivor.x,
              y: survivor.y,
              z: survivor.z,
              radius: Math.max(3, survivor.radius * 0.9),
              maxRadius: gwMaxR * 0.82,
              color: '#c084fc',
              alpha: 0.94,
              isStarburst: true,
              expandSpeed: 185,
              alphaDecay: 0.24,
            },
            {
              x: survivor.x,
              y: survivor.y,
              z: survivor.z,
              radius: Math.max(2, survivor.radius * 0.7),
              maxRadius: gwMaxR * 0.62,
              color: '#f8fafc',
              alpha: 0.88,
              isStarburst: true,
              expandSpeed: 135,
              alphaDecay: 0.26,
            },
          );
          spawnExplosion3D(
            particles,
            shockwaves,
            survivor.x,
            survivor.y,
            survivor.z,
            survivor.vx,
            survivor.vy,
            survivor.vz,
            '#a855f7',
            Math.max(18, survivor.radius * 2.1),
            165,
            true,
          );
        } else if (isStarStarMerger) {
          spawnExplosion3D(
            particles,
            shockwaves,
            cx,
            cy,
            cz,
            survivor.vx,
            survivor.vy,
            survivor.vz,
            '#fde047',
            Math.max(18, survivor.radius * 2.4),
            210,
            true,
          );
          spawnExplosion3D(
            particles,
            shockwaves,
            survivor.x,
            survivor.y,
            survivor.z,
            survivor.vx,
            survivor.vy,
            survivor.vz,
            '#38bdf8',
            Math.max(14, survivor.radius * 1.8),
            110,
            false,
          );
        } else if (survivor.kind !== 'blackhole' && survivor.kind !== 'sun') {
          const fragCount =
            victim.meteorSize === 'giant'
              ? 24
              : victim.meteorSize === 'large'
                ? 18
                : victim.kind === 'planet'
                  ? 18
                  : 10;
          shatterBodyIntoDebris(
            {
              ...victim,
              x: cx,
              y: cy,
              z: cz,
              vx: survivor.vx,
              vy: survivor.vy,
              vz: survivor.vz,
              color: impactFlashColor,
            },
            beltObjects,
            particles,
            shockwaves,
            fragCount,
            victim.kind === 'planet' ? 1.3 : 1.1,
          );
          if (isIceVictim) {
            spawnExplosion3D(
              particles,
              shockwaves,
              cx,
              cy,
              cz,
              survivor.vx,
              survivor.vy,
              survivor.vz,
              '#e0f2fe',
              Math.max(4, victim.radius * 1.9),
              48,
              false,
            );
          }
        } else if (survivor.kind === 'sun') {
          spawnExplosion3D(
            particles,
            shockwaves,
            cx,
            cy,
            cz,
            survivor.vx,
            survivor.vy,
            survivor.vz,
            '#fb923c',
            Math.max(8, survivor.radius * 1.15),
            64,
            false,
          );
        } else {
          spawnExplosion3D(
            particles,
            shockwaves,
            cx,
            cy,
            cz,
            survivor.vx,
            survivor.vy,
            survivor.vz,
            '#c084fc',
            Math.max(10, survivor.radius * 1.65),
            120,
            false,
          );
          spawnExplosion3D(
            particles,
            shockwaves,
            survivor.x,
            survivor.y,
            survivor.z,
            survivor.vx,
            survivor.vy,
            survivor.vz,
            '#fde047',
            Math.max(12, survivor.radius * 1.95),
            72,
            false,
          );
        }

        blastEvents.push({
          kind: isBhBhMerger
            ? 'bh_mega'
            : survivor.kind === 'blackhole'
              ? 'bh_swallow'
              : targetShattered || isStarStarMerger
                ? 'shatter'
                : 'collision',
          x: survivor.kind === 'blackhole' ? survivor.x : cx,
          y: survivor.kind === 'blackhole' ? survivor.y : cy,
          z: survivor.kind === 'blackhole' ? survivor.z : cz,
          radius: isBhBhMerger
            ? Math.max(26, survivor.radius * 3.2)
            : isStarStarMerger
              ? Math.max(24, survivor.radius * 3.0)
              : survivor.kind === 'blackhole'
                ? Math.max(12, survivor.radius * 2.5)
                : targetShattered
                  ? Math.max(12, survivor.radius * 2.2)
                  : Math.max(7, Math.max(survivor.radius, victim.radius) * 1.65),
          color: isBhBhMerger
            ? '#38bdf8'
            : isStarStarMerger
              ? '#fde047'
              : survivor.kind === 'blackhole'
                ? '#c084fc'
                : isIceVictim
                  ? '#7dd3fc'
                  : '#fb923c',
          intensity: isBhBhMerger
            ? 2.75
            : isStarStarMerger
              ? 2.6
              : survivor.kind === 'blackhole'
                ? 2.15
                : targetShattered
                  ? 2.25
                  : victim.kind === 'planet' || victim.meteorSize === 'giant'
                    ? 1.75
                    : 1.25,
          bhId: survivor.kind === 'blackhole' ? survivor.id : undefined,
          audioCategory: isStarStarMerger
            ? 'star_merger'
            : targetShattered
              ? survivor.kind === 'moon' ||
                survivor.kind === 'asteroid' ||
                survivor.kind === 'dwarf'
                ? 'small_asteroid'
                : survivor.mass >= 15
                  ? 'large_planet'
                  : 'small_planet'
              : victim.kind === 'asteroid'
                ? victim.meteorSize === 'giant'
                  ? 'large_planet'
                  : victim.meteorSize === 'large'
                    ? 'meteor_impact'
                    : 'small_asteroid'
                : 'planet_impact',
        });

        removedIds.add(victim.id);
        lastHitBodyId = targetShattered ? null : survivor.id;
        collisionIntensity = Math.max(
          collisionIntensity,
          isBhBhMerger
            ? 2.8
            : isStarStarMerger
              ? 2.5
              : targetShattered
                ? 2.2
                : survivor.kind === 'blackhole' || victim.kind === 'planet' || victim.meteorSize === 'giant'
                  ? 1.65
                  : victim.meteorSize === 'large'
                    ? 1.15
                    : 0.75,
        );

        lastEventMessage = isBhBhMerger
          ? `MERGER BLACK HOLE! ${victim.name} bergabung ke ${survivor.name} — gelombang gravitasi terpancar!`
          : isStarStarMerger
            ? `MERGER BINTANG! ${victim.name} + ${survivor.name} membentuk bintang raksasa lebih panas!`
            : survivor.kind === 'blackhole'
              ? `${victim.name} tersedot masuk ke ${survivor.name}!`
              : targetShattered
                ? `HANCUR TOTAL! ${victim.name} menghancurkan ${survivor.name} (E = ${formatSci(energyJ)} J)`
                : `TUMBUKAN! ${victim.name} → ${survivor.name} (E = ${formatSci(energyJ)} J)`;
      }
    }
  }

  return {
    removedIds,
    collisionIntensity,
    lastEventMessage,
    lastHitBodyId,
    lastCollisionEnergyJ,
    impactEvents,
    blastEvents,
  };
}

export function createSnapshot(
  bodies: CelestialBody[],
  particles: DebrisParticle[],
  shockwaves: Shockwave[],
  simYears: number,
): SimSnapshot {
  return {
    simYears,
    bodies: bodies.map((b) => ({
      ...b,
      trail: b.trail.slice(-36).map((pt) => ({...pt})),
    })),
    particles: particles.slice(0, 140).map((p) => ({...p})),
    shockwaves: shockwaves.map((s) => ({...s})),
  };
}

export function restoreSnapshot(snapshot: SimSnapshot): {
  bodies: CelestialBody[];
  particles: DebrisParticle[];
  shockwaves: Shockwave[];
  simYears: number;
} {
  return {
    simYears: snapshot.simYears,
    bodies: snapshot.bodies.map((b) => ({
      ...b,
      trail: b.trail.map((pt) => ({...pt})),
    })),
    particles: snapshot.particles.map((p) => ({...p})),
    shockwaves: snapshot.shockwaves.map((s) => ({...s})),
  };
}

/**
 * 3 Periodic Comets (Halley, Hale-Bopp, Encke) with true bound eccentric Keplerian orbits.
 * Tails only grow when approaching the Sun (< tailActivateDist) and vanish in deep space.
 */
export function createInitialComets(): CometObject[] {
  const mu = G_CONST * SUN_MASS;

  const specs = [
    {
      id: 'comet-halley',
      name: 'Komet Halley',
      rp: 126,
      ra: 1460,
      startAtPerihelion: true,
      angleRad: 0.72,
      incDeg: 18,
      retrograde: true,
      radius: 1.45,
      color: '#e0f2fe',
      tailColor: '#7dd3fc',
      tailActivateDist: 420,
      maxTailLength: 52,
    },
    {
      id: 'comet-encke',
      name: 'Komet Encke',
      rp: 84,
      ra: 680,
      startAtPerihelion: false,
      angleRad: 3.15,
      incDeg: 11.8,
      retrograde: false,
      radius: 1.25,
      color: '#f1f5f9',
      tailColor: '#bae6fd',
      tailActivateDist: 360,
      maxTailLength: 42,
    },
    {
      id: 'comet-hale-bopp',
      name: 'Komet Hale-Bopp',
      rp: 192,
      ra: 1860,
      startAtPerihelion: false,
      angleRad: 5.05,
      incDeg: 32,
      retrograde: false,
      radius: 1.65,
      color: '#fef9c3',
      tailColor: '#93c5fd',
      tailActivateDist: 460,
      maxTailLength: 62,
    },
  ];

  return specs.map((spec) => {
    const r0 = spec.startAtPerihelion ? spec.rp : spec.ra;
    const otherR = spec.startAtPerihelion ? spec.ra : spec.rp;
    // Vis-viva exact apse speed: v = sqrt(2 * mu * r_other / (r0 * (r0 + r_other)))
    const speed = Math.sqrt((2 * mu * otherR) / (r0 * (r0 + otherR))) * (spec.retrograde ? -1 : 1);

    const incRad = (spec.incDeg * Math.PI) / 180;
    const cosA = Math.cos(spec.angleRad);
    const sinA = Math.sin(spec.angleRad);
    const cosI = Math.cos(incRad);
    const sinI = Math.sin(incRad);

    const x = cosA * r0;
    const z = sinA * r0 * cosI;
    const y = sinA * r0 * sinI;

    const vx = -sinA * speed;
    const vz = cosA * speed * cosI;
    const vy = cosA * speed * sinI;

    return {
      id: spec.id,
      name: spec.name,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      radius: spec.radius,
      color: spec.color,
      tailColor: spec.tailColor,
      tailActivateDist: spec.tailActivateDist,
      maxTailLength: spec.maxTailLength,
    };
  });
}

/**
 * Integrates periodic comets using 4th-order Yoshida under Sun + Black Holes without touching planet/moon N-Body physics.
 */
export function stepComets3D(
  comets: CometObject[],
  bodies: CelestialBody[],
  totalSimDt: number,
  gravityMultiplier = 1,
): void {
  if (comets.length === 0 || totalSimDt === 0) return;

  const gEff = G_CONST * Math.max(0, gravityMultiplier);
  const sun = bodies.find((b) => b.kind === 'sun');
  const sunX = sun ? sun.x : 0;
  const sunY = sun ? sun.y : 0;
  const sunZ = sun ? sun.z : 0;
  const sunGM = gEff * (sun ? sun.mass : SUN_MASS);
  const blackHoles = bodies.filter((b) => b.kind === 'blackhole');

  const cSub = Math.max(2, Math.min(48, Math.ceil(Math.abs(totalSimDt) / 0.8)));
  const cDt = totalSimDt / cSub;

  for (let i = 0; i < comets.length; i++) {
    const c = comets[i];
    let x = c.x;
    let y = c.y;
    let z = c.z;
    let vx = c.vx;
    let vy = c.vy;
    let vz = c.vz;

    for (let s = 0; s < cSub; s++) {
      x += Y_C1 * cDt * vx;
      y += Y_C1 * cDt * vy;
      z += Y_C1 * cDt * vz;

      let dx = sunX - x;
      let dy = sunY - y;
      let dz = sunZ - z;
      let r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
      let a = sunGM / (r2 * Math.sqrt(r2));
      let ax = dx * a;
      let ay = dy * a;
      let az = dz * a;
      for (let h = 0; h < blackHoles.length; h++) {
        const bh = blackHoles[h];
        const bdx = bh.x - x;
        const bdy = bh.y - y;
        const bdz = bh.z - z;
        const br2 = bdx * bdx + bdy * bdy + bdz * bdz + 4;
        const ba = (gEff * bh.mass) / (br2 * Math.sqrt(br2));
        ax += bdx * ba;
        ay += bdy * ba;
        az += bdz * ba;
      }
      vx += Y_D1 * cDt * ax;
      vy += Y_D1 * cDt * ay;
      vz += Y_D1 * cDt * az;

      x += Y_C2 * cDt * vx;
      y += Y_C2 * cDt * vy;
      z += Y_C2 * cDt * vz;

      dx = sunX - x;
      dy = sunY - y;
      dz = sunZ - z;
      r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
      a = sunGM / (r2 * Math.sqrt(r2));
      ax = dx * a;
      ay = dy * a;
      az = dz * a;
      for (let h = 0; h < blackHoles.length; h++) {
        const bh = blackHoles[h];
        const bdx = bh.x - x;
        const bdy = bh.y - y;
        const bdz = bh.z - z;
        const br2 = bdx * bdx + bdy * bdy + bdz * bdz + 4;
        const ba = (gEff * bh.mass) / (br2 * Math.sqrt(br2));
        ax += bdx * ba;
        ay += bdy * ba;
        az += bdz * ba;
      }
      vx += Y_D2 * cDt * ax;
      vy += Y_D2 * cDt * ay;
      vz += Y_D2 * cDt * az;

      x += Y_C3 * cDt * vx;
      y += Y_C3 * cDt * vy;
      z += Y_C3 * cDt * vz;

      dx = sunX - x;
      dy = sunY - y;
      dz = sunZ - z;
      r2 = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
      a = sunGM / (r2 * Math.sqrt(r2));
      ax = dx * a;
      ay = dy * a;
      az = dz * a;
      for (let h = 0; h < blackHoles.length; h++) {
        const bh = blackHoles[h];
        const bdx = bh.x - x;
        const bdy = bh.y - y;
        const bdz = bh.z - z;
        const br2 = bdx * bdx + bdy * bdy + bdz * bdz + 4;
        const ba = (gEff * bh.mass) / (br2 * Math.sqrt(br2));
        ax += bdx * ba;
        ay += bdy * ba;
        az += bdz * ba;
      }
      vx += Y_D3 * cDt * ax;
      vy += Y_D3 * cDt * ay;
      vz += Y_D3 * cDt * az;

      x += Y_C4 * cDt * vx;
      y += Y_C4 * cDt * vy;
      z += Y_C4 * cDt * vz;
    }

    c.x = x;
    c.y = y;
    c.z = z;
    c.vx = vx;
    c.vy = vy;
    c.vz = vz;
  }
}

export interface PresetScenarioResult {
  id: PresetScenarioId;
  title: string;
  bodies: CelestialBody[];
  beltObjects: BeltObject[];
  comets: CometObject[];
  orbitGuideRadii: number[];
  auWorldUnits: number;
  initialFocusId?: string;
  initialCamPos: [number, number, number];
  toast: string;
}

export interface SearchableSpaceObject {
  name: string;
  presetId: PresetScenarioId;
  subtitle: string;
}

export const PRESET_SEARCH_CATALOG: SearchableSpaceObject[] = [
  {name: 'Matahari', presetId: 'solar', subtitle: 'Bintang Pusat Tata Surya'},
  {name: 'Merkurius', presetId: 'solar', subtitle: 'Planet Tata Surya (0.39 AU)'},
  {name: 'Venus', presetId: 'solar', subtitle: 'Planet Tata Surya (0.72 AU)'},
  {name: 'Bumi', presetId: 'solar', subtitle: 'Planet Tata Surya (1.00 AU · Layak Huni)'},
  {name: 'Bulan', presetId: 'solar', subtitle: 'Satelit Alami Bumi'},
  {name: 'Mars', presetId: 'solar', subtitle: 'Planet Tata Surya (1.52 AU)'},
  {name: 'Jupiter', presetId: 'solar', subtitle: 'Raksasa Gas (5.20 AU)'},
  {name: 'Saturnus', presetId: 'solar', subtitle: 'Raksasa Gas Bercincin (9.58 AU)'},
  {name: 'Uranus', presetId: 'solar', subtitle: 'Raksasa Es (19.2 AU)'},
  {name: 'Neptunus', presetId: 'solar', subtitle: 'Raksasa Es (30.1 AU)'},
  {name: 'Pluto', presetId: 'solar', subtitle: 'Planet Kerdil Sabuk Kuiper'},
  {name: 'TRAPPIST-1', presetId: 'trappist-1', subtitle: 'Bintang Katai Merah Ultra-Dingin'},
  {name: 'TRAPPIST-1 b', presetId: 'trappist-1', subtitle: 'Exoplanet Berbatu Panas (0.011 AU)'},
  {name: 'TRAPPIST-1 c', presetId: 'trappist-1', subtitle: 'Exoplanet Berbatu (0.016 AU)'},
  {name: 'TRAPPIST-1 d', presetId: 'trappist-1', subtitle: 'Exoplanet Zona Layak Huni Dalam'},
  {name: 'TRAPPIST-1 e', presetId: 'trappist-1', subtitle: 'Exoplanet Mirip Bumi (Zona Layak Huni)'},
  {name: 'TRAPPIST-1 f', presetId: 'trappist-1', subtitle: 'Exoplanet Es-Air (Zona Layak Huni)'},
  {name: 'TRAPPIST-1 g', presetId: 'trappist-1', subtitle: 'Exoplanet Super-Bumi (Zona Layak Huni)'},
  {name: 'TRAPPIST-1 h', presetId: 'trappist-1', subtitle: 'Exoplanet Es Dingin (0.062 AU)'},
  {name: 'Kepler-16A', presetId: 'kepler-16', subtitle: 'Bintang Primer Sistem Ganda Kepler-16'},
  {name: 'Kepler-16B', presetId: 'kepler-16', subtitle: 'Bintang Sekunder Sistem Ganda Kepler-16'},
  {name: 'Kepler-16 b', presetId: 'kepler-16', subtitle: 'Exoplanet Sirkumbiner (Orbit 2 Bintang)'},
];

export function createPresetScenario(presetId: PresetScenarioId): PresetScenarioResult {
  if (presetId === 'trappist-1') {
    const auWorldUnits = 4400;
    const starMassEarth = 0.0898 * SUN_MASS; // 29,899 M_earth
    const star: CelestialBody = {
      id: 'trappist-1-star',
      name: 'TRAPPIST-1',
      kind: 'sun',
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      mass: starMassEarth,
      baseMass: starMassEarth,
      radius: 16.5,
      baseRadius: 16.5,
      diameterKm: 165800,
      baseDiameterKm: 165800,
      temperatureC: 2293,
      baseTemperatureC: 2293,
      gravityMs2: 520,
      baseGravityMs2: 520,
      rotationPeriodHours: 79.2,
      rotationRate: 1.4,
      color: '#ea580c',
      glowColor: '#f97316',
      textureKind: 'sun',
      axialTiltRad: 0.04,
      trail: [],
      albedo: 0,
      starTempK: 2566,
      starRadiusSolar: 0.1192,
    };

    const specs = [
      {id: 'trappist-1b', name: 'TRAPPIST-1 b', au: 0.01154, mass: 1.374, rEarth: 1.116, albedo: 0.12, greenhouseK: 45, color: '#d97757', glow: '#fb923c', tex: 'rock' as PlanetTextureKind, angle: 0.4, inc: 0.8},
      {id: 'trappist-1c', name: 'TRAPPIST-1 c', au: 0.0158, mass: 1.308, rEarth: 1.097, albedo: 0.22, greenhouseK: 32, color: '#e2b17e', glow: '#fcd34d', tex: 'venus' as PlanetTextureKind, angle: 1.8, inc: 1.1},
      {id: 'trappist-1d', name: 'TRAPPIST-1 d', au: 0.02227, mass: 0.388, rEarth: 0.788, albedo: 0.26, greenhouseK: 18, color: '#c48f6e', glow: '#fdba74', tex: 'mars' as PlanetTextureKind, angle: 3.1, inc: 0.5},
      {id: 'trappist-1e', name: 'TRAPPIST-1 e', au: 0.02925, mass: 0.692, rEarth: 0.92, albedo: 0.30, greenhouseK: 28, color: '#38bdf8', glow: '#60a5fa', tex: 'earth' as PlanetTextureKind, angle: 4.3, inc: 0.2, cutaway: true},
      {id: 'trappist-1f', name: 'TRAPPIST-1 f', au: 0.03849, mass: 1.039, rEarth: 1.045, albedo: 0.34, greenhouseK: 30, color: '#7dd3fc', glow: '#bae6fd', tex: 'europa' as PlanetTextureKind, angle: 5.4, inc: 0.4},
      {id: 'trappist-1g', name: 'TRAPPIST-1 g', au: 0.04683, mass: 1.321, rEarth: 1.129, albedo: 0.36, greenhouseK: 32, color: '#93c5fd', glow: '#bfdbfe', tex: 'ice' as PlanetTextureKind, angle: 0.9, inc: 0.7},
      {id: 'trappist-1h', name: 'TRAPPIST-1 h', au: 0.06189, mass: 0.326, rEarth: 0.755, albedo: 0.48, greenhouseK: 6, color: '#cbd5e1', glow: '#e2e8f0', tex: 'pluto' as PlanetTextureKind, angle: 2.5, inc: 1.4},
    ];

    const bodies: CelestialBody[] = [star];
    const guideRadii: number[] = [];

    for (const sp of specs) {
      const dist = sp.au * auWorldUnits;
      guideRadii.push(dist);
      const incRad = (sp.inc * Math.PI) / 180;
      const x = Math.cos(sp.angle) * dist;
      const z = Math.sin(sp.angle) * dist * Math.cos(incRad);
      const y = Math.sin(sp.angle) * dist * Math.sin(incRad);
      const speed = Math.sqrt((G_CONST * starMassEarth) / dist);
      const vx = -Math.sin(sp.angle) * speed;
      const vz = Math.cos(sp.angle) * speed * Math.cos(incRad);
      const vy = Math.cos(sp.angle) * speed * Math.sin(incRad);

      const starRadM = 0.1192 * R_SUN_M;
      const distM = sp.au * AU_METERS;
      const tEqK = 2566 * Math.sqrt(starRadM / (2 * distM)) * Math.pow(1 - sp.albedo, 0.25);
      const tSurfC = Math.round(tEqK + sp.greenhouseK - 273.15);
      const diamKm = Math.round(12742 * sp.rEarth);
      const gSurf = (G_SI * (sp.mass * M_EARTH_KG)) / Math.pow(diamKm * 500, 2);

      bodies.push({
        id: sp.id,
        name: sp.name,
        kind: 'planet',
        x,
        y,
        z,
        vx,
        vy,
        vz,
        mass: sp.mass,
        baseMass: sp.mass,
        radius: 3.4 + sp.rEarth * 1.8,
        baseRadius: 3.4 + sp.rEarth * 1.8,
        diameterKm: diamKm,
        baseDiameterKm: diamKm,
        temperatureC: tSurfC,
        baseTemperatureC: tSurfC,
        gravityMs2: gSurf,
        baseGravityMs2: gSurf,
        rotationPeriodHours: 140,
        rotationRate: 0.45,
        color: sp.color,
        glowColor: sp.glow,
        textureKind: sp.tex,
        axialTiltRad: 0.04,
        trail: [],
        hp: 100,
        maxHp: 100,
        rocketHits: 0,
        albedo: sp.albedo,
        greenhouseK: sp.greenhouseK,
        pressureAtm: sp.id === 'trappist-1e' ? 1.2 : sp.id === 'trappist-1f' ? 2.1 : 0.6,
        hasCutaway: Boolean(sp.cutaway),
      });
    }

    return {
      id: 'trappist-1',
      title: 'Sistem Exoplanet TRAPPIST-1 (7 Dunia Berbatu)',
      bodies,
      beltObjects: [],
      comets: [],
      orbitGuideRadii: guideRadii,
      auWorldUnits,
      initialFocusId: 'trappist-1e',
      initialCamPos: [0, 240, 420],
      toast: 'Sistem TRAPPIST-1 aktif — 7 planet berbatu mengorbit katai merah!',
    };
  }

  if (presetId === 'earth-mars-collision') {
    const baseBodies = createInitialSolarSystem();
    const earth = baseBodies.find((b) => b.id === 'earth')!;
    const mars = baseBodies.find((b) => b.id === 'mars')!;
    // Position Mars right ahead/inward on a dramatic intercept course toward Earth (~5.5 seconds at 1x)
    const dirX = Math.cos(3.85);
    const dirZ = Math.sin(3.85);
    const offset = 52;
    mars.x = earth.x + dirX * offset;
    mars.y = earth.y + 1.5;
    mars.z = earth.z + dirZ * offset;
    // Aim velocity vector directly toward Earth's current motion plus intercept lead
    const closingSpeed = 4.6;
    mars.vx = earth.vx - dirX * closingSpeed;
    mars.vy = earth.vy - 0.12;
    mars.vz = earth.vz - dirZ * closingSpeed;
    mars.userPerturbed = true;
    earth.userPerturbed = true;

    return {
      id: 'earth-mars-collision',
      title: 'Skenario Tabrakan Bumi vs Mars',
      bodies: baseBodies,
      beltObjects: createInitialBeltObjects(160, 120),
      comets: [],
      orbitGuideRadii: ORBIT_GUIDE_RADII,
      auWorldUnits: AU_IN_WORLD_UNITS,
      initialFocusId: 'earth',
      initialCamPos: [earth.x + 85, 65, earth.z + 115],
      toast: 'Skenario Tabrakan Bumi vs Mars dimulai! Pantau energi kinetiknya!',
    };
  }

  if (presetId === 'kepler-16') {
    const auWorldUnits = 320;
    const mA = 0.6897 * SUN_MASS;
    const mB = 0.20255 * SUN_MASS;
    const mTotal = mA + mB;
    const sep = 62;
    const rA = (sep * mB) / mTotal;
    const rB = (sep * mA) / mTotal;
    const omega = Math.sqrt((G_CONST * mTotal) / Math.pow(sep, 3));

    const starA: CelestialBody = {
      id: 'kepler-16a',
      name: 'Kepler-16A',
      kind: 'sun',
      x: -rA,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: -rA * omega,
      mass: mA,
      baseMass: mA,
      radius: 17.5,
      baseRadius: 17.5,
      diameterKm: 903800,
      baseDiameterKm: 903800,
      temperatureC: 4177,
      baseTemperatureC: 4177,
      gravityMs2: 448,
      baseGravityMs2: 448,
      rotationPeriodHours: 840,
      rotationRate: 1.0,
      color: '#fb923c',
      glowColor: '#fdba74',
      textureKind: 'sun',
      axialTiltRad: 0.05,
      trail: [],
      userPerturbed: true,
      albedo: 0,
      starTempK: 4450,
      starRadiusSolar: 0.6489,
    };

    const starB: CelestialBody = {
      id: 'kepler-16b-star',
      name: 'Kepler-16B',
      kind: 'sun',
      x: rB,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: rB * omega,
      mass: mB,
      baseMass: mB,
      radius: 10.5,
      baseRadius: 10.5,
      diameterKm: 314800,
      baseDiameterKm: 314800,
      temperatureC: 3038,
      baseTemperatureC: 3038,
      gravityMs2: 1080,
      baseGravityMs2: 1080,
      rotationPeriodHours: 610,
      rotationRate: 1.3,
      color: '#ef4444',
      glowColor: '#f87171',
      textureKind: 'sun',
      axialTiltRad: 0.08,
      trail: [],
      userPerturbed: true,
      albedo: 0,
      starTempK: 3311,
      starRadiusSolar: 0.2262,
    };

    const planetDist = 0.7048 * auWorldUnits; // ~225 world units
    const planetSpeed = Math.sqrt((G_CONST * mTotal) / planetDist);
    const planetB: CelestialBody = {
      id: 'kepler-16b',
      name: 'Kepler-16 b',
      kind: 'planet',
      x: 0,
      y: 0,
      z: planetDist,
      vx: -planetSpeed,
      vy: 0,
      vz: 0,
      mass: 105.9,
      baseMass: 105.9,
      radius: 9.8,
      baseRadius: 9.8,
      diameterKm: 105800,
      baseDiameterKm: 105800,
      temperatureC: -85,
      baseTemperatureC: -85,
      gravityMs2: 15.1,
      baseGravityMs2: 15.1,
      rotationPeriodHours: 11.4,
      rotationRate: 1.5,
      color: '#d4a373',
      glowColor: '#fde68a',
      textureKind: 'saturn',
      hasRings: true,
      axialTiltRad: 0.34,
      trail: [],
      hp: 100,
      maxHp: 100,
      rocketHits: 0,
      albedo: 0.45,
      greenhouseK: 15,
      pressureAtm: 1000,
    };

    const outerPlanetDist = 1.25 * auWorldUnits;
    const outerPlanetSpeed = Math.sqrt((G_CONST * mTotal) / outerPlanetDist);
    const outerWorld: CelestialBody = {
      id: 'kepler-16c-sim',
      name: 'Kepler-16 Sirkum-II',
      kind: 'planet',
      x: outerPlanetDist * Math.cos(1.9),
      y: 8,
      z: outerPlanetDist * Math.sin(1.9),
      vx: -Math.sin(1.9) * outerPlanetSpeed,
      vy: 0,
      vz: Math.cos(1.9) * outerPlanetSpeed,
      mass: 2.1,
      baseMass: 2.1,
      radius: 5.2,
      baseRadius: 5.2,
      diameterKm: 15400,
      baseDiameterKm: 15400,
      temperatureC: -135,
      baseTemperatureC: -135,
      gravityMs2: 14.1,
      baseGravityMs2: 14.1,
      rotationPeriodHours: 21.5,
      rotationRate: 1.0,
      color: '#7dd3fc',
      glowColor: '#bae6fd',
      textureKind: 'ice',
      axialTiltRad: 0.18,
      trail: [],
      hp: 100,
      maxHp: 100,
      rocketHits: 0,
      albedo: 0.48,
      greenhouseK: 10,
      pressureAtm: 2.5,
    };

    return {
      id: 'kepler-16',
      title: 'Bintang Ganda Kepler-16 (Sirkumbiner)',
      bodies: [starA, starB, planetB, outerWorld],
      beltObjects: [],
      comets: [],
      orbitGuideRadii: [planetDist, outerPlanetDist],
      auWorldUnits,
      initialFocusId: 'kepler-16b',
      initialCamPos: [0, 290, 480],
      toast: 'Bintang Ganda Kepler-16 aktif — 2 bintang mengorbit pusat massa bersama!',
    };
  }

  return {
    id: 'solar',
    title: 'Tata Surya Penuh (8 Planet + Sabuk Asteroid & Kuiper)',
    bodies: createInitialSolarSystem(),
    beltObjects: createInitialBeltObjects(),
    comets: createInitialComets(),
    orbitGuideRadii: ORBIT_GUIDE_RADII,
    auWorldUnits: AU_IN_WORLD_UNITS,
    initialCamPos: [0, 520, 960],
    toast: 'Tata Surya dimuat — semua orbit berjalan dengan hukum Newton & Kepler',
  };
}
