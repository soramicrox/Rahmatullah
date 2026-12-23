import * as THREE from 'three';

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function periodicNoise(
  u: number,
  v: number,
  period: number,
  seed: number,
): number {
  const x = u * period;
  const y = v * period;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;

  const n00 = hash2d(x0, y0, seed);
  const n10 = hash2d(x1, y0, seed);
  const n01 = hash2d(x0, y1, seed);
  const n11 = hash2d(x1, y1, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function periodicFbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = basePeriod;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * periodicNoise(u, v, freq, seed + i * 19.3);
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return value / Math.max(0.0001, norm);
}

/**
 * Generates a tileable normal map from a height array using wrapped Sobel gradients.
 */
function buildNormalTextureFromHeight(
  heights: Float32Array,
  size: number,
  strength: number,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heights[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);
      const nx = -dX * strength;
      const ny = -dY * strength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tileable procedural ground PBR pack (detail albedo + normal + roughness)
 * tuned for mobile memory budgets (256x256 DataTextures).
 */
export function createGroundDetailPbr(seed = 11, repeat = 26) {
  const size = 128;
  const heights = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const coarse = periodicFbm(u, v, 4, 2, seed);
      const fine = periodicFbm(u, v, 12, 2, seed + 41);
      const pebble = periodicNoise(u, v, 24, seed + 93);
      const h = coarse * 0.55 + fine * 0.3 + pebble * 0.15;
      heights[y * size + x] = h;

      // Subtle neutral modulation so vertex colors + splatting stay rich
      const shade = Math.round((0.82 + h * 0.32) * 255);
      const clamped = Math.max(0, Math.min(255, shade));
      const idx = (y * size + x) * 4;
      albedoData[idx] = clamped;
      albedoData[idx + 1] = clamped;
      albedoData[idx + 2] = clamped;
      albedoData[idx + 3] = 255;

      // Micro-roughness variation (crevices rougher, raised mineral facets slightly shinier)
      const rVal = Math.round(Math.max(130, Math.min(248, 232 - h * 52)));
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;

  const normalMap = buildNormalTextureFromHeight(heights, size, 2.5);
  normalMap.repeat.set(repeat, repeat);

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);
  roughnessMap.generateMipmaps = true;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.needsUpdate = true;

  return {map, normalMap, roughnessMap};
}

/**
 * Tileable dual-channel Flow Map (RG = normalized flow vector) used by water & lava shaders.
 */
export function createFlowMapTexture(seed = 7): THREE.DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const eps = 1 / size;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Curl-like tangent field derived from periodic FBM gradient
      const hL = periodicFbm(u - eps, v, 3, 2, seed);
      const hR = periodicFbm(u + eps, v, 3, 2, seed);
      const hD = periodicFbm(u, v - eps, 3, 2, seed);
      const hU = periodicFbm(u, v + eps, 3, 2, seed);

      let fx = -(hU - hD) * 18.0 + 0.25;
      let fy = (hR - hL) * 18.0 + 0.1;
      const len = Math.max(0.001, Math.hypot(fx, fy));
      fx = (fx / len) * 0.5 + 0.5;
      fy = (fy / len) * 0.5 + 0.5;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(Math.max(0, Math.min(255, fx * 255)));
      data[idx + 1] = Math.round(Math.max(0, Math.min(255, fy * 255)));
      data[idx + 2] = Math.round(periodicFbm(u, v, 4, 2, seed + 13) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Normal map derived directly from a CanvasTexture luminance (adds crisp bevel relief to cottages/castle).
 */
export function createNormalFromCanvas(
  canvas: HTMLCanvasElement,
  strength = 2.4,
  repeatX = 1,
  repeatY = 1,
): THREE.DataTexture {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.getImageData(0, 0, w, h).data;
  const heights = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    heights[i] = (img[o] * 0.299 + img[o + 1] * 0.587 + img[o + 2] * 0.114) / 255;
  }
  const tex = buildNormalTextureFromHeight(heights, w, strength);
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Sculpted rock geometry using 3D layered ridged displacement instead of a raw dodecahedron.
 */
export function createDisplacedRockGeometry(seed = 1.7): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 =
      Math.sin(v.x * 2.8 + seed) * Math.cos(v.y * 2.4 - seed * 0.6) * Math.sin(v.z * 2.6 + seed * 1.3);
    const n2 =
      Math.cos(v.x * 6.2 - seed * 2.1) * Math.sin(v.z * 5.7 + seed * 0.9) * 0.5 +
      Math.sin(v.y * 5.3 + v.x * 3.1) * 0.5;
    // Stratified rock ledges + ridged edge chiseling
    const ridge = 1.0 - Math.abs(n2);
    const strata = Math.sin(v.y * 6.5 + n1 * 1.6) * 0.045;
    const disp = 0.86 + n1 * 0.18 + ridge * 0.13 + strata;
    v.multiplyScalar(disp);
    // Gently flatten bottom so rocks seat firmly on hills
    if (v.y < -0.45) v.y = -0.45 + (v.y + 0.45) * 0.35;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Lightweight merged BufferGeometry helper (avoids extra addon import).
 */
function mergeSimpleGeometries(geoms: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const g of geoms) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index ? g.index.count : g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;

  for (const g of geoms) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const dst = (vOffset + i) * 3;
      positions[dst] = p.getX(i);
      positions[dst + 1] = p.getY(i);
      positions[dst + 2] = p.getZ(i);
      if (n) {
        normals[dst] = n.getX(i);
        normals[dst + 1] = n.getY(i);
        normals[dst + 2] = n.getZ(i);
      }
      if (uv) {
        const uvDst = (vOffset + i) * 2;
        uvs[uvDst] = uv.getX(i);
        uvs[uvDst + 1] = uv.getY(i);
      }
    }

    if (g.index) {
      for (let i = 0; i < g.index.count; i++) {
        indices[iOffset + i] = g.index.getX(i) + vOffset;
      }
      iOffset += g.index.count;
    } else {
      for (let i = 0; i < p.count; i++) {
        indices[iOffset + i] = vOffset + i;
      }
      iOffset += p.count;
    }
    vOffset += p.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

/**
 * Generates a stylized procedural branching ("fractal") tree trunk + curved limbs
 * as a single merged BufferGeometry so 100+ trees still render in 1 InstancedMesh draw call!
 */
export function createFractalTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Slightly tapered, gently curved main trunk with flared root base
  const trunk = new THREE.CylinderGeometry(0.24, 0.56, 4.1, 7, 4);
  trunk.translate(0, 1.9, 0);
  const tPos = trunk.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const flare = y < 0.8 ? 1 + (0.8 - y) * 0.42 : 1;
    const curve = Math.sin(y * 0.55) * 0.14;
    tPos.setXYZ(i, x * flare + curve, y, z * flare + curve * 0.4);
  }
  trunk.computeVertexNormals();
  parts.push(trunk);

  // 4 primary branching limbs (classic recursive silhouette)
  const limbs = [
    {y: 2.55, yaw: 0.4, tilt: 0.62, len: 2.15, rTop: 0.08, rBot: 0.19},
    {y: 2.85, yaw: 2.1, tilt: 0.55, len: 2.0, rTop: 0.08, rBot: 0.18},
    {y: 3.15, yaw: 3.7, tilt: 0.5, len: 1.85, rTop: 0.07, rBot: 0.16},
    {y: 3.45, yaw: 5.2, tilt: 0.42, len: 1.7, rTop: 0.07, rBot: 0.14},
  ];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();

  for (const limb of limbs) {
    const bGeo = new THREE.CylinderGeometry(limb.rTop, limb.rBot, limb.len, 5, 2);
    bGeo.translate(0, limb.len * 0.5, 0);
    e.set(0, limb.yaw, limb.tilt, 'YXZ');
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(0, limb.y, 0), q, new THREE.Vector3(1, 1, 1));
    bGeo.applyMatrix4(m);
    parts.push(bGeo);

    // Secondary twig sub-branch for true fractal feel
    const twig = new THREE.CylinderGeometry(0.035, 0.075, limb.len * 0.56, 4, 1);
    twig.translate(0, limb.len * 0.28, 0);
    e.set(0.28, limb.yaw + 0.55, limb.tilt + 0.36, 'YXZ');
    q.setFromEuler(e);
    const tipX = -Math.sin(limb.tilt) * Math.cos(limb.yaw) * limb.len * 0.52;
    const tipZ = Math.sin(limb.tilt) * Math.sin(limb.yaw) * limb.len * 0.52;
    const tipY = limb.y + Math.cos(limb.tilt) * limb.len * 0.52;
    m.compose(new THREE.Vector3(tipX, tipY, tipZ), q, new THREE.Vector3(1, 1, 1));
    twig.applyMatrix4(m);
    parts.push(twig);
  }

  return mergeSimpleGeometries(parts);
}

/**
 * Leaf cluster card with bent spherical vertex normals so crossed cards catch
 * smooth volumetric sunlight like Ghibli / Breath of the Wild canopies!
 */
export function createSphericalLeafCardGeometry(size = 2.75): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(size, size, 2, 2);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Subtle cupped curvature breaks flat silhouette
    const zCurve = -(x * x + y * y) * 0.14;
    pos.setZ(i, zCurve);
    v.set(x * 0.8, y * 0.8 + 0.65, 1.0).normalize();
    norm.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeBoundingSphere();
  return geo;
}

/**
 * Multi-faceted crystal spire cluster geometry (3 angled shards merged)
 * so Nyxia Crystal formations look like real mineral outcrops.
 */
export function createCrystalClusterGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const shards = [
    {r: 0.72, h: 7.4, x: 0, z: 0, rx: 0.04, rz: -0.05},
    {r: 0.48, h: 4.9, x: 0.68, z: 0.25, rx: 0.18, rz: -0.28},
    {r: 0.42, h: 4.1, x: -0.56, z: -0.35, rx: -0.22, rz: 0.24},
  ];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();

  for (const s of shards) {
    const c = new THREE.ConeGeometry(s.r, s.h, 6, 1);
    c.translate(0, s.h * 0.46, 0);
    // Stretch base gently into a hexagonal prism-crystal look
    const p = c.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < s.h * 0.52) {
        p.setX(i, p.getX(i) * 1.15);
        p.setZ(i, p.getZ(i) * 1.15);
      }
    }
    e.set(s.rx, s.x * 2, s.rz);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(s.x, -0.2, s.z), q, new THREE.Vector3(1, 1, 1));
    c.applyMatrix4(m);
    c.computeVertexNormals();
    parts.push(c);
  }

  return mergeSimpleGeometries(parts);
}
