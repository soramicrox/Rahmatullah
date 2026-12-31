import {Color3} from '@babylonjs/core/Maths/math.color';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import type {Scene} from '@babylonjs/core/scene';

function makeRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** Deterministic tileable hash for procedural value noise */
function hash2(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 0xffffffff;
}

/** Tileable smooth fBM noise in [0, 1] */
function tileableFbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o += 1) {
    const x = u * period;
    const y = v * period;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const n00 = hash2(ix, iy, period, seed + o * 31);
    const n10 = hash2(ix + 1, iy, period, seed + o * 31);
    const n01 = hash2(ix, iy + 1, period, seed + o * 31);
    const n11 = hash2(ix + 1, iy + 1, period, seed + o * 31);
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    sum += (nx0 + (nx1 - nx0) * sy) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / Math.max(0.0001, norm);
}

/** Converts a grayscale height canvas into a crisp tileable tangent-space normal map texture */
function createNormalTextureFromHeight(
  scene: Scene,
  name: string,
  heightCanvas: HTMLCanvasElement,
  strength: number,
  uScale: number,
  vScale: number,
): DynamicTexture {
  const size = heightCanvas.width;
  const hCtx = heightCanvas.getContext('2d')!;
  const src = hCtx.getImageData(0, 0, size, size).data;

  const normalTex = new DynamicTexture(name, {width: size, height: size}, scene, false);
  const nCtx = normalTex.getContext() as CanvasRenderingContext2D;
  const dst = nCtx.createImageData(size, size);
  const out = dst.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return src[(wy * size + wx) * 4] / 255;
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // Sobel filter for smooth, artifact-free normal edges
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      out[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round(((dz * invLen) * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  nCtx.putImageData(dst, 0, 0);
  normalTex.uScale = uScale;
  normalTex.vScale = vScale;
  normalTex.update(false);
  return normalTex;
}

export interface MyrenthiaMaterials {
  stoneWall: PBRMaterial;
  stoneDark: PBRMaterial;
  cobble: PBRMaterial;
  plaster: PBRMaterial;
  timber: PBRMaterial;
  timberDark: PBRMaterial;
  roofSlate: PBRMaterial;
  roofWarm: PBRMaterial;
  ground: PBRMaterial;
  road: PBRMaterial;
  water: PBRMaterial;
  bannerCloth: StandardMaterial;
  awningBlue: StandardMaterial;
  awningGold: StandardMaterial;
  awningRed: StandardMaterial;
  goldMetal: PBRMaterial;
  ironMetal: PBRMaterial;
  guardTunic: PBRMaterial;
  guardCloak: StandardMaterial;
  skin: StandardMaterial;
  skinTones: StandardMaterial[];
  eyeWhite: StandardMaterial;
  hairTones: StandardMaterial[];
  citizenColors: StandardMaterial[];
  lampGlass: StandardMaterial;
  windowGlow: StandardMaterial;
  flame: StandardMaterial;
  leafCard: PBRMaterial;
  trunk: PBRMaterial;
  hay: StandardMaterial;
  enemyBody: StandardMaterial;
  rivalBody: PBRMaterial;
  rivalBanner: StandardMaterial;
  enemyEye: StandardMaterial;
  coinGold: PBRMaterial;
  particleTex: DynamicTexture;
  smokeTex: DynamicTexture;
  flowMapTex: DynamicTexture;
  aoDecalTex: DynamicTexture;
  dispose: () => void;
}

interface PbrTextureSet {
  albedo: DynamicTexture;
  normal: DynamicTexture;
  roughness: DynamicTexture;
}

/**
 * Generates weathered medieval stone PBR textures (albedo + Sobel normal map + metallicRoughness)
 * with mortar depth, chipped bevels, fBM moss/grime patches, and vertical rain streaks.
 */
function createWeatheredStoneSet(
  scene: Scene,
  name: string,
  seed: number,
  baseHex: string,
  mortarHex: string,
  rows: number,
  cols: number,
  uScale: number,
  vScale: number,
): PbrTextureSet {
  const size = 256;
  const albedo = new DynamicTexture(`${name}-albedo`, {width: size, height: size}, scene, false);
  const roughness = new DynamicTexture(`${name}-rough`, {width: size, height: size}, scene, false);

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;

  const aCtx = albedo.getContext() as CanvasRenderingContext2D;
  const bCtx = heightCanvas.getContext('2d')!;
  const rCtx = roughness.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(seed);

  aCtx.fillStyle = mortarHex;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, 0, size, size);
  // Babylon metallicRoughness: green = roughness (0..255), blue = metallic (0..255)
  rCtx.fillStyle = 'rgb(0,240,6)';
  rCtx.fillRect(0, 0, size, size);

  const cellH = size / rows;
  const cellW = size / cols;
  const base = parseInt(baseHex.slice(1), 16);

  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols; c += 1) {
      const x = c * cellW + offset + 2.5;
      const y = r * cellH + 2.5;
      const w = cellW - 5;
      const h = cellH - 5;
      const fbm = tileableFbm((c + 1) / (cols + 1), r / rows, 4, 3, seed);
      const shade = Math.round((rand() - 0.5) * 34 + (fbm - 0.5) * 26);
      const moss = rand() > 0.72 ? 12 : 0;
      const br = Math.max(0, Math.min(255, ((base >> 16) & 255) + shade - moss));
      const bg = Math.max(0, Math.min(255, ((base >> 8) & 255) + shade + moss));
      const bb = Math.max(0, Math.min(255, (base & 255) + shade - moss));

      aCtx.fillStyle = `rgb(${br},${bg},${bb})`;
      aCtx.fillRect(x, y, w, h);

      // Chiseled top highlight & bottom cavity AO
      aCtx.fillStyle = 'rgba(255,248,230,0.12)';
      aCtx.fillRect(x, y, w, 2.2);
      aCtx.fillStyle = 'rgba(255,248,230,0.06)';
      aCtx.fillRect(x, y, 2, h);
      aCtx.fillStyle = 'rgba(0,0,0,0.28)';
      aCtx.fillRect(x, y + h - 2.6, w, 2.6);

      const bumpVal = 165 + Math.round((rand() - 0.5) * 48 + (fbm - 0.5) * 28);
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.fillRect(x, y, w, h);
      // Slight bevel taper around mortar seams
      bCtx.strokeStyle = 'rgba(70,70,70,0.55)';
      bCtx.lineWidth = 2;
      bCtx.strokeRect(x + 1, y + 1, w - 2, h - 2);

      const roughVal = 172 + Math.round((rand() - 0.5) * 42);
      rCtx.fillStyle = `rgb(0,${roughVal},8)`;
      rCtx.fillRect(x, y, w, h);
    }
  }

  // Vertical dirt & rain streaks for aged fortress masonry
  for (let i = 0; i < 48; i += 1) {
    const sx = rand() * size;
    const sw = 2 + rand() * 8;
    const sh = 45 + rand() * 145;
    const sy = rand() * (size * 0.45);
    const alpha = 0.06 + rand() * 0.14;
    const grad = aCtx.createLinearGradient(sx, sy, sx, sy + sh);
    grad.addColorStop(0, `rgba(22,18,14,${alpha})`);
    grad.addColorStop(0.55, `rgba(36,38,24,${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(22,18,14,0)');
    aCtx.fillStyle = grad;
    aCtx.fillRect(sx, sy, sw, sh);

    rCtx.fillStyle = 'rgba(0,245,0,0.24)';
    rCtx.fillRect(sx, sy, sw, sh * 0.7);
  }

  // Fine stone grit speckle
  for (let i = 0; i < 950; i += 1) {
    const gx = rand() * size;
    const gy = rand() * size;
    const dark = rand() > 0.45;
    aCtx.fillStyle = dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,248,230,0.08)';
    aCtx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = dark ? 'rgba(70,70,70,0.45)' : 'rgba(240,240,240,0.45)';
    bCtx.fillRect(gx, gy, 2, 2);
  }

  const normal = createNormalTextureFromHeight(scene, `${name}-normal`, heightCanvas, 2.35, uScale, vScale);
  [albedo, roughness].forEach((t) => {
    t.uScale = uScale;
    t.vScale = vScale;
    t.update(false);
  });

  return {albedo, normal, roughness};
}

/**
 * Generates dark weathered timber plank PBR textures (albedo + Sobel normal map + metallicRoughness).
 */
function createWeatheredTimberSet(
  scene: Scene,
  name: string,
  seed: number,
  hex: string,
  uScale = 2,
  vScale = 2,
): PbrTextureSet {
  const size = 256;
  const albedo = new DynamicTexture(`${name}-albedo`, {width: size, height: size}, scene, false);
  const roughness = new DynamicTexture(`${name}-rough`, {width: size, height: size}, scene, false);

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;

  const aCtx = albedo.getContext() as CanvasRenderingContext2D;
  const bCtx = heightCanvas.getContext('2d')!;
  const rCtx = roughness.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(seed);

  aCtx.fillStyle = hex;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#a8a8a8';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(0,210,6)';
  rCtx.fillRect(0, 0, size, size);

  const planks = 6;
  const pw = size / planks;
  for (let i = 0; i < planks; i += 1) {
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,220,175,0.08)' : 'rgba(0,0,0,0.14)';
    aCtx.fillRect(i * pw, 0, pw - 2, size);
    aCtx.fillStyle = 'rgba(0,0,0,0.48)';
    aCtx.fillRect(i * pw + pw - 2.5, 0, 2.5, size);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(i * pw + pw - 2.5, 0, 2.5, size);
    // Iron bolt studs near plank ends
    [16, size - 16].forEach((by) => {
      aCtx.fillStyle = 'rgba(38,34,30,0.7)';
      aCtx.beginPath();
      aCtx.arc(i * pw + pw * 0.5, by, 2.2, 0, Math.PI * 2);
      aCtx.fill();
      bCtx.fillStyle = '#f0f0f0';
      bCtx.beginPath();
      bCtx.arc(i * pw + pw * 0.5, by, 2.2, 0, Math.PI * 2);
      bCtx.fill();
    });
  }

  // Wood grain fibers & knots
  for (let i = 0; i < 380; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 18 + rand() * 48;
    const dark = rand() > 0.4;
    aCtx.fillStyle = dark ? 'rgba(0,0,0,0.17)' : 'rgba(255,222,175,0.07)';
    aCtx.fillRect(x, y, 1.6, h);
    bCtx.fillStyle = dark ? 'rgba(98,98,98,0.5)' : 'rgba(220,220,220,0.4)';
    bCtx.fillRect(x, y, 1.6, h);
    rCtx.fillStyle = dark ? 'rgba(0,240,0,0.28)' : 'rgba(0,160,0,0.22)';
    rCtx.fillRect(x, y, 1.6, h);
  }

  const normal = createNormalTextureFromHeight(scene, `${name}-normal`, heightCanvas, 2.2, uScale, vScale);
  [albedo, roughness].forEach((t) => {
    t.uScale = uScale;
    t.vScale = vScale;
    t.update(false);
  });
  return {albedo, normal, roughness};
}

/**
 * Generates organic grass/dirt valley ground PBR textures using tileable fBM noise.
 */
function createTerrainGroundSet(scene: Scene, name: string, seed: number): PbrTextureSet {
  const size = 256;
  const albedo = new DynamicTexture(`${name}-albedo`, {width: size, height: size}, scene, false);
  const roughness = new DynamicTexture(`${name}-rough`, {width: size, height: size}, scene, false);

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;

  const aCtx = albedo.getContext() as CanvasRenderingContext2D;
  const bCtx = heightCanvas.getContext('2d')!;
  const rCtx = roughness.getContext() as CanvasRenderingContext2D;

  const aImg = aCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const n1 = tileableFbm(u, v, 5, 4, seed);
      const n2 = tileableFbm(u, v, 14, 2, seed + 97);
      const dirtMask = Math.max(0, Math.min(1, (n1 - 0.56) * 4.2));
      // Blend lush moss-grass with warm sunlit highland dirt
      const gr = 54 + n1 * 34 + n2 * 14;
      const gg = 72 + n1 * 38 + n2 * 14;
      const gb = 40 + n1 * 18;
      const dr = 104 + n2 * 24;
      const dg = 86 + n2 * 20;
      const db = 58 + n2 * 14;
      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.round(gr + (dr - gr) * dirtMask);
      aImg.data[idx + 1] = Math.round(gg + (dg - gg) * dirtMask);
      aImg.data[idx + 2] = Math.round(gb + (db - gb) * dirtMask);
      aImg.data[idx + 3] = 255;

      const h = Math.round((n1 * 0.55 + n2 * 0.45) * 255);
      bImg.data[idx] = h;
      bImg.data[idx + 1] = h;
      bImg.data[idx + 2] = h;
      bImg.data[idx + 3] = 255;

      const rv = Math.round(215 + n2 * 34);
      rImg.data[idx] = 0;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = 4;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normal = createNormalTextureFromHeight(scene, `${name}-normal`, heightCanvas, 1.5, 24, 24);
  [albedo, roughness].forEach((t) => {
    t.uScale = 24;
    t.vScale = 24;
    t.update(false);
  });
  return {albedo, normal, roughness};
}

/** Alpha-masked painted leaf cluster texture for procedural fractal trees */
function createLeafClusterTexture(scene: Scene): DynamicTexture {
  const size = 256;
  const tex = new DynamicTexture('tex-leaf-cluster', {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(7717);
  ctx.clearRect(0, 0, size, size);

  // Subtle branching twig skeleton inside the cluster
  ctx.strokeStyle = 'rgba(54,38,24,0.92)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.92);
  ctx.quadraticCurveTo(size * 0.48, size * 0.54, size * 0.5, size * 0.22);
  ctx.stroke();

  // Overlapping stylized-realistic leaves with rich shadow-to-sunlit gradient
  const leafCount = 92;
  for (let i = 0; i < leafCount; i += 1) {
    const ang = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.62) * (size * 0.36);
    const lx = size * 0.5 + Math.cos(ang) * rad;
    const ly = size * 0.46 + Math.sin(ang) * rad * 0.92;
    const lw = 18 + rand() * 24;
    const lh = 9 + rand() * 13;
    const lRot = Math.atan2(ly - size * 0.52, lx - size * 0.5) + (rand() - 0.5) * 0.7;
    const shade = 0.48 + ((size - ly) / size) * 0.55 + (rand() - 0.5) * 0.22;

    const r = Math.min(255, Math.round(44 * shade + 12));
    const g = Math.min(255, Math.round(96 * shade + 18));
    const b = Math.min(255, Math.round(42 * shade + 8));

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(lRot);
    ctx.fillStyle = `rgba(${r},${g},${b},1)`;
    ctx.beginPath();
    ctx.ellipse(0, 0, lw * 0.5, lh * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Leaf midrib specular hint
    ctx.strokeStyle = `rgba(${Math.min(255, r + 28)},${Math.min(255, g + 36)},${Math.min(255, b + 16)},0.45)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-lw * 0.36, 0);
    ctx.lineTo(lw * 0.36, 0);
    ctx.stroke();
    ctx.restore();
  }

  tex.hasAlpha = true;
  tex.update(false);
  return tex;
}

/** Procedural flow map RG texture driving swirling moat currents */
function createFlowMapTexture(scene: Scene): DynamicTexture {
  const size = 128;
  const tex = new DynamicTexture('tex-flow-map', {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const swirlX = tileableFbm(u, v, 3, 2, 551) - 0.5;
      const swirlY = tileableFbm(u + 0.37, v + 0.19, 3, 2, 887) - 0.5;
      // Predominantly gentle West->East current + turbulent swirls
      const fx = Math.max(-1, Math.min(1, 0.55 + swirlX * 0.9));
      const fy = Math.max(-1, Math.min(1, swirlY * 0.85));
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((fx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((fy * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(tileableFbm(u, v, 5, 2, 991) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.update(false);
  return tex;
}

/** Soft baked ambient occlusion gradient decal for wall-ground & corner darkening */
function createAoDecalTexture(scene: Scene): DynamicTexture {
  const size = 64;
  const tex = new DynamicTexture('tex-wall-ao', {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, size, size);
  // Dark along y=0 (against wall base) fading smoothly to transparent at y=size
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, 'rgba(6,8,10,0.62)');
  grad.addColorStop(0.35, 'rgba(8,10,12,0.34)');
  grad.addColorStop(0.75, 'rgba(10,12,14,0.1)');
  grad.addColorStop(1, 'rgba(10,12,14,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  tex.hasAlpha = true;
  tex.update(false);
  return tex;
}

function createSoftParticleTexture(scene: Scene): DynamicTexture {
  const size = 64;
  const tex = new DynamicTexture('tex-particle-soft', {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,232,175,0.85)');
  grad.addColorStop(0.75, 'rgba(255,165,70,0.22)');
  grad.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  tex.hasAlpha = true;
  tex.update(false);
  return tex;
}

function createSmokeDustTexture(scene: Scene): DynamicTexture {
  const size = 64;
  const tex = new DynamicTexture('tex-particle-dust', {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(235,222,198,0.85)');
  grad.addColorStop(0.5, 'rgba(195,180,156,0.42)');
  grad.addColorStop(1, 'rgba(160,145,125,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  tex.hasAlpha = true;
  tex.update(false);
  return tex;
}

function createWeatheredPlasterSet(scene: Scene, name: string, seed: number, uScale: number, vScale: number): PbrTextureSet {
  const size = 256;
  const albedo = new DynamicTexture(`${name}-albedo`, {width: size, height: size}, scene, false);
  const roughness = new DynamicTexture(`${name}-rough`, {width: size, height: size}, scene, false);
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;

  const aCtx = albedo.getContext() as CanvasRenderingContext2D;
  const bCtx = heightCanvas.getContext('2d')!;
  const rCtx = roughness.getContext() as CanvasRenderingContext2D;
  const aImg = aCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const n1 = tileableFbm(u, v, 4, 3, seed);
      const n2 = tileableFbm(u, v, 10, 2, seed + 41);
      const h = 0.65 * n1 + 0.35 * n2;
      const damp = Math.max(0, 0.35 - v) * 0.25;
      const r = Math.max(0, Math.min(255, Math.round((192 + (h - 0.5) * 34) * (1 - damp))));
      const g = Math.max(0, Math.min(255, Math.round((179 + (h - 0.5) * 30) * (1 - damp))));
      const b = Math.max(0, Math.min(255, Math.round((154 + (h - 0.5) * 26) * (1 - damp))));
      const hv = Math.round(90 + h * 110);
      const rv = Math.round(212 + (1 - h) * 36);
      const idx = (y * size + x) * 4;
      aImg.data[idx] = r;
      aImg.data[idx + 1] = g;
      aImg.data[idx + 2] = b;
      aImg.data[idx + 3] = 255;
      bImg.data[idx] = hv;
      bImg.data[idx + 1] = hv;
      bImg.data[idx + 2] = hv;
      bImg.data[idx + 3] = 255;
      rImg.data[idx] = 0;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = 0;
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normal = createNormalTextureFromHeight(scene, `${name}-normal`, heightCanvas, 1.35, uScale, vScale);
  [albedo, roughness].forEach((t) => {
    t.uScale = uScale;
    t.vScale = vScale;
    t.update(false);
  });
  return {albedo, normal, roughness};
}

function createWovenSurfaceSet(
  scene: Scene,
  name: string,
  seed: number,
  baseHex: string,
  accentHex: string,
  cellPx: number,
  uScale: number,
  vScale: number,
  roughMin: number,
  roughMax: number,
): PbrTextureSet {
  const size = 128;
  const albedo = new DynamicTexture(`${name}-albedo`, {width: size, height: size}, scene, false);
  const roughness = new DynamicTexture(`${name}-rough`, {width: size, height: size}, scene, false);
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;

  const aCtx = albedo.getContext() as CanvasRenderingContext2D;
  const bCtx = heightCanvas.getContext('2d')!;
  const rCtx = roughness.getContext() as CanvasRenderingContext2D;
  const aImg = aCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  const c0 = parseInt(baseHex.slice(1), 16);
  const c1 = parseInt(accentHex.slice(1), 16);
  const br0 = (c0 >> 16) & 255;
  const bg0 = (c0 >> 8) & 255;
  const bb0 = c0 & 255;
  const br1 = (c1 >> 16) & 255;
  const bg1 = (c1 >> 8) & 255;
  const bb1 = c1 & 255;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const gx = Math.floor(x / cellPx);
      const gy = Math.floor(y / cellPx);
      const fx = (x % cellPx) / cellPx;
      const fy = (y % cellPx) / cellPx;
      const isWarp = (gx + gy) % 2 === 0;
      const threadProfile = isWarp
        ? Math.sin(fx * Math.PI) * (0.72 + 0.28 * Math.sin(fy * Math.PI))
        : Math.sin(fy * Math.PI) * (0.72 + 0.28 * Math.sin(fx * Math.PI));
      const wear = tileableFbm(u, v, 4, 2, seed);
      const hemWear = Math.max(0, 0.22 - v) * 0.6;
      const blend = Math.max(0, Math.min(1, threadProfile * 0.55 + (wear - 0.5) * 0.55 + hemWear));

      const r = Math.max(0, Math.min(255, Math.round(br0 + (br1 - br0) * blend)));
      const g = Math.max(0, Math.min(255, Math.round(bg0 + (bg1 - bg0) * blend)));
      const b = Math.max(0, Math.min(255, Math.round(bb0 + (bb1 - bb0) * blend)));
      const hv = Math.round(70 + threadProfile * 125 + (wear - 0.5) * 35);
      const rv = Math.round(roughMin + (roughMax - roughMin) * (1 - threadProfile * 0.45 + (wear - 0.5) * 0.35));

      const idx = (y * size + x) * 4;
      aImg.data[idx] = r;
      aImg.data[idx + 1] = g;
      aImg.data[idx + 2] = b;
      aImg.data[idx + 3] = 255;
      bImg.data[idx] = Math.max(0, Math.min(255, hv));
      bImg.data[idx + 1] = Math.max(0, Math.min(255, hv));
      bImg.data[idx + 2] = Math.max(0, Math.min(255, hv));
      bImg.data[idx + 3] = 255;
      rImg.data[idx] = 0;
      rImg.data[idx + 1] = Math.max(0, Math.min(255, rv));
      rImg.data[idx + 2] = 0;
      rImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normal = createNormalTextureFromHeight(scene, `${name}-normal`, heightCanvas, 1.45, uScale, vScale);
  [albedo, roughness].forEach((t) => {
    t.uScale = uScale;
    t.vScale = vScale;
    t.update(false);
  });
  return {albedo, normal, roughness};
}

export function createMyrenthiaMaterials(scene: Scene): MyrenthiaMaterials {
  const disposables: Array<{dispose: () => void}> = [];
  const track = <T extends {dispose: () => void}>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const trackSet = (set: PbrTextureSet): PbrTextureSet => {
    track(set.albedo);
    track(set.normal);
    track(set.roughness);
    return set;
  };

  const stoneSet = trackSet(createWeatheredStoneSet(scene, 'pbr-stone', 101, '#797d82', '#26292e', 6, 4, 2.5, 1.5));
  const cobbleSet = trackSet(createWeatheredStoneSet(scene, 'pbr-cobble', 202, '#646668', '#282a2c', 8, 8, 7, 7));
  const plasterSet = trackSet(createWeatheredPlasterSet(scene, 'pbr-plaster', 257, 2, 2));
  const roofSlateSet = trackSet(createWeatheredStoneSet(scene, 'pbr-roof-slate', 353, '#334257', '#141a24', 10, 8, 5, 5));
  const roofWarmSet = trackSet(createWeatheredStoneSet(scene, 'pbr-roof-warm', 389, '#85432f', '#341a13', 10, 8, 5, 5));
  const timberSet = trackSet(createWeatheredTimberSet(scene, 'pbr-timber', 303, '#5a4028', 2, 2));
  const guardTunicSet = trackSet(createWovenSurfaceSet(scene, 'pbr-guard-tunic', 607, '#273854', '#405678', 4, 2, 2, 168, 224));
  const guardCloakSet = trackSet(createWovenSurfaceSet(scene, 'pbr-guard-cloak', 641, '#6d1c1b', '#983029', 4, 2, 2, 195, 240));
  const enemyBodySet = trackSet(createWovenSurfaceSet(scene, 'pbr-enemy-body', 683, '#221c20', '#4a312c', 6, 2, 2, 140, 218));
  const groundSet = trackSet(createTerrainGroundSet(scene, 'pbr-ground', 404));
  const leafClusterTex = track(createLeafClusterTexture(scene));
  const flowMapTex = track(createFlowMapTexture(scene));
  const aoDecalTex = track(createAoDecalTexture(scene));
  const particleTex = track(createSoftParticleTexture(scene));
  const smokeTex = track(createSmokeDustTexture(scene));

  const stoneWall = track(new PBRMaterial('mat-stone', scene));
  stoneWall.albedoTexture = stoneSet.albedo;
  stoneWall.bumpTexture = stoneSet.normal;
  stoneWall.bumpTexture.level = 0.95;
  stoneWall.invertNormalMapX = false;
  stoneWall.invertNormalMapY = false;
  stoneWall.metallicTexture = stoneSet.roughness;
  stoneWall.useRoughnessFromMetallicTextureGreen = true;
  stoneWall.useMetallnessFromMetallicTextureBlue = true;
  stoneWall.metallic = 0.04;
  stoneWall.roughness = 0.9;
  stoneWall.backFaceCulling = false;
  stoneWall.freeze();

  const stoneDark = track(new PBRMaterial('mat-stone-dark', scene));
  stoneDark.albedoTexture = stoneSet.albedo;
  stoneDark.albedoColor = new Color3(0.68, 0.71, 0.75);
  stoneDark.bumpTexture = stoneSet.normal;
  stoneDark.bumpTexture.level = 1.0;
  stoneDark.metallicTexture = stoneSet.roughness;
  stoneDark.useRoughnessFromMetallicTextureGreen = true;
  stoneDark.metallic = 0.05;
  stoneDark.roughness = 0.92;
  stoneDark.backFaceCulling = false;
  stoneDark.freeze();

  const cobble = track(new PBRMaterial('mat-cobble', scene));
  cobble.albedoTexture = cobbleSet.albedo;
  cobble.bumpTexture = cobbleSet.normal;
  cobble.bumpTexture.level = 0.85;
  cobble.metallicTexture = cobbleSet.roughness;
  cobble.useRoughnessFromMetallicTextureGreen = true;
  cobble.metallic = 0.06;
  cobble.roughness = 0.86;
  cobble.backFaceCulling = false;
  cobble.freeze();

  const plaster = track(new PBRMaterial('mat-plaster', scene));
  plaster.albedoTexture = plasterSet.albedo;
  plaster.bumpTexture = plasterSet.normal;
  plaster.bumpTexture.level = 0.45;
  plaster.metallicTexture = plasterSet.roughness;
  plaster.useRoughnessFromMetallicTextureGreen = true;
  plaster.metallic = 0;
  plaster.roughness = 0.94;
  plaster.backFaceCulling = false;
  plaster.freeze();

  const timber = track(new PBRMaterial('mat-timber', scene));
  timber.albedoTexture = timberSet.albedo;
  timber.bumpTexture = timberSet.normal;
  timber.bumpTexture.level = 0.92;
  timber.metallicTexture = timberSet.roughness;
  timber.useRoughnessFromMetallicTextureGreen = true;
  timber.metallic = 0.02;
  timber.roughness = 0.82;
  timber.backFaceCulling = false;
  timber.freeze();

  const timberDark = track(new PBRMaterial('mat-timber-dark', scene));
  timberDark.albedoTexture = timberSet.albedo;
  timberDark.albedoColor = new Color3(0.58, 0.52, 0.45);
  timberDark.bumpTexture = timberSet.normal;
  timberDark.bumpTexture.level = 0.95;
  timberDark.metallicTexture = timberSet.roughness;
  timberDark.useRoughnessFromMetallicTextureGreen = true;
  timberDark.metallic = 0.02;
  timberDark.roughness = 0.86;
  timberDark.backFaceCulling = false;
  timberDark.freeze();

  const roofSlate = track(new PBRMaterial('mat-roof', scene));
  roofSlate.albedoTexture = roofSlateSet.albedo;
  roofSlate.bumpTexture = roofSlateSet.normal;
  roofSlate.bumpTexture.level = 0.72;
  roofSlate.metallicTexture = roofSlateSet.roughness;
  roofSlate.useRoughnessFromMetallicTextureGreen = true;
  roofSlate.metallic = 0.14;
  roofSlate.roughness = 0.64;
  roofSlate.backFaceCulling = false;
  roofSlate.freeze();

  const roofWarm = track(new PBRMaterial('mat-roof-warm', scene));
  roofWarm.albedoTexture = roofWarmSet.albedo;
  roofWarm.bumpTexture = roofWarmSet.normal;
  roofWarm.bumpTexture.level = 0.72;
  roofWarm.metallicTexture = roofWarmSet.roughness;
  roofWarm.useRoughnessFromMetallicTextureGreen = true;
  roofWarm.metallic = 0.04;
  roofWarm.roughness = 0.8;
  roofWarm.backFaceCulling = false;
  roofWarm.freeze();

  // Ground stays unfrozen so seasonal/day-night ground tint shifts smoothly
  const ground = track(new PBRMaterial('mat-ground', scene));
  ground.albedoTexture = groundSet.albedo;
  ground.bumpTexture = groundSet.normal;
  ground.bumpTexture.level = 0.65;
  ground.metallicTexture = groundSet.roughness;
  ground.useRoughnessFromMetallicTextureGreen = true;
  ground.metallic = 0;
  ground.roughness = 0.96;

  const road = track(new PBRMaterial('mat-road', scene));
  road.albedoTexture = groundSet.albedo;
  road.albedoColor = new Color3(0.72, 0.61, 0.45);
  road.bumpTexture = groundSet.normal;
  road.bumpTexture.level = 0.5;
  road.metallic = 0;
  road.roughness = 0.94;
  road.freeze();

  const water = track(new PBRMaterial('mat-water', scene));
  water.albedoColor = new Color3(0.18, 0.42, 0.56);
  water.emissiveColor = new Color3(0.03, 0.09, 0.12);
  water.metallic = 0.22;
  water.roughness = 0.1;
  water.freeze();

  const bannerCloth = track(new StandardMaterial('mat-banner', scene));
  bannerCloth.diffuseColor = new Color3(0.58, 0.14, 0.13);
  bannerCloth.specularColor = new Color3(0.04, 0.04, 0.04);
  bannerCloth.backFaceCulling = false;
  bannerCloth.freeze();

  const awningBlue = track(new StandardMaterial('mat-awning-blue', scene));
  awningBlue.diffuseColor = new Color3(0.2, 0.34, 0.48);
  awningBlue.freeze();

  const awningGold = track(new StandardMaterial('mat-awning-gold', scene));
  awningGold.diffuseColor = new Color3(0.68, 0.52, 0.22);
  awningGold.freeze();

  const awningRed = track(new StandardMaterial('mat-awning-red', scene));
  awningRed.diffuseColor = new Color3(0.54, 0.2, 0.18);
  awningRed.freeze();

  const goldMetal = track(new PBRMaterial('mat-gold', scene));
  goldMetal.albedoColor = new Color3(0.88, 0.69, 0.28);
  goldMetal.emissiveColor = new Color3(0.14, 0.1, 0.03);
  goldMetal.metallic = 0.85;
  goldMetal.roughness = 0.28;
  goldMetal.freeze();

  const ironMetal = track(new PBRMaterial('mat-iron', scene));
  ironMetal.albedoColor = new Color3(0.38, 0.41, 0.46);
  ironMetal.metallic = 0.82;
  ironMetal.roughness = 0.38;
  ironMetal.freeze();

  const guardTunic = track(new PBRMaterial('mat-guard-tunic', scene));
  guardTunic.albedoTexture = guardTunicSet.albedo;
  guardTunic.bumpTexture = guardTunicSet.normal;
  guardTunic.bumpTexture.level = 0.55;
  guardTunic.metallicTexture = guardTunicSet.roughness;
  guardTunic.useRoughnessFromMetallicTextureGreen = true;
  guardTunic.metallic = 0.14;
  guardTunic.roughness = 0.8;
  guardTunic.freeze();

  const guardCloak = track(new StandardMaterial('mat-guard-cloak', scene));
  guardCloak.diffuseTexture = guardCloakSet.albedo;
  guardCloak.bumpTexture = guardCloakSet.normal;
  guardCloak.bumpTexture.level = 0.48;
  guardCloak.specularColor = new Color3(0.06, 0.05, 0.05);
  guardCloak.specularPower = 20;
  guardCloak.backFaceCulling = false;
  guardCloak.freeze();

  // Subtle, shared skin grain and pores give close-up faces a softer surface.
  const skinGrain = track(new DynamicTexture('skin-grain', {width: 128, height: 128}, scene, true));
  const skinCtx = skinGrain.getContext() as CanvasRenderingContext2D;
  const skinImg = skinCtx.createImageData(128, 128);
  const skinHeight = document.createElement('canvas');
  skinHeight.width = skinHeight.height = 128;
  const skinHeightCtx = skinHeight.getContext('2d')!;
  const skinH = skinHeightCtx.createImageData(128, 128);
  const skinRand = makeRand(917);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const i = (y * 128 + x) * 4;
    const n = skinRand(), v = Math.round(236 + n * 18);
    skinImg.data[i] = v; skinImg.data[i + 1] = v - 1; skinImg.data[i + 2] = v - 2; skinImg.data[i + 3] = 255;
    const h = Math.round(115 + n * 25);
    skinH.data[i] = skinH.data[i + 1] = skinH.data[i + 2] = h; skinH.data[i + 3] = 255;
  }
  skinCtx.putImageData(skinImg, 0, 0); skinGrain.update();
  skinHeightCtx.putImageData(skinH, 0, 0);
  const skinNormal = track(createNormalTextureFromHeight(scene, 'skin-normal', skinHeight, 0.55, 1, 1));
  const skinColors = [
    [0.76, 0.61, 0.50], [0.53, 0.36, 0.26], [0.32, 0.20, 0.14],
    [0.68, 0.47, 0.34], [0.86, 0.69, 0.57],
  ];
  const skinTones = skinColors.map(([r, g, b], i) => {
    const m = track(new StandardMaterial('mat-skin-' + i, scene));
    m.diffuseColor = new Color3(r, g, b);
    m.diffuseTexture = skinGrain; m.bumpTexture = skinNormal;
    m.specularColor = new Color3(0.12, 0.09, 0.08); m.specularPower = 24;
    m.freeze();
    return m;
  });
  const skin = skinTones[0];
  const eyeWhite = track(new StandardMaterial('eye-white', scene));
  eyeWhite.diffuseColor = new Color3(0.76, 0.73, 0.65);
  eyeWhite.specularColor = new Color3(0.22, 0.22, 0.22);
  eyeWhite.freeze();
  const hairTones = [[0.075, 0.045, 0.028], [0.16, 0.09, 0.045], [0.28, 0.19, 0.095], [0.12, 0.11, 0.10]]
    .map(([r, g, b], i) => {
      const m = track(new StandardMaterial('hair-' + i, scene));
      m.diffuseColor = new Color3(r, g, b);
      m.specularColor = new Color3(0.08, 0.07, 0.06); m.specularPower = 18;
      m.freeze(); return m;
    });

  const tunicPalette: Array<[number, number, number]> = [
    [0.54, 0.42, 0.26],
    [0.24, 0.38, 0.28],
    [0.44, 0.24, 0.22],
    [0.28, 0.34, 0.46],
    [0.58, 0.49, 0.36],
  ];
  const citizenColors = tunicPalette.map((rgb, i) => {
    const m = track(new StandardMaterial(`mat-cit-${i}`, scene));
    m.diffuseColor = new Color3(rgb[0], rgb[1], rgb[2]);
    m.specularColor = new Color3(0.03, 0.03, 0.03);
    m.freeze();
    return m;
  });

  // Unfrozen emissive materials so dusk/night smoothly warms lanterns & cottage windows
  const lampGlass = track(new StandardMaterial('mat-lamp-glass', scene));
  lampGlass.diffuseColor = new Color3(1.0, 0.84, 0.52);
  lampGlass.emissiveColor = new Color3(0.45, 0.28, 0.08);
  lampGlass.disableLighting = true;

  const windowGlow = track(new StandardMaterial('mat-window-glow', scene));
  windowGlow.diffuseColor = new Color3(0.28, 0.33, 0.39);
  windowGlow.emissiveColor = new Color3(0.18, 0.12, 0.05);

  // Selective GlowLayer targets: flame, enemyEye, rivalBanner, active projectiles
  const flame = track(new StandardMaterial('mat-flame', scene));
  flame.diffuseColor = new Color3(1.0, 0.78, 0.32);
  flame.emissiveColor = new Color3(1.0, 0.58, 0.16);
  flame.disableLighting = true;
  flame.freeze();

  // Alpha-masked foliage cluster material for procedural fractal trees!
  const leafCard = track(new PBRMaterial('mat-leaf-card', scene));
  leafCard.albedoTexture = leafClusterTex;
  leafCard.opacityTexture = leafClusterTex;
  leafCard.useAlphaFromAlbedoTexture = true;
  leafCard.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST;
  leafCard.alphaCutOff = 0.42;
  leafCard.backFaceCulling = false;
  leafCard.twoSidedLighting = true;
  leafCard.metallic = 0;
  leafCard.roughness = 0.86;
  leafCard.freeze();

  const trunk = track(new PBRMaterial('mat-trunk', scene));
  trunk.albedoTexture = timberSet.albedo;
  trunk.bumpTexture = timberSet.normal;
  trunk.bumpTexture.level = 0.75;
  trunk.albedoColor = new Color3(0.48, 0.35, 0.25);
  trunk.metallic = 0;
  trunk.roughness = 0.95;
  trunk.freeze();

  const hay = track(new StandardMaterial('mat-hay', scene));
  hay.diffuseColor = new Color3(0.68, 0.56, 0.29);
  hay.freeze();

  const enemyBody = track(new StandardMaterial('mat-enemy-body', scene));
  enemyBody.diffuseTexture = enemyBodySet.albedo;
  enemyBody.bumpTexture = enemyBodySet.normal;
  enemyBody.bumpTexture.level = 0.62;
  enemyBody.emissiveColor = new Color3(0.07, 0.025, 0.02);
  enemyBody.specularColor = new Color3(0.22, 0.16, 0.14);
  enemyBody.specularPower = 18;
  enemyBody.freeze();

  const rivalBody = track(new PBRMaterial('mat-rival-body', scene));
  rivalBody.albedoColor = new Color3(0.46, 0.12, 0.13);
  rivalBody.metallic = 0.52;
  rivalBody.roughness = 0.44;
  rivalBody.freeze();

  const rivalBanner = track(new StandardMaterial('mat-rival-banner', scene));
  rivalBanner.diffuseColor = new Color3(0.75, 0.16, 0.14);
  rivalBanner.emissiveColor = new Color3(0.32, 0.05, 0.05);
  rivalBanner.freeze();

  const enemyEye = track(new StandardMaterial('mat-enemy-eye', scene));
  enemyEye.emissiveColor = new Color3(1.0, 0.38, 0.1);
  enemyEye.disableLighting = true;
  enemyEye.freeze();

  const coinGold = track(new PBRMaterial('mat-coin-gold', scene));
  coinGold.albedoColor = new Color3(0.98, 0.82, 0.3);
  coinGold.emissiveColor = new Color3(0.32, 0.22, 0.04);
  coinGold.metallic = 0.92;
  coinGold.roughness = 0.2;
  coinGold.freeze();

  return {
    stoneWall,
    stoneDark,
    cobble,
    plaster,
    timber,
    timberDark,
    roofSlate,
    roofWarm,
    ground,
    road,
    water,
    bannerCloth,
    awningBlue,
    awningGold,
    awningRed,
    goldMetal,
    ironMetal,
    guardTunic,
    guardCloak,
    skin,
    skinTones,
    eyeWhite,
    hairTones,
    citizenColors,
    lampGlass,
    windowGlow,
    flame,
    leafCard,
    trunk,
    hay,
    enemyBody,
    rivalBody,
    rivalBanner,
    enemyEye,
    coinGold,
    particleTex,
    smokeTex,
    flowMapTex,
    aoDecalTex,
    dispose: () => {
      for (const d of disposables) {
        try {
          d.dispose();
        } catch {
          // Safe cleanup on unmount.
        }
      }
    },
  };
}
