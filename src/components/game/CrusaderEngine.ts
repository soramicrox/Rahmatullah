import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {ArcRotateCamera} from '@babylonjs/core/Cameras/arcRotateCamera';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import '@babylonjs/core/Culling/ray';
import '@babylonjs/core/Meshes/instancedMesh';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh';
import {Color3, Color4} from '@babylonjs/core/Maths/math.color';
import {Matrix, Vector3} from '@babylonjs/core/Maths/math.vector';
import {Plane} from '@babylonjs/core/Maths/math.plane';
import {
  GRID_SIZE,
  TILE_SIZE,
  canAfford,
  generateMapLayout,
  getBuildingById,
  getDifficultyById,
  getFactionById,
  getMapById,
  getUnitById,
  gridToWorld,
  recordMatchResult,
  saveGraphicsQuality,
  worldToGrid,
  type BuildingType,
  type CommandStance,
  type DifficultyDefinition,
  type FactionDefinition,
  type GameHudSnapshot,
  type GamePhase,
  type GraphicsQuality,
  type MapDefinition,
  type MapLayout,
  type MatchSummary,
  type Resources,
  type SkirmishConfig,
  type UnitType,
} from './gameData';

export interface LoadProgressUpdate {
  percent: number;
  label: string;
}

interface PlacedBuilding {
  id: number;
  type: BuildingType;
  col: number;
  row: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  bonusMult: number;
  attackTimer: number;
  spawnAnim: number;
  hitFlash: number;
  root: TransformNode;
  hpBarBg: Mesh;
  hpBarFill: Mesh;
  meshes: Mesh[];
}

interface KeepEntity {
  team: 'player' | 'enemy';
  col: number;
  row: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  attackTimer: number;
  root: TransformNode;
  bannerMesh: Mesh;
  meshes: Mesh[];
}

interface UnitEntity {
  id: number;
  team: 'player' | 'enemy';
  type: UnitType;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  damage: number;
  range: number;
  speed: number;
  attackCooldown: number;
  attackTimer: number;
  hitFlash: number;
  walkPhase: number;
  lungeTimer: number;
  root: TransformNode;
  bodyMesh: Mesh;
  weaponMesh: Mesh;
  hpBarBg: Mesh;
  hpBarFill: Mesh;
  baseBodyColor: Color3;
}

interface ProjectileEntity {
  mesh: Mesh;
  team: 'player' | 'enemy';
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  elapsed: number;
  duration: number;
  damage: number;
  targetKind: 'unit' | 'building' | 'keep';
  targetId: number;
}

interface ParticleBurst {
  mesh: Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface TrainingItem {
  type: UnitType;
  elapsed: number;
  duration: number;
}

class SoundSynth {
  private ctx: AudioContext | null = null;
  public muted = false;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (AudioCtor) {
        this.ctx = new AudioCtor();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public playBuild(): void {
    this.tone(180, 95, 0.14, 'triangle', 0.11);
  }

  public playRecruit(): void {
    this.tone(330, 494, 0.12, 'triangle', 0.08);
  }

  public playArrow(): void {
    this.tone(680, 290, 0.07, 'sine', 0.035);
  }

  public playHit(): void {
    this.tone(130, 65, 0.08, 'sawtooth', 0.04);
  }

  public playOrder(): void {
    this.tone(392, 523, 0.14, 'triangle', 0.08);
  }

  public playVictory(): void {
    this.tone(392, 392, 0.12, 'triangle', 0.1);
    window.setTimeout(() => this.tone(494, 494, 0.12, 'triangle', 0.1), 130);
    window.setTimeout(() => this.tone(587, 784, 0.35, 'triangle', 0.11), 260);
  }

  public playDefeat(): void {
    this.tone(240, 170, 0.25, 'sawtooth', 0.09);
    window.setTimeout(() => this.tone(165, 110, 0.45, 'sawtooth', 0.09), 260);
  }

  private tone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore transient audio errors
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

function hexToColor3(hex: string): Color3 {
  return Color3.FromHexString(hex);
}

export class CrusaderEngine {
  private canvas: HTMLCanvasElement;
  private config: SkirmishConfig;
  private mapDef: MapDefinition;
  private playerFaction: FactionDefinition;
  private enemyFaction: FactionDefinition;
  private difficultyDef: DifficultyDefinition;
  private quality: GraphicsQuality;
  private onHudUpdate: (snapshot: GameHudSnapshot) => void;

  private engine: Engine | null = null;
  private scene: Scene | null = null;
  private camera: ArcRotateCamera | null = null;
  private dirLight: DirectionalLight | null = null;
  private shadowGenerator: ShadowGenerator | null = null;
  private disposed = false;

  private layout!: MapLayout;
  private groundPlaneMesh: Mesh | null = null;
  private previewMesh: Mesh | null = null;
  private previewValidMat: StandardMaterial | null = null;
  private previewInvalidMat: StandardMaterial | null = null;

  // Shared materials cache
  private mats = new Map<string, StandardMaterial>();
  private arrowMat: StandardMaterial | null = null;
  private particleMat: StandardMaterial | null = null;
  private hpBgMat: StandardMaterial | null = null;
  private hpPlayerMat: StandardMaterial | null = null;
  private hpEnemyMat: StandardMaterial | null = null;

  // Gameplay state
  private phase: GamePhase = 'loading';
  private resources: Resources = {wood: 0, stone: 0, food: 0, gold: 0};
  private incomePerSec: Resources = {wood: 0, stone: 0, food: 0, gold: 0};
  private basePopCap = 12;
  private stance: CommandStance = 'defend';
  private selectedBuild: BuildingType | null = null;
  private placementNotice: string | null = null;
  private noticeTimer = 0;

  private buildings: PlacedBuilding[] = [];
  private units: UnitEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private particles: ParticleBurst[] = [];
  private trainingQueue: TrainingItem[] = [];
  private playerKeep!: KeepEntity;
  private enemyKeep!: KeepEntity;
  private nextEntityId = 1;

  private elapsedSeconds = 0;
  private waveNumber = 0;
  private waveTimer = 0;
  private buildingsConstructed = 0;
  private unitsTrained = 0;
  private enemiesDefeated = 0;
  private matchSummary: MatchSummary | null = null;

  private hudEmitAccum = 0;
  private animClock = 0;
  private targetCameraAlpha = -Math.PI / 2;
  private cameraAlphaLerpActive = false;

  private sfx = new SoundSynth();

  // Touch & pointer state for smooth mobile pan / pinch / tap-to-place
  private activePointers = new Map<number, {x: number; y: number}>();
  private pointerDownPos: {x: number; y: number} | null = null;
  private pointerMovedDist = 0;
  private prevPinchDist: number | null = null;
  private lastDragCenter: {x: number; y: number} | null = null;
  private hoverTile: {col: number; row: number} | null = null;
  private resizeHandler: (() => void) | null = null;
  private keysHeld = new Set<string>();
  private keyDownHandler: ((e: KeyboardEvent) => void) | null = null;
  private keyUpHandler: ((e: KeyboardEvent) => void) | null = null;
  private cleanupPointerListeners: (() => void) | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    config: SkirmishConfig,
    quality: GraphicsQuality,
    onHudUpdate: (snapshot: GameHudSnapshot) => void,
  ) {
    this.canvas = canvas;
    this.config = config;
    this.mapDef = getMapById(config.mapId);
    this.playerFaction = getFactionById(config.playerFaction);
    this.enemyFaction = getFactionById(config.enemyFaction);
    this.difficultyDef = getDifficultyById(config.difficulty);
    this.quality = quality;
    this.onHudUpdate = onHudUpdate;
    this.resources = {...this.mapDef.startingResources};
    this.waveTimer = this.difficultyDef.initialWaveDelaySec;
  }

  public async init(onProgress: (update: LoadProgressUpdate) => void): Promise<void> {
    if (this.disposed) return;

    // Stage 1: Engine & Scene setup
    onProgress({percent: 12, label: 'Initializing WebGL Engine...'});
    await nextAnimationFrame();
    if (this.disposed) return;

    this.engine = new Engine(this.canvas, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      failIfMajorPerformanceCaveat: false,
      antialias: true,
    });
    this.applyScalingLevel();

    this.scene = new Scene(this.engine);
    this.scene.clearColor = Color4.FromColor3(hexToColor3(this.mapDef.skyTint), 1);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogColor = hexToColor3(this.mapDef.fogTint);
    this.scene.fogDensity = 0.0082;
    this.scene.ambientColor = new Color3(0.32, 0.29, 0.24);
    this.scene.autoClearDepthAndStencil = true;

    // Touch-friendly ArcRotateCamera (custom pan/pinch handlers drive smooth RTS control)
    this.camera = new ArcRotateCamera(
      'rtsCamera',
      this.targetCameraAlpha,
      0.86,
      27,
      new Vector3(0, 0, 5.5),
      this.scene,
    );
    this.camera.lowerBetaLimit = 0.54;
    this.camera.upperBetaLimit = 1.16;
    this.camera.lowerRadiusLimit = 13;
    this.camera.upperRadiusLimit = 46;
    this.camera.minZ = 0.5;
    this.camera.maxZ = 140;

    // Exactly 1 HemisphericLight + 1 DirectionalLight for mobile speed
    const hemi = new HemisphericLight('hemiLight', new Vector3(0.15, 1, -0.2), this.scene);
    hemi.intensity = 0.88;
    hemi.diffuse = new Color3(1.0, 0.96, 0.88);
    hemi.groundColor = new Color3(0.56, 0.48, 0.36);
    hemi.specular = new Color3(0.12, 0.12, 0.12);

    this.dirLight = new DirectionalLight('sunLight', new Vector3(-0.52, -0.82, 0.34), this.scene);
    this.dirLight.position = new Vector3(18, 28, -14);
    this.dirLight.intensity = 1.05;
    this.dirLight.diffuse = new Color3(1.0, 0.92, 0.76);
    this.dirLight.specular = new Color3(0.25, 0.22, 0.16);
    this.dirLight.shadowMinZ = 4;
    this.dirLight.shadowMaxZ = 75;

    this.setupShadowGenerator();
    this.createSharedMaterials();

    onProgress({percent: 42, label: 'Generating Procedural 3D Terrain & Castle...'});
    await nextAnimationFrame();
    if (this.disposed) return;

    // Stage 2: Procedural Map, Instanced Props, Keeps, Preview Mesh, Starting Troops
    this.layout = generateMapLayout(this.config.mapId);
    this.buildTerrainAndEnvironment();
    this.playerKeep = this.createKeep('player', this.layout.playerKeep.col, this.layout.playerKeep.row, this.playerFaction, 760);
    this.enemyKeep = this.createKeep('enemy', this.layout.enemyKeep.col, this.layout.enemyKeep.row, this.enemyFaction, this.difficultyDef.enemyKeepHp);
    this.createPlacementPreview();
    this.spawnInitialGarrisons();
    this.recalculateIncome();

    onProgress({percent: 78, label: 'Warming Up Shaders & Shadows...'});
    await nextAnimationFrame();
    if (this.disposed) return;

    // Stage 3: Wait for Babylon scene readiness + render 2 actual warm-up frames
    await this.waitForSceneReady();
    if (this.disposed || !this.scene) return;
    this.scene.render();
    await nextAnimationFrame();
    if (this.disposed || !this.scene) return;
    this.scene.render();

    this.bindInputListeners();
    this.resizeHandler = () => this.engine?.resize();
    window.addEventListener('resize', this.resizeHandler);

    this.phase = 'ready';
    this.emitHud();
    onProgress({percent: 100, label: 'Battlefield Ready'});

    // Start live render loop so banners flutter and camera idles warmly behind ready button
    this.engine.runRenderLoop(() => {
      if (this.disposed || !this.scene || !this.engine) return;
      const dt = Math.min(0.05, Math.max(0.001, this.engine.getDeltaTime() / 1000));
      this.updateFrame(dt);
      this.scene.render();
    });
  }

  private waitForSceneReady(): Promise<void> {
    if (!this.scene) return Promise.resolve();
    const scene = this.scene;
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      scene.executeWhenReady(finish);
      // Fallback guard so software WebGL never stalls loading screen forever
      window.setTimeout(finish, 2400);
    });
  }

  private applyScalingLevel(): void {
    if (!this.engine) return;
    const dpr = window.devicePixelRatio || 1;
    const maxScale = this.quality === 'high' ? Math.min(dpr, 1.5) : 1.0;
    this.engine.setHardwareScalingLevel(1 / Math.max(0.75, maxScale));
  }

  private setupShadowGenerator(): void {
    if (!this.dirLight) return;
    if (this.shadowGenerator) {
      this.shadowGenerator.dispose();
      this.shadowGenerator = null;
    }
    const mapSize = this.quality === 'high' ? 1024 : 512;
    const sg = new ShadowGenerator(mapSize, this.dirLight);
    sg.useBlurExponentialShadowMap = false;
    sg.usePercentageCloserFiltering = false;
    sg.darkness = this.quality === 'high' ? 0.36 : 0.45;
    sg.bias = 0.004;
    this.shadowGenerator = sg;
  }

  private addShadowCaster(mesh: AbstractMesh): void {
    if (this.shadowGenerator) {
      this.shadowGenerator.addShadowCaster(mesh, false);
    }
  }

  private getMat(key: string, hex: string, options?: {rough?: number; emissiveHex?: string; alpha?: number}): StandardMaterial {
    const existing = this.mats.get(key);
    if (existing) return existing;
    const mat = new StandardMaterial(`mat_${key}`, this.scene!);
    mat.diffuseColor = hexToColor3(hex);
    mat.specularColor = new Color3(0.06, 0.055, 0.045);
    mat.specularPower = options?.rough ? 8 : 22;
    if (options?.emissiveHex) {
      mat.emissiveColor = hexToColor3(options.emissiveHex).scale(0.35);
    }
    if (typeof options?.alpha === 'number') {
      mat.alpha = options.alpha;
    }
    this.mats.set(key, mat);
    return mat;
  }

  private createSharedMaterials(): void {
    this.arrowMat = this.getMat('arrow_shaft', '#F5D076', {emissiveHex: '#FFB020'});
    this.particleMat = this.getMat('particle', '#E8CFA2');
    this.hpBgMat = new StandardMaterial('hp_bg', this.scene!);
    this.hpBgMat.diffuseColor = new Color3(0.06, 0.09, 0.14);
    this.hpBgMat.emissiveColor = new Color3(0.05, 0.08, 0.12);
    this.hpBgMat.disableLighting = true;

    this.hpPlayerMat = new StandardMaterial('hp_player', this.scene!);
    this.hpPlayerMat.diffuseColor = new Color3(0.24, 0.78, 0.52);
    this.hpPlayerMat.emissiveColor = new Color3(0.2, 0.65, 0.42);
    this.hpPlayerMat.disableLighting = true;

    this.hpEnemyMat = new StandardMaterial('hp_enemy', this.scene!);
    this.hpEnemyMat.diffuseColor = new Color3(0.88, 0.3, 0.34);
    this.hpEnemyMat.emissiveColor = new Color3(0.75, 0.22, 0.25);
    this.hpEnemyMat.disableLighting = true;

    this.previewValidMat = new StandardMaterial('prev_valid', this.scene!);
    this.previewValidMat.diffuseColor = hexToColor3('#34D399');
    this.previewValidMat.emissiveColor = hexToColor3('#10B981').scale(0.5);
    this.previewValidMat.alpha = 0.58;

    this.previewInvalidMat = new StandardMaterial('prev_invalid', this.scene!);
    this.previewInvalidMat.diffuseColor = hexToColor3('#EF4444');
    this.previewInvalidMat.emissiveColor = hexToColor3('#DC2626').scale(0.5);
    this.previewInvalidMat.alpha = 0.58;
  }

  private buildTerrainAndEnvironment(): void {
    const scene = this.scene!;
    const boardSpan = GRID_SIZE * TILE_SIZE;

    // Wide outer desert skirt so camera never reveals a floating edge
    const skirt = MeshBuilder.CreateGround('desertSkirt', {width: 118, height: 118, subdivisions: 1}, scene);
    skirt.position.y = -0.34;
    skirt.material = this.getMat('skirt', this.mapDef.groundTint, {rough: 1});
    skirt.receiveShadows = true;
    skirt.freezeWorldMatrix();

    // Invisible crisp raycast plane at y=0 for exact grid placement picking
    this.groundPlaneMesh = MeshBuilder.CreateGround(
      'pickPlane',
      {width: boardSpan, height: boardSpan, subdivisions: 1},
      scene,
    );
    this.groundPlaneMesh.position.y = 0.01;
    this.groundPlaneMesh.visibility = 0;
    this.groundPlaneMesh.isPickable = true;
    this.groundPlaneMesh.freezeWorldMatrix();

    // Thin-instanced terrain tiles grouped by terrain type for minimal draw calls
    const tileBuckets: Record<string, Matrix[]> = {
      sandA: [],
      sandB: [],
      oasis: [],
      rock_ground: [],
      water: [],
      cliff: [],
    };
    const treeCoords: Array<{x: number; z: number; seed: number}> = [];
    const stoneCoords: Array<{x: number; z: number; seed: number}> = [];

    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const tile = this.layout.tiles[row][col];
        const {x, z} = gridToWorld(col, row);
        if (tile.terrain === 'sand') {
          const bucket = (row + col) % 2 === 0 ? 'sandA' : 'sandB';
          tileBuckets[bucket].push(Matrix.Translation(x, -0.15, z));
        } else if (tile.terrain === 'oasis') {
          tileBuckets.oasis.push(Matrix.Translation(x, -0.14, z));
        } else if (tile.terrain === 'rock_ground') {
          tileBuckets.rock_ground.push(Matrix.Translation(x, -0.15 + tile.elevation * 0.5, z));
        } else if (tile.terrain === 'water') {
          tileBuckets.water.push(Matrix.Translation(x, -0.26, z));
        } else if (tile.terrain === 'cliff') {
          tileBuckets.cliff.push(Matrix.Translation(x, tile.elevation * 0.5 - 0.15, z));
        }

        if (tile.resource === 'tree') {
          treeCoords.push({x, z, seed: (col * 17 + row * 31) % 7});
        } else if (tile.resource === 'stone') {
          stoneCoords.push({x, z, seed: (col * 13 + row * 23) % 5});
        }
      }
    }

    const createThinBucket = (
      name: string,
      matrices: Matrix[],
      height: number,
      hex: string,
      options?: {receiveShadows?: boolean; castShadows?: boolean; alpha?: number},
    ) => {
      if (matrices.length === 0) return;
      const base = MeshBuilder.CreateBox(
        `tile_${name}`,
        {width: TILE_SIZE - 0.03, height, depth: TILE_SIZE - 0.03},
        scene,
      );
      base.material = this.getMat(`tile_${name}`, hex, {rough: 1, alpha: options?.alpha});
      base.convertToFlatShadedMesh();
      base.isPickable = false;
      base.receiveShadows = options?.receiveShadows ?? true;
      if (options?.castShadows) {
        this.addShadowCaster(base);
      }
      const buffer = new Float32Array(matrices.length * 16);
      matrices.forEach((m, i) => m.copyToArray(buffer, i * 16));
      base.thinInstanceSetBuffer('matrix', buffer, 16, true);
      base.freezeWorldMatrix();
    };

    const sandBaseHex = this.config.mapId === 'badlands' ? '#C99672' : '#E3C794';
    const sandAltHex = this.config.mapId === 'badlands' ? '#C08A64' : '#D9BC86';

    createThinBucket('sandA', tileBuckets.sandA, 0.3, sandBaseHex);
    createThinBucket('sandB', tileBuckets.sandB, 0.3, sandAltHex);
    createThinBucket('oasis', tileBuckets.oasis, 0.31, '#6FA265');
    createThinBucket('rock_ground', tileBuckets.rock_ground, 0.36, '#A88A6B');
    createThinBucket('water', tileBuckets.water, 0.16, '#3B8CA6', {receiveShadows: false, alpha: 0.9});
    createThinBucket('cliff', tileBuckets.cliff, 1.35, this.config.mapId === 'badlands' ? '#8E5341' : '#A98862', {
      receiveShadows: true,
      castShadows: true,
    });

    // Instanced palm trees (trunk + crown cones) — frozen world matrices
    if (treeCoords.length > 0) {
      const trunkProto = MeshBuilder.CreateCylinder('palmTrunkProto', {height: 1.55, diameterTop: 0.18, diameterBottom: 0.3, tessellation: 6}, scene);
      trunkProto.material = this.getMat('palm_trunk', '#8C5E35', {rough: 1});
      trunkProto.convertToFlatShadedMesh();
      trunkProto.isPickable = false;
      trunkProto.setEnabled(false);

      const leafProto = MeshBuilder.CreateCylinder('palmLeafProto', {height: 0.65, diameterTop: 0.08, diameterBottom: 1.32, tessellation: 6}, scene);
      leafProto.material = this.getMat('palm_leaf', '#3D7D47', {rough: 1});
      leafProto.convertToFlatShadedMesh();
      leafProto.isPickable = false;
      leafProto.setEnabled(false);

      treeCoords.forEach((t, i) => {
        const s = 0.85 + (t.seed % 3) * 0.16;
        const trunk = trunkProto.createInstance(`palmTrunk_${i}`);
        trunk.position.set(t.x + ((t.seed % 3) - 1) * 0.18, 0.72 * s, t.z + ((t.seed % 2) - 0.5) * 0.18);
        trunk.scaling.set(s, s, s);
        trunk.rotation.y = t.seed * 0.9;
        trunk.isPickable = false;
        trunk.freezeWorldMatrix();
        this.addShadowCaster(trunk);

        const crown = leafProto.createInstance(`palmLeaf_${i}`);
        crown.position.set(trunk.position.x, 1.52 * s, trunk.position.z);
        crown.scaling.set(s * 1.1, s, s * 1.1);
        crown.rotation.y = t.seed * 1.2;
        crown.isPickable = false;
        crown.freezeWorldMatrix();
        this.addShadowCaster(crown);
      });
    }

    // Instanced granite rock outcrops — frozen world matrices
    if (stoneCoords.length > 0) {
      const rockProto = MeshBuilder.CreatePolyhedron('rockProto', {type: 1, size: 0.62}, scene);
      rockProto.material = this.getMat('rock_outcrop', this.config.mapId === 'badlands' ? '#7E655B' : '#8A8D93', {rough: 1});
      rockProto.convertToFlatShadedMesh();
      rockProto.isPickable = false;
      rockProto.setEnabled(false);

      stoneCoords.forEach((r, i) => {
        const s = 0.8 + (r.seed % 3) * 0.2;
        const main = rockProto.createInstance(`rockMain_${i}`);
        main.position.set(r.x - 0.16, 0.34 * s, r.z);
        main.scaling.set(1.15 * s, 0.78 * s, 0.95 * s);
        main.rotation.set(0.15, r.seed * 0.8, 0.08);
        main.isPickable = false;
        main.freezeWorldMatrix();
        this.addShadowCaster(main);

        const sub = rockProto.createInstance(`rockSub_${i}`);
        sub.position.set(r.x + 0.36, 0.22 * s, r.z + 0.24);
        sub.scaling.set(0.68 * s, 0.56 * s, 0.66 * s);
        sub.rotation.set(0.3, r.seed * 1.6, 0.2);
        sub.isPickable = false;
        sub.freezeWorldMatrix();
        this.addShadowCaster(sub);
      });
    }

    // Distant framing low-poly dunes around the perimeter (non-pickable)
    const duneProto = MeshBuilder.CreateCylinder('duneProto', {height: 3.4, diameterTop: 4.5, diameterBottom: 18, tessellation: 6}, scene);
    duneProto.material = this.getMat('dune_outer', this.mapDef.groundTint, {rough: 1});
    duneProto.convertToFlatShadedMesh();
    duneProto.isPickable = false;
    duneProto.setEnabled(false);

    const ringPositions = [
      [-26, -14, 1.1], [27, -12, 1.2], [-25, 16, 1.0], [26, 15, 1.25],
      [0, -29, 1.4], [-13, -27, 1.0], [14, -27, 1.05],
      [0, 29, 1.25], [-14, 27, 0.95], [14, 27, 1.0],
    ];
    ringPositions.forEach(([x, z, scale], i) => {
      const dune = duneProto.createInstance(`outerDune_${i}`);
      dune.position.set(x, 0.9 * scale - 0.5, z);
      dune.scaling.set(scale * 1.3, scale * 0.72, scale);
      dune.rotation.y = i * 0.7;
      dune.isPickable = false;
      dune.freezeWorldMatrix();
    });
  }

  private createKeep(
    team: 'player' | 'enemy',
    col: number,
    row: number,
    faction: FactionDefinition,
    maxHp: number,
  ): KeepEntity {
    const scene = this.scene!;
    const {x, z} = gridToWorld(col, row);
    const root = new TransformNode(`keep_${team}`, scene);
    root.position.set(x, 0, z);

    const stoneMat = this.getMat('keep_stone', '#DDD3BE', {rough: 1});
    const darkStoneMat = this.getMat('keep_stone_dark', '#B5A88F', {rough: 1});
    const factionMat = this.getMat(`faction_${team}_${faction.id}`, faction.primaryHex, {rough: 0.6});
    const bannerMat = this.getMat(`banner_${team}_${faction.id}`, faction.bannerHex, {emissiveHex: faction.bannerHex});

    const meshes: Mesh[] = [];
    const register = (m: Mesh, mat: StandardMaterial) => {
      m.material = mat;
      m.convertToFlatShadedMesh();
      m.parent = root;
      m.isPickable = false;
      m.receiveShadows = true;
      this.addShadowCaster(m);
      meshes.push(m);
      return m;
    };

    // Main bastion courtyard plinth
    const base = register(MeshBuilder.CreateBox(`keepBase_${team}`, {width: 4.4, height: 1.55, depth: 4.4}, scene), stoneMat);
    base.position.y = 0.775;

    // Faction trim band
    const trim = register(MeshBuilder.CreateBox(`keepTrim_${team}`, {width: 4.56, height: 0.28, depth: 4.56}, scene), factionMat);
    trim.position.y = 1.4;

    // 4 Corner turrets
    const offsets: Array<[number, number]> = [[-1.75, -1.75], [1.75, -1.75], [-1.75, 1.75], [1.75, 1.75]];
    offsets.forEach(([ox, oz], idx) => {
      const turret = register(MeshBuilder.CreateBox(`keepTurret_${team}_${idx}`, {width: 1.25, height: 2.85, depth: 1.25}, scene), darkStoneMat);
      turret.position.set(ox, 1.425, oz);
      const cap = register(MeshBuilder.CreateCylinder(`keepCap_${team}_${idx}`, {height: 0.85, diameterTop: 0.12, diameterBottom: 1.38, tessellation: 4}, scene), factionMat);
      cap.position.set(ox, 3.25, oz);
      cap.rotation.y = Math.PI / 4;
    });

    // Central citadel tower
    const citadel = register(MeshBuilder.CreateBox(`keepCitadel_${team}`, {width: 2.25, height: 3.9, depth: 2.25}, scene), stoneMat);
    citadel.position.y = 1.95;

    const gate = register(MeshBuilder.CreateBox(`keepGate_${team}`, {width: 1.2, height: 1.05, depth: 0.25}, scene), this.getMat('gate_wood', '#4D331E', {rough: 1}));
    gate.position.set(0, 0.525, team === 'player' ? -2.18 : 2.18);

    // Flagpole & fluttering faction banner
    const pole = register(MeshBuilder.CreateCylinder(`keepPole_${team}`, {height: 2.1, diameter: 0.11, tessellation: 6}, scene), this.getMat('wood_dark', '#4E3722', {rough: 1}));
    pole.position.y = 4.95;

    const bannerMesh = MeshBuilder.CreateBox(`keepBanner_${team}`, {width: 1.35, height: 0.62, depth: 0.08}, scene);
    bannerMesh.material = bannerMat;
    bannerMesh.parent = root;
    bannerMesh.position.set(0.7, 5.55, 0);
    bannerMesh.isPickable = false;
    this.addShadowCaster(bannerMesh);

    // Freeze all static castle meshes for mobile performance (banner stays dynamic)
    root.computeWorldMatrix(true);
    meshes.forEach((m) => m.freezeWorldMatrix());

    return {
      team,
      col,
      row,
      x,
      z,
      hp: maxHp,
      maxHp,
      hitFlash: 0,
      attackTimer: 0.4,
      root,
      bannerMesh,
      meshes,
    };
  }

  private createPlacementPreview(): void {
    this.previewMesh = MeshBuilder.CreateBox(
      'buildPreview',
      {width: TILE_SIZE * 0.94, height: 0.18, depth: TILE_SIZE * 0.94},
      this.scene!,
    );
    this.previewMesh.position.y = 0.12;
    this.previewMesh.isPickable = false;
    this.previewMesh.setEnabled(false);
    this.previewMesh.material = this.previewValidMat;
  }

  private spawnInitialGarrisons(): void {
    // Player starting defenders
    this.spawnUnit('player', 'swordsman', this.playerKeep.x - 1.5, this.playerKeep.z - 2.9);
    this.spawnUnit('player', 'swordsman', this.playerKeep.x + 1.5, this.playerKeep.z - 2.9);
    this.spawnUnit('player', 'archer', this.playerKeep.x, this.playerKeep.z - 3.6);

    // Enemy starting guards
    this.spawnUnit('enemy', 'swordsman', this.enemyKeep.x - 1.4, this.enemyKeep.z + 2.9);
    this.spawnUnit('enemy', 'swordsman', this.enemyKeep.x + 1.4, this.enemyKeep.z + 2.9);
  }

  private isTileValidForBuild(col: number, row: number): {valid: boolean; reason?: string} {
    if (col < 0 || row < 0 || col >= GRID_SIZE || row >= GRID_SIZE) {
      return {valid: false, reason: 'Outside battlefield'};
    }
    const tile = this.layout.tiles[row][col];
    if (tile.reserved) return {valid: false, reason: 'Keep courtyard reserved'};
    if (tile.terrain === 'water') return {valid: false, reason: 'Cannot build on water'};
    if (tile.terrain === 'cliff') return {valid: false, reason: 'Cannot build on cliff'};
    if (tile.resource !== 'none') return {valid: false, reason: 'Resource node occupied'};
    if (this.buildings.some((b) => b.col === col && b.row === row)) {
      return {valid: false, reason: 'Tile already occupied'};
    }
    // Keep builds on player's side of far enemy wall (allow pushing forward to row >= 4)
    if (row <= 3) return {valid: false, reason: 'Too close to Enemy Keep'};
    return {valid: true};
  }

  private getAdjacencyBonus(type: BuildingType, col: number, row: number): number {
    const neighbors = [
      [col - 1, row], [col + 1, row], [col, row - 1], [col, row + 1],
      [col - 1, row - 1], [col + 1, row - 1], [col - 1, row + 1], [col + 1, row + 1],
    ];
    if (type === 'woodcutter') {
      const hasTree = neighbors.some(([c, r]) => this.layout.tiles[r]?.[c]?.resource === 'tree');
      return hasTree ? 1.5 : 1.0;
    }
    if (type === 'quarry') {
      const hasRock = neighbors.some(([c, r]) => this.layout.tiles[r]?.[c]?.resource === 'stone');
      return hasRock ? 1.5 : 1.0;
    }
    if (type === 'farm') {
      return this.layout.tiles[row]?.[col]?.terrain === 'oasis' ? 1.5 : 1.0;
    }
    return 1.0;
  }

  private placeBuilding(type: BuildingType, col: number, row: number): boolean {
    if (this.phase !== 'playing') return false;
    const def = getBuildingById(type);
    const check = this.isTileValidForBuild(col, row);
    if (!check.valid) {
      this.showNotice(check.reason ?? 'Invalid tile');
      return false;
    }
    if (!canAfford(this.resources, def.cost)) {
      this.showNotice(`Need more resources for ${def.name}`);
      return false;
    }

    this.resources.wood -= def.cost.wood ?? 0;
    this.resources.stone -= def.cost.stone ?? 0;
    this.resources.food -= def.cost.food ?? 0;
    this.resources.gold -= def.cost.gold ?? 0;

    const {x, z} = gridToWorld(col, row);
    const bonusMult = this.getAdjacencyBonus(type, col, row);
    const hpMult = type === 'wall' || type === 'tower' ? this.playerFaction.structureHpMult : 1.0;
    const maxHp = Math.round(def.maxHp * hpMult);

    const {root, meshes} = this.buildBuildingMesh(type, x, z);
    const {bg, fill} = this.createHealthBar(root, type === 'tower' ? 3.55 : type === 'wall' ? 1.95 : 2.35, 1.4);
    bg.setEnabled(false);
    fill.setEnabled(false);

    this.buildings.push({
      id: this.nextEntityId++,
      type,
      col,
      row,
      x,
      z,
      hp: maxHp,
      maxHp,
      bonusMult,
      attackTimer: 0.25,
      spawnAnim: 0,
      hitFlash: 0,
      root,
      hpBarBg: bg,
      hpBarFill: fill,
      meshes,
    });

    this.buildingsConstructed += 1;
    this.spawnBurst(x, 0.7, z, 6, '#F5D076');
    this.sfx.playBuild();
    this.recalculateIncome();

    if (bonusMult > 1.0) {
      this.showNotice(`${def.shortName} placed (+50% terrain bonus!)`);
    } else {
      this.showNotice(`${def.shortName} constructed`);
    }

    // Keep Wall selected for quick wall-drawing on mobile!
    if (type !== 'wall') {
      this.selectedBuild = null;
      this.previewMesh?.setEnabled(false);
    }

    this.emitHud();
    return true;
  }

  private buildBuildingMesh(type: BuildingType, x: number, z: number): {root: TransformNode; meshes: Mesh[]} {
    const scene = this.scene!;
    const root = new TransformNode(`bld_${type}_${this.nextEntityId}`, scene);
    root.position.set(x, 0, z);
    root.scaling.set(0.01, 0.01, 0.01);
    const meshes: Mesh[] = [];

    const add = (m: Mesh, mat: StandardMaterial) => {
      m.material = mat;
      m.convertToFlatShadedMesh();
      m.parent = root;
      m.isPickable = false;
      m.receiveShadows = true;
      this.addShadowCaster(m);
      meshes.push(m);
      return m;
    };

    const woodMat = this.getMat('bld_wood', '#8F5E34', {rough: 1});
    const darkWoodMat = this.getMat('bld_wood_dark', '#5C3B20', {rough: 1});
    const stoneMat = this.getMat('bld_stone', '#D5CBB6', {rough: 1});
    const roofMat = this.getMat('bld_roof', '#B85A3A', {rough: 1});
    const wheatMat = this.getMat('bld_wheat', '#E8BD4A', {rough: 1});
    const factionMat = this.getMat(`bld_fac_${this.playerFaction.id}`, this.playerFaction.primaryHex, {rough: 0.65});

    if (type === 'woodcutter') {
      const hut = add(MeshBuilder.CreateBox('wcHut', {width: 1.15, height: 0.85, depth: 1.0}, scene), woodMat);
      hut.position.set(-0.2, 0.425, 0);
      const roof = add(MeshBuilder.CreateCylinder('wcRoof', {height: 0.55, diameterTop: 0.14, diameterBottom: 1.65, tessellation: 4}, scene), darkWoodMat);
      roof.position.set(-0.2, 1.12, 0);
      roof.rotation.y = Math.PI / 4;
      const log = add(MeshBuilder.CreateCylinder('wcLog', {height: 0.72, diameter: 0.28, tessellation: 6}, scene), woodMat);
      log.position.set(0.58, 0.18, 0.25);
      log.rotation.z = Math.PI / 2;
      const log2 = add(MeshBuilder.CreateCylinder('wcLog2', {height: 0.72, diameter: 0.28, tessellation: 6}, scene), darkWoodMat);
      log2.position.set(0.58, 0.36, 0.15);
      log2.rotation.z = Math.PI / 2;
    } else if (type === 'quarry') {
      const base = add(MeshBuilder.CreateBox('qBase', {width: 1.62, height: 0.4, depth: 1.62}, scene), this.getMat('q_pit', '#8C8B88', {rough: 1}));
      base.position.y = 0.2;
      const block1 = add(MeshBuilder.CreateBox('qBlock1', {width: 0.65, height: 0.55, depth: 0.6}, scene), stoneMat);
      block1.position.set(-0.35, 0.65, -0.2);
      const block2 = add(MeshBuilder.CreateBox('qBlock2', {width: 0.52, height: 0.42, depth: 0.52}, scene), this.getMat('q_cut', '#B8B5AE', {rough: 1}));
      block2.position.set(0.38, 0.6, 0.3);
      const cranePole = add(MeshBuilder.CreateBox('qPole', {width: 0.15, height: 1.45, depth: 0.15}, scene), darkWoodMat);
      cranePole.position.set(0.45, 0.9, -0.42);
      const craneArm = add(MeshBuilder.CreateBox('qArm', {width: 1.05, height: 0.12, depth: 0.12}, scene), woodMat);
      craneArm.position.set(0.0, 1.56, -0.42);
    } else if (type === 'farm') {
      const soil = add(MeshBuilder.CreateBox('fSoil', {width: 1.72, height: 0.14, depth: 1.72}, scene), this.getMat('f_soil', '#6E5034', {rough: 1}));
      soil.position.y = 0.07;
      for (const offset of [-0.45, 0, 0.45]) {
        const crop = add(MeshBuilder.CreateBox(`fCrop_${offset}`, {width: 1.38, height: 0.24, depth: 0.28}, scene), wheatMat);
        crop.position.set(0, 0.24, offset);
      }
      const silo = add(MeshBuilder.CreateBox('fSilo', {width: 0.62, height: 0.72, depth: 0.62}, scene), stoneMat);
      silo.position.set(-0.48, 0.42, -0.48);
      const cap = add(MeshBuilder.CreateCylinder('fCap', {height: 0.34, diameterTop: 0.1, diameterBottom: 0.8, tessellation: 4}, scene), roofMat);
      cap.position.set(-0.48, 0.92, -0.48);
      cap.rotation.y = Math.PI / 4;
    } else if (type === 'wall') {
      const wall = add(MeshBuilder.CreateBox('wBody', {width: 1.92, height: 1.25, depth: 1.38}, scene), stoneMat);
      wall.position.y = 0.625;
      const trim = add(MeshBuilder.CreateBox('wTrim', {width: 1.96, height: 0.18, depth: 1.42}, scene), factionMat);
      trim.position.y = 1.05;
      for (const ox of [-0.62, 0, 0.62]) {
        const merlon = add(MeshBuilder.CreateBox(`wMerlon_${ox}`, {width: 0.38, height: 0.32, depth: 0.32}, scene), stoneMat);
        merlon.position.set(ox, 1.4, -0.48);
      }
    } else if (type === 'tower') {
      const shaft = add(MeshBuilder.CreateBox('tShaft', {width: 1.28, height: 2.35, depth: 1.28}, scene), stoneMat);
      shaft.position.y = 1.175;
      const deck = add(MeshBuilder.CreateBox('tDeck', {width: 1.66, height: 0.36, depth: 1.66}, scene), darkWoodMat);
      deck.position.y = 2.48;
      const trim = add(MeshBuilder.CreateBox('tTrim', {width: 1.72, height: 0.16, depth: 1.72}, scene), factionMat);
      trim.position.y = 2.26;
      const turret = add(MeshBuilder.CreateBox('tTurret', {width: 0.34, height: 0.38, depth: 0.34}, scene), stoneMat);
      turret.position.set(-0.62, 2.82, -0.62);
      const turret2 = add(MeshBuilder.CreateBox('tTurret2', {width: 0.34, height: 0.38, depth: 0.34}, scene), stoneMat);
      turret2.position.set(0.62, 2.82, -0.62);
      const archerBody = add(MeshBuilder.CreateCylinder('tArcher', {height: 0.62, diameter: 0.28, tessellation: 6}, scene), factionMat);
      archerBody.position.set(0, 2.94, 0);
    } else {
      // Barracks
      const hall = add(MeshBuilder.CreateBox('bHall', {width: 1.74, height: 1.25, depth: 1.54}, scene), stoneMat);
      hall.position.y = 0.625;
      const roof = add(MeshBuilder.CreateCylinder('bRoof', {height: 0.72, diameterTop: 0.28, diameterBottom: 2.35, tessellation: 4}, scene), factionMat);
      roof.position.y = 1.58;
      roof.rotation.y = Math.PI / 4;
      const door = add(MeshBuilder.CreateBox('bDoor', {width: 0.64, height: 0.72, depth: 0.18}, scene), darkWoodMat);
      door.position.set(0, 0.36, -0.76);
      const flag = add(MeshBuilder.CreateBox('bFlag', {width: 0.12, height: 0.85, depth: 0.12}, scene), factionMat);
      flag.position.set(0.68, 1.55, -0.58);
    }

    return {root, meshes};
  }

  private createHealthBar(parent: TransformNode, yOffset: number, width: number): {bg: Mesh; fill: Mesh} {
    const scene = this.scene!;
    const bg = MeshBuilder.CreatePlane('hpBg', {width, height: 0.16}, scene);
    bg.material = this.hpBgMat;
    bg.parent = parent;
    bg.position.y = yOffset;
    bg.billboardMode = Mesh.BILLBOARDMODE_ALL;
    bg.isPickable = false;

    const fill = MeshBuilder.CreatePlane('hpFill', {width: width - 0.06, height: 0.1}, scene);
    fill.material = this.hpPlayerMat;
    fill.parent = parent;
    fill.position.set(0, yOffset, -0.02);
    fill.billboardMode = Mesh.BILLBOARDMODE_ALL;
    fill.isPickable = false;
    return {bg, fill};
  }

  private spawnUnit(team: 'player' | 'enemy', type: UnitType, x: number, z: number): UnitEntity {
    const scene = this.scene!;
    const def = getUnitById(type);
    const faction = team === 'player' ? this.playerFaction : this.enemyFaction;
    const statMult = team === 'enemy' ? this.difficultyDef.enemyUnitStatMult : 1.0;

    const root = new TransformNode(`unit_${team}_${type}_${this.nextEntityId}`, scene);
    root.position.set(x, 0, z);

    const bodyMat = new StandardMaterial(`uBody_${this.nextEntityId}`, scene);
    const baseBodyColor = hexToColor3(faction.primaryHex);
    bodyMat.diffuseColor = baseBodyColor.clone();
    bodyMat.specularColor = new Color3(0.08, 0.08, 0.08);

    const bodyMesh = MeshBuilder.CreateCylinder(
      `uTorso_${this.nextEntityId}`,
      {height: type === 'swordsman' ? 0.85 : 0.78, diameterTop: 0.34, diameterBottom: 0.48, tessellation: 6},
      scene,
    );
    bodyMesh.material = bodyMat;
    bodyMesh.convertToFlatShadedMesh();
    bodyMesh.parent = root;
    bodyMesh.position.y = 0.45;
    bodyMesh.isPickable = false;
    this.addShadowCaster(bodyMesh);

    const head = MeshBuilder.CreateSphere(`uHead_${this.nextEntityId}`, {diameter: 0.34, segments: 5}, scene);
    head.material = this.getMat('unit_skin', '#EAD0B0', {rough: 1});
    head.parent = root;
    head.position.y = 1.0;
    head.isPickable = false;

    const weaponMesh = MeshBuilder.CreateBox(
      `uWep_${this.nextEntityId}`,
      type === 'swordsman'
        ? {width: 0.1, height: 0.65, depth: 0.14}
        : {width: 0.08, height: 0.72, depth: 0.24},
      scene,
    );
    weaponMesh.material = this.getMat(
      type === 'swordsman' ? 'wep_steel' : 'wep_bow',
      type === 'swordsman' ? '#CBD5E1' : '#8A5A2F',
    );
    weaponMesh.parent = root;
    weaponMesh.position.set(0.32, 0.64, 0.16);
    weaponMesh.isPickable = false;

    const {bg, fill} = this.createHealthBar(root, 1.48, 0.82);
    fill.material = team === 'player' ? this.hpPlayerMat : this.hpEnemyMat;
    bg.setEnabled(false);
    fill.setEnabled(false);

    const maxHp = Math.round(def.maxHp * statMult);
    const damage =
      def.damage *
      statMult *
      (type === 'swordsman' ? faction.meleeDamageMult : 1.0);
    const range = def.range * (type === 'archer' ? faction.archerRangeMult : 1.0);
    const speed = def.speed * faction.unitSpeedMult;

    const unit: UnitEntity = {
      id: this.nextEntityId++,
      team,
      type,
      x,
      z,
      hp: maxHp,
      maxHp,
      damage,
      range,
      speed,
      attackCooldown: def.attackCooldown,
      attackTimer: 0.2,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      lungeTimer: 0,
      root,
      bodyMesh,
      weaponMesh,
      hpBarBg: bg,
      hpBarFill: fill,
      baseBodyColor,
    };

    this.units.push(unit);
    return unit;
  }

  private spawnProjectile(
    team: 'player' | 'enemy',
    startX: number,
    startY: number,
    startZ: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    damage: number,
    targetKind: 'unit' | 'building' | 'keep',
    targetId: number,
  ): void {
    const mesh = MeshBuilder.CreateCylinder(
      `arrow_${this.nextEntityId++}`,
      {height: 0.72, diameter: 0.08, tessellation: 4},
      this.scene!,
    );
    mesh.material = this.arrowMat;
    mesh.position.set(startX, startY, startZ);
    mesh.isPickable = false;
    const dist = Math.hypot(targetX - startX, targetZ - startZ);
    const duration = Math.max(0.22, Math.min(0.75, dist / 14));

    this.projectiles.push({
      mesh,
      team,
      startX,
      startY,
      startZ,
      targetX,
      targetY,
      targetZ,
      elapsed: 0,
      duration,
      damage,
      targetKind,
      targetId,
    });
  }

  private spawnBurst(x: number, y: number, z: number, count: number, hex: string): void {
    if (this.quality === 'low' && count > 4) count = 4;
    const mat = this.getMat(`burst_${hex}`, hex, {rough: 1});
    for (let i = 0; i < count; i++) {
      const m = MeshBuilder.CreateBox('pt', {size: 0.24}, this.scene!);
      m.material = mat;
      m.position.set(x, y, z);
      m.isPickable = false;
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 2.2;
      this.particles.push({
        mesh: m,
        vx: Math.cos(angle) * spd,
        vy: 2.2 + Math.random() * 2.4,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private recalculateIncome(): void {
    // Base Keep trickle
    let wood = 1.4;
    let stone = 1.0;
    let food = 1.2;
    let gold = 2.4;

    for (const b of this.buildings) {
      const def = getBuildingById(b.type);
      if (def.income) {
        wood += (def.income.wood ?? 0) * b.bonusMult;
        stone += (def.income.stone ?? 0) * b.bonusMult;
        food += (def.income.food ?? 0) * b.bonusMult;
        gold += (def.income.gold ?? 0) * b.bonusMult;
      }
    }

    wood *= this.playerFaction.woodFoodRateMult;
    food *= this.playerFaction.woodFoodRateMult;
    gold *= this.playerFaction.goldRateMult;

    this.incomePerSec = {wood, stone, food, gold};
  }

  private getPopulationCap(): number {
    let cap = this.basePopCap;
    for (const b of this.buildings) {
      const def = getBuildingById(b.type);
      if (def.unitCapBonus) cap += def.unitCapBonus;
    }
    return cap;
  }

  private getPlayerUnitCount(): number {
    return this.units.filter((u) => u.team === 'player').length;
  }

  private getBarracksCount(): number {
    return this.buildings.filter((b) => b.type === 'barracks').length;
  }

  private showNotice(msg: string): void {
    this.placementNotice = msg;
    this.noticeTimer = 2.4;
    this.emitHud();
  }

  private updateFrame(dt: number): void {
    this.animClock += dt;

    // Gentle fluttering banners even before battle begins
    const wave = Math.sin(this.animClock * 4.5) * 0.14;
    if (this.playerKeep) {
      this.playerKeep.bannerMesh.rotation.y = wave;
    }
    if (this.enemyKeep) {
      this.enemyKeep.bannerMesh.rotation.y = -wave;
    }

    // Smooth 90-degree camera rotation lerp
    if (this.camera && this.cameraAlphaLerpActive) {
      const diff = this.targetCameraAlpha - this.camera.alpha;
      if (Math.abs(diff) < 0.005) {
        this.camera.alpha = this.targetCameraAlpha;
        this.cameraAlphaLerpActive = false;
      } else {
        this.camera.alpha += diff * Math.min(1, dt * 8);
      }
    }

    // Desktop WASD / Arrow camera pan support
    if (this.camera && this.keysHeld.size > 0) {
      const panSpeed = 14 * dt;
      let moveForward = 0;
      let moveRight = 0;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveForward += 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveForward -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveRight += 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveRight -= 1;
      if (moveForward !== 0 || moveRight !== 0) {
        this.panCameraByScreenDelta(moveRight * panSpeed, -moveForward * panSpeed);
      }
    }

    this.updateParticles(dt);

    if (this.phase !== 'playing') {
      return;
    }

    this.elapsedSeconds += dt;
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) {
        this.placementNotice = null;
      }
    }

    // Economy tick
    this.resources.wood += this.incomePerSec.wood * dt;
    this.resources.stone += this.incomePerSec.stone * dt;
    this.resources.food += this.incomePerSec.food * dt;
    this.resources.gold += this.incomePerSec.gold * dt;

    // Training queue inside Barracks
    this.updateTrainingQueue(dt);

    // Building bounce-in animations & Archer Tower auto-fire
    this.updateBuildings(dt);

    // Keep self-defense arrows
    this.updateKeepDefense(this.playerKeep, dt);
    this.updateKeepDefense(this.enemyKeep, dt);

    // Enemy wave AI
    this.updateEnemyAI(dt);

    // Unit movement, steering, combat
    this.updateUnits(dt);

    // Arrows
    this.updateProjectiles(dt);

    // Check victory / defeat
    this.checkEndConditions();

    // Emit HUD snapshot ~8x/sec (low React re-render overhead!)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.125) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateTrainingQueue(dt: number): void {
    const barracks = this.buildings.filter((b) => b.type === 'barracks');
    if (barracks.length === 0 || this.trainingQueue.length === 0) return;

    const current = this.trainingQueue[0];
    const speedFactor = 1 + (barracks.length - 1) * 0.45;
    current.elapsed += dt * speedFactor;

    if (current.elapsed >= current.duration) {
      this.trainingQueue.shift();
      const spawnBarracks = barracks[this.unitsTrained % barracks.length];
      this.spawnUnit('player', current.type, spawnBarracks.x + (Math.random() - 0.5) * 0.6, spawnBarracks.z - 1.55);
      this.unitsTrained += 1;
      this.sfx.playRecruit();
      this.spawnBurst(spawnBarracks.x, 0.7, spawnBarracks.z - 1.4, 4, this.playerFaction.bannerHex);
    }
  }

  private updateBuildings(dt: number): void {
    for (const b of this.buildings) {
      // Placement bounce animation -> freezeWorldMatrix once settled
      if (b.spawnAnim < 1) {
        b.spawnAnim = Math.min(1, b.spawnAnim + dt * 3.1);
        const t = b.spawnAnim;
        const overshoot = 1 + Math.sin(t * Math.PI) * 0.22 * (1 - t);
        const ease = 1 - Math.pow(1 - t, 3);
        const s = Math.max(0.05, ease * overshoot);
        b.root.scaling.set(s, s * (1 + (1 - t) * 0.16), s);
        if (b.spawnAnim >= 1) {
          b.root.scaling.set(1, 1, 1);
          b.root.computeWorldMatrix(true);
          b.meshes.forEach((m) => m.freezeWorldMatrix());
        }
      }

      if (b.hitFlash > 0) {
        b.hitFlash = Math.max(0, b.hitFlash - dt);
      }

      // Archer Tower auto-fire
      if (b.type === 'tower') {
        b.attackTimer -= dt;
        if (b.attackTimer <= 0) {
          const towerRange = 8.4 * this.playerFaction.archerRangeMult;
          const target = this.findNearestUnit(b.x, b.z, 'enemy', towerRange);
          if (target) {
            this.spawnProjectile('player', b.x, 3.0, b.z, target.x, 0.8, target.z, 18, 'unit', target.id);
            this.sfx.playArrow();
            b.attackTimer = 0.88;
          } else {
            b.attackTimer = 0.15;
          }
        }
      }
    }
  }

  private updateKeepDefense(keep: KeepEntity, dt: number): void {
    keep.attackTimer -= dt;
    if (keep.attackTimer > 0) return;

    const enemyTeam = keep.team === 'player' ? 'enemy' : 'player';
    const range = 9.0;
    const target = this.findNearestUnit(keep.x, keep.z, enemyTeam, range);
    if (target) {
      this.spawnProjectile(keep.team, keep.x, 4.1, keep.z, target.x, 0.8, target.z, 16, 'unit', target.id);
      if (keep.team === 'player') {
        this.sfx.playArrow();
      }
      keep.attackTimer = 1.05;
    } else {
      keep.attackTimer = 0.25;
    }
  }

  private updateEnemyAI(dt: number): void {
    this.waveTimer -= dt;
    if (this.waveTimer > 0) return;

    this.waveNumber += 1;
    this.waveTimer = Math.max(15, this.difficultyDef.waveIntervalSec - Math.min(6, this.waveNumber * 0.6));

    const enemyCount = this.units.filter((u) => u.team === 'enemy').length;
    if (enemyCount >= 22) return;

    const count = Math.min(10, this.difficultyDef.waveBaseSize + Math.floor((this.waveNumber - 1) * 0.75));
    for (let i = 0; i < count; i++) {
      const isArcher = Math.random() < this.difficultyDef.enemyArcherRatio;
      const offsetX = (i - (count - 1) / 2) * 1.1;
      this.spawnUnit(
        'enemy',
        isArcher ? 'archer' : 'swordsman',
        Math.max(-13, Math.min(13, this.enemyKeep.x + offsetX)),
        this.enemyKeep.z + 2.6 + Math.random() * 1.1,
      );
    }
    this.showNotice(`Enemy Wave ${this.waveNumber} advancing!`);
  }

  private updateUnits(dt: number): void {
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (u.hp <= 0) continue;

      if (u.hitFlash > 0) {
        u.hitFlash = Math.max(0, u.hitFlash - dt);
        const mat = u.bodyMesh.material as StandardMaterial;
        mat.emissiveColor = u.hitFlash > 0 ? new Color3(0.75, 0.16, 0.12) : Color3.Black();
      }

      if (u.lungeTimer > 0) {
        u.lungeTimer = Math.max(0, u.lungeTimer - dt * 5);
        u.weaponMesh.rotation.x = Math.sin(u.lungeTimer * Math.PI) * 1.1;
      } else {
        u.weaponMesh.rotation.x = 0;
      }

      u.attackTimer -= dt;

      // Determine target
      const enemyTeam = u.team === 'player' ? 'enemy' : 'player';
      const aggroRadius = u.team === 'player' && this.stance === 'defend' ? 8.5 : 14;
      const nearestEnemy = this.findNearestUnit(u.x, u.z, enemyTeam, aggroRadius);

      let targetX = u.x;
      let targetZ = u.z;
      let attackKind: 'unit' | 'building' | 'keep' | null = null;
      let targetId = -1;
      let targetDist = Infinity;

      if (nearestEnemy) {
        targetX = nearestEnemy.x;
        targetZ = nearestEnemy.z;
        targetDist = Math.hypot(targetX - u.x, targetZ - u.z);
        attackKind = 'unit';
        targetId = nearestEnemy.id;
      } else if (u.team === 'player') {
        if (this.stance === 'charge') {
          targetX = this.enemyKeep.x;
          targetZ = this.enemyKeep.z;
          targetDist = Math.hypot(targetX - u.x, targetZ - u.z);
          attackKind = 'keep';
        } else {
          // Defend rally arc near Player Keep
          const idx = i % 6;
          targetX = this.playerKeep.x + (idx - 2.5) * 1.45;
          targetZ = this.playerKeep.z - 3.6 - (idx % 2) * 1.1;
          targetDist = Math.hypot(targetX - u.x, targetZ - u.z);
        }
      } else {
        // Enemy attacks closest player building if near path, otherwise Player Keep
        const nearestBuilding = this.findNearestBuilding(u.x, u.z, 5.2);
        if (nearestBuilding) {
          targetX = nearestBuilding.x;
          targetZ = nearestBuilding.z;
          targetDist = Math.hypot(targetX - u.x, targetZ - u.z);
          attackKind = 'building';
          targetId = nearestBuilding.id;
        } else {
          targetX = this.playerKeep.x;
          targetZ = this.playerKeep.z;
          targetDist = Math.hypot(targetX - u.x, targetZ - u.z);
          attackKind = 'keep';
        }
      }

      const effectiveAttackRange =
        attackKind === 'keep' ? u.range + 2.2 : attackKind === 'building' ? u.range + 0.8 : u.range;

      if (attackKind && targetDist <= effectiveAttackRange) {
        // Face target & attack
        const angle = Math.atan2(targetX - u.x, targetZ - u.z);
        u.root.rotation.y = angle;

        if (u.attackTimer <= 0) {
          u.attackTimer = u.attackCooldown;
          u.lungeTimer = 1;
          if (u.type === 'archer') {
            this.spawnProjectile(u.team, u.x, 0.9, u.z, targetX, 0.8, targetZ, u.damage, attackKind, targetId);
            this.sfx.playArrow();
          } else {
            if (attackKind === 'unit') {
              this.damageUnit(targetId, u.damage);
            } else if (attackKind === 'building') {
              this.damageBuilding(targetId, u.damage);
            } else {
              this.damageKeep(enemyTeam, u.damage);
            }
            this.sfx.playHit();
          }
        }
      } else if (targetDist > 0.35) {
        // Move toward target with simple obstacle avoidance & soft separation
        let dirX = (targetX - u.x) / targetDist;
        let dirZ = (targetZ - u.z) / targetDist;

        // Avoid crowding other units
        let sepX = 0;
        let sepZ = 0;
        for (let j = 0; j < this.units.length; j++) {
          if (i === j) continue;
          const other = this.units[j];
          const dx = u.x - other.x;
          const dz = u.z - other.z;
          const dSq = dx * dx + dz * dz;
          if (dSq > 0.001 && dSq < 0.85) {
            const d = Math.sqrt(dSq);
            sepX += (dx / d) * (0.95 - d);
            sepZ += (dz / d) * (0.95 - d);
          }
        }
        dirX += sepX * 1.4;
        dirZ += sepZ * 1.4;
        const len = Math.hypot(dirX, dirZ) || 1;
        dirX /= len;
        dirZ /= len;

        const stepX = u.x + dirX * u.speed * dt;
        const stepZ = u.z + dirZ * u.speed * dt;

        // Check tile walkability (water/cliff channel forces steering toward the central ford!)
        const nextTile = worldToGrid(stepX, stepZ);
        const tileData = this.layout.tiles[nextTile.row]?.[nextTile.col];
        const blockingWall =
          u.team === 'enemy'
            ? this.buildings.find((b) => b.type === 'wall' && b.col === nextTile.col && b.row === nextTile.row)
            : undefined;

        if (blockingWall) {
          // Enemies attack walls that block them!
          if (u.attackTimer <= 0) {
            u.attackTimer = u.attackCooldown;
            u.lungeTimer = 1;
            this.damageBuilding(blockingWall.id, u.damage);
            this.sfx.playHit();
          }
        } else if (tileData && tileData.terrain !== 'water' && tileData.terrain !== 'cliff') {
          u.x = Math.max(-14.8, Math.min(14.8, stepX));
          u.z = Math.max(-14.8, Math.min(14.8, stepZ));
        } else {
          // Slide toward central ford (x = 0) to navigate around rivers & cliffs cleanly
          const slideDirX = u.x > 0.5 ? -1 : u.x < -0.5 ? 1 : 0;
          u.x = Math.max(-14.8, Math.min(14.8, u.x + slideDirX * u.speed * dt));
        }

        u.walkPhase += dt * 11;
        u.root.position.set(u.x, Math.abs(Math.sin(u.walkPhase)) * 0.12, u.z);
        u.root.rotation.y = Math.atan2(dirX, dirZ);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.elapsed += dt;
      const t = Math.min(1, p.elapsed / p.duration);

      const x = p.startX + (p.targetX - p.startX) * t;
      const z = p.startZ + (p.targetZ - p.startZ) * t;
      const arcHeight = Math.max(1.2, Math.hypot(p.targetX - p.startX, p.targetZ - p.startZ) * 0.18);
      const y = p.startY + (p.targetY - p.startY) * t + Math.sin(t * Math.PI) * arcHeight;

      p.mesh.position.set(x, y, z);
      p.mesh.rotation.x = Math.PI / 2 - (t - 0.5) * 1.4;
      p.mesh.rotation.y = Math.atan2(p.targetX - p.startX, p.targetZ - p.startZ);

      if (t >= 1) {
        if (p.targetKind === 'unit') {
          this.damageUnit(p.targetId, p.damage);
        } else if (p.targetKind === 'building') {
          this.damageBuilding(p.targetId, p.damage);
        } else {
          this.damageKeep(p.team === 'player' ? 'enemy' : 'player', p.damage);
        }
        p.mesh.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.mesh.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 9.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.1, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scaling.set(s, s, s);
    }
  }

  private findNearestUnit(x: number, z: number, team: 'player' | 'enemy', maxRange: number): UnitEntity | null {
    let best: UnitEntity | null = null;
    let bestDist = maxRange;
    for (const u of this.units) {
      if (u.team !== team || u.hp <= 0) continue;
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = u;
      }
    }
    return best;
  }

  private findNearestBuilding(x: number, z: number, maxRange: number): PlacedBuilding | null {
    let best: PlacedBuilding | null = null;
    let bestDist = maxRange;
    for (const b of this.buildings) {
      if (b.hp <= 0) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    return best;
  }

  private damageUnit(id: number, amount: number): void {
    const idx = this.units.findIndex((u) => u.id === id);
    if (idx === -1) return;
    const u = this.units[idx];
    u.hp -= amount;
    u.hitFlash = 0.14;

    if (u.hp <= 0) {
      this.spawnBurst(u.x, 0.55, u.z, 5, u.team === 'enemy' ? this.enemyFaction.bannerHex : this.playerFaction.bannerHex);
      if (u.team === 'enemy') {
        this.enemiesDefeated += 1;
        this.resources.gold += 8;
      }
      u.bodyMesh.material?.dispose();
      u.root.dispose();
      this.units.splice(idx, 1);
      return;
    }

    const ratio = Math.max(0.04, u.hp / u.maxHp);
    u.hpBarBg.setEnabled(true);
    u.hpBarFill.setEnabled(true);
    u.hpBarFill.scaling.x = ratio;
  }

  private damageBuilding(id: number, amount: number): void {
    const idx = this.buildings.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const b = this.buildings[idx];
    b.hp -= amount;

    if (b.hp <= 0) {
      this.spawnBurst(b.x, 0.85, b.z, 7, '#B5A88F');
      b.root.dispose();
      this.buildings.splice(idx, 1);
      this.recalculateIncome();
      return;
    }

    const ratio = Math.max(0.04, b.hp / b.maxHp);
    b.hpBarBg.setEnabled(true);
    b.hpBarFill.setEnabled(true);
    b.hpBarFill.scaling.x = ratio;
  }

  private damageKeep(team: 'player' | 'enemy', amount: number): void {
    const keep = team === 'player' ? this.playerKeep : this.enemyKeep;
    keep.hp = Math.max(0, keep.hp - amount);
    keep.hitFlash = 0.12;
    this.spawnBurst(keep.x + (Math.random() - 0.5) * 1.6, 1.5, keep.z + (Math.random() - 0.5) * 1.6, 2, '#E8CFA2');
  }

  private checkEndConditions(): void {
    if (this.enemyKeep.hp <= 0) {
      this.finishMatch(true);
    } else if (this.playerKeep.hp <= 0) {
      this.finishMatch(false);
    }
  }

  private finishMatch(victory: boolean): void {
    this.phase = victory ? 'victory' : 'defeat';
    const {isNewRecord} = recordMatchResult(this.config.playerFaction, victory, this.elapsedSeconds);
    this.matchSummary = {
      victory,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      buildingsConstructed: this.buildingsConstructed,
      unitsTrained: this.unitsTrained,
      enemiesDefeated: this.enemiesDefeated,
      isNewRecord,
    };
    if (victory) {
      this.spawnBurst(this.enemyKeep.x, 2.2, this.enemyKeep.z, 12, '#F5A623');
      this.sfx.playVictory();
    } else {
      this.spawnBurst(this.playerKeep.x, 2.2, this.playerKeep.z, 12, '#EF4444');
      this.sfx.playDefeat();
    }
    this.emitHud();
  }

  private pickTileAtClientPoint(clientX: number, clientY: number): {col: number; row: number} | null {
    if (!this.scene || !this.groundPlaneMesh) return null;
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const pick = this.scene.pick(x, y, (m) => m === this.groundPlaneMesh);
    if (!pick || !pick.hit || !pick.pickedPoint) return null;
    return worldToGrid(pick.pickedPoint.x, pick.pickedPoint.z);
  }

  private updatePreviewAtTile(tile: {col: number; row: number} | null): void {
    if (!this.previewMesh) return;
    if (!this.selectedBuild || !tile || tile.col < 0 || tile.row < 0 || tile.col >= GRID_SIZE || tile.row >= GRID_SIZE) {
      this.previewMesh.setEnabled(false);
      return;
    }
    const {x, z} = gridToWorld(tile.col, tile.row);
    this.previewMesh.position.set(x, 0.14, z);
    const check = this.isTileValidForBuild(tile.col, tile.row);
    const affordable = canAfford(this.resources, getBuildingById(this.selectedBuild).cost);
    this.previewMesh.material = check.valid && affordable ? this.previewValidMat : this.previewInvalidMat;
    this.previewMesh.setEnabled(true);
  }

  private panCameraByScreenDelta(dx: number, dy: number): void {
    if (!this.camera) return;
    const forward = this.camera.getForwardRay().direction;
    const flatForward = new Vector3(forward.x, 0, forward.z);
    if (flatForward.lengthSquared() < 0.0001) return;
    flatForward.normalize();
    const right = Vector3.Cross(flatForward, Vector3.Up()).normalize();

    // Scale pan nicely with camera zoom radius
    const panScale = this.camera.radius * 0.0016;
    const deltaWorld = right.scale(dx * panScale).add(flatForward.scale(dy * panScale));
    this.camera.target.addInPlace(deltaWorld);
    this.camera.target.x = Math.max(-13, Math.min(13, this.camera.target.x));
    this.camera.target.z = Math.max(-13, Math.min(13, this.camera.target.z));
    // Unused import safeguard (Plane stays valid if needed)
    void Plane;
  }

  private bindInputListeners(): void {
    const canvas = this.canvas;

    const onPointerDown = (e: PointerEvent) => {
      this.sfx.unlock();
      this.activePointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (this.activePointers.size === 1) {
        this.pointerDownPos = {x: e.clientX, y: e.clientY};
        this.pointerMovedDist = 0;
        this.lastDragCenter = {x: e.clientX, y: e.clientY};
      } else if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        this.prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pointerMovedDist = 999; // cancel tap placement when pinching
      }
      if (this.selectedBuild && this.activePointers.size === 1) {
        const tile = this.pickTileAtClientPoint(e.clientX, e.clientY);
        this.hoverTile = tile;
        this.updatePreviewAtTile(tile);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.selectedBuild && this.activePointers.size === 0) {
        const tile = this.pickTileAtClientPoint(e.clientX, e.clientY);
        this.hoverTile = tile;
        this.updatePreviewAtTile(tile);
      }

      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, {x: e.clientX, y: e.clientY});

      if (this.activePointers.size === 2 && this.camera) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this.prevPinchDist !== null) {
          const delta = this.prevPinchDist - dist;
          this.camera.radius = Math.max(
            this.camera.lowerRadiusLimit ?? 13,
            Math.min(this.camera.upperRadiusLimit ?? 46, this.camera.radius + delta * 0.08),
          );
        }
        this.prevPinchDist = dist;
        return;
      }

      if (this.activePointers.size === 1 && this.lastDragCenter) {
        const dx = e.clientX - this.lastDragCenter.x;
        const dy = e.clientY - this.lastDragCenter.y;
        this.pointerMovedDist += Math.hypot(dx, dy);
        this.lastDragCenter = {x: e.clientX, y: e.clientY};
        if (this.pointerMovedDist > 8) {
          this.panCameraByScreenDelta(-dx, dy);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasSingleTap =
        this.activePointers.size === 1 &&
        this.pointerDownPos !== null &&
        this.pointerMovedDist < 12;

      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) {
        this.prevPinchDist = null;
      }
      if (this.activePointers.size === 0) {
        this.lastDragCenter = null;
        this.pointerDownPos = null;
      }

      if (wasSingleTap && this.selectedBuild && this.phase === 'playing') {
        const tile = this.pickTileAtClientPoint(e.clientX, e.clientY);
        if (tile) {
          this.placeBuilding(this.selectedBuild, tile.col, tile.row);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!this.camera) return;
      this.camera.radius = Math.max(
        this.camera.lowerRadiusLimit ?? 13,
        Math.min(this.camera.upperRadiusLimit ?? 46, this.camera.radius + e.deltaY * 0.025),
      );
    };

    this.keyDownHandler = (e: KeyboardEvent) => {
      this.keysHeld.add(e.code);
      if (e.code === 'KeyQ') this.rotateCamera90(-1);
      if (e.code === 'KeyE') this.rotateCamera90(1);
      if (e.code === 'Escape' && this.selectedBuild) {
        this.selectBuild(null);
      }
    };
    this.keyUpHandler = (e: KeyboardEvent) => {
      this.keysHeld.delete(e.code);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, {passive: false});
    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);

    this.cleanupPointerListeners = () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      if (this.keyDownHandler) window.removeEventListener('keydown', this.keyDownHandler);
      if (this.keyUpHandler) window.removeEventListener('keyup', this.keyUpHandler);
    };
  }

  // Public API invoked by React HUD / GameModal
  public enterBattlefield(): void {
    this.sfx.unlock();
    this.sfx.playOrder();
    this.phase = 'playing';
    this.emitHud();
  }

  public selectBuild(type: BuildingType | null): void {
    this.selectedBuild = this.selectedBuild === type ? null : type;
    if (!this.selectedBuild) {
      this.previewMesh?.setEnabled(false);
    } else if (this.hoverTile) {
      this.updatePreviewAtTile(this.hoverTile);
    }
    this.emitHud();
  }

  public recruitUnit(type: UnitType): void {
    if (this.phase !== 'playing') return;
    if (this.getBarracksCount() === 0) {
      this.showNotice('Build a Barracks first to recruit troops');
      return;
    }
    const def = getUnitById(type);
    const popUsed = this.getPlayerUnitCount() + this.trainingQueue.length;
    if (popUsed >= this.getPopulationCap()) {
      this.showNotice('Unit cap reached — build a Desert Farm');
      return;
    }
    if (!canAfford(this.resources, def.cost)) {
      this.showNotice(`Not enough resources for ${def.name}`);
      return;
    }
    if (this.trainingQueue.length >= 6) {
      this.showNotice('Training queue full (max 6)');
      return;
    }

    this.resources.wood -= def.cost.wood ?? 0;
    this.resources.stone -= def.cost.stone ?? 0;
    this.resources.food -= def.cost.food ?? 0;
    this.resources.gold -= def.cost.gold ?? 0;

    this.trainingQueue.push({
      type,
      elapsed: 0,
      duration: def.trainTime * this.playerFaction.trainTimeMult,
    });
    this.sfx.playBuild();
    this.emitHud();
  }

  public setStance(stance: CommandStance): void {
    if (this.phase !== 'playing') return;
    this.stance = stance;
    this.sfx.playOrder();
    this.showNotice(
      stance === 'charge' ? 'All troops: Charge Enemy Keep!' : 'All troops: Defend Castle!',
    );
    this.emitHud();
  }

  public rotateCamera90(direction: 1 | -1 = 1): void {
    this.targetCameraAlpha += (Math.PI / 2) * direction;
    this.cameraAlphaLerpActive = true;
  }

  public toggleMute(): void {
    this.sfx.muted = !this.sfx.muted;
    this.emitHud();
  }

  public toggleGraphicsQuality(): void {
    this.quality = this.quality === 'high' ? 'low' : 'high';
    saveGraphicsQuality(this.quality);
    this.applyScalingLevel();
    this.setupShadowGenerator();
    if (this.shadowGenerator) {
      for (const m of this.playerKeep.meshes) this.shadowGenerator.addShadowCaster(m, false);
      for (const m of this.enemyKeep.meshes) this.shadowGenerator.addShadowCaster(m, false);
      for (const b of this.buildings) {
        for (const m of b.meshes) this.shadowGenerator.addShadowCaster(m, false);
      }
      for (const u of this.units) this.shadowGenerator.addShadowCaster(u.bodyMesh, false);
    }
    this.showNotice(`Graphics: ${this.quality === 'high' ? 'High' : 'Low'}`);
    this.emitHud();
  }

  private emitHud(): void {
    const snapshot: GameHudSnapshot = {
      phase: this.phase,
      resources: {
        wood: Math.floor(this.resources.wood),
        stone: Math.floor(this.resources.stone),
        food: Math.floor(this.resources.food),
        gold: Math.floor(this.resources.gold),
      },
      incomePerSec: {
        wood: Math.round(this.incomePerSec.wood * 10) / 10,
        stone: Math.round(this.incomePerSec.stone * 10) / 10,
        food: Math.round(this.incomePerSec.food * 10) / 10,
        gold: Math.round(this.incomePerSec.gold * 10) / 10,
      },
      populationUsed: this.getPlayerUnitCount() + this.trainingQueue.length,
      populationCap: this.getPopulationCap(),
      playerKeepHp: Math.ceil(this.playerKeep.hp),
      playerKeepMaxHp: this.playerKeep.maxHp,
      enemyKeepHp: Math.ceil(this.enemyKeep.hp),
      enemyKeepMaxHp: this.enemyKeep.maxHp,
      playerUnits: this.getPlayerUnitCount(),
      enemyUnits: this.units.filter((u) => u.team === 'enemy').length,
      barracksCount: this.getBarracksCount(),
      trainingQueue: this.trainingQueue.map((item) => ({
        type: item.type,
        progress: Math.min(1, item.elapsed / item.duration),
      })),
      stance: this.stance,
      selectedBuild: this.selectedBuild,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      waveNumber: this.waveNumber,
      nextWaveIn: Math.max(0, Math.ceil(this.waveTimer)),
      muted: this.sfx.muted,
      quality: this.quality,
      buildingsConstructed: this.buildingsConstructed,
      unitsTrained: this.unitsTrained,
      enemiesDefeated: this.enemiesDefeated,
      placementNotice: this.placementNotice,
      matchSummary: this.matchSummary,
    };
    this.onHudUpdate(snapshot);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    this.cleanupPointerListeners?.();
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }

    this.shadowGenerator?.dispose();
    this.shadowGenerator = null;

    this.mats.forEach((m) => m.dispose());
    this.mats.clear();
    this.previewValidMat?.dispose();
    this.previewInvalidMat?.dispose();
    this.hpBgMat?.dispose();
    this.hpPlayerMat?.dispose();
    this.hpEnemyMat?.dispose();

    this.engine?.stopRenderLoop();
    this.scene?.dispose();
    this.scene = null;
    this.engine?.dispose();
    this.engine = null;
    this.sfx.dispose();
  }
}
