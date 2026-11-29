import type {BodyKind, PresetScenarioId} from './solarPhysics';

/**
 * Pure Visual World Coordinate & Adaptive Scale Mathematics (Phase A.5.2 — Step 2.2.1).
 *
 * Strictly side-effect free:
 * - Zero mutations, zero Three.js / React dependencies, zero runtime physics coupling.
 * - Preserves Physics World as the single authoritative source of truth.
 * - Provides an exact 1:1 inner Solar System + Habitable Zone (<= 380 world units),
 *   C^1-smooth monotonically expanding outer orbital mapping, safeguarded inverse mapping,
 *   and camera-distance-dependent adaptive visual radius calculation.
 */

export interface Vec3Point {
  x: number;
  y: number;
  z: number;
}

export interface HybridOrbitMappingConfig {
  /** Legacy 1:1 inner boundary (world units), used only when innerExpansionFactor === 1. */
  hingeRadius: number;
  /** Asymptotic extra expansion factor above 1.0 (far slope = max(innerExpansionFactor, 1 + expansionSlope)). */
  expansionSlope: number;
  /** Characteristic radial scale (world units) governing smoothness of radial ramp-up. */
  transitionScale: number;
  /** Tunable inner-region radial expansion baseline at r -> 0 (default 1.48, ~1.54x-1.63x across Mercury..Mars). */
  innerExpansionFactor?: number;
}

export const SOLAR_HYBRID_ORBIT_CONFIG: Readonly<
  Required<HybridOrbitMappingConfig>
> = {
  // Reference 380-wu boundary from the previous 1:1 hinge (Mars..outer HZ);
  // full Hybrid expansion now begins smoothly from r = 0 with zero kink at 380 wu.
  hingeRadius: 380,
  innerExpansionFactor: 1.48,
  expansionSlope: 1.65,
  transitionScale: 900,
};

export interface AdaptiveScaleCategoryRule {
  maxMultiplier: number;
  angularSlope: number;
  angularExponent: number;
  nearDistanceMultiplier: number;
  nearDistanceMin: number;
  farDistance: number;
}

export interface AdaptiveScaleTransitionConfig {
  /** Override near-distance threshold (world units). */
  nearDistance?: number;
  /** Override far-distance threshold (world units). */
  farDistance?: number;
  /** Override max multiplier cap (>= 1). */
  maxMultiplier?: number;
}

export interface AdaptiveVisualRadiusParams {
  physicalRadius: number;
  cameraDistance: number;
  bodyKind: BodyKind;
  presetId?: PresetScenarioId;
  transition?: AdaptiveScaleTransitionConfig;
}

const DEFAULT_STAR_CENTER: Readonly<Vec3Point> = {x: 0, y: 0, z: 0};

const ADAPTIVE_CATEGORY_RULES: Record<
  'sun' | 'blackhole' | 'giant_planet' | 'rocky_planet' | 'dwarf' | 'moon' | 'asteroid' | 'rocket',
  Readonly<AdaptiveScaleCategoryRule>
> = {
  // Stars remain tightly capped so flare/corona never engulfs inner planets.
  sun: {
    maxMultiplier: 1.22,
    angularSlope: 0.014,
    angularExponent: 0.72,
    nearDistanceMultiplier: 14,
    nearDistanceMin: 308,
    farDistance: 3200,
  },
  blackhole: {
    maxMultiplier: 1.35,
    angularSlope: 0.015,
    angularExponent: 0.72,
    nearDistanceMultiplier: 16,
    nearDistanceMin: 240,
    farDistance: 3000,
  },
  giant_planet: {
    maxMultiplier: 1.8,
    angularSlope: 0.02,
    angularExponent: 0.75,
    nearDistanceMultiplier: 20,
    nearDistanceMin: 200,
    farDistance: 2800,
  },
  rocky_planet: {
    maxMultiplier: 2.4,
    angularSlope: 0.018,
    angularExponent: 0.75,
    nearDistanceMultiplier: 26,
    nearDistanceMin: 150,
    farDistance: 2600,
  },
  dwarf: {
    maxMultiplier: 2.6,
    angularSlope: 0.016,
    angularExponent: 0.75,
    nearDistanceMultiplier: 28,
    nearDistanceMin: 150,
    farDistance: 2600,
  },
  // Moons stay conservatively capped so they never visually dominate their parent planet.
  moon: {
    maxMultiplier: 1.5,
    angularSlope: 0.008,
    angularExponent: 0.7,
    nearDistanceMultiplier: 24,
    nearDistanceMin: 140,
    farDistance: 2400,
  },
  asteroid: {
    maxMultiplier: 2.2,
    angularSlope: 0.012,
    angularExponent: 0.74,
    nearDistanceMultiplier: 24,
    nearDistanceMin: 140,
    farDistance: 2400,
  },
  rocket: {
    maxMultiplier: 1.0,
    angularSlope: 0,
    angularExponent: 1,
    nearDistanceMultiplier: 1,
    nearDistanceMin: 0,
    farDistance: 1000,
  },
};

function isFiniteNonNegative(value: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isFiniteVec3(v: Vec3Point | null | undefined): v is Vec3Point {
  return (
    v !== null &&
    v !== undefined &&
    Number.isFinite(v.x) &&
    Number.isFinite(v.y) &&
    Number.isFinite(v.z)
  );
}

function resolveOrbitConfig(
  config?: Partial<HybridOrbitMappingConfig>,
): Required<HybridOrbitMappingConfig> {
  const hingeRadius =
    config?.hingeRadius !== undefined &&
    Number.isFinite(config.hingeRadius) &&
    config.hingeRadius >= 0
      ? config.hingeRadius
      : SOLAR_HYBRID_ORBIT_CONFIG.hingeRadius;
  const expansionSlope =
    config?.expansionSlope !== undefined &&
    Number.isFinite(config.expansionSlope) &&
    config.expansionSlope >= 0
      ? config.expansionSlope
      : SOLAR_HYBRID_ORBIT_CONFIG.expansionSlope;
  const transitionScale =
    config?.transitionScale !== undefined &&
    Number.isFinite(config.transitionScale) &&
    config.transitionScale > 0
      ? config.transitionScale
      : SOLAR_HYBRID_ORBIT_CONFIG.transitionScale;
  const innerExpansionFactor =
    config?.innerExpansionFactor !== undefined &&
    Number.isFinite(config.innerExpansionFactor) &&
    config.innerExpansionFactor > 0
      ? config.innerExpansionFactor
      : SOLAR_HYBRID_ORBIT_CONFIG.innerExpansionFactor;

  return {hingeRadius, expansionSlope, transitionScale, innerExpansionFactor};
}

/**
 * Evaluates u - ln(1 + u) accurately without catastrophic cancellation for small u >= 0.
 */
function uMinusLog1pU(u: number): number {
  if (u < 1e-4) {
    return u * u * (0.5 - u * (1 / 3 - u * (0.25 - u * 0.2)));
  }
  return u - Math.log1p(u);
}

/**
 * Returns true when Hybrid Visual Mapping is active for the given preset.
 * Non-solar presets ('earth-mars-collision', 'trappist-1', 'kepler-16') strictly use identity.
 */
export function isHybridVisualMappingActive(presetId: PresetScenarioId = 'solar'): boolean {
  return presetId === 'solar';
}

/**
 * Maps a physical heliocentric radial distance (world units) to visual radial distance.
 *
 * Smooth C^inf progressive formula for preset 'solar' (when innerExpansionFactor !== 1 or hingeRadius === 0):
 *   f(r) = gamma_0 * r + beta * S * (r / S - ln(1 + r / S))
 * where gamma_0 = innerExpansionFactor (default 1.48),
 *       farSlope = expansionSlope === 0 ? gamma_0 : max(gamma_0, 1 + expansionSlope) (default 2.65),
 *       beta = farSlope - gamma_0, and S = transitionScale (default 900).
 *   - f(0) = 0 (Sun remains radial origin)
 *   - f'(r) = gamma_0 + beta * r / (r + S) >= gamma_0 > 0 everywhere (strictly monotonic & C^inf)
 *   - Expands Mercury..Mars progressively (~1.54x..1.63x) and smoothly reconciles into the outer slope 2.65.
 *
 * When innerExpansionFactor === 1 and hingeRadius > 0, preserves legacy 1:1 inner hinge behavior.
 * Identity for all non-solar presets.
 */
export function mapPhysicsRadiusToVisual(
  physicsRadius: number,
  presetId: PresetScenarioId = 'solar',
  config?: Partial<HybridOrbitMappingConfig>,
): number {
  if (!Number.isFinite(physicsRadius)) {
    return 0;
  }
  if (physicsRadius <= 0) {
    return 0;
  }
  if (!isHybridVisualMappingActive(presetId)) {
    return physicsRadius;
  }

  const {hingeRadius, expansionSlope, transitionScale, innerExpansionFactor} =
    resolveOrbitConfig(config);

  if (innerExpansionFactor === 1 && hingeRadius > 0) {
    if (physicsRadius <= hingeRadius || expansionSlope === 0) {
      return physicsRadius;
    }
    const d = physicsRadius - hingeRadius;
    const u = d / transitionScale;
    const excess = expansionSlope * transitionScale * uMinusLog1pU(u);
    return hingeRadius + d + excess;
  }

  const farSlope =
    expansionSlope === 0
      ? innerExpansionFactor
      : Math.max(innerExpansionFactor, 1 + expansionSlope);
  const outerRamp = farSlope - innerExpansionFactor;
  if (outerRamp === 0) {
    return innerExpansionFactor * physicsRadius;
  }

  const u = physicsRadius / transitionScale;
  const excess = outerRamp * transitionScale * uMinusLog1pU(u);
  return innerExpansionFactor * physicsRadius + excess;
}

/**
 * Safeguarded inverse of mapPhysicsRadiusToVisual().
 * Recovers physical radial distance from visual radial distance to < 1e-11 precision.
 */
export function mapVisualRadiusToPhysics(
  visualRadius: number,
  presetId: PresetScenarioId = 'solar',
  config?: Partial<HybridOrbitMappingConfig>,
): number {
  if (!Number.isFinite(visualRadius)) {
    return 0;
  }
  if (visualRadius <= 0) {
    return 0;
  }
  if (!isHybridVisualMappingActive(presetId)) {
    return visualRadius;
  }

  const {hingeRadius, expansionSlope, transitionScale, innerExpansionFactor} =
    resolveOrbitConfig(config);

  if (innerExpansionFactor === 1 && hingeRadius > 0) {
    if (visualRadius <= hingeRadius || expansionSlope === 0) {
      return visualRadius;
    }

    const y = visualRadius - hingeRadius;
    // Since 1 <= g'(d) <= 1 + alpha everywhere on [0, +inf), the true root lies in [lo, hi].
    let lo = y / (1 + expansionSlope);
    let hi = y;
    let d = 0.5 * (lo + hi);
    const tol = Math.max(1e-12, y * 1e-13);

    for (let i = 0; i < 48; i++) {
      const u = d / transitionScale;
      const gVal = d + expansionSlope * transitionScale * uMinusLog1pU(u);
      const err = gVal - y;

      if (Math.abs(err) <= tol) {
        break;
      }

      if (err < 0) {
        lo = d;
      } else {
        hi = d;
      }

      const gPrime = 1 + (expansionSlope * d) / (d + transitionScale);
      const next = d - err / gPrime;

      if (next > lo && next < hi) {
        d = next;
      } else {
        d = 0.5 * (lo + hi);
      }

      if (hi - lo <= tol) {
        break;
      }
    }

    return hingeRadius + d;
  }

  const farSlope =
    expansionSlope === 0
      ? innerExpansionFactor
      : Math.max(innerExpansionFactor, 1 + expansionSlope);
  const outerRamp = farSlope - innerExpansionFactor;
  if (outerRamp === 0) {
    return visualRadius / innerExpansionFactor;
  }

  const y = visualRadius;
  // Since gamma_0 <= f'(r) <= farSlope everywhere on [0, +inf), the unique root lies in [lo, hi].
  let lo = y / farSlope;
  let hi = y / innerExpansionFactor;
  let r = 0.5 * (lo + hi);
  const tol = Math.max(1e-12, y * 1e-13);

  for (let i = 0; i < 48; i++) {
    const u = r / transitionScale;
    const fVal =
      innerExpansionFactor * r + outerRamp * transitionScale * uMinusLog1pU(u);
    const err = fVal - y;

    if (Math.abs(err) <= tol) {
      break;
    }

    if (err < 0) {
      lo = r;
    } else {
      hi = r;
    }

    const fPrime =
      innerExpansionFactor + (outerRamp * r) / (r + transitionScale);
    const next = r - err / fPrime;

    // Safeguard: stay strictly inside (lo, hi), otherwise bisect.
    if (next > lo && next < hi) {
      r = next;
    } else {
      r = 0.5 * (lo + hi);
    }

    if (hi - lo <= tol) {
      break;
    }
  }

  return r;
}

/**
 * Maps a 3D physics position to a 3D visual position centered on primaryStarPos.
 * Preserves the exact unit direction vector and keeps the primary star center invariant.
 * Returns bit-exact input coordinates when in identity preset or at zero radius.
 */
export function mapPhysicsPosToVisual(
  physicsPos: Vec3Point,
  primaryStarPos: Vec3Point = DEFAULT_STAR_CENTER,
  presetId: PresetScenarioId = 'solar',
  config?: Partial<HybridOrbitMappingConfig>,
): Vec3Point {
  if (!isFiniteVec3(physicsPos)) {
    return {x: 0, y: 0, z: 0};
  }
  if (!isHybridVisualMappingActive(presetId) || !isFiniteVec3(primaryStarPos)) {
    return {x: physicsPos.x, y: physicsPos.y, z: physicsPos.z};
  }

  const dx = physicsPos.x - primaryStarPos.x;
  const dy = physicsPos.y - primaryStarPos.y;
  const dz = physicsPos.z - primaryStarPos.z;
  const rPhys = Math.hypot(dx, dy, dz);

  if (rPhys === 0) {
    return {x: physicsPos.x, y: physicsPos.y, z: physicsPos.z};
  }

  const rVis = mapPhysicsRadiusToVisual(rPhys, presetId, config);
  if (rVis === rPhys) {
    return {x: physicsPos.x, y: physicsPos.y, z: physicsPos.z};
  }

  const scale = rVis / rPhys;
  return {
    x: primaryStarPos.x + dx * scale,
    y: primaryStarPos.y + dy * scale,
    z: primaryStarPos.z + dz * scale,
  };
}

/**
 * Exact inverse of mapPhysicsPosToVisual(), recovering original 3D physics coordinates
 * from a 3D visual coordinate centered on primaryStarPos.
 */
export function mapVisualPosToPhysics(
  visualPos: Vec3Point,
  primaryStarPos: Vec3Point = DEFAULT_STAR_CENTER,
  presetId: PresetScenarioId = 'solar',
  config?: Partial<HybridOrbitMappingConfig>,
): Vec3Point {
  if (!isFiniteVec3(visualPos)) {
    return {x: 0, y: 0, z: 0};
  }
  if (!isHybridVisualMappingActive(presetId) || !isFiniteVec3(primaryStarPos)) {
    return {x: visualPos.x, y: visualPos.y, z: visualPos.z};
  }

  const dx = visualPos.x - primaryStarPos.x;
  const dy = visualPos.y - primaryStarPos.y;
  const dz = visualPos.z - primaryStarPos.z;
  const rVis = Math.hypot(dx, dy, dz);

  if (rVis === 0) {
    return {x: visualPos.x, y: visualPos.y, z: visualPos.z};
  }

  const rPhys = mapVisualRadiusToPhysics(rVis, presetId, config);
  if (rPhys === rVis) {
    return {x: visualPos.x, y: visualPos.y, z: visualPos.z};
  }

  const scale = rPhys / rVis;
  return {
    x: primaryStarPos.x + dx * scale,
    y: primaryStarPos.y + dy * scale,
    z: primaryStarPos.z + dz * scale,
  };
}

function resolveAdaptiveCategoryRule(
  bodyKind: BodyKind,
  physicalRadius: number,
): Readonly<AdaptiveScaleCategoryRule> {
  if (bodyKind === 'sun') return ADAPTIVE_CATEGORY_RULES.sun;
  if (bodyKind === 'blackhole') return ADAPTIVE_CATEGORY_RULES.blackhole;
  if (bodyKind === 'moon') return ADAPTIVE_CATEGORY_RULES.moon;
  if (bodyKind === 'dwarf') return ADAPTIVE_CATEGORY_RULES.dwarf;
  if (bodyKind === 'asteroid') return ADAPTIVE_CATEGORY_RULES.asteroid;
  if (bodyKind === 'rocket') return ADAPTIVE_CATEGORY_RULES.rocket;
  return physicalRadius >= 6.5
    ? ADAPTIVE_CATEGORY_RULES.giant_planet
    : ADAPTIVE_CATEGORY_RULES.rocky_planet;
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  if (x <= edge0) return 0;
  if (x >= edge1) return 1;
  const t = (x - edge0) / Math.max(1e-6, edge1 - edge0);
  return t * t * (3 - 2 * t);
}

/**
 * Computes camera-distance-dependent visual radius without mutating physical radius.
 * - Close-up (cameraDistance <= nearDistance): returns physicalRadius identically (1:1).
 * - Wide/overview distances: smoothly increases visual size toward conservative per-category caps,
 *   preserving planet/moon visual hierarchy while providing an angular readability floor for small objects.
 * - Non-solar presets return physicalRadius identically.
 */
export function computeAdaptiveVisualRadius(params: AdaptiveVisualRadiusParams): number {
  const {
    physicalRadius,
    cameraDistance,
    bodyKind,
    presetId = 'solar',
    transition,
  } = params;

  if (!isFiniteNonNegative(physicalRadius) || physicalRadius === 0) {
    return 0;
  }
  if (!isHybridVisualMappingActive(presetId)) {
    return physicalRadius;
  }
  if (!Number.isFinite(cameraDistance) || cameraDistance <= 0) {
    return physicalRadius;
  }

  const rule = resolveAdaptiveCategoryRule(bodyKind, physicalRadius);
  const maxMultiplier =
    transition?.maxMultiplier !== undefined &&
    Number.isFinite(transition.maxMultiplier) &&
    transition.maxMultiplier >= 1
      ? transition.maxMultiplier
      : rule.maxMultiplier;

  if (maxMultiplier <= 1) {
    return physicalRadius;
  }

  const nearDistance =
    transition?.nearDistance !== undefined &&
    Number.isFinite(transition.nearDistance) &&
    transition.nearDistance >= 0
      ? transition.nearDistance
      : Math.max(rule.nearDistanceMin, physicalRadius * rule.nearDistanceMultiplier);

  const farDistance =
    transition?.farDistance !== undefined &&
    Number.isFinite(transition.farDistance) &&
    transition.farDistance > nearDistance
      ? transition.farDistance
      : Math.max(nearDistance + 400, rule.farDistance);

  if (cameraDistance <= nearDistance) {
    return physicalRadius;
  }

  const blend = smoothstep01(nearDistance, farDistance, cameraDistance);
  const proportionalTarget = physicalRadius * (1 + (maxMultiplier - 1) * blend);
  const angularFloor = rule.angularSlope * Math.pow(cameraDistance, rule.angularExponent);
  const angularLifted = physicalRadius + blend * Math.max(0, angularFloor - physicalRadius);

  return Math.min(physicalRadius * maxMultiplier, Math.max(proportionalTarget, angularLifted));
}
