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
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode';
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
  weapon: DefenseWeapon;
  weaponLevel: number;
  kingdom: KingdomSnapshot;
  day: number;
  month: number;
  year: number;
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

const PLAYER_SAVE_KEY = 'empire-of-crowns-guard-v1';
const STARTING_GOLD = 0;

export class EmpireDefenseEngine {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly camera: ArcRotateCamera;
  readonly kingdom = new KingdomSimulation();
  private readonly canvas: HTMLCanvasElement;
  private readonly onHud: (hud: DefenseHud) => void;
  private readonly onNotice: (message: string) => void;
  private guard: LoadedGuardModel | null = null;
  private controller: GuardController | null = null;
  private guardRoot: TransformNode | null = null;
  private readonly wraiths: Wraith[] = [];
  private readonly projectiles: Projectile[] = [];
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
  private gameOver = false;
  private message = 'Report to the south wall. First watch begins soon.';
  private disposed = false;
  private lastMotion = '';

  constructor(
    canvas: HTMLCanvasElement,
    onHud: (hud: DefenseHud) => void,
    onNotice: (message: string) => void,
  ) {
    this.canvas = canvas;
    this.onHud = onHud;
    this.onNotice = onNotice;
    const playerSave = this.loadPlayerSave();
    this.gold = playerSave.gold;
    this.weaponLevel = playerSave.weaponLevel;
    this.weaponDamage = 42 + (this.weaponLevel - 1) * 18;
    this.weapon = playerSave.weapon;

    this.engine = new Engine(canvas, true, {preserveDrawingBuffer: false, stencil: true, adaptToDeviceRatio: true});
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.055, 0.08, 0.09, 1);
    this.scene.collisionsEnabled = false;
    this.camera = new ArcRotateCamera('guard-camera', -Math.PI / 2, 1.08, 8.5, new Vector3(0, 1.4, 0), this.scene);
    this.camera.lowerRadiusLimit = 4;
    this.camera.upperRadiusLimit = 12;
    this.camera.lowerBetaLimit = 0.45;
    this.camera.upperBetaLimit = 1.45;
    this.camera.wheelPrecision = 40;
    this.camera.attachControl(canvas, true);

    new HemisphericLight('castle-ambient', new Vector3(0.1, 1, 0), this.scene).intensity = 0.78;
    const sun = new DirectionalLight('late-sun', new Vector3(-0.45, -1, 0.36), this.scene);
    sun.position = new Vector3(12, 20, -12);
    sun.intensity = 1.25;

    this.buildCastle();
    this.scene.onBeforeRenderObservable.add(this.update);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.engine.runRenderLoop(() => {
      if (!this.disposed) this.scene.render();
    });
    window.addEventListener('resize', this.onResize);

    void this.loadGuard();
    this.emitHud();
  }

  private material(name: string, color: Color3, roughness = 0.86): StandardMaterial {
    const material = new StandardMaterial(name, this.scene);
    material.diffuseColor = color;
    material.specularColor = new Color3(0.12, 0.12, 0.12);
    material.specularPower = Math.max(8, (1 - roughness) * 128);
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
      guard.root.position.set(0, 0, 2.2);
      this.camera.setTarget(new Vector3(0, 1.35, 2.2));
      guard.playAnimation('idle', true);
      this.controller = new GuardController({
        scene: this.scene,
        engine: this.engine,
        characterRoot: guard.root,
        camera: this.camera,
        bounds: {minX: -9.1, maxX: 9.1, minZ: -9.1, maxZ: 9.1},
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

  private readonly onPointerDown = (event: PointerEvent) => {
    if (event.button === 0 && !this.gameOver) this.fire();
  };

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

    const snapshot = this.kingdom.advance(dt);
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
      const target = new Vector3(0, 0.8, -7.1);
      const direction = target.subtract(wraith.root.position);
      direction.y = 0;
      const distance = direction.length();
      if (distance > 0.6) {
        direction.normalize();
        wraith.root.position.addInPlace(direction.scale((1.05 + this.wave * 0.035) * dt));
        wraith.root.position.y = 0.8 + Math.sin(performance.now() / 260 + i) * 0.12;
      } else if (wraith.attackClock <= 0) {
        wraith.attackClock = 1.5;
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
      weapon: this.weapon,
      weaponLevel: this.weaponLevel,
      kingdom: this.kingdom.snapshot,
      day: this.kingdom.day,
      month: this.kingdom.month,
      year: this.kingdom.year,
      message: this.message,
      modelReady: Boolean(this.guard),
      gameOver: this.gameOver,
    };
    this.onHud(hud);
  }

  private loadPlayerSave(): {gold: number; weaponLevel: number; weapon: DefenseWeapon} {
    try {
      const raw = window.localStorage.getItem(PLAYER_SAVE_KEY);
      if (!raw) return {gold: STARTING_GOLD, weaponLevel: 1, weapon: 'Longbow'};
      const saved = JSON.parse(raw) as Partial<{gold: number; weaponLevel: number; weapon: DefenseWeapon}>;
      if (typeof saved.gold !== 'number') {
        const legacyGold = Number(raw);
        return {gold: Number.isFinite(legacyGold) ? legacyGold : STARTING_GOLD, weaponLevel: 1, weapon: 'Longbow'};
      }
      return {
        gold: Math.max(0, saved.gold),
        weaponLevel: Math.max(1, Math.min(5, saved.weaponLevel ?? 1)),
        weapon: saved.weapon === 'Crossbow' ? 'Crossbow' : 'Longbow',
      };
    } catch {
      return {gold: STARTING_GOLD, weaponLevel: 1, weapon: 'Longbow'};
    }
  }

  private savePlayerState(): void {
    try {
      window.localStorage.setItem(PLAYER_SAVE_KEY, JSON.stringify({
        gold: this.gold,
        weaponLevel: this.weaponLevel,
        weapon: this.weapon,
      }));
    } catch {
      // Play remains available when local storage is disabled.
    }
  }

  private readonly onResize = (): void => this.engine.resize();

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.controller?.dispose();
    this.guard?.dispose();
    this.scene.onBeforeRenderObservable.removeCallback(this.update);
    this.engine.stopRenderLoop();
    this.scene.dispose();
    this.engine.dispose();
  }
}
