export type BodyKind = 'sun' | 'planet' | 'asteroid' | 'blackhole' | 'rocket';

export type PlanetTextureKind =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'rock'
  | 'custom'
  | 'blackhole'
  | 'rocket';

export interface TrailPoint {
  x: number;
  y: number;
  z: number;
}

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
// Scaled G so G * SUN_MASS = 10000 exactly while keeping real mass ratios (Jupiter = 317.8 / 332946 = 0.095%)
export const G_CONST = 10000 / SUN_MASS;
export const SOFTENING_SQ = 0.04;
export const AU_IN_WORLD_UNITS = 118;

// Earth orbital period in simulation units: T = 2 * pi * sqrt(118^3 / 10000) = ~80.54
export const EARTH_ORBIT_SIM_TIME =
  2 * Math.PI * Math.sqrt(Math.pow(AU_IN_WORLD_UNITS, 3) / (G_CONST * SUN_MASS));

// At 1x speed, simulation advances 0.025 Earth years per real second -> at 10000x = 250 years/sec
export const YEARS_PER_REAL_SEC_AT_1X = 0.025;

interface InitialPlanetSpec {
  id: string;
  name: string;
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
  hasRings?: boolean;
}

const INITIAL_PLANETS: InitialPlanetSpec[] = [
  {
    id: 'mercury',
    name: 'Merkurius',
    distance: 54,
    mass: 0.055,
    radius: 3.1,
    diameterKm: 4879,
    temperatureC: 167,
    gravityMs2: 3.7,
    rotationPeriodHours: 1407.6,
    color: '#b8b2a6',
    glowColor: '#d6d3d1',
    textureKind: 'mercury',
    angle: 0.6,
    inclinationDeg: 3.5,
    axialTiltDeg: 0.03,
  },
  {
    id: 'venus',
    name: 'Venus',
    distance: 82,
    mass: 0.815,
    radius: 4.6,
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
    distance: 118,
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
    distance: 156,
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
    distance: 228,
    mass: 317.8,
    radius: 10.6,
    diameterKm: 139820,
    temperatureC: -110,
    gravityMs2: 24.79,
    rotationPeriodHours: 9.9,
    color: '#f59e0b',
    glowColor: '#fbbf24',
    textureKind: 'jupiter',
    angle: 1.2,
    inclinationDeg: 1.3,
    axialTiltDeg: 3.1,
  },
  {
    id: 'saturn',
    name: 'Saturnus',
    distance: 304,
    mass: 95.2,
    radius: 9.0,
    diameterKm: 116460,
    temperatureC: -140,
    gravityMs2: 10.44,
    rotationPeriodHours: 10.7,
    color: '#fcd34d',
    glowColor: '#fde68a',
    textureKind: 'saturn',
    angle: 4.2,
    inclinationDeg: 2.2,
    axialTiltDeg: 26.7,
    hasRings: true,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    distance: 374,
    mass: 14.5,
    radius: 6.8,
    diameterKm: 50724,
    temperatureC: -195,
    gravityMs2: 8.69,
    rotationPeriodHours: -17.2,
    color: '#22d3ee',
    glowColor: '#67e8f9',
    textureKind: 'uranus',
    angle: 2.9,
    inclinationDeg: 0.8,
    axialTiltDeg: 97.8,
    hasRings: true,
  },
  {
    id: 'neptune',
    name: 'Neptunus',
    distance: 440,
    mass: 17.1,
    radius: 6.6,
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
];

export function createInitialSolarSystem(): CelestialBody[] {
  const planets: CelestialBody[] = INITIAL_PLANETS.map((spec) => {
    const incRad = (spec.inclinationDeg * Math.PI) / 180;
    const x = Math.cos(spec.angle) * spec.distance;
    const z = Math.sin(spec.angle) * spec.distance * Math.cos(incRad);
    const y = Math.sin(spec.angle) * spec.distance * Math.sin(incRad);

    // Exact circular orbital speed matching softened gravity: v = sqrt(G * M_sun * r^2 / (r^2 + eps^2)^(3/2))
    const rSq = spec.distance * spec.distance;
    const speed = Math.sqrt(
      (G_CONST * SUN_MASS * rSq) / Math.pow(rSq + SOFTENING_SQ, 1.5),
    );
    const vx = -Math.sin(spec.angle) * speed;
    const vz = Math.cos(spec.angle) * speed * Math.cos(incRad);
    const vy = Math.cos(spec.angle) * speed * Math.sin(incRad);

    return {
      id: spec.id,
      name: spec.name,
      kind: 'planet',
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
    };
  });

  // Keep Sun stationary at exact (0, 0, 0) while system is unperturbed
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
    radius: 17,
    baseRadius: 17,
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

  return [sun, ...planets];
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
    maxRadius: isSupernova ? 480 : Math.max(55, radius * 7.5),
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
      maxRadius: 320,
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
      radius: 24,
      baseRadius: 24,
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
    if (b.id === star.id || b.kind === 'blackhole') continue;
    const dx = b.x - sx;
    const dy = b.y - sy;
    const dz = b.z - sz;
    const dist = Math.max(25, Math.hypot(dx, dy, dz));
    const blastImpulse = Math.min(18, 2200 / (dist * dist + 180));
    b.vx += (dx / dist) * blastImpulse;
    b.vy += (dy / dist) * blastImpulse * 0.4 + (Math.random() - 0.5) * 1.2;
    b.vz += (dz / dist) * blastImpulse;
    b.userPerturbed = true;
    const heatSpike = Math.round(Math.min(2600, 180000 / Math.max(40, dist)));
    b.temperatureC = Math.min(3500, b.temperatureC + heatSpike);
  }

  star.name = 'Katai Putih (Sisa Supernova)';
  star.mass = SUN_MASS * 0.12;
  star.radius = 4.8;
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

// Pre-allocated flat typed buffers (zero GC allocation in physics loop)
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

export interface StepBatchResult {
  removedIds: Set<string>;
  collisionIntensity: number;
  lastEventMessage: string | null;
}

/**
 * 4th-order Symplectic Yoshida N-Body physics + collisions + particles + shockwaves.
 */
export function stepPhysicsBatch3D(
  bodies: CelestialBody[],
  particles: DebrisParticle[],
  shockwaves: Shockwave[],
  totalSimDt: number,
  visualDt: number,
  substeps: number,
  collisionsEnabled: boolean,
): StepBatchResult {
  const removedIds = new Set<string>();
  let collisionIntensity = 0;
  let lastEventMessage: string | null = null;

  // Determine whether the system has been perturbed by user (e.g. Black Hole, large edited mass, or Sun modified)
  const hasSeverePerturbation = bodies.some(
    (b) =>
      b.kind === 'blackhole' ||
      (b.kind === 'sun' && b.userPerturbed) ||
      (b.kind !== 'sun' && b.mass > 5000),
  );

  const n = Math.min(bodies.length, MAX_FLAT_BODIES);
  if (n > 0 && totalSimDt !== 0) {
    for (let i = 0; i < n; i++) {
      const b = bodies[i];
      bufX[i] = b.x;
      bufY[i] = b.y;
      bufZ[i] = b.z;
      bufVx[i] = b.vx;
      bufVy[i] = b.vy;
      bufVz[i] = b.vz;
      bufMass[i] = b.mass;
      // Anchor the Sun at (0,0,0) when system is unperturbed so it never drifts across space
      bufPinned[i] = b.kind === 'sun' && !hasSeverePerturbation ? 1 : 0;
    }

    const safeSub = Math.max(1, substeps);
    const dt = totalSimDt / safeSub;

    for (let s = 0; s < safeSub; s++) {
      // Drift 1
      for (let i = 0; i < n; i++) {
        if (bufPinned[i]) continue;
        bufX[i] += Y_C1 * dt * bufVx[i];
        bufY[i] += Y_C1 * dt * bufVy[i];
        bufZ[i] += Y_C1 * dt * bufVz[i];
      }
      // Kick 1
      computeFlatAcc(n);
      for (let i = 0; i < n; i++) {
        if (bufPinned[i]) continue;
        bufVx[i] += Y_D1 * dt * bufAx[i];
        bufVy[i] += Y_D1 * dt * bufAy[i];
        bufVz[i] += Y_D1 * dt * bufAz[i];
      }

      // Drift 2
      for (let i = 0; i < n; i++) {
        if (bufPinned[i]) continue;
        bufX[i] += Y_C2 * dt * bufVx[i];
        bufY[i] += Y_C2 * dt * bufVy[i];
        bufZ[i] += Y_C2 * dt * bufVz[i];
      }
      // Kick 2
      computeFlatAcc(n);
      for (let i = 0; i < n; i++) {
        if (bufPinned[i]) continue;
        bufVx[i] += Y_D2 * dt * bufAx[i];
        bufVy[i] += Y_D2 * dt * bufAy[i];
        bufVz[i] += Y_D2 * dt * bufAz[i];
      }

      // Drift 3
      for (let i = 0; i < n; i++) {
        if (bufPinned[i]) continue;
        bufX[i] += Y_C3 * dt * bufVx[i];
        bufY[i] += Y_C3 * dt * bufVy[i];
        bufZ[i] += Y_C3 * dt * bufVz[i];
      }
      // Kick 3
      computeFlatAcc(n);
      for (let i = 0; i < n; i++) {
        if (bufPinned[i]) continue;
        bufVx[i] += Y_D3 * dt * bufAx[i];
        bufVy[i] += Y_D3 * dt * bufAy[i];
        bufVz[i] += Y_D3 * dt * bufAz[i];
      }

      // Drift 4
      for (let i = 0; i < n; i++) {
        if (bufPinned[i]) continue;
        bufX[i] += Y_C4 * dt * bufVx[i];
        bufY[i] += Y_C4 * dt * bufVy[i];
        bufZ[i] += Y_C4 * dt * bufVz[i];
      }
    }

    for (let i = 0; i < n; i++) {
      const b = bodies[i];
      b.x = bufX[i];
      b.y = bufY[i];
      b.z = bufZ[i];
      b.vx = bufVx[i];
      b.vy = bufVy[i];
      b.vz = bufVz[i];
    }
  }

  // Update 3D debris particles
  const pDt = Math.min(0.05, Math.max(0.004, visualDt));
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= pDt * 0.65;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }

    for (let j = 0; j < bodies.length; j++) {
      const b = bodies[j];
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

  // Update 3D shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    const rate = sw.isStarburst ? 2.1 : 3.2;
    sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, pDt * rate);
    sw.alpha -= pDt * (sw.isStarburst ? 0.42 : 0.72);
    if (sw.alpha <= 0.02) {
      shockwaves.splice(i, 1);
    }
  }

  // Collisions ONLY happen when caused by user perturbation (orbit edit, spawned object, rocket, blackhole, or explosion)
  const anyUserPerturbation = bodies.some((b) => b.userPerturbed);
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    if (removedIds.has(a.id)) continue;

    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (removedIds.has(b.id)) continue;

      const isBlackHolePair = a.kind === 'blackhole' || b.kind === 'blackhole';
      const isRocketPair = a.kind === 'rocket' || b.kind === 'rocket';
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
        : (a.radius + b.radius) * 0.9;

      if (dist < triggerDist) {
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

        if (survivor.kind === 'planet') {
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
            : victim.kind === 'rocket'
              ? `${victim.name} menabrak ${survivor.name}!`
              : `${victim.name} bertabrakan dengan ${survivor.name}!`;
      }
    }
  }

  return {removedIds, collisionIntensity, lastEventMessage};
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
