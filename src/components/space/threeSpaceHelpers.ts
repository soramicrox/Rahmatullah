import * as THREE from 'three';
import type {PlanetTextureKind} from './solarPhysics';

export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

export function detectLikelyMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const smallViewport = Math.min(window.innerWidth || 1024, window.innerHeight || 768) < 768;
  return coarse || smallViewport;
}

export function createGlowTexture(
  innerColor = 'rgba(255,255,255,1)',
  midColor = 'rgba(196,181,253,0.45)',
  outerColor = 'rgba(0,0,0,0)',
  size = 128,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.28, midColor);
    grad.addColorStop(0.68, outerColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSharpStarTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.16, 'rgba(255,255,255,0.94)');
    grad.addColorStop(0.36, 'rgba(226,232,240,0.28)');
    grad.addColorStop(0.7, 'rgba(196,181,253,0.05)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStarFlareTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size * 0.5;
    ctx.clearRect(0, 0, size, size);

    // Wide soft atmospheric corona glow
    const outer = ctx.createRadialGradient(c, c, 0, c, c, c);
    outer.addColorStop(0.0, 'rgba(255,255,255,0.95)');
    outer.addColorStop(0.14, 'rgba(255,248,230,0.58)');
    outer.addColorStop(0.38, 'rgba(255,230,185,0.16)');
    outer.addColorStop(0.75, 'rgba(255,220,170,0.03)');
    outer.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, size, size);

    // Subtle horizontal anamorphic & 4-point optical lens flare streaks
    ctx.globalCompositeOperation = 'lighter';
    const drawStreak = (rx: number, ry: number, angle: number, alpha: number) => {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(angle);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`);
      g.addColorStop(0.35, `rgba(255,246,220,${(alpha * 0.45).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawStreak(size * 0.49, size * 0.022, 0, 0.52);
    drawStreak(size * 0.36, size * 0.016, Math.PI * 0.5, 0.34);
    drawStreak(size * 0.24, size * 0.011, Math.PI * 0.25, 0.14);
    drawStreak(size * 0.24, size * 0.011, -Math.PI * 0.25, 0.14);
    ctx.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createZodiacalGlowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(254, 249, 195, 0.34)');
    grad.addColorStop(0.22, 'rgba(253, 224, 71, 0.16)');
    grad.addColorStop(0.55, 'rgba(251, 191, 36, 0.05)');
    grad.addColorStop(0.85, 'rgba(245, 158, 11, 0.015)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSpiralGalaxyNebulaTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const maxR = size * 0.49;

    ctx.clearRect(0, 0, size, size);

    const diskGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
    diskGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.98)');
    diskGrad.addColorStop(0.11, 'rgba(254, 249, 195, 0.88)');
    diskGrad.addColorStop(0.24, 'rgba(217, 159, 92, 0.52)');
    diskGrad.addColorStop(0.45, 'rgba(139, 92, 246, 0.34)');
    diskGrad.addColorStop(0.72, 'rgba(79, 70, 229, 0.18)');
    diskGrad.addColorStop(0.92, 'rgba(59, 130, 246, 0.06)');
    diskGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = diskGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.55);
    ctx.scale(1.48, 0.76);
    const barGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.16);
    barGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    barGrad.addColorStop(0.35, 'rgba(254, 243, 199, 0.72)');
    barGrad.addColorStop(0.75, 'rgba(217, 119, 6, 0.25)');
    barGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const rand = mulberry32(42071);
    const worldToPx = maxR / 330;
    ctx.globalCompositeOperation = 'lighter';
    for (let arm = 0; arm < 4; arm++) {
      const baseBranch = (arm / 4) * Math.PI * 2;
      const steps = 110;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1);
        const rWorld = 24 + t * 288;
        const angle = baseBranch + rWorld * 0.021;
        const px = cx + Math.cos(angle) * rWorld * worldToPx;
        const py = cy + Math.sin(angle) * rWorld * worldToPx;
        const puffR = (38 + t * 26) * (0.85 + rand() * 0.35);

        const g = ctx.createRadialGradient(px, py, 0, px, py, puffR);
        if (t < 0.3) {
          g.addColorStop(0, 'rgba(254, 243, 199, 0.16)');
          g.addColorStop(0.5, 'rgba(217, 119, 6, 0.08)');
        } else if (t < 0.65) {
          g.addColorStop(
            0,
            arm % 2 === 0 ? 'rgba(196, 181, 253, 0.14)' : 'rgba(253, 230, 138, 0.12)',
          );
          g.addColorStop(0.5, 'rgba(139, 92, 246, 0.06)');
        } else {
          g.addColorStop(0, 'rgba(147, 197, 253, 0.11)');
          g.addColorStop(0.55, 'rgba(124, 58, 237, 0.05)');
        }
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let s = 0; s < 36; s++) {
      const t = s / 35;
      const rWorld = 104 + t * 134;
      const angle = -0.65 + (t - 0.49) * 0.52;
      const px = cx + Math.cos(angle) * rWorld * worldToPx;
      const py = cy + Math.sin(angle) * rWorld * worldToPx;
      const puffR = 34;
      const g = ctx.createRadialGradient(px, py, 0, px, py, puffR);
      g.addColorStop(0, 'rgba(191, 219, 254, 0.14)');
      g.addColorStop(0.55, 'rgba(167, 139, 250, 0.06)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, puffR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSpiralDustLaneTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const maxR = size * 0.48;
    const worldToPx = maxR / 320;
    const rand = mulberry32(88317);

    ctx.clearRect(0, 0, size, size);

    for (let arm = 0; arm < 4; arm++) {
      const baseBranch = (arm / 4) * Math.PI * 2;
      const steps = 135;
      for (let s = 0; s < steps; s++) {
        const t = s / (steps - 1);
        const rWorld = 28 + t * 265;
        const angle = baseBranch + rWorld * 0.021 - 0.22 + (rand() - 0.5) * 0.12;
        const px = cx + Math.cos(angle) * rWorld * worldToPx;
        const py = cy + Math.sin(angle) * rWorld * worldToPx;
        const puffR = (16 + t * 22) * (0.75 + rand() * 0.5);
        const alpha = (1 - t * 0.55) * 0.22;

        const g = ctx.createRadialGradient(px, py, 0, px, py, puffR);
        g.addColorStop(0, `rgba(42, 22, 10, ${alpha.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(68, 36, 17, ${(alpha * 0.55).toFixed(3)})`);
        g.addColorStop(1, 'rgba(28, 14, 6, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random generator for consistent procedural planet maps
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hash3i(ix: number, iy: number, iz: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647) + seed;
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function noise3D(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);

  const n000 = hash3i(ix, iy, iz, seed);
  const n100 = hash3i(ix + 1, iy, iz, seed);
  const n010 = hash3i(ix, iy + 1, iz, seed);
  const n110 = hash3i(ix + 1, iy + 1, iz, seed);
  const n001 = hash3i(ix, iy, iz + 1, seed);
  const n101 = hash3i(ix + 1, iy, iz + 1, seed);
  const n011 = hash3i(ix, iy + 1, iz + 1, seed);
  const n111 = hash3i(ix + 1, iy + 1, iz + 1, seed);

  const nx00 = lerpNum(n000, n100, fx);
  const nx10 = lerpNum(n010, n110, fx);
  const nx01 = lerpNum(n001, n101, fx);
  const nx11 = lerpNum(n011, n111, fx);

  const nxy0 = lerpNum(nx00, nx10, fy);
  const nxy1 = lerpNum(nx01, nx11, fy);

  return lerpNum(nxy0, nxy1, fz);
}

function fbm3D(x: number, y: number, z: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.52;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise3D(x * freq, y * freq, z * freq, seed + o * 1013);
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return sum / norm;
}

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  const u = clamp01(t);
  return [
    Math.round(a[0] + (b[0] - a[0]) * u),
    Math.round(a[1] + (b[1] - a[1]) * u),
    Math.round(a[2] + (b[2] - a[2]) * u),
  ];
}

export interface PlanetSurfaceMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  roughness: number;
  metalness: number;
  bumpScale: number;
}

export interface PlanetSurfaceOptions {
  kind: PlanetTextureKind;
  baseColorHex: string;
  seedKey?: string;
  habitableZone?: boolean;
  earthLike?: boolean;
  width?: number;
  height?: number;
  maxAnisotropy?: number;
}

export function createPlanetSurfaceMaps({
  kind,
  baseColorHex,
  seedKey,
  habitableZone = false,
  earthLike = false,
  width = 384,
  height = 192,
  maxAnisotropy = 4,
}: PlanetSurfaceOptions): PlanetSurfaceMaps {
  const seed = hashString(`${kind}:${baseColorHex}:${seedKey ?? kind}`);
  const rand = mulberry32(seed);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const albedoCtx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const roughCtx = roughCanvas.getContext('2d');

  if (!albedoCtx || !bumpCtx || !roughCtx) {
    const fallback = new THREE.CanvasTexture(albedoCanvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    const fallbackLinear = new THREE.CanvasTexture(bumpCanvas);
    fallbackLinear.colorSpace = THREE.NoColorSpace;
    return {
      map: fallback,
      bumpMap: fallbackLinear,
      roughnessMap: fallbackLinear,
      roughness: 0.75,
      metalness: 0.05,
      bumpScale: 0.03,
    };
  }

  const albedoImg = albedoCtx.createImageData(width, height);
  const bumpImg = bumpCtx.createImageData(width, height);
  const roughImg = roughCtx.createImageData(width, height);
  const aData = albedoImg.data;
  const bData = bumpImg.data;
  const rData = roughImg.data;

  // Natural NASA-grade reference tones
  const baseRgb = hexToRgb(baseColorHex);
  const isHabitableOceanWorld =
    kind === 'earth' || (earthLike && habitableZone);
  const isGenericRocky =
    kind === 'mercury' || kind === 'moon' || kind === 'rock' || kind === 'custom';

  // Seeded mineral palette for unique exoplanets & rocky worlds
  const variantRoll = rand();
  const exoOceanDeep: [number, number, number] =
    kind === 'earth'
      ? [11, 46, 86]
      : variantRoll < 0.33
        ? [13, 52, 92]
        : variantRoll < 0.66
          ? [16, 62, 88]
          : [22, 48, 82];
  const exoOceanShallow: [number, number, number] =
    kind === 'earth' ? [26, 98, 138] : [28, 108, 136];
  const exoLandLow: [number, number, number] =
    kind === 'earth'
      ? [47, 94, 52]
      : variantRoll < 0.35
        ? [62, 98, 60]
        : variantRoll < 0.7
          ? [96, 84, 52]
          : [78, 66, 56];
  const exoLandHigh: [number, number, number] =
    kind === 'earth' ? [126, 108, 76] : [132, 114, 90];
  const exoMountain: [number, number, number] = [122, 115, 108];

  // For unique rocky exoplanets: desaturate & shift toward natural silicate/basalt/ochre tones
  const neutralStone: [number, number, number] = [116, 114, 110];
  const rockyTone = lerpRgb(baseRgb, neutralStone, kind === 'mercury' ? 0.45 : 0.34);
  const rockyDark = lerpRgb(rockyTone, [34, 34, 38], 0.56);
  const rockyLight = lerpRgb(rockyTone, [188, 182, 174], 0.38);

  // Precompute spherical craters for cratered worlds
  const craters: Array<{
    cx: number;
    cy: number;
    cz: number;
    angRadius: number;
    depth: number;
  }> = [];
  if (
    kind === 'mercury' ||
    kind === 'moon' ||
    kind === 'mars' ||
    kind === 'rock' ||
    kind === 'pluto' ||
    kind === 'custom'
  ) {
    const craterCount =
      kind === 'mercury' || kind === 'moon' ? 68 : kind === 'mars' ? 38 : 44;
    for (let c = 0; c < craterCount; c++) {
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      craters.push({
        cx: Math.sin(ph) * Math.cos(th),
        cy: Math.cos(ph),
        cz: Math.sin(ph) * Math.sin(th),
        angRadius: 0.045 + Math.pow(rand(), 2.1) * 0.19,
        depth: 0.45 + rand() * 0.55,
      });
    }
  }

  // Precompute sinusoidal latitude tables for fast seamless 3D noise projection
  const cosPhiArr = new Float32Array(height);
  const sinPhiArr = new Float32Array(height);
  const latNormArr = new Float32Array(height);
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const phi = v * Math.PI;
    cosPhiArr[y] = Math.cos(phi);
    sinPhiArr[y] = Math.sin(phi);
    latNormArr[y] = Math.abs(v - 0.5) * 2; // 0 equator .. 1 poles
  }

  const cosThetaArr = new Float32Array(width);
  const sinThetaArr = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const theta = ((x + 0.5) / width) * Math.PI * 2;
    cosThetaArr[x] = Math.cos(theta);
    sinThetaArr[x] = Math.sin(theta);
  }

  const seaLevel = kind === 'earth' ? 0.49 : 0.44 + (rand() - 0.5) * 0.12;
  const bandWarpStrength =
    kind === 'jupiter' ? 0.24 : kind === 'saturn' ? 0.11 : kind === 'venus' ? 0.28 : 0.16;

  for (let y = 0; y < height; y++) {
    const sy = sinPhiArr[y];
    const ny = cosPhiArr[y];
    const latAbs = latNormArr[y];
    const v = (y + 0.5) / height;

    for (let x = 0; x < width; x++) {
      const nx = sy * cosThetaArr[x];
      const nz = sy * sinThetaArr[x];
      const pIdx = (y * width + x) * 4;

      let rgb: [number, number, number] = [140, 140, 140];
      let bumpVal = 0.5;
      let roughVal = 0.85;

      if (kind === 'sun') {
        const gran = fbm3D(nx * 7.5, ny * 7.5, nz * 7.5, seed, 4);
        const flare = fbm3D(nx * 3.2 + 2.1, ny * 3.2, nz * 3.2, seed + 51, 3);
        const heat = clamp01(gran * 0.65 + flare * 0.45);
        rgb = lerpRgb([214, 92, 18], [255, 244, 198], clamp01((heat - 0.22) * 1.45));
        bumpVal = heat;
        roughVal = 0.9;
      } else if (isHabitableOceanWorld) {
        const cont = fbm3D(nx * 2.15, ny * 2.15, nz * 2.15, seed, 4);
        const detail = fbm3D(nx * 6.8, ny * 6.8, nz * 6.8, seed + 77, 3);
        const elev = cont * 0.74 + detail * 0.26;
        const polarEdge = (kind === 'earth' ? 0.83 : 0.78) + (detail - 0.5) * 0.1;

        if (latAbs > polarEdge) {
          // Polar ice caps
          rgb = lerpRgb([216, 226, 236], [240, 245, 250], detail);
          bumpVal = 0.55 + detail * 0.2;
          roughVal = 0.58;
        } else if (elev < seaLevel) {
          // Ocean depth variation
          const depthT = clamp01((seaLevel - elev) / 0.24);
          rgb = lerpRgb(exoOceanShallow, exoOceanDeep, depthT);
          bumpVal = 0.18;
          roughVal = 0.24; // Subtle ocean specular glint!
        } else {
          // Continents: biome gradient by latitude & elevation
          const landT = clamp01((elev - seaLevel) / 0.3);
          const aridBelt = Math.exp(-Math.pow((latAbs - 0.28) / 0.16, 2)) * detail;
          let ground = lerpRgb(exoLandLow, exoLandHigh, clamp01(aridBelt * 1.15 + landT * 0.35));
          if (landT > 0.62) {
            ground = lerpRgb(ground, exoMountain, (landT - 0.62) / 0.38);
          }
          rgb = ground;
          bumpVal = 0.38 + landT * 0.58;
          roughVal = 0.82 + landT * 0.12;
        }
      } else if (kind === 'mars') {
        const macro = fbm3D(nx * 2.4, ny * 2.4, nz * 2.4, seed, 4);
        const micro = fbm3D(nx * 8.2, ny * 8.2, nz * 8.2, seed + 33, 3);
        let h = macro * 0.68 + micro * 0.32;

        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const dot = clamp01(nx * cr.cx + ny * cr.cy + nz * cr.cz);
          const dist = Math.acos(dot);
          if (dist < cr.angRadius * 1.35) {
            const u = dist / cr.angRadius;
            if (u < 0.85) {
              h -= (1 - (u / 0.85) * (u / 0.85)) * 0.18 * cr.depth;
            } else {
              const rim = Math.exp(-Math.pow((u - 0.98) / 0.18, 2));
              h += rim * 0.13 * cr.depth;
            }
          }
        }
        h = clamp01(h);

        if (latAbs > 0.88 + (micro - 0.5) * 0.06) {
          rgb = [228, 224, 218];
          bumpVal = 0.6;
          roughVal = 0.68;
        } else {
          // Dark basaltic plains vs rusty dusty highlands
          const basalt = lerpRgb([96, 48, 32], [164, 82, 46], clamp01(h * 1.35));
          rgb = lerpRgb(basalt, [198, 126, 78], clamp01((h - 0.52) * 1.7));
          bumpVal = h;
          roughVal = 0.92;
        }
      } else if (
        kind === 'jupiter' ||
        kind === 'saturn' ||
        kind === 'venus' ||
        kind === 'uranus' ||
        kind === 'neptune'
      ) {
        const turb = fbm3D(nx * 3.8, ny * 5.2, nz * 3.8, seed, 4);
        const fine = fbm3D(nx * 9.5, ny * 9.5, nz * 9.5, seed + 91, 3);
        const warpedV = clamp01(v + (turb - 0.5) * bandWarpStrength + (fine - 0.5) * 0.04);

        if (kind === 'jupiter') {
          const bandWave =
            Math.sin(warpedV * Math.PI * 13.5) * 0.5 +
            Math.sin(warpedV * Math.PI * 26.0 + turb * 2.2) * 0.28 +
            (fine - 0.5) * 0.35;
          const tBand = clamp01(bandWave * 0.5 + 0.5);
          rgb = lerpRgb([138, 86, 52], [224, 206, 182], tBand);
          if (warpedV > 0.42 && warpedV < 0.56) {
            rgb = lerpRgb(rgb, [176, 108, 62], 0.45);
          }
          // Polar darkening
          if (latAbs > 0.72) {
            rgb = lerpRgb(rgb, [106, 98, 92], (latAbs - 0.72) / 0.28 * 0.65);
          }
          // Great Red Spot near southern tropical belt
          const u = (x + 0.5) / width;
          const dxSpot = ((u - 0.62 + 1.5) % 1 - 0.5) * 5.2;
          const dySpot = (v - 0.63) * 13.5;
          const spotR = Math.hypot(dxSpot, dySpot);
          if (spotR < 1.15) {
            const swirl = Math.cos(spotR * Math.PI * 2) * 0.15;
            const spotBlend = clamp01(1 - spotR / 1.12);
            const spotRgb = lerpRgb([184, 82, 52], [224, 148, 112], clamp01(0.4 + swirl));
            rgb = lerpRgb(rgb, spotRgb, spotBlend * 0.92);
          }
          bumpVal = 0.46 + tBand * 0.14;
          roughVal = 0.62;
        } else if (kind === 'saturn') {
          const band = Math.sin(warpedV * Math.PI * 11.0) * 0.5 + 0.5;
          rgb = lerpRgb([178, 152, 108], [224, 206, 168], clamp01(band * 0.78 + fine * 0.22));
          if (latAbs > 0.76) {
            rgb = lerpRgb(rgb, [138, 142, 130], ((latAbs - 0.76) / 0.24) * 0.55);
          }
          bumpVal = 0.48 + band * 0.08;
          roughVal = 0.6;
        } else if (kind === 'venus') {
          const chevron = Math.sin(warpedV * Math.PI * 6.5 + Math.abs(nx) * 1.4) * 0.5 + 0.5;
          rgb = lerpRgb([188, 154, 98], [234, 218, 178], clamp01(chevron * 0.65 + turb * 0.35));
          bumpVal = 0.45 + turb * 0.15;
          roughVal = 0.72;
        } else if (kind === 'uranus') {
          const haze = Math.sin(warpedV * Math.PI * 5.0) * 0.5 + 0.5;
          rgb = lerpRgb([124, 188, 198], [172, 216, 222], clamp01(haze * 0.5 + fine * 0.35));
          bumpVal = 0.5;
          roughVal = 0.52;
        } else {
          // Neptune
          const band = Math.sin(warpedV * Math.PI * 8.0) * 0.5 + 0.5;
          rgb = lerpRgb([46, 84, 168], [88, 138, 218], clamp01(band * 0.6 + turb * 0.4));
          if (fine > 0.72 && latAbs < 0.65) {
            rgb = lerpRgb(rgb, [212, 228, 248], (fine - 0.72) * 2.4);
          }
          bumpVal = 0.48 + fine * 0.08;
          roughVal = 0.5;
        }
      } else if (kind === 'io') {
        const sulfur = fbm3D(nx * 3.4, ny * 3.4, nz * 3.4, seed, 4);
        const caldera = fbm3D(nx * 10.5, ny * 10.5, nz * 10.5, seed + 19, 3);
        rgb = lerpRgb([196, 158, 52], [226, 212, 118], sulfur);
        if (caldera > 0.68) {
          rgb = lerpRgb(rgb, [146, 46, 26], clamp01((caldera - 0.68) * 3.2));
        } else if (caldera < 0.27) {
          rgb = lerpRgb(rgb, [46, 36, 32], 0.7);
        }
        bumpVal = sulfur * 0.65 + caldera * 0.35;
        roughVal = 0.86;
      } else if (kind === 'europa' || kind === 'ice') {
        const iceBase = fbm3D(nx * 2.8, ny * 2.8, nz * 2.8, seed, 4);
        const ridgeA = Math.abs(fbm3D(nx * 7.5, ny * 7.5, nz * 7.5, seed + 29, 3) - 0.5);
        const ridgeB = Math.abs(fbm3D(nx * 11.2 + 1.3, ny * 11.2, nz * 11.2, seed + 71, 2) - 0.5);
        const crack = clamp01(1 - Math.min(ridgeA, ridgeB) * 18);
        const tintIce =
          kind === 'europa'
            ? lerpRgb([194, 200, 206], [228, 232, 236], iceBase)
            : lerpRgb(lerpRgb(baseRgb, [175, 206, 224], 0.65), [228, 238, 246], iceBase);
        const crackColor: [number, number, number] =
          kind === 'europa' ? [146, 98, 68] : [108, 156, 186];
        rgb = lerpRgb(tintIce, crackColor, crack * 0.72);
        bumpVal = clamp01(0.55 + iceBase * 0.25 - crack * 0.35);
        roughVal = 0.34 + crack * 0.38;
      } else if (kind === 'titan') {
        const haze = fbm3D(nx * 2.6, ny * 4.2, nz * 2.6, seed, 4);
        const band = Math.sin(v * Math.PI * 5 + haze * 1.6) * 0.5 + 0.5;
        rgb = lerpRgb([168, 108, 44], [218, 168, 92], clamp01(band * 0.6 + haze * 0.4));
        bumpVal = 0.5;
        roughVal = 0.68;
      } else if (kind === 'pluto') {
        const terrain = fbm3D(nx * 3.1, ny * 3.1, nz * 3.1, seed, 4);
        const micro = fbm3D(nx * 8.4, ny * 8.4, nz * 8.4, seed + 41, 3);
        let h = terrain * 0.68 + micro * 0.32;
        rgb = lerpRgb([108, 78, 62], [198, 184, 168], h);
        // Tombaugh Regio bright nitrogen-ice heart
        const u = (x + 0.5) / width;
        const dxH = ((u - 0.55 + 1.5) % 1 - 0.5) * 4.4;
        const dyH = (v - 0.52) * 5.8;
        const distH = Math.hypot(dxH, dyH);
        if (distH < 1.0) {
          const blend = clamp01(1 - distH);
          rgb = lerpRgb(rgb, [232, 228, 222], blend * 0.85);
          h = lerpNum(h, 0.42, blend * 0.6);
        }
        bumpVal = h;
        roughVal = 0.78;
      } else {
        // Unique seeded rocky exoplanets, Mercury, Moon, Asteroids
        const macro = fbm3D(nx * 2.6, ny * 2.6, nz * 2.6, seed, 4);
        const micro = fbm3D(nx * 9.2, ny * 9.2, nz * 9.2, seed + 61, 3);
        let h = macro * 0.64 + micro * 0.36;

        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const dot = clamp01(nx * cr.cx + ny * cr.cy + nz * cr.cz);
          const dist = Math.acos(dot);
          if (dist < cr.angRadius * 1.4) {
            const u = dist / cr.angRadius;
            if (u < 0.84) {
              h -= (1 - (u / 0.84) * (u / 0.84)) * 0.24 * cr.depth;
            } else {
              const rim = Math.exp(-Math.pow((u - 0.98) / 0.19, 2));
              h += rim * 0.16 * cr.depth;
            }
          }
        }
        h = clamp01(h);

        // Optional thin ice caps or warm mineral bands for non-Earth habitable-zone worlds
        if (habitableZone && latAbs > 0.8) {
          rgb = lerpRgb(rockyLight, [224, 232, 238], (latAbs - 0.8) / 0.2);
          roughVal = 0.65;
        } else {
          rgb = h < 0.45
            ? lerpRgb(rockyDark, rockyTone, h / 0.45)
            : lerpRgb(rockyTone, rockyLight, (h - 0.45) / 0.55);
          roughVal = isGenericRocky ? 0.88 + (1 - h) * 0.08 : 0.86;
        }
        bumpVal = h;
      }

      aData[pIdx] = rgb[0];
      aData[pIdx + 1] = rgb[1];
      aData[pIdx + 2] = rgb[2];
      aData[pIdx + 3] = 255;

      const bByte = Math.round(clamp01(bumpVal) * 255);
      bData[pIdx] = bByte;
      bData[pIdx + 1] = bByte;
      bData[pIdx + 2] = bByte;
      bData[pIdx + 3] = 255;

      const rByte = Math.round(clamp01(roughVal) * 255);
      rData[pIdx] = rByte;
      rData[pIdx + 1] = rByte;
      rData[pIdx + 2] = rByte;
      rData[pIdx + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  const isGasOrIceGiant =
    kind === 'jupiter' ||
    kind === 'saturn' ||
    kind === 'uranus' ||
    kind === 'neptune' ||
    kind === 'venus' ||
    kind === 'titan';

  return {
    map,
    bumpMap,
    roughnessMap,
    roughness: isGasOrIceGiant ? 0.72 : 1.0, // roughnessMap modulates material roughness directly
    metalness: kind === 'mercury' || kind === 'rock' ? 0.08 : 0.03,
    bumpScale:
      kind === 'mars'
        ? 0.075
        : isGenericRocky
          ? 0.068
          : isHabitableOceanWorld
            ? 0.048
            : isGasOrIceGiant
              ? 0.012
              : 0.045,
  };
}

export function createPlanetTexture(
  kind: PlanetTextureKind,
  baseColorHex: string,
): THREE.CanvasTexture {
  const {map, bumpMap, roughnessMap} = createPlanetSurfaceMaps({
    kind,
    baseColorHex,
    width: 256,
    height: 128,
  });
  bumpMap.dispose();
  roughnessMap.dispose();
  return map;
}

export function createEarthCloudTexture(
  seedKey = 'earth',
  coverage = 0.48,
  width = 384,
  height = 192,
): THREE.CanvasTexture {
  const seed = hashString(`clouds:${seedKey}`);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(width, height);
    const data = img.data;
    const threshold = 1 - coverage;

    for (let y = 0; y < height; y++) {
      const phi = ((y + 0.5) / height) * Math.PI;
      const sy = Math.sin(phi);
      const ny = Math.cos(phi);
      for (let x = 0; x < width; x++) {
        const theta = ((x + 0.5) / width) * Math.PI * 2;
        const nx = sy * Math.cos(theta);
        const nz = sy * Math.sin(theta);

        // Gently stretch horizontally into cyclone/trade-wind swirls
        const swirl = fbm3D(nx * 2.7, ny * 4.4, nz * 2.7, seed, 4);
        const wisp = fbm3D(nx * 6.4 + swirl * 1.4, ny * 7.2, nz * 6.4, seed + 173, 3);
        const density = clamp01((swirl * 0.62 + wisp * 0.38 - threshold) / (1 - threshold));
        const alpha = Math.round(Math.pow(density, 1.35) * 232);

        const idx = (y * width + x) * 4;
        data[idx] = 248;
        data[idx + 1] = 250;
        data[idx + 2] = 255;
        data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createRingTexture(tintHex = '#e6d4a3'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, 32);
    const base = hexToRgb(tintHex);
    const innerTint = lerpRgb(base, [145, 128, 102], 0.45);
    const outerTint = lerpRgb(base, [238, 228, 206], 0.3);

    for (let x = 0; x < size; x++) {
      const u = x / size;
      // C-ring (faint inner), B-ring (dense), Cassini Division (~0.60..0.66), A-ring, Encke gap (~0.84)
      let density = 1.0;
      if (u < 0.18) {
        density = 0.25 + (u / 0.18) * 0.35;
      } else if (Math.abs(u - 0.625) < 0.036) {
        density = 0.03; // Crisp Cassini division
      } else if (Math.abs(u - 0.84) < 0.012) {
        density = 0.06; // Encke gap
      }
      const edgeFade = Math.sin(clamp01(u) * Math.PI);
      const fineBands =
        0.72 +
        0.18 * Math.sin(u * 94) +
        0.1 * Math.cos(u * 215);
      const alpha = clamp01(edgeFade * density * fineBands * 0.92);
      const c = lerpRgb(innerTint, outerTint, clamp01(u * 1.1));
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFresnelAtmosphereMaterial(
  colorHex: string,
  intensity = 1.15,
  power = 3.6,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color(colorHex)},
      uStarWorldPos: {value: new THREE.Vector3(0, 0, 0)},
      uSecondaryStarWorldPos: {value: new THREE.Vector3(0, 0, 0)},
      uHasSecondaryStar: {value: 0.0},
      uIntensity: {value: intensity},
      uPower: {value: power},
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uStarWorldPos;
      uniform vec3 uSecondaryStarWorldPos;
      uniform float uHasSecondaryStar;
      uniform float uIntensity;
      uniform float uPower;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float rim = pow(1.0 - max(dot(N, V), 0.0), uPower);

        vec3 L1 = normalize(uStarWorldPos - vWorldPos);
        float day1 = smoothstep(-0.28, 0.58, dot(N, L1));

        float day = day1;
        if (uHasSecondaryStar > 0.5) {
          vec3 L2 = normalize(uSecondaryStarWorldPos - vWorldPos);
          float day2 = smoothstep(-0.28, 0.58, dot(N, L2));
          day = max(day1, day2 * 0.85);
        }

        // Keep slight twilight rim scatter on night limb while shining clearly on lit limb
        float sunWeight = mix(0.08, 1.0, day);
        float alpha = clamp(rim * uIntensity * sunWeight, 0.0, 0.92);
        vec3 finalCol = uColor * (0.75 + 0.55 * day);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

export function createTwinklingStarfieldMaterial(
  baseOpacity = 0.78,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uPixelRatio: {value: 1},
      uOpacity: {value: baseOpacity},
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = aColor;
        float tw = 0.72 + 0.28 * sin(uTime * aSpeed + aPhase);
        vTwinkle = tw;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (0.9 + 0.14 * tw), 1.0, 7.5);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = smoothstep(0.32, 0.02, d);
        float halo = smoothstep(0.5, 0.08, d) * 0.42;
        float alpha = (core + halo) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor * (0.9 + 0.35 * core), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export function createCrackEmissiveTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    const rand = mulberry32(9973);
    for (let i = 0; i < 24; i++) {
      let x = rand() * w;
      let y = 14 + rand() * (h - 28);
      ctx.beginPath();
      ctx.moveTo(x, y);
      const segs = 5 + Math.floor(rand() * 5);
      for (let s = 0; s < segs; s++) {
        x += (rand() - 0.35) * 28;
        y += (rand() - 0.5) * 22;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 3 === 0 ? '#fef08a' : '#f97316';
      ctx.lineWidth = i % 4 === 0 ? 2.6 : 1.5;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 4.2;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createRocketMeshGroup(
  variant: 'explorer' | 'small_destroyer' | 'nuclear' = 'explorer',
): THREE.Group {
  const group = new THREE.Group();

  const hullColor =
    variant === 'nuclear'
      ? '#1e293b'
      : variant === 'small_destroyer'
        ? '#475569'
        : '#e2e8f0';
  const noseColor =
    variant === 'nuclear'
      ? '#fbbf24'
      : variant === 'small_destroyer'
        ? '#f97316'
        : '#38bdf8';
  const accentColor =
    variant === 'nuclear'
      ? '#dc2626'
      : variant === 'small_destroyer'
        ? '#ef4444'
        : '#4c1d95';
  const plumeColor =
    variant === 'nuclear'
      ? '#fef08a'
      : variant === 'small_destroyer'
        ? '#fb923c'
        : '#7dd3fc';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    metalness: 0.65,
    roughness: 0.25,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: noseColor,
    metalness: 0.4,
    roughness: 0.32,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.45,
    roughness: 0.35,
  });
  const plumeMat = new THREE.MeshBasicMaterial({
    color: plumeColor,
    transparent: true,
    opacity: 0.92,
  });

  const radiusScale = variant === 'nuclear' ? 1.38 : variant === 'small_destroyer' ? 1.12 : 0.95;
  const lenScale = variant === 'nuclear' ? 1.28 : 1.0;

  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95 * radiusScale, 1.05 * radiusScale, 4.2 * lenScale, 14),
    bodyMat,
  );
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.98 * radiusScale, 2.2 * lenScale, 14),
    noseMat,
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 3.15 * lenScale;
  group.add(nose);

  if (variant !== 'explorer') {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06 * radiusScale, 1.06 * radiusScale, 0.55, 14),
      accentMat,
    );
    band.rotation.x = Math.PI / 2;
    band.position.z = 1.65 * lenScale;
    group.add(band);
  }

  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6 * radiusScale, 0.85 * radiusScale, 0.9, 12),
    accentMat,
  );
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = -2.45 * lenScale;
  group.add(nozzle);

  const plume = new THREE.Mesh(
    new THREE.ConeGeometry(0.75 * radiusScale, variant === 'nuclear' ? 3.2 : 2.4, 12),
    plumeMat,
  );
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -3.9 * lenScale;
  plume.name = 'thrusterPlume';
  group.add(plume);

  const finGeo = new THREE.BoxGeometry(0.16, 1.25 * radiusScale, 1.4);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(finGeo, accentMat);
    const angle = (i * Math.PI) / 2;
    fin.position.set(
      Math.cos(angle) * 1.15 * radiusScale,
      Math.sin(angle) * 1.15 * radiusScale,
      -1.55 * lenScale,
    );
    fin.rotation.z = angle + Math.PI / 2;
    group.add(fin);
  }

  return group;
}

const hotTint = new THREE.Color('#ff4500');
const coldTint = new THREE.Color('#7dd3fc');
const neutralTint = new THREE.Color('#ffffff');
const crackedTint = new THREE.Color('#fecaca');

export function applyTemperatureAppearance(
  mat: THREE.MeshStandardMaterial,
  baseTempC: number,
  currentTempC: number,
  crackEmissiveTex?: THREE.Texture | null,
  hpPercent = 100,
): void {
  const isCracked = hpPercent <= 55;

  if (currentTempC >= 180) {
    const t = Math.min(1, (currentTempC - Math.max(120, baseTempC)) / 1200);
    const clampedT = Math.max(0.15, t);
    mat.color.copy(neutralTint).lerp(hotTint, clampedT * 0.75);
    mat.emissiveMap = isCracked && crackEmissiveTex ? crackEmissiveTex : null;
    mat.emissive.set('#ef4444');
    mat.emissiveIntensity = Math.max(0.25 + clampedT * 1.15, isCracked ? 1.4 : 0);
  } else if (currentTempC <= -90 && currentTempC < baseTempC - 25) {
    const t = Math.min(1, (baseTempC - currentTempC) / 260);
    mat.color.copy(neutralTint).lerp(coldTint, t * 0.85);
    mat.emissiveMap = isCracked && crackEmissiveTex ? crackEmissiveTex : null;
    mat.emissive.set(isCracked ? '#f97316' : '#38bdf8');
    mat.emissiveIntensity = isCracked ? 1.2 : 0.12 + t * 0.38;
  } else if (currentTempC >= baseTempC + 60) {
    const t = Math.min(1, (currentTempC - baseTempC) / 600);
    mat.color.copy(neutralTint).lerp(hotTint, t * 0.55);
    mat.emissiveMap = isCracked && crackEmissiveTex ? crackEmissiveTex : null;
    mat.emissive.set('#f97316');
    mat.emissiveIntensity = Math.max(t * 0.65, isCracked ? 1.25 : 0);
  } else if (isCracked && crackEmissiveTex) {
    const severity = Math.min(1, (65 - hpPercent) / 55);
    mat.color.copy(neutralTint).lerp(crackedTint, 0.25 + severity * 0.3);
    mat.emissiveMap = crackEmissiveTex;
    mat.emissive.set('#ff5a1f');
    mat.emissiveIntensity = 1.15 + severity * 1.1;
  } else {
    mat.color.copy(neutralTint);
    mat.emissiveMap = null;
    mat.emissive.set('#000000');
    mat.emissiveIntensity = 0;
  }
}

export type BodyColorMode = 'normal' | 'temp' | 'speed' | 'mass';

const modeBlue = new THREE.Color('#38bdf8');
const modeGreen = new THREE.Color('#4ade80');
const modeYellow = new THREE.Color('#facc15');
const modeRed = new THREE.Color('#ef4444');
const modeWhite = new THREE.Color('#f8fafc');
const modeTmp = new THREE.Color();

export function applyBodyColorModeAppearance(
  mat: THREE.MeshStandardMaterial,
  mode: BodyColorMode,
  baseTempC: number,
  currentTempC: number,
  speedKmS: number,
  massEarth: number,
  crackEmissiveTex?: THREE.Texture | null,
  hpPercent = 100,
): void {
  if (mode === 'normal') {
    applyTemperatureAppearance(
      mat,
      baseTempC,
      currentTempC,
      crackEmissiveTex,
      hpPercent,
    );
    return;
  }

  if (mode === 'temp') {
    if (currentTempC <= 0) {
      const t = Math.min(1, Math.max(0, (currentTempC + 220) / 220));
      modeTmp.copy(modeBlue).lerp(modeWhite, t);
    } else if (currentTempC <= 90) {
      const t = currentTempC / 90;
      modeTmp.copy(modeGreen).lerp(modeYellow, t);
    } else {
      const t = Math.min(1, (currentTempC - 90) / 650);
      modeTmp.copy(modeYellow).lerp(modeRed, t);
    }
    mat.color.copy(modeTmp);
    mat.emissiveMap = null;
    mat.emissive.copy(modeTmp);
    mat.emissiveIntensity = currentTempC > 250 ? 0.55 : 0.25;
    return;
  }

  if (mode === 'speed') {
    const t = Math.min(1, Math.max(0, speedKmS / 60));
    if (t < 0.45) {
      modeTmp.copy(modeBlue).lerp(modeGreen, t / 0.45);
    } else if (t < 0.75) {
      modeTmp.copy(modeGreen).lerp(modeYellow, (t - 0.45) / 0.3);
    } else {
      modeTmp.copy(modeYellow).lerp(modeRed, (t - 0.75) / 0.25);
    }
    mat.color.copy(modeTmp);
    mat.emissiveMap = null;
    mat.emissive.copy(modeTmp);
    mat.emissiveIntensity = 0.26;
    return;
  }

  const logM = Math.min(1, Math.max(0, (Math.log10(Math.max(0.001, massEarth)) + 3) / 6));
  if (logM < 0.45) {
    modeTmp.copy(modeGreen).lerp(modeBlue, logM / 0.45);
  } else if (logM < 0.75) {
    modeTmp.copy(modeBlue).lerp(modeYellow, (logM - 0.45) / 0.3);
  } else {
    modeTmp.copy(modeYellow).lerp(modeRed, (logM - 0.75) / 0.25);
  }
  mat.color.copy(modeTmp);
  mat.emissiveMap = null;
  mat.emissive.copy(modeTmp);
  mat.emissiveIntensity = 0.26;
}
