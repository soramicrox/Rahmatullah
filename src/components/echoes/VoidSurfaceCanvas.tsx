import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type {EchoesSettings} from './echoesSettings';
import {SHIP_CATALOG} from './shipCatalog';
import {applyShipLivery} from './shipLiveryHelper';
import {
  createAmbientParticleSystem,
  createContactShadowTexture,
  createFootstepDustSystem,
  createPlanetEnvironment,
} from './surfaceAtmosphere';
import {createJetpackVfxRig, setupLoadedCharacter} from './surfaceCharacterHelper';
import {createSurfaceBlackHoleSystem} from './surfaceBlackHole';
import {buildSurfaceEnvironment, getTerrainHeight} from './surfaceTerrainBuilder';
import {CHARACTER_CATALOG, SURFACE_PROFILES} from './surfaceWorldData';

export interface SurfaceInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  jetpack: boolean;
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
  const composerRef = useRef<EffectComposer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const charAnchorRef = useRef<THREE.Group | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const idleBonesRef = useRef<Array<{bone: THREE.Bone; quat: THREE.Quaternion}>>([]);
  const scanRingRef = useRef<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    progress: number;
    active: boolean;
  } | null>(null);
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 4));
  const charHeadingRef = useRef(0);
  const bhSystemRef = useRef<{summon: (pos: THREE.Vector3) => void} | null>(null);
  const bodyProfileRef = useRef(SURFACE_PROFILES[bodyId] ?? SURFACE_PROFILES.moon);
  const [isUnderwater, setIsUnderwater] = useState(false);
  const [anchorReady, setAnchorReady] = useState(false);
  const [charLoaded, setCharLoaded] = useState(false);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);
  useEffect(() => { isPhotoRef.current = isPhotoMode; }, [isPhotoMode]);
  useEffect(() => { onCoordsRef.current = onUpdateCoords; }, [onUpdateCoords]);

  useEffect(() => {
    bodyProfileRef.current = SURFACE_PROFILES[bodyId] ?? SURFACE_PROFILES.moon;
  }, [bodyId]);

  useEffect(() => {
    if (blackHoleSeq === 0 || !bhSystemRef.current) return;
    const h = charHeadingRef.current;
    const sx = playerPosRef.current.x + Math.sin(h) * 14;
    const sz = playerPosRef.current.z + Math.cos(h) * 14;
    const gy = getTerrainHeight(sx, sz, bodyProfileRef.current);
    const wl = bodyProfileRef.current.waterLevel;
    const sy = (wl !== undefined ? Math.max(gy, wl) : gy) + 3.8;
    bhSystemRef.current.summon(new THREE.Vector3(sx, sy, sz));
  }, [blackHoleSeq]);

  useEffect(() => {
    if (scanSeq === 0 || !scanRingRef.current) return;
    scanRingRef.current.active = true;
    scanRingRef.current.progress = 0;
    scanRingRef.current.mesh.position.set(
      playerPosRef.current.x,
      playerPosRef.current.y + 0.35,
      playerPosRef.current.z,
    );
    scanRingRef.current.mesh.visible = true;
  }, [scanSeq]);

  useEffect(() => {
    if (photoCaptureSeq === 0) return;
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    if (composerRef.current && settingsRef.current.graphics.bloom) {
      composerRef.current.render();
    } else {
      renderer.render(scene, camera);
    }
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(profile.skyColor);
    const fogHex = bodyId === 'elysia-prime' ? '#BCE4FA' : profile.fogColor;
    scene.fog = new THREE.FogExp2(fogHex, profile.fogDensity);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      58,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      2500,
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
    renderer.toneMappingExposure = 0.8 + (initial.graphics.brightness / 100) * 0.42;
    renderer.shadowMap.enabled = !isLow;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const sunDir = new THREE.Vector3(0.65, 0.55, -0.52).normalize();
    const envTex = createPlanetEnvironment(renderer, profile, bodyId, sunDir);
    scene.environment = envTex;

    const sunLight = new THREE.DirectionalLight('#FFF8E7', 2.15);
    sunLight.position.copy(sunDir).multiplyScalar(220);
    sunLight.castShadow = !isLow;
    sunLight.shadow.mapSize.set(isHigh ? 2048 : 1024, isHigh ? 2048 : 1024);
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 420;
    const d = isHigh ? 90 : 78;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);
    scene.add(sunLight.target);
    scene.add(new THREE.HemisphereLight(bodyId === 'elysia-prime' ? '#D6F0FF' : profile.fogColor, bodyId === 'elysia-prime' ? '#6BB846' : '#1E293B', bodyId === 'elysia-prime' ? 1.4 : 0.88));

    // Half-resolution selective bloom (mobile-safe: high threshold so only glowing embers/crystals/sun/orb bloom!)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isLow) {
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isHigh ? 1.5 : 1));
      composer.setSize(cw, ch);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(cw * 0.5)), Math.max(1, Math.floor(ch * 0.5))),
        profile.isLava || profile.hasCrystals ? 0.42 : 0.28,
        0.45,
        0.92,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      composerRef.current = composer;
    }

    const env = buildSurfaceEnvironment(scene, profile, bodyId, initial.graphics.quality, sunDir);
    scanRingRef.current = env.scanRing;
    const bhSystem = createSurfaceBlackHoleSystem(scene, profile, isLow, env.destructibles);
    bhSystemRef.current = bhSystem;
    const ambientParticles = createAmbientParticleSystem(scene, profile, bodyId, initial.graphics.quality);
    const footDust = createFootstepDustSystem(scene, profile, bodyId);

    // Colossal 22-meter Parked Spaceship on Landing Pad
    const loader = new GLTFLoader();
    const shipDef = SHIP_CATALOG.find((s) => s.id === selectedShipId) ?? SHIP_CATALOG[0];
    const shipParkGroup = new THREE.Group();
    shipParkGroup.position.set(0, env.padY + 0.45, -24);
    shipParkGroup.rotation.y = (shipYawOffsetDeg * Math.PI) / 180 + 0.35;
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

    const sx = initialXZ ? initialXZ[0] : 0;
    const sz = initialXZ ? initialXZ[1] : 4;
    const playerRoot = new THREE.Group();
    playerRoot.position.set(sx, getTerrainHeight(sx, sz, profile), sz);
    playerPosRef.current.copy(playerRoot.position);
    scene.add(playerRoot);

    const charAnchor = new THREE.Group();
    charAnchor.rotation.order = 'YXZ';
    playerRoot.add(charAnchor);

    const charModelSlot = new THREE.Group();
    charAnchor.add(charModelSlot);
    charAnchorRef.current = charModelSlot;
    setAnchorReady(true);

    const jetpackVfx = createJetpackVfxRig();
    charAnchor.add(jetpackVfx.rig);

    const contactShadowTex = createContactShadowTexture();
    const contactShadowGeo = new THREE.PlaneGeometry(2.1, 2.1);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.position.set(sx, getTerrainHeight(sx, sz, profile) + 0.08, sz);
    scene.add(contactShadow);

    const camState = {
      yaw: 0,
      pitch: 0.25,
      distance: 6.2,
      targetYaw: 0,
      targetPitch: 0.25,
      targetDistance: 6.2,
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
          camState.targetDistance = Math.max(
            3.4,
            Math.min(18, camState.targetDistance + (prevPinch - d) * 0.03),
          );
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
      if (e.touches.length === 0) {
        activePtrs.clear();
        prevPinch = null;
      }
    };
    const onResize = () => {
      if (!container) return;
      const cw = container.clientWidth;
      const ch = Math.max(1, container.clientHeight);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
      if (composer) composer.setSize(cw, ch);
      if (bloomPass) {
        bloomPass.resolution.set(Math.max(1, Math.floor(cw * 0.5)), Math.max(1, Math.floor(ch * 0.5)));
      }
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
    let wasAirborne = false;
    let dustStepTimer = 0;
    const clock = new THREE.Clock();

    const animate = (now: number) => {
      animId = window.requestAnimationFrame(animate);
      const live = settingsRef.current;
      if (live.graphics.fpsLimit === 30 && now - lastTime < 31) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = clock.getElapsedTime();

      const bhState = bhSystem.update(dt, elapsed, camera.position);
      if (env.grassMat) {
        env.grassMat.uniforms.uBhPos.value.copy(bhState.pos);
        env.grassMat.uniforms.uBhPower.value = bhState.power;
        env.grassMat.uniforms.uScorchPos.value.copy(bhState.scorchPos);
        env.grassMat.uniforms.uScorchPower.value = bhState.scorchPower;
      }

      env.beaconOrb.rotation.y += dt * 1.4;
      if (env.windmillHub) env.windmillHub.rotation.z -= dt * 0.85;
      if (env.flagMesh) env.flagMesh.rotation.y = Math.sin(elapsed * 4.5) * 0.22;
      env.updateEnvironmentShaders(elapsed, playerRoot.position);
      ambientParticles.update(elapsed, playerRoot.position, live.graphics.particles);
      footDust.update(dt);
      charHeadingRef.current = charAnchor.rotation.y;

      // Keep crisp sun shadow box tracking around player
      if (!isLow) {
        const sx = Math.round(playerRoot.position.x / 4) * 4;
        const sz = Math.round(playerRoot.position.z / 4) * 4;
        sunLight.target.position.set(sx, 0, sz);
        sunLight.position.set(sx, 0, sz).addScaledVector(sunDir, 220);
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

        if (moveMag > 0.05) {
          const sinY = Math.sin(camState.yaw);
          const cosY = Math.cos(camState.yaw);
          const worldDirX = inp.moveX * cosY + inp.moveY * sinY;
          const worldDirZ = -inp.moveX * sinY + inp.moveY * cosY;

          const speed = 4.2 * (hoverAlt > 0.5 ? 1.85 : 1);
          playerRoot.position.x = THREE.MathUtils.clamp(
            playerRoot.position.x + worldDirX * speed * dt,
            -460,
            460,
          );
          playerRoot.position.z = THREE.MathUtils.clamp(
            playerRoot.position.z + worldDirZ * speed * dt,
            -460,
            460,
          );

          const targetHeading = Math.atan2(worldDirX, worldDirZ);
          const diff = Math.atan2(
            Math.sin(targetHeading - charAnchor.rotation.y),
            Math.cos(targetHeading - charAnchor.rotation.y),
          );
          charAnchor.rotation.y += diff * Math.min(1, dt * 10);

          // Auto-focus behind character while moving (when finger isn't dragging cam)
          if (activePtrs.size === 0 && inp.moveY < 0.35) {
            const behindYaw = charAnchor.rotation.y + Math.PI;
            const camDiff = Math.atan2(
              Math.sin(behindYaw - camState.targetYaw),
              Math.cos(behindYaw - camState.targetYaw),
            );
            camState.targetYaw += camDiff * (1 - Math.exp(-2.6 * dt));
          }
        }

        if (mixerRef.current) {
          const moving = moveMag > 0.05 && hoverAlt <= 0.35;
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
        if (inp.jetpack) {
          verticalVel = Math.min(14, verticalVel + 28 * dt);
        } else {
          verticalVel -= gravAccel * dt;
        }
        jetpackVfx.update(elapsed, inp.jetpack, hoverAlt > 0.35);
        // Subtle flight lean while jetpacking forward
        const targetPitchLean = hoverAlt > 0.35 && moveMag > 0.05 ? 0.18 : 0;
        charAnchor.rotation.x += (targetPitchLean - charAnchor.rotation.x) * Math.min(1, dt * 8);

        hoverAlt += verticalVel * dt;
        if (hoverAlt <= 0) {
          hoverAlt = 0;
          verticalVel = 0;
        }
        hoverAlt = Math.min(45, hoverAlt);

        const groundY = getTerrainHeight(playerRoot.position.x, playerRoot.position.z, profile);
        const nowAirborne = hoverAlt > 0.35;
        if (wasAirborne && !nowAirborne && live.graphics.particles) {
          footDust.spawn(playerRoot.position.x, groundY, playerRoot.position.z, 8, 1.55);
        }
        wasAirborne = nowAirborne;

        if (!nowAirborne && moveMag > 0.25 && live.graphics.particles) {
          dustStepTimer += dt * (inp.sprint ? 1.65 : 1.0);
          if (dustStepTimer > 0.24) {
            dustStepTimer = 0;
            footDust.spawn(playerRoot.position.x, groundY, playerRoot.position.z, 2, 0.85);
          }
        }

        playerRoot.position.y = groundY + hoverAlt;
        playerPosRef.current.copy(playerRoot.position);

        // Grounded contact blob shadow softens & shrinks gracefully as player lifts off
        contactShadow.position.set(playerRoot.position.x, groundY + 0.08, playerRoot.position.z);
        const altFade = Math.max(0.15, 1.0 - hoverAlt * 0.08);
        contactShadow.scale.setScalar(1.0 + hoverAlt * 0.07);
        contactShadowMat.opacity = 0.72 * altFade;
      }

      const camLerp = 1 - Math.exp(-12 * dt);
      camState.yaw += (camState.targetYaw - camState.yaw) * camLerp;
      camState.pitch += (camState.targetPitch - camState.pitch) * camLerp;
      camState.distance += (camState.targetDistance - camState.distance) * camLerp;

      const cx = Math.sin(camState.yaw) * Math.cos(camState.pitch) * camState.distance;
      const cy = Math.sin(camState.pitch) * camState.distance + 1.55;
      const cz = Math.cos(camState.yaw) * Math.cos(camState.pitch) * camState.distance;

      const camX = playerRoot.position.x + cx;
      const camZ = playerRoot.position.z + cz;
      const minCamY = getTerrainHeight(camX, camZ, profile) + 1.45;
      const camY = Math.max(minCamY, playerRoot.position.y + cy);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(playerRoot.position.x, playerRoot.position.y + 1.25, playerRoot.position.z);

      // Deep Blue Underwater Atmosphere & Fog when camera dives below water surface!
      const under = !profile.isLava && profile.waterLevel !== undefined && camY < profile.waterLevel;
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

      if (composer && live.graphics.bloom) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (now - lastHudEmit > 250 && onCoordsRef.current) {
        lastHudEmit = now;
        const distShip = Math.hypot(
          playerRoot.position.x - shipParkGroup.position.x,
          playerRoot.position.z - shipParkGroup.position.z,
        );
        onCoordsRef.current(
          Math.round(playerRoot.position.x),
          Math.round(playerRoot.position.z),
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
      composerRef.current = null;
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      scanRingRef.current = null;
      parkedTextures.forEach((t) => t.dispose());
      bhSystemRef.current = null;
      bhSystem.dispose();
      ambientParticles.dispose();
      footDust.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      contactShadowTex.dispose();
      composer?.dispose();
      jetpackVfx.dispose();
      env.disposables.forEach((d) => d.dispose());
      envTex.dispose();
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
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              'radial-gradient(circle at 50% 30%, rgba(14,116,144,0.18) 0%, rgba(6,56,91,0.52) 68%, rgba(2,24,42,0.72) 100%)',
          }}
        />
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
