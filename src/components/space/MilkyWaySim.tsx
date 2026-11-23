import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js';
import {VignetteShader} from 'three/examples/jsm/shaders/VignetteShader.js';
import {
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Minus,
  Orbit,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  createAnimatedStarMaterial,
  createEarthCloudTexture,
  createFresnelAtmosphereMaterial,
  createGlowTexture,
  createJaggedRockGeometry,
  createPlanetaryParticleRing,
  createPlanetSurfaceMaps,
  createSharpStarTexture,
  createSpiralDustLaneTexture,
  createSpiralGalaxyNebulaTexture,
  createStarCoronaShellMaterial,
  createStarFlareTexture,
  createTwinklingStarfieldMaterial,
  detectLikelyMobile,
  detectSoftwareWebGL,
  type ParticleRingBundle,
  type PlanetSurfaceMaps,
} from './threeSpaceHelpers';
import {
  FEATURED_STAR_SYSTEMS,
  type FeaturedStarSystem,
} from './galaxyData';

interface MilkyWaySimProps {
  onBackToModes: () => void;
  onEnterSolarSystem: () => void;
  hudVisible?: boolean;
  onToggleHud?: () => void;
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
  },
  {
    id: 'arm-perseus',
    label: 'Lengan Perseus',
    tone: 'arm',
    x: Math.cos(ARM_PERSEUS_ANGLE) * ARM_PERSEUS_R,
    y: 5,
    z: Math.sin(ARM_PERSEUS_ANGLE) * ARM_PERSEUS_R,
  },
  {
    id: 'arm-sagittarius',
    label: 'Lengan Sagittarius',
    tone: 'arm',
    x: Math.cos(ARM_SAGITTARIUS_ANGLE) * ARM_SAGITTARIUS_R,
    y: 5,
    z: Math.sin(ARM_SAGITTARIUS_ANGLE) * ARM_SAGITTARIUS_R,
  },
  {
    id: 'arm-orion',
    label: 'Lengan Orion',
    tone: 'arm',
    x: 174,
    y: 5,
    z: -146,
  },
  {
    id: 'nebula-orion',
    label: 'Nebula Orion',
    tone: 'nebula',
    x: 120,
    y: 6,
    z: -74,
  },
  {
    id: 'nebula-carina',
    label: 'Nebula Carina',
    tone: 'nebula',
    x: Math.cos(CARINA_NEBULA_ANGLE) * CARINA_NEBULA_R,
    y: 6,
    z: Math.sin(CARINA_NEBULA_ANGLE) * CARINA_NEBULA_R,
  },
  {
    id: 'nebula-lagoon',
    label: 'Nebula Lagoon',
    tone: 'nebula',
    x: Math.cos(LAGOON_NEBULA_ANGLE) * LAGOON_NEBULA_R,
    y: 6,
    z: Math.sin(LAGOON_NEBULA_ANGLE) * LAGOON_NEBULA_R,
  },
  {
    id: 'cluster-omega',
    label: 'Gugus Bintang Omega',
    tone: 'cluster',
    x: Math.cos(0.4) * 145,
    y: 34,
    z: Math.sin(0.4) * 145,
  },
  {
    id: 'cluster-hercules',
    label: 'Gugus Bintang Hercules',
    tone: 'cluster',
    x: Math.cos(Math.PI + 0.4) * 197,
    y: 48,
    z: Math.sin(Math.PI + 0.4) * 197,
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

export function MilkyWaySim({
  onBackToModes,
  onEnterSolarSystem,
  hudVisible: controlledHudVisible,
  onToggleHud,
}: MilkyWaySimProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLButtonElement | null>(null);
  const landmarkLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const featuredLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const cameraApiRef = useRef<{
    zoomBy: (factor: number) => void;
    resetView: () => void;
    focusSun: () => void;
    enterSunTransition: () => void;
    focusFeaturedStar: (starIdx: number) => void;
    clearStarLock: () => void;
  } | null>(null);

  const [localHudVisible, setLocalHudVisible] = useState(true);
  const hudVisible = controlledHudVisible ?? localHudVisible;
  const toggleHud = () => {
    if (onToggleHud) {
      onToggleHud();
    } else {
      setLocalHudVisible((v) => !v);
    }
  };

  const [autoRotate, setAutoRotate] = useState(true);
  const [nebulaBrightness, setNebulaBrightness] = useState(25);
  const [selectedStar, setSelectedStar] = useState<SelectedStarInfo | null>(null);
  const [exoplanetMenuOpen, setExoplanetMenuOpen] = useState(false);
  const [warpingToSolar, setWarpingToSolar] = useState(false);
  const [localOrbitLines, setLocalOrbitLines] = useState(true);
  const [localTimeScale, setLocalTimeScale] = useState<1 | 10 | 100>(1);

  const hudVisibleRef = useRef(hudVisible);
  const autoRotateRef = useRef(autoRotate);
  const nebulaBrightnessRef = useRef(nebulaBrightness);
  const onEnterSolarRef = useRef(onEnterSolarSystem);
  const selectedStarRef = useRef<SelectedStarInfo | null>(selectedStar);
  const localOrbitLinesRef = useRef(localOrbitLines);
  const localTimeScaleRef = useRef(localTimeScale);

  useEffect(() => {
    hudVisibleRef.current = hudVisible;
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

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.25, 3400);
    camera.position.set(0, 215, 395);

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
    scene.add(new THREE.AmbientLight('#64748b', 0.075));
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
      const bloomW = isMobile ? Math.max(1, Math.floor(width * 0.5)) : width;
      const bloomH = isMobile ? Math.max(1, Math.floor(height * 0.5)) : height;
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(bloomW, bloomH),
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
    controls.target.set(0, 0, 0);
    controls.update();

    const galaxyGroup = new THREE.Group();
    scene.add(galaxyGroup);

    const disposables: Array<{dispose: () => void}> = [];

    const starTexture = createSharpStarTexture(64);
    const nebulaTexture = createGlowTexture(
      'rgba(255,248,235,0.58)',
      'rgba(167,139,250,0.34)',
      'rgba(0,0,0,0)',
      128,
    );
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
    const magentaNebulaTex = createGlowTexture(
      'rgba(244,114,182,0.82)',
      'rgba(139,92,246,0.38)',
      'rgba(0,0,0,0)',
      128,
    );
    const cyanNebulaTex = createGlowTexture(
      'rgba(56,189,248,0.75)',
      'rgba(99,102,241,0.32)',
      'rgba(0,0,0,0)',
      128,
    );
    const spiralNebulaTex = createSpiralGalaxyNebulaTexture(1024);
    const spiralDustTex = createSpiralDustLaneTexture(1024);
    disposables.push(
      starTexture,
      nebulaTexture,
      dustCloudTexture,
      coreTexture,
      magentaNebulaTex,
      cyanNebulaTex,
      spiralNebulaTex,
      spiralDustTex,
    );

    // Cohesive Galactic Rotation Speed (shared identically by stars, nebula, dust, and featured systems)
    const GALAXY_ROTATION_SPEED = 0.022;

    // 1. Dense 26,000-Star Milky Way (ultra-dense luminous core, full continuous spiral arms, 10 packed star clusters)
    const starCount = 26000;
    const positions = new Float32Array(starCount * 3);
    const starPos64 = new Float64Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const arms = 4;
    const coreHotColor = new THREE.Color('#fffbeb');
    const coreAmberColor = new THREE.Color('#fde68a');
    const innerArmColor = new THREE.Color('#c4b5fd');
    const outerArmColor = new THREE.Color('#60a5fa');
    const warmAccent = new THREE.Color('#fcd34d');
    const redDwarfAccent = new THREE.Color('#fca5a5');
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
        // 4 dense continuous logarithmic spiral arms with Gaussian bell scatter
        const armIndex = i % arms;
        const radius = 32 + Math.pow(Math.random(), 0.82) * 278;
        const spin = radius * 0.021;
        const branchAngle = (armIndex / arms) * Math.PI * 2;
        const bell = (Math.random() + Math.random() - 1) * (0.36 + radius * 0.0009);
        const angle = branchAngle + spin + bell;

        const thickness = 13 * Math.exp(-radius / 170) + 2.8;
        starPos64[idx] = Math.cos(angle) * radius;
        starPos64[idx + 1] = (Math.random() + Math.random() - 1) * thickness;
        starPos64[idx + 2] = Math.sin(angle) * radius;

        const t = Math.min(1, radius / 285);
        tempColor.copy(innerArmColor).lerp(outerArmColor, t);
        const tintRoll = Math.random();
        if (tintRoll < 0.22) {
          tempColor.lerp(warmAccent, 0.75);
        } else if (tintRoll < 0.3) {
          tempColor.lerp(redDwarfAccent, 0.6);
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

    // 3. Sagittarius A* Supermassive Black Hole & Pinpoint-to-Soft Galactic Core (Fixed at 0,0,0)
    const sgrGroup = new THREE.Group();
    galaxyGroup.add(sgrGroup);

    const sgrHorizonGeo = new THREE.SphereGeometry(3.8, 24, 24);
    const sgrHorizonMat = new THREE.MeshBasicMaterial({color: '#020205'});
    sgrGroup.add(new THREE.Mesh(sgrHorizonGeo, sgrHorizonMat));

    const sgrPhotonGeo = new THREE.TorusGeometry(5.6, 0.45, 12, 48);
    const sgrPhotonMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.92,
    });
    const sgrPhotonMesh = new THREE.Mesh(sgrPhotonGeo, sgrPhotonMat);
    sgrPhotonMesh.rotation.x = Math.PI / 2 - 0.18;
    sgrGroup.add(sgrPhotonMesh);

    const sgrDiskGeo = new THREE.RingGeometry(6.4, 18, 56);
    const sgrDiskMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sgrDiskMesh = new THREE.Mesh(sgrDiskGeo, sgrDiskMat);
    sgrDiskMesh.rotation.x = Math.PI / 2;
    sgrGroup.add(sgrDiskMesh);

    const coreWhiteMat = new THREE.SpriteMaterial({
      map: coreTexture,
      color: '#ffffff',
      transparent: true,
      opacity: 0.82,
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
      opacity: 0.36,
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
      color: '#a855f7',
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreVioletAura = new THREE.Sprite(coreVioletAuraMat);
    coreVioletAura.scale.set(240, 148, 1);
    sgrGroup.add(coreVioletAura);

    disposables.push(
      sgrHorizonGeo,
      sgrHorizonMat,
      sgrPhotonGeo,
      sgrPhotonMat,
      sgrDiskGeo,
      sgrDiskMat,
      coreWhiteMat,
      coreSpriteMat,
      coreHaloSpriteMat,
      coreVioletAuraMat,
    );

    // 4. Deep Space Background Star Sphere (varied sizes, spectral colors, gentle twinkling)
    const bgCount = isMobile ? 1600 : 2600;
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
    const localEarthCloudTex = createEarthCloudTexture(
      'exo-clouds',
      0.48,
      isMobile ? 256 : 384,
      isMobile ? 128 : 192,
    );
    const localHostStarGeo = new THREE.SphereGeometry(0.62, 32, 26);
    const localHostStarMat = createAnimatedStarMaterial(5778, '#fde047');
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
    const localCompanionStarMat = createAnimatedStarMaterial(3600, '#fb923c');
    const localCompanionStarMesh = new THREE.Mesh(localHostStarGeo, localCompanionStarMat);
    localCompanionStarMesh.visible = false;
    localSystemGroup.add(localCompanionStarMesh);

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
      isSoftwareGl ? 20 : isMobile ? 28 : 38,
      isSoftwareGl ? 16 : isMobile ? 22 : 28,
    );
    const localRingBoulderGeo = createJaggedRockGeometry(777, 0);
    const localOrbitMat = new THREE.LineBasicMaterial({
      color: '#94a3b8',
      transparent: true,
      opacity: 0.22,
    });

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const localPlanetMapCache = new Map<string, PlanetSurfaceMaps>();
    const getLocalPlanetMaps = (
      systemId: string,
      spec: FeaturedStarSystem['planets'][number],
    ): PlanetSurfaceMaps => {
      const key = `${systemId}:${spec.name}:${spec.textureKind}:${spec.color}`;
      let cached = localPlanetMapCache.get(key);
      if (!cached) {
        const w = isMobile ? 256 : 512;
        const h = isMobile ? 128 : 256;
        cached = createPlanetSurfaceMaps({
          kind: spec.textureKind,
          baseColorHex: spec.color,
          seedKey: `${systemId}-${spec.name}`,
          habitableZone: spec.habitableZone,
          earthLike: spec.earthLike,
          width: w,
          height: h,
          maxAnisotropy,
        });
        localPlanetMapCache.set(key, cached);
        disposables.push(cached.map, cached.bumpMap, cached.roughnessMap);
      }
      return cached;
    };

    disposables.push(
      localStarFlareTex,
      localEarthCloudTex,
      localHostStarGeo,
      localHostStarMat,
      localHostCoronaShellMat,
      localCoronaMat,
      localHostFlareMat,
      localCompanionStarMat,
      localCompanionCoronaShellMat,
      localCompanionCoronaMat,
      localPlanetSphereGeo,
      localRingBoulderGeo,
      localOrbitMat,
    );

    const LOCAL_KEPLER_REF_R = 6.5; // Earth-analog reference radius (60s per full orbit at 1x)
    const LOCAL_OMEGA_AT_1X = (Math.PI * 2) / 60;
    const MAX_LOCAL_PLANETS = 8;
    const localPlanetSlots: Array<{
      orbitLine: THREE.Line;
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      cloudMesh: THREE.Mesh;
      atmoMesh: THREE.Mesh;
      atmoMat: THREE.ShaderMaterial;
      ringBundle: ParticleRingBundle | null;
      ringKey: string;
      orbitR: number;
      omega: number;
      angle: number;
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
        metalness: 0.04,
      });
      const mesh = new THREE.Mesh(localPlanetSphereGeo, pMat);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      localSystemGroup.add(mesh);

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
        mat: pMat,
        cloudMesh,
        atmoMesh,
        atmoMat,
        ringBundle: null,
        ringKey: '',
        orbitR: 4 + p * 2.5,
        omega: LOCAL_OMEGA_AT_1X,
        angle: p * 1.37,
        active: false,
      });
    }

    let activeLocalStarIdx: number | null = null;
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

    const configureLocalSystemForStar = (idx: number | null) => {
      if (idx === activeLocalStarIdx) return;
      activeLocalStarIdx = idx;
      if (idx === null) {
        localSystemGroup.visible = false;
        return;
      }

      const sys = FEATURED_STAR_SYSTEMS[idx];
      localSystemGroup.visible = true;
      applyStarShaderColors(localHostStarMat, sys.tempK, sys.color);
      localHostCoronaShellMat.uniforms.uColor.value.set(sys.color);
      localCoronaMat.color.set(sys.color);
      localHostFlareMat.color.set(sys.color).lerp(hdrStarColor.set('#ffffff'), 0.45);
      localPointLight.color.set(sys.color).lerp(hdrStarColor.set('#fffaf0'), 0.38);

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
          if (slot.ringBundle) {
            slot.ringBundle.group.visible = false;
          }
          return;
        }
        slot.active = true;
        slot.orbitLine.visible = localOrbitLinesRef.current;
        slot.mesh.visible = true;
        slot.orbitR = spec.orbitRadius;
        // Kepler's 3rd Law: T^2 ~ r^3 => omega = omega_ref * (r_ref / r)^1.5
        slot.omega =
          LOCAL_OMEGA_AT_1X *
          Math.pow(LOCAL_KEPLER_REF_R / Math.max(2.0, spec.orbitRadius), 1.5);
        slot.angle = sIdx * 1.37;
        slot.orbitLine.scale.setScalar(spec.orbitRadius);
        slot.mesh.scale.setScalar(spec.size);

        const maps = getLocalPlanetMaps(sys.id, spec);
        slot.mat.map = maps.map;
        slot.mat.bumpMap = maps.bumpMap;
        slot.mat.bumpScale = maps.bumpScale;
        slot.mat.roughnessMap = maps.roughnessMap;
        slot.mat.roughness = maps.roughness;
        slot.mat.metalness = maps.metalness;
        slot.mat.color.set('#ffffff');
        slot.mat.emissive.set('#000000');
        slot.mat.emissiveIntensity = 0;
        slot.mat.needsUpdate = true;

        // Rotating cloud sphere for Earth and habitable-zone Earth-like worlds
        slot.cloudMesh.visible =
          spec.textureKind === 'earth' || (spec.earthLike && spec.habitableZone);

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
          if (slot.ringBundle && slot.ringKey !== desiredKey) {
            slot.mesh.remove(slot.ringBundle.group);
            slot.ringBundle.dispose();
            slot.ringBundle = null;
          }
          if (!slot.ringBundle) {
            const isIce =
              spec.textureKind === 'ice' ||
              spec.textureKind === 'saturn' ||
              spec.textureKind === 'uranus';
            const bundle = createPlanetaryParticleRing({
              seedKey: desiredKey,
              isIceRing: isIce,
              rockCount: isSoftwareGl ? 220 : isMobile ? 480 : 750,
              dustCount: isSoftwareGl ? 160 : isMobile ? 360 : 560,
              sharedRockGeo: localRingBoulderGeo,
            });
            bundle.group.rotation.x = 0.28;
            slot.mesh.add(bundle.group);
            slot.ringBundle = bundle;
            slot.ringKey = desiredKey;
          }
          slot.ringBundle.group.visible = true;
        } else if (slot.ringBundle) {
          slot.ringBundle.group.visible = false;
        }
      });
    };

    // 7. Prominent Volumetric Nebulae & Star Cluster Landmarks
    const dynamicLandmarks = GALACTIC_LANDMARKS.filter((lm) => !lm.isStatic);
    const lmNodes: THREE.Group[] = [];

    const addVolumetricNebulaSprites = (
      parent: THREE.Group,
      primaryColor: string,
      secondaryColor: string,
      sizeScale = 1,
    ) => {
      const m1 = new THREE.SpriteMaterial({
        map: magentaNebulaTex,
        color: primaryColor,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const m2 = new THREE.SpriteMaterial({
        map: cyanNebulaTex,
        color: secondaryColor,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const s1 = new THREE.Sprite(m1);
      s1.scale.set(52 * sizeScale, 42 * sizeScale, 1);
      const s2 = new THREE.Sprite(m2);
      s2.scale.set(38 * sizeScale, 34 * sizeScale, 1);
      s2.position.set(8, 2.5, -6);
      const s3 = new THREE.Sprite(m1);
      s3.scale.set(32 * sizeScale, 28 * sizeScale, 1);
      s3.position.set(-7, -2, 6.5);
      parent.add(s1, s2, s3);
      disposables.push(m1, m2);
    };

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
        addVolumetricNebulaSprites(node, '#f472b6', '#38bdf8', 1.15);
      } else if (lm.id === 'nebula-carina') {
        addVolumetricNebulaSprites(node, '#fb7185', '#f59e0b', 1.2);
      } else if (lm.id === 'nebula-lagoon') {
        addVolumetricNebulaSprites(node, '#a855f7', '#2dd4bf', 1.0);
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

    // Smooth camera flight state machine (supports multi-stage Galaxy -> Orion -> Sun -> Tata Surya transition!)
    let flightMode: 'none' | 'focus_star' | 'orion_then_sun' | 'warp_to_solar' | 'reset' = 'none';
    let flightStarIdx = SUN_INDEX;
    let lockedStarIdx: number | null = null;
    let galaxyDriftScale = 1.0;
    let warpTriggered = false;
    const prevLockedStarPos = new THREE.Vector3();

    const cancelCameraFlight = () => {
      if (flightMode !== 'warp_to_solar') {
        flightMode = 'none';
      }
    };
    controls.addEventListener('start', cancelCameraFlight);

    const triggerSolarWarp = () => {
      if (warpTriggered) return;
      warpTriggered = true;
      setWarpingToSolar(true);
      window.setTimeout(() => {
        if (!disposed) {
          onEnterSolarRef.current();
        }
      }, 420);
    };

    cameraApiRef.current = {
      zoomBy: (factor: number) => {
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
      },
      resetView: () => {
        flightMode = 'reset';
        lockedStarIdx = null;
        setSelectedStar(null);
      },
      focusSun: () => {
        flightStarIdx = SUN_INDEX;
        lockedStarIdx = SUN_INDEX;
        featNodes[SUN_INDEX].getWorldPosition(prevLockedStarPos);
        flightMode = 'orion_then_sun';
        setSelectedStar({
          kind: 'featured',
          system: FEATURED_STAR_SYSTEMS[SUN_INDEX],
        });
      },
      enterSunTransition: () => {
        flightStarIdx = SUN_INDEX;
        lockedStarIdx = SUN_INDEX;
        featNodes[SUN_INDEX].getWorldPosition(prevLockedStarPos);
        flightMode = 'warp_to_solar';
        setSelectedStar({
          kind: 'featured',
          system: FEATURED_STAR_SYSTEMS[SUN_INDEX],
        });
      },
      focusFeaturedStar: (starIdx: number) => {
        flightStarIdx = starIdx;
        lockedStarIdx = starIdx;
        featNodes[starIdx].getWorldPosition(prevLockedStarPos);
        flightMode = 'focus_star';
        setSelectedStar({
          kind: 'featured',
          system: FEATURED_STAR_SYSTEMS[starIdx],
        });
      },
      clearStarLock: () => {
        lockedStarIdx = null;
        if (flightMode === 'focus_star' || flightMode === 'orion_then_sun') {
          flightMode = 'none';
        }
      },
    };

    // Click Raycaster: Featured Star System -> Ordinary Star Info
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

      // 1. Check 26 Featured Star Systems first
      const featHits = raycaster.intersectObjects(featHitMeshes, false);
      if (featHits.length > 0) {
        const idx = featHits[0].object.userData.featuredIdx as number | undefined;
        if (idx !== undefined) {
          cameraApiRef.current?.focusFeaturedStar(idx);
          return;
        }
      }

      // 2. Check ordinary stars in the 26,000-star galaxy field
      const ptHits = raycaster.intersectObject(galaxyPoints, false);
      if (ptHits.length > 0 && ptHits[0].index !== undefined) {
        const sIdx = ptHits[0].index;
        const k = sIdx * 3;
        const distCore = Math.hypot(starPos64[k], starPos64[k + 1], starPos64[k + 2]);
        const info = classifyStarFromRgb(
          colors[k],
          colors[k + 1],
          colors[k + 2],
          sIdx,
          distCore,
        );
        setSelectedStar(info);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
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
      bgMat.uniforms.uPixelRatio.value = activePixelRatio;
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
    let lastTime = performance.now();
    let timerId: number | null = null;
    let disposed = false;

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

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      // Clear star lock if user closed the card or zoomed far away
      if (selectedStarRef.current?.kind !== 'featured' && flightMode !== 'warp_to_solar' && flightMode !== 'orion_then_sun') {
        lockedStarIdx = null;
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
        if (camera.position.distanceTo(tmpHostWorldPos) > 95) {
          lockedStarIdx = null;
        }
      }

      // Automatically slow down galactic rotation when entering/viewing any star system; restore when back in Galaxy!
      const isInStarSystem =
        selectedStarRef.current?.kind === 'featured' ||
        closestIdx !== null ||
        flightMode === 'focus_star' ||
        flightMode === 'orion_then_sun';
      const targetGalaxyDrift = isInStarSystem ? 0.03 : 1.0;
      galaxyDriftScale += (targetGalaxyDrift - galaxyDriftScale) * Math.min(1, dt * 4.5);

      // Cohesive Galaxy Rotation: stars, nebula, dust, core, and star systems rotate together as ONE unified body
      if (autoRotateRef.current) {
        const galDt = dt * galaxyDriftScale;
        galaxyGroup.rotation.y -= galDt * GALAXY_ROTATION_SPEED;
        galaxyGroup.updateMatrixWorld(true);
        sgrDiskMesh.rotation.z -= dt * 0.65 * galaxyDriftScale;
      }

      // Keep camera locked gently to focused star system so planets stay centered in view
      if (lockedStarIdx !== null && flightMode === 'none') {
        featNodes[lockedStarIdx].getWorldPosition(tmpHostWorldPos);
        tmpCamDelta.copy(tmpHostWorldPos).sub(prevLockedStarPos);
        controls.target.add(tmpCamDelta);
        camera.position.add(tmpCamDelta);
      }
      if (lockedStarIdx !== null) {
        featNodes[lockedStarIdx].getWorldPosition(prevLockedStarPos);
      }

      // Smooth Camera Transitions (Galaxy -> Lengan Orion -> Matahari -> Tata Surya OR Focus Featured Star)
      if (flightMode === 'reset') {
        const dampAlpha = 1 - Math.exp(-5.0 * Math.max(0.016, dt));
        tmpDesiredTarget.set(0, 0, 0);
        tmpDesiredCam.set(0, 215, 395);
        controls.target.lerp(tmpDesiredTarget, dampAlpha);
        camera.position.lerp(tmpDesiredCam, dampAlpha);
        if (tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 1.2) {
          controls.target.copy(tmpDesiredTarget);
          camera.position.copy(tmpDesiredCam);
          flightMode = 'none';
        }
      } else if (flightMode === 'focus_star') {
        const targetNode = featNodes[flightStarIdx];
        targetNode.getWorldPosition(tmpHostWorldPos);
        const sys = FEATURED_STAR_SYSTEMS[flightStarIdx];
        const maxOrbitR = Math.max(8, ...sys.planets.map((p) => p.orbitRadius));
        const standOff = Math.max(15, maxOrbitR * 1.15);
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
          flightMode = 'none';
        }
      } else if (flightMode === 'orion_then_sun') {
        const sunNode = featNodes[SUN_INDEX];
        sunNode.getWorldPosition(tmpHostWorldPos);
        const distToSun = camera.position.distanceTo(tmpHostWorldPos);
        const dampAlpha = 1 - Math.exp(-4.2 * Math.max(0.016, dt));
        tmpDesiredTarget.copy(tmpHostWorldPos);

        // Stage 1: glide through Lengan Orion overview, Stage 2: zoom into Sun's spacious planetary system
        const desiredStandOff = distToSun > 95 ? 55 : 22;
        const desiredElev = distToSun > 95 ? 36 : 15;
        tmpDesiredCam
          .copy(tmpHostWorldPos)
          .normalize()
          .multiplyScalar(desiredStandOff);
        tmpDesiredCam.y += desiredElev;
        tmpDesiredCam.add(tmpHostWorldPos);

        controls.target.lerp(tmpDesiredTarget, dampAlpha);
        camera.position.lerp(tmpDesiredCam, dampAlpha);

        if (distToSun < 28 && tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.8) {
          flightMode = 'none';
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

      // Dynamic Zoom-In Fog Transparency + User "Kecerahan Kabut / Nebula" Slider (default 25%)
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
      coreWhiteMat.opacity = (0.35 + 0.47 * hazeFactor) * (0.55 + 0.45 * Math.min(1.4, nebScale));
      coreSpriteMat.opacity = 0.36 * (0.25 + 0.75 * hazeFactor) * Math.min(1.45, nebScale);
      coreHaloSpriteMat.opacity = 0.16 * (0.2 + 0.8 * hazeFactor) * Math.min(1.45, nebScale);
      coreVioletAuraMat.opacity = 0.1 * (0.15 + 0.85 * hazeFactor) * Math.min(1.45, nebScale);

      // Display live 3D orbiting planets around focused/hovered Featured Star System (Kepler 60s reference pace)
      const displayIdx = lockedStarIdx !== null ? lockedStarIdx : closestIdx;
      configureLocalSystemForStar(displayIdx);
      if (displayIdx !== null) {
        const hostNode = featNodes[displayIdx];
        hostNode.getWorldPosition(tmpHostWorldPos);
        const distToHost = camera.position.distanceTo(tmpHostWorldPos);
        localSystemGroup.position.copy(tmpHostWorldPos);
        const sysScale = THREE.MathUtils.clamp((48 - Math.min(48, distToHost)) / 18, 0.45, 0.85);
        localSystemGroup.scale.setScalar(sysScale);
        const showLines = localOrbitLinesRef.current;
        const speedMul = localTimeScaleRef.current;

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

        localSystemGroup.updateMatrixWorld(true);
        localHostStarMesh.getWorldPosition(tmpWorldPos);
        if (sys.binaryStar) {
          localCompanionStarMesh.getWorldPosition(tmpDesiredTarget);
        }

        const starTimeSec = now * 0.001;
        localHostStarMat.uniforms.uTime.value = starTimeSec;
        localHostCoronaShellMat.uniforms.uTime.value = starTimeSec;
        if (sys.binaryStar) {
          localCompanionStarMat.uniforms.uTime.value = starTimeSec;
          localCompanionCoronaShellMat.uniforms.uTime.value = starTimeSec;
        }

        // Dynamic lens flare glare when camera looks toward host star
        camera.getWorldDirection(tmpCamDelta);
        tmpOffset.copy(tmpWorldPos).sub(camera.position).normalize();
        const starFacing = Math.max(0, tmpCamDelta.dot(tmpOffset));
        const starScale = sys.starScale ?? 1.0;
        localHostFlareMat.opacity = 0.24 + Math.pow(starFacing, 2.0) * 0.52;
        const fScale = (6.4 + Math.pow(starFacing, 2.0) * 3.5) * starScale;
        localHostFlare.scale.set(fScale, fScale, 1);

        for (let p = 0; p < MAX_LOCAL_PLANETS; p++) {
          const slot = localPlanetSlots[p];
          if (!slot.active) continue;
          slot.orbitLine.visible = showLines;
          slot.angle += dt * slot.omega * speedMul;
          slot.mesh.position.set(
            Math.cos(slot.angle) * slot.orbitR,
            0,
            Math.sin(slot.angle) * slot.orbitR,
          );
          slot.mesh.rotation.y += dt * 0.55;
          if (slot.cloudMesh.visible) {
            slot.cloudMesh.rotation.y += dt * 0.16;
          }
          if (slot.atmoMesh.visible) {
            slot.atmoMat.uniforms.uStarWorldPos.value.copy(tmpWorldPos);
            if (sys.binaryStar) {
              slot.atmoMat.uniforms.uSecondaryStarWorldPos.value.copy(tmpDesiredTarget);
            }
          }
        }
        // If user manually zooms all the way into Matahari, smoothly warp into full Solar System!
        if (displayIdx === SUN_INDEX && distToHost < 9.5 && flightMode === 'none') {
          triggerSolarWarp();
        }
      }

      const sunNode = featNodes[SUN_INDEX];
      const pulse = 1 + 0.18 * Math.sin(now * 0.004);
      sunReticleRing.scale.set(pulse, pulse, 1);
      sunReticleRing.lookAt(camera.position);

      bgMat.uniforms.uTime.value = now * 0.001;
      controls.update();
      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      const cw = container.clientWidth;
      const ch = container.clientHeight;
      const hideAllLabels =
        !hudVisibleRef.current || lockedStarIdx !== null || closestIdx !== null;

      // Project Sun callout button (hidden when zoomed into a system or UI hidden)
      const labelEl = labelRef.current;
      if (labelEl) {
        if (hideAllLabels) {
          labelEl.style.opacity = '0';
          labelEl.style.pointerEvents = 'none';
        } else {
          const proj = projectToScreen(sunNode, tmpWorldPos, cw, ch);
          if (proj.visible) {
            labelEl.style.opacity = '1';
            labelEl.style.pointerEvents = 'auto';
            labelEl.style.transform = `translate3d(${proj.sx + 14}px, ${proj.sy - 18}px, 0)`;
          } else {
            labelEl.style.opacity = '0';
            labelEl.style.pointerEvents = 'none';
          }
        }
      }

      // Project Sagittarius A*, spiral arms, nebulae, and clusters (Galaxy Overview mode only)
      let dynIdx = 0;
      for (const lm of GALACTIC_LANDMARKS) {
        const el = landmarkLabelRefs.current[lm.id];
        const worldSrc = lm.isStatic
          ? tmpDesiredTarget.set(lm.x, lm.y, lm.z)
          : lmNodes[dynIdx++];
        if (!el) continue;

        if (hideAllLabels) {
          el.style.opacity = '0';
          continue;
        }
        const proj = projectToScreen(worldSrc, tmpWorldPos, cw, ch);
        if (proj.visible) {
          el.style.opacity = '1';
          el.style.transform = `translate3d(${proj.sx}px, ${proj.sy}px, 0) translate(-50%, -100%)`;
        } else {
          el.style.opacity = '0';
        }
      }

      // Project clickable badges for priority exoplanet systems + nearby notable stars (Galaxy Overview mode only)
      const camDistFromCenter = camera.position.length();
      FEATURED_STAR_SYSTEMS.forEach((sys, i) => {
        if (sys.isSun) return;
        const btn = featuredLabelRefs.current[sys.id];
        if (!btn) return;
        if (hideAllLabels) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          return;
        }
        featNodes[i].getWorldPosition(tmpHostWorldPos);
        const distToStar = camera.position.distanceTo(tmpHostWorldPos);

        const shouldShow = sys.isPriorityExoplanet
          ? distToStar < 520
          : camDistFromCenter < 290
            ? distToStar < 165
            : i % 3 === 0 && distToStar < 360;

        if (!shouldShow) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          return;
        }
        const proj = projectToScreen(featNodes[i], tmpWorldPos, cw, ch);
        if (proj.visible) {
          btn.style.opacity = '1';
          btn.style.pointerEvents = 'auto';
          btn.style.transform = `translate3d(${proj.sx + 8}px, ${proj.sy - 8}px, 0)`;
        } else {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
        }
      });

      scheduleNext();
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (timerId !== null) window.clearTimeout(timerId);
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('start', cancelCameraFlight);
      controls.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      renderPass?.dispose();
      vignettePass?.dispose();
      fxaaPass?.dispose();
      composer?.dispose();
      for (const slot of localPlanetSlots) {
        slot.ringBundle?.dispose();
      }
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      cameraApiRef.current = null;
    };
  }, []);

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

      {/* Projected 3D Galactic Landmarks */}
      {GALACTIC_LANDMARKS.map((lm) => {
        const badgeStyle =
          lm.tone === 'core'
            ? 'border-amber-300/65 bg-[#0b1022]/90 text-amber-200'
            : lm.tone === 'nebula'
              ? 'border-pink-400/55 bg-[#160b29]/90 text-pink-200'
              : lm.tone === 'cluster'
                ? 'border-yellow-200/45 bg-[#0b1022]/85 text-yellow-100'
                : 'border-violet-300/45 bg-[#0b1022]/85 text-violet-200';

        return (
          <div
            key={lm.id}
            ref={(el) => {
              landmarkLabelRefs.current[lm.id] = el;
            }}
            style={{opacity: 0, transform: 'translate3d(-999px, -999px, 0)'}}
            className={`pointer-events-none absolute top-0 left-0 z-10 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shadow-md transition-opacity duration-150 ${badgeStyle}`}
          >
            <span>{lm.label}</span>
            {lm.sublabel && (
              <span className="ml-1 text-[10px] font-normal text-amber-100/80">
                · {lm.sublabel}
              </span>
            )}
          </div>
        );
      })}

      {/* Projected Clickable Badges for Important Star Systems */}
      {FEATURED_STAR_SYSTEMS.map((sys, idx) =>
        sys.isSun ? null : (
          <button
            key={sys.id}
            ref={(el) => {
              featuredLabelRefs.current[sys.id] = el;
            }}
            type="button"
            onClick={() => cameraApiRef.current?.focusFeaturedStar(idx)}
            style={{opacity: 0, transform: 'translate3d(-999px, -999px, 0)'}}
            className="absolute top-0 left-0 z-10 inline-flex cursor-pointer items-center gap-1 rounded-md border border-sky-300/40 bg-[#080d1d]/88 px-1.5 py-0.5 text-[10px] font-semibold text-sky-100 shadow transition-opacity duration-150 hover:border-amber-300 hover:bg-[#1e1b4b]"
          >
            <Sparkles className="h-2.5 w-2.5 text-amber-300" />
            <span>{sys.name}</span>
          </button>
        ),
      )}

      {/* Projected 3D Sun Callout Badge */}
      <button
        ref={labelRef}
        type="button"
        onClick={() => cameraApiRef.current?.enterSunTransition()}
        style={{opacity: 0, transform: 'translate3d(-999px, -999px, 0)'}}
        className="absolute top-0 left-0 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/70 bg-[#0b1022]/92 px-2.5 py-1 text-xs font-semibold text-amber-200 shadow-lg transition-opacity duration-150 hover:bg-amber-500 hover:text-slate-950"
      >
        <Sun className="h-3.5 w-3.5 shrink-0" />
        <span>Matahari (Tata Surya)</span>
      </button>

      {/* Standalone corner Restore UI button if rendered outside modal */}
      {!onToggleHud && !hudVisible && (
        <button
          type="button"
          onClick={toggleHud}
          className="fixed top-3 right-3 z-40 inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-[#0b1022]/88 px-3.5 py-2 text-xs font-semibold text-white shadow-xl hover:border-violet-400 hover:bg-[#28018a]"
        >
          <Eye className="h-4 w-4 text-violet-300" />
          <span>Tampilkan Menu</span>
        </button>
      )}

      {/* Top-Left Mode, Navigation & Exoplanet System Explorer */}
      {hudVisible && (
        <div className="pointer-events-none absolute top-3 left-3 z-20 flex max-w-[calc(100vw-215px)] flex-wrap items-center gap-2 sm:top-4 sm:left-4 sm:max-w-[calc(100vw-250px)]">
          <button
            type="button"
            onClick={onBackToModes}
            className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#0b1022]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#7c3aed] hover:bg-[#28018a] sm:text-sm"
          >
            <Compass className="h-4 w-4 text-violet-300" />
            <span>Pilih Mode</span>
          </button>

          {!onToggleHud && (
            <button
              type="button"
              onClick={toggleHud}
              className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#0b1022]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#7c3aed] hover:bg-[#28018a] sm:text-sm"
            >
              <EyeOff className="h-4 w-4 text-violet-300" />
              <span className="hidden md:inline">Sembunyikan UI</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => cameraApiRef.current?.focusSun()}
            className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-sky-400/45 bg-sky-500/20 px-3.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-400 hover:text-slate-950 sm:text-sm"
          >
            <Crosshair className="h-4 w-4" />
            <span>Cari Matahari</span>
          </button>

          <button
            type="button"
            onClick={() => cameraApiRef.current?.enterSunTransition()}
            className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/20 px-3.5 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500 hover:text-slate-950 sm:text-sm"
          >
            <Sun className="h-4 w-4" />
            <span>Masuk ke Tata Surya</span>
          </button>

          <div className="pointer-events-auto relative">
            <button
              type="button"
              onClick={() => setExoplanetMenuOpen((v) => !v)}
              className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                exoplanetMenuOpen
                  ? 'border-violet-400 bg-[#28018a] text-white'
                  : 'border-emerald-400/45 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500 hover:text-slate-950'
              }`}
            >
              <Orbit className="h-4 w-4" />
              <span>Jelajahi Exoplanet ({FEATURED_STAR_SYSTEMS.length})</span>
            </button>

            {exoplanetMenuOpen && (
              <div className="absolute top-[calc(100%+8px)] left-0 z-40 max-h-[60dvh] w-[310px] overflow-y-auto rounded-2xl border border-violet-400/40 bg-[#090e20]/96 p-2 shadow-2xl sm:w-[340px]">
                <div className="flex items-center justify-between border-b border-white/10 px-2 py-1.5">
                  <span className="text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
                    Pilih Sistem Bintang & Exoplanet
                  </span>
                  <button
                    type="button"
                    onClick={() => setExoplanetMenuOpen(false)}
                    aria-label="Tutup daftar exoplanet"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <ul className="mt-1.5 space-y-1">
                  {FEATURED_STAR_SYSTEMS.map((sys, idx) => {
                    const hzCount = sys.planets.filter((p) => p.habitableZone).length;
                    const isActive =
                      selectedStar?.kind === 'featured' &&
                      selectedStar.system.id === sys.id;
                    return (
                      <li key={sys.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setExoplanetMenuOpen(false);
                            cameraApiRef.current?.focusFeaturedStar(idx);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                            isActive
                              ? 'bg-[#28018a] text-white ring-1 ring-violet-400'
                              : 'bg-white/[0.04] text-slate-200 hover:bg-white/[0.12]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{backgroundColor: sys.color}}
                              />
                              <span className="truncate text-xs font-bold text-white">
                                {sys.name}
                              </span>
                              {sys.binaryStar && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200">
                                  2 Matahari
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate pl-4.5 text-[10px] text-slate-400">
                              {sys.distanceFromSunLy} · {sys.planets.length} planet
                              {hzCount > 0 ? ` · ${hzCount} layak huni` : ''}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10px] font-semibold text-sky-300">
                            Masuk →
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Selected Star / Exoplanet System Explorer Card */}
      {hudVisible && selectedStar && (
        <aside
          aria-label="Informasi Bintang"
          className="pointer-events-auto fixed top-16 right-2 z-30 max-h-[calc(100dvh-185px)] w-[300px] overflow-y-auto rounded-2xl border border-violet-400/35 bg-[#0a0f22]/95 p-3.5 shadow-2xl sm:top-16 sm:right-4 sm:w-[350px]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-violet-300 uppercase">
                {selectedStar.kind === 'featured'
                  ? selectedStar.system.binaryStar
                    ? 'Sistem Bintang Ganda · Terjelajahi'
                    : 'Sistem Bintang Terjelajahi'
                  : 'Informasi Bintang'}
              </p>
              <h3 className="mt-0.5 font-[var(--font-display)] text-base font-bold text-white">
                {selectedStar.kind === 'featured'
                  ? selectedStar.system.name
                  : selectedStar.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                cameraApiRef.current?.clearStarLock();
                setSelectedStar(null);
              }}
              aria-label="Tutup info bintang"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-rose-600 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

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
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-violet-300 uppercase">
                    <Orbit className="h-3.5 w-3.5" />
                    <span>
                      Planet Mengorbit ({selectedStar.system.planets.length})
                    </span>
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setLocalOrbitLines((v) => !v)}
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
                        onClick={() => setLocalTimeScale(spd)}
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
                  {selectedStar.system.planets.map((pl) => (
                    <li
                      key={pl.name}
                      className="rounded-xl border border-white/10 bg-white/[0.05] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 font-bold text-white">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{backgroundColor: pl.color}}
                          />
                          <span>{pl.name}</span>
                        </span>
                        <span className="text-[10px] font-medium text-slate-300">
                          {pl.type}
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
                          <dt className="text-[10px] text-slate-400">Mirip Bumi</dt>
                          <dd
                            className={`font-semibold ${
                              pl.earthLike ? 'text-sky-300' : 'text-slate-300'
                            }`}
                          >
                            {pl.earthLike ? 'Ya (Mirip Bumi)' : 'Tidak'}
                          </dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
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
        </aside>
      )}

      {/* Bottom Controls HUD */}
      {hudVisible && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-end justify-between gap-3 sm:inset-x-4 sm:bottom-4">
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-white/15 bg-[#0b1022]/92 px-4 py-3">
            <h2 className="font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
              Galaksi Bima Sakti 3D · 26.000+ Bintang
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Klik bintang mana saja atau buka menu Jelajahi Exoplanet (TRAPPIST-1,
              Proxima Centauri, Kepler-16b, Kepler-452b, dll) untuk melihat orbit planetnya.
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#0b1022]/92 p-2">
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-1.5">
              <label
                htmlFor="nebula-brightness-slider"
                className="text-[11px] font-medium whitespace-nowrap text-slate-300"
              >
                Kecerahan Kabut / Nebula
              </label>
              <input
                id="nebula-brightness-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={nebulaBrightness}
                onChange={(e) => setNebulaBrightness(Number(e.target.value))}
                className="h-1.5 w-20 cursor-pointer accent-violet-400 sm:w-24"
              />
              <span className="w-8 text-right font-mono text-[11px] font-semibold text-violet-200 tabular-nums">
                {nebulaBrightness}%
              </span>
            </div>

            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                autoRotate
                  ? 'bg-[#28018a] text-white'
                  : 'bg-white/10 text-slate-200 hover:bg-[#28018a]'
              }`}
            >
              {autoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{autoRotate ? 'Jeda Rotasi' : 'Putar'}</span>
            </button>

            <button
              type="button"
              onClick={() => cameraApiRef.current?.zoomBy(0.76)}
              aria-label="Zoom in"
              className="inline-flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-[#28018a]"
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => cameraApiRef.current?.zoomBy(1.3)}
              aria-label="Zoom out"
              className="inline-flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-[#28018a]"
            >
              <Minus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => cameraApiRef.current?.resetView()}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#28018a]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Kamera</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
