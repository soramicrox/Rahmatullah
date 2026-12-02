import {useEffect, useRef} from 'react';
import * as THREE from 'three';
import type {EchoesSettings} from './echoesSettings';
import {
  createAtmosphereMaterial,
  createNoMansSkyFighter,
  createRealisticCloudMaterial,
  createRealisticEarthMaterial,
  createSpaceEnvironment,
  createSunCoronaTextures,
  createSunSurfaceMaterial,
} from './voidProceduralAssets';

interface VoidMenuCanvasProps {
  settings: EchoesSettings;
  onLoadProgress: (pct: number) => void;
  onSceneReady: () => void;
}

export function VoidMenuCanvas({
  settings,
  onLoadProgress,
  onSceneReady,
}: VoidMenuCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef(settings);
  const onProgressRef = useRef(onLoadProgress);
  const onReadyRef = useRef(onSceneReady);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    onProgressRef.current = onLoadProgress;
  }, [onLoadProgress]);

  useEffect(() => {
    onReadyRef.current = onSceneReady;
  }, [onSceneReady]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initial = settingsRef.current;
    const isHigh = initial.graphics.quality === 'high';
    const isLow = initial.graphics.quality === 'low';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#02040A');

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      450,
    );
    camera.position.set(0, 0.25, 9.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isLow,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isHigh ? 2 : isLow ? 1 : 1.5),
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.74 + (initial.graphics.brightness / 100) * 0.52;
    container.appendChild(renderer.domElement);

    // Space HDRI Environment Map so the heavy fighter's metallic hull & canopy gleam!
    const envTex = createSpaceEnvironment(renderer);
    scene.environment = envTex;

    // Dramatic day-twilight-night Sun angle + upper-right visible Sun
    const sunWorldPos = new THREE.Vector3(3.9, 3.25, -28);
    const sunDir = new THREE.Vector3(0.88, 0.28, -0.38).normalize();

    const sunLight = new THREE.DirectionalLight('#FFF3DC', 3.4);
    sunLight.position.copy(sunDir).multiplyScalar(30);
    scene.add(sunLight);

    const earthBounceLight = new THREE.DirectionalLight('#38BDF8', 0.75);
    earthBounceLight.position.set(-12, -4, 8);
    scene.add(earthBounceLight);

    const ambientLight = new THREE.AmbientLight('#162036', 0.45);
    scene.add(ambientLight);

    // 1. Deep Starfield
    const starCount = isHigh ? 2200 : isLow ? 750 : 1300;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 50 + Math.random() * 130;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = -Math.abs(r * Math.cos(phi)) + 12;

      const warmOrCool = Math.random();
      starColors[i * 3] = warmOrCool > 0.8 ? 1.0 : 0.84;
      starColors[i * 3 + 1] = 0.89;
      starColors[i * 3 + 2] = warmOrCool < 0.25 ? 0.78 : 1.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.2,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // 2. Real Sun
    const sunGroup = new THREE.Group();
    sunGroup.position.copy(sunWorldPos);
    scene.add(sunGroup);

    const sunCoreGeo = new THREE.SphereGeometry(1.15, 36, 36);
    const sunSurfaceMat = createSunSurfaceMaterial();
    const sunCore = new THREE.Mesh(sunCoreGeo, sunSurfaceMat);
    sunGroup.add(sunCore);

    const {coronaTex, flareTex} = createSunCoronaTextures();
    const sunInnerCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coronaTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.95,
      }),
    );
    sunInnerCorona.scale.set(9.5, 9.5, 1);
    sunGroup.add(sunInnerCorona);

    const sunOuterHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coronaTex,
        color: '#FFB86B',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.42,
      }),
    );
    sunOuterHalo.scale.set(22, 22, 1);
    sunGroup.add(sunOuterHalo);

    const anamorphicFlare = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flareTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.7,
      }),
    );
    anamorphicFlare.scale.set(22, 1.35, 1);
    sunGroup.add(anamorphicFlare);

    // 3. Photorealistic NASA Earth with Rayleigh Scattering Surface Haze
    const loadingManager = new THREE.LoadingManager();
    loadingManager.onProgress = (_url, loaded, total) => {
      if (total > 0) {
        onProgressRef.current(Math.round((loaded / total) * 100));
      }
    };

    const texLoader = new THREE.TextureLoader(loadingManager);
    const dayTex = texLoader.load('/textures/earth_day.jpg');
    dayTex.colorSpace = THREE.SRGBColorSpace;
    const specTex = texLoader.load('/textures/earth_specular.jpg');
    const cloudTex = texLoader.load('/textures/earth_clouds.png');
    cloudTex.wrapS = THREE.RepeatWrapping;
    const nightTex = texLoader.load('/textures/earth_night.jpg');
    nightTex.colorSpace = THREE.SRGBColorSpace;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    [dayTex, specTex, cloudTex, nightTex].forEach((t) => {
      t.anisotropy = Math.min(8, maxAniso);
    });

    const earthGroup = new THREE.Group();
    earthGroup.position.set(-5.75, -1.7, -2.5);
    earthGroup.rotation.z = 0.24;
    earthGroup.rotation.y = -2.25;
    scene.add(earthGroup);

    const earthGeo = new THREE.SphereGeometry(5.35, 72, 72);
    const earthMat = createRealisticEarthMaterial(dayTex, nightTex, specTex, cloudTex, sunDir);
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    const cloudGeo = new THREE.SphereGeometry(5.41, 64, 64);
    const cloudMat = createRealisticCloudMaterial(cloudTex, sunDir);
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    earthGroup.add(cloudMesh);

    const atmoGeo = new THREE.SphereGeometry(5.65, 64, 64);
    const atmoMat = createAtmosphereMaterial(sunDir);
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    earthGroup.add(atmoMesh);

    // 4. Grand Heavy Starfighter orbiting Earth toward the Sun
    const {shipRoot, hullGroup, beaconMat, wingStrobeMat, thrusterGlowMat, panelTex, engineGlowTex, redGlowTex, updateShipVfx} =
      createNoMansSkyFighter();
    shipRoot.position.set(-0.65, -0.22, 3.25);
    shipRoot.lookAt(new THREE.Vector3(6.8, 2.2, -6.2));
    shipRoot.scale.setScalar(0.72);
    hullGroup.rotation.z = -0.42;
    hullGroup.rotation.x = 0.14;
    scene.add(shipRoot);

    loadingManager.onLoad = () => {
      renderer.compile(scene, camera);
      renderer.render(scene, camera);
      onProgressRef.current(100);
      onReadyRef.current();
    };

    const targetPointer = {x: 0, y: 0};
    const currentPointer = {x: 0, y: 0};
    const handlePointerMove = (e: PointerEvent) => {
      targetPointer.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetPointer.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, {passive: true});

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let animId = 0;
    let lastFrameTime = performance.now();
    const clock = new THREE.Clock();

    const animate = (now: number) => {
      animId = window.requestAnimationFrame(animate);
      const live = settingsRef.current;

      if (live.graphics.fpsLimit > 0) {
        const minDelta = 1000 / live.graphics.fpsLimit;
        if (now - lastFrameTime < minDelta) return;
      }
      lastFrameTime = now;

      const elapsed = clock.getElapsedTime();

      renderer.toneMappingExposure = 0.74 + (live.graphics.brightness / 100) * 0.52;
      starField.visible = live.graphics.particles;
      sunInnerCorona.visible = live.graphics.bloom;
      sunOuterHalo.visible = live.graphics.bloom;
      anamorphicFlare.visible = live.graphics.bloom;
      sunSurfaceMat.uniforms.uTime.value = elapsed;

      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.04;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.04;
      camera.position.x = currentPointer.x * 0.22;
      camera.position.y = 0.25 - currentPointer.y * 0.14;
      camera.lookAt(-0.35, 0.05, 0);

      // Slow Earth & cloud rotation + surface cloud-shadow drift
      earthMesh.rotation.y += 0.00038;
      cloudMesh.rotation.y += 0.00056;
      earthMat.uniforms.cloudOffset.value = (cloudMesh.rotation.y - earthMesh.rotation.y) / (Math.PI * 2);

      // Orbital bob & roll
      shipRoot.position.y = -0.22 + Math.sin(elapsed * 0.9) * 0.085;
      hullGroup.rotation.z = -0.48 + Math.sin(elapsed * 0.65) * 0.038;
      updateShipVfx(elapsed);
      hullGroup.rotation.x = Math.cos(elapsed * 0.75) * 0.025;

      const blink = Math.sin(elapsed * 3.4) > 0.78 ? 1 : 0.16;
      beaconMat.color.setHex(blink > 0.5 ? 0xffb020 : 0x452a05);
      const strobe = Math.sin(elapsed * 4.2 + 1.1) > 0.84 ? 1 : 0.15;
      wingStrobeMat.color.setHex(strobe > 0.5 ? 0x38bdf8 : 0x0c344a);
      const pulse = 0.78 + Math.sin(elapsed * 6.5) * 0.22;
      thrusterGlowMat.color.setRGB(0.22 * pulse, 0.74 * pulse, 0.97 * pulse);

      starField.rotation.y = elapsed * 0.004;
      renderer.render(scene, camera);
    };
    animId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      [dayTex, specTex, cloudTex, nightTex, coronaTex, flareTex, panelTex, engineGlowTex, redGlowTex, envTex].forEach((t) =>
        t.dispose(),
      );
      [earthGeo, cloudGeo, atmoGeo, sunCoreGeo, starGeo].forEach((g) => g.dispose());
      [earthMat, cloudMat, atmoMat, sunSurfaceMat, starMat].forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />;
}
