export type BodyKind = 'sun' | 'planet' | 'asteroid' | 'blackhole';

export interface CelestialBody {
  id: string;
  name: string;
  kind: BodyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  radius: number;
  color: string;
  glowColor: string;
  hasRings?: boolean;
  trail: Array<{x: number; y: number}>;
}

export interface DebrisParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export const G_CONST = 1.0;
export const SOFTENING_SQ = 16; // epsilon^2 = 4^2
export const AU_IN_WORLD_PX = 118; // Earth orbital radius = 1.00 AU

interface InitialPlanetSpec {
  id: string;
  name: string;
  distance: number;
  mass: number;
  radius: number;
  color: string;
  glowColor: string;
  angle: number;
  hasRings?: boolean;
}

const INITIAL_PLANETS: InitialPlanetSpec[] = [
  {
    id: 'mercury',
    name: 'Merkurius',
    distance: 54,
    mass: 0.055,
    radius: 4.2,
    color: '#b8b2a6',
    glowColor: 'rgba(184, 178, 166, 0.35)',
    angle: 0.6,
  },
  {
    id: 'venus',
    name: 'Venus',
    distance: 82,
    mass: 0.815,
    radius: 6,
    color: '#eab676',
    glowColor: 'rgba(234, 182, 118, 0.4)',
    angle: 2.1,
  },
  {
    id: 'earth',
    name: 'Bumi',
    distance: 118,
    mass: 1.0,
    radius: 6.5,
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.45)',
    angle: 3.6,
  },
  {
    id: 'mars',
    name: 'Mars',
    distance: 156,
    mass: 0.107,
    radius: 5,
    color: '#f87171',
    glowColor: 'rgba(248, 113, 113, 0.4)',
    angle: 5.0,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    distance: 228,
    mass: 317.8,
    radius: 13.5,
    color: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.4)',
    angle: 1.2,
  },
  {
    id: 'saturn',
    name: 'Saturnus',
    distance: 304,
    mass: 95.2,
    radius: 11.5,
    color: '#fcd34d',
    glowColor: 'rgba(252, 211, 77, 0.38)',
    angle: 4.2,
    hasRings: true,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    distance: 374,
    mass: 14.5,
    radius: 8.8,
    color: '#22d3ee',
    glowColor: 'rgba(34, 211, 238, 0.38)',
    angle: 2.9,
  },
  {
    id: 'neptune',
    name: 'Neptunus',
    distance: 440,
    mass: 17.1,
    radius: 8.5,
    color: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.4)',
    angle: 5.7,
  },
];

const SUN_MASS = 10000;

export function createInitialSolarSystem(): CelestialBody[] {
  const sun: CelestialBody = {
    id: 'sun',
    name: 'Matahari',
    kind: 'sun',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    mass: SUN_MASS,
    radius: 22,
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.65)',
    trail: [],
  };

  const planets: CelestialBody[] = INITIAL_PLANETS.map((spec) => {
    const x = Math.cos(spec.angle) * spec.distance;
    const y = Math.sin(spec.angle) * spec.distance;
    // Circular orbital velocity v = sqrt(G * M_sun / r) tangent counter-clockwise
    const speed = Math.sqrt((G_CONST * SUN_MASS) / spec.distance);
    const vx = -Math.sin(spec.angle) * speed;
    const vy = Math.cos(spec.angle) * speed;

    return {
      id: spec.id,
      name: spec.name,
      kind: 'planet',
      x,
      y,
      vx,
      vy,
      mass: spec.mass,
      radius: spec.radius,
      color: spec.color,
      glowColor: spec.glowColor,
      hasRings: spec.hasRings,
      trail: [],
    };
  });

  return [sun, ...planets];
}

export function spawnExplosion(
  particles: DebrisParticle[],
  shockwaves: Shockwave[],
  x: number,
  y: number,
  baseVx: number,
  baseVy: number,
  color: string,
  radius: number,
  count = 42,
): void {
  shockwaves.push({
    x,
    y,
    radius: Math.max(4, radius * 0.6),
    maxRadius: Math.max(48, radius * 5.2),
    color,
    alpha: 0.95,
  });

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const blastSpeed = 1.6 + Math.random() * 5.5;
    const life = 0.9 + Math.random() * 1.1;
    particles.push({
      x: x + Math.cos(angle) * radius * 0.35,
      y: y + Math.sin(angle) * radius * 0.35,
      vx: baseVx * 0.55 + Math.cos(angle) * blastSpeed,
      vy: baseVy * 0.55 + Math.sin(angle) * blastSpeed,
      radius: 1.3 + Math.random() * 2.6,
      color: i % 3 === 0 ? '#fde68a' : color,
      life,
      maxLife: life,
    });
  }
}

function computeAccelerations(bodies: CelestialBody[]): Array<{ax: number; ay: number}> {
  const n = bodies.length;
  const acc = Array.from({length: n}, () => ({ax: 0, ay: 0}));

  for (let i = 0; i < n; i++) {
    const bi = bodies[i];
    for (let j = i + 1; j < n; j++) {
      const bj = bodies[j];
      const dx = bj.x - bi.x;
      const dy = bj.y - bi.y;
      const distSq = dx * dx + dy * dy + SOFTENING_SQ;
      const invDist = 1 / Math.sqrt(distSq);
      const invDistCube = invDist * invDist * invDist;

      const forceMagI = G_CONST * bj.mass * invDistCube;
      const forceMagJ = G_CONST * bi.mass * invDistCube;

      acc[i].ax += dx * forceMagI;
      acc[i].ay += dy * forceMagI;
      acc[j].ax -= dx * forceMagJ;
      acc[j].ay -= dy * forceMagJ;
    }
  }

  return acc;
}

export interface StepResult {
  removedIds: Set<string>;
  absorbedOrMergedCount: number;
}

/**
 * Velocity-Verlet N-Body integrator with optional collision merging / black hole consumption.
 */
export function stepNBodyPhysics(
  bodies: CelestialBody[],
  particles: DebrisParticle[],
  shockwaves: Shockwave[],
  dt: number,
  collisionsEnabled: boolean,
): StepResult {
  const removedIds = new Set<string>();
  let absorbedOrMergedCount = 0;

  if (bodies.length === 0 || dt === 0) {
    return {removedIds, absorbedOrMergedCount};
  }

  // 1. Velocity-Verlet position & velocity update
  const acc0 = computeAccelerations(bodies);
  const halfDtSq = 0.5 * dt * dt;

  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    b.x += b.vx * dt + acc0[i].ax * halfDtSq;
    b.y += b.vy * dt + acc0[i].ay * halfDtSq;
  }

  const acc1 = computeAccelerations(bodies);
  const halfDt = 0.5 * dt;

  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    b.vx += (acc0[i].ax + acc1[i].ax) * halfDt;
    b.vy += (acc0[i].ay + acc1[i].ay) * halfDt;
  }

  // 2. Update debris particles (affected by dominant gravity)
  const absDt = Math.abs(dt);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= absDt * 0.25;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    // Pull gently toward massive bodies (Sun / Black Holes)
    for (let j = 0; j < bodies.length; j++) {
      const b = bodies[j];
      if (b.mass < 50) continue;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const dSq = dx * dx + dy * dy + 64;
      const invD3 = 1 / (dSq * Math.sqrt(dSq));
      p.vx += dx * G_CONST * b.mass * invD3 * absDt;
      p.vy += dy * G_CONST * b.mass * invD3 * absDt;
    }
    p.x += p.vx * absDt;
    p.y += p.vy * absDt;
  }

  // 3. Update shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, absDt * 2.2);
    sw.alpha -= absDt * 0.8;
    if (sw.alpha <= 0.02) {
      shockwaves.splice(i, 1);
    }
  }

  // 4. Collisions & Black Hole Event Horizon Consumption
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    if (removedIds.has(a.id)) continue;

    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (removedIds.has(b.id)) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);

      const isBlackHolePair = a.kind === 'blackhole' || b.kind === 'blackhole';
      // Black hole event horizon always consumes regardless of collision toggle
      if (!collisionsEnabled && !isBlackHolePair) continue;

      const triggerDist = isBlackHolePair
        ? Math.max(a.radius, b.radius) * 0.92 + Math.min(a.radius, b.radius) * 0.35
        : (a.radius + b.radius) * 0.9;

      if (dist < triggerDist) {
        // Determine survivor: Black hole > heavier body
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
        survivor.mass = totalMass;

        if (survivor.kind !== 'blackhole' && survivor.kind !== 'sun') {
          survivor.radius = Math.min(26, Math.hypot(survivor.radius, victim.radius * 0.72));
        } else if (survivor.kind === 'blackhole') {
          survivor.radius = Math.min(34, survivor.radius + victim.radius * 0.14);
        }

        const cx = (a.x + b.x) * 0.5;
        const cy = (a.y + b.y) * 0.5;
        spawnExplosion(
          particles,
          shockwaves,
          cx,
          cy,
          survivor.vx,
          survivor.vy,
          survivor.kind === 'blackhole' ? '#a855f7' : victim.color,
          victim.radius,
          isBlackHolePair ? 32 : 46,
        );

        removedIds.add(victim.id);
        absorbedOrMergedCount++;
      }
    }
  }

  return {removedIds, absorbedOrMergedCount};
}
