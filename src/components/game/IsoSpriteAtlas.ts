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
  ctx.strokeStyle = 'rgba(72, 50, 26, 0.2)';
  ctx.lineWidth = 0.65;
  for (let i = 1; i < rows; i++) {
    const t = i / rows;
    const y = cy - height * (1 - t);
    ctx.beginPath();
    ctx.moveTo(cx - rx, y);
    ctx.lineTo(cx, y + ry);
    ctx.lineTo(cx + rx, y);
    ctx.stroke();
  }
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
  cliffSprites: HTMLCanvasElement[];
  palmSprites: HTMLCanvasElement[];
  boulderSprites: HTMLCanvasElement[];
  ironSprites: HTMLCanvasElement[];
  dispose: () => void;
}

function rafYield(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

/**
 * Generates and caches procedural offscreen isometric terrain & prop sprites.
 * Emits real progress milestones for the pre-render loading screen.
 */
export async function buildIsoSpriteAtlas(
  mapDef: MapDefinition,
  onProgress: (percent: number, label: string) => void,
): Promise<IsoSpriteAtlas> {
  onProgress(12, 'Baking Desert Sand & Salt Basin Textures...');
  await rafYield();

  // 1. Desert Sand Tiles (6 organic variants, no grid lines)
  const sandTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 6; v++) {
    const [c, ctx] = makeCanvas(TILE_W + 2, TILE_H + 2);
    const cx = c.width / 2;
    const cy = c.height / 2;
    const rand = seededRand(101 + v * 97 + mapDef.id.charCodeAt(0) * 13);

    diamondPath(ctx, cx, cy, TILE_W + 1.5, TILE_H + 1.5);
    ctx.save();
    ctx.clip();

    const grad = ctx.createLinearGradient(cx - 24, cy - 14, cx + 24, cy + 14);
    grad.addColorStop(0, v % 2 === 0 ? mapDef.sandBase : mapDef.sandAlt);
    grad.addColorStop(1, v % 2 === 0 ? mapDef.sandAlt : mapDef.sandBase);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = 'rgba(255, 246, 224, 0.24)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const rx = 12 + rand() * 32;
      const ry = 6 + rand() * 18;
      ctx.beginPath();
      ctx.moveTo(rx - 9, ry);
      ctx.quadraticCurveTo(rx, ry - 2.4, rx + 10, ry + 1);
      ctx.stroke();
    }

    for (let i = 0; i < 20; i++) {
      const px = rand() * c.width;
      const py = rand() * c.height;
      const r = 0.6 + rand() * 1.1;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(138, 102, 54, 0.2)' : 'rgba(255, 249, 232, 0.24)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    sandTiles.push(c);
  }

  // 1b. Salt Flat Tiles (3 pale shimmering crystalline variants)
  const saltTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(TILE_W + 2, TILE_H + 2);
    const cx = c.width / 2;
    const cy = c.height / 2;
    const rand = seededRand(250 + v * 61);
    diamondPath(ctx, cx, cy, TILE_W + 1.5, TILE_H + 1.5);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = v % 2 === 0 ? '#EAE2CE' : '#DFD6BE';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 6; i++) {
      const px = 10 + rand() * 44;
      const py = 6 + rand() * 20;
      ctx.beginPath();
      ctx.moveTo(px - 6, py);
      ctx.lineTo(px + 6, py + (rand() - 0.5) * 4);
      ctx.stroke();
    }
    ctx.restore();
    saltTiles.push(c);
  }

  onProgress(32, 'Baking Oasis Grass & Shimmering Water...');
  await rafYield();

  // 2. Lush Oasis Grass Tiles
  const oasisTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 4; v++) {
    const [c, ctx] = makeCanvas(TILE_W + 2, TILE_H + 2);
    const cx = c.width / 2;
    const cy = c.height / 2;
    const rand = seededRand(404 + v * 53);

    diamondPath(ctx, cx, cy, TILE_W + 1.5, TILE_H + 1.5);
    ctx.save();
    ctx.clip();
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, v % 2 === 0 ? '#79A858' : '#6FA050');
    grad.addColorStop(1, '#5D8E42');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    for (let i = 0; i < 20; i++) {
      const gx = rand() * c.width;
      const gy = rand() * c.height;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(155, 206, 108, 0.42)' : 'rgba(56, 98, 42, 0.35)';
      ctx.fillRect(gx, gy, 1.5, 3);
    }
    ctx.restore();
    oasisTiles.push(c);
  }

  // 3. Water Tiles (3 animated shimmer frames)
  const waterTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(TILE_W + 2, TILE_H + 2);
    const cx = c.width / 2;
    const cy = c.height / 2;

    diamondPath(ctx, cx, cy, TILE_W + 1.5, TILE_H + 1.5);
    ctx.save();
    ctx.clip();
    const grad = ctx.createLinearGradient(cx - 28, cy - 12, cx + 28, cy + 16);
    grad.addColorStop(0, '#3C9DC2');
    grad.addColorStop(0.55, '#2A7FA3');
    grad.addColorStop(1, '#236988');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = 'rgba(220, 248, 255, 0.45)';
    ctx.lineWidth = 1.4;
    const shift = v * 7 - 7;
    ctx.beginPath();
    ctx.moveTo(cx - 16 + shift, cy - 3);
    ctx.quadraticCurveTo(cx - 6 + shift, cy - 6, cx + 4 + shift, cy - 3);
    ctx.moveTo(cx - 4 - shift * 0.6, cy + 5);
    ctx.quadraticCurveTo(cx + 6 - shift * 0.6, cy + 2, cx + 15 - shift * 0.6, cy + 5);
    ctx.stroke();
    ctx.restore();
    waterTiles.push(c);
  }

  // 4. Rocky Ground Tiles
  const rockGroundTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(TILE_W + 2, TILE_H + 2);
    const cx = c.width / 2;
    const cy = c.height / 2;
    const rand = seededRand(700 + v * 31);

    diamondPath(ctx, cx, cy, TILE_W + 1.5, TILE_H + 1.5);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = v % 2 === 0 ? '#B79C79' : '#AB8F6D';
    ctx.fillRect(0, 0, c.width, c.height);

    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(92,70,48,0.28)' : 'rgba(230,214,190,0.22)';
      ctx.beginPath();
      ctx.ellipse(rand() * c.width, rand() * c.height, 2 + rand() * 3, 1 + rand() * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    rockGroundTiles.push(c);
  }

  onProgress(56, 'Sculpting Sandstone Cliffs, Palms & Iron Veins...');
  await rafYield();

  // 5. Stratified Sandstone Cliffs
  const cliffSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 2; v++) {
    const [c, ctx] = makeCanvas(76, 84);
    const cx = 38;
    const cy = 62;
    const h = v === 0 ? 36 : 42;
    ctx.fillStyle = 'rgba(28, 20, 12, 0.25)';
    diamondPath(ctx, cx + 6, cy + 3, TILE_W * 0.96, TILE_H * 0.96);
    ctx.fill();

    drawIsoBox(ctx, cx, cy, 31, 15.5, h, '#D1A97A', mapDef.cliffColor, '#7E5636', 'rgba(62,40,22,0.35)');
    drawBrickCourses(ctx, cx, cy, 31, 15.5, h, 4);
    drawIsoBox(ctx, cx + (v === 0 ? -4 : 5), cy - h + 2, 17, 9, 9, '#DCB98A', '#B58B5D', '#765031');
    cliffSprites.push(c);
  }

  // 6. Multi-frond Palm Trees
  const palmSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(64, 78);
    const cx = 32;
    const by = 60;
    const lean = (v - 1) * 5;
    const treeH = 33 + v * 3;

    ctx.fillStyle = 'rgba(30, 22, 10, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + 8, by + 2, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7C542F';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, by);
    ctx.quadraticCurveTo(cx + lean * 0.4, by - treeH * 0.55, cx + lean, by - treeH);
    ctx.stroke();

    const tx = cx + lean;
    const ty = by - treeH;
    const fronds = 7;
    for (let i = 0; i < fronds; i++) {
      const ang = (i / fronds) * Math.PI * 2 + v * 0.35;
      const len = 15 + (i % 2) * 3;
      const ex = tx + Math.cos(ang) * len;
      const ey = ty + Math.sin(ang) * (len * 0.58) + 4;
      ctx.strokeStyle = i % 2 === 0 ? '#3E7A3B' : '#519344';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(ang) * (len * 0.55), ty - 5 + Math.sin(ang) * 2, ex, ey);
      ctx.stroke();
    }
    ctx.fillStyle = '#5D3C20';
    ctx.beginPath();
    ctx.arc(tx - 2, ty + 2, 2.1, 0, Math.PI * 2);
    ctx.arc(tx + 2, ty + 2, 2.1, 0, Math.PI * 2);
    ctx.fill();
    palmSprites.push(c);
  }

  // 7. Granite Stone Outcrops
  const boulderSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(56, 48);
    const cx = 28;
    const by = 34;
    ctx.fillStyle = 'rgba(26, 20, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, by + 2, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    drawIsoBox(ctx, cx - 5, by, 10, 6, 10 + v * 2, '#BFC4CC', '#9EA4AD', '#737882', 'rgba(40,44,52,0.35)');
    drawIsoBox(ctx, cx + 6, by + 2, 9, 5, 8 + ((v + 1) % 2) * 3, '#CFD3DA', '#A8AEB8', '#787D87', 'rgba(40,44,52,0.3)');
    boulderSprites.push(c);
  }

  // 8. Iron Ore Outcrops (dark ironstone with glinting steel-blue veins)
  const ironSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(56, 48);
    const cx = 28;
    const by = 34;
    ctx.fillStyle = 'rgba(18, 22, 28, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, by + 2, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    drawIsoBox(ctx, cx - 4, by, 11, 6, 11 + v * 2, '#4A5568', '#334155', '#1E293B', 'rgba(15,23,42,0.45)');
    drawIsoBox(ctx, cx + 6, by + 2, 9, 5, 8 + (v % 2) * 3, '#64748B', '#475569', '#263344', 'rgba(15,23,42,0.45)');
    // Shimmering metallic ore glint
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(cx - 8, by - 10, 3.5, 2.2);
    ctx.fillRect(cx + 4, by - 6, 3, 2);
    ctx.fillStyle = '#BFDBFE';
    ctx.fillRect(cx - 2, by - 13, 2.5, 2);
    ironSprites.push(c);
  }

  onProgress(76, 'Preparing Castle Fortresses, Outposts & Units...');
  await rafYield();

  return {
    sandTiles,
    oasisTiles,
    waterTiles,
    rockGroundTiles,
    saltTiles,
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
  ctx.fillStyle = 'rgba(28, 18, 8, 0.34)';
  diamondPath(ctx, cx + 9, cy + 5, 114, 57);
  ctx.fill();

  drawIsoBox(ctx, cx, cy, 48, 24, 34, '#E8D3A8', '#D1B37D', '#9B7D4E', 'rgba(65,44,22,0.38)');
  drawBrickCourses(ctx, cx, cy, 48, 24, 34, 4);

  // Corner turrets
  for (const [ox, oy, h] of [
    [-34, -8, 44],
    [34, -8, 44],
    [0, -24, 46],
    [0, 12, 42],
  ] as const) {
    drawIsoBox(ctx, cx + ox, cy + oy, 11, 5.8, h, '#EFE0BF', '#D7BA87', '#9F8050', 'rgba(65,44,22,0.32)');
    ctx.fillStyle = '#F5E7C8';
    ctx.fillRect(cx + ox - 9, cy + oy - h - 5, 4, 4);
    ctx.fillRect(cx + ox + 5, cy + oy - h - 5, 4, 4);
  }

  // Central citadel tier
  drawIsoBox(ctx, cx, cy - 28, 25, 12.5, 29, '#F1E2C2', '#D8BC8B', '#A38352', 'rgba(65,44,22,0.36)');
  drawBrickCourses(ctx, cx, cy - 28, 25, 12.5, 29, 3);

  // Royal colored stripe band
  ctx.fillStyle = primaryHex;
  ctx.beginPath();
  ctx.moveTo(cx - 25, cy - 42);
  ctx.lineTo(cx, cy - 29.5);
  ctx.lineTo(cx, cy - 25.5);
  ctx.lineTo(cx - 25, cy - 38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = primaryHex;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 29.5);
  ctx.lineTo(cx + 25, cy - 42);
  ctx.lineTo(cx + 25, cy - 38);
  ctx.lineTo(cx, cy - 25.5);
  ctx.closePath();
  ctx.fill();

  // Arched gate
  ctx.fillStyle = '#3B2514';
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy + 12);
  ctx.lineTo(cx - 12, cy + 18);
  ctx.lineTo(cx - 12, cy + 4);
  ctx.quadraticCurveTo(cx - 18, cy - 2, cx - 24, cy + 2);
  ctx.closePath();
  ctx.fill();

  drawBanner(ctx, cx, cy - 64, bannerHex, time, 1.35);
  drawBanner(ctx, cx - 34, cy - 48, bannerHex, time + 0.9, 0.8);
  drawBanner(ctx, cx + 34, cy - 48, bannerHex, time + 1.8, 0.8);

  if (hp < maxHp) {
    drawHealthBar(ctx, cx, cy - 88, 66, hp, maxHp, friendly);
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
      diamondPath(ctx, cx, cy, 58, 29);
      ctx.fillStyle = '#9D774A';
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,20,0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const woodH = Math.min(14, 4 + Math.floor((stockSnapshot?.wood ?? 120) / 38));
      const stoneH = Math.min(14, 4 + Math.floor((stockSnapshot?.stone ?? 100) / 38));
      const ironH = Math.min(12, 3 + Math.floor((stockSnapshot?.iron ?? 30) / 14));
      drawIsoBox(ctx, cx - 12, cy + 2, 9, 4.5, woodH, '#B17D47', '#8B5D32', '#684220');
      drawIsoBox(ctx, cx + 10, cy - 1, 9, 4.5, stoneH, '#CBD0D8', '#A5ACB6', '#79808A');
      drawIsoBox(ctx, cx + 2, cy + 8, 8, 4, ironH, '#64748B', '#475569', '#1E293B');
      break;
    }

    case 'granary': {
      ctx.fillStyle = 'rgba(26,18,10,0.24)';
      diamondPath(ctx, cx + 4, cy + 3, 52, 26);
      ctx.fill();
      drawIsoBox(ctx, cx, cy, 20, 10, 18, '#B88452', '#97663A', '#6E4826', 'rgba(55,36,18,0.38)');
      // Raised thatched roof
      ctx.fillStyle = '#D9B97E';
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy - 18);
      ctx.lineTo(cx, cy - 33);
      ctx.lineTo(cx + 24, cy - 18);
      ctx.lineTo(cx, cy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#927245';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      // Food crates (red apples & golden bread)
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx - 9, cy - 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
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
