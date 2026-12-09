import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {EchoesSettings} from './echoesSettings';
import {SHIP_CATALOG} from './shipCatalog';
import {createFlightVfxRig} from './flightVfxRig';
import {createSpaceLivingWorld} from './spaceLivingWorld';
import {applyShipLivery} from './shipLiveryHelper';
import {
  buildDeepSpaceNebulaSector,
  createRealisticExoplanetMaterial,
  createWormholeGateMesh,
} from './exoSpaceAssets';
import {
  type CelestialBodyDef,
  getBodiesForSector,
  type SectorId,
} from './solarSystemData';
import {
  createAtmosphereMaterial,
  createRealisticCloudMaterial,
  createRealisticEarthMaterial,
  createSolarCoronaRimMaterial,
  createSolarProminenceMaterial,
  createSpaceEnvironment,
  createSunCoronaTextures,
  createSunSurfaceMaterial,
} from './voidProceduralAssets';

export type CameraViewMode = 'third-person' | 'cockpit' | 'free';

export interface FlightInputState {
  pitch: number; // -1 to 1
  yaw: number;   // -1 to 1
  thrust: boolean;
  boost: boolean;
  brake: boolean;
  reverse: boolean;
}

export interface FlightTelemetry {
  speedKms: number;
  nearestBody: CelestialBodyDef;
  distanceUnits: number;
  canScan: boolean;
  bodyDistances: Record<string, number>;
}

interface VoidFlightCanvasProps {
  settings: EchoesSettings;
  activeSector: SectorId;
  selectedShipId: string;
  selectedLiveryId: string;
  shipYawOffsetDeg: number;
  cameraMode: CameraViewMode;
  isPhotoMode: boolean;
  isPaused: boolean;
  inputRef: React.MutableRefObject<FlightInputState>;
  startBodyId?: string | null;
  initialTransform?: {pos: [number, number, number]; quat: [number, number, number, number]} | null;
  warpRequest: {id: string; seq: number} | null;
  photoCaptureSeq: number;
  onTelemetry: (data: FlightTelemetry) => void;
  onTrafficAlert?: (msg: string) => void;
  onSaveFlightPose?: (pos: [number, number, number], quat: [number, number, number, number], nearestName: string) => void;
  onSwitchSector?: (nextSector: SectorId) => void;
}

export function VoidFlightCanvas({
  settings,
  activeSector,
  selectedShipId,
  selectedLiveryId,
  shipYawOffsetDeg,
  cameraMode,
  isPhotoMode,
  isPaused,
  inputRef,
  startBodyId,
  initialTransform,
  warpRequest,
  photoCaptureSeq,
  onTelemetry,
  onTrafficAlert,
  onSaveFlightPose,
  onSwitchSector,
}: VoidFlightCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shipLoaded, setShipLoaded] = useState(false);
  const settingsRef = useRef(settings);
  const cameraModeRef = useRef(cameraMode);
  const isPhotoRef = useRef(isPhotoMode);
  const isPausedRef = useRef(isPaused);
  const yawOffsetRef = useRef(shipYawOffsetDeg);
  const onTelemetryRef = useRef(onTelemetry);
  const onTrafficAlertRef = useRef(onTrafficAlert);
  const onSavePoseRef = useRef(onSaveFlightPose);
  const onSwitchSectorRef = useRef(onSwitchSector);
  const activeSectorRef = useRef(activeSector);
  useEffect(() => { onSwitchSectorRef.current = onSwitchSector; }, [onSwitchSector]);
  useEffect(() => { activeSectorRef.current = activeSector; }, [activeSector]);
  useEffect(() => { onSavePoseRef.current = onSaveFlightPose; }, [onSaveFlightPose]);
  useEffect(() => { onTrafficAlertRef.current = onTrafficAlert; }, [onTrafficAlert]);

  const playerShipRef = useRef<THREE.Group | null>(null);
  const velocityRef = useRef(new THREE.Vector3());
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const shipAlignRef = useRef<THREE.Group | null>(null);
  const currentShipObjRef = useRef<THREE.Object3D | null>(null);
  const generatedTexturesRef = useRef<THREE.Texture[]>([]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    isPhotoRef.current = isPhotoMode;
  }, [isPhotoMode]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    yawOffsetRef.current = shipYawOffsetDeg;
  }, [shipYawOffsetDeg]);

  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);

  // Handle Hyperdrive Warp Request
  useEffect(() => {
    if (!warpRequest || !playerShipRef.current) return;
    const target = getBodiesForSector(activeSectorRef.current).find((b) => b.id === warpRequest.id);
    if (!target) return;

    const targetPos = new THREE.Vector3(...target.position);
    const offsetDist = target.isSun ? target.radius * 1.95 + 1350 : target.radius * 1.9 + 24;
    const toSun = target.isSun
      ? new THREE.Vector3(0.7, 0.25, 0.65).normalize()
      : new THREE.Vector3(0, 0, 0).sub(targetPos).normalize();
    const angledDir = toSun.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.65).normalize();
    const arrivePos = targetPos.clone().add(angledDir.multiplyScalar(offsetDist)).add(new THREE.Vector3(0, target.radius * 0.25, 0));
    playerShipRef.current.position.copy(arrivePos);
    playerShipRef.current.lookAt(targetPos);
    velocityRef.current.set(0, 0, 0);
  }, [warpRequest]);

  // Handle Photo Mode PNG Screenshot Download
  useEffect(() => {
    if (photoCaptureSeq === 0) return;
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;

    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `echoes-of-the-void-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  }, [photoCaptureSeq]);

  // Setup Solar System 3D Scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initial = settingsRef.current;
    const isHigh = initial.graphics.quality === 'high';
    const isLow = initial.graphics.quality === 'low';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#02040A');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      56,
      container.clientWidth / Math.max(1, container.clientHeight),
      1.2,
      185000,
    );
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isLow,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isHigh ? 2 : isLow ? 1 : 1.5),
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.72 + (initial.graphics.brightness / 100) * 0.44;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const envTex = createSpaceEnvironment(renderer);
    scene.environment = envTex;

    // Sunlight radiating from Sol (-140, 12, -160) + subtle directional fill
    const sectorBodies = getBodiesForSector(activeSector);
    const solDef = sectorBodies[0];
    const solPos = new THREE.Vector3(...solDef.position);
    const sunDir = solPos.clone().normalize();

    const sunPointLight = new THREE.PointLight(solDef.isStarColor ? '#D8F3FF' : '#FFF5E0', 3.4, 0, 0);
    sunPointLight.position.copy(solPos);
    scene.add(sunPointLight);

    scene.add(new THREE.AmbientLight('#1E293B', 0.42));

    // Starfield
    const starCount = isHigh ? 3000 : isLow ? 900 : 1800;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 105000 + Math.random() * 40000;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({color: '#E2E8F0', size: 165, transparent: true, opacity: 0.85});
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Local Space Dust Particles (gives real sense of speed while flying!)
    const dustCount = 320;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 60;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 60;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#93C5FD',
      size: 0.12,
      transparent: true,
      opacity: 0.5,
    });
    const spaceDust = new THREE.Points(dustGeo, dustMat);
    scene.add(spaceDust);

    // Build all Solar System Bodies
    const texLoader = new THREE.TextureLoader();
    const loadedTextures: THREE.Texture[] = [];
    const planetRotators: {mesh: THREE.Object3D; speed: number}[] = [];
    const {coronaTex, flareTex} = createSunCoronaTextures();
    loadedTextures.push(flareTex);
    loadedTextures.push(coronaTex);

    const sunSurfaceMat = createSunSurfaceMaterial(3800.0, 9500.0);
    const solarCoronaMat = createSolarCoronaRimMaterial();
    const prominenceMats: THREE.ShaderMaterial[] = [];
    let earthMatUniforms: THREE.ShaderMaterial['uniforms'] | null = null;
    let earthMeshRef: THREE.Mesh | null = null;
    let earthCloudMesh: THREE.Mesh | null = null;
    let anomalyMesh: THREE.Group | null = null;
    let sunStarGlareMat: THREE.SpriteMaterial | null = null;
    let sunStarFlareMat: THREE.SpriteMaterial | null = null;
    let prominenceGroup: THREE.Group | null = null;

    const wormholes: Array<{pos: THREE.Vector3; radius: number; update: (dt: number, elapsed: number) => void; disposables: {dispose: () => void}[]}> = [];
    sectorBodies.forEach((body) => {
      const group = new THREE.Group();
      group.position.set(...body.position);
      scene.add(group);

      if (body.isSun) {
        const sunMesh = new THREE.Mesh(
          new THREE.SphereGeometry(body.radius, 64, 64),
          sunSurfaceMat,
        );
        group.add(sunMesh);
        planetRotators.push({mesh: sunMesh, speed: 0.00012});

        // Outer glowing solar corona rim (never covers the boiling surface!)
        if (body.isStarColor && sunStarGlareMat) {
          sunStarGlareMat.color.set(body.isStarColor);
        }
        const coronaRim = new THREE.Mesh(
          new THREE.SphereGeometry(body.radius * 1.35, 48, 48),
          solarCoronaMat,
        );
        group.add(coronaRim);

        // Distant Star Glare & Anamorphic Flare (blinding from afar, fades out smoothly up close!)
        sunStarGlareMat = new THREE.SpriteMaterial({
          map: coronaTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.95,
        });
        const glareSprite = new THREE.Sprite(sunStarGlareMat);
        glareSprite.scale.set(body.radius * 4.8, body.radius * 4.8, 1);
        group.add(glareSprite);

        sunStarFlareMat = new THREE.SpriteMaterial({
          map: flareTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.7,
        });
        const flareSprite = new THREE.Sprite(sunStarFlareMat);
        flareSprite.scale.set(body.radius * 9.5, body.radius * 0.75, 1);
        group.add(flareSprite);

        // 6 Animated Erupting Solar Prominences (emerge smoothly only as you fly closer!)
        prominenceGroup = new THREE.Group();
        prominenceGroup.scale.setScalar(0.88);
        group.add(prominenceGroup);
        for (let f = 0; f < 6; f++) {
          const pMat = createSolarProminenceMaterial(f * 1.7);
          prominenceMats.push(pMat);
          const loopGeo = new THREE.TorusGeometry(body.radius * (0.12 + (f % 3) * 0.04), body.radius * 0.012, 10, 28, Math.PI);
          const loopMesh = new THREE.Mesh(loopGeo, pMat);
          const phi = (f / 6) * Math.PI * 2;
          const tilt = ((f % 3) - 1) * 0.55;
          loopMesh.position.set(
            Math.cos(phi) * Math.cos(tilt) * body.radius * 0.96,
            Math.sin(tilt) * body.radius * 0.96,
            Math.sin(phi) * Math.cos(tilt) * body.radius * 0.96,
          );
          loopMesh.lookAt(0, 0, 0);
          loopMesh.rotateX(Math.PI / 2);
          loopMesh.rotateZ(f * 0.8);
          prominenceGroup.add(loopMesh);
        }
        return;
      }

      if (body.isWormhole) {
        const wh = createWormholeGateMesh(body.radius, body.atmosphereColor ?? '#A855F7');
        wh.group.lookAt(0, 0, 0);
        group.add(wh.group);
        wormholes.push({
          pos: new THREE.Vector3(...body.position),
          radius: body.radius,
          update: wh.update,
          disposables: wh.disposables,
        });
        return;
      }

      if (body.isAnomaly) {
        const probeGroup = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(body.radius * 0.65, 0),
          new THREE.MeshStandardMaterial({
            color: '#F59E0B',
            metalness: 0.9,
            roughness: 0.15,
            emissive: '#38BDF8',
            emissiveIntensity: 0.9,
          }),
        );
        probeGroup.add(core);

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(body.radius * 1.15, 0.12, 12, 48),
          new THREE.MeshBasicMaterial({color: '#22D3EE'}),
        );
        probeGroup.add(ring);
        group.add(probeGroup);
        anomalyMesh = probeGroup;
        return;
      }

      if (body.isEarth) {
        const dayTex = texLoader.load('/textures/earth_day.jpg');
        dayTex.colorSpace = THREE.SRGBColorSpace;
        const specTex = texLoader.load('/textures/earth_specular.jpg');
        const cloudTex = texLoader.load('/textures/earth_clouds.png');
        cloudTex.wrapS = THREE.RepeatWrapping;
        const nightTex = texLoader.load('/textures/earth_night.jpg');
        nightTex.colorSpace = THREE.SRGBColorSpace;
        loadedTextures.push(dayTex, specTex, cloudTex, nightTex);

        const earthToSunDir = solPos.clone().sub(group.position).normalize();
        const earthMat = createRealisticEarthMaterial(dayTex, nightTex, specTex, cloudTex, earthToSunDir);
        earthMatUniforms = earthMat.uniforms;
        const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(body.radius, 64, 64), earthMat);
        earthMesh.rotation.y = -2.1;
        group.add(earthMesh);
        earthMeshRef = earthMesh;
        planetRotators.push({mesh: earthMesh, speed: 0.0003});

        earthCloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(body.radius * 1.012, 48, 48),
          createRealisticCloudMaterial(cloudTex, earthToSunDir),
        );
        group.add(earthCloudMesh);

        group.add(
          new THREE.Mesh(
            new THREE.SphereGeometry(body.radius * 1.05, 48, 48),
            createAtmosphereMaterial(earthToSunDir),
          ),
        );
        return;
      }

      // Procedural 3D FBM + NASA Cloud Shader for Sector 02 Exoplanets!
      if (body.exoPalette) {
        const exoSunDir = solPos.clone().sub(group.position).normalize();
        const exoCloudTex = texLoader.load('/textures/earth_clouds.png');
        exoCloudTex.wrapS = THREE.RepeatWrapping;
        loadedTextures.push(exoCloudTex);

        const exoMat = createRealisticExoplanetMaterial(body.id, exoSunDir, exoCloudTex);
        const exoMesh = new THREE.Mesh(new THREE.SphereGeometry(body.radius, 64, 64), exoMat);
        group.add(exoMesh);
        planetRotators.push({mesh: exoMesh, speed: 0.0004});

        if (body.id !== 'pyroclast') {
          const exoCloudMesh = new THREE.Mesh(
            new THREE.SphereGeometry(body.radius * 1.014, 48, 48),
            createRealisticCloudMaterial(exoCloudTex, exoSunDir),
          );
          group.add(exoCloudMesh);
          planetRotators.push({mesh: exoCloudMesh, speed: 0.00058});
        }

        if (body.atmosphereColor) {
          const atmoMat = createAtmosphereMaterial(exoSunDir);
          atmoMat.uniforms.dayColor.value = new THREE.Color(body.atmosphereColor);
          group.add(new THREE.Mesh(new THREE.SphereGeometry(body.radius * 1.05, 48, 48), atmoMat));
        }

        if (body.hasRing && body.ringTexturePath) {
          const ringTex = texLoader.load(body.ringTexturePath);
          ringTex.colorSpace = THREE.SRGBColorSpace;
          loadedTextures.push(ringTex);
          const innerR = body.radius * 1.32;
          const outerR = body.radius * 2.25;
          const ringGeo = new THREE.RingGeometry(innerR, outerR, 72);
          const posAttr = ringGeo.attributes.position;
          const uvAttr = ringGeo.attributes.uv;
          for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const y = posAttr.getY(i);
            uvAttr.setXY(i, (Math.sqrt(x * x + y * y) - innerR) / (outerR - innerR), 0.5);
          }
          const ringMesh = new THREE.Mesh(
            ringGeo,
            new THREE.MeshBasicMaterial({
              map: ringTex,
              color: '#D8B4FE',
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.72,
              depthWrite: false,
            }),
          );
          ringMesh.rotation.x = Math.PI / 2 - 0.35;
          ringMesh.rotation.y = 0.25;
          group.add(ringMesh);
        }
        return;
      }

      // Other Solar System Planets & Moon
      const tex = body.texturePath ? texLoader.load(body.texturePath) : null;
      if (tex) {
        tex.colorSpace = THREE.SRGBColorSpace;
        loadedTextures.push(tex);
      }

      const isRocky = body.isMoon || body.id === 'mercury' || body.id === 'mars';
      const planetMesh = new THREE.Mesh(
        new THREE.SphereGeometry(body.radius, 56, 56),
        new THREE.MeshStandardMaterial({
          map: tex,
          bumpMap: tex,
          bumpScale: isRocky ? 0.55 : 0.16,
          roughness: isRocky ? 0.92 : 0.84,
          metalness: 0.04,
        }),
      );
      if (body.id === 'uranus') planetMesh.rotation.z = 1.7;
      group.add(planetMesh);
      planetRotators.push({mesh: planetMesh, speed: 0.0005});

      if (body.atmosphereColor) {
        const bodyToSunDir = solPos.clone().sub(group.position).normalize();
        const atmoMat = createAtmosphereMaterial(bodyToSunDir);
        atmoMat.uniforms.dayColor.value = new THREE.Color(body.atmosphereColor);
        group.add(new THREE.Mesh(new THREE.SphereGeometry(body.radius * 1.045, 40, 40), atmoMat));
      }

      if (body.hasRing && body.ringTexturePath) {
        const ringTex = texLoader.load(body.ringTexturePath);
        ringTex.colorSpace = THREE.SRGBColorSpace;
        loadedTextures.push(ringTex);

        const innerR = body.radius * 1.32;
        const outerR = body.radius * 2.35;
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 72);
        const posAttr = ringGeo.attributes.position;
        const uvAttr = ringGeo.attributes.uv;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const y = posAttr.getY(i);
          const r = Math.sqrt(x * x + y * y);
          uvAttr.setXY(i, (r - innerR) / (outerR - innerR), 0.5);
        }

        const ringMesh = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({
            map: ringTex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
          }),
        );
        ringMesh.rotation.x = Math.PI / 2 - 0.38;
        ringMesh.rotation.y = 0.2;
        group.add(ringMesh);
      }
    });

    // Player Ship Root (starts in clean orbit near Earth looking toward Moon/Mars)
    const playerRoot = new THREE.Group();
    const spawnBody = startBodyId ? sectorBodies.find((b) => b.id === startBodyId) : null;
    if (initialTransform && !spawnBody) {
      playerRoot.position.set(...initialTransform.pos);
      playerRoot.quaternion.set(...initialTransform.quat);
    } else if (spawnBody) {
      const bPos = new THREE.Vector3(...spawnBody.position);
      const toSun = spawnBody.isSun
        ? new THREE.Vector3(0.7, 0.25, 0.65).normalize()
        : new THREE.Vector3(0, 0, 0).sub(bPos).normalize();
      const angled = toSun.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.65).normalize();
      const dist = spawnBody.radius * 1.9 + 28;
      playerRoot.position.copy(bPos).add(angled.multiplyScalar(dist)).add(new THREE.Vector3(0, spawnBody.radius * 0.25, 0));
      playerRoot.lookAt(bPos);
    } else if (activeSector === 'exo') {
      playerRoot.position.set(11520, 45, 7800);
      playerRoot.lookAt(new THREE.Vector3(11800, 120, 7600));
    } else {
      playerRoot.position.set(14075, 22, 8488);
      playerRoot.lookAt(new THREE.Vector3(14200, 0, 8400));
    }
    scene.add(playerRoot);
    playerShipRef.current = playerRoot;

    const shipAlign = new THREE.Group();
    playerRoot.add(shipAlign);
    shipAlignRef.current = shipAlign;

    const vfxBankGroup = new THREE.Group();
    playerRoot.add(vfxBankGroup);
const flightVfx = createFlightVfxRig();
    vfxBankGroup.add(flightVfx.rigGroup);

    const earthDef = sectorBodies.find((b) => b.isEarth || b.id === "elysia-prime");
    const earthVec = earthDef ? new THREE.Vector3(...earthDef.position) : new THREE.Vector3(14200, 0, 8400);
    const livingWorld = createSpaceLivingWorld(scene, earthVec);
    const deepNebula = activeSector === 'exo' ? buildDeepSpaceNebulaSector(scene) : null;

    // Load Player Selected GLB Ship
    const shipDef = SHIP_CATALOG.find((s) => s.id === selectedShipId) ?? SHIP_CATALOG[0];
    setShipLoaded(false);
    const flightSafetyTimer = window.setTimeout(() => setShipLoaded(true), 6000);
    const gltfLoader = new GLTFLoader();
    gltfLoader.load(shipDef.path, (gltf) => {
      if (!shipAlignRef.current) return;
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const scale = 2.8 / maxDim;

      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
      applyShipLivery(model, selectedLiveryId, generatedTexturesRef.current);

      const wrapper = new THREE.Group();
      wrapper.add(model);
      shipAlignRef.current.add(wrapper);
      currentShipObjRef.current = wrapper;
      setShipLoaded(true);
    }, undefined, () => {
      setShipLoaded(true);
    });

    // Universal Multi-Touch Camera Orbit, Pinch-to-Zoom, Wheel Zoom & Double-Tap Reset
    const camGesture = {
      yaw: 0,
      pitch: 0,
      distance: 7.4,
      targetYaw: 0,
      targetPitch: 0,
      targetDistance: 7.4,
      lastTapTime: 0,
    };
    const activePointers = new Map<number, {x: number; y: number}>();
    let prevPinchDist: number | null = null;

    const getPinchDist = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (isPausedRef.current) return;
      try {
        domEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      activePointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (activePointers.size === 2) {
        prevPinchDist = getPinchDist();
      } else if (activePointers.size === 1) {
        const now = performance.now();
        if (now - camGesture.lastTapTime < 280) {
          camGesture.targetYaw = 0;
          camGesture.targetPitch = 0;
          camGesture.targetDistance = 7.4;
        }
        camGesture.lastTapTime = now;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const prev = activePointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      activePointers.set(e.pointerId, {x: e.clientX, y: e.clientY});

      if (activePointers.size >= 2) {
        const dist = getPinchDist();
        if (dist !== null && prevPinchDist !== null) {
          const delta = prevPinchDist - dist;
          camGesture.targetDistance = Math.max(
            4.2,
            Math.min(22, camGesture.targetDistance + delta * 0.035),
          );
        }
        prevPinchDist = dist;
      } else if (activePointers.size === 1) {
        const camMult = 0.0025 + (settingsRef.current.controls.sensitivity / 100) * 0.0075;
        camGesture.targetYaw -= dx * camMult;
        const maxPitch = cameraModeRef.current === 'cockpit' && !isPhotoRef.current ? 0.72 : 1.25;
        camGesture.targetPitch = Math.max(
          -maxPitch,
          Math.min(maxPitch, camGesture.targetPitch + dy * camMult),
        );
        if (cameraModeRef.current === 'cockpit' && !isPhotoRef.current) {
          camGesture.targetYaw = Math.max(-1.35, Math.min(1.35, camGesture.targetYaw));
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) prevPinchDist = null;
    };

    // Ultimate Android failsafe: if zero physical fingers touch screen, clear stale pointers!
    const handleTouchEndFailsafe = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        activePointers.clear();
        prevPinchDist = null;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      camGesture.targetDistance = Math.max(
            4.2,
        Math.min(22, camGesture.targetDistance + e.deltaY * 0.008),
      );
    };

    const handleWindowBlur = () => {
      activePointers.clear();
      prevPinchDist = null;
    };

    const domEl = renderer.domElement;
    domEl.style.touchAction = 'none';
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('pointerup', handlePointerUp);
    domEl.addEventListener('pointercancel', handlePointerUp);
    domEl.addEventListener('lostpointercapture', handlePointerUp);
    domEl.addEventListener('touchend', handleTouchEndFailsafe, {passive: true});
    domEl.addEventListener('touchcancel', handleTouchEndFailsafe, {passive: true});
    domEl.addEventListener('wheel', handleWheel, {passive: false});
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('blur', handleWindowBlur);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Flight & Loop State
    let animId = 0;
    let lastTime = performance.now();
    let lastTelemetryTime = 0;
    const clock = new THREE.Clock();
    const forwardVec = new THREE.Vector3();
    const upVec = new THREE.Vector3();
    const camTargetPos = new THREE.Vector3();
    const camLookTarget = new THREE.Vector3();
    let smoothBank = 0;

    const animate = (now: number) => {
      animId = window.requestAnimationFrame(animate);
      const live = settingsRef.current;

      // Only throttle when explicitly capped at 30 FPS (avoid 60Hz alternating frame skip!)
      if (live.graphics.fpsLimit === 30) {
        if (now - lastTime < 31) return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = clock.getElapsedTime();

      renderer.toneMappingExposure = 0.72 + (live.graphics.brightness / 100) * 0.44;
      starField.visible = live.graphics.particles;
      spaceDust.visible = live.graphics.particles;
      sunSurfaceMat.uniforms.uTime.value = elapsed;
      solarCoronaMat.uniforms.uTime.value = elapsed;
      for (const pm of prominenceMats) pm.uniforms.uTime.value = elapsed;

      // Smooth Sun Distance-Based Auto Exposure & Prominence Reveal
      const distToSol = playerRoot.position.length();
      const farGlare = THREE.MathUtils.smoothstep(distToSol, 3800, 9500);
      if (sunStarGlareMat) sunStarGlareMat.opacity = 0.08 + farGlare * 0.88;
      if (sunStarFlareMat) sunStarFlareMat.opacity = farGlare * 0.65;
      if (prominenceGroup) {
        const closeDetail = 1 - THREE.MathUtils.smoothstep(distToSol, 4500, 10500);
        prominenceGroup.scale.setScalar(0.88 + closeDetail * 0.12);
      }

      livingWorld.update(dt, elapsed, playerRoot.position, (msg) => onTrafficAlertRef.current?.(msg));
      deepNebula?.update(dt);
      for (const wh of wormholes) wh.update(dt, elapsed);

      // Rotate planets gently
      planetRotators.forEach((p) => {
        p.mesh.rotation.y += p.speed;
      });
      if (earthCloudMesh) earthCloudMesh.rotation.y += 0.00045;
      if (earthMatUniforms && earthCloudMesh && earthMeshRef) {
        earthMatUniforms.cloudOffset.value =
          (earthCloudMesh.rotation.y - earthMeshRef.rotation.y) / (Math.PI * 2);
      }
      if (anomalyMesh) {
        anomalyMesh.rotation.y += 0.012;
        anomalyMesh.rotation.x += 0.006;
      }

      // Update Ship Flight Physics when not paused
      if (!isPausedRef.current && !isPhotoRef.current) {
        const inp = inputRef.current;
        const joySens = 0.15 + (live.controls.joystickSensitivity / 100) * 1.35;
        const pitchSign = live.controls.invertY ? -1 : 1;

        playerRoot.rotateY(-inp.yaw * joySens * dt * 1.1);
        playerRoot.rotateX(inp.pitch * pitchSign * joySens * dt * 0.95);

        smoothBank += (-inp.yaw * 0.42 - smoothBank) * 0.1;
        shipAlign.rotation.y = (yawOffsetRef.current * Math.PI) / 180;
        shipAlign.rotation.z = smoothBank;
        vfxBankGroup.rotation.z = smoothBank;
        const speedNorm = Math.min(1, velocityRef.current.length() / 120);
        flightVfx.update(elapsed, speedNorm, inp.boost, inp.reverse);

        // Forward vector (+Z is aligned with ship nose)
        forwardVec.set(0, 0, 1).applyQuaternion(playerRoot.quaternion).normalize();

        const targetSpeed = inp.brake
          ? 0
          : inp.boost
            ? 580
            : inp.thrust
              ? 115
              : inp.reverse
                ? -18
                : 0;
        const targetVel = forwardVec.clone().multiplyScalar(targetSpeed);
        const accelLerp = inp.brake ? 0.12 : inp.boost ? 0.07 : 0.05;
        velocityRef.current.lerp(targetVel, accelLerp);

        playerRoot.position.addScaledVector(velocityRef.current, dt);

        // Planetary Surface / Low-Orbit Collision Prevention (never clip inside planets!)
        for (const body of sectorBodies) {
          const bPos = new THREE.Vector3(...body.position);
          if (body.isWormhole) {
            if (elapsed > 3.5 && playerRoot.position.distanceTo(bPos) < body.radius + 18) {
              onSwitchSectorRef.current?.(activeSectorRef.current === 'solar' ? 'exo' : 'solar');
            }
            continue;
          }
          const minSafeRadius = body.radius + (body.isSun ? 320 : 8.5);
          const dist = playerRoot.position.distanceTo(bPos);
          if (dist < minSafeRadius) {
            const pushDir = playerRoot.position.clone().sub(bPos).normalize();
            playerRoot.position.copy(bPos).addScaledVector(pushDir, minSafeRadius);
            velocityRef.current.multiplyScalar(0.35);
          }
        }

        // Keep dust cloud centered around ship for endless speed cue
        spaceDust.position.copy(playerRoot.position);
      }

      // Camera Modes (GDD 7.C)
      const mode = isPhotoRef.current ? 'free' : cameraModeRef.current;
      playerRoot.visible = mode !== 'cockpit';

      forwardVec.set(0, 0, 1).applyQuaternion(playerRoot.quaternion).normalize();
      upVec.set(0, 1, 0).applyQuaternion(playerRoot.quaternion).normalize();

      // Auto-center camera behind ship ONLY while moving AND finger is not dragging!
      const isMoving =
        velocityRef.current.lengthSq() > 0.4 ||
        inputRef.current.thrust ||
        inputRef.current.boost ||
        inputRef.current.reverse;
      const isDraggingCam = activePointers.size > 0;
      if (mode === 'third-person' && isMoving && !isDraggingCam) {
        camGesture.targetYaw = Math.atan2(
          Math.sin(camGesture.targetYaw),
          Math.cos(camGesture.targetYaw),
        );
        const recenterLerp = 1 - Math.exp(-5.0 * dt);
        camGesture.targetYaw += (0 - camGesture.targetYaw) * recenterLerp;
        camGesture.targetPitch += (0 - camGesture.targetPitch) * recenterLerp;
      }

      // Smoothly interpolate touch camera orbit & zoom
      const camLerp = 1 - Math.exp(-10 * dt);
      camGesture.yaw += (camGesture.targetYaw - camGesture.yaw) * camLerp;
      camGesture.pitch += (camGesture.targetPitch - camGesture.pitch) * camLerp;
      camGesture.distance += (camGesture.targetDistance - camGesture.distance) * camLerp;

      if (mode === 'cockpit') {
        const targetFov = inputRef.current.boost ? 76 : 64;
        camera.fov += (targetFov - camera.fov) * 0.1;
        camera.updateProjectionMatrix();

        camTargetPos
          .copy(playerRoot.position)
          .addScaledVector(forwardVec, 0.85)
          .addScaledVector(upVec, 0.38);

        const lookDir = forwardVec
          .clone()
          .applyAxisAngle(upVec, camGesture.yaw)
          .applyAxisAngle(
            new THREE.Vector3().crossVectors(upVec, forwardVec).normalize(),
            camGesture.pitch,
          );
        camLookTarget.copy(camTargetPos).addScaledVector(lookDir, 20);
        camera.position.copy(camTargetPos);
        camera.up.copy(upVec);
        camera.lookAt(camLookTarget);
      } else if (mode === 'free') {
        camera.fov += (56 - camera.fov) * 0.1;
        camera.updateProjectionMatrix();

        const ox = Math.sin(camGesture.yaw) * Math.cos(camGesture.pitch) * camGesture.distance;
        const oy = Math.sin(camGesture.pitch) * camGesture.distance;
        const oz = Math.cos(camGesture.yaw) * Math.cos(camGesture.pitch) * camGesture.distance;
        camera.position.copy(playerRoot.position).add(new THREE.Vector3(ox, oy, oz));
        camera.up.set(0, 1, 0);
        camera.lookAt(playerRoot.position);
      } else {
        // Third-Person Chase Camera with Touch Orbit & Pinch Zoom!
        const targetFov = inputRef.current.boost ? 70 : 56;
        camera.fov += (targetFov - camera.fov) * 0.1;
        camera.updateProjectionMatrix();

        const rightVec = new THREE.Vector3().crossVectors(upVec, forwardVec).normalize();
        const baseOffset = forwardVec
          .clone()
          .multiplyScalar(-camGesture.distance)
          .addScaledVector(upVec, camGesture.distance * 0.24);

        // Apply pitch around ship's right axis FIRST, then yaw around ship's up axis (zero twist!)
        baseOffset
          .applyAxisAngle(rightVec, -camGesture.pitch)
          .applyAxisAngle(upVec, camGesture.yaw);

        camTargetPos.copy(playerRoot.position).add(baseOffset);
        const chaseLerp = 1 - Math.exp(-16 * dt);
        camera.position.lerp(camTargetPos, chaseLerp);
        camera.up.lerp(upVec, chaseLerp);

        // Smooth continuous lookShift (eliminates sudden 5-unit snap!)
        const angleDist = Math.hypot(camGesture.yaw, camGesture.pitch);
        const centerBlend = Math.max(0, 1 - angleDist / 0.85);
        const lookShift = 0.5 + centerBlend * 4.5;
        camLookTarget.copy(playerRoot.position).addScaledVector(forwardVec, lookShift);
        camera.lookAt(camLookTarget);
      }

      renderer.render(scene, camera);

      // Emit telemetry to React HUD ~10 times/sec
      if (now - lastTelemetryTime > 260) {
        lastTelemetryTime = now;
        const shipPos = playerRoot.position;
        let nearest = sectorBodies[0];
        let minSurfaceDist = Infinity;
        const bodyDistances: Record<string, number> = {};

        for (const body of sectorBodies) {
          const distCenter = shipPos.distanceTo(new THREE.Vector3(...body.position));
          const surfaceDist = Math.max(0, distCenter - body.radius);
          bodyDistances[body.id] = Math.round(surfaceDist);
          if (surfaceDist < minSurfaceDist) {
            minSurfaceDist = surfaceDist;
            nearest = body;
          }
        }

        onTelemetryRef.current({
          speedKms: Math.round(velocityRef.current.length() * 125),
          nearestBody: nearest,
          distanceUnits: Math.round(minSurfaceDist),
          canScan: minSurfaceDist < nearest.radius * 2.2 + 55,
          bodyDistances,
        });
        onSavePoseRef.current?.(
          [playerRoot.position.x, playerRoot.position.y, playerRoot.position.z],
          [playerRoot.quaternion.x, playerRoot.quaternion.y, playerRoot.quaternion.z, playerRoot.quaternion.w],
          nearest.name,
        );
      }
    };
    animId = window.requestAnimationFrame(animate);

    return () => {
      window.clearTimeout(flightSafetyTimer);
      window.cancelAnimationFrame(animId);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('pointerup', handlePointerUp);
      domEl.removeEventListener('pointercancel', handlePointerUp);
      domEl.removeEventListener('lostpointercapture', handlePointerUp);
      domEl.removeEventListener('touchend', handleTouchEndFailsafe);
      domEl.removeEventListener('touchcancel', handleTouchEndFailsafe);
      domEl.removeEventListener('wheel', handleWheel);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('resize', handleResize);
      playerShipRef.current = null;
      shipAlignRef.current = null;
      currentShipObjRef.current = null;
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      generatedTexturesRef.current.forEach((t) => t.dispose());
      loadedTextures.forEach((t) => t.dispose());
      solarCoronaMat.dispose();
      prominenceMats.forEach((m) => m.dispose());
      deepNebula?.disposables.forEach((d) => d.dispose());
      wormholes.forEach((w) => w.disposables.forEach((d) => d.dispose()));
      livingWorld.dispose();
      flightVfx.dispose();
      envTex.dispose();
      starGeo.dispose();
      starMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedShipId, activeSector]);

  useEffect(() => {
    if (currentShipObjRef.current) {
      applyShipLivery(currentShipObjRef.current, selectedLiveryId, generatedTexturesRef.current);
    }
  }, [selectedLiveryId]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="absolute inset-0 h-full w-full touch-none" />
      {!shipLoaded && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#02040A]/85 text-white">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-400/30 border-t-[#FFB020]" />
          <p className="mt-3 font-mono text-xs tracking-[0.16em] text-[#FFB020] uppercase">
            Initializing Vessel &amp; Solar System...
          </p>
        </div>
      )}
    </div>
  );
}
