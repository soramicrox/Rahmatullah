import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {EchoesSettings} from './echoesSettings';
import {SHIP_CATALOG} from './shipCatalog';
import {applyShipLivery} from './shipLiveryHelper';
import {createSphericalPlanetManager} from './sphericalChunkManager';
import {alignGroupToSphere, buildSphericalLandmarks} from './sphericalLandmarks';
import {
  continentXZToUnitDir,
  getSphericalElevation,
  PLANET_RADIUS,
  unitDirToContinentXZ,
} from './sphericalWorldData';
import {createSurfaceBlackHoleSystem} from './surfaceBlackHole';
import {createJetpackVfxRig, setupLoadedCharacter} from './surfaceCharacterHelper';
import {CHARACTER_CATALOG, SURFACE_PROFILES} from './surfaceWorldData';
import {createSpaceEnvironment} from './voidProceduralAssets';

export interface SurfaceInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  jetpack: boolean;
  descend: boolean;
  boostForward: boolean;
  speedMultiplier: number;
}

interface VoidSurfaceCanvasProps {
  bodyId: string;
  settings: EchoesSettings;
  selectedShipId: string;
  selectedLiveryId: string;
  shipYawOffsetDeg: number;
  selectedCharId: string;
  isPhotoMode: boolean;
  isPaused: boolean;
  inputRef: React.MutableRefObject<SurfaceInputState>;
  photoCaptureSeq: number;
  scanSeq: number;
  blackHoleSeq: number;
  initialXZ?: [number, number] | null;
  onUpdateCoords?: (x: number, z: number, alt: number, nearShip: boolean) => void;
}

export function VoidSurfaceCanvas({
  bodyId,
  settings,
  selectedShipId,
  selectedLiveryId,
  shipYawOffsetDeg,
  selectedCharId,
  isPhotoMode,
  isPaused,
  inputRef,
  photoCaptureSeq,
  scanSeq,
  blackHoleSeq,
  initialXZ,
  onUpdateCoords,
}: VoidSurfaceCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef(settings);
  const isPausedRef = useRef(isPaused);
  const isPhotoRef = useRef(isPhotoMode);
  const onCoordsRef = useRef(onUpdateCoords);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const charAnchorRef = useRef<THREE.Group | null>(null);
  const playerRootRef = useRef<THREE.Group | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const idleBonesRef = useRef<Array<{bone: THREE.Bone; quat: THREE.Quaternion}>>([]);
  const scanRingRef = useRef<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    progress: number;
    active: boolean;
  } | null>(null);
  const bhSystemRef = useRef<{summon: (pos: THREE.Vector3) => void} | null>(null);
  const bodyProfileRef = useRef(SURFACE_PROFILES[bodyId] ?? SURFACE_PROFILES.moon);

  const [anchorReady, setAnchorReady] = useState(false);
  const [charLoaded, setCharLoaded] = useState(false);
  const [isUnderwater, setIsUnderwater] = useState(false);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);
  useEffect(() => { isPhotoRef.current = isPhotoMode; }, [isPhotoMode]);
  useEffect(() => { onCoordsRef.current = onUpdateCoords; }, [onUpdateCoords]);
  useEffect(() => {
    bodyProfileRef.current = SURFACE_PROFILES[bodyId] ?? SURFACE_PROFILES.moon;
  }, [bodyId]);

  useEffect(() => {
    if (blackHoleSeq === 0 || !bhSystemRef.current || !playerRootRef.current || !charAnchorRef.current?.parent) return;
    const pr = playerRootRef.current;
    const charGroup = charAnchorRef.current.parent;
    const worldForward = new THREE.Vector3(0, 0, 1).applyQuaternion(
      charGroup.getWorldQuaternion(new THREE.Quaternion()),
    );
    const spawnApprox = pr.position.clone().addScaledVector(worldForward, 14);
    const dir = spawnApprox.normalize();
    const elev = getSphericalElevation(dir, bodyProfileRef.current);
    const baseElev = bodyProfileRef.current.waterColor ? Math.max(elev, 0) : elev;
    bhSystemRef.current.summon(dir.multiplyScalar(PLANET_RADIUS + baseElev + 3.8));
  }, [blackHoleSeq]);

  useEffect(() => {
    if (scanSeq === 0 || !scanRingRef.current || !playerRootRef.current) return;
    const p = playerRootRef.current.position;
    const dir = p.clone().normalize();
    scanRingRef.current.active = true;
    scanRingRef.current.progress = 0;
    scanRingRef.current.mesh.position.copy(p).addScaledVector(dir, 0.35);
    scanRingRef.current.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    scanRingRef.current.mesh.visible = true;
  }, [scanSeq]);

  useEffect(() => {
    if (photoCaptureSeq === 0) return;
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    renderer.render(scene, camera);
    const link = document.createElement('a');
    link.download = `echoes-surface-${bodyId}-${Date.now()}.png`;
    link.href = renderer.domElement.toDataURL('image/png');
    link.click();
  }, [photoCaptureSeq, bodyId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const profile = SURFACE_PROFILES[bodyId] ?? SURFACE_PROFILES.moon;
    const initial = settingsRef.current;
    const isHigh = initial.graphics.quality === 'high';
    const isLow = initial.graphics.quality === 'low';
    const fogHex = bodyId === 'elysia-prime' ? '#BCE4FA' : profile.fogColor;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(profile.skyColor);
    scene.fog = new THREE.FogExp2(fogHex, profile.fogDensity);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      58,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      3600,
    );
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isLow,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isHigh ? 1.5 : 1.15),
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8 + (initial.graphics.brightness / 100) * 0.42;
    renderer.shadowMap.enabled = !isLow;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const envTex = createSpaceEnvironment(renderer);
    scene.environment = envTex;

    // Bright daytime sunlight shining over Main Continent (+Z) + soft Hemisphere bounce across globe
    const sunDir = new THREE.Vector3(0.42, 0.48, 0.77).normalize();
    const sunLight = new THREE.DirectionalLight('#FFF8E7', 2.15);
    sunLight.castShadow = !isLow;
    sunLight.shadow.mapSize.set(isHigh ? 2048 : 1024, isHigh ? 2048 : 1024);
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 420;
    const d = 75;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.06;
    scene.add(sunLight);
    scene.add(sunLight.target);

    scene.add(
      new THREE.HemisphereLight(
        bodyId === 'elysia-prime' ? '#D6F0FF' : profile.fogColor,
        bodyId === 'elysia-prime' ? '#6BB846' : '#1E293B',
        bodyId === 'elysia-prime' ? 1.4 : 0.95,
      ),
    );

    const disposables: {dispose: () => void}[] = [envTex];

    // 1. Spherical Cube-Sphere Chunk Streaming & Region-Bound Vegetation
    const planet = createSphericalPlanetManager(scene, profile, bodyId, initial.graphics.quality, sunDir);

    // 2. Structured Spherical Landmarks (Village Plaza, Keep, Old Abbey, Windmill, Bridge, Cottages)
    const landmarks = buildSphericalLandmarks(scene, profile, isLow, disposables);

    // 3. Spherical Scanner Ring
    const scanGeo = new THREE.RingGeometry(0.8, 2.0, 64);
    scanGeo.rotateX(-Math.PI / 2);
    const scanMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const scanMesh = new THREE.Mesh(scanGeo, scanMat);
    scanMesh.visible = false;
    scene.add(scanMesh);
    scanRingRef.current = {mesh: scanMesh, mat: scanMat, progress: 0, active: false};
    disposables.push(scanGeo, scanMat);

    // 4. Spherical Black Hole System
    const bhSystem = createSurfaceBlackHoleSystem(scene, profile, isLow, {
      ...planet.destructibles,
      hutItems: landmarks.hutItems,
    });
    bhSystemRef.current = bhSystem;

    // 5. Colossal 22m Parked Spaceship aligned cleanly on Landing Pad
    const loader = new GLTFLoader();
    const shipDef = SHIP_CATALOG.find((s) => s.id === selectedShipId) ?? SHIP_CATALOG[0];
    const shipParkGroup = new THREE.Group();
    alignGroupToSphere(shipParkGroup, landmarks.padDir, PLANET_RADIUS + landmarks.padElev + 0.2, (shipYawOffsetDeg * Math.PI) / 180 + Math.PI);
    scene.add(shipParkGroup);

    const parkedTextures: THREE.Texture[] = [];
    loader.load(shipDef.path, (gltf) => {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const scale = 22.0 / maxDim;
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      applyShipLivery(model, selectedLiveryId, parkedTextures);
      model.traverse((c) => {
        if (c instanceof THREE.Mesh) { c.castShadow = !isLow; c.receiveShadow = !isLow; }
      });
      shipParkGroup.add(model);
    });

    // 6. Planet-Centered Player Root (Parallel Transport Tangent Basis!)
    const sx = initialXZ ? initialXZ[0] : 0;
    const sz = initialXZ ? initialXZ[1] : 30;
    const startDir = continentXZToUnitDir(sx, sz);
    const startElev = getSphericalElevation(startDir, profile);

    const playerRoot = new THREE.Group();
    alignGroupToSphere(playerRoot, startDir, PLANET_RADIUS + Math.max(startElev, -1), 0);
    scene.add(playerRoot);
    playerRootRef.current = playerRoot;

    const charAnchor = new THREE.Group();
    charAnchor.rotation.order = 'YXZ';
    playerRoot.add(charAnchor);

    const charModelSlot = new THREE.Group();
    charAnchor.add(charModelSlot);
    charAnchorRef.current = charModelSlot;
    setAnchorReady(true);

    const jetpackVfx = createJetpackVfxRig();
    charAnchor.add(jetpackVfx.rig);

    // Multi-touch Camera Orbit & Pinch Zoom inside playerRoot's local spherical tangent frame!
    const camState = {
      yaw: 0,
      pitch: 0.25,
      distance: 6.4,
      targetYaw: 0,
      targetPitch: 0.25,
      targetDistance: 6.4,
    };
    const activePtrs = new Map<number, {x: number; y: number}>();
    let prevPinch: number | null = null;
    const domEl = renderer.domElement;
    domEl.style.touchAction = 'none';

    const getPinch = () => {
      const pts = Array.from(activePtrs.values());
      return pts.length >= 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : null;
    };

    const onPtrDown = (e: PointerEvent) => {
      if (isPausedRef.current) return;
      try { domEl.setPointerCapture(e.pointerId); } catch {}
      activePtrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (activePtrs.size === 2) prevPinch = getPinch();
    };
    const onPtrMove = (e: PointerEvent) => {
      const prev = activePtrs.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      activePtrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (activePtrs.size >= 2) {
        const d = getPinch();
        if (d !== null && prevPinch !== null) {
          camState.targetDistance = Math.max(3.4, Math.min(20, camState.targetDistance + (prevPinch - d) * 0.03));
        }
        prevPinch = d;
      } else {
        const mult = 0.003 + (settingsRef.current.controls.sensitivity / 100) * 0.007;
        camState.targetYaw -= dx * mult;
        camState.targetPitch = Math.max(0.05, Math.min(1.15, camState.targetPitch + dy * mult));
      }
    };
    const onPtrUp = (e: PointerEvent) => {
      activePtrs.delete(e.pointerId);
      if (activePtrs.size < 2) prevPinch = null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) { activePtrs.clear(); prevPinch = null; }
    };
    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    domEl.addEventListener('pointerdown', onPtrDown);
    domEl.addEventListener('pointermove', onPtrMove);
    domEl.addEventListener('pointerup', onPtrUp);
    domEl.addEventListener('pointercancel', onPtrUp);
    domEl.addEventListener('lostpointercapture', onPtrUp);
    domEl.addEventListener('touchend', onTouchEnd, {passive: true});
    window.addEventListener('pointerup', onPtrUp);
    window.addEventListener('resize', onResize);

    let animId = 0;
    let lastTime = performance.now();
    let lastHudEmit = 0;
    let verticalVel = 0;
    let hoverAlt = 0;
    let walkBlend = 0;
    let wasUnderwater = false;
    const clock = new THREE.Clock();

    const prevUp = new THREE.Vector3();
    const newUp = new THREE.Vector3();
    const qAlign = new THREE.Quaternion();
    const localMove = new THREE.Vector3();
    const worldMove = new THREE.Vector3();
    const camLocalOffset = new THREE.Vector3();
    const camWorldOffset = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const lookWorld = new THREE.Vector3();

    const animate = (now: number) => {
      animId = window.requestAnimationFrame(animate);
      const live = settingsRef.current;
      if (live.graphics.fpsLimit === 30 && now - lastTime < 31) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = clock.getElapsedTime();

      if (landmarks.windmillHub) landmarks.windmillHub.rotation.z -= dt * 0.85;
      if (landmarks.flagMesh) landmarks.flagMesh.rotation.y = Math.sin(elapsed * 4.5) * 0.22;
      if (landmarks.antipodeOrb) landmarks.antipodeOrb.rotation.y += dt * 1.4;

      if (planet.skyMat) planet.skyMat.uniforms.uTime.value = elapsed;
      if (planet.waterMat) planet.waterMat.uniforms.uTime.value = elapsed;
      if (planet.grassMat) planet.grassMat.uniforms.uTime.value = elapsed;
      if (planet.midGrassMat) planet.midGrassMat.uniforms.uTime.value = elapsed;
      if (planet.canopyMat) planet.canopyMat.uniforms.uTime.value = elapsed;

      const bhState = bhSystem.update(dt, elapsed, camera.position);
      if (planet.grassMat) {
        planet.grassMat.uniforms.uBhPos.value.copy(bhState.pos);
        planet.grassMat.uniforms.uBhPower.value = bhState.power;
        planet.grassMat.uniforms.uScorchPos.value.copy(bhState.scorchPos);
        planet.grassMat.uniforms.uScorchPower.value = bhState.scorchPower;
      }

      if (scanRingRef.current?.active) {
        const sr = scanRingRef.current;
        sr.progress += dt * 0.65;
        if (sr.progress >= 1) {
          sr.active = false;
          sr.mesh.visible = false;
        } else {
          const s = 1 + sr.progress * 110;
          sr.mesh.scale.set(s, 1, s);
          sr.mat.opacity = (1 - sr.progress) * 0.85;
        }
      }

      if (!isPausedRef.current && !isPhotoRef.current) {
        const inp = inputRef.current;
        const moveMag = Math.hypot(inp.moveX, inp.moveY);

        prevUp.copy(playerRoot.position).normalize();

        const effectiveMoveX = inp.moveX;
        const effectiveMoveY = inp.boostForward && moveMag <= 0.05 ? -1 : inp.moveY;
        const effMag = Math.hypot(effectiveMoveX, effectiveMoveY);

        if (effMag > 0.05) {
          const sinY = Math.sin(camState.yaw);
          const cosY = Math.cos(camState.yaw);
          const lx = effectiveMoveX * cosY + effectiveMoveY * sinY;
          const lz = -effectiveMoveX * sinY + effectiveMoveY * cosY;

          const mult = inp.speedMultiplier || 1;
          const boostFactor = inp.boostForward ? 2.2 : 1;
          const speed = 4.2 * mult * boostFactor;
          localMove.set(lx, 0, lz).multiplyScalar(speed * dt);
          worldMove.copy(localMove).applyQuaternion(playerRoot.quaternion);
          playerRoot.position.add(worldMove);

          // Parallel Transport alignment onto spherical planet curvature (zero pole flip!)
          newUp.copy(playerRoot.position).normalize();
          qAlign.setFromUnitVectors(prevUp, newUp);
          playerRoot.quaternion.premultiply(qAlign).normalize();

          const localHeading = Math.atan2(lx, lz);
          const diff = Math.atan2(
            Math.sin(localHeading - charAnchor.rotation.y),
            Math.cos(localHeading - charAnchor.rotation.y),
          );
          charAnchor.rotation.y += diff * Math.min(1, dt * 10);

          if (activePtrs.size === 0 && inp.moveY < 0.35) {
            const behindYaw = charAnchor.rotation.y + Math.PI;
            const camDiff = Math.atan2(
              Math.sin(behindYaw - camState.targetYaw),
              Math.cos(behindYaw - camState.targetYaw),
            );
            camState.targetYaw += camDiff * (1 - Math.exp(-2.6 * dt));
          }
        } else {
          newUp.copy(prevUp);
        }

        if (mixerRef.current) {
          const moving = effMag > 0.05 && hoverAlt <= 0.35 && (inp.speedMultiplier <= 1.5) && !inp.boostForward;
          const targetBlend = moving ? 1 : 0;
          walkBlend += (targetBlend - walkBlend) * Math.min(1, dt * 10);

          if (walkBlend > 0.01) {
            mixerRef.current.timeScale = 1.25 * Math.min(1.1, moveMag + 0.25);
            mixerRef.current.update(dt);
            if (walkBlend < 0.99) {
              for (const entry of idleBonesRef.current) {
                entry.bone.quaternion.slerp(entry.quat, 1 - walkBlend);
              }
            }
          } else {
            for (const entry of idleBonesRef.current) {
              entry.bone.quaternion.copy(entry.quat);
            }
          }
        }

        const gravAccel = 22 * Math.max(0.22, profile.gravityG);
        const fastGlide = (inp.speedMultiplier > 1.5 || inp.boostForward) && effMag > 0.05;
        if (inp.jetpack) {
          verticalVel = Math.min(34, verticalVel + 42 * dt);
        } else if (inp.descend) {
          verticalVel = Math.max(-42, verticalVel - 55 * dt);
        } else if (fastGlide && hoverAlt > 0.5) {
          // Auto-hover altitude lock while gliding fast across continents/oceans!
          verticalVel *= 0.85;
        } else {
          verticalVel -= gravAccel * dt;
        }
        jetpackVfx.update(elapsed, inp.jetpack || fastGlide, hoverAlt > 0.35);
        const targetPitchLean = (hoverAlt > 0.35 || fastGlide) && effMag > 0.05 ? (inp.boostForward ? 0.32 : 0.2) : 0;
        charAnchor.rotation.x += (targetPitchLean - charAnchor.rotation.x) * Math.min(1, dt * 8);

        hoverAlt += verticalVel * dt;
        if (hoverAlt <= 0) {
          hoverAlt = 0;
          verticalVel = 0;
        }
        hoverAlt = Math.min(260, hoverAlt);

        const groundElev = getSphericalElevation(newUp, profile);
        playerRoot.position.copy(newUp).multiplyScalar(PLANET_RADIUS + groundElev + hoverAlt);
      } else {
        newUp.copy(playerRoot.position).normalize();
      }

      // Stream Cube-Sphere Chunks & Spherical Grass/Flowers around player!
      planet.updateStreaming(playerRoot.position);
      if (planet.skyMat) planet.skyMat.uniforms.uLocalUp.value.copy(newUp);

      if (!isLow) {
        sunLight.target.position.copy(playerRoot.position);
        sunLight.position.copy(playerRoot.position).addScaledVector(sunDir, 220);
      }

      const camLerp = 1 - Math.exp(-12 * dt);
      camState.yaw += (camState.targetYaw - camState.yaw) * camLerp;
      camState.pitch += (camState.targetPitch - camState.pitch) * camLerp;
      camState.distance += (camState.targetDistance - camState.distance) * camLerp;

      camLocalOffset.set(
        Math.sin(camState.yaw) * Math.cos(camState.pitch) * camState.distance,
        Math.sin(camState.pitch) * camState.distance + 1.55,
        Math.cos(camState.yaw) * Math.cos(camState.pitch) * camState.distance,
      );
      camWorldOffset.copy(camLocalOffset).applyQuaternion(playerRoot.quaternion);
      camera.position.copy(playerRoot.position).add(camWorldOffset);

      // Keep camera cleanly above curved spherical ground!
      camDir.copy(camera.position).normalize();
      const camGroundR = PLANET_RADIUS + getSphericalElevation(camDir, profile) + 1.45;
      if (camera.position.length() < camGroundR) {
        camera.position.copy(camDir).multiplyScalar(camGroundR);
      }

      camera.up.copy(newUp);
      lookWorld.copy(playerRoot.position).addScaledVector(newUp, 1.25);
      camera.lookAt(lookWorld);

      // Deep Blue Underwater Atmosphere when camera dives below Spherical Sea Level (R = 900)
      const under = !profile.isLava && Boolean(profile.waterColor) && camera.position.length() < PLANET_RADIUS;
      const sceneFog = scene.fog as THREE.FogExp2;
      if (under) {
        sceneFog.color.set('#084B78');
        sceneFog.density = 0.036;
        (scene.background as THREE.Color).set('#06385B');
      } else {
        sceneFog.color.set(fogHex);
        sceneFog.density = profile.fogDensity;
        (scene.background as THREE.Color).set(profile.skyColor);
      }
      if (under !== wasUnderwater) {
        wasUnderwater = under;
        setIsUnderwater(under);
      }

      renderer.render(scene, camera);

      if (now - lastHudEmit > 250 && onCoordsRef.current) {
        lastHudEmit = now;
        const {tx, tz} = unitDirToContinentXZ(newUp);
        const distShip = playerRoot.position.distanceTo(shipParkGroup.position);
        onCoordsRef.current(
          Math.round(tx),
          Math.round(tz),
          Math.round(hoverAlt),
          distShip < 32,
        );
      }
    };
    animId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animId);
      domEl.removeEventListener('pointerdown', onPtrDown);
      domEl.removeEventListener('pointermove', onPtrMove);
      domEl.removeEventListener('pointerup', onPtrUp);
      domEl.removeEventListener('pointercancel', onPtrUp);
      domEl.removeEventListener('lostpointercapture', onPtrUp);
      domEl.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('pointerup', onPtrUp);
      window.removeEventListener('resize', onResize);
      setAnchorReady(false);
      charAnchorRef.current = null;
      playerRootRef.current = null;
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      scanRingRef.current = null;
      bhSystemRef.current = null;
      bhSystem.dispose();
      jetpackVfx.dispose();
      planet.dispose();
      parkedTextures.forEach((t) => t.dispose());
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bodyId, selectedShipId, selectedLiveryId]);

  useEffect(() => {
    if (!anchorReady || !charAnchorRef.current) return;
    let cancelled = false;
    setCharLoaded(false);
    const safetyTimer = window.setTimeout(() => { if (!cancelled) setCharLoaded(true); }, 6000);
    const isLow = settingsRef.current.graphics.quality === 'low';
    const charDef = CHARACTER_CATALOG.find((c) => c.id === selectedCharId) ?? CHARACTER_CATALOG[0];
    const loader = new GLTFLoader();

    loader.load(charDef.path, (gltf) => {
      if (cancelled || !charAnchorRef.current) return;
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
      idleBonesRef.current = [];

      while (charAnchorRef.current.children.length > 0) {
        charAnchorRef.current.remove(charAnchorRef.current.children[0]);
      }

      const model = gltf.scene;
      const {mixer, idleBones} = setupLoadedCharacter(model, gltf.animations || [], charDef.id);
      idleBonesRef.current = idleBones;
      mixerRef.current = mixer;
      model.traverse((c) => { if (c instanceof THREE.Mesh) c.castShadow = !isLow; });
      charAnchorRef.current.add(model);
      setCharLoaded(true);
    }, undefined, () => {
      if (!cancelled) setCharLoaded(true);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, [selectedCharId, anchorReady]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="absolute inset-0 h-full w-full touch-none" />
      {isUnderwater && (
        <div className="pointer-events-none absolute inset-0 z-10 bg-[#0A4D7A]/38" />
      )}
      {!charLoaded && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#03060C]/90 text-white">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-400/30 border-t-[#FFB020]" />
          <p className="mt-3 font-mono text-xs tracking-[0.16em] text-[#FFB020] uppercase">
            Deploying Surface &amp; Exo-Suit...
          </p>
        </div>
      )}
    </div>
  );
}
