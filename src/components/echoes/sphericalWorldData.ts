import * as THREE from 'three';
import type {SurfaceProfile} from './surfaceWorldData';

export const PLANET_RADIUS = 900;
export const SEA_LEVEL_OFFSET = 0; // World elevation < 0 is underwater (oceans/lakes/rivers)

export interface RegionSample {
  elevation: number;
  pathMask: number;
  riverMask: number;
  lakeMask: number;
  villageMask: number;
  farmMask: number;
  forestMask: number;
  slope: number;
  onMainContinent: boolean;
}

function distToSegment2D(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.0001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

function distToPolyline(px: number, pz: number, pts: ReadonlyArray<readonly [number, number]>): number {
  let minD = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment2D(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < minD) minD = d;
  }
  return minD;
}

// Structured Polyline Networks on Main Continent (+Z pole tangent coordinates)
const MAIN_ROAD_PTS: ReadonlyArray<readonly [number, number]> = [
  [0, 42],    // Landing Clearing
  [12, 16],
  [26, -12],  // Main Village Plaza
  [-4, -13],
  [-32, -14], // Stone River Bridge
  [-62, -18], // Forest Gate
  [-86, 6],
  [-96, 30],  // Old Abbey Clearing
];

const KEEP_ROAD_PTS: ReadonlyArray<readonly [number, number]> = [
  [26, -12],  // Plaza
  [48, -16],
  [68, -20],  // Keep Knoll
];

const FARM_ROAD_PTS: ReadonlyArray<readonly [number, number]> = [
  [26, -12],  // Plaza
  [8, -40],
  [-15, -72], // Windmill & Agricultural Fields
];

const RIVER_PTS: ReadonlyArray<readonly [number, number]> = [
  [-24, -168], // Northern Mountain Spring
  [-34, -120],
  [-28, -68],
  [-32, -14],  // Bridge Crossing
  [-48, 12],
  [-54, 26],   // Emerald Lake
  [-85, 38],
  [-138, 46],  // Western Ocean Outlet
];

// Map 3D sphere unit direction to local tangent coordinates (tx, tz) on Main Continent (+Z)
export function unitDirToContinentXZ(u: THREE.Vector3): {tx: number; tz: number; onMain: boolean} {
  return {
    tx: u.x * PLANET_RADIUS,
    tz: -u.y * PLANET_RADIUS,
    onMain: u.z > 0.55,
  };
}

// Convert local continent (tx, tz) back to unit sphere direction on +Z hemisphere
export function continentXZToUnitDir(tx: number, tz: number): THREE.Vector3 {
  const x = tx / PLANET_RADIUS;
  const y = -tz / PLANET_RADIUS;
  const z = Math.sqrt(Math.max(0.01, 1 - x * x - y * y));
  return new THREE.Vector3(x, y, z).normalize();
}

function fbm3D(x: number, y: number, z: number): number {
  const n1 = Math.sin(x * 3.2 + y * 2.1) * Math.cos(z * 3.1 - x * 1.4);
  const n2 = Math.sin(x * 7.8 - z * 6.4) * Math.cos(y * 7.1 + z * 2.3) * 0.45;
  const n3 = Math.sin(x * 16.5 + z * 14.2) * Math.cos(y * 15.8 - x * 5.2) * 0.2;
  return n1 + n2 + n3;
}

export function sampleSphericalRegion(unitDir: THREE.Vector3, profile: SurfaceProfile): RegionSample {
  const ux = unitDir.x;
  const uy = unitDir.y;
  const uz = unitDir.z;

  // For non-Elysia rocky/fantasy planets (Moon, Mars, Mercury, Nyxia, Pyroclast)
  if (profile.bodyId !== 'elysia-prime') {
    const n = fbm3D(ux * 1.8, uy * 1.8, uz * 1.8);
    let elev = n * profile.hillHeight * 0.65;
    if (profile.craterStrength > 0) {
      const c = Math.sin(ux * 19.0 + uz * 13.0) * Math.cos(uy * 17.0);
      if (c > 0.65) elev -= (c - 0.65) * profile.craterStrength * 2.4;
    }
    // Flatten spawn pad at (0, 0, +1)
    const distSpawn = Math.hypot(ux, uy) * PLANET_RADIUS;
    if (uz > 0.7 && distSpawn < 40) {
      elev *= THREE.MathUtils.smoothstep(distSpawn, 16, 40);
    }
    return {
      elevation: elev,
      pathMask: 0,
      riverMask: 0,
      lakeMask: 0,
      villageMask: 0,
      farmMask: 0,
      forestMask: 0,
      slope: Math.abs(n) * 0.4,
      onMainContinent: uz > 0.55,
    };
  }

  // ELYSIA PRIME: Structured Spherical Planet Geography!
  const {tx, tz, onMain} = unitDirToContinentXZ(unitDir);

  // Global spherical continent & ocean distribution across the whole 900m globe
  const globeNoise = fbm3D(ux * 1.65, uy * 1.65, uz * 1.65);
  let elev = globeNoise * 16 - 4.5; // Default global oceans + scattered islands + antipode continent

  // 1) Antipode Wild Continent (-Z hemisphere) with lush highlands & flat Village Outpost pad
  if (uz < -0.42) {
    const antiMask = THREE.MathUtils.smoothstep(-uz, 0.42, 0.68);
    elev = Math.max(elev, (3.2 + Math.abs(globeNoise) * 22) * antiMask - 3 * (1 - antiMask));
    const dAntiPad = Math.hypot(ux, uy) * PLANET_RADIUS;
    if (dAntiPad < 55) {
      elev = THREE.MathUtils.lerp(elev, 5.2, 1 - THREE.MathUtils.smoothstep(dAntiPad, 22, 55));
    }
  }

  // 2) Eastern Lighthouse Island (+X) & Western Ruins Island (-X) across the Great Ocean!
  const dEastIsl = unitDir.distanceTo(new THREE.Vector3(1, 0.04, 0.08).normalize()) * PLANET_RADIUS;
  if (dEastIsl < 85) {
    const islMask = 1 - THREE.MathUtils.smoothstep(dEastIsl, 35, 85);
    elev = Math.max(elev, -2.5 + islMask * 8.5 + globeNoise * 2.2 * islMask);
    if (dEastIsl < 26) elev = THREE.MathUtils.lerp(elev, 4.8, 1 - THREE.MathUtils.smoothstep(dEastIsl, 12, 26));
  }

  const dWestIsl = unitDir.distanceTo(new THREE.Vector3(-1, -0.06, -0.08).normalize()) * PLANET_RADIUS;
  if (dWestIsl < 85) {
    const islMask = 1 - THREE.MathUtils.smoothstep(dWestIsl, 35, 85);
    elev = Math.max(elev, -2.5 + islMask * 8.5 + globeNoise * 2.2 * islMask);
    if (dWestIsl < 26) elev = THREE.MathUtils.lerp(elev, 4.5, 1 - THREE.MathUtils.smoothstep(dWestIsl, 12, 26));
  }

  // 3) North Pole (+Y), South Pole (-Y), & 4 Diagonal Exploration Islands!
  const extraPads = [
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0.7, 0.4, 0.58).normalize(),
    new THREE.Vector3(-0.7, 0.4, 0.58).normalize(),
    new THREE.Vector3(0.7, -0.4, -0.58).normalize(),
    new THREE.Vector3(-0.7, -0.4, -0.58).normalize(),
  ];
  for (const ep of extraPads) {
    const dp = unitDir.distanceTo(ep) * PLANET_RADIUS;
    if (dp < 85) {
      const m = 1 - THREE.MathUtils.smoothstep(dp, 34, 85);
      elev = Math.max(elev, -2.0 + m * 9.5 + globeNoise * 2.4 * m);
      if (dp < 24) elev = THREE.MathUtils.lerp(elev, 5.2, 1 - THREE.MathUtils.smoothstep(dp, 10, 24));
    }
  }

  if (!onMain) {
    const isForest = elev > 2.2 && elev < 17 && globeNoise > -0.15;
    return {
      elevation: elev,
      pathMask: 0,
      riverMask: 0,
      lakeMask: 0,
      villageMask: 0,
      farmMask: 0,
      forestMask: isForest ? 0.75 : 0,
      slope: Math.abs(globeNoise) * 0.45,
      onMainContinent: false,
    };
  }

  // Distance from Main Continent Cradle center (0, -25)
  const contDist = Math.hypot(tx * 0.88, tz + 25);
  const continentMask = 1 - THREE.MathUtils.smoothstep(contDist, 140, 215);

  if (continentMask <= 0.01) {
    return {
      elevation: elev,
      pathMask: 0,
      riverMask: 0,
      lakeMask: 0,
      villageMask: 0,
      farmMask: 0,
      forestMask: 0,
      slope: 0.2,
      onMainContinent: false,
    };
  }

  // Main Continent Rolling Elevation
  const localHills =
    Math.sin(tx * 0.018 + 0.4) * Math.cos(tz * 0.017) * 5.2 +
    Math.sin(tx * 0.042) * Math.sin(tz * 0.039) * 1.8;
  let contElev = 3.8 + localHills;

  // Northern Alpine Range (tz < -125) & Eastern Ridge (tx > 105)
  const northMt = THREE.MathUtils.smoothstep(-tz, 118, 195) * (24 + Math.sin(tx * 0.05) * 8);
  const eastMt = THREE.MathUtils.smoothstep(tx, 96, 165) * (16 + Math.cos(tz * 0.05) * 6);
  contElev += northMt + eastMt;

  // Flatten intentional architectural zones!
  // 1) Landing Clearing (0, 42)
  const dLand = Math.hypot(tx, tz - 42);
  const landFlat = 1 - THREE.MathUtils.smoothstep(dLand, 14, 28);
  contElev = THREE.MathUtils.lerp(contElev, 3.2, landFlat);

  // 2) Main Village "Elysia Haven" & Plaza (26, -12)
  const dVillage = Math.hypot((tx - 28) * 0.72, tz + 12);
  const villageMask = 1 - THREE.MathUtils.smoothstep(dVillage, 24, 38);
  contElev = THREE.MathUtils.lerp(contElev, 4.0, villageMask * 0.9);

  // 3) Keep Knoll (72, -20)
  const dKeep = Math.hypot(tx - 72, tz + 20);
  const keepKnoll = (1 - THREE.MathUtils.smoothstep(dKeep, 10, 24)) * 7.5;
  const keepFlat = 1 - THREE.MathUtils.smoothstep(dKeep, 7, 13);
  contElev += keepKnoll;
  contElev = THREE.MathUtils.lerp(contElev, 11.4, keepFlat);

  // 4) Agricultural Windmill Ridge (-15, -72)
  const dFarm = Math.hypot((tx + 15) * 0.8, tz + 72);
  const farmMask = 1 - THREE.MathUtils.smoothstep(dFarm, 22, 36);
  contElev = THREE.MathUtils.lerp(contElev, 7.2, farmMask * 0.75);

  // 5) Old Abbey Forest Clearing (-96, 30)
  const dAbbey = Math.hypot(tx + 96, tz - 30);
  const abbeyFlat = 1 - THREE.MathUtils.smoothstep(dAbbey, 11, 22);
  contElev = THREE.MathUtils.lerp(contElev, 3.6, abbeyFlat);

  // 6) River System & Emerald Lake (-54, 26)
  const dRiver = distToPolyline(tx, tz, RIVER_PTS);
  const riverWobble = Math.sin(tx * 0.14 + tz * 0.12) * 1.1;
  const riverMask = 1 - THREE.MathUtils.smoothstep(dRiver + riverWobble * 0.5, 4.2, 8.8);

  const dLake = Math.hypot((tx + 54) * 0.9, tz - 26);
  const lakeMask = 1 - THREE.MathUtils.smoothstep(dLake + riverWobble * 1.2, 20, 31);

  const waterCarve = Math.max(riverMask, lakeMask);
  if (waterCarve > 0.01) {
    contElev = THREE.MathUtils.lerp(contElev, -4.2, waterCarve);
  }

  // Raise ground slightly at Bridge crossing (-32, -14) banks so bridge spans cleanly!
  const dBridge = Math.hypot(tx + 32, tz + 14);
  if (dBridge < 8) {
    // Keep water channel deep underneath bridge center, raise banks outside 4.5m
    const bankLift = THREE.MathUtils.smoothstep(Math.abs(tx + 32), 4.2, 7.5);
    contElev = Math.max(contElev, -4.2 * (1 - bankLift) + 2.8 * bankLift);
  }

  // Blend smoothly into surrounding Global Ocean at continent coastlines!
  const finalElev = THREE.MathUtils.lerp(Math.min(-2.5, elev), contElev, continentMask);

  // 7) Road Network Mask (only above water)
  const roadWobble = Math.sin(tx * 0.22) * 0.6 + Math.cos(tz * 0.2) * 0.5;
  const dMainR = distToPolyline(tx, tz, MAIN_ROAD_PTS) + roadWobble * 0.4;
  const dKeepR = distToPolyline(tx, tz, KEEP_ROAD_PTS) + roadWobble * 0.35;
  const dFarmR = distToPolyline(tx, tz, FARM_ROAD_PTS) + roadWobble * 0.35;
  const pathMask =
    finalElev > 0.3
      ? Math.max(
          1 - THREE.MathUtils.smoothstep(dMainR, 1.8, 3.6),
          1 - THREE.MathUtils.smoothstep(dKeepR, 1.4, 2.8),
          1 - THREE.MathUtils.smoothstep(dFarmR, 1.4, 2.8),
        )
      : 0;

  // 8) Ancient Dense Forest Mask (West of River, surrounding Old Abbey, excluding clearings & water)
  const forestBox =
    (1 - THREE.MathUtils.smoothstep(tx, -62, -46)) *
    THREE.MathUtils.smoothstep(tx, -142, -118) *
    (1 - THREE.MathUtils.smoothstep(Math.abs(tz + 15), 68, 92));
  const forestEdgeNoise = 0.5 + 0.5 * Math.sin(tx * 0.08 + tz * 0.07);
  const rawForest = forestBox * (0.65 + forestEdgeNoise * 0.55);
  const forestMask =
    finalElev > 1.2 && waterCarve < 0.2 && abbeyFlat < 0.5 && pathMask < 0.25
      ? Math.min(1, rawForest)
      : 0;

  return {
    elevation: finalElev,
    pathMask,
    riverMask,
    lakeMask,
    villageMask,
    farmMask,
    forestMask,
    slope: Math.min(1, (northMt + eastMt) * 0.025 + Math.abs(localHills) * 0.04),
    onMainContinent: true,
  };
}

export function getSphericalElevation(unitDir: THREE.Vector3, profile: SurfaceProfile): number {
  return sampleSphericalRegion(unitDir, profile).elevation;
}
