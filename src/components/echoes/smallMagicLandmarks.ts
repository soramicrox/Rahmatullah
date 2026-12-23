import * as THREE from 'three';

function createGrainTexture(baseHex: string, contrast = 18): THREE.CanvasTexture {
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

  for (let i = 0; i < 1800; i++) {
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

function createWoodGrainTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6B472E';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 64; i++) {
    const y = i * 4;
    ctx.fillStyle = i % 3 === 0 ? '#573822' : '#785136';
    ctx.fillRect(0, y, size, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildSmallMagicLandmarks(
  scene: THREE.Scene,
  getGroundY: (x: number, z: number) => number,
  isLow: boolean,
  disposables: {dispose: () => void}[],
) {
  const stoneTex = createGrainTexture('#969BA3', 22);
  const woodTex = createWoodGrainTexture();
  const plasterTex = createGrainTexture('#F2ECE0', 10);

  const mortarMat = new THREE.MeshStandardMaterial({color: '#6A7078', roughness: 0.96});
  const stoneBlockMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneTex,
    bumpScale: 0.12,
    roughness: 0.92,
  });
  const plasterMat = new THREE.MeshStandardMaterial({map: plasterTex, roughness: 0.88});
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodTex,
    bumpScale: 0.08,
    roughness: 0.9,
  });
  const shingleMat = new THREE.MeshStandardMaterial({color: '#A94635', roughness: 0.86});
  const darkRecessMat = new THREE.MeshStandardMaterial({color: '#191614', roughness: 0.96});
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: '#FDE68A',
    emissive: '#D97706',
    emissiveIntensity: 0.25,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: '#F6F1E6',
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const flagMat = new THREE.MeshStandardMaterial({
    color: '#C82828',
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  disposables.push(
    stoneTex,
    woodTex,
    plasterTex,
    mortarMat,
    stoneBlockMat,
    plasterMat,
    woodMat,
    shingleMat,
    darkRecessMat,
    warmWinMat,
    sailMat,
    flagMat,
  );

  const hutItems: Array<{mesh: THREE.Group; baseScale: number; active: boolean}> = [];
  const dummy = new THREE.Object3D();
  const blockTint = new THREE.Color();
  const stonePalette = ['#9DA3AB', '#8A9099', '#A6A49B', '#7F868D', '#8E9388'];

  // Reusable slightly chamfered/beveled stone block geometry
  const blockGeo = new THREE.BoxGeometry(1, 0.7, 0.55);
  disposables.push(blockGeo);

  // ==========================================================
  // 1. KEEP (~6m x 6m footprint, ~13m height, individual InstancedMesh stone blocks!)
  // ==========================================================
  const keepX = 46;
  const keepZ = -22;
  const keep = new THREE.Group();
  keep.position.set(keepX, getGroundY(keepX, keepZ) - 0.3, keepZ);
  keep.rotation.y = -0.32;

  // Dark recessed mortar inner wall core (creates visible deep joints between outer stone blocks!)
  const keepCore = new THREE.Mesh(new THREE.BoxGeometry(5.15, 12.1, 5.15), mortarMat);
  keepCore.position.y = 6.05;
  keepCore.castShadow = !isLow;
  keepCore.receiveShadow = !isLow;
  keep.add(keepCore);

  // Build ~220 individual irregular stone masonry blocks around all 4 faces & battlements
  const keepBlocks: Array<{p: [number, number, number]; r: number; s: [number, number, number]; c: string}> = [];
  for (let row = 0; row < 15; row++) {
    const y = 0.45 + row * 0.78;
    const isEven = row % 2 === 0;
    for (let side = 0; side < 4; side++) {
      const rotY = (side * Math.PI) / 2;
      for (let col = -2; col <= 2; col++) {
        // Leave recessed arched doorway & slit windows open on front (+Z) face!
        if (side === 0 && row < 4 && Math.abs(col) === 0) continue;
        if (side === 0 && (row === 7 || row === 11) && col === 0) continue;

        const along = col * 1.18 + (isEven ? 0.14 : -0.14);
        const out = 2.74 + ((row * 7 + col * 13) % 3) * 0.03;
        const px = side === 0 ? along : side === 2 ? -along : side === 1 ? out : -out;
        const pz = side === 0 ? out : side === 2 ? -out : side === 1 ? -along : along;
        const w = 1.08 + ((row + col) % 2) * 0.16;
        keepBlocks.push({
          p: [px, y, pz],
          r: rotY,
          s: [w, 0.92, 0.85],
          c: stonePalette[(row * 5 + Math.abs(col) + side) % stonePalette.length],
        });
      }
    }
  }
  // Battlement merlon cap blocks around top parapet
  [-2.5, -0.9, 0.9, 2.5].forEach((m, mi) => {
    [
      [m, 12.6, 2.65, 0],
      [m, 12.6, -2.65, 0],
      [2.65, 12.6, m, Math.PI / 2],
      [-2.65, 12.6, m, Math.PI / 2],
    ].forEach(([bx, by, bz, br], si) => {
      if (mi === 1 || mi === 2) {
        keepBlocks.push({p: [bx, by, bz], r: br, s: [1.1, 1.3, 1.1], c: stonePalette[(mi + si) % 5]});
      } else {
        keepBlocks.push({p: [bx, by, bz], r: br, s: [1.1, 1.3, 1.1], c: stonePalette[(mi + si) % 5]});
      }
    });
  });

  const keepMasonry = new THREE.InstancedMesh(blockGeo, stoneBlockMat, keepBlocks.length);
  keepMasonry.castShadow = !isLow;
  keepMasonry.receiveShadow = false;
  keepBlocks.forEach((b, idx) => {
    dummy.position.set(b.p[0], b.p[1], b.p[2]);
    dummy.rotation.set(0, b.r, ((idx % 3) - 1) * 0.015);
    dummy.scale.set(b.s[0], b.s[1], b.s[2]);
    dummy.updateMatrix();
    keepMasonry.setMatrixAt(idx, dummy.matrix);
    blockTint.set(b.c);
    // Subtle Ground Ambient Occlusion near bottom!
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
  const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.25, 6, 2), flagMat);
  flagMesh.position.set(1.15, 15.0, 0);
  keep.add(flagMesh);

  scene.add(keep);
  hutItems.push({mesh: keep, baseScale: 1, active: true});

  // ==========================================================
  // 2. OLD ABBEY (Weathered Stone Arches & Ruined Modular Columns)
  // ==========================================================
  const abX = -48;
  const abZ = -34;
  const abbey = new THREE.Group();
  abbey.position.set(abX, getGroundY(abX, abZ) - 0.3, abZ);
  abbey.rotation.y = 0.52;

  const abSlab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.55, 8.6), mortarMat);
  abSlab.position.y = 0.27;
  abSlab.receiveShadow = !isLow;
  abbey.add(abSlab);

  const abBlocks: Array<{p: [number, number, number]; r: [number, number, number]; s: [number, number, number]; c: string}> = [];
  // Two standing medieval stone arch pillars + curved voussoir arch stones!
  [-2.1, 2.1].forEach((px) => {
    for (let y = 0; y < 6; y++) {
      abBlocks.push({
        p: [px, 0.8 + y * 0.72, -3.2],
        r: [0, (y % 2) * 0.04, 0],
        s: [1.15, 0.95, 1.35],
        c: stonePalette[(y + 2) % 5],
      });
    }
  });
  // Curved stone arch voussoirs spanning between pillars
  for (let a = 0; a <= 8; a++) {
    const theta = (a / 8) * Math.PI;
    abBlocks.push({
      p: [Math.cos(theta) * 2.1, 4.9 + Math.sin(theta) * 1.9, -3.2],
      r: [0, 0, theta - Math.PI / 2],
      s: [0.85, 1.05, 1.3],
      c: stonePalette[a % 5],
    });
  }
  // Broken side nave pillars & ruined stone walls
  [-4.6, -1.8, 1.8, 4.6].forEach((px, ci) => {
    const hRows = ci % 2 === 0 ? 6 : 4;
    for (let y = 0; y < hRows; y++) {
      abBlocks.push({
        p: [px, 0.8 + y * 0.72, 3.1],
        r: [0, (ci + y) * 0.05, 0],
        s: [1.0, 0.92, 1.2],
        c: stonePalette[(ci + y) % 5],
      });
    }
  });

  const abbeyMasonry = new THREE.InstancedMesh(blockGeo, stoneBlockMat, abBlocks.length);
  abbeyMasonry.castShadow = !isLow;
  abbeyMasonry.receiveShadow = !isLow;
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

  scene.add(abbey);
  hutItems.push({mesh: abbey, baseScale: 1, active: true});

  // ==========================================================
  // 3. WINDMILL (Masonry Stone Base + Timber Body + Lattice Sails)
  // ==========================================================
  const millX = -18;
  const millZ = -48;
  const mill = new THREE.Group();
  mill.position.set(millX, getGroundY(millX, millZ) - 0.3, millZ);
  mill.rotation.y = 0.38;

  const millStoneBase = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.7, 3.2, 10), stoneBlockMat);
  millStoneBase.position.y = 1.6;
  millStoneBase.castShadow = !isLow;
  millStoneBase.receiveShadow = !isLow;
  mill.add(millStoneBase);

  const millBody = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.0, 5.8, 10), woodMat);
  millBody.position.y = 6.1;
  millBody.castShadow = !isLow;
  mill.add(millBody);

  // Projecting wooden ring beams
  [3.4, 8.9].forEach((by, bi) => {
    const beamRing = new THREE.Mesh(new THREE.CylinderGeometry(bi === 0 ? 3.2 : 2.35, bi === 0 ? 3.2 : 2.35, 0.35, 10), woodMat);
    beamRing.position.y = by;
    mill.add(beamRing);
  });

  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(2.95, 2.8, 10), shingleMat);
  millRoof.position.y = 10.4;
  millRoof.castShadow = !isLow;
  mill.add(millRoof);

  const windmillHub = new THREE.Group();
  windmillHub.position.set(0, 7.9, 2.65);
  for (let s = 0; s < 4; s++) {
    const arm = new THREE.Group();
    arm.rotation.z = (s * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.6, 0.22), woodMat);
    spar.position.y = 2.8;
    arm.add(spar);
    // Lattice crossbars on windmill blade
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
  scene.add(mill);
  hutItems.push({mesh: mill, baseScale: 1, active: true});

  // ==========================================================
  // 4. COTTAGE (Visible Timber Beams + Recessed Stone Foundation + Stepped Shingle Roof!)
  // ==========================================================
  const cottageCoords = [
    {x: 16, z: -36, rot: -0.35, s: 1.05},
    {x: 58, z: -4, rot: -1.1, s: 0.94},
    {x: 32, z: -42, rot: 0.65, s: 0.98},
    {x: -6, z: -42, rot: -0.5, s: 0.92},
  ];

  // Wooden Lake Pier extending out onto the Lake (-22, -6)
  const pier = new THREE.Group();
  pier.position.set(-21, -1.55, -6);
  pier.rotation.y = 0.2;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.25, 2.6), woodMat);
  deck.castShadow = !isLow;
  deck.receiveShadow = !isLow;
  pier.add(deck);
  [-3.5, 0, 3.5].forEach((px) => {
    [-1.05, 1.05].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 6), woodMat);
      post.position.set(px, -0.8, pz);
      pier.add(post);
    });
  });
  scene.add(pier);
  hutItems.push({mesh: pier, baseScale: 1, active: true});
  const shingleRowGeo = new THREE.BoxGeometry(3.6, 0.14, 5.5);
  disposables.push(shingleRowGeo);

  cottageCoords.forEach((cfg) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(cfg.x, getGroundY(cfg.x, cfg.z) - 0.25, cfg.z);
    cGroup.rotation.y = cfg.rot;
    cGroup.scale.setScalar(cfg.s);

    const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.85, 4.9), stoneBlockMat);
    foundation.position.y = 0.42;
    foundation.receiveShadow = !isLow;
    cGroup.add(foundation);

    const walls = new THREE.Mesh(new THREE.BoxGeometry(5.3, 3.2, 4.3), plasterMat);
    walls.position.y = 2.4;
    walls.castShadow = !isLow;
    walls.receiveShadow = !isLow;
    cGroup.add(walls);

    // Physical projecting 3D timber corner posts & wall beams
    [
      [-2.68, -2.18],
      [2.68, -2.18],
      [-2.68, 2.18],
      [2.68, 2.18],
    ].forEach(([tx, tz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.3, 0.24), woodMat);
      post.position.set(tx, 2.45, tz);
      post.castShadow = !isLow;
      cGroup.add(post);
    });
    const topBeamF = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.24, 0.24), woodMat);
    topBeamF.position.set(0, 3.95, 2.18);
    const topBeamB = topBeamF.clone();
    topBeamB.position.z = -2.18;
    cGroup.add(topBeamF, topBeamB);

    // Recessed door & framed windows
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

    // Stepped Overlapping Roof Shingle Slopes (visible roof thickness & shadow lines!)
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
    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 5.6), woodMat);
    ridgeBeam.position.y = 5.95;
    cGroup.add(ridgeBeam);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.6, 0.85), stoneBlockMat);
    chimney.position.set(1.5, 5.4, -0.9);
    chimney.castShadow = !isLow;
    cGroup.add(chimney);

    scene.add(cGroup);
    hutItems.push({mesh: cGroup, baseScale: cfg.s, active: true});
  });

  return {hutItems, windmillHub, flagMesh};
}
