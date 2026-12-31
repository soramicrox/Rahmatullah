import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Color3} from '@babylonjs/core/Maths/math.color';
import type {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Scene} from '@babylonjs/core/scene';
import {createCharacterRig, type CharacterRig} from './characterRig';
import {KINGDOM_LAYOUT} from './constants';
import type {SolidCollider} from './collision';
import type {MyrenthiaMaterials} from './proceduralTextures';
import type {ActiveLandmark, InteriorId} from './types';

export interface InteriorSpec {
  id: InteriorId;
  label: string;
  centerX: number;
  centerZ: number;
  halfW: number;
  halfD: number;
  /** Spawn inside room when entering through the outdoor doorway */
  enterLocalX: number;
  enterLocalZ: number;
  enterYaw: number;
  /** Outdoor doorway trigger & return position when exiting */
  doorX: number;
  doorZ: number;
  exitYaw: number;
  /** Local spot inside the room for the primary NPC/bed interaction */
  interactLocalX: number;
  interactLocalZ: number;
  interactLandmark: ActiveLandmark;
  interactLabel: string;
  /** Local spot inside the room for the door back outside */
  exitDoorLocalX: number;
  exitDoorLocalZ: number;
  /** Local spot for optional sleep wake-up inside Guard House */
  wakeLocalX?: number;
  wakeLocalZ?: number;
  wakeYaw?: number;
}

const INTERIOR_Z = 220;
const ROOM_SPACING = 45;

export const INTERIOR_SPECS: Record<InteriorId, InteriorSpec> = {
  home: {
    id: 'home',
    label: 'Guard House',
    centerX: 0 * ROOM_SPACING,
    centerZ: INTERIOR_Z,
    halfW: 5.2,
    halfD: 4.3,
    enterLocalX: 0,
    enterLocalZ: 2.9,
    enterYaw: Math.PI,
    doorX: KINGDOM_LAYOUT.homeDoor.x,
    doorZ: KINGDOM_LAYOUT.homeDoor.z,
    exitYaw: Math.PI / 2,
    interactLocalX: -2.8,
    interactLocalZ: -2.0,
    interactLandmark: 'home',
    interactLabel: 'Bed',
    exitDoorLocalX: 0,
    exitDoorLocalZ: 3.95,
    wakeLocalX: -1.4,
    wakeLocalZ: -1.4,
    wakeYaw: Math.PI / 2,
  },
  blacksmith: {
    id: 'blacksmith',
    label: 'Blacksmith',
    centerX: 1 * ROOM_SPACING,
    centerZ: INTERIOR_Z,
    halfW: 5.2,
    halfD: 4.3,
    enterLocalX: 0,
    enterLocalZ: 2.9,
    enterYaw: Math.PI,
    doorX: KINGDOM_LAYOUT.forgeSpot.x,
    doorZ: KINGDOM_LAYOUT.forgeSpot.z,
    exitYaw: -Math.PI / 2,
    interactLocalX: 0,
    interactLocalZ: -0.9,
    interactLandmark: 'blacksmith',
    interactLabel: 'Blacksmith',
    exitDoorLocalX: 0,
    exitDoorLocalZ: 3.95,
  },
  tavern: {
    id: 'tavern',
    label: 'Tavern & Bar',
    centerX: 2 * ROOM_SPACING,
    centerZ: INTERIOR_Z,
    halfW: 5.8,
    halfD: 4.6,
    enterLocalX: 0,
    enterLocalZ: 3.2,
    enterYaw: Math.PI,
    doorX: KINGDOM_LAYOUT.tavernDoor.x,
    doorZ: KINGDOM_LAYOUT.tavernDoor.z,
    exitYaw: Math.PI,
    interactLocalX: 0,
    interactLocalZ: -1.0,
    interactLandmark: 'tavern',
    interactLabel: 'Bartender',
    exitDoorLocalX: 0,
    exitDoorLocalZ: 4.2,
  },
  inn: {
    id: 'inn',
    label: "Traveler's Inn",
    centerX: 3 * ROOM_SPACING,
    centerZ: INTERIOR_Z,
    halfW: 5.5,
    halfD: 4.5,
    enterLocalX: 0,
    enterLocalZ: 3.0,
    enterYaw: Math.PI,
    doorX: KINGDOM_LAYOUT.innDoor.x,
    doorZ: KINGDOM_LAYOUT.innDoor.z,
    exitYaw: Math.PI,
    interactLocalX: 2.4,
    interactLocalZ: -1.2,
    interactLandmark: 'inn',
    interactLabel: 'Innkeeper',
    exitDoorLocalX: 0,
    exitDoorLocalZ: 4.1,
  },
  hospital: {
    id: 'hospital',
    label: 'Hospital',
    centerX: 4 * ROOM_SPACING,
    centerZ: INTERIOR_Z,
    halfW: 5.6,
    halfD: 4.5,
    enterLocalX: 0,
    enterLocalZ: 3.0,
    enterYaw: Math.PI,
    doorX: KINGDOM_LAYOUT.hospitalDoor.x,
    doorZ: KINGDOM_LAYOUT.hospitalDoor.z,
    exitYaw: 0,
    interactLocalX: 0,
    interactLocalZ: -0.9,
    interactLandmark: 'hospital',
    interactLabel: 'Doctor',
    exitDoorLocalX: 0,
    exitDoorLocalZ: 4.1,
  },
  // Retired interior: open-air Market Stall opens the Shop UI directly outdoors.
  // Retained solely as the safe outdoor fallback coordinate (doorX/doorZ) for legacy exits.
  market: {
    id: 'market',
    label: 'Market Stall',
    centerX: 5 * ROOM_SPACING,
    centerZ: INTERIOR_Z,
    halfW: 5.6,
    halfD: 4.4,
    enterLocalX: 0,
    enterLocalZ: 2.9,
    enterYaw: Math.PI,
    doorX: KINGDOM_LAYOUT.marketDoor.x,
    doorZ: KINGDOM_LAYOUT.marketDoor.z,
    exitYaw: 0,
    interactLocalX: 0,
    interactLocalZ: -0.9,
    interactLandmark: 'market',
    interactLabel: 'Merchant',
    exitDoorLocalX: 0,
    exitDoorLocalZ: 4.0,
  },
  keep: {
    id: 'keep',
    label: "Lord's Keep",
    centerX: 6 * ROOM_SPACING,
    centerZ: INTERIOR_Z,
    halfW: 6.4,
    halfD: 5.6,
    enterLocalX: 0,
    enterLocalZ: 4.0,
    enterYaw: Math.PI,
    doorX: KINGDOM_LAYOUT.keepEntry.x,
    doorZ: KINGDOM_LAYOUT.keepEntry.z,
    exitYaw: 0,
    interactLocalX: 0,
    interactLocalZ: -1.6,
    interactLandmark: 'keep',
    interactLabel: 'Steward',
    exitDoorLocalX: 0,
    exitDoorLocalZ: 5.1,
  },
};

// Only enclosed buildings with proper interiors allow "Enter".
// Outdoor market stalls ('market') trigger direct in-place "Shop" interactions.
export const INTERIOR_ORDER: readonly InteriorId[] = [
  'home',
  'blacksmith',
  'tavern',
  'inn',
  'hospital',
  'keep',
] as const;

/** Local-space solid colliders inside each interior room (circle for pillars/tables/barrels, AABB for furniture/walls). */
export const INTERIOR_COLLIDERS: Record<InteriorId, readonly SolidCollider[]> = {
  home: [
    {kind: 'aabb', minX: -3.98, maxX: -2.42, minZ: -3.68, maxZ: -1.32, label: 'home-bed'},
    {kind: 'aabb', minX: -1.9, maxX: -0.7, minZ: -3.86, maxZ: -3.14, label: 'home-chest'},
    {kind: 'aabb', minX: 1.3, maxX: 3.5, minZ: -1.0, maxZ: 0.2, label: 'home-table'},
    {kind: 'aabb', minX: 1.5, maxX: 3.7, minZ: -4.55, maxZ: -3.45, label: 'home-hearth'},
  ],
  blacksmith: [
    {kind: 'aabb', minX: -4.6, maxX: -1.8, minZ: -4.5, maxZ: -3.05, label: 'bs-furnace'},
    {kind: 'aabb', minX: -2.95, maxX: -2.05, minZ: -1.85, maxZ: -1.35, label: 'bs-anvil'},
    {kind: 'aabb', minX: -1.6, maxX: 2.8, minZ: -2.2, maxZ: -1.2, label: 'bs-counter'},
  ],
  tavern: [
    {kind: 'aabb', minX: -3.1, maxX: 3.1, minZ: -2.33, maxZ: -1.27, label: 'tv-bar'},
    {kind: 'circle', x: -3.4, z: 1.2, radius: 0.85, label: 'tv-table-w'},
    {kind: 'circle', x: 3.4, z: 1.2, radius: 0.85, label: 'tv-table-e'},
    {kind: 'circle', x: -2.4, z: -4.0, radius: 0.45, label: 'tv-barrel-0'},
    {kind: 'circle', x: -1.2, z: -4.0, radius: 0.45, label: 'tv-barrel-1'},
    {kind: 'circle', x: 1.2, z: -4.0, radius: 0.45, label: 'tv-barrel-2'},
    {kind: 'circle', x: 2.4, z: -4.0, radius: 0.45, label: 'tv-barrel-3'},
  ],
  inn: [
    {kind: 'aabb', minX: -4.38, maxX: -2.82, minZ: -3.78, maxZ: -1.42, label: 'in-bed-1'},
    {kind: 'aabb', minX: -4.38, maxX: -2.82, minZ: -0.38, maxZ: 1.98, label: 'in-bed-2'},
    {kind: 'aabb', minX: 0.8, maxX: 4.0, minZ: -2.3, maxZ: -1.3, label: 'in-desk'},
  ],
  hospital: [
    {kind: 'aabb', minX: -4.58, maxX: -3.02, minZ: -2.78, maxZ: -0.42, label: 'hs-bed-1'},
    {kind: 'aabb', minX: 3.02, maxX: 4.58, minZ: -2.78, maxZ: -0.42, label: 'hs-bed-2'},
    {kind: 'aabb', minX: -1.8, maxX: 1.8, minZ: -2.2, maxZ: -1.2, label: 'hs-desk'},
  ],
  market: [
    {kind: 'aabb', minX: -2.4, maxX: 2.4, minZ: -2.25, maxZ: -1.15, label: 'mk-counter'},
    {kind: 'aabb', minX: -4.45, maxX: -3.35, minZ: -3.65, maxZ: -2.55, label: 'mk-crate-0'},
    {kind: 'aabb', minX: -3.65, maxX: -2.55, minZ: -3.95, maxZ: -2.85, label: 'mk-crate-1'},
    {kind: 'aabb', minX: 3.35, maxX: 4.45, minZ: -3.55, maxZ: -2.45, label: 'mk-crate-2'},
    {kind: 'aabb', minX: 3.15, maxX: 4.25, minZ: -2.35, maxZ: -1.25, label: 'mk-crate-3'},
  ],
  keep: [
    {kind: 'circle', x: -3.8, z: -2.0, radius: 0.48, label: 'kp-pillar-nw'},
    {kind: 'circle', x: -3.8, z: 1.8, radius: 0.48, label: 'kp-pillar-sw'},
    {kind: 'circle', x: 3.8, z: -2.0, radius: 0.48, label: 'kp-pillar-ne'},
    {kind: 'circle', x: 3.8, z: 1.8, radius: 0.48, label: 'kp-pillar-se'},
    {kind: 'aabb', minX: -2.2, maxX: 2.2, minZ: -5.2, maxZ: -2.8, label: 'kp-dais-throne'},
  ],
};

export interface BuiltInteriors {
  rooms: Map<InteriorId, TransformNode>;
  npcRigs: Map<InteriorId, CharacterRig[]>;
  dispose: () => void;
}

export function buildAllInteriors(
  scene: Scene,
  mats: MyrenthiaMaterials,
  glowMeshes: Set<Mesh>,
): BuiltInteriors {
  const rooms = new Map<InteriorId, TransformNode>();
  const npcRigs = new Map<InteriorId, CharacterRig[]>();
  const extraMats: StandardMaterial[] = [];

  const mkMat = (
    name: string,
    diffuse: [number, number, number],
    emissive?: [number, number, number],
  ) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = new Color3(diffuse[0], diffuse[1], diffuse[2]);
    if (emissive) {
      m.emissiveColor = new Color3(emissive[0], emissive[1], emissive[2]);
    }
    m.freeze();
    extraMats.push(m);
    return m;
  };

  const linenWhite = mkMat('int-linen', [0.92, 0.9, 0.85]);
  const rugRed = mkMat('int-rug-red', [0.58, 0.16, 0.14]);
  const rugBlue = mkMat('int-rug-blue', [0.18, 0.3, 0.56]);
  const crossGreen = mkMat('int-cross-green', [0.22, 0.72, 0.42], [0.1, 0.48, 0.26]);
  const potionGreen = mkMat('int-pot-green', [0.28, 0.92, 0.54], [0.16, 0.72, 0.38]);
  const potionGold = mkMat('int-pot-gold', [0.98, 0.78, 0.26], [0.76, 0.55, 0.12]);
  const doctorRobe = mkMat('int-doc-robe', [0.88, 0.92, 0.9]);
  const paleStone = mkMat('int-pale-stone', [0.76, 0.78, 0.76]);
  const matWelcome = mkMat('int-mat-welcome', [0.56, 0.4, 0.22]);

  const addNpc = (
    roomId: InteriorId,
    parent: TransformNode,
    tag: string,
    x: number,
    z: number,
    rotY: number,
    tunic: StandardMaterial,
    hasTool: 'hammer' | 'none' = 'none',
  ) => {
    const rig = createCharacterRig({
      name: tag,
      scene,
      mats,
      archetype: 'artisan',
      parent,
      tunicMat: tunic,
      hasTool,
      phase: x * 0.7 + z * 0.4,
    });
    rig.root.position.set(x, 0, z);
    rig.root.rotation.y = rotY;
    const list = npcRigs.get(roomId) ?? [];
    list.push(rig);
    npcRigs.set(roomId, list);
  };

  const addBed = (parent: TransformNode, tag: string, x: number, z: number, sheet: StandardMaterial) => {
    const frame = MeshBuilder.CreateBox(`${tag}-f`, {width: 1.55, height: 0.42, depth: 2.35}, scene);
    frame.position.set(x, 0.21, z);
    frame.material = mats.timberDark;
    frame.parent = parent;

    const mattress = MeshBuilder.CreateBox(`${tag}-m`, {width: 1.4, height: 0.24, depth: 2.18}, scene);
    mattress.position.set(x, 0.5, z);
    mattress.material = sheet;
    mattress.parent = parent;

    const pillow = MeshBuilder.CreateBox(`${tag}-p`, {width: 0.9, height: 0.18, depth: 0.45}, scene);
    pillow.position.set(x, 0.68, z - 0.72);
    pillow.material = linenWhite;
    pillow.parent = parent;
  };

  const addRoomShell = (
    spec: InteriorSpec,
    floorMat: typeof mats.timber | StandardMaterial,
    wallMat: typeof mats.plaster | typeof mats.stoneWall | StandardMaterial,
  ): TransformNode => {
    const root = new TransformNode(`interior-${spec.id}`, scene);
    root.position.set(spec.centerX, 0, spec.centerZ);

    const w = (spec.halfW + 0.6) * 2;
    const d = (spec.halfD + 0.6) * 2;
    const h = 4.6;

    const floor = MeshBuilder.CreateBox(`int-fl-${spec.id}`, {width: w, height: 0.25, depth: d}, scene);
    floor.position.y = -0.125;
    floor.material = floorMat;
    floor.parent = root;

    // North, West, East, South walls
    const back = MeshBuilder.CreateBox(`int-wn-${spec.id}`, {width: w, height: h, depth: 0.4}, scene);
    back.position.set(0, h / 2, -d / 2);
    back.material = wallMat;
    back.parent = root;

    const front = MeshBuilder.CreateBox(`int-ws-${spec.id}`, {width: w, height: h, depth: 0.4}, scene);
    front.position.set(0, h / 2, d / 2);
    front.material = wallMat;
    front.parent = root;

    const left = MeshBuilder.CreateBox(`int-ww-${spec.id}`, {width: 0.4, height: h, depth: d}, scene);
    left.position.set(-w / 2, h / 2, 0);
    left.material = wallMat;
    left.parent = root;

    const right = MeshBuilder.CreateBox(`int-we-${spec.id}`, {width: 0.4, height: h, depth: d}, scene);
    right.position.set(w / 2, h / 2, 0);
    right.material = wallMat;
    right.parent = root;

    // Ceiling beams (open upper air so chase camera never hits an opaque lid!)
    [-1.8, 1.8].forEach((bz, i) => {
      const beam = MeshBuilder.CreateBox(`int-bm-${spec.id}-${i}`, {width: w, height: 0.24, depth: 0.3}, scene);
      beam.position.set(0, h - 0.1, bz);
      beam.material = mats.timberDark;
      beam.parent = root;
    });

    // Exit door on South wall (+Z) + doormat
    const door = MeshBuilder.CreateBox(`int-door-${spec.id}`, {width: 1.9, height: 2.8, depth: 0.25}, scene);
    door.position.set(0, 1.4, d / 2 - 0.24);
    door.material = mats.timberDark;
    door.parent = root;

    const mat = MeshBuilder.CreateBox(`int-mat-${spec.id}`, {width: 2.1, height: 0.06, depth: 1.15}, scene);
    mat.position.set(0, 0.03, spec.exitDoorLocalZ - 0.15);
    mat.material = matWelcome;
    mat.parent = root;

    // Warm glowing wall lamps flanking the north wall
    [-spec.halfW + 1.4, spec.halfW - 1.4].forEach((lx, i) => {
      const lamp = MeshBuilder.CreateSphere(`int-lamp-${spec.id}-${i}`, {diameter: 0.36, segments: 6}, scene);
      lamp.position.set(lx, 2.7, -d / 2 + 0.45);
      lamp.material = mats.lampGlass;
      lamp.parent = root;
      glowMeshes.add(lamp);
    });

    root.setEnabled(false);
    rooms.set(spec.id, root);
    return root;
  };

  // 1. Guard House (home) — Bed (Sleep & Save / Sleep no save / Save only), hearth, table & chest
  {
    const r = addRoomShell(INTERIOR_SPECS.home, mats.timber, mats.plaster);
    const rug = MeshBuilder.CreateBox('hm-rug', {width: 4.2, height: 0.05, depth: 3.4}, scene);
    rug.position.set(0.4, 0.025, 0.2);
    rug.material = rugRed;
    rug.parent = r;

    addBed(r, 'hm-bed', -3.2, -2.5, rugBlue);

    const chest = MeshBuilder.CreateBox('hm-chest', {width: 1.2, height: 0.65, depth: 0.72}, scene);
    chest.position.set(-1.3, 0.325, -3.5);
    chest.material = mats.timberDark;
    chest.parent = r;

    const table = MeshBuilder.CreateBox('hm-tbl', {width: 2.2, height: 0.82, depth: 1.2}, scene);
    table.position.set(2.4, 0.41, -0.4);
    table.material = mats.timber;
    table.parent = r;

    const hearth = MeshBuilder.CreateBox('hm-hrth', {width: 2.2, height: 2.1, depth: 0.9}, scene);
    hearth.position.set(2.6, 1.05, -4.1);
    hearth.material = mats.stoneDark;
    hearth.parent = r;
    const fire = MeshBuilder.CreateSphere('hm-fire', {diameter: 0.56, segments: 6}, scene);
    fire.position.set(2.6, 0.5, -3.55);
    fire.material = mats.flame;
    fire.parent = r;
    glowMeshes.add(fire);
  }

  // 2. Blacksmith — Forge furnace, anvil, weapon counter, Blacksmith NPC
  {
    const r = addRoomShell(INTERIOR_SPECS.blacksmith, mats.stoneDark, mats.stoneWall);
    const furnace = MeshBuilder.CreateBox('bs-furn', {width: 2.8, height: 2.4, depth: 1.4}, scene);
    furnace.position.set(-3.2, 1.2, -3.8);
    furnace.material = mats.stoneDark;
    furnace.parent = r;
    const coals = MeshBuilder.CreateBox('bs-coal', {width: 1.2, height: 0.5, depth: 0.35}, scene);
    coals.position.set(-3.2, 0.85, -3.05);
    coals.material = mats.flame;
    coals.parent = r;
    glowMeshes.add(coals);

    const anvil = MeshBuilder.CreateBox('bs-anv', {width: 0.9, height: 0.8, depth: 0.5}, scene);
    anvil.position.set(-2.5, 0.4, -1.6);
    anvil.material = mats.ironMetal;
    anvil.parent = r;

    const counter = MeshBuilder.CreateBox('bs-cnt', {width: 4.4, height: 1.0, depth: 1.0}, scene);
    counter.position.set(0.6, 0.5, -1.7);
    counter.material = mats.timberDark;
    counter.parent = r;

    addNpc('blacksmith', r, 'npc-int-blacksmith', 0.6, -2.7, 0, mats.ironMetal as unknown as StandardMaterial, 'hammer');
  }

  // 3. Tavern & Bar — Long bar counter, ale barrels, tables, Bartender NPC
  {
    const r = addRoomShell(INTERIOR_SPECS.tavern, mats.timber, mats.plaster);
    const bar = MeshBuilder.CreateBox('tv-bar', {width: 6.2, height: 1.06, depth: 1.05}, scene);
    bar.position.set(0, 0.53, -1.8);
    bar.material = mats.timberDark;
    bar.parent = r;

    [-2.4, -1.2, 1.2, 2.4].forEach((bx, i) => {
      const barrel = MeshBuilder.CreateCylinder(
        `tv-brl-${i}`,
        {diameter: 0.85, height: 1.2, tessellation: 8},
        scene,
      );
      barrel.position.set(bx, 0.6, -4.0);
      barrel.material = mats.timberDark;
      barrel.parent = r;
    });

    [-3.4, 3.4].forEach((tx, i) => {
      const tbl = MeshBuilder.CreateCylinder(
        `tv-tbl-${i}`,
        {diameter: 1.65, height: 0.78, tessellation: 8},
        scene,
      );
      tbl.position.set(tx, 0.39, 1.2);
      tbl.material = mats.timber;
      tbl.parent = r;
    });

    addNpc('tavern', r, 'npc-int-tavern', 0, -2.9, 0, mats.awningGold as unknown as StandardMaterial);
  }

  // 4. Traveler's Inn — Reception desk, 2 guest beds, blue rug, Innkeeper NPC
  {
    const r = addRoomShell(INTERIOR_SPECS.inn, mats.timber, mats.plaster);
    const rug = MeshBuilder.CreateBox('in-rug', {width: 4.0, height: 0.05, depth: 3.6}, scene);
    rug.position.set(0, 0.025, 0.4);
    rug.material = rugBlue;
    rug.parent = r;

    addBed(r, 'in-b1', -3.6, -2.6, linenWhite);
    addBed(r, 'in-b2', -3.6, 0.8, rugRed);

    const desk = MeshBuilder.CreateBox('in-dsk', {width: 3.2, height: 1.0, depth: 1.0}, scene);
    desk.position.set(2.4, 0.5, -1.8);
    desk.material = mats.timberDark;
    desk.parent = r;

    addNpc('inn', r, 'npc-int-inn', 2.4, -2.85, 0, mats.awningBlue as unknown as StandardMaterial);
  }

  // 5. Hospital / Infirmary — Clean pale floor, emerald cross, 2 patient beds, potion shelf, Doctor NPC
  {
    const r = addRoomShell(INTERIOR_SPECS.hospital, paleStone, paleStone);
    // Emerald cross emblem on north wall
    const cv = MeshBuilder.CreateBox('hs-cv', {width: 0.42, height: 1.4, depth: 0.14}, scene);
    cv.position.set(0, 3.0, -4.8);
    cv.material = crossGreen;
    cv.parent = r;
    const ch = MeshBuilder.CreateBox('hs-ch', {width: 1.4, height: 0.42, depth: 0.14}, scene);
    ch.position.set(0, 3.0, -4.8);
    ch.material = crossGreen;
    ch.parent = r;
    glowMeshes.add(cv);
    glowMeshes.add(ch);

    addBed(r, 'hs-b1', -3.8, -1.6, linenWhite);
    addBed(r, 'hs-b2', 3.8, -1.6, linenWhite);

    const desk = MeshBuilder.CreateBox('hs-dsk', {width: 3.6, height: 0.98, depth: 1.0}, scene);
    desk.position.set(0, 0.49, -1.7);
    desk.material = mats.timber;
    desk.parent = r;

    // Glowing medicine bottles on the counter
    [-0.9, -0.45, 0.45, 0.9].forEach((px, i) => {
      const pot = MeshBuilder.CreateCylinder(
        `hs-pot-${i}`,
        {diameter: 0.24, height: 0.36, tessellation: 6},
        scene,
      );
      pot.position.set(px, 1.16, -1.65);
      pot.material = i % 2 === 0 ? potionGreen : potionGold;
      pot.parent = r;
      glowMeshes.add(pot);
    });

    addNpc('hospital', r, 'npc-int-doctor', 0, -2.75, 0, doctorRobe);
  }

  // 6. Market Hall — Supply crates, merchant counter, Merchant NPC
  {
    const r = addRoomShell(INTERIOR_SPECS.market, mats.timber, mats.plaster);
    const cnt = MeshBuilder.CreateBox('mk-cnt', {width: 4.8, height: 1.0, depth: 1.1}, scene);
    cnt.position.set(0, 0.5, -1.7);
    cnt.material = mats.timber;
    cnt.parent = r;

    [
      [-3.9, -3.1],
      [-3.1, -3.4],
      [3.9, -3.0],
      [3.7, -1.8],
    ].forEach(([cx, cz], i) => {
      const crate = MeshBuilder.CreateBox(`mk-cr-${i}`, {width: 1.1, height: 1.0, depth: 1.1}, scene);
      crate.position.set(cx, 0.5, cz);
      crate.material = i % 2 === 0 ? mats.hay : mats.timberDark;
      crate.parent = r;
    });

    addNpc('market', r, 'npc-int-market', 0, -2.75, 0, mats.awningGold as unknown as StandardMaterial);
  }

  // 7. Lord's Keep / Great Hall — Crimson carpet, pillars, raised stone throne, Steward NPC
  {
    const r = addRoomShell(INTERIOR_SPECS.keep, mats.stoneDark, mats.stoneWall);
    const carpet = MeshBuilder.CreateBox('kp-crp', {width: 2.8, height: 0.05, depth: 9.2}, scene);
    carpet.position.set(0, 0.025, 0.4);
    carpet.material = rugRed;
    carpet.parent = r;

    [-3.8, 3.8].forEach((px) => {
      [-2.0, 1.8].forEach((pz) => {
        const col = MeshBuilder.CreateCylinder(
          `kp-col-${px}-${pz}`,
          {diameter: 0.85, height: 4.5, tessellation: 8},
          scene,
        );
        col.position.set(px, 2.25, pz);
        col.material = mats.stoneWall;
        col.parent = r;
      });
    });

    const dais = MeshBuilder.CreateBox('kp-dais', {width: 4.4, height: 0.45, depth: 2.4}, scene);
    dais.position.set(0, 0.225, -4.0);
    dais.material = mats.stoneDark;
    dais.parent = r;

    const throne = MeshBuilder.CreateBox('kp-throne', {width: 1.2, height: 1.9, depth: 0.9}, scene);
    throne.position.set(0, 1.2, -4.3);
    throne.material = mats.timberDark;
    throne.parent = r;

    addNpc('keep', r, 'npc-int-steward', 0, -2.35, 0, rugRed);
  }

  return {
    rooms,
    npcRigs,
    dispose: () => {
      npcRigs.forEach((list) => list.forEach((rig) => rig.dispose()));
      for (const m of extraMats) m.dispose();
    },
  };
}
