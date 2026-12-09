import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {EchoesSettings} from './echoesSettings';
import {createRacingLiveryTexture, ensurePlanarUVs} from './liveryGenerator';
import {SHIP_CATALOG, SHIP_LIVERIES} from './shipCatalog';
import {
  createAtmosphereMaterial,
  createRealisticCloudMaterial,
  createRealisticEarthMaterial,
  createSpaceEnvironment,
  createSunCoronaTextures,
  createSunSurfaceMaterial,
} from './voidProceduralAssets';

interface VoidMenuCanvasProps {
  settings: EchoesSettings;
  selectedShipId: string;
  selectedLiveryId: string;
  shipYawOffsetDeg: number;
  onLoadProgress: (pct: number) => void;
  onSceneReady: () => void;
}

export function VoidMenuCanvas({
  settings,
  selectedShipId,
  selectedLiveryId,
  shipYawOffsetDeg,
  onLoadProgress,
  onSceneReady,
}: VoidMenuCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef(settings);
  const yawOffsetRef = useRef(shipYawOffsetDeg);
  const liveryRef = useRef(selectedLiveryId);
  const onProgressRef = useRef(onLoadProgress);
  const onReadyRef = useRef(onSceneReady);

  const shipAnchorRef = useRef<THREE.Group | null>(null);
  const currentShipObjRef = useRef<THREE.Object3D | null>(null);
  const generatedTexturesRef = useRef<THREE.Texture[]>([]);
  const [anchorReady, setAnchorReady] = useState(false);
  const texturesReadyRef = useRef(false);
  const shipReadyRef = useRef(false);
  const readyNotifiedRef = useRef(false);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    yawOffsetRef.current = shipYawOffsetDeg;
  }, [shipYawOffsetDeg]);

  useEffect(() => {
    liveryRef.current = selectedLiveryId;
  }, [selectedLiveryId]);

  useEffect(() => {
    onProgressRef.current = onLoadProgress;
  }, [onLoadProgress]);

  useEffect(() => {
    onReadyRef.current = onSceneReady;
  }, [onSceneReady]);

  const disposeGeneratedLiveryTextures = () => {
    generatedTexturesRef.current.forEach((t) => t.dispose());
    generatedTexturesRef.current = [];
  };

  const applyMaterialsAndLivery = (obj: THREE.Object3D, liveryId: string) => {
    disposeGeneratedLiveryTextures();
    const livery = SHIP_LIVERIES.find((l) => l.id === liveryId) ?? SHIP_LIVERIES[0];
    const isCustomLivery = livery.id !== 'original';

    let sharedBlankLiveryTex: THREE.CanvasTexture | null = null;
    if (isCustomLivery) {
      sharedBlankLiveryTex = createRacingLiveryTexture(livery, null);
      generatedTexturesRef.current.push(sharedBlankLiveryTex);
    }

    obj.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.frustumCulled = false;

      if (isCustomLivery) {
        ensurePlanarUVs(child.geometry);
      }

      const mats = Array.isArray(child.material) ? child.material : [child.material];

      mats.forEach((mat) => {
        if (!mat) return;
        const std = mat as THREE.MeshStandardMaterial;
        const matName = (mat.name || '').toLowerCase();

        // Cache original material properties once on first load
        if (!mat.userData.cachedOriginals) {
          mat.userData.cachedOriginals = true;
          mat.userData.origColor =
            'color' in std && std.color instanceof THREE.Color ? std.color.clone() : null;
          mat.userData.origMap = 'map' in std ? std.map : null;
          mat.userData.origEmissive =
            'emissive' in std && std.emissive instanceof THREE.Color
              ? std.emissive.clone()
              : null;
        }

        const origMap = mat.userData.origMap as THREE.Texture | null;
        const origColor = mat.userData.origColor as THREE.Color | null;
        const origEmissive = mat.userData.origEmissive as THREE.Color | null;

        const isGlass = matName.includes('glass') || matName.includes('canopy');
        const isEngine =
          matName.includes('emmision') ||
          matName.includes('emission') ||
          matName.includes('motor') ||
          matName.includes('engine');
        const isSensor = matName.includes('sensores');
        const isTrim =
          matName === 'phong1' ||
          matName.includes('aile_2') ||
          matName.includes('f_wings') ||
          matName === 'material.004';

        if (isGlass) {
          mat.transparent = true;
          mat.opacity = 0.42;
          if ('roughness' in std) std.roughness = 0.08;
          if ('metalness' in std) std.metalness = 0.25;
        } else if (isEngine || isSensor) {
          if ('emissive' in std && std.emissive instanceof THREE.Color) {
            if (isCustomLivery) {
              std.emissive.set(isSensor ? livery.accentHex : livery.secondaryHex);
            } else if (origEmissive && origEmissive.getHex() !== 0) {
              std.emissive.copy(origEmissive);
            } else {
              std.emissive.set(isSensor ? '#38BDF8' : '#22D3EE');
            }
            std.emissiveIntensity = isSensor ? 1.8 : 2.5;
          }
          if (!origMap && 'color' in std) {
            std.color.set('#1E293B');
          }
        } else if (isCustomLivery) {
          if (isTrim) {
            // Secondary trim parts get crisp metallic secondary/accent finish
            if ('map' in std) std.map = null;
            if ('color' in std) std.color.set(livery.secondaryHex);
            if ('metalness' in std) std.metalness = 0.65;
            if ('roughness' in std) std.roughness = 0.25;
          } else if (origMap && origMap.image) {
            try {
              const composited = createRacingLiveryTexture(
                livery,
                origMap.image as CanvasImageSource,
              );
              generatedTexturesRef.current.push(composited);
              std.map = composited;
              if ('color' in std) std.color.set('#FFFFFF');
            } catch {
              if ('color' in std && livery.primaryHex) std.color.set(livery.primaryHex);
            }
          } else {
            if ('map' in std) std.map = sharedBlankLiveryTex;
            if ('color' in std) std.color.set('#FFFFFF');
            if ('metalness' in std) std.metalness = 0.55;
            if ('roughness' in std) std.roughness = 0.28;
          }
        } else {
          // Restore Factory Stock
          if ('map' in std) std.map = origMap;
          if (matName === 'blanco') {
            std.color.set('#DCE4EE');
            std.metalness = 0.65;
            std.roughness = 0.28;
          } else if (matName === 'blinn1') {
            std.color.set('#334155');
            std.metalness = 0.78;
            std.roughness = 0.26;
          } else if (matName === 'phong1') {
            std.color.set('#94A3B8');
            std.metalness = 0.72;
            std.roughness = 0.22;
          } else if (origColor && 'color' in std) {
            std.color.copy(origColor);
          }
        }

        if ('envMapIntensity' in std) {
          std.envMapIntensity = 1.45;
        }
        mat.needsUpdate = true;
      });
    });
  };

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
    renderer.toneMappingExposure = 0.68 + (initial.graphics.brightness / 100) * 0.42;
    container.appendChild(renderer.domElement);

    const envTex = createSpaceEnvironment(renderer);
    scene.environment = envTex;

    const sunWorldPos = new THREE.Vector3(3.9, 3.25, -28);
    const sunDir = new THREE.Vector3(0.88, 0.28, -0.38).normalize();

    const sunLight = new THREE.DirectionalLight('#FFF3DC', 3.6);
    sunLight.position.copy(sunDir).multiplyScalar(30);
    scene.add(sunLight);

    const earthBounceLight = new THREE.DirectionalLight('#38BDF8', 0.95);
    earthBounceLight.position.set(-10, -4, 10);
    scene.add(earthBounceLight);

    const rimFillLight = new THREE.DirectionalLight('#E2E8F0', 0.35);
    rimFillLight.position.set(2, 6, 12);
    scene.add(rimFillLight);

    const ambientLight = new THREE.AmbientLight('#1E293B', 0.42);
    scene.add(ambientLight);

    // Starfield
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

    // Sun
    const sunGroup = new THREE.Group();
    sunGroup.position.copy(sunWorldPos);
    scene.add(sunGroup);

    const sunCoreGeo = new THREE.SphereGeometry(1.15, 36, 36);
    const sunSurfaceMat = createSunSurfaceMaterial();
    sunGroup.add(new THREE.Mesh(sunCoreGeo, sunSurfaceMat));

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

    // NASA Earth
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
    earthGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    const shipRoot = new THREE.Group();
    shipRoot.position.set(-0.78, -0.25, 3.15);
    shipRoot.lookAt(new THREE.Vector3(7.0, 2.2, -6.2));
    scene.add(shipRoot);

    const shipAnchor = new THREE.Group();
    shipRoot.add(shipAnchor);
    shipAnchorRef.current = shipAnchor;
    setAnchorReady(true);

    const tryNotifyReady = () => {
      if (readyNotifiedRef.current) return;
      if (texturesReadyRef.current && shipReadyRef.current) {
        readyNotifiedRef.current = true;
        renderer.compile(scene, camera);
        renderer.render(scene, camera);
        onProgressRef.current(100);
        onReadyRef.current();
      }
    };
    loadingManager.onLoad = () => {
      texturesReadyRef.current = true;
      onProgressRef.current(shipReadyRef.current ? 100 : 88);
      tryNotifyReady();
    };
    const menuReadyTimeout = window.setTimeout(() => {
      texturesReadyRef.current = true;
      shipReadyRef.current = true;
      tryNotifyReady();
    }, 7000);
    // Expose tryNotifyReady on anchor for GLB loader
    shipAnchor.userData.onShipLoaded = () => {
      shipReadyRef.current = true;
      tryNotifyReady();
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

      if (live.graphics.fpsLimit === 30) {
        if (now - lastFrameTime < 31) return;
      }
      lastFrameTime = now;

      const elapsed = clock.getElapsedTime();

      renderer.toneMappingExposure = 0.68 + (live.graphics.brightness / 100) * 0.42;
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

      earthMesh.rotation.y += 0.00038;
      cloudMesh.rotation.y += 0.00056;
      earthMat.uniforms.cloudOffset.value =
        (cloudMesh.rotation.y - earthMesh.rotation.y) / (Math.PI * 2);

      shipRoot.position.y = -0.25 + Math.sin(elapsed * 0.9) * 0.085;
      shipAnchor.rotation.y = (yawOffsetRef.current * Math.PI) / 180;
      shipAnchor.rotation.z = -0.34 + Math.sin(elapsed * 0.65) * 0.035;
      shipAnchor.rotation.x = 0.12 + Math.cos(elapsed * 0.75) * 0.02;

      starField.rotation.y = elapsed * 0.004;
      renderer.render(scene, camera);
    };
    animId = window.requestAnimationFrame(animate);

    return () => {
      window.clearTimeout(menuReadyTimeout);
      window.cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      setAnchorReady(false);
      shipAnchorRef.current = null;
      currentShipObjRef.current = null;
      disposeGeneratedLiveryTextures();
      [dayTex, specTex, cloudTex, nightTex, coronaTex, flareTex, envTex].forEach((t) =>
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

  useEffect(() => {
    if (!anchorReady || !shipAnchorRef.current) return;

    let cancelled = false;
    const shipDef = SHIP_CATALOG.find((s) => s.id === selectedShipId) ?? SHIP_CATALOG[0];
    const loader = new GLTFLoader();

    loader.load(
      shipDef.path,
      (gltf) => {
        if (cancelled || !shipAnchorRef.current) return;

        while (shipAnchorRef.current.children.length > 0) {
          shipAnchorRef.current.remove(shipAnchorRef.current.children[0]);
        }

        const model = gltf.scene;
        model.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 3.5 / maxDim;

        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

        applyMaterialsAndLivery(model, liveryRef.current);

        const wrapper = new THREE.Group();
        wrapper.add(model);
        shipAnchorRef.current.add(wrapper);
        currentShipObjRef.current = wrapper;
        const cb = shipAnchorRef.current.userData.onShipLoaded as (() => void) | undefined;
        cb?.();
      },
      undefined,
      (err) => {
        console.error('Failed to load GLB:', shipDef.path, err);
        const cb = shipAnchorRef.current?.userData.onShipLoaded as (() => void) | undefined;
        cb?.();
      },
    );

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedShipId, anchorReady]);

  useEffect(() => {
    if (currentShipObjRef.current) {
      applyMaterialsAndLivery(currentShipObjRef.current, selectedLiveryId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLiveryId]);

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />;
}
