import * as THREE from 'three';
import {
  continentXZToUnitDir,
  getSphericalElevation,
  PLANET_RADIUS,
  sampleSphericalRegion,
} from './sphericalWorldData';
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

const CHUNKS_PER_FACE = 10;

const CUBE_FACES = [
  {n: new THREE.Vector3(1, 0, 0), a: new THREE.Vector3(0, 0, -1), b: new THREE.Vector3(0, 1, 0)},
  {n: new THREE.Vector3(-1, 0, 0), a: new THREE.Vector3(0, 0, 1), b: new THREE.Vector3(0, 1, 0)},
  {n: new THREE.Vector3(0, 1, 0), a: new THREE.Vector3(1, 0, 0), b: new THREE.Vector3(0, 0, -1)},
  {n: new THREE.Vector3(0, -1, 0), a: new THREE.Vector3(1, 0, 0), b: new THREE.Vector3(0, 0, 1)},
  {n: new THREE.Vector3(0, 0, 1), a: new THREE.Vector3(1, 0, 0), b: new THREE.Vector3(0, 1, 0)},
  {n: new THREE.Vector3(0, 0, -1), a: new THREE.Vector3(-1, 0, 0), b: new THREE.Vector3(0, 1, 0)},
];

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
    const rx = 18 + (i % 5) * 3;
    const ry = 10 + (i % 3) * 2;
    ctx.save();
    ctx.translate(128 + Math.cos(ang) * dist, 128 + Math.sin(ang) * dist);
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

function createNaturalGroundTex(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EFEFEF';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2000; i++) {
    const x = (((Math.sin(i * 45.164) * 19384.23) % 1) + 1) % 1 * size;
    const y = (((Math.sin(i * 91.713) * 28471.61) % 1) + 1) % 1 * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,235,0.12)' : 'rgba(30,60,20,0.12)';
    ctx.fillRect(x, y, 2, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createBranchingTrunkGeo(): THREE.BufferGeometry {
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

  let total = 0;
  for (const p of parts) total += p.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const norm = new Float32Array(total * 3);
  let off = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array as Float32Array, off * 3);
    norm.set(p.attributes.normal.array as Float32Array, off * 3);
    off += p.attributes.position.count;
    p.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  return g;
}

function createNearGrassGeo(): THREE.BufferGeometry {
  const pos: number[] = [];
  [0, 1.05, 2.1].forEach((a, idx) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const ox = (idx - 1) * 0.15;
    const oz = ((idx % 2) - 0.5) * 0.14;
    const w = 0.135;
    const h = 0.5 + (idx % 3) * 0.14;
    pos.push(ox - w * c, 0, oz - w * s, ox + w * c, 0, oz + w * s, ox + 0.14 * s, h, oz + 0.14 * c);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function createMidGrassGeo(): THREE.BufferGeometry {
  const pos: number[] = [];
  [0, 1.05, 2.1].forEach((a, idx) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const ox = (idx - 1) * 0.18;
    const oz = ((idx % 2) - 0.5) * 0.18;
    pos.push(ox - 0.36 * c, 0, oz - 0.36 * s, ox + 0.36 * c, 0, oz + 0.36 * s, ox, 0.72, oz);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function createErodedRockGeo(): THREE.BufferGeometry {
  const g = new THREE.DodecahedronGeometry(1, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 0.85 + 0.25 * Math.sin(x * 3.1 + y * 2.7 + z * 3.9);
    pos.setXYZ(i, x * n, y * n * (y < 0 ? 0.72 : 1.0), z * n);
  }
  g.computeVertexNormals();
  return g;
}

function createPetalFlowerGeo(): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pos.push(0, 0.28, 0, c * 0.16 - s * 0.07, 0.34, s * 0.16 + c * 0.07, c * 0.16 + s * 0.07, 0.34, s * 0.16 - c * 0.07);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function createSphericalPlanetManager(
  scene: THREE.Scene,
  profile: SurfaceProfile,
  bodyId: string,
  quality: 'low' | 'medium' | 'high',
  sunDir: THREE.Vector3,
) {
  const disposables: {dispose: () => void}[] = [];
  const isLow = quality === 'low';
  const isHigh = quality === 'high';
  const fogHex = bodyId === 'elysia-prime' ? '#BCE4FA' : profile.fogColor;

  // 1. Spherical Sky Dome (uses uLocalUp so sky & horizon adapt across the whole globe!)
  let skyMat: THREE.ShaderMaterial | null = null;
  if (!profile.hasStars) {
    const zenithHex = bodyId === 'elysia-prime' ? '#4B96E8' : profile.skyColor;
    skyMat = createSurfaceSkyMaterial(zenithHex, fogHex, sunDir, bodyId === 'elysia-prime' || bodyId === 'venus');
    const skyGeo = new THREE.SphereGeometry(2400, 32, 24);
    scene.add(new THREE.Mesh(skyGeo, skyMat));
    disposables.push(skyGeo, skyMat);
  } else {
    const starPos = new Float32Array(1800 * 3);
    for (let i = 0; i < 1800; i++) {
      const r = 1600 + Math.random() * 600;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const sMat = new THREE.PointsMaterial({color: '#E2E8F0', size: 3.2});
    scene.add(new THREE.Points(sGeo, sMat));
    disposables.push(sGeo, sMat);
  }

  if (profile.showEarthInSky) {
    const tl = new THREE.TextureLoader();
    const dT = tl.load('/textures/earth_day.jpg');
    dT.colorSpace = THREE.SRGBColorSpace;
    const sT = tl.load('/textures/earth_specular.jpg');
    const cT = tl.load('/textures/earth_clouds.png');
    const nT = tl.load('/textures/earth_night.jpg');
    nT.colorSpace = THREE.SRGBColorSpace;
    disposables.push(dT, sT, cT, nT);

    const eSky = new THREE.Group();
    eSky.position.set(220, 420, 1450);
    scene.add(eSky);
    const eG = new THREE.SphereGeometry(115, 48, 48);
    const eM = createRealisticEarthMaterial(dT, nT, sT, cT, sunDir);
    eSky.add(new THREE.Mesh(eG, eM));
    const cG = new THREE.SphereGeometry(116.5, 40, 40);
    const cM = createRealisticCloudMaterial(cT, sunDir);
    eSky.add(new THREE.Mesh(cG, cM));
    const aG = new THREE.SphereGeometry(122, 40, 40);
    const aM = createAtmosphereMaterial(sunDir);
    eSky.add(new THREE.Mesh(aG, aM));
    disposables.push(eG, eM, cG, cM, aG, aM);
  }

  // 2. Shared Terrain Material (vertexColors + painted meadow detail)
  const groundTex = createNaturalGroundTex();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    bumpMap: groundTex,
    bumpScale: 0.3,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  });
  disposables.push(groundTex, terrainMat);

  // Base Low-Res Globe Sphere underneath chunks (prevents empty black horizon beyond 340m!)
  const baseGeo = new THREE.SphereGeometry(PLANET_RADIUS - 1.2, 64, 48);
  const bPos = baseGeo.attributes.position;
  const bCols = new Float32Array(bPos.count * 3);
  const cTmp = new THREE.Color();
  const lowC = new THREE.Color(profile.lowColor);
  const midC = new THREE.Color(bodyId === 'elysia-prime' ? '#6CC43B' : profile.midColor);
  const mtC = new THREE.Color(bodyId === 'elysia-prime' ? '#6E7B8B' : profile.peakColor);
  const uTmp = new THREE.Vector3();

  for (let i = 0; i < bPos.count; i++) {
    uTmp.fromBufferAttribute(bPos, i).normalize();
    const s = sampleSphericalRegion(uTmp, profile);
    bPos.setXYZ(i, uTmp.x * (PLANET_RADIUS + s.elevation - 1.0), uTmp.y * (PLANET_RADIUS + s.elevation - 1.0), uTmp.z * (PLANET_RADIUS + s.elevation - 1.0));
    if (s.elevation < 0.2) cTmp.copy(lowC);
    else if (s.elevation < 14) cTmp.copy(lowC).lerp(midC, Math.min(1, s.elevation / 0.95));
    else cTmp.copy(midC).lerp(mtC, Math.min(1, (s.elevation - 14) / 20));
    bCols[i * 3] = cTmp.r;
    bCols[i * 3 + 1] = cTmp.g;
    bCols[i * 3 + 2] = cTmp.b;
  }
  baseGeo.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
  baseGeo.computeVertexNormals();
  const baseGlobe = new THREE.Mesh(baseGeo, terrainMat);
  scene.add(baseGlobe);
  disposables.push(baseGeo);

  // 3. Global Spherical Ocean Water Shell (R = 900m)
  let waterMat: THREE.ShaderMaterial | null = null;
  if (profile.waterColor) {
    const wGeo = new THREE.SphereGeometry(PLANET_RADIUS, 72, 54);
    if (profile.isLava) {
      const lMat = new THREE.MeshBasicMaterial({color: '#FF5A1F'});
      scene.add(new THREE.Mesh(wGeo, lMat));
      disposables.push(wGeo, lMat);
    } else {
      waterMat = createSurfaceWaterMaterial(profile.waterColor, fogHex, profile.fogDensity, sunDir);
      scene.add(new THREE.Mesh(wGeo, waterMat));
      disposables.push(wGeo, waterMat);
    }
  }

  // 4. Dynamic Cube-Sphere Chunk Registry (600 total chunks, streams only ~14 nearby!)
  const chunkMeta: Array<{
    key: string;
    face: number;
    cx: number;
    cy: number;
    center: THREE.Vector3;
    mesh: THREE.Mesh | null;
    segs: number;
  }> = [];

  for (let f = 0; f < 6; f++) {
    const face = CUBE_FACES[f];
    for (let cx = 0; cx < CHUNKS_PER_FACE; cx++) {
      for (let cy = 0; cy < CHUNKS_PER_FACE; cy++) {
        const uMid = -1 + ((cx + 0.5) * 2) / CHUNKS_PER_FACE;
        const vMid = -1 + ((cy + 0.5) * 2) / CHUNKS_PER_FACE;
        const dir = face.n
          .clone()
          .addScaledVector(face.a, uMid)
          .addScaledVector(face.b, vMid)
          .normalize();
        chunkMeta.push({
          key: `${f}_${cx}_${cy}`,
          face: f,
          cx,
          cy,
          center: dir.multiplyScalar(PLANET_RADIUS),
          mesh: null,
          segs: 0,
        });
      }
    }
  }

  const dirtC = new THREE.Color('#B98E5C');
  const buildChunkMesh = (faceIdx: number, cx: number, cy: number, segs: number) => {
    const face = CUBE_FACES[faceIdx];
    const vertsPerSide = segs + 1;
    const count = vertsPerSide * vertsPerSide;
    const pos = new Float32Array(count * 3);
    const norm = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const indices: number[] = [];

    const u0 = -1 + (cx * 2) / CHUNKS_PER_FACE;
    const v0 = -1 + (cy * 2) / CHUNKS_PER_FACE;
    const step = 2 / CHUNKS_PER_FACE / segs;

    const dir = new THREE.Vector3();
    const dA = new THREE.Vector3();
    const dB = new THREE.Vector3();
    const pC = new THREE.Vector3();
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    const eps = 0.0025;

    for (let iy = 0; iy < vertsPerSide; iy++) {
      const v = v0 + iy * step;
      for (let ix = 0; ix < vertsPerSide; ix++) {
        const u = u0 + ix * step;
        const idx = iy * vertsPerSide + ix;

        dir.copy(face.n).addScaledVector(face.a, u).addScaledVector(face.b, v).normalize();
        const s = sampleSphericalRegion(dir, profile);
        const r = PLANET_RADIUS + s.elevation;
        pC.copy(dir).multiplyScalar(r);
        pos[idx * 3] = pC.x;
        pos[idx * 3 + 1] = pC.y;
        pos[idx * 3 + 2] = pC.z;

        // Seamless analytical spherical terrain normal across chunk & cube borders!
        dA.copy(face.n).addScaledVector(face.a, u + eps).addScaledVector(face.b, v).normalize();
        dB.copy(face.n).addScaledVector(face.a, u).addScaledVector(face.b, v + eps).normalize();
        pA.copy(dA).multiplyScalar(PLANET_RADIUS + getSphericalElevation(dA, profile)).sub(pC);
        pB.copy(dB).multiplyScalar(PLANET_RADIUS + getSphericalElevation(dB, profile)).sub(pC);
        pA.cross(pB).normalize();
        if (pA.dot(dir) < 0) pA.negate();
        norm[idx * 3] = pA.x;
        norm[idx * 3 + 1] = pA.y;
        norm[idx * 3 + 2] = pA.z;

        uvs[idx * 2] = ix / segs;
        uvs[idx * 2 + 1] = iy / segs;

        if (bodyId === 'elysia-prime') {
          if (s.elevation < 0.2) cTmp.copy(lowC);
          else if (s.elevation < 14) cTmp.copy(lowC).lerp(midC, Math.min(1, s.elevation / 0.9));
          else cTmp.copy(midC).lerp(mtC, Math.min(1, (s.elevation - 14) / 20));
          if (s.pathMask > 0.01 && s.elevation > 0.3) {
            cTmp.lerp(dirtC, s.pathMask * 0.92);
          }
        } else {
          if (s.elevation < -0.5) cTmp.copy(lowC);
          else if (s.elevation < 12) cTmp.copy(lowC).lerp(midC, Math.min(1, (s.elevation + 0.5) / 3));
          else cTmp.copy(midC).lerp(mtC, Math.min(1, (s.elevation - 12) / 14));
        }

        col[idx * 3] = cTmp.r;
        col[idx * 3 + 1] = cTmp.g;
        col[idx * 3 + 2] = cTmp.b;
      }
    }

    for (let iy = 0; iy < segs; iy++) {
      for (let ix = 0; ix < segs; ix++) {
        const a = iy * vertsPerSide + ix;
        const b = a + 1;
        const c = a + vertsPerSide;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, terrainMat);
    mesh.receiveShadow = !isLow;
    return mesh;
  };

  // 5. Spherical Region-Bound Trees (220), Rocks (120), 2-Tier Grass, & 3-Color Flowers
  const rockGeo = createErodedRockGeo();
  const rockMat = new THREE.MeshStandardMaterial({color: profile.rockColor, roughness: 0.95});
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 240);
  rocks.frustumCulled = false;
  rocks.castShadow = !isLow;
  rocks.receiveShadow = !isLow;
  const rockItems: Array<{pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3; active: boolean}> = [];
  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const alignQ = new THREE.Quaternion();

  for (let i = 0; i < 240; i++) {
    rockItems.push({pos: new THREE.Vector3(), rot: new THREE.Euler(), scale: new THREE.Vector3(1, 1, 1), active: true});
  }
  rocks.count = 0;
  rocks.instanceMatrix.needsUpdate = true;
  scene.add(rocks);
  disposables.push(rockGeo, rockMat);

  let grassMat: THREE.ShaderMaterial | null = null;
  let midGrassMat: THREE.ShaderMaterial | null = null;
  let canopyMat: THREE.ShaderMaterial | null = null;
  let treeDataRef: {
    trunks: THREE.InstancedMesh;
    crowns: THREE.InstancedMesh;
    items: Array<{pos: THREE.Vector3; scale: number; yaw: number; active: boolean}>;
  } | null = null;

  let nearGrassMesh: THREE.InstancedMesh | null = null;
  let midGrassMesh: THREE.InstancedMesh | null = null;
  let flowersMesh: THREE.InstancedMesh | null = null;
  let nearSeeds: Array<{lx: number; lz: number; rot: number; scale: number}> = [];
  let midSeeds: Array<{lx: number; lz: number; rot: number; scale: number}> = [];

  if (profile.hasTrees) {
    const trunkGeo = createBranchingTrunkGeo();
    const trunkMat = new THREE.MeshStandardMaterial({color: '#6B4832', roughness: 0.94});
    const leafTex = createLeafClusterTexture();
    const crownGeo = new THREE.PlaneGeometry(2.55, 2.55);
    canopyMat = createAlphaLeafCanopyMaterial(leafTex, sunDir, fogHex, profile.fogDensity);

    const treeCount = 1100;
    const leavesPerTree = 20;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, canopyMat, treeCount * leavesPerTree);
    trunks.frustumCulled = false;
    crowns.frustumCulled = false;
    trunks.castShadow = !isLow;
    crowns.castShadow = !isLow;

    const treeItems: Array<{pos: THREE.Vector3; scale: number; yaw: number; active: boolean}> = [];
    let tPlaced = 0;

    for (let i = 0; i < treeCount; i++) {
      treeItems.push({pos: new THREE.Vector3(), scale: 1, yaw: 0, active: false});
    }
    trunks.count = 0;
    crowns.count = 0;
        trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    scene.add(trunks, crowns);
    treeDataRef = {trunks, crowns, items: treeItems};
    disposables.push(trunkGeo, trunkMat, leafTex, crownGeo, canopyMat);

    // 2-Tier Spherical Grass & Wildflowers
    const nearCount = isHigh ? 32000 : isLow ? 6000 : 16000;
    const nearGeo = createNearGrassGeo();
    grassMat = createWindGrassMaterial(fogHex, profile.fogDensity, sunDir);
    nearGrassMesh = new THREE.InstancedMesh(nearGeo, grassMat, nearCount);
    nearGrassMesh.frustumCulled = false;

    nearSeeds = Array.from({length: nearCount}, (_, i) => ({
      lx: (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * 72 - 36,
      lz: (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1 * 72 - 36,
      rot: (i * 1.73) % (Math.PI * 2),
      scale: 0.65 + (i % 6) * 0.14,
    }));

    const midCount = isHigh ? 9000 : isLow ? 2200 : 5000;
    const midGeo = createMidGrassGeo();
    midGrassMat = createMidGrassMaterial(fogHex, profile.fogDensity, sunDir);
    midGrassMesh = new THREE.InstancedMesh(midGeo, midGrassMat, midCount);
    midGrassMesh.frustumCulled = false;

    midSeeds = Array.from({length: midCount}, (_, i) => ({
      lx: (((Math.sin(i * 39.346) * 28471.19) % 1) + 1) % 1 * 184 - 92,
      lz: (((Math.sin(i * 93.719) * 19483.73) % 1) + 1) % 1 * 184 - 92,
      rot: (i * 2.17) % (Math.PI * 2),
      scale: 0.85 + (i % 5) * 0.16,
    }));

    const flowerGeo = createPetalFlowerGeo();
    const flowerMat = new THREE.MeshStandardMaterial({roughness: 0.75, side: THREE.DoubleSide});
    flowersMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, 720);
    flowersMesh.frustumCulled = false;
    const fCols = [new THREE.Color('#3B82F6'), new THREE.Color('#F8FAFC'), new THREE.Color('#FACC15'), new THREE.Color('#8B5CF6')];
    for (let i = 0; i < 720; i++) flowersMesh.setColorAt(i, fCols[Math.floor(i / 16) % 4]);
    if (flowersMesh.instanceColor) flowersMesh.instanceColor.needsUpdate = true;

    scene.add(nearGrassMesh, midGrassMesh, flowersMesh);
    disposables.push(nearGeo, grassMat, midGeo, midGrassMat, flowerGeo, flowerMat);
  }

  // 6. Static-Chunk Ancient Stone Ruins Pool (NO Monopoly boxes!)
  const civDisposables: {dispose: () => void}[] = [];
  let ruinPillars: THREE.InstancedMesh | null = null;
  let ruinWalls: THREE.InstancedMesh | null = null;

  if (bodyId === 'elysia-prime') {
    const stoneRuinsMat = new THREE.MeshStandardMaterial({color: '#868B8E', roughness: 0.94});
    const wallRuinsMat = new THREE.MeshStandardMaterial({color: '#6F7571', roughness: 0.95});

    const pGeo = new THREE.BoxGeometry(0.95, 4.4, 0.95);
    pGeo.translate(0, 2.0, 0);
    const wGeo = new THREE.BoxGeometry(4.4, 2.4, 0.9);
    wGeo.translate(0, 1.05, 0);

    ruinPillars = new THREE.InstancedMesh(pGeo, stoneRuinsMat, 140);
    ruinWalls = new THREE.InstancedMesh(wGeo, wallRuinsMat, 90);

    [ruinPillars, ruinWalls].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = !isLow;
      m.receiveShadow = !isLow;
      m.count = 0;
      scene.add(m);
    });

    civDisposables.push(stoneRuinsMat, wallRuinsMat, pGeo, wGeo);
  }

  let lastChunkUpdatePos = new THREE.Vector3(99999, 99999, 99999);
  let lastVegUpdatePos = new THREE.Vector3(99999, 99999, 99999);

  const projDir = new THREE.Vector3();
  const tangX = new THREE.Vector3();
  const tangZ = new THREE.Vector3();
  const localUp = new THREE.Vector3();

  const rebuildStaticPropsForActiveChunks = () => {
    let rIdx = 0;
    let tIdx = 0;
    if (ruinPillars) ruinPillars.count = 0;
    if (ruinWalls) ruinWalls.count = 0;

    const treeCap = 1100;
    const leavesPerT = 20;
    const localOff = new THREE.Vector3();
    const treeBasisQ = new THREE.Quaternion();
    const cDir = new THREE.Vector3();

    for (const ch of chunkMeta) {
      if (!ch.mesh) continue;
      const face = CUBE_FACES[ch.face];
      const uStart = -1 + (ch.cx * 2) / CHUNKS_PER_FACE;
      const vStart = -1 + (ch.cy * 2) / CHUNKS_PER_FACE;
      const uSpan = 2 / CHUNKS_PER_FACE;
      const vSpan = 2 / CHUNKS_PER_FACE;

      // Fixed 5x5 deterministic slots INSIDE this specific chunk (NEVER shifts as player moves!)
      const chunkSeed = (ch.face + 1) * 73856093 ^ (ch.cx + 11) * 19349663 ^ (ch.cy + 23) * 83492791;
      const isRuinChunk =
        bodyId === 'elysia-prime' &&
        Math.abs(Math.sin(chunkSeed * 0.0019)) > 0.86;

      for (let sx = 0; sx < 5; sx++) {
        for (let sy = 0; sy < 5; sy++) {
          const slotSeed = Math.abs(chunkSeed + sx * 9187 + sy * 3571);
          const h1 = ((Math.sin(slotSeed * 0.013) * 43758.5453) % 1 + 1) % 1;
          const h2 = ((Math.sin(slotSeed * 0.029) * 28471.193) % 1 + 1) % 1;
          const h3 = ((Math.sin(slotSeed * 0.047) * 19283.711) % 1 + 1) % 1;

          const u = uStart + ((sx + 0.15 + h1 * 0.7) / 5) * uSpan;
          const v = vStart + ((sy + 0.15 + h2 * 0.7) / 5) * vSpan;
          cDir.copy(face.n).addScaledVector(face.a, u).addScaledVector(face.b, v).normalize();

          const s = sampleSphericalRegion(cDir, profile);
          if (s.elevation < 1.15 || s.pathMask > 0.12 || s.riverMask > 0.1 || s.lakeMask > 0.1) continue;
          if (s.onMainContinent && (s.villageMask > 0.15 || s.farmMask > 0.15)) continue;

          // Keep Landing Pad (0, 42) clear
          if (s.onMainContinent && cDir.distanceTo(continentXZToUnitDir(0, 42)) * PLANET_RADIUS < 22) continue;

          // Sparse Ancient Stone Ruins on outer continents/wilderness (no Monopoly houses!)
          if (isRuinChunk && !s.onMainContinent && sx >= 1 && sx <= 3 && sy >= 1 && sy <= 3 && ruinPillars && ruinWalls) {
            const rPos = cDir.clone().multiplyScalar(PLANET_RADIUS + s.elevation - 0.3);
            alignQ.setFromUnitVectors(upVec, cDir);
            if (h3 < 0.65 && ruinPillars.count < 140) {
              dummy.position.copy(rPos);
              dummy.quaternion.copy(alignQ);
              dummy.rotateY(h1 * 6.28);
              dummy.rotateZ((h2 - 0.5) * 0.25);
              dummy.scale.setScalar(0.85 + h2 * 0.5);
              dummy.updateMatrix();
              ruinPillars.setMatrixAt(ruinPillars.count++, dummy.matrix);
              continue;
            } else if (ruinWalls.count < 90) {
              dummy.position.copy(rPos);
              dummy.quaternion.copy(alignQ);
              dummy.rotateY(h2 * 6.28);
              dummy.scale.setScalar(0.85 + h1 * 0.45);
              dummy.updateMatrix();
              ruinWalls.setMatrixAt(ruinWalls.count++, dummy.matrix);
              continue;
            }
          }

          // Rocks on steep slopes, mountains, riverbanks, or ruins
          if (rIdx < 240 && (s.slope > 0.34 || s.elevation > 13 || h3 > 0.89)) {
            const rsc = 0.65 + h2 * 1.35;
            const rPos = cDir.clone().multiplyScalar(PLANET_RADIUS + s.elevation + rsc * 0.16);
            alignQ.setFromUnitVectors(upVec, cDir);
            dummy.position.copy(rPos);
            dummy.quaternion.copy(alignQ);
            dummy.rotateY(h1 * 6.28);
            dummy.scale.set(rsc * 1.25, rsc * 0.72, rsc);
            dummy.updateMatrix();
            rocks.setMatrixAt(rIdx, dummy.matrix);
            rockItems[rIdx].pos.copy(rPos);
            rockItems[rIdx].rot.setFromQuaternion(dummy.quaternion);
            rockItems[rIdx].scale.copy(dummy.scale);
            rockItems[rIdx].active = true;
            rIdx++;
            continue;
          }

          // Static Per-Chunk Trees (dense in forestMask & outer continent groves!)
          if (profile.hasTrees && treeDataRef && tIdx < treeCap && s.elevation < 19) {
            if (s.onMainContinent && s.forestMask < 0.25 && h3 > 0.22) continue;
            if (!s.onMainContinent && h3 > 0.52) continue;

            const sc = 0.78 + h2 * 0.85;
            const yaw = h1 * 6.28;
            const tPos = cDir.clone().multiplyScalar(PLANET_RADIUS + s.elevation - 0.25);
            alignQ.setFromUnitVectors(upVec, cDir);
            dummy.position.copy(tPos);
            dummy.quaternion.copy(alignQ);
            dummy.rotateY(yaw);
            dummy.scale.setScalar(sc);
            dummy.updateMatrix();
            treeDataRef.trunks.setMatrixAt(tIdx, dummy.matrix);

            treeDataRef.items[tIdx].pos.copy(tPos);
            treeDataRef.items[tIdx].scale = sc;
            treeDataRef.items[tIdx].yaw = yaw;
            treeDataRef.items[tIdx].active = true;

            treeBasisQ.copy(dummy.quaternion);
            for (let b = 0; b < 20; b++) {
              const phi = Math.acos(1 - (2 * (b + 0.5)) / 20);
              const theta = Math.PI * (1 + Math.sqrt(5)) * b;
              const rad = b < 6 ? 0.65 : 1.55 + (b % 3) * 0.25;
              localOff.set(
                Math.sin(phi) * Math.cos(theta) * rad * sc,
                (4.35 + Math.cos(phi) * 1.15) * sc,
                Math.sin(phi) * Math.sin(theta) * rad * sc,
              ).applyQuaternion(treeBasisQ);
              dummy.position.copy(tPos).add(localOff);
              dummy.quaternion.copy(treeBasisQ);
              dummy.rotateY(theta);
              dummy.rotateX((b % 3 - 1) * 0.45);
              dummy.scale.setScalar(sc * (0.85 + (b % 3) * 0.16));
              dummy.updateMatrix();
              treeDataRef.crowns.setMatrixAt(tIdx * 20 + b, dummy.matrix);
            }
            tIdx++;
          }
        }
      }
    }

    rocks.count = rIdx;
    rocks.instanceMatrix.needsUpdate = true;
    if (ruinPillars) ruinPillars.instanceMatrix.needsUpdate = true;
    if (ruinWalls) ruinWalls.instanceMatrix.needsUpdate = true;
    if (treeDataRef) {
      treeDataRef.trunks.count = tIdx;
      treeDataRef.crowns.count = tIdx * 20;
      treeDataRef.trunks.instanceMatrix.needsUpdate = true;
      treeDataRef.crowns.instanceMatrix.needsUpdate = true;
    }
  };

  const updateStreaming = (playerPos: THREE.Vector3) => {
    // 1. Stream Cube-Sphere Chunks AND static chunk-locked trees/rocks/ruins ONLY when chunk membership changes!
    if (playerPos.distanceTo(lastChunkUpdatePos) > 18) {
      lastChunkUpdatePos.copy(playerPos);
      let chunkTopologyChanged = false;
      for (const ch of chunkMeta) {
        const d = ch.center.distanceTo(playerPos);
        const wantSegs = d < 220 ? (isLow ? 14 : 22) : d < 360 ? 10 : 0;

        if (wantSegs === 0 && ch.mesh) {
          scene.remove(ch.mesh);
          ch.mesh.geometry.dispose();
          ch.mesh = null;
          ch.segs = 0;
          chunkTopologyChanged = true;
        } else if (wantSegs > 0 && ch.segs !== wantSegs) {
          if (ch.mesh) {
            scene.remove(ch.mesh);
            ch.mesh.geometry.dispose();
          }
          ch.mesh = buildChunkMesh(ch.face, ch.cx, ch.cy, wantSegs);
          ch.segs = wantSegs;
          scene.add(ch.mesh);
          if (ch.segs === (isLow ? 14 : 22) || !chunkTopologyChanged) {
            chunkTopologyChanged = true;
          }
        }
      }
      if (chunkTopologyChanged) {
        rebuildStaticPropsForActiveChunks();
      }
    }

    // 2. Wrap ONLY lightweight Grass & Wildflowers cleanly along tangent plane around player!
    if (nearGrassMesh && midGrassMesh && flowersMesh && playerPos.distanceTo(lastVegUpdatePos) > 6) {
      lastVegUpdatePos.copy(playerPos);
      localUp.copy(playerPos).normalize();

      const refAxis = Math.abs(localUp.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      tangX.crossVectors(refAxis, localUp).normalize();
      tangZ.crossVectors(localUp, tangX).normalize();

      const snapX = Math.round(playerPos.dot(tangX) / 6) * 6;
      const snapZ = Math.round(playerPos.dot(tangZ) / 6) * 6;
      const anchorDir = localUp
        .clone()
        .addScaledVector(tangX, (snapX - playerPos.dot(tangX)) / PLANET_RADIUS)
        .addScaledVector(tangZ, (snapZ - playerPos.dot(tangZ)) / PLANET_RADIUS)
        .normalize();

      const placeLayer = (mesh: THREE.InstancedMesh, seeds: typeof nearSeeds, scaleMult = 1) => {
        for (let i = 0; i < seeds.length; i++) {
          const gs = seeds[i];
          projDir
            .copy(anchorDir)
            .addScaledVector(tangX, gs.lx / PLANET_RADIUS)
            .addScaledVector(tangZ, gs.lz / PLANET_RADIUS)
            .normalize();
          const s = sampleSphericalRegion(projDir, profile);
          const valid = s.elevation > 0.35 && s.elevation < 17 && s.pathMask < 0.3 && s.riverMask < 0.25 && s.lakeMask < 0.25;
          if (!valid) {
            dummy.position.set(0, 0, 0);
            dummy.scale.setScalar(0.0001);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            continue;
          }
          const forestShorter = s.forestMask > 0.35 ? 0.68 : 1.0;
          const edgeShrink = Math.max(0.35, 1 - s.pathMask * 1.5) * forestShorter;
          dummy.position.copy(projDir).multiplyScalar(PLANET_RADIUS + s.elevation - 0.05);
          dummy.quaternion.setFromUnitVectors(upVec, projDir);
          dummy.rotateY(gs.rot);
          dummy.scale.setScalar(gs.scale * edgeShrink * scaleMult);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      };

      placeLayer(nearGrassMesh, nearSeeds, 1);
      placeLayer(midGrassMesh, midSeeds, 1);

      for (let i = 0; i < 720; i++) {
        const c = Math.floor(i / 16);
        const k = i % 16;
        const cAng = c * 2.39996;
        const cDist = 6 + ((c * 13) % 34);
        const lx = Math.cos(cAng) * cDist + Math.cos(k * 1.9 + c) * 2.2;
        const lz = Math.sin(cAng) * cDist + Math.sin(k * 2.3 + c) * 2.2;
        projDir.copy(anchorDir).addScaledVector(tangX, lx / PLANET_RADIUS).addScaledVector(tangZ, lz / PLANET_RADIUS).normalize();
        const s = sampleSphericalRegion(projDir, profile);
        const valid = s.elevation > 0.5 && s.elevation < 14 && s.pathMask < 0.2 && s.riverMask < 0.2 && s.lakeMask < 0.2;
        if (!valid) {
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          flowersMesh.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.position.copy(projDir).multiplyScalar(PLANET_RADIUS + s.elevation + 0.04);
          dummy.quaternion.setFromUnitVectors(upVec, projDir);
          dummy.rotateY(i);
          dummy.scale.setScalar(0.85 + (k % 3) * 0.22);
          dummy.updateMatrix();
          flowersMesh.setMatrixAt(i, dummy.matrix);
        }
      }
      flowersMesh.instanceMatrix.needsUpdate = true;
    }
  };

  const dispose = () => {
    for (const ch of chunkMeta) {
      if (ch.mesh) {
        scene.remove(ch.mesh);
        ch.mesh.geometry.dispose();
      }
    }
    civDisposables.forEach((d) => d.dispose());
    disposables.forEach((d) => d.dispose());
  };

  return {
    skyMat,
    waterMat,
    grassMat,
    midGrassMat,
    canopyMat,
    destructibles: {rocks, rockItems, treeData: treeDataRef},
    updateStreaming,
    dispose,
  };
}
