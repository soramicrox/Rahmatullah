import {ArcRotateCamera} from '@babylonjs/core/Cameras/arcRotateCamera';
import {Color3, Color4} from '@babylonjs/core/Maths/math.color';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {LoadedGuardModel} from './character/GuardModelLoader';
import {loadGuardModel} from './character/GuardModelLoader';
import {GuardController} from './character/GuardController';
import {KingdomSimulation, type KingdomSnapshot} from './simulation/KingdomSimulation';

export type DefenseWeapon = 'Longbow' | 'Crossbow';
export interface DefenseHud {
  health: number;
  gold: number;
  wave: number;
  enemies: number;
  npcCount: number;
  weapon: DefenseWeapon;
  weaponLevel: number;
  kingdom: KingdomSnapshot;
  day: number;
  month: number;
  year: number;
  season: string;
  message: string;
  modelReady: boolean;
  gameOver: boolean;
}
interface Wraith {
  root: TransformNode;
  mesh: AbstractMesh;
  health: number;
  attackClock: number;
}
interface Projectile {
  mesh: AbstractMesh;
  direction: Vector3;
  life: number;
  damage: number;
}

interface KingdomNpc {
  role: 'castle guard' | 'farmer' | 'quartermaster';
  model: LoadedGuardModel;
  route: Vector3[];
  home: Vector3;
  speed: number;
  action: string;
  talkUntilHours: number;
}

const PLAYER_SAVE_KEY = 'empire-of-crowns-guard-v1';
const STARTING_GOLD = 0;

export class EmpireDefenseEngine {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly camera: ArcRotateCamera;
  readonly kingdom: KingdomSimulation;
  private readonly canvas: HTMLCanvasElement;
  private readonly mobile: boolean;
  private readonly onHud: (hud: DefenseHud) => void;
  private readonly onNotice: (message: string) => void;
  private guard: LoadedGuardModel | null = null;
  private controller: GuardController | null = null;
  private guardRoot: TransformNode | null = null;
  private readonly wraiths: Wraith[] = [];
  private readonly projectiles: Projectile[] = [];
  private readonly npcs: KingdomNpc[] = [];
  private readonly weaponMeshes = new Map<DefenseWeapon, AbstractMesh[]>();
  private readonly materialCache = new Map<string, StandardMaterial>();
  private wave = 0;
  private nextWaveAtHour = 20;
  private waveInProgress = false;
  private pendingSpawns = 0;
  private castleTier = 1;
  private weapon: DefenseWeapon = 'Longbow';
  private weaponLevel = 1;
  private weaponDamage = 42;
  private gold = STARTING_GOLD;
  private playerHealth = 100;
  private shotClock = 0;
  private hudClock = 0;
  private autosaveClock = 0;
  private savedPosition = {x: 0, y: 0, z: 2.2};
  private gameOver = false;
  private message = 'Report to the south wall. First watch begins soon.';
  private disposed = false;
  private lastMotion = '';
  private residentsReady = false;

  constructor(
    canvas: HTMLCanvasElement,
    onHud: (hud: DefenseHud) => void,
    onNotice: (message: string) => void,
    mode: 'new' | 'load' = 'load',
  ) {
    this.canvas = canvas;
    this.onHud = onHud;
    this.onNotice = onNotice;
    this.mobile = window.matchMedia('(pointer: coarse), (max-width: 760px)').matches;
    if (mode === 'new') {
      try {
        window.localStorage.removeItem(PLAYER_SAVE_KEY);
        window.localStorage.removeItem('empire-of-crowns-kingdom-v1');
      } catch {
        // A restricted browser storage mode must not prevent a new session.
      }
    }
    const playerSave = this.loadPlayerSave();
    this.kingdom = new KingdomSimulation();
    this.wave = playerSave.wave;
    this.playerHealth = playerSave.health;
    this.savedPosition = playerSave.position;
    this.gold = playerSave.gold;
    this.weaponLevel = playerSave.weaponLevel;
    this.weaponDamage = 42 + (this.weaponLevel - 1) * 18;
    this.weapon = playerSave.weapon;

    this.engine = new Engine(canvas, !this.mobile, {
      preserveDrawingBuffer: false,
      stencil: false,
      adaptToDeviceRatio: !this.mobile,
    });
    this.engine.setHardwareScalingLevel(this.mobile ? 1.5 : 1);
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.055, 0.08, 0.09, 1);
    this.scene.collisionsEnabled = false;
    this.camera = new ArcRotateCamera('guard-camera', -Math.PI / 2, 1.08, 8.5, new Vector3(0, 1.4, 0), this.scene);
    this.camera.lowerRadiusLimit = 4;
    this.camera.upperRadiusLimit = 12;
    this.camera.lowerBetaLimit = 0.45;
    this.camera.upperBetaLimit = 1.45;
    this.camera.wheelPrecision = 40;
    if (!this.mobile) this.camera.attachControl(canvas, true);

    new HemisphericLight('castle-ambient', new Vector3(0.1, 1, 0), this.scene).intensity = 0.78;
    const sun = new DirectionalLight('late-sun', new Vector3(-0.45, -1, 0.36), this.scene);
    sun.position = new Vector3(12, 20, -12);
    sun.intensity = 1.25;

    this.buildCastle();
    this.scene.onBeforeRenderObservable.add(this.update);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('keydown', this.onKeyDown);
    this.engine.runRenderLoop(() => {
      if (!this.disposed) this.scene.render();
    });
    window.addEventListener('resize', this.onResize);

    void Promise.all([this.loadGuard(), this.loadKingdomNpcs()]).then(() => {
      this.residentsReady = true;
      this.emitHud();
    });
    this.emitHud();
  }

  private material(name: string, color: Color3, roughness = 0.86): StandardMaterial {
    const cached = this.materialCache.get(name);
    if (cached) return cached;
    const material = new StandardMaterial(name, this.scene);
    material.diffuseColor = color;
    material.specularColor = new Color3(0.12, 0.12, 0.12);
    material.specularPower = Math.max(8, (1 - roughness) * 128);
    this.materialCache.set(name, material);
    return material;
  }

  private buildCastle(): void {
    const grass = this.material('courtyard-grass', new Color3(0.18, 0.24, 0.17));
    const ground = MeshBuilder.CreateBox('courtyard-ground', {width: 16, depth: 16, height: 0.5}, this.scene);
    ground.position.y = -0.28;
    ground.material = grass;

    const field = MeshBuilder.CreateGround('outer-field', {width: 100, height: 100, subdivisions: 2}, this.scene);
    field.position.y = -0.58;
    field.material = this.material('outer-field-mat', new Color3(0.12, 0.17, 0.13));

    const stone = this.material('weathered-limestone', new Color3(0.45, 0.43, 0.37));
    const shadowStone = this.material('dark-stone', new Color3(0.31, 0.30, 0.27));
    const wood = this.material('oak-gate', new Color3(0.23, 0.14, 0.08));
    const wallHeight = 3.1;

    // Walkable wall-top ring with an open south gate.
    const deckPieces = [
      {name: 'north-wall-walk', width: 17, depth: 2, x: 0, z: 8},
      {name: 'east-wall-walk', width: 2, depth: 17, x: 8, z: 0},
      {name: 'west-wall-walk', width: 2, depth: 17, x: -8, z: 0},
      {name: 'south-wall-left', width: 5, depth: 2, x: -6, z: -8},
      {name: 'south-wall-right', width: 5, depth: 2, x: 6, z: -8},
    ];
    for (const piece of deckPieces) {
      const deck = MeshBuilder.CreateBox(piece.name, {width: piece.width, depth: piece.depth, height: 0.38}, this.scene);
      deck.position.set(piece.x, wallHeight - 0.1, piece.z);
      deck.material = shadowStone;
      const body = MeshBuilder.CreateBox(piece.name + '-outer-face', {
        width: piece.width, depth: piece.depth, height: wallHeight,
      }, this.scene);
      body.position.set(piece.x, wallHeight / 2 - 0.08, piece.z);
      body.material = stone;
    }

    // Crenellations, towers, and a timber gate give the first slice its silhouette.
    for (let x = -7; x <= 7; x += 2) {
      for (const z of [-8.8, 8.8]) {
        if (z < 0 && Math.abs(x) < 4) continue;
        const merlon = MeshBuilder.CreateBox('wall-merlon', {width: 0.75, height: 0.8, depth: 0.55}, this.scene);
        merlon.position.set(x, 3.95, z);
        merlon.material = stone;
      }
    }
    for (let z = -6; z <= 6; z += 2) {
      for (const x of [-8.8, 8.8]) {
        const merlon = MeshBuilder.CreateBox('wall-merlon', {width: 0.55, height: 0.8, depth: 0.75}, this.scene);
        merlon.position.set(x, 3.95, z);
        merlon.material = stone;
      }
    }
    for (const x of [-8, 8]) {
      for (const z of [-8, 8]) {
        const tower = MeshBuilder.CreateCylinder('corner-tower', {height: 4.4, diameter: 3.5, tessellation: 8}, this.scene);
        tower.position.set(x, 1.85, z);
        tower.material = shadowStone;
        const roof = MeshBuilder.CreateCylinder('tower-roof', {height: 1.4, diameterTop: 0, diameterBottom: 3.2, tessellation: 8}, this.scene);
        roof.position.set(x, 4.75, z);
        roof.material = this.material('tower-roof-mat', new Color3(0.22, 0.16, 0.13));
      }
    }
    const gate = MeshBuilder.CreateBox('closed-oak-gate', {width: 5.7, height: 2.7, depth: 0.45}, this.scene);
    gate.position.set(0, 1.35, -8);
    gate.material = wood;
    for (const x of [-2.15, 2.15]) {
      const brace = MeshBuilder.CreateBox('gate-brace', {width: 0.16, height: 2.3, depth: 0.13}, this.scene);
      brace.position.set(x, 1.35, -7.72);
      brace.material = this.material('iron-gate-brace', new Color3(0.16, 0.17, 0.16));
    }

    // A broad stone ramp lets the guard walk from the yard up to the western wall.
    const ramp = MeshBuilder.CreateBox('wall-access-ramp', {width: 3.8, height: 0.34, depth: 2.4}, this.scene);
    ramp.position.set(-6.15, 1.55, 0);
    ramp.rotation.z = -0.69;
    ramp.material = stone;

    const brazierMat = this.material('brazier-bronze', new Color3(0.22, 0.15, 0.08));
    const flameMat = this.material('brazier-glow', new Color3(1, 0.42, 0.08));
    for (const x of [-7.8, 7.8]) {
      const brazier = MeshBuilder.CreateCylinder('wall-brazier', {height: 0.7, diameter: 0.55}, this.scene);
      brazier.position.set(x, 4.35, -8);
      brazier.material = brazierMat;
      const flame = MeshBuilder.CreateSphere('torch-flame', {diameter: 0.48}, this.scene);
      flame.position.set(x, 4.9, -8);
      flame.material = flameMat;
    }

    // A small working yard gives the guard NPCs readable places to visit.
    const timber = this.material('yard-timber', new Color3(0.25, 0.15, 0.08));
    const roof = this.material('yard-thatch', new Color3(0.36, 0.28, 0.15));
    const soil = this.material('garden-soil', new Color3(0.20, 0.13, 0.08));
    const crop = this.material('garden-crops', new Color3(0.24, 0.38, 0.18));
    const barracks = MeshBuilder.CreateBox('guard-barracks', {width: 3.8, height: 2.2, depth: 2.8}, this.scene);
    barracks.position.set(-4.2, 1.05, 4.7); barracks.material = shadowStone;
    const barracksRoof = MeshBuilder.CreateBox('guard-barracks-roof', {width: 4.2, height: 0.3, depth: 3.2}, this.scene);
    barracksRoof.position.set(-4.2, 2.3, 4.7); barracksRoof.material = roof;
    const barracksDoor = MeshBuilder.CreateBox('guard-barracks-door', {width: 0.9, height: 1.7, depth: 0.12}, this.scene);
    barracksDoor.position.set(-4.2, 0.85, 3.27); barracksDoor.material = timber;

    const workshop = MeshBuilder.CreateBox('quartermaster-workshop', {width: 3.0, height: 1.8, depth: 2.5}, this.scene);
    workshop.position.set(4.0, 0.85, -3.7); workshop.material = stone;
    const awning = MeshBuilder.CreateBox('market-awning', {width: 3.5, height: 0.18, depth: 2.9}, this.scene);
    awning.position.set(4.0, 1.9, -3.7); awning.rotation.x = 0.12; awning.material = roof;
    const counter = MeshBuilder.CreateBox('market-counter', {width: 2.3, height: 0.85, depth: 0.55}, this.scene);
    counter.position.set(4.0, 0.45, -2.15); counter.material = timber;
    const well = MeshBuilder.CreateCylinder('courtyard-well', {height: 0.85, diameter: 1.35, tessellation: 10}, this.scene);
    well.position.set(0.7, 0.39, -2.3); well.material = shadowStone;
    const wellRim = MeshBuilder.CreateCylinder('courtyard-well-rim', {height: 0.16, diameter: 1.55, tessellation: 10}, this.scene);
    wellRim.position.set(0.7, 0.9, -2.3); wellRim.material = stone;

    const garden = MeshBuilder.CreateBox('courtyard-kitchen-garden', {width: 3.0, height: 0.12, depth: 2.7}, this.scene);
    garden.position.set(3.8, 0.03, 4.5); garden.material = soil;
    for (let row = 0; row < 4; row += 1) {
      const cropRow = MeshBuilder.CreateBox('garden-row', {width: 0.08, height: 0.2, depth: 2.3}, this.scene);
      cropRow.position.set(2.75 + row * 0.7, 0.16, 4.5); cropRow.material = crop;
    }
    for (const [x, z] of [[-1.7, 4.8], [-1.0, 4.8], [-1.7, 5.5]]) {
      const crate = MeshBuilder.CreateBox('barracks-supply-crate', {width: 0.6, height: 0.55, depth: 0.6}, this.scene);
      crate.position.set(x, 0.28, z); crate.material = timber;
    }
  }

  private buildWeaponVisuals(root: TransformNode): void {
    const timber = this.material('guard-weapon-oak', new Color3(0.28, 0.14, 0.06), 0.62);
    const iron = this.material('guard-weapon-iron', new Color3(0.24, 0.27, 0.29), 0.38);
    const longbowRoot = new TransformNode('guard-longbow-root', this.scene);
    longbowRoot.parent = root;
    longbowRoot.position.set(0.48, 1.12, 0.28);
    const bowLimb = MeshBuilder.CreateTube('guard-longbow-limb', {
      path: [new Vector3(0, -0.62, 0), new Vector3(0.13, -0.45, 0), new Vector3(0.2, 0, 0), new Vector3(0.13, 0.45, 0), new Vector3(0, 0.62, 0)],
      radius: 0.035, tessellation: 7,
    }, this.scene);
    bowLimb.parent = longbowRoot; bowLimb.material = timber;
    const bowString = MeshBuilder.CreateTube('guard-longbow-string', {
      path: [new Vector3(0, -0.62, 0.01), new Vector3(-0.08, 0, 0.01), new Vector3(0, 0.62, 0.01)],
      radius: 0.006, tessellation: 4,
    }, this.scene);
    bowString.parent = longbowRoot; bowString.material = iron;

    const crossbowRoot = new TransformNode('guard-crossbow-root', this.scene);
    crossbowRoot.parent = root;
    crossbowRoot.position.set(0.48, 1.12, 0.28);
    const stock = MeshBuilder.CreateBox('guard-crossbow-stock', {width: 0.12, height: 0.68, depth: 0.12}, this.scene);
    stock.parent = crossbowRoot; stock.material = timber;
    const limbs = MeshBuilder.CreateTube('guard-crossbow-limbs', {
      path: [new Vector3(-0.36, 0.08, 0), new Vector3(0, 0.17, 0), new Vector3(0.36, 0.08, 0)],
      radius: 0.035, tessellation: 6,
    }, this.scene);
    limbs.parent = crossbowRoot; limbs.material = iron;
    const string = MeshBuilder.CreateTube('guard-crossbow-string', {
      path: [new Vector3(-0.36, 0.08, 0.01), new Vector3(0, 0.17, 0.01), new Vector3(0.36, 0.08, 0.01)],
      radius: 0.006, tessellation: 4,
    }, this.scene);
    string.parent = crossbowRoot; string.material = iron;
    this.weaponMeshes.set('Longbow', [bowLimb, bowString]);
    this.weaponMeshes.set('Crossbow', [stock, limbs, string]);
    this.setActiveWeaponVisual();
  }

  private setActiveWeaponVisual(): void {
    for (const [weapon, meshes] of this.weaponMeshes) {
      for (const mesh of meshes) mesh.setEnabled(weapon === this.weapon);
    }
  }

  private async loadKingdomNpcs(): Promise<void> {
    const definitions: Array<{role: KingdomNpc['role']; home: Vector3; route: Vector3[]; speed: number}> = [
      {role: 'castle guard', home: new Vector3(-6.2, 3, 6.2), route: [new Vector3(-6.2, 3, 6.2), new Vector3(5.8, 3, 6.2), new Vector3(7.7, 3, -5.5), new Vector3(-7.7, 3, -5.5)], speed: 1.25},
      {role: 'farmer', home: new Vector3(3.1, 0, 4.3), route: [new Vector3(3.1, 0, 4.3), new Vector3(4.7, 0, 4.3), new Vector3(4.7, 0, 5.5), new Vector3(3.1, 0, 5.5)], speed: 0.9},
      {role: 'quartermaster', home: new Vector3(3.2, 0, -2.4), route: [new Vector3(3.2, 0, -2.4), new Vector3(4.6, 0, -2.4), new Vector3(4.6, 0, -4.5), new Vector3(3.2, 0, -4.5)], speed: 0.85},
    ];
    const residentLimit = this.mobile ? 2 : definitions.length;
    for (const definition of definitions.slice(0, residentLimit)) {
      try {
        const model = await loadGuardModel(this.scene, {
          url: '/assets/empire-of-crowns/characters/guard/EmpireGuard_Base.glb',
          name: 'kingdom-' + definition.role.replace(/ /g, '-'),
          scale: 1,
        });
        if (this.disposed) { model.dispose(); return; }
        model.root.position.copyFrom(definition.home);
        model.playAnimation('idle', true);
        this.npcs.push({...definition, model, action: 'idle', talkUntilHours: 0});
      } catch (error) {
        this.onNotice('A kingdom resident could not enter the scene: ' + (error instanceof Error ? error.message : 'GLB load failed'));
      }
    }
  }

  private updateKingdomNpcs(totalHours: number, dt: number): void {
    const hour = totalHours % 24;
    for (let i = 0; i < this.npcs.length; i += 1) {
      const npc = this.npcs[i];
      const working = npc.role === 'castle guard' ? hour >= 5 && hour < 23
        : npc.role === 'farmer' ? hour >= 6 && hour < 18
          : hour >= 8 && hour < 21;
      const routeIndex = Math.floor((totalHours + i * 2) / 8) % npc.route.length;
      const goal = working ? npc.route[routeIndex] : npc.home;
      const delta = goal.subtract(npc.model.root.position); delta.y = 0;
      const distance = delta.length();
      const speaking = totalHours < npc.talkUntilHours;
      let action = speaking ? 'talk' : 'idle';
      if (!speaking && distance > 0.28) {
        delta.normalize(); npc.model.root.position.addInPlace(delta.scale(npc.speed * dt));
        npc.model.root.rotation.y = Math.atan2(delta.x, delta.z);
        action = 'walk';
      } else if (!speaking && working && npc.role === 'farmer') action = 'carry';
      else if (!speaking && working && npc.role === 'quartermaster') action = 'interact';
      if (action !== npc.action) {
        npc.action = action;
        npc.model.playAnimation(action, true, 1);
      }
    }
  }

  private async loadGuard(): Promise<void> {
    try {
      const guard = await loadGuardModel(this.scene, {
        url: '/assets/empire-of-crowns/characters/guard/EmpireGuard_Base.glb',
        name: 'empire-castle-guard',
        scale: 1,
      });
      if (this.disposed) {
        guard.dispose();
        return;
      }
      this.guard = guard;
      this.guardRoot = guard.root;
      guard.root.position.set(this.savedPosition.x, this.savedPosition.y, this.savedPosition.z);
      this.buildWeaponVisuals(guard.root);
      this.camera.setTarget(new Vector3(this.savedPosition.x, 1.35, this.savedPosition.z));
      guard.playAnimation('idle', true);
      this.controller = new GuardController({
        scene: this.scene,
        engine: this.engine,
        characterRoot: guard.root,
        camera: this.camera,
        bounds: {minX: -9.1, maxX: 9.1, minZ: -9.1, maxZ: 9.1},
        canMoveTo: (x, z, currentY) => this.canGuardMove(x, z, currentY),
        groundHeight: (x, z, currentY) => this.groundHeight(x, z, currentY),
        onMotion: (motion) => this.playMotion(motion),
      });
      this.message = 'Guard on duty. The kingdom will keep moving while you fight.';
      this.onNotice(this.message);
      this.emitHud();
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'unknown loading error';
      this.message = 'Guard model could not load. Check that the GLB asset is available.';
      this.onNotice(this.message + ' ' + detail);
      this.emitHud();
    }
  }

  private applyCastleGrowth(tier: number): void {
    const stone = this.material(`autonomous-expansion-stone-${tier}`, new Color3(0.48, 0.45, 0.38));
    const roof = this.material(`autonomous-expansion-roof-${tier}`, new Color3(0.23, 0.16, 0.13));
    if (tier === 2) {
      const keep = MeshBuilder.CreateBox('new-north-keep', {width: 4.2, height: 3.8, depth: 3.2}, this.scene);
      keep.position.set(0, 1.9, 3.8);
      keep.material = stone;
      const cap = MeshBuilder.CreateCylinder('new-keep-roof', {height: 1.5, diameterTop: 0, diameterBottom: 4.6, tessellation: 4}, this.scene);
      cap.position.set(0, 4.55, 3.8);
      cap.material = roof;
    } else if (tier === 3) {
      const tower = MeshBuilder.CreateCylinder('new-central-watchtower', {height: 6.3, diameter: 2.5, tessellation: 8}, this.scene);
      tower.position.set(0, 4.2, 5.1);
      tower.material = stone;
      const cap = MeshBuilder.CreateCylinder('new-watchtower-roof', {height: 1.7, diameterTop: 0, diameterBottom: 2.9, tessellation: 8}, this.scene);
      cap.position.set(0, 8.15, 5.1);
      cap.material = roof;
    } else {
      const x = tier === 4 ? -4.2 : 4.2;
      const hall = MeshBuilder.CreateBox(`new-castle-wing-${tier}`, {width: 2.4, height: 3.1, depth: 3.4}, this.scene);
      hall.position.set(x, 1.55, 3.2);
      hall.material = stone;
      const cap = MeshBuilder.CreateBox(`new-castle-wing-roof-${tier}`, {width: 2.7, height: 0.4, depth: 3.8}, this.scene);
      cap.position.set(x, 3.3, 3.2);
      cap.material = roof;
    }
  }

  private canGuardMove(x: number, z: number, currentY: number): boolean {
    const inCourtyard = Math.abs(x) <= 7.1 && Math.abs(z) <= 7.1;
    const onRamp = x >= -8.1 && x <= -4.0 && Math.abs(z) <= 1.45;
    const onWallWalk = currentY >= 2.35 && (
      (Math.abs(x) >= 7.0 && Math.abs(x) <= 9.1 && Math.abs(z) <= 9.1) ||
      (Math.abs(z) >= 7.0 && Math.abs(z) <= 9.1 && Math.abs(x) <= 9.1)
    );
    const insideRect = (cx: number, cz: number, halfX: number, halfZ: number) =>
      Math.abs(x - cx) < halfX && Math.abs(z - cz) < halfZ;
    const blockedByYardProps = currentY < 1.25 && (
      insideRect(-4.2, 4.7, 1.95, 1.5) ||
      insideRect(4.0, -3.7, 1.55, 1.3) ||
      insideRect(4.0, -2.15, 1.25, 0.38) ||
      Math.hypot(x - 0.7, z + 2.3) < 0.88 ||
      insideRect(3.8, 4.5, 1.55, 1.4) ||
      insideRect(-1.35, 5.15, 0.75, 0.75)
    );
    return !blockedByYardProps && (inCourtyard || onRamp || onWallWalk);
  }

  private groundHeight(x: number, z: number, currentY: number): number {
    const rampZ = Math.abs(z) <= 1.35;
    if (rampZ && x >= -7.9 && x <= -4.2) {
      const t = Math.max(0, Math.min(1, (-x - 4.2) / 3.7));
      return 3.0 * t;
    }
    const onWallWalk =
      (Math.abs(x) >= 7.0 && Math.abs(x) <= 9.1 && Math.abs(z) <= 9.1) ||
      (Math.abs(z) >= 7.0 && Math.abs(z) <= 9.1 && Math.abs(x) <= 9.1);
    if (onWallWalk) return currentY >= 2.55 ? 3.0 : 0;
    return 0;
  }

  private playMotion(motion: 'idle' | 'walk' | 'run' | 'jump'): void {
    if (!this.guard || this.lastMotion === motion) return;
    this.lastMotion = motion;
    const animationName = motion === 'jump' ? 'jump_air' : motion;
    if (!this.guard.playAnimation(animationName, motion !== 'jump', motion === 'run' ? 1.08 : 1)) {
      if (motion !== 'jump') this.guard.playAnimation('idle', true);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() === 'f') this.interactWithNearestNpc();
  };

  interactWithNearestNpc(): void {
    if (!this.guardRoot || this.gameOver) return;
    let nearest: KingdomNpc | null = null;
    let nearestDistance = 2.6;
    for (const npc of this.npcs) {
      const distance = Vector3.Distance(this.guardRoot.position, npc.model.root.position);
      if (distance < nearestDistance) { nearest = npc; nearestDistance = distance; }
    }
    if (!nearest) {
      this.message = 'No resident is close enough to hear you.';
      this.onNotice(this.message);
      return;
    }
    nearest.talkUntilHours = this.kingdom.snapshot.totalHours + 2.5;
    nearest.action = 'talk';
    nearest.model.playAnimation('talk', false, 1);
    this.message = nearest.role === 'farmer'
      ? 'The farmer reports the kitchen garden is growing; the realm harvests on its own schedule.'
      : nearest.role === 'quartermaster'
        ? 'The quartermaster keeps supplies moving. Use earned coins to improve your weapon or help repair the wall.'
        : 'The castle guard reports the wall watch is active. Keep the gate clear when a wave arrives.';
    this.onNotice(this.message);
  }

  private readonly onPointerDown = (event: PointerEvent) => {
    if (event.button === 0 && !this.gameOver) this.fire();
  };

  setTouchMove(x: number, y: number): void {
    this.controller?.setTouchMove(x, y);
  }

  jump(): void {
    this.controller?.jump();
  }

  lookTouch(deltaX: number, deltaY: number): void {
    if (this.disposed) return;
    this.camera.alpha -= deltaX * 0.006;
    this.camera.beta = Math.max(this.camera.lowerBetaLimit ?? 0.45, Math.min(this.camera.upperBetaLimit ?? 1.45, this.camera.beta + deltaY * 0.006));
  }

  fire(): void {
    if (this.disposed || this.gameOver || !this.guardRoot || this.shotClock > 0) return;
    this.shotClock = this.weapon === 'Longbow' ? 0.62 : 1.05;
    const direction = this.camera.getTarget().subtract(this.camera.position).normalize();
    const origin = this.guardRoot.position.add(new Vector3(0, 1.42, 0)).add(direction.scale(0.75));
    const bolt = MeshBuilder.CreateCylinder('guard-arrow', {
      height: this.weapon === 'Longbow' ? 0.75 : 0.95,
      diameterTop: 0.025,
      diameterBottom: 0.055,
      tessellation: 5,
    }, this.scene);
    bolt.position.copyFrom(origin);
    bolt.lookAt(origin.add(direction));
    bolt.material = this.material('arrow-steel', new Color3(0.72, 0.63, 0.42), 0.35);
    const arrowSpeed = this.weapon === 'Longbow' ? 25 : 19;
    this.projectiles.push({mesh: bolt, direction: direction.scale(arrowSpeed), life: 1.5, damage: this.weaponDamage});
  }

  selectWeapon(weapon: DefenseWeapon): void {
    this.weapon = weapon;
    this.setActiveWeaponVisual();
    this.savePlayerState();
    this.emitHud();
  }

  buyUpgrade(): boolean {
    const cost = 100 * this.weaponLevel;
    if (this.gold < cost || this.weaponLevel >= 5) return false;
    this.gold -= cost;
    this.weaponLevel += 1;
    this.weaponDamage += 18;
    this.savePlayerState();
    this.message = `${this.weapon} upgraded to level ${this.weaponLevel}.`;
    this.onNotice(this.message);
    this.emitHud();
    return true;
  }

  repairCastle(): boolean {
    const cost = 60;
    if (this.gold < cost || this.kingdom.snapshot.defense >= 100) return false;
    this.gold -= cost;
    this.kingdom.restoreDefense(14);
    this.savePlayerState();
    this.message = 'The quartermaster paid the masons to repair the wall.';
    this.onNotice(this.message);
    this.emitHud();
    return true;
  }

  private startWave(): void {
    this.wave += 1;
    this.waveInProgress = true;
    this.message = `Wave ${this.wave}: cinder wraiths are approaching the south gate.`;
    this.onNotice(this.message);
    const count = 3 + Math.min(7, this.wave);
    this.pendingSpawns = count;
    for (let i = 0; i < count; i += 1) {
      window.setTimeout(() => {
        if (!this.disposed && this.waveInProgress) this.spawnWraith(i);
      }, i * 680);
    }
    this.nextWaveAtHour = this.kingdom.snapshot.totalHours + 46 + Math.min(20, this.wave * 2);
  }

  private spawnWraith(index: number): void {
    this.pendingSpawns = Math.max(0, this.pendingSpawns - 1);
    const root = new TransformNode('cinder-wraith', this.scene);
    root.position.set((index % 5 - 2) * 2.4, 0.8, -19 - Math.floor(index / 5) * 2);
    const bodyMat = this.material('wraith-ash', new Color3(0.14, 0.13, 0.18), 0.3);
    const eyeMat = this.material('wraith-ember', new Color3(1, 0.15, 0.035), 0.2);
    const body = MeshBuilder.CreateSphere('wraith-core', {diameter: 1.2, segments: 10}, this.scene);
    body.parent = root;
    body.position.y = 0.45;
    body.material = bodyMat;
    for (const sign of [-1, 1]) {
      const horn = MeshBuilder.CreateCylinder('wraith-spur', {height: 0.75, diameterTop: 0, diameterBottom: 0.22, tessellation: 5}, this.scene);
      horn.parent = root;
      horn.position.set(sign * 0.42, 1.0, 0.02);
      horn.rotation.z = sign * -0.5;
      horn.material = bodyMat;
      const eye = MeshBuilder.CreateSphere('wraith-eye', {diameter: 0.12}, this.scene);
      eye.parent = root;
      eye.position.set(sign * 0.2, 0.62, 0.52);
      eye.material = eyeMat;
    }
    this.wraiths.push({root, mesh: body, health: 82 + this.wave * 8, attackClock: 0});
  }

  private readonly update = (): void => {
    if (this.disposed) return;
    const dt = Math.min(this.engine.getDeltaTime() / 1000, 0.05);
    if (dt <= 0) return;
    this.shotClock = Math.max(0, this.shotClock - dt);
    this.autosaveClock += dt;
    if (this.autosaveClock >= 20) { this.autosaveClock = 0; this.savePlayerState(); }

    const snapshot = this.kingdom.advance(dt);
    this.updateKingdomNpcs(snapshot.totalHours, dt);
    if (snapshot.totalHours >= this.nextWaveAtHour && !this.waveInProgress && !this.gameOver) {
      this.startWave();
    }
    if (snapshot.castleTier !== this.castleTier) {
      const oldTier = this.castleTier;
      this.castleTier = snapshot.castleTier;
      for (let tier = oldTier + 1; tier <= snapshot.castleTier; tier += 1) {
        this.applyCastleGrowth(tier);
      }
      this.onNotice(`The realm has expanded the castle to tier ${snapshot.castleTier} without your command.`);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const projectile = this.projectiles[i];
      projectile.mesh.position.addInPlace(projectile.direction.scale(dt));
      projectile.life -= dt;
      let hit = false;
      for (let j = this.wraiths.length - 1; j >= 0; j -= 1) {
        const wraith = this.wraiths[j];
        if (Vector3.Distance(projectile.mesh.position, wraith.root.position.add(new Vector3(0, 0.7, 0))) < 0.85) {
          wraith.health -= projectile.damage;
          hit = true;
          if (wraith.health <= 0) this.killWraith(j);
          break;
        }
      }
      if (hit || projectile.life <= 0) {
        projectile.mesh.dispose();
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.wraiths.length - 1; i >= 0; i -= 1) {
      const wraith = this.wraiths[i];
      wraith.attackClock -= dt;
      const playerTarget = this.guardRoot?.position.add(new Vector3(0, 0.7, 0));
      const playerInReach = Boolean(playerTarget && Vector3.Distance(wraith.root.position, playerTarget) < 2.4);
      const target = playerInReach && playerTarget ? playerTarget : new Vector3(0, 0.8, -7.1);
      const direction = target.subtract(wraith.root.position);
      direction.y = 0;
      const distance = direction.length();
      if (distance > 0.6) {
        direction.normalize();
        wraith.root.position.addInPlace(direction.scale((1.05 + this.wave * 0.035) * dt));
        wraith.root.position.y = 0.8 + Math.sin(performance.now() / 260 + i) * 0.12;
      } else if (wraith.attackClock <= 0) {
        wraith.attackClock = 1.5;
        if (playerInReach && this.guardRoot) {
          this.playerHealth = Math.max(0, this.playerHealth - 18);
          if (this.playerHealth <= 0) {
            this.playerHealth = 72;
            this.guardRoot.position.set(0, 0, 2.2);
            this.camera.setTarget(new Vector3(0, 1.35, 2.2));
            this.message = 'You fell defending the gate and returned to the inner yard.';
          } else this.message = 'A wraith struck you. Break its approach before it reaches the gate.';
          this.onNotice(this.message);
        } else {
          this.kingdom.damageCastle(3 + Math.floor(this.wave / 3));
          this.message = 'A wraith struck the gate. Defend the wall before the defenses fail.';
          this.onNotice(this.message);
          if (this.kingdom.snapshot.defense <= 0) {
            this.gameOver = true;
            this.message = 'The south gate has fallen. The kingdom survived, but your watch is over.';
            this.onNotice(this.message);
          }
        }
      }
    }

    if (this.waveInProgress && this.wraiths.length === 0 && this.pendingSpawns === 0) {
      this.waveInProgress = false;
      const reward = 35 + this.wave * 12;
      this.gold += reward;
      this.kingdom.addDefenseReward(40 + this.wave * 10, 5);
      this.savePlayerState();
      this.message = `Wave ${this.wave} repelled. You earned ${reward} coins.`;
      this.onNotice(this.message);
      this.nextWaveAtHour = this.kingdom.snapshot.totalHours + 34 + Math.min(this.wave * 2, 20);
    }

    this.hudClock += dt;
    if (this.hudClock >= 0.15) {
      this.hudClock = 0;
      this.emitHud();
    }
  };

  private killWraith(index: number): void {
    this.wraiths[index].root.dispose(false, true);
    this.wraiths.splice(index, 1);
    const reward = 20;
    this.gold += reward;
    this.kingdom.addDefenseReward(8, 1);
    this.savePlayerState();
    this.message = `Cinder wraith banished. +${reward} coins.`;
    this.onNotice(this.message);
  }

  private emitHud(): void {
    const hud: DefenseHud = {
      health: this.playerHealth,
      gold: this.gold,
      wave: this.wave,
      enemies: this.wraiths.length,
      npcCount: this.npcs.length,
      weapon: this.weapon,
      weaponLevel: this.weaponLevel,
      kingdom: this.kingdom.snapshot,
      day: this.kingdom.day,
      month: this.kingdom.month,
      year: this.kingdom.year,
      season: this.kingdom.season,
      message: this.message,
      modelReady: Boolean(this.guard) && this.residentsReady,
      gameOver: this.gameOver,
    };
    this.onHud(hud);
  }

  private loadPlayerSave(): {gold: number; weaponLevel: number; weapon: DefenseWeapon; health: number; wave: number; position: {x: number; y: number; z: number}} {
    try {
      const raw = window.localStorage.getItem(PLAYER_SAVE_KEY);
      if (!raw) return {gold: STARTING_GOLD, weaponLevel: 1, weapon: 'Longbow', health: 100, wave: 0, position: {x: 0, y: 0, z: 2.2}};
      const saved = JSON.parse(raw) as Partial<{gold: number; weaponLevel: number; weapon: DefenseWeapon; health: number; wave: number; position: {x: number; y: number; z: number}}>;
      if (typeof saved.gold !== 'number') {
        const legacyGold = Number(raw);
        return {gold: Number.isFinite(legacyGold) ? legacyGold : STARTING_GOLD, weaponLevel: 1, weapon: 'Longbow', health: 100, wave: 0, position: {x: 0, y: 0, z: 2.2}};
      }
      return {
        gold: Math.max(0, saved.gold),
        weaponLevel: Math.max(1, Math.min(5, saved.weaponLevel ?? 1)),
        weapon: saved.weapon === 'Crossbow' ? 'Crossbow' : 'Longbow',
        health: Math.max(1, Math.min(100, saved.health ?? 100)),
        wave: Math.max(0, saved.wave ?? 0),
        position: saved.position ?? {x: 0, y: 0, z: 2.2},
      };
    } catch {
      return {gold: STARTING_GOLD, weaponLevel: 1, weapon: 'Longbow', health: 100, wave: 0, position: {x: 0, y: 0, z: 2.2}};
    }
  }

  private savePlayerState(): void {
    try {
      window.localStorage.setItem(PLAYER_SAVE_KEY, JSON.stringify({
        gold: this.gold,
        weaponLevel: this.weaponLevel,
        weapon: this.weapon,
        health: this.playerHealth,
        wave: this.wave,
        position: this.guardRoot ? {x: this.guardRoot.position.x, y: this.guardRoot.position.y, z: this.guardRoot.position.z} : this.savedPosition,
      }));
    } catch {
      // Play remains available when local storage is disabled.
    }
  }

  private readonly onResize = (): void => this.engine.resize();

  dispose(): void {
    if (this.disposed) return;
    this.savePlayerState();
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('keydown', this.onKeyDown);
    this.controller?.dispose();
    this.guard?.dispose();
    for (const npc of this.npcs) npc.model.dispose();
    this.npcs.length = 0;
    this.scene.onBeforeRenderObservable.removeCallback(this.update);
    this.engine.stopRenderLoop();
    this.scene.dispose();
    this.engine.dispose();
  }
}
