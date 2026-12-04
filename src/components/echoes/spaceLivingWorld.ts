import * as THREE from 'three';

function makeGlowTex(c1: string, c2: string) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, c1);
  g.addColorStop(0.3, c2);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface PhantomShip {
  group: THREE.Group;
  trail: THREE.Mesh;
  center: THREE.Vector3;
  orbitRadius: number;
  angle: number;
  speed: number;
  yOffset: number;
  hyperTimer: number;
  isSurging: boolean;
  surgeDir: THREE.Vector3;
  alerted: boolean;
}

interface SatelliteObj {
  pivot: THREE.Group;
  blinkMat: THREE.SpriteMaterial;
  speed: number;
  phase: number;
}

interface CometObj {
  group: THREE.Group;
  angle: number;
  rx: number;
  rz: number;
  yAmp: number;
  speed: number;
}

export function createSpaceLivingWorld(
  scene: THREE.Scene,
  earthPos: THREE.Vector3,
) {
  const disposables: {dispose: () => void}[] = [];

  const cyanTex = makeGlowTex('rgba(235,252,255,1)', 'rgba(56,189,248,0.65)');
  const amberTex = makeGlowTex('rgba(255,250,230,1)', 'rgba(255,176,32,0.65)');
  const violetTex = makeGlowTex('rgba(248,235,255,1)', 'rgba(168,85,247,0.6)');
  const nebulaBlueTex = makeGlowTex('rgba(56,189,248,0.32)', 'rgba(30,58,138,0.12)');
  const nebulaPurpleTex = makeGlowTex('rgba(168,85,247,0.28)', 'rgba(88,28,135,0.1)');
  disposables.push(cyanTex, amberTex, violetTex, nebulaBlueTex, nebulaPurpleTex);

  // 1. Subtle Deep-Space Nebula Clouds far in the background
  const nebulaSpecs = [
    {pos: [82000, 18000, -88000], scale: 36000, tex: nebulaBlueTex},
    {pos: [-90000, -15000, -78000], scale: 38000, tex: nebulaPurpleTex},
    {pos: [52000, -22000, 92000], scale: 34000, tex: nebulaBlueTex},
  ];
  nebulaSpecs.forEach((n) => {
    const mat = new THREE.SpriteMaterial({
      map: n.tex,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(n.pos[0], n.pos[1], n.pos[2]);
    sp.scale.set(n.scale, n.scale * 0.72, 1);
    scene.add(sp);
    disposables.push(mat);
  });

  // 2. Asteroid Belt between Mars (~4300) and Jupiter (~6600) — Single InstancedMesh!
  const asteroidCount = 260;
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#78716C',
    roughness: 0.9,
    metalness: 0.15,
  });
  const asteroidBelt = new THREE.InstancedMesh(rockGeo, rockMat, asteroidCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < asteroidCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 27800 + Math.random() * 5800;
    const y = (Math.random() - 0.5) * 1400;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    const s = 18 + Math.random() * 48;
    dummy.scale.set(s, s * (0.65 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.6));
    dummy.updateMatrix();
    asteroidBelt.setMatrixAt(i, dummy.matrix);
  }
  asteroidBelt.instanceMatrix.needsUpdate = true;
  scene.add(asteroidBelt);
  disposables.push(rockGeo, rockMat);

  // 3. Solar Wind Particles streaming outward from Sol [0,0,0]
  const windCount = 320;
  const windPos = new Float32Array(windCount * 3);
  const windDirs: THREE.Vector3[] = [];
  const windRads: number[] = [];
  for (let i = 0; i < windCount; i++) {
    const dir = new THREE.Vector3(
      Math.random() - 0.5,
      (Math.random() - 0.5) * 0.45,
      Math.random() - 0.5,
    ).normalize();
    const r = 2050 + Math.random() * 2600;
    windDirs.push(dir);
    windRads.push(r);
    windPos[i * 3] = dir.x * r;
    windPos[i * 3 + 1] = dir.y * r;
    windPos[i * 3 + 2] = dir.z * r;
  }
  const windGeo = new THREE.BufferGeometry();
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
  const windMat = new THREE.PointsMaterial({
    color: '#FCD34D',
    size: 16,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const solarWind = new THREE.Points(windGeo, windMat);
  scene.add(solarWind);
  disposables.push(windGeo, windMat);

  // 4. Orbiting Satellites around Earth
  const satCoreGeo = new THREE.BoxGeometry(1.1, 0.7, 0.7);
  const satPanelGeo = new THREE.BoxGeometry(0.1, 0.9, 3.6);
  const satMetalMat = new THREE.MeshStandardMaterial({color: '#E2E8F0', metalness: 0.85, roughness: 0.25});
  const satSolarMat = new THREE.MeshStandardMaterial({color: '#1D4ED8', metalness: 0.6, roughness: 0.2});
  disposables.push(satCoreGeo, satPanelGeo, satMetalMat, satSolarMat);

  const satellites: SatelliteObj[] = [];
  [
    {r: 92, y: 14, speed: 0.16, tilt: 0.22, phase: 0.4},
    {r: 106, y: -18, speed: -0.12, tilt: -0.35, phase: 2.3},
    {r: 98, y: 8, speed: 0.14, tilt: 0.48, phase: 4.5},
  ].forEach((cfg) => {
    const pivot = new THREE.Group();
    pivot.position.copy(earthPos);
    pivot.rotation.z = cfg.tilt;
    scene.add(pivot);

    const sat = new THREE.Group();
    sat.position.set(Math.cos(cfg.phase) * cfg.r, cfg.y, Math.sin(cfg.phase) * cfg.r);
    sat.add(new THREE.Mesh(satCoreGeo, satMetalMat));
    const panels = new THREE.Mesh(satPanelGeo, satSolarMat);
    sat.add(panels);

    const blinkMat = new THREE.SpriteMaterial({
      map: amberTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const led = new THREE.Sprite(blinkMat);
    led.scale.set(2.4, 2.4, 1);
    led.position.set(0, 0.6, 0);
    sat.add(led);
    disposables.push(blinkMat);

    pivot.add(sat);
    satellites.push({pivot, blinkMat, speed: cfg.speed, phase: cfg.phase});
  });

  // 5. Two Ice Comets with Long Glowing Tails
  const cometHeadGeo = new THREE.SphereGeometry(4, 12, 12);
  const cometHeadMat = new THREE.MeshBasicMaterial({color: '#E0F2FE'});
  const cometTailGeo = new THREE.ConeGeometry(7, 135, 12, 1, true);
  cometTailGeo.rotateX(-Math.PI / 2);
  cometTailGeo.translate(0, 0, -67.5);
  const cometTailMat = new THREE.MeshBasicMaterial({
    color: '#7DD3FC',
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(cometHeadGeo, cometHeadMat, cometTailGeo, cometTailMat);

  const comets: CometObj[] = [
    {group: new THREE.Group(), angle: 0.5, rx: 19500, rz: 12000, yAmp: 1800, speed: 0.025},
    {group: new THREE.Group(), angle: 3.7, rx: 34000, rz: 25000, yAmp: 2800, speed: -0.018},
  ];
  comets.forEach((c) => {
    c.group.add(new THREE.Mesh(cometHeadGeo, cometHeadMat));
    c.group.add(new THREE.Mesh(cometTailGeo, cometTailMat));
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cyanTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.85,
      }),
    );
    halo.scale.set(34, 34, 1);
    c.group.add(halo);
    scene.add(c.group);
    disposables.push(halo.material);
  });

  // 6. Phantom Explorers (Uncatchable Glowing AI Cruisers + Hyperdrive Streaks!)
  const npcBodyGeo = new THREE.ConeGeometry(1.3, 6.5, 6);
  npcBodyGeo.rotateX(Math.PI / 2);
  const npcBodyMat = new THREE.MeshBasicMaterial({color: '#F8FAFC'});
  const trailGeo = new THREE.ConeGeometry(1.1, 48, 8, 1, true);
  trailGeo.rotateX(-Math.PI / 2);
  trailGeo.translate(0, 0, -24);
  disposables.push(npcBodyGeo, npcBodyMat, trailGeo);

  const sectorCenters = [
    new THREE.Vector3(14200, 0, 8400),
    new THREE.Vector3(21200, -320, -11200),
    new THREE.Vector3(-31500, 650, -24500),
    new THREE.Vector3(42000, 850, 34000),
    new THREE.Vector3(5200, 180, -3400),
  ];

  const phantomShips: PhantomShip[] = [];
  const colors = [
    {hex: '#38BDF8', tex: cyanTex},
    {hex: '#FFB020', tex: amberTex},
    {hex: '#C084FC', tex: violetTex},
  ];

  for (let i = 0; i < 8; i++) {
    const center = sectorCenters[i % sectorCenters.length];
    const col = colors[i % colors.length];

    const group = new THREE.Group();
    group.add(new THREE.Mesh(npcBodyGeo, npcBodyMat));

    const trailMat = new THREE.MeshBasicMaterial({
      color: col.hex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const trail = new THREE.Mesh(trailGeo, trailMat);
    group.add(trail);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: col.tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.9,
      }),
    );
    glow.scale.set(16, 16, 1);
    group.add(glow);

    scene.add(group);
    disposables.push(trailMat, glow.material);

    phantomShips.push({
      group,
      trail,
      center,
      orbitRadius: 240 + (i % 3) * 160,
      angle: (i / 8) * Math.PI * 2,
      speed: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.12),
      yOffset: ((i % 5) - 2) * 38,
      hyperTimer: 4 + i * 2.4,
      isSurging: false,
      surgeDir: new THREE.Vector3(0, 0, 1),
      alerted: false,
    });
  }

  let lastAlertTime = -99;
  const nextPos = new THREE.Vector3();

  const update = (
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    onTrafficAlert?: (msg: string) => void,
  ) => {
    // Rotate asteroid belt slowly
    asteroidBelt.rotation.y += dt * 0.004;

    // Gentle zero-CPU solar wind rotation (no per-frame GPU buffer re-upload!)
    solarWind.rotation.y += dt * 0.08;

    // Orbit Earth satellites
    for (const s of satellites) {
      s.pivot.rotation.y += dt * s.speed;
      s.blinkMat.opacity = Math.sin(elapsed * 4.5 + s.phase) > 0.55 ? 0.95 : 0.12;
    }

    // Move ice comets along huge orbits
    for (const c of comets) {
      c.angle += dt * c.speed;
      const cx = Math.cos(c.angle) * c.rx;
      const cz = Math.sin(c.angle) * c.rz;
      const cy = Math.sin(c.angle * 2) * c.yAmp;
      c.group.position.set(cx, cy, cz);

      const ahead = c.angle + Math.sign(c.speed) * 0.05;
      nextPos.set(Math.cos(ahead) * c.rx, Math.sin(ahead * 2) * c.yAmp, Math.sin(ahead) * c.rz);
      c.group.lookAt(nextPos);
    }

    // Move Phantom Explorers & trigger uncatchable Hyperdrive bursts!
    for (const p of phantomShips) {
      p.hyperTimer -= dt;

      if (!p.isSurging) {
        p.angle += dt * p.speed;
        const px = p.center.x + Math.cos(p.angle) * p.orbitRadius;
        const pz = p.center.z + Math.sin(p.angle) * p.orbitRadius;
        const py = p.center.y + p.yOffset + Math.sin(p.angle * 2) * 24;
        p.group.position.set(px, py, pz);

        const ahead = p.angle + Math.sign(p.speed) * 0.08;
        nextPos.set(
          p.center.x + Math.cos(ahead) * p.orbitRadius,
          p.center.y + p.yOffset + Math.sin(ahead * 2) * 24,
          p.center.z + Math.sin(ahead) * p.orbitRadius,
        );
        p.group.lookAt(nextPos);
        p.trail.scale.set(1, 1, 1);

        if (p.hyperTimer <= 0) {
          p.isSurging = true;
          p.hyperTimer = 2.2;
          p.surgeDir.copy(nextPos).sub(p.group.position).normalize();
          p.alerted = false;
        }
      } else {
        // Uncatchable Hyperdrive Streak!
        p.group.position.addScaledVector(p.surgeDir, dt * 1350);
        p.trail.scale.set(1.2, 1.2, 5.5);

        if (
          !p.alerted &&
          onTrafficAlert &&
          elapsed - lastAlertTime > 12 &&
          p.group.position.distanceTo(playerPos) < 1500
        ) {
          p.alerted = true;
          lastAlertTime = elapsed;
          onTrafficAlert('SIGNAL: UNIDENTIFIED VESSEL HYPERDRIVE DETECTED');
        }

        if (p.hyperTimer <= 0) {
          p.isSurging = false;
          p.hyperTimer = 7 + Math.random() * 9;
          p.angle += 1.5;
        }
      }
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {update, dispose};
}
