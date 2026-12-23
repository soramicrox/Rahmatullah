import * as THREE from 'three';
import {
  continentXZToUnitDir,
  getSphericalElevation,
  PLANET_RADIUS,
} from './sphericalWorldData';
import type {SurfaceProfile} from './surfaceWorldData';

function makeGrainTex(baseHex: string, contrast = 18): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(baseHex);
  const r0 = Math.round(col.r * 255);
  const g0 = Math.round(col.g * 255);
  const b0 = Math.round(col.b * 255);
  ctx.fillStyle = `rgb(${r0},${g0},${b0})`;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * size;
    const y = (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1 * size;
    const d = (i % 2 === 0 ? 1 : -1) * (4 + (i % contrast));
    ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, r0 + d))},${Math.min(255, Math.max(0, g0 + d))},${Math.min(255, Math.max(0, b0 + d))})`;
    ctx.fillRect(x, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeWoodTex(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6B472E';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#573822' : '#785136';
    ctx.fillRect(0, i * 4, size, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function alignGroupToSphere(
  group: THREE.Object3D,
  unitDir: THREE.Vector3,
  radiusWithOffset: number,
  localYaw = 0,
) {
  group.position.copy(unitDir).multiplyScalar(radiusWithOffset);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unitDir);
  if (localYaw !== 0) {
    group.rotateY(localYaw);
  }
}

export function buildSphericalLandmarks(
  scene: THREE.Scene,
  profile: SurfaceProfile,
  isLow: boolean,
  disposables: {dispose: () => void}[],
) {
  const stoneTex = makeGrainTex('#969BA3', 22);
  const woodTex = makeWoodTex();
  const plasterTex = makeGrainTex('#F2ECE0', 10);

  const mortarMat = new THREE.MeshStandardMaterial({color: '#6A7078', roughness: 0.96});
  const stoneBlockMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneTex,
    bumpScale: 0.12,
    roughness: 0.92,
  });
  const plasterMat = new THREE.MeshStandardMaterial({map: plasterTex, roughness: 0.88});
  const woodMat = new THREE.MeshStandardMaterial({map: woodTex, bumpMap: woodTex, bumpScale: 0.08, roughness: 0.9});
  const shingleMat = new THREE.MeshStandardMaterial({color: '#A94635', roughness: 0.86});
  const darkRecessMat = new THREE.MeshStandardMaterial({color: '#191614', roughness: 0.96});
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: '#FDE68A',
    emissive: '#D97706',
    emissiveIntensity: 0.28,
  });
  const sailMat = new THREE.MeshStandardMaterial({color: '#F6F1E6', roughness: 0.82, side: THREE.DoubleSide});
  const flagMat = new THREE.MeshStandardMaterial({color: '#C82828', roughness: 0.78, side: THREE.DoubleSide});
  const soilMat = new THREE.MeshStandardMaterial({color: '#5B402A', roughness: 0.96});
  const cyanGlowMat = new THREE.MeshBasicMaterial({color: '#38BDF8'});

  disposables.push(
    stoneTex, woodTex, plasterTex, mortarMat, stoneBlockMat, plasterMat,
    woodMat, shingleMat, darkRecessMat, warmWinMat, sailMat, flagMat, soilMat, cyanGlowMat,
  );

  const hutItems: Array<{mesh: THREE.Group; baseScale: number; active: boolean}> = [];
  let windmillHub: THREE.Group | null = null;
  let flagMesh: THREE.Mesh | null = null;
  let antipodeOrb: THREE.Mesh | null = null;

  const placeOnContinent = (group: THREE.Group, tx: number, tz: number, yaw = 0, sink = -0.35) => {
    const dir = continentXZToUnitDir(tx, tz);
    const elev = getSphericalElevation(dir, profile);
    alignGroupToSphere(group, dir, PLANET_RADIUS + elev + sink, yaw);
    scene.add(group);
  };

  // Landing Pad at (0, 42) facing north toward Village Road
  const padDir = continentXZToUnitDir(0, 42);
  const padElev = getSphericalElevation(padDir, profile);
  const padGroup = new THREE.Group();
  alignGroupToSphere(padGroup, padDir, PLANET_RADIUS + padElev + 0.05, 0);
  const padMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(13.5, 14.5, 0.45, 32),
    new THREE.MeshStandardMaterial({color: '#1E293B', metalness: 0.75, roughness: 0.35}),
  );
  padMesh.receiveShadow = !isLow;
  const padRing = new THREE.Mesh(new THREE.RingGeometry(12.2, 13.0, 32), cyanGlowMat);
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.y = 0.25;
  padGroup.add(padMesh, padRing);
  scene.add(padGroup);

  if (profile.bodyId !== 'elysia-prime') {
    return {
      padDir,
      padElev,
      hutItems,
      windmillHub,
      flagMesh,
      antipodeOrb,
    };
  }

  const dummy = new THREE.Object3D();
  const blockTint = new THREE.Color();
  const stonePalette = ['#9DA3AB', '#8A9099', '#A6A49B', '#7F868D', '#8E9388'];
  const blockGeo = new THREE.BoxGeometry(1, 0.7, 0.55);
  const shingleRowGeo = new THREE.BoxGeometry(3.6, 0.14, 5.5);
  disposables.push(blockGeo, shingleRowGeo);

  // 1. CENTRAL VILLAGE PLAZA & WELL (26, -12)
  const plaza = new THREE.Group();
  const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.35, 24), stoneBlockMat);
  plazaDisc.receiveShadow = !isLow;
  plaza.add(plazaDisc);
  const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 1.05, 10), stoneBlockMat);
  wellBase.position.y = 0.65;
  wellBase.castShadow = !isLow;
  plaza.add(wellBase);
  const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.1, 4), shingleMat);
  wellRoof.position.y = 2.4;
  wellRoof.rotation.y = Math.PI / 4;
  plaza.add(wellRoof);
  placeOnContinent(plaza, 26, -12, 0, 0.02);

  // 2. KEEP (72, -20) facing West (-PI/2) toward Village Plaza
  const keep = new THREE.Group();
  const keepCore = new THREE.Mesh(new THREE.BoxGeometry(5.15, 12.1, 5.15), mortarMat);
  keepCore.position.y = 6.05;
  keepCore.castShadow = !isLow;
  keepCore.receiveShadow = !isLow;
  keep.add(keepCore);

  const keepBlocks: Array<{p: [number, number, number]; r: number; s: [number, number, number]; c: string}> = [];
  for (let row = 0; row < 15; row++) {
    const y = 0.45 + row * 0.78;
    const isEven = row % 2 === 0;
    for (let side = 0; side < 4; side++) {
      const rotY = (side * Math.PI) / 2;
      for (let col = -2; col <= 2; col++) {
        if (side === 0 && row < 4 && col === 0) continue;
        if (side === 0 && (row === 7 || row === 11) && col === 0) continue;
        const along = col * 1.18 + (isEven ? 0.14 : -0.14);
        const out = 2.74 + ((row * 7 + col * 13) % 3) * 0.03;
        const px = side === 0 ? along : side === 2 ? -along : side === 1 ? out : -out;
        const pz = side === 0 ? out : side === 2 ? -out : side === 1 ? -along : along;
        keepBlocks.push({
          p: [px, y, pz],
          r: rotY,
          s: [1.08 + ((row + col) % 2) * 0.16, 0.92, 0.85],
          c: stonePalette[(row * 5 + Math.abs(col) + side) % 5],
        });
      }
    }
  }
  [-2.5, -0.9, 0.9, 2.5].forEach((m, mi) => {
    [
      [m, 12.6, 2.65, 0],
      [m, 12.6, -2.65, 0],
      [2.65, 12.6, m, Math.PI / 2],
      [-2.65, 12.6, m, Math.PI / 2],
    ].forEach(([bx, by, bz, br], si) => {
      keepBlocks.push({p: [bx, by, bz], r: br, s: [1.1, 1.3, 1.1], c: stonePalette[(mi + si) % 5]});
    });
  });

  const keepMasonry = new THREE.InstancedMesh(blockGeo, stoneBlockMat, keepBlocks.length);
  keepMasonry.castShadow = !isLow;
  keepBlocks.forEach((b, idx) => {
    dummy.position.set(b.p[0], b.p[1], b.p[2]);
    dummy.rotation.set(0, b.r, ((idx % 3) - 1) * 0.015);
    dummy.scale.set(b.s[0], b.s[1], b.s[2]);
    dummy.updateMatrix();
    keepMasonry.setMatrixAt(idx, dummy.matrix);
    blockTint.set(b.c);
    if (b.p[1] < 1.6) blockTint.multiplyScalar(0.84);
    keepMasonry.setColorAt(idx, blockTint);
  });
  keepMasonry.instanceMatrix.needsUpdate = true;
  if (keepMasonry.instanceColor) keepMasonry.instanceColor.needsUpdate = true;
  keep.add(keepMasonry);

  const kDoor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.8, 0.35), darkRecessMat);
  kDoor.position.set(0, 1.4, 2.68);
  keep.add(kDoor);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 6), woodMat);
  pole.position.set(0, 13.8, 0);
  keep.add(pole);
  flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.25, 6, 2), flagMat);
  flagMesh.position.set(1.15, 15.0, 0);
  keep.add(flagMesh);
  placeOnContinent(keep, 72, -20, -Math.PI / 2, -0.4);
  hutItems.push({mesh: keep, baseScale: 1, active: true});

  // 3. OLD ABBEY RUINS (-96, 30) in southwestern forest clearing
  const abbey = new THREE.Group();
  const abSlab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.55, 8.6), mortarMat);
  abSlab.position.y = 0.27;
  abSlab.receiveShadow = !isLow;
  abbey.add(abSlab);

  const abBlocks: Array<{p: [number, number, number]; r: [number, number, number]; s: [number, number, number]; c: string}> = [];
  [-2.1, 2.1].forEach((px) => {
    for (let y = 0; y < 6; y++) {
      abBlocks.push({p: [px, 0.8 + y * 0.72, -3.2], r: [0, (y % 2) * 0.04, 0], s: [1.15, 0.95, 1.35], c: stonePalette[(y + 2) % 5]});
    }
  });
  for (let a = 0; a <= 8; a++) {
    const theta = (a / 8) * Math.PI;
    abBlocks.push({p: [Math.cos(theta) * 2.1, 4.9 + Math.sin(theta) * 1.9, -3.2], r: [0, 0, theta - Math.PI / 2], s: [0.85, 1.05, 1.3], c: stonePalette[a % 5]});
  }
  [-4.6, -1.8, 1.8, 4.6].forEach((px, ci) => {
    const hRows = ci % 2 === 0 ? 6 : 4;
    for (let y = 0; y < hRows; y++) {
      abBlocks.push({p: [px, 0.8 + y * 0.72, 3.1], r: [0, (ci + y) * 0.05, 0], s: [1.0, 0.92, 1.2], c: stonePalette[(ci + y) % 5]});
    }
  });
  const abbeyMasonry = new THREE.InstancedMesh(blockGeo, stoneBlockMat, abBlocks.length);
  abbeyMasonry.castShadow = !isLow;
  abBlocks.forEach((b, idx) => {
    dummy.position.set(b.p[0], b.p[1], b.p[2]);
    dummy.rotation.set(b.r[0], b.r[1], b.r[2]);
    dummy.scale.set(b.s[0], b.s[1], b.s[2]);
    dummy.updateMatrix();
    abbeyMasonry.setMatrixAt(idx, dummy.matrix);
    blockTint.set(b.c);
    if (b.p[1] < 1.5) blockTint.multiplyScalar(0.8);
    abbeyMasonry.setColorAt(idx, blockTint);
  });
  abbeyMasonry.instanceMatrix.needsUpdate = true;
  if (abbeyMasonry.instanceColor) abbeyMasonry.instanceColor.needsUpdate = true;
  abbey.add(abbeyMasonry);
  placeOnContinent(abbey, -96, 30, 0.65, -0.35);
  hutItems.push({mesh: abbey, baseScale: 1, active: true});

  // 4. WINDMILL & FENCED AGRICULTURAL FIELDS (-15, -72)
  const mill = new THREE.Group();
  const millStone = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.7, 3.2, 10), stoneBlockMat);
  millStone.position.y = 1.6;
  millStone.castShadow = !isLow;
  mill.add(millStone);
  const millBody = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.0, 5.8, 10), woodMat);
  millBody.position.y = 6.1;
  millBody.castShadow = !isLow;
  mill.add(millBody);
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(2.95, 2.8, 10), shingleMat);
  millRoof.position.y = 10.4;
  millRoof.castShadow = !isLow;
  mill.add(millRoof);

  windmillHub = new THREE.Group();
  windmillHub.position.set(0, 7.9, 2.65);
  for (let s = 0; s < 4; s++) {
    const arm = new THREE.Group();
    arm.rotation.z = (s * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.6, 0.22), woodMat);
    spar.position.y = 2.8;
    arm.add(spar);
    for (let r = 0; r < 5; r++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 0.1), woodMat);
      rung.position.set(0.76, 1.4 + r * 0.9, 0.04);
      arm.add(rung);
    }
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 4.2), sailMat);
    sail.position.set(0.78, 3.1, 0.08);
    sail.rotation.y = 0.14;
    sail.castShadow = !isLow;
    arm.add(sail);
    windmillHub.add(arm);
  }
  mill.add(windmillHub);
  placeOnContinent(mill, -15, -72, 0.25, -0.4);
  hutItems.push({mesh: mill, baseScale: 1, active: true});

  // Fenced Agricultural Crop Plots beside Windmill
  [
    {x: -5, z: -85, yaw: 0.15},
    {x: -28, z: -88, yaw: -0.2},
  ].forEach((fp) => {
    const plot = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(11, 0.25, 8), soilMat);
    bed.receiveShadow = !isLow;
    plot.add(bed);
    // Furrow rows & perimeter wooden rail fences
    for (let r = -3; r <= 3; r += 1.5) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.28, 0.45), soilMat);
      ridge.position.set(0, 0.14, r);
      plot.add(ridge);
    }
    [-5.6, 5.6].forEach((fx) => {
      const fRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 8.4), woodMat);
      fRail.position.set(fx, 0.75, 0);
      plot.add(fRail);
    });
    placeOnContinent(plot, fp.x, fp.z, fp.yaw, -0.1);
  });

  // 5. STONE & TIMBER RIVER BRIDGE (-32, -14) connecting Village to Forest
  const bridge = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.45, 4.6), woodMat);
  deck.position.y = 1.65;
  deck.castShadow = !isLow;
  deck.receiveShadow = !isLow;
  bridge.add(deck);
  [-6.2, 6.2].forEach((bx) => {
    const abutment = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 5.0), stoneBlockMat);
    abutment.position.set(bx, 0.2, 0);
    abutment.castShadow = !isLow;
    bridge.add(abutment);
  });
  [-2.1, 2.1].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.18, 0.18), woodMat);
    rail.position.set(0, 2.55, rz);
    bridge.add(rail);
  });
  placeOnContinent(bridge, -32, -14, 0.05, 0.15);

  // 6. 4 COTTAGES WITH YARDS & FENCES FACING THE VILLAGE PLAZA (26, -12)
  const cottageSpots = [
    {x: 16, z: -24, s: 1.0},
    {x: 37, z: -22, s: 0.96},
    {x: 38, z: -2, s: 1.02},
    {x: 15, z: -1, s: 0.94},
  ];
  cottageSpots.forEach((cfg) => {
    const cGroup = new THREE.Group();
    const yawToPlaza = Math.atan2(26 - cfg.x, -12 - cfg.z);

    const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.85, 4.9), stoneBlockMat);
    foundation.position.y = 0.42;
    foundation.receiveShadow = !isLow;
    cGroup.add(foundation);

    const walls = new THREE.Mesh(new THREE.BoxGeometry(5.3, 3.2, 4.3), plasterMat);
    walls.position.y = 2.4;
    walls.castShadow = !isLow;
    walls.receiveShadow = !isLow;
    cGroup.add(walls);

    [
      [-2.68, -2.18], [2.68, -2.18], [-2.68, 2.18], [2.68, 2.18],
    ].forEach(([tx, tz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.3, 0.24), woodMat);
      post.position.set(tx, 2.45, tz);
      cGroup.add(post);
    });

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.25, 0.22), woodMat);
    doorFrame.position.set(0, 1.85, 2.18);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.0, 0.26), darkRecessMat);
    door.position.set(0, 1.75, 2.18);
    cGroup.add(doorFrame, door);

    [-1.5, 1.5].forEach((wx) => {
      const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.22), woodMat);
      wFrame.position.set(wx, 2.65, 2.18);
      const wGlass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.25), warmWinMat);
      wGlass.position.set(wx, 2.65, 2.18);
      cGroup.add(wFrame, wGlass);
    });

    [-1, 1].forEach((side) => {
      for (let r = 0; r < 3; r++) {
        const slope = new THREE.Mesh(shingleRowGeo, shingleMat);
        slope.position.set(side * (1.75 - r * 0.48), 4.2 + r * 0.58, 0);
        slope.rotation.z = side * -0.72;
        slope.scale.set(0.65 - r * 0.14, 1, 1);
        slope.castShadow = !isLow;
        cGroup.add(slope);
      }
    });

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.6, 0.85), stoneBlockMat);
    chimney.position.set(1.5, 5.4, -0.9);
    chimney.castShadow = !isLow;
    cGroup.add(chimney);

    // Front Yard Wooden Fence & Crates
    [-3.1, 3.1].forEach((fx) => {
      const fPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), woodMat);
      fPost.position.set(fx, 0.5, 3.6);
      cGroup.add(fPost);
    });
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), woodMat);
    crate.position.set(-2.3, 0.4, 3.0);
    cGroup.add(crate);

    cGroup.scale.setScalar(cfg.s);
    placeOnContinent(cGroup, cfg.x, cfg.z, yawToPlaza, -0.35);
    hutItems.push({mesh: cGroup, baseScale: cfg.s, active: true});
  });

  // Helper to build a quick rustic cottage on any spherical unitDir
  const spawnCottageAtDir = (dir: THREE.Vector3, yaw: number, sc = 0.95) => {
    const elev = getSphericalElevation(dir, profile);
    const cg = new THREE.Group();
    const fnd = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.85, 4.9), stoneBlockMat);
    fnd.position.y = 0.42;
    fnd.receiveShadow = !isLow;
    const wl = new THREE.Mesh(new THREE.BoxGeometry(5.3, 3.2, 4.3), plasterMat);
    wl.position.y = 2.4;
    wl.castShadow = !isLow;
    wl.receiveShadow = !isLow;
    cg.add(fnd, wl);

    [[-2.68, -2.18], [2.68, -2.18], [-2.68, 2.18], [2.68, 2.18]].forEach(([tx, tz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.3, 0.24), woodMat);
      post.position.set(tx, 2.45, tz);
      cg.add(post);
    });

    const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.25, 0.22), woodMat);
    dFrame.position.set(0, 1.85, 2.18);
    const dr = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.0, 0.26), darkRecessMat);
    dr.position.set(0, 1.75, 2.18);
    cg.add(dFrame, dr);

    [-1.5, 1.5].forEach((wx) => {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.22), woodMat);
      wf.position.set(wx, 2.65, 2.18);
      const wg = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.25), warmWinMat);
      wg.position.set(wx, 2.65, 2.18);
      cg.add(wf, wg);
    });

    [-1, 1].forEach((side) => {
      for (let r = 0; r < 3; r++) {
        const slope = new THREE.Mesh(shingleRowGeo, shingleMat);
        slope.position.set(side * (1.75 - r * 0.48), 4.2 + r * 0.58, 0);
        slope.rotation.z = side * -0.72;
        slope.scale.set(0.65 - r * 0.14, 1, 1);
        slope.castShadow = !isLow;
        cg.add(slope);
      }
    });

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.6, 0.85), stoneBlockMat);
    chimney.position.set(1.5, 5.4, -0.9);
    chimney.castShadow = !isLow;
    cg.add(chimney);

    cg.scale.setScalar(sc);
    alignGroupToSphere(cg, dir, PLANET_RADIUS + elev - 0.3, yaw);
    scene.add(cg);
    hutItems.push({mesh: cg, baseScale: sc, active: true});
  };

  // 7. EASTERN OCEAN ISLAND (+X): Coastal Stone Lighthouse & Cottage!
  const eastDir = new THREE.Vector3(1, 0.04, 0.08).normalize();
  const eastElev = getSphericalElevation(eastDir, profile);
  const lhGroup = new THREE.Group();
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 3.2, 10), stoneBlockMat);
  lhBase.position.y = 1.6;
  const lhShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.6, 11.5, 10), plasterMat);
  lhShaft.position.y = 8.5;
  lhShaft.castShadow = !isLow;
  const lhLantern = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.0, 10), warmWinMat);
  lhLantern.position.y = 15.1;
  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.2, 10), shingleMat);
  lhCap.position.y = 17.1;
  lhGroup.add(lhBase, lhShaft, lhLantern, lhCap);
  alignGroupToSphere(lhGroup, eastDir, PLANET_RADIUS + eastElev - 0.35, 0);
  scene.add(lhGroup);
  hutItems.push({mesh: lhGroup, baseScale: 1, active: true});
  spawnCottageAtDir(new THREE.Vector3(1, 0.028, 0.095).normalize(), 1.2, 0.92);

  // 8. WESTERN OCEAN ISLAND (-X): Ancient Stone Shrine & Cottage
  const westDir = new THREE.Vector3(-1, -0.06, -0.08).normalize();
  const westElev = getSphericalElevation(westDir, profile);
  const shrine = new THREE.Group();
  const sSlab = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.2, 0.6, 8), stoneBlockMat);
  sSlab.position.y = 0.3;
  shrine.add(sSlab);
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, p % 2 === 0 ? 5.2 : 3.4, 0.9), stoneBlockMat);
    col.position.set(Math.cos(a) * 4.5, 2.4, Math.sin(a) * 4.5);
    col.castShadow = !isLow;
    shrine.add(col);
  }
  alignGroupToSphere(shrine, westDir, PLANET_RADIUS + westElev - 0.3, 0.4);
  scene.add(shrine);
  hutItems.push({mesh: shrine, baseScale: 1, active: true});

  const spawnWatchtowerAt = (dir: THREE.Vector3, yaw = 0) => {
    const wt = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 5.2), stoneBlockMat);
    base.position.y = 0.75;
    base.receiveShadow = !isLow;
    const s = new THREE.Mesh(new THREE.BoxGeometry(4.4, 9.6, 4.4), stoneBlockMat);
    s.position.y = 6.0;
    s.castShadow = !isLow;
    s.receiveShadow = !isLow;
    const doorway = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 0.28), darkRecessMat);
    doorway.position.set(0, 1.3, 2.22);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.15, 0.25), darkRecessMat);
    slit.position.set(0, 6.2, 2.22);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.1, 5.1), stoneBlockMat);
    parapet.position.y = 11.2;
    parapet.castShadow = !isLow;
    wt.add(base, s, doorway, slit, parapet);

    [[-2.0, -2.0], [0, -2.0], [2.0, -2.0], [-2.0, 0], [2.0, 0], [-2.0, 2.0], [0, 2.0], [2.0, 2.0]].forEach(([mx, mz]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.95), stoneBlockMat);
      m.position.set(mx, 12.15, mz);
      m.castShadow = !isLow;
      wt.add(m);
    });
    const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 6), woodMat);
    tPole.position.set(0, 13.1, 0);
    const tFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.1), flagMat);
    tFlag.position.set(1.0, 14.1, 0);
    wt.add(tPole, tFlag);

    alignGroupToSphere(wt, dir, PLANET_RADIUS + getSphericalElevation(dir, profile) - 0.35, yaw);
    scene.add(wt);
    hutItems.push({mesh: wt, baseScale: 1, active: true});
  };

  const spawnRuinsAt = (dir: THREE.Vector3) => {
    const rg = new THREE.Group();
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.6, 0.9), stoneBlockMat);
      col.position.set(Math.cos(a) * 4.2, 2.2, Math.sin(a) * 4.2);
      col.castShadow = !isLow;
      rg.add(col);
    }
    alignGroupToSphere(rg, dir, PLANET_RADIUS + getSphericalElevation(dir, profile) - 0.3, 0.5);
    scene.add(rg);
    hutItems.push({mesh: rg, baseScale: 1, active: true});
  };

  // 9. ANTIPODE CONTINENT SETTLEMENT (-Z): Monolith + 2 Cottages + Watchtower!
  const antiDir = new THREE.Vector3(0, 0, -1);
  const antiElev = getSphericalElevation(antiDir, profile);
  const antiGroup = new THREE.Group();
  alignGroupToSphere(antiGroup, antiDir, PLANET_RADIUS + antiElev - 0.3, 0);
  const mono = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 0), stoneBlockMat);
  mono.position.y = 4.5;
  antipodeOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), cyanGlowMat);
  antipodeOrb.position.y = 9.2;
  antiGroup.add(mono, antipodeOrb);
  scene.add(antiGroup);

  spawnCottageAtDir(new THREE.Vector3(-0.022, 0.015, -1).normalize(), 0.7, 1.0);
  spawnCottageAtDir(new THREE.Vector3(0.024, -0.012, -1).normalize(), -1.1, 0.96);

  const antiTowerDir = new THREE.Vector3(0.015, 0.028, -1).normalize();
  const antiTower = new THREE.Group();
  spawnWatchtowerAt(antiTowerDir, 0.2);
  void antiTower;

  // 10. NORTH POLE (+Y), SOUTH POLE (-Y), & 4 DIAGONAL ISLAND SETTLEMENTS!
  // North Pole Outpost (+Y)
  spawnWatchtowerAt(new THREE.Vector3(0, 1, 0), 0.3);
  spawnCottageAtDir(new THREE.Vector3(0.018, 1, 0.012).normalize(), -0.8, 0.95);
  spawnCottageAtDir(new THREE.Vector3(-0.016, 1, 0.014).normalize(), 0.9, 0.92);

  // South Pole Outpost (-Y)
  spawnRuinsAt(new THREE.Vector3(0, -1, 0));
  spawnCottageAtDir(new THREE.Vector3(0.018, -1, -0.01).normalize(), 0.4, 0.96);

  // 4 Diagonal Archipelago Islands
  [
    new THREE.Vector3(0.7, 0.4, 0.58).normalize(),
    new THREE.Vector3(-0.7, 0.4, 0.58).normalize(),
    new THREE.Vector3(0.7, -0.4, -0.58).normalize(),
    new THREE.Vector3(-0.7, -0.4, -0.58).normalize(),
  ].forEach((d, idx) => {
    if (idx % 2 === 0) {
      spawnWatchtowerAt(d, idx);
      spawnCottageAtDir(d.clone().add(new THREE.Vector3(0.015, 0, 0.01)).normalize(), idx + 1, 0.9);
    } else {
      spawnRuinsAt(d);
      spawnCottageAtDir(d.clone().add(new THREE.Vector3(-0.015, 0, 0.01)).normalize(), idx - 0.5, 0.94);
    }
  });

  return {
    padDir,
    padElev,
    hutItems,
    windmillHub,
    flagMesh,
    antipodeOrb,
  };
}
