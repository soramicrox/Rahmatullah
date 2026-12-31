import {addHumanFeatures, addHumanHand, makeClothedTorso, makeLimb} from './humanSurfaces';
import type {Material} from '@babylonjs/core/Materials/material';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import type {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Scene} from '@babylonjs/core/scene';
import type {MyrenthiaMaterials} from './proceduralTextures';

export type RigArchetype =
  | 'player_guard'
  | 'soldier'
  | 'artisan'
  | 'citizen'
  | 'enemy'
  | 'enemy_rival';

export type RigState = 'idle' | 'walk' | 'aim' | 'attack' | 'hit' | 'climbing' | 'telegraph' | 'fly';

export type RigVariant =
  | 'standard'
  | 'kroco'
  | 'climber'
  | 'ranged'
  | 'flier'
  | 'brute'
  | 'hulker'
  | 'boss';

export interface CharacterRig {
  name: string;
  archetype: RigArchetype;
  variant: RigVariant;
  root: TransformNode;
  pelvis: TransformNode;
  torso: TransformNode;
  head: TransformNode;
  shoulderL: TransformNode;
  shoulderR: TransformNode;
  weaponPivot: TransformNode;
  holsterPivot: TransformNode | null;
  hipL: TransformNode;
  hipR: TransformNode;
  cloakPivot: TransformNode | null;
  wingPivotL: TransformNode | null;
  wingPivotR: TransformNode | null;
  telegraphOrb: Mesh | null;
  pivotCount: number;
  basePelvisY: number;
  baseWeaponPos: Vector3;
  phase: number;
  state: RigState;
  attackTimer: number;
  hitTimer: number;
  lodAccum: number;
  shadowMeshes: Mesh[];
  glowMeshes: Mesh[];
  dispose: () => void;
}

export interface CharacterRigOptions {
  name: string;
  scene: Scene;
  mats: MyrenthiaMaterials;
  archetype: RigArchetype;
  variant?: RigVariant;
  parent?: TransformNode;
  scale?: number;
  tunicMat?: Material;
  cloakMat?: Material;
  bannerMat?: Material;
  hasTool?: 'hammer' | 'bow' | 'blade' | 'none';
  phase?: number;
  castShadow?: boolean;
}

export interface RigUpdateContext {
  dt: number;
  state: RigState;
  speedFactor?: number;
  camPos?: Vector3;
  camForward?: Vector3;
  isPlayer?: boolean;
  weaponHolstered?: boolean;
  ignoreCulling?: boolean;
  lodMode?: 'auto' | 'full';
}

const NEAR_DIST_SQ = 34 * 34;
const MID_DIST_SQ = 64 * 64;
const CULL_MIN_DIST_SQ = 18 * 18;

function damp(current: number, target: number, rate: number, dt: number): number {
  const k = Math.min(1, rate * dt);
  return current + (target - current) * k;
}

/**
 * Builds a true hierarchical pivot rig:
 * root -> pelvis -> { torso -> { head, shoulderL->armL, shoulderR->armR->weaponPivot, cloakPivot? },
 *                     hipL->legL, hipR->legR }
 * All limb meshes are offset away from their joint pivots so rotations articulate naturally.
 */
export function createCharacterRig(opts: CharacterRigOptions): CharacterRig {
  const {name, scene, mats, archetype, parent} = opts;
  const variant: RigVariant = opts.variant ?? 'standard';
  const s = opts.scale ?? 1;
  const isHeavy =
    archetype === 'player_guard' ||
    archetype === 'soldier' ||
    archetype === 'enemy_rival' ||
    variant === 'brute' ||
    variant === 'hulker' ||
    variant === 'boss';
  const hasCloak =
    archetype === 'player_guard' ||
    archetype === 'soldier' ||
    archetype === 'enemy_rival' ||
    variant === 'boss';

  const legLen = (isHeavy ? 0.78 : variant === 'kroco' ? 0.56 : archetype === 'enemy' ? 0.74 : 0.64) * s;
  const legW = (variant === 'hulker' || variant === 'boss' ? 0.25 : isHeavy ? 0.22 : 0.18) * s;
  const hipX = (variant === 'hulker' || variant === 'boss' ? 0.21 : isHeavy ? 0.15 : 0.12) * s;
  const torsoH = (variant === 'kroco' ? 0.66 : variant === 'brute' || variant === 'hulker' || variant === 'boss' ? 0.88 : isHeavy ? 0.74 : archetype === 'enemy' ? 0.84 : 0.82) * s;
  const torsoW = (variant === 'hulker' || variant === 'boss' ? 0.78 : variant === 'brute' ? 0.7 : isHeavy ? 0.6 : variant === 'flier' ? 0.48 : archetype === 'enemy' ? 0.64 : 0.5) * s;
  const torsoD = (variant === 'hulker' || variant === 'boss' ? 0.52 : variant === 'brute' ? 0.46 : isHeavy ? 0.37 : archetype === 'enemy' ? 0.42 : 0.32) * s;
  const armLen = (variant === 'climber' ? 0.66 : isHeavy ? 0.58 : 0.54) * s;
  const armW = (isHeavy ? 0.18 : 0.15) * s;
  const shoulderX = torsoW * 0.5 + armW * 0.62;
  const headSize = (archetype === 'player_guard' || archetype === 'soldier' ? 0.38 : 0.35) * s;

  const root = new TransformNode(name, scene);
  if (parent) root.parent = parent;

  const pelvis = new TransformNode(`${name}-pelvis`, scene);
  pelvis.position.set(0, legLen, 0);
  pelvis.parent = root;

  const torso = new TransformNode(`${name}-torso`, scene);
  torso.position.set(0, 0, 0);
  torso.parent = pelvis;

  const head = new TransformNode(`${name}-head`, scene);
  head.position.set(0, torsoH + headSize * 0.54, 0);
  head.parent = torso;

  const shoulderL = new TransformNode(`${name}-shoulder-l`, scene);
  shoulderL.position.set(-shoulderX, torsoH - 0.12 * s, 0.02 * s);
  shoulderL.parent = torso;

  const shoulderR = new TransformNode(`${name}-shoulder-r`, scene);
  shoulderR.position.set(shoulderX, torsoH - 0.12 * s, 0.02 * s);
  shoulderR.parent = torso;

  const weaponPivot = new TransformNode(`${name}-weapon-pivot`, scene);
  const baseWeaponPos = new Vector3(0, -armLen * 0.9, 0.04 * s);
  weaponPivot.position.copyFrom(baseWeaponPos);
  weaponPivot.parent = shoulderR;

  const hipL = new TransformNode(`${name}-hip-l`, scene);
  hipL.position.set(-hipX, 0, 0);
  hipL.parent = pelvis;

  const hipR = new TransformNode(`${name}-hip-r`, scene);
  hipR.position.set(hipX, 0, 0);
  hipR.parent = pelvis;

  let cloakPivot: TransformNode | null = null;
  if (hasCloak) {
    cloakPivot = new TransformNode(`${name}-cloak-pivot`, scene);
    cloakPivot.position.set(0, torsoH - 0.08 * s, -(torsoD * 0.5 + 0.03 * s));
    cloakPivot.parent = torso;
  }

  const shadowMeshes: Mesh[] = [];
  const glowMeshes: Mesh[] = [];

  // Shared patched materials from Prompt 1B (never cloned per entity!)
  const legMat =
    archetype === 'player_guard' || archetype === 'soldier'
      ? mats.ironMetal
      : archetype === 'enemy'
        ? mats.enemyBody
        : archetype === 'enemy_rival'
          ? opts.tunicMat ?? mats.rivalBody
          : mats.timberDark;

  const bodyMat =
    opts.tunicMat ??
    (archetype === 'player_guard' || archetype === 'soldier'
      ? mats.guardTunic
      : archetype === 'enemy'
        ? mats.enemyBody
        : archetype === 'enemy_rival'
          ? mats.rivalBody
          : mats.citizenColors[0]);

  const armMat =
    archetype === 'player_guard' || archetype === 'soldier' ? mats.guardTunic : bodyMat;

  const headMat =
    archetype === 'soldier'
      ? mats.ironMetal
      : archetype === 'enemy'
        ? mats.enemyBody
        : mats.skin;

  const human = archetype === 'player_guard' || archetype === 'soldier' ||
    archetype === 'citizen' || archetype === 'artisan' || archetype === 'enemy_rival';
  if (human) {
    makeLimb(name + '-leg-l', scene, hipL, legMat, legLen, legW, legW * 1.08, true);
    makeLimb(name + '-leg-r', scene, hipR, legMat, legLen, legW, legW * 1.08, true);
    const chest = makeClothedTorso(name + '-chest', scene, torso, bodyMat, torsoW, torsoH, torsoD);
    shadowMeshes.push(chest);
    makeLimb(name + '-arm-l', scene, shoulderL, armMat, armLen, armW, armW * 1.05, false);
    makeLimb(name + '-arm-r', scene, shoulderR, armMat, armLen, armW, armW * 1.05, false);
    addHumanFeatures(name, scene, head, headSize, mats.skin, mats.timberDark, mats.timberDark);
    addHumanHand(name + '-hand-l', scene, shoulderL, armLen, s, mats.skin, -1);
    addHumanHand(name + '-hand-r', scene, shoulderR, armLen, s, mats.skin, 1);
  } else {
    const legL = MeshBuilder.CreateBox(`${name}-leg-l`, {width: legW, height: legLen, depth: legW * 1.08}, scene);
    legL.position.set(0, -legLen * 0.5, 0);
    legL.material = legMat;
    legL.parent = hipL;

    const legR = MeshBuilder.CreateBox(`${name}-leg-r`, {width: legW, height: legLen, depth: legW * 1.08}, scene);
    legR.position.set(0, -legLen * 0.5, 0);
    legR.material = legMat;
    legR.parent = hipR;

    const chest =
      archetype === 'citizen' || archetype === 'artisan'
        ? MeshBuilder.CreateCylinder(
            `${name}-chest`,
            {diameterTop: torsoW * 0.92, diameterBottom: torsoW * 1.12, height: torsoH, tessellation: 6},
            scene,
          )
        : MeshBuilder.CreateBox(`${name}-chest`, {width: torsoW, height: torsoH, depth: torsoD}, scene);
    chest.position.set(0, torsoH * 0.5, 0);
    chest.material = bodyMat;
    chest.parent = torso;
    shadowMeshes.push(chest);

    const armL = MeshBuilder.CreateBox(`${name}-arm-l`, {width: armW, height: armLen, depth: armW * 1.05}, scene);
    armL.position.set(0, -armLen * 0.5, 0);
    armL.material = armMat;
    armL.parent = shoulderL;

    const armR = MeshBuilder.CreateBox(`${name}-arm-r`, {width: armW, height: armLen, depth: armW * 1.05}, scene);
    armR.position.set(0, -armLen * 0.5, 0);
    armR.material = armMat;
    armR.parent = shoulderR;

    const headMesh = MeshBuilder.CreateSphere(
      `${name}-head-mesh`,
      {diameter: headSize, segments: archetype === 'player_guard' ? 8 : 6},
      scene,
    );
    headMesh.material = headMat;
    headMesh.parent = head;


  }

  // Archetype-specific attachments parented strictly to the right joint pivot
  if (archetype === 'player_guard' || archetype === 'soldier') {
    const belt = MeshBuilder.CreateBox(`${name}-belt`, {width: torsoW * 1.06, height: 0.1 * s, depth: torsoD * 1.08}, scene);
    belt.position.set(0, 0.08 * s, 0);
    belt.material = mats.goldMetal;
    belt.parent = torso;

    [-1, 1].forEach((side) => {
      const pauldron = MeshBuilder.CreateSphere(`${name}-pauldron-${side}`, {diameter: 0.26 * s, segments: 6}, scene);
      pauldron.position.set(0, 0.02 * s, 0);
      pauldron.material = mats.ironMetal;
      pauldron.parent = side < 0 ? shoulderL : shoulderR;
    });

    if (archetype === 'player_guard') {
      const helm = MeshBuilder.CreateCylinder(
        `${name}-helm`,
        {diameterTop: 0.26 * s, diameterBottom: 0.52 * s, height: 0.22 * s, tessellation: 10},
        scene,
      );
      helm.position.set(0, 0.13 * s, 0);
      helm.material = mats.ironMetal;
      helm.parent = head;

      const plume = MeshBuilder.CreateBox(`${name}-plume`, {width: 0.08 * s, height: 0.22 * s, depth: 0.28 * s}, scene);
      plume.position.set(0, 0.3 * s, -0.05 * s);
      plume.material = mats.guardCloak;
      plume.parent = head;
    }

    if (cloakPivot) {
      const capeH = (archetype === 'player_guard' ? 0.92 : 0.74) * s;
      const capeW = (archetype === 'player_guard' ? 0.54 : 0.46) * s;
      const cape = MeshBuilder.CreateBox(`${name}-cloak`, {width: capeW, height: capeH, depth: 0.05 * s}, scene);
      cape.position.set(0, -capeH * 0.5, 0);
      cape.material = opts.cloakMat ?? (archetype === 'player_guard' ? mats.guardCloak : mats.goldMetal);
      cape.parent = cloakPivot;
    }
  } else if (archetype === 'enemy') {
    const eyeScale = variant === 'kroco' ? 1.45 : variant === 'boss' ? 1.3 : 1.0;
    [-0.12 * s, 0.12 * s].forEach((ex, i) => {
      const eye = MeshBuilder.CreateBox(
        `${name}-eye-${i}`,
        {width: 0.09 * s * eyeScale, height: 0.05 * s * eyeScale, depth: 0.06 * s},
        scene,
      );
      eye.position.set(ex, 0.03 * s, -headSize * 0.48);
      eye.material = mats.enemyEye;
      eye.parent = head;
      glowMeshes.push(eye);
    });
  } else if (archetype === 'enemy_rival') {
    const helm = MeshBuilder.CreateCylinder(
      `${name}-helm`,
      {diameterTop: 0.24 * s, diameterBottom: 0.46 * s, height: 0.24 * s, tessellation: 6},
      scene,
    );
    helm.position.set(0, 0.12 * s, 0);
    helm.material = mats.ironMetal;
    helm.parent = head;

    const pennant = MeshBuilder.CreateBox(`${name}-pennant`, {width: 0.1 * s, height: 0.72 * s, depth: 0.38 * s}, scene);
    pennant.position.set(0.28 * s, torsoH + 0.34 * s, -0.1 * s);
    pennant.material = opts.bannerMat ?? mats.rivalBanner;
    pennant.parent = torso;
    glowMeshes.push(pennant);

    if (cloakPivot) {
      const cape = MeshBuilder.CreateBox(`${name}-cloak`, {width: 0.48 * s, height: 0.78 * s, depth: 0.05 * s}, scene);
      cape.position.set(0, -0.39 * s, 0);
      cape.material = opts.bannerMat ?? mats.rivalBanner;
      cape.parent = cloakPivot;
    }
  } else if (archetype === 'artisan') {
    const apron = MeshBuilder.CreateBox(`${name}-apron`, {width: torsoW * 0.72, height: torsoH * 0.78, depth: 0.06 * s}, scene);
    apron.position.set(0, torsoH * 0.34, torsoD * 0.56);
    apron.material = mats.timberDark;
    apron.parent = torso;
  }

  // Distinct silhouette attachments for multi-archetype wave enemies (reusing shared materials)
  let wingPivotL: TransformNode | null = null;
  let wingPivotR: TransformNode | null = null;
  let telegraphOrb: Mesh | null = null;

  if (variant === 'kroco') {
    [-0.08 * s, 0.08 * s].forEach((sx, i) => {
      const spike = MeshBuilder.CreateCylinder(
        `${name}-kspike-${i}`,
        {diameterTop: 0.02 * s, diameterBottom: 0.12 * s, height: 0.24 * s, tessellation: 4},
        scene,
      );
      spike.position.set(sx, torsoH * 0.78, torsoD * 0.52);
      spike.rotation.x = 0.85;
      spike.material = mats.ironMetal;
      spike.parent = torso;
    });
  } else if (variant === 'climber') {
    [shoulderL, shoulderR].forEach((sh, i) => {
      const claw = MeshBuilder.CreateBox(
        `${name}-claw-${i}`,
        {width: 0.14 * s, height: 0.26 * s, depth: 0.24 * s},
        scene,
      );
      claw.position.set(0, -armLen - 0.04 * s, -0.06 * s);
      claw.rotation.x = 0.5;
      claw.material = mats.ironMetal;
      claw.parent = sh;
    });
    const ridge = MeshBuilder.CreateBox(
      `${name}-ridge`,
      {width: 0.1 * s, height: torsoH * 0.75, depth: 0.22 * s},
      scene,
    );
    ridge.position.set(0, torsoH * 0.55, torsoD * 0.52);
    ridge.material = mats.ironMetal;
    ridge.parent = torso;
  } else if (variant === 'ranged') {
    const hood = MeshBuilder.CreateCylinder(
      `${name}-hood`,
      {diameterTop: 0.06 * s, diameterBottom: headSize * 1.45, height: 0.34 * s, tessellation: 5},
      scene,
    );
    hood.position.set(0, 0.14 * s, 0.04 * s);
    hood.rotation.x = 0.22;
    hood.material = mats.timberDark;
    hood.parent = head;
  } else if (variant === 'flier') {
    wingPivotL = new TransformNode(`${name}-wing-l`, scene);
    wingPivotL.position.set(-torsoW * 0.48, torsoH * 0.76, 0.06 * s);
    wingPivotL.parent = torso;

    wingPivotR = new TransformNode(`${name}-wing-r`, scene);
    wingPivotR.position.set(torsoW * 0.48, torsoH * 0.76, 0.06 * s);
    wingPivotR.parent = torso;

    [-1, 1].forEach((side) => {
      const wp = side < 0 ? wingPivotL! : wingPivotR!;
      const wingMain = MeshBuilder.CreateBox(
        `${name}-wm-${side}`,
        {width: 1.15 * s, height: 0.05 * s, depth: 0.54 * s},
        scene,
      );
      wingMain.position.set(side * 0.58 * s, 0.06 * s, 0.08 * s);
      wingMain.rotation.z = side * 0.12;
      wingMain.material = mats.enemyBody;
      wingMain.parent = wp;

      const wingTip = MeshBuilder.CreateBox(
        `${name}-wt-${side}`,
        {width: 0.65 * s, height: 0.04 * s, depth: 0.32 * s},
        scene,
      );
      wingTip.position.set(side * 1.32 * s, 0.14 * s, 0.2 * s);
      wingTip.rotation.z = side * -0.1;
      wingTip.rotation.y = side * -0.25;
      wingTip.material = opts.bannerMat ?? mats.rivalBanner;
      wingTip.parent = wp;
      glowMeshes.push(wingTip);
    });

    const tail = MeshBuilder.CreateCylinder(
      `${name}-tail`,
      {diameterTop: 0.04 * s, diameterBottom: 0.18 * s, height: 0.75 * s, tessellation: 4},
      scene,
    );
    tail.position.set(0, -0.12 * s, torsoD * 0.9);
    tail.rotation.x = 1.1;
    tail.material = mats.enemyBody;
    tail.parent = pelvis;
  } else if (variant === 'brute' || variant === 'hulker' || variant === 'boss') {
    const pScale = variant === 'boss' ? 1.4 : variant === 'hulker' ? 1.25 : 1.0;
    [-1, 1].forEach((side) => {
      const pauldron = MeshBuilder.CreateSphere(
        `${name}-epd-${side}`,
        {diameter: 0.34 * s * pScale, segments: 6},
        scene,
      );
      pauldron.position.set(0, 0.04 * s, 0);
      pauldron.material = variant === 'boss' ? mats.goldMetal : mats.ironMetal;
      pauldron.parent = side < 0 ? shoulderL : shoulderR;

      if (variant === 'hulker' || variant === 'boss') {
        const horn = MeshBuilder.CreateCylinder(
          `${name}-shorn-${side}`,
          {diameterTop: 0.02 * s, diameterBottom: 0.12 * s, height: 0.38 * s, tessellation: 5},
          scene,
        );
        horn.position.set(side * 0.06 * s, 0.24 * s, 0);
        horn.rotation.z = side * -0.45;
        horn.material = variant === 'boss' ? mats.goldMetal : mats.ironMetal;
        horn.parent = pauldron;
      }
    });

    if (variant === 'hulker' || variant === 'boss') {
      const core = MeshBuilder.CreateSphere(
        `${name}-core`,
        {diameter: (variant === 'boss' ? 0.34 : 0.24) * s, segments: 6},
        scene,
      );
      core.position.set(0, torsoH * 0.56, -torsoD * 0.5);
      core.material = mats.flame;
      core.parent = torso;
      glowMeshes.push(core);
    }

    if (variant === 'boss') {
      const crown = MeshBuilder.CreateCylinder(
        `${name}-crown`,
        {diameterTop: headSize * 1.18, diameterBottom: headSize * 0.96, height: 0.22 * s, tessellation: 6},
        scene,
      );
      crown.position.set(0, 0.18 * s, 0);
      crown.material = mats.goldMetal;
      crown.parent = head;

      [-1, 1].forEach((side) => {
        const bHorn = MeshBuilder.CreateCylinder(
          `${name}-bhorn-${side}`,
          {diameterTop: 0.02 * s, diameterBottom: 0.1 * s, height: 0.42 * s, tessellation: 5},
          scene,
        );
        bHorn.position.set(side * headSize * 0.52, 0.26 * s, 0);
        bHorn.rotation.z = side * -0.58;
        bHorn.material = mats.ironMetal;
        bHorn.parent = head;
      });

      const stdPole = MeshBuilder.CreateCylinder(
        `${name}-std-p`,
        {diameter: 0.07 * s, height: 1.5 * s, tessellation: 5},
        scene,
      );
      stdPole.position.set(0, torsoH + 0.55 * s, torsoD * 0.56);
      stdPole.material = mats.ironMetal;
      stdPole.parent = torso;

      const stdFlag = MeshBuilder.CreateBox(
        `${name}-std-f`,
        {width: 0.56 * s, height: 0.72 * s, depth: 0.05 * s},
        scene,
      );
      stdFlag.position.set(0, 0.48 * s, 0.08 * s);
      stdFlag.material = opts.bannerMat ?? mats.flame;
      stdFlag.parent = stdPole;
      glowMeshes.push(stdFlag);

      if (cloakPivot) {
        const cape = MeshBuilder.CreateBox(
          `${name}-boss-cape`,
          {width: torsoW * 0.96, height: 1.12 * s, depth: 0.06 * s},
          scene,
        );
        cape.position.set(0, -0.56 * s, 0);
        cape.material = opts.bannerMat ?? mats.guardCloak;
        cape.parent = cloakPivot;
      }
    }
  }

  // Shared telegraph orb (hidden until enemy enters 'telegraphing' state)
  if (
    variant === 'ranged' ||
    variant === 'flier' ||
    variant === 'brute' ||
    variant === 'hulker' ||
    variant === 'boss' ||
    archetype === 'enemy_rival'
  ) {
    const orb = MeshBuilder.CreateSphere(
      `${name}-tgb`,
      {diameter: (variant === 'boss' ? 0.58 : variant === 'hulker' ? 0.48 : 0.34) * s, segments: 6},
      scene,
    );
    orb.position.set(0, torsoH + headSize * 1.45, -0.18 * s);
    orb.material = mats.flame;
    orb.setEnabled(false);
    orb.parent = torso;
    glowMeshes.push(orb);
    telegraphOrb = orb;
  }

  // Optional tool / weapon mounted on weaponPivot
  const toolKind =
    opts.hasTool ??
    (archetype === 'soldier' ? 'bow' : archetype === 'enemy_rival' ? 'blade' : 'none');
  if (toolKind === 'bow') {
    const grip = MeshBuilder.CreateCylinder(
      `${name}-bow-grip`,
      {diameter: 0.075 * s, height: 0.2 * s, tessellation: 6},
      scene,
    );
    grip.position.set(0, 0, 0.04 * s);
    grip.material = mats.timberDark;
    grip.parent = weaponPivot;

    [-1, 1].forEach((dir) => {
      const limb = MeshBuilder.CreateCylinder(
        `${name}-bow-limb-${dir}`,
        {diameterTop: 0.032 * s, diameterBottom: 0.056 * s, height: 0.44 * s, tessellation: 6},
        scene,
      );
      limb.position.set(0, dir * 0.27 * s, -0.04 * s);
      limb.rotation.x = dir * -0.44;
      limb.material = mats.timber;
      limb.parent = weaponPivot;
    });

    const bowStr = MeshBuilder.CreateCylinder(
      `${name}-bow-str`,
      {diameter: 0.012 * s, height: 0.9 * s, tessellation: 4},
      scene,
    );
    bowStr.position.set(0, 0, -0.14 * s);
    bowStr.material = mats.hay;
    bowStr.parent = weaponPivot;
  } else if (toolKind === 'hammer') {
    const handle = MeshBuilder.CreateBox(`${name}-hm-h`, {width: 0.07 * s, height: 0.52 * s, depth: 0.07 * s}, scene);
    handle.position.set(0, 0.08 * s, 0.18 * s);
    handle.rotation.x = 0.75;
    handle.material = mats.timber;
    handle.parent = weaponPivot;

    const headBlk = MeshBuilder.CreateBox(`${name}-hm-b`, {width: 0.18 * s, height: 0.16 * s, depth: 0.28 * s}, scene);
    headBlk.position.set(0, 0.24 * s, 0.36 * s);
    headBlk.material = mats.ironMetal;
    headBlk.parent = weaponPivot;
  } else if (toolKind === 'blade') {
    const blade = MeshBuilder.CreateBox(`${name}-blade`, {width: 0.08 * s, height: 0.92 * s, depth: 0.16 * s}, scene);
    blade.position.set(0, 0.22 * s, 0.2 * s);
    blade.rotation.x = 0.55;
    blade.material = mats.ironMetal;
    blade.parent = weaponPivot;
  }

  // Compact back holster (stowed bow + quiver) shown on player guard during peace/victory exploration
  let holsterPivot: TransformNode | null = null;
  if (archetype === 'player_guard') {
    holsterPivot = new TransformNode(`${name}-holster-pivot`, scene);
    holsterPivot.position.set(0.03 * s, torsoH * 0.56, -(torsoD * 0.5 + 0.095 * s));
    holsterPivot.rotation.z = -0.56;
    holsterPivot.parent = torso;

    const quiver = MeshBuilder.CreateCylinder(
      `${name}-quiver`,
      {diameterTop: 0.13 * s, diameterBottom: 0.085 * s, height: 0.48 * s, tessellation: 6},
      scene,
    );
    quiver.position.set(-0.08 * s, 0.0, 0);
    quiver.material = mats.timberDark;
    quiver.parent = holsterPivot;

    const quiverBand = MeshBuilder.CreateCylinder(
      `${name}-quiver-band`,
      {diameter: 0.125 * s, height: 0.045 * s, tessellation: 6},
      scene,
    );
    quiverBand.position.set(-0.08 * s, 0.12 * s, 0);
    quiverBand.material = mats.goldMetal;
    quiverBand.parent = holsterPivot;

    [-0.03 * s, 0.03 * s].forEach((ax, i) => {
      const fletch = MeshBuilder.CreateBox(
        `${name}-fletch-${i}`,
        {width: 0.045 * s, height: 0.14 * s, depth: 0.02 * s},
        scene,
      );
      fletch.position.set(-0.08 * s + ax, 0.28 * s, 0);
      fletch.material = mats.hay;
      fletch.parent = holsterPivot;
    });

    const stowedGrip = MeshBuilder.CreateCylinder(
      `${name}-hbow-grip`,
      {diameter: 0.055 * s, height: 0.18 * s, tessellation: 6},
      scene,
    );
    stowedGrip.position.set(0.06 * s, 0.0, -0.04 * s);
    stowedGrip.material = mats.timberDark;
    stowedGrip.parent = holsterPivot;

    [-1, 1].forEach((dir) => {
      const sLimb = MeshBuilder.CreateCylinder(
        `${name}-hbow-limb-${dir}`,
        {diameterTop: 0.026 * s, diameterBottom: 0.044 * s, height: 0.36 * s, tessellation: 6},
        scene,
      );
      sLimb.position.set(0.06 * s, dir * 0.22 * s, -0.01 * s);
      sLimb.rotation.x = dir * 0.36;
      sLimb.material = mats.timber;
      sLimb.parent = holsterPivot;
    });
  }

  const pivotCount = (hasCloak ? 10 : 9) + (wingPivotL ? 2 : 0) + (holsterPivot ? 1 : 0);

  return {
    name,
    archetype,
    variant,
    root,
    pelvis,
    torso,
    head,
    shoulderL,
    shoulderR,
    weaponPivot,
    holsterPivot,
    hipL,
    hipR,
    cloakPivot,
    wingPivotL,
    wingPivotR,
    telegraphOrb,
    pivotCount,
    basePelvisY: legLen,
    baseWeaponPos,
    phase: opts.phase ?? 0,
    state: 'idle',
    attackTimer: 0,
    hitTimer: 0,
    lodAccum: 0,
    shadowMeshes,
    glowMeshes,
    dispose: () => {
      root.dispose(false, true);
    },
  };
}

export function triggerRigAttack(rig: CharacterRig, duration = 0.32): void {
  rig.attackTimer = Math.max(rig.attackTimer, duration);
}

export function triggerRigHit(rig: CharacterRig, duration = 0.28): void {
  rig.hitTimer = Math.max(rig.hitTimer, duration);
}

/**
 * Updates hierarchical pivots with smooth state blending and distance/offscreen LOD throttling.
 */
export function updateCharacterRig(rig: CharacterRig, ctx: RigUpdateContext): void {
  const {
    dt: rawDt,
    camPos,
    camForward,
    isPlayer = false,
    weaponHolstered = false,
    ignoreCulling = false,
    lodMode = 'auto',
  } = ctx;
  const dtRaw = Math.min(0.06, Math.max(0.001, rawDt));

  // Timers decay continuously even if a distant NPC skips bone posing this frame
  if (rig.attackTimer > 0) rig.attackTimer = Math.max(0, rig.attackTimer - dtRaw);
  if (rig.hitTimer > 0) rig.hitTimer = Math.max(0, rig.hitTimer - dtRaw);

  let effectiveState: RigState = ctx.state;
  if (rig.hitTimer > 0.001) {
    effectiveState = 'hit';
  } else if (rig.attackTimer > 0.001) {
    effectiveState = 'attack';
  }
  rig.state = effectiveState;

  let stepDt = dtRaw;
  let simplifiedIdle = false;

  if (!isPlayer && lodMode === 'auto' && camPos) {
    const dx = rig.root.position.x - camPos.x;
    const dy = rig.root.position.y - camPos.y;
    const dz = rig.root.position.z - camPos.z;
    const distSq = dx * dx + dy * dy + dz * dz;

    if (!ignoreCulling && camForward && distSq > CULL_MIN_DIST_SQ) {
      const invDist = 1 / Math.sqrt(distSq);
      const dot = (dx * camForward.x + dy * camForward.y + dz * camForward.z) * invDist;
      if (dot < -0.18) {
        return; // Behind camera frustum — skip rig updates to save mobile FPS
      }
    }

    if (distSq > MID_DIST_SQ) {
      if (effectiveState === 'idle') return; // Distant idle NPCs skip entirely
      rig.lodAccum += dtRaw;
      if (rig.lodAccum < 0.16) return;
      stepDt = rig.lodAccum;
      rig.lodAccum = 0;
      simplifiedIdle = true;
    } else if (distSq > NEAR_DIST_SQ) {
      rig.lodAccum += dtRaw;
      if (rig.lodAccum < 0.066) return;
      stepDt = rig.lodAccum;
      rig.lodAccum = 0;
      simplifiedIdle = effectiveState === 'idle';
    }
  }

  const speedFactor = ctx.speedFactor ?? 1;
  rig.phase +=
    stepDt *
    (effectiveState === 'climbing'
      ? Math.max(6.2, speedFactor * 8.5)
      : effectiveState === 'fly'
        ? 8.4
        : effectiveState === 'telegraph'
          ? 13.0
          : effectiveState === 'walk'
            ? Math.max(4.5, speedFactor * 6.8)
            : simplifiedIdle
              ? 1.0
              : 2.2);

  // Target pivot poses for each state
  let pelvisY = rig.basePelvisY;
  let pelvisRotY = 0;
  let torsoRotX = 0;
  let torsoRotY = 0;
  let torsoRotZ = 0;
  let headRotX = 0;
  let headRotY = 0;
  let shLRotX = 0;
  let shLRotY = 0;
  let shLRotZ = 0;
  let shRRotX = 0;
  let shRRotY = 0;
  let shRRotZ = 0;
  let hipLRotX = 0;
  let hipRRotX = 0;
  let cloakRotX = 0.14;
  let weaponOffsetZ = 0;
  let blendRate = 11.5;

  if (effectiveState === 'idle') {
    const breath = simplifiedIdle ? 0 : Math.sin(rig.phase);
    const sway = simplifiedIdle ? 0 : Math.sin(rig.phase * 0.55);
    pelvisY = rig.basePelvisY + breath * 0.022;
    torsoRotX = breath * 0.032;
    torsoRotY = sway * 0.04;
    headRotY = -sway * 0.08 + Math.sin(rig.phase * 0.35) * 0.05;
    shLRotX = breath * 0.03;
    shRRotX =
      isPlayer && !weaponHolstered
        ? -1.05
        : rig.archetype === 'artisan'
          ? -0.35 + breath * 0.08
          : -breath * 0.03;
    shLRotZ = -0.06;
    shRRotZ = 0.06;
    cloakRotX = 0.14 + breath * 0.045;
  } else if (effectiveState === 'walk') {
    const sw = Math.sin(rig.phase);
    const stride = Math.min(0.62, 0.42 + speedFactor * 0.14);
    hipLRotX = sw * stride;
    hipRRotX = -sw * stride;
    shLRotX = -sw * stride * 0.68;
    shRRotX = isPlayer && !weaponHolstered ? -1.08 + sw * 0.14 : sw * stride * 0.56;
    shLRotZ = -0.08;
    shRRotZ = 0.08;
    pelvisY = rig.basePelvisY + Math.abs(Math.cos(rig.phase)) * 0.045;
    pelvisRotY = sw * 0.07;
    torsoRotX = 0.08;
    torsoRotY = -sw * 0.11;
    headRotY = sw * 0.06;
    cloakRotX = 0.24 + Math.abs(sw) * 0.26;
  } else if (effectiveState === 'aim') {
    torsoRotY = -0.26;
    torsoRotX = 0.04;
    headRotY = 0.26;
    shRRotX = -1.35;
    shRRotY = -0.06;
    shLRotX = -1.16;
    shLRotY = 0.24;
    shLRotZ = -0.1;
    cloakRotX = 0.18;
    blendRate = 15;
  } else if (effectiveState === 'attack') {
    const kick = Math.sin(Math.min(1, rig.attackTimer / 0.26) * Math.PI);
    torsoRotX = -0.14 * kick;
    torsoRotY = -0.22 * (0.5 + 0.5 * kick);
    headRotY = 0.22;
    shRRotX = -1.42 - 0.36 * kick;
    shLRotX = -1.15 - 0.12 * kick;
    shLRotY = 0.2;
    weaponOffsetZ = -0.18 * kick;
    cloakRotX = 0.24 + 0.22 * kick;
    blendRate = 24;
  } else if (effectiveState === 'hit') {
    const stag = Math.min(1, rig.hitTimer / 0.22);
    pelvisY = rig.basePelvisY - 0.06 * stag;
    torsoRotX = -0.34 * stag;
    torsoRotZ = 0.22 * stag;
    headRotX = -0.25 * stag;
    headRotY = -0.3 * stag;
    shLRotX = -0.45 * stag;
    shRRotX = -0.35 * stag;
    shLRotZ = -0.48 * stag;
    shRRotZ = 0.48 * stag;
    hipLRotX = 0.18 * stag;
    hipRRotX = -0.2 * stag;
    cloakRotX = 0.45 * stag;
    blendRate = 26;
  } else if (effectiveState === 'climbing') {
    const sc = Math.sin(rig.phase);
    torsoRotX = 0.28 + Math.sin(rig.phase * 2) * 0.05;
    torsoRotZ = sc * 0.08;
    headRotX = -0.35;
    shLRotX = -1.75 + sc * 0.62;
    shRRotX = -1.75 - sc * 0.62;
    shLRotZ = -0.22;
    shRRotZ = 0.22;
    hipLRotX = -0.58 - sc * 0.42;
    hipRRotX = -0.58 + sc * 0.42;
    pelvisY = rig.basePelvisY + Math.abs(sc) * 0.06;
    blendRate = 16;
  } else if (effectiveState === 'telegraph') {
    const tremble = Math.sin(rig.phase * 2.1) * 0.05;
    torsoRotX = -0.24 + tremble;
    torsoRotY = 0.14;
    headRotX = 0.12;
    shLRotX = -2.15 + tremble;
    shRRotX = -2.35 - tremble;
    shLRotZ = -0.28;
    shRRotZ = 0.28;
    hipLRotX = -0.18;
    hipRRotX = 0.16;
    pelvisY = rig.basePelvisY + 0.08;
    cloakRotX = 0.36;
    blendRate = 18;
  } else if (effectiveState === 'fly') {
    torsoRotX = 0.36;
    headRotX = -0.28;
    shLRotX = -0.35;
    shRRotX = -0.35;
    shLRotZ = -0.45;
    shRRotZ = 0.45;
    hipLRotX = 0.58 + Math.sin(rig.phase * 0.5) * 0.12;
    hipRRotX = 0.58 - Math.sin(rig.phase * 0.5) * 0.12;
    pelvisY = rig.basePelvisY + Math.sin(rig.phase) * 0.1;
    blendRate = 12;
  }

  rig.pelvis.position.y = damp(rig.pelvis.position.y, pelvisY, blendRate, stepDt);
  rig.pelvis.rotation.y = damp(rig.pelvis.rotation.y, pelvisRotY, blendRate, stepDt);
  rig.torso.rotation.x = damp(rig.torso.rotation.x, torsoRotX, blendRate, stepDt);
  rig.torso.rotation.y = damp(rig.torso.rotation.y, torsoRotY, blendRate, stepDt);
  rig.torso.rotation.z = damp(rig.torso.rotation.z, torsoRotZ, blendRate, stepDt);
  rig.head.rotation.x = damp(rig.head.rotation.x, headRotX, blendRate, stepDt);
  rig.head.rotation.y = damp(rig.head.rotation.y, headRotY, blendRate, stepDt);
  rig.shoulderL.rotation.x = damp(rig.shoulderL.rotation.x, shLRotX, blendRate, stepDt);
  rig.shoulderL.rotation.y = damp(rig.shoulderL.rotation.y, shLRotY, blendRate, stepDt);
  rig.shoulderL.rotation.z = damp(rig.shoulderL.rotation.z, shLRotZ, blendRate, stepDt);
  rig.shoulderR.rotation.x = damp(rig.shoulderR.rotation.x, shRRotX, blendRate, stepDt);
  rig.shoulderR.rotation.y = damp(rig.shoulderR.rotation.y, shRRotY, blendRate, stepDt);
  rig.shoulderR.rotation.z = damp(rig.shoulderR.rotation.z, shRRotZ, blendRate, stepDt);
  rig.hipL.rotation.x = damp(rig.hipL.rotation.x, hipLRotX, blendRate, stepDt);
  rig.hipR.rotation.x = damp(rig.hipR.rotation.x, hipRRotX, blendRate, stepDt);
  rig.weaponPivot.position.z = damp(
    rig.weaponPivot.position.z,
    rig.baseWeaponPos.z + weaponOffsetZ,
    blendRate,
    stepDt,
  );
  if (rig.cloakPivot) {
    rig.cloakPivot.rotation.x = damp(rig.cloakPivot.rotation.x, cloakRotX, blendRate, stepDt);
  }
  if (rig.wingPivotL && rig.wingPivotR) {
    const flap = Math.sin(rig.phase * (effectiveState === 'telegraph' ? 1.4 : 1.0)) * 0.62;
    rig.wingPivotL.rotation.z = -0.15 + flap;
    rig.wingPivotR.rotation.z = 0.15 - flap;
  }
  if (rig.telegraphOrb) {
    const showTelegraph = effectiveState === 'telegraph';
    if (rig.telegraphOrb.isEnabled() !== showTelegraph) {
      rig.telegraphOrb.setEnabled(showTelegraph);
    }
    if (showTelegraph) {
      const pulse = 0.85 + Math.sin(rig.phase * 2.4) * 0.35;
      rig.telegraphOrb.scaling.setAll(pulse);
    }
  }
}
