import {
  AU_IN_WORLD_UNITS,
  AU_METERS,
  G_CONST,
  G_SI,
  M_EARTH_KG,
  SUN_MASS,
  computeSimToRealDaysFactor,
  computeSimVelocityToKmS,
  type CelestialBody,
  type CometObject,
} from './solarPhysics';

/**
 * Pure computational astrophysics analysis engine (Phase A.5.2 — Step 1).
 *
 * Strictly side-effect free:
 * - Never mutates CelestialBody, CometObject, or simulator state.
 * - Never constructs Three.js objects or touches browser/React APIs.
 * - Matches the exact effective gravitational parameters and coordinate conversions
 *   used by stepPhysicsBatch3D and stepComets3D.
 */

export const SOLAR_EFFECTIVE_TEMP_K = 5778;
export const MOON_KM_PER_WORLD_UNIT = 384400 / 42.0;
export const SIM_SOFTENING_SQ = 0.04;
export const MIN_STELLAR_TEMP_K = 1000;
/**
 * Conservative far-field circumbinary dynamical warning heuristic (~2.5× binary separation),
 * inspired by Holman & Wiegert (1999). Used uniformly as a cautionary boundary across
 * habitable-zone and osculating two-body approximations (not a universal instability law).
 */
export const CIRCUMBINARY_WARNING_SEP_MULTIPLIER = 2.5;

// Kopparapu et al. (2013 / 2014 Erratum, 1 M_earth) parametric HZ coefficients (valid 2600K..7200K)
const KOPPARAPU_T_MIN_K = 2600;
const KOPPARAPU_T_MAX_K = 7200;
const KOPPARAPU_T_REF_K = 5780;

interface KopparapuCoeffs {
  sSun: number;
  a: number;
  b: number;
  c: number;
  d: number;
}

const HZ_RECENT_VENUS: KopparapuCoeffs = {
  sSun: 1.776,
  a: 2.136e-4,
  b: 2.533e-8,
  c: -1.332e-11,
  d: -3.097e-15,
};

const HZ_RUNAWAY_GREENHOUSE: KopparapuCoeffs = {
  sSun: 1.107,
  a: 1.332e-4,
  b: 1.58e-8,
  c: -8.308e-12,
  d: -1.931e-15,
};

const HZ_MAX_GREENHOUSE: KopparapuCoeffs = {
  sSun: 0.356,
  a: 6.171e-5,
  b: 1.698e-9,
  c: -3.198e-12,
  d: -5.575e-16,
};

const HZ_EARLY_MARS: KopparapuCoeffs = {
  sSun: 0.32,
  a: 5.547e-5,
  b: 1.526e-9,
  c: -2.874e-12,
  d: -5.011e-16,
};

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface StellarLuminosityResult {
  starId: string;
  starName: string;
  effectiveTempK: number;
  effectiveRadiusSolar: number;
  luminositySolar: number | null;
  massSolar: number;
  isValid: boolean;
  isApproximate: boolean;
  statusNote: string | null;
}

export type HabitableZoneValidity =
  | 'valid'
  | 'clamped_temp'
  | 'circumbinary_approx'
  | 'invalid';

export interface HabitableZoneResult {
  mode: 'single_star' | 'circumbinary' | 'unsupported';
  validity: HabitableZoneValidity;
  isValid: boolean;
  isApproximate: boolean;
  centerWorld: Vec3;
  effectiveTempK: number;
  rawEffectiveTempK: number;
  totalLuminositySolar: number;
  individualStars: StellarLuminosityResult[];
  auWorldUnits: number;
  recentVenusAu: number;
  runawayGreenhouseAu: number;
  maximumGreenhouseAu: number;
  earlyMarsAu: number;
  recentVenusWorld: number;
  runawayGreenhouseWorld: number;
  maximumGreenhouseWorld: number;
  earlyMarsWorld: number;
  unstableInnerBoundaryAu: number | null;
  unstableInnerBoundaryWorld: number | null;
  warnings: string[];
  scientificNote: string;
}

export type OrbitRegime =
  | 'near_circular'
  | 'elliptical'
  | 'radial_bound'
  | 'near_parabolic'
  | 'hyperbolic'
  | 'unbound_no_gravity'
  | 'non_keplerian'
  | 'unsupported'
  | 'invalid';

export type AttractorKind =
  | 'star'
  | 'binary_barycenter'
  | 'parent_planet'
  | 'none';

export interface OrbitalElementsResult {
  bodyId: string;
  bodyName: string;
  regime: OrbitRegime;
  isBound: boolean;
  isValid: boolean;
  isApproximate: boolean;
  distanceUnitMode: 'au' | 'km';
  attractorKind: AttractorKind;
  attractorId: string | null;
  attractorName: string | null;
  attractorCenterWorld: Vec3;
  muSim: number;
  auWorldUnits: number;
  kmPerWorldUnit: number;
  currentDistanceWorld: number;
  currentDistanceAu: number;
  currentDistanceKm: number;
  orbitalSpeedSim: number;
  orbitalSpeedKmS: number;
  circularVelocityKmS: number;
  orbitalEscapeVelocityKmS: number;
  hyperbolicExcessVelocityKmS: number | null;
  specificEnergySim: number | null;
  specificAngularMomentumSim: number;
  eccentricityVector: Vec3;
  eccentricity: number | null;
  semiMajorAxisWorld: number | null;
  semiMajorAxisAu: number | null;
  semiMajorAxisKm: number | null;
  semiLatusRectumWorld: number | null;
  semiLatusRectumAu: number | null;
  semiLatusRectumKm: number | null;
  periapsisWorld: number | null;
  periapsisAu: number | null;
  periapsisKm: number | null;
  apoapsisWorld: number | null;
  apoapsisAu: number | null;
  apoapsisKm: number | null;
  truePeriodDays: number | null;
  truePeriodYears: number | null;
  truePeriodSimTime: number | null;
  inclinationDeg: number | null;
  periapsisDirection: Vec3;
  orbitNormalDirection: Vec3;
  semiMinorAxisDirection: Vec3;
  periapsisWorldPos: Vec3 | null;
  apoapsisWorldPos: Vec3 | null;
  warnings: string[];
  unsupportedReason: string | null;
}

export interface OrbitalConicSample {
  isValid: boolean;
  regime: OrbitRegime;
  isClosed: boolean;
  pointCount: number;
  pointsWorld: Vec3[];
  periapsisWorldPos: Vec3 | null;
  apoapsisWorldPos: Vec3 | null;
  semiMajorChordWorld: [Vec3, Vec3] | null;
  warnings: string[];
}

function isFinitePositive(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

function isFiniteNonNegative(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

function hasValidKinematics(obj: {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}): boolean {
  return (
    Number.isFinite(obj.x) &&
    Number.isFinite(obj.y) &&
    Number.isFinite(obj.z) &&
    Number.isFinite(obj.vx) &&
    Number.isFinite(obj.vy) &&
    Number.isFinite(obj.vz)
  );
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function evaluateKopparapuFlux(coeffs: KopparapuCoeffs, tEffK: number): number {
  const tStar = clamp(tEffK, KOPPARAPU_T_MIN_K, KOPPARAPU_T_MAX_K) - KOPPARAPU_T_REF_K;
  const t2 = tStar * tStar;
  const t3 = t2 * tStar;
  const t4 = t2 * t2;
  return Math.max(
    1e-4,
    coeffs.sSun + coeffs.a * tStar + coeffs.b * t2 + coeffs.c * t3 + coeffs.d * t4,
  );
}

/**
 * Stefan-Boltzmann bolometric luminosity (L / L_sun) matching the simulator's
 * dynamic mass-radius and mass-temperature scaling in computeBodyPhysicsMetrics.
 */
export function computeStellarLuminosity(
  star: CelestialBody | null | undefined,
): StellarLuminosityResult {
  if (!star || star.kind !== 'sun') {
    return {
      starId: star?.id ?? 'unknown',
      starName: star?.name ?? 'Unknown',
      effectiveTempK: 0,
      effectiveRadiusSolar: 0,
      luminositySolar: null,
      massSolar: 0,
      isValid: false,
      isApproximate: false,
      statusNote: 'Objek bukan bintang (kind !== "sun").',
    };
  }

  if (!isFinitePositive(star.mass) || !isFinitePositive(star.baseMass)) {
    return {
      starId: star.id,
      starName: star.name,
      effectiveTempK: 0,
      effectiveRadiusSolar: 0,
      luminositySolar: null,
      massSolar: 0,
      isValid: false,
      isApproximate: false,
      statusNote: 'Massa bintang tidak valid atau nol.',
    };
  }

  let baseStarTempK: number;
  let tempApproximate = false;
  if (isFinitePositive(star.starTempK)) {
    baseStarTempK = star.starTempK;
  } else if (Number.isFinite(star.temperatureC) && star.temperatureC + 273.15 > 0) {
    baseStarTempK = star.temperatureC + 273.15;
    tempApproximate = true;
  } else {
    return {
      starId: star.id,
      starName: star.name,
      effectiveTempK: 0,
      effectiveRadiusSolar: 0,
      luminositySolar: null,
      massSolar: star.mass / SUN_MASS,
      isValid: false,
      isApproximate: false,
      statusNote: 'Suhu efektif bintang (starTempK / temperatureC) tidak tersedia.',
    };
  }

  if (baseStarTempK < MIN_STELLAR_TEMP_K) {
    return {
      starId: star.id,
      starName: star.name,
      effectiveTempK: 0,
      effectiveRadiusSolar: 0,
      luminositySolar: null,
      massSolar: star.mass / SUN_MASS,
      isValid: false,
      isApproximate: tempApproximate,
      statusNote: `Suhu efektif (${Math.round(baseStarTempK)} K) berada di bawah ambang fisik bintang (< ${MIN_STELLAR_TEMP_K} K).`,
    };
  }

  let baseStarRadiusSolar: number;
  let radiusApproximate = false;
  if (isFinitePositive(star.starRadiusSolar)) {
    baseStarRadiusSolar = star.starRadiusSolar;
  } else if (isFinitePositive(star.diameterKm)) {
    baseStarRadiusSolar = (star.diameterKm * 500) / 6.9634e8;
    radiusApproximate = true;
  } else {
    return {
      starId: star.id,
      starName: star.name,
      effectiveTempK: 0,
      effectiveRadiusSolar: 0,
      luminositySolar: null,
      massSolar: star.mass / SUN_MASS,
      isValid: false,
      isApproximate: false,
      statusNote: 'Radius bintang (starRadiusSolar / diameterKm) tidak tersedia.',
    };
  }

  const starMassRatio = Math.max(0.05, star.mass / star.baseMass);
  const effectiveRadiusSolar = baseStarRadiusSolar * Math.pow(starMassRatio, 0.75);
  // Preserve explicit base temperatures without raising them to 1800 K; only apply the
  // mass-shrinkage floor (1800 K) when an initially >=1800 K star loses mass dynamically.
  const effectiveTempK =
    Math.abs(starMassRatio - 1) <= 1e-6
      ? baseStarTempK
      : Math.max(
          baseStarTempK >= 1800 ? 1800 : MIN_STELLAR_TEMP_K,
          baseStarTempK * Math.pow(starMassRatio, 0.45),
        );
  const tRatio = effectiveTempK / SOLAR_EFFECTIVE_TEMP_K;
  const luminositySolar =
    effectiveRadiusSolar * effectiveRadiusSolar * Math.pow(tRatio, 4);

  if (!Number.isFinite(luminositySolar) || luminositySolar <= 0) {
    return {
      starId: star.id,
      starName: star.name,
      effectiveTempK: 0,
      effectiveRadiusSolar: 0,
      luminositySolar: null,
      massSolar: star.mass / SUN_MASS,
      isValid: false,
      isApproximate: false,
      statusNote: 'Hasil luminositas tidak terdefinisi.',
    };
  }

  const isApproximate = tempApproximate || radiusApproximate;
  return {
    starId: star.id,
    starName: star.name,
    effectiveTempK,
    effectiveRadiusSolar,
    luminositySolar,
    massSolar: star.mass / SUN_MASS,
    isValid: true,
    isApproximate,
    statusNote: isApproximate
      ? 'Menggunakan fallback temperatureC/diameterKm karena metadata starTempK atau starRadiusSolar tidak lengkap.'
      : null,
  };
}

/**
 * Computes conservative and optimistic Circumstellar Habitable Zone (CHZ) radii
 * using the Kopparapu et al. (2013/2014) parametric model.
 *
 * Supports:
 * - Single star systems (Solar System, TRAPPIST-1, spawned stars)
 * - Binary star systems (Kepler-16) using combined luminosity centered on the binary barycenter,
 *   with explicit circumbinary approximation and inner instability warnings.
 */
export function computeHabitableZone(
  bodies: readonly CelestialBody[],
  auWorldUnits: number = AU_IN_WORLD_UNITS,
): HabitableZoneResult {
  const emptyUnsupported = (reason: string): HabitableZoneResult => ({
    mode: 'unsupported',
    validity: 'invalid',
    isValid: false,
    isApproximate: false,
    centerWorld: {x: 0, y: 0, z: 0},
    effectiveTempK: 0,
    rawEffectiveTempK: 0,
    totalLuminositySolar: 0,
    individualStars: [],
    auWorldUnits: isFinitePositive(auWorldUnits) ? auWorldUnits : AU_IN_WORLD_UNITS,
    recentVenusAu: 0,
    runawayGreenhouseAu: 0,
    maximumGreenhouseAu: 0,
    earlyMarsAu: 0,
    recentVenusWorld: 0,
    runawayGreenhouseWorld: 0,
    maximumGreenhouseWorld: 0,
    earlyMarsWorld: 0,
    unstableInnerBoundaryAu: null,
    unstableInnerBoundaryWorld: null,
    warnings: [reason],
    scientificNote:
      'Batas zona layak huni radiatif menunjukkan rentang fluks bintang untuk stabilitas air cair teoritis jika planet berbatu memiliki atmosfer dan tekanan permukaan yang memadai; ini bukan jaminan adanya air atau kehidupan.',
  });

  if (!Array.isArray(bodies) || !isFinitePositive(auWorldUnits)) {
    return emptyUnsupported('Data sistem atau skala AU tidak valid.');
  }

  const stars = bodies.filter((b) => b.kind === 'sun');
  if (stars.length === 0) {
    return emptyUnsupported('Tidak ada bintang aktif dalam sistem untuk menghitung zona radiatif.');
  }

  if (stars.length > 2) {
    return emptyUnsupported(
      `Sistem memiliki ${stars.length} bintang; estimasi zona layak huni 1D tidak terdefinisi untuk >2 bintang.`,
    );
  }

  const lumResults = stars.map((s) => computeStellarLuminosity(s));
  if (lumResults.some((r) => !r.isValid || r.luminositySolar === null)) {
    const failed = lumResults.find((r) => !r.isValid);
    return emptyUnsupported(
      failed?.statusNote ?? 'Parameter bintang tidak lengkap untuk menghitung luminositas.',
    );
  }

  const warnings: string[] = [];
  for (const r of lumResults) {
    if (r.statusNote) warnings.push(`${r.starName}: ${r.statusNote}`);
  }

  let centerWorld: Vec3;
  let totalLuminositySolar = 0;
  let rawEffectiveTempK = 0;
  let unstableInnerBoundaryWorld: number | null = null;
  let unstableInnerBoundaryAu: number | null = null;
  let mode: HabitableZoneResult['mode'] = 'single_star';

  if (stars.length === 1) {
    const star = stars[0];
    if (!hasValidKinematics(star)) {
      return emptyUnsupported('Posisi bintang tidak valid (NaN/Infinity).');
    }
    centerWorld = {x: star.x, y: star.y, z: star.z};
    totalLuminositySolar = lumResults[0].luminositySolar!;
    rawEffectiveTempK = lumResults[0].effectiveTempK;
  } else {
    const sA = stars[0];
    const sB = stars[1];
    if (!hasValidKinematics(sA) || !hasValidKinematics(sB)) {
      return emptyUnsupported('Posisi salah satu bintang ganda tidak valid (NaN/Infinity).');
    }
    const mTotal = sA.mass + sB.mass;
    if (!isFinitePositive(mTotal)) {
      return emptyUnsupported('Total massa bintang ganda tidak valid.');
    }
    centerWorld = {
      x: (sA.mass * sA.x + sB.mass * sB.x) / mTotal,
      y: (sA.mass * sA.y + sB.mass * sB.y) / mTotal,
      z: (sA.mass * sA.z + sB.mass * sB.z) / mTotal,
    };

    const lA = lumResults[0].luminositySolar!;
    const lB = lumResults[1].luminositySolar!;
    totalLuminositySolar = lA + lB;
    rawEffectiveTempK = (lA * lumResults[0].effectiveTempK + lB * lumResults[1].effectiveTempK) / totalLuminositySolar;
    mode = 'circumbinary';

    const sepWorld = Math.hypot(sB.x - sA.x, sB.y - sA.y, sB.z - sA.z);
    // Conservative far-field circumbinary heuristic (~2.5x binary separation, inspired by Holman & Wiegert 1999)
    unstableInnerBoundaryWorld = sepWorld * CIRCUMBINARY_WARNING_SEP_MULTIPLIER;
    unstableInnerBoundaryAu = unstableInnerBoundaryWorld / auWorldUnits;
    warnings.push(
      `Estimasi sirkumbiner medan-jauh memakai jumlah luminositas ${sA.name} + ${sB.name} dari pusat massa bersama; fluks aktual berosilasi seiring orbit bintang ganda dan wilayah dalam (< ${unstableInnerBoundaryAu.toFixed(2)} AU, batas heuristik ${CIRCUMBINARY_WARNING_SEP_MULTIPLIER}× separasi) berpotensi mengalami gangguan dinamis kuat.`,
    );
  }

  const isTempClamped =
    rawEffectiveTempK < KOPPARAPU_T_MIN_K || rawEffectiveTempK > KOPPARAPU_T_MAX_K;
  const clampedTempK = clamp(rawEffectiveTempK, KOPPARAPU_T_MIN_K, KOPPARAPU_T_MAX_K);

  if (isTempClamped) {
    warnings.push(
      `Suhu efektif ${Math.round(rawEffectiveTempK)} K berada di luar rentang kalibrasi Kopparapu (${KOPPARAPU_T_MIN_K}–${KOPPARAPU_T_MAX_K} K); koefisien fluks dijepit ke ${Math.round(clampedTempK)} K sebagai pendekatan.`,
    );
  }

  const sRecentVenus = evaluateKopparapuFlux(HZ_RECENT_VENUS, clampedTempK);
  const sRunaway = evaluateKopparapuFlux(HZ_RUNAWAY_GREENHOUSE, clampedTempK);
  const sMaxGh = evaluateKopparapuFlux(HZ_MAX_GREENHOUSE, clampedTempK);
  const sEarlyMars = evaluateKopparapuFlux(HZ_EARLY_MARS, clampedTempK);

  const recentVenusAu = Math.sqrt(totalLuminositySolar / sRecentVenus);
  const runawayGreenhouseAu = Math.sqrt(totalLuminositySolar / sRunaway);
  const maximumGreenhouseAu = Math.sqrt(totalLuminositySolar / sMaxGh);
  const earlyMarsAu = Math.sqrt(totalLuminositySolar / sEarlyMars);

  const validity: HabitableZoneValidity =
    mode === 'circumbinary'
      ? 'circumbinary_approx'
      : isTempClamped
        ? 'clamped_temp'
        : 'valid';

  return {
    mode,
    validity,
    isValid: true,
    isApproximate:
      mode === 'circumbinary' ||
      isTempClamped ||
      lumResults.some((r) => r.isApproximate),
    centerWorld,
    effectiveTempK: clampedTempK,
    rawEffectiveTempK,
    totalLuminositySolar,
    individualStars: lumResults,
    auWorldUnits,
    recentVenusAu,
    runawayGreenhouseAu,
    maximumGreenhouseAu,
    earlyMarsAu,
    recentVenusWorld: recentVenusAu * auWorldUnits,
    runawayGreenhouseWorld: runawayGreenhouseAu * auWorldUnits,
    maximumGreenhouseWorld: maximumGreenhouseAu * auWorldUnits,
    earlyMarsWorld: earlyMarsAu * auWorldUnits,
    unstableInnerBoundaryAu,
    unstableInnerBoundaryWorld,
    warnings,
    scientificNote:
      'Batas zona layak huni radiatif (Kopparapu et al.) hanya menunjukkan rentang energi bintang tempat air cair mungkin bertahan di permukaan planet berbatu bertekanan atmosfer cukup; batas ini tidak menjamin adanya air cair maupun kehidupan.',
  };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function normVec(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function normalizeOrFallback(v: Vec3, fallback: Vec3): Vec3 {
  const len = normVec(v);
  if (!Number.isFinite(len) || len <= 1e-12) {
    return {...fallback};
  }
  return {x: v.x / len, y: v.y / len, z: v.z / len};
}

function orthogonalFallback(dir: Vec3): Vec3 {
  const candidate =
    Math.abs(dir.y) < 0.9 ? {x: 0, y: 1, z: 0} : {x: 1, y: 0, z: 0};
  return normalizeOrFallback(cross(dir, candidate), {x: 0, y: 1, z: 0});
}

function computeIntegratorClosePairScale(
  a: CelestialBody,
  b: CelestialBody,
  dist: number,
): number {
  const compactA =
    a.kind === 'planet' || a.kind === 'dwarf' || a.kind === 'moon' || a.kind === 'asteroid';
  const compactB =
    b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon' || b.kind === 'asteroid';
  if (!compactA || !compactB || (!a.userPerturbed && !b.userPerturbed)) {
    return 1;
  }
  const encR = Math.max(52, (a.radius + b.radius) * 5.5);
  if (dist >= encR) return 1;
  const u = clamp(1 - dist / encR, 0, 1);
  const smooth = u * u * (3 - 2 * u);
  return 1 + 920 * smooth;
}

interface AttractorResolution {
  status: 'ok' | 'no_gravity' | 'non_keplerian' | 'unsupported' | 'invalid';
  attractorKind: AttractorKind;
  attractorId: string | null;
  attractorName: string | null;
  attractorCenterWorld: Vec3;
  relPos: Vec3;
  relVel: Vec3;
  muSim: number;
  baseMuSim?: number;
  hostMassKgForPhysicalPeriod: number;
  isMoonBranch: boolean;
  isApproximate: boolean;
  warnings: string[];
  unsupportedReason: string | null;
}

function computeMoonSimToKmSScale(
  rWorld: number,
  baseMuMoonSim: number,
  hostMassKg: number,
  kmPerWorldUnit: number,
): number {
  if (!isFinitePositive(baseMuMoonSim) || !Number.isFinite(rWorld) || rWorld <= 0.05) {
    return 0;
  }
  const vCircBaseSim = Math.sqrt(baseMuMoonSim / rWorld);
  if (!isFinitePositive(vCircBaseSim)) return 0;
  const rMeters = Math.max(1e6, rWorld * kmPerWorldUnit * 1000);
  const vCircPhysicalKmS =
    Math.sqrt((G_SI * Math.max(1e12, hostMassKg)) / rMeters) / 1000;
  return vCircPhysicalKmS / vCircBaseSim;
}

function makeEmptyOrbitalResult(
  bodyId: string,
  bodyName: string,
  regime: OrbitRegime,
  auWorldUnits: number,
  kmPerWorldUnit: number,
  distanceUnitMode: 'au' | 'km',
  reason: string,
  attractor?: Partial<AttractorResolution>,
): OrbitalElementsResult {
  const center = attractor?.attractorCenterWorld ?? {x: 0, y: 0, z: 0};
  const r = attractor?.relPos ? normVec(attractor.relPos) : 0;
  const vSim = attractor?.relVel ? normVec(attractor.relVel) : 0;
  const moonScale =
    attractor?.isMoonBranch && isFinitePositive(attractor.baseMuSim ?? attractor.muSim)
      ? computeMoonSimToKmSScale(
          r,
          (attractor.baseMuSim ?? attractor.muSim)!,
          attractor.hostMassKgForPhysicalPeriod ?? M_EARTH_KG,
          kmPerWorldUnit,
        )
      : null;
  const speedKmS =
    moonScale !== null
      ? vSim * moonScale
      : computeSimVelocityToKmS(vSim, auWorldUnits);

  const distKm = r * kmPerWorldUnit;
  const distAu = distKm / (AU_METERS / 1000);

  return {
    bodyId,
    bodyName,
    regime,
    isBound: false,
    isValid: regime === 'unbound_no_gravity' || regime === 'non_keplerian',
    isApproximate: Boolean(attractor?.isApproximate),
    distanceUnitMode,
    attractorKind: attractor?.attractorKind ?? 'none',
    attractorId: attractor?.attractorId ?? null,
    attractorName: attractor?.attractorName ?? null,
    attractorCenterWorld: center,
    muSim: attractor?.muSim ?? 0,
    auWorldUnits,
    kmPerWorldUnit,
    currentDistanceWorld: r,
    currentDistanceAu: distAu,
    currentDistanceKm: distKm,
    orbitalSpeedSim: vSim,
    orbitalSpeedKmS: Number.isFinite(speedKmS) ? speedKmS : 0,
    circularVelocityKmS: 0,
    orbitalEscapeVelocityKmS: 0,
    hyperbolicExcessVelocityKmS: null,
    specificEnergySim: null,
    specificAngularMomentumSim:
      attractor?.relPos && attractor?.relVel
        ? normVec(cross(attractor.relPos, attractor.relVel))
        : 0,
    eccentricityVector: {x: 0, y: 0, z: 0},
    eccentricity: null,
    semiMajorAxisWorld: null,
    semiMajorAxisAu: null,
    semiMajorAxisKm: null,
    semiLatusRectumWorld: null,
    semiLatusRectumAu: null,
    semiLatusRectumKm: null,
    periapsisWorld: null,
    periapsisAu: null,
    periapsisKm: null,
    apoapsisWorld: null,
    apoapsisAu: null,
    apoapsisKm: null,
    truePeriodDays: null,
    truePeriodYears: null,
    truePeriodSimTime: null,
    inclinationDeg: null,
    periapsisDirection: {x: 1, y: 0, z: 0},
    orbitNormalDirection: {x: 0, y: 1, z: 0},
    semiMinorAxisDirection: {x: 0, y: 0, z: 1},
    periapsisWorldPos: null,
    apoapsisWorldPos: null,
    warnings: attractor?.warnings ? [...attractor.warnings, reason] : [reason],
    unsupportedReason: reason,
  };
}

function solveTwoBodyElements(res: {
  bodyId: string;
  bodyName: string;
  auWorldUnits: number;
  kmPerWorldUnit: number;
  distanceUnitMode: 'au' | 'km';
  attractor: AttractorResolution;
  gravityMultiplier: number;
}): OrbitalElementsResult {
  const {
    bodyId,
    bodyName,
    auWorldUnits,
    kmPerWorldUnit,
    distanceUnitMode,
    attractor,
    gravityMultiplier,
  } = res;
  const warnings = [...attractor.warnings];

  const rVec = attractor.relPos;
  const vVec = attractor.relVel;
  const r = normVec(rVec);
  const v2 = dot(vVec, vVec);
  const v = Math.sqrt(v2);

  if (!Number.isFinite(r) || !Number.isFinite(v) || r <= 0.05) {
    return makeEmptyOrbitalResult(
      bodyId,
      bodyName,
      'invalid',
      auWorldUnits,
      kmPerWorldUnit,
      distanceUnitMode,
      'Jarak ke pusat tarik terlalu kecil atau koordinat tidak valid.',
      attractor,
    );
  }

  if (attractor.status === 'no_gravity' || attractor.muSim <= 0) {
    return makeEmptyOrbitalResult(
      bodyId,
      bodyName,
      'unbound_no_gravity',
      auWorldUnits,
      kmPerWorldUnit,
      distanceUnitMode,
      'Gravitasi aktif nol; lintasan inersia lurus tanpa orbit terikat.',
      attractor,
    );
  }

  if (attractor.status === 'non_keplerian') {
    return makeEmptyOrbitalResult(
      bodyId,
      bodyName,
      'non_keplerian',
      auWorldUnits,
      kmPerWorldUnit,
      distanceUnitMode,
      attractor.unsupportedReason ??
        'Gangguan gravitasi multi-benda kuat membuat aproksimasi dua-benda Keplerian tidak andal.',
      attractor,
    );
  }

  const mu = attractor.muSim;
  const hVec = cross(rVec, vVec);
  const h2 = dot(hVec, hVec);
  const h = Math.sqrt(h2);

  const rvDot = dot(rVec, vVec);
  const specificEnergySim = 0.5 * v2 - mu / r;

  // Laplace-Runge-Lenz eccentricity vector: e = ((v^2 - mu/r)r - (r·v)v) / mu
  const scaleR = (v2 - mu / r) / mu;
  const scaleV = rvDot / mu;
  const eVec: Vec3 = {
    x: scaleR * rVec.x - scaleV * vVec.x,
    y: scaleR * rVec.y - scaleV * vVec.y,
    z: scaleR * rVec.z - scaleV * vVec.z,
  };
  const eRaw = normVec(eVec);
  const e = Number.isFinite(eRaw) ? Math.max(0, eRaw) : 0;

  const pWorld = h2 / mu;
  const qWorld = pWorld / (1 + e);

  // Unit conversions (moon branch matches stepPhysicsBatch3D localGm dynamics + SI physical scales)
  const distKm = r * kmPerWorldUnit;
  const distAu = distKm / (AU_METERS / 1000);

  const vCircSim = Math.sqrt(mu / r);
  const vEscSim = Math.sqrt((2 * mu) / r);

  let orbitalSpeedKmS: number;
  let circularVelocityKmS: number;
  let orbitalEscapeVelocityKmS: number;
  let simToKmSScale: number;

  if (attractor.isMoonBranch) {
    const baseMu = attractor.baseMuSim ?? mu / Math.max(1e-12, gravityMultiplier);
    simToKmSScale = computeMoonSimToKmSScale(
      r,
      baseMu,
      attractor.hostMassKgForPhysicalPeriod,
      kmPerWorldUnit,
    );
    orbitalSpeedKmS = v * simToKmSScale;
    circularVelocityKmS = vCircSim * simToKmSScale;
    orbitalEscapeVelocityKmS = vEscSim * simToKmSScale;
  } else {
    simToKmSScale = computeSimVelocityToKmS(1, auWorldUnits);
    orbitalSpeedKmS = v * simToKmSScale;
    circularVelocityKmS = vCircSim * simToKmSScale;
    orbitalEscapeVelocityKmS = vEscSim * simToKmSScale;
  }

  // Numerical tolerances near e=0, radial h=0, and parabolic epsilon=0
  const charEnergyScale = mu / r;
  const energyEps = 1e-5 * charEnergyScale;
  const eccParabolicEps = 1e-4;
  const hCircSim = Math.sqrt(mu * r);
  const isDegenerateRadial = h <= 1e-4 * hCircSim;
  const isRadialBound = isDegenerateRadial && specificEnergySim < -energyEps;

  let regime: OrbitRegime;
  let isBound = false;
  if (isRadialBound) {
    regime = 'radial_bound';
    isBound = true;
    warnings.push(
      'Lintasan radial terikat memiliki momentum sudut mendekati nol (h ≈ 0); orbit elips 2D terdegenerasi menjadi gerak jatuh bebas/osilasi garis lurus.',
    );
  } else if (isDegenerateRadial && specificEnergySim > energyEps) {
    regime = 'hyperbolic';
    isBound = false;
    warnings.push(
      'Lintasan lepas radial memiliki momentum sudut mendekati nol (h ≈ 0); kurva hiperbola 2D terdegenerasi menjadi lintasan lepas garis lurus.',
    );
  } else if (specificEnergySim < -energyEps && e < 1 - eccParabolicEps) {
    regime = e < 1e-3 ? 'near_circular' : 'elliptical';
    isBound = true;
  } else if (
    Math.abs(specificEnergySim) <= energyEps ||
    Math.abs(1 - e) <= eccParabolicEps ||
    specificEnergySim <= energyEps
  ) {
    regime = 'near_parabolic';
    isBound = false;
  } else {
    regime = 'hyperbolic';
    isBound = false;
  }

  const rHat = normalizeOrFallback(rVec, {x: 1, y: 0, z: 0});
  const hasDefinedPlane = h > 1e-9 && !isDegenerateRadial;
  const wHat = hasDefinedPlane
    ? normalizeOrFallback(hVec, {x: 0, y: 1, z: 0})
    : orthogonalFallback(rHat);
  const pHat =
    e > 1e-7 ? normalizeOrFallback(eVec, rHat) : rHat;
  const qHat = normalizeOrFallback(cross(wHat, pHat), orthogonalFallback(pHat));

  // Signed inclination in [0°, 180°] relative to the simulator's prograde ecliptic normal (0, -1, 0)
  // in Y-up coordinates (prograde motion in +X -> +Z gives h = r x v along -Y, retrograde along +Y).
  const inclinationDeg = hasDefinedPlane
    ? (Math.acos(clamp(-wHat.y, -1, 1)) * 180) / Math.PI
    : null;

  const semiMajorAxisWorld =
    regime === 'near_parabolic' ? null : -mu / (2 * specificEnergySim);
  const semiMajorAxisKm =
    semiMajorAxisWorld !== null ? semiMajorAxisWorld * kmPerWorldUnit : null;
  const semiMajorAxisAu =
    semiMajorAxisKm !== null ? semiMajorAxisKm / (AU_METERS / 1000) : null;

  const semiLatusRectumKm = pWorld * kmPerWorldUnit;
  const semiLatusRectumAu = semiLatusRectumKm / (AU_METERS / 1000);

  const periapsisKm = qWorld * kmPerWorldUnit;
  const periapsisAu = periapsisKm / (AU_METERS / 1000);

  const center = attractor.attractorCenterWorld;
  const periapsisWorldPos: Vec3 = {
    x: center.x + pHat.x * qWorld,
    y: center.y + pHat.y * qWorld,
    z: center.z + pHat.z * qWorld,
  };

  let apoapsisWorld: number | null = null;
  let apoapsisKm: number | null = null;
  let apoapsisAu: number | null = null;
  let apoapsisWorldPos: Vec3 | null = null;
  let truePeriodSimTime: number | null = null;
  let truePeriodDays: number | null = null;
  let truePeriodYears: number | null = null;
  let hyperbolicExcessVelocityKmS: number | null = null;

  if (isBound && semiMajorAxisWorld !== null && semiMajorAxisWorld > 0) {
    apoapsisWorld = semiMajorAxisWorld * (1 + e);
    apoapsisKm = apoapsisWorld * kmPerWorldUnit;
    apoapsisAu = apoapsisKm / (AU_METERS / 1000);
    apoapsisWorldPos = {
      x: center.x - pHat.x * apoapsisWorld,
      y: center.y - pHat.y * apoapsisWorld,
      z: center.z - pHat.z * apoapsisWorld,
    };

    truePeriodSimTime =
      2 * Math.PI * Math.sqrt(Math.pow(semiMajorAxisWorld, 3) / mu);

    if (attractor.isMoonBranch) {
      const aMeters = Math.max(1e6, semiMajorAxisKm! * 1000);
      const gPhysical = G_SI * Math.max(0, gravityMultiplier);
      if (gPhysical > 1e-18 && attractor.hostMassKgForPhysicalPeriod > 0) {
        const periodSec =
          2 *
          Math.PI *
          Math.sqrt(
            Math.pow(aMeters, 3) /
              (gPhysical * attractor.hostMassKgForPhysicalPeriod),
          );
        truePeriodDays = periodSec / 86400;
        truePeriodYears = truePeriodDays / 365.25;
      }
    } else {
      const daysPerSimTime = computeSimToRealDaysFactor(auWorldUnits);
      truePeriodDays = truePeriodSimTime * daysPerSimTime;
      truePeriodYears = truePeriodDays / 365.25;
    }
  } else if (regime === 'hyperbolic' && specificEnergySim > 0) {
    const vInfSim = Math.sqrt(2 * specificEnergySim);
    hyperbolicExcessVelocityKmS = vInfSim * simToKmSScale;
  } else if (regime === 'near_parabolic') {
    hyperbolicExcessVelocityKmS = 0;
  }

  return {
    bodyId,
    bodyName,
    regime,
    isBound,
    isValid: true,
    isApproximate: attractor.isApproximate,
    distanceUnitMode,
    attractorKind: attractor.attractorKind,
    attractorId: attractor.attractorId,
    attractorName: attractor.attractorName,
    attractorCenterWorld: {...center},
    muSim: mu,
    auWorldUnits,
    kmPerWorldUnit,
    currentDistanceWorld: r,
    currentDistanceAu: distAu,
    currentDistanceKm: distKm,
    orbitalSpeedSim: v,
    orbitalSpeedKmS,
    circularVelocityKmS,
    orbitalEscapeVelocityKmS,
    hyperbolicExcessVelocityKmS,
    specificEnergySim,
    specificAngularMomentumSim: h,
    eccentricityVector: eVec,
    eccentricity: e,
    semiMajorAxisWorld,
    semiMajorAxisAu,
    semiMajorAxisKm,
    semiLatusRectumWorld: pWorld,
    semiLatusRectumAu,
    semiLatusRectumKm,
    periapsisWorld: qWorld,
    periapsisAu,
    periapsisKm,
    apoapsisWorld,
    apoapsisAu,
    apoapsisKm,
    truePeriodDays,
    truePeriodYears,
    truePeriodSimTime,
    inclinationDeg,
    periapsisDirection: pHat,
    orbitNormalDirection: wHat,
    semiMinorAxisDirection: qHat,
    periapsisWorldPos,
    apoapsisWorldPos,
    warnings,
    unsupportedReason: null,
  };
}

/**
 * Evaluates instantaneous osculating two-body orbital elements for any CelestialBody
 * (planet, dwarf, asteroid, detached body, or parent-bound moon), matching the exact
 * effective gravitational parameter and attractor logic of stepPhysicsBatch3D.
 */
export function computeOrbitalElements(
  body: CelestialBody | null | undefined,
  bodies: readonly CelestialBody[],
  auWorldUnits: number = AU_IN_WORLD_UNITS,
  gravityMultiplier: number = 1,
): OrbitalElementsResult {
  const safeAu = isFinitePositive(auWorldUnits) ? auWorldUnits : AU_IN_WORLD_UNITS;
  const planetKmPerUnit = AU_METERS / 1000 / safeAu;

  if (!body || !Array.isArray(bodies)) {
    return makeEmptyOrbitalResult(
      body?.id ?? 'unknown',
      body?.name ?? 'Unknown',
      'invalid',
      safeAu,
      planetKmPerUnit,
      'au',
      'Data benda langit atau daftar sistem tidak valid.',
    );
  }

  if (!isFinitePositive(auWorldUnits) || !isFiniteNonNegative(gravityMultiplier)) {
    return makeEmptyOrbitalResult(
      body.id,
      body.name,
      'invalid',
      safeAu,
      planetKmPerUnit,
      body.parentId ? 'km' : 'au',
      'Parameter skala AU atau pengali gravitasi tidak valid.',
    );
  }

  if (!hasValidKinematics(body) || !isFiniteNonNegative(body.mass)) {
    return makeEmptyOrbitalResult(
      body.id,
      body.name,
      'invalid',
      safeAu,
      planetKmPerUnit,
      body.parentId ? 'km' : 'au',
      'Posisi, kecepatan, atau massa objek tidak valid (NaN/Infinity).',
    );
  }

  if (
    body.kind === 'sun' ||
    body.kind === 'blackhole' ||
    body.kind === 'rocket' ||
    body.isIncomingImpactor
  ) {
    return makeEmptyOrbitalResult(
      body.id,
      body.name,
      'unsupported',
      safeAu,
      planetKmPerUnit,
      'au',
      `Analisis elemen orbit dua-benda tidak berlaku untuk tipe "${body.kind}".`,
    );
  }

  // Branch 1: Parent-bound Moon (stepPhysicsBatch3D section 3 uses localGm & parent relative vectors)
  if (body.parentId) {
    const parent = bodies.find((b) => b.id === body.parentId);
    if (!parent || !hasValidKinematics(parent) || !isFinitePositive(parent.mass) || !isFinitePositive(parent.baseMass)) {
      return makeEmptyOrbitalResult(
        body.id,
        body.name,
        'unsupported',
        safeAu,
        MOON_KM_PER_WORLD_UNIT,
        'km',
        'Planet induk bulan tidak ditemukan atau memiliki data massa tidak valid.',
      );
    }

    if (!isFinitePositive(body.localGm)) {
      return makeEmptyOrbitalResult(
        body.id,
        body.name,
        'unsupported',
        safeAu,
        MOON_KM_PER_WORLD_UNIT,
        'km',
        'Parameter gravitasi lokal bulan (localGm) tidak tersedia untuk perhitungan orbit akurat.',
      );
    }

    const rx = Number.isFinite(body.relX) ? (body.relX as number) : body.x - parent.x;
    const ry = Number.isFinite(body.relY) ? (body.relY as number) : body.y - parent.y;
    const rz = Number.isFinite(body.relZ) ? (body.relZ as number) : body.z - parent.z;
    const rvx = Number.isFinite(body.relVx) ? (body.relVx as number) : body.vx - parent.vx;
    const rvy = Number.isFinite(body.relVy) ? (body.relVy as number) : body.vy - parent.vy;
    const rvz = Number.isFinite(body.relVz) ? (body.relVz as number) : body.vz - parent.vz;

    const baseMuMoonSim =
      body.localGm * (parent.mass / Math.max(0.0001, parent.baseMass));
    const muMoonSim = baseMuMoonSim * gravityMultiplier;

    const attractor: AttractorResolution = {
      status: gravityMultiplier <= 1e-6 ? 'no_gravity' : 'ok',
      attractorKind: 'parent_planet',
      attractorId: parent.id,
      attractorName: parent.name,
      attractorCenterWorld: {x: parent.x, y: parent.y, z: parent.z},
      relPos: {x: rx, y: ry, z: rz},
      relVel: {x: rvx, y: rvy, z: rvz},
      muSim: muMoonSim,
      baseMuSim: baseMuMoonSim,
      hostMassKgForPhysicalPeriod: parent.mass * M_EARTH_KG,
      isMoonBranch: true,
      isApproximate: false,
      warnings: [],
      unsupportedReason: null,
    };

    return solveTwoBodyElements({
      bodyId: body.id,
      bodyName: body.name,
      auWorldUnits: safeAu,
      kmPerWorldUnit: MOON_KM_PER_WORLD_UNIT,
      distanceUnitMode: 'km',
      attractor,
      gravityMultiplier,
    });
  }

  // Branch 2: Free N-Body bodies (Planets, Dwarf Planets, Asteroids, Detached Moons)
  const stars = bodies.filter((b) => b.kind === 'sun' && hasValidKinematics(b) && isFinitePositive(b.mass));
  const blackHoles = bodies.filter(
    (b) => b.kind === 'blackhole' && hasValidKinematics(b) && isFinitePositive(b.mass),
  );

  if (stars.length === 0) {
    return makeEmptyOrbitalResult(
      body.id,
      body.name,
      blackHoles.length > 0 ? 'non_keplerian' : 'unsupported',
      safeAu,
      planetKmPerUnit,
      'au',
      blackHoles.length > 0
        ? 'Tidak ada bintang induk; medan gravitasi didominasi Black Hole (non-Keplerian).'
        : 'Tidak ada bintang induk dalam sistem untuk membentuk orbit terpusat.',
    );
  }

  if (stars.length > 2) {
    return makeEmptyOrbitalResult(
      body.id,
      body.name,
      'non_keplerian',
      safeAu,
      planetKmPerUnit,
      'au',
      `Sistem memiliki ${stars.length} bintang; dinamika multi-bintang bersifat non-Keplerian.`,
    );
  }

  const gEff = G_CONST * gravityMultiplier;
  let attractorKind: AttractorKind;
  let attractorId: string | null;
  let attractorName: string | null;
  let center: Vec3;
  let centerVel: Vec3;
  let totalAttractorMassEarth: number;
  let isApproximate = false;
  const warnings: string[] = [];

  if (stars.length === 1) {
    const star = stars[0];
    const hasSeverePerturbation =
      blackHoles.length > 0 ||
      Boolean(star.userPerturbed) ||
      bodies.some((b) => !b.parentId && b.kind !== 'sun' && b.mass > 5000);

    attractorKind = 'star';
    attractorId = star.id;
    attractorName = star.name;
    center = {x: star.x, y: star.y, z: star.z};
    centerVel = {x: star.vx, y: star.vy, z: star.vz};
    // Exact match to stepPhysicsBatch3D: pinned single star gives mu = G*M_star; unpinned gives G*(M_star + M_body)
    totalAttractorMassEarth = hasSeverePerturbation ? star.mass + body.mass : star.mass;
  } else {
    const sA = stars[0];
    const sB = stars[1];
    const mBin = sA.mass + sB.mass;
    attractorKind = 'binary_barycenter';
    attractorId = `${sA.id}+${sB.id}`;
    attractorName = `Barisenter ${sA.name} & ${sB.name}`;
    center = {
      x: (sA.mass * sA.x + sB.mass * sB.x) / mBin,
      y: (sA.mass * sA.y + sB.mass * sB.y) / mBin,
      z: (sA.mass * sA.z + sB.mass * sB.z) / mBin,
    };
    centerVel = {
      x: (sA.mass * sA.vx + sB.mass * sB.vx) / mBin,
      y: (sA.mass * sA.vy + sB.mass * sB.vy) / mBin,
      z: (sA.mass * sA.vz + sB.mass * sB.vz) / mBin,
    };
    totalAttractorMassEarth = mBin + body.mass;
    isApproximate = true;

    const binSep = Math.hypot(sB.x - sA.x, sB.y - sA.y, sB.z - sA.z);
    const bodyDistBary = Math.hypot(body.x - center.x, body.y - center.y, body.z - center.z);
    if (bodyDistBary < binSep * CIRCUMBINARY_WARNING_SEP_MULTIPLIER) {
      const attractor: AttractorResolution = {
        status: 'non_keplerian',
        attractorKind,
        attractorId,
        attractorName,
        attractorCenterWorld: center,
        relPos: {x: body.x - center.x, y: body.y - center.y, z: body.z - center.z},
        relVel: {x: body.vx - centerVel.x, y: body.vy - centerVel.y, z: body.vz - centerVel.z},
        muSim: gEff * totalAttractorMassEarth,
        hostMassKgForPhysicalPeriod: totalAttractorMassEarth * M_EARTH_KG,
        isMoonBranch: false,
        isApproximate: true,
        warnings: [],
        unsupportedReason:
          `Objek berada di dalam batas peringatan heuristik (${CIRCUMBINARY_WARNING_SEP_MULTIPLIER}× separasi bintang ganda); gangguan tiga-benda membuat aproksimasi dua-benda Keplerian tunggal tidak andal.`,
      };
      return makeEmptyOrbitalResult(
        body.id,
        body.name,
        'non_keplerian',
        safeAu,
        planetKmPerUnit,
        'au',
        attractor.unsupportedReason!,
        attractor,
      );
    }

    warnings.push(
      'Menggunakan aproksimasi orbit sirkumbiner dua-benda terhadap pusat massa bintang ganda (medan jauh).',
    );
  }

  const relPos: Vec3 = {
    x: body.x - center.x,
    y: body.y - center.y,
    z: body.z - center.z,
  };
  const relVel: Vec3 = {
    x: body.vx - centerVel.x,
    y: body.vy - centerVel.y,
    z: body.vz - centerVel.z,
  };
  const r = normVec(relPos);
  const muSim = gEff * totalAttractorMassEarth;

  if (gravityMultiplier <= 1e-6 || muSim <= 0) {
    return solveTwoBodyElements({
      bodyId: body.id,
      bodyName: body.name,
      auWorldUnits: safeAu,
      kmPerWorldUnit: planetKmPerUnit,
      distanceUnitMode: 'au',
      gravityMultiplier,
      attractor: {
        status: 'no_gravity',
        attractorKind,
        attractorId,
        attractorName,
        attractorCenterWorld: center,
        relPos,
        relVel,
        muSim: 0,
        hostMassKgForPhysicalPeriod: totalAttractorMassEarth * M_EARTH_KG,
        isMoonBranch: false,
        isApproximate,
        warnings,
        unsupportedReason: null,
      },
    });
  }

  // Check if black holes or close-encounter planet-planet amplification (computeClosePairScale) breaks two-body Keplerian motion
  const primaryAcc = muSim / (r * r + SIM_SOFTENING_SQ);
  let strongPerturberName: string | null = null;
  let strongPerturberRatio = 0;

  for (let i = 0; i < bodies.length; i++) {
    const other = bodies[i];
    if (
      other.id === body.id ||
      other.kind === 'sun' ||
      other.kind === 'rocket' ||
      other.parentId ||
      !hasValidKinematics(other) ||
      !isFinitePositive(other.mass)
    ) {
      continue;
    }
    const dx = other.x - body.x;
    const dy = other.y - body.y;
    const dz = other.z - body.z;
    const d = Math.hypot(dx, dy, dz);
    if (d <= 0.05) continue;

    const pairScale = computeIntegratorClosePairScale(body, other, d);
    const otherAcc = (gEff * other.mass * pairScale) / (d * d + SIM_SOFTENING_SQ);
    const ratio = primaryAcc > 0 ? otherAcc / primaryAcc : Infinity;
    if (ratio > strongPerturberRatio) {
      strongPerturberRatio = ratio;
      strongPerturberName = other.name;
    }
  }

  if (strongPerturberRatio > 0.15) {
    const attractor: AttractorResolution = {
      status: 'non_keplerian',
      attractorKind,
      attractorId,
      attractorName,
      attractorCenterWorld: center,
      relPos,
      relVel,
      muSim,
      hostMassKgForPhysicalPeriod: totalAttractorMassEarth * M_EARTH_KG,
      isMoonBranch: false,
      isApproximate: true,
      warnings,
      unsupportedReason: `Gangguan gravitasi kuat dari ${strongPerturberName ?? 'objek terdekat'} (${Math.round(
        strongPerturberRatio * 100,
      )}% tarikan bintang) membuat elemen Keplerian sesaat tidak akurat.`,
    };
    return solveTwoBodyElements({
      bodyId: body.id,
      bodyName: body.name,
      auWorldUnits: safeAu,
      kmPerWorldUnit: planetKmPerUnit,
      distanceUnitMode: 'au',
      attractor,
      gravityMultiplier,
    });
  }

  return solveTwoBodyElements({
    bodyId: body.id,
    bodyName: body.name,
    auWorldUnits: safeAu,
    kmPerWorldUnit: planetKmPerUnit,
    distanceUnitMode: 'au',
    gravityMultiplier,
    attractor: {
      status: 'ok',
      attractorKind,
      attractorId,
      attractorName,
      attractorCenterWorld: center,
      relPos,
      relVel,
      muSim,
      hostMassKgForPhysicalPeriod: totalAttractorMassEarth * M_EARTH_KG,
      isMoonBranch: false,
      isApproximate,
      warnings,
      unsupportedReason: null,
    },
  });
}

/**
 * Evaluates instantaneous osculating orbital elements for a CometObject,
 * matching stepComets3D (integrated under primary Sun + Black Holes).
 */
export function computeCometOrbitalElements(
  comet: CometObject | null | undefined,
  bodies: readonly CelestialBody[],
  auWorldUnits: number = AU_IN_WORLD_UNITS,
  gravityMultiplier: number = 1,
): OrbitalElementsResult {
  const safeAu = isFinitePositive(auWorldUnits) ? auWorldUnits : AU_IN_WORLD_UNITS;
  const kmPerUnit = AU_METERS / 1000 / safeAu;

  if (!comet || !Array.isArray(bodies) || !hasValidKinematics(comet)) {
    return makeEmptyOrbitalResult(
      comet?.id ?? 'unknown',
      comet?.name ?? 'Unknown Comet',
      'invalid',
      safeAu,
      kmPerUnit,
      'au',
      'Data komet tidak valid.',
    );
  }

  if (!isFinitePositive(auWorldUnits) || !isFiniteNonNegative(gravityMultiplier)) {
    return makeEmptyOrbitalResult(
      comet.id,
      comet.name,
      'invalid',
      safeAu,
      kmPerUnit,
      'au',
      'Parameter skala AU atau gravitasi tidak valid.',
    );
  }

  const sun = bodies.find((b) => b.kind === 'sun');
  const blackHoles = bodies.filter((b) => b.kind === 'blackhole' && hasValidKinematics(b));
  const sunPos: Vec3 = sun && hasValidKinematics(sun) ? {x: sun.x, y: sun.y, z: sun.z} : {x: 0, y: 0, z: 0};
  const sunVel: Vec3 = sun && hasValidKinematics(sun) ? {x: sun.vx, y: sun.vy, z: sun.vz} : {x: 0, y: 0, z: 0};
  const sunMass = sun && isFinitePositive(sun.mass) ? sun.mass : SUN_MASS;

  const gEff = G_CONST * gravityMultiplier;
  const muSim = gEff * sunMass;
  const relPos: Vec3 = {x: comet.x - sunPos.x, y: comet.y - sunPos.y, z: comet.z - sunPos.z};
  const relVel: Vec3 = {x: comet.vx - sunVel.x, y: comet.vy - sunVel.y, z: comet.vz - sunVel.z};
  const r = normVec(relPos);

  if (gravityMultiplier <= 1e-6 || muSim <= 0) {
    return solveTwoBodyElements({
      bodyId: comet.id,
      bodyName: comet.name,
      auWorldUnits: safeAu,
      kmPerWorldUnit: kmPerUnit,
      distanceUnitMode: 'au',
      gravityMultiplier,
      attractor: {
        status: 'no_gravity',
        attractorKind: 'star',
        attractorId: sun?.id ?? 'sun',
        attractorName: sun?.name ?? 'Matahari',
        attractorCenterWorld: sunPos,
        relPos,
        relVel,
        muSim: 0,
        hostMassKgForPhysicalPeriod: sunMass * M_EARTH_KG,
        isMoonBranch: false,
        isApproximate: false,
        warnings: [],
        unsupportedReason: null,
      },
    });
  }

  const primaryAcc = muSim / (r * r + SIM_SOFTENING_SQ);
  for (let i = 0; i < blackHoles.length; i++) {
    const bh = blackHoles[i];
    const d = Math.hypot(bh.x - comet.x, bh.y - comet.y, bh.z - comet.z);
    if (d > 0.05) {
      const bhAcc = (gEff * bh.mass) / (d * d + 4);
      if (bhAcc > primaryAcc * 0.15) {
        return makeEmptyOrbitalResult(
          comet.id,
          comet.name,
          'non_keplerian',
          safeAu,
          kmPerUnit,
          'au',
          `Lintasan komet terganggu kuat oleh ${bh.name} (non-Keplerian).`,
          {
            attractorKind: 'star',
            attractorId: sun?.id ?? 'sun',
            attractorName: sun?.name ?? 'Matahari',
            attractorCenterWorld: sunPos,
            relPos,
            relVel,
            muSim,
            isApproximate: true,
          },
        );
      }
    }
  }

  return solveTwoBodyElements({
    bodyId: comet.id,
    bodyName: comet.name,
    auWorldUnits: safeAu,
    kmPerWorldUnit: kmPerUnit,
    distanceUnitMode: 'au',
    gravityMultiplier,
    attractor: {
      status: 'ok',
      attractorKind: 'star',
      attractorId: sun?.id ?? 'sun',
      attractorName: sun?.name ?? 'Matahari',
      attractorCenterWorld: sunPos,
      relPos,
      relVel,
      muSim,
      hostMassKgForPhysicalPeriod: sunMass * M_EARTH_KG,
      isMoonBranch: false,
      isApproximate: false,
      warnings: [],
      unsupportedReason: null,
    },
  });
}

/**
 * Pure coordinate sampler for an osculating conic section (bound ellipse or clamped
 * hyperbolic/near-parabolic escape arc). Returns plain numerical coordinate arrays only.
 */
export function sampleOrbitalConic(
  elements: OrbitalElementsResult | null | undefined,
  options?: {
    segments?: number;
    maxDistanceWorld?: number;
  },
): OrbitalConicSample {
  const minNonDegenerateP =
    elements && isFinitePositive(elements.currentDistanceWorld)
      ? Math.max(1e-6, elements.currentDistanceWorld * 1e-8)
      : 1e-6;

  if (
    !elements ||
    !elements.isValid ||
    elements.regime === 'radial_bound' ||
    elements.regime === 'unbound_no_gravity' ||
    elements.regime === 'non_keplerian' ||
    elements.regime === 'unsupported' ||
    elements.regime === 'invalid' ||
    elements.eccentricity === null ||
    elements.semiLatusRectumWorld === null ||
    !isFinitePositive(elements.semiLatusRectumWorld) ||
    elements.semiLatusRectumWorld <= minNonDegenerateP
  ) {
    return {
      isValid: false,
      regime: elements?.regime ?? 'invalid',
      isClosed: false,
      pointCount: 0,
      pointsWorld: [],
      periapsisWorldPos: null,
      apoapsisWorldPos: null,
      semiMajorChordWorld: null,
      warnings: elements?.warnings ? [...elements.warnings] : ['Elemen orbit tidak valid atau terdegenerasi (h ≈ 0) untuk sampling kurva 2D.'],
    };
  }

  const segments = Math.max(16, Math.min(512, Math.round(options?.segments ?? 128)));
  const e = elements.eccentricity;
  const p = elements.semiLatusRectumWorld;
  const c = elements.attractorCenterWorld;
  const pHat = elements.periapsisDirection;
  const qHat = elements.semiMinorAxisDirection;

  const pointsWorld: Vec3[] = [];

  if (elements.isBound && e < 1) {
    for (let i = 0; i <= segments; i++) {
      const nu = (i / segments) * Math.PI * 2;
      const cosNu = Math.cos(nu);
      const sinNu = Math.sin(nu);
      const denom = Math.max(1e-6, 1 + e * cosNu);
      const r = p / denom;
      pointsWorld.push({
        x: c.x + r * (cosNu * pHat.x + sinNu * qHat.x),
        y: c.y + r * (cosNu * pHat.y + sinNu * qHat.y),
        z: c.z + r * (cosNu * pHat.z + sinNu * qHat.z),
      });
    }

    const chord: [Vec3, Vec3] | null =
      elements.periapsisWorldPos && elements.apoapsisWorldPos
        ? [{...elements.periapsisWorldPos}, {...elements.apoapsisWorldPos}]
        : null;

    return {
      isValid: true,
      regime: elements.regime,
      isClosed: true,
      pointCount: pointsWorld.length,
      pointsWorld,
      periapsisWorldPos: elements.periapsisWorldPos ? {...elements.periapsisWorldPos} : null,
      apoapsisWorldPos: elements.apoapsisWorldPos ? {...elements.apoapsisWorldPos} : null,
      semiMajorChordWorld: chord,
      warnings: [...elements.warnings],
    };
  }

  // Unbound (near_parabolic or hyperbolic) escape branch clamped to safe viewing radius
  const defaultMaxR = Math.max(
    elements.currentDistanceWorld * 2.5,
    elements.auWorldUnits * 10,
    (elements.periapsisWorld ?? 10) * 6,
  );
  const maxR = isFinitePositive(options?.maxDistanceWorld)
    ? Math.max(options.maxDistanceWorld, (elements.periapsisWorld ?? 1) * 1.2)
    : defaultMaxR;

  const safeE = Math.max(1e-6, e);
  const cosAsym = safeE >= 1 ? -1 / safeE + 1e-4 : -0.9999;
  const cosAtMaxR = (p / maxR - 1) / safeE;
  const minCosNu = clamp(Math.max(cosAsym, cosAtMaxR), -0.9999, 0.9999);
  const nuMax = Math.acos(minCosNu);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const nu = -nuMax + 2 * nuMax * t;
    const cosNu = Math.cos(nu);
    const sinNu = Math.sin(nu);
    const denom = Math.max(1e-5, 1 + safeE * cosNu);
    const r = Math.min(maxR, p / denom);
    pointsWorld.push({
      x: c.x + r * (cosNu * pHat.x + sinNu * qHat.x),
      y: c.y + r * (cosNu * pHat.y + sinNu * qHat.y),
      z: c.z + r * (cosNu * pHat.z + sinNu * qHat.z),
    });
  }

  return {
    isValid: true,
    regime: elements.regime,
    isClosed: false,
    pointCount: pointsWorld.length,
    pointsWorld,
    periapsisWorldPos: elements.periapsisWorldPos ? {...elements.periapsisWorldPos} : null,
    apoapsisWorldPos: null,
    semiMajorChordWorld: null,
    warnings: [...elements.warnings],
  };
}
