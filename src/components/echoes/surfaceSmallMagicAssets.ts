import * as THREE from 'three';
import {createGlowSpriteTexture} from './surfaceAtmosphere';
import {createNormalFromCanvas} from './surfaceProceduralPbr';

export function createLeafClusterTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Richer painterly leaf clusters with subtle dark-core AO & crisp pointed silhouettes
  const shades = ['#A3E635', '#84CC16', '#65A30D', '#4D7C0F', '#BEF264'];
  for (let i = 0; i < 64; i++) {
    const ang = i * 2.39996;
    const dist = Math.sqrt(i / 64) * 94;
    const lx = 128 + Math.cos(ang) * dist;
    const ly = 128 + Math.sin(ang) * dist;
    const rot = ang + (i % 3) * 0.5;
    const rx = 18 + (i % 5) * 3;
    const ry = 10 + (i % 3) * 2;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = dist < 34 ? '#3F6212' : shades[i % shades.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Crisp central leaf highlight vein
    ctx.fillStyle = 'rgba(255,255,220,0.2)';
    ctx.beginPath();
    ctx.ellipse(rx * 0.15, -ry * 0.15, rx * 0.55, ry * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneWallPbr() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#525964';
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      const shade = 148 + ((row * 19 + col * 37) % 42);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.fillRect(x + 3, y + 3, 58, 26);
      // Subtle top bevel highlight
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x + 4, y + 4, 56, 4);
      // Bottom contact shadow inside stone block
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 4, y + 24, 56, 4);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);
  const normalMap = createNormalFromCanvas(c, 3.0, 2, 4);
  return {map, normalMap};
}

function createTimberWallPbr() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F3ECE0';
  ctx.fillRect(0, 0, size, size);

  // Subtle stucco grain on plaster panels
  for (let i = 0; i < 420; i++) {
    const x = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * size;
    const y = (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1 * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120,100,80,0.06)' : 'rgba(255,255,255,0.1)';
    ctx.fillRect(x, y, 6, 4);
  }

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

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = createNormalFromCanvas(c, 2.2, 1, 1);
  return {map, normalMap};
}

function createRoofTilePbr() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9E3728';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 22) {
    ctx.fillStyle = y % 44 === 0 ? '#8E3023' : '#C95644';
    ctx.fillRect(0, y, size, 18);
    ctx.fillStyle = 'rgba(255,215,190,0.15)';
    ctx.fillRect(0, y + 1, size, 3);
    for (let x = ((y / 22) % 2) * 16; x < size; x += 32) {
      ctx.fillStyle = 'rgba(40,12,8,0.28)';
      ctx.fillRect(x, y, 2, 18);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  const normalMap = createNormalFromCanvas(c, 2.6, 3, 3);
  return {map, normalMap};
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
  const stonePbr = createStoneWallPbr();
  const timberPbr = createTimberWallPbr();
  const roofPbr = createRoofTilePbr();
  const warmGlowTex = createGlowSpriteTexture(
    'rgba(255,244,196,0.92)',
    'rgba(251,191,36,0.48)',
    'rgba(245,158,11,0.0)',
  );

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stonePbr.map,
    normalMap: stonePbr.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.88,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: timberPbr.map,
    normalMap: timberPbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.84,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: roofPbr.map,
    normalMap: roofPbr.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.8,
  });
  const woodMat = new THREE.MeshStandardMaterial({color: '#5C3D28', roughness: 0.9});
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#F59E0B',
    emissiveIntensity: 1.15,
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
  const glowSpriteMat = new THREE.SpriteMaterial({
    map: warmGlowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.52,
  });
  const groundGlowMat = new THREE.MeshBasicMaterial({
    map: warmGlowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.28,
  });
  const gableRoofGeo = createGableRoofGeometry(6.2, 2.7, 5.2);
  const groundGlowGeo = new THREE.PlaneGeometry(5.8, 5.8);
  groundGlowGeo.rotateX(-Math.PI / 2);

  disposables.push(
    stonePbr.map,
    stonePbr.normalMap,
    timberPbr.map,
    timberPbr.normalMap,
    roofPbr.map,
    roofPbr.normalMap,
    warmGlowTex,
    stoneMat,
    timberMat,
    roofMat,
    woodMat,
    windowMat,
    darkDoorMat,
    sailMat,
    flagMat,
    glowSpriteMat,
    groundGlowMat,
    gableRoofGeo,
    groundGlowGeo,
  );

  const hutItems: Array<{mesh: THREE.Group; baseScale: number; active: boolean}> = [];

  // 1. Square Stone Castle Watchtower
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

  const tDoor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, 0.25), darkDoorMat);
  tDoor.position.set(0, 1.5, 2.85);
  tower.add(tDoor);

  [5.5, 9.5].forEach((wy) => {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.2), darkDoorMat);
    slit.position.set(0, wy, 2.82);
    tower.add(slit);
  });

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

  // 3. Half-Timbered Cottages with PBR normals + warm window glow & baked ground bounce!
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
      // Cheap baked window glow halo (zero PointLight cost!)
      const halo = new THREE.Sprite(glowSpriteMat);
      halo.position.set(wx, 2.55, 2.42);
      halo.scale.set(2.2, 2.2, 1);
      cGroup.add(halo);
    });

    const groundGlow = new THREE.Mesh(groundGlowGeo, groundGlowMat);
    groundGlow.position.set(0, 0.26, 3.8);
    cGroup.add(groundGlow);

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
