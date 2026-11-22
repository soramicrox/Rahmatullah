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
  /** Planet structural integrity (100 = Sehat, <=55 = Retak, 0 = Hancur) */
  hp?: number;
  maxHp?: number;
  rocketHits?: number;
}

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
}

export interface SimSnapshot {
  simYears: number;
  bodies: CelestialBody[];
  particles: DebrisParticle[];
  shockwaves: Shockwave[];
}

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
  // Earth
  {
    id: 'moon',
    name: 'Bulan',
    parentId: 'earth',
    orbitRadius: 13.5,
    localGm: 160,
    mass: 0.0123,
    radius: 1.45,
    diameterKm: 3474,
    temperatureC: -20,
    gravityMs2: 1.62,
    rotationPeriodHours: 655.7,
    color: '#cbd5e1',
    glowColor: '#e2e8f0',
    textureKind: 'moon',
    angle: 0.8,
    inclinationDeg: 5.1,
  },
  // Mars
  {
    id: 'phobos',
    name: 'Phobos',
    parentId: 'mars',
    orbitRadius: 7.4,
    localGm: 65,
    mass: 0.0000018,
    radius: 0.85,
    diameterKm: 22,
    temperatureC: -40,
    gravityMs2: 0.0057,
    rotationPeriodHours: 7.7,
    color: '#a8a29e',
    glowColor: '#d6d3d1',
    textureKind: 'rock',
    angle: 1.2,
    inclinationDeg: 1.1,
  },
  {
    id: 'deimos',
    name: 'Deimos',
    parentId: 'mars',
    orbitRadius: 11.2,
    localGm: 65,
    mass: 0.00000025,
    radius: 0.72,
    diameterKm: 12,
    temperatureC: -40,
    gravityMs2: 0.003,
    rotationPeriodHours: 30.3,
    color: '#94a3b8',
    glowColor: '#cbd5e1',
    textureKind: 'rock',
    angle: 4.1,
    inclinationDeg: 1.8,
  },
  // Jupiter Galilean Moons
  {
    id: 'io',
    name: 'Io',
    parentId: 'jupiter',
    orbitRadius: 17.5,
    localGm: 560,
    mass: 0.015,
    radius: 1.55,
    diameterKm: 3643,
    temperatureC: -143,
    gravityMs2: 1.8,
    rotationPeriodHours: 42.5,
    color: '#fde047',
    glowColor: '#fef08a',
    textureKind: 'io',
    angle: 0.4,
    inclinationDeg: 0.05,
  },
  {
    id: 'europa',
    name: 'Europa',
    parentId: 'jupiter',
    orbitRadius: 22.8,
    localGm: 560,
    mass: 0.008,
    radius: 1.38,
    diameterKm: 3122,
    temperatureC: -171,
    gravityMs2: 1.31,
    rotationPeriodHours: 85.2,
    color: '#e2e8f0',
    glowColor: '#bae6fd',
    textureKind: 'europa',
    angle: 2.0,
    inclinationDeg: 0.47,
  },
  {
    id: 'ganymede',
    name: 'Ganymede',
    parentId: 'jupiter',
    orbitRadius: 29.0,
    localGm: 560,
    mass: 0.025,
    radius: 2.05,
    diameterKm: 5268,
    temperatureC: -163,
    gravityMs2: 1.43,
    rotationPeriodHours: 171.7,
    color: '#cbd5e1',
    glowColor: '#e2e8f0',
    textureKind: 'moon',
    angle: 3.9,
    inclinationDeg: 0.2,
  },
  {
    id: 'callisto',
    name: 'Callisto',
    parentId: 'jupiter',
    orbitRadius: 36.2,
    localGm: 560,
    mass: 0.018,
    radius: 1.85,
    diameterKm: 4821,
    temperatureC: -139,
    gravityMs2: 1.24,
    rotationPeriodHours: 400.5,
    color: '#94a3b8',
    glowColor: '#cbd5e1',
    textureKind: 'mercury',
    angle: 5.3,
    inclinationDeg: 0.5,
  },
  // Saturn
  {
    id: 'rhea',
    name: 'Rhea',
    parentId: 'saturn',
    orbitRadius: 24.5,
    localGm: 420,
    mass: 0.00039,
    radius: 1.15,
    diameterKm: 1527,
    temperatureC: -174,
    gravityMs2: 0.26,
    rotationPeriodHours: 108.4,
    color: '#e2e8f0',
    glowColor: '#f1f5f9',
    textureKind: 'ice',
    angle: 1.5,
    inclinationDeg: 0.35,
  },
  {
    id: 'titan',
    name: 'Titan',
    parentId: 'saturn',
    orbitRadius: 31.8,
    localGm: 420,
    mass: 0.0225,
    radius: 1.95,
    diameterKm: 5150,
    temperatureC: -179,
    gravityMs2: 1.35,
    rotationPeriodHours: 382.7,
    color: '#f59e0b',
    glowColor: '#fcd34d',
    textureKind: 'titan',
    angle: 4.4,
    inclinationDeg: 0.35,
  },
  // Uranus
  {
    id: 'titania',
    name: 'Titania',
    parentId: 'uranus',
    orbitRadius: 18.5,
    localGm: 220,
    mass: 0.00059,
    radius: 1.18,
    diameterKm: 1578,
    temperatureC: -203,
    gravityMs2: 0.37,
    rotationPeriodHours: 208.9,
    color: '#cbd5e1',
    glowColor: '#bae6fd',
    textureKind: 'ice',
    angle: 0.9,
    inclinationDeg: 0.34,
  },
  {
    id: 'oberon',
    name: 'Oberon',
    parentId: 'uranus',
    orbitRadius: 23.8,
    localGm: 220,
    mass: 0.0005,
    radius: 1.12,
    diameterKm: 1523,
    temperatureC: -198,
    gravityMs2: 0.35,
    rotationPeriodHours: 323.1,
    color: '#94a3b8',
    glowColor: '#cbd5e1',
    textureKind: 'moon',
    angle: 3.4,
    inclinationDeg: 0.1,
  },
  // Neptune (Triton orbits RETROGRADE!)
  {
    id: 'triton',
    name: 'Triton',
    parentId: 'neptune',
    orbitRadius: 16.5,
    localGm: 210,
    mass: 0.00359,
    radius: 1.48,
    diameterKm: 2707,
    temperatureC: -235,
    gravityMs2: 0.78,
    rotationPeriodHours: -141.0,
    color: '#bae6fd',
    glowColor: '#7dd3fc',
    textureKind: 'ice',
    angle: 2.2,
    inclinationDeg: 23.0,
    retrograde: true,
  },
];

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
    temperatureC: 5500,
    baseTemperatureC: 5500,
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
  shockwaves.push({
    x,
    y,
    z,
    radius: Math.max(4, radius * 0.65),
    maxRadius: isSupernova ? 620 : Math.max(55, radius * 7.5),
    color: isSupernova ? '#fde047' : color,
    alpha: 1.0,
    isStarburst: isSupernova,
  });

  if (isSupernova) {
    shockwaves.push({
      x,
      y,
      z,
      radius: Math.max(6, radius * 0.9),
      maxRadius: 420,
      color: '#fb7185',
      alpha: 0.95,
      isStarburst: true,
    });
  }

  const blastColors = isSupernova
    ? ['#ffffff', '#fef08a', '#fb923c', '#ef4444', '#c084fc']
    : ['#fef08a', '#fb923c', '#ef4444', color];

  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const theta = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const dirX = s * Math.cos(theta);
    const dirY = u * (isSupernova ? 0.65 : 0.85);
    const dirZ = s * Math.sin(theta);

    const blastSpeed = isSupernova
      ? 6 + Math.random() * 18
      : 2.2 + Math.random() * 7.2;
    const life = isSupernova ? 1.8 + Math.random() * 1.9 : 1.0 + Math.random() * 1.3;

    particles.push({
      x: x + dirX * radius * 0.4,
      y: y + dirY * radius * 0.4,
      z: z + dirZ * radius * 0.4,
      vx: baseVx * 0.45 + dirX * blastSpeed,
      vy: baseVy * 0.45 + dirY * blastSpeed,
      vz: baseVz * 0.45 + dirZ * blastSpeed,
      size: isSupernova ? 2.4 + Math.random() * 4.5 : 1.3 + Math.random() * 2.8,
      color: blastColors[i % blastColors.length],
      life,
      maxLife: life,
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
const bufAx = new Float64Array(MAX_FLAT_BODIES);
const bufAy = new Float64Array(MAX_FLAT_BODIES);
const bufAz = new Float64Array(MAX_FLAT_BODIES);

function computeFlatAcc(n: number): void {
  bufAx.fill(0, 0, n);
  bufAy.fill(0, 0, n);
  bufAz.fill(0, 0, n);

  for (let i = 0; i < n; i++) {
    const xi = bufX[i];
    const yi = bufY[i];
    const zi = bufZ[i];
    const mi = bufMass[i];

    for (let j = i + 1; j < n; j++) {
      const dx = bufX[j] - xi;
      const dy = bufY[j] - yi;
      const dz = bufZ[j] - zi;
      const distSq = dx * dx + dy * dy + dz * dz + SOFTENING_SQ;
      const invDist = 1 / Math.sqrt(distSq);
      const invDistCube = invDist * invDist * invDist;

      const fI = G_CONST * bufMass[j] * invDistCube;
      const fJ = G_CONST * mi * invDistCube;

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

export function computeRocketDamage(
  target: Pick<CelestialBody, 'kind' | 'mass'>,
  variant: RocketVariant,
): number {
  if (variant === 'explorer' || target.kind === 'blackhole' || target.kind === 'sun') {
    return 0;
  }
  if (variant === 'small_destroyer') {
    if (target.kind === 'asteroid') return 50; // 2x
    if (target.kind === 'moon') return 34; // 3x
    return 20; // exact 5x tembakan untuk planet/planet kerdil
  }
  // nuclear
  if (target.kind === 'moon' || target.kind === 'asteroid') return 100; // 1x hancur
  if (target.mass < 0.5) return 50; // Merkurius / Mars / Pluto: 2x hancur
  if (target.mass < 50) return 34; // Venus / Bumi / Uranus / Neptunus: 3x hancur
  return 25; // Saturnus / Jupiter: 4x hancur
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
): RocketTrajectoryPrediction {
  const points: TrailPoint[] = [{x: originX, y: originY, z: originZ}];
  let x = originX;
  let y = originY;
  let z = originZ;
  let vx = vx0;
  let vy = vy0;
  let vz = vz0;

  const attractors = bodies.filter((b) => b.kind !== 'rocket');
  let impactBodyId: string | null = null;
  let impactBodyName: string | null = null;
  let impactPoint: TrailPoint | null = null;

  for (let s = 0; s < steps; s++) {
    const tFuture = (s + 0.5) * stepDt;
    const prevX = x;
    const prevY = y;
    const prevZ = z;

    // Velocity Verlet step under Sun + nearby massive bodies (accounting roughly for target linear motion)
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
      const invR3 = (G_CONST * a.mass) / (r2 * Math.sqrt(r2));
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
      const invR3 = (G_CONST * a.mass) / (r2 * Math.sqrt(r2));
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

export interface StepBatchResult {
  removedIds: Set<string>;
  collisionIntensity: number;
  lastEventMessage: string | null;
  lastHitBodyId: string | null;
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
): StepBatchResult {
  const removedIds = new Set<string>();
  let collisionIntensity = 0;
  let lastEventMessage: string | null = null;
  let lastHitBodyId: string | null = null;

  // 1. Separate free N-Body objects vs hierarchical parent-bound moons
  const freeBodies: CelestialBody[] = [];
  const moons: CelestialBody[] = [];
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (b.parentId) {
      moons.push(b);
    } else {
      freeBodies.push(b);
    }
  }

  const hasSeverePerturbation = freeBodies.some(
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
    const rvx = bufVx[rIdx];
    const rvy = bufVy[rIdx];
    const rvz = bufVz[rIdx];
    const variant: RocketVariant = rocket.rocketVariant ?? 'explorer';

    rocketRetired[rIdx] = 1;
    removedIds.add(rocket.id);
    lastHitBodyId = target.id;

    // Impact velocity relative to target body
    const relSpeed = Math.hypot(rvx - target.vx, rvy - target.vy, rvz - target.vz);
    const speedFactor = Math.max(0.75, Math.min(2.6, relSpeed / 12));

    // Transfer slight physical wobble impulse to impacted planet (scaled by warhead power & speed)
    if (target.kind !== 'sun' && target.kind !== 'blackhole') {
      const warheadImpulseMass =
        variant === 'nuclear' ? 0.085 : variant === 'small_destroyer' ? 0.022 : 0.002;
      const denom = Math.max(0.15, target.mass);
      const kick = Math.min(0.65, (warheadImpulseMass * speedFactor) / denom);
      const tIdx = freeBodies.indexOf(target);
      const dvx = (rvx - target.vx) * kick;
      const dvy = (rvy - target.vy) * kick;
      const dvz = (rvz - target.vz) * kick;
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
        hitX,
        hitY,
        hitZ,
        target.vx,
        target.vy,
        target.vz,
        '#c084fc',
        2.5,
        36,
        false,
      );
      lastEventMessage = `${rocket.name} tersedot masuk ke ${target.name}!`;
      return;
    }

    const dmg = computeRocketDamage(target, variant);
    const prevHp = target.hp ?? 100;
    const nextHp = Math.max(0, prevHp - dmg);

    if (dmg > 0) {
      target.hp = nextHp;
      target.maxHp = target.maxHp ?? 100;
      target.rocketHits = (target.rocketHits ?? 0) + 1;
      target.temperatureC = Math.min(2800, target.temperatureC + dmg * 4.5 * speedFactor);
    }

    // Impact fireball, crater sparks & shockwave scaled by rocket type + impact velocity
    const isNuclear = variant === 'nuclear';
    const isSmallDestroyer = variant === 'small_destroyer';
    const blastRadius = isNuclear
      ? Math.max(8, target.radius * 0.9 * speedFactor)
      : isSmallDestroyer
        ? Math.max(4, target.radius * 0.45 * speedFactor)
        : 2.2 * speedFactor;
    const sparkCount = isNuclear
      ? Math.round(70 * speedFactor)
      : isSmallDestroyer
        ? Math.round(42 * speedFactor)
        : Math.round(24 * speedFactor);

    spawnExplosion3D(
      particles,
      shockwaves,
      hitX,
      hitY,
      hitZ,
      target.vx,
      target.vy,
      target.vz,
      isNuclear ? '#fde047' : isSmallDestroyer ? '#fb923c' : '#7dd3fc',
      blastRadius,
      Math.min(180, sparkCount),
      isNuclear && nextHp <= 0,
    );

    collisionIntensity = Math.max(
      collisionIntensity,
      isNuclear ? 1.35 * speedFactor : isSmallDestroyer ? 0.65 * speedFactor : 0.25,
    );

    if (dmg === 0) {
      lastEventMessage =
        target.kind === 'sun'
          ? `${rocket.name} terbakar di permukaan ${target.name}!`
          : `${rocket.name} menumbuk permukaan ${target.name} (tanpa kerusakan).`;
      return;
    }

    if (nextHp <= 0) {
      removedIds.add(target.id);

      // Shatter destroyed planet/moon into 18 real orbiting asteroid rock fragments!
      if (beltObjects) {
        const fragCount = target.kind === 'moon' || target.kind === 'asteroid' ? 8 : 18;
        for (let f = 0; f < fragCount; f++) {
          const theta = (f / fragCount) * Math.PI * 2 + Math.random() * 0.35;
          const phi = (Math.random() - 0.5) * 0.65;
          const scatterDist = target.radius * (0.4 + Math.random() * 1.4);
          const scatterSpeed = (1.5 + Math.random() * 4.2) * (isNuclear ? 1.4 : 1.0);
          const dx = Math.cos(theta) * Math.cos(phi);
          const dy = Math.sin(phi);
          const dz = Math.sin(theta) * Math.cos(phi);
          beltObjects.push({
            id: `debris-${target.id}-${Date.now()}-${f}`,
            name: `Serpihan ${target.name} #${f + 1}`,
            belt: 'asteroid',
            x: target.x + dx * scatterDist,
            y: target.y + dy * scatterDist,
            z: target.z + dz * scatterDist,
            vx: target.vx + dx * scatterSpeed,
            vy: target.vy + dy * scatterSpeed,
            vz: target.vz + dz * scatterSpeed,
            scale: Math.max(0.55, Math.min(2.1, target.radius * (0.14 + Math.random() * 0.16))),
            rotX: Math.random() * Math.PI * 2,
            rotY: Math.random() * Math.PI * 2,
            diameterKm: Math.round(80 + Math.random() * 450),
            mass: 0.0006,
            temperatureC: 420,
            gravityMs2: 0.15,
            rotationPeriodHours: 6.5,
            color: target.color,
            detached: false,
          });
        }
      }

      lastEventMessage = `HANCUR! ${target.name} meledak menjadi serpihan asteroid!`;
    } else if (nextHp <= 55) {
      const rem = Math.ceil(nextHp / dmg);
      lastEventMessage = `${target.name} RETAK (${nextHp}% HP) — butuh ${rem}x tembakan lagi!`;
    } else {
      const rem = Math.ceil(nextHp / dmg);
      lastEventMessage = `${target.name} terkena kawah (${nextHp}% HP) — butuh ${rem}x tembakan lagi.`;
    }
  };

  if (n > 0 && totalSimDt !== 0) {
    for (let i = 0; i < n; i++) {
      const b = freeBodies[i];
      bufX[i] = b.x;
      bufY[i] = b.y;
      bufZ[i] = b.z;
      bufVx[i] = b.vx;
      bufVy[i] = b.vy;
      bufVz[i] = b.vz;
      bufMass[i] = b.mass;
      bufPinned[i] = b.kind === 'sun' && !hasSeverePerturbation ? 1 : 0;
    }

    const safeSub = Math.max(1, substeps);
    const dt = totalSimDt / safeSub;

    for (let s = 0; s < safeSub; s++) {
      for (let i = 0; i < n; i++) {
        if (freeBodies[i].kind === 'rocket') {
          rocketPrevX[i] = bufX[i];
          rocketPrevY[i] = bufY[i];
          rocketPrevZ[i] = bufZ[i];
        }
      }

      for (let i = 0; i < n; i++) {
        if (bufPinned[i] || rocketRetired[i]) continue;
        bufX[i] += Y_C1 * dt * bufVx[i];
        bufY[i] += Y_C1 * dt * bufVy[i];
        bufZ[i] += Y_C1 * dt * bufVz[i];
      }
      computeFlatAcc(n);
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
      computeFlatAcc(n);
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
      computeFlatAcc(n);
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

      // Per-substep continuous swept surface collision check for rockets (ZERO ghosting!)
      for (let i = 0; i < n; i++) {
        if (rocketRetired[i] || freeBodies[i].kind !== 'rocket') continue;

        for (let j = 0; j < n; j++) {
          if (i === j || rocketRetired[j]) continue;
          const target = freeBodies[j];
          if (removedIds.has(target.id) || target.kind === 'rocket') continue;

          const hitR = target.radius + freeBodies[i].radius * 0.45;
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

      // Scale localGM dynamically if user changed parent planet's mass
      const gm = (m.localGm ?? 160) * (parent.mass / Math.max(0.0001, parent.baseMass));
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
      if (m.userPerturbed && relDist > parent.radius * 8 + 45) {
        // Moon escaped parent planet's gravity well into open Solar System!
        m.parentId = undefined;
      } else if (m.userPerturbed && relDist < parent.radius + m.radius * 0.7) {
        // Moon crashed into parent planet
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
        collisionIntensity = Math.max(collisionIntensity, 0.9);
        lastEventMessage = `${m.name} menabrak ${parent.name}!`;
      }
    }
  }

  // 4. Integrate Asteroid Belt & Kuiper Belt around Sun (+ any active Black Holes)
  if (beltObjects && beltObjects.length > 0 && totalSimDt !== 0) {
    const sun = bodies.find((b) => b.kind === 'sun');
    const sunX = sun ? sun.x : 0;
    const sunY = sun ? sun.y : 0;
    const sunZ = sun ? sun.z : 0;
    const sunGM = G_CONST * (sun ? sun.mass : SUN_MASS);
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
          const ba = (G_CONST * bh.mass) / (br2 * Math.sqrt(br2));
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
          const ba = (G_CONST * bh.mass) / (br2 * Math.sqrt(br2));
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
          const ba = (G_CONST * bh.mass) / (br2 * Math.sqrt(br2));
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

      // Check black hole swallowing belt objects
      for (let h = 0; h < blackHoles.length; h++) {
        const bh = blackHoles[h];
        if (Math.hypot(bh.x - x, bh.y - y, bh.z - z) < bh.radius * 1.15) {
          obj.detached = true;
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
    p.life -= pDt * 0.65;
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
      const gPull = G_CONST * b.mass * invD3 * pDt * 0.25;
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
    const rate = sw.isStarburst ? 2.1 : 3.2;
    sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, pDt * rate);
    sw.alpha -= pDt * (sw.isStarburst ? 0.42 : 0.72);
    if (sw.alpha <= 0.02) {
      shockwaves.splice(i, 1);
    }
  }

  // 7. Collisions ONLY happen when caused by user perturbation
  const anyUserPerturbation = bodies.some((b) => b.userPerturbed);
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    if (removedIds.has(a.id)) continue;

    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (removedIds.has(b.id)) continue;

      // Skip parent-moon unless moon itself was perturbed by user
      if (
        (a.parentId && a.parentId === b.id && !a.userPerturbed) ||
        (b.parentId && b.parentId === a.id && !b.userPerturbed)
      ) {
        continue;
      }
      // Sibling moons orbiting the same planet don't collide unless perturbed
      if (a.parentId && b.parentId && a.parentId === b.parentId && !a.userPerturbed && !b.userPerturbed) {
        continue;
      }

      const isBlackHolePair = a.kind === 'blackhole' || b.kind === 'blackhole';
      const isRocketPair = a.kind === 'rocket' || b.kind === 'rocket';
      if (isRocketPair && a.kind !== 'moon' && b.kind !== 'moon') {
        // Free-body rocket collisions already handled with continuous swept checks per-substep!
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
          : (a.radius + b.radius) * 0.9;

      if (dist < triggerDist) {
        if (isRocketPair) {
          // Rocket hitting a moon!
          const rocket = a.kind === 'rocket' ? a : b;
          const target = a.kind === 'rocket' ? b : a;
          const rIdx = freeBodies.indexOf(rocket);
          if (rIdx >= 0 && !rocketRetired[rIdx]) {
            resolveRocketHit(rIdx, target, rocket.x, rocket.y, rocket.z);
          }
          continue;
        }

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

        const totalMass = survivor.mass + victim.mass;
        survivor.vx = (survivor.vx * survivor.mass + victim.vx * victim.mass) / totalMass;
        survivor.vy = (survivor.vy * survivor.mass + victim.vy * victim.mass) / totalMass;
        survivor.vz = (survivor.vz * survivor.mass + victim.vz * victim.mass) / totalMass;
        survivor.mass = totalMass;

        if (survivor.kind === 'planet' || survivor.kind === 'dwarf') {
          survivor.radius = Math.min(
            24,
            Math.hypot(survivor.radius, victim.radius * 0.55),
          );
          survivor.diameterKm = Math.round(
            survivor.baseDiameterKm * (survivor.radius / survivor.baseRadius),
          );
          survivor.gravityMs2 = computeSurfaceGravity(survivor);
          survivor.temperatureC = Math.min(2800, survivor.temperatureC + 420);
        } else if (survivor.kind === 'blackhole') {
          survivor.radius = Math.min(34, survivor.radius + victim.radius * 0.14);
        }

        const cx = (a.x + b.x) * 0.5;
        const cy = (a.y + b.y) * 0.5;
        const cz = (a.z + b.z) * 0.5;

        spawnExplosion3D(
          particles,
          shockwaves,
          cx,
          cy,
          cz,
          survivor.vx,
          survivor.vy,
          survivor.vz,
          survivor.kind === 'blackhole' ? '#c084fc' : victim.color,
          victim.radius,
          victim.kind === 'planet' ? 64 : 36,
          false,
        );

        removedIds.add(victim.id);
        collisionIntensity = Math.max(
          collisionIntensity,
          victim.kind === 'planet' ? 1.2 : 0.65,
        );

        lastEventMessage =
          survivor.kind === 'blackhole'
            ? `${victim.name} tersedot masuk ke ${survivor.name}!`
            : `${victim.name} bertabrakan dengan ${survivor.name}!`;
      }
    }
  }

  return {removedIds, collisionIntensity, lastEventMessage, lastHitBodyId};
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
): void {
  if (comets.length === 0 || totalSimDt === 0) return;

  const sun = bodies.find((b) => b.kind === 'sun');
  const sunX = sun ? sun.x : 0;
  const sunY = sun ? sun.y : 0;
  const sunZ = sun ? sun.z : 0;
  const sunGM = G_CONST * (sun ? sun.mass : SUN_MASS);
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
      // Drift 1
      x += Y_C1 * cDt * vx;
      y += Y_C1 * cDt * vy;
      z += Y_C1 * cDt * vz;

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
        const ba = (G_CONST * bh.mass) / (br2 * Math.sqrt(br2));
        ax += bdx * ba;
        ay += bdy * ba;
        az += bdz * ba;
      }
      vx += Y_D1 * cDt * ax;
      vy += Y_D1 * cDt * ay;
      vz += Y_D1 * cDt * az;

      // Drift 2
      x += Y_C2 * cDt * vx;
      y += Y_C2 * cDt * vy;
      z += Y_C2 * cDt * vz;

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
        const ba = (G_CONST * bh.mass) / (br2 * Math.sqrt(br2));
        ax += bdx * ba;
        ay += bdy * ba;
        az += bdz * ba;
      }
      vx += Y_D2 * cDt * ax;
      vy += Y_D2 * cDt * ay;
      vz += Y_D2 * cDt * az;

      // Drift 3
      x += Y_C3 * cDt * vx;
      y += Y_C3 * cDt * vy;
      z += Y_C3 * cDt * vz;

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
        const ba = (G_CONST * bh.mass) / (br2 * Math.sqrt(br2));
        ax += bdx * ba;
        ay += bdy * ba;
        az += bdz * ba;
      }
      vx += Y_D3 * cDt * ax;
      vy += Y_D3 * cDt * ay;
      vz += Y_D3 * cDt * az;

      // Drift 4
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
