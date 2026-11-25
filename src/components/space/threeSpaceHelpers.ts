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

export function detectMobileSpaceLayout(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth || 1024;
  const h = window.innerHeight || 768;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  return w < 768 || (coarse && Math.min(w, h) < 768) || (w <= 960 && h < 500);
}

export function detectMobileLandscape(): boolean {
  if (typeof window === 'undefined') return false;
  return detectMobileSpaceLayout() && window.innerWidth > window.innerHeight;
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

export function createFilamentNebulaTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const rand = mulberry32(55109);
    const cx = size * 0.5;
    const cy = size * 0.5;
    // Layer wispy overlapping irregular cloud lobes instead of a single round circle
    for (let i = 0; i < 18; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.75) * size * 0.24;
      const lx = cx + Math.cos(ang) * dist;
      const ly = cy + Math.sin(ang) * dist * 0.72;
      const r = size * (0.14 + rand() * 0.2);
      const a = 0.08 + rand() * 0.14;
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      g.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(235,230,255,${(a * 0.45).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soft radial fade mask so edges never clip
    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.48);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.55, 'rgba(255,255,255,0.62)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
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
  exoStyle?: 'lava' | 'hot_jupiter' | 'habitable' | 'rocky' | 'ice';
  hostStarTempK?: number;
  exoTempK?: number;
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
  exoStyle,
  hostStarTempK = 5778,
  exoTempK = 288,
  width = 384,
  height = 192,
  maxAnisotropy = 4,
}: PlanetSurfaceOptions): PlanetSurfaceMaps {
  const seed = hashString(`${kind}:${baseColorHex}:${seedKey ?? kind}:${exoStyle ?? ''}`);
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

  // Natural reference tones for scientifically plausible exoplanets & minor moons
  const baseRgb = hexToRgb(baseColorHex);
  const isLavaWorld = exoStyle === 'lava' || (!earthLike && exoTempK >= 780 && kind !== 'jupiter' && kind !== 'saturn' && kind !== 'neptune' && kind !== 'uranus');
  const isHabitableOceanWorld =
    !isLavaWorld && (exoStyle === 'habitable' || kind === 'earth' || (earthLike && habitableZone));
  const isGenericRocky =
    kind === 'mercury' || kind === 'moon' || kind === 'rock' || kind === 'custom';
  const isCoolRedStar = hostStarTempK < 3950;

  // Seeded mineral palette for unique exoplanets (star-spectrum aware vegetation & mineral crusts)
  const variantRoll = rand();
  const exoOceanDeep: [number, number, number] =
    kind === 'earth'
      ? [11, 46, 86]
      : variantRoll < 0.33
        ? [10, 48, 84]
        : variantRoll < 0.66
          ? [14, 58, 82]
          : [18, 44, 76];
  const exoOceanShallow: [number, number, number] =
    kind === 'earth' ? [26, 98, 138] : [24, 96, 124];
  const exoLandLow: [number, number, number] =
    isCoolRedStar
      ? variantRoll < 0.5
        ? [104, 56, 54] // Red-dwarf dark crimson/amber photosynthetic flora
        : [92, 68, 48]
      : kind === 'earth'
        ? [47, 94, 52]
        : variantRoll < 0.35
          ? [58, 92, 58]
          : variantRoll < 0.7
            ? [96, 84, 52]
            : [78, 66, 56];
  const exoLandHigh: [number, number, number] =
    isCoolRedStar ? [136, 96, 74] : kind === 'earth' ? [126, 108, 76] : [132, 114, 90];
  const exoMountain: [number, number, number] = [122, 115, 108];

  // For unique rocky exoplanets: desaturate & shift toward natural silicate/basalt/ochre tones
  const neutralStone: [number, number, number] =
    kind === 'rock' ? [96, 89, 82] : [114, 111, 106];
  const rockyTone = lerpRgb(
    baseRgb,
    neutralStone,
    kind === 'mercury' ? 0.55 : kind === 'rock' ? 0.72 : 0.42,
  );
  const rockyDark = lerpRgb(rockyTone, [36, 35, 36], 0.58);
  const rockyLight = lerpRgb(rockyTone, [164, 158, 149], 0.38);

  // Precompute spherical craters for cratered worlds + cosine early-out threshold
  const craters: Array<{
    cx: number;
    cy: number;
    cz: number;
    angRadius: number;
    cosLimit14: number;
    cosLimit165: number;
    depth: number;
    isFresh?: boolean;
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
      kind === 'moon' || kind === 'rock'
        ? 105
        : kind === 'mercury'
          ? 76
          : kind === 'mars'
            ? 38
            : 44;
    for (let c = 0; c < craterCount; c++) {
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      const isMicro = (kind === 'moon' || kind === 'rock') && c >= 32;
      const angRadius = isMicro
        ? 0.02 + Math.pow(rand(), 1.8) * 0.048
        : 0.055 + Math.pow(rand(), 2.0) * 0.16;
      craters.push({
        cx: Math.sin(ph) * Math.cos(th),
        cy: Math.cos(ph),
        cz: Math.sin(ph) * Math.sin(th),
        angRadius,
        cosLimit14: Math.cos(angRadius * 1.4),
        cosLimit165: Math.cos(angRadius * 1.65),
        depth: isMicro ? 0.42 + rand() * 0.48 : 0.52 + rand() * 0.48,
        isFresh: !isMicro && c < 8,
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

      if (isLavaWorld) {
        const crust = fbm3D(nx * 3.1, ny * 3.1, nz * 3.1, seed, 5);
        const crackA = Math.abs(fbm3D(nx * 7.8, ny * 7.8, nz * 7.8, seed + 17, 4) - 0.5);
        const crackB = Math.abs(fbm3D(nx * 14.2 + 2.4, ny * 14.2, nz * 14.2, seed + 63, 3) - 0.5);
        const fissure = clamp01(1 - Math.min(crackA, crackB) * 19);
        const pool = clamp01((0.36 - crust) * 3.2);
        const magmaHeat = clamp01(Math.max(fissure * 0.95, pool * 0.85));
        const basaltCol = lerpRgb([24, 21, 22], [68, 52, 46], crust);
        const lavaCol = lerpRgb([180, 36, 14], [255, 216, 92], Math.pow(magmaHeat, 1.35));
        rgb = lerpRgb(basaltCol, lavaCol, magmaHeat);
        bumpVal = clamp01(crust * 0.85 - magmaHeat * 0.4);
        roughVal = lerpNum(0.94, 0.25, magmaHeat);
      } else if (kind === 'sun') {
        const gran = fbm3D(nx * 9.5, ny * 9.5, nz * 9.5, seed, 4);
        const flare = fbm3D(nx * 3.8 + 2.1, ny * 3.8, nz * 3.8, seed + 51, 3);
        const heat = clamp01(gran * 0.65 + flare * 0.45);
        rgb = lerpRgb([214, 92, 18], [255, 244, 198], clamp01((heat - 0.2) * 1.5));
        bumpVal = heat;
        roughVal = 0.9;
      } else if (isHabitableOceanWorld) {
        const cont = fbm3D(nx * 2.25, ny * 2.25, nz * 2.25, seed, 5);
        const ridge = Math.abs(fbm3D(nx * 5.2, ny * 5.2, nz * 5.2, seed + 31, 4) - 0.5) * 2;
        const detail = fbm3D(nx * 9.4, ny * 9.4, nz * 9.4, seed + 77, 3);
        const elev = cont * 0.68 + detail * 0.24 + (1 - ridge) * 0.08;
        const polarEdge = (kind === 'earth' ? 0.82 : 0.77) + (detail - 0.5) * 0.11;

        if (latAbs > polarEdge) {
          // Polar ice caps
          rgb = lerpRgb([214, 226, 238], [244, 248, 252], detail);
          bumpVal = 0.55 + detail * 0.22;
          roughVal = 0.56;
        } else if (elev < seaLevel) {
          // Ocean depth variation + turquoise coastal continental shelf
          const depthT = clamp01((seaLevel - elev) / 0.22);
          const shelfBoost = depthT < 0.16 ? 1 - depthT / 0.16 : 0;
          rgb = lerpRgb(exoOceanShallow, exoOceanDeep, Math.pow(depthT, 0.82));
          if (shelfBoost > 0) {
            rgb = lerpRgb(rgb, [46, 134, 158], shelfBoost * 0.55);
          }
          bumpVal = 0.15;
          roughVal = 0.2; // Natural ocean specular reflection
        } else {
          // Continents: lush forests, arid deserts, alpine mountain ridges
          const landT = clamp01((elev - seaLevel) / 0.32);
          const aridBelt = Math.exp(-Math.pow((latAbs - 0.27) / 0.15, 2)) * (0.45 + detail * 0.75);
          const tundraT = clamp01((latAbs - 0.62) / 0.22);
          let ground = lerpRgb(exoLandLow, exoLandHigh, clamp01(aridBelt * 1.15 + landT * 0.32));
          if (tundraT > 0) {
            ground = lerpRgb(ground, [118, 120, 108], tundraT * 0.65);
          }
          if (landT > 0.56) {
            ground = lerpRgb(ground, exoMountain, (landT - 0.56) / 0.44);
          }
          if (landT > 0.84) {
            ground = lerpRgb(ground, [226, 232, 238], (landT - 0.84) / 0.16);
          }
          rgb = ground;
          bumpVal = 0.36 + landT * 0.62;
          roughVal = 0.85 + landT * 0.11;
        }
      } else if (kind === 'mars') {
        const macro = fbm3D(nx * 2.5, ny * 2.5, nz * 2.5, seed, 5);
        const micro = fbm3D(nx * 10.2, ny * 10.2, nz * 10.2, seed + 33, 3);
        let h = macro * 0.66 + micro * 0.34;

        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const dot = clamp01(nx * cr.cx + ny * cr.cy + nz * cr.cz);
          if (dot <= cr.cosLimit14) continue;
          const dist = Math.acos(dot);
          const u = dist / cr.angRadius;
          if (u < 0.85) {
            h -= (1 - (u / 0.85) * (u / 0.85)) * 0.21 * cr.depth;
          } else {
            const rim = Math.exp(-Math.pow((u - 0.98) / 0.17, 2));
            h += rim * 0.15 * cr.depth;
          }
        }
        h = clamp01(h);

        if (latAbs > 0.88 + (micro - 0.5) * 0.06) {
          rgb = [228, 224, 218];
          bumpVal = 0.6;
          roughVal = 0.68;
        } else {
          // Dark basaltic plains vs rusty dusty highlands
          const basalt = lerpRgb([86, 42, 28], [166, 82, 45], clamp01(h * 1.38));
          rgb = lerpRgb(basalt, [204, 128, 76], clamp01((h - 0.5) * 1.75));
          bumpVal = h;
          roughVal = 0.93;
        }
      } else if (
        kind === 'jupiter' ||
        kind === 'saturn' ||
        kind === 'venus' ||
        kind === 'uranus' ||
        kind === 'neptune'
      ) {
        const turb = fbm3D(nx * 4.2, ny * 5.8, nz * 4.2, seed, 5);
        const fine = fbm3D(nx * 11.0, ny * 11.0, nz * 11.0, seed + 91, 3);
        const eddy = fbm3D(nx * 7.5 + turb * 1.8, ny * 7.5, nz * 7.5 + fine * 1.2, seed + 149, 3);
        const warpedV = clamp01(v + (turb - 0.5) * bandWarpStrength + (fine - 0.5) * 0.045);

        if (kind === 'jupiter') {
          const bandWave =
            Math.sin(warpedV * Math.PI * 14.5) * 0.48 +
            Math.sin(warpedV * Math.PI * 29.0 + turb * 2.5) * 0.28 +
            (eddy - 0.5) * 0.36 +
            (fine - 0.5) * 0.22;
          const tBand = clamp01(bandWave * 0.5 + 0.5);
          rgb = lerpRgb([130, 80, 48], [226, 208, 184], tBand);
          if (warpedV > 0.41 && warpedV < 0.56) {
            rgb = lerpRgb(rgb, [178, 106, 58], 0.48);
          }
          // Subtle bluish-slate equatorial festoons
          if (Math.abs(v - 0.48) < 0.04 && eddy > 0.62) {
            rgb = lerpRgb(rgb, [126, 144, 162], (eddy - 0.62) * 1.4);
          }
          // Polar darkening
          if (latAbs > 0.72) {
            rgb = lerpRgb(rgb, [98, 92, 86], ((latAbs - 0.72) / 0.28) * 0.68);
          }
          // Great Red Spot near southern tropical belt
          const u = (x + 0.5) / width;
          const dxSpot = ((u - 0.62 + 1.5) % 1 - 0.5) * 5.2;
          const dySpot = (v - 0.63) * 13.5;
          const spotR = Math.hypot(dxSpot, dySpot);
          if (spotR < 1.15) {
            const swirl = Math.cos(spotR * Math.PI * 2.3) * 0.18;
            const spotBlend = clamp01(1 - spotR / 1.12);
            const spotRgb = lerpRgb([180, 76, 46], [228, 148, 110], clamp01(0.42 + swirl));
            rgb = lerpRgb(rgb, spotRgb, spotBlend * 0.94);
          }
          bumpVal = 0.46 + tBand * 0.16;
          roughVal = 0.64;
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
      } else if (kind === 'moon') {
        // Photorealistic lunar regolith: dark basaltic maria + cratered silicate highlands (matte gray, no blue sheen)
        const maria = fbm3D(nx * 1.55, ny * 1.55, nz * 1.55, seed, 4);
        const meso = fbm3D(nx * 4.4, ny * 4.4, nz * 4.4, seed + 29, 3);
        const micro = fbm3D(nx * 13.5, ny * 13.5, nz * 13.5, seed + 61, 3);
        let h = maria * 0.56 + meso * 0.26 + micro * 0.18;
        let rimHighlight = 0;

        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const dot = clamp01(nx * cr.cx + ny * cr.cy + nz * cr.cz);
          if (dot <= cr.cosLimit165) continue;
          const dist = Math.acos(dot);
          const u = dist / cr.angRadius;
          if (u < 0.82) {
            h -= (1 - (u / 0.82) * (u / 0.82)) * 0.28 * cr.depth;
          } else {
            const rim = Math.exp(-Math.pow((u - 0.96) / 0.18, 2));
            h += rim * 0.19 * cr.depth;
            if (cr.isFresh) {
              rimHighlight = Math.max(rimHighlight, rim * 0.72);
            }
          }
        }
        h = clamp01(h);

        // Low-albedo natural lunar grays (prevents bloom blowout under bright solar light)
        const mariaRgb = lerpRgb([52, 52, 54], [76, 75, 73], clamp01(micro * 0.85));
        const highlandRgb = lerpRgb([94, 92, 89], [134, 131, 126], clamp01((h - 0.38) * 1.65));
        const mariaMask = clamp01((0.49 - maria) * 5.2);
        rgb = lerpRgb(highlandRgb, mariaRgb, mariaMask * 0.88);
        if (rimHighlight > 0.05) {
          rgb = lerpRgb(rgb, [156, 153, 147], clamp01(rimHighlight * 0.65));
        }
        bumpVal = h;
        roughVal = 0.95 + (1 - h) * 0.04;
      } else {
        // Unique seeded rocky exoplanets, Mercury, Asteroids
        const macro = fbm3D(nx * 2.6, ny * 2.6, nz * 2.6, seed, 4);
        const micro = fbm3D(nx * 10.4, ny * 10.4, nz * 10.4, seed + 61, 3);
        let h = macro * 0.62 + micro * 0.38;

        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const dot = clamp01(nx * cr.cx + ny * cr.cy + nz * cr.cz);
          if (dot <= cr.cosLimit14) continue;
          const dist = Math.acos(dot);
          const u = dist / cr.angRadius;
          if (u < 0.84) {
            h -= (1 - (u / 0.84) * (u / 0.84)) * 0.25 * cr.depth;
          } else {
            const rim = Math.exp(-Math.pow((u - 0.98) / 0.19, 2));
            h += rim * 0.17 * cr.depth;
          }
        }
        h = clamp01(h);

        // Optional thin ice caps or warm mineral bands for non-Earth habitable-zone worlds
        if (habitableZone && latAbs > 0.8) {
          rgb = lerpRgb(rockyLight, [218, 226, 232], (latAbs - 0.8) / 0.2);
          roughVal = 0.72;
        } else {
          rgb = h < 0.45
            ? lerpRgb(rockyDark, rockyTone, h / 0.45)
            : lerpRgb(rockyTone, rockyLight, (h - 0.45) / 0.55);
          roughVal = isGenericRocky ? 0.93 + (1 - h) * 0.06 : 0.88;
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
    metalness: kind === 'moon' || kind === 'rock' ? 0.0 : kind === 'mercury' ? 0.05 : 0.02,
    bumpScale:
      kind === 'moon' || kind === 'rock'
        ? 0.095
        : kind === 'mars'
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

export function getPlanetMaterialPbrParams(
  kind: PlanetTextureKind,
  habitableZone = false,
  earthLike = false,
): {roughness: number; metalness: number; bumpScale: number} {
  const isHabitableOceanWorld =
    kind === 'earth' || (earthLike && habitableZone);
  const isGenericRocky =
    kind === 'mercury' || kind === 'moon' || kind === 'rock' || kind === 'custom';
  const isGasOrIceGiant =
    kind === 'jupiter' ||
    kind === 'saturn' ||
    kind === 'uranus' ||
    kind === 'neptune' ||
    kind === 'venus' ||
    kind === 'titan';

  return {
    roughness: isGasOrIceGiant ? 0.72 : 1.0,
    metalness: kind === 'moon' || kind === 'rock' ? 0.0 : kind === 'mercury' ? 0.05 : 0.02,
    bumpScale:
      kind === 'moon' || kind === 'rock'
        ? 0.095
        : kind === 'mars'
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

// Persistent module-level + IndexedDB texture caches so switching planets, modes, or reloading the page never recalculates PBR textures
const GLOBAL_SURFACE_MAPS_CACHE = new Map<string, PlanetSurfaceMaps>();
const GLOBAL_EARTH_CLOUD_CACHE = new Map<string, THREE.CanvasTexture>();
const GLOBAL_EARTH_CITY_LIGHTS_CACHE = new Map<string, THREE.CanvasTexture>();
const GLOBAL_RING_TEX_CACHE = new Map<string, THREE.CanvasTexture>();
const GLOBAL_GALAXY_NEBULA_CACHE = new Map<number, THREE.CanvasTexture>();
const GLOBAL_GALAXY_DUST_CACHE = new Map<number, THREE.CanvasTexture>();
let GLOBAL_CRACK_TEX: THREE.CanvasTexture | null = null;

const INFLIGHT_SURFACE_PROMISES = new Map<string, Promise<PlanetSurfaceMaps>>();
const INFLIGHT_CLOUD_PROMISES = new Map<string, Promise<THREE.CanvasTexture>>();

// --- IndexedDB Persistent Texture Cache ---
const IDB_DB_NAME = 'space_emulator_textures_v1';
const IDB_STORE_NAME = 'textures';
let idbDbPromise: Promise<IDBDatabase | null> | null = null;

function openTextureDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (idbDbPromise) return idbDbPromise;
  idbDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
          db.createObjectStore(IDB_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbDbPromise;
}

async function idbGetRecord<T>(key: string): Promise<T | null> {
  const db = await openTextureDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPutRecord(key: string, value: unknown): Promise<void> {
  const db = await openTextureDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } catch {
      resolve(null);
    }
  });
}

async function decodeBlobToCanvas(
  blob: Blob,
  width: number,
  height: number,
): Promise<HTMLCanvasElement | null> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close?.();
      return canvas;
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

interface StoredSurfaceRecord {
  v: 1;
  width: number;
  height: number;
  albedoBlob: Blob;
  bumpBlob: Blob;
  roughBlob: Blob;
  roughness: number;
  metalness: number;
  bumpScale: number;
}

interface StoredSingleTexRecord {
  v: 1;
  width: number;
  height: number;
  blob: Blob;
}

// --- Off-Main-Thread Procedural Texture Blob Web Worker ---
const PLANET_TEX_WORKER_SOURCE = `
function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function hash3i(ix, iy, iz, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647) + seed;
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function lerpNum(a, b, t) { return a + (b - a) * t; }
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function noise3D(x, y, z, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = smooth(x - ix), fy = smooth(y - iy), fz = smooth(z - iz);
  const n000 = hash3i(ix, iy, iz, seed), n100 = hash3i(ix + 1, iy, iz, seed);
  const n010 = hash3i(ix, iy + 1, iz, seed), n110 = hash3i(ix + 1, iy + 1, iz, seed);
  const n001 = hash3i(ix, iy, iz + 1, seed), n101 = hash3i(ix + 1, iy, iz + 1, seed);
  const n011 = hash3i(ix, iy + 1, iz + 1, seed), n111 = hash3i(ix + 1, iy + 1, iz + 1, seed);
  const nx00 = lerpNum(n000, n100, fx), nx10 = lerpNum(n010, n110, fx);
  const nx01 = lerpNum(n001, n101, fx), nx11 = lerpNum(n011, n111, fx);
  return lerpNum(lerpNum(nx00, nx10, fy), lerpNum(nx01, nx11, fy), fz);
}
function fbm3D(x, y, z, seed, octaves) {
  let sum = 0, amp = 0.52, freq = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise3D(x * freq, y * freq, z * freq, seed + o * 1013);
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return sum / norm;
}
function lerpRgb(a, b, t) {
  const u = clamp01(t);
  return [
    Math.round(a[0] + (b[0] - a[0]) * u),
    Math.round(a[1] + (b[1] - a[1]) * u),
    Math.round(a[2] + (b[2] - a[2]) * u),
  ];
}

function generateSurfacePixels(p) {
  const { kind, baseColorHex, baseRgb, seedKey, habitableZone, earthLike, exoStyle, hostStarTempK = 5778, exoTempK = 288, width, height } = p;
  const seed = hashString(kind + ':' + baseColorHex + ':' + (seedKey || kind) + ':' + (exoStyle || ''));
  const rand = mulberry32(seed);
  const len = width * height * 4;
  const aData = new Uint8ClampedArray(len);
  const bData = new Uint8ClampedArray(len);
  const rData = new Uint8ClampedArray(len);

  const isLavaWorld = exoStyle === 'lava' || (!earthLike && exoTempK >= 780 && kind !== 'jupiter' && kind !== 'saturn' && kind !== 'neptune' && kind !== 'uranus');
  const isHabitableOceanWorld = !isLavaWorld && (exoStyle === 'habitable' || kind === 'earth' || (earthLike && habitableZone));
  const isGenericRocky = kind === 'mercury' || kind === 'moon' || kind === 'rock' || kind === 'custom';
  const isCoolRedStar = hostStarTempK < 3950;
  const variantRoll = rand();
  const exoOceanDeep = kind === 'earth' ? [11, 46, 86] : variantRoll < 0.33 ? [10, 48, 84] : variantRoll < 0.66 ? [14, 58, 82] : [18, 44, 76];
  const exoOceanShallow = kind === 'earth' ? [26, 98, 138] : [24, 96, 124];
  const exoLandLow = isCoolRedStar ? (variantRoll < 0.5 ? [104, 56, 54] : [92, 68, 48]) : (kind === 'earth' ? [47, 94, 52] : variantRoll < 0.35 ? [58, 92, 58] : variantRoll < 0.7 ? [96, 84, 52] : [78, 66, 56]);
  const exoLandHigh = isCoolRedStar ? [136, 96, 74] : (kind === 'earth' ? [126, 108, 76] : [132, 114, 90]);
  const exoMountain = [122, 115, 108];
  const neutralStone = kind === 'rock' ? [96, 89, 82] : [114, 111, 106];
  const rockyTone = lerpRgb(baseRgb, neutralStone, kind === 'mercury' ? 0.55 : kind === 'rock' ? 0.72 : 0.42);
  const rockyDark = lerpRgb(rockyTone, [36, 35, 36], 0.58);
  const rockyLight = lerpRgb(rockyTone, [164, 158, 149], 0.38);

  const craters = [];
  if (!isLavaWorld && (kind === 'mercury' || kind === 'moon' || kind === 'mars' || kind === 'rock' || kind === 'pluto' || kind === 'custom')) {
    const craterCount = (kind === 'moon' || kind === 'rock') ? 105 : kind === 'mercury' ? 76 : kind === 'mars' ? 38 : 44;
    for (let c = 0; c < craterCount; c++) {
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      const isMicro = (kind === 'moon' || kind === 'rock') && c >= 32;
      const angRadius = isMicro ? 0.02 + Math.pow(rand(), 1.8) * 0.048 : 0.055 + Math.pow(rand(), 2.0) * 0.16;
      craters.push({
        cx: Math.sin(ph) * Math.cos(th),
        cy: Math.cos(ph),
        cz: Math.sin(ph) * Math.sin(th),
        angRadius,
        cosLimit14: Math.cos(angRadius * 1.4),
        cosLimit165: Math.cos(angRadius * 1.65),
        depth: isMicro ? 0.42 + rand() * 0.48 : 0.52 + rand() * 0.48,
        isFresh: !isMicro && c < 8,
      });
    }
  }

  const cosPhiArr = new Float32Array(height);
  const sinPhiArr = new Float32Array(height);
  const latNormArr = new Float32Array(height);
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const phi = v * Math.PI;
    cosPhiArr[y] = Math.cos(phi);
    sinPhiArr[y] = Math.sin(phi);
    latNormArr[y] = Math.abs(v - 0.5) * 2;
  }
  const cosThetaArr = new Float32Array(width);
  const sinThetaArr = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const theta = ((x + 0.5) / width) * Math.PI * 2;
    cosThetaArr[x] = Math.cos(theta);
    sinThetaArr[x] = Math.sin(theta);
  }

  const seaLevel = kind === 'earth' ? 0.49 : 0.44 + (rand() - 0.5) * 0.12;
  const bandWarpStrength = kind === 'jupiter' ? 0.24 : kind === 'saturn' ? 0.11 : kind === 'venus' ? 0.28 : 0.16;

  for (let y = 0; y < height; y++) {
    const sy = sinPhiArr[y], ny = cosPhiArr[y], latAbs = latNormArr[y], v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const nx = sy * cosThetaArr[x], nz = sy * sinThetaArr[x];
      const pIdx = (y * width + x) * 4;
      let rgb = [140, 140, 140], bumpVal = 0.5, roughVal = 0.85;

      if (isLavaWorld) {
        const crust = fbm3D(nx * 3.1, ny * 3.1, nz * 3.1, seed, 5);
        const crackA = Math.abs(fbm3D(nx * 7.8, ny * 7.8, nz * 7.8, seed + 17, 4) - 0.5);
        const crackB = Math.abs(fbm3D(nx * 14.2 + 2.4, ny * 14.2, nz * 14.2, seed + 63, 3) - 0.5);
        const fissure = clamp01(1 - Math.min(crackA, crackB) * 19);
        const pool = clamp01((0.36 - crust) * 3.2);
        const magmaHeat = clamp01(Math.max(fissure * 0.95, pool * 0.85));
        const basaltCol = lerpRgb([24, 21, 22], [68, 52, 46], crust);
        const lavaCol = lerpRgb([180, 36, 14], [255, 216, 92], Math.pow(magmaHeat, 1.35));
        rgb = lerpRgb(basaltCol, lavaCol, magmaHeat);
        bumpVal = clamp01(crust * 0.85 - magmaHeat * 0.4);
        roughVal = lerpNum(0.94, 0.25, magmaHeat);
      } else if (kind === 'sun') {
        const gran = fbm3D(nx * 9.5, ny * 9.5, nz * 9.5, seed, 4);
        const flare = fbm3D(nx * 3.8 + 2.1, ny * 3.8, nz * 3.8, seed + 51, 3);
        const heat = clamp01(gran * 0.65 + flare * 0.45);
        rgb = lerpRgb([214, 92, 18], [255, 244, 198], clamp01((heat - 0.2) * 1.5));
        bumpVal = heat; roughVal = 0.9;
      } else if (isHabitableOceanWorld) {
        const cont = fbm3D(nx * 2.25, ny * 2.25, nz * 2.25, seed, 5);
        const ridge = Math.abs(fbm3D(nx * 5.2, ny * 5.2, nz * 5.2, seed + 31, 4) - 0.5) * 2;
        const detail = fbm3D(nx * 9.4, ny * 9.4, nz * 9.4, seed + 77, 3);
        const elev = cont * 0.68 + detail * 0.24 + (1 - ridge) * 0.08;
        const polarEdge = (kind === 'earth' ? 0.82 : 0.77) + (detail - 0.5) * 0.11;
        if (latAbs > polarEdge) {
          rgb = lerpRgb([214, 226, 238], [244, 248, 252], detail);
          bumpVal = 0.55 + detail * 0.22; roughVal = 0.56;
        } else if (elev < seaLevel) {
          const depthT = clamp01((seaLevel - elev) / 0.22);
          const shelfBoost = depthT < 0.16 ? 1 - depthT / 0.16 : 0;
          rgb = lerpRgb(exoOceanShallow, exoOceanDeep, Math.pow(depthT, 0.82));
          if (shelfBoost > 0) rgb = lerpRgb(rgb, [46, 134, 158], shelfBoost * 0.55);
          bumpVal = 0.15; roughVal = 0.2;
        } else {
          const landT = clamp01((elev - seaLevel) / 0.32);
          const aridBelt = Math.exp(-Math.pow((latAbs - 0.27) / 0.15, 2)) * (0.45 + detail * 0.75);
          const tundraT = clamp01((latAbs - 0.62) / 0.22);
          let ground = lerpRgb(exoLandLow, exoLandHigh, clamp01(aridBelt * 1.15 + landT * 0.32));
          if (tundraT > 0) ground = lerpRgb(ground, [118, 120, 108], tundraT * 0.65);
          if (landT > 0.56) ground = lerpRgb(ground, exoMountain, (landT - 0.56) / 0.44);
          if (landT > 0.84) ground = lerpRgb(ground, [226, 232, 238], (landT - 0.84) / 0.16);
          rgb = ground; bumpVal = 0.36 + landT * 0.62; roughVal = 0.85 + landT * 0.11;
        }
      } else if (kind === 'mars') {
        const macro = fbm3D(nx * 2.5, ny * 2.5, nz * 2.5, seed, 5);
        const micro = fbm3D(nx * 10.2, ny * 10.2, nz * 10.2, seed + 33, 3);
        let h = macro * 0.66 + micro * 0.34;
        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const dot = clamp01(nx * cr.cx + ny * cr.cy + nz * cr.cz);
          if (dot <= cr.cosLimit14) continue;
          const u = Math.acos(dot) / cr.angRadius;
          if (u < 0.85) h -= (1 - (u / 0.85) * (u / 0.85)) * 0.21 * cr.depth;
          else h += Math.exp(-Math.pow((u - 0.98) / 0.17, 2)) * 0.15 * cr.depth;
        }
        h = clamp01(h);
        if (latAbs > 0.88 + (micro - 0.5) * 0.06) {
          rgb = [228, 224, 218]; bumpVal = 0.6; roughVal = 0.68;
        } else {
          const basalt = lerpRgb([86, 42, 28], [166, 82, 45], clamp01(h * 1.38));
          rgb = lerpRgb(basalt, [204, 128, 76], clamp01((h - 0.5) * 1.75));
          bumpVal = h; roughVal = 0.93;
        }
      } else if (kind === 'jupiter' || kind === 'saturn' || kind === 'venus' || kind === 'uranus' || kind === 'neptune') {
        const turb = fbm3D(nx * 4.2, ny * 5.8, nz * 4.2, seed, 5);
        const fine = fbm3D(nx * 11.0, ny * 11.0, nz * 11.0, seed + 91, 3);
        const eddy = fbm3D(nx * 7.5 + turb * 1.8, ny * 7.5, nz * 7.5 + fine * 1.2, seed + 149, 3);
        const warpedV = clamp01(v + (turb - 0.5) * bandWarpStrength + (fine - 0.5) * 0.045);
        if (kind === 'jupiter') {
          const bandWave = Math.sin(warpedV * Math.PI * 14.5) * 0.48 + Math.sin(warpedV * Math.PI * 29.0 + turb * 2.5) * 0.28 + (eddy - 0.5) * 0.36 + (fine - 0.5) * 0.22;
          const tBand = clamp01(bandWave * 0.5 + 0.5);
          rgb = lerpRgb([130, 80, 48], [226, 208, 184], tBand);
          if (warpedV > 0.41 && warpedV < 0.56) rgb = lerpRgb(rgb, [178, 106, 58], 0.48);
          if (Math.abs(v - 0.48) < 0.04 && eddy > 0.62) rgb = lerpRgb(rgb, [126, 144, 162], (eddy - 0.62) * 1.4);
          if (latAbs > 0.72) rgb = lerpRgb(rgb, [98, 92, 86], ((latAbs - 0.72) / 0.28) * 0.68);
          const u = (x + 0.5) / width, dxSpot = ((u - 0.62 + 1.5) % 1 - 0.5) * 5.2, dySpot = (v - 0.63) * 13.5;
          const spotR = Math.hypot(dxSpot, dySpot);
          if (spotR < 1.15) {
            const swirl = Math.cos(spotR * Math.PI * 2.3) * 0.18;
            rgb = lerpRgb(rgb, lerpRgb([180, 76, 46], [228, 148, 110], clamp01(0.42 + swirl)), clamp01(1 - spotR / 1.12) * 0.94);
          }
          bumpVal = 0.46 + tBand * 0.16; roughVal = 0.64;
        } else if (kind === 'saturn') {
          const band = Math.sin(warpedV * Math.PI * 11.0) * 0.5 + 0.5;
          rgb = lerpRgb([178, 152, 108], [224, 206, 168], clamp01(band * 0.78 + fine * 0.22));
          if (latAbs > 0.76) rgb = lerpRgb(rgb, [138, 142, 130], ((latAbs - 0.76) / 0.24) * 0.55);
          bumpVal = 0.48 + band * 0.08; roughVal = 0.6;
        } else if (kind === 'venus') {
          const chevron = Math.sin(warpedV * Math.PI * 6.5 + Math.abs(nx) * 1.4) * 0.5 + 0.5;
          rgb = lerpRgb([188, 154, 98], [234, 218, 178], clamp01(chevron * 0.65 + turb * 0.35));
          bumpVal = 0.45 + turb * 0.15; roughVal = 0.72;
        } else if (kind === 'uranus') {
          const haze = Math.sin(warpedV * Math.PI * 5.0) * 0.5 + 0.5;
          rgb = lerpRgb([124, 188, 198], [172, 216, 222], clamp01(haze * 0.5 + fine * 0.35));
          bumpVal = 0.5; roughVal = 0.52;
        } else {
          const band = Math.sin(warpedV * Math.PI * 8.0) * 0.5 + 0.5;
          rgb = lerpRgb([46, 84, 168], [88, 138, 218], clamp01(band * 0.6 + turb * 0.4));
          if (fine > 0.72 && latAbs < 0.65) rgb = lerpRgb(rgb, [212, 228, 248], (fine - 0.72) * 2.4);
          bumpVal = 0.48 + fine * 0.08; roughVal = 0.5;
        }
      } else if (kind === 'io') {
        const sulfur = fbm3D(nx * 3.4, ny * 3.4, nz * 3.4, seed, 4);
        const caldera = fbm3D(nx * 10.5, ny * 10.5, nz * 10.5, seed + 19, 3);
        rgb = lerpRgb([196, 158, 52], [226, 212, 118], sulfur);
        if (caldera > 0.68) rgb = lerpRgb(rgb, [146, 46, 26], clamp01((caldera - 0.68) * 3.2));
        else if (caldera < 0.27) rgb = lerpRgb(rgb, [46, 36, 32], 0.7);
        bumpVal = sulfur * 0.65 + caldera * 0.35; roughVal = 0.86;
      } else if (kind === 'europa' || kind === 'ice') {
        const iceBase = fbm3D(nx * 2.8, ny * 2.8, nz * 2.8, seed, 4);
        const ridgeA = Math.abs(fbm3D(nx * 7.5, ny * 7.5, nz * 7.5, seed + 29, 3) - 0.5);
        const ridgeB = Math.abs(fbm3D(nx * 11.2 + 1.3, ny * 11.2, nz * 11.2, seed + 71, 2) - 0.5);
        const crack = clamp01(1 - Math.min(ridgeA, ridgeB) * 18);
        const tintIce = kind === 'europa' ? lerpRgb([194, 200, 206], [228, 232, 236], iceBase) : lerpRgb(lerpRgb(baseRgb, [175, 206, 224], 0.65), [228, 238, 246], iceBase);
        const crackColor = kind === 'europa' ? [146, 98, 68] : [108, 156, 186];
        rgb = lerpRgb(tintIce, crackColor, crack * 0.72);
        bumpVal = clamp01(0.55 + iceBase * 0.25 - crack * 0.35); roughVal = 0.34 + crack * 0.38;
      } else if (kind === 'titan') {
        const haze = fbm3D(nx * 2.6, ny * 4.2, nz * 2.6, seed, 4);
        const band = Math.sin(v * Math.PI * 5 + haze * 1.6) * 0.5 + 0.5;
        rgb = lerpRgb([168, 108, 44], [218, 168, 92], clamp01(band * 0.6 + haze * 0.4));
        bumpVal = 0.5; roughVal = 0.68;
      } else if (kind === 'pluto') {
        const terrain = fbm3D(nx * 3.1, ny * 3.1, nz * 3.1, seed, 4);
        const micro = fbm3D(nx * 8.4, ny * 8.4, nz * 8.4, seed + 41, 3);
        let h = terrain * 0.68 + micro * 0.32;
        rgb = lerpRgb([108, 78, 62], [198, 184, 168], h);
        const u = (x + 0.5) / width, distH = Math.hypot(((u - 0.55 + 1.5) % 1 - 0.5) * 4.4, (v - 0.52) * 5.8);
        if (distH < 1.0) {
          const blend = clamp01(1 - distH);
          rgb = lerpRgb(rgb, [232, 228, 222], blend * 0.85);
          h = lerpNum(h, 0.42, blend * 0.6);
        }
        bumpVal = h; roughVal = 0.78;
      } else if (kind === 'moon') {
        const maria = fbm3D(nx * 1.55, ny * 1.55, nz * 1.55, seed, 4);
        const meso = fbm3D(nx * 4.4, ny * 4.4, nz * 4.4, seed + 29, 3);
        const micro = fbm3D(nx * 13.5, ny * 13.5, nz * 13.5, seed + 61, 3);
        let h = maria * 0.56 + meso * 0.26 + micro * 0.18;
        let rimHighlight = 0;
        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const dot = clamp01(nx * cr.cx + ny * cr.cy + nz * cr.cz);
          if (dot <= cr.cosLimit165) continue;
          const u = Math.acos(dot) / cr.angRadius;
          if (u < 0.82) h -= (1 - (u / 0.82) * (u / 0.82)) * 0.28 * cr.depth;
          else {
            const rim = Math.exp(-Math.pow((u - 0.96) / 0.18, 2));
            h += rim * 0.19 * cr.depth;
            if (cr.isFresh) rimHighlight = Math.max(rimHighlight, rim * 0.72);
          }
        }
        h = clamp01(h);
        const mariaRgb = lerpRgb([52, 52, 54], [76, 75, 73], clamp01(micro * 0.85));
        const highlandRgb = lerpRgb([94, 92, 89], [134, 131, 126], clamp01((h - 0.38) * 1.65));
        rgb = lerpRgb(highlandRgb, mariaRgb, clamp01((0.49 - maria) * 5.2) * 0.88);
        if (rimHighlight > 0.05) rgb = lerpRgb(rgb, [156, 153, 147], clamp01(rimHighlight * 0.65));
        bumpVal = h; roughVal = 0.95 + (1 - h) * 0.04;
      } else {
        const macro = fbm3D(nx * 2.6, ny * 2.6, nz * 2.6, seed, 4);
        const micro = fbm3D(nx * 10.4, ny * 10.4, nz * 10.4, seed + 61, 3);
        let h = macro * 0.62 + micro * 0.38;
        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const dot = clamp01(nx * cr.cx + ny * cr.cy + nz * cr.cz);
          if (dot <= cr.cosLimit14) continue;
          const u = Math.acos(dot) / cr.angRadius;
          if (u < 0.84) h -= (1 - (u / 0.84) * (u / 0.84)) * 0.25 * cr.depth;
          else h += Math.exp(-Math.pow((u - 0.98) / 0.19, 2)) * 0.17 * cr.depth;
        }
        h = clamp01(h);
        if (habitableZone && latAbs > 0.8) {
          rgb = lerpRgb(rockyLight, [218, 226, 232], (latAbs - 0.8) / 0.2);
          roughVal = 0.72;
        } else {
          rgb = h < 0.45 ? lerpRgb(rockyDark, rockyTone, h / 0.45) : lerpRgb(rockyTone, rockyLight, (h - 0.45) / 0.55);
          roughVal = isGenericRocky ? 0.93 + (1 - h) * 0.06 : 0.88;
        }
        bumpVal = h;
      }

      aData[pIdx] = rgb[0]; aData[pIdx + 1] = rgb[1]; aData[pIdx + 2] = rgb[2]; aData[pIdx + 3] = 255;
      const bByte = Math.round(clamp01(bumpVal) * 255);
      bData[pIdx] = bByte; bData[pIdx + 1] = bByte; bData[pIdx + 2] = bByte; bData[pIdx + 3] = 255;
      const rByte = Math.round(clamp01(roughVal) * 255);
      rData[pIdx] = rByte; rData[pIdx + 1] = rByte; rData[pIdx + 2] = rByte; rData[pIdx + 3] = 255;
    }
  }
  return { aData, bData, rData };
}

function generateCloudPixels(p) {
  const { seedKey, coverage, width, height } = p;
  const seed = hashString('clouds:' + seedKey);
  const data = new Uint8ClampedArray(width * height * 4);
  const threshold = 1 - coverage;
  for (let y = 0; y < height; y++) {
    const phi = ((y + 0.5) / height) * Math.PI;
    const sy = Math.sin(phi), ny = Math.cos(phi);
    for (let x = 0; x < width; x++) {
      const theta = ((x + 0.5) / width) * Math.PI * 2;
      const nx = sy * Math.cos(theta), nz = sy * Math.sin(theta);
      const swirl = fbm3D(nx * 2.7, ny * 4.4, nz * 2.7, seed, 4);
      const wisp = fbm3D(nx * 6.4 + swirl * 1.4, ny * 7.2, nz * 6.4, seed + 173, 3);
      const density = clamp01((swirl * 0.62 + wisp * 0.38 - threshold) / (1 - threshold));
      const idx = (y * width + x) * 4;
      data[idx] = 248; data[idx + 1] = 250; data[idx + 2] = 255;
      data[idx + 3] = Math.round(Math.pow(density, 1.35) * 232);
    }
  }
  return data;
}

self.onmessage = (e) => {
  const msg = e.data;
  if (msg.task === 'surface') {
    const { aData, bData, rData } = generateSurfacePixels(msg);
    self.postMessage(
      { id: msg.id, task: 'surface', aBuf: aData.buffer, bBuf: bData.buffer, rBuf: rData.buffer },
      [aData.buffer, bData.buffer, rData.buffer]
    );
  } else if (msg.task === 'clouds') {
    const cData = generateCloudPixels(msg);
    self.postMessage(
      { id: msg.id, task: 'clouds', cBuf: cData.buffer },
      [cData.buffer]
    );
  }
};
`;

let planetTexWorker: Worker | null = null;
let planetTexWorkerFailed = false;
let workerReqSeq = 1;
const workerCallbacks = new Map<
  number,
  {resolve: (res: Record<string, ArrayBuffer>) => void; reject: (err: unknown) => void}
>();

function getPlanetTexWorker(): Worker | null {
  if (planetTexWorkerFailed || typeof Worker === 'undefined') return null;
  if (planetTexWorker) return planetTexWorker;
  try {
    const blob = new Blob([PLANET_TEX_WORKER_SOURCE], {type: 'application/javascript'});
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = (e: MessageEvent) => {
      const {id, ...rest} = e.data as {id: number} & Record<string, ArrayBuffer>;
      const cb = workerCallbacks.get(id);
      if (cb) {
        workerCallbacks.delete(id);
        cb.resolve(rest);
      }
    };
    worker.onerror = (err) => {
      planetTexWorkerFailed = true;
      for (const [, cb] of workerCallbacks) {
        cb.reject(err);
      }
      workerCallbacks.clear();
      planetTexWorker?.terminate();
      planetTexWorker = null;
    };
    planetTexWorker = worker;
    return worker;
  } catch {
    planetTexWorkerFailed = true;
    return null;
  }
}

function runWorkerTask(payload: Record<string, unknown>): Promise<Record<string, ArrayBuffer> | null> {
  const worker = getPlanetTexWorker();
  if (!worker) return Promise.resolve(null);
  return new Promise((resolve) => {
    const id = workerReqSeq++;
    workerCallbacks.set(id, {
      resolve: (res) => resolve(res),
      reject: () => resolve(null),
    });
    worker.postMessage({id, ...payload});
  });
}

function makeCanvasTexture(
  canvas: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function putBuffersToCanvas(
  buf: ArrayBuffer,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const clamped = new Uint8ClampedArray(buf);
    ctx.putImageData(new ImageData(clamped, width, height), 0, 0);
  }
  return canvas;
}

export function hasCachedPlanetSurfaceMaps(cacheKey: string): boolean {
  return GLOBAL_SURFACE_MAPS_CACHE.has(cacheKey);
}

export function getImmediateCachedPlanetSurfaceMaps(
  cacheKey: string,
): PlanetSurfaceMaps | null {
  return GLOBAL_SURFACE_MAPS_CACHE.get(cacheKey) ?? null;
}

export function getCachedPlanetSurfaceMaps(
  options: Parameters<typeof createPlanetSurfaceMaps>[0],
  cacheKey?: string,
): PlanetSurfaceMaps {
  const {
    kind,
    baseColorHex,
    seedKey = kind,
    habitableZone = false,
    earthLike = false,
    exoStyle,
    hostStarTempK = 5778,
    exoTempK = 288,
    width = 384,
    height = 192,
    maxAnisotropy = 4,
  } = options;
  const key =
    cacheKey ??
    `${kind}:${baseColorHex}:${seedKey}:${habitableZone ? 1 : 0}:${earthLike ? 1 : 0}:${exoStyle ?? ''}:${width}x${height}`;
  let cached = GLOBAL_SURFACE_MAPS_CACHE.get(key);
  if (!cached) {
    cached = createPlanetSurfaceMaps({
      kind,
      baseColorHex,
      seedKey,
      habitableZone,
      earthLike,
      exoStyle,
      hostStarTempK,
      exoTempK,
      width,
      height,
      maxAnisotropy,
    });
    GLOBAL_SURFACE_MAPS_CACHE.set(key, cached);
  }
  return cached;
}

export function getOrHydratePlanetSurfaceMapsAsync(
  options: Parameters<typeof createPlanetSurfaceMaps>[0],
  cacheKey?: string,
): Promise<PlanetSurfaceMaps> {
  const {
    kind,
    baseColorHex,
    seedKey = kind,
    habitableZone = false,
    earthLike = false,
    exoStyle,
    hostStarTempK = 5778,
    exoTempK = 288,
    width = 384,
    height = 192,
    maxAnisotropy = 4,
  } = options;
  const key =
    cacheKey ??
    `${kind}:${baseColorHex}:${seedKey}:${habitableZone ? 1 : 0}:${earthLike ? 1 : 0}:${exoStyle ?? ''}:${width}x${height}`;

  const mem = GLOBAL_SURFACE_MAPS_CACHE.get(key);
  if (mem) return Promise.resolve(mem);

  const inflight = INFLIGHT_SURFACE_PROMISES.get(key);
  if (inflight) return inflight;

  const pbr = getPlanetMaterialPbrParams(kind, habitableZone, earthLike);
  const promise = (async (): Promise<PlanetSurfaceMaps> => {
    try {
      const idbRec = await idbGetRecord<StoredSurfaceRecord>(`surface:${key}`);
      if (
        idbRec &&
        idbRec.v === 1 &&
        idbRec.width === width &&
        idbRec.height === height
      ) {
        const [aCvs, bCvs, rCvs] = await Promise.all([
          decodeBlobToCanvas(idbRec.albedoBlob, width, height),
          decodeBlobToCanvas(idbRec.bumpBlob, width, height),
          decodeBlobToCanvas(idbRec.roughBlob, width, height),
        ]);
        if (aCvs && bCvs && rCvs) {
          const maps: PlanetSurfaceMaps = {
            map: makeCanvasTexture(aCvs, THREE.SRGBColorSpace, maxAnisotropy),
            bumpMap: makeCanvasTexture(bCvs, THREE.NoColorSpace, maxAnisotropy),
            roughnessMap: makeCanvasTexture(rCvs, THREE.NoColorSpace, maxAnisotropy),
            roughness: idbRec.roughness,
            metalness: idbRec.metalness,
            bumpScale: idbRec.bumpScale,
          };
          GLOBAL_SURFACE_MAPS_CACHE.set(key, maps);
          return maps;
        }
      }

      const workerRes = await runWorkerTask({
        task: 'surface',
        kind,
        baseColorHex,
        baseRgb: hexToRgb(baseColorHex),
        seedKey,
        habitableZone,
        earthLike,
        exoStyle,
        hostStarTempK,
        exoTempK,
        width,
        height,
      });

      if (workerRes && workerRes.aBuf && workerRes.bBuf && workerRes.rBuf) {
        const aCvs = putBuffersToCanvas(workerRes.aBuf, width, height);
        const bCvs = putBuffersToCanvas(workerRes.bBuf, width, height);
        const rCvs = putBuffersToCanvas(workerRes.rBuf, width, height);
        const maps: PlanetSurfaceMaps = {
          map: makeCanvasTexture(aCvs, THREE.SRGBColorSpace, maxAnisotropy),
          bumpMap: makeCanvasTexture(bCvs, THREE.NoColorSpace, maxAnisotropy),
          roughnessMap: makeCanvasTexture(rCvs, THREE.NoColorSpace, maxAnisotropy),
          roughness: pbr.roughness,
          metalness: pbr.metalness,
          bumpScale: pbr.bumpScale,
        };
        GLOBAL_SURFACE_MAPS_CACHE.set(key, maps);

        // Persist PNG blobs to IndexedDB cleanly off the critical path
        window.setTimeout(() => {
          void Promise.all([
            canvasToPngBlob(aCvs),
            canvasToPngBlob(bCvs),
            canvasToPngBlob(rCvs),
          ]).then(([albedoBlob, bumpBlob, roughBlob]) => {
            if (albedoBlob && bumpBlob && roughBlob) {
              void idbPutRecord(`surface:${key}`, {
                v: 1,
                width,
                height,
                albedoBlob,
                bumpBlob,
                roughBlob,
                roughness: pbr.roughness,
                metalness: pbr.metalness,
                bumpScale: pbr.bumpScale,
              } satisfies StoredSurfaceRecord);
            }
          });
        }, 60);

        return maps;
      }

      // Worker unavailable fallback
      const syncMaps = getCachedPlanetSurfaceMaps(options, key);
      const aImg = syncMaps.map.image as HTMLCanvasElement | undefined;
      const bImg = syncMaps.bumpMap.image as HTMLCanvasElement | undefined;
      const rImg = syncMaps.roughnessMap.image as HTMLCanvasElement | undefined;
      if (aImg && bImg && rImg) {
        window.setTimeout(() => {
          void Promise.all([
            canvasToPngBlob(aImg),
            canvasToPngBlob(bImg),
            canvasToPngBlob(rImg),
          ]).then(([albedoBlob, bumpBlob, roughBlob]) => {
            if (albedoBlob && bumpBlob && roughBlob) {
              void idbPutRecord(`surface:${key}`, {
                v: 1,
                width,
                height,
                albedoBlob,
                bumpBlob,
                roughBlob,
                roughness: syncMaps.roughness,
                metalness: syncMaps.metalness,
                bumpScale: syncMaps.bumpScale,
              } satisfies StoredSurfaceRecord);
            }
          });
        }, 60);
      }
      return syncMaps;
    } finally {
      INFLIGHT_SURFACE_PROMISES.delete(key);
    }
  })();

  INFLIGHT_SURFACE_PROMISES.set(key, promise);
  return promise;
}

export function getCachedEarthCloudTexture(
  seedKey = 'earth',
  coverage = 0.48,
  width = 384,
  height = 192,
): THREE.CanvasTexture {
  const key = `${seedKey}:${coverage}:${width}x${height}`;
  let tex = GLOBAL_EARTH_CLOUD_CACHE.get(key);
  if (!tex) {
    tex = createEarthCloudTexture(seedKey, coverage, width, height);
    GLOBAL_EARTH_CLOUD_CACHE.set(key, tex);
  }
  return tex;
}

/**
 * Returns a live CanvasTexture immediately (cached or lightweight transparent placeholder)
 * and hydrates full high-res clouds off-main-thread via IndexedDB / Blob Web Worker.
 */
export function getOrHydrateEarthCloudTexture(
  seedKey = 'earth',
  coverage = 0.48,
  width = 384,
  height = 192,
): THREE.CanvasTexture {
  const key = `${seedKey}:${coverage}:${width}x${height}`;
  const existing = GLOBAL_EARTH_CLOUD_CACHE.get(key);
  if (existing) return existing;

  const placeholderCanvas = document.createElement('canvas');
  placeholderCanvas.width = width;
  placeholderCanvas.height = height;
  const tex = new THREE.CanvasTexture(placeholderCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  GLOBAL_EARTH_CLOUD_CACHE.set(key, tex);

  if (!INFLIGHT_CLOUD_PROMISES.has(key)) {
    const p = (async () => {
      try {
        const idbKey = `clouds:${key}`;
        const idbRec = await idbGetRecord<StoredSingleTexRecord>(idbKey);
        if (idbRec && idbRec.v === 1 && idbRec.width === width && idbRec.height === height) {
          const decoded = await decodeBlobToCanvas(idbRec.blob, width, height);
          if (decoded) {
            const ctx = placeholderCanvas.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, width, height);
              ctx.drawImage(decoded, 0, 0, width, height);
              tex.needsUpdate = true;
            }
            return tex;
          }
        }

        const workerRes = await runWorkerTask({
          task: 'clouds',
          seedKey,
          coverage,
          width,
          height,
        });
        if (workerRes && workerRes.cBuf) {
          const ctx = placeholderCanvas.getContext('2d');
          if (ctx) {
            ctx.putImageData(
              new ImageData(new Uint8ClampedArray(workerRes.cBuf), width, height),
              0,
              0,
            );
            tex.needsUpdate = true;
          }
          window.setTimeout(() => {
            void canvasToPngBlob(placeholderCanvas).then((blob) => {
              if (blob) {
                void idbPutRecord(idbKey, {
                  v: 1,
                  width,
                  height,
                  blob,
                } satisfies StoredSingleTexRecord);
              }
            });
          }, 80);
          return tex;
        }

        const syncTex = createEarthCloudTexture(seedKey, coverage, width, height);
        const ctx = placeholderCanvas.getContext('2d');
        if (ctx && syncTex.image) {
          ctx.drawImage(syncTex.image as HTMLCanvasElement, 0, 0, width, height);
          tex.needsUpdate = true;
        }
        syncTex.dispose();
        return tex;
      } finally {
        INFLIGHT_CLOUD_PROMISES.delete(key);
      }
    })();
    INFLIGHT_CLOUD_PROMISES.set(key, p);
  }

  return tex;
}

export function getCachedSpiralGalaxyNebulaTexture(size = 1024): THREE.CanvasTexture {
  const mem = GLOBAL_GALAXY_NEBULA_CACHE.get(size);
  if (mem) return mem;
  const tex = createSpiralGalaxyNebulaTexture(size);
  GLOBAL_GALAXY_NEBULA_CACHE.set(size, tex);
  return tex;
}

export function getCachedSpiralDustLaneTexture(size = 1024): THREE.CanvasTexture {
  const mem = GLOBAL_GALAXY_DUST_CACHE.get(size);
  if (mem) return mem;
  const tex = createSpiralDustLaneTexture(size);
  GLOBAL_GALAXY_DUST_CACHE.set(size, tex);
  return tex;
}

export function getCachedRingTexture(tintHex = '#e6d4a3'): THREE.CanvasTexture {
  let tex = GLOBAL_RING_TEX_CACHE.get(tintHex);
  if (!tex) {
    tex = createRingTexture(tintHex);
    GLOBAL_RING_TEX_CACHE.set(tintHex, tex);
  }
  return tex;
}

export function getCachedCrackEmissiveTexture(): THREE.CanvasTexture {
  if (!GLOBAL_CRACK_TEX) {
    GLOBAL_CRACK_TEX = createCrackEmissiveTexture();
  }
  return GLOBAL_CRACK_TEX;
}

/**
 * Generates high-resolution pinpoint city lights strictly aligned to Earth's procedural continents
 * (never oceans, never polar ice caps). Exclusively for Solar System Earth.
 */
export function createEarthCityLightsTexture(
  baseColorHex = '#38bdf8',
  seedKey = 'earth',
  width = 1536,
  height = 768,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    return fallback;
  }

  const seed = hashString(`earth:${baseColorHex}:${seedKey}`);
  const rand = mulberry32(seed + 8819);

  // Evaluate continental elevation mask using the exact same spherical noise field as createPlanetSurfaceMaps
  const maskW = 768;
  const maskH = 384;
  const suitability = new Float32Array(maskW * maskH);
  const cosPhi = new Float32Array(maskH);
  const sinPhi = new Float32Array(maskH);
  const latNorm = new Float32Array(maskH);
  for (let my = 0; my < maskH; my++) {
    const v = (my + 0.5) / maskH;
    const phi = v * Math.PI;
    cosPhi[my] = Math.cos(phi);
    sinPhi[my] = Math.sin(phi);
    latNorm[my] = Math.abs(v - 0.5) * 2;
  }
  const cosTheta = new Float32Array(maskW);
  const sinTheta = new Float32Array(maskW);
  for (let mx = 0; mx < maskW; mx++) {
    const theta = ((mx + 0.5) / maskW) * Math.PI * 2;
    cosTheta[mx] = Math.cos(theta);
    sinTheta[mx] = Math.sin(theta);
  }

  const seaLevel = 0.49;
  const landCoords: number[] = [];

  for (let my = 0; my < maskH; my++) {
    const sy = sinPhi[my];
    const ny = cosPhi[my];
    const latAbs = latNorm[my];
    const temperatePref = 0.24 + 0.76 * Math.exp(-Math.pow((latAbs - 0.34) / 0.29, 2));

    for (let mx = 0; mx < maskW; mx++) {
      const nx = sy * cosTheta[mx];
      const nz = sy * sinTheta[mx];
      const cont = fbm3D(nx * 2.25, ny * 2.25, nz * 2.25, seed, 5);
      const ridge =
        Math.abs(fbm3D(nx * 5.2, ny * 5.2, nz * 5.2, seed + 31, 4) - 0.5) * 2;
      const detail = fbm3D(nx * 9.4, ny * 9.4, nz * 9.4, seed + 77, 3);
      const elev = cont * 0.68 + detail * 0.24 + (1 - ridge) * 0.08;
      const polarEdge = 0.82 + (detail - 0.5) * 0.11;

      const idx = my * maskW + mx;
      if (latAbs > polarEdge * 0.88 || elev < seaLevel + 0.006) {
        suitability[idx] = -1;
      } else {
        const landAbove = elev - seaLevel;
        const coastOrLowland = Math.exp(-Math.pow((landAbove - 0.025) / 0.11, 2));
        const regionPop = fbm3D(
          nx * 3.1 + 11.4,
          ny * 3.1 - 4.2,
          nz * 3.1 + 7.7,
          seed + 503,
          3,
        );
        const suit = clamp01((regionPop * 0.82 + 0.18) * coastOrLowland * temperatePref * 1.45);
        suitability[idx] = suit;
        if (suit > 0.16) {
          landCoords.push(idx);
        }
      }
    }
  }

  const img = ctx.createImageData(width, height);
  const data = img.data;
  for (let i = 3; i < data.length; i += 4) {
    data[i] = 255;
  }

  const getSuitAt = (hx: number, hy: number): number => {
    if (hy < 0 || hy >= height) return -1;
    const mx = Math.floor((((hx % width) + width) % width) * (maskW / width));
    const my = Math.min(maskH - 1, Math.floor(hy * (maskH / height)));
    return suitability[my * maskW + mx];
  };

  const addPinpoint = (
    hx: number,
    hy: number,
    r: number,
    g: number,
    b: number,
    weight: number,
  ) => {
    const py = Math.round(hy);
    if (py < 0 || py >= height) return;
    const px = ((Math.round(hx) % width) + width) % width;
    if (getSuitAt(px, py) < 0) return;

    const pIdx = (py * width + px) * 4;
    const nr = Math.min(255, Math.round(r * weight));
    const ng = Math.min(255, Math.round(g * weight));
    const nb = Math.min(255, Math.round(b * weight));
    // Blend additively with soft saturation so city corridors glow warmer at intersections
    data[pIdx] = Math.min(255, Math.max(data[pIdx], nr) + Math.round(Math.min(data[pIdx], nr) * 0.35));
    data[pIdx + 1] = Math.min(255, Math.max(data[pIdx + 1], ng) + Math.round(Math.min(data[pIdx + 1], ng) * 0.32));
    data[pIdx + 2] = Math.min(255, Math.max(data[pIdx + 2], nb) + Math.round(Math.min(data[pIdx + 2], nb) * 0.25));
  };

  // Paint ~360 realistic metropolitan hubs with compact urban cores, highway filaments & satellite towns
  const hubTarget = Math.min(380, Math.max(120, Math.floor(landCoords.length * 0.012)));
  let placed = 0;
  let attempts = 0;
  while (placed < hubTarget && attempts < hubTarget * 8 && landCoords.length > 0) {
    attempts++;
    const pickIdx = landCoords[Math.floor(rand() * landCoords.length)];
    const suit = suitability[pickIdx];
    if (rand() > suit * 1.15) continue;

    const mx = pickIdx % maskW;
    const my = Math.floor(pickIdx / maskW);
    const cx = (mx + rand()) * (width / maskW);
    const cy = (my + rand()) * (height / maskH);
    const tier = rand(); // 0..1: major metropolis vs regional town
    const hubStrength = (0.55 + suit * 0.55) * (0.65 + tier * 0.55);

    // Tight bright core (1-2px radius max — looks like crisp city lights from space, never blobs)
    addPinpoint(cx, cy, 255, 224, 152, Math.min(1.0, hubStrength));
    if (tier > 0.48) {
      const coreOffsets = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [ox, oy] of coreOffsets) {
        if (rand() < 0.72) {
          addPinpoint(cx + ox, cy + oy, 255, 198, 96, hubStrength * (0.55 + rand() * 0.35));
        }
      }
    }

    // Radiating transport/highway filaments of tiny 1px warm lights staying strictly on land
    const roads = 2 + Math.floor(rand() * 4);
    for (let r = 0; r < roads; r++) {
      let rx = cx;
      let ry = cy;
      let ang = rand() * Math.PI * 2;
      const steps = 4 + Math.floor(rand() * (tier > 0.6 ? 15 : 9));
      for (let s = 1; s <= steps; s++) {
        ang += (rand() - 0.5) * 0.55;
        rx += Math.cos(ang) * 1.25;
        ry += Math.sin(ang) * 1.1;
        if (getSuitAt(rx, ry) < 0) break;
        const fade = Math.max(0.18, 1 - s / (steps + 2));
        if (s % 2 === 0 || rand() < 0.65) {
          addPinpoint(rx, ry, 255, 168, 62, hubStrength * fade * (0.42 + rand() * 0.35));
        }
        // Occasional small town node along road
        if (s > 3 && rand() < 0.22) {
          addPinpoint(rx + (rand() - 0.5) * 2, ry + (rand() - 0.5) * 2, 255, 212, 128, hubStrength * 0.68);
        }
      }
    }

    // Fine suburban/rural pinpoint cluster around the hub
    const satCount = 10 + Math.floor(rand() * (tier > 0.65 ? 24 : 14));
    const spreadX = 4 + tier * 10;
    const spreadY = 3 + tier * 7;
    for (let s = 0; s < satCount; s++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 1.35);
      const sx = cx + Math.cos(ang) * spreadX * dist;
      const sy = cy + Math.sin(ang) * spreadY * dist;
      const warmShift = rand();
      const cr = 255;
      const cg = warmShift > 0.72 ? 222 : warmShift > 0.3 ? 186 : 158;
      const cb = warmShift > 0.72 ? 148 : warmShift > 0.3 ? 82 : 52;
      addPinpoint(sx, sy, cr, cg, cb, hubStrength * (0.28 + (1 - dist) * 0.56));
    }

    placed++;
  }

  // Sparse coastal & temperate lowland settlement pinpoints across continents
  for (let py = 12; py < height - 12; py += 2) {
    for (let px = 0; px < width; px += 2) {
      const suit = getSuitAt(px, py);
      if (suit < 0.22) continue;
      if (rand() < suit * 0.042) {
        const jx = px + (rand() - 0.5) * 2;
        const jy = py + (rand() - 0.5) * 2;
        const tone = rand();
        addPinpoint(
          jx,
          jy,
          255,
          tone > 0.6 ? 204 : 168,
          tone > 0.6 ? 108 : 64,
          0.26 + rand() * 0.52 * suit,
        );
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function getCachedEarthCityLightsTexture(
  baseColorHex = '#38bdf8',
  seedKey = 'earth',
  width = 1536,
  height = 768,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const key = `${baseColorHex}:${seedKey}:${width}x${height}`;
  let tex = GLOBAL_EARTH_CITY_LIGHTS_CACHE.get(key);
  if (!tex) {
    tex = createEarthCityLightsTexture(baseColorHex, seedKey, width, height, maxAnisotropy);
    GLOBAL_EARTH_CITY_LIGHTS_CACHE.set(key, tex);
  }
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

        // Keep very subtle twilight rim scatter on night limb while shining clearly on lit limb
        float sunWeight = mix(0.022, 1.0, day);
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
    opacity: 0.94,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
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
    new THREE.ConeGeometry(0.85 * radiusScale, variant === 'nuclear' ? 4.4 : 3.4, 12),
    plumeMat,
  );
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -(variant === 'nuclear' ? 4.6 : 4.1) * lenScale;
  plume.name = 'thrusterPlume';
  group.add(plume);

  const thrusterCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.75 * radiusScale, 10, 10),
    coreMat,
  );
  thrusterCore.position.z = -3.05 * lenScale;
  thrusterCore.name = 'thrusterCore';
  group.add(thrusterCore);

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

const hotTint = new THREE.Color('#ff5a1f');
const scorchedCrustTint = new THREE.Color('#78473a');
const coldTint = new THREE.Color('#7dd3fc');
const neutralTint = new THREE.Color('#ffffff');
const crackedTint = new THREE.Color('#d6c2bc');

export function applyTemperatureAppearance(
  mat: THREE.MeshStandardMaterial,
  baseTempC: number,
  currentTempC: number,
  crackEmissiveTex?: THREE.Texture | null,
  hpPercent = 100,
): void {
  // Keep natural NASA continent/ocean colors intact until extreme global meltdown;
  // localized wounds (cracks, boreholes, apple-cut gashes) are rendered via PlanetDamageOverlay.
  const isCriticallyCracked = hpPercent <= 24;
  const crackSeverity = isCriticallyCracked ? Math.min(1, (26 - hpPercent) / 26) : 0;

  if (currentTempC >= 850) {
    const t = Math.min(1, (currentTempC - 750) / 1500);
    const clampedT = Math.max(0.15, t);
    if (crackEmissiveTex) {
      mat.color
        .copy(neutralTint)
        .lerp(scorchedCrustTint, Math.min(0.62, 0.16 + clampedT * 0.44));
      mat.emissiveMap = crackEmissiveTex;
      mat.emissive.set(clampedT > 0.65 ? '#fb923c' : '#ff5518');
      mat.emissiveIntensity = Math.max(
        0.5 + clampedT * 1.65,
        isCriticallyCracked ? 1.1 + crackSeverity * 1.4 : 0,
      );
    } else {
      mat.color.copy(neutralTint).lerp(hotTint, clampedT * 0.55);
      mat.emissiveMap = null;
      mat.emissive.set('#ef4444');
      mat.emissiveIntensity = Math.max(0.22 + clampedT * 0.95, isCriticallyCracked ? 1.05 : 0);
    }
  } else if (currentTempC <= -90 && currentTempC < baseTempC - 25) {
    const t = Math.min(1, (baseTempC - currentTempC) / 260);
    mat.color.copy(neutralTint).lerp(coldTint, t * 0.85);
    mat.emissiveMap = isCriticallyCracked && crackEmissiveTex ? crackEmissiveTex : null;
    mat.emissive.set(isCriticallyCracked ? '#f97316' : '#38bdf8');
    mat.emissiveIntensity = isCriticallyCracked ? 0.75 + crackSeverity * 0.9 : 0.12 + t * 0.36;
  } else if (isCriticallyCracked && crackEmissiveTex) {
    mat.color.copy(neutralTint).lerp(crackedTint, 0.15 + crackSeverity * 0.38);
    mat.emissiveMap = crackEmissiveTex;
    mat.emissive.set('#ff5a1f');
    mat.emissiveIntensity = 0.65 + crackSeverity * 1.45;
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

/**
 * Irregular faceted boulder/asteroid geometry (avoids uniform polyhedron look).
 */
export function createJaggedRockGeometry(seed = 1337, detail = 1): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const rand = mulberry32(seed);
  const rx = 0.78 + rand() * 0.42;
  const ry = 0.66 + rand() * 0.42;
  const rz = 0.78 + rand() * 0.42;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm3D(x * 1.85, y * 1.85, z * 1.85, seed, 3);
    const factor = 0.76 + n * 0.48;
    pos.setXYZ(i, x * rx * factor, y * ry * factor, z * rz * factor);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared real NASA / ESO / Hubble / JWST / Three.js Texture Cache & Builders
 * Features priority-queued downloads, 3x automatic retry, off-main-thread img.decode(),
 * atomic multi-layer bundles (Earth Day/Night/Clouds/Normal/Ocean, Venus, Saturn),
 * and persistent module-level caching across resets and mode switches.
 */
const GLOBAL_IMAGE_CACHE = new Map<string, HTMLImageElement>();
const GLOBAL_IMAGE_PROMISES = new Map<string, Promise<HTMLImageElement>>();
const GLOBAL_REAL_TEX_CACHE = new Map<string, THREE.Texture>();
const GLOBAL_REAL_TEX_READY = new Set<string>();
const GLOBAL_REAL_TEX_PROMISES = new Map<string, Promise<THREE.Texture>>();
let GLOBAL_EARTH_ROUGHNESS_TEX: THREE.CanvasTexture | null = null;
let GLOBAL_EARTH_ROUGHNESS_READY = false;
let GLOBAL_EARTH_ROUGHNESS_PROMISE: Promise<THREE.CanvasTexture> | null = null;
const GLOBAL_DERIVED_BUMP_CACHE = new Map<string, THREE.CanvasTexture>();
const GLOBAL_DERIVED_BUMP_READY = new Set<string>();
const GLOBAL_DERIVED_BUMP_PROMISES = new Map<string, Promise<THREE.CanvasTexture>>();

export interface RealSolarSystemMapConfig {
  mapUrl: string;
  bumpUrl?: string;
  normalUrl?: string;
  roughness: number;
  metalness: number;
  bumpScale: number;
  cloudUrl?: string;
  cloudOpacity?: number;
  cloudDriftSpeed?: number;
}

export interface RealBodyTextureBundle {
  bodyId: string;
  map: THREE.Texture;
  normalMap: THREE.Texture | null;
  bumpMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
  cloudMap: THREE.Texture | null;
  earthNightMap: THREE.Texture | null;
  ringAlphaMap: THREE.Texture | null;
  config: RealSolarSystemMapConfig;
}

const GLOBAL_REAL_BUNDLE_CACHE = new Map<string, RealBodyTextureBundle>();
const GLOBAL_REAL_BUNDLE_PROMISES = new Map<
  string,
  Promise<RealBodyTextureBundle | null>
>();
const GLOBAL_REAL_BUNDLE_FAILED = new Set<string>();
const REAL_TEX_STATUS_LISTENERS = new Set<() => void>();

function notifyRealTextureStatusListeners() {
  for (const fn of REAL_TEX_STATUS_LISTENERS) {
    try {
      fn();
    } catch {
      // Ignore listener errors
    }
  }
}

export function subscribeRealTextureStatus(listener: () => void): () => void {
  REAL_TEX_STATUS_LISTENERS.add(listener);
  return () => {
    REAL_TEX_STATUS_LISTENERS.delete(listener);
  };
}

interface QueuedImageJob {
  url: string;
  priority: number;
  resolve: (img: HTMLImageElement) => void;
  reject: (err: unknown) => void;
}

const IMAGE_LOAD_QUEUE: QueuedImageJob[] = [];
let activeImageFetches = 0;

function getMaxConcurrentImageFetches(): number {
  return detectLikelyMobile() ? 2 : 3;
}

function loadImageAttempt(src: string, timeoutMs = 15000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    let settled = false;

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      window.clearTimeout(timer);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(`Timeout loading texture: ${src}`));
    }, timeoutMs);

    img.onload = async () => {
      if (settled) return;
      try {
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {
            // Some browsers reject decode() even when naturalWidth > 0; fallback below
          });
        }
      } catch {
        // Fallback to naturalWidth verification
      }
      if (settled) return;
      settled = true;
      cleanup();
      if (img.naturalWidth > 0) {
        resolve(img);
      } else {
        reject(new Error(`Empty decoded image: ${src}`));
      }
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(`Failed to load texture: ${src}`));
    };

    img.src = src;
  });
}

async function fetchAndDecodeImageWithRetry(url: string): Promise<HTMLImageElement> {
  const maxAttempts = 3;
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const attemptUrl =
        attempt === 2 && !url.includes('?') ? `${url}?retry=2` : url;
      const img = await loadImageAttempt(attemptUrl, 15000);
      GLOBAL_IMAGE_CACHE.set(url, img);
      return img;
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts - 1) {
        const delayMs = attempt === 0 ? 250 : 600;
        await new Promise((r) => window.setTimeout(r, delayMs));
      }
    }
  }
  throw lastErr ?? new Error(`Texture load exhausted retries: ${url}`);
}

function pumpImageLoadQueue() {
  const cap = getMaxConcurrentImageFetches();
  if (activeImageFetches >= cap || IMAGE_LOAD_QUEUE.length === 0) return;
  IMAGE_LOAD_QUEUE.sort((a, b) => b.priority - a.priority);
  while (activeImageFetches < cap && IMAGE_LOAD_QUEUE.length > 0) {
    const job = IMAGE_LOAD_QUEUE.shift()!;
    activeImageFetches++;
    fetchAndDecodeImageWithRetry(job.url)
      .then((img) => {
        job.resolve(img);
      })
      .catch((err) => {
        GLOBAL_IMAGE_PROMISES.delete(job.url);
        job.reject(err);
      })
      .finally(() => {
        activeImageFetches = Math.max(0, activeImageFetches - 1);
        pumpImageLoadQueue();
      });
  }
}

export function loadDecodedImageWithPriority(
  url: string,
  priority = 50,
): Promise<HTMLImageElement> {
  const cached = GLOBAL_IMAGE_CACHE.get(url);
  if (cached) return Promise.resolve(cached);

  const existingPromise = GLOBAL_IMAGE_PROMISES.get(url);
  if (existingPromise) {
    const queued = IMAGE_LOAD_QUEUE.find((j) => j.url === url);
    if (queued && priority > queued.priority) {
      queued.priority = priority;
      IMAGE_LOAD_QUEUE.sort((a, b) => b.priority - a.priority);
    }
    return existingPromise;
  }

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    IMAGE_LOAD_QUEUE.push({url, priority, resolve, reject});
    pumpImageLoadQueue();
  });

  GLOBAL_IMAGE_PROMISES.set(url, promise);
  return promise;
}

export function boostRealTexturePriority(urls: string[], priority = 1000) {
  let changed = false;
  for (const url of urls) {
    const queued = IMAGE_LOAD_QUEUE.find((j) => j.url === url);
    if (queued && priority > queued.priority) {
      queued.priority = priority;
      changed = true;
    }
  }
  if (changed) {
    IMAGE_LOAD_QUEUE.sort((a, b) => b.priority - a.priority);
  }
}

function configureRealSpaceTexture(
  tex: THREE.Texture,
  colorSpace: THREE.ColorSpace,
  maxAnisotropy: number,
  clampEdges = false,
) {
  tex.colorSpace = colorSpace;
  tex.wrapS = clampEdges ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(tex.anisotropy || 1, maxAnisotropy);
}

export function isRealSpaceTextureReady(
  url: string,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
): boolean {
  return GLOBAL_REAL_TEX_READY.has(`${url}:${colorSpace}`);
}

export function loadRealSpaceTextureAsync(
  url: string,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
  maxAnisotropy = 4,
  priority = 50,
  clampEdges = false,
): Promise<THREE.Texture> {
  const key = `${url}:${colorSpace}`;
  let tex = GLOBAL_REAL_TEX_CACHE.get(key);
  if (!tex) {
    tex = new THREE.Texture();
    configureRealSpaceTexture(tex, colorSpace, maxAnisotropy, clampEdges);
    GLOBAL_REAL_TEX_CACHE.set(key, tex);
  } else {
    tex.anisotropy = Math.max(tex.anisotropy || 1, maxAnisotropy);
    if (clampEdges) {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
  }

  if (GLOBAL_REAL_TEX_READY.has(key)) {
    return Promise.resolve(tex);
  }

  const cachedImg = GLOBAL_IMAGE_CACHE.get(url);
  if (cachedImg) {
    tex.image = cachedImg;
    tex.needsUpdate = true;
    GLOBAL_REAL_TEX_READY.add(key);
    notifyRealTextureStatusListeners();
    return Promise.resolve(tex);
  }

  const inflight = GLOBAL_REAL_TEX_PROMISES.get(key);
  if (inflight) {
    boostRealTexturePriority([url], priority);
    return inflight;
  }

  const promise = loadDecodedImageWithPriority(url, priority)
    .then((img) => {
      tex!.image = img;
      tex!.needsUpdate = true;
      GLOBAL_REAL_TEX_READY.add(key);
      GLOBAL_REAL_TEX_PROMISES.delete(key);
      notifyRealTextureStatusListeners();
      return tex!;
    })
    .catch((err) => {
      GLOBAL_REAL_TEX_PROMISES.delete(key);
      throw err;
    });

  GLOBAL_REAL_TEX_PROMISES.set(key, promise);
  return promise;
}

export function getCachedRealSpaceTexture(
  url: string,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
  maxAnisotropy = 4,
  priority = 60,
): THREE.Texture {
  const key = `${url}:${colorSpace}`;
  let tex = GLOBAL_REAL_TEX_CACHE.get(key);
  if (!tex) {
    tex = new THREE.Texture();
    configureRealSpaceTexture(tex, colorSpace, maxAnisotropy, false);
    GLOBAL_REAL_TEX_CACHE.set(key, tex);
  } else {
    tex.anisotropy = Math.max(tex.anisotropy || 1, maxAnisotropy);
  }
  void loadRealSpaceTextureAsync(url, colorSpace, maxAnisotropy, priority).catch(
    () => {},
  );
  return tex;
}

/**
 * Loads NASA/Three.js earth_specular_2k.jpg via the shared priority queue and converts it
 * asynchronously into a physically accurate roughnessMap (ocean ~0.18 shiny, land ~0.90 matte).
 */
export function ensureEarthOceanRoughnessAsync(
  maxAnisotropy = 4,
  priority = 95,
): Promise<THREE.CanvasTexture> {
  const tex = getCachedEarthOceanRoughnessTexture(maxAnisotropy);
  if (GLOBAL_EARTH_ROUGHNESS_READY) return Promise.resolve(tex);
  if (GLOBAL_EARTH_ROUGHNESS_PROMISE) {
    boostRealTexturePriority(['/textures/space/earth_specular_2k.jpg'], priority);
    return GLOBAL_EARTH_ROUGHNESS_PROMISE;
  }

  const w = 1024;
  const h = 512;
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');

  const p = loadDecodedImageWithPriority(
    '/textures/space/earth_specular_2k.jpg',
    priority,
  )
    .then((img) => {
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        const frame = ctx.getImageData(0, 0, w, h);
        const d = frame.data;
        for (let i = 0; i < d.length; i += 4) {
          const spec = d[i] / 255;
          const roughByte = Math.round(clamp01(0.9 - spec * 0.72) * 255);
          d[i] = roughByte;
          d[i + 1] = roughByte;
          d[i + 2] = roughByte;
          d[i + 3] = 255;
        }
        ctx.putImageData(frame, 0, 0);
        tex.needsUpdate = true;
      }
      GLOBAL_EARTH_ROUGHNESS_READY = true;
      GLOBAL_EARTH_ROUGHNESS_PROMISE = null;
      return tex;
    })
    .catch((err) => {
      GLOBAL_EARTH_ROUGHNESS_PROMISE = null;
      throw err;
    });

  GLOBAL_EARTH_ROUGHNESS_PROMISE = p;
  return p;
}

export function getCachedEarthOceanRoughnessTexture(
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  if (GLOBAL_EARTH_ROUGHNESS_TEX) {
    GLOBAL_EARTH_ROUGHNESS_TEX.anisotropy = Math.max(
      GLOBAL_EARTH_ROUGHNESS_TEX.anisotropy,
      maxAnisotropy,
    );
    return GLOBAL_EARTH_ROUGHNESS_TEX;
  }

  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  GLOBAL_EARTH_ROUGHNESS_TEX = tex;
  return tex;
}

/**
 * Derives a crisp grayscale relief bumpMap directly from the shared decoded NASA image
 * (avoiding duplicate downloads of the same equirectangular photo).
 */
export function ensureDerivedBumpFromUrlAsync(
  url: string,
  contrast = 1.35,
  maxAnisotropy = 4,
  priority = 50,
): Promise<THREE.CanvasTexture> {
  const key = `${url}:${contrast}`;
  const tex = getCachedDerivedBumpFromUrl(url, contrast, maxAnisotropy);
  if (GLOBAL_DERIVED_BUMP_READY.has(key)) return Promise.resolve(tex);
  const inflight = GLOBAL_DERIVED_BUMP_PROMISES.get(key);
  if (inflight) {
    boostRealTexturePriority([url], priority);
    return inflight;
  }

  const w = 512;
  const h = 256;
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');

  const p = loadDecodedImageWithPriority(url, priority)
    .then((img) => {
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        const frame = ctx.getImageData(0, 0, w, h);
        const d = frame.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
          const val = Math.round(clamp01((lum - 0.5) * contrast + 0.5) * 255);
          d[i] = val;
          d[i + 1] = val;
          d[i + 2] = val;
          d[i + 3] = 255;
        }
        ctx.putImageData(frame, 0, 0);
        tex.needsUpdate = true;
      }
      GLOBAL_DERIVED_BUMP_READY.add(key);
      GLOBAL_DERIVED_BUMP_PROMISES.delete(key);
      return tex;
    })
    .catch((err) => {
      GLOBAL_DERIVED_BUMP_PROMISES.delete(key);
      throw err;
    });

  GLOBAL_DERIVED_BUMP_PROMISES.set(key, p);
  return p;
}

export function getCachedDerivedBumpFromUrl(
  url: string,
  contrast = 1.35,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const key = `${url}:${contrast}`;
  const existing = GLOBAL_DERIVED_BUMP_CACHE.get(key);
  if (existing) {
    existing.anisotropy = Math.max(existing.anisotropy, maxAnisotropy);
    return existing;
  }

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  GLOBAL_DERIVED_BUMP_CACHE.set(key, tex);
  return tex;
}

export function normalizeRealBodyId(idOrName: string): string | null {
  switch (idOrName) {
    case 'sun':
    case 'Matahari':
      return 'sun';
    case 'mercury':
    case 'Merkurius':
      return 'mercury';
    case 'venus':
    case 'Venus':
      return 'venus';
    case 'earth':
    case 'Bumi':
      return 'earth';
    case 'moon':
    case 'Bulan':
      return 'moon';
    case 'mars':
    case 'Mars':
      return 'mars';
    case 'jupiter':
    case 'Jupiter':
      return 'jupiter';
    case 'saturn':
    case 'Saturnus':
      return 'saturn';
    case 'uranus':
    case 'Uranus':
      return 'uranus';
    case 'neptune':
    case 'Neptunus':
      return 'neptune';
    case 'pluto':
    case 'Pluto':
      return 'pluto';
    default:
      return null;
  }
}

export function getRealSolarSystemBodyConfig(
  bodyIdOrKey: string,
): RealSolarSystemMapConfig | null {
  switch (normalizeRealBodyId(bodyIdOrKey)) {
    case 'mercury':
      return {
        mapUrl: '/textures/space/mercury_2k.jpg',
        bumpUrl: '/textures/space/mercury_2k.jpg',
        roughness: 0.94,
        metalness: 0.04,
        bumpScale: 0.055,
      };
    case 'venus':
      return {
        mapUrl: '/textures/space/venus_surface_2k.jpg',
        bumpUrl: '/textures/space/venus_surface_2k.jpg',
        cloudUrl: '/textures/space/venus_atmosphere_2k.jpg',
        cloudOpacity: 0.9,
        cloudDriftSpeed: 0.08,
        roughness: 0.82,
        metalness: 0.02,
        bumpScale: 0.025,
      };
    case 'earth':
      return {
        mapUrl: '/textures/space/earth_day_2k.jpg',
        normalUrl: '/textures/space/earth_normal_2k.jpg',
        cloudUrl: '/textures/space/earth_clouds_1k.png',
        cloudOpacity: 0.82,
        cloudDriftSpeed: 0.12,
        roughness: 1.0,
        metalness: 0.03,
        bumpScale: 0.04,
      };
    case 'moon':
      return {
        mapUrl: '/textures/space/moon_2k.jpg',
        bumpUrl: '/textures/space/moon_2k.jpg',
        roughness: 0.96,
        metalness: 0.0,
        bumpScale: 0.068,
      };
    case 'mars':
      return {
        mapUrl: '/textures/space/mars_2k.jpg',
        bumpUrl: '/textures/space/mars_2k.jpg',
        roughness: 0.92,
        metalness: 0.01,
        bumpScale: 0.058,
      };
    case 'jupiter':
      return {
        mapUrl: '/textures/space/jupiter_2k.jpg',
        roughness: 0.64,
        metalness: 0.0,
        bumpScale: 0.01,
      };
    case 'saturn':
      return {
        mapUrl: '/textures/space/saturn_2k.jpg',
        roughness: 0.62,
        metalness: 0.0,
        bumpScale: 0.008,
      };
    case 'uranus':
      return {
        mapUrl: '/textures/space/uranus_2k.jpg',
        roughness: 0.52,
        metalness: 0.0,
        bumpScale: 0.004,
      };
    case 'neptune':
      return {
        mapUrl: '/textures/space/neptune_2k.jpg',
        roughness: 0.5,
        metalness: 0.0,
        bumpScale: 0.006,
      };
    case 'pluto':
      return {
        mapUrl: '/textures/space/pluto_2k.jpg',
        bumpUrl: '/textures/space/pluto_2k.jpg',
        roughness: 0.82,
        metalness: 0.01,
        bumpScale: 0.048,
      };
    default:
      return null;
  }
}

export function getRealBodyBundleUrls(idOrName: string): string[] {
  const cid = normalizeRealBodyId(idOrName);
  if (!cid) return [];
  if (cid === 'sun') return ['/textures/space/sun_2k.jpg'];
  const cfg = getRealSolarSystemBodyConfig(cid);
  if (!cfg) return [];
  const urls = [cfg.mapUrl];
  if (cfg.normalUrl) urls.push(cfg.normalUrl);
  if (cfg.cloudUrl) urls.push(cfg.cloudUrl);
  if (cid === 'earth') {
    urls.push('/textures/space/earth_night_2k.jpg');
    urls.push('/textures/space/earth_specular_2k.jpg');
  }
  if (cid === 'saturn') {
    urls.push('/textures/space/saturn_ring_alpha_2k.png');
  }
  return urls;
}

export function getImmediateReadyRealBodyBundle(
  idOrName: string,
): RealBodyTextureBundle | null {
  const cid = normalizeRealBodyId(idOrName);
  if (!cid) return null;
  return GLOBAL_REAL_BUNDLE_CACHE.get(cid) ?? null;
}

export function getRealBodyBundleStatus(
  idOrName: string,
): 'none' | 'ready' | 'loading' | 'idle' | 'error' {
  const cid = normalizeRealBodyId(idOrName);
  if (!cid) return 'none';
  if (GLOBAL_REAL_BUNDLE_CACHE.has(cid)) return 'ready';
  if (GLOBAL_REAL_BUNDLE_PROMISES.has(cid)) return 'loading';
  if (GLOBAL_REAL_BUNDLE_FAILED.has(cid)) return 'error';
  return 'idle';
}

export function loadRealBodyTextureBundleAsync(
  idOrName: string,
  maxAnisotropy = 4,
  priority = 60,
): Promise<RealBodyTextureBundle | null> {
  const cid = normalizeRealBodyId(idOrName);
  if (!cid) return Promise.resolve(null);

  const cached = GLOBAL_REAL_BUNDLE_CACHE.get(cid);
  if (cached) return Promise.resolve(cached);

  const existing = GLOBAL_REAL_BUNDLE_PROMISES.get(cid);
  if (existing) {
    boostRealTexturePriority(getRealBodyBundleUrls(cid), priority);
    return existing;
  }

  GLOBAL_REAL_BUNDLE_FAILED.delete(cid);

  if (cid === 'sun') {
    const sunCfg: RealSolarSystemMapConfig = {
      mapUrl: '/textures/space/sun_2k.jpg',
      roughness: 1.0,
      metalness: 0.0,
      bumpScale: 0,
    };
    const p = loadRealSpaceTextureAsync(
      sunCfg.mapUrl,
      THREE.SRGBColorSpace,
      maxAnisotropy,
      priority,
    )
      .then((map) => {
        const bundle: RealBodyTextureBundle = {
          bodyId: 'sun',
          map,
          normalMap: null,
          bumpMap: null,
          roughnessMap: null,
          cloudMap: null,
          earthNightMap: null,
          ringAlphaMap: null,
          config: sunCfg,
        };
        GLOBAL_REAL_BUNDLE_CACHE.set('sun', bundle);
        GLOBAL_REAL_BUNDLE_PROMISES.delete('sun');
        notifyRealTextureStatusListeners();
        return bundle;
      })
      .catch(() => {
        GLOBAL_REAL_BUNDLE_PROMISES.delete('sun');
        GLOBAL_REAL_BUNDLE_FAILED.add('sun');
        notifyRealTextureStatusListeners();
        return null;
      });
    GLOBAL_REAL_BUNDLE_PROMISES.set('sun', p);
    notifyRealTextureStatusListeners();
    return p;
  }

  const cfg = getRealSolarSystemBodyConfig(cid);
  if (!cfg) return Promise.resolve(null);

  const p = (async (): Promise<RealBodyTextureBundle | null> => {
    try {
      const mapPromise = loadRealSpaceTextureAsync(
        cfg.mapUrl,
        THREE.SRGBColorSpace,
        maxAnisotropy,
        priority,
      );
      const normalPromise = cfg.normalUrl
        ? loadRealSpaceTextureAsync(
            cfg.normalUrl,
            THREE.NoColorSpace,
            maxAnisotropy,
            priority,
          )
        : Promise.resolve(null);
      const bumpPromise = cfg.bumpUrl
        ? ensureDerivedBumpFromUrlAsync(cfg.bumpUrl, 1.35, maxAnisotropy, priority)
        : Promise.resolve(null);
      const roughPromise =
        cid === 'earth'
          ? ensureEarthOceanRoughnessAsync(maxAnisotropy, priority)
          : Promise.resolve(null);
      const cloudPromise = cfg.cloudUrl
        ? loadRealSpaceTextureAsync(
            cfg.cloudUrl,
            THREE.SRGBColorSpace,
            maxAnisotropy,
            priority,
          )
        : Promise.resolve(null);
      const nightPromise =
        cid === 'earth'
          ? loadRealSpaceTextureAsync(
              '/textures/space/earth_night_2k.jpg',
              THREE.SRGBColorSpace,
              maxAnisotropy,
              priority,
            )
          : Promise.resolve(null);
      const ringPromise =
        cid === 'saturn'
          ? loadRealSpaceTextureAsync(
              '/textures/space/saturn_ring_alpha_2k.png',
              THREE.SRGBColorSpace,
              maxAnisotropy,
              priority,
              true,
            )
          : Promise.resolve(null);

      const [map, normalMap, bumpMap, roughnessMap, cloudMap, earthNightMap, ringAlphaMap] =
        await Promise.all([
          mapPromise,
          normalPromise,
          bumpPromise,
          roughPromise,
          cloudPromise,
          nightPromise,
          ringPromise,
        ]);

      const bundle: RealBodyTextureBundle = {
        bodyId: cid,
        map,
        normalMap,
        bumpMap,
        roughnessMap,
        cloudMap,
        earthNightMap,
        ringAlphaMap,
        config: cfg,
      };
      GLOBAL_REAL_BUNDLE_CACHE.set(cid, bundle);
      GLOBAL_REAL_BUNDLE_PROMISES.delete(cid);
      notifyRealTextureStatusListeners();
      return bundle;
    } catch {
      GLOBAL_REAL_BUNDLE_PROMISES.delete(cid);
      GLOBAL_REAL_BUNDLE_FAILED.add(cid);
      notifyRealTextureStatusListeners();
      return null;
    }
  })();

  GLOBAL_REAL_BUNDLE_PROMISES.set(cid, p);
  notifyRealTextureStatusListeners();
  return p;
}

let priorityPreloadStarted = false;

/**
 * Staged background preload of the most important NASA textures right upon entering
 * the Space Emulator:
 * - Tier 1 (Immediate): Earth atomic bundle (Day + Night + Clouds + Normal + Ocean) + Milky Way Sky
 * - Tier 2: Sun + Moon
 * - Tier 3 (Staggered 180ms): Mars, Jupiter, Saturn (surface + ring)
 * - Tier 4 (Staggered 420ms): Venus (surface + clouds), Mercury
 * Rarely-opened outer bodies (Uranus, Neptune, Pluto) remain lazy until clicked or approached.
 */
export function preloadPrioritySpaceTextures(maxAnisotropy = 4) {
  if (priorityPreloadStarted) return;
  priorityPreloadStarted = true;

  // Tier 1: Earth bundle first + Milky Way dome
  void loadRealBodyTextureBundleAsync('earth', maxAnisotropy, 95);
  void loadRealSpaceTextureAsync(
    '/textures/space/milky_way_2k.jpg',
    THREE.SRGBColorSpace,
    maxAnisotropy,
    88,
  ).catch(() => {});

  // Tier 2: Sun + Moon
  void loadRealBodyTextureBundleAsync('sun', maxAnisotropy, 82);
  void loadRealBodyTextureBundleAsync('moon', maxAnisotropy, 76);

  // Tier 3: Mars, Jupiter, Saturn (staggered gently to avoid frame hitching)
  window.setTimeout(() => {
    void loadRealBodyTextureBundleAsync('mars', maxAnisotropy, 68);
    void loadRealBodyTextureBundleAsync('jupiter', maxAnisotropy, 60);
    void loadRealBodyTextureBundleAsync('saturn', maxAnisotropy, 52);
  }, 180);

  // Tier 4: Venus + Mercury
  window.setTimeout(() => {
    void loadRealBodyTextureBundleAsync('venus', maxAnisotropy, 38);
    void loadRealBodyTextureBundleAsync('mercury', maxAnisotropy, 32);
  }, 420);
}

/**
 * Builds a radially UV-mapped RingGeometry for NASA Cassini Saturn Ring Alpha texture
 * (u = 0 inner C-ring .. 1 outer A/F-ring).
 */
export function createSaturnRadialRingMesh(
  maxAnisotropy = 4,
  innerRadius = 1.36,
  outerRadius = 2.42,
): {mesh: THREE.Mesh; geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial} {
  const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 96, 1);
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const u = clamp01((r - innerRadius) / (outerRadius - innerRadius));
    const v = 0.5 + (Math.atan2(y, x) / (Math.PI * 2)) * 0.1;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;

  const ringTex = getCachedRealSpaceTexture(
    '/textures/space/saturn_ring_alpha_2k.png',
    THREE.SRGBColorSpace,
    maxAnisotropy,
    60,
  );
  ringTex.wrapS = THREE.ClampToEdgeWrapping;
  ringTex.wrapT = THREE.ClampToEdgeWrapping;

  const material = new THREE.MeshStandardMaterial({
    map: ringTex,
    color: '#f5ead6',
    transparent: true,
    opacity: 0.9,
    alphaTest: 0.01,
    roughness: 0.74,
    metalness: 0.02,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.04,
  });

  if (!isRealSpaceTextureReady('/textures/space/saturn_ring_alpha_2k.png', THREE.SRGBColorSpace)) {
    void loadRealSpaceTextureAsync(
      '/textures/space/saturn_ring_alpha_2k.png',
      THREE.SRGBColorSpace,
      maxAnisotropy,
      80,
      true,
    )
      .then(() => {
        material.needsUpdate = true;
      })
      .catch(() => {});
  }

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return {mesh, geometry, material};
}

/**
 * Builds a clean single-layer radially UV-mapped planetary ring mesh for Uranus,
 * ringed exoplanets, or custom user-added rings ("Tambah Cincin"), with zero stacked rock dots.
 */
export function createPlanetaryRadialRingMesh(options: {
  tintHex?: string;
  innerRadius?: number;
  outerRadius?: number;
  opacity?: number;
  maxAnisotropy?: number;
}): {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  dispose: () => void;
} {
  const {
    tintHex = '#e6d4a3',
    innerRadius = 1.38,
    outerRadius = 2.28,
    opacity = 0.82,
    maxAnisotropy = 4,
  } = options;

  const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 96, 1);
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const u = clamp01((r - innerRadius) / Math.max(0.001, outerRadius - innerRadius));
    const v = 0.5;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;

  const ringTex = createRingTexture(tintHex);
  ringTex.anisotropy = maxAnisotropy;
  ringTex.wrapS = THREE.ClampToEdgeWrapping;
  ringTex.wrapT = THREE.ClampToEdgeWrapping;

  const material = new THREE.MeshStandardMaterial({
    map: ringTex,
    color: '#ffffff',
    transparent: true,
    opacity,
    alphaTest: 0.01,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 0.04,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.castShadow = true;

  return {
    mesh,
    geometry,
    material,
    dispose: () => {
      ringTex.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Feathered Hubble / JWST Real Nebula Multi-Plane Bundle (zero square borders, zero blob look).
 */
export interface RealNebulaBundle {
  group: THREE.Group;
  materials: THREE.ShaderMaterial[];
  setOpacity: (opacity: number) => void;
  dispose: () => void;
}

export function createRealNebulaLayerBundle(options: {
  imageUrl: string;
  scale: number;
  tintHex?: string;
  baseOpacity?: number;
  maxAnisotropy?: number;
}): RealNebulaBundle {
  const {
    imageUrl,
    scale,
    tintHex = '#ffffff',
    baseOpacity = 0.86,
    maxAnisotropy = 4,
  } = options;

  const tex = getCachedRealSpaceTexture(imageUrl, THREE.SRGBColorSpace, maxAnisotropy);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;

  const group = new THREE.Group();
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const materials: THREE.ShaderMaterial[] = [];

  const createLayerMat = (layerOpacity: number) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uMap: {value: tex},
        uTint: {value: new THREE.Color(tintHex)},
        uOpacity: {value: baseOpacity * layerOpacity},
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uTint;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 d = (vUv - 0.5) * 2.0;
          float r = length(d);
          if (r > 0.98) discard;
          vec3 col = texture2D(uMap, vUv).rgb * uTint;
          float luma = dot(col, vec3(0.299, 0.587, 0.114));
          // Remove dark rectangular sky pedestal cleanly while preserving delicate dust & ionized filaments
          float skyMask = smoothstep(0.035, 0.22, luma);
          float radialFade = pow(smoothstep(0.98, 0.28, r), 1.45);
          float alpha = clamp(skyMask * radialFade * uOpacity * (0.45 + luma * 0.95), 0.0, 0.95);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col * 1.15, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

  // 3 crossed oblique planes give volumetric 3D Hubble nebula presence from top, side & horizon views
  const tilts: Array<[number, number, number, number, number]> = [
    [-Math.PI / 2 + 0.25, 0.15, 0.1, 1.0, 0.92],
    [0.32, Math.PI * 0.28, -0.22, 0.88, 0.68],
    [-0.45, -Math.PI * 0.34, 0.35, 0.82, 0.62],
  ];

  tilts.forEach(([rx, ry, rz, sMul, opMul]) => {
    const mat = createLayerMat(opMul);
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.rotation.set(rx, ry, rz);
    mesh.scale.setScalar(scale * sMul);
    group.add(mesh);
    materials.push(mat);
  });

  return {
    group,
    materials,
    setOpacity: (opacity: number) => {
      tilts.forEach((t, idx) => {
        if (materials[idx]) {
          materials[idx].uniforms.uOpacity.value = baseOpacity * t[4] * opacity;
        }
      });
    },
    dispose: () => {
      planeGeo.dispose();
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Realistic Black Hole Bundle:
 * - Pure black event horizon
 * - Doppler-beamed swirling Keplerian accretion disk shader
 * - Screen/camera-facing gravitational lensing Einstein ring + photon ring shader
 * - Optional relativistic bipolar astrophysical jets
 */
export interface RealisticBlackHoleBundle {
  group: THREE.Group;
  horizonMesh: THREE.Mesh;
  diskMesh: THREE.Mesh;
  lensingMesh: THREE.Mesh;
  jetGroup: THREE.Group;
  update: (timeSec: number, camera: THREE.Camera) => void;
  setJetScale: (scale: number) => void;
  setDiskBrightness?: (intensity: number) => void;
  setTintColors?: (hotHex: string, outerHex: string) => void;
  triggerFeedSurge?: (strength?: number) => void;
  dispose: () => void;
}

export function createRealisticBlackHoleBundle(options: {
  horizonRadius?: number;
  diskInner?: number;
  diskOuter?: number;
  showJets?: boolean;
  jetLength?: number;
  tintHotHex?: string;
  tintOuterHex?: string;
  diskBrightness?: number;
}): RealisticBlackHoleBundle {
  const {
    horizonRadius = 1.0,
    diskInner = 1.45,
    diskOuter = 3.8,
    showJets = true,
    jetLength = 5.4,
    tintHotHex = '#fff4d6',
    tintOuterHex = '#ea580c',
    diskBrightness = 1.0,
  } = options;

  const group = new THREE.Group();
  let feedSurge = 0;
  let lastUpdateSec = -1;

  const horizonGeo = new THREE.SphereGeometry(horizonRadius, 36, 28);
  const horizonMat = new THREE.MeshBasicMaterial({color: '#000000'});
  const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
  group.add(horizonMesh);

  // Swirling relativistic accretion disk (Doppler beaming + Keplerian spiral plasma filaments + feed flare)
  const diskGeo = new THREE.RingGeometry(diskInner, diskOuter, 112, 1);
  const diskMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uInner: {value: diskInner},
      uOuter: {value: diskOuter},
      uSurge: {value: 0},
      uIntensity: {value: diskBrightness},
      uHotCol: {value: new THREE.Color(tintHotHex)},
      uMidCol: {value: new THREE.Color('#fb923c')},
      uOuterCol: {value: new THREE.Color(tintOuterHex)},
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uInner;
      uniform float uOuter;
      uniform float uSurge;
      uniform float uIntensity;
      uniform vec3 uHotCol;
      uniform vec3 uMidCol;
      uniform vec3 uOuterCol;
      varying vec3 vLocalPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float r = length(vLocalPos.xy);
        float rn = clamp((r - uInner) / max(0.001, uOuter - uInner), 0.0, 1.0);
        float ang = atan(vLocalPos.y, vLocalPos.x);

        // Keplerian differential shear: inner plasma orbits much faster than outer disk
        float shearAng = ang + uTime * (2.25 / (0.3 + rn)) - rn * 13.5;
        float ringBands = 0.55 + 0.45 * sin(rn * 34.0 + noise2(vec2(rn * 12.0, shearAng * 2.0)) * 3.2);
        float turb = noise2(vec2(rn * 10.0, shearAng * 3.0)) * 0.62 + noise2(vec2(rn * 24.0, shearAng * 6.0)) * 0.38;

        // Relativistic Doppler beaming (approaching side dramatically brighter)
        float doppler = 0.68 + 0.56 * cos(ang + 0.45);
        float innerEdge = smoothstep(0.0, 0.06, rn);
        float outerFade = pow(1.0 - smoothstep(0.16, 1.0, rn), 1.55);

        vec3 col = mix(uHotCol, uMidCol, smoothstep(0.02, 0.36, rn));
        col = mix(col, uOuterCol, smoothstep(0.3, 0.92, rn));
        col = mix(col, vec3(0.92, 0.72, 1.0), clamp(uSurge * 0.42 * (1.0 - rn), 0.0, 0.6));
        float surgeBoost = (1.0 + uSurge * 1.15) * clamp(uIntensity, 0.65, 2.8);
        float intensity = innerEdge * outerFade * (0.5 + 0.95 * ringBands * turb) * doppler * surgeBoost;

        gl_FragColor = vec4(col * (1.45 + (1.0 - rn) * 1.1 + uSurge * 0.85) * clamp(uIntensity, 0.75, 2.2), clamp(intensity, 0.0, 0.99));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const diskMesh = new THREE.Mesh(diskGeo, diskMat);
  diskMesh.rotation.x = Math.PI / 2 - 0.14;
  group.add(diskMesh);

  // Camera-facing Gravitational Lensing Einstein Halo + Gargantua Warped Upper/Lower Disk Arcs + Photon Ring
  const lensSize = horizonRadius * 5.2;
  const lensGeo = new THREE.PlaneGeometry(lensSize, lensSize);
  const lensMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uSurge: {value: 0},
      uIntensity: {value: diskBrightness},
      uPhotonCol: {value: new THREE.Color('#fffbeb')},
      uArcCol: {value: new THREE.Color(tintOuterHex)},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSurge;
      uniform float uIntensity;
      uniform vec3 uPhotonCol;
      uniform vec3 uArcCol;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 5.2;
        float r = length(p);
        if (r < 0.96 || r > 2.6) discard;

        float ang = atan(p.y, p.x);
        // Razor-thin asymmetric photon ring right outside event horizon shadow
        float photonRing = exp(-pow((r - 1.06) / 0.048, 2.0)) * (0.82 + 0.36 * cos(ang + 0.5));
        // Classic Gargantua bent upper & lower gravitational lensing arcs of the far-side accretion disk
        float vertMask = smoothstep(0.18, 0.88, abs(sin(ang)));
        float upperArc = exp(-pow((r - 1.38) / 0.22, 2.0)) * vertMask;
        float outerEinstein = exp(-pow((r - 1.68) / 0.32, 2.0)) * (0.2 + 0.48 * vertMask);
        float arcSwirl = 0.72 + 0.28 * sin(ang * 5.0 + uTime * 3.8 + r * 6.0);
        float doppler = 0.78 + 0.32 * cos(ang + 0.45);
        float lum = clamp(uIntensity, 0.75, 2.4);

        vec3 surgeTint = mix(uArcCol, vec3(0.75, 0.52, 1.0), clamp(uSurge * 0.45, 0.0, 0.55));
        vec3 col = (uPhotonCol * photonRing * (1.65 + uSurge * 0.9)
                 + mix(uPhotonCol, surgeTint, 0.55) * upperArc * arcSwirl * doppler * (1.15 + uSurge * 0.85)
                 + surgeTint * outerEinstein * (0.65 + uSurge * 0.75)) * lum;
        float alpha = clamp((photonRing * 0.95 + upperArc * 0.62 * arcSwirl + outerEinstein * 0.32) * (1.0 + uSurge * 0.55) * mix(1.0, lum, 0.55), 0.0, 0.98);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lensingMesh = new THREE.Mesh(lensGeo, lensMat);
  group.add(lensingMesh);

  // Spiraling inward plasma & dust accretion stream (orbital particles sucked into event horizon)
  const streamCount = 180;
  const streamPos = new Float32Array(streamCount * 3);
  const streamCol = new Float32Array(streamCount * 3);
  const streamRadii = new Float32Array(streamCount);
  const streamAngles = new Float32Array(streamCount);
  const streamHeights = new Float32Array(streamCount);
  const streamSpeeds = new Float32Array(streamCount);
  const streamHot = new THREE.Color('#fffbeb');
  const streamWarm = new THREE.Color('#fb923c');
  const streamPurple = new THREE.Color('#c084fc');
  const tmpStreamC = new THREE.Color();

  for (let i = 0; i < streamCount; i++) {
    const rn = Math.random();
    const r = diskInner * 0.9 + rn * (diskOuter * 1.18 - diskInner * 0.9);
    const a = Math.random() * Math.PI * 2;
    const h = (Math.random() - 0.5) * horizonRadius * (0.28 + rn * 0.42);
    streamRadii[i] = r;
    streamAngles[i] = a;
    streamHeights[i] = h;
    streamSpeeds[i] = 0.75 + Math.random() * 0.85;
    streamPos[i * 3] = Math.cos(a) * r;
    streamPos[i * 3 + 1] = h;
    streamPos[i * 3 + 2] = Math.sin(a) * r;
    tmpStreamC.copy(rn < 0.25 ? streamHot : rn < 0.75 ? streamWarm : streamPurple);
    streamCol[i * 3] = tmpStreamC.r;
    streamCol[i * 3 + 1] = tmpStreamC.g;
    streamCol[i * 3 + 2] = tmpStreamC.b;
  }

  const streamGeo = new THREE.BufferGeometry();
  const streamPosAttr = new THREE.BufferAttribute(streamPos, 3);
  const streamColAttr = new THREE.BufferAttribute(streamCol, 3);
  streamGeo.setAttribute('position', streamPosAttr);
  streamGeo.setAttribute('color', streamColAttr);
  const streamMat = new THREE.PointsMaterial({
    size: horizonRadius * 0.16,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const streamPoints = new THREE.Points(streamGeo, streamMat);
  streamPoints.rotation.x = 0.14;
  group.add(streamPoints);

  // Relativistic polar astrophysical jets (top + bottom cones)
  const jetGroup = new THREE.Group();
  jetGroup.visible = showJets;
  const jetGeo = new THREE.ConeGeometry(horizonRadius * 0.42, jetLength, 20, 1, true);
  jetGeo.translate(0, jetLength * 0.5, 0);
  const jetMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uSurge: {value: 0},
      uColor: {value: new THREE.Color('#93c5fd')},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSurge;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float along = vUv.y;
        float pulse = 0.72 + 0.28 * sin(along * 18.0 - uTime * (5.2 + uSurge * 4.0));
        float fade = pow(1.0 - along, 1.75) * smoothstep(0.0, 0.14, along);
        float alpha = fade * pulse * (0.38 + uSurge * 0.42);
        vec3 col = mix(uColor, vec3(0.86, 0.72, 1.0), clamp(uSurge * 0.5, 0.0, 0.7));
        gl_FragColor = vec4(col * (1.35 + uSurge * 1.15), clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const topJet = new THREE.Mesh(jetGeo, jetMat);
  topJet.position.y = jetLength + horizonRadius * 0.75;
  topJet.rotation.set(Math.PI, 0, 0);
  const bottomJet = new THREE.Mesh(jetGeo, jetMat);
  bottomJet.position.y = -(jetLength + horizonRadius * 0.75);
  jetGroup.add(topJet, bottomJet);
  group.add(jetGroup);

  let baseJetScale = 1.0;

  return {
    group,
    horizonMesh,
    diskMesh,
    lensingMesh,
    jetGroup,
    update: (timeSec: number, camera: THREE.Camera) => {
      const dt =
        lastUpdateSec >= 0 ? Math.min(0.05, Math.max(0.001, timeSec - lastUpdateSec)) : 0.016;
      lastUpdateSec = timeSec;
      feedSurge = Math.max(0, feedSurge - dt * 0.95);

      diskMat.uniforms.uTime.value = timeSec;
      diskMat.uniforms.uSurge.value = feedSurge;
      lensMat.uniforms.uTime.value = timeSec;
      lensMat.uniforms.uSurge.value = feedSurge;
      jetMat.uniforms.uTime.value = timeSec;
      jetMat.uniforms.uSurge.value = feedSurge;
      lensingMesh.quaternion.copy(camera.quaternion);
      if (jetGroup.visible) {
        const dynScale = baseJetScale * (1 + feedSurge * 0.45);
        jetGroup.scale.set(1 + feedSurge * 0.25, dynScale, 1 + feedSurge * 0.25);
      }

      // Advance inward spiraling accretion stream
      const swirlMult = 1 + feedSurge * 1.45;
      for (let i = 0; i < streamCount; i++) {
        let r = streamRadii[i];
        const rn = Math.max(0, Math.min(1, (r - horizonRadius) / Math.max(0.1, diskOuter)));
        const omega = (2.6 / (0.28 + rn)) * streamSpeeds[i] * swirlMult;
        streamAngles[i] += omega * dt;
        r -= (0.42 + (1 - rn) * 0.95) * streamSpeeds[i] * swirlMult * dt;
        if (r <= horizonRadius * 1.08) {
          r = diskOuter * (0.9 + Math.random() * 0.35);
          streamHeights[i] = (Math.random() - 0.5) * horizonRadius * 0.6;
        } else {
          streamHeights[i] *= 1 - Math.min(0.25, dt * 0.55);
        }
        streamRadii[i] = r;
        const a = streamAngles[i];
        streamPos[i * 3] = Math.cos(a) * r;
        streamPos[i * 3 + 1] = streamHeights[i];
        streamPos[i * 3 + 2] = Math.sin(a) * r;
      }
      streamPosAttr.needsUpdate = true;
    },
    setJetScale: (scale: number) => {
      baseJetScale = scale;
      jetGroup.visible = scale > 0.02;
      jetGroup.scale.set(1, scale, 1);
    },
    setDiskBrightness: (intensity: number) => {
      diskMat.uniforms.uIntensity.value = intensity;
      lensMat.uniforms.uIntensity.value = intensity;
    },
    setTintColors: (hotHex: string, outerHex: string) => {
      diskMat.uniforms.uHotCol.value.set(hotHex);
      diskMat.uniforms.uOuterCol.value.set(outerHex);
      lensMat.uniforms.uArcCol.value.set(outerHex);
    },
    triggerFeedSurge: (strength = 1.0) => {
      feedSurge = Math.min(2.6, Math.max(feedSurge, strength));
    },
    dispose: () => {
      horizonGeo.dispose();
      horizonMat.dispose();
      diskGeo.dispose();
      diskMat.dispose();
      lensGeo.dispose();
      lensMat.dispose();
      streamGeo.dispose();
      streamMat.dispose();
      jetGeo.dispose();
      jetMat.dispose();
    },
  };
}

/**
 * Animated GLSL Solar/Stellar Plasma Shader optionally grounded with real NASA SDO photosphere imagery,
 * boiling convection granules, dark magnetic sunspots, limb darkening, and chromospheric rim glow.
 */
export function createAnimatedStarMaterial(
  tempK = 5778,
  baseHex = '#fbbf24',
  solarPhotoTex: THREE.Texture | null = null,
): THREE.ShaderMaterial {
  const isRedDwarf = tempK < 3950;
  const isHotBlue = tempK > 9500;
  const coolCol = new THREE.Color(
    isHotBlue ? '#3b82f6' : isRedDwarf ? '#7c1d08' : '#b83b0a',
  );
  const midCol = new THREE.Color(
    isHotBlue ? '#93c5fd' : isRedDwarf ? '#ea580c' : baseHex,
  );
  const hotCol = new THREE.Color(
    isHotBlue ? '#f8fafc' : isRedDwarf ? '#fed7aa' : '#fff7d6',
  );

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uCoolColor: {value: coolCol},
      uMidColor: {value: midCol},
      uHotColor: {value: hotCol},
      uHeatBoost: {value: 0},
      uPhotoMap: {value: solarPhotoTex},
      uHasPhotoMap: {value: solarPhotoTex ? 1.0 : 0.0},
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vLocalPos = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCoolColor;
      uniform vec3 uMidColor;
      uniform vec3 uHotColor;
      uniform float uHeatBoost;
      uniform sampler2D uPhotoMap;
      uniform float uHasPhotoMap;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float hash31(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float vnoise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
              mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
              mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.06 + vec3(1.7, -1.3, 0.9);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        float t = uTime * 0.28;
        vec3 p = vLocalPos * 4.2 + vec3(t * 0.35, -t * 0.22, t * 0.28);
        float swirl = fbm(p * 0.72 + vec3(0.0, t * 0.18, 0.0));
        float gran = fbm(vLocalPos * 10.5 + vec3(swirl * 2.4, -t * 0.45, swirl * 1.6));
        float fineCells = vnoise(vLocalPos * 24.0 + vec3(t * 0.8, swirl * 3.0, -t * 0.6));

        // Magnetic sunspots / cooler dark convective lanes
        float spotMask = smoothstep(0.28, 0.16, swirl);
        float plasma = clamp(gran * 0.62 + fineCells * 0.28 + swirl * 0.22 - spotMask * 0.45, 0.0, 1.0);

        if (uHasPhotoMap > 0.5) {
          vec2 flowUv = vUv + vec2(uTime * 0.006, sin(vUv.x * 12.0 + uTime * 0.3) * 0.004);
          vec3 sdoCol = texture2D(uPhotoMap, flowUv).rgb;
          float sdoLum = dot(sdoCol, vec3(0.299, 0.587, 0.114));
          plasma = clamp(mix(plasma, sdoLum, 0.68), 0.0, 1.0);
        }

        vec3 col = mix(uCoolColor, uMidColor, smoothstep(0.15, 0.58, plasma));
        col = mix(col, uHotColor, smoothstep(0.55, 0.95, plasma));

        // Physical stellar limb darkening + fiery chromospheric edge glow
        float limbDark = mix(0.62, 1.08, pow(ndotv, 0.45));
        float rimFlare = pow(1.0 - ndotv, 2.6);
        col *= limbDark;
        col += mix(uMidColor, uHotColor, 0.55) * rimFlare * (1.25 + uHeatBoost * 1.1);

        // HDR brightness for cinematic UnrealBloom without washing out granules
        float hdr = (1.35 + uHeatBoost * 0.95) * (0.85 + 0.38 * plasma);
        gl_FragColor = vec4(col * hdr, 1.0);
      }
    `,
  });
}

/**
 * Animated outer chromosphere / solar corona plasma shell around stars.
 */
export function createStarCoronaShellMaterial(colorHex = '#fb923c'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uColor: {value: new THREE.Color(colorHex)},
      uHeatBoost: {value: 0},
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uHeatBoost;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      float hash31(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float vnoise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
              mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
              mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float rim = clamp(1.0 - abs(dot(N, V)), 0.0, 1.0);
        float wisps = 0.65 + 0.55 * vnoise(vLocalPos * 7.5 + vec3(uTime * 0.35, -uTime * 0.25, 0.0));
        float alpha = pow(rim, 2.75) * wisps * (0.58 + uHeatBoost * 0.55);
        gl_FragColor = vec4(uColor * (1.25 + uHeatBoost * 0.75), clamp(alpha, 0.0, 0.85));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

export interface ParticleRingBundle {
  group: THREE.Group;
  rocksInstanced: THREE.InstancedMesh;
  dustPoints: THREE.Points;
  dispose: () => void;
}

/**
 * Builds an authentic 3D planetary ring out of thousands of individual jagged orbiting
 * asteroid rocks & ice/silicate dust particles with realistic Cassini & Encke gaps.
 */
export function createPlanetaryParticleRing(options: {
  seedKey: string;
  isIceRing?: boolean;
  rockCount?: number;
  dustCount?: number;
  sharedRockGeo?: THREE.BufferGeometry;
}): ParticleRingBundle {
  const {
    seedKey,
    isIceRing = false,
    rockCount = 1600,
    dustCount = 1400,
    sharedRockGeo,
  } = options;

  const group = new THREE.Group();
  const seed = hashString(`ring:${seedKey}`);
  const rand = mulberry32(seed);

  const ownRockGeo = !sharedRockGeo;
  const rockGeo = sharedRockGeo ?? createJaggedRockGeometry(seed + 19, 0);

  const rockMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: isIceRing ? 0.68 : 0.92,
    metalness: 0.06,
    envMapIntensity: 0.08,
  });

  const rocksInstanced = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocksInstanced.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.55);
  rocksInstanced.frustumCulled = true;

  const sampleRingRadius = (): number => {
    const bandRoll = rand();
    if (bandRoll < 0.14) {
      // Faint inner C-ring (1.38 .. 1.57)
      return 1.38 + rand() * 0.19;
    } else if (bandRoll < 0.64) {
      // Dense main B-ring (1.57 .. 1.97)
      return 1.57 + Math.pow(rand(), 0.92) * 0.4;
    } else if (bandRoll < 0.89) {
      // Outer A-ring inner zone after Cassini Division gap (2.06 .. 2.23)
      return 2.06 + rand() * 0.17;
    } else if (bandRoll < 0.97) {
      // Outer A-ring beyond narrow Encke gap (2.26 .. 2.36)
      return 2.26 + rand() * 0.1;
    }
    // Narrow clumpy shepherd F-ring (2.40 .. 2.45)
    return 2.4 + rand() * 0.05;
  };

  const rockyPalette = isIceRing
    ? ['#c8bfb0', '#b2a694', '#8f8578', '#dcd6c8', '#9e8f7d', '#736a60']
    : ['#8c8277', '#786b5f', '#5c554e', '#a3978a', '#6e5e4e', '#4d4640'];

  const dummyPos = new THREE.Vector3();
  const dummyQuat = new THREE.Quaternion();
  const dummyEuler = new THREE.Euler();
  const dummyScale = new THREE.Vector3();
  const dummyMat = new THREE.Matrix4();
  const tmpCol = new THREE.Color();

  for (let i = 0; i < rockCount; i++) {
    const r = sampleRingRadius();
    const angle = rand() * Math.PI * 2;
    const thickness = r < 1.57 ? 0.045 : 0.028;
    const y = (rand() - 0.5) * thickness;

    dummyPos.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummyEuler.set(rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2);
    dummyQuat.setFromEuler(dummyEuler);

    // Power-law asteroid boulder sizing: lots of pebbles + varied boulders + rare moonlets
    const baseSize = 0.0085 + Math.pow(rand(), 3.2) * 0.036;
    dummyScale.set(
      baseSize * (0.75 + rand() * 0.65),
      baseSize * (0.55 + rand() * 0.55),
      baseSize * (0.75 + rand() * 0.65),
    );
    dummyMat.compose(dummyPos, dummyQuat, dummyScale);
    rocksInstanced.setMatrixAt(i, dummyMat);

    const shade = 0.72 + rand() * 0.36;
    tmpCol.set(rockyPalette[i % rockyPalette.length]).multiplyScalar(shade);
    rocksInstanced.setColorAt(i, tmpCol);
  }
  rocksInstanced.instanceMatrix.needsUpdate = true;
  if (rocksInstanced.instanceColor) rocksInstanced.instanceColor.needsUpdate = true;
  group.add(rocksInstanced);

  // Fine icy/silicate micro-debris cloud between boulders (zero flat disc!)
  const dustPos = new Float32Array(dustCount * 3);
  const dustCol = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = sampleRingRadius();
    const angle = rand() * Math.PI * 2;
    dustPos[i * 3] = Math.cos(angle) * r;
    dustPos[i * 3 + 1] = (rand() - 0.5) * 0.022;
    dustPos[i * 3 + 2] = Math.sin(angle) * r;

    tmpCol
      .set(rockyPalette[(i * 7) % rockyPalette.length])
      .multiplyScalar(0.65 + rand() * 0.45);
    dustCol[i * 3] = tmpCol.r;
    dustCol[i * 3 + 1] = tmpCol.g;
    dustCol[i * 3 + 2] = tmpCol.b;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
  dustGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.55);
  const dustMat = new THREE.PointsMaterial({
    size: 0.042,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: isIceRing ? 0.5 : 0.4,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = true;
  group.add(dustPoints);

  return {
    group,
    rocksInstanced,
    dustPoints,
    dispose: () => {
      if (ownRockGeo) rockGeo.dispose();
      rockMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
    },
  };
}

export interface PlanetCraterRecord {
  dir: THREE.Vector3;
  radiusAngle: number;
  depth: number;
  hits: number;
  regionLabel?: string;
}

export interface PlanetSliceSegment {
  a: THREE.Vector3;
  b: THREE.Vector3;
  widthAngle: number;
  depth: number;
}

export interface PlanetDamageOverlay {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  albedoCanvas: HTMLCanvasElement;
  albedoCtx: CanvasRenderingContext2D;
  emissiveCanvas: HTMLCanvasElement;
  emissiveCtx: CanvasRenderingContext2D;
  albedoTex: THREE.CanvasTexture;
  emissiveTex: THREE.CanvasTexture;
  needsTextureUpload: boolean;
  needsGeometryUpdate: boolean;
  lastCoolTime: number;
  scars: Array<{dir: THREE.Vector3; hits: number; radiusFrac: number}>;
  craters: PlanetCraterRecord[];
  sliceSegments: PlanetSliceSegment[];
  crackPct: number;
  slicePct: number;
  holeCount: number;
  damagedRegions: string[];
  lastLaserDir: THREE.Vector3 | null;
  cutPlaneNormal: THREE.Vector3 | null;
  sliceAccumArc: number;
  dispose: () => void;
}

/**
 * Maps a unit local surface vector on a planet to a readable Indonesian surface region name.
 */
export function describeSurfaceRegion(
  localDir: THREE.Vector3,
  bodyId?: string,
  textureKind?: string,
): string {
  const d = localDir.clone().normalize();
  const latDeg = (Math.asin(Math.max(-1, Math.min(1, d.y))) * 180) / Math.PI;
  let u = 0.5 - Math.atan2(d.z, d.x) / (Math.PI * 2);
  if (u < 0) u += 1;
  if (u >= 1) u -= 1;
  const lonDeg = (u - 0.5) * 360;

  if (latDeg >= 62) return 'Kutub Utara';
  if (latDeg <= -62) return 'Kutub Selatan';

  const isEarth = bodyId === 'earth' || textureKind === 'earth';
  if (isEarth) {
    if (lonDeg >= 52 && lonDeg <= 152 && latDeg >= -12) return 'Asia';
    if (lonDeg >= 108 && lonDeg <= 165 && latDeg < -12) return 'Australia';
    if (lonDeg >= -15 && lonDeg < 52 && latDeg >= 35) return 'Eropa';
    if (lonDeg >= -20 && lonDeg < 52 && latDeg < 35) return 'Afrika';
    if (lonDeg >= -148 && lonDeg < -32 && latDeg >= 12) return 'Amerika Utara';
    if (lonDeg >= -92 && lonDeg < -32 && latDeg < 12) return 'Amerika Selatan';
    return Math.abs(lonDeg) > 145 ? 'Samudra Pasifik' : 'Samudra';
  }

  if (Math.abs(latDeg) < 22) {
    return lonDeg >= 0 ? 'Ekuator Timur' : 'Ekuator Barat';
  }
  return latDeg > 0 ? 'Belahan Utara' : 'Belahan Selatan';
}

export function formatPlanetDamageReport(
  bodyName: string,
  stats: {
    crackPct?: number;
    slicePct?: number;
    holeCount?: number;
    damagedRegions?: string[];
  },
): string {
  const crack = Math.min(100, Math.round(stats.crackPct ?? 0));
  const slice = Math.min(100, Math.round(stats.slicePct ?? 0));
  const holes = Math.max(0, Math.round(stats.holeCount ?? 0));
  const regions = stats.damagedRegions ?? [];
  const parts: string[] = [];
  if (crack > 0) parts.push(`Retak ${crack}%`);
  if (holes > 0) {
    const regTxt = regions.length > 0 ? ` di ${regions[regions.length - 1]}` : '';
    parts.push(`Bolong${holes > 1 ? ` (${holes}x)` : ''}${regTxt}`);
  }
  if (slice > 0) parts.push(`Terbelah ${slice}%`);
  if (parts.length === 0) return `${bodyName}: Utuh 100%`;
  return `${bodyName}: ${parts.join(', ')}`;
}

/**
 * Per-planet lazy-allocated spherical damage, fracture crack, borehole, and laser-cut canvas overlay.
 */
export function createPlanetDamageOverlay(
  sphereGeo: THREE.BufferGeometry,
  width = 768,
  height = 384,
): PlanetDamageOverlay | null {
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const albedoCtx = albedoCanvas.getContext('2d');

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = width;
  emissiveCanvas.height = height;
  const emissiveCtx = emissiveCanvas.getContext('2d');

  if (!albedoCtx || !emissiveCtx) return null;

  albedoCtx.clearRect(0, 0, width, height);
  emissiveCtx.fillStyle = '#000000';
  emissiveCtx.fillRect(0, 0, width, height);

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.wrapS = THREE.RepeatWrapping;

  const emissiveTex = new THREE.CanvasTexture(emissiveCanvas);
  emissiveTex.colorSpace = THREE.SRGBColorSpace;
  emissiveTex.wrapS = THREE.RepeatWrapping;

  const material = new THREE.MeshStandardMaterial({
    map: albedoTex,
    emissiveMap: emissiveTex,
    emissive: new THREE.Color('#ff5a1f'),
    emissiveIntensity: 1.95,
    transparent: true,
    roughness: 0.92,
    metalness: 0.06,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const mesh = new THREE.Mesh(sphereGeo, material);
  mesh.scale.setScalar(1.0025);
  mesh.renderOrder = 2;

  return {
    mesh,
    material,
    albedoCanvas,
    albedoCtx,
    emissiveCanvas,
    emissiveCtx,
    albedoTex,
    emissiveTex,
    needsTextureUpload: false,
    needsGeometryUpdate: false,
    lastCoolTime: 0,
    scars: [],
    craters: [],
    sliceSegments: [],
    crackPct: 0,
    slicePct: 0,
    holeCount: 0,
    damagedRegions: [],
    lastLaserDir: null,
    cutPlaneNormal: null,
    sliceAccumArc: 0,
    dispose: () => {
      albedoTex.dispose();
      emissiveTex.dispose();
      material.dispose();
    },
  };
}

function drawBranchingFractureNetwork(
  albedoCtx: CanvasRenderingContext2D,
  emissiveCtx: CanvasRenderingContext2D,
  rPx: number,
  armCount: number,
  magmaStrength: number,
): void {
  for (let a = 0; a < armCount; a++) {
    let ang = (a / armCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.52;
    let rx = Math.cos(ang) * rPx * 0.35;
    let ry = Math.sin(ang) * rPx * 0.35;

    const pts: Array<{x: number; y: number}> = [{x: 0, y: 0}, {x: rx, y: ry}];
    const branches: Array<Array<{x: number; y: number}>> = [];
    const segs = 3 + Math.floor(Math.random() * 4);
    for (let s = 0; s < segs; s++) {
      ang += (Math.random() - 0.5) * 0.72;
      const step = rPx * (0.45 + Math.random() * 0.58);
      rx += Math.cos(ang) * step;
      ry += Math.sin(ang) * step;
      pts.push({x: rx, y: ry});

      if (s >= 1 && Math.random() < 0.7) {
        const bAng = ang + (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.6);
        const bLen = rPx * (0.4 + Math.random() * 0.6);
        const midX = rx + Math.cos(bAng) * bLen * 0.55;
        const midY = ry + Math.sin(bAng) * bLen * 0.55;
        const endX = midX + Math.cos(bAng + (Math.random() - 0.5) * 0.5) * bLen * 0.65;
        const endY = midY + Math.sin(bAng + (Math.random() - 0.5) * 0.5) * bLen * 0.65;
        branches.push([{x: rx, y: ry}, {x: midX, y: midY}, {x: endX, y: endY}]);
      }
    }

    // Crisp dark/black main cracks & forked sub-fractures on albedo
    albedoCtx.save();
    albedoCtx.lineCap = 'round';
    albedoCtx.lineJoin = 'round';
    albedoCtx.beginPath();
    albedoCtx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) albedoCtx.lineTo(pts[i].x, pts[i].y);
    albedoCtx.strokeStyle = 'rgba(5, 4, 7, 0.96)';
    albedoCtx.lineWidth = Math.max(1.25, rPx * 0.16);
    albedoCtx.stroke();

    albedoCtx.strokeStyle = 'rgba(18, 12, 12, 0.9)';
    albedoCtx.lineWidth = Math.max(0.85, rPx * 0.09);
    for (const br of branches) {
      albedoCtx.beginPath();
      albedoCtx.moveTo(br[0].x, br[0].y);
      for (let i = 1; i < br.length; i++) albedoCtx.lineTo(br[i].x, br[i].y);
      albedoCtx.stroke();
    }
    albedoCtx.restore();

    if (magmaStrength > 0.15) {
      emissiveCtx.save();
      emissiveCtx.globalCompositeOperation = 'lighter';
      emissiveCtx.lineCap = 'round';
      emissiveCtx.lineJoin = 'round';
      emissiveCtx.beginPath();
      emissiveCtx.moveTo(pts[0].x, pts[0].y);
      const hotCount = Math.max(2, Math.ceil(pts.length * 0.72));
      for (let i = 1; i < hotCount; i++) emissiveCtx.lineTo(pts[i].x, pts[i].y);
      emissiveCtx.strokeStyle = `rgba(255, 120, 28, ${Math.min(0.92, magmaStrength * 0.75).toFixed(2)})`;
      emissiveCtx.lineWidth = Math.max(0.9, rPx * 0.09);
      emissiveCtx.stroke();
      emissiveCtx.restore();
    }
  }
}

/**
 * Stamps a tiny explorer landing pad scuff mark onto the surface without scorching or damage.
 */
export function stampLandingMark(
  overlay: PlanetDamageOverlay,
  localDir: THREE.Vector3,
): void {
  const {albedoCtx, albedoCanvas} = overlay;
  const w = albedoCanvas.width;
  const h = albedoCanvas.height;

  const dir = localDir.clone().normalize();
  let u = 0.5 - Math.atan2(dir.z, dir.x) / (Math.PI * 2);
  if (u < 0) u += 1;
  if (u >= 1) u -= 1;
  const v = Math.acos(Math.max(-1, Math.min(1, dir.y))) / Math.PI;

  const cx = u * w;
  const cy = v * h;
  const rPx = Math.max(2.2, h * 0.011);
  const latStretch = 1 / Math.max(0.32, Math.sin(v * Math.PI));

  const paintMark = (px: number) => {
    albedoCtx.save();
    albedoCtx.translate(px, cy);
    albedoCtx.scale(latStretch, 1);
    const padGrad = albedoCtx.createRadialGradient(0, 0, rPx * 0.2, 0, 0, rPx * 1.4);
    padGrad.addColorStop(0, 'rgba(203, 213, 225, 0.72)');
    padGrad.addColorStop(0.5, 'rgba(71, 85, 105, 0.48)');
    padGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    albedoCtx.fillStyle = padGrad;
    albedoCtx.beginPath();
    albedoCtx.arc(0, 0, rPx * 1.4, 0, Math.PI * 2);
    albedoCtx.fill();

    albedoCtx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    albedoCtx.lineWidth = Math.max(0.7, rPx * 0.3);
    albedoCtx.beginPath();
    albedoCtx.arc(0, 0, rPx * 0.75, 0, Math.PI * 2);
    albedoCtx.stroke();
    albedoCtx.restore();
  };

  paintMark(cx);
  if (cx < rPx * latStretch * 2) paintMark(cx + w);
  if (cx > w - rPx * latStretch * 2) paintMark(cx - w);
  overlay.needsTextureUpload = true;
}

/**
 * Stamps a deep charred borehole / blast crater + branching black fractures + molten interior,
 * and records physical 3D vertex deformation depth.
 */
export function stampPlanetDamage(
  overlay: PlanetDamageOverlay,
  localDir: THREE.Vector3,
  radiusFrac = 0.04,
  heatIntensity = 0.35,
  drawCracks = true,
  planetHp = 100,
  regionLabel?: string,
): void {
  const {albedoCtx, emissiveCtx, albedoCanvas} = overlay;
  const w = albedoCanvas.width;
  const h = albedoCanvas.height;

  const dir = localDir.clone().normalize();

  // Check if hitting near an existing crater so repeated hits drill deeper & wider
  let matchedScar = overlay.scars.find((s) => dir.dot(s.dir) > 0.955);
  if (matchedScar) {
    matchedScar.hits += 1;
    matchedScar.radiusFrac = Math.min(
      0.24,
      Math.max(matchedScar.radiusFrac, radiusFrac) * (1 + Math.min(4, matchedScar.hits - 1) * 0.22),
    );
  } else {
    matchedScar = {dir: dir.clone(), hits: 1, radiusFrac};
    overlay.scars.push(matchedScar);
    if (overlay.scars.length > 90) overlay.scars.shift();
  }

  // Record physical 3D crater / borehole depression
  const radiusAngle = Math.max(0.09, Math.min(0.55, matchedScar.radiusFrac * 3.1));
  const craterDepth = Math.min(0.36, 0.075 + radiusFrac * 1.45 + (matchedScar.hits - 1) * 0.045);
  let matchedCrater = overlay.craters.find((c) => dir.dot(c.dir) > 0.94);
  if (matchedCrater) {
    matchedCrater.hits += 1;
    matchedCrater.radiusAngle = Math.min(0.62, Math.max(matchedCrater.radiusAngle, radiusAngle) * 1.09);
    matchedCrater.depth = Math.min(0.38, Math.max(matchedCrater.depth, craterDepth) + 0.032);
  } else {
    matchedCrater = {
      dir: dir.clone(),
      radiusAngle,
      depth: craterDepth,
      hits: 1,
      regionLabel,
    };
    overlay.craters.push(matchedCrater);
    if (overlay.craters.length > 48) overlay.craters.shift();
    if (craterDepth >= 0.08 || heatIntensity >= 0.25) {
      overlay.holeCount += 1;
    }
  }

  if (regionLabel && !overlay.damagedRegions.includes(regionLabel)) {
    overlay.damagedRegions.push(regionLabel);
    if (overlay.damagedRegions.length > 5) overlay.damagedRegions.shift();
  }

  const crackBoost = Math.max(4, Math.round(radiusFrac * 175 + heatIntensity * 10));
  overlay.crackPct = Math.min(100, overlay.crackPct + crackBoost);
  overlay.needsGeometryUpdate = true;

  const effRadiusFrac = matchedScar.radiusFrac;
  const stackBonus = Math.min(0.85, (matchedScar.hits - 1) * 0.24);
  const hpBonus = planetHp <= 45 ? Math.min(0.65, ((45 - planetHp) / 45) * 0.65) : 0;
  const effHeat = heatIntensity + stackBonus + hpBonus;

  let u = 0.5 - Math.atan2(dir.z, dir.x) / (Math.PI * 2);
  if (u < 0) u += 1;
  if (u >= 1) u -= 1;
  const v = Math.acos(Math.max(-1, Math.min(1, dir.y))) / Math.PI;

  const cx = u * w;
  const cy = v * h;
  const rPx = Math.max(3.2, effRadiusFrac * h);
  const latStretch = 1 / Math.max(0.32, Math.sin(v * Math.PI));

  const paintAt = (px: number) => {
    // 1. Abyssal dark hollowed pit + charred ejecta rim on Albedo overlay
    albedoCtx.save();
    albedoCtx.translate(px, cy);
    albedoCtx.scale(latStretch, 1);

    const scorchGrad = albedoCtx.createRadialGradient(0, 0, rPx * 0.08, 0, 0, rPx * 1.55);
    scorchGrad.addColorStop(0, 'rgba(3, 2, 5, 0.99)');
    scorchGrad.addColorStop(0.38, 'rgba(12, 8, 10, 0.96)');
    scorchGrad.addColorStop(0.68, 'rgba(46, 30, 24, 0.84)');
    scorchGrad.addColorStop(0.86, 'rgba(84, 58, 46, 0.45)');
    scorchGrad.addColorStop(1, 'rgba(20, 16, 16, 0)');
    albedoCtx.fillStyle = scorchGrad;
    albedoCtx.beginPath();
    albedoCtx.arc(0, 0, rPx * 1.55, 0, Math.PI * 2);
    albedoCtx.fill();

    // Jagged dark borehole rim for crisp hollow appearance
    albedoCtx.strokeStyle = 'rgba(24, 16, 14, 0.9)';
    albedoCtx.lineWidth = Math.max(1.0, rPx * 0.14);
    albedoCtx.beginPath();
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const rad = rPx * (0.64 + ((k % 3) - 1) * 0.07);
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (k === 0) albedoCtx.moveTo(x, y);
      else albedoCtx.lineTo(x, y);
    }
    albedoCtx.closePath();
    albedoCtx.stroke();
    albedoCtx.restore();

    if (drawCracks) {
      albedoCtx.save();
      albedoCtx.translate(px, cy);
      albedoCtx.scale(latStretch, 1);
      emissiveCtx.save();
      emissiveCtx.translate(px, cy);
      emissiveCtx.scale(latStretch, 1);

      const armCount = 4 + Math.min(6, matchedScar!.hits + (effRadiusFrac >= 0.06 ? 2 : 0));
      drawBranchingFractureNetwork(
        albedoCtx,
        emissiveCtx,
        rPx,
        armCount,
        effHeat >= 0.3 ? Math.min(1, effHeat * 0.75) : 0,
      );

      emissiveCtx.restore();
      albedoCtx.restore();
    }

    // 2. Concentrated molten magma pit in deep holes/cracks (without tinting whole continent red)
    if (effHeat >= 0.28) {
      const glowScale = Math.min(1.2, (effHeat - 0.14) * 0.92);
      emissiveCtx.save();
      emissiveCtx.translate(px, cy);
      emissiveCtx.scale(latStretch, 1);

      const glowGrad = emissiveCtx.createRadialGradient(0, 0, 0, 0, 0, rPx * 0.82);
      const a0 = Math.min(0.98, 0.72 * glowScale);
      const a1 = Math.min(0.85, 0.52 * glowScale);
      glowGrad.addColorStop(0, `rgba(255, 240, 180, ${a0.toFixed(2)})`);
      glowGrad.addColorStop(0.36, `rgba(249, 115, 22, ${a1.toFixed(2)})`);
      glowGrad.addColorStop(0.74, `rgba(153, 27, 27, ${(a1 * 0.35).toFixed(2)})`);
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      emissiveCtx.globalCompositeOperation = 'lighter';
      emissiveCtx.fillStyle = glowGrad;
      emissiveCtx.beginPath();
      emissiveCtx.arc(0, 0, rPx * 0.82, 0, Math.PI * 2);
      emissiveCtx.fill();
      emissiveCtx.restore();
    }
  };

  paintAt(cx);
  if (cx < rPx * latStretch * 2.5) paintAt(cx + w);
  if (cx > w - rPx * latStretch * 2.5) paintAt(cx - w);

  overlay.needsTextureUpload = true;
}

/**
 * Continuously carves a deep molten apple-slice trench along the swept laser path across a planet surface.
 */
export function stampLaserSliceSegment(
  overlay: PlanetDamageOverlay,
  fromDir: THREE.Vector3,
  toDir: THREE.Vector3,
  widthFrac = 0.036,
  laserColor: 'red' | 'blue' = 'red',
  regionLabel?: string,
): {arcAngle: number; slicePct: number; holeCount: number; crackPct: number} {
  const d0 = fromDir.clone().normalize();
  const d1 = toDir.clone().normalize();
  const dot = Math.max(-1, Math.min(1, d0.dot(d1)));
  const arcAngle = Math.acos(dot);

  if (regionLabel && !overlay.damagedRegions.includes(regionLabel)) {
    overlay.damagedRegions.push(regionLabel);
    if (overlay.damagedRegions.length > 5) overlay.damagedRegions.shift();
  }

  // Dwelling in one spot drills a deeper molten borehole
  if (arcAngle < 0.018) {
    stampPlanetDamage(
      overlay,
      d1,
      Math.max(0.038, widthFrac * 1.2),
      0.78,
      true,
      60,
      regionLabel,
    );
    overlay.sliceAccumArc += 0.025;
    overlay.slicePct = Math.min(100, Math.round((overlay.sliceAccumArc / (Math.PI * 1.4)) * 100));
    return {
      arcAngle,
      slicePct: overlay.slicePct,
      holeCount: overlay.holeCount,
      crackPct: overlay.crackPct,
    };
  }

  // Update estimated cut-plane normal from swept cross-product
  const segNormal = new THREE.Vector3().crossVectors(d0, d1);
  if (segNormal.lengthSq() > 1e-6) {
    segNormal.normalize();
    if (!overlay.cutPlaneNormal) {
      overlay.cutPlaneNormal = segNormal;
    } else {
      if (overlay.cutPlaneNormal.dot(segNormal) < 0) segNormal.negate();
      overlay.cutPlaneNormal.lerp(segNormal, 0.25).normalize();
    }
  }

  // Record geodesic 3D trench segment for concave mesh carving
  const widthAngle = Math.max(0.075, Math.min(0.22, widthFrac * 2.4));
  overlay.sliceSegments.push({
    a: d0.clone(),
    b: d1.clone(),
    widthAngle,
    depth: 0.24,
  });
  if (overlay.sliceSegments.length > 140) overlay.sliceSegments.shift();
  overlay.needsGeometryUpdate = true;

  overlay.sliceAccumArc += arcAngle;
  overlay.slicePct = Math.min(100, Math.round((overlay.sliceAccumArc / (Math.PI * 1.4)) * 100));
  overlay.crackPct = Math.min(100, overlay.crackPct + Math.max(2, Math.round(arcAngle * 42)));
  if (overlay.holeCount === 0) overlay.holeCount = 1;

  const {albedoCtx, emissiveCtx, albedoCanvas} = overlay;
  const w = albedoCanvas.width;
  const h = albedoCanvas.height;
  const rPx = Math.max(3.0, widthFrac * h);

  const steps = Math.max(2, Math.min(22, Math.ceil(arcAngle / 0.022)));
  const tmp = new THREE.Vector3();

  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    tmp.lerpVectors(d0, d1, t).normalize();
    let u = 0.5 - Math.atan2(tmp.z, tmp.x) / (Math.PI * 2);
    if (u < 0) u += 1;
    if (u >= 1) u -= 1;
    const v = Math.acos(Math.max(-1, Math.min(1, tmp.y))) / Math.PI;
    const cx = u * w;
    const cy = v * h;
    const latStretch = 1 / Math.max(0.32, Math.sin(v * Math.PI));

    const paintStep = (px: number) => {
      albedoCtx.save();
      albedoCtx.translate(px, cy);
      albedoCtx.scale(latStretch, 1);

      // Deep dark charred cut groove
      const g = albedoCtx.createRadialGradient(0, 0, rPx * 0.12, 0, 0, rPx * 1.45);
      g.addColorStop(0, 'rgba(2, 2, 4, 0.99)');
      g.addColorStop(0.45, 'rgba(18, 12, 12, 0.94)');
      g.addColorStop(0.8, 'rgba(62, 40, 32, 0.55)');
      g.addColorStop(1, 'rgba(16, 12, 12, 0)');
      albedoCtx.fillStyle = g;
      albedoCtx.beginPath();
      albedoCtx.arc(0, 0, rPx * 1.45, 0, Math.PI * 2);
      albedoCtx.fill();

      // Occasional branching side-cracks along the cut trench
      if (s % 2 === 0) {
        for (let k = 0; k < 2; k++) {
          const ang = Math.random() * Math.PI * 2;
          const len = rPx * (1.2 + Math.random() * 1.4);
          albedoCtx.beginPath();
          albedoCtx.moveTo(0, 0);
          albedoCtx.lineTo(Math.cos(ang) * len * 0.55, Math.sin(ang) * len * 0.55);
          albedoCtx.lineTo(
            Math.cos(ang + (Math.random() - 0.5) * 0.6) * len,
            Math.sin(ang + (Math.random() - 0.5) * 0.6) * len,
          );
          albedoCtx.strokeStyle = 'rgba(5, 4, 7, 0.92)';
          albedoCtx.lineWidth = Math.max(1.0, rPx * 0.14);
          albedoCtx.stroke();
        }
      }
      albedoCtx.restore();

      emissiveCtx.save();
      emissiveCtx.translate(px, cy);
      emissiveCtx.scale(latStretch, 1);
      emissiveCtx.globalCompositeOperation = 'lighter';
      const eg = emissiveCtx.createRadialGradient(0, 0, 0, 0, 0, rPx * 0.9);
      if (laserColor === 'blue') {
        eg.addColorStop(0, 'rgba(224, 248, 255, 0.95)');
        eg.addColorStop(0.42, 'rgba(56, 189, 248, 0.72)');
        eg.addColorStop(0.85, 'rgba(30, 64, 175, 0.22)');
      } else {
        eg.addColorStop(0, 'rgba(255, 245, 190, 0.96)');
        eg.addColorStop(0.42, 'rgba(249, 115, 22, 0.78)');
        eg.addColorStop(0.85, 'rgba(185, 28, 28, 0.25)');
      }
      eg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      emissiveCtx.fillStyle = eg;
      emissiveCtx.beginPath();
      emissiveCtx.arc(0, 0, rPx * 0.9, 0, Math.PI * 2);
      emissiveCtx.fill();
      emissiveCtx.restore();
    };

    paintStep(cx);
    if (cx < rPx * latStretch * 2) paintStep(cx + w);
    if (cx > w - rPx * latStretch * 2) paintStep(cx - w);
  }

  overlay.needsTextureUpload = true;
  return {
    arcAngle,
    slicePct: overlay.slicePct,
    holeCount: overlay.holeCount,
    crackPct: overlay.crackPct,
  };
}

const _deformN = new THREE.Vector3();
const _deformAB = new THREE.Vector3();
const _deformAP = new THREE.Vector3();
const _deformProj = new THREE.Vector3();

/**
 * Physically indents a planet's cloned BufferGeometry vertices inward at impact boreholes & laser-cut trenches
 * so the planet visibly changes silhouette like a sliced/dented apple.
 */
export function deformPlanetGeometry(
  basePositions: Float32Array,
  geo: THREE.BufferGeometry,
  overlay: PlanetDamageOverlay,
  maxInset = 0.38,
): void {
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!posAttr) return;
  const arr = posAttr.array as Float32Array;
  const count = posAttr.count;
  const craters = overlay.craters;
  const slices = overlay.sliceSegments;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const bx = basePositions[i3];
    const by = basePositions[i3 + 1];
    const bz = basePositions[i3 + 2];
    const r0 = Math.hypot(bx, by, bz);
    if (r0 < 1e-5) continue;
    const nx = bx / r0;
    const ny = by / r0;
    const nz = bz / r0;
    _deformN.set(nx, ny, nz);

    let indent = 0;
    let rimBoost = 0;

    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const dot = Math.max(-1, Math.min(1, nx * cr.dir.x + ny * cr.dir.y + nz * cr.dir.z));
      // Fast cosine rejection before acos
      if (dot < 0.72) continue;
      const ang = Math.acos(dot);
      if (ang < cr.radiusAngle) {
        const u = 1 - ang / cr.radiusAngle;
        const bowl = Math.pow(u, 1.45) * cr.depth;
        if (bowl > indent) indent = bowl;
      } else if (ang < cr.radiusAngle * 1.24) {
        const rimT = 1 - Math.abs(ang - cr.radiusAngle * 1.1) / (cr.radiusAngle * 0.14);
        if (rimT > 0) rimBoost = Math.max(rimBoost, rimT * 0.016);
      }
    }

    for (let s = 0; s < slices.length; s++) {
      const seg = slices[s];
      // Quick midpoint dot reject
      const midDot =
        nx * (seg.a.x + seg.b.x) + ny * (seg.a.y + seg.b.y) + nz * (seg.a.z + seg.b.z);
      if (midDot < 0.5) continue;
      _deformAB.subVectors(seg.b, seg.a);
      const abLenSq = _deformAB.lengthSq();
      let t = 0;
      if (abLenSq > 1e-8) {
        _deformAP.subVectors(_deformN, seg.a);
        t = Math.max(0, Math.min(1, _deformAP.dot(_deformAB) / abLenSq));
      }
      _deformProj.copy(seg.a).addScaledVector(_deformAB, t).normalize();
      const dotP = Math.max(-1, Math.min(1, _deformN.dot(_deformProj)));
      const ang = Math.acos(dotP);
      if (ang < seg.widthAngle) {
        const u = 1 - ang / seg.widthAngle;
        const cut = Math.pow(u, 1.15) * seg.depth;
        if (cut > indent) indent = cut;
      }
    }

    const scale = 1 - Math.min(maxInset, indent) + (indent > 0.03 ? 0 : rimBoost);
    arr[i3] = bx * scale;
    arr[i3 + 1] = by * scale;
    arr[i3 + 2] = bz * scale;
  }

  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  overlay.needsGeometryUpdate = false;
}

/**
 * Creates a split-hemisphere geometry for a sliced-in-two planet (like a cut apple).
 */
export function buildSplitHemisphereGeometry(
  side: 'pos' | 'neg',
  normal: {x: number; y: number; z: number},
  widthSegs = 40,
  heightSegs = 28,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, widthSegs, heightSegs);
  const n = new THREE.Vector3(normal.x, normal.y, normal.z);
  if (n.lengthSq() < 1e-6) n.set(1, 0, 0);
  else n.normalize();

  const sign = side === 'pos' ? 1 : -1;
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const dot = v.dot(n);
    const signedDot = dot * sign;
    if (signedDot < 0.018) {
      // Flatten back-hemisphere vertices right behind the exposed cross-section cap
      const push = (0.018 - signedDot) * sign;
      v.addScaledVector(n, push);
      // Slight inward bevel at the cut rim so it sits neatly behind the cross-section disc
      v.multiplyScalar(0.986);
    } else if (signedDot < 0.14) {
      const jag = Math.sin(v.x * 13 + v.y * 17 + v.z * 11) * 0.018;
      v.multiplyScalar(1 + jag);
    }
    posAttr.setXYZ(i, v.x, v.y, v.z);
  }

  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Generates a glowing planetary interior cross-section cap material (inner core, outer core, molten mantle, crust).
 */
export function createMoltenCrossSectionCapMaterial(
  baseColorHex: string,
  isRocky = true,
): {material: THREE.MeshStandardMaterial; dispose: () => void} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const ectx = emissiveCanvas.getContext('2d')!;

  const half = size / 2;
  const rad = half * 0.99;

  ctx.clearRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(half, half, 0, half, half, rad);
  if (isRocky) {
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.22, '#facc15');
    grad.addColorStop(0.42, '#ea580c');
    grad.addColorStop(0.76, '#7c2d12');
    grad.addColorStop(0.92, '#292524');
    grad.addColorStop(1, baseColorHex);
  } else {
    grad.addColorStop(0, '#e0f2fe');
    grad.addColorStop(0.24, '#38bdf8');
    grad.addColorStop(0.55, '#1d4ed8');
    grad.addColorStop(0.88, baseColorHex);
    grad.addColorStop(1, '#0f172a');
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(half, half, rad, 0, Math.PI * 2);
  ctx.fill();

  // Radial tectonic fracture veins across the cut face
  ctx.strokeStyle = 'rgba(15, 8, 6, 0.52)';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + (i % 3) * 0.12;
    const rStart = rad * (0.28 + (i % 4) * 0.08);
    const rEnd = rad * (0.88 + (i % 2) * 0.08);
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(half + Math.cos(a) * rStart, half + Math.sin(a) * rStart);
    ctx.lineTo(
      half + Math.cos(a + 0.08) * ((rStart + rEnd) * 0.5),
      half + Math.sin(a + 0.08) * ((rStart + rEnd) * 0.5),
    );
    ctx.lineTo(half + Math.cos(a) * rEnd, half + Math.sin(a) * rEnd);
    ctx.stroke();
  }

  const egrad = ectx.createRadialGradient(half, half, 0, half, half, rad * 0.88);
  if (isRocky) {
    egrad.addColorStop(0, 'rgba(255, 250, 200, 1)');
    egrad.addColorStop(0.28, 'rgba(251, 146, 60, 0.95)');
    egrad.addColorStop(0.62, 'rgba(194, 65, 12, 0.6)');
    egrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    egrad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
    egrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.65)');
    egrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ectx.fillStyle = egrad;
  ectx.beginPath();
  ectx.arc(half, half, rad * 0.92, 0, Math.PI * 2);
  ectx.fill();

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  const emissiveTex = new THREE.CanvasTexture(emissiveCanvas);
  emissiveTex.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshStandardMaterial({
    map: albedoTex,
    emissiveMap: emissiveTex,
    emissive: new THREE.Color(isRocky ? '#ff7b1c' : '#38bdf8'),
    emissiveIntensity: 1.65,
    roughness: 0.72,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });

  return {
    material,
    dispose: () => {
      albedoTex.dispose();
      emissiveTex.dispose();
      material.dispose();
    },
  };
}

export function stampMassiveCollisionScars(
  overlay: PlanetDamageOverlay,
  localDir: THREE.Vector3,
  radiusFrac = 0.22,
  heatIntensity = 1.4,
  regionLabel?: string,
): void {
  const baseDir = localDir.clone().normalize();
  stampPlanetDamage(overlay, baseDir, radiusFrac, heatIntensity, true, 65, regionLabel);

  const orthoA = new THREE.Vector3(0, 1, 0);
  if (Math.abs(baseDir.y) > 0.9) orthoA.set(1, 0, 0);
  const tangentU = new THREE.Vector3().crossVectors(baseDir, orthoA).normalize();
  const tangentV = new THREE.Vector3().crossVectors(baseDir, tangentU).normalize();

  const splashes = heatIntensity >= 1.2 ? 4 : 2;
  for (let i = 0; i < splashes; i++) {
    const ang = (i / splashes) * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
    const spread = 0.25 + Math.random() * 0.42;
    const subDir = baseDir
      .clone()
      .addScaledVector(tangentU, Math.cos(ang) * spread)
      .addScaledVector(tangentV, Math.sin(ang) * spread)
      .normalize();
    stampPlanetDamage(
      overlay,
      subDir,
      Math.max(0.06, radiusFrac * (0.42 + Math.random() * 0.3)),
      heatIntensity * (0.7 + Math.random() * 0.35),
      true,
      65,
    );
  }
}

/**
 * Gently cools molten crater glow while leaving permanent black impact scars intact.
 */
export function coolPlanetDamage(overlay: PlanetDamageOverlay, amount = 0.045): void {
  const {emissiveCtx, emissiveCanvas} = overlay;
  emissiveCtx.globalCompositeOperation = 'source-over';
  emissiveCtx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.35, Math.max(0.01, amount)).toFixed(3)})`;
  emissiveCtx.fillRect(0, 0, emissiveCanvas.width, emissiveCanvas.height);
  overlay.needsTextureUpload = true;
}
