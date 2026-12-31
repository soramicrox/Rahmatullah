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

export type RigState = 'idle' | 'walk' | 'aim' | 'attack' | 'hit';

export interface CharacterRig {
  name: string;
  archetype: RigArchetype;
  root: TransformNode;
  pelvis: TransformNode;
  torso: TransformNode;
  head: TransformNode;
  shoulderL: TransformNode;
  shoulderR: TransformNode;
  weaponPivot: TransformNode;
  hipL: TransformNode;
  hipR: TransformNode;
  cloakPivot: TransformNode | null;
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
  const s = opts.scale ?? 1;
  const isHeavy = archetype === 'player_guard' || archetype === 'soldier' || archetype === 'enemy_rival';
  const hasCloak = archetype === 'player_guard' || archetype === 'soldier' || archetype === 'enemy_rival';

  const legLen = (isHeavy ? 0.78 : archetype === 'enemy' ? 0.74 : 0.64) * s;
  const legW = (isHeavy ? 0.22 : 0.18) * s;
  const hipX = (isHeavy ? 0.15 : 0.12) * s;
  const torsoH = (isHeavy ? 0.74 : archetype === 'enemy' ? 0.84 : 0.82) * s;
  const torsoW = (isHeavy ? 0.6 : archetype === 'enemy' ? 0.64 : 0.5) * s;
  const torsoD = (isHeavy ? 0.37 : archetype === 'enemy' ? 0.42 : 0.32) * s;
  const armLen = (isHeavy ? 0.58 : 0.54) * s;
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
    [-0.12 * s, 0.12 * s].forEach((ex, i) => {
      const eye = MeshBuilder.CreateBox(`${name}-eye-${i}`, {width: 0.09 * s, height: 0.05 * s, depth: 0.06 * s}, scene);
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

  const pivotCount = hasCloak ? 10 : 9;

  return {
    name,
    archetype,
    root,
    pelvis,
    torso,
    head,
    shoulderL,
    shoulderR,
    weaponPivot,
    hipL,
    hipR,
    cloakPivot,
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
  const {dt: rawDt, camPos, camForward, isPlayer = false, ignoreCulling = false, lodMode = 'auto'} = ctx;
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
    (effectiveState === 'walk'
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
    shRRotX = isPlayer ? -1.05 : rig.archetype === 'artisan' ? -0.35 + breath * 0.08 : -breath * 0.03;
    shLRotZ = -0.06;
    shRRotZ = 0.06;
    cloakRotX = 0.14 + breath * 0.045;
  } else if (effectiveState === 'walk') {
    const sw = Math.sin(rig.phase);
    const stride = Math.min(0.62, 0.42 + speedFactor * 0.14);
    hipLRotX = sw * stride;
    hipRRotX = -sw * stride;
    shLRotX = -sw * stride * 0.68;
    shRRotX = isPlayer ? -1.08 + sw * 0.14 : sw * stride * 0.56;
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
}
