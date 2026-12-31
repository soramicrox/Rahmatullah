import {Color3} from '@babylonjs/core/Maths/math.color';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import type {Scene} from '@babylonjs/core/scene';

function makeRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export interface MyrenthiaMaterials {
  stoneWall: StandardMaterial;
  stoneDark: StandardMaterial;
  cobble: StandardMaterial;
  plaster: StandardMaterial;
  timber: StandardMaterial;
  timberDark: StandardMaterial;
  roofSlate: StandardMaterial;
  roofWarm: StandardMaterial;
  ground: StandardMaterial;
  road: StandardMaterial;
  water: StandardMaterial;
  bannerCloth: StandardMaterial;
  awningBlue: StandardMaterial;
  awningGold: StandardMaterial;
  awningRed: StandardMaterial;
  goldMetal: StandardMaterial;
  ironMetal: StandardMaterial;
  guardTunic: StandardMaterial;
  guardCloak: StandardMaterial;
  skin: StandardMaterial;
  citizenColors: StandardMaterial[];
  lampGlass: StandardMaterial;
  windowGlow: StandardMaterial;
  flame: StandardMaterial;
  pineLeaf: StandardMaterial;
  trunk: StandardMaterial;
  hay: StandardMaterial;
  enemyBody: StandardMaterial;
  rivalBody: StandardMaterial;
  rivalBanner: StandardMaterial;
  enemyEye: StandardMaterial;
  dispose: () => void;
}

function createStoneTexture(
  scene: Scene,
  name: string,
  seed: number,
  baseHex: string,
  mortarHex: string,
  rows: number,
  cols: number,
  uScale: number,
  vScale: number,
): DynamicTexture {
  const size = 256;
  const tex = new DynamicTexture(name, {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(seed);

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);

  const cellH = size / rows;
  const cellW = size / cols;
  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 0 ? 0 : cellW * 0.5;
    for (let c = -1; c <= cols; c += 1) {
      const x = c * cellW + offset + 2;
      const y = r * cellH + 2;
      const w = cellW - 4;
      const h = cellH - 4;
      const shade = Math.round((rand() - 0.5) * 34);
      const base = parseInt(baseHex.slice(1), 16);
      const br = Math.max(0, Math.min(255, ((base >> 16) & 255) + shade));
      const bg = Math.max(0, Math.min(255, ((base >> 8) & 255) + shade));
      const bb = Math.max(0, Math.min(255, (base & 255) + shade));
      ctx.fillStyle = `rgb(${br},${bg},${bb})`;
      ctx.fillRect(x, y, w, h);

      ctx.fillStyle = 'rgba(255,250,235,0.08)';
      ctx.fillRect(x, y, w, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, y + h - 2, w, 2);
    }
  }

  for (let i = 0; i < 600; i += 1) {
    const gx = rand() * size;
    const gy = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,230,0.06)' : 'rgba(0,0,0,0.11)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  tex.uScale = uScale;
  tex.vScale = vScale;
  tex.update(false);
  return tex;
}

function createTimberTexture(scene: Scene, name: string, seed: number, hex: string): DynamicTexture {
  const size = 256;
  const tex = new DynamicTexture(name, {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(seed);

  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const pw = size / planks;
  for (let i = 0; i < planks; i += 1) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,230,190,0.05)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(i * pw, 0, pw - 2, size);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(i * pw + pw - 2, 0, 2, size);
  }
  for (let i = 0; i < 220; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,175,0.05)';
    ctx.fillRect(x, y, 1.5, 16 + rand() * 32);
  }
  tex.update(false);
  return tex;
}

function createGroundTexture(scene: Scene, name: string, seed: number): DynamicTexture {
  const size = 256;
  const tex = new DynamicTexture(name, {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(seed);

  ctx.fillStyle = '#3b4730';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 950; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 6;
    const pick = rand();
    ctx.fillStyle =
      pick < 0.35
        ? 'rgba(38, 49, 28, 0.45)'
        : pick < 0.7
          ? 'rgba(72, 82, 50, 0.35)'
          : 'rgba(92, 88, 66, 0.25)';
    ctx.fillRect(x, y, r, r);
  }
  tex.uScale = 22;
  tex.vScale = 22;
  tex.update(false);
  return tex;
}

export function createMyrenthiaMaterials(scene: Scene): MyrenthiaMaterials {
  const disposables: Array<{dispose: () => void}> = [];
  const track = <T extends {dispose: () => void}>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const stoneTex = track(createStoneTexture(scene, 'tex-stone', 101, '#6f747a', '#2b2f35', 6, 4, 2.5, 1.5));
  const cobbleTex = track(createStoneTexture(scene, 'tex-cobble', 202, '#646566', '#2e3032', 8, 8, 7, 7));
  const timberTex = track(createTimberTexture(scene, 'tex-timber', 303, '#543c27'));
  const groundTex = track(createGroundTexture(scene, 'tex-ground', 404));

  const stoneWall = track(new StandardMaterial('mat-stone', scene));
  stoneWall.diffuseTexture = stoneTex;
  stoneWall.specularColor = new Color3(0.08, 0.08, 0.09);

  const stoneDark = track(new StandardMaterial('mat-stone-dark', scene));
  stoneDark.diffuseTexture = stoneTex;
  stoneDark.diffuseColor = new Color3(0.68, 0.7, 0.74);
  stoneDark.specularColor = new Color3(0.08, 0.08, 0.09);

  const cobble = track(new StandardMaterial('mat-cobble', scene));
  cobble.diffuseTexture = cobbleTex;
  cobble.specularColor = new Color3(0.06, 0.06, 0.06);

  const plaster = track(new StandardMaterial('mat-plaster', scene));
  plaster.diffuseColor = new Color3(0.76, 0.71, 0.62);
  plaster.specularColor = new Color3(0.03, 0.03, 0.02);

  const timber = track(new StandardMaterial('mat-timber', scene));
  timber.diffuseTexture = timberTex;
  timber.specularColor = new Color3(0.05, 0.04, 0.03);

  const timberDark = track(new StandardMaterial('mat-timber-dark', scene));
  timberDark.diffuseTexture = timberTex;
  timberDark.diffuseColor = new Color3(0.6, 0.54, 0.48);
  timberDark.specularColor = new Color3(0.04, 0.03, 0.02);

  const roofSlate = track(new StandardMaterial('mat-roof', scene));
  roofSlate.diffuseColor = new Color3(0.19, 0.24, 0.3);
  roofSlate.specularColor = new Color3(0.12, 0.14, 0.17);

  const roofWarm = track(new StandardMaterial('mat-roof-warm', scene));
  roofWarm.diffuseColor = new Color3(0.46, 0.24, 0.18);
  roofWarm.specularColor = new Color3(0.06, 0.05, 0.04);

  const ground = track(new StandardMaterial('mat-ground', scene));
  ground.diffuseTexture = groundTex;
  ground.specularColor = new Color3(0.03, 0.03, 0.02);

  const road = track(new StandardMaterial('mat-road', scene));
  road.diffuseColor = new Color3(0.35, 0.31, 0.25);
  road.specularColor = new Color3(0.04, 0.04, 0.03);

  const water = track(new StandardMaterial('mat-water', scene));
  water.diffuseColor = new Color3(0.24, 0.47, 0.6);
  water.emissiveColor = new Color3(0.04, 0.1, 0.14);
  water.specularColor = new Color3(0.4, 0.55, 0.65);

  const bannerCloth = track(new StandardMaterial('mat-banner', scene));
  bannerCloth.diffuseColor = new Color3(0.56, 0.14, 0.13);
  bannerCloth.specularColor = new Color3(0.04, 0.04, 0.04);

  const awningBlue = track(new StandardMaterial('mat-awning-blue', scene));
  awningBlue.diffuseColor = new Color3(0.2, 0.34, 0.48);

  const awningGold = track(new StandardMaterial('mat-awning-gold', scene));
  awningGold.diffuseColor = new Color3(0.68, 0.52, 0.22);

  const awningRed = track(new StandardMaterial('mat-awning-red', scene));
  awningRed.diffuseColor = new Color3(0.54, 0.2, 0.18);

  const goldMetal = track(new StandardMaterial('mat-gold', scene));
  goldMetal.diffuseColor = new Color3(0.84, 0.66, 0.28);
  goldMetal.emissiveColor = new Color3(0.16, 0.11, 0.03);
  goldMetal.specularColor = new Color3(0.6, 0.52, 0.25);

  const ironMetal = track(new StandardMaterial('mat-iron', scene));
  ironMetal.diffuseColor = new Color3(0.36, 0.39, 0.43);
  ironMetal.specularColor = new Color3(0.45, 0.48, 0.52);

  const guardTunic = track(new StandardMaterial('mat-guard-tunic', scene));
  guardTunic.diffuseColor = new Color3(0.17, 0.24, 0.34);
  guardTunic.specularColor = new Color3(0.08, 0.09, 0.1);

  const guardCloak = track(new StandardMaterial('mat-guard-cloak', scene));
  guardCloak.diffuseColor = new Color3(0.46, 0.14, 0.13);
  guardCloak.specularColor = new Color3(0.04, 0.04, 0.04);

  const skin = track(new StandardMaterial('mat-skin', scene));
  skin.diffuseColor = new Color3(0.76, 0.61, 0.5);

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
    return m;
  });

  const lampGlass = track(new StandardMaterial('mat-lamp-glass', scene));
  lampGlass.diffuseColor = new Color3(1.0, 0.84, 0.52);
  lampGlass.emissiveColor = new Color3(0.4, 0.25, 0.08);
  lampGlass.disableLighting = true;

  const windowGlow = track(new StandardMaterial('mat-window-glow', scene));
  windowGlow.diffuseColor = new Color3(0.28, 0.33, 0.39);
  windowGlow.emissiveColor = new Color3(0.18, 0.12, 0.05);

  const flame = track(new StandardMaterial('mat-flame', scene));
  flame.diffuseColor = new Color3(1.0, 0.72, 0.26);
  flame.emissiveColor = new Color3(1.0, 0.55, 0.14);
  flame.disableLighting = true;

  const pineLeaf = track(new StandardMaterial('mat-pine', scene));
  pineLeaf.diffuseColor = new Color3(0.14, 0.24, 0.15);
  pineLeaf.specularColor = new Color3(0.02, 0.02, 0.02);

  const trunk = track(new StandardMaterial('mat-trunk', scene));
  trunk.diffuseColor = new Color3(0.26, 0.18, 0.12);
  trunk.specularColor = new Color3(0.02, 0.02, 0.02);

  const hay = track(new StandardMaterial('mat-hay', scene));
  hay.diffuseColor = new Color3(0.68, 0.56, 0.29);

  const enemyBody = track(new StandardMaterial('mat-enemy-body', scene));
  enemyBody.diffuseColor = new Color3(0.16, 0.13, 0.15);
  enemyBody.emissiveColor = new Color3(0.08, 0.03, 0.02);
  enemyBody.specularColor = new Color3(0.15, 0.12, 0.1);

  const rivalBody = track(new StandardMaterial('mat-rival-body', scene));
  rivalBody.diffuseColor = new Color3(0.42, 0.11, 0.12);
  rivalBody.specularColor = new Color3(0.32, 0.28, 0.24);

  const rivalBanner = track(new StandardMaterial('mat-rival-banner', scene));
  rivalBanner.diffuseColor = new Color3(0.75, 0.16, 0.14);
  rivalBanner.emissiveColor = new Color3(0.18, 0.02, 0.02);

  const enemyEye = track(new StandardMaterial('mat-enemy-eye', scene));
  enemyEye.emissiveColor = new Color3(1.0, 0.36, 0.12);
  enemyEye.disableLighting = true;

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
    citizenColors,
    lampGlass,
    windowGlow,
    flame,
    pineLeaf,
    trunk,
    hay,
    enemyBody,
    rivalBody,
    rivalBanner,
    enemyEye,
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
