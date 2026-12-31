export interface CircleCollider {
  kind: 'circle';
  x: number;
  z: number;
  radius: number;
  label: string;
  minTier?: number;
  /** If true, applies only to town NPCs/player inside walls (not exterior gate attackers). */
  interiorOnly?: boolean;
  /** If true, applies only to exterior combatants outside the south wall. */
  exteriorOnly?: boolean;
}

export interface AabbCollider {
  kind: 'aabb';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label: string;
  minTier?: number;
  interiorOnly?: boolean;
  exteriorOnly?: boolean;
}

export type SolidCollider = CircleCollider | AabbCollider;

/** Mutable result object reused across calls to eliminate per-frame allocations on mobile. */
export interface CollisionResolveOut {
  x: number;
  z: number;
  hit: boolean;
  /** Outward contact normal from the last resolved overlap. */
  nx: number;
  nz: number;
  /** Adjusted move vector with inward normal removed (tangent slide). */
  slideX: number;
  slideZ: number;
}

export function createCollisionResolveOut(): CollisionResolveOut {
  return {x: 0, z: 0, hit: false, nx: 0, nz: 0, slideX: 0, slideZ: 0};
}

/**
 * Resolves overlap against circle & AABB solid colliders with 2-pass position push-out
 * and tangent sliding. Zero heap allocations per call.
 */
export function resolveObstacleOverlap(
  posX: number,
  posZ: number,
  entityRadius: number,
  moveX: number,
  moveZ: number,
  colliders: readonly SolidCollider[],
  activeTier: number,
  scope: 'town' | 'exterior' | 'interior',
  out: CollisionResolveOut,
): CollisionResolveOut {
  let x = posX;
  let z = posZ;
  let hit = false;
  let lastNx = 0;
  let lastNz = 0;
  let sx = moveX;
  let sz = moveZ;
  const eps = 0.006;

  for (let pass = 0; pass < 2; pass += 1) {
    let passHit = false;
    for (let i = 0; i < colliders.length; i += 1) {
      const col = colliders[i];
      if (col.minTier !== undefined && col.minTier > activeTier) continue;
      if (scope === 'town' && col.exteriorOnly) continue;
      if (scope === 'exterior' && col.interiorOnly) continue;

      let nx = 0;
      let nz = 0;
      let pen = 0;

      if (col.kind === 'circle') {
        const dx = x - col.x;
        const dz = z - col.z;
        const minDist = col.radius + entityRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            nx = dx / dist;
            nz = dz / dist;
            pen = minDist - dist + eps;
          } else {
            nx = 0;
            nz = 1;
            pen = minDist + eps;
          }
        }
      } else {
        const closestX = x < col.minX ? col.minX : x > col.maxX ? col.maxX : x;
        const closestZ = z < col.minZ ? col.minZ : z > col.maxZ ? col.maxZ : z;
        const dx = x - closestX;
        const dz = z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq > 0.00001) {
          if (distSq < entityRadius * entityRadius) {
            const dist = Math.sqrt(distSq);
            nx = dx / dist;
            nz = dz / dist;
            pen = entityRadius - dist + eps;
          }
        } else {
          // Entity center is strictly inside the AABB — push out along shallowest axis
          const dLeft = x - col.minX;
          const dRight = col.maxX - x;
          const dFront = z - col.minZ;
          const dBack = col.maxZ - z;
          const m = Math.min(dLeft, dRight, dFront, dBack);
          if (m === dLeft) {
            nx = -1;
            nz = 0;
            pen = dLeft + entityRadius + eps;
          } else if (m === dRight) {
            nx = 1;
            nz = 0;
            pen = dRight + entityRadius + eps;
          } else if (m === dFront) {
            nx = 0;
            nz = -1;
            pen = dFront + entityRadius + eps;
          } else {
            nx = 0;
            nz = 1;
            pen = dBack + entityRadius + eps;
          }
        }
      }

      if (pen > 0) {
        x += nx * pen;
        z += nz * pen;
        hit = true;
        passHit = true;
        lastNx = nx;
        lastNz = nz;

        // Tangent slide: remove inward normal component from desired movement
        const dot = sx * nx + sz * nz;
        if (dot < 0) {
          sx -= nx * dot;
          sz -= nz * dot;
        }
      }
    }
    if (!passHit) break;
  }

  out.x = x;
  out.z = z;
  out.hit = hit;
  out.nx = lastNx;
  out.nz = lastNz;
  out.slideX = sx;
  out.slideZ = sz;
  return out;
}

/** Returns true when (x, z) is outside every matching solid collider by at least `clearance`. */
export function isPointClearOfColliders(
  x: number,
  z: number,
  clearance: number,
  colliders: readonly SolidCollider[],
  activeTier: number,
  scope: 'town' | 'exterior' | 'interior' = 'town',
): boolean {
  for (let i = 0; i < colliders.length; i += 1) {
    const col = colliders[i];
    if (col.minTier !== undefined && col.minTier > activeTier) continue;
    if (scope === 'town' && col.exteriorOnly) continue;
    if (scope === 'exterior' && col.interiorOnly) continue;

    if (col.kind === 'circle') {
      const dx = x - col.x;
      const dz = z - col.z;
      const minDist = col.radius + clearance;
      if (dx * dx + dz * dz < minDist * minDist) return false;
    } else {
      if (
        x > col.minX - clearance &&
        x < col.maxX + clearance &&
        z > col.minZ - clearance &&
        z < col.maxZ + clearance
      ) {
        return false;
      }
    }
  }
  return true;
}
