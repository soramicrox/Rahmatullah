import {startTransition, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js';
import {VignetteShader} from 'three/examples/jsm/shaders/VignetteShader.js';
import {spaceAudio} from './spaceAudio';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Focus,
  Globe,
  Layers,
  Loader2,
  Menu,
  Minus,
  Orbit,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react';
import {
  createAnimatedStarMaterial,
  createFilamentNebulaTexture,
  createFresnelAtmosphereMaterial,
  createGlowTexture,
  createJaggedRockGeometry,
  createPlanetaryRadialRingMesh,
  createRealNebulaLayerBundle,
  createRealisticBlackHoleBundle,
  createSaturnRadialRingMesh,
  createSharpStarTexture,
  createStarCoronaShellMaterial,
  createStarFlareTexture,
  createTwinklingStarfieldMaterial,
  detectLikelyMobile,
  detectMobileLandscape,
  detectMobileSpaceLayout,
  detectSoftwareWebGL,
  getCachedRealSpaceTexture,
  getCachedSpiralDustLaneTexture,
  getCachedSpiralGalaxyNebulaTexture,
  getImmediateCachedPlanetSurfaceMaps,
  getImmediateReadyRealBodyBundle,
  getOrHydrateEarthCloudTexture,
  getOrHydratePlanetSurfaceMapsAsync,
  getPlanetMaterialPbrParams,
  getRealSolarSystemBodyConfig,
  isRealSpaceTextureReady,
  loadRealBodyTextureBundleAsync,
  loadRealSpaceTextureAsync,
  preloadPrioritySpaceTextures,
  type PlanetSurfaceMaps,
  type RealBodyTextureBundle,
  type RealNebulaBundle,
  type RealisticBlackHoleBundle,
} from './threeSpaceHelpers';
import {
  FEATURED_STAR_SYSTEMS,
  type FeaturedStarSystem,
  type StarSystemPlanetSpec,
} from './galaxyData';
import {
  AU_METERS,
  formatSci,
  G_SI,
  M_EARTH_KG,
  R_SUN_M,
  SUN_MASS,
  type PlanetTextureKind,
} from './solarPhysics';

interface MilkyWaySimProps {
  onBackToModes: () => void;
  onEnterSolarSystem: () => void;
  hudVisible?: boolean;
  onToggleHud?: () => void;
}

type GalaxyCameraPreset = 'elevated' | 'face-on' | 'edge-on';

type NavTransitionStatus = 'flying' | 'focused' | 'manual' | 'cancelled';

interface GalaxyNavigationFeedback {
  targetName: string;
  targetCategory: string;
  status: NavTransitionStatus;
  hasActiveTarget: boolean;
}

type ObservatoryCategoryId =
  | 'structure'
  | 'stars'
  | 'nebulae'
  | 'clusters'
  | 'special';

interface LayerVisibilityState {
  stars: boolean;
  nebula: boolean;
  dust: boolean;
  labels: boolean;
}

interface GalacticLandmark {
  id: string;
  label: string;
  sublabel?: string;
  tone: 'core' | 'arm' | 'nebula' | 'cluster';
  x: number;
  y: number;
  z: number;
  isStatic?: boolean;
  description?: string;
  regionNote?: string;
}

interface SelectedOrdinaryStar {
  kind: 'ordinary';
  name: string;
  spectralType: string;
  tempK: number;
  distanceFromCoreLy: number;
  region: string;
}

type SelectedStarInfo =
  | {kind: 'featured'; system: FeaturedStarSystem}
  | SelectedOrdinaryStar;

interface ComputedExoplanetDetail {
  radiusEarth: number;
  radiusKm: number;
  massEarth: number;
  massKg: number;
  distAu: number;
  distKm: number;
  surfaceTempK: number;
  surfaceTempC: number;
  surfaceGravityMs2: number;
  surfaceGravityEarthG: number;
  escapeVelocityKmS: number;
  orbitalVelocityKmS: number;
  orbitalPeriodDays: number;
  orbitalPeriodYears: number;
  esiPct: number;
  surfaceTypeLabel: string;
  waterStatus: string;
  pressureLabel: string;
  composition: {
    corePct: number;
    mantlePct: number;
    crustPct: number;
    atmoPct: number;
  };
  hasCutaway: boolean;
  description: string;
  formulas: {
    orbitalVelocity: string;
    keplerPeriod: string;
    escapeVelocity: string;
    surfaceGravity: string;
    temperature: string;
  };
}

interface LocalMoonConfig {
  id: string;
  name: string;
  parentPlanetIdx: number;
  parentName: string;
  orbitRadius: number;
  size: number;
  omega: number;
  initialAngle: number;
  inclinationRad: number;
  color: string;
  textureKind: PlanetTextureKind;
  diameterKm: number;
  massEarth: number;
  tempC: number;
  gravityMs2: number;
  distanceKm: number;
  description: string;
}

interface LocalAsteroidConfig {
  id: string;
  name: string;
  orbitRadius: number;
  size: number;
  omega: number;
  initialAngle: number;
  yOffset: number;
  color: string;
  textureKind: 'rock' | 'ice';
  diameterKm: number;
  massKg: number;
  tempC: number;
  compositionType: string;
}

type SelectedLocalBodyInfo =
  | {
      kind: 'planet';
      starIdx: number;
      planetIdx: number;
      spec: StarSystemPlanetSpec;
      system: FeaturedStarSystem;
      detail: ComputedExoplanetDetail;
    }
  | {
      kind: 'moon';
      starIdx: number;
      moonIdx: number;
      moon: LocalMoonConfig;
      system: FeaturedStarSystem;
    }
  | {
      kind: 'asteroid';
      starIdx: number;
      astIdx: number;
      asteroid: LocalAsteroidConfig;
      system: FeaturedStarSystem;
    }
  | {
      kind: 'sgrA';
    }
  | {
      kind: 'landmark';
      landmark: GalacticLandmark;
    };

function parseFirstLocaleNumber(text: string): number | null {
  const m = text.replace(/\./g, '').match(/(\d+(?:,\d+)?)/);
  if (!m) return null;
  const v = Number(m[1].replace(',', '.'));
  return Number.isFinite(v) ? v : null;
}

function estimateStarMassAndRadiusSolar(sys: FeaturedStarSystem): {
  massSolar: number;
  radiusSolar: number;
} {
  if (sys.isSun) return {massSolar: 1.0, radiusSolar: 1.0};
  const scale = sys.starScale ?? 1.0;
  if (sys.tempK < 3200) {
    return {massSolar: 0.12, radiusSolar: 0.14};
  }
  if (sys.tempK < 4000) {
    if (scale >= 1.4) return {massSolar: 14.0, radiusSolar: 650.0};
    return {massSolar: 0.45, radiusSolar: 0.48};
  }
  if (sys.tempK < 5200) {
    if (scale >= 1.2) return {massSolar: 1.6, radiusSolar: 25.0};
    return {massSolar: 0.78, radiusSolar: 0.76};
  }
  if (sys.tempK < 6500) {
    if (scale >= 1.15) return {massSolar: 5.4, radiusSolar: 38.0};
    return {massSolar: 1.04, radiusSolar: 1.06};
  }
  if (sys.tempK > 15000) {
    return {massSolar: 18.0, radiusSolar: 24.0};
  }
  return {massSolar: 2.1, radiusSolar: 1.75};
}

function computeExoplanetDetail(
  sys: FeaturedStarSystem,
  planet: StarSystemPlanetSpec,
): ComputedExoplanetDetail {
  const radiusEarth =
    parseFirstLocaleNumber(planet.sizeLabel) ??
    Math.max(0.35, Number((planet.size / 0.34).toFixed(2)));
  const radiusKm = Math.round(radiusEarth * 6371);
  const distAu =
    parseFirstLocaleNumber(planet.distanceLabel) ??
    Math.max(0.02, Number((planet.orbitRadius * 0.15).toFixed(3)));
  const distKm = distAu * (AU_METERS / 1000);

  const isGiant =
    planet.textureKind === 'jupiter' ||
    planet.textureKind === 'saturn' ||
    planet.textureKind === 'uranus' ||
    planet.textureKind === 'neptune' ||
    radiusEarth >= 3.2;

  let massEarth: number;
  if (planet.name === 'Bumi') massEarth = 1.0;
  else if (planet.name === 'Merkurius') massEarth = 0.055;
  else if (planet.name === 'Venus') massEarth = 0.815;
  else if (planet.name === 'Mars') massEarth = 0.107;
  else if (planet.name === 'Jupiter') massEarth = 317.8;
  else if (planet.name === 'Saturnus') massEarth = 95.2;
  else if (planet.name === 'Uranus') massEarth = 14.5;
  else if (planet.name === 'Neptunus') massEarth = 17.1;
  else if (isGiant) {
    massEarth =
      radiusEarth >= 7.0
        ? 95 * Math.pow(radiusEarth / 9.1, 1.55)
        : 14.5 * Math.pow(radiusEarth / 3.9, 1.85);
  } else {
    massEarth =
      radiusEarth <= 1.5
        ? Math.pow(radiusEarth, 3.25)
        : 2.8 * Math.pow(radiusEarth, 2.05);
  }

  const massKg = massEarth * M_EARTH_KG;
  const radiusM = radiusKm * 1000;
  const surfaceGravityMs2 = (G_SI * massKg) / (radiusM * radiusM);
  const surfaceGravityEarthG = surfaceGravityMs2 / 9.81;
  const escapeVelocityKmS = Math.sqrt((2 * G_SI * massKg) / radiusM) / 1000;

  const {massSolar, radiusSolar} = estimateStarMassAndRadiusSolar(sys);
  const starMassKg = massSolar * SUN_MASS * M_EARTH_KG;
  const starRadiusM = radiusSolar * R_SUN_M;
  const distM = Math.max(1e9, distAu * AU_METERS);

  const albedo =
    planet.textureKind === 'ice' || planet.textureKind === 'europa'
      ? 0.48
      : planet.textureKind === 'venus'
        ? 0.72
        : planet.earthLike
          ? 0.3
          : isGiant
            ? 0.45
            : 0.18;
  const greenhouseK =
    planet.textureKind === 'venus'
      ? 360
      : planet.earthLike && planet.habitableZone
        ? 33
        : isGiant
          ? 24
          : 6;

  const tEq =
    sys.tempK *
    Math.sqrt(starRadiusM / (2 * distM)) *
    Math.pow(1 - albedo, 0.25);
  const surfaceTempK = Math.max(30, Math.round(tEq + greenhouseK));
  const surfaceTempC = surfaceTempK - 273;

  const orbitalVelocityKmS = Math.sqrt((G_SI * starMassKg) / distM) / 1000;
  const orbitalPeriodSec =
    2 * Math.PI * Math.sqrt(Math.pow(distM, 3) / (G_SI * starMassKg));
  const orbitalPeriodDays = orbitalPeriodSec / 86400;
  const orbitalPeriodYears = orbitalPeriodDays / 365.25;

  const esiTempTerm = 1 - Math.abs(surfaceTempK - 288) / (surfaceTempK + 288);
  const esiRadTerm = 1 - Math.abs(radiusEarth - 1) / (radiusEarth + 1);
  const esiGravTerm =
    1 - Math.abs(surfaceGravityEarthG - 1) / (surfaceGravityEarthG + 1);
  const esiPct = Math.max(
    4,
    Math.min(
      99,
      Math.round(
        100 *
          Math.pow(
            Math.max(0.05, esiTempTerm) *
              Math.max(0.05, esiRadTerm) *
              Math.max(0.05, esiGravTerm),
            0.34,
          ),
      ),
    ),
  );

  const composition = isGiant
    ? planet.textureKind === 'uranus' || planet.textureKind === 'neptune'
      ? {corePct: 16, mantlePct: 52, crustPct: 4, atmoPct: 28}
      : {corePct: 8, mantlePct: 24, crustPct: 2, atmoPct: 66}
    : planet.earthLike
      ? {corePct: 32, mantlePct: 48, crustPct: 14, atmoPct: 6}
      : {corePct: 28, mantlePct: 50, crustPct: 20, atmoPct: 2};

  const surfaceTypeLabel =
    planet.textureKind === 'jupiter' || planet.textureKind === 'saturn'
      ? 'Atmosfer Hidrogen-Helium Dalam & Badai Pita'
      : planet.textureKind === 'uranus' || planet.textureKind === 'neptune'
        ? 'Mantel Fluida Es Amonia-Metana & Atmosfer Biru'
        : planet.earthLike && planet.habitableZone
          ? 'Samudra Air Cair, Benua Silikat & Awan Aktif'
          : planet.textureKind === 'ice'
            ? 'Kerak Es Nitrogen / Air & Kawah Beku'
            : planet.textureKind === 'venus'
              ? 'Awan Asam Tebal & Dataran Vulkanik Panas'
              : 'Kerak Batuan Basaltik & Kawah Tumbukan';

  const waterStatus =
    planet.habitableZone && !isGiant
      ? 'Air Cair Stabil di Permukaan'
      : surfaceTempC > 120
        ? 'Terlalu Panas (Uap / Kering)'
        : surfaceTempC < -35
          ? 'Beku (Es Permukaan / Sub-Permukaan)'
          : isGiant
            ? 'Inti Fluida Tekanan Tinggi'
            : 'Jejak Es di Kutub / Kawah';

  const pressureLabel =
    planet.textureKind === 'venus'
      ? '~92 atm (Sangat Padat)'
      : isGiant
        ? '> 1.000 atm (Raksasa Gas/Es)'
        : planet.earthLike
          ? '~1,0–1,8 atm (Atmosfer Nitrogen-Oksigen)'
          : '< 0,05 atm (Tipis / Hampir Hampa)';

  const description = planet.habitableZone
    ? `${planet.name} berada di zona layak huni ${sys.name} (${planet.distanceLabel}), menerima radiasi yang memungkinkan air cair stabil di permukaannya.`
    : isGiant
      ? `${planet.name} merupakan dunia raksasa beratmosfer tebal di sistem ${sys.name}, berjarak ${planet.distanceLabel} dari bintang induknya.`
      : `${planet.name} adalah planet ${planet.type.toLowerCase()} yang mengorbit ${sys.name} pada jarak ${planet.distanceLabel}.`;

  return {
    radiusEarth,
    radiusKm,
    massEarth,
    massKg,
    distAu,
    distKm,
    surfaceTempK,
    surfaceTempC,
    surfaceGravityMs2,
    surfaceGravityEarthG,
    escapeVelocityKmS,
    orbitalVelocityKmS,
    orbitalPeriodDays,
    orbitalPeriodYears,
    esiPct,
    surfaceTypeLabel,
    waterStatus,
    pressureLabel,
    composition,
    hasCutaway: !isGiant,
    description,
    formulas: {
      orbitalVelocity: `v = √(G·M★ / r) = ${orbitalVelocityKmS.toFixed(2)} km/s`,
      keplerPeriod:
        orbitalPeriodDays >= 730
          ? `T = 2π√(r³ / G·M★) = ${orbitalPeriodYears.toFixed(2)} thn`
          : `T = 2π√(r³ / G·M★) = ${orbitalPeriodDays.toFixed(1)} hari`,
      escapeVelocity: `v_esc = √(2GM / R) = ${escapeVelocityKmS.toFixed(2)} km/s`,
      surfaceGravity: `g = GM / R² = ${surfaceGravityMs2.toFixed(2)} m/s²`,
      temperature: `T = T★·√(R★ / 2r)·(1-A)^0.25 = ${surfaceTempK} K`,
    },
  };
}

function buildLocalMoonsForSystem(sys: FeaturedStarSystem): LocalMoonConfig[] {
  const moons: LocalMoonConfig[] = [];
  if (sys.isSun) {
    const earthIdx = sys.planets.findIndex((p) => p.name === 'Bumi');
    const jupIdx = sys.planets.findIndex((p) => p.name === 'Jupiter');
    const satIdx = sys.planets.findIndex((p) => p.name === 'Saturnus');
    if (earthIdx >= 0) {
      const p = sys.planets[earthIdx];
      moons.push({
        id: 'sun-moon',
        name: 'Bulan',
        parentPlanetIdx: earthIdx,
        parentName: p.name,
        orbitRadius: p.size * 3.65 + 0.38,
        size: 0.075,
        omega: 0.85,
        initialAngle: 0.9,
        inclinationRad: 0.09,
        color: '#9e9b95',
        textureKind: 'moon',
        diameterKm: 3474,
        massEarth: 0.0123,
        tempC: -20,
        gravityMs2: 1.62,
        distanceKm: 384400,
        description:
          'Satelit alami Bumi dengan dataran basalt gelap (maria) dan dataran tinggi berkawah.',
      });
    }
    if (jupIdx >= 0) {
      const p = sys.planets[jupIdx];
      moons.push({
        id: 'sun-europa',
        name: 'Europa',
        parentPlanetIdx: jupIdx,
        parentName: p.name,
        orbitRadius: p.size * 2.75 + 0.45,
        size: 0.085,
        omega: 1.15,
        initialAngle: 2.3,
        inclinationRad: 0.02,
        color: '#c9c6bf',
        textureKind: 'europa',
        diameterKm: 3122,
        massEarth: 0.008,
        tempC: -171,
        gravityMs2: 1.31,
        distanceKm: 671100,
        description:
          'Bulan es Jupiter yang menyimpan samudra air cair di bawah kerak esnya yang retak.',
      });
    }
    if (satIdx >= 0) {
      const p = sys.planets[satIdx];
      moons.push({
        id: 'sun-titan',
        name: 'Titan',
        parentPlanetIdx: satIdx,
        parentName: p.name,
        orbitRadius: p.size * 3.55 + 0.52,
        size: 0.11,
        omega: 0.72,
        initialAngle: 4.1,
        inclinationRad: 0.03,
        color: '#d99643',
        textureKind: 'titan',
        diameterKm: 5150,
        massEarth: 0.0225,
        tempC: -179,
        gravityMs2: 1.35,
        distanceKm: 1221870,
        description:
          'Bulan terbesar Saturnus dengan atmosfer nitrogen tebal dan danau metana cair.',
      });
    }
    return moons;
  }

  for (let i = 0; i < sys.planets.length && moons.length < 2; i++) {
    const p = sys.planets[i];
    const isGasOrHz =
      p.habitableZone ||
      p.textureKind === 'jupiter' ||
      p.textureKind === 'saturn' ||
      p.textureKind === 'neptune';
    if (!isGasOrHz) continue;
    const isIceMoon =
      p.textureKind === 'jupiter' || p.textureKind === 'neptune';
    moons.push({
      id: `${sys.id}-moon-${i}`,
      name: `Bulan ${p.name}`,
      parentPlanetIdx: i,
      parentName: p.name,
      orbitRadius: p.hasRings
        ? p.size * 3.5 + 0.48
        : p.size * 3.15 + 0.38,
      size: Math.max(0.068, Math.min(0.115, p.size * 0.22)),
      omega: 0.95 - moons.length * 0.18,
      initialAngle: 1.2 + i * 1.9,
      inclinationRad: 0.06,
      color: isIceMoon ? '#b8c4cf' : '#9e9b95',
      textureKind: isIceMoon ? 'ice' : 'moon',
      diameterKm: Math.round(2400 + (p.size * 1800)),
      massEarth: Number((0.008 + p.size * 0.02).toFixed(4)),
      tempC: p.habitableZone ? -15 : -155,
      gravityMs2: Number((1.1 + p.size * 0.9).toFixed(2)),
      distanceKm: Math.round(320000 + p.size * 420000),
      description: `Satelit alami berbatu berkawah yang mengorbit ${p.name} dengan jarak stabil di luar batas Roche.`,
    });
  }
  return moons;
}

function buildLocalAsteroidsForSystem(sys: FeaturedStarSystem): LocalAsteroidConfig[] {
  const count = 14;
  const list: LocalAsteroidConfig[] = [];
  const baseBeltR = sys.isSun
    ? 10.35
    : Math.max(5.5, ...sys.planets.map((p) => p.orbitRadius)) + 2.2;

  for (let i = 0; i < count; i++) {
    const t = i / count;
    const r = baseBeltR + ((i % 5) - 2) * 0.32;
    const isIcy = !sys.isSun && r > 12 && i % 3 === 0;
    list.push({
      id: `${sys.id}-ast-${i}`,
      name: sys.isSun
        ? i === 0
          ? '1 Ceres'
          : i === 1
            ? '4 Vesta'
            : i === 2
              ? '2 Pallas'
              : `Asteroid Sabuk #${i + 1}`
        : `Planetesimal ${sys.name} #${i + 1}`,
      orbitRadius: r,
      size: 0.07 + (i % 4) * 0.022,
      omega: ((Math.PI * 2) / 60) * Math.pow(6.5 / Math.max(2, r), 1.5),
      initialAngle: t * Math.PI * 2 + (i % 3) * 0.14,
      yOffset: ((i % 5) - 2) * 0.14,
      color: isIcy ? '#9fb4c7' : '#857d75',
      textureKind: isIcy ? 'ice' : 'rock',
      diameterKm: i === 0 && sys.isSun ? 939 : Math.round(85 + (i % 5) * 65),
      massKg: i === 0 && sys.isSun ? 9.38e20 : 1.4e18 * (1 + (i % 4)),
      tempC: Math.round(-110 - r * 4),
      compositionType: isIcy
        ? 'Kondrit Es & Silikat (Tipe-C)'
        : i % 2 === 0
          ? 'Batu Silikat & Besi (Tipe-S)'
          : 'Karbonat Gelap Primitif (Tipe-C)',
    });
  }
  return list;
}

const SUN_INDEX = FEATURED_STAR_SYSTEMS.findIndex((s) => s.isSun);
const SUN_MARKER_POS = new THREE.Vector3(
  FEATURED_STAR_SYSTEMS[SUN_INDEX].x,
  FEATURED_STAR_SYSTEMS[SUN_INDEX].y,
  FEATURED_STAR_SYSTEMS[SUN_INDEX].z,
);

const ARM_PERSEUS_R = 215;
const ARM_PERSEUS_ANGLE = Math.PI * 0.5 + ARM_PERSEUS_R * 0.021;

const ARM_SAGITTARIUS_R = 158;
const ARM_SAGITTARIUS_ANGLE = Math.PI * 1.5 + ARM_SAGITTARIUS_R * 0.021;

const CARINA_NEBULA_R = 166;
const CARINA_NEBULA_ANGLE = Math.PI * 1.5 + CARINA_NEBULA_R * 0.021 + 0.14;

const LAGOON_NEBULA_R = 115;
const LAGOON_NEBULA_ANGLE = Math.PI * 0.5 + LAGOON_NEBULA_R * 0.021 - 0.15;

const EAGLE_NEBULA_R = 126;
const EAGLE_NEBULA_ANGLE = Math.PI * 1.5 + EAGLE_NEBULA_R * 0.021 - 0.14;

const GALACTIC_LANDMARKS: GalacticLandmark[] = [
  {
    id: 'sgr-a',
    label: 'Sagittarius A*',
    sublabel: 'Pusat Galaksi',
    tone: 'core',
    x: 0,
    y: 8,
    z: 0,
    isStatic: true,
    description:
      'Lubang hitam supermasif di pusat gravitasi Galaksi Bima Sakti.',
    regionNote: 'Pusat Galaksi Bima Sakti',
  },
  {
    id: 'arm-perseus',
    label: 'Lengan Perseus',
    tone: 'arm',
    x: Math.cos(ARM_PERSEUS_ANGLE) * ARM_PERSEUS_R,
    y: 5,
    z: Math.sin(ARM_PERSEUS_ANGLE) * ARM_PERSEUS_R,
    description:
      'Salah satu lengan spiral utama Galaksi Bima Sakti yang membentang di bagian luar cakram.',
    regionNote: 'Lengan Spiral Utama',
  },
  {
    id: 'arm-sagittarius',
    label: 'Lengan Sagittarius',
    tone: 'arm',
    x: Math.cos(ARM_SAGITTARIUS_ANGLE) * ARM_SAGITTARIUS_R,
    y: 5,
    z: Math.sin(ARM_SAGITTARIUS_ANGLE) * ARM_SAGITTARIUS_R,
    description:
      'Lengan spiral dalam yang kaya akan awan gas terionisasi dan gugus bintang muda.',
    regionNote: 'Lengan Spiral Dalam',
  },
  {
    id: 'arm-orion',
    label: 'Lengan Orion',
    tone: 'arm',
    x: 174,
    y: 5,
    z: -146,
    description:
      'Cabang spiral minor tempat Tata Surya dan banyak bintang terang sekitar Matahari berada.',
    regionNote: 'Cabang Spiral Lokal',
  },
  {
    id: 'nebula-orion',
    label: 'Nebula Orion',
    tone: 'nebula',
    x: 120,
    y: 6,
    z: -74,
    description:
      'Nebula emisi difus tempat pembentukan bintang muda berlangsung di kawasan Lengan Orion.',
    regionNote: 'Wilayah Pembentukan Bintang',
  },
  {
    id: 'nebula-carina',
    label: 'Nebula Carina',
    tone: 'nebula',
    x: Math.cos(CARINA_NEBULA_ANGLE) * CARINA_NEBULA_R,
    y: 6,
    z: Math.sin(CARINA_NEBULA_ANGLE) * CARINA_NEBULA_R,
    description:
      'Kawasan nebula terang berskala besar dengan awan debu dan gas antarbintang.',
    regionNote: 'Lengan Carina–Sagittarius',
  },
  {
    id: 'nebula-lagoon',
    label: 'Nebula Lagoon',
    tone: 'nebula',
    x: Math.cos(LAGOON_NEBULA_ANGLE) * LAGOON_NEBULA_R,
    y: 6,
    z: Math.sin(LAGOON_NEBULA_ANGLE) * LAGOON_NEBULA_R,
    description:
      'Awan antarbintang raksasa bercahaya merah muda yang menyimpan gugus bintang muda.',
    regionNote: 'Arah Pusat Galaksi',
  },
  {
    id: 'nebula-eagle',
    label: 'Nebula Elang (M16)',
    tone: 'nebula',
    x: Math.cos(EAGLE_NEBULA_ANGLE) * EAGLE_NEBULA_R,
    y: 6,
    z: Math.sin(EAGLE_NEBULA_ANGLE) * EAGLE_NEBULA_R,
    description:
      'Nebula emisi yang menaungi pilar gas dan debu dingin tempat lahirnya bintang baru.',
    regionNote: 'Lengan Sagittarius',
  },
  {
    id: 'cluster-omega',
    label: 'Gugus Bintang Omega',
    tone: 'cluster',
    x: Math.cos(0.4) * 145,
    y: 34,
    z: Math.sin(0.4) * 145,
    description:
      'Gugus bintang bola padat yang mengorbit di atas bidang cakram utama galaksi.',
    regionNote: 'Halo Galaksi Bima Sakti',
  },
  {
    id: 'cluster-hercules',
    label: 'Gugus Bintang Hercules',
    tone: 'cluster',
    x: Math.cos(Math.PI + 0.4) * 197,
    y: 48,
    z: Math.sin(Math.PI + 0.4) * 197,
    description:
      'Gugus bintang bola tua di halo galaksi yang tersusun atas ratusan ribu bintang padat.',
    regionNote: 'Halo Galaksi Bima Sakti',
  },
];

function classifyStarFromRgb(
  r: number,
  g: number,
  b: number,
  idx: number,
  distCore: number,
): SelectedOrdinaryStar {
  const distanceFromCoreLy = Math.max(120, Math.round(distCore * 145));
  const region =
    distCore < 78
      ? 'Tonjolan Pusat Galaksi'
      : distCore < 140
        ? 'Lengan Dalam Bima Sakti'
        : 'Piringan Spiral Luar';

  let spectralType = 'G2V (Bintang Kuning)';
  let tempK = 5600 + (idx % 650);

  if (b > r + 0.14) {
    spectralType = b > 0.88 ? 'B2V (Biru Panas)' : 'A1V (Putih-Biru)';
    tempK = b > 0.88 ? 18500 + (idx % 4500) : 8900 + (idx % 1600);
  } else if (r > b + 0.25 && g < 0.72) {
    spectralType = 'M2V (Katai Merah)';
    tempK = 3100 + (idx % 680);
  } else if (r > b + 0.15) {
    spectralType = 'K3V (Bintang Jingga)';
    tempK = 4250 + (idx % 750);
  } else if (r > 0.92 && g > 0.88 && b > 0.75) {
    spectralType = 'F5V (Putih-Kuning)';
    tempK = 6400 + (idx % 820);
  }

  return {
    kind: 'ordinary',
    name: `BimaSakti GSC-${10000 + idx}`,
    spectralType,
    tempK,
    distanceFromCoreLy,
    region,
  };
}

const MAX_CONCURRENT_LABELS_POOL = 12;

function getLandmarkCategoryLabel(lm: GalacticLandmark): string {
  if (lm.tone === 'core') return 'Pusat Galaksi · Lubang Hitam';
  if (lm.tone === 'arm') return 'Lengan Spiral';
  if (lm.tone === 'nebula') return 'Nebula';
  return 'Gugus Bintang';
}

function getStarSystemCategoryLabel(sys: FeaturedStarSystem): string {
  if (sys.isSun) return 'Tata Surya';
  if (sys.binaryStar) return 'Bintang Ganda';
  if (sys.planets.some((p) => p.habitableZone)) {
    return 'Sistem Eksoplanet · Layak Huni';
  }
  return 'Sistem Eksoplanet';
}

function tokenizeSearchQuery(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function buildLandmarkSearchMeta(lm: GalacticLandmark): {
  primary: string;
  secondary: string;
  category: string;
} {
  const category = getLandmarkCategoryLabel(lm);
  const aliases =
    lm.id === 'sgr-a'
      ? 'sgr a* black hole supermasif pusat bima sakti galactic center'
      : lm.id === 'arm-orion'
        ? 'orion arm local arm cabang lokal matahari'
        : lm.tone === 'nebula'
          ? 'nebula awan gas'
          : lm.tone === 'cluster'
            ? 'gugus bintang cluster halo'
            : 'lengan spiral struktur galaksi';
  return {
    primary: `${lm.label} ${lm.sublabel ?? ''}`.toLowerCase(),
    secondary: `${lm.regionNote ?? ''} ${lm.description ?? ''} ${aliases}`.toLowerCase(),
    category: category.toLowerCase(),
  };
}

function buildStarSystemSearchMeta(sys: FeaturedStarSystem): {
  primary: string;
  secondary: string;
  category: string;
  planetNames: string[];
} {
  const category = getStarSystemCategoryLabel(sys);
  const planetNames = sys.planets.map((p) => p.name);
  const planetText = sys.planets.map((p) => `${p.name} ${p.type}`).join(' ');
  const aliases = sys.isSun
    ? 'sun solar system bumi planet tata surya layak huni'
    : `${sys.binaryStar ? `${sys.binaryStar.name} binary 2 matahari` : ''} ${
        sys.planets.some((p) => p.habitableZone) ? 'habitable zone layak huni' : ''
      }`;
  return {
    primary: sys.name.toLowerCase(),
    secondary: `${sys.spectralType} ${sys.region} ${sys.distanceFromSunLy} ${planetText} ${sys.description} ${aliases}`.toLowerCase(),
    category: category.toLowerCase(),
    planetNames,
  };
}

function scoreCatalogSearchMatch(
  rawQuery: string,
  title: string,
  category: string,
  primary: string,
  secondary: string,
): number {
  const tokens = tokenizeSearchQuery(rawQuery);
  if (tokens.length === 0) return 0;
  const combined = `${primary} ${category} ${secondary}`;
  for (const tok of tokens) {
    if (!combined.includes(tok)) return 0;
  }
  const q = tokens.join(' ');
  const titleLower = title.toLowerCase();
  if (titleLower === q) return 1000;
  if (titleLower.startsWith(q)) return 880;
  const titleWords = titleLower.split(/[\s()*/·-]+/).filter(Boolean);
  if (tokens.every((t) => titleWords.some((w) => w.startsWith(t)))) return 800;
  if (titleLower.includes(q)) return 720;
  if (tokens.every((t) => primary.includes(t))) return 640;
  if (tokens.every((t) => category.includes(t))) return 520;
  if (tokens.every((t) => `${primary} ${category}`.includes(t))) return 460;
  if (tokens.every((t) => secondary.includes(t))) return 320;
  return 220;
}

export function MilkyWaySim({
  onBackToModes,
  onEnterSolarSystem,
  hudVisible: controlledHudVisible,
  onToggleHud,
}: MilkyWaySimProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLButtonElement | null>(null);
  const landmarkLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const featuredLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const leaderLineRefs = useRef<Array<SVGLineElement | null>>([]);
  const leaderDotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const navFeedbackRef = useRef<HTMLDivElement | null>(null);

  const cameraApiRef = useRef<{
    zoomBy: (factor: number) => void;
    resetView: () => void;
    focusOverview: () => void;
    setCameraPreset: (preset: GalaxyCameraPreset) => void;
    focusSun: () => void;
    enterSunTransition: () => void;
    focusFeaturedStar: (starIdx: number) => void;
    focusLandmark: (landmarkId: string) => void;
    clearStarLock: () => void;
    focusLocalPlanet: (planetIdx: number) => void;
    focusLocalMoon: (moonIdx: number) => void;
    focusLocalAsteroid: (astIdx: number) => void;
    backToStarSystem: () => void;
    focusSgrA: () => void;
  } | null>(null);

  const [localHudVisible, setLocalHudVisible] = useState(true);
  const hudVisible = controlledHudVisible ?? localHudVisible;
  const toggleHud = () => {
    if (onToggleHud) {
      onToggleHud();
    } else {
      setLocalHudVisible((v) => {
        const next = !v;
        spaceAudio.playTogglePanel(next);
        return next;
      });
    }
  };

  const [autoRotate, setAutoRotate] = useState(true);
  const [nebulaBrightness, setNebulaBrightness] = useState(25);
  const [selectedStar, setSelectedStar] = useState<SelectedStarInfo | null>(null);
  const [selectedLocalBody, setSelectedLocalBody] =
    useState<SelectedLocalBodyInfo | null>(null);
  const [localInspectorTab, setLocalInspectorTab] = useState<
    'overview' | 'orbit' | 'surface'
  >('overview');
  const [leftPanelOpen, setLeftPanelOpen] = useState(false);
  const [activeCategory, setActiveCategory] =
    useState<ObservatoryCategoryId>('stars');
  const [searchQuery, setSearchQuery] = useState('');
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const [layersDrawerOpen, setLayersDrawerOpen] = useState(false);
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibilityState>({
    stars: true,
    nebula: true,
    dust: true,
    labels: true,
  });
  const [cameraPreset, setCameraPreset] =
    useState<GalaxyCameraPreset>('elevated');
  const [cameraTelemetry, setCameraTelemetry] = useState({
    elevDeg: 19,
    camDistUnits: 480,
  });
  const [warpingToSolar, setWarpingToSolar] = useState(false);
  const [localOrbitLines, setLocalOrbitLines] = useState(true);
  const [localTimeScale, setLocalTimeScale] = useState<1 | 10 | 100>(1);
  const [isMobileUi, setIsMobileUi] = useState(() => detectMobileSpaceLayout());
  const [isMobileLandscape, setIsMobileLandscape] = useState(() =>
    detectMobileLandscape(),
  );
  const [mwInspectorCollapsed, setMwInspectorCollapsed] = useState(false);
  const [mwLoadingTextureName, setMwLoadingTextureName] = useState<string | null>(null);
  const [navFeedback, setNavFeedback] =
    useState<GalaxyNavigationFeedback | null>(null);
  const [lastSelectedCatalogKey, setLastSelectedCatalogKey] = useState<
    string | null
  >(null);

  const hudVisibleRef = useRef(hudVisible);
  const hasExternalHudToggleRef = useRef(Boolean(onToggleHud));
  const isMobileUiRef = useRef(isMobileUi);
  const isMobileLandscapeRef = useRef(isMobileLandscape);
  const mwInspectorCollapsedRef = useRef(mwInspectorCollapsed);
  const hasInspectorOpenRef = useRef(false);
  const leftPanelOpenRef = useRef(leftPanelOpen);
  const layerVisibilityRef = useRef<LayerVisibilityState>(layerVisibility);
  const normalizedSearchRef = useRef(normalizedSearch);
  const labelContextDirtyRef = useRef(true);
  const labelSizeCacheNeedsClearRef = useRef(false);
  const cameraPresetRef = useRef<GalaxyCameraPreset>(cameraPreset);
  const warpingToSolarRef = useRef(warpingToSolar);
  const autoRotateRef = useRef(autoRotate);
  const nebulaBrightnessRef = useRef(nebulaBrightness);
  const onEnterSolarRef = useRef(onEnterSolarSystem);
  const selectedStarRef = useRef<SelectedStarInfo | null>(selectedStar);
  const selectedLocalBodyRef = useRef<SelectedLocalBodyInfo | null>(
    selectedLocalBody,
  );
  const localOrbitLinesRef = useRef(localOrbitLines);
  const localTimeScaleRef = useRef(localTimeScale);

  useEffect(() => {
    hasExternalHudToggleRef.current = Boolean(onToggleHud);
  }, [onToggleHud]);

  useEffect(() => {
    isMobileUiRef.current = isMobileUi;
    labelSizeCacheNeedsClearRef.current = true;
    labelContextDirtyRef.current = true;
  }, [isMobileUi]);

  useEffect(() => {
    isMobileLandscapeRef.current = isMobileLandscape;
    labelSizeCacheNeedsClearRef.current = true;
    labelContextDirtyRef.current = true;
  }, [isMobileLandscape]);

  useEffect(() => {
    mwInspectorCollapsedRef.current = mwInspectorCollapsed;
    labelContextDirtyRef.current = true;
  }, [mwInspectorCollapsed]);

  useEffect(() => {
    leftPanelOpenRef.current = leftPanelOpen;
    labelContextDirtyRef.current = true;
  }, [leftPanelOpen]);

  useEffect(() => {
    layerVisibilityRef.current = layerVisibility;
    labelContextDirtyRef.current = true;
  }, [layerVisibility]);

  useEffect(() => {
    normalizedSearchRef.current = normalizedSearch;
    labelContextDirtyRef.current = true;
  }, [normalizedSearch]);

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
  }, [cameraPreset]);

  useEffect(() => {
    warpingToSolarRef.current = warpingToSolar;
  }, [warpingToSolar]);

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

  useEffect(() => {
    if (!hudVisible) {
      setLeftPanelOpen(false);
    }
  }, [hudVisible]);

  useEffect(() => {
    setMwInspectorCollapsed(false);
    mwInspectorCollapsedRef.current = false;
    hasInspectorOpenRef.current = Boolean(selectedStar || selectedLocalBody);
    labelContextDirtyRef.current = true;
    if (isMobileUi && (selectedStar || selectedLocalBody)) {
      setLeftPanelOpen(false);
    }
  }, [selectedStar, selectedLocalBody, isMobileUi]);

  useEffect(() => {
    selectedLocalBodyRef.current = selectedLocalBody;
    labelContextDirtyRef.current = true;
  }, [selectedLocalBody]);

  useEffect(() => {
    hudVisibleRef.current = hudVisible;
    labelContextDirtyRef.current = true;
  }, [hudVisible]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    nebulaBrightnessRef.current = nebulaBrightness;
  }, [nebulaBrightness]);

  useEffect(() => {
    onEnterSolarRef.current = onEnterSolarSystem;
  }, [onEnterSolarSystem]);

  useEffect(() => {
    selectedStarRef.current = selectedStar;
    labelContextDirtyRef.current = true;
  }, [selectedStar]);

  useEffect(() => {
    localOrbitLinesRef.current = localOrbitLines;
  }, [localOrbitLines]);

  useEffect(() => {
    localTimeScaleRef.current = localTimeScale;
  }, [localTimeScale]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#02040a');

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.08, 3400);
    // Elevated Three-Quarter View (~19 deg above galactic plane)
    camera.position.set(0, 128, 454);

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
    scene.add(new THREE.AmbientLight('#64748b', 0.024));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Cinematic Post-Processing: Render -> Bloom -> Output (ACES + SRGB) -> Vignette -> FXAA
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    let renderPass: RenderPass | null = null;
    let vignettePass: ShaderPass | null = null;
    let fxaaPass: ShaderPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.31,
        0.5,
        0.64,
      );
      outputPass = new OutputPass();
      vignettePass = new ShaderPass(VignetteShader);
      vignettePass.uniforms['offset'].value = 1.05;
      vignettePass.uniforms['darkness'].value = 0.88;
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
    controls.minDistance = 4.5;
    controls.maxDistance = 820;
    controls.target.set(0, -28, 0);
    controls.update();

    const galaxyGroup = new THREE.Group();
    scene.add(galaxyGroup);

    const disposables: Array<{dispose: () => void}> = [];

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
    const skyDomeGeo = new THREE.SphereGeometry(2400, 48, 32);
    const skyDomeMat = new THREE.MeshBasicMaterial({
      map: milkyWaySkyTex,
      color: '#7686a2',
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const skyDomeMesh = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    skyDomeMesh.rotation.z = 0.42;
    skyDomeMesh.rotation.x = 0.28;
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

    const starTexture = createSharpStarTexture(64);
    const nebulaTexture = createFilamentNebulaTexture(256);
    const dustCloudTexture = createGlowTexture(
      'rgba(48,24,10,0.72)',
      'rgba(66,34,14,0.32)',
      'rgba(0,0,0,0)',
      128,
    );
    const coreTexture = createGlowTexture(
      'rgba(255,255,255,1)',
      'rgba(254,243,199,0.68)',
      'rgba(0,0,0,0)',
      128,
    );
    const spiralNebulaTex = getCachedSpiralGalaxyNebulaTexture(1024);
    const spiralDustTex = getCachedSpiralDustLaneTexture(1024);
    disposables.push(
      skyDomeGeo,
      skyDomeMat,
      starTexture,
      nebulaTexture,
      dustCloudTexture,
      coreTexture,
    );

    // Cohesive Galactic Rotation Speed (shared identically by stars, nebula, dust, and featured systems)
    const GALAXY_ROTATION_SPEED = 0.022;

    // 1. Dense 26,000-Star Milky Way (ultra-dense luminous bar core, sharp continuous spiral arms, 10 packed star clusters)
    const starCount = 26000;
    const positions = new Float32Array(starCount * 3);
    const starPos64 = new Float64Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const arms = 4;
    const coreHotColor = new THREE.Color('#fffbeb');
    const coreAmberColor = new THREE.Color('#fde68a');
    const innerArmColor = new THREE.Color('#ddd6fe');
    const outerArmColor = new THREE.Color('#93c5fd');
    const hotBlueStar = new THREE.Color('#bfdbfe');
    const warmAccent = new THREE.Color('#fdba74');
    const redDwarfAccent = new THREE.Color('#fb7185');
    const orionSpurColor = new THREE.Color('#93c5fd');
    const tempColor = new THREE.Color();

    for (let i = 0; i < starCount; i++) {
      const idx = i * 3;
      const randRole = Math.random();

      if (randRole < 0.36) {
        // Dense blazing Galactic Bar & Core Bulge (r = 10..76)
        const r = 10 + Math.pow(Math.random(), 1.95) * 66;
        const barTilt = 0.55;
        const theta = Math.random() * Math.PI * 2;
        const barStretch = r < 44 ? 1.42 : 1.0;
        const bx = Math.cos(theta) * r * barStretch;
        const bz = Math.sin(theta) * r * 0.72;
        starPos64[idx] = bx * Math.cos(barTilt) - bz * Math.sin(barTilt);
        starPos64[idx + 1] = (Math.random() - 0.5) * (24 * Math.exp(-r / 55) + 4);
        starPos64[idx + 2] = bx * Math.sin(barTilt) + bz * Math.cos(barTilt);

        tempColor
          .copy(coreHotColor)
          .lerp(coreAmberColor, Math.random() * 0.65);
      } else if (randRole < 0.82) {
        // 4 dense continuous logarithmic spiral arms with tighter Gaussian bell scatter
        const armIndex = i % arms;
        const radius = 32 + Math.pow(Math.random(), 0.82) * 278;
        const spin = radius * 0.021;
        const branchAngle = (armIndex / arms) * Math.PI * 2;
        const bell = (Math.random() + Math.random() - 1) * (0.28 + radius * 0.0007);
        const angle = branchAngle + spin + bell;

        const thickness = 13 * Math.exp(-radius / 170) + 2.8;
        starPos64[idx] = Math.cos(angle) * radius;
        starPos64[idx + 1] = (Math.random() + Math.random() - 1) * thickness;
        starPos64[idx + 2] = Math.sin(angle) * radius;

        const t = Math.min(1, radius / 285);
        tempColor.copy(innerArmColor).lerp(outerArmColor, t);
        const tintRoll = Math.random();
        if (tintRoll < 0.16) {
          tempColor.lerp(hotBlueStar, 0.75);
        } else if (tintRoll < 0.34) {
          tempColor.lerp(warmAccent, 0.72);
        } else if (tintRoll < 0.42) {
          tempColor.lerp(redDwarfAccent, 0.55);
        }
      } else if (randRole < 0.88) {
        // Dense Lengan Orion spur passing through Matahari (142, 3, -108)
        const tSpur = Math.random();
        const r = 108 + tSpur * 130;
        const baseAngle = -0.65 + (tSpur - 0.49) * 0.52;
        const bell = (Math.random() + Math.random() - 1) * 0.14;
        starPos64[idx] = Math.cos(baseAngle + bell) * r;
        starPos64[idx + 1] = (Math.random() + Math.random() - 1) * 5.5 + 2;
        starPos64[idx + 2] = Math.sin(baseAngle + bell) * r;

        tempColor.copy(orionSpurColor).lerp(coreAmberColor, Math.random() * 0.45);
      } else {
        // 10 Packed Globular / Open Star Clusters (Gugus Bintang) ~310 stars per cluster!
        const clusterCount = 10;
        const cIdx = i % clusterCount;
        const cAngle = (cIdx / clusterCount) * Math.PI * 2 + 0.4;
        const cDist = 135 + (cIdx % 4) * 38;
        const cx = Math.cos(cAngle) * cDist;
        const cy = (cIdx % 2 === 0 ? 1 : -1) * (24 + (cIdx % 3) * 14);
        const cz = Math.sin(cAngle) * cDist;

        const rLocal = Math.pow(Math.random(), 2.6) * 14.5;
        const aLocal = Math.random() * Math.PI * 2;
        const pLocal = Math.acos(2 * Math.random() - 1);
        starPos64[idx] = cx + Math.sin(pLocal) * Math.cos(aLocal) * rLocal;
        starPos64[idx + 1] = cy + Math.cos(pLocal) * rLocal;
        starPos64[idx + 2] = cz + Math.sin(pLocal) * Math.sin(aLocal) * rLocal;
        tempColor.set('#fef08a').lerp(innerArmColor, Math.random() * 0.35);
      }

      positions[idx] = starPos64[idx];
      positions[idx + 1] = starPos64[idx + 1];
      positions[idx + 2] = starPos64[idx + 2];

      colors[idx] = tempColor.r;
      colors[idx + 1] = tempColor.g;
      colors[idx + 2] = tempColor.b;
    }

    const starGeo = new THREE.BufferGeometry();
    const starPosAttr = new THREE.BufferAttribute(positions, 3);
    starGeo.setAttribute('position', starPosAttr);
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 3.75,
      map: starTexture,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const galaxyPoints = new THREE.Points(starGeo, starMat);
    galaxyGroup.add(galaxyPoints);
    disposables.push(starGeo, starMat);

    // 1B. Translucent Continuous Spiral Nebula Disk & Thin Dark Brown Spiral Dust Planes (no gaps, no glare)
    const spiralDiskGeo = new THREE.PlaneGeometry(680, 680);
    const spiralFogMat = new THREE.MeshBasicMaterial({
      map: spiralNebulaTex,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const spiralFogMesh = new THREE.Mesh(spiralDiskGeo, spiralFogMat);
    spiralFogMesh.rotation.x = -Math.PI / 2;
    galaxyGroup.add(spiralFogMesh);

    const innerDiskGeo = new THREE.PlaneGeometry(430, 430);
    const innerGlowMat = new THREE.MeshBasicMaterial({
      map: spiralNebulaTex,
      color: '#fef3c7',
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const innerGlowMesh = new THREE.Mesh(innerDiskGeo, innerGlowMat);
    innerGlowMesh.rotation.x = -Math.PI / 2;
    innerGlowMesh.position.y = 1.4;
    galaxyGroup.add(innerGlowMesh);

    const dustDiskGeo = new THREE.PlaneGeometry(640, 640);
    const dustPlaneMat = new THREE.MeshBasicMaterial({
      map: spiralDustTex,
      transparent: true,
      opacity: 0.36,
      blending: THREE.NormalBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const dustPlaneMesh = new THREE.Mesh(dustDiskGeo, dustPlaneMat);
    dustPlaneMesh.rotation.x = -Math.PI / 2;
    dustPlaneMesh.position.y = 0.7;
    galaxyGroup.add(dustPlaneMesh);
    disposables.push(
      spiralDiskGeo,
      spiralFogMat,
      innerDiskGeo,
      innerGlowMat,
      dustDiskGeo,
      dustPlaneMat,
    );

    // 2. Dense Overlapping Nebula Mist Puffs (1,100 clouds filling core, arms & inter-arm bridge)
    const nebulaCount = 1100;
    const nebPos = new Float32Array(nebulaCount * 3);
    const nebCol = new Float32Array(nebulaCount * 3);
    const nebWhiteWarm = new THREE.Color('#fef3c7');
    const nebAmberBrown = new THREE.Color('#d97706');
    const nebPurple = new THREE.Color('#8b5cf6');
    const nebBlue = new THREE.Color('#3b82f6');
    const nebRose = new THREE.Color('#ec4899');
    const nebLavender = new THREE.Color('#c4b5fd');

    for (let i = 0; i < nebulaCount; i++) {
      const idx = i * 3;
      const armIndex = i % arms;
      const isBridge = i % 3 === 0;
      const radius = isBridge ? 18 + Math.random() * 245 : 22 + Math.random() * 270;
      const scatter = isBridge ? (Math.random() - 0.5) * 1.4 : (Math.random() - 0.5) * 0.42;
      const angle = (armIndex / arms) * Math.PI * 2 + radius * 0.021 + scatter;
      nebPos[idx] = Math.cos(angle) * radius;
      nebPos[idx + 1] = (Math.random() - 0.5) * (radius < 80 ? 12 : 7);
      nebPos[idx + 2] = Math.sin(angle) * radius;

      if (radius < 78) {
        tempColor.copy(nebWhiteWarm).lerp(nebAmberBrown, Math.random() * 0.55);
      } else if (i % 7 === 0) {
        tempColor.copy(nebAmberBrown);
      } else if (i % 9 === 0) {
        tempColor.copy(nebRose);
      } else if (i % 2 === 0) {
        tempColor.copy(nebPurple).lerp(nebLavender, 0.4);
      } else {
        tempColor.copy(nebBlue).lerp(nebWhiteWarm, 0.25);
      }
      nebCol[idx] = tempColor.r;
      nebCol[idx + 1] = tempColor.g;
      nebCol[idx + 2] = tempColor.b;
    }

    const nebGeo = new THREE.BufferGeometry();
    const nebPosAttr = new THREE.BufferAttribute(nebPos, 3);
    nebGeo.setAttribute('position', nebPosAttr);
    nebGeo.setAttribute('color', new THREE.BufferAttribute(nebCol, 3));
    const nebMat = new THREE.PointsMaterial({
      size: 76,
      map: nebulaTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const nebulaPoints = new THREE.Points(nebGeo, nebMat);
    galaxyGroup.add(nebulaPoints);
    disposables.push(nebGeo, nebMat);

    // 2B. Subtle Thin Dark Brown Spiral Dust Lane Clouds
    const dustCount = 380;
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    const darkBrownA = new THREE.Color('#3b2010');
    const darkBrownB = new THREE.Color('#5a3219');

    for (let i = 0; i < dustCount; i++) {
      const idx = i * 3;
      const armIndex = i % arms;
      const radius = 30 + Math.random() * 235;
      const angle =
        (armIndex / arms) * Math.PI * 2 +
        radius * 0.021 -
        0.2 +
        (Math.random() - 0.5) * 0.24;
      dustPos[idx] = Math.cos(angle) * radius;
      dustPos[idx + 1] = (Math.random() - 0.5) * 4.5;
      dustPos[idx + 2] = Math.sin(angle) * radius;

      tempColor.copy(i % 2 === 0 ? darkBrownA : darkBrownB);
      dustCol[idx] = tempColor.r;
      dustCol[idx + 1] = tempColor.g;
      dustCol[idx + 2] = tempColor.b;
    }

    const dustGeo = new THREE.BufferGeometry();
    const dustPosAttr = new THREE.BufferAttribute(dustPos, 3);
    dustGeo.setAttribute('position', dustPosAttr);
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
    const dustPointsMat = new THREE.PointsMaterial({
      size: 42,
      map: dustCloudTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
    });
    const dustPoints = new THREE.Points(dustGeo, dustPointsMat);
    galaxyGroup.add(dustPoints);
    disposables.push(dustGeo, dustPointsMat);

    // 3. Sagittarius A* Supermassive Black Hole (Event Horizon, Doppler-beamed Accretion Disk, Einstein Lensing & Relativistic Jets)
    const sgrGroup = new THREE.Group();
    scene.add(sgrGroup);

    const sgrBundle: RealisticBlackHoleBundle = createRealisticBlackHoleBundle({
      horizonRadius: 3.8,
      diskInner: 5.4,
      diskOuter: 18.5,
      showJets: true,
      jetLength: 28,
      tintHotHex: '#fff4d6',
      tintOuterHex: '#ea580c',
    });
    sgrGroup.add(sgrBundle.group);

    const sgrHitGeo = new THREE.SphereGeometry(7.2, 12, 12);
    const sgrHitMat = new THREE.MeshBasicMaterial({visible: false});
    const sgrHitMesh = new THREE.Mesh(sgrHitGeo, sgrHitMat);
    sgrHitMesh.userData.isSgrA = true;
    sgrGroup.add(sgrHitMesh);

    const coreWhiteMat = new THREE.SpriteMaterial({
      map: coreTexture,
      color: '#ffffff',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreWhiteSprite = new THREE.Sprite(coreWhiteMat);
    coreWhiteSprite.scale.set(34, 24, 1);
    sgrGroup.add(coreWhiteSprite);

    const coreSpriteMat = new THREE.SpriteMaterial({
      map: coreTexture,
      color: '#fffbeb',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreSprite = new THREE.Sprite(coreSpriteMat);
    coreSprite.scale.set(108, 70, 1);
    sgrGroup.add(coreSprite);

    const coreHaloSpriteMat = new THREE.SpriteMaterial({
      map: coreTexture,
      color: '#fcd34d',
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreHaloSprite = new THREE.Sprite(coreHaloSpriteMat);
    coreHaloSprite.scale.set(175, 112, 1);
    sgrGroup.add(coreHaloSprite);

    const coreVioletAuraMat = new THREE.SpriteMaterial({
      map: nebulaTexture,
      color: '#d97706',
      transparent: true,
      opacity: 0.045,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreVioletAura = new THREE.Sprite(coreVioletAuraMat);
    coreVioletAura.scale.set(220, 136, 1);
    sgrGroup.add(coreVioletAura);

    disposables.push(
      sgrBundle,
      sgrHitGeo,
      sgrHitMat,
      coreWhiteMat,
      coreSpriteMat,
      coreHaloSpriteMat,
      coreVioletAuraMat,
    );

    // 4. Deep Space Background Star Sphere (varied sizes, spectral colors, gentle twinkling)
    const bgCount = 2600;
    const bgPos = new Float32Array(bgCount * 3);
    const bgCol = new Float32Array(bgCount * 3);
    const bgSize = new Float32Array(bgCount);
    const bgPhase = new Float32Array(bgCount);
    const bgSpeed = new Float32Array(bgCount);
    for (let i = 0; i < bgCount; i++) {
      const r = 950 + Math.random() * 600;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      bgPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      bgPos[i * 3 + 1] = r * Math.cos(phi);
      bgPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tintRoll = i % 10;
      if (tintRoll < 2) {
        tempColor.set('#c7dfff');
      } else if (tintRoll < 4) {
        tempColor.set('#fff3d1');
      } else if (tintRoll === 4) {
        tempColor.set('#ffd2a6');
      } else {
        tempColor.set('#f1f5f9');
      }
      const bVal = 0.35 + Math.pow(Math.random(), 1.5) * 0.65;
      bgCol[i * 3] = tempColor.r * bVal;
      bgCol[i * 3 + 1] = tempColor.g * bVal;
      bgCol[i * 3 + 2] = tempColor.b * bVal;
      bgSize[i] = 1.4 + Math.pow(Math.random(), 2.2) * 3.0;
      bgPhase[i] = Math.random() * Math.PI * 2;
      bgSpeed[i] = 0.65 + Math.random() * 1.85;
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
    bgGeo.setAttribute('aColor', new THREE.BufferAttribute(bgCol, 3));
    bgGeo.setAttribute('aSize', new THREE.BufferAttribute(bgSize, 1));
    bgGeo.setAttribute('aPhase', new THREE.BufferAttribute(bgPhase, 1));
    bgGeo.setAttribute('aSpeed', new THREE.BufferAttribute(bgSpeed, 1));
    const bgMat = createTwinklingStarfieldMaterial(0.68);
    bgMat.uniforms.uPixelRatio.value = activePixelRatio;
    scene.add(new THREE.Points(bgGeo, bgMat));
    disposables.push(bgGeo, bgMat);

    // 5. Featured Explorable Star Systems orbiting cohesively with galaxyGroup
    const featCount = FEATURED_STAR_SYSTEMS.length;
    const featNodes: THREE.Group[] = [];
    const featHitMeshes: THREE.Mesh[] = [];

    const hitGeo = new THREE.SphereGeometry(4.2, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({visible: false});
    const starDotGeo = new THREE.SphereGeometry(1.15, 14, 14);
    disposables.push(hitGeo, hitMat, starDotGeo);

    const reticleRingGeo = new THREE.RingGeometry(4.8, 5.8, 36);
    const reticleRingMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const sunReticleRing = new THREE.Mesh(reticleRingGeo, reticleRingMat);
    sunReticleRing.rotation.x = Math.PI / 2;
    disposables.push(reticleRingGeo, reticleRingMat);

    const realNebulaBundles: RealNebulaBundle[] = [];

    FEATURED_STAR_SYSTEMS.forEach((sys, idx) => {
      const node = new THREE.Group();
      node.position.set(sys.x, sys.y, sys.z);

      const dotMat = new THREE.MeshBasicMaterial({color: sys.color});
      const dotMesh = new THREE.Mesh(starDotGeo, dotMat);
      dotMesh.scale.setScalar(sys.isSun ? 1.85 : 1.1);
      node.add(dotMesh);

      const glowMat = new THREE.SpriteMaterial({
        map: sys.isSun ? coreTexture : starTexture,
        color: sys.color,
        transparent: true,
        opacity: sys.isSun ? 0.98 : 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const glowSprite = new THREE.Sprite(glowMat);
      glowSprite.scale.set(sys.spriteScale, sys.spriteScale, 1);
      node.add(glowSprite);

      if (sys.id === 'eta-carinae') {
        const homunculus = createRealNebulaLayerBundle({
          imageUrl: '/textures/space/nebula_homunculus.jpg',
          scale: 28,
          tintHex: '#ffd8b0',
          baseOpacity: 0.92,
          maxAnisotropy,
        });
        node.add(homunculus.group);
        realNebulaBundles.push(homunculus);
        disposables.push(homunculus);
      }

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.userData.featuredIdx = idx;
      if (sys.isSun) hit.scale.setScalar(1.4);
      node.add(hit);
      featHitMeshes.push(hit);

      if (sys.isSun) {
        node.add(sunReticleRing);
      }

      galaxyGroup.add(node);
      featNodes.push(node);
      disposables.push(dotMat, glowMat);
    });

    // 6. Live 3D Local Planetary System Explorer (spacious orbits, 60s Kepler speed, binary stars & PBR exoplanets)
    const localSystemGroup = new THREE.Group();
    localSystemGroup.visible = false;
    scene.add(localSystemGroup);

    const localStarFlareTex = createStarFlareTexture(256);
    const localEarthCloudTex = getOrHydrateEarthCloudTexture(
      'exo-clouds',
      0.48,
      384,
      192,
    );
    const sunPhotoReady = isRealSpaceTextureReady(
      '/textures/space/sun_2k.jpg',
      THREE.SRGBColorSpace,
    );
    const localHostStarGeo = new THREE.SphereGeometry(0.62, 32, 26);
    const localHostStarMat = createAnimatedStarMaterial(5778, '#fde047', solarPhotoTex);
    localHostStarMat.uniforms.uHasPhotoMap.value = sunPhotoReady ? 1.0 : 0.0;
    const localHostStarMesh = new THREE.Mesh(localHostStarGeo, localHostStarMat);
    localSystemGroup.add(localHostStarMesh);

    const localHostCoronaShellMat = createStarCoronaShellMaterial('#fb923c');
    const localHostCoronaShell = new THREE.Mesh(localHostStarGeo, localHostCoronaShellMat);
    localHostCoronaShell.scale.setScalar(1.14);
    localSystemGroup.add(localHostCoronaShell);

    const localCoronaMat = new THREE.SpriteMaterial({
      map: coreTexture,
      color: '#fde047',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const localCorona = new THREE.Sprite(localCoronaMat);
    localCorona.scale.set(3.8, 3.8, 1);
    localSystemGroup.add(localCorona);

    const localHostFlareMat = new THREE.SpriteMaterial({
      map: localStarFlareTex,
      color: '#fff4d6',
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const localHostFlare = new THREE.Sprite(localHostFlareMat);
    localHostFlare.scale.set(7.2, 7.2, 1);
    localSystemGroup.add(localHostFlare);

    // Optional Binary Companion Star (for Alpha Centauri, Kepler-16 "Tatooine", Sirius, etc.)
    const localCompanionStarMat = createAnimatedStarMaterial(3600, '#fb923c', solarPhotoTex);
    localCompanionStarMat.uniforms.uHasPhotoMap.value = sunPhotoReady ? 1.0 : 0.0;
    const localCompanionStarMesh = new THREE.Mesh(localHostStarGeo, localCompanionStarMat);
    localCompanionStarMesh.visible = false;
    localSystemGroup.add(localCompanionStarMesh);

    if (!sunPhotoReady) {
      void loadRealSpaceTextureAsync(
        '/textures/space/sun_2k.jpg',
        THREE.SRGBColorSpace,
        maxAnisotropy,
        85,
      )
        .then((tex) => {
          if (disposed) return;
          localHostStarMat.uniforms.uPhotoMap.value = tex;
          localHostStarMat.uniforms.uHasPhotoMap.value = 1.0;
          localCompanionStarMat.uniforms.uPhotoMap.value = tex;
          localCompanionStarMat.uniforms.uHasPhotoMap.value = 1.0;
        })
        .catch(() => {});
    }

    const localCompanionCoronaShellMat = createStarCoronaShellMaterial('#fb923c');
    const localCompanionCoronaShell = new THREE.Mesh(
      localHostStarGeo,
      localCompanionCoronaShellMat,
    );
    localCompanionCoronaShell.visible = false;
    localSystemGroup.add(localCompanionCoronaShell);

    const localCompanionCoronaMat = new THREE.SpriteMaterial({
      map: coreTexture,
      color: '#fb923c',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const localCompanionCorona = new THREE.Sprite(localCompanionCoronaMat);
    localCompanionCorona.visible = false;
    localSystemGroup.add(localCompanionCorona);

    const localPlanetSphereGeo = new THREE.SphereGeometry(
      1,
      isSoftwareGl ? 20 : 38,
      isSoftwareGl ? 16 : 28,
    );
    const localOrbitMat = new THREE.LineBasicMaterial({
      color: '#94a3b8',
      transparent: true,
      opacity: 0.22,
    });

    const getLocalExoStyle = (
      sys: FeaturedStarSystem,
      spec: FeaturedStarSystem['planets'][number],
    ): {
      exoStyle?: 'lava' | 'hot_jupiter' | 'habitable' | 'rocky' | 'ice';
      exoTempK: number;
    } => {
      const detail = computeExoplanetDetail(sys, spec);
      const isGiant =
        spec.textureKind === 'jupiter' ||
        spec.textureKind === 'saturn' ||
        spec.textureKind === 'uranus' ||
        spec.textureKind === 'neptune' ||
        detail.radiusEarth >= 3.2;
      if (sys.isSun) {
        return {exoStyle: undefined, exoTempK: detail.surfaceTempK};
      }
      const exoStyle: 'lava' | 'hot_jupiter' | 'habitable' | 'rocky' | 'ice' =
        !isGiant && !spec.earthLike && detail.surfaceTempK >= 780
          ? 'lava'
          : spec.earthLike && spec.habitableZone
            ? 'habitable'
            : spec.textureKind === 'ice' || spec.textureKind === 'europa'
              ? 'ice'
              : isGiant && detail.surfaceTempK >= 850
                ? 'hot_jupiter'
                : 'rocky';
      return {exoStyle, exoTempK: detail.surfaceTempK};
    };

    const getLocalPlanetMapSpec = (
      systemId: string,
      spec: FeaturedStarSystem['planets'][number],
      sysObj?: FeaturedStarSystem,
    ) => {
      const w = 512;
      const h = 256;
      const sys = sysObj ?? FEATURED_STAR_SYSTEMS.find((s) => s.id === systemId);
      const {exoStyle, exoTempK} = sys
        ? getLocalExoStyle(sys, spec)
        : {exoStyle: undefined, exoTempK: 288};
      const key = `mw-p:${w}x${h}:${systemId}:${spec.name}:${spec.textureKind}:${spec.color}:${exoStyle ?? ''}`;
      return {
        key,
        exoStyle,
        options: {
          kind: spec.textureKind,
          baseColorHex: spec.color,
          seedKey: `${systemId}-${spec.name}`,
          habitableZone: spec.habitableZone,
          earthLike: spec.earthLike,
          exoStyle,
          hostStarTempK: sys?.tempK ?? 5778,
          exoTempK,
          width: w,
          height: h,
          maxAnisotropy,
        },
      };
    };

    disposables.push(
      localStarFlareTex,
      localHostStarGeo,
      localHostStarMat,
      localHostCoronaShellMat,
      localCoronaMat,
      localHostFlareMat,
      localCompanionStarMat,
      localCompanionCoronaShellMat,
      localCompanionCoronaMat,
      localPlanetSphereGeo,
      localOrbitMat,
    );

    const localHostHitMesh = new THREE.Mesh(hitGeo, hitMat);
    localHostHitMesh.scale.setScalar(0.28);
    localHostHitMesh.userData.localRole = 'host_star';
    localHostStarMesh.add(localHostHitMesh);

    const localCompanionHitMesh = new THREE.Mesh(hitGeo, hitMat);
    localCompanionHitMesh.scale.setScalar(0.28);
    localCompanionHitMesh.userData.localRole = 'companion_star';
    localCompanionStarMesh.add(localCompanionHitMesh);

    const localPlanetHitGeo = new THREE.SphereGeometry(1, 10, 10);
    const localAsteroidGeo = createJaggedRockGeometry(2468, 1);
    disposables.push(localPlanetHitGeo, localAsteroidGeo);

    const LOCAL_KEPLER_REF_R = 6.5; // Earth-analog reference radius (60s per full orbit at 1x)
    const LOCAL_OMEGA_AT_1X = (Math.PI * 2) / 60;
    const MAX_LOCAL_PLANETS = 8;
    const localPlanetSlots: Array<{
      orbitLine: THREE.Line;
      mesh: THREE.Mesh;
      hitMesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      cloudMesh: THREE.Mesh;
      cloudMat: THREE.MeshStandardMaterial;
      atmoMesh: THREE.Mesh;
      atmoMat: THREE.ShaderMaterial;
      earthNightUniforms: {
        uCityLightsMap: {value: THREE.Texture};
        uStarWorldPos: {value: THREE.Vector3};
        uSecondaryStarWorldPos: {value: THREE.Vector3};
        uHasSecondaryStar: {value: number};
        uCityLightsEnabled: {value: number};
      };
      ringRadialMesh: THREE.Mesh | null;
      ringRadialCleanup: (() => void) | null;
      ringKey: string;
      orbitR: number;
      omega: number;
      angle: number;
      isLavaWorld: boolean;
      isSolarEarth: boolean;
      mapsLoaded: boolean;
      active: boolean;
    }> = [];

    const MAX_LOCAL_MOONS = 4;
    const localMoonSlots: Array<{
      orbitLine: THREE.Line;
      mesh: THREE.Mesh;
      hitMesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      config: LocalMoonConfig | null;
      angle: number;
      mapsLoaded: boolean;
      active: boolean;
    }> = [];

    const MAX_LOCAL_ASTEROIDS = 14;
    const localAsteroidSlots: Array<{
      mesh: THREE.Mesh;
      hitMesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      config: LocalAsteroidConfig | null;
      angle: number;
      mapsLoaded: boolean;
      active: boolean;
    }> = [];

    const localPointLight = new THREE.PointLight('#fffbeb', 3.6, 140, 0.12);
    const localCompanionPointLight = new THREE.PointLight('#fb923c', 0, 120, 0.14);
    localSystemGroup.add(localPointLight, localCompanionPointLight);

    for (let p = 0; p < MAX_LOCAL_PLANETS; p++) {
      const segs = 96;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
      }
      const oGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const orbitLine = new THREE.Line(oGeo, localOrbitMat);
      localSystemGroup.add(orbitLine);

      const pMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.85,
        metalness: 0.03,
        envMapIntensity: 0.02,
      });
      const earthNightUniforms = {
        uCityLightsMap: {value: earthNightTex},
        uStarWorldPos: {value: new THREE.Vector3(0, 0, 0)},
        uSecondaryStarWorldPos: {value: new THREE.Vector3(0, 0, 0)},
        uHasSecondaryStar: {value: 0.0},
        uCityLightsEnabled: {value: 0.0},
      };
      pMat.customProgramCacheKey = () => 'mw-earth-city-lights-v1';
      pMat.onBeforeCompile = (shader) => {
        shader.uniforms.uCityLightsMap = earthNightUniforms.uCityLightsMap;
        shader.uniforms.uStarWorldPos = earthNightUniforms.uStarWorldPos;
        shader.uniforms.uSecondaryStarWorldPos = earthNightUniforms.uSecondaryStarWorldPos;
        shader.uniforms.uHasSecondaryStar = earthNightUniforms.uHasSecondaryStar;
        shader.uniforms.uCityLightsEnabled = earthNightUniforms.uCityLightsEnabled;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vMwWorldPos;
            varying vec3 vMwWorldNormal;
            varying vec2 vMwCityUv;`,
          )
          .replace(
            '#include <project_vertex>',
            `#include <project_vertex>
            vMwWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
            vMwWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
            vMwCityUv = uv;`,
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
            varying vec3 vMwWorldPos;
            varying vec3 vMwWorldNormal;
            varying vec2 vMwCityUv;`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            if (uCityLightsEnabled > 0.5) {
              vec3 earthN = normalize(vMwWorldNormal);
              vec3 earthL1 = normalize(uStarWorldPos - vMwWorldPos);
              float earthNdl = dot(earthN, earthL1);
              if (uHasSecondaryStar > 0.5) {
                vec3 earthL2 = normalize(uSecondaryStarWorldPos - vMwWorldPos);
                earthNdl = max(earthNdl, dot(earthN, earthL2));
              }
              float nightMask = smoothstep(0.05, -0.15, earthNdl);
              vec3 citySample = texture2D(uCityLightsMap, vMwCityUv, -0.45).rgb;
              vec3 cleanCity = max(citySample - vec3(0.004), vec3(0.0));
              vec3 cityGlow = pow(cleanCity, vec3(0.88)) * 1.45;
              totalEmissiveRadiance += cityGlow * nightMask * uCityLightsEnabled;
            }`,
          );
      };

      const mesh = new THREE.Mesh(localPlanetSphereGeo, pMat);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      localSystemGroup.add(mesh);

      const pHitMesh = new THREE.Mesh(localPlanetHitGeo, hitMat);
      pHitMesh.userData.localPlanetIdx = p;
      mesh.add(pHitMesh);

      const cloudMat = new THREE.MeshStandardMaterial({
        map: localEarthCloudTex,
        transparent: true,
        opacity: 0.84,
        roughness: 0.9,
        metalness: 0.0,
        depthWrite: false,
      });
      const cloudMesh = new THREE.Mesh(localPlanetSphereGeo, cloudMat);
      cloudMesh.scale.setScalar(1.018);
      cloudMesh.visible = false;
      mesh.add(cloudMesh);

      const atmoMat = createFresnelAtmosphereMaterial('#4ea8ff', 1.0, 3.5);
      const atmoMesh = new THREE.Mesh(localPlanetSphereGeo, atmoMat);
      atmoMesh.scale.setScalar(1.052);
      atmoMesh.visible = false;
      mesh.add(atmoMesh);

      disposables.push(oGeo, pMat, cloudMat, atmoMat);
      localPlanetSlots.push({
        orbitLine,
        mesh,
        hitMesh: pHitMesh,
        mat: pMat,
        cloudMesh,
        cloudMat,
        atmoMesh,
        atmoMat,
        earthNightUniforms,
        ringRadialMesh: null,
        ringRadialCleanup: null,
        ringKey: '',
        orbitR: 4 + p * 2.5,
        omega: LOCAL_OMEGA_AT_1X,
        angle: p * 1.37,
        isLavaWorld: false,
        isSolarEarth: false,
        mapsLoaded: false,
        active: false,
      });
    }

    for (let m = 0; m < MAX_LOCAL_MOONS; m++) {
      const mPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 64; k++) {
        const a = (k / 64) * Math.PI * 2;
        mPts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
      }
      const mOrbitGeo = new THREE.BufferGeometry().setFromPoints(mPts);
      const mOrbitLine = new THREE.Line(mOrbitGeo, localOrbitMat);
      mOrbitLine.visible = false;
      localSystemGroup.add(mOrbitLine);

      const mMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.015,
      });
      const mMesh = new THREE.Mesh(localPlanetSphereGeo, mMat);
      mMesh.castShadow = !isSoftwareGl;
      mMesh.receiveShadow = !isSoftwareGl;
      mMesh.visible = false;
      localSystemGroup.add(mMesh);

      const mHitMesh = new THREE.Mesh(localPlanetHitGeo, hitMat);
      mHitMesh.userData.localMoonIdx = m;
      mHitMesh.scale.setScalar(3.4);
      mMesh.add(mHitMesh);

      disposables.push(mOrbitGeo, mMat);
      localMoonSlots.push({
        orbitLine: mOrbitLine,
        mesh: mMesh,
        hitMesh: mHitMesh,
        mat: mMat,
        config: null,
        angle: m * 1.7,
        mapsLoaded: false,
        active: false,
      });
    }

    for (let a = 0; a < MAX_LOCAL_ASTEROIDS; a++) {
      const aMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.015,
      });
      const aMesh = new THREE.Mesh(localAsteroidGeo, aMat);
      aMesh.visible = false;
      localSystemGroup.add(aMesh);

      const aHitMesh = new THREE.Mesh(localPlanetHitGeo, hitMat);
      aHitMesh.userData.localAsteroidIdx = a;
      aHitMesh.scale.setScalar(4.4);
      aMesh.add(aHitMesh);

      disposables.push(aMat);
      localAsteroidSlots.push({
        mesh: aMesh,
        hitMesh: aHitMesh,
        mat: aMat,
        config: null,
        angle: a * 0.45,
        mapsLoaded: false,
        active: false,
      });
    }

    const getLocalGenericMapSpec = (
      kind: PlanetTextureKind,
      colorHex: string,
      seedKey: string,
    ) => {
      const w = 384;
      const h = 192;
      const key = `mw-aux:${w}x${h}:${kind}:${colorHex}:${seedKey}`;
      return {
        key,
        options: {
          kind,
          baseColorHex: colorHex,
          seedKey,
          width: w,
          height: h,
          maxAnisotropy,
        },
      };
    };

    type PendingLocalBuildTask =
      | {token: number; priority: number; kind: 'planet'; starIdx: number; slotIdx: number}
      | {
          token: number;
          priority: number;
          kind: 'ring';
          starIdx: number;
          slotIdx: number;
          desiredKey: string;
        }
      | {token: number; priority: number; kind: 'moon'; slotIdx: number; config: LocalMoonConfig}
      | {
          token: number;
          priority: number;
          kind: 'asteroid';
          slotIdx: number;
          config: LocalAsteroidConfig;
        };

    const pendingLocalBuilds: PendingLocalBuildTask[] = [];
    let localBuildToken = 0;
    const inflightHydrations = new Set<string>();
    const MAX_CONCURRENT_HYDRATIONS = 2;

    // Background idle pre-warm queue for popular star systems so first click is instant
    const prewarmQueue: Array<{starIdx: number; planetIdx: number}> = [];
    FEATURED_STAR_SYSTEMS.forEach((sys, sIdx) => {
      if (sys.isPriorityExoplanet || sys.isSun) {
        sys.planets.forEach((_, pIdx) => {
          prewarmQueue.push({starIdx: sIdx, planetIdx: pIdx});
        });
      }
    });
    let prewarmCursor = 0;

    let activeLocalStarIdx: number | null = null;
    let activeLocalMoons: LocalMoonConfig[] = [];
    let activeLocalAsteroids: LocalAsteroidConfig[] = [];
    let binaryOrbitAngle = 0.6;
    const hdrStarColor = new THREE.Color();

    const applyStarShaderColors = (
      mat: THREE.ShaderMaterial,
      tempK: number,
      baseHex: string,
    ) => {
      const isRed = tempK < 3950;
      const isBlue = tempK > 9500;
      mat.uniforms.uCoolColor.value.set(
        isBlue ? '#3b82f6' : isRed ? '#7c1d08' : '#b83b0a',
      );
      mat.uniforms.uMidColor.value.set(
        isBlue ? '#93c5fd' : isRed ? '#ea580c' : baseHex,
      );
      mat.uniforms.uHotColor.value.set(
        isBlue ? '#f8fafc' : isRed ? '#fed7aa' : '#fff7d6',
      );
    };

    const syncMwLoadingIndicator = () => {
      if (disposed) return;
      const sel = selectedLocalBodyRef.current;
      if (!sel || sel.kind === 'sgrA') {
        setMwLoadingTextureName((prev) => (prev === null ? prev : null));
        return;
      }
      if (sel.kind === 'planet') {
        const slot = localPlanetSlots[sel.planetIdx];
        if (slot?.active && !slot.mapsLoaded) {
          setMwLoadingTextureName((prev) =>
            prev === sel.spec.name ? prev : sel.spec.name,
          );
          return;
        }
      } else if (sel.kind === 'moon') {
        const mSlot = localMoonSlots[sel.moonIdx];
        if (mSlot?.active && !mSlot.mapsLoaded) {
          setMwLoadingTextureName((prev) =>
            prev === sel.moon.name ? prev : sel.moon.name,
          );
          return;
        }
      } else if (sel.kind === 'asteroid') {
        const aSlot = localAsteroidSlots[sel.astIdx];
        if (aSlot?.active && !aSlot.mapsLoaded) {
          setMwLoadingTextureName((prev) =>
            prev === sel.asteroid.name ? prev : sel.asteroid.name,
          );
          return;
        }
      }
      setMwLoadingTextureName((prev) => (prev === null ? prev : null));
    };

    const applyPlanetMapsToSlot = (
      slot: (typeof localPlanetSlots)[number],
      maps: PlanetSurfaceMaps,
    ) => {
      slot.mat.map = maps.map;
      slot.mat.normalMap = null;
      slot.mat.bumpMap = maps.bumpMap;
      slot.mat.bumpScale = maps.bumpScale;
      slot.mat.roughnessMap = maps.roughnessMap;
      slot.mat.roughness = maps.roughness;
      slot.mat.metalness = maps.metalness;
      slot.mat.color.set('#ffffff');
      if (slot.isLavaWorld) {
        slot.mat.emissive.set('#ff6a1a');
        slot.mat.emissiveMap = maps.map;
        slot.mat.emissiveIntensity = 0.36;
      } else {
        slot.mat.emissive.set('#000000');
        slot.mat.emissiveMap = null;
        slot.mat.emissiveIntensity = 0;
      }
      slot.mat.needsUpdate = true;
      slot.mapsLoaded = true;
    };

    const applyRealBundleToLocalSlot = (
      slot: (typeof localPlanetSlots)[number],
      bundle: RealBodyTextureBundle,
      isSolarEarth: boolean,
    ) => {
      slot.mat.map = bundle.map;
      slot.mat.normalMap = bundle.normalMap;
      if (bundle.normalMap) {
        slot.mat.normalScale.set(0.85, 0.85);
      }
      slot.mat.bumpMap = bundle.bumpMap;
      slot.mat.bumpScale = bundle.config.bumpScale;
      slot.mat.roughnessMap = bundle.roughnessMap;
      slot.mat.roughness = bundle.config.roughness;
      slot.mat.metalness = bundle.config.metalness;
      slot.mat.color.set('#ffffff');
      slot.mat.emissive.set('#000000');
      slot.mat.emissiveMap = null;
      slot.mat.emissiveIntensity = 0;
      slot.mat.needsUpdate = true;

      if (bundle.cloudMap) {
        slot.cloudMat.map = bundle.cloudMap;
        slot.cloudMat.opacity = bundle.config.cloudOpacity ?? 0.82;
        slot.cloudMat.alphaTest = bundle.config.cloudUrl?.endsWith('.png') ? 0.005 : 0;
        slot.cloudMat.needsUpdate = true;
        slot.cloudMesh.visible = true;
      } else {
        slot.cloudMesh.visible = false;
      }

      if (isSolarEarth && bundle.earthNightMap) {
        slot.earthNightUniforms.uCityLightsMap.value = bundle.earthNightMap;
        slot.earthNightUniforms.uCityLightsEnabled.value = 1.0;
      } else {
        slot.earthNightUniforms.uCityLightsEnabled.value = 0.0;
      }

      if (slot.ringRadialMesh && bundle.ringAlphaMap) {
        const rm = slot.ringRadialMesh.material as THREE.MeshStandardMaterial;
        rm.map = bundle.ringAlphaMap;
        rm.needsUpdate = true;
      }
      slot.mapsLoaded = true;
    };

    const triggerRealLocalBundleHydration = (
      starIdx: number,
      slotIdx: number,
      specName: string,
      isSolarEarth: boolean,
      token: number,
      priority: number,
    ) => {
      const imm = getImmediateReadyRealBodyBundle(specName);
      if (imm) {
        const slot = localPlanetSlots[slotIdx];
        if (slot?.active && token === localBuildToken && activeLocalStarIdx === starIdx) {
          applyRealBundleToLocalSlot(slot, imm, isSolarEarth);
        }
        syncMwLoadingIndicator();
        return;
      }
      void loadRealBodyTextureBundleAsync(specName, maxAnisotropy, priority)
        .then((bundle) => {
          if (
            disposed ||
            !bundle ||
            token !== localBuildToken ||
            activeLocalStarIdx !== starIdx
          ) {
            return;
          }
          const slot = localPlanetSlots[slotIdx];
          if (slot?.active) {
            applyRealBundleToLocalSlot(slot, bundle, isSolarEarth);
          }
          syncMwLoadingIndicator();
        })
        .catch(() => {});
    };

    const applyAuxMapsToMat = (
      mat: THREE.MeshStandardMaterial,
      maps: PlanetSurfaceMaps,
    ) => {
      mat.map = maps.map;
      mat.bumpMap = maps.bumpMap;
      mat.bumpScale = maps.bumpScale;
      mat.roughnessMap = maps.roughnessMap;
      mat.roughness = maps.roughness;
      mat.metalness = maps.metalness;
      mat.color.set('#ffffff');
      mat.emissive.set('#000000');
      mat.emissiveMap = null;
      mat.emissiveIntensity = 0;
      mat.needsUpdate = true;
    };

    const triggerPlanetHydration = (
      starIdx: number,
      slotIdx: number,
      sys: FeaturedStarSystem,
      spec: StarSystemPlanetSpec,
      token: number,
      forceImmediatePriority = false,
    ): boolean => {
      if (sys.isSun && getRealSolarSystemBodyConfig(spec.name)) {
        const isSolarEarth = spec.name === 'Bumi';
        const prio = forceImmediatePriority
          ? 1000
          : isSolarEarth
            ? 95
            : spec.name === 'Mars'
              ? 68
              : spec.name === 'Jupiter'
                ? 60
                : spec.name === 'Saturnus'
                  ? 52
                  : spec.name === 'Venus'
                    ? 38
                    : 32;
        triggerRealLocalBundleHydration(
          starIdx,
          slotIdx,
          spec.name,
          isSolarEarth,
          token,
          prio,
        );
        return true;
      }
      const {key, options} = getLocalPlanetMapSpec(sys.id, spec, sys);
      const cached = getImmediateCachedPlanetSurfaceMaps(key);
      if (cached) {
        const slot = localPlanetSlots[slotIdx];
        if (slot?.active && token === localBuildToken && activeLocalStarIdx === starIdx) {
          applyPlanetMapsToSlot(slot, cached);
        }
        syncMwLoadingIndicator();
        return true;
      }
      if (inflightHydrations.has(key)) {
        return false;
      }
      if (!forceImmediatePriority && inflightHydrations.size >= MAX_CONCURRENT_HYDRATIONS) {
        return false;
      }
      inflightHydrations.add(key);
      void getOrHydratePlanetSurfaceMapsAsync(options, key)
        .then((maps) => {
          inflightHydrations.delete(key);
          if (disposed || token !== localBuildToken || activeLocalStarIdx !== starIdx) {
            return;
          }
          const slot = localPlanetSlots[slotIdx];
          if (slot?.active) {
            applyPlanetMapsToSlot(slot, maps);
          }
          syncMwLoadingIndicator();
        })
        .catch(() => {
          inflightHydrations.delete(key);
        });
      return true;
    };

    const triggerAuxHydration = (
      kindLabel: 'moon' | 'asteroid',
      slotIdx: number,
      kind: PlanetTextureKind,
      colorHex: string,
      seedKey: string,
      token: number,
      forceImmediatePriority = false,
    ): boolean => {
      const {key, options} = getLocalGenericMapSpec(kind, colorHex, seedKey);
      const cached = getImmediateCachedPlanetSurfaceMaps(key);
      if (cached) {
        if (kindLabel === 'moon') {
          const mSlot = localMoonSlots[slotIdx];
          if (mSlot?.active && mSlot.config?.id === seedKey && token === localBuildToken) {
            applyAuxMapsToMat(mSlot.mat, cached);
            mSlot.mapsLoaded = true;
          }
        } else {
          const aSlot = localAsteroidSlots[slotIdx];
          if (aSlot?.active && aSlot.config?.id === seedKey && token === localBuildToken) {
            applyAuxMapsToMat(aSlot.mat, cached);
            aSlot.mapsLoaded = true;
          }
        }
        syncMwLoadingIndicator();
        return true;
      }
      if (
        inflightHydrations.has(key) ||
        (!forceImmediatePriority && inflightHydrations.size >= MAX_CONCURRENT_HYDRATIONS)
      ) {
        return false;
      }
      inflightHydrations.add(key);
      void getOrHydratePlanetSurfaceMapsAsync(options, key)
        .then((maps) => {
          inflightHydrations.delete(key);
          if (disposed || token !== localBuildToken) return;
          if (kindLabel === 'moon') {
            const mSlot = localMoonSlots[slotIdx];
            if (mSlot?.active && mSlot.config?.id === seedKey) {
              applyAuxMapsToMat(mSlot.mat, maps);
              mSlot.mapsLoaded = true;
            }
          } else {
            const aSlot = localAsteroidSlots[slotIdx];
            if (aSlot?.active && aSlot.config?.id === seedKey) {
              applyAuxMapsToMat(aSlot.mat, maps);
              aSlot.mapsLoaded = true;
            }
          }
          syncMwLoadingIndicator();
        })
        .catch(() => {
          inflightHydrations.delete(key);
        });
      return true;
    };

    const configureLocalSystemForStar = (
      idx: number | null,
      priorityPlanetIdx?: number,
    ) => {
      if (idx === activeLocalStarIdx) {
        if (priorityPlanetIdx !== undefined && idx !== null) {
          const sys = FEATURED_STAR_SYSTEMS[idx];
          const slot = localPlanetSlots[priorityPlanetIdx];
          const spec = sys?.planets[priorityPlanetIdx];
          if (sys && slot && spec && !slot.mapsLoaded) {
            triggerPlanetHydration(idx, priorityPlanetIdx, sys, spec, localBuildToken, true);
          }
        }
        return;
      }

      activeLocalStarIdx = idx;
      localBuildToken++;
      pendingLocalBuilds.length = 0;

      if (idx === null) {
        localSystemGroup.visible = false;
        activeLocalMoons = [];
        activeLocalAsteroids = [];
        return;
      }

      const token = localBuildToken;
      const sys = FEATURED_STAR_SYSTEMS[idx];
      localSystemGroup.visible = true;
      applyStarShaderColors(localHostStarMat, sys.tempK, sys.color);
      localHostCoronaShellMat.uniforms.uColor.value.set(sys.color);
      localCoronaMat.color.set(sys.color);
      localHostFlareMat.color.set(sys.color).lerp(hdrStarColor.set('#ffffff'), 0.45);
      const spectralLightColor =
        sys.tempK < 3600
          ? '#ff6e48'
          : sys.tempK < 4200
            ? '#ff935c'
            : sys.tempK < 5300
              ? '#ffc382'
              : sys.tempK < 6600
                ? '#fff7e8'
                : '#c4deff';
      localPointLight.color.set(spectralLightColor);

      const hostScale = sys.starScale ?? 1.0;
      localHostStarMesh.scale.setScalar(hostScale);
      localHostCoronaShell.scale.setScalar(hostScale * 1.14);
      localCorona.scale.set(3.8 * hostScale, 3.8 * hostScale, 1);
      localHostFlare.scale.set(7.4 * hostScale, 7.4 * hostScale, 1);

      if (sys.binaryStar) {
        localCompanionStarMesh.visible = true;
        localCompanionCoronaShell.visible = true;
        localCompanionCorona.visible = true;
        applyStarShaderColors(localCompanionStarMat, 3600, sys.binaryStar.color);
        localCompanionCoronaShellMat.uniforms.uColor.value.set(sys.binaryStar.color);
        localCompanionCoronaMat.color.set(sys.binaryStar.color);
        localCompanionPointLight.color.set(sys.binaryStar.color);
        localCompanionPointLight.intensity = 2.4;
        const compScale = sys.binaryStar.size / 0.62;
        localCompanionStarMesh.scale.setScalar(compScale);
        localCompanionCoronaShell.scale.setScalar(compScale * 1.14);
        localCompanionCorona.scale.set(3.2 * compScale, 3.2 * compScale, 1);
      } else {
        localCompanionStarMesh.visible = false;
        localCompanionCoronaShell.visible = false;
        localCompanionCorona.visible = false;
        localCompanionPointLight.intensity = 0;
        localHostStarMesh.position.set(0, 0, 0);
        localHostCoronaShell.position.set(0, 0, 0);
        localCorona.position.set(0, 0, 0);
        localHostFlare.position.set(0, 0, 0);
        localPointLight.position.set(0, 0, 0);
      }

      localPlanetSlots.forEach((slot, sIdx) => {
        const spec = sys.planets[sIdx];
        if (!spec) {
          slot.active = false;
          slot.orbitLine.visible = false;
          slot.mesh.visible = false;
          slot.earthNightUniforms.uCityLightsEnabled.value = 0.0;
          if (slot.ringRadialMesh) {
            slot.ringRadialMesh.visible = false;
          }
          return;
        }
        slot.active = true;
        slot.orbitLine.visible = localOrbitLinesRef.current;
        slot.mesh.visible = true;
        slot.orbitR = spec.orbitRadius;
        slot.omega =
          LOCAL_OMEGA_AT_1X *
          Math.pow(LOCAL_KEPLER_REF_R / Math.max(2.0, spec.orbitRadius), 1.5);
        slot.angle = sIdx * 1.37;
        slot.orbitLine.scale.setScalar(spec.orbitRadius);
        slot.mesh.scale.setScalar(spec.size);
        slot.hitMesh.scale.setScalar(Math.max(2.15, 0.56 / Math.max(0.18, spec.size)));

        const isSolarEarth = Boolean(sys.isSun && spec.name === 'Bumi');
        slot.isSolarEarth = isSolarEarth;
        slot.earthNightUniforms.uHasSecondaryStar.value = sys.binaryStar ? 1.0 : 0.0;

        const realCfg = sys.isSun ? getRealSolarSystemBodyConfig(spec.name) : null;
        if (realCfg) {
          slot.isLavaWorld = false;
          const immBundle = getImmediateReadyRealBodyBundle(spec.name);
          if (immBundle) {
            applyRealBundleToLocalSlot(slot, immBundle, isSolarEarth);
          } else {
            slot.mapsLoaded = false;
            slot.mat.map = null;
            slot.mat.normalMap = null;
            slot.mat.bumpMap = null;
            slot.mat.roughnessMap = null;
            slot.mat.roughness = realCfg.roughness;
            slot.mat.metalness = realCfg.metalness;
            slot.mat.color.set(spec.color);
            slot.mat.emissive.set('#000000');
            slot.mat.emissiveMap = null;
            slot.mat.emissiveIntensity = 0;
            slot.mat.needsUpdate = true;
            slot.earthNightUniforms.uCityLightsEnabled.value = 0.0;
            slot.cloudMesh.visible = false;

            const isOuterLazy =
              spec.name === 'Uranus' || spec.name === 'Neptunus';
            if (!isOuterLazy || sIdx === priorityPlanetIdx) {
              const prio =
                sIdx === priorityPlanetIdx
                  ? 1000
                  : isSolarEarth
                    ? 95
                    : spec.name === 'Mars'
                      ? 68
                      : spec.name === 'Jupiter'
                        ? 60
                        : spec.name === 'Saturnus'
                          ? 52
                          : spec.name === 'Venus'
                            ? 38
                            : 32;
              triggerRealLocalBundleHydration(
                idx,
                sIdx,
                spec.name,
                isSolarEarth,
                token,
                prio,
              );
            }
          }
        } else {
          slot.earthNightUniforms.uCityLightsEnabled.value = 0.0;
          const mapSpec = getLocalPlanetMapSpec(sys.id, spec, sys);
          slot.isLavaWorld = mapSpec.exoStyle === 'lava';
          const immediateMaps = getImmediateCachedPlanetSurfaceMaps(mapSpec.key);
          if (immediateMaps) {
            applyPlanetMapsToSlot(slot, immediateMaps);
          } else {
            slot.mapsLoaded = false;
            const pbr = getPlanetMaterialPbrParams(
              spec.textureKind,
              spec.habitableZone,
              spec.earthLike,
            );
            slot.mat.map = null;
            slot.mat.normalMap = null;
            slot.mat.bumpMap = null;
            slot.mat.roughnessMap = null;
            slot.mat.roughness = pbr.roughness;
            slot.mat.metalness = pbr.metalness;
            slot.mat.color.set(spec.color);
            slot.mat.emissive.set('#000000');
            slot.mat.emissiveMap = null;
            slot.mat.emissiveIntensity = 0;
            slot.mat.needsUpdate = true;
            if (sIdx === priorityPlanetIdx) {
              triggerPlanetHydration(idx, sIdx, sys, spec, token, true);
            } else {
              pendingLocalBuilds.push({
                token,
                priority: 1,
                kind: 'planet',
                starIdx: idx,
                slotIdx: sIdx,
              });
            }
          }

          if (spec.earthLike && spec.habitableZone) {
            slot.cloudMat.map = localEarthCloudTex;
            slot.cloudMat.opacity = 0.84;
            slot.cloudMat.alphaTest = 0;
            slot.cloudMat.needsUpdate = true;
            slot.cloudMesh.visible = true;
          } else {
            slot.cloudMesh.visible = false;
          }
        }

        // Fresnel Atmosphere Glow per planet type / habitable zone
        let atmoColor: string | null = null;
        let atmoInt = 0.85;
        let atmoPow = 3.6;
        if (spec.textureKind === 'earth' || spec.earthLike || spec.habitableZone) {
          atmoColor = '#4ea8ff';
          atmoInt = spec.textureKind === 'earth' ? 1.25 : 0.98;
          atmoPow = 3.35;
        } else if (spec.textureKind === 'venus') {
          atmoColor = '#f5d996';
          atmoInt = 0.95;
        } else if (spec.textureKind === 'mars') {
          atmoColor = '#e08962';
          atmoInt = 0.52;
          atmoPow = 4.0;
        } else if (spec.textureKind === 'jupiter') {
          atmoColor = '#e3b384';
          atmoInt = 0.48;
          atmoPow = 4.1;
        } else if (spec.textureKind === 'saturn') {
          atmoColor = '#e6cf9c';
          atmoInt = 0.45;
          atmoPow = 4.1;
        } else if (spec.textureKind === 'uranus') {
          atmoColor = '#8fe1eb';
          atmoInt = 0.72;
        } else if (spec.textureKind === 'neptune' || spec.textureKind === 'ice') {
          atmoColor = '#528dff';
          atmoInt = 0.78;
        } else if (spec.textureKind === 'titan') {
          atmoColor = '#e0a04f';
          atmoInt = 0.85;
        }

        if (atmoColor) {
          slot.atmoMesh.visible = true;
          slot.atmoMat.uniforms.uColor.value.set(atmoColor);
          slot.atmoMat.uniforms.uIntensity.value = atmoInt;
          slot.atmoMat.uniforms.uPower.value = atmoPow;
          slot.atmoMat.uniforms.uHasSecondaryStar.value = sys.binaryStar ? 1.0 : 0.0;
        } else {
          slot.atmoMesh.visible = false;
        }

        if (spec.hasRings) {
          const desiredKey = `${sys.id}:${spec.name}:${spec.textureKind}`;
          if (slot.ringRadialMesh && slot.ringKey === desiredKey) {
            slot.ringRadialMesh.visible = true;
          } else {
            slot.ringRadialCleanup?.();
            slot.ringRadialCleanup = null;
            slot.ringRadialMesh = null;
            slot.ringKey = '';
            pendingLocalBuilds.push({
              token,
              priority: sIdx === priorityPlanetIdx ? 0 : 2,
              kind: 'ring',
              starIdx: idx,
              slotIdx: sIdx,
              desiredKey,
            });
          }
        } else if (slot.ringRadialMesh) {
          slot.ringRadialMesh.visible = false;
        }
      });

      // Configure orbiting Moons with progressive texture queue (real LRO photo for Moon/Bulan)
      activeLocalMoons = buildLocalMoonsForSystem(sys);
      localMoonSlots.forEach((mSlot, mIdx) => {
        const cfg = activeLocalMoons[mIdx];
        if (!cfg) {
          mSlot.active = false;
          mSlot.config = null;
          mSlot.mesh.visible = false;
          mSlot.orbitLine.visible = false;
          return;
        }
        mSlot.active = true;
        mSlot.config = cfg;
        mSlot.angle = cfg.initialAngle;
        mSlot.mesh.visible = true;
        mSlot.mesh.scale.setScalar(cfg.size);
        mSlot.hitMesh.scale.setScalar(Math.max(3.0, 0.42 / Math.max(0.08, cfg.size)));
        mSlot.orbitLine.visible = localOrbitLinesRef.current;
        mSlot.orbitLine.scale.setScalar(cfg.orbitRadius);
        mSlot.orbitLine.rotation.x = cfg.inclinationRad;

        const realMoonCfg = sys.isSun ? getRealSolarSystemBodyConfig(cfg.name) : null;
        if (realMoonCfg) {
          const immMoonBundle = getImmediateReadyRealBodyBundle(cfg.name);
          if (immMoonBundle) {
            mSlot.mat.map = immMoonBundle.map;
            mSlot.mat.bumpMap = immMoonBundle.bumpMap;
            mSlot.mat.bumpScale = immMoonBundle.config.bumpScale;
            mSlot.mat.roughnessMap = null;
            mSlot.mat.roughness = immMoonBundle.config.roughness;
            mSlot.mat.metalness = immMoonBundle.config.metalness;
            mSlot.mat.color.set('#ffffff');
            mSlot.mat.emissive.set('#000000');
            mSlot.mat.emissiveMap = null;
            mSlot.mat.emissiveIntensity = 0;
            mSlot.mat.needsUpdate = true;
            mSlot.mapsLoaded = true;
          } else {
            mSlot.mapsLoaded = false;
            mSlot.mat.map = null;
            mSlot.mat.bumpMap = null;
            mSlot.mat.roughnessMap = null;
            mSlot.mat.roughness = realMoonCfg.roughness;
            mSlot.mat.metalness = realMoonCfg.metalness;
            mSlot.mat.color.set(cfg.color);
            mSlot.mat.emissive.set('#000000');
            mSlot.mat.emissiveMap = null;
            mSlot.mat.emissiveIntensity = 0;
            mSlot.mat.needsUpdate = true;
            void loadRealBodyTextureBundleAsync(cfg.name, maxAnisotropy, 76)
              .then((bundle) => {
                if (
                  disposed ||
                  !bundle ||
                  token !== localBuildToken ||
                  mSlot.config?.id !== cfg.id
                ) {
                  return;
                }
                mSlot.mat.map = bundle.map;
                mSlot.mat.bumpMap = bundle.bumpMap;
                mSlot.mat.bumpScale = bundle.config.bumpScale;
                mSlot.mat.roughnessMap = null;
                mSlot.mat.roughness = bundle.config.roughness;
                mSlot.mat.metalness = bundle.config.metalness;
                mSlot.mat.color.set('#ffffff');
                mSlot.mat.needsUpdate = true;
                mSlot.mapsLoaded = true;
                syncMwLoadingIndicator();
              })
              .catch(() => {});
          }
        } else {
          const mSpec = getLocalGenericMapSpec(cfg.textureKind, cfg.color, cfg.id);
          const immediateMoon = getImmediateCachedPlanetSurfaceMaps(mSpec.key);
          if (immediateMoon) {
            applyAuxMapsToMat(mSlot.mat, immediateMoon);
            mSlot.mapsLoaded = true;
          } else {
            mSlot.mapsLoaded = false;
            mSlot.mat.map = null;
            mSlot.mat.bumpMap = null;
            mSlot.mat.roughnessMap = null;
            mSlot.mat.roughness = 0.96;
            mSlot.mat.metalness = 0.0;
            mSlot.mat.color.set(cfg.color);
            mSlot.mat.emissive.set('#000000');
            mSlot.mat.emissiveMap = null;
            mSlot.mat.emissiveIntensity = 0;
            mSlot.mat.needsUpdate = true;
            pendingLocalBuilds.push({
              token,
              priority: 3,
              kind: 'moon',
              slotIdx: mIdx,
              config: cfg,
            });
          }
        }
      });

      // Configure clickable Asteroids / Planetesimals with progressive texture queue
      activeLocalAsteroids = buildLocalAsteroidsForSystem(sys);
      localAsteroidSlots.forEach((aSlot, aIdx) => {
        const cfg = activeLocalAsteroids[aIdx];
        if (!cfg) {
          aSlot.active = false;
          aSlot.config = null;
          aSlot.mesh.visible = false;
          return;
        }
        aSlot.active = true;
        aSlot.config = cfg;
        aSlot.angle = cfg.initialAngle;
        aSlot.mesh.visible = true;
        aSlot.mesh.scale.setScalar(cfg.size);
        aSlot.hitMesh.scale.setScalar(Math.max(4.2, 0.36 / Math.max(0.06, cfg.size)));

        const aSpec = getLocalGenericMapSpec(cfg.textureKind, cfg.color, cfg.id);
        const immediateAst = getImmediateCachedPlanetSurfaceMaps(aSpec.key);
        if (immediateAst) {
          applyAuxMapsToMat(aSlot.mat, immediateAst);
          aSlot.mapsLoaded = true;
        } else {
          aSlot.mapsLoaded = false;
          aSlot.mat.map = null;
          aSlot.mat.bumpMap = null;
          aSlot.mat.roughnessMap = null;
          aSlot.mat.roughness = 0.96;
          aSlot.mat.metalness = 0.0;
          aSlot.mat.color.set(cfg.color);
          aSlot.mat.emissive.set('#000000');
          aSlot.mat.emissiveIntensity = 0;
          aSlot.mat.needsUpdate = true;
          pendingLocalBuilds.push({
            token,
            priority: 4,
            kind: 'asteroid',
            slotIdx: aIdx,
            config: cfg,
          });
        }
      });

      pendingLocalBuilds.sort((a, b) => a.priority - b.priority);
    };

    // 7. Real Hubble / JWST Nebulae & Star Cluster Landmarks
    const dynamicLandmarks = GALACTIC_LANDMARKS.filter((lm) => !lm.isStatic);
    const lmNodes: THREE.Group[] = [];

    const addClusterHalo = (parent: THREE.Group) => {
      const cm = new THREE.SpriteMaterial({
        map: coreTexture,
        color: '#fef08a',
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cs = new THREE.Sprite(cm);
      cs.scale.set(36, 36, 1);
      parent.add(cs);
      disposables.push(cm);
    };

    dynamicLandmarks.forEach((lm) => {
      const node = new THREE.Group();
      node.position.set(lm.x, lm.y, lm.z);

      if (lm.id === 'nebula-orion') {
        const b = createRealNebulaLayerBundle({
          imageUrl: '/textures/space/nebula_orion.jpg',
          scale: 52,
          tintHex: '#ffffff',
          baseOpacity: 0.92,
          maxAnisotropy,
        });
        node.add(b.group);
        realNebulaBundles.push(b);
        disposables.push(b);
      } else if (lm.id === 'nebula-carina') {
        const b = createRealNebulaLayerBundle({
          imageUrl: '/textures/space/nebula_carina.jpg',
          scale: 60,
          tintHex: '#ffffff',
          baseOpacity: 0.9,
          maxAnisotropy,
        });
        node.add(b.group);
        realNebulaBundles.push(b);
        disposables.push(b);
      } else if (lm.id === 'nebula-lagoon') {
        const b = createRealNebulaLayerBundle({
          imageUrl: '/textures/space/nebula_lagoon.jpg',
          scale: 48,
          tintHex: '#ffffff',
          baseOpacity: 0.88,
          maxAnisotropy,
        });
        node.add(b.group);
        realNebulaBundles.push(b);
        disposables.push(b);
      } else if (lm.id === 'nebula-eagle') {
        const b = createRealNebulaLayerBundle({
          imageUrl: '/textures/space/nebula_eagle.jpg',
          scale: 50,
          tintHex: '#ffffff',
          baseOpacity: 0.9,
          maxAnisotropy,
        });
        node.add(b.group);
        realNebulaBundles.push(b);
        disposables.push(b);
      } else if (lm.tone === 'cluster') {
        addClusterHalo(node);
      }

      galaxyGroup.add(node);
      lmNodes.push(node);
    });

    const tmpWorldPos = new THREE.Vector3();
    const tmpHostWorldPos = new THREE.Vector3();
    const tmpOffset = new THREE.Vector3();
    const tmpDesiredTarget = new THREE.Vector3();
    const tmpDesiredCam = new THREE.Vector3();
    const tmpCamDelta = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    raycaster.params.Points.threshold = 4.2;
    const tmpNdc = new THREE.Vector2();

    // Smooth camera flight state machine
    let flightMode:
      | 'none'
      | 'focus_star'
      | 'focus_ordinary_star'
      | 'focus_local_body'
      | 'focus_sgr_a'
      | 'focus_landmark'
      | 'orion_then_sun'
      | 'warp_to_solar'
      | 'preset'
      | 'reset' = 'none';
    let flightStarIdx = SUN_INDEX;
    let lockedStarIdx: number | null = null;
    let lockedOrdinaryStarIdx: number | null = null;
    let lockedLandmarkIdx: number | null = null;
    let lockedLocalTarget: {
      kind: 'planet' | 'moon' | 'asteroid';
      idx: number;
    } | null = null;
    let galaxyDriftScale = 1.0;
    let warpTriggered = false;
    let currentViewShiftX = 0;
    let currentViewShiftY = 0;
    let desiredMinDistance = 4.5;
    let navTargetName = '';
    let navTargetCategory = '';
    let navHasActiveTarget = false;
    let navLastSyncedKey = '';
    let navCancelTimer: number | null = null;
    const prevLockedStarPos = new THREE.Vector3();
    const prevLockedOrdPos = new THREE.Vector3();
    const prevLockedLandmarkPos = new THREE.Vector3();
    const prevLockedLocalPos = new THREE.Vector3();
    const tmpLocalBodyWorldPos = new THREE.Vector3();
    const targetPresetCam = new THREE.Vector3(0, 128, 454);
    const targetPresetTarget = new THREE.Vector3(0, -28, 0);

    const syncNavFeedback = (status: NavTransitionStatus | null) => {
      if (navCancelTimer !== null) {
        window.clearTimeout(navCancelTimer);
        navCancelTimer = null;
      }
      const next: GalaxyNavigationFeedback | null =
        status && navTargetName
          ? {
              targetName: navTargetName,
              targetCategory: navTargetCategory,
              status,
              hasActiveTarget: navHasActiveTarget,
            }
          : null;
      const nextKey = next
        ? `${next.targetName}|${next.targetCategory}|${next.status}|${next.hasActiveTarget ? '1' : '0'}`
        : '';
      if (nextKey !== navLastSyncedKey) {
        navLastSyncedKey = nextKey;
        labelContextDirtyRef.current = true;
        startTransition(() => {
          if (!disposed) {
            setNavFeedback(next);
          }
        });
      }
      if (status === 'cancelled') {
        navCancelTimer = window.setTimeout(() => {
          navCancelTimer = null;
          if (disposed || navHasActiveTarget || flightMode !== 'none') return;
          navTargetName = '';
          navTargetCategory = '';
          syncNavFeedback(null);
        }, 1800);
      }
    };

    const beginFlight = (
      targetMinDist: number,
      targetName: string,
      targetCategory: string,
      hasActiveTarget: boolean,
    ) => {
      desiredMinDistance = targetMinDist;
      const currentOrbitDist = camera.position.distanceTo(controls.target);
      controls.minDistance = Math.min(
        targetMinDist,
        Math.max(0.16, currentOrbitDist * 0.92),
      );
      navTargetName = targetName;
      navTargetCategory = targetCategory;
      navHasActiveTarget = hasActiveTarget;
      syncNavFeedback('flying');
    };

    const finalizeFlightArrival = () => {
      flightMode = 'none';
      const currentOrbitDist = camera.position.distanceTo(controls.target);
      controls.minDistance = Math.min(
        desiredMinDistance,
        Math.max(0.16, currentOrbitDist * 0.96),
      );
      if (navHasActiveTarget) {
        syncNavFeedback('focused');
      } else {
        navTargetName = '';
        navTargetCategory = '';
        syncNavFeedback(null);
      }
    };

    const setPresetCoordinates = (preset: GalaxyCameraPreset, out: THREE.Vector3) => {
      if (preset === 'face-on') {
        out.set(0, 520, 18);
      } else if (preset === 'edge-on') {
        out.set(0, 24, 490);
      } else {
        out.set(0, 128, 454);
      }
    };

    const setPresetTarget = (preset: GalaxyCameraPreset, out: THREE.Vector3) => {
      if (preset === 'elevated') {
        out.set(0, -28, 0);
      } else {
        out.set(0, 0, 0);
      }
    };

    const getMwPanelInsets = (
      cw: number,
      ch: number,
    ): {leftPx: number; rightPx: number; bottomPx: number} => {
      if (
        !hudVisibleRef.current ||
        warpingToSolarRef.current ||
        flightMode === 'warp_to_solar'
      ) {
        return {leftPx: 0, rightPx: 0, bottomPx: 0};
      }
      const leftPx =
        !isMobileUiRef.current && leftPanelOpenRef.current ? 316 : 0;
      const inspectorOpen =
        hasInspectorOpenRef.current && !mwInspectorCollapsedRef.current;
      if (!inspectorOpen) {
        return {leftPx, rightPx: 0, bottomPx: 0};
      }
      if (isMobileUiRef.current) {
        if (isMobileLandscapeRef.current) {
          return {
            leftPx: 0,
            rightPx: Math.min(cw * 0.42, 320) + 12,
            bottomPx: 0,
          };
        }
        return {
          leftPx: 0,
          rightPx: 0,
          bottomPx: Math.min(ch * 0.42, 340) + 8,
        };
      }
      return {
        leftPx,
        rightPx: cw >= 640 ? 372 : 312,
        bottomPx: 0,
      };
    };

    const computeMwStandOff = (worldRadius: number) => {
      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      const insets = getMwPanelInsets(cw, ch);
      const openW = Math.max(48, cw - insets.leftPx - insets.rightPx);
      const openH = Math.max(48, ch - insets.bottomPx);
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(52 * 0.5));
      const desiredHalfPx = Math.max(18, Math.min(openW * 0.36, openH * 0.28));
      return (Math.max(0.08, worldRadius) * (ch * 0.5)) / (desiredHalfPx * tanHalfFov);
    };

    const getOrdinaryStarWorldPos = (starIdx: number, out: THREE.Vector3) => {
      const k = starIdx * 3;
      out.set(starPos64[k], starPos64[k + 1], starPos64[k + 2]);
      out.applyMatrix4(galaxyGroup.matrixWorld);
    };

    const getLockedLocalTargetWorldPos = (out: THREE.Vector3): boolean => {
      if (!lockedLocalTarget) return false;
      if (lockedLocalTarget.kind === 'planet') {
        const slot = localPlanetSlots[lockedLocalTarget.idx];
        if (!slot?.active) return false;
        slot.mesh.getWorldPosition(out);
        return true;
      }
      if (lockedLocalTarget.kind === 'moon') {
        const mSlot = localMoonSlots[lockedLocalTarget.idx];
        if (!mSlot?.active) return false;
        mSlot.mesh.getWorldPosition(out);
        return true;
      }
      const aSlot = localAsteroidSlots[lockedLocalTarget.idx];
      if (!aSlot?.active) return false;
      aSlot.mesh.getWorldPosition(out);
      return true;
    };

    const getLockedLocalWorldRadius = (): number => {
      if (!lockedLocalTarget) return 0.5;
      const s = localSystemGroup.scale.x;
      if (lockedLocalTarget.kind === 'planet') {
        return (localPlanetSlots[lockedLocalTarget.idx]?.mesh.scale.x ?? 0.4) * s;
      }
      if (lockedLocalTarget.kind === 'moon') {
        return (localMoonSlots[lockedLocalTarget.idx]?.mesh.scale.x ?? 0.12) * s;
      }
      return (localAsteroidSlots[lockedLocalTarget.idx]?.mesh.scale.x ?? 0.1) * s;
    };

    const cancelCameraFlight = () => {
      if (flightMode !== 'warp_to_solar') {
        const wasFlying = flightMode !== 'none';
        flightMode = 'none';
        if (navHasActiveTarget) {
          syncNavFeedback('manual');
        } else if (wasFlying) {
          syncNavFeedback('cancelled');
        }
      }
    };
    controls.addEventListener('start', cancelCameraFlight);

    const triggerSolarWarp = () => {
      if (warpTriggered) return;
      warpTriggered = true;
      navHasActiveTarget = false;
      navTargetName = '';
      navTargetCategory = '';
      syncNavFeedback(null);
      warpingToSolarRef.current = true;
      setWarpingToSolar(true);
      window.setTimeout(() => {
        if (!disposed) {
          onEnterSolarRef.current();
        }
      }, 420);
    };

    let panelUpdateSeq = 0;

    const scheduleStarPanelUpdate = (
      starInfo: SelectedStarInfo | null,
      clearLocalBody = true,
    ) => {
      const seq = ++panelUpdateSeq;
      selectedStarRef.current = starInfo;
      if (clearLocalBody) {
        selectedLocalBodyRef.current = null;
      }
      hasInspectorOpenRef.current = Boolean(
        starInfo !== null ||
          (!clearLocalBody && selectedLocalBodyRef.current !== null),
      );
      if (starInfo !== null) {
        mwInspectorCollapsedRef.current = false;
      }
      window.requestAnimationFrame(() => {
        if (disposed || seq !== panelUpdateSeq) return;
        startTransition(() => {
          if (disposed || seq !== panelUpdateSeq) return;
          if (isMobileUiRef.current && starInfo !== null) {
            setLeftPanelOpen(false);
          }
          if (clearLocalBody) setSelectedLocalBody(null);
          setSelectedStar(starInfo);
        });
      });
    };

    const scheduleLocalBodyPanelUpdate = (
      starInfo: SelectedStarInfo | null,
      localBody: SelectedLocalBodyInfo,
      resetTab = false,
    ) => {
      const seq = ++panelUpdateSeq;
      selectedStarRef.current = starInfo;
      selectedLocalBodyRef.current = localBody;
      hasInspectorOpenRef.current = true;
      mwInspectorCollapsedRef.current = false;
      window.requestAnimationFrame(() => {
        if (disposed || seq !== panelUpdateSeq) return;
        startTransition(() => {
          if (disposed || seq !== panelUpdateSeq) return;
          if (isMobileUiRef.current) {
            setLeftPanelOpen(false);
          }
          if (resetTab) setLocalInspectorTab('overview');
          setSelectedStar(starInfo);
          setSelectedLocalBody(localBody);
        });
      });
    };

    cameraApiRef.current = {
      zoomBy: (factor: number) => {
        spaceAudio.playZoom(factor < 1 ? 'in' : 'out', 120);
        const wasFlying = flightMode !== 'none';
        flightMode = 'none';
        tmpOffset.copy(camera.position).sub(controls.target);
        const currentLen = tmpOffset.length();
        const nextLen = Math.max(
          controls.minDistance,
          Math.min(controls.maxDistance, currentLen * factor),
        );
        tmpOffset.setLength(nextLen);
        camera.position.copy(controls.target).add(tmpOffset);
        controls.update();
        if (navHasActiveTarget) {
          syncNavFeedback('manual');
        } else if (wasFlying) {
          syncNavFeedback('cancelled');
        }
      },
      resetView: () => {
        spaceAudio.playReset();
        cameraPresetRef.current = 'elevated';
        setCameraPreset('elevated');
        setLastSelectedCatalogKey(null);
        setPresetCoordinates('elevated', targetPresetCam);
        setPresetTarget('elevated', targetPresetTarget);
        flightMode = 'reset';
        lockedStarIdx = null;
        lockedOrdinaryStarIdx = null;
        lockedLandmarkIdx = null;
        lockedLocalTarget = null;
        beginFlight(4.5, 'Overview · Elevated', 'Perspektif Galaksi', false);
        setMwLoadingTextureName(null);
        scheduleStarPanelUpdate(null, true);
      },
      focusOverview: () => {
        spaceAudio.playReset();
        const preset = cameraPresetRef.current;
        const presetLabel =
          preset === 'face-on'
            ? 'Overview · Face-on'
            : preset === 'edge-on'
              ? 'Overview · Edge-on'
              : 'Overview · Elevated';
        setLastSelectedCatalogKey(null);
        setPresetCoordinates(preset, targetPresetCam);
        setPresetTarget(preset, targetPresetTarget);
        flightMode = 'preset';
        lockedStarIdx = null;
        lockedOrdinaryStarIdx = null;
        lockedLandmarkIdx = null;
        lockedLocalTarget = null;
        beginFlight(4.5, presetLabel, 'Perspektif Galaksi', false);
        setMwLoadingTextureName(null);
        scheduleStarPanelUpdate(null, true);
      },
      setCameraPreset: (preset: GalaxyCameraPreset) => {
        spaceAudio.playPresetSelect('variant');
        const presetLabel =
          preset === 'face-on'
            ? 'Overview · Face-on'
            : preset === 'edge-on'
              ? 'Overview · Edge-on'
              : 'Overview · Elevated';
        cameraPresetRef.current = preset;
        setCameraPreset(preset);
        setLastSelectedCatalogKey(null);
        setPresetCoordinates(preset, targetPresetCam);
        setPresetTarget(preset, targetPresetTarget);
        flightMode = 'preset';
        lockedStarIdx = null;
        lockedOrdinaryStarIdx = null;
        lockedLandmarkIdx = null;
        lockedLocalTarget = null;
        beginFlight(4.5, presetLabel, 'Perspektif Galaksi', false);
        setMwLoadingTextureName(null);
        scheduleStarPanelUpdate(null, true);
      },
      focusSun: () => {
        spaceAudio.playSelectObject('sun');
        const sunSys = FEATURED_STAR_SYSTEMS[SUN_INDEX];
        flightStarIdx = SUN_INDEX;
        lockedStarIdx = SUN_INDEX;
        lockedOrdinaryStarIdx = null;
        lockedLandmarkIdx = null;
        lockedLocalTarget = null;
        setLastSelectedCatalogKey(`star:${sunSys.id}`);
        featNodes[SUN_INDEX].getWorldPosition(prevLockedStarPos);
        flightMode = 'orion_then_sun';
        beginFlight(
          1.6,
          sunSys.name,
          getStarSystemCategoryLabel(sunSys),
          true,
        );
        setMwLoadingTextureName(null);
        scheduleStarPanelUpdate(
          {kind: 'featured', system: sunSys},
          true,
        );
      },
      enterSunTransition: () => {
        spaceAudio.playWarpToSolar();
        flightStarIdx = SUN_INDEX;
        lockedStarIdx = SUN_INDEX;
        lockedOrdinaryStarIdx = null;
        lockedLandmarkIdx = null;
        lockedLocalTarget = null;
        featNodes[SUN_INDEX].getWorldPosition(prevLockedStarPos);
        flightMode = 'warp_to_solar';
        navHasActiveTarget = false;
        navTargetName = '';
        navTargetCategory = '';
        syncNavFeedback(null);
        setMwLoadingTextureName(null);
        scheduleStarPanelUpdate(
          {kind: 'featured', system: FEATURED_STAR_SYSTEMS[SUN_INDEX]},
          true,
        );
      },
      focusFeaturedStar: (starIdx: number) => {
        spaceAudio.playSelectObject('sun');
        const sys = FEATURED_STAR_SYSTEMS[starIdx];
        flightStarIdx = starIdx;
        lockedStarIdx = starIdx;
        lockedOrdinaryStarIdx = null;
        lockedLandmarkIdx = null;
        lockedLocalTarget = null;
        setLastSelectedCatalogKey(`star:${sys.id}`);
        featNodes[starIdx].getWorldPosition(prevLockedStarPos);
        flightMode = 'focus_star';
        beginFlight(1.6, sys.name, getStarSystemCategoryLabel(sys), true);
        setMwLoadingTextureName(null);
        scheduleStarPanelUpdate(
          {kind: 'featured', system: sys},
          true,
        );
      },
      focusLandmark: (landmarkId: string) => {
        if (landmarkId === 'sgr-a') {
          cameraApiRef.current?.focusSgrA();
          return;
        }
        const lm = GALACTIC_LANDMARKS.find((item) => item.id === landmarkId);
        const dynIdx = dynamicLandmarks.findIndex((item) => item.id === landmarkId);
        if (!lm || dynIdx < 0 || !lmNodes[dynIdx]) return;
        spaceAudio.playSelectObject('nebula');
        lockedStarIdx = null;
        lockedOrdinaryStarIdx = null;
        lockedLocalTarget = null;
        lockedLandmarkIdx = dynIdx;
        setLastSelectedCatalogKey(`lm:${lm.id}`);
        lmNodes[dynIdx].getWorldPosition(prevLockedLandmarkPos);
        flightMode = 'focus_landmark';
        beginFlight(10.0, lm.label, getLandmarkCategoryLabel(lm), true);
        setMwLoadingTextureName(null);
        scheduleLocalBodyPanelUpdate(null, {kind: 'landmark', landmark: lm});
      },
      clearStarLock: () => {
        lockedStarIdx = null;
        lockedOrdinaryStarIdx = null;
        lockedLandmarkIdx = null;
        lockedLocalTarget = null;
        desiredMinDistance = 4.5;
        controls.minDistance = Math.min(
          4.5,
          Math.max(0.16, camera.position.distanceTo(controls.target) * 0.92),
        );
        navHasActiveTarget = false;
        navTargetName = '';
        navTargetCategory = '';
        syncNavFeedback(null);
        setLastSelectedCatalogKey(null);
        setMwLoadingTextureName(null);
        scheduleStarPanelUpdate(null, true);
        if (
          flightMode === 'focus_star' ||
          flightMode === 'focus_ordinary_star' ||
          flightMode === 'focus_landmark' ||
          flightMode === 'orion_then_sun' ||
          flightMode === 'focus_local_body' ||
          flightMode === 'focus_sgr_a'
        ) {
          flightMode = 'none';
        }
      },
      focusLocalPlanet: (planetIdx: number) => {
        const starIdx =
          lockedStarIdx !== null ? lockedStarIdx : activeLocalStarIdx;
        if (starIdx === null) return;
        const sys = FEATURED_STAR_SYSTEMS[starIdx];
        const spec = sys.planets[planetIdx];
        if (!spec) return;
        spaceAudio.playSelectObject('planet');
        lockedStarIdx = starIdx;
        lockedOrdinaryStarIdx = null;
        configureLocalSystemForStar(starIdx, planetIdx);
        localSystemGroup.scale.setScalar(0.85);
        localSystemGroup.updateMatrixWorld(true);
        lockedLocalTarget = {kind: 'planet', idx: planetIdx};
        getLockedLocalTargetWorldPos(prevLockedLocalPos);
        const worldR = getLockedLocalWorldRadius();
        flightMode = 'focus_local_body';
        beginFlight(
          Math.max(0.24, worldR * 2.05),
          spec.name,
          `Planet · ${sys.name}`,
          true,
        );
        const pSlot = localPlanetSlots[planetIdx];
        setMwLoadingTextureName(pSlot?.active && !pSlot.mapsLoaded ? spec.name : null);
        scheduleLocalBodyPanelUpdate(
          {kind: 'featured', system: sys},
          {
            kind: 'planet',
            starIdx,
            planetIdx,
            spec,
            system: sys,
            detail: computeExoplanetDetail(sys, spec),
          },
          true,
        );
      },
      focusLocalMoon: (moonIdx: number) => {
        const starIdx =
          lockedStarIdx !== null ? lockedStarIdx : activeLocalStarIdx;
        if (starIdx === null) return;
        const moon = activeLocalMoons[moonIdx];
        if (!moon) return;
        spaceAudio.playSelectObject('moon');
        const sys = FEATURED_STAR_SYSTEMS[starIdx];
        lockedStarIdx = starIdx;
        lockedOrdinaryStarIdx = null;
        configureLocalSystemForStar(starIdx);
        localSystemGroup.scale.setScalar(0.85);
        localSystemGroup.updateMatrixWorld(true);
        lockedLocalTarget = {kind: 'moon', idx: moonIdx};
        getLockedLocalTargetWorldPos(prevLockedLocalPos);
        const worldR = getLockedLocalWorldRadius();
        flightMode = 'focus_local_body';
        beginFlight(
          Math.max(0.18, worldR * 2.2),
          moon.name,
          `Satelit Alami · ${moon.parentName}`,
          true,
        );
        const mSlot = localMoonSlots[moonIdx];
        if (mSlot?.active && !mSlot.mapsLoaded) {
          if (sys.isSun && getRealSolarSystemBodyConfig(moon.name)) {
            const tok = localBuildToken;
            void loadRealBodyTextureBundleAsync(moon.name, maxAnisotropy, 1000)
              .then((bundle) => {
                if (disposed || !bundle || tok !== localBuildToken || mSlot.config?.id !== moon.id) {
                  return;
                }
                mSlot.mat.map = bundle.map;
                mSlot.mat.bumpMap = bundle.bumpMap;
                mSlot.mat.bumpScale = bundle.config.bumpScale;
                mSlot.mat.roughnessMap = null;
                mSlot.mat.roughness = bundle.config.roughness;
                mSlot.mat.metalness = bundle.config.metalness;
                mSlot.mat.color.set('#ffffff');
                mSlot.mat.needsUpdate = true;
                mSlot.mapsLoaded = true;
                syncMwLoadingIndicator();
              })
              .catch(() => {});
          } else {
            triggerAuxHydration(
              'moon',
              moonIdx,
              moon.textureKind,
              moon.color,
              moon.id,
              localBuildToken,
              true,
            );
          }
          setMwLoadingTextureName(moon.name);
        } else {
          setMwLoadingTextureName(null);
        }
        scheduleLocalBodyPanelUpdate(
          {kind: 'featured', system: sys},
          {
            kind: 'moon',
            starIdx,
            moonIdx,
            moon,
            system: sys,
          },
        );
      },
      focusLocalAsteroid: (astIdx: number) => {
        const starIdx =
          lockedStarIdx !== null ? lockedStarIdx : activeLocalStarIdx;
        if (starIdx === null) return;
        const asteroid = activeLocalAsteroids[astIdx];
        if (!asteroid) return;
        spaceAudio.playSelectObject('asteroid');
        const sys = FEATURED_STAR_SYSTEMS[starIdx];
        lockedStarIdx = starIdx;
        lockedOrdinaryStarIdx = null;
        configureLocalSystemForStar(starIdx);
        localSystemGroup.scale.setScalar(0.85);
        localSystemGroup.updateMatrixWorld(true);
        lockedLocalTarget = {kind: 'asteroid', idx: astIdx};
        getLockedLocalTargetWorldPos(prevLockedLocalPos);
        const worldR = getLockedLocalWorldRadius();
        flightMode = 'focus_local_body';
        beginFlight(
          Math.max(0.16, worldR * 2.2),
          asteroid.name,
          `Asteroid · ${sys.name}`,
          true,
        );
        const aSlot = localAsteroidSlots[astIdx];
        if (aSlot?.active && !aSlot.mapsLoaded) {
          triggerAuxHydration(
            'asteroid',
            astIdx,
            asteroid.textureKind,
            asteroid.color,
            asteroid.id,
            localBuildToken,
            true,
          );
          setMwLoadingTextureName(asteroid.name);
        } else {
          setMwLoadingTextureName(null);
        }
        scheduleLocalBodyPanelUpdate(
          {kind: 'featured', system: sys},
          {
            kind: 'asteroid',
            starIdx,
            astIdx,
            asteroid,
            system: sys,
          },
        );
      },
      backToStarSystem: () => {
        spaceAudio.playTogglePanel(false);
        const starIdx =
          lockedStarIdx !== null ? lockedStarIdx : activeLocalStarIdx;
        lockedLocalTarget = null;
        lockedOrdinaryStarIdx = null;
        selectedLocalBodyRef.current = null;
        hasInspectorOpenRef.current = Boolean(selectedStarRef.current !== null);
        mwInspectorCollapsedRef.current = false;
        setMwLoadingTextureName(null);
        const seq = ++panelUpdateSeq;
        window.requestAnimationFrame(() => {
          if (disposed || seq !== panelUpdateSeq) return;
          startTransition(() => {
            if (disposed || seq !== panelUpdateSeq) return;
            setSelectedLocalBody(null);
          });
        });
        if (starIdx !== null) {
          const sys = FEATURED_STAR_SYSTEMS[starIdx];
          flightStarIdx = starIdx;
          flightMode = 'focus_star';
          beginFlight(1.6, sys.name, getStarSystemCategoryLabel(sys), true);
        }
      },
      focusSgrA: () => {
        spaceAudio.playSelectObject('blackhole');
        lockedStarIdx = null;
        lockedOrdinaryStarIdx = null;
        lockedLandmarkIdx = null;
        lockedLocalTarget = null;
        setLastSelectedCatalogKey('lm:sgr-a');
        flightMode = 'focus_sgr_a';
        beginFlight(
          8.0,
          'Sagittarius A*',
          'Pusat Galaksi · Lubang Hitam',
          true,
        );
        const seq = ++panelUpdateSeq;
        selectedStarRef.current = null;
        selectedLocalBodyRef.current = {kind: 'sgrA'};
        hasInspectorOpenRef.current = true;
        mwInspectorCollapsedRef.current = false;
        window.requestAnimationFrame(() => {
          if (disposed || seq !== panelUpdateSeq) return;
          startTransition(() => {
            if (disposed || seq !== panelUpdateSeq) return;
            if (isMobileUiRef.current) {
              setLeftPanelOpen(false);
            }
            setSelectedStar(null);
            setSelectedLocalBody({kind: 'sgrA'});
          });
        });
      },
    };

    // Click Raycaster: Local Planets/Moons/Asteroids/Stars -> Sagittarius A* -> Featured Stars -> Ordinary Stars
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: globalThis.PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: globalThis.PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      tmpNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      tmpNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(tmpNdc, camera);

      // 1. Inside any local star system: check Planets, Moons, Asteroids & Local Stars FIRST!
      if (activeLocalStarIdx !== null && localSystemGroup.visible) {
        const localTargets: THREE.Object3D[] = [];
        for (const slot of localPlanetSlots) {
          if (slot.active) localTargets.push(slot.hitMesh);
        }
        for (const mSlot of localMoonSlots) {
          if (mSlot.active) localTargets.push(mSlot.hitMesh);
        }
        for (const aSlot of localAsteroidSlots) {
          if (aSlot.active) localTargets.push(aSlot.hitMesh);
        }
        localTargets.push(localHostHitMesh);
        if (localCompanionStarMesh.visible) {
          localTargets.push(localCompanionHitMesh);
        }

        const localHits = raycaster.intersectObjects(localTargets, false);
        if (localHits.length > 0) {
          const ud = localHits[0].object.userData;
          if (typeof ud.localPlanetIdx === 'number') {
            cameraApiRef.current?.focusLocalPlanet(ud.localPlanetIdx);
            return;
          }
          if (typeof ud.localMoonIdx === 'number') {
            cameraApiRef.current?.focusLocalMoon(ud.localMoonIdx);
            return;
          }
          if (typeof ud.localAsteroidIdx === 'number') {
            cameraApiRef.current?.focusLocalAsteroid(ud.localAsteroidIdx);
            return;
          }
          if (ud.localRole === 'host_star' || ud.localRole === 'companion_star') {
            cameraApiRef.current?.backToStarSystem();
            return;
          }
        }
      }

      // 2. Check Sagittarius A* and 26 Featured Star Systems
      const featHits = raycaster.intersectObjects(
        [sgrHitMesh, ...featHitMeshes],
        false,
      );
      if (featHits.length > 0) {
        const ud = featHits[0].object.userData;
        if (ud.isSgrA) {
          cameraApiRef.current?.focusSgrA();
          return;
        }
        const idx = ud.featuredIdx as number | undefined;
        if (idx !== undefined) {
          cameraApiRef.current?.focusFeaturedStar(idx);
          return;
        }
      }

      // 3. Check ordinary stars in Galaxy Overview (avoid hijacking clicks while inspecting a local planet/moon/system)
      if (activeLocalStarIdx === null && lockedLocalTarget === null) {
        const ptHits = raycaster.intersectObject(galaxyPoints, false);
        if (ptHits.length > 0 && ptHits[0].index !== undefined) {
          const sIdx = ptHits[0].index;
          const k = sIdx * 3;
          const distCore = Math.hypot(
            starPos64[k],
            starPos64[k + 1],
            starPos64[k + 2],
          );
          const info = classifyStarFromRgb(
            colors[k],
            colors[k + 1],
            colors[k + 2],
            sIdx,
            distCore,
          );
          lockedStarIdx = null;
          lockedLocalTarget = null;
          lockedOrdinaryStarIdx = sIdx;
          setLastSelectedCatalogKey(null);
          getOrdinaryStarWorldPos(sIdx, prevLockedOrdPos);
          flightMode = 'focus_ordinary_star';
          beginFlight(2.0, info.name, info.spectralType, true);
          spaceAudio.playSelectObject('sun');
          scheduleStarPanelUpdate(info, true);
        }
      }
    };

    const onWheelZoom = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 2) return;
      spaceAudio.playZoom(e.deltaY < 0 ? 'in' : 'out', 220);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheelZoom, {passive: true});

    const handleResize = () => {
      if (!container) return;
      labelSizeCache.clear();
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      if (Math.abs(currentViewShiftX) > 0.15 || Math.abs(currentViewShiftY) > 0.15) {
        camera.setViewOffset(w, h, currentViewShiftX, currentViewShiftY, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      activePixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
      renderer.setPixelRatio(activePixelRatio);
      renderer.setSize(w, h);
      bgMat.uniforms.uPixelRatio.value = activePixelRatio;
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
    window.addEventListener('resize', handleResize);

    let animId = 0;
    let lastTime = performance.now();
    let timerId: number | null = null;
    let disposed = false;
    let mwFrameCount = 0;
    let lastLabelsHidden = false;
    let lastTelemetryTime = 0;
    let lastTelemetryElev = 19;
    let lastTelemetryDist = 480;
    const tmpLocalFrustum = new THREE.Frustum();
    const tmpLocalProjMat = new THREE.Matrix4();
    const tmpLocalCullSphere = new THREE.Sphere();

    type LabelCandidateKind = 'sun' | 'landmark' | 'featured';
    type LabelTone = 'sun' | 'core' | 'arm' | 'nebula' | 'cluster' | 'star';
    interface LabelCandidate {
      id: string;
      kind: LabelCandidateKind;
      tone: LabelTone;
      el: HTMLElement;
      worldNode: THREE.Object3D | null;
      staticX: number;
      staticY: number;
      staticZ: number;
      sx: number;
      sy: number;
      w: number;
      h: number;
      priority: number;
      baseOpacity: number;
      isSelected: boolean;
    }
    interface LabelOffsetSpec {
      ax: number;
      ay: number;
      dx: number;
      dy: number;
      needsLeader: boolean;
    }
    interface LabelPlacementRecord {
      offsetIdx: number;
      targetOx: number;
      targetOy: number;
      currentOx: number;
      currentOy: number;
      usedLeader: boolean;
      lastRenderedX: number;
      lastRenderedY: number;
      lastAlpha: number;
    }
    interface ActivePlacedLabel {
      id: string;
      tone: LabelTone;
      el: HTMLElement;
      worldNode: THREE.Object3D | null;
      staticX: number;
      staticY: number;
      staticZ: number;
      w: number;
      h: number;
      baseOpacity: number;
      isSelected: boolean;
      usedLeader: boolean;
      state: LabelPlacementRecord;
    }
    interface LabelRect {
      x: number;
      y: number;
      w: number;
      h: number;
    }
    interface LeaderSegment {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }
    const labelSizeCache = new Map<string, {w: number; h: number}>();
    const labelPlacementStateMap = new Map<string, LabelPlacementRecord>();
    const prevVisibleLabelIds = new Set<string>();
    const activePlacedLabels: ActivePlacedLabel[] = [];
    const labelCandidates: LabelCandidate[] = [];
    const placedLabelRects: LabelRect[] = [];
    const placedLeaderSegments: LeaderSegment[] = [];
    const hudExclusionRects: LabelRect[] = [];
    const touchExclusionRects: LabelRect[] = [];
    // Anchor offsets bounded close to the 3D object so labels stay clearly associated
    const labelAnchorOffsets: LabelOffsetSpec[] = [
      {ax: 0, ay: -1, dx: 10, dy: -8, needsLeader: false},
      {ax: 0, ay: -0.5, dx: 14, dy: 0, needsLeader: false},
      {ax: -1, ay: -0.5, dx: -14, dy: 0, needsLeader: false},
      {ax: -0.5, ay: -1, dx: 0, dy: -12, needsLeader: false},
      {ax: -0.5, ay: 0, dx: 0, dy: 12, needsLeader: false},
      {ax: -1, ay: -1, dx: -10, dy: -8, needsLeader: false},
      {ax: 0, ay: 0, dx: 10, dy: 9, needsLeader: false},
      {ax: -1, ay: 0, dx: -10, dy: 9, needsLeader: false},
      {ax: 0, ay: -0.5, dx: 26, dy: 0, needsLeader: true},
      {ax: -1, ay: -0.5, dx: -26, dy: 0, needsLeader: true},
      {ax: 0, ay: -1, dx: 22, dy: -18, needsLeader: true},
      {ax: -1, ay: -1, dx: -22, dy: -18, needsLeader: true},
      {ax: 0, ay: 0, dx: 22, dy: 18, needsLeader: true},
      {ax: -1, ay: 0, dx: -22, dy: 18, needsLeader: true},
      {ax: -0.5, ay: -1, dx: 0, dy: -26, needsLeader: true},
      {ax: -0.5, ay: 0, dx: 0, dy: 26, needsLeader: true},
    ];
    let lastLabelLayoutTime = -9999;
    const lastLayoutCamPos = new THREE.Vector3(9999, 9999, 9999);
    const lastLayoutTargetPos = new THREE.Vector3(9999, 9999, 9999);

    const rectsOverlap = (
      ax: number,
      ay: number,
      aw: number,
      ah: number,
      bx: number,
      by: number,
      bw: number,
      bh: number,
      pad: number,
    ) =>
      ax < bx + bw + pad &&
      ax + aw + pad > bx &&
      ay < by + bh + pad &&
      ay + ah + pad > by;

    const ccw = (
      ax: number,
      ay: number,
      bx: number,
      by: number,
      cx: number,
      cy: number,
    ) => (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);

    const segmentsIntersect = (
      ax: number,
      ay: number,
      bx: number,
      by: number,
      cx: number,
      cy: number,
      dx: number,
      dy: number,
    ) => {
      const d1 = ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy);
      const d2 = ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy);
      return d1 && d2;
    };

    const segmentIntersectsRect = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      r: LabelRect,
      pad = 2,
    ) => {
      const rx = r.x - pad;
      const ry = r.y - pad;
      const rx2 = r.x + r.w + pad;
      const ry2 = r.y + r.h + pad;
      if (
        (x1 >= rx && x1 <= rx2 && y1 >= ry && y1 <= ry2) ||
        (x2 >= rx && x2 <= rx2 && y2 >= ry && y2 <= ry2)
      ) {
        return true;
      }
      return (
        segmentsIntersect(x1, y1, x2, y2, rx, ry, rx2, ry) ||
        segmentsIntersect(x1, y1, x2, y2, rx2, ry, rx2, ry2) ||
        segmentsIntersect(x1, y1, x2, y2, rx2, ry2, rx, ry2) ||
        segmentsIntersect(x1, y1, x2, y2, rx, ry2, rx, ry)
      );
    };

    const quantizeDistance = (dist: number, step: number) =>
      Math.round(dist / step) * step;

    const getLeaderStrokeColor = (tone: LabelTone, isSelected: boolean) => {
      if (isSelected) return 'rgba(125, 211, 252, 0.85)';
      if (tone === 'sun' || tone === 'core') return 'rgba(251, 191, 36, 0.6)';
      if (tone === 'nebula') return 'rgba(232, 121, 249, 0.56)';
      if (tone === 'cluster') return 'rgba(253, 224, 71, 0.5)';
      if (tone === 'arm') return 'rgba(147, 197, 253, 0.45)';
      return 'rgba(125, 211, 252, 0.48)';
    };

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

    const projectToScreen = (
      worldSource: THREE.Object3D | THREE.Vector3,
      outPos: THREE.Vector3,
      w: number,
      h: number,
    ): {visible: boolean; sx: number; sy: number} => {
      if (worldSource instanceof THREE.Object3D) {
        worldSource.getWorldPosition(outPos);
      } else {
        outPos.copy(worldSource);
      }
      outPos.project(camera);
      if (outPos.z <= -1 || outPos.z >= 1) {
        return {visible: false, sx: -999, sy: -999};
      }
      const sx = (outPos.x * 0.5 + 0.5) * w;
      const sy = (-outPos.y * 0.5 + 0.5) * h;
      if (sx < -60 || sx > w + 60 || sy < -40 || sy > h + 40) {
        return {visible: false, sx, sy};
      }
      return {visible: true, sx, sy};
    };

    const processNextPendingBuild = () => {
      for (let i = 0; i < pendingLocalBuilds.length; ) {
        const task = pendingLocalBuilds[i];
        if (task.token !== localBuildToken) {
          pendingLocalBuilds.splice(i, 1);
          continue;
        }
        if (task.kind === 'ring') {
          pendingLocalBuilds.splice(i, 1);
          const sys = FEATURED_STAR_SYSTEMS[task.starIdx];
          const spec = sys?.planets[task.slotIdx];
          const slot = localPlanetSlots[task.slotIdx];
          if (sys && spec && slot?.active) {
            slot.ringRadialCleanup?.();
            slot.ringRadialCleanup = null;
            slot.ringRadialMesh = null;
            const isSaturn = Boolean(sys.isSun && spec.name === 'Saturnus');
            const isUranus = Boolean(sys.isSun && spec.name === 'Uranus');
            const isIce = isSaturn || spec.textureKind === 'ice' || spec.textureKind === 'uranus';
            if (isSaturn) {
              const radial = createSaturnRadialRingMesh(maxAnisotropy, 1.36, 2.42);
              radial.mesh.rotation.x += 0.28;
              slot.mesh.add(radial.mesh);
              slot.ringRadialMesh = radial.mesh;
              slot.ringRadialCleanup = () => {
                slot.mesh.remove(radial.mesh);
                radial.geometry.dispose();
                radial.material.dispose();
              };
            } else {
              const radial = createPlanetaryRadialRingMesh({
                tintHex: isUranus ? '#9ce3ee' : isIce ? '#93c5fd' : '#e6d4a3',
                innerRadius: isUranus ? 1.34 : 1.38,
                outerRadius: isUranus ? 2.02 : 2.28,
                opacity: isUranus ? 0.65 : 0.82,
                maxAnisotropy,
              });
              radial.mesh.rotation.x += 0.28;
              slot.mesh.add(radial.mesh);
              slot.ringRadialMesh = radial.mesh;
              slot.ringRadialCleanup = () => {
                slot.mesh.remove(radial.mesh);
                radial.dispose();
              };
            }
            slot.ringKey = task.desiredKey;
            return true;
          }
          continue;
        }
        if (task.kind === 'planet') {
          const sys = FEATURED_STAR_SYSTEMS[task.starIdx];
          const spec = sys?.planets[task.slotIdx];
          const slot = localPlanetSlots[task.slotIdx];
          if (!sys || !spec || !slot?.active) {
            pendingLocalBuilds.splice(i, 1);
            continue;
          }
          const {key} = getLocalPlanetMapSpec(sys.id, spec, sys);
          if (
            getImmediateCachedPlanetSurfaceMaps(key) ||
            task.priority === 0 ||
            inflightHydrations.size < MAX_CONCURRENT_HYDRATIONS
          ) {
            pendingLocalBuilds.splice(i, 1);
            if (
              triggerPlanetHydration(
                task.starIdx,
                task.slotIdx,
                sys,
                spec,
                task.token,
                task.priority === 0,
              )
            ) {
              return true;
            }
            continue;
          }
          i++;
          continue;
        }
        if (task.kind === 'moon') {
          const mSlot = localMoonSlots[task.slotIdx];
          if (!mSlot?.active || mSlot.config !== task.config) {
            pendingLocalBuilds.splice(i, 1);
            continue;
          }
          const {key} = getLocalGenericMapSpec(
            task.config.textureKind,
            task.config.color,
            task.config.id,
          );
          if (
            getImmediateCachedPlanetSurfaceMaps(key) ||
            inflightHydrations.size < MAX_CONCURRENT_HYDRATIONS
          ) {
            pendingLocalBuilds.splice(i, 1);
            if (
              triggerAuxHydration(
                'moon',
                task.slotIdx,
                task.config.textureKind,
                task.config.color,
                task.config.id,
                task.token,
              )
            ) {
              return true;
            }
            continue;
          }
          i++;
          continue;
        }
        const aSlot = localAsteroidSlots[task.slotIdx];
        if (!aSlot?.active || aSlot.config !== task.config) {
          pendingLocalBuilds.splice(i, 1);
          continue;
        }
        const {key} = getLocalGenericMapSpec(
          task.config.textureKind,
          task.config.color,
          task.config.id,
        );
        if (
          getImmediateCachedPlanetSurfaceMaps(key) ||
          inflightHydrations.size < MAX_CONCURRENT_HYDRATIONS
        ) {
          pendingLocalBuilds.splice(i, 1);
          if (
            triggerAuxHydration(
              'asteroid',
              task.slotIdx,
              task.config.textureKind,
              task.config.color,
              task.config.id,
              task.token,
            )
          ) {
            return true;
          }
          continue;
        }
        i++;
      }
      return false;
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;
      mwFrameCount++;

      // Clear star lock if user closed the card or zoomed far away
      if (
        selectedStarRef.current?.kind !== 'featured' &&
        lockedLocalTarget === null &&
        flightMode !== 'warp_to_solar' &&
        flightMode !== 'orion_then_sun' &&
        flightMode !== 'focus_star' &&
        flightMode !== 'focus_local_body'
      ) {
        lockedStarIdx = null;
      }
      if (
        selectedStarRef.current === null &&
        flightMode !== 'focus_ordinary_star'
      ) {
        lockedOrdinaryStarIdx = null;
      }

      if (
        selectedLocalBodyRef.current?.kind !== 'landmark' &&
        flightMode !== 'focus_landmark'
      ) {
        lockedLandmarkIdx = null;
      }

      // Check proximity to Featured Star Systems using world coordinates
      let closestIdx: number | null = null;
      let closestDist = Infinity;
      for (let i = 0; i < featCount; i++) {
        featNodes[i].getWorldPosition(tmpHostWorldPos);
        const d = camera.position.distanceTo(tmpHostWorldPos);
        if (d < 46 && d < closestDist) {
          closestDist = d;
          closestIdx = i;
        }
      }
      if (lockedStarIdx !== null && flightMode === 'none') {
        featNodes[lockedStarIdx].getWorldPosition(tmpHostWorldPos);
        if (camera.position.distanceTo(tmpHostWorldPos) > 145) {
          lockedStarIdx = null;
        }
      }

      // Automatically slow down galactic rotation when entering/viewing any star system; restore when back in Galaxy!
      const isInStarSystem =
        selectedStarRef.current?.kind === 'featured' ||
        closestIdx !== null ||
        flightMode === 'focus_star' ||
        flightMode === 'orion_then_sun';
      const isViewingOrdinaryStar =
        lockedOrdinaryStarIdx !== null || flightMode === 'focus_ordinary_star';
      const isViewingLandmark =
        lockedLandmarkIdx !== null || flightMode === 'focus_landmark';
      const targetGalaxyDrift = isInStarSystem
        ? 0.03
        : isViewingOrdinaryStar || isViewingLandmark
          ? 0.12
          : 1.0;
      galaxyDriftScale += (targetGalaxyDrift - galaxyDriftScale) * Math.min(1, dt * 4.5);

      // Cohesive Galaxy Rotation: stars, nebula, dust, and star systems rotate together as ONE unified body
      if (autoRotateRef.current) {
        const galDt = dt * galaxyDriftScale;
        galaxyGroup.rotation.y -= galDt * GALAXY_ROTATION_SPEED;
        galaxyGroup.updateMatrixWorld(true);
      }
      sgrBundle.update(now * 0.001, camera);

      // Dynamic Zoom-In Fog Transparency + User "Kecerahan Kabut / Nebula" Slider (default 25%) + Layer Visibility
      const layerVis = layerVisibilityRef.current;
      galaxyPoints.visible = layerVis.stars;

      const camDist = camera.position.length();
      const globalFade = THREE.MathUtils.clamp((camDist - 58) / 145, 0.08, 1);
      const starProximityFade =
        closestIdx !== null
          ? THREE.MathUtils.clamp((closestDist - 22) / 26, 0.08, 1)
          : 1;
      const hazeFactor = Math.min(globalFade, starProximityFade);
      const nebScale = Math.max(0, nebulaBrightnessRef.current / 60);

      spiralFogMat.opacity = 0.48 * hazeFactor * nebScale;
      innerGlowMat.opacity = 0.22 * hazeFactor * nebScale;
      dustPlaneMat.opacity = 0.36 * hazeFactor * (0.2 + 0.8 * Math.min(1.4, nebScale));
      dustPointsMat.opacity = 0.19 * hazeFactor * (0.2 + 0.8 * Math.min(1.4, nebScale));
      nebMat.opacity = 0.13 * (0.14 + 0.86 * hazeFactor) * nebScale;
      coreWhiteMat.opacity = (0.32 + 0.4 * hazeFactor) * (0.55 + 0.45 * Math.min(1.4, nebScale));
      coreSpriteMat.opacity = 0.34 * (0.25 + 0.75 * hazeFactor) * Math.min(1.45, nebScale);
      coreHaloSpriteMat.opacity = 0.16 * (0.2 + 0.8 * hazeFactor) * Math.min(1.45, nebScale);
      coreVioletAuraMat.opacity = 0.045 * (0.15 + 0.85 * hazeFactor) * Math.min(1.45, nebScale);

      const realNebOp = THREE.MathUtils.clamp(hazeFactor * (0.35 + nebScale * 0.95), 0.04, 1.15);
      for (let i = 0; i < realNebulaBundles.length; i++) {
        realNebulaBundles[i].setOpacity(realNebOp);
        realNebulaBundles[i].group.visible = layerVis.nebula && realNebOp > 0.02;
      }

      // Skip invisible nebula/dust overdraw when fully zoomed inside a star system
      spiralFogMesh.visible = layerVis.nebula && spiralFogMat.opacity > 0.008;
      innerGlowMesh.visible = layerVis.nebula && innerGlowMat.opacity > 0.008;
      dustPlaneMesh.visible = layerVis.dust && dustPlaneMat.opacity > 0.008;
      nebulaPoints.visible = layerVis.nebula && nebMat.opacity > 0.006;
      dustPoints.visible = layerVis.dust && dustPointsMat.opacity > 0.006;

      // Display live 3D orbiting planets, moons & asteroids around focused/nearby Featured Star System
      const displayIdx = lockedStarIdx !== null ? lockedStarIdx : closestIdx;
      configureLocalSystemForStar(displayIdx);

      // Progressive per-frame build (1 map or ring per frame) OR quiet idle async pre-warm in Galaxy overview
      if (pendingLocalBuilds.length > 0) {
        processNextPendingBuild();
      } else if (
        displayIdx === null &&
        flightMode === 'none' &&
        inflightHydrations.size === 0 &&
        mwFrameCount % 20 === 0 &&
        prewarmCursor < prewarmQueue.length
      ) {
        while (prewarmCursor < prewarmQueue.length) {
          const item = prewarmQueue[prewarmCursor++];
          const sys = FEATURED_STAR_SYSTEMS[item.starIdx];
          const spec = sys?.planets[item.planetIdx];
          if (sys && spec && !(sys.isSun && getRealSolarSystemBodyConfig(spec.name))) {
            const {key, options} = getLocalPlanetMapSpec(sys.id, spec, sys);
            if (!getImmediateCachedPlanetSurfaceMaps(key) && !inflightHydrations.has(key)) {
              inflightHydrations.add(key);
              void getOrHydratePlanetSurfaceMapsAsync(options, key)
                .then(() => {
                  inflightHydrations.delete(key);
                })
                .catch(() => {
                  inflightHydrations.delete(key);
                });
              break;
            }
          }
        }
      }

      if (displayIdx !== null) {
        const hostNode = featNodes[displayIdx];
        hostNode.getWorldPosition(tmpHostWorldPos);
        const distToHost = camera.position.distanceTo(tmpHostWorldPos);
        localSystemGroup.position.copy(tmpHostWorldPos);
        const sysScale =
          lockedLocalTarget !== null
            ? 0.85
            : THREE.MathUtils.clamp((48 - Math.min(48, distToHost)) / 18, 0.45, 0.85);
        localSystemGroup.scale.setScalar(sysScale);
        const showLines = localOrbitLinesRef.current;
        const speedMul = autoRotateRef.current ? localTimeScaleRef.current : 0;

        camera.updateMatrixWorld();
        tmpLocalProjMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        tmpLocalFrustum.setFromProjectionMatrix(tmpLocalProjMat);

        const sys = FEATURED_STAR_SYSTEMS[displayIdx];
        if (sys.binaryStar) {
          binaryOrbitAngle += dt * sys.binaryStar.orbitSpeed * speedMul;
          const sep = sys.binaryStar.separation;
          const cosB = Math.cos(binaryOrbitAngle);
          const sinB = Math.sin(binaryOrbitAngle);
          localHostStarMesh.position.set(cosB * sep * 0.4, 0, sinB * sep * 0.4);
          localHostCoronaShell.position.copy(localHostStarMesh.position);
          localCorona.position.copy(localHostStarMesh.position);
          localHostFlare.position.copy(localHostStarMesh.position);
          localPointLight.position.copy(localHostStarMesh.position);
          localCompanionStarMesh.position.set(-cosB * sep * 0.6, 0, -sinB * sep * 0.6);
          localCompanionCoronaShell.position.copy(localCompanionStarMesh.position);
          localCompanionCorona.position.copy(localCompanionStarMesh.position);
          localCompanionPointLight.position.copy(localCompanionStarMesh.position);
        }

        const starTimeSec = now * 0.001;
        localHostStarMat.uniforms.uTime.value = starTimeSec;
        localHostCoronaShellMat.uniforms.uTime.value = starTimeSec;
        if (sys.binaryStar) {
          localCompanionStarMat.uniforms.uTime.value = starTimeSec;
          localCompanionCoronaShellMat.uniforms.uTime.value = starTimeSec;
        }

        for (let p = 0; p < MAX_LOCAL_PLANETS; p++) {
          const slot = localPlanetSlots[p];
          if (!slot.active) continue;
          slot.orbitLine.visible = showLines;
          slot.angle += dt * slot.omega * speedMul;
          const lx = Math.cos(slot.angle) * slot.orbitR;
          const lz = Math.sin(slot.angle) * slot.orbitR;
          slot.mesh.position.set(lx, 0, lz);

          const isSelectedPlanet =
            lockedLocalTarget?.kind === 'planet' && lockedLocalTarget.idx === p;
          tmpLocalCullSphere.center.set(
            tmpHostWorldPos.x + lx * sysScale,
            tmpHostWorldPos.y,
            tmpHostWorldPos.z + lz * sysScale,
          );
          tmpLocalCullSphere.radius = Math.max(
            0.5,
            slot.mesh.scale.x * sysScale * (slot.ringRadialMesh?.visible ? 2.6 : 1.5),
          );
          const planetVisible =
            isSelectedPlanet || tmpLocalFrustum.intersectsSphere(tmpLocalCullSphere);
          slot.mesh.visible = planetVisible;

          if (planetVisible) {
            slot.mesh.rotation.y += dt * 0.55;
            if (slot.cloudMesh.visible) {
              slot.cloudMesh.rotation.y += dt * 0.16;
            }
            if (!slot.isLavaWorld) {
              slot.mat.emissive.set('#000000');
              slot.mat.emissiveIntensity = 0;
            }
          }
        }

        // Update orbiting Moons around their parent planets
        for (let m = 0; m < MAX_LOCAL_MOONS; m++) {
          const mSlot = localMoonSlots[m];
          if (!mSlot.active || !mSlot.config) continue;
          const pSlot = localPlanetSlots[mSlot.config.parentPlanetIdx];
          if (!pSlot?.active) {
            mSlot.mesh.visible = false;
            mSlot.orbitLine.visible = false;
            continue;
          }
          mSlot.orbitLine.visible = showLines;
          mSlot.orbitLine.position.copy(pSlot.mesh.position);
          mSlot.angle += dt * mSlot.config.omega * speedMul;
          const mr = mSlot.config.orbitRadius;
          const inc = mSlot.config.inclinationRad;
          const mx = pSlot.mesh.position.x + Math.cos(mSlot.angle) * mr;
          const my = pSlot.mesh.position.y + Math.sin(mSlot.angle) * mr * Math.sin(inc);
          const mz = pSlot.mesh.position.z + Math.sin(mSlot.angle) * mr * Math.cos(inc);
          mSlot.mesh.position.set(mx, my, mz);

          const isSelectedMoon =
            lockedLocalTarget?.kind === 'moon' && lockedLocalTarget.idx === m;
          tmpLocalCullSphere.center.set(
            tmpHostWorldPos.x + mx * sysScale,
            tmpHostWorldPos.y + my * sysScale,
            tmpHostWorldPos.z + mz * sysScale,
          );
          tmpLocalCullSphere.radius = Math.max(0.25, mSlot.mesh.scale.x * sysScale * 1.6);
          const moonVisible =
            isSelectedMoon || tmpLocalFrustum.intersectsSphere(tmpLocalCullSphere);
          mSlot.mesh.visible = moonVisible;

          if (moonVisible) {
            mSlot.mesh.rotation.y += dt * 0.45;
            mSlot.mat.emissive.set('#000000');
            mSlot.mat.emissiveIntensity = 0;
          }
        }

        // Update orbiting Asteroids
        for (let a = 0; a < MAX_LOCAL_ASTEROIDS; a++) {
          const aSlot = localAsteroidSlots[a];
          if (!aSlot.active || !aSlot.config) continue;
          aSlot.angle += dt * aSlot.config.omega * speedMul;
          const ax = Math.cos(aSlot.angle) * aSlot.config.orbitRadius;
          const ay = aSlot.config.yOffset;
          const az = Math.sin(aSlot.angle) * aSlot.config.orbitRadius;
          aSlot.mesh.position.set(ax, ay, az);

          const isSelectedAst =
            lockedLocalTarget?.kind === 'asteroid' && lockedLocalTarget.idx === a;
          tmpLocalCullSphere.center.set(
            tmpHostWorldPos.x + ax * sysScale,
            tmpHostWorldPos.y + ay * sysScale,
            tmpHostWorldPos.z + az * sysScale,
          );
          tmpLocalCullSphere.radius = Math.max(0.2, aSlot.mesh.scale.x * sysScale * 1.6);
          const astVisible =
            isSelectedAst || tmpLocalFrustum.intersectsSphere(tmpLocalCullSphere);
          aSlot.mesh.visible = astVisible;

          if (astVisible) {
            aSlot.mesh.rotation.x += dt * 0.45;
            aSlot.mesh.rotation.y += dt * 0.6;
            aSlot.mat.emissive.set('#000000');
            aSlot.mat.emissiveIntensity = 0;
          }
        }

        localSystemGroup.updateMatrixWorld(true);
        localHostStarMesh.getWorldPosition(tmpWorldPos);
        if (sys.binaryStar) {
          localCompanionStarMesh.getWorldPosition(tmpDesiredTarget);
        }

        // Update Fresnel starlight & Earth-only city-lights terminator uniforms after updating world positions
        for (let p = 0; p < MAX_LOCAL_PLANETS; p++) {
          const slot = localPlanetSlots[p];
          if (!slot.active || !slot.mesh.visible) continue;
          if (slot.atmoMesh.visible) {
            slot.atmoMat.uniforms.uStarWorldPos.value.copy(tmpWorldPos);
            if (sys.binaryStar) {
              slot.atmoMat.uniforms.uSecondaryStarWorldPos.value.copy(tmpDesiredTarget);
            }
          }
          if (slot.earthNightUniforms.uCityLightsEnabled.value > 0.5) {
            slot.earthNightUniforms.uStarWorldPos.value.copy(tmpWorldPos);
            if (sys.binaryStar) {
              slot.earthNightUniforms.uSecondaryStarWorldPos.value.copy(tmpDesiredTarget);
            }
          }
        }

        // Dynamic lens flare glare when camera looks toward host star
        camera.getWorldDirection(tmpCamDelta);
        tmpOffset.copy(tmpWorldPos).sub(camera.position).normalize();
        const starFacing = Math.max(0, tmpCamDelta.dot(tmpOffset));
        const starScale = sys.starScale ?? 1.0;
        localHostFlareMat.opacity = 0.24 + Math.pow(starFacing, 2.0) * 0.52;
        const fScale = (6.4 + Math.pow(starFacing, 2.0) * 3.5) * starScale;
        localHostFlare.scale.set(fScale, fScale, 1);

        // If user manually zooms directly into Matahari core (without focusing a planet), warp into full Solar System
        if (
          displayIdx === SUN_INDEX &&
          lockedLocalTarget === null &&
          distToHost < 4.5 &&
          flightMode === 'none'
        ) {
          triggerSolarWarp();
        }
      }

      // Camera locking: follow a specific local Planet/Moon/Asteroid, focused Host Star, Landmark, or Ordinary Star
      if (lockedLocalTarget !== null && flightMode === 'none') {
        if (getLockedLocalTargetWorldPos(tmpLocalBodyWorldPos)) {
          tmpCamDelta.copy(tmpLocalBodyWorldPos).sub(prevLockedLocalPos);
          controls.target.add(tmpCamDelta);
          camera.position.add(tmpCamDelta);
          prevLockedLocalPos.copy(tmpLocalBodyWorldPos);
        } else {
          lockedLocalTarget = null;
        }
      } else if (lockedStarIdx !== null && flightMode === 'none') {
        featNodes[lockedStarIdx].getWorldPosition(tmpHostWorldPos);
        tmpCamDelta.copy(tmpHostWorldPos).sub(prevLockedStarPos);
        controls.target.add(tmpCamDelta);
        camera.position.add(tmpCamDelta);
      } else if (lockedLandmarkIdx !== null && flightMode === 'none') {
        lmNodes[lockedLandmarkIdx].getWorldPosition(tmpHostWorldPos);
        tmpCamDelta.copy(tmpHostWorldPos).sub(prevLockedLandmarkPos);
        controls.target.add(tmpCamDelta);
        camera.position.add(tmpCamDelta);
      } else if (lockedOrdinaryStarIdx !== null && flightMode === 'none') {
        getOrdinaryStarWorldPos(lockedOrdinaryStarIdx, tmpHostWorldPos);
        tmpCamDelta.copy(tmpHostWorldPos).sub(prevLockedOrdPos);
        controls.target.add(tmpCamDelta);
        camera.position.add(tmpCamDelta);
      }
      if (lockedStarIdx !== null) {
        featNodes[lockedStarIdx].getWorldPosition(prevLockedStarPos);
      }
      if (lockedLandmarkIdx !== null) {
        lmNodes[lockedLandmarkIdx].getWorldPosition(prevLockedLandmarkPos);
      }
      if (lockedOrdinaryStarIdx !== null) {
        getOrdinaryStarWorldPos(lockedOrdinaryStarIdx, prevLockedOrdPos);
      }

      // Smooth Camera Transitions
      if (flightMode === 'reset' || flightMode === 'preset') {
        const dampAlpha = 1 - Math.exp(-5.0 * Math.max(0.016, dt));
        tmpDesiredTarget.copy(targetPresetTarget);
        tmpDesiredCam.copy(targetPresetCam);
        controls.target.lerp(tmpDesiredTarget, dampAlpha);
        camera.position.lerp(tmpDesiredCam, dampAlpha);
        if (
          tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 1.2 &&
          tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.8
        ) {
          controls.target.copy(tmpDesiredTarget);
          camera.position.copy(tmpDesiredCam);
          finalizeFlightArrival();
        }
      } else if (flightMode === 'focus_sgr_a') {
        const dampAlpha = 1 - Math.exp(-5.0 * Math.max(0.016, dt));
        const sgrStandOff = THREE.MathUtils.clamp(
          computeMwStandOff(6.2),
          32,
          56,
        );
        tmpDesiredTarget.set(0, 0, 0);
        const horizLen = Math.hypot(camera.position.x, camera.position.z);
        if (horizLen > 28) {
          tmpDesiredCam.set(
            (camera.position.x / horizLen) * sgrStandOff * 0.92,
            sgrStandOff * 0.38,
            (camera.position.z / horizLen) * sgrStandOff * 0.92,
          );
        } else {
          tmpDesiredCam.set(0, sgrStandOff * 0.38, sgrStandOff * 0.92);
        }
        controls.target.lerp(tmpDesiredTarget, dampAlpha);
        camera.position.lerp(tmpDesiredCam, dampAlpha);
        if (
          tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 0.7 &&
          tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.45
        ) {
          finalizeFlightArrival();
        }
      } else if (flightMode === 'focus_landmark') {
        if (lockedLandmarkIdx === null || !lmNodes[lockedLandmarkIdx]) {
          finalizeFlightArrival();
        } else {
          lmNodes[lockedLandmarkIdx].getWorldPosition(tmpHostWorldPos);
          prevLockedLandmarkPos.copy(tmpHostWorldPos);
          const lm = dynamicLandmarks[lockedLandmarkIdx];
          const baseStandOff =
            lm?.tone === 'nebula' ? 56 : lm?.tone === 'cluster' ? 48 : 110;
          const standOff = THREE.MathUtils.clamp(
            computeMwStandOff(baseStandOff * 0.25),
            baseStandOff,
            baseStandOff * 1.45,
          );
          const dampAlpha = 1 - Math.exp(-4.8 * Math.max(0.016, dt));
          tmpDesiredTarget.copy(tmpHostWorldPos);
          tmpDesiredCam.copy(tmpHostWorldPos);
          if (tmpDesiredCam.lengthSq() < 1.0) {
            tmpDesiredCam.set(0.4, 0.35, 0.85);
          }
          tmpDesiredCam.normalize().multiplyScalar(standOff);
          tmpDesiredCam.y += standOff * 0.48;
          tmpDesiredCam.add(tmpHostWorldPos);

          controls.target.lerp(tmpDesiredTarget, dampAlpha);
          camera.position.lerp(tmpDesiredCam, dampAlpha);

          if (
            tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 0.8 &&
            tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.5
          ) {
            finalizeFlightArrival();
          }
        }
      } else if (flightMode === 'focus_local_body') {
        if (!getLockedLocalTargetWorldPos(tmpLocalBodyWorldPos)) {
          finalizeFlightArrival();
        } else {
          prevLockedLocalPos.copy(tmpLocalBodyWorldPos);
          const worldR = getLockedLocalWorldRadius();
          const hasRings =
            lockedLocalTarget?.kind === 'planet' &&
            Boolean(localPlanetSlots[lockedLocalTarget.idx]?.ringRadialMesh?.visible);
          const effectiveR = hasRings ? worldR * 2.25 : worldR;
          const standOff = THREE.MathUtils.clamp(
            computeMwStandOff(effectiveR),
            Math.max(0.55, effectiveR * 3.1),
            Math.max(24, effectiveR * 26),
          );
          const dampAlpha = 1 - Math.exp(-6.2 * Math.max(0.016, dt));
          tmpDesiredTarget.copy(tmpLocalBodyWorldPos);

          // Scenic sunlit/crescent 3/4 view angled outward from host star
          localHostStarMesh.getWorldPosition(tmpHostWorldPos);
          tmpDesiredCam
            .copy(tmpLocalBodyWorldPos)
            .sub(tmpHostWorldPos);
          if (tmpDesiredCam.lengthSq() < 0.001) {
            tmpDesiredCam.set(0.7, 0.3, 1);
          } else {
            tmpDesiredCam.normalize();
          }
          // Rotate view ~50 deg tangentially so day-night terminator & surface relief pop!
          const tx = tmpDesiredCam.x * 0.64 - tmpDesiredCam.z * 0.77;
          const tz = tmpDesiredCam.x * 0.77 + tmpDesiredCam.z * 0.64;
          tmpDesiredCam.set(tx, 0.38, tz).normalize().multiplyScalar(standOff);
          tmpDesiredCam.add(tmpLocalBodyWorldPos);

          controls.target.lerp(tmpDesiredTarget, dampAlpha);
          camera.position.lerp(tmpDesiredCam, dampAlpha);
          if (
            tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 0.08 &&
            tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.05
          ) {
            controls.target.copy(tmpDesiredTarget);
            camera.position.copy(tmpDesiredCam);
            finalizeFlightArrival();
          }
        }
      } else if (flightMode === 'focus_star') {
        const targetNode = featNodes[flightStarIdx];
        targetNode.getWorldPosition(tmpHostWorldPos);
        const sys = FEATURED_STAR_SYSTEMS[flightStarIdx];
        const maxOrbitR = Math.max(8, ...sys.planets.map((p) => p.orbitRadius));
        const standOff = THREE.MathUtils.clamp(
          computeMwStandOff(maxOrbitR * 0.55),
          Math.max(15, maxOrbitR * 1.15),
          58,
        );
        const dampAlpha = 1 - Math.exp(-4.8 * Math.max(0.016, dt));
        tmpDesiredTarget.copy(tmpHostWorldPos);
        tmpDesiredCam
          .copy(tmpHostWorldPos)
          .normalize()
          .multiplyScalar(standOff);
        tmpDesiredCam.y += standOff * 0.68;
        tmpDesiredCam.add(tmpHostWorldPos);

        controls.target.lerp(tmpDesiredTarget, dampAlpha);
        camera.position.lerp(tmpDesiredCam, dampAlpha);

        if (
          tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 0.65 &&
          tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.45
        ) {
          finalizeFlightArrival();
        }
      } else if (flightMode === 'focus_ordinary_star') {
        if (lockedOrdinaryStarIdx === null) {
          finalizeFlightArrival();
        } else {
          getOrdinaryStarWorldPos(lockedOrdinaryStarIdx, tmpHostWorldPos);
          prevLockedOrdPos.copy(tmpHostWorldPos);
          const standOff = THREE.MathUtils.clamp(computeMwStandOff(1.6), 24, 72);
          const dampAlpha = 1 - Math.exp(-5.0 * Math.max(0.016, dt));
          tmpDesiredTarget.copy(tmpHostWorldPos);
          tmpDesiredCam.copy(tmpHostWorldPos);
          if (tmpDesiredCam.lengthSq() < 1.0) {
            tmpDesiredCam.set(0.6, 0.45, 0.8);
          }
          tmpDesiredCam.normalize().multiplyScalar(standOff);
          tmpDesiredCam.y += standOff * 0.55;
          tmpDesiredCam.add(tmpHostWorldPos);

          controls.target.lerp(tmpDesiredTarget, dampAlpha);
          camera.position.lerp(tmpDesiredCam, dampAlpha);

          if (
            tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 0.7 &&
            tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.45
          ) {
            finalizeFlightArrival();
          }
        }
      } else if (flightMode === 'orion_then_sun') {
        const sunNode = featNodes[SUN_INDEX];
        sunNode.getWorldPosition(tmpHostWorldPos);
        const distToSun = camera.position.distanceTo(tmpHostWorldPos);
        const dampAlpha = 1 - Math.exp(-4.2 * Math.max(0.016, dt));
        tmpDesiredTarget.copy(tmpHostWorldPos);

        // Stage 1: glide through Lengan Orion overview, Stage 2: zoom into Sun's spacious planetary system
        const stage2StandOff = THREE.MathUtils.clamp(
          computeMwStandOff(6.2),
          22,
          48,
        );
        const desiredStandOff = distToSun > 95 ? 55 : stage2StandOff;
        const desiredElev = distToSun > 95 ? 36 : stage2StandOff * 0.68;
        tmpDesiredCam
          .copy(tmpHostWorldPos)
          .normalize()
          .multiplyScalar(desiredStandOff);
        tmpDesiredCam.y += desiredElev;
        tmpDesiredCam.add(tmpHostWorldPos);

        controls.target.lerp(tmpDesiredTarget, dampAlpha);
        camera.position.lerp(tmpDesiredCam, dampAlpha);

        if (
          tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 0.85 &&
          tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.6
        ) {
          finalizeFlightArrival();
        }
      } else if (flightMode === 'warp_to_solar') {
        const sunNode = featNodes[SUN_INDEX];
        sunNode.getWorldPosition(tmpHostWorldPos);
        const distToSun = camera.position.distanceTo(tmpHostWorldPos);
        const dampAlpha = 1 - Math.exp(-5.4 * Math.max(0.016, dt));
        tmpDesiredTarget.copy(tmpHostWorldPos);
        // Smoothly glide Galaxy -> Orion Arm (if far) -> straight into Matahari!
        const standOff = distToSun > 85 ? 42 : 4.2;
        const elev = distToSun > 85 ? 28 : 2.2;
        tmpDesiredCam
          .copy(tmpHostWorldPos)
          .normalize()
          .multiplyScalar(standOff);
        tmpDesiredCam.y += elev;
        tmpDesiredCam.add(tmpHostWorldPos);

        controls.target.lerp(tmpDesiredTarget, dampAlpha);
        camera.position.lerp(tmpDesiredCam, dampAlpha);

        if (distToSun < 11.5) {
          triggerSolarWarp();
        }
      }

      const sunNode = featNodes[SUN_INDEX];
      sunReticleRing.visible = displayIdx === null && lockedLocalTarget === null;
      if (sunReticleRing.visible) {
        const pulse = 1 + 0.18 * Math.sin(now * 0.004);
        sunReticleRing.scale.set(pulse, pulse, 1);
        sunReticleRing.lookAt(camera.position);
      }

      const cw = Math.max(1, container.clientWidth);
      const ch = Math.max(1, container.clientHeight);
      const mwInsets = getMwPanelInsets(cw, ch);
      const targetViewShiftX = (mwInsets.rightPx - mwInsets.leftPx) * 0.5;
      const targetViewShiftY = -mwInsets.bottomPx * 0.5;
      currentViewShiftX = THREE.MathUtils.damp(
        currentViewShiftX,
        targetViewShiftX,
        8.5,
        Math.max(0.001, dt),
      );
      currentViewShiftY = THREE.MathUtils.damp(
        currentViewShiftY,
        targetViewShiftY,
        8.5,
        Math.max(0.001, dt),
      );
      if (Math.abs(currentViewShiftX) > 0.15 || Math.abs(currentViewShiftY) > 0.15) {
        camera.setViewOffset(cw, ch, currentViewShiftX, currentViewShiftY, cw, ch);
      } else if (
        targetViewShiftX === 0 &&
        targetViewShiftY === 0 &&
        (currentViewShiftX !== 0 || currentViewShiftY !== 0)
      ) {
        currentViewShiftX = 0;
        currentViewShiftY = 0;
        camera.clearViewOffset();
      }

      // Throttled real camera orientation telemetry (zero 60fps React churn)
      if (now - lastTelemetryTime > 260) {
        lastTelemetryTime = now;
        tmpOffset.copy(camera.position).sub(controls.target);
        const horiz = Math.hypot(tmpOffset.x, tmpOffset.z);
        const nextElev = Math.round(
          THREE.MathUtils.radToDeg(Math.atan2(tmpOffset.y, Math.max(0.001, horiz))),
        );
        const nextDist = Math.round(tmpOffset.length());
        if (
          Math.abs(nextElev - lastTelemetryElev) >= 1 ||
          Math.abs(nextDist - lastTelemetryDist) >= 4
        ) {
          lastTelemetryElev = nextElev;
          lastTelemetryDist = nextDist;
          setCameraTelemetry({elevDeg: nextElev, camDistUnits: nextDist});
        }
      }

      if (controls.minDistance < desiredMinDistance) {
        const orbitR = camera.position.distanceTo(controls.target);
        const safeCap = Math.min(desiredMinDistance, Math.max(0.16, orbitR * 0.9));
        if (safeCap > controls.minDistance) {
          controls.minDistance = safeCap;
        }
      }

      bgMat.uniforms.uTime.value = now * 0.001;
      controls.update();
      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      const isLandmarkOrCoreFocused =
        lockedLandmarkIdx !== null ||
        selectedLocalBodyRef.current?.kind === 'sgrA';
      const hideAllLabels =
        !hudVisibleRef.current ||
        !layerVis.labels ||
        lockedStarIdx !== null ||
        (closestIdx !== null && !isLandmarkOrCoreFocused);

      if (hideAllLabels) {
        if (!lastLabelsHidden) {
          lastLabelsHidden = true;
          activePlacedLabels.length = 0;
          prevVisibleLabelIds.clear();
          if (labelRef.current) {
            labelRef.current.style.opacity = '0';
            labelRef.current.style.pointerEvents = 'none';
            const rec = labelPlacementStateMap.get('sun');
            if (rec) rec.lastAlpha = 0;
          }
          for (const lm of GALACTIC_LANDMARKS) {
            const el = landmarkLabelRefs.current[lm.id];
            if (el) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
              const rec = labelPlacementStateMap.get(`lm:${lm.id}`);
              if (rec) rec.lastAlpha = 0;
            }
          }
          for (const sys of FEATURED_STAR_SYSTEMS) {
            if (sys.isSun) continue;
            const btn = featuredLabelRefs.current[sys.id];
            if (btn) {
              btn.style.opacity = '0';
              btn.style.pointerEvents = 'none';
              const rec = labelPlacementStateMap.get(`star:${sys.id}`);
              if (rec) rec.lastAlpha = 0;
            }
          }
          for (let li = 0; li < MAX_CONCURRENT_LABELS_POOL; li++) {
            const lineEl = leaderLineRefs.current[li];
            const dotEl = leaderDotRefs.current[li];
            if (lineEl) lineEl.style.opacity = '0';
            if (dotEl) dotEl.style.opacity = '0';
          }
        }
      } else {
        if (lastLabelsHidden) {
          lastLabelsHidden = false;
          labelContextDirtyRef.current = true;
        }
        if (labelSizeCacheNeedsClearRef.current) {
          labelSizeCacheNeedsClearRef.current = false;
          labelSizeCache.clear();
        }

        const camMovedSq = camera.position.distanceToSquared(lastLayoutCamPos);
        const targetMovedSq = controls.target.distanceToSquared(lastLayoutTargetPos);
        const needsLayoutPass =
          labelContextDirtyRef.current ||
          now - lastLabelLayoutTime >= 90 ||
          camMovedSq > 2.25 ||
          targetMovedSq > 1.0;

        if (needsLayoutPass) {
          labelContextDirtyRef.current = false;
          lastLabelLayoutTime = now;
          lastLayoutCamPos.copy(camera.position);
          lastLayoutTargetPos.copy(controls.target);

          labelCandidates.length = 0;
          placedLabelRects.length = 0;
          placedLeaderSegments.length = 0;
          hudExclusionRects.length = 0;
          touchExclusionRects.length = 0;

          const mobile = isMobileUiRef.current;
          const mobileLand = isMobileLandscapeRef.current;
          const leftOpen = leftPanelOpenRef.current;
          const inspectorOpen = hasInspectorOpenRef.current;
          const inspectorCollapsed = mwInspectorCollapsedRef.current;

          // 1. Top-left navigation bar
          const topLeftRect: LabelRect = mobile
            ? {x: 0, y: 0, w: Math.min(cw - 150, 265), h: cw < 355 ? 80 : 52}
            : {x: 0, y: 0, w: hasExternalHudToggleRef.current ? 465 : 580, h: 64};
          // 2. Top-right shell cluster (audio, hide UI, exit)
          const topRightRect: LabelRect = mobile
            ? {x: cw - 196, y: 0, w: 196, h: 52}
            : {x: cw - 388, y: 0, w: 388, h: 66};
          hudExclusionRects.push(topLeftRect, topRightRect);
          if (mobile) {
            touchExclusionRects.push(topLeftRect, topRightRect);
          }

          // 3. Bottom quick toolbar (when rendered)
          const showBottomToolbar = !(
            mobile &&
            (leftOpen || (inspectorOpen && !mobileLand))
          );
          if (showBottomToolbar) {
            const bottomRect: LabelRect = mobile
              ? {x: 4, y: ch - 62, w: Math.max(40, cw - 8), h: 62}
              : {
                  x: Math.max(8, cw * 0.5 - 395),
                  y: ch - 74,
                  w: Math.min(cw - 16, 790),
                  h: 74,
                };
            hudExclusionRects.push(bottomRect);
            if (mobile) {
              touchExclusionRects.push(bottomRect);
            }
          }

          // 4. Open left navigation panel
          if (leftOpen) {
            const panelW = mobile
              ? mobileLand
                ? Math.min(cw * 0.46, 310) + 12
                : Math.min(cw * 0.86, 316) + 12
              : 334;
            const panelRect: LabelRect = {
              x: 0,
              y: mobile ? 44 : 56,
              w: panelW,
              h: mobile ? ch - 52 : ch - 128,
            };
            hudExclusionRects.push(panelRect);
            if (mobile) touchExclusionRects.push(panelRect);
          }

          // 5. Right / Bottom Object Inspector (both expanded and collapsed mobile header)
          if (inspectorOpen) {
            let inspRect: LabelRect;
            if (mobile) {
              if (mobileLand) {
                const w = Math.min(cw * 0.42, inspectorCollapsed ? 300 : 320) + 12;
                inspRect = {
                  x: cw - w,
                  y: 44,
                  w,
                  h: inspectorCollapsed ? 64 : ch - 52,
                };
              } else if (inspectorCollapsed) {
                const w = Math.min(cw - 8, 348);
                inspRect = {
                  x: Math.max(4, cw * 0.5 - w * 0.5),
                  y: ch - 72,
                  w,
                  h: 72,
                };
              } else {
                const h = Math.min(ch * 0.42, 340) + 12;
                inspRect = {x: 0, y: ch - h, w: cw, h};
              }
              touchExclusionRects.push(inspRect);
            } else {
              const w = cw >= 640 ? 376 : 316;
              inspRect = {x: cw - w, y: 56, w, h: ch - 128};
            }
            if (!inspectorCollapsed || mobile) {
              hudExclusionRects.push(inspRect);
            }
          }

          // 6. Active Navigation Feedback Pill (G3)
          if (navFeedbackRef.current) {
            const cRect = container.getBoundingClientRect();
            const nfRect = navFeedbackRef.current.getBoundingClientRect();
            if (nfRect.width > 4 && nfRect.height > 4) {
              const nfBox: LabelRect = {
                x: nfRect.left - cRect.left,
                y: nfRect.top - cRect.top,
                w: nfRect.width,
                h: nfRect.height,
              };
              hudExclusionRects.push(nfBox);
              if (mobile) touchExclusionRects.push(nfBox);
            }
          }

          const camDistFromCenter = camera.position.length();
          const orbitDist = camera.position.distanceTo(controls.target);
          const effectiveZoomDist = Math.min(camDistFromCenter, orbitDist * 1.15);
          const zoomRegime: 'out' | 'mid' | 'in' =
            effectiveZoomDist > 410
              ? 'out'
              : effectiveZoomDist > 165
                ? 'mid'
                : 'in';
          const elevSin = Math.abs(camera.position.y) / Math.max(1, camDistFromCenter);
          const isNearEdgeOn = elevSin < 0.16;

          const activeSearch = normalizedSearchRef.current;
          const hasActiveSearch = activeSearch.length >= 2;

          const activeLandmarkId =
            selectedLocalBodyRef.current?.kind === 'landmark'
              ? selectedLocalBodyRef.current.landmark.id
              : selectedLocalBodyRef.current?.kind === 'sgrA'
                ? 'sgr-a'
                : null;
          const activeStarId =
            selectedStarRef.current?.kind === 'featured'
              ? selectedStarRef.current.system.id
              : null;

          const measureLabelEl = (id: string, el: HTMLElement): {w: number; h: number} => {
            const cached = labelSizeCache.get(id);
            if (cached && cached.w > 8) return cached;
            const w = el.offsetWidth > 8 ? el.offsetWidth : 112;
            const h = el.offsetHeight > 8 ? el.offsetHeight : 24;
            const entry = {w, h};
            if (el.offsetWidth > 8) {
              labelSizeCache.set(id, entry);
            }
            return entry;
          };

          const setElHiddenImmediate = (id: string, el: HTMLElement) => {
            const rec = labelPlacementStateMap.get(id);
            if (rec) {
              if (rec.lastAlpha !== 0) {
                rec.lastAlpha = 0;
                el.style.opacity = '0';
                el.style.pointerEvents = 'none';
              }
            } else {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            }
          };

          // 1. Sun callout candidate (high-tier galactic anchor)
          const sunEl = labelRef.current;
          if (sunEl) {
            const sunSys = FEATURED_STAR_SYSTEMS[SUN_INDEX];
            const isSunSelected = activeStarId === 'sun';
            const sunMeta = buildStarSystemSearchMeta(sunSys);
            const sunSearchScore = hasActiveSearch
              ? scoreCatalogSearchMatch(
                  activeSearch,
                  sunSys.name,
                  sunMeta.category,
                  sunMeta.primary,
                  sunMeta.secondary,
                )
              : 0;
            const isSunSearchMatch = sunSearchScore > 0;
            sunNode.getWorldPosition(tmpHostWorldPos);
            const distToSunCam = camera.position.distanceTo(tmpHostWorldPos);
            const proj = projectToScreen(tmpHostWorldPos, tmpWorldPos, cw, ch);
            if (proj.visible && proj.sx > 8 && proj.sx < cw - 8 && proj.sy > 8 && proj.sy < ch - 8) {
              const size = measureLabelEl('sun', sunEl);
              const hysteresisBonus = prevVisibleLabelIds.has('sun') ? 28 : 0;
              const basePrio = isSunSelected
                ? 1000
                : isSunSearchMatch
                  ? sunSearchScore >= 640
                    ? 805
                    : 735
                  : 720 - quantizeDistance(distToSunCam, 45) * 0.05;
              labelCandidates.push({
                id: 'sun',
                kind: 'sun',
                tone: 'sun',
                el: sunEl,
                worldNode: sunNode,
                staticX: 0,
                staticY: 0,
                staticZ: 0,
                sx: proj.sx,
                sy: proj.sy,
                w: size.w,
                h: size.h,
                priority: basePrio + hysteresisBonus,
                baseOpacity: 1,
                isSelected: isSunSelected,
              });
            } else {
              setElHiddenImmediate('sun', sunEl);
            }
          }

          // 2. Galactic landmarks (Sgr A*, spiral arms, nebulae, clusters)
          let dynIdx = 0;
          for (const lm of GALACTIC_LANDMARKS) {
            const el = landmarkLabelRefs.current[lm.id];
            const worldNode = lm.isStatic ? null : lmNodes[dynIdx++];
            if (!el) continue;

            if (worldNode) {
              worldNode.getWorldPosition(tmpHostWorldPos);
            } else {
              tmpHostWorldPos.set(lm.x, lm.y, lm.z);
            }
            const distToCam = camera.position.distanceTo(tmpHostWorldPos);
            const isSelectedLm = activeLandmarkId === lm.id;
            const lmMeta = buildLandmarkSearchMeta(lm);
            const lmSearchScore = hasActiveSearch
              ? scoreCatalogSearchMatch(
                  activeSearch,
                  lm.label,
                  lmMeta.category,
                  lmMeta.primary,
                  lmMeta.secondary,
                )
              : 0;
            const isSearchMatch = lmSearchScore > 0;
            const lmId = `lm:${lm.id}`;
            const wasVisible = prevVisibleLabelIds.has(lmId);
            const distSlack = wasVisible ? 35 : 0;

            const isMajorNebula =
              lm.id === 'nebula-orion' || lm.id === 'nebula-carina';
            const armVisible =
              lm.tone === 'arm' &&
              camDistFromCenter > (wasVisible ? 138 : 155) &&
              distToCam < (mobile ? 640 : 760) + distSlack;
            const nebulaVisible =
              lm.tone === 'nebula' &&
              (zoomRegime !== 'out' || isMajorNebula || distToCam < 445 + distSlack) &&
              distToCam < (mobile ? 560 : 660) + distSlack;
            const clusterVisible =
              lm.tone === 'cluster' &&
              (zoomRegime !== 'out' || distToCam < 430 + distSlack) &&
              distToCam < (mobile ? 540 : 640) + distSlack;

            const eligible =
              isSelectedLm ||
              isSearchMatch ||
              lm.tone === 'core' ||
              armVisible ||
              nebulaVisible ||
              clusterVisible;

            if (!eligible) {
              setElHiddenImmediate(lmId, el);
              continue;
            }

            const proj = projectToScreen(tmpHostWorldPos, tmpWorldPos, cw, ch);
            if (proj.visible && proj.sx > 8 && proj.sx < cw - 8 && proj.sy > 8 && proj.sy < ch - 8) {
              const size = measureLabelEl(lmId, el);
              const qDist = quantizeDistance(distToCam, 45);
              let basePrio: number;
              if (isSelectedLm) {
                basePrio = 1000;
              } else if (lm.tone === 'core') {
                basePrio = 860;
              } else if (isSearchMatch) {
                basePrio = lmSearchScore >= 640 ? 800 : 725;
              } else if (lm.tone === 'nebula') {
                basePrio = (isMajorNebula ? 625 : 545) - qDist * 0.06;
              } else if (lm.tone === 'arm') {
                basePrio = 590 - quantizeDistance(distToCam, 50) * 0.04;
              } else {
                basePrio = 495 - qDist * 0.065;
              }

              // De-emphasize far-side objects behind central glare when viewing edge-on
              if (
                isNearEdgeOn &&
                !isSelectedLm &&
                !isSearchMatch &&
                lm.tone !== 'core' &&
                distToCam > camDistFromCenter + 115 &&
                Math.hypot(proj.sx - cw * 0.5, proj.sy - ch * 0.5) < 95
              ) {
                basePrio -= 110;
              }

              const hysteresisBonus = wasVisible ? 28 : 0;
              labelCandidates.push({
                id: lmId,
                kind: 'landmark',
                tone: lm.tone,
                el,
                worldNode,
                staticX: lm.x,
                staticY: lm.y,
                staticZ: lm.z,
                sx: proj.sx,
                sy: proj.sy,
                w: size.w,
                h: size.h,
                priority: basePrio + hysteresisBonus,
                baseOpacity: lm.tone === 'arm' ? 0.92 : 1,
                isSelected: isSelectedLm,
              });
            } else {
              setElHiddenImmediate(lmId, el);
            }
          }

          // 3. Featured star systems (zoom-aware & priority-tiered)
          for (let i = 0; i < FEATURED_STAR_SYSTEMS.length; i++) {
            const sys = FEATURED_STAR_SYSTEMS[i];
            if (sys.isSun) continue;
            const btn = featuredLabelRefs.current[sys.id];
            if (!btn) continue;

            const hostNode = featNodes[i];
            hostNode.getWorldPosition(tmpHostWorldPos);
            const distToStar = camera.position.distanceTo(tmpHostWorldPos);
            const isSelectedStar = activeStarId === sys.id;
            const starMeta = buildStarSystemSearchMeta(sys);
            const starSearchScore = hasActiveSearch
              ? scoreCatalogSearchMatch(
                  activeSearch,
                  sys.name,
                  starMeta.category,
                  starMeta.primary,
                  starMeta.secondary,
                )
              : 0;
            const isSearchMatch = starSearchScore > 0;
            const starId = `star:${sys.id}`;
            const wasVisible = prevVisibleLabelIds.has(starId);
            const distSlack = wasVisible ? 32 : 0;

            const priorityMaxDist =
              zoomRegime === 'out'
                ? mobile
                  ? 320
                  : 390
                : mobile
                  ? 410
                  : 495;
            const secondaryMaxDist =
              zoomRegime === 'in'
                ? mobile
                  ? 200
                  : 265
                : zoomRegime === 'mid'
                  ? mobile
                    ? 145
                    : 205
                  : 0;

            const shouldShow =
              isSelectedStar ||
              isSearchMatch ||
              (sys.isPriorityExoplanet
                ? distToStar < priorityMaxDist + distSlack
                : secondaryMaxDist > 0 && distToStar < secondaryMaxDist + distSlack);

            if (!shouldShow) {
              setElHiddenImmediate(starId, btn);
              continue;
            }
            const proj = projectToScreen(tmpHostWorldPos, tmpWorldPos, cw, ch);
            if (proj.visible && proj.sx > 8 && proj.sx < cw - 8 && proj.sy > 8 && proj.sy < ch - 8) {
              const size = measureLabelEl(starId, btn);
              const qStarDist = quantizeDistance(distToStar, 35);
              let basePrio = isSelectedStar
                ? 1000
                : isSearchMatch
                  ? starSearchScore >= 640
                    ? 785
                    : 685
                  : sys.isPriorityExoplanet
                    ? (zoomRegime === 'out' ? 405 : 445) - qStarDist * 0.14
                    : 265 - quantizeDistance(distToStar, 30) * 0.16;

              if (
                isNearEdgeOn &&
                !isSelectedStar &&
                !isSearchMatch &&
                distToStar > camDistFromCenter + 115 &&
                Math.hypot(proj.sx - cw * 0.5, proj.sy - ch * 0.5) < 95
              ) {
                basePrio -= 110;
              }

              const hysteresisBonus = wasVisible ? 28 : 0;
              labelCandidates.push({
                id: starId,
                kind: 'featured',
                tone: 'star',
                el: btn,
                worldNode: hostNode,
                staticX: 0,
                staticY: 0,
                staticZ: 0,
                sx: proj.sx,
                sy: proj.sy,
                w: size.w,
                h: size.h,
                priority: basePrio + hysteresisBonus,
                baseOpacity:
                  isSelectedStar || isSearchMatch || sys.isPriorityExoplanet
                    ? 1
                    : 0.86,
                isSelected: isSelectedStar,
              });
            } else {
              setElHiddenImmediate(starId, btn);
            }
          }

          labelCandidates.sort((a, b) => b.priority - a.priority);

          const maxLabels = mobile
            ? !mobileLand && (leftOpen || (inspectorOpen && !inspectorCollapsed))
              ? 4
              : camDistFromCenter < 115
                ? 5
                : 6
            : camDistFromCenter < 115
              ? 6
              : leftOpen && inspectorOpen && cw < 1150
                ? 7
                : isNearEdgeOn && camDistFromCenter > 300
                  ? 8
                  : 10;

          activePlacedLabels.length = 0;
          prevVisibleLabelIds.clear();
          let placedCount = 0;
          const labelPad = mobile ? 11 : 9;
          const hudPad = mobile ? 7 : 5;

          for (let ci = 0; ci < labelCandidates.length; ci++) {
            const cand = labelCandidates[ci];
            const el = cand.el;

            if (placedCount >= maxLabels && !cand.isSelected) {
              setElHiddenImmediate(cand.id, el);
              continue;
            }

            const prevRec = labelPlacementStateMap.get(cand.id);
            const prevOffsetIdx = prevRec ? prevRec.offsetIdx : -1;

            let bestScore = Infinity;
            let chosenOffsetIdx = -1;
            let chosenX = -999;
            let chosenY = -999;
            let chosenLeader = false;

            for (let oi = 0; oi < labelAnchorOffsets.length; oi++) {
              const spec = labelAnchorOffsets[oi];
              const bx = cand.sx + spec.ax * cand.w + spec.dx;
              const by = cand.sy + spec.ay * cand.h + spec.dy;

              if (
                bx < 8 ||
                bx + cand.w > cw - 8 ||
                by < 8 ||
                by + cand.h > ch - 8
              ) {
                continue;
              }

              let blocked = false;
              for (let ei = 0; ei < hudExclusionRects.length; ei++) {
                const ex = hudExclusionRects[ei];
                if (rectsOverlap(bx, by, cand.w, cand.h, ex.x, ex.y, ex.w, ex.h, hudPad)) {
                  blocked = true;
                  break;
                }
              }
              if (blocked) continue;

              for (let pi = 0; pi < placedLabelRects.length; pi++) {
                const pr = placedLabelRects[pi];
                if (
                  rectsOverlap(
                    bx,
                    by,
                    cand.w,
                    cand.h,
                    pr.x,
                    pr.y,
                    pr.w,
                    pr.h,
                    labelPad,
                  )
                ) {
                  blocked = true;
                  break;
                }
              }
              if (blocked) continue;

              const candAnchorX = Math.max(bx, Math.min(cand.sx, bx + cand.w));
              const candAnchorY = Math.max(by, Math.min(cand.sy, by + cand.h));
              const candGap = Math.hypot(candAnchorX - cand.sx, candAnchorY - cand.sy);
              const willUseLeader = spec.needsLeader || candGap > 14;

              let leaderPenalty = 0;
              if (willUseLeader) {
                // Prevent leader lines from covering mobile touch controls
                for (let ti = 0; ti < touchExclusionRects.length; ti++) {
                  if (
                    segmentIntersectsRect(
                      cand.sx,
                      cand.sy,
                      candAnchorX,
                      candAnchorY,
                      touchExclusionRects[ti],
                      2,
                    )
                  ) {
                    blocked = true;
                    break;
                  }
                }
                if (blocked) continue;

                // Avoid leader lines crossing other placed labels
                for (let pi = 0; pi < placedLabelRects.length; pi++) {
                  if (
                    segmentIntersectsRect(
                      cand.sx,
                      cand.sy,
                      candAnchorX,
                      candAnchorY,
                      placedLabelRects[pi],
                      2,
                    )
                  ) {
                    leaderPenalty += 55;
                  }
                }

                // Avoid leader lines crossing each other
                for (let si = 0; si < placedLeaderSegments.length; si++) {
                  const seg = placedLeaderSegments[si];
                  if (
                    segmentsIntersect(
                      cand.sx,
                      cand.sy,
                      candAnchorX,
                      candAnchorY,
                      seg.x1,
                      seg.y1,
                      seg.x2,
                      seg.y2,
                    )
                  ) {
                    leaderPenalty += 70;
                  }
                }
              }

              // Prefer natural close offsets & keep previous valid slot via hysteresis
              const slotScore =
                oi * 4 +
                (willUseLeader ? 16 : 0) +
                leaderPenalty -
                (oi === prevOffsetIdx ? 34 : 0);

              if (slotScore < bestScore) {
                bestScore = slotScore;
                chosenOffsetIdx = oi;
                chosenX = bx;
                chosenY = by;
                chosenLeader = willUseLeader;
              }
            }

            // Guarantee selected object label visibility even near HUD/screen edges
            if (chosenX < -500 && cand.isSelected) {
              const clampedX = Math.max(
                10,
                Math.min(cw - cand.w - 10, cand.sx - cand.w * 0.5),
              );
              const safeTop = mobile ? 56 : 70;
              const safeBottom =
                mobile && inspectorOpen && !mobileLand && !inspectorCollapsed
                  ? ch - Math.min(ch * 0.42, 340) - cand.h - 14
                  : ch - (showBottomToolbar ? (mobile ? 70 : 84) : 12) - cand.h;
              const clampedY = Math.max(
                safeTop,
                Math.min(Math.max(safeTop, safeBottom), cand.sy - cand.h - 14),
              );
              chosenX = clampedX;
              chosenY = clampedY;
              chosenOffsetIdx = -1;
              chosenLeader =
                Math.hypot(
                  Math.max(clampedX, Math.min(cand.sx, clampedX + cand.w)) - cand.sx,
                  Math.max(clampedY, Math.min(cand.sy, clampedY + cand.h)) - cand.sy,
                ) > 14;
            }

            if (chosenX < -500) {
              setElHiddenImmediate(cand.id, el);
              continue;
            }

            const targetOx = chosenX - cand.sx;
            const targetOy = chosenY - cand.sy;
            let rec = prevRec;
            if (!rec) {
              rec = {
                offsetIdx: chosenOffsetIdx,
                targetOx,
                targetOy,
                currentOx: targetOx,
                currentOy: targetOy,
                usedLeader: chosenLeader,
                lastRenderedX: -9999,
                lastRenderedY: -9999,
                lastAlpha: 0,
              };
              labelPlacementStateMap.set(cand.id, rec);
            } else {
              if (rec.lastAlpha <= 0.01) {
                // Snaps straight to target offset when fading in from hidden
                rec.currentOx = targetOx;
                rec.currentOy = targetOy;
              }
              rec.offsetIdx = chosenOffsetIdx;
              rec.targetOx = targetOx;
              rec.targetOy = targetOy;
              rec.usedLeader = chosenLeader;
            }

            placedLabelRects.push({x: chosenX, y: chosenY, w: cand.w, h: cand.h});
            if (chosenLeader) {
              placedLeaderSegments.push({
                x1: cand.sx,
                y1: cand.sy,
                x2: Math.max(chosenX, Math.min(cand.sx, chosenX + cand.w)),
                y2: Math.max(chosenY, Math.min(cand.sy, chosenY + cand.h)),
              });
            }

            activePlacedLabels.push({
              id: cand.id,
              tone: cand.tone,
              el,
              worldNode: cand.worldNode,
              staticX: cand.staticX,
              staticY: cand.staticY,
              staticZ: cand.staticZ,
              w: cand.w,
              h: cand.h,
              baseOpacity: cand.baseOpacity,
              isSelected: cand.isSelected,
              usedLeader: chosenLeader,
              state: rec,
            });
            prevVisibleLabelIds.add(cand.id);
            placedCount++;
          }
        }

        // Per-frame smooth anchor tracking + offset damping for active <=10 labels only
        const offsetDamp = 1 - Math.exp(-14 * Math.max(0.001, dt));
        let leaderUsed = 0;

        for (let ai = 0; ai < activePlacedLabels.length; ai++) {
          const item = activePlacedLabels[ai];
          const rec = item.state;
          if (item.worldNode) {
            item.worldNode.getWorldPosition(tmpHostWorldPos);
          } else {
            tmpHostWorldPos.set(item.staticX, item.staticY, item.staticZ);
          }
          const proj = projectToScreen(tmpHostWorldPos, tmpWorldPos, cw, ch);
          if (
            !proj.visible ||
            proj.sx < 4 ||
            proj.sx > cw - 4 ||
            proj.sy < 4 ||
            proj.sy > ch - 4
          ) {
            if (rec.lastAlpha !== 0) {
              rec.lastAlpha = 0;
              item.el.style.opacity = '0';
              item.el.style.pointerEvents = 'none';
            }
            continue;
          }

          rec.currentOx += (rec.targetOx - rec.currentOx) * offsetDamp;
          rec.currentOy += (rec.targetOy - rec.currentOy) * offsetDamp;

          const drawX = Math.max(
            6,
            Math.min(cw - item.w - 6, proj.sx + rec.currentOx),
          );
          const drawY = Math.max(
            6,
            Math.min(ch - item.h - 6, proj.sy + rec.currentOy),
          );

          if (rec.lastAlpha !== item.baseOpacity) {
            rec.lastAlpha = item.baseOpacity;
            item.el.style.opacity = String(item.baseOpacity);
            item.el.style.pointerEvents = 'auto';
          }

          if (
            Math.abs(drawX - rec.lastRenderedX) > 0.12 ||
            Math.abs(drawY - rec.lastRenderedY) > 0.12
          ) {
            rec.lastRenderedX = drawX;
            rec.lastRenderedY = drawY;
            item.el.style.transform = `translate3d(${drawX.toFixed(1)}px, ${drawY.toFixed(1)}px, 0)`;
          }

          const anchorX = Math.max(drawX, Math.min(proj.sx, drawX + item.w));
          const anchorY = Math.max(drawY, Math.min(proj.sy, drawY + item.h));
          const anchorGap = Math.hypot(anchorX - proj.sx, anchorY - proj.sy);
          if (
            (item.usedLeader || anchorGap > 14) &&
            leaderUsed < MAX_CONCURRENT_LABELS_POOL
          ) {
            const lineEl = leaderLineRefs.current[leaderUsed];
            const dotEl = leaderDotRefs.current[leaderUsed];
            const strokeColor = getLeaderStrokeColor(item.tone, item.isSelected);
            if (lineEl) {
              lineEl.setAttribute('x1', proj.sx.toFixed(1));
              lineEl.setAttribute('y1', proj.sy.toFixed(1));
              lineEl.setAttribute('x2', anchorX.toFixed(1));
              lineEl.setAttribute('y2', anchorY.toFixed(1));
              lineEl.setAttribute('stroke', strokeColor);
              lineEl.style.opacity = '1';
            }
            if (dotEl) {
              dotEl.setAttribute('cx', proj.sx.toFixed(1));
              dotEl.setAttribute('cy', proj.sy.toFixed(1));
              dotEl.setAttribute('fill', strokeColor);
              dotEl.style.opacity = '1';
            }
            leaderUsed++;
          }
        }

        for (let li = leaderUsed; li < MAX_CONCURRENT_LABELS_POOL; li++) {
          const lineEl = leaderLineRefs.current[li];
          const dotEl = leaderDotRefs.current[li];
          if (lineEl && lineEl.style.opacity !== '0') lineEl.style.opacity = '0';
          if (dotEl && dotEl.style.opacity !== '0') dotEl.style.opacity = '0';
        }
      }

      scheduleNext();
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (navCancelTimer !== null) window.clearTimeout(navCancelTimer);
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheelZoom);
      controls.removeEventListener('start', cancelCameraFlight);
      controls.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      renderPass?.dispose();
      vignettePass?.dispose();
      fxaaPass?.dispose();
      composer?.dispose();
      labelSizeCache.clear();
      labelPlacementStateMap.clear();
      prevVisibleLabelIds.clear();
      activePlacedLabels.length = 0;
      for (const slot of localPlanetSlots) {
        slot.ringRadialCleanup?.();
      }
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      cameraApiRef.current = null;
    };
  }, []);

  type ObservatoryListItem =
    | {
        key: string;
        itemKind: 'landmark';
        landmark: GalacticLandmark;
        title: string;
        subtitle: string;
        categoryLabel: string;
        accentColor: string;
        matchNote?: string;
      }
    | {
        key: string;
        itemKind: 'featured';
        starIdx: number;
        system: FeaturedStarSystem;
        title: string;
        subtitle: string;
        categoryLabel: string;
        accentColor: string;
        matchNote?: string;
      };

  const featuredIndexMap = new Map<string, number>();
  FEATURED_STAR_SYSTEMS.forEach((sys, idx) => featuredIndexMap.set(sys.id, idx));

  const toLandmarkListItem = (
    lm: GalacticLandmark,
    categoryLabel: string,
  ): ObservatoryListItem => ({
    key: `lm:${lm.id}`,
    itemKind: 'landmark',
    landmark: lm,
    title: lm.label,
    subtitle: lm.regionNote ?? lm.sublabel ?? 'Objek Galaksi Bima Sakti',
    categoryLabel,
    accentColor:
      lm.tone === 'core'
        ? '#fbbf24'
        : lm.tone === 'nebula'
          ? '#f472b6'
          : lm.tone === 'cluster'
            ? '#fde047'
            : '#a78bfa',
  });

  const toFeaturedListItem = (
    sys: FeaturedStarSystem,
    categoryLabel: string,
  ): ObservatoryListItem => {
    const hzCount = sys.planets.filter((p) => p.habitableZone).length;
    return {
      key: `star:${sys.id}`,
      itemKind: 'featured',
      starIdx: featuredIndexMap.get(sys.id) ?? 0,
      system: sys,
      title: sys.name,
      subtitle: `${sys.region} · ${sys.distanceFromSunLy} · ${sys.planets.length} planet${hzCount > 0 ? ` (${hzCount} layak huni)` : ''}`,
      categoryLabel,
      accentColor: sys.color,
    };
  };

  const etaCarinaeSystem = FEATURED_STAR_SYSTEMS.find((s) => s.id === 'eta-carinae');
  const categoryItems: Record<ObservatoryCategoryId, ObservatoryListItem[]> = {
    structure: GALACTIC_LANDMARKS.filter(
      (lm) => lm.tone === 'core' || lm.tone === 'arm',
    ).map((lm) =>
      toLandmarkListItem(lm, getLandmarkCategoryLabel(lm)),
    ),
    stars: FEATURED_STAR_SYSTEMS.map((sys) =>
      toFeaturedListItem(sys, sys.isSun ? 'Tata Surya' : sys.spectralType),
    ),
    nebulae: [
      ...GALACTIC_LANDMARKS.filter((lm) => lm.tone === 'nebula').map((lm) =>
        toLandmarkListItem(lm, 'Nebula'),
      ),
      ...(etaCarinaeSystem
        ? [toFeaturedListItem(etaCarinaeSystem, 'Nebula & Bintang Masif')]
        : []),
    ],
    clusters: GALACTIC_LANDMARKS.filter((lm) => lm.tone === 'cluster').map((lm) =>
      toLandmarkListItem(lm, 'Gugus Bintang'),
    ),
    special: [
      ...GALACTIC_LANDMARKS.filter((lm) => lm.id === 'sgr-a').map((lm) =>
        toLandmarkListItem(lm, 'Pusat Galaksi · Lubang Hitam'),
      ),
      ...FEATURED_STAR_SYSTEMS.filter(
        (sys) =>
          sys.isSun ||
          Boolean(sys.binaryStar) ||
          sys.planets.some((p) => p.habitableZone),
      ).map((sys) =>
        toFeaturedListItem(
          sys,
          sys.isSun
            ? 'Tata Surya'
            : sys.binaryStar
              ? 'Bintang Ganda'
              : 'Zona Layak Huni',
        ),
      ),
    ],
  };

  const allSearchableItems: ObservatoryListItem[] = (() => {
    const seen = new Set<string>();
    const list: ObservatoryListItem[] = [];
    for (const lm of GALACTIC_LANDMARKS) {
      const item = toLandmarkListItem(lm, getLandmarkCategoryLabel(lm));
      if (!seen.has(item.key)) {
        seen.add(item.key);
        list.push(item);
      }
    }
    for (const sys of FEATURED_STAR_SYSTEMS) {
      const item = toFeaturedListItem(sys, getStarSystemCategoryLabel(sys));
      if (!seen.has(item.key)) {
        seen.add(item.key);
        list.push(item);
      }
    }
    return list;
  })();

  const displayedCatalogItems: ObservatoryListItem[] = normalizedSearch
    ? (() => {
        const tokens = tokenizeSearchQuery(normalizedSearch);
        const scored: Array<{item: ObservatoryListItem; score: number}> = [];
        for (const item of allSearchableItems) {
          if (item.itemKind === 'landmark') {
            const meta = buildLandmarkSearchMeta(item.landmark);
            const score = scoreCatalogSearchMatch(
              normalizedSearch,
              item.title,
              meta.category,
              meta.primary,
              meta.secondary,
            );
            if (score > 0) {
              scored.push({item, score});
            }
          } else {
            const meta = buildStarSystemSearchMeta(item.system);
            const score = scoreCatalogSearchMatch(
              normalizedSearch,
              item.title,
              meta.category,
              meta.primary,
              meta.secondary,
            );
            if (score > 0) {
              let matchNote: string | undefined;
              const matchedPlanet = item.system.planets.find((p) =>
                tokens.every((t) => p.name.toLowerCase().includes(t)),
              );
              if (
                matchedPlanet &&
                !tokens.every((t) => item.title.toLowerCase().includes(t))
              ) {
                matchNote = `Planet: ${matchedPlanet.name}`;
              } else if (
                item.system.binaryStar &&
                tokens.every((t) =>
                  item.system.binaryStar!.name.toLowerCase().includes(t),
                ) &&
                !tokens.every((t) => item.title.toLowerCase().includes(t))
              ) {
                matchNote = `Pasangan: ${item.system.binaryStar.name}`;
              } else if (
                !tokens.every((t) => item.title.toLowerCase().includes(t))
              ) {
                matchNote = item.system.spectralType;
              }
              scored.push({
                item: matchNote ? {...item, matchNote} : item,
                score,
              });
            }
          }
        }
        scored.sort((a, b) => b.score - a.score);
        return scored.map((entry) => entry.item);
      })()
    : categoryItems[activeCategory];

  const hasActiveInspector = Boolean(selectedLocalBody || selectedStar);
  const isLocalSystemContext =
    selectedStar?.kind === 'featured' ||
    Boolean(
      selectedLocalBody &&
        selectedLocalBody.kind !== 'landmark' &&
        selectedLocalBody.kind !== 'sgrA',
    );

  const handleResetObservatory = () => {
    setLeftPanelOpen(false);
    setLayersDrawerOpen(false);
    setMwInspectorCollapsed(false);
    setAutoRotate(true);
    setLocalTimeScale(1);
    setNebulaBrightness(25);
    setLocalOrbitLines(true);
    setLayerVisibility({stars: true, nebula: true, dust: true, labels: true});
    cameraApiRef.current?.resetView();
  };

  const handleSelectCatalogItem = (item: ObservatoryListItem) => {
    setLastSelectedCatalogKey(item.key);
    if (isMobileUi) {
      setLeftPanelOpen(false);
    }
    if (item.itemKind === 'landmark') {
      cameraApiRef.current?.focusLandmark(item.landmark.id);
    } else {
      cameraApiRef.current?.focusFeaturedStar(item.starIdx);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#02040a] text-white select-none">
      {/* Dedicated Empty WebGL Mount */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Optical Starlight Crossfade Overlay for Zero-Black Solar System Transition */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-50 bg-[radial-gradient(circle_at_center,rgba(254,240,138,0.95),rgba(251,191,36,0.65)_42%,rgba(124,58,237,0.35)_100%)] transition-opacity duration-400 ${
          warpingToSolar ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* SVG Leader-Line Pool for Collision-Shifted Labels */}
      <svg
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[9] h-full w-full ${
          hudVisible && layerVisibility.labels ? '' : 'hidden'
        }`}
      >
        {Array.from({length: MAX_CONCURRENT_LABELS_POOL}).map((_, idx) => (
          <g key={idx}>
            <line
              ref={(el) => {
                leaderLineRefs.current[idx] = el;
              }}
              x1="0"
              y1="0"
              x2="0"
              y2="0"
              stroke="rgba(125, 211, 252, 0.5)"
              strokeWidth="1"
              strokeDasharray="2 3"
              style={{opacity: 0}}
            />
            <circle
              ref={(el) => {
                leaderDotRefs.current[idx] = el;
              }}
              cx="0"
              cy="0"
              r="2.2"
              fill="rgba(125, 211, 252, 0.55)"
              style={{opacity: 0}}
            />
          </g>
        ))}
      </svg>

      {/* Projected 3D Galactic Landmarks (Interactive Observatory Badges) */}
      {GALACTIC_LANDMARKS.map((lm) => {
        const isSelected =
          (selectedLocalBody?.kind === 'landmark' &&
            selectedLocalBody.landmark.id === lm.id) ||
          (selectedLocalBody?.kind === 'sgrA' && lm.id === 'sgr-a');
        const isSearchMatch =
          normalizedSearch.length >= 2 &&
          (() => {
            const meta = buildLandmarkSearchMeta(lm);
            return (
              scoreCatalogSearchMatch(
                normalizedSearch,
                lm.label,
                meta.category,
                meta.primary,
                meta.secondary,
              ) > 0
            );
          })();

        const badgeStyle =
          lm.tone === 'core'
            ? 'rounded-lg border border-amber-300/75 bg-[#080d1d]/94 px-2.5 py-1 text-[11px] sm:text-xs font-bold tracking-wide text-amber-100 shadow-[0_2px_14px_rgba(251,191,36,0.2)] hover:border-amber-200 hover:bg-[#141c38]'
            : lm.tone === 'nebula'
              ? 'rounded-md border border-fuchsia-300/45 bg-[#120922]/90 px-2 py-0.5 text-[11px] font-semibold text-fuchsia-100 shadow-md hover:border-fuchsia-300 hover:bg-[#21103d]'
              : lm.tone === 'cluster'
                ? 'rounded-md border border-amber-200/40 bg-[#070d1d]/90 px-2 py-0.5 text-[11px] font-medium text-amber-50 shadow-md hover:border-amber-200 hover:bg-[#141c38]'
                : 'rounded border-l-2 border-y-0 border-r-0 border-sky-300/55 bg-[#050914]/75 px-2 py-0.5 text-[10.5px] sm:text-[11px] font-semibold tracking-[0.12em] text-sky-200/90 uppercase shadow-sm hover:border-sky-300 hover:bg-[#0d1733]/90 hover:text-white';

        const stateStyle = isSelected
          ? 'z-20 ring-1 ring-sky-300/90 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
          : isSearchMatch
            ? 'z-[15] ring-1 ring-indigo-300/80'
            : 'z-10';

        return (
          <button
            key={lm.id}
            ref={(el) => {
              landmarkLabelRefs.current[lm.id] = el;
            }}
            type="button"
            onClick={() => cameraApiRef.current?.focusLandmark(lm.id)}
            style={{
              opacity: 0,
              pointerEvents: 'none',
              transform: 'translate3d(-999px, -999px, 0)',
            }}
            className={`absolute top-0 left-0 inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-opacity duration-150 ${badgeStyle} ${stateStyle} ${
              hudVisible && layerVisibility.labels ? '' : 'hidden'
            }`}
          >
            {lm.tone === 'core' && (
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rotate-45 bg-amber-300 ring-2 ring-amber-300/30"
              />
            )}
            {lm.tone === 'nebula' && (
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-fuchsia-300/85 shadow-[0_0_6px_rgba(232,121,249,0.65)]"
              />
            )}
            {lm.tone === 'cluster' && (
              <CircleDot className="h-3 w-3 shrink-0 text-amber-200/85" />
            )}
            <span>{lm.label}</span>
            {lm.sublabel && (
              <span className="ml-0.5 text-[10px] font-medium text-amber-200/80">
                · {lm.sublabel}
              </span>
            )}
          </button>
        );
      })}

      {/* Projected Clickable Badges for Important Star Systems */}
      {FEATURED_STAR_SYSTEMS.map((sys, idx) => {
        if (sys.isSun) return null;
        const isSelected =
          selectedStar?.kind === 'featured' && selectedStar.system.id === sys.id;
        const isSearchMatch =
          normalizedSearch.length >= 2 &&
          (() => {
            const meta = buildStarSystemSearchMeta(sys);
            return (
              scoreCatalogSearchMatch(
                normalizedSearch,
                sys.name,
                meta.category,
                meta.primary,
                meta.secondary,
              ) > 0
            );
          })();
        const starTierStyle = sys.isPriorityExoplanet
          ? 'border-sky-300/38 bg-[#060b18]/90 px-2 py-0.5 text-[11px] font-semibold text-slate-100 shadow hover:border-amber-300 hover:bg-[#131e40]'
          : 'border-white/20 bg-[#060b18]/82 px-1.5 py-0.5 text-[11px] font-medium text-slate-200/90 shadow-sm hover:border-sky-300/70 hover:bg-[#101a38]';
        const stateStyle = isSelected
          ? 'z-20 border-sky-300/85 bg-[#0f1d3d]/95 text-white ring-1 ring-sky-300/85 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
          : isSearchMatch
            ? 'z-[15] border-indigo-300/80 bg-[#121a3c]/95 text-white ring-1 ring-indigo-300/80'
            : 'z-10';

        return (
          <button
            key={sys.id}
            ref={(el) => {
              featuredLabelRefs.current[sys.id] = el;
            }}
            type="button"
            onClick={() => cameraApiRef.current?.focusFeaturedStar(idx)}
            style={{
              opacity: 0,
              pointerEvents: 'none',
              transform: 'translate3d(-999px, -999px, 0)',
            }}
            className={`absolute top-0 left-0 inline-flex cursor-pointer items-center gap-1.5 rounded-md border whitespace-nowrap transition-opacity duration-150 ${starTierStyle} ${stateStyle} ${
              hudVisible && layerVisibility.labels ? '' : 'hidden'
            }`}
          >
            {sys.isPriorityExoplanet ? (
              <Sparkles className="h-2.5 w-2.5 shrink-0 text-amber-300" />
            ) : (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full opacity-85"
                style={{backgroundColor: sys.color}}
              />
            )}
            <span>{sys.name}</span>
          </button>
        );
      })}

      {/* Projected 3D Sun Callout Badge */}
      <button
        ref={labelRef}
        type="button"
        onClick={() => cameraApiRef.current?.enterSunTransition()}
        style={{
          opacity: 0,
          pointerEvents: 'none',
          transform: 'translate3d(-999px, -999px, 0)',
        }}
        className={`absolute top-0 left-0 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/75 bg-[#060b18]/94 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-amber-200 shadow-lg whitespace-nowrap transition-opacity duration-150 hover:bg-amber-500 hover:text-slate-950 ${
          selectedStar?.kind === 'featured' && selectedStar.system.isSun
            ? 'z-20 ring-1 ring-sky-300/85'
            : normalizedSearch.length >= 2 &&
                (() => {
                  const sunSys = FEATURED_STAR_SYSTEMS[SUN_INDEX];
                  const meta = buildStarSystemSearchMeta(sunSys);
                  return (
                    scoreCatalogSearchMatch(
                      normalizedSearch,
                      sunSys.name,
                      meta.category,
                      meta.primary,
                      meta.secondary,
                    ) > 0
                  );
                })()
              ? 'z-[15] ring-1 ring-indigo-300/80'
              : 'z-10'
        } ${hudVisible && layerVisibility.labels ? '' : 'hidden'}`}
      >
        <Sun className="h-3.5 w-3.5 shrink-0" />
        <span>Matahari (Tata Surya)</span>
      </button>

      {/* Compact Non-Obstructive Galaxy Navigation Feedback Indicator (Stage G3) */}
      {hudVisible &&
        !warpingToSolar &&
        navFeedback &&
        !(isMobileUi && !isMobileLandscape && leftPanelOpen) && (
          <div
            ref={navFeedbackRef}
            role="status"
            aria-live="polite"
            className={`pointer-events-auto fixed z-[34] flex items-center gap-2 rounded-xl border border-sky-300/25 bg-[#060b18]/92 px-2.5 py-1.5 text-[11px] text-slate-100 shadow-xl backdrop-blur-md ${
              isMobileUi
                ? isMobileLandscape
                  ? 'top-11 left-2 max-w-[min(54vw,360px)]'
                  : 'top-12 left-1/2 max-w-[calc(100vw-16px)] -translate-x-1/2'
                : leftPanelOpen && hasActiveInspector
                  ? 'top-16 left-1/2 max-w-[min(36vw,340px)] -translate-x-1/2'
                  : 'top-16 left-1/2 max-w-[min(90vw,440px)] -translate-x-1/2'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${
                navFeedback.status === 'flying'
                  ? 'animate-pulse bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.85)]'
                  : navFeedback.status === 'focused'
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                    : navFeedback.status === 'manual'
                      ? 'bg-amber-300'
                      : 'bg-slate-400'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-bold text-white">
                  {navFeedback.targetName}
                </span>
                <span className="hidden shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-sky-200 sm:inline">
                  {navFeedback.targetCategory}
                </span>
              </div>
              <p className="truncate text-[10px] text-slate-300">
                <span className="sm:hidden">{navFeedback.targetCategory} · </span>
                <span>
                  {navFeedback.status === 'flying'
                    ? navFeedback.hasActiveTarget
                      ? 'Menuju objek...'
                      : 'Mengatur perspektif...'
                    : navFeedback.status === 'focused'
                      ? 'Fokus aktif · Bebas orbit & zoom'
                      : navFeedback.status === 'manual'
                        ? 'Kontrol manual · Fokus aktif'
                        : 'Transisi dihentikan'}
                </span>
              </p>
            </div>
            {navFeedback.hasActiveTarget && (
              <button
                type="button"
                onClick={() => cameraApiRef.current?.focusOverview()}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/[0.08] px-2 py-1 text-[10px] font-semibold text-sky-200 transition-colors hover:border-sky-300/60 hover:bg-[#14234c] hover:text-white"
              >
                <Compass className="h-3 w-3" />
                <span>Overview</span>
              </button>
            )}
          </div>
        )}

      {/* Visible Texture Loading Indicator */}
      {hudVisible && mwLoadingTextureName && (
        <div
          className={`pointer-events-none fixed left-1/2 z-[70] -translate-x-1/2 ${
            isMobileUi
              ? navFeedback
                ? 'top-24'
                : 'top-12'
              : navFeedback
                ? 'top-28'
                : 'top-16'
          }`}
        >
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/45 bg-[#060b18]/94 px-3 py-1 text-[11px] font-semibold text-sky-200 shadow-xl">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-300" />
            <span>Memuat tekstur {mwLoadingTextureName}...</span>
          </div>
        </div>
      )}

      {/* Standalone corner Restore UI button if rendered outside modal */}
      {!onToggleHud && !hudVisible && (
        <button
          type="button"
          onClick={toggleHud}
          className={`fixed z-40 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-300/25 bg-[#060b18]/92 font-semibold text-white shadow-xl hover:border-sky-300 hover:bg-[#131d3b] ${
            isMobileUi
              ? 'top-2 right-2 min-h-[34px] px-2.5 py-1 text-[11px]'
              : 'top-3 right-3 min-h-[40px] px-3.5 py-2 text-xs'
          }`}
        >
          <Eye className="h-3.5 w-3.5 text-sky-300" />
          <span>Tampilkan Menu</span>
        </button>
      )}

      {/* TOP-LEFT OBSERVATORY NAVIGATION BAR (Menu · Reset Camera · Galactic Center · Pause/Resume) */}
      {hudVisible && (
        <div
          className={`pointer-events-none fixed z-35 flex flex-wrap items-center gap-1.5 ${
            isMobileUi
              ? 'top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] max-w-[calc(100vw-165px)]'
              : 'top-4 left-4 max-w-[calc(100vw-290px)]'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setLeftPanelOpen((prev) => {
                const next = !prev;
                spaceAudio.playTogglePanel(next);
                return next;
              });
            }}
            aria-label={leftPanelOpen ? 'Tutup panel navigasi galaksi' : 'Buka panel navigasi galaksi'}
            className={`pointer-events-auto inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border shadow-lg transition-colors ${
              isMobileUi ? 'h-8 px-2.5 text-[11px]' : 'h-9 px-3 text-xs'
            } font-semibold ${
              leftPanelOpen
                ? 'border-sky-400/70 bg-[#14224a] text-sky-100'
                : 'border-white/15 bg-[#060b18]/92 text-slate-100 hover:border-sky-300/45 hover:bg-[#0d1730]'
            }`}
          >
            {leftPanelOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
            <span className={isMobileUi ? 'hidden min-[430px]:inline' : ''}>Menu</span>
          </button>

          <button
            type="button"
            onClick={handleResetObservatory}
            title="Reset Kamera ke Perspektif Elevated"
            aria-label="Reset Kamera Galaksi"
            className={`pointer-events-auto inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#060b18]/92 font-semibold text-slate-100 shadow-lg transition-colors hover:border-amber-300/50 hover:bg-[#0d1730] ${
              isMobileUi ? 'h-8 w-8 min-[430px]:w-auto min-[430px]:px-2.5 text-[11px]' : 'h-9 px-3 text-xs'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
            <span className={isMobileUi ? 'hidden min-[430px]:inline' : ''}>
              Reset Kamera
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isMobileUi) setLeftPanelOpen(false);
              cameraApiRef.current?.focusSgrA();
            }}
            title="Fokus ke Pusat Galaksi (Sagittarius A*)"
            aria-label="Fokus ke Pusat Galaksi"
            className={`pointer-events-auto inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#060b18]/92 font-semibold text-slate-100 shadow-lg transition-colors hover:border-sky-300/55 hover:bg-[#0d1730] ${
              isMobileUi ? 'h-8 w-8 min-[430px]:w-auto min-[430px]:px-2.5 text-[11px]' : 'h-9 px-3 text-xs'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5 text-sky-300" />
            <span className={isMobileUi ? 'hidden min-[430px]:inline' : ''}>
              Pusat Galaksi
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAutoRotate((prev) => {
                const next = !prev;
                spaceAudio.playUiToggle(next);
                return next;
              });
            }}
            aria-label={autoRotate ? 'Jeda rotasi galaksi' : 'Putar rotasi galaksi'}
            className={`pointer-events-auto inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border font-semibold shadow-lg transition-colors ${
              isMobileUi ? 'h-8 px-2.5 text-[11px]' : 'h-9 px-3 text-xs'
            } ${
              autoRotate
                ? 'border-sky-400/50 bg-[#121e44]/95 text-sky-100 hover:bg-[#1a2b5e]'
                : 'border-white/15 bg-[#060b18]/92 text-slate-200 hover:border-white/30'
            }`}
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{autoRotate ? 'Jeda' : 'Putar'}</span>
          </button>

          {!onToggleHud && (
            <button
              type="button"
              onClick={toggleHud}
              aria-label="Sembunyikan antarmuka"
              className={`pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#060b18]/92 font-semibold text-slate-100 shadow-lg hover:border-sky-300/45 ${
                isMobileUi ? 'h-8 px-2 text-[11px]' : 'h-9 px-3 text-xs'
              }`}
            >
              <EyeOff className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden md:inline">Sembunyikan UI</span>
            </button>
          )}
        </div>
      )}

      {/* LEFT COLLAPSIBLE SCIENTIFIC NAVIGATION PANEL */}
      {hudVisible && leftPanelOpen && (
        <aside
          aria-label="Panel Navigasi Observatorium Galaksi"
          className={`pointer-events-auto fixed z-[75] flex flex-col overflow-hidden rounded-2xl border border-sky-300/20 bg-[#060b18]/95 text-white shadow-2xl ${
            isMobileUi
              ? isMobileLandscape
                ? 'top-12 left-2 bottom-2 w-[min(46vw,310px)]'
                : 'top-12 left-2 bottom-2 w-[min(86vw,316px)]'
              : 'top-16 left-4 bottom-20 w-[312px]'
          }`}
        >
          {/* Panel Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-sky-300 uppercase">
                Observatorium Galaksi
              </p>
              <h2 className="truncate font-[var(--font-display)] text-xs font-bold text-white sm:text-sm">
                Bima Sakti · Navigasi Ilmiah
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                spaceAudio.playTogglePanel(false);
                setLeftPanelOpen(false);
              }}
              aria-label="Tutup panel navigasi"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Search Field */}
          <div className="shrink-0 border-b border-white/10 px-3 py-2">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && displayedCatalogItems.length > 0) {
                    e.preventDefault();
                    handleSelectCatalogItem(displayedCatalogItems[0]);
                  } else if (e.key === 'Escape' && searchQuery) {
                    e.preventDefault();
                    setSearchQuery('');
                  }
                }}
                placeholder="Cari objek, kategori, planet..."
                aria-label="Cari objek di Galaksi Bima Sakti"
                className="w-full rounded-xl border border-white/15 bg-[#0a1228] py-1.5 pr-7 pl-8 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2 inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded text-slate-400 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* 5 Object Categories */}
            <div className="mt-2 grid grid-cols-5 gap-1">
              {(
                [
                  {id: 'structure', label: 'Struktur', icon: Compass},
                  {id: 'stars', label: 'Bintang', icon: Star},
                  {id: 'nebulae', label: 'Nebula', icon: Sparkles},
                  {id: 'clusters', label: 'Gugus', icon: CircleDot},
                  {id: 'special', label: 'Khusus', icon: Orbit},
                ] as const
              ).map((cat) => {
                const Icon = cat.icon;
                const active = !normalizedSearch && activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      spaceAudio.playUiTabSwitch();
                      setSearchQuery('');
                      setActiveCategory(cat.id);
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border px-1 py-1.5 text-[10px] font-semibold transition-colors ${
                      active
                        ? 'border-sky-400/60 bg-[#14234c] text-sky-100'
                        : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1]'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Catalog + Layer & Camera Foundation */}
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-3 text-xs">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                <span>
                  {normalizedSearch
                    ? `Hasil Pencarian (${displayedCatalogItems.length})`
                    : activeCategory === 'structure'
                      ? 'Struktur Galaksi'
                      : activeCategory === 'stars'
                        ? `Sistem Bintang (${displayedCatalogItems.length})`
                        : activeCategory === 'nebulae'
                          ? 'Nebula & Kawasan Gas'
                          : activeCategory === 'clusters'
                            ? 'Gugus Bintang'
                            : 'Objek Khusus & Layak Huni'}
                </span>
                {normalizedSearch && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="cursor-pointer font-semibold text-sky-300 normal-case hover:text-sky-200"
                  >
                    Reset cari
                  </button>
                )}
              </div>

              {displayedCatalogItems.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-[11px] text-slate-300">
                  <p>
                    Tidak ditemukan objek astronomi untuk &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Coba nama objek (mis. Sagittarius A*, Carina, Orion, Kepler-452) atau kategori (Nebula, Gugus, Bintang Ganda).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    <X className="h-3 w-3" />
                    <span>Bersihkan Pencarian</span>
                  </button>
                </div>
              ) : (
                <ul className="space-y-1">
                  {displayedCatalogItems.map((item) => {
                    const isActive =
                      lastSelectedCatalogKey === item.key ||
                      (item.itemKind === 'featured'
                        ? selectedStar?.kind === 'featured' &&
                          selectedStar.system.id === item.system.id
                        : (selectedLocalBody?.kind === 'landmark' &&
                            selectedLocalBody.landmark.id === item.landmark.id) ||
                          (selectedLocalBody?.kind === 'sgrA' &&
                            item.landmark.id === 'sgr-a'));
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          onClick={() => handleSelectCatalogItem(item)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                            isActive
                              ? 'border-sky-400/75 bg-[#14234c] text-white ring-1 ring-sky-400/45'
                              : 'border-white/10 bg-white/[0.04] text-slate-200 hover:border-sky-300/35 hover:bg-white/[0.09]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="inline-block h-2 w-2 shrink-0 rounded-full"
                                style={{backgroundColor: item.accentColor}}
                              />
                              <span className="truncate text-[11px] font-bold text-white">
                                {item.title}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate pl-3.5 text-[10px] font-medium text-sky-200/85">
                              {item.categoryLabel}
                            </p>
                            <p className="truncate pl-3.5 text-[10px] text-slate-400">
                              {item.subtitle}
                              {item.matchNote ? ` · ${item.matchNote}` : ''}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              isActive
                                ? 'bg-sky-500/25 text-sky-100'
                                : 'text-sky-300'
                            }`}
                          >
                            {isActive ? 'Aktif' : 'Fokus →'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Layer Visibility Controls */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <button
                type="button"
                onClick={() => {
                  setLayersDrawerOpen((v) => {
                    const next = !v;
                    spaceAudio.playUiAccordion(next);
                    return next;
                  });
                }}
                className="flex w-full cursor-pointer items-center justify-between text-left text-[11px] font-semibold text-slate-200"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" />
                  <span>Visibilitas Lapisan & Nebula</span>
                </span>
                <span className="text-[10px] text-slate-400">
                  {layersDrawerOpen ? 'Tutup ▲' : 'Buka ▼'}
                </span>
              </button>

              {layersDrawerOpen && (
                <div className="mt-2.5 space-y-2.5 border-t border-white/10 pt-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        {key: 'stars', label: 'Bintang'},
                        {key: 'nebula', label: 'Nebula'},
                        {key: 'dust', label: 'Debu Galaksi'},
                        {key: 'labels', label: 'Label Objek'},
                      ] as const
                    ).map((layer) => {
                      const active = layerVisibility[layer.key];
                      return (
                        <button
                          key={layer.key}
                          type="button"
                          onClick={() => {
                            setLayerVisibility((prev) => {
                              const nextVal = !prev[layer.key];
                              spaceAudio.playUiToggle(nextVal);
                              return {...prev, [layer.key]: nextVal};
                            });
                          }}
                          className={`cursor-pointer rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
                            active
                              ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
                              : 'border-white/10 bg-white/[0.04] text-slate-400'
                          }`}
                        >
                          {layer.label}: {active ? 'ON' : 'OFF'}
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px]">
                      <label htmlFor="mw-panel-nebula-slider" className="text-slate-300">
                        Kecerahan Kabut / Nebula
                      </label>
                      <span className="font-mono font-bold text-sky-200 tabular-nums">
                        {nebulaBrightness}%
                      </span>
                    </div>
                    <input
                      id="mw-panel-nebula-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={nebulaBrightness}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        spaceAudio.playSliderTick(v / 100);
                        setNebulaBrightness(v);
                      }}
                      className="h-1.5 w-full cursor-pointer accent-sky-400"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-1.5 border-t border-white/10 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLocalOrbitLines((v) => {
                          const next = !v;
                          spaceAudio.playUiToggle(next);
                          return next;
                        });
                      }}
                      className={`cursor-pointer rounded-md px-2 py-1 text-[10px] font-semibold ${
                        localOrbitLines
                          ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      Orbit Lokal: {localOrbitLines ? 'ON' : 'OFF'}
                    </button>
                    <div className="flex items-center gap-1">
                      {([1, 10, 100] as const).map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => {
                            spaceAudio.playPresetSelect('variant');
                            setLocalTimeScale(spd);
                          }}
                          className={`cursor-pointer rounded-md px-1.5 py-1 text-[10px] font-bold ${
                            localTimeScale === spd
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Camera Perspective Presets & Live Camera Coordinates Foundation */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <Camera className="h-3 w-3 text-sky-300" />
                  <span>Perspektif Galaksi</span>
                </span>
                <span className="font-mono font-normal text-slate-400 normal-case tabular-nums">
                  Elevasi {cameraTelemetry.elevDeg}° · {cameraTelemetry.camDistUnits} u
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    {id: 'elevated', label: 'Elevated'},
                    {id: 'face-on', label: 'Face-on'},
                    {id: 'edge-on', label: 'Edge-on'},
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => cameraApiRef.current?.setCameraPreset(preset.id)}
                    className={`cursor-pointer rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
                      cameraPreset === preset.id
                        ? 'border-sky-400/65 bg-[#14234c] text-sky-100'
                        : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preserved Mode & Solar System Shortcuts */}
          <div className="grid shrink-0 grid-cols-2 gap-1.5 border-t border-white/10 p-2.5">
            <button
              type="button"
              onClick={() => {
                spaceAudio.playModeSwitch();
                setLeftPanelOpen(false);
                onBackToModes();
              }}
              className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/[0.12]"
            >
              <Compass className="h-3.5 w-3.5 text-sky-300" />
              <span>Pilih Mode</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isMobileUi) setLeftPanelOpen(false);
                cameraApiRef.current?.focusSun();
              }}
              className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/18 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/30"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Cari Matahari</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLeftPanelOpen(false);
                cameraApiRef.current?.enterSunTransition();
              }}
              className="col-span-2 inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500 hover:text-slate-950"
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Masuk ke Tata Surya</span>
            </button>
          </div>
        </aside>
      )}

      {/* Selected Local Planet / Moon / Asteroid / Black Hole Inspector Card */}
      {hudVisible && selectedLocalBody && (
        <aside
          aria-label="Informasi Objek Sistem"
          className={
            isMobileUi
              ? isMobileLandscape
                ? mwInspectorCollapsed
                  ? 'pointer-events-auto fixed top-12 right-2 z-[60] flex w-[min(42vw,300px)] flex-col overflow-hidden rounded-2xl border border-sky-300/20 bg-[#060b18]/96 text-white shadow-2xl'
                  : 'pointer-events-auto fixed top-12 right-2 bottom-2 z-[60] flex w-[min(42vw,320px)] flex-col overflow-hidden rounded-2xl border border-sky-300/20 bg-[#060b18]/96 text-white shadow-2xl'
                : mwInspectorCollapsed
                  ? 'pointer-events-auto fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[60] mx-auto flex max-w-[340px] flex-col overflow-hidden rounded-2xl border border-sky-300/20 bg-[#060b18]/96 text-white shadow-2xl'
                  : 'pointer-events-auto fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[60] flex max-h-[42dvh] flex-col overflow-hidden rounded-2xl border border-sky-300/20 bg-[#060b18]/96 text-white shadow-2xl'
              : 'pointer-events-auto fixed top-16 right-2 z-30 flex max-h-[calc(100dvh-165px)] w-[304px] flex-col overflow-hidden rounded-2xl border border-sky-300/20 bg-[#060b18]/96 text-white shadow-2xl sm:top-16 sm:right-4 sm:w-[356px]'
          }
        >
          {selectedLocalBody.kind === 'planet' && (
            <>
              {/* Planet Inspector Header */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
                    <div
                      className="h-8 w-8 rounded-full shadow-inner ring-1 ring-white/25"
                      style={{
                        background: `radial-gradient(circle at 32% 30%, #ffffff55, ${selectedLocalBody.spec.color} 52%, #090d1a 96%)`,
                      }}
                    />
                    {selectedLocalBody.spec.hasRings && (
                      <div className="pointer-events-none absolute h-2.5 w-10 -rotate-12 rounded-full border-2 border-amber-200/75" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-[var(--font-display)] text-xs font-bold text-white sm:text-sm">
                      {selectedLocalBody.spec.name}
                    </h3>
                    <p className="truncate text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
                      {selectedLocalBody.spec.type} · {selectedLocalBody.system.name}
                    </p>
                    {mwLoadingTextureName === selectedLocalBody.spec.name && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-sky-300">
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        <span>Memuat tekstur...</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      cameraApiRef.current?.focusLocalPlanet(selectedLocalBody.planetIdx)
                    }
                    title="Fokus kamera"
                    aria-label="Fokus kamera ke planet"
                    className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-sky-200 hover:bg-[#28018a] hover:text-white ${
                      isMobileUi ? 'h-8 w-8' : 'h-7 w-7'
                    }`}
                  >
                    <Focus className="h-3.5 w-3.5" />
                  </button>
                  {isMobileUi && (
                    <button
                      type="button"
                      onClick={() => {
                        setMwInspectorCollapsed((c) => {
                          const next = !c;
                          spaceAudio.playTogglePanel(!next);
                          return next;
                        });
                      }}
                      title={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      aria-label={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
                    >
                      {!isMobileLandscape ? (
                        mwInspectorCollapsed ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )
                      ) : mwInspectorCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => cameraApiRef.current?.backToStarSystem()}
                    title="Kembali ke Bintang Induk"
                    aria-label="Tutup info planet"
                    className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white ${
                      isMobileUi ? 'h-8 w-8' : 'h-7 w-7'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {(!isMobileUi || !mwInspectorCollapsed) && (
                <>
              {/* Quick Return & Prev/Next Planet Switcher */}
              <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-white/10 bg-white/[0.02] px-3 py-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => cameraApiRef.current?.backToStarSystem()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-semibold text-slate-200 hover:bg-[#28018a] hover:text-white"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Sistem {selectedLocalBody.system.name}</span>
                </button>
                {selectedLocalBody.system.planets.length > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const total = selectedLocalBody.system.planets.length;
                        const prev =
                          (selectedLocalBody.planetIdx - 1 + total) % total;
                        cameraApiRef.current?.focusLocalPlanet(prev);
                      }}
                      aria-label="Planet sebelumnya"
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-white/10 text-slate-200 hover:bg-white/20"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono text-[10px] text-slate-300">
                      {selectedLocalBody.planetIdx + 1}/
                      {selectedLocalBody.system.planets.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const total = selectedLocalBody.system.planets.length;
                        const next = (selectedLocalBody.planetIdx + 1) % total;
                        cameraApiRef.current?.focusLocalPlanet(next);
                      }}
                      aria-label="Planet berikutnya"
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-white/10 text-slate-200 hover:bg-white/20"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* 3 Tabs matching Solar Inspector */}
              <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-white/10 bg-white/[0.03] p-1">
                {(
                  [
                    {id: 'overview', label: 'Overview', icon: Globe},
                    {id: 'orbit', label: 'Fisika & Orbit', icon: Orbit},
                    {id: 'surface', label: 'Tekstur & Lapisan', icon: Layers},
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = localInspectorTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        spaceAudio.playUiTabSwitch();
                        setLocalInspectorTab(t.id);
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#28018a] text-white ring-1 ring-sky-400/50'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-2.5 py-2 text-[11px] sm:px-3 sm:py-2.5 sm:text-xs">
                {localInspectorTab === 'overview' && (
                  <>
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      {selectedLocalBody.detail.description}
                    </p>
                    <dl className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <div>
                        <dt className="text-[10px] text-slate-400">Ukuran / Diameter</dt>
                        <dd className="font-mono font-semibold text-white">
                          {selectedLocalBody.spec.sizeLabel}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] text-slate-400">Massa Perkiraan</dt>
                        <dd className="font-mono font-semibold text-amber-200 tabular-nums">
                          {selectedLocalBody.detail.massEarth >= 10
                            ? `${selectedLocalBody.detail.massEarth.toFixed(1)} M⊕`
                            : `${selectedLocalBody.detail.massEarth.toFixed(2)} M⊕`}
                          <span className="block text-[9px] text-slate-400">
                            {formatSci(selectedLocalBody.detail.massKg, 2)} kg
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] text-slate-400">Suhu Permukaan</dt>
                        <dd className="font-mono font-semibold text-orange-200 tabular-nums">
                          {selectedLocalBody.detail.surfaceTempK} K (
                          {selectedLocalBody.detail.surfaceTempC} °C)
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] text-slate-400">Gravitasi Permukaan</dt>
                        <dd className="font-mono font-semibold text-sky-200 tabular-nums">
                          {selectedLocalBody.detail.surfaceGravityMs2.toFixed(2)} m/s² (
                          {selectedLocalBody.detail.surfaceGravityEarthG.toFixed(2)} g)
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[10px] text-slate-400">Jarak dari Bintang</dt>
                        <dd className="font-mono font-semibold text-white">
                          {selectedLocalBody.spec.distanceLabel}
                        </dd>
                      </div>
                      <div className="col-span-2 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Zona Layak Huni</span>
                          <span
                            className={`font-bold ${
                              selectedLocalBody.spec.habitableZone
                                ? 'text-emerald-300'
                                : 'text-rose-300'
                            }`}
                          >
                            {selectedLocalBody.spec.habitableZone
                              ? 'YA (Layak Huni)'
                              : 'TIDAK'}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Indeks Kemiripan Bumi</span>
                          <span className="font-mono font-bold text-sky-300">
                            {selectedLocalBody.detail.esiPct}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400"
                            style={{
                              width: `${selectedLocalBody.detail.esiPct}%`,
                            }}
                          />
                        </div>
                      </div>
                    </dl>
                  </>
                )}

                {localInspectorTab === 'orbit' && (
                  <div className="space-y-2">
                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase">
                        Jarak ke {selectedLocalBody.system.name}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-white">
                        {selectedLocalBody.spec.distanceLabel}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">
                          Kecepatan Orbit
                        </span>
                        <span className="font-mono text-xs font-bold text-sky-300">
                          {selectedLocalBody.detail.orbitalVelocityKmS.toFixed(2)} km/s
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-sky-300/90">
                        {selectedLocalBody.detail.formulas.orbitalVelocity}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">
                          Periode Orbit (Kepler III)
                        </span>
                        <span className="font-mono text-xs font-bold text-violet-200">
                          {selectedLocalBody.detail.orbitalPeriodDays >= 730
                            ? `${selectedLocalBody.detail.orbitalPeriodYears.toFixed(2)} tahun`
                            : `${selectedLocalBody.detail.orbitalPeriodDays.toFixed(1)} hari`}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-violet-300/90">
                        {selectedLocalBody.detail.formulas.keplerPeriod}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">
                          Kecepatan Lepas & Gravitasi
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-emerald-300">
                        {selectedLocalBody.detail.formulas.escapeVelocity}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-emerald-200/90">
                        {selectedLocalBody.detail.formulas.surfaceGravity}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase">
                        Kesetimbangan Suhu Radiatif
                      </span>
                      <p className="mt-1 font-mono text-[10px] text-orange-300">
                        {selectedLocalBody.detail.formulas.temperature}
                      </p>
                    </div>
                  </div>
                )}

                {localInspectorTab === 'surface' && (
                  <div className="space-y-2.5">
                    <dl className="space-y-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <div>
                        <dt className="text-[10px] text-slate-400">Jenis Permukaan & Tekstur</dt>
                        <dd className="font-semibold text-white">
                          {selectedLocalBody.detail.surfaceTypeLabel}
                        </dd>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <dt className="text-[10px] text-slate-400">Status Air / Es</dt>
                          <dd className="font-semibold text-sky-300">
                            {selectedLocalBody.detail.waterStatus}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] text-slate-400">Tekanan Atmosfer</dt>
                          <dd className="font-mono font-semibold text-slate-200">
                            {selectedLocalBody.detail.pressureLabel}
                          </dd>
                        </div>
                      </div>
                    </dl>

                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                      <p className="mb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                        Grafik Komposisi Lapisan
                      </p>
                      <div className="space-y-1.5 text-[11px]">
                        {[
                          {
                            label: 'Inti Besi / Logam',
                            pct: selectedLocalBody.detail.composition.corePct,
                            cls: 'bg-amber-400',
                          },
                          {
                            label: 'Mantel Silikat / Es',
                            pct: selectedLocalBody.detail.composition.mantlePct,
                            cls: 'bg-orange-500',
                          },
                          {
                            label: 'Kerak & Permukaan',
                            pct: selectedLocalBody.detail.composition.crustPct,
                            cls: 'bg-stone-400',
                          },
                          {
                            label: 'Atmosfer & Gas',
                            pct: selectedLocalBody.detail.composition.atmoPct,
                            cls: 'bg-sky-400',
                          },
                        ].map((row) => (
                          <div key={row.label}>
                            <div className="flex justify-between text-[10px] text-slate-300">
                              <span>{row.label}</span>
                              <span className="font-mono font-bold">{row.pct}%</span>
                            </div>
                            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                className={`h-full rounded-full ${row.cls}`}
                                style={{width: `${row.pct}%`}}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {selectedLocalBody.detail.hasCutaway && (
                      <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                        <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
                          Diagram Struktur Interior
                        </p>
                        <div className="flex items-center gap-3">
                          <svg
                            viewBox="0 0 120 120"
                            className="h-20 w-20 shrink-0"
                            aria-label={`Struktur ${selectedLocalBody.spec.name}`}
                          >
                            <circle
                              cx="60"
                              cy="60"
                              r="56"
                              fill="none"
                              stroke="#38bdf8"
                              strokeOpacity="0.45"
                              strokeWidth="2.5"
                            />
                            <circle
                              cx="60"
                              cy="60"
                              r="52"
                              fill={selectedLocalBody.spec.color}
                            />
                            <path d="M 60,60 L 60,8 A 52,52 0 0,1 112,60 Z" fill="#64748b" />
                            <path d="M 60,60 L 60,12 A 48,48 0 0,1 108,60 Z" fill="#c2410c" />
                            <path d="M 60,60 L 60,30 A 30,30 0 0,1 90,60 Z" fill="#f59e0b" />
                            <path d="M 60,60 L 60,44 A 16,16 0 0,1 76,60 Z" fill="#fef08a" />
                          </svg>
                          <ul className="space-y-1 text-[10px] text-slate-300">
                            <li className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-yellow-200" />
                              <span>Inti Dalam (Padat)</span>
                            </li>
                            <li className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              <span>Inti Luar (Cair)</span>
                            </li>
                            <li className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-orange-700" />
                              <span>Mantel Batuan</span>
                            </li>
                            <li className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-slate-400" />
                              <span>Kerak & Permukaan</span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap gap-2 border-t border-white/10 p-2.5">
                {selectedLocalBody.system.isSun && (
                  <button
                    type="button"
                    onClick={() => cameraApiRef.current?.enterSunTransition()}
                    className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-2.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>Masuk Tata Surya Penuh</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => cameraApiRef.current?.backToStarSystem()}
                  className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#28018a]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Lihat Sistem</span>
                </button>
              </div>
                </>
              )}
            </>
          )}

          {selectedLocalBody.kind === 'moon' && (
            <>
              <div className="flex shrink-0 items-start justify-between gap-2 border-b border-white/10 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
                    Satelit Alami · Mengorbit {selectedLocalBody.moon.parentName}
                  </p>
                  <h3 className="mt-0.5 truncate font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
                    {selectedLocalBody.moon.name}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {isMobileUi && (
                    <button
                      type="button"
                      onClick={() => {
                        setMwInspectorCollapsed((c) => {
                          const next = !c;
                          spaceAudio.playTogglePanel(!next);
                          return next;
                        });
                      }}
                      title={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      aria-label={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
                    >
                      {!isMobileLandscape ? (
                        mwInspectorCollapsed ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )
                      ) : mwInspectorCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => cameraApiRef.current?.backToStarSystem()}
                    aria-label="Kembali ke sistem bintang"
                    className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white ${
                      isMobileUi ? 'h-8 w-8' : 'h-7 w-7'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {(!isMobileUi || !mwInspectorCollapsed) && (
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 text-[11px] sm:p-3.5 sm:text-xs">
                  <p className="leading-relaxed text-slate-300">
                    {selectedLocalBody.moon.description}
                  </p>
                  <dl className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div>
                      <dt className="text-[10px] text-slate-400">Diameter</dt>
                      <dd className="font-mono font-semibold text-white">
                        {selectedLocalBody.moon.diameterKm.toLocaleString('id-ID')} km
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Massa</dt>
                      <dd className="font-mono font-semibold text-amber-200">
                        {selectedLocalBody.moon.massEarth} M⊕
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Suhu Rata-rata</dt>
                      <dd className="font-mono font-semibold text-orange-200">
                        {selectedLocalBody.moon.tempC} °C
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Gravitasi</dt>
                      <dd className="font-mono font-semibold text-sky-200">
                        {selectedLocalBody.moon.gravityMs2} m/s²
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[10px] text-slate-400">
                        Jarak ke {selectedLocalBody.moon.parentName}
                      </dt>
                      <dd className="font-mono font-semibold text-white">
                        {selectedLocalBody.moon.distanceKm.toLocaleString('id-ID')} km
                      </dd>
                    </div>
                  </dl>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        cameraApiRef.current?.focusLocalPlanet(
                          selectedLocalBody.moon.parentPlanetIdx,
                        )
                      }
                      className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-500/20 px-2.5 py-1.5 font-semibold text-sky-200 hover:bg-sky-500 hover:text-slate-950"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Lihat {selectedLocalBody.moon.parentName}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraApiRef.current?.backToStarSystem()}
                      className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 font-semibold text-white hover:bg-[#28018a]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Sistem</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {selectedLocalBody.kind === 'asteroid' && (
            <>
              <div className="flex shrink-0 items-start justify-between gap-2 border-b border-white/10 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
                    Asteroid / Planetesimal · {selectedLocalBody.system.name}
                  </p>
                  <h3 className="mt-0.5 truncate font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
                    {selectedLocalBody.asteroid.name}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {isMobileUi && (
                    <button
                      type="button"
                      onClick={() => {
                        setMwInspectorCollapsed((c) => {
                          const next = !c;
                          spaceAudio.playTogglePanel(!next);
                          return next;
                        });
                      }}
                      title={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      aria-label={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
                    >
                      {!isMobileLandscape ? (
                        mwInspectorCollapsed ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )
                      ) : mwInspectorCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => cameraApiRef.current?.backToStarSystem()}
                    aria-label="Kembali ke sistem bintang"
                    className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white ${
                      isMobileUi ? 'h-8 w-8' : 'h-7 w-7'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {(!isMobileUi || !mwInspectorCollapsed) && (
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 text-[11px] sm:p-3.5 sm:text-xs">
                  <dl className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="col-span-2">
                      <dt className="text-[10px] text-slate-400">Komposisi Batuan</dt>
                      <dd className="font-semibold text-slate-100">
                        {selectedLocalBody.asteroid.compositionType}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Diameter</dt>
                      <dd className="font-mono font-semibold text-white">
                        ~{selectedLocalBody.asteroid.diameterKm} km
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Massa</dt>
                      <dd className="font-mono font-semibold text-amber-200">
                        {formatSci(selectedLocalBody.asteroid.massKg, 2)} kg
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Suhu</dt>
                      <dd className="font-mono font-semibold text-sky-200">
                        {selectedLocalBody.asteroid.tempC} °C
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Jarak Orbit</dt>
                      <dd className="font-mono font-semibold text-white">
                        {(selectedLocalBody.asteroid.orbitRadius * 0.27).toFixed(2)} AU
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={() => cameraApiRef.current?.backToStarSystem()}
                    className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-[#28018a]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke Sistem {selectedLocalBody.system.name}</span>
                  </button>
                </div>
              )}
            </>
          )}

          {selectedLocalBody.kind === 'sgrA' && (
            <>
              <div className="flex shrink-0 items-start justify-between gap-2 border-b border-white/10 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
                    Lubang Hitam Supermasif · Pusat Galaksi
                  </p>
                  <h3 className="mt-0.5 truncate font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
                    Sagittarius A* (Sgr A*)
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {isMobileUi && (
                    <button
                      type="button"
                      onClick={() => {
                        setMwInspectorCollapsed((c) => {
                          const next = !c;
                          spaceAudio.playTogglePanel(!next);
                          return next;
                        });
                      }}
                      title={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      aria-label={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
                    >
                      {!isMobileLandscape ? (
                        mwInspectorCollapsed ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )
                      ) : mwInspectorCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMwInspectorCollapsed(false);
                      cameraApiRef.current?.clearStarLock();
                    }}
                    aria-label="Tutup panel pusat galaksi"
                    className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white ${
                      isMobileUi ? 'h-8 w-8' : 'h-7 w-7'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {(!isMobileUi || !mwInspectorCollapsed) && (
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 text-[11px] sm:p-3.5 sm:text-xs">
                  <p className="leading-relaxed text-slate-300">
                    Pusat gravitasi Galaksi Bima Sakti yang dikelilingi cakram akresi plasma panas dan jutaan bintang tonjolan galaksi.
                  </p>
                  <dl className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div>
                      <dt className="text-[10px] text-slate-400">Massa</dt>
                      <dd className="font-mono font-semibold text-amber-200">
                        ~4,3 juta M☉
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Radius Schwarzschild</dt>
                      <dd className="font-mono font-semibold text-white">
                        ~12,7 juta km
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[10px] text-slate-400">Jarak dari Bumi</dt>
                      <dd className="font-mono font-semibold text-sky-200">
                        26.670 tahun cahaya
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={() => cameraApiRef.current?.focusOverview()}
                    className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-[#14234c]"
                  >
                    <Compass className="h-3.5 w-3.5 text-sky-300" />
                    <span>Kembali ke Overview Galaksi</span>
                  </button>
                </div>
              )}
            </>
          )}

          {selectedLocalBody.kind === 'landmark' && (
            <>
              <div className="flex shrink-0 items-start justify-between gap-2 border-b border-white/10 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
                    {selectedLocalBody.landmark.tone === 'nebula'
                      ? 'Nebula Galaksi Bima Sakti'
                      : selectedLocalBody.landmark.tone === 'cluster'
                        ? 'Gugus Bintang Halo'
                        : 'Struktur Spiral Galaksi'}
                  </p>
                  <h3 className="mt-0.5 truncate font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
                    {selectedLocalBody.landmark.label}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {isMobileUi && (
                    <button
                      type="button"
                      onClick={() => {
                        setMwInspectorCollapsed((c) => {
                          const next = !c;
                          spaceAudio.playTogglePanel(!next);
                          return next;
                        });
                      }}
                      title={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      aria-label={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
                    >
                      {!isMobileLandscape ? (
                        mwInspectorCollapsed ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )
                      ) : mwInspectorCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMwInspectorCollapsed(false);
                      cameraApiRef.current?.clearStarLock();
                    }}
                    aria-label="Tutup info objek galaksi"
                    className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white ${
                      isMobileUi ? 'h-8 w-8' : 'h-7 w-7'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {(!isMobileUi || !mwInspectorCollapsed) && (
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 text-[11px] sm:p-3.5 sm:text-xs">
                  {selectedLocalBody.landmark.description && (
                    <p className="leading-relaxed text-slate-300">
                      {selectedLocalBody.landmark.description}
                    </p>
                  )}
                  <dl className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div>
                      <dt className="text-[10px] text-slate-400">Kategori</dt>
                      <dd className="font-semibold text-sky-200">
                        {selectedLocalBody.landmark.tone === 'nebula'
                          ? 'Nebula'
                          : selectedLocalBody.landmark.tone === 'cluster'
                            ? 'Gugus Bintang'
                            : 'Struktur Spiral'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-400">Wilayah</dt>
                      <dd className="font-semibold text-white">
                        {selectedLocalBody.landmark.regionNote ?? 'Cakram Bima Sakti'}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        cameraApiRef.current?.focusLandmark(
                          selectedLocalBody.landmark.id,
                        )
                      }
                      className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-500/20 px-2.5 py-1.5 font-semibold text-sky-200 hover:bg-sky-500/35"
                    >
                      <Focus className="h-3.5 w-3.5" />
                      <span>Fokus Kamera</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraApiRef.current?.focusOverview()}
                      className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 font-semibold text-white hover:bg-[#14234c]"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>Overview</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </aside>
      )}

      {/* Selected Star / Exoplanet System Explorer Card */}
      {hudVisible && !selectedLocalBody && selectedStar && (
        <aside
          aria-label="Informasi Bintang"
          className={
            isMobileUi
              ? isMobileLandscape
                ? mwInspectorCollapsed
                  ? 'pointer-events-auto fixed top-12 right-2 z-[60] flex w-[min(42vw,300px)] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#060b18]/96 text-white shadow-2xl'
                  : 'pointer-events-auto fixed top-12 right-2 bottom-2 z-[60] flex w-[min(42vw,320px)] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#060b18]/96 text-white shadow-2xl'
                : mwInspectorCollapsed
                  ? 'pointer-events-auto fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[60] mx-auto flex max-w-[340px] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#060b18]/96 text-white shadow-2xl'
                  : 'pointer-events-auto fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[60] flex max-h-[42dvh] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#060b18]/96 text-white shadow-2xl'
              : 'pointer-events-auto fixed top-16 right-2 z-30 max-h-[calc(100dvh-165px)] w-[304px] overflow-y-auto rounded-2xl border border-sky-300/20 bg-[#060b18]/95 p-3.5 shadow-2xl sm:top-16 sm:right-4 sm:w-[350px]'
          }
        >
          <div
            className={`flex shrink-0 items-start justify-between gap-2 ${
              isMobileUi ? 'border-b border-white/10 px-3 py-2' : ''
            }`}
          >
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
                {selectedStar.kind === 'featured'
                  ? selectedStar.system.binaryStar
                    ? 'Sistem Bintang Ganda · Terjelajahi'
                    : 'Sistem Bintang Terjelajahi'
                  : 'Informasi Bintang'}
              </p>
              <h3 className="mt-0.5 truncate font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
                {selectedStar.kind === 'featured'
                  ? selectedStar.system.name
                  : selectedStar.name}
              </h3>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {isMobileUi && (
                <button
                  type="button"
                  onClick={() => {
                    setMwInspectorCollapsed((c) => {
                      const next = !c;
                      spaceAudio.playTogglePanel(!next);
                      return next;
                    });
                  }}
                  title={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                  aria-label={mwInspectorCollapsed ? 'Buka Panel' : 'Perkecil Panel'}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
                >
                  {!isMobileLandscape ? (
                    mwInspectorCollapsed ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )
                  ) : mwInspectorCollapsed ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMwInspectorCollapsed(false);
                  cameraApiRef.current?.clearStarLock();
                }}
                aria-label="Tutup info bintang"
                className={`inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white ${
                  isMobileUi ? 'h-8 w-8' : 'h-7 w-7 sm:h-8 sm:w-8'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {(!isMobileUi || !mwInspectorCollapsed) && (
          <div
            className={
              isMobileUi
                ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 text-[11px]'
                : undefined
            }
          >

          <dl className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-xs">
            <div>
              <dt className="text-[10px] text-slate-400">Tipe</dt>
              <dd className="font-semibold text-sky-200">
                {selectedStar.kind === 'featured'
                  ? selectedStar.system.spectralType
                  : selectedStar.spectralType}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] text-slate-400">Suhu Permukaan</dt>
              <dd className="font-mono font-semibold text-amber-200 tabular-nums">
                {(selectedStar.kind === 'featured'
                  ? selectedStar.system.tempK
                  : selectedStar.tempK
                ).toLocaleString('id-ID')}{' '}
                K
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[10px] text-slate-400">Jarak dari Pusat Galaksi</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {(selectedStar.kind === 'featured'
                  ? selectedStar.system.distanceFromCoreLy
                  : selectedStar.distanceFromCoreLy
                ).toLocaleString('id-ID')}{' '}
                tahun cahaya
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[10px] text-slate-400">Lokasi Galaksi</dt>
              <dd className="text-slate-200">
                {selectedStar.kind === 'featured'
                  ? `${selectedStar.system.region} (${selectedStar.system.distanceFromSunLy})`
                  : selectedStar.region}
              </dd>
            </div>
          </dl>

          {selectedStar.kind === 'featured' && (
            <>
              {selectedStar.system.binaryStar && (
                <div className="mt-2 rounded-lg border border-amber-400/35 bg-amber-500/12 px-2.5 py-1.5 text-[11px] font-medium text-amber-200">
                  Bintang Pasangan: {selectedStar.system.binaryStar.name} (2 Matahari)
                </div>
              )}

              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                {selectedStar.system.description}
              </p>

              <div className="mt-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
                    <Orbit className="h-3.5 w-3.5" />
                    <span>
                      Klik Planet untuk Kunjungi ({selectedStar.system.planets.length})
                    </span>
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setLocalOrbitLines((v) => {
                          const next = !v;
                          spaceAudio.playUiToggle(next);
                          return next;
                        });
                      }}
                      className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                        localOrbitLines
                          ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      Orbit: {localOrbitLines ? 'ON' : 'OFF'}
                    </button>
                    {([1, 10, 100] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => {
                          spaceAudio.playPresetSelect('variant');
                          setLocalTimeScale(spd);
                        }}
                        className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          localTimeScale === spd
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/10 text-slate-300 hover:bg-white/20'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>
                <ul className="mt-2 space-y-2">
                  {selectedStar.system.planets.map((pl, pIdx) => (
                    <li key={pl.name}>
                      <button
                        type="button"
                        onClick={() => cameraApiRef.current?.focusLocalPlanet(pIdx)}
                        className="w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.05] p-2.5 text-left text-xs transition-colors hover:border-sky-400/60 hover:bg-[#161f42]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-bold text-white">
                            <span
                              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{backgroundColor: pl.color}}
                            />
                            <span>{pl.name}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-sky-300">
                            Kunjungi →
                          </span>
                        </div>

                        <dl className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-1.5 text-[11px]">
                          <div>
                            <dt className="text-[10px] text-slate-400">Ukuran</dt>
                            <dd className="font-mono font-medium text-slate-100">
                              {pl.sizeLabel}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] text-slate-400">Jarak dari Bintang</dt>
                            <dd className="font-mono font-medium text-slate-100">
                              {pl.distanceLabel}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] text-slate-400">Zona Layak Huni</dt>
                            <dd
                              className={`font-semibold ${
                                pl.habitableZone ? 'text-emerald-300' : 'text-slate-300'
                              }`}
                            >
                              {pl.habitableZone ? 'Ya (Layak Huni)' : 'Tidak'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] text-slate-400">Tipe</dt>
                            <dd className="font-medium text-slate-200">{pl.type}</dd>
                          </div>
                        </dl>
                      </button>
                    </li>
                  ))}
                </ul>

                {/* Quick Moon & Asteroid Shortcuts in Active Star System */}
                {(() => {
                  const sysMoons = buildLocalMoonsForSystem(selectedStar.system);
                  return (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {sysMoons.map((m, mIdx) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => cameraApiRef.current?.focusLocalMoon(mIdx)}
                          className="cursor-pointer rounded-lg border border-white/15 bg-white/[0.06] px-2 py-1 text-[10px] font-semibold text-slate-200 hover:border-sky-400 hover:bg-[#161f42]"
                        >
                          Bulan: {m.name} →
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => cameraApiRef.current?.focusLocalAsteroid(0)}
                        className="cursor-pointer rounded-lg border border-white/15 bg-white/[0.06] px-2 py-1 text-[10px] font-semibold text-amber-200 hover:border-amber-400 hover:bg-[#161f42]"
                      >
                        Sabuk Asteroid →
                      </button>
                    </div>
                  );
                })()}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedStar.system.isSun && (
                  <button
                    type="button"
                    onClick={() => cameraApiRef.current?.enterSunTransition()}
                    className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <Sun className="h-4 w-4" />
                    <span>Masuk Tata Surya Penuh</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => cameraApiRef.current?.resetView()}
                  className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#28018a]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Kembali ke Galaksi</span>
                </button>
              </div>
            </>
          )}
          </div>
          )}
        </aside>
      )}

      {/* COMPACT RESPONSIVE BOTTOM OBSERVATORY TOOLBAR */}
      {hudVisible && !(isMobileUi && (leftPanelOpen || (hasActiveInspector && !isMobileLandscape))) && (
        <div className="pointer-events-none fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-30 flex justify-center sm:inset-x-4 sm:bottom-4">
          <nav
            aria-label="Navigasi Cepat Galaksi"
            className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto overscroll-x-contain rounded-2xl border border-sky-300/20 bg-[#060b18]/94 p-1.5 shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              onClick={() => {
                spaceAudio.playTogglePanel(true);
                setLeftPanelOpen(true);
                window.setTimeout(() => searchInputRef.current?.focus(), 30);
              }}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 text-[11px] font-semibold whitespace-nowrap text-slate-100 hover:border-sky-400/50 hover:bg-[#131e40] sm:h-9 sm:px-3 sm:text-xs"
            >
              <Search className="h-3.5 w-3.5 text-sky-300" />
              <span>Cari</span>
            </button>

            <button
              type="button"
              onClick={() => cameraApiRef.current?.focusOverview()}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 text-[11px] font-semibold whitespace-nowrap text-slate-100 hover:border-sky-400/50 hover:bg-[#131e40] sm:h-9 sm:px-3 sm:text-xs"
            >
              <Compass className="h-3.5 w-3.5 text-sky-300" />
              <span>Overview</span>
            </button>

            <button
              type="button"
              onClick={() => cameraApiRef.current?.enterSunTransition()}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/18 px-2.5 text-[11px] font-bold whitespace-nowrap text-amber-200 hover:bg-amber-500 hover:text-slate-950 sm:h-9 sm:px-3 sm:text-xs"
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Tata Surya</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLeftPanelOpen((prev) => {
                  const next = !prev;
                  spaceAudio.playTogglePanel(next);
                  return next;
                });
              }}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors sm:h-9 sm:px-3 sm:text-xs ${
                leftPanelOpen
                  ? 'border-sky-400/65 bg-[#14234c] text-sky-100'
                  : 'border-white/10 bg-white/[0.06] text-slate-100 hover:border-sky-400/50 hover:bg-[#131e40]'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-sky-300" />
              <span>Kategori</span>
            </button>

            <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-white/12" />

            <div className="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-0.5">
              {(
                [
                  {id: 'elevated', label: 'Elevated'},
                  {id: 'face-on', label: 'Face-on'},
                  {id: 'edge-on', label: 'Edge-on'},
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => cameraApiRef.current?.setCameraPreset(preset.id)}
                  className={`h-7 shrink-0 cursor-pointer rounded-lg px-2 text-[10px] font-semibold whitespace-nowrap transition-colors sm:h-8 sm:px-2.5 sm:text-[11px] ${
                    cameraPreset === preset.id
                      ? 'bg-[#172858] text-sky-100 ring-1 ring-sky-400/55'
                      : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-white/12" />

            <button
              type="button"
              onClick={() => cameraApiRef.current?.zoomBy(0.76)}
              title="Zoom In"
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-white hover:border-sky-400/50 hover:bg-[#131e40] sm:h-9 sm:w-9"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => cameraApiRef.current?.zoomBy(1.3)}
              title="Zoom Out"
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-white hover:border-sky-400/50 hover:bg-[#131e40] sm:h-9 sm:w-9"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            {isLocalSystemContext && (
              <>
                <span aria-hidden="true" className="mx-0.5 hidden h-5 w-px shrink-0 bg-white/12 md:block" />
                <div className="hidden shrink-0 items-center gap-1 md:flex">
                  <button
                    type="button"
                    onClick={() => {
                      setLocalOrbitLines((v) => {
                        const next = !v;
                        spaceAudio.playUiToggle(next);
                        return next;
                      });
                    }}
                    className={`h-8 cursor-pointer rounded-xl px-2.5 text-[11px] font-semibold whitespace-nowrap ${
                      localOrbitLines
                        ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                        : 'bg-white/[0.06] text-slate-300'
                    }`}
                  >
                    Orbit: {localOrbitLines ? 'ON' : 'OFF'}
                  </button>
                  {([1, 10, 100] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        spaceAudio.playPresetSelect('variant');
                        setLocalTimeScale(spd);
                      }}
                      className={`h-8 cursor-pointer rounded-xl px-2 text-[11px] font-bold whitespace-nowrap ${
                        localTimeScale === spd
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/[0.06] text-slate-300 hover:bg-white/12'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
