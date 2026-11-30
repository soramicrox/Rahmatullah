import {startTransition, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js';
import {VignetteShader} from 'three/examples/jsm/shaders/VignetteShader.js';
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  FlaskConical,
  Loader2,
  Lock,
  Menu,
  Minus,
  MousePointer2,
  Orbit,
  Pause,
  Play,
  Plus,
  Rewind,
  Rocket,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {spaceAudio} from './spaceAudio';
import {
  ASTEROID_PRESETS,
  AU_IN_WORLD_UNITS,
  BLACK_HOLE_PRESETS,
  computeBodyPhysicsMetrics,
  computeGravitationalInteractionInfo,
  computeImpactorLaunchState,
  computeMeteorProfile,
  computeRocketDamage,
  computeSimToRealDaysFactor,
  computeSimVelocityToKmS,
  computeSurfaceGravity,
  createInitialBeltObjects,
  createInitialComets,
  createInitialSolarSystem,
  createPresetScenario,
  createSnapshot,
  estimateMeteorImpactDamagePct,
  formatSci,
  G_CONST,
  GAS_PLANET_PRESETS,
  getImpactSpeedSim,
  MOON_PRESETS,
  ORBIT_GUIDE_RADII,
  PLANET_ATTACK_TEMPLATES,
  PRESET_SEARCH_CATALOG,
  restoreSnapshot,
  ROCKY_PLANET_PRESETS,
  shatterBodyIntoDebris,
  SOFTENING_SQ,
  spawnExplosion3D,
  STAR_PRESETS,
  stepComets3D,
  stepPhysicsBatch3D,
  SUN_MASS,
  TOOL_POWER_LABELS,
  triggerStarExplosion3D,
  type AsteroidPresetId,
  type BeltObject,
  type BlackHolePresetId,
  type CelestialBody,
  type CollisionMode,
  type CometObject,
  type DebrisParticle,
  type GasPlanetPresetId,
  type GravitationalInteractionInfo,
  type ImpactSpeedPreset,
  type MeteorKind,
  type MeteorSize,
  type MoonPresetId,
  type PresetScenarioId,
  type RocketVariant,
  type RockyPlanetPresetId,
  type Shockwave,
  type SimSnapshot,
  type StarPresetId,
  type ToolPowerLevel,
  type TrailPoint,
} from './solarPhysics';
import {
  applyBodyColorModeAppearance,
  buildSplitHemisphereGeometry,
  coolPlanetDamage,
  createAnimatedStarMaterial,
  createFresnelAtmosphereMaterial,
  createGlowTexture,
  createJaggedRockGeometry,
  createMoltenCrossSectionCapMaterial,
  createPlanetaryRadialRingMesh,
  createPlanetDamageOverlay,
  createRealisticBlackHoleBundle,
  createRocketMeshGroup,
  createSaturnRadialRingMesh,
  createSharpStarTexture,
  createStarCoronaShellMaterial,
  createStarFlareTexture,
  createTwinklingStarfieldMaterial,
  createZodiacalGlowTexture,
  deformPlanetGeometry,
  describeSurfaceRegion,
  detectLikelyMobile,
  detectMobileLandscape,
  detectMobileSpaceLayout,
  detectSoftwareWebGL,
  formatPlanetDamageReport,
  getCachedCrackEmissiveTexture,
  getCachedRealSpaceTexture,
  getImmediateCachedPlanetSurfaceMaps,
  getImmediateReadyRealBodyBundle,
  getOrHydrateEarthCloudTexture,
  getOrHydratePlanetSurfaceMapsAsync,
  getPlanetMaterialPbrParams,
  getRealSolarSystemBodyConfig,
  isRealSpaceTextureReady,
  loadRealBodyTextureBundleAsync,
  loadRealSpaceTextureAsync,
  normalizeRealBodyId,
  preloadPrioritySpaceTextures,
  stampLandingMark,
  stampLaserSliceSegment,
  stampMassiveCollisionScars,
  stampPlanetDamage,
  type BodyColorMode,
  type PlanetDamageOverlay,
  type RealBodyTextureBundle,
  type RealisticBlackHoleBundle,
} from './threeSpaceHelpers';
import {
  PlanetInspectorPanel,
  type ActionDeltaSummary,
  type PlanetInspectorData,
} from './PlanetInspectorPanel';
import {GuidedAstronomyLab} from './lab/GuidedAstronomyLab';
import {
  buildLabBodySnapshots,
  type LabSimulatorTelemetry,
} from './lab/labTelemetry';
import {
  createHabitableZoneOverlay,
  formatHzAu,
  formatSolarLuminosity,
  type HabitableZoneStatusSummary,
} from './habitableZoneOverlay';
import type {HabitableZoneResult} from './solarAnalysis';
import {
  computeAdaptiveVisualRadius,
  isHybridVisualMappingActive,
  mapPhysicsPosToVisual,
  mapPhysicsRadiusToVisual,
  mapVisualPosToPhysics,
  mapVisualRadiusToPhysics,
  type AdaptiveVisualRadiusParams,
  type Vec3Point,
} from './hybridVisualScale';

/**
 * STEP 2.2.4.1 Feature Gate — Primary Body Radial Visual Position Integration.
 * Strictly defaults to false so live simulator rendering stays unchanged until
 * orbit guides, trails, comets, camera targets, and interaction raycasts are migrated.
 */
export const ENABLE_HYBRID_RADIAL_VISUAL_POSITION = true;

export interface BodyVisualPositionContext {
  presetId: PresetScenarioId;
  primaryStar?: CelestialBody;
  bodyById?: ReadonlyMap<string, CelestialBody>;
  enableRadialMapping?: boolean;
}

const tmpBoundaryPhysPoint: Vec3Point = {x: 0, y: 0, z: 0};
const tmpBoundaryStarPoint: Vec3Point = {x: 0, y: 0, z: 0};

/**
 * Pure visual-coordinate boundary for primary celestial bodies (STEP 2.2.4.1).
 * Reads physical coordinates without mutating them and delegates radial mapping
 * to mapPhysicsPosToVisual(), keeping moons strictly relative to their parent planet.
 */
export function resolveBodyVisualPosition(
  body: CelestialBody,
  ctx: BodyVisualPositionContext,
  out: Vec3Point = {x: 0, y: 0, z: 0},
): Vec3Point {
  out.x = body.x;
  out.y = body.y;
  out.z = body.z;

  const radialEnabled =
    ctx.enableRadialMapping ?? ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
  if (!radialEnabled || !isHybridVisualMappingActive(ctx.presetId)) {
    return out;
  }

  const primaryStar = ctx.primaryStar;
  if (
    !primaryStar ||
    !Number.isFinite(body.x) ||
    !Number.isFinite(body.y) ||
    !Number.isFinite(body.z) ||
    !Number.isFinite(primaryStar.x) ||
    !Number.isFinite(primaryStar.y) ||
    !Number.isFinite(primaryStar.z)
  ) {
    return out;
  }

  // Primary star remains anchored at its physical visual coordinate.
  if (body === primaryStar || body.id === primaryStar.id) {
    return out;
  }

  // Moons without a parentId lack a reliable parent relationship — do not guess.
  if (body.kind === 'moon' && !body.parentId) {
    return out;
  }

  // Unparented in-flight rockets stay physical until trajectory/interaction migration.
  if (body.kind === 'rocket' && !body.parentId) {
    return out;
  }

  tmpBoundaryStarPoint.x = primaryStar.x;
  tmpBoundaryStarPoint.y = primaryStar.y;
  tmpBoundaryStarPoint.z = primaryStar.z;

  // Parented bodies (moons, docked rockets) preserve exact local offset from parent's visual position.
  if (body.parentId) {
    const bodyById = ctx.bodyById;
    if (!bodyById) {
      return out;
    }

    let rootAncestor: CelestialBody = body;
    let depth = 0;
    const maxHierarchyDepth = 4;
    while (rootAncestor.parentId) {
      if (depth >= maxHierarchyDepth) {
        return out;
      }
      const nextParent = bodyById.get(rootAncestor.parentId);
      if (
        !nextParent ||
        nextParent.id === rootAncestor.id ||
        nextParent.id === body.id ||
        !Number.isFinite(nextParent.x) ||
        !Number.isFinite(nextParent.y) ||
        !Number.isFinite(nextParent.z)
      ) {
        return out;
      }
      rootAncestor = nextParent;
      depth++;
    }

    if (rootAncestor === primaryStar || rootAncestor.id === primaryStar.id) {
      return out;
    }

    tmpBoundaryPhysPoint.x = rootAncestor.x;
    tmpBoundaryPhysPoint.y = rootAncestor.y;
    tmpBoundaryPhysPoint.z = rootAncestor.z;
    const ancestorVisual = mapPhysicsPosToVisual(
      tmpBoundaryPhysPoint,
      tmpBoundaryStarPoint,
      ctx.presetId,
    );
    out.x = ancestorVisual.x + (body.x - rootAncestor.x);
    out.y = ancestorVisual.y + (body.y - rootAncestor.y);
    out.z = ancestorVisual.z + (body.z - rootAncestor.z);
    return out;
  }

  tmpBoundaryPhysPoint.x = body.x;
  tmpBoundaryPhysPoint.y = body.y;
  tmpBoundaryPhysPoint.z = body.z;
  const mapped = mapPhysicsPosToVisual(
    tmpBoundaryPhysPoint,
    tmpBoundaryStarPoint,
    ctx.presetId,
  );
  out.x = mapped.x;
  out.y = mapped.y;
  out.z = mapped.z;
  return out;
}

export interface SecondaryVisualMappingContext {
  presetId: PresetScenarioId;
  primaryStar?: Pick<CelestialBody, 'x' | 'y' | 'z'>;
  enableRadialMapping?: boolean;
}

export function isSecondaryRadialVisualMappingActive(
  ctx: SecondaryVisualMappingContext,
): boolean {
  const radialEnabled =
    ctx.enableRadialMapping ?? ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
  if (!radialEnabled || !isHybridVisualMappingActive(ctx.presetId)) {
    return false;
  }
  const star = ctx.primaryStar;
  return Boolean(
    star &&
      Number.isFinite(star.x) &&
      Number.isFinite(star.y) &&
      Number.isFinite(star.z),
  );
}

/**
 * Builds planetary orbit guide circle vertices centered on primaryStar (mapped radially
 * via mapPhysicsPosToVisual when enabled) or unmapped at origin when disabled/non-solar.
 */
export function buildOrbitGuideVertices(
  radius: number,
  segs: number,
  ctx: SecondaryVisualMappingContext,
): Float32Array {
  const out = new Float32Array((segs + 1) * 3);
  const active = isSecondaryRadialVisualMappingActive(ctx);
  const star = ctx.primaryStar;
  if (active && star) {
    tmpBoundaryStarPoint.x = star.x;
    tmpBoundaryStarPoint.y = star.y;
    tmpBoundaryStarPoint.z = star.z;
  }
  for (let k = 0; k <= segs; k++) {
    const a = (k / segs) * Math.PI * 2;
    const cosA = Math.cos(a) * radius;
    const sinA = Math.sin(a) * radius;
    const idx = k * 3;
    if (active && star) {
      tmpBoundaryPhysPoint.x = star.x + cosA;
      tmpBoundaryPhysPoint.y = star.y;
      tmpBoundaryPhysPoint.z = star.z + sinA;
      const mapped = mapPhysicsPosToVisual(
        tmpBoundaryPhysPoint,
        tmpBoundaryStarPoint,
        ctx.presetId,
      );
      out[idx] = mapped.x;
      out[idx + 1] = mapped.y;
      out[idx + 2] = mapped.z;
    } else {
      out[idx] = cosA;
      out[idx + 1] = 0;
      out[idx + 2] = sinA;
    }
  }
  return out;
}

/**
 * Pure visual-coordinate mapper for Asteroid & Kuiper Belt objects (Stage A).
 * Leaves physical BeltObject coordinates untouched.
 */
export function resolveBeltObjectVisualPosition(
  obj: Pick<BeltObject, 'x' | 'y' | 'z'>,
  ctx: SecondaryVisualMappingContext,
  out: Vec3Point = {x: 0, y: 0, z: 0},
): Vec3Point {
  out.x = obj.x;
  out.y = obj.y;
  out.z = obj.z;

  if (!isSecondaryRadialVisualMappingActive(ctx)) {
    return out;
  }
  const star = ctx.primaryStar!;
  if (
    !Number.isFinite(obj.x) ||
    !Number.isFinite(obj.y) ||
    !Number.isFinite(obj.z)
  ) {
    return out;
  }

  tmpBoundaryPhysPoint.x = obj.x;
  tmpBoundaryPhysPoint.y = obj.y;
  tmpBoundaryPhysPoint.z = obj.z;
  tmpBoundaryStarPoint.x = star.x;
  tmpBoundaryStarPoint.y = star.y;
  tmpBoundaryStarPoint.z = star.z;

  const mapped = mapPhysicsPosToVisual(
    tmpBoundaryPhysPoint,
    tmpBoundaryStarPoint,
    ctx.presetId,
  );
  out.x = mapped.x;
  out.y = mapped.y;
  out.z = mapped.z;
  return out;
}

export interface BeltVisualBoundsResult {
  centerX: number;
  centerY: number;
  centerZ: number;
  radius: number;
  activeCount: number;
}

/**
 * Computes conservative visual bounding sphere covering all non-detached instances
 * (including collision-shattered outer debris) when radial mapping is active,
 * and restores baseline fixed bounds when disabled/non-solar.
 */
export function computeBeltVisualBounds(
  beltObjects: readonly BeltObject[],
  beltKind: 'asteroid' | 'kuiper',
  ctx: SecondaryVisualMappingContext,
  maxInstances = beltKind === 'asteroid' ? 340 + 240 : 300,
): BeltVisualBoundsResult {
  const defaultRadius = beltKind === 'asteroid' ? 560 : 1580;
  if (!isSecondaryRadialVisualMappingActive(ctx)) {
    return {
      centerX: 0,
      centerY: 0,
      centerZ: 0,
      radius: defaultRadius,
      activeCount: 0,
    };
  }
  const star = ctx.primaryStar!;
  let slotCount = 0;
  let activeCount = 0;
  let maxRadius = 0;
  const tmpPt: Vec3Point = {x: 0, y: 0, z: 0};

  for (let i = 0; i < beltObjects.length; i++) {
    const obj = beltObjects[i];
    if (!obj || obj.belt !== beltKind || slotCount >= maxInstances) continue;
    slotCount++;
    if (obj.detached) continue;
    resolveBeltObjectVisualPosition(obj, ctx, tmpPt);
    const dist = Math.hypot(
      tmpPt.x - star.x,
      tmpPt.y - star.y,
      tmpPt.z - star.z,
    );
    const margin = Number.isFinite(obj.scale) ? Math.max(0, obj.scale) * 1.6 : 0;
    const extent = dist + margin;
    if (extent > maxRadius) {
      maxRadius = extent;
    }
    activeCount++;
  }

  return {
    centerX: star.x,
    centerY: star.y,
    centerZ: star.z,
    radius: activeCount > 0 ? Math.max(1, maxRadius) : defaultRadius,
    activeCount,
  };
}

/**
 * Pure visual-coordinate mapper for periodic comets (Stage A).
 * Physical comet kinematics and tailActivateDist remain strictly physical.
 */
export function resolveCometVisualPosition(
  comet: Pick<CometObject, 'x' | 'y' | 'z'>,
  ctx: SecondaryVisualMappingContext,
  out: Vec3Point = {x: 0, y: 0, z: 0},
): Vec3Point {
  out.x = comet.x;
  out.y = comet.y;
  out.z = comet.z;

  if (!isSecondaryRadialVisualMappingActive(ctx)) {
    return out;
  }
  const star = ctx.primaryStar!;
  if (
    !Number.isFinite(comet.x) ||
    !Number.isFinite(comet.y) ||
    !Number.isFinite(comet.z)
  ) {
    return out;
  }

  tmpBoundaryPhysPoint.x = comet.x;
  tmpBoundaryPhysPoint.y = comet.y;
  tmpBoundaryPhysPoint.z = comet.z;
  tmpBoundaryStarPoint.x = star.x;
  tmpBoundaryStarPoint.y = star.y;
  tmpBoundaryStarPoint.z = star.z;

  const mapped = mapPhysicsPosToVisual(
    tmpBoundaryPhysPoint,
    tmpBoundaryStarPoint,
    ctx.presetId,
  );
  out.x = mapped.x;
  out.y = mapped.y;
  out.z = mapped.z;
  return out;
}

/**
 * Maps Oort Cloud shell vertices outward beyond mapped Kuiper/Pluto when active,
 * or preserves/restores exact baseline shell coordinates when disabled/non-solar.
 */
export function syncOortCloudPositions(
  basePositions: Float32Array,
  targetPositions: Float32Array,
  ctx: SecondaryVisualMappingContext,
): boolean {
  const len = Math.min(basePositions.length, targetPositions.length);
  if (!isSecondaryRadialVisualMappingActive(ctx)) {
    let changed = false;
    for (let i = 0; i < len; i++) {
      if (targetPositions[i] !== basePositions[i]) {
        targetPositions[i] = basePositions[i];
        changed = true;
      }
    }
    return changed;
  }

  const star = ctx.primaryStar!;
  tmpBoundaryStarPoint.x = star.x;
  tmpBoundaryStarPoint.y = star.y;
  tmpBoundaryStarPoint.z = star.z;

  for (let i = 0; i + 2 < len; i += 3) {
    tmpBoundaryPhysPoint.x = star.x + basePositions[i];
    tmpBoundaryPhysPoint.y = star.y + basePositions[i + 1];
    tmpBoundaryPhysPoint.z = star.z + basePositions[i + 2];
    const mapped = mapPhysicsPosToVisual(
      tmpBoundaryPhysPoint,
      tmpBoundaryStarPoint,
      ctx.presetId,
    );
    targetPositions[i] = mapped.x;
    targetPositions[i + 1] = mapped.y;
    targetPositions[i + 2] = mapped.z;
  }
  return true;
}

/**
 * Aligns Habitable Zone overlay RingGeometry & Line circle vertices from physical world radii
 * into Visual World radii once per rebuilt geometry when Hybrid radial mapping is active,
 * leaving solarAnalysis.ts, habitableZoneOverlay.ts, and scientific AU HUD values untouched.
 */
export function applyHybridVisualMappingToHabitableZoneGroup(
  group: THREE.Group,
  presetId: PresetScenarioId,
  enableRadialMapping: boolean = ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
): boolean {
  if (!enableRadialMapping || !isHybridVisualMappingActive(presetId)) {
    return false;
  }

  let mappedAny = false;
  for (let cIdx = 0; cIdx < group.children.length; cIdx++) {
    const child = group.children[cIdx];
    const geo = (child as THREE.Mesh | THREE.Line).geometry as
      | THREE.BufferGeometry
      | undefined;
    if (!geo || geo.userData?.hybridMappedPreset === presetId) {
      continue;
    }
    const posAttr = geo.getAttribute('position') as
      | THREE.BufferAttribute
      | undefined;
    if (!posAttr) {
      continue;
    }

    if ((child as THREE.Mesh).isMesh) {
      // RingGeometry is created in local XY plane (mesh.rotation.x = -PI/2).
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const rPhys = Math.hypot(vx, vy);
        if (rPhys > 1e-6) {
          const rVis = mapPhysicsRadiusToVisual(rPhys, presetId);
          if (rVis !== rPhys) {
            const scale = rVis / rPhys;
            posAttr.setXY(i, vx * scale, vy * scale);
          }
        }
      }
    } else if ((child as THREE.Line).isLine) {
      // Boundary circles are created in local XZ plane.
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const rPhys = Math.hypot(vx, vz);
        if (rPhys > 1e-6) {
          const rVis = mapPhysicsRadiusToVisual(rPhys, presetId);
          if (rVis !== rPhys) {
            const scale = rVis / rPhys;
            posAttr.setX(i, vx * scale);
            posAttr.setZ(i, vz * scale);
          }
        }
      }
      if (
        (child as THREE.Line).material instanceof THREE.LineDashedMaterial
      ) {
        (child as THREE.Line).computeLineDistances();
      }
    }

    posAttr.needsUpdate = true;
    geo.computeBoundingSphere();
    geo.userData.hybridMappedPreset = presetId;
    mappedAny = true;
  }

  return mappedAny;
}

export const HZ_THERMAL_REGION_PALETTE = Object.freeze({
  tooHot: '#DC4545',
  warmTransition: '#E9A23B',
  conservativeHz: '#32A66A',
  coldTransition: '#3989D6',
  tooCold: '#53647D',
});

export const HZ_THERMAL_REGION_OPACITY = Object.freeze({
  tooHot: 0.125,
  warmTransition: 0.135,
  conservativeHz: 0.195,
  coldTransition: 0.135,
  tooCold: 0.115,
});

const HZ_THERMAL_SEGMENTS = 224;
const HZ_THERMAL_BAND_Y = -0.14;
const HZ_THERMAL_OPTIMISTIC_LINE_Y = -0.09;
const HZ_THERMAL_CONSERVATIVE_LINE_Y = -0.07;
const HZ_THERMAL_UNSTABLE_LINE_Y = -0.05;

export interface HabitableZoneThermalRadii {
  hasWarmTransition: boolean;
  hasColdTransition: boolean;
  innerStartPhys: number;
  outerExtentPhys: number;
  innerStartVis: number;
  recentVenusVis: number;
  runawayGreenhouseVis: number;
  maximumGreenhouseVis: number;
  earlyMarsVis: number;
  outerExtentVis: number;
  unstableInnerVis: number | null;
}

export function resolveHabitableZoneThermalRadii(
  result: HabitableZoneResult,
  bodies: readonly CelestialBody[],
  orbitGuideRadii: readonly number[],
  presetId: PresetScenarioId,
  enableRadialMapping: boolean = ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
): HabitableZoneThermalRadii {
  const rvPhys = result.recentVenusWorld;
  const rgPhys = result.runawayGreenhouseWorld;
  const mgPhys = result.maximumGreenhouseWorld;
  const emPhys = result.earlyMarsWorld;

  const hasWarmTransition =
    Number.isFinite(rvPhys) &&
    Number.isFinite(rgPhys) &&
    rvPhys > 1e-4 &&
    rvPhys < rgPhys - 1e-3;
  const hasColdTransition =
    Number.isFinite(mgPhys) &&
    Number.isFinite(emPhys) &&
    mgPhys > 1e-4 &&
    mgPhys < emPhys - 1e-3;

  const stars = bodies.filter((b) => b.kind === 'sun');
  const redOuterPhys = hasWarmTransition ? rvPhys : rgPhys;
  let innerStartPhys: number;
  if (stars.length === 1) {
    const starR = Number.isFinite(stars[0].radius) ? Math.max(0, stars[0].radius) : 0;
    const desiredClearance = starR * 1.28;
    innerStartPhys =
      desiredClearance < redOuterPhys - 2.0
        ? desiredClearance
        : Math.max(0.25, redOuterPhys * 0.25);
  } else {
    innerStartPhys = Math.min(8.0, Math.max(0.25, redOuterPhys * 0.15));
  }

  const outermostSupportedPhys = hasColdTransition ? emPhys : mgPhys;
  let maxGuidePhys = 0;
  for (let i = 0; i < orbitGuideRadii.length; i++) {
    const r = orbitGuideRadii[i];
    if (Number.isFinite(r) && r > maxGuidePhys) {
      maxGuidePhys = r;
    }
  }
  const rawOuterPhys = Math.max(outermostSupportedPhys * 1.85, maxGuidePhys * 1.35);
  const outerExtentPhys = Math.min(
    rawOuterPhys,
    Math.max(outermostSupportedPhys * 2.4, 2800),
  );

  const useHybrid = enableRadialMapping && isHybridVisualMappingActive(presetId);
  const toVis = (rPhys: number): number =>
    useHybrid ? mapPhysicsRadiusToVisual(rPhys, presetId) : rPhys;

  const unstableInnerVis =
    result.mode === 'circumbinary' &&
    result.unstableInnerBoundaryWorld !== null &&
    Number.isFinite(result.unstableInnerBoundaryWorld) &&
    result.unstableInnerBoundaryWorld > 0
      ? toVis(result.unstableInnerBoundaryWorld)
      : null;

  return {
    hasWarmTransition,
    hasColdTransition,
    innerStartPhys,
    outerExtentPhys,
    innerStartVis: toVis(innerStartPhys),
    recentVenusVis: toVis(rvPhys),
    runawayGreenhouseVis: toVis(rgPhys),
    maximumGreenhouseVis: toVis(mgPhys),
    earlyMarsVis: toVis(emPhys),
    outerExtentVis: toVis(outerExtentPhys),
    unstableInnerVis,
  };
}

function createThermalCircleGeometryXZ(radius: number, yOffset: number): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= HZ_THERMAL_SEGMENTS; i++) {
    const theta = (i / HZ_THERMAL_SEGMENTS) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(theta) * radius, yOffset, Math.sin(theta) * radius));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

function quantizeThermalUnstableRadius(radiusWorld: number | null): string {
  if (radiusWorld === null || !Number.isFinite(radiusWorld) || radiusWorld <= 0) {
    return 'none';
  }
  const step = Math.max(0.25, radiusWorld * 0.01);
  return (Math.round(radiusWorld / step) * step).toFixed(2);
}

interface HabitableZoneThermalOverlayController {
  group: THREE.Group;
  sync: (
    enabled: boolean,
    result: HabitableZoneResult | null,
    bodies: readonly CelestialBody[],
    orbitGuideRadii: readonly number[],
    presetId: PresetScenarioId,
    enableRadialMapping: boolean,
  ) => void;
  reset: () => void;
  dispose: () => void;
}

function createHabitableZoneThermalOverlay(
  worldGroup: THREE.Group,
): HabitableZoneThermalOverlayController {
  const group = new THREE.Group();
  group.name = 'HabitableZoneThermalOverlay';
  group.visible = false;
  group.renderOrder = -3;
  worldGroup.add(group);

  const activeGeos: THREE.BufferGeometry[] = [];
  const activeMats: THREE.Material[] = [];
  let currentGeomKey: string | null = null;

  const clearGeometry = () => {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    while (activeGeos.length > 0) {
      activeGeos.pop()?.dispose();
    }
    while (activeMats.length > 0) {
      activeMats.pop()?.dispose();
    }
    currentGeomKey = null;
  };

  const addSolidBoundary = (
    name: string,
    radiusVis: number,
    yOffset: number,
    colorHex: string,
    opacity: number,
    presetId: PresetScenarioId,
  ) => {
    if (!Number.isFinite(radiusVis) || radiusVis <= 1e-4) return;
    const geo = createThermalCircleGeometryXZ(radiusVis, yOffset);
    geo.userData.hybridMappedPreset = presetId;
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: true,
      toneMapped: true,
    });
    const line = new THREE.Line(geo, mat);
    line.name = name;
    line.renderOrder = -2;
    activeGeos.push(geo);
    activeMats.push(mat);
    group.add(line);
  };

  const addDashedBoundary = (
    name: string,
    radiusVis: number,
    yOffset: number,
    colorHex: string,
    opacity: number,
    dashRatio: number,
    gapRatio: number,
    presetId: PresetScenarioId,
  ) => {
    if (!Number.isFinite(radiusVis) || radiusVis <= 1e-4) return;
    const geo = createThermalCircleGeometryXZ(radiusVis, yOffset);
    geo.userData.hybridMappedPreset = presetId;
    const mat = new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize: Math.max(0.35, radiusVis * dashRatio),
      gapSize: Math.max(0.25, radiusVis * gapRatio),
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: true,
      toneMapped: true,
    });
    const line = new THREE.Line(geo, mat);
    line.name = name;
    line.renderOrder = -2;
    line.computeLineDistances();
    activeGeos.push(geo);
    activeMats.push(mat);
    group.add(line);
  };

  const rebuildFromRadii = (
    radii: HabitableZoneThermalRadii,
    result: HabitableZoneResult,
    presetId: PresetScenarioId,
    geomKey: string,
  ) => {
    clearGeometry();

    if (
      !Number.isFinite(radii.innerStartVis) ||
      !Number.isFinite(radii.outerExtentVis) ||
      radii.outerExtentVis <= radii.innerStartVis + 1e-3
    ) {
      return;
    }

    const ringGeo = new THREE.RingGeometry(
      radii.innerStartVis,
      radii.outerExtentVis,
      HZ_THERMAL_SEGMENTS,
      1,
    );
    ringGeo.userData.hybridMappedPreset = presetId;

    const ringMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      toneMapped: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      uniforms: {
        uColorTooHot: {value: new THREE.Color(HZ_THERMAL_REGION_PALETTE.tooHot)},
        uColorWarm: {value: new THREE.Color(HZ_THERMAL_REGION_PALETTE.warmTransition)},
        uColorConservative: {
          value: new THREE.Color(HZ_THERMAL_REGION_PALETTE.conservativeHz),
        },
        uColorCold: {value: new THREE.Color(HZ_THERMAL_REGION_PALETTE.coldTransition)},
        uColorTooCold: {value: new THREE.Color(HZ_THERMAL_REGION_PALETTE.tooCold)},
        uAlphaTooHot: {value: HZ_THERMAL_REGION_OPACITY.tooHot},
        uAlphaWarm: {value: HZ_THERMAL_REGION_OPACITY.warmTransition},
        uAlphaConservative: {value: HZ_THERMAL_REGION_OPACITY.conservativeHz},
        uAlphaCold: {value: HZ_THERMAL_REGION_OPACITY.coldTransition},
        uAlphaTooCold: {value: HZ_THERMAL_REGION_OPACITY.tooCold},
        uRInnerStart: {value: radii.innerStartVis},
        uRRecentVenus: {value: radii.recentVenusVis},
        uRRunaway: {value: radii.runawayGreenhouseVis},
        uRMaxGh: {value: radii.maximumGreenhouseVis},
        uREarlyMars: {value: radii.earlyMarsVis},
        uROuterMax: {value: radii.outerExtentVis},
        uHasWarmTransition: {value: radii.hasWarmTransition ? 1.0 : 0.0},
        uHasColdTransition: {value: radii.hasColdTransition ? 1.0 : 0.0},
      },
      vertexShader: /* glsl */ `
        varying vec2 vLocalXY;
        void main() {
          vLocalXY = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColorTooHot;
        uniform vec3 uColorWarm;
        uniform vec3 uColorConservative;
        uniform vec3 uColorCold;
        uniform vec3 uColorTooCold;
        uniform float uAlphaTooHot;
        uniform float uAlphaWarm;
        uniform float uAlphaConservative;
        uniform float uAlphaCold;
        uniform float uAlphaTooCold;
        uniform float uRInnerStart;
        uniform float uRRecentVenus;
        uniform float uRRunaway;
        uniform float uRMaxGh;
        uniform float uREarlyMars;
        uniform float uROuterMax;
        uniform float uHasWarmTransition;
        uniform float uHasColdTransition;
        varying vec2 vLocalXY;

        void main() {
          float r = length(vLocalXY);

          vec3 col = uColorTooHot;
          float alpha = uAlphaTooHot;

          if (uHasWarmTransition > 0.5) {
            float span1 = max(1.0, uRRecentVenus - uRInnerStart);
            float span2 = max(1.0, uRRunaway - uRRecentVenus);
            float span3 = max(1.0, uRMaxGh - uRRunaway);
            float w12 = clamp(min(span1, span2) * 0.22, 0.5, 14.0);
            float w23 = clamp(min(span2, span3) * 0.14, 0.5, 11.0);

            float t12 = smoothstep(uRRecentVenus - w12, uRRecentVenus + w12, r);
            col = mix(col, uColorWarm, t12);
            alpha = mix(alpha, uAlphaWarm, t12);

            float t23 = smoothstep(uRRunaway - w23, uRRunaway + w23, r);
            col = mix(col, uColorConservative, t23);
            alpha = mix(alpha, uAlphaConservative, t23);
          } else {
            float span1 = max(1.0, uRRunaway - uRInnerStart);
            float span3 = max(1.0, uRMaxGh - uRRunaway);
            float w13 = clamp(min(span1, span3) * 0.16, 0.5, 12.0);
            float t13 = smoothstep(uRRunaway - w13, uRRunaway + w13, r);
            col = mix(col, uColorConservative, t13);
            alpha = mix(alpha, uAlphaConservative, t13);
          }

          if (uHasColdTransition > 0.5) {
            float span3 = max(1.0, uRMaxGh - uRRunaway);
            float span4 = max(1.0, uREarlyMars - uRMaxGh);
            float span5 = max(1.0, uROuterMax - uREarlyMars);
            float w34 = clamp(min(span3, span4) * 0.14, 0.5, 11.0);
            float w45 = clamp(min(span4, span5) * 0.22, 0.5, 14.0);

            float t34 = smoothstep(uRMaxGh - w34, uRMaxGh + w34, r);
            col = mix(col, uColorCold, t34);
            alpha = mix(alpha, uAlphaCold, t34);

            float t45 = smoothstep(uREarlyMars - w45, uREarlyMars + w45, r);
            col = mix(col, uColorTooCold, t45);
            alpha = mix(alpha, uAlphaTooCold, t45);
          } else {
            float span3 = max(1.0, uRMaxGh - uRRunaway);
            float span5 = max(1.0, uROuterMax - uRMaxGh);
            float w35 = clamp(min(span3, span5) * 0.18, 0.5, 12.0);
            float t35 = smoothstep(uRMaxGh - w35, uRMaxGh + w35, r);
            col = mix(col, uColorTooCold, t35);
            alpha = mix(alpha, uAlphaTooCold, t35);
          }

          float innerEnd = uHasWarmTransition > 0.5 ? uRRecentVenus : uRRunaway;
          float innerFadeSpan = clamp((innerEnd - uRInnerStart) * 0.22, 2.0, 28.0);
          float innerFade = smoothstep(uRInnerStart, uRInnerStart + innerFadeSpan, r);

          float outerStart = uHasColdTransition > 0.5 ? uREarlyMars : uRMaxGh;
          float outerFadeBegin = mix(outerStart, uROuterMax, 0.28);
          float outerFade = 1.0 - smoothstep(outerFadeBegin, uROuterMax, r);
          outerFade = pow(clamp(outerFade, 0.0, 1.0), 1.25);

          float finalAlpha = clamp(alpha * innerFade * outerFade, 0.0, 0.24);
          if (finalAlpha <= 0.001) discard;

          gl_FragColor = vec4(col, finalAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.name = 'hz-thermal-regions';
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = HZ_THERMAL_BAND_Y;
    ringMesh.renderOrder = -3;
    activeGeos.push(ringGeo);
    activeMats.push(ringMat);
    group.add(ringMesh);

    if (radii.hasWarmTransition) {
      addDashedBoundary(
        'hz-thermal-boundary-recent-venus',
        radii.recentVenusVis,
        HZ_THERMAL_OPTIMISTIC_LINE_Y,
        '#f2a855',
        0.42,
        0.024,
        0.018,
        presetId,
      );
    }

    addSolidBoundary(
      'hz-thermal-boundary-runaway-greenhouse',
      radii.runawayGreenhouseVis,
      HZ_THERMAL_CONSERVATIVE_LINE_Y,
      '#6cd89d',
      0.62,
      presetId,
    );
    addSolidBoundary(
      'hz-thermal-boundary-maximum-greenhouse',
      radii.maximumGreenhouseVis,
      HZ_THERMAL_CONSERVATIVE_LINE_Y,
      '#6cd89d',
      0.62,
      presetId,
    );

    if (radii.hasColdTransition) {
      addDashedBoundary(
        'hz-thermal-boundary-early-mars',
        radii.earlyMarsVis,
        HZ_THERMAL_OPTIMISTIC_LINE_Y,
        '#6caae8',
        0.45,
        0.024,
        0.018,
        presetId,
      );
    }

    if (
      result.mode === 'circumbinary' &&
      radii.unstableInnerVis !== null &&
      radii.unstableInnerVis > 0
    ) {
      addDashedBoundary(
        'hz-thermal-boundary-circumbinary-unstable',
        radii.unstableInnerVis,
        HZ_THERMAL_UNSTABLE_LINE_Y,
        '#d99b38',
        0.54,
        0.032,
        0.022,
        presetId,
      );
    }

    currentGeomKey = geomKey;
  };

  const sync = (
    enabled: boolean,
    result: HabitableZoneResult | null,
    bodies: readonly CelestialBody[],
    orbitGuideRadii: readonly number[],
    presetId: PresetScenarioId,
    enableRadialMapping: boolean,
  ) => {
    if (!enabled || !result || !result.isValid) {
      clearGeometry();
      group.visible = false;
      return;
    }

    group.position.set(result.centerWorld.x, result.centerWorld.y, result.centerWorld.z);

    const radii = resolveHabitableZoneThermalRadii(
      result,
      bodies,
      orbitGuideRadii,
      presetId,
      enableRadialMapping,
    );

    const useHybrid = enableRadialMapping && isHybridVisualMappingActive(presetId);
    const geomKey = [
      presetId,
      useHybrid ? 'hybrid' : 'identity',
      result.mode,
      radii.innerStartVis.toFixed(2),
      radii.recentVenusVis.toFixed(2),
      radii.runawayGreenhouseVis.toFixed(2),
      radii.maximumGreenhouseVis.toFixed(2),
      radii.earlyMarsVis.toFixed(2),
      radii.outerExtentVis.toFixed(2),
      quantizeThermalUnstableRadius(radii.unstableInnerVis),
    ].join('|');

    if (geomKey !== currentGeomKey || group.children.length === 0) {
      rebuildFromRadii(radii, result, presetId, geomKey);
    }

    group.visible = true;
  };

  const reset = () => {
    clearGeometry();
    group.visible = false;
    group.position.set(0, 0, 0);
  };

  const dispose = () => {
    reset();
    worldGroup.remove(group);
  };

  return {
    group,
    sync,
    reset,
    dispose,
  };
}

export interface StarVisualPositionsResult {
  primary: Vec3Point;
  secondary: Vec3Point;
  hasPrimary: boolean;
  hasSecondary: boolean;
}

/**
 * Resolves primary and secondary star light/uniform positions in Visual World coordinates
 * by delegating to resolveBodyVisualPosition().
 */
export function resolveStarLightVisualPositions(
  primaryStar: CelestialBody | undefined,
  secondaryStar: CelestialBody | undefined,
  ctx: BodyVisualPositionContext,
  out: StarVisualPositionsResult = {
    primary: {x: 0, y: 0, z: 0},
    secondary: {x: 0, y: 0, z: 0},
    hasPrimary: false,
    hasSecondary: false,
  },
): StarVisualPositionsResult {
  out.hasPrimary = Boolean(primaryStar);
  out.hasSecondary = Boolean(secondaryStar);
  if (primaryStar) {
    resolveBodyVisualPosition(primaryStar, ctx, out.primary);
  }
  if (secondaryStar) {
    resolveBodyVisualPosition(secondaryStar, ctx, out.secondary);
  }
  return out;
}

export interface ShadowFrustumParams {
  camToShadowDist: number;
  shadowVisR: number;
  shadowNearEnough: boolean;
  distFromSun: number;
  spanRadius: number;
  angle: number;
  near: number;
  far: number;
}

/**
 * Computes sunShadowLight SpotLight frustum and distance threshold in Visual World coordinates.
 */
export function computeShadowFrustumVisualParams(
  targetBody: CelestialBody,
  targetVisPos: Vec3Point,
  primaryStarVisPos: Vec3Point,
  camPos: Vec3Point,
  getVisRadius: (body: CelestialBody, distanceToCam?: number) => number,
  out: ShadowFrustumParams = {
    camToShadowDist: 0,
    shadowVisR: 0,
    shadowNearEnough: false,
    distFromSun: 0,
    spanRadius: 0,
    angle: 0,
    near: 0,
    far: 0,
  },
): ShadowFrustumParams {
  const camToShadowDist = Math.hypot(
    targetVisPos.x - camPos.x,
    targetVisPos.y - camPos.y,
    targetVisPos.z - camPos.z,
  );
  const shadowVisR = getVisRadius(targetBody, camToShadowDist);
  const shadowNearEnough = camToShadowDist < Math.max(135, shadowVisR * 32);
  const distFromSun = Math.max(
    20,
    Math.hypot(
      targetVisPos.x - primaryStarVisPos.x,
      targetVisPos.y - primaryStarVisPos.y,
      targetVisPos.z - primaryStarVisPos.z,
    ),
  );
  const spanRadius = targetBody.hasRings ? shadowVisR * 3.1 : shadowVisR * 2.2;
  out.camToShadowDist = camToShadowDist;
  out.shadowVisR = shadowVisR;
  out.shadowNearEnough = shadowNearEnough;
  out.distFromSun = distFromSun;
  out.spanRadius = spanRadius;
  out.angle = THREE.MathUtils.clamp(
    Math.atan2(spanRadius, distFromSun),
    0.015,
    0.35,
  );
  out.near = Math.max(10, distFromSun - spanRadius * 3.5);
  out.far = distFromSun + spanRadius * 3.5;
  return out;
}

export interface OverviewLabelAnchorResult {
  x: number;
  y: number;
  z: number;
  visR: number;
  labelPad: number;
  camDist: number;
}

const tmpLabelRootPos: Vec3Point = {x: 0, y: 0, z: 0};

/**
 * Resolves the world-space 3D anchor above a body for overview screen-space labels,
 * reusing syncedRootPos when available and passing visual camera distance to getVisRadius.
 */
export function resolveOverviewLabelAnchor(
  body: CelestialBody,
  syncedRootPos: Vec3Point | undefined,
  ctx: BodyVisualPositionContext,
  cameraPos: Vec3Point,
  getVisRadius: (body: CelestialBody, distanceToCam?: number) => number,
  out: OverviewLabelAnchorResult = {
    x: 0,
    y: 0,
    z: 0,
    visR: 0,
    labelPad: 1.8,
    camDist: 0,
  },
): OverviewLabelAnchorResult {
  if (syncedRootPos) {
    tmpLabelRootPos.x = syncedRootPos.x;
    tmpLabelRootPos.y = syncedRootPos.y;
    tmpLabelRootPos.z = syncedRootPos.z;
  } else {
    resolveBodyVisualPosition(body, ctx, tmpLabelRootPos);
  }
  const camDist = Math.hypot(
    cameraPos.x - tmpLabelRootPos.x,
    cameraPos.y - tmpLabelRootPos.y,
    cameraPos.z - tmpLabelRootPos.z,
  );
  const visR = getVisRadius(body, camDist);
  const labelPad = visR > body.radius ? Math.max(1.8, visR * 0.14) : 1.8;
  out.x = tmpLabelRootPos.x;
  out.y = tmpLabelRootPos.y + visR + labelPad;
  out.z = tmpLabelRootPos.z;
  out.visR = visR;
  out.labelPad = labelPad;
  out.camDist = camDist;
  return out;
}

export interface TrailPointParentSnapshot {
  parentId: string;
  x: number;
  y: number;
  z: number;
}

/**
 * Side-table mapping physical TrailPoint objects of parented bodies (moons, docked rockets)
 * to their root-ancestor physical coordinates at recording time. Leaves TrailPoint and SimSnapshot intact.
 */
export const trailPointParentCache = new WeakMap<
  TrailPoint,
  TrailPointParentSnapshot
>();

const tmpTrailVisPt: Vec3Point = {x: 0, y: 0, z: 0};
const tmpTrailParentVisPt: Vec3Point = {x: 0, y: 0, z: 0};

function mapPhysicsCoordsInto(
  px: number,
  py: number,
  pz: number,
  starX: number,
  starY: number,
  starZ: number,
  presetId: PresetScenarioId,
  out: Vec3Point,
): void {
  if (
    !isHybridVisualMappingActive(presetId) ||
    !Number.isFinite(px) ||
    !Number.isFinite(py) ||
    !Number.isFinite(pz) ||
    !Number.isFinite(starX) ||
    !Number.isFinite(starY) ||
    !Number.isFinite(starZ)
  ) {
    out.x = px;
    out.y = py;
    out.z = pz;
    return;
  }
  const dx = px - starX;
  const dy = py - starY;
  const dz = pz - starZ;
  const rPhys = Math.hypot(dx, dy, dz);
  if (rPhys === 0) {
    out.x = px;
    out.y = py;
    out.z = pz;
    return;
  }
  const rVis = mapPhysicsRadiusToVisual(rPhys, presetId);
  if (rVis === rPhys) {
    out.x = px;
    out.y = py;
    out.z = pz;
    return;
  }
  const scale = rVis / rPhys;
  out.x = starX + dx * scale;
  out.y = starY + dy * scale;
  out.z = starZ + dz * scale;
}

/**
 * Records a physical TrailPoint onto body.trail and, for parented bodies, caches the
 * root-ancestor physical coordinates in trailPointParentCache without mutating TrailPoint.
 */
export function recordTrailPointWithParentCache(
  body: CelestialBody,
  bodies: readonly CelestialBody[],
  maxTrailPoints: number = 110,
  parentCache: WeakMap<TrailPoint, TrailPointParentSnapshot> = trailPointParentCache,
): TrailPoint {
  const tp: TrailPoint = {x: body.x, y: body.y, z: body.z};
  if (body.parentId) {
    let rootAncestor: CelestialBody | undefined = body;
    let depth = 0;
    const maxHierarchyDepth = 4;
    let valid = true;
    while (rootAncestor.parentId) {
      if (depth >= maxHierarchyDepth) {
        valid = false;
        break;
      }
      const nextId = rootAncestor.parentId;
      let nextParent: CelestialBody | undefined;
      for (let j = 0; j < bodies.length; j++) {
        if (bodies[j].id === nextId) {
          nextParent = bodies[j];
          break;
        }
      }
      if (
        !nextParent ||
        nextParent.id === rootAncestor.id ||
        nextParent.id === body.id ||
        !Number.isFinite(nextParent.x) ||
        !Number.isFinite(nextParent.y) ||
        !Number.isFinite(nextParent.z)
      ) {
        valid = false;
        break;
      }
      rootAncestor = nextParent;
      depth++;
    }
    if (valid && rootAncestor && rootAncestor.id !== body.id) {
      parentCache.set(tp, {
        parentId: rootAncestor.id,
        x: rootAncestor.x,
        y: rootAncestor.y,
        z: rootAncestor.z,
      });
    }
  }
  body.trail.push(tp);
  if (body.trail.length > maxTrailPoints) {
    body.trail.shift();
  }
  return tp;
}

/**
 * Writes visual-space trail vertices into the preallocated GPU trailPositions buffer
 * with zero per-sample heap allocations. Unparented rockets stay strictly physical;
 * parented moons reconstruct circular local offsets around their root ancestor's visual path.
 */
export function writeVisualTrailPositions(
  body: CelestialBody,
  trailPositions: Float32Array,
  maxPoints: number,
  ctx: BodyVisualPositionContext,
  parentCache: WeakMap<TrailPoint, TrailPointParentSnapshot> = trailPointParentCache,
): number {
  const tLen = Math.min(body.trail.length, maxPoints);
  if (tLen <= 0) return 0;

  const startIdx = body.trail.length - tLen;
  const radialEnabled =
    ctx.enableRadialMapping ?? ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
  const star = ctx.primaryStar;
  const mappingActive = Boolean(
    radialEnabled &&
      isHybridVisualMappingActive(ctx.presetId) &&
      star &&
      Number.isFinite(star.x) &&
      Number.isFinite(star.y) &&
      Number.isFinite(star.z),
  );

  // Unparented rockets stay physical until trajectory/interaction migration.
  if (
    !mappingActive ||
    (body.kind === 'rocket' && !body.parentId) ||
    (star && (body === star || body.id === star.id)) ||
    (body.kind === 'moon' && !body.parentId)
  ) {
    for (let k = 0; k < tLen; k++) {
      const pt = body.trail[startIdx + k];
      trailPositions[k * 3] = pt.x;
      trailPositions[k * 3 + 1] = pt.y;
      trailPositions[k * 3 + 2] = pt.z;
    }
    return tLen;
  }

  const starX = star!.x;
  const starY = star!.y;
  const starZ = star!.z;

  if (body.parentId) {
    let rootAncestor: CelestialBody | undefined;
    const bodyById = ctx.bodyById;
    if (bodyById) {
      let cur: CelestialBody = body;
      let depth = 0;
      const maxHierarchyDepth = 4;
      let validHierarchy = true;
      while (cur.parentId) {
        if (depth >= maxHierarchyDepth) {
          validHierarchy = false;
          break;
        }
        const nextParent = bodyById.get(cur.parentId);
        if (
          !nextParent ||
          nextParent.id === cur.id ||
          nextParent.id === body.id ||
          !Number.isFinite(nextParent.x) ||
          !Number.isFinite(nextParent.y) ||
          !Number.isFinite(nextParent.z)
        ) {
          validHierarchy = false;
          break;
        }
        cur = nextParent;
        depth++;
      }
      if (validHierarchy && cur !== body) {
        rootAncestor = cur;
      }
    }

    if (!rootAncestor || rootAncestor === star || rootAncestor.id === star!.id) {
      for (let k = 0; k < tLen; k++) {
        const pt = body.trail[startIdx + k];
        trailPositions[k * 3] = pt.x;
        trailPositions[k * 3 + 1] = pt.y;
        trailPositions[k * 3 + 2] = pt.z;
      }
      return tLen;
    }

    const parentTrail = rootAncestor.trail;
    const curRelDist = Math.hypot(
      body.x - rootAncestor.x,
      body.y - rootAncestor.y,
      body.z - rootAncestor.z,
    );
    let parentTrailTailAligned = false;
    if (parentTrail.length > 0 && body.trail.length > 0) {
      const latestChildPt = body.trail[body.trail.length - 1];
      const latestParentPt = parentTrail[parentTrail.length - 1];
      const latestDist = Math.hypot(
        latestChildPt.x - latestParentPt.x,
        latestChildPt.y - latestParentPt.y,
        latestChildPt.z - latestParentPt.z,
      );
      const maxTailErr = Math.max(
        12,
        curRelDist * 1.25 + rootAncestor.radius * 2,
      );
      if (
        Number.isFinite(latestDist) &&
        Math.abs(latestDist - curRelDist) <= maxTailErr
      ) {
        parentTrailTailAligned = true;
      }
    }
    const maxSampleRelDist = Math.max(
      24,
      curRelDist * 2.5 + rootAncestor.radius * 4,
    );

    for (let k = 0; k < tLen; k++) {
      const srcIdx = startIdx + k;
      const pt = body.trail[srcIdx];
      const cachedParent = parentCache.get(pt);
      if (
        cachedParent &&
        cachedParent.parentId === rootAncestor.id &&
        Number.isFinite(cachedParent.x) &&
        Number.isFinite(cachedParent.y) &&
        Number.isFinite(cachedParent.z)
      ) {
        mapPhysicsCoordsInto(
          cachedParent.x,
          cachedParent.y,
          cachedParent.z,
          starX,
          starY,
          starZ,
          ctx.presetId,
          tmpTrailParentVisPt,
        );
        trailPositions[k * 3] = tmpTrailParentVisPt.x + (pt.x - cachedParent.x);
        trailPositions[k * 3 + 1] =
          tmpTrailParentVisPt.y + (pt.y - cachedParent.y);
        trailPositions[k * 3 + 2] =
          tmpTrailParentVisPt.z + (pt.z - cachedParent.z);
        continue;
      }

      if (parentTrailTailAligned) {
        const parentIdx = parentTrail.length - (body.trail.length - srcIdx);
        if (parentIdx >= 0 && parentIdx < parentTrail.length) {
          const parentPt = parentTrail[parentIdx];
          const sampleRelDist = Math.hypot(
            pt.x - parentPt.x,
            pt.y - parentPt.y,
            pt.z - parentPt.z,
          );
          if (
            Number.isFinite(sampleRelDist) &&
            sampleRelDist <= maxSampleRelDist
          ) {
            mapPhysicsCoordsInto(
              parentPt.x,
              parentPt.y,
              parentPt.z,
              starX,
              starY,
              starZ,
              ctx.presetId,
              tmpTrailParentVisPt,
            );
            trailPositions[k * 3] =
              tmpTrailParentVisPt.x + (pt.x - parentPt.x);
            trailPositions[k * 3 + 1] =
              tmpTrailParentVisPt.y + (pt.y - parentPt.y);
            trailPositions[k * 3 + 2] =
              tmpTrailParentVisPt.z + (pt.z - parentPt.z);
            continue;
          }
        }
      }

      trailPositions[k * 3] = pt.x;
      trailPositions[k * 3 + 1] = pt.y;
      trailPositions[k * 3 + 2] = pt.z;
    }
    return tLen;
  }

  for (let k = 0; k < tLen; k++) {
    const pt = body.trail[startIdx + k];
    mapPhysicsCoordsInto(
      pt.x,
      pt.y,
      pt.z,
      starX,
      starY,
      starZ,
      ctx.presetId,
      tmpTrailVisPt,
    );
    trailPositions[k * 3] = tmpTrailVisPt.x;
    trailPositions[k * 3 + 1] = tmpTrailVisPt.y;
    trailPositions[k * 3 + 2] = tmpTrailVisPt.z;
  }
  return tLen;
}

export type EffectCoordSpace =
  | 'physics'
  | 'visual'
  | 'body-local'
  | 'unmapped-rocket';

export type ParticleVisualProfile = 'spark' | 'plasma' | 'dust' | 'ejecta';

export const PARTICLE_PROFILE_CODE: Readonly<Record<ParticleVisualProfile, number>> =
  Object.freeze({
    spark: 0,
    plasma: 1,
    dust: 2,
    ejecta: 3,
  });

export type ShockwaveOrientationMode =
  | 'surface_tangent'
  | 'event_plane'
  | 'ecliptic_plane';

export type VisualBlastEventKind =
  | 'free_explode'
  | 'rocket'
  | 'split'
  | 'shatter'
  | 'collision'
  | 'bh_swallow'
  | 'bh_mega'
  | 'supernova';

export interface ParticleVisualMetadata {
  coordSpace: 'physics' | 'visual' | 'unmapped-rocket';
  parentId?: string;
  profile?: ParticleVisualProfile;
  coolColor?: string;
  sizeScale?: number;
  opacityScale?: number;
}

export interface ShockwaveVisualMetadata {
  coordSpace: 'physics' | 'visual' | 'unmapped-rocket';
  parentId?: string;
  normalX?: number;
  normalY?: number;
  normalZ?: number;
  orientationMode?: ShockwaveOrientationMode;
}

export interface EffectVisualPositionContext extends SecondaryVisualMappingContext {
  primaryStar?: Pick<CelestialBody, 'x' | 'y' | 'z'> & {id?: string};
  bodyById?: ReadonlyMap<string, CelestialBody>;
  coordSpace?: EffectCoordSpace;
  parentId?: string;
}

export interface BlastVisualPositionResult {
  visX: number;
  visY: number;
  visZ: number;
  physX: number;
  physY: number;
  physZ: number;
}

export interface TriggerBlastOptions {
  coordSpace?: EffectCoordSpace;
  sourceBody?: CelestialBody;
  eventKind?: VisualBlastEventKind;
  targetVisualRadius?: number;
  planeNormal?: Readonly<Vec3Point>;
  orientationMode?: ShockwaveOrientationMode;
  rocketVariant?: 'explorer' | 'small_destroyer' | 'nuclear';
  laserColor?: 'red' | 'blue';
  audioCategory?: string;
  aspectZ?: number;
}

export const PARTICLE_META_VISUAL: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'visual',
});
export const PARTICLE_META_VISUAL_SPARK: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'visual',
  profile: 'spark',
});
export const PARTICLE_META_VISUAL_PLASMA: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'visual',
  profile: 'plasma',
});
export const PARTICLE_META_VISUAL_DUST: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'visual',
  profile: 'dust',
});
export const PARTICLE_META_VISUAL_EJECTA: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'visual',
  profile: 'ejecta',
});
export const PARTICLE_META_UNMAPPED_ROCKET: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'unmapped-rocket',
});
export const PARTICLE_META_ROCKET_SPARK: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'unmapped-rocket',
  profile: 'spark',
});
export const PARTICLE_META_ROCKET_PLASMA: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'unmapped-rocket',
  profile: 'plasma',
});
export const PARTICLE_META_ROCKET_DUST: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'unmapped-rocket',
  profile: 'dust',
});
export const PARTICLE_META_PHYSICS_PLASMA: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'physics',
  profile: 'plasma',
});
export const PARTICLE_META_PHYSICS_SPARK: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'physics',
  profile: 'spark',
});
export const PARTICLE_META_PHYSICS_EJECTA: Readonly<ParticleVisualMetadata> = Object.freeze({
  coordSpace: 'physics',
  profile: 'ejecta',
});
export const SHOCKWAVE_META_VISUAL: Readonly<ShockwaveVisualMetadata> = Object.freeze({
  coordSpace: 'visual',
  normalX: 0,
  normalY: 1,
  normalZ: 0,
  orientationMode: 'ecliptic_plane',
});
export const SHOCKWAVE_META_UNMAPPED_ROCKET: Readonly<ShockwaveVisualMetadata> = Object.freeze({
  coordSpace: 'unmapped-rocket',
  normalX: 0,
  normalY: 1,
  normalZ: 0,
  orientationMode: 'ecliptic_plane',
});

const cachedParticleMetaTable = new Map<string, Readonly<ParticleVisualMetadata>>();

/**
 * Returns a cached frozen ParticleVisualMetadata entry so hot particle emitters
 * never allocate per-particle metadata objects every frame.
 */
export function getCachedParticleMeta(
  coordSpace: 'physics' | 'visual' | 'unmapped-rocket',
  profile: ParticleVisualProfile,
  parentId?: string,
  coolColor?: string,
): Readonly<ParticleVisualMetadata> {
  if (!parentId && !coolColor) {
    if (coordSpace === 'visual') {
      if (profile === 'spark') return PARTICLE_META_VISUAL_SPARK;
      if (profile === 'plasma') return PARTICLE_META_VISUAL_PLASMA;
      if (profile === 'dust') return PARTICLE_META_VISUAL_DUST;
      if (profile === 'ejecta') return PARTICLE_META_VISUAL_EJECTA;
    } else if (coordSpace === 'unmapped-rocket') {
      if (profile === 'spark') return PARTICLE_META_ROCKET_SPARK;
      if (profile === 'plasma') return PARTICLE_META_ROCKET_PLASMA;
      if (profile === 'dust') return PARTICLE_META_ROCKET_DUST;
    } else {
      if (profile === 'spark') return PARTICLE_META_PHYSICS_SPARK;
      if (profile === 'plasma') return PARTICLE_META_PHYSICS_PLASMA;
      if (profile === 'ejecta') return PARTICLE_META_PHYSICS_EJECTA;
    }
  }
  const key = `${coordSpace}|${profile}|${parentId ?? ''}|${coolColor ?? ''}`;
  const existing = cachedParticleMetaTable.get(key);
  if (existing) return existing;
  if (cachedParticleMetaTable.size >= 256) {
    cachedParticleMetaTable.clear();
  }
  const created: ParticleVisualMetadata = Object.freeze({
    coordSpace,
    profile,
    ...(parentId ? {parentId} : {}),
    ...(coolColor ? {coolColor} : {}),
  });
  cachedParticleMetaTable.set(key, created);
  return created;
}

/**
 * Bounded side-table metadata for active transient particles and shockwaves.
 * WeakMap entries are automatically garbage-collected when expired items leave the pools.
 */
export const particleVisualMetadataMap = new WeakMap<
  DebrisParticle,
  ParticleVisualMetadata
>();
export const shockwaveVisualMetadataMap = new WeakMap<
  Shockwave,
  ShockwaveVisualMetadata
>();

export function markSpawnedParticlesVisualSource(
  particles: readonly DebrisParticle[],
  startIndex: number,
  meta: ParticleVisualMetadata,
  metadataMap: WeakMap<DebrisParticle, ParticleVisualMetadata> = particleVisualMetadataMap,
): void {
  for (let i = Math.max(0, startIndex); i < particles.length; i++) {
    metadataMap.set(particles[i], meta);
  }
}

export function markSpawnedShockwavesVisualSource(
  shockwaves: readonly Shockwave[],
  startIndex: number,
  meta: ShockwaveVisualMetadata,
  metadataMap: WeakMap<Shockwave, ShockwaveVisualMetadata> = shockwaveVisualMetadataMap,
): void {
  for (let i = Math.max(0, startIndex); i < shockwaves.length; i++) {
    metadataMap.set(shockwaves[i], meta);
  }
}

const tmpEffectInputPt: Vec3Point = {x: 0, y: 0, z: 0};
const tmpEffectVisPt: Vec3Point = {x: 0, y: 0, z: 0};
const tmpEffectParentVisPt: Vec3Point = {x: 0, y: 0, z: 0};
const tmpEffectResolveCtx: EffectVisualPositionContext = {
  presetId: 'solar',
  primaryStar: undefined,
  bodyById: undefined,
  enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
  coordSpace: 'physics',
  parentId: undefined,
};
const tmpBlastBodyCtx: BodyVisualPositionContext = {
  presetId: 'solar',
  primaryStar: undefined,
  bodyById: undefined,
  enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
};

/**
 * Visual-only, allocation-free world-space coordinate mapper for transient effects.
 * Preserves identity when gate is off, on non-Solar presets, when primaryStar is invalid,
 * or for already-visual, body-local, and unparented-rocket coordinates.
 */
export function resolveWorldEffectVisualPosition(
  point: Readonly<Vec3Point>,
  ctx: EffectVisualPositionContext,
  out: Vec3Point = {x: 0, y: 0, z: 0},
): Vec3Point {
  out.x = point.x;
  out.y = point.y;
  out.z = point.z;

  const coordSpace = ctx.coordSpace ?? 'physics';
  if (
    coordSpace === 'visual' ||
    coordSpace === 'body-local' ||
    coordSpace === 'unmapped-rocket'
  ) {
    return out;
  }

  if (!isSecondaryRadialVisualMappingActive(ctx)) {
    return out;
  }

  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !Number.isFinite(point.z)
  ) {
    return out;
  }

  const star = ctx.primaryStar!;

  if (ctx.parentId && ctx.bodyById) {
    let rootAncestor = ctx.bodyById.get(ctx.parentId);
    if (
      rootAncestor &&
      Number.isFinite(rootAncestor.x) &&
      Number.isFinite(rootAncestor.y) &&
      Number.isFinite(rootAncestor.z)
    ) {
      let depth = 0;
      const maxHierarchyDepth = 4;
      let validHierarchy = true;
      while (rootAncestor.parentId) {
        if (depth >= maxHierarchyDepth) {
          validHierarchy = false;
          break;
        }
        const nextParent = ctx.bodyById.get(rootAncestor.parentId);
        if (
          !nextParent ||
          nextParent.id === rootAncestor.id ||
          !Number.isFinite(nextParent.x) ||
          !Number.isFinite(nextParent.y) ||
          !Number.isFinite(nextParent.z)
        ) {
          validHierarchy = false;
          break;
        }
        rootAncestor = nextParent;
        depth++;
      }
      if (
        validHierarchy &&
        rootAncestor !== star &&
        (!star.id || rootAncestor.id !== star.id)
      ) {
        mapPhysicsCoordsInto(
          rootAncestor.x,
          rootAncestor.y,
          rootAncestor.z,
          star.x,
          star.y,
          star.z,
          ctx.presetId,
          tmpEffectParentVisPt,
        );
        out.x = tmpEffectParentVisPt.x + (point.x - rootAncestor.x);
        out.y = tmpEffectParentVisPt.y + (point.y - rootAncestor.y);
        out.z = tmpEffectParentVisPt.z + (point.z - rootAncestor.z);
        return out;
      }
    }
  }

  mapPhysicsCoordsInto(
    point.x,
    point.y,
    point.z,
    star.x,
    star.y,
    star.z,
    ctx.presetId,
    out,
  );
  return out;
}

export function resolveParticleVisualPosition(
  particle: Readonly<DebrisParticle>,
  ctx: EffectVisualPositionContext,
  out: Vec3Point = {x: 0, y: 0, z: 0},
  metadataMap: WeakMap<DebrisParticle, ParticleVisualMetadata> = particleVisualMetadataMap,
): Vec3Point {
  const meta = metadataMap.get(particle as DebrisParticle);
  tmpEffectResolveCtx.presetId = ctx.presetId;
  tmpEffectResolveCtx.primaryStar = ctx.primaryStar;
  tmpEffectResolveCtx.bodyById = ctx.bodyById;
  tmpEffectResolveCtx.enableRadialMapping = ctx.enableRadialMapping;
  tmpEffectResolveCtx.coordSpace = meta?.coordSpace ?? 'physics';
  tmpEffectResolveCtx.parentId = meta?.parentId;
  return resolveWorldEffectVisualPosition(particle, tmpEffectResolveCtx, out);
}

export function resolveShockwaveVisualPosition(
  shockwave: Readonly<Shockwave>,
  ctx: EffectVisualPositionContext,
  out: Vec3Point = {x: 0, y: 0, z: 0},
  metadataMap: WeakMap<Shockwave, ShockwaveVisualMetadata> = shockwaveVisualMetadataMap,
): Vec3Point {
  const meta = metadataMap.get(shockwave as Shockwave);
  tmpEffectResolveCtx.presetId = ctx.presetId;
  tmpEffectResolveCtx.primaryStar = ctx.primaryStar;
  tmpEffectResolveCtx.bodyById = ctx.bodyById;
  tmpEffectResolveCtx.enableRadialMapping = ctx.enableRadialMapping;
  tmpEffectResolveCtx.coordSpace = meta?.coordSpace ?? 'physics';
  tmpEffectResolveCtx.parentId = meta?.parentId;
  return resolveWorldEffectVisualPosition(shockwave, tmpEffectResolveCtx, out);
}

export function resolveBlastVisualPosition(
  x: number,
  y: number,
  z: number,
  ctx: EffectVisualPositionContext,
  sourceBody?: CelestialBody,
  out: BlastVisualPositionResult = {
    visX: 0,
    visY: 0,
    visZ: 0,
    physX: 0,
    physY: 0,
    physZ: 0,
  },
): BlastVisualPositionResult {
  out.physX = x;
  out.physY = y;
  out.physZ = z;

  const coordSpace = ctx.coordSpace ?? 'physics';
  if (
    coordSpace === 'visual' ||
    coordSpace === 'body-local' ||
    coordSpace === 'unmapped-rocket' ||
    !isSecondaryRadialVisualMappingActive(ctx)
  ) {
    out.visX = x;
    out.visY = y;
    out.visZ = z;
    return out;
  }

  if (
    sourceBody &&
    Number.isFinite(sourceBody.x) &&
    Number.isFinite(sourceBody.y) &&
    Number.isFinite(sourceBody.z)
  ) {
    tmpBlastBodyCtx.presetId = ctx.presetId;
    tmpBlastBodyCtx.primaryStar = ctx.primaryStar as CelestialBody | undefined;
    tmpBlastBodyCtx.bodyById = ctx.bodyById;
    tmpBlastBodyCtx.enableRadialMapping = ctx.enableRadialMapping;
    resolveBodyVisualPosition(sourceBody, tmpBlastBodyCtx, tmpEffectVisPt);
    out.visX = tmpEffectVisPt.x + (x - sourceBody.x);
    out.visY = tmpEffectVisPt.y + (y - sourceBody.y);
    out.visZ = tmpEffectVisPt.z + (z - sourceBody.z);
    return out;
  }

  tmpEffectInputPt.x = x;
  tmpEffectInputPt.y = y;
  tmpEffectInputPt.z = z;
  resolveWorldEffectVisualPosition(tmpEffectInputPt, ctx, tmpEffectVisPt);
  out.visX = tmpEffectVisPt.x;
  out.visY = tmpEffectVisPt.y;
  out.visZ = tmpEffectVisPt.z;
  return out;
}

export type InteractionCoordSpace = 'physics' | 'visual';

export interface InteractionVisualToPhysicsContext extends SecondaryVisualMappingContext {
  bodyById?: ReadonlyMap<string, CelestialBody>;
  sourceCoordSpace?: InteractionCoordSpace;
}

const tmpVisualToPhysInput: Vec3Point = {x: 0, y: 0, z: 0};
const tmpForcePhysEndPt: Vec3Point = {x: 0, y: 0, z: 0};

function mapVisualCoordsToPhysicsInto(
  vx: number,
  vy: number,
  vz: number,
  starX: number,
  starY: number,
  starZ: number,
  presetId: PresetScenarioId,
  out: Vec3Point,
): void {
  if (
    !isHybridVisualMappingActive(presetId) ||
    !Number.isFinite(vx) ||
    !Number.isFinite(vy) ||
    !Number.isFinite(vz) ||
    !Number.isFinite(starX) ||
    !Number.isFinite(starY) ||
    !Number.isFinite(starZ)
  ) {
    out.x = vx;
    out.y = vy;
    out.z = vz;
    return;
  }
  const dx = vx - starX;
  const dy = vy - starY;
  const dz = vz - starZ;
  const rVis = Math.hypot(dx, dy, dz);
  if (rVis === 0) {
    out.x = vx;
    out.y = vy;
    out.z = vz;
    return;
  }
  const rPhys = mapVisualRadiusToPhysics(rVis, presetId);
  if (rPhys === rVis) {
    out.x = vx;
    out.y = vy;
    out.z = vz;
    return;
  }
  const scale = rPhys / rVis;
  out.x = starX + dx * scale;
  out.y = starY + dy * scale;
  out.z = starZ + dz * scale;
}

/**
 * Explicit visual-to-physics world coordinate boundary (STEP 2.2.4.4 — Stage C1).
 * Preserves identity when the gate is off, on non-Solar presets, when primaryStar is invalid,
 * or when sourceCoordSpace is already 'physics'.
 */
export function resolveVisualPointToPhysics(
  visualPoint: Readonly<Vec3Point>,
  ctx: InteractionVisualToPhysicsContext,
  out: Vec3Point = {x: 0, y: 0, z: 0},
): Vec3Point {
  out.x = visualPoint.x;
  out.y = visualPoint.y;
  out.z = visualPoint.z;

  if (ctx.sourceCoordSpace === 'physics') {
    return out;
  }

  if (!isSecondaryRadialVisualMappingActive(ctx)) {
    return out;
  }

  if (
    !Number.isFinite(visualPoint.x) ||
    !Number.isFinite(visualPoint.y) ||
    !Number.isFinite(visualPoint.z)
  ) {
    return out;
  }

  const star = ctx.primaryStar!;
  if (out !== tmpVisualToPhysInput) {
    mapVisualCoordsToPhysicsInto(
      visualPoint.x,
      visualPoint.y,
      visualPoint.z,
      star.x,
      star.y,
      star.z,
      ctx.presetId,
      out,
    );
    return out;
  }
  tmpVisualToPhysInput.x = visualPoint.x;
  tmpVisualToPhysInput.y = visualPoint.y;
  tmpVisualToPhysInput.z = visualPoint.z;
  const mapped = mapVisualPosToPhysics(tmpVisualToPhysInput, star, ctx.presetId);
  out.x = mapped.x;
  out.y = mapped.y;
  out.z = mapped.z;
  return out;
}

/**
 * Resolves a visual sphere or ring surface hit point into a physical target coordinate
 * and body-local physical offset without radially distorting the body-local direction vector.
 */
export function resolveSurfaceTargetToPhysics(
  body: Readonly<CelestialBody>,
  bodyVisualPos: Readonly<Vec3Point>,
  visualHitPoint: Readonly<Vec3Point>,
  bodyVisualRadius: number,
  outPhysTarget: Vec3Point = {x: 0, y: 0, z: 0},
  outLocalPhysOffset?: Vec3Point,
  fallbackVisualOrigin?: Readonly<Vec3Point>,
): Vec3Point {
  const offX = visualHitPoint.x - bodyVisualPos.x;
  const offY = visualHitPoint.y - bodyVisualPos.y;
  const offZ = visualHitPoint.z - bodyVisualPos.z;
  const offLen = Math.hypot(offX, offY, offZ);
  const safeVisR =
    Number.isFinite(bodyVisualRadius) && bodyVisualRadius > 0
      ? bodyVisualRadius
      : body.radius;
  const visToPhysRatio = safeVisR > 0 ? body.radius / safeVisR : 1;

  let localX = 0;
  let localY = 0;
  let localZ = 0;

  if (
    !Number.isFinite(offLen) ||
    offLen < safeVisR * 0.25
  ) {
    if (fallbackVisualOrigin) {
      const toOriX = fallbackVisualOrigin.x - bodyVisualPos.x;
      const toOriY = fallbackVisualOrigin.y - bodyVisualPos.y;
      const toOriZ = fallbackVisualOrigin.z - bodyVisualPos.z;
      const toOriLen = Math.max(0.001, Math.hypot(toOriX, toOriY, toOriZ));
      localX = (toOriX / toOriLen) * body.radius;
      localY = (toOriY / toOriLen) * body.radius;
      localZ = (toOriZ / toOriLen) * body.radius;
    }
  } else if (body.hasRings && offLen > safeVisR * 1.08) {
    const clampR = Math.min(body.radius * 2.5, offLen * visToPhysRatio);
    localX = (offX / offLen) * clampR;
    localY = (offY / offLen) * clampR;
    localZ = (offZ / offLen) * clampR;
  } else {
    localX = (offX / offLen) * body.radius;
    localY = (offY / offLen) * body.radius;
    localZ = (offZ / offLen) * body.radius;
  }

  if (outLocalPhysOffset) {
    outLocalPhysOffset.x = localX;
    outLocalPhysOffset.y = localY;
    outLocalPhysOffset.z = localZ;
  }
  outPhysTarget.x = body.x + localX;
  outPhysTarget.y = body.y + localY;
  outPhysTarget.z = body.z + localZ;
  return outPhysTarget;
}

/**
 * Converts a visual-plane force-drag endpoint into a physical delta-v drag vector.
 * Unparented bodies map the drag endpoint back to physics space; parented moons/rockets
 * and unparented rockets preserve their 1:1 visual-local drag offset.
 */
export function resolveForceDragVectorToPhysics(
  body: Readonly<CelestialBody>,
  bodyVisualPos: Readonly<Vec3Point>,
  dragEndVisualWorld: Readonly<Vec3Point>,
  ctx: InteractionVisualToPhysicsContext,
  outPhysDelta: Vec3Point = {x: 0, y: 0, z: 0},
): Vec3Point {
  if (
    !isSecondaryRadialVisualMappingActive(ctx) ||
    (body.kind === 'rocket' && !body.parentId) ||
    Boolean(body.parentId)
  ) {
    outPhysDelta.x = dragEndVisualWorld.x - bodyVisualPos.x;
    outPhysDelta.y = dragEndVisualWorld.y - bodyVisualPos.y;
    outPhysDelta.z = dragEndVisualWorld.z - bodyVisualPos.z;
    return outPhysDelta;
  }

  resolveVisualPointToPhysics(dragEndVisualWorld, ctx, tmpForcePhysEndPt);
  outPhysDelta.x = tmpForcePhysEndPt.x - body.x;
  outPhysDelta.y = tmpForcePhysEndPt.y - body.y;
  outPhysDelta.z = tmpForcePhysEndPt.z - body.z;
  return outPhysDelta;
}

export function resolveBodyPickFromHits(
  hits: ReadonlyArray<{object: {userData?: Record<string, unknown>}}>,
  bodies: readonly CelestialBody[],
  includeRockets: boolean = false,
): CelestialBody | undefined {
  if (hits.length === 0) return undefined;
  const hitId = hits[0]?.object?.userData?.bodyId as string | undefined;
  if (!hitId) return undefined;
  return bodies.find((b) => b.id === hitId && (includeRockets || b.kind !== 'rocket'));
}

export function resolveBeltObjectFromInstanceHit(
  hitObject: unknown,
  instanceId: number | undefined,
  asteroidMesh: unknown,
  kuiperMesh: unknown,
  astSlotToBeltIdx: readonly number[],
  kuiperSlotToBeltIdx: readonly number[],
  beltObjects: readonly BeltObject[],
): BeltObject | undefined {
  if (instanceId === undefined || instanceId < 0) return undefined;
  const beltIdx =
    hitObject === asteroidMesh
      ? astSlotToBeltIdx[instanceId]
      : hitObject === kuiperMesh
        ? kuiperSlotToBeltIdx[instanceId]
        : undefined;
  if (beltIdx === undefined || beltIdx < 0 || beltIdx >= beltObjects.length) {
    return undefined;
  }
  return beltObjects[beltIdx];
}

export function resolveCometPickFromHits(
  cometHits: ReadonlyArray<{object: {userData?: Record<string, unknown>}}>,
  comets: readonly CometObject[],
): CometObject | undefined {
  if (cometHits.length === 0) return undefined;
  const cometId = cometHits[0]?.object?.userData?.cometId as string | undefined;
  if (!cometId) return undefined;
  return comets.find((c) => c.id === cometId);
}

const tmpRocketOriginCtx: InteractionVisualToPhysicsContext = {
  presetId: 'solar',
  primaryStar: undefined,
  bodyById: undefined,
  enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
  sourceCoordSpace: 'visual',
};

/**
 * Resolves a camera follow or focus target (CelestialBody or CometObject) into Visual World coordinates (Stage C2).
 * Zero-allocation when `out` is provided; preserves exact identity when the gate is off, non-Solar, or invalid star.
 */
export function resolveCameraFollowTargetVisualPosition(
  followTarget: CelestialBody | CometObject,
  ctx: BodyVisualPositionContext,
  out: Vec3Point = {x: 0, y: 0, z: 0},
): Vec3Point {
  if ('kind' in followTarget) {
    return resolveBodyVisualPosition(followTarget, ctx, out);
  }
  return resolveCometVisualPosition(followTarget, ctx, out);
}

/**
 * Resolves Sun and Earth visual anchors for Earth-Following, Sun-Locked camera framing (Stage C2).
 */
export function resolveEarthFirstPoseVisualAnchors(
  sunBody: CelestialBody | undefined,
  earthBody: CelestialBody | undefined,
  ctx: BodyVisualPositionContext,
  outSun: Vec3Point = {x: 0, y: 0, z: 0},
  outEarth: Vec3Point = {x: 0, y: 0, z: 0},
): {hasEarth: boolean} {
  if (sunBody) {
    resolveBodyVisualPosition(sunBody, ctx, outSun);
  } else {
    outSun.x = 0;
    outSun.y = 0;
    outSun.z = 0;
  }
  if (earthBody) {
    resolveBodyVisualPosition(earthBody, ctx, outEarth);
    return {hasEarth: true};
  }
  outEarth.x = 0;
  outEarth.y = 0;
  outEarth.z = 0;
  return {hasEarth: false};
}

/**
 * Resolves the overview camera target and framing radius in Visual World coordinates (Stage C2).
 * Preserves the exact framing radius when the gate is off or for non-Solar presets.
 */
export function resolveSystemOverviewVisualParams(
  sunBody: CelestialBody | undefined,
  baseRadiusTarget: number,
  ctx: BodyVisualPositionContext,
  outTarget: Vec3Point = {x: 0, y: 0, z: 0},
): number {
  if (sunBody) {
    resolveBodyVisualPosition(sunBody, ctx, outTarget);
  } else {
    outTarget.x = 0;
    outTarget.y = 0;
    outTarget.z = 0;
  }
  if (isSecondaryRadialVisualMappingActive(ctx)) {
    return mapPhysicsRadiusToVisual(baseRadiusTarget, ctx.presetId);
  }
  return baseRadiusTarget;
}

/**
 * Resolves the body and primary-star visual world anchors for Surface View mode (Stage C2).
 */
export function resolveSurfaceViewVisualAnchors(
  body: CelestialBody,
  sunBody: CelestialBody | undefined,
  ctx: BodyVisualPositionContext,
  outBodyVis: Vec3Point = {x: 0, y: 0, z: 0},
  outSunVis: Vec3Point = {x: 0, y: 0, z: 0},
): void {
  resolveBodyVisualPosition(body, ctx, outBodyVis);
  if (sunBody) {
    resolveBodyVisualPosition(sunBody, ctx, outSunVis);
  } else {
    outSunVis.x = 0;
    outSunVis.y = 0;
    outSunVis.z = 0;
  }
}

/**
 * Converts a visual screen-edge launch origin into physical simulation coordinates exactly once (Stage C2).
 */
export function resolveRocketPhysicalLaunchOrigin(
  visualEdgeOrigin: Readonly<Vec3Point>,
  ctx: InteractionVisualToPhysicsContext,
  outPhysOrigin: Vec3Point = {x: 0, y: 0, z: 0},
): Vec3Point {
  tmpRocketOriginCtx.presetId = ctx.presetId;
  tmpRocketOriginCtx.primaryStar = ctx.primaryStar;
  tmpRocketOriginCtx.bodyById = ctx.bodyById;
  tmpRocketOriginCtx.enableRadialMapping = ctx.enableRadialMapping;
  tmpRocketOriginCtx.sourceCoordSpace = 'visual';
  return resolveVisualPointToPhysics(visualEdgeOrigin, tmpRocketOriginCtx, outPhysOrigin);
}

/**
 * Stage D1 — Local single-frame action-event boundary for SolarSystemSim-initiated outcomes.
 * Consumed once per frame in tick() and never stored inside SimSnapshot history.
 */
export type SimActionEvent =
  | {
      type: 'force_impulse';
      bodyId: string;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      dirX: number;
      dirY: number;
      dirZ: number;
      bodyRadius: number;
      powerMult: number;
      parentId?: string;
      isUnmappedRocket?: boolean;
    }
  | {
      type: 'supernova_blast';
      x: number;
      y: number;
      z: number;
      radius: number;
      color: string;
      intensity: number;
      explodedName: string;
    }
  | {
      type: 'laser_split';
      bodyId: string;
      secondBodyId: string;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      radius: number;
      color: string;
      parentId?: string;
      cutNormal?: {x: number; y: number; z: number};
    }
  | {
      type: 'laser_shatter';
      bodyId: string;
      x: number;
      y: number;
      z: number;
      radius: number;
      color: string;
      laserColor?: 'red' | 'blue';
      cutNormal?: {x: number; y: number; z: number};
      parentId?: string;
      isUnmappedRocket?: boolean;
    }
  | {
      type: 'explorer_probe_arrival';
      rocketId: string;
      rocketName: string;
      x: number;
      y: number;
      z: number;
    };

export function drainSimActionEventsOnce(
  queue: SimActionEvent[],
): SimActionEvent[] {
  if (queue.length === 0) return [];
  const drained = queue.slice();
  queue.length = 0;
  return drained;
}

export type LaserMode = 'normal' | 'extreme_bore' | 'freehand_cut';

export const LASER_BEAM_WIDTH_MIN = 0.35;
export const LASER_BEAM_WIDTH_MAX = 2.6;
export const LASER_BEAM_WIDTH_DEFAULT = 0.72;
export const LASER_BORE_DIAMETER_MIN = 0.08;
export const LASER_BORE_DIAMETER_MAX = 0.48;
export const LASER_BORE_DIAMETER_DEFAULT = 0.22;
export const MAX_BODY_BORES = 8;

export function clampLaserBeamWidth(value: number): number {
  if (!Number.isFinite(value)) return LASER_BEAM_WIDTH_DEFAULT;
  return Math.max(LASER_BEAM_WIDTH_MIN, Math.min(LASER_BEAM_WIDTH_MAX, value));
}

export function clampLaserBoreDiameter(value: number): number {
  if (!Number.isFinite(value)) return LASER_BORE_DIAMETER_DEFAULT;
  return Math.max(LASER_BORE_DIAMETER_MIN, Math.min(LASER_BORE_DIAMETER_MAX, value));
}

export interface LaserBeamVisualMetrics {
  emitterDepth: number;
  beamWidthMul: number;
  muzzleScale: number;
  hotspotScale: number;
  sparkSizeScale: number;
}

/**
 * Computes distance-, target-, power-, and independent beam-width-scaled laser dimensions so
 * beam thickness updates immediately without coupling to destructive bore or cut size.
 */
export function computeLaserBeamVisualMetrics(
  camToImpactDist: number,
  targetVisR: number,
  hasTarget: boolean,
  laserPowerMult: number,
  pulse: number,
  beamWidthScale = 1.0,
  laserMode: LaserMode = 'normal',
): LaserBeamVisualMetrics {
  const safeDist = Math.max(2, camToImpactDist);
  const safeVisR = Math.max(0.25, targetVisR);
  const safeBeamWidth = clampLaserBeamWidth(beamWidthScale);
  const modeVisualMul =
    laserMode === 'extreme_bore' ? 1.14 : laserMode === 'freehand_cut' ? 0.96 : 0.88;
  const powerVisualMul =
    1 + Math.min(0.45, Math.log1p(Math.max(0, laserPowerMult - 0.5)) * 0.28);
  const emitterDepth = Math.min(
    8.5,
    Math.max(2.4, Math.min(safeDist * 0.24, safeDist - (hasTarget ? safeVisR * 0.9 : 1.0))),
  );
  const targetCap = hasTarget ? Math.max(0.55, safeVisR * 0.72) : 4.2;
  const distBase = Math.max(0.42, Math.min(targetCap, safeDist * 0.0055));
  const beamWidthMul =
    Math.min(7.5, distBase * powerVisualMul * modeVisualMul * safeBeamWidth) * pulse;
  const widthAccent = 0.78 + 0.22 * safeBeamWidth;
  const muzzleScale =
    emitterDepth *
    (0.12 + 0.035 * powerVisualMul) *
    widthAccent *
    (1 + (pulse - 1) * 0.85);
  const hotspotScale =
    Math.min(
      Math.max(0.56, safeVisR * 0.44),
      Math.max(0.24, safeVisR * (0.16 + 0.05 * powerVisualMul) * widthAccent),
    ) *
    (1 + (pulse - 1) * 0.75);
  const sparkSizeScale = Math.min(1.8, Math.max(0.38, beamWidthMul * 0.52));
  return {
    emitterDepth,
    beamWidthMul,
    muzzleScale,
    hotspotScale,
    sparkSizeScale,
  };
}

export interface LaserSweepSample {
  x: number;
  y: number;
  z: number;
}

export interface FreehandCutKnot {
  u: number;
  h: number;
}

export interface FreehandCutProfile {
  profileId: string;
  normal: Vec3Point;
  uAxis: Vec3Point;
  wAxis: Vec3Point;
  vAxis: Vec3Point;
  uMin: number;
  uMax: number;
  thetaEnd: number;
  knots: FreehandCutKnot[];
  maxDeviation: number;
  isCurved: boolean;
}

export interface LaserSweepState {
  targetId: string | null;
  lastClientX: number;
  lastClientY: number;
  totalPointerTravelPx: number;
  samples: LaserSweepSample[];
  localSamples: LaserSweepSample[];
  candidateNormal: LaserSweepSample | null;
  freehandCutProfile: FreehandCutProfile | null;
  signedSweepRad: number;
  totalAbsSweepRad: number;
  progressRatio: number;
  splitAuthorized: boolean;
  splitExecuted: boolean;
  missedSurfaceFrames: number;
}

export const LASER_SWEEP_MIN_POINTER_STEP_PX = 3.5;
export const LASER_SWEEP_MIN_TOTAL_POINTER_PX = 36;
export const LASER_SWEEP_MIN_SAMPLE_ARC_RAD = 0.035;
export const LASER_SWEEP_MIN_CHORD_RAD = 0.9;
export const LASER_SWEEP_MIN_NET_ARC_RAD = 1.02;
export const LASER_SWEEP_MAX_PLANE_DEV = 0.78;
export const LASER_SWEEP_MIN_MONOTONICITY = 0.7;

let freehandProfileCounter = 0;

export function createLaserSweepState(): LaserSweepState {
  return {
    targetId: null,
    lastClientX: 0,
    lastClientY: 0,
    totalPointerTravelPx: 0,
    samples: [],
    localSamples: [],
    candidateNormal: null,
    freehandCutProfile: null,
    signedSweepRad: 0,
    totalAbsSweepRad: 0,
    progressRatio: 0,
    splitAuthorized: false,
    splitExecuted: false,
    missedSurfaceFrames: 0,
  };
}

export function resetLaserSweepState(state: LaserSweepState): void {
  state.targetId = null;
  state.lastClientX = 0;
  state.lastClientY = 0;
  state.totalPointerTravelPx = 0;
  state.samples.length = 0;
  state.localSamples.length = 0;
  state.candidateNormal = null;
  state.freehandCutProfile = null;
  state.signedSweepRad = 0;
  state.totalAbsSweepRad = 0;
  state.progressRatio = 0;
  state.splitAuthorized = false;
  state.splitExecuted = false;
  state.missedSurfaceFrames = 0;
}

function crossVec3(
  a: Readonly<LaserSweepSample>,
  b: Readonly<LaserSweepSample>,
): LaserSweepSample {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dotVec3(
  a: Readonly<LaserSweepSample>,
  b: Readonly<LaserSweepSample>,
): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function normalizeVec3(v: Readonly<LaserSweepSample>): LaserSweepSample | null {
  const len = Math.hypot(v.x, v.y, v.z);
  if (!Number.isFinite(len) || len < 1e-6) return null;
  return {x: v.x / len, y: v.y / len, z: v.z / len};
}

/**
 * Stage H3: Validates a completed ordered trajectory of surface-local unit vectors in a
 * chord-bisector frame (U, W, N) so C-shaped, S-shaped, V-shaped, and controlled zigzag curves
 * retain their full lateral curvature instead of being absorbed into an origin great-circle plane.
 */
export function buildFreehandCutProfile(
  orderedLocalSamples: ReadonlyArray<Readonly<Vec3Point>>,
  minArcRad = LASER_SWEEP_MIN_NET_ARC_RAD,
  minChordRad = LASER_SWEEP_MIN_CHORD_RAD,
  maxPlaneDev = LASER_SWEEP_MAX_PLANE_DEV,
  minMonotonicity = LASER_SWEEP_MIN_MONOTONICITY,
  profileId?: string,
): FreehandCutProfile | null {
  if (orderedLocalSamples.length < 4) return null;
  const unitPts: LaserSweepSample[] = [];
  for (let i = 0; i < orderedLocalSamples.length; i++) {
    const u = normalizeVec3(orderedLocalSamples[i]);
    if (!u) return null;
    unitPts.push(u);
  }

  const first = unitPts[0];
  const last = unitPts[unitPts.length - 1];
  const chordRad = Math.acos(Math.max(-1, Math.min(1, dotVec3(first, last))));
  if (!Number.isFinite(chordRad) || chordRad < minChordRad) return null;

  let totalArcRad = 0;
  for (let i = 0; i + 1 < unitPts.length; i++) {
    const seg = Math.acos(Math.max(-1, Math.min(1, dotVec3(unitPts[i], unitPts[i + 1]))));
    if (!Number.isFinite(seg)) return null;
    totalArcRad += seg;
  }
  if (!Number.isFinite(totalArcRad) || totalArcRad < minArcRad) return null;

  const uAxis = normalizeVec3({
    x: last.x - first.x,
    y: last.y - first.y,
    z: last.z - first.z,
  });
  if (!uAxis) return null;

  // Endpoint bisector W points out of the drawn front face and is strictly orthogonal to U
  let wAxis = normalizeVec3({
    x: first.x + last.x,
    y: first.y + last.y,
    z: first.z + last.z,
  });
  const bisectorLen = Math.hypot(first.x + last.x, first.y + last.y, first.z + last.z);
  if (!wAxis || bisectorLen < 0.15) {
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    for (let i = 0; i < unitPts.length; i++) {
      sumX += unitPts[i].x;
      sumY += unitPts[i].y;
      sumZ += unitPts[i].z;
    }
    const dotSumU = sumX * uAxis.x + sumY * uAxis.y + sumZ * uAxis.z;
    wAxis = normalizeVec3({
      x: sumX - uAxis.x * dotSumU,
      y: sumY - uAxis.y * dotSumU,
      z: sumZ - uAxis.z * dotSumU,
    });
  }
  if (!wAxis) {
    const fallbackRef =
      Math.abs(uAxis.y) < 0.8 ? {x: 0, y: 1, z: 0} : {x: 1, y: 0, z: 0};
    wAxis = normalizeVec3(crossVec3(fallbackRef, uAxis));
  }
  if (!wAxis) return null;

  const dotWU = dotVec3(wAxis, uAxis);
  const wOrtho = normalizeVec3({
    x: wAxis.x - uAxis.x * dotWU,
    y: wAxis.y - uAxis.y * dotWU,
    z: wAxis.z - uAxis.z * dotWU,
  });
  if (!wOrtho) return null;
  wAxis = wOrtho;

  const normal = normalizeVec3(crossVec3(uAxis, wAxis));
  if (!normal) return null;

  const u0 = dotVec3(first, uAxis);
  let prevU = u0;
  let maxUSoFar = u0;
  let absUSum = 0;
  let maxDeviation = 0;
  const rawH0 = dotVec3(first, normal);
  if (!Number.isFinite(rawH0)) return null;
  const knots: FreehandCutKnot[] = [{u: u0, h: rawH0}];
  maxDeviation = Math.abs(rawH0);

  for (let i = 1; i < unitPts.length; i++) {
    const pt = unitPts[i];
    const uCoord = dotVec3(pt, uAxis);
    const hCoord = dotVec3(pt, normal);
    if (!Number.isFinite(uCoord) || !Number.isFinite(hCoord)) return null;

    const maxAllowedAtU = Math.min(
      maxPlaneDev,
      Math.sqrt(Math.max(0.01, 1 - uCoord * uCoord)) * 0.94,
    );
    if (Math.abs(hCoord) > maxPlaneDev || Math.abs(hCoord) > maxAllowedAtU + 0.04) {
      return null;
    }
    if (Math.abs(hCoord) > maxDeviation) maxDeviation = Math.abs(hCoord);

    const du = uCoord - prevU;
    absUSum += Math.abs(du);
    prevU = uCoord;

    if (uCoord > maxUSoFar) {
      maxUSoFar = uCoord;
    } else {
      const backtrack = maxUSoFar - uCoord;
      // Reject self-intersecting / loop-back scribbles along the sweep chord
      if (backtrack > 0.16) return null;
    }

    const lastKnot = knots[knots.length - 1];
    if (uCoord > lastKnot.u + 0.008) {
      knots.push({u: uCoord, h: hCoord});
    } else if (uCoord >= lastKnot.u - 0.04) {
      lastKnot.h = (lastKnot.h + hCoord) * 0.5;
    }
  }

  const uEnd = knots[knots.length - 1].u;
  const netU = uEnd - u0;
  const uMonotonicity = absUSum > 1e-6 ? netU / absUSum : 0;
  if (
    !Number.isFinite(netU) ||
    netU < 0.48 ||
    uMonotonicity < minMonotonicity ||
    knots.length < 4
  ) {
    return null;
  }

  const resolvedId = profileId ?? `cut-${++freehandProfileCounter}`;
  return {
    profileId: resolvedId,
    normal,
    uAxis,
    wAxis,
    vAxis: wAxis,
    uMin: u0,
    uMax: uEnd,
    thetaEnd: chordRad,
    knots,
    maxDeviation,
    isCurved: maxDeviation >= 0.045,
  };
}

/**
 * Stage H3/H4: Evaluates the lateral cut height H(u) across u in [-1, 1] using piecewise
 * clamped monotone Hermite interpolation across the user-drawn knots [uMin, uMax], cleanly
 * tapering/clamping outside the drawn endpoints without collapsing the back half to a flat plane.
 */
export function evaluateFreehandCutHeight(
  profile: FreehandCutProfile,
  uCoord: number,
): number {
  if (!profile.isCurved) return 0;
  const {knots} = profile;
  const count = knots.length;
  if (count === 0) return 0;
  if (count === 1) return knots[0].h;

  let hRaw: number;
  if (uCoord <= knots[0].u) {
    hRaw = knots[0].h;
  } else if (uCoord >= knots[count - 1].u) {
    hRaw = knots[count - 1].h;
  } else {
    let lo = 0;
    let hi = count - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (knots[mid].u <= uCoord) lo = mid;
      else hi = mid;
    }

    const k0 = knots[lo];
    const k1 = knots[hi];
    const du = Math.max(1e-5, k1.u - k0.u);
    const t = Math.max(0, Math.min(1, (uCoord - k0.u) / du));

    const slopeSeg = (idxA: number, idxB: number): number => {
      const a = knots[idxA];
      const b = knots[idxB];
      return (b.h - a.h) / Math.max(1e-5, b.u - a.u);
    };
    const dSeg = slopeSeg(lo, hi);
    const m0 =
      lo === 0
        ? dSeg * 0.5
        : (() => {
            const dPrev = slopeSeg(lo - 1, lo);
            return dPrev * dSeg > 0 ? (2 * dPrev * dSeg) / (dPrev + dSeg) : 0;
          })();
    const m1 =
      hi === count - 1
        ? dSeg * 0.5
        : (() => {
            const dNext = slopeSeg(hi, hi + 1);
            return dSeg * dNext > 0 ? (2 * dSeg * dNext) / (dSeg + dNext) : 0;
          })();

    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    hRaw = h00 * k0.h + h10 * du * m0 + h01 * k1.h + h11 * du * m1;
  }

  const maxSphereH = Math.sqrt(Math.max(0.004, 1 - uCoord * uCoord)) * 0.94;
  return Math.max(-maxSphereH, Math.min(maxSphereH, hRaw));
}

/**
 * Records pointer-driven inertial & surface-local sweep samples for freehand laser cutting.
 * Stage H1/H2:
 * - Preserves accumulated valid samples across brief raycast misses outside the target body.
 * - Does not fabricate points during misses or reset on single-frame edge misses.
 * - Never executes a split during drag; pointerup completion evaluates completeFreehandCutStroke.
 */
export function recordLaserSweepSample(
  state: LaserSweepState,
  targetId: string | null,
  clientX: number,
  clientY: number,
  inertialDir: Readonly<LaserSweepSample> | null,
  isHittingRing: boolean,
  isPointerMoveStep: boolean,
  localDir?: Readonly<LaserSweepSample> | null,
): {acceptedSample: boolean; stepArcRad: number} {
  if (!targetId || !inertialDir || isHittingRing) {
    // Stage H2: Preserve prior samples when momentarily off the target surface during a drag
    if (state.targetId !== null) {
      state.missedSurfaceFrames += 1;
    }
    return {acceptedSample: false, stepArcRad: 0};
  }
  if (state.splitExecuted && state.targetId === targetId) {
    return {acceptedSample: false, stepArcRad: 0};
  }
  const unitDir = normalizeVec3(inertialDir);
  if (!unitDir) {
    return {acceptedSample: false, stepArcRad: 0};
  }
  const unitLocalDir = (localDir ? normalizeVec3(localDir) : null) ?? unitDir;

  if (state.targetId !== targetId || state.samples.length === 0) {
    resetLaserSweepState(state);
    state.targetId = targetId;
    state.lastClientX = clientX;
    state.lastClientY = clientY;
    state.samples.push(unitDir);
    state.localSamples.push(unitLocalDir);
    return {acceptedSample: false, stepArcRad: 0};
  }

  state.missedSurfaceFrames = 0;

  if (!isPointerMoveStep) {
    return {acceptedSample: false, stepArcRad: 0};
  }

  const stepPx = Math.hypot(clientX - state.lastClientX, clientY - state.lastClientY);
  if (!Number.isFinite(stepPx) || stepPx < LASER_SWEEP_MIN_POINTER_STEP_PX) {
    return {acceptedSample: false, stepArcRad: 0};
  }
  state.lastClientX = clientX;
  state.lastClientY = clientY;
  state.totalPointerTravelPx += stepPx;

  const prev = state.samples[state.samples.length - 1];
  const stepArcRad = Math.acos(Math.max(-1, Math.min(1, dotVec3(prev, unitDir))));
  if (!Number.isFinite(stepArcRad) || stepArcRad < LASER_SWEEP_MIN_SAMPLE_ARC_RAD) {
    return {acceptedSample: false, stepArcRad: 0};
  }

  if (state.samples.length >= 96) {
    // Preserve start anchor + recent tip and thin interior samples symmetrically
    const thinned: LaserSweepSample[] = [state.samples[0]];
    const thinnedLocal: LaserSweepSample[] = [state.localSamples[0] ?? unitLocalDir];
    for (let i = 2; i < state.samples.length; i += 2) {
      thinned.push(state.samples[i]);
      thinnedLocal.push(state.localSamples[i] ?? state.samples[i]);
    }
    state.samples = thinned;
    state.localSamples = thinnedLocal;
  }
  state.samples.push(unitDir);
  state.localSamples.push(unitLocalDir);

  if (state.samples.length < 4 || state.totalPointerTravelPx < 16) {
    state.candidateNormal = null;
    state.freehandCutProfile = null;
    state.progressRatio = 0;
    state.splitAuthorized = false;
    return {acceptedSample: true, stepArcRad};
  }

  const first = state.samples[0];
  const last = state.samples[state.samples.length - 1];
  const chordRad = Math.acos(Math.max(-1, Math.min(1, dotVec3(first, last))));
  let totalArc = 0;
  for (let i = 0; i + 1 < state.samples.length; i++) {
    totalArc += Math.acos(
      Math.max(-1, Math.min(1, dotVec3(state.samples[i], state.samples[i + 1]))),
    );
  }
  state.signedSweepRad = totalArc;
  state.totalAbsSweepRad = totalArc;

  const cutProfile = buildFreehandCutProfile(state.localSamples);
  state.freehandCutProfile = cutProfile;
  state.candidateNormal = cutProfile ? cutProfile.normal : null;

  const arcProgress = Math.min(1, totalArc / LASER_SWEEP_MIN_NET_ARC_RAD);
  const chordProgress = Math.min(1, chordRad / LASER_SWEEP_MIN_CHORD_RAD);
  const pxProgress = Math.min(
    1,
    state.totalPointerTravelPx / LASER_SWEEP_MIN_TOTAL_POINTER_PX,
  );
  state.progressRatio = Math.min(arcProgress, chordProgress, pxProgress);

  state.splitAuthorized =
    !state.splitExecuted &&
    state.samples.length >= 4 &&
    state.totalPointerTravelPx >= LASER_SWEEP_MIN_TOTAL_POINTER_PX &&
    totalArc >= LASER_SWEEP_MIN_NET_ARC_RAD &&
    chordRad >= LASER_SWEEP_MIN_CHORD_RAD &&
    cutProfile !== null;

  return {acceptedSample: true, stepArcRad};
}

/**
 * Stage H1: Authoritative pointerup completion for freehand laser cutting.
 * Validates the complete stroke collected from pointerdown to pointerup and returns the final
 * FreehandCutProfile only if the full trajectory passes validation and has not already split.
 */
export function completeFreehandCutStroke(
  state: LaserSweepState,
): FreehandCutProfile | null {
  if (state.splitExecuted || !state.targetId) return null;
  if (
    state.samples.length < 4 ||
    state.localSamples.length < 4 ||
    state.totalPointerTravelPx < LASER_SWEEP_MIN_TOTAL_POINTER_PX
  ) {
    state.freehandCutProfile = null;
    state.splitAuthorized = false;
    return null;
  }
  const finalProfile = buildFreehandCutProfile(state.localSamples);
  state.freehandCutProfile = finalProfile;
  state.candidateNormal = finalProfile ? finalProfile.normal : null;
  state.splitAuthorized = finalProfile !== null;
  return finalProfile;
}

/**
 * Applies a physically consistent hemisphere split to a validated target body.
 * Fragments retain their hemisphere bounding cap radius (matching buildSplitHemisphereGeometry),
 * conserve total mass (50/50), update surface gravity via computeSurfaceGravity, preserve parent
 * moon orbits when applicable, and separate slightly beyond the sphere-collision proxy threshold
 * so they do not immediately re-merge on the following physics step.
 */
export function applyValidatedLaserSplit(
  target: CelestialBody,
  worldCutNormal: Readonly<Vec3Point>,
  localCutNormal: Readonly<Vec3Point>,
  parentBody?: CelestialBody,
  idTimestamp = Date.now(),
): {half2: CelestialBody; sepDist: number; sepSpd: number} | null {
  if (
    target.isSplit ||
    target.kind === 'asteroid' ||
    target.kind === 'rocket' ||
    target.kind === 'sun' ||
    target.kind === 'blackhole'
  ) {
    return null;
  }
  const wLen = Math.hypot(worldCutNormal.x, worldCutNormal.y, worldCutNormal.z);
  const lLen = Math.hypot(localCutNormal.x, localCutNormal.y, localCutNormal.z);
  if (!Number.isFinite(wLen) || wLen < 1e-6 || !Number.isFinite(lLen) || lLen < 1e-6) {
    return null;
  }
  const wnX = worldCutNormal.x / wLen;
  const wnY = worldCutNormal.y / wLen;
  const wnZ = worldCutNormal.z / wLen;
  const lnX = localCutNormal.x / lLen;
  const lnY = localCutNormal.y / lLen;
  const lnZ = localCutNormal.z / lLen;

  // Separate beyond (R + R) * 0.96 = 1.92R so solarPhysics.ts sphere collision proxy does not instantly re-merge the halves
  const sepDist = Math.max(0.45, target.radius * 1.02);
  const sepSpd = Math.max(1.2, target.radius * 0.42);
  const halfMass = Math.max(0.0001, target.mass * 0.5);
  const splitHp = Math.max(20, Math.round(target.hp ?? 35));

  const preserveParent = Boolean(target.parentId && parentBody);
  const baseRelX = preserveParent ? target.relX ?? target.x - parentBody!.x : undefined;
  const baseRelY = preserveParent ? target.relY ?? target.y - parentBody!.y : undefined;
  const baseRelZ = preserveParent ? target.relZ ?? target.z - parentBody!.z : undefined;
  const baseRelVx = preserveParent ? target.relVx ?? target.vx - parentBody!.vx : undefined;
  const baseRelVy = preserveParent ? target.relVy ?? target.vy - parentBody!.vy : undefined;
  const baseRelVz = preserveParent ? target.relVz ?? target.vz - parentBody!.vz : undefined;

  const half2: CelestialBody = {
    ...target,
    id: `${target.id}-split-${idTimestamp}`,
    name: `${target.name} (Belahan 2)`,
    mass: halfMass,
    hp: splitHp,
    trail: [],
    parentId: preserveParent ? target.parentId : undefined,
    localGm: preserveParent ? target.localGm : undefined,
    relX: preserveParent && baseRelX !== undefined ? baseRelX - wnX * sepDist : undefined,
    relY: preserveParent && baseRelY !== undefined ? baseRelY - wnY * sepDist : undefined,
    relZ: preserveParent && baseRelZ !== undefined ? baseRelZ - wnZ * sepDist : undefined,
    relVx: preserveParent && baseRelVx !== undefined ? baseRelVx - wnX * sepSpd : undefined,
    relVy: preserveParent && baseRelVy !== undefined ? baseRelVy - wnY * sepSpd : undefined,
    relVz: preserveParent && baseRelVz !== undefined ? baseRelVz - wnZ * sepSpd : undefined,
    userPerturbed: true,
    isSplit: true,
    splitHemisphere: 'neg',
    splitNormal: {x: lnX, y: lnY, z: lnZ},
    x: target.x - wnX * sepDist,
    y: target.y - wnY * sepDist,
    z: target.z - wnZ * sepDist,
    vx: target.vx - wnX * sepSpd,
    vy: target.vy - wnY * sepSpd,
    vz: target.vz - wnZ * sepSpd,
    slicePct: 100,
    damageSummaryText: `${target.name} (Belahan 2): Terbelah 100%`,
  };
  half2.gravityMs2 = computeSurfaceGravity(half2);

  target.mass = halfMass;
  target.hp = splitHp;
  target.parentId = preserveParent ? target.parentId : undefined;
  target.localGm = preserveParent ? target.localGm : undefined;
  if (preserveParent && baseRelX !== undefined && baseRelY !== undefined && baseRelZ !== undefined) {
    target.relX = baseRelX + wnX * sepDist;
    target.relY = baseRelY + wnY * sepDist;
    target.relZ = baseRelZ + wnZ * sepDist;
    target.relVx = (baseRelVx ?? 0) + wnX * sepSpd;
    target.relVy = (baseRelVy ?? 0) + wnY * sepSpd;
    target.relVz = (baseRelVz ?? 0) + wnZ * sepSpd;
  }
  target.userPerturbed = true;
  target.isSplit = true;
  target.splitHemisphere = 'pos';
  target.splitNormal = {x: lnX, y: lnY, z: lnZ};
  target.x += wnX * sepDist;
  target.y += wnY * sepDist;
  target.z += wnZ * sepDist;
  target.vx += wnX * sepSpd;
  target.vy += wnY * sepSpd;
  target.vz += wnZ * sepSpd;
  target.gravityMs2 = computeSurfaceGravity(target);
  target.slicePct = 100;
  target.damageSummaryText = `${target.name}: Terbelah menjadi 2 bagian!`;

  return {half2, sepDist, sepSpd};
}

/**
 * Stage H3/H4: Clips a unit sphere cleanly along either a curved ruled heightfield H(u) (when
 * profile.isCurved === true) or an exact planar cut n = 0 (when profile.isCurved === false).
 * Positive and negative halves bisect the exact same boundary curve, eliminating gaps & overlaps.
 */
export function buildFreehandSplitHemisphereGeometry(
  side: 'pos' | 'neg',
  profile: FreehandCutProfile,
  widthSegs = 72,
  heightSegs = 52,
): THREE.BufferGeometry {
  const baseGeo = new THREE.SphereGeometry(1, widthSegs, heightSegs);
  const posAttr = baseGeo.getAttribute('position') as THREE.BufferAttribute;
  const normAttr = baseGeo.getAttribute('normal') as THREE.BufferAttribute;
  const uvAttr = baseGeo.getAttribute('uv') as THREE.BufferAttribute;
  const indexAttr = baseGeo.getIndex();
  const sign = side === 'pos' ? 1 : -1;

  const {normal: N, uAxis: U, isCurved} = profile;

  const evalSigned = (px: number, py: number, pz: number): number => {
    const n = px * N.x + py * N.y + pz * N.z;
    if (!isCurved) return n * sign;
    const u = Math.max(-1, Math.min(1, px * U.x + py * U.y + pz * U.z));
    const hCut = evaluateFreehandCutHeight(profile, u);
    return (n - hCut) * sign;
  };

  interface ClipVert {
    px: number;
    py: number;
    pz: number;
    nx: number;
    ny: number;
    nz: number;
    u: number;
    v: number;
    s: number;
  }

  const readVert = (vi: number): ClipVert => {
    const px = posAttr.getX(vi);
    const py = posAttr.getY(vi);
    const pz = posAttr.getZ(vi);
    return {
      px,
      py,
      pz,
      nx: normAttr.getX(vi),
      ny: normAttr.getY(vi),
      nz: normAttr.getZ(vi),
      u: uvAttr.getX(vi),
      v: uvAttr.getY(vi),
      s: evalSigned(px, py, pz),
    };
  };

  const intersectEdge = (a: ClipVert, b: ClipVert): ClipVert => {
    let lo = 0;
    let hi = 1;
    let t = Math.max(0, Math.min(1, a.s / (a.s - b.s)));
    const sAt = (tt: number): number => {
      const ix = a.px + (b.px - a.px) * tt;
      const iy = a.py + (b.py - a.py) * tt;
      const iz = a.pz + (b.pz - a.pz) * tt;
      const il = Math.hypot(ix, iy, iz) || 1;
      return evalSigned(ix / il, iy / il, iz / il);
    };
    const sLo = a.s;
    for (let step = 0; step < 12; step++) {
      const sMid = sAt(t);
      if (Math.abs(sMid) < 1e-5) break;
      if ((sMid > 0) === (sLo > 0)) {
        lo = t;
      } else {
        hi = t;
      }
      t = (lo + hi) * 0.5;
    }
    const ix = a.px + (b.px - a.px) * t;
    const iy = a.py + (b.py - a.py) * t;
    const iz = a.pz + (b.pz - a.pz) * t;
    const il = Math.hypot(ix, iy, iz) || 1;
    const ux = ix / il;
    const uy = iy / il;
    const uz = iz / il;
    const nx = a.nx + (b.nx - a.nx) * t;
    const ny = a.ny + (b.ny - a.ny) * t;
    const nz = a.nz + (b.nz - a.nz) * t;
    const nl = Math.hypot(nx, ny, nz) || 1;
    return {
      px: ux,
      py: uy,
      pz: uz,
      nx: nx / nl,
      ny: ny / nl,
      nz: nz / nl,
      u: a.u + (b.u - a.u) * t,
      v: a.v + (b.v - a.v) * t,
      s: 0,
    };
  };

  const outPos: number[] = [];
  const outNorm: number[] = [];
  const outUv: number[] = [];

  const emitTri = (a: ClipVert, b: ClipVert, c: ClipVert) => {
    outPos.push(a.px, a.py, a.pz, b.px, b.py, b.pz, c.px, c.py, c.pz);
    outNorm.push(a.nx, a.ny, a.nz, b.nx, b.ny, b.nz, c.nx, c.ny, c.nz);
    outUv.push(a.u, a.v, b.u, b.v, c.u, c.v);
  };

  if (indexAttr) {
    const src = indexAttr.array;
    for (let i = 0; i + 2 < src.length; i += 3) {
      const va = readVert(src[i]);
      const vb = readVert(src[i + 1]);
      const vc = readVert(src[i + 2]);
      const inA = va.s >= 0;
      const inB = vb.s >= 0;
      const inC = vc.s >= 0;
      const inCount = (inA ? 1 : 0) + (inB ? 1 : 0) + (inC ? 1 : 0);
      if (inCount === 0) continue;
      if (inCount === 3) {
        emitTri(va, vb, vc);
        continue;
      }
      let p0 = va;
      let p1 = vb;
      let p2 = vc;
      if (inCount === 1) {
        if (inB) {
          p0 = vb;
          p1 = vc;
          p2 = va;
        } else if (inC) {
          p0 = vc;
          p1 = va;
          p2 = vb;
        }
        const ab = intersectEdge(p0, p1);
        const ac = intersectEdge(p0, p2);
        emitTri(p0, ab, ac);
      } else {
        if (!inB) {
          p0 = vb;
          p1 = vc;
          p2 = va;
        } else if (!inC) {
          p0 = vc;
          p1 = va;
          p2 = vb;
        }
        const a1 = intersectEdge(p1, p0);
        const a2 = intersectEdge(p2, p0);
        emitTri(p1, p2, a2);
        emitTri(p1, a2, a1);
      }
    }
  }

  baseGeo.dispose();

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  outGeo.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
  outGeo.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
  outGeo.computeBoundingBox();
  outGeo.computeBoundingSphere();
  return outGeo;
}

/**
 * Stage H4: Constructs the interior molten cross-section cap matching the exact FreehandCutProfile:
 * - When isCurved === true: builds a continuous ruled ribbon wall spanning front-to-back across W
 *   at height H(u), matching both pos & neg clipped boundaries with zero planar cosine collapse.
 * - When isCurved === false: builds a planar circular cross-section disc along N.
 */
export function buildFreehandSplitCapGeometry(
  side: 'pos' | 'neg',
  profile: FreehandCutProfile,
  uSegs = 56,
  wSegs = 22,
): THREE.BufferGeometry {
  const sign = side === 'pos' ? 1 : -1;
  const {normal: N, uAxis: U, wAxis: W, isCurved} = profile;

  if (!isCurved) {
    const radialSegs = 12;
    const angularSegs = 64;
    const ringCount = radialSegs + 1;
    const sectorCount = angularSegs + 1;
    const vertCount = ringCount * sectorCount;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const nOff = 0.0018 * sign;
    for (let j = 0; j < ringCount; j++) {
      const rho = j / radialSegs;
      const r = rho * 0.9985;
      for (let i = 0; i < sectorCount; i++) {
        const theta = (i / angularSegs) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const uCoord = r * cosT;
        const wCoord = r * sinT;
        const idx = j * sectorCount + i;
        positions[idx * 3] = U.x * uCoord + W.x * wCoord + N.x * nOff;
        positions[idx * 3 + 1] = U.y * uCoord + W.y * wCoord + N.y * nOff;
        positions[idx * 3 + 2] = U.z * uCoord + W.z * wCoord + N.z * nOff;
        uvs[idx * 2] = 0.5 + 0.5 * rho * cosT;
        uvs[idx * 2 + 1] = 0.5 + 0.5 * rho * sinT;
      }
    }
    const indices: number[] = [];
    for (let j = 0; j < radialSegs; j++) {
      for (let i = 0; i < angularSegs; i++) {
        const a = j * sectorCount + i;
        const b = j * sectorCount + i + 1;
        const c = (j + 1) * sectorCount + i;
        const d = (j + 1) * sectorCount + i + 1;
        if (side === 'pos') {
          indices.push(a, d, c, a, b, d);
        } else {
          indices.push(a, c, d, a, d, b);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }

  const uCount = uSegs + 1;
  const wCount = wSegs + 1;
  const vertCount = uCount * wCount;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  for (let iu = 0; iu < uCount; iu++) {
    // Slightly dense interior spacing while hitting exact -1..+1 poles
    const rawT = (iu / uSegs) * 2 - 1;
    const uCoord = Math.sign(rawT) * Math.sin(Math.abs(rawT) * Math.PI * 0.5);
    const hVal = evaluateFreehandCutHeight(profile, uCoord);
    const wMax = Math.sqrt(Math.max(0.0004, 1 - uCoord * uCoord - hVal * hVal)) * 0.9985;
    const radialWMax = Math.sqrt(Math.max(0.0004, 1 - uCoord * uCoord));

    for (let iw = 0; iw < wCount; iw++) {
      const s = (iw / wSegs) * 2 - 1;
      const wCoord = s * wMax;
      const nCoord = hVal + 0.0018 * sign;

      const idx = iu * wCount + iw;
      positions[idx * 3] = U.x * uCoord + W.x * wCoord + N.x * nCoord;
      positions[idx * 3 + 1] = U.y * uCoord + W.y * wCoord + N.y * nCoord;
      positions[idx * 3 + 2] = U.z * uCoord + W.z * wCoord + N.z * nCoord;
      uvs[idx * 2] = 0.5 + 0.5 * uCoord;
      uvs[idx * 2 + 1] = 0.5 + 0.5 * s * radialWMax;
    }
  }

  const indices: number[] = [];
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iw = 0; iw < wSegs; iw++) {
      const a = iu * wCount + iw;
      const b = iu * wCount + iw + 1;
      const c = (iu + 1) * wCount + iw;
      const d = (iu + 1) * wCount + iw + 1;
      if (side === 'pos') {
        // 'pos' cut face looks toward -N
        indices.push(a, b, d, a, d, c);
      } else {
        // 'neg' cut face looks toward +N
        indices.push(a, c, d, a, d, b);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Stage E1: Removes flattened back-hemisphere triangles and shifts any remaining
 * rim-bridging vertices behind the molten split cross-section cap so the original
 * uncut surface can never render in front of or z-fight with the cut plane.
 */
export function sanitizeSplitHemisphereGeometry(
  geo: THREE.BufferGeometry,
  side: 'pos' | 'neg',
  normal: Vec3Point,
): THREE.BufferGeometry {
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!posAttr) return geo;

  const sign = side === 'pos' ? 1 : -1;
  const nLen = Math.hypot(normal.x, normal.y, normal.z);
  const nx = nLen > 1e-6 ? normal.x / nLen : 1;
  const ny = nLen > 1e-6 ? normal.y / nLen : 0;
  const nz = nLen > 1e-6 ? normal.z / nLen : 0;

  const arr = posAttr.array as Float32Array;
  const vertCount = posAttr.count;
  const flattened = new Uint8Array(vertCount);
  const FLATTENED_DOT_THRESHOLD = 0.01795;

  for (let i = 0; i < vertCount; i++) {
    const idx = i * 3;
    const vx = arr[idx];
    const vy = arr[idx + 1];
    const vz = arr[idx + 2];
    const signedDot = (vx * nx + vy * ny + vz * nz) * sign;
    if (signedDot < FLATTENED_DOT_THRESHOLD) {
      flattened[i] = 1;
    }
  }

  const indexAttr = geo.getIndex();
  if (indexAttr) {
    const src = indexAttr.array;
    const kept: number[] = [];
    for (let i = 0; i + 2 < src.length; i += 3) {
      const a = src[i];
      const b = src[i + 1];
      const c = src[i + 2];
      if (flattened[a] && flattened[b] && flattened[c]) {
        continue;
      }
      kept.push(a, b, c);
    }
    if (kept.length !== src.length) {
      geo.setIndex(kept);
    }
  }

  for (let i = 0; i < vertCount; i++) {
    const idx = i * 3;
    const vx = arr[idx];
    const vy = arr[idx + 1];
    const vz = arr[idx + 2];
    const dot = vx * nx + vy * ny + vz * nz;
    const signedDot = dot * sign;
    const rx = vx - nx * dot;
    const ry = vy - ny * dot;
    const rz = vz - nz * dot;
    const rLen = Math.hypot(rx, ry, rz);

    if (flattened[i]) {
      // Push any surviving rim-bridging flattened vertices safely behind splitCapMesh (0.018)
      const safeDot = 0.024 * sign;
      const targetR = rLen > 1e-5 ? 0.984 / rLen : 0;
      arr[idx] = nx * safeDot + rx * targetR;
      arr[idx + 1] = ny * safeDot + ry * targetR;
      arr[idx + 2] = nz * safeDot + rz * targetR;
    } else if (signedDot < 0.032) {
      const clampedDot = (signedDot < 0.024 ? 0.024 : signedDot) * sign;
      const targetR = rLen > 1e-5 && rLen < 0.991 ? 0.991 / rLen : 1;
      arr[idx] = nx * clampedDot + rx * targetR;
      arr[idx + 1] = ny * clampedDot + ry * targetR;
      arr[idx + 2] = nz * clampedDot + rz * targetR;
    }
  }

  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export interface BodyBoreHole {
  id: string;
  origin: Vec3Point;
  axis: Vec3Point;
  radius: number;
  laserColor: 'red' | 'blue';
}

let boreHoleCounter = 0;

/**
 * Stage H7.B: Converts a world-space raycast surface hit and incoming beam direction into
 * body-local cylinder bore coordinates without snapping to the planet center.
 */
export function createBodyBoreHoleFromLocalVectors(
  localHitPoint: Readonly<Vec3Point>,
  localBeamDirection: Readonly<Vec3Point>,
  boreDiameter: number,
  laserColor: 'red' | 'blue' = 'red',
  id?: string,
): BodyBoreHole | null {
  const axisNorm = normalizeVec3(localBeamDirection);
  if (!axisNorm) return null;
  const hitLen = Math.hypot(localHitPoint.x, localHitPoint.y, localHitPoint.z);
  if (!Number.isFinite(hitLen) || hitLen < 0.05) return null;
  // Normalize origin radially only if outside unit sphere due to atmosphere/radius tolerance
  const safeScale = hitLen > 1.02 ? 1.0 / hitLen : 1.0;
  const origin: Vec3Point = {
    x: localHitPoint.x * safeScale,
    y: localHitPoint.y * safeScale,
    z: localHitPoint.z * safeScale,
  };
  const radius = clampLaserBoreDiameter(boreDiameter) * 0.5;
  return {
    id: id ?? `bore-${++boreHoleCounter}`,
    origin,
    axis: axisNorm,
    radius,
    laserColor,
  };
}

/**
 * Stage H7.B: Clips a sphere (or split-half) BufferGeometry cleanly around one or more cylindrical
 * through-bores so both entrance & exit openings and grazing limb edges are physically open.
 */
export function buildBoredSphereSurfaceGeometry(
  sourceGeo: THREE.BufferGeometry,
  bores: ReadonlyArray<BodyBoreHole>,
): THREE.BufferGeometry {
  const posAttr = sourceGeo.getAttribute('position') as THREE.BufferAttribute;
  const normAttr = sourceGeo.getAttribute('normal') as THREE.BufferAttribute | undefined;
  const uvAttr = sourceGeo.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const indexAttr = sourceGeo.getIndex();

  interface BoreVert {
    px: number;
    py: number;
    pz: number;
    nx: number;
    ny: number;
    nz: number;
    u: number;
    v: number;
  }

  let tris: Array<[BoreVert, BoreVert, BoreVert]> = [];
  const readV = (vi: number): BoreVert => {
    const px = posAttr.getX(vi);
    const py = posAttr.getY(vi);
    const pz = posAttr.getZ(vi);
    const pl = Math.hypot(px, py, pz) || 1;
    return {
      px,
      py,
      pz,
      nx: normAttr ? normAttr.getX(vi) : px / pl,
      ny: normAttr ? normAttr.getY(vi) : py / pl,
      nz: normAttr ? normAttr.getZ(vi) : pz / pl,
      u: uvAttr ? uvAttr.getX(vi) : 0,
      v: uvAttr ? uvAttr.getY(vi) : 0,
    };
  };

  if (indexAttr) {
    const src = indexAttr.array;
    for (let i = 0; i + 2 < src.length; i += 3) {
      tris.push([readV(src[i]), readV(src[i + 1]), readV(src[i + 2])]);
    }
  } else {
    for (let i = 0; i + 2 < posAttr.count; i += 3) {
      tris.push([readV(i), readV(i + 1), readV(i + 2)]);
    }
  }

  for (let bIdx = 0; bIdx < bores.length; bIdx++) {
    const bore = bores[bIdx];
    const {origin: O, axis: A, radius: R} = bore;
    const evalSigned = (px: number, py: number, pz: number): number => {
      const dx = px - O.x;
      const dy = py - O.y;
      const dz = pz - O.z;
      const proj = dx * A.x + dy * A.y + dz * A.z;
      const rx = dx - A.x * proj;
      const ry = dy - A.y * proj;
      const rz = dz - A.z * proj;
      return Math.hypot(rx, ry, rz) - R;
    };

    const intersectEdge = (a: BoreVert, b: BoreVert, sa: number, sb: number): BoreVert => {
      let lo = 0;
      let hi = 1;
      let t = Math.max(0, Math.min(1, sa / (sa - sb)));
      const sAt = (tt: number): number => {
        const ix = a.px + (b.px - a.px) * tt;
        const iy = a.py + (b.py - a.py) * tt;
        const iz = a.pz + (b.pz - a.pz) * tt;
        const il = Math.hypot(ix, iy, iz) || 1;
        return evalSigned(ix / il, iy / il, iz / il);
      };
      for (let step = 0; step < 12; step++) {
        const sMid = sAt(t);
        if (Math.abs(sMid) < 1e-5) break;
        if ((sMid > 0) === (sa > 0)) lo = t;
        else hi = t;
        t = (lo + hi) * 0.5;
      }
      const ix = a.px + (b.px - a.px) * t;
      const iy = a.py + (b.py - a.py) * t;
      const iz = a.pz + (b.pz - a.pz) * t;
      const il = Math.hypot(ix, iy, iz) || 1;
      const nx = a.nx + (b.nx - a.nx) * t;
      const ny = a.ny + (b.ny - a.ny) * t;
      const nz = a.nz + (b.nz - a.nz) * t;
      const nl = Math.hypot(nx, ny, nz) || 1;
      return {
        px: ix / il,
        py: iy / il,
        pz: iz / il,
        nx: nx / nl,
        ny: ny / nl,
        nz: nz / nl,
        u: a.u + (b.u - a.u) * t,
        v: a.v + (b.v - a.v) * t,
      };
    };

    const nextTris: Array<[BoreVert, BoreVert, BoreVert]> = [];
    for (let tIdx = 0; tIdx < tris.length; tIdx++) {
      const [va, vb, vc] = tris[tIdx];
      const sa = evalSigned(va.px, va.py, va.pz);
      const sb = evalSigned(vb.px, vb.py, vb.pz);
      const sc = evalSigned(vc.px, vc.py, vc.pz);
      const inA = sa >= 0;
      const inB = sb >= 0;
      const inC = sc >= 0;
      const inCount = (inA ? 1 : 0) + (inB ? 1 : 0) + (inC ? 1 : 0);
      if (inCount === 0) continue;
      if (inCount === 3) {
        nextTris.push([va, vb, vc]);
        continue;
      }
      let p0 = va;
      let p1 = vb;
      let p2 = vc;
      let s0 = sa;
      let s1 = sb;
      let s2 = sc;
      if (inCount === 1) {
        if (inB) {
          p0 = vb; p1 = vc; p2 = va;
          s0 = sb; s1 = sc; s2 = sa;
        } else if (inC) {
          p0 = vc; p1 = va; p2 = vb;
          s0 = sc; s1 = sa; s2 = sb;
        }
        const ab = intersectEdge(p0, p1, s0, s1);
        const ac = intersectEdge(p0, p2, s0, s2);
        nextTris.push([p0, ab, ac]);
      } else {
        if (!inB) {
          p0 = vb; p1 = vc; p2 = va;
          s0 = sb; s1 = sc; s2 = sa;
        } else if (!inC) {
          p0 = vc; p1 = va; p2 = vb;
          s0 = sc; s1 = sa; s2 = sb;
        }
        const a1 = intersectEdge(p1, p0, s1, s0);
        const a2 = intersectEdge(p2, p0, s2, s0);
        nextTris.push([p1, p2, a2], [p1, a2, a1]);
      }
    }
    tris = nextTris;
  }

  const outPos = new Float32Array(tris.length * 9);
  const outNorm = new Float32Array(tris.length * 9);
  const outUv = new Float32Array(tris.length * 6);
  for (let i = 0; i < tris.length; i++) {
    const tri = tris[i];
    for (let k = 0; k < 3; k++) {
      const v = tri[k];
      const o3 = i * 9 + k * 3;
      const o2 = i * 6 + k * 2;
      outPos[o3] = v.px;
      outPos[o3 + 1] = v.py;
      outPos[o3 + 2] = v.pz;
      outNorm[o3] = v.nx;
      outNorm[o3 + 1] = v.ny;
      outNorm[o3 + 2] = v.nz;
      outUv[o2] = v.u;
      outUv[o2 + 1] = v.v;
    }
  }

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  outGeo.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  outGeo.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  outGeo.computeBoundingBox();
  outGeo.computeBoundingSphere();
  return outGeo;
}

/**
 * Stage H7.B: Builds a true 3D interior tunnel wall clipped strictly to the unit sphere
 * chord intersection [tEnter, tExit] at every azimuthal angle around the bore cylinder.
 * Grazing limb shots automatically clip where the cylinder exits the sphere boundary.
 */
export function buildBoreTunnelGeometry(
  bore: BodyBoreHole,
  radialSegs = 40,
  lengthSegs = 12,
): THREE.BufferGeometry {
  const {origin: O, axis: A, radius: R} = bore;
  const refVec = Math.abs(A.y) < 0.85 ? {x: 0, y: 1, z: 0} : {x: 1, y: 0, z: 0};
  const b1 = normalizeVec3(crossVec3(refVec, A)) ?? {x: 1, y: 0, z: 0};
  const b2 = normalizeVec3(crossVec3(A, b1)) ?? {x: 0, y: 1, z: 0};

  const rayIntervalAtPhi = (phi: number): {valid: boolean; t0: number; t1: number; rx: number; ry: number; rz: number} => {
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    const radX = b1.x * c + b2.x * s;
    const radY = b1.y * c + b2.y * s;
    const radZ = b1.z * c + b2.z * s;
    // Slightly tucked inside clipped outer rim (0.996*R? No, exact R*0.998 matches clipped edge cleanly)
    const rEff = R * 0.998;
    const p0x = O.x + radX * rEff;
    const p0y = O.y + radY * rEff;
    const p0z = O.z + radZ * rEff;
    const proj = p0x * A.x + p0y * A.y + p0z * A.z;
    const cTerm = p0x * p0x + p0y * p0y + p0z * p0z - 0.997 * 0.997;
    const disc = proj * proj - cTerm;
    if (!Number.isFinite(disc) || disc <= 1e-5) {
      return {valid: false, t0: -proj, t1: -proj, rx: p0x, ry: p0y, rz: p0z};
    }
    const sq = Math.sqrt(disc);
    return {
      valid: true,
      t0: -proj - sq,
      t1: -proj + sq,
      rx: p0x,
      ry: p0y,
      rz: p0z,
    };
  };

  const refineGrazePhi = (phiValid: number, phiInvalid: number): number => {
    let a = phiValid;
    let b = phiInvalid;
    for (let k = 0; k < 6; k++) {
      const m = (a + b) * 0.5;
      if (rayIntervalAtPhi(m).valid) a = m;
      else b = m;
    }
    return a;
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < radialSegs; i++) {
    const phiA0 = (i / radialSegs) * Math.PI * 2;
    const phiB0 = ((i + 1) / radialSegs) * Math.PI * 2;
    let infoA = rayIntervalAtPhi(phiA0);
    let infoB = rayIntervalAtPhi(phiB0);
    if (!infoA.valid && !infoB.valid) continue;
    let phiA = phiA0;
    let phiB = phiB0;
    if (infoA.valid && !infoB.valid) {
      phiB = refineGrazePhi(phiA0, phiB0);
      infoB = rayIntervalAtPhi(phiB);
    } else if (!infoA.valid && infoB.valid) {
      phiA = refineGrazePhi(phiB0, phiA0);
      infoA = rayIntervalAtPhi(phiA);
    }
    if (!infoA.valid || !infoB.valid) continue;

    const uA = i / radialSegs;
    const uB = (i + 1) / radialSegs;
    const baseVert = positions.length / 3;

    for (let j = 0; j <= lengthSegs; j++) {
      const vFrac = j / lengthSegs;
      const tA = infoA.t0 + (infoA.t1 - infoA.t0) * vFrac;
      const tB = infoB.t0 + (infoB.t1 - infoB.t0) * vFrac;

      positions.push(
        infoA.rx + A.x * tA,
        infoA.ry + A.y * tA,
        infoA.rz + A.z * tA,
        infoB.rx + A.x * tB,
        infoB.ry + A.y * tB,
        infoB.rz + A.z * tB,
      );
      uvs.push(uA, vFrac, uB, vFrac);
    }

    for (let j = 0; j < lengthSegs; j++) {
      const r0 = baseVert + j * 2;
      const r1 = baseVert + (j + 1) * 2;
      // Inward-facing tunnel wall winding (normals point toward bore axis)
      indices.push(r0, r0 + 1, r1 + 1, r0, r1 + 1, r1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function createBoreTunnelMaterial(
  isRocky = true,
  laserColor: 'red' | 'blue' = 'red',
): {material: THREE.MeshStandardMaterial; dispose: () => void} {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d')!;

  // Vertical gradient along v in [0,1]: charred outer crust at mouths (v=0, v=1),
  // glowing molten mantle & core in the interior (v=0.5).
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  if (isRocky) {
    grad.addColorStop(0.0, '#140c0a');
    grad.addColorStop(0.14, '#3b190d');
    grad.addColorStop(0.32, '#c2410c');
    grad.addColorStop(0.5, '#fef08a');
    grad.addColorStop(0.68, '#c2410c');
    grad.addColorStop(0.86, '#3b190d');
    grad.addColorStop(1.0, '#140c0a');
  } else {
    grad.addColorStop(0.0, '#09152b');
    grad.addColorStop(0.16, '#1e3a8a');
    grad.addColorStop(0.35, '#0284c7');
    grad.addColorStop(0.5, '#e0f2fe');
    grad.addColorStop(0.65, '#0284c7');
    grad.addColorStop(0.84, '#1e3a8a');
    grad.addColorStop(1.0, '#09152b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Longitudinal scorch & ribbed strata striations inside tunnel
  ctx.strokeStyle = 'rgba(8, 6, 8, 0.42)';
  for (let i = 0; i < 18; i++) {
    const x = (i / 18) * size;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + ((i % 2) * 2 - 1) * 7, size * 0.5);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(12, 8, 10, 0.35)';
  for (let r = 1; r < 10; r++) {
    const y = (r / 10) * size;
    ctx.lineWidth = r === 1 || r === 9 ? 2.5 : 1.0;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  const egrad = ectx.createLinearGradient(0, 0, 0, size);
  if (laserColor === 'blue') {
    egrad.addColorStop(0.0, 'rgba(30, 64, 175, 0.35)');
    egrad.addColorStop(0.18, 'rgba(56, 189, 248, 0.72)');
    egrad.addColorStop(0.5, 'rgba(224, 248, 255, 1.0)');
    egrad.addColorStop(0.82, 'rgba(56, 189, 248, 0.72)');
    egrad.addColorStop(1.0, 'rgba(30, 64, 175, 0.35)');
  } else {
    egrad.addColorStop(0.0, 'rgba(153, 27, 27, 0.35)');
    egrad.addColorStop(0.18, 'rgba(234, 88, 12, 0.78)');
    egrad.addColorStop(0.5, 'rgba(255, 247, 194, 1.0)');
    egrad.addColorStop(0.82, 'rgba(234, 88, 12, 0.78)');
    egrad.addColorStop(1.0, 'rgba(153, 27, 27, 0.35)');
  }
  ectx.fillStyle = egrad;
  ectx.fillRect(0, 0, size, size);

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.wrapS = THREE.RepeatWrapping;
  const emissiveTex = new THREE.CanvasTexture(emissiveCanvas);
  emissiveTex.colorSpace = THREE.SRGBColorSpace;
  emissiveTex.wrapS = THREE.RepeatWrapping;

  const material = new THREE.MeshStandardMaterial({
    map: albedoTex,
    emissiveMap: emissiveTex,
    emissive: new THREE.Color(laserColor === 'blue' ? '#38bdf8' : '#ff6b1a'),
    emissiveIntensity: 1.55,
    roughness: 0.78,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });

  return {
    material,
    dispose: () => {
      albedoTex.dispose();
      emissiveTex.dispose();
      material.dispose();
    },
  };
}


/**
 * Stage E2: Laser pointer hits must come from actual surface/cap/ring geometry,
 * never from oversized spherical hitMesh padding (except rockets, which have no surfaceMesh).
 */
export function resolveLaserHitFallbackPolicy(
  hitBodyKind: CelestialBody['kind'] | null | undefined,
  hasSurfaceHit: boolean,
): boolean {
  if (hasSurfaceHit) return true;
  return hitBodyKind === 'rocket';
}

export type CameraObservationMode = 'overview' | 'inspect' | 'follow_wide';

export const OBSERVATION_MODE_TIME_SCALE_MULTIPLIER = 0.3;

export function resolveObservationTimeMultiplier(
  mode: CameraObservationMode,
): number {
  return mode === 'overview' ? 1.0 : OBSERVATION_MODE_TIME_SCALE_MULTIPLIER;
}

export function computeEffectiveObservationTimeScale(
  userTimeScale: number,
  mode: CameraObservationMode,
): number {
  return userTimeScale * resolveObservationTimeMultiplier(mode);
}

export interface WideFollowPoseInput {
  bodyPos: Vec3Point;
  sunPos: Vec3Point;
  bodyVisualRadius: number;
  hasRings?: boolean;
  isSunTarget?: boolean;
  inspectDistance: number;
  aspect?: number;
  zoomScale?: number;
}

export interface WideFollowPoseResult {
  position: Vec3Point;
  target: Vec3Point;
  distance: number;
}

/**
 * Stage I.3: Computes an attractive initial Sun-referenced wide follow pose anchored
 * to the followed body's position on the outer-system side with elevated downward viewing
 * angle so the planet is clearly visible near center while the Sun appears in the upper
 * background, handing off seamlessly to planet-centered OrbitControls orbit & zoom.
 */
export function computeWideFollowObservationPose(
  input: WideFollowPoseInput,
): WideFollowPoseResult {
  const {
    bodyPos,
    sunPos,
    bodyVisualRadius,
    hasRings = false,
    isSunTarget = false,
    inspectDistance,
    aspect = 1.6,
    zoomScale = 1.0,
  } = input;

  const safeZoom = Number.isFinite(zoomScale) ? Math.max(0.55, Math.min(2.6, zoomScale)) : 1.0;
  const rEff = hasRings
    ? Math.max(1, bodyVisualRadius) * 2.25
    : Math.max(1, bodyVisualRadius);
  const baseOutward = Math.max(inspectDistance * 1.45, rEff * 5.8, 22) * safeZoom;
  const outwardDist = Math.min(440, Math.max(16, baseOutward));

  const dx = bodyPos.x - sunPos.x;
  const dy = bodyPos.y - sunPos.y;
  const dz = bodyPos.z - sunPos.z;
  const sunDist = Math.hypot(dx, dy, dz);

  if (isSunTarget || sunDist < Math.max(2.0, rEff * 2.4)) {
    const uLen = Math.hypot(0.32, 0.34, 0.88);
    const ux = 0.32 / uLen;
    const uy = 0.34 / uLen;
    const uz = 0.88 / uLen;
    const sunWideDist = Math.min(520, Math.max(inspectDistance * 1.65, rEff * 6.5, 48) * safeZoom);
    const sunCamPos = {
      x: sunPos.x + ux * sunWideDist,
      y: sunPos.y + uy * sunWideDist,
      z: sunPos.z + uz * sunWideDist,
    };
    return {
      target: {x: sunPos.x, y: sunPos.y, z: sunPos.z},
      position: sunCamPos,
      distance: sunWideDist,
    };
  }

  const xzLen = Math.hypot(dx, dz);
  const outX = xzLen > 1e-4 ? dx / xzLen : 1;
  const outZ = xzLen > 1e-4 ? dz / xzLen : 0;
  const toSunX = -outX;
  const toSunZ = -outZ;
  // Cross(toSunXZ, WORLD_UP) -> perpendicular horizontal tangent
  const rightX = -toSunZ;
  const rightZ = toSunX;

  const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : 1.6;
  const latFactor =
    safeAspect < 1
      ? Math.max(0.08, Math.min(0.24, 0.24 * safeAspect))
      : Math.min(0.56, Math.max(0.24, 0.12 + 0.24 * Math.min(1.5, safeAspect)));
  const portraitScale = safeAspect < 1 ? Math.min(1, safeAspect * 0.55) : 1;
  const lateralOffset = Math.min(
    outwardDist * 0.72,
    Math.max(outwardDist * latFactor, (rEff * 2.35 + 3.5) * portraitScale),
  );
  const inclComp = dy * (outwardDist / Math.max(sunDist, 1));
  const upOffset =
    Math.min(outwardDist * 0.42, Math.max(outwardDist * 0.23, rEff * 1.2 + 2.0)) +
    Math.max(-outwardDist * 0.3, Math.min(outwardDist * 0.3, inclComp));

  const posX = bodyPos.x + outX * outwardDist + rightX * lateralOffset;
  const posY = bodyPos.y + upOffset;
  const posZ = bodyPos.z + outZ * outwardDist + rightZ * lateralOffset;
  const distance = Math.hypot(posX - bodyPos.x, posY - bodyPos.y, posZ - bodyPos.z);

  const wideCamPos = {x: posX, y: posY, z: posZ};
  return {
    target: {x: bodyPos.x, y: bodyPos.y, z: bodyPos.z},
    position: wideCamPos,
    distance,
  };
}

export interface ManualWideFollowPoseInput extends WideFollowPoseInput {
  yawOffsetRad?: number;
  pitchOffsetRad?: number;
  fovDeg?: number;
}

export interface ManualWideFollowPoseResult extends WideFollowPoseResult {
  yawOffsetRad: number;
  pitchOffsetRad: number;
  targetBias: number;
}

export const FOLLOW_WIDE_VIEWPORT_LIFT_FRAC = 0;

export function computeFollowWideViewportShiftY(
  _viewportHeightPx: number,
  _isFollowWideActive: boolean,
): number {
  return 0;
}

export const FOLLOW_WIDE_DOWNWARD_TILT_DEG = 2.65;
export const FOLLOW_WIDE_DOWNWARD_TILT_RAD = THREE.MathUtils.degToRad(
  FOLLOW_WIDE_DOWNWARD_TILT_DEG,
);

/**
 * Stage I.2: Tilts the follow_wide viewing direction slightly downward around
 * the camera's local horizontal right axis so the foreground planet frames
 * ~5.4% higher in the viewport without moving any celestial body or translating
 * the projection frustum.
 */
export function applyFollowWideDownwardTiltTarget(
  camPos: Vec3Point,
  baseTarget: Vec3Point,
  tiltRad: number = FOLLOW_WIDE_DOWNWARD_TILT_RAD,
): Vec3Point {
  const dx = baseTarget.x - camPos.x;
  const dy = baseTarget.y - camPos.y;
  const dz = baseTarget.z - camPos.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1e-4 || !Number.isFinite(tiltRad) || Math.abs(tiltRad) < 1e-7) {
    return {x: baseTarget.x, y: baseTarget.y, z: baseTarget.z};
  }
  const fx = dx / dist;
  const fy = dy / dist;
  const fz = dz / dist;
  // Camera-local right = normalize(forward x WORLD_UP)
  let rx = -fz;
  let rz = fx;
  const rLen = Math.hypot(rx, rz);
  if (rLen < 1e-5) {
    rx = 1;
    rz = 0;
  } else {
    rx /= rLen;
    rz /= rLen;
  }
  // Camera-local up = right x forward (with ry = 0)
  const ux = -rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy;
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  return {
    x: camPos.x + dist * (fx * cosT - ux * sinT),
    y: camPos.y + dist * (fy * cosT - uy * sinT),
    z: camPos.z + dist * (fz * cosT - uz * sinT),
  };
}

/**
 * Stage I1/I2: Applies persistent manual orbital rotation offsets (yaw/pitch)
 * relative to the followed body's Sun-relative wide follow pose while preserving
 * Sun-locked viewing reference and keeping both planet and Sun safely framed.
 */
export function computeManualWideFollowObservationPose(
  input: ManualWideFollowPoseInput,
): ManualWideFollowPoseResult {
  const basePose = computeWideFollowObservationPose(input);
  const {
    bodyPos,
    sunPos,
    bodyVisualRadius,
    hasRings = false,
    isSunTarget = false,
    aspect = 1.6,
    yawOffsetRad = 0,
    pitchOffsetRad = 0,
    fovDeg = 48,
  } = input;

  const safeYaw = Number.isFinite(yawOffsetRad) ? yawOffsetRad : 0;
  const safePitch = Number.isFinite(pitchOffsetRad) ? pitchOffsetRad : 0;
  const safeAspect = Number.isFinite(aspect) && aspect > 0.2 ? aspect : 1.6;
  const safeFovDeg = Number.isFinite(fovDeg) && fovDeg > 10 ? fovDeg : 48;

  const rEff = hasRings
    ? Math.max(1, bodyVisualRadius) * 2.25
    : Math.max(1, bodyVisualRadius);
  const dx = bodyPos.x - sunPos.x;
  const dy = bodyPos.y - sunPos.y;
  const dz = bodyPos.z - sunPos.z;
  const sunDist = Math.hypot(dx, dy, dz);

  if (isSunTarget || sunDist < Math.max(2.0, rEff * 2.4)) {
    const bx = basePose.position.x - sunPos.x;
    const by = basePose.position.y - sunPos.y;
    const bz = basePose.position.z - sunPos.z;
    const d = Math.max(1e-4, Math.hypot(bx, by, bz));
    const baseAz = Math.atan2(bx, bz);
    const baseEl = Math.asin(THREE.MathUtils.clamp(by / d, -1, 1));
    const minEl = THREE.MathUtils.degToRad(-55);
    const maxEl = THREE.MathUtils.degToRad(65);
    const el = THREE.MathUtils.clamp(baseEl + safePitch, minEl, maxEl);
    const az = baseAz + safeYaw;
    const cosEl = Math.cos(el);
    const sunManualPos = {
      x: sunPos.x + d * cosEl * Math.sin(az),
      y: sunPos.y + d * Math.sin(el),
      z: sunPos.z + d * cosEl * Math.cos(az),
    };
    return {
      position: sunManualPos,
      target: applyFollowWideDownwardTiltTarget(sunManualPos, sunPos),
      distance: d,
      yawOffsetRad: safeYaw,
      pitchOffsetRad: el - baseEl,
      targetBias: 0,
    };
  }

  const xzLen = Math.hypot(dx, dz);
  const outX = xzLen > 1e-4 ? dx / xzLen : 1;
  const outZ = xzLen > 1e-4 ? dz / xzLen : 0;
  const rightX = outZ;
  const rightZ = -outX;

  const relBaseX = basePose.position.x - bodyPos.x;
  const relBaseY = basePose.position.y - bodyPos.y;
  const relBaseZ = basePose.position.z - bodyPos.z;
  const baseOut = relBaseX * outX + relBaseZ * outZ;
  const baseRight = relBaseX * rightX + relBaseZ * rightZ;
  const d = Math.max(1e-4, Math.hypot(baseOut, baseRight, relBaseY));
  const baseAz = Math.atan2(baseRight, baseOut);
  const baseEl = Math.asin(THREE.MathUtils.clamp(relBaseY / d, -1, 1));

  const halfFovY = THREE.MathUtils.degToRad(safeFovDeg * 0.5);
  const tanHalfFovY = Math.tan(halfFovY);
  const halfFovX = Math.atan(tanHalfFovY * safeAspect);
  const maxSepLimit = halfFovX * 1.60;
  const maxAz = THREE.MathUtils.clamp(
    maxSepLimit * 1.25,
    THREE.MathUtils.degToRad(16),
    THREE.MathUtils.degToRad(62),
  );
  const minEl = THREE.MathUtils.degToRad(-22);
  const maxEl = THREE.MathUtils.degToRad(25);

  let az = THREE.MathUtils.clamp(baseAz + safeYaw, -maxAz, maxAz);
  const el = THREE.MathUtils.clamp(baseEl + safePitch, minEl, maxEl);
  const cosEl = Math.cos(el);

  const evalCamAndSepX = (candidateAz: number) => {
    const relOut = d * cosEl * Math.cos(candidateAz);
    const relRight = d * cosEl * Math.sin(candidateAz);
    const relUp = d * Math.sin(el);
    const cx = bodyPos.x + outX * relOut + rightX * relRight;
    const cy = bodyPos.y + relUp;
    const cz = bodyPos.z + outZ * relOut + rightZ * relRight;
    const bx = bodyPos.x - cx;
    const bz = bodyPos.z - cz;
    const sx = sunPos.x - cx;
    const sz = sunPos.z - cz;
    const lbXZ = Math.hypot(bx, bz);
    const lsXZ = Math.hypot(sx, sz);
    const dotXZ = (bx * sx + bz * sz) / Math.max(1e-6, lbXZ * lsXZ);
    const sepXVal = Math.acos(THREE.MathUtils.clamp(dotXZ, -1, 1));
    return {
      cx,
      cy,
      cz,
      lb3: Math.hypot(bx, bodyPos.y - cy, bz),
      ls3: Math.hypot(sx, sunPos.y - cy, sz),
      sepXVal,
    };
  };

  let camEval = evalCamAndSepX(az);
  if (camEval.sepXVal > maxSepLimit && Math.abs(az) > 1e-4) {
    let lo = 0;
    let hi = Math.abs(az);
    const azSign = Math.sign(az);
    for (let iter = 0; iter < 8; iter++) {
      const mid = (lo + hi) * 0.5;
      if (evalCamAndSepX(azSign * mid).sepXVal > maxSepLimit) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    az = azSign * lo;
    camEval = evalCamAndSepX(az);
  }

  const clampedYaw = az - baseAz;
  const clampedPitch = el - baseEl;
  const {cx: camX, cy: camY, cz: camZ, lb3, ls3, sepXVal: sepX} = camEval;

  // Keep target strictly at Sun inside central Sun-Locked cone, then smoothly ramp
  // angular bias up to 0.5 (exact angular bisector) so neither Sun nor planet exits FOV.
  const comfortHalfFovX = halfFovX * 0.56;
  const minBiasForBody =
    sepX > halfFovX * 0.80
      ? THREE.MathUtils.clamp((sepX - halfFovX * 0.80) / Math.max(1e-4, sepX), 0, 0.5)
      : 0;
  const smoothBias =
    sepX > comfortHalfFovX
      ? THREE.MathUtils.clamp(
          ((sepX - comfortHalfFovX) / Math.max(1e-4, maxSepLimit - comfortHalfFovX)) * 0.5,
          0,
          0.5,
        )
      : 0;
  const angularBias = Math.max(minBiasForBody, smoothBias);

  // Convert desired angular bias w in [0, 0.5] into linear chord weight t along Sun->Body
  // accounting for perspective distance difference (Sun is farther than followed planet).
  const targetBias =
    angularBias > 1e-5
      ? (angularBias * ls3) / Math.max(1e-6, (1 - angularBias) * lb3 + angularBias * ls3)
      : 0;

  const manualCamPos = {x: camX, y: camY, z: camZ};
  const baseLookTarget = {
    x: sunPos.x + (bodyPos.x - sunPos.x) * targetBias,
    y: sunPos.y + (bodyPos.y - sunPos.y) * targetBias,
    z: sunPos.z + (bodyPos.z - sunPos.z) * targetBias,
  };
  return {
    position: manualCamPos,
    target: applyFollowWideDownwardTiltTarget(manualCamPos, baseLookTarget),
    distance: d,
    yawOffsetRad: clampedYaw,
    pitchOffsetRad: clampedPitch,
    targetBias,
  };
}

/**
 * Extracts initial yaw/pitch offsets from a live camera position during transition
 * handoff (e.g. user starts dragging mid-flight) so there is zero orientation snap.
 */
export function extractManualWideOffsetsFromCamera(
  camPos: Vec3Point,
  input: WideFollowPoseInput,
): {yawOffsetRad: number; pitchOffsetRad: number} {
  const basePose = computeWideFollowObservationPose(input);
  const {bodyPos, sunPos, bodyVisualRadius, hasRings = false, isSunTarget = false} = input;
  const rEff = hasRings
    ? Math.max(1, bodyVisualRadius) * 2.25
    : Math.max(1, bodyVisualRadius);
  const dx = bodyPos.x - sunPos.x;
  const dz = bodyPos.z - sunPos.z;
  const sunDist = Math.hypot(dx, bodyPos.y - sunPos.y, dz);

  if (isSunTarget || sunDist < Math.max(2.0, rEff * 2.4)) {
    const bx = basePose.position.x - sunPos.x;
    const by = basePose.position.y - sunPos.y;
    const bz = basePose.position.z - sunPos.z;
    const bd = Math.max(1e-4, Math.hypot(bx, by, bz));
    const cx = camPos.x - sunPos.x;
    const cy = camPos.y - sunPos.y;
    const cz = camPos.z - sunPos.z;
    const cd = Math.max(1e-4, Math.hypot(cx, cy, cz));
    const baseAz = Math.atan2(bx, bz);
    const curAz = Math.atan2(cx, cz);
    const dAz = Math.atan2(Math.sin(curAz - baseAz), Math.cos(curAz - baseAz));
    const baseEl = Math.asin(THREE.MathUtils.clamp(by / bd, -1, 1));
    const curEl = Math.asin(THREE.MathUtils.clamp(cy / cd, -1, 1));
    return {yawOffsetRad: dAz, pitchOffsetRad: curEl - baseEl};
  }

  const xzLen = Math.hypot(dx, dz);
  const outX = xzLen > 1e-4 ? dx / xzLen : 1;
  const outZ = xzLen > 1e-4 ? dz / xzLen : 0;
  const rightX = outZ;
  const rightZ = -outX;

  const relBaseX = basePose.position.x - bodyPos.x;
  const relBaseY = basePose.position.y - bodyPos.y;
  const relBaseZ = basePose.position.z - bodyPos.z;
  const baseOut = relBaseX * outX + relBaseZ * outZ;
  const baseRight = relBaseX * rightX + relBaseZ * rightZ;
  const bd = Math.max(1e-4, Math.hypot(baseOut, baseRight, relBaseY));
  const baseAz = Math.atan2(baseRight, baseOut);
  const baseEl = Math.asin(THREE.MathUtils.clamp(relBaseY / bd, -1, 1));

  const relCurX = camPos.x - bodyPos.x;
  const relCurY = camPos.y - bodyPos.y;
  const relCurZ = camPos.z - bodyPos.z;
  const curOut = relCurX * outX + relCurZ * outZ;
  const curRight = relCurX * rightX + relCurZ * rightZ;
  const cd = Math.max(1e-4, Math.hypot(curOut, curRight, relCurY));
  const curAz = Math.atan2(curRight, curOut);
  const curEl = Math.asin(THREE.MathUtils.clamp(relCurY / cd, -1, 1));
  const dAz = Math.atan2(Math.sin(curAz - baseAz), Math.cos(curAz - baseAz));
  return {yawOffsetRad: dAz, pitchOffsetRad: curEl - baseEl};
}

/**
 * Transitions Explorer rockets targeting empty space into quiet station-keeping cruise
 * upon arrival so protected solarPhysics.ts does not trigger an arrival explosion.
 */
export function trySettleExplorerEmptySpaceArrival(
  bodies: CelestialBody[],
  rRealDt: number,
): Array<{rocketId: string; rocketName: string; x: number; y: number; z: number}> {
  const arrivals: Array<{
    rocketId: string;
    rocketName: string;
    x: number;
    y: number;
    z: number;
  }> = [];
  for (let i = 0; i < bodies.length; i++) {
    const rocket = bodies[i];
    if (
      rocket.kind !== 'rocket' ||
      rocket.parentId ||
      rocket.rocketVariant !== 'explorer' ||
      rocket.rocketTargetBodyId ||
      !rocket.rocketTargetPoint ||
      !rocket.rocketFlightDurationSec
    ) {
      continue;
    }
    const tp = rocket.rocketTargetPoint;
    const arriveR = Math.max(1.2, rocket.radius * 2.5);
    const prevElapsed = rocket.rocketFlightElapsedSec ?? 0;
    const totalDur = Math.max(1.5, rocket.rocketFlightDurationSec);
    const dist = Math.hypot(tp.x - rocket.x, tp.y - rocket.y, tp.z - rocket.z);
    if (dist <= arriveR * 1.65 || prevElapsed + rRealDt >= totalDur - rRealDt * 0.5) {
      rocket.x = tp.x;
      rocket.y = tp.y;
      rocket.z = tp.z;
      rocket.vx = 0;
      rocket.vy = 0;
      rocket.vz = 0;
      rocket.rocketTargetPoint = undefined;
      rocket.rocketFlightDurationSec = 1e9;
      rocket.rocketFlightElapsedSec = 0;
      rocket.rocketPrevTargetPos = undefined;
      rocket.rocketSpeedSim = 0;
      rocket.userPerturbed = true;
      arrivals.push({
        rocketId: rocket.id,
        rocketName: rocket.name,
        x: tp.x,
        y: tp.y,
        z: tp.z,
      });
    }
  }
  return arrivals;
}

/**
 * Stage D2 — Visual Effects Foundation pure helpers (zero allocations, node-testable).
 */
export interface ParticleRenderState {
  profile: ParticleVisualProfile;
  profileCode: number;
  worldSize: number;
  opacity: number;
  ageFrac: number;
  hotR: number;
  hotG: number;
  hotB: number;
  coolR: number;
  coolG: number;
  coolB: number;
}

const tmpParticleHotColor = new THREE.Color();
const tmpParticleCoolColor = new THREE.Color();
const tmpBlastColorScratch = new THREE.Color();

export function classifyParticleProfile(
  p: Pick<DebrisParticle, 'color' | 'size' | 'maxLife'>,
  meta?: ParticleVisualMetadata,
): ParticleVisualProfile {
  if (meta?.profile) return meta.profile;
  const col = typeof p.color === 'string' ? p.color.toLowerCase() : '';
  if (
    col === '#57534e' ||
    col === '#78716c' ||
    col === '#cbd5e1' ||
    col === '#94a3b8' ||
    col === '#64748b' ||
    col === '#475569'
  ) {
    return 'dust';
  }
  const safeSize = Number.isFinite(p.size) ? p.size : 1.0;
  const safeMaxLife = Number.isFinite(p.maxLife) ? p.maxLife : 1.0;
  if (
    (col === '#ffffff' ||
      col === '#fffbeb' ||
      col === '#fef08a' ||
      col === '#bae6fd' ||
      col === '#e0f2fe') &&
    (safeSize <= 1.65 || safeMaxLife <= 1.25)
  ) {
    return 'spark';
  }
  if (safeSize <= 0.88 && safeMaxLife <= 0.9) {
    return 'spark';
  }
  if (
    safeMaxLife >= 2.1 ||
    safeSize >= 2.55 ||
    col === '#ef4444' ||
    col === '#c084fc' ||
    col === '#dc2626'
  ) {
    return 'ejecta';
  }
  return 'plasma';
}

export function computeParticleRenderState(
  p: Pick<DebrisParticle, 'color' | 'size' | 'life' | 'maxLife'>,
  meta?: ParticleVisualMetadata,
  out: ParticleRenderState = {
    profile: 'plasma',
    profileCode: 1,
    worldSize: 1,
    opacity: 0,
    ageFrac: 0,
    hotR: 1,
    hotG: 1,
    hotB: 1,
    coolR: 0.5,
    coolG: 0.25,
    coolB: 0.1,
  },
): ParticleRenderState {
  const profile = classifyParticleProfile(p, meta);
  const profileCode = PARTICLE_PROFILE_CODE[profile];
  const maxLife = Math.max(0.01, Number.isFinite(p.maxLife) ? p.maxLife : 1);
  const life = Number.isFinite(p.life) ? p.life : 0;
  const lifeFrac = Math.max(0, Math.min(1, life / maxLife));
  const ageFrac = 1 - lifeFrac;

  if (lifeFrac <= 0.001) {
    out.profile = profile;
    out.profileCode = profileCode;
    out.worldSize = 0;
    out.opacity = 0;
    out.ageFrac = 1;
    out.hotR = 0;
    out.hotG = 0;
    out.hotB = 0;
    out.coolR = 0;
    out.coolG = 0;
    out.coolB = 0;
    return out;
  }

  const baseSize = Math.max(0.15, Number.isFinite(p.size) ? p.size : 1);
  const sizeMul = meta?.sizeScale && meta.sizeScale > 0 ? meta.sizeScale : 1;
  const opacityMul =
    meta?.opacityScale !== undefined && meta.opacityScale >= 0 ? meta.opacityScale : 1;

  tmpParticleHotColor.set(p.color || '#fb923c');
  const isCoolHue = tmpParticleHotColor.b > tmpParticleHotColor.r + 0.14;

  let worldSize = baseSize * sizeMul;
  let opacity = lifeFrac;

  if (profile === 'spark') {
    worldSize = Math.max(0.28, baseSize * 1.15 * sizeMul);
    opacity = Math.pow(lifeFrac, 1.45) * 0.96;
    if (meta?.coolColor) {
      tmpParticleCoolColor.set(meta.coolColor);
    } else if (isCoolHue) {
      tmpParticleCoolColor.setRGB(
        tmpParticleHotColor.r * 0.3,
        tmpParticleHotColor.g * 0.62,
        Math.min(1, tmpParticleHotColor.b * 0.92),
      );
    } else {
      tmpParticleCoolColor.setRGB(
        Math.min(1, tmpParticleHotColor.r * 0.92),
        tmpParticleHotColor.g * 0.45,
        tmpParticleHotColor.b * 0.18,
      );
    }
  } else if (profile === 'plasma') {
    worldSize = Math.max(0.55, baseSize * 1.7 * sizeMul);
    opacity = Math.pow(lifeFrac, 1.08) * (0.9 - ageFrac * 0.15);
    if (meta?.coolColor) {
      tmpParticleCoolColor.set(meta.coolColor);
    } else if (isCoolHue) {
      tmpParticleCoolColor.set('#2563eb');
    } else {
      tmpParticleCoolColor.setRGB(
        Math.min(1, tmpParticleHotColor.r * 0.85),
        tmpParticleHotColor.g * 0.36,
        tmpParticleHotColor.b * 0.18,
      );
    }
  } else if (profile === 'dust') {
    worldSize = Math.max(0.85, baseSize * 2.25 * sizeMul);
    const fadeIn = Math.min(1, ageFrac / 0.12);
    opacity = fadeIn * Math.pow(lifeFrac, 0.85) * 0.4;
    if (meta?.coolColor) {
      tmpParticleCoolColor.set(meta.coolColor);
    } else {
      tmpParticleCoolColor.setRGB(
        tmpParticleHotColor.r * 0.45,
        tmpParticleHotColor.g * 0.45,
        tmpParticleHotColor.b * 0.48,
      );
    }
  } else {
    // ejecta
    worldSize = Math.max(0.65, baseSize * 1.58 * sizeMul);
    opacity = Math.pow(lifeFrac, 0.92) * 0.9;
    if (meta?.coolColor) {
      tmpParticleCoolColor.set(meta.coolColor);
    } else if (tmpParticleHotColor.b > 0.6 && tmpParticleHotColor.r > 0.5) {
      // Purple/violet supernova ejecta cools toward magenta-crimson
      tmpParticleCoolColor.set('#9d174d');
    } else if (isCoolHue) {
      tmpParticleCoolColor.set('#1e40af');
    } else {
      tmpParticleCoolColor.setRGB(
        tmpParticleHotColor.r * 0.55,
        tmpParticleHotColor.g * 0.22,
        tmpParticleHotColor.b * 0.14,
      );
    }
  }

  out.profile = profile;
  out.profileCode = profileCode;
  out.worldSize = worldSize;
  out.opacity = Math.max(0, Math.min(1, opacity * opacityMul));
  out.ageFrac = ageFrac;
  out.hotR = tmpParticleHotColor.r;
  out.hotG = tmpParticleHotColor.g;
  out.hotB = tmpParticleHotColor.b;
  out.coolR = tmpParticleCoolColor.r;
  out.coolG = tmpParticleCoolColor.g;
  out.coolB = tmpParticleCoolColor.b;
  return out;
}

const STARBURST_SECONDARY_NORMAL_A: Readonly<Vec3Point> = Object.freeze({
  x: -0.24,
  y: 0.94,
  z: 0.24,
});
const STARBURST_SECONDARY_NORMAL_B: Readonly<Vec3Point> = Object.freeze({
  x: 0.28,
  y: 0.92,
  z: -0.27,
});

/**
 * Resolves a camera-independent world-space plane normal for shockwave RingGeometry (+Z local axis).
 */
export function resolveShockwavePlaneNormal(
  sw: Pick<Shockwave, 'isStarburst'>,
  meta?: ShockwaveVisualMetadata,
  waveIndex = 0,
  out: Vec3Point = {x: 0, y: 1, z: 0},
): Vec3Point {
  if (
    meta &&
    meta.normalX !== undefined &&
    meta.normalY !== undefined &&
    meta.normalZ !== undefined
  ) {
    const len = Math.hypot(meta.normalX, meta.normalY, meta.normalZ);
    if (Number.isFinite(len) && len > 1e-5) {
      out.x = meta.normalX / len;
      out.y = meta.normalY / len;
      out.z = meta.normalZ / len;
      return out;
    }
  }

  if (sw.isStarburst && waveIndex % 3 !== 0) {
    const src =
      waveIndex % 3 === 1
        ? STARBURST_SECONDARY_NORMAL_A
        : STARBURST_SECONDARY_NORMAL_B;
    const len = Math.hypot(src.x, src.y, src.z);
    out.x = src.x / len;
    out.y = src.y / len;
    out.z = src.z / len;
    return out;
  }

  // Deterministic ecliptic propagation plane fallback (never camera billboard)
  out.x = 0;
  out.y = 1;
  out.z = 0;
  return out;
}

export interface BoundedBlastVisualScaleInput {
  eventKind?: VisualBlastEventKind;
  physicalRadius: number;
  intensity: number;
  targetVisualRadius?: number;
}

export interface BoundedBlastVisualScaleResult {
  fireballMaxRadius: number;
  fireballDuration: number;
  lightMaxDist: number;
  lightMaxLife: number;
  lightPeakIntensity: number;
  spawnSpaceWave: boolean;
  waveStartRadius: number;
  waveMaxRadius: number;
  waveDuration: number;
  wavePeakGlow: number;
}

/**
 * Stage D2 — Disciplined visual scale curve for blasts, fireballs, and volumetric space waves.
 * Prevents minor impacts, rockets, or planet splits from inflating into system-wide bubbles.
 */
export function computeBoundedBlastVisualScale(
  input: BoundedBlastVisualScaleInput,
): BoundedBlastVisualScaleResult {
  const safeR = Math.max(
    0.4,
    Number.isFinite(input.physicalRadius) ? input.physicalRadius : 2.0,
  );
  const safeInt = Math.max(
    0.1,
    Number.isFinite(input.intensity) ? input.intensity : 1.0,
  );
  const refTargetR = Math.max(
    0.5,
    input.targetVisualRadius !== undefined &&
      Number.isFinite(input.targetVisualRadius) &&
      input.targetVisualRadius > 0
      ? input.targetVisualRadius
      : safeR,
  );
  const kind: VisualBlastEventKind =
    input.eventKind ?? (safeInt >= 2.6 && safeR >= 18 ? 'supernova' : 'collision');

  if (kind === 'supernova' || kind === 'bh_mega') {
    const baseStellarR = Math.max(refTargetR, safeR);
    const fireballMaxRadius = Math.max(
      18,
      Math.min(92, baseStellarR * (1.55 + Math.min(1.2, safeInt * 0.25))),
    );
    const fireballDuration = Math.max(0.95, Math.min(1.85, 0.95 + safeInt * 0.22));
    const waveStartRadius = Math.max(6, Math.min(36, safeR * 0.65));
    const waveMaxRadius = Math.max(
      260,
      Math.min(
        1450,
        Math.max(240, safeR * 18) * (0.7 + Math.min(1.1, safeInt * 0.22)),
      ),
    );
    const waveDuration = Math.max(3.6, Math.min(7.8, 3.6 + safeInt * 1.1));
    const wavePeakGlow = Math.max(0.75, Math.min(1.75, 0.75 + safeInt * 0.28));
    return {
      fireballMaxRadius,
      fireballDuration,
      lightMaxDist: Math.max(360, Math.min(2200, waveMaxRadius * 1.15)),
      lightMaxLife: Math.max(2.8, Math.min(7.2, 2.8 + safeInt * 1.2)),
      lightPeakIntensity: Math.max(8, Math.min(32, safeInt * 11)),
      spawnSpaceWave: true,
      waveStartRadius,
      waveMaxRadius,
      waveDuration,
      wavePeakGlow,
    };
  }

  if (kind === 'shatter' || kind === 'collision') {
    const cappedR = Math.min(safeR, refTargetR * 2.2 + 2.0);
    const fireballMaxRadius = Math.max(
      2.0,
      Math.min(
        Math.max(9.0, refTargetR * 2.4),
        cappedR * (0.95 + Math.min(0.85, safeInt * 0.22)),
      ),
    );
    const fireballDuration = Math.max(0.5, Math.min(1.25, 0.48 + safeInt * 0.22));
    const spawnSpaceWave =
      (kind === 'shatter' && refTargetR >= 3.0 && safeInt >= 1.7) ||
      safeInt >= 2.25;
    const waveStartRadius = Math.max(2.2, Math.min(16, refTargetR * 0.8));
    const waveMaxRadius = spawnSpaceWave
      ? Math.max(22, Math.min(115, refTargetR * (3.8 + safeInt * 1.6)))
      : 0;
    const waveDuration = spawnSpaceWave
      ? Math.max(1.6, Math.min(3.2, 1.6 + safeInt * 0.55))
      : 0;
    const wavePeakGlow = spawnSpaceWave
      ? Math.max(0.5, Math.min(1.15, 0.5 + safeInt * 0.22))
      : 0;
    return {
      fireballMaxRadius,
      fireballDuration,
      lightMaxDist: Math.max(55, Math.min(280, fireballMaxRadius * 8.5)),
      lightMaxLife: Math.max(0.75, Math.min(2.1, 0.75 + safeInt * 0.35)),
      lightPeakIntensity: Math.max(4, Math.min(24, safeInt * 9.5)),
      spawnSpaceWave,
      waveStartRadius,
      waveMaxRadius,
      waveDuration,
      wavePeakGlow,
    };
  }

  if (kind === 'bh_swallow') {
    const fireballMaxRadius = Math.max(5.0, Math.min(26, refTargetR * 1.45));
    return {
      fireballMaxRadius,
      fireballDuration: 0.85,
      lightMaxDist: Math.max(90, Math.min(320, refTargetR * 12)),
      lightMaxLife: 1.25,
      lightPeakIntensity: Math.max(6, Math.min(22, safeInt * 10)),
      spawnSpaceWave: false,
      waveStartRadius: 0,
      waveMaxRadius: 0,
      waveDuration: 0,
      wavePeakGlow: 0,
    };
  }

  // Local precision events: 'rocket', 'split', 'free_explode'
  const fireballMaxRadius =
    kind === 'split'
      ? Math.max(2.4, Math.min(22, refTargetR * 1.35))
      : kind === 'free_explode'
        ? Math.max(3.2, Math.min(20, safeR * 1.1))
        : Math.max(1.6, Math.min(16, Math.min(safeR * 1.15, refTargetR * 1.4 + 2.5)));
  return {
    fireballMaxRadius,
    fireballDuration: Math.max(0.42, Math.min(0.95, 0.42 + safeInt * 0.18)),
    lightMaxDist: Math.max(40, Math.min(180, fireballMaxRadius * 7.5)),
    lightMaxLife: Math.max(0.45, Math.min(1.15, 0.45 + safeInt * 0.25)),
    lightPeakIntensity: Math.max(3.5, Math.min(18, safeInt * 8.5)),
    spawnSpaceWave: false,
    waveStartRadius: 0,
    waveMaxRadius: 0,
    waveDuration: 0,
    wavePeakGlow: 0,
  };
}

export function deriveBlastPaletteColors(
  colorHex: string,
  eventKind: VisualBlastEventKind | undefined,
  outHot: THREE.Color,
  outMid: THREE.Color,
  outCool: THREE.Color,
): void {
  tmpBlastColorScratch.set(colorHex || '#fb923c');
  const isCoolBlue =
    tmpBlastColorScratch.b > tmpBlastColorScratch.r + 0.15 &&
    eventKind !== 'supernova';
  if (isCoolBlue) {
    outHot.set('#f0f9ff');
    outMid.copy(tmpBlastColorScratch);
    outCool.set('#1e3a8a');
  } else if (eventKind === 'bh_mega' || eventKind === 'bh_swallow') {
    outHot.set('#faf5ff');
    outMid.copy(tmpBlastColorScratch);
    outCool.set('#4c1d95');
  } else if (eventKind === 'supernova') {
    outHot.set('#ffffff');
    outMid.set('#fb923c');
    outCool.set('#991b1b');
  } else {
    outHot.set('#fffbeb');
    outMid.copy(tmpBlastColorScratch);
    outCool.set('#572415');
  }
}

/**
 * Stage D3 — Tool-Specific Visual Identities (pure, node-testable, presentation-only).
 */
export interface LaserVariantVisualProfile {
  variant: 'red' | 'blue';
  coreHex: string;
  beamHex: string;
  outerCoronaHex: string;
  outerCoronaOpacity: number;
  outerWidthRatio: number;
  muzzleHex: string;
  muzzleOpacity: number;
  hotspotHex: string;
  hotspotScaleMul: number;
  sparkHotHex: string;
  sparkPrimaryHex: string;
  sparkDeepHex: string;
  sparkCoolHex: string;
  cutTraceHex: string;
  shatterLightHex: string;
}

export function computeLaserVariantVisualProfile(
  laserColor: 'red' | 'blue',
): LaserVariantVisualProfile {
  if (laserColor === 'blue') {
    return {
      variant: 'blue',
      coreHex: '#f0f9ff',
      beamHex: '#38bdf8',
      outerCoronaHex: '#0284c7',
      outerCoronaOpacity: 0.34,
      outerWidthRatio: 1.12,
      muzzleHex: '#e0f2fe',
      muzzleOpacity: 0.86,
      hotspotHex: '#bae6fd',
      hotspotScaleMul: 0.86,
      sparkHotHex: '#f0f9ff',
      sparkPrimaryHex: '#7dd3fc',
      sparkDeepHex: '#0ea5e9',
      sparkCoolHex: '#1e3a8a',
      cutTraceHex: '#7dd3fc',
      shatterLightHex: '#38bdf8',
    };
  }
  return {
    variant: 'red',
    coreHex: '#fff7ed',
    beamHex: '#ff261b',
    outerCoronaHex: '#fb923c',
    outerCoronaOpacity: 0.24,
    outerWidthRatio: 0.95,
    muzzleHex: '#ffedd5',
    muzzleOpacity: 0.92,
    hotspotHex: '#fff3c4',
    hotspotScaleMul: 1.0,
    sparkHotHex: '#fffbeb',
    sparkPrimaryHex: '#fb923c',
    sparkDeepHex: '#dc2626',
    sparkCoolHex: '#9a3412',
    cutTraceHex: '#fb923c',
    shatterLightHex: '#fb923c',
  };
}

export type RocketVisualCategory =
  | 'explorer'
  | 'small_destroyer'
  | 'nuclear'
  | 'orbit';

export interface RocketVisualIdentity {
  category: RocketVisualCategory;
  plumeColorHex: string;
  coreColorHex: string;
  plumeRadialScale: number;
  plumeLengthScale: number;
  flickerAmp: number;
  exhaustParticleColor: string;
  exhaustCoolColor: string;
  exhaustSize: number;
  exhaustEmitChance: number;
  includeDustWake: boolean;
  isOrbitalManeuverOnly: boolean;
  rcsBurstDutyCycle: number;
  destructivePayload: boolean;
  showArrivalBeacon: boolean;
  impactFlashDurationMul: number;
  impactLightMul: number;
  impactCoolColor: string;
}

export function getRocketVisualIdentity(
  variant: 'explorer' | 'small_destroyer' | 'nuclear' | undefined,
  isOrbital: boolean,
): RocketVisualIdentity {
  if (isOrbital) {
    return {
      category: 'orbit',
      plumeColorHex: '#7dd3fc',
      coreColorHex: '#e0f2fe',
      plumeRadialScale: 0.56,
      plumeLengthScale: 0.52,
      flickerAmp: 0.08,
      exhaustParticleColor: '#bae6fd',
      exhaustCoolColor: '#0284c7',
      exhaustSize: 0.36,
      exhaustEmitChance: 0.35,
      includeDustWake: false,
      isOrbitalManeuverOnly: true,
      rcsBurstDutyCycle: 0.22,
      destructivePayload: false,
      showArrivalBeacon: false,
      impactFlashDurationMul: 0,
      impactLightMul: 0,
      impactCoolColor: '#0284c7',
    };
  }
  if (variant === 'nuclear') {
    return {
      category: 'nuclear',
      plumeColorHex: '#f59e0b',
      coreColorHex: '#fef9c3',
      plumeRadialScale: 1.24,
      plumeLengthScale: 1.55,
      flickerAmp: 0.28,
      exhaustParticleColor: '#fef08a',
      exhaustCoolColor: '#7c2d12',
      exhaustSize: 0.92,
      exhaustEmitChance: 1.0,
      includeDustWake: true,
      isOrbitalManeuverOnly: false,
      rcsBurstDutyCycle: 1.0,
      destructivePayload: true,
      showArrivalBeacon: false,
      impactFlashDurationMul: 1.22,
      impactLightMul: 1.38,
      impactCoolColor: '#7c2d12',
    };
  }
  if (variant === 'small_destroyer') {
    return {
      category: 'small_destroyer',
      plumeColorHex: '#f97316',
      coreColorHex: '#ffedd5',
      plumeRadialScale: 0.94,
      plumeLengthScale: 1.22,
      flickerAmp: 0.2,
      exhaustParticleColor: '#fb923c',
      exhaustCoolColor: '#9a3412',
      exhaustSize: 0.68,
      exhaustEmitChance: 0.92,
      includeDustWake: true,
      isOrbitalManeuverOnly: false,
      rcsBurstDutyCycle: 1.0,
      destructivePayload: true,
      showArrivalBeacon: false,
      impactFlashDurationMul: 0.72,
      impactLightMul: 0.85,
      impactCoolColor: '#9a3412',
    };
  }
  // explorer
  return {
    category: 'explorer',
    plumeColorHex: '#38bdf8',
    coreColorHex: '#e0f2fe',
    plumeRadialScale: 0.72,
    plumeLengthScale: 0.68,
    flickerAmp: 0.08,
    exhaustParticleColor: '#7dd3fc',
    exhaustCoolColor: '#0369a1',
    exhaustSize: 0.44,
    exhaustEmitChance: 0.62,
    includeDustWake: false,
    isOrbitalManeuverOnly: false,
    rcsBurstDutyCycle: 1.0,
    destructivePayload: false,
    showArrivalBeacon: true,
    impactFlashDurationMul: 0,
    impactLightMul: 0,
    impactCoolColor: '#0369a1',
  };
}

export interface ForcePushVisualSpec {
  wakeCount: number;
  slipstreamCount: number;
  wakeSpeedBase: number;
  pulseStartRadius: number;
  pulseEndRadius: number;
  pulseDuration: number;
  distortionEndRadius: number;
  distortionDuration: number;
  primaryHex: string;
  secondaryHex: string;
  sparkHex: string;
  spawnsExplosionFireball: false;
}

export function computeForcePushVisualSpec(
  powerMult: number,
  bodyRadius: number,
): ForcePushVisualSpec {
  const safePower = Math.max(0.25, Number.isFinite(powerMult) ? powerMult : 1);
  const safeR = Math.max(0.4, Number.isFinite(bodyRadius) ? bodyRadius : 1.5);
  const powerSqrt = Math.sqrt(safePower);
  return {
    wakeCount: Math.round(14 * Math.min(1.6, powerSqrt)),
    slipstreamCount: Math.round(6 * Math.min(1.5, powerSqrt)),
    wakeSpeedBase: 3.8 + 2.4 * powerSqrt,
    pulseStartRadius: Math.max(0.5, safeR * 0.95),
    pulseEndRadius: Math.max(2.6, safeR * (2.55 + Math.min(1.4, powerSqrt * 0.65))),
    pulseDuration: 0.44,
    distortionEndRadius: Math.max(2.0, safeR * (2.0 + Math.min(1.1, powerSqrt * 0.5))),
    distortionDuration: 0.38,
    primaryHex: '#38bdf8',
    secondaryHex: '#818cf8',
    sparkHex: '#e0f2fe',
    spawnsExplosionFireball: false,
  };
}

const STAGE_D3_ATMO_IDS = new Set([
  'earth',
  'trappist-1e',
  'trappist-1f',
  'trappist-1c',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'kepler-16b',
  'uranus',
  'neptune',
  'titan',
]);

const STAGE_D3_ATMO_TEXTURE_KINDS = new Set([
  'earth',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'titan',
  'custom',
]);

export function hasTargetAtmosphereData(
  body: Pick<CelestialBody, 'id' | 'kind' | 'textureKind' | 'pressureAtm'> | undefined | null,
): boolean {
  if (!body) return false;
  if (
    body.kind === 'sun' ||
    body.kind === 'blackhole' ||
    body.kind === 'rocket' ||
    body.kind === 'asteroid'
  ) {
    return false;
  }
  if (typeof body.pressureAtm === 'number' && Number.isFinite(body.pressureAtm)) {
    return body.pressureAtm > 0.01;
  }
  if (STAGE_D3_ATMO_IDS.has(body.id)) return true;
  if (body.textureKind && STAGE_D3_ATMO_TEXTURE_KINDS.has(body.textureKind)) {
    return true;
  }
  return false;
}

export interface MeteorAtmosphericEntryState {
  active: boolean;
  entryIntensity: number;
  glowColorHex: string;
  wakeCoolColorHex: string;
  bowScale: number;
}

export function computeMeteorAtmosphericEntryState(
  meteor: Pick<CelestialBody, 'x' | 'y' | 'z' | 'radius' | 'meteorKind'>,
  target: Pick<CelestialBody, 'id' | 'kind' | 'textureKind' | 'pressureAtm' | 'x' | 'y' | 'z' | 'radius'> | undefined | null,
  hasAtmosphereOverride?: boolean,
): MeteorAtmosphericEntryState {
  const hasAtmo = hasAtmosphereOverride ?? hasTargetAtmosphereData(target);
  if (!target || !hasAtmo) {
    return {
      active: false,
      entryIntensity: 0,
      glowColorHex: '#fdba74',
      wakeCoolColorHex: '#7c2d12',
      bowScale: 0,
    };
  }
  const dist = Math.hypot(meteor.x - target.x, meteor.y - target.y, meteor.z - target.z);
  const innerR = Math.max(0.5, target.radius * 0.92);
  const outerR = Math.max(innerR + 1.5, target.radius * 2.25);
  if (dist > outerR || dist < innerR * 0.65) {
    return {
      active: false,
      entryIntensity: 0,
      glowColorHex: '#fdba74',
      wakeCoolColorHex: '#7c2d12',
      bowScale: 0,
    };
  }
  const norm = Math.max(0, Math.min(1, 1 - (dist - innerR) / (outerR - innerR)));
  const entryIntensity = Math.pow(norm, 0.72);
  const isIce = meteor.meteorKind === 'ice';
  const isIron = meteor.meteorKind === 'iron';
  return {
    active: entryIntensity > 0.04,
    entryIntensity,
    glowColorHex: isIce ? '#7dd3fc' : isIron ? '#fef08a' : '#fdba74',
    wakeCoolColorHex: isIce ? '#0369a1' : isIron ? '#9a3412' : '#7c2d12',
    bowScale: Math.max(1.2, meteor.radius * (2.9 + entryIntensity * 2.4)),
  };
}

export type CollisionVisualKind =
  | 'meteor_surface'
  | 'planetary_collision'
  | 'shatter'
  | 'star_merger';

export function classifyCollisionVisualKind(
  audioCategory: string | undefined,
  blastKind: string | undefined,
): CollisionVisualKind {
  if (audioCategory === 'star_merger') return 'star_merger';
  if (blastKind === 'shatter') return 'shatter';
  if (
    audioCategory === 'meteor_rock' ||
    audioCategory === 'meteor_ice' ||
    audioCategory === 'meteor_iron'
  ) {
    return 'meteor_surface';
  }
  return 'planetary_collision';
}

export interface ExplosionToolProfile {
  mode: 'free_explode' | 'body_shatter' | 'laser_shatter';
  primaryHex: string;
  ringHex: string;
  coolHex: string;
  useSurfaceTangent: boolean;
  fireballAspectZ: number;
}

export function computeExplosionToolProfile(
  mode: 'free_explode' | 'body_shatter' | 'laser_shatter',
  laserColor: 'red' | 'blue' = 'red',
): ExplosionToolProfile {
  if (mode === 'free_explode') {
    return {
      mode,
      primaryHex: '#fb923c',
      ringHex: '#fed7aa',
      coolHex: '#7c2d12',
      useSurfaceTangent: false,
      fireballAspectZ: 1.0,
    };
  }
  if (mode === 'laser_shatter') {
    const lp = computeLaserVariantVisualProfile(laserColor);
    return {
      mode,
      primaryHex: lp.beamHex,
      ringHex: lp.sparkPrimaryHex,
      coolHex: lp.sparkCoolHex,
      useSurfaceTangent: true,
      fireballAspectZ: 0.62,
    };
  }
  return {
    mode: 'body_shatter',
    primaryHex: '#f97316',
    ringHex: '#fde047',
    coolHex: '#572415',
    useSurfaceTangent: false,
    fireballAspectZ: 1.0,
  };
}

export interface BlackHoleVisualBehavior {
  kind: 'spawn' | 'bh_swallow' | 'bh_mega';
  spawnFireballSphere: false;
  spawnSpaceWave: boolean;
  inwardParticleStream: boolean;
  feedSurgeIntensity: number;
  ringCount: number;
  ringColorPrimary: string;
  ringColorSecondary: string;
}

export function computeBlackHoleVisualBehavior(
  kind: 'spawn' | 'bh_swallow' | 'bh_mega',
): BlackHoleVisualBehavior {
  if (kind === 'spawn') {
    return {
      kind,
      spawnFireballSphere: false,
      spawnSpaceWave: false,
      inwardParticleStream: true,
      feedSurgeIntensity: 1.15,
      ringCount: 2,
      ringColorPrimary: '#a855f7',
      ringColorSecondary: '#38bdf8',
    };
  }
  if (kind === 'bh_mega') {
    return {
      kind,
      spawnFireballSphere: false,
      spawnSpaceWave: true,
      inwardParticleStream: true,
      feedSurgeIntensity: 2.7,
      ringCount: 3,
      ringColorPrimary: '#38bdf8',
      ringColorSecondary: '#c084fc',
    };
  }
  return {
    kind: 'bh_swallow',
    spawnFireballSphere: false,
    spawnSpaceWave: false,
    inwardParticleStream: true,
    feedSurgeIntensity: 1.35,
    ringCount: 1,
    ringColorPrimary: '#c084fc',
    ringColorSecondary: '#f59e0b',
  };
}

export interface SupernovaStageState {
  phase: 'core_flash' | 'plasma_expansion' | 'filamentary_ejecta' | 'cooling_shell' | 'complete';
  filamentBurstIndex: number;
  shellFadeFrac: number;
  coolingShift: number;
}

export function computeSupernovaStageState(
  elapsedSec: number,
  totalDuration = 4.2,
): SupernovaStageState {
  const safeDur = Math.max(1.5, totalDuration);
  const t = Math.max(0, elapsedSec);
  if (t >= safeDur) {
    return {
      phase: 'complete',
      filamentBurstIndex: 2,
      shellFadeFrac: 0,
      coolingShift: 1,
    };
  }
  if (t < 0.08) {
    return {
      phase: 'core_flash',
      filamentBurstIndex: 0,
      shellFadeFrac: 1,
      coolingShift: 0,
    };
  }
  if (t < 0.22) {
    return {
      phase: 'plasma_expansion',
      filamentBurstIndex: 0,
      shellFadeFrac: 0.95,
      coolingShift: 0.15,
    };
  }
  if (t < 0.62) {
    return {
      phase: 'filamentary_ejecta',
      filamentBurstIndex: t < 0.4 ? 1 : 2,
      shellFadeFrac: 0.8,
      coolingShift: 0.42,
    };
  }
  const rem = Math.max(0, 1 - (t - 0.62) / Math.max(0.5, safeDur - 0.62));
  return {
    phase: 'cooling_shell',
    filamentBurstIndex: 2,
    shellFadeFrac: rem,
    coolingShift: Math.min(1, 0.45 + (1 - rem) * 0.55),
  };
}

export type ToolIndicatorKind =
  | 'add_body'
  | 'add_moon'
  | 'inspect'
  | 'follow'
  | 'orbit_insert'
  | 'bh_spawn';

export interface ToolIndicatorVisualSpec {
  kind: ToolIndicatorKind;
  destructive: boolean;
  spawnsFireball: false;
  spawnsShockwave: false;
  ringColorHex: string;
  startScaleMul: number;
  endScaleMul: number;
  peakOpacity: number;
  durationSec: number;
}

export function getToolIndicatorVisualSpec(
  kind: ToolIndicatorKind,
  accentColor = '#38bdf8',
  _targetRadius = 2,
): ToolIndicatorVisualSpec {
  switch (kind) {
    case 'add_body':
      return {
        kind,
        destructive: false,
        spawnsFireball: false,
        spawnsShockwave: false,
        ringColorHex: accentColor || '#7dd3fc',
        startScaleMul: 1.55,
        endScaleMul: 1.12,
        peakOpacity: 0.42,
        durationSec: 0.48,
      };
    case 'add_moon':
      return {
        kind,
        destructive: false,
        spawnsFireball: false,
        spawnsShockwave: false,
        ringColorHex: '#cbd5e1',
        startScaleMul: 1.05,
        endScaleMul: 1.45,
        peakOpacity: 0.38,
        durationSec: 0.42,
      };
    case 'inspect':
      return {
        kind,
        destructive: false,
        spawnsFireball: false,
        spawnsShockwave: false,
        ringColorHex: accentColor || '#38bdf8',
        startScaleMul: 1.18,
        endScaleMul: 1.42,
        peakOpacity: 0.36,
        durationSec: 0.42,
      };
    case 'follow':
      return {
        kind,
        destructive: false,
        spawnsFireball: false,
        spawnsShockwave: false,
        ringColorHex: '#7dd3fc',
        startScaleMul: 1.52,
        endScaleMul: 1.15,
        peakOpacity: 0.44,
        durationSec: 0.38,
      };
    case 'orbit_insert':
      return {
        kind,
        destructive: false,
        spawnsFireball: false,
        spawnsShockwave: false,
        ringColorHex: '#38bdf8',
        startScaleMul: 0.85,
        endScaleMul: 2.3,
        peakOpacity: 0.48,
        durationSec: 0.5,
      };
    case 'bh_spawn':
      return {
        kind,
        destructive: false,
        spawnsFireball: false,
        spawnsShockwave: false,
        ringColorHex: '#a855f7',
        startScaleMul: 3.1,
        endScaleMul: 1.12,
        peakOpacity: 0.65,
        durationSec: 0.72,
      };
  }
}

/**
 * Stage D4 visual hierarchy priority:
 * 4 = Supernova & Black Hole Mega Merger
 * 3 = Planetary collision / shatter / Black Hole swallow
 * 2 = Direct user tool actions (laser, rocket, force push, free explode, meteor impact)
 * 1 = Minor tool indicators, exhaust, sparks, dust
 */
export type VisualEffectPriority = 1 | 2 | 3 | 4;

export const MAX_SHOCKWAVE_MESHES = 48;

export function getBlastEventPriority(
  eventKind?: VisualBlastEventKind,
  audioCategory?: string,
): VisualEffectPriority {
  if (
    eventKind === 'supernova' ||
    eventKind === 'bh_mega' ||
    audioCategory === 'supernova' ||
    audioCategory === 'star_merger' ||
    audioCategory === 'bh_mega'
  ) {
    return 4;
  }
  if (
    eventKind === 'shatter' ||
    eventKind === 'bh_swallow' ||
    audioCategory === 'bh_swallow' ||
    audioCategory === 'large_planet'
  ) {
    return 3;
  }
  if (eventKind === 'collision') {
    const colKind = classifyCollisionVisualKind(audioCategory, 'collision');
    return colKind === 'planetary_collision' ? 3 : 2;
  }
  return 2;
}

export function getParticleHeadroomLimit(
  priority: VisualEffectPriority,
  maxParticles = 700,
): number {
  const safeMax = Math.max(1, Math.floor(maxParticles));
  if (priority >= 3) return safeMax;
  const reservedMajorSlots = Math.min(36, Math.floor(safeMax * 0.12));
  return Math.max(1, safeMax - reservedMajorSlots);
}

/**
 * Selects the best pooled slot index while respecting effect priority:
 * 1) First inactive slot.
 * 2) If all active, evicts the oldest active slot whose priority <= incomingPriority.
 * 3) Returns -1 if every active slot has strictly higher priority.
 */
export function selectPooledSlotIndex<T>(
  slots: readonly T[],
  isActive: (slot: T) => boolean,
  getPriority: (slot: T) => number,
  getAgeFrac: (slot: T) => number,
  incomingPriority: number,
): number {
  for (let i = 0; i < slots.length; i++) {
    if (!isActive(slots[i])) return i;
  }
  let bestIdx = -1;
  let lowestPri = Infinity;
  let oldestAge = -1;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const p = getPriority(s);
    if (p > incomingPriority) continue;
    const age = getAgeFrac(s);
    if (p < lowestPri || (p === lowestPri && age > oldestAge)) {
      lowestPri = p;
      oldestAge = age;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function computeShockwaveDrawCount(
  shockwaveCount: number,
  maxMeshes = MAX_SHOCKWAVE_MESHES,
): number {
  return Math.max(0, Math.min(Math.floor(shockwaveCount), Math.max(0, Math.floor(maxMeshes))));
}

interface SolarSystemSimProps {
  onBackToModes: () => void;
  onSwitchToGalaxy?: () => void;
  enteredFromGalaxy?: boolean;
  initialPreset?: PresetScenarioId;
  initialSearchFocusName?: string;
  hudVisible?: boolean;
  onToggleHud?: () => void;
}

type SandboxTool =
  | 'select'
  | 'add'
  | 'force'
  | 'collide'
  | 'laser'
  | 'explode'
  | 'delete';

type AddBodySubType =
  | 'rocky_planet'
  | 'gas_planet'
  | 'moon'
  | 'asteroid'
  | 'star'
  | 'blackhole';

type CollideSubMode = 'meteor' | 'planet' | 'manual';
type CustomPlanetStyle = 'rocky' | 'gas' | 'ice_ring';

interface ChartSample {
  t: number;
  distAu: number;
  speedKmS: number;
}

const MAX_TRAIL_POINTS = 110;
const MAX_PARTICLES = 700;
const MAX_SNAPSHOTS = 1200;
const MAX_CHART_SAMPLES = 72;

const CUSTOM_PALETTE = [
  {color: '#a78bfa', glow: '#c4b5fd'},
  {color: '#34d399', glow: '#6ee7b7'},
  {color: '#f472b6', glow: '#f9a8d4'},
  {color: '#38bdf8', glow: '#7dd3fc'},
  {color: '#fb923c', glow: '#fdba74'},
] as const;

export interface StoredSplitProfileRecord {
  profileId: string;
  profile: FreehandCutProfile;
  initialRotationY: number;
}

export interface BodyBoreState {
  version: number;
  bores: BodyBoreHole[];
}

export function cloneBodyBoresMap(
  src: ReadonlyMap<string, BodyBoreState>,
): Map<string, BodyBoreState> {
  const out = new Map<string, BodyBoreState>();
  for (const [id, entry] of src.entries()) {
    out.set(id, {
      version: entry.version,
      bores: entry.bores.map((b) => ({
        ...b,
        origin: {...b.origin},
        axis: {...b.axis},
      })),
    });
  }
  return out;
}

export function resolveStoredSplitProfile(
  byBodyId: ReadonlyMap<string, StoredSplitProfileRecord>,
  byNormFallback: ReadonlyMap<string, StoredSplitProfileRecord>,
  bodyId: string,
  splitNormal: Readonly<Vec3Point> | null | undefined,
): StoredSplitProfileRecord | undefined {
  const direct = byBodyId.get(bodyId);
  if (direct) {
    if (!splitNormal) return direct;
    const d =
      direct.profile.normal.x * splitNormal.x +
      direct.profile.normal.y * splitNormal.y +
      direct.profile.normal.z * splitNormal.z;
    if (d >= 0.995) return direct;
  }
  if (!splitNormal) return undefined;
  const normKey = `${splitNormal.x.toFixed(3)},${splitNormal.y.toFixed(3)},${splitNormal.z.toFixed(3)}`;
  return byNormFallback.get(`${bodyId}|${normKey}`);
}

interface BodyVisualEntry {
  root: THREE.Group;
  tidalGroup: THREE.Group;
  spinGroup: THREE.Group;
  surfaceMesh: THREE.Mesh | null;
  surfaceMat: THREE.MeshStandardMaterial | null;
  sunShaderMat: THREE.ShaderMaterial | null;
  sunCoronaMat: THREE.ShaderMaterial | null;
  sunHeatBoost: number;
  cloudMesh: THREE.Mesh | null;
  atmoMat: THREE.ShaderMaterial | null;
  earthNightUniforms: {
    uCityLightsMap: {value: THREE.Texture};
    uStarWorldPos: {value: THREE.Vector3};
    uSecondaryStarWorldPos: {value: THREE.Vector3};
    uHasSecondaryStar: {value: number};
    uCityLightsEnabled: {value: number};
  } | null;
  sunCoronaSprite: THREE.Sprite | null;
  sunFlareSprite: THREE.Sprite | null;
  sunFlareMat: THREE.SpriteMaterial | null;
  ringMesh: THREE.Mesh | null;
  ringBundle: {dispose: () => void; group: THREE.Group} | null;
  ringRadialMesh: THREE.Mesh | null;
  ringRadialCleanup: (() => void) | null;
  blackHoleBundle: RealisticBlackHoleBundle | null;
  cloudDriftSpeed: number;
  cloudDamageUniforms: {
    uDamageAlphaMap: {value: THREE.Texture | null};
    uCloudRotY: {value: number};
  } | null;
  atmoMesh: THREE.Mesh | null;
  damageOverlay: PlanetDamageOverlay | null;
  baseSpherePos: Float32Array | null;
  localSliceCapMesh: THREE.Mesh | null;
  localSliceCapCleanup: (() => void) | null;
  splitCapMesh: THREE.Mesh | null;
  splitCapCleanup: (() => void) | null;
  boreGroup: THREE.Group | null;
  boreCleanup: (() => void) | null;
  boreVersion: number;
  splitProfileId: string | null;
  isSplitMesh: boolean;
  splitHemi: 'pos' | 'neg' | null;
  splitNormalKey: string | null;
  hitMesh: THREE.Mesh;
  trailLine: THREE.Line;
  trailGeo: THREE.BufferGeometry;
  trailPositions: Float32Array;
  baseRadius: number;
  lastHasRings: boolean;
  mapsLoaded: boolean;
  mapCacheKey: string | null;
  pendingRing: boolean;
}

function formatSciSuperscript(text: string): string {
  const supMap: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  return text.replace(/10\^(-?\d+)/g, (_, exp: string) => {
    const sup = exp
      .split('')
      .map((ch) => supMap[ch] ?? ch)
      .join('');
    return `10${sup}`;
  });
}

function buildInspectorData(
  body: CelestialBody,
  bodies: CelestialBody[],
  auWorldUnits: number,
  gravityMultiplier: number,
  isSurfaceView: boolean,
  timeScale = 1,
): PlanetInspectorData {
  const stars = bodies.filter((b) => b.kind === 'sun');
  const hostStar = stars[0];
  const secondaryStar = stars.length > 1 ? stars[1] : undefined;
  const parentBody = body.parentId
    ? bodies.find((b) => b.id === body.parentId)
    : undefined;

  const metrics = computeBodyPhysicsMetrics(
    body,
    hostStar,
    parentBody,
    auWorldUnits,
    gravityMultiplier,
    secondaryStar,
  );

  let orbitSpeedFactor = 1.0;
  if (body.parentId && body.localGm) {
    const relDist = Math.max(
      1,
      Math.hypot(body.relX ?? 0, body.relY ?? 0, body.relZ ?? 0),
    );
    const localCirc = Math.sqrt(
      (body.localGm * Math.max(0.05, gravityMultiplier)) / relDist,
    );
    const localSpd = Math.hypot(
      body.relVx ?? 0,
      body.relVy ?? 0,
      body.relVz ?? 0,
    );
    orbitSpeedFactor = Math.max(
      0.1,
      Math.min(2.2, Number((localSpd / Math.max(0.01, localCirc)).toFixed(2))),
    );
  } else if (hostStar && body.kind !== 'sun') {
    const distUnits = Math.max(
      1,
      Math.hypot(body.x - hostStar.x, body.y - hostStar.y, body.z - hostStar.z),
    );
    const simSpeed = Math.hypot(
      body.vx - hostStar.vx,
      body.vy - hostStar.vy,
      body.vz - hostStar.vz,
    );
    const totalStarMass = hostStar.mass + (secondaryStar ? secondaryStar.mass : 0);
    const circularSim = Math.sqrt(
      (G_CONST * Math.max(100, totalStarMass) * Math.max(0.05, gravityMultiplier)) /
        distUnits,
    );
    orbitSpeedFactor = Math.max(
      0.1,
      Math.min(2.2, Number((simSpeed / Math.max(0.01, circularSim)).toFixed(2))),
    );
  }

  const effectiveHours =
    body.rotationRate === 0
      ? Infinity
      : Math.abs(body.rotationPeriodHours / body.rotationRate);

  const rotationPeriodLabel =
    body.kind === 'blackhole' || body.kind === 'rocket'
      ? '-'
      : !Number.isFinite(effectiveHours)
        ? 'Terkunci'
        : effectiveHours >= 72
          ? `${(effectiveHours / 24).toFixed(1)} hari`
          : `${effectiveHours.toFixed(1)} jam`;

  const blackHoleMeta =
    body.kind === 'blackhole' && body.realMassSolarLabel
      ? {
          massSolarLabel: body.realMassSolarLabel,
          schwarzschildLabel: body.schwarzschildLabel ?? '-',
          distanceEarthLabel: body.distanceEarthLabel,
          description: body.astronomicalDesc,
        }
      : undefined;

  const gravInteraction = computeGravitationalInteractionInfo(
    bodies,
    body.id,
    auWorldUnits,
    gravityMultiplier,
    timeScale,
  );

  return {
    id: body.id,
    name: body.name,
    kind: body.kind,
    color: body.color,
    massEarth: body.mass,
    baseMassEarth: body.baseMass,
    radiusKm: body.diameterKm * 0.5,
    baseRadiusKm: body.baseDiameterKm * 0.5,
    temperatureC: body.temperatureC,
    baseTemperatureC: body.baseTemperatureC,
    rotationRate: body.rotationRate,
    orbitSpeedFactor,
    massMultiplier: Number(
      (body.mass / Math.max(0.0001, body.baseMass)).toFixed(2),
    ),
    hasRings: Boolean(body.hasRings),
    hasCutaway: Boolean(body.hasCutaway),
    rotationPeriodLabel,
    isSurfaceView,
    metrics,
    blackHoleMeta,
    gravInteraction,
    crackPct: body.crackPct,
    slicePct: body.slicePct,
    holeCount: body.holeCount,
    damagedRegions: body.damagedRegions,
    damageSummaryText: body.damageSummaryText,
  };
}

interface ActionBodySnapshot {
  temperatureC: number;
  hp: number;
  mass: number;
  diameterKm: number;
  speedKmS: number;
}

function captureActionSnapshot(
  b: CelestialBody,
  auWorldUnits: number,
): ActionBodySnapshot {
  return {
    temperatureC: b.temperatureC,
    hp: Math.round(b.hp ?? 100),
    mass: b.mass,
    diameterKm: b.diameterKm,
    speedKmS: computeSimVelocityToKmS(
      Math.hypot(b.vx, b.vy, b.vz),
      auWorldUnits,
    ),
  };
}

function formatActionMass(massEarth: number): string {
  if (massEarth >= 50000) return `${(massEarth / SUN_MASS).toFixed(3)} M☉`;
  if (massEarth >= 10) return `${massEarth.toFixed(1)} M⊕`;
  if (massEarth >= 0.01) return `${massEarth.toFixed(3)} M⊕`;
  return `${massEarth.toExponential(2)} M⊕`;
}

function buildActionDeltaSummary(
  actionLabel: string,
  before: ActionBodySnapshot,
  after: CelestialBody,
  auWorldUnits: number,
): ActionDeltaSummary {
  const changes: ActionDeltaSummary['changes'] = [];
  const afterTemp = Math.round(after.temperatureC);
  const beforeTemp = Math.round(before.temperatureC);
  if (Math.abs(afterTemp - beforeTemp) >= 1) {
    changes.push({
      label: 'Suhu',
      before: `${beforeTemp}°C`,
      after: `${afterTemp}°C`,
    });
  }

  const afterHp = Math.round(after.hp ?? 100);
  if (afterHp !== before.hp) {
    changes.push({
      label: 'Integritas',
      before: `${before.hp}%`,
      after: `${afterHp}%`,
    });
  }

  if (Math.abs(after.mass - before.mass) > Math.max(0.0001, before.mass * 0.005)) {
    changes.push({
      label: 'Massa',
      before: formatActionMass(before.mass),
      after: formatActionMass(after.mass),
    });
  }

  const beforeR = Math.round(before.diameterKm * 0.5);
  const afterR = Math.round(after.diameterKm * 0.5);
  if (Math.abs(afterR - beforeR) >= 1) {
    changes.push({
      label: 'Radius',
      before: `${beforeR.toLocaleString()} km`,
      after: `${afterR.toLocaleString()} km`,
    });
  }

  const afterSpeed = computeSimVelocityToKmS(
    Math.hypot(after.vx, after.vy, after.vz),
    auWorldUnits,
  );
  if (Math.abs(afterSpeed - before.speedKmS) >= 0.05) {
    changes.push({
      label: 'Laju Orbit',
      before: `${before.speedKmS.toFixed(1)} km/s`,
      after: `${afterSpeed.toFixed(1)} km/s`,
    });
  }

  return {
    actionLabel,
    changes,
    note:
      changes.length === 0
        ? 'Aksi selesai — objek tetap stabil tanpa perubahan parameter besar.'
        : undefined,
  };
}

export function SolarSystemSim({
  onBackToModes,
  onSwitchToGalaxy,
  enteredFromGalaxy = false,
  initialPreset = 'solar',
  initialSearchFocusName,
  hudVisible: controlledHudVisible,
  onToggleHud,
}: SolarSystemSimProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelsLayerRef = useRef<HTMLDivElement | null>(null);

  const initialScenario = useMemo(
    () =>
      initialPreset === 'solar'
        ? {
            id: 'solar' as PresetScenarioId,
            bodies: createInitialSolarSystem(),
            beltObjects: createInitialBeltObjects(),
            comets: createInitialComets(),
            orbitGuideRadii: ORBIT_GUIDE_RADII,
            auWorldUnits: AU_IN_WORLD_UNITS,
            initialCamPos: [0, 520, 960] as [number, number, number],
          }
        : createPresetScenario(initialPreset),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [activePreset, setActivePreset] = useState<PresetScenarioId>(initialScenario.id);
  const activePresetRef = useRef<PresetScenarioId>(initialScenario.id);
  activePresetRef.current = activePreset;
  const bodiesRef = useRef<CelestialBody[]>(initialScenario.bodies);
  const beltObjectsRef = useRef<BeltObject[]>(initialScenario.beltObjects);
  const cometsRef = useRef<CometObject[]>(initialScenario.comets);
  const orbitGuideRadiiRef = useRef<number[]>(initialScenario.orbitGuideRadii);
  const auWorldUnitsRef = useRef<number>(initialScenario.auWorldUnits);
  const particlesRef = useRef<DebrisParticle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const simYearsRef = useRef<number>(0);

  const historyRef = useRef<SimSnapshot[]>([]);
  const historyCursorRef = useRef<number>(-1);
  const lastSnapshotTimeRef = useRef<number>(0);

  const shakeIntensityRef = useRef<number>(0);
  const cameraFollowIdRef = useRef<string | null>(null);
  const surfaceViewIdRef = useRef<string | null>(null);
  const softEarthAnchorActiveRef = useRef<boolean>(false);
  const spawnCounterRef = useRef({
    planet: 1,
    moon: 1,
    asteroid: 1,
    star: 1,
    blackhole: 1,
    rocket: 1,
    meteor: 1,
    collidePlanet: 1,
  });

  // Chart telemetry samples for selected object
  const chartSamplesRef = useRef<ChartSample[]>([]);
  const lastChartSampleTimeRef = useRef<number>(0);
  const interactionBodyMapRef = useRef<Map<string, CelestialBody>>(new Map());

  const threeApiRef = useRef<{
    zoomBy: (factor: number) => void;
    resetCamera: (
      pos?: [number, number, number],
      immediate?: boolean,
      target?: [number, number, number],
    ) => void;
    focusEarthFirst: (immediate?: boolean) => void;
    focusSystemOverview: (immediate?: boolean) => void;
    unfollowCamera: () => void;
    clearTransientVfxPools: () => void;
    fullSceneReset: () => void;
    focusBody: (id: string, distScale?: number) => void;
    followBodyWide: (id: string) => void;
    prioritizeBody: (id: string) => void;
    syncBodiesImmediately: () => void;
    rebuildOrbitGuides: () => void;
    rebuildCometVisuals: () => void;
    syncHabitableZone: () => void;
    getScreenEdgeLaunchOrigin: (
      targetWorld: {x: number; y: number; z: number},
      targetRadius?: number,
    ) => {
      x: number;
      y: number;
      z: number;
    };
    getBodyVisualRadius: (body: CelestialBody) => number;
    clearAimHover: () => void;
    triggerBlastAt: (
      x: number,
      y: number,
      z: number,
      radius: number,
      color: string,
      intensity: number,
      options?: TriggerBlastOptions,
    ) => void;
    triggerToolIndicator: (opts: {
      kind: ToolIndicatorKind;
      x: number;
      y: number;
      z: number;
      radius: number;
      color?: string;
      coordSpace?: EffectCoordSpace;
      bodyId?: string;
      normal?: Vec3Point;
    }) => void;
  } | null>(null);

  // Core simulation HUD controls
  const [isPlaying, setIsPlaying] = useState(true);
  const [isRewinding, setIsRewinding] = useState(false);
  const [timeScale, setTimeScale] = useState<number>(1);
  const [gravityMultiplier, setGravityMultiplier] = useState<number>(1);
  const [simYearsDisplay, setSimYearsDisplay] = useState<number>(0);
  const [historyMeta, setHistoryMeta] = useState<{length: number; index: number}>({
    length: 0,
    index: 0,
  });

  const [isMobileUi, setIsMobileUi] = useState(() => detectMobileSpaceLayout());
  const [isMobileLandscape, setIsMobileLandscape] = useState(() =>
    detectMobileLandscape(),
  );
  const isMobileUiRef = useRef(isMobileUi);
  const isMobileLandscapeRef = useRef(isMobileLandscape);
  useEffect(() => {
    isMobileUiRef.current = isMobileUi;
  }, [isMobileUi]);
  useEffect(() => {
    isMobileLandscapeRef.current = isMobileLandscape;
  }, [isMobileLandscape]);
  useEffect(() => {
    const syncLayout = () => {
      setIsMobileUi(detectMobileSpaceLayout());
      setIsMobileLandscape(detectMobileLandscape());
    };
    window.addEventListener('resize', syncLayout);
    window.addEventListener('orientationchange', syncLayout);
    return () => {
      window.removeEventListener('resize', syncLayout);
      window.removeEventListener('orientationchange', syncLayout);
    };
  }, []);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileResetConfirm, setMobileResetConfirm] = useState(false);
  const [mobileSection, setMobileSection] = useState<
    'waktu' | 'presets' | 'view' | null
  >(null);
  const [mobileInspectorCollapsed, setMobileInspectorCollapsed] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobileCollidePopoverOpen, setMobileCollidePopoverOpen] = useState(false);
  const [followingBodyId, setFollowingBodyId] = useState<string | null>(null);
  const [observationMode, setObservationMode] =
    useState<CameraObservationMode>('overview');
  const observationModeRef = useRef<CameraObservationMode>('overview');
  observationModeRef.current = observationMode;
  const splitCutProfilesRef = useRef<Map<string, StoredSplitProfileRecord>>(new Map());
  const splitCutProfilesByNormalRef = useRef<Map<string, StoredSplitProfileRecord>>(
    new Map(),
  );
  const bodyBoresRef = useRef<Map<string, BodyBoreState>>(new Map());
  const snapshotBoresWeakMap = useRef<WeakMap<SimSnapshot, Map<string, BodyBoreState>>>(
    new WeakMap(),
  );
  const captureBoresForSnapshot = useCallback((snap: SimSnapshot): SimSnapshot => {
    if (bodyBoresRef.current.size > 0) {
      snapshotBoresWeakMap.current.set(snap, cloneBodyBoresMap(bodyBoresRef.current));
    }
    return snap;
  }, []);
  const restoreBoresFromSnapshot = useCallback((snap: SimSnapshot) => {
    const saved = snapshotBoresWeakMap.current.get(snap);
    bodyBoresRef.current = saved ? cloneBodyBoresMap(saved) : new Map();
  }, []);
  const applyObservationMode = useCallback((nextMode: CameraObservationMode) => {
    observationModeRef.current = nextMode;
    setObservationMode((prev) => (prev === nextMode ? prev : nextMode));
  }, []);
  const [actionSidePanelCollapsed, setActionSidePanelCollapsed] = useState(false);
  const actionPanelSwipeXRef = useRef<number | null>(null);

  const [localHudVisible, setLocalHudVisible] = useState(true);
  const hudVisible = controlledHudVisible ?? localHudVisible;
  const toggleHud = useCallback(() => {
    if (onToggleHud) {
      onToggleHud();
    } else {
      setLocalHudVisible((v) => {
        const next = !v;
        spaceAudio.playTogglePanel(next);
        return next;
      });
    }
  }, [onToggleHud]);
  const [topCollapsed, setTopCollapsed] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [toolsCollapsed, setToolsCollapsed] = useState(false);

  // View / Display toggles (labels automatically hidden in system/planet focus, visible only on far zoom)
  const [showOrbitLines, setShowOrbitLines] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showTrails, setShowTrails] = useState(false);
  const [colorMode, setColorMode] = useState<BodyColorMode>('normal');
  const [showChart, setShowChart] = useState(false);
  const [showHabitableZone, setShowHabitableZone] = useState(false);
  const [hzStatusSummary, setHzStatusSummary] =
    useState<HabitableZoneStatusSummary | null>(null);

  // Physics & Tools
  const [collisionsEnabled, setCollisionsEnabled] = useState(true);
  const [collisionMode, setCollisionMode] = useState<CollisionMode>('merge');
  const [activeTool, setActiveTool] = useState<SandboxTool>('select');
  const [addSubType, setAddSubType] = useState<AddBodySubType>('rocky_planet');
  const [rockyPresetId, setRockyPresetId] = useState<RockyPlanetPresetId>('earth_medium');
  const [gasPresetId, setGasPresetId] = useState<GasPlanetPresetId>('jupiter_large');
  const [starPresetId, setStarPresetId] = useState<StarPresetId>('sun_gtype');
  const [blackHolePresetId, setBlackHolePresetId] = useState<BlackHolePresetId>('sgr_a');
  const [spawnVelocityMode, setSpawnVelocityMode] = useState<'orbit' | 'zero'>('orbit');
  const [moonPresetId, setMoonPresetId] = useState<MoonPresetId>('earth_moon');
  const [asteroidPresetId, setAsteroidPresetId] = useState<AsteroidPresetId>('medium_ast');
  const [toolPowerLevel, setToolPowerLevel] = useState<ToolPowerLevel>('medium');
  const [laserColor, setLaserColor] = useState<'red' | 'blue'>('red');
  const [laserMode, setLaserMode] = useState<LaserMode>('normal');
  const [laserBeamWidth, setLaserBeamWidth] = useState<number>(LASER_BEAM_WIDTH_DEFAULT);
  const [laserBoreDiameter, setLaserBoreDiameter] = useState<number>(
    LASER_BORE_DIAMETER_DEFAULT,
  );
  const [collideFirstId, setCollideFirstId] = useState<string | null>(null);
  const [collideSubMode, setCollideSubMode] = useState<CollideSubMode>('meteor');
  const [meteorKind, setMeteorKind] = useState<MeteorKind>('stone');
  const [meteorSize, setMeteorSize] = useState<MeteorSize>('medium');
  const [collidePlanetChoice, setCollidePlanetChoice] = useState<string>('mars');
  const [customPlanetMass, setCustomPlanetMass] = useState<number>(2.5);
  const [customPlanetStyle, setCustomPlanetStyle] = useState<CustomPlanetStyle>('rocky');
  const [collideSpeedPreset, setCollideSpeedPreset] = useState<ImpactSpeedPreset>('medium');
  const [collideTargetId, setCollideTargetId] = useState<string>('earth');
  const [lastCollisionEnergyJ, setLastCollisionEnergyJ] = useState<number | null>(null);
  const [surfaceViewActive, setSurfaceViewActive] = useState(false);

  // Search box
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Rocket launcher drawer (Tap-to-Target)
  const [rocketPanelOpen, setRocketPanelOpen] = useState(false);
  const [rocketVariant, setRocketVariant] = useState<RocketVariant>('explorer');
  const [rocketTargetId, setRocketTargetId] = useState('mars');
  const [predictedImpactName, setPredictedImpactName] = useState<string | null>(null);
  const [lastRocketHitReport, setLastRocketHitReport] = useState<string | null>(null);
  const aimMarkerDismissedRef = useRef(false);
  const [, setHudTick] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectorData, setInspectorData] = useState<PlanetInspectorData | null>(null);
  const [actionHiddenInspector, setActionHiddenInspector] = useState(false);
  const [actionCameraLocked, setActionCameraLocked] = useState(false);
  const [actionSummary, setActionSummary] = useState<ActionDeltaSummary | null>(null);
  const [loadingTextureName, setLoadingTextureName] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [gravInteractionNotice, setGravInteractionNotice] =
    useState<GravitationalInteractionInfo | null>(null);
  const [labCatalogOpen, setLabCatalogOpen] = useState(false);
  const [labMissionActive, setLabMissionActive] = useState(false);

  const actionHiddenInspectorRef = useRef(false);
  actionHiddenInspectorRef.current = actionHiddenInspector;
  const actionCameraLockedRef = useRef(false);
  actionCameraLockedRef.current = actionCameraLocked;
  const pendingActionRef = useRef<{
    actionLabel: string;
    targetId: string;
    actorId?: string;
    before: ActionBodySnapshot;
    startedAt: number;
  } | null>(null);
  const pointerActionRef = useRef<{
    actionLabel: string;
    targetId: string;
    before: ActionBodySnapshot;
  } | null>(null);
  const pendingActionEventsRef = useRef<SimActionEvent[]>([]);

  const inspectorOpenRef = useRef(false);
  inspectorOpenRef.current = Boolean(inspectorData) && !actionHiddenInspector;
  const inspectorCollapsedRef = useRef(false);
  inspectorCollapsedRef.current = mobileInspectorCollapsed;
  const mobileToolsOpenRef = useRef(mobileToolsOpen);
  mobileToolsOpenRef.current = mobileToolsOpen;
  const mobileMenuOpenRef = useRef(mobileMenuOpen);
  mobileMenuOpenRef.current = mobileMenuOpen;
  const showChartRef = useRef(showChart);
  showChartRef.current = showChart;
  const cameraObjRef = useRef<THREE.Camera | null>(null);

  const simStateRef = useRef({
    isPlaying,
    isRewinding,
    timeScale,
    gravityMultiplier,
    collisionsEnabled,
    collisionMode,
    activeTool,
    addSubType,
    rockyPresetId,
    gasPresetId,
    starPresetId,
    blackHolePresetId,
    spawnVelocityMode,
    moonPresetId,
    asteroidPresetId,
    toolPowerLevel,
    laserColor,
    laserMode,
    laserBeamWidth,
    laserBoreDiameter,
    collideFirstId,
    collideSubMode,
    selectedId,
    hudVisible,
    showOrbitLines,
    showLabels,
    showTrails,
    showHabitableZone,
    colorMode,
    rocketPanelOpen,
    rocketVariant,
  });

  useEffect(() => {
    const prevSel = simStateRef.current.selectedId;
    simStateRef.current = {
      isPlaying,
      isRewinding,
      timeScale,
      gravityMultiplier,
      collisionsEnabled,
      collisionMode,
      activeTool,
      addSubType,
      rockyPresetId,
      gasPresetId,
      starPresetId,
      blackHolePresetId,
      spawnVelocityMode,
      moonPresetId,
      asteroidPresetId,
      toolPowerLevel,
      laserColor,
      laserMode,
      laserBeamWidth,
      laserBoreDiameter,
      collideFirstId,
      collideSubMode,
      selectedId: prevSel,
      hudVisible,
      showOrbitLines,
      showLabels,
      showTrails,
      showHabitableZone,
      colorMode,
      rocketPanelOpen,
      rocketVariant,
    };
  }, [
    isPlaying,
    isRewinding,
    timeScale,
    gravityMultiplier,
    collisionsEnabled,
    collisionMode,
    activeTool,
    addSubType,
    rockyPresetId,
    gasPresetId,
    starPresetId,
    blackHolePresetId,
    spawnVelocityMode,
    moonPresetId,
    asteroidPresetId,
    toolPowerLevel,
    laserColor,
    laserMode,
    laserBeamWidth,
    laserBoreDiameter,
    collideFirstId,
    collideSubMode,
    hudVisible,
    showOrbitLines,
    showLabels,
    showTrails,
    showHabitableZone,
    colorMode,
    rocketPanelOpen,
    rocketVariant,
  ]);

  useEffect(() => {
    simStateRef.current.showHabitableZone = showHabitableZone;
    threeApiRef.current?.syncHabitableZone();
  }, [showHabitableZone]);

  useEffect(() => {
    simStateRef.current.selectedId = selectedId;
  }, [selectedId]);

  useEffect(() => {
    spaceAudio.setPaused(!isPlaying || isRewinding);
  }, [isPlaying, isRewinding]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Spacebar Play/Pause + fallback H/Tab Hide UI shortcut (when not controlled by modal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsRewinding(false);
        setIsPlaying((p) => {
          const next = !p;
          spaceAudio.playPauseResume(next);
          return next;
        });
      } else if (!onToggleHud && (e.key === 'h' || e.key === 'H' || e.key === 'Tab')) {
        e.preventDefault();
        spaceAudio.playMenuClick();
        toggleHud();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onToggleHud, toggleHud]);

  const clickSeqRef = useRef(0);

  const refreshInspector = useCallback((targetId: string | null) => {
    if (!targetId) {
      setInspectorData(null);
      return;
    }
    const bodies = bodiesRef.current;
    const found = bodies.find((b) => b.id === targetId);
    if (!found) {
      setInspectorData(null);
      return;
    }
    setInspectorData(
      buildInspectorData(
        found,
        bodies,
        auWorldUnitsRef.current,
        simStateRef.current.gravityMultiplier,
        surfaceViewIdRef.current === targetId,
        simStateRef.current.timeScale,
      ),
    );
  }, []);

  const scheduleInspectorSelect = useCallback(
    (
      targetId: string | null,
      rocketTargetCandidate = false,
      autoFocus = false,
    ) => {
      const seq = ++clickSeqRef.current;
      simStateRef.current.selectedId = targetId;
      pendingActionRef.current = null;
      pointerActionRef.current = null;
      setActionSummary(null);
      setActionHiddenInspector(false);
      setActionCameraLocked(false);
      if (!targetId) {
        inspectorOpenRef.current = false;
        setLoadingTextureName(null);
        startTransition(() => {
          if (seq !== clickSeqRef.current) return;
          setSelectedId(null);
          setInspectorData(null);
        });
        return;
      }
      inspectorOpenRef.current = true;
      inspectorCollapsedRef.current = false;
      const selectedBodyObj = bodiesRef.current.find((b) => b.id === targetId);
      spaceAudio.playSelectObject(selectedBodyObj?.kind ?? 'planet');
      threeApiRef.current?.prioritizeBody(targetId);
      if (selectedBodyObj) {
        threeApiRef.current?.triggerToolIndicator({
          kind: 'inspect',
          x: selectedBodyObj.x,
          y: selectedBodyObj.y,
          z: selectedBodyObj.z,
          radius: selectedBodyObj.radius,
          color: selectedBodyObj.glowColor || selectedBodyObj.color,
          coordSpace: 'physics',
          bodyId: selectedBodyObj.id,
        });
      }
      if (autoFocus) {
        applyObservationMode('inspect');
        threeApiRef.current?.focusBody(targetId);
      } else {
        applyObservationMode('inspect');
      }
      window.requestAnimationFrame(() => {
        if (seq !== clickSeqRef.current) return;
        startTransition(() => {
          if (seq !== clickSeqRef.current) return;
          if (isMobileUiRef.current) {
            setMobileMenuOpen(false);
            setViewMenuOpen(false);
            setRocketPanelOpen(false);
            setShowChart(false);
            setMobileCollidePopoverOpen(false);
            setMobileInspectorCollapsed(false);
          } else {
            setMobileInspectorCollapsed(false);
          }
          setSelectedId(targetId);
          refreshInspector(targetId);
          if (rocketTargetCandidate) {
            setRocketTargetId(targetId);
          }
        });
      });
    },
    [applyObservationMode, refreshInspector],
  );

  // Switch between Universe Sandbox presets OR perform full reset
  const loadPresetScenario = useCallback(
    (presetId: PresetScenarioId, focusBodyName?: string, isFullReset = false) => {
      if (isFullReset) {
        spaceAudio.playReset();
      } else {
        spaceAudio.playPresetSelect('scenario');
      }
      const scenario = createPresetScenario(presetId);
      setActivePreset(presetId);
      activePresetRef.current = presetId;
      bodiesRef.current = scenario.bodies;
      beltObjectsRef.current = scenario.beltObjects;
      cometsRef.current = scenario.comets;
      orbitGuideRadiiRef.current = scenario.orbitGuideRadii;
      auWorldUnitsRef.current = scenario.auWorldUnits;
      particlesRef.current = [];
      shockwavesRef.current = [];
      simYearsRef.current = 0;
      chartSamplesRef.current = [];
      bodyBoresRef.current.clear();
      splitCutProfilesRef.current.clear();
      splitCutProfilesByNormalRef.current.clear();
      historyRef.current = [captureBoresForSnapshot(createSnapshot(scenario.bodies, [], [], 0))];
      historyCursorRef.current = 0;
      cameraFollowIdRef.current = null;
      setFollowingBodyId(null);
      applyObservationMode('overview');
      surfaceViewIdRef.current = null;
      pendingActionRef.current = null;
      pointerActionRef.current = null;
      pendingActionEventsRef.current.length = 0;
      setSurfaceViewActive(false);
      shakeIntensityRef.current = 0;
      spawnCounterRef.current = {
        planet: 1,
        moon: 1,
        asteroid: 1,
        star: 1,
        blackhole: 1,
        rocket: 1,
        meteor: 1,
        collidePlanet: 1,
      };

      setMobileMenuOpen(false);
      setViewMenuOpen(false);
      setRocketPanelOpen(false);
      setPredictedImpactName(null);
      setLastRocketHitReport(null);
      aimMarkerDismissedRef.current = false;
      setRocketVariant('explorer');
      setShowChart(false);
      setMobileCollidePopoverOpen(false);
      setMobileInspectorCollapsed(false);
      setActionSidePanelCollapsed(false);
      setActionHiddenInspector(false);
      setActionCameraLocked(false);
      setActionSummary(null);
      setSearchQuery('');
      setSearchFocused(false);

      setActiveTool('select');
      setToolPowerLevel('medium');
      setShowOrbitLines(true);
      setShowLabels(true);
      setShowTrails(false);
      setColorMode('normal');
      setCollisionsEnabled(true);
      setCollisionMode('merge');
      setCollideFirstId(null);
      setLastCollisionEnergyJ(null);
      setIsRewinding(false);
      setIsPlaying(true);
      setGravityMultiplier(1);
      setTimeScale(1);
      setSimYearsDisplay(0);
      setHistoryMeta({length: 1, index: 0});

      const defaultOrigin =
        scenario.bodies.find((b) => b.kind === 'planet')?.id ??
        scenario.bodies[0]?.id ??
        '';
      setCollideTargetId(
        scenario.bodies.find((b) => b.id === 'earth')?.id ?? defaultOrigin,
      );

      threeApiRef.current?.fullSceneReset();
      threeApiRef.current?.rebuildOrbitGuides();
      threeApiRef.current?.rebuildCometVisuals();
      threeApiRef.current?.syncBodiesImmediately();
      threeApiRef.current?.syncHabitableZone();

      let targetFocusBody: CelestialBody | undefined;
      if (focusBodyName) {
        const q = focusBodyName.toLowerCase();
        targetFocusBody = scenario.bodies.find((b) =>
          b.name.toLowerCase().includes(q),
        );
      } else if (!isFullReset && scenario.initialFocusId && presetId !== 'solar') {
        targetFocusBody = scenario.bodies.find(
          (b) => b.id === scenario.initialFocusId,
        );
      }

      if (targetFocusBody) {
        threeApiRef.current?.prioritizeBody(targetFocusBody.id);
        setSelectedId(targetFocusBody.id);
        simStateRef.current.selectedId = targetFocusBody.id;
        refreshInspector(targetFocusBody.id);
        if (presetId === 'earth-mars-collision') {
          applyObservationMode('overview');
          threeApiRef.current?.resetCamera(scenario.initialCamPos);
        } else if (focusBodyName) {
          applyObservationMode('inspect');
          threeApiRef.current?.focusBody(targetFocusBody.id);
        } else {
          applyObservationMode('overview');
          threeApiRef.current?.resetCamera(scenario.initialCamPos);
        }
      } else {
        setSelectedId(null);
        simStateRef.current.selectedId = null;
        setInspectorData(null);
        applyObservationMode('overview');
        if (presetId === 'solar') {
          threeApiRef.current?.focusEarthFirst(false);
        } else {
          threeApiRef.current?.resetCamera(scenario.initialCamPos);
        }
      }

      showToast(isFullReset ? 'Simulasi direset total ke kondisi awal!' : scenario.toast);
    },
    [applyObservationMode, refreshInspector, showToast],
  );

  // Initial deep search focus if mounted directly into a specific planet/system
  useEffect(() => {
    if (!initialSearchFocusName) return;
    const q = initialSearchFocusName.toLowerCase();
    const match = bodiesRef.current.find((b) =>
      b.name.toLowerCase().includes(q),
    );
    if (match) {
      setSelectedId(match.id);
      applyObservationMode('inspect');
      refreshInspector(match.id);
      const t = window.setTimeout(() => {
        threeApiRef.current?.focusBody(match.id);
      }, 120);
      return () => window.clearTimeout(t);
    }
  }, [applyObservationMode, initialSearchFocusName, refreshInspector]);

  // Spawn helper on 3D orbital plane (y = 0)
  const spawnBodyAt3D = useCallback(
    (wx: number, wz: number, subType: AddBodySubType) => {
      if (
        historyCursorRef.current >= 0 &&
        historyCursorRef.current < historyRef.current.length - 1
      ) {
        historyRef.current = historyRef.current.slice(
          0,
          historyCursorRef.current + 1,
        );
      }

      const bodies = bodiesRef.current;
      const gMult = Math.max(0, simStateRef.current.gravityMultiplier);
      const isZeroVel = simStateRef.current.spawnVelocityMode === 'zero';
      const dominant =
        bodies.reduce<CelestialBody | null>(
          (best, b) => (!best || b.mass > best.mass ? b : best),
          null,
        ) ?? null;

      // Check closest existing non-rocket body so Diam (v=0) placed near a planet falls straight into it
      let nearestNeighbor: CelestialBody | null = null;
      let nearestDist = Infinity;
      for (const b of bodies) {
        if (b.kind === 'rocket') continue;
        const d = Math.hypot(wx - b.x, wz - b.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearestNeighbor = b;
        }
      }

      const dx = dominant ? wx - dominant.x : wx;
      const dz = dominant ? wz - dominant.z : wz;
      const dist = Math.max(24, Math.hypot(dx, dz));
      const distSq = dist * dist;
      const orbitalSpeed = dominant
        ? Math.sqrt(
            (G_CONST * gMult * dominant.mass * distSq) /
              Math.pow(distSq + SOFTENING_SQ, 1.5),
          )
        : 0;
      const tx = -dz / dist;
      const tz = dx / dist;

      // Co-moving zero relative velocity if placed near an orbiting neighbor, else pure (0,0,0)
      const zeroVx =
        nearestNeighbor && nearestDist < Math.max(95, nearestNeighbor.radius * 9)
          ? nearestNeighbor.vx
          : 0;
      const zeroVz =
        nearestNeighbor && nearestDist < Math.max(95, nearestNeighbor.radius * 9)
          ? nearestNeighbor.vz
          : 0;

      let newBody: CelestialBody;

      if (subType === 'moon') {
        const moonSpec =
          MOON_PRESETS.find((m) => m.id === simStateRef.current.moonPresetId) ??
          MOON_PRESETS[1];
        // Bind to nearest planet if clicked nearby, else fall back to dominant attractor
        let nearestPlanet: CelestialBody | null = null;
        let minPDist = Infinity;
        for (const p of bodies) {
          if (p.kind !== 'planet' && p.kind !== 'dwarf') continue;
          const d = Math.hypot(wx - p.x, wz - p.z);
          if (d < Math.max(70, p.radius * 12) && d < minPDist) {
            minPDist = d;
            nearestPlanet = p;
          }
        }
        const count = spawnCounterRef.current.moon++;
        if (nearestPlanet && !isZeroVel) {
          const relX = wx - nearestPlanet.x;
          const relZ = wz - nearestPlanet.z;
          const minClear = nearestPlanet.hasRings
            ? nearestPlanet.radius * 4.5 + 10
            : Math.max(nearestPlanet.radius * 6.0 + 8, nearestPlanet.radius + 26);
          const orbitR = Math.max(minClear, Math.hypot(relX, relZ));
          const ux = relX / Math.max(0.01, Math.hypot(relX, relZ));
          const uz = relZ / Math.max(0.01, Math.hypot(relX, relZ));
          const localGm = Math.max(380, orbitR * 24);
          const relSpd = Math.sqrt((localGm * Math.max(0.05, gMult)) / orbitR);
          newBody = {
            id: `custom-moon-${Date.now()}-${count}`,
            name: `${moonSpec.shortLabel} #${count}`,
            kind: 'moon',
            parentId: nearestPlanet.id,
            localGm,
            relX: ux * orbitR,
            relY: (Math.random() - 0.5) * 1.2,
            relZ: uz * orbitR,
            relVx: -uz * relSpd,
            relVy: 0,
            relVz: ux * relSpd,
            x: nearestPlanet.x + ux * orbitR,
            y: nearestPlanet.y,
            z: nearestPlanet.z + uz * orbitR,
            vx: nearestPlanet.vx - uz * relSpd,
            vy: nearestPlanet.vy,
            vz: nearestPlanet.vz + ux * relSpd,
            mass: moonSpec.massEarth,
            baseMass: moonSpec.massEarth,
            radius: moonSpec.radius,
            baseRadius: moonSpec.radius,
            diameterKm: moonSpec.diameterKm,
            baseDiameterKm: moonSpec.diameterKm,
            temperatureC: nearestPlanet.temperatureC,
            baseTemperatureC: nearestPlanet.temperatureC,
            gravityMs2: moonSpec.gravityMs2,
            baseGravityMs2: moonSpec.gravityMs2,
            rotationPeriodHours: 320,
            rotationRate: 1.0,
            color: moonSpec.color,
            glowColor: moonSpec.glowColor,
            textureKind: 'moon',
            axialTiltRad: 0.06,
            trail: [],
            userPerturbed: true,
            hp: 100,
            maxHp: 100,
          };
          showToast(`${newBody.name} (${moonSpec.massEarth} M⊕) mengorbit ${nearestPlanet.name}`);
        } else {
          newBody = {
            id: `custom-moon-free-${Date.now()}-${count}`,
            name: `${moonSpec.shortLabel} #${count}`,
            kind: 'moon',
            x: wx,
            y: 0,
            z: wz,
            vx: isZeroVel ? zeroVx : (dominant?.vx ?? 0) + tx * orbitalSpeed,
            vy: 0,
            vz: isZeroVel ? zeroVz : (dominant?.vz ?? 0) + tz * orbitalSpeed,
            mass: moonSpec.massEarth,
            baseMass: moonSpec.massEarth,
            radius: moonSpec.radius,
            baseRadius: moonSpec.radius,
            diameterKm: moonSpec.diameterKm,
            baseDiameterKm: moonSpec.diameterKm,
            temperatureC: -80,
            baseTemperatureC: -80,
            gravityMs2: moonSpec.gravityMs2,
            baseGravityMs2: moonSpec.gravityMs2,
            rotationPeriodHours: 240,
            rotationRate: 1.0,
            color: moonSpec.color,
            glowColor: moonSpec.glowColor,
            textureKind: 'moon',
            axialTiltRad: 0.06,
            trail: [],
            userPerturbed: true,
            hp: 100,
            maxHp: 100,
          };
          showToast(
            isZeroVel
              ? `${newBody.name} diletakkan diam (v = 0) — ditarik gravitasi Newton!`
              : `${newBody.name} (${moonSpec.massEarth} M⊕) ditambahkan ke orbit`,
          );
        }
      } else if (subType === 'gas_planet') {
        const count = spawnCounterRef.current.planet++;
        const gasSpec =
          GAS_PLANET_PRESETS.find((g) => g.id === simStateRef.current.gasPresetId) ??
          GAS_PLANET_PRESETS[1];
        newBody = {
          id: `custom-gas-${Date.now()}-${count}`,
          name: `${gasSpec.shortLabel} #${count}`,
          kind: 'planet',
          x: wx,
          y: (Math.random() - 0.5) * 3,
          z: wz,
          vx: isZeroVel ? zeroVx : (dominant?.vx ?? 0) + tx * orbitalSpeed,
          vy: 0,
          vz: isZeroVel ? zeroVz : (dominant?.vz ?? 0) + tz * orbitalSpeed,
          mass: gasSpec.massEarth,
          baseMass: gasSpec.massEarth,
          radius: gasSpec.radius,
          baseRadius: gasSpec.radius,
          diameterKm: gasSpec.diameterKm,
          baseDiameterKm: gasSpec.diameterKm,
          temperatureC: gasSpec.temperatureC,
          baseTemperatureC: gasSpec.temperatureC,
          gravityMs2: gasSpec.gravityMs2,
          baseGravityMs2: gasSpec.gravityMs2,
          rotationPeriodHours: 10.4,
          rotationRate: 1.6,
          color: gasSpec.color,
          glowColor: gasSpec.glowColor,
          textureKind: gasSpec.textureKind,
          hasRings: Boolean(gasSpec.hasRings),
          axialTiltRad: 0.2,
          trail: [],
          userPerturbed: true,
          hp: 100,
          maxHp: 100,
          albedo: 0.5,
          pressureAtm: 1000,
        };
        showToast(
          isZeroVel
            ? `${newBody.name} diletakkan diam (v = 0) — ditarik gravitasi Newton!`
            : `${newBody.name} (${gasSpec.massEarth} M⊕) ditambahkan!`,
        );
      } else if (subType === 'rocky_planet') {
        const count = spawnCounterRef.current.planet++;
        const rockySpec =
          ROCKY_PLANET_PRESETS.find((r) => r.id === simStateRef.current.rockyPresetId) ??
          ROCKY_PLANET_PRESETS[1];
        const pal = CUSTOM_PALETTE[count % CUSTOM_PALETTE.length];
        const tempAtDist = Math.round(190 - dist * 0.8);
        newBody = {
          id: `custom-planet-${Date.now()}-${count}`,
          name: `${rockySpec.shortLabel} #${count}`,
          kind: 'planet',
          x: wx,
          y: (Math.random() - 0.5) * 3,
          z: wz,
          vx: isZeroVel ? zeroVx : (dominant?.vx ?? 0) + tx * orbitalSpeed,
          vy: 0,
          vz: isZeroVel ? zeroVz : (dominant?.vz ?? 0) + tz * orbitalSpeed,
          mass: rockySpec.massEarth,
          baseMass: rockySpec.massEarth,
          radius: rockySpec.radius,
          baseRadius: rockySpec.radius,
          diameterKm: rockySpec.diameterKm,
          baseDiameterKm: rockySpec.diameterKm,
          temperatureC: tempAtDist,
          baseTemperatureC: tempAtDist,
          gravityMs2: rockySpec.gravityMs2,
          baseGravityMs2: rockySpec.gravityMs2,
          rotationPeriodHours: 22.5,
          rotationRate: 1.0,
          color: count === 1 ? rockySpec.color : pal.color,
          glowColor: count === 1 ? rockySpec.glowColor : pal.glow,
          textureKind: rockySpec.textureKind,
          hasRings: false,
          axialTiltRad: 0.22,
          trail: [],
          userPerturbed: true,
          hp: 100,
          maxHp: 100,
          albedo: 0.3,
          pressureAtm: 1.0,
          hasCutaway: true,
        };
        showToast(
          isZeroVel
            ? `${newBody.name} diletakkan diam (v = 0) — ditarik gravitasi Newton!`
            : `${newBody.name} (${rockySpec.massEarth} M⊕) ditambahkan ke orbit 3D`,
        );
      } else if (subType === 'asteroid') {
        const count = spawnCounterRef.current.asteroid++;
        const astSpec =
          ASTEROID_PRESETS.find((a) => a.id === simStateRef.current.asteroidPresetId) ??
          ASTEROID_PRESETS[1];
        newBody = {
          id: `asteroid-${Date.now()}-${count}`,
          name: `${astSpec.shortLabel} #${count}`,
          kind: 'asteroid',
          x: wx,
          y: (Math.random() - 0.5) * 4,
          z: wz,
          vx: isZeroVel ? zeroVx : (dominant?.vx ?? 0) + tx * orbitalSpeed * 0.88,
          vy: 0,
          vz: isZeroVel ? zeroVz : (dominant?.vz ?? 0) + tz * orbitalSpeed * 0.88,
          mass: astSpec.massEarth,
          baseMass: astSpec.massEarth,
          radius: astSpec.radius,
          baseRadius: astSpec.radius,
          diameterKm: astSpec.diameterKm,
          baseDiameterKm: astSpec.diameterKm,
          temperatureC: astSpec.temperatureC,
          baseTemperatureC: astSpec.temperatureC,
          gravityMs2: astSpec.gravityMs2,
          baseGravityMs2: astSpec.gravityMs2,
          rotationPeriodHours: 7.4,
          rotationRate: 2.4,
          color: astSpec.color,
          glowColor: astSpec.glowColor,
          textureKind: 'rock',
          axialTiltRad: 0.4,
          trail: [],
          userPerturbed: true,
          hp: 100,
          maxHp: 100,
        };
        showToast(`${newBody.name} diluncurkan!`);
      } else if (subType === 'star') {
        const count = spawnCounterRef.current.star++;
        const starSpec =
          STAR_PRESETS.find((s) => s.id === simStateRef.current.starPresetId) ??
          STAR_PRESETS[1];
        // When placed close (<115 units) to another star, let them spiral/fall together & merge dramatically!
        const closeToStar =
          nearestNeighbor?.kind === 'sun' && nearestDist < 115;
        const starOrbitalFactor = isZeroVel
          ? 0
          : closeToStar
            ? 0.2
            : 0.72;
        newBody = {
          id: `custom-star-${Date.now()}-${count}`,
          name: `${starSpec.shortLabel} #${count}`,
          kind: 'sun',
          x: wx,
          y: 0,
          z: wz,
          vx: isZeroVel
            ? zeroVx
            : (dominant?.vx ?? 0) + tx * orbitalSpeed * starOrbitalFactor,
          vy: 0,
          vz: isZeroVel
            ? zeroVz
            : (dominant?.vz ?? 0) + tz * orbitalSpeed * starOrbitalFactor,
          mass: starSpec.massEarth,
          baseMass: starSpec.massEarth,
          radius: starSpec.radius,
          baseRadius: starSpec.radius,
          diameterKm: starSpec.diameterKm,
          baseDiameterKm: starSpec.diameterKm,
          temperatureC: starSpec.temperatureC,
          baseTemperatureC: starSpec.temperatureC,
          gravityMs2: starSpec.gravityMs2,
          baseGravityMs2: starSpec.gravityMs2,
          rotationPeriodHours: 520,
          rotationRate: 1.2,
          color: starSpec.color,
          glowColor: starSpec.glowColor,
          textureKind: 'sun',
          axialTiltRad: 0.08,
          trail: [],
          userPerturbed: true,
          albedo: 0,
          starTempK: starSpec.starTempK ?? 5778,
          starRadiusSolar: starSpec.starRadiusSolar ?? 1.0,
        };
        showToast(
          closeToStar || isZeroVel
            ? `${newBody.name} ditarik gravitasi bintang terdekat — bersiap merger!`
            : `${newBody.name} (${starSpec.badge}) menyala! Sistem kini berbintang majemuk!`,
        );
      } else {
        const count = spawnCounterRef.current.blackhole++;
        const bhSpec =
          BLACK_HOLE_PRESETS.find((bh) => bh.id === simStateRef.current.blackHolePresetId) ??
          BLACK_HOLE_PRESETS[1];
        const closeToBh =
          nearestNeighbor?.kind === 'blackhole' && nearestDist < 140;
        const bhSpeedMult = isZeroVel || closeToBh ? 0 : 0.08;
        newBody = {
          id: `blackhole-${Date.now()}-${count}`,
          name: `${bhSpec.shortLabel} #${count}`,
          kind: 'blackhole',
          x: wx,
          y: 0,
          z: wz,
          vx: tx * orbitalSpeed * bhSpeedMult,
          vy: 0,
          vz: tz * orbitalSpeed * bhSpeedMult,
          mass: bhSpec.massEarth,
          baseMass: bhSpec.massEarth,
          radius: bhSpec.radius,
          baseRadius: bhSpec.radius,
          diameterKm: bhSpec.diameterKm,
          baseDiameterKm: bhSpec.diameterKm,
          temperatureC: bhSpec.temperatureC,
          baseTemperatureC: bhSpec.temperatureC,
          gravityMs2: bhSpec.gravityMs2,
          baseGravityMs2: bhSpec.gravityMs2,
          rotationPeriodHours: 0.1,
          rotationRate: 4.0,
          color: bhSpec.color,
          glowColor: bhSpec.glowColor,
          textureKind: 'blackhole',
          axialTiltRad: 0.28,
          trail: [],
          userPerturbed: true,
          realMassSolar: bhSpec.realMassSolar,
          realMassSolarLabel: bhSpec.realMassSolarLabel,
          schwarzschildLabel: bhSpec.schwarzschildLabel,
          distanceEarthLabel: bhSpec.distanceEarthLabel,
          astronomicalDesc: bhSpec.astronomicalDesc,
          tintHotHex: bhSpec.tintHotHex,
          tintOuterHex: bhSpec.tintOuterHex,
          accretionIntensity: bhSpec.accretionIntensity,
        };
        showToast(`${newBody.name} (${bhSpec.badge}) aktif — menarik materi dengan gravitasi Newton!`);
      }

      bodies.push(newBody);
      setIsRewinding(false);
      if (isMobileUiRef.current) {
        setMobileMenuOpen(false);
        setViewMenuOpen(false);
        setRocketPanelOpen(false);
        setShowChart(false);
      }
      inspectorOpenRef.current = true;
      inspectorCollapsedRef.current = false;
      setMobileInspectorCollapsed(false);
      setSelectedId(newBody.id);
      refreshInspector(newBody.id);
      threeApiRef.current?.syncBodiesImmediately();
      if (newBody.kind === 'blackhole') {
        spaceAudio.playSpawnObject('blackhole', newBody, cameraObjRef.current);
        threeApiRef.current?.triggerToolIndicator({
          kind: 'bh_spawn',
          x: newBody.x,
          y: newBody.y,
          z: newBody.z,
          radius: newBody.radius,
          color: newBody.tintHotHex ?? '#a855f7',
          coordSpace: 'physics',
          bodyId: newBody.id,
        });
      } else {
        spaceAudio.playSpawnObject(newBody.kind, newBody, cameraObjRef.current);
        threeApiRef.current?.triggerToolIndicator({
          kind: 'add_body',
          x: newBody.x,
          y: newBody.y,
          z: newBody.z,
          radius: newBody.radius,
          color: newBody.glowColor || newBody.color,
          coordSpace: 'physics',
          bodyId: newBody.id,
        });
      }
    },
    [refreshInspector, showToast],
  );

  // Add moon directly orbiting a selected planet
  const handleAddMoonToSelected = useCallback(() => {
    const curSelectedId = simStateRef.current.selectedId;
    if (!curSelectedId) return;
    const parent = bodiesRef.current.find((b) => b.id === curSelectedId);
    if (!parent || (parent.kind !== 'planet' && parent.kind !== 'dwarf')) return;
    const count = spawnCounterRef.current.moon++;
    const minRingClear = parent.hasRings ? parent.radius * 4.5 : parent.radius * 5.8;
    const orbitR = Math.max(parent.radius + 26, minRingClear + 8 + (count % 4) * 9);
    const angle = Math.random() * Math.PI * 2;
    const gMult = Math.max(0.05, simStateRef.current.gravityMultiplier);
    const localGm = Math.max(380, orbitR * 24);
    const speed = Math.sqrt((localGm * gMult) / orbitR);
    const relX = Math.cos(angle) * orbitR;
    const relZ = Math.sin(angle) * orbitR;
    const relVx = -Math.sin(angle) * speed;
    const relVz = Math.cos(angle) * speed;

    const moon: CelestialBody = {
      id: `moon-add-${Date.now()}-${count}`,
      name: `Bulan ${parent.name} #${count}`,
      kind: 'moon',
      parentId: parent.id,
      localGm,
      relX,
      relY: (Math.random() - 0.5) * 0.8,
      relZ,
      relVx,
      relVy: 0,
      relVz,
      x: parent.x + relX,
      y: parent.y,
      z: parent.z + relZ,
      vx: parent.vx + relVx,
      vy: parent.vy,
      vz: parent.vz + relVz,
      mass: 0.012,
      baseMass: 0.012,
      radius: Math.max(0.9, Math.min(2.2, parent.radius * 0.28)),
      baseRadius: Math.max(0.9, Math.min(2.2, parent.radius * 0.28)),
      diameterKm: 3400,
      baseDiameterKm: 3400,
      temperatureC: parent.temperatureC,
      baseTemperatureC: parent.temperatureC,
      gravityMs2: 1.6,
      baseGravityMs2: 1.6,
      rotationPeriodHours: 240,
      rotationRate: 1.0,
      color: '#9e9b95',
      glowColor: '#b8b4ac',
      textureKind: 'moon',
      axialTiltRad: 0.05,
      trail: [],
      userPerturbed: false,
      hp: 100,
      maxHp: 100,
    };

    bodiesRef.current.push(moon);
    threeApiRef.current?.syncBodiesImmediately();
    threeApiRef.current?.triggerToolIndicator({
      kind: 'add_moon',
      x: moon.x,
      y: moon.y,
      z: moon.z,
      radius: moon.radius,
      color: '#cbd5e1',
      coordSpace: 'physics',
      bodyId: moon.id,
    });
    spaceAudio.playAddMoon();
    showToast(`${moon.name} mulai mengorbit ${parent.name}!`);
  }, [showToast]);

  const handleLaunchRocket = useCallback(
    (
      mode: 'custom' | 'planet_orbit' | 'tap_target' = 'tap_target',
      tapTarget?: {
        bodyId?: string;
        point: {x: number; y: number; z: number};
        pointCoordSpace?: InteractionCoordSpace;
      },
    ) => {
      const bodies = bodiesRef.current;
      const count = spawnCounterRef.current.rocket++;
      const variantLabel =
        rocketVariant === 'nuclear'
          ? 'Roket Nuklir'
          : rocketVariant === 'small_destroyer'
            ? 'Roket Penghancur'
            : 'Roket Penjelajah';

      if (mode === 'planet_orbit') {
        const origin =
          (simStateRef.current.selectedId
            ? bodies.find((b) => b.id === simStateRef.current.selectedId)
            : undefined) ??
          bodies.find((b) => b.id === rocketTargetId) ??
          bodies.find((b) => b.kind === 'planet') ??
          bodies[0];
        if (!origin || origin.kind === 'sun' || origin.kind === 'blackhole') return;

        const orbitDist = origin.radius + 7.5;
        const localGm = origin.kind === 'planet' ? 165 : 85;
        const relSpd = Math.sqrt(localGm / orbitDist);
        const rocket: CelestialBody = {
          id: `rocket-${Date.now()}-${count}`,
          name: `${variantLabel} #${count}`,
          kind: 'rocket',
          rocketVariant: 'explorer',
          parentId: origin.id,
          localGm,
          relX: orbitDist,
          relY: 0.4,
          relZ: 0,
          relVx: 0,
          relVy: 0.25,
          relVz: relSpd,
          x: origin.x + orbitDist,
          y: origin.y + 0.4,
          z: origin.z,
          vx: origin.vx,
          vy: origin.vy + 0.25,
          vz: origin.vz + relSpd,
          mass: 0.0002,
          baseMass: 0.0002,
          radius: 2.0,
          baseRadius: 2.0,
          diameterKm: 0.12,
          baseDiameterKm: 0.12,
          temperatureC: 22,
          baseTemperatureC: 22,
          gravityMs2: 0.001,
          baseGravityMs2: 0.001,
          rotationPeriodHours: 24,
          rotationRate: 1,
          color: '#38bdf8',
          glowColor: '#7dd3fc',
          textureKind: 'rocket',
          axialTiltRad: 0,
          trail: [],
          userPerturbed: true,
        };
        bodies.push(rocket);
        setIsRewinding(false);
        setIsPlaying(true);
        setMobileMenuOpen(false);
        setViewMenuOpen(false);
        setRocketPanelOpen(false);
        setShowChart(false);
        setActionHiddenInspector(false);
        setActionCameraLocked(false);
        setSelectedId(rocket.id);
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
        cameraFollowIdRef.current = rocket.id;
        setFollowingBodyId(rocket.id);
        applyObservationMode('inspect');
        setActionSidePanelCollapsed(false);
        refreshInspector(rocket.id);
        threeApiRef.current?.syncBodiesImmediately();
        threeApiRef.current?.triggerToolIndicator({
          kind: 'orbit_insert',
          x: rocket.x,
          y: rocket.y,
          z: rocket.z,
          radius: rocket.radius,
          color: '#38bdf8',
          coordSpace: 'physics',
          bodyId: rocket.id,
        });
        showToast(`${rocket.name} memasuki orbit ${origin.name}!`);
        return;
      }

      // Tap-to-Target launch from camera/screen-edge directly toward tapped body OR tapped 3D point
      const resolvedBody = tapTarget
        ? tapTarget.bodyId
          ? bodies.find((b) => b.id === tapTarget.bodyId && b.kind !== 'rocket')
          : undefined
        : simStateRef.current.selectedId
          ? bodies.find(
              (b) => b.id === simStateRef.current.selectedId && b.kind !== 'rocket',
            )
          : undefined;

      const primaryStar = bodies.find((b) => b.kind === 'sun');
      const presetId = activePresetRef.current;
      const bodyMap = interactionBodyMapRef.current;
      const needParentMap =
        ENABLE_HYBRID_RADIAL_VISUAL_POSITION &&
        isHybridVisualMappingActive(presetId) &&
        Boolean(resolvedBody?.parentId);
      if (needParentMap) {
        bodyMap.clear();
        for (let i = 0; i < bodies.length; i++) {
          bodyMap.set(bodies[i].id, bodies[i]);
        }
      }
      const rocketBodyCtx: BodyVisualPositionContext = {
        presetId,
        primaryStar,
        bodyById: bodyMap,
        enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
      };
      const rocketBoundaryCtx: InteractionVisualToPhysicsContext = {
        presetId,
        primaryStar,
        bodyById: bodyMap,
        enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
        sourceCoordSpace: tapTarget?.pointCoordSpace ?? 'physics',
      };

      const resolvedVisR = resolvedBody
        ? threeApiRef.current?.getBodyVisualRadius(resolvedBody) ?? resolvedBody.radius
        : 2;

      const resolvedBodyVisPos = resolvedBody
        ? resolveBodyVisualPosition(resolvedBody, rocketBodyCtx, {x: 0, y: 0, z: 0})
        : undefined;

      const rawTapPt = tapTarget?.point ?? (resolvedBody
        ? {x: resolvedBody.x, y: resolvedBody.y, z: resolvedBody.z}
        : {x: 0, y: 0, z: 0});

      const visualEdgeTarget =
        tapTarget?.pointCoordSpace === 'visual'
          ? rawTapPt
          : resolvedBodyVisPos ??
            (isSecondaryRadialVisualMappingActive(rocketBoundaryCtx) && primaryStar
              ? mapPhysicsPosToVisual(rawTapPt, primaryStar, presetId)
              : rawTapPt);

      const edgeOrigin =
        threeApiRef.current?.getScreenEdgeLaunchOrigin(
          visualEdgeTarget,
          resolvedVisR,
        ) ?? {
          x: visualEdgeTarget.x - 30,
          y: visualEdgeTarget.y + 12,
          z: visualEdgeTarget.z + 36,
        };

      let destPt: Vec3Point = {x: rawTapPt.x, y: rawTapPt.y, z: rawTapPt.z};
      let localOffset: {x: number; y: number; z: number} | undefined;
      if (resolvedBody) {
        const localOffOut = {x: 0, y: 0, z: 0};
        if (tapTarget?.pointCoordSpace === 'visual' && resolvedBodyVisPos) {
          resolveSurfaceTargetToPhysics(
            resolvedBody,
            resolvedBodyVisPos,
            rawTapPt,
            resolvedVisR,
            destPt,
            localOffOut,
            edgeOrigin,
          );
        } else {
          resolveSurfaceTargetToPhysics(
            resolvedBody,
            resolvedBody,
            rawTapPt,
            resolvedVisR,
            destPt,
            localOffOut,
            resolvedBodyVisPos
              ? {
                  x: resolvedBody.x + (edgeOrigin.x - resolvedBodyVisPos.x),
                  y: resolvedBody.y + (edgeOrigin.y - resolvedBodyVisPos.y),
                  z: resolvedBody.z + (edgeOrigin.z - resolvedBodyVisPos.z),
                }
              : edgeOrigin,
          );
        }
        localOffset = localOffOut;
      } else if (tapTarget?.pointCoordSpace === 'visual') {
        resolveVisualPointToPhysics(rawTapPt, rocketBoundaryCtx, destPt);
      }

      const physLaunchOrigin = resolveRocketPhysicalLaunchOrigin(
        edgeOrigin,
        rocketBoundaryCtx,
      );

      const dx = destPt.x - physLaunchOrigin.x;
      const dy = destPt.y - physLaunchOrigin.y;
      const dz = destPt.z - physLaunchOrigin.z;
      const dist = Math.max(1, Math.hypot(dx, dy, dz));
      // Real-time flight duration scaled by distance (1.65s..3.8s) so rocket always visibly flies
      const flightDurationSec = Math.min(
        3.8,
        Math.max(1.65, 1.55 + Math.log10(Math.max(10, dist) / 12) * 1.15),
      );
      const visualSpeed = dist / flightDurationSec;

      const vx = (dx / dist) * visualSpeed + (resolvedBody ? resolvedBody.vx * 0.2 : 0);
      const vy = (dy / dist) * visualSpeed + (resolvedBody ? resolvedBody.vy * 0.2 : 0);
      const vz = (dz / dist) * visualSpeed + (resolvedBody ? resolvedBody.vz * 0.2 : 0);

      const rocketRadius =
        rocketVariant === 'nuclear'
          ? 0.34
          : rocketVariant === 'small_destroyer'
            ? 0.28
            : 0.22;

      const rocket: CelestialBody = {
        id: `rocket-${Date.now()}-${count}`,
        name: `${variantLabel} #${count}`,
        kind: 'rocket',
        rocketVariant,
        x: physLaunchOrigin.x,
        y: physLaunchOrigin.y,
        z: physLaunchOrigin.z,
        vx,
        vy,
        vz,
        mass: 0.0002,
        baseMass: 0.0002,
        radius: rocketRadius,
        baseRadius: rocketRadius,
        diameterKm: 0.12,
        baseDiameterKm: 0.12,
        temperatureC: 22,
        baseTemperatureC: 22,
        gravityMs2: 0.001,
        baseGravityMs2: 0.001,
        rotationPeriodHours: 24,
        rotationRate: 1,
        color:
          rocketVariant === 'nuclear'
            ? '#fbbf24'
            : rocketVariant === 'small_destroyer'
              ? '#fb923c'
              : '#7dd3fc',
        glowColor:
          rocketVariant === 'nuclear'
            ? '#facc15'
            : rocketVariant === 'small_destroyer'
              ? '#f97316'
              : '#38bdf8',
        textureKind: 'rocket',
        axialTiltRad: 0,
        trail: [],
        userPerturbed: true,
        rocketTargetBodyId: resolvedBody?.id,
        rocketTargetPoint: resolvedBody ? undefined : destPt,
        rocketTargetLocalOffset: localOffset,
        rocketFlightDurationSec: flightDurationSec,
        rocketFlightElapsedSec: 0,
        rocketPrevTargetPos: resolvedBody
          ? {x: resolvedBody.x, y: resolvedBody.y, z: resolvedBody.z}
          : undefined,
        rocketSpeedSim: visualSpeed,
      };

      bodies.push(rocket);
      spaceAudio.playRocketLaunch(rocketVariant);

      // Variant-specific muzzle ignition sparks & exhaust at launch point
      const launchIdentity = getRocketVisualIdentity(rocketVariant, false);
      const ignitionCount =
        rocketVariant === 'nuclear' ? 18 : rocketVariant === 'small_destroyer' ? 12 : 8;
      const ignitionLifeBase =
        rocketVariant === 'nuclear' ? 0.72 : rocketVariant === 'small_destroyer' ? 0.48 : 0.34;
      const ignitionSpread =
        rocketVariant === 'nuclear' ? 4.6 : rocketVariant === 'small_destroyer' ? 3.2 : 1.6;
      for (let s = 0; s < ignitionCount && particlesRef.current.length < MAX_PARTICLES; s++) {
        const isDust = launchIdentity.includeDustWake && s % 4 === 3;
        const muzzleSpark: DebrisParticle = {
          x: physLaunchOrigin.x,
          y: physLaunchOrigin.y,
          z: physLaunchOrigin.z,
          vx: (dx / dist) * (visualSpeed * 0.22) + (Math.random() - 0.5) * ignitionSpread,
          vy: (dy / dist) * (visualSpeed * 0.22) + (Math.random() - 0.5) * ignitionSpread,
          vz: (dz / dist) * (visualSpeed * 0.22) + (Math.random() - 0.5) * ignitionSpread,
          size: isDust
            ? launchIdentity.exhaustSize * 1.6
            : launchIdentity.exhaustSize * (0.9 + Math.random() * 0.75),
          life: ignitionLifeBase + Math.random() * 0.28,
          maxLife: ignitionLifeBase + 0.28,
          decayRate: rocketVariant === 'explorer' ? 1.55 : 1.15,
          color: isDust
            ? '#cbd5e1'
            : s % 3 === 0
              ? launchIdentity.coreColorHex
              : launchIdentity.exhaustParticleColor,
        };
        particleVisualMetadataMap.set(
          muzzleSpark,
          isDust
            ? PARTICLE_META_ROCKET_DUST
            : s % 3 === 0
              ? {
                  coordSpace: 'unmapped-rocket',
                  profile: 'spark',
                  coolColor: launchIdentity.exhaustCoolColor,
                }
              : {
                  coordSpace: 'unmapped-rocket',
                  profile: 'plasma',
                  coolColor: launchIdentity.exhaustCoolColor,
                },
        );
        particlesRef.current.push(muzzleSpark);
      }

      // Immediately hide crosshair & aiming line once rocket fires
      aimMarkerDismissedRef.current = true;
      threeApiRef.current?.clearAimHover();

      setIsRewinding(false);
      setIsPlaying(true);
      setMobileMenuOpen(false);
      setViewMenuOpen(false);
      setShowChart(false);
      surfaceViewIdRef.current = null;
      setSurfaceViewActive(false);

      // Auto-collapse side panel while aiming/launching so screen stays completely clear
      setActionSidePanelCollapsed(true);

      if (resolvedBody) {
        pendingActionRef.current = {
          actionLabel: variantLabel,
          targetId: resolvedBody.id,
          actorId: rocket.id,
          before: captureActionSnapshot(resolvedBody, auWorldUnitsRef.current),
          startedAt: performance.now(),
        };
        setSelectedId(resolvedBody.id);
        simStateRef.current.selectedId = resolvedBody.id;
        setRocketTargetId(resolvedBody.id);
        setActionHiddenInspector(true);
        setActionCameraLocked(true);
        cameraFollowIdRef.current = resolvedBody.id;
        setFollowingBodyId(resolvedBody.id);
        applyObservationMode('inspect');
        threeApiRef.current?.syncBodiesImmediately();
        showToast(`${rocket.name} meluncur ke ${resolvedBody.name}!`);
      } else {
        cameraFollowIdRef.current = rocket.id;
        setFollowingBodyId(rocket.id);
        applyObservationMode('inspect');
        threeApiRef.current?.syncBodiesImmediately();
        showToast(`${rocket.name} meluncur ke titik sasaran!`);
      }
    },
    [applyObservationMode, refreshInspector, rocketTargetId, rocketVariant, showToast],
  );

  const handleLaunchMeteorImpact = useCallback(
    (overrideTargetId?: string, overridePoint?: {x: number; y: number; z: number}) => {
      const bodies = bodiesRef.current;
      const preferredId =
        overrideTargetId ?? simStateRef.current.selectedId ?? collideTargetId;
      const target =
        (!overridePoint || overrideTargetId
          ? bodies.find((b) => b.id === preferredId && b.kind !== 'rocket')
          : undefined) ??
        (overridePoint
          ? undefined
          : bodies.find((b) => b.id === 'earth') ??
            bodies.find((b) => b.kind === 'planet') ??
            bodies[0]);

      if (!target && !overridePoint) return;

      const targetPos = target
        ? {x: target.x, y: target.y, z: target.z}
        : overridePoint!;
      const beforeSnap = target
        ? captureActionSnapshot(target, auWorldUnitsRef.current)
        : null;

      historyRef.current.push(
        captureBoresForSnapshot(
          createSnapshot(
            bodies,
            particlesRef.current,
            shockwavesRef.current,
            simYearsRef.current,
          ),
        ),
      );
      if (historyRef.current.length > MAX_SNAPSHOTS) historyRef.current.shift();
      historyCursorRef.current = historyRef.current.length - 1;

      const profile = computeMeteorProfile(meteorKind, meteorSize);
      const closingSpeed = getImpactSpeedSim(collideSpeedPreset);
      const speedPad =
        collideSpeedPreset === 'fast' ? 72 : collideSpeedPreset === 'medium' ? 52 : 34;
      const spawnDist = Math.max(60, (target?.radius ?? 5) * 5.2 + speedPad);

      const sun = bodies.find((b) => b.kind === 'sun');
      const rx = sun ? targetPos.x - sun.x : targetPos.x;
      const rz = sun ? targetPos.z - sun.z : targetPos.z;
      const rLen = Math.max(1, Math.hypot(rx, rz));
      const outX = rx / rLen;
      const outZ = rz / rLen;
      const tanX = -outZ;
      const tanZ = outX;
      const spread = (Math.random() - 0.5) * 0.55;
      const dir = {
        x: outX * 0.62 + tanX * (0.76 + spread),
        y: 0.18 + Math.random() * 0.14,
        z: outZ * 0.62 + tanZ * (0.76 - spread),
      };

      const virtualTarget: CelestialBody =
        target ??
        ({
          id: 'space-pt',
          name: 'Titik Angkasa',
          kind: 'planet',
          x: targetPos.x,
          y: targetPos.y,
          z: targetPos.z,
          vx: 0,
          vy: 0,
          vz: 0,
          mass: 1,
          baseMass: 1,
          radius: 4,
          baseRadius: 4,
          diameterKm: 12000,
          baseDiameterKm: 12000,
          temperatureC: 0,
          baseTemperatureC: 0,
          gravityMs2: 9.8,
          baseGravityMs2: 9.8,
          rotationPeriodHours: 24,
          rotationRate: 1,
          color: '#ffffff',
          glowColor: '#ffffff',
          textureKind: 'rock',
          axialTiltRad: 0,
          trail: [],
        } as CelestialBody);

      const aimOffset =
        target && overridePoint
          ? {
              x: overridePoint.x - target.x,
              y: overridePoint.y - target.y,
              z: overridePoint.z - target.z,
            }
          : undefined;

      const launch = computeImpactorLaunchState(
        bodies,
        virtualTarget,
        dir,
        spawnDist,
        closingSpeed,
        simStateRef.current.gravityMultiplier,
        aimOffset,
      );

      const count = spawnCounterRef.current.meteor++;
      const meteor: CelestialBody = {
        id: `meteor-${Date.now()}-${count}`,
        name: `${profile.label} #${count}`,
        kind: 'asteroid',
        x: launch.x,
        y: launch.y,
        z: launch.z,
        vx: launch.vx,
        vy: launch.vy,
        vz: launch.vz,
        mass: profile.massEarth,
        baseMass: profile.massEarth,
        radius: profile.radius,
        baseRadius: profile.radius,
        diameterKm: profile.diameterKm,
        baseDiameterKm: profile.diameterKm,
        temperatureC: profile.temperatureC,
        baseTemperatureC: profile.temperatureC,
        gravityMs2: 0.45,
        baseGravityMs2: 0.45,
        rotationPeriodHours: 4.5,
        rotationRate: 2.8,
        color: profile.color,
        glowColor: profile.glowColor,
        textureKind: profile.textureKind,
        axialTiltRad: 0.35,
        trail: [],
        userPerturbed: true,
        hp: 100,
        maxHp: 100,
        isIncomingImpactor: true,
        meteorKind,
        meteorSize,
        impactTargetId: target?.id,
      };

      bodies.push(meteor);
      spaceAudio.playMeteorLaunch(meteorKind, meteorSize);
      setCollisionsEnabled(true);
      setIsRewinding(false);
      setIsPlaying(true);
      setMobileMenuOpen(false);
      setViewMenuOpen(false);
      setRocketPanelOpen(false);
      setShowChart(false);
      setMobileCollidePopoverOpen(false);
      surfaceViewIdRef.current = null;
      setSurfaceViewActive(false);

      setActionSidePanelCollapsed(true);
      if (target && beforeSnap) {
        pendingActionRef.current = {
          actionLabel: `Tabrak ${profile.label}`,
          targetId: target.id,
          actorId: meteor.id,
          before: beforeSnap,
          startedAt: performance.now(),
        };
        setSelectedId(target.id);
        simStateRef.current.selectedId = target.id;
        setCollideTargetId(target.id);
        setActionHiddenInspector(true);
        setActionCameraLocked(true);
        cameraFollowIdRef.current = target.id;
        setFollowingBodyId(target.id);
        applyObservationMode('inspect');
        threeApiRef.current?.syncBodiesImmediately();
        threeApiRef.current?.focusBody(
          target.id,
          Math.max(
            8.5,
            Math.min(13, (spawnDist * 0.14) / Math.max(1, target.radius) + 7.2),
          ),
        );

        const relVx = launch.vx - target.vx;
        const relVy = launch.vy - target.vy;
        const relVz = launch.vz - target.vz;
        const relSpeedSim = Math.hypot(relVx, relVy, relVz);
        const vRelMs =
          computeSimVelocityToKmS(relSpeedSim, auWorldUnitsRef.current) * 1000;
        const m1Kg = meteor.mass * 5.9722e24;
        const m2Kg = target.mass * 5.9722e24;
        const mRed = (m1Kg * m2Kg) / Math.max(1, m1Kg + m2Kg);
        const predE = 0.5 * mRed * vRelMs * vRelMs;
        setLastCollisionEnergyJ(predE);
        showToast(
          `${meteor.name} meluncur menuju ${target.name}! E ≈ ${formatSci(predE)} J`,
        );
      } else {
        threeApiRef.current?.syncBodiesImmediately();
        showToast(`${meteor.name} meluncur menuju titik sasaran!`);
      }
    },
    [applyObservationMode, collideSpeedPreset, collideTargetId, meteorKind, meteorSize, showToast],
  );

  const handleLaunchPlanetImpact = useCallback(
    (overrideTargetId?: string, overridePoint?: {x: number; y: number; z: number}) => {
      const bodies = bodiesRef.current;
      const preferredId =
        overrideTargetId ?? simStateRef.current.selectedId ?? collideTargetId;
      const target =
        (!overridePoint || overrideTargetId
          ? bodies.find((b) => b.id === preferredId && b.kind !== 'rocket')
          : undefined) ??
        (overridePoint
          ? undefined
          : bodies.find((b) => b.id === 'earth') ??
            bodies.find((b) => b.kind === 'planet') ??
            bodies[0]);
      if (!target && !overridePoint) return;

      const targetPos = target
        ? {x: target.x, y: target.y, z: target.z}
        : overridePoint!;
      const beforeSnap = target
        ? captureActionSnapshot(target, auWorldUnitsRef.current)
        : null;

      historyRef.current.push(
        captureBoresForSnapshot(
          createSnapshot(
            bodies,
            particlesRef.current,
            shockwavesRef.current,
            simYearsRef.current,
          ),
        ),
      );
      if (historyRef.current.length > MAX_SNAPSHOTS) historyRef.current.shift();
      historyCursorRef.current = historyRef.current.length - 1;

      const tmpl =
        collidePlanetChoice !== 'custom'
          ? PLANET_ATTACK_TEMPLATES.find((p) => p.id === collidePlanetChoice)
          : undefined;

      const count = spawnCounterRef.current.collidePlanet++;
      const clampedCustomMass = Math.max(0.05, Math.min(400, customPlanetMass));
      const isGasCustom = customPlanetStyle === 'gas';
      const isIceCustom = customPlanetStyle === 'ice_ring';

      const attackerName = tmpl
        ? `${tmpl.name} Penabrak #${count}`
        : isGasCustom
          ? `Raksasa Gas Kustom #${count}`
          : isIceCustom
            ? `Planet Es Bercincin #${count}`
            : `Planet Kustom #${count}`;
      const attackerMass = tmpl ? tmpl.mass : clampedCustomMass;
      const attackerRadius = tmpl
        ? tmpl.radius
        : isGasCustom
          ? Math.max(
              5.5,
              Math.min(13.5, 6.2 * Math.pow(Math.max(5, clampedCustomMass) / 15, 0.2)),
            )
          : Math.max(2.8, Math.min(10.5, 3.8 * Math.pow(clampedCustomMass, 1 / 3.4)));
      const attackerDiameterKm = tmpl
        ? tmpl.diameterKm
        : Math.round(attackerRadius * 2550);
      const attackerTempC = tmpl ? tmpl.temperatureC : isIceCustom ? -150 : 12;
      const attackerColor = tmpl
        ? tmpl.color
        : isGasCustom
          ? '#d8b482'
          : isIceCustom
            ? '#7dd3fc'
            : '#a78bfa';
      const attackerGlow = tmpl
        ? tmpl.glowColor
        : isGasCustom
          ? '#fde68a'
          : isIceCustom
            ? '#bae6fd'
            : '#c4b5fd';
      const attackerTex = tmpl
        ? tmpl.textureKind
        : isGasCustom
          ? 'jupiter'
          : isIceCustom
            ? 'ice'
            : 'custom';
      const attackerRings = tmpl ? Boolean(tmpl.hasRings) : isIceCustom;

      const closingSpeed = getImpactSpeedSim(collideSpeedPreset);
      const speedPad =
        collideSpeedPreset === 'fast' ? 78 : collideSpeedPreset === 'medium' ? 58 : 38;
      const spawnDist = Math.max(
        70,
        ((target?.radius ?? 5) + attackerRadius) * 5.2 + speedPad,
      );

      const sun = bodies.find((b) => b.kind === 'sun');
      const rx = sun ? targetPos.x - sun.x : targetPos.x;
      const rz = sun ? targetPos.z - sun.z : targetPos.z;
      const rLen = Math.max(1, Math.hypot(rx, rz));
      const outX = rx / rLen;
      const outZ = rz / rLen;
      const tanX = -outZ;
      const tanZ = outX;
      const spread = (Math.random() - 0.5) * 0.45;
      const dir = {
        x: outX * 0.65 + tanX * (0.74 + spread),
        y: 0.14 + Math.random() * 0.12,
        z: outZ * 0.65 + tanZ * (0.74 - spread),
      };

      const virtualTarget: CelestialBody =
        target ??
        ({
          id: 'space-pt',
          name: 'Titik Angkasa',
          kind: 'planet',
          x: targetPos.x,
          y: targetPos.y,
          z: targetPos.z,
          vx: 0,
          vy: 0,
          vz: 0,
          mass: 1,
          baseMass: 1,
          radius: 4,
          baseRadius: 4,
          diameterKm: 12000,
          baseDiameterKm: 12000,
          temperatureC: 0,
          baseTemperatureC: 0,
          gravityMs2: 9.8,
          baseGravityMs2: 9.8,
          rotationPeriodHours: 24,
          rotationRate: 1,
          color: '#ffffff',
          glowColor: '#ffffff',
          textureKind: 'rock',
          axialTiltRad: 0,
          trail: [],
        } as CelestialBody);

      const aimOffset =
        target && overridePoint
          ? {
              x: overridePoint.x - target.x,
              y: overridePoint.y - target.y,
              z: overridePoint.z - target.z,
            }
          : undefined;

      const launch = computeImpactorLaunchState(
        bodies,
        virtualTarget,
        dir,
        spawnDist,
        closingSpeed,
        simStateRef.current.gravityMultiplier,
        aimOffset,
      );

      const attacker: CelestialBody = {
        id: `impactor-planet-${Date.now()}-${count}`,
        name: attackerName,
        kind: tmpl?.kind ?? 'planet',
        x: launch.x,
        y: launch.y,
        z: launch.z,
        vx: launch.vx,
        vy: launch.vy,
        vz: launch.vz,
        mass: attackerMass,
        baseMass: attackerMass,
        radius: attackerRadius,
        baseRadius: attackerRadius,
        diameterKm: attackerDiameterKm,
        baseDiameterKm: attackerDiameterKm,
        temperatureC: attackerTempC,
        baseTemperatureC: attackerTempC,
        gravityMs2: tmpl?.gravityMs2 ?? 10.5,
        baseGravityMs2: tmpl?.gravityMs2 ?? 10.5,
        rotationPeriodHours: tmpl?.rotationPeriodHours ?? 22,
        rotationRate: 1.1,
        color: attackerColor,
        glowColor: attackerGlow,
        textureKind: attackerTex,
        hasRings: attackerRings,
        axialTiltRad: 0.22,
        trail: [],
        userPerturbed: true,
        hp: 100,
        maxHp: 100,
        albedo: tmpl?.albedo ?? 0.35,
        pressureAtm: 1.0,
        isIncomingImpactor: true,
        impactorCollisionMode: collisionMode,
        impactTargetId: target?.id,
      };

      bodies.push(attacker);
      spaceAudio.playLaunchPlanetImpact();
      setCollisionsEnabled(true);
      setIsRewinding(false);
      setIsPlaying(true);
      setMobileMenuOpen(false);
      setViewMenuOpen(false);
      setRocketPanelOpen(false);
      setShowChart(false);
      setMobileCollidePopoverOpen(false);
      surfaceViewIdRef.current = null;
      setSurfaceViewActive(false);

      setActionSidePanelCollapsed(true);
      if (target && beforeSnap) {
        pendingActionRef.current = {
          actionLabel: `Tabrak ${tmpl?.name ?? 'Planet'}`,
          targetId: target.id,
          actorId: attacker.id,
          before: beforeSnap,
          startedAt: performance.now(),
        };
        setSelectedId(target.id);
        simStateRef.current.selectedId = target.id;
        setCollideTargetId(target.id);
        setActionHiddenInspector(true);
        setActionCameraLocked(true);
        cameraFollowIdRef.current = target.id;
        setFollowingBodyId(target.id);
        applyObservationMode('inspect');
        threeApiRef.current?.syncBodiesImmediately();
        threeApiRef.current?.focusBody(
          target.id,
          Math.max(
            9.5,
            ((target.radius + attackerRadius) * 7.2) / Math.max(1, target.radius),
          ),
        );

        const relVx = launch.vx - target.vx;
        const relVy = launch.vy - target.vy;
        const relVz = launch.vz - target.vz;
        const relSpeedSim = Math.hypot(relVx, relVy, relVz);
        const vRelMs =
          computeSimVelocityToKmS(relSpeedSim, auWorldUnitsRef.current) * 1000;
        const m1Kg = attacker.mass * 5.9722e24;
        const m2Kg = target.mass * 5.9722e24;
        const mRed = (m1Kg * m2Kg) / Math.max(1, m1Kg + m2Kg);
        const predE = 0.5 * mRed * vRelMs * vRelMs;
        setLastCollisionEnergyJ(predE);
        showToast(
          `${attacker.name} diluncurkan (${collisionMode === 'merge' ? 'Gabung' : 'Mental'}) ke ${target.name}! E ≈ ${formatSci(predE)} J`,
        );
      } else {
        threeApiRef.current?.syncBodiesImmediately();
        showToast(`${attacker.name} diluncurkan menuju titik sasaran!`);
      }
    },
    [
      applyObservationMode,
      collidePlanetChoice,
      collideSpeedPreset,
      collideTargetId,
      collisionMode,
      customPlanetMass,
      customPlanetStyle,
      showToast,
    ],
  );

  const handleSkipToStarExplosion = useCallback(() => {
    historyRef.current.push(
      captureBoresForSnapshot(
        createSnapshot(
          bodiesRef.current,
          particlesRef.current,
          shockwavesRef.current,
          simYearsRef.current,
        ),
      ),
    );
    if (historyRef.current.length > MAX_SNAPSHOTS) historyRef.current.shift();
    historyCursorRef.current = historyRef.current.length - 1;

    const starBefore = bodiesRef.current.find((b) => b.kind === 'sun');
    const {explodedName} = triggerStarExplosion3D(
      bodiesRef.current,
      particlesRef.current,
      shockwavesRef.current,
    );
    const starAfter =
      (starBefore
        ? bodiesRef.current.find((b) => b.id === starBefore.id)
        : undefined) ?? bodiesRef.current.find((b) => b.kind === 'sun');
    const starX = starAfter?.x ?? starBefore?.x ?? 0;
    const starY = starAfter?.y ?? starBefore?.y ?? 0;
    const starZ = starAfter?.z ?? starBefore?.z ?? 0;
    const starRadius = starAfter?.radius ?? starBefore?.radius ?? 26;

    shakeIntensityRef.current = 2.6;
    pendingActionEventsRef.current.push({
      type: 'supernova_blast',
      x: starX,
      y: starY,
      z: starZ,
      radius: Math.max(24, starRadius * 1.45),
      color: '#fde047',
      intensity: 3.4,
      explodedName,
    });
    spaceAudio.playDestruction(
      'supernova',
      {x: starX, y: starY, z: starZ},
      cameraObjRef.current,
      1.4,
    );
    setIsRewinding(false);
    setIsPlaying(true);
    threeApiRef.current?.syncBodiesImmediately();
    const activeFollow = cameraFollowIdRef.current;
    if (activeFollow && !bodiesRef.current.some((b) => b.id === activeFollow)) {
      threeApiRef.current?.unfollowCamera();
    }
    const curSelectedId = simStateRef.current.selectedId;
    if (curSelectedId) refreshInspector(curSelectedId);
    showToast(`SUPERNOVA! ${explodedName} meledak dahsyat!`);
  }, [refreshInspector, showToast]);

  const handleReset = useCallback(() => {
    loadPresetScenario(activePreset, undefined, true);
  }, [activePreset, loadPresetScenario]);

  const handleScrubHistory = useCallback(
    (index: number) => {
      const hist = historyRef.current;
      if (hist.length === 0) return;
      const clamped = Math.max(0, Math.min(hist.length - 1, index));
      const rawSnap = hist[clamped];
      restoreBoresFromSnapshot(rawSnap);
      const snap = restoreSnapshot(rawSnap);
      bodiesRef.current = snap.bodies;
      particlesRef.current = snap.particles;
      shockwavesRef.current = snap.shockwaves;
      simYearsRef.current = snap.simYears;
      historyCursorRef.current = clamped;
      pendingActionEventsRef.current.length = 0;
      threeApiRef.current?.clearTransientVfxPools();

      setIsPlaying(false);
      setIsRewinding(false);
      setSimYearsDisplay(snap.simYears);
      setHistoryMeta({length: hist.length, index: clamped});
      threeApiRef.current?.syncBodiesImmediately();
      spaceAudio.playRewindStep(false);
      const curSelectedId = simStateRef.current.selectedId;
      if (curSelectedId) refreshInspector(curSelectedId);
    },
    [refreshInspector],
  );

  // Selected Planet Live Modification Handlers (read simStateRef.current.selectedId for reference stability)
  const handleChangeMassEarth = useCallback(
    (newMassEarth: number) => {
      const curSelectedId = simStateRef.current.selectedId;
      if (!curSelectedId) return;
      const b = bodiesRef.current.find((item) => item.id === curSelectedId);
      if (!b) return;
      const clampedMass = Math.max(0.0001, newMassEarth);
      const ratio = clampedMass / Math.max(0.0001, b.baseMass);
      b.mass = clampedMass;
      const scaleFactor = Math.max(0.45, Math.min(2.6, Math.pow(ratio, 1 / 3.4)));
      b.radius = Math.max(0.7, Math.min(36, b.baseRadius * scaleFactor));
      b.gravityMs2 = computeSurfaceGravity(b) * Math.max(0, simStateRef.current.gravityMultiplier);
      b.userPerturbed = true;
      spaceAudio.playSliderTick(Math.min(1, Math.log10(Math.max(0.01, clampedMass) * 100) / 5));
      refreshInspector(curSelectedId);
    },
    [refreshInspector],
  );

  const handleChangeRadiusKm = useCallback(
    (newRadiusKm: number) => {
      const curSelectedId = simStateRef.current.selectedId;
      if (!curSelectedId) return;
      const b = bodiesRef.current.find((item) => item.id === curSelectedId);
      if (!b) return;
      const clampedDiam = Math.max(100, newRadiusKm * 2);
      const ratio = clampedDiam / Math.max(100, b.baseDiameterKm);
      b.diameterKm = clampedDiam;
      b.radius = Math.max(0.7, Math.min(36, b.baseRadius * ratio));
      b.gravityMs2 = computeSurfaceGravity(b) * Math.max(0, simStateRef.current.gravityMultiplier);
      spaceAudio.playSliderTick(Math.min(1, Math.max(0, newRadiusKm / 75000)));
      refreshInspector(curSelectedId);
    },
    [refreshInspector],
  );

  const handleChangeTemperature = useCallback(
    (newTempC: number) => {
      const curSelectedId = simStateRef.current.selectedId;
      if (!curSelectedId) return;
      const b = bodiesRef.current.find((item) => item.id === curSelectedId);
      if (!b) return;
      b.temperatureC = newTempC;
      spaceAudio.playSliderTick(Math.min(1, Math.max(0, (newTempC + 270) / 2270)));
      refreshInspector(curSelectedId);
    },
    [refreshInspector],
  );

  const handleChangeRotationRate = useCallback(
    (newRate: number) => {
      const curSelectedId = simStateRef.current.selectedId;
      if (!curSelectedId) return;
      const b = bodiesRef.current.find((item) => item.id === curSelectedId);
      if (!b) return;
      b.rotationRate = newRate;
      spaceAudio.playSliderTick(Math.min(1, Math.max(0, newRate / 6)));
      refreshInspector(curSelectedId);
    },
    [refreshInspector],
  );

  const handleApplyOrbitVelocityScale = useCallback(
    (factor: number) => {
      const curSelectedId = simStateRef.current.selectedId;
      if (!curSelectedId) return;
      const bodies = bodiesRef.current;
      const b = bodies.find((item) => item.id === curSelectedId);
      if (!b || b.kind === 'sun') return;
      const gMult = Math.max(0.05, simStateRef.current.gravityMultiplier);

      if (b.parentId && b.localGm) {
        const rx = b.relX ?? 0;
        const ry = b.relY ?? 0;
        const rz = b.relZ ?? 0;
        const relDist = Math.max(1, Math.hypot(rx, ry, rz));
        const localCirc = Math.sqrt((b.localGm * gMult) / relDist);
        const curRelSpd = Math.hypot(b.relVx ?? 0, b.relVy ?? 0, b.relVz ?? 0);
        const targetLocal = localCirc * factor;
        if (curRelSpd > 0.001) {
          const ratio = targetLocal / curRelSpd;
          b.relVx = (b.relVx ?? 0) * ratio;
          b.relVy = (b.relVy ?? 0) * ratio;
          b.relVz = (b.relVz ?? 0) * ratio;
        }
        b.userPerturbed = true;
        refreshInspector(curSelectedId);
        return;
      }

      const sun = bodies.find((item) => item.kind === 'sun');
      const dx = sun ? b.x - sun.x : b.x;
      const dy = sun ? b.y - sun.y : b.y;
      const dz = sun ? b.z - sun.z : b.z;
      const dist = Math.max(10, Math.hypot(dx, dy, dz));
      const circularSpeed = Math.sqrt(
        (G_CONST * gMult * (sun ? sun.mass : SUN_MASS)) / dist,
      );

      const curSpeed = Math.hypot(b.vx, b.vy, b.vz);
      const targetSpeed = circularSpeed * factor;

      if (curSpeed > 0.001) {
        const ratio = targetSpeed / curSpeed;
        b.vx *= ratio;
        b.vy *= ratio;
        b.vz *= ratio;
      } else {
        const distXZ = Math.max(1, Math.hypot(dx, dz));
        b.vx = (-dz / distXZ) * targetSpeed;
        b.vz = (dx / distXZ) * targetSpeed;
      }
      b.userPerturbed = true;
      spaceAudio.playSliderTick(Math.min(1, Math.max(0, factor / 2)));
      refreshInspector(curSelectedId);
    },
    [refreshInspector],
  );

  const handleToggleRings = useCallback(() => {
    const curSelectedId = simStateRef.current.selectedId;
    if (!curSelectedId) return;
    const b = bodiesRef.current.find((item) => item.id === curSelectedId);
    if (!b || (b.kind !== 'planet' && b.kind !== 'dwarf' && b.kind !== 'moon')) return;
    b.hasRings = !b.hasRings;
    spaceAudio.playUiToggle(b.hasRings);
    threeApiRef.current?.syncBodiesImmediately();
    refreshInspector(curSelectedId);
    showToast(
      b.hasRings
        ? `Cincin ditambahkan ke ${b.name}`
        : `Cincin dihapus dari ${b.name}`,
    );
  }, [refreshInspector, showToast]);

  const explodeBodyById = useCallback(
    (targetId: string) => {
      const bodies = bodiesRef.current;
      const idx = bodies.findIndex((item) => item.id === targetId);
      if (idx === -1) return;
      const target = bodies[idx];
      if (target.kind === 'blackhole') {
        spaceAudio.playBlockedAction();
        showToast('Black hole tidak dapat diledakkan!');
        return;
      }

      historyRef.current.push(
        captureBoresForSnapshot(
          createSnapshot(
            bodies,
            particlesRef.current,
            shockwavesRef.current,
            simYearsRef.current,
          ),
        ),
      );
      if (historyRef.current.length > MAX_SNAPSHOTS) historyRef.current.shift();
      historyCursorRef.current = historyRef.current.length - 1;

      if (target.kind === 'sun') {
        handleSkipToStarExplosion();
        return;
      }

      const prevParticleCount = particlesRef.current.length;
      const prevShockwaveCount = shockwavesRef.current.length;
      shatterBodyIntoDebris(
        target,
        beltObjectsRef.current,
        particlesRef.current,
        shockwavesRef.current,
        target.kind === 'moon' || target.kind === 'asteroid' ? 12 : 26,
        1.15,
      );
      if (target.kind === 'rocket' && !target.parentId) {
        markSpawnedParticlesVisualSource(
          particlesRef.current,
          prevParticleCount,
          PARTICLE_META_UNMAPPED_ROCKET,
        );
        markSpawnedShockwavesVisualSource(
          shockwavesRef.current,
          prevShockwaveCount,
          SHOCKWAVE_META_UNMAPPED_ROCKET,
        );
      } else if (target.parentId) {
        const parentMeta = {coordSpace: 'physics' as const, parentId: target.parentId};
        markSpawnedParticlesVisualSource(
          particlesRef.current,
          prevParticleCount,
          parentMeta,
        );
        markSpawnedShockwavesVisualSource(
          shockwavesRef.current,
          prevShockwaveCount,
          parentMeta,
        );
      }
      threeApiRef.current?.triggerBlastAt(
        target.x,
        target.y,
        target.z,
        Math.max(2.5, target.radius * 1.45),
        '#fb923c',
        target.kind === 'planet' ? 1.95 : 1.35,
        {
          coordSpace: 'physics',
          sourceBody: target,
          eventKind: 'shatter',
          targetVisualRadius: target.radius,
        },
      );
      spaceAudio.playDestruction(
        target.kind === 'moon' || target.kind === 'asteroid' || target.kind === 'dwarf'
          ? 'small_asteroid'
          : target.mass >= 15
            ? 'large_planet'
            : 'small_planet',
        target,
        cameraObjRef.current,
        1.15,
      );
      shakeIntensityRef.current = 1.65;
      bodies.splice(idx, 1);

      const hadTarget =
        cameraFollowIdRef.current === target.id ||
        simStateRef.current.selectedId === target.id;
      if (cameraFollowIdRef.current === target.id) {
        cameraFollowIdRef.current = null;
        setFollowingBodyId(null);
      }
      if (surfaceViewIdRef.current === target.id) {
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
      }
      if (simStateRef.current.selectedId === target.id) {
        simStateRef.current.selectedId = null;
        setSelectedId(null);
        setInspectorData(null);
      }
      pendingActionRef.current = null;
      pointerActionRef.current = null;
      setActionHiddenInspector(false);
      setActionCameraLocked(false);
      setActionSummary(null);
      threeApiRef.current?.syncBodiesImmediately();
      if (hadTarget) {
        threeApiRef.current?.unfollowCamera();
      }
      showToast(`${target.name} hancur meledak menjadi serpihan batu!`);
    },
    [handleSkipToStarExplosion, showToast],
  );

  const deleteBodyById = useCallback(
    (targetId: string) => {
      const bodies = bodiesRef.current;
      const idx = bodies.findIndex((item) => item.id === targetId);
      if (idx === -1) return;
      const removed = bodies[idx];
      bodies.splice(idx, 1);
      spaceAudio.playDeleteBody();
      const hadTarget =
        cameraFollowIdRef.current === removed.id ||
        simStateRef.current.selectedId === removed.id;
      if (cameraFollowIdRef.current === removed.id) {
        cameraFollowIdRef.current = null;
        setFollowingBodyId(null);
      }
      if (surfaceViewIdRef.current === removed.id) {
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
      }
      if (simStateRef.current.selectedId === removed.id) {
        simStateRef.current.selectedId = null;
        setSelectedId(null);
        setInspectorData(null);
      }
      pendingActionRef.current = null;
      pointerActionRef.current = null;
      setActionHiddenInspector(false);
      setActionCameraLocked(false);
      setActionSummary(null);
      threeApiRef.current?.syncBodiesImmediately();
      if (hadTarget) {
        threeApiRef.current?.unfollowCamera();
      }
      showToast(`${removed.name} dihapus dari simulasi`);
    },
    [showToast],
  );

  const handleToggleSurfaceView = useCallback(() => {
    const curSelectedId = simStateRef.current.selectedId;
    if (!curSelectedId) return;
    if (surfaceViewIdRef.current === curSelectedId) {
      surfaceViewIdRef.current = null;
      setSurfaceViewActive(false);
      spaceAudio.playSurfaceView(false);
      threeApiRef.current?.focusBody(curSelectedId);
      showToast('Kembali ke kamera orbit');
    } else {
      surfaceViewIdRef.current = curSelectedId;
      cameraFollowIdRef.current = curSelectedId;
      setSurfaceViewActive(true);
      spaceAudio.playSurfaceView(true);
      const b = bodiesRef.current.find((x) => x.id === curSelectedId);
      showToast(`Mendarat di permukaan ${b?.name ?? 'planet'} — geser kamera untuk melihat langit!`);
    }
    refreshInspector(curSelectedId);
  }, [refreshInspector, showToast]);

  const handleCloseInspector = useCallback(() => {
    clickSeqRef.current++;
    spaceAudio.playTogglePanel(false);
    const prevFollowId =
      cameraFollowIdRef.current ?? simStateRef.current.selectedId;
    const prevTargetAlive = Boolean(
      prevFollowId &&
        (bodiesRef.current.some((b) => b.id === prevFollowId) ||
          cometsRef.current.some((c) => c.id === prevFollowId)),
    );
    surfaceViewIdRef.current = null;
    simStateRef.current.selectedId = null;
    pendingActionRef.current = null;
    pointerActionRef.current = null;
    setSurfaceViewActive(false);
    setSelectedId(null);
    setInspectorData(null);
    setMobileInspectorCollapsed(false);
    setActionHiddenInspector(false);
    setActionCameraLocked(false);
    setActionSummary(null);
    if (prevTargetAlive && prevFollowId) {
      cameraFollowIdRef.current = prevFollowId;
      setFollowingBodyId(prevFollowId);
      applyObservationMode('follow_wide');
      threeApiRef.current?.followBodyWide(prevFollowId);
    } else {
      cameraFollowIdRef.current = null;
      setFollowingBodyId(null);
      applyObservationMode('overview');
      threeApiRef.current?.unfollowCamera();
    }
  }, [applyObservationMode]);

  const handleUnfollowCamera = useCallback(() => {
    spaceAudio.playCameraUnfollow();
    threeApiRef.current?.unfollowCamera();
    showToast('Mode Follow dilepas — kamera bebas (zoom/geser ke mana saja)');
  }, [showToast]);

  const handleFocusSelectedCamera = useCallback(() => {
    const curSelectedId = simStateRef.current.selectedId;
    if (curSelectedId) {
      spaceAudio.playCameraTargetLock();
      threeApiRef.current?.focusBody(curSelectedId);
      setFollowingBodyId(curSelectedId);
      const b = bodiesRef.current.find((item) => item.id === curSelectedId);
      if (b) {
        threeApiRef.current?.triggerToolIndicator({
          kind: 'follow',
          x: b.x,
          y: b.y,
          z: b.z,
          radius: b.radius,
          color: '#7dd3fc',
          coordSpace: 'physics',
          bodyId: b.id,
        });
      }
    }
  }, []);

  const handleExplodeSelected = useCallback(() => {
    const curSelectedId = simStateRef.current.selectedId;
    if (curSelectedId) explodeBodyById(curSelectedId);
  }, [explodeBodyById]);

  const handleDeleteSelected = useCallback(() => {
    const curSelectedId = simStateRef.current.selectedId;
    if (curSelectedId) deleteBodyById(curSelectedId);
  }, [deleteBodyById]);

  const handleUnlockActionCamera = useCallback(() => {
    spaceAudio.playCameraUnfollow();
    pendingActionRef.current = null;
    pointerActionRef.current = null;
    setActionCameraLocked(false);
    setActionHiddenInspector(false);
    setActionSidePanelCollapsed(false);
    setActiveTool('select');
    const curId = simStateRef.current.selectedId;
    if (curId) {
      refreshInspector(curId);
    }
  }, [refreshInspector]);

  const prepareToolActionForSelected = useCallback(
    (nextTool: SandboxTool, lockCamera: boolean) => {
      spaceAudio.playToolSelect(nextTool);
      const curId = simStateRef.current.selectedId;
      setRocketPanelOpen(false);
      setShowChart(false);
      setViewMenuOpen(false);
      setMobileCollidePopoverOpen(false);
      if (nextTool === 'collide' && curId) {
        setCollideTargetId(curId);
        setCollideFirstId(curId);
      } else {
        setCollideFirstId(null);
      }
      setActiveTool(nextTool);
      if (isMobileUiRef.current && nextTool !== 'select') {
        setMobileToolsOpen(true);
      }
      if (nextTool === 'select') {
        pendingActionRef.current = null;
        pointerActionRef.current = null;
        setActionCameraLocked(false);
        setActionHiddenInspector(false);
        setActionSidePanelCollapsed(false);
        if (curId) refreshInspector(curId);
        return;
      }
      const autoMinimizeForTap =
        nextTool === 'explode' ||
        nextTool === 'delete' ||
        (nextTool === 'collide' && collideSubMode === 'manual');
      setActionSidePanelCollapsed(autoMinimizeForTap);
      if (curId) {
        setActionHiddenInspector(true);
        setActionSummary(null);
        cameraFollowIdRef.current = curId;
        setFollowingBodyId(curId);
        if (lockCamera) {
          setActionCameraLocked(true);
          threeApiRef.current?.focusBody(curId);
        } else {
          setActionCameraLocked(false);
        }
      }
    },
    [collideSubMode, refreshInspector],
  );

  const handleOpenRocketForSelected = useCallback(() => {
    if (simStateRef.current.rocketPanelOpen) {
      spaceAudio.playTogglePanel(false);
      setRocketPanelOpen(false);
      setActionCameraLocked(false);
      setActionHiddenInspector(false);
      setActionSidePanelCollapsed(false);
      if (simStateRef.current.selectedId) {
        refreshInspector(simStateRef.current.selectedId);
      }
      return;
    }
    spaceAudio.playToolSelect('rocket');

    const curId = simStateRef.current.selectedId;
    const bodies = bodiesRef.current;
    const curBody = curId ? bodies.find((b) => b.id === curId) : undefined;
    setShowChart(false);
    setViewMenuOpen(false);
    setMobileCollidePopoverOpen(false);
    setMobileMenuOpen(false);
    setActiveTool('select');

    if (curBody && curBody.kind !== 'rocket') {
      setRocketTargetId(curBody.id);
      setActionHiddenInspector(true);
      setActionSummary(null);
      setActionCameraLocked(false);
      cameraFollowIdRef.current = curBody.id;
      setFollowingBodyId(curBody.id);
      threeApiRef.current?.focusBody(curBody.id);
    } else {
      setSelectedId(null);
      setInspectorData(null);
      setActionHiddenInspector(true);
      setActionSummary(null);
      setActionCameraLocked(false);
    }
    aimMarkerDismissedRef.current = false;
    setActionSidePanelCollapsed(false);
    if (isMobileUiRef.current) setMobileToolsOpen(true);
    setRocketPanelOpen(true);
  }, [refreshInspector]);

  const handleQuickInspectorAction = useCallback(
    (action: 'laser' | 'force' | 'meteor' | 'planet_impact' | 'rocket') => {
      const curId = simStateRef.current.selectedId;
      if (!curId) return;
      if (action === 'laser') {
        prepareToolActionForSelected('laser', true);
      } else if (action === 'force') {
        prepareToolActionForSelected('force', true);
      } else if (action === 'meteor' || action === 'planet_impact') {
        setCollideTargetId(curId);
        setCollideSubMode(action === 'planet_impact' ? 'planet' : 'meteor');
        prepareToolActionForSelected('collide', true);
        setActionSidePanelCollapsed(false);
      } else if (action === 'rocket') {
        spaceAudio.playToolSelect('rocket');
        setRocketTargetId(curId);
        setActiveTool('select');
        setShowChart(false);
        setViewMenuOpen(false);
        setMobileCollidePopoverOpen(false);
        setActionHiddenInspector(true);
        setActionSummary(null);
        setActionCameraLocked(true);
        cameraFollowIdRef.current = curId;
        setFollowingBodyId(curId);
        threeApiRef.current?.focusBody(curId);
        aimMarkerDismissedRef.current = false;
        setActionSidePanelCollapsed(false);
        setRocketPanelOpen(true);
      }
    },
    [prepareToolActionForSelected],
  );

  // Search filtering combining active bodies + other preset catalog entries
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      name: string;
      subtitle: string;
      inCurrent: boolean;
      presetId: PresetScenarioId;
    }> = [];
    const seenNames = new Set<string>();

    for (const b of bodiesRef.current) {
      if (b.kind === 'rocket') continue;
      if (b.name.toLowerCase().includes(q)) {
        seenNames.add(b.name.toLowerCase());
        results.push({
          id: b.id,
          name: b.name,
          subtitle: `Di sistem aktif · ${Math.round(b.temperatureC)}°C`,
          inCurrent: true,
          presetId: activePreset,
        });
      }
    }

    for (const cat of PRESET_SEARCH_CATALOG) {
      if (
        cat.name.toLowerCase().includes(q) &&
        !seenNames.has(cat.name.toLowerCase())
      ) {
        results.push({
          id: `cat-${cat.name}`,
          name: cat.name,
          subtitle: cat.subtitle,
          inCurrent: false,
          presetId: cat.presetId,
        });
      }
    }
    return results.slice(0, 8);
  }, [activePreset, searchQuery]);

  const handlePickSearchResult = useCallback(
    (item: (typeof searchResults)[number]) => {
      setSearchQuery('');
      setSearchFocused(false);
      if (isMobileUiRef.current) {
        setMobileMenuOpen(false);
        setViewMenuOpen(false);
        setRocketPanelOpen(false);
        setActiveTool('select');
        setShowChart(false);
      }
      if (item.inCurrent) {
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
        scheduleInspectorSelect(item.id, false, true);
      } else {
        loadPresetScenario(item.presetId, item.name);
      }
    },
    [loadPresetScenario, scheduleInspectorSelect],
  );

  // Keep latest callbacks in ref so the main WebGL scene useEffect mounts ONCE and never rebuilds on clicks
  const sceneCallbacksRef = useRef({
    deleteBodyById,
    explodeBodyById,
    handleLaunchMeteorImpact,
    handleLaunchPlanetImpact,
    handleLaunchRocket,
    onAimPanelCollapse: (collapsed: boolean) => setActionSidePanelCollapsed(collapsed),
    onFollowChange: (id: string | null) => setFollowingBodyId(id),
    onObservationModeChange: applyObservationMode,
    onHabitableZoneStatusChange: (status: HabitableZoneStatusSummary | null) =>
      setHzStatusSummary(status),
    refreshInspector,
    scheduleInspectorSelect,
    showToast,
    spawnBodyAt3D,
  });
  sceneCallbacksRef.current = {
    deleteBodyById,
    explodeBodyById,
    handleLaunchMeteorImpact,
    handleLaunchPlanetImpact,
    handleLaunchRocket,
    onAimPanelCollapse: (collapsed: boolean) => setActionSidePanelCollapsed(collapsed),
    onFollowChange: (id: string | null) => setFollowingBodyId(id),
    onObservationModeChange: applyObservationMode,
    onHabitableZoneStatusChange: (status: HabitableZoneStatusSummary | null) =>
      setHzStatusSummary(status),
    refreshInspector,
    scheduleInspectorSelect,
    showToast,
    spawnBodyAt3D,
  };

  // Main Three.js Scene + Physics + Raycaster Lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (historyRef.current.length === 0) {
      historyRef.current.push(
        captureBoresForSnapshot(createSnapshot(bodiesRef.current, [], [], 0)),
      );
      historyCursorRef.current = 0;
      setHistoryMeta({length: 1, index: 0});
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#04060e');

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 18000);
    cameraObjRef.current = camera;
    let entryGlideActive = Boolean(enteredFromGalaxy);

    const isMobile = detectLikelyMobile();
    const isSoftwareGl = (() => {
      const probeGl = document.createElement('canvas').getContext('webgl2');
      if (!probeGl) return false;
      const sw = detectSoftwareWebGL(probeGl);
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
      return sw;
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    const maxPixelRatio = isSoftwareGl ? 1 : isMobile ? 1.75 : 2;
    let activePixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    renderer.setPixelRatio(activePixelRatio);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.02;
    pmrem.dispose();

    // Cinematic Post-Processing Pipeline
    let composer: EffectComposer | null = null;
    let renderPass: RenderPass | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    let vignettePass: ShaderPass | null = null;
    let fxaaPass: ShaderPass | null = null;

    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.42,
        0.52,
        0.88,
      );
      outputPass = new OutputPass();
      vignettePass = new ShaderPass(VignetteShader);
      vignettePass.uniforms['offset'].value = 1.06;
      vignettePass.uniforms['darkness'].value = 0.92;
      fxaaPass = new ShaderPass(FXAAShader);
      fxaaPass.material.uniforms['resolution'].value.set(
        1 / (width * activePixelRatio),
        1 / (height * activePixelRatio),
      );
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
      composer.addPass(vignettePass);
      composer.addPass(fxaaPass);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.zoomToCursor = true;
    controls.screenSpacePanning = true;
    controls.zoomSpeed = 1.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 4400;
    controls.target.set(0, 0, 0);

    let lastFollowBodyId: string | null = null;
    const lastFollowBodyPos = new THREE.Vector3();
    const WORLD_UP = new THREE.Vector3(0, 1, 0);

    let entryGlideElapsed = 0;
    const ENTRY_GLIDE_DURATION = 1.45;
    const entryGlideStartPos = new THREE.Vector3(0, 72, 145);
    const entryGlideStartTarget = new THREE.Vector3(0, 0, 0);

    let camFlightActive = false;
    let camFlightBodyId: string | null = null;
    let camFlightDist = 45;
    const clearOrbitControlsInertia = () => {
      const savedPosX = camera.position.x;
      const savedPosY = camera.position.y;
      const savedPosZ = camera.position.z;
      const savedTgtX = controls.target.x;
      const savedTgtY = controls.target.y;
      const savedTgtZ = controls.target.z;
      const prevDamp = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = prevDamp;
      camera.position.set(savedPosX, savedPosY, savedPosZ);
      controls.target.set(savedTgtX, savedTgtY, savedTgtZ);
      camera.lookAt(controls.target);
    };
    const camFlightUnitDir = new THREE.Vector3(0.55, 0.5, 0.72).normalize();
    let camCenterFlightActive = false;
    let camCenterFlightMode: 'static' | 'earth-first' | 'overview' = 'static';
    let camCenterFlightElapsed = 0;
    const CAM_CENTER_FLIGHT_DURATION = 0.85;
    const camCenterStartPos = new THREE.Vector3();
    const camCenterStartTarget = new THREE.Vector3();
    const camCenterDesiredPos = new THREE.Vector3(
      initialScenario.initialCamPos[0],
      initialScenario.initialCamPos[1],
      initialScenario.initialCamPos[2],
    );
    const camCenterDesiredTarget = new THREE.Vector3(0, 0, 0);
    let currentViewShiftX = 0;
    let currentViewShiftY = 0;

    const tmpCamBodyById = new Map<string, CelestialBody>();
    const tmpCamBodyPosCtx: BodyVisualPositionContext = {
      presetId: initialScenario.id,
      primaryStar: undefined,
      bodyById: tmpCamBodyById,
      enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
    };
    const tmpCamTargetVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpCamSunVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpCamEarthVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const syncCamBodyCtx = (needsParentLookup = false) => {
      const presetId = activePresetRef.current;
      const bodies = bodiesRef.current;
      const sunBody = bodies.find((b) => b.kind === 'sun');
      tmpCamBodyPosCtx.presetId = presetId;
      tmpCamBodyPosCtx.primaryStar = sunBody;
      tmpCamBodyPosCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      if (
        needsParentLookup &&
        ENABLE_HYBRID_RADIAL_VISUAL_POSITION &&
        isHybridVisualMappingActive(presetId)
      ) {
        tmpCamBodyById.clear();
        for (let i = 0; i < bodies.length; i++) {
          tmpCamBodyById.set(bodies[i].id, bodies[i]);
        }
      }
      return sunBody;
    };

    const releaseSoftEarthAnchor = () => {
      softEarthAnchorActiveRef.current = false;
    };

    const getPanelInsets = (
      canvasW: number,
      canvasH: number,
    ): {rightPx: number; bottomPx: number} => {
      if (!simStateRef.current.hudVisible) return {rightPx: 0, bottomPx: 0};
      if (!inspectorOpenRef.current || inspectorCollapsedRef.current) {
        return {rightPx: 0, bottomPx: 0};
      }
      if (surfaceViewIdRef.current) return {rightPx: 0, bottomPx: 0};
      if (isMobileUiRef.current) {
        if (isMobileLandscapeRef.current) {
          return {
            rightPx: Math.min(canvasW * 0.42, 320) + 12,
            bottomPx: 0,
          };
        }
        const hasDockClearance =
          !mobileMenuOpenRef.current && !showChartRef.current;
        const dockOffset = hasDockClearance
          ? mobileToolsOpenRef.current
            ? 54
            : 46
          : 8;
        const sheetHeight = Math.min(
          canvasH * (hasDockClearance && mobileToolsOpenRef.current ? 0.38 : 0.42),
          340,
        );
        return {
          rightPx: 0,
          bottomPx: sheetHeight + dockOffset,
        };
      }
      return {
        rightPx: Math.min(canvasW * 0.45, canvasW >= 640 ? 348 : 300),
        bottomPx: 0,
      };
    };

    const computeSystemOverviewPose = (): {
      position: THREE.Vector3;
      target: THREE.Vector3;
      maxDistanceNeeded: number;
    } => {
      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      const insets = getPanelInsets(cw, ch);
      const openW = Math.max(56, cw - insets.rightPx);
      const openH = Math.max(56, ch - insets.bottomPx);
      const openAspect = openW / openH;
      const tanHalfFovY = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const openWFrac = openW / cw;
      const openHFrac = openH / ch;

      const sunBody = syncCamBodyCtx(false);
      let rawRadiusTarget: number;
      if (activePresetRef.current === 'solar') {
        // Neptune orbit is 1180; Pluto orbit is 1340..1940 (include Pluto guide when aspect allows)
        rawRadiusTarget = openAspect >= 1.05 ? 1365 : 1220;
      } else {
        const maxGuide =
          orbitGuideRadiiRef.current.length > 0
            ? Math.max(...orbitGuideRadiiRef.current)
            : 420;
        rawRadiusTarget = Math.max(220, maxGuide * 1.08);
      }
      const radiusTarget = resolveSystemOverviewVisualParams(
        sunBody,
        rawRadiusTarget,
        tmpCamBodyPosCtx,
        tmpCamTargetVisPos,
      );
      const target = new THREE.Vector3(
        tmpCamTargetVisPos.x,
        tmpCamTargetVisPos.y,
        tmpCamTargetVisPos.z,
      );

      const elevRad = THREE.MathUtils.degToRad(34);
      const sinE = Math.sin(elevRad);
      const cosE = Math.cos(elevRad);
      const usableWFrac = openWFrac * 0.9;
      const usableHFrac = openHFrac * (isMobileUiRef.current ? 0.78 : 0.82);

      const dHoriz = radiusTarget / Math.max(0.05, tanHalfFovY * camera.aspect * usableWFrac);
      const dVert =
        radiusTarget * (cosE + sinE / Math.max(0.05, tanHalfFovY * usableHFrac));
      const maxDistanceNeeded = Math.min(
        8800,
        Math.max(4400, Math.ceil(Math.max(dHoriz, dVert) * 1.38)),
      );
      const dist = Math.min(Math.max(dHoriz, dVert), maxDistanceNeeded - 100);

      const position = new THREE.Vector3(
        target.x,
        target.y + dist * sinE,
        target.z + dist * cosE,
      );
      return {position, target, maxDistanceNeeded};
    };

    const computeFollowMinDistance = (followVisR: number): number =>
      Math.max(1.2, followVisR * 1.18 + 0.85);

    const computeFollowMaxDistance = (followVisR: number, refDist = 48): number =>
      Math.min(6000, Math.max(2600, followVisR * 160, refDist * 24));

    const syncResponsiveZoomBounds = () => {
      if (cameraFollowIdRef.current) {
        const activeFollowTarget =
          bodiesRef.current.find((b) => b.id === cameraFollowIdRef.current) ??
          cometsRef.current.find((c) => c.id === cameraFollowIdRef.current);
        const activeVisR = activeFollowTarget
          ? 'kind' in activeFollowTarget
            ? getBodyVisualRadius(activeFollowTarget)
            : activeFollowTarget.radius
          : 4;
        controls.minDistance = computeFollowMinDistance(activeVisR);
        controls.maxDistance = computeFollowMaxDistance(
          activeVisR,
          Math.max(24, camera.position.distanceTo(controls.target)),
        );
        return;
      }
      const overviewPose = computeSystemOverviewPose();
      controls.maxDistance = overviewPose.maxDistanceNeeded;
    };

    const applyFollowOrbitControlsPolicy = (followVisR: number, refDist = 48) => {
      controls.zoomToCursor = false;
      controls.enablePan = false;
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.minAzimuthAngle = -Infinity;
      controls.maxAzimuthAngle = Infinity;
      controls.minPolarAngle = 0.06;
      controls.maxPolarAngle = Math.PI - 0.06;
      controls.minDistance = computeFollowMinDistance(followVisR);
      controls.maxDistance = computeFollowMaxDistance(followVisR, refDist);
    };

    const applyFreeOverviewOrbitControlsPolicy = (allowPanAndCursorZoom = true) => {
      controls.zoomToCursor = allowPanAndCursorZoom;
      controls.enablePan = allowPanAndCursorZoom;
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.minAzimuthAngle = -Infinity;
      controls.maxAzimuthAngle = Infinity;
      controls.minPolarAngle = 0;
      controls.maxPolarAngle = Math.PI;
      controls.minDistance = 1.6;
      syncResponsiveZoomBounds();
    };

    const computeBalancedEarthFirstPose = (): {
      position: THREE.Vector3;
      target: THREE.Vector3;
      earthPos: THREE.Vector3 | null;
      sunPos: THREE.Vector3;
    } => {
      const earth = bodiesRef.current.find((b) => b.id === 'earth');
      const sunBody = syncCamBodyCtx(Boolean(earth?.parentId));
      const {hasEarth} = resolveEarthFirstPoseVisualAnchors(
        sunBody,
        earth,
        tmpCamBodyPosCtx,
        tmpCamSunVisPos,
        tmpCamEarthVisPos,
      );
      const sunPos = new THREE.Vector3(
        tmpCamSunVisPos.x,
        tmpCamSunVisPos.y,
        tmpCamSunVisPos.z,
      );
      if (!earth || !hasEarth) {
        const ov = computeSystemOverviewPose();
        return {position: ov.position, target: ov.target, earthPos: null, sunPos};
      }

      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      const insets = getPanelInsets(cw, ch);
      const openW = Math.max(56, cw - insets.rightPx);
      const openH = Math.max(56, ch - insets.bottomPx);
      const openAspect = openW / openH;
      const openWFrac = openW / cw;
      const openHFrac = openH / ch;
      const tanHalfFovY = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const hudVerticalMargin = isMobileUiRef.current ? 0.84 : 0.86;

      // Distance from camera to foreground Earth: balanced across portrait, landscape, and desktop
      const widthBasedDist =
        earth.radius / Math.max(0.04, 0.28 * tanHalfFovY * camera.aspect * openWFrac);
      const heightCapDist =
        earth.radius / Math.max(0.04, 0.21 * tanHalfFovY * openHFrac * hudVerticalMargin);
      const moonRoomFloor = Math.max(54, earth.radius * 10.8);
      const d = THREE.MathUtils.clamp(
        Math.max(widthBasedDist, heightCapDist, moonRoomFloor),
        52,
        125,
      );

      const earthPos = new THREE.Vector3(
        tmpCamEarthVisPos.x,
        tmpCamEarthVisPos.y,
        tmpCamEarthVisPos.z,
      );
      const toSunXZ = new THREE.Vector3(
        sunPos.x - earthPos.x,
        0,
        sunPos.z - earthPos.z,
      );
      const sunDist = Math.max(1, earthPos.distanceTo(sunPos));
      const safeSunDist = Math.max(earth.radius * 4, sunDist);
      if (toSunXZ.lengthSq() < 1e-4) {
        toSunXZ.set(1, 0, 0);
      } else {
        toSunXZ.normalize();
      }
      const outDir = toSunXZ.clone().negate();
      const camRightOrbit = new THREE.Vector3()
        .crossVectors(toSunXZ, WORLD_UP)
        .normalize();

      // Sun-Locked: target stays on live Sun (center of open viewport),
      // while Earth sits in the lower-left foreground with unobstructed clearance from Sun & HUD
      const earthNdcX =
        -THREE.MathUtils.clamp(0.28 + 0.08 * Math.min(1.2, openAspect), 0.28, 0.37) *
        openWFrac;
      const earthNdcY = -(openAspect < 1 ? 0.34 : 0.32) * openHFrac;

      let depthEst = d * 0.9;
      let sideOffset = 0;
      let upOffset = 0;
      let backOffset = d;
      const maxTransverseSq = d * d * 0.72;

      for (let iter = 0; iter < 2; iter++) {
        const sunParallaxScale = (safeSunDist + depthEst) / safeSunDist;
        let candSide =
          (-earthNdcX * depthEst * tanHalfFovY * camera.aspect) * sunParallaxScale;
        let candUp =
          (-earthNdcY * depthEst * tanHalfFovY) * sunParallaxScale +
          (earthPos.y - sunPos.y) * (depthEst / (safeSunDist + depthEst));

        const transSq = candSide * candSide + candUp * candUp;
        if (transSq > maxTransverseSq && transSq > 1e-6) {
          const clampScale = Math.sqrt(maxTransverseSq / transSq);
          candSide *= clampScale;
          candUp *= clampScale;
        }
        sideOffset = candSide;
        upOffset = candUp;
        backOffset = Math.sqrt(Math.max(d * d * 0.28, d * d - candSide * candSide - candUp * candUp));
        depthEst = backOffset;
      }

      const position = earthPos
        .clone()
        .addScaledVector(outDir, backOffset)
        .addScaledVector(camRightOrbit, sideOffset)
        .addScaledVector(WORLD_UP, upOffset);

      return {position, target: sunPos, earthPos, sunPos};
    };

    syncResponsiveZoomBounds();
    if (initialScenario.id === 'solar' && !initialSearchFocusName) {
      if (entryGlideActive) {
        camera.position.set(0, 72, 145);
        controls.target.set(0, 0, 0);
        controls.update();
        entryGlideElapsed = 0;
        entryGlideStartPos.set(0, 72, 145);
        entryGlideStartTarget.set(0, 0, 0);
        softEarthAnchorActiveRef.current = true;
      } else {
        const initPose = computeBalancedEarthFirstPose();
        camera.position.copy(initPose.position);
        controls.target.copy(initPose.target);
        controls.update();
        softEarthAnchorActiveRef.current = Boolean(initPose.earthPos);
      }
    } else {
      softEarthAnchorActiveRef.current = false;
      if (entryGlideActive) {
        camera.position.set(0, 72, 145);
      } else {
        camera.position.set(...initialScenario.initialCamPos);
      }
      controls.target.set(0, 0, 0);
      controls.update();
    }

    const computeFramedDistance = (
      target: CelestialBody,
      customDistScale?: number,
    ): number => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const insets = getPanelInsets(w, h);
      const openW = Math.max(56, w - insets.rightPx);
      const openH = Math.max(56, h - insets.bottomPx);
      const rEff = target.hasRings ? target.radius * 2.25 : target.radius;
      const targetPxRadius = Math.min(openW * 0.41, openH * 0.28);
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const optimalDist =
        (rEff * (h * 0.5)) / (Math.max(12, targetPxRadius) * tanHalfFov);
      const minFloor =
        target.kind === 'moon' || target.kind === 'asteroid'
          ? Math.max(5.5, rEff * 3.3)
          : target.kind === 'sun' || target.kind === 'blackhole'
            ? Math.max(22, rEff * 3.1)
            : Math.max(12, rEff * 2.95);
      if (customDistScale !== undefined) {
        return Math.max(minFloor, target.radius * customDistScale);
      }
      return Math.min(3600, Math.max(minFloor, optimalDist));
    };

    const cancelEntryGlide = () => {
      entryGlideActive = false;
      camCenterFlightActive = false;
      camCenterFlightMode = 'static';
      releaseSoftEarthAnchor();
      if (camFlightActive) {
        camFlightActive = false;
        camFlightBodyId = null;
        if (cameraFollowIdRef.current) {
          const bodyTarget = bodiesRef.current.find(
            (b) => b.id === cameraFollowIdRef.current,
          );
          const cometTarget = !bodyTarget
            ? cometsRef.current.find((c) => c.id === cameraFollowIdRef.current)
            : undefined;
          const followTarget = bodyTarget ?? cometTarget;
          if (followTarget) {
            syncCamBodyCtx(Boolean(bodyTarget?.parentId));
            resolveCameraFollowTargetVisualPosition(
              followTarget,
              tmpCamBodyPosCtx,
              tmpCamTargetVisPos,
            );
            const visR = bodyTarget
              ? getBodyVisualRadius(bodyTarget)
              : followTarget.radius;
            applyFollowOrbitControlsPolicy(
              visR,
              Math.max(24, camera.position.distanceTo(controls.target)),
            );
            controls.target.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
            lastFollowBodyId = followTarget.id;
            lastFollowBodyPos.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
          }
        }
      }
    };
    controls.addEventListener('start', cancelEntryGlide);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Universe Sandbox Lighting (primary + optional secondary star for binaries / spawned stars)
    const ambientLight = new THREE.AmbientLight('#475569', 0.014);
    const hemiLight = new THREE.HemisphereLight('#94a3b8', '#020617', 0.008);
    const sunPointLight = new THREE.PointLight('#fff8eb', 2.45, 0, 0.01);
    const secondaryStarLight = new THREE.PointLight('#ffd8b5', 0, 0, 0.01);
    const sunShadowLight = new THREE.SpotLight('#fff8eb', 1.45, 0, 0.08, 0.35, 0);
    sunShadowLight.castShadow = !isSoftwareGl;
    sunShadowLight.shadow.mapSize.set(2048, 2048);
    sunShadowLight.shadow.bias = -0.00045;
    sunShadowLight.shadow.normalBias = 0.025;
    worldGroup.add(
      ambientLight,
      hemiLight,
      sunPointLight,
      secondaryStarLight,
      sunShadowLight,
      sunShadowLight.target,
    );

    const disposables: Array<{dispose: () => void}> = [envRT];
    const sphereGeo = new THREE.SphereGeometry(
      1,
      isSoftwareGl ? 24 : 48,
      isSoftwareGl ? 18 : 36,
    );
    const rockGeo = createJaggedRockGeometry(1337, 1);
    const hitGeo = new THREE.SphereGeometry(1, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({visible: false});
    const sunGlowTex = createGlowTexture(
      'rgba(255,251,235,1)',
      'rgba(251,191,36,0.52)',
      'rgba(0,0,0,0)',
      128,
    );
    const sunFlareTex = createStarFlareTexture(256);
    const particleTex = createGlowTexture(
      'rgba(255,255,255,1)',
      'rgba(251,146,60,0.65)',
      'rgba(0,0,0,0)',
      64,
    );
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    preloadPrioritySpaceTextures(maxAnisotropy);
    const solarPhotoTex = getCachedRealSpaceTexture(
      '/textures/space/sun_2k.jpg',
      THREE.SRGBColorSpace,
      maxAnisotropy,
      85,
    );
    const earthNightTex = getCachedRealSpaceTexture(
      '/textures/space/earth_night_2k.jpg',
      THREE.SRGBColorSpace,
      maxAnisotropy,
      95,
    );
    const milkyWaySkyTex = getCachedRealSpaceTexture(
      '/textures/space/milky_way_2k.jpg',
      THREE.SRGBColorSpace,
      maxAnisotropy,
      88,
    );
    const skyDomeGeo = new THREE.SphereGeometry(9200, 48, 32);
    const skyDomeMat = new THREE.MeshBasicMaterial({
      map: milkyWaySkyTex,
      color: '#7686a2',
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    const skyDomeMesh = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    skyDomeMesh.rotation.z = 0.48;
    skyDomeMesh.rotation.x = 0.32;
    scene.add(skyDomeMesh);
    void loadRealSpaceTextureAsync(
      '/textures/space/milky_way_2k.jpg',
      THREE.SRGBColorSpace,
      maxAnisotropy,
      88,
    )
      .then(() => {
        if (!disposed) skyDomeMat.needsUpdate = true;
      })
      .catch(() => {});
    void loadRealSpaceTextureAsync(
      '/textures/space/sun_2k.jpg',
      THREE.SRGBColorSpace,
      maxAnisotropy,
      85,
    )
      .then((tex) => {
        if (disposed) return;
        for (const entry of bodyMeshes.values()) {
          if (entry.sunShaderMat) {
            entry.sunShaderMat.uniforms.uPhotoMap.value = tex;
            entry.sunShaderMat.uniforms.uHasPhotoMap.value = 1.0;
          }
        }
      })
      .catch(() => {});

    const earthCloudTex = getOrHydrateEarthCloudTexture('earth', 0.5, 768, 384);
    const crackEmissiveTex = getCachedCrackEmissiveTexture();
    const sharpStarTex = createSharpStarTexture(64);
    const zodiacalGlowTex = createZodiacalGlowTexture(256);
    const cosmicSmokeCanvas = document.createElement('canvas');
    cosmicSmokeCanvas.width = 128;
    cosmicSmokeCanvas.height = 128;
    const smokeCtx = cosmicSmokeCanvas.getContext('2d');
    if (smokeCtx) {
      smokeCtx.clearRect(0, 0, 128, 128);
      for (let lobe = 0; lobe < 5; lobe++) {
        const lx = 64 + Math.cos(lobe * 1.25) * (lobe === 0 ? 0 : 16);
        const ly = 64 + Math.sin(lobe * 1.45) * (lobe === 0 ? 0 : 16);
        const lr = lobe === 0 ? 58 : 38;
        const g = smokeCtx.createRadialGradient(lx, ly, 2, lx, ly, lr);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
        g.addColorStop(0.45, 'rgba(220, 232, 255, 0.22)');
        g.addColorStop(0.8, 'rgba(180, 200, 240, 0.06)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        smokeCtx.fillStyle = g;
        smokeCtx.beginPath();
        smokeCtx.arc(lx, ly, lr, 0, Math.PI * 2);
        smokeCtx.fill();
      }
    }
    const cosmicSmokeTex = new THREE.CanvasTexture(cosmicSmokeCanvas);
    cosmicSmokeTex.colorSpace = THREE.SRGBColorSpace;

    disposables.push(
      sphereGeo,
      rockGeo,
      hitGeo,
      hitMat,
      sunGlowTex,
      sunFlareTex,
      particleTex,
      skyDomeGeo,
      skyDomeMat,
      sharpStarTex,
      zodiacalGlowTex,
      cosmicSmokeTex,
    );

    // 3D Force Drag Arrow Indicator & 3D Laser Heating Beam + Impact Hotspot
    const forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      20,
      0x38bdf8,
      6,
      3.5,
    );
    forceArrow.visible = false;
    worldGroup.add(forceArrow);

    const laserCoreGeo = new THREE.CylinderGeometry(0.032, 0.024, 1, 12, 1, false);
    laserCoreGeo.translate(0, 0.5, 0);
    const laserCoreMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: false,
    });
    const laserGeo = new THREE.CylinderGeometry(0.088, 0.064, 1, 14, 1, true);
    laserGeo.translate(0, 0.5, 0);
    const laserMat = new THREE.MeshBasicMaterial({
      color: '#ff3b1f',
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const laserOuterGeo = new THREE.CylinderGeometry(0.19, 0.13, 1, 14, 1, true);
    laserOuterGeo.translate(0, 0.5, 0);
    const laserOuterMat = new THREE.MeshBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const laserBeamMesh = new THREE.Group();
    const laserCoreMesh = new THREE.Mesh(laserCoreGeo, laserCoreMat);
    const laserInnerMesh = new THREE.Mesh(laserGeo, laserMat);
    const laserOuterMesh = new THREE.Mesh(laserOuterGeo, laserOuterMat);
    laserBeamMesh.add(laserOuterMesh, laserInnerMesh, laserCoreMesh);
    laserBeamMesh.visible = false;
    worldGroup.add(laserBeamMesh);

    const laserMuzzleMat = new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: '#fff7ed',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const laserMuzzleSprite = new THREE.Sprite(laserMuzzleMat);
    laserMuzzleSprite.visible = false;
    worldGroup.add(laserMuzzleSprite);

    const laserHotspotMat = new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: '#fff7d6',
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const laserHotspotSprite = new THREE.Sprite(laserHotspotMat);
    laserHotspotSprite.visible = false;
    worldGroup.add(laserHotspotSprite);

    const laserCutTracePositions = new Float32Array(64 * 3);
    const laserCutTraceGeo = new THREE.BufferGeometry();
    const laserCutTracePosAttr = new THREE.BufferAttribute(laserCutTracePositions, 3);
    laserCutTraceGeo.setAttribute('position', laserCutTracePosAttr);
    laserCutTraceGeo.setDrawRange(0, 0);
    const laserCutTraceMat = new THREE.LineBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const laserCutTraceLine = new THREE.Line(laserCutTraceGeo, laserCutTraceMat);
    laserCutTraceLine.visible = false;
    laserCutTraceLine.frustumCulled = false;
    worldGroup.add(laserCutTraceLine);

    disposables.push(
      laserCoreGeo,
      laserCoreMat,
      laserGeo,
      laserMat,
      laserOuterGeo,
      laserOuterMat,
      laserMuzzleMat,
      laserHotspotMat,
      laserCutTraceGeo,
      laserCutTraceMat,
    );

    // Dynamic Orbit Guide Rings (rebuilt cleanly on preset changes)
    const orbitGuideGroup = new THREE.Group();
    worldGroup.add(orbitGuideGroup);
    const orbitGuideMat = new THREE.LineBasicMaterial({
      color: '#64748b',
      transparent: true,
      opacity: 0.16,
    });
    disposables.push(orbitGuideMat);
    const guideGeos: THREE.BufferGeometry[] = [];
    const tmpSecondaryCtx: SecondaryVisualMappingContext = {
      presetId: activePresetRef.current,
      primaryStar: undefined,
      enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
    };
    let orbitGuideAnchorX = 0;
    let orbitGuideAnchorY = 0;
    let orbitGuideAnchorZ = 0;
    let syncOortCloudRef: (() => void) | null = null;

    const rebuildOrbitGuides = () => {
      while (orbitGuideGroup.children.length > 0) {
        orbitGuideGroup.remove(orbitGuideGroup.children[0]);
      }
      while (guideGeos.length > 0) {
        guideGeos.pop()?.dispose();
      }
      const primaryStar = bodiesRef.current.find((b) => b.kind === 'sun');
      tmpSecondaryCtx.presetId = activePresetRef.current;
      tmpSecondaryCtx.primaryStar = primaryStar;
      tmpSecondaryCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      const radialActive = isSecondaryRadialVisualMappingActive(tmpSecondaryCtx);
      orbitGuideAnchorX = radialActive && primaryStar ? primaryStar.x : 0;
      orbitGuideAnchorY = radialActive && primaryStar ? primaryStar.y : 0;
      orbitGuideAnchorZ = radialActive && primaryStar ? primaryStar.z : 0;
      orbitGuideGroup.position.set(0, 0, 0);

      const segs = 128;
      orbitGuideRadiiRef.current.forEach((r) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute(
          'position',
          new THREE.BufferAttribute(
            buildOrbitGuideVertices(r, segs, tmpSecondaryCtx),
            3,
          ),
        );
        guideGeos.push(g);
        orbitGuideGroup.add(new THREE.Line(g, orbitGuideMat));
      });
      syncOortCloudRef?.();
    };
    rebuildOrbitGuides();

    // Circumstellar Habitable Zone Overlay (scientific calculation via computeHabitableZone,
    // rendered as a five-region thermal map in Visual World coordinates)
    const hzOverlay = createHabitableZoneOverlay(worldGroup);
    const hzThermalOverlay = createHabitableZoneThermalOverlay(worldGroup);
    const syncHabitableZoneNow = () => {
      const enabled = simStateRef.current.showHabitableZone;
      const syncRes = hzOverlay.sync(
        enabled,
        bodiesRef.current,
        auWorldUnitsRef.current,
      );
      hzOverlay.group.visible = false;
      hzThermalOverlay.sync(
        enabled,
        syncRes.result,
        bodiesRef.current,
        orbitGuideRadiiRef.current,
        activePresetRef.current,
        ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
      );
      if (!enabled) {
        hzOverlay.reset();
        hzThermalOverlay.reset();
      }
      if (syncRes.statusChanged) {
        sceneCallbacksRef.current.onHabitableZoneStatusChange(syncRes.status);
      }
    };
    syncHabitableZoneNow();

    // InstancedMesh for Asteroid Belt & Kuiper Belt
    const MAX_AST_INSTANCES = 340 + 240;
    const MAX_KUIPER_INSTANCES = 300;
    const asteroidBeltMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.9,
      metalness: 0.12,
    });
    const kuiperBeltMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.45,
      metalness: 0.15,
    });
    const asteroidInstanced = new THREE.InstancedMesh(
      rockGeo,
      asteroidBeltMat,
      MAX_AST_INSTANCES,
    );
    const kuiperInstanced = new THREE.InstancedMesh(
      rockGeo,
      kuiperBeltMat,
      MAX_KUIPER_INSTANCES,
    );
    asteroidInstanced.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 560);
    asteroidInstanced.frustumCulled = true;
    kuiperInstanced.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1580);
    kuiperInstanced.frustumCulled = true;
    worldGroup.add(asteroidInstanced, kuiperInstanced);
    disposables.push(asteroidBeltMat, kuiperBeltMat);

    const tmpBeltMatrix = new THREE.Matrix4();
    const tmpBeltPos = new THREE.Vector3();
    const tmpBeltVisPt: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpBeltQuat = new THREE.Quaternion();
    const tmpBeltEuler = new THREE.Euler();
    const tmpBeltScale = new THREE.Vector3();
    const astSlotToBeltIdx: number[] = [];
    const kuiperSlotToBeltIdx: number[] = [];
    let beltDirty = true;

    const syncBeltInstancedMeshes = () => {
      beltDirty = false;
      const belt = beltObjectsRef.current;
      const primaryStar = bodiesRef.current.find((b) => b.kind === 'sun');
      tmpSecondaryCtx.presetId = activePresetRef.current;
      tmpSecondaryCtx.primaryStar = primaryStar;
      tmpSecondaryCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      const radialActive = isSecondaryRadialVisualMappingActive(tmpSecondaryCtx);
      const starX = radialActive && primaryStar ? primaryStar.x : 0;
      const starY = radialActive && primaryStar ? primaryStar.y : 0;
      const starZ = radialActive && primaryStar ? primaryStar.z : 0;

      astSlotToBeltIdx.length = 0;
      kuiperSlotToBeltIdx.length = 0;
      let astSlot = 0;
      let kupSlot = 0;
      let astActiveCount = 0;
      let kupActiveCount = 0;
      let astMaxR = 0;
      let kupMaxR = 0;

      for (let i = 0; i < belt.length; i++) {
        const obj = belt[i];
        if (!obj) continue;
        if (obj.belt === 'asteroid' && astSlot < MAX_AST_INSTANCES) {
          astSlotToBeltIdx.push(i);
          if (obj.detached) {
            tmpBeltScale.setScalar(0);
            tmpBeltPos.set(0, -99999, 0);
          } else {
            resolveBeltObjectVisualPosition(obj, tmpSecondaryCtx, tmpBeltVisPt);
            tmpBeltScale.setScalar(obj.scale);
            tmpBeltPos.set(tmpBeltVisPt.x, tmpBeltVisPt.y, tmpBeltVisPt.z);
            if (radialActive) {
              const dist = Math.hypot(
                tmpBeltVisPt.x - starX,
                tmpBeltVisPt.y - starY,
                tmpBeltVisPt.z - starZ,
              );
              const extent = dist + Math.max(0, obj.scale) * 1.6;
              if (extent > astMaxR) astMaxR = extent;
              astActiveCount++;
            }
          }
          tmpBeltEuler.set(obj.rotX, obj.rotY, 0);
          tmpBeltQuat.setFromEuler(tmpBeltEuler);
          tmpBeltMatrix.compose(tmpBeltPos, tmpBeltQuat, tmpBeltScale);
          asteroidInstanced.setMatrixAt(astSlot++, tmpBeltMatrix);
        } else if (obj.belt === 'kuiper' && kupSlot < MAX_KUIPER_INSTANCES) {
          kuiperSlotToBeltIdx.push(i);
          if (obj.detached) {
            tmpBeltScale.setScalar(0);
            tmpBeltPos.set(0, -99999, 0);
          } else {
            resolveBeltObjectVisualPosition(obj, tmpSecondaryCtx, tmpBeltVisPt);
            tmpBeltScale.setScalar(obj.scale);
            tmpBeltPos.set(tmpBeltVisPt.x, tmpBeltVisPt.y, tmpBeltVisPt.z);
            if (radialActive) {
              const dist = Math.hypot(
                tmpBeltVisPt.x - starX,
                tmpBeltVisPt.y - starY,
                tmpBeltVisPt.z - starZ,
              );
              const extent = dist + Math.max(0, obj.scale) * 1.6;
              if (extent > kupMaxR) kupMaxR = extent;
              kupActiveCount++;
            }
          }
          tmpBeltEuler.set(obj.rotX, obj.rotY, 0);
          tmpBeltQuat.setFromEuler(tmpBeltEuler);
          tmpBeltMatrix.compose(tmpBeltPos, tmpBeltQuat, tmpBeltScale);
          kuiperInstanced.setMatrixAt(kupSlot++, tmpBeltMatrix);
        }
      }
      asteroidInstanced.count = astSlot;
      asteroidInstanced.instanceMatrix.needsUpdate = true;
      kuiperInstanced.count = kupSlot;
      kuiperInstanced.instanceMatrix.needsUpdate = true;

      if (!asteroidInstanced.boundingSphere) {
        asteroidInstanced.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 560);
      }
      if (!kuiperInstanced.boundingSphere) {
        kuiperInstanced.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1580);
      }
      if (radialActive) {
        asteroidInstanced.boundingSphere.center.set(starX, starY, starZ);
        asteroidInstanced.boundingSphere.radius =
          astActiveCount > 0 ? Math.max(1, astMaxR) : 560;
        kuiperInstanced.boundingSphere.center.set(starX, starY, starZ);
        kuiperInstanced.boundingSphere.radius =
          kupActiveCount > 0 ? Math.max(1, kupMaxR) : 1580;
      } else {
        asteroidInstanced.boundingSphere.center.set(0, 0, 0);
        asteroidInstanced.boundingSphere.radius = 560;
        kuiperInstanced.boundingSphere.center.set(0, 0, 0);
        kuiperInstanced.boundingSphere.radius = 1580;
      }
    };
    syncBeltInstancedMeshes();

    // Rocket thin aiming line + neat small crosshair reticle
    const MAX_PRED_PTS = 160;
    const predPositions = new Float32Array(MAX_PRED_PTS * 3);
    const predGeo = new THREE.BufferGeometry();
    predGeo.setAttribute('position', new THREE.BufferAttribute(predPositions, 3));
    predGeo.setDrawRange(0, 0);
    const predMat = new THREE.LineDashedMaterial({
      color: '#38bdf8',
      dashSize: 3.2,
      gapSize: 2.4,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const predictionLine = new THREE.Line(predGeo, predMat);
    predictionLine.frustumCulled = false;
    predictionLine.visible = false;
    worldGroup.add(predictionLine);

    const aimReticleGroup = new THREE.Group();
    aimReticleGroup.visible = false;
    aimReticleGroup.renderOrder = 14;

    const aimDotGeo = new THREE.CircleGeometry(0.14, 16);
    const aimDotMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96,
      depthTest: false,
      depthWrite: false,
    });
    const aimDotMesh = new THREE.Mesh(aimDotGeo, aimDotMat);
    aimDotMesh.renderOrder = 14;

    const aimRingGeo = new THREE.RingGeometry(0.42, 0.50, 28);
    const aimRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthTest: false,
      depthWrite: false,
    });
    const aimRingMesh = new THREE.Mesh(aimRingGeo, aimRingMat);
    aimRingMesh.renderOrder = 14;

    const aimTickPositions = new Float32Array([
      -0.96, 0, 0, -0.58, 0, 0,
      0.58, 0, 0, 0.96, 0, 0,
      0, -0.96, 0, 0, -0.58, 0,
      0, 0.58, 0, 0, 0.96, 0,
    ]);
    const aimTickGeo = new THREE.BufferGeometry();
    aimTickGeo.setAttribute('position', new THREE.BufferAttribute(aimTickPositions, 3));
    const aimTickMat = new THREE.LineBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.9,
      depthTest: false,
      depthWrite: false,
    });
    const aimTickLines = new THREE.LineSegments(aimTickGeo, aimTickMat);
    aimTickLines.renderOrder = 14;

    aimReticleGroup.add(aimDotMesh, aimRingMesh, aimTickLines);
    worldGroup.add(aimReticleGroup);
    disposables.push(
      predGeo,
      predMat,
      aimDotGeo,
      aimDotMat,
      aimRingGeo,
      aimRingMat,
      aimTickGeo,
      aimTickMat,
    );

    // 1. Background Starfield
    const bgStarCount = 5200;
    const gPos = new Float32Array(bgStarCount * 3);
    const gCol = new Float32Array(bgStarCount * 3);
    const gSize = new Float32Array(bgStarCount);
    const gPhase = new Float32Array(bgStarCount);
    const gSpeed = new Float32Array(bgStarCount);
    const cTemp = new THREE.Color();
    for (let i = 0; i < bgStarCount; i++) {
      const idx = i * 3;
      const r = 3950 + Math.random() * 4200;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      gPos[idx] = r * Math.sin(phi) * Math.cos(theta);
      gPos[idx + 1] = r * Math.cos(phi);
      gPos[idx + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tintRoll = i % 12;
      if (tintRoll < 3) {
        cTemp.set('#c7dfff');
      } else if (tintRoll < 5) {
        cTemp.set('#fff3d1');
      } else if (tintRoll === 5) {
        cTemp.set('#ffd2a6');
      } else {
        cTemp.set('#f1f5f9');
      }
      const bright = 0.35 + Math.pow(Math.random(), 1.6) * 0.65;
      gCol[idx] = cTemp.r * bright;
      gCol[idx + 1] = cTemp.g * bright;
      gCol[idx + 2] = cTemp.b * bright;
      gSize[i] = 1.4 + Math.pow(Math.random(), 2.2) * 3.4;
      gPhase[i] = Math.random() * Math.PI * 2;
      gSpeed[i] = 0.7 + Math.random() * 1.9;
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    gGeo.setAttribute('aColor', new THREE.BufferAttribute(gCol, 3));
    gGeo.setAttribute('aSize', new THREE.BufferAttribute(gSize, 1));
    gGeo.setAttribute('aPhase', new THREE.BufferAttribute(gPhase, 1));
    gGeo.setAttribute('aSpeed', new THREE.BufferAttribute(gSpeed, 1));
    const gMat = createTwinklingStarfieldMaterial(0.76);
    gMat.uniforms.uPixelRatio.value = activePixelRatio;
    scene.add(new THREE.Points(gGeo, gMat));
    disposables.push(gGeo, gMat);

    // 2. Oort Cloud
    const oortCount = 2400;
    const oortBasePos = new Float32Array(oortCount * 3);
    const oortPos = new Float32Array(oortCount * 3);
    const oortCol = new Float32Array(oortCount * 3);
    for (let i = 0; i < oortCount; i++) {
      const idx = i * 3;
      const r = 2150 + Math.random() * 1100;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      oortBasePos[idx] = r * Math.sin(phi) * Math.cos(theta);
      oortBasePos[idx + 1] = r * Math.cos(phi);
      oortBasePos[idx + 2] = r * Math.sin(phi) * Math.sin(theta);

      cTemp.set(i % 3 === 0 ? '#bae6fd' : '#e2e8f0');
      const dim = 0.55 + Math.random() * 0.45;
      oortCol[idx] = cTemp.r * dim;
      oortCol[idx + 1] = cTemp.g * dim;
      oortCol[idx + 2] = cTemp.b * dim;
    }
    oortPos.set(oortBasePos);
    const oortGeo = new THREE.BufferGeometry();
    const oortPosAttr = new THREE.BufferAttribute(oortPos, 3);
    oortGeo.setAttribute('position', oortPosAttr);
    oortGeo.setAttribute('color', new THREE.BufferAttribute(oortCol, 3));
    const oortMat = new THREE.PointsMaterial({
      size: 2.3,
      map: sharpStarTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.02,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: false,
    });
    const oortCloudPoints = new THREE.Points(oortGeo, oortMat);
    worldGroup.add(oortCloudPoints);
    disposables.push(oortGeo, oortMat);

    let oortAnchorX = 0;
    let oortAnchorY = 0;
    let oortAnchorZ = 0;
    const syncOortCloud = () => {
      const primaryStar = bodiesRef.current.find((b) => b.kind === 'sun');
      tmpSecondaryCtx.presetId = activePresetRef.current;
      tmpSecondaryCtx.primaryStar = primaryStar;
      tmpSecondaryCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      const radialActive = isSecondaryRadialVisualMappingActive(tmpSecondaryCtx);
      oortAnchorX = radialActive && primaryStar ? primaryStar.x : 0;
      oortAnchorY = radialActive && primaryStar ? primaryStar.y : 0;
      oortAnchorZ = radialActive && primaryStar ? primaryStar.z : 0;
      oortCloudPoints.position.set(0, 0, 0);
      if (syncOortCloudPositions(oortBasePos, oortPos, tmpSecondaryCtx)) {
        oortPosAttr.needsUpdate = true;
        oortGeo.computeBoundingSphere();
      }
    };
    syncOortCloudRef = syncOortCloud;
    syncOortCloud();

    // 3. Zodiacal Light
    const zodiacalGeo = new THREE.PlaneGeometry(460, 460);
    const zodiacalMat = new THREE.MeshBasicMaterial({
      map: zodiacalGlowTex,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const zodiacalDisk = new THREE.Mesh(zodiacalGeo, zodiacalMat);
    zodiacalDisk.rotation.x = -Math.PI / 2;
    worldGroup.add(zodiacalDisk);
    disposables.push(zodiacalGeo, zodiacalMat);

    // 4. Interplanetary Dust
    const dustCount = 420;
    const ipDustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const idx = i * 3;
      const r = 42 + Math.pow(Math.random(), 0.85) * 285;
      const ang = Math.random() * Math.PI * 2;
      ipDustPos[idx] = Math.cos(ang) * r;
      ipDustPos[idx + 1] = (Math.random() - 0.5) * 18;
      ipDustPos[idx + 2] = Math.sin(ang) * r;
    }
    const ipDustGeo = new THREE.BufferGeometry();
    ipDustGeo.setAttribute('position', new THREE.BufferAttribute(ipDustPos, 3));
    const ipDustMat = new THREE.PointsMaterial({
      size: 1.5,
      color: '#fde68a',
      map: sharpStarTex,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: false,
    });
    const interplanetaryDust = new THREE.Points(ipDustGeo, ipDustMat);
    worldGroup.add(interplanetaryDust);
    disposables.push(ipDustGeo, ipDustMat);

    // 5. Periodic Comets Visuals (rebuilt dynamically when preset changes)
    const cometTailGeo = new THREE.ConeGeometry(1.0, 1.0, 12, 1, true);
    cometTailGeo.translate(0, 0.5, 0);
    disposables.push(cometTailGeo);

    interface CometVisItem {
      grp: THREE.Group;
      comaMat: THREE.SpriteMaterial;
      comaSprite: THREE.Sprite;
      tailMesh: THREE.Mesh;
      tailMat: THREE.MeshBasicMaterial;
      nucMat: THREE.MeshBasicMaterial;
    }
    const cometHitMat = new THREE.MeshBasicMaterial({visible: false});
    disposables.push(cometHitMat);
    const cometVisuals: CometVisItem[] = [];
    let cometPickTargets: THREE.Object3D[] = [];
    const tmpCometVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const rebuildCometVisuals = () => {
      cometPickTargets = [];
      while (cometVisuals.length > 0) {
        const cv = cometVisuals.pop()!;
        worldGroup.remove(cv.grp);
        cv.nucMat.dispose();
        cv.comaMat.dispose();
        cv.tailMat.dispose();
      }
      const primaryStar = bodiesRef.current.find((b) => b.kind === 'sun');
      tmpSecondaryCtx.presetId = activePresetRef.current;
      tmpSecondaryCtx.primaryStar = primaryStar;
      tmpSecondaryCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;

      for (const c of cometsRef.current) {
        const grp = new THREE.Group();
        resolveCometVisualPosition(c, tmpSecondaryCtx, tmpCometVisPos);
        grp.position.set(tmpCometVisPos.x, tmpCometVisPos.y, tmpCometVisPos.z);

        const nucMat = new THREE.MeshBasicMaterial({color: c.color});
        const nucMesh = new THREE.Mesh(sphereGeo, nucMat);
        nucMesh.scale.setScalar(c.radius);
        nucMesh.userData.cometId = c.id;
        grp.add(nucMesh);

        const hitMesh = new THREE.Mesh(sphereGeo, cometHitMat);
        hitMesh.scale.setScalar(Math.max(2.4, c.radius * 3.8));
        hitMesh.userData.cometId = c.id;
        grp.add(hitMesh);
        cometPickTargets.push(hitMesh);

        const comaMat = new THREE.SpriteMaterial({
          map: sunGlowTex,
          color: c.tailColor,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const comaSprite = new THREE.Sprite(comaMat);
        comaSprite.scale.setScalar(c.radius * 4.5);
        grp.add(comaSprite);

        const tailMat = new THREE.MeshBasicMaterial({
          color: c.tailColor,
          transparent: true,
          opacity: 0.26,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const tailMesh = new THREE.Mesh(cometTailGeo, tailMat);
        tailMesh.visible = false;
        grp.add(tailMesh);

        worldGroup.add(grp);
        cometVisuals.push({grp, comaMat, comaSprite, tailMesh, tailMat, nucMat});
      }
    };
    rebuildCometVisuals();

    const tmpCometAntiSun = new THREE.Vector3();
    const tmpUpAxis = new THREE.Vector3(0, 1, 0);

    // Debris particle system (Stage D2 per-particle profile, size, opacity, & cooling ShaderMaterial)
    const particlePositions = new Float32Array(MAX_PARTICLES * 3);
    const particleHotColors = new Float32Array(MAX_PARTICLES * 3);
    const particleCoolColors = new Float32Array(MAX_PARTICLES * 3);
    const particleSizes = new Float32Array(MAX_PARTICLES);
    const particleAlphas = new Float32Array(MAX_PARTICLES);
    const particleProfiles = new Float32Array(MAX_PARTICLES);
    const particleAgeFracs = new Float32Array(MAX_PARTICLES);

    const particleGeo = new THREE.BufferGeometry();
    const pPosAttr = new THREE.BufferAttribute(particlePositions, 3);
    const pHotColAttr = new THREE.BufferAttribute(particleHotColors, 3);
    const pCoolColAttr = new THREE.BufferAttribute(particleCoolColors, 3);
    const pSizeAttr = new THREE.BufferAttribute(particleSizes, 1);
    const pAlphaAttr = new THREE.BufferAttribute(particleAlphas, 1);
    const pProfileAttr = new THREE.BufferAttribute(particleProfiles, 1);
    const pAgeFracAttr = new THREE.BufferAttribute(particleAgeFracs, 1);
    particleGeo.setAttribute('position', pPosAttr);
    particleGeo.setAttribute('aHotColor', pHotColAttr);
    particleGeo.setAttribute('aCoolColor', pCoolColAttr);
    particleGeo.setAttribute('aSize', pSizeAttr);
    particleGeo.setAttribute('aOpacity', pAlphaAttr);
    particleGeo.setAttribute('aProfile', pProfileAttr);
    particleGeo.setAttribute('aAgeFrac', pAgeFracAttr);
    particleGeo.setDrawRange(0, 0);
    let prevRenderedParticleCount = 0;

    const particleShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uProjectionScale: {
          value: (height * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)),
        },
        uPixelRatio: {value: activePixelRatio},
        uSmokeMap: {value: cosmicSmokeTex},
      },
      vertexShader: `
        attribute vec3 aHotColor;
        attribute vec3 aCoolColor;
        attribute float aSize;
        attribute float aOpacity;
        attribute float aProfile;
        attribute float aAgeFrac;

        uniform float uProjectionScale;
        uniform float uPixelRatio;

        varying vec3 vHotColor;
        varying vec3 vCoolColor;
        varying float vOpacity;
        varying float vProfile;
        varying float vAgeFrac;

        void main() {
          vHotColor = aHotColor;
          vCoolColor = aCoolColor;
          vProfile = aProfile;
          vAgeFrac = aAgeFrac;

          float safeSize = max(0.0, aSize);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          float rawPx = safeSize * (uProjectionScale / max(1.5, -mvPos.z)) * uPixelRatio;
          float minPx = 1.6 * uPixelRatio;
          float maxPx = 28.0 * uPixelRatio;
          if (aProfile > 0.5 && aProfile < 1.5) {
            minPx = 2.2 * uPixelRatio;
            maxPx = 46.0 * uPixelRatio;
          } else if (aProfile >= 1.5 && aProfile < 2.5) {
            minPx = 2.8 * uPixelRatio;
            maxPx = 68.0 * uPixelRatio;
          } else if (aProfile >= 2.5) {
            minPx = 2.0 * uPixelRatio;
            maxPx = 38.0 * uPixelRatio;
          }
          float activeFlag = step(0.002, aOpacity) * step(0.0001, safeSize);
          float subPxFade = clamp(rawPx / max(0.01, minPx), 0.38, 1.0);
          vOpacity = clamp(aOpacity * subPxFade, 0.0, 1.0);
          gl_PointSize = clamp(rawPx, minPx, maxPx) * activeFlag;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSmokeMap;

        varying vec3 vHotColor;
        varying vec3 vCoolColor;
        varying float vOpacity;
        varying float vProfile;
        varying float vAgeFrac;

        void main() {
          if (vOpacity <= 0.002) discard;

          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;

          float smokeTex = texture2D(uSmokeMap, gl_PointCoord).a;
          float coolT = smoothstep(0.06, 0.92, clamp(vAgeFrac, 0.0, 1.0));
          vec3 baseCol = mix(vHotColor, vCoolColor, coolT);

          vec3 outRgb = vec3(0.0);
          float outAlpha = 0.0;

          if (vProfile < 0.5) {
            // Spark: sharp hot core + tiny cross flare, additive
            float core = exp(-d * d * 13.0);
            float flareX = exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 6.5);
            float flareY = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 6.5);
            float halo = pow(1.0 - d, 2.8) * 0.28;
            float intensity = (core * 1.35 + (flareX + flareY) * 0.35 + halo) * vOpacity;
            vec3 hotTint = mix(baseCol, vec3(1.0), core * 0.55 * (1.0 - coolT * 0.6));
            outRgb = hotTint * intensity;
            outAlpha = 0.0;
          } else if (vProfile < 1.5) {
            // Plasma: bright glowing core + soft luminous corona
            float core = exp(-d * d * 7.0);
            float corona = pow(1.0 - d, 1.85) * 0.65 * (0.7 + 0.3 * smokeTex);
            float intensity = (core * 1.12 + corona) * vOpacity;
            vec3 hotTint = mix(baseCol, vec3(1.0, 0.97, 0.9), core * 0.45 * (1.0 - coolT * 0.5));
            outRgb = hotTint * intensity;
            outAlpha = 0.03 * clamp(vOpacity, 0.0, 1.0);
          } else if (vProfile < 2.5) {
            // Dust: soft diffuse translucent smoke puff (no additive white-out)
            float softDisk = smoothstep(1.0, 0.08, d);
            float wisp = 0.58 + 0.42 * smokeTex;
            float a = softDisk * softDisk * wisp * vOpacity;
            outRgb = baseCol * a * 0.72;
            outAlpha = a;
          } else {
            // Ejecta: hot molten fragment core transitioning to cooling ember glow
            float kernel = exp(-d * d * 9.5);
            float rim = pow(1.0 - d, 1.65) * 0.52;
            float lum = mix(1.22, 0.65, coolT);
            vec3 col = mix(baseCol * lum, vec3(1.0, 0.95, 0.85), kernel * 0.4 * (1.0 - coolT));
            float intensity = (kernel + rim) * vOpacity;
            outRgb = col * intensity;
            outAlpha = clamp(pow(1.0 - d, 2.0) * vOpacity * 0.22, 0.0, 0.5);
          }

          gl_FragColor = vec4(outRgb, outAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const particleSystem = new THREE.Points(particleGeo, particleShaderMat);
    particleSystem.frustumCulled = false;
    worldGroup.add(particleSystem);
    disposables.push(particleGeo, particleShaderMat);

    // Shockwaves (Stage D2: camera-independent world-space plane orientation)
    const shockwaveGroup = new THREE.Group();
    worldGroup.add(shockwaveGroup);
    const shockwaveGeo = new THREE.RingGeometry(0.88, 1.0, 56);
    disposables.push(shockwaveGeo);
    const shockwaveMeshes: THREE.Mesh[] = [];

    // Pooled Dynamic Blast PointLights (physically travel & illuminate planets across the system)
    const blastLights = Array.from({length: 4}, () => {
      const light = new THREE.PointLight('#fb923c', 0, 1200, 0.25);
      worldGroup.add(light);
      return {
        light,
        life: 0,
        maxLife: 1.5,
        peakIntensity: 0,
        startDist: 40,
        maxDist: 1600,
        priority: 1 as VisualEffectPriority,
      };
    });

    // Pooled 3D Procedural Fireball Envelopes (Stage D2: layered inner plasma core + turbulent outer plasma shell)
    const fireballPool = Array.from({length: 6}, (_, fbIdx) => {
      const grp = new THREE.Group();
      grp.visible = false;
      const seed = (fbIdx + 1) * 3.17;
      const coreMat = new THREE.ShaderMaterial({
        uniforms: {
          uHotColor: {value: new THREE.Color('#fffbeb')},
          uMidColor: {value: new THREE.Color('#fb923c')},
          uOpacity: {value: 1.0},
          uAge: {value: 0.0},
          uTime: {value: 0.0},
          uSeed: {value: seed},
        },
        vertexShader: `
          varying vec3 vObjPos;
          varying vec3 vNormalDir;
          varying vec3 vViewDir;
          void main() {
            vObjPos = position;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormalDir = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uHotColor;
          uniform vec3 uMidColor;
          uniform float uOpacity;
          uniform float uAge;
          uniform float uTime;
          uniform float uSeed;
          varying vec3 vObjPos;
          varying vec3 vNormalDir;
          varying vec3 vViewDir;
          void main() {
            float age = clamp(uAge, 0.0, 1.0);
            float ndotv = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
            float feather = pow(clamp(ndotv, 0.0, 1.0), 1.65);
            float boil = 0.85 + 0.15 * sin(vObjPos.x * 9.0 + uTime * 11.0 + uSeed) * cos(vObjPos.y * 8.5 - uTime * 9.0);
            float alpha = feather * boil * uOpacity;
            if (alpha <= 0.004) discard;
            vec3 col = mix(uHotColor, uMidColor, smoothstep(0.15, 0.9, age));
            float glow = mix(1.35, 0.72, age);
            vec3 outRgb = min(vec3(1.65), col * glow * alpha);
            gl_FragColor = vec4(outRgb, clamp(alpha * 0.25, 0.0, 0.45));
          }
        `,
        transparent: true,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        depthWrite: false,
      });

      const shellMat = new THREE.ShaderMaterial({
        uniforms: {
          uHotColor: {value: new THREE.Color('#fffbeb')},
          uMidColor: {value: new THREE.Color('#ff6b1a')},
          uCoolColor: {value: new THREE.Color('#572415')},
          uOpacity: {value: 0.9},
          uAge: {value: 0.0},
          uTime: {value: 0.0},
          uSeed: {value: seed},
        },
        vertexShader: `
          uniform float uTime;
          uniform float uAge;
          uniform float uSeed;
          varying vec3 vObjPos;
          varying vec3 vNormalDir;
          varying vec3 vViewDir;

          float hash3(vec3 p) {
            p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }

          float noise3(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(hash3(i + vec3(0.0, 0.0, 0.0)), hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
                  mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
              mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
                  mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
              f.z
            );
          }

          void main() {
            float n = noise3(position * 2.5 + vec3(uTime * 2.1 + uSeed, -uTime * 1.4, uSeed * 1.7));
            float n2 = noise3(position * 5.1 - vec3(uTime * 2.8, uTime * 1.9, uSeed));
            float turb = (n * 0.65 + n2 * 0.35) - 0.48;
            float dispAmp = 0.08 + 0.16 * clamp(uAge, 0.0, 1.0);
            vec3 displaced = position + normal * (turb * dispAmp);
            vObjPos = displaced;
            vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
            vNormalDir = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uHotColor;
          uniform vec3 uMidColor;
          uniform vec3 uCoolColor;
          uniform float uOpacity;
          uniform float uAge;
          uniform float uTime;
          uniform float uSeed;
          varying vec3 vObjPos;
          varying vec3 vNormalDir;
          varying vec3 vViewDir;

          float hash3(vec3 p) {
            p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }

          float noise3(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(hash3(i + vec3(0.0, 0.0, 0.0)), hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
                  mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
              mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
                  mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
              f.z
            );
          }

          float fbm3(vec3 p) {
            float v = 0.0;
            float a = 0.52;
            for (int i = 0; i < 3; i++) {
              v += a * noise3(p);
              p = p * 2.07 + vec3(13.1, 7.7, 5.3);
              a *= 0.48;
            }
            return v;
          }

          void main() {
            float age = clamp(uAge, 0.0, 1.0);
            float ndotv = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
            float centerWeight = pow(clamp(ndotv, 0.0, 1.0), 0.72);
            vec3 flow = vec3(uTime * 1.9 + uSeed, -uTime * 1.35, uTime * 0.9 - uSeed);
            float f1 = fbm3(vObjPos * 2.9 + flow);
            float f2 = fbm3(vObjPos * 5.6 - flow * 1.25 + vec3(f1 * 1.4));
            float filament = clamp(f1 * 0.6 + f2 * 0.4, 0.0, 1.0);

            float erosion = smoothstep(0.18 + age * 0.36, 0.86, filament + centerWeight * 0.32);
            float alpha = centerWeight * erosion * uOpacity;
            if (alpha <= 0.004) discard;

            float heat = clamp((filament * 0.75 + centerWeight * 0.35) * (1.0 - age * 0.78), 0.0, 1.0);
            vec3 col = mix(uCoolColor, uMidColor, smoothstep(0.12, 0.55, heat));
            col = mix(col, uHotColor, smoothstep(0.55, 0.92, heat));

            float emissiveBoost = mix(0.62, 1.38, smoothstep(0.45, 0.95, heat));
            vec3 outRgb = min(vec3(1.65), col * emissiveBoost * alpha);
            float outAlpha = clamp(alpha * mix(0.82, 0.32, smoothstep(0.45, 0.9, heat)), 0.0, 0.9);
            gl_FragColor = vec4(outRgb, outAlpha);
          }
        `,
        transparent: true,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const coreMesh = new THREE.Mesh(sphereGeo, coreMat);
      coreMesh.scale.setScalar(0.54);
      const shellMesh = new THREE.Mesh(sphereGeo, shellMat);
      grp.add(shellMesh, coreMesh);
      worldGroup.add(grp);
      disposables.push(coreMat, shellMat);
      return {
        grp,
        coreMesh,
        coreMat,
        shellMat,
        seed,
        age: 0,
        duration: 0.75,
        maxRadius: 12,
        aspectZ: 1,
        priority: 1 as VisualEffectPriority,
        active: false,
      };
    });

    // Pooled Long-Range Volumetric Space Waves + Diffusing Cosmic Smoke/Dust (Perbaikan 4)
    const spaceWaveRingGeo = new THREE.RingGeometry(0.74, 1.0, 64);
    disposables.push(spaceWaveRingGeo);

    interface SpaceBlastWaveSlot {
      grp: THREE.Group;
      shellMesh: THREE.Mesh;
      shellMat: THREE.ShaderMaterial;
      haloMesh: THREE.Mesh;
      haloMat: THREE.MeshBasicMaterial;
      mistSprites: Array<{
        sprite: THREE.Sprite;
        mat: THREE.SpriteMaterial;
        dirX: number;
        dirY: number;
        dirZ: number;
        speedMul: number;
        baseScale: number;
      }>;
      x: number;
      y: number;
      z: number;
      color: THREE.Color;
      age: number;
      duration: number;
      startRadius: number;
      currentRadius: number;
      maxRadius: number;
      peakGlow: number;
      priority: VisualEffectPriority;
      active: boolean;
    }

    const spaceBlastWaves: SpaceBlastWaveSlot[] = Array.from({length: 6}, () => {
      const grp = new THREE.Group();
      grp.visible = false;

      const shellMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: {value: new THREE.Color('#c084fc')},
          uOpacity: {value: 0.0},
          uTime: {value: 0.0},
        },
        vertexShader: `
          varying vec3 vNormalDir;
          varying vec3 vViewDir;
          void main() {
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormalDir = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uTime;
          varying vec3 vNormalDir;
          varying vec3 vViewDir;
          void main() {
            float ndotv = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
            float rim = pow(1.0 - clamp(ndotv, 0.0, 1.0), 2.35);
            float shimmer = 0.85 + 0.15 * sin(uTime * 7.0 + vNormalDir.y * 9.0);
            float alpha = clamp((rim * 0.85 + 0.08) * uOpacity * shimmer, 0.0, 0.92);
            gl_FragColor = vec4(min(vec3(1.55), uColor * (1.05 + rim * 0.85)), alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const shellMesh = new THREE.Mesh(sphereGeo, shellMat);

      const haloMat = new THREE.MeshBasicMaterial({
        color: '#e879f9',
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const haloMesh = new THREE.Mesh(spaceWaveRingGeo, haloMat);
      grp.add(shellMesh, haloMesh);
      disposables.push(shellMat, haloMat);

      const mistSprites = Array.from({length: 18}, (_, mIdx) => {
        const theta = (mIdx / 18) * Math.PI * 2 + (mIdx % 3) * 0.25;
        const elev = ((mIdx % 5) - 2) * 0.28;
        const cosE = Math.cos(elev);
        const sMat = new THREE.SpriteMaterial({
          map: cosmicSmokeTex,
          color: '#c4b5fd',
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sprite = new THREE.Sprite(sMat);
        grp.add(sprite);
        disposables.push(sMat);
        return {
          sprite,
          mat: sMat,
          dirX: Math.cos(theta) * cosE,
          dirY: Math.sin(elev),
          dirZ: Math.sin(theta) * cosE,
          speedMul: 0.55 + ((mIdx * 37) % 100) / 145,
          baseScale: 8 + ((mIdx * 19) % 14),
        };
      });

      worldGroup.add(grp);
      return {
        grp,
        shellMesh,
        shellMat,
        haloMesh,
        haloMat,
        mistSprites,
        x: 0,
        y: 0,
        z: 0,
        color: new THREE.Color('#c084fc'),
        age: 0,
        duration: 4.5,
        startRadius: 6,
        currentRadius: 6,
        maxRadius: 900,
        peakGlow: 1.0,
        priority: 1 as VisualEffectPriority,
        active: false,
      };
    });

    const toolRingGeo = new THREE.RingGeometry(0.84, 1.0, 48);
    disposables.push(toolRingGeo);
    const toolRingPool = Array.from({length: 18}, () => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(toolRingGeo, mat);
      mesh.visible = false;
      worldGroup.add(mesh);
      disposables.push(mat);
      return {
        mesh,
        mat,
        active: false,
        age: 0,
        delaySec: 0,
        duration: 0.5,
        startScale: 1,
        endScale: 3,
        peakOpacity: 0.65,
        priority: 1 as VisualEffectPriority,
        x: 0,
        y: 0,
        z: 0,
        followBodyId: undefined as string | undefined,
        normalX: 0,
        normalY: 1,
        normalZ: 0,
      };
    });

    const meteorEntryGlowPool = Array.from({length: 4}, () => {
      const mat = new THREE.SpriteMaterial({
        map: sunGlowTex,
        color: '#fdba74',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      worldGroup.add(sprite);
      disposables.push(mat);
      return {sprite, mat};
    });
    let meteorEntryGlowCursor = 0;

    const supernovaSequences = Array.from({length: 2}, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      radius: 24,
      intensity: 3.4,
      color: '#fde047',
      age: 0,
      duration: 4.2,
      priority: 4 as VisualEffectPriority,
      emittedPlasmaStage: false,
      emittedStage1: false,
      emittedStage2: false,
    }));

    const bhSwallowTracker = new Map<string, {count: number; lastMs: number}>();

    const tmpBlastBodyById = new Map<string, CelestialBody>();
    const tmpBlastEffectCtx: EffectVisualPositionContext = {
      presetId: 'solar',
      primaryStar: undefined,
      bodyById: tmpBlastBodyById,
      enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
      coordSpace: 'physics',
    };
    const tmpBlastResult: BlastVisualPositionResult = {
      visX: 0,
      visY: 0,
      visZ: 0,
      physX: 0,
      physY: 0,
      physZ: 0,
    };

    const tmpSwZAxis = new THREE.Vector3(0, 0, 1);
    const tmpSwNormal = new THREE.Vector3(0, 1, 0);
    const tmpSwNormalPt: Vec3Point = {x: 0, y: 1, z: 0};
    const tmpBlastHotColor = new THREE.Color('#fffbeb');
    const tmpBlastMidColor = new THREE.Color('#fb923c');
    const tmpBlastCoolColor = new THREE.Color('#572415');
    const tmpParticleRenderOut: ParticleRenderState = {
      profile: 'plasma',
      profileCode: 1,
      worldSize: 1,
      opacity: 0,
      ageFrac: 0,
      hotR: 1,
      hotG: 1,
      hotB: 1,
      coolR: 0.5,
      coolG: 0.25,
      coolB: 0.1,
    };

    const spawnToolRing = (opts: {
      x: number;
      y: number;
      z: number;
      startScale: number;
      endScale: number;
      color: string;
      peakOpacity: number;
      duration: number;
      delaySec?: number;
      followBodyId?: string;
      normal?: Readonly<Vec3Point>;
      priority?: VisualEffectPriority;
      replaceSameFollowKey?: boolean;
    }) => {
      const ringPriority: VisualEffectPriority = opts.priority ?? 1;
      let slotIdx = -1;
      if (opts.replaceSameFollowKey && opts.followBodyId) {
        slotIdx = toolRingPool.findIndex(
          (s) => s.active && s.followBodyId === opts.followBodyId && s.priority <= ringPriority,
        );
      }
      if (slotIdx < 0) {
        slotIdx = selectPooledSlotIndex(
          toolRingPool,
          (s) => s.active,
          (s) => s.priority,
          (s) => s.age / Math.max(0.05, s.duration),
          ringPriority,
        );
      }
      if (slotIdx < 0) return;
      const slot = toolRingPool[slotIdx];
      slot.active = true;
      slot.age = 0;
      slot.delaySec = opts.delaySec ?? 0;
      slot.duration = Math.max(0.12, opts.duration);
      slot.startScale = Math.max(0.15, opts.startScale);
      slot.endScale = Math.max(0.15, opts.endScale);
      slot.peakOpacity = Math.max(0.05, Math.min(1, opts.peakOpacity));
      slot.priority = ringPriority;
      slot.x = opts.x;
      slot.y = opts.y;
      slot.z = opts.z;
      slot.followBodyId = opts.followBodyId;
      const n = opts.normal;
      const nLen = n ? Math.hypot(n.x, n.y, n.z) : 0;
      if (n && Number.isFinite(nLen) && nLen > 1e-5) {
        slot.normalX = n.x / nLen;
        slot.normalY = n.y / nLen;
        slot.normalZ = n.z / nLen;
      } else {
        slot.normalX = 0;
        slot.normalY = 1;
        slot.normalZ = 0;
      }
      slot.mat.color.set(opts.color);
      slot.mat.opacity = slot.delaySec <= 0 ? slot.peakOpacity : 0;
      slot.mesh.visible = slot.delaySec <= 0;
      slot.mesh.position.set(slot.x, slot.y, slot.z);
      slot.mesh.scale.setScalar(slot.startScale);
      slot.mesh.quaternion.identity();
      tmpSwNormal.set(slot.normalX, slot.normalY, slot.normalZ);
      slot.mesh.quaternion.setFromUnitVectors(tmpSwZAxis, tmpSwNormal);
    };

    const triggerToolIndicator = (opts: {
      kind: ToolIndicatorKind;
      x: number;
      y: number;
      z: number;
      radius: number;
      color?: string;
      coordSpace?: EffectCoordSpace;
      bodyId?: string;
      normal?: Vec3Point;
    }) => {
      const indBodies = bodiesRef.current;
      const indStar = indBodies.find((b) => b.kind === 'sun');
      const sourceBody = opts.bodyId
        ? indBodies.find((b) => b.id === opts.bodyId)
        : undefined;
      tmpBlastEffectCtx.presetId = activePresetRef.current;
      tmpBlastEffectCtx.primaryStar = indStar;
      tmpBlastEffectCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      tmpBlastEffectCtx.coordSpace = opts.coordSpace ?? 'physics';
      if (sourceBody?.parentId && isSecondaryRadialVisualMappingActive(tmpBlastEffectCtx)) {
        tmpBlastBodyById.clear();
        for (let i = 0; i < indBodies.length; i++) {
          tmpBlastBodyById.set(indBodies[i].id, indBodies[i]);
        }
      }
      resolveBlastVisualPosition(
        opts.x,
        opts.y,
        opts.z,
        tmpBlastEffectCtx,
        sourceBody,
        tmpBlastResult,
      );
      const visR = sourceBody
        ? getBodyVisualRadius(sourceBody)
        : Math.max(0.8, opts.radius);
      const spec = getToolIndicatorVisualSpec(opts.kind, opts.color, visR);

      if (opts.kind === 'bh_spawn') {
        const bhBehavior = computeBlackHoleVisualBehavior('spawn');
        const lightIdx = selectPooledSlotIndex(
          blastLights,
          (s) => s.life > 0,
          (s) => s.priority,
          (s) => 1 - s.life / Math.max(0.01, s.maxLife),
          2,
        );
        if (lightIdx >= 0) {
          const slot = blastLights[lightIdx];
          slot.priority = 2;
          slot.light.position.set(tmpBlastResult.visX, tmpBlastResult.visY, tmpBlastResult.visZ);
          slot.light.color.set(bhBehavior.ringColorPrimary);
          slot.peakIntensity = 7.5;
          slot.light.intensity = 7.5;
          slot.startDist = Math.max(12, visR * 2);
          slot.maxDist = Math.max(85, visR * 12);
          slot.light.distance = slot.startDist;
          slot.maxLife = 0.78;
          slot.life = 0.78;
        }

        spawnToolRing({
          x: tmpBlastResult.visX,
          y: tmpBlastResult.visY,
          z: tmpBlastResult.visZ,
          startScale: visR * spec.startScaleMul,
          endScale: visR * spec.endScaleMul,
          color: bhBehavior.ringColorPrimary,
          peakOpacity: spec.peakOpacity,
          duration: spec.durationSec,
          followBodyId: opts.bodyId,
          normal: {x: 0.14, y: 0.96, z: 0.24},
          priority: 2,
        });
        spawnToolRing({
          x: tmpBlastResult.visX,
          y: tmpBlastResult.visY,
          z: tmpBlastResult.visZ,
          startScale: visR * 1.15,
          endScale: visR * 2.25,
          color: bhBehavior.ringColorSecondary,
          peakOpacity: 0.42,
          duration: 0.56,
          delaySec: 0.14,
          followBodyId: opts.bodyId,
          normal: opts.normal,
          priority: 2,
        });
        const bhEntry = opts.bodyId ? bodyMeshes.get(opts.bodyId) : undefined;
        bhEntry?.blackHoleBundle?.triggerFeedSurge?.(bhBehavior.feedSurgeIntensity);
        const particles = particlesRef.current;
        const pLimit = getParticleHeadroomLimit(2);
        for (let k = 0; k < 16 && particles.length < pLimit; k++) {
          const ang = (k / 16) * Math.PI * 2;
          const rStart = visR * (2.3 + (k % 3) * 0.55);
          const tanSpd = 2.6 + (k % 3) * 0.8;
          const inSpd = 3.2 + (k % 2) * 1.4;
          const p: DebrisParticle = {
            x: opts.x + Math.cos(ang) * rStart,
            y: opts.y + ((k % 3) - 1) * visR * 0.25,
            z: opts.z + Math.sin(ang) * rStart,
            vx: -Math.cos(ang) * inSpd - Math.sin(ang) * tanSpd,
            vy: -((k % 3) - 1) * 0.8,
            vz: -Math.sin(ang) * inSpd + Math.cos(ang) * tanSpd,
            size: 0.72,
            life: 0.62,
            maxLife: 0.62,
            decayRate: 1.15,
            color: k % 2 === 0 ? bhBehavior.ringColorPrimary : bhBehavior.ringColorSecondary,
          };
          particleVisualMetadataMap.set(p, PARTICLE_META_PHYSICS_PLASMA);
          particles.push(p);
        }
        return;
      }

      spawnToolRing({
        x: tmpBlastResult.visX,
        y: tmpBlastResult.visY,
        z: tmpBlastResult.visZ,
        startScale: visR * spec.startScaleMul,
        endScale: visR * spec.endScaleMul,
        color: spec.ringColorHex,
        peakOpacity: spec.peakOpacity,
        duration: spec.durationSec,
        followBodyId: opts.bodyId,
        normal: opts.normal,
        priority: 1,
        replaceSameFollowKey: opts.kind === 'inspect' || opts.kind === 'follow',
      });

      if (opts.kind === 'follow') {
        spawnToolRing({
          x: tmpBlastResult.visX,
          y: tmpBlastResult.visY,
          z: tmpBlastResult.visZ,
          startScale: visR * 1.78,
          endScale: visR * 1.24,
          color: '#38bdf8',
          peakOpacity: 0.34,
          duration: 0.32,
          delaySec: 0.1,
          followBodyId: opts.bodyId,
          normal: opts.normal,
          priority: 1,
        });
      }
    };

    const triggerVisualBlast = (
      x: number,
      y: number,
      z: number,
      radius: number,
      colorHex: string,
      intensity: number,
      options?: TriggerBlastOptions,
    ) => {
      const blastBodies = bodiesRef.current;
      const blastPrimaryStar = blastBodies.find((b) => b.kind === 'sun');
      tmpBlastEffectCtx.presetId = activePresetRef.current;
      tmpBlastEffectCtx.primaryStar = blastPrimaryStar;
      tmpBlastEffectCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      tmpBlastEffectCtx.coordSpace = options?.coordSpace ?? 'physics';
      if (
        options?.sourceBody?.parentId &&
        isSecondaryRadialVisualMappingActive(tmpBlastEffectCtx)
      ) {
        tmpBlastBodyById.clear();
        for (let i = 0; i < blastBodies.length; i++) {
          tmpBlastBodyById.set(blastBodies[i].id, blastBodies[i]);
        }
      }
      resolveBlastVisualPosition(
        x,
        y,
        z,
        tmpBlastEffectCtx,
        options?.sourceBody,
        tmpBlastResult,
      );
      const visX = tmpBlastResult.visX;
      const visY = tmpBlastResult.visY;
      const visZ = tmpBlastResult.visZ;

      const resolvedTargetVisR =
        options?.targetVisualRadius ??
        (options?.sourceBody ? getBodyVisualRadius(options.sourceBody) : undefined);

      const scalePlan = computeBoundedBlastVisualScale({
        eventKind: options?.eventKind,
        physicalRadius: radius,
        intensity,
        targetVisualRadius: resolvedTargetVisR,
      });

      const priority = getBlastEventPriority(options?.eventKind, options?.audioCategory);
      let activeFireballCount = 0;
      for (let i = 0; i < fireballPool.length; i++) {
        if (fireballPool[i].active) activeFireballCount++;
      }
      const crowdingAtten = priority <= 2 && activeFireballCount >= 3 ? 0.82 : 1.0;

      const rocketSpec =
        options?.eventKind === 'rocket'
          ? getRocketVisualIdentity(options.rocketVariant, false)
          : null;
      const isBlackHoleEvent =
        options?.eventKind === 'bh_swallow' || options?.eventKind === 'bh_mega';
      const bhBehavior = isBlackHoleEvent
        ? computeBlackHoleVisualBehavior(
            options?.eventKind === 'bh_mega' ? 'bh_mega' : 'bh_swallow',
          )
        : null;
      const explosionProfile =
        options?.eventKind === 'free_explode'
          ? computeExplosionToolProfile('free_explode')
          : options?.eventKind === 'shatter'
            ? computeExplosionToolProfile(
                options?.laserColor ? 'laser_shatter' : 'body_shatter',
                options?.laserColor,
              )
            : null;

      const effectiveColorHex =
        options?.laserColor && explosionProfile
          ? explosionProfile.primaryHex
          : colorHex;

      const lightPeakMul = (rocketSpec ? Math.max(0.65, rocketSpec.impactLightMul) : 1) * crowdingAtten;
      const lightIdx = selectPooledSlotIndex(
        blastLights,
        (s) => s.life > 0,
        (s) => s.priority,
        (s) => 1 - s.life / Math.max(0.01, s.maxLife),
        priority,
      );
      if (lightIdx >= 0) {
        const slot = blastLights[lightIdx];
        slot.priority = priority;
        slot.light.position.set(visX, visY, visZ);
        slot.light.color.set(effectiveColorHex);
        slot.peakIntensity = Math.min(34, scalePlan.lightPeakIntensity * lightPeakMul);
        slot.light.intensity = slot.peakIntensity;
        slot.startDist = Math.max(12, Math.min(48, radius * 1.8));
        slot.maxDist = scalePlan.lightMaxDist;
        slot.light.distance = slot.startDist;
        slot.maxLife = scalePlan.lightMaxLife;
        slot.life = slot.maxLife;
      }

      // Stage D3: Black Hole events NEVER spawn spherical planetary explosion fireballs
      if (!bhBehavior) {
        const fbIdx = selectPooledSlotIndex(
          fireballPool,
          (s) => s.active,
          (s) => s.priority,
          (s) => s.age / Math.max(0.05, s.duration),
          priority,
        );
        if (fbIdx >= 0) {
          const fb = fireballPool[fbIdx];
          deriveBlastPaletteColors(
            effectiveColorHex,
            options?.eventKind,
            tmpBlastHotColor,
            tmpBlastMidColor,
            tmpBlastCoolColor,
          );
          if (rocketSpec) {
            tmpBlastCoolColor.set(rocketSpec.impactCoolColor);
          } else if (explosionProfile) {
            tmpBlastCoolColor.set(explosionProfile.coolHex);
          }
          const fbDurMul = rocketSpec ? Math.max(0.55, rocketSpec.impactFlashDurationMul) : 1;
          const aspectZ =
            options?.aspectZ ??
            (options?.eventKind === 'split'
              ? 0.48
              : explosionProfile
                ? explosionProfile.fireballAspectZ
                : 1.0);
          fb.active = true;
          fb.priority = priority;
          fb.age = 0;
          fb.duration = scalePlan.fireballDuration * fbDurMul;
          fb.maxRadius = scalePlan.fireballMaxRadius;
          fb.aspectZ = aspectZ;
          fb.grp.visible = true;
          fb.grp.position.set(visX, visY, visZ);
          if (options?.planeNormal && aspectZ < 0.99) {
            const pn = options.planeNormal;
            const pLen = Math.hypot(pn.x, pn.y, pn.z);
            if (Number.isFinite(pLen) && pLen > 1e-5) {
              tmpSwNormal.set(pn.x / pLen, pn.y / pLen, pn.z / pLen);
              fb.grp.quaternion.setFromUnitVectors(tmpSwZAxis, tmpSwNormal);
            } else {
              fb.grp.quaternion.identity();
            }
          } else {
            fb.grp.quaternion.identity();
          }
          const initScale = Math.max(0.45, scalePlan.fireballMaxRadius * 0.2);
          fb.grp.scale.set(initScale, initScale, initScale * fb.aspectZ);
          fb.coreMesh.scale.setScalar(0.54);
          fb.coreMat.uniforms.uHotColor.value.copy(tmpBlastHotColor);
          fb.coreMat.uniforms.uMidColor.value.copy(tmpBlastMidColor);
          fb.coreMat.uniforms.uOpacity.value = 1.0 * crowdingAtten;
          fb.coreMat.uniforms.uAge.value = 0.0;
          fb.coreMat.uniforms.uTime.value = performance.now() * 0.001;
          fb.shellMat.uniforms.uHotColor.value.copy(tmpBlastHotColor);
          fb.shellMat.uniforms.uMidColor.value.copy(tmpBlastMidColor);
          fb.shellMat.uniforms.uCoolColor.value.copy(tmpBlastCoolColor);
          fb.shellMat.uniforms.uOpacity.value = 0.92 * crowdingAtten;
          fb.shellMat.uniforms.uAge.value = 0.0;
          fb.shellMat.uniforms.uTime.value = performance.now() * 0.001;
        }
      }

      // Tool-specific secondary shock / pulse rings (camera-independent normal orientation)
      const baseRefR = Math.max(1.0, resolvedTargetVisR ?? scalePlan.fireballMaxRadius * 0.7);
      if (bhBehavior) {
        if (bhBehavior.kind === 'bh_mega') {
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(3.5, baseRefR * 1.15),
            endScale: Math.max(28, baseRefR * 14),
            color: bhBehavior.ringColorPrimary,
            peakOpacity: 0.92,
            duration: 1.65,
            normal: {x: 0, y: 1, z: 0},
            priority: 4,
          });
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(3.0, baseRefR * 1.05),
            endScale: Math.max(22, baseRefR * 10.5),
            color: bhBehavior.ringColorSecondary,
            peakOpacity: 0.85,
            duration: 1.5,
            delaySec: 0.14,
            normal: {x: 0.18, y: 0.96, z: -0.21},
            priority: 4,
          });
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(2.5, baseRefR * 0.95),
            endScale: Math.max(18, baseRefR * 8.2),
            color: '#fde047',
            peakOpacity: 0.78,
            duration: 1.35,
            delaySec: 0.28,
            normal: {x: -0.22, y: 0.95, z: 0.22},
            priority: 4,
          });
        } else {
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(1.8, baseRefR * 1.05),
            endScale: Math.max(7.5, baseRefR * 3.8),
            color: bhBehavior.ringColorPrimary,
            peakOpacity: 0.78,
            duration: 0.72,
            normal: {x: 0.12, y: 0.97, z: 0.18},
            priority,
          });
        }
      } else if (options?.eventKind === 'split') {
        spawnToolRing({
          x: visX,
          y: visY,
          z: visZ,
          startScale: Math.max(0.8, baseRefR * 0.75),
          endScale: Math.max(2.8, baseRefR * 2.15),
          color: effectiveColorHex,
          peakOpacity: 0.9 * crowdingAtten,
          duration: 0.56,
          normal: options.planeNormal,
          priority,
        });
      } else if (options?.eventKind === 'rocket' && rocketSpec) {
        if (rocketSpec.category === 'nuclear') {
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(0.6, scalePlan.fireballMaxRadius * 0.28),
            endScale: Math.max(4.5, scalePlan.fireballMaxRadius * 2.4),
            color: '#fef08a',
            peakOpacity: 0.92 * crowdingAtten,
            duration: 0.52,
            normal: options.planeNormal,
            priority,
          });
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(0.8, scalePlan.fireballMaxRadius * 0.35),
            endScale: Math.max(6.2, scalePlan.fireballMaxRadius * 3.2),
            color: '#fb923c',
            peakOpacity: 0.76 * crowdingAtten,
            duration: 0.82,
            delaySec: 0.08,
            normal: options.planeNormal,
            priority,
          });
        } else if (rocketSpec.category === 'small_destroyer') {
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(0.5, scalePlan.fireballMaxRadius * 0.32),
            endScale: Math.max(2.8, scalePlan.fireballMaxRadius * 1.9),
            color: '#fb923c',
            peakOpacity: 0.8 * crowdingAtten,
            duration: 0.44,
            normal: options.planeNormal,
            priority,
          });
        }
      } else if (options?.eventKind === 'free_explode') {
        spawnToolRing({
          x: visX,
          y: visY,
          z: visZ,
          startScale: Math.max(0.9, scalePlan.fireballMaxRadius * 0.3),
          endScale: Math.max(4.8, scalePlan.fireballMaxRadius * 1.85),
          color: '#fed7aa',
          peakOpacity: 0.74 * crowdingAtten,
          duration: 0.44,
          priority,
        });
      } else if (options?.eventKind === 'shatter') {
        spawnToolRing({
          x: visX,
          y: visY,
          z: visZ,
          startScale: Math.max(0.9, baseRefR * 0.75),
          endScale: Math.max(4.5, scalePlan.fireballMaxRadius * 2.35),
          color: explosionProfile?.ringHex ?? '#fde047',
          peakOpacity: 0.86,
          duration: 0.68,
          normal: options.laserColor ? options.planeNormal : undefined,
          priority,
        });
      } else if (options?.eventKind === 'collision') {
        const colKind = classifyCollisionVisualKind(options.audioCategory, 'collision');
        if (colKind === 'meteor_surface') {
          const isIceCol = tmpBlastMidColor.b > tmpBlastMidColor.r + 0.15;
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(0.55, scalePlan.fireballMaxRadius * 0.35),
            endScale: Math.max(3.4, scalePlan.fireballMaxRadius * 2.15),
            color: isIceCol ? '#7dd3fc' : '#f59e0b',
            peakOpacity: 0.82 * crowdingAtten,
            duration: 0.48,
            normal: options.planeNormal,
            priority,
          });
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(0.7, scalePlan.fireballMaxRadius * 0.48),
            endScale: Math.max(4.2, scalePlan.fireballMaxRadius * 2.6),
            color: isIceCol ? '#bae6fd' : '#d6d3d1',
            peakOpacity: 0.46 * crowdingAtten,
            duration: 0.56,
            delaySec: 0.12,
            normal: options.planeNormal,
            priority: 1,
          });
        } else {
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(1.0, scalePlan.fireballMaxRadius * 0.36),
            endScale: Math.max(6.2, scalePlan.fireballMaxRadius * 2.95),
            color: '#fb923c',
            peakOpacity: 0.88,
            duration: 0.78,
            normal: options.planeNormal,
            priority,
          });
          spawnToolRing({
            x: visX,
            y: visY,
            z: visZ,
            startScale: Math.max(1.2, scalePlan.fireballMaxRadius * 0.48),
            endScale: Math.max(7.2, scalePlan.fireballMaxRadius * 3.4),
            color: '#fde047',
            peakOpacity: 0.58,
            duration: 0.92,
            delaySec: 0.08,
            normal: options.planeNormal,
            priority,
          });
        }
      }

      if (scalePlan.spawnSpaceWave && (!bhBehavior || bhBehavior.spawnSpaceWave)) {
        const swIdx = selectPooledSlotIndex(
          spaceBlastWaves,
          (s) => s.active,
          (s) => s.priority,
          (s) => s.age / Math.max(0.1, s.duration),
          priority,
        );
        if (swIdx >= 0) {
          const wave = spaceBlastWaves[swIdx];
          wave.active = true;
          wave.priority = priority;
          wave.age = 0;
          wave.duration = scalePlan.waveDuration;
          wave.startRadius = scalePlan.waveStartRadius;
          wave.currentRadius = wave.startRadius;
          wave.maxRadius = scalePlan.waveMaxRadius;
          wave.peakGlow = scalePlan.wavePeakGlow;
          // Keep sw.x/y/z strictly physical for progressive wavefront illumination.
          wave.x = tmpBlastResult.physX;
          wave.y = tmpBlastResult.physY;
          wave.z = tmpBlastResult.physZ;
          wave.color.set(effectiveColorHex);
          wave.grp.visible = true;
          wave.grp.position.set(visX, visY, visZ);
          wave.grp.scale.setScalar(1);
          wave.shellMesh.scale.setScalar(wave.startRadius);
          wave.haloMesh.scale.setScalar(wave.startRadius * 1.04);
          wave.shellMat.uniforms.uColor.value.copy(wave.color);
          wave.shellMat.uniforms.uOpacity.value = 0.55 * crowdingAtten;
          wave.haloMat.color.copy(wave.color);
          wave.haloMat.opacity = 0.62 * crowdingAtten;

          const pn = options?.planeNormal;
          if (pn) {
            const pLen = Math.hypot(pn.x, pn.y, pn.z);
            if (Number.isFinite(pLen) && pLen > 1e-5) {
              tmpSwNormal.set(pn.x / pLen, pn.y / pLen, pn.z / pLen);
            } else {
              tmpSwNormal.set(0, 1, 0);
            }
          } else {
            tmpSwNormal.set(0, 1, 0);
          }
          wave.haloMesh.quaternion.setFromUnitVectors(tmpSwZAxis, tmpSwNormal);

          const mistScaleBase = Math.max(2.5, Math.min(18, scalePlan.waveMaxRadius * 0.028));
          for (let m = 0; m < wave.mistSprites.length; m++) {
            const ms = wave.mistSprites[m];
            ms.mat.color.copy(wave.color);
            ms.mat.opacity = 0.44 * crowdingAtten;
            ms.sprite.position.set(
              ms.dirX * wave.startRadius,
              ms.dirY * wave.startRadius,
              ms.dirZ * wave.startRadius,
            );
            ms.sprite.scale.setScalar(mistScaleBase * (0.75 + (m % 4) * 0.22));
          }
        }
      }
    };

    // Body PBR texture spec & non-blocking async Worker/IndexedDB hydration (full resolution everywhere)
    const getBodyMapSpec = (b: CelestialBody) => {
      const seedName =
        b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon'
          ? b.id
          : b.textureKind;
      const texW = b.kind === 'planet' ? 768 : 512;
      const texH = b.kind === 'planet' ? 384 : 256;
      const exoTempK = Math.max(40, Math.round(b.temperatureC + 273));
      const hostStarTempK =
        bodiesRef.current.find((s) => s.kind === 'sun')?.starTempK ?? 5778;
      const isGasGiant =
        b.textureKind === 'jupiter' ||
        b.textureKind === 'saturn' ||
        b.textureKind === 'uranus' ||
        b.textureKind === 'neptune';
      const isHabitable =
        b.id === 'earth' ||
        b.id === 'trappist-1e' ||
        b.id === 'trappist-1f' ||
        b.id === 'trappist-1g' ||
        b.textureKind === 'earth';
      const exoStyle: 'lava' | 'hot_jupiter' | 'habitable' | 'rocky' | 'ice' | undefined =
        b.id.startsWith('trappist-1') ||
        b.id.startsWith('kepler-') ||
        b.id.startsWith('custom-')
          ? !isGasGiant && !isHabitable && exoTempK >= 780
            ? 'lava'
            : isHabitable
              ? 'habitable'
              : isGasGiant && exoTempK >= 850
                ? 'hot_jupiter'
                : b.textureKind === 'ice' ||
                    b.textureKind === 'europa' ||
                    b.textureKind === 'pluto'
                  ? 'ice'
                  : 'rocky'
          : undefined;
      const key = `${b.textureKind}:${b.color}:${b.meteorKind ?? ''}:${seedName}:${exoStyle ?? ''}:${texW}x${texH}`;
      return {
        key,
        options: {
          kind: b.textureKind,
          baseColorHex: b.color,
          seedKey: seedName,
          habitableZone:
            b.id === 'earth' ||
            b.id === 'trappist-1e' ||
            b.id === 'trappist-1f' ||
            b.id === 'trappist-1g',
          earthLike: b.id === 'earth' || b.id === 'trappist-1e',
          exoStyle,
          hostStarTempK,
          exoTempK,
          width: texW,
          height: texH,
          maxAnisotropy,
        },
      };
    };

    interface HydrationJob {
      bodyId: string;
      key: string;
      priority: number;
      options: Parameters<typeof getOrHydratePlanetSurfaceMapsAsync>[0];
    }
    const hydrationQueue: HydrationJob[] = [];
    const queuedOrActiveKeys = new Set<string>();
    const inflightRealBundles = new Set<string>();
    let activeHydrations = 0;
    const MAX_CONCURRENT_HYDRATIONS = 2;

    const syncLoadingIndicatorForSelection = () => {
      if (disposed) return;
      const targetId = simStateRef.current.selectedId ?? cameraFollowIdRef.current;
      if (!targetId) {
        setLoadingTextureName(null);
        return;
      }
      const entry = bodyMeshes.get(targetId);
      const body = bodiesRef.current.find((item) => item.id === targetId);
      if (
        body &&
        entry &&
        !entry.mapsLoaded &&
        body.kind !== 'rocket' &&
        body.kind !== 'blackhole'
      ) {
        setLoadingTextureName((prev) => (prev === body.name ? prev : body.name));
      } else {
        setLoadingTextureName((prev) => (prev === null ? prev : null));
      }
    };

    const applyRealBundleToEntry = (
      entry: BodyVisualEntry,
      bundle: RealBodyTextureBundle,
    ) => {
      if (!entry.surfaceMat) return;
      entry.surfaceMat.color.set('#ffffff');
      entry.surfaceMat.map = bundle.map;
      entry.surfaceMat.normalMap = bundle.normalMap;
      if (bundle.normalMap) {
        entry.surfaceMat.normalScale =
          entry.surfaceMat.normalScale ?? new THREE.Vector2(0.85, 0.85);
      }
      entry.surfaceMat.bumpMap = bundle.bumpMap;
      entry.surfaceMat.bumpScale = bundle.config.bumpScale;
      entry.surfaceMat.roughnessMap = bundle.roughnessMap;
      entry.surfaceMat.roughness = bundle.config.roughness;
      entry.surfaceMat.metalness = bundle.config.metalness;
      entry.surfaceMat.needsUpdate = true;

      if (entry.cloudMesh && bundle.cloudMap) {
        const cm = entry.cloudMesh.material as THREE.MeshStandardMaterial;
        cm.map = bundle.cloudMap;
        cm.opacity = bundle.config.cloudOpacity ?? 0.82;
        cm.alphaTest = bundle.config.cloudUrl?.endsWith('.png') ? 0.005 : 0;
        cm.needsUpdate = true;
        entry.cloudMesh.visible = true;
      }
      if (entry.earthNightUniforms && bundle.earthNightMap) {
        entry.earthNightUniforms.uCityLightsMap.value = bundle.earthNightMap;
      }
      if (entry.ringRadialMesh && bundle.ringAlphaMap) {
        const rm = entry.ringRadialMesh.material as THREE.MeshStandardMaterial;
        rm.map = bundle.ringAlphaMap;
        rm.needsUpdate = true;
      }
      entry.mapsLoaded = true;
    };

    const enqueueRealBodyBundleHydration = (b: CelestialBody, priority = 60) => {
      const cid = normalizeRealBodyId(b.id);
      if (!cid) return;
      const cacheKey = `real:${cid}`;
      const imm = getImmediateReadyRealBodyBundle(cid);
      if (imm) {
        for (const entry of bodyMeshes.values()) {
          if (entry.mapCacheKey === cacheKey && !entry.mapsLoaded) {
            applyRealBundleToEntry(entry, imm);
          }
        }
        syncLoadingIndicatorForSelection();
        return;
      }

      if (inflightRealBundles.has(cid)) {
        void loadRealBodyTextureBundleAsync(cid, maxAnisotropy, priority);
        return;
      }

      inflightRealBundles.add(cid);
      void loadRealBodyTextureBundleAsync(cid, maxAnisotropy, priority)
        .then((bundle) => {
          if (disposed || !bundle) return;
          for (const entry of bodyMeshes.values()) {
            if (entry.mapCacheKey === cacheKey) {
              applyRealBundleToEntry(entry, bundle);
            }
          }
          syncLoadingIndicatorForSelection();
        })
        .catch(() => {})
        .finally(() => {
          inflightRealBundles.delete(cid);
          syncLoadingIndicatorForSelection();
        });
    };

    const processHydrationQueue = () => {
      if (disposed || activeHydrations >= MAX_CONCURRENT_HYDRATIONS || hydrationQueue.length === 0) {
        return;
      }
      hydrationQueue.sort((a, b) => b.priority - a.priority);
      while (activeHydrations < MAX_CONCURRENT_HYDRATIONS && hydrationQueue.length > 0) {
        const job = hydrationQueue.shift()!;
        activeHydrations++;
        getOrHydratePlanetSurfaceMapsAsync(job.options, job.key)
          .then((maps) => {
            if (disposed) return;
            for (const entry of bodyMeshes.values()) {
              if (entry.mapCacheKey === job.key && entry.surfaceMat) {
                entry.surfaceMat.map = maps.map;
                entry.surfaceMat.bumpMap = maps.bumpMap;
                entry.surfaceMat.bumpScale = maps.bumpScale;
                entry.surfaceMat.roughnessMap = maps.roughnessMap;
                entry.surfaceMat.needsUpdate = true;
                entry.mapsLoaded = true;
              }
            }
            syncLoadingIndicatorForSelection();
          })
          .catch(() => {})
          .finally(() => {
            queuedOrActiveKeys.delete(job.key);
            activeHydrations = Math.max(0, activeHydrations - 1);
            if (!disposed) {
              window.setTimeout(processHydrationQueue, 0);
            }
          });
      }
    };

    const enqueueBodyTextureHydration = (b: CelestialBody, priorityBoost = 0) => {
      if (b.kind === 'sun' || b.kind === 'blackhole' || b.kind === 'rocket') return;
      if (getRealSolarSystemBodyConfig(b.id)) return;
      const spec = getBodyMapSpec(b);
      const imm = getImmediateCachedPlanetSurfaceMaps(spec.key);
      if (imm) {
        const entry = bodyMeshes.get(b.id);
        if (entry && entry.surfaceMat && !entry.mapsLoaded) {
          entry.surfaceMat.map = imm.map;
          entry.surfaceMat.bumpMap = imm.bumpMap;
          entry.surfaceMat.bumpScale = imm.bumpScale;
          entry.surfaceMat.roughnessMap = imm.roughnessMap;
          entry.surfaceMat.needsUpdate = true;
          entry.mapsLoaded = true;
        }
        syncLoadingIndicatorForSelection();
        return;
      }
      const camDist = camera.position.distanceTo(tmpTargetVec.set(b.x, b.y, b.z));
      const proximityScore = Math.max(0, 2000 - camDist) * 0.05;
      const kindScore = b.kind === 'planet' ? 120 : b.kind === 'dwarf' ? 70 : 40;
      const selScore =
        b.id === simStateRef.current.selectedId ||
        b.id === cameraFollowIdRef.current ||
        b.id === 'earth' ||
        b.id === 'trappist-1e'
          ? 500
          : 0;
      const priority = kindScore + proximityScore + selScore + priorityBoost;
      const existing = hydrationQueue.find((j) => j.key === spec.key);
      if (existing) {
        if (priority > existing.priority) existing.priority = priority;
        return;
      }
      if (queuedOrActiveKeys.has(spec.key)) return;
      queuedOrActiveKeys.add(spec.key);
      hydrationQueue.push({
        bodyId: b.id,
        key: spec.key,
        priority,
        options: spec.options,
      });
      window.setTimeout(processHydrationQueue, 0);
    };

    const ATMOSPHERE_SPECS: Record<
      string,
      {color: string; intensity: number; power: number; scale: number}
    > = {
      earth: {color: '#4ea8ff', intensity: 1.32, power: 3.3, scale: 1.048},
      'trappist-1e': {color: '#4ea8ff', intensity: 1.25, power: 3.4, scale: 1.046},
      'trappist-1f': {color: '#7dd3fc', intensity: 0.9, power: 3.7, scale: 1.04},
      'trappist-1c': {color: '#f5d996', intensity: 0.85, power: 3.8, scale: 1.04},
      venus: {color: '#f5d996', intensity: 1.05, power: 3.6, scale: 1.045},
      mars: {color: '#e08962', intensity: 0.56, power: 4.1, scale: 1.036},
      jupiter: {color: '#e3b384', intensity: 0.52, power: 4.2, scale: 1.032},
      saturn: {color: '#e6cf9c', intensity: 0.48, power: 4.2, scale: 1.032},
      'kepler-16b': {color: '#e6cf9c', intensity: 0.54, power: 4.1, scale: 1.035},
      uranus: {color: '#8fe1eb', intensity: 0.72, power: 3.8, scale: 1.038},
      neptune: {color: '#528dff', intensity: 0.85, power: 3.6, scale: 1.04},
      titan: {color: '#e0a04f', intensity: 0.92, power: 3.5, scale: 1.046},
    };

    const resolveAtmoSpec = (b: CelestialBody) => {
      if (ATMOSPHERE_SPECS[b.id]) return ATMOSPHERE_SPECS[b.id];
      switch (b.textureKind) {
        case 'earth':
          return {color: '#4ea8ff', intensity: 1.2, power: 3.4, scale: 1.046};
        case 'venus':
          return {color: '#f5d996', intensity: 0.95, power: 3.6, scale: 1.043};
        case 'mars':
          return {color: '#e08962', intensity: 0.5, power: 4.1, scale: 1.035};
        case 'jupiter':
          return {color: '#e3b384', intensity: 0.5, power: 4.2, scale: 1.032};
        case 'saturn':
          return {color: '#e6cf9c', intensity: 0.48, power: 4.2, scale: 1.032};
        case 'uranus':
          return {color: '#8fe1eb', intensity: 0.7, power: 3.8, scale: 1.038};
        case 'neptune':
        case 'ice':
          return {color: '#528dff', intensity: 0.8, power: 3.6, scale: 1.04};
        case 'titan':
          return {color: '#e0a04f', intensity: 0.88, power: 3.5, scale: 1.044};
        case 'custom':
          return {color: b.glowColor || '#60a5fa', intensity: 0.62, power: 3.9, scale: 1.038};
        default:
          return null;
      }
    };

    const bodyMeshes = new Map<string, BodyVisualEntry>();
    const labelDomMap = new Map<string, HTMLDivElement>();

    const attachRingToEntry = (entry: BodyVisualEntry, b: CelestialBody) => {
      entry.ringRadialCleanup?.();
      entry.ringRadialCleanup = null;
      entry.ringRadialMesh = null;
      if (entry.ringBundle) {
        entry.spinGroup.remove(entry.ringBundle.group);
        entry.ringBundle.dispose();
        entry.ringBundle = null;
      }

      if (b.id === 'saturn') {
        const radial = createSaturnRadialRingMesh(maxAnisotropy, 1.36, 2.42);
        radial.mesh.userData.bodyId = b.id;
        radial.mesh.userData.isRingHit = true;
        entry.spinGroup.add(radial.mesh);
        entry.ringRadialMesh = radial.mesh;
        entry.ringRadialCleanup = () => {
          entry.spinGroup.remove(radial.mesh);
          radial.geometry.dispose();
          radial.material.dispose();
        };
      } else {
        const isUranus = b.id === 'uranus';
        const tintHex = isUranus
          ? '#a5f3fc'
          : b.textureKind === 'ice'
            ? '#bae6fd'
            : b.glowColor || b.color || '#e2d0aa';
        const radial = createPlanetaryRadialRingMesh({
          tintHex,
          innerRadius: isUranus ? 1.44 : 1.38,
          outerRadius: isUranus ? 1.98 : 2.26,
          opacity: isUranus ? 0.62 : 0.82,
          maxAnisotropy,
        });
        radial.mesh.userData.bodyId = b.id;
        radial.mesh.userData.isRingHit = true;
        entry.spinGroup.add(radial.mesh);
        entry.ringRadialMesh = radial.mesh;
        entry.ringRadialCleanup = () => {
          entry.spinGroup.remove(radial.mesh);
          radial.dispose();
        };
      }
      entry.pendingRing = false;
    };

    const ensureDamageOverlay = (entry: BodyVisualEntry, b: CelestialBody) => {
      if (entry.damageOverlay) return entry.damageOverlay;
      if (b.kind === 'sun' || b.kind === 'blackhole' || b.kind === 'rocket') return null;

      let targetGeo = b.kind === 'asteroid' ? rockGeo : sphereGeo;
      if (b.kind !== 'asteroid' && !b.isSplit && entry.surfaceMesh && !entry.baseSpherePos) {
        const clonedGeo = sphereGeo.clone();
        const posAttr = clonedGeo.getAttribute('position') as THREE.BufferAttribute | undefined;
        if (posAttr) {
          entry.baseSpherePos = new Float32Array(posAttr.array as Float32Array);
        }
        entry.surfaceMesh.geometry = clonedGeo;
        disposables.push(clonedGeo);
        targetGeo = clonedGeo;
      } else if (entry.surfaceMesh) {
        targetGeo = entry.surfaceMesh.geometry;
      }

      const overlay = createPlanetDamageOverlay(targetGeo, 768, 384);
      if (overlay) {
        entry.spinGroup.add(overlay.mesh);
        entry.damageOverlay = overlay;
        if (entry.cloudMesh && !entry.cloudDamageUniforms) {
          const cloudMat = entry.cloudMesh.material as THREE.MeshStandardMaterial;
          const cloudUniforms = {
            uDamageAlphaMap: {value: overlay.albedoTex as THREE.Texture | null},
            uCloudRotY: {value: entry.cloudMesh.rotation.y},
          };
          entry.cloudDamageUniforms = cloudUniforms;
          cloudMat.customProgramCacheKey = () => 'planet-cloud-damage-mask-v1';
          cloudMat.onBeforeCompile = (shader) => {
            shader.uniforms.uDamageAlphaMap = cloudUniforms.uDamageAlphaMap;
            shader.uniforms.uCloudRotY = cloudUniforms.uCloudRotY;
            shader.vertexShader = shader.vertexShader
              .replace(
                '#include <common>',
                `#include <common>
                varying vec3 vCloudLocalPos;`,
              )
              .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                vCloudLocalPos = position;`,
              );
            shader.fragmentShader = shader.fragmentShader
              .replace(
                '#include <common>',
                `#include <common>
                uniform sampler2D uDamageAlphaMap;
                uniform float uCloudRotY;
                varying vec3 vCloudLocalPos;`,
              )
              .replace(
                '#include <alphatest_fragment>',
                `vec3 cloudSpinDir = normalize(vCloudLocalPos);
                float cRot = cos(uCloudRotY);
                float sRot = sin(uCloudRotY);
                vec3 spinLocalDir = vec3(
                  cloudSpinDir.x * cRot + cloudSpinDir.z * sRot,
                  cloudSpinDir.y,
                  -cloudSpinDir.x * sRot + cloudSpinDir.z * cRot
                );
                float dmgU = fract(0.5 - atan(spinLocalDir.z, spinLocalDir.x) / 6.28318530718);
                float dmgV = 1.0 - acos(clamp(spinLocalDir.y, -1.0, 1.0)) / 3.14159265359;
                float dmgAlpha = texture2D(uDamageAlphaMap, vec2(dmgU, dmgV)).a;
                diffuseColor.a *= (1.0 - smoothstep(0.08, 0.52, dmgAlpha));
                #include <alphatest_fragment>`,
              );
          };
          cloudMat.needsUpdate = true;
        }
      }
      return overlay;
    };

    const applyBoresToBodyEntry = (
      entry: BodyVisualEntry,
      b: CelestialBody,
      boreState: BodyBoreState | undefined,
    ) => {
      entry.boreCleanup?.();
      entry.boreCleanup = null;
      entry.boreGroup = null;

      if (b.kind === 'sun' || b.kind === 'blackhole' || b.kind === 'rocket' || !entry.surfaceMesh) {
        entry.boreVersion = boreState?.version ?? 0;
        return;
      }

      const bores = boreState?.bores ?? [];
      const isSplitHalf = Boolean(b.isSplit && b.splitHemisphere && b.splitNormal);
      const splitRecord = isSplitHalf
        ? resolveStoredSplitProfile(
            splitCutProfilesRef.current,
            splitCutProfilesByNormalRef.current,
            b.id,
            b.splitNormal,
          )
        : undefined;
      const freehandProfile = splitRecord?.profile;

      const buildBaseSurfaceGeo = (): THREE.BufferGeometry => {
        if (isSplitHalf) {
          return freehandProfile
            ? buildFreehandSplitHemisphereGeometry(b.splitHemisphere!, freehandProfile)
            : sanitizeSplitHemisphereGeometry(
                buildSplitHemisphereGeometry(b.splitHemisphere!, b.splitNormal!),
                b.splitHemisphere!,
                b.splitNormal!,
              );
        }
        return b.kind === 'asteroid' ? rockGeo : sphereGeo;
      };

      const oldSurfGeo = entry.surfaceMesh.geometry;
      if (bores.length === 0) {
        const restoredSurf = buildBaseSurfaceGeo();
        if (oldSurfGeo !== restoredSurf && oldSurfGeo !== sphereGeo && oldSurfGeo !== rockGeo) {
          oldSurfGeo.dispose();
        }
        entry.surfaceMesh.geometry = restoredSurf;
        if (restoredSurf !== sphereGeo && restoredSurf !== rockGeo) {
          disposables.push(restoredSurf);
        }
        if (entry.damageOverlay) {
          entry.damageOverlay.mesh.geometry = restoredSurf;
        }
        if (entry.cloudMesh) {
          const oldCloudGeo = entry.cloudMesh.geometry;
          if (oldCloudGeo !== sphereGeo && oldCloudGeo !== rockGeo) {
            oldCloudGeo.dispose();
          }
          entry.cloudMesh.geometry = sphereGeo;
        }
        if (entry.atmoMesh) {
          const oldAtmoGeo = entry.atmoMesh.geometry;
          const restoredAtmo =
            isSplitHalf && freehandProfile
              ? buildFreehandSplitHemisphereGeometry(
                  b.splitHemisphere!,
                  freehandProfile,
                  40,
                  28,
                )
              : sphereGeo;
          if (oldAtmoGeo !== restoredAtmo && oldAtmoGeo !== sphereGeo && oldAtmoGeo !== rockGeo) {
            oldAtmoGeo.dispose();
          }
          entry.atmoMesh.geometry = restoredAtmo;
          if (restoredAtmo !== sphereGeo) {
            disposables.push(restoredAtmo);
          }
          if (!isSplitHalf && entry.atmoMesh.parent !== entry.tidalGroup) {
            entry.tidalGroup.add(entry.atmoMesh);
          }
        }
        entry.boreVersion = 0;
        return;
      }

      const baseSurf = buildBaseSurfaceGeo();
      const boredSurfGeo = buildBoredSphereSurfaceGeometry(baseSurf, bores);
      if (baseSurf !== sphereGeo && baseSurf !== rockGeo) {
        baseSurf.dispose();
      }
      if (oldSurfGeo !== sphereGeo && oldSurfGeo !== rockGeo) {
        oldSurfGeo.dispose();
      }
      entry.surfaceMesh.geometry = boredSurfGeo;

      if (entry.damageOverlay) {
        const oldOvGeo = entry.damageOverlay.mesh.geometry;
        if (oldOvGeo !== oldSurfGeo && oldOvGeo !== sphereGeo && oldOvGeo !== rockGeo) {
          oldOvGeo.dispose();
        }
        entry.damageOverlay.mesh.geometry = boredSurfGeo;
      }

      let boredCloudGeo: THREE.BufferGeometry | null = null;
      if (entry.cloudMesh) {
        const oldCloudGeo = entry.cloudMesh.geometry;
        if (oldCloudGeo !== sphereGeo && oldCloudGeo !== rockGeo) {
          oldCloudGeo.dispose();
        }
        boredCloudGeo = buildBoredSphereSurfaceGeometry(sphereGeo, bores);
        entry.cloudMesh.geometry = boredCloudGeo;
        entry.cloudMesh.rotation.y = 0;
        if (entry.cloudDamageUniforms) {
          entry.cloudDamageUniforms.uCloudRotY.value = 0;
        }
      }

      let boredAtmoGeo: THREE.BufferGeometry | null = null;
      if (entry.atmoMesh) {
        const oldAtmoGeo = entry.atmoMesh.geometry;
        const baseAtmo =
          isSplitHalf && freehandProfile
            ? buildFreehandSplitHemisphereGeometry(
                b.splitHemisphere!,
                freehandProfile,
                40,
                28,
              )
            : sphereGeo;
        boredAtmoGeo = buildBoredSphereSurfaceGeometry(baseAtmo, bores);
        if (baseAtmo !== sphereGeo) {
          baseAtmo.dispose();
        }
        if (oldAtmoGeo !== sphereGeo && oldAtmoGeo !== rockGeo) {
          oldAtmoGeo.dispose();
        }
        entry.atmoMesh.geometry = boredAtmoGeo;
        if (entry.atmoMesh.parent !== entry.spinGroup) {
          entry.spinGroup.add(entry.atmoMesh);
        }
      }

      const boreGroup = new THREE.Group();
      const isRockyInterior =
        b.textureKind !== 'jupiter' &&
        b.textureKind !== 'saturn' &&
        b.textureKind !== 'uranus' &&
        b.textureKind !== 'neptune' &&
        b.textureKind !== 'ice';
      const tunnelCleanupItems: Array<{
        geo: THREE.BufferGeometry;
        matDispose: () => void;
      }> = [];
      for (let idx = 0; idx < bores.length; idx++) {
        const bore = bores[idx];
        const tunnelGeo = buildBoreTunnelGeometry(bore, 36, 10);
        const tunnelMatBundle = createBoreTunnelMaterial(
          isRockyInterior,
          bore.laserColor,
        );
        const tunnelMesh = new THREE.Mesh(tunnelGeo, tunnelMatBundle.material);
        tunnelMesh.userData.bodyId = b.id;
        tunnelMesh.renderOrder = 1;
        boreGroup.add(tunnelMesh);
        tunnelCleanupItems.push({
          geo: tunnelGeo,
          matDispose: tunnelMatBundle.dispose,
        });
      }
      entry.spinGroup.add(boreGroup);
      entry.boreGroup = boreGroup;
      entry.boreVersion = boreState!.version;
      entry.boreCleanup = () => {
        entry.spinGroup.remove(boreGroup);
        for (const item of tunnelCleanupItems) {
          item.geo.dispose();
          item.matDispose();
        }
        if (
          entry.surfaceMesh &&
          entry.surfaceMesh.geometry === boredSurfGeo &&
          boredSurfGeo !== sphereGeo &&
          boredSurfGeo !== rockGeo
        ) {
          boredSurfGeo.dispose();
        }
        if (boredCloudGeo && entry.cloudMesh && entry.cloudMesh.geometry === boredCloudGeo) {
          boredCloudGeo.dispose();
        }
        if (boredAtmoGeo && entry.atmoMesh && entry.atmoMesh.geometry === boredAtmoGeo) {
          boredAtmoGeo.dispose();
        }
      };
    };

    const createBodyVisual = (b: CelestialBody): BodyVisualEntry => {
      const root = new THREE.Group();
      root.position.set(b.x, b.y, b.z);

      const tidalGroup = new THREE.Group();
      root.add(tidalGroup);

      const spinGroup = new THREE.Group();
      spinGroup.rotation.z = b.axialTiltRad;
      tidalGroup.add(spinGroup);

      let surfaceMesh: THREE.Mesh | null = null;
      let surfaceMat: THREE.MeshStandardMaterial | null = null;
      let sunShaderMat: THREE.ShaderMaterial | null = null;
      let sunCoronaMat: THREE.ShaderMaterial | null = null;
      let cloudMesh: THREE.Mesh | null = null;
      let atmoMesh: THREE.Mesh | null = null;
      let atmoMat: THREE.ShaderMaterial | null = null;
      let earthNightUniforms: BodyVisualEntry['earthNightUniforms'] = null;
      let sunCoronaSprite: THREE.Sprite | null = null;
      let sunFlareSprite: THREE.Sprite | null = null;
      let sunFlareMat: THREE.SpriteMaterial | null = null;
      let ringMesh: THREE.Mesh | null = null;
      let blackHoleBundle: RealisticBlackHoleBundle | null = null;
      let cloudDriftSpeed = 0.14;

      let mapsLoaded = true;
      let mapCacheKey: string | null = null;
      if (b.kind === 'sun') {
        const starTemp = b.starTempK ?? 5778;
        const isRedDwarf = starTemp < 3950;
        sunShaderMat = createAnimatedStarMaterial(
          starTemp,
          b.color || '#fbbf24',
          solarPhotoTex,
        );
        sunShaderMat.uniforms.uHasPhotoMap.value = isRealSpaceTextureReady(
          '/textures/space/sun_2k.jpg',
          THREE.SRGBColorSpace,
        )
          ? 1.0
          : 0.0;
        surfaceMesh = new THREE.Mesh(sphereGeo, sunShaderMat);
        spinGroup.add(surfaceMesh);

        sunCoronaMat = createStarCoronaShellMaterial(b.glowColor || '#fb923c');
        const coronaShell = new THREE.Mesh(sphereGeo, sunCoronaMat);
        coronaShell.scale.setScalar(1.13);
        root.add(coronaShell);

        const coronaMat = new THREE.SpriteMaterial({
          map: sunGlowTex,
          color: b.glowColor || '#fbbf24',
          transparent: true,
          opacity: 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const corona = new THREE.Sprite(coronaMat);
        corona.scale.set(4.5, 4.5, 1);
        sunCoronaSprite = corona;
        root.add(corona);

        sunFlareMat = new THREE.SpriteMaterial({
          map: sunFlareTex,
          color: isRedDwarf ? '#fed7aa' : '#fff4d6',
          transparent: true,
          opacity: 0.38,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        sunFlareSprite = new THREE.Sprite(sunFlareMat);
        sunFlareSprite.scale.set(9.0, 9.0, 1);
        root.add(sunFlareSprite);
        disposables.push(sunShaderMat, sunCoronaMat, coronaMat, sunFlareMat);
      } else if (b.kind === 'blackhole') {
        blackHoleBundle = createRealisticBlackHoleBundle({
          horizonRadius: 1.0,
          diskInner: 1.38,
          diskOuter: 3.65,
          showJets: true,
          jetLength: 4.8,
          tintHotHex: b.tintHotHex,
          tintOuterHex: b.tintOuterHex,
          diskBrightness: b.accretionIntensity ?? 1.0,
        });
        const jetScale = Math.min(
          2.2,
          Math.max(0.25, Math.log10(Math.max(10, b.mass)) * 0.27),
        );
        blackHoleBundle.setJetScale(jetScale);
        root.add(blackHoleBundle.group);
        surfaceMesh = blackHoleBundle.horizonMesh;
        ringMesh = blackHoleBundle.diskMesh;
      } else if (b.kind === 'rocket') {
        const rocketGroup = createRocketMeshGroup(b.rocketVariant ?? 'explorer');
        const rocketVisualScale =
          b.rocketVariant === 'nuclear'
            ? 0.072
            : b.rocketVariant === 'small_destroyer'
              ? 0.06
              : 0.052;
        rocketGroup.scale.setScalar(rocketVisualScale);
        spinGroup.add(rocketGroup);
      } else {
        const realCfg = getRealSolarSystemBodyConfig(b.id);
        const canonicalRealId = realCfg ? normalizeRealBodyId(b.id) ?? b.id : null;
        const immRealBundle = canonicalRealId
          ? getImmediateReadyRealBodyBundle(canonicalRealId)
          : null;
        const isIronMeteor = b.meteorKind === 'iron';

        if (realCfg && canonicalRealId) {
          mapCacheKey = `real:${canonicalRealId}`;
          mapsLoaded = Boolean(immRealBundle);
          surfaceMat = new THREE.MeshStandardMaterial({
            color: immRealBundle ? '#ffffff' : b.color,
            map: immRealBundle ? immRealBundle.map : null,
            normalMap: immRealBundle ? immRealBundle.normalMap : null,
            normalScale:
              immRealBundle?.normalMap
                ? new THREE.Vector2(0.85, 0.85)
                : realCfg.normalUrl
                  ? new THREE.Vector2(0.85, 0.85)
                  : undefined,
            bumpMap: immRealBundle ? immRealBundle.bumpMap : null,
            bumpScale: realCfg.bumpScale,
            roughnessMap: immRealBundle ? immRealBundle.roughnessMap : null,
            roughness: realCfg.roughness,
            metalness: realCfg.metalness,
            envMapIntensity: 0.015,
          });
        } else {
          const spec = getBodyMapSpec(b);
          mapCacheKey = spec.key;
          const immMaps = getImmediateCachedPlanetSurfaceMaps(spec.key);
          const pbr = getPlanetMaterialPbrParams(
            spec.options.kind,
            spec.options.habitableZone,
            spec.options.earthLike,
          );
          mapsLoaded = Boolean(immMaps);
          surfaceMat = new THREE.MeshStandardMaterial({
            color: immMaps ? '#ffffff' : isIronMeteor ? '#94a3b8' : b.color,
            map: immMaps ? immMaps.map : null,
            bumpMap: immMaps ? immMaps.bumpMap : null,
            bumpScale: immMaps ? immMaps.bumpScale : pbr.bumpScale,
            roughnessMap: immMaps ? immMaps.roughnessMap : null,
            roughness: isIronMeteor ? 0.36 : immMaps ? immMaps.roughness : pbr.roughness,
            metalness: isIronMeteor ? 0.72 : immMaps ? immMaps.metalness : pbr.metalness,
            envMapIntensity: isIronMeteor ? 0.42 : 0.015,
          });
        }

        // STRICTLY Solar System Earth ONLY: real NASA Black Marble night-side city lights following rotation & terminator
        if (b.id === 'earth') {
          const cityUniforms = {
            uCityLightsMap: {value: immRealBundle?.earthNightMap ?? earthNightTex},
            uStarWorldPos: {value: new THREE.Vector3(0, 0, 0)},
            uSecondaryStarWorldPos: {value: new THREE.Vector3(0, 0, 0)},
            uHasSecondaryStar: {value: 0.0},
            uCityLightsEnabled: {value: mapsLoaded ? 1.0 : 0.0},
          };
          earthNightUniforms = cityUniforms;
          surfaceMat.customProgramCacheKey = () => 'earth-city-lights-v2';
          surfaceMat.onBeforeCompile = (shader) => {
            shader.uniforms.uCityLightsMap = cityUniforms.uCityLightsMap;
            shader.uniforms.uStarWorldPos = cityUniforms.uStarWorldPos;
            shader.uniforms.uSecondaryStarWorldPos = cityUniforms.uSecondaryStarWorldPos;
            shader.uniforms.uHasSecondaryStar = cityUniforms.uHasSecondaryStar;
            shader.uniforms.uCityLightsEnabled = cityUniforms.uCityLightsEnabled;

            shader.vertexShader = shader.vertexShader
              .replace(
                '#include <common>',
                `#include <common>
                varying vec3 vEarthWorldPos;
                varying vec3 vEarthWorldNormal;
                varying vec2 vCityUv;`,
              )
              .replace(
                '#include <project_vertex>',
                `#include <project_vertex>
                vEarthWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
                vEarthWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
                vCityUv = uv;`,
              );

            shader.fragmentShader = shader.fragmentShader
              .replace(
                '#include <common>',
                `#include <common>
                uniform sampler2D uCityLightsMap;
                uniform vec3 uStarWorldPos;
                uniform vec3 uSecondaryStarWorldPos;
                uniform float uHasSecondaryStar;
                uniform float uCityLightsEnabled;
                varying vec3 vEarthWorldPos;
                varying vec3 vEarthWorldNormal;
                varying vec2 vCityUv;`,
              )
              .replace(
                '#include <emissivemap_fragment>',
                `#include <emissivemap_fragment>
                if (uCityLightsEnabled > 0.5) {
                  vec3 earthN = normalize(vEarthWorldNormal);
                  vec3 earthL1 = normalize(uStarWorldPos - vEarthWorldPos);
                  float earthNdl = dot(earthN, earthL1);
                  if (uHasSecondaryStar > 0.5) {
                    vec3 earthL2 = normalize(uSecondaryStarWorldPos - vEarthWorldPos);
                    earthNdl = max(earthNdl, dot(earthN, earthL2));
                  }
                  float nightMask = smoothstep(0.05, -0.15, earthNdl);
                  vec3 citySample = texture2D(uCityLightsMap, vCityUv, -0.45).rgb;
                  vec3 cleanCity = max(citySample - vec3(0.004), vec3(0.0));
                  float uvSpan = clamp(length(fwidth(vCityUv)) * 420.0, 0.0, 1.0);
                  vec3 cityGlow = pow(cleanCity, vec3(0.88)) * (1.35 + uvSpan * 1.1);
                  totalEmissiveRadiance += cityGlow * nightMask * uCityLightsEnabled;
                }`,
              );
          };
        }

        const isSplitHalf = Boolean(b.isSplit && b.splitHemisphere && b.splitNormal);
        const splitRecord = isSplitHalf
          ? resolveStoredSplitProfile(
              splitCutProfilesRef.current,
              splitCutProfilesByNormalRef.current,
              b.id,
              b.splitNormal,
            )
          : undefined;
        const freehandProfile = splitRecord?.profile;
        if (isSplitHalf && splitRecord) {
          spinGroup.rotation.y = splitRecord.initialRotationY;
        }
        const splitGeo = isSplitHalf
          ? freehandProfile
            ? buildFreehandSplitHemisphereGeometry(b.splitHemisphere!, freehandProfile)
            : sanitizeSplitHemisphereGeometry(
                buildSplitHemisphereGeometry(b.splitHemisphere!, b.splitNormal!),
                b.splitHemisphere!,
                b.splitNormal!,
              )
          : null;
        const baseMeshGeo = splitGeo ?? (b.kind === 'asteroid' ? rockGeo : sphereGeo);
        if (splitGeo) {
          disposables.push(splitGeo);
        }

        surfaceMesh = new THREE.Mesh(baseMeshGeo, surfaceMat);
        surfaceMesh.castShadow = !isSoftwareGl;
        surfaceMesh.receiveShadow = !isSoftwareGl;
        spinGroup.add(surfaceMesh);
        disposables.push(surfaceMat);
        if (realCfg && canonicalRealId && !mapsLoaded) {
          const isOuterLazy =
            canonicalRealId === 'uranus' ||
            canonicalRealId === 'neptune' ||
            canonicalRealId === 'pluto';
          const isSelectedOrFollow =
            b.id === simStateRef.current.selectedId ||
            b.id === cameraFollowIdRef.current;
          if (!isOuterLazy || isSelectedOrFollow) {
            const prio = isSelectedOrFollow
              ? 1000
              : canonicalRealId === 'earth'
                ? 95
                : canonicalRealId === 'moon'
                  ? 76
                  : canonicalRealId === 'mars'
                    ? 68
                    : canonicalRealId === 'jupiter'
                      ? 60
                      : canonicalRealId === 'saturn'
                        ? 52
                        : canonicalRealId === 'venus'
                          ? 38
                          : 32;
            enqueueRealBodyBundleHydration(b, prio);
          }
        } else if (!realCfg && !mapsLoaded) {
          enqueueBodyTextureHydration(b);
        }

        if (b.meteorKind === 'ice') {
          const comaMat = new THREE.SpriteMaterial({
            map: sunGlowTex,
            color: '#7dd3fc',
            transparent: true,
            opacity: 0.62,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const coma = new THREE.Sprite(comaMat);
          coma.scale.set(4.2, 4.2, 1);
          root.add(coma);
          disposables.push(comaMat);
        }

        if (realCfg?.cloudUrl && !isSplitHalf) {
          cloudDriftSpeed = realCfg.cloudDriftSpeed ?? 0.14;
          const cloudMat = new THREE.MeshStandardMaterial({
            map: immRealBundle?.cloudMap ?? null,
            transparent: true,
            opacity: realCfg.cloudOpacity ?? 0.82,
            alphaTest: realCfg.cloudUrl.endsWith('.png') ? 0.005 : 0,
            roughness: 0.86,
            metalness: 0.0,
            depthWrite: false,
            envMapIntensity: 0.01,
          });
          cloudMesh = new THREE.Mesh(sphereGeo, cloudMat);
          cloudMesh.scale.setScalar(1.016);
          cloudMesh.visible = Boolean(immRealBundle?.cloudMap);
          spinGroup.add(cloudMesh);
          disposables.push(cloudMat);
        } else if (
          !isSplitHalf &&
          (b.id === 'trappist-1e' || (!realCfg && b.textureKind === 'earth'))
        ) {
          cloudDriftSpeed = 0.14;
          const cloudMat = new THREE.MeshStandardMaterial({
            map: earthCloudTex,
            transparent: true,
            opacity: 0.78,
            roughness: 0.92,
            metalness: 0.0,
            depthWrite: false,
            envMapIntensity: 0.01,
          });
          cloudMesh = new THREE.Mesh(sphereGeo, cloudMat);
          cloudMesh.scale.setScalar(1.016);
          spinGroup.add(cloudMesh);
          disposables.push(cloudMat);
        }

        const atmoSpec = resolveAtmoSpec(b);
        if (atmoSpec) {
          atmoMat = createFresnelAtmosphereMaterial(
            atmoSpec.color,
            atmoSpec.intensity,
            atmoSpec.power,
          );
          const splitRecordAtmo = isSplitHalf
            ? resolveStoredSplitProfile(
                splitCutProfilesRef.current,
                splitCutProfilesByNormalRef.current,
                b.id,
                b.splitNormal,
              )
            : undefined;
          const atmoFreehandProfile = splitRecordAtmo?.profile;
          let atmoGeo: THREE.BufferGeometry = sphereGeo;
          if (isSplitHalf && atmoFreehandProfile) {
            atmoGeo = buildFreehandSplitHemisphereGeometry(
              b.splitHemisphere!,
              atmoFreehandProfile,
              40,
              28,
            );
            disposables.push(atmoGeo);
          } else if (isSplitHalf && b.splitNormal && b.splitHemisphere) {
            const splitNormVec = new THREE.Vector3(
              b.splitNormal.x,
              b.splitNormal.y,
              b.splitNormal.z,
            ).normalize();
            const splitSign = b.splitHemisphere === 'pos' ? 1.0 : -1.0;
            atmoMat.uniforms.uSplitNormal = {value: splitNormVec};
            atmoMat.uniforms.uSplitSign = {value: splitSign};
            atmoMat.vertexShader = atmoMat.vertexShader
              .replace(
                'varying vec3 vWorldPos;',
                'varying vec3 vWorldPos;\n      varying vec3 vSplitLocalPos;',
              )
              .replace(
                'vWorldPos = worldPos.xyz;',
                'vWorldPos = worldPos.xyz;\n        vSplitLocalPos = position;',
              );
            atmoMat.fragmentShader = atmoMat.fragmentShader
              .replace(
                'varying vec3 vWorldPos;',
                'varying vec3 vWorldPos;\n      varying vec3 vSplitLocalPos;\n      uniform vec3 uSplitNormal;\n      uniform float uSplitSign;',
              )
              .replace(
                'float alpha = clamp(rim * uIntensity * sunWeight, 0.0, 0.92);',
                'float splitSide = dot(normalize(vSplitLocalPos), uSplitNormal) * uSplitSign;\n        if (splitSide < 0.015) discard;\n        float splitFade = smoothstep(0.015, 0.18, splitSide);\n        float alpha = clamp(rim * uIntensity * sunWeight * splitFade, 0.0, 0.92);',
              );
            atmoMat.needsUpdate = true;
          }
          atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
          atmoMesh.scale.setScalar(atmoSpec.scale);
          if (isSplitHalf) {
            spinGroup.add(atmoMesh);
          } else {
            tidalGroup.add(atmoMesh);
          }
          disposables.push(atmoMat);
        }
      }

      if (surfaceMesh) {
        surfaceMesh.userData.bodyId = b.id;
      }

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData.bodyId = b.id;
      hitMesh.scale.setScalar(
        b.kind === 'rocket' ? 1.15 : b.kind === 'moon' || b.kind === 'dwarf' ? 1.45 : 1.55,
      );
      root.add(hitMesh);

      const trailPositions = new Float32Array(MAX_TRAIL_POINTS * 3);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      trailGeo.setDrawRange(0, 0);
      const trailMat = new THREE.LineBasicMaterial({
        color: b.glowColor,
        transparent: true,
        opacity: b.kind === 'rocket' ? 0.85 : b.kind === 'moon' ? 0.32 : 0.45,
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      trailLine.frustumCulled = false;
      worldGroup.add(trailLine);
      worldGroup.add(root);
      disposables.push(trailGeo, trailMat);

      const wantsRingNow =
        Boolean(b.hasRings) &&
        (b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon');
      const buildRingSync =
        wantsRingNow &&
        (b.id === simStateRef.current.selectedId ||
          b.id === cameraFollowIdRef.current);

      let splitCapMesh: THREE.Mesh | null = null;
      let splitCapCleanup: (() => void) | null = null;
      const isSplitVisual = Boolean(b.isSplit && b.splitHemisphere && b.splitNormal);
      const splitNormKey = b.splitNormal
        ? `${b.splitNormal.x.toFixed(3)},${b.splitNormal.y.toFixed(3)},${b.splitNormal.z.toFixed(3)}`
        : null;
      if (isSplitVisual && b.splitNormal) {
        const isRockyInterior =
          b.textureKind !== 'jupiter' &&
          b.textureKind !== 'saturn' &&
          b.textureKind !== 'uranus' &&
          b.textureKind !== 'neptune' &&
          b.textureKind !== 'ice';
        const capBundle = createMoltenCrossSectionCapMaterial(b.color, isRockyInterior);
        capBundle.material.polygonOffset = true;
        capBundle.material.polygonOffsetFactor = -2;
        capBundle.material.polygonOffsetUnits = -2;
        const resolvedSplitRecord = isSplitVisual
          ? resolveStoredSplitProfile(
              splitCutProfilesRef.current,
              splitCutProfilesByNormalRef.current,
              b.id,
              b.splitNormal,
            )
          : undefined;
        const activeSplitProfile = resolvedSplitRecord?.profile;
        let capGeo: THREE.BufferGeometry;
        if (activeSplitProfile) {
          capGeo = buildFreehandSplitCapGeometry(b.splitHemisphere!, activeSplitProfile);
          splitCapMesh = new THREE.Mesh(capGeo, capBundle.material);
          splitCapMesh.renderOrder = 2;
        } else {
          capGeo = new THREE.CircleGeometry(0.992, 48);
          splitCapMesh = new THREE.Mesh(capGeo, capBundle.material);
          splitCapMesh.renderOrder = 2;
          const normVec = new THREE.Vector3(
            b.splitNormal.x,
            b.splitNormal.y,
            b.splitNormal.z,
          ).normalize();
          const sign = b.splitHemisphere === 'pos' ? 1 : -1;
          splitCapMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normVec);
          splitCapMesh.position.copy(normVec).multiplyScalar(0.018 * sign);
        }
        splitCapMesh.userData.bodyId = b.id;
        spinGroup.add(splitCapMesh);
        splitCapCleanup = () => {
          spinGroup.remove(splitCapMesh!);
          capGeo.dispose();
          capBundle.dispose();
        };
      }

      const initSplitRecord = isSplitVisual
        ? resolveStoredSplitProfile(
            splitCutProfilesRef.current,
            splitCutProfilesByNormalRef.current,
            b.id,
            b.splitNormal,
          )
        : undefined;

      const entry: BodyVisualEntry = {
        root,
        tidalGroup,
        spinGroup,
        surfaceMesh,
        surfaceMat,
        sunShaderMat,
        sunCoronaMat,
        sunHeatBoost: 0,
        cloudMesh,
        atmoMesh,
        atmoMat,
        earthNightUniforms,
        sunCoronaSprite,
        sunFlareSprite,
        sunFlareMat,
        ringMesh,
        ringBundle: null,
        ringRadialMesh: null,
        ringRadialCleanup: null,
        blackHoleBundle,
        cloudDriftSpeed,
        cloudDamageUniforms: null,
        damageOverlay: null,
        baseSpherePos: null,
        localSliceCapMesh: null,
        localSliceCapCleanup: null,
        splitCapMesh,
        splitCapCleanup,
        boreGroup: null,
        boreCleanup: null,
        boreVersion: 0,
        splitProfileId: initSplitRecord?.profileId ?? null,
        isSplitMesh: isSplitVisual,
        splitHemi: b.splitHemisphere ?? null,
        splitNormalKey: splitNormKey,
        hitMesh,
        trailLine,
        trailGeo,
        trailPositions,
        baseRadius: b.radius,
        lastHasRings: Boolean(b.hasRings),
        mapsLoaded,
        mapCacheKey,
        pendingRing: wantsRingNow && !buildRingSync,
      };

      const initBoreState = bodyBoresRef.current.get(b.id);
      if (initBoreState && initBoreState.bores.length > 0) {
        applyBoresToBodyEntry(entry, b, initBoreState);
      }

      if (buildRingSync) {
        attachRingToEntry(entry, b);
      }

      return entry;
    };

    const tmpCamDir = new THREE.Vector3();
    const tmpToSunDir = new THREE.Vector3();
    const tmpSunWorldPos = new THREE.Vector3(0, 0, 0);
    const tmpSecondStarPos = new THREE.Vector3(0, 0, 0);
    const tmpProjVec = new THREE.Vector3();
    const tmpFrustum = new THREE.Frustum();
    const tmpProjScreenMat = new THREE.Matrix4();
    const tmpCullSphere = new THREE.Sphere();
    const tmpSuperNovaCool = new THREE.Color('#60a5fa');
    const tmpSuperNovaMid = new THREE.Color('#bfdbfe');
    const tmpSuperNovaHot = new THREE.Color('#ffffff');
    const tmpZAxis = new THREE.Vector3(0, 0, 1);
    const tmpTidalDir = new THREE.Vector3();
    const tmpWaveTint = new THREE.Color();
    const tmpWaveAccum = new THREE.Color();
    const tmpQuatInv = new THREE.Quaternion();
    const adaptiveRadiusQuery: AdaptiveVisualRadiusParams = {
      physicalRadius: 1,
      cameraDistance: 1,
      bodyKind: 'planet',
      presetId: 'solar',
    };
    const tmpBodyById = new Map<string, CelestialBody>();
    const tmpBodyVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpBodyPosCtx: BodyVisualPositionContext = {
      presetId: 'solar',
      primaryStar: undefined,
      bodyById: tmpBodyById,
      enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
    };
    const tmpEffectRenderVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpEffectRenderCtx: EffectVisualPositionContext = {
      presetId: 'solar',
      primaryStar: undefined,
      bodyById: tmpBodyById,
      enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
      coordSpace: 'physics',
    };
    const tmpInteractionBodyCtx: BodyVisualPositionContext = {
      presetId: 'solar',
      primaryStar: undefined,
      bodyById: tmpBodyById,
      enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
    };
    const tmpInteractionPhysCtx: InteractionVisualToPhysicsContext = {
      presetId: 'solar',
      primaryStar: undefined,
      bodyById: tmpBodyById,
      enableRadialMapping: ENABLE_HYBRID_RADIAL_VISUAL_POSITION,
      sourceCoordSpace: 'visual',
    };
    const tmpInteractionVisPt: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpInteractionPhysPt: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpInteractionPhysDelta: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpClickSurfacePickTargets: THREE.Object3D[] = [];
    const syncInteractionCtx = (sourceCoordSpace: InteractionCoordSpace = 'visual') => {
      const presetId = activePresetRef.current;
      const star = bodiesRef.current.find((b) => b.kind === 'sun');
      tmpInteractionBodyCtx.presetId = presetId;
      tmpInteractionBodyCtx.primaryStar = star;
      tmpInteractionBodyCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      tmpInteractionPhysCtx.presetId = presetId;
      tmpInteractionPhysCtx.primaryStar = star;
      tmpInteractionPhysCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      tmpInteractionPhysCtx.sourceCoordSpace = sourceCoordSpace;
    };
    const getBodyVisualCenterForInteraction = (
      body: CelestialBody,
      out: Vec3Point,
    ): Vec3Point => {
      const entry = bodyMeshes.get(body.id);
      if (entry) {
        out.x = entry.root.position.x;
        out.y = entry.root.position.y;
        out.z = entry.root.position.z;
        return out;
      }
      syncInteractionCtx('visual');
      return resolveBodyVisualPosition(body, tmpInteractionBodyCtx, out);
    };
    const tmpStarVisualPositions: StarVisualPositionsResult = {
      primary: {x: 0, y: 0, z: 0},
      secondary: {x: 0, y: 0, z: 0},
      hasPrimary: false,
      hasSecondary: false,
    };
    const tmpShadowBodyVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpShadowTargetVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpShadowSunVisPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpShadowCamPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpShadowFrustumParams: ShadowFrustumParams = {
      camToShadowDist: 0,
      shadowVisR: 0,
      shadowNearEnough: false,
      distFromSun: 0,
      spanRadius: 0,
      angle: 0,
      near: 0,
      far: 0,
    };
    const tmpLabelCamPos: Vec3Point = {x: 0, y: 0, z: 0};
    const tmpLabelAnchor: OverviewLabelAnchorResult = {
      x: 0,
      y: 0,
      z: 0,
      visR: 0,
      labelPad: 1.8,
      camDist: 0,
    };
    const getBodyVisualRadius = (body: CelestialBody, distanceToCam?: number): number => {
      if (body.kind === 'rocket') return body.radius;
      const presetId = activePresetRef.current;
      if (!isHybridVisualMappingActive(presetId)) return body.radius;
      let dist = distanceToCam;
      if (dist === undefined) {
        const entry = bodyMeshes.get(body.id);
        if (entry) {
          dist = camera.position.distanceTo(entry.root.position);
        } else {
          syncCamBodyCtx(Boolean(body.parentId));
          resolveBodyVisualPosition(body, tmpCamBodyPosCtx, tmpCamTargetVisPos);
          dist = Math.hypot(
            camera.position.x - tmpCamTargetVisPos.x,
            camera.position.y - tmpCamTargetVisPos.y,
            camera.position.z - tmpCamTargetVisPos.z,
          );
        }
      }
      adaptiveRadiusQuery.physicalRadius = body.radius;
      adaptiveRadiusQuery.cameraDistance = dist;
      adaptiveRadiusQuery.bodyKind = body.kind;
      adaptiveRadiusQuery.presetId = presetId;
      const computed = computeAdaptiveVisualRadius(adaptiveRadiusQuery);
      return Number.isFinite(computed) && computed > 0 ? computed : body.radius;
    };

    const syncVisualsWithBodies = (
      rotDt: number,
      nowSec = 0,
      realDt = 0.016,
    ) => {
      const bodies = bodiesRef.current;
      const aliveIds = new Set(bodies.map((b) => b.id));
      const state = simStateRef.current;
      const blackHoles = bodies.filter((item) => item.kind === 'blackhole');

      // Cleanup dead body meshes + DOM labels + per-body ring/damage/blackhole resources
      for (const [id, entry] of bodyMeshes.entries()) {
        if (!aliveIds.has(id)) {
          worldGroup.remove(entry.root);
          worldGroup.remove(entry.trailLine);
          entry.ringRadialCleanup?.();
          entry.ringBundle?.dispose();
          entry.blackHoleBundle?.dispose();
          entry.damageOverlay?.dispose();
          entry.localSliceCapCleanup?.();
          entry.splitCapCleanup?.();
          entry.boreCleanup?.();
          bodyMeshes.delete(id);
        }
      }
      for (const [id, el] of labelDomMap.entries()) {
        if (!aliveIds.has(id)) {
          el.remove();
          labelDomMap.delete(id);
        }
      }

      const stars = bodies.filter((item) => item.kind === 'sun');
      const primaryStar = stars[0];
      const secondaryStar = stars.length > 1 ? stars[1] : undefined;

      const currentPresetId = activePresetRef.current;
      if (
        ENABLE_HYBRID_RADIAL_VISUAL_POSITION &&
        isHybridVisualMappingActive(currentPresetId)
      ) {
        tmpBodyById.clear();
        for (let i = 0; i < bodies.length; i++) {
          tmpBodyById.set(bodies[i].id, bodies[i]);
        }
      }
      tmpBodyPosCtx.presetId = currentPresetId;
      tmpBodyPosCtx.primaryStar = primaryStar;
      tmpBodyPosCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;

      resolveStarLightVisualPositions(
        primaryStar,
        secondaryStar,
        tmpBodyPosCtx,
        tmpStarVisualPositions,
      );
      if (tmpStarVisualPositions.hasPrimary) {
        const pVis = tmpStarVisualPositions.primary;
        tmpSunWorldPos.set(pVis.x, pVis.y, pVis.z);
        sunPointLight.position.set(pVis.x, pVis.y, pVis.z);
        sunPointLight.intensity = 2.45;
        sunShadowLight.position.set(pVis.x, pVis.y, pVis.z);
      } else {
        sunPointLight.intensity = 0;
      }
      if (secondaryStar && tmpStarVisualPositions.hasSecondary) {
        const sVis = tmpStarVisualPositions.secondary;
        tmpSecondStarPos.set(sVis.x, sVis.y, sVis.z);
        secondaryStarLight.position.set(sVis.x, sVis.y, sVis.z);
        secondaryStarLight.color.set(secondaryStar.color || '#fb923c');
        secondaryStarLight.intensity = 1.65;
      } else {
        secondaryStarLight.intensity = 0;
      }

      camera.updateMatrixWorld();
      tmpProjScreenMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      tmpFrustum.setFromProjectionMatrix(tmpProjScreenMat);
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const viewH = Math.max(1, renderer.domElement.clientHeight);
      const followId = cameraFollowIdRef.current;
      const surfId = surfaceViewIdRef.current;

      meteorEntryGlowCursor = 0;
      for (let mg = 0; mg < meteorEntryGlowPool.length; mg++) {
        meteorEntryGlowPool[mg].sprite.visible = false;
      }

      const pickList: THREE.Object3D[] = [];
      const surfacePickList: THREE.Object3D[] = [];
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        let entry = bodyMeshes.get(b.id);
        const wantSplit = Boolean(b.isSplit && b.splitHemisphere && b.splitNormal);
        const expectedSplitProfileId = wantSplit
          ? resolveStoredSplitProfile(
              splitCutProfilesRef.current,
              splitCutProfilesByNormalRef.current,
              b.id,
              b.splitNormal,
            )?.profileId ?? null
          : null;
        if (
          entry &&
          (entry.isSplitMesh !== wantSplit ||
            (wantSplit &&
              (entry.splitHemi !== (b.splitHemisphere ?? null) ||
                entry.splitProfileId !== expectedSplitProfileId)))
        ) {
          worldGroup.remove(entry.root);
          worldGroup.remove(entry.trailLine);
          entry.ringRadialCleanup?.();
          entry.ringBundle?.dispose();
          entry.blackHoleBundle?.dispose();
          entry.damageOverlay?.dispose();
          entry.localSliceCapCleanup?.();
          entry.splitCapCleanup?.();
          entry.boreCleanup?.();
          bodyMeshes.delete(b.id);
          entry = undefined;
        }
        if (!entry) {
          entry = createBodyVisual(b);
          bodyMeshes.set(b.id, entry);
        } else {
          const curBoreState = bodyBoresRef.current.get(b.id);
          const expectedBoreVer = curBoreState && curBoreState.bores.length > 0 ? curBoreState.version : 0;
          if (entry.boreVersion !== expectedBoreVer) {
            applyBoresToBodyEntry(entry, b, curBoreState);
          }
        }

        resolveBodyVisualPosition(b, tmpBodyPosCtx, tmpBodyVisPos);
        entry.root.position.set(
          tmpBodyVisPos.x,
          tmpBodyVisPos.y,
          tmpBodyVisPos.z,
        );
        const camDist = camera.position.distanceTo(entry.root.position);
        const visualRadius = getBodyVisualRadius(b, camDist);

        if (b.kind !== 'rocket') {
          entry.root.scale.setScalar(visualRadius);
          const baseHitScale =
            b.kind === 'moon' || b.kind === 'dwarf' ? 1.45 : 1.55;
          if (
            visualRadius > b.radius &&
            b.radius > 0 &&
            b.kind !== 'moon' &&
            b.kind !== 'dwarf' &&
            b.kind !== 'asteroid'
          ) {
            const scaleRatio = visualRadius / b.radius;
            entry.hitMesh.scale.setScalar(
              Math.max(1.12, baseHitScale / Math.pow(scaleRatio, 0.72)),
            );
          } else {
            entry.hitMesh.scale.setScalar(baseHitScale);
          }
        } else {
          const velMag = Math.hypot(b.vx, b.vy, b.vz);
          const isOrbital = Boolean(b.parentId);
          const rocketId = getRocketVisualIdentity(b.rocketVariant, isOrbital);
          const rcsPhase = Math.sin(nowSec * 3.1 + (b.relX ?? b.x) * 0.7);
          const isRcsPulseActive =
            isOrbital &&
            state.isPlaying &&
            !state.isRewinding &&
            rcsPhase > 1 - rocketId.rcsBurstDutyCycle * 1.4;
          const isThrusterActive = isOrbital
            ? isRcsPulseActive
            : Boolean(b.rocketTargetPoint || b.rocketTargetBodyId) ||
              b.rocketVariant !== 'explorer' ||
              velMag > 1.2;

          if (velMag > 0.001) {
            tmpTargetVec.set(
              tmpBodyVisPos.x + b.vx,
              tmpBodyVisPos.y + b.vy,
              tmpBodyVisPos.z + b.vz,
            );
            entry.spinGroup.lookAt(tmpTargetVec);
          }
          const plume = entry.spinGroup.getObjectByName('thrusterPlume');
          if (plume) {
            plume.visible = isThrusterActive;
            if (isThrusterActive) {
              const pMesh = plume as THREE.Mesh;
              const pMat = pMesh.material as THREE.MeshBasicMaterial | undefined;
              if (pMat && 'color' in pMat && pMat.color) {
                pMat.color.set(rocketId.plumeColorHex);
              }
              const flicker =
                rocketId.plumeLengthScale *
                (0.88 +
                  Math.sin(nowSec * 34 + b.x) * rocketId.flickerAmp +
                  Math.random() * rocketId.flickerAmp * 0.8);
              const radScale =
                rocketId.plumeRadialScale * (0.94 + Math.random() * 0.12);
              plume.scale.set(radScale, flicker, radScale);
            }
          }
          const tCore = entry.spinGroup.getObjectByName('thrusterCore');
          if (tCore) {
            tCore.visible = isThrusterActive;
            if (isThrusterActive) {
              const cMesh = tCore as THREE.Mesh;
              const cMat = cMesh.material as THREE.MeshBasicMaterial | undefined;
              if (cMat && 'color' in cMat && cMat.color) {
                cMat.color.set(rocketId.coreColorHex);
              }
              const cFlicker =
                rocketId.plumeRadialScale *
                (0.86 + Math.random() * rocketId.flickerAmp * 1.2);
              tCore.scale.setScalar(cFlicker);
            }
          }
          if (
            isThrusterActive &&
            state.isPlaying &&
            !state.isRewinding &&
            velMag > 0.01 &&
            particlesRef.current.length < MAX_PARTICLES - 6 &&
            Math.random() < rocketId.exhaustEmitChance
          ) {
            const dirX = b.vx / velMag;
            const dirY = b.vy / velMag;
            const dirZ = b.vz / velMag;
            const nozzleDist =
              rocketId.category === 'nuclear'
                ? 0.36
                : rocketId.category === 'small_destroyer'
                  ? 0.28
                  : 0.22;
            const isDust = rocketId.includeDustWake && Math.random() < 0.28;
            const jetSpeed =
              rocketId.category === 'nuclear'
                ? 1.9 + Math.random() * 1.8
                : rocketId.category === 'small_destroyer'
                  ? 1.6 + Math.random() * 1.4
                  : 0.85 + Math.random() * 0.75;
            const spread =
              rocketId.category === 'orbit' || rocketId.category === 'explorer'
                ? 0.24
                : 0.55;
            const exhaustParticle: DebrisParticle = {
              x: b.x - dirX * nozzleDist + (Math.random() - 0.5) * 0.05,
              y: b.y - dirY * nozzleDist + (Math.random() - 0.5) * 0.05,
              z: b.z - dirZ * nozzleDist + (Math.random() - 0.5) * 0.05,
              vx: -dirX * jetSpeed + (Math.random() - 0.5) * spread,
              vy: -dirY * jetSpeed + (Math.random() - 0.5) * spread,
              vz: -dirZ * jetSpeed + (Math.random() - 0.5) * spread,
              size: rocketId.exhaustSize,
              life:
                rocketId.category === 'orbit'
                  ? 0.24 + Math.random() * 0.14
                  : rocketId.category === 'explorer'
                    ? 0.32 + Math.random() * 0.2
                    : 0.42 + Math.random() * 0.28,
              maxLife:
                rocketId.category === 'orbit'
                  ? 0.38
                  : rocketId.category === 'explorer'
                    ? 0.52
                    : 0.7,
              decayRate: rocketId.category === 'orbit' ? 1.7 : 1.35,
              color: isDust ? '#cbd5e1' : rocketId.exhaustParticleColor,
            };
            const rocketCoordSpace = b.parentId ? 'physics' : 'unmapped-rocket';
            particleVisualMetadataMap.set(
              exhaustParticle,
              isDust
                ? {
                    coordSpace: rocketCoordSpace,
                    parentId: b.parentId,
                    profile: 'dust',
                  }
                : rocketId.category === 'explorer' || rocketId.category === 'orbit'
                  ? {
                      coordSpace: rocketCoordSpace,
                      parentId: b.parentId,
                      profile: 'spark',
                      coolColor: rocketId.exhaustCoolColor,
                    }
                  : {
                      coordSpace: rocketCoordSpace,
                      parentId: b.parentId,
                      profile: 'plasma',
                      coolColor: rocketId.exhaustCoolColor,
                    },
            );
            particlesRef.current.push(exhaustParticle);
          }
        }

        // Incoming Meteor Atmospheric Entry Heating (ONLY when target has atmosphere data)
        if (b.isIncomingImpactor && b.kind === 'asteroid') {
          let atmoTarget: CelestialBody | undefined = b.impactTargetId
            ? bodies.find((t) => t.id === b.impactTargetId)
            : undefined;
          if (!atmoTarget) {
            let bestDist = Infinity;
            for (let tIdx = 0; tIdx < bodies.length; tIdx++) {
              const cand = bodies[tIdx];
              if (cand.id === b.id || !hasTargetAtmosphereData(cand)) continue;
              const d = Math.hypot(cand.x - b.x, cand.y - b.y, cand.z - b.z);
              if (d < cand.radius * 2.35 && d < bestDist) {
                bestDist = d;
                atmoTarget = cand;
              }
            }
          }
          const entryState = computeMeteorAtmosphericEntryState(b, atmoTarget);
          if (entryState.active && atmoTarget) {
            const relVx = b.vx - atmoTarget.vx;
            const relVy = b.vy - atmoTarget.vy;
            const relVz = b.vz - atmoTarget.vz;
            const relSpd = Math.hypot(relVx, relVy, relVz);
            const fwdX = relSpd > 0.01 ? relVx / relSpd : 0;
            const fwdY = relSpd > 0.01 ? relVy / relSpd : 0;
            const fwdZ = relSpd > 0.01 ? relVz / relSpd : 1;

            if (meteorEntryGlowCursor < meteorEntryGlowPool.length) {
              const mg = meteorEntryGlowPool[meteorEntryGlowCursor++];
              mg.sprite.visible = true;
              mg.sprite.position.set(
                tmpBodyVisPos.x + fwdX * visualRadius * 0.72,
                tmpBodyVisPos.y + fwdY * visualRadius * 0.72,
                tmpBodyVisPos.z + fwdZ * visualRadius * 0.72,
              );
              mg.sprite.scale.setScalar(
                Math.max(1.2, visualRadius * (2.6 + entryState.entryIntensity * 2.2)),
              );
              mg.mat.color.set(entryState.glowColorHex);
              mg.mat.opacity = Math.min(0.88, 0.25 + entryState.entryIntensity * 0.62);
            }

            if (
              state.isPlaying &&
              !state.isRewinding &&
              particlesRef.current.length < MAX_PARTICLES - 6 &&
              Math.random() < 0.38 + entryState.entryIntensity * 0.55
            ) {
              const wakeP: DebrisParticle = {
                x: b.x - fwdX * b.radius * 0.55 + (Math.random() - 0.5) * b.radius * 0.45,
                y: b.y - fwdY * b.radius * 0.55 + (Math.random() - 0.5) * b.radius * 0.45,
                z: b.z - fwdZ * b.radius * 0.55 + (Math.random() - 0.5) * b.radius * 0.45,
                vx:
                  b.vx -
                  fwdX * (2.8 + entryState.entryIntensity * 4.5) +
                  (Math.random() - 0.5) * 1.4,
                vy:
                  b.vy -
                  fwdY * (2.8 + entryState.entryIntensity * 4.5) +
                  (Math.random() - 0.5) * 1.4,
                vz:
                  b.vz -
                  fwdZ * (2.8 + entryState.entryIntensity * 4.5) +
                  (Math.random() - 0.5) * 1.4,
                size: Math.max(0.45, b.radius * (0.55 + entryState.entryIntensity * 0.45)),
                life: 0.34 + Math.random() * 0.28,
                maxLife: 0.62,
                decayRate: 1.45,
                color: Math.random() < 0.28 ? '#ffffff' : entryState.glowColorHex,
              };
              particleVisualMetadataMap.set(wakeP, {
                coordSpace: 'physics',
                profile: wakeP.color === '#ffffff' ? 'spark' : 'plasma',
                coolColor: entryState.wakeCoolColorHex,
              });
              particlesRef.current.push(wakeP);
            }
          }
        }

        // Black Hole Spaghettification (visual tidal elongation + ripped matter stream)
        let appliedTidal = false;
        if (blackHoles.length > 0 && b.kind !== 'blackhole' && b.kind !== 'rocket') {
          let nearestBh: CelestialBody | null = null;
          let minBhDist = Infinity;
          for (let h = 0; h < blackHoles.length; h++) {
            const bh = blackHoles[h];
            const dBh = Math.hypot(bh.x - b.x, bh.y - b.y, bh.z - b.z);
            if (dBh < minBhDist) {
              minBhDist = dBh;
              nearestBh = bh;
            }
          }
          if (nearestBh) {
            const tidalOuter = nearestBh.radius * 7.2;
            const tidalInner = nearestBh.radius * 1.1;
            if (minBhDist < tidalOuter && minBhDist > 0.05) {
              const tRaw = THREE.MathUtils.clamp(
                1 - (minBhDist - tidalInner) / Math.max(0.5, tidalOuter - tidalInner),
                0,
                1,
              );
              const tSmooth = tRaw * tRaw * (3 - 2 * tRaw);
              const stretch = 1 + tSmooth * 2.25;
              const squeeze = 1 / Math.sqrt(stretch);
              tmpTidalDir
                .set(nearestBh.x - b.x, nearestBh.y - b.y, nearestBh.z - b.z)
                .normalize();
              entry.tidalGroup.quaternion.setFromUnitVectors(tmpZAxis, tmpTidalDir);
              entry.tidalGroup.scale.set(squeeze, squeeze, stretch);
              appliedTidal = true;

              if (
                state.isPlaying &&
                tSmooth > 0.14 &&
                particlesRef.current.length < MAX_PARTICLES - 4 &&
                Math.random() < 0.35 + tSmooth * 0.45
              ) {
                const pullSpd = 6 + tSmooth * 16;
                const spaghettifiedParticle: DebrisParticle = {
                  x: b.x + tmpTidalDir.x * b.radius * 0.75 + (Math.random() - 0.5) * b.radius * 0.4,
                  y: b.y + tmpTidalDir.y * b.radius * 0.75 + (Math.random() - 0.5) * b.radius * 0.4,
                  z: b.z + tmpTidalDir.z * b.radius * 0.75 + (Math.random() - 0.5) * b.radius * 0.4,
                  vx: tmpTidalDir.x * pullSpd,
                  vy: tmpTidalDir.y * pullSpd,
                  vz: tmpTidalDir.z * pullSpd,
                  size: 1.0 + Math.random() * 1.4,
                  color: tSmooth > 0.55 ? '#fde047' : b.color,
                  life: 0.42 + Math.random() * 0.35,
                  maxLife: 0.77,
                };
                particleVisualMetadataMap.set(spaghettifiedParticle, {
                  coordSpace: 'physics',
                  parentId: b.parentId,
                  profile: tSmooth > 0.55 ? 'plasma' : 'ejecta',
                });
                particlesRef.current.push(spaghettifiedParticle);
              }
            }
          }
        }
        if (!appliedTidal) {
          entry.tidalGroup.quaternion.identity();
          entry.tidalGroup.scale.setScalar(1);
        }

        const alwaysKeep =
          b.kind === 'sun' ||
          b.kind === 'blackhole' ||
          b.kind === 'rocket' ||
          Boolean(b.isIncomingImpactor) ||
          b.id === state.selectedId ||
          b.id === followId ||
          b.id === surfId;

        let shouldRenderEntry = alwaysKeep;
        if (!shouldRenderEntry) {
          tmpCullSphere.center.copy(entry.root.position);
          tmpCullSphere.radius = Math.max(1.2, visualRadius * (b.hasRings ? 2.65 : 1.65));
          if (tmpFrustum.intersectsSphere(tmpCullSphere)) {
            const pixelDiam =
              (visualRadius * 2 * viewH) / (Math.max(0.5, camDist) * 2 * tanHalfFov);
            shouldRenderEntry = pixelDiam >= 0.45 || camDist < 1200;
          }
        }
        entry.root.visible = shouldRenderEntry;

        if (shouldRenderEntry) {
          if (!entry.mapsLoaded && getRealSolarSystemBodyConfig(b.id)) {
            const dCam = camera.position.distanceTo(entry.root.position);
            if (dCam < Math.max(120, visualRadius * 45)) {
              enqueueRealBodyBundleHydration(b, 420);
            }
          }
          if (b.kind !== 'rocket' && rotDt !== 0) {
            const spinSign = b.rotationPeriodHours < 0 ? -1 : 1;
            const baseSpinSpeed = b.kind === 'blackhole' ? 1.8 : 0.45;
            entry.spinGroup.rotation.y += rotDt * baseSpinSpeed * b.rotationRate * spinSign;
            if (entry.cloudMesh && entry.boreVersion === 0) {
              entry.cloudMesh.rotation.y += rotDt * entry.cloudDriftSpeed;
              if (entry.cloudDamageUniforms) {
                entry.cloudDamageUniforms.uCloudRotY.value = entry.cloudMesh.rotation.y;
              }
            }
            if (entry.ringBundle) {
              entry.ringBundle.group.rotation.y += rotDt * 0.22;
            }
          }

          if (entry.blackHoleBundle) {
            const bhJetScale = Math.min(
              2.2,
              Math.max(0.25, Math.log10(Math.max(10, b.mass)) * 0.27),
            );
            entry.blackHoleBundle.setJetScale(bhJetScale);
            entry.blackHoleBundle.setDiskBrightness?.(b.accretionIntensity ?? 1.0);
            entry.blackHoleBundle.update(nowSec, camera);
          }

          if (entry.atmoMat) {
            entry.atmoMat.uniforms.uStarWorldPos.value.copy(tmpSunWorldPos);
            entry.atmoMat.uniforms.uHasSecondaryStar.value = secondaryStar ? 1.0 : 0.0;
            if (secondaryStar) {
              entry.atmoMat.uniforms.uSecondaryStarWorldPos.value.copy(tmpSecondStarPos);
            }
          }

          if (entry.earthNightUniforms) {
            entry.earthNightUniforms.uStarWorldPos.value.copy(tmpSunWorldPos);
            entry.earthNightUniforms.uHasSecondaryStar.value = secondaryStar ? 1.0 : 0.0;
            if (secondaryStar) {
              entry.earthNightUniforms.uSecondaryStarWorldPos.value.copy(tmpSecondStarPos);
            }
            entry.earthNightUniforms.uCityLightsEnabled.value =
              b.id === 'earth' &&
              entry.mapsLoaded &&
              state.colorMode === 'normal' &&
              b.temperatureC < 180 &&
              (b.hp ?? 100) > 55
                ? 1.0
                : 0.0;
          }

          const wantsRings =
            Boolean(b.hasRings) &&
            (b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon');
          if (wantsRings !== entry.lastHasRings) {
            if (wantsRings && !entry.ringRadialMesh && !entry.ringBundle) {
              attachRingToEntry(entry, b);
            } else if (!wantsRings && (entry.ringBundle || entry.ringRadialCleanup)) {
              entry.ringRadialCleanup?.();
              entry.ringRadialCleanup = null;
              entry.ringRadialMesh = null;
              if (entry.ringBundle) {
                entry.spinGroup.remove(entry.ringBundle.group);
                entry.ringBundle.dispose();
                entry.ringBundle = null;
              }
              entry.pendingRing = false;
            }
            entry.lastHasRings = wantsRings;
          }

          if (entry.surfaceMat) {
            const speedKmS = computeSimVelocityToKmS(
              Math.hypot(b.vx, b.vy, b.vz),
              auWorldUnitsRef.current,
            );
            applyBodyColorModeAppearance(
              entry.surfaceMat,
              state.colorMode,
              b.baseTemperatureC,
              b.temperatureC,
              speedKmS,
              b.mass,
              crackEmissiveTex,
              b.hp ?? 100,
            );
            if (!entry.mapsLoaded && state.colorMode === 'normal') {
              entry.surfaceMat.color.multiply(
                tmpColor.set(b.meteorKind === 'iron' ? '#94a3b8' : b.color),
              );
            }

            // Progressive Wavefront Light Illumination: close planets light up FIRST, distant planets LATER
            let waveBrightness = 0;
            tmpWaveAccum.setRGB(0, 0, 0);
            for (let w = 0; w < spaceBlastWaves.length; w++) {
              const sw = spaceBlastWaves[w];
              if (!sw.active) continue;
              const dw = Math.hypot(b.x - sw.x, b.y - sw.y, b.z - sw.z);
              const bandW = Math.max(46, sw.maxRadius * 0.19);
              const deltaR = (dw - sw.currentRadius) / bandW;
              const env = Math.exp(-(deltaR * deltaR));
              if (env > 0.015) {
                const progress = Math.min(1, sw.age / Math.max(0.1, sw.duration));
                const strength = env * (1 - progress * 0.68) * sw.peakGlow * 0.52;
                waveBrightness += strength;
                tmpWaveTint.copy(sw.color).multiplyScalar(strength);
                tmpWaveAccum.add(tmpWaveTint);
              }
            }
            if (waveBrightness > 0.01 && state.colorMode === 'normal') {
              if (!entry.surfaceMat.emissiveMap) {
                entry.surfaceMat.emissive.add(tmpWaveAccum);
                entry.surfaceMat.emissiveIntensity = Math.min(
                  2.4,
                  Math.max(entry.surfaceMat.emissiveIntensity, 0) + waveBrightness,
                );
              }
              if (entry.cloudMesh) {
                const cMat = entry.cloudMesh.material as THREE.MeshStandardMaterial;
                cMat.emissive.copy(tmpWaveAccum);
                cMat.emissiveIntensity = Math.min(1.6, waveBrightness * 0.85);
              }
            } else if (entry.cloudMesh) {
              const cMat = entry.cloudMesh.material as THREE.MeshStandardMaterial;
              cMat.emissive.setRGB(0, 0, 0);
              cMat.emissiveIntensity = 0;
            }
          } else if (entry.sunShaderMat) {
            const starK = b.starTempK ?? 5778;
            const isRed = starK < 3950;
            entry.sunHeatBoost = Math.max(0, entry.sunHeatBoost - realDt * 0.55);
            entry.sunShaderMat.uniforms.uTime.value = nowSec;
            entry.sunShaderMat.uniforms.uHeatBoost.value =
              entry.sunHeatBoost + (b.temperatureC > 12000 ? 0.75 : 0);

            if (b.temperatureC > 15000 || starK >= 10000) {
              entry.sunShaderMat.uniforms.uCoolColor.value.copy(tmpSuperNovaCool);
              entry.sunShaderMat.uniforms.uMidColor.value.copy(tmpSuperNovaMid);
              entry.sunShaderMat.uniforms.uHotColor.value.copy(tmpSuperNovaHot);
            } else if (starK >= 6800) {
              entry.sunShaderMat.uniforms.uCoolColor.value.set('#f59e0b');
              entry.sunShaderMat.uniforms.uMidColor.value.set('#fef08a');
              entry.sunShaderMat.uniforms.uHotColor.value.set('#ffffff');
            }

            if (entry.sunCoronaMat) {
              entry.sunCoronaMat.uniforms.uTime.value = nowSec;
              entry.sunCoronaMat.uniforms.uHeatBoost.value = entry.sunHeatBoost;
              entry.sunCoronaMat.uniforms.uColor.value.set(b.glowColor || '#fb923c');
            }

            if (b === primaryStar) {
              sunPointLight.color.set(
                b.temperatureC > 15000 || starK >= 10000
                  ? '#e0f2fe'
                  : isRed
                    ? '#fed7aa'
                    : '#fff8eb',
              );
              sunShadowLight.color.set(
                b.temperatureC > 15000 || starK >= 10000
                  ? '#e0f2fe'
                  : isRed
                    ? '#fed7aa'
                    : '#fff8eb',
              );
            }

            const starScaleCompensator =
              visualRadius > 0 && b.radius > 0 ? b.radius / visualRadius : 1;
            if (entry.sunCoronaSprite) {
              const coronaLocalScale = 4.5 * starScaleCompensator;
              entry.sunCoronaSprite.scale.set(coronaLocalScale, coronaLocalScale, 1);
            }
            if (entry.sunFlareSprite && entry.sunFlareMat) {
              camera.getWorldDirection(tmpCamDir);
              tmpToSunDir.copy(entry.root.position).sub(camera.position).normalize();
              const facing = Math.max(0, tmpCamDir.dot(tmpToSunDir));
              const flareBoost = Math.pow(facing, 2.2);
              entry.sunFlareMat.opacity =
                0.24 + flareBoost * 0.55 + entry.sunHeatBoost * 0.18;
              const flareScale =
                (7.8 + flareBoost * 4.4 + entry.sunHeatBoost * 2.2) *
                starScaleCompensator;
              entry.sunFlareSprite.scale.set(flareScale, flareScale, 1);
            }
          }
        }

        // Trails: always for rockets and incoming impactors, or for ALL bodies when showTrails is toggled ON
        const drawTrail =
          b.kind === 'rocket' || Boolean(b.isIncomingImpactor) || state.showTrails;
        if (drawTrail && b.trail.length > 1) {
          entry.trailLine.visible = true;
          const tLen = writeVisualTrailPositions(
            b,
            entry.trailPositions,
            MAX_TRAIL_POINTS,
            tmpBodyPosCtx,
            trailPointParentCache,
          );
          entry.trailGeo.setDrawRange(0, tLen);
          (entry.trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate =
            true;
        } else {
          entry.trailLine.visible = false;
          entry.trailGeo.setDrawRange(0, 0);
        }

        pickList.push(entry.hitMesh);
        if (entry.surfaceMesh) {
          surfacePickList.push(entry.surfaceMesh);
        }
        if (entry.splitCapMesh) {
          surfacePickList.push(entry.splitCapMesh);
        }
        if (entry.boreGroup) {
          for (let bc = 0; bc < entry.boreGroup.children.length; bc++) {
            surfacePickList.push(entry.boreGroup.children[bc]);
          }
        }
        if (entry.ringRadialMesh) {
          surfacePickList.push(entry.ringRadialMesh);
        }
      }

      // Tight SpotLight shadow tracking (active only when close enough for shadows to resolve cleanly)
      if (!isSoftwareGl && primaryStar) {
        let shadowTargetBody: CelestialBody | undefined =
          bodies.find(
            (item) =>
              (item.id === state.selectedId ||
                item.id === cameraFollowIdRef.current) &&
              item.kind !== 'sun',
          ) ?? undefined;
        if (!shadowTargetBody) {
          let bestDist = Infinity;
          for (let i = 0; i < bodies.length; i++) {
            const item = bodies[i];
            if (item.kind !== 'planet') continue;
            const itemEntry = bodyMeshes.get(item.id);
            let ix = item.x;
            let iy = item.y;
            let iz = item.z;
            if (itemEntry) {
              ix = itemEntry.root.position.x;
              iy = itemEntry.root.position.y;
              iz = itemEntry.root.position.z;
            } else {
              resolveBodyVisualPosition(
                item,
                tmpBodyPosCtx,
                tmpShadowBodyVisPos,
              );
              ix = tmpShadowBodyVisPos.x;
              iy = tmpShadowBodyVisPos.y;
              iz = tmpShadowBodyVisPos.z;
            }
            const dCam = Math.hypot(
              ix - camera.position.x,
              iy - camera.position.y,
              iz - camera.position.z,
            );
            const weightedDist = item.hasRings ? dCam * 0.55 : dCam;
            if (weightedDist < bestDist) {
              bestDist = weightedDist;
              shadowTargetBody = item;
            }
          }
        }
        if (shadowTargetBody) {
          const targetEntry = bodyMeshes.get(shadowTargetBody.id);
          if (targetEntry) {
            tmpShadowTargetVisPos.x = targetEntry.root.position.x;
            tmpShadowTargetVisPos.y = targetEntry.root.position.y;
            tmpShadowTargetVisPos.z = targetEntry.root.position.z;
          } else {
            resolveBodyVisualPosition(
              shadowTargetBody,
              tmpBodyPosCtx,
              tmpShadowTargetVisPos,
            );
          }
          tmpShadowSunVisPos.x = tmpSunWorldPos.x;
          tmpShadowSunVisPos.y = tmpSunWorldPos.y;
          tmpShadowSunVisPos.z = tmpSunWorldPos.z;
          tmpShadowCamPos.x = camera.position.x;
          tmpShadowCamPos.y = camera.position.y;
          tmpShadowCamPos.z = camera.position.z;
          computeShadowFrustumVisualParams(
            shadowTargetBody,
            tmpShadowTargetVisPos,
            tmpShadowSunVisPos,
            tmpShadowCamPos,
            getBodyVisualRadius,
            tmpShadowFrustumParams,
          );
          sunShadowLight.castShadow = tmpShadowFrustumParams.shadowNearEnough;
          if (tmpShadowFrustumParams.shadowNearEnough) {
            sunShadowLight.target.position.set(
              tmpShadowTargetVisPos.x,
              tmpShadowTargetVisPos.y,
              tmpShadowTargetVisPos.z,
            );
            sunShadowLight.angle = tmpShadowFrustumParams.angle;
            sunShadowLight.shadow.camera.near = tmpShadowFrustumParams.near;
            sunShadowLight.shadow.camera.far = tmpShadowFrustumParams.far;
            sunShadowLight.shadow.camera.updateProjectionMatrix();
          }
        } else {
          sunShadowLight.castShadow = false;
        }
      } else {
        sunShadowLight.castShadow = false;
      }

      currentSurfacePickTargets = surfacePickList;
      return pickList;
    };

    const tmpTargetVec = new THREE.Vector3();
    const tmpDesiredCamPos = new THREE.Vector3();
    const tmpDesiredLookTarget = new THREE.Vector3();
    const tmpNdc = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const eclipticPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const planeIntersectPt = new THREE.Vector3();
    const tmpColor = new THREE.Color();
    const tmpOffset = new THREE.Vector3();
    const tmpLaserFrom = new THREE.Vector3();
    const tmpLaserTo = new THREE.Vector3();
    const tmpLaserDir = new THREE.Vector3();
    const tmpHitLocal = new THREE.Vector3();
    const tmpHitLocalNorm = new THREE.Vector3();
    const tmpLocalTracePt = new THREE.Vector3();
    const tmpImpactRestorePos = new THREE.Vector3();
    const tmpSurfaceNormal = new THREE.Vector3();
    let currentSurfacePickTargets: THREE.Object3D[] = [];
    let currentPickTargets: THREE.Object3D[] = syncVisualsWithBodies(0, 0, 0);

    const prioritizeBodyVisual = (id: string) => {
      const target = bodiesRef.current.find((b) => b.id === id);
      if (!target) return;
      const entry = bodyMeshes.get(id);
      if (
        entry &&
        entry.pendingRing &&
        !entry.ringRadialMesh &&
        !entry.ringBundle &&
        target.hasRings
      ) {
        attachRingToEntry(entry, target);
      }
      if (entry && !entry.mapsLoaded) {
        if (getRealSolarSystemBodyConfig(target.id)) {
          enqueueRealBodyBundleHydration(target, 1000);
        } else {
          enqueueBodyTextureHydration(target, 1200);
        }
      }
      syncLoadingIndicatorForSelection();
    };

    threeApiRef.current = {
      zoomBy: (factor: number) => {
        camFlightActive = false;
        camFlightBodyId = null;
        camCenterFlightActive = false;
        camCenterFlightMode = 'static';
        entryGlideActive = false;
        if (cameraFollowIdRef.current) {
          const followTarget =
            bodiesRef.current.find((b) => b.id === cameraFollowIdRef.current) ??
            cometsRef.current.find((c) => c.id === cameraFollowIdRef.current);
          if (followTarget) {
            syncCamBodyCtx('kind' in followTarget && Boolean(followTarget.parentId));
            resolveCameraFollowTargetVisualPosition(
              followTarget,
              tmpCamBodyPosCtx,
              tmpCamTargetVisPos,
            );
            const followVisR =
              'kind' in followTarget
                ? getBodyVisualRadius(followTarget)
                : followTarget.radius;
            applyFollowOrbitControlsPolicy(
              followVisR,
              Math.max(24, camera.position.distanceTo(controls.target)),
            );
            controls.target.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
            lastFollowBodyId = followTarget.id;
            lastFollowBodyPos.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
          }
        } else {
          releaseSoftEarthAnchor();
        }
        tmpOffset.copy(camera.position).sub(controls.target);
        const len = Math.max(
          controls.minDistance,
          Math.min(controls.maxDistance, tmpOffset.length() * factor),
        );
        tmpOffset.setLength(len);
        camera.position.copy(controls.target).add(tmpOffset);
        controls.update();
        spaceAudio.playZoom(factor < 1 ? 'in' : 'out', 120);
      },
      resetCamera: (
        pos?: [number, number, number],
        immediate = false,
        target?: [number, number, number],
      ) => {
        if (!immediate) {
          spaceAudio.playCenterCamera();
        }
        camFlightActive = false;
        camFlightBodyId = null;
        entryGlideActive = false;
        releaseSoftEarthAnchor();
        cameraFollowIdRef.current = null;
        lastFollowBodyId = null;
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
        applyFreeOverviewOrbitControlsPolicy(true);
        sceneCallbacksRef.current.onFollowChange(null);
        sceneCallbacksRef.current.onObservationModeChange('overview');
        const dst = pos ?? [0, 520, 960];
        const tgt = target ?? [0, 0, 0];
        if (immediate) {
          camCenterFlightActive = false;
          camCenterFlightMode = 'static';
          controls.target.set(tgt[0], tgt[1], tgt[2]);
          camera.position.set(dst[0], dst[1], dst[2]);
          controls.update();
        } else {
          camCenterStartPos.copy(camera.position);
          camCenterStartTarget.copy(controls.target);
          camCenterFlightElapsed = 0;
          camCenterDesiredPos.set(dst[0], dst[1], dst[2]);
          camCenterDesiredTarget.set(tgt[0], tgt[1], tgt[2]);
          camCenterFlightMode = 'static';
          camCenterFlightActive = true;
        }
      },
      focusEarthFirst: (immediate = false) => {
        if (!immediate) {
          spaceAudio.playCenterCamera();
        }
        camFlightActive = false;
        camFlightBodyId = null;
        entryGlideActive = false;
        cameraFollowIdRef.current = null;
        lastFollowBodyId = null;
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
        applyFreeOverviewOrbitControlsPolicy(true);
        sceneCallbacksRef.current.onFollowChange(null);
        sceneCallbacksRef.current.onObservationModeChange('overview');
        const pose = computeBalancedEarthFirstPose();
        if (immediate) {
          camCenterFlightActive = false;
          camCenterFlightMode = 'static';
          controls.target.copy(pose.target);
          camera.position.copy(pose.position);
          controls.update();
          softEarthAnchorActiveRef.current = Boolean(pose.earthPos);
        } else {
          camCenterStartPos.copy(camera.position);
          camCenterStartTarget.copy(controls.target);
          camCenterFlightElapsed = 0;
          camCenterDesiredPos.copy(pose.position);
          camCenterDesiredTarget.copy(pose.target);
          camCenterFlightMode = pose.earthPos ? 'earth-first' : 'overview';
          camCenterFlightActive = true;
          softEarthAnchorActiveRef.current = Boolean(pose.earthPos);
        }
      },
      focusSystemOverview: (immediate = false) => {
        if (!immediate) {
          spaceAudio.playCenterCamera();
        }
        camFlightActive = false;
        camFlightBodyId = null;
        entryGlideActive = false;
        releaseSoftEarthAnchor();
        cameraFollowIdRef.current = null;
        lastFollowBodyId = null;
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
        applyFreeOverviewOrbitControlsPolicy(true);
        sceneCallbacksRef.current.onFollowChange(null);
        sceneCallbacksRef.current.onObservationModeChange('overview');
        const pose = computeSystemOverviewPose();
        if (immediate) {
          camCenterFlightActive = false;
          camCenterFlightMode = 'static';
          controls.target.copy(pose.target);
          camera.position.copy(pose.position);
          controls.update();
        } else {
          camCenterStartPos.copy(camera.position);
          camCenterStartTarget.copy(controls.target);
          camCenterFlightElapsed = 0;
          camCenterDesiredPos.copy(pose.position);
          camCenterDesiredTarget.copy(pose.target);
          camCenterFlightMode = 'overview';
          camCenterFlightActive = true;
        }
      },
      unfollowCamera: () => {
        camFlightActive = false;
        camFlightBodyId = null;
        camCenterFlightActive = false;
        camCenterFlightMode = 'static';
        entryGlideActive = false;
        releaseSoftEarthAnchor();
        cameraFollowIdRef.current = null;
        lastFollowBodyId = null;
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
        applyFreeOverviewOrbitControlsPolicy(true);
        sceneCallbacksRef.current.onFollowChange(null);
        sceneCallbacksRef.current.onObservationModeChange('overview');
      },
      clearTransientVfxPools: () => {
        meteorEntryGlowCursor = 0;
        bhSwallowTracker.clear();
        prevRenderedParticleCount = 1;
        for (const slot of blastLights) {
          slot.life = 0;
          slot.priority = 1;
          slot.light.intensity = 0;
        }
        for (const fb of fireballPool) {
          fb.active = false;
          fb.age = 0;
          fb.priority = 1;
          fb.aspectZ = 1;
          fb.grp.visible = false;
          fb.grp.quaternion.identity();
          fb.grp.scale.setScalar(1);
          fb.coreMat.uniforms.uOpacity.value = 0;
          fb.coreMat.uniforms.uAge.value = 0;
          fb.shellMat.uniforms.uOpacity.value = 0;
          fb.shellMat.uniforms.uAge.value = 0;
        }
        for (const sw of spaceBlastWaves) {
          sw.active = false;
          sw.age = 0;
          sw.priority = 1;
          sw.grp.visible = false;
          sw.grp.scale.setScalar(1);
          sw.haloMesh.quaternion.identity();
          sw.shellMat.uniforms.uOpacity.value = 0;
          sw.haloMat.opacity = 0;
          for (let m = 0; m < sw.mistSprites.length; m++) {
            sw.mistSprites[m].mat.opacity = 0;
          }
        }
        for (const tr of toolRingPool) {
          tr.active = false;
          tr.age = 0;
          tr.delaySec = 0;
          tr.priority = 1;
          tr.followBodyId = undefined;
          tr.mat.opacity = 0;
          tr.mesh.visible = false;
          tr.mesh.quaternion.identity();
          tr.mesh.scale.setScalar(1);
        }
        for (const mg of meteorEntryGlowPool) {
          mg.sprite.visible = false;
          mg.mat.opacity = 0;
        }
        for (const seq of supernovaSequences) {
          seq.active = false;
          seq.age = 0;
          seq.priority = 4;
          seq.emittedPlasmaStage = false;
          seq.emittedStage1 = false;
          seq.emittedStage2 = false;
        }
        laserCutTraceLine.visible = false;
        laserCutTraceGeo.setDrawRange(0, 0);
        particleGeo.setDrawRange(0, 0);
        for (const m of shockwaveMeshes) {
          m.visible = false;
          (m.material as THREE.MeshBasicMaterial).opacity = 0;
        }
      },
      fullSceneReset: () => {
        laserActive = false;
        extremeBorePendingShot = false;
        spaceAudio.stopLaser();
        spaceAudio.updateRocketPropulsion(false);
        spaceAudio.updateMeteorRush(false);
        spaceAudio.updateBlackHoleSuction(0, 0);
        laserTargetId = null;
        hasPrevLaserLocalDir = false;
        hasPrevLaserWorldPos = false;
        resetLaserSweepState(laserSweepState);
        lastSweepAcceptedStep = false;
        pendingActionEventsRef.current.length = 0;
        forceDragBodyId = null;
        pointerActionRef.current = null;
        hasAimHover = false;
        aimHoverBodyId = null;
        laserBeamMesh.visible = false;
        laserMuzzleSprite.visible = false;
        laserHotspotSprite.visible = false;
        laserCutTraceLine.visible = false;
        laserCutTraceGeo.setDrawRange(0, 0);
        forceArrow.visible = false;
        predictionLine.visible = false;
        aimReticleGroup.visible = false;
        controls.enabled = true;
        setActionCameraLocked(false);
        setActionHiddenInspector(false);
        setLoadingTextureName(null);
        meteorEntryGlowCursor = 0;
        bhSwallowTracker.clear();
        prevRenderedParticleCount = 1;
        for (const slot of blastLights) {
          slot.life = 0;
          slot.priority = 1;
          slot.light.intensity = 0;
        }
        for (const fb of fireballPool) {
          fb.active = false;
          fb.age = 0;
          fb.priority = 1;
          fb.aspectZ = 1;
          fb.grp.visible = false;
          fb.grp.quaternion.identity();
          fb.grp.scale.setScalar(1);
          fb.coreMat.uniforms.uOpacity.value = 0;
          fb.coreMat.uniforms.uAge.value = 0;
          fb.shellMat.uniforms.uOpacity.value = 0;
          fb.shellMat.uniforms.uAge.value = 0;
        }
        for (const sw of spaceBlastWaves) {
          sw.active = false;
          sw.age = 0;
          sw.priority = 1;
          sw.grp.visible = false;
          sw.grp.scale.setScalar(1);
          sw.haloMesh.quaternion.identity();
          sw.shellMat.uniforms.uOpacity.value = 0;
          sw.haloMat.opacity = 0;
          for (let m = 0; m < sw.mistSprites.length; m++) {
            sw.mistSprites[m].mat.opacity = 0;
          }
        }
        for (const tr of toolRingPool) {
          tr.active = false;
          tr.age = 0;
          tr.delaySec = 0;
          tr.priority = 1;
          tr.followBodyId = undefined;
          tr.mat.opacity = 0;
          tr.mesh.visible = false;
          tr.mesh.quaternion.identity();
          tr.mesh.scale.setScalar(1);
        }
        for (const mg of meteorEntryGlowPool) {
          mg.sprite.visible = false;
          mg.mat.opacity = 0;
        }
        for (const seq of supernovaSequences) {
          seq.active = false;
          seq.age = 0;
          seq.priority = 4;
          seq.emittedPlasmaStage = false;
          seq.emittedStage1 = false;
          seq.emittedStage2 = false;
        }
        splitCutProfilesRef.current.clear();
        splitCutProfilesByNormalRef.current.clear();
        bodyBoresRef.current.clear();
        for (const entry of bodyMeshes.values()) {
          worldGroup.remove(entry.root);
          worldGroup.remove(entry.trailLine);
          entry.ringRadialCleanup?.();
          entry.ringBundle?.dispose();
          entry.blackHoleBundle?.dispose();
          entry.damageOverlay?.dispose();
          entry.localSliceCapCleanup?.();
          entry.splitCapCleanup?.();
          entry.boreCleanup?.();
        }
        bodyMeshes.clear();
        for (const el of labelDomMap.values()) {
          el.remove();
        }
        labelDomMap.clear();
        hydrationQueue.length = 0;
        queuedOrActiveKeys.clear();
        particleGeo.setDrawRange(0, 0);
        for (const m of shockwaveMeshes) {
          m.visible = false;
          (m.material as THREE.MeshBasicMaterial).opacity = 0;
        }
        hzOverlay.reset();
        hzThermalOverlay.reset();
      },
      focusBody: (id: string, distScale?: number) => {
        const target = bodiesRef.current.find((b) => b.id === id);
        if (!target) return;
        prioritizeBodyVisual(id);
        entryGlideActive = false;
        camCenterFlightActive = false;
        camCenterFlightMode = 'static';
        clearOrbitControlsInertia();
        releaseSoftEarthAnchor();
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
        syncCamBodyCtx(Boolean(target.parentId));
        resolveCameraFollowTargetVisualPosition(
          target,
          tmpCamBodyPosCtx,
          tmpCamTargetVisPos,
        );
        cameraFollowIdRef.current = id;
        lastFollowBodyId = id;
        lastFollowBodyPos.set(
          tmpCamTargetVisPos.x,
          tmpCamTargetVisPos.y,
          tmpCamTargetVisPos.z,
        );
        const visR = getBodyVisualRadius(target);
        const framedDist = computeFramedDistance(target, distScale);
        applyFollowOrbitControlsPolicy(visR, framedDist);
        sceneCallbacksRef.current.onFollowChange(id);
        sceneCallbacksRef.current.onObservationModeChange('inspect');
        camFlightBodyId = id;
        camFlightDist = framedDist;

        tmpOffset.copy(camera.position).sub(controls.target);
        if (tmpOffset.lengthSq() < 0.01) {
          camFlightUnitDir.set(0.55, 0.48, 0.68).normalize();
        } else {
          camFlightUnitDir.copy(tmpOffset).normalize();
          if (camFlightUnitDir.y < 0.22) {
            camFlightUnitDir.y = 0.34;
            camFlightUnitDir.normalize();
          }
        }
        camFlightActive = true;
      },
      followBodyWide: (id: string) => {
        const bodyTarget = bodiesRef.current.find((b) => b.id === id);
        const cometTarget = !bodyTarget
          ? cometsRef.current.find((c) => c.id === id)
          : undefined;
        const followTarget = bodyTarget ?? cometTarget;
        if (!followTarget) return;
        if (bodyTarget) prioritizeBodyVisual(id);
        entryGlideActive = false;
        camCenterFlightActive = false;
        camCenterFlightMode = 'static';
        clearOrbitControlsInertia();
        releaseSoftEarthAnchor();
        surfaceViewIdRef.current = null;
        setSurfaceViewActive(false);
        const sunBody = syncCamBodyCtx(Boolean(bodyTarget?.parentId));
        resolveCameraFollowTargetVisualPosition(
          followTarget,
          tmpCamBodyPosCtx,
          tmpCamTargetVisPos,
        );
        if (sunBody) {
          resolveCameraFollowTargetVisualPosition(
            sunBody,
            tmpCamBodyPosCtx,
            tmpCamSunVisPos,
          );
        } else {
          tmpCamSunVisPos.x = 0;
          tmpCamSunVisPos.y = 0;
          tmpCamSunVisPos.z = 0;
        }
        const visR = bodyTarget
          ? getBodyVisualRadius(bodyTarget)
          : followTarget.radius;
        const inspectDist = bodyTarget
          ? computeFramedDistance(bodyTarget)
          : Math.max(8, Math.min(36, followTarget.radius * 9));
        const widePose = computeWideFollowObservationPose({
          bodyPos: tmpCamTargetVisPos,
          sunPos: tmpCamSunVisPos,
          bodyVisualRadius: visR,
          hasRings: Boolean(bodyTarget?.hasRings),
          isSunTarget: bodyTarget?.kind === 'sun',
          inspectDistance: inspectDist,
          aspect: camera.aspect,
          zoomScale: 1.0,
        });

        cameraFollowIdRef.current = id;
        lastFollowBodyId = id;
        lastFollowBodyPos.set(
          tmpCamTargetVisPos.x,
          tmpCamTargetVisPos.y,
          tmpCamTargetVisPos.z,
        );
        applyFollowOrbitControlsPolicy(visR, widePose.distance);
        sceneCallbacksRef.current.onFollowChange(id);
        sceneCallbacksRef.current.onObservationModeChange('follow_wide');

        camFlightBodyId = id;
        camFlightDist = widePose.distance;
        camFlightUnitDir
          .set(
            widePose.position.x - widePose.target.x,
            widePose.position.y - widePose.target.y,
            widePose.position.z - widePose.target.z,
          )
          .normalize();
        camFlightActive = true;
      },
      prioritizeBody: prioritizeBodyVisual,
      syncBodiesImmediately: () => {
        currentPickTargets = syncVisualsWithBodies(0);
        syncBeltInstancedMeshes();
        syncHabitableZoneNow();
      },
      rebuildOrbitGuides,
      rebuildCometVisuals,
      syncHabitableZone: syncHabitableZoneNow,
      getScreenEdgeLaunchOrigin: (
        targetWorld: {x: number; y: number; z: number},
        targetRadius = 2,
      ) => {
        tmpAimTarget.set(targetWorld.x, targetWorld.y, targetWorld.z);
        camera.getWorldDirection(tmpAimCamDir);
        tmpAimRight.crossVectors(tmpAimCamDir, camera.up).normalize();
        tmpAimUp.crossVectors(tmpAimRight, tmpAimCamDir).normalize();
        const dist = Math.max(10, camera.position.distanceTo(tmpAimTarget));
        // Place launch origin inside visible lower-right corner of viewport on both mobile & desktop
        const spawnDepth = Math.max(
          7,
          Math.min(dist * 0.56, Math.max(9, dist - targetRadius * 1.4 - 4)),
        );
        const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * spawnDepth;
        const halfW = halfH * Math.max(0.42, camera.aspect);
        const sideOff = Math.max(3.5, halfW * 0.72);
        const downOff = Math.max(2.8, halfH * 0.62);
        tmpAimOrigin
          .copy(camera.position)
          .addScaledVector(tmpAimCamDir, spawnDepth)
          .addScaledVector(tmpAimRight, sideOff)
          .addScaledVector(tmpAimUp, -downOff);
        return {x: tmpAimOrigin.x, y: tmpAimOrigin.y, z: tmpAimOrigin.z};
      },
      getBodyVisualRadius: (body: CelestialBody) => getBodyVisualRadius(body),
      clearAimHover: () => {
        hasAimHover = false;
        aimHoverBodyId = null;
      },
      triggerBlastAt: triggerVisualBlast,
      triggerToolIndicator,
    };

    // Pointer interaction states: Force Push drag, Laser Heating hold, Tap-to-Target Rocket/Collide, Click Inspect
    let downX = 0;
    let downY = 0;
    let forceDragBodyId: string | null = null;
    let laserActive = false;
    let extremeBorePendingShot = false;
    let laserTargetId: string | null = null;
    const laserLocalDir = new THREE.Vector3(0, 0, 1);
    const prevLaserLocalDir = new THREE.Vector3(0, 0, 1);
    let hasPrevLaserLocalDir = false;
    const laserFreeWorldTarget = new THREE.Vector3();
    const prevLaserWorldPos = new THREE.Vector3();
    let hasPrevLaserWorldPos = false;
    let lastLaserStampTime = 0;
    let lastLaserSparkTime = 0;
    let hasLastLaserPointer = false;
    let lastLaserClientX = 0;
    let lastLaserClientY = 0;
    let laserPointerLeftCanvas = false;
    let lastLaserSpaceDepth = 80;
    const laserSweepState = createLaserSweepState();
    let lastSweepAcceptedStep = false;
    const tmpInertialHitDir = new THREE.Vector3();
    let hasAimHover = false;
    let aimHoverBodyId: string | null = null;
    const aimHoverWorld = new THREE.Vector3();
    const tmpAimCamDir = new THREE.Vector3();
    const tmpAimRight = new THREE.Vector3();
    const tmpAimUp = new THREE.Vector3();
    const tmpAimOrigin = new THREE.Vector3();
    const tmpAimTarget = new THREE.Vector3();
    const tmpViewDepthPlane = new THREE.Plane();

    const getNdcFromClient = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      tmpNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      tmpNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const getNdcFromPointer = (e: globalThis.PointerEvent) =>
      getNdcFromClient(e.clientX, e.clientY);

    const resolveAimPointAtClient = (
      clientX: number,
      clientY: number,
      strictSurfaceForNonRocket = false,
    ): boolean => {
      getNdcFromClient(clientX, clientY);
      raycaster.setFromCamera(tmpNdc, camera);
      const surfHits = raycaster.intersectObjects(currentSurfacePickTargets, false);
      if (surfHits.length > 0) {
        const body = resolveBodyPickFromHits(surfHits, bodiesRef.current, false);
        if (body && resolveLaserHitFallbackPolicy(body.kind, true)) {
          aimHoverBodyId = body.id;
          aimHoverWorld.copy(surfHits[0].point);
          lastLaserSpaceDepth = THREE.MathUtils.clamp(
            camera.position.distanceTo(aimHoverWorld),
            12,
            1800,
          );
          hasAimHover = true;
          return true;
        }
      }

      const fallbackHits = raycaster.intersectObjects(currentPickTargets, false);
      if (fallbackHits.length > 0) {
        const body = resolveBodyPickFromHits(fallbackHits, bodiesRef.current, false);
        if (
          body &&
          (!strictSurfaceForNonRocket ||
            resolveLaserHitFallbackPolicy(body.kind, false))
        ) {
          aimHoverBodyId = body.id;
          getBodyVisualCenterForInteraction(body, tmpInteractionVisPt);
          tmpAimTarget.set(
            tmpInteractionVisPt.x,
            tmpInteractionVisPt.y,
            tmpInteractionVisPt.z,
          );
          const bodyVisR = getBodyVisualRadius(body);
          aimHoverWorld
            .copy(camera.position)
            .sub(tmpAimTarget)
            .normalize()
            .multiplyScalar(bodyVisR)
            .add(tmpAimTarget);
          lastLaserSpaceDepth = THREE.MathUtils.clamp(
            camera.position.distanceTo(aimHoverWorld),
            12,
            1800,
          );
          hasAimHover = true;
          return true;
        }
      }

      aimHoverBodyId = null;
      if (!strictSurfaceForNonRocket) {
        eclipticPlane.constant = 0;
        if (raycaster.ray.intersectPlane(eclipticPlane, planeIntersectPt)) {
          const camDist = camera.position.distanceTo(planeIntersectPt);
          if (camDist < 3800) {
            aimHoverWorld.copy(planeIntersectPt);
            hasAimHover = true;
            return true;
          }
        }
      }

      // View-depth plane perpendicular to camera forward so aiming off a body edge or into open sky strictly follows pointer direction
      camera.getWorldDirection(tmpAimCamDir);
      const depthDist = strictSurfaceForNonRocket
        ? THREE.MathUtils.clamp(
            lastLaserSpaceDepth || camera.position.distanceTo(controls.target),
            18,
            1400,
          )
        : Math.max(40, Math.min(1400, camera.position.distanceTo(controls.target)));
      tmpAimTarget.copy(camera.position).addScaledVector(tmpAimCamDir, depthDist);
      tmpViewDepthPlane.setFromNormalAndCoplanarPoint(tmpAimCamDir, tmpAimTarget);
      if (raycaster.ray.intersectPlane(tmpViewDepthPlane, planeIntersectPt)) {
        aimHoverWorld.copy(planeIntersectPt);
        hasAimHover = true;
        return true;
      }
      return false;
    };

    const resolveAimPointFromPointer = (
      e: globalThis.PointerEvent,
      strictSurfaceForNonRocket = false,
    ) => resolveAimPointAtClient(e.clientX, e.clientY, strictSurfaceForNonRocket);

    const computeLaserEmitterWorld = (
      camToImpactDist: number,
      targetVisR: number,
      hasTarget: boolean,
      laserPowerMult: number,
      pulse: number,
      beamWidth: number,
      mode: LaserMode,
      outFrom: THREE.Vector3,
    ) => {
      const bm = computeLaserBeamVisualMetrics(
        camToImpactDist,
        targetVisR,
        hasTarget,
        laserPowerMult,
        pulse,
        beamWidth,
        mode,
      );
      camera.getWorldDirection(tmpAimCamDir);
      tmpAimRight.crossVectors(tmpAimCamDir, camera.up).normalize();
      tmpAimUp.crossVectors(tmpAimRight, tmpAimCamDir).normalize();
      const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const halfHAtEmitter = Math.tan(halfFovRad) * bm.emitterDepth;
      const halfWAtEmitter = halfHAtEmitter * Math.max(0.42, camera.aspect);
      outFrom
        .copy(camera.position)
        .addScaledVector(tmpAimCamDir, bm.emitterDepth)
        .addScaledVector(tmpAimRight, halfWAtEmitter * 0.44)
        .addScaledVector(tmpAimUp, -halfHAtEmitter * 0.52);
      return bm;
    };

    const executeExtremeBoreShot = (
      target: CelestialBody,
      entry: BodyVisualEntry,
      worldHitPt: THREE.Vector3,
      beamFromPt: THREE.Vector3,
      laserPowerMult: number,
      boreDiameter: number,
      laserColorChoice: 'red' | 'blue',
    ): boolean => {
      if (
        target.kind === 'sun' ||
        target.kind === 'blackhole' ||
        target.kind === 'rocket'
      ) {
        return false;
      }
      entry.root.updateMatrixWorld(true);
      const localHitVec = entry.spinGroup.worldToLocal(worldHitPt.clone());
      const beamDirWorld = worldHitPt.clone().sub(beamFromPt);
      if (beamDirWorld.lengthSq() < 1e-6) {
        camera.getWorldDirection(beamDirWorld);
      } else {
        beamDirWorld.normalize();
      }
      const invSpinQuat = entry.spinGroup
        .getWorldQuaternion(tmpQuatInv)
        .clone()
        .invert();
      const localDirVec = beamDirWorld.clone().applyQuaternion(invSpinQuat).normalize();
      const bore = createBodyBoreHoleFromLocalVectors(
        {x: localHitVec.x, y: localHitVec.y, z: localHitVec.z},
        {x: localDirVec.x, y: localDirVec.y, z: localDirVec.z},
        boreDiameter,
        laserColorChoice,
      );
      if (!bore) return false;

      historyRef.current.push(
        captureBoresForSnapshot(
          createSnapshot(
            bodiesRef.current,
            particlesRef.current,
            shockwavesRef.current,
            simYearsRef.current,
          ),
        ),
      );
      if (historyRef.current.length > MAX_SNAPSHOTS) historyRef.current.shift();
      historyCursorRef.current = historyRef.current.length - 1;

      const prevState = bodyBoresRef.current.get(target.id);
      const nextBores = prevState ? [...prevState.bores, bore] : [bore];
      while (nextBores.length > MAX_BODY_BORES) {
        nextBores.shift();
      }
      const nextVersion = (prevState?.version ?? 0) + 1;
      const nextState: BodyBoreState = {version: nextVersion, bores: nextBores};
      bodyBoresRef.current.set(target.id, nextState);
      applyBoresToBodyEntry(entry, target, nextState);

      target.temperatureC = Math.min(
        4500,
        target.temperatureC + 420 * laserPowerMult,
      );
      const prevHp = target.hp ?? 100;
      const boreHpCost = Math.max(
        8,
        Math.min(
          34,
          (14 + clampLaserBoreDiameter(boreDiameter) * 28) * Math.sqrt(laserPowerMult),
        ),
      );
      target.hp =
        prevHp > 12
          ? Math.max(8, prevHp - boreHpCost)
          : Math.max(0, prevHp - boreHpCost);

      const overlay = ensureDamageOverlay(entry, target);
      if (overlay) {
        const regionLabel = describeSurfaceRegion(
          localHitVec.clone().normalize(),
          target.id,
          target.textureKind,
        );
        overlay.holeCount = Math.max(overlay.holeCount + 1, nextBores.length);
        if (!overlay.damagedRegions.includes(regionLabel)) {
          overlay.damagedRegions.push(regionLabel);
        }
        target.crackPct = overlay.crackPct;
        target.slicePct = overlay.slicePct;
        target.holeCount = overlay.holeCount;
        target.damagedRegions = [...overlay.damagedRegions];
        target.damageSummaryText = formatPlanetDamageReport(target.name, overlay);
      }

      const laserProf = computeLaserVariantVisualProfile(laserColorChoice);
      const projCenter = localHitVec.dot(localDirVec);
      const chordTerm = localHitVec.lengthSq() - 1.0;
      const chordDisc = Math.max(0, projCenter * projCenter - chordTerm);
      const tExitLocal = -projCenter + Math.sqrt(chordDisc);
      const exitWorld = localHitVec
        .clone()
        .addScaledVector(localDirVec, Math.max(0.2, tExitLocal));
      entry.spinGroup.localToWorld(exitWorld);
      const targetVisR = getBodyVisualRadius(target);
      const burstLimit = getParticleHeadroomLimit(2);
      const particles = particlesRef.current;
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const pt = sideIdx === 0 ? worldHitPt : exitWorld;
        const dirSign = sideIdx === 0 ? -1 : 1;
        const burstCount = sideIdx === 0 ? 16 : 20;
        for (let k = 0; k < burstCount && particles.length < burstLimit; k++) {
          const spd = (3.5 + Math.random() * 6.5) * Math.sqrt(laserPowerMult);
          const sp: DebrisParticle = {
            x: pt.x + beamDirWorld.x * dirSign * 0.25,
            y: pt.y + beamDirWorld.y * dirSign * 0.25,
            z: pt.z + beamDirWorld.z * dirSign * 0.25,
            vx:
              target.vx +
              (beamDirWorld.x * dirSign + (Math.random() - 0.5) * 0.85) * spd,
            vy:
              target.vy +
              (beamDirWorld.y * dirSign + (Math.random() - 0.5) * 0.85) * spd,
            vz:
              target.vz +
              (beamDirWorld.z * dirSign + (Math.random() - 0.5) * 0.85) * spd,
            size: Math.max(0.45, Math.min(1.4, targetVisR * 0.14)),
            life: 0.45 + Math.random() * 0.4,
            maxLife: 0.85,
            color: k % 3 === 0 ? laserProf.sparkHotHex : laserProf.sparkPrimaryHex,
          };
          particleVisualMetadataMap.set(sp, PARTICLE_META_VISUAL_PLASMA);
          particles.push(sp);
        }
      }
      spawnToolRing({
        x: worldHitPt.x,
        y: worldHitPt.y,
        z: worldHitPt.z,
        startScale: Math.max(0.3, targetVisR * 0.12),
        endScale: Math.max(
          1.2,
          targetVisR * clampLaserBoreDiameter(boreDiameter) * 2.4,
        ),
        color: laserProf.sparkHotHex,
        peakOpacity: 0.85,
        duration: 0.42,
        normal: {x: beamDirWorld.x, y: beamDirWorld.y, z: beamDirWorld.z},
        priority: 3,
      });
      shakeIntensityRef.current = Math.max(
        shakeIntensityRef.current,
        0.85 * Math.sqrt(laserPowerMult),
      );
      spaceAudio.playDestruction(
        'small_asteroid',
        worldHitPt,
        camera,
        Math.min(1.4, 0.75 * Math.sqrt(laserPowerMult)),
      );
      sceneCallbacksRef.current.showToast(
        `Bor laser ekstrem menembus ${target.name} (${nextBores.length}/${MAX_BODY_BORES} lubang)!`,
      );
      if (simStateRef.current.selectedId === target.id) {
        sceneCallbacksRef.current.refreshInspector(target.id);
      }
      return true;
    };

    const updateLaserAimAtClient = (
      clientX: number,
      clientY: number,
      isPointerMoveStep = false,
    ) => {
      resolveAimPointAtClient(clientX, clientY, true);
      const isFreehandMode = simStateRef.current.laserMode === 'freehand_cut';
      if (aimHoverBodyId) {
        const nextId = aimHoverBodyId;
        const entry = bodyMeshes.get(nextId);
        const targetBody = bodiesRef.current.find((b) => b.id === nextId);
        if (entry && targetBody) {
          if (laserTargetId !== nextId) {
            if (laserTargetId) {
              const prevEntry = bodyMeshes.get(laserTargetId);
              if (prevEntry?.damageOverlay) prevEntry.damageOverlay.lastLaserDir = null;
            }
            laserTargetId = nextId;
            hasPrevLaserLocalDir = false;
            lastSweepAcceptedStep = false;
            // Stage H2: Preserve prior stroke samples when re-entering the SAME body after brief surface miss
            if (
              laserSweepState.targetId !== null &&
              laserSweepState.targetId !== nextId
            ) {
              resetLaserSweepState(laserSweepState);
            }
          }
          laserFreeWorldTarget.copy(aimHoverWorld);
          const targetVisR = getBodyVisualRadius(targetBody);
          const hittingRing =
            Boolean(targetBody.hasRings) &&
            aimHoverWorld.distanceTo(entry.root.position) > targetVisR * 1.12;

          tmpHitLocal.copy(aimHoverWorld);
          entry.spinGroup.worldToLocal(tmpHitLocal);
          let localDirSample: LaserSweepSample | null = null;
          if (tmpHitLocal.lengthSq() > 0.0001) {
            tmpHitLocalNorm.copy(tmpHitLocal).normalize();
            laserLocalDir.copy(tmpHitLocalNorm);
            localDirSample = {
              x: tmpHitLocalNorm.x,
              y: tmpHitLocalNorm.y,
              z: tmpHitLocalNorm.z,
            };
          }

          tmpInertialHitDir.subVectors(aimHoverWorld, entry.root.position);
          const inertialDirSample =
            tmpInertialHitDir.lengthSq() > 1e-6
              ? tmpInertialHitDir.clone().normalize()
              : null;
          if (laserActive && isFreehandMode && inertialDirSample) {
            const sweepRes = recordLaserSweepSample(
              laserSweepState,
              nextId,
              clientX,
              clientY,
              {
                x: inertialDirSample.x,
                y: inertialDirSample.y,
                z: inertialDirSample.z,
              },
              hittingRing,
              isPointerMoveStep,
              localDirSample,
            );
            if (sweepRes.acceptedSample) {
              lastSweepAcceptedStep = true;
            }
          }
          return;
        }
      }
      if (laserTargetId) {
        const prevEntry = bodyMeshes.get(laserTargetId);
        if (prevEntry?.damageOverlay) prevEntry.damageOverlay.lastLaserDir = null;
      }
      laserTargetId = null;
      hasPrevLaserLocalDir = false;
      lastSweepAcceptedStep = false;
      // Stage H2: Record miss without wiping collected surface samples
      if (laserActive && isFreehandMode) {
        recordLaserSweepSample(
          laserSweepState,
          null,
          clientX,
          clientY,
          null,
          false,
          isPointerMoveStep,
          null,
        );
      }
      laserFreeWorldTarget.copy(aimHoverWorld);
    };

    const updateLaserAimFromPointer = (
      e: globalThis.PointerEvent,
      isPointerMoveStep = false,
    ) => updateLaserAimAtClient(e.clientX, e.clientY, isPointerMoveStep);

    const tmpForceDir = new THREE.Vector3();
    const activeTouchMap = new Map<number, {x: number; y: number}>();
    let isPanGesture = false;
    let hadMultiTouch = false;

    const syncControlsForMode = () => {
      const isTwoFingerTouch = activeTouchMap.size >= 2;
      if (surfaceViewIdRef.current) {
        controls.zoomToCursor = false;
        controls.enablePan = false;
        controls.enableRotate = true;
        controls.enableZoom = true;
        controls.minAzimuthAngle = -Infinity;
        controls.maxAzimuthAngle = Infinity;
        controls.minPolarAngle = 0;
        controls.maxPolarAngle = Math.PI;
        return;
      }
      if (cameraFollowIdRef.current) {
        const followTarget =
          bodiesRef.current.find((b) => b.id === cameraFollowIdRef.current) ??
          cometsRef.current.find((c) => c.id === cameraFollowIdRef.current);
        if (followTarget) {
          const followVisR =
            'kind' in followTarget
              ? getBodyVisualRadius(followTarget)
              : followTarget.radius;
          applyFollowOrbitControlsPolicy(
            followVisR,
            Math.max(24, camera.position.distanceTo(controls.target)),
          );
          return;
        }
      }
      applyFreeOverviewOrbitControlsPolicy(!isTwoFingerTouch);
    };

    const lockControlsToFollowTarget = (): boolean => {
      const followId = cameraFollowIdRef.current;
      if (!followId) {
        syncControlsForMode();
        return false;
      }
      const followTarget =
        bodiesRef.current.find((b) => b.id === followId) ??
        cometsRef.current.find((c) => c.id === followId);
      if (!followTarget) {
        cameraFollowIdRef.current = null;
        lastFollowBodyId = null;
        syncControlsForMode();
        sceneCallbacksRef.current.onFollowChange(null);
        return false;
      }
      const followVisR =
        'kind' in followTarget
          ? getBodyVisualRadius(followTarget)
          : followTarget.radius;
      applyFollowOrbitControlsPolicy(
        followVisR,
        Math.max(24, camera.position.distanceTo(controls.target)),
      );
      if (camFlightActive) {
        camFlightActive = false;
        camFlightBodyId = null;
      }
      syncCamBodyCtx('kind' in followTarget && Boolean(followTarget.parentId));
      resolveCameraFollowTargetVisualPosition(
        followTarget,
        tmpCamBodyPosCtx,
        tmpCamTargetVisPos,
      );
      controls.target.set(
        tmpCamTargetVisPos.x,
        tmpCamTargetVisPos.y,
        tmpCamTargetVisPos.z,
      );
      lastFollowBodyId = followTarget.id;
      lastFollowBodyPos.set(
        tmpCamTargetVisPos.x,
        tmpCamTargetVisPos.y,
        tmpCamTargetVisPos.z,
      );
      return true;
    };

    const anchorZoomAtClientPoint = (
      clientX: number,
      clientY: number,
      isZoomIn: boolean,
    ) => {
      if (laserTargetId || forceDragBodyId) return;
      // Unified Follow Lock: never shift target or detach follow on zoom/pinch
      if (lockControlsToFollowTarget()) return;

      entryGlideActive = false;
      camFlightActive = false;
      camCenterFlightActive = false;
      camCenterFlightMode = 'static';
      releaseSoftEarthAnchor();

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      tmpNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      tmpNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(tmpNdc, camera);
      camera.getWorldDirection(tmpAimCamDir);

      const surfHits = raycaster.intersectObjects(currentSurfacePickTargets, false);
      const hits =
        surfHits.length > 0
          ? surfHits
          : raycaster.intersectObjects(currentPickTargets, false);

      let hitBody: CelestialBody | undefined;
      let hitPoint: THREE.Vector3 | null = null;
      if (hits.length > 0) {
        hitBody = resolveBodyPickFromHits(hits, bodiesRef.current, false);
        if (hitBody) {
          if (surfHits.length > 0) {
            hitPoint = hits[0].point;
          } else {
            getBodyVisualCenterForInteraction(hitBody, tmpInteractionVisPt);
            hitPoint = tmpAimTarget.set(
              tmpInteractionVisPt.x,
              tmpInteractionVisPt.y,
              tmpInteractionVisPt.z,
            );
          }
        }
      }

      if (hitBody && hitPoint) {
        const projDepth = tmpOffset.copy(hitPoint).sub(camera.position).dot(tmpAimCamDir);
        const minSurfaceFloor = Math.max(
          controls.minDistance,
          getBodyVisualRadius(hitBody) * 0.25 + 1.6,
        );
        const desiredDepth = THREE.MathUtils.clamp(
          projDepth,
          minSurfaceFloor,
          controls.maxDistance,
        );
        controls.target.copy(camera.position).addScaledVector(tmpAimCamDir, desiredDepth);
        return;
      }

      const currTargetDist = Math.max(
        controls.minDistance,
        camera.position.distanceTo(controls.target),
      );

      if (isZoomIn) {
        eclipticPlane.constant = 0;
        if (raycaster.ray.intersectPlane(eclipticPlane, planeIntersectPt)) {
          const planeDepth = tmpOffset
            .copy(planeIntersectPt)
            .sub(camera.position)
            .dot(tmpAimCamDir);
          if (planeDepth > 12 && planeDepth < 3600) {
            const desiredDepth = THREE.MathUtils.clamp(
              planeDepth,
              controls.minDistance,
              controls.maxDistance,
            );
            controls.target.copy(camera.position).addScaledVector(tmpAimCamDir, desiredDepth);
            return;
          }
        }
        controls.target
          .copy(camera.position)
          .addScaledVector(tmpAimCamDir, Math.max(32, currTargetDist));
      } else {
        controls.target
          .copy(camera.position)
          .addScaledVector(tmpAimCamDir, Math.max(40, currTargetDist));
      }
    };

    const onWheelCapture = (e: WheelEvent) => {
      anchorZoomAtClientPoint(e.clientX, e.clientY, e.deltaY < 0);
      if (Math.abs(e.deltaY) >= 2) {
        spaceAudio.playZoom(e.deltaY < 0 ? 'in' : 'out', 220);
      }
    };

    const stopLaserSafely = () => {
      if (laserActive) {
        if (laserTargetId) {
          const prevEntry = bodyMeshes.get(laserTargetId);
          if (prevEntry?.damageOverlay) prevEntry.damageOverlay.lastLaserDir = null;
        }
        laserActive = false;
        extremeBorePendingShot = false;
        laserTargetId = null;
        pointerActionRef.current = null;
        hasPrevLaserLocalDir = false;
        hasPrevLaserWorldPos = false;
        resetLaserSweepState(laserSweepState);
        lastSweepAcceptedStep = false;
        laserBeamMesh.visible = false;
        laserMuzzleSprite.visible = false;
        laserHotspotSprite.visible = false;
        laserCutTraceLine.visible = false;
        setActionCameraLocked(false);
        controls.enabled = true;
        sceneCallbacksRef.current.onAimPanelCollapse(false);
        setActionHiddenInspector(false);
      }
      spaceAudio.stopLaser();
    };

    const finishLaserPointer = (isValidRelease: boolean) => {
      if (!laserActive) return;
      const wasMultiTouch = hadMultiTouch;
      const state = simStateRef.current;
      const endedId = laserTargetId ?? laserSweepState.targetId;
      const pAct = pointerActionRef.current;
      pointerActionRef.current = null;

      if (laserTargetId) {
        const prevEntry = bodyMeshes.get(laserTargetId);
        if (prevEntry?.damageOverlay) prevEntry.damageOverlay.lastLaserDir = null;
      }

      laserActive = false;
      extremeBorePendingShot = false;
      laserPointerLeftCanvas = false;
      laserBeamMesh.visible = false;
      laserMuzzleSprite.visible = false;
      laserHotspotSprite.visible = false;
      laserCutTraceLine.visible = false;
      spaceAudio.stopLaser();
      setActionCameraLocked(false);
      controls.enabled = true;
      sceneCallbacksRef.current.onAimPanelCollapse(false);

      // Stage H1: Authoritative pointerup completion for Freehand Cut mode
      let completedSplit = false;
      if (
        isValidRelease &&
        !wasMultiTouch &&
        state.laserMode === 'freehand_cut' &&
        !laserSweepState.splitExecuted &&
        laserSweepState.targetId
      ) {
        const finalProfile = completeFreehandCutStroke(laserSweepState);
        const splitTarget = bodiesRef.current.find(
          (b) => b.id === laserSweepState.targetId,
        );
        const splitEntry = splitTarget ? bodyMeshes.get(splitTarget.id) : undefined;
        if (
          finalProfile &&
          splitTarget &&
          splitEntry &&
          !splitTarget.isSplit &&
          splitTarget.kind !== 'asteroid' &&
          splitTarget.kind !== 'rocket' &&
          splitTarget.kind !== 'sun' &&
          splitTarget.kind !== 'blackhole'
        ) {
          const cutNormalLocal = new THREE.Vector3(
            finalProfile.normal.x,
            finalProfile.normal.y,
            finalProfile.normal.z,
          );
          const worldCutNormal = cutNormalLocal
            .clone()
            .applyQuaternion(splitEntry.spinGroup.getWorldQuaternion(tmpQuatInv));
          if (worldCutNormal.lengthSq() > 1e-6 && cutNormalLocal.lengthSq() > 1e-6) {
            worldCutNormal.normalize();
            cutNormalLocal.normalize();
            const preSplitRotY = splitEntry.spinGroup.rotation.y;
            const parentBody = splitTarget.parentId
              ? bodiesRef.current.find((p) => p.id === splitTarget.parentId)
              : undefined;

            historyRef.current.push(
              captureBoresForSnapshot(
                createSnapshot(
                  bodiesRef.current,
                  particlesRef.current,
                  shockwavesRef.current,
                  simYearsRef.current,
                ),
              ),
            );
            if (historyRef.current.length > MAX_SNAPSHOTS) historyRef.current.shift();
            historyCursorRef.current = historyRef.current.length - 1;

            const splitRes = applyValidatedLaserSplit(
              splitTarget,
              worldCutNormal,
              cutNormalLocal,
              parentBody,
            );
            if (splitRes) {
              const splitRecord: StoredSplitProfileRecord = {
                profileId: finalProfile.profileId,
                profile: finalProfile,
                initialRotationY: preSplitRotY,
              };
              const normKey = `${cutNormalLocal.x.toFixed(3)},${cutNormalLocal.y.toFixed(3)},${cutNormalLocal.z.toFixed(3)}`;
              splitCutProfilesRef.current.set(splitTarget.id, splitRecord);
              splitCutProfilesRef.current.set(splitRes.half2.id, splitRecord);
              splitCutProfilesByNormalRef.current.set(
                `${splitTarget.id}|${normKey}`,
                splitRecord,
              );
              splitCutProfilesByNormalRef.current.set(
                `${splitRes.half2.id}|${normKey}`,
                splitRecord,
              );
              laserSweepState.splitExecuted = true;
              completedSplit = true;
              bodiesRef.current.push(splitRes.half2);
              const lProf = computeLaserVariantVisualProfile(state.laserColor);
              pendingActionEventsRef.current.push({
                type: 'laser_split',
                bodyId: splitTarget.id,
                secondBodyId: splitRes.half2.id,
                x: splitTarget.x,
                y: splitTarget.y,
                z: splitTarget.z,
                vx: splitTarget.vx,
                vy: splitTarget.vy,
                vz: splitTarget.vz,
                radius: splitTarget.radius,
                color: lProf.cutTraceHex,
                parentId: splitTarget.parentId,
                cutNormal: {
                  x: worldCutNormal.x,
                  y: worldCutNormal.y,
                  z: worldCutNormal.z,
                },
              });
              shakeIntensityRef.current = Math.max(shakeIntensityRef.current, 1.35);
              spaceAudio.playPlanetSplit(splitTarget, camera);
              sceneCallbacksRef.current.showToast(
                finalProfile.isCurved
                  ? `${splitTarget.name} terbelah mengikuti garis lengkung laser!`
                  : `${splitTarget.name} terbelah menjadi 2 bagian! Inti planet terbuka!`,
              );
            }
          }
        } else if (
          !finalProfile &&
          splitTarget &&
          !splitTarget.isSplit &&
          splitTarget.kind !== 'asteroid' &&
          splitTarget.kind !== 'rocket' &&
          splitTarget.kind !== 'sun' &&
          splitTarget.kind !== 'blackhole' &&
          laserSweepState.samples.length >= 2
        ) {
          sceneCallbacksRef.current.showToast(
            'Garis iris belum melintasi planet — geser lebih panjang sebelum melepas.',
          );
        }
      }

      laserTargetId = null;
      hasPrevLaserLocalDir = false;
      hasPrevLaserWorldPos = false;
      resetLaserSweepState(laserSweepState);
      lastSweepAcceptedStep = false;

      const body = endedId ? bodiesRef.current.find((b) => b.id === endedId) : undefined;
      if (body) {
        const summary =
          pAct && pAct.targetId === body.id
            ? buildActionDeltaSummary(
                pAct.actionLabel,
                pAct.before,
                body,
                auWorldUnitsRef.current,
              )
            : null;
        setActionSummary(summary);
        setSelectedId(body.id);
        simStateRef.current.selectedId = body.id;
        sceneCallbacksRef.current.onObservationModeChange('inspect');
        setActionHiddenInspector(false);
        sceneCallbacksRef.current.refreshInspector(body.id);
      } else {
        setActionHiddenInspector(false);
      }
      void completedSplit;
    };

    const cancelForceDragSafely = () => {
      if (forceDragBodyId) {
        forceDragBodyId = null;
        pointerActionRef.current = null;
        forceArrow.visible = false;
        setActionCameraLocked(false);
        setActionHiddenInspector(false);
        sceneCallbacksRef.current.onAimPanelCollapse(false);
        controls.enabled = true;
      }
    };

    const cleanupTouchPointer = (pointerId: number): boolean => {
      const removed = activeTouchMap.delete(pointerId);
      if (activeTouchMap.size === 0) {
        hadMultiTouch = false;
      }
      if (removed) {
        syncControlsForMode();
      }
      return removed;
    };

    const clearAllTouchState = () => {
      if (activeTouchMap.size > 0 || hadMultiTouch || isPanGesture) {
        activeTouchMap.clear();
        hadMultiTouch = false;
        isPanGesture = false;
        syncControlsForMode();
      }
    };

    const onPointerDown = (e: globalThis.PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      if (e.pointerType === 'touch') {
        activeTouchMap.set(e.pointerId, {x: e.clientX, y: e.clientY});
        if (activeTouchMap.size >= 2) {
          hadMultiTouch = true;
          stopLaserSafely();
          cancelForceDragSafely();
        }
      }
      isPanGesture =
        !cameraFollowIdRef.current &&
        (e.button === 2 ||
          (e.button === 0 && (e.shiftKey || e.ctrlKey || e.metaKey)));
      lockControlsToFollowTarget();
      if (e.pointerType === 'touch' && activeTouchMap.size >= 2) {
        controls.enabled = true;
        return;
      }
      const state = simStateRef.current;

      if (
        activeTouchMap.size <= 1 &&
        e.button === 0 &&
        (state.rocketPanelOpen || state.activeTool !== 'select')
      ) {
        sceneCallbacksRef.current.onAimPanelCollapse(true);
      }

      if (state.rocketPanelOpen) {
        aimMarkerDismissedRef.current = false;
        resolveAimPointFromPointer(e);
        return;
      }

      if (state.activeTool === 'laser' && activeTouchMap.size <= 1 && e.button === 0) {
        aimMarkerDismissedRef.current = false;
        laserActive = true;
        extremeBorePendingShot = state.laserMode === 'extreme_bore';
        hasLastLaserPointer = true;
        lastLaserClientX = e.clientX;
        lastLaserClientY = e.clientY;
        laserPointerLeftCanvas = false;
        hasPrevLaserLocalDir = false;
        hasPrevLaserWorldPos = false;
        lastLaserStampTime = 0;
        lastLaserSparkTime = 0;
        resetLaserSweepState(laserSweepState);
        lastSweepAcceptedStep = false;
        updateLaserAimFromPointer(e, false);
        const laserPowerMult = TOOL_POWER_LABELS[state.toolPowerLevel].mult;
        spaceAudio.startLaser(state.laserColor, laserPowerMult);
        if (laserTargetId) {
          const targetBody = bodiesRef.current.find((b) => b.id === laserTargetId);
          if (targetBody) {
            pointerActionRef.current = {
              actionLabel:
                state.laserMode === 'extreme_bore'
                  ? 'Bor Laser Ekstrem'
                  : state.laserMode === 'freehand_cut'
                    ? 'Iris Laser Bebas'
                    : 'Laser Panas',
              targetId: targetBody.id,
              before: captureActionSnapshot(targetBody, auWorldUnitsRef.current),
            };
            if (extremeBorePendingShot) {
              const targetEntry = bodyMeshes.get(targetBody.id);
              const targetVisR = getBodyVisualRadius(targetBody);
              const hittingRing =
                Boolean(targetBody.hasRings) &&
                aimHoverWorld.distanceTo(
                  targetEntry?.root.position ?? aimHoverWorld,
                ) >
                  targetVisR * 1.12;
              if (
                targetEntry &&
                !hittingRing &&
                targetBody.kind !== 'sun' &&
                targetBody.kind !== 'blackhole' &&
                targetBody.kind !== 'rocket'
              ) {
                const camDist = Math.max(
                  2,
                  camera.position.distanceTo(aimHoverWorld),
                );
                computeLaserEmitterWorld(
                  camDist,
                  targetVisR,
                  true,
                  laserPowerMult,
                  1.0,
                  state.laserBeamWidth,
                  state.laserMode,
                  tmpLaserFrom,
                );
                executeExtremeBoreShot(
                  targetBody,
                  targetEntry,
                  aimHoverWorld,
                  tmpLaserFrom,
                  laserPowerMult,
                  state.laserBoreDiameter,
                  state.laserColor,
                );
                extremeBorePendingShot = false;
              }
            }
          }
        }
        if (e.pointerType === 'touch') {
          queueMicrotask(() => {
            if (laserActive && activeTouchMap.size <= 1) {
              controls.enabled = false;
            }
          });
        } else {
          controls.enabled = false;
        }
        return;
      }

      if (state.activeTool === 'force' && activeTouchMap.size <= 1) {
        getNdcFromPointer(e);
        raycaster.setFromCamera(tmpNdc, camera);
        const surfHits = raycaster.intersectObjects(currentSurfacePickTargets, false);
        const hits =
          surfHits.length > 0
            ? surfHits
            : raycaster.intersectObjects(currentPickTargets, false);
        let hitId = resolveBodyPickFromHits(hits, bodiesRef.current, true)?.id;
        if (
          !hitId &&
          (actionCameraLockedRef.current || state.selectedId || cameraFollowIdRef.current)
        ) {
          hitId = state.selectedId ?? cameraFollowIdRef.current ?? undefined;
        }
        if (hitId) {
          const targetBody = bodiesRef.current.find((b) => b.id === hitId);
          if (targetBody) {
            pointerActionRef.current = {
              actionLabel: 'Dorongan Δv',
              targetId: hitId,
              before: captureActionSnapshot(targetBody, auWorldUnitsRef.current),
            };
            simStateRef.current.selectedId = hitId;
            setSelectedId(hitId);
            setActionSummary(null);
            setActionHiddenInspector(true);
            setActionCameraLocked(true);
            cameraFollowIdRef.current = hitId;
            sceneCallbacksRef.current.onFollowChange(hitId);
          }
          forceDragBodyId = hitId;
          if (e.pointerType === 'touch') {
            queueMicrotask(() => {
              if (forceDragBodyId && activeTouchMap.size <= 1) {
                controls.enabled = false;
              }
            });
          } else {
            controls.enabled = false;
          }
        }
      }
    };

    const onPointerMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType === 'touch' && activeTouchMap.has(e.pointerId)) {
        activeTouchMap.set(e.pointerId, {x: e.clientX, y: e.clientY});
        if (activeTouchMap.size >= 2) {
          syncControlsForMode();
          return;
        }
      }
      if (
        !cameraFollowIdRef.current &&
        isPanGesture &&
        Math.hypot(e.clientX - downX, e.clientY - downY) > 10
      ) {
        cameraFollowIdRef.current = null;
        lastFollowBodyId = null;
      }
      const state = simStateRef.current;
      hasLastLaserPointer = true;
      lastLaserClientX = e.clientX;
      lastLaserClientY = e.clientY;
      laserPointerLeftCanvas = false;
      if (
        state.rocketPanelOpen ||
        state.activeTool === 'collide' ||
        state.activeTool === 'laser' ||
        state.activeTool === 'explode' ||
        state.activeTool === 'force'
      ) {
        if (e.pointerType !== 'touch') {
          aimMarkerDismissedRef.current = false;
        }
        resolveAimPointFromPointer(e, state.activeTool === 'laser');
      }
      if (laserActive) {
        updateLaserAimFromPointer(e, true);
        return;
      }
      if (forceDragBodyId) {
        const body = bodiesRef.current.find((b) => b.id === forceDragBodyId);
        if (!body) return;
        getBodyVisualCenterForInteraction(body, tmpInteractionVisPt);
        getNdcFromPointer(e);
        raycaster.setFromCamera(tmpNdc, camera);
        eclipticPlane.constant = -tmpInteractionVisPt.y;
        if (raycaster.ray.intersectPlane(eclipticPlane, planeIntersectPt)) {
          const dxVis = planeIntersectPt.x - tmpInteractionVisPt.x;
          const dzVis = planeIntersectPt.z - tmpInteractionVisPt.z;
          const len = Math.hypot(dxVis, dzVis);
          if (len > 1) {
            forceArrow.visible = true;
            forceArrow.position.set(
              tmpInteractionVisPt.x,
              tmpInteractionVisPt.y,
              tmpInteractionVisPt.z,
            );
            tmpForceDir.set(dxVis / len, 0, dzVis / len);
            forceArrow.setDirection(tmpForceDir);
            forceArrow.setLength(Math.min(180, len), 6, 3.2);
          }
        }
        eclipticPlane.constant = 0;
      }
    };

    const onWindowBlur = () => {
      clearAllTouchState();
      stopLaserSafely();
      cancelForceDragSafely();
    };

    const onWindowVisibilityOrBlur = () => {
      if (document.hidden || !document.hasFocus()) {
        onWindowBlur();
      }
    };

    const onWindowPointerEnd = (e: globalThis.PointerEvent) => {
      cleanupTouchPointer(e.pointerId);
      isPanGesture = false;
      if (e.type === 'pointerup') {
        finishLaserPointer(true);
      } else {
        stopLaserSafely();
      }
      cancelForceDragSafely();
    };

    const onPointerCancel = (e: globalThis.PointerEvent) => {
      cleanupTouchPointer(e.pointerId);
      isPanGesture = false;
      laserPointerLeftCanvas = false;
      stopLaserSafely();
      cancelForceDragSafely();
    };

    const onPointerLeave = (e: globalThis.PointerEvent) => {
      if (laserActive) {
        if ((e.buttons & 1) === 0) {
          finishLaserPointer(true);
        } else {
          laserPointerLeftCanvas = true;
        }
      } else if (simStateRef.current.activeTool === 'laser') {
        hasAimHover = false;
        aimHoverBodyId = null;
      }
    };

    const onPointerEnter = (e: globalThis.PointerEvent) => {
      hasLastLaserPointer = true;
      lastLaserClientX = e.clientX;
      lastLaserClientY = e.clientY;
      if (laserActive && laserPointerLeftCanvas) {
        laserPointerLeftCanvas = false;
        hasPrevLaserLocalDir = false;
        hasPrevLaserWorldPos = false;
        lastSweepAcceptedStep = false;
        updateLaserAimAtClient(e.clientX, e.clientY, false);
      }
    };

    const onPointerUp = (e: globalThis.PointerEvent) => {
      const wasMultiTouch = hadMultiTouch;
      cleanupTouchPointer(e.pointerId);
      isPanGesture = false;

      if (laserActive) {
        finishLaserPointer(true);
        return;
      }

      if (forceDragBodyId) {
        const body = bodiesRef.current.find((b) => b.id === forceDragBodyId);
        const pAct = pointerActionRef.current;
        pointerActionRef.current = null;
        forceArrow.visible = false;
        let applied = false;
        if (body) {
          getBodyVisualCenterForInteraction(body, tmpInteractionVisPt);
          syncInteractionCtx('visual');
          getNdcFromPointer(e);
          raycaster.setFromCamera(tmpNdc, camera);
          eclipticPlane.constant = -tmpInteractionVisPt.y;
          if (raycaster.ray.intersectPlane(eclipticPlane, planeIntersectPt)) {
            resolveForceDragVectorToPhysics(
              body,
              tmpInteractionVisPt,
              planeIntersectPt,
              tmpInteractionPhysCtx,
              tmpInteractionPhysDelta,
            );
            const dx = tmpInteractionPhysDelta.x;
            const dz = tmpInteractionPhysDelta.z;
            const dragLen = Math.hypot(dx, dz);
            if (dragLen > 4) {
              applied = true;
              const pMult =
                TOOL_POWER_LABELS[simStateRef.current.toolPowerLevel].mult;
              const dvScale = 0.045 * pMult;
              body.vx += dx * dvScale;
              body.vz += dz * dvScale;
              body.userPerturbed = true;
              spaceAudio.playForcePush(pMult, body, camera);
              pendingActionEventsRef.current.push({
                type: 'force_impulse',
                bodyId: body.id,
                x: body.x,
                y: body.y,
                z: body.z,
                vx: body.vx,
                vy: body.vy,
                vz: body.vz,
                dirX: dx / dragLen,
                dirY: 0,
                dirZ: dz / dragLen,
                bodyRadius: body.radius,
                powerMult: pMult,
                parentId: body.parentId,
                isUnmappedRocket: body.kind === 'rocket' && !body.parentId,
              });
              const dvKmS = computeSimVelocityToKmS(
                dragLen * dvScale,
                auWorldUnitsRef.current,
              );
              sceneCallbacksRef.current.showToast(
                `Dorongan (${TOOL_POWER_LABELS[simStateRef.current.toolPowerLevel].label}) Δv +${dvKmS.toFixed(1)} km/s diterapkan ke ${body.name}!`,
              );
            }
          }
          eclipticPlane.constant = 0;
        }
        forceDragBodyId = null;
        sceneCallbacksRef.current.onAimPanelCollapse(false);
        if (applied && body) {
          setActionCameraLocked(false);
          controls.enabled = true;
          const summary = pAct && pAct.targetId === body.id
            ? buildActionDeltaSummary(
                pAct.actionLabel,
                pAct.before,
                body,
                auWorldUnitsRef.current,
              )
            : null;
          setActionSummary(summary);
          setSelectedId(body.id);
          simStateRef.current.selectedId = body.id;
          sceneCallbacksRef.current.onObservationModeChange('inspect');
          setActionHiddenInspector(false);
          sceneCallbacksRef.current.refreshInspector(body.id);
        } else {
          controls.enabled = true;
          sceneCallbacksRef.current.showToast(
            'Tarik garis keluar dari planet untuk memberi dorongan Δv!',
          );
        }
        return;
      }

      if (wasMultiTouch) return;
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 8) return;

      getNdcFromPointer(e);
      raycaster.setFromCamera(tmpNdc, camera);
      const state = simStateRef.current;

      // Tap-to-Target Rocket (tap ANY planet OR ANY empty space point!)
      if (state.rocketPanelOpen) {
        if (resolveAimPointFromPointer(e)) {
          sceneCallbacksRef.current.handleLaunchRocket('tap_target', {
            bodyId: aimHoverBodyId ?? undefined,
            point: {
              x: aimHoverWorld.x,
              y: aimHoverWorld.y,
              z: aimHoverWorld.z,
            },
            pointCoordSpace: 'visual',
          });
        }
        return;
      }

      if (state.activeTool === 'add') {
        eclipticPlane.constant = 0;
        if (raycaster.ray.intersectPlane(eclipticPlane, planeIntersectPt)) {
          syncInteractionCtx('visual');
          resolveVisualPointToPhysics(
            planeIntersectPt,
            tmpInteractionPhysCtx,
            tmpInteractionPhysPt,
          );
          sceneCallbacksRef.current.spawnBodyAt3D(
            tmpInteractionPhysPt.x,
            tmpInteractionPhysPt.z,
            state.addSubType,
          );
        }
        return;
      }

      // Tap-to-Target Collide (works on ANY tapped planet/ring point OR empty space point!)
      if (state.activeTool === 'collide') {
        resolveAimPointFromPointer(e);
        let exactPhysPt: {x: number; y: number; z: number} | undefined;
        if (hasAimHover) {
          const hoveredBody = aimHoverBodyId
            ? bodiesRef.current.find((b) => b.id === aimHoverBodyId && b.kind !== 'rocket')
            : undefined;
          if (hoveredBody) {
            getBodyVisualCenterForInteraction(hoveredBody, tmpInteractionVisPt);
            resolveSurfaceTargetToPhysics(
              hoveredBody,
              tmpInteractionVisPt,
              aimHoverWorld,
              getBodyVisualRadius(hoveredBody),
              tmpInteractionPhysPt,
            );
            exactPhysPt = {
              x: tmpInteractionPhysPt.x,
              y: tmpInteractionPhysPt.y,
              z: tmpInteractionPhysPt.z,
            };
          } else {
            syncInteractionCtx('visual');
            resolveVisualPointToPhysics(
              aimHoverWorld,
              tmpInteractionPhysCtx,
              tmpInteractionPhysPt,
            );
            exactPhysPt = {
              x: tmpInteractionPhysPt.x,
              y: tmpInteractionPhysPt.y,
              z: tmpInteractionPhysPt.z,
            };
          }
        }
        if (state.collideSubMode === 'meteor') {
          sceneCallbacksRef.current.handleLaunchMeteorImpact(
            aimHoverBodyId ?? undefined,
            exactPhysPt,
          );
          return;
        }
        if (state.collideSubMode === 'planet') {
          sceneCallbacksRef.current.handleLaunchPlanetImpact(
            aimHoverBodyId ?? undefined,
            exactPhysPt,
          );
          return;
        }
        // manual / 2-object crash: use existing collideFirstId (or selectedId) -> launch at tapped body or point
        const actorId = state.collideFirstId ?? state.selectedId;
        if (!actorId && aimHoverBodyId) {
          setCollideFirstId(aimHoverBodyId);
          const picked = bodiesRef.current.find((b) => b.id === aimHoverBodyId);
          if (picked) {
            spaceAudio.playSelectObject(picked.kind);
            sceneCallbacksRef.current.showToast(
              `Penabrak: ${picked.name} — tap planet tujuan atau titik ruang mana saja!`,
            );
          }
          return;
        }
        const actor = actorId
          ? bodiesRef.current.find((b) => b.id === actorId)
          : undefined;
        if (actor) {
          const picked =
            aimHoverBodyId && aimHoverBodyId !== actor.id
              ? bodiesRef.current.find((b) => b.id === aimHoverBodyId)
              : undefined;
          if (picked) {
            const beforeTargetSnap = captureActionSnapshot(
              picked,
              auWorldUnitsRef.current,
            );
            actor.parentId = undefined;
            picked.parentId = undefined;
            const baseDx = picked.x - actor.x;
            const baseDy = picked.y - actor.y;
            const baseDz = picked.z - actor.z;
            const baseDist = Math.max(1, Math.hypot(baseDx, baseDy, baseDz));
            const interceptSpeed = Math.max(12, Math.min(36, baseDist * 0.22));
            const leadSec = Math.min(10, baseDist / interceptSpeed) * 0.32;
            const aimX = picked.x + picked.vx * leadSec - actor.x;
            const aimY = picked.y + picked.vy * leadSec - actor.y;
            const aimZ = picked.z + picked.vz * leadSec - actor.z;
            const aimDist = Math.max(1, Math.hypot(aimX, aimY, aimZ));
            actor.vx = picked.vx + (aimX / aimDist) * interceptSpeed;
            actor.vy = picked.vy + (aimY / aimDist) * interceptSpeed;
            actor.vz = picked.vz + (aimZ / aimDist) * interceptSpeed;
            actor.userPerturbed = true;
            picked.userPerturbed = true;
            spaceAudio.playForcePush(1.25, actor, camera);
            setCollisionsEnabled(true);
            setIsPlaying(true);

            pendingActionRef.current = {
              actionLabel: `Tabrak ${actor.name}`,
              targetId: picked.id,
              actorId: actor.id,
              before: beforeTargetSnap,
              startedAt: performance.now(),
            };
            setSelectedId(picked.id);
            simStateRef.current.selectedId = picked.id;
            sceneCallbacksRef.current.onObservationModeChange('inspect');
            setActionHiddenInspector(true);
            setActionCameraLocked(true);
            cameraFollowIdRef.current = picked.id;
            threeApiRef.current?.focusBody(picked.id);

            const vRelMs =
              computeSimVelocityToKmS(interceptSpeed, auWorldUnitsRef.current) *
              1000;
            const m1Kg = actor.mass * 5.9722e24;
            const m2Kg = picked.mass * 5.9722e24;
            const mRed = (m1Kg * m2Kg) / (m1Kg + m2Kg);
            const predE = 0.5 * mRed * vRelMs * vRelMs;
            setLastCollisionEnergyJ(predE);
            sceneCallbacksRef.current.showToast(
              `${actor.name} meluncur menabrak ${picked.name}! E ≈ ${formatSci(predE)} J`,
            );
            setCollideFirstId(null);
            return;
          } else if (aimHoverBodyId === actor.id) {
            sceneCallbacksRef.current.showToast(
              `Tap planet lain atau titik ruang kosong untuk menabrakkan ${actor.name}!`,
            );
            return;
          } else if (hasAimHover) {
            actor.parentId = undefined;
            syncInteractionCtx('visual');
            resolveVisualPointToPhysics(
              aimHoverWorld,
              tmpInteractionPhysCtx,
              tmpInteractionPhysPt,
            );
            const aimX = tmpInteractionPhysPt.x - actor.x;
            const aimY = tmpInteractionPhysPt.y - actor.y;
            const aimZ = tmpInteractionPhysPt.z - actor.z;
            const aimDist = Math.max(1, Math.hypot(aimX, aimY, aimZ));
            const launchSpeed = Math.max(14, Math.min(38, aimDist * 0.25));
            actor.vx = (aimX / aimDist) * launchSpeed;
            actor.vy = (aimY / aimDist) * launchSpeed;
            actor.vz = (aimZ / aimDist) * launchSpeed;
            actor.userPerturbed = true;
            spaceAudio.playForcePush(1.2, actor, camera);
            setCollisionsEnabled(true);
            setIsPlaying(true);
            setActionHiddenInspector(true);
            sceneCallbacksRef.current.showToast(
              `${actor.name} diluncurkan ke arah sasaran!`,
            );
            setCollideFirstId(null);
            return;
          }
        }
        return;
      }

      tmpClickSurfacePickTargets.length = 0;
      for (let i = 0; i < currentSurfacePickTargets.length; i++) {
        tmpClickSurfacePickTargets.push(currentSurfacePickTargets[i]);
      }
      tmpClickSurfacePickTargets.push(asteroidInstanced, kuiperInstanced);
      const surfHits = raycaster.intersectObjects(tmpClickSurfacePickTargets, false);
      const hits =
        surfHits.length > 0
          ? surfHits
          : raycaster.intersectObjects(currentPickTargets, false);
      if (hits.length > 0) {
        const topHit = hits[0];
        let hitId = resolveBodyPickFromHits(hits, bodiesRef.current, true)?.id;

        if (
          !hitId &&
          (topHit.object === asteroidInstanced || topHit.object === kuiperInstanced) &&
          topHit.instanceId !== undefined
        ) {
          const isAst = topHit.object === asteroidInstanced;
          const beltObj = resolveBeltObjectFromInstanceHit(
            topHit.object,
            topHit.instanceId,
            asteroidInstanced,
            kuiperInstanced,
            astSlotToBeltIdx,
            kuiperSlotToBeltIdx,
            beltObjectsRef.current,
          );
          if (beltObj && !beltObj.detached) {
            beltObj.detached = true;
            const promoted: CelestialBody = {
              id: beltObj.id,
              name: beltObj.name,
              kind: 'asteroid',
              x: beltObj.x,
              y: beltObj.y,
              z: beltObj.z,
              vx: beltObj.vx,
              vy: beltObj.vy,
              vz: beltObj.vz,
              mass: beltObj.mass,
              baseMass: beltObj.mass,
              radius: Math.max(1.6, beltObj.scale * 1.4),
              baseRadius: Math.max(1.6, beltObj.scale * 1.4),
              diameterKm: beltObj.diameterKm,
              baseDiameterKm: beltObj.diameterKm,
              temperatureC: beltObj.temperatureC,
              baseTemperatureC: beltObj.temperatureC,
              gravityMs2: beltObj.gravityMs2,
              baseGravityMs2: beltObj.gravityMs2,
              rotationPeriodHours: beltObj.rotationPeriodHours,
              rotationRate: 1.5,
              color: beltObj.color,
              glowColor: isAst ? '#cbd5e1' : '#7dd3fc',
              textureKind: isAst ? 'rock' : 'ice',
              axialTiltRad: 0.25,
              trail: [],
              userPerturbed: false,
            };
            bodiesRef.current.push(promoted);
            currentPickTargets = syncVisualsWithBodies(0);
            syncBeltInstancedMeshes();
            hitId = promoted.id;
          }
        }

        if (!hitId) return;

        // Handle tool actions on clicked body
        if (state.activeTool === 'explode') {
          sceneCallbacksRef.current.explodeBodyById(hitId);
          return;
        }

        if (state.activeTool === 'delete') {
          sceneCallbacksRef.current.deleteBodyById(hitId);
          return;
        }

        const pickedBody = bodiesRef.current.find((b) => b.id === hitId);
        const isRocketCandidate = Boolean(
          pickedBody &&
            pickedBody.kind !== 'rocket' &&
            pickedBody.kind !== 'blackhole',
        );
        sceneCallbacksRef.current.scheduleInspectorSelect(
          hitId,
          isRocketCandidate,
          true,
        );
      } else {
        // Check comet pick targets before treating as empty space click
        const cometHits = raycaster.intersectObjects(cometPickTargets, false);
        if (cometHits.length > 0) {
          const comet = resolveCometPickFromHits(cometHits, cometsRef.current);
          if (comet) {
            entryGlideActive = false;
            camCenterFlightActive = false;
            camCenterFlightMode = 'static';
            camFlightActive = false;
            releaseSoftEarthAnchor();
            surfaceViewIdRef.current = null;
            setSurfaceViewActive(false);
            syncCamBodyCtx(false);
            resolveCameraFollowTargetVisualPosition(
              comet,
              tmpCamBodyPosCtx,
              tmpCamTargetVisPos,
            );
            cameraFollowIdRef.current = comet.id;
            lastFollowBodyId = comet.id;
            lastFollowBodyPos.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
            const desiredCometDist = Math.max(8, Math.min(36, comet.radius * 9));
            applyFollowOrbitControlsPolicy(comet.radius, desiredCometDist);
            controls.minDistance = Math.max(1.8, comet.radius * 1.4 + 1.0);
            controls.target.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
            tmpOffset.copy(camera.position).sub(controls.target);
            if (tmpOffset.lengthSq() < 0.01) {
              tmpOffset.set(0.55, 0.48, 0.68).normalize().multiplyScalar(desiredCometDist);
            } else {
              tmpOffset.setLength(desiredCometDist);
            }
            camera.position.copy(controls.target).add(tmpOffset);
            controls.update();
            sceneCallbacksRef.current.onFollowChange(comet.id);
            sceneCallbacksRef.current.onObservationModeChange('inspect');
            spaceAudio.playCameraTargetLock();
            sceneCallbacksRef.current.showToast(
              `Kamera mengunci & mengikuti ${comet.name}`,
            );
            return;
          }
        }
        // Free-Aim Explode anywhere in empty space
        if (state.activeTool === 'explode') {
          if (resolveAimPointFromPointer(e)) {
            const pMult = TOOL_POWER_LABELS[state.toolPowerLevel].mult;
            const blastR = 10 * Math.sqrt(pMult);
            const prevFreeParticles = particlesRef.current.length;
            const prevFreeShockwaves = shockwavesRef.current.length;
            spawnExplosion3D(
              particlesRef.current,
              shockwavesRef.current,
              aimHoverWorld.x,
              aimHoverWorld.y,
              aimHoverWorld.z,
              0,
              0,
              0,
              '#fb923c',
              blastR,
              Math.round(58 * Math.min(2, pMult)),
              false,
            );
            markSpawnedParticlesVisualSource(
              particlesRef.current,
              prevFreeParticles,
              PARTICLE_META_VISUAL,
            );
            markSpawnedShockwavesVisualSource(
              shockwavesRef.current,
              prevFreeShockwaves,
              SHOCKWAVE_META_VISUAL,
            );
            triggerVisualBlast(
              aimHoverWorld.x,
              aimHoverWorld.y,
              aimHoverWorld.z,
              blastR * 1.1,
              '#fb923c',
              1.1,
              {
                coordSpace: 'visual',
                eventKind: 'free_explode',
                orientationMode: 'ecliptic_plane',
              },
            );
            spaceAudio.playDestruction(
              'small_planet',
              aimHoverWorld,
              camera,
              Math.sqrt(pMult),
            );
            shakeIntensityRef.current = Math.max(shakeIntensityRef.current, 0.9 * Math.sqrt(pMult));
            sceneCallbacksRef.current.showToast('Ledakan bebas di titik sasaran!');
          }
          return;
        }
        // Clicked empty space in Select mode: stop Follow Mode (stay at current viewpoint)
        if (cameraFollowIdRef.current) {
          spaceAudio.playCameraUnfollow();
          threeApiRef.current?.unfollowCamera();
          sceneCallbacksRef.current.showToast('Mode Follow dilepas — kamera bebas');
        }
      }
    };

    renderer.domElement.addEventListener('wheel', onWheelCapture, {
      capture: true,
      passive: true,
    });
    renderer.domElement.addEventListener('pointerdown', onPointerDown, {capture: true});
    renderer.domElement.addEventListener('pointermove', onPointerMove, {capture: true});
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerenter', onPointerEnter);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onWindowVisibilityOrBlur);

    let orientationResizeTimer: number | null = null;
    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      if (Math.abs(currentViewShiftX) > 0.15 || Math.abs(currentViewShiftY) > 0.15) {
        camera.setViewOffset(w, h, currentViewShiftX, currentViewShiftY, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      syncResponsiveZoomBounds();
      // Resize/orientationchange is NEVER user interaction: keep soft Earth anchor active & adapt framing
      if (
        softEarthAnchorActiveRef.current &&
        activePresetRef.current === 'solar' &&
        !entryGlideActive &&
        !camCenterFlightActive &&
        !camFlightActive &&
        !cameraFollowIdRef.current &&
        !surfaceViewIdRef.current
      ) {
        const pose = computeBalancedEarthFirstPose();
        camera.position.copy(pose.position);
        controls.target.copy(pose.target);
        controls.update();
      }
      activePixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
      renderer.setPixelRatio(activePixelRatio);
      renderer.setSize(w, h);
      gMat.uniforms.uPixelRatio.value = activePixelRatio;
      particleShaderMat.uniforms.uPixelRatio.value = activePixelRatio;
      if (composer && bloomPass) {
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
      }
      if (fxaaPass) {
        fxaaPass.material.uniforms['resolution'].value.set(
          1 / (w * activePixelRatio),
          1 / (h * activePixelRatio),
        );
      }
    };
    const handleOrientationChange = () => {
      handleResize();
      if (orientationResizeTimer !== null) {
        window.clearTimeout(orientationResizeTimer);
      }
      orientationResizeTimer = window.setTimeout(handleResize, 80);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);

    let animId = 0;
    let timerId: number | null = null;
    let disposed = false;
    let lastTime = performance.now();
    let frameCount = 0;

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (!disposed) {
            animId = window.requestAnimationFrame(tick);
          }
        }, 16);
      } else {
        animId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const realDt = Math.min(0.033, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      const state = simStateRef.current;

      // Active 3D Free-Aim Laser (Planet/Ring/Open Space) + Multi-Layer Core/Glow + Muzzle Flash + Sweep Trail + Slicing & Splitting
      if (laserActive && state.activeTool === 'laser') {
        if (hasLastLaserPointer && !laserPointerLeftCanvas) {
          updateLaserAimAtClient(lastLaserClientX, lastLaserClientY, false);
        }
        const targetIdx = laserTargetId
          ? bodiesRef.current.findIndex((b) => b.id === laserTargetId)
          : -1;
        const target = targetIdx !== -1 ? bodiesRef.current[targetIdx] : undefined;
        const entry = target ? bodyMeshes.get(target.id) : undefined;

        const targetVisR = target ? getBodyVisualRadius(target) : 2.8;

        if (target && entry && target.kind !== 'rocket') {
          if (!laserPointerLeftCanvas) {
            tmpLaserTo.copy(laserFreeWorldTarget);
          } else {
            tmpLaserTo.copy(laserLocalDir);
            entry.spinGroup.localToWorld(tmpLaserTo);
          }
          tmpSurfaceNormal
            .subVectors(tmpLaserTo, entry.root.position)
            .normalize();
        } else if (target) {
          getBodyVisualCenterForInteraction(target, tmpInteractionVisPt);
          tmpLaserTo.set(
            tmpInteractionVisPt.x,
            tmpInteractionVisPt.y,
            tmpInteractionVisPt.z,
          );
          tmpSurfaceNormal
            .subVectors(camera.position, tmpLaserTo)
            .normalize();
        } else {
          tmpLaserTo.copy(laserFreeWorldTarget);
          tmpSurfaceNormal
            .subVectors(camera.position, tmpLaserTo)
            .normalize();
        }

        // Launch origin anchored proportionally near lower-right camera frustum without saturating view
        const laserPowerMult = TOOL_POWER_LABELS[state.toolPowerLevel].mult;
        const pulse = 1 + Math.sin(now * 0.042) * 0.1;
        const camToImpactDist = Math.max(2, camera.position.distanceTo(tmpLaserTo));
        const beamMetrics = computeLaserEmitterWorld(
          camToImpactDist,
          targetVisR,
          Boolean(target),
          laserPowerMult,
          pulse,
          state.laserBeamWidth,
          state.laserMode,
          tmpLaserFrom,
        );

        const beamDist = Math.max(1, tmpLaserFrom.distanceTo(tmpLaserTo));
        tmpLaserDir.subVectors(tmpLaserTo, tmpLaserFrom).normalize();

        const laserProfile = computeLaserVariantVisualProfile(state.laserColor);
        laserCoreMat.color.set(laserProfile.coreHex);
        laserMat.color.set(laserProfile.beamHex);
        laserOuterMat.color.set(laserProfile.outerCoronaHex);
        laserOuterMat.opacity = laserProfile.outerCoronaOpacity;
        laserOuterMesh.scale.set(laserProfile.outerWidthRatio, 1, laserProfile.outerWidthRatio);
        laserMuzzleMat.color.set(laserProfile.muzzleHex);
        laserMuzzleMat.opacity = laserProfile.muzzleOpacity;
        laserHotspotMat.color.set(laserProfile.hotspotHex);

        const audioHitKind =
          target?.textureKind === 'ice' ? 'ice' : target?.kind;
        spaceAudio.updateLaserFrame(
          Boolean(target),
          state.laserColor,
          laserPowerMult,
          audioHitKind,
          tmpLaserTo,
          camera,
        );
        laserBeamMesh.visible = true;
        laserBeamMesh.position.copy(tmpLaserFrom);
        laserBeamMesh.quaternion.setFromUnitVectors(tmpUpAxis, tmpLaserDir);
        laserBeamMesh.scale.set(
          beamMetrics.beamWidthMul,
          beamDist,
          beamMetrics.beamWidthMul,
        );

        laserMuzzleSprite.visible = true;
        laserMuzzleSprite.position.copy(tmpLaserFrom);
        laserMuzzleSprite.scale.set(
          beamMetrics.muzzleScale,
          beamMetrics.muzzleScale,
          1,
        );

        laserHotspotSprite.visible = true;
        const targetRad = targetVisR;
        laserHotspotSprite.position
          .copy(tmpLaserTo)
          .addScaledVector(tmpSurfaceNormal, Math.max(0.14, targetRad * 0.035));
        laserHotspotSprite.scale.set(
          beamMetrics.hotspotScale * laserProfile.hotspotScaleMul,
          beamMetrics.hotspotScale * laserProfile.hotspotScaleMul,
          1,
        );

        // Muzzle flash smoke & sweeping fire/light trail particles (works in open space AND on planets)
        if (now - lastLaserSparkTime >= 36) {
          lastLaserSparkTime = now;
          const particles = particlesRef.current;
          const sparkPrimary = laserProfile.sparkPrimaryHex;
          const sparkHot = laserProfile.sparkHotHex;
          const sparkDeep = laserProfile.sparkDeepHex;
          const spScale = beamMetrics.sparkSizeScale;

          // Subtle muzzle ignition sparks at emitter origin
          if (particles.length < MAX_PARTICLES - 6) {
            const muzzleParticle: DebrisParticle = {
              x: tmpLaserFrom.x + (Math.random() - 0.5) * 0.16,
              y: tmpLaserFrom.y + (Math.random() - 0.5) * 0.16,
              z: tmpLaserFrom.z + (Math.random() - 0.5) * 0.16,
              vx: tmpLaserDir.x * 6 + (Math.random() - 0.5) * 1.1,
              vy: tmpLaserDir.y * 6 + (Math.random() - 0.5) * 1.1,
              vz: tmpLaserDir.z * 6 + (Math.random() - 0.5) * 1.1,
              size: (0.35 + Math.random() * 0.4) * spScale,
              life: 0.24 + Math.random() * 0.18,
              maxLife: 0.42,
              color: Math.random() < 0.35 ? '#cbd5e1' : sparkPrimary,
            };
            particleVisualMetadataMap.set(
              muzzleParticle,
              muzzleParticle.color === '#cbd5e1'
                ? PARTICLE_META_VISUAL_DUST
                : PARTICLE_META_VISUAL_SPARK,
            );
            particles.push(muzzleParticle);
          }

          // Swept glowing fire/plasma trail left behind as laser moves
          if (hasPrevLaserWorldPos) {
            const sweepDist = prevLaserWorldPos.distanceTo(tmpLaserTo);
            if (sweepDist > 0.15) {
              const trailPts = Math.min(6, Math.max(2, Math.ceil(sweepDist * 0.45)));
              for (let tIdx = 0; tIdx < trailPts && particles.length < MAX_PARTICLES; tIdx++) {
                const f = tIdx / trailPts;
                const trailParticle: DebrisParticle = {
                  x: prevLaserWorldPos.x + (tmpLaserTo.x - prevLaserWorldPos.x) * f,
                  y: prevLaserWorldPos.y + (tmpLaserTo.y - prevLaserWorldPos.y) * f,
                  z: prevLaserWorldPos.z + (tmpLaserTo.z - prevLaserWorldPos.z) * f,
                  vx: (Math.random() - 0.5) * 1.5,
                  vy: (Math.random() - 0.5) * 1.5,
                  vz: (Math.random() - 0.5) * 1.5,
                  size: (0.52 + Math.random() * 0.55) * spScale,
                  life: 0.34 + Math.random() * 0.28,
                  maxLife: 0.62,
                  decayRate: 1.45,
                  color: tIdx % 2 === 0 ? sparkHot : sparkPrimary,
                };
                particleVisualMetadataMap.set(trailParticle, PARTICLE_META_VISUAL_PLASMA);
                particles.push(trailParticle);
              }
            }
          }
          prevLaserWorldPos.copy(tmpLaserTo);
          hasPrevLaserWorldPos = true;

          // Impact burn sparks at laser tip
          const sparkBurst = Math.round((target ? 5 : 3) * Math.min(2.0, laserPowerMult));
          const isUnmappedRocketHit = Boolean(target?.kind === 'rocket' && !target.parentId);
          const laserParticleLimit = getParticleHeadroomLimit(2);
          for (let s = 0; s < sparkBurst && particles.length < laserParticleLimit; s++) {
            const spd = 2.4 + Math.random() * 4.8 * Math.sqrt(laserPowerMult);
            const burnSpark: DebrisParticle = {
              x: tmpLaserTo.x + tmpSurfaceNormal.x * 0.22,
              y: tmpLaserTo.y + tmpSurfaceNormal.y * 0.22,
              z: tmpLaserTo.z + tmpSurfaceNormal.z * 0.22,
              vx:
                (target?.vx ?? 0) +
                (tmpSurfaceNormal.x + (Math.random() - 0.5) * 0.95) * spd,
              vy:
                (target?.vy ?? 0) +
                (tmpSurfaceNormal.y + (Math.random() - 0.5) * 0.95) * spd,
              vz:
                (target?.vz ?? 0) +
                (tmpSurfaceNormal.z + (Math.random() - 0.5) * 0.95) * spd,
              size: (0.45 + Math.random() * 0.62) * spScale,
              life: 0.4 + Math.random() * 0.38,
              maxLife: 0.78,
              color: s % 3 === 0 ? sparkHot : s % 3 === 1 ? sparkPrimary : sparkDeep,
            };
            const sparkMeta = getCachedParticleMeta(
              isUnmappedRocketHit ? 'unmapped-rocket' : 'visual',
              s % 3 === 0 ? 'spark' : s % 3 === 1 || isUnmappedRocketHit ? 'plasma' : 'ejecta',
              undefined,
              laserProfile.sparkCoolHex,
            );
            particleVisualMetadataMap.set(burnSpark, sparkMeta);
            particles.push(burnSpark);
          }
        }

        if (target) {
          if (target.kind === 'sun' || target.kind === 'blackhole') {
            laserCutTraceLine.visible = false;
          }
          if (target.kind === 'sun') {
            target.temperatureC = Math.min(
              28000,
              target.temperatureC + 1400 * laserPowerMult * realDt,
            );
            if (entry) {
              entry.sunHeatBoost = Math.min(
                1.9,
                entry.sunHeatBoost + 2.4 * laserPowerMult * realDt,
              );
            }
            if (now - lastLaserSparkTime >= 110) {
              lastLaserSparkTime = now;
              const prevSunLaserParticles = particlesRef.current.length;
              const prevSunLaserShockwaves = shockwavesRef.current.length;
              spawnExplosion3D(
                particlesRef.current,
                shockwavesRef.current,
                tmpLaserTo.x,
                tmpLaserTo.y,
                tmpLaserTo.z,
                target.vx + tmpSurfaceNormal.x * 4.5,
                target.vy + tmpSurfaceNormal.y * 4.5,
                target.vz + tmpSurfaceNormal.z * 4.5,
                '#fef08a',
                Math.max(2.5, targetVisR * 0.22 * Math.sqrt(laserPowerMult)),
                18,
                false,
              );
              markSpawnedParticlesVisualSource(
                particlesRef.current,
                prevSunLaserParticles,
                PARTICLE_META_VISUAL,
              );
              markSpawnedShockwavesVisualSource(
                shockwavesRef.current,
                prevSunLaserShockwaves,
                {
                  coordSpace: 'visual',
                  normalX: tmpSurfaceNormal.x,
                  normalY: tmpSurfaceNormal.y,
                  normalZ: tmpSurfaceNormal.z,
                  orientationMode: 'surface_tangent',
                },
              );
            }
          } else if (target.kind !== 'blackhole') {
            const hittingRing =
              Boolean(target.hasRings) &&
              tmpLaserTo.distanceTo(entry?.root.position ?? tmpLaserTo) > targetVisR * 1.12;

            if (state.laserMode === 'extreme_bore') {
              laserCutTraceLine.visible = false;
              if (
                extremeBorePendingShot &&
                entry &&
                !hittingRing &&
                target.kind !== 'rocket'
              ) {
                executeExtremeBoreShot(
                  target,
                  entry,
                  tmpLaserTo,
                  tmpLaserFrom,
                  laserPowerMult,
                  state.laserBoreDiameter,
                  state.laserColor,
                );
                extremeBorePendingShot = false;
              } else {
                target.temperatureC = Math.min(
                  4500,
                  target.temperatureC + 620 * laserPowerMult * realDt,
                );
              }
            } else {
              target.temperatureC = Math.min(
                4500,
                target.temperatureC + 920 * laserPowerMult * realDt,
              );
              const baseHpDrainRate =
                target.kind === 'rocket'
                  ? 85
                  : target.kind === 'asteroid' || target.kind === 'moon'
                    ? 26
                    : target.mass > 40
                      ? 10
                      : 15;
              target.hp = Math.max(
                0,
                (target.hp ?? 100) - baseHpDrainRate * laserPowerMult * realDt,
              );

              if (entry && !hittingRing && now - lastLaserStampTime >= 45) {
                lastLaserStampTime = now;
                const overlay = ensureDamageOverlay(entry, target);
                if (overlay) {
                  const regionLabel = describeSurfaceRegion(
                    laserLocalDir,
                    target.id,
                    target.textureKind,
                  );
                  const widthNorm =
                    clampLaserBeamWidth(state.laserBeamWidth) /
                    LASER_BEAM_WIDTH_DEFAULT;
                  const sliceWidth = Math.min(0.068, 0.03 + laserPowerMult * 0.014);
                  if (
                    state.laserMode === 'freehand_cut' &&
                    lastSweepAcceptedStep &&
                    hasPrevLaserLocalDir
                  ) {
                    stampLaserSliceSegment(
                      overlay,
                      prevLaserLocalDir,
                      laserLocalDir,
                      sliceWidth,
                      state.laserColor,
                      regionLabel,
                    );
                  } else {
                    const ablateRad = Math.min(
                      0.095,
                      (0.028 + laserPowerMult * 0.014) * (0.7 + 0.3 * widthNorm),
                    );
                    const heatIntensity = Math.min(1.8, 0.72 + laserPowerMult * 0.28);
                    stampPlanetDamage(
                      overlay,
                      laserLocalDir,
                      ablateRad,
                      heatIntensity,
                      true,
                      target.hp ?? 100,
                      regionLabel,
                    );
                  }
                  lastSweepAcceptedStep = false;
                  prevLaserLocalDir.copy(laserLocalDir);
                  hasPrevLaserLocalDir = true;

                  if (state.laserMode === 'freehand_cut') {
                    overlay.slicePct = Math.min(
                      100,
                      Math.round(laserSweepState.progressRatio * 100),
                    );
                  }
                  target.crackPct = overlay.crackPct;
                  target.slicePct = overlay.slicePct;
                  target.holeCount = overlay.holeCount;
                  target.damagedRegions = [...overlay.damagedRegions];
                  target.damageSummaryText = formatPlanetDamageReport(
                    target.name,
                    overlay,
                  );
                }
              }

              // Stage H1: Render live curved stroke trace only in freehand_cut mode; never split mid-drag
              if (
                state.laserMode === 'freehand_cut' &&
                entry &&
                !hittingRing &&
                laserSweepState.targetId === target.id &&
                laserSweepState.localSamples.length >= 2
              ) {
                const totalSmp = laserSweepState.localSamples.length;
                const traceCount = Math.min(64, totalSmp);
                entry.spinGroup.updateMatrixWorld();
                for (let sIdx = 0; sIdx < traceCount; sIdx++) {
                  const srcIdx =
                    traceCount === totalSmp
                      ? sIdx
                      : Math.round((sIdx * (totalSmp - 1)) / Math.max(1, traceCount - 1));
                  const smp = laserSweepState.localSamples[srcIdx];
                  tmpLocalTracePt.set(smp.x * 1.018, smp.y * 1.018, smp.z * 1.018);
                  entry.spinGroup.localToWorld(tmpLocalTracePt);
                  laserCutTracePositions[sIdx * 3] = tmpLocalTracePt.x;
                  laserCutTracePositions[sIdx * 3 + 1] = tmpLocalTracePt.y;
                  laserCutTracePositions[sIdx * 3 + 2] = tmpLocalTracePt.z;
                }
                laserCutTracePosAttr.needsUpdate = true;
                laserCutTraceGeo.setDrawRange(0, traceCount);
                laserCutTraceMat.color.set(laserProfile.cutTraceHex);
                laserCutTraceMat.opacity = Math.min(
                  0.95,
                  0.52 + laserSweepState.progressRatio * 0.43,
                );
                laserCutTraceLine.visible = true;
              } else {
                laserCutTraceLine.visible = false;
              }
            }

            if ((target.hp ?? 100) <= 0 && !laserSweepState.splitExecuted) {
              const prevLaserShatterParticles = particlesRef.current.length;
              const prevLaserShatterShockwaves = shockwavesRef.current.length;
              shatterBodyIntoDebris(
                target,
                beltObjectsRef.current,
                particlesRef.current,
                shockwavesRef.current,
                target.kind === 'moon' || target.kind === 'asteroid' ? 12 : 24,
                1.2,
              );
              if (target.kind === 'rocket' && !target.parentId) {
                markSpawnedParticlesVisualSource(
                  particlesRef.current,
                  prevLaserShatterParticles,
                  PARTICLE_META_UNMAPPED_ROCKET,
                );
                markSpawnedShockwavesVisualSource(
                  shockwavesRef.current,
                  prevLaserShatterShockwaves,
                  {
                    coordSpace: 'unmapped-rocket',
                    normalX: tmpSurfaceNormal.x,
                    normalY: tmpSurfaceNormal.y,
                    normalZ: tmpSurfaceNormal.z,
                    orientationMode: 'surface_tangent',
                  },
                );
              } else {
                if (target.parentId) {
                  markSpawnedParticlesVisualSource(
                    particlesRef.current,
                    prevLaserShatterParticles,
                    {coordSpace: 'physics', parentId: target.parentId},
                  );
                }
                markSpawnedShockwavesVisualSource(
                  shockwavesRef.current,
                  prevLaserShatterShockwaves,
                  {
                    coordSpace: 'physics',
                    parentId: target.parentId,
                    normalX: tmpSurfaceNormal.x,
                    normalY: tmpSurfaceNormal.y,
                    normalZ: tmpSurfaceNormal.z,
                    orientationMode: 'surface_tangent',
                  },
                );
              }
              pendingActionEventsRef.current.push({
                type: 'laser_shatter',
                bodyId: target.id,
                x: target.x,
                y: target.y,
                z: target.z,
                radius: target.radius,
                color: laserProfile.shatterLightHex,
                laserColor: state.laserColor,
                cutNormal: {
                  x: tmpSurfaceNormal.x,
                  y: tmpSurfaceNormal.y,
                  z: tmpSurfaceNormal.z,
                },
                parentId: target.parentId,
                isUnmappedRocket: target.kind === 'rocket' && !target.parentId,
              });
              beltDirty = true;
              bodiesRef.current.splice(targetIdx, 1);
              shakeIntensityRef.current = 1.65;
              if (state.selectedId === target.id) {
                setSelectedId(null);
                setInspectorData(null);
              }
              if (cameraFollowIdRef.current === target.id) {
                cameraFollowIdRef.current = null;
                sceneCallbacksRef.current.onFollowChange(null);
                sceneCallbacksRef.current.onObservationModeChange('overview');
              } else if (state.selectedId === target.id) {
                sceneCallbacksRef.current.onObservationModeChange('overview');
              }
              if (surfaceViewIdRef.current === target.id) {
                surfaceViewIdRef.current = null;
                setSurfaceViewActive(false);
              }
              sceneCallbacksRef.current.showToast(
                `${target.name} hancur oleh radiasi laser panas!`,
              );
              pointerActionRef.current = null;
              pendingActionRef.current = null;
              setActionCameraLocked(false);
              setActionHiddenInspector(false);
              setActionSummary(null);
              laserActive = false;
              laserTargetId = null;
              hasPrevLaserLocalDir = false;
              hasPrevLaserWorldPos = false;
              resetLaserSweepState(laserSweepState);
              lastSweepAcceptedStep = false;
              laserBeamMesh.visible = false;
              laserMuzzleSprite.visible = false;
              laserHotspotSprite.visible = false;
              laserCutTraceLine.visible = false;
              controls.enabled = true;
              spaceAudio.playDestruction(
                target.kind === 'moon' || target.kind === 'asteroid' || target.kind === 'dwarf'
                  ? 'small_asteroid'
                  : target.mass >= 15
                    ? 'large_planet'
                    : 'small_planet',
                target,
                camera,
                1.2,
              );
              spaceAudio.stopLaser();
            }
          }

          if (laserTargetId && frameCount % 4 === 0 && state.selectedId === target.id) {
            sceneCallbacksRef.current.refreshInspector(target.id);
          }
        } else {
          laserCutTraceLine.visible = false;
        }
      } else {
        laserBeamMesh.visible = false;
        laserMuzzleSprite.visible = false;
        laserHotspotSprite.visible = false;
        laserCutTraceLine.visible = false;
        if (laserActive) {
          laserActive = false;
          resetLaserSweepState(laserSweepState);
          lastSweepAcceptedStep = false;
          controls.enabled = true;
          spaceAudio.stopLaser();
        }
      }

      // 1. Rewind OR Live Newton N-Body Simulation
      if (state.isRewinding) {
        const hist = historyRef.current;
        if (historyCursorRef.current > 0) {
          historyCursorRef.current -= 1;
          const rawRewindSnap = hist[historyCursorRef.current];
          restoreBoresFromSnapshot(rawRewindSnap);
          const snap = restoreSnapshot(rawRewindSnap);
          bodiesRef.current = snap.bodies;
          particlesRef.current = snap.particles;
          shockwavesRef.current = snap.shockwaves;
          simYearsRef.current = snap.simYears;
          beltDirty = true;
          threeApiRef.current?.clearTransientVfxPools();
          setHistoryMeta({length: hist.length, index: historyCursorRef.current});
          setSimYearsDisplay(snap.simYears);
          spaceAudio.playRewindStep(true);
        } else {
          setIsRewinding(false);
          setIsPlaying(false);
          spaceAudio.playBlockedAction();
          sceneCallbacksRef.current.showToast('Batas awal rekaman tercapai');
        }
      } else if (state.isPlaying && bodiesRef.current.length > 0) {
        if (
          historyCursorRef.current >= 0 &&
          historyCursorRef.current < historyRef.current.length - 1
        ) {
          historyRef.current = historyRef.current.slice(
            0,
            historyCursorRef.current + 1,
          );
        }

        const obsTimeMult = resolveObservationTimeMultiplier(
          observationModeRef.current,
        );
        const effectiveTimeScale = state.timeScale * obsTimeMult;
        const sim1AuPeriod =
          2 *
          Math.PI *
          Math.sqrt(Math.pow(AU_IN_WORLD_UNITS, 3) / (G_CONST * SUN_MASS));
        const yearsAdvance = (1 / 60) * effectiveTimeScale * realDt;
        const totalSimDt = yearsAdvance * sim1AuPeriod;
        simYearsRef.current += yearsAdvance;

        const maxAllowedSubsteps = isSoftwareGl ? 360 : 1400;
        const neededSubsteps = Math.ceil(Math.abs(totalSimDt) / 0.25);
        const substeps = Math.max(1, Math.min(maxAllowedSubsteps, neededSubsteps));

        const explorerArrivals = trySettleExplorerEmptySpaceArrival(
          bodiesRef.current,
          Math.min(0.05, Math.max(0.001, realDt)),
        );
        for (let aIdx = 0; aIdx < explorerArrivals.length; aIdx++) {
          const arr = explorerArrivals[aIdx];
          pendingActionEventsRef.current.push({
            type: 'explorer_probe_arrival',
            rocketId: arr.rocketId,
            rocketName: arr.rocketName,
            x: arr.x,
            y: arr.y,
            z: arr.z,
          });
        }

        const prevPhysicsShockwaveCount = shockwavesRef.current.length;
        const {
          removedIds,
          collisionIntensity,
          lastEventMessage,
          lastHitBodyId,
          lastCollisionEnergyJ: impactEnergy,
          impactEvents,
          blastEvents,
        } = stepPhysicsBatch3D(
          bodiesRef.current,
          particlesRef.current,
          shockwavesRef.current,
          totalSimDt,
          realDt,
          substeps,
          state.collisionsEnabled,
          beltObjectsRef.current,
          state.gravityMultiplier,
          state.collisionMode,
          auWorldUnitsRef.current,
        );
        beltDirty = true;

        // Attach surface-tangent / ecliptic plane orientation metadata to physics-emitted shockwaves
        if (shockwavesRef.current.length > prevPhysicsShockwaveCount) {
          for (
            let swIdx = prevPhysicsShockwaveCount;
            swIdx < shockwavesRef.current.length;
            swIdx++
          ) {
            const sw = shockwavesRef.current[swIdx];
            if (shockwaveVisualMetadataMap.has(sw)) continue;
            let matchedNormX = 0;
            let matchedNormY = 1;
            let matchedNormZ = 0;
            let matchedMode: ShockwaveOrientationMode = 'ecliptic_plane';
            let matchedParentId: string | undefined;
            let matchedLandingMark = false;
            if (impactEvents.length > 0) {
              let bestDistSq = Infinity;
              for (let k = 0; k < impactEvents.length; k++) {
                const ev = impactEvents[k];
                const dSq =
                  (ev.hitX - sw.x) * (ev.hitX - sw.x) +
                  (ev.hitY - sw.y) * (ev.hitY - sw.y) +
                  (ev.hitZ - sw.z) * (ev.hitZ - sw.z);
                if (dSq < bestDistSq && dSq <= 36) {
                  const targetBody = bodiesRef.current.find((b) => b.id === ev.bodyId);
                  let nx = ev.relDirX ?? (targetBody ? ev.hitX - targetBody.x : 0);
                  let ny = ev.relDirY ?? (targetBody ? ev.hitY - targetBody.y : 1);
                  let nz = ev.relDirZ ?? (targetBody ? ev.hitZ - targetBody.z : 0);
                  const nLen = Math.hypot(nx, ny, nz);
                  if (Number.isFinite(nLen) && nLen > 1e-5) {
                    bestDistSq = dSq;
                    matchedNormX = nx / nLen;
                    matchedNormY = ny / nLen;
                    matchedNormZ = nz / nLen;
                    matchedMode = 'surface_tangent';
                    matchedParentId = targetBody?.parentId;
                    matchedLandingMark = Boolean(ev.isLandingMark);
                  }
                }
              }
            }
            if (matchedLandingMark) {
              // Explorer landing beacon must remain non-explosive & compact
              sw.alpha = Math.min(sw.alpha, 0.35);
              sw.maxRadius = Math.min(sw.maxRadius, 3.2);
              sw.color = '#38bdf8';
            }
            shockwaveVisualMetadataMap.set(sw, {
              coordSpace: 'physics',
              parentId: matchedParentId,
              normalX: matchedNormX,
              normalY: matchedNormY,
              normalZ: matchedNormZ,
              orientationMode: matchedMode,
            });
          }
        }

        // Stamp permanent scorch craters & molten lava fissures from collision / rocket impacts
        if (impactEvents.length > 0) {
          for (let k = 0; k < impactEvents.length; k++) {
            const ev = impactEvents[k];
            const b = bodiesRef.current.find((item) => item.id === ev.bodyId);
            const entry = bodyMeshes.get(ev.bodyId);
            if (!b || !entry) continue;
            const overlay = ensureDamageOverlay(entry, b);
            if (!overlay) continue;

            // Ensure entry transform is synced with current body position before computing local surface UV
            tmpImpactRestorePos.copy(entry.root.position);
            entry.root.position.set(b.x, b.y, b.z);
            entry.root.updateMatrixWorld(true);

            if (
              ev.relDirX !== undefined &&
              ev.relDirY !== undefined &&
              ev.relDirZ !== undefined
            ) {
              entry.spinGroup.getWorldQuaternion(tmpQuatInv).invert();
              tmpHitLocal
                .set(ev.relDirX, ev.relDirY, ev.relDirZ)
                .applyQuaternion(tmpQuatInv)
                .normalize();
            } else {
              tmpHitLocal.set(ev.hitX, ev.hitY, ev.hitZ);
              entry.spinGroup.worldToLocal(tmpHitLocal);
              if (tmpHitLocal.lengthSq() > 0.0001) {
                tmpHitLocal.normalize();
              }
            }

            entry.root.position.copy(tmpImpactRestorePos);
            entry.root.updateMatrixWorld(true);

            if (tmpHitLocal.lengthSq() > 0.0001) {
              const region = describeSurfaceRegion(tmpHitLocal, b.id, b.textureKind);
              if (ev.isLandingMark) {
                stampLandingMark(overlay, tmpHitLocal);
                spawnToolRing({
                  x: ev.hitX,
                  y: ev.hitY,
                  z: ev.hitZ,
                  startScale: 0.45,
                  endScale: Math.max(1.8, getBodyVisualRadius(b) * 0.42),
                  color: '#38bdf8',
                  peakOpacity: 0.62,
                  duration: 0.68,
                  normal:
                    ev.relDirX !== undefined && ev.relDirY !== undefined && ev.relDirZ !== undefined
                      ? {x: ev.relDirX, y: ev.relDirY, z: ev.relDirZ}
                      : undefined,
                });
                spaceAudio.playDestruction(
                  'rocket_explorer',
                  {x: ev.hitX, y: ev.hitY, z: ev.hitZ},
                  camera,
                  0.8,
                );
              } else if (!ev.rocketVariant && (ev.heatIntensity >= 1.1 || ev.radiusFrac >= 0.16)) {
                stampMassiveCollisionScars(
                  overlay,
                  tmpHitLocal,
                  ev.radiusFrac,
                  ev.heatIntensity,
                  region,
                );
              } else {
                stampPlanetDamage(
                  overlay,
                  tmpHitLocal,
                  ev.radiusFrac,
                  ev.heatIntensity,
                  true,
                  b.hp ?? 100,
                  region,
                );
              }

              b.crackPct = overlay.crackPct;
              b.slicePct = overlay.slicePct;
              b.holeCount = overlay.holeCount;
              b.damagedRegions = [...overlay.damagedRegions];
              b.damageSummaryText = formatPlanetDamageReport(b.name, overlay);

              if (ev.rocketVariant) {
                const prevHp = Math.round(ev.prevHp ?? b.hp ?? 100);
                const nextHp = Math.round(ev.nextHp ?? b.hp ?? 100);
                const vLabel =
                  ev.rocketVariant === 'nuclear'
                    ? 'Nuklir'
                    : ev.rocketVariant === 'small_destroyer'
                      ? 'Penghancur'
                      : 'Penjelajah';
                const report =
                  ev.rocketVariant === 'explorer'
                    ? `${b.name}: ${nextHp}% HP (1x ${vLabel} mendarat di ${region}, 0% damage)`
                    : `${formatPlanetDamageReport(b.name, overlay)} (${prevHp}% → ${nextHp}% HP, 1x ${vLabel})`;
                b.lastRocketHitInfo = report;
                setLastRocketHitReport(report);
              }
            }
          }
        }

        // Dynamic Fireball + PointLight Flashes & Black Hole Feed Surge / Multi-Swallow Mega Shockwave
        if (blastEvents.length > 0) {
          for (let k = 0; k < blastEvents.length; k++) {
            const bev = blastEvents[k];
            // Defensively ignore any legacy explorer empty-space blast event
            if (bev.kind === 'rocket' && !bev.audioCategory && bev.color === '#38bdf8') {
              continue;
            }
            let blastSourceBody: CelestialBody | undefined;
            let blastPlaneNormal: Vec3Point | undefined;
            let blastOrientation: ShockwaveOrientationMode = 'ecliptic_plane';
            let blastTargetVisR: number | undefined;
            let matchedRocketVariant: 'explorer' | 'small_destroyer' | 'nuclear' | undefined =
              bev.audioCategory === 'rocket_nuclear'
                ? 'nuclear'
                : bev.audioCategory === 'rocket_destroyer'
                  ? 'small_destroyer'
                  : undefined;
            if (impactEvents.length > 0) {
              let bestDistSq = Infinity;
              for (let m = 0; m < impactEvents.length; m++) {
                const iev = impactEvents[m];
                const dSq =
                  (iev.hitX - bev.x) * (iev.hitX - bev.x) +
                  (iev.hitY - bev.y) * (iev.hitY - bev.y) +
                  (iev.hitZ - bev.z) * (iev.hitZ - bev.z);
                if (dSq < bestDistSq && dSq <= 49) {
                  const candidateBody = bodiesRef.current.find((b) => b.id === iev.bodyId);
                  if (candidateBody) {
                    bestDistSq = dSq;
                    blastSourceBody = candidateBody;
                    blastTargetVisR = getBodyVisualRadius(candidateBody);
                    if (!matchedRocketVariant && iev.rocketVariant) {
                      matchedRocketVariant = iev.rocketVariant;
                    }
                    const nx = iev.relDirX ?? iev.hitX - candidateBody.x;
                    const ny = iev.relDirY ?? iev.hitY - candidateBody.y;
                    const nz = iev.relDirZ ?? iev.hitZ - candidateBody.z;
                    const nLen = Math.hypot(nx, ny, nz);
                    if (Number.isFinite(nLen) && nLen > 1e-5) {
                      blastPlaneNormal = {x: nx / nLen, y: ny / nLen, z: nz / nLen};
                      blastOrientation = 'surface_tangent';
                    }
                  }
                }
              }
            }

            let isMegaBh = bev.kind === 'bh_mega';
            let bhNextCount = 1;
            const isBhBlast = bev.kind === 'bh_swallow' || bev.kind === 'bh_mega';
            const bhBody =
              isBhBlast && bev.bhId
                ? bodiesRef.current.find((item) => item.id === bev.bhId)
                : undefined;
            if (isBhBlast && bev.bhId) {
              const tracker = bhSwallowTracker.get(bev.bhId);
              const withinWindow = Boolean(tracker && now - tracker.lastMs < 3200);
              bhNextCount = tracker && withinWindow ? tracker.count + 1 : 1;
              bhSwallowTracker.set(bev.bhId, {count: bhNextCount, lastMs: now});
              if (bhNextCount >= 2) isMegaBh = true;
            }

            const resolvedKind: VisualBlastEventKind =
              bev.audioCategory === 'star_merger'
                ? 'supernova'
                : isMegaBh
                  ? 'bh_mega'
                  : bev.kind;

            const blastEffectiveRadius =
              isMegaBh && bhBody
                ? Math.max(bev.radius, bhBody.radius * 2.4)
                : bev.radius;
            const blastEffectiveTargetVisR =
              isBhBlast && bhBody
                ? getBodyVisualRadius(bhBody)
                : blastTargetVisR ?? Math.max(1.2, bev.radius * 0.52);

            triggerVisualBlast(
              bev.x,
              bev.y,
              bev.z,
              blastEffectiveRadius,
              isMegaBh && bev.kind === 'bh_mega' ? '#38bdf8' : bev.color,
              isMegaBh ? Math.max(bev.intensity, 2.35) : bev.intensity,
              {
                coordSpace: 'physics',
                sourceBody: isBhBlast && bhBody ? bhBody : blastSourceBody,
                eventKind: resolvedKind,
                targetVisualRadius: blastEffectiveTargetVisR,
                planeNormal: isBhBlast ? undefined : blastPlaneNormal,
                orientationMode: isBhBlast ? 'ecliptic_plane' : blastOrientation,
                rocketVariant: matchedRocketVariant,
                audioCategory: bev.audioCategory,
              },
            );

            if (resolvedKind === 'supernova') {
              const seqIdx = selectPooledSlotIndex(
                supernovaSequences,
                (s) => s.active,
                (s) => s.priority,
                (s) => s.age / Math.max(0.1, s.duration),
                4,
              );
              if (seqIdx >= 0) {
                const seq = supernovaSequences[seqIdx];
                seq.active = true;
                seq.priority = 4;
                seq.x = bev.x;
                seq.y = bev.y;
                seq.z = bev.z;
                seq.radius = Math.max(8, bev.radius);
                seq.intensity = bev.intensity;
                seq.color = bev.color;
                seq.age = 0;
                seq.duration = 4.2;
                seq.emittedPlasmaStage = false;
                seq.emittedStage1 = false;
                seq.emittedStage2 = false;
              }
            }

            if (isBhBlast) {
              const bhBehavior = computeBlackHoleVisualBehavior(
                isMegaBh ? 'bh_mega' : 'bh_swallow',
              );
              const bhEntry = bev.bhId ? bodyMeshes.get(bev.bhId) : undefined;
              bhEntry?.blackHoleBundle?.triggerFeedSurge?.(
                bev.kind === 'bh_mega'
                  ? bhBehavior.feedSurgeIntensity
                  : isMegaBh
                    ? 2.45
                    : bhBehavior.feedSurgeIntensity,
              );
              // Inward-spiraling accretion plasma pulled toward the black hole
              const particles = particlesRef.current;
              const swirlCount = isMegaBh ? 24 : 14;
              const swirlR = Math.max(3.5, blastEffectiveTargetVisR * 2.1);
              const bhParticleLimit = getParticleHeadroomLimit(isMegaBh ? 4 : 3);
              for (let sIdx = 0; sIdx < swirlCount && particles.length < bhParticleLimit; sIdx++) {
                const ang = (sIdx / swirlCount) * Math.PI * 2 + Math.random() * 0.25;
                const rStart = swirlR * (0.85 + Math.random() * 0.75);
                const tanSpd = 4.2 + Math.random() * 3.2;
                const inSpd = 4.8 + Math.random() * 2.8;
                const sp: DebrisParticle = {
                  x: bev.x + Math.cos(ang) * rStart,
                  y: bev.y + (Math.random() - 0.5) * swirlR * 0.28,
                  z: bev.z + Math.sin(ang) * rStart,
                  vx: -Math.cos(ang) * inSpd - Math.sin(ang) * tanSpd,
                  vy: (Math.random() - 0.5) * 1.1,
                  vz: -Math.sin(ang) * inSpd + Math.cos(ang) * tanSpd,
                  size: isMegaBh ? 0.92 : 0.68,
                  life: 0.58 + Math.random() * 0.22,
                  maxLife: 0.8,
                  decayRate: 1.25,
                  color:
                    sIdx % 2 === 0
                      ? bhBehavior.ringColorPrimary
                      : bhBehavior.ringColorSecondary,
                };
                particleVisualMetadataMap.set(sp, PARTICLE_META_PHYSICS_PLASMA);
                particles.push(sp);
              }
              if (isMegaBh && bev.bhId) {
                const megaR = Math.max(
                  24,
                  (bhBody?.radius ?? 10) * (bev.kind === 'bh_mega' ? 24 : 14),
                );
                const prevMegaSwCount = shockwavesRef.current.length;
                shockwavesRef.current.push(
                  {
                    x: bev.x,
                    y: bev.y,
                    z: bev.z,
                    radius: Math.max(4, (bhBody?.radius ?? 8) * 1.4),
                    maxRadius: megaR,
                    color: bev.kind === 'bh_mega' ? '#38bdf8' : '#c084fc',
                    alpha: 1.0,
                    isStarburst: true,
                    expandSpeed: bev.kind === 'bh_mega' ? 210 : undefined,
                    alphaDecay: bev.kind === 'bh_mega' ? 0.22 : undefined,
                  },
                  {
                    x: bev.x,
                    y: bev.y,
                    z: bev.z,
                    radius: Math.max(3, (bhBody?.radius ?? 8) * 1.1),
                    maxRadius: megaR * 0.72,
                    color: '#fde047',
                    alpha: 0.96,
                    isStarburst: true,
                    expandSpeed: bev.kind === 'bh_mega' ? 160 : undefined,
                    alphaDecay: bev.kind === 'bh_mega' ? 0.24 : undefined,
                  },
                );
                markSpawnedShockwavesVisualSource(
                  shockwavesRef.current,
                  prevMegaSwCount,
                  {
                    coordSpace: 'physics',
                    orientationMode: 'ecliptic_plane',
                  },
                );
                shakeIntensityRef.current = Math.max(shakeIntensityRef.current, 2.25);
              }
            }

            try {
              if (bev.kind === 'bh_mega') {
                spaceAudio.playBlackHoleMerger(bev, camera, bev.radius);
              } else if (bev.kind === 'bh_swallow') {
                spaceAudio.playBlackHoleAbsorption(bev, camera, bev.radius);
              } else if (bev.audioCategory) {
                spaceAudio.playDestruction(bev.audioCategory, bev, camera, bev.intensity);
              } else if (bev.kind === 'shatter') {
                spaceAudio.playDestruction('large_planet', bev, camera, bev.intensity);
              } else if (bev.kind === 'rocket') {
                spaceAudio.playDestruction('rocket_destroyer', bev, camera, bev.intensity);
              } else {
                spaceAudio.playCollisionImpact(bev, camera, bev.intensity);
              }
            } catch (audioErr) {
              console.warn('[SolarSystemSim] Blast audio tick recovered:', audioErr);
            }
          }
        }

        // Update continuous flight & black hole suction loops for live simulation state
        {
          const liveBodies = bodiesRef.current;
          const bhs: CelestialBody[] = [];
          let closestRocket: CelestialBody | null = null;
          let minRocketDistSq = Infinity;
          let closestMeteor: CelestialBody | null = null;
          let minMeteorDistSq = Infinity;

          for (let i = 0; i < liveBodies.length; i++) {
            const lb = liveBodies[i];
            if (lb.kind === 'blackhole') {
              bhs.push(lb);
            } else if (
              lb.kind === 'rocket' &&
              !lb.parentId &&
              !removedIds.has(lb.id) &&
              (Boolean(lb.rocketTargetPoint || lb.rocketTargetBodyId) || lb.rocketVariant !== 'explorer')
            ) {
              const dSq =
                (lb.x - camera.position.x) ** 2 +
                (lb.y - camera.position.y) ** 2 +
                (lb.z - camera.position.z) ** 2;
              if (dSq < minRocketDistSq) {
                minRocketDistSq = dSq;
                closestRocket = lb;
              }
            } else if (
              lb.isIncomingImpactor &&
              lb.kind === 'asteroid' &&
              !removedIds.has(lb.id)
            ) {
              const dSq =
                (lb.x - camera.position.x) ** 2 +
                (lb.y - camera.position.y) ** 2 +
                (lb.z - camera.position.z) ** 2;
              if (dSq < minMeteorDistSq) {
                minMeteorDistSq = dSq;
                closestMeteor = lb;
              }
            }
          }

          let maxTidal = 0;
          let maxHorizon = 0;
          let strongestBh: CelestialBody | null = null;
          if (bhs.length > 0) {
            for (let i = 0; i < liveBodies.length; i++) {
              const lb = liveBodies[i];
              if (lb.kind === 'blackhole' || lb.kind === 'rocket' || removedIds.has(lb.id)) {
                continue;
              }
              for (let h = 0; h < bhs.length; h++) {
                const bh = bhs[h];
                const d = Math.hypot(bh.x - lb.x, bh.y - lb.y, bh.z - lb.z);
                const outer = bh.radius * 7.2;
                if (d < outer && d > 0.05) {
                  const inner = bh.radius * 1.1;
                  const tRaw = THREE.MathUtils.clamp(
                    1 - (d - inner) / Math.max(0.5, outer - inner),
                    0,
                    1,
                  );
                  const horizon = THREE.MathUtils.clamp(
                    1 - (d - bh.radius) / Math.max(1, bh.radius * 1.6),
                    0,
                    1,
                  );
                  if (tRaw > maxTidal) {
                    maxTidal = tRaw;
                    strongestBh = bh;
                  }
                  if (horizon > maxHorizon) {
                    maxHorizon = horizon;
                  }
                }
              }
            }
          }

          try {
            spaceAudio.updateRocketPropulsion(Boolean(closestRocket), closestRocket, camera);
            spaceAudio.updateMeteorRush(Boolean(closestMeteor), closestMeteor, camera);
            spaceAudio.updateBlackHoleSuction(maxTidal, maxHorizon, strongestBh, camera);
          } catch (audioErr) {
            console.warn('[SolarSystemSim] Continuous audio tick recovered:', audioErr);
          }
        }

        stepComets3D(
          cometsRef.current,
          bodiesRef.current,
          totalSimDt,
          state.gravityMultiplier,
        );
        interplanetaryDust.rotation.y +=
          realDt * 0.014 * Math.min(25, effectiveTimeScale);

        if (collisionIntensity > 0) {
          shakeIntensityRef.current = Math.min(
            3.2,
            shakeIntensityRef.current + collisionIntensity,
          );
        }
        if (impactEnergy !== null) {
          setLastCollisionEnergyJ(impactEnergy);
        }
        if (lastEventMessage) {
          sceneCallbacksRef.current.showToast(lastEventMessage);
        }
        if (lastHitBodyId) {
          setRocketTargetId(lastHitBodyId);
          setHudTick((t) => (t + 1) % 10000);
        }

        if (removedIds.size > 0) {
          for (let i = bodiesRef.current.length - 1; i >= 0; i--) {
            if (removedIds.has(bodiesRef.current[i].id)) {
              bodiesRef.current.splice(i, 1);
            }
          }
          if (state.selectedId && removedIds.has(state.selectedId)) {
            setSelectedId(null);
            setInspectorData(null);
          }
          if (cameraFollowIdRef.current && removedIds.has(cameraFollowIdRef.current)) {
            cameraFollowIdRef.current = null;
            sceneCallbacksRef.current.onFollowChange(null);
            sceneCallbacksRef.current.onObservationModeChange('overview');
            if (!pendingActionRef.current) {
              setActionCameraLocked(false);
            }
          }
          if (surfaceViewIdRef.current && removedIds.has(surfaceViewIdRef.current)) {
            surfaceViewIdRef.current = null;
            setSurfaceViewActive(false);
          }
          // Restore side panel when a flying rocket completes (e.g. empty-space shot)
          if (
            !pendingActionRef.current &&
            (state.rocketPanelOpen || state.activeTool !== 'select')
          ) {
            for (const rid of removedIds) {
              if (rid.startsWith('rocket-') || rid.startsWith('impactor-')) {
                sceneCallbacksRef.current.onAimPanelCollapse(false);
                break;
              }
            }
          }
        }

        const pending = pendingActionRef.current;
        if (pending) {
          const targetAlive = bodiesRef.current.find(
            (b) => b.id === pending.targetId,
          );
          const actorGone = pending.actorId
            ? removedIds.has(pending.actorId) ||
              !bodiesRef.current.some((b) => b.id === pending.actorId)
            : false;
          const targetHit =
            impactEvents.some((ev) => ev.bodyId === pending.targetId) ||
            lastHitBodyId === pending.targetId;
          const timedOut = performance.now() - pending.startedAt > 14000;

          if (!targetAlive) {
            pendingActionRef.current = null;
            setActionCameraLocked(false);
            setActionHiddenInspector(false);
            sceneCallbacksRef.current.onAimPanelCollapse(false);
            setActionSummary(null);
            threeApiRef.current?.unfollowCamera();
          } else if (targetHit || actorGone || timedOut) {
            pendingActionRef.current = null;
            setActionCameraLocked(false);
            sceneCallbacksRef.current.onAimPanelCollapse(false);
            setActionSummary(
              buildActionDeltaSummary(
                pending.actionLabel,
                pending.before,
                targetAlive,
                auWorldUnitsRef.current,
              ),
            );
            setSelectedId(targetAlive.id);
            simStateRef.current.selectedId = targetAlive.id;
            if (!state.rocketPanelOpen) {
              setActionHiddenInspector(false);
              sceneCallbacksRef.current.onObservationModeChange('inspect');
              sceneCallbacksRef.current.refreshInspector(targetAlive.id);
            } else {
              setHudTick((t) => (t + 1) % 10000);
            }
          }
        }

        // Gentle radiative thermal relaxation + distance temperature coupling (skip unperturbed equilibrium bodies)
        if (frameCount % 6 === 0 && !laserTargetId) {
          const bodies = bodiesRef.current;
          const stars = bodies.filter((s) => s.kind === 'sun');
          const primaryStar = stars[0];
          const secondaryStar = stars.length > 1 ? stars[1] : undefined;
          for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i];
            if (b.kind === 'sun' || b.kind === 'blackhole' || b.kind === 'rocket') {
              continue;
            }
            if (!b.userPerturbed && Math.abs(b.temperatureC - b.baseTemperatureC) <= 2.5) {
              continue;
            }
            const parent = b.parentId
              ? bodies.find((p) => p.id === b.parentId)
              : undefined;
            const liveMetrics = computeBodyPhysicsMetrics(
              b,
              primaryStar,
              parent,
              auWorldUnitsRef.current,
              state.gravityMultiplier,
              secondaryStar,
            );
            const eqTargetC = liveMetrics.equilibriumTempC + (b.greenhouseK ?? 0);
            if (Math.abs(b.temperatureC - eqTargetC) > 2 && b.temperatureC > b.baseTemperatureC - 30) {
              b.temperatureC += (eqTargetC - b.temperatureC) * 0.025;
            }
          }
        }

        // Trails recording for rockets OR all bodies when showTrails ON
        if (frameCount % 2 === 0) {
          const bodiesForTrail = bodiesRef.current;
          for (let i = 0; i < bodiesForTrail.length; i++) {
            const b = bodiesForTrail[i];
            if (b.kind !== 'rocket' && !b.isIncomingImpactor && !state.showTrails) continue;
            recordTrailPointWithParentCache(
              b,
              bodiesForTrail,
              MAX_TRAIL_POINTS,
              trailPointParentCache,
            );
          }
        }

        if (now - lastSnapshotTimeRef.current >= 400) {
          lastSnapshotTimeRef.current = now;
          historyRef.current.push(
            captureBoresForSnapshot(
              createSnapshot(
                bodiesRef.current,
                particlesRef.current,
                shockwavesRef.current,
                simYearsRef.current,
              ),
            ),
          );
          if (historyRef.current.length > MAX_SNAPSHOTS) {
            historyRef.current.shift();
          }
          historyCursorRef.current = historyRef.current.length - 1;
        }
      }

      // 1b. Consume local single-frame action-event queue once (cleared on rewind so never replayed)
      if (state.isRewinding) {
        pendingActionEventsRef.current.length = 0;
      } else if (pendingActionEventsRef.current.length > 0) {
        const consumedEvents = drainSimActionEventsOnce(pendingActionEventsRef.current);
        for (let eIdx = 0; eIdx < consumedEvents.length; eIdx++) {
          const ev = consumedEvents[eIdx];
          if (ev.type === 'force_impulse') {
            const fpSpec = computeForcePushVisualSpec(ev.powerMult, ev.bodyRadius);
            const particles = particlesRef.current;
            const forceParticleLimit = getParticleHeadroomLimit(2);
            const perpX = -ev.dirZ;
            const perpZ = ev.dirX;
            const wakeSpread = Math.max(0.45, ev.bodyRadius * 0.55);
            for (let w = 0; w < fpSpec.wakeCount && particles.length < forceParticleLimit; w++) {
              const lat = (Math.random() - 0.5) * 2 * wakeSpread;
              const vert = (Math.random() - 0.5) * wakeSpread;
              const trailBack = ev.bodyRadius * (0.6 + Math.random() * 0.5);
              const wakeSpeed = fpSpec.wakeSpeedBase + Math.random() * 2.8 * Math.sqrt(ev.powerMult);
              const p: DebrisParticle = {
                x: ev.x - ev.dirX * trailBack + perpX * lat,
                y: ev.y + vert,
                z: ev.z - ev.dirZ * trailBack + perpZ * lat,
                vx: ev.vx - ev.dirX * wakeSpeed + perpX * (Math.random() - 0.5) * 1.1,
                vy: ev.vy + (Math.random() - 0.5) * 0.7,
                vz: ev.vz - ev.dirZ * wakeSpeed + perpZ * (Math.random() - 0.5) * 1.1,
                size: Math.max(0.42, Math.min(1.15, ev.bodyRadius * 0.28)),
                life: 0.28 + Math.random() * 0.2,
                maxLife: 0.48,
                decayRate: 1.45,
                color: w % 3 === 0 ? fpSpec.sparkHex : w % 3 === 1 ? fpSpec.primaryHex : fpSpec.secondaryHex,
              };
              const wakeProfile: ParticleVisualProfile = w % 3 === 0 ? 'spark' : 'plasma';
              particleVisualMetadataMap.set(
                p,
                getCachedParticleMeta(
                  ev.isUnmappedRocket ? 'unmapped-rocket' : 'physics',
                  wakeProfile,
                  ev.isUnmappedRocket ? undefined : ev.parentId,
                ),
              );
              particles.push(p);
            }
            // Forward momentum-aligned cyan slipstream sparks along applied impulse vector
            for (let s = 0; s < fpSpec.slipstreamCount && particles.length < forceParticleLimit; s++) {
              const lat = (Math.random() - 0.5) * 1.5 * wakeSpread;
              const fwdSpd = fpSpec.wakeSpeedBase * 1.35 + Math.random() * 2.4;
              const sp: DebrisParticle = {
                x: ev.x + ev.dirX * ev.bodyRadius * 0.75 + perpX * lat,
                y: ev.y + (Math.random() - 0.5) * wakeSpread * 0.5,
                z: ev.z + ev.dirZ * ev.bodyRadius * 0.75 + perpZ * lat,
                vx: ev.vx + ev.dirX * fwdSpd,
                vy: ev.vy + (Math.random() - 0.5) * 0.4,
                vz: ev.vz + ev.dirZ * fwdSpd,
                size: Math.max(0.32, Math.min(0.75, ev.bodyRadius * 0.18)),
                life: 0.24 + Math.random() * 0.14,
                maxLife: 0.38,
                decayRate: 1.65,
                color: s % 2 === 0 ? fpSpec.sparkHex : fpSpec.primaryHex,
              };
              particleVisualMetadataMap.set(
                sp,
                getCachedParticleMeta(
                  ev.isUnmappedRocket ? 'unmapped-rocket' : 'physics',
                  'spark',
                  ev.isUnmappedRocket ? undefined : ev.parentId,
                ),
              );
              particles.push(sp);
            }
            const pushBody = bodiesRef.current.find((b) => b.id === ev.bodyId);
            const pushStar = bodiesRef.current.find((b) => b.kind === 'sun');
            tmpBlastEffectCtx.presetId = activePresetRef.current;
            tmpBlastEffectCtx.primaryStar = pushStar;
            tmpBlastEffectCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
            tmpBlastEffectCtx.coordSpace = ev.isUnmappedRocket ? 'unmapped-rocket' : 'physics';
            resolveBlastVisualPosition(ev.x, ev.y, ev.z, tmpBlastEffectCtx, pushBody, tmpBlastResult);
            spawnToolRing({
              x: tmpBlastResult.visX,
              y: tmpBlastResult.visY,
              z: tmpBlastResult.visZ,
              startScale: fpSpec.pulseStartRadius,
              endScale: fpSpec.pulseEndRadius,
              color: fpSpec.primaryHex,
              peakOpacity: 0.78,
              duration: fpSpec.pulseDuration,
              followBodyId: ev.bodyId,
              normal: {x: ev.dirX, y: ev.dirY, z: ev.dirZ},
              priority: 2,
            });
            spawnToolRing({
              x: tmpBlastResult.visX - ev.dirX * fpSpec.pulseStartRadius * 0.5,
              y: tmpBlastResult.visY - ev.dirY * fpSpec.pulseStartRadius * 0.5,
              z: tmpBlastResult.visZ - ev.dirZ * fpSpec.pulseStartRadius * 0.5,
              startScale: fpSpec.pulseStartRadius * 0.8,
              endScale: fpSpec.distortionEndRadius,
              color: fpSpec.secondaryHex,
              peakOpacity: 0.56,
              duration: fpSpec.distortionDuration,
              delaySec: 0.06,
              normal: {x: ev.dirX, y: ev.dirY, z: ev.dirZ},
              priority: 2,
            });
          } else if (ev.type === 'supernova_blast') {
            const starBody = bodiesRef.current.find((b) => b.kind === 'sun');
            triggerVisualBlast(
              ev.x,
              ev.y,
              ev.z,
              ev.radius,
              ev.color,
              ev.intensity,
              {
                coordSpace: 'physics',
                sourceBody: starBody,
                eventKind: 'supernova',
                targetVisualRadius: starBody ? getBodyVisualRadius(starBody) : ev.radius,
                orientationMode: 'ecliptic_plane',
              },
            );
            spawnToolRing({
              x: ev.x,
              y: ev.y,
              z: ev.z,
              startScale: Math.max(2.0, ev.radius * 0.4),
              endScale: Math.max(18, ev.radius * 4.2),
              color: '#e0f2fe',
              peakOpacity: 0.94,
              duration: 0.45,
              priority: 4,
            });
            const seqIdx = selectPooledSlotIndex(
              supernovaSequences,
              (s) => s.active,
              (s) => s.priority,
              (s) => s.age / Math.max(0.1, s.duration),
              4,
            );
            if (seqIdx >= 0) {
              const seq = supernovaSequences[seqIdx];
              seq.active = true;
              seq.priority = 4;
              seq.x = ev.x;
              seq.y = ev.y;
              seq.z = ev.z;
              seq.radius = Math.max(10, ev.radius);
              seq.intensity = ev.intensity;
              seq.color = ev.color;
              seq.age = 0;
              seq.duration = 4.2;
              seq.emittedPlasmaStage = false;
              seq.emittedStage1 = false;
              seq.emittedStage2 = false;
            }
          } else if (ev.type === 'laser_split') {
            const splitBody = bodiesRef.current.find((b) => b.id === ev.bodyId);
            const prevSplitP = particlesRef.current.length;
            const prevSplitS = shockwavesRef.current.length;
            spawnExplosion3D(
              particlesRef.current,
              shockwavesRef.current,
              ev.x,
              ev.y,
              ev.z,
              ev.vx,
              ev.vy,
              ev.vz,
              ev.color,
              Math.max(3.2, ev.radius * 0.95),
              44,
              false,
            );
            const splitParticleMeta: ParticleVisualMetadata = ev.parentId
              ? getCachedParticleMeta('physics', 'ejecta', ev.parentId)
              : PARTICLE_META_PHYSICS_EJECTA;
            const splitShockMeta: ShockwaveVisualMetadata = ev.cutNormal
              ? {
                  coordSpace: 'physics',
                  parentId: ev.parentId,
                  normalX: ev.cutNormal.x,
                  normalY: ev.cutNormal.y,
                  normalZ: ev.cutNormal.z,
                  orientationMode: 'event_plane',
                }
              : {
                  coordSpace: 'physics',
                  parentId: ev.parentId,
                  orientationMode: 'ecliptic_plane',
                };
            markSpawnedParticlesVisualSource(
              particlesRef.current,
              prevSplitP,
              splitParticleMeta,
            );
            markSpawnedShockwavesVisualSource(
              shockwavesRef.current,
              prevSplitS,
              splitShockMeta,
            );
            // Controlled seam dissipation particles along cut plane & separation normal
            const particles = particlesRef.current;
            const seamLimit = getParticleHeadroomLimit(2);
            const cn = ev.cutNormal ?? {x: 1, y: 0, z: 0};
            const refUp = Math.abs(cn.y) < 0.9 ? {x: 0, y: 1, z: 0} : {x: 1, y: 0, z: 0};
            const tAx = refUp.y * cn.z - refUp.z * cn.y;
            const tAy = refUp.z * cn.x - refUp.x * cn.z;
            const tAz = refUp.x * cn.y - refUp.y * cn.x;
            const tALen = Math.max(1e-5, Math.hypot(tAx, tAy, tAz));
            const ux = tAx / tALen;
            const uy = tAy / tALen;
            const uz = tAz / tALen;
            const vxB = cn.y * uz - cn.z * uy;
            const vyB = cn.z * ux - cn.x * uz;
            const vzB = cn.x * uy - cn.y * ux;
            const seamR = Math.max(0.8, ev.radius * 0.85);
            for (let mIdx = 0; mIdx < 18 && particles.length < seamLimit; mIdx++) {
              const ang = (mIdx / 18) * Math.PI * 2;
              const dirPlaneX = Math.cos(ang) * ux + Math.sin(ang) * vxB;
              const dirPlaneY = Math.cos(ang) * uy + Math.sin(ang) * vyB;
              const dirPlaneZ = Math.cos(ang) * uz + Math.sin(ang) * vzB;
              const signN = mIdx % 2 === 0 ? 1 : -1;
              const spd = 2.2 + Math.random() * 2.8;
              const sp: DebrisParticle = {
                x: ev.x + dirPlaneX * seamR * 0.55,
                y: ev.y + dirPlaneY * seamR * 0.55,
                z: ev.z + dirPlaneZ * seamR * 0.55,
                vx: ev.vx + (dirPlaneX * 0.8 + cn.x * signN * 0.45) * spd,
                vy: ev.vy + (dirPlaneY * 0.8 + cn.y * signN * 0.45) * spd,
                vz: ev.vz + (dirPlaneZ * 0.8 + cn.z * signN * 0.45) * spd,
                size: 0.62,
                life: 0.68,
                maxLife: 0.68,
                decayRate: 1.1,
                color: mIdx % 3 === 0 ? '#fff7ed' : ev.color,
              };
              particleVisualMetadataMap.set(
                sp,
                getCachedParticleMeta(
                  'physics',
                  mIdx % 2 === 0 ? 'ejecta' : 'plasma',
                  ev.parentId,
                  '#7c2d12',
                ),
              );
              particles.push(sp);
            }
            triggerVisualBlast(
              ev.x,
              ev.y,
              ev.z,
              Math.max(3.5, ev.radius * 1.25),
              ev.color,
              1.45,
              {
                coordSpace: 'physics',
                sourceBody: splitBody,
                eventKind: 'split',
                targetVisualRadius: splitBody
                  ? getBodyVisualRadius(splitBody)
                  : ev.radius,
                planeNormal: ev.cutNormal,
                orientationMode: ev.cutNormal ? 'event_plane' : 'ecliptic_plane',
              },
            );
          } else if (ev.type === 'laser_shatter') {
            triggerVisualBlast(
              ev.x,
              ev.y,
              ev.z,
              Math.max(2.5, ev.radius * 1.45),
              ev.color,
              1.8,
              {
                coordSpace: ev.isUnmappedRocket ? 'unmapped-rocket' : 'physics',
                eventKind: 'shatter',
                targetVisualRadius: ev.radius,
                laserColor: ev.laserColor,
                planeNormal: ev.cutNormal,
                orientationMode: ev.cutNormal ? 'surface_tangent' : 'ecliptic_plane',
              },
            );
          } else if (ev.type === 'explorer_probe_arrival') {
            const particles = particlesRef.current;
            const probeLimit = getParticleHeadroomLimit(2);
            for (let bIdx = 0; bIdx < 8 && particles.length < probeLimit; bIdx++) {
              const ang = (bIdx / 8) * Math.PI * 2;
              const beacon: DebrisParticle = {
                x: ev.x + Math.cos(ang) * 0.45,
                y: ev.y + ((bIdx % 2) - 0.5) * 0.35,
                z: ev.z + Math.sin(ang) * 0.45,
                vx: Math.cos(ang) * 1.1,
                vy: ((bIdx % 2) - 0.5) * 0.6,
                vz: Math.sin(ang) * 1.1,
                size: 0.48,
                life: 0.45,
                maxLife: 0.45,
                decayRate: 1.4,
                color: bIdx % 2 === 0 ? '#bae6fd' : '#38bdf8',
              };
              particleVisualMetadataMap.set(beacon, PARTICLE_META_ROCKET_SPARK);
              particles.push(beacon);
            }
            spawnToolRing({
              x: ev.x,
              y: ev.y,
              z: ev.z,
              startScale: 0.45,
              endScale: 3.4,
              color: '#38bdf8',
              peakOpacity: 0.72,
              duration: 0.78,
              priority: 2,
            });
            spawnToolRing({
              x: ev.x,
              y: ev.y,
              z: ev.z,
              startScale: 0.35,
              endScale: 2.3,
              color: '#bae6fd',
              peakOpacity: 0.58,
              duration: 0.64,
              delaySec: 0.16,
              priority: 2,
            });
            try {
              spaceAudio.playDestruction('rocket_explorer', ev, camera, 0.7);
            } catch {
              // ignore audio error
            }
            sceneCallbacksRef.current.showToast(
              `${ev.rocketName} tiba di titik pengamatan luar angkasa!`,
            );
            if (!pendingActionRef.current && (state.rocketPanelOpen || state.activeTool !== 'select')) {
              sceneCallbacksRef.current.onAimPanelCollapse(false);
            }
          }
        }
      }

      // 2. Sync Meshes, Trails, Comets, Particles, & Crater Damage Cooling
      orbitGuideGroup.visible = state.showOrbitLines;
      syncHabitableZoneNow();
      const obsVisualTimeMult = resolveObservationTimeMultiplier(
        observationModeRef.current,
      );
      const visualRotDt =
        state.isPlaying && !state.isRewinding
          ? realDt * obsVisualTimeMult
          : 0;
      currentPickTargets = syncVisualsWithBodies(visualRotDt, now * 0.001, realDt);
      if (beltDirty) {
        syncBeltInstancedMeshes();
      }

      // Stage 1 heavy ring build per frame after initial paint
      if (frameCount >= 1) {
        for (const [id, entry] of bodyMeshes.entries()) {
          if (entry.pendingRing && !entry.ringRadialMesh && !entry.ringBundle) {
            const b = bodiesRef.current.find((item) => item.id === id);
            if (b && b.hasRings) {
              attachRingToEntry(entry, b);
            } else {
              entry.pendingRing = false;
            }
            break;
          }
        }
      }

      for (const [id, entry] of bodyMeshes.entries()) {
        const ov = entry.damageOverlay;
        if (!ov) continue;
        if (
          ov.needsGeometryUpdate &&
          entry.baseSpherePos &&
          entry.surfaceMesh &&
          !entry.isSplitMesh &&
          entry.boreVersion === 0
        ) {
          deformPlanetGeometry(entry.baseSpherePos, entry.surfaceMesh.geometry, ov);
          const bodyObj = bodiesRef.current.find((item) => item.id === id);
          if (bodyObj) {
            bodyObj.crackPct = ov.crackPct;
            bodyObj.slicePct = ov.slicePct;
            bodyObj.holeCount = ov.holeCount;
            bodyObj.damagedRegions = [...ov.damagedRegions];
            bodyObj.damageSummaryText = formatPlanetDamageReport(bodyObj.name, ov);
          }
        }
        if (state.isPlaying && !laserTargetId && now - ov.lastCoolTime >= 150) {
          ov.lastCoolTime = now;
          coolPlanetDamage(ov, 0.028);
        }
        if (ov.needsTextureUpload) {
          ov.albedoTex.needsUpdate = true;
          ov.emissiveTex.needsUpdate = true;
          ov.needsTextureUpload = false;
        }
      }

      const sunBody = bodiesRef.current.find((b) => b.kind === 'sun');
      const sx = sunBody ? sunBody.x : 0;
      const sy = sunBody ? sunBody.y : 0;
      const sz = sunBody ? sunBody.z : 0;
      zodiacalDisk.position.set(sx, sy, sz);
      zodiacalDisk.visible = Boolean(sunBody);
      interplanetaryDust.position.set(sx, sy, sz);

      tmpSecondaryCtx.presetId = activePresetRef.current;
      tmpSecondaryCtx.primaryStar = sunBody;
      tmpSecondaryCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      if (isSecondaryRadialVisualMappingActive(tmpSecondaryCtx) && sunBody) {
        orbitGuideGroup.position.set(
          sunBody.x - orbitGuideAnchorX,
          sunBody.y - orbitGuideAnchorY,
          sunBody.z - orbitGuideAnchorZ,
        );
        oortCloudPoints.position.set(
          sunBody.x - oortAnchorX,
          sunBody.y - oortAnchorY,
          sunBody.z - oortAnchorZ,
        );
      } else {
        orbitGuideGroup.position.set(0, 0, 0);
        oortCloudPoints.position.set(0, 0, 0);
      }

      const camDist = camera.position.length();
      oortMat.opacity = THREE.MathUtils.clamp((camDist - 1250) / 1350, 0.015, 0.28);

      const comets = cometsRef.current;
      for (let i = 0; i < comets.length && i < cometVisuals.length; i++) {
        const c = comets[i];
        const vis = cometVisuals[i];
        resolveCometVisualPosition(c, tmpSecondaryCtx, tmpCometVisPos);
        vis.grp.position.set(tmpCometVisPos.x, tmpCometVisPos.y, tmpCometVisPos.z);

        tmpCometAntiSun.set(c.x - sx, c.y - sy, c.z - sz);
        const distToSun = tmpCometAntiSun.length();
        const proximity =
          distToSun < c.tailActivateDist
            ? Math.pow(1 - distToSun / c.tailActivateDist, 1.35)
            : 0;

        if (sunBody && proximity > 0.02) {
          tmpCometAntiSun.normalize();
          vis.tailMesh.visible = true;
          vis.tailMesh.quaternion.setFromUnitVectors(tmpUpAxis, tmpCometAntiSun);
          const tailLen = Math.max(4, c.maxTailLength * proximity);
          const tailWidth = c.radius * (1.2 + proximity * 1.4);
          vis.tailMesh.scale.set(tailWidth, tailLen, tailWidth);
          vis.tailMat.opacity = 0.05 + proximity * 0.28;
          vis.comaMat.opacity = 0.22 + proximity * 0.55;
          vis.comaSprite.scale.setScalar(c.radius * (3.6 + proximity * 4.2));
        } else {
          vis.tailMesh.visible = false;
          vis.comaMat.opacity = 0.16;
          vis.comaSprite.scale.setScalar(c.radius * 3.0);
        }
      }

      tmpEffectRenderCtx.presetId = activePresetRef.current;
      tmpEffectRenderCtx.primaryStar = sunBody;
      tmpEffectRenderCtx.bodyById = tmpBodyById;
      tmpEffectRenderCtx.enableRadialMapping = ENABLE_HYBRID_RADIAL_VISUAL_POSITION;
      const effectRadialActive = isSecondaryRadialVisualMappingActive(tmpEffectRenderCtx);

      const particles = particlesRef.current;
      const pCount = Math.min(particles.length, MAX_PARTICLES);
      const pViewH = Math.max(1, container.clientHeight);
      particleShaderMat.uniforms.uProjectionScale.value =
        (pViewH * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      for (let i = 0; i < pCount; i++) {
        const p = particles[i];
        const pMeta = particleVisualMetadataMap.get(p);
        computeParticleRenderState(p, pMeta, tmpParticleRenderOut);
        if (effectRadialActive) {
          resolveParticleVisualPosition(p, tmpEffectRenderCtx, tmpEffectRenderVisPos);
          particlePositions[i * 3] = tmpEffectRenderVisPos.x;
          particlePositions[i * 3 + 1] = tmpEffectRenderVisPos.y;
          particlePositions[i * 3 + 2] = tmpEffectRenderVisPos.z;
        } else {
          particlePositions[i * 3] = p.x;
          particlePositions[i * 3 + 1] = p.y;
          particlePositions[i * 3 + 2] = p.z;
        }
        particleHotColors[i * 3] = tmpParticleRenderOut.hotR;
        particleHotColors[i * 3 + 1] = tmpParticleRenderOut.hotG;
        particleHotColors[i * 3 + 2] = tmpParticleRenderOut.hotB;
        particleCoolColors[i * 3] = tmpParticleRenderOut.coolR;
        particleCoolColors[i * 3 + 1] = tmpParticleRenderOut.coolG;
        particleCoolColors[i * 3 + 2] = tmpParticleRenderOut.coolB;
        particleSizes[i] = tmpParticleRenderOut.worldSize;
        particleAlphas[i] = tmpParticleRenderOut.opacity;
        particleProfiles[i] = tmpParticleRenderOut.profileCode;
        particleAgeFracs[i] = tmpParticleRenderOut.ageFrac;
      }
      particleGeo.setDrawRange(0, pCount);
      if (pCount > 0) {
        pPosAttr.clearUpdateRanges();
        pPosAttr.addUpdateRange(0, pCount * 3);
        pPosAttr.needsUpdate = true;
        pHotColAttr.clearUpdateRanges();
        pHotColAttr.addUpdateRange(0, pCount * 3);
        pHotColAttr.needsUpdate = true;
        pCoolColAttr.clearUpdateRanges();
        pCoolColAttr.addUpdateRange(0, pCount * 3);
        pCoolColAttr.needsUpdate = true;
        pSizeAttr.clearUpdateRanges();
        pSizeAttr.addUpdateRange(0, pCount);
        pSizeAttr.needsUpdate = true;
        pAlphaAttr.clearUpdateRanges();
        pAlphaAttr.addUpdateRange(0, pCount);
        pAlphaAttr.needsUpdate = true;
        pProfileAttr.clearUpdateRanges();
        pProfileAttr.addUpdateRange(0, pCount);
        pProfileAttr.needsUpdate = true;
        pAgeFracAttr.clearUpdateRanges();
        pAgeFracAttr.addUpdateRange(0, pCount);
        pAgeFracAttr.needsUpdate = true;
      }
      prevRenderedParticleCount = pCount;

      // Update pooled Blast PointLights, Procedural Fireballs, and Bounded Volumetric Space Waves
      for (let i = 0; i < blastLights.length; i++) {
        const slot = blastLights[i];
        if (slot.life > 0) {
          slot.life = Math.max(0, slot.life - realDt);
          const progress = 1 - slot.life / Math.max(0.01, slot.maxLife);
          const easeOut = 1 - Math.pow(1 - progress, 2.2);
          slot.light.distance = slot.startDist + (slot.maxDist - slot.startDist) * easeOut;
          const fade = 1 - progress;
          slot.light.intensity = slot.peakIntensity * fade * fade;
        } else {
          slot.light.intensity = 0;
        }
      }

      const nowSecBlast = now * 0.001;
      for (let i = 0; i < fireballPool.length; i++) {
        const fb = fireballPool[i];
        if (!fb.active) continue;
        fb.age += realDt;
        const p = fb.age / Math.max(0.05, fb.duration);
        if (p >= 1) {
          fb.active = false;
          fb.grp.visible = false;
          fb.coreMat.uniforms.uOpacity.value = 0;
          fb.shellMat.uniforms.uOpacity.value = 0;
        } else {
          const easeOut = 1 - Math.pow(1 - p, 2.6);
          const curScale = Math.max(0.45, fb.maxRadius * (0.2 + easeOut * 0.8));
          fb.grp.scale.set(curScale, curScale, curScale * fb.aspectZ);
          fb.coreMesh.scale.setScalar(0.54 * (1 - p * 0.38));
          fb.coreMat.uniforms.uTime.value = nowSecBlast;
          fb.coreMat.uniforms.uAge.value = p;
          fb.coreMat.uniforms.uOpacity.value = Math.max(0, Math.pow(1 - p, 2.1));
          fb.shellMat.uniforms.uTime.value = nowSecBlast;
          fb.shellMat.uniforms.uAge.value = p;
          fb.shellMat.uniforms.uOpacity.value = Math.max(0, Math.pow(1 - p, 1.15) * 0.92);
        }
      }

      for (let i = 0; i < spaceBlastWaves.length; i++) {
        const sw = spaceBlastWaves[i];
        if (!sw.active) continue;
        sw.age += realDt;
        const p = sw.age / Math.max(0.1, sw.duration);
        if (p >= 1) {
          sw.active = false;
          sw.grp.visible = false;
          sw.shellMat.uniforms.uOpacity.value = 0;
          sw.haloMat.opacity = 0;
          continue;
        }
        const easeOut = 1 - Math.pow(1 - p, 1.85);
        sw.currentRadius = sw.startRadius + (sw.maxRadius - sw.startRadius) * easeOut;

        sw.shellMesh.scale.setScalar(sw.currentRadius);
        sw.shellMat.uniforms.uTime.value = nowSecBlast;
        sw.shellMat.uniforms.uOpacity.value = Math.max(0, Math.pow(1 - p, 1.65) * 0.56);

        sw.haloMesh.scale.setScalar(sw.currentRadius * 1.04);
        sw.haloMat.opacity = Math.max(0, Math.pow(1 - p, 1.55) * 0.54);

        // Diffusing cosmic smoke/dust mist widening and dimming gradually
        const mistFade = Math.max(0, Math.pow(1 - p, 1.4) * 0.4);
        const mistGrowth = Math.max(2.0, sw.maxRadius * 0.032) * (0.65 + easeOut * 2.2);
        for (let m = 0; m < sw.mistSprites.length; m++) {
          const ms = sw.mistSprites[m];
          const rM = sw.currentRadius * (0.38 + ms.speedMul * 0.58);
          ms.sprite.position.set(ms.dirX * rM, ms.dirY * rM, ms.dirZ * rM);
          ms.sprite.scale.setScalar(mistGrowth * (0.75 + (m % 4) * 0.22));
          ms.mat.opacity = mistFade;
        }
      }

      for (let i = 0; i < toolRingPool.length; i++) {
        const tr = toolRingPool[i];
        if (!tr.active) continue;
        if (tr.delaySec > 0) {
          tr.delaySec -= realDt;
          if (tr.delaySec > 0) continue;
          tr.mesh.visible = true;
        }
        tr.age += realDt;
        const p = tr.age / Math.max(0.05, tr.duration);
        if (p >= 1) {
          tr.active = false;
          tr.mesh.visible = false;
          tr.followBodyId = undefined;
          tr.mat.opacity = 0;
          continue;
        }
        if (tr.followBodyId) {
          const followMesh = bodyMeshes.get(tr.followBodyId);
          if (followMesh) {
            tr.mesh.position.copy(followMesh.root.position);
          }
        }
        const easeOut = 1 - Math.pow(1 - p, 2.0);
        const curScale = tr.startScale + (tr.endScale - tr.startScale) * easeOut;
        tr.mesh.scale.setScalar(Math.max(0.1, curScale));
        tr.mat.opacity = Math.max(0, tr.peakOpacity * Math.pow(1 - p, 1.55));
      }

      for (let i = 0; i < supernovaSequences.length; i++) {
        const seq = supernovaSequences[i];
        if (!seq.active) continue;
        seq.age += realDt;
        const stage = computeSupernovaStageState(seq.age, seq.duration);
        if (stage.phase === 'complete') {
          seq.active = false;
          continue;
        }
        const particles = particlesRef.current;
        const snParticleLimit = getParticleHeadroomLimit(4);
        if (stage.phase === 'plasma_expansion' && !seq.emittedPlasmaStage) {
          seq.emittedPlasmaStage = true;
          for (let pIdx = 0; pIdx < 16 && particles.length < snParticleLimit; pIdx++) {
            const theta = (pIdx / 16) * Math.PI * 2;
            const elev = ((pIdx % 3) - 1) * 0.22;
            const cosE = Math.cos(elev);
            const spd = 28 + (pIdx % 4) * 5;
            const pp: DebrisParticle = {
              x: seq.x + Math.cos(theta) * cosE * seq.radius * 0.28,
              y: seq.y + Math.sin(elev) * seq.radius * 0.28,
              z: seq.z + Math.sin(theta) * cosE * seq.radius * 0.28,
              vx: Math.cos(theta) * cosE * spd,
              vy: Math.sin(elev) * spd,
              vz: Math.sin(theta) * cosE * spd,
              size: 1.7,
              life: 1.45,
              maxLife: 1.45,
              decayRate: 0.65,
              color: pIdx % 2 === 0 ? '#fef08a' : '#7dd3fc',
            };
            particleVisualMetadataMap.set(
              pp,
              getCachedParticleMeta('visual', 'plasma', undefined, '#fb923c'),
            );
            particles.push(pp);
          }
          spawnToolRing({
            x: seq.x,
            y: seq.y,
            z: seq.z,
            startScale: Math.max(3, seq.radius * 0.55),
            endScale: Math.max(36, seq.radius * 6.2),
            color: '#fef08a',
            peakOpacity: 0.84,
            duration: 0.72,
            normal: {x: -0.1, y: 0.98, z: 0.14},
            priority: 4,
          });
        }
        if (stage.filamentBurstIndex >= 1 && !seq.emittedStage1) {
          seq.emittedStage1 = true;
          const phase = i * 1.1;
          for (let f = 0; f < 26 && particles.length < snParticleLimit; f++) {
            const theta = (f / 26) * Math.PI * 2;
            const elev = ((f % 5) - 2) * 0.26;
            const filamentMod = 1 + 0.35 * Math.sin(3 * theta + phase);
            const spd = (24 + Math.random() * 14) * filamentMod;
            const cosE = Math.cos(elev);
            const ep: DebrisParticle = {
              x: seq.x + Math.cos(theta) * cosE * seq.radius * 0.45,
              y: seq.y + Math.sin(elev) * seq.radius * 0.45,
              z: seq.z + Math.sin(theta) * cosE * seq.radius * 0.45,
              vx: Math.cos(theta) * cosE * spd,
              vy: Math.sin(elev) * spd,
              vz: Math.sin(theta) * cosE * spd,
              size: 1.55,
              life: 2.35,
              maxLife: 2.35,
              decayRate: 0.42,
              color: f % 3 === 0 ? '#fffbeb' : f % 3 === 1 ? '#fb923c' : '#e879f9',
            };
            particleVisualMetadataMap.set(
              ep,
              f % 2 === 0
                ? PARTICLE_META_VISUAL_EJECTA
                : getCachedParticleMeta('visual', 'plasma', undefined, '#9d174d'),
            );
            particles.push(ep);
          }
          spawnToolRing({
            x: seq.x,
            y: seq.y,
            z: seq.z,
            startScale: Math.max(4, seq.radius * 0.9),
            endScale: Math.max(55, seq.radius * 9.5),
            color: '#38bdf8',
            peakOpacity: 0.72,
            duration: 1.35,
            normal: {x: 0.16, y: 0.95, z: -0.24},
            priority: 4,
          });
        }
        if (stage.filamentBurstIndex >= 2 && !seq.emittedStage2) {
          seq.emittedStage2 = true;
          const phase = i * 1.1 + 0.8;
          for (let f = 0; f < 22 && particles.length < snParticleLimit; f++) {
            const theta = (f / 22) * Math.PI * 2 + 0.15;
            const elev = ((f % 7) - 3) * 0.22;
            const filamentMod = 1 + 0.35 * Math.sin(3 * theta + phase);
            const spd = (18 + Math.random() * 12) * filamentMod;
            const cosE = Math.cos(elev);
            const ep: DebrisParticle = {
              x: seq.x + Math.cos(theta) * cosE * seq.radius * 0.85,
              y: seq.y + Math.sin(elev) * seq.radius * 0.85,
              z: seq.z + Math.sin(theta) * cosE * seq.radius * 0.85,
              vx: Math.cos(theta) * cosE * spd,
              vy: Math.sin(elev) * spd,
              vz: Math.sin(theta) * cosE * spd,
              size: 1.85,
              life: 2.85,
              maxLife: 2.85,
              decayRate: 0.34,
              color: f % 2 === 0 ? '#f472b6' : '#c084fc',
            };
            particleVisualMetadataMap.set(
              ep,
              getCachedParticleMeta('visual', 'ejecta', undefined, '#9d174d'),
            );
            particles.push(ep);
          }
          spawnToolRing({
            x: seq.x,
            y: seq.y,
            z: seq.z,
            startScale: Math.max(8, seq.radius * 1.6),
            endScale: Math.max(95, seq.radius * 14.5),
            color: '#f472b6',
            peakOpacity: 0.56,
            duration: 2.4,
            normal: {x: -0.22, y: 0.94, z: 0.25},
            priority: 4,
          });
        }
      }

      const shockwaves = shockwavesRef.current;
      const swDrawCount = computeShockwaveDrawCount(shockwaves.length);
      while (shockwaveMeshes.length < swDrawCount) {
        const mat = new THREE.MeshBasicMaterial({
          color: '#fde047',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(shockwaveGeo, mat);
        shockwaveGroup.add(mesh);
        shockwaveMeshes.push(mesh);
        disposables.push(mat);
      }
      for (let i = 0; i < shockwaveMeshes.length; i++) {
        const mesh = shockwaveMeshes[i];
        if (i < swDrawCount) {
          const sw = shockwaves[i];
          mesh.visible = true;
          if (effectRadialActive) {
            resolveShockwaveVisualPosition(sw, tmpEffectRenderCtx, tmpEffectRenderVisPos);
            mesh.position.set(
              tmpEffectRenderVisPos.x,
              tmpEffectRenderVisPos.y,
              tmpEffectRenderVisPos.z,
            );
          } else {
            mesh.position.set(sw.x, sw.y, sw.z);
          }
          mesh.scale.setScalar(sw.radius);
          resolveShockwavePlaneNormal(
            sw,
            shockwaveVisualMetadataMap.get(sw),
            i,
            tmpSwNormalPt,
          );
          tmpSwNormal.set(tmpSwNormalPt.x, tmpSwNormalPt.y, tmpSwNormalPt.z);
          mesh.quaternion.setFromUnitVectors(tmpSwZAxis, tmpSwNormal);
          const m = mesh.material as THREE.MeshBasicMaterial;
          m.color.set(sw.color);
          m.opacity = Math.max(0, sw.alpha);
        } else {
          mesh.visible = false;
        }
      }

      // Smooth camera frustum framing (shifts target into open space beside right-side panel or above portrait bottom sheet)
      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      const panelInsets = getPanelInsets(cw, ch);
      const targetViewShiftX = panelInsets.rightPx * 0.5;
      const targetViewShiftY = -panelInsets.bottomPx * 0.5;
      if (
        Math.abs(targetViewShiftX - currentViewShiftX) > 0.15 ||
        Math.abs(targetViewShiftY - currentViewShiftY) > 0.15 ||
        Math.abs(currentViewShiftX) > 0.15 ||
        Math.abs(currentViewShiftY) > 0.15
      ) {
        currentViewShiftX = THREE.MathUtils.damp(
          currentViewShiftX,
          targetViewShiftX,
          8.5,
          realDt,
        );
        currentViewShiftY = THREE.MathUtils.damp(
          currentViewShiftY,
          targetViewShiftY,
          8.5,
          realDt,
        );
        if (Math.abs(targetViewShiftX - currentViewShiftX) < 0.2) {
          currentViewShiftX = targetViewShiftX;
        }
        if (Math.abs(targetViewShiftY - currentViewShiftY) < 0.2) {
          currentViewShiftY = targetViewShiftY;
        }
        if (Math.abs(currentViewShiftX) > 0.15 || Math.abs(currentViewShiftY) > 0.15) {
          camera.setViewOffset(cw, ch, currentViewShiftX, currentViewShiftY, cw, ch);
        } else {
          currentViewShiftX = 0;
          currentViewShiftY = 0;
          camera.clearViewOffset();
        }
        camera.updateProjectionMatrix();
      }

      // Entry glide (Galaxy -> Earth-Following, Sun-Locked Pose, or preset overview fallback)
      if (entryGlideActive) {
        if (activePresetRef.current === 'solar') {
          entryGlideElapsed += realDt;
          const u = Math.min(1, entryGlideElapsed / ENTRY_GLIDE_DURATION);
          const ease = 1 - Math.pow(1 - u, 3);
          const pose = computeBalancedEarthFirstPose();
          controls.target.lerpVectors(entryGlideStartTarget, pose.target, ease);
          camera.position.lerpVectors(entryGlideStartPos, pose.position, ease);
          if (u >= 1) {
            camera.position.copy(pose.position);
            controls.target.copy(pose.target);
            entryGlideActive = false;
            softEarthAnchorActiveRef.current = Boolean(pose.earthPos);
          }
        } else {
          const dampAlpha = 1 - Math.exp(-2.8 * realDt);
          const fallbackPos = createPresetScenario(activePresetRef.current).initialCamPos;
          tmpTargetVec.set(fallbackPos[0], fallbackPos[1], fallbackPos[2]);
          controls.target.lerp(camCenterDesiredTarget.set(0, 0, 0), dampAlpha);
          camera.position.lerp(tmpTargetVec, dampAlpha);
          if (camera.position.distanceTo(tmpTargetVec) < 3.0) {
            camera.position.copy(tmpTargetVec);
            controls.target.set(0, 0, 0);
            entryGlideActive = false;
          }
        }
      }

      // Surface View OR Smooth Focus Flight OR Center/Earth-First/Overview Flight OR Orbit Follow OR Soft Initial Earth Anchor
      if (surfaceViewIdRef.current) {
        camFlightActive = false;
        const body = bodiesRef.current.find((b) => b.id === surfaceViewIdRef.current);
        if (body) {
          entryGlideActive = false;
          releaseSoftEarthAnchor();
          syncCamBodyCtx(Boolean(body.parentId));
          resolveSurfaceViewVisualAnchors(
            body,
            sunBody,
            tmpCamBodyPosCtx,
            tmpCamTargetVisPos,
            tmpCamSunVisPos,
          );
          const surfVisR = getBodyVisualRadius(body, body.radius * 1.16 + 0.65);
          const surfHeight = surfVisR * 1.16 + 0.65;
          const dirToStarX = sunBody
            ? tmpCamSunVisPos.x - tmpCamTargetVisPos.x
            : -tmpCamTargetVisPos.x;
          const dirToStarZ = sunBody
            ? tmpCamSunVisPos.z - tmpCamTargetVisPos.z
            : -tmpCamTargetVisPos.z;
          const dLen = Math.max(1, Math.hypot(dirToStarX, dirToStarZ));
          const ux = dirToStarX / dLen;
          const uz = dirToStarZ / dLen;
          camera.position.set(
            tmpCamTargetVisPos.x - ux * surfHeight * 0.25,
            tmpCamTargetVisPos.y + surfHeight,
            tmpCamTargetVisPos.z - uz * surfHeight * 0.25,
          );
          controls.target.set(
            tmpCamTargetVisPos.x + ux * (surfVisR * 8 + 45),
            tmpCamTargetVisPos.y + surfVisR * 0.35,
            tmpCamTargetVisPos.z + uz * (surfVisR * 8 + 45),
          );
        }
      } else if (camFlightActive && camFlightBodyId) {
        const target =
          bodiesRef.current.find((b) => b.id === camFlightBodyId) ??
          cometsRef.current.find((c) => c.id === camFlightBodyId);
        if (!target) {
          camFlightActive = false;
          camFlightBodyId = null;
        } else {
          entryGlideActive = false;
          releaseSoftEarthAnchor();
          const flightSunBody = syncCamBodyCtx('kind' in target && Boolean(target.parentId));
          resolveCameraFollowTargetVisualPosition(
            target,
            tmpCamBodyPosCtx,
            tmpCamTargetVisPos,
          );
          const dampAlpha = 1 - Math.exp(-6.8 * realDt);
          const isBody = 'kind' in target;
          const visR = isBody ? getBodyVisualRadius(target) : target.radius;

          if (observationModeRef.current === 'follow_wide') {
            if (flightSunBody) {
              resolveCameraFollowTargetVisualPosition(
                flightSunBody,
                tmpCamBodyPosCtx,
                tmpCamSunVisPos,
              );
            } else {
              tmpCamSunVisPos.x = 0;
              tmpCamSunVisPos.y = 0;
              tmpCamSunVisPos.z = 0;
            }
            const inspectDist = isBody
              ? computeFramedDistance(target)
              : Math.max(8, Math.min(36, target.radius * 9));
            const widePose = computeWideFollowObservationPose({
              bodyPos: tmpCamTargetVisPos,
              sunPos: tmpCamSunVisPos,
              bodyVisualRadius: visR,
              hasRings: isBody ? Boolean(target.hasRings) : false,
              isSunTarget: isBody && target.kind === 'sun',
              inspectDistance: inspectDist,
              aspect: camera.aspect,
              zoomScale: 1.0,
            });
            tmpDesiredLookTarget.set(
              widePose.target.x,
              widePose.target.y,
              widePose.target.z,
            );
            tmpDesiredCamPos.set(
              widePose.position.x,
              widePose.position.y,
              widePose.position.z,
            );
            applyFollowOrbitControlsPolicy(visR, widePose.distance);

            tmpTargetVec.copy(tmpDesiredCamPos).sub(tmpDesiredLookTarget);
            const desiredDist = Math.max(controls.minDistance, tmpTargetVec.length());
            if (desiredDist > 1e-4) {
              tmpTargetVec.divideScalar(desiredDist);
            } else {
              tmpTargetVec.set(0, 0.3, 0.95).normalize();
            }
            tmpOffset.copy(camera.position).sub(controls.target);
            const curDist = Math.max(1e-4, tmpOffset.length());
            tmpOffset.divideScalar(curDist);
            if (tmpOffset.dot(tmpTargetVec) < -0.985) {
              tmpOffset.x += tmpTargetVec.z * 0.08 + 0.02;
              tmpOffset.z -= tmpTargetVec.x * 0.08;
              tmpOffset.normalize();
            }
            tmpOffset.lerp(tmpTargetVec, dampAlpha);
            if (tmpOffset.lengthSq() < 1e-6) {
              tmpOffset.copy(tmpTargetVec);
            } else {
              tmpOffset.normalize();
            }
            const nextDist = THREE.MathUtils.lerp(curDist, desiredDist, dampAlpha);
            controls.target.lerp(tmpDesiredLookTarget, dampAlpha);
            camera.position.copy(controls.target).addScaledVector(tmpOffset, nextDist);

            lastFollowBodyId = target.id;
            lastFollowBodyPos.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );

            if (
              controls.target.distanceTo(tmpDesiredLookTarget) <
                Math.max(0.15, widePose.distance * 0.01) &&
              camera.position.distanceTo(tmpDesiredCamPos) <
                Math.max(0.25, widePose.distance * 0.018)
            ) {
              controls.target.copy(tmpDesiredLookTarget);
              camera.position.copy(tmpDesiredCamPos);
              camFlightActive = false;
              camFlightBodyId = null;
            }
          } else {
            applyFollowOrbitControlsPolicy(visR, camFlightDist);
            tmpTargetVec.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
            controls.target.lerp(tmpTargetVec, dampAlpha);

            tmpDesiredCamPos
              .copy(camFlightUnitDir)
              .multiplyScalar(camFlightDist)
              .add(tmpTargetVec);
            camera.position.lerp(tmpDesiredCamPos, dampAlpha);

            lastFollowBodyId = target.id;
            lastFollowBodyPos.copy(tmpTargetVec);

            if (
              controls.target.distanceTo(tmpTargetVec) < Math.max(0.08, camFlightDist * 0.008) &&
              camera.position.distanceTo(tmpDesiredCamPos) < Math.max(0.16, camFlightDist * 0.015)
            ) {
              controls.target.copy(tmpTargetVec);
              camera.position.copy(tmpDesiredCamPos);
              camFlightActive = false;
              camFlightBodyId = null;
            }
          }
        }
      } else if (camCenterFlightActive) {
        entryGlideActive = false;
        camCenterFlightElapsed += realDt;
        const u = Math.min(1, camCenterFlightElapsed / CAM_CENTER_FLIGHT_DURATION);
        const ease = 1 - Math.pow(1 - u, 3);
        if (camCenterFlightMode === 'earth-first' && activePresetRef.current === 'solar') {
          const pose = computeBalancedEarthFirstPose();
          camCenterDesiredPos.copy(pose.position);
          camCenterDesiredTarget.copy(pose.target);
        } else if (camCenterFlightMode === 'overview') {
          const pose = computeSystemOverviewPose();
          camCenterDesiredPos.copy(pose.position);
          camCenterDesiredTarget.copy(pose.target);
        }
        controls.target.lerpVectors(camCenterStartTarget, camCenterDesiredTarget, ease);
        camera.position.lerpVectors(camCenterStartPos, camCenterDesiredPos, ease);
        if (u >= 1) {
          controls.target.copy(camCenterDesiredTarget);
          camera.position.copy(camCenterDesiredPos);
          camCenterFlightActive = false;
          if (camCenterFlightMode === 'earth-first' && activePresetRef.current === 'solar') {
            softEarthAnchorActiveRef.current = Boolean(
              bodiesRef.current.find((b) => b.id === 'earth'),
            );
          }
          camCenterFlightMode = 'static';
        }
      } else if (cameraFollowIdRef.current) {
        releaseSoftEarthAnchor();
        const target =
          bodiesRef.current.find((b) => b.id === cameraFollowIdRef.current) ??
          cometsRef.current.find((c) => c.id === cameraFollowIdRef.current);
        if (target) {
          entryGlideActive = false;
          const isBody = 'kind' in target;
          syncCamBodyCtx(isBody && Boolean(target.parentId));
          resolveCameraFollowTargetVisualPosition(
            target,
            tmpCamBodyPosCtx,
            tmpCamTargetVisPos,
          );
          const followVisR = isBody ? getBodyVisualRadius(target) : target.radius;
          applyFollowOrbitControlsPolicy(
            followVisR,
            Math.max(24, camera.position.distanceTo(controls.target)),
          );
          if (lastFollowBodyId !== target.id) {
            lastFollowBodyId = target.id;
            lastFollowBodyPos.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
          } else {
            tmpOffset.set(
              tmpCamTargetVisPos.x - lastFollowBodyPos.x,
              tmpCamTargetVisPos.y - lastFollowBodyPos.y,
              tmpCamTargetVisPos.z - lastFollowBodyPos.z,
            );
            camera.position.add(tmpOffset);
            lastFollowBodyPos.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y,
              tmpCamTargetVisPos.z,
            );
          }
          // Pin OrbitControls.target squarely onto the followed body's visual center in both inspect & follow_wide
          controls.target.set(
            tmpCamTargetVisPos.x,
            tmpCamTargetVisPos.y,
            tmpCamTargetVisPos.z,
          );
        } else {
          cameraFollowIdRef.current = null;
          lastFollowBodyId = null;
          syncControlsForMode();
          sceneCallbacksRef.current.onFollowChange(null);
          sceneCallbacksRef.current.onObservationModeChange('overview');
        }
      } else {
        lastFollowBodyId = null;
        syncControlsForMode();
        // Soft Earth-Following, Sun-Locked Anchor: follows Earth's orbit & locks look target onto live Sun until user camera interaction
        if (
          softEarthAnchorActiveRef.current &&
          !entryGlideActive &&
          activePresetRef.current === 'solar'
        ) {
          const earthBody = bodiesRef.current.find((b) => b.id === 'earth');
          if (earthBody) {
            const lockPose = computeBalancedEarthFirstPose();
            camera.position.copy(lockPose.position);
            controls.target.copy(lockPose.target);
          } else {
            releaseSoftEarthAnchor();
          }
        }
      }

      if (shakeIntensityRef.current > 0.02) {
        const s = shakeIntensityRef.current;
        worldGroup.position.set(
          (Math.random() - 0.5) * s * 2.2,
          (Math.random() - 0.5) * s * 2.2,
          (Math.random() - 0.5) * s * 2.2,
        );
        shakeIntensityRef.current *= 0.88;
      } else {
        shakeIntensityRef.current = 0;
        worldGroup.position.set(0, 0, 0);
      }

      // Live Tap-to-Target Aiming Line & Small Crosshair Reticle for Rocket AND Collide
      const hasFlyingRocket = bodiesRef.current.some(
        (b) => b.kind === 'rocket' && !b.parentId,
      );
      if (state.hudVisible && state.rocketPanelOpen) {
        const aimBody = aimHoverBodyId
          ? bodiesRef.current.find((b) => b.id === aimHoverBodyId && b.kind !== 'rocket')
          : undefined;
        const selBody = state.selectedId
          ? bodiesRef.current.find((b) => b.id === state.selectedId && b.kind !== 'rocket')
          : undefined;

        if (hasAimHover && !aimMarkerDismissedRef.current && !hasFlyingRocket) {
          const tgtPt = tmpAimTarget.copy(aimHoverWorld);
          const aimVisR = aimBody ? getBodyVisualRadius(aimBody) : 2;
          const edgeOri = threeApiRef.current!.getScreenEdgeLaunchOrigin(
            {x: tgtPt.x, y: tgtPt.y, z: tgtPt.z},
            aimVisR,
          );
          const segs = 20;
          for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            predPositions[i * 3] = edgeOri.x + (tgtPt.x - edgeOri.x) * t;
            predPositions[i * 3 + 1] = edgeOri.y + (tgtPt.y - edgeOri.y) * t;
            predPositions[i * 3 + 2] = edgeOri.z + (tgtPt.z - edgeOri.z) * t;
          }
          predGeo.setDrawRange(0, segs + 1);
          (predGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          predictionLine.computeLineDistances();
          const retColor =
            state.rocketVariant === 'nuclear'
              ? '#facc15'
              : state.rocketVariant === 'small_destroyer'
                ? '#fb923c'
                : '#38bdf8';
          predMat.color.set(retColor);
          predictionLine.visible = true;

          aimReticleGroup.visible = true;
          aimReticleGroup.position.copy(tgtPt);
          const dAimCam = Math.max(4, camera.position.distanceTo(tgtPt));
          const maxRetR = aimBody ? Math.max(0.28, aimVisR * 0.14) : 0.68;
          const reticleScale = Math.min(maxRetR, Math.max(0.20, dAimCam * 0.0085));
          aimReticleGroup.scale.setScalar(reticleScale);
          aimReticleGroup.lookAt(camera.position);
          aimDotMat.color.set(retColor);
          aimRingMat.color.set(retColor);
        } else {
          predictionLine.visible = false;
          aimReticleGroup.visible = false;
        }

        if (frameCount % 6 === 0) {
          setPredictedImpactName(
            aimBody?.name ?? (hasAimHover ? 'Titik Sasaran 3D' : selBody?.name ?? null),
          );
        }
      } else if (state.hudVisible && state.activeTool === 'collide') {
        const actorId = state.collideFirstId ?? state.selectedId;
        const actorBody = actorId
          ? bodiesRef.current.find((b) => b.id === actorId && b.kind !== 'rocket')
          : undefined;
        const aimBody = aimHoverBodyId
          ? bodiesRef.current.find((b) => b.id === aimHoverBodyId && b.kind !== 'rocket')
          : undefined;

        const aimVisR = aimBody ? getBodyVisualRadius(aimBody) : 2;
        if (state.collideSubMode === 'manual' && actorBody && hasAimHover) {
          const actorVisPos = getBodyVisualCenterForInteraction(
            actorBody,
            tmpInteractionVisPt,
          );
          const tgtPt = aimBody
            ? (() => {
                const aimEntry = bodyMeshes.get(aimBody.id);
                if (aimEntry) {
                  return tmpAimTarget.copy(aimEntry.root.position);
                }
                syncInteractionCtx('visual');
                const pt = resolveBodyVisualPosition(
                  aimBody,
                  tmpInteractionBodyCtx,
                  tmpInteractionPhysPt,
                );
                return tmpAimTarget.set(pt.x, pt.y, pt.z);
              })()
            : tmpAimTarget.copy(aimHoverWorld);
          const segs = 20;
          for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            predPositions[i * 3] = actorVisPos.x + (tgtPt.x - actorVisPos.x) * t;
            predPositions[i * 3 + 1] = actorVisPos.y + (tgtPt.y - actorVisPos.y) * t;
            predPositions[i * 3 + 2] = actorVisPos.z + (tgtPt.z - actorVisPos.z) * t;
          }
          predGeo.setDrawRange(0, segs + 1);
          (predGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          predictionLine.computeLineDistances();
          predMat.color.set('#f59e0b');
          predictionLine.visible = true;
          aimReticleGroup.visible = true;
          aimReticleGroup.position.copy(tgtPt);
          const dAimCam = Math.max(4, camera.position.distanceTo(tgtPt));
          aimReticleGroup.scale.setScalar(
            Math.min(aimBody ? aimVisR * 0.22 : 1.0, Math.max(0.32, dAimCam * 0.01)),
          );
          aimReticleGroup.lookAt(camera.position);
          aimDotMat.color.set('#f59e0b');
          aimRingMat.color.set('#f59e0b');
        } else if (hasAimHover) {
          const tgtPt = tmpAimTarget.copy(aimHoverWorld);
          const edgeOri = threeApiRef.current!.getScreenEdgeLaunchOrigin(
            {x: tgtPt.x, y: tgtPt.y, z: tgtPt.z},
            aimVisR,
          );
          const segs = 20;
          for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            predPositions[i * 3] = edgeOri.x + (tgtPt.x - edgeOri.x) * t;
            predPositions[i * 3 + 1] = edgeOri.y + (tgtPt.y - edgeOri.y) * t;
            predPositions[i * 3 + 2] = edgeOri.z + (tgtPt.z - edgeOri.z) * t;
          }
          predGeo.setDrawRange(0, segs + 1);
          (predGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          predictionLine.computeLineDistances();
          predMat.color.set('#f59e0b');
          predictionLine.visible = true;
          aimReticleGroup.visible = true;
          aimReticleGroup.position.copy(tgtPt);
          const dAimCam = Math.max(4, camera.position.distanceTo(tgtPt));
          aimReticleGroup.scale.setScalar(
            Math.min(aimBody ? Math.max(0.28, aimVisR * 0.16) : 0.72, Math.max(0.22, dAimCam * 0.009)),
          );
          aimReticleGroup.lookAt(camera.position);
          aimDotMat.color.set('#f59e0b');
          aimRingMat.color.set('#f59e0b');
        } else {
          predictionLine.visible = false;
          aimReticleGroup.visible = false;
        }
      } else if (
        state.hudVisible &&
        (state.activeTool === 'laser' ||
          state.activeTool === 'explode' ||
          state.activeTool === 'force') &&
        hasAimHover &&
        !laserActive
      ) {
        const aimBody = aimHoverBodyId
          ? bodiesRef.current.find((b) => b.id === aimHoverBodyId && b.kind !== 'rocket')
          : undefined;
        const aimVisR = aimBody ? getBodyVisualRadius(aimBody) : 2;
        const tgtPt = tmpAimTarget.copy(aimHoverWorld);
        const edgeOri = threeApiRef.current!.getScreenEdgeLaunchOrigin(
          {x: tgtPt.x, y: tgtPt.y, z: tgtPt.z},
          aimVisR,
        );
        const segs = 20;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          predPositions[i * 3] = edgeOri.x + (tgtPt.x - edgeOri.x) * t;
          predPositions[i * 3 + 1] = edgeOri.y + (tgtPt.y - edgeOri.y) * t;
          predPositions[i * 3 + 2] = edgeOri.z + (tgtPt.z - edgeOri.z) * t;
        }
        predGeo.setDrawRange(0, segs + 1);
        (predGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        predictionLine.computeLineDistances();
        const aimCol =
          state.activeTool === 'laser'
            ? state.laserColor === 'blue'
              ? '#38bdf8'
              : '#ef4444'
            : state.activeTool === 'explode'
              ? '#fb923c'
              : '#a855f7';
        predMat.color.set(aimCol);
        predictionLine.visible = state.activeTool === 'laser' || state.activeTool === 'explode';
        aimReticleGroup.visible = true;
        aimReticleGroup.position.copy(tgtPt);
        const dAimCam = Math.max(4, camera.position.distanceTo(tgtPt));
        aimReticleGroup.scale.setScalar(
          Math.min(aimBody ? Math.max(0.28, aimVisR * 0.14) : 0.72, Math.max(0.20, dAimCam * 0.0085)),
        );
        aimReticleGroup.lookAt(camera.position);
        aimDotMat.color.set(aimCol);
        aimRingMat.color.set(aimCol);
      } else {
        predictionLine.visible = false;
        aimReticleGroup.visible = false;
      }

      // Screen-space projected Name Labels (ONLY shown on wide system overview, hidden automatically in planet focus / close zoom)
      const labelsRoot = labelsLayerRef.current;
      if (labelsRoot) {
        const camToTargetDist = camera.position.distanceTo(controls.target);
        const showWideLabels =
          state.hudVisible &&
          state.showLabels &&
          cameraFollowIdRef.current === null &&
          surfaceViewIdRef.current === null &&
          camToTargetDist >= 1120;

        if (!showWideLabels) {
          labelsRoot.style.display = 'none';
        } else {
          labelsRoot.style.display = 'block';
          const vw = renderer.domElement.clientWidth;
          const vh = renderer.domElement.clientHeight;
          const bodies = bodiesRef.current;
          for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i];
            if (b.kind === 'asteroid') continue;
            let el = labelDomMap.get(b.id);
            if (!el) {
              el = document.createElement('div');
              el.className =
                'absolute top-0 left-0 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-[#070b1a]/82 px-1.5 py-0.5 text-[10px] font-semibold tracking-tight text-slate-100 ring-1 ring-white/15';
              el.textContent = b.name;
              labelsRoot.appendChild(el);
              labelDomMap.set(b.id, el);
            }
            if (el.textContent !== b.name) el.textContent = b.name;
            tmpLabelCamPos.x = camera.position.x;
            tmpLabelCamPos.y = camera.position.y;
            tmpLabelCamPos.z = camera.position.z;
            const labelEntry = bodyMeshes.get(b.id);
            resolveOverviewLabelAnchor(
              b,
              labelEntry ? labelEntry.root.position : undefined,
              tmpBodyPosCtx,
              tmpLabelCamPos,
              getBodyVisualRadius,
              tmpLabelAnchor,
            );
            tmpProjVec
              .set(tmpLabelAnchor.x, tmpLabelAnchor.y, tmpLabelAnchor.z)
              .project(camera);
            if (tmpProjVec.z >= 1 || tmpProjVec.z <= -1) {
              el.style.opacity = '0';
              continue;
            }
            const px = (tmpProjVec.x * 0.5 + 0.5) * vw;
            const py = (-tmpProjVec.y * 0.5 + 0.5) * vh;
            if (px < -40 || px > vw + 40 || py < -20 || py > vh + 20) {
              el.style.opacity = '0';
              continue;
            }
            el.style.opacity = b.kind === 'moon' && vw < 640 ? '0.65' : '0.92';
            el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
            el.style.borderColor =
              b.id === state.selectedId ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.16)';
          }
        }
      }

      // Chart telemetry sampling (~4Hz for selected object)
      if (now - lastChartSampleTimeRef.current >= 250 && state.selectedId) {
        lastChartSampleTimeRef.current = now;
        const selBody = bodiesRef.current.find((b) => b.id === state.selectedId);
        if (selBody) {
          const sunRef = bodiesRef.current.find((b) => b.kind === 'sun');
          const dW = sunRef
            ? Math.hypot(
                selBody.x - sunRef.x,
                selBody.y - sunRef.y,
                selBody.z - sunRef.z,
              )
            : Math.hypot(selBody.x, selBody.y, selBody.z);
          const distAu = dW / Math.max(1, auWorldUnitsRef.current);
          const speedKmS = computeSimVelocityToKmS(
            Math.hypot(selBody.vx, selBody.vy, selBody.vz),
            auWorldUnitsRef.current,
          );
          chartSamplesRef.current.push({
            t: simYearsRef.current,
            distAu,
            speedKmS,
          });
          if (chartSamplesRef.current.length > MAX_CHART_SAMPLES) {
            chartSamplesRef.current.shift();
          }
        }
      }

      // Refresh React HUD counters & live gravitational interaction alerts periodically
      if (frameCount % 20 === 0 && (state.isPlaying || state.isRewinding)) {
        setSimYearsDisplay(simYearsRef.current);
        setHistoryMeta({
          length: historyRef.current.length,
          index: Math.max(0, historyCursorRef.current),
        });
        if (state.selectedId) {
          sceneCallbacksRef.current.refreshInspector(state.selectedId);
        }
        const liveGrav = computeGravitationalInteractionInfo(
          bodiesRef.current,
          null,
          auWorldUnitsRef.current,
          state.gravityMultiplier,
          state.timeScale,
        );
        setGravInteractionNotice(liveGrav);
      }

      gMat.uniforms.uTime.value = now * 0.001;
      controls.enabled = !(laserTargetId || forceDragBodyId);
      controls.update();

      // Surface clearance clamp: never let free zoom clip inside any planet/star/black hole
      const surfViewId = surfaceViewIdRef.current;
      const clampBodies = bodiesRef.current;
      for (let i = 0; i < clampBodies.length; i++) {
        const cb = clampBodies[i];
        if (cb.kind === 'rocket' || cb.id === surfViewId) continue;
        getBodyVisualCenterForInteraction(cb, tmpCamTargetVisPos);
        const camToVisDist = Math.hypot(
          camera.position.x - tmpCamTargetVisPos.x,
          camera.position.y - tmpCamTargetVisPos.y,
          camera.position.z - tmpCamTargetVisPos.z,
        );
        const minSafeR = getBodyVisualRadius(cb, camToVisDist) * 1.18 + 0.85;
        const dx = camera.position.x - tmpCamTargetVisPos.x;
        const dy = camera.position.y - tmpCamTargetVisPos.y;
        const dz = camera.position.z - tmpCamTargetVisPos.z;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < minSafeR * minSafeR) {
          const d = Math.sqrt(dSq);
          if (d > 0.0001) {
            const push = minSafeR / d;
            camera.position.set(
              tmpCamTargetVisPos.x + dx * push,
              tmpCamTargetVisPos.y + dy * push,
              tmpCamTargetVisPos.z + dz * push,
            );
          } else {
            camera.position.set(
              tmpCamTargetVisPos.x,
              tmpCamTargetVisPos.y + minSafeR,
              tmpCamTargetVisPos.z + minSafeR * 0.4,
            );
          }
        }
      }

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      frameCount++;
      scheduleNext();
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cameraObjRef.current = null;
      spaceAudio.stopLaser();
      spaceAudio.updateRocketPropulsion(false);
      spaceAudio.updateMeteorRush(false);
      spaceAudio.updateBlackHoleSuction(0, 0);
      if (timerId !== null) window.clearTimeout(timerId);
      if (orientationResizeTimer !== null) window.clearTimeout(orientationResizeTimer);
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onWindowVisibilityOrBlur);
      renderer.domElement.removeEventListener('wheel', onWheelCapture, {
        capture: true,
      });
      renderer.domElement.removeEventListener('pointerdown', onPointerDown, {
        capture: true,
      });
      renderer.domElement.removeEventListener('pointermove', onPointerMove, {
        capture: true,
      });
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerenter', onPointerEnter);
      controls.removeEventListener('start', cancelEntryGlide);
      controls.dispose();
      hzOverlay.dispose();
      hzThermalOverlay.dispose();
      for (const g of guideGeos) g.dispose();
      for (const cv of cometVisuals) {
        cv.nucMat.dispose();
        cv.comaMat.dispose();
        cv.tailMat.dispose();
      }
      renderPass?.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      vignettePass?.dispose();
      fxaaPass?.dispose();
      composer?.dispose();
      for (const entry of bodyMeshes.values()) {
        entry.ringRadialCleanup?.();
        entry.ringBundle?.dispose();
        entry.blackHoleBundle?.dispose();
        entry.damageOverlay?.dispose();
        entry.localSliceCapCleanup?.();
        entry.splitCapCleanup?.();
        entry.boreCleanup?.();
      }
      for (const d of disposables) {
        d.dispose();
      }
      renderer.dispose();
      threeApiRef.current = null;
    };
  }, [enteredFromGalaxy, initialScenario]);

  // Reset chart history when switching selected object
  useEffect(() => {
    chartSamplesRef.current = [];
  }, [selectedId]);

  // Speed slider logarithmic 0.1x .. 10000x (-1 .. 4)
  const sliderToSpeed = (exp: number): number => {
    const val = Math.pow(10, exp);
    if (val < 1) return Number(val.toFixed(1));
    if (val < 10) return Number(val.toFixed(1));
    return Math.round(val);
  };
  const speedToSlider = (spd: number): number => Math.log10(Math.max(0.1, spd));

  // Real physical day readout per second for active AU scale (incorporating 0.3x observation mode rate)
  const effectiveObsTimeScale = computeEffectiveObservationTimeScale(
    timeScale,
    observationMode,
  );
  const sim1AuPeriod =
    2 * Math.PI * Math.sqrt(Math.pow(AU_IN_WORLD_UNITS, 3) / (G_CONST * SUN_MASS));
  const simDtPerRealSec = (1 / 60) * effectiveObsTimeScale * sim1AuPeriod;
  const realDaysPerSec =
    simDtPerRealSec * computeSimToRealDaysFactor(auWorldUnitsRef.current);

  const obsRateSuffix = observationMode !== 'overview' ? ' · 0,3× Observasi' : '';
  const realTimeEquationLabel =
    (realDaysPerSec >= 365.25
      ? `1 dtk nyata = ${(realDaysPerSec / 365.25).toFixed(1)} thn simulasi (${Math.round(realDaysPerSec).toLocaleString('id-ID')} hari)`
      : realDaysPerSec >= 1
        ? `1 dtk nyata = ${realDaysPerSec.toFixed(1)} hari simulasi`
        : `1 dtk nyata = ${(realDaysPerSec * 24).toFixed(1)} jam (${realDaysPerSec.toFixed(2)} hari)`) +
    obsRateSuffix;

  const secondsBehindLive = Math.max(
    0,
    Math.round((historyMeta.length - 1 - historyMeta.index) * 0.4),
  );

  // Selected body live telemetry chart SVG calculation
  const chartData = useMemo(() => {
    const samples = chartSamplesRef.current;
    if (!showChart || samples.length < 2) return null;
    const minD = Math.min(...samples.map((s) => s.distAu));
    const maxD = Math.max(...samples.map((s) => s.distAu));
    const minV = Math.min(...samples.map((s) => s.speedKmS));
    const maxV = Math.max(...samples.map((s) => s.speedKmS));
    const spanD = Math.max(0.0005, maxD - minD);
    const spanV = Math.max(0.05, maxV - minV);

    const w = 230;
    const h = 88;
    const distPts = samples
      .map((s, idx) => {
        const x = (idx / (samples.length - 1)) * w;
        const y = h - 8 - ((s.distAu - minD) / spanD) * (h - 18);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const speedPts = samples
      .map((s, idx) => {
        const x = (idx / (samples.length - 1)) * w;
        const y = h - 8 - ((s.speedKmS - minV) / spanV) * (h - 18);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return {
      distPts,
      speedPts,
      latestDist: samples[samples.length - 1].distAu,
      latestSpeed: samples[samples.length - 1].speedKmS,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showChart, simYearsDisplay, selectedId]);

  const cursorClass =
    activeTool === 'add' || activeTool === 'laser' || activeTool === 'explode'
      ? 'cursor-crosshair'
      : activeTool === 'force'
        ? 'cursor-alias'
        : 'cursor-grab active:cursor-grabbing';

  const followingBodyName = followingBodyId
    ? bodiesRef.current.find((b) => b.id === followingBodyId)?.name ?? null
    : null;

  const labTelemetry = useMemo<LabSimulatorTelemetry | null>(() => {
    if (!labCatalogOpen && !labMissionActive) return null;
    const bodies = bodiesRef.current;
    const {stars, planets} = buildLabBodySnapshots(
      bodies,
      auWorldUnitsRef.current,
      gravityMultiplier,
    );
    return {
      activePreset,
      isPlaying,
      isRewinding,
      timeScale,
      gravityMultiplier,
      collisionsEnabled,
      collisionMode,
      activeTool,
      simYearsDisplay,
      lastCollisionEnergyJ,
      inspectorData,
      actionSummary,
      starCount: stars.length,
      stars,
      planets,
      allBodiesCount: bodies.filter((b) => !b.isIncomingImpactor).length,
    };
  }, [
    labCatalogOpen,
    labMissionActive,
    activePreset,
    isPlaying,
    isRewinding,
    timeScale,
    gravityMultiplier,
    collisionsEnabled,
    collisionMode,
    activeTool,
    simYearsDisplay,
    lastCollisionEnergyJ,
    inspectorData,
    actionSummary,
  ]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#04060e] text-white select-none">
      {/* WebGL Canvas Mount */}
      <div ref={mountRef} className={`h-full w-full ${cursorClass}`} />

      {/* Projected 3D Name Labels Overlay */}
      <div
        ref={labelsLayerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      />

      {/* Visible Texture Loading Indicator */}
      {hudVisible && loadingTextureName && (
        <div
          className={`pointer-events-none fixed left-1/2 z-[70] -translate-x-1/2 ${
            isMobileUi
              ? (followingBodyName && !mobileMenuOpen) ||
                ((rocketPanelOpen || activeTool !== 'select') && !mobileMenuOpen)
                ? 'top-[88px]'
                : 'top-12'
              : 'top-16'
          }`}
        >
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold shadow-xl ${
              isMobileUi
                ? 'border-white/25 bg-[#09152b]/95 text-white backdrop-blur-md'
                : 'border-sky-400/45 bg-[#0a0f22]/94 text-sky-200'
            }`}
          >
            <Loader2
              className={`h-3.5 w-3.5 animate-spin ${
                isMobileUi ? 'text-white' : 'text-sky-300'
              }`}
            />
            <span>Memuat tekstur {loadingTextureName}...</span>
          </div>
        </div>
      )}

      {/* Standalone corner Restore UI button when used outside modal */}
      {!onToggleHud && !hudVisible && (
        <button
          type="button"
          onClick={toggleHud}
          aria-label="Tampilkan semua menu"
          className={`fixed right-3 z-40 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border text-white shadow-xl ${
            isMobileUi
              ? 'top-2 min-h-[34px] border-white/25 bg-[#09152b]/85 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md hover:bg-[#0f2447]'
              : 'top-3 min-h-[42px] border-white/20 bg-[#0a0f22]/88 px-3.5 py-2 text-xs font-semibold hover:border-violet-400 hover:bg-[#28018a]'
          }`}
        >
          <Eye
            className={`h-3.5 w-3.5 ${isMobileUi ? 'text-white' : 'text-violet-300'}`}
          />
          <span>Tampilkan Menu</span>
        </button>
      )}

      {/* MOBILE HUD: Navy & White Scientific Top Bar (Menu + Play/Pause + Fokus Bumi + Overview) */}
      {hudVisible && isMobileUi && (
        <>
          <div className="pointer-events-auto fixed top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] z-35 flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((prev) => {
                  const nextOpen = !prev;
                  if (nextOpen) {
                    setMobileToolsOpen(false);
                  } else {
                    setMobileResetConfirm(false);
                  }
                  spaceAudio.playTogglePanel(nextOpen);
                  return nextOpen;
                });
              }}
              aria-label={mobileMenuOpen ? 'Tutup menu simulasi' : 'Buka menu simulasi'}
              className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border shadow-xl backdrop-blur-md transition-colors ${
                mobileMenuOpen
                  ? 'border-white bg-white text-[#0f2447]'
                  : 'border-white/20 bg-[#09152b]/92 text-white hover:bg-[#0f2447]'
              }`}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRewinding(false);
                setIsPlaying((p) => {
                  const next = !p;
                  spaceAudio.playPauseResume(next);
                  return next;
                });
              }}
              aria-label={isPlaying && !isRewinding ? 'Jeda simulasi' : 'Putar simulasi'}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2 min-[420px]:px-2.5 text-[10.5px] min-[420px]:text-[11px] font-bold whitespace-nowrap shadow-xl backdrop-blur-md transition-colors ${
                isPlaying && !isRewinding
                  ? 'border-white/25 bg-[#0f2447]/95 text-white'
                  : 'border-white bg-white text-[#0f2447]'
              }`}
            >
              {isPlaying && !isRewinding ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{isPlaying && !isRewinding ? 'Jeda' : 'Putar'}</span>
            </button>

            {activePreset === 'solar' && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMobileResetConfirm(false);
                  setSelectedId(null);
                  simStateRef.current.selectedId = null;
                  setInspectorData(null);
                  setMobileInspectorCollapsed(false);
                  setActionHiddenInspector(false);
                  setActionCameraLocked(false);
                  setActionSummary(null);
                  threeApiRef.current?.focusEarthFirst(false);
                }}
                title="Kembali ke tampilan awal Bumi"
                aria-label="Fokus Bumi"
                className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/20 bg-[#09152b]/92 px-2 min-[420px]:px-2.5 text-[10.5px] min-[420px]:text-[11px] font-semibold whitespace-nowrap text-white shadow-xl backdrop-blur-md active:bg-white active:text-[#0f2447]"
              >
                <Compass className="hidden h-3.5 w-3.5 text-sky-300 min-[420px]:inline" />
                <span className="min-[420px]:hidden">Bumi</span>
                <span className="hidden min-[420px]:inline">Fokus Bumi</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setMobileResetConfirm(false);
                setSelectedId(null);
                simStateRef.current.selectedId = null;
                setInspectorData(null);
                setMobileInspectorCollapsed(false);
                setActionHiddenInspector(false);
                setActionCameraLocked(false);
                setActionSummary(null);
                threeApiRef.current?.focusSystemOverview(false);
              }}
              title="Lihat keseluruhan tata surya"
              aria-label="Overview Tata Surya"
              className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/20 bg-[#09152b]/92 px-2 min-[420px]:px-2.5 text-[10.5px] min-[420px]:text-[11px] font-semibold whitespace-nowrap text-white shadow-xl backdrop-blur-md active:bg-white active:text-[#0f2447]"
            >
              <Orbit className="hidden h-3.5 w-3.5 text-slate-200 min-[420px]:inline" />
              <span>Overview</span>
            </button>
          </div>

          {!onToggleHud && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setMobileResetConfirm(false);
                toggleHud();
              }}
              aria-label="Sembunyikan semua menu"
              className="pointer-events-auto fixed top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] z-[90] inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-white/20 bg-[#09152b]/92 px-2 min-[420px]:px-2.5 text-[11px] font-semibold text-white shadow-xl backdrop-blur-md"
            >
              <EyeOff className="h-3.5 w-3.5 text-slate-200" />
              <span className="hidden min-[420px]:inline">Hide</span>
            </button>
          )}

          {followingBodyName &&
            !mobileMenuOpen &&
            (!inspectorData || actionHiddenInspector) && (
              <div className="pointer-events-auto fixed top-[calc(2.5rem+max(0.5rem,env(safe-area-inset-top)))] right-[max(0.5rem,env(safe-area-inset-right))] z-30 inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#09152b]/94 px-2.5 py-1 text-[10px] font-semibold text-white shadow-lg backdrop-blur-md">
                <Lock className="h-3 w-3 shrink-0 text-slate-300" />
                <button
                  type="button"
                  onClick={() => {
                    if (!followingBodyId) return;
                    const b = bodiesRef.current.find((item) => item.id === followingBodyId);
                    if (b) {
                      scheduleInspectorSelect(
                        b.id,
                        b.kind !== 'rocket' && b.kind !== 'blackhole',
                        true,
                      );
                    }
                  }}
                  title="Buka kembali panel properti objek"
                  className="max-w-[100px] cursor-pointer truncate text-left hover:underline"
                >
                  {followingBodyName}
                </button>
                <button
                  type="button"
                  onClick={handleUnfollowCamera}
                  className="cursor-pointer rounded bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-[#0f2447] hover:bg-slate-200"
                >
                  Lepas
                </button>
              </div>
            )}

          {mobileMenuOpen && (
            <nav
              aria-label="Menu Kontrol Tata Surya"
              className={`pointer-events-auto fixed top-[calc(2.5rem+max(0.5rem,env(safe-area-inset-top)))] left-[max(0.5rem,env(safe-area-inset-left))] z-[75] space-y-2.5 overflow-y-auto overscroll-contain rounded-2xl border border-white/20 bg-[#09152b]/96 p-3 text-xs text-white shadow-2xl backdrop-blur-md ${
                isMobileLandscape
                  ? 'max-h-[calc(100dvh-64px)] w-[min(48vw,340px)]'
                  : 'max-h-[68dvh] w-[min(90vw,340px)]'
              }`}
            >
              {/* Menu Header */}
              <div className="flex items-start justify-between gap-2 border-b border-white/15 pb-2">
                <div>
                  <p className="font-[var(--font-display)] text-xs font-bold tracking-wide text-white">
                    Laboratorium Tata Surya
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-300">
                    Kontrol simulasi, skenario &amp; tampilan ilmiah
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-white/20 bg-[#0f2447] px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
                  {activePreset === 'solar'
                    ? 'Tata Surya'
                    : activePreset === 'trappist-1'
                      ? 'TRAPPIST-1'
                      : activePreset === 'earth-mars-collision'
                        ? 'Bumi vs Mars'
                        : 'Kepler-16'}
                </span>
              </div>

              {/* Mode Navigation & Reset Simulation (with inline confirmation) */}
              {mobileResetConfirm ? (
                <div className="rounded-xl border border-white/30 bg-[#0f2447] p-2">
                  <p className="text-[10.5px] font-semibold text-white">
                    Reset skenario ke kondisi awal? Perubahan orbit saat ini akan dihapus.
                  </p>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileResetConfirm(false);
                        setMobileMenuOpen(false);
                        handleReset();
                      }}
                      className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg bg-white px-2 text-[11px] font-bold text-[#0f2447] hover:bg-slate-200"
                    >
                      Ya, Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileResetConfirm(false)}
                      className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 px-2 text-[11px] font-semibold text-white"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      spaceAudio.playModeSwitch();
                      setMobileResetConfirm(false);
                      setMobileMenuOpen(false);
                      onBackToModes();
                    }}
                    className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-[#0f2447] px-2 text-[11px] font-semibold text-white hover:bg-[#163363]"
                  >
                    <Compass className="h-3.5 w-3.5 text-slate-200" />
                    <span>Pilih Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileResetConfirm(true)}
                    title="Reset Simulasi"
                    className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2 text-[11px] font-semibold text-white hover:bg-white/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-slate-200" />
                    <span>Reset Simulasi</span>
                  </button>
                </div>
              )}

              {/* Search Input */}
              <div className="relative">
                <div className="flex h-8 items-center gap-1.5 rounded-xl border border-white/20 bg-[#0f2447]/70 px-2.5">
                  <Search className="h-3.5 w-3.5 text-slate-300" />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari planet, bulan, exoplanet..."
                    aria-label="Cari Planet atau Exoplanet"
                    className="w-full bg-transparent text-[11px] text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                {!searchFocused && !searchQuery && (
                  <p className="mt-1 text-[9.5px] text-slate-400">
                    Ketik nama objek untuk fokus kamera &amp; membuka panel propertinya.
                  </p>
                )}
                {searchFocused && searchResults.length > 0 && (
                  <ul className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-white/20 bg-[#060f20] p-1">
                    {searchResults.map((res) => (
                      <li key={res.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handlePickSearchResult(res);
                          }}
                          className="flex w-full cursor-pointer flex-col rounded-lg px-2 py-1.5 text-left hover:bg-[#0f2447]"
                        >
                          <span className="text-[11px] font-bold text-white">{res.name}</span>
                          <span className="text-[10px] text-slate-300">{res.subtitle}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Destination A: Kontrol Simulasi (Waktu, Fisika & Peristiwa) */}
              <div className="rounded-xl border border-white/15 bg-[#0f2447]/40">
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection((s) => {
                      const next = s === 'waktu' ? null : 'waktu';
                      spaceAudio.playUiAccordion(next !== null);
                      return next;
                    })
                  }
                  className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left"
                >
                  <div>
                    <span className="block text-[11px] font-bold text-white">
                      Kontrol Simulasi
                    </span>
                    <span className="block text-[9.5px] text-slate-300">
                      Kecepatan {timeScale}× · Gravitasi {gravityMultiplier.toFixed(1)}× G ·{' '}
                      {collisionsEnabled ? 'Tabrakan Aktif' : 'Tabrakan Mati'}
                    </span>
                  </div>
                  {mobileSection === 'waktu' ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  )}
                </button>
                {mobileSection === 'waktu' && (
                  <div className="space-y-3 border-t border-white/15 p-2.5">
                    {/* Subgroup: Waktu */}
                    <div className="space-y-1.5 rounded-lg border border-white/10 bg-[#09152b]/70 p-2">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-bold text-white">Kecepatan Simulasi</span>
                        <span className="font-mono font-bold text-white">{timeScale}×</span>
                      </div>
                      <p className="text-[9.5px] leading-snug text-slate-300">
                        Mengatur seberapa cepat waktu orbit berjalan dibanding waktu nyata.
                      </p>
                      <input
                        type="range"
                        min={-1}
                        max={4}
                        step={0.05}
                        value={speedToSlider(timeScale)}
                        onChange={(e) => {
                          const s = Number(e.target.value);
                          spaceAudio.playSliderTick((s + 1) / 5);
                          setTimeScale(sliderToSpeed(s));
                        }}
                        aria-label="Slider Kecepatan Simulasi"
                        className="mt-1 h-1.5 w-full cursor-pointer accent-white"
                      />
                      <p className="font-mono text-[9.5px] text-slate-200">
                        {realTimeEquationLabel} · Tahun {simYearsDisplay.toFixed(1)}
                      </p>
                    </div>

                    {/* Subgroup: Rewind */}
                    <div className="space-y-1.5 rounded-lg border border-white/10 bg-[#09152b]/70 p-2">
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="font-bold text-white">Putar Mundur (Rewind)</span>
                        <span className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-white">
                          {secondsBehindLive === 0 ? 'LIVE' : `-${secondsBehindLive} dtk`}
                        </span>
                      </div>
                      <p className="text-[9.5px] leading-snug text-slate-300">
                        Meninjau ulang gerak orbit dari rekaman simulasi terakhir.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsRewinding((r) => {
                              const next = !r;
                              spaceAudio.playUiToggle(next);
                              return next;
                            });
                            setIsPlaying(false);
                          }}
                          className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-[10px] font-bold ${
                            isRewinding
                              ? 'bg-white text-[#0f2447]'
                              : 'border border-white/20 bg-white/10 text-white'
                          }`}
                        >
                          <Rewind className="h-3 w-3" />
                          <span>{isRewinding ? 'Berhenti' : 'Mundur'}</span>
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, historyMeta.length - 1)}
                          step={1}
                          value={Math.min(
                            historyMeta.index,
                            Math.max(0, historyMeta.length - 1),
                          )}
                          onChange={(e) => handleScrubHistory(Number(e.target.value))}
                          aria-label="Scrub Rekaman"
                          className="h-1.5 w-full cursor-pointer accent-white"
                        />
                      </div>
                    </div>

                    {/* Subgroup: Fisika (Gravitasi & Tabrakan) */}
                    <div className="space-y-2 rounded-lg border border-white/10 bg-[#09152b]/70 p-2">
                      <div>
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="font-bold text-white">Gravitasi (G)</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-white">
                              {gravityMultiplier.toFixed(2)}× G
                            </span>
                            {Math.abs(gravityMultiplier - 1) > 0.02 && (
                              <button
                                type="button"
                                onClick={() => {
                                  spaceAudio.playUiToggle(true);
                                  setGravityMultiplier(1);
                                }}
                                className="cursor-pointer rounded bg-white px-1.5 py-0.5 text-[9px] font-bold text-[#0f2447]"
                              >
                                Reset 1×
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-0.5 text-[9.5px] leading-snug text-slate-300">
                          Mengubah kekuatan tarik-menarik gravitasi antar seluruh objek (
                          {gravityMultiplier === 0
                            ? 'Nol gravitasi — objek bergerak lurus'
                            : gravityMultiplier < 0.9
                              ? 'Lebih lemah dari normal'
                              : gravityMultiplier > 1.1
                                ? 'Lebih kuat dari normal'
                                : 'Konstanta gravitasi standar'}
                          ).
                        </p>
                        <input
                          type="range"
                          min={0}
                          max={2}
                          step={0.05}
                          value={gravityMultiplier}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            spaceAudio.playSliderTick(v / 2);
                            setGravityMultiplier(v);
                          }}
                          aria-label="Slider Gravitasi G"
                          className="mt-1 h-1.5 w-full cursor-pointer accent-white"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                        <div className="min-w-0">
                          <span className="block text-[10.5px] font-bold text-white">
                            Tabrakan Fisik
                          </span>
                          <span className="block text-[9.5px] text-slate-300">
                            {collisionsEnabled
                              ? 'Benturan memicu kawah, penggabungan, atau pantulan.'
                              : 'Objek saling menembus tanpa tumbukan.'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setCollisionsEnabled((c) => {
                              const next = !c;
                              spaceAudio.playUiToggle(next);
                              return next;
                            })
                          }
                          className={`h-7 shrink-0 cursor-pointer rounded-lg px-2.5 text-[10px] font-bold ${
                            collisionsEnabled
                              ? 'bg-white text-[#0f2447]'
                              : 'border border-white/20 bg-white/10 text-slate-300'
                          }`}
                        >
                          {collisionsEnabled ? 'Aktif' : 'Mati'}
                        </button>
                      </div>
                    </div>

                    {/* Subgroup: Peristiwa Simulasi */}
                    <div className="rounded-lg border border-white/15 bg-[#09152b]/70 p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setMobileResetConfirm(false);
                          handleSkipToStarExplosion();
                        }}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/30 bg-[#0f2447] py-1.5 text-[11px] font-bold text-white hover:bg-white hover:text-[#0f2447]"
                      >
                        <Sun className="h-3.5 w-3.5" />
                        <span>Picu Supernova Bintang</span>
                      </button>
                      <p className="mt-1 text-[9.5px] leading-snug text-slate-300">
                        Meledakkan bintang pusat menjadi gelombang kejut energi tinggi yang memengaruhi orbit planet.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Destination D1: Skenario & Sistem Bintang */}
              <div className="rounded-xl border border-white/15 bg-[#0f2447]/40">
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection((s) => {
                      const next = s === 'presets' ? null : 'presets';
                      spaceAudio.playUiAccordion(next !== null);
                      return next;
                    })
                  }
                  className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left"
                >
                  <div>
                    <span className="block text-[11px] font-bold text-white">
                      Skenario &amp; Sistem Bintang
                    </span>
                    <span className="block text-[9.5px] text-slate-300">
                      Pilih sistem planet atau skenario eksperimen siap pakai
                    </span>
                  </div>
                  {mobileSection === 'presets' ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  )}
                </button>
                {mobileSection === 'presets' && (
                  <div className="space-y-1.5 border-t border-white/15 p-2.5">
                    {(
                      [
                        {
                          id: 'solar',
                          label: 'Tata Surya',
                          desc: '8 planet utama, sabuk asteroid & komet dengan hukum Newton–Kepler.',
                        },
                        {
                          id: 'trappist-1',
                          label: 'TRAPPIST-1',
                          desc: 'Katai merah ultra-dingin dengan 7 exoplanet berbatu rapat.',
                        },
                        {
                          id: 'earth-mars-collision',
                          label: 'Tabrakan Bumi vs Mars',
                          desc: 'Mars diarahkan menuju Bumi untuk eksperimen tumbukan langsung.',
                        },
                        {
                          id: 'kepler-16',
                          label: 'Bintang Ganda Kepler-16',
                          desc: 'Dua bintang saling mengorbit dikelilingi planet sirkumbiner.',
                        },
                      ] as const
                    ).map((preset) => {
                      const isActive = activePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => loadPresetScenario(preset.id)}
                          className={`flex w-full cursor-pointer flex-col rounded-xl border p-2 text-left transition-colors ${
                            isActive
                              ? 'border-white bg-white text-[#0f2447]'
                              : 'border-white/15 bg-[#09152b]/75 text-white hover:bg-[#0f2447]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold">{preset.label}</span>
                            {isActive && (
                              <span className="rounded bg-[#0f2447] px-1.5 py-0.5 text-[9px] font-bold text-white">
                                Aktif
                              </span>
                            )}
                          </div>
                          <span
                            className={`mt-0.5 text-[9.5px] leading-snug ${
                              isActive ? 'text-[#0f2447]/80' : 'text-slate-300'
                            }`}
                          >
                            {preset.desc}
                          </span>
                        </button>
                      );
                    })}
                    {onSwitchToGalaxy && (
                      <button
                        type="button"
                        onClick={() => {
                          spaceAudio.playModeSwitch();
                          setMobileMenuOpen(false);
                          setMobileResetConfirm(false);
                          onSwitchToGalaxy();
                        }}
                        className="flex w-full cursor-pointer flex-col rounded-xl border border-white/25 bg-[#0f2447] p-2 text-left text-white hover:bg-[#163363]"
                      >
                        <span className="text-[11px] font-bold">
                          Pindah ke Galaksi Bima Sakti →
                        </span>
                        <span className="mt-0.5 text-[9.5px] text-slate-300">
                          Keluar ke skala galaksi 3D untuk menjelajahi struktur lengan spiral &amp; bintang.
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Destination D2: Visualisasi & Grafik */}
              <div className="rounded-xl border border-white/15 bg-[#0f2447]/40">
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection((s) => {
                      const next = s === 'view' ? null : 'view';
                      spaceAudio.playUiAccordion(next !== null);
                      return next;
                    })
                  }
                  className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left"
                >
                  <div>
                    <span className="block text-[11px] font-bold text-white">
                      Visualisasi &amp; Grafik
                    </span>
                    <span className="block text-[9.5px] text-slate-300">
                      Garis orbit, label, jejak gerak, mode warna &amp; grafik fisika
                    </span>
                  </div>
                  {mobileSection === 'view' ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  )}
                </button>
                {mobileSection === 'view' && (
                  <div className="space-y-2 border-t border-white/15 p-2.5 text-[10px]">
                    <div className="space-y-1.5">
                      {[
                        {
                          label: 'Garis Orbit',
                          desc: 'Menampilkan lintasan elips orbit teoritis di sekitar bintang.',
                          active: showOrbitLines,
                          stateText: showOrbitLines ? 'Aktif' : 'Mati',
                          onClick: () =>
                            setShowOrbitLines((o) => {
                              const next = !o;
                              spaceAudio.playUiToggle(next);
                              return next;
                            }),
                        },
                        {
                          label: 'Label Objek',
                          desc: 'Menampilkan nama planet saat kamera melihat sistem dari jauh.',
                          active: showLabels,
                          stateText: showLabels ? 'Auto' : 'Mati',
                          onClick: () =>
                            setShowLabels((l) => {
                              const next = !l;
                              spaceAudio.playUiToggle(next);
                              return next;
                            }),
                        },
                        {
                          label: 'Jejak Orbit (Trail)',
                          desc: 'Merekam jejak lintasan gerak nyata setiap objek.',
                          active: showTrails,
                          stateText: showTrails ? 'Aktif' : 'Mati',
                          onClick: () =>
                            setShowTrails((t) => {
                              const next = !t;
                              spaceAudio.playUiToggle(next);
                              return next;
                            }),
                        },
                        {
                          label: 'Zona Layak Huni (HZ)',
                          desc: 'Rentang fluks radiatif Kopparapu konservatif & optimistis di sekitar bintang.',
                          active: showHabitableZone,
                          stateText: showHabitableZone ? 'Aktif' : 'Mati',
                          onClick: () =>
                            setShowHabitableZone((hz) => {
                              const next = !hz;
                              spaceAudio.playUiToggle(next);
                              return next;
                            }),
                        },
                        {
                          label: 'Grafik Lab Fisika',
                          desc: 'Membuka kurva real-time jarak (AU) dan kecepatan (km/s) planet terpilih.',
                          active: showChart,
                          stateText: showChart ? 'Terbuka' : 'Buka',
                          onClick: () => {
                            spaceAudio.playTogglePanel(true);
                            setMobileMenuOpen(false);
                            setMobileResetConfirm(false);
                            setSelectedId(null);
                            setInspectorData(null);
                            setRocketPanelOpen(false);
                            setShowChart(true);
                          },
                        },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={item.onClick}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#09152b]/75 px-2.5 py-1.5 text-left"
                        >
                          <div className="min-w-0">
                            <span className="block text-[10.5px] font-bold text-white">
                              {item.label}
                            </span>
                            <span className="block text-[9.5px] leading-snug text-slate-300">
                              {item.desc}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-[9.5px] font-bold ${
                              item.active
                                ? 'bg-white text-[#0f2447]'
                                : 'border border-white/20 bg-white/10 text-slate-300'
                            }`}
                          >
                            {item.stateText}
                          </span>
                        </button>
                      ))}
                    </div>

                    {showHabitableZone && (
                      <div className="space-y-1.5 rounded-xl border border-white/15 bg-[#09152b]/85 p-2.5 text-[9.5px] leading-relaxed text-slate-200">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold tracking-wide text-white uppercase">
                            Legenda Zona Layak Huni
                          </span>
                          <span
                            className={`font-semibold ${
                              !hzStatusSummary?.isValid
                                ? 'text-rose-300'
                                : hzStatusSummary.isApproximate
                                  ? 'text-amber-300'
                                  : 'text-sky-200'
                            }`}
                          >
                            {!hzStatusSummary?.isValid
                              ? 'Tidak Tersedia'
                              : hzStatusSummary.mode === 'circumbinary'
                                ? 'Sirkumbiner (Pendekatan)'
                                : hzStatusSummary.validity === 'clamped_temp'
                                  ? 'Pendekatan (Suhu Dijepit)'
                                  : 'Kopparapu (Valid)'}
                          </span>
                        </div>

                        {hzStatusSummary?.isValid ? (
                          <>
                            <p className="text-slate-300 tabular-nums">
                              L = {formatSolarLuminosity(hzStatusSummary.totalLuminositySolar)} L☉ · Teff ={' '}
                              {Math.round(hzStatusSummary.effectiveTempK)} K
                              {Math.round(hzStatusSummary.rawEffectiveTempK) !==
                              Math.round(hzStatusSummary.effectiveTempK)
                                ? ` (asli ${Math.round(hzStatusSummary.rawEffectiveTempK)} K)`
                                : ''}
                            </p>
                            <div className="space-y-1 border-t border-white/10 pt-1.5">
                              {(() => {
                                const hasWarm =
                                  hzStatusSummary.recentVenusAu > 0 &&
                                  hzStatusSummary.recentVenusAu <
                                    hzStatusSummary.runawayGreenhouseAu - 1e-4;
                                const hasCold =
                                  hzStatusSummary.maximumGreenhouseAu > 0 &&
                                  hzStatusSummary.maximumGreenhouseAu <
                                    hzStatusSummary.earlyMarsAu - 1e-4;
                                const hotLimitAu = hasWarm
                                  ? hzStatusSummary.recentVenusAu
                                  : hzStatusSummary.runawayGreenhouseAu;
                                const coldOuterAu = hasCold
                                  ? hzStatusSummary.earlyMarsAu
                                  : hzStatusSummary.maximumGreenhouseAu;
                                return (
                                  <>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-slate-200">
                                        <span className="h-2.5 w-3.5 shrink-0 border border-[#DC4545]/80 bg-[#DC4545]/35" />
                                        Terlalu Panas
                                      </span>
                                      <span className="font-semibold text-rose-200 tabular-nums">
                                        &lt; {formatHzAu(hotLimitAu)} AU
                                      </span>
                                    </div>
                                    {hasWarm && (
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 text-slate-200">
                                          <span className="h-2.5 w-3.5 shrink-0 border border-dashed border-[#E9A23B]/80 bg-[#E9A23B]/35" />
                                          Transisi Hangat
                                        </span>
                                        <span className="font-semibold text-amber-200 tabular-nums">
                                          {formatHzAu(hzStatusSummary.recentVenusAu)}–
                                          {formatHzAu(hzStatusSummary.runawayGreenhouseAu)} AU
                                        </span>
                                      </div>
                                    )}
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-white">
                                        <span className="h-2.5 w-3.5 shrink-0 border border-[#6cd89d] bg-[#32A66A]/45" />
                                        HZ Konservatif
                                      </span>
                                      <span className="font-semibold text-emerald-200 tabular-nums">
                                        {formatHzAu(hzStatusSummary.runawayGreenhouseAu)}–
                                        {formatHzAu(hzStatusSummary.maximumGreenhouseAu)} AU
                                      </span>
                                    </div>
                                    {hasCold && (
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 text-slate-200">
                                          <span className="h-2.5 w-3.5 shrink-0 border border-dashed border-[#6caae8] bg-[#3989D6]/35" />
                                          Transisi Dingin
                                        </span>
                                        <span className="font-semibold text-sky-200 tabular-nums">
                                          {formatHzAu(hzStatusSummary.maximumGreenhouseAu)}–
                                          {formatHzAu(hzStatusSummary.earlyMarsAu)} AU
                                        </span>
                                      </div>
                                    )}
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-slate-300">
                                        <span className="h-2.5 w-3.5 shrink-0 border border-[#53647D]/80 bg-[#53647D]/35" />
                                        Terlalu Dingin
                                      </span>
                                      <span className="font-semibold text-slate-300 tabular-nums">
                                        &gt; {formatHzAu(coldOuterAu)} AU
                                      </span>
                                    </div>
                                  </>
                                );
                              })()}
                              {hzStatusSummary.mode === 'circumbinary' &&
                                hzStatusSummary.unstableInnerBoundaryAu !== null && (
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-amber-200">
                                      <span className="h-0 w-3.5 shrink-0 border-t-2 border-dashed border-[#d99b38]" />
                                      Batas Dinamis Dalam (Heuristik)
                                    </span>
                                    <span className="font-semibold text-amber-200 tabular-nums">
                                      &lt; {formatHzAu(hzStatusSummary.unstableInnerBoundaryAu)} AU
                                    </span>
                                  </div>
                                )}
                            </div>
                            {hzStatusSummary.warnings.length > 0 && (
                              <div className="space-y-1 border-t border-white/10 pt-1.5 text-amber-200/95">
                                {hzStatusSummary.warnings.map((w, idx) => (
                                  <p key={idx}>{w}</p>
                                ))}
                              </div>
                            )}
                            <p className="border-t border-white/10 pt-1.5 text-[9px] text-slate-300">
                              {hzStatusSummary.scientificNote}
                            </p>
                          </>
                        ) : (
                          <p className="text-rose-200">
                            {hzStatusSummary?.warnings[0] ??
                              'Zona layak huni radiatif tidak dapat dihitung pada konfigurasi bintang saat ini. Tidak ada cincin HZ yang digambar.'}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="rounded-xl border border-white/15 bg-[#09152b]/75 p-2">
                      <p className="text-[10.5px] font-bold text-white">Mode Warna Objek</p>
                      <p className="mt-0.5 text-[9.5px] text-slate-300">
                        {colorMode === 'normal'
                          ? 'Menampilkan tekstur permukaan asli & atmosfer planet.'
                          : colorMode === 'temp'
                            ? 'Peta termal berdasarkan suhu permukaan (dingin hingga panas ekstrem).'
                            : colorMode === 'speed'
                              ? 'Gradien warna berdasarkan kelajuan gerak orbit saat ini.'
                              : 'Membandingkan skala massa relatif antar benda langit.'}
                      </p>
                      <div className="mt-1.5 grid grid-cols-4 gap-1">
                        {(
                          [
                            {id: 'normal', label: 'Normal'},
                            {id: 'temp', label: 'Suhu'},
                            {id: 'speed', label: 'Cepat'},
                            {id: 'mass', label: 'Massa'},
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setColorMode(m.id);
                            }}
                            className={`cursor-pointer rounded-lg py-1 font-bold ${
                              colorMode === m.id
                                ? 'bg-white text-[#0f2447]'
                                : 'border border-white/15 bg-white/10 text-slate-200'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </nav>
          )}
        </>
      )}

      {/* A. DESKTOP TOP BAR: Navigation, Time & Gravity Panel, Search, Presets (Unchanged on PC) */}
      {hudVisible && !isMobileUi && (
        <div className="pointer-events-none fixed inset-x-2 top-2 z-30 flex flex-col gap-1.5 pr-48 sm:inset-x-3 sm:top-3 sm:pr-56">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onBackToModes}
              className="pointer-events-auto inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a0f22]/94 px-2.5 py-1.5 text-xs font-semibold text-white hover:border-violet-400 hover:bg-[#28018a]"
            >
              <Compass className="h-3.5 w-3.5 text-violet-300" />
              <span className="hidden sm:inline">Mode</span>
            </button>

            {!onToggleHud && (
              <button
                type="button"
                onClick={toggleHud}
                className="pointer-events-auto inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a0f22]/94 px-2.5 py-1.5 text-xs font-semibold text-white hover:border-violet-400 hover:bg-[#28018a]"
              >
                <EyeOff className="h-3.5 w-3.5 text-violet-300" />
                <span className="hidden md:inline">Sembunyikan UI</span>
              </button>
            )}

            <>
              {/* Play/Pause, Speed & Gravity Strip */}
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a0f22]/94 px-2 py-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsRewinding(false);
                    setIsPlaying((p) => {
                      const next = !p;
                      spaceAudio.playPauseResume(next);
                      return next;
                    });
                  }}
                  title="Play / Pause (Spasi)"
                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-bold ${
                    isPlaying && !isRewinding
                      ? 'bg-[#28018a] text-white'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {isPlaying && !isRewinding ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {isPlaying && !isRewinding ? 'Jeda' : 'Putar'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset Simulasi"
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2 text-xs font-semibold text-white hover:bg-[#28018a]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Reset</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setTopCollapsed((c) => {
                      const next = !c;
                      spaceAudio.playTogglePanel(!next);
                      return next;
                    })
                  }
                  title={topCollapsed ? 'Buka Kontrol Waktu & Preset' : 'Tutup Bar'}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2 text-[11px] font-semibold text-violet-200 hover:bg-white/20"
                >
                  {topCollapsed ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                  <span className="font-mono">{timeScale}× · G {gravityMultiplier.toFixed(1)}×</span>
                </button>
              </div>

              {/* Search Input (Searchable across active system + TRAPPIST-1 + Kepler-16!) */}
              <div className="pointer-events-auto relative">
                <div className="flex h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a0f22]/94 px-2.5">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari planet/exoplanet..."
                    aria-label="Cari Planet atau Exoplanet"
                    className="w-32 bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none sm:w-44"
                  />
                </div>
                {searchFocused && searchResults.length > 0 && (
                  <ul className="absolute top-full left-0 z-40 mt-1 w-64 overflow-hidden rounded-xl border border-white/15 bg-[#0a0f22]/98 p-1 shadow-2xl">
                    {searchResults.map((res) => (
                      <li key={res.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handlePickSearchResult(res);
                          }}
                          className="flex w-full cursor-pointer flex-col rounded-lg px-2.5 py-1.5 text-left hover:bg-[#28018a]"
                        >
                          <span className="text-xs font-bold text-white">
                            {res.name}
                          </span>
                          <span className="text-[10px] text-slate-300">
                            {res.subtitle}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Camera Zoom Quick Controls */}
              <div className="pointer-events-auto hidden items-center gap-1 rounded-xl border border-white/15 bg-[#0a0f22]/94 p-1 md:inline-flex">
                <button
                  type="button"
                  onClick={() => threeApiRef.current?.zoomBy(0.76)}
                  aria-label="Zoom in"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-white hover:bg-[#28018a]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => threeApiRef.current?.zoomBy(1.3)}
                  aria-label="Zoom out"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-white hover:bg-[#28018a]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                {activePreset === 'solar' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      simStateRef.current.selectedId = null;
                      setInspectorData(null);
                      setActionHiddenInspector(false);
                      setActionCameraLocked(false);
                      setActionSummary(null);
                      threeApiRef.current?.focusEarthFirst(false);
                    }}
                    title="Kembali ke tampilan awal Bumi"
                    className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-[#28018a]"
                  >
                    Fokus Bumi
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    simStateRef.current.selectedId = null;
                    setInspectorData(null);
                    setActionHiddenInspector(false);
                    setActionCameraLocked(false);
                    setActionSummary(null);
                    threeApiRef.current?.focusSystemOverview(false);
                  }}
                  title="Lihat keseluruhan tata surya"
                  className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-[#28018a]"
                >
                  Overview
                </button>
              </div>

              {/* Guided Astronomy Lab Entry (Desktop Top Bar) */}
              <button
                type="button"
                onClick={() => {
                  const opening = !labCatalogOpen;
                  spaceAudio.playTogglePanel(opening);
                  setViewMenuOpen(false);
                  setLabCatalogOpen(opening);
                }}
                className={`pointer-events-auto inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-lg transition-colors ${
                  labCatalogOpen || labMissionActive
                    ? 'border-white bg-white font-bold text-[#0f2447]'
                    : 'border-white/25 bg-[#0f2447]/95 text-white hover:bg-white hover:text-[#0f2447]'
                }`}
              >
                <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                <span>Lab Astronomi</span>
              </button>

              {followingBodyName && (
                <div className="pointer-events-auto inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-sky-400/50 bg-[#08132b]/95 px-2.5 text-xs font-semibold text-sky-100 shadow-lg">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                  <button
                    type="button"
                    onClick={() => {
                      if (!followingBodyId) return;
                      const b = bodiesRef.current.find((item) => item.id === followingBodyId);
                      if (b) {
                        scheduleInspectorSelect(
                          b.id,
                          b.kind !== 'rocket' && b.kind !== 'blackhole',
                          true,
                        );
                      }
                    }}
                    title="Buka kembali panel inspeksi objek"
                    className="max-w-[140px] cursor-pointer truncate text-left hover:underline"
                  >
                    Follow: {followingBodyName}
                  </button>
                  <button
                    type="button"
                    onClick={handleUnfollowCamera}
                    className="cursor-pointer rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-rose-600"
                  >
                    Lepas
                  </button>
                </div>
              )}
            </>
          </div>

          {/* Collapsible Time Rate + Gravity G + Scenario Presets Row */}
          {!topCollapsed && (
          <div className="pointer-events-auto flex max-w-4xl flex-col gap-2 rounded-2xl border border-white/15 bg-[#0a0f22]/94 px-3 py-2 shadow-xl">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
              {/* Time Scale Slider (0.1x .. 10000x, shows 1 detik nyata = X hari simulasi) */}
              <div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-slate-300">Kecepatan Waktu</span>
                  <span className="font-mono font-bold text-violet-300">
                    {timeScale}×
                  </span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={4}
                  step={0.05}
                  value={speedToSlider(timeScale)}
                  onChange={(e) => {
                    const s = Number(e.target.value);
                    spaceAudio.playSliderTick((s + 1) / 5);
                    setTimeScale(sliderToSpeed(s));
                  }}
                  aria-label="Slider Kecepatan Waktu"
                  className="mt-1 h-1.5 w-full cursor-pointer accent-violet-500"
                />
                <p className="mt-0.5 truncate font-mono text-[10px] text-sky-200">
                  {realTimeEquationLabel} · Thn {simYearsDisplay.toFixed(1)}
                </p>
              </div>

              {/* Gravity G Multiplier (0x .. 2x) */}
              <div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-slate-300">
                    Gravitasi (G = 6,674×10⁻¹¹)
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="font-mono font-bold text-amber-300">
                      {gravityMultiplier.toFixed(2)}× G
                    </span>
                    {Math.abs(gravityMultiplier - 1) > 0.02 && (
                      <button
                        type="button"
                        onClick={() => {
                          spaceAudio.playUiToggle(true);
                          setGravityMultiplier(1);
                        }}
                        className="cursor-pointer rounded bg-white/15 px-1 text-[9px] text-white hover:bg-amber-500 hover:text-black"
                      >
                        1×
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={gravityMultiplier}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    spaceAudio.playSliderTick(v / 2);
                    setGravityMultiplier(v);
                  }}
                  aria-label="Slider Gravitasi G"
                  className="mt-1 h-1.5 w-full cursor-pointer accent-amber-400"
                />
                <p className="mt-0.5 text-[10px] text-slate-400">
                  {gravityMultiplier === 0
                    ? 'Tanpa Gravitasi (planet meluncur lurus!)'
                    : gravityMultiplier > 1.2
                      ? 'Gravitasi kuat — orbit tertarik menyempit'
                      : 'Hukum Newton & Kepler III aktif'}
                </p>
              </div>

              {/* Rewind Scrubber + Quick Actions */}
              <div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-slate-300">Rekaman Mundur</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsRewinding((r) => {
                          const next = !r;
                          spaceAudio.playUiToggle(next);
                          return next;
                        });
                        setIsPlaying(false);
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        isRewinding ? 'bg-violet-600 text-white' : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      <Rewind className="h-2.5 w-2.5" />
                      <span>Rewind</span>
                    </button>
                    <span className="font-mono text-amber-200">
                      {secondsBehindLive === 0 ? 'LIVE' : `-${secondsBehindLive}s`}
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, historyMeta.length - 1)}
                  step={1}
                  value={Math.min(historyMeta.index, Math.max(0, historyMeta.length - 1))}
                  onChange={(e) => handleScrubHistory(Number(e.target.value))}
                  aria-label="Scrub Rekaman"
                  className="mt-1 h-1.5 w-full cursor-pointer accent-sky-400"
                />
                <div className="mt-0.5 flex items-center justify-between text-[10px]">
                  <button
                    type="button"
                    onClick={handleSkipToStarExplosion}
                    className="inline-flex cursor-pointer items-center gap-1 font-bold text-rose-300 hover:text-rose-200"
                  >
                    <Sun className="h-3 w-3" />
                    <span>Supernova Bintang!</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCollisionsEnabled((c) => {
                        const next = !c;
                        spaceAudio.playUiToggle(next);
                        return next;
                      })
                    }
                    className={`cursor-pointer font-semibold ${
                      collisionsEnabled ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    Tabrakan: {collisionsEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>

            {/* Scenario Presets Strip (Tata Surya, TRAPPIST-1, Bumi vs Mars, Kepler-16, Galaksi) */}
            <div className="flex flex-wrap items-center gap-1 border-t border-white/10 pt-1.5">
              <span className="mr-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Skenario:
              </span>
              {(
                [
                  {id: 'solar', label: 'Tata Surya'},
                  {id: 'trappist-1', label: 'TRAPPIST-1'},
                  {id: 'earth-mars-collision', label: 'Tabrakan Bumi vs Mars'},
                  {id: 'kepler-16', label: 'Bintang Ganda Kepler-16'},
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => loadPresetScenario(preset.id)}
                  className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    activePreset === preset.id
                      ? 'bg-[#28018a] text-white ring-1 ring-violet-400'
                      : 'bg-white/[0.06] text-slate-200 hover:bg-white/15'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              {onSwitchToGalaxy && (
                <button
                  type="button"
                  onClick={onSwitchToGalaxy}
                  className="cursor-pointer rounded-lg bg-indigo-500/20 px-2 py-1 text-[11px] font-semibold text-indigo-200 ring-1 ring-indigo-400/40 hover:bg-indigo-600 hover:text-white"
                >
                  Galaksi Bima Sakti →
                </button>
              )}
            </div>
          </div>
        )}
        </div>
      )}

      {/* Status Toast / Surface & Gravity Alerts (Transient only — never covers center during aiming) */}
      {hudVisible &&
        (!isMobileUi ||
          ((!inspectorData || actionHiddenInspector) &&
            !mobileMenuOpen)) &&
        (toast ||
          gravInteractionNotice ||
          surfaceViewActive ||
          lastCollisionEnergyJ !== null) && (
          <div
            className={`pointer-events-none fixed left-1/2 z-[65] -translate-x-1/2 ${
              isMobileUi
                ? (followingBodyName && !mobileMenuOpen) ||
                  ((rocketPanelOpen || activeTool !== 'select') && !mobileMenuOpen)
                  ? 'top-[88px] max-w-[78vw]'
                  : 'top-12 max-w-[78vw]'
                : 'top-16 max-w-[60vw]'
            }`}
          >
            <div
              className={`pointer-events-auto flex items-center gap-2 rounded-xl border px-3 py-1.5 text-[11px] font-semibold text-white shadow-xl sm:text-xs ${
                isMobileUi
                  ? 'border-white/25 bg-[#09152b]/95 backdrop-blur-md'
                  : 'border-violet-400/45 bg-[#12092e]/92'
              }`}
            >
              <Sparkles
                className={`h-3.5 w-3.5 shrink-0 ${
                  isMobileUi ? 'text-white' : 'text-amber-300'
                }`}
              />
              <span className={isMobileUi ? 'line-clamp-2' : undefined}>
                {toast
                  ? toast
                  : gravInteractionNotice
                    ? gravInteractionNotice.summaryText
                    : surfaceViewActive
                      ? 'Mode Permukaan aktif — lihat langit & bintang dari permukaan planet'
                      : lastCollisionEnergyJ !== null
                        ? `Energi Kinetik Tabrakan: E = ${formatSciSuperscript(formatSci(lastCollisionEnergyJ))} J`
                        : ''}
              </span>
              {surfaceViewActive && (
                <button
                  type="button"
                  onClick={handleToggleSurfaceView}
                  className={`shrink-0 cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    isMobileUi
                      ? 'bg-white text-[#0f2447] hover:bg-slate-200'
                      : 'bg-white/15 hover:bg-white/25'
                  }`}
                >
                  Keluar Permukaan
                </button>
              )}
            </div>
          </div>
        )}

      {/* B. RIGHT SIDE (Desktop Drawer & Mobile Bottom Sheet / Landscape Side Drawer): 4-Tab Properties Panel */}
      {hudVisible && inspectorData && !actionHiddenInspector && (
        <PlanetInspectorPanel
          data={inspectorData}
          actionSummary={actionSummary}
          onDismissActionSummary={() => setActionSummary(null)}
          isMobileLayout={isMobileUi}
          isMobileLandscapeLayout={isMobileLandscape}
          bottomDockMode={
            isMobileUi && !mobileMenuOpen && !showChart
              ? mobileToolsOpen
                ? 'expanded'
                : 'collapsed'
              : 'none'
          }
          onCollapsedChange={setMobileInspectorCollapsed}
          isTextureLoading={Boolean(
            loadingTextureName && loadingTextureName === inspectorData.name,
          )}
          isFollowingCamera={Boolean(
            followingBodyId && followingBodyId === inspectorData.id,
          )}
          onUnfollowCamera={handleUnfollowCamera}
          onClose={handleCloseInspector}
          onFocusCamera={handleFocusSelectedCamera}
          onToggleSurfaceView={handleToggleSurfaceView}
          onQuickAction={handleQuickInspectorAction}
          onAddMoon={handleAddMoonToSelected}
          onChangeMassEarth={handleChangeMassEarth}
          onChangeRadiusKm={handleChangeRadiusKm}
          onChangeTemperature={handleChangeTemperature}
          onChangeRotationRate={handleChangeRotationRate}
          onApplyOrbitVelocityScale={handleApplyOrbitVelocityScale}
          onToggleRings={handleToggleRings}
          onExplodeThisPlanet={handleExplodeSelected}
          onDeleteBody={handleDeleteSelected}
        />
      )}

      {/* UNIFIED ACTION PANEL: Desktop keeps Left-Side Panel unchanged; Mobile uses Compact Bottom Contextual Tray */}
      {hudVisible &&
        (!isMobileUi
          ? rocketPanelOpen || activeTool !== 'select'
          : !mobileMenuOpen &&
            !showChart &&
            (!inspectorData || actionHiddenInspector) &&
            (rocketPanelOpen || activeTool !== 'select')) &&
        (() => {
          const bodies = bodiesRef.current;
          const allTargets = bodies.filter(
            (b) => b.kind !== 'rocket' && !b.isIncomingImpactor,
          );
          const selectedTarget =
            (selectedId
              ? allTargets.find((b) => b.id === selectedId)
              : undefined) ??
            (rocketPanelOpen
              ? allTargets.find((b) => b.id === rocketTargetId)
              : undefined) ??
            null;

          const activeTitle = rocketPanelOpen
            ? 'Roket'
            : activeTool === 'laser'
              ? 'Laser Panas'
              : activeTool === 'force'
                ? 'Dorong (Δv)'
                : activeTool === 'add'
                  ? 'Tambah Objek'
                  : activeTool === 'collide'
                    ? collideSubMode === 'meteor'
                      ? 'Tabrak Meteor'
                      : collideSubMode === 'planet'
                        ? 'Tabrak Planet'
                        : 'Tabrak 2 Objek'
                    : activeTool === 'explode'
                      ? 'Ledakkan'
                      : 'Hapus Objek';

          const ActiveToolIcon = rocketPanelOpen
            ? Rocket
            : activeTool === 'laser'
              ? Zap
              : activeTool === 'force'
                ? ArrowUpRight
                : activeTool === 'add'
                  ? Plus
                  : activeTool === 'collide'
                    ? Crosshair
                    : activeTool === 'explode'
                      ? Flame
                      : Trash2;

          const closeUnifiedActionPanel = () => {
            spaceAudio.playTogglePanel(false);
            setRocketPanelOpen(false);
            setActiveTool('select');
            setCollideFirstId(null);
            setActionCameraLocked(false);
            setActionHiddenInspector(false);
            setActionSidePanelCollapsed(false);
            if (simStateRef.current.selectedId) {
              refreshInspector(simStateRef.current.selectedId);
            }
          };

          const targetHp = selectedTarget ? Math.max(0, selectedTarget.hp ?? 100) : 0;
          const targetHits = selectedTarget ? selectedTarget.rocketHits ?? 0 : 0;
          const dmgPerShot = selectedTarget
            ? computeRocketDamage(selectedTarget, rocketVariant)
            : 0;
          const shotsNeeded =
            dmgPerShot > 0 ? Math.ceil(targetHp / dmgPerShot) : null;

          const speedKmS = computeSimVelocityToKmS(
            getImpactSpeedSim(collideSpeedPreset),
            auWorldUnitsRef.current,
          );
          const meteorProf = computeMeteorProfile(meteorKind, meteorSize);
          const planetTmpl =
            collidePlanetChoice !== 'custom'
              ? PLANET_ATTACK_TEMPLATES.find((p) => p.id === collidePlanetChoice)
              : undefined;
          const actorMassEarth =
            collideSubMode === 'meteor'
              ? meteorProf.massEarth
              : planetTmpl
                ? planetTmpl.mass
                : Math.max(0.05, Math.min(400, customPlanetMass));
          const previewE = selectedTarget
            ? (() => {
                const m1Kg = actorMassEarth * 5.9722e24;
                const m2Kg = selectedTarget.mass * 5.9722e24;
                const mRed = (m1Kg * m2Kg) / Math.max(1, m1Kg + m2Kg);
                const vMs = speedKmS * 1000;
                return 0.5 * mRed * vMs * vMs;
              })()
            : null;
          const estMeteorDmg =
            collideSubMode === 'meteor' && selectedTarget
              ? estimateMeteorImpactDamagePct(
                  meteorKind,
                  meteorSize,
                  selectedTarget.mass,
                  selectedTarget.diameterKm,
                  speedKmS,
                )
              : null;

          const mobileTrayBottomClass = mobileToolsOpen
            ? 'bottom-[calc(46px+max(0.5rem,env(safe-area-inset-bottom)))]'
            : 'bottom-[calc(42px+max(0.5rem,env(safe-area-inset-bottom)))]';

          if (isMobileUi) {
            const mobileToolPurpose = rocketPanelOpen
              ? 'Meluncurkan wahana penjelajah orbit atau roket penghancur ke target.'
              : activeTool === 'laser'
                ? 'Memanaskan dan mengiris permukaan objek dengan sinar energi terarah.'
                : activeTool === 'force'
                  ? 'Memberikan dorongan kecepatan (Δv) untuk mengubah lintasan orbit objek.'
                  : activeTool === 'add'
                    ? 'Menempatkan benda langit baru dengan orbit otomatis atau posisi diam.'
                    : activeTool === 'collide'
                      ? 'Menguji skenario tumbukan meteor, planet penabrak, atau dua objek.'
                      : activeTool === 'explode'
                        ? 'Memicu ledakan seketika pada planet, bulan, atau supernova bintang.'
                        : 'Menghapus objek dari simulasi agar tidak lagi memengaruhi gravitasi.';

            const mobileCollapsedHint = rocketPanelOpen
              ? 'Tap planet atau ruang 3D'
              : activeTool === 'laser'
                ? laserMode === 'extreme_bore'
                  ? 'Tap objek untuk bor tembus'
                  : laserMode === 'freehand_cut'
                    ? 'Tahan & tarik, lepas untuk iris'
                    : 'Tahan & arahkan sinar di objek'
                : activeTool === 'force'
                  ? 'Sentuh planet & tarik vektor'
                  : activeTool === 'add'
                    ? 'Tap ruang 3D untuk tambah'
                    : activeTool === 'collide'
                      ? 'Tap target di layar 3D'
                      : activeTool === 'explode'
                        ? 'Tap objek untuk ledakkan'
                        : 'Tap objek untuk hapus';

            if (actionSidePanelCollapsed) {
              return (
                <div
                  className={`pointer-events-auto fixed inset-x-2 ${mobileTrayBottomClass} z-[55] flex items-center justify-center gap-1.5`}
                >
                  <div className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#09152b]/95 p-1 text-white shadow-2xl backdrop-blur-md">
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.playTogglePanel(true);
                        setActionSidePanelCollapsed(false);
                      }}
                      aria-label="Buka opsi alat"
                      className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg bg-[#0f2447] px-2.5 text-[10.5px] font-bold text-white hover:bg-[#163363]"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                      <ActiveToolIcon className="h-3 w-3" />
                      <span>{activeTitle}</span>
                      <span className="hidden min-[380px]:inline font-normal text-slate-300">
                        · {mobileCollapsedHint}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={closeUnifiedActionPanel}
                      aria-label="Tutup mode aksi"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/10 text-slate-200 hover:bg-white hover:text-[#0f2447]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {rocketPanelOpen && selectedTarget && (
                    <button
                      type="button"
                      onClick={() =>
                        handleLaunchRocket('tap_target', {
                          bodyId: selectedTarget.id,
                          point: {
                            x: selectedTarget.x,
                            y: selectedTarget.y,
                            z: selectedTarget.z,
                          },
                          pointCoordSpace: 'physics',
                        })
                      }
                      className="cursor-pointer rounded-xl border border-white bg-white px-2.5 py-1.5 text-[10px] font-bold text-[#0f2447] shadow-xl hover:bg-slate-200"
                    >
                      Tembak → {selectedTarget.name}
                    </button>
                  )}

                  {!rocketPanelOpen &&
                    activeTool === 'collide' &&
                    collideSubMode !== 'manual' &&
                    selectedTarget && (
                      <button
                        type="button"
                        onClick={() => {
                          if (collideSubMode === 'meteor') {
                            handleLaunchMeteorImpact(selectedTarget.id);
                          } else {
                            handleLaunchPlanetImpact(selectedTarget.id);
                          }
                        }}
                        className="cursor-pointer rounded-xl border border-white bg-white px-2.5 py-1.5 text-[10px] font-bold text-[#0f2447] shadow-xl hover:bg-slate-200"
                      >
                        Tabrak → {selectedTarget.name}
                      </button>
                    )}
                </div>
              );
            }

            return (
              <aside
                aria-label={`Panel Aksi ${activeTitle}`}
                className={`pointer-events-auto fixed inset-x-2 ${mobileTrayBottomClass} z-[55] mx-auto max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-white/20 bg-[#09152b]/96 p-2.5 text-[10.5px] text-white shadow-2xl backdrop-blur-md ${
                  isMobileLandscape ? 'max-h-[42dvh]' : 'max-h-[38dvh]'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2 border-b border-white/15 pb-2">
                  <div className="min-w-0">
                    <h3 className="inline-flex items-center gap-1.5 font-[var(--font-display)] text-xs font-bold text-white">
                      <ActiveToolIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{activeTitle}</span>
                    </h3>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                      {mobileToolPurpose}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.playTogglePanel(false);
                        setActionSidePanelCollapsed(true);
                      }}
                      title="Perkecil opsi alat untuk membidik"
                      aria-label="Perkecil opsi alat"
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 text-[10px] font-semibold text-white hover:bg-white/20"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                      <span>Perkecil</span>
                    </button>
                    <button
                      type="button"
                      onClick={closeUnifiedActionPanel}
                      title="Tutup mode aksi"
                      aria-label="Tutup mode aksi"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/10 text-slate-200 hover:bg-white hover:text-[#0f2447]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 1. ROCKET OPTIONS */}
                {rocketPanelOpen && (
                  <div className="mt-2 space-y-2">
                    <div>
                      <span className="text-[9.5px] font-semibold tracking-wider text-slate-300 uppercase">
                        Jenis Muatan Roket
                      </span>
                      <div className="mt-1 grid grid-cols-3 gap-1">
                        {(
                          [
                            {id: 'explorer', title: 'Penjelajah', sub: '0% · Orbit'},
                            {id: 'small_destroyer', title: 'Penghancur', sub: '2–5% HP'},
                            {id: 'nuclear', title: 'Nuklir', sub: '10–20% HP'},
                          ] as const
                        ).map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setRocketVariant(v.id);
                              if (!selectedTarget) setActionSidePanelCollapsed(true);
                            }}
                            className={`flex cursor-pointer flex-col items-start gap-0.5 rounded-lg border px-2 py-1.5 text-left ${
                              rocketVariant === v.id
                                ? 'border-white bg-white font-bold text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/60 text-white hover:bg-[#0f2447]'
                            }`}
                          >
                            <span className="text-[10px] font-bold">{v.title}</span>
                            <span className="text-[9px] opacity-80">{v.sub}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <p className="rounded-lg border border-white/15 bg-[#0f2447]/55 px-2.5 py-1.5 text-[10px] leading-snug text-slate-200">
                      {predictedImpactName
                        ? `Bidikan aktif ke ${predictedImpactName} — tap layar 3D atau gunakan tombol luncur di bawah.`
                        : 'Pilih target atau tap langsung planet/ruang 3D untuk meluncurkan roket.'}
                    </p>

                    {selectedTarget && (
                      <div className="rounded-lg border border-white/15 bg-[#0f2447]/45 px-2.5 py-1.5 text-[10px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-bold text-white">
                            Target: {selectedTarget.name}
                          </span>
                          <span className="font-mono font-bold text-white">
                            Integritas {Math.round(targetHp)}%
                          </span>
                        </div>
                        <div className="mt-0.5 text-[9.5px] text-slate-300">
                          {targetHits} hantaman tercatat
                          {shotsNeeded ? ` · Perkiraan butuh ${shotsNeeded}× tembakan lagi` : ''}
                        </div>
                        {(lastRocketHitReport || selectedTarget.lastRocketHitInfo) && (
                          <p className="mt-0.5 text-[9.5px] font-medium text-slate-200">
                            {lastRocketHitReport ?? selectedTarget.lastRocketHitInfo}
                          </p>
                        )}
                      </div>
                    )}

                    {!selectedTarget && lastRocketHitReport && (
                      <p className="rounded-lg border border-white/15 bg-[#0f2447]/45 px-2.5 py-1 text-[9.5px] font-medium text-slate-200">
                        {lastRocketHitReport}
                      </p>
                    )}

                    {selectedTarget ? (
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleLaunchRocket('tap_target', {
                              bodyId: selectedTarget.id,
                              point: {
                                x: selectedTarget.x,
                                y: selectedTarget.y,
                                z: selectedTarget.z,
                              },
                              pointCoordSpace: 'physics',
                            })
                          }
                          className="w-full cursor-pointer rounded-xl bg-white py-1.5 text-[11px] font-bold text-[#0f2447] hover:bg-slate-200"
                        >
                          Luncurkan ke {selectedTarget.name}
                        </button>
                        {rocketVariant === 'explorer' &&
                          selectedTarget.kind !== 'sun' &&
                          selectedTarget.kind !== 'blackhole' && (
                            <button
                              type="button"
                              onClick={() => handleLaunchRocket('planet_orbit')}
                              className="w-full cursor-pointer rounded-xl border border-white/25 bg-[#0f2447] py-1.5 text-[10.5px] font-bold text-white hover:bg-[#163363]"
                            >
                              Masuk Orbit {selectedTarget.name}
                            </button>
                          )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          spaceAudio.playTogglePanel(false);
                          setActionSidePanelCollapsed(true);
                        }}
                        className="w-full cursor-pointer rounded-xl border border-white/25 bg-[#0f2447] py-1.5 text-[10.5px] font-bold text-white"
                      >
                        Bidik di Layar 3D →
                      </button>
                    )}
                  </div>
                )}

                {/* 2. LASER & FORCE OPTIONS */}
                {!rocketPanelOpen && (activeTool === 'laser' || activeTool === 'force') && (
                  <div className="mt-2 space-y-2">
                    {activeTool === 'laser' && (
                      <>
                        <div className="space-y-1">
                          <span className="text-[9.5px] font-semibold tracking-wider text-slate-300 uppercase">
                            Mode Laser
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                {id: 'normal', label: 'Normal'},
                                {id: 'extreme_bore', label: 'Ekstrem'},
                                {id: 'freehand_cut', label: 'Iris Bebas'},
                              ] as const
                            ).map((modeOpt) => (
                              <button
                                key={modeOpt.id}
                                type="button"
                                onClick={() => {
                                  spaceAudio.playPresetSelect('variant');
                                  setLaserMode(modeOpt.id);
                                }}
                                className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold ${
                                  laserMode === modeOpt.id
                                    ? 'border-white bg-white font-bold text-[#0f2447]'
                                    : 'border-white/15 bg-[#0f2447]/60 text-white'
                                }`}
                              >
                                {modeOpt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9.5px] font-semibold tracking-wider text-slate-300 uppercase">
                            Spektrum Sinar Laser
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                spaceAudio.playPresetSelect('variant');
                                setLaserColor('red');
                              }}
                              className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[10px] font-semibold ${
                                laserColor === 'red'
                                  ? 'border-white bg-white font-bold text-[#0f2447]'
                                  : 'border-white/15 bg-[#0f2447]/60 text-white'
                              }`}
                            >
                              Merah · Termal
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                spaceAudio.playPresetSelect('variant');
                                setLaserColor('blue');
                              }}
                              className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[10px] font-semibold ${
                                laserColor === 'blue'
                                  ? 'border-white bg-white font-bold text-[#0f2447]'
                                  : 'border-white/15 bg-[#0f2447]/60 text-white'
                              }`}
                            >
                              Biru · Energi Tinggi
                            </button>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[9.5px]">
                            <span className="font-semibold tracking-wider text-slate-300 uppercase">
                              Lebar Sinar
                            </span>
                            <span className="font-mono font-bold text-white">
                              {laserBeamWidth.toFixed(2)}×
                            </span>
                          </div>
                          <input
                            type="range"
                            min={LASER_BEAM_WIDTH_MIN}
                            max={LASER_BEAM_WIDTH_MAX}
                            step={0.05}
                            value={laserBeamWidth}
                            onChange={(e) =>
                              setLaserBeamWidth(clampLaserBeamWidth(Number(e.target.value)))
                            }
                            aria-label="Lebar Sinar Laser"
                            className="h-1.5 w-full cursor-pointer accent-white"
                          />
                        </div>
                        {laserMode === 'extreme_bore' && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[9.5px]">
                              <span className="font-semibold tracking-wider text-slate-300 uppercase">
                                Diameter Bor
                              </span>
                              <span className="font-mono font-bold text-white">
                                {Math.round(laserBoreDiameter * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={LASER_BORE_DIAMETER_MIN}
                              max={LASER_BORE_DIAMETER_MAX}
                              step={0.01}
                              value={laserBoreDiameter}
                              onChange={(e) =>
                                setLaserBoreDiameter(
                                  clampLaserBoreDiameter(Number(e.target.value)),
                                )
                              }
                              aria-label="Diameter Bor Laser"
                              className="h-1.5 w-full cursor-pointer accent-white"
                            />
                          </div>
                        )}
                      </>
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[9.5px]">
                        <span className="font-semibold tracking-wider text-slate-300 uppercase">
                          {activeTool === 'laser' ? 'Daya Tembak Laser' : 'Kekuatan Dorong (Δv)'}
                        </span>
                        <span className="font-mono font-bold text-white">
                          {TOOL_POWER_LABELS[toolPowerLevel].mult}×
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(['low', 'medium', 'high'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setToolPowerLevel(lvl);
                              setActionSidePanelCollapsed(true);
                            }}
                            className={`flex cursor-pointer items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-semibold ${
                              toolPowerLevel === lvl
                                ? 'border-white bg-white font-bold text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/60 text-white'
                            }`}
                          >
                            <span className="truncate">{TOOL_POWER_LABELS[lvl].label}</span>
                            <span className="shrink-0 font-mono text-[9.5px] opacity-80">
                              {TOOL_POWER_LABELS[lvl].mult}×
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="rounded-lg border border-white/15 bg-[#0f2447]/55 px-2.5 py-1.5 text-[10px] leading-snug text-slate-200">
                      {activeTool === 'laser'
                        ? laserMode === 'extreme_bore'
                          ? 'Sentuh atau bidik permukaan objek untuk menembakkan bor laser menembus 3D.'
                          : laserMode === 'freehand_cut'
                            ? 'Tahan & geser lintasan di objek; belahan terjadi saat jari dilepas.'
                            : 'Tahan & arahkan sinar untuk memanaskan dan mengikis permukaan objek.'
                        : 'Sentuh objek lalu tarik garis arah vektor di layar 3D untuk mengubah kecepatan orbit (Δv).'}
                    </p>
                    {selectedTarget && actionCameraLocked && (
                      <button
                        type="button"
                        onClick={handleUnlockActionCamera}
                        className="w-full cursor-pointer rounded-xl bg-white py-1.5 text-[10.5px] font-bold text-[#0f2447] hover:bg-slate-200"
                      >
                        Lihat Info {selectedTarget.name}
                      </button>
                    )}
                  </div>
                )}

                {/* 3. ADD OBJECT OPTIONS */}
                {!rocketPanelOpen && activeTool === 'add' && (
                  <div className="mt-2 space-y-2">
                    <div>
                      <span className="text-[9.5px] font-semibold tracking-wider text-slate-300 uppercase">
                        Kategori Objek
                      </span>
                      <div className="mt-1 flex items-center gap-1 overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {(
                          [
                            {id: 'rocky_planet', label: 'Planet Batu'},
                            {id: 'gas_planet', label: 'Planet Gas'},
                            {id: 'moon', label: 'Bulan'},
                            {id: 'asteroid', label: 'Asteroid'},
                            {id: 'star', label: 'Bintang'},
                            {id: 'blackhole', label: 'Black Hole'},
                          ] as const
                        ).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect(
                                item.id === 'blackhole' ? 'blackhole' : 'variant',
                              );
                              setAddSubType(item.id);
                            }}
                            className={`shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap ${
                              addSubType === item.id
                                ? 'border-white bg-white font-bold text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/60 text-white'
                            }`}
                          >
                            + {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain border-t border-white/15 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {addSubType === 'rocky_planet' &&
                        ROCKY_PLANET_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setRockyPresetId(p.id);
                              setActionSidePanelCollapsed(true);
                            }}
                            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left whitespace-nowrap ${
                              rockyPresetId === p.id
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            <span className="text-[10px] font-bold">{p.shortLabel}</span>
                            <span className="text-[9px] opacity-80">{p.badge}</span>
                          </button>
                        ))}
                      {addSubType === 'gas_planet' &&
                        GAS_PLANET_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setGasPresetId(p.id);
                              setActionSidePanelCollapsed(true);
                            }}
                            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left whitespace-nowrap ${
                              gasPresetId === p.id
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            <span className="text-[10px] font-bold">{p.shortLabel}</span>
                            <span className="text-[9px] opacity-80">{p.badge}</span>
                          </button>
                        ))}
                      {addSubType === 'star' &&
                        STAR_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setStarPresetId(p.id);
                              setActionSidePanelCollapsed(true);
                            }}
                            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left whitespace-nowrap ${
                              starPresetId === p.id
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            <span className="text-[10px] font-bold">{p.shortLabel}</span>
                            <span className="text-[9px] opacity-80">{p.badge}</span>
                          </button>
                        ))}
                      {addSubType === 'blackhole' &&
                        BLACK_HOLE_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('blackhole');
                              setBlackHolePresetId(p.id);
                              setActionSidePanelCollapsed(true);
                            }}
                            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left whitespace-nowrap ${
                              blackHolePresetId === p.id
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            <span className="text-[10px] font-bold">{p.shortLabel}</span>
                            <span className="text-[9px] opacity-80">{p.badge}</span>
                          </button>
                        ))}
                      {addSubType === 'moon' &&
                        MOON_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setMoonPresetId(p.id);
                              setActionSidePanelCollapsed(true);
                            }}
                            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left whitespace-nowrap ${
                              moonPresetId === p.id
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            <span className="text-[10px] font-bold">{p.shortLabel}</span>
                            <span className="text-[9px] opacity-80">{p.badge}</span>
                          </button>
                        ))}
                      {addSubType === 'asteroid' &&
                        ASTEROID_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setAsteroidPresetId(p.id);
                              setActionSidePanelCollapsed(true);
                            }}
                            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left whitespace-nowrap ${
                              asteroidPresetId === p.id
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            <span className="text-[10px] font-bold">{p.shortLabel}</span>
                            <span className="text-[9px] opacity-80">{p.badge}</span>
                          </button>
                        ))}
                    </div>

                    {addSubType === 'blackhole' &&
                      (() => {
                        const selBh = BLACK_HOLE_PRESETS.find(
                          (bh) => bh.id === blackHolePresetId,
                        );
                        return selBh ? (
                          <div className="rounded-lg border border-white/20 bg-[#0f2447]/65 px-2.5 py-1.5 text-[9.5px] text-white">
                            <div className="font-bold">
                              {selBh.label} · {selBh.realMassSolarLabel}
                            </div>
                            <div className="text-slate-200">
                              Radius Schwarzschild: {selBh.schwarzschildLabel}
                            </div>
                            <p className="mt-0.5 text-slate-300">{selBh.astronomicalDesc}</p>
                          </div>
                        ) : null;
                      })()}

                    <div className="space-y-1 border-t border-white/15 pt-1.5">
                      <span className="text-[9.5px] font-semibold tracking-wider text-slate-300 uppercase">
                        Kecepatan Awal Saat Ditempatkan
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playUiToggle(true);
                            setSpawnVelocityMode('orbit');
                          }}
                          className={`cursor-pointer rounded-lg border py-1 text-[10px] font-semibold ${
                            spawnVelocityMode === 'orbit'
                              ? 'border-white bg-white font-bold text-[#0f2447]'
                              : 'border-white/15 bg-[#0f2447]/50 text-white'
                          }`}
                        >
                          Orbit Otomatis
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playUiToggle(false);
                            setSpawnVelocityMode('zero');
                          }}
                          className={`cursor-pointer rounded-lg border py-1 text-[10px] font-semibold ${
                            spawnVelocityMode === 'zero'
                              ? 'border-white bg-white font-bold text-[#0f2447]'
                              : 'border-white/15 bg-[#0f2447]/50 text-white'
                          }`}
                        >
                          Diam (v = 0)
                        </button>
                      </div>
                      <p className="text-[9.5px] leading-snug text-slate-300">
                        {spawnVelocityMode === 'zero'
                          ? 'Objek ditempatkan tanpa kecepatan awal sehingga langsung jatuh oleh gravitasi. Tap ruang 3D untuk meletakkan.'
                          : 'Kecepatan orbit dihitung otomatis terhadap bintang pusat. Tap ruang 3D untuk meletakkan.'}
                      </p>
                    </div>
                  </div>
                )}

                {/* 4. COLLIDE OPTIONS */}
                {!rocketPanelOpen && activeTool === 'collide' && (
                  <div className="mt-2 space-y-2">
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          {id: 'meteor', label: 'Meteor'},
                          {id: 'planet', label: 'Planet'},
                          {id: 'manual', label: '2 Objek'},
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            spaceAudio.playUiTabSwitch();
                            setCollideFirstId(
                              tab.id === 'manual' ? simStateRef.current.selectedId : null,
                            );
                            setCollideSubMode(tab.id);
                          }}
                          className={`cursor-pointer rounded-lg border py-1 text-[10px] font-bold ${
                            collideSubMode === tab.id
                              ? 'border-white bg-white text-[#0f2447]'
                              : 'border-white/15 bg-[#0f2447]/60 text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {collideSubMode === 'meteor' && (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-4 gap-1">
                          {(
                            [
                              {id: 'stone', label: 'Batu'},
                              {id: 'iron', label: 'Besi'},
                              {id: 'ice', label: 'Es'},
                              {id: 'comet', label: 'Komet'},
                            ] as const
                          ).map((k) => (
                            <button
                              key={k.id}
                              type="button"
                              onClick={() => {
                                spaceAudio.playPresetSelect('variant');
                                setMeteorKind(k.id);
                              }}
                              className={`cursor-pointer rounded-lg border py-1 text-[9.5px] font-semibold ${
                                meteorKind === k.id
                                  ? 'border-white bg-white font-bold text-[#0f2447]'
                                  : 'border-white/15 bg-[#0f2447]/50 text-white'
                              }`}
                            >
                              {k.label}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {(
                            [
                              {id: 'small', label: '~10m'},
                              {id: 'medium', label: '~100m'},
                              {id: 'large', label: '~1km'},
                              {id: 'giant', label: '~10km'},
                            ] as const
                          ).map((sz) => (
                            <button
                              key={sz.id}
                              type="button"
                              onClick={() => {
                                spaceAudio.playPresetSelect('variant');
                                setMeteorSize(sz.id);
                              }}
                              className={`cursor-pointer rounded-lg border py-1 text-[9.5px] font-semibold ${
                                meteorSize === sz.id
                                  ? 'border-white bg-white font-bold text-[#0f2447]'
                                  : 'border-white/15 bg-[#0f2447]/50 text-white'
                              }`}
                            >
                              {sz.label}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              {id: 'slow', label: 'Pelan'},
                              {id: 'medium', label: 'Sedang'},
                              {id: 'fast', label: 'Kencang'},
                            ] as const
                          ).map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => {
                                spaceAudio.playPresetSelect('variant');
                                setCollideSpeedPreset(sp.id);
                              }}
                              className={`cursor-pointer rounded-lg border py-1 text-[9.5px] font-semibold ${
                                collideSpeedPreset === sp.id
                                  ? 'border-white bg-white font-bold text-[#0f2447]'
                                  : 'border-white/15 bg-[#0f2447]/50 text-white'
                              }`}
                            >
                              {sp.label}
                            </button>
                          ))}
                        </div>
                        <div className="rounded-lg border border-white/15 bg-[#0f2447]/55 px-2.5 py-1.5 font-mono text-[9.5px] text-slate-200">
                          <div>
                            Massa: {formatSciSuperscript(formatSci(meteorProf.massEarth * 5.9722e24))} kg · {speedKmS.toFixed(1)} km/s
                          </div>
                          {estMeteorDmg !== null && (
                            <div>Perkiraan Kerusakan: ~{estMeteorDmg.damagePct}% HP</div>
                          )}
                          {previewE !== null && (
                            <div>Energi Kinetik: ~{formatSciSuperscript(formatSci(previewE))} J</div>
                          )}
                        </div>
                        {selectedTarget ? (
                          <button
                            type="button"
                            onClick={() => handleLaunchMeteorImpact(selectedTarget.id)}
                            className="w-full cursor-pointer rounded-xl bg-white py-1.5 text-[11px] font-bold text-[#0f2447] hover:bg-slate-200"
                          >
                            Tabrak ke {selectedTarget.name}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              spaceAudio.playTogglePanel(false);
                              setActionSidePanelCollapsed(true);
                            }}
                            className="w-full cursor-pointer rounded-xl border border-white/25 bg-[#0f2447] py-1.5 text-[10.5px] font-bold text-white"
                          >
                            Bidik di Layar 3D →
                          </button>
                        )}
                      </div>
                    )}

                    {collideSubMode === 'planet' && (
                      <div className="space-y-1.5">
                        <select
                          value={collidePlanetChoice}
                          onChange={(e) => {
                            spaceAudio.playPresetSelect('variant');
                            setCollidePlanetChoice(e.target.value);
                          }}
                          className="w-full rounded-lg border border-white/20 bg-[#0f2447] px-2 py-1.5 text-[10.5px] text-white"
                        >
                          {PLANET_ATTACK_TEMPLATES.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.mass} M⊕)
                            </option>
                          ))}
                          <option value="custom">Planet Kustom...</option>
                        </select>

                        {collidePlanetChoice === 'custom' && (
                          <div className="space-y-1.5 rounded-lg border border-white/15 bg-[#0f2447]/45 p-2">
                            <div className="flex justify-between text-[10px] text-slate-200">
                              <span>Massa Penabrak</span>
                              <span className="font-mono font-bold text-white">
                                {customPlanetMass.toFixed(1)} M⊕
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.1}
                              max={120}
                              step={0.1}
                              value={customPlanetMass}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                spaceAudio.playSliderTick(v / 120);
                                setCustomPlanetMass(v);
                              }}
                              className="h-1.5 w-full cursor-pointer accent-white"
                            />
                            <div className="grid grid-cols-3 gap-1">
                              {(
                                [
                                  {id: 'rocky', label: 'Batu'},
                                  {id: 'gas', label: 'Gas'},
                                  {id: 'ice_ring', label: 'Cincin'},
                                ] as const
                              ).map((st) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => {
                                    spaceAudio.playPresetSelect('variant');
                                    setCustomPlanetStyle(st.id);
                                  }}
                                  className={`cursor-pointer rounded-md border py-1 text-[9.5px] font-semibold ${
                                    customPlanetStyle === st.id
                                      ? 'border-white bg-white font-bold text-[#0f2447]'
                                      : 'border-white/15 bg-[#0f2447]/50 text-white'
                                  }`}
                                >
                                  {st.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              {id: 'slow', label: 'Pelan'},
                              {id: 'medium', label: 'Sedang'},
                              {id: 'fast', label: 'Kencang'},
                            ] as const
                          ).map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => {
                                spaceAudio.playPresetSelect('variant');
                                setCollideSpeedPreset(sp.id);
                              }}
                              className={`cursor-pointer rounded-lg border py-1 text-[9.5px] font-semibold ${
                                collideSpeedPreset === sp.id
                                  ? 'border-white bg-white font-bold text-[#0f2447]'
                                  : 'border-white/15 bg-[#0f2447]/50 text-white'
                              }`}
                            >
                              {sp.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setCollisionMode('merge');
                            }}
                            className={`cursor-pointer rounded-lg border py-1 text-[10px] font-bold ${
                              collisionMode === 'merge'
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            Gabung Massa
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setCollisionMode('bounce');
                            }}
                            className={`cursor-pointer rounded-lg border py-1 text-[10px] font-bold ${
                              collisionMode === 'bounce'
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            Pantulan Elastis
                          </button>
                        </div>

                        <div className="rounded-lg border border-white/15 bg-[#0f2447]/55 px-2.5 py-1.5 font-mono text-[9.5px] text-slate-200">
                          <div>
                            m = {actorMassEarth} M⊕ · {speedKmS.toFixed(1)} km/s
                          </div>
                          {previewE !== null && (
                            <div>E ≈ {formatSciSuperscript(formatSci(previewE))} J</div>
                          )}
                        </div>

                        {selectedTarget ? (
                          <button
                            type="button"
                            onClick={() => handleLaunchPlanetImpact(selectedTarget.id)}
                            className="w-full cursor-pointer rounded-xl bg-white py-1.5 text-[11px] font-bold text-[#0f2447] hover:bg-slate-200"
                          >
                            Tabrak ke {selectedTarget.name}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              spaceAudio.playTogglePanel(false);
                              setActionSidePanelCollapsed(true);
                            }}
                            className="w-full cursor-pointer rounded-xl border border-white/25 bg-[#0f2447] py-1.5 text-[10.5px] font-bold text-white"
                          >
                            Bidik di Layar 3D →
                          </button>
                        )}
                      </div>
                    )}

                    {collideSubMode === 'manual' && (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setCollisionMode('merge');
                            }}
                            className={`cursor-pointer rounded-lg border py-1 text-[10px] font-bold ${
                              collisionMode === 'merge'
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            Gabung Massa
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setCollisionMode('bounce');
                            }}
                            className={`cursor-pointer rounded-lg border py-1 text-[10px] font-bold ${
                              collisionMode === 'bounce'
                                ? 'border-white bg-white text-[#0f2447]'
                                : 'border-white/15 bg-[#0f2447]/50 text-white'
                            }`}
                          >
                            Pantulan Elastis
                          </button>
                        </div>
                        <p className="rounded-lg border border-white/15 bg-[#0f2447]/55 px-2.5 py-1.5 text-[10px] leading-snug text-slate-200">
                          {selectedTarget || collideFirstId
                            ? 'Objek pertama siap — tap objek kedua atau ruang 3D untuk mengarahkannya.'
                            : 'Tap objek pertama lalu tap objek kedua di layar 3D untuk menabrakkan.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playTogglePanel(false);
                            setActionSidePanelCollapsed(true);
                          }}
                          className="w-full cursor-pointer rounded-xl border border-white/25 bg-[#0f2447] py-1.5 text-[10.5px] font-bold text-white"
                        >
                          Bidik di Layar 3D →
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. EXPLODE / DELETE SIMPLE CARD */}
                {!rocketPanelOpen && (activeTool === 'explode' || activeTool === 'delete') && (
                  <div className="mt-2 space-y-1.5">
                    <p className="rounded-lg border border-white/15 bg-[#0f2447]/55 px-2.5 py-1.5 text-[10px] leading-snug text-slate-200">
                      {activeTool === 'explode'
                        ? 'Tap langsung planet atau bintang di layar 3D untuk meledakkannya seketika.'
                        : 'Tap objek mana pun di layar 3D untuk menghapusnya permanen dari simulasi.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.playTogglePanel(false);
                        setActionSidePanelCollapsed(true);
                      }}
                      className="w-full cursor-pointer rounded-xl border border-white/25 bg-[#0f2447] py-1.5 text-[10.5px] font-bold text-white"
                    >
                      Bidik di Layar 3D →
                    </button>
                  </div>
                )}
              </aside>
            );
          }

          if (actionSidePanelCollapsed) {
            return (
              <div
                onTouchStart={(e) => {
                  actionPanelSwipeXRef.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  const startX = actionPanelSwipeXRef.current;
                  const endX = e.changedTouches[0]?.clientX;
                  actionPanelSwipeXRef.current = null;
                  if (startX !== null && endX !== undefined && endX - startX > 22) {
                    setActionSidePanelCollapsed(false);
                  }
                }}
                className={
                  isMobileUi
                    ? `pointer-events-auto fixed inset-x-2 ${mobileTrayBottomClass} z-[55] flex items-center justify-center gap-1.5`
                    : 'pointer-events-auto fixed bottom-16 left-3 z-[55] flex flex-col items-start gap-1'
                }
              >
                <div className="flex items-center gap-1 rounded-xl border border-amber-400/45 bg-[#0a0f22]/94 p-1 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      spaceAudio.playTogglePanel(true);
                      setActionSidePanelCollapsed(false);
                    }}
                    aria-label={isMobileUi ? 'Buka opsi alat' : 'Buka panel aksi samping'}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2 text-[10.5px] font-bold text-amber-200 hover:bg-[#28018a] hover:text-white"
                  >
                    {isMobileUi ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    <ActiveToolIcon className="h-3 w-3" />
                    <span>{activeTitle}</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeUnifiedActionPanel}
                    aria-label="Tutup mode aksi"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {rocketPanelOpen && selectedTarget && (
                  <button
                    type="button"
                    onClick={() =>
                      handleLaunchRocket('tap_target', {
                        bodyId: selectedTarget.id,
                        point: {
                          x: selectedTarget.x,
                          y: selectedTarget.y,
                          z: selectedTarget.z,
                        },
                        pointCoordSpace: 'physics',
                      })
                    }
                    className="cursor-pointer rounded-xl bg-amber-500 px-2.5 py-1.5 text-[10px] font-bold text-slate-950 shadow-xl hover:bg-amber-400"
                  >
                    Tembak → {selectedTarget.name}
                  </button>
                )}

                {!rocketPanelOpen &&
                  activeTool === 'collide' &&
                  collideSubMode !== 'manual' &&
                  selectedTarget && (
                    <button
                      type="button"
                      onClick={() => {
                        if (collideSubMode === 'meteor') {
                          handleLaunchMeteorImpact(selectedTarget.id);
                        } else {
                          handleLaunchPlanetImpact(selectedTarget.id);
                        }
                      }}
                      className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[10px] font-bold shadow-xl ${
                        collideSubMode === 'meteor'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      Tabrak → {selectedTarget.name}
                    </button>
                  )}
              </div>
            );
          }

          return (
            <aside
              aria-label={`Panel Aksi ${activeTitle}`}
              onTouchStart={(e) => {
                actionPanelSwipeXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const startX = actionPanelSwipeXRef.current;
                const endX = e.changedTouches[0]?.clientX;
                actionPanelSwipeXRef.current = null;
                if (startX !== null && endX !== undefined && startX - endX > 26) {
                  setActionSidePanelCollapsed(true);
                }
              }}
              className="pointer-events-auto fixed bottom-16 left-3 z-[55] max-h-[calc(100dvh-230px)] w-[238px] overflow-y-auto overscroll-contain rounded-2xl border border-violet-400/35 bg-[#0a0f22]/94 p-2.5 text-[11px] shadow-2xl"
            >
              {/* Tray / Side Panel Header */}
              <div className="flex items-center justify-between gap-1 border-b border-white/10 pb-1.5">
                <h3 className="inline-flex min-w-0 items-center gap-1 font-[var(--font-display)] font-bold text-amber-200">
                  <ActiveToolIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{activeTitle}</span>
                </h3>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      spaceAudio.playTogglePanel(false);
                      setActionSidePanelCollapsed(true);
                    }}
                    title={isMobileUi ? 'Perkecil opsi alat untuk membidik' : 'Perkecil panel ke pinggir untuk membidik'}
                    aria-label={isMobileUi ? 'Perkecil opsi alat' : 'Perkecil panel ke pinggir'}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-[#28018a]"
                  >
                    {isMobileUi ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronLeft className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={closeUnifiedActionPanel}
                    title="Tutup mode aksi"
                    aria-label="Tutup mode aksi"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* 1. ROCKET OPTIONS */}
              {rocketPanelOpen && (
                <div className="mt-2 space-y-1.5">
                  <div className={isMobileUi ? 'grid grid-cols-3 gap-1' : 'grid grid-cols-1 gap-1'}>
                    {(
                      [
                        {id: 'explorer', title: 'Penjelajah', sub: 'Orbit · 0%'},
                        {id: 'small_destroyer', title: 'Penghancur', sub: '2-5% HP'},
                        {id: 'nuclear', title: 'Nuklir', sub: '10-20% HP'},
                      ] as const
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          spaceAudio.playPresetSelect('variant');
                          setRocketVariant(v.id);
                          if (isMobileUi && !selectedTarget) {
                            setActionSidePanelCollapsed(true);
                          }
                        }}
                        className={`flex cursor-pointer rounded-lg px-2 py-1 ${
                          isMobileUi
                            ? 'flex-col items-start gap-0.5 text-left'
                            : 'items-center justify-between text-left'
                        } ${
                          rocketVariant === v.id
                            ? 'bg-amber-500 font-bold text-slate-950'
                            : 'bg-white/10 text-slate-200 hover:bg-white/15'
                        }`}
                      >
                        <span className="text-[10px] font-bold">{v.title}</span>
                        <span className="text-[9px] opacity-85">{v.sub}</span>
                      </button>
                    ))}
                  </div>

                  <p className="rounded-lg bg-sky-500/15 px-1.5 py-1 text-[9.5px] leading-snug text-sky-200">
                    {predictedImpactName
                      ? `Bidikan: ${predictedImpactName} — tap layar 3D untuk menembak.`
                      : 'Tap planet atau ruang 3D untuk menembak.'}
                  </p>

                  {selectedTarget && (
                    <div className="rounded-lg bg-white/[0.06] px-2 py-1 text-[9.5px] text-slate-200">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-semibold">{selectedTarget.name}</span>
                        <span className="font-mono text-amber-200">{Math.round(targetHp)}%</span>
                      </div>
                      <div className="text-[9px] text-slate-400">
                        {targetHits} hit{shotsNeeded ? ` (${shotsNeeded}x lagi)` : ''}
                      </div>
                      {(lastRocketHitReport || selectedTarget.lastRocketHitInfo) && (
                        <p className="mt-0.5 text-[9px] font-medium text-amber-200">
                          {lastRocketHitReport ?? selectedTarget.lastRocketHitInfo}
                        </p>
                      )}
                    </div>
                  )}

                  {!selectedTarget && lastRocketHitReport && (
                    <p className="rounded-lg bg-amber-500/15 px-2 py-1 text-[9.5px] font-medium text-amber-200">
                      {lastRocketHitReport}
                    </p>
                  )}

                  {selectedTarget ? (
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleLaunchRocket('tap_target', {
                            bodyId: selectedTarget.id,
                            point: {
                              x: selectedTarget.x,
                              y: selectedTarget.y,
                              z: selectedTarget.z,
                            },
                            pointCoordSpace: 'physics',
                          })
                        }
                        className="w-full cursor-pointer rounded-xl bg-amber-500 py-1.5 text-[10.5px] font-bold text-slate-950 hover:bg-amber-400"
                      >
                        Tembak ke {selectedTarget.name}
                      </button>
                      {rocketVariant === 'explorer' &&
                        selectedTarget.kind !== 'sun' &&
                        selectedTarget.kind !== 'blackhole' && (
                          <button
                            type="button"
                            onClick={() => handleLaunchRocket('planet_orbit')}
                            className="w-full cursor-pointer rounded-xl bg-sky-500/25 py-1 text-[10px] font-bold text-sky-200 ring-1 ring-sky-400/40"
                          >
                            Orbit ke {selectedTarget.name}
                          </button>
                        )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.playTogglePanel(false);
                        setActionSidePanelCollapsed(true);
                      }}
                      className="w-full cursor-pointer rounded-xl bg-sky-500/25 py-1 text-[10px] font-bold text-sky-200 ring-1 ring-sky-400/40"
                    >
                      Bidik di Layar 3D →
                    </button>
                  )}
                </div>
              )}

              {/* 2. LASER & FORCE OPTIONS */}
              {!rocketPanelOpen && (activeTool === 'laser' || activeTool === 'force') && (
                <div className="mt-2 space-y-2">
                  {activeTool === 'laser' && (
                    <>
                      <div className="space-y-1">
                        <span className="text-[9.5px] font-semibold text-slate-300">
                          Mode Laser:
                        </span>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              {id: 'normal', label: 'Normal'},
                              {id: 'extreme_bore', label: 'Ekstrem'},
                              {id: 'freehand_cut', label: 'Iris Bebas'},
                            ] as const
                          ).map((modeOpt) => (
                            <button
                              key={modeOpt.id}
                              type="button"
                              onClick={() => {
                                spaceAudio.playPresetSelect('variant');
                                setLaserMode(modeOpt.id);
                              }}
                              className={`cursor-pointer rounded-lg px-1 py-1 text-[10px] font-semibold ${
                                laserMode === modeOpt.id
                                  ? laserColor === 'blue'
                                    ? 'bg-sky-600 text-white ring-1 ring-sky-300'
                                    : 'bg-rose-600 text-white ring-1 ring-rose-300'
                                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
                              }`}
                            >
                              {modeOpt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9.5px] font-semibold text-slate-300">
                          Jenis Sinar Laser:
                        </span>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setLaserColor('red');
                            }}
                            className={`cursor-pointer rounded-lg py-1 text-[10px] font-semibold ${
                              laserColor === 'red'
                                ? 'bg-rose-600 text-white ring-1 ring-rose-300'
                                : 'bg-white/10 text-slate-200 hover:bg-white/20'
                            }`}
                          >
                            Merah
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setLaserColor('blue');
                            }}
                            className={`cursor-pointer rounded-lg py-1 text-[10px] font-semibold ${
                              laserColor === 'blue'
                                ? 'bg-sky-600 text-white ring-1 ring-sky-300'
                                : 'bg-white/10 text-slate-200 hover:bg-white/20'
                            }`}
                          >
                            Biru
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[9.5px]">
                          <span className="font-semibold text-slate-300">Lebar Sinar:</span>
                          <span className="font-mono font-bold text-white">
                            {laserBeamWidth.toFixed(2)}×
                          </span>
                        </div>
                        <input
                          type="range"
                          min={LASER_BEAM_WIDTH_MIN}
                          max={LASER_BEAM_WIDTH_MAX}
                          step={0.05}
                          value={laserBeamWidth}
                          onChange={(e) =>
                            setLaserBeamWidth(clampLaserBeamWidth(Number(e.target.value)))
                          }
                          aria-label="Lebar Sinar Laser"
                          className="h-1.5 w-full cursor-pointer accent-sky-400"
                        />
                      </div>
                      {laserMode === 'extreme_bore' && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[9.5px]">
                            <span className="font-semibold text-slate-300">Diameter Bor:</span>
                            <span className="font-mono font-bold text-white">
                              {Math.round(laserBoreDiameter * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={LASER_BORE_DIAMETER_MIN}
                            max={LASER_BORE_DIAMETER_MAX}
                            step={0.01}
                            value={laserBoreDiameter}
                            onChange={(e) =>
                              setLaserBoreDiameter(
                                clampLaserBoreDiameter(Number(e.target.value)),
                              )
                            }
                            aria-label="Diameter Bor Laser"
                            className="h-1.5 w-full cursor-pointer accent-rose-400"
                          />
                        </div>
                      )}
                    </>
                  )}
                  <div className="space-y-1">
                    <span className="text-[9.5px] font-semibold text-slate-300">
                      {activeTool === 'laser' ? 'Daya Tembak Laser:' : 'Kekuatan Dorong (Δv):'}
                    </span>
                    <div className={isMobileUi ? 'grid grid-cols-3 gap-1' : 'grid grid-cols-1 gap-1'}>
                      {(['low', 'medium', 'high'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setToolPowerLevel(lvl);
                            if (isMobileUi) setActionSidePanelCollapsed(true);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold ${
                            toolPowerLevel === lvl
                              ? activeTool === 'laser'
                                ? laserColor === 'blue'
                                  ? 'bg-sky-600 text-white ring-1 ring-sky-300'
                                  : 'bg-rose-600 text-white ring-1 ring-rose-300'
                                : 'bg-[#28018a] text-white ring-1 ring-violet-300'
                              : 'bg-white/10 text-slate-200 hover:bg-white/20'
                          }`}
                        >
                          <span className="truncate">{TOOL_POWER_LABELS[lvl].label}</span>
                          <span className="shrink-0 font-mono text-[9.5px] opacity-85">
                            {TOOL_POWER_LABELS[lvl].mult}×
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="rounded-lg bg-white/5 px-2 py-1 text-[9.5px] leading-snug text-slate-300">
                    {activeTool === 'laser'
                      ? laserMode === 'extreme_bore'
                        ? 'Klik atau bidik objek di layar 3D untuk melubangi tembus seketika.'
                        : laserMode === 'freehand_cut'
                          ? 'Tahan & gambar lintasan bebas di objek; planet terbelah saat dilepas.'
                          : 'Tahan & arahkan sinar ke objek untuk memanaskan dan membakar permukaannya.'
                      : 'Klik planet & tarik garis vektor untuk memberi dorongan Δv.'}
                  </p>
                  {selectedTarget && actionCameraLocked && (
                    <button
                      type="button"
                      onClick={handleUnlockActionCamera}
                      className="w-full cursor-pointer rounded-xl bg-amber-500/90 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-400"
                    >
                      Lihat Info {selectedTarget.name}
                    </button>
                  )}
                </div>
              )}

              {/* 3. ADD OBJECT OPTIONS */}
              {!rocketPanelOpen && activeTool === 'add' && (
                <div className="mt-2 space-y-1.5">
                  <div
                    className={
                      isMobileUi
                        ? 'flex items-center gap-1 overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
                        : 'grid grid-cols-2 gap-1'
                    }
                  >
                    {(
                      [
                        {id: 'rocky_planet', label: 'Planet Batu'},
                        {id: 'gas_planet', label: 'Planet Gas'},
                        {id: 'moon', label: 'Bulan'},
                        {id: 'asteroid', label: 'Asteroid'},
                        {id: 'star', label: 'Bintang'},
                        {id: 'blackhole', label: 'Black Hole'},
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          spaceAudio.playPresetSelect(
                            item.id === 'blackhole' ? 'blackhole' : 'variant',
                          );
                          setAddSubType(item.id);
                        }}
                        className={`cursor-pointer rounded-lg px-2 py-1 text-[9.5px] font-semibold ${
                          isMobileUi ? 'shrink-0 whitespace-nowrap' : ''
                        } ${
                          addSubType === item.id
                            ? 'bg-[#28018a] text-white ring-1 ring-violet-300'
                            : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        + {item.label}
                      </button>
                    ))}
                  </div>

                  <div
                    className={
                      isMobileUi
                        ? 'flex items-center gap-1 overflow-x-auto overscroll-x-contain border-t border-white/10 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
                        : 'grid grid-cols-1 gap-1 border-t border-white/10 pt-1.5'
                    }
                  >
                    {addSubType === 'rocky_planet' &&
                      ROCKY_PLANET_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setRockyPresetId(p.id);
                            if (isMobileUi) setActionSidePanelCollapsed(true);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left ${
                            isMobileUi ? 'shrink-0 whitespace-nowrap' : ''
                          } ${
                            rockyPresetId === p.id
                              ? 'bg-sky-500/25 text-white ring-1 ring-sky-400'
                              : 'bg-white/5 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          <span className="truncate text-[10px] font-bold">{p.shortLabel}</span>
                          <span className="shrink-0 text-[9px] text-sky-200/80">{p.badge}</span>
                        </button>
                      ))}
                    {addSubType === 'gas_planet' &&
                      GAS_PLANET_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setGasPresetId(p.id);
                            if (isMobileUi) setActionSidePanelCollapsed(true);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left ${
                            isMobileUi ? 'shrink-0 whitespace-nowrap' : ''
                          } ${
                            gasPresetId === p.id
                              ? 'bg-amber-500/25 text-white ring-1 ring-amber-400'
                              : 'bg-white/5 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          <span className="truncate text-[10px] font-bold">{p.shortLabel}</span>
                          <span className="shrink-0 text-[9px] text-amber-200/80">{p.badge}</span>
                        </button>
                      ))}
                    {addSubType === 'star' &&
                      STAR_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setStarPresetId(p.id);
                            if (isMobileUi) setActionSidePanelCollapsed(true);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left ${
                            isMobileUi ? 'shrink-0 whitespace-nowrap' : ''
                          } ${
                            starPresetId === p.id
                              ? 'bg-orange-500/25 text-white ring-1 ring-orange-400'
                              : 'bg-white/5 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          <span className="truncate text-[10px] font-bold">{p.shortLabel}</span>
                          <span className="shrink-0 text-[9px] text-orange-200/80">{p.badge}</span>
                        </button>
                      ))}
                    {addSubType === 'blackhole' &&
                      BLACK_HOLE_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('blackhole');
                            setBlackHolePresetId(p.id);
                            if (isMobileUi) setActionSidePanelCollapsed(true);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left ${
                            isMobileUi ? 'shrink-0 whitespace-nowrap' : ''
                          } ${
                            blackHolePresetId === p.id
                              ? 'bg-purple-500/30 text-white ring-1 ring-purple-400'
                              : 'bg-white/5 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          <span className="truncate text-[10px] font-bold">{p.shortLabel}</span>
                          <span className="shrink-0 text-[9px] text-purple-200/80">{p.badge}</span>
                        </button>
                      ))}
                    {addSubType === 'moon' &&
                      MOON_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setMoonPresetId(p.id);
                            if (isMobileUi) setActionSidePanelCollapsed(true);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left ${
                            isMobileUi ? 'shrink-0 whitespace-nowrap' : ''
                          } ${
                            moonPresetId === p.id
                              ? 'bg-slate-400/25 text-white ring-1 ring-slate-300'
                              : 'bg-white/5 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          <span className="truncate text-[10px] font-bold">{p.shortLabel}</span>
                          <span className="shrink-0 text-[9px] text-slate-300">{p.badge}</span>
                        </button>
                      ))}
                    {addSubType === 'asteroid' &&
                      ASTEROID_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setAsteroidPresetId(p.id);
                            if (isMobileUi) setActionSidePanelCollapsed(true);
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left ${
                            isMobileUi ? 'shrink-0 whitespace-nowrap' : ''
                          } ${
                            asteroidPresetId === p.id
                              ? 'bg-slate-400/25 text-white ring-1 ring-slate-300'
                              : 'bg-white/5 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          <span className="truncate text-[10px] font-bold">{p.shortLabel}</span>
                          <span className="shrink-0 text-[9px] text-slate-300">{p.badge}</span>
                        </button>
                      ))}
                  </div>

                  {addSubType === 'blackhole' &&
                    (() => {
                      const selBh = BLACK_HOLE_PRESETS.find(
                        (bh) => bh.id === blackHolePresetId,
                      );
                      return selBh ? (
                        <div className="rounded-lg border border-purple-400/30 bg-purple-950/40 px-2 py-1 text-[9px] text-purple-100">
                          <div className="font-bold">
                            {selBh.label} · {selBh.realMassSolarLabel}
                          </div>
                          <div className="text-sky-200/90">
                            Rs: {selBh.schwarzschildLabel}
                          </div>
                          <p className="mt-0.5 text-slate-300">{selBh.astronomicalDesc}</p>
                        </div>
                      ) : null;
                    })()}

                  <div className="grid grid-cols-2 gap-1 border-t border-white/10 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.playUiToggle(true);
                        setSpawnVelocityMode('orbit');
                      }}
                      className={`cursor-pointer rounded-md py-1 text-[9.5px] font-semibold ${
                        spawnVelocityMode === 'orbit'
                          ? 'bg-sky-500/30 text-white ring-1 ring-sky-400'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      Orbit Auto
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.playUiToggle(false);
                        setSpawnVelocityMode('zero');
                      }}
                      className={`cursor-pointer rounded-md py-1 text-[9.5px] font-semibold ${
                        spawnVelocityMode === 'zero'
                          ? 'bg-amber-500/30 text-white ring-1 ring-amber-400'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      Diam (v=0)
                    </button>
                  </div>
                  <p className="text-[9.5px] leading-snug text-violet-200/90">
                    {spawnVelocityMode === 'zero'
                      ? 'Tap ruang 3D untuk menjatuhkan objek diam.'
                      : 'Tap ruang 3D untuk menempatkan objek dengan orbit otomatis.'}
                  </p>
                </div>
              )}

              {/* 4. COLLIDE OPTIONS (METEOR / PLANET / 2 OBJEK) */}
              {!rocketPanelOpen && activeTool === 'collide' && (
                <div className="mt-2 space-y-2">
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        {id: 'meteor', label: 'Meteor'},
                        {id: 'planet', label: 'Planet'},
                        {id: 'manual', label: '2 Objek'},
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          spaceAudio.playUiTabSwitch();
                          setCollideFirstId(
                            tab.id === 'manual' ? simStateRef.current.selectedId : null,
                          );
                          setCollideSubMode(tab.id);
                        }}
                        className={`cursor-pointer rounded-lg py-1 text-[9.5px] font-bold ${
                          collideSubMode === tab.id
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {collideSubMode === 'meteor' && (
                    <div className="space-y-1.5">
                      <div className={isMobileUi ? 'grid grid-cols-4 gap-1' : 'grid grid-cols-2 gap-1'}>
                        {(
                          [
                            {id: 'stone', label: 'Batu'},
                            {id: 'iron', label: 'Besi'},
                            {id: 'ice', label: 'Es'},
                            {id: 'comet', label: 'Komet'},
                          ] as const
                        ).map((k) => (
                          <button
                            key={k.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setMeteorKind(k.id);
                            }}
                            className={`cursor-pointer rounded-lg py-1 text-[9.5px] font-semibold ${
                              meteorKind === k.id
                                ? 'bg-[#28018a] text-white ring-1 ring-violet-300'
                                : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {k.label}
                          </button>
                        ))}
                      </div>
                      <div className={isMobileUi ? 'grid grid-cols-4 gap-1' : 'grid grid-cols-2 gap-1'}>
                        {(
                          [
                            {id: 'small', label: '~10m'},
                            {id: 'medium', label: '~100m'},
                            {id: 'large', label: '~1km'},
                            {id: 'giant', label: '~10km'},
                          ] as const
                        ).map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setMeteorSize(sz.id);
                            }}
                            className={`cursor-pointer rounded-lg py-1 text-[9.5px] font-semibold ${
                              meteorSize === sz.id
                                ? 'bg-amber-500/35 text-amber-200 ring-1 ring-amber-400'
                                : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            {id: 'slow', label: 'Pelan'},
                            {id: 'medium', label: 'Sedang'},
                            {id: 'fast', label: 'Kencang'},
                          ] as const
                        ).map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setCollideSpeedPreset(sp.id);
                            }}
                            className={`cursor-pointer rounded-md py-1 text-[9px] font-semibold ${
                              collideSpeedPreset === sp.id
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>
                      <div className="rounded-lg bg-white/5 px-1.5 py-1 font-mono text-[9px] text-slate-300">
                        <div>m ≈ {formatSci(meteorProf.massEarth * 5.9722e24)} kg</div>
                        {estMeteorDmg !== null && (
                          <div className="text-rose-300">
                            Kerusakan ≈ {estMeteorDmg.damagePct}% HP
                          </div>
                        )}
                        {previewE !== null && (
                          <div className="text-amber-200">E ≈ {formatSci(previewE)} J</div>
                        )}
                      </div>
                      {selectedTarget ? (
                        <button
                          type="button"
                          onClick={() => handleLaunchMeteorImpact(selectedTarget.id)}
                          className="w-full cursor-pointer rounded-xl bg-amber-500 py-1.5 text-[10.5px] font-bold text-slate-950 hover:bg-amber-400"
                        >
                          Tabrak ke {selectedTarget.name}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playTogglePanel(false);
                            setActionSidePanelCollapsed(true);
                          }}
                          className="w-full cursor-pointer rounded-xl bg-amber-500/20 py-1 text-[10px] font-semibold text-amber-200"
                        >
                          Bidik Layar 3D →
                        </button>
                      )}
                    </div>
                  )}

                  {collideSubMode === 'planet' && (
                    <div className="space-y-1.5">
                      <select
                        value={collidePlanetChoice}
                        onChange={(e) => {
                          spaceAudio.playPresetSelect('variant');
                          setCollidePlanetChoice(e.target.value);
                        }}
                        className="w-full rounded-lg border border-white/15 bg-[#121936] px-1.5 py-1 text-[10px] text-white"
                      >
                        {PLANET_ATTACK_TEMPLATES.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.mass} M⊕)
                          </option>
                        ))}
                        <option value="custom">Planet Kustom...</option>
                      </select>

                      {collidePlanetChoice === 'custom' && (
                        <div className="space-y-1 rounded-lg bg-white/5 p-1.5">
                          <div className="flex justify-between text-[9.5px] text-slate-300">
                            <span>Massa</span>
                            <span className="font-mono text-amber-200">
                              {customPlanetMass.toFixed(1)} M⊕
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.1}
                            max={120}
                            step={0.1}
                            value={customPlanetMass}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              spaceAudio.playSliderTick(v / 120);
                              setCustomPlanetMass(v);
                            }}
                            className="h-1.5 w-full cursor-pointer accent-amber-400"
                          />
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                {id: 'rocky', label: 'Batu'},
                                {id: 'gas', label: 'Gas'},
                                {id: 'ice_ring', label: 'Cincin'},
                              ] as const
                            ).map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => {
                                  spaceAudio.playPresetSelect('variant');
                                  setCustomPlanetStyle(st.id);
                                }}
                                className={`cursor-pointer rounded py-1 text-[9px] font-semibold ${
                                  customPlanetStyle === st.id
                                    ? 'bg-[#28018a] text-white ring-1 ring-violet-300'
                                    : 'bg-white/10 text-slate-300'
                                }`}
                              >
                                {st.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            {id: 'slow', label: 'Pelan'},
                            {id: 'medium', label: 'Sedang'},
                            {id: 'fast', label: 'Kencang'},
                          ] as const
                        ).map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => {
                              spaceAudio.playPresetSelect('variant');
                              setCollideSpeedPreset(sp.id);
                            }}
                            className={`cursor-pointer rounded-md py-1 text-[9px] font-semibold ${
                              collideSpeedPreset === sp.id
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setCollisionMode('merge');
                          }}
                          className={`cursor-pointer rounded-md py-1 text-[9.5px] font-bold ${
                            collisionMode === 'merge'
                              ? 'bg-rose-600 text-white'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          Gabung
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setCollisionMode('bounce');
                          }}
                          className={`cursor-pointer rounded-md py-1 text-[9.5px] font-bold ${
                            collisionMode === 'bounce'
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          Mental
                        </button>
                      </div>

                      <div className="rounded-lg bg-white/5 px-1.5 py-1 font-mono text-[9px] text-slate-300">
                        <div>m = {actorMassEarth} M⊕ · {speedKmS.toFixed(1)} km/s</div>
                        {previewE !== null && (
                          <div className="text-amber-200">E ≈ {formatSci(previewE)} J</div>
                        )}
                      </div>

                      {selectedTarget ? (
                        <button
                          type="button"
                          onClick={() => handleLaunchPlanetImpact(selectedTarget.id)}
                          className="w-full cursor-pointer rounded-xl bg-rose-600 py-1.5 text-[10.5px] font-bold text-white hover:bg-rose-500"
                        >
                          Tabrak ke {selectedTarget.name}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playTogglePanel(false);
                            setActionSidePanelCollapsed(true);
                          }}
                          className="w-full cursor-pointer rounded-xl bg-rose-500/25 py-1 text-[10px] font-semibold text-rose-200"
                        >
                          Bidik Layar 3D →
                        </button>
                      )}
                    </div>
                  )}

                  {collideSubMode === 'manual' && (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setCollisionMode('merge');
                          }}
                          className={`cursor-pointer rounded-md py-1 text-[9.5px] font-bold ${
                            collisionMode === 'merge'
                              ? 'bg-rose-600 text-white'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          Gabung
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setCollisionMode('bounce');
                          }}
                          className={`cursor-pointer rounded-md py-1 text-[9.5px] font-bold ${
                            collisionMode === 'bounce'
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          Mental
                        </button>
                      </div>
                      <p className="text-[9.5px] leading-snug text-amber-200">
                        {selectedTarget || collideFirstId
                          ? 'Tap planet tujuan atau ruang 3D untuk menabrakkan.'
                          : 'Tap objek 1 lalu objek 2 di layar 3D.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          spaceAudio.playTogglePanel(false);
                          setActionSidePanelCollapsed(true);
                        }}
                        className="w-full cursor-pointer rounded-xl bg-[#28018a] py-1 text-[10px] font-bold text-white"
                      >
                        Bidik di Layar 3D →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* 5. EXPLODE / DELETE SIMPLE SIDE CARD */}
              {!rocketPanelOpen && (activeTool === 'explode' || activeTool === 'delete') && (
                <div className="mt-2 space-y-1.5">
                  <p className="rounded-lg bg-white/5 px-2 py-1.5 text-[9.5px] leading-snug text-slate-200">
                    {activeTool === 'explode'
                      ? 'Tap langsung planet atau bintang di layar 3D untuk meledakkannya.'
                      : 'Tap objek manapun di layar 3D untuk menghapusnya.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      spaceAudio.playTogglePanel(false);
                      setActionSidePanelCollapsed(true);
                    }}
                    className="w-full cursor-pointer rounded-xl bg-white/10 py-1 text-[10px] font-semibold text-white hover:bg-[#28018a]"
                  >
                    Bidik di Layar 3D →
                  </button>
                </div>
              )}
            </aside>
          );
        })()}

      {/* Mobile Live Physics Lab Chart (only when no other mobile drawer/sheet open) */}
      {hudVisible &&
        isMobileUi &&
        showChart &&
        !inspectorData &&
        !mobileMenuOpen &&
        !rocketPanelOpen && (
          <section
            aria-label="Grafik Fisika Orbit"
            className="pointer-events-auto fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-[max(0.5rem,env(safe-area-inset-left))] z-35 w-[min(88vw,286px)] rounded-2xl border border-white/20 bg-[#09152b]/96 p-3 text-white shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-[10.5px] font-bold tracking-wider text-white uppercase">
                  Grafik Lab Fisika
                </span>
                <span className="block text-[9.5px] text-slate-300">
                  Jarak orbit (AU) &amp; kelajuan (km/s) real-time
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  spaceAudio.playTogglePanel(false);
                  setShowChart(false);
                }}
                className="cursor-pointer rounded-lg border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-white hover:text-[#0f2447]"
              >
                Tutup
              </button>
            </div>
            {chartData ? (
              <>
                <svg
                  viewBox="0 0 230 88"
                  className="mt-2 h-20 w-full rounded-lg border border-white/15 bg-[#050d1c]"
                >
                  <polyline
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.8"
                    points={chartData.distPts}
                  />
                  <polyline
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="1.8"
                    strokeDasharray="4 2"
                    points={chartData.speedPts}
                  />
                </svg>
                <div className="mt-1.5 flex justify-between font-mono text-[10px]">
                  <span className="text-white">
                    ― Jarak: {chartData.latestDist.toFixed(3)} AU
                  </span>
                  <span className="text-slate-300">
                    -- V: {chartData.latestSpeed.toFixed(1)} km/s
                  </span>
                </div>
              </>
            ) : (
              <p className="mt-2 rounded-lg border border-white/10 bg-[#0f2447]/45 p-2 text-[10px] leading-snug text-slate-300">
                Pilih satu planet lalu jalankan simulasi untuk merekam kurva Jarak &amp; Kecepatan orbitnya.
              </p>
            )}
          </section>
        )}

      {/* D. DESKTOP BOTTOM-LEFT: View Menu & Live Physics Lab Chart (Unchanged on PC) */}
      {hudVisible && !isMobileUi && (
        <div className="pointer-events-none fixed bottom-2 left-2 z-30 flex flex-col items-start gap-2 sm:bottom-3 sm:left-3">
          {showChart && (
            <section
              aria-label="Grafik Fisika Orbit"
              className="pointer-events-auto w-[256px] rounded-2xl border border-white/15 bg-[#0a0f22]/95 p-2.5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider text-violet-300 uppercase">
                  Grafik Live: {inspectorData?.name ?? 'Klik Planet'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.playTogglePanel(false);
                    setShowChart(false);
                  }}
                  className="cursor-pointer text-[10px] text-slate-400 hover:text-white"
                >
                  Tutup
                </button>
              </div>
              {chartData ? (
                <>
                  <svg
                    viewBox="0 0 230 88"
                    className="mt-1.5 h-22 w-full rounded-lg bg-[#050814]"
                  >
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.8"
                      points={chartData.distPts}
                    />
                    <polyline
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="1.8"
                      points={chartData.speedPts}
                    />
                  </svg>
                  <div className="mt-1 flex justify-between font-mono text-[10px]">
                    <span className="text-sky-300">
                      Jarak: {chartData.latestDist.toFixed(3)} AU
                    </span>
                    <span className="text-amber-300">
                      V: {chartData.latestSpeed.toFixed(1)} km/s
                    </span>
                  </div>
                </>
              ) : (
                <p className="mt-1.5 text-[10px] text-slate-400">
                  Klik planet & jalankan simulasi untuk merekam kurva Jarak (biru) &
                  Kecepatan (kuning).
                </p>
              )}
            </section>
          )}

          {viewMenuOpen && (
            <div className="pointer-events-auto max-h-[min(74vh,540px)] w-[276px] space-y-2 overflow-y-auto rounded-2xl border border-white/15 bg-[#0a0f22]/96 p-3 shadow-2xl">
              <p className="text-[10px] font-bold tracking-wider text-violet-300 uppercase">
                Tampilan & Visualisasi
              </p>

              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    setShowOrbitLines((o) => {
                      const next = !o;
                      spaceAudio.playUiToggle(next);
                      return next;
                    })
                  }
                  className={`cursor-pointer rounded-lg px-2 py-1.5 font-semibold ${
                    showOrbitLines
                      ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  Garis Orbit: {showOrbitLines ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setShowLabels((l) => {
                      const next = !l;
                      spaceAudio.playUiToggle(next);
                      return next;
                    })
                  }
                  className={`cursor-pointer rounded-lg px-2 py-1.5 font-semibold ${
                    showLabels
                      ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  Label Zoom Jauh: {showLabels ? 'Auto' : 'Mati'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setShowTrails((t) => {
                      const next = !t;
                      spaceAudio.playUiToggle(next);
                      return next;
                    })
                  }
                  className={`cursor-pointer rounded-lg px-2 py-1.5 font-semibold ${
                    showTrails
                      ? 'bg-violet-500/30 text-violet-200 ring-1 ring-violet-400/50'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  Jalur Trail: {showTrails ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setShowChart((c) => {
                      const next = !c;
                      spaceAudio.playTogglePanel(next);
                      return next;
                    })
                  }
                  className={`cursor-pointer rounded-lg px-2 py-1.5 font-semibold ${
                    showChart
                      ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  Grafik Lab: {showChart ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setShowHabitableZone((hz) => {
                      const next = !hz;
                      spaceAudio.playUiToggle(next);
                      return next;
                    })
                  }
                  className={`col-span-2 cursor-pointer rounded-lg px-2 py-1.5 font-semibold ${
                    showHabitableZone
                      ? 'bg-emerald-500/25 text-white ring-1 ring-emerald-300/60'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  Zona Layak Huni (HZ): {showHabitableZone ? 'ON' : 'OFF'}
                </button>
              </div>

              {showHabitableZone && (
                <div className="space-y-1.5 rounded-xl border border-white/15 bg-[#0f2447]/45 p-2.5 text-[10px] leading-relaxed text-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold tracking-wide text-white uppercase">
                      Peta Termal Zona Layak Huni
                    </span>
                    <span
                      className={`font-semibold ${
                        !hzStatusSummary?.isValid
                          ? 'text-rose-300'
                          : hzStatusSummary.isApproximate
                            ? 'text-amber-300'
                            : 'text-emerald-200'
                      }`}
                    >
                      {!hzStatusSummary?.isValid
                        ? 'Tidak Tersedia'
                        : hzStatusSummary.mode === 'circumbinary'
                          ? 'Sirkumbiner (Pendekatan)'
                          : hzStatusSummary.validity === 'clamped_temp'
                            ? 'Pendekatan'
                            : 'Valid'}
                    </span>
                  </div>

                  {hzStatusSummary?.isValid ? (
                    <>
                      <p className="text-[9.5px] text-slate-300 tabular-nums">
                        L = {formatSolarLuminosity(hzStatusSummary.totalLuminositySolar)} L☉ · Teff ={' '}
                        {Math.round(hzStatusSummary.effectiveTempK)} K
                        {Math.round(hzStatusSummary.rawEffectiveTempK) !==
                        Math.round(hzStatusSummary.effectiveTempK)
                          ? ` (asli ${Math.round(hzStatusSummary.rawEffectiveTempK)} K)`
                          : ''}
                      </p>

                      <div className="space-y-1 border-t border-white/10 pt-1.5 text-[9.5px]">
                        {(() => {
                          const hasWarm =
                            hzStatusSummary.recentVenusAu > 0 &&
                            hzStatusSummary.recentVenusAu <
                              hzStatusSummary.runawayGreenhouseAu - 1e-4;
                          const hasCold =
                            hzStatusSummary.maximumGreenhouseAu > 0 &&
                            hzStatusSummary.maximumGreenhouseAu <
                              hzStatusSummary.earlyMarsAu - 1e-4;
                          const hotLimitAu = hasWarm
                            ? hzStatusSummary.recentVenusAu
                            : hzStatusSummary.runawayGreenhouseAu;
                          const coldOuterAu = hasCold
                            ? hzStatusSummary.earlyMarsAu
                            : hzStatusSummary.maximumGreenhouseAu;
                          return (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-slate-200">
                                  <span className="h-2.5 w-3.5 shrink-0 border border-[#DC4545]/80 bg-[#DC4545]/35" />
                                  Terlalu Panas
                                </span>
                                <span className="font-semibold text-rose-200 tabular-nums">
                                  &lt; {formatHzAu(hotLimitAu)} AU
                                </span>
                              </div>
                              {hasWarm && (
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-slate-200">
                                    <span className="h-2.5 w-3.5 shrink-0 border border-dashed border-[#E9A23B]/80 bg-[#E9A23B]/35" />
                                    Transisi Hangat
                                  </span>
                                  <span className="font-semibold text-amber-200 tabular-nums">
                                    {formatHzAu(hzStatusSummary.recentVenusAu)}–
                                    {formatHzAu(hzStatusSummary.runawayGreenhouseAu)} AU
                                  </span>
                                </div>
                              )}
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-white">
                                  <span className="h-2.5 w-3.5 shrink-0 border border-[#6cd89d] bg-[#32A66A]/45" />
                                  HZ Konservatif
                                </span>
                                <span className="font-semibold text-emerald-200 tabular-nums">
                                  {formatHzAu(hzStatusSummary.runawayGreenhouseAu)}–
                                  {formatHzAu(hzStatusSummary.maximumGreenhouseAu)} AU
                                </span>
                              </div>
                              {hasCold && (
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-slate-200">
                                    <span className="h-2.5 w-3.5 shrink-0 border border-dashed border-[#6caae8] bg-[#3989D6]/35" />
                                    Transisi Dingin
                                  </span>
                                  <span className="font-semibold text-sky-200 tabular-nums">
                                    {formatHzAu(hzStatusSummary.maximumGreenhouseAu)}–
                                    {formatHzAu(hzStatusSummary.earlyMarsAu)} AU
                                  </span>
                                </div>
                              )}
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-slate-300">
                                  <span className="h-2.5 w-3.5 shrink-0 border border-[#53647D]/80 bg-[#53647D]/35" />
                                  Terlalu Dingin
                                </span>
                                <span className="font-semibold text-slate-300 tabular-nums">
                                  &gt; {formatHzAu(coldOuterAu)} AU
                                </span>
                              </div>
                            </>
                          );
                        })()}
                        {hzStatusSummary.mode === 'circumbinary' &&
                          hzStatusSummary.unstableInnerBoundaryAu !== null && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-amber-200">
                                <span className="h-0 w-3.5 shrink-0 border-t-2 border-dashed border-[#d99b38]" />
                                Batas Dinamis (Heuristik)
                              </span>
                              <span className="font-semibold text-amber-200 tabular-nums">
                                &lt; {formatHzAu(hzStatusSummary.unstableInnerBoundaryAu)} AU
                              </span>
                            </div>
                          )}
                      </div>

                      {hzStatusSummary.warnings.length > 0 && (
                        <div className="space-y-1 border-t border-white/10 pt-1.5 text-[9px] text-amber-200/95">
                          {hzStatusSummary.warnings.map((w, idx) => (
                            <p key={idx}>{w}</p>
                          ))}
                        </div>
                      )}

                      <p className="border-t border-white/10 pt-1.5 text-[9px] text-slate-300">
                        {hzStatusSummary.scientificNote}
                      </p>
                    </>
                  ) : (
                    <p className="text-[9.5px] text-rose-200">
                      {hzStatusSummary?.warnings[0] ??
                        'Zona layak huni radiatif tidak dapat dihitung pada konfigurasi bintang saat ini. Tidak ada cincin HZ yang digambar.'}
                    </p>
                  )}
                </div>
              )}

              <div>
                <p className="mb-1 text-[10px] font-semibold text-slate-400">
                  Mode Warna Planet
                </p>
                <div className="grid grid-cols-4 gap-1 text-[10px]">
                  {(
                    [
                      {id: 'normal', label: 'Normal'},
                      {id: 'temp', label: 'Suhu'},
                      {id: 'speed', label: 'Cepat'},
                      {id: 'mass', label: 'Massa'},
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        spaceAudio.playPresetSelect('variant');
                        setColorMode(m.id);
                      }}
                      className={`cursor-pointer rounded-md py-1 font-semibold ${
                        colorMode === m.id
                          ? 'bg-[#28018a] text-white ring-1 ring-violet-400'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setViewMenuOpen((v) => {
                  const next = !v;
                  spaceAudio.playTogglePanel(next);
                  if (next) setActionSidePanelCollapsed(true);
                  return next;
                });
              }}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-lg ${
                viewMenuOpen
                  ? 'border-violet-400 bg-[#28018a] text-white'
                  : 'border-white/15 bg-[#0a0f22]/94 text-white hover:border-violet-400'
              }`}
            >
              <Eye className="h-3.5 w-3.5 text-sky-300" />
              <span>Tampilan</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowChart((c) => {
                  const next = !c;
                  spaceAudio.playTogglePanel(next);
                  if (next) setActionSidePanelCollapsed(true);
                  return next;
                });
              }}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold shadow-lg ${
                showChart
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-[#0a0f22]/94 text-slate-200 hover:border-amber-400'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Grafik</span>
            </button>
          </div>
        </div>
      )}

      {/* C. DESKTOP BOTTOM DOCK: Main Action Buttons (Sub-menus open cleanly on Left Side Panel) */}
      {hudVisible && !isMobileUi && (
        <div className="pointer-events-none fixed right-2 bottom-2 z-25 flex flex-col items-end gap-1.5 sm:right-3 sm:bottom-3 sm:items-center sm:left-1/2 sm:right-auto sm:-translate-x-1/2">
          {/* Main Tools Dock */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1 rounded-2xl border border-white/15 bg-[#0a0f22]/95 p-1 shadow-2xl">
            <button
              type="button"
              onClick={() =>
                setToolsCollapsed((c) => {
                  const next = !c;
                  spaceAudio.playTogglePanel(!next);
                  return next;
                })
              }
              title="Perkecil / Buka Toolbar"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-300 hover:bg-white/20 sm:hidden"
            >
              {toolsCollapsed ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {!toolsCollapsed && (
              <>
                {(
                  [
                    {id: 'select', label: 'Pilih', icon: MousePointer2},
                    {id: 'add', label: 'Tambah', icon: Plus},
                    {id: 'force', label: 'Dorong', icon: ArrowUpRight},
                    {id: 'collide', label: 'Tabrak', icon: Crosshair},
                    {id: 'laser', label: 'Laser', icon: Zap},
                    {id: 'explode', label: 'Ledakkan', icon: Flame},
                    {id: 'delete', label: 'Hapus', icon: Trash2},
                  ] as const
                ).map((tool) => {
                  const Icon = tool.icon;
                  const active = activeTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        const shouldLock =
                          tool.id === 'laser' ||
                          tool.id === 'force' ||
                          tool.id === 'collide';
                        prepareToolActionForSelected(tool.id, shouldLock);
                      }}
                      className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? tool.id === 'laser' || tool.id === 'explode'
                            ? 'bg-rose-600 text-white ring-1 ring-rose-300'
                            : tool.id === 'collide'
                              ? 'bg-amber-500 text-slate-950 ring-1 ring-amber-200'
                              : 'bg-[#28018a] text-white ring-1 ring-violet-400'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tool.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleOpenRocketForSelected}
                  className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    rocketPanelOpen
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-amber-200 hover:bg-amber-500/20'
                  }`}
                >
                  <Rocket className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Roket</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM CANONICAL 8-TOOL DOCK (Navy & White Scientific Tools Laboratory) */}
      {hudVisible &&
        isMobileUi &&
        !mobileMenuOpen &&
        !showChart && (
          <div className="pointer-events-none fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-35 flex flex-col items-center gap-1.5">
            {mobileToolsOpen ? (
              <div className="pointer-events-auto flex w-full max-w-2xl items-center gap-1 rounded-2xl border border-white/20 bg-[#09152b]/95 p-1 shadow-2xl backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.playTogglePanel(false);
                    setMobileToolsOpen(false);
                  }}
                  title="Tutup bar aksi"
                  aria-label="Tutup bar aksi bawah"
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>

                <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto overscroll-x-contain py-0.5 pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <button
                    type="button"
                    onClick={() => prepareToolActionForSelected('select', false)}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      activeTool === 'select' && !rocketPanelOpen
                        ? 'border-white bg-white font-bold text-[#0f2447]'
                        : 'border-white/10 bg-[#0f2447]/65 text-white'
                    }`}
                  >
                    <MousePointer2 className="h-3 w-3" />
                    <span>Pilih</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActionSidePanelCollapsed(false);
                      prepareToolActionForSelected('add', false);
                    }}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      activeTool === 'add' && !rocketPanelOpen
                        ? 'border-white bg-white font-bold text-[#0f2447]'
                        : 'border-white/10 bg-[#0f2447]/65 text-white'
                    }`}
                  >
                    <Plus className="h-3 w-3" />
                    <span>Tambah</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActionSidePanelCollapsed(false);
                      prepareToolActionForSelected('force', true);
                    }}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      activeTool === 'force' && !rocketPanelOpen
                        ? 'border-white bg-white font-bold text-[#0f2447]'
                        : 'border-white/10 bg-[#0f2447]/65 text-white'
                    }`}
                  >
                    <ArrowUpRight className="h-3 w-3" />
                    <span>Dorong</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (simStateRef.current.selectedId) {
                        setCollideTargetId(simStateRef.current.selectedId);
                      }
                      prepareToolActionForSelected(
                        'collide',
                        collideSubMode !== 'manual',
                      );
                      setActionSidePanelCollapsed(false);
                    }}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      activeTool === 'collide' && !rocketPanelOpen
                        ? 'border-white bg-white font-bold text-[#0f2447]'
                        : 'border-white/10 bg-[#0f2447]/65 text-white'
                    }`}
                  >
                    <Crosshair className="h-3 w-3" />
                    <span>Tabrak</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActionSidePanelCollapsed(false);
                      prepareToolActionForSelected('laser', true);
                    }}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      activeTool === 'laser' && !rocketPanelOpen
                        ? 'border-white bg-white font-bold text-[#0f2447]'
                        : 'border-white/10 bg-[#0f2447]/65 text-white'
                    }`}
                  >
                    <Zap className="h-3 w-3" />
                    <span>Laser</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (simStateRef.current.selectedId) {
                        explodeBodyById(simStateRef.current.selectedId);
                      } else {
                        prepareToolActionForSelected('explode', false);
                      }
                    }}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      activeTool === 'explode' && !rocketPanelOpen
                        ? 'border-white bg-white font-bold text-[#0f2447]'
                        : 'border-white/10 bg-[#0f2447]/65 text-white'
                    }`}
                  >
                    <Flame className="h-3 w-3" />
                    <span>Ledakkan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (simStateRef.current.selectedId) {
                        deleteBodyById(simStateRef.current.selectedId);
                      } else {
                        prepareToolActionForSelected('delete', false);
                      }
                    }}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      activeTool === 'delete' && !rocketPanelOpen
                        ? 'border-white bg-white font-bold text-[#0f2447]'
                        : 'border-white/10 bg-[#0f2447]/65 text-white'
                    }`}
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Hapus</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenRocketForSelected}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      rocketPanelOpen
                        ? 'border-white bg-white font-bold text-[#0f2447]'
                        : 'border-white/10 bg-[#0f2447]/65 text-white'
                    }`}
                  >
                    <Rocket className="h-3 w-3" />
                    <span>Roket</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="pointer-events-none flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.playTogglePanel(true);
                    setMobileToolsOpen(true);
                  }}
                  className="pointer-events-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-[#09152b]/94 px-3.5 text-[11px] font-semibold text-white shadow-xl backdrop-blur-md hover:bg-[#0f2447]"
                >
                  <ChevronUp className="h-3.5 w-3.5 text-slate-200" />
                  <span>Alat Aksi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.playTogglePanel(true);
                    setMobileMenuOpen(false);
                    setLabCatalogOpen(true);
                  }}
                  className={`pointer-events-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-[11px] font-semibold shadow-xl backdrop-blur-md transition-colors ${
                    labMissionActive || labCatalogOpen
                      ? 'border-white bg-white font-bold text-[#0f2447]'
                      : 'border-white/25 bg-[#0f2447]/94 text-white hover:bg-white hover:text-[#0f2447]'
                  }`}
                >
                  <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                  <span>Lab Astronomi</span>
                </button>
              </div>
            )}
          </div>
        )}

      {/* Optional Guided Astronomy Lab Layer */}
      <GuidedAstronomyLab
        isCatalogOpen={labCatalogOpen}
        hasActiveMission={labMissionActive}
        hudVisible={hudVisible && !(isMobileUi && mobileMenuOpen)}
        isMobileUi={isMobileUi}
        isMobileLandscape={isMobileLandscape}
        hasLeftActionPanel={
          !isMobileUi &&
          (rocketPanelOpen || activeTool !== 'select' || showChart)
        }
        telemetry={labTelemetry}
        onOpenCatalog={() => setLabCatalogOpen(true)}
        onCloseCatalogOnly={() => setLabCatalogOpen(false)}
        onStartActiveMission={() => setLabMissionActive(true)}
        onExitLab={() => {
          setLabCatalogOpen(false);
          setLabMissionActive(false);
        }}
        onLoadScenario={(presetId, isReset) => {
          loadPresetScenario(presetId, undefined, Boolean(isReset));
        }}
      />
    </div>
  );
}
