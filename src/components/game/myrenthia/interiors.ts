import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Color3} from '@babylonjs/core/Maths/math.color';
import type {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Scene} from '@babylonjs/core/scene';
import {KINGDOM_LAYOUT} from './constants';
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
  market: {
    id: 'market',
    label: 'Market Hall',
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

export const INTERIOR_ORDER: readonly InteriorId[] = [
  'home',
  'blacksmith',
  'tavern',
  'inn',
  'hospital',
  'market',
  'keep',
] as const;

export interface BuiltInteriors {
  rooms: Map<InteriorId, TransformNode>;
  dispose: () => void;
}

export function buildAllInteriors(
  scene: Scene,
  mats: MyrenthiaMaterials,
  glowMeshes: Set<Mesh>,
): BuiltInteriors {
  const rooms = new Map<InteriorId, TransformNode>();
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
    parent: TransformNode,
    tag: string,
    x: number,
    z: number,
    rotY: number,
    tunic: StandardMaterial,
  ) => {
    const root = new TransformNode(tag, parent.getScene());
    root.position.set(x, 0, z);
    root.rotation.y = rotY;
    root.parent = parent;

    const ll = MeshBuilder.CreateBox(`${tag}-ll`, {width: 0.19, height: 0.64, depth: 0.19}, scene);
    ll.position.set(-0.12, 0.32, 0);
    ll.material = mats.timberDark;
    ll.parent = root;

    const lr = MeshBuilder.CreateBox(`${tag}-lr`, {width: 0.19, height: 0.64, depth: 0.19}, scene);
    lr.position.set(0.12, 0.32, 0);
    lr.material = mats.timberDark;
    lr.parent = root;

    const body = MeshBuilder.CreateCylinder(
      `${tag}-b`,
      {diameterTop: 0.48, diameterBottom: 0.62, height: 0.9, tessellation: 6},
      scene,
    );
    body.position.y = 0.98;
    body.material = tunic;
    body.parent = root;

    const head = MeshBuilder.CreateSphere(`${tag}-h`, {diameter: 0.36, segments: 6}, scene);
    head.position.y = 1.58;
    head.material = mats.skin;
    head.parent = root;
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

    addNpc(r, 'npc-int-blacksmith', 0.6, -2.7, 0, mats.ironMetal as unknown as StandardMaterial);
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

    addNpc(r, 'npc-int-tavern', 0, -2.9, 0, mats.awningGold as unknown as StandardMaterial);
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

    addNpc(r, 'npc-int-inn', 2.4, -2.85, 0, mats.awningBlue as unknown as StandardMaterial);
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

    addNpc(r, 'npc-int-doctor', 0, -2.75, 0, doctorRobe);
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

    addNpc(r, 'npc-int-market', 0, -2.75, 0, mats.awningGold as unknown as StandardMaterial);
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

    addNpc(r, 'npc-int-steward', 0, -2.35, 0, rugRed);
  }

  return {
    rooms,
    dispose: () => {
      for (const m of extraMats) m.dispose();
    },
  };
}
