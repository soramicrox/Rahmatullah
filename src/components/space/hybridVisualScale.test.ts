import {
  SOLAR_HYBRID_ORBIT_CONFIG,
  computeAdaptiveVisualRadius,
  mapPhysicsPosToVisual,
  mapPhysicsRadiusToVisual,
  mapVisualPosToPhysics,
  mapVisualRadiusToPhysics,
  type Vec3Point,
} from './hybridVisualScale';
import type {BodyKind, PresetScenarioId} from './solarPhysics';

/**
 * Pure mathematical validation suite for Hybrid Solar System Visualization (Step 2.2.1).
 * Zero external test framework dependencies; executable directly via `npx tsx`.
 */

export interface HybridValidationRow {
  label: string;
  rPhys: number;
  rVis: number;
  ratio: number;
  roundTripErr: number;
}

export interface AdaptiveValidationSample {
  label: string;
  bodyKind: BodyKind;
  physicalRadius: number;
  closeUpRadius: number;
  midRadius: number;
  overviewRadius: number;
  farRadius: number;
  maxRatio: number;
}

export interface HybridValidationReport {
  passedChecks: number;
  totalChecks: number;
  maxRadialRoundTripErr: number;
  maxVec3RoundTripErr: number;
  maxDirectionDrift: number;
  planetRows: HybridValidationRow[];
  adaptiveSamples: AdaptiveValidationSample[];
}

function assertCondition(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`HybridVisualScale validation failed: ${message}`);
  }
}

export function runHybridVisualScaleValidation(): HybridValidationReport {
  let passedChecks = 0;
  const check = (cond: boolean, msg: string) => {
    assertCondition(cond, msg);
    passedChecks++;
  };

  const hinge = SOLAR_HYBRID_ORBIT_CONFIG.hingeRadius;
  const ROUND_TRIP_TOL = 1e-9;
  const DIR_TOL = 1e-12;

  // 1. Radius zero & defensive non-finite/negative origin checks
  check(mapPhysicsRadiusToVisual(0, 'solar') === 0, 'r=0 forward must be 0');
  check(mapVisualRadiusToPhysics(0, 'solar') === 0, 'r=0 inverse must be 0');
  for (const invalid of [-10, -1e-6, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    check(mapPhysicsRadiusToVisual(invalid, 'solar') === 0, `invalid forward input ${invalid} must return 0`);
    check(mapVisualRadiusToPhysics(invalid, 'solar') === 0, `invalid inverse input ${invalid} must return 0`);
  }

  // 2. Inner-region progressive expansion & exact round-trip (Mercury, Venus, Earth, Mars, Habitable Zone bounds)
  const innerSamples = [1e-6, 42, 95, 145, 157.6, 210, 285, 352.0, 371.3, 379.999];
  const innerMinFactor = SOLAR_HYBRID_ORBIT_CONFIG.innerExpansionFactor;
  let prevInnerRatio = innerMinFactor;
  for (const r of innerSamples) {
    const vis = mapPhysicsRadiusToVisual(r, 'solar');
    const back = mapVisualRadiusToPhysics(vis, 'solar');
    const ratio = vis / r;
    const err = Math.abs(back - r);
    check(vis > r * innerMinFactor, `inner r=${r} must expand beyond ${innerMinFactor}x (got ${vis})`);
    check(ratio >= prevInnerRatio - 1e-12, `inner expansion ratio must grow progressively at r=${r}`);
    check(err <= Math.max(ROUND_TRIP_TOL, r * 1e-11), `inner round-trip r=${r} failed: err=${err}`);
    prevInnerRatio = ratio;
  }

  // 2b. Mercury, Venus, Earth, Mars radial expansion & separation (~1.5x-1.7x)
  const rMercVis = mapPhysicsRadiusToVisual(95, 'solar');
  const rVenusVis = mapPhysicsRadiusToVisual(145, 'solar');
  const rEarthVis = mapPhysicsRadiusToVisual(210, 'solar');
  const rMarsVis = mapPhysicsRadiusToVisual(285, 'solar');
  const rJupVis = mapPhysicsRadiusToVisual(540, 'solar');
  const rSatVis = mapPhysicsRadiusToVisual(740, 'solar');
  const rUrVis = mapPhysicsRadiusToVisual(960, 'solar');
  const rNepVis = mapPhysicsRadiusToVisual(1180, 'solar');

  check(rMercVis / 95 >= 1.5 && rMercVis / 95 <= 1.7, `Mercury expansion ratio out of 1.5-1.7 target: ${rMercVis / 95}`);
  check(rVenusVis / 145 >= 1.5 && rVenusVis / 145 <= 1.7, `Venus expansion ratio out of 1.5-1.7 target: ${rVenusVis / 145}`);
  check(rEarthVis / 210 >= 1.5 && rEarthVis / 210 <= 1.7, `Earth expansion ratio out of 1.5-1.7 target: ${rEarthVis / 210}`);
  check(rMarsVis / 285 >= 1.5 && rMarsVis / 285 <= 1.7, `Mars expansion ratio out of 1.5-1.7 target: ${rMarsVis / 285}`);
  check(rMercVis > 95 && (rVenusVis - rMercVis) > (145 - 95) * 1.5, 'Mercury-Venus separation must expand >=1.5x');
  check((rEarthVis - rVenusVis) > (210 - 145) * 1.5, 'Venus-Earth separation must expand >=1.5x');
  check((rMarsVis - rEarthVis) > (285 - 210) * 1.5, 'Earth-Mars separation must expand >=1.5x');
  check((rJupVis - rMarsVis) > (580.32 - 285), 'Jupiter must remain well separated beyond Mars');
  check((rSatVis - rJupVis) > (740 - 540), 'Saturn must remain well separated beyond Jupiter');
  check((rUrVis - rSatVis) > (960 - 740), 'Uranus must remain well separated beyond Saturn');
  check((rNepVis - rUrVis) > (1180 - 960), 'Neptune must remain well separated beyond Uranus');

  // 3. Previous 380-unit hinge continuity, smoothness & round-trip + legacy 1:1 opt-in verification
  const atHinge = mapPhysicsRadiusToVisual(hinge, 'solar');
  const backHinge = mapVisualRadiusToPhysics(atHinge, 'solar');
  check(atHinge > hinge * innerMinFactor, 'r=380 expands smoothly in full Hybrid mode');
  check(Math.abs(backHinge - hinge) <= ROUND_TRIP_TOL, 'r=380 inverse round-trip must succeed');

  const legacyConfig = {hingeRadius: 380, innerExpansionFactor: 1, expansionSlope: 1.65, transitionScale: 420};
  check(mapPhysicsRadiusToVisual(210, 'solar', legacyConfig) === 210, 'legacy innerExpansionFactor=1 keeps 1:1');
  check(mapPhysicsRadiusToVisual(hinge, 'solar', legacyConfig) === hinge, 'legacy hinge forward equals hinge');
  check(mapVisualRadiusToPhysics(hinge, 'solar', legacyConfig) === hinge, 'legacy hinge inverse equals hinge');
  check(Math.abs(mapPhysicsRadiusToVisual(540, 'solar', legacyConfig) - 580.3180391617057) < 1e-9, 'legacy outer baseline preserved');

  // 4. Continuity, C^1/C^2 smoothness, and bounded slope across the previous 380-unit hinge & inner boundaries
  const eps = 1e-4;
  for (const probe of [95, 210, 285, hinge, 540]) {
    const below = mapPhysicsRadiusToVisual(probe - eps, 'solar');
    const center = mapPhysicsRadiusToVisual(probe, 'solar');
    const above = mapPhysicsRadiusToVisual(probe + eps, 'solar');
    const slopeLeft = (center - below) / eps;
    const slopeRight = (above - center) / eps;
    check(Math.abs(above - center - (center - below)) < 1e-6, `slope continuity across r=${probe}`);
    check(slopeLeft >= innerMinFactor && slopeRight <= 1 + SOLAR_HYBRID_ORBIT_CONFIG.expansionSlope + 1e-9, `slope bounds at r=${probe}`);
  }

  // 4b. Asymptotic outer slope matches 1 + expansionSlope (no accidental double expansion) & tunable override
  const farR1 = 1e6;
  const farR2 = 1e6 + 1000;
  const farSlope = (mapPhysicsRadiusToVisual(farR2, 'solar') - mapPhysicsRadiusToVisual(farR1, 'solar')) / 1000;
  const expectedFarSlope = 1 + SOLAR_HYBRID_ORBIT_CONFIG.expansionSlope;
  check(Math.abs(farSlope - expectedFarSlope) < 1e-2, `asymptotic outer slope ${farSlope} must converge to ${expectedFarSlope}`);

  const customCfg = {innerExpansionFactor: 1.65, transitionScale: 850};
  const customVis = mapPhysicsRadiusToVisual(210, 'solar', customCfg);
  const customBack = mapVisualRadiusToPhysics(customVis, 'solar', customCfg);
  check(customVis > 210 * 1.65 && Math.abs(customBack - 210) < ROUND_TRIP_TOL, 'tunable innerExpansionFactor round-trip');

  // 5–8. Inner, Asteroid Belt, Outer planets, Pluto, Kuiper Belt, and very large radii + round-trip + strict monotonicity
  const radialCheckPoints = [
    0,
    1e-9,
    1e-6,
    50,
    95,
    145,
    210,
    285,
    350,
    hinge,
    hinge + 0.01,
    406,
    462,
    540,
    740,
    960,
    1180,
    1255,
    1340,
    1660,
    1940,
    3500,
    12000,
    100000,
    1e6,
  ];

  let prevVis = -1;
  let maxRadialRoundTripErr = 0;
  for (const r of radialCheckPoints) {
    const rVis = mapPhysicsRadiusToVisual(r, 'solar');
    const rBack = mapVisualRadiusToPhysics(rVis, 'solar');
    const err = Math.abs(rBack - r);
    maxRadialRoundTripErr = Math.max(maxRadialRoundTripErr, err);

    check(Number.isFinite(rVis) && Number.isFinite(rBack), `finite output for r=${r}`);
    check(rVis > prevVis, `strict monotonicity violated at r=${r} (${rVis} <= ${prevVis})`);
    check(
      err <= Math.max(ROUND_TRIP_TOL, r * 1e-11),
      `round-trip error too large at r=${r}: err=${err}`,
    );
    prevVis = rVis;
  }

  // Dense monotonicity sweep across 0..4000 step 5
  let densePrev = -1;
  for (let r = 0; r <= 4000; r += 5) {
    const v = mapPhysicsRadiusToVisual(r, 'solar');
    check(v > densePrev, `dense monotonicity failed at r=${r}`);
    densePrev = v;
  }

  // Preset identity checks
  const identityPresets: PresetScenarioId[] = [
    'earth-mars-collision',
    'trappist-1',
    'kepler-16',
  ];
  for (const pid of identityPresets) {
    for (const r of [0, 95, 210, 540, 1340, 5000]) {
      check(
        mapPhysicsRadiusToVisual(r, pid) === r,
        `identity preset ${pid} radius forward mismatch at ${r}`,
      );
      check(
        mapVisualRadiusToPhysics(r, pid) === r,
        `identity preset ${pid} radius inverse mismatch at ${r}`,
      );
    }
    const p: Vec3Point = {x: 612.5, y: -44.25, z: -980.75};
    const pv = mapPhysicsPosToVisual(p, {x: 15, y: -3, z: 22}, pid);
    const pb = mapVisualPosToPhysics(pv, {x: 15, y: -3, z: 22}, pid);
    check(
      pv.x === p.x && pv.y === p.y && pv.z === p.z,
      `identity preset ${pid} position forward mismatch`,
    );
    check(
      pb.x === p.x && pb.y === p.y && pb.z === p.z,
      `identity preset ${pid} position inverse mismatch`,
    );
  }

  // 9 & 10. 3D Vec3 mapping with X, Y, Z components and non-origin primary star
  const starCenters: Vec3Point[] = [
    {x: 0, y: 0, z: 0},
    {x: 145.5, y: -32.25, z: 88.75},
    {x: -420, y: 120, z: -310},
  ];
  const relVectors: Vec3Point[] = [
    {x: 0, y: 0, z: 0},
    {x: 120, y: -45, z: 95}, // inside hinge
    {x: -410, y: 185, z: 520}, // Jupiter/Saturn range
    {x: 920, y: -340, z: -1150}, // Pluto/Kuiper range
    {x: 2400, y: 800, z: -1600}, // Far outer range
  ];

  let maxVec3RoundTripErr = 0;
  let maxDirectionDrift = 0;

  for (const star of starCenters) {
    // Primary star position itself stays invariant
    const starVis = mapPhysicsPosToVisual(star, star, 'solar');
    check(
      starVis.x === star.x && starVis.y === star.y && starVis.z === star.z,
      'primary star center must remain unchanged',
    );

    for (const rel of relVectors) {
      const phys: Vec3Point = {x: star.x + rel.x, y: star.y + rel.y, z: star.z + rel.z};
      const vis = mapPhysicsPosToVisual(phys, star, 'solar');
      const back = mapVisualPosToPhysics(vis, star, 'solar');

      check(
        Number.isFinite(vis.x) &&
          Number.isFinite(vis.y) &&
          Number.isFinite(vis.z) &&
          Number.isFinite(back.x) &&
          Number.isFinite(back.y) &&
          Number.isFinite(back.z),
        '3D mapped coordinates must be finite',
      );

      const err = Math.hypot(back.x - phys.x, back.y - phys.y, back.z - phys.z);
      maxVec3RoundTripErr = Math.max(maxVec3RoundTripErr, err);
      check(err <= 1e-8, `3D round-trip error exceeded tolerance: ${err}`);

      const rPhys = Math.hypot(rel.x, rel.y, rel.z);
      if (rPhys > 0) {
        const vRelX = vis.x - star.x;
        const vRelY = vis.y - star.y;
        const vRelZ = vis.z - star.z;
        const rVis = Math.hypot(vRelX, vRelY, vRelZ);
        const dotUnit =
          (rel.x * vRelX + rel.y * vRelY + rel.z * vRelZ) / (rPhys * rVis);
        const drift = Math.abs(1 - dotUnit);
        maxDirectionDrift = Math.max(maxDirectionDrift, drift);
        check(drift <= DIR_TOL, `radial direction drifted: ${drift}`);
      }
    }
  }

  // Adaptive Visual Radius validation
  const adaptiveInputs: Array<{label: string; bodyKind: BodyKind; r: number}> = [
    {label: 'Sun', bodyKind: 'sun', r: 22.0},
    {label: 'Mercury', bodyKind: 'planet', r: 3.0},
    {label: 'Earth', bodyKind: 'planet', r: 5.0},
    {label: 'Moon', bodyKind: 'moon', r: 1.45},
    {label: 'Mars', bodyKind: 'planet', r: 3.8},
    {label: 'Jupiter', bodyKind: 'planet', r: 11.4},
    {label: 'Io', bodyKind: 'moon', r: 1.75},
    {label: 'Saturn', bodyKind: 'planet', r: 9.6},
    {label: 'Pluto', bodyKind: 'dwarf', r: 2.8},
  ];

  const adaptiveSamples: AdaptiveValidationSample[] = [];
  for (const item of adaptiveInputs) {
    const rClose = computeAdaptiveVisualRadius({
      physicalRadius: item.r,
      cameraDistance: 65,
      bodyKind: item.bodyKind,
      presetId: 'solar',
    });
    const rMid = computeAdaptiveVisualRadius({
      physicalRadius: item.r,
      cameraDistance: 750,
      bodyKind: item.bodyKind,
      presetId: 'solar',
    });
    const rOverview = computeAdaptiveVisualRadius({
      physicalRadius: item.r,
      cameraDistance: 2800,
      bodyKind: item.bodyKind,
      presetId: 'solar',
    });
    const rFar = computeAdaptiveVisualRadius({
      physicalRadius: item.r,
      cameraDistance: 8000,
      bodyKind: item.bodyKind,
      presetId: 'solar',
    });

    check(rClose === item.r, `${item.label} close-up must be 1:1 (${rClose} vs ${item.r})`);
    check(
      rClose <= rMid && rMid <= rOverview && rOverview <= rFar,
      `${item.label} adaptive radius must be non-decreasing with camera distance`,
    );

    // Non-solar preset identity check
    check(
      computeAdaptiveVisualRadius({
        physicalRadius: item.r,
        cameraDistance: 2800,
        bodyKind: item.bodyKind,
        presetId: 'trappist-1',
      }) === item.r,
      `${item.label} non-solar adaptive radius must be identity`,
    );

    adaptiveSamples.push({
      label: item.label,
      bodyKind: item.bodyKind,
      physicalRadius: item.r,
      closeUpRadius: rClose,
      midRadius: rMid,
      overviewRadius: rOverview,
      farRadius: rFar,
      maxRatio: rFar / item.r,
    });
  }

  // Ensure Star stays bounded (<= 1.25x), Moon never dominates Earth/Jupiter, and planetary hierarchy holds
  const sunSample = adaptiveSamples.find((s) => s.label === 'Sun')!;
  const mercurySample = adaptiveSamples.find((s) => s.label === 'Mercury')!;
  const marsSample = adaptiveSamples.find((s) => s.label === 'Mars')!;
  const earthSample = adaptiveSamples.find((s) => s.label === 'Earth')!;
  const moonSample = adaptiveSamples.find((s) => s.label === 'Moon')!;
  const saturnSample = adaptiveSamples.find((s) => s.label === 'Saturn')!;
  const jupiterSample = adaptiveSamples.find((s) => s.label === 'Jupiter')!;
  const ioSample = adaptiveSamples.find((s) => s.label === 'Io')!;
  check(sunSample.maxRatio <= 1.25, `Sun adaptive boost too high: ${sunSample.maxRatio}`);
  check(
    jupiterSample.overviewRadius > saturnSample.overviewRadius &&
      saturnSample.overviewRadius > earthSample.overviewRadius &&
      earthSample.overviewRadius > marsSample.overviewRadius &&
      marsSample.overviewRadius > mercurySample.overviewRadius,
    'Overview visual hierarchy Jupiter > Saturn > Earth > Mars > Mercury must hold',
  );
  check(moonSample.overviewRadius < earthSample.overviewRadius * 0.3, 'Moon must not dominate Earth');
  check(ioSample.overviewRadius < jupiterSample.overviewRadius * 0.25, 'Io must not dominate Jupiter');

  // Build comparison table for key Solar System orbits & belts
  const tableSpecs: Array<{label: string; rPhys: number}> = [
    {label: 'Mercury', rPhys: 95},
    {label: 'Venus', rPhys: 145},
    {label: 'Earth', rPhys: 210},
    {label: 'Mars', rPhys: 285},
    {label: 'Asteroid Belt (Inner)', rPhys: 350},
    {label: 'Hinge / Outer HZ Boundary', rPhys: hinge},
    {label: 'Asteroid Belt (Outer)', rPhys: 462},
    {label: 'Jupiter', rPhys: 540},
    {label: 'Saturn', rPhys: 740},
    {label: 'Uranus', rPhys: 960},
    {label: 'Neptune', rPhys: 1180},
    {label: 'Kuiper Belt (Inner)', rPhys: 1255},
    {label: 'Pluto (Perihelion/Ref)', rPhys: 1340},
    {label: 'Kuiper Belt (Outer)', rPhys: 1660},
    {label: 'Pluto (Aphelion ~1940)', rPhys: 1940},
  ];

  const planetRows: HybridValidationRow[] = tableSpecs.map((spec) => {
    const rVis = mapPhysicsRadiusToVisual(spec.rPhys, 'solar');
    const rBack = mapVisualRadiusToPhysics(rVis, 'solar');
    return {
      label: spec.label,
      rPhys: spec.rPhys,
      rVis,
      ratio: spec.rPhys > 0 ? rVis / spec.rPhys : 1,
      roundTripErr: Math.abs(rBack - spec.rPhys),
    };
  });

  return {
    passedChecks,
    totalChecks: passedChecks,
    maxRadialRoundTripErr,
    maxVec3RoundTripErr,
    maxDirectionDrift,
    planetRows,
    adaptiveSamples,
  };
}

// Run automatically when executed directly under tsx / node CLI
const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv.some((arg) => arg.includes('hybridVisualScale.test'));

if (isDirectExecution) {
  const report = runHybridVisualScaleValidation();
  console.log(JSON.stringify(report, null, 2));
}
