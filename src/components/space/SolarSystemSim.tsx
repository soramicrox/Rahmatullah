import {useCallback, useEffect, useRef, useState} from 'react';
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
  CircleDot,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Minus,
  Pause,
  Play,
  Plus,
  Rewind,
  Rocket,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  AU_IN_WORLD_UNITS,
  computeRocketDamage,
  computeSurfaceGravity,
  createInitialBeltObjects,
  createInitialComets,
  createInitialSolarSystem,
  createSnapshot,
  G_CONST,
  ORBIT_GUIDE_RADII,
  predictRocketTrajectory3D,
  restoreSnapshot,
  SOFTENING_SQ,
  spawnExplosion3D,
  stepComets3D,
  stepPhysicsBatch3D,
  SUN_MASS,
  triggerStarExplosion3D,
  YEARS_PER_REAL_SEC_AT_1X,
  type BeltObject,
  type CelestialBody,
  type CometObject,
  type DebrisParticle,
  type RocketVariant,
  type Shockwave,
  type SimSnapshot,
} from './solarPhysics';
import {
  applyTemperatureAppearance,
  createCrackEmissiveTexture,
  createEarthCloudTexture,
  createFresnelAtmosphereMaterial,
  createGlowTexture,
  createPlanetSurfaceMaps,
  createRingTexture,
  createRocketMeshGroup,
  createSharpStarTexture,
  createStarFlareTexture,
  createTwinklingStarfieldMaterial,
  createZodiacalGlowTexture,
  detectLikelyMobile,
  detectSoftwareWebGL,
  type PlanetSurfaceMaps,
} from './threeSpaceHelpers';
import {
  PlanetInspectorPanel,
  type PlanetInspectorData,
} from './PlanetInspectorPanel';

interface SolarSystemSimProps {
  onBackToModes: () => void;
  enteredFromGalaxy?: boolean;
}

type SpawnTool = 'planet' | 'asteroid' | 'blackhole' | null;

const MAX_TRAIL_POINTS = 90;
const MAX_PARTICLES = 700;
const MAX_SNAPSHOTS = 1200; // 5 minutes at 4 snapshots/sec

const CUSTOM_PALETTE = [
  {color: '#a78bfa', glow: '#c4b5fd'},
  {color: '#34d399', glow: '#6ee7b7'},
  {color: '#f472b6', glow: '#f9a8d4'},
  {color: '#38bdf8', glow: '#7dd3fc'},
  {color: '#fb923c', glow: '#fdba74'},
] as const;

interface BodyVisualEntry {
  root: THREE.Group;
  spinGroup: THREE.Group;
  surfaceMesh: THREE.Mesh | null;
  surfaceMat: THREE.MeshStandardMaterial | null;
  sunMat: THREE.MeshBasicMaterial | null;
  cloudMesh: THREE.Mesh | null;
  atmoMat: THREE.ShaderMaterial | null;
  sunFlareSprite: THREE.Sprite | null;
  sunFlareMat: THREE.SpriteMaterial | null;
  ringMesh: THREE.Mesh | null;
  hitMesh: THREE.Mesh;
  trailLine: THREE.Line;
  trailGeo: THREE.BufferGeometry;
  trailPositions: Float32Array;
  baseRadius: number;
  lastHasRings: boolean;
}

function buildInspectorData(
  body: CelestialBody,
  sun: CelestialBody | undefined,
): PlanetInspectorData {
  const rx = sun ? sun.x : 0;
  const ry = sun ? sun.y : 0;
  const rz = sun ? sun.z : 0;
  const distUnits = Math.hypot(body.x - rx, body.y - ry, body.z - rz);
  const au = distUnits / AU_IN_WORLD_UNITS;
  const millionKm = au * 149.6;

  const simSpeed = Math.hypot(body.vx, body.vy, body.vz);
  const earthRefSpeed = Math.sqrt((G_CONST * SUN_MASS) / AU_IN_WORLD_UNITS);
  const kmPerSec = (simSpeed / earthRefSpeed) * 29.78;

  let orbitSpeedFactor = 1.0;
  if (body.parentId && body.localGm) {
    const relDist = Math.max(
      1,
      Math.hypot(body.relX ?? 0, body.relY ?? 0, body.relZ ?? 0),
    );
    const localCirc = Math.sqrt(body.localGm / relDist);
    const localSpd = Math.hypot(
      body.relVx ?? 0,
      body.relVy ?? 0,
      body.relVz ?? 0,
    );
    orbitSpeedFactor = Math.max(
      0.1,
      Math.min(2.2, Number((localSpd / Math.max(0.01, localCirc)).toFixed(2))),
    );
  } else {
    const circularAtDist =
      sun && distUnits > 1
        ? Math.sqrt((G_CONST * Math.max(100, sun.mass)) / distUnits)
        : earthRefSpeed;
    orbitSpeedFactor = Math.max(
      0.1,
      Math.min(2.2, Number((simSpeed / Math.max(0.01, circularAtDist)).toFixed(2))),
    );
  }

  const effectiveHours =
    body.rotationRate === 0
      ? Infinity
      : Math.abs(body.rotationPeriodHours / body.rotationRate);

  const massLabel =
    body.mass >= 50000
      ? `${(body.mass / SUN_MASS).toFixed(2)} M☉`
      : body.kind === 'rocket'
        ? '420 ton'
        : `${body.mass.toFixed(body.mass < 1 ? 3 : 1)} M⊕`;

  const diameterLabel =
    body.kind === 'rocket'
      ? '0.12 km'
      : `${Math.round(body.diameterKm).toLocaleString('id-ID')} km`;

  const distanceLabel =
    body.kind === 'sun'
      ? '0.00 AU (Pusat)'
      : `${au.toFixed(2)} AU (${millionKm.toFixed(0)} jt km)`;

  const rotationPeriodLabel =
    body.kind === 'blackhole' || body.kind === 'rocket'
      ? '-'
      : !Number.isFinite(effectiveHours)
        ? 'Terkunci'
        : effectiveHours >= 72
          ? `${(effectiveHours / 24).toFixed(1)} hari`
          : `${effectiveHours.toFixed(1)} jam`;

  return {
    id: body.id,
    name: body.name,
    kind: body.kind,
    color: body.color,
    temperatureC: body.temperatureC,
    baseTemperatureC: body.baseTemperatureC,
    rotationRate: body.rotationRate,
    orbitSpeedFactor,
    massMultiplier: Number((body.mass / Math.max(0.0001, body.baseMass)).toFixed(1)),
    hasRings: Boolean(body.hasRings),
    massLabel,
    diameterLabel,
    temperatureLabel: `${Math.round(body.temperatureC)} °C`,
    gravityLabel:
      body.kind === 'blackhole'
        ? '∞ (Singularitas)'
        : `${body.gravityMs2.toFixed(2)} m/s²`,
    distanceLabel,
    orbitSpeedLabel: `${kmPerSec.toFixed(1)} km/s`,
    rotationPeriodLabel,
  };
}

export function SolarSystemSim({
  onBackToModes,
  enteredFromGalaxy = false,
}: SolarSystemSimProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const bodiesRef = useRef<CelestialBody[]>(createInitialSolarSystem());
  const beltObjectsRef = useRef<BeltObject[]>(createInitialBeltObjects());
  const cometsRef = useRef<CometObject[]>(createInitialComets());
  const particlesRef = useRef<DebrisParticle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const simYearsRef = useRef<number>(0);

  // 5-minute DVR snapshot buffer
  const historyRef = useRef<SimSnapshot[]>([]);
  const historyCursorRef = useRef<number>(-1);
  const lastSnapshotTimeRef = useRef<number>(0);

  const shakeIntensityRef = useRef<number>(0);
  const cameraFollowIdRef = useRef<string | null>(null);
  const spawnCounterRef = useRef({planet: 1, asteroid: 1, blackhole: 1, rocket: 1});

  const threeApiRef = useRef<{
    zoomBy: (factor: number) => void;
    resetCamera: () => void;
    focusBody: (id: string) => void;
    syncBodiesImmediately: () => void;
  } | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isRewinding, setIsRewinding] = useState(false);
  const [timeScale, setTimeScale] = useState<number>(1);
  const [simYearsDisplay, setSimYearsDisplay] = useState<number>(0);
  const [historyMeta, setHistoryMeta] = useState<{length: number; index: number}>({
    length: 0,
    index: 0,
  });

  const [hudVisible, setHudVisible] = useState(true);
  const [showOrbitLines, setShowOrbitLines] = useState(true);
  const [collisionsEnabled, setCollisionsEnabled] = useState(true);
  const [spawnTool, setSpawnTool] = useState<SpawnTool>(null);
  const [rocketPanelOpen, setRocketPanelOpen] = useState(false);
  const [rocketVariant, setRocketVariant] = useState<RocketVariant>('explorer');
  const [rocketSpeedKmS, setRocketSpeedKmS] = useState(32);
  const [rocketAngleDeg, setRocketAngleDeg] = useState(90);
  const [rocketOriginId, setRocketOriginId] = useState('earth');
  const [rocketTargetId, setRocketTargetId] = useState('mars');
  const [rocketAimOnScreen, setRocketAimOnScreen] = useState(false);
  const [predictedImpactName, setPredictedImpactName] = useState<string | null>(null);
  const [, setHudTick] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectorData, setInspectorData] = useState<PlanetInspectorData | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const simStateRef = useRef({
    isPlaying,
    isRewinding,
    timeScale,
    collisionsEnabled,
    showOrbitLines,
    spawnTool,
    selectedId,
    hudVisible,
    rocketPanelOpen,
    rocketVariant,
    rocketSpeedKmS,
    rocketAngleDeg,
    rocketOriginId,
    rocketAimOnScreen,
  });

  useEffect(() => {
    simStateRef.current = {
      isPlaying,
      isRewinding,
      timeScale,
      collisionsEnabled,
      showOrbitLines,
      spawnTool,
      selectedId,
      hudVisible,
      rocketPanelOpen,
      rocketVariant,
      rocketSpeedKmS,
      rocketAngleDeg,
      rocketOriginId,
      rocketAimOnScreen,
    };
  }, [
    isPlaying,
    isRewinding,
    timeScale,
    collisionsEnabled,
    showOrbitLines,
    spawnTool,
    selectedId,
    hudVisible,
    rocketPanelOpen,
    rocketVariant,
    rocketSpeedKmS,
    rocketAngleDeg,
    rocketOriginId,
    rocketAimOnScreen,
  ]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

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
    const sun = bodies.find((b) => b.kind === 'sun');
    setInspectorData(buildInspectorData(found, sun));
  }, []);

  // Spawn helper on 3D orbital plane (y = 0)
  const spawnBodyAt3D = useCallback(
    (wx: number, wz: number, tool: Exclude<SpawnTool, null>) => {
      // Resume forward from scrubbed cursor if needed
      if (
        historyCursorRef.current >= 0 &&
        historyCursorRef.current < historyRef.current.length - 1
      ) {
        historyRef.current = historyRef.current.slice(0, historyCursorRef.current + 1);
      }

      const bodies = bodiesRef.current;
      const dominant =
        bodies.reduce<CelestialBody | null>(
          (best, b) => (!best || b.mass > best.mass ? b : best),
          null,
        ) ?? null;

      const dx = dominant ? wx - dominant.x : wx;
      const dz = dominant ? wz - dominant.z : wz;
      const dist = Math.max(24, Math.hypot(dx, dz));
      const distSq = dist * dist;
      const orbitalSpeed = dominant
        ? Math.sqrt((G_CONST * dominant.mass * distSq) / Math.pow(distSq + SOFTENING_SQ, 1.5))
        : 0;
      const tx = -dz / dist;
      const tz = dx / dist;

      let newBody: CelestialBody;

      if (tool === 'planet') {
        const count = spawnCounterRef.current.planet++;
        const pal = CUSTOM_PALETTE[count % CUSTOM_PALETTE.length];
        const radius = 4.6 + (count % 3) * 1.4;
        const mass = 1.8 + (count % 4) * 3.5;
        newBody = {
          id: `custom-planet-${Date.now()}-${count}`,
          name: `Planet Baru #${count}`,
          kind: 'planet',
          x: wx,
          y: (Math.random() - 0.5) * 3,
          z: wz,
          vx: (dominant?.vx ?? 0) + tx * orbitalSpeed,
          vy: 0,
          vz: (dominant?.vz ?? 0) + tz * orbitalSpeed,
          mass,
          baseMass: mass,
          radius,
          baseRadius: radius,
          diameterKm: Math.round(radius * 2600),
          baseDiameterKm: Math.round(radius * 2600),
          temperatureC: Math.round(280 - dist * 1.6),
          baseTemperatureC: Math.round(280 - dist * 1.6),
          gravityMs2: 10.4,
          baseGravityMs2: 10.4,
          rotationPeriodHours: 18.5,
          rotationRate: 1.0,
          color: pal.color,
          glowColor: pal.glow,
          textureKind: 'custom',
          hasRings: false,
          axialTiltRad: 0.22,
          trail: [],
          userPerturbed: true,
        };
        showToast(`${newBody.name} ditambahkan ke orbit 3D`);
      } else if (tool === 'asteroid') {
        const count = spawnCounterRef.current.asteroid++;
        newBody = {
          id: `asteroid-${Date.now()}-${count}`,
          name: `Asteroid #${count}`,
          kind: 'asteroid',
          x: wx,
          y: (Math.random() - 0.5) * 4,
          z: wz,
          vx: (dominant?.vx ?? 0) + tx * orbitalSpeed * 0.88,
          vy: 0,
          vz: (dominant?.vz ?? 0) + tz * orbitalSpeed * 0.88,
          mass: 0.04,
          baseMass: 0.04,
          radius: 2.2,
          baseRadius: 2.2,
          diameterKm: 420,
          baseDiameterKm: 420,
          temperatureC: -145,
          baseTemperatureC: -145,
          gravityMs2: 0.28,
          baseGravityMs2: 0.28,
          rotationPeriodHours: 7.4,
          rotationRate: 2.4,
          color: '#94a3b8',
          glowColor: '#cbd5e1',
          textureKind: 'rock',
          axialTiltRad: 0.4,
          trail: [],
          userPerturbed: true,
        };
        showToast(`${newBody.name} diluncurkan`);
      } else {
        const count = spawnCounterRef.current.blackhole++;
        newBody = {
          id: `blackhole-${Date.now()}-${count}`,
          name: `Black Hole #${count}`,
          kind: 'blackhole',
          x: wx,
          y: 0,
          z: wz,
          vx: tx * orbitalSpeed * 0.12,
          vy: 0,
          vz: tz * orbitalSpeed * 0.12,
          mass: 250000,
          baseMass: 250000,
          radius: 11.5,
          baseRadius: 11.5,
          diameterKm: 60,
          baseDiameterKm: 60,
          temperatureC: -273,
          baseTemperatureC: -273,
          gravityMs2: 99999,
          baseGravityMs2: 99999,
          rotationPeriodHours: 0.1,
          rotationRate: 4.0,
          color: '#050507',
          glowColor: '#a855f7',
          textureKind: 'blackhole',
          axialTiltRad: 0.28,
          trail: [],
          userPerturbed: true,
        };
        showToast(`${newBody.name} aktif — menarik semua materi di sekitar!`);
      }

      bodies.push(newBody);
      setIsRewinding(false);
      setSelectedId(newBody.id);
      refreshInspector(newBody.id);
      threeApiRef.current?.syncBodiesImmediately();
    },
    [refreshInspector, showToast],
  );

  const computeLaunchState = useCallback(
    (
      bodies: CelestialBody[],
      originId: string,
      angleDeg: number,
      speedKmS: number,
    ) => {
      const originBody =
        bodies.find((b) => b.id === originId) ??
        bodies.find((b) => b.id === 'earth') ??
        bodies.find((b) => b.kind === 'planet') ??
        bodies[0];
      const sun = bodies.find((b) => b.kind === 'sun');
      const ox = originBody ? originBody.x : AU_IN_WORLD_UNITS;
      const oy = originBody ? originBody.y : 0;
      const oz = originBody ? originBody.z : 0;

      const rx = sun ? ox - sun.x : ox;
      const rz = sun ? oz - sun.z : oz;
      const rLen = Math.max(10, Math.hypot(rx, rz));
      const radialX = rx / rLen;
      const radialZ = rz / rLen;
      const progradeX = -radialZ;
      const progradeZ = radialX;

      const rad = (angleDeg * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      const dirX = radialX * cosA + progradeX * sinA;
      const dirZ = radialZ * cosA + progradeZ * sinA;
      const dirY = 0;

      const earthRefSpeed = Math.sqrt((G_CONST * SUN_MASS) / AU_IN_WORLD_UNITS);
      const simLaunchSpeed = earthRefSpeed * (speedKmS / 29.78);
      const safeOffset = originBody ? originBody.radius + 5.5 : 8;

      return {
        originBody,
        x: ox + dirX * safeOffset,
        y: oy + 1.2,
        z: oz + dirZ * safeOffset,
        vx: dirX * simLaunchSpeed,
        vy: dirY * simLaunchSpeed,
        vz: dirZ * simLaunchSpeed,
      };
    },
    [],
  );

  const handleLaunchRocket = useCallback(
    (mode: 'custom' | 'planet_orbit' = 'custom') => {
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
          bodies.find((b) => b.id === rocketOriginId) ??
          bodies.find((b) => b.kind === 'planet') ??
          bodies[0];
        if (!origin || origin.kind === 'sun') return;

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
        setSelectedId(rocket.id);
        cameraFollowIdRef.current = rocket.id;
        refreshInspector(rocket.id);
        threeApiRef.current?.syncBodiesImmediately();
        showToast(`${rocket.name} memasuki orbit ${origin.name}!`);
        return;
      }

      const launch = computeLaunchState(
        bodies,
        rocketOriginId,
        rocketAngleDeg,
        rocketSpeedKmS,
      );

      const rocket: CelestialBody = {
        id: `rocket-${Date.now()}-${count}`,
        name: `${variantLabel} #${count}`,
        kind: 'rocket',
        rocketVariant,
        x: launch.x,
        y: launch.y,
        z: launch.z,
        vx: launch.vx,
        vy: launch.vy,
        vz: launch.vz,
        mass: 0.0002,
        baseMass: 0.0002,
        radius: rocketVariant === 'nuclear' ? 2.6 : 2.2,
        baseRadius: rocketVariant === 'nuclear' ? 2.6 : 2.2,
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
      };

      bodies.push(rocket);
      setIsRewinding(false);
      setIsPlaying(true);
      setSelectedId(rocket.id);
      cameraFollowIdRef.current = rocket.id;
      refreshInspector(rocket.id);
      threeApiRef.current?.syncBodiesImmediately();
      showToast(`${rocket.name} ditembakkan (${rocketSpeedKmS} km/s, ${rocketAngleDeg}°)!`);
    },
    [
      computeLaunchState,
      refreshInspector,
      rocketAngleDeg,
      rocketOriginId,
      rocketSpeedKmS,
      rocketVariant,
      showToast,
    ],
  );

  const handleSkipToStarExplosion = useCallback(() => {
    // Save pre-explosion snapshot so user can Rewind right back before the supernova!
    historyRef.current.push(
      createSnapshot(
        bodiesRef.current,
        particlesRef.current,
        shockwavesRef.current,
        simYearsRef.current,
      ),
    );
    if (historyRef.current.length > MAX_SNAPSHOTS) historyRef.current.shift();
    historyCursorRef.current = historyRef.current.length - 1;

    const {explodedName} = triggerStarExplosion3D(
      bodiesRef.current,
      particlesRef.current,
      shockwavesRef.current,
    );

    shakeIntensityRef.current = 2.6;
    setIsRewinding(false);
    setIsPlaying(true);
    threeApiRef.current?.syncBodiesImmediately();
    if (selectedId) refreshInspector(selectedId);
    showToast(`SUPERNOVA! ${explodedName} meledak dahsyat!`);
  }, [refreshInspector, selectedId, showToast]);

  const handleReset = useCallback(() => {
    bodiesRef.current = createInitialSolarSystem();
    beltObjectsRef.current = createInitialBeltObjects();
    cometsRef.current = createInitialComets();
    particlesRef.current = [];
    shockwavesRef.current = [];
    simYearsRef.current = 0;
    historyRef.current = [createSnapshot(bodiesRef.current, [], [], 0)];
    historyCursorRef.current = 0;
    cameraFollowIdRef.current = null;
    shakeIntensityRef.current = 0;

    setSpawnTool(null);
    setIsRewinding(false);
    setIsPlaying(true);
    setTimeScale(1);
    setSimYearsDisplay(0);
    setHistoryMeta({length: 1, index: 0});
    setSelectedId(null);
    setInspectorData(null);
    threeApiRef.current?.syncBodiesImmediately();
    threeApiRef.current?.resetCamera();
    showToast('Tata Surya 3D direset ke kondisi awal');
  }, [showToast]);

  const handleScrubHistory = useCallback(
    (index: number) => {
      const hist = historyRef.current;
      if (hist.length === 0) return;
      const clamped = Math.max(0, Math.min(hist.length - 1, index));
      const snap = restoreSnapshot(hist[clamped]);
      bodiesRef.current = snap.bodies;
      particlesRef.current = snap.particles;
      shockwavesRef.current = snap.shockwaves;
      simYearsRef.current = snap.simYears;
      historyCursorRef.current = clamped;

      setIsPlaying(false);
      setIsRewinding(false);
      setSimYearsDisplay(snap.simYears);
      setHistoryMeta({length: hist.length, index: clamped});
      threeApiRef.current?.syncBodiesImmediately();
      if (selectedId) refreshInspector(selectedId);
    },
    [refreshInspector, selectedId],
  );

  // Selected Planet Live Modification Handlers
  const handleChangeTemperature = useCallback(
    (newTempC: number) => {
      if (!selectedId) return;
      const b = bodiesRef.current.find((item) => item.id === selectedId);
      if (!b) return;
      b.temperatureC = newTempC;
      refreshInspector(selectedId);
    },
    [refreshInspector, selectedId],
  );

  const handleChangeRotationRate = useCallback(
    (newRate: number) => {
      if (!selectedId) return;
      const b = bodiesRef.current.find((item) => item.id === selectedId);
      if (!b) return;
      b.rotationRate = newRate;
      refreshInspector(selectedId);
    },
    [refreshInspector, selectedId],
  );

  const handleApplyOrbitVelocityScale = useCallback(
    (factor: number) => {
      if (!selectedId) return;
      const bodies = bodiesRef.current;
      const b = bodies.find((item) => item.id === selectedId);
      if (!b || b.kind === 'sun') return;

      if (b.parentId && b.localGm) {
        const rx = b.relX ?? 0;
        const ry = b.relY ?? 0;
        const rz = b.relZ ?? 0;
        const relDist = Math.max(1, Math.hypot(rx, ry, rz));
        const localCirc = Math.sqrt(b.localGm / relDist);
        const curRelSpd = Math.hypot(b.relVx ?? 0, b.relVy ?? 0, b.relVz ?? 0);
        const targetLocal = localCirc * factor;
        if (curRelSpd > 0.001) {
          const ratio = targetLocal / curRelSpd;
          b.relVx = (b.relVx ?? 0) * ratio;
          b.relVy = (b.relVy ?? 0) * ratio;
          b.relVz = (b.relVz ?? 0) * ratio;
        }
        b.userPerturbed = true;
        refreshInspector(selectedId);
        return;
      }

      const sun = bodies.find((item) => item.kind === 'sun');
      const dx = sun ? b.x - sun.x : b.x;
      const dy = sun ? b.y - sun.y : b.y;
      const dz = sun ? b.z - sun.z : b.z;
      const dist = Math.max(10, Math.hypot(dx, dy, dz));
      const circularSpeed = Math.sqrt((G_CONST * (sun ? sun.mass : SUN_MASS)) / dist);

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
      refreshInspector(selectedId);
    },
    [refreshInspector, selectedId],
  );

  const handleChangeMassScale = useCallback(
    (multiplier: number) => {
      if (!selectedId) return;
      const b = bodiesRef.current.find((item) => item.id === selectedId);
      if (!b) return;
      b.mass = Math.max(0.000001, b.baseMass * multiplier);
      const scaleFactor = Math.pow(multiplier, 1 / 3.2);
      b.radius = Math.max(0.7, Math.min(36, b.baseRadius * scaleFactor));
      b.diameterKm = Math.round(b.baseDiameterKm * scaleFactor);
      b.gravityMs2 = computeSurfaceGravity(b);
      b.userPerturbed = true;
      refreshInspector(selectedId);
    },
    [refreshInspector, selectedId],
  );

  const handleToggleRings = useCallback(() => {
    if (!selectedId) return;
    const b = bodiesRef.current.find((item) => item.id === selectedId);
    if (!b || (b.kind !== 'planet' && b.kind !== 'dwarf' && b.kind !== 'moon')) return;
    b.hasRings = !b.hasRings;
    threeApiRef.current?.syncBodiesImmediately();
    refreshInspector(selectedId);
    showToast(
      b.hasRings
        ? `Cincin ditambahkan ke ${b.name}`
        : `Cincin dihapus dari ${b.name}`,
    );
  }, [refreshInspector, selectedId, showToast]);

  const handleExplodeSelected = useCallback(() => {
    if (!selectedId) return;
    const bodies = bodiesRef.current;
    const idx = bodies.findIndex((item) => item.id === selectedId);
    if (idx === -1) return;
    const target = bodies[idx];
    if (target.kind === 'blackhole') {
      showToast('Black hole tidak dapat diledakkan!');
      return;
    }

    // Record snapshot just before destruction so user can rewind to rewatch it
    historyRef.current.push(
      createSnapshot(bodies, particlesRef.current, shockwavesRef.current, simYearsRef.current),
    );
    if (historyRef.current.length > MAX_SNAPSHOTS) historyRef.current.shift();
    historyCursorRef.current = historyRef.current.length - 1;

    if (target.kind === 'sun') {
      handleSkipToStarExplosion();
      return;
    }

    spawnExplosion3D(
      particlesRef.current,
      shockwavesRef.current,
      target.x,
      target.y,
      target.z,
      target.vx,
      target.vy,
      target.vz,
      target.color,
      target.radius,
      85,
      false,
    );
    shakeIntensityRef.current = 1.45;
    bodies.splice(idx, 1);

    if (cameraFollowIdRef.current === target.id) {
      cameraFollowIdRef.current = null;
    }
    setSelectedId(null);
    setInspectorData(null);
    threeApiRef.current?.syncBodiesImmediately();
    showToast(`${target.name} hancur meledak menjadi puing!`);
  }, [handleSkipToStarExplosion, selectedId, showToast]);

  // Main Three.js Scene + Physics + Raycaster Lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Seed initial snapshot
    if (historyRef.current.length === 0) {
      historyRef.current.push(createSnapshot(bodiesRef.current, [], [], 0));
      historyCursorRef.current = 0;
      setHistoryMeta({length: 1, index: 0});
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#04060e');

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 18000);
    let entryGlideActive = Boolean(enteredFromGalaxy);
    if (entryGlideActive) {
      camera.position.set(0, 72, 145);
    } else {
      camera.position.set(0, 520, 960);
    }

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
    const maxPixelRatio = isSoftwareGl ? 1 : isMobile ? 1.5 : 2;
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
    scene.environmentIntensity = 0.07;
    pmrem.dispose();

    // Cinematic Post-Processing Pipeline: Render -> UnrealBloom -> Output (ACES + SRGB) -> Vignette -> FXAA
    let composer: EffectComposer | null = null;
    let renderPass: RenderPass | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    let vignettePass: ShaderPass | null = null;
    let fxaaPass: ShaderPass | null = null;

    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      renderPass = new RenderPass(scene, camera);
      const bloomW = isMobile ? Math.max(1, Math.floor(width * 0.5)) : width;
      const bloomH = isMobile ? Math.max(1, Math.floor(height * 0.5)) : height;
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(bloomW, bloomH),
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
    controls.minDistance = 4;
    controls.maxDistance = 4400;
    controls.target.set(0, 0, 0);
    controls.update();

    const cancelEntryGlide = () => {
      entryGlideActive = false;
    };
    controls.addEventListener('start', cancelEntryGlide);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Universe Sandbox Lighting: very small ambient fill so night side stays deeply shadowed, primary light from Sun
    const ambientLight = new THREE.AmbientLight('#475569', 0.075);
    const hemiLight = new THREE.HemisphereLight('#94a3b8', '#020617', 0.04);
    const sunPointLight = new THREE.PointLight('#fff8eb', 2.45, 0, 0.01);
    const sunShadowLight = new THREE.SpotLight('#fff8eb', 1.45, 0, 0.08, 0.35, 0);
    sunShadowLight.castShadow = !isSoftwareGl;
    sunShadowLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
    sunShadowLight.shadow.bias = -0.00045;
    sunShadowLight.shadow.normalBias = 0.025;
    worldGroup.add(
      ambientLight,
      hemiLight,
      sunPointLight,
      sunShadowLight,
      sunShadowLight.target,
    );

    const disposables: Array<{dispose: () => void}> = [envRT];
    const sphereGeo = new THREE.SphereGeometry(
      1,
      isSoftwareGl ? 24 : isMobile ? 36 : 48,
      isSoftwareGl ? 18 : isMobile ? 28 : 36,
    );
    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    const hitGeo = new THREE.SphereGeometry(1, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({visible: false});
    const ringGeo = new THREE.RingGeometry(1.38, 2.38, 72);
    const sunGlowTex = createGlowTexture(
      'rgba(255,251,235,1)',
      'rgba(251,191,36,0.52)',
      'rgba(0,0,0,0)',
      128,
    );
    const sunFlareTex = createStarFlareTexture(256);
    const bhGlowTex = createGlowTexture(
      'rgba(192,132,252,0.95)',
      'rgba(249,115,22,0.4)',
      'rgba(0,0,0,0)',
      128,
    );
    const particleTex = createGlowTexture(
      'rgba(255,255,255,1)',
      'rgba(251,146,60,0.65)',
      'rgba(0,0,0,0)',
      64,
    );
    const ringTextureGold = createRingTexture('#e8d5a8');
    const ringTextureIce = createRingTexture('#a5d8e6');
    const earthCloudTex = createEarthCloudTexture(
      'earth',
      0.5,
      isMobile ? 256 : 512,
      isMobile ? 128 : 256,
    );
    const crackEmissiveTex = createCrackEmissiveTexture();
    const sharpStarTex = createSharpStarTexture(64);
    const zodiacalGlowTex = createZodiacalGlowTexture(256);
    disposables.push(
      sphereGeo,
      rockGeo,
      hitGeo,
      hitMat,
      ringGeo,
      sunGlowTex,
      sunFlareTex,
      bhGlowTex,
      particleTex,
      ringTextureGold,
      ringTextureIce,
      earthCloudTex,
      crackEmissiveTex,
      sharpStarTex,
      zodiacalGlowTex,
    );

    // Reference subtle static orbital guide rings on ecliptic (Mercury .. Pluto) — toggleable ON/OFF
    const orbitGuideGroup = new THREE.Group();
    worldGroup.add(orbitGuideGroup);
    const orbitGuideMat = new THREE.LineBasicMaterial({
      color: '#64748b',
      transparent: true,
      opacity: 0.14,
    });
    disposables.push(orbitGuideMat);
    ORBIT_GUIDE_RADII.forEach((r) => {
      const pts: THREE.Vector3[] = [];
      const segs = 128;
      for (let k = 0; k <= segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      orbitGuideGroup.add(new THREE.Line(g, orbitGuideMat));
      disposables.push(g);
    });

    // InstancedMesh for Asteroid Belt (+240 dynamic debris slots for shattered planets) & Kuiper Belt
    const MAX_AST_INSTANCES = 340 + 240;
    const kuiperBeltIndices: number[] = [];
    beltObjectsRef.current.forEach((obj, idx) => {
      if (obj.belt === 'kuiper') kuiperBeltIndices.push(idx);
    });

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
      Math.max(1, kuiperBeltIndices.length),
    );
    asteroidInstanced.frustumCulled = false;
    kuiperInstanced.frustumCulled = false;
    worldGroup.add(asteroidInstanced, kuiperInstanced);
    disposables.push(asteroidBeltMat, kuiperBeltMat);

    const tmpBeltMatrix = new THREE.Matrix4();
    const tmpBeltPos = new THREE.Vector3();
    const tmpBeltQuat = new THREE.Quaternion();
    const tmpBeltEuler = new THREE.Euler();
    const tmpBeltScale = new THREE.Vector3();
    const astSlotToBeltIdx: number[] = [];

    const syncBeltInstancedMeshes = () => {
      const belt = beltObjectsRef.current;
      astSlotToBeltIdx.length = 0;
      let astSlot = 0;
      for (let i = 0; i < belt.length && astSlot < MAX_AST_INSTANCES; i++) {
        const obj = belt[i];
        if (!obj || obj.belt !== 'asteroid') continue;
        astSlotToBeltIdx.push(i);
        if (obj.detached) {
          tmpBeltScale.setScalar(0);
          tmpBeltPos.set(0, -99999, 0);
        } else {
          tmpBeltScale.setScalar(obj.scale);
          tmpBeltPos.set(obj.x, obj.y, obj.z);
        }
        tmpBeltEuler.set(obj.rotX, obj.rotY, 0);
        tmpBeltQuat.setFromEuler(tmpBeltEuler);
        tmpBeltMatrix.compose(tmpBeltPos, tmpBeltQuat, tmpBeltScale);
        asteroidInstanced.setMatrixAt(astSlot++, tmpBeltMatrix);
      }
      asteroidInstanced.count = astSlot;
      asteroidInstanced.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < kuiperBeltIndices.length; i++) {
        const obj = belt[kuiperBeltIndices[i]];
        if (!obj || obj.detached) {
          tmpBeltScale.setScalar(0);
          tmpBeltPos.set(0, -99999, 0);
        } else {
          tmpBeltScale.setScalar(obj.scale);
          tmpBeltPos.set(obj.x, obj.y, obj.z);
        }
        tmpBeltEuler.set(obj.rotX, obj.rotY, 0);
        tmpBeltQuat.setFromEuler(tmpBeltEuler);
        tmpBeltMatrix.compose(tmpBeltPos, tmpBeltQuat, tmpBeltScale);
        kuiperInstanced.setMatrixAt(i, tmpBeltMatrix);
      }
      kuiperInstanced.instanceMatrix.needsUpdate = true;
    };
    syncBeltInstancedMeshes();

    // Rocket dashed prediction trajectory line + predicted impact marker
    const MAX_PRED_PTS = 160;
    const predPositions = new Float32Array(MAX_PRED_PTS * 3);
    const predGeo = new THREE.BufferGeometry();
    predGeo.setAttribute('position', new THREE.BufferAttribute(predPositions, 3));
    predGeo.setDrawRange(0, 0);
    const predMat = new THREE.LineDashedMaterial({
      color: '#38bdf8',
      dashSize: 8,
      gapSize: 5,
      transparent: true,
      opacity: 0.92,
    });
    const predictionLine = new THREE.Line(predGeo, predMat);
    predictionLine.frustumCulled = false;
    predictionLine.visible = false;
    worldGroup.add(predictionLine);

    const predRingGeo = new THREE.RingGeometry(2.4, 3.6, 28);
    const predRingMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const predImpactRing = new THREE.Mesh(predRingGeo, predRingMat);
    predImpactRing.visible = false;
    worldGroup.add(predImpactRing);
    disposables.push(predGeo, predMat, predRingGeo, predRingMat);

    // 1. Background Starfield (varied sizes, natural spectral colors, subtle twinkling)
    const bgStarCount = isMobile ? 3600 : 5200;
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
        cTemp.set('#c7dfff'); // blue-white O/B/A star
      } else if (tintRoll < 5) {
        cTemp.set('#fff3d1'); // warm yellow G star
      } else if (tintRoll === 5) {
        cTemp.set('#ffd2a6'); // soft orange K star
      } else {
        cTemp.set('#f1f5f9'); // crisp white F star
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

    // 2. Oort Cloud (Awan Oort): giant ultra-faint spherical shell of tiny icy comets, clear only on wide Zoom Out
    const oortCount = 2400;
    const oortPos = new Float32Array(oortCount * 3);
    const oortCol = new Float32Array(oortCount * 3);
    for (let i = 0; i < oortCount; i++) {
      const idx = i * 3;
      const r = 2150 + Math.random() * 1100;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      oortPos[idx] = r * Math.sin(phi) * Math.cos(theta);
      oortPos[idx + 1] = r * Math.cos(phi);
      oortPos[idx + 2] = r * Math.sin(phi) * Math.sin(theta);

      cTemp.set(i % 3 === 0 ? '#bae6fd' : '#e2e8f0');
      const dim = 0.55 + Math.random() * 0.45;
      oortCol[idx] = cTemp.r * dim;
      oortCol[idx + 1] = cTemp.g * dim;
      oortCol[idx + 2] = cTemp.b * dim;
    }
    const oortGeo = new THREE.BufferGeometry();
    oortGeo.setAttribute('position', new THREE.BufferAttribute(oortPos, 3));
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

    // 3. Zodiacal Light (Cahaya Zodiak): very faint thin warm-yellowish ecliptic glow close to the Sun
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

    // 4. Interplanetary Dust (Debu Antar Planet): subtle barely-visible micro particles in the inner ecliptic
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

    // 5. Periodic Comets Visuals (Halley, Encke, Hale-Bopp): icy nucleus + anti-solar glowing tail near the Sun
    const cometTailGeo = new THREE.ConeGeometry(1.0, 1.0, 12, 1, true);
    // Shift cone so tip starts at y=0 (nucleus) and opens outward along +Y
    cometTailGeo.translate(0, 0.5, 0);
    disposables.push(cometTailGeo);

    const cometVisuals = cometsRef.current.map((c) => {
      const grp = new THREE.Group();
      const nucMat = new THREE.MeshBasicMaterial({color: c.color});
      const nucMesh = new THREE.Mesh(sphereGeo, nucMat);
      nucMesh.scale.setScalar(c.radius);
      grp.add(nucMesh);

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
      disposables.push(nucMat, comaMat, tailMat);
      return {grp, comaMat, comaSprite, tailMesh, tailMat};
    });
    const tmpCometAntiSun = new THREE.Vector3();
    const tmpUpAxis = new THREE.Vector3(0, 1, 0);

    // Selection reticle ring
    const reticleGeo = new THREE.RingGeometry(1.3, 1.48, 40);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: '#c084fc',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const selectionReticle = new THREE.Mesh(reticleGeo, reticleMat);
    selectionReticle.visible = false;
    worldGroup.add(selectionReticle);
    disposables.push(reticleGeo, reticleMat);

    // Pre-allocated 3D explosion debris Points buffer
    const particlePositions = new Float32Array(MAX_PARTICLES * 3);
    const particleColors = new Float32Array(MAX_PARTICLES * 3);
    const particleGeo = new THREE.BufferGeometry();
    const pPosAttr = new THREE.BufferAttribute(particlePositions, 3);
    const pColAttr = new THREE.BufferAttribute(particleColors, 3);
    particleGeo.setAttribute('position', pPosAttr);
    particleGeo.setAttribute('color', pColAttr);
    particleGeo.setDrawRange(0, 0);
    const particleMat = new THREE.PointsMaterial({
      size: 6.2,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    particleSystem.frustumCulled = false;
    worldGroup.add(particleSystem);
    disposables.push(particleGeo, particleMat);

    // Shockwave pool meshes
    const shockwaveGroup = new THREE.Group();
    worldGroup.add(shockwaveGroup);
    const shockwaveGeo = new THREE.RingGeometry(0.92, 1.0, 48);
    disposables.push(shockwaveGeo);
    const shockwaveMeshes: THREE.Mesh[] = [];

    // Body PBR texture cache (albedo + bump + roughness per planet)
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textureCache = new Map<string, PlanetSurfaceMaps>();
    const getBodyMaps = (b: CelestialBody): PlanetSurfaceMaps => {
      const seedName = b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon' ? b.id : b.textureKind;
      const key = `${b.textureKind}:${b.color}:${seedName}`;
      let maps = textureCache.get(key);
      if (!maps) {
        const texW = isMobile ? 256 : b.kind === 'planet' ? 512 : 384;
        const texH = isMobile ? 128 : b.kind === 'planet' ? 256 : 192;
        maps = createPlanetSurfaceMaps({
          kind: b.textureKind,
          baseColorHex: b.color,
          seedKey: seedName,
          habitableZone: b.id === 'earth',
          earthLike: b.id === 'earth',
          width: texW,
          height: texH,
          maxAnisotropy,
        });
        textureCache.set(key, maps);
        disposables.push(maps.map, maps.bumpMap, maps.roughnessMap);
      }
      return maps;
    };

    const ATMOSPHERE_SPECS: Record<
      string,
      {color: string; intensity: number; power: number; scale: number}
    > = {
      earth: {color: '#4ea8ff', intensity: 1.32, power: 3.3, scale: 1.048},
      venus: {color: '#f5d996', intensity: 1.05, power: 3.6, scale: 1.045},
      mars: {color: '#e08962', intensity: 0.56, power: 4.1, scale: 1.036},
      jupiter: {color: '#e3b384', intensity: 0.52, power: 4.2, scale: 1.032},
      saturn: {color: '#e6cf9c', intensity: 0.48, power: 4.2, scale: 1.032},
      uranus: {color: '#8fe1eb', intensity: 0.72, power: 3.8, scale: 1.038},
      neptune: {color: '#528dff', intensity: 0.85, power: 3.6, scale: 1.04},
      titan: {color: '#e0a04f', intensity: 0.92, power: 3.5, scale: 1.046},
    };

    const bodyMeshes = new Map<string, BodyVisualEntry>();

    const attachRingToEntry = (entry: BodyVisualEntry, b: CelestialBody) => {
      const ringMat = new THREE.MeshStandardMaterial({
        map: b.id === 'uranus' ? ringTextureIce : ringTextureGold,
        side: THREE.DoubleSide,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.78,
        metalness: 0.02,
        envMapIntensity: 0.08,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.castShadow = !isSoftwareGl;
      ringMesh.receiveShadow = !isSoftwareGl;
      entry.spinGroup.add(ringMesh);
      entry.ringMesh = ringMesh;
      disposables.push(ringMat);
    };

    const createBodyVisual = (b: CelestialBody): BodyVisualEntry => {
      const root = new THREE.Group();
      root.position.set(b.x, b.y, b.z);

      const spinGroup = new THREE.Group();
      spinGroup.rotation.z = b.axialTiltRad;
      root.add(spinGroup);

      let surfaceMesh: THREE.Mesh | null = null;
      let surfaceMat: THREE.MeshStandardMaterial | null = null;
      let sunMat: THREE.MeshBasicMaterial | null = null;
      let cloudMesh: THREE.Mesh | null = null;
      let atmoMat: THREE.ShaderMaterial | null = null;
      let sunFlareSprite: THREE.Sprite | null = null;
      let sunFlareMat: THREE.SpriteMaterial | null = null;
      let ringMesh: THREE.Mesh | null = null;

      if (b.kind === 'sun') {
        const sunMaps = getBodyMaps(b);
        sunMat = new THREE.MeshBasicMaterial({
          map: sunMaps.map,
          color: new THREE.Color().setRGB(2.05, 1.82, 1.32),
        });
        surfaceMesh = new THREE.Mesh(sphereGeo, sunMat);
        spinGroup.add(surfaceMesh);

        const coronaMat = new THREE.SpriteMaterial({
          map: sunGlowTex,
          color: '#fbbf24',
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const corona = new THREE.Sprite(coronaMat);
        corona.scale.set(4.8, 4.8, 1);
        root.add(corona);

        sunFlareMat = new THREE.SpriteMaterial({
          map: sunFlareTex,
          color: '#fff4d6',
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        sunFlareSprite = new THREE.Sprite(sunFlareMat);
        sunFlareSprite.scale.set(9.6, 9.6, 1);
        root.add(sunFlareSprite);
        disposables.push(sunMat, coronaMat, sunFlareMat);
      } else if (b.kind === 'blackhole') {
        const coreMat = new THREE.MeshBasicMaterial({color: '#000000'});
        surfaceMesh = new THREE.Mesh(sphereGeo, coreMat);
        spinGroup.add(surfaceMesh);

        const accretionMat = new THREE.MeshBasicMaterial({
          map: ringTextureGold,
          color: new THREE.Color().setRGB(1.85, 0.92, 0.25),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        ringMesh = new THREE.Mesh(ringGeo, accretionMat);
        ringMesh.rotation.x = Math.PI / 2;
        spinGroup.add(ringMesh);

        const haloMat = new THREE.SpriteMaterial({
          map: bhGlowTex,
          color: '#a855f7',
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const halo = new THREE.Sprite(haloMat);
        halo.scale.set(5.2, 5.2, 1);
        root.add(halo);
        disposables.push(coreMat, accretionMat, haloMat);
      } else if (b.kind === 'rocket') {
        const rocketGroup = createRocketMeshGroup(b.rocketVariant ?? 'explorer');
        rocketGroup.scale.setScalar(0.55);
        spinGroup.add(rocketGroup);
      } else {
        const maps = getBodyMaps(b);
        surfaceMat = new THREE.MeshStandardMaterial({
          map: maps.map,
          bumpMap: maps.bumpMap,
          bumpScale: maps.bumpScale,
          roughnessMap: maps.roughnessMap,
          roughness: maps.roughness,
          metalness: maps.metalness,
          envMapIntensity: 0.1,
        });
        surfaceMesh = new THREE.Mesh(
          b.kind === 'asteroid' ? rockGeo : sphereGeo,
          surfaceMat,
        );
        surfaceMesh.castShadow = !isSoftwareGl;
        surfaceMesh.receiveShadow = !isSoftwareGl;
        spinGroup.add(surfaceMesh);
        disposables.push(surfaceMat);

        // Separate slowly rotating Earth cloud sphere
        if (b.id === 'earth') {
          const cloudMat = new THREE.MeshStandardMaterial({
            map: earthCloudTex,
            transparent: true,
            opacity: 0.88,
            roughness: 0.9,
            metalness: 0.0,
            depthWrite: false,
            envMapIntensity: 0.06,
          });
          cloudMesh = new THREE.Mesh(sphereGeo, cloudMat);
          cloudMesh.scale.setScalar(1.016);
          spinGroup.add(cloudMesh);
          disposables.push(cloudMat);
        }

        // Fresnel Atmosphere Glow Shader
        const atmoSpec = ATMOSPHERE_SPECS[b.id];
        if (atmoSpec) {
          atmoMat = createFresnelAtmosphereMaterial(
            atmoSpec.color,
            atmoSpec.intensity,
            atmoSpec.power,
          );
          const atmoMesh = new THREE.Mesh(sphereGeo, atmoMat);
          atmoMesh.scale.setScalar(atmoSpec.scale);
          root.add(atmoMesh);
          disposables.push(atmoMat);
        }
      }

      // Generous invisible raycast hit sphere for effortless planet/moon/rocket clicking
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData.bodyId = b.id;
      hitMesh.scale.setScalar(
        b.kind === 'rocket' ? 4.8 : b.kind === 'moon' || b.kind === 'dwarf' ? 2.8 : 1.75,
      );
      root.add(hitMesh);

      // Orbital trail Line
      const trailPositions = new Float32Array(MAX_TRAIL_POINTS * 3);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      trailGeo.setDrawRange(0, 0);
      const trailMat = new THREE.LineBasicMaterial({
        color: b.glowColor,
        transparent: true,
        opacity: b.kind === 'rocket' ? 0.85 : b.kind === 'moon' ? 0.3 : 0.42,
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      trailLine.frustumCulled = false;
      worldGroup.add(trailLine);
      worldGroup.add(root);
      disposables.push(trailGeo, trailMat);

      const entry: BodyVisualEntry = {
        root,
        spinGroup,
        surfaceMesh,
        surfaceMat,
        sunMat,
        cloudMesh,
        atmoMat,
        sunFlareSprite,
        sunFlareMat,
        ringMesh,
        hitMesh,
        trailLine,
        trailGeo,
        trailPositions,
        baseRadius: b.radius,
        lastHasRings: Boolean(b.hasRings),
      };

      if (b.hasRings && (b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon')) {
        attachRingToEntry(entry, b);
      }

      return entry;
    };

    const tmpCamDir = new THREE.Vector3();
    const tmpToSunDir = new THREE.Vector3();
    const tmpSunWorldPos = new THREE.Vector3(0, 0, 0);

    const syncVisualsWithBodies = (rotDt: number) => {
      const bodies = bodiesRef.current;
      const aliveIds = new Set(bodies.map((b) => b.id));

      // Remove destroyed bodies
      for (const [id, entry] of bodyMeshes.entries()) {
        if (!aliveIds.has(id)) {
          worldGroup.remove(entry.root);
          worldGroup.remove(entry.trailLine);
          bodyMeshes.delete(id);
        }
      }

      const sunBodyNow = bodies.find((item) => item.kind === 'sun');
      if (sunBodyNow) {
        tmpSunWorldPos.set(sunBodyNow.x, sunBodyNow.y, sunBodyNow.z);
      }

      const pickList: THREE.Object3D[] = [];
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        let entry = bodyMeshes.get(b.id);
        if (!entry) {
          entry = createBodyVisual(b);
          bodyMeshes.set(b.id, entry);
        }

        entry.root.position.set(b.x, b.y, b.z);

        // Scale visual root dynamically when user changes Massa/Ukuran or Sun explodes
        if (b.kind !== 'rocket') {
          entry.root.scale.setScalar(b.radius);
        } else {
          // Orient rocket nose toward current 3D velocity vector
          const velMag = Math.hypot(b.vx, b.vy, b.vz);
          if (velMag > 0.001) {
            tmpTargetVec.set(b.x + b.vx, b.y + b.vy, b.z + b.vz);
            entry.spinGroup.lookAt(tmpTargetVec);
          }
        }

        // Spin around local Y axis (+ slow independent atmospheric cloud drift on Earth)
        if (b.kind !== 'rocket') {
          const spinSign = b.rotationPeriodHours < 0 ? -1 : 1;
          const baseSpinSpeed = b.kind === 'blackhole' ? 1.8 : 0.45;
          entry.spinGroup.rotation.y += rotDt * baseSpinSpeed * b.rotationRate * spinSign;
          if (entry.cloudMesh) {
            entry.cloudMesh.rotation.y += rotDt * 0.14;
          }
        }

        // Update Fresnel atmosphere star position
        if (entry.atmoMat) {
          entry.atmoMat.uniforms.uStarWorldPos.value.copy(tmpSunWorldPos);
        }

        // Update ring visibility if toggled dynamically
        const wantsRings =
          Boolean(b.hasRings) &&
          (b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon');
        if (wantsRings !== entry.lastHasRings) {
          if (wantsRings && !entry.ringMesh) {
            attachRingToEntry(entry, b);
          } else if (!wantsRings && entry.ringMesh) {
            entry.spinGroup.remove(entry.ringMesh);
            entry.ringMesh = null;
          }
          entry.lastHasRings = wantsRings;
        }

        // Live temperature + planet damage crack emissive + Sun remnant appearance
        if (entry.surfaceMat) {
          applyTemperatureAppearance(
            entry.surfaceMat,
            b.baseTemperatureC,
            b.temperatureC,
            crackEmissiveTex,
            b.hp ?? 100,
          );
        } else if (entry.sunMat) {
          if (b.temperatureC > 15000) {
            entry.sunMat.color.setRGB(1.85, 2.1, 2.35);
          } else {
            entry.sunMat.color.setRGB(2.05, 1.82, 1.32);
          }
          sunPointLight.position.set(b.x, b.y, b.z);
          sunPointLight.color.set(b.temperatureC > 15000 ? '#e0f2fe' : '#fff8eb');
          sunShadowLight.position.set(b.x, b.y, b.z);
          sunShadowLight.color.set(b.temperatureC > 15000 ? '#e0f2fe' : '#fff8eb');

          if (entry.sunFlareSprite && entry.sunFlareMat) {
            camera.getWorldDirection(tmpCamDir);
            tmpToSunDir.set(b.x, b.y, b.z).sub(camera.position).normalize();
            const facing = Math.max(0, tmpCamDir.dot(tmpToSunDir));
            const flareBoost = Math.pow(facing, 2.2);
            entry.sunFlareMat.opacity = 0.28 + flareBoost * 0.62;
            const flareScale = 8.4 + flareBoost * 4.6;
            entry.sunFlareSprite.scale.set(flareScale, flareScale, 1);
          }
        }

        // Only rockets draw flight trails; planets & moons have ZERO trailing tails
        if (b.kind === 'rocket') {
          entry.trailLine.visible = true;
          const tLen = Math.min(b.trail.length, MAX_TRAIL_POINTS);
          for (let k = 0; k < tLen; k++) {
            const pt = b.trail[b.trail.length - tLen + k];
            entry.trailPositions[k * 3] = pt.x;
            entry.trailPositions[k * 3 + 1] = pt.y;
            entry.trailPositions[k * 3 + 2] = pt.z;
          }
          entry.trailGeo.setDrawRange(0, tLen);
          (entry.trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        } else {
          entry.trailLine.visible = false;
          entry.trailGeo.setDrawRange(0, 0);
        }

        pickList.push(entry.hitMesh);
      }

      // Aim Sun's tight shadow SpotLight at focused/closest ringed or planet body for crisp ring/planet shadows
      if (sunShadowLight.castShadow && sunBodyNow) {
        let shadowTargetBody: CelestialBody | undefined =
          bodies.find(
            (item) =>
              (item.id === simStateRef.current.selectedId ||
                item.id === cameraFollowIdRef.current) &&
              item.kind !== 'sun',
          ) ?? undefined;
        if (!shadowTargetBody) {
          let bestDist = Infinity;
          for (let i = 0; i < bodies.length; i++) {
            const item = bodies[i];
            if (item.kind !== 'planet') continue;
            const dCam = Math.hypot(
              item.x - camera.position.x,
              item.y - camera.position.y,
              item.z - camera.position.z,
            );
            const weightedDist = item.hasRings ? dCam * 0.55 : dCam;
            if (weightedDist < bestDist) {
              bestDist = weightedDist;
              shadowTargetBody = item;
            }
          }
        }
        if (shadowTargetBody) {
          const distFromSun = Math.max(
            20,
            Math.hypot(
              shadowTargetBody.x - sunBodyNow.x,
              shadowTargetBody.y - sunBodyNow.y,
              shadowTargetBody.z - sunBodyNow.z,
            ),
          );
          const spanRadius = shadowTargetBody.hasRings
            ? shadowTargetBody.radius * 3.1
            : shadowTargetBody.radius * 2.2;
          sunShadowLight.target.position.set(
            shadowTargetBody.x,
            shadowTargetBody.y,
            shadowTargetBody.z,
          );
          sunShadowLight.angle = THREE.MathUtils.clamp(
            Math.atan2(spanRadius, distFromSun),
            0.015,
            0.35,
          );
          sunShadowLight.shadow.camera.near = Math.max(10, distFromSun - spanRadius * 3.5);
          sunShadowLight.shadow.camera.far = distFromSun + spanRadius * 3.5;
          sunShadowLight.shadow.camera.updateProjectionMatrix();
        }
      }

      return pickList;
    };

    // Pre-allocated vectors for raycasting and camera follow
    const tmpTargetVec = new THREE.Vector3();
    const tmpNdc = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const eclipticPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const planeIntersectPt = new THREE.Vector3();
    const tmpColor = new THREE.Color();
    const tmpOffset = new THREE.Vector3();
    let currentPickTargets: THREE.Object3D[] = syncVisualsWithBodies(0);

    // Camera API exposed to React buttons
    threeApiRef.current = {
      zoomBy: (factor: number) => {
        tmpOffset.copy(camera.position).sub(controls.target);
        const len = Math.max(
          controls.minDistance,
          Math.min(controls.maxDistance, tmpOffset.length() * factor),
        );
        tmpOffset.setLength(len);
        camera.position.copy(controls.target).add(tmpOffset);
        controls.update();
      },
      resetCamera: () => {
        cameraFollowIdRef.current = null;
        controls.target.set(0, 0, 0);
        camera.position.set(0, 520, 960);
        controls.update();
      },
      focusBody: (id: string) => {
        const target = bodiesRef.current.find((b) => b.id === id);
        if (!target) return;
        cameraFollowIdRef.current = id;
        const dist = Math.max(18, target.radius * 5.2);
        controls.target.set(target.x, target.y, target.z);
        camera.position.set(target.x + dist * 0.7, target.y + dist * 0.65, target.z + dist);
        controls.update();
      },
      syncBodiesImmediately: () => {
        currentPickTargets = syncVisualsWithBodies(0);
        syncBeltInstancedMeshes();
      },
    };

    // Pointer click-vs-drag detection + optional 3D rocket drag-aiming
    let downX = 0;
    let downY = 0;
    let isAimDragging = false;

    const updateAimFromPointer = (e: globalThis.PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      tmpNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      tmpNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(tmpNdc, camera);
      if (!raycaster.ray.intersectPlane(eclipticPlane, planeIntersectPt)) return;

      const bodies = bodiesRef.current;
      const originBody =
        bodies.find((b) => b.id === simStateRef.current.rocketOriginId) ??
        bodies.find((b) => b.id === 'earth') ??
        bodies.find((b) => b.kind === 'planet');
      const sun = bodies.find((b) => b.kind === 'sun');
      if (!originBody) return;

      const rx = sun ? originBody.x - sun.x : originBody.x;
      const rz = sun ? originBody.z - sun.z : originBody.z;
      const rLen = Math.max(10, Math.hypot(rx, rz));
      const radialX = rx / rLen;
      const radialZ = rz / rLen;
      const progradeX = -radialZ;
      const progradeZ = radialX;

      const vx = planeIntersectPt.x - originBody.x;
      const vz = planeIntersectPt.z - originBody.z;
      const radComp = vx * radialX + vz * radialZ;
      const proComp = vx * progradeX + vz * progradeZ;
      let deg = Math.round((Math.atan2(proComp, radComp) * 180) / Math.PI);
      if (deg < 0) deg += 360;
      setRocketAngleDeg(deg);

      const dragDist = Math.hypot(vx, vz);
      const kmS = Math.max(8, Math.min(105, Math.round(dragDist * 0.28)));
      setRocketSpeedKmS(kmS);
    };

    const onPointerDown = (e: globalThis.PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      if (simStateRef.current.rocketPanelOpen && simStateRef.current.rocketAimOnScreen) {
        isAimDragging = true;
        controls.enabled = false;
        updateAimFromPointer(e);
      }
    };

    const onPointerMove = (e: globalThis.PointerEvent) => {
      if (!isAimDragging) return;
      updateAimFromPointer(e);
    };

    const onPointerUp = (e: globalThis.PointerEvent) => {
      if (isAimDragging) {
        isAimDragging = false;
        controls.enabled = true;
        return;
      }

      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return; // Dragged camera with OrbitControls

      const rect = renderer.domElement.getBoundingClientRect();
      tmpNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      tmpNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(tmpNdc, camera);

      const activeTool = simStateRef.current.spawnTool;
      if (activeTool) {
        if (raycaster.ray.intersectPlane(eclipticPlane, planeIntersectPt)) {
          spawnBodyAt3D(planeIntersectPt.x, planeIntersectPt.z, activeTool);
        }
        return;
      }

      const hits = raycaster.intersectObjects(
        [...currentPickTargets, asteroidInstanced, kuiperInstanced],
        false,
      );
      if (hits.length > 0) {
        const topHit = hits[0];
        const hitId = topHit.object.userData.bodyId as string | undefined;
        if (hitId) {
          setSelectedId(hitId);
          refreshInspector(hitId);
          const pickedBody = bodiesRef.current.find((b) => b.id === hitId);
          if (pickedBody && pickedBody.kind !== 'rocket' && pickedBody.kind !== 'blackhole') {
            setRocketTargetId(hitId);
          }
          return;
        }

        // Clicked an Asteroid Belt or Kuiper Belt object instance -> promote to editable CelestialBody!
        if (
          (topHit.object === asteroidInstanced || topHit.object === kuiperInstanced) &&
          topHit.instanceId !== undefined
        ) {
          const isAst = topHit.object === asteroidInstanced;
          const beltIdx = isAst
            ? astSlotToBeltIdx[topHit.instanceId]
            : kuiperBeltIndices[topHit.instanceId];
          const beltObj = beltObjectsRef.current[beltIdx];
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
            setSelectedId(promoted.id);
            refreshInspector(promoted.id);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      activePixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
      renderer.setPixelRatio(activePixelRatio);
      renderer.setSize(w, h);
      gMat.uniforms.uPixelRatio.value = activePixelRatio;
      if (composer && bloomPass) {
        composer.setSize(w, h);
        const bw = isMobile ? Math.max(1, Math.floor(w * 0.5)) : w;
        const bh = isMobile ? Math.max(1, Math.floor(h * 0.5)) : h;
        bloomPass.resolution.set(bw, bh);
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

      // 1. Handle DVR Rewind Playback OR Live Forward N-Body Simulation
      if (state.isRewinding) {
        const hist = historyRef.current;
        if (historyCursorRef.current > 0) {
          historyCursorRef.current -= 1;
          const snap = restoreSnapshot(hist[historyCursorRef.current]);
          bodiesRef.current = snap.bodies;
          particlesRef.current = snap.particles;
          shockwavesRef.current = snap.shockwaves;
          simYearsRef.current = snap.simYears;
          setHistoryMeta({length: hist.length, index: historyCursorRef.current});
          setSimYearsDisplay(snap.simYears);
        } else {
          setIsRewinding(false);
          setIsPlaying(false);
          showToast('Batas awal rekaman tercapai');
        }
      } else if (state.isPlaying && bodiesRef.current.length > 0) {
        // If user previously scrubbed back, trim future branch when resuming play forward
        if (
          historyCursorRef.current >= 0 &&
          historyCursorRef.current < historyRef.current.length - 1
        ) {
          historyRef.current = historyRef.current.slice(0, historyCursorRef.current + 1);
        }

        const earthOrbitSimTime =
          2 * Math.PI * Math.sqrt(Math.pow(AU_IN_WORLD_UNITS, 3) / (G_CONST * SUN_MASS));
        const yearsAdvance = YEARS_PER_REAL_SEC_AT_1X * state.timeScale * realDt;
        const totalSimDt = yearsAdvance * earthOrbitSimTime;
        simYearsRef.current += yearsAdvance;

        const maxAllowedSubsteps = isSoftwareGl ? 360 : 1400;
        const neededSubsteps = Math.ceil(Math.abs(totalSimDt) / 0.25);
        const substeps = Math.max(1, Math.min(maxAllowedSubsteps, neededSubsteps));

        const {removedIds, collisionIntensity, lastEventMessage, lastHitBodyId} =
          stepPhysicsBatch3D(
            bodiesRef.current,
            particlesRef.current,
            shockwavesRef.current,
            totalSimDt,
            realDt,
            substeps,
            state.collisionsEnabled,
            beltObjectsRef.current,
          );

        stepComets3D(cometsRef.current, bodiesRef.current, totalSimDt);
        interplanetaryDust.rotation.y += realDt * 0.014 * Math.min(25, state.timeScale);

        if (collisionIntensity > 0) {
          shakeIntensityRef.current = Math.min(
            3.2,
            shakeIntensityRef.current + collisionIntensity,
          );
        }
        if (lastEventMessage) {
          showToast(lastEventMessage);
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
          }
        }

        // Record trails ONLY for rockets (ZERO trailing tails behind planets/moons)
        if (frameCount % 2 === 0) {
          for (let i = 0; i < bodiesRef.current.length; i++) {
            const b = bodiesRef.current[i];
            if (b.kind !== 'rocket') continue;
            b.trail.push({x: b.x, y: b.y, z: b.z});
            if (b.trail.length > MAX_TRAIL_POINTS) {
              b.trail.shift();
            }
          }
        }

        // Record 5-min rewind snapshot every ~250ms
        if (now - lastSnapshotTimeRef.current >= 250) {
          lastSnapshotTimeRef.current = now;
          historyRef.current.push(
            createSnapshot(
              bodiesRef.current,
              particlesRef.current,
              shockwavesRef.current,
              simYearsRef.current,
            ),
          );
          if (historyRef.current.length > MAX_SNAPSHOTS) {
            historyRef.current.shift();
          }
          historyCursorRef.current = historyRef.current.length - 1;
        }
      }

      // 2. Sync Static Orbit Guide Toggle, Three.js Body Meshes, Belt Instances, Particles, Shockwaves
      orbitGuideGroup.visible = state.showOrbitLines;
      const visualRotDt = state.isPlaying && !state.isRewinding ? realDt : 0;
      currentPickTargets = syncVisualsWithBodies(visualRotDt);
      syncBeltInstancedMeshes();

      // Sync Zodiacal Light position with Sun & Oort Cloud visibility with camera zoom-out
      const sunBody = bodiesRef.current.find((b) => b.kind === 'sun');
      const sx = sunBody ? sunBody.x : 0;
      const sy = sunBody ? sunBody.y : 0;
      const sz = sunBody ? sunBody.z : 0;
      zodiacalDisk.position.set(sx, sy, sz);
      zodiacalDisk.visible = Boolean(sunBody);
      interplanetaryDust.position.set(sx, sy, sz);

      const camDist = camera.position.length();
      const oortVis = THREE.MathUtils.clamp((camDist - 1250) / 1350, 0.015, 0.28);
      oortMat.opacity = oortVis;

      // Sync 3 Periodic Comets + Sun-proximity Anti-Solar Tails
      const comets = cometsRef.current;
      for (let i = 0; i < comets.length && i < cometVisuals.length; i++) {
        const c = comets[i];
        const vis = cometVisuals[i];
        vis.grp.position.set(c.x, c.y, c.z);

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

      // Debris particles
      const particles = particlesRef.current;
      const pCount = Math.min(particles.length, MAX_PARTICLES);
      for (let i = 0; i < pCount; i++) {
        const p = particles[i];
        const fade = Math.max(0, p.life / p.maxLife);
        particlePositions[i * 3] = p.x;
        particlePositions[i * 3 + 1] = p.y;
        particlePositions[i * 3 + 2] = p.z;
        tmpColor.set(p.color).multiplyScalar(fade);
        particleColors[i * 3] = tmpColor.r;
        particleColors[i * 3 + 1] = tmpColor.g;
        particleColors[i * 3 + 2] = tmpColor.b;
      }
      particleGeo.setDrawRange(0, pCount);
      pPosAttr.needsUpdate = true;
      pColAttr.needsUpdate = true;

      // Shockwaves
      const shockwaves = shockwavesRef.current;
      while (shockwaveMeshes.length < shockwaves.length) {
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
        if (i < shockwaves.length) {
          const sw = shockwaves[i];
          mesh.visible = true;
          mesh.position.set(sw.x, sw.y, sw.z);
          mesh.scale.setScalar(sw.radius);
          mesh.lookAt(camera.position);
          const m = mesh.material as THREE.MeshBasicMaterial;
          m.color.set(sw.color);
          m.opacity = Math.max(0, sw.alpha);
        } else {
          mesh.visible = false;
        }
      }

      // Selection reticle
      if (state.selectedId) {
        const sel = bodiesRef.current.find((b) => b.id === state.selectedId);
        if (sel) {
          selectionReticle.visible = true;
          selectionReticle.position.set(sel.x, sel.y, sel.z);
          selectionReticle.scale.setScalar(sel.radius * 1.18 + 1.2);
          selectionReticle.lookAt(camera.position);
        } else {
          selectionReticle.visible = false;
        }
      } else {
        selectionReticle.visible = false;
      }

      // Seamless intro pull-out from Matahari when entered from Milky Way Galaxy
      if (entryGlideActive) {
        const dampAlpha = 1 - Math.exp(-2.6 * realDt);
        tmpTargetVec.set(0, 520, 960);
        camera.position.lerp(tmpTargetVec, dampAlpha);
        if (camera.position.distanceTo(tmpTargetVec) < 3.0) {
          camera.position.copy(tmpTargetVec);
          entryGlideActive = false;
        }
      }

      // Camera Follow & Screen Shake
      if (cameraFollowIdRef.current) {
        const target = bodiesRef.current.find((b) => b.id === cameraFollowIdRef.current);
        if (target) {
          entryGlideActive = false;
          tmpOffset.set(
            target.x - controls.target.x,
            target.y - controls.target.y,
            target.z - controls.target.z,
          );
          controls.target.set(target.x, target.y, target.z);
          camera.position.add(tmpOffset);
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

      // Live dashed prediction trajectory when Rocket panel is open
      if (state.hudVisible && state.rocketPanelOpen) {
        const launch = computeLaunchState(
          bodiesRef.current,
          state.rocketOriginId,
          state.rocketAngleDeg,
          state.rocketSpeedKmS,
        );
        const pred = predictRocketTrajectory3D(
          bodiesRef.current,
          launch.x,
          launch.y,
          launch.z,
          launch.vx,
          launch.vy,
          launch.vz,
          MAX_PRED_PTS - 1,
          0.55,
        );
        const pLen = Math.min(pred.points.length, MAX_PRED_PTS);
        for (let i = 0; i < pLen; i++) {
          const pt = pred.points[i];
          predPositions[i * 3] = pt.x;
          predPositions[i * 3 + 1] = pt.y;
          predPositions[i * 3 + 2] = pt.z;
        }
        predGeo.setDrawRange(0, pLen);
        (predGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        predictionLine.computeLineDistances();
        predMat.color.set(
          state.rocketVariant === 'nuclear'
            ? '#facc15'
            : state.rocketVariant === 'small_destroyer'
              ? '#fb923c'
              : '#38bdf8',
        );
        predictionLine.visible = pLen > 1;

        if (pred.impactPoint) {
          predImpactRing.visible = true;
          predImpactRing.position.set(
            pred.impactPoint.x,
            pred.impactPoint.y,
            pred.impactPoint.z,
          );
          predImpactRing.lookAt(camera.position);
          predRingMat.color.set(state.rocketVariant === 'explorer' ? '#38bdf8' : '#ef4444');
        } else {
          predImpactRing.visible = false;
        }

        if (frameCount % 8 === 0) {
          setPredictedImpactName(pred.impactBodyName);
          if (pred.impactBodyId) {
            setRocketTargetId(pred.impactBodyId);
          }
        }
      } else {
        predictionLine.visible = false;
        predImpactRing.visible = false;
      }

      // Refresh React HUD counters periodically (every 8 frames)
      if (frameCount % 8 === 0) {
        setSimYearsDisplay(simYearsRef.current);
        setHistoryMeta({
          length: historyRef.current.length,
          index: Math.max(0, historyCursorRef.current),
        });
        if (state.selectedId) {
          refreshInspector(state.selectedId);
        }
      }

      gMat.uniforms.uTime.value = now * 0.001;
      controls.update();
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
      if (timerId !== null) window.clearTimeout(timerId);
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('start', cancelEntryGlide);
      controls.dispose();
      renderPass?.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      vignettePass?.dispose();
      fxaaPass?.dispose();
      composer?.dispose();
      for (const d of disposables) {
        d.dispose();
      }
      renderer.dispose();
      threeApiRef.current = null;
    };
  }, [computeLaunchState, enteredFromGalaxy, refreshInspector, showToast, spawnBodyAt3D]);

  // Logarithmic 1x .. 10000x slider helpers
  const sliderToSpeed = (exp: number): number => {
    const val = Math.pow(10, exp);
    return val < 10 ? Number(val.toFixed(1)) : Math.round(val);
  };
  const speedToSlider = (spd: number): number => Math.log10(Math.max(1, spd));

  const simulatedYearsPerSec = YEARS_PER_REAL_SEC_AT_1X * timeScale;
  const speedRateLabel =
    simulatedYearsPerSec >= 1
      ? `${Math.round(simulatedYearsPerSec).toLocaleString('id-ID')} thn/dtk`
      : `${Math.round(simulatedYearsPerSec * 365.25)} hr/dtk`;

  const secondsBehindLive = Math.max(
    0,
    Math.round((historyMeta.length - 1 - historyMeta.index) * 0.25),
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#04060e] text-white select-none">
      {/* Dedicated Empty WebGL Container */}
      <div
        ref={mountRef}
        className={`h-full w-full ${
          spawnTool ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Top-Left Action Bar */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 sm:top-4 sm:left-4 sm:gap-2">
        <button
          type="button"
          onClick={onBackToModes}
          className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a0f22]/94 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#7c3aed] hover:bg-[#28018a]"
        >
          <Compass className="h-4 w-4 text-violet-300" />
          <span>Mode</span>
        </button>

        <button
          type="button"
          onClick={() => setHudVisible((v) => !v)}
          className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a0f22]/94 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#7c3aed] hover:bg-[#28018a]"
        >
          {hudVisible ? (
            <>
              <EyeOff className="h-4 w-4 text-violet-300" />
              <span className="hidden sm:inline">Sembunyikan UI</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 text-violet-300" />
              <span>Tampilkan UI</span>
            </>
          )}
        </button>

        {/* Spawn Objects & Rocket Quick Toggles */}
        {hudVisible && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a0f22]/94 p-1">
            <button
              type="button"
              onClick={() => {
                setRocketPanelOpen(false);
                setSpawnTool((p) => (p === 'planet' ? null : 'planet'));
              }}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                spawnTool === 'planet'
                  ? 'bg-[#28018a] text-white ring-1 ring-violet-400'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Planet</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRocketPanelOpen(false);
                setSpawnTool((p) => (p === 'asteroid' ? null : 'asteroid'));
              }}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                spawnTool === 'asteroid'
                  ? 'bg-[#28018a] text-white ring-1 ring-violet-400'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Asteroid</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRocketPanelOpen(false);
                setSpawnTool((p) => (p === 'blackhole' ? null : 'blackhole'));
              }}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                spawnTool === 'blackhole'
                  ? 'bg-purple-700 text-white ring-1 ring-purple-300'
                  : 'text-slate-200 hover:bg-purple-700/70'
              }`}
            >
              <CircleDot className="h-3.5 w-3.5" />
              <span>Black Hole</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSpawnTool(null);
                setRocketPanelOpen((o) => !o);
              }}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                rocketPanelOpen
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-amber-200 hover:bg-amber-500/20'
              }`}
            >
              <Rocket className="h-3.5 w-3.5" />
              <span>Roket</span>
            </button>
          </div>
        )}

        {/* Zoom / Reset Camera */}
        {hudVisible && (
          <div className="pointer-events-auto hidden items-center gap-1 rounded-xl border border-white/15 bg-[#0a0f22]/94 p-1 md:inline-flex">
            <button
              type="button"
              onClick={() => threeApiRef.current?.zoomBy(0.76)}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-white hover:bg-[#28018a]"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => threeApiRef.current?.zoomBy(1.3)}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-white hover:bg-[#28018a]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => threeApiRef.current?.resetCamera()}
              className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-[#28018a] hover:text-white"
            >
              Pusat
            </button>
          </div>
        )}
      </div>

      {/* Spawn / Toast Status Banner */}
      {(spawnTool || toast) && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-30 -translate-x-1/2 sm:top-4">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-violet-400/45 bg-[#160b35]/95 px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              {spawnTool
                ? `Klik area 3D untuk menaruh ${
                    spawnTool === 'planet'
                      ? 'Planet Baru'
                      : spawnTool === 'asteroid'
                        ? 'Asteroid'
                        : 'Black Hole'
                  }`
                : toast}
            </span>
            {spawnTool && (
              <button
                type="button"
                onClick={() => setSpawnTool(null)}
                className="ml-1 cursor-pointer rounded-full bg-white/15 px-2 py-0.5 text-[11px] hover:bg-white/25"
              >
                Batal
              </button>
            )}
          </div>
        </div>
      )}

      {/* Emulator Roket Launcher Card */}
      {hudVisible &&
        rocketPanelOpen &&
        (() => {
          const bodies = bodiesRef.current;
          const originOptions = bodies.filter(
            (b) => b.kind === 'planet' || b.kind === 'dwarf',
          );
          const damageableTargets = bodies.filter(
            (b) => b.kind === 'planet' || b.kind === 'dwarf' || b.kind === 'moon',
          );
          const activeTarget =
            bodies.find((b) => b.id === rocketTargetId) ??
            damageableTargets[0] ??
            null;
          const targetHp = activeTarget ? Math.max(0, activeTarget.hp ?? 100) : 0;
          const targetHits = activeTarget ? activeTarget.rocketHits ?? 0 : 0;
          const dmgPerShot = activeTarget
            ? computeRocketDamage(activeTarget, rocketVariant)
            : 0;
          const shotsNeeded =
            dmgPerShot > 0 ? Math.ceil(targetHp / dmgPerShot) : null;
          const hpStatusLabel =
            targetHp <= 0 ? 'Hancur' : targetHp <= 55 ? 'Retak' : 'Sehat';

          return (
            <section
              aria-label="Emulator Roket"
              className="pointer-events-auto fixed top-16 left-2 z-25 max-h-[calc(100dvh-185px)] w-[295px] overflow-y-auto rounded-2xl border border-amber-400/35 bg-[#0a0f22]/96 p-3.5 shadow-2xl sm:top-18 sm:left-4 sm:w-[320px]"
            >
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 font-[var(--font-display)] text-sm font-bold text-amber-200">
                  <Rocket className="h-4 w-4" />
                  <span>Sistem Roket 3D</span>
                </h3>
                <span className="font-mono text-xs font-bold text-white tabular-nums">
                  {rocketSpeedKmS} km/s · {rocketAngleDeg}°
                </span>
              </div>

              {/* 3 Rocket Types */}
              <div className="mt-2.5 space-y-1.5">
                <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Pilih Jenis Roket
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {
                        id: 'explorer',
                        title: 'Penjelajah',
                        sub: 'Orbit / Aman',
                        activeCls: 'bg-sky-500 text-slate-950 ring-1 ring-sky-300',
                      },
                      {
                        id: 'small_destroyer',
                        title: 'Penghancur',
                        sub: '5x Hancur',
                        activeCls: 'bg-orange-500 text-slate-950 ring-1 ring-orange-300',
                      },
                      {
                        id: 'nuclear',
                        title: 'Nuklir',
                        sub: '1-4x Hancur',
                        activeCls: 'bg-rose-600 text-white ring-1 ring-amber-300',
                      },
                    ] as const
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setRocketVariant(v.id)}
                      className={`cursor-pointer rounded-xl px-2 py-2 text-center transition-colors ${
                        rocketVariant === v.id
                          ? v.activeCls
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      <div className="text-[11px] font-bold leading-tight">{v.title}</div>
                      <div className="mt-0.5 text-[9px] opacity-85">{v.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Launch Origin & 3D Drag-Aim Toggle */}
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <label className="text-[10px] text-slate-300">
                  Lokasi Luncur
                  <select
                    value={rocketOriginId}
                    onChange={(e) => setRocketOriginId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#121936] px-2 py-1.5 text-xs text-white"
                  >
                    {originOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-col justify-end">
                  <button
                    type="button"
                    onClick={() => setRocketAimOnScreen((v) => !v)}
                    className={`min-h-[32px] cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      rocketAimOnScreen
                        ? 'bg-emerald-500 text-slate-950 ring-1 ring-emerald-200'
                        : 'bg-white/10 text-sky-200 hover:bg-white/20'
                    }`}
                  >
                    {rocketAimOnScreen ? 'Bidik Layar: ON' : 'Bidik di Layar 3D'}
                  </button>
                </div>
              </div>

              {/* 360 Degree Direction Slider & Quick Presets */}
              <label className="mt-2.5 block text-[11px] text-slate-300">
                <div className="flex items-center justify-between">
                  <span>Arah Luncur (360°)</span>
                  <span className="font-mono font-semibold text-sky-300 tabular-nums">
                    {rocketAngleDeg}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={359}
                  step={1}
                  value={rocketAngleDeg}
                  onChange={(e) => setRocketAngleDeg(Number(e.target.value))}
                  className="mt-1 h-2 w-full cursor-pointer accent-sky-400"
                />
              </label>
              <div className="mt-1 grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => setRocketAngleDeg(90)}
                  className="cursor-pointer rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-[#28018a]"
                >
                  Orbit (90°)
                </button>
                <button
                  type="button"
                  onClick={() => setRocketAngleDeg(180)}
                  className="cursor-pointer rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-[#28018a]"
                >
                  Ke Matahari (180°)
                </button>
                <button
                  type="button"
                  onClick={() => setRocketAngleDeg(0)}
                  className="cursor-pointer rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-[#28018a]"
                >
                  Ke Luar (0°)
                </button>
              </div>

              {/* Thrust / Initial Velocity Slider */}
              <label className="mt-2.5 block text-[11px] text-slate-300">
                <div className="flex items-center justify-between">
                  <span>Kekuatan Dorong</span>
                  <span className="font-mono font-semibold text-amber-200 tabular-nums">
                    {rocketSpeedKmS} km/s
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={110}
                  step={1}
                  value={rocketSpeedKmS}
                  onChange={(e) => setRocketSpeedKmS(Number(e.target.value))}
                  className="mt-1 h-2 w-full cursor-pointer accent-amber-400"
                />
              </label>
              <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                <span>5 km/s (Jatuh)</span>
                <span>30 (Orbit)</span>
                <span>110 (Ngebut)</span>
              </div>

              {predictedImpactName && (
                <p className="mt-2 rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                  Prediksi Lintasan: Mengarah ke {predictedImpactName}
                </p>
              )}

              {/* Target Planet HP Bar & Hit Counter */}
              {activeTarget && (
                <div className="mt-2.5 rounded-xl border border-white/12 bg-white/[0.04] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={activeTarget.id}
                      onChange={(e) => setRocketTargetId(e.target.value)}
                      className="max-w-[140px] rounded-md border border-white/15 bg-[#121936] px-1.5 py-1 text-[11px] font-semibold text-white"
                    >
                      {damageableTargets.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        targetHp <= 0
                          ? 'text-rose-400'
                          : targetHp <= 55
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                      }`}
                    >
                      {targetHp}% {hpStatusLabel}
                    </span>
                  </div>

                  {/* HP Progress Bar (100% Sehat -> 50% Retak -> 0% Hancur) */}
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${
                        targetHp <= 35
                          ? 'bg-rose-500'
                          : targetHp <= 55
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                      }`}
                      style={{width: `${targetHp}%`}}
                    />
                  </div>

                  <p className="mt-1.5 text-[11px] leading-snug text-slate-200">
                    {shotsNeeded !== null ? (
                      <>
                        Planet ini sudah ditembak{' '}
                        <span className="font-bold text-amber-300">{targetHits} kali</span>,
                        butuh{' '}
                        <span className="font-bold text-rose-300">{shotsNeeded} kali lagi</span>{' '}
                        untuk hancur.
                      </>
                    ) : (
                      <>
                        Planet ini sudah ditembak{' '}
                        <span className="font-bold text-amber-300">{targetHits} kali</span>.
                        Mode Penjelajah tidak merusak planet.
                      </>
                    )}
                  </p>
                </div>
              )}

              {/* Launch Buttons */}
              <div className="mt-3 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleLaunchRocket('custom')}
                  className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <Rocket className="h-4 w-4" />
                  <span>Tembakkan Roket</span>
                </button>

                {rocketVariant === 'explorer' && (
                  <button
                    type="button"
                    onClick={() => handleLaunchRocket('planet_orbit')}
                    title="Masukkan Roket Penjelajah mengorbit planet asal"
                    className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl bg-sky-500/25 px-2.5 py-2 text-[11px] font-bold text-sky-200 ring-1 ring-sky-400/50 transition-colors hover:bg-sky-500 hover:text-slate-950"
                  >
                    Orbit Planet
                  </button>
                )}
              </div>
            </section>
          );
        })()}

      {/* Selected Planet Inspector & Live Control Panel */}
      {hudVisible && inspectorData && (
        <PlanetInspectorPanel
          data={inspectorData}
          onClose={() => {
            cameraFollowIdRef.current = null;
            setSelectedId(null);
            setInspectorData(null);
          }}
          onFocusCamera={() => {
            if (selectedId) threeApiRef.current?.focusBody(selectedId);
          }}
          onChangeTemperature={handleChangeTemperature}
          onChangeRotationRate={handleChangeRotationRate}
          onApplyOrbitVelocityScale={handleApplyOrbitVelocityScale}
          onChangeMassScale={handleChangeMassScale}
          onToggleRings={handleToggleRings}
          onExplodeThisPlanet={handleExplodeSelected}
        />
      )}

      {/* Bottom Time Control Dock */}
      {hudVisible && (
        <section
          aria-label="Panel Kontrol Waktu"
          className="pointer-events-auto fixed inset-x-2 bottom-2 z-20 mx-auto max-w-4xl rounded-2xl border border-white/15 bg-[#0a0f22]/94 px-3 py-2.5 shadow-2xl sm:inset-x-4 sm:bottom-3 sm:px-4 sm:py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Play/Pause, Rewind, Reset, Skip Star Explosion */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsRewinding(false);
                  setIsPlaying((p) => !p);
                }}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  isPlaying && !isRewinding
                    ? 'bg-[#28018a] text-white hover:bg-[#3b07bd]'
                    : 'bg-emerald-600 text-white hover:bg-emerald-500'
                }`}
              >
                {isPlaying && !isRewinding ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRewinding((r) => !r);
                  setIsPlaying(false);
                }}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isRewinding
                    ? 'bg-violet-600 text-white ring-1 ring-violet-300'
                    : 'bg-white/10 text-slate-200 hover:bg-[#28018a]'
                }`}
              >
                <Rewind className="h-4 w-4" />
                <span>Rewind</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#28018a]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={handleSkipToStarExplosion}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow transition-transform hover:scale-[1.02]"
              >
                <Sun className="h-4 w-4" />
                <Flame className="h-3.5 w-3.5" />
                <span>Skip ke Ledakan Bintang</span>
              </button>
            </div>

            {/* Simulated Time, Orbit Lines Toggle & Collision Toggle */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowOrbitLines((o) => !o)}
                className={`min-h-[34px] cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  showOrbitLines
                    ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                Garis Orbit: {showOrbitLines ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setCollisionsEnabled((c) => !c)}
                className={`min-h-[34px] cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  collisionsEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                Tabrakan: {collisionsEnabled ? 'ON' : 'OFF'}
              </button>
              <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                Tahun {simYearsDisplay.toFixed(1)}
              </span>
            </div>
          </div>

          {/* Speed Slider (1x - 10000x) & 5-Min Rewind Scrubber */}
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4">
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300">Kecepatan Waktu (1x – 10.000x)</span>
                <span className="font-mono font-bold text-violet-300 tabular-nums">
                  {timeScale.toLocaleString('id-ID')}x ({speedRateLabel})
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                step={0.05}
                value={speedToSlider(timeScale)}
                onChange={(e) => setTimeScale(sliderToSpeed(Number(e.target.value)))}
                aria-label="Kecepatan Waktu"
                className="mt-1 h-2 w-full cursor-pointer accent-violet-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300">Rekaman Mundur (maks 5 menit)</span>
                <span className="font-mono font-semibold text-amber-200 tabular-nums">
                  {secondsBehindLive === 0 ? 'LIVE' : `-${secondsBehindLive} dtk`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, historyMeta.length - 1)}
                step={1}
                value={Math.min(historyMeta.index, Math.max(0, historyMeta.length - 1))}
                onChange={(e) => handleScrubHistory(Number(e.target.value))}
                aria-label="Scrub Rekaman Mundur Waktu"
                className="mt-1 h-2 w-full cursor-pointer accent-amber-400"
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
