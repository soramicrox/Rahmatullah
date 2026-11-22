import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Compass,
  Crosshair,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {createGlowTexture, detectSoftwareWebGL} from './threeSpaceHelpers';

interface MilkyWaySimProps {
  onBackToModes: () => void;
  onEnterSolarSystem: () => void;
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

const SUN_MARKER_POS = new THREE.Vector3(142, 3, -108);

const ARM_PERSEUS_R = 215;
const ARM_PERSEUS_ANGLE = Math.PI * 0.5 + ARM_PERSEUS_R * 0.021;

const ARM_SAGITTARIUS_R = 158;
const ARM_SAGITTARIUS_ANGLE = Math.PI * 1.5 + ARM_SAGITTARIUS_R * 0.021;

const CARINA_NEBULA_R = 166;
const CARINA_NEBULA_ANGLE = Math.PI * 1.5 + CARINA_NEBULA_R * 0.021 + 0.14;

const GALACTIC_LANDMARKS: GalacticLandmark[] = [
  {
    id: 'sgr-a',
    label: 'Sagittarius A*',
    sublabel: 'Pusat Galaksi',
    tone: 'core',
    x: 0,
    y: 7,
    z: 0,
    isStatic: true,
  },
  {
    id: 'arm-perseus',
    label: 'Lengan Perseus',
    tone: 'arm',
    x: Math.cos(ARM_PERSEUS_ANGLE) * ARM_PERSEUS_R,
    y: 4,
    z: Math.sin(ARM_PERSEUS_ANGLE) * ARM_PERSEUS_R,
  },
  {
    id: 'arm-sagittarius',
    label: 'Lengan Sagittarius',
    tone: 'arm',
    x: Math.cos(ARM_SAGITTARIUS_ANGLE) * ARM_SAGITTARIUS_R,
    y: 4,
    z: Math.sin(ARM_SAGITTARIUS_ANGLE) * ARM_SAGITTARIUS_R,
  },
  {
    id: 'arm-orion',
    label: 'Lengan Orion',
    tone: 'arm',
    x: 168,
    y: 4,
    z: -140,
  },
  {
    id: 'nebula-orion',
    label: 'Nebula Orion',
    tone: 'nebula',
    x: 120,
    y: 5,
    z: -74,
  },
  {
    id: 'nebula-carina',
    label: 'Nebula Carina',
    tone: 'nebula',
    x: Math.cos(CARINA_NEBULA_ANGLE) * CARINA_NEBULA_R,
    y: 5,
    z: Math.sin(CARINA_NEBULA_ANGLE) * CARINA_NEBULA_R,
  },
  {
    id: 'cluster-alpha',
    label: 'Gugus Bintang',
    tone: 'cluster',
    x: Math.cos(0.4) * 145,
    y: 34,
    z: Math.sin(0.4) * 145,
  },
  {
    id: 'cluster-beta',
    label: 'Gugus Bintang',
    tone: 'cluster',
    x: Math.cos(Math.PI + 0.4) * 197,
    y: 48,
    z: Math.sin(Math.PI + 0.4) * 197,
  },
];

export function MilkyWaySim({
  onBackToModes,
  onEnterSolarSystem,
}: MilkyWaySimProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLButtonElement | null>(null);
  const landmarkLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const cameraApiRef = useRef<{
    zoomBy: (factor: number) => void;
    resetView: () => void;
    focusSun: () => void;
  } | null>(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(autoRotate);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#03050c');

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.5, 3200);
    camera.position.set(0, 210, 390);

    // Probe or create renderer and detect software rasterizer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareWebGL(renderer.getContext());
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 22;
    controls.maxDistance = 760;
    controls.target.set(0, 0, 0);
    controls.update();

    const galaxyGroup = new THREE.Group();
    scene.add(galaxyGroup);

    const disposables: Array<{dispose: () => void}> = [];

    const starTexture = createGlowTexture(
      'rgba(255,255,255,1)',
      'rgba(216,180,254,0.42)',
      'rgba(0,0,0,0)',
      64,
    );
    const nebulaTexture = createGlowTexture(
      'rgba(167,139,250,0.45)',
      'rgba(59,130,246,0.16)',
      'rgba(0,0,0,0)',
      128,
    );
    const coreTexture = createGlowTexture(
      'rgba(254,243,199,0.95)',
      'rgba(251,191,36,0.35)',
      'rgba(0,0,0,0)',
      128,
    );
    const magentaNebulaTex = createGlowTexture(
      'rgba(244,114,182,0.72)',
      'rgba(139,92,246,0.32)',
      'rgba(0,0,0,0)',
      128,
    );
    const cyanNebulaTex = createGlowTexture(
      'rgba(56,189,248,0.65)',
      'rgba(99,102,241,0.28)',
      'rgba(0,0,0,0)',
      128,
    );
    disposables.push(
      starTexture,
      nebulaTexture,
      coreTexture,
      magentaNebulaTex,
      cyanNebulaTex,
    );

    // Central Galactic Gravitational Parameter (G * M_pusat) with stationary core at (0,0,0)
    const GALAXY_GM = 95;
    const CBRT2 = Math.cbrt(2);
    const YW1 = 1 / (2 - CBRT2);
    const YW0 = -CBRT2 / (2 - CBRT2);
    const YC1 = YW1 * 0.5;
    const YC2 = (YW0 + YW1) * 0.5;

    const initCircularVelocity = (
      pos: Float64Array,
      vel: Float64Array,
      idx: number,
    ) => {
      const x = pos[idx];
      const y = pos[idx + 1];
      const z = pos[idx + 2];
      const r = Math.max(16, Math.hypot(x, y, z));
      const rXZ = Math.max(1e-4, Math.hypot(x, z));
      const speed = Math.sqrt(GALAXY_GM / r);
      vel[idx] = (-z / rXZ) * speed;
      vel[idx + 1] = 0;
      vel[idx + 2] = (x / rXZ) * speed;
    };

    // Advance an interleaved Float64 XYZ array using 4th-order Symplectic Yoshida integration around (0,0,0)
    const stepCentralGravityYoshida = (
      pos64: Float64Array,
      pos32: Float32Array,
      vel: Float64Array,
      count: number,
      totalDt: number,
      substeps: number,
    ) => {
      const dt = totalDt / substeps;
      const d1dt = YW1 * dt;
      const d2dt = YW0 * dt;
      const c1dt = YC1 * dt;
      const c2dt = YC2 * dt;

      for (let s = 0; s < substeps; s++) {
        for (let i = 0; i < count; i++) {
          const k = i * 3;
          // Drift 1
          let x = pos64[k] + c1dt * vel[k];
          let y = pos64[k + 1] + c1dt * vel[k + 1];
          let z = pos64[k + 2] + c1dt * vel[k + 2];

          // Kick 1
          let rSq = x * x + y * y + z * z;
          let invR3 = -GALAXY_GM / (rSq * Math.sqrt(rSq));
          let vx = vel[k] + d1dt * x * invR3;
          let vy = vel[k + 1] + d1dt * y * invR3;
          let vz = vel[k + 2] + d1dt * z * invR3;

          // Drift 2
          x += c2dt * vx;
          y += c2dt * vy;
          z += c2dt * vz;

          // Kick 2
          rSq = x * x + y * y + z * z;
          invR3 = -GALAXY_GM / (rSq * Math.sqrt(rSq));
          vx += d2dt * x * invR3;
          vy += d2dt * y * invR3;
          vz += d2dt * z * invR3;

          // Drift 3
          x += c2dt * vx;
          y += c2dt * vy;
          z += c2dt * vz;

          // Kick 3
          rSq = x * x + y * y + z * z;
          invR3 = -GALAXY_GM / (rSq * Math.sqrt(rSq));
          vx += d1dt * x * invR3;
          vy += d1dt * y * invR3;
          vz += d1dt * z * invR3;

          // Drift 4
          pos64[k] = x + c1dt * vx;
          pos64[k + 1] = y + c1dt * vy;
          pos64[k + 2] = z + c1dt * vz;
          vel[k] = vx;
          vel[k + 1] = vy;
          vel[k + 2] = vz;
        }
      }

      for (let i = 0; i < count * 3; i++) {
        pos32[i] = pos64[i];
      }
    };

    // 1. Spiral Galaxy Stars + Orion Spur + Star Clusters
    const starCount = isSoftwareGl ? 5500 : 14000;
    const positions = new Float32Array(starCount * 3);
    const starPos64 = new Float64Array(starCount * 3);
    const starVelocities = new Float64Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const arms = 4;
    const coreColor = new THREE.Color('#fef3c7');
    const innerArmColor = new THREE.Color('#c4b5fd');
    const outerArmColor = new THREE.Color('#60a5fa');
    const warmAccent = new THREE.Color('#fde68a');
    const orionSpurColor = new THREE.Color('#93c5fd');
    const tempColor = new THREE.Color();

    for (let i = 0; i < starCount; i++) {
      const idx = i * 3;
      const randRole = Math.random();

      if (randRole < 0.21) {
        // Central galactic bar & bulge (r >= 16 so orbits stay bounded & smooth)
        const r = 16 + Math.pow(Math.random(), 1.8) * 66;
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.5) * 0.7;
        starPos64[idx] = Math.cos(theta) * Math.cos(phi) * r;
        starPos64[idx + 1] = Math.sin(phi) * r * 0.34;
        starPos64[idx + 2] = Math.sin(theta) * Math.cos(phi) * r;

        tempColor.copy(coreColor).lerp(warmAccent, Math.random() * 0.45);
      } else if (randRole < 0.87) {
        // 4 logarithmic spiral arms
        const armIndex = i % arms;
        const radius = 38 + Math.pow(Math.random(), 0.78) * 265;
        const spin = radius * 0.021;
        const branchAngle = (armIndex / arms) * Math.PI * 2;
        const scatter = (Math.random() - 0.5) * (0.42 + radius * 0.0012);
        const angle = branchAngle + spin + scatter;

        const thickness = 14 * Math.exp(-radius / 180) + 3.2;
        starPos64[idx] = Math.cos(angle) * radius;
        starPos64[idx + 1] = (Math.random() - 0.5) * 2 * thickness;
        starPos64[idx + 2] = Math.sin(angle) * radius;

        const t = Math.min(1, radius / 280);
        tempColor.copy(innerArmColor).lerp(outerArmColor, t);
        if (Math.random() < 0.16) {
          tempColor.lerp(warmAccent, 0.7);
        }
      } else if (randRole < 0.92) {
        // Dedicated Lengan Orion spur passing through Sun marker (142, 3, -108)
        const tSpur = Math.random();
        const r = 128 + tSpur * 102;
        const baseAngle = -0.65 + (tSpur - 0.49) * 0.42;
        const jitterAngle = (Math.random() - 0.5) * 0.16;
        starPos64[idx] = Math.cos(baseAngle + jitterAngle) * r;
        starPos64[idx + 1] = (Math.random() - 0.5) * 7 + 2;
        starPos64[idx + 2] = Math.sin(baseAngle + jitterAngle) * r;

        tempColor.copy(orionSpurColor).lerp(warmAccent, Math.random() * 0.35);
      } else {
        // Globular star clusters (Gugus Bintang) in halo
        const clusterCount = 8;
        const cIdx = i % clusterCount;
        const cAngle = (cIdx / clusterCount) * Math.PI * 2 + 0.4;
        const cDist = 145 + (cIdx % 3) * 52;
        const cx = Math.cos(cAngle) * cDist;
        const cy = (cIdx % 2 === 0 ? 1 : -1) * (32 + (cIdx % 3) * 16);
        const cz = Math.sin(cAngle) * cDist;

        const rLocal = Math.pow(Math.random(), 2.2) * 15;
        const aLocal = Math.random() * Math.PI * 2;
        const pLocal = Math.acos(2 * Math.random() - 1);
        starPos64[idx] = cx + Math.sin(pLocal) * Math.cos(aLocal) * rLocal;
        starPos64[idx + 1] = cy + Math.cos(pLocal) * rLocal;
        starPos64[idx + 2] = cz + Math.sin(pLocal) * Math.sin(aLocal) * rLocal;
        tempColor.set('#fde68a').lerp(innerArmColor, Math.random() * 0.35);
      }

      positions[idx] = starPos64[idx];
      positions[idx + 1] = starPos64[idx + 1];
      positions[idx + 2] = starPos64[idx + 2];
      initCircularVelocity(starPos64, starVelocities, idx);

      colors[idx] = tempColor.r;
      colors[idx + 1] = tempColor.g;
      colors[idx + 2] = tempColor.b;
    }

    const starGeo = new THREE.BufferGeometry();
    const starPosAttr = new THREE.BufferAttribute(positions, 3);
    starGeo.setAttribute('position', starPosAttr);
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 3.1,
      map: starTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const galaxyPoints = new THREE.Points(starGeo, starMat);
    galaxyGroup.add(galaxyPoints);
    disposables.push(starGeo, starMat);

    // 2. Nebula Dust Clouds along Spiral Arms (also orbiting under v = sqrt(GM / r))
    const nebulaCount = isSoftwareGl ? 140 : 320;
    const nebPos = new Float32Array(nebulaCount * 3);
    const nebPos64 = new Float64Array(nebulaCount * 3);
    const nebVel = new Float64Array(nebulaCount * 3);
    const nebCol = new Float32Array(nebulaCount * 3);
    const nebPurple = new THREE.Color('#7c3aed');
    const nebBlue = new THREE.Color('#2563eb');
    const nebRose = new THREE.Color('#db2777');

    for (let i = 0; i < nebulaCount; i++) {
      const idx = i * 3;
      const armIndex = i % arms;
      const radius = 48 + Math.random() * 235;
      const angle =
        (armIndex / arms) * Math.PI * 2 +
        radius * 0.021 +
        (Math.random() - 0.5) * 0.35;
      nebPos64[idx] = Math.cos(angle) * radius;
      nebPos64[idx + 1] = (Math.random() - 0.5) * 10;
      nebPos64[idx + 2] = Math.sin(angle) * radius;

      nebPos[idx] = nebPos64[idx];
      nebPos[idx + 1] = nebPos64[idx + 1];
      nebPos[idx + 2] = nebPos64[idx + 2];
      initCircularVelocity(nebPos64, nebVel, idx);

      tempColor.copy(i % 5 === 0 ? nebRose : i % 2 === 0 ? nebPurple : nebBlue);
      nebCol[idx] = tempColor.r;
      nebCol[idx + 1] = tempColor.g;
      nebCol[idx + 2] = tempColor.b;
    }

    const nebGeo = new THREE.BufferGeometry();
    const nebPosAttr = new THREE.BufferAttribute(nebPos, 3);
    nebGeo.setAttribute('position', nebPosAttr);
    nebGeo.setAttribute('color', new THREE.BufferAttribute(nebCol, 3));
    const nebMat = new THREE.PointsMaterial({
      size: 36,
      map: nebulaTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const nebulaPoints = new THREE.Points(nebGeo, nebMat);
    galaxyGroup.add(nebulaPoints);
    disposables.push(nebGeo, nebMat);

    // 3. Sagittarius A* Supermassive Black Hole & Galactic Core (Fixed at 0,0,0)
    const sgrGroup = new THREE.Group();
    galaxyGroup.add(sgrGroup);

    const sgrHorizonGeo = new THREE.SphereGeometry(4.4, 24, 24);
    const sgrHorizonMat = new THREE.MeshBasicMaterial({color: '#020205'});
    sgrGroup.add(new THREE.Mesh(sgrHorizonGeo, sgrHorizonMat));

    const sgrPhotonGeo = new THREE.TorusGeometry(6.4, 0.52, 12, 48);
    const sgrPhotonMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.92,
    });
    const sgrPhotonMesh = new THREE.Mesh(sgrPhotonGeo, sgrPhotonMat);
    sgrPhotonMesh.rotation.x = Math.PI / 2 - 0.18;
    sgrGroup.add(sgrPhotonMesh);

    const sgrDiskGeo = new THREE.RingGeometry(7.2, 21, 56);
    const sgrDiskMat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sgrDiskMesh = new THREE.Mesh(sgrDiskGeo, sgrDiskMat);
    sgrDiskMesh.rotation.x = Math.PI / 2;
    sgrGroup.add(sgrDiskMesh);

    const coreSpriteMat = new THREE.SpriteMaterial({
      map: coreTexture,
      color: '#fde68a',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreSprite = new THREE.Sprite(coreSpriteMat);
    coreSprite.scale.set(165, 115, 1);
    sgrGroup.add(coreSprite);

    disposables.push(
      sgrHorizonGeo,
      sgrHorizonMat,
      sgrPhotonGeo,
      sgrPhotonMat,
      sgrDiskGeo,
      sgrDiskMat,
      coreSpriteMat,
    );

    // 4. Deep Space Background Star Sphere
    const bgCount = isSoftwareGl ? 600 : 1600;
    const bgPos = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      const r = 900 + Math.random() * 550;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      bgPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      bgPos[i * 3 + 1] = r * Math.cos(phi);
      bgPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
    const bgMat = new THREE.PointsMaterial({
      size: 2.8,
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    scene.add(new THREE.Points(bgGeo, bgMat));
    disposables.push(bgGeo, bgMat);

    // 5. Highlighted Sun (Matahari) Marker in Lengan Orion (orbits core via v = sqrt(GM/r))
    const sunPos64 = new Float64Array([
      SUN_MARKER_POS.x,
      SUN_MARKER_POS.y,
      SUN_MARKER_POS.z,
    ]);
    const sunPosBuf = new Float32Array([
      SUN_MARKER_POS.x,
      SUN_MARKER_POS.y,
      SUN_MARKER_POS.z,
    ]);
    const sunVelBuf = new Float64Array(3);
    initCircularVelocity(sunPos64, sunVelBuf, 0);

    const sunGroup = new THREE.Group();
    sunGroup.position.copy(SUN_MARKER_POS);
    galaxyGroup.add(sunGroup);

    const sunCoreGeo = new THREE.SphereGeometry(2.4, 16, 16);
    const sunCoreMat = new THREE.MeshBasicMaterial({color: '#fef08a'});
    const sunCoreMesh = new THREE.Mesh(sunCoreGeo, sunCoreMat);
    sunGroup.add(sunCoreMesh);

    const sunGlowMat = new THREE.SpriteMaterial({
      map: coreTexture,
      color: '#fbbf24',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sunGlowSprite = new THREE.Sprite(sunGlowMat);
    sunGlowSprite.scale.set(24, 24, 1);
    sunGroup.add(sunGlowSprite);

    const ringGeo = new THREE.RingGeometry(4.8, 5.8, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const reticleRing = new THREE.Mesh(ringGeo, ringMat);
    reticleRing.rotation.x = Math.PI / 2;
    sunGroup.add(reticleRing);
    disposables.push(sunCoreGeo, sunCoreMat, sunGlowMat, ringGeo, ringMat);

    // 6. Galactic Landmarks (Arms, Famous Nebulae Orion & Carina, Star Clusters) orbiting under Yoshida
    const dynamicLandmarks = GALACTIC_LANDMARKS.filter((lm) => !lm.isStatic);
    const lmCount = dynamicLandmarks.length;
    const lmPos64 = new Float64Array(lmCount * 3);
    const lmPosBuf = new Float32Array(lmCount * 3);
    const lmVelBuf = new Float64Array(lmCount * 3);
    const lmNodes: THREE.Group[] = [];

    const addVolumetricNebulaSprites = (
      parent: THREE.Group,
      primaryColor: string,
      secondaryColor: string,
    ) => {
      const m1 = new THREE.SpriteMaterial({
        map: magentaNebulaTex,
        color: primaryColor,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const m2 = new THREE.SpriteMaterial({
        map: cyanNebulaTex,
        color: secondaryColor,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const s1 = new THREE.Sprite(m1);
      s1.scale.set(34, 28, 1);
      const s2 = new THREE.Sprite(m2);
      s2.scale.set(24, 22, 1);
      s2.position.set(5.5, 1.8, -4.2);
      const s3 = new THREE.Sprite(m1);
      s3.scale.set(20, 18, 1);
      s3.position.set(-5.0, -1.5, 4.5);
      parent.add(s1, s2, s3);
      disposables.push(m1, m2);
    };

    const addClusterHalo = (parent: THREE.Group) => {
      const cm = new THREE.SpriteMaterial({
        map: coreTexture,
        color: '#fde68a',
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cs = new THREE.Sprite(cm);
      cs.scale.set(26, 26, 1);
      parent.add(cs);
      disposables.push(cm);
    };

    dynamicLandmarks.forEach((lm, idx) => {
      const k = idx * 3;
      lmPos64[k] = lm.x;
      lmPos64[k + 1] = lm.y;
      lmPos64[k + 2] = lm.z;
      lmPosBuf[k] = lm.x;
      lmPosBuf[k + 1] = lm.y;
      lmPosBuf[k + 2] = lm.z;
      initCircularVelocity(lmPos64, lmVelBuf, k);

      const node = new THREE.Group();
      node.position.set(lm.x, lm.y, lm.z);

      if (lm.id === 'nebula-orion') {
        addVolumetricNebulaSprites(node, '#f472b6', '#38bdf8');
      } else if (lm.id === 'nebula-carina') {
        addVolumetricNebulaSprites(node, '#fb7185', '#f59e0b');
      } else if (lm.tone === 'cluster') {
        addClusterHalo(node);
      }

      galaxyGroup.add(node);
      lmNodes.push(node);
    });

    const tmpWorldPos = new THREE.Vector3();
    const tmpOffset = new THREE.Vector3();
    const tmpDesiredTarget = new THREE.Vector3();
    const tmpDesiredCam = new THREE.Vector3();
    const tmpCamDelta = new THREE.Vector3();

    let flyToSunActive = false;
    const cancelCameraFlight = () => {
      flyToSunActive = false;
    };
    controls.addEventListener('start', cancelCameraFlight);

    cameraApiRef.current = {
      zoomBy: (factor: number) => {
        flyToSunActive = false;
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
        flyToSunActive = false;
        controls.target.set(0, 0, 0);
        camera.position.set(0, 210, 390);
        controls.update();
      },
      focusSun: () => {
        flyToSunActive = true;
      },
    };

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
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

      if (autoRotateRef.current) {
        const substeps = Math.max(2, Math.ceil(dt / 0.015));
        stepCentralGravityYoshida(
          starPos64,
          positions,
          starVelocities,
          starCount,
          dt,
          substeps,
        );
        stepCentralGravityYoshida(
          nebPos64,
          nebPos,
          nebVel,
          nebulaCount,
          dt,
          substeps,
        );
        stepCentralGravityYoshida(sunPos64, sunPosBuf, sunVelBuf, 1, dt, substeps);
        stepCentralGravityYoshida(
          lmPos64,
          lmPosBuf,
          lmVelBuf,
          lmCount,
          dt,
          substeps,
        );

        starPosAttr.needsUpdate = true;
        nebPosAttr.needsUpdate = true;
        sunGroup.position.set(sunPosBuf[0], sunPosBuf[1], sunPosBuf[2]);
        for (let i = 0; i < lmCount; i++) {
          const k = i * 3;
          lmNodes[i].position.set(lmPosBuf[k], lmPosBuf[k + 1], lmPosBuf[k + 2]);
        }
      }

      if (flyToSunActive) {
        const dampAlpha = 1 - Math.exp(-5.2 * Math.max(0.016, dt));
        tmpDesiredTarget.copy(sunGroup.position);
        // Frame Sun from slightly outward & above along radial vector
        tmpDesiredCam
          .copy(sunGroup.position)
          .normalize()
          .multiplyScalar(32);
        tmpDesiredCam.y += 22;
        tmpDesiredCam.add(sunGroup.position);

        controls.target.lerp(tmpDesiredTarget, dampAlpha);
        camera.position.lerp(tmpDesiredCam, dampAlpha);

        if (
          tmpCamDelta.copy(camera.position).distanceTo(tmpDesiredCam) < 0.7 &&
          tmpCamDelta.copy(controls.target).distanceTo(tmpDesiredTarget) < 0.35
        ) {
          controls.target.copy(tmpDesiredTarget);
          camera.position.copy(tmpDesiredCam);
          flyToSunActive = false;
        }
      }

      const pulse = 1 + 0.18 * Math.sin(now * 0.004);
      reticleRing.scale.set(pulse, pulse, 1);
      reticleRing.lookAt(camera.position);
      sgrDiskMesh.rotation.z += dt * 0.65;

      controls.update();
      renderer.render(scene, camera);

      const cw = container.clientWidth;
      const ch = container.clientHeight;

      // Project Sun callout button
      const labelEl = labelRef.current;
      if (labelEl) {
        const proj = projectToScreen(sunGroup, tmpWorldPos, cw, ch);
        if (proj.visible) {
          labelEl.style.opacity = '1';
          labelEl.style.pointerEvents = 'auto';
          labelEl.style.transform = `translate3d(${proj.sx + 14}px, ${proj.sy - 18}px, 0)`;
        } else {
          labelEl.style.opacity = '0';
          labelEl.style.pointerEvents = 'none';
        }
      }

      // Project Sagittarius A*, spiral arms, nebulae, and clusters
      let dynIdx = 0;
      for (const lm of GALACTIC_LANDMARKS) {
        const el = landmarkLabelRefs.current[lm.id];
        const worldSrc = lm.isStatic
          ? tmpDesiredTarget.set(lm.x, lm.y, lm.z)
          : lmNodes[dynIdx++];
        if (!el) continue;

        const proj = projectToScreen(worldSrc, tmpWorldPos, cw, ch);
        if (proj.visible) {
          el.style.opacity = '1';
          el.style.transform = `translate3d(${proj.sx}px, ${proj.sy}px, 0) translate(-50%, -100%)`;
        } else {
          el.style.opacity = '0';
        }
      }

      scheduleNext();
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (timerId !== null) window.clearTimeout(timerId);
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', cancelCameraFlight);
      controls.dispose();
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      cameraApiRef.current = null;
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#03050c] text-white select-none">
      {/* Dedicated Empty WebGL Mount */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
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

      {/* Projected 3D Sun Callout Badge */}
      <button
        ref={labelRef}
        type="button"
        onClick={onEnterSolarSystem}
        style={{opacity: 0, transform: 'translate3d(-999px, -999px, 0)'}}
        className="absolute top-0 left-0 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/70 bg-[#0b1022]/92 px-2.5 py-1 text-xs font-semibold text-amber-200 shadow-lg transition-opacity duration-150 hover:bg-amber-500 hover:text-slate-950"
      >
        <Sun className="h-3.5 w-3.5 shrink-0" />
        <span>Matahari (Tata Surya)</span>
      </button>

      {/* Top-Left Mode & Navigation Controls */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 sm:top-4 sm:left-4">
        <button
          type="button"
          onClick={onBackToModes}
          className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#0b1022]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#7c3aed] hover:bg-[#28018a] sm:text-sm"
        >
          <Compass className="h-4 w-4 text-violet-300" />
          <span>Pilih Mode</span>
        </button>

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
          onClick={onEnterSolarSystem}
          className="pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/20 px-3.5 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500 hover:text-slate-950 sm:text-sm"
        >
          <Sun className="h-4 w-4" />
          <span>Masuk ke Tata Surya</span>
        </button>
      </div>

      {/* Bottom Controls HUD */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-end justify-between gap-3 sm:inset-x-4 sm:bottom-4">
        <div className="pointer-events-auto max-w-sm rounded-2xl border border-white/15 bg-[#0b1022]/92 px-4 py-3">
          <h2 className="font-[var(--font-display)] text-sm font-bold text-white sm:text-base">
            Galaksi Bima Sakti 3D
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Putar 360° dengan drag · Scroll / cubit layar untuk zoom · Klik Cari
            Matahari untuk fokus ke Lengan Orion.
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#0b1022]/92 p-2">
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
    </div>
  );
}
