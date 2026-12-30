import {
  TILE_H,
  TILE_W,
  type BuildingType,
  type MapDefinition,
  type Resources,
  type UnitType,
  type WeaponStock,
} from './isoData';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function diamondPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w = TILE_W,
  h = TILE_H,
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  height: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  strokeColor?: string,
): void {
  // Top face
  ctx.beginPath();
  ctx.moveTo(cx, cy - height - ry);
  ctx.lineTo(cx + rx, cy - height);
  ctx.lineTo(cx, cy - height + ry);
  ctx.lineTo(cx - rx, cy - height);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // Left sunlit face
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy - height);
  ctx.lineTo(cx, cy - height + ry);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // Right shaded face
  ctx.beginPath();
  ctx.moveTo(cx, cy - height + ry);
  ctx.lineTo(cx + rx, cy - height);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
}

function drawBrickCourses(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  height: number,
  rows: number,
): void {
  ctx.strokeStyle = 'rgba(58, 38, 18, 0.32)';
  ctx.lineWidth = 0.75;
  for (let i = 1; i < rows; i++) {
    const t = i / rows;
    const y = cy - height * (1 - t);
    ctx.beginPath();
    ctx.moveTo(cx - rx, y);
    ctx.lineTo(cx, y + ry);
    ctx.lineTo(cx + rx, y);
    ctx.stroke();

    // Vertical staggered mortar ticks on sunlit left and shaded right faces
    const cols = 3;
    const offset = i % 2 === 0 ? 0.16 : 0;
    const nextY = cy - height * (1 - (i + 1) / rows);
    for (let j = 1; j <= cols; j++) {
      const f = Math.min(0.92, j / (cols + 0.5) + offset);
      // Left face
      const lx = cx - rx + rx * f;
      const lyTop = y + ry * f;
      const lyBot = nextY + ry * f;
      ctx.beginPath();
      ctx.moveTo(lx, lyTop);
      ctx.lineTo(lx, Math.min(cy + ry, lyBot));
      ctx.stroke();
      // Right face
      const rxp = cx + rx * f;
      const ryTop = y + ry * (1 - f);
      const ryBot = nextY + ry * (1 - f);
      ctx.beginPath();
      ctx.moveTo(rxp, ryTop);
      ctx.lineTo(rxp, Math.min(cy + ry, ryBot));
      ctx.stroke();
    }
  }
  // Subtle weathered stone highlight band near parapet
  ctx.strokeStyle = 'rgba(255, 240, 206, 0.25)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(cx - rx + 1, cy - height + 1.5);
  ctx.lineTo(cx, cy - height + ry + 1.5);
  ctx.stroke();
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  time: number,
  scale = 1,
): void {
  const wave = Math.sin(time * 4.2 + x * 0.05) * 2.1 * scale;
  ctx.strokeStyle = '#3E2A17';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 16 * scale);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 15 * scale);
  ctx.lineTo(x + 12 * scale, y - 12 * scale + wave * 0.6);
  ctx.lineTo(x + 9 * scale, y - 9.5 * scale + wave * 0.4);
  ctx.lineTo(x + 12 * scale, y - 7 * scale + wave * 0.7);
  ctx.lineTo(x, y - 7.5 * scale);
  ctx.closePath();
  ctx.fill();
}

function drawMiniArcherOnTop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  factionColor: string,
): void {
  ctx.fillStyle = factionColor;
  ctx.fillRect(x - 2.1, y - 6.2, 4.2, 5.4);
  ctx.fillStyle = '#EED2AE';
  ctx.beginPath();
  ctx.arc(x, y - 7.8, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5A3A1E';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.arc(x + 2.4, y - 5.0, 3.0, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
}

function drawHealthBar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  w: number,
  hp: number,
  maxHp: number,
  friendly: boolean,
): void {
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(cx - w / 2 - 1, y - 1, w + 2, 5);
  ctx.fillStyle = friendly ? '#22C55E' : ratio < 0.35 ? '#EF4444' : '#F59E0B';
  ctx.fillRect(cx - w / 2, y, w * ratio, 3);
}

export interface IsoSpriteAtlas {
  sandTiles: HTMLCanvasElement[];
  oasisTiles: HTMLCanvasElement[];
  waterTiles: HTMLCanvasElement[];
  rockGroundTiles: HTMLCanvasElement[];
  saltTiles: HTMLCanvasElement[];
  oasisBlendSprite: HTMLCanvasElement;
  waterBlendSprite: HTMLCanvasElement;
  cliffSprites: HTMLCanvasElement[];
  palmSprites: HTMLCanvasElement[];
  boulderSprites: HTMLCanvasElement[];
  ironSprites: HTMLCanvasElement[];
  dispose: () => void;
}

function rafYield(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Generates gritty pixel-level desert/stone/grass noise inside an isometric tile using ImageData.
 */
function paintGrittyIsoTile(
  baseHex: string,
  altHex: string,
  seed: number,
  grainStrength: number,
  pebbleChance: number,
  pebbleDarkRgb: [number, number, number],
  pebbleLightRgb: [number, number, number],
  extraBlades = false,
): HTMLCanvasElement {
  const w = TILE_W + 4;
  const h = TILE_H + 4;
  const [c, ctx] = makeCanvas(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const rand = seededRand(seed);
  const [br, bg, bb] = hexToRgb(baseHex);
  const [ar, ag, ab] = hexToRgb(altHex);

  const img = ctx.createImageData(w, h);
  const d = img.data;
  const hw = TILE_W / 2 + 1.2;
  const hh = TILE_H / 2 + 1.2;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - cx) / hw;
      const dy = Math.abs(y - cy) / hh;
      if (dx + dy > 1.0) continue;

      const idx = (y * w + x) * 4;
      // Soft macro mottling + fine grit noise
      const wave =
        Math.sin((x + seed * 0.13) * 0.14) * Math.cos((y + seed * 0.07) * 0.18) * 0.5 + 0.5;
      const mix = wave * 0.65 + rand() * 0.35;
      const grain = (rand() - 0.5) * grainStrength;
      const micro = ((x * 37 + y * 91 + seed) & 7) - 3.5;

      let r = br * (1 - mix) + ar * mix + grain + micro * 0.9;
      let g = bg * (1 - mix) + ag * mix + grain * 0.92 + micro * 0.85;
      let b = bb * (1 - mix) + ab * mix + grain * 0.8 + micro * 0.7;

      const p = rand();
      if (p < pebbleChance * 0.55) {
        r = r * 0.55 + pebbleDarkRgb[0] * 0.45;
        g = g * 0.55 + pebbleDarkRgb[1] * 0.45;
        b = b * 0.55 + pebbleDarkRgb[2] * 0.45;
      } else if (p < pebbleChance) {
        r = r * 0.55 + pebbleLightRgb[0] * 0.45;
        g = g * 0.55 + pebbleLightRgb[1] * 0.45;
        b = b * 0.55 + pebbleLightRgb[2] * 0.45;
      }

      d[idx] = Math.max(0, Math.min(255, r));
      d[idx + 1] = Math.max(0, Math.min(255, g));
      d[idx + 2] = Math.max(0, Math.min(255, b));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Add subtle micro gravel flecks & optional grass tufts
  ctx.save();
  diamondPath(ctx, cx, cy, TILE_W + 1.5, TILE_H + 1.5);
  ctx.clip();
  for (let i = 0; i < (extraBlades ? 16 : 9); i++) {
    const px = 8 + rand() * (w - 16);
    const py = 5 + rand() * (h - 10);
    if (extraBlades) {
      ctx.fillStyle = rand() > 0.4 ? 'rgba(42, 78, 28, 0.45)' : 'rgba(154, 198, 92, 0.4)';
      ctx.fillRect(px, py, 1.3, 3.2);
      ctx.fillRect(px + 1.4, py + 0.5, 1.1, 2.5);
    } else {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(84, 58, 30, 0.25)' : 'rgba(246, 230, 198, 0.26)';
      ctx.fillRect(px, py, 1.8, 1.2);
    }
  }
  ctx.restore();
  return c;
}

/**
 * Generates and caches gritty procedural bitmap isometric terrain & prop sprites.
 * Emits real progress milestones for the pre-render loading screen.
 */
async function loadShImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function loadShSpriteGroup(prefix: string, count: number): Promise<HTMLImageElement[]> {
  const urls = Array.from({length: count}, (_, i) => `/assets/sh_sprites/${prefix}_${i}.png`);
  const imgs = await Promise.all(urls.map(loadShImage));
  return imgs.filter((x): x is HTMLImageElement => x !== null);
}

function bakeGroundTileFromImg(img: HTMLImageElement, cssFilter = ''): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(TILE_W, TILE_H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  diamondPath(ctx, TILE_W / 2, TILE_H / 2, TILE_W + 1, TILE_H + 1);
  ctx.clip();
  if (cssFilter) ctx.filter = cssFilter;
  ctx.drawImage(img, -1, -1, TILE_W + 2, TILE_H + 2);
  ctx.filter = 'none';
  return c;
}

function bakePropFromImg(
  img: HTMLImageElement,
  cw: number,
  ch: number,
  anchorX: number,
  bottomY: number,
  maxW: number,
  maxH: number,
  shadowRx: number,
  shadowRy: number,
  shadowY: number,
  ironTint = false,
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(cw, ch);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Bayangan jatuh lembut NW -> SE agar efek 3D terasa kuat
  ctx.save();
  ctx.fillStyle = 'rgba(28, 20, 9, 0.34)';
  ctx.beginPath();
  ctx.ellipse(anchorX + 3, shadowY, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
  const dw = Math.round(img.naturalWidth * scale);
  const dh = Math.round(img.naturalHeight * scale);
  const dx = Math.round(anchorX - dw / 2);
  const dy = Math.round(bottomY - dh);

  if (ironTint) {
    // Tint logam besi gelap di atas bentuk batu 3D Stronghold asli (via offscreen agar bayangan tidak ikut kena)
    const [tmp, tctx] = makeCanvas(dw, dh);
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';
    tctx.filter = 'saturate(0.32) brightness(0.76) contrast(1.25)';
    tctx.drawImage(img, 0, 0, dw, dh);
    tctx.filter = 'none';
    tctx.globalCompositeOperation = 'source-atop';
    tctx.fillStyle = 'rgba(48, 72, 102, 0.38)';
    tctx.fillRect(0, 0, dw, dh);
    ctx.drawImage(tmp, dx, dy);
  } else {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
  return c;
}

const shUnitSprites: Partial<Record<UnitType, HTMLImageElement>> = {};
const SH_UNIT_TYPES: readonly UnitType[] = ["lord","archer","spearman","swordsman","knight","desert_bowman","raider","fire_thrower","assassin","catapult","ram"];
let shUnitsLoaded = false;

async function loadShUnitSprites(): Promise<void> {
  if (shUnitsLoaded) return;
  shUnitsLoaded = true;
  await Promise.all(
    SH_UNIT_TYPES.map(async (u) => {
      const img = await loadShImage(`/assets/sh_units/${u}.png`);
      if (img) shUnitSprites[u] = img;
    }),
  );
}

export async function buildIsoSpriteAtlas(
  mapDef: MapDefinition,
  onProgress: (percent: number, label: string) => void,
): Promise<IsoSpriteAtlas> {
  onProgress(12, 'Baking Gritty Desert Sandstone & Gravel Bitmaps...');
  await rafYield();

  // 1. Desert Sand Tiles (6 gritty pixel-noise variants, realistic earthy Crusader palette)
  const sandTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 6; v++) {
    sandTiles.push(
      paintGrittyIsoTile(
        v % 2 === 0 ? mapDef.sandBase : mapDef.sandAlt,
        v % 2 === 0 ? '#B79362' : '#CFA973',
        101 + v * 97 + mapDef.id.charCodeAt(0) * 13,
        24,
        0.045,
        [102, 72, 40],
        [238, 219, 180],
      ),
    );
  }

  // 1b. Salt Flat Tiles (3 gritty crystalline variants)
  const saltTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    saltTiles.push(
      paintGrittyIsoTile(
        '#DFD5BD',
        '#C9BCA0',
        250 + v * 61,
        18,
        0.04,
        [152, 138, 114],
        [250, 246, 238],
      ),
    );
  }

  onProgress(32, 'Blending Organic Oasis Grass & Shimmering Water...');
  await rafYield();

  // 2. Lush Oasis Grass Tiles (gritty earthy turf)
  const oasisTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 4; v++) {
    oasisTiles.push(
      paintGrittyIsoTile(
        v % 2 === 0 ? '#658F43' : '#58813A',
        '#4A6F30',
        404 + v * 53,
        22,
        0.055,
        [44, 68, 28],
        [146, 184, 92],
        true,
      ),
    );
  }

  // Organic rounded blend decals so oasis grass & water never show zig-zag diamond borders!
  const [oasisBlendSprite, obCtx] = makeCanvas(TILE_W + 46, TILE_H + 34);
  const obG = obCtx.createRadialGradient(
    oasisBlendSprite.width / 2,
    oasisBlendSprite.height / 2,
    12,
    oasisBlendSprite.width / 2,
    oasisBlendSprite.height / 2,
    oasisBlendSprite.width * 0.48,
  );
  obG.addColorStop(0, 'rgba(92, 134, 58, 0.16)');
  obG.addColorStop(0.55, 'rgba(104, 138, 66, 0.08)');
  obG.addColorStop(0.82, 'rgba(146, 148, 86, 0.02)');
  obG.addColorStop(1, 'rgba(176, 152, 102, 0)');
  obCtx.save();
  obCtx.translate(oasisBlendSprite.width / 2, oasisBlendSprite.height / 2);
  obCtx.scale(1, 0.56);
  obCtx.fillStyle = obG;
  obCtx.beginPath();
  obCtx.arc(0, 0, oasisBlendSprite.width * 0.48, 0, Math.PI * 2);
  obCtx.fill();
  obCtx.restore();

  const [waterBlendSprite, wbCtx] = makeCanvas(TILE_W + 38, TILE_H + 28);
  const wbG = wbCtx.createRadialGradient(
    waterBlendSprite.width / 2,
    waterBlendSprite.height / 2,
    8,
    waterBlendSprite.width / 2,
    waterBlendSprite.height / 2,
    waterBlendSprite.width * 0.48,
  );
  wbG.addColorStop(0, 'rgba(46, 132, 168, 0.14)');
  wbG.addColorStop(0.6, 'rgba(48, 138, 168, 0.04)');
  wbG.addColorStop(0.82, 'rgba(138, 162, 128, 0.04)');
  wbG.addColorStop(1, 'rgba(90, 128, 62, 0)');
  wbCtx.save();
  wbCtx.translate(waterBlendSprite.width / 2, waterBlendSprite.height / 2);
  wbCtx.scale(1, 0.56);
  wbCtx.fillStyle = wbG;
  wbCtx.beginPath();
  wbCtx.arc(0, 0, waterBlendSprite.width * 0.48, 0, Math.PI * 2);
  wbCtx.fill();
  wbCtx.restore();

  // 3. Water Tiles (3 animated shimmer frames)
  const waterTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(TILE_W + 4, TILE_H + 4);
    const cx = c.width / 2;
    const cy = c.height / 2;

    diamondPath(ctx, cx, cy, TILE_W + 2, TILE_H + 2);
    ctx.save();
    ctx.clip();
    const grad = ctx.createLinearGradient(cx - 32, cy - 16, cx + 32, cy + 18);
    grad.addColorStop(0, '#328EB0');
    grad.addColorStop(0.55, '#227292');
    grad.addColorStop(1, '#1B5D7A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle organic water caustics
    ctx.strokeStyle = 'rgba(204, 242, 255, 0.32)';
    ctx.lineWidth = 1.25;
    const shift = v * 6 - 6;
    ctx.beginPath();
    ctx.moveTo(cx - 18 + shift, cy - 4);
    ctx.quadraticCurveTo(cx - 8 + shift, cy - 6.5, cx + 3 + shift, cy - 3.5);
    ctx.moveTo(cx - 5 - shift * 0.6, cy + 6);
    ctx.quadraticCurveTo(cx + 6 - shift * 0.6, cy + 3, cx + 17 - shift * 0.6, cy + 6);
    ctx.stroke();
    ctx.restore();
    waterTiles.push(c);
  }

  // 4. Rocky Ground Tiles (gritty pebble & stone noise)
  const rockGroundTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    rockGroundTiles.push(
      paintGrittyIsoTile(
        v % 2 === 0 ? '#A88C68' : '#967B58',
        '#7C6447',
        700 + v * 31,
        30,
        0.08,
        [68, 52, 34],
        [218, 200, 174],
      ),
    );
  }

  onProgress(56, 'Sculpting Craggy Sandstone Cliffs, Palms & Iron Veins...');
  await rafYield();

  // 5. Stratified Sandstone Cliffs (larger craggy rock mass)
  const cliffSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 2; v++) {
    const [c, ctx] = makeCanvas(92, 98);
    const cx = 46;
    const cy = 74;
    const h = v === 0 ? 44 : 52;
    ctx.fillStyle = 'rgba(28, 18, 10, 0.32)';
    diamondPath(ctx, cx + 8, cy + 4, TILE_W * 0.96, TILE_H * 0.96);
    ctx.fill();

    drawIsoBox(ctx, cx, cy, 36, 18, h, '#C99F6E', mapDef.cliffColor, '#6E4A2C', 'rgba(48,30,14,0.45)');
    drawBrickCourses(ctx, cx, cy, 36, 18, h, 4);
    drawIsoBox(ctx, cx + (v === 0 ? -5 : 6), cy - h + 3, 21, 10.5, 12, '#D7B284', '#A87E52', '#644225', 'rgba(48,30,14,0.35)');
    // Craggy rock shoulder
    drawIsoBox(ctx, cx + (v === 0 ? 15 : -14), cy + 5, 13, 6.5, 19, '#BC9163', '#8E663F', '#5E4025');
    cliffSprites.push(c);
  }

  // 6. Dense Multi-layered Palm Tree Clusters
  const palmSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(76, 92);
    const cx = 38;
    const by = 72;

    const drawSinglePalm = (ox: number, oy: number, treeH: number, lean: number, seedOff: number) => {
      ctx.fillStyle = 'rgba(26, 18, 8, 0.25)';
      ctx.beginPath();
      ctx.ellipse(ox + 7, oy + 2, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#6A4626';
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox + lean * 0.4, oy - treeH * 0.55, ox + lean, oy - treeH);
      ctx.stroke();
      // Bark ring highlights
      ctx.strokeStyle = 'rgba(196, 152, 98, 0.35)';
      ctx.lineWidth = 1.4;
      for (let k = 1; k <= 4; k++) {
        const f = k / 5;
        const rx = ox + lean * f * f;
        const ry = oy - treeH * f;
        ctx.beginPath();
        ctx.moveTo(rx - 2.2, ry);
        ctx.lineTo(rx + 2.2, ry);
        ctx.stroke();
      }

      const tx = ox + lean;
      const ty = oy - treeH;
      const fronds = 8;
      for (let i = 0; i < fronds; i++) {
        const ang = (i / fronds) * Math.PI * 2 + seedOff;
        const len = 17 + (i % 2) * 4;
        const ex = tx + Math.cos(ang) * len;
        const ey = ty + Math.sin(ang) * (len * 0.58) + 5;
        ctx.strokeStyle = i % 3 === 0 ? '#2E622B' : i % 2 === 0 ? '#3E7A36' : '#569442';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + Math.cos(ang) * (len * 0.55), ty - 6 + Math.sin(ang) * 2, ex, ey);
        ctx.stroke();
      }
      ctx.fillStyle = '#533519';
      ctx.beginPath();
      ctx.arc(tx - 2.2, ty + 2, 2.3, 0, Math.PI * 2);
      ctx.arc(tx + 2.2, ty + 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
    };

    // Main palm + smaller companion palm for lush oasis grove density
    drawSinglePalm(cx + (v === 1 ? -9 : 8), by + 3, 28 + v * 2, v === 1 ? -4 : 5, v * 0.8 + 0.3);
    drawSinglePalm(cx, by, 40 + v * 3, (v - 1) * 6, v * 0.35);
    palmSprites.push(c);
  }

  // 7. Granite Stone Outcrops
  const boulderSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(64, 54);
    const cx = 32;
    const by = 40;
    ctx.fillStyle = 'rgba(26, 20, 14, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, by + 2, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    drawIsoBox(ctx, cx - 6, by, 12, 7, 12 + v * 2, '#C7CCD4', '#9DA3AD', '#6C727D', 'rgba(36,40,48,0.4)');
    drawIsoBox(ctx, cx + 8, by + 3, 10, 5.5, 9 + ((v + 1) % 2) * 3, '#D4D9E0', '#A5ACB8', '#707682', 'rgba(36,40,48,0.36)');
    boulderSprites.push(c);
  }

  // 8. Iron Ore Outcrops (dark ironstone with glinting steel-blue veins)
  const ironSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(64, 54);
    const cx = 32;
    const by = 40;
    ctx.fillStyle = 'rgba(18, 22, 28, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, by + 2, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    drawIsoBox(ctx, cx - 5, by, 13, 7, 13 + v * 2, '#4A5568', '#334155', '#1E293B', 'rgba(15,23,42,0.5)');
    drawIsoBox(ctx, cx + 8, by + 3, 10, 5.5, 9 + (v % 2) * 3, '#64748B', '#475569', '#263344', 'rgba(15,23,42,0.48)');
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(cx - 10, by - 12, 4, 2.5);
    ctx.fillRect(cx + 5, by - 7, 3.5, 2.2);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(cx - 3, by - 15, 2.8, 2);
    ironSprites.push(c);
  }

  // softEdgeClear: buang efek sisik ikan oval di atas sprite Stronghold asli
  obCtx.clearRect(0, 0, oasisBlendSprite.width, oasisBlendSprite.height);
  wbCtx.clearRect(0, 0, waterBlendSprite.width, waterBlendSprite.height);
  onProgress(68, 'Loading Authentic Stronghold Crusader Sprites...');
  const [shSand, shOasis, shRockG, shWater, shCliff, shBoulder, shTree] = await Promise.all([
    loadShSpriteGroup('sand', 6),
    loadShSpriteGroup('oasis', 6),
    loadShSpriteGroup('rock_ground', 6),
    loadShSpriteGroup('water', 4),
    loadShSpriteGroup('cliff', 6),
    loadShSpriteGroup('boulder', 6),
    loadShSpriteGroup('tree', 6),
    loadShUnitSprites(),
  ]);

  if (shSand.length > 0) sandTiles.splice(0, sandTiles.length, ...shSand.map((im) => bakeGroundTileFromImg(im, 'contrast(0.92) brightness(1.04)')));
  // shOasis gelap berbatu di-skip supaya rumput oasis tetap hijau cerah bersih
  void shOasis;
  if (shRockG.length > 0) rockGroundTiles.splice(0, rockGroundTiles.length, ...shRockG.map((im) => bakeGroundTileFromImg(im)));
  if (shWater.length > 0) waterTiles.splice(0, waterTiles.length, ...shWater.map((im) => bakeGroundTileFromImg(im, 'contrast(0.9) saturate(1.2) brightness(1.08)')));
  if (shCliff.length > 0) cliffSprites.splice(0, cliffSprites.length, ...shCliff.map((im) => bakePropFromImg(im, 92, 96, 46, 86, 88, 90, 32, 14, 78)));
  if (shTree.length > 0) palmSprites.splice(0, palmSprites.length, ...shTree.map((im) => bakePropFromImg(im, 76, 92, 38, 84, 74, 88, 22, 9, 75)));
  if (shBoulder.length > 0) {
    boulderSprites.splice(0, boulderSprites.length, ...shBoulder.map((im) => bakePropFromImg(im, 64, 60, 32, 52, 58, 50, 21, 9, 44)));
    ironSprites.splice(0, ironSprites.length, ...shBoulder.map((im) => bakePropFromImg(im, 64, 60, 32, 52, 58, 50, 21, 9, 44, true)));
  }

  onProgress(76, 'Preparing Stronghold Keeps, Masonry & Garrisons...');
  await rafYield();

  return {
    sandTiles,
    oasisTiles,
    waterTiles,
    rockGroundTiles,
    saltTiles,
    oasisBlendSprite,
    waterBlendSprite,
    cliffSprites,
    palmSprites,
    boulderSprites,
    ironSprites,
    dispose: () => {
      sandTiles.length = 0;
      oasisTiles.length = 0;
      waterTiles.length = 0;
      rockGroundTiles.length = 0;
      saltTiles.length = 0;
      cliffSprites.length = 0;
      palmSprites.length = 0;
      boulderSprites.length = 0;
      ironSprites.length = 0;
    },
  };
}

/**
 * Multi-tiered Sandstone Keep fortress with banners, battlements, corner turrets, and arched gate.
 */
export function drawKeepSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bannerHex: string,
  primaryHex: string,
  time: number,
  hp: number,
  maxHp: number,
  friendly: boolean,
): void {
  // Dramatic ground cast shadow
  ctx.fillStyle = 'rgba(24, 15, 6, 0.38)';
  diamondPath(ctx, cx + 11, cy + 6, 134, 67);
  ctx.fill();

  // Imposing outer fortress base
  drawIsoBox(ctx, cx, cy, 56, 28, 38, '#E7D1A4', '#CCA970', '#917142', 'rgba(54,36,16,0.45)');
  drawBrickCourses(ctx, cx, cy, 56, 28, 38, 5);

  // Corner turrets with chunky crenellated battlements
  for (const [ox, oy, h] of [
    [-40, -9, 50],
    [40, -9, 50],
    [0, -28, 52],
    [0, 14, 47],
  ] as const) {
    drawIsoBox(ctx, cx + ox, cy + oy, 13, 6.5, h, '#EFE0BF', '#D2B17A', '#937242', 'rgba(54,36,16,0.38)');
    drawBrickCourses(ctx, cx + ox, cy + oy, 13, 6.5, h, 4);
    ctx.fillStyle = '#F3E3C2';
    ctx.strokeStyle = 'rgba(54,36,16,0.4)';
    ctx.lineWidth = 0.6;
    for (const mx of [-11, -3, 5]) {
      ctx.fillRect(cx + ox + mx, cy + oy - h - 5, 5, 5);
      ctx.strokeRect(cx + ox + mx, cy + oy - h - 5, 5, 5);
    }
  }

  // Central citadel tower tier
  drawIsoBox(ctx, cx, cy - 32, 29, 14.5, 34, '#F1E1BE', '#D5B580', '#9B7A4A', 'rgba(54,36,16,0.44)');
  drawBrickCourses(ctx, cx, cy - 32, 29, 14.5, 34, 4);

  // Royal colored stripe band
  ctx.fillStyle = primaryHex;
  ctx.beginPath();
  ctx.moveTo(cx - 29, cy - 49);
  ctx.lineTo(cx, cy - 34.5);
  ctx.lineTo(cx, cy - 30);
  ctx.lineTo(cx - 29, cy - 44.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 34.5);
  ctx.lineTo(cx + 29, cy - 49);
  ctx.lineTo(cx + 29, cy - 44.5);
  ctx.lineTo(cx, cy - 30);
  ctx.closePath();
  ctx.fill();

  // Arched fortress gate
  ctx.fillStyle = '#2B190C';
  ctx.beginPath();
  ctx.moveTo(cx - 28, cy + 14);
  ctx.lineTo(cx - 14, cy + 21);
  ctx.lineTo(cx - 14, cy + 5);
  ctx.quadraticCurveTo(cx - 21, cy - 2, cx - 28, cy + 3);
  ctx.closePath();
  ctx.fill();
  // Gate portcullis iron bars
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.1;
  for (const bx of [-25, -21, -17]) {
    ctx.beginPath();
    ctx.moveTo(cx + bx, cy + 2);
    ctx.lineTo(cx + bx, cy + 16);
    ctx.stroke();
  }

  // Crowned Lord character visibly standing atop the Keep roof!
  const lordY = cy - 68;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, lordY + 1, 6, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Flowing cape
  ctx.fillStyle = bannerHex;
  ctx.beginPath();
  ctx.moveTo(cx - 4, lordY - 12);
  ctx.lineTo(cx - 9, lordY + 1);
  ctx.lineTo(cx + 2, lordY + 1);
  ctx.closePath();
  ctx.fill();
  // Steel armor torso & head
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(cx - 3.6, lordY - 12, 7.2, 10);
  ctx.fillStyle = primaryHex;
  ctx.fillRect(cx - 2.2, lordY - 11, 4.4, 8);
  ctx.fillStyle = '#F3D2AE';
  ctx.beginPath();
  ctx.arc(cx, lordY - 15.5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Golden Royal Crown
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(cx - 3.6, lordY - 17.5);
  ctx.lineTo(cx - 3.2, lordY - 21);
  ctx.lineTo(cx - 1, lordY - 18.8);
  ctx.lineTo(cx, lordY - 22);
  ctx.lineTo(cx + 1, lordY - 18.8);
  ctx.lineTo(cx + 3.2, lordY - 21);
  ctx.lineTo(cx + 3.6, lordY - 17.5);
  ctx.closePath();
  ctx.fill();
  // Raised sword glint
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx + 4.5, lordY - 8);
  ctx.lineTo(cx + 8, lordY - 20);
  ctx.stroke();

  // Campfire & Waiting Peasants right in front of the Keep!
  const fx = cx - 22;
  const fy = cy + 32;
  // Stone fire pit ring
  ctx.fillStyle = '#5C4A36';
  ctx.beginPath();
  ctx.ellipse(fx, fy, 8.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2B1B0F';
  ctx.beginPath();
  ctx.ellipse(fx, fy, 5.8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Flickering flame
  const flick = Math.sin(time * 12) * 1.4;
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(fx - 4, fy);
  ctx.quadraticCurveTo(fx, fy - 11 - flick, fx + 4, fy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.moveTo(fx - 2.2, fy);
  ctx.quadraticCurveTo(fx, fy - 6.5 - flick * 0.6, fx + 2.2, fy);
  ctx.closePath();
  ctx.fill();
  // 3 waiting peasants around the campfire
  for (const [px, py, tunic] of [
    [fx - 12, fy - 2, '#926742'],
    [fx + 11, fy - 1, '#6B7280'],
    [fx + 2, fy + 7, '#7C5836'],
  ] as const) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(px, py + 1, 3.2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tunic;
    ctx.fillRect(px - 2.2, py - 6.5, 4.4, 6.5);
    ctx.fillStyle = '#EBCBA6';
    ctx.beginPath();
    ctx.arc(px, py - 8.2, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBanner(ctx, cx + 18, cy - 72, bannerHex, time, 1.3);
  drawBanner(ctx, cx - 40, cy - 55, bannerHex, time + 0.9, 0.88);
  drawBanner(ctx, cx + 40, cy - 55, bannerHex, time + 1.8, 0.88);

  if (hp < maxHp) {
    drawHealthBar(ctx, cx, cy - 102, 74, hp, maxHp, friendly);
  }
}

/**
 * Captureable Outpost war camp with stone ring, owner banner, brazier, and spawn progress arc.
 */
export function drawOutpostSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ownerBanner: string | null,
  spawnProgress: number, // 0..1
  time: number,
  hp: number,
  maxHp: number,
  friendly: boolean,
): void {
  const banner = ownerBanner ?? '#94A3B8';
  // Shadow
  ctx.fillStyle = 'rgba(20, 15, 10, 0.3)';
  diamondPath(ctx, cx + 5, cy + 3, 66, 33);
  ctx.fill();

  // Raised stone platform
  drawIsoBox(ctx, cx, cy, 26, 13, 8, '#D6C096', '#B3976B', '#8A7049', 'rgba(55,40,22,0.35)');
  // Outpost command pavilion / tower
  drawIsoBox(ctx, cx, cy - 6, 13, 7, 22, '#E5D1A7', '#C9AE7E', '#977C51', 'rgba(55,40,22,0.35)');

  // Faction awning trim
  ctx.fillStyle = banner;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - 22);
  ctx.lineTo(cx, cy - 15);
  ctx.lineTo(cx, cy - 11);
  ctx.lineTo(cx - 14, cy - 18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 15);
  ctx.lineTo(cx + 14, cy - 22);
  ctx.lineTo(cx + 14, cy - 18);
  ctx.lineTo(cx, cy - 11);
  ctx.closePath();
  ctx.fill();

  // Torch brazier glow
  const glow = 0.65 + Math.sin(time * 9 + cx) * 0.2;
  ctx.fillStyle = `rgba(251, 146, 60, ${glow})`;
  ctx.beginPath();
  ctx.arc(cx + 14, cy - 6, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(cx + 14, cy - 6.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  drawBanner(ctx, cx, cy - 30, banner, time, 1.08);

  // Subtle capture / spawn progress ring
  if (ownerBanner !== null) {
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy + 12, 7.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = banner;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy + 12, 7.5, -Math.PI / 2, -Math.PI / 2 + spawnProgress * Math.PI * 2);
    ctx.stroke();
  }

  if (hp < maxHp) {
    drawHealthBar(ctx, cx, cy - 52, 42, hp, maxHp, friendly);
  }
}

export interface WallNeighbors {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
}

export function drawBuildingSprite(
  ctx: CanvasRenderingContext2D,
  type: BuildingType,
  cx: number,
  cy: number,
  bannerHex: string,
  primaryHex: string,
  time: number,
  hp: number,
  maxHp: number,
  friendly: boolean,
  wallNeighbors?: WallNeighbors,
  stockSnapshot?: Resources,
  garrisonCount = 0,
  weaponStock?: WeaponStock,
  gateOpen = false,
): void {
  switch (type) {
    case 'wall': {
      drawIsoBox(ctx, cx, cy, 18, 9, 20, '#ECDAB2', '#CEB27E', '#9B7F50', 'rgba(62,42,20,0.32)');
      drawBrickCourses(ctx, cx, cy, 18, 9, 20, 3);
      if (wallNeighbors?.n) {
        drawIsoBox(ctx, cx + 12, cy - 6, 13, 6.5, 19, '#ECDAB2', '#CEB27E', '#9B7F50');
      }
      if (wallNeighbors?.s) {
        drawIsoBox(ctx, cx - 12, cy + 6, 13, 6.5, 19, '#ECDAB2', '#CEB27E', '#9B7F50');
      }
      if (wallNeighbors?.e) {
        drawIsoBox(ctx, cx + 12, cy + 6, 13, 6.5, 19, '#ECDAB2', '#CEB27E', '#9B7F50');
      }
      if (wallNeighbors?.w) {
        drawIsoBox(ctx, cx - 12, cy - 6, 13, 6.5, 19, '#ECDAB2', '#CEB27E', '#9B7F50');
      }
      // Crenellations
      ctx.fillStyle = '#F3E5C5';
      ctx.fillRect(cx - 12, cy - 26, 4.5, 4);
      ctx.fillRect(cx - 2, cy - 30, 4.5, 4);
      ctx.fillRect(cx + 8, cy - 26, 4.5, 4);
      break;
    }

    case 'gatehouse': {
      ctx.fillStyle = 'rgba(26, 18, 10, 0.28)';
      diamondPath(ctx, cx + 4, cy + 3, 56, 28);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 24, 12, 28, '#EAD6AE', '#C9AB76', '#977A4A', 'rgba(62,42,20,0.34)');
      drawBrickCourses(ctx, cx, cy, 24, 12, 28, 3);
      // Arched gateway opening
      ctx.fillStyle = gateOpen ? '#1E140B' : '#3B2514';
      ctx.beginPath();
      ctx.moveTo(cx - 15, cy + 6);
      ctx.lineTo(cx - 5, cy + 11);
      ctx.lineTo(cx - 5, cy - 4);
      ctx.quadraticCurveTo(cx - 10, cy - 9, cx - 15, cy - 5);
      ctx.closePath();
      ctx.fill();
      // Portcullis grate bars (raised when gateOpen!)
      ctx.strokeStyle = gateOpen ? 'rgba(180,190,200,0.6)' : '#6B7280';
      ctx.lineWidth = 1.2;
      const barDrop = gateOpen ? -9 : 0;
      for (const bx of [-13, -10, -7]) {
        ctx.beginPath();
        ctx.moveTo(cx + bx, cy - 5);
        ctx.lineTo(cx + bx, cy + 8 + barDrop);
        ctx.stroke();
      }
      ctx.fillStyle = bannerHex;
      ctx.fillRect(cx - 2, cy - 28, 4, 8);
      drawBanner(ctx, cx + 10, cy - 34, bannerHex, time, 0.72);
      break;
    }

    case 'watchtower': {
      ctx.fillStyle = 'rgba(26, 18, 10, 0.3)';
      diamondPath(ctx, cx + 6, cy + 3, 46, 23);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 17, 9, 44, '#F0DFBC', '#D1B37D', '#9B7E4F', 'rgba(62,42,20,0.34)');
      drawBrickCourses(ctx, cx, cy, 17, 9, 44, 5);
      drawIsoBox(ctx, cx, cy - 42, 21, 10.5, 6, '#F4E7C9', '#DFC694', '#AD905F', 'rgba(62,42,20,0.32)');
      ctx.fillStyle = primaryHex;
      ctx.fillRect(cx - 16, cy - 28, 32, 3);
      const count = Math.max(1, Math.min(2, garrisonCount || 1));
      drawMiniArcherOnTop(ctx, cx - (count > 1 ? 6 : 0), cy - 47, primaryHex);
      if (count > 1) drawMiniArcherOnTop(ctx, cx + 6, cy - 47, primaryHex);
      drawBanner(ctx, cx + 14, cy - 49, bannerHex, time, 0.65);
      break;
    }

    case 'bastion': {
      ctx.fillStyle = 'rgba(24, 16, 8, 0.34)';
      diamondPath(ctx, cx + 8, cy + 4, 62, 31);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 24, 12, 46, '#EFE0BF', '#D4B782', '#9B7D4D', 'rgba(62,42,20,0.38)');
      drawBrickCourses(ctx, cx, cy, 24, 12, 46, 5);
      drawIsoBox(ctx, cx, cy - 44, 28, 14, 7, '#F6EAC8', '#E2C997', '#AE905D', 'rgba(62,42,20,0.35)');
      ctx.fillStyle = primaryHex;
      ctx.fillRect(cx - 24, cy - 24, 48, 4);
      const show = Math.max(2, Math.min(3, garrisonCount || 2));
      for (let i = 0; i < show; i++) {
        drawMiniArcherOnTop(ctx, cx - 10 + i * 10, cy - 49, primaryHex);
      }
      drawBanner(ctx, cx, cy - 58, bannerHex, time, 0.88);
      break;
    }

    case 'stockpile': {
      diamondPath(ctx, cx, cy, 68, 34);
      ctx.fillStyle = '#8F6A40';
      ctx.fill();
      ctx.strokeStyle = 'rgba(54,36,16,0.5)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Visible timber log stacks growing with wood stock
      const woodTiers = Math.min(4, Math.max(1, Math.ceil((stockSnapshot?.wood ?? 120) / 80)));
      for (let t = 0; t < woodTiers; t++) {
        for (let l = 0; l < 3; l++) {
          ctx.fillStyle = l % 2 === 0 ? '#7C4F28' : '#966436';
          ctx.fillRect(cx - 24 + l * 4, cy - 2 - t * 3.5, 11, 3.2);
          ctx.fillStyle = '#C99E6B';
          ctx.beginPath();
          ctx.arc(cx - 24 + l * 4, cy - 0.5 - t * 3.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Visible cut sandstone blocks growing with stone stock
      const stoneH = Math.min(18, 5 + Math.floor((stockSnapshot?.stone ?? 100) / 34));
      drawIsoBox(ctx, cx + 12, cy - 2, 11, 5.5, stoneH, '#D5D9E0', '#ADB4BE', '#7A818C', 'rgba(42,46,54,0.38)');
      drawBrickCourses(ctx, cx + 12, cy - 2, 11, 5.5, stoneH, Math.max(2, Math.floor(stoneH / 5)));
      // Visible stacked iron ingots growing with iron stock
      const ironH = Math.min(14, 3 + Math.floor((stockSnapshot?.iron ?? 30) / 14));
      drawIsoBox(ctx, cx + 2, cy + 9, 9.5, 4.8, ironH, '#64748B', '#475569', '#1E293B', 'rgba(15,23,42,0.5)');
      break;
    }

    case 'granary': {
      ctx.fillStyle = 'rgba(26,18,10,0.24)';
      diamondPath(ctx, cx + 4, cy + 3, 52, 26);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 20, 10, 18, '#B88452', '#97663A', '#6E4826', 'rgba(55,36,18,0.38)');
      // Raised timber deck & thatched roof
      ctx.fillStyle = '#D9B97E';
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy - 18);
      ctx.lineTo(cx, cy - 34);
      ctx.lineTo(cx + 25, cy - 18);
      ctx.lineTo(cx, cy - 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8B6B3F';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      // Thatch ridge line
      ctx.strokeStyle = '#F0D9A3';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 34);
      ctx.lineTo(cx, cy - 8);
      ctx.stroke();

      // Woven food baskets & grain sacks (grow visually with stock)
      const foodAmt = stockSnapshot?.food ?? 60;
      const drawBasket = (bx: number, by: number, rim: string, fill: string, items: string) => {
        ctx.fillStyle = '#8E6234';
        ctx.beginPath();
        ctx.ellipse(bx, by + 1.5, 4.5, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = fill;
        ctx.fillRect(bx - 4.2, by - 2.2, 8.4, 3.6);
        ctx.strokeStyle = rim;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(bx, by - 2.2, 4.2, 2.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = items;
        ctx.beginPath();
        ctx.arc(bx - 1.5, by - 2.5, 1.4, 0, Math.PI * 2);
        ctx.arc(bx + 1.3, by - 2.3, 1.4, 0, Math.PI * 2);
        ctx.arc(bx, by - 3.6, 1.3, 0, Math.PI * 2);
        ctx.fill();
      };
      // Left: apples basket
      drawBasket(cx - 10, cy + 2, '#C79B63', '#A6723B', '#DC2626');
      // Right: golden bread loaves basket
      if (foodAmt >= 20) drawBasket(cx + 3, cy + 5, '#D1A86E', '#9C6B38', '#F59E0B');
      // Extra grain sack when well-stocked
      if (foodAmt >= 60) {
        ctx.fillStyle = '#DEC89B';
        ctx.beginPath();
        ctx.ellipse(cx + 12, cy + 1, 3.6, 4.4, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7A5B32';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      if (foodAmt >= 120) {
        drawBasket(cx - 16, cy - 2, '#C79B63', '#8E5E30', '#EA580C');
      }
      break;
    }

    case 'woodcutter': {
      ctx.fillStyle = 'rgba(28, 18, 10, 0.24)';
      diamondPath(ctx, cx + 4, cy + 3, 46, 23);
      ctx.fill();
      drawIsoBox(ctx, cx - 2, cy, 15, 7.5, 16, '#C48D58', '#A36D3E', '#7A4F2B', 'rgba(55,36,18,0.36)');
      ctx.fillStyle = '#6B4423';
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy - 16);
      ctx.lineTo(cx - 2, cy - 30);
      ctx.lineTo(cx + 16, cy - 16);
      ctx.lineTo(cx - 2, cy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8B5D32';
      ctx.fillRect(cx + 10, cy - 3, 12, 4);
      ctx.fillStyle = '#704926';
      ctx.fillRect(cx + 11, cy - 7, 10, 4);
      break;
    }

    case 'quarry': {
      diamondPath(ctx, cx, cy, 52, 26);
      ctx.fillStyle = '#7C7E84';
      ctx.fill();
      drawIsoBox(ctx, cx - 4, cy + 1, 13, 6.5, 14, '#CBD0D8', '#A4AAB4', '#757B85', 'rgba(40,44,52,0.36)');
      ctx.strokeStyle = '#5C3B20';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 14, cy + 3);
      ctx.lineTo(cx + 14, cy - 26);
      ctx.lineTo(cx - 2, cy - 22);
      ctx.stroke();
      ctx.strokeStyle = '#332211';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + 1, cy - 21);
      ctx.lineTo(cx + 1, cy - 8);
      ctx.stroke();
      break;
    }

    case 'ironmine': {
      diamondPath(ctx, cx, cy, 54, 27);
      ctx.fillStyle = '#3B4252';
      ctx.fill();
      // Dark mine shaft
      diamondPath(ctx, cx, cy, 26, 13);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      // Wooden A-frame hoist
      ctx.strokeStyle = '#9C6B3B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 4);
      ctx.lineTo(cx, cy - 26);
      ctx.lineTo(cx + 12, cy + 4);
      ctx.stroke();
      // Hanging iron bucket
      ctx.fillStyle = '#60A5FA';
      ctx.fillRect(cx - 3, cy - 11, 6, 5);
      break;
    }

    case 'marketplace': {
      diamondPath(ctx, cx, cy, 56, 28);
      ctx.fillStyle = '#B8976B';
      ctx.fill();
      // Striped crimson/gold bazaar awning
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy - 15);
      ctx.lineTo(cx, cy - 26);
      ctx.lineTo(cx + 22, cy - 15);
      ctx.lineTo(cx, cy - 5);
      ctx.closePath();
      ctx.fill();
      // Cream awning stripes
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 20);
      ctx.lineTo(cx - 10, cy - 10);
      ctx.moveTo(cx, cy - 25);
      ctx.lineTo(cx, cy - 6);
      ctx.moveTo(cx + 10, cy - 20);
      ctx.lineTo(cx + 10, cy - 10);
      ctx.stroke();
      // Stall posts & rugs
      ctx.strokeStyle = '#5C3B20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy);
      ctx.lineTo(cx - 18, cy - 15);
      ctx.moveTo(cx + 18, cy);
      ctx.lineTo(cx + 18, cy - 15);
      ctx.stroke();
      ctx.fillStyle = '#F5A623';
      ctx.fillRect(cx - 10, cy + 2, 7, 4);
      ctx.fillStyle = '#14B8A6';
      ctx.fillRect(cx + 3, cy + 2, 7, 4);
      break;
    }

    case 'orchard': {
      diamondPath(ctx, cx, cy, 58, 29);
      ctx.fillStyle = '#6B9A4A';
      ctx.fill();
      const trees = [
        [-11, -2],
        [10, -2],
        [-2, 6],
        [1, -8],
      ] as const;
      for (const [ox, oy] of trees) {
        ctx.fillStyle = '#6B4423';
        ctx.fillRect(cx + ox - 1.4, cy + oy - 8, 2.8, 8);
        ctx.fillStyle = '#3B7A35';
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy - 11, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(cx + ox - 3, cy + oy - 12, 1.5, 0, Math.PI * 2);
        ctx.arc(cx + ox + 2.5, cy + oy - 9.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'farm': {
      diamondPath(ctx, cx, cy, 58, 29);
      ctx.fillStyle = '#73A24D';
      ctx.fill();
      const sway = Math.sin(time * 2.5 + cx * 0.04) * 1.4;
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#E8BE4D' : '#D4A534';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - 18 + i * 4, cy + i * 3);
        ctx.lineTo(cx + 10 + i * 4 + sway, cy - 11 + i * 3);
        ctx.stroke();
      }
      break;
    }

    case 'windmill': {
      ctx.fillStyle = 'rgba(26, 18, 10, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx + 6, cy + 4, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DFC798';
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy + 6);
      ctx.lineTo(cx - 7, cy - 30);
      ctx.lineTo(cx + 7, cy - 30);
      ctx.lineTo(cx + 13, cy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#B89A67';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 30);
      ctx.lineTo(cx + 7, cy - 30);
      ctx.lineTo(cx + 13, cy + 6);
      ctx.lineTo(cx, cy + 8);
      ctx.closePath();
      ctx.fill();
      const hubX = cx;
      const hubY = cy - 26;
      const ang = time * 1.45;
      ctx.strokeStyle = '#F7EAD0';
      ctx.lineWidth = 3.2;
      for (let i = 0; i < 4; i++) {
        const a = ang + (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(hubX, hubY);
        ctx.lineTo(hubX + Math.cos(a) * 19, hubY + Math.sin(a) * 19);
        ctx.stroke();
      }
      ctx.fillStyle = '#5B3A1E';
      ctx.beginPath();
      ctx.arc(hubX, hubY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bakery': {
      ctx.fillStyle = 'rgba(26, 18, 10, 0.24)';
      diamondPath(ctx, cx + 4, cy + 3, 46, 23);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 16, 8, 16, '#E2B484', '#C48D5B', '#92633B', 'rgba(55,36,18,0.34)');
      ctx.fillStyle = '#A84E32';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 16, 12, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5A623';
      ctx.beginPath();
      ctx.arc(cx - 5, cy + 1, 3.2, Math.PI, 0);
      ctx.fill();
      const puff = (time * 16) % 14;
      ctx.fillStyle = `rgba(240, 235, 224, ${0.5 - puff * 0.03})`;
      ctx.beginPath();
      ctx.arc(cx + 6, cy - 22 - puff, 3 + puff * 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'hovel': {
      ctx.fillStyle = 'rgba(26, 18, 10, 0.22)';
      diamondPath(ctx, cx + 4, cy + 3, 42, 21);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 14, 7, 15, '#EAD8B4', '#CFB585', '#9E8255', 'rgba(60,40,20,0.3)');
      ctx.fillStyle = '#AD7244';
      ctx.beginPath();
      ctx.moveTo(cx - 17, cy - 15);
      ctx.lineTo(cx, cy - 27);
      ctx.lineTo(cx + 17, cy - 15);
      ctx.lineTo(cx, cy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4A2F19';
      ctx.fillRect(cx - 6, cy - 3, 5, 7);
      break;
    }

    case 'sanctuary': {
      ctx.fillStyle = 'rgba(26, 18, 10, 0.26)';
      diamondPath(ctx, cx + 5, cy + 3, 52, 26);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 18, 9, 17, '#F4E8CC', '#DECB9E', '#AD966B', 'rgba(72,54,28,0.32)');
      const domeGrad = ctx.createRadialGradient(cx - 5, cy - 26, 2, cx, cy - 21, 16);
      domeGrad.addColorStop(0, '#FFE48A');
      domeGrad.addColorStop(0.55, '#F5A623');
      domeGrad.addColorStop(1, '#B3720D');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(cx, cy - 19, 13.5, Math.PI, 0);
      ctx.lineTo(cx + 13.5, cy - 16);
      ctx.lineTo(cx - 13.5, cy - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFE48A';
      ctx.beginPath();
      ctx.arc(cx, cy - 36, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'armory': {
      ctx.fillStyle = 'rgba(22, 16, 10, 0.3)';
      diamondPath(ctx, cx + 6, cy + 3, 58, 29);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 22, 11, 16, '#64748B', '#475569', '#1E293B', 'rgba(15,23,42,0.45)');
      // Live visible weapon racks on top platform growing with stock!
      const ws = weaponStock ?? {bows: 0, spears: 0, swords: 0, armor: 0};
      if (ws.bows > 0) {
        ctx.strokeStyle = '#F5A623';
        ctx.lineWidth = 2;
        const n = Math.min(3, Math.ceil(ws.bows / 3));
        for (let i = 0; i < n; i++) {
          ctx.beginPath();
          ctx.arc(cx - 11 + i * 4, cy - 19, 3.2, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
        }
      }
      if (ws.spears > 0) {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.4;
        const n = Math.min(3, Math.ceil(ws.spears / 3));
        for (let i = 0; i < n; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + 2 + i * 3, cy - 16);
          ctx.lineTo(cx + 4 + i * 3, cy - 29);
          ctx.stroke();
        }
      }
      if (ws.swords > 0) {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(cx - 12, cy - 12, Math.min(10, 3 + ws.swords), 2.5);
      }
      if (ws.armor > 0) {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(cx + 2, cy - 13, 6, Math.min(8, 3 + ws.armor * 0.5));
      }
      // Roof overhang on back half
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy - 20);
      ctx.lineTo(cx, cy - 31);
      ctx.lineTo(cx + 16, cy - 22);
      ctx.lineTo(cx - 4, cy - 13);
      ctx.closePath();
      ctx.fill();
      drawBanner(ctx, cx - 14, cy - 26, '#F5A623', time, 0.72);
      break;
    }

    case 'fletcher': {
      ctx.fillStyle = 'rgba(26, 18, 10, 0.25)';
      diamondPath(ctx, cx + 4, cy + 3, 48, 24);
      ctx.fill();
      drawIsoBox(ctx, cx - 2, cy, 15, 7.5, 16, '#CFA06E', '#AD7A49', '#7C542D', 'rgba(55,36,18,0.35)');
      // Green forest-leather roof
      ctx.fillStyle = '#4B7A3B';
      ctx.beginPath();
      ctx.moveTo(cx - 19, cy - 16);
      ctx.lineTo(cx - 2, cy - 29);
      ctx.lineTo(cx + 16, cy - 16);
      ctx.lineTo(cx - 2, cy - 8);
      ctx.closePath();
      ctx.fill();
      // Archery target board
      ctx.fillStyle = '#FAF8F3';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'poleturner': {
      ctx.fillStyle = 'rgba(26, 18, 10, 0.25)';
      diamondPath(ctx, cx + 4, cy + 3, 48, 24);
      ctx.fill();
      drawIsoBox(ctx, cx - 2, cy, 15, 7.5, 16, '#C4915C', '#9E6E3F', '#734D29', 'rgba(55,36,18,0.35)');
      ctx.fillStyle = '#7A522D';
      ctx.beginPath();
      ctx.moveTo(cx - 19, cy - 16);
      ctx.lineTo(cx - 2, cy - 28);
      ctx.lineTo(cx + 16, cy - 16);
      ctx.lineTo(cx - 2, cy - 8);
      ctx.closePath();
      ctx.fill();
      // Leaning spear shafts
      ctx.strokeStyle = '#E5D3B3';
      ctx.lineWidth = 1.6;
      for (const ox of [10, 14, 18]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox - 3, cy + 4);
        ctx.lineTo(cx + ox + 1, cy - 13);
        ctx.stroke();
      }
      break;
    }

    case 'blacksmith': {
      ctx.fillStyle = 'rgba(20, 16, 12, 0.3)';
      diamondPath(ctx, cx + 4, cy + 3, 50, 25);
      ctx.fill();
      drawIsoBox(ctx, cx - 2, cy, 16, 8, 17, '#64748B', '#475569', '#1E293B', 'rgba(15,23,42,0.45)');
      // Glowing forge furnace hearth
      const flicker = 0.72 + Math.sin(time * 12 + cx) * 0.2;
      ctx.fillStyle = `rgba(249, 115, 22, ${flicker})`;
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 2, 4.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 2, 2.2, Math.PI, 0);
      ctx.fill();
      // Iron anvil beside forge
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(cx + 10, cy - 4, 8, 4);
      // Rising smithy smoke puff
      const puff = (time * 18) % 16;
      ctx.fillStyle = `rgba(71, 85, 105, ${0.5 - puff * 0.025})`;
      ctx.beginPath();
      ctx.arc(cx + 2, cy - 22 - puff, 3 + puff * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'barracks': {
      ctx.fillStyle = 'rgba(24, 16, 8, 0.28)';
      diamondPath(ctx, cx + 6, cy + 3, 56, 28);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 22, 11, 20, '#DECAA3', '#C1A778', '#8F764D', 'rgba(60,40,20,0.34)');
      ctx.fillStyle = primaryHex;
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy - 20);
      ctx.lineTo(cx, cy - 35);
      ctx.lineTo(cx + 25, cy - 20);
      ctx.lineTo(cx, cy - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3B2514';
      ctx.fillRect(cx - 10, cy - 2, 8, 9);
      drawBanner(ctx, cx + 14, cy - 26, bannerHex, time, 0.78);
      break;
    }

    case 'mercenary': {
      ctx.fillStyle = 'rgba(24, 16, 8, 0.28)';
      diamondPath(ctx, cx + 5, cy + 3, 54, 27);
      ctx.fill();
      // Striped crimson/gold Arabian mercenary pavilion tent
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + 3);
      ctx.lineTo(cx, cy - 32);
      ctx.lineTo(cx + 22, cy + 3);
      ctx.lineTo(cx, cy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 7);
      ctx.lineTo(cx, cy - 32);
      ctx.lineTo(cx + 10, cy + 7);
      ctx.lineTo(cx, cy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#24170E';
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy + 9);
      ctx.lineTo(cx, cy - 4);
      ctx.lineTo(cx + 5, cy + 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(cx, cy - 34, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'workshop': {
      diamondPath(ctx, cx, cy, 56, 28);
      ctx.fillStyle = '#8E7350';
      ctx.fill();
      drawIsoBox(ctx, cx - 8, cy - 1, 13, 6.5, 16, '#C5A276', '#9D774B', '#73532F', 'rgba(50,34,16,0.36)');
      ctx.strokeStyle = '#533519';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy + 5);
      ctx.lineTo(cx + 18, cy - 12);
      ctx.stroke();
      ctx.fillStyle = '#B8BDC6';
      ctx.beginPath();
      ctx.arc(cx + 18, cy - 12, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3F2A18';
      ctx.beginPath();
      ctx.arc(cx + 8, cy + 6, 3.8, 0, Math.PI * 2);
      ctx.arc(cx + 17, cy + 2, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  if (hp < maxHp) {
    drawHealthBar(ctx, cx, cy - (type === 'watchtower' || type === 'bastion' ? 62 : 42), 36, hp, maxHp, friendly);
  }
}

export type WorkerCarryType =
  | 'none'
  | 'wood'
  | 'stone'
  | 'iron'
  | 'apple'
  | 'wheat'
  | 'flour'
  | 'bread'
  | 'bow'
  | 'spear'
  | 'sword_armor';

/**
 * Tiny walking peasant worker carrying resources or finished weapons between workplaces and depots.
 */
export function drawPeasantSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  carrying: WorkerCarryType,
  bob: number,
): void {
  const y = cy - Math.abs(Math.sin(bob)) * 1.6;
  ctx.fillStyle = 'rgba(20, 14, 8, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 4, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tunic
  ctx.fillStyle = carrying === 'bow' || carrying === 'spear' || carrying === 'sword_armor' ? '#475569' : '#785A3A';
  ctx.fillRect(cx - 2.2, y - 7.5, 4.4, 7.2);
  // Head
  ctx.fillStyle = '#F0D0A8';
  ctx.beginPath();
  ctx.arc(cx, y - 9.8, 2.3, 0, Math.PI * 2);
  ctx.fill();
  if (carrying === 'wood') {
    ctx.fillStyle = '#6B4423';
    ctx.fillRect(cx - 5, y - 6, 10, 2.6);
  } else if (carrying === 'stone') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(cx + 1, y - 7, 4.5, 4);
  } else if (carrying === 'iron') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx + 1, y - 7, 4.5, 4);
  } else if (carrying === 'apple') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(cx + 3, y - 5.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (carrying === 'wheat') {
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(cx + 1.5, y - 9, 3.2, 6);
  } else if (carrying === 'flour') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(cx + 1, y - 7.5, 4.2, 4.6);
  } else if (carrying === 'bread') {
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(cx + 3.2, y - 5.6, 3.2, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (carrying === 'bow') {
    ctx.strokeStyle = '#F5A623';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + 3.2, y - 6, 3.2, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (carrying === 'spear') {
    ctx.strokeStyle = '#E5D3B3';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 3, y - 1);
    ctx.lineTo(cx + 3, y - 15);
    ctx.stroke();
  } else if (carrying === 'sword_armor') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(cx + 1.5, y - 8, 4.5, 5);
  }
}

export function drawUnitSprite(
  ctx: CanvasRenderingContext2D,
  type: UnitType,
  cx: number,
  cy: number,
  primaryHex: string,
  secondaryHex: string,
  bob: number,
  hitFlash: number,
  attackAnim: number,
  hp: number,
  maxHp: number,
  friendly: boolean,
  selected: boolean,
  elevationPx = 0,
): void {
  const by = cy - elevationPx;

  if (selected) {
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, by + 1, type === 'catapult' ? 17 : 10, type === 'catapult' ? 8 : 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(20, 14, 8, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, by + 1.5, type === 'catapult' ? 14 : type === 'knight' ? 9 : 6.5, type === 'catapult' ? 6 : 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = Math.abs(Math.sin(bob)) * 2.1;
  const y = by - bounce;
  const bodyColor = hitFlash > 0 ? '#FFFFFF' : primaryHex;

  // Render sprite Stronghold Crusader asli jika sudah termuat!
  const shSprite = shUnitSprites[type];
  if (shSprite && shSprite.naturalWidth > 0) {
    // Ring warna tim tipis di kaki supaya kawan vs musuh jelas terbaca
    ctx.strokeStyle = friendly ? 'rgba(74, 222, 128, 0.72)' : 'rgba(248, 113, 113, 0.78)';
    ctx.lineWidth = type === 'lord' ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      by + 1,
      type === 'catapult' || type === 'ram' ? 17 : type === 'lord' ? 10 : 7.5,
      type === 'catapult' || type === 'ram' ? 7.5 : 3.8,
      0, 0, Math.PI * 2,
    );
    ctx.stroke();

    // Target tinggi sprite sesuai jenis unit
    const targetH =
      type === 'catapult' || type === 'ram' ? 52 :
      type === 'knight' ? 42 :
      type === 'lord' ? 40 : 32;
    const sc = targetH / shSprite.naturalHeight;
    const dw = shSprite.naturalWidth * sc;
    const dh = targetH;
    const lungeX = attackAnim > 0 ? Math.sin(attackAnim * Math.PI) * 3 : 0;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (hitFlash > 0) ctx.filter = 'brightness(2.2) contrast(1.2)';
    else if (type === 'lord') ctx.filter = 'drop-shadow(0 0 3px rgba(255,212,72,0.85))';
    ctx.drawImage(shSprite, cx - dw / 2 + lungeX, y - dh + 3, dw, dh);
    ctx.restore();

    if (hp < maxHp) {
      drawHealthBar(ctx, cx, y - dh - 4, type === 'catapult' || type === 'ram' ? 28 : 18, hp, maxHp, friendly);
    }
    return;
  }

  if (type === 'catapult') {
    drawIsoBox(ctx, cx, y - 2, 13, 6.5, 5.5, '#A27543', '#7A5229', '#593A1B');
    const armLift = attackAnim > 0 ? 11 : 4;
    ctx.strokeStyle = '#4E3115';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx - 5, y - 5);
    ctx.lineTo(cx + 8, y - 14 - armLift);
    ctx.stroke();
    ctx.fillStyle = '#CBD0D8';
    ctx.beginPath();
    ctx.arc(cx + 8, y - 14 - armLift, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = primaryHex;
    ctx.fillRect(cx - 7, y - 10, 5, 3.5);
  } else if (type === 'ram') {
    // Armored wooden Battering Ram canopy on iron wheels with bronze ram head
    drawIsoBox(ctx, cx, y - 2, 14, 7, 10, '#8C5B32', '#6B4423', '#4A2F17', 'rgba(30,20,10,0.45)');
    // Peaked timber roof
    ctx.fillStyle = '#A87442';
    ctx.beginPath();
    ctx.moveTo(cx - 15, y - 12);
    ctx.lineTo(cx, y - 21);
    ctx.lineTo(cx + 15, y - 12);
    ctx.lineTo(cx, y - 6);
    ctx.closePath();
    ctx.fill();
    // Faction stripe
    ctx.fillStyle = primaryHex;
    ctx.fillRect(cx - 6, y - 14, 12, 3);
    // Swinging bronze ram head!
    const thrust = attackAnim * 6;
    ctx.fillStyle = '#F5A623';
    ctx.fillRect(cx + 7 + thrust, y - 8, 9, 4.5);
    // Iron wheels
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(cx - 8, y + 1, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 8, y + 1, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'lord') {
    // Tall gilded royal hero with flowing cape & crown
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(cx - 7, y);
    ctx.lineTo(cx - 4, y - 16);
    ctx.lineTo(cx + 4, y - 16);
    ctx.lineTo(cx + 7, y);
    ctx.closePath();
    ctx.fill();
    // Armor chest
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(cx - 4.2, y - 15, 8.4, 9.5);
    // Head + Crown
    ctx.fillStyle = '#F2D0A8';
    ctx.beginPath();
    ctx.arc(cx, y - 19, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F5A623';
    ctx.fillRect(cx - 3.6, y - 23.5, 7.2, 3.2);
    // Greatsword
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + 5, y - 9);
    ctx.lineTo(cx + 12, y - 22 + attackAnim * 7);
    ctx.stroke();
  } else if (type === 'knight') {
    // Heavily armored knight with heater shield & broadsword
    ctx.fillStyle = bodyColor;
    ctx.fillRect(cx - 5.2, y - 13, 10.4, 11);
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(cx, y - 16, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(cx - 7.5, y - 11.5, 4.4, 8.2);
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 5.5, y - 9);
    ctx.lineTo(cx + 11.5, y - 18 + attackAnim * 7);
    ctx.stroke();
  } else if (type === 'assassin') {
    // Dark hooded wall-scaling assassin
    ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#1F2937';
    ctx.beginPath();
    ctx.moveTo(cx - 5, y);
    ctx.lineTo(cx - 3, y - 13);
    ctx.lineTo(cx, y - 17);
    ctx.lineTo(cx + 3, y - 13);
    ctx.lineTo(cx + 5, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = primaryHex;
    ctx.fillRect(cx - 3.5, y - 8, 7, 2);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + 3.5, y - 7);
    ctx.lineTo(cx + 9.5, y - 11 + attackAnim * 5);
    ctx.stroke();
  } else {
    // Standard humanoid soldiers (archer, spearman, swordsman, desert_bowman, raider, fire_thrower)
    ctx.fillStyle = bodyColor;
    ctx.fillRect(cx - 3.8, y - 11.5, 7.6, 9.6);
    ctx.fillStyle = '#F1D4AE';
    ctx.beginPath();
    ctx.arc(cx, y - 14.2, 3.0, 0, Math.PI * 2);
    ctx.fill();

    if (type === 'desert_bowman' || type === 'raider' || type === 'fire_thrower') {
      // Desert headscarf / turban
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(cx - 3.4, y - 17.5, 6.8, 3);
    } else {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(cx, y - 15.2, 3.1, Math.PI, 0);
      ctx.fill();
    }

    if (type === 'archer' || type === 'desert_bowman') {
      ctx.strokeStyle = type === 'desert_bowman' ? '#F59E0B' : '#8C5B32';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx + 4, y - 8.5, 5, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    } else if (type === 'fire_thrower') {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(cx + 5, y - 10, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(cx + 5, y - 10.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'spearman') {
      ctx.strokeStyle = '#6B4423';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + 4, y - 2);
      ctx.lineTo(cx + 4, y - 22 + attackAnim * 5);
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(cx + 4, y - 26 + attackAnim * 5);
      ctx.lineTo(cx + 1.8, y - 21 + attackAnim * 5);
      ctx.lineTo(cx + 6.2, y - 21 + attackAnim * 5);
      ctx.closePath();
      ctx.fill();
    } else {
      // Swordsman / Raider
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(cx - 6.2, y - 10, 3.4, 6.2);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(cx + 4, y - 7.5);
      ctx.lineTo(cx + 9.5, y - 15 + attackAnim * 7);
      ctx.stroke();
    }
  }

  if (hp < maxHp) {
    drawHealthBar(ctx, cx, y - (type === 'lord' ? 28 : type === 'catapult' ? 24 : 22), type === 'lord' ? 28 : 18, hp, maxHp, friendly);
  }
}
