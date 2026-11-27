import * as THREE from 'three';
import {computeHabitableZone, type HabitableZoneResult} from './solarAnalysis';
import type {CelestialBody} from './solarPhysics';

export interface HabitableZoneStatusSummary {
  mode: HabitableZoneResult['mode'];
  validity: HabitableZoneResult['validity'];
  isValid: boolean;
  isApproximate: boolean;
  totalLuminositySolar: number;
  effectiveTempK: number;
  rawEffectiveTempK: number;
  recentVenusAu: number;
  runawayGreenhouseAu: number;
  maximumGreenhouseAu: number;
  earlyMarsAu: number;
  unstableInnerBoundaryAu: number | null;
  warnings: string[];
  scientificNote: string;
}

export interface HabitableZoneSyncResult {
  result: HabitableZoneResult | null;
  statusChanged: boolean;
  status: HabitableZoneStatusSummary | null;
}

export interface HabitableZoneOverlayStats {
  rebuildCount: number;
  activeGeometries: number;
  activeMaterials: number;
  totalDisposedGeometries: number;
  totalDisposedMaterials: number;
  childCount: number;
}

export interface HabitableZoneOverlayController {
  group: THREE.Group;
  sync: (
    enabled: boolean,
    bodies: readonly CelestialBody[],
    auWorldUnits: number,
  ) => HabitableZoneSyncResult;
  reset: () => void;
  dispose: () => void;
  getStats: () => HabitableZoneOverlayStats;
}

const CIRCLE_SEGMENTS = 160;
const BAND_Y_OFFSET = -0.06;
const OPTIMISTIC_LINE_Y_OFFSET = -0.03;
const CONSERVATIVE_LINE_Y_OFFSET = -0.02;
const UNSTABLE_LINE_Y_OFFSET = -0.01;

function createCircleGeometryXZ(radius: number, yOffset: number): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= CIRCLE_SEGMENTS; i++) {
    const theta = (i / CIRCLE_SEGMENTS) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(theta) * radius, yOffset, Math.sin(theta) * radius));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

function quantizeUnstableRadius(radiusWorld: number | null): string {
  if (radiusWorld === null || !Number.isFinite(radiusWorld) || radiusWorld <= 0) {
    return 'none';
  }
  // Step by max(0.25, 1% of radius) so circular binary motion never triggers per-frame rebuilds,
  // while meaningful changes in binary separation do update the instability boundary cleanly.
  const step = Math.max(0.25, radiusWorld * 0.01);
  return (Math.round(radiusWorld / step) * step).toFixed(2);
}

function toStatusSummary(result: HabitableZoneResult): HabitableZoneStatusSummary {
  return {
    mode: result.mode,
    validity: result.validity,
    isValid: result.isValid,
    isApproximate: result.isApproximate,
    totalLuminositySolar: result.totalLuminositySolar,
    effectiveTempK: result.effectiveTempK,
    rawEffectiveTempK: result.rawEffectiveTempK,
    recentVenusAu: result.recentVenusAu,
    runawayGreenhouseAu: result.runawayGreenhouseAu,
    maximumGreenhouseAu: result.maximumGreenhouseAu,
    earlyMarsAu: result.earlyMarsAu,
    unstableInnerBoundaryAu: result.unstableInnerBoundaryAu,
    warnings: [...result.warnings],
    scientificNote: result.scientificNote,
  };
}

export function formatHzAu(au: number): string {
  if (!Number.isFinite(au) || au <= 0) return '—';
  if (au < 0.1) return au.toFixed(4);
  if (au < 10) return au.toFixed(2);
  return au.toFixed(1);
}

export function formatSolarLuminosity(lSolar: number): string {
  if (!Number.isFinite(lSolar) || lSolar <= 0) return '—';
  if (lSolar < 0.01) return lSolar.toExponential(2);
  if (lSolar < 10) return lSolar.toFixed(2);
  return lSolar.toFixed(1);
}

function buildStatusKey(result: HabitableZoneResult): string {
  if (!result.isValid) {
    return `invalid|${result.warnings.join('|')}`;
  }
  return [
    result.mode,
    result.validity,
    result.isApproximate ? 'approx' : 'exact',
    result.totalLuminositySolar.toPrecision(4),
    Math.round(result.rawEffectiveTempK),
    result.recentVenusAu.toFixed(3),
    result.runawayGreenhouseAu.toFixed(3),
    result.maximumGreenhouseAu.toFixed(3),
    result.earlyMarsAu.toFixed(3),
    result.unstableInnerBoundaryAu !== null ? result.unstableInnerBoundaryAu.toFixed(2) : 'none',
    result.warnings.join('|'),
  ].join('|');
}

export function createHabitableZoneOverlay(
  worldGroup: THREE.Group,
): HabitableZoneOverlayController {
  const group = new THREE.Group();
  group.name = 'HabitableZoneOverlay';
  group.visible = false;
  group.renderOrder = -2;
  worldGroup.add(group);

  const activeGeos: THREE.BufferGeometry[] = [];
  const activeMats: THREE.Material[] = [];

  let currentGeomKey: string | null = null;
  let currentStatusKey: string | null = null;
  let rebuildCount = 0;
  let totalDisposedGeometries = 0;
  let totalDisposedMaterials = 0;

  const clearGeometry = () => {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    while (activeGeos.length > 0) {
      activeGeos.pop()?.dispose();
      totalDisposedGeometries++;
    }
    while (activeMats.length > 0) {
      activeMats.pop()?.dispose();
      totalDisposedMaterials++;
    }
    currentGeomKey = null;
  };

  const addAnnularBand = (
    name: string,
    innerRadius: number,
    outerRadius: number,
    colorHex: string,
    opacity: number,
  ) => {
    if (
      !Number.isFinite(innerRadius) ||
      !Number.isFinite(outerRadius) ||
      innerRadius < 0 ||
      outerRadius <= innerRadius + 1e-4
    ) {
      return;
    }
    const geo = new THREE.RingGeometry(innerRadius, outerRadius, CIRCLE_SEGMENTS, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      toneMapped: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = BAND_Y_OFFSET;
    mesh.renderOrder = -2;
    activeGeos.push(geo);
    activeMats.push(mat);
    group.add(mesh);
  };

  const addSolidBoundaryCircle = (
    name: string,
    radius: number,
    yOffset: number,
    colorHex: string,
    opacity: number,
  ) => {
    if (!Number.isFinite(radius) || radius <= 1e-4) return;
    const geo = createCircleGeometryXZ(radius, yOffset);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: true,
    });
    const line = new THREE.Line(geo, mat);
    line.name = name;
    line.renderOrder = -1;
    activeGeos.push(geo);
    activeMats.push(mat);
    group.add(line);
  };

  const addDashedBoundaryCircle = (
    name: string,
    radius: number,
    yOffset: number,
    colorHex: string,
    opacity: number,
    dashRatio: number,
    gapRatio: number,
  ) => {
    if (!Number.isFinite(radius) || radius <= 1e-4) return;
    const geo = createCircleGeometryXZ(radius, yOffset);
    const mat = new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize: Math.max(0.35, radius * dashRatio),
      gapSize: Math.max(0.25, radius * gapRatio),
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: true,
    });
    const line = new THREE.Line(geo, mat);
    line.name = name;
    line.renderOrder = -1;
    line.computeLineDistances();
    activeGeos.push(geo);
    activeMats.push(mat);
    group.add(line);
  };

  const rebuildFromResult = (result: HabitableZoneResult, geomKey: string) => {
    clearGeometry();

    // Three non-overlapping bands in the XZ orbital plane (zero alpha stacking):
    // Inner & outer optimistic wings use muted cool slate-blue at lower opacity;
    // conservative HZ uses a crisper ice-blue band at higher opacity.
    addAnnularBand(
      'hz-band-optimistic-inner',
      result.recentVenusWorld,
      result.runawayGreenhouseWorld,
      '#5c83b8',
      0.085,
    );
    addAnnularBand(
      'hz-band-conservative',
      result.runawayGreenhouseWorld,
      result.maximumGreenhouseWorld,
      '#60b6f7',
      0.165,
    );
    addAnnularBand(
      'hz-band-optimistic-outer',
      result.maximumGreenhouseWorld,
      result.earlyMarsWorld,
      '#5c83b8',
      0.085,
    );

    // Optimistic radiative boundaries: dashed slate-ice hairlines
    addDashedBoundaryCircle(
      'hz-boundary-recent-venus',
      result.recentVenusWorld,
      OPTIMISTIC_LINE_Y_OFFSET,
      '#84a5cf',
      0.42,
      0.025,
      0.018,
    );
    addDashedBoundaryCircle(
      'hz-boundary-early-mars',
      result.earlyMarsWorld,
      OPTIMISTIC_LINE_Y_OFFSET,
      '#84a5cf',
      0.42,
      0.025,
      0.018,
    );

    // Conservative radiative boundaries: solid crisp ice-white hairlines
    addSolidBoundaryCircle(
      'hz-boundary-runaway-greenhouse',
      result.runawayGreenhouseWorld,
      CONSERVATIVE_LINE_Y_OFFSET,
      '#d8e8fa',
      0.6,
    );
    addSolidBoundaryCircle(
      'hz-boundary-maximum-greenhouse',
      result.maximumGreenhouseWorld,
      CONSERVATIVE_LINE_Y_OFFSET,
      '#d8e8fa',
      0.6,
    );

    // Circumbinary dynamic instability heuristic boundary (~2.5x binary separation)
    if (
      result.mode === 'circumbinary' &&
      result.unstableInnerBoundaryWorld !== null &&
      Number.isFinite(result.unstableInnerBoundaryWorld) &&
      result.unstableInnerBoundaryWorld > 0
    ) {
      addDashedBoundaryCircle(
        'hz-boundary-circumbinary-unstable',
        result.unstableInnerBoundaryWorld,
        UNSTABLE_LINE_Y_OFFSET,
        '#d99b38',
        0.56,
        0.032,
        0.022,
      );
    }

    currentGeomKey = geomKey;
    rebuildCount++;
  };

  const sync = (
    enabled: boolean,
    bodies: readonly CelestialBody[],
    auWorldUnits: number,
  ): HabitableZoneSyncResult => {
    if (!enabled) {
      group.visible = false;
      const statusChanged = currentStatusKey !== null;
      currentStatusKey = null;
      return {
        result: null,
        statusChanged,
        status: null,
      };
    }

    const result = computeHabitableZone(bodies, auWorldUnits);
    const nextStatusKey = buildStatusKey(result);
    const statusChanged = nextStatusKey !== currentStatusKey;
    currentStatusKey = nextStatusKey;

    if (!result.isValid) {
      clearGeometry();
      group.visible = false;
      return {
        result,
        statusChanged,
        status: statusChanged ? toStatusSummary(result) : null,
      };
    }

    // Track moving star or binary barycenter cleanly without geometry rebuilds.
    group.position.set(result.centerWorld.x, result.centerWorld.y, result.centerWorld.z);

    const geomKey = [
      result.mode,
      result.recentVenusWorld.toFixed(3),
      result.runawayGreenhouseWorld.toFixed(3),
      result.maximumGreenhouseWorld.toFixed(3),
      result.earlyMarsWorld.toFixed(3),
      quantizeUnstableRadius(result.unstableInnerBoundaryWorld),
    ].join('|');

    if (geomKey !== currentGeomKey || group.children.length === 0) {
      rebuildFromResult(result, geomKey);
    }

    group.visible = true;

    return {
      result,
      statusChanged,
      status: statusChanged ? toStatusSummary(result) : null,
    };
  };

  const reset = () => {
    clearGeometry();
    group.visible = false;
    group.position.set(0, 0, 0);
    currentStatusKey = null;
  };

  const dispose = () => {
    reset();
    worldGroup.remove(group);
  };

  const getStats = (): HabitableZoneOverlayStats => ({
    rebuildCount,
    activeGeometries: activeGeos.length,
    activeMaterials: activeMats.length,
    totalDisposedGeometries,
    totalDisposedMaterials,
    childCount: group.children.length,
  });

  return {
    group,
    sync,
    reset,
    dispose,
    getStats,
  };
}
