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
  timber: StandardMaterial;
  timberDark: StandardMaterial;
  roofSlate: StandardMaterial;
  ground: StandardMaterial;
  road: StandardMaterial;
  bannerCloth: StandardMaterial;
  goldMetal: StandardMaterial;
  ironMetal: StandardMaterial;
  guardTunic: StandardMaterial;
  guardCloak: StandardMaterial;
  flame: StandardMaterial;
  pineLeaf: StandardMaterial;
  trunk: StandardMaterial;
  enemyBody: StandardMaterial;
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

      // Subtle bevel highlight & shadow
      ctx.fillStyle = 'rgba(255,250,235,0.08)';
      ctx.fillRect(x, y, w, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, y + h - 2, w, 2);
    }
  }

  // Fine grit speckle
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
  for (let i = 0; i < 240; i += 1) {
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
  tex.uScale = 14;
  tex.vScale = 14;
  tex.update(false);
  return tex;
}

export function createMyrenthiaMaterials(scene: Scene): MyrenthiaMaterials {
  const disposables: Array<{dispose: () => void}> = [];
  const track = <T extends {dispose: () => void}>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const stoneTex = track(createStoneTexture(scene, 'tex-stone', 101, '#686e75', '#2a2e33', 6, 4, 2, 1.5));
  const cobbleTex = track(createStoneTexture(scene, 'tex-cobble', 202, '#5c5e60', '#2b2d2e', 8, 8, 3, 3));
  const timberTex = track(createTimberTexture(scene, 'tex-timber', 303, '#4f3a26'));
  const groundTex = track(createGroundTexture(scene, 'tex-ground', 404));

  const stoneWall = track(new StandardMaterial('mat-stone', scene));
  stoneWall.diffuseTexture = stoneTex;
  stoneWall.specularColor = new Color3(0.08, 0.08, 0.09);

  const stoneDark = track(new StandardMaterial('mat-stone-dark', scene));
  stoneDark.diffuseTexture = stoneTex;
  stoneDark.diffuseColor = new Color3(0.66, 0.69, 0.73);
  stoneDark.specularColor = new Color3(0.08, 0.08, 0.09);

  const cobble = track(new StandardMaterial('mat-cobble', scene));
  cobble.diffuseTexture = cobbleTex;
  cobble.specularColor = new Color3(0.06, 0.06, 0.06);

  const timber = track(new StandardMaterial('mat-timber', scene));
  timber.diffuseTexture = timberTex;
  timber.specularColor = new Color3(0.05, 0.04, 0.03);

  const timberDark = track(new StandardMaterial('mat-timber-dark', scene));
  timberDark.diffuseTexture = timberTex;
  timberDark.diffuseColor = new Color3(0.62, 0.56, 0.5);
  timberDark.specularColor = new Color3(0.04, 0.03, 0.02);

  const roofSlate = track(new StandardMaterial('mat-roof', scene));
  roofSlate.diffuseColor = new Color3(0.18, 0.22, 0.27);
  roofSlate.specularColor = new Color3(0.12, 0.14, 0.17);

  const ground = track(new StandardMaterial('mat-ground', scene));
  ground.diffuseTexture = groundTex;
  ground.specularColor = new Color3(0.03, 0.03, 0.02);

  const road = track(new StandardMaterial('mat-road', scene));
  road.diffuseColor = new Color3(0.32, 0.29, 0.24);
  road.specularColor = new Color3(0.04, 0.04, 0.03);

  const bannerCloth = track(new StandardMaterial('mat-banner', scene));
  bannerCloth.diffuseColor = new Color3(0.56, 0.14, 0.13);
  bannerCloth.specularColor = new Color3(0.04, 0.04, 0.04);

  const goldMetal = track(new StandardMaterial('mat-gold', scene));
  goldMetal.diffuseColor = new Color3(0.84, 0.66, 0.28);
  goldMetal.emissiveColor = new Color3(0.16, 0.11, 0.03);
  goldMetal.specularColor = new Color3(0.6, 0.52, 0.25);

  const ironMetal = track(new StandardMaterial('mat-iron', scene));
  ironMetal.diffuseColor = new Color3(0.36, 0.39, 0.43);
  ironMetal.specularColor = new Color3(0.45, 0.48, 0.52);

  const guardTunic = track(new StandardMaterial('mat-guard-tunic', scene));
  guardTunic.diffuseColor = new Color3(0.17, 0.23, 0.31);
  guardTunic.specularColor = new Color3(0.08, 0.09, 0.1);

  const guardCloak = track(new StandardMaterial('mat-guard-cloak', scene));
  guardCloak.diffuseColor = new Color3(0.42, 0.13, 0.12);
  guardCloak.specularColor = new Color3(0.04, 0.04, 0.04);

  const flame = track(new StandardMaterial('mat-flame', scene));
  flame.diffuseColor = new Color3(1.0, 0.72, 0.26);
  flame.emissiveColor = new Color3(1.0, 0.55, 0.14);
  flame.disableLighting = true;

  const pineLeaf = track(new StandardMaterial('mat-pine', scene));
  pineLeaf.diffuseColor = new Color3(0.13, 0.21, 0.15);
  pineLeaf.specularColor = new Color3(0.02, 0.02, 0.02);

  const trunk = track(new StandardMaterial('mat-trunk', scene));
  trunk.diffuseColor = new Color3(0.24, 0.17, 0.12);
  trunk.specularColor = new Color3(0.02, 0.02, 0.02);

  const enemyBody = track(new StandardMaterial('mat-enemy-body', scene));
  enemyBody.diffuseColor = new Color3(0.16, 0.13, 0.15);
  enemyBody.emissiveColor = new Color3(0.08, 0.03, 0.02);
  enemyBody.specularColor = new Color3(0.15, 0.12, 0.1);

  const enemyEye = track(new StandardMaterial('mat-enemy-eye', scene));
  enemyEye.emissiveColor = new Color3(1.0, 0.36, 0.12);
  enemyEye.disableLighting = true;

  return {
    stoneWall,
    stoneDark,
    cobble,
    timber,
    timberDark,
    roofSlate,
    ground,
    road,
    bannerCloth,
    goldMetal,
    ironMetal,
    guardTunic,
    guardCloak,
    flame,
    pineLeaf,
    trunk,
    enemyBody,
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
