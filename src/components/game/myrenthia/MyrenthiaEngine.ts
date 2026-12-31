import '@babylonjs/core/Culling/ray';
import {ArcRotateCamera} from '@babylonjs/core/Cameras/arcRotateCamera';
import {Engine} from '@babylonjs/core/Engines/engine';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {PointLight} from '@babylonjs/core/Lights/pointLight';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Color3, Color4} from '@babylonjs/core/Maths/math.color';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import type {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {Scene} from '@babylonjs/core/scene';
import {
  playBowRelease,
  playCastleExpand,
  playCoinReward,
  playEnemyHit,
  playGateImpact,
  playWaveHorn,
} from './audio';
import {
  CASTLE_LAYOUT,
  GATE_REPAIR_AMOUNT,
  GATE_REPAIR_COST,
  SEASON_VISUALS,
  WEAPONS,
  getCastleTierSpec,
  getUpgradeCost,
  getWeaponCooldown,
  getWeaponDamage,
} from './constants';
import {KingdomSimulation} from './kingdomSim';
import {createMyrenthiaMaterials, type MyrenthiaMaterials} from './proceduralTextures';
import type {
  MyrenthiaHudSnapshot,
  MyrenthiaSaveData,
  Season,
  WeaponId,
} from './types';

interface Projectile {
  mesh: Mesh;
  velocity: Vector3;
  gravityScale: number;
  damage: number;
  fromAlly: boolean;
  life: number;
}

interface EnemyEntity {
  id: number;
  root: TransformNode;
  body: Mesh;
  hpBarBg: Mesh;
  hpBarFill: Mesh;
  kind: 'scout' | 'brute' | 'hulker';
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  gold: number;
  attackCooldown: number;
  phase: number;
  hitFlash: number;
  radius: number;
  targetX: number;
}

interface Spark {
  mesh: Mesh;
  velocity: Vector3;
  life: number;
  maxLife: number;
}

interface AlliedArcher {
  root: TransformNode;
  fireCooldown: number;
  slotX: number;
}

interface DustMote {
  mesh: Mesh;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  baseScale: number;
}

const GAMEPLAY_CAM_ALPHA = -Math.PI / 2;
const GAMEPLAY_CAM_BETA = 1.19;
const GAMEPLAY_CAM_RADIUS = 7.8;
const INTRO_LERP_DURATION = 1.5;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpAngle(from: number, to: number, t: number): number {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * t;
}

export class MyrenthiaEngine {
  private engine: Engine | null = null;
  private scene: Scene | null = null;
  private camera: ArcRotateCamera | null = null;
  private sun: DirectionalLight | null = null;
  private hemi: HemisphericLight | null = null;
  private mats: MyrenthiaMaterials | null = null;
  private kingdom: KingdomSimulation;

  // Player state
  private guardRoot: TransformNode | null = null;
  private guardTorso: TransformNode | null = null;
  private guardLeftLeg: Mesh | null = null;
  private guardRightLeg: Mesh | null = null;
  private guardLeftArm: Mesh | null = null;
  private guardRightArm: TransformNode | null = null;
  private guardCloak: Mesh | null = null;
  private weaponMeshes: Record<WeaponId, TransformNode | null> = {
    longbow: null,
    crossbow: null,
    arbalest: null,
  };
  private guardPos = new Vector3(0, CASTLE_LAYOUT.wallY, 4.3);
  private guardYaw = 0; // 0 = facing +Z toward the valley road
  private guardVelY = 0;
  private grounded = true;
  private guardHp = 100;
  private readonly guardMaxHp = 100;
  private walkAnim = 0;
  private shootRecoil = 0;
  private fireCooldown = 0;
  private screenShake = 0;

  // Growing 3D castle tier nodes (Tier 2..5 reveal smoothly as AI prospers!)
  private tierNodes: Map<number, TransformNode> = new Map();
  private banners: Mesh[] = [];
  private flames: Array<{mesh: Mesh; baseScale: number; phase: number}> = [];
  private archers: AlliedArcher[] = [];
  private activeTier = 1;

  // Wave & combat entities
  private enemies: EnemyEntity[] = [];
  private projectiles: Projectile[] = [];
  private sparks: Spark[] = [];
  private waveActive = false;
  private pendingSpawns: Array<{kind: 'scout' | 'brute' | 'hulker'; delay: number}> = [];
  private spawnTimer = 0;
  private nextEnemyId = 1;
  private gameOver = false;
  private paused = false;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private jumpQueued = false;
  private pointerDown: {x: number; y: number; moved: boolean} | null = null;
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private hudEmitTimer = 0;
  private elapsed = 0;
  private disposed = false;
  private currentSeason: Season;
  private webglError: string | null = null;

  // Real-time dawn intro & 1.5s camera lerp state
  private introPhase: 'intro' | 'transition' | 'gameplay' = 'intro';
  private introOrbitAngle = 0.62;
  private introTransitionElapsed = 0;
  private lerpFromAlpha = 0.62;
  private lerpFromBeta = 1.2;
  private lerpFromRadius = 18.5;
  private lerpFromTarget = new Vector3(0, 3.2, 2.2);
  private dustMotes: DustMote[] = [];

  private readonly onHud: (snapshot: MyrenthiaHudSnapshot) => void;
  private readonly canvas: HTMLCanvasElement;

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (this.introPhase === 'intro') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.startWatch();
      }
      return;
    }
    if (this.introPhase !== 'gameplay') return;
    this.keys.add(key);
    if (key === '1') this.selectWeapon('longbow');
    if (key === '2') this.selectWeapon('crossbow');
    if (key === '3') this.selectWeapon('arbalest');
    if (key === 'f' && !this.paused && !this.gameOver) this.fireWeapon();
    if (key === ' ' && e.target === document.body) e.preventDefault();
  };

  private readonly handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private readonly handlePointerDown = (e: PointerEvent) => {
    if (this.introPhase !== 'gameplay') return;
    if (e.button === 0) {
      this.pointerDown = {x: e.clientX, y: e.clientY, moved: false};
    }
  };

  private readonly handlePointerMove = (e: PointerEvent) => {
    if (this.introPhase !== 'gameplay' || !this.pointerDown) return;
    if (Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y) > 7) {
      this.pointerDown.moved = true;
    }
  };

  private readonly handlePointerUp = () => {
    if (
      this.introPhase === 'gameplay' &&
      this.pointerDown &&
      !this.pointerDown.moved &&
      !this.paused &&
      !this.gameOver
    ) {
      this.fireWeapon();
    }
    this.pointerDown = null;
  };

  private readonly handleResize = () => {
    this.engine?.resize();
  };

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: MyrenthiaSaveData,
    onHud: (snapshot: MyrenthiaHudSnapshot) => void,
  ) {
    this.canvas = canvas;
    this.onHud = onHud;
    this.kingdom = new KingdomSimulation(initialSave);
    this.currentSeason = this.kingdom.season;
    this.activeTier = this.kingdom.data.castleTier;

    this.initBabylon();
  }

  private initBabylon(): void {
    try {
      const isTouch = window.matchMedia('(pointer: coarse), (max-width: 820px)').matches;
      const engine = new Engine(this.canvas, !isTouch, {
        preserveDrawingBuffer: false,
        stencil: false,
        antialias: !isTouch,
        powerPreference: 'high-performance',
      });
      engine.setHardwareScalingLevel(isTouch ? 1.25 : 1);
      this.engine = engine;

      const scene = new Scene(engine);
      scene.fogMode = Scene.FOGMODE_EXP2;
      this.scene = scene;

      this.mats = createMyrenthiaMaterials(scene);

      // Lighting
      const hemi = new HemisphericLight('hemi', new Vector3(0.1, 1, -0.2), scene);
      hemi.intensity = 0.72;
      hemi.groundColor = new Color3(0.14, 0.14, 0.13);
      this.hemi = hemi;

      const sun = new DirectionalLight('sun', new Vector3(-0.45, -0.78, 0.42), scene);
      sun.position = new Vector3(24, 38, -18);
      this.sun = sun;

      // Subtle warm brazier point light on front battlements
      const wallGlow = new PointLight('wallGlow', new Vector3(0, CASTLE_LAYOUT.wallY + 1.8, 5.2), scene);
      wallGlow.diffuse = new Color3(1.0, 0.68, 0.3);
      wallGlow.intensity = 0.9;
      wallGlow.range = 18;

      // Start camera on wide cinematic dawn orbit around the castle (controls attached after Start Watch lerp!)
      const camera = new ArcRotateCamera(
        'guardCam',
        this.introOrbitAngle,
        1.22,
        19.2,
        new Vector3(0, 3.2, 1.8),
        scene,
      );
      camera.lowerBetaLimit = 0.58;
      camera.upperBetaLimit = 1.48;
      camera.lowerRadiusLimit = 4.6;
      camera.upperRadiusLimit = 24;
      camera.angularSensibilityX = 520;
      camera.angularSensibilityY = 580;
      camera.wheelPrecision = 30;
      camera.panningSensibility = 0;
      this.camera = camera;

      this.buildWorldTerrain(scene);
      this.buildCastle(scene);
      this.buildPlayerGuard(scene);
      this.buildDawnDustParticles(scene);
      this.applyTierVisibility(this.activeTier, false);
      this.syncAlliedArchers();
      this.applyDawnLighting(0); // Full golden sunrise atmosphere for the intro orbit

      window.addEventListener('keydown', this.handleKeyDown);
      window.addEventListener('keyup', this.handleKeyUp);
      window.addEventListener('resize', this.handleResize);
      this.canvas.addEventListener('pointerdown', this.handlePointerDown);
      this.canvas.addEventListener('pointermove', this.handlePointerMove);
      window.addEventListener('pointerup', this.handlePointerUp);

      engine.runRenderLoop(() => {
        if (this.disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, engine.getDeltaTime() / 1000));
        if (!this.paused) {
          this.update(dt);
        }
        scene.render();
      });

      this.emitHud();
    } catch (error) {
      this.webglError =
        error instanceof Error
          ? `3D renderer unavailable: ${error.message}`
          : 'WebGL is unavailable in this browser.';
      this.emitHud();
    }
  }

  private buildWorldTerrain(scene: Scene): void {
    const mats = this.mats!;

    // Ground valley plane
    const ground = MeshBuilder.CreateGround('valley-ground', {width: 190, height: 190}, scene);
    ground.material = mats.ground;
    ground.position.y = -0.05;

    // Winding dirt road leading straight south to the castle gate
    const road = MeshBuilder.CreateGround('approach-road', {width: 7.4, height: 64}, scene);
    road.material = mats.road;
    road.position.set(0, -0.01, 36);

    // Distant pine hills ring around valley
    const hillPositions: Array<[number, number, number, number]> = [
      [-38, 0, 58, 22],
      [42, 0, 55, 25],
      [0, 0, 74, 28],
      [-52, 0, 12, 18],
      [54, 0, 14, 19],
      [-36, 0, -40, 20],
      [34, 0, -42, 22],
      [0, 0, -56, 24],
    ];
    hillPositions.forEach(([x, y, z, r], i) => {
      const hill = MeshBuilder.CreateCylinder(
        `hill-${i}`,
        {diameterTop: r * 0.45, diameterBottom: r * 1.9, height: r * 0.68, tessellation: 8},
        scene,
      );
      hill.position.set(x, y + r * 0.25, z);
      hill.material = mats.stoneDark;
    });

    // Procedural spruce pines framing the approach valley
    let seed = 777;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    for (let i = 0; i < 42; i += 1) {
      const angle = rand() * Math.PI * 2;
      const dist = 16 + rand() * 34;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist + 10;
      // Keep approach road clear
      if (Math.abs(tx) < 6.4 && tz > 4 && tz < 56) continue;
      if (Math.abs(tx) < 10 && tz > -9 && tz < 9) continue;

      const scale = 0.8 + rand() * 0.7;
      const tree = new TransformNode(`tree-${i}`, scene);
      tree.position.set(tx, 0, tz);

      const t = MeshBuilder.CreateCylinder(`tr-${i}`, {diameter: 0.45 * scale, height: 2.2 * scale, tessellation: 6}, scene);
      t.position.y = 1.1 * scale;
      t.material = mats.trunk;
      t.parent = tree;

      const c1 = MeshBuilder.CreateCylinder(`c1-${i}`, {diameterTop: 0, diameterBottom: 2.8 * scale, height: 3.4 * scale, tessellation: 6}, scene);
      c1.position.y = 3.0 * scale;
      c1.material = mats.pineLeaf;
      c1.parent = tree;

      const c2 = MeshBuilder.CreateCylinder(`c2-${i}`, {diameterTop: 0, diameterBottom: 2.1 * scale, height: 2.8 * scale, tessellation: 6}, scene);
      c2.position.y = 4.9 * scale;
      c2.material = mats.pineLeaf;
      c2.parent = tree;
    }
  }

  private addFlame(scene: Scene, parent: TransformNode, x: number, y: number, z: number, scale = 0.42): void {
    const mats = this.mats!;
    const bowl = MeshBuilder.CreateCylinder(`brazier-${this.flames.length}`, {diameterTop: 0.65, diameterBottom: 0.36, height: 0.38, tessellation: 6}, scene);
    bowl.position.set(x, y, z);
    bowl.material = mats.ironMetal;
    bowl.parent = parent;

    const f = MeshBuilder.CreateCylinder(`flame-${this.flames.length}`, {diameterTop: 0.04, diameterBottom: scale, height: scale * 1.45, tessellation: 6}, scene);
    f.position.set(x, y + scale * 0.9, z);
    f.material = mats.flame;
    f.parent = parent;

    this.flames.push({mesh: f, baseScale: 1, phase: this.flames.length * 1.37});
  }

  private addBanner(scene: Scene, parent: TransformNode, x: number, y: number, z: number, height = 2.6): void {
    const mats = this.mats!;
    const pole = MeshBuilder.CreateCylinder(`pole-${this.banners.length}`, {diameter: 0.12, height: height + 1.1, tessellation: 6}, scene);
    pole.position.set(x, y + height * 0.5, z);
    pole.material = mats.ironMetal;
    pole.parent = parent;

    const cloth = MeshBuilder.CreateBox(`banner-${this.banners.length}`, {width: 0.9, height: 1.8, depth: 0.05}, scene);
    cloth.position.set(x, y + height * 0.62, z + 0.1);
    cloth.material = mats.bannerCloth;
    cloth.parent = parent;
    this.banners.push(cloth);
  }

  private buildCastle(scene: Scene): void {
    const mats = this.mats!;
    const base = new TransformNode('castle-tier-1', scene);

    // Compact cobblestone courtyard
    const yard = MeshBuilder.CreateBox('yard', {width: 14.2, height: 0.18, depth: 12.2}, scene);
    yard.position.set(0, -0.09, -0.1);
    yard.material = mats.cobble;
    yard.parent = base;

    // Front south wall (solid base + walkable top battlements at y = 3.1)
    const frontWall = MeshBuilder.CreateBox('front-wall', {width: 14.6, height: 3.1, depth: 2.9}, scene);
    frontWall.position.set(0, 1.55, 4.55);
    frontWall.material = mats.stoneWall;
    frontWall.parent = base;

    // Front gate recessed timber door (faces +Z toward monsters!)
    const gateFrame = MeshBuilder.CreateBox('gate-frame', {width: 3.6, height: 2.9, depth: 0.55}, scene);
    gateFrame.position.set(0, 1.45, 5.95);
    gateFrame.material = mats.stoneDark;
    gateFrame.parent = base;

    const gateDoor = MeshBuilder.CreateBox('gate-door', {width: 2.7, height: 2.5, depth: 0.25}, scene);
    gateDoor.position.set(0, 1.25, 6.08);
    gateDoor.material = mats.timberDark;
    gateDoor.parent = base;

    // Low front crenellations (merlons) giving real battlement cover & silhouette
    for (let x = -6.6; x <= 6.6; x += 1.65) {
      const merlon = MeshBuilder.CreateBox(`merlon-${x}`, {width: 0.92, height: 0.85, depth: 0.42}, scene);
      merlon.position.set(x, CASTLE_LAYOUT.wallY + 0.42, 5.8);
      merlon.material = mats.stoneDark;
      merlon.parent = base;
    }

    // Small rear wall & side walls enclosing the compact courtyard
    const backWall = MeshBuilder.CreateBox('back-wall', {width: 14.6, height: 2.7, depth: 0.9}, scene);
    backWall.position.set(0, 1.35, -5.9);
    backWall.material = mats.stoneWall;
    backWall.parent = base;

    const leftWall = MeshBuilder.CreateBox('left-wall', {width: 0.9, height: 2.7, depth: 11.4}, scene);
    leftWall.position.set(-6.9, 1.35, -0.3);
    leftWall.material = mats.stoneWall;
    leftWall.parent = base;

    const rightWall = MeshBuilder.CreateBox('right-wall', {width: 0.9, height: 2.7, depth: 11.4}, scene);
    rightWall.position.set(6.9, 1.35, -0.3);
    rightWall.material = mats.stoneWall;
    rightWall.parent = base;

    // East wooden access ramp leading smoothly up from courtyard (z=-1.7, y=0) to wall-walk (z=3.1, y=3.1)
    const rampLen = Math.hypot(CASTLE_LAYOUT.rampEndZ - CASTLE_LAYOUT.rampStartZ, CASTLE_LAYOUT.wallY);
    const rampAngle = Math.atan2(CASTLE_LAYOUT.wallY, CASTLE_LAYOUT.rampEndZ - CASTLE_LAYOUT.rampStartZ);
    const ramp = MeshBuilder.CreateBox('wall-ramp', {width: 2.3, height: 0.28, depth: rampLen}, scene);
    ramp.position.set(
      (CASTLE_LAYOUT.rampMinX + CASTLE_LAYOUT.rampMaxX) * 0.5,
      CASTLE_LAYOUT.wallY * 0.5 - 0.14,
      (CASTLE_LAYOUT.rampStartZ + CASTLE_LAYOUT.rampEndZ) * 0.5,
    );
    ramp.rotation.x = -rampAngle;
    ramp.material = mats.timber;
    ramp.parent = base;

    // Small wooden guard shelter in back-left courtyard (matches CASTLE_LAYOUT.shelterBox)
    const shelter = MeshBuilder.CreateBox('shelter', {width: 3.9, height: 2.4, depth: 3.1}, scene);
    shelter.position.set(-4.35, 1.2, -3.75);
    shelter.material = mats.timber;
    shelter.parent = base;

    const shelterRoof = MeshBuilder.CreateCylinder('shelter-roof', {diameter: 4.8, height: 1.5, tessellation: 4}, scene);
    shelterRoof.position.set(-4.35, 3.05, -3.75);
    shelterRoof.rotation.y = Math.PI / 4;
    shelterRoof.material = mats.roofSlate;
    shelterRoof.parent = base;

    // Braziers on front corners
    this.addFlame(scene, base, -5.8, CASTLE_LAYOUT.wallY + 0.22, 5.15, 0.44);
    this.addFlame(scene, base, 5.8, CASTLE_LAYOUT.wallY + 0.22, 5.15, 0.44);

    // Tier 2: Stone Watch — corner towers + gatehouse arch + pennant
    const t2 = new TransformNode('castle-tier-2', scene);
    [-7.1, 7.1].forEach((tx, idx) => {
      const tower = MeshBuilder.CreateBox(`t2-tower-${idx}`, {width: 2.8, height: 5.8, depth: 2.8}, scene);
      tower.position.set(tx, 2.9, 5.1);
      tower.material = mats.stoneWall;
      tower.parent = t2;
      const cap = MeshBuilder.CreateCylinder(`t2-cap-${idx}`, {diameterTop: 0, diameterBottom: 3.5, height: 2.1, tessellation: 4}, scene);
      cap.position.set(tx, 6.85, 5.1);
      cap.rotation.y = Math.PI / 4;
      cap.material = mats.roofSlate;
      cap.parent = t2;
      this.addFlame(scene, t2, tx, 5.95, 6.1, 0.36);
    });
    const arch = MeshBuilder.CreateBox('t2-gatehouse', {width: 4.4, height: 1.4, depth: 2.2}, scene);
    arch.position.set(0, 3.5, 6.2);
    arch.material = mats.stoneDark;
    arch.parent = t2;
    this.addBanner(scene, t2, -2.6, CASTLE_LAYOUT.wallY, 5.75);
    this.tierNodes.set(2, t2);

    // Tier 3: Fortified Keep — rising inner stone keep + twin banners
    const t3 = new TransformNode('castle-tier-3', scene);
    const keep = MeshBuilder.CreateBox('t3-keep', {width: 5.2, height: 7.4, depth: 4.6}, scene);
    keep.position.set(-3.6, 3.7, -7.8);
    keep.material = mats.stoneWall;
    keep.parent = t3;
    const keepRoof = MeshBuilder.CreateCylinder('t3-keep-roof', {diameterTop: 0, diameterBottom: 6.4, height: 2.8, tessellation: 4}, scene);
    keepRoof.position.set(-3.6, 8.8, -7.8);
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.material = mats.roofSlate;
    keepRoof.parent = t3;
    this.addBanner(scene, t3, 2.6, CASTLE_LAYOUT.wallY, 5.75);
    this.addBanner(scene, t3, -3.6, 7.2, -6.1, 2.9);
    this.tierNodes.set(3, t3);

    // Tier 4: Twin Bastion — rear flank towers + beacons
    const t4 = new TransformNode('castle-tier-4', scene);
    [-7.3, 7.3].forEach((tx, idx) => {
      const b = MeshBuilder.CreateBox(`t4-bastion-${idx}`, {width: 3.1, height: 7.2, depth: 3.1}, scene);
      b.position.set(tx, 3.6, -5.8);
      b.material = mats.stoneDark;
      b.parent = t4;
      const spire = MeshBuilder.CreateCylinder(`t4-spire-${idx}`, {diameterTop: 0, diameterBottom: 3.8, height: 2.6, tessellation: 4}, scene);
      spire.position.set(tx, 8.5, -5.8);
      spire.rotation.y = Math.PI / 4;
      spire.material = mats.roofSlate;
      spire.parent = t4;
      this.addFlame(scene, t4, tx, 7.35, -4.6, 0.4);
    });
    this.tierNodes.set(4, t4);

    // Tier 5: Grand Citadel — central royal golden spire + towering war banners
    const t5 = new TransformNode('castle-tier-5', scene);
    const grandTower = MeshBuilder.CreateBox('t5-citadel', {width: 6.4, height: 11.4, depth: 5.4}, scene);
    grandTower.position.set(3.2, 5.7, -8.8);
    grandTower.material = mats.stoneWall;
    grandTower.parent = t5;
    const crown = MeshBuilder.CreateCylinder('t5-crown', {diameterTop: 0, diameterBottom: 7.2, height: 4.2, tessellation: 4}, scene);
    crown.position.set(3.2, 13.5, -8.8);
    crown.rotation.y = Math.PI / 4;
    crown.material = mats.roofSlate;
    crown.parent = t5;
    const finial = MeshBuilder.CreateSphere('t5-finial', {diameter: 0.72, segments: 8}, scene);
    finial.position.set(3.2, 15.85, -8.8);
    finial.material = mats.goldMetal;
    finial.parent = t5;
    this.addBanner(scene, t5, 3.2, 11.0, -6.2, 3.2);
    this.addFlame(scene, t5, 0, CASTLE_LAYOUT.wallY + 1.1, 6.2, 0.5);
    this.tierNodes.set(5, t5);
  }

  private buildPlayerGuard(scene: Scene): void {
    const mats = this.mats!;
    const root = new TransformNode('player-guard', scene);
    root.position.copyFrom(this.guardPos);
    this.guardRoot = root;

    // Legs
    const legL = MeshBuilder.CreateBox('guard-leg-l', {width: 0.24, height: 0.78, depth: 0.26}, scene);
    legL.position.set(-0.16, 0.39, 0);
    legL.material = mats.ironMetal;
    legL.parent = root;
    this.guardLeftLeg = legL;

    const legR = MeshBuilder.CreateBox('guard-leg-r', {width: 0.24, height: 0.78, depth: 0.26}, scene);
    legR.position.set(0.16, 0.39, 0);
    legR.material = mats.ironMetal;
    legR.parent = root;
    this.guardRightLeg = legR;

    // Torso pivot
    const torso = new TransformNode('guard-torso', scene);
    torso.position.set(0, 0.78, 0);
    torso.parent = root;
    this.guardTorso = torso;

    const chest = MeshBuilder.CreateBox('guard-chest', {width: 0.62, height: 0.72, depth: 0.38}, scene);
    chest.position.y = 0.36;
    chest.material = mats.guardTunic;
    chest.parent = torso;

    const belt = MeshBuilder.CreateBox('guard-belt', {width: 0.65, height: 0.1, depth: 0.41}, scene);
    belt.position.y = 0.08;
    belt.material = mats.goldMetal;
    belt.parent = torso;

    // Shoulder pauldrons
    [-0.36, 0.36].forEach((px, i) => {
      const p = MeshBuilder.CreateSphere(`guard-pauldron-${i}`, {diameter: 0.28, segments: 6}, scene);
      p.position.set(px, 0.64, 0);
      p.material = mats.ironMetal;
      p.parent = torso;
    });

    // Head + Kettle Helm
    const head = MeshBuilder.CreateSphere('guard-head', {diameter: 0.38, segments: 8}, scene);
    head.position.y = 0.94;
    const skin = new StandardMaterial('mat-skin', scene);
    skin.diffuseColor = new Color3(0.76, 0.61, 0.5);
    head.material = skin;
    head.parent = torso;

    const helm = MeshBuilder.CreateCylinder('guard-helm', {diameterTop: 0.26, diameterBottom: 0.52, height: 0.22, tessellation: 10}, scene);
    helm.position.y = 1.07;
    helm.material = mats.ironMetal;
    helm.parent = torso;

    const plume = MeshBuilder.CreateBox('guard-plume', {width: 0.08, height: 0.22, depth: 0.28}, scene);
    plume.position.set(0, 1.24, -0.05);
    plume.material = mats.guardCloak;
    plume.parent = torso;

    // Flowing guard cloak (on -Z back so player sees it cleanly in 3rd-person!)
    const cloak = MeshBuilder.CreateBox('guard-cloak', {width: 0.56, height: 0.95, depth: 0.06}, scene);
    cloak.position.set(0, 0.22, -0.24);
    cloak.rotation.x = 0.14;
    cloak.material = mats.guardCloak;
    cloak.parent = torso;
    this.guardCloak = cloak;

    // Left arm
    const armL = MeshBuilder.CreateBox('guard-arm-l', {width: 0.19, height: 0.62, depth: 0.2}, scene);
    armL.position.set(-0.42, 0.42, 0.04);
    armL.material = mats.guardTunic;
    armL.parent = torso;
    this.guardLeftArm = armL;

    // Right aiming arm + swappable weapon rigs
    const armRPivot = new TransformNode('guard-arm-r-pivot', scene);
    armRPivot.position.set(0.42, 0.58, 0.06);
    armRPivot.parent = torso;
    this.guardRightArm = armRPivot;

    const armR = MeshBuilder.CreateBox('guard-arm-r', {width: 0.19, height: 0.56, depth: 0.2}, scene);
    armR.position.set(0, -0.18, 0.18);
    armR.rotation.x = -1.25;
    armR.material = mats.guardTunic;
    armR.parent = armRPivot;

    // Weapon 1: Longbow
    const bow = new TransformNode('w-longbow', scene);
    bow.position.set(0, -0.06, 0.52);
    bow.parent = armRPivot;
    const bowArc = MeshBuilder.CreateTorus('bow-arc', {diameter: 1.05, thickness: 0.06, tessellation: 12}, scene);
    bowArc.rotation.y = Math.PI / 2;
    bowArc.scaling.z = 0.6;
    bowArc.material = mats.timber;
    bowArc.parent = bow;
    this.weaponMeshes.longbow = bow;

    // Weapon 2: Crossbow
    const xbow = new TransformNode('w-crossbow', scene);
    xbow.position.set(0, -0.08, 0.55);
    xbow.parent = armRPivot;
    const stock = MeshBuilder.CreateBox('xbow-stock', {width: 0.12, height: 0.12, depth: 0.78}, scene);
    stock.material = mats.timberDark;
    stock.parent = xbow;
    const limbs = MeshBuilder.CreateBox('xbow-limbs', {width: 0.78, height: 0.07, depth: 0.08}, scene);
    limbs.position.z = 0.28;
    limbs.material = mats.ironMetal;
    limbs.parent = xbow;
    this.weaponMeshes.crossbow = xbow;

    // Weapon 3: War Arbalest (gold-inlaid heavy bow)
    const arb = new TransformNode('w-arbalest', scene);
    arb.position.set(0, -0.06, 0.58);
    arb.parent = armRPivot;
    const aStock = MeshBuilder.CreateBox('arb-stock', {width: 0.14, height: 0.14, depth: 0.92}, scene);
    aStock.material = mats.ironMetal;
    aStock.parent = arb;
    const aLimbs = MeshBuilder.CreateBox('arb-limbs', {width: 0.96, height: 0.09, depth: 0.1}, scene);
    aLimbs.position.z = 0.34;
    aLimbs.material = mats.goldMetal;
    aLimbs.parent = arb;
    this.weaponMeshes.arbalest = arb;

    this.syncWeaponMesh();
  }

  private syncWeaponMesh(): void {
    const selected = this.kingdom.data.selectedWeapon;
    (Object.keys(this.weaponMeshes) as WeaponId[]).forEach((id) => {
      this.weaponMeshes[id]?.setEnabled(id === selected);
    });
  }

  private applyTierVisibility(tier: number, announce: boolean): void {
    this.tierNodes.forEach((node, nodeTier) => {
      node.setEnabled(nodeTier <= tier);
    });
    if (announce && this.scene) {
      playCastleExpand();
      this.spawnBurst(new Vector3(0, CASTLE_LAYOUT.wallY + 1.5, 5.2), new Color3(0.95, 0.82, 0.5), 14);
    }
  }

  private syncAlliedArchers(): void {
    if (!this.scene || !this.mats) return;
    const desired = getCastleTierSpec(this.kingdom.data.castleTier).garrisonArchers;
    const slots = [-3.9, 3.6, -1.9, 2.0];

    while (this.archers.length < desired) {
      const idx = this.archers.length;
      const sx = slots[idx] ?? 0;
      const root = new TransformNode(`ally-archer-${idx}`, this.scene);
      root.position.set(sx, CASTLE_LAYOUT.wallY, 4.95);

      const body = MeshBuilder.CreateCylinder(`aa-body-${idx}`, {diameterTop: 0.45, diameterBottom: 0.56, height: 1.45, tessellation: 8}, this.scene);
      body.position.y = 0.72;
      body.material = this.mats.guardTunic;
      body.parent = root;

      const helm = MeshBuilder.CreateSphere(`aa-helm-${idx}`, {diameter: 0.42, segments: 6}, this.scene);
      helm.position.y = 1.62;
      helm.material = this.mats.ironMetal;
      helm.parent = root;

      const cape = MeshBuilder.CreateBox(`aa-cape-${idx}`, {width: 0.48, height: 0.75, depth: 0.05}, this.scene);
      cape.position.set(0, 0.9, -0.24);
      cape.material = this.mats.goldMetal;
      cape.parent = root;

      this.archers.push({root, fireCooldown: 1.2 + idx * 0.6, slotX: sx});
    }
  }

  private applySeasonVisuals(season: Season): void {
    if (!this.scene || !this.sun || !this.mats) return;
    const v = SEASON_VISUALS[season];
    this.scene.clearColor = new Color4(v.skyColor[0], v.skyColor[1], v.skyColor[2], 1);
    this.scene.fogColor = new Color3(v.fogColor[0], v.fogColor[1], v.fogColor[2]);
    this.scene.fogDensity = v.fogDensity;
    this.sun.diffuse = new Color3(v.sunColor[0], v.sunColor[1], v.sunColor[2]);
    this.sun.intensity = v.sunIntensity;
    this.mats.ground.diffuseColor = new Color3(v.groundTint[0], v.groundTint[1], v.groundTint[2]);
  }

  private getFloorHeight(x: number, z: number): number {
    // Smooth stone ramp connecting courtyard (z=-1.7, y=0) to wall-walk (z=3.1, y=3.1)
    if (
      x >= CASTLE_LAYOUT.rampMinX &&
      x <= CASTLE_LAYOUT.rampMaxX &&
      z >= CASTLE_LAYOUT.rampStartZ &&
      z <= CASTLE_LAYOUT.rampEndZ
    ) {
      const t = (z - CASTLE_LAYOUT.rampStartZ) / (CASTLE_LAYOUT.rampEndZ - CASTLE_LAYOUT.rampStartZ);
      return Math.max(0, Math.min(CASTLE_LAYOUT.wallY, t * CASTLE_LAYOUT.wallY));
    }
    // Front battlements wall walk
    if (
      z >= CASTLE_LAYOUT.wallMinZ &&
      z <= CASTLE_LAYOUT.wallMaxZ &&
      Math.abs(x) <= CASTLE_LAYOUT.wallMaxX
    ) {
      return CASTLE_LAYOUT.wallY;
    }
    return 0;
  }

  private canStandAt(x: number, z: number): boolean {
    if (Math.abs(x) > CASTLE_LAYOUT.courtyardHalfW) return false;
    if (z < CASTLE_LAYOUT.courtyardMinZ || z > CASTLE_LAYOUT.wallMaxZ) return false;
    // Block courtyard guard shelter box
    const b = CASTLE_LAYOUT.shelterBox;
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return false;
    return true;
  }

  private spawnWave(): void {
    const waveNum = this.kingdom.markWaveStarted();
    this.waveActive = true;
    this.pendingSpawns = [];

    const count = 4 + waveNum * 2;
    for (let i = 0; i < count; i += 1) {
      let kind: 'scout' | 'brute' | 'hulker' = 'scout';
      if (waveNum >= 3 && i === count - 1) kind = 'hulker';
      else if (i % 3 === 1 || (waveNum >= 2 && i % 2 === 0)) kind = 'brute';
      this.pendingSpawns.push({kind, delay: Math.max(0.55, 1.35 - waveNum * 0.06)});
    }
    this.spawnTimer = 0.25;

    // Auto-station guard up on the front battlements if down in the courtyard!
    if (this.guardPos.y < CASTLE_LAYOUT.wallY - 0.5) {
      this.guardPos.set(0, CASTLE_LAYOUT.wallY, 4.35);
      this.guardYaw = 0;
      this.guardVelY = 0;
      this.grounded = true;
      if (this.camera) {
        this.camera.alpha = -Math.PI / 2;
        this.camera.beta = 1.19;
      }
    }

    playWaveHorn();
    this.setBanner(`Wave ${waveNum} approaching the south gate — defend the wall!`);
    this.emitHud();
  }

  private spawnEnemy(kind: 'scout' | 'brute' | 'hulker'): void {
    if (!this.scene || !this.mats) return;
    const waveScale = 1 + (this.kingdom.data.waveNumber - 1) * 0.22;
    const root = new TransformNode(`enemy-${this.nextEnemyId}`, this.scene);
    const sx = (Math.random() - 0.5) * 14;
    const sz = 36 + Math.random() * 8;
    root.position.set(sx, 0, sz);

    const scale = kind === 'hulker' ? 1.55 : kind === 'brute' ? 1.15 : 0.85;
    const baseHp = kind === 'hulker' ? 175 : kind === 'brute' ? 68 : 34;
    const maxHp = Math.round(baseHp * waveScale);
    const speed = kind === 'scout' ? 4.4 : kind === 'brute' ? 2.7 : 1.9;
    const damage = kind === 'hulker' ? 22 : kind === 'brute' ? 11 : 6;
    const gold = kind === 'hulker' ? 45 : kind === 'brute' ? 16 : 10;

    const body = MeshBuilder.CreateBox(`eb-${this.nextEnemyId}`, {width: 0.9 * scale, height: 1.55 * scale, depth: 0.72 * scale}, this.scene);
    body.position.y = 0.8 * scale;
    const mat = this.mats.enemyBody.clone(`emat-${this.nextEnemyId}`);
    body.material = mat;
    body.parent = root;

    // Glowing eyes facing the castle (-Z)
    [-0.18 * scale, 0.18 * scale].forEach((ex, i) => {
      const eye = MeshBuilder.CreateBox(`eye-${this.nextEnemyId}-${i}`, {width: 0.14 * scale, height: 0.08 * scale, depth: 0.08 * scale}, this.scene);
      eye.position.set(ex, 1.24 * scale, -0.36 * scale);
      eye.material = this.mats.enemyEye;
      eye.parent = root;
    });

    // Overhead mini HP bar
    const hpBg = MeshBuilder.CreateBox(`hpbg-${this.nextEnemyId}`, {width: 1.1 * scale, height: 0.12, depth: 0.05}, this.scene);
    hpBg.position.y = 1.95 * scale;
    const bgMat = new StandardMaterial(`hpbgmat-${this.nextEnemyId}`, this.scene);
    bgMat.diffuseColor = new Color3(0.08, 0.08, 0.08);
    bgMat.disableLighting = true;
    hpBg.material = bgMat;
    hpBg.parent = root;

    const hpFill = MeshBuilder.CreateBox(`hpfill-${this.nextEnemyId}`, {width: 1.02 * scale, height: 0.08, depth: 0.07}, this.scene);
    hpFill.position.y = 1.95 * scale;
    const fillMat = new StandardMaterial(`hpfillmat-${this.nextEnemyId}`, this.scene);
    fillMat.emissiveColor = kind === 'hulker' ? new Color3(0.95, 0.55, 0.15) : new Color3(0.88, 0.25, 0.2);
    fillMat.disableLighting = true;
    hpFill.material = fillMat;
    hpFill.parent = root;

    this.enemies.push({
      id: this.nextEnemyId++,
      root,
      body,
      hpBarBg: hpBg,
      hpBarFill: hpFill,
      kind,
      hp: maxHp,
      maxHp,
      speed,
      damage,
      gold,
      attackCooldown: 0.6,
      phase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      radius: 0.85 * scale,
      targetX: (Math.random() - 0.5) * 3.0,
    });
  }

  private spawnProjectile(origin: Vector3, direction: Vector3, weaponId: WeaponId, fromAlly: boolean): void {
    if (!this.scene) return;
    const spec = WEAPONS[weaponId];
    const level = fromAlly ? Math.max(1, this.kingdom.data.castleTier - 1) : this.kingdom.data.weaponLevels[weaponId];
    const damage = fromAlly ? 14 + this.kingdom.data.castleTier * 5 : getWeaponDamage(weaponId, level);

    const mesh = MeshBuilder.CreateCylinder(
      `proj-${performance.now()}`,
      {diameterTop: 0.02, diameterBottom: 0.12, height: fromAlly ? 0.95 : 1.15, tessellation: 5},
      this.scene,
    );
    mesh.position.copyFrom(origin);
    const mat = new StandardMaterial(`pmat-${mesh.name}`, this.scene);
    mat.emissiveColor = fromAlly
      ? new Color3(0.96, 0.88, 0.56)
      : new Color3(spec.boltColor[0], spec.boltColor[1], spec.boltColor[2]);
    mat.disableLighting = true;
    mesh.material = mat;

    const velocity = direction.normalize().scale(fromAlly ? 44 : spec.projectileSpeed);
    mesh.lookAt(origin.add(velocity));
    mesh.rotate(Vector3.Right(), Math.PI / 2);

    this.projectiles.push({
      mesh,
      velocity,
      gravityScale: fromAlly ? 0.35 : spec.gravityScale,
      damage,
      fromAlly,
      life: 3.2,
    });
  }

  private spawnBurst(pos: Vector3, color: Color3, count = 7): void {
    if (!this.scene) return;
    for (let i = 0; i < count; i += 1) {
      const m = MeshBuilder.CreateBox(`sp-${i}-${performance.now()}`, {size: 0.16}, this.scene);
      m.position.copyFrom(pos);
      const mat = new StandardMaterial(`spmat-${m.name}`, this.scene);
      mat.emissiveColor = color;
      mat.disableLighting = true;
      m.material = mat;
      this.sparks.push({
        mesh: m,
        velocity: new Vector3(
          (Math.random() - 0.5) * 6,
          2.2 + Math.random() * 4.5,
          (Math.random() - 0.5) * 6,
        ),
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
      });
    }
  }

  private buildDawnDustParticles(scene: Scene): void {
    const mat = new StandardMaterial('mat-dawn-dust', scene);
    mat.emissiveColor = new Color3(1.0, 0.85, 0.52);
    mat.diffuseColor = new Color3(1.0, 0.88, 0.62);
    mat.alpha = 0.62;
    mat.disableLighting = true;

    let s = 4201;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0xffffffff;
    };

    const isTouch = window.matchMedia('(pointer: coarse), (max-width: 820px)').matches;
    const count = isTouch ? 36 : 68;
    for (let i = 0; i < count; i += 1) {
      const mesh = MeshBuilder.CreateSphere(`dust-${i}`, {diameter: 0.11, segments: 4}, scene);
      mesh.position.set(
        (rand() - 0.5) * 34,
        0.8 + rand() * 10.5,
        (rand() - 0.5) * 32 + 3,
      );
      mesh.material = mat;
      const baseScale = 0.55 + rand() * 1.15;
      mesh.scaling.setAll(baseScale);

      this.dustMotes.push({
        mesh,
        vx: (rand() - 0.5) * 0.45,
        vy: 0.18 + rand() * 0.34,
        vz: (rand() - 0.5) * 0.45,
        phase: rand() * Math.PI * 2,
        baseScale,
      });
    }
  }

  private updateDustMotes(dt: number): void {
    for (let i = 0; i < this.dustMotes.length; i += 1) {
      const d = this.dustMotes[i];
      d.mesh.position.x += (d.vx + Math.sin(this.elapsed * 0.7 + d.phase) * 0.25) * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += (d.vz + Math.cos(this.elapsed * 0.6 + d.phase) * 0.22) * dt;

      const shimmer = 0.78 + Math.sin(this.elapsed * 2.2 + d.phase) * 0.28;
      d.mesh.scaling.setAll(d.baseScale * shimmer);

      if (d.mesh.position.y > 12.2) {
        d.mesh.position.y = 0.6;
        d.mesh.position.x = (Math.random() - 0.5) * 34;
        d.mesh.position.z = (Math.random() - 0.5) * 32 + 3;
      }
    }
  }

  /** Smoothly blends warm golden dawn lighting into the active season's daylight (t: 0..1). */
  private applyDawnLighting(t: number): void {
    if (!this.scene || !this.sun || !this.hemi || !this.mats) return;
    const v = SEASON_VISUALS[this.currentSeason];
    const mix = (a: number, b: number) => a + (b - a) * t;

    const skyR = mix(0.36, v.skyColor[0]);
    const skyG = mix(0.28, v.skyColor[1]);
    const skyB = mix(0.34, v.skyColor[2]);
    this.scene.clearColor = new Color4(skyR, skyG, skyB, 1);

    this.scene.fogColor = new Color3(
      mix(0.68, v.fogColor[0]),
      mix(0.49, v.fogColor[1]),
      mix(0.36, v.fogColor[2]),
    );
    this.scene.fogDensity = mix(0.0135, v.fogDensity);

    this.sun.diffuse = new Color3(
      mix(1.0, v.sunColor[0]),
      mix(0.7, v.sunColor[1]),
      mix(0.38, v.sunColor[2]),
    );
    this.sun.intensity = mix(1.58, v.sunIntensity);
    this.sun.direction = new Vector3(
      mix(-0.72, -0.45),
      mix(-0.34, -0.78),
      mix(0.58, 0.42),
    );
    this.hemi.intensity = mix(0.62, 0.72);
    this.mats.ground.diffuseColor = new Color3(
      mix(0.4, v.groundTint[0]),
      mix(0.37, v.groundTint[1]),
      mix(0.24, v.groundTint[2]),
    );
  }

  private update(dt: number): void {
    this.elapsed += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerMessage = null;
    }

    // Animate cloth banners, brazier flames & floating golden dust motes in EVERY phase!
    this.banners.forEach((b, i) => {
      b.rotation.x = 0.08 + Math.sin(this.elapsed * 2.6 + i) * 0.12;
      b.rotation.z = Math.sin(this.elapsed * 1.9 + i * 1.2) * 0.05;
    });
    this.flames.forEach((f) => {
      const s = 0.88 + Math.sin(this.elapsed * 8.5 + f.phase) * 0.14;
      f.mesh.scaling.set(s, 0.9 + Math.sin(this.elapsed * 11.2 + f.phase) * 0.18, s);
    });
    this.updateDustMotes(dt);

    // Subtle living guard idle breathing during intro & transition
    if (this.introPhase !== 'gameplay' && this.guardTorso && this.guardCloak) {
      this.guardTorso.position.y = 0.78 + Math.sin(this.elapsed * 2.1) * 0.025;
      this.guardCloak.rotation.x = 0.16 + Math.sin(this.elapsed * 2.4) * 0.06;
    }

    // INTRO ORBIT: Slow sweeping dawn showcase around the small castle
    if (this.introPhase === 'intro' && this.camera) {
      this.introOrbitAngle += dt * 0.135;
      this.camera.alpha = this.introOrbitAngle;
      this.camera.beta = 1.2 + Math.sin(this.elapsed * 0.25) * 0.06;
      this.camera.radius = 19.2 + Math.sin(this.elapsed * 0.22) * 1.1;
      this.camera.setTarget(new Vector3(0, 3.15 + Math.sin(this.elapsed * 0.3) * 0.2, 1.8));
      return;
    }

    // TRANSITION: Smooth 1.5s ease-in-out cubic lerp directly behind the wall guard
    if (this.introPhase === 'transition' && this.camera) {
      this.introTransitionElapsed += dt;
      const rawT = Math.min(1, this.introTransitionElapsed / INTRO_LERP_DURATION);
      const t = easeInOutCubic(rawT);
      const targetEnd = this.guardPos.add(new Vector3(0, 1.7, 0));

      this.camera.alpha = lerpAngle(this.lerpFromAlpha, GAMEPLAY_CAM_ALPHA, t);
      this.camera.beta = this.lerpFromBeta + (GAMEPLAY_CAM_BETA - this.lerpFromBeta) * t;
      this.camera.radius = this.lerpFromRadius + (GAMEPLAY_CAM_RADIUS - this.lerpFromRadius) * t;
      this.camera.setTarget(Vector3.Lerp(this.lerpFromTarget, targetEnd, t));
      this.applyDawnLighting(t);

      if (rawT >= 1) {
        this.camera.upperRadiusLimit = 13.5;
        this.camera.attachControl(this.canvas, true);
        this.introPhase = 'gameplay';
        this.applySeasonVisuals(this.currentSeason);
        this.setBanner(`Dawn watch begins · ${getCastleTierSpec(this.activeTier).name}`);
        this.emitHud();
      }
      return;
    }

    if (this.gameOver) return;

    // 1. Autonomous AI Kingdom Clock & Growth
    const tick = this.kingdom.advance(dt, this.waveActive);
    if (tick.newSeason) {
      this.currentSeason = this.kingdom.season;
      this.applySeasonVisuals(this.currentSeason);
    }
    if (tick.tierExpanded !== null && tick.tierExpanded !== this.activeTier) {
      this.activeTier = tick.tierExpanded;
      this.applyTierVisibility(this.activeTier, true);
      this.syncAlliedArchers();
    }
    if (tick.eventMessage) {
      this.setBanner(tick.eventMessage);
    }
    if (tick.triggerWave && !this.waveActive) {
      this.spawnWave();
    }

    // Slow guard HP recovery during peace
    if (!this.waveActive && this.guardHp < this.guardMaxHp) {
      this.guardHp = Math.min(this.guardMaxHp, this.guardHp + dt * 4);
    }

    // 2. Player movement & ramp physics
    this.updatePlayer(dt);

    // 3. Wave spawning & enemy AI
    if (this.waveActive) {
      if (this.pendingSpawns.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const next = this.pendingSpawns.shift()!;
          this.spawnEnemy(next.kind);
          this.spawnTimer = next.delay;
        }
      } else if (this.enemies.length === 0) {
        // Wave cleared!
        this.waveActive = false;
        const bonusGold = 35 + this.kingdom.data.waveNumber * 18;
        const realmBonus = 45 + this.kingdom.data.waveNumber * 20;
        this.kingdom.recordWaveCleared(bonusGold, realmBonus);
        playCoinReward();
        this.setBanner(`Wave ${this.kingdom.data.waveNumber} repelled · +${bonusGold}g reward`);
        this.emitHud();
      }
    }

    this.updateAlliedArchers(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateSparks(dt);

    // Throttle React HUD updates (~8 Hz) for zero frame hitch
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.12;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    const cam = this.camera;
    const root = this.guardRoot;
    if (!cam || !root) return;

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.shootRecoil = Math.max(0, this.shootRecoil - dt * 5);

    const kFwd =
      Number(this.keys.has('w') || this.keys.has('arrowup')) -
      Number(this.keys.has('s') || this.keys.has('arrowdown'));
    const kRight =
      Number(this.keys.has('d') || this.keys.has('arrowright')) -
      Number(this.keys.has('a') || this.keys.has('arrowleft'));
    const fwdIn = Math.max(-1, Math.min(1, kFwd + this.touchMoveY));
    const rightIn = Math.max(-1, Math.min(1, kRight + this.touchMoveX));
    const mag = Math.hypot(fwdIn, rightIn);

    const prevX = this.guardPos.x;
    const prevZ = this.guardPos.z;
    const prevFloor = this.getFloorHeight(prevX, prevZ);

    let speed = 0;
    if (mag > 0.05) {
      const forward = cam.getTarget().subtract(cam.position);
      forward.y = 0;
      forward.normalize();
      // Babylon left-handed: Up × forward = +right
      const right = Vector3.Cross(Vector3.Up(), forward).normalize();
      const moveDir = forward.scale(fwdIn / mag).add(right.scale(rightIn / mag)).normalize();

      const sprinting = this.keys.has('shift');
      speed = sprinting ? 6.8 : 4.2;
      const nx = this.guardPos.x + moveDir.x * speed * dt;
      const nz = this.guardPos.z + moveDir.z * speed * dt;

      if (this.canStandAt(nx, nz)) {
        const nextFloor = this.getFloorHeight(nx, nz);
        if (!this.grounded || Math.abs(nextFloor - prevFloor) <= 0.72) {
          this.guardPos.x = nx;
          this.guardPos.z = nz;
        }
      } else if (this.canStandAt(nx, prevZ)) {
        const nextFloor = this.getFloorHeight(nx, prevZ);
        if (!this.grounded || Math.abs(nextFloor - prevFloor) <= 0.72) this.guardPos.x = nx;
      } else if (this.canStandAt(prevX, nz)) {
        const nextFloor = this.getFloorHeight(prevX, nz);
        if (!this.grounded || Math.abs(nextFloor - prevFloor) <= 0.72) this.guardPos.z = nz;
      }

      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - this.guardYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.guardYaw += diff * Math.min(1, dt * 12);
    }

    if ((this.keys.has(' ') || this.jumpQueued) && this.grounded) {
      this.guardVelY = 6.6;
      this.grounded = false;
      this.jumpQueued = false;
    }

    const floorY = this.getFloorHeight(this.guardPos.x, this.guardPos.z);
    if (!this.grounded) {
      this.guardVelY -= 18 * dt;
      this.guardPos.y += this.guardVelY * dt;
      if (this.guardPos.y <= floorY && this.guardVelY <= 0) {
        this.guardPos.y = floorY;
        this.guardVelY = 0;
        this.grounded = true;
      }
    } else {
      this.guardPos.y = floorY;
    }

    root.position.copyFrom(this.guardPos);
    root.rotation.y = this.guardYaw;

    // Articulated procedural animations
    if (speed > 0 && this.grounded) {
      this.walkAnim += dt * (speed > 5 ? 12 : 8);
      const swing = Math.sin(this.walkAnim) * 0.55;
      if (this.guardLeftLeg) this.guardLeftLeg.rotation.x = swing;
      if (this.guardRightLeg) this.guardRightLeg.rotation.x = -swing;
      if (this.guardLeftArm) this.guardLeftArm.rotation.x = -swing * 0.65;
      if (this.guardCloak) this.guardCloak.rotation.x = 0.25 + Math.abs(swing) * 0.35;
      if (this.guardTorso) this.guardTorso.position.y = 0.78 + Math.abs(Math.sin(this.walkAnim)) * 0.05;
    } else {
      if (this.guardLeftLeg) this.guardLeftLeg.rotation.x *= 0.82;
      if (this.guardRightLeg) this.guardRightLeg.rotation.x *= 0.82;
      if (this.guardLeftArm) this.guardLeftArm.rotation.x *= 0.82;
      if (this.guardCloak) this.guardCloak.rotation.x = 0.14 + Math.sin(this.elapsed * 2.2) * 0.05;
      if (this.guardTorso) this.guardTorso.position.y = 0.78 + Math.sin(this.elapsed * 2.4) * 0.025;
    }

    if (this.guardRightArm) {
      this.guardRightArm.rotation.x = -0.15 - this.shootRecoil * 0.32;
    }

    // Subtle screen shake decay & smooth camera tracking
    this.screenShake = Math.max(0, this.screenShake - dt * 2.5);
    const sx = (Math.random() - 0.5) * this.screenShake * 0.22;
    const sy = (Math.random() - 0.5) * this.screenShake * 0.22;
    cam.setTarget(this.guardPos.add(new Vector3(sx, 1.7 + sy, 0)));
  }

  private updateAlliedArchers(dt: number): void {
    if (!this.waveActive || this.enemies.length === 0) return;

    for (const archer of this.archers) {
      archer.fireCooldown -= dt;
      if (archer.fireCooldown > 0) continue;

      // Target nearest enemy
      let nearest = this.enemies[0];
      let bestDist = nearest.root.position.z;
      for (const e of this.enemies) {
        if (e.root.position.z < bestDist) {
          bestDist = e.root.position.z;
          nearest = e;
        }
      }
      if (nearest && bestDist < 42) {
        const origin = archer.root.position.add(new Vector3(0, 1.35, 0.4));
        const aim = nearest.root.position.add(new Vector3(0, 1.1, 0)).subtract(origin);
        archer.root.rotation.y = Math.atan2(aim.x, aim.z);
        this.spawnProjectile(origin, aim, 'longbow', true);
        archer.fireCooldown = 1.9 + Math.random() * 0.8;
      }
    }
  }

  private updateEnemies(dt: number): void {
    const gateZ = CASTLE_LAYOUT.gateZ + 0.65;

    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) {
        e.hitFlash -= dt * 5;
        const m = e.body.material as StandardMaterial;
        if (m) {
          m.emissiveColor = e.hitFlash > 0
            ? new Color3(0.9, 0.72, 0.45)
            : new Color3(0.08, 0.03, 0.02);
        }
      }

      // Billboard overhead HP bars toward camera
      if (this.camera) {
        e.hpBarBg.lookAt(this.camera.position);
        e.hpBarFill.lookAt(this.camera.position);
      }

      const dz = e.root.position.z - gateZ;
      if (dz > 0.25) {
        const dx = e.targetX - e.root.position.x;
        const dist = Math.hypot(dx, dz);
        e.root.position.x += (dx / dist) * e.speed * dt;
        e.root.position.z -= (dz / dist) * e.speed * dt;
        e.phase += dt * e.speed * 2.2;
        e.body.position.y = Math.abs(Math.sin(e.phase)) * 0.14 + (e.kind === 'hulker' ? 1.24 : e.kind === 'brute' ? 0.92 : 0.68);
        e.root.rotation.y = Math.atan2(dx, -dz) + Math.PI;
      } else {
        // Batter the front castle gate!
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.kind === 'hulker' ? 1.6 : 1.15;
          const remaining = this.kingdom.damageGate(e.damage);
          playGateImpact();
          this.screenShake = 0.65;
          this.spawnBurst(new Vector3(e.root.position.x, 1.3, CASTLE_LAYOUT.gateZ + 0.1), new Color3(0.9, 0.45, 0.2), 5);
          if (remaining <= 0) {
            this.gameOver = true;
            this.setBanner('The south gate has fallen');
            this.emitHud();
            return;
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.velocity.y -= 9.8 * p.gravityScale * dt;
      const move = p.velocity.scale(dt);
      p.mesh.position.addInPlace(move);

      if (p.velocity.lengthSquared() > 0.01) {
        p.mesh.lookAt(p.mesh.position.add(p.velocity));
        p.mesh.rotate(Vector3.Right(), Math.PI / 2);
      }

      let remove = p.life <= 0 || p.mesh.position.y <= 0.05;

      if (!remove) {
        for (let j = this.enemies.length - 1; j >= 0; j -= 1) {
          const e = this.enemies[j];
          const center = e.root.position.add(new Vector3(0, e.kind === 'hulker' ? 1.3 : 0.9, 0));
          const dist = Vector3.Distance(p.mesh.position, center);
          if (dist < e.radius + 0.52) {
            e.hp -= p.damage;
            e.hitFlash = 1;
            const ratio = Math.max(0.01, e.hp / e.maxHp);
            e.hpBarFill.scaling.x = ratio;
            playEnemyHit();
            this.spawnBurst(p.mesh.position.clone(), new Color3(1.0, 0.72, 0.3), 6);

            if (e.hp <= 0) {
              this.spawnBurst(center, new Color3(1.0, 0.45, 0.16), 12);
              if (!p.fromAlly) {
                this.kingdom.recordEnemyKill(e.gold);
                playCoinReward();
              } else {
                this.kingdom.recordEnemyKill(Math.ceil(e.gold * 0.6));
              }
              e.root.dispose(false, true);
              this.enemies.splice(j, 1);
            }
            remove = true;
            break;
          }
        }
      }

      if (remove) {
        p.mesh.dispose(false, true);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateSparks(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.life += dt;
      s.velocity.y -= 12 * dt;
      s.mesh.position.addInPlace(s.velocity.scale(dt));
      const scale = Math.max(0.01, 1 - s.life / s.maxLife);
      s.mesh.scaling.setAll(scale);
      if (s.life >= s.maxLife) {
        s.mesh.dispose(false, true);
        this.sparks.splice(i, 1);
      }
    }
  }

  private setBanner(message: string): void {
    this.bannerMessage = message;
    this.bannerTimer = 4.2;
  }

  // ===== Public controls called by React HUD / touch buttons =====

  fireWeapon(): void {
    if (this.gameOver || this.paused || !this.camera || !this.guardRoot) return;
    if (this.fireCooldown > 0) return;

    const id = this.kingdom.data.selectedWeapon;
    if (!this.kingdom.data.unlockedWeapons[id]) return;
    const lvl = this.kingdom.data.weaponLevels[id];
    this.fireCooldown = getWeaponCooldown(id, lvl);
    this.shootRecoil = 1;

    // Face camera look direction when firing
    const lookDir = this.camera.getTarget().subtract(this.camera.position).normalize();
    this.guardYaw = Math.atan2(lookDir.x, lookDir.z);

    const origin = this.guardPos.add(new Vector3(0, 1.55, 0)).add(lookDir.scale(0.8));

    // Gentle reticle aim-assist toward nearest enemy aligned near camera forward ray
    let bestDir = lookDir.clone();
    let bestDot = 0.965;
    for (const e of this.enemies) {
      const target = e.root.position.add(new Vector3(0, e.kind === 'hulker' ? 1.3 : 0.95, 0));
      const toEnemy = target.subtract(origin).normalize();
      const dot = Vector3.Dot(lookDir, toEnemy);
      if (dot > bestDot) {
        bestDot = dot;
        bestDir = toEnemy;
      }
    }

    this.spawnProjectile(origin, bestDir, id, false);
    this.screenShake = id === 'crossbow' ? 0.25 : 0.12;
    playBowRelease(id !== 'longbow');
  }

  selectWeapon(id: WeaponId): void {
    const d = this.kingdom.data;
    if (!d.unlockedWeapons[id]) {
      const cost = WEAPONS[id].unlockCost;
      if (d.gold < cost) {
        this.setBanner(`Need ${cost}g to unlock ${WEAPONS[id].name}`);
        this.emitHud();
        return;
      }
      d.gold -= cost;
      d.unlockedWeapons[id] = true;
      this.setBanner(`Unlocked ${WEAPONS[id].name}!`);
      playCoinReward();
    }
    d.selectedWeapon = id;
    this.kingdom.save();
    this.syncWeaponMesh();
    this.emitHud();
  }

  upgradeSelectedWeapon(): void {
    const d = this.kingdom.data;
    const id = d.selectedWeapon;
    const cur = d.weaponLevels[id];
    if (cur >= WEAPONS[id].maxLevel) return;
    const cost = getUpgradeCost(id, cur);
    if (d.gold < cost) return;
    d.gold -= cost;
    d.weaponLevels[id] = cur + 1;
    this.kingdom.save();
    playCastleExpand();
    this.setBanner(`${WEAPONS[id].name} upgraded to level ${cur + 1}`);
    this.emitHud();
  }

  repairGate(): void {
    const d = this.kingdom.data;
    if (d.gold < GATE_REPAIR_COST || d.gateHp >= d.gateMaxHp) return;
    d.gold -= GATE_REPAIR_COST;
    this.kingdom.repairGate(GATE_REPAIR_AMOUNT);
    playCoinReward();
    this.setBanner(`Gate reinforced (+${GATE_REPAIR_AMOUNT} HP)`);
    this.emitHud();
  }

  callWaveNow(): void {
    if (this.waveActive || this.gameOver) return;
    this.spawnWave();
  }

  retryAfterDefeat(): void {
    for (const e of this.enemies) e.root.dispose(false, true);
    this.enemies = [];
    for (const p of this.projectiles) p.mesh.dispose(false, true);
    this.projectiles = [];
    this.pendingSpawns = [];
    this.waveActive = false;
    this.gameOver = false;
    this.guardHp = this.guardMaxHp;
    this.guardPos.set(0, CASTLE_LAYOUT.wallY, 4.3);
    this.kingdom.resetAfterDefeat();
    this.setBanner('The gate is rebuilt. Hold the wall.');
    this.emitHud();
  }

  setTouchMove(x: number, y: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveY = Math.max(-1, Math.min(1, y));
  }

  lookTouch(dx: number, dy: number): void {
    if (!this.camera) return;
    this.camera.alpha -= dx * 0.0055;
    this.camera.beta = Math.max(0.58, Math.min(1.48, this.camera.beta - dy * 0.0045));
  }

  jump(): void {
    this.jumpQueued = true;
  }

  startWatch(): void {
    if (this.introPhase !== 'intro' || !this.camera) return;
    this.lerpFromAlpha = this.camera.alpha;
    this.lerpFromBeta = this.camera.beta;
    this.lerpFromRadius = this.camera.radius;
    this.lerpFromTarget = this.camera.getTarget().clone();
    this.introTransitionElapsed = 0;
    this.introPhase = 'transition';
    playWaveHorn();
    this.emitHud();
  }

  setPaused(paused: boolean): void {
    if (this.introPhase !== 'gameplay') return;
    this.paused = paused;
    this.emitHud();
  }

  private emitHud(): void {
    const d = this.kingdom.data;
    const tierSpec = getCastleTierSpec(d.castleTier);
    const nextTier = d.castleTier < 5 ? getCastleTierSpec(d.castleTier + 1) : null;
    const maxCd = getWeaponCooldown(d.selectedWeapon, d.weaponLevels[d.selectedWeapon]);

    this.onHud({
      totalHours: d.totalHours,
      day: this.kingdom.day,
      week: this.kingdom.week,
      month: this.kingdom.month,
      year: this.kingdom.year,
      season: this.kingdom.season,
      hourOfDay: this.kingdom.hourOfDay,
      guardHp: Math.round(this.guardHp),
      guardMaxHp: this.guardMaxHp,
      gateHp: Math.round(d.gateHp),
      gateMaxHp: d.gateMaxHp,
      gold: d.gold,
      selectedWeapon: d.selectedWeapon,
      weaponLevels: {...d.weaponLevels},
      unlockedWeapons: {...d.unlockedWeapons},
      weaponCooldownRatio: Math.max(0, Math.min(1, this.fireCooldown / maxCd)),
      castleTier: d.castleTier,
      castleName: tierSpec.name,
      nextTierCost: nextTier ? nextTier.treasuryCost : null,
      population: d.population,
      treasury: d.treasury,
      food: d.food,
      garrisonArchers: tierSpec.garrisonArchers,
      waveNumber: d.waveNumber,
      wavesWon: d.wavesWon,
      totalKills: d.totalKills,
      waveActive: this.waveActive,
      enemiesRemaining: this.enemies.length + this.pendingSpawns.length,
      nextWaveDays: this.kingdom.daysUntilWave,
      onWall: this.guardPos.y >= CASTLE_LAYOUT.wallY - 0.5,
      gameOver: this.gameOver,
      banner: this.bannerMessage,
      webglError: this.webglError,
      paused: this.paused,
      introPhase: this.introPhase,
    });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.kingdom.save();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.mats?.dispose();
    this.scene?.dispose();
    this.engine?.dispose();
  }
}
