import {
  TILE_H,
  TILE_W,
  type BuildingType,
  type MapDefinition,
  type Resources,
  type UnitType,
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

function diamondPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w = TILE_W, h = TILE_H): void {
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

  // Left sunlit-side face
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
  ctx.strokeStyle = 'rgba(72, 50, 26, 0.22)';
  ctx.lineWidth = 0.7;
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
  const wave = Math.sin(time * 4.2 + x * 0.05) * 2.2 * scale;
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
  ctx.fillRect(x - 2.2, y - 6.5, 4.4, 5.5);
  ctx.fillStyle = '#EED2AE';
  ctx.beginPath();
  ctx.arc(x, y - 8.2, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5A3A1E';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(x + 2.6, y - 5.2, 3.2, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
}

export interface IsoSpriteAtlas {
  sandTiles: HTMLCanvasElement[];
  oasisTiles: HTMLCanvasElement[];
  waterTiles: HTMLCanvasElement[];
  rockGroundTiles: HTMLCanvasElement[];
  cliffSprites: HTMLCanvasElement[];
  palmSprites: HTMLCanvasElement[];
  boulderSprites: HTMLCanvasElement[];
  dispose: () => void;
}

function rafYield(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

/**
 * Generates and caches procedural offscreen isometric textures & environment sprites.
 * Emits real progress milestones for the pre-render loading screen.
 */
export async function buildIsoSpriteAtlas(
  mapDef: MapDefinition,
  onProgress: (percent: number, label: string) => void,
): Promise<IsoSpriteAtlas> {
  onProgress(10, 'Preparing Procedural Isometric Canvas...');
  await rafYield();

  // 1. Desert Sand Tiles (6 textured variants, no harsh grid borders)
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

    // Wind-swept dune ripple strokes
    ctx.strokeStyle = 'rgba(255, 246, 224, 0.24)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const rx = 12 + rand() * 32;
      const ry = 6 + rand() * 18;
      ctx.beginPath();
      ctx.moveTo(rx - 9, ry);
      ctx.quadraticCurveTo(rx, ry - 2.5, rx + 10, ry + 1);
      ctx.stroke();
    }

    // Subtle organic pebbles & sand grain
    for (let i = 0; i < 24; i++) {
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

  onProgress(28, 'Baking Oasis Grass & Shimmering Water...');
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
    grad.addColorStop(1, '#5F8F44');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Grass tufts
    for (let i = 0; i < 16; i++) {
      const gx = 10 + rand() * (c.width - 20);
      const gy = 6 + rand() * (c.height - 12);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(176, 214, 128, 0.42)' : 'rgba(46, 84, 34, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 2, gy - 4);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 2, gy - 3.5);
      ctx.stroke();
    }
    ctx.restore();
    oasisTiles.push(c);
  }

  // 3. Shimmering Water Tiles (3 ripple frames)
  const waterTiles: HTMLCanvasElement[] = [];
  for (let f = 0; f < 3; f++) {
    const [c, ctx] = makeCanvas(TILE_W + 2, TILE_H + 2);
    const cx = c.width / 2;
    const cy = c.height / 2;

    diamondPath(ctx, cx, cy, TILE_W + 1.5, TILE_H + 1.5);
    ctx.save();
    ctx.clip();
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, '#419AB3');
    grad.addColorStop(1, '#27708C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = 'rgba(220, 248, 255, 0.38)';
    ctx.lineWidth = 1.2;
    const shift = f * 7;
    for (let i = 0; i < 3; i++) {
      const wx = ((14 + i * 16 + shift) % 48) + 8;
      const wy = 9 + i * 6.5;
      ctx.beginPath();
      ctx.moveTo(wx - 7, wy);
      ctx.quadraticCurveTo(wx, wy - 2, wx + 7, wy);
      ctx.stroke();
    }
    ctx.restore();
    waterTiles.push(c);
  }

  // 4. Rocky Desert Ground Tiles
  const rockGroundTiles: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(TILE_W + 2, TILE_H + 2);
    const cx = c.width / 2;
    const cy = c.height / 2;
    const rand = seededRand(812 + v * 61);
    diamondPath(ctx, cx, cy, TILE_W + 1.5, TILE_H + 1.5);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = v % 2 === 0 ? '#BA9770' : '#AF8B64';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 18; i++) {
      const px = rand() * c.width;
      const py = rand() * c.height;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 68, 48, 0.32)' : 'rgba(232, 212, 186, 0.28)';
      ctx.fillRect(px, py, 2 + rand() * 3, 1.5 + rand() * 1.5);
    }
    ctx.restore();
    rockGroundTiles.push(c);
  }

  onProgress(54, 'Sculpting Sandstone Cliffs, Palms & Boulders...');
  await rafYield();

  // 5. Stratified Sandstone Cliffs
  const cliffSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 2; v++) {
    const [c, ctx] = makeCanvas(TILE_W + 6, TILE_H + 46);
    const cx = c.width / 2;
    const cy = c.height - TILE_H / 2 - 2;
    const h = 34 + v * 8;
    // Contact shadow
    ctx.fillStyle = 'rgba(38, 26, 12, 0.22)';
    diamondPath(ctx, cx + 6, cy + 2, TILE_W * 0.98, TILE_H * 0.95);
    ctx.fill();

    drawIsoBox(
      ctx,
      cx,
      cy,
      TILE_W * 0.49,
      TILE_H * 0.49,
      h,
      mapDef.sandAlt,
      mapDef.cliffColor,
      '#6E4C32',
      'rgba(60, 40, 22, 0.35)',
    );
    drawBrickCourses(ctx, cx, cy, TILE_W * 0.49, TILE_H * 0.49, h, 4);
    cliffSprites.push(c);
  }

  // 6. Lush Multi-Frond Palm Trees with Shadow
  const palmSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(64, 74);
    const cx = 32;
    const cy = 60;
    const lean = (v - 1) * 5;
    const h = 34 + v * 3;

    // Ground shadow
    ctx.fillStyle = 'rgba(32, 24, 12, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 9, cy + 1, 14, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Curved textured trunk
    ctx.strokeStyle = '#6E4826';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + lean * 0.6, cy - h * 0.55, cx + lean, cy - h);
    ctx.stroke();

    ctx.strokeStyle = '#966539';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 1, cy - 1);
    ctx.quadraticCurveTo(cx + lean * 0.6 - 1, cy - h * 0.55, cx + lean - 1, cy - h);
    ctx.stroke();

    // Fronds
    const topX = cx + lean;
    const topY = cy - h;
    const fronds = [
      {dx: -18, dy: 4, col: '#2D6B36'},
      {dx: 19, dy: 3, col: '#275E2F'},
      {dx: -14, dy: -8, col: '#3E8B46'},
      {dx: 15, dy: -9, col: '#357A3D'},
      {dx: -4, dy: -14, col: '#4CA253'},
      {dx: 6, dy: -13, col: '#43944A'},
      {dx: -7, dy: 9, col: '#2E6E37'},
      {dx: 8, dy: 8, col: '#265B2D'},
    ];
    for (const f of fronds) {
      ctx.fillStyle = f.col;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + f.dx * 0.55, topY + f.dy * 0.35 - 6, topX + f.dx, topY + f.dy);
      ctx.quadraticCurveTo(topX + f.dx * 0.5, topY + f.dy * 0.55 + 2, topX, topY + 1.5);
      ctx.closePath();
      ctx.fill();
    }
    // Dates cluster accent
    ctx.fillStyle = '#B8722B';
    ctx.beginPath();
    ctx.arc(topX - 1.5, topY + 3, 2, 0, Math.PI * 2);
    ctx.arc(topX + 2, topY + 3.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    palmSprites.push(c);
  }

  // 7. Granite Stone Outcrops
  const boulderSprites: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const [c, ctx] = makeCanvas(64, 48);
    const cx = 32;
    const cy = 34;

    ctx.fillStyle = 'rgba(30, 22, 12, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 2, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main faceted rock
    ctx.fillStyle = '#8F9299';
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy + 1);
    ctx.lineTo(cx - 10, cy - 14 - v * 2);
    ctx.lineTo(cx + 2, cy - 18 - v);
    ctx.lineTo(cx + 15, cy - 8);
    ctx.lineTo(cx + 12, cy + 4);
    ctx.closePath();
    ctx.fill();

    // Highlight face
    ctx.fillStyle = '#B6B9BF';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 14 - v * 2);
    ctx.lineTo(cx + 2, cy - 18 - v);
    ctx.lineTo(cx + 4, cy - 4);
    ctx.lineTo(cx - 15, cy + 1);
    ctx.closePath();
    ctx.fill();

    // Shaded side
    ctx.fillStyle = '#62666E';
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 18 - v);
    ctx.lineTo(cx + 15, cy - 8);
    ctx.lineTo(cx + 12, cy + 4);
    ctx.lineTo(cx + 4, cy - 4);
    ctx.closePath();
    ctx.fill();
    boulderSprites.push(c);
  }

  onProgress(82, 'Caching Architectural Sprites & Shadows...');
  await rafYield();

  return {
    sandTiles,
    oasisTiles,
    waterTiles,
    rockGroundTiles,
    cliffSprites,
    palmSprites,
    boulderSprites,
    dispose: () => {
      const clearAll = (arr: HTMLCanvasElement[]) => {
        arr.forEach((c) => {
          c.width = 0;
          c.height = 0;
        });
      };
      clearAll(sandTiles);
      clearAll(oasisTiles);
      clearAll(waterTiles);
      clearAll(rockGroundTiles);
      clearAll(cliffSprites);
      clearAll(palmSprites);
      clearAll(boulderSprites);
    },
  };
}

/**
 * Draws the multi-tiered Lord's Keep sandstone fortress.
 */
export function drawKeepSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  factionColor: string,
  bannerColor: string,
  time: number,
  hpRatio: number,
): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(28, 18, 8, 0.28)';
  diamondPath(ctx, cx + 10, cy + 5, 118, 58);
  ctx.fill();

  // Main bastion plinth
  drawIsoBox(ctx, cx, cy, 48, 24, 30, '#EFE0BE', '#D6BE8E', '#AE9363', 'rgba(62,42,20,0.38)');
  drawBrickCourses(ctx, cx, cy, 48, 24, 30, 4);

  // Faction trim stripe
  drawIsoBox(ctx, cx, cy - 23, 49, 24.5, 4.5, factionColor, factionColor, '#1D293B');

  // Arched Gate doorway on front-right / front-left
  ctx.fillStyle = '#3D2614';
  ctx.beginPath();
  ctx.moveTo(cx + 10, cy + 19);
  ctx.lineTo(cx + 10, cy + 6);
  ctx.quadraticCurveTo(cx + 18, cy - 1, cx + 26, cy + 3);
  ctx.lineTo(cx + 26, cy + 11);
  ctx.closePath();
  ctx.fill();

  // 4 Corner Turrets
  const turrets = [
    {ox: 0, oy: -22, h: 46},
    {ox: -38, oy: -2, h: 44},
    {ox: 38, oy: -2, h: 44},
    {ox: 0, oy: 18, h: 40},
  ];
  for (const t of turrets) {
    drawIsoBox(
      ctx,
      cx + t.ox,
      cy + t.oy,
      13,
      6.5,
      t.h,
      '#F3E6C9',
      '#DCC597',
      '#B09464',
      'rgba(62,42,20,0.36)',
    );
    drawIsoBox(ctx, cx + t.ox, cy + t.oy - t.h, 14.5, 7.2, 4, '#F5E9CE', '#CEB382', '#9D8252');
  }

  // Grand Central Citadel
  drawIsoBox(ctx, cx, cy - 10, 22, 11, 66, '#F5E9CF', '#DEC89C', '#B49868', 'rgba(58,38,18,0.4)');
  drawBrickCourses(ctx, cx, cy - 10, 22, 11, 66, 6);
  // Windows
  ctx.fillStyle = '#1E2C42';
  ctx.fillRect(cx - 10, cy - 52, 4, 8);
  ctx.fillRect(cx + 6, cy - 52, 4, 8);
  ctx.fillRect(cx - 10, cy - 36, 4, 7);
  ctx.fillRect(cx + 6, cy - 36, 4, 7);

  // Citadel battlements + banner
  drawIsoBox(ctx, cx, cy - 76, 24, 12, 4, '#F8EDD6', factionColor, '#1D293B');
  drawBanner(ctx, cx, cy - 80, bannerColor, time, 1.35);

  // Subtle damage smoke when under half HP
  if (hpRatio < 0.6) {
    const s = Math.sin(time * 3) * 4;
    ctx.fillStyle = 'rgba(65, 60, 58, 0.34)';
    ctx.beginPath();
    ctx.arc(cx - 12 + s, cy - 72 - ((time * 16) % 24), 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

export interface WallNeighbors {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
}

/**
 * Draws detailed isometric Stronghold-style buildings.
 */
export function drawBuildingSprite(
  ctx: CanvasRenderingContext2D,
  type: BuildingType,
  cx: number,
  cy: number,
  factionColor: string,
  bannerColor: string,
  time: number,
  neighbors: WallNeighbors,
  resources: Resources,
  animScale = 1,
): void {
  ctx.save();
  if (animScale !== 1) {
    ctx.translate(cx, cy);
    ctx.scale(animScale, animScale);
    ctx.translate(-cx, -cy);
  }

  // Soft contact shadow
  ctx.fillStyle = 'rgba(30, 20, 10, 0.22)';
  diamondPath(ctx, cx + 5, cy + 3, TILE_W * 0.9, TILE_H * 0.9);
  ctx.fill();

  switch (type) {
    case 'wall': {
      // Auto-connecting masonry core + extended shoulders toward neighboring walls/gates/towers
      const h = 26;
      drawIsoBox(ctx, cx, cy, 20, 10, h, '#EFE0BF', '#D4BB8B', '#A98E60', 'rgba(60,40,20,0.34)');
      if (neighbors.n) drawIsoBox(ctx, cx - 10, cy - 5, 13, 6.5, h, '#EFE0BF', '#D4BB8B', '#A98E60');
      if (neighbors.s) drawIsoBox(ctx, cx + 10, cy + 5, 13, 6.5, h, '#EFE0BF', '#D4BB8B', '#A98E60');
      if (neighbors.e) drawIsoBox(ctx, cx + 10, cy - 5, 13, 6.5, h, '#EFE0BF', '#D4BB8B', '#A98E60');
      if (neighbors.w) drawIsoBox(ctx, cx - 10, cy + 5, 13, 6.5, h, '#EFE0BF', '#D4BB8B', '#A98E60');
      drawBrickCourses(ctx, cx, cy, 20, 10, h, 3);
      // Crenellations
      ctx.fillStyle = '#F6EBCE';
      ctx.fillRect(cx - 14, cy - h - 5, 6, 5);
      ctx.fillRect(cx - 3, cy - h - 9, 6, 5);
      ctx.fillRect(cx + 8, cy - h - 5, 6, 5);
      break;
    }

    case 'gatehouse': {
      const h = 36;
      drawIsoBox(ctx, cx, cy, 26, 13, h, '#EEDEC0', '#D2B988', '#A58858', 'rgba(55,36,16,0.4)');
      drawBrickCourses(ctx, cx, cy, 26, 13, h, 4);
      // Twin mini parapet caps
      drawIsoBox(ctx, cx - 15, cy - 3, 9, 4.5, h + 6, '#F4E7CA', '#CAAE7E', '#9B8052');
      drawIsoBox(ctx, cx + 15, cy + 3, 9, 4.5, h + 6, '#F4E7CA', '#CAAE7E', '#9B8052');
      // Dark arched timber door
      ctx.fillStyle = '#402814';
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 12);
      ctx.lineTo(cx - 7, cy - 4);
      ctx.quadraticCurveTo(cx, cy - 12, cx + 7, cy - 4);
      ctx.lineTo(cx + 7, cy + 12);
      ctx.closePath();
      ctx.fill();
      // Portcullis iron lines
      ctx.strokeStyle = 'rgba(180, 190, 205, 0.45)';
      ctx.lineWidth = 1;
      for (const ox of [-3, 0, 3]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox, cy - 7);
        ctx.lineTo(cx + ox, cy + 11);
        ctx.stroke();
      }
      drawBanner(ctx, cx, cy - h - 2, bannerColor, time, 0.8);
      break;
    }

    case 'watchtower': {
      const h = 48;
      drawIsoBox(ctx, cx, cy, 18, 9, h, '#F2E4C6', '#D7BF90', '#AD9262', 'rgba(55,38,18,0.38)');
      drawBrickCourses(ctx, cx, cy, 18, 9, h, 5);
      // Overhanging battlement deck
      drawIsoBox(ctx, cx, cy - h, 22, 11, 5, '#F6EAD0', factionColor, '#1E293B');
      // Stationed Archer visibly standing on top!
      drawMiniArcherOnTop(ctx, cx, cy - h - 6, factionColor);
      drawBanner(ctx, cx - 12, cy - h - 5, bannerColor, time, 0.72);
      break;
    }

    case 'bastion': {
      const h = 58;
      drawIsoBox(ctx, cx, cy, 27, 13.5, h, '#F3E5C8', '#D9C090', '#A78B5C', 'rgba(55,38,18,0.42)');
      drawBrickCourses(ctx, cx, cy, 27, 13.5, h, 6);
      drawIsoBox(ctx, cx, cy - 22, 28, 14, 4, factionColor, factionColor, '#1A2438');
      // Wide crenellated crown
      drawIsoBox(ctx, cx, cy - h, 30, 15, 6, '#F7EBD2', '#CBB180', '#9D8252');
      // Twin stationed archers on battlements
      drawMiniArcherOnTop(ctx, cx - 9, cy - h - 7, factionColor);
      drawMiniArcherOnTop(ctx, cx + 9, cy - h - 5, factionColor);
      drawBanner(ctx, cx, cy - h - 8, bannerColor, time, 0.95);
      break;
    }

    case 'stockpile': {
      // Wooden planked base yard
      drawIsoBox(ctx, cx, cy, 28, 14, 4, '#A88250', '#7D5C34', '#5F4424');
      // Dynamic visible piles scaled by actual resources!
      if (resources.wood > 15) {
        const layers = Math.min(3, Math.ceil(resources.wood / 120));
        for (let i = 0; i < layers; i++) {
          drawIsoBox(ctx, cx - 10, cy - 4 - i * 4, 8, 4, 4, '#9B6B3B', '#7A4F26', '#59381B');
        }
      }
      if (resources.stone > 15) {
        const layers = Math.min(3, Math.ceil(resources.stone / 100));
        for (let i = 0; i < layers; i++) {
          drawIsoBox(ctx, cx + 10, cy - 4 - i * 5, 8, 4, 5, '#C8CBD1', '#A2A6AE', '#787D85');
        }
      }
      if (resources.food > 15) {
        drawIsoBox(ctx, cx, cy - 4, 7, 3.5, 5, '#F0CA5A', '#CFA437', '#9F7D24');
      }
      if (resources.gold > 30) {
        drawIsoBox(ctx, cx, cy + 4, 6, 3, 4, '#FFD55C', '#E0A122', '#A87314');
      }
      break;
    }

    case 'woodcutter': {
      drawIsoBox(ctx, cx - 5, cy - 1, 16, 8, 16, '#A67242', '#8B592E', '#67401F');
      // Pitched thatch roof
      ctx.fillStyle = '#B89A58';
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy - 14);
      ctx.lineTo(cx - 5, cy - 31);
      ctx.lineTo(cx + 14, cy - 14);
      ctx.lineTo(cx - 5, cy - 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#92753D';
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy - 31);
      ctx.lineTo(cx + 14, cy - 14);
      ctx.lineTo(cx - 5, cy - 7);
      ctx.closePath();
      ctx.fill();
      // Stacked timber logs
      ctx.fillStyle = '#704926';
      ctx.fillRect(cx + 8, cy - 2, 13, 4);
      ctx.fillRect(cx + 10, cy - 6, 11, 4);
      break;
    }

    case 'quarry': {
      drawIsoBox(ctx, cx, cy, 24, 12, 5, '#8A8D94', '#6E7178', '#52555C');
      drawIsoBox(ctx, cx - 7, cy - 4, 10, 5, 11, '#CBCED4', '#A2A6AE', '#7A7E86');
      drawIsoBox(ctx, cx + 6, cy - 2, 8, 4, 7, '#B8BCC4', '#92969E', '#6C7078');
      // Timber crane
      ctx.strokeStyle = '#5B3A1E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 13, cy - 4);
      ctx.lineTo(cx + 13, cy - 34);
      ctx.lineTo(cx - 5, cy - 30);
      ctx.stroke();
      ctx.strokeStyle = '#D4C3A3';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy - 30);
      ctx.lineTo(cx - 3, cy - 17);
      ctx.stroke();
      break;
    }

    case 'farm': {
      // Rich plowed soil diamond
      diamondPath(ctx, cx, cy, TILE_W * 0.94, TILE_H * 0.94);
      ctx.fillStyle = '#735334';
      ctx.fill();
      const sway = Math.sin(time * 2.8 + cx * 0.08) * 1.8;
      // Golden swaying wheat rows
      for (let r = -2; r <= 2; r++) {
        for (let i = -2; i <= 2; i++) {
          const px = cx + (i - r) * 7.5;
          const py = cy + (i + r) * 3.8;
          ctx.strokeStyle = (i + r) % 2 === 0 ? '#E8BE48' : '#CFA232';
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(px, py + 1);
          ctx.lineTo(px + sway, py - 8);
          ctx.stroke();
        }
      }
      break;
    }

    case 'windmill': {
      // Tapered stone tower
      ctx.fillStyle = '#DEC79A';
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 5);
      ctx.lineTo(cx - 8, cy - 36);
      ctx.lineTo(cx + 8, cy - 36);
      ctx.lineTo(cx + 14, cy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#B59B6C';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 5);
      ctx.lineTo(cx, cy - 36);
      ctx.lineTo(cx + 8, cy - 36);
      ctx.lineTo(cx + 14, cy + 5);
      ctx.closePath();
      ctx.fill();
      // Domed cap
      ctx.fillStyle = '#8F5932';
      ctx.beginPath();
      ctx.arc(cx, cy - 36, 9, Math.PI, 0);
      ctx.fill();
      // Animated rotating wooden sails!
      ctx.save();
      ctx.translate(cx - 1, cy - 30);
      ctx.rotate(time * 1.45);
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#5C3A1E';
        ctx.fillRect(-1.4, -24, 2.8, 24);
        ctx.fillStyle = 'rgba(248, 236, 206, 0.92)';
        ctx.fillRect(1.2, -23, 6.2, 17);
      }
      ctx.fillStyle = '#3B2512';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'bakery': {
      drawIsoBox(ctx, cx, cy, 20, 10, 16, '#E4BA8B', '#CA9660', '#9E6E3E', 'rgba(65,40,20,0.32)');
      // Clay dome oven
      ctx.fillStyle = '#BD5B38';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 17, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Warm oven doorway glow
      ctx.fillStyle = '#F5A623';
      ctx.beginPath();
      ctx.arc(cx - 4, cy + 2, 4.2, Math.PI, 0);
      ctx.fill();
      // Subtle rising chimney smoke puffs
      for (let i = 0; i < 2; i++) {
        const cycle = (time * 0.7 + i * 0.5) % 1;
        ctx.fillStyle = `rgba(240, 235, 224, ${(1 - cycle) * 0.45})`;
        ctx.beginPath();
        ctx.arc(cx + 8 + cycle * 6, cy - 28 - cycle * 18, 3 + cycle * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'hovel': {
      drawIsoBox(ctx, cx, cy, 18, 9, 15, '#F0DFBE', '#D7C094', '#B09668', 'rgba(62,42,20,0.32)');
      // Slanted mud-brick parapet awning
      drawIsoBox(ctx, cx, cy - 15, 19.5, 9.8, 3, '#C78F5A', '#9E6C3E', '#7E542E');
      ctx.fillStyle = '#4B321C';
      ctx.fillRect(cx - 9, cy - 1, 5, 9);
      ctx.fillStyle = '#1E2C42';
      ctx.fillRect(cx + 6, cy - 7, 4, 4);
      break;
    }

    case 'sanctuary': {
      // Iconic Golden Dome Sanctuary!
      drawIsoBox(ctx, cx, cy, 25, 12.5, 16, '#F4E8CD', '#E0CEAA', '#BA9F70', 'rgba(60,42,20,0.32)');
      // Arched colonnade accents
      ctx.fillStyle = '#1E2D45';
      ctx.fillRect(cx - 12, cy - 5, 4, 9);
      ctx.fillRect(cx + 8, cy - 5, 4, 9);
      // Shimmering Golden Dome
      const domeGrad = ctx.createRadialGradient(cx - 5, cy - 30, 2, cx, cy - 22, 18);
      domeGrad.addColorStop(0, '#FFE484');
      domeGrad.addColorStop(0.55, '#F5A623');
      domeGrad.addColorStop(1, '#B36E0A');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(cx, cy - 18, 15, Math.PI, 0);
      ctx.lineTo(cx + 15, cy - 16);
      ctx.quadraticCurveTo(cx, cy - 10, cx - 15, cy - 16);
      ctx.closePath();
      ctx.fill();
      // Spire finial
      ctx.strokeStyle = '#FFD55C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 33);
      ctx.lineTo(cx, cy - 42);
      ctx.stroke();
      ctx.fillStyle = '#FFE484';
      ctx.beginPath();
      ctx.arc(cx, cy - 43, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'barracks': {
      drawIsoBox(ctx, cx, cy, 25, 12.5, 22, '#EEDEC0', '#CFC0A0', '#A49270', 'rgba(55,36,18,0.38)');
      drawBrickCourses(ctx, cx, cy, 25, 12.5, 22, 3);
      drawIsoBox(ctx, cx, cy - 22, 26, 13, 4.5, factionColor, factionColor, '#1D293B');
      ctx.fillStyle = '#402814';
      ctx.fillRect(cx - 6, cy - 2, 12, 12);
      drawBanner(ctx, cx - 16, cy - 22, bannerColor, time, 0.85);
      drawBanner(ctx, cx + 16, cy - 14, bannerColor, time, 0.85);
      break;
    }

    case 'workshop': {
      drawIsoBox(ctx, cx, cy, 26, 13, 6, '#9B754B', '#765633', '#584024');
      // Open timber frame + roof canopy
      ctx.strokeStyle = '#4E331B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - 2);
      ctx.lineTo(cx - 18, cy - 26);
      ctx.moveTo(cx + 18, cy - 2);
      ctx.lineTo(cx + 18, cy - 26);
      ctx.stroke();
      drawIsoBox(ctx, cx, cy - 24, 24, 12, 4, '#C49A62', '#9A7242', '#75532E');
      // Mini catapult silhouette inside
      ctx.strokeStyle = '#5C3B1F';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 5);
      ctx.lineTo(cx + 10, cy - 15);
      ctx.stroke();
      ctx.fillStyle = '#B8BDC4';
      ctx.beginPath();
      ctx.arc(cx + 10, cy - 15, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

/**
 * Crisp, readable 2D isometric unit sprites (60 FPS for 100+ units).
 */
export function drawUnitSprite(
  ctx: CanvasRenderingContext2D,
  type: UnitType,
  x: number,
  y: number,
  factionColor: string,
  bob: number,
  attackProgress: number,
  hitFlash: boolean,
  hpRatio: number,
  facingRight: boolean,
): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(28, 18, 8, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 2, type === 'catapult' ? 14 : 6.5, type === 'catapult' ? 6 : 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const dir = facingRight ? 1 : -1;

  if (type === 'catapult') {
    // Wheeled wooden siege engine
    ctx.fillStyle = '#5C3A1E';
    ctx.fillRect(x - 12, y - 9 - bob * 0.4, 24, 7);
    ctx.fillStyle = '#3B2412';
    ctx.beginPath();
    ctx.arc(x - 8, y - 1, 4.2, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 1, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Faction trim banner
    ctx.fillStyle = hitFlash ? '#FFFFFF' : factionColor;
    ctx.fillRect(x - 10, y - 12 - bob * 0.4, 20, 3.5);
    // Throwing arm animation
    const armAngle = -0.65 - Math.sin(attackProgress * Math.PI) * 1.1;
    ctx.save();
    ctx.translate(x, y - 9);
    ctx.rotate(dir * armAngle);
    ctx.strokeStyle = '#8C5E35';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -17);
    ctx.stroke();
    ctx.fillStyle = '#B8BDC4';
    ctx.beginPath();
    ctx.arc(0, -18, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    const bodyY = y - 10 - bob;
    // Legs
    ctx.strokeStyle = '#2B241E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 4);
    ctx.lineTo(x - 2, y);
    ctx.moveTo(x + 2, y - 4);
    ctx.lineTo(x + 2, y);
    ctx.stroke();

    // Tunic / Armor
    ctx.fillStyle = hitFlash ? '#FFFFFF' : factionColor;
    ctx.fillRect(x - 4.2, bodyY, 8.4, 8.5);

    // Head / Helm
    ctx.fillStyle = type === 'pikeman' ? '#B9C0CA' : '#EED1AE';
    ctx.beginPath();
    ctx.arc(x, bodyY - 2.8, 3.3, 0, Math.PI * 2);
    ctx.fill();

    if (type === 'swordsman') {
      // Round shield
      ctx.fillStyle = '#C9A255';
      ctx.beginPath();
      ctx.arc(x - dir * 4.5, bodyY + 4, 3.3, 0, Math.PI * 2);
      ctx.fill();
      // Flashing steel blade
      const swing = Math.sin(attackProgress * Math.PI) * 6;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + dir * 4, bodyY + 4);
      ctx.lineTo(x + dir * (10 + swing), bodyY - 3);
      ctx.stroke();
    } else if (type === 'archer') {
      // Curved desert bow
      ctx.strokeStyle = '#7A4F26';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x + dir * 4.5, bodyY + 3, 5.2, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
    } else {
      // Pikeman long spear
      const thrust = Math.sin(attackProgress * Math.PI) * 5;
      ctx.strokeStyle = '#6E4826';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(x - dir * 4, bodyY + 5);
      ctx.lineTo(x + dir * (14 + thrust), bodyY - 7);
      ctx.stroke();
      ctx.fillStyle = '#DCE3EC';
      ctx.beginPath();
      ctx.arc(x + dir * (15 + thrust), bodyY - 8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crisp HP bar only when damaged
  if (hpRatio < 0.99) {
    const bw = type === 'catapult' ? 24 : 13;
    const by = type === 'catapult' ? y - 28 : y - 20 - bob;
    ctx.fillStyle = 'rgba(12, 18, 28, 0.85)';
    ctx.fillRect(x - bw / 2, by, bw, 3);
    ctx.fillStyle = hpRatio > 0.45 ? '#34D399' : '#F87171';
    ctx.fillRect(x - bw / 2 + 0.5, by + 0.5, (bw - 1) * Math.max(0.05, hpRatio), 2);
  }
}
