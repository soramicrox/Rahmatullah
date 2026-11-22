import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {Compass, Minus, Pause, Play, Plus, RotateCcw, Sun} from 'lucide-react';
import {createGlowTexture, detectSoftwareWebGL} from './threeSpaceHelpers';

interface MilkyWaySimProps {
  onBackToModes: () => void;
  onEnterSolarSystem: () => void;
}

const SUN_MARKER_POS = new THREE.Vector3(142, 3, -108);

export function MilkyWaySim({
  onBackToModes,
  onEnterSolarSystem,
}: MilkyWaySimProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLButtonElement | null>(null);
  const cameraApiRef = useRef<{
    zoomBy: (factor: number) => void;
    resetView: () => void;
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
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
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
    controls.minDistance = 26;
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
    disposables.push(starTexture, nebulaTexture, coreTexture);

    // 1. Spiral Galaxy Stars
    const starCount = isSoftwareGl ? 5500 : 14000;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const arms = 4;
    const coreColor = new THREE.Color('#fef3c7');
    const innerArmColor = new THREE.Color('#c4b5fd');
    const outerArmColor = new THREE.Color('#60a5fa');
    const warmAccent = new THREE.Color('#fde68a');
    const tempColor = new THREE.Color();

    for (let i = 0; i < starCount; i++) {
      const idx = i * 3;
      const randRole = Math.random();

      if (randRole < 0.22) {
        // Central galactic bar & bulge
        const r = Math.pow(Math.random(), 1.9) * 85;
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.5) * Math.PI;
        positions[idx] = Math.cos(theta) * Math.cos(phi) * r * 1.32;
        positions[idx + 1] = Math.sin(phi) * r * 0.36;
        positions[idx + 2] = Math.sin(theta) * Math.cos(phi) * r * 0.88;

        tempColor.copy(coreColor).lerp(warmAccent, Math.random() * 0.45);
      } else if (randRole < 0.92) {
        // 4 logarithmic spiral arms
        const armIndex = i % arms;
        const radius = 26 + Math.pow(Math.random(), 0.78) * 290;
        const spin = radius * 0.021;
        const branchAngle = (armIndex / arms) * Math.PI * 2;
        const scatter = (Math.random() - 0.5) * (0.48 + radius * 0.0014);
        const angle = branchAngle + spin + scatter;

        const thickness = 16 * Math.exp(-radius / 180) + 3.5;
        positions[idx] = Math.cos(angle) * radius;
        positions[idx + 1] = (Math.random() - 0.5) * 2 * thickness;
        positions[idx + 2] = Math.sin(angle) * radius;

        const t = Math.min(1, radius / 280);
        tempColor.copy(innerArmColor).lerp(outerArmColor, t);
        if (Math.random() < 0.16) {
          tempColor.lerp(warmAccent, 0.7);
        }
      } else {
        // Globular star clusters in outer halo
        const clusterCount = 8;
        const cIdx = i % clusterCount;
        const cAngle = (cIdx / clusterCount) * Math.PI * 2 + 0.4;
        const cDist = 140 + (cIdx % 3) * 55;
        const cx = Math.cos(cAngle) * cDist;
        const cy = (cIdx % 2 === 0 ? 1 : -1) * (35 + (cIdx % 3) * 18);
        const cz = Math.sin(cAngle) * cDist;

        const rLocal = Math.pow(Math.random(), 2.2) * 18;
        const aLocal = Math.random() * Math.PI * 2;
        const pLocal = Math.acos(2 * Math.random() - 1);
        positions[idx] = cx + Math.sin(pLocal) * Math.cos(aLocal) * rLocal;
        positions[idx + 1] = cy + Math.cos(pLocal) * rLocal;
        positions[idx + 2] = cz + Math.sin(pLocal) * Math.sin(aLocal) * rLocal;
        tempColor.set('#fde68a').lerp(innerArmColor, Math.random() * 0.4);
      }

      colors[idx] = tempColor.r;
      colors[idx + 1] = tempColor.g;
      colors[idx + 2] = tempColor.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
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

    // 2. Nebula Dust Clouds along Spiral Arms
    const nebulaCount = isSoftwareGl ? 140 : 320;
    const nebPos = new Float32Array(nebulaCount * 3);
    const nebCol = new Float32Array(nebulaCount * 3);
    const nebPurple = new THREE.Color('#7c3aed');
    const nebBlue = new THREE.Color('#2563eb');
    const nebRose = new THREE.Color('#db2777');

    for (let i = 0; i < nebulaCount; i++) {
      const idx = i * 3;
      const armIndex = i % arms;
      const radius = 45 + Math.random() * 245;
      const angle = (armIndex / arms) * Math.PI * 2 + radius * 0.021 + (Math.random() - 0.5) * 0.35;
      nebPos[idx] = Math.cos(angle) * radius;
      nebPos[idx + 1] = (Math.random() - 0.5) * 10;
      nebPos[idx + 2] = Math.sin(angle) * radius;

      tempColor.copy(i % 5 === 0 ? nebRose : i % 2 === 0 ? nebPurple : nebBlue);
      nebCol[idx] = tempColor.r;
      nebCol[idx + 1] = tempColor.g;
      nebCol[idx + 2] = tempColor.b;
    }

    const nebGeo = new THREE.BufferGeometry();
    nebGeo.setAttribute('position', new THREE.BufferAttribute(nebPos, 3));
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

    // 3. Galactic Core Glow Sprite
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
    galaxyGroup.add(coreSprite);
    disposables.push(coreSpriteMat);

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

    // 5. Highlighted Sun (Matahari) Marker in Orion Spur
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
    sunGlowSprite.scale.set(22, 22, 1);
    sunGroup.add(sunGlowSprite);

    const ringGeo = new THREE.RingGeometry(4.8, 5.8, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const reticleRing = new THREE.Mesh(ringGeo, ringMat);
    reticleRing.rotation.x = Math.PI / 2;
    sunGroup.add(reticleRing);
    disposables.push(sunCoreGeo, sunCoreMat, sunGlowMat, ringGeo, ringMat);

    const tmpWorldPos = new THREE.Vector3();
    const tmpOffset = new THREE.Vector3();

    cameraApiRef.current = {
      zoomBy: (factor: number) => {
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
        controls.target.set(0, 0, 0);
        camera.position.set(0, 210, 390);
        controls.update();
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

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      if (autoRotateRef.current) {
        galaxyGroup.rotation.y += dt * 0.07;
      }

      const pulse = 1 + 0.18 * Math.sin(now * 0.004);
      reticleRing.scale.set(pulse, pulse, 1);
      reticleRing.lookAt(camera.position);

      controls.update();
      renderer.render(scene, camera);

      // Update projected 2D DOM label over Sun marker
      const labelEl = labelRef.current;
      if (labelEl) {
        sunGroup.getWorldPosition(tmpWorldPos);
        tmpWorldPos.project(camera);

        if (tmpWorldPos.z > -1 && tmpWorldPos.z < 1) {
          const sx = (tmpWorldPos.x * 0.5 + 0.5) * container.clientWidth;
          const sy = (-tmpWorldPos.y * 0.5 + 0.5) * container.clientHeight;
          labelEl.style.opacity = '1';
          labelEl.style.pointerEvents = 'auto';
          labelEl.style.transform = `translate3d(${sx + 14}px, ${sy - 18}px, 0)`;
        } else {
          labelEl.style.opacity = '0';
          labelEl.style.pointerEvents = 'none';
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

      {/* Projected 3D Sun Callout Badge */}
      <button
        ref={labelRef}
        type="button"
        onClick={onEnterSolarSystem}
        style={{opacity: 0, transform: 'translate3d(-999px, -999px, 0)'}}
        className="fixed top-0 left-0 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/70 bg-[#0b1022]/92 px-2.5 py-1 text-xs font-semibold text-amber-200 shadow-lg transition-opacity duration-150 hover:bg-amber-500 hover:text-slate-950"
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
            Putar 360° dengan drag · Scroll / cubit layar untuk zoom · Klik penanda
            Matahari untuk masuk ke Tata Surya.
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
