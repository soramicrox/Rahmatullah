import {Color3} from '@babylonjs/core/Maths/math.color';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import type {Scene} from '@babylonjs/core/scene';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
function hash(x: number, z: number, seed: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, z: number, seed: number) {
  const ix = Math.floor(x), iz = Math.floor(z), u = smooth(x - ix), v = smooth(z - iz);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed);
  const c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
export function landscapeNoise(x: number, z: number, seed = 19) {
  return noise(x, z, seed) * 0.55 + noise(x * 2.07, z * 2.07, seed + 1) * 0.27 +
    noise(x * 4.19, z * 4.19, seed + 2) * 0.13 + noise(x * 8.31, z * 8.31, seed + 3) * 0.05;
}

type Palette = {rock: PBRMaterial; leaves: PBRMaterial; grass: PBRMaterial};
const palettes = new WeakMap<Scene, Palette>();
export function landscapeMaterials(scene: Scene): Palette {
  const old = palettes.get(scene);
  if (old) return old;
  // A small tile of mineral grain adds detail without an external texture download.
  const grain = new DynamicTexture('landscape-grain', {width: 128, height: 128}, scene, true);
  const ctx = grain.getContext() as CanvasRenderingContext2D;
  const img = ctx.createImageData(128, 128);
  for (let z = 0; z < 128; z++) for (let x = 0; x < 128; x++) {
    const n = hash(x, z, 83) * 0.22 + landscapeNoise(x / 18, z / 18, 41) * 0.78;
    const c = Math.round(153 + n * 96), i = (z * 128 + x) * 4;
    img.data[i] = c; img.data[i + 1] = c; img.data[i + 2] = c; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); grain.update();
  grain.wrapU = grain.wrapV = 1;
  grain.uScale = grain.vScale = 10;
  const make = (name: string, roughness: number) => {
    const m = new PBRMaterial(name, scene);
    m.albedoColor = Color3.White(); m.metallic = 0; m.roughness = roughness;
    return m;
  };
  const rock = make('landscape-rock', 0.96); rock.albedoTexture = grain;
  const leaves = make('landscape-leaves', 0.92); leaves.backFaceCulling = false;
  const grass = make('landscape-grass', 1); grass.backFaceCulling = false;
  const result = {rock, leaves, grass}; palettes.set(scene, result);
  return result;
}

function geometry(name: string, scene: Scene, pos: number[], idx: number[], colors: number[],
  material: PBRMaterial, uv?: number[]) {
  if (!idx.length) return null;
  const mesh = new Mesh(name, scene), data = new VertexData(), normals: number[] = [];
  VertexData.ComputeNormals(pos, idx, normals);
  data.positions = pos; data.indices = idx; data.normals = normals; data.colors = colors;
  if (uv) data.uvs = uv;
  data.applyToMesh(mesh);
  mesh.material = material; mesh.useVertexColors = true; mesh.hasVertexAlpha = false;
  return mesh;
}

export function shapeMountain(mesh: Mesh, span: number, radius: number, seed: number, scene: Scene) {
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
  const idx = mesh.getIndices();
  if (!pos || !idx) return;
  const colors: number[] = [];
  const peaks = [[-0.22, 0.12, 1.0], [0.19, -0.19, 0.88], [0.37, 0.25, 0.65]];
  for (let k = 0; k < pos.length; k += 3) {
    const x = pos[k] / (span / 2), z = pos[k + 2] / (span / 2);
    const edge = smooth(1 - Math.hypot(x, z));
    const warp = landscapeNoise(x * 3 + 4, z * 3 - 2, seed);
    const xx = x + (warp - 0.5) * 0.16, zz = z + (warp - 0.5) * 0.12;
    let peak = 0;
    for (const [px, pz, height] of peaks) {
      peak = Math.max(peak, height * Math.pow(Math.max(0, 1 - Math.hypot(xx - px, zz - pz) / 0.92), 1.28));
    }
    const ridge = 1 - Math.abs(landscapeNoise(x * 11, z * 11, seed + 11) * 2 - 1);
    const erosion = (ridge - 0.62) * 0.22 + (landscapeNoise(x * 24, z * 24, seed + 5) - 0.5) * 0.09;
    const altitude = Math.max(0, peak + erosion * edge) * edge;
    pos[k + 1] = altitude * radius * 1.8 - 8;
    const moss = smooth((0.34 - altitude) / 0.24);
    const snow = smooth((altitude - 0.59 + (warp - 0.5) * 0.19) / 0.12);
    const v = 0.76 + landscapeNoise(x * 29, z * 29, seed + 9) * 0.4;
    const rock = [0.34, 0.32, 0.29], green = [0.15, 0.22, 0.10], white = [0.76, 0.79, 0.80];
    for (let c = 0; c < 3; c++) {
      const base = rock[c] * (1 - moss) + green[c] * moss;
      colors.push((base * (1 - snow) + white[c] * snow) * v);
    }
    colors.push(1);
  }
  mesh.updateVerticesData(VertexBuffer.PositionKind, pos);
  const normals = new Float32Array(pos.length);
  VertexData.ComputeNormals(pos, idx, normals);
  mesh.setVerticesData(VertexBuffer.NormalKind, normals);
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  mesh.useVertexColors = true; mesh.hasVertexAlpha = false;
  mesh.material = landscapeMaterials(scene).rock; mesh.refreshBoundingInfo();
}

export function paintValleyGround(mesh: Mesh) {
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
  if (!pos) return;
  const colors: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const n = landscapeNoise(pos[i] * 0.025, pos[i + 2] * 0.025, 91);
    const dry = smooth((n - 0.48) * 4);
    colors.push(0.83 + dry * 0.25, 0.97 - dry * 0.17, 0.83 - dry * 0.19, 1);
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  mesh.useVertexColors = true; mesh.hasVertexAlpha = false;
}

// Foliage lobes are solid 3D geometry so the canopy has volume from every angle.
export function makeCrown(scene: Scene, name: string, x: number, y: number, z: number,
  size: number, seed: number, low: boolean) {
  const pos: number[] = [], idx: number[] = [], col: number[] = [];
  const sides = low ? 7 : 10, rows = low ? 4 : 6, lobes = low ? 3 : 5;
  for (let l = 0; l < lobes; l++) {
    const a = l * Math.PI * 2 / lobes;
    const cx = l === 0 ? 0 : Math.cos(a) * size * 0.24;
    const cz = l === 0 ? 0 : Math.sin(a) * size * 0.24;
    const cy = l === 0 ? size * 0.13 : (hash(l, seed, 4) - 0.5) * size * 0.24;
    const base = pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      const phi = -Math.PI / 2 + j * Math.PI / rows;
      for (let i = 0; i <= sides; i++) {
        const theta = i / sides * Math.PI * 2;
        const rough = 0.83 + hash(i % sides, j + l * 9, seed) * 0.32;
        const r = Math.max(0.001, Math.cos(phi)) * size * 0.32 * rough;
        pos.push(cx + Math.cos(theta) * r, cy + Math.sin(phi) * size * 0.28 * rough,
          cz + Math.sin(theta) * r);
        const v = (0.67 + j / rows * 0.38) * (0.82 + rough * 0.18);
        col.push(0.19 * v, 0.32 * v, 0.095 * v, 1);
      }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
      const a = base + j * (sides + 1) + i, b = a + sides + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const mesh = geometry(name, scene, pos, idx, col, landscapeMaterials(scene).leaves)!;
  mesh.position.set(x, y, z);
  return mesh;
}

export function makeConifer(scene: Scene, name: string, height: number, seed: number) {
  const pos: number[] = [], idx: number[] = [], col: number[] = [];
  const sides = 11;
  for (let tier = 0; tier < 5; tier++) {
    const base = pos.length / 3, bottom = height * (0.18 + tier * 0.15);
    const radius = height * (0.30 - tier * 0.042);
    for (let j = 0; j < 4; j++) for (let i = 0; i <= sides; i++) {
      const a = i % sides * Math.PI * 2 / sides + tier * 0.31;
      const rag = 0.75 + hash(i % sides, tier, seed) * 0.37;
      const r = radius * [0.68, 1, 0.43, 0.005][j] * rag;
      const y = bottom + height * [0.015, 0, 0.16, 0.27][j] -
        (j === 1 ? hash(i % sides, tier + 11, seed) * height * 0.04 : 0);
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      const v = 0.72 + j * 0.1 + hash(i % sides, tier + 23, seed) * 0.15;
      col.push(0.095 * v, 0.23 * v, 0.13 * v, 1);
    }
    for (let j = 0; j < 3; j++) for (let i = 0; i < sides; i++) {
      const a = base + j * (sides + 1) + i, b = a + sides + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  return geometry(name, scene, pos, idx, col, landscapeMaterials(scene).leaves)!;
}

// Scattered ground detail is grouped in sectors to keep the number of draw calls bounded.
export function addValleyDetail(scene: Scene, sampleY: (x: number, z: number) => number, low: boolean) {
  const palette = landscapeMaterials(scene);
  let seed = 6071;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let sector = 0; sector < 8; sector++) {
    const rp: number[] = [], ri: number[] = [], rc: number[] = [], ru: number[] = [];
    const gp: number[] = [], gi: number[] = [], gc: number[] = [];
    for (let n = 0; n < (low ? 35 : 70); n++) {
      const a = (sector + rand()) * Math.PI / 4, dist = 79 + rand() * 62;
      const x = Math.cos(a) * dist, z = Math.sin(a) * dist;
      if ((Math.abs(x) < 85 && z > -84 && z < 44) || (Math.abs(x) < 9 && z > 30)) continue;
      const y = sampleY(x, z) - 0.15, size = 0.18 + Math.pow(rand(), 3) * 1.65;
      const base = rp.length / 3, sides = 7;
      for (let j = 0; j < 4; j++) for (let i = 0; i <= sides; i++) {
        const t = i % sides * Math.PI * 2 / sides;
        const r = size * [0.72, 1, 0.76, 0.08][j] * (0.75 + hash(i % sides, j, n + sector * 91) * 0.4);
        rp.push(x + Math.cos(t) * r, y + size * [0, 0.32, 0.68, 0.82][j], z + Math.sin(t) * r * 0.8);
        const v = 0.8 + hash(i % sides, j, n + 17) * 0.28;
        rc.push(0.33 * v, 0.31 * v, 0.27 * v, 1); ru.push(i / sides, j / 3);
      }
      for (let j = 0; j < 3; j++) for (let i = 0; i < sides; i++) {
        const a = base + j * (sides + 1) + i, b = a + sides + 1;
        ri.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    for (let n = 0; n < (low ? 100 : 240); n++) {
      const a = (sector + rand()) * Math.PI / 4, dist = 77 + rand() * 45;
      const x = Math.cos(a) * dist, z = Math.sin(a) * dist;
      if ((Math.abs(x) < 84 && z > -83 && z < 43) || (Math.abs(x) < 9 && z > 30)) continue;
      const y = sampleY(x, z) - 0.06;
      for (let b = 0; b < 5; b++) {
        const t = rand() * Math.PI * 2, dx = Math.cos(t), dz = Math.sin(t);
        const h = 0.16 + rand() * 0.37, w = 0.025 + rand() * 0.025;
        const k = gp.length / 3, bx = x + dx * 0.12, bz = z + dz * 0.12;
        gp.push(bx - dz * w, y, bz + dx * w, bx + dz * w, y, bz - dx * w,
          bx + dx * h * 0.42, y + h, bz + dz * h * 0.42);
        gi.push(k, k + 1, k + 2);
        gc.push(0.08, 0.13, 0.045, 1, 0.08, 0.13, 0.045, 1, 0.25, 0.34, 0.11, 1);
      }
    }
    const rocks = geometry('valley-rocks-' + sector, scene, rp, ri, rc, palette.rock, ru);
    if (rocks) rocks.convertToFlatShadedMesh();
    geometry('valley-grass-' + sector, scene, gp, gi, gc, palette.grass);
  }
}
