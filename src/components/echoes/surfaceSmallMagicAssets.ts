import * as THREE from 'three';

export function createLeafClusterTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Draw 55 crisp pointed oval leaves instead of big paper circles!
  const shades = ['#A3E635', '#84CC16', '#65A30D', '#4D7C0F', '#BEF264'];
  for (let i = 0; i < 55; i++) {
    const ang = i * 2.39996;
    const dist = Math.sqrt(i / 55) * 92;
    const lx = 128 + Math.cos(ang) * dist;
    const ly = 128 + Math.sin(ang) * dist;
    const rot = ang + (i % 3) * 0.5;
    const rx = 18 + (i % 5) * 3;
    const ry = 10 + (i % 3) * 2;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = shades[i % shades.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneWallTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6B7280';
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      const shade = 148 + ((row * 19 + col * 37) % 42);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.fillRect(x + 3, y + 3, 58, 26);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

function createTimberWallTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F5F0E6';
  ctx.fillRect(0, 0, size, size);

  // Crisp timber beams + diagonal braces
  ctx.fillStyle = '#5B3E2B';
  ctx.fillRect(0, 0, size, 18);
  ctx.fillRect(0, 124, size, 16);
  ctx.fillRect(0, 238, size, 18);
  ctx.fillRect(0, 0, 18, size);
  ctx.fillRect(238, 0, 18, size);
  ctx.fillRect(122, 0, 14, size);

  ctx.strokeStyle = '#5B3E2B';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(12, 130);
  ctx.lineTo(128, 12);
  ctx.moveTo(244, 130);
  ctx.lineTo(128, 12);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoofTileTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#B84A39';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 22) {
    ctx.fillStyle = y % 44 === 0 ? '#963527' : '#C95644';
    ctx.fillRect(0, y, size, 18);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createGableRoofGeometry(width: number, height: number, length: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -length / 2);
  return geo;
}

export function buildSmallMagicSettlement(
  scene: THREE.Scene,
  getGroundY: (x: number, z: number) => number,
  isLow: boolean,
  disposables: {dispose: () => void}[],
) {
  const stoneTex = createStoneWallTexture();
  const timberTex = createTimberWallTexture();
  const roofTex = createRoofTileTexture();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneTex,
    bumpScale: 0.18,
    roughness: 0.9,
  });
  const timberMat = new THREE.MeshStandardMaterial({map: timberTex, roughness: 0.85});
  const roofMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    bumpMap: roofTex,
    bumpScale: 0.12,
    roughness: 0.82,
  });
  const woodMat = new THREE.MeshStandardMaterial({color: '#5C3D28', roughness: 0.9});
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#FDE68A',
    emissive: '#F59E0B',
    emissiveIntensity: 0.35,
  });
  const darkDoorMat = new THREE.MeshStandardMaterial({color: '#2E1E14', roughness: 0.95});
  const sailMat = new THREE.MeshStandardMaterial({
    color: '#F8F4EA',
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const flagMat = new THREE.MeshStandardMaterial({
    color: '#DC2626',
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const gableRoofGeo = createGableRoofGeometry(6.2, 2.7, 5.2);

  disposables.push(
    stoneTex,
    timberTex,
    roofTex,
    stoneMat,
    timberMat,
    roofMat,
    woodMat,
    windowMat,
    darkDoorMat,
    sailMat,
    flagMat,
    gableRoofGeo,
  );

  const hutItems: Array<{mesh: THREE.Group; baseScale: number; active: boolean}> = [];

  // 1. Square Stone Castle Watchtower (Small Magic style!)
  const towerX = 48;
  const towerZ = -26;
  const tower = new THREE.Group();
  tower.position.set(towerX, getGroundY(towerX, towerZ) - 0.3, towerZ);
  tower.rotation.y = -0.35;

  const tBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.8, 6.8), stoneMat);
  tBase.position.y = 0.9;
  tBase.castShadow = !isLow;
  tBase.receiveShadow = !isLow;
  tower.add(tBase);

  const tBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 12.2, 5.6), stoneMat);
  tBody.position.y = 7.0;
  tBody.castShadow = !isLow;
  tBody.receiveShadow = !isLow;
  tower.add(tBody);

  // Stone doorway + arrow-slit windows
  const tDoor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, 0.25), darkDoorMat);
  tDoor.position.set(0, 1.5, 2.85);
  tower.add(tDoor);

  [5.5, 9.5].forEach((wy) => {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.2), darkDoorMat);
    slit.position.set(0, wy, 2.82);
    tower.add(slit);
  });

  // Overhanging crenellated parapet crown
  const tCrown = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.5, 6.6), stoneMat);
  tCrown.position.y = 13.6;
  tCrown.castShadow = !isLow;
  tower.add(tCrown);

  const merlonCoords = [
    [-2.7, -2.7], [0, -2.7], [2.7, -2.7],
    [-2.7, 0], [2.7, 0],
    [-2.7, 2.7], [0, 2.7], [2.7, 2.7],
  ];
  merlonCoords.forEach(([mx, mz]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 1.15), stoneMat);
    m.position.set(mx, 14.9, mz);
    m.castShadow = !isLow;
    tower.add(m);
  });

  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 6), woodMat);
  flagPole.position.set(0, 16.4, 0);
  tower.add(flagPole);

  const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.35, 6, 2), flagMat);
  flagMesh.position.set(1.25, 17.8, 0);
  tower.add(flagMesh);

  scene.add(tower);
  hutItems.push({mesh: tower, baseScale: 1, active: true});

  // 2. Wooden Windmill with Rotating Sails
  const millX = -32;
  const millZ = -48;
  const mill = new THREE.Group();
  mill.position.set(millX, getGroundY(millX, millZ) - 0.3, millZ);
  mill.rotation.y = 0.45;

  const millBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.3, 8.5, 8), woodMat);
  millBase.position.y = 4.25;
  millBase.castShadow = !isLow;
  millBase.receiveShadow = !isLow;
  mill.add(millBase);

  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 2.8, 8), roofMat);
  millRoof.position.y = 9.9;
  millRoof.castShadow = !isLow;
  mill.add(millRoof);

  const windmillHub = new THREE.Group();
  windmillHub.position.set(0, 7.6, 2.75);
  for (let s = 0; s < 4; s++) {
    const arm = new THREE.Group();
    arm.rotation.z = (s * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.2, 0.2), woodMat);
    spar.position.y = 2.6;
    arm.add(spar);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 4.1), sailMat);
    sail.position.set(0.75, 2.9, 0.06);
    sail.rotation.y = 0.12;
    sail.castShadow = !isLow;
    arm.add(sail);
    windmillHub.add(arm);
  }
  mill.add(windmillHub);
  scene.add(mill);
  hutItems.push({mesh: mill, baseScale: 1, active: true});

  // 3. Proper Half-Timbered Cottages with Overhanging Triangular Gable Roofs!
  const cottageCoords = [
    {x: 34, z: -12, rot: -0.65, s: 1.0},
    {x: 56, z: -4, rot: -1.1, s: 0.92},
    {x: 68, z: 16, rot: 2.3, s: 1.05},
    {x: 42, z: 24, rot: 0.85, s: 0.88},
  ];
  cottageCoords.forEach((cfg) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(cfg.x, getGroundY(cfg.x, cfg.z) - 0.2, cfg.z);
    cGroup.rotation.y = cfg.rot;
    cGroup.scale.setScalar(cfg.s);

    const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.7, 4.7), stoneMat);
    foundation.position.y = 0.35;
    foundation.receiveShadow = !isLow;
    cGroup.add(foundation);

    const walls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 4.3), timberMat);
    walls.position.y = 2.25;
    walls.castShadow = !isLow;
    walls.receiveShadow = !isLow;
    cGroup.add(walls);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.2), darkDoorMat);
    door.position.set(0, 1.65, 2.16);
    cGroup.add(door);

    [-1.4, 1.4].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.2), windowMat);
      win.position.set(wx, 2.55, 2.16);
      cGroup.add(win);
    });

    const roof = new THREE.Mesh(gableRoofGeo, roofMat);
    roof.position.y = 3.82;
    roof.castShadow = !isLow;
    cGroup.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.4, 0.75), stoneMat);
    chimney.position.set(1.4, 5.1, -0.8);
    chimney.castShadow = !isLow;
    cGroup.add(chimney);

    scene.add(cGroup);
    hutItems.push({mesh: cGroup, baseScale: cfg.s, active: true});
  });

  return {hutItems, windmillHub, flagMesh};
}
