import * as THREE from 'three';
import {buildSmallMagicLandmarks} from './smallMagicLandmarks';
import {
  createAlphaLeafCanopyMaterial,
  createMidGrassMaterial,
  createSurfaceSkyMaterial,
  createSurfaceWaterMaterial,
  createWindGrassMaterial,
} from './surfaceShaders';
import type {SurfaceProfile} from './surfaceWorldData';
import {
  createAtmosphereMaterial,
  createRealisticCloudMaterial,
  createRealisticEarthMaterial,
} from './voidProceduralAssets';

export function getTerrainHeight(x: number, z: number, profile: SurfaceProfile): number {
  const distOrigin = Math.hypot(x, z);

  if (profile.bodyId === 'elysia-prime') {
    const padFlatten = THREE.MathUtils.smoothstep(distOrigin, 22, 65);
    const distantMountains = THREE.MathUtils.smoothstep(distOrigin, 150, 360) * 32;

    const rollingHills =
      (Math.sin(x * 0.015) * Math.cos(z * 0.014) * 11 +
        Math.sin(x * 0.038 + 1.1) * Math.sin(z * 0.032 + 0.6) * 3.8) *
      padFlatten;

    const mountainNoise =
      (0.6 + 0.4 * Math.sin(x * 0.024 + z * 0.018)) * distantMountains;

    const lx = x + 44;
    const lz = z + 6;
    const lakeAngle = Math.atan2(lz, lx);
    const organicRadius = 26 + Math.sin(lakeAngle * 3 + 0.5) * 4.5 + Math.cos(lakeAngle * 2) * 3.2;
    const lakeDist = Math.hypot(lx * 0.85, lz * 1.15);
    const lakeBowl = 1 - THREE.MathUtils.smoothstep(lakeDist, organicRadius * 0.55, organicRadius);

    const baseHeight = Math.max(-1.1, rollingHills + 1.4) + mountainNoise;
    return baseHeight * (1 - lakeBowl) + -6.2 * lakeBowl;
  }

  const padFlatten = THREE.MathUtils.smoothstep(distOrigin, 28, 72);
  const mountainBoost = 1 + THREE.MathUtils.smoothstep(distOrigin, 120, 320) * 0.85;
  const h1 =
    Math.sin(x * 0.018) * Math.cos(z * 0.018) * profile.hillHeight * mountainBoost +
    Math.sin(x * 0.048 + 1.3) * Math.sin(z * 0.042 + 0.7) * (profile.hillHeight * 0.32);

  let craters = 0;
  if (profile.craterStrength > 0) {
    const c1 = Math.max(0, 1 - Math.hypot(x - 75, z + 65) / 40);
    const c2 = Math.max(0, 1 - Math.hypot(x + 95, z - 80) / 52);
    const c3 = Math.max(0, 1 - Math.hypot(x - 130, z - 110) / 34);
    craters -=
      (Math.sin(c1 * Math.PI) + Math.sin(c2 * Math.PI) + Math.sin(c3 * Math.PI)) *
      profile.craterStrength;
  }
  return (h1 + craters) * padFlatten;
}

function getDirtPathMask(x: number, z: number): number {
  const wobble = Math.sin(z * 0.14) * 1.4 + Math.cos(x * 0.16) * 1.1;
  const curveX1 = (z + 18) * -0.45 + Math.sin(z * 0.06) * 7.0 + wobble * 0.4;
  const d1 = Math.abs(x - curveX1);
  const p1 = z > -50 && z < 38 ? 1 - THREE.MathUtils.smoothstep(d1, 1.9, 3.8) : 0;

  const curveZ2 = -20 + Math.sin(x * 0.065) * 5.0 + wobble * 0.4;
  const d2 = Math.abs(z - curveZ2);
  const p2 = x > -22 && x < 48 ? 1 - THREE.MathUtils.smoothstep(d2, 1.8, 3.6) : 0;

  return Math.max(p1, p2);
}

// Rich Painted Meadow Ground Detail Texture (eliminates smooth plastic hills from the air!)
function createNaturalGroundTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EFEFEF';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const x = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * size;
    const y = (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1 * size;
    const r = 14 + (i % 34);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(40,65,25,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted grass-stroke micro-tufts baked right into ground texture
  for (let i = 0; i < 2600; i++) {
    const x = (((Math.sin(i * 45.164) * 19384.23) % 1) + 1) % 1 * size;
    const y = (((Math.sin(i * 91.713) * 28471.61) % 1) + 1) % 1 * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,235,0.13)' : 'rgba(30,60,20,0.14)';
    ctx.fillRect(x, y, 2, 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(38, 38);
  return tex;
}

function createLeafClusterTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const shades = ['#E4F9BE', '#C9F08A', '#F1FCD9', '#B3E36B', '#FFFFFF'];
  for (let i = 0; i < 62; i++) {
    const ang = i * 2.39996;
    const dist = Math.sqrt(i / 62) * 90;
    const lx = 128 + Math.cos(ang) * dist;
    const ly = 128 + Math.sin(ang) * dist;
    const rx = 18 + (i % 5) * 3;
    const ry = 10 + (i % 3) * 2;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang + (i % 3) * 0.5);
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

function createBranchingTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const main = new THREE.CylinderGeometry(0.24, 0.54, 3.8, 7).toNonIndexed();
  main.translate(0, 1.85, 0);
  parts.push(main);

  const b1 = new THREE.CylinderGeometry(0.11, 0.22, 1.9, 6).toNonIndexed();
  b1.rotateZ(-0.62);
  b1.translate(0.58, 3.25, 0.15);
  parts.push(b1);

  const b2 = new THREE.CylinderGeometry(0.1, 0.2, 1.75, 6).toNonIndexed();
  b2.rotateZ(0.55);
  b2.rotateY(0.7);
  b2.translate(-0.52, 3.05, -0.3);
  parts.push(b2);

  let totalVerts = 0;
  for (const p of parts) totalVerts += p.attributes.position.count;
  const posArr = new Float32Array(totalVerts * 3);
  const normArr = new Float32Array(totalVerts * 3);

  let offset = 0;
  for (const p of parts) {
    posArr.set(p.attributes.position.array as Float32Array, offset * 3);
    normArr.set(p.attributes.normal.array as Float32Array, offset * 3);
    offset += p.attributes.position.count;
    p.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  return merged;
}

// Ultra-light 3-blade Near Grass Clump (3 tris per clump -> 35,000 clumps = ~105k blades!)
function createNearGrassClumpGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const angles = [0, 1.05, 2.1];
  for (let idx = 0; idx < angles.length; idx++) {
    const a = angles[idx];
    const c = Math.cos(a);
    const s = Math.sin(a);
    const ox = (idx - 1) * 0.15;
    const oz = ((idx % 2) - 0.5) * 0.14;
    const w = 0.135;
    const h = 0.5 + (idx % 3) * 0.14;
    const lean = 0.15;
    positions.push(
      ox - w * c, 0, oz - w * s,
      ox + w * c, 0, oz + w * s,
      ox + lean * s, h, oz + lean * c,
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

// Wide Mid-Range Grass Turf Clump (visible up to 95m from the air!)
function createMidGrassClumpGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  [0, Math.PI / 2].forEach((a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const w = 0.34;
    const h = 0.65;
    positions.push(-w * c, 0, -w * s, w * c, 0, w * s, 0, h, 0);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createErodedRockGeometry(): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 0.85 + 0.26 * Math.sin(x * 3.1 + y * 2.7 + z * 3.9);
    pos.setXYZ(i, x * n, y * n * (y < 0 ? 0.72 : 1.0), z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPetalFlowerGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const px = -s;
    const pz = c;
    positions.push(
      0, 0.28, 0,
      c * 0.16 + px * 0.07, 0.34, s * 0.16 + pz * 0.07,
      c * 0.16 - px * 0.07, 0.34, s * 0.16 - pz * 0.07,
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildSurfaceEnvironment(
  scene: THREE.Scene,
  profile: SurfaceProfile,
  bodyId: string,
  quality: 'low' | 'medium' | 'high',
  sunDir: THREE.Vector3,
) {
  const disposables: {dispose: () => void}[] = [];
  const texLoader = new THREE.TextureLoader();
  const isLow = quality === 'low';
  const isHigh = quality === 'high';

  let skyMat: THREE.ShaderMaterial | null = null;
  let waterMat: THREE.ShaderMaterial | null = null;
  let grassMat: THREE.ShaderMaterial | null = null;
  let midGrassMat: THREE.ShaderMaterial | null = null;
  let canopyMat: THREE.ShaderMaterial | null = null;
  let placeGrassAroundRef: ((px: number, pz: number) => void) | null = null;
  let treeDataRef: {
    trunks: THREE.InstancedMesh;
    crowns: THREE.InstancedMesh;
    items: Array<{pos: THREE.Vector3; scale: number; yaw: number; active: boolean}>;
  } | null = null;

  const fogHex = bodyId === 'elysia-prime' ? '#BCE4FA' : profile.fogColor;

  if (!profile.hasStars) {
    const zenithHex = bodyId === 'elysia-prime' ? '#4B96E8' : profile.skyColor;
    skyMat = createSurfaceSkyMaterial(zenithHex, fogHex, sunDir, bodyId === 'elysia-prime' || bodyId === 'venus');
    const skyGeo = new THREE.SphereGeometry(1650, 32, 20);
    scene.add(new THREE.Mesh(skyGeo, skyMat));
    disposables.push(skyGeo, skyMat);
  } else {
    const starPos = new Float32Array(1400 * 3);
    for (let i = 0; i < 1400; i++) {
      const r = 950 + Math.random() * 500;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random());
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 10;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const sMat = new THREE.PointsMaterial({color: '#E2E8F0', size: 2.2});
    scene.add(new THREE.Points(sGeo, sMat));
    disposables.push(sGeo, sMat);
  }

  if (profile.showEarthInSky) {
    const dayTex = texLoader.load('/textures/earth_day.jpg');
    dayTex.colorSpace = THREE.SRGBColorSpace;
    const specTex = texLoader.load('/textures/earth_specular.jpg');
    const cloudTex = texLoader.load('/textures/earth_clouds.png');
    const nightTex = texLoader.load('/textures/earth_night.jpg');
    nightTex.colorSpace = THREE.SRGBColorSpace;
    disposables.push(dayTex, specTex, cloudTex, nightTex);

    const earthSky = new THREE.Group();
    earthSky.position.set(160, 210, -520);
    earthSky.rotation.y = -1.9;
    scene.add(earthSky);

    const eGeo = new THREE.SphereGeometry(85, 48, 48);
    const eMat = createRealisticEarthMaterial(dayTex, nightTex, specTex, cloudTex, sunDir);
    earthSky.add(new THREE.Mesh(eGeo, eMat));
    const cGeo = new THREE.SphereGeometry(86, 40, 40);
    const cMat = createRealisticCloudMaterial(cloudTex, sunDir);
    earthSky.add(new THREE.Mesh(cGeo, cMat));
    const aGeo = new THREE.SphereGeometry(90, 40, 40);
    const aMat = createAtmosphereMaterial(sunDir);
    earthSky.add(new THREE.Mesh(aGeo, aMat));
    disposables.push(eGeo, eMat, cGeo, cMat, aGeo, aMat);
  }

  const terrainSize = 1100;
  const segs = isLow ? 72 : 128;
  const tGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  tGeo.rotateX(-Math.PI / 2);

  const posAttr = tGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const lowCol = new THREE.Color(profile.lowColor);
  const midCol = new THREE.Color(bodyId === 'elysia-prime' ? '#6CC43B' : profile.midColor);
  const peakCol = new THREE.Color(profile.peakColor);
  const dirtCol = new THREE.Color('#B98E5C');
  const mountainCol = new THREE.Color('#6E7B8B');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z, profile);
    posAttr.setY(i, y);

    if (bodyId === 'elysia-prime') {
      if (y < -1.5) tmpColor.copy(lowCol);
      else if (y < 14) tmpColor.copy(lowCol).lerp(midCol, Math.min(1, (y + 1.5) / 2.0));
      else tmpColor.copy(midCol).lerp(mountainCol, Math.min(1, (y - 14) / 22));

      if (y > -1.3) {
        const pathW = getDirtPathMask(x, z);
        if (pathW > 0.01) tmpColor.lerp(dirtCol, pathW * 0.92);
      }
    } else {
      if (y < -2.4) tmpColor.copy(lowCol);
      else if (y < 11) tmpColor.copy(lowCol).lerp(midCol, Math.min(1, (y + 2.4) / 2.4));
      else tmpColor.copy(midCol).lerp(peakCol, Math.min(1, (y - 11) / 11));
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();

  const groundTex = createNaturalGroundTexture();
  const tMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    bumpMap: groundTex,
    bumpScale: 0.35,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.01,
  });
  const terrainMesh = new THREE.Mesh(tGeo, tMat);
  terrainMesh.receiveShadow = !isLow;
  scene.add(terrainMesh);
  disposables.push(groundTex, tGeo, tMat);

  const effectiveWaterLevel = bodyId === 'elysia-prime' ? -2.2 : profile.waterLevel;
  if (effectiveWaterLevel !== undefined && profile.waterColor) {
    const waterGeo = new THREE.PlaneGeometry(terrainSize, terrainSize);
    waterGeo.rotateX(-Math.PI / 2);
    if (profile.isLava) {
      const lavaMat = new THREE.MeshBasicMaterial({color: '#FF5A1F'});
      const lavaMesh = new THREE.Mesh(waterGeo, lavaMat);
      lavaMesh.position.y = effectiveWaterLevel;
      scene.add(lavaMesh);
      disposables.push(waterGeo, lavaMat);
    } else {
      waterMat = createSurfaceWaterMaterial(profile.waterColor, fogHex, profile.fogDensity, sunDir);
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.position.y = effectiveWaterLevel;
      scene.add(waterMesh);
      disposables.push(waterGeo, waterMat);
    }
  }

  if (profile.hasCrystals) {
    const crysGeo = new THREE.ConeGeometry(0.95, 7.5, 5);
    crysGeo.translate(0, 3.5, 0);
    const crysMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#A855F7',
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.65,
    });
    const crysMesh = new THREE.InstancedMesh(crysGeo, crysMat, 85);
    const cdummy = new THREE.Object3D();
    for (let i = 0; i < 85; i++) {
      const ang = i * 2.39996;
      const dist = 24 + ((i * 23) % 240);
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      const cy = getTerrainHeight(cx, cz, profile);
      const sc = 0.6 + (i % 5) * 0.35;
      cdummy.position.set(cx, cy - 0.3, cz);
      cdummy.rotation.set(((i % 3) - 1) * 0.18, i, ((i % 4) - 1.5) * 0.15);
      cdummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.35), sc);
      cdummy.updateMatrix();
      crysMesh.setMatrixAt(i, cdummy.matrix);
    }
    crysMesh.instanceMatrix.needsUpdate = true;
    scene.add(crysMesh);
    disposables.push(crysGeo, crysMat);
  }

  const rockGeo = createErodedRockGeometry();
  const rockMat = new THREE.MeshStandardMaterial({color: profile.rockColor, roughness: 0.95});
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 120);
  rocks.frustumCulled = false;
  rocks.castShadow = !isLow;
  rocks.receiveShadow = !isLow;
  const rockItems: Array<{pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; active: boolean}> = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 120; i++) {
    const ang = (i / 120) * Math.PI * 2 + (i % 7);
    const dist = 42 + ((i * 41) % 310);
    const rx = Math.cos(ang) * dist;
    const rz = Math.sin(ang) * dist;
    const s = 0.7 + ((i * 13) % 24) * 0.14;
    const rPos = new THREE.Vector3(rx, getTerrainHeight(rx, rz, profile) + s * 0.22, rz);
    const rRot = new THREE.Euler(i, i * 0.7, 0);
    const rScale = new THREE.Vector3(s * 1.25, s * 0.72, s);
    rockItems.push({pos: rPos, rot: rRot, scale: rScale, active: true});
    dummy.position.copy(rPos);
    dummy.rotation.copy(rRot);
    dummy.scale.copy(rScale);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  scene.add(rocks);
  disposables.push(rockGeo, rockMat);

  // 240 Grove-Clustered Trees + 2-Tier 105k-Blade Grass System (Visible up to 95m!) + 3-Color Flowers
  if (profile.hasTrees) {
    const trunkGeo = createBranchingTrunkGeometry();
    const trunkMat = new THREE.MeshStandardMaterial({color: '#6B4832', roughness: 0.94});
    const leafTex = createLeafClusterTexture();
    const crownGeo = new THREE.PlaneGeometry(2.55, 2.55);
    canopyMat = createAlphaLeafCanopyMaterial(leafTex, sunDir, fogHex, profile.fogDensity);

    const treeCount = 220;
    const leavesPerTree = 20;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, canopyMat, treeCount * leavesPerTree);
    trunks.frustumCulled = false;
    crowns.frustumCulled = false;
    trunks.castShadow = !isLow;
    crowns.castShadow = !isLow;

    const treeItems: Array<{pos: THREE.Vector3; scale: number; yaw: number; active: boolean}> = [];
    const landmarkAvoid = [
      {x: 46, z: -22, r: 13},
      {x: -48, z: -34, r: 15},
      {x: -18, z: -48, r: 13},
      {x: 16, z: -36, r: 10},
      {x: 58, z: -4, r: 10},
      {x: 32, z: -42, r: 10},
      {x: -6, z: -42, r: 10},
      {x: 0, z: -24, r: 18},
    ];

    // Forest grove centers around the valley so flying overhead looks lush & alive!
    const groves = [
      {x: 82, z: -65}, {x: -85, z: -80}, {x: 110, z: 45}, {x: -105, z: 50},
      {x: 20, z: -115}, {x: -55, z: 95}, {x: 65, z: 95}, {x: 135, z: -20},
      {x: -135, z: -10}, {x: 0, z: 120}, {x: -120, z: -125}, {x: 120, z: -120},
    ];

    let placed = 0;
    for (let i = 0; i < 650 && placed < treeCount; i++) {
      let tx: number;
      let tz: number;
      if (i % 3 !== 0) {
        const g = groves[i % groves.length];
        const ga = i * 1.97;
        const gr = 6 + ((i * 11) % 36);
        tx = g.x + Math.cos(ga) * gr;
        tz = g.z + Math.sin(ga) * gr;
      } else {
        const ang = i * 2.39996;
        const dist = 28 + ((i * 21) % 240);
        tx = Math.cos(ang) * dist;
        tz = Math.sin(ang) * dist;
      }

      const ty = getTerrainHeight(tx, tz, profile);
      if (ty < -1.0 || ty > 18 || getDirtPathMask(tx, tz) > 0.15) continue;
      if (landmarkAvoid.some((l) => Math.hypot(tx - l.x, tz - l.z) < l.r)) continue;

      const sc = 0.75 + (i % 8) * 0.14;
      const yaw = i * 0.9;
      dummy.position.set(tx, ty, tz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      treeItems.push({pos: new THREE.Vector3(tx, ty, tz), scale: sc, yaw, active: true});

      for (let b = 0; b < leavesPerTree; b++) {
        const phi = Math.acos(1 - (2 * (b + 0.5)) / leavesPerTree);
        const theta = Math.PI * (1 + Math.sqrt(5)) * b + yaw;
        const rad = b < 6 ? 0.65 : 1.55 + (b % 3) * 0.25;
        dummy.position.set(
          tx + Math.sin(phi) * Math.cos(theta) * rad * sc,
          ty + (4.35 + Math.cos(phi) * 1.15) * sc,
          tz + Math.sin(phi) * Math.sin(theta) * rad * sc,
        );
        dummy.rotation.set((b % 3 - 1) * 0.45, theta, (b % 2 - 0.5) * 0.4);
        dummy.scale.setScalar(sc * (0.85 + (b % 3) * 0.16));
        dummy.updateMatrix();
        crowns.setMatrixAt(placed * leavesPerTree + b, dummy.matrix);
      }
      placed++;
    }
    trunks.count = placed;
    crowns.count = placed * leavesPerTree;
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    scene.add(trunks, crowns);
    treeDataRef = {trunks, crowns, items: treeItems};
    disposables.push(trunkGeo, trunkMat, leafTex, crownGeo, canopyMat);

    // TIER 1: 35,000 Ultra-Dense Near Grass Clumps (~105,000 blades inside 36m radius!)
    const nearCount = isHigh ? 35000 : isLow ? 6000 : 18000;
    const nearGeo = createNearGrassClumpGeometry();
    grassMat = createWindGrassMaterial(fogHex, profile.fogDensity, sunDir);
    const nearGrassMesh = new THREE.InstancedMesh(nearGeo, grassMat, nearCount);
    nearGrassMesh.frustumCulled = false;

    const nearSeeds = Array.from({length: nearCount}, (_, i) => ({
      lx: (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * 72 - 36,
      lz: (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1 * 72 - 36,
      rot: (i * 1.73) % (Math.PI * 2),
      scale: 0.65 + (i % 6) * 0.14,
    }));

    // TIER 2: 10,000 Wide Mid-Distance Turf Clumps (20m - 95m so flying at ALT 41m looks lush!)
    const midCount = isHigh ? 10000 : isLow ? 2500 : 5500;
    const midGeo = createMidGrassClumpGeometry();
    midGrassMat = createMidGrassMaterial(fogHex, profile.fogDensity, sunDir);
    const midGrassMesh = new THREE.InstancedMesh(midGeo, midGrassMat, midCount);
    midGrassMesh.frustumCulled = false;

    const midSeeds = Array.from({length: midCount}, (_, i) => ({
      lx: (((Math.sin(i * 39.346) * 28471.19) % 1) + 1) % 1 * 190 - 95,
      lz: (((Math.sin(i * 93.719) * 19483.73) % 1) + 1) % 1 * 190 - 95,
      rot: (i * 2.17) % (Math.PI * 2),
      scale: 0.85 + (i % 5) * 0.16,
    }));

    const placeGrassAround = (px: number, pz: number) => {
      const spanN = 72;
      const halfN = 36;
      for (let i = 0; i < nearCount; i++) {
        const gs = nearSeeds[i];
        const wx = px + ((((gs.lx - px) % spanN) + spanN + halfN) % spanN) - halfN;
        const wz = pz + ((((gs.lz - pz) % spanN) + spanN + halfN) % spanN) - halfN;
        const wy = getTerrainHeight(wx, wz, profile);
        const pathW = getDirtPathMask(wx, wz);
        const valid =
          wy > -1.35 &&
          wy < 15.0 &&
          pathW < 0.35 &&
          Math.hypot(wx, wz + 24) > 15.0;
        const edgeShrink = valid ? Math.max(0.35, 1 - pathW * 1.5) : 0.001;
        dummy.position.set(wx, valid ? wy - 0.04 : -999, wz);
        dummy.rotation.set(0, gs.rot, 0);
        dummy.scale.setScalar(valid ? gs.scale * edgeShrink : 0.001);
        dummy.updateMatrix();
        nearGrassMesh.setMatrixAt(i, dummy.matrix);
      }
      nearGrassMesh.instanceMatrix.needsUpdate = true;

      const spanM = 190;
      const halfM = 95;
      for (let i = 0; i < midCount; i++) {
        const ms = midSeeds[i];
        const wx = px + ((((ms.lx - px) % spanM) + spanM + halfM) % spanM) - halfM;
        const wz = pz + ((((ms.lz - pz) % spanM) + spanM + halfM) % spanM) - halfM;
        const wy = getTerrainHeight(wx, wz, profile);
        const pathW = getDirtPathMask(wx, wz);
        const valid = wy > -1.35 && wy < 16.5 && pathW < 0.35 && Math.hypot(wx, wz + 24) > 15.0;
        dummy.position.set(wx, valid ? wy - 0.04 : -999, wz);
        dummy.rotation.set(0, ms.rot, 0);
        dummy.scale.setScalar(valid ? ms.scale : 0.001);
        dummy.updateMatrix();
        midGrassMesh.setMatrixAt(i, dummy.matrix);
      }
      midGrassMesh.instanceMatrix.needsUpdate = true;
    };

    placeGrassAroundRef = placeGrassAround;
    placeGrassAround(0, 4);
    scene.add(nearGrassMesh, midGrassMesh);
    disposables.push(nearGeo, grassMat, midGeo, midGrassMat);

    // 3-Color Clustered Petal Flowers
    const flowerGeo = createPetalFlowerGeometry();
    const flowerMat = new THREE.MeshStandardMaterial({roughness: 0.75, side: THREE.DoubleSide});
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, 900);
    const fColors = [
      new THREE.Color('#3B82F6'),
      new THREE.Color('#F8FAFC'),
      new THREE.Color('#FACC15'),
      new THREE.Color('#8B5CF6'),
    ];
    let fPlaced = 0;
    for (let c = 0; c < 56 && fPlaced < 900; c++) {
      const cAng = c * 2.39996;
      const cDist = 14 + ((c * 19) % 90);
      const cx = Math.cos(cAng) * cDist;
      const cz = Math.sin(cAng) * cDist;
      const cCol = fColors[c % fColors.length];
      for (let k = 0; k < 16 && fPlaced < 900; k++) {
        const fx = cx + Math.cos(k * 1.9 + c) * (1.2 + (k % 4) * 1.1);
        const fz = cz + Math.sin(k * 2.3 + c) * (1.2 + (k % 4) * 1.1);
        const fy = getTerrainHeight(fx, fz, profile);
        if (fy < -1.1 || fy > 11 || getDirtPathMask(fx, fz) > 0.2 || Math.hypot(fx, fz + 24) < 16) continue;
        dummy.position.set(fx, fy + 0.05, fz);
        dummy.rotation.set(0, k + c, 0);
        dummy.scale.setScalar(0.85 + (k % 3) * 0.25);
        dummy.updateMatrix();
        flowers.setMatrixAt(fPlaced, dummy.matrix);
        flowers.setColorAt(fPlaced, cCol);
        fPlaced++;
      }
    }
    flowers.count = fPlaced;
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    scene.add(flowers);
    disposables.push(flowerGeo, flowerMat);
  }

  let windmillHub: THREE.Group | null = null;
  let flagMesh: THREE.Mesh | null = null;
  const hutItems: Array<{mesh: THREE.Group; baseScale: number; active: boolean}> = [];

  if (bodyId === 'elysia-prime') {
    const res = buildSmallMagicLandmarks(
      scene,
      (x, z) => getTerrainHeight(x, z, profile),
      isLow,
      disposables,
    );
    hutItems.push(...res.hutItems);
    windmillHub = res.windmillHub;
    flagMesh = res.flagMesh;
  }

  const padY = getTerrainHeight(0, -24, profile);
  const padMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 15.5, 0.45, 32),
    new THREE.MeshStandardMaterial({color: '#1E293B', metalness: 0.75, roughness: 0.35}),
  );
  padMesh.receiveShadow = !isLow;
  padMesh.position.set(0, padY + 0.22, -24);
  const padRing = new THREE.Mesh(
    new THREE.RingGeometry(13.2, 14.0, 32),
    new THREE.MeshBasicMaterial({color: '#38BDF8', side: THREE.DoubleSide}),
  );
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(0, padY + 0.47, -24);
  scene.add(padMesh, padRing);

  const by = getTerrainHeight(46, -95, profile);
  const beacon = new THREE.Group();
  beacon.position.set(46, by, -95);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.3, 8, 8),
    new THREE.MeshStandardMaterial({color: '#EEF4FA'}),
  );
  pole.position.y = 4;
  beacon.add(pole);
  const beaconOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.0, 0),
    new THREE.MeshBasicMaterial({color: '#38BDF8'}),
  );
  beaconOrb.position.y = 8.8;
  beacon.add(beaconOrb);
  scene.add(beacon);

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
  disposables.push(scanGeo, scanMat);

  let lastGrassX = 0;
  let lastGrassZ = 4;
  const updateGrassOrigin = (px: number, pz: number) => {
    if (placeGrassAroundRef && Math.hypot(px - lastGrassX, pz - lastGrassZ) > 6) {
      lastGrassX = px;
      lastGrassZ = pz;
      placeGrassAroundRef(px, pz);
    }
  };

  return {
    padY,
    beaconOrb,
    windmillHub,
    flagMesh,
    skyMat,
    waterMat,
    grassMat,
    midGrassMat,
    canopyMat,
    updateGrassOrigin,
    destructibles: {rocks, rockItems, treeData: treeDataRef, hutItems},
    scanRing: {mesh: scanMesh, mat: scanMat, progress: 0, active: false},
    disposables,
  };
}
