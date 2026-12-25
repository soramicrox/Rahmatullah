import {useEffect, useRef} from 'react';
import type {MapId} from './isoData';

export type MapSceneStyle =
  | 'oasis_fortress'
  | 'desert_stronghold'
  | 'mountain_pass'
  | 'river_valley'
  | 'great_desert'
  | 'coastal_haven'
  | 'fortress_keep'
  | 'green_plains'
  | 'arabian_city'
  | 'salt_citadel';

export interface ShowcaseMapEntry {
  index: number; // 0..9
  style: MapSceneStyle;
  name: string;
  description: string;
  engineMapId: MapId;
  defaultSize: 'Small' | 'Medium' | 'Large' | 'Huge';
}

export const SHOWCASE_MAPS: readonly ShowcaseMapEntry[] = [
  // Page 1 (3×3 grid — exact names from mockup!)
  {
    index: 0,
    style: 'oasis_fortress',
    name: 'Oasis Fortress',
    description: 'A fertile oasis in the middle of the desert. Control the water, and you will control the land.',
    engineMapId: 'twin_oasis',
    defaultSize: 'Large',
  },
  {
    index: 1,
    style: 'desert_stronghold',
    name: 'Desert Stronghold',
    description: 'Sun-baked dunes surrounding a fortified central citadel rich in stone and trade routes.',
    engineMapId: 'valley_of_kings',
    defaultSize: 'Large',
  },
  {
    index: 2,
    style: 'mountain_pass',
    name: 'Mountain Pass',
    description: 'Rugged highland cliffs funneling armies through narrow iron-rich desert ravines.',
    engineMapId: 'iron_ridge',
    defaultSize: 'Medium',
  },
  {
    index: 3,
    style: 'river_valley',
    name: 'River Valley',
    description: 'A winding river valley nourishing orchards and wheat fields between opposing keeps.',
    engineMapId: 'canyon_fortress',
    defaultSize: 'Large',
  },
  {
    index: 4,
    style: 'great_desert',
    name: 'The Great Desert',
    description: 'Endless golden sands dotted with sparse palms and fiercely contested outpost wells.',
    engineMapId: 'salt_basin',
    defaultSize: 'Huge',
  },
  {
    index: 5,
    style: 'coastal_haven',
    name: 'Coastal Haven',
    description: 'Azure shoreline fortresses overlooking crescent bays, harbors, and sandy headlands.',
    engineMapId: 'twin_oasis',
    defaultSize: 'Medium',
  },
  {
    index: 6,
    style: 'fortress_keep',
    name: 'Fortress Keep',
    description: 'A commanding plateau bastion draped in royal banners overlooking twin approach bridges.',
    engineMapId: 'canyon_fortress',
    defaultSize: 'Large',
  },
  {
    index: 7,
    style: 'green_plains',
    name: 'Green Plains',
    description: 'Rare verdant meadows fed by underground springs, ideal for rapid boom economies.',
    engineMapId: 'valley_of_kings',
    defaultSize: 'Medium',
  },
  {
    index: 8,
    style: 'arabian_city',
    name: 'The Arabian City',
    description: 'Dense golden-domed districts, stone walls, and sprawling desert bazaars under blue skies.',
    engineMapId: 'valley_of_kings',
    defaultSize: 'Large',
  },
  // Page 2 (completes 1 / 10 in Skirmish Setup!)
  {
    index: 9,
    style: 'salt_citadel',
    name: 'Great Salt Basin',
    description: 'Shimmering crystalline flats across a massive 80×80 arena built for multi-lord sieges.',
    engineMapId: 'salt_basin',
    defaultSize: 'Huge',
  },
] as const;

export function getShowcaseMapByIndex(idx: number): ShowcaseMapEntry {
  const safe = ((idx % SHOWCASE_MAPS.length) + SHOWCASE_MAPS.length) % SHOWCASE_MAPS.length;
  return SHOWCASE_MAPS[safe];
}

function drawPalm(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#5B3E1F';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-2, -10, 1, -18);
  ctx.stroke();

  ctx.fillStyle = '#2E6227';
  const fronds = [-2.5, -1.6, -0.5, 0.5, 1.7, 2.5];
  for (const ang of fronds) {
    ctx.beginPath();
    ctx.ellipse(1 + Math.cos(ang) * 7, -18 + Math.sin(ang) * 3.5, 7, 2.1, ang * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFortress(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  domeHex = '#E5B23E',
  stoneHex = '#D7BC8D',
  flagHex = '#1E3A70',
) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  // Main outer wall
  ctx.fillStyle = stoneHex;
  ctx.fillRect(-44, -22, 88, 24);
  ctx.strokeStyle = '#5E4426';
  ctx.lineWidth = 1;
  ctx.strokeRect(-44, -22, 88, 24);

  // Left & right towers
  ctx.fillStyle = '#C9AA7A';
  ctx.fillRect(-52, -32, 16, 34);
  ctx.fillRect(36, -32, 16, 34);
  ctx.fillStyle = stoneHex;
  ctx.fillRect(-20, -40, 40, 42);

  // Crenellations
  ctx.fillStyle = '#EFE0BE';
  for (let x = -44; x < 44; x += 8) ctx.fillRect(x, -26, 4.5, 4);
  for (let x = -52; x < -36; x += 5) ctx.fillRect(x, -36, 3, 4);
  for (let x = 36; x < 52; x += 5) ctx.fillRect(x, -36, 3, 4);

  // Golden Dome
  ctx.fillStyle = domeHex;
  ctx.beginPath();
  ctx.ellipse(0, -40, 14, 13, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#6E450A';
  ctx.stroke();

  // Minaret spire
  ctx.fillStyle = stoneHex;
  ctx.fillRect(22, -56, 7, 36);
  ctx.fillStyle = domeHex;
  ctx.beginPath();
  ctx.arc(25.5, -56, 4, Math.PI, 0);
  ctx.fill();

  // Gate arch & banners
  ctx.fillStyle = '#2B1D12';
  ctx.beginPath();
  ctx.arc(0, 2, 7, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = flagHex;
  ctx.fillRect(-13, -17, 5, 11);
  ctx.fillRect(8, -17, 5, 11);

  ctx.restore();
}

function paintMapScene(ctx: CanvasRenderingContext2D, w: number, h: number, style: MapSceneStyle) {
  // 1. Sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
  if (style === 'coastal_haven') {
    sky.addColorStop(0, '#2F659E');
    sky.addColorStop(0.65, '#7EB0D4');
    sky.addColorStop(1, '#E8DFCA');
  } else if (style === 'mountain_pass') {
    sky.addColorStop(0, '#466791');
    sky.addColorStop(0.7, '#95ACC4');
    sky.addColorStop(1, '#DCC8B0');
  } else if (style === 'salt_citadel') {
    sky.addColorStop(0, '#44709F');
    sky.addColorStop(0.65, '#B2C8DC');
    sky.addColorStop(1, '#F1EAD8');
  } else {
    sky.addColorStop(0, '#3C6BA3');
    sky.addColorStop(0.58, '#8FB0CF');
    sky.addColorStop(1, '#ECD4AA');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit clouds
  ctx.fillStyle = 'rgba(255, 250, 236, 0.55)';
  ctx.beginPath();
  ctx.ellipse(w * 0.24, h * 0.16, w * 0.16, h * 0.06, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.72, h * 0.13, w * 0.18, h * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Distant Mountains
  const mtnColor =
    style === 'mountain_pass'
      ? '#646F7E'
      : style === 'green_plains'
        ? '#7E907C'
        : '#9A8C7C';
  ctx.fillStyle = mtnColor;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.52);
  ctx.lineTo(w * 0.14, h * 0.28);
  ctx.lineTo(w * 0.28, h * 0.42);
  ctx.lineTo(w * 0.46, h * 0.22);
  ctx.lineTo(w * 0.64, h * 0.4);
  ctx.lineTo(w * 0.82, h * 0.24);
  ctx.lineTo(w, h * 0.44);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // 3. Ground Plane
  const ground = ctx.createLinearGradient(0, h * 0.44, 0, h);
  if (style === 'green_plains') {
    ground.addColorStop(0, '#8BA85A');
    ground.addColorStop(1, '#4C6F32');
  } else if (style === 'salt_citadel') {
    ground.addColorStop(0, '#E8DEC8');
    ground.addColorStop(1, '#C5B596');
  } else if (style === 'mountain_pass') {
    ground.addColorStop(0, '#A58E72');
    ground.addColorStop(1, '#6C543A');
  } else {
    ground.addColorStop(0, '#E3C38A');
    ground.addColorStop(1, '#B3844A');
  }
  ctx.fillStyle = ground;
  ctx.fillRect(0, h * 0.44, w, h * 0.56);

  // Subtle sand dune curves
  ctx.fillStyle = 'rgba(130, 86, 38, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.68);
  ctx.quadraticCurveTo(w * 0.35, h * 0.56, w * 0.68, h * 0.72);
  ctx.quadraticCurveTo(w * 0.86, h * 0.64, w, h * 0.76);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // 4. Water / Oasis / Coast features per map
  if (style === 'oasis_fortress' || style === 'river_valley' || style === 'coastal_haven') {
    // Verdant banks
    ctx.fillStyle = '#56853C';
    if (style === 'coastal_haven') {
      ctx.fillStyle = '#2B729D';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.58);
      ctx.quadraticCurveTo(w * 0.48, h * 0.74, w * 0.66, h * 0.54);
      ctx.lineTo(w, h * 0.56);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h);
      ctx.quadraticCurveTo(w * 0.25, h * 0.66, w * 0.56, h * 0.52);
      ctx.quadraticCurveTo(w * 0.44, h * 0.74, w * 0.36, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3388B5';
      ctx.beginPath();
      ctx.moveTo(w * 0.15, h);
      ctx.quadraticCurveTo(w * 0.28, h * 0.72, w * 0.54, h * 0.54);
      ctx.quadraticCurveTo(w * 0.4, h * 0.74, w * 0.3, h);
      ctx.closePath();
      ctx.fill();
    }
    // Water shimmer
    ctx.strokeStyle = 'rgba(235, 250, 255, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.85);
    ctx.lineTo(w * 0.31, h * 0.84);
    ctx.moveTo(w * 0.36, h * 0.68);
    ctx.lineTo(w * 0.44, h * 0.67);
    ctx.stroke();
  }

  // Green patches for oasis & arabian city
  if (style === 'green_plains' || style === 'oasis_fortress' || style === 'great_desert') {
    ctx.fillStyle = 'rgba(72, 122, 46, 0.55)';
    ctx.beginPath();
    ctx.ellipse(w * 0.2, h * 0.82, w * 0.16, h * 0.07, -0.1, 0, Math.PI * 2);
    ctx.ellipse(w * 0.78, h * 0.84, w * 0.14, h * 0.06, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Focal Fortress / City / Keep
  const fScale = Math.min(w / 180, h / 110);
  if (style === 'arabian_city') {
    drawFortress(ctx, w * 0.34, h * 0.68, fScale * 0.76, '#E8B642', '#DFC69B', '#1E3A70');
    drawFortress(ctx, w * 0.62, h * 0.64, fScale * 0.96, '#F0C04E', '#E3CA9E', '#8B1E1E');
  } else if (style === 'fortress_keep') {
    // Raised plateau cliff
    ctx.fillStyle = '#7A5B3A';
    ctx.beginPath();
    ctx.moveTo(w * 0.18, h * 0.72);
    ctx.lineTo(w * 0.28, h * 0.54);
    ctx.lineTo(w * 0.78, h * 0.54);
    ctx.lineTo(w * 0.9, h * 0.72);
    ctx.closePath();
    ctx.fill();
    drawFortress(ctx, w * 0.53, h * 0.58, fScale * 0.95, '#C9A470', '#D9BF93', '#1E3A70');
  } else if (style === 'mountain_pass') {
    drawFortress(ctx, w * 0.52, h * 0.6, fScale * 0.82, '#B69364', '#BCA88C', '#4A2B5E');
  } else if (style === 'salt_citadel') {
    drawFortress(ctx, w * 0.52, h * 0.62, fScale * 0.92, '#3B82B6', '#EFE7D4', '#0F4C6E');
  } else {
    drawFortress(ctx, w * 0.58, h * 0.61, fScale * 0.95, '#EAB740', '#DFC391', '#1E3A70');
  }

  // 6. Foreground Palms
  const pScale = fScale * 0.78;
  if (style !== 'mountain_pass' && style !== 'salt_citadel') {
    drawPalm(ctx, w * 0.16, h * 0.88, pScale);
    drawPalm(ctx, w * 0.24, h * 0.92, pScale * 0.8);
    drawPalm(ctx, w * 0.82, h * 0.89, pScale * 0.95);
    if (style === 'oasis_fortress' || style === 'river_valley' || style === 'green_plains') {
      drawPalm(ctx, w * 0.44, h * 0.91, pScale * 0.74);
    }
  }

  // Slight warm inner vignette for painted-canvas polish
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(30,18,6,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

export function MapSceneThumbnail({
  style,
  className = 'h-20 w-full',
  flickerKey,
}: {
  style: MapSceneStyle;
  className?: string;
  flickerKey?: string | number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    paintMapScene(ctx, canvas.width, canvas.height, style);
  }, [style, flickerKey]);

  return (
    <canvas
      key={flickerKey ?? style}
      ref={ref}
      width={320}
      height={180}
      className={`block object-cover ${flickerKey !== undefined ? 'sh-minimap-flicker' : ''} ${className}`}
    />
  );
}
