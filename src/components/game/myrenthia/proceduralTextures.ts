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
  citizenColors: StandardMaterial[];
  lampGlass: StandardMaterial;
  windowGlow: StandardMaterial;
  flame: StandardMaterial;
  pineLeaf: PBRMaterial;
  trunk: PBRMaterial;
  hay: StandardMaterial;
  enemyBody: StandardMaterial;
  rivalBody: PBRMaterial;
  rivalBanner: StandardMaterial;
  enemyEye: StandardMaterial;
  coinGold: PBRMaterial;
  particleTex: DynamicTexture;
  dispose: () => void;
}

interface PbrTextureSet {
  albedo: DynamicTexture;
  bump: DynamicTexture;
  roughness: DynamicTexture;
}

/**
 * Generates weathered medieval stone PBR textures (albedo + bump + metallicRoughness)
 * with mortar depth, chipped bevels, fine noise grit, and vertical rain/dirt streaks.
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
  const bump = new DynamicTexture(`${name}-bump`, {width: size, height: size}, scene, false);
  const roughness = new DynamicTexture(`${name}-rough`, {width: size, height: size}, scene, false);

  const aCtx = albedo.getContext() as CanvasRenderingContext2D;
  const bCtx = bump.getContext() as CanvasRenderingContext2D;
  const rCtx = roughness.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(seed);

  aCtx.fillStyle = mortarHex;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);
  // Babylon metallicRoughness: green = roughness (0..255), blue = metallic (0..255)
  rCtx.fillStyle = 'rgb(0,235,6)';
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
      const shade = Math.round((rand() - 0.5) * 40);
      const moss = rand() > 0.78 ? 10 : 0;
      const br = Math.max(0, Math.min(255, ((base >> 16) & 255) + shade - moss));
      const bg = Math.max(0, Math.min(255, ((base >> 8) & 255) + shade + moss));
      const bb = Math.max(0, Math.min(255, (base & 255) + shade - moss));

      aCtx.fillStyle = `rgb(${br},${bg},${bb})`;
      aCtx.fillRect(x, y, w, h);

      // Subtle bevel highlights & bottom occlusion
      aCtx.fillStyle = 'rgba(255,248,230,0.09)';
      aCtx.fillRect(x, y, w, 2);
      aCtx.fillStyle = 'rgba(0,0,0,0.22)';
      aCtx.fillRect(x, y + h - 2.5, w, 2.5);

      const bumpVal = 175 + Math.round((rand() - 0.5) * 44);
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.fillRect(x, y, w, h);

      const roughVal = 178 + Math.round((rand() - 0.5) * 42);
      rCtx.fillStyle = `rgb(0,${roughVal},8)`;
      rCtx.fillRect(x, y, w, h);
    }
  }

  // Vertical dirt & rain streaks for aged fortress masonry
  for (let i = 0; i < 42; i += 1) {
    const sx = rand() * size;
    const sw = 2 + rand() * 8;
    const sh = 45 + rand() * 140;
    const sy = rand() * (size * 0.45);
    const alpha = 0.06 + rand() * 0.14;
    const grad = aCtx.createLinearGradient(sx, sy, sx, sy + sh);
    grad.addColorStop(0, `rgba(24,20,16,${alpha})`);
    grad.addColorStop(0.55, `rgba(38,34,26,${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(24,20,16,0)');
    aCtx.fillStyle = grad;
    aCtx.fillRect(sx, sy, sw, sh);

    rCtx.fillStyle = 'rgba(0,245,0,0.22)';
    rCtx.fillRect(sx, sy, sw, sh * 0.7);
  }

  // Fine stone grit speckle
  for (let i = 0; i < 800; i += 1) {
    const gx = rand() * size;
    const gy = rand() * size;
    const dark = rand() > 0.45;
    aCtx.fillStyle = dark ? 'rgba(0,0,0,0.14)' : 'rgba(255,248,230,0.07)';
    aCtx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = dark ? 'rgba(80,80,80,0.4)' : 'rgba(235,235,235,0.4)';
    bCtx.fillRect(gx, gy, 2, 2);
  }

  [albedo, bump, roughness].forEach((t) => {
    t.uScale = uScale;
    t.vScale = vScale;
    t.update(false);
  });

  return {albedo, bump, roughness};
}

/**
 * Generates dark weathered timber plank PBR textures (albedo + bump + metallicRoughness).
 */
function createWeatheredTimberSet(scene: Scene, name: string, seed: number, hex: string): PbrTextureSet {
  const size = 256;
  const albedo = new DynamicTexture(`${name}-albedo`, {width: size, height: size}, scene, false);
  const bump = new DynamicTexture(`${name}-bump`, {width: size, height: size}, scene, false);
  const roughness = new DynamicTexture(`${name}-rough`, {width: size, height: size}, scene, false);

  const aCtx = albedo.getContext() as CanvasRenderingContext2D;
  const bCtx = bump.getContext() as CanvasRenderingContext2D;
  const rCtx = roughness.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(seed);

  aCtx.fillStyle = hex;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#a6a6a6';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(0,208,6)';
  rCtx.fillRect(0, 0, size, size);

  const planks = 6;
  const pw = size / planks;
  for (let i = 0; i < planks; i += 1) {
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,220,175,0.06)' : 'rgba(0,0,0,0.12)';
    aCtx.fillRect(i * pw, 0, pw - 2, size);
    aCtx.fillStyle = 'rgba(0,0,0,0.42)';
    aCtx.fillRect(i * pw + pw - 2, 0, 2, size);
    bCtx.fillStyle = '#2c2c2c';
    bCtx.fillRect(i * pw + pw - 2, 0, 2, size);
  }

  // Wood grain fibers & grime streaks
  for (let i = 0; i < 320; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 18 + rand() * 44;
    const dark = rand() > 0.4;
    aCtx.fillStyle = dark ? 'rgba(0,0,0,0.15)' : 'rgba(255,222,175,0.06)';
    aCtx.fillRect(x, y, 1.5, h);
    bCtx.fillStyle = dark ? 'rgba(110,110,110,0.45)' : 'rgba(210,210,210,0.35)';
    bCtx.fillRect(x, y, 1.5, h);
    rCtx.fillStyle = dark ? 'rgba(0,235,0,0.28)' : 'rgba(0,165,0,0.2)';
    rCtx.fillRect(x, y, 1.5, h);
  }

  [albedo, bump, roughness].forEach((t) => t.update(false));
  return {albedo, bump, roughness};
}

/**
 * Generates organic grass/soil valley ground PBR textures with dirt patches and grain.
 */
function createTerrainGroundSet(scene: Scene, name: string, seed: number): PbrTextureSet {
  const size = 256;
  const albedo = new DynamicTexture(`${name}-albedo`, {width: size, height: size}, scene, false);
  const bump = new DynamicTexture(`${name}-bump`, {width: size, height: size}, scene, false);
  const roughness = new DynamicTexture(`${name}-rough`, {width: size, height: size}, scene, false);

  const aCtx = albedo.getContext() as CanvasRenderingContext2D;
  const bCtx = bump.getContext() as CanvasRenderingContext2D;
  const rCtx = roughness.getContext() as CanvasRenderingContext2D;
  const rand = makeRand(seed);

  aCtx.fillStyle = '#404c33';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(0,240,2)';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1100; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 7;
    const pick = rand();
    aCtx.fillStyle =
      pick < 0.36
        ? 'rgba(34,46,26,0.45)'
        : pick < 0.72
          ? 'rgba(78,90,52,0.34)'
          : 'rgba(98,84,60,0.28)';
    aCtx.fillRect(x, y, r, r);

    const bv = pick < 0.5 ? 105 : 165;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.fillRect(x, y, r * 0.7, r * 0.7);
  }

  [albedo, bump, roughness].forEach((t) => {
    t.uScale = 24;
    t.vScale = 24;
    t.update(false);
  });
  return {albedo, bump, roughness};
}

function createSoftParticleTexture(scene: Scene): DynamicTexture {
  const size = 64;
  const tex = new DynamicTexture('tex-particle-soft', {width: size, height: size}, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,232,175,0.8)');
  grad.addColorStop(0.75, 'rgba(255,165,70,0.2)');
  grad.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  tex.hasAlpha = true;
  tex.update(false);
  return tex;
}

export function createMyrenthiaMaterials(scene: Scene): MyrenthiaMaterials {
  const disposables: Array<{dispose: () => void}> = [];
  const track = <T extends {dispose: () => void}>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const trackSet = (set: PbrTextureSet): PbrTextureSet => {
    track(set.albedo);
    track(set.bump);
    track(set.roughness);
    return set;
  };

  const stoneSet = trackSet(createWeatheredStoneSet(scene, 'pbr-stone', 101, '#757a80', '#2b2f35', 6, 4, 2.5, 1.5));
  const cobbleSet = trackSet(createWeatheredStoneSet(scene, 'pbr-cobble', 202, '#646668', '#2c2e30', 8, 8, 7, 7));
  const timberSet = trackSet(createWeatheredTimberSet(scene, 'pbr-timber', 303, '#583f28'));
  const groundSet = trackSet(createTerrainGroundSet(scene, 'pbr-ground', 404));
  const particleTex = track(createSoftParticleTexture(scene));

  const stoneWall = track(new PBRMaterial('mat-stone', scene));
  stoneWall.albedoTexture = stoneSet.albedo;
  stoneWall.bumpTexture = stoneSet.bump;
  stoneWall.bumpTexture.level = 0.85;
  stoneWall.metallicTexture = stoneSet.roughness;
  stoneWall.useRoughnessFromMetallicTextureGreen = true;
  stoneWall.useMetallnessFromMetallicTextureBlue = true;
  stoneWall.metallic = 0.04;
  stoneWall.roughness = 0.92;
  stoneWall.freeze();

  const stoneDark = track(new PBRMaterial('mat-stone-dark', scene));
  stoneDark.albedoTexture = stoneSet.albedo;
  stoneDark.albedoColor = new Color3(0.68, 0.71, 0.75);
  stoneDark.bumpTexture = stoneSet.bump;
  stoneDark.bumpTexture.level = 0.9;
  stoneDark.metallicTexture = stoneSet.roughness;
  stoneDark.useRoughnessFromMetallicTextureGreen = true;
  stoneDark.metallic = 0.05;
  stoneDark.roughness = 0.94;
  stoneDark.freeze();

  const cobble = track(new PBRMaterial('mat-cobble', scene));
  cobble.albedoTexture = cobbleSet.albedo;
  cobble.bumpTexture = cobbleSet.bump;
  cobble.bumpTexture.level = 0.75;
  cobble.metallicTexture = cobbleSet.roughness;
  cobble.useRoughnessFromMetallicTextureGreen = true;
  cobble.metallic = 0.05;
  cobble.roughness = 0.88;
  cobble.freeze();

  const plaster = track(new PBRMaterial('mat-plaster', scene));
  plaster.albedoColor = new Color3(0.76, 0.71, 0.61);
  plaster.bumpTexture = stoneSet.bump;
  plaster.bumpTexture.level = 0.18;
  plaster.metallic = 0;
  plaster.roughness = 0.96;
  plaster.freeze();

  const timber = track(new PBRMaterial('mat-timber', scene));
  timber.albedoTexture = timberSet.albedo;
  timber.bumpTexture = timberSet.bump;
  timber.bumpTexture.level = 0.8;
  timber.metallicTexture = timberSet.roughness;
  timber.useRoughnessFromMetallicTextureGreen = true;
  timber.metallic = 0.02;
  timber.roughness = 0.84;
  timber.freeze();

  const timberDark = track(new PBRMaterial('mat-timber-dark', scene));
  timberDark.albedoTexture = timberSet.albedo;
  timberDark.albedoColor = new Color3(0.58, 0.52, 0.45);
  timberDark.bumpTexture = timberSet.bump;
  timberDark.bumpTexture.level = 0.85;
  timberDark.metallicTexture = timberSet.roughness;
  timberDark.useRoughnessFromMetallicTextureGreen = true;
  timberDark.metallic = 0.02;
  timberDark.roughness = 0.88;
  timberDark.freeze();

  const roofSlate = track(new PBRMaterial('mat-roof', scene));
  roofSlate.albedoColor = new Color3(0.18, 0.23, 0.3);
  roofSlate.bumpTexture = cobbleSet.bump;
  roofSlate.bumpTexture.level = 0.45;
  roofSlate.metallic = 0.12;
  roofSlate.roughness = 0.68;
  roofSlate.freeze();

  const roofWarm = track(new PBRMaterial('mat-roof-warm', scene));
  roofWarm.albedoColor = new Color3(0.48, 0.24, 0.17);
  roofWarm.bumpTexture = cobbleSet.bump;
  roofWarm.bumpTexture.level = 0.45;
  roofWarm.metallic = 0.04;
  roofWarm.roughness = 0.82;
  roofWarm.freeze();

  // Ground stays unfrozen so seasonal/day-night ground tint shifts smoothly
  const ground = track(new PBRMaterial('mat-ground', scene));
  ground.albedoTexture = groundSet.albedo;
  ground.bumpTexture = groundSet.bump;
  ground.bumpTexture.level = 0.55;
  ground.metallicTexture = groundSet.roughness;
  ground.useRoughnessFromMetallicTextureGreen = true;
  ground.metallic = 0;
  ground.roughness = 0.96;

  const road = track(new PBRMaterial('mat-road', scene));
  road.albedoTexture = groundSet.albedo;
  road.albedoColor = new Color3(0.68, 0.58, 0.44);
  road.bumpTexture = groundSet.bump;
  road.bumpTexture.level = 0.4;
  road.metallic = 0;
  road.roughness = 0.95;
  road.freeze();

  const water = track(new PBRMaterial('mat-water', scene));
  water.albedoColor = new Color3(0.22, 0.48, 0.62);
  water.emissiveColor = new Color3(0.03, 0.09, 0.12);
  water.metallic = 0.15;
  water.roughness = 0.12;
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
  ironMetal.albedoColor = new Color3(0.4, 0.43, 0.48);
  ironMetal.metallic = 0.78;
  ironMetal.roughness = 0.42;
  ironMetal.freeze();

  const guardTunic = track(new PBRMaterial('mat-guard-tunic', scene));
  guardTunic.albedoColor = new Color3(0.17, 0.24, 0.36);
  guardTunic.metallic = 0.08;
  guardTunic.roughness = 0.78;
  guardTunic.freeze();

  const guardCloak = track(new StandardMaterial('mat-guard-cloak', scene));
  guardCloak.diffuseColor = new Color3(0.48, 0.14, 0.13);
  guardCloak.specularColor = new Color3(0.04, 0.04, 0.04);
  guardCloak.freeze();

  const skin = track(new StandardMaterial('mat-skin', scene));
  skin.diffuseColor = new Color3(0.76, 0.61, 0.5);
  skin.freeze();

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

  const pineLeaf = track(new PBRMaterial('mat-pine', scene));
  pineLeaf.albedoColor = new Color3(0.15, 0.26, 0.15);
  pineLeaf.metallic = 0;
  pineLeaf.roughness = 0.92;
  pineLeaf.freeze();

  const trunk = track(new PBRMaterial('mat-trunk', scene));
  trunk.albedoTexture = timberSet.albedo;
  trunk.albedoColor = new Color3(0.48, 0.35, 0.25);
  trunk.metallic = 0;
  trunk.roughness = 0.95;
  trunk.freeze();

  const hay = track(new StandardMaterial('mat-hay', scene));
  hay.diffuseColor = new Color3(0.68, 0.56, 0.29);
  hay.freeze();

  const enemyBody = track(new StandardMaterial('mat-enemy-body', scene));
  enemyBody.diffuseColor = new Color3(0.16, 0.13, 0.15);
  enemyBody.emissiveColor = new Color3(0.08, 0.03, 0.02);
  enemyBody.specularColor = new Color3(0.15, 0.12, 0.1);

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
    coinGold,
    particleTex,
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
