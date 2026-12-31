import {DracoCompression} from '@babylonjs/core/Meshes/Compression/dracoCompression';
import '@babylonjs/loaders/glTF';
import {SceneLoader} from '@babylonjs/core/Loading/sceneLoader';
import type {AssetContainer} from '@babylonjs/core/assetContainer';
import {addValleyDetail, landscapeNoise, makeConifer, makeCrown, paintValleyGround, shapeMountain} from './landscapeDetail';
import {addWildlife} from './wildlife';
import {addTownFacade, makeTownRoof} from './townArchitecture';
import '@babylonjs/core/Culling/ray';
import '@babylonjs/core/Layers/effectLayerSceneComponent';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import '@babylonjs/core/Particles/particleSystemComponent';
import {ArcRotateCamera} from '@babylonjs/core/Cameras/arcRotateCamera';
import {Engine} from '@babylonjs/core/Engines/engine';
import {GlowLayer} from '@babylonjs/core/Layers/glowLayer';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {PointLight} from '@babylonjs/core/Lights/pointLight';
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import {ColorCurves} from '@babylonjs/core/Materials/colorCurves';
import {ImageProcessingConfiguration} from '@babylonjs/core/Materials/imageProcessingConfiguration';
import {Material} from '@babylonjs/core/Materials/material';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Color3, Color4} from '@babylonjs/core/Maths/math.color';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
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
  createCharacterRig,
  triggerRigAttack,
  triggerRigHit,
  updateCharacterRig,
  type CharacterRig,
} from './characterRig';
import {
  ARMOR_MAX_LEVEL,
  DIPLOMACY_GIFT_COST,
  ENEMY_ARCHETYPES,
  ENEMY_ARCHETYPE_ORDER,
  GATE_OIL_DROP_CONFIG,
  GATE_REPAIR_AMOUNT,
  GATE_REPAIR_COST,
  GROWTH_BUILDINGS,
  HEAVY_WEAKPOINT_CONFIG,
  HOSPITAL_MEDICINE_COST,
  INN_STAY_COST,
  KINGDOM_LAYOUT,
  MAP_LOCATIONS,
  MARKET_ELIXIR_COST,
  MARKET_STONE_COST,
  MARKET_TIMBER_COST,
  MARKET_TONIC_COST,
  QUIVER_MAX_LEVEL,
  RELOAD_DURATION_SEC,
  RIVAL_KINGDOMS,
  RIVAL_ORDER,
  SEASON_VISUALS,
  TAVERN_DRINK_COST,
  TOWN_SOLID_COLLIDERS,
  WALL_DEFENSE_SLOTS,
  WAVE_MUTATORS,
  WEAPONS,
  WEAPON_ORDER,
  computeScheduledWeather,
  getActiveCombatWeatherModifiers,
  getArmorUpgradeCost,
  getCastleTierSpec,
  getEnemyGoldReward,
  getInventoryAccess,
  getMaxAmmo,
  getPlayerMaxHp,
  getQuiverUpgradeCost,
  getUpgradeCost,
  getWaveBossBonusGold,
  getWeaponCooldown,
  getWeaponDamage,
  pickWaveMutator,
  type WallTurretSlotSpec,
} from './constants';
import {
  createCollisionResolveOut,
  isPointClearOfColliders,
  resolveObstacleOverlap,
} from './collision';
import {
  getNpcDialogueLines,
  getNpcSpeakerName,
  pickAmbientBanter,
  type BanterContext,
} from './dialogue';
import {
  INTERIOR_COLLIDERS,
  INTERIOR_ORDER,
  INTERIOR_SPECS,
  buildAllInteriors,
  type BuiltInteriors,
} from './interiors';
import {KingdomSimulation, type KingdomTickResult} from './kingdomSim';
import {createMyrenthiaMaterials, type MyrenthiaMaterials} from './proceduralTextures';
import {resetMyrenthiaSave} from './storage';
import {
  addWallGroundAO,
  createMyrenthiaShowcase,
  createOneShotDustBurst,
  createTorchParticleSystem,
  type AnyParticleSystem,
  type MyrenthiaShowcaseRig,
} from './visualShowcase';
import type {
  ActiveLandmark,
  AmbientBark,
  EnemyArchetypeId,
  EnemyBehaviorState,
  InteriorId,
  MapLocationId,
  MyrenthiaHudSnapshot,
  MyrenthiaSaveData,
  RivalKingdomId,
  Season,
  ThreatPhase,
  ThreatType,
  VictorySummary,
  WaveMutatorId,
  WeaponId,
  WeatherState,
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
  rig: CharacterRig;
  hpBarBg: Mesh;
  hpBarFill: Mesh;
  staggerBarBg: Mesh | null;
  staggerBarFill: Mesh | null;
  kind: EnemyArchetypeId;
  behavior: EnemyBehaviorState;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  gold: number;
  scale: number;
  staggerResist: number;
  staggerGauge: number;
  staggerThreshold: number;
  staggerTimer: number;
  staggerImmunityTimer: number;
  oilBurnTimer: number;
  oilSlowTimer: number;
  oilTickAccum: number;
  telegraphSec: number;
  telegraphTimer: number;
  pendingAttack: 'none' | 'ranged' | 'air' | 'melee' | 'boss_volley';
  attackCooldown: number;
  rangedCooldown: number;
  phase: number;
  hitFlash: number;
  radius: number;
  targetX: number;
  stopZ: number;
  flightAlt: number;
  isAerial: boolean;
  isClimber: boolean;
  isBoss: boolean;
  climbProgress: number;
  wallReached: boolean;
  slideSign: number;
}

interface Spark {
  mesh: Mesh;
  velocity: Vector3;
  life: number;
  maxLife: number;
}

interface AlliedGuard {
  root: TransformNode;
  rig: CharacterRig;
  wallX: number;
  patrol: Vector3[];
  patrolIdx: number;
  isWallSentry: boolean;
  fireCooldown: number;
  phase: number;
}

interface CitizenNpc {
  root: TransformNode;
  rig: CharacterRig;
  homePos: Vector3;
  target: Vector3;
  waitTimer: number;
  speed: number;
  phase: number;
}

interface DustMote {
  mesh: Mesh;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  baseScale: number;
}

const INTRO_HOLD_DURATION = 4.2;
const INTRO_LERP_DURATION = 1.5;
const TPV_DEFAULT_RADIUS = 4.1;
const TPV_INTERIOR_RADIUS = 3.55;
const TPV_DEFAULT_BETA = 1.28;
const TPV_TARGET_Y = 1.62;
const TPV_START_ALPHA = Math.PI / 2; // Directly behind guard facing north (-Z) into the town square & keep

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpAngle(from: number, to: number, t: number): number {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * t;
}

function mixNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const TOWN_WAYPOINTS: Vector3[] = [
  new Vector3(0, 0, 12.5),
  new Vector3(-6.2, 0, 4.5),
  new Vector3(6.2, 0, 4.5),
  new Vector3(0, 0, -2.5),
  new Vector3(-11.5, 0, 6.2),
  new Vector3(11.5, 0, 6.2),
  new Vector3(-16.0, 0, -6.5),
  new Vector3(15.5, 0, -6.0),
  new Vector3(-7.0, 0, -14.5),
  new Vector3(6.4, 0, -14.5),
  new Vector3(0, 0, 22.5),
  new Vector3(-5.0, 0, 21.0),
  new Vector3(5.0, 0, 21.0),
  new Vector3(-17.5, 0, 13.5),
  new Vector3(16.0, 0, 14.0),
  new Vector3(13.8, 0, -22.0),
];

const EVENT_SPOTS: Vector3[] = [
  new Vector3(-5.5, 0, 8.8),
  new Vector3(5.5, 0, 8.8),
  new Vector3(-4.2, 0, 0.2),
  new Vector3(4.2, 0, 0.2),
  new Vector3(0, 0, 10.2),
  new Vector3(0, 0, -1.5),
  new Vector3(-7.2, 0, 4.0),
  new Vector3(7.2, 0, 4.0),
];

const GUARD_PATROLS: Vector3[][] = [
  [new Vector3(-14, 0, 13), new Vector3(14, 0, 13), new Vector3(14, 0, -4.6), new Vector3(-14, 0, -4.6)],
  [new Vector3(0, 0, 25), new Vector3(0, 0, 11), new Vector3(-8, 0, 11), new Vector3(-8, 0, 25)],
  [new Vector3(-6, 0, -18), new Vector3(6, 0, -18), new Vector3(14, 0, -10), new Vector3(-16, 0, -10)],
];

export class MyrenthiaEngine {
  private engine: Engine | null = null;
  private scene: Scene | null = null;
  private camera: ArcRotateCamera | null = null;
  private sun: DirectionalLight | null = null;
  private hemi: HemisphericLight | null = null;
  private townGlowLight: PointLight | null = null;
  private wallGlowLight: PointLight | null = null;
  private shadowGen: ShadowGenerator | null = null;
  private glowLayer: GlowLayer | null = null;
  private glowMeshes = new Set<Mesh>();
  private mats: MyrenthiaMaterials | null = null;
  private cottageAssets: AssetContainer | null = null;
  private alpineAssets: AssetContainer | null = null;
  private fortressAssets: AssetContainer | null = null;
  private meadowAssets: AssetContainer | null = null;
  private kingdom: KingdomSimulation;
  private showcase: MyrenthiaShowcaseRig | null = null;
  private aoMat: StandardMaterial | null = null;
  private dustBurst: {trigger: (pos: Vector3, count?: number) => void; dispose: () => void} | null = null;
  private lastDayFactor = 0.5;
  private lastGoldenFactor = 0.5;
  private lastSkyColor = new Color3(0.68, 0.72, 0.78);
  private lastSunDir = new Vector3(-0.45, -0.78, 0.42);
  private particleSystems: AnyParticleSystem[] = [];
  private fpsAccum = 0;
  private fpsFrames = 0;
  private hwScale = 1;

  // Player guard state (starts in the sunny town square facing north toward fountain & keep!)
  private guardRoot: TransformNode | null = null;
  private guardRig: CharacterRig | null = null;
  private landmarkRigs: CharacterRig[] = [];
  private tpvWeaponMeshes: Record<WeaponId, TransformNode | null> = {
    longbow: null,
    crossbow: null,
    arbalest: null,
    ballista: null,
  };
  private fpvRoot: TransformNode | null = null;
  private fpvWeaponMeshes: Record<WeaponId, TransformNode | null> = {
    longbow: null,
    crossbow: null,
    arbalest: null,
    ballista: null,
  };

  private guardPos = new Vector3(0, 0, 14.5);
  private guardYaw = Math.PI; // Facing -Z north toward fountain & castle keep
  private guardHp = 100;
  private guardMaxHp = 100;
  private damageFlash = 0;
  private walkAnim = 0;
  private shootRecoil = 0;
  private fireCooldown = 0;
  private screenShake = 0;

  // Strict locked camera state: Peace/Warning = close auto-follow TPV + temporary free-look drag; Combat = stationary FPV
  private fpvYaw = 0; // 0 = +Z south toward enemy road
  private fpvPitch = -0.06;
  private dragLookActive = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private camLookOffsetYaw = 0;
  private camLookOffsetPitch = 0;
  private camLookDragging = false;

  // World entities
  private tierNodes: Map<number, TransformNode> = new Map();
  private perimeterNodes: Map<number, TransformNode> = new Map();
  private windmillSails: TransformNode[] = [];
  private rivalBodyMats: Partial<Record<RivalKingdomId, StandardMaterial>> = {};
  private rivalBannerMats: Partial<Record<RivalKingdomId, StandardMaterial>> = {};
  private banners: Array<{mesh: Mesh; basePositions: Float32Array; phase: number}> = [];
  private flames: Array<{mesh: Mesh; phase: number}> = [];
  private guards: AlliedGuard[] = [];
  private citizens: CitizenNpc[] = [];
  private festivalGroup: TransformNode | null = null;
  private activeTier = 1;

  // Enterable 3D building interiors
  private interiors: BuiltInteriors | null = null;
  private activeInterior: InteriorId | null = null;
  private interiorLight: PointLight | null = null;

  // Enemy ranged attacks toward player during combat (pooled to avoid mobile GC churn)
  private enemyAttacks: Array<{mesh: Mesh; velocity: Vector3; damage: number; life: number}> = [];
  private enemyAttackPool: Mesh[] = [];
  private enemyAttackMat: StandardMaterial | null = null;

  // Prompt 9: Active Wall Defenses (Oil Drop & Tier-Gated Auto-Ballistas), Weather & Mutators
  private oilCooldown = 0;
  private oilActiveTimer = 0;
  private oilPoolMeshes: Mesh[] = [];
  private oilMat: StandardMaterial | null = null;
  private turrets: Array<{
    spec: WallTurretSlotSpec;
    root: TransformNode;
    yawPivot: TransformNode;
    tipGlow: Mesh;
    cooldown: number;
    ammo: number;
    reloadTimer: number;
    telegraphTimer: number;
    targetEnemyId: number;
  }> = [];
  private turretTipMat: StandardMaterial | null = null;
  private turretOriginScratch = new Vector3();
  private turretTargetScratch = new Vector3();
  private turretDirScratch = new Vector3();
  private weather: WeatherState = 'clear';
  private weatherOverride: WeatherState | null = null;
  private rainGroup: TransformNode | null = null;
  private rainStreaks: Array<{mesh: Mesh; ox: number; oy: number; oz: number; speed: number}> = [];
  private rainMat: StandardMaterial | null = null;
  private playerVelX = 0;
  private playerVelZ = 0;
  private activeMutatorId: WaveMutatorId = 'none';
  private mutatorOverride: WaveMutatorId | null = null;
  private colOut = createCollisionResolveOut();
  private waveBossBonusEarned = 0;

  // Death respawn state
  private respawning = false;
  private respawnTimer = 0;
  private respawnExecuted = false;
  private respawnLostGold = 0;

  // Town map waypoint & 3D guidance arrow
  private activeWaypoint: MapLocationId | null = null;
  private waypointArrow: TransformNode | null = null;
  private waypointBeacon: TransformNode | null = null;
  private waypointRing: Mesh | null = null;
  private waypointDiamond: Mesh | null = null;

  // Combat & threat state (warning first → player clicks Go to Post → stationary FPV combat)
  private enemies: EnemyEntity[] = [];
  private projectiles: Projectile[] = [];
  private projectilePool: Mesh[] = [];
  private sparks: Spark[] = [];
  private sparkPool: Mesh[] = [];
  private coins: Array<{mesh: Mesh; velocity: Vector3; life: number}> = [];
  private coinPool: Mesh[] = [];
  private arrowMatCache: Record<string, StandardMaterial> = {};
  private sparkMatCache: Record<string, StandardMaterial> = {};
  private threatPhase: ThreatPhase = 'peace';
  private threatType: ThreatType = 'none';
  private pendingThreatType: ThreatType = 'none';
  private waveElapsedSec = 0;
  private waveDurationSec = 0;
  private waveTotalEnemies = 0;
  private openLandmark: ActiveLandmark = 'none';
  private pendingSpawns: Array<{
    kind: EnemyArchetypeId;
    delay: number;
  }> = [];
  private spawnTimer = 0;
  private nextEnemyId = 1;
  private gameOver = false;
  private paused = false;
  private inventoryOpen = false;

  // Quiver / ammo & jump state
  private ammo = 14;
  private maxAmmo = 14;
  private reloadTimer = 0;
  private guardVelY = 0;
  private guardJumpOffset = 0;

  // Proximity dialogue & anti-spam ambient banter state
  private dialogueSpeaker: string | null = null;
  private dialogueLines: string[] = [];
  private dialogueIndex = 0;
  private dialogueLine: string | null = null;
  private activeDialogueNpc: {
    kind: 'guard' | 'interior' | 'landmark';
    rig: CharacterRig;
    guardIndex?: number;
    originalYaw: number;
  } | null = null;
  private returningNpcYaws: Array<{rig: CharacterRig; targetYaw: number; ttl: number}> = [];
  private activeBark: AmbientBark | null = null;
  private barksMuted = false;
  private barkTimer = 0;
  private barkCooldown = 9;
  private nextBarkId = 1;
  private lastPeriodForBark: string = 'Dawn';
  private victorySummary: VictorySummary | null = null;

  // Sleep transition state
  private sleeping = false;
  private sleepTimer = 0;
  private sleepLabel: string | null = null;
  private sleepPendingMode: 'dawn' | 'week' | null = null;
  private sleepSaveAfter = true;
  private sleepHealAmount = 0;
  private sleepExecuted = false;

  // Input & HUD state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private pointerDown: {x: number; y: number; moved: boolean} | null = null;
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private hudEmitTimer = 0;
  private elapsed = 0;
  private disposed = false;
  private webglError: string | null = null;
  private isTouch = false;

  // Automatic real-time dawn intro state (no button required!)
  private introPhase: 'intro' | 'transition' | 'gameplay' = 'intro';
  private introElapsed = 0;
  private introOrbitAngle = 0.72;
  private introTransitionElapsed = 0;
  private lerpFromAlpha = 0.72;
  private lerpFromBeta = 1.15;
  private lerpFromRadius = 60;
  private lerpFromTarget = new Vector3(0, 4.5, 4);
  private dustMotes: DustMote[] = [];

  private readonly onHud: (snapshot: MyrenthiaHudSnapshot) => void;
  private readonly canvas: HTMLCanvasElement;

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
    ) {
      return;
    }
    const key = e.key.toLowerCase();
    if (this.introPhase === 'intro') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        this.beginIntroTransition();
      }
      return;
    }
    if (this.introPhase !== 'gameplay' || this.sleeping) return;
    if (key === 'escape') {
      if (this.inventoryOpen) {
        this.closeInventory();
        return;
      }
      if (this.openLandmark !== 'none') {
        this.closeLandmark();
        return;
      }
    }
    if ((key === 'i' || key === 'b') && !this.paused && !this.gameOver) {
      e.preventDefault();
      this.toggleInventory();
      return;
    }
    this.keys.add(key);

    if (this.threatPhase === 'combat') {
      if (key === '1') this.selectWeapon('longbow');
      if (key === '2') this.selectWeapon('crossbow');
      if (key === '3') this.selectWeapon('arbalest');
      if (key === '4') this.selectWeapon('ballista');
      if (key === 'r' && !this.paused && !this.gameOver) {
        this.reloadAmmo();
      }
      if (key === 'q' && !this.paused && !this.gameOver) {
        this.triggerGateOilDrop();
      }
      if ((key === 'f' || key === ' ') && !this.paused && !this.gameOver) {
        if (key === ' ') e.preventDefault();
        this.fireWeapon();
      }
      return;
    }

    if (key === 'e' && !this.paused && !this.gameOver) {
      if (this.openLandmark !== 'none') {
        this.closeLandmark();
      } else {
        this.interactNearby();
      }
    }
    if (
      (key === ' ' || key === 'enter') &&
      !this.paused &&
      !this.gameOver &&
      (this.openLandmark === 'guard' || this.openLandmark === 'tavern' || this.openLandmark === 'inn')
    ) {
      e.preventDefault();
      this.advanceDialogue();
      return;
    }
    if (key === ' ' && !this.paused && !this.gameOver && this.openLandmark === 'none') {
      e.preventDefault();
      this.triggerJump();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private readonly handlePointerDown = (e: PointerEvent) => {
    if (this.introPhase !== 'gameplay' || this.sleeping) return;
    if (e.button === 0 && this.threatPhase === 'combat') {
      this.pointerDown = {x: e.clientX, y: e.clientY, moved: false};
      this.dragLookActive = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private readonly handlePointerMove = (e: PointerEvent) => {
    if (this.introPhase !== 'gameplay' || this.threatPhase !== 'combat') return;
    if (this.pointerDown) {
      if (Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y) > 7) {
        this.pointerDown.moved = true;
      }
    }
    if (this.dragLookActive && !this.paused) {
      let dx = e.clientX - this.lastPointerX;
      let dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      // Match CSS rotate(90deg) applied by .myrenthia-landscape-shell in portrait phones
      if (window.matchMedia('(orientation: portrait) and (max-width: 900px)').matches) {
        const rx = dy;
        const ry = -dx;
        dx = rx;
        dy = ry;
      }
      this.fpvYaw += dx * 0.0046;
      this.fpvPitch = Math.max(-0.55, Math.min(0.62, this.fpvPitch - dy * 0.0038));
    }
  };

  private readonly handlePointerUp = () => {
    if (
      this.introPhase === 'gameplay' &&
      this.threatPhase === 'combat' &&
      this.pointerDown &&
      !this.pointerDown.moved &&
      !this.paused &&
      !this.gameOver &&
      !this.sleeping
    ) {
      this.fireWeapon();
    }
    this.pointerDown = null;
    this.dragLookActive = false;
  };

  private readonly handleResize = () => {
    this.engine?.resize();
  };

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: MyrenthiaSaveData,
    onHud: (snapshot: MyrenthiaHudSnapshot) => void,
    onLoadProgress?: (progress: {percent: number; completed: number; total: number; label: string}) => void,
    onReady?: () => void,
  ) {
    this.canvas = canvas;
    this.onHud = onHud;
    this.kingdom = new KingdomSimulation(initialSave);
    this.guardMaxHp = getPlayerMaxHp(this.kingdom.data.armorLevel ?? 1);
    this.maxAmmo = getMaxAmmo(this.kingdom.data.quiverLevel ?? 1);
    this.ammo = this.maxAmmo;
    this.guardHp = Math.max(10, Math.min(this.guardMaxHp, initialSave.playerHp ?? this.guardMaxHp));
    this.activeTier = this.kingdom.data.castleTier;
    this.isTouch = window.matchMedia('(pointer: coarse), (max-width: 820px)').matches;

    void this.initBabylon(onLoadProgress, onReady);
  }

  private yieldFrame(): Promise<void> {
    return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
  }

  private async initBabylon(
    onLoadProgress?: (progress: {percent: number; completed: number; total: number; label: string}) => void,
    onReady?: () => void,
  ): Promise<void> {
    const TOTAL_STEPS = 8;
    const report = async (step: number, percent: number, label: string) => {
      if (this.disposed) return false;
      onLoadProgress?.({percent, completed: step, total: TOTAL_STEPS, label});
      await this.yieldFrame();
      return !this.disposed;
    };

    try {
      if (!(await report(0, 12, 'Initializing WebGL & ACES lighting'))) return;
      const engine = new Engine(this.canvas, !this.isTouch, {
        preserveDrawingBuffer: false,
        stencil: false,
        antialias: !this.isTouch,
        powerPreference: 'high-performance',
      });
      this.hwScale = this.isTouch ? 1.35 : 1.0;
      engine.setHardwareScalingLevel(this.hwScale);
      this.engine = engine;

      const scene = new Scene(engine);
      scene.fogMode = Scene.FOGMODE_EXP2;
      scene.fogStart = 110;
      scene.fogEnd = 380;
      scene.fogDensity = 0.002;

      // 1. ACES Filmic tone mapping + ColorCurves grading for cinematic medieval contrast
      scene.imageProcessingConfiguration.toneMappingEnabled = true;
      scene.imageProcessingConfiguration.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
      scene.imageProcessingConfiguration.exposure = 1.08;
      scene.imageProcessingConfiguration.contrast = 1.08;
      const curves = new ColorCurves();
      curves.shadowsHue = 220;
      curves.shadowsDensity = 24;
      curves.shadowsSaturation = 16;
      curves.midtonesHue = 36;
      curves.midtonesDensity = 12;
      curves.midtonesSaturation = 10;
      curves.highlightsHue = 44;
      curves.highlightsDensity = 20;
      curves.highlightsSaturation = 14;
      scene.imageProcessingConfiguration.colorCurvesEnabled = true;
      scene.imageProcessingConfiguration.colorCurves = curves;
      this.scene = scene;

      // Selective GlowLayer (intensity: 0.3) ONLY for flames, glowing eyes, projectiles & coins
      const glow = new GlowLayer('selective-glow', scene, {
        mainTextureSamples: 1,
        blurKernelSize: this.isTouch ? 16 : 24,
      });
      glow.intensity = 0.3;
      glow.customEmissiveColorSelector = (mesh, _subMesh, _material, result) => {
        if (this.glowMeshes.has(mesh as Mesh) && mesh.isEnabled()) {
          const mat = mesh.material as StandardMaterial | null;
          if (mat && mat.emissiveColor) {
            result.set(mat.emissiveColor.r, mat.emissiveColor.g, mat.emissiveColor.b, 1);
            return;
          }
        }
        result.set(0, 0, 0, 0);
      };
      this.glowLayer = glow;

      // 1 cool HemisphericLight for ambient sky fill + 1 warm golden-hour DirectionalLight with soft PCF shadows
      const hemi = new HemisphericLight('hemi', new Vector3(0.1, 1, -0.2), scene);
      hemi.intensity = 0.72;
      hemi.diffuse = new Color3(0.76, 0.84, 0.96);
      hemi.groundColor = new Color3(0.18, 0.16, 0.13);
      this.hemi = hemi;

      const sun = new DirectionalLight('sun', new Vector3(-0.45, -0.78, 0.42), scene);
      sun.position = new Vector3(38, 56, -28);
      this.sun = sun;

      // Avoid WebGL2 PCF sampler2DShadow failures on mobile GPUs that silently hide receiveShadows=true meshes
      // (ground, south-wall, gate arch, merlons, moat bridge & hill-0..7). Keep baked AO strips on all devices!
      if (!this.isTouch && engine._features?.supportShadowSamplers) {
        const shadowGen = new ShadowGenerator(1024, sun);
        shadowGen.usePoissonSampling = true;
        shadowGen.bias = 0.0028;
        shadowGen.normalBias = 0.03;
        sun.shadowMinZ = 1;
        sun.shadowMaxZ = 180;
        this.shadowGen = shadowGen;
      } else {
        scene.shadowsEnabled = false;
        this.shadowGen = null;
      }

      // Two warm shared PointLights (town square lanterns + south gate braziers) — super fast on mobile!
      const townGlow = new PointLight('townGlow', new Vector3(0, 5.5, 4.0), scene);
      townGlow.diffuse = new Color3(1.0, 0.72, 0.36);
      townGlow.intensity = 0.45;
      townGlow.range = 42;
      this.townGlowLight = townGlow;

      const wallGlow = new PointLight('wallGlow', new Vector3(0, KINGDOM_LAYOUT.wallY + 2.5, 33.0), scene);
      wallGlow.diffuse = new Color3(1.0, 0.68, 0.3);
      wallGlow.intensity = 0.85;
      wallGlow.range = 34;
      this.wallGlowLight = wallGlow;

      // Automatic real-time dawn orbit showcasing the entire walled town & castle!
      const camera = new ArcRotateCamera(
        'guardCam',
        this.introOrbitAngle,
        1.14,
        60,
        new Vector3(0, 4.5, 2.0),
        scene,
      );
      camera.minZ = 0.25;
      camera.maxZ = 950;
      camera.lowerBetaLimit = 0.42;
      camera.upperBetaLimit = 1.5;
      camera.lowerRadiusLimit = 3.2;
      camera.upperRadiusLimit = 72;
      camera.angularSensibilityX = 500;
      camera.angularSensibilityY = 560;
      camera.wheelPrecision = 24;
      camera.panningSensibility = 0;
      this.camera = camera;

      if (!(await report(1, 26, 'Generating PBR stone, timber & normal maps'))) return;
      this.mats = createMyrenthiaMaterials(scene);
      // Both profiles come from the same Blender master. Keep one shared container.
      const lowMemory = ((navigator as Navigator & {deviceMemory?: number}).deviceMemory ?? 8) <= 4;
      const artProfile = this.isTouch || lowMemory || engine.getCaps().maxTextureSize < 8192 ? 'mobile' : 'desktop';
      const artRoot = import.meta.env.BASE_URL + 'assets/myrenthia/';
      for (const profile of artProfile === 'desktop' ? ['desktop', 'mobile'] : ['mobile']) {
        try {
          const assets = await SceneLoader.LoadAssetContainerAsync('', artRoot + 'cottage-' + profile + '.glb', scene);
          if (this.disposed) { assets.dispose(); return; }
          this.cottageAssets = assets;
          break;
        } catch (error) {
          console.warn('Myrenthia cottage profile could not be loaded:', profile, error);
        }
      }
      if (!this.cottageAssets) console.warn('Using existing cottage geometry because Blender assets failed to load.');
      for (const profile of artProfile === 'desktop' ? ['desktop', 'mobile'] : ['mobile']) {
        try {
          const assets = await SceneLoader.LoadAssetContainerAsync('', artRoot + 'alpine-' + profile + '.glb', scene);
          if (this.disposed) { assets.dispose(); return; }
          this.alpineAssets = assets;
          break;
        } catch (error) {
          console.warn('Myrenthia alpine profile could not be loaded:', profile, error);
        }
      }
      if (!this.alpineAssets) console.warn('Using existing mountain geometry because Blender assets failed to load.');
      // The benchmark is visual-only. Keep the existing geometry as a load fallback.
      const dracoRoot = new URL(artRoot + 'draco/', window.location.href).href;
      DracoCompression.Configuration = {decoder: {
        wasmUrl: dracoRoot + 'draco_wasm_wrapper_gltf.js',
        wasmBinaryUrl: dracoRoot + 'draco_decoder_gltf.wasm',
        fallbackUrl: dracoRoot + 'draco_decoder_gltf.js',
      }};
      for (const profile of artProfile === 'desktop' ? ['desktop', 'mobile'] : ['mobile']) {
        try {
          const assets = await SceneLoader.LoadAssetContainerAsync('', artRoot + 'southern-gate-' + profile + '.glb', scene);
          if (this.disposed) { assets.dispose(); return; }
          for (const mesh of assets.meshes) {
            if (mesh instanceof Mesh) mesh.receiveShadows = Boolean(this.shadowGen);
          }
          this.fortressAssets = assets;
          break;
        } catch (error) {
          console.warn('Myrenthia southern gate profile could not be loaded:', profile, error);
        }
      }
      if (this.fortressAssets) {
        try {
          const meadow = await SceneLoader.LoadAssetContainerAsync('', artRoot + 'southern-meadow-' + artProfile + '.glb', scene);
          if (this.disposed) { meadow.dispose(); return; }
          // Fade the sculpted surface into the existing valley at its boundaries.
          for (const mesh of meadow.meshes) {
            if (!(mesh instanceof Mesh) || mesh.material?.name !== 'Meadow soil and turf') continue;
            const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
            if (!positions) continue;
            const colors: number[] = [];
            for (let i = 0; i < positions.length; i += 3) {
              const x = Math.abs(positions[i]);
              const z = positions[i + 2];
              const edge = Math.min(x - 5.8, 24 - x, z - 1.8, 40 - z);
              const t = Math.max(0, Math.min(1, (edge - 0.65) / 4.2));
              colors.push(1, 1, 1, t * t * (3 - 2 * t));
            }
            mesh.setVerticesData(VertexBuffer.ColorKind, colors, false, 4);
            mesh.useVertexColors = true;
            mesh.hasVertexAlpha = true;
            mesh.material.transparencyMode = Material.MATERIAL_ALPHABLEND;
          }
          for (const mesh of meadow.meshes) {
            if (mesh instanceof Mesh) mesh.receiveShadows = Boolean(this.shadowGen);
          }
          this.meadowAssets = meadow;
        } catch (error) {
          console.warn('Myrenthia southern meadow could not be loaded:', error);
        }
      }
      // Safety fallback: if any PBR shader ever fails to compile with dynamic shadows, disable shadows immediately
      const allMats = [
        this.mats.stoneWall,
        this.mats.stoneDark,
        this.mats.cobble,
        this.mats.ground,
        this.mats.timber,
        this.mats.timberDark,
        this.mats.plaster,
      ];
      for (const m of allMats) {
        m.onError = () => {
          scene.shadowsEnabled = false;
          scene.meshes.forEach((mesh) => {
            mesh.receiveShadows = false;
          });
        };
      }

      // Shared baked ambient occlusion material for wall-ground corner darkening
      const aoMat = new StandardMaterial('mat-wall-ao', scene);
      aoMat.diffuseTexture = this.mats.aoDecalTex;
      aoMat.opacityTexture = this.mats.aoDecalTex;
      aoMat.diffuseColor = new Color3(0, 0, 0);
      aoMat.specularColor = new Color3(0, 0, 0);
      aoMat.alpha = 0.85;
      aoMat.backFaceCulling = false;
      aoMat.freeze();
      this.aoMat = aoMat;

      if (!(await report(2, 40, 'Compiling sky, cloud, moat & god ray shaders'))) return;
      this.showcase = createMyrenthiaShowcase(scene, this.mats.flowMapTex, this.isTouch);
      this.dustBurst = createOneShotDustBurst(scene, 'ps-impact-dust', this.mats.smokeTex, this.isTouch);

      if (!(await report(3, 55, 'Building valley, fractal trees & castle walls'))) return;
      this.buildOuterValley(scene);
      this.buildKingdomWalls(scene);
      this.buildExpandingPerimeters(scene);

      if (!(await report(4, 70, 'Building town districts & merging static meshes'))) return;
      this.buildTownAndLandmarks(scene);
      this.buildGrowthTiers(scene);
      this.mergeStaticTierMeshes();
      this.buildRivalMaterials(scene);

      if (!(await report(5, 82, 'Constructing 7 interiors, guards & citizens'))) return;
      this.buildPlayerGuard(scene);
      this.buildWaypointGuides(scene);
      this.interiors = buildAllInteriors(scene, this.mats, this.glowMeshes);
      const intLight = new PointLight('interiorLight', new Vector3(0, 4.1, 220), scene);
      intLight.diffuse = new Color3(1.0, 0.88, 0.68);
      intLight.intensity = 1.65;
      intLight.range = 24;
      intLight.setEnabled(false);
      this.interiorLight = intLight;

      const eMat = new StandardMaterial('mat-enemy-bolt', scene);
      eMat.diffuseColor = new Color3(1.0, 0.34, 0.18);
      eMat.emissiveColor = new Color3(0.95, 0.28, 0.14);
      eMat.disableLighting = true;
      eMat.freeze();
      this.enemyAttackMat = eMat;

      if (!(await report(6, 92, 'Initializing GPU particles & object pools'))) return;
      this.buildFpvViewmodel(scene);
      this.buildDawnDustParticles(scene);
      this.buildWallDefenses(scene);
      this.buildRainStreaks(scene);
      this.initObjectPools(scene);
      this.applyTierVisibility(this.activeTier, false);
      this.syncAlliedGuards();
      this.syncCitizens();
      this.applyTimeAndSeasonLighting(6.5);

      if (!(await report(7, 97, 'Pre-warming WebGL shaders & first frame'))) return;
      if (this.showcase && this.camera) {
        this.showcase.update(
          0,
          this.lastSunDir,
          this.lastDayFactor,
          this.lastGoldenFactor,
          this.lastSkyColor,
          this.camera.globalPosition,
        );
      }
      // Actually compile shaders and warm the GPU cache before revealing gameplay
      await Promise.race([
        scene.whenReadyAsync(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 2500)),
      ]);
      if (this.disposed) return;
      scene.render();

      window.addEventListener('keydown', this.handleKeyDown);
      window.addEventListener('keyup', this.handleKeyUp);
      window.addEventListener('resize', this.handleResize);
      this.canvas.addEventListener('pointerdown', this.handlePointerDown);
      this.canvas.addEventListener('pointermove', this.handlePointerMove);
      window.addEventListener('pointerup', this.handlePointerUp);

      engine.runRenderLoop(() => {
        if (this.disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, engine.getDeltaTime() / 1000));
        this.updateAdaptiveScaling(dt);
        if (!this.paused) {
          this.update(dt);
        }
        scene.render();
      });

      this.emitHud();
      onLoadProgress?.({percent: 100, completed: TOTAL_STEPS, total: TOTAL_STEPS, label: 'Ready'});
      onReady?.();
    } catch (error) {
      this.webglError =
        error instanceof Error
          ? `3D renderer unavailable: ${error.message}`
          : 'WebGL is unavailable in this browser.';
      this.emitHud();
      onReady?.();
    }
  }

  private addFlame(scene: Scene, parent: TransformNode, x: number, y: number, z: number, scale = 0.46): void {
    const mats = this.mats!;
    const bowl = MeshBuilder.CreateCylinder(`brazier-${this.flames.length}`, {diameterTop: 0.72, diameterBottom: 0.4, height: 0.42, tessellation: 6}, scene);
    bowl.position.set(x, y, z);
    bowl.material = mats.ironMetal;
    bowl.parent = parent;

    const f = MeshBuilder.CreateCylinder(`flame-${this.flames.length}`, {diameterTop: 0.04, diameterBottom: scale, height: scale * 1.5, tessellation: 6}, scene);
    f.position.set(x, y + scale * 0.9, z);
    f.material = mats.flame;
    f.parent = parent;
    this.glowMeshes.add(f);

    // GPU-accelerated ember & flame particles (WebGL2 GPUParticleSystem with CPU fallback)
    if (this.flames.length < (this.isTouch ? 5 : 8)) {
      const ps = createTorchParticleSystem(
        scene,
        `ps-torch-${this.flames.length}`,
        new Vector3(x, y + scale * 0.72, z),
        mats.particleTex,
        this.isTouch,
      );
      this.particleSystems.push(ps);
    }

    this.flames.push({mesh: f, phase: this.flames.length * 1.37});
  }

  private addBanner(scene: Scene, parent: TransformNode, x: number, y: number, z: number, height = 3.0): void {
    const mats = this.mats!;
    const pole = MeshBuilder.CreateCylinder(`pole-${this.banners.length}`, {diameter: 0.13, height: height + 1.2, tessellation: 6}, scene);
    pole.position.set(x, y + height * 0.5, z);
    pole.material = mats.ironMetal;
    pole.parent = parent;

    // Subdivided updatable cloth mesh for smooth vertex-animated fluttering!
    const cloth = MeshBuilder.CreateGround(
      `banner-${this.banners.length}`,
      {width: 1.05, height: 2.0, subdivisions: 5, updatable: true},
      scene,
    );
    cloth.rotation.x = Math.PI / 2;
    cloth.position.set(x, y + height * 0.62, z + 0.14);
    cloth.material = mats.bannerCloth;
    cloth.parent = parent;

    const rawPos = cloth.getVerticesData(VertexBuffer.PositionKind);
    const basePositions = rawPos ? new Float32Array(rawPos) : new Float32Array();
    this.banners.push({mesh: cloth, basePositions, phase: this.banners.length * 1.7});
  }

  private addLampPost(scene: Scene, parent: TransformNode, x: number, z: number): void {
    const mats = this.mats!;
    const post = MeshBuilder.CreateCylinder(`lamp-p-${x}-${z}`, {diameter: 0.18, height: 3.5, tessellation: 6}, scene);
    post.position.set(x, 1.75, z);
    post.material = mats.ironMetal;
    post.parent = parent;

    const arm = MeshBuilder.CreateBox(`lamp-a-${x}-${z}`, {width: 0.7, height: 0.12, depth: 0.12}, scene);
    arm.position.set(x + 0.25, 3.45, z);
    arm.material = mats.ironMetal;
    arm.parent = parent;

    const glass = MeshBuilder.CreateBox(`lamp-g-${x}-${z}`, {width: 0.34, height: 0.44, depth: 0.34}, scene);
    glass.position.set(x + 0.52, 3.16, z);
    glass.material = mats.lampGlass;
    glass.parent = parent;
    this.glowMeshes.add(glass);
  }

  private addHouse(
    scene: Scene,
    parent: TransformNode,
    name: string,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    warmRoof: boolean,
  ): void {
    const mats = this.mats!;
    const group = new TransformNode(name, scene);
    group.position.set(x, 0, z);
    group.parent = parent;

    if (this.cottageAssets) {
      const instances = this.cottageAssets.instantiateModelsToScene((source) => name + '-' + source, false, {doNotInstantiate: false});
      for (const root of instances.rootNodes) {
        root.parent = group;
        root.getChildMeshes(false).forEach((mesh) => {
          mesh.metadata = {...mesh.metadata, myrenthiaCottage: true};
          mesh.receiveShadows = Boolean(this.shadowGen);
        });
      }
      group.scaling.set(w / 10, h / 3.6, d / 8);
      return;
    }

    const plinth = MeshBuilder.CreateBox(`${name}-base`, {width: w + 0.3, height: 0.75, depth: d + 0.3}, scene);
    plinth.position.y = 0.375;
    plinth.material = mats.stoneDark;
    plinth.parent = group;

    const body = MeshBuilder.CreateBox(`${name}-wall`, {width: w, height: h, depth: d}, scene);
    body.position.y = 0.75 + h * 0.5;
    body.material = mats.plaster;
    body.parent = group;

    // Timber framing beam
    const beam = MeshBuilder.CreateBox(`${name}-beam`, {width: w + 0.14, height: 0.24, depth: d + 0.14}, scene);
    beam.position.y = 0.75 + h * 0.52;
    beam.material = mats.timberDark;
    beam.parent = group;

    makeTownRoof(name + '-roof', scene, group, w, d, 0.75 + h, h * 0.85,
      warmRoof ? mats.roofWarm : mats.roofSlate);
    addTownFacade(name, scene, group, w, d, h, mats);

    // Warm lit windows on front & back faces
    [-w * 0.24, w * 0.24].forEach((wx, idx) => {
      const winF = MeshBuilder.CreateBox(`${name}-wf-${idx}`, {width: 0.9, height: 1.0, depth: 0.12}, scene);
      winF.position.set(wx, 0.75 + h * 0.45, d * 0.5 + 0.04);
      winF.material = mats.windowGlow;
      winF.parent = group;

      const winB = MeshBuilder.CreateBox(`${name}-wb-${idx}`, {width: 0.9, height: 1.0, depth: 0.12}, scene);
      winB.position.set(wx, 0.75 + h * 0.45, -d * 0.5 - 0.04);
      winB.material = mats.windowGlow;
      winB.parent = group;
    });

    // Timber door
    const door = MeshBuilder.CreateBox(`${name}-door`, {width: 1.25, height: 2.0, depth: 0.15}, scene);
    door.position.set(0, 1.0, d * 0.5 + 0.05);
    door.material = mats.timber;
    door.parent = group;
  }

  /** Procedural fractal branching tree with crossed alpha-masked leaf cluster cards */
  private addTree(scene: Scene, parent: TransformNode, id: string, x: number, z: number, scale: number): void {
    const mats = this.mats!;
    const tree = new TransformNode(`tree-${id}`, scene);
    const isOuter = id.startsWith('out-');
    const groundY = isOuter ? this.sampleValleyTerrainY(x, z) - 0.22 : 0;
    tree.position.set(x, groundY, z);
    tree.parent = parent;

    const hashSeed = id.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 17) >>> 0;
    const rand = (step: number) => {
      const n = ((hashSeed + step * 1664525) ^ 1013904223) >>> 0;
      return (n % 1000) / 1000;
    };

    const trunkH = (isOuter ? 4.8 + rand(1) * 1.3 : 2.6 + rand(1) * 0.9) * scale;
    const trunk = MeshBuilder.CreateCylinder(
      `tr-${id}`,
      {diameterTop: 0.28 * scale, diameterBottom: 0.56 * scale, height: trunkH, tessellation: 6},
      scene,
    );
    trunk.position.y = trunkH * 0.5;
    trunk.material = mats.trunk;


    if (isOuter) {
      trunk.parent = tree;
      const crown = makeConifer(scene, 'pine-crown-' + id, trunkH * 1.65, hashSeed);
      crown.parent = tree;
      return;
    }
    const woodParts: Mesh[] = [trunk];
    const leafCards: Mesh[] = [];

    const addLeafCrown = (cx: number, cy: number, cz: number, size: number, tag: string) => {
      leafCards.push(makeCrown(scene, 'crown-' + id + '-' + tag, cx, cy, cz, size,
        hashSeed + tag.length * 17 + Math.round(cy * 13), this.isTouch));
    };

    // Level-1 fractal branches radiating outward with level-2 twigs + alpha-masked leaf clusters
    const branches = this.isTouch ? 3 : 4;
    for (let b = 0; b < branches; b += 1) {
      const yaw = (b / branches) * Math.PI * 2 + rand(b + 2) * 0.65;
      const tilt = 0.52 + rand(b + 11) * 0.34;
      const bLen = (1.65 + rand(b + 17) * 0.65) * scale;
      const bx = Math.sin(yaw) * Math.sin(tilt) * bLen;
      const by = trunkH * 0.78 + Math.cos(tilt) * bLen * 0.85;
      const bz = Math.cos(yaw) * Math.sin(tilt) * bLen;

      const limb = MeshBuilder.CreateCylinder(
        `br-${id}-${b}`,
        {diameterTop: 0.12 * scale, diameterBottom: 0.22 * scale, height: bLen, tessellation: 5},
        scene,
      );
      limb.position.set(bx * 0.5, trunkH * 0.78 + (by - trunkH * 0.78) * 0.5, bz * 0.5);
      limb.rotation.x = Math.cos(yaw) * tilt;
      limb.rotation.z = -Math.sin(yaw) * tilt;
      limb.material = mats.trunk;
      woodParts.push(limb);

      addLeafCrown(bx, by + 0.35 * scale, bz, (2.75 + rand(b + 23) * 0.8) * scale, `b${b}`);
    }

    // Apex canopy cluster completing the silhouette
    addLeafCrown(0, trunkH + 1.45 * scale, 0, (3.4 + rand(31) * 0.75) * scale, 'top');

    // Merge branches & leaf cards per tree to slash draw calls on mobile!
    const mergedWood = Mesh.MergeMeshes(woodParts, true, true, undefined, false, false);
    if (mergedWood) {
      mergedWood.name = `tree-wood-${id}`;
      mergedWood.parent = tree;
    }
    const mergedLeaves = Mesh.MergeMeshes(leafCards, true, true, undefined, false, false);
    if (mergedLeaves) {
      mergedLeaves.name = `tree-leaves-${id}`;
      mergedLeaves.parent = tree;
    }
  }

  private buildOuterValley(scene: Scene): void {
    const mats = this.mats!;
    const env = new TransformNode('outer-valley', scene);

    // Subdivided height-displaced valley terrain (kept flat inside kingdom plateau & south approach road)
    const ground = MeshBuilder.CreateGround(
      'valley-ground',
      {width: 340, height: 340, subdivisions: this.isTouch ? 72 : 96, updatable: true},
      scene,
    );
    const gPos = ground.getVerticesData(VertexBuffer.PositionKind);
    const gIdx = ground.getIndices();
    if (gPos && gIdx) {
      for (let i = 0; i < gPos.length; i += 3) {
        gPos[i + 1] = this.sampleValleyTerrainY(gPos[i], gPos[i + 2]);
      }
      ground.updateVerticesData(VertexBuffer.PositionKind, gPos);
      const gNorm = new Float32Array(gPos.length);
      VertexData.ComputeNormals(gPos, gIdx, gNorm);
      ground.setVerticesData(VertexBuffer.NormalKind, gNorm);
      ground.refreshBoundingInfo();
    }
    ground.material = mats.ground;
    paintValleyGround(ground);
    ground.receiveShadows = Boolean(this.shadowGen);
    ground.parent = env;

    // Winding wide approach road outside south gate (+Z)
    const road = MeshBuilder.CreateGround('approach-road', {width: 11, height: 95}, scene);
    road.material = mats.road;
    road.position.set(0, -0.01, 82);
    road.parent = env;

    // Sculpted ridged highland mountain peaks surrounding the valley (heightfield VertexData)
    const hills: Array<[number, number, number]> = [
      [-86, 102, 58],
      [86, 106, 60],
      [0, 146, 72],
      [-118, 16, 60],
      [120, 16, 62],
      [-98, -98, 66],
      [96, -100, 64],
      [0, -128, 74],
    ];
    hills.forEach(([x, z, r], i) => {
      const span = r * 2.35;
      if (this.alpineAssets) {
        const massif = new TransformNode('alpine-massif-' + i, scene);
        massif.parent = env;
        massif.position.set(x, -8, z);
        massif.scaling.set(span / 100, r * 1.8 / 72, span / 100);
        massif.rotation.y = i * 2.399963;
        const instances = this.alpineAssets.instantiateModelsToScene((source) => 'massif-' + i + '-' + source, false, {doNotInstantiate: false});
        for (const root of instances.rootNodes) {
          root.parent = massif;
          root.getChildMeshes(false).forEach((mesh) => { mesh.receiveShadows = Boolean(this.shadowGen); });
        }
        return;
      }
      const peak = MeshBuilder.CreateGround(
        'hill-' + i,
        {width: span, height: span, subdivisions: this.isTouch ? 28 : 44, updatable: true},
        scene,
      );
      shapeMountain(peak, span, r, (i + 1) * 37, scene);
      peak.position.set(x, 0, z);
      peak.receiveShadows = Boolean(this.shadowGen);
      peak.parent = env;
    });

    // Outer pine forests outside the walled kingdom
    let seed = 9091;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    const count = this.isTouch ? 36 : 58;
    for (let i = 0; i < count; i += 1) {
      const angle = rand() * Math.PI * 2;
      const dist = 86 + rand() * 52;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      if (Math.abs(tx) < 12 && tz > 30 && tz < 130) continue;
      if (Math.abs(tx) < 80 && tz > -78 && tz < 42) continue;
      this.addTree(scene, env, `out-${i}`, tx, tz, 0.9 + rand() * 0.95);
    }
    addValleyDetail(scene, (x, z) => this.sampleValleyTerrainY(x, z), this.isTouch);
    addWildlife(scene, env, (x, z) => this.sampleValleyTerrainY(x, z), this.isTouch);
  }

  private buildKingdomWalls(scene: Scene): void {
    const mats = this.mats!;
    const walls = new TransformNode('kingdom-walls', scene);
    let fortressVisualReady = false;
    if (this.fortressAssets) {
      const visual = new TransformNode('southern-fortress-visual', scene);
      visual.parent = walls;
      visual.position.z = 35.5;
      try {
        const instances = this.fortressAssets.instantiateModelsToScene(
          source => 'southern-fortress-' + source, false, {doNotInstantiate: false},
        );
        for (const root of instances.rootNodes) {
          root.parent = visual;
          for (const mesh of root.getChildMeshes(false)) {
            mesh.isPickable = false;
            this.shadowGen?.addShadowCaster(mesh);
          }
        }
        if (this.meadowAssets) {
          const meadow = this.meadowAssets.instantiateModelsToScene(source => 'southern-meadow-' + source, false, {doNotInstantiate: false});
          for (const root of meadow.rootNodes) {
            root.parent = visual;
            for (const mesh of root.getChildMeshes(false)) {
              mesh.isPickable = false;
            }
          }
        }
        fortressVisualReady = true;
      } catch (error) {
        visual.dispose();
        console.warn('Myrenthia southern gate visual could not be instantiated:', error);
      }
    }


    // Wide cobblestone ground inside the entire walled town (~82 x 78)
    const cobbleGround = MeshBuilder.CreateBox('town-cobble', {width: 82, height: 0.16, depth: 78}, scene);
    cobbleGround.position.set(0, -0.08, -2.5);
    cobbleGround.material = mats.cobble;
    cobbleGround.parent = walls;

    // Cross-avenues in dirt/stone tint for rich spatial readability
    const nsRoad = MeshBuilder.CreateGround('ns-road', {width: 8.6, height: 68}, scene);
    nsRoad.position.set(0, 0.02, 1.5);
    nsRoad.material = mats.road;
    nsRoad.parent = walls;

    const ewRoad = MeshBuilder.CreateGround('ew-road', {width: 68, height: 7.4}, scene);
    ewRoad.position.set(0, 0.02, 4.0);
    ewRoad.material = mats.road;
    ewRoad.parent = walls;

    // Front south wall (walkable battlements at y = 4.0; extended below y=0 to seal base) — casts soft PCF shadows
    const southWall = MeshBuilder.CreateBox('south-wall', {width: 83.4, height: KINGDOM_LAYOUT.wallY + 0.6, depth: 5.4}, scene);
    southWall.position.set(0, KINGDOM_LAYOUT.wallY * 0.5 - 0.3, 32.8);
    southWall.material = mats.stoneWall;
    southWall.receiveShadows = Boolean(this.shadowGen);
    southWall.parent = walls;
    this.shadowGen?.addShadowCaster(southWall);

    // Procedural Arched Gatehouse: stone piers + voussoir arch + iron portcullis grate + heavy oak double doors
    const gateParts: Mesh[] = [];
    [-3.7, 3.7].forEach((px, i) => {
      const pier = MeshBuilder.CreateBox(`gate-pier-${i}`, {width: 2.2, height: 5.8, depth: 2.2}, scene);
      pier.position.set(px, 2.9, 35.15);
      pier.material = mats.stoneDark;
      pier.parent = walls;
      gateParts.push(pier);
    });
    const lintel = MeshBuilder.CreateBox('gate-lintel', {width: 9.8, height: 1.55, depth: 2.35}, scene);
    lintel.position.set(0, 5.4, 35.15);
    lintel.material = mats.stoneDark;
    lintel.parent = walls;
    gateParts.push(lintel);
    // Procedural semicircular arch voussoir stones framing the gateway opening
    const archSegs = 9;
    for (let i = 0; i < archSegs; i += 1) {
      const ang = (i / (archSegs - 1)) * Math.PI;
      const vx = Math.cos(ang) * 2.85;
      const vy = 2.75 + Math.sin(ang) * 2.05;
      const vStone = MeshBuilder.CreateBox(`gate-arch-${i}`, {width: 0.92, height: 0.68, depth: 2.42}, scene);
      vStone.position.set(vx, vy, 35.18);
      vStone.rotation.z = ang - Math.PI / 2;
      vStone.material = mats.stoneDark;
      vStone.parent = walls;
      gateParts.push(vStone);
    }
    const mergedGate = Mesh.MergeMeshes(gateParts, true, true, undefined, false, false);
    if (mergedGate) {
      mergedGate.name = 'gate-arch-merged';
      if (fortressVisualReady) mergedGate.isVisible = false;
      mergedGate.parent = walls;
      mergedGate.receiveShadows = Boolean(this.shadowGen);
      this.shadowGen?.addShadowCaster(mergedGate);
    }

    // Iron portcullis grate bars hanging inside the arch
    const portParts: Mesh[] = [];
    for (let bx = -2.1; bx <= 2.1; bx += 0.7) {
      const bar = MeshBuilder.CreateBox(`port-v-${bx}`, {width: 0.12, height: 2.15, depth: 0.12}, scene);
      bar.position.set(bx, 3.85, 35.98);
      bar.material = mats.ironMetal;
      bar.parent = walls;
      portParts.push(bar);
    }
    [3.1, 3.9, 4.6].forEach((by) => {
      const hBar = MeshBuilder.CreateBox(`port-h-${by}`, {width: 4.8, height: 0.11, depth: 0.12}, scene);
      hBar.position.set(0, by, 35.98);
      hBar.material = mats.ironMetal;
      hBar.parent = walls;
      portParts.push(hBar);
    });
    const mergedPort = Mesh.MergeMeshes(portParts, true, true, undefined, false, false);
    if (mergedPort) {
      mergedPort.name = 'portcullis-merged';
      mergedPort.parent = walls;
    }

    const gateDoor = MeshBuilder.CreateBox('gate-door', {width: 5.8, height: 5.05, depth: 0.95}, scene);
    gateDoor.position.set(0, 2.35, 35.25);
    gateDoor.material = mats.timberDark;
    gateDoor.parent = walls;

    // Stone-and-timber arched bridge spanning the flowing moat outside the south gate
    const bridge = MeshBuilder.CreateBox('moat-bridge', {width: 9.8, height: 0.42, depth: 12.2}, scene);
    bridge.position.set(0, -0.17, 41.2);
    bridge.material = mats.cobble;
    if (fortressVisualReady) bridge.isVisible = false;
    bridge.receiveShadows = Boolean(this.shadowGen);
    bridge.parent = walls;
    [-4.65, 4.65].forEach((px, i) => {
      const parapet = MeshBuilder.CreateBox(`bridge-par-${i}`, {width: 0.58, height: 0.92, depth: 12.0}, scene);
      parapet.position.set(px, 0.46, 41.2);
      parapet.material = mats.stoneDark;
      if (fortressVisualReady) parapet.isVisible = false;
      parapet.parent = walls;
    });

    // Procedural Crenellations: merlons + sloped capstones + machicolation corbels (merged!)
    const merlons: Mesh[] = [];
    for (let x = -38; x <= 38; x += 2.6) {
      if (fortressVisualReady && (Math.abs(x) < 5.5 || (x > -14.5 && x < -8.5))) continue;
      const m = MeshBuilder.CreateBox(`merlon-s-${x}`, {width: 1.35, height: 1.05, depth: 0.68}, scene);
      m.position.set(x, KINGDOM_LAYOUT.wallY + 0.52, 35.05);
      m.material = mats.stoneDark;
      m.parent = walls;
      merlons.push(m);

      // Sloped stone capstone overhanging merlon
      const cap = MeshBuilder.CreateBox(`merlon-cap-${x}`, {width: 1.56, height: 0.22, depth: 0.86}, scene);
      cap.position.set(x, KINGDOM_LAYOUT.wallY + 1.12, 35.05);
      cap.material = mats.stoneDark;
      cap.parent = walls;
      merlons.push(cap);

      // Machicolation corbel bracket projecting beneath the battlements
      const corbel = MeshBuilder.CreateBox(`corbel-s-${x}`, {width: 0.55, height: 0.55, depth: 0.58}, scene);
      corbel.position.set(x, KINGDOM_LAYOUT.wallY - 0.34, 35.42);
      corbel.material = mats.stoneDark;
      corbel.parent = walls;
      merlons.push(corbel);
    }
    const mergedMerlons = Mesh.MergeMeshes(merlons, true, true, undefined, false, false);
    if (mergedMerlons) {
      mergedMerlons.name = 'merlons-merged';
      mergedMerlons.parent = walls;
      mergedMerlons.receiveShadows = Boolean(this.shadowGen);
    }

    // Wooden Hoardings: cantilevered medieval timber defense galleries on south wall flanks
    const hoardParts: Mesh[] = [];
    [-23, 23].forEach((hx) => {
      const gallery = MeshBuilder.CreateBox(`hoard-g-${hx}`, {width: 11.4, height: 2.15, depth: 1.35}, scene);
      gallery.position.set(hx, KINGDOM_LAYOUT.wallY + 1.25, 35.95);
      gallery.material = mats.timberDark;
      gallery.parent = walls;
      hoardParts.push(gallery);

      const hRoof = MeshBuilder.CreateBox(`hoard-r-${hx}`, {width: 12.1, height: 0.24, depth: 2.1}, scene);
      hRoof.position.set(hx, KINGDOM_LAYOUT.wallY + 2.52, 35.85);
      hRoof.rotation.x = 0.32;
      hRoof.material = mats.timber;
      hRoof.parent = walls;
      hoardParts.push(hRoof);

      for (let s = -4.5; s <= 4.5; s += 2.25) {
        const strut = MeshBuilder.CreateBox(`hoard-s-${hx}-${s}`, {width: 0.26, height: 1.5, depth: 0.26}, scene);
        strut.position.set(hx + s, KINGDOM_LAYOUT.wallY - 0.22, 35.72);
        strut.rotation.x = 0.52;
        strut.material = mats.timberDark;
        strut.parent = walls;
        hoardParts.push(strut);
      }
    });
    const mergedHoards = Mesh.MergeMeshes(hoardParts, true, true, undefined, false, false);
    if (mergedHoards) {
      mergedHoards.name = 'hoardings-merged';
      mergedHoards.parent = walls;
      this.shadowGen?.addShadowCaster(mergedHoards);
    }

    // Baked wall-ground Ambient Occlusion strips grounding the South Wall & Gatehouse
    if (this.aoMat) {
      addWallGroundAO(scene, walls, this.aoMat, 'ao-south-inner', 0, 29.1, 82, 2.4, Math.PI);
      addWallGroundAO(scene, walls, this.aoMat, 'ao-south-outer', 0, 36.2, 82, 1.8, 0);
    }

    // Dual stone access ramps up to the front south wall battlements (top surface aligned exactly to y=0..wallY)
    [KINGDOM_LAYOUT.eastRamp, KINGDOM_LAYOUT.westRamp].forEach((r, idx) => {
      const len = Math.hypot(r.endZ - r.startZ, KINGDOM_LAYOUT.wallY);
      const angle = Math.atan2(KINGDOM_LAYOUT.wallY, r.endZ - r.startZ);
      const ramp = MeshBuilder.CreateBox(`ramp-${idx}`, {width: r.maxX - r.minX, height: 0.5, depth: len}, scene);
      ramp.position.set(
        (r.minX + r.maxX) * 0.5,
        KINGDOM_LAYOUT.wallY * 0.5 - 0.25 * Math.cos(angle),
        (r.startZ + r.endZ) * 0.5,
      );
      ramp.rotation.x = -angle;
      ramp.material = mats.stoneDark;
      ramp.parent = walls;
    });

    // Front wall braziers & banners spaced inside open battlement bays (clear of Tier 2/4/7 turrets & walkway lane)
    [-24.8, -12.5, -2.5, 2.5, 12.5, 24.8].forEach((bx) => {
      this.addFlame(scene, walls, bx, KINGDOM_LAYOUT.wallY + 0.21, 33.95, 0.5);
    });
    this.addBanner(scene, walls, -3.1, KINGDOM_LAYOUT.wallY + 0.4, 34.45, 3.2);
    this.addBanner(scene, walls, 3.1, KINGDOM_LAYOUT.wallY + 0.4, 34.45, 3.2);

    // Static inner South-side ramp anchors stay inside South wall;
    // West/East/North perimeter walls & corner towers are swapped per Tier in buildExpandingPerimeters()!
  }

  private buildExpandingPerimeters(scene: Scene): void {
    const mats = this.mats!;
    const stages = [
      {key: 1, hw: 39.5, minZ: -39.5, wallH: 4.5, towerH: 8.8},
      {key: 3, hw: 51.5, minZ: -49.5, wallH: 5.1, towerH: 10.6},
      {key: 5, hw: 63.5, minZ: -60.5, wallH: 5.6, towerH: 12.2},
      {key: 7, hw: 74.5, minZ: -70.5, wallH: 6.2, towerH: 14.2},
    ];
    for (const st of stages) {
      const grp = new TransformNode(`perim-${st.key}`, scene);
      const wallX = st.hw + 1.7;
      const wallMinZ = st.minZ - 1.7;
      const wallMaxZ = 33.4;
      const depth = wallMaxZ - wallMinZ;
      const midZ = (wallMinZ + wallMaxZ) * 0.5;
      const widthN = (wallX + 1.6) * 2;

      // Expanded cobblestone ground deck for outer wards (tiers 3, 5, 7)
      if (st.key > 1) {
        const groundW = st.hw * 2 + 4;
        const groundD = 34.5 - st.minZ + 3;
        const gMidZ = (34.5 + st.minZ) * 0.5;
        const deck = MeshBuilder.CreateBox(`perim-deck-${st.key}`, {width: groundW, height: 0.14, depth: groundD}, scene);
        deck.position.set(0, -0.09, gMidZ);
        deck.material = mats.cobble;
        deck.parent = grp;

        // Flanking extensions connecting South Wall seamlessly to the wider West/East walls
        [-1, 1].forEach((side) => {
          const extW = st.hw - 39.5 + 3.6;
          const extX = side * (39.5 + extW * 0.5 - 0.3);
          const sExt = MeshBuilder.CreateBox(`perim-sext-${st.key}-${side}`, {width: extW, height: KINGDOM_LAYOUT.wallY, depth: 5.2}, scene);
          sExt.position.set(extX, KINGDOM_LAYOUT.wallY * 0.5, 32.8);
          sExt.material = mats.stoneWall;
          sExt.parent = grp;
        });
      }

      const west = MeshBuilder.CreateBox(`p-w-${st.key}`, {width: 4.2, height: st.wallH + 0.6, depth: depth + 1.2}, scene);
      west.position.set(-wallX, st.wallH * 0.5 - 0.3, midZ);
      west.material = mats.stoneWall;
      west.parent = grp;

      const east = MeshBuilder.CreateBox(`p-e-${st.key}`, {width: 4.2, height: st.wallH + 0.6, depth: depth + 1.2}, scene);
      east.position.set(wallX, st.wallH * 0.5 - 0.3, midZ);
      east.material = mats.stoneWall;
      east.parent = grp;

      const north = MeshBuilder.CreateBox(`p-n-${st.key}`, {width: widthN + 1.2, height: st.wallH + 0.9, depth: 4.2}, scene);
      north.position.set(0, (st.wallH + 0.3) * 0.5 - 0.3, wallMinZ);
      north.material = mats.stoneWall;
      north.parent = grp;

      [
        [-wallX, wallMaxZ],
        [wallX, wallMaxZ],
        [-wallX, wallMinZ],
        [wallX, wallMinZ],
      ].forEach(([tx, tz], idx) => {
        const tw = MeshBuilder.CreateBox(`p-tw-${st.key}-${idx}`, {width: 7.4, height: st.towerH, depth: 7.4}, scene);
        tw.position.set(tx, st.towerH * 0.5, tz);
        tw.material = mats.stoneDark;
        tw.parent = grp;

        const cap = MeshBuilder.CreateCylinder(`p-cap-${st.key}-${idx}`, {diameterTop: 0.3, diameterBottom: 9.8, height: 3.8, tessellation: 4}, scene);
        cap.position.set(tx, st.towerH + 1.9, tz);
        cap.rotation.y = Math.PI / 4;
        cap.material = st.key >= 7 ? mats.goldMetal : mats.roofSlate;
        cap.parent = grp;

        // Timber hoarding collar beneath each corner tower roof
        const collar = MeshBuilder.CreateBox(`p-hoard-${st.key}-${idx}`, {width: 8.3, height: 1.45, depth: 8.3}, scene);
        collar.position.set(tx, st.towerH - 0.55, tz);
        collar.material = mats.timberDark;
        collar.parent = grp;
      });

      // Baked wall-ground corner AO darkening strips for expanded outer wards
      if (this.aoMat) {
        addWallGroundAO(scene, grp, this.aoMat, `ao-w-${st.key}`, -wallX + 2.5, midZ, depth, 2.2, -Math.PI / 2);
        addWallGroundAO(scene, grp, this.aoMat, `ao-e-${st.key}`, wallX - 2.5, midZ, depth, 2.2, Math.PI / 2);
        addWallGroundAO(scene, grp, this.aoMat, `ao-n-${st.key}`, 0, wallMinZ + 2.5, widthN, 2.2, 0);
      }

      this.perimeterNodes.set(st.key, grp);
    }
  }

  private buildRivalMaterials(scene: Scene): void {
    for (const rid of RIVAL_ORDER) {
      const spec = RIVAL_KINGDOMS[rid];
      const bodyMat = new StandardMaterial(`mat-rival-body-${rid}`, scene);
      bodyMat.diffuseColor = new Color3(spec.bodyColor[0], spec.bodyColor[1], spec.bodyColor[2]);
      bodyMat.specularColor = new Color3(0.28, 0.28, 0.32);
      bodyMat.emissiveColor = new Color3(0.05, 0.02, 0.02);
      bodyMat.freeze();
      this.rivalBodyMats[rid] = bodyMat;

      const banMat = new StandardMaterial(`mat-rival-banner-${rid}`, scene);
      banMat.diffuseColor = new Color3(spec.bannerColor[0], spec.bannerColor[1], spec.bannerColor[2]);
      banMat.emissiveColor = new Color3(spec.bannerColor[0] * 0.65, spec.bannerColor[1] * 0.65, spec.bannerColor[2] * 0.65);
      banMat.freeze();
      this.rivalBannerMats[rid] = banMat;
    }
  }

  private getPerimeterStageForTier(tier: number): number {
    if (tier >= 7) return 7;
    if (tier >= 5) return 5;
    if (tier >= 3) return 3;
    return 1;
  }

  private addWindmill(scene: Scene, parent: TransformNode, name: string, x: number, z: number, h: number): void {
    const mats = this.mats!;
    const body = MeshBuilder.CreateCylinder(`${name}-body`, {diameterTop: 3.4, diameterBottom: 5.4, height: h, tessellation: 8}, scene);
    body.position.set(x, h * 0.5, z);
    body.material = mats.stoneWall;
    body.parent = parent;
    const cap = MeshBuilder.CreateCylinder(`${name}-cap`, {diameterTop: 0.4, diameterBottom: 4.2, height: 2.2, tessellation: 8}, scene);
    cap.position.set(x, h + 1.1, z);
    cap.material = mats.roofSlate;
    cap.parent = parent;
    const hub = new TransformNode(`${name}-hub`, scene);
    hub.position.set(x, h - 1.2, z + 2.0);
    hub.parent = parent;
    for (let i = 0; i < 4; i += 1) {
      const blade = MeshBuilder.CreateBox(`${name}-bl-${i}`, {width: 0.72, height: 3.8, depth: 0.1}, scene);
      blade.rotation.z = (i * Math.PI) / 2;
      blade.position.set(Math.sin((i * Math.PI) / 2) * 1.9, Math.cos((i * Math.PI) / 2) * 1.9, 0);
      blade.material = mats.awningGold;
      blade.parent = hub;
    }
    this.windmillSails.push(hub);
  }

  private addExtraStall(scene: Scene, parent: TransformNode, name: string, x: number, z: number, isBlue: boolean): void {
    const mats = this.mats!;
    const counter = MeshBuilder.CreateBox(`${name}-c`, {width: 3.6, height: 1.0, depth: 1.4}, scene);
    counter.position.set(x, 0.5, z);
    counter.material = mats.timber;
    counter.parent = parent;
    const awning = MeshBuilder.CreateBox(`${name}-a`, {width: 4.0, height: 0.25, depth: 2.6}, scene);
    awning.position.set(x, 2.55, z);
    awning.rotation.x = 0.22;
    awning.material = isBlue ? mats.awningBlue : mats.awningGold;
    awning.parent = parent;
    this.addLandmarkNpc(scene, parent, `${name}-vendor`, x, z + 1.35, 0, isBlue ? mats.awningBlue : mats.awningGold);
  }

  private buildTownAndLandmarks(scene: Scene): void {
    const mats = this.mats!;
    const town = new TransformNode('town-base', scene);

    // 1. Central Town Fountain in the square
    const basin = MeshBuilder.CreateCylinder('fountain-basin', {diameter: 6.2, height: 1.0, tessellation: 10}, scene);
    basin.position.set(0, 0.5, 4.0);
    basin.material = mats.stoneDark;
    basin.parent = town;

    const water = MeshBuilder.CreateCylinder('fountain-water', {diameter: 5.3, height: 0.2, tessellation: 10}, scene);
    water.position.set(0, 0.92, 4.0);
    water.material = mats.water;
    water.parent = town;

    const spire = MeshBuilder.CreateCylinder('fountain-spire', {diameterTop: 0.35, diameterBottom: 1.05, height: 2.6, tessellation: 8}, scene);
    spire.position.set(0, 1.8, 4.0);
    spire.material = mats.stoneWall;
    spire.parent = town;

    // 2. Northern Lord's Keep & Great Hall (base embedded below y=0; roof scaled to overhang full 22.5x11.5 footprint)
    const keep = MeshBuilder.CreateBox('keep-main', {width: 22.5, height: 11.1, depth: 11.5}, scene);
    keep.position.set(0, 5.05, -30.5);
    keep.material = mats.stoneWall;
    keep.parent = town;

    const keepRoofWrap = new TransformNode('keep-roof-wrap', scene);
    keepRoofWrap.position.set(0, 13.1, -30.5);
    keepRoofWrap.scaling.set(1.38, 1.0, 0.76);
    keepRoofWrap.parent = town;

    const keepRoof = MeshBuilder.CreateCylinder('keep-roof', {diameterTop: 1.4, diameterBottom: 24.5, height: 5.4, tessellation: 4}, scene);
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.material = mats.roofSlate;
    keepRoof.parent = keepRoofWrap;

    const keepDoor = MeshBuilder.CreateBox('keep-door', {width: 3.6, height: 4.2, depth: 0.5}, scene);
    keepDoor.position.set(0, 2.1, -24.6);
    keepDoor.material = mats.timberDark;
    keepDoor.parent = town;
    if (this.aoMat) {
      addWallGroundAO(scene, town, this.aoMat, 'ao-keep-front', 0, -23.7, 23.0, 2.4, 0);
    }
    this.addBanner(scene, town, -5.8, 5.5, -24.4, 4.2);
    this.addBanner(scene, town, 5.8, 5.5, -24.4, 4.2);
    this.addFlame(scene, town, -3.2, 0.21, -23.5, 0.45);
    this.addFlame(scene, town, 3.2, 0.21, -23.5, 0.45);

    // 3. Guard Barracks (SLEEP QUARTERS!) on West Square with warm lantern marker
    this.addHouse(scene, town, 'barracks', -25.5, 7.0, 11.2, 10.2, 4.2, false);
    this.addFlame(scene, town, -19.2, 0.21, 7.0, 0.48);

    // 4. Blacksmith Forge on East Square with glowing ember hearth
    this.addHouse(scene, town, 'blacksmith', 24.5, 7.5, 9.2, 8.2, 3.6, true);
    this.addFlame(scene, town, 19.3, 0.21, 8.5, 0.56);

    // 5. Living town cottages, bakery, tavern, granary & chapel
    this.addHouse(scene, town, 'cottage-nw1', -28.8, -12.2, 9.8, 7.6, 3.6, true);
    this.addHouse(scene, town, 'cottage-nw2', -28.5, -24.0, 9.4, 7.2, 3.5, false);
    this.addHouse(scene, town, 'cottage-ne1', 27.5, -11.0, 10.2, 8.0, 3.6, true);
    this.addHouse(scene, town, 'granary', 27.8, -23.2, 9.8, 7.8, 4.6, false);
    this.addHouse(scene, town, 'bakery', -13.5, 20.8, 7.4, 6.8, 3.4, true);
    this.addHouse(scene, town, 'tavern', 13.8, 21.0, 7.8, 7.2, 4.1, true);
    this.addHouse(scene, town, 'chapel', 18.0, -16.2, 6.6, 7.8, 5.2, false);

    // Market Stalls with striped medieval awnings flanking the central square
    const stallSpecs = [
      {x: -10.5, z: -1.0, mat: mats.awningBlue},
      {x: 10.5, z: -1.0, mat: mats.awningGold},
    ];
    stallSpecs.forEach((s, i) => {
      const counter = MeshBuilder.CreateBox(`stall-c-${i}`, {width: 3.6, height: 1.0, depth: 1.4}, scene);
      counter.position.set(s.x, 0.5, s.z);
      counter.material = mats.timber;
      counter.parent = town;

      const awning = MeshBuilder.CreateBox(`stall-a-${i}`, {width: 4.0, height: 0.25, depth: 2.6}, scene);
      awning.position.set(s.x, 2.55, s.z);
      awning.rotation.x = 0.22;
      awning.material = s.mat;
      awning.parent = town;
    });

    // Town noticeboard near the square
    const nb = MeshBuilder.CreateBox('noticeboard', {width: 1.9, height: 1.4, depth: 0.18}, scene);
    nb.position.set(-6.5, 1.4, 10.5);
    nb.material = mats.timberDark;
    nb.parent = town;

    // Decorative hay bales near granary & tavern
    [
      [21.0, -22.5],
      [21.8, -24.2],
      [-21.5, 19.0],
    ].forEach(([hx, hz], i) => {
      const hay = MeshBuilder.CreateCylinder(`hay-${i}`, {diameter: 1.35, height: 1.15, tessellation: 8}, scene);
      hay.position.set(hx, 0.58, hz);
      hay.rotation.z = Math.PI / 2;
      hay.material = mats.hay;
      hay.parent = town;
    });

    // Street Lantern Posts glowing at dusk & night across the square & roads
    [
      [-7.2, 13.5],
      [7.2, 13.5],
      [-7.2, -5.5],
      [7.2, -5.5],
      [-17.5, 4.0],
      [17.5, 4.0],
      [-4.8, 25.0],
      [4.8, 25.0],
    ].forEach(([lx, lz]) => this.addLampPost(scene, town, lx, lz));

    // Inner garden trees softening the town corners
    this.addTree(scene, town, 'in-1', -17.5, -26.5, 0.9);
    this.addTree(scene, town, 'in-2', 14.5, -29.0, 1.0);
    this.addTree(scene, town, 'in-3', -35.5, 19.5, 0.85);
    this.addTree(scene, town, 'in-4', 35.5, 19.5, 0.85);

    // Extra lantern markers beside Tavern, Inn, Hospital & Market doorways
    this.addFlame(scene, town, 13.8, 0.21, 16.5, 0.42);
    this.addFlame(scene, town, -13.5, 0.21, 16.6, 0.42);

    // Emerald cross Hospital sign above the Infirmary doorway (converted east building)
    const hospCrossMat = new StandardMaterial('mat-hosp-cross', scene);
    hospCrossMat.diffuseColor = new Color3(0.24, 0.82, 0.48);
    hospCrossMat.emissiveColor = new Color3(0.16, 0.68, 0.38);
    hospCrossMat.freeze();
    const hcv = MeshBuilder.CreateBox('hosp-cv', {width: 0.35, height: 1.15, depth: 0.14}, scene);
    hcv.position.set(18.0, 3.2, -12.1);
    hcv.material = hospCrossMat;
    hcv.parent = town;
    const hch = MeshBuilder.CreateBox('hosp-ch', {width: 1.15, height: 0.35, depth: 0.14}, scene);
    hch.position.set(18.0, 3.2, -12.1);
    hch.material = hospCrossMat;
    hch.parent = town;
    this.glowMeshes.add(hcv);
    this.glowMeshes.add(hch);

    // Glowing entrance welcome mats right in front of every enterable town building door!
    const doorMat = new StandardMaterial('mat-door-marker', scene);
    doorMat.diffuseColor = new Color3(0.92, 0.74, 0.34);
    doorMat.emissiveColor = new Color3(0.45, 0.32, 0.1);
    doorMat.alpha = 0.72;
    doorMat.freeze();
    for (const id of INTERIOR_ORDER) {
      const s = INTERIOR_SPECS[id];
      const rug = MeshBuilder.CreateBox(`door-rug-${id}`, {width: 2.0, height: 0.06, depth: 1.2}, scene);
      rug.position.set(s.doorX, 0.03, s.doorZ);
      rug.material = doorMat;
      rug.parent = town;
    }

    // Visible shopkeeper & town landmark NPCs outdoors
    this.addLandmarkNpc(scene, town, 'npc-blacksmith', 19.0, 6.2, -Math.PI / 2, mats.timberDark);
    this.addLandmarkNpc(scene, town, 'npc-tavern', 12.2, 16.2, Math.PI, mats.awningGold);
    this.addLandmarkNpc(scene, town, 'npc-inn', -12.0, 16.4, Math.PI, mats.awningBlue);
    this.addLandmarkNpc(scene, town, 'npc-home', -18.8, 5.4, Math.PI / 2, mats.citizenColors[0]);
    this.addLandmarkNpc(scene, town, 'npc-hospital', 16.4, -11.4, 0, hospCrossMat);
    this.addLandmarkNpc(scene, town, 'npc-market', -10.5, -2.15, 0, mats.awningBlue);

    // Scheduled Festival decorations around the fountain square (hidden except on festival calendar dates!)
    const fest = new TransformNode('festival-decor', scene);
    const festRadius = 8.2;
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2;
      const fx = Math.cos(ang) * festRadius;
      const fz = 4.0 + Math.sin(ang) * festRadius;
      const post = MeshBuilder.CreateCylinder(`fest-p-${i}`, {diameter: 0.14, height: 3.1, tessellation: 5}, scene);
      post.position.set(fx, 1.55, fz);
      post.material = mats.timberDark;
      post.parent = fest;

      const orb = MeshBuilder.CreateSphere(`fest-orb-${i}`, {diameter: 0.42, segments: 6}, scene);
      orb.position.set(fx, 3.25, fz);
      orb.material = mats.lampGlass;
      orb.parent = fest;
      this.glowMeshes.add(orb);
    }
    fest.setEnabled(Boolean(this.kingdom.getActiveFestivalName()));
    this.festivalGroup = fest;
  }

  private addLandmarkNpc(
    scene: Scene,
    parent: TransformNode,
    name: string,
    x: number,
    z: number,
    rotY: number,
    tunicMat: Material,
  ): void {
    const mats = this.mats!;
    const hasTool = name.includes('blacksmith') ? 'hammer' : 'none';
    const rig = createCharacterRig({
      name,
      scene,
      mats,
      archetype: 'artisan',
      parent,
      tunicMat,
      hasTool,
      phase: x * 0.6 + z * 0.5,
    });
    rig.root.position.set(x, this.getFloorHeight(x, z), z);
    rig.root.rotation.y = rotY;
    this.landmarkRigs.push(rig);
  }

  private buildGrowthTiers(scene: Scene): void {
    const mats = this.mats!;

    // Create real TransformNodes for all growth Tiers 2 → 7!
    for (let tier = 2; tier <= 7; tier += 1) {
      this.tierNodes.set(tier, new TransformNode(`tier-${tier}`, scene));
    }

    // Castle architecture upgrades
    const t2 = this.tierNodes.get(2)!;
    [-6.2, 6.2].forEach((tx, i) => {
      const t = MeshBuilder.CreateBox(`t2-turret-${i}`, {width: 4.2, height: 9.2, depth: 4.2}, scene);
      t.position.set(tx, 4.6, 33.8);
      t.material = mats.stoneDark;
      t.parent = t2;
      const spire = MeshBuilder.CreateCylinder(`t2-spire-${i}`, {diameterTop: 0.2, diameterBottom: 5.2, height: 3.4, tessellation: 4}, scene);
      spire.position.set(tx, 10.9, 33.8);
      spire.rotation.y = Math.PI / 4;
      spire.material = mats.roofSlate;
      spire.parent = t2;
    });

    const t3 = this.tierNodes.get(3)!;
    const keepWing = MeshBuilder.CreateBox('t3-wing', {width: 7.5, height: 15.5, depth: 7.5}, scene);
    keepWing.position.set(-10.5, 7.75, -33.2);
    keepWing.material = mats.stoneWall;
    keepWing.parent = t3;
    const wingRoof = MeshBuilder.CreateCylinder('t3-wing-r', {diameterTop: 0.2, diameterBottom: 9.4, height: 4.6, tessellation: 4}, scene);
    wingRoof.position.set(-10.5, 17.8, -33.2);
    wingRoof.rotation.y = Math.PI / 4;
    wingRoof.material = mats.roofSlate;
    wingRoof.parent = t3;
    const bell = MeshBuilder.CreateBox('t3-bell', {width: 3.0, height: 11.2, depth: 3.0}, scene);
    bell.position.set(18.0, 5.6, -21.0);
    bell.material = mats.stoneDark;
    bell.parent = t3;
    this.addLampPost(scene, t3, -40.5, 4.5);
    this.addLampPost(scene, t3, 40.5, 4.5);

    const t4 = this.tierNodes.get(4)!;
    [-19, 19].forEach((bx, i) => {
      const b = MeshBuilder.CreateBox(`t4-bast-${i}`, {width: 5.2, height: 10.4, depth: 5.2}, scene);
      b.position.set(bx, 5.2, 33.6);
      b.material = mats.stoneWall;
      b.parent = t4;
      this.addFlame(scene, t4, bx, 10.7, 35.0, 0.52);
    });

    const t5 = this.tierNodes.get(5)!;
    const spireBase = MeshBuilder.CreateBox('t5-base', {width: 9.2, height: 22.0, depth: 8.6}, scene);
    spireBase.position.set(10.5, 11.0, -33.5);
    spireBase.material = mats.stoneWall;
    spireBase.parent = t5;
    const crown = MeshBuilder.CreateCylinder('t5-crown', {diameterTop: 0.3, diameterBottom: 11.4, height: 7.4, tessellation: 4}, scene);
    crown.position.set(10.5, 25.6, -33.5);
    crown.rotation.y = Math.PI / 4;
    crown.material = mats.roofSlate;
    crown.parent = t5;
    const orb = MeshBuilder.CreateSphere('t5-orb', {diameter: 1.4, segments: 8}, scene);
    orb.position.set(10.5, 29.8, -33.5);
    orb.material = mats.goldMetal;
    orb.parent = t5;
    this.addBanner(scene, t5, 10.5, 21.0, -29.0, 4.4);
    this.addLampPost(scene, t5, -52.5, -2.0);
    this.addLampPost(scene, t5, 52.5, -2.0);

    const t7 = this.tierNodes.get(7)!;
    [-31, 31].forEach((tx, i) => {
      const imp = MeshBuilder.CreateBox(`t7-imp-${i}`, {width: 5.6, height: 14.5, depth: 5.6}, scene);
      imp.position.set(tx, 7.25, 33.4);
      imp.material = mats.stoneDark;
      imp.parent = t7;
      const cap = MeshBuilder.CreateCylinder(`t7-cap-${i}`, {diameterTop: 0.25, diameterBottom: 7.4, height: 4.5, tessellation: 4}, scene);
      cap.position.set(tx, 16.7, 33.4);
      cap.rotation.y = Math.PI / 4;
      cap.material = mats.goldMetal;
      cap.parent = t7;
    });

    // Populate EVERY real cottage, guild hall, market stall + vendor, windmill, and obelisk from GROWTH_BUILDINGS!
    for (let i = 0; i < GROWTH_BUILDINGS.length; i += 1) {
      const b = GROWTH_BUILDINGS[i];
      const node = this.tierNodes.get(b.minTier);
      if (!node) continue;
      if (b.kind === 'stall') {
        this.addExtraStall(scene, node, b.id, b.x, b.z, i % 2 === 0);
      } else if (b.kind === 'windmill') {
        this.addWindmill(scene, node, b.id, b.x, b.z, b.h);
      } else if (b.kind === 'obelisk') {
        const ob = MeshBuilder.CreateCylinder(b.id, {diameterTop: 0.4, diameterBottom: 2.6, height: b.h, tessellation: 4}, scene);
        ob.position.set(b.x, b.h * 0.5, b.z);
        ob.rotation.y = Math.PI / 4;
        ob.material = mats.goldMetal;
        ob.parent = node;
        this.glowMeshes.add(ob);
      } else {
        this.addHouse(scene, node, b.id, b.x, b.z, b.w, b.d, b.h, Boolean(b.chimney));
      }
    }
  }

  /** Merges static meshes sharing the same material inside each castle evolution stage to cut draw calls */
  private mergeStaticTierMeshes(): void {
    this.tierNodes.forEach((tierNode, tierNum) => {
      const groups = new Map<string, Mesh[]>();
      const children = tierNode.getChildMeshes(false) as Mesh[];
      for (const m of children) {
        if (m.metadata?.myrenthiaCottage) continue;
        if (
          this.banners.some((b) => b.mesh === m) ||
          this.flames.some((f) => f.mesh === m) ||
          this.windmillSails.some((h) => m.parent === h)
        ) {
          continue;
        }
        const matName = m.material?.name;
        if (!matName) continue;
        const list = groups.get(matName) ?? [];
        list.push(m);
        groups.set(matName, list);
      }
      groups.forEach((list, matName) => {
        if (list.length < 2) return;
        const merged = Mesh.MergeMeshes(list, true, true, undefined, false, false);
        if (merged) {
          merged.name = `tier-${tierNum}-merged-${matName}`;
          merged.parent = tierNode;
          merged.receiveShadows = Boolean(this.shadowGen);
          this.shadowGen?.addShadowCaster(merged);
        }
      });
    });
  }

  /** Pre-allocates pooled meshes for arrows, impact/trail sparks & gold coins (zero GC hitch on mobile!) */
  private initObjectPools(scene: Scene): void {
    const mats = this.mats!;
    const projCap = this.isTouch ? 24 : 40;
    for (let i = 0; i < projCap; i += 1) {
      const m = MeshBuilder.CreateCylinder(
        `pool-proj-${i}`,
        {diameterTop: 0.02, diameterBottom: 0.12, height: 1.1, tessellation: 5},
        scene,
      );
      m.setEnabled(false);
      this.glowMeshes.add(m);
      this.projectilePool.push(m);
    }

    const sparkCap = this.isTouch ? 36 : 64;
    for (let i = 0; i < sparkCap; i += 1) {
      const m = MeshBuilder.CreateBox(`pool-sp-${i}`, {size: 0.18}, scene);
      m.setEnabled(false);
      this.glowMeshes.add(m);
      this.sparkPool.push(m);
    }

    const coinCap = 16;
    for (let i = 0; i < coinCap; i += 1) {
      const c = MeshBuilder.CreateCylinder(
        `pool-coin-${i}`,
        {diameter: 0.42, height: 0.08, tessellation: 8},
        scene,
      );
      c.material = mats.coinGold;
      c.rotation.z = Math.PI / 2;
      c.setEnabled(false);
      this.glowMeshes.add(c);
      this.coinPool.push(c);
    }

    const enemyBoltCap = this.isTouch ? 14 : 22;
    for (let i = 0; i < enemyBoltCap; i += 1) {
      const b = MeshBuilder.CreateSphere(`pool-ebolt-${i}`, {diameter: 0.36, segments: 5}, scene);
      b.setEnabled(false);
      this.glowMeshes.add(b);
      this.enemyAttackPool.push(b);
    }
  }

  /** Adaptive hardware scaling so frame rates remain smooth on mobile & older laptops */
  private updateAdaptiveScaling(dt: number): void {
    if (!this.engine) return;
    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum < 1.5) return;

    const fps = this.fpsFrames / this.fpsAccum;
    this.fpsAccum = 0;
    this.fpsFrames = 0;

    const minScale = this.isTouch ? 1.15 : 1.0;
    const maxScale = this.isTouch ? 1.95 : 1.55;
    let nextScale = this.hwScale;
    if (fps < 36 && this.hwScale < maxScale) {
      nextScale = Math.min(maxScale, this.hwScale + 0.12);
    } else if (fps > 55 && this.hwScale > minScale) {
      nextScale = Math.max(minScale, this.hwScale - 0.08);
    }
    if (Math.abs(nextScale - this.hwScale) > 0.01) {
      this.hwScale = nextScale;
      this.engine.setHardwareScalingLevel(this.hwScale);
    }
  }

  private buildWeaponRig(scene: Scene, namePrefix: string, parent: TransformNode): Record<WeaponId, TransformNode> {
    const mats = this.mats!;

    const bow = new TransformNode(`${namePrefix}-longbow`, scene);
    const bowOffsetZ = namePrefix.startsWith('fpv') ? 0.42 : 0.05;
    bow.position.set(0, 0, bowOffsetZ);
    bow.parent = parent;

    const bowGrip = MeshBuilder.CreateCylinder(`${namePrefix}-bow-grip`, {diameter: 0.075, height: 0.22, tessellation: 6}, scene);
    bowGrip.material = mats.timberDark;
    bowGrip.parent = bow;

    [-1, 1].forEach((dir) => {
      const limb = MeshBuilder.CreateCylinder(`${namePrefix}-bow-limb-${dir}`, {diameterTop: 0.032, diameterBottom: 0.058, height: 0.48, tessellation: 6}, scene);
      limb.position.set(0, dir * 0.29, -0.05);
      limb.rotation.x = dir * -0.42;
      limb.material = mats.timber;
      limb.parent = bow;
    });

    const bowString = MeshBuilder.CreateCylinder(`${namePrefix}-bow-str`, {diameter: 0.012, height: 0.96, tessellation: 4}, scene);
    bowString.position.set(0, 0, -0.15);
    bowString.material = mats.hay;
    bowString.parent = bow;

    const arrow = MeshBuilder.CreateCylinder(`${namePrefix}-bow-arr`, {diameter: 0.022, height: 0.72, tessellation: 5}, scene);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.02, 0.18);
    arrow.material = mats.timber;
    arrow.parent = bow;

    const xbow = new TransformNode(`${namePrefix}-crossbow`, scene);
    xbow.position.set(0, -0.08, 0.55);
    xbow.parent = parent;
    const stock = MeshBuilder.CreateBox(`${namePrefix}-xbow-s`, {width: 0.12, height: 0.12, depth: 0.78}, scene);
    stock.material = mats.timberDark;
    stock.parent = xbow;
    const limbs = MeshBuilder.CreateBox(`${namePrefix}-xbow-l`, {width: 0.78, height: 0.07, depth: 0.08}, scene);
    limbs.position.z = 0.28;
    limbs.material = mats.ironMetal;
    limbs.parent = xbow;

    const arb = new TransformNode(`${namePrefix}-arbalest`, scene);
    arb.position.set(0, -0.06, 0.58);
    arb.parent = parent;
    const aStock = MeshBuilder.CreateBox(`${namePrefix}-arb-s`, {width: 0.14, height: 0.14, depth: 0.92}, scene);
    aStock.material = mats.ironMetal;
    aStock.parent = arb;
    const aLimbs = MeshBuilder.CreateBox(`${namePrefix}-arb-l`, {width: 0.96, height: 0.09, depth: 0.1}, scene);
    aLimbs.position.z = 0.34;
    aLimbs.material = mats.goldMetal;
    aLimbs.parent = arb;

    const bal = new TransformNode(`${namePrefix}-ballista`, scene);
    bal.position.set(0, -0.08, 0.64);
    bal.parent = parent;
    const bStock = MeshBuilder.CreateBox(`${namePrefix}-bal-s`, {width: 0.22, height: 0.18, depth: 1.15}, scene);
    bStock.material = mats.timberDark;
    bStock.parent = bal;
    const bLimbs = MeshBuilder.CreateBox(`${namePrefix}-bal-l`, {width: 1.24, height: 0.12, depth: 0.14}, scene);
    bLimbs.position.z = 0.42;
    bLimbs.material = mats.goldMetal;
    bLimbs.parent = bal;
    const bTip = MeshBuilder.CreateSphere(`${namePrefix}-bal-tip`, {diameter: 0.18, segments: 6}, scene);
    bTip.position.z = 0.64;
    bTip.material = mats.flame;
    bTip.parent = bal;
    this.glowMeshes.add(bTip);

    return {longbow: bow, crossbow: xbow, arbalest: arb, ballista: bal};
  }

  private buildPlayerGuard(scene: Scene): void {
    const mats = this.mats!;
    const rig = createCharacterRig({
      name: 'player-guard',
      scene,
      mats,
      archetype: 'player_guard',
      scale: 1,
      hasTool: 'none',
    });
    rig.root.position.copyFrom(this.guardPos);
    rig.root.rotation.y = this.guardYaw;
    rig.shadowMeshes.forEach((m) => this.shadowGen?.addShadowCaster(m));
    this.guardRoot = rig.root;
    this.guardRig = rig;

    this.tpvWeaponMeshes = this.buildWeaponRig(scene, 'tpv-w', rig.weaponPivot);
    this.syncWeaponMesh();
  }

  /** Clean first-person weapon viewmodel visible only when in FPV combat/duty mode */
  private buildFpvViewmodel(scene: Scene): void {
    const root = new TransformNode('fpv-viewmodel', scene);
    root.setEnabled(false);
    this.fpvRoot = root;

    const pivot = new TransformNode('fpv-pivot', scene);
    pivot.position.set(0.28, -0.22, 0.3);
    pivot.parent = root;

    this.fpvWeaponMeshes = this.buildWeaponRig(scene, 'fpv-w', pivot);
    this.syncWeaponMesh();
  }

  private isWeaponHolstered(): boolean {
    return this.threatPhase === 'peace' || this.threatPhase === 'victory';
  }

  private getInventoryAccessState() {
    return getInventoryAccess({
      threatPhase: this.threatPhase,
      openLandmark: this.openLandmark,
      activeInterior: this.activeInterior,
      paused: this.paused,
      gameOver: this.gameOver,
      sleeping: this.sleeping,
      respawning: this.respawning,
      introPhase: this.introPhase,
    });
  }

  private syncWeaponMesh(): void {
    const selected = this.kingdom.data.selectedWeapon;
    const holstered = this.isWeaponHolstered();
    if (this.guardRig) {
      this.guardRig.weaponPivot.setEnabled(!holstered);
      this.guardRig.holsterPivot?.setEnabled(holstered);
    }
    (Object.keys(this.tpvWeaponMeshes) as WeaponId[]).forEach((id) => {
      this.tpvWeaponMeshes[id]?.setEnabled(!holstered && id === selected);
      this.fpvWeaponMeshes[id]?.setEnabled(!holstered && id === selected);
    });
  }

  private applyTierVisibility(tier: number, announce: boolean): void {
    this.tierNodes.forEach((node, nodeTier) => {
      node.setEnabled(nodeTier <= tier);
    });
    const activePerim = this.getPerimeterStageForTier(tier);
    this.perimeterNodes.forEach((node, key) => {
      node.setEnabled(key === activePerim);
    });
    for (let i = 0; i < this.turrets.length; i += 1) {
      const t = this.turrets[i];
      t.root.setEnabled(tier >= t.spec.minTier);
    }
    if (announce && this.scene) {
      playCastleExpand();
      this.spawnBurst(new Vector3(0, 12, -26), new Color3(0.95, 0.82, 0.5), 14);
    }
    this.snapAllCharactersToSurface();
  }

  private snapAllCharactersToSurface(): void {
    for (let i = 0; i < this.landmarkRigs.length; i += 1) {
      const r = this.landmarkRigs[i];
      r.root.position.y = this.getFloorHeight(r.root.position.x, r.root.position.z);
    }
    for (let i = 0; i < this.guards.length; i += 1) {
      const g = this.guards[i];
      if (g.isWallSentry) {
        g.root.position.x = Math.max(KINGDOM_LAYOUT.wallWalkMinX, Math.min(KINGDOM_LAYOUT.wallWalkMaxX, g.wallX));
        g.root.position.z = 32.0;
      }
      g.root.position.y = this.getFloorHeight(g.root.position.x, g.root.position.z);
    }
    for (let i = 0; i < this.citizens.length; i += 1) {
      const c = this.citizens[i];
      c.root.position.y = this.getFloorHeight(c.root.position.x, c.root.position.z);
    }
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i];
      e.root.position.y = this.getFloorHeight(e.root.position.x, e.root.position.z);
    }
  }

  /** Starts with 6 living allied guards on Day 1 (wall sentries + town patrols!) */
  private syncAlliedGuards(): void {
    if (!this.scene || !this.mats) return;
    const desired = getCastleTierSpec(this.kingdom.data.castleTier).garrisonGuards;
    // Open battlement bays that never clip into Tier 2/4/7 turrets or bastions
    const wallSlots = [-14.2, -9.8, 9.8, 14.2, -23.4, 23.4, -35.2, 35.2];

    while (this.guards.length < desired) {
      const idx = this.guards.length;
      const isSentry = idx < 3 || idx >= 6;
      const wallX = wallSlots[idx % wallSlots.length];
      const patrol = GUARD_PATROLS[idx % GUARD_PATROLS.length];

      const rig = createCharacterRig({
        name: `ally-guard-${idx}`,
        scene: this.scene,
        mats: this.mats,
        archetype: 'soldier',
        cloakMat: this.mats.goldMetal,
        hasTool: 'bow',
        phase: idx * 1.1,
      });
      if (isSentry) {
        rig.root.position.set(wallX, this.getFloorHeight(wallX, 32.0), 32.0);
      } else {
        const p0 = patrol[0];
        rig.root.position.set(p0.x, this.getFloorHeight(p0.x, p0.z), p0.z);
      }

      this.guards.push({
        root: rig.root,
        rig,
        wallX,
        patrol,
        patrolIdx: 1 % patrol.length,
        isWallSentry: isSentry,
        fireCooldown: 1.0 + idx * 0.4,
        phase: idx * 1.1,
      });
    }

    while (this.guards.length > desired) {
      const removed = this.guards.pop()!;
      if (this.activeDialogueNpc?.rig === removed.rig) {
        this.activeDialogueNpc = null;
      }
      this.returningNpcYaws = this.returningNpcYaws.filter((r) => r.rig !== removed.rig);
      removed.rig.glowMeshes.forEach((m) => this.glowMeshes.delete(m));
      removed.root.dispose(false, true);
    }
  }

  /** Dynamically grows visible 3D citizens as population & castle tier expand! */
  private pickSafeWaypoint(pool: readonly Vector3[], clearance: number): Vector3 {
    const startIdx = Math.floor(Math.random() * pool.length);
    for (let k = 0; k < pool.length; k += 1) {
      const cand = pool[(startIdx + k) % pool.length];
      if (isPointClearOfColliders(cand.x, cand.z, clearance, TOWN_SOLID_COLLIDERS, this.activeTier, 'town')) {
        return cand;
      }
    }
    return pool[0];
  }

  private getCitizenWaypoints(): Vector3[] {
    const tierSpec = getCastleTierSpec(this.kingdom.data.castleTier);
    const list: Vector3[] = [...TOWN_WAYPOINTS];
    if (tierSpec.tier >= 3) {
      list.push(
        new Vector3(-40.5, 0, 2.0),
        new Vector3(40.5, 0, 2.0),
        new Vector3(-39.0, 0, -14.0),
        new Vector3(39.0, 0, -14.0),
        new Vector3(0, 0, -39.5),
      );
    }
    if (tierSpec.tier >= 5) {
      list.push(
        new Vector3(-51.0, 0, -8.0),
        new Vector3(51.0, 0, -8.0),
        new Vector3(-26.0, 0, -49.5),
        new Vector3(26.0, 0, -49.5),
      );
    }
    return list;
  }

  private syncCitizens(): void {
    if (!this.scene || !this.mats) return;
    const mats = this.mats;
    const tierSpec = getCastleTierSpec(this.kingdom.data.castleTier);
    const cap = this.isTouch ? tierSpec.citizenCapTouch : tierSpec.citizenCapDesktop;
    const targetFromPop = Math.floor(this.kingdom.data.population / 3);
    const desired = Math.max(this.isTouch ? 12 : 16, Math.min(cap, Math.max(targetFromPop, cap - 3)));

    const districtWaypoints = this.getCitizenWaypoints();
    const safePool = districtWaypoints.filter((wp) =>
      isPointClearOfColliders(wp.x, wp.z, 0.52, TOWN_SOLID_COLLIDERS, this.activeTier, 'town'),
    );
    const spawnPool = safePool.length > 0 ? safePool : TOWN_WAYPOINTS;

    while (this.citizens.length < desired) {
      const i = this.citizens.length;
      const start = spawnPool[i % spawnPool.length].clone();
      start.x += (Math.random() - 0.5) * 2.2;
      start.z += (Math.random() - 0.5) * 2.2;
      // Push spawn strictly outside fountain/buildings/trees
      resolveObstacleOverlap(
        start.x,
        start.z,
        0.48,
        0,
        0,
        TOWN_SOLID_COLLIDERS,
        this.activeTier,
        'town',
        this.colOut,
      );
      start.x = Math.max(-tierSpec.boundsHalfW + 1.0, Math.min(tierSpec.boundsHalfW - 1.0, this.colOut.x));
      start.z = Math.max(tierSpec.boundsMinZ + 1.0, Math.min(29.2, this.colOut.z));

      const rig = createCharacterRig({
        name: `citizen-${i}`,
        scene: this.scene,
        mats,
        archetype: 'citizen',
        tunicMat: mats.citizenColors[i % mats.citizenColors.length],
        phase: Math.random() * Math.PI * 2,
      });
      start.y = this.getFloorHeight(start.x, start.z);
      rig.root.position.copyFrom(start);

      this.citizens.push({
        root: rig.root,
        rig,
        homePos: start.clone(),
        target: spawnPool[(i + 3) % spawnPool.length].clone(),
        waitTimer: Math.random() * 2,
        speed: 1.45 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
      });
    }

    while (this.citizens.length > desired) {
      const removed = this.citizens.pop()!;
      removed.rig.glowMeshes.forEach((m) => this.glowMeshes.delete(m));
      removed.root.dispose(false, true);
    }
  }

  private buildDawnDustParticles(scene: Scene): void {
    const mat = new StandardMaterial('mat-dawn-dust', scene);
    mat.emissiveColor = new Color3(1.0, 0.86, 0.54);
    mat.diffuseColor = new Color3(1.0, 0.88, 0.62);
    mat.alpha = 0.58;
    mat.disableLighting = true;
    mat.freeze();

    let s = 4201;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0xffffffff;
    };

    const count = this.isTouch ? 30 : 60;
    for (let i = 0; i < count; i += 1) {
      const mesh = MeshBuilder.CreateSphere(`dust-${i}`, {diameter: 0.14, segments: 4}, scene);
      mesh.position.set(
        (rand() - 0.5) * 76,
        1.0 + rand() * 14.0,
        (rand() - 0.5) * 70,
      );
      mesh.material = mat;
      const baseScale = 0.6 + rand() * 1.1;
      mesh.scaling.setAll(baseScale);
      this.dustMotes.push({
        mesh,
        vx: (rand() - 0.5) * 0.5,
        vy: 0.18 + rand() * 0.34,
        vz: (rand() - 0.5) * 0.5,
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
      const shimmer = 0.78 + Math.sin(this.elapsed * 2.2 + d.phase) * 0.26;
      d.mesh.scaling.setAll(d.baseScale * shimmer);
      if (d.mesh.position.y > 16) {
        d.mesh.position.y = 1.0;
      }
    }
  }

  /** Smooth 24-hour lighting cycle blending Dawn, Morning, Afternoon, Dusk & lantern-lit Night with active Season */
  private applyTimeAndSeasonLighting(hour: number): void {
    if (!this.scene || !this.sun || !this.hemi || !this.mats) return;
    const h = ((hour % 24) + 24) % 24;
    const sv = SEASON_VISUALS[this.kingdom.season];

    // daylight factor 0 = deep night, 1 = bright midday
    let dayF = 0;
    let goldenF = 0;
    if (h >= 5 && h < 8) {
      dayF = (h - 5) / 3;
      goldenF = Math.sin(dayF * Math.PI);
    } else if (h >= 8 && h < 17) {
      dayF = 1;
    } else if (h >= 17 && h < 20) {
      const t = (h - 17) / 3;
      dayF = 1 - t;
      goldenF = Math.sin(t * Math.PI);
    } else {
      dayF = 0;
    }

    const skyR = mixNum(0.05, sv.skyColor[0], dayF) + goldenF * 0.28;
    const skyG = mixNum(0.07, sv.skyColor[1], dayF) + goldenF * 0.14;
    const skyB = mixNum(0.14, sv.skyColor[2], dayF) + goldenF * 0.04;
    this.scene.clearColor = new Color4(
      Math.min(1, skyR),
      Math.min(1, skyG),
      Math.min(1, skyB),
      1,
    );

    // Update lightweight weather state tied to 10-minute day cycle & mutator/dev override
    const activeMut = this.threatPhase !== 'peace' ? WAVE_MUTATORS[this.activeMutatorId] : null;
    this.weather =
      this.weatherOverride ??
      activeMut?.forcedWeather ??
      computeScheduledWeather(this.kingdom.day, h, this.kingdom.season);
    const wMods = getActiveCombatWeatherModifiers(this.weather, this.kingdom.timePeriod);

    const fogR = mixNum(0.08, sv.fogColor[0], dayF) + goldenF * 0.24;
    const fogG = mixNum(0.1, sv.fogColor[1], dayF) + goldenF * 0.1;
    const fogB = mixNum(0.18, sv.fogColor[2], dayF);
    this.scene.fogColor = new Color3(Math.min(1, fogR), Math.min(1, fogG), Math.min(1, fogB));
    this.scene.fogDensity = mixNum(0.0024, sv.fogDensity, dayF) * wMods.fogMult;

    this.sun.diffuse = new Color3(
      mixNum(0.32, sv.sunColor[0], dayF) + goldenF * 0.22,
      mixNum(0.4, sv.sunColor[1], dayF) + goldenF * 0.04,
      mixNum(0.68, sv.sunColor[2], dayF) - goldenF * 0.14,
    );
    this.sun.intensity = mixNum(0.34, sv.sunIntensity, dayF) + goldenF * 0.18;

    const sunAngle = ((h - 6) / 12) * Math.PI;
    this.sun.direction = new Vector3(-Math.cos(sunAngle) * 0.72, -Math.max(0.28, Math.sin(sunAngle) * 0.85), 0.42);
    this.hemi.intensity = mixNum(0.34, 0.76, dayF);

    this.mats.ground.albedoColor = new Color3(
      mixNum(0.28, sv.groundTint[0] * 2.1, dayF),
      mixNum(0.32, sv.groundTint[1] * 2.1, dayF),
      mixNum(0.36, sv.groundTint[2] * 2.1, dayF),
    );

    // Night lamps & cozy cottage windows glow warmly at dusk/night!
    const nightF = 1 - dayF * 0.85;
    this.mats.lampGlass.emissiveColor = new Color3(
      mixNum(0.35, 1.0, nightF),
      mixNum(0.28, 0.74, nightF),
      mixNum(0.14, 0.28, nightF),
    );
    this.mats.windowGlow.emissiveColor = new Color3(
      mixNum(0.04, 0.92, nightF),
      mixNum(0.04, 0.62, nightF),
      mixNum(0.05, 0.22, nightF),
    );
    if (this.townGlowLight) {
      this.townGlowLight.intensity = mixNum(0.2, 1.35, nightF);
    }
    if (this.wallGlowLight) {
      this.wallGlowLight.intensity = mixNum(0.35, 1.3, nightF);
    }

    this.lastDayFactor = dayF;
    this.lastGoldenFactor = goldenF;
    this.lastSkyColor = new Color3(Math.min(1, skyR), Math.min(1, skyG), Math.min(1, skyB));
    this.lastSunDir = this.sun.direction.clone();
  }

  /** Shared exact terrain displacement formula used by valley-ground, trees & enemies */
  private sampleValleyTerrainY(vx: number, vz: number): number {
    const plateauDist = Math.max(Math.abs(vx) - 82, Math.abs(vz + 4) - 80, 0);
    const roadMask = Math.abs(vx) < 11 && vz > 20 && vz < 135 ? 0 : 1;
    const blend = Math.min(1, plateauDist / 46) * roadMask;
    if (blend > 0.001) {
      const ridge =
        Math.sin(vx * 0.042) * Math.cos(vz * 0.038) * 5.2 +
        Math.sin(vx * 0.095 + vz * 0.072) * 2.1 +
        Math.cos(vx * 0.023 - vz * 0.029) * 3.4;
      const rimLift = Math.pow(Math.min(1, plateauDist / 85), 1.65) * 14.5;
      const detail = (landscapeNoise(vx * 0.09, vz * 0.09, 53) - 0.5) * 1.4;
      return -0.06 + (ridge + rimLift + detail) * blend;
    }
    return -0.06;
  }

  private getFloorHeight(x: number, z: number): number {
    if (this.activeInterior) return 0;
    const checkRamp = (r: {minX: number; maxX: number; startZ: number; endZ: number}) => {
      if (x >= r.minX && x <= r.maxX && z >= r.startZ && z <= r.endZ) {
        const t = (z - r.startZ) / (r.endZ - r.startZ);
        return Math.max(0, Math.min(KINGDOM_LAYOUT.wallY, t * KINGDOM_LAYOUT.wallY));
      }
      return null;
    };
    const e = checkRamp(KINGDOM_LAYOUT.eastRamp);
    if (e !== null) return e;
    const w = checkRamp(KINGDOM_LAYOUT.westRamp);
    if (w !== null) return w;

    if (
      z >= KINGDOM_LAYOUT.wallWalkMinZ - 0.35 &&
      z <= KINGDOM_LAYOUT.wallWalkMaxZ + 1.8 &&
      Math.abs(x) <= KINGDOM_LAYOUT.wallWalkMaxX + 2.5
    ) {
      return KINGDOM_LAYOUT.wallY;
    }

    const tierSpec = getCastleTierSpec(this.activeTier);
    if (Math.abs(x) <= tierSpec.boundsHalfW + 3.0 && z >= tierSpec.boundsMinZ - 3.0 && z <= 35.5) {
      return 0;
    }
    return this.sampleValleyTerrainY(x, z);
  }

  private canStandAt(x: number, z: number): boolean {
    if (this.activeInterior) {
      const s = INTERIOR_SPECS[this.activeInterior];
      const lx = x - s.centerX;
      const lz = z - s.centerZ;
      if (Math.abs(lx) > s.halfW - 0.55) return false;
      if (Math.abs(lz) > s.halfD - 0.35) return false;
      return isPointClearOfColliders(lx, lz, 0.42, INTERIOR_COLLIDERS[this.activeInterior], this.activeTier, 'interior');
    }

    const tierSpec = getCastleTierSpec(this.activeTier);
    if (Math.abs(x) > tierSpec.boundsHalfW) return false;
    if (z < tierSpec.boundsMinZ || z > KINGDOM_LAYOUT.innerMaxZ) return false;
    return isPointClearOfColliders(x, z, 0.46, TOWN_SOLID_COLLIDERS, this.activeTier, 'town');
  }

  private getNearbyDoorBuilding(): InteriorId | null {
    if (this.activeInterior || this.threatPhase === 'combat') return null;
    let best: InteriorId | null = null;
    let bestDist = Infinity;
    for (const id of INTERIOR_ORDER) {
      if (id === 'market') continue;
      const s = INTERIOR_SPECS[id];
      const d = Math.hypot(this.guardPos.x - s.doorX, this.guardPos.z - s.doorZ);
      if (d <= 3.6 && d < bestDist) {
        bestDist = d;
        best = id;
      }
    }
    return best;
  }

  private isNearExitDoor(): boolean {
    if (!this.activeInterior || this.threatPhase === 'combat') return false;
    const s = INTERIOR_SPECS[this.activeInterior];
    const lx = this.guardPos.x - s.centerX;
    const lz = this.guardPos.z - s.centerZ;
    return Math.hypot(lx - s.exitDoorLocalX, lz - s.exitDoorLocalZ) <= 2.7;
  }

  private isNearOutdoorMarketStall(): boolean {
    // Primary blue-canopy market stall front (KINGDOM_LAYOUT.marketDoor)
    if (
      Math.hypot(
        this.guardPos.x - KINGDOM_LAYOUT.marketDoor.x,
        this.guardPos.z - KINGDOM_LAYOUT.marketDoor.z,
      ) <= 3.6
    ) {
      return true;
    }
    // Primary east gold-canopy market stall front
    if (Math.hypot(this.guardPos.x - 10.5, this.guardPos.z - 1.4) <= 3.3) {
      return true;
    }
    // Active Tier 2+ expansion stalls from GROWTH_BUILDINGS
    for (let i = 0; i < GROWTH_BUILDINGS.length; i += 1) {
      const b = GROWTH_BUILDINGS[i];
      if (b.kind !== 'stall' || b.minTier > this.activeTier) continue;
      const frontZ = b.z + b.d / 2 + 1.0;
      if (Math.hypot(this.guardPos.x - b.x, this.guardPos.z - frontZ) <= 3.2) {
        return true;
      }
    }
    return false;
  }

  private getNearbyLandmark(): ActiveLandmark {
    if (this.threatPhase === 'combat' || this.threatPhase === 'victory') return 'none';
    if (this.activeInterior) {
      const s = INTERIOR_SPECS[this.activeInterior];
      const lx = this.guardPos.x - s.centerX;
      const lz = this.guardPos.z - s.centerZ;
      if (Math.hypot(lx - s.interactLocalX, lz - s.interactLocalZ) <= 3.2) {
        return s.interactLandmark;
      }
      return 'none';
    }
    if (this.isNearOutdoorMarketStall()) {
      return 'market';
    }
    if (
      Math.hypot(
        this.guardPos.x - KINGDOM_LAYOUT.noticeboardSpot.x,
        this.guardPos.z - KINGDOM_LAYOUT.noticeboardSpot.z,
      ) <= 3.4
    ) {
      return 'noticeboard';
    }
    for (let i = 0; i < this.guards.length; i += 1) {
      const g = this.guards[i];
      if (
        Math.abs(g.root.position.y - this.guardPos.y) < 1.8 &&
        Math.hypot(this.guardPos.x - g.root.position.x, this.guardPos.z - g.root.position.z) <= 3.2
      ) {
        return 'guard';
      }
    }
    return 'none';
  }

  private applyLockedCameraMode(phase: ThreatPhase): void {
    if (!this.camera || !this.guardRoot || !this.fpvRoot) return;
    this.camera.detachControl();
    this.camLookDragging = false;
    this.camLookOffsetYaw = 0;
    this.camLookOffsetPitch = 0;

    if (phase === 'combat') {
      this.guardRoot.setEnabled(false);
      this.fpvRoot.setEnabled(true);
      this.fpvYaw = 0; // Looking straight out (+Z) down the valley approach road
      this.fpvPitch = -0.06;
      this.waypointArrow?.setEnabled(false);
      this.waypointBeacon?.setEnabled(false);
    } else {
      this.guardRoot.setEnabled(true);
      this.fpvRoot.setEnabled(false);
      this.camera.radius = TPV_DEFAULT_RADIUS;
      this.camera.beta = TPV_DEFAULT_BETA;
      this.camera.alpha = -this.guardYaw - Math.PI / 2;
      const pivot = new Vector3(this.guardPos.x, this.guardPos.y + TPV_TARGET_Y, this.guardPos.z);
      // Pass cloneAlphaBetaRadius=true so ArcRotateCamera does NOT pin position and overwrite alpha/beta/radius!
      this.camera.setTarget(pivot, false, true, true);
      this.camera.getViewMatrix(true);
    }
    this.emitHud();
  }

  private buildWaypointGuides(scene: Scene): void {
    const goldMat = new StandardMaterial('mat-waypoint-gold', scene);
    goldMat.diffuseColor = new Color3(1.0, 0.82, 0.32);
    goldMat.emissiveColor = new Color3(0.95, 0.72, 0.22);
    goldMat.specularColor = new Color3(1, 0.94, 0.7);
    goldMat.freeze();

    const beamMat = new StandardMaterial('mat-waypoint-beam', scene);
    beamMat.diffuseColor = new Color3(1.0, 0.85, 0.42);
    beamMat.emissiveColor = new Color3(0.98, 0.78, 0.28);
    beamMat.alpha = 0.45;
    beamMat.disableLighting = true;
    beamMat.freeze();

    // Floating 3D gold directional arrow hovering right in front of the guard
    const arrow = new TransformNode('waypoint-arrow', scene);
    const shaft = MeshBuilder.CreateBox('wp-shaft', {width: 0.2, height: 0.08, depth: 0.62}, scene);
    shaft.position.set(0, 0, -0.14);
    shaft.material = goldMat;
    shaft.parent = arrow;
    this.glowMeshes.add(shaft);

    const head = MeshBuilder.CreateCylinder(
      'wp-head',
      {diameterTop: 0, diameterBottom: 0.58, height: 0.58, tessellation: 4},
      scene,
    );
    head.rotation.x = Math.PI / 2;
    head.rotation.y = Math.PI / 4;
    head.position.set(0, 0, 0.42);
    head.material = goldMat;
    head.parent = arrow;
    this.glowMeshes.add(head);

    arrow.setEnabled(false);
    this.waypointArrow = arrow;

    // Destination beacon ring & bobbing diamond on the target landmark
    const beacon = new TransformNode('waypoint-beacon', scene);
    const ring = MeshBuilder.CreateTorus(
      'wp-ring',
      {diameter: 3.1, thickness: 0.14, tessellation: 24},
      scene,
    );
    ring.position.y = 0.18;
    ring.material = beamMat;
    ring.parent = beacon;
    this.glowMeshes.add(ring);
    this.waypointRing = ring;

    const diamond = MeshBuilder.CreatePolyhedron('wp-diamond', {type: 1, size: 0.44}, scene);
    diamond.position.y = 3.2;
    diamond.material = goldMat;
    diamond.parent = beacon;
    this.glowMeshes.add(diamond);
    this.waypointDiamond = diamond;

    beacon.setEnabled(false);
    this.waypointBeacon = beacon;
  }

  private updateWaypointGuides(dt: number): void {
    const arrow = this.waypointArrow;
    const beacon = this.waypointBeacon;
    if (!arrow || !beacon) return;

    if (
      !this.activeWaypoint ||
      this.activeInterior !== null ||
      this.introPhase !== 'gameplay' ||
      this.threatPhase === 'combat'
    ) {
      arrow.setEnabled(false);
      beacon.setEnabled(false);
      return;
    }

    const loc = MAP_LOCATIONS.find((l) => l.id === this.activeWaypoint);
    if (!loc) {
      arrow.setEnabled(false);
      beacon.setEnabled(false);
      return;
    }

    const dx = loc.x - this.guardPos.x;
    const dz = loc.z - this.guardPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 3.4) {
      this.activeWaypoint = null;
      arrow.setEnabled(false);
      beacon.setEnabled(false);
      playCoinReward();
      this.setBanner(`Arrived at ${loc.name}`);
      this.emitHud();
      return;
    }

    const dirX = dx / dist;
    const dirZ = dz / dist;
    const bob = Math.sin(this.elapsed * 4.5) * 0.08;

    arrow.setEnabled(true);
    arrow.position.set(
      this.guardPos.x + dirX * 1.95,
      this.guardPos.y + 1.18 + bob,
      this.guardPos.z + dirZ * 1.95,
    );
    arrow.rotation.y = Math.atan2(dirX, dirZ);

    beacon.setEnabled(true);
    beacon.position.set(loc.x, this.getFloorHeight(loc.x, loc.z), loc.z);
    if (this.waypointRing) {
      const pulse = 1 + Math.sin(this.elapsed * 3.8) * 0.08;
      this.waypointRing.scaling.set(pulse, 1, pulse);
    }
    if (this.waypointDiamond) {
      this.waypointDiamond.position.y = 3.25 + Math.sin(this.elapsed * 3.2) * 0.25;
      this.waypointDiamond.rotation.y += dt * 1.8;
    }
  }

  private beginIntroTransition(): void {
    if (this.introPhase !== 'intro' || !this.camera) return;
    this.lerpFromAlpha = this.camera.alpha;
    this.lerpFromBeta = this.camera.beta;
    this.lerpFromRadius = this.camera.radius;
    this.lerpFromTarget = this.camera.getTarget().clone();
    this.introTransitionElapsed = 0;
    this.introPhase = 'transition';
    this.emitHud();
  }

  private handleKingdomTick(tick: KingdomTickResult): void {
    if (tick.tierExpanded !== null && tick.tierExpanded !== this.activeTier) {
      this.activeTier = tick.tierExpanded;
      this.applyTierVisibility(this.activeTier, true);
      this.syncAlliedGuards();
      this.syncCitizens();
    } else if (tick.newDay) {
      this.syncCitizens();
    }
    if (this.festivalGroup) {
      this.festivalGroup.setEnabled(Boolean(this.kingdom.getActiveFestivalName()));
    }
    if (tick.eventMessage) {
      this.setBanner(tick.eventMessage);
    }
    if (tick.triggerThreat !== 'none' && this.threatPhase === 'peace') {
      this.triggerThreatWarning(tick.triggerThreat, tick.triggerRivalId);
    }
  }

  private triggerThreatWarning(threat: ThreatType, rivalId: RivalKingdomId | null = null): void {
    if (threat === 'none' || this.threatPhase !== 'peace') return;
    this.threatPhase = 'warning';
    this.pendingThreatType = threat;
    this.threatType = threat;
    if (threat === 'invasion' && rivalId) {
      this.kingdom.data.activeRivalId = rivalId;
    }
    this.openLandmark = 'none';
    this.inventoryOpen = false;
    this.releaseDialogueNpc();
    this.activeMutatorId =
      this.mutatorOverride ??
      pickWaveMutator(this.kingdom.data.waveNumber + 1, this.kingdom.day, this.kingdom.year);
    const mutSpec = WAVE_MUTATORS[this.activeMutatorId];
    this.syncWeaponMesh();
    playWaveHorn();
    this.emitAmbientBark(threat === 'invasion' ? 'invasion' : 'warning', true);
    const rivalName =
      threat === 'invasion' && this.kingdom.data.activeRivalId
        ? RIVAL_KINGDOMS[this.kingdom.data.activeRivalId].name
        : 'Rival army';
    const mutTag = this.activeMutatorId !== 'none' ? ` · [${mutSpec.name}]` : '';
    this.setBanner(
      threat === 'invasion'
        ? `Warning: ${rivalName} marching on the south gate${mutTag}!`
        : `Warning: Monsters approaching the south gate${mutTag}! Report to your post.`,
    );
    this.emitHud();
  }

  goToPost(): void {
    if (this.threatPhase !== 'warning' || this.sleeping || this.gameOver) return;
    const threat = this.pendingThreatType === 'none' ? 'monsters' : this.pendingThreatType;
    this.pendingThreatType = 'none';
    this.openLandmark = 'none';
    this.spawnThreat(threat);
  }

  private pickWeightedArchetype(isWar: boolean): EnemyArchetypeId {
    const mutMults = WAVE_MUTATORS[this.activeMutatorId].weightMults;
    let totalWeight = 0;
    for (let i = 0; i < ENEMY_ARCHETYPE_ORDER.length; i += 1) {
      const id = ENEMY_ARCHETYPE_ORDER[i];
      const spec = ENEMY_ARCHETYPES[id];
      const baseW = isWar ? spec.invasionSpawnWeight : spec.monsterSpawnWeight;
      totalWeight += baseW * (mutMults[id] ?? 1);
    }
    if (totalWeight <= 0) return isWar ? 'rival_soldier' : 'kroco';
    let roll = Math.random() * totalWeight;
    for (let i = 0; i < ENEMY_ARCHETYPE_ORDER.length; i += 1) {
      const id = ENEMY_ARCHETYPE_ORDER[i];
      const spec = ENEMY_ARCHETYPES[id];
      const baseW = isWar ? spec.invasionSpawnWeight : spec.monsterSpawnWeight;
      const w = baseW * (mutMults[id] ?? 1);
      if (w <= 0) continue;
      roll -= w;
      if (roll <= 0) return id;
    }
    return isWar ? 'rival_soldier' : 'kroco';
  }

  private spawnThreat(threat: ThreatType): void {
    if (threat === 'none') return;
    const waveNum = this.kingdom.markThreatStarted();
    this.threatPhase = 'combat';
    this.threatType = threat;
    this.victorySummary = null;
    this.syncWeaponMesh();
    this.pendingSpawns = [];
    this.waveElapsedSec = 0;
    this.waveBossBonusEarned = 0;
    this.maxAmmo = getMaxAmmo(this.kingdom.data.quiverLevel ?? 1);
    this.ammo = this.maxAmmo;
    this.reloadTimer = 0;

    const isWar = threat === 'invasion';
    const isHeavy = Math.random() < 0.45;
    const hasBoss = isWar || isHeavy || waveNum >= 3;
    const mutSpec = WAVE_MUTATORS[this.activeMutatorId];
    const baseCount = isWar
      ? (isHeavy ? 18 : 14) + Math.floor(waveNum * 1.4) + Math.floor(Math.random() * 4)
      : isHeavy
        ? 13 + Math.floor(waveNum * 1.6) + Math.floor(Math.random() * 4)
        : 9 + Math.floor(waveNum * 0.9) + Math.floor(Math.random() * 3);
    const count = Math.max(6, Math.round(baseCount * mutSpec.countMult));

    const delayMin = isHeavy ? 0.9 : 0.8;
    const delaySpan = isHeavy ? 1.15 : 0.85;

    // Guaranteed multi-archetype core roster so every wave showcases distinct silhouettes & lanes
    const guaranteed: EnemyArchetypeId[] = isWar
      ? ['rival_soldier', 'kroco', 'climber', 'ranged', 'flier', 'rival_knight', 'hulker']
      : ['kroco', 'kroco', 'climber', 'ranged', 'flier', 'brute'];
    const queue: EnemyArchetypeId[] = [];
    for (let i = 0; i < guaranteed.length && queue.length < Math.max(1, count - 1); i += 1) {
      queue.push(guaranteed[i]);
    }
    while (queue.length < count - 1) {
      queue.push(this.pickWeightedArchetype(isWar));
    }
    // Fisher-Yates shuffle on non-boss slots for organic wave pacing
    for (let i = queue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = queue[i];
      queue[i] = queue[j];
      queue[j] = tmp;
    }
    // Finale slot: Boss on heavy/invasion/wave 3+ waves, otherwise Hulker!
    queue.push(hasBoss ? 'boss' : 'hulker');

    let estimatedTotal = 16;
    for (let i = 0; i < queue.length; i += 1) {
      const kind = queue[i];
      // Swarm Krocos trickle in briskly; bosses arrive with a dramatic beat
      const baseD = delayMin + Math.random() * delaySpan;
      const d = Number((kind === 'kroco' ? baseD * 0.65 : kind === 'boss' ? baseD + 0.8 : baseD).toFixed(2));
      estimatedTotal += d;
      this.pendingSpawns.push({kind, delay: d});
    }
    this.waveTotalEnemies = queue.length;
    this.waveDurationSec = Math.round(
      Math.max(isWar ? 78 : isHeavy ? 72 : 46, estimatedTotal + (hasBoss ? 32 : 20)),
    );
    this.spawnTimer = 0.45;

    // Exit any interior cleanly before rallying to the south wall battlements
    if (this.activeInterior) {
      this.interiors?.rooms.get(this.activeInterior)?.setEnabled(false);
      this.activeInterior = null;
      this.interiorLight?.setEnabled(false);
      this.showcase?.setActiveInterior(false);
    }

    // Station player firmly on the south battlements in locked stationary FPV
    this.guardPos.set(0, KINGDOM_LAYOUT.wallY, 32.2);
    this.guardYaw = 0;
    this.applyLockedCameraMode('combat');
    // Rally allied guards directly to clear battlement bays so none float across town
    for (let i = 0; i < this.guards.length; i += 1) {
      const g = this.guards[i];
      g.root.position.set(g.wallX, KINGDOM_LAYOUT.wallY, 32.0);
    }

    playWaveHorn();
    const rivalName =
      isWar && this.kingdom.data.activeRivalId
        ? RIVAL_KINGDOMS[this.kingdom.data.activeRivalId].name
        : 'Rival Kingdom';
    this.setBanner(
      isWar
        ? `${rivalName} Invasion — hold the south gate!`
        : hasBoss
          ? `Wave ${waveNum} — Dread Warlord & ${queue.length - 1} raiders incoming!`
          : `Wave ${waveNum} — ${queue.length} hostiles incoming!`,
    );
    this.emitHud();
  }

  private spawnEnemy(kind: EnemyArchetypeId): void {
    if (!this.scene || !this.mats) return;
    const spec = ENEMY_ARCHETYPES[kind];
    const isWar = kind === 'rival_soldier' || kind === 'rival_knight';
    const activeRid = isWar ? this.kingdom.data.activeRivalId ?? 'ironvale' : null;
    const waveNum = this.kingdom.data.waveNumber;
    const waveScale = 1 + (waveNum - 1) * 0.2;
    const root = new TransformNode(`enemy-${this.nextEnemyId}`, this.scene);

    // Pick archetype-specific spawn lane & target X (fliers wide high flanks; climbers outside gatehouse piers!)
    const laneSide = Math.random() < 0.5 ? -1 : 1;
    let sx = (Math.random() - 0.5) * 20;
    let sz = 78 + Math.random() * 14;
    let targetX = (Math.random() - 0.5) * 4.4;
    let stopZ = spec.stopZMin !== undefined && spec.stopZMax !== undefined
      ? spec.stopZMin + Math.random() * (spec.stopZMax - spec.stopZMin)
      : KINGDOM_LAYOUT.gateZ + 0.8;
    const flightAlt = spec.isAerial
      ? (spec.flightAltitude ?? 8.2) + (Math.random() - 0.5) * 2.2
      : 0;

    if (spec.isAerial) {
      sx = laneSide * (12 + Math.random() * 10);
      targetX = laneSide * (9 + Math.random() * 11);
      sz = 82 + Math.random() * 10;
    } else if (spec.isClimber) {
      targetX = laneSide * (7.2 + Math.random() * 13.5);
      sx = targetX + (Math.random() - 0.5) * 6.0;
      sz = 76 + Math.random() * 10;
      stopZ = 36.15;
    } else if (kind === 'ranged') {
      sx = laneSide * (5 + Math.random() * 10);
      targetX = sx * 0.85;
    } else if (kind === 'kroco') {
      sx = (Math.random() - 0.5) * 14;
      targetX = (Math.random() - 0.5) * 4.2;
    } else if (kind === 'boss') {
      sx = (Math.random() - 0.5) * 4;
      targetX = 0;
      sz = 88;
    }

    const spawnY = spec.isAerial ? flightAlt : this.getFloorHeight(sx, sz);
    root.position.set(sx, spawnY, sz);

    const mutSpec = WAVE_MUTATORS[this.activeMutatorId];
    const wMods = getActiveCombatWeatherModifiers(this.weather, this.kingdom.timePeriod);
    if (kind === 'ranged' && spec.stopZMin !== undefined && spec.stopZMax !== undefined) {
      // Mist & night shorten ranged acquisition range so marksmen advance closer to fire
      const gateDistMin = Math.max(8, (spec.stopZMin - KINGDOM_LAYOUT.gateZ) * wMods.rangedRangeMult);
      const gateDistMax = Math.max(gateDistMin + 2, (spec.stopZMax - KINGDOM_LAYOUT.gateZ) * wMods.rangedRangeMult);
      stopZ = KINGDOM_LAYOUT.gateZ + gateDistMin + Math.random() * (gateDistMax - gateDistMin);
    } else if (spec.isAerial && spec.stopZMin !== undefined && spec.stopZMax !== undefined) {
      const gateDistMin = Math.max(6, (spec.stopZMin - KINGDOM_LAYOUT.gateZ) * wMods.flierSpotMult);
      const gateDistMax = Math.max(gateDistMin + 2, (spec.stopZMax - KINGDOM_LAYOUT.gateZ) * wMods.flierSpotMult);
      stopZ = KINGDOM_LAYOUT.gateZ + gateDistMin + Math.random() * (gateDistMax - gateDistMin);
    }
    const maxHp = Math.round(
      spec.baseHp *
        (activeRid === 'ironvale' && kind === 'rival_knight' ? 1.15 : 1.0) *
        waveScale *
        mutSpec.hpMult,
    );
    const speed =
      (activeRid === 'frostpeak' ? spec.baseSpeed * 1.15 : spec.baseSpeed) * mutSpec.speedMult;
    const gold = Math.max(1, Math.round(getEnemyGoldReward(kind, waveNum) * mutSpec.goldBonusMult));
    const baseMat =
      activeRid && this.rivalBodyMats[activeRid]
        ? this.rivalBodyMats[activeRid]!
        : isWar
          ? this.mats.rivalBody
          : this.mats.enemyBody;
    const bannerMat =
      activeRid && this.rivalBannerMats[activeRid]
        ? this.rivalBannerMats[activeRid]!
        : kind === 'boss'
          ? this.mats.flame
          : this.mats.rivalBanner;

    const rigVariant = isWar ? 'standard' : kind;
    const hasTool: 'hammer' | 'bow' | 'blade' | 'none' =
      kind === 'ranged'
        ? 'bow'
        : kind === 'hulker' || kind === 'brute'
          ? 'hammer'
          : isWar || kind === 'boss'
            ? 'blade'
            : 'none';

    const rig = createCharacterRig({
      name: `enemy-rig-${this.nextEnemyId}`,
      scene: this.scene,
      mats: this.mats,
      archetype: isWar ? 'enemy_rival' : 'enemy',
      variant: rigVariant,
      parent: root,
      scale: spec.scale,
      tunicMat: baseMat,
      bannerMat,
      hasTool,
      phase: Math.random() * Math.PI * 2,
    });
    rig.glowMeshes.forEach((m) => this.glowMeshes.add(m));
    if (kind === 'hulker' || kind === 'rival_knight' || kind === 'boss') {
      rig.shadowMeshes.forEach((m) => this.shadowGen?.addShadowCaster(m));
    }

    const hpBg = MeshBuilder.CreateBox(
      `hpbg-${this.nextEnemyId}`,
      {width: (kind === 'boss' ? 1.45 : 1.12) * spec.scale, height: kind === 'boss' ? 0.17 : 0.13, depth: 0.05},
      this.scene,
    );
    hpBg.position.y = (kind === 'boss' ? 2.38 : 2.08) * spec.scale;
    const bgMat = new StandardMaterial(`hpbgmat-${this.nextEnemyId}`, this.scene);
    bgMat.diffuseColor = new Color3(0.08, 0.08, 0.08);
    bgMat.disableLighting = true;
    bgMat.freeze();
    hpBg.material = bgMat;
    hpBg.parent = root;

    const hpFill = MeshBuilder.CreateBox(
      `hpfill-${this.nextEnemyId}`,
      {width: (kind === 'boss' ? 1.38 : 1.05) * spec.scale, height: kind === 'boss' ? 0.13 : 0.09, depth: 0.07},
      this.scene,
    );
    hpFill.position.y = hpBg.position.y;
    const fillMat = new StandardMaterial(`hpfillmat-${this.nextEnemyId}`, this.scene);
    fillMat.emissiveColor = kind === 'boss'
      ? new Color3(1.0, 0.2, 0.16)
      : kind === 'flier'
        ? new Color3(0.76, 0.48, 1.0)
        : kind === 'climber'
          ? new Color3(0.45, 0.92, 0.56)
          : kind === 'ranged'
            ? new Color3(0.36, 0.82, 1.0)
            : isWar
              ? new Color3(0.95, 0.32, 0.28)
              : new Color3(0.96, 0.58, 0.18);
    fillMat.disableLighting = true;
    fillMat.freeze();
    hpFill.material = fillMat;
    hpFill.parent = root;

    const weakSpec = HEAVY_WEAKPOINT_CONFIG[kind];
    let staggerBg: Mesh | null = null;
    let staggerFill: Mesh | null = null;
    if (weakSpec) {
      staggerBg = MeshBuilder.CreateBox(
        `stbg-${this.nextEnemyId}`,
        {width: (kind === 'boss' ? 1.4 : 1.08) * spec.scale, height: 0.08, depth: 0.05},
        this.scene,
      );
      staggerBg.position.y = hpBg.position.y - 0.16;
      staggerBg.material = bgMat;
      staggerBg.parent = root;

      staggerFill = MeshBuilder.CreateBox(
        `stfill-${this.nextEnemyId}`,
        {width: (kind === 'boss' ? 1.34 : 1.02) * spec.scale, height: 0.06, depth: 0.07},
        this.scene,
      );
      staggerFill.position.y = staggerBg.position.y;
      const stMat = new StandardMaterial(`stmat-${this.nextEnemyId}`, this.scene);
      stMat.emissiveColor = new Color3(0.95, 0.78, 0.25);
      stMat.disableLighting = true;
      stMat.freeze();
      staggerFill.material = stMat;
      staggerFill.scaling.x = 0.01;
      staggerFill.parent = root;
    }

    const effTelegraphSec = spec.isAerial
      ? spec.telegraphSec + wMods.flierTelegraphAddSec
      : spec.telegraphSec;

    this.enemies.push({
      id: this.nextEnemyId++,
      root,
      rig,
      hpBarBg: hpBg,
      hpBarFill: hpFill,
      staggerBarBg: staggerBg,
      staggerBarFill: staggerFill,
      kind,
      behavior: 'approaching',
      hp: maxHp,
      maxHp,
      speed,
      damage: spec.damage,
      gold,
      scale: spec.scale,
      staggerResist: spec.staggerResist,
      staggerGauge: 0,
      staggerThreshold: weakSpec?.staggerThreshold ?? 0,
      staggerTimer: 0,
      staggerImmunityTimer: 0,
      oilBurnTimer: 0,
      oilSlowTimer: 0,
      oilTickAccum: 0,
      telegraphSec: effTelegraphSec,
      telegraphTimer: 0,
      pendingAttack: 'none',
      attackCooldown: 0.55,
      rangedCooldown: kind === 'ranged' || spec.isAerial ? 1.2 + Math.random() * 0.9 : 2.8 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      radius: spec.radiusFactor * spec.scale,
      targetX,
      stopZ,
      flightAlt,
      isAerial: Boolean(spec.isAerial),
      isClimber: Boolean(spec.isClimber),
      isBoss: Boolean(spec.isBoss),
      climbProgress: 0,
      wallReached: false,
      slideSign: laneSide,
    });
  }

  private spawnProjectile(
    origin: Vector3,
    direction: Vector3,
    weaponId: WeaponId,
    fromAlly: boolean,
    damageOverride?: number,
    speedOverride?: number,
  ): void {
    if (!this.scene) return;
    const spec = WEAPONS[weaponId];
    const level = fromAlly ? Math.max(1, this.kingdom.data.castleTier - 1) : this.kingdom.data.weaponLevels[weaponId];
    const damage =
      damageOverride ??
      (fromAlly ? 15 + this.kingdom.data.castleTier * 5 : getWeaponDamage(weaponId, level));

    const mesh = this.projectilePool.pop();
    if (!mesh) return;

    const key = fromAlly ? 'ally' : weaponId;
    let mat = this.arrowMatCache[key];
    if (!mat) {
      mat = new StandardMaterial(`pmat-${key}`, this.scene);
      mat.emissiveColor = fromAlly
        ? new Color3(0.96, 0.88, 0.56)
        : new Color3(spec.boltColor[0], spec.boltColor[1], spec.boltColor[2]);
      mat.disableLighting = true;
      mat.freeze();
      this.arrowMatCache[key] = mat;
    }
    mesh.material = mat;
    mesh.position.copyFrom(origin);
    mesh.setEnabled(true);

    const velocity = direction.normalize().scale(speedOverride ?? (fromAlly ? 52 : spec.projectileSpeed));
    mesh.lookAt(origin.add(velocity));
    mesh.rotate(Vector3.Right(), Math.PI / 2);

    this.projectiles.push({
      mesh,
      velocity,
      gravityScale: fromAlly ? 0.25 : spec.gravityScale,
      damage,
      fromAlly,
      life: 3.4,
    });
  }

  private spawnBurst(pos: Vector3, color: Color3, count = 7): void {
    if (!this.scene) return;
    const key = `${Math.round(color.r * 10)}-${Math.round(color.g * 10)}-${Math.round(color.b * 10)}`;
    let mat = this.sparkMatCache[key];
    if (!mat) {
      mat = new StandardMaterial(`spmat-${key}`, this.scene);
      mat.emissiveColor = color;
      mat.disableLighting = true;
      mat.freeze();
      this.sparkMatCache[key] = mat;
    }

    for (let i = 0; i < count; i += 1) {
      const m = this.sparkPool.pop();
      if (!m) break;
      m.material = mat;
      m.position.copyFrom(pos);
      m.scaling.setAll(1);
      m.setEnabled(true);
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

  private spawnCoinDrop(pos: Vector3): void {
    const coin = this.coinPool.pop();
    if (!coin) return;
    coin.position.copyFrom(pos);
    coin.setEnabled(true);
    this.coins.push({
      mesh: coin,
      velocity: new Vector3((Math.random() - 0.5) * 3, 5.2, (Math.random() - 0.5) * 3),
      life: 1.0,
    });
  }

  private update(dt: number): void {
    this.elapsed += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerMessage = null;
    }

    // Vertex-animated fluttering castle banners!
    for (let bIdx = 0; bIdx < this.banners.length; bIdx += 1) {
      const b = this.banners[bIdx];
      const base = b.basePositions;
      if (base.length === 0 || !b.mesh.isEnabled()) continue;
      const arr = new Float32Array(base);
      for (let i = 0; i < arr.length; i += 3) {
        const yOff = 1.0 - base[i + 2]; // top pinned along z=-1 in rotated plane
        const sway = Math.max(0, yOff) * 0.16;
        arr[i + 1] =
          base[i + 1] +
          Math.sin(this.elapsed * 4.2 + base[i] * 2.1 + b.phase) * sway +
          Math.sin(this.elapsed * 2.4 + b.phase) * sway * 0.4;
      }
      b.mesh.updateVerticesData(VertexBuffer.PositionKind, arr);
    }

    const wModsFlame = getActiveCombatWeatherModifiers(this.weather, this.kingdom.timePeriod);
    const fSpd = 8.5 * wModsFlame.brazierFlickerSpeedMult;
    const fScale = wModsFlame.brazierScaleMult;
    for (let i = 0; i < this.flames.length; i += 1) {
      const f = this.flames[i];
      const s = (0.88 + Math.sin(this.elapsed * fSpd + f.phase) * 0.14) * fScale;
      f.mesh.scaling.set(s, (0.9 + Math.sin(this.elapsed * (fSpd * 1.32) + f.phase) * 0.18) * fScale, s);
    }
    this.updateRainVisuals(dt);
    this.updateDustMotes(dt);
    if (this.showcase && this.camera) {
      this.showcase.update(
        this.elapsed,
        this.lastSunDir,
        this.lastDayFactor,
        this.lastGoldenFactor,
        this.lastSkyColor,
        this.camera.globalPosition,
      );
    }

    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);

    // Handle player death respawn inside Guard House (+1 day, gold penalty, wounded HP)
    if (this.respawning) {
      this.respawnTimer += dt;
      if (!this.respawnExecuted && this.respawnTimer >= 0.75) {
        this.respawnExecuted = true;
        this.clearAllCombatEntities();
        const {lostGold, tick} = this.kingdom.handlePlayerDeathRespawn();
        this.respawnLostGold = lostGold;
        this.guardHp = 35;
        this.threatPhase = 'peace';
        this.threatType = 'none';
        this.pendingThreatType = 'none';
        this.waveElapsedSec = 0;
        this.waveDurationSec = 0;
        this.waveTotalEnemies = 0;
        this.openLandmark = 'none';
        this.inventoryOpen = false;
        this.syncWeaponMesh();
        this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
        this.handleKingdomTick(tick);
        this.placePlayerInsideInterior('home', true);
        this.applyLockedCameraMode('peace');
      }
      if (this.respawnTimer >= 2.2) {
        this.respawning = false;
        this.respawnTimer = 0;
        this.respawnExecuted = false;
        this.setBanner(
          `Woke up in Guard House · Day +1 · -${this.respawnLostGold}g. Visit the Hospital to heal.`,
        );
        this.emitHud();
      }
      return;
    }

    // Handle sleep fade sequence cleanly (supports Sleep & Save OR Sleep without saving!)
    if (this.sleeping) {
      this.sleepTimer += dt;
      if (!this.sleepExecuted && this.sleepTimer >= 0.45 && this.sleepPendingMode) {
        this.sleepExecuted = true;
        const tick = this.kingdom.sleepDays(this.sleepPendingMode, this.sleepSaveAfter);
        if (this.sleepHealAmount > 0) {
          this.guardHp = Math.min(this.guardMaxHp, this.guardHp + this.sleepHealAmount);
          this.kingdom.data.playerHp = Math.round(this.guardHp);
          if (this.sleepSaveAfter) this.kingdom.save();
        }
        this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
        this.handleKingdomTick(tick);
      }
      if (this.sleepTimer >= 1.1) {
        this.sleeping = false;
        this.sleepTimer = 0;
        this.sleepPendingMode = null;
        this.sleepHealAmount = 0;
        this.sleepLabel = null;
        this.emitHud();
      }
      return;
    }

    // Real-time automatic dawn intro (NO Start Watch button!)
    if (this.introPhase === 'intro' && this.camera) {
      this.introElapsed += dt;
      this.introOrbitAngle += dt * 0.14;
      this.camera.alpha = this.introOrbitAngle;
      this.camera.beta = 1.14 + Math.sin(this.elapsed * 0.25) * 0.05;
      this.camera.radius = 58 + Math.sin(this.elapsed * 0.2) * 2.5;
      this.camera.setTarget(new Vector3(0, 4.5, 2.0), false, true, true);
      this.camera.getViewMatrix(true);
      if (this.introElapsed >= INTRO_HOLD_DURATION) {
        this.beginIntroTransition();
      }
      return;
    }

    // Smooth 1.5s lerp right behind the guard into locked close Third-Person View
    if (this.introPhase === 'transition' && this.camera) {
      this.introTransitionElapsed += dt;
      const rawT = Math.min(1, this.introTransitionElapsed / INTRO_LERP_DURATION);
      const t = easeInOutCubic(rawT);
      const targetEnd = new Vector3(
        this.guardPos.x,
        this.guardPos.y + TPV_TARGET_Y,
        this.guardPos.z,
      );

      this.camera.alpha = lerpAngle(this.lerpFromAlpha, TPV_START_ALPHA, t);
      this.camera.beta = mixNum(this.lerpFromBeta, TPV_DEFAULT_BETA, t);
      this.camera.radius = mixNum(this.lerpFromRadius, TPV_DEFAULT_RADIUS, t);
      this.camera.setTarget(Vector3.Lerp(this.lerpFromTarget, targetEnd, t), false, true, true);
      this.camera.getViewMatrix(true);

      if (rawT >= 1) {
        this.camera.detachControl();
        this.introPhase = 'gameplay';
        this.setBanner(
          `Year ${this.kingdom.year} · ${this.kingdom.season} Day ${this.kingdom.dayOfMonth} — explore Myrenthia`,
        );
        this.emitHud();
      }
      return;
    }

    if (this.gameOver) return;

    // 1. Real-time kingdom clock (1 in-game day = 10 real-world minutes / 600s)
    const tick = this.kingdom.advance(dt, this.threatPhase !== 'peace');
    this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
    this.handleKingdomTick(tick);
    this.updateAmbientBanter(dt);

    // 2. Player movement / locked chase TPV (Peace/Warning) or stationary aim FPV (Combat)
    this.updatePlayer(dt);

    // 3. Living town citizens, spinning windmills & allied patrolling/wall guards
    for (let i = 0; i < this.windmillSails.length; i += 1) {
      this.windmillSails[i].rotation.z += dt * 0.55;
    }
    this.updateCitizens(dt);
    this.updateAlliedGuards(dt);
    this.updateLandmarkRigs(dt);

    // 4. Active Combat wave progression with mobile FPS enemy cap
    if (this.threatPhase === 'combat') {
      this.waveElapsedSec += dt;
      const maxActiveEnemies = this.isTouch ? 12 : 20;
      if (this.pendingSpawns.length > 0 && this.enemies.length < maxActiveEnemies) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const next = this.pendingSpawns.shift()!;
          this.spawnEnemy(next.kind);
          this.spawnTimer = next.delay;
        }
      } else if (this.pendingSpawns.length === 0 && this.enemies.length === 0) {
        const finishedThreat = this.threatType;
        const rivalName =
          finishedThreat === 'invasion' && this.kingdom.data.activeRivalId
            ? RIVAL_KINGDOMS[this.kingdom.data.activeRivalId].name
            : null;
        const baseBonusGold = finishedThreat === 'invasion' ? 140 : 60;
        const mutGoldMult = WAVE_MUTATORS[this.activeMutatorId].goldBonusMult;
        const bonusGold = Math.round(baseBonusGold * mutGoldMult);
        const realmBonus = finishedThreat === 'invasion' ? 220 : 80;
        const daysPassed = finishedThreat === 'invasion' ? 2 : 1;
        this.kingdom.recordThreatCleared(finishedThreat, bonusGold, realmBonus);
        const victoryTick = this.kingdom.advanceAfterVictory(daysPassed);
        if (victoryTick.tierExpanded !== null && victoryTick.tierExpanded !== this.activeTier) {
          this.activeTier = victoryTick.tierExpanded;
          this.applyTierVisibility(this.activeTier, true);
          this.syncAlliedGuards();
          this.syncCitizens();
        } else {
          this.syncCitizens();
        }
        this.threatPhase = 'victory';
        this.threatType = 'none';
        this.inventoryOpen = false;
        this.syncWeaponMesh();
        this.waveElapsedSec = 0;
        this.waveDurationSec = 0;
        this.waveTotalEnemies = 0;
        this.victorySummary = {
          threatType: finishedThreat,
          rivalName,
          waveNumber: this.kingdom.data.waveNumber,
          bonusGold,
          bossBonusGold: this.waveBossBonusEarned,
          realmBonus,
          dayAdvanced: daysPassed,
          tierExpanded: victoryTick.tierExpanded,
        };
        playCoinReward();
        this.emitAmbientBark('victory', true);
        this.guardPos.set(0, 0, 14.5);
        this.guardYaw = Math.PI;
        this.applyLockedCameraMode('peace');
        const bossNote = this.waveBossBonusEarned > 0 ? ` · +${this.waveBossBonusEarned}g Boss Bonus` : '';
        this.setBanner(
          finishedThreat === 'invasion'
            ? `Victory! ${rivalName ?? 'Rival army'} repelled · +${bonusGold}g${bossNote}`
            : `Wave cleared! Dawn rises on Day ${this.kingdom.day} · +${bonusGold}g${bossNote}`,
        );
        this.emitHud();
      }
    }

    this.updateWallDefenses(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateSparks(dt);
    this.updateWaypointGuides(dt);

    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.08;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    const cam = this.camera;
    const root = this.guardRoot;
    if (!cam || !root) return;

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.shootRecoil = Math.max(0, this.shootRecoil - dt * 5);
    if (this.reloadTimer > 0) {
      this.reloadTimer = Math.max(0, this.reloadTimer - dt);
      if (this.reloadTimer === 0) {
        this.ammo = this.maxAmmo;
        this.emitHud();
      }
    }
    this.screenShake = Math.max(0, this.screenShake - dt * 2.5);
    const sx = (Math.random() - 0.5) * this.screenShake * 0.18;
    const sy = (Math.random() - 0.5) * this.screenShake * 0.18;

    // ===== COMBAT MODE: STRICT STATIONARY FIRST-PERSON VIEW (NO WALK, NO JUMP, NO POV TOGGLE) =====
    if (this.threatPhase === 'combat') {
      const eye = this.guardPos.add(new Vector3(sx, 1.66 + sy, 0));
      const lookDir = new Vector3(
        Math.sin(this.fpvYaw) * Math.cos(this.fpvPitch),
        Math.sin(this.fpvPitch),
        Math.cos(this.fpvYaw) * Math.cos(this.fpvPitch),
      ).normalize();
      cam.position.copyFrom(eye);
      cam.setTarget(eye.add(lookDir.scale(14)));

      if (this.fpvRoot) {
        const idleBob = Math.sin(this.elapsed * 2) * 0.006;
        this.fpvRoot.position.copyFrom(eye);
        this.fpvRoot.rotation.set(-this.fpvPitch - this.shootRecoil * 0.14, this.fpvYaw, idleBob);
      }
      return;
    }

    // ===== PEACE / WARNING MODE: STRICT CLOSE AUTO-FOLLOW THIRD-PERSON VIEW (NO JUMP, NO FIRE) =====
    const blockMove = this.openLandmark !== 'none' || this.threatPhase === 'victory';
    const kFwd = blockMove
      ? 0
      : Number(this.keys.has('w') || this.keys.has('arrowup')) -
        Number(this.keys.has('s') || this.keys.has('arrowdown'));
    const kTurn = blockMove
      ? 0
      : Number(this.keys.has('d') || this.keys.has('arrowright')) -
        Number(this.keys.has('a') || this.keys.has('arrowleft'));
    const fwdIn = blockMove ? 0 : Math.max(-1, Math.min(1, kFwd + this.touchMoveY));
    const turnIn = blockMove ? 0 : Math.max(-1, Math.min(1, kTurn + this.touchMoveX));

    // A/D (or joystick left/right) rotates the guard smoothly; camera stays glued behind their back!
    if (Math.abs(turnIn) > 0.06) {
      const turnSpeed = 2.45;
      this.guardYaw += turnIn * turnSpeed * dt;
    }

    const prevX = this.guardPos.x;
    const prevZ = this.guardPos.z;
    const prevFloor = this.getFloorHeight(prevX, prevZ);

    const wModsMove = getActiveCombatWeatherModifiers(this.weather, this.kingdom.timePeriod);
    let targetVx = 0;
    let targetVz = 0;
    let speed = 0;
    if (Math.abs(fwdIn) > 0.06) {
      const touchSprint =
        this.touchMoveY > 0.72 && Math.hypot(this.touchMoveX, this.touchMoveY) > 0.85;
      const sprinting = fwdIn > 0 && (this.keys.has('shift') || touchSprint);
      speed = (sprinting ? 8.4 * wModsMove.sprintMult : 5.4) * Math.abs(fwdIn);
      const dirSign = fwdIn >= 0 ? 1 : -1;
      targetVx = Math.sin(this.guardYaw) * dirSign * speed;
      targetVz = Math.cos(this.guardYaw) * dirSign * speed;
    }
    const tractionAlpha = Math.min(1, wModsMove.tractionLerp * dt);
    this.playerVelX += (targetVx - this.playerVelX) * tractionAlpha;
    this.playerVelZ += (targetVz - this.playerVelZ) * tractionAlpha;
    const effSpeedSq = this.playerVelX * this.playerVelX + this.playerVelZ * this.playerVelZ;

    if (effSpeedSq > 0.01) {
      const dxStep = this.playerVelX * dt;
      const dzStep = this.playerVelZ * dt;
      const nx = prevX + dxStep;
      const nz = prevZ + dzStep;

      if (this.activeInterior) {
        const s = INTERIOR_SPECS[this.activeInterior];
        const res = resolveObstacleOverlap(
          nx - s.centerX,
          nz - s.centerZ,
          0.42,
          dxStep,
          dzStep,
          INTERIOR_COLLIDERS[this.activeInterior],
          this.activeTier,
          'interior',
          this.colOut,
        );
        const clampedX = Math.max(-(s.halfW - 0.55), Math.min(s.halfW - 0.55, res.x));
        const clampedZ = Math.max(-(s.halfD - 0.35), Math.min(s.halfD - 0.35, res.z));
        this.guardPos.x = s.centerX + clampedX;
        this.guardPos.z = s.centerZ + clampedZ;
      } else {
        const tierSpec = getCastleTierSpec(this.activeTier);
        const res = resolveObstacleOverlap(
          nx,
          nz,
          0.46,
          dxStep,
          dzStep,
          TOWN_SOLID_COLLIDERS,
          this.activeTier,
          'town',
          this.colOut,
        );
        const clampedX = Math.max(-tierSpec.boundsHalfW, Math.min(tierSpec.boundsHalfW, res.x));
        const clampedZ = Math.max(tierSpec.boundsMinZ, Math.min(KINGDOM_LAYOUT.innerMaxZ, res.z));
        const nextFloor = this.getFloorHeight(clampedX, clampedZ);
        if (Math.abs(nextFloor - prevFloor) <= 0.85) {
          this.guardPos.x = clampedX;
          this.guardPos.z = clampedZ;
        } else {
          // Allow sliding along wall/ramp edge when elevation step is too steep
          const slideX = Math.max(-tierSpec.boundsHalfW, Math.min(tierSpec.boundsHalfW, prevX + res.slideX));
          if (Math.abs(this.getFloorHeight(slideX, prevZ) - prevFloor) <= 0.85) {
            this.guardPos.x = slideX;
          }
          const slideZ = Math.max(tierSpec.boundsMinZ, Math.min(KINGDOM_LAYOUT.innerMaxZ, prevZ + res.slideZ));
          if (Math.abs(this.getFloorHeight(prevX, slideZ) - prevFloor) <= 0.85) {
            this.guardPos.z = slideZ;
          }
        }
      }
    }

    const baseFloor = this.getFloorHeight(this.guardPos.x, this.guardPos.z);
    if (this.guardJumpOffset > 0 || this.guardVelY > 0) {
      this.guardVelY -= 19.5 * dt;
      this.guardJumpOffset += this.guardVelY * dt;
      if (this.guardJumpOffset <= 0) {
        this.guardJumpOffset = 0;
        this.guardVelY = 0;
      }
    }
    this.guardPos.y = baseFloor + this.guardJumpOffset;
    root.position.copyFrom(this.guardPos);
    root.rotation.y = this.guardYaw;

    // Hierarchical rig animation state blending (walk / idle / aim / attack / hit)
    if (this.guardRig) {
      const holstered = this.isWeaponHolstered();
      updateCharacterRig(this.guardRig, {
        dt,
        state: speed > 0.1 ? 'walk' : this.threatPhase === 'warning' ? 'aim' : 'idle',
        speedFactor: speed / 5.2,
        isPlayer: true,
        weaponHolstered: holstered,
        ignoreCulling: true,
      });
    }

    // Free-look orbit stays where the user left it while standing still;
    // smoothly returns behind the guard as soon as movement/steering (keyboard or joystick) begins.
    const isPlayerMoving =
      !blockMove &&
      (Math.abs(fwdIn) > 0.06 ||
        Math.abs(turnIn) > 0.06 ||
        Math.hypot(this.touchMoveX, this.touchMoveY) > 0.06);
    if (!this.camLookDragging && isPlayerMoving) {
      const returnRate = Math.min(1, dt * 6.5);
      this.camLookOffsetYaw = lerpAngle(this.camLookOffsetYaw, 0, returnRate);
      this.camLookOffsetPitch = mixNum(this.camLookOffsetPitch, 0, returnRate);
      if (Math.abs(this.camLookOffsetYaw) < 0.002) this.camLookOffsetYaw = 0;
      if (Math.abs(this.camLookOffsetPitch) < 0.002) this.camLookOffsetPitch = 0;
    }

    // Lock chase camera tightly behind the guard's back every single frame!
    // CRITICAL: cloneAlphaBetaRadius=true keeps ArcRotateCamera from freezing cam.position!
    const baseAlpha = -this.guardYaw - Math.PI / 2;
    const targetAlpha = baseAlpha + this.camLookOffsetYaw;
    const targetBeta = Math.max(0.45, Math.min(1.48, TPV_DEFAULT_BETA + this.camLookOffsetPitch));
    const followRate = this.camLookDragging ? 1 : Math.min(1, dt * 11.0);
    // Clamp camera pullback so TPV never slices inside castle walls, gatehouse or keep
    let desiredRadius = this.activeInterior ? TPV_INTERIOR_RADIUS : TPV_DEFAULT_RADIUS;
    const pivot = new Vector3(
      this.guardPos.x + sx,
      this.guardPos.y + TPV_TARGET_Y + sy,
      this.guardPos.z,
    );
    if (!this.activeInterior) {
      const sinB = Math.sin(targetBeta);
      const camDirX = Math.cos(targetAlpha) * sinB;
      const camDirZ = Math.sin(targetAlpha) * sinB;
      const endX = pivot.x + camDirX * desiredRadius;
      const endZ = pivot.z + camDirZ * desiredRadius;
      const tierSpec = getCastleTierSpec(this.activeTier);
      const maxXWall = tierSpec.boundsHalfW + 0.35;
      const minZWall = tierSpec.boundsMinZ + 0.35;
      if (Math.abs(endX) > maxXWall && Math.abs(camDirX) > 0.001) {
        const hitR = ((endX > 0 ? maxXWall : -maxXWall) - pivot.x) / camDirX;
        if (hitR > 1.2) desiredRadius = Math.min(desiredRadius, hitR);
      }
      if (endZ < minZWall && camDirZ < -0.001) {
        const hitR = (minZWall - pivot.z) / camDirZ;
        if (hitR > 1.2) desiredRadius = Math.min(desiredRadius, hitR);
      }
      if (endZ > 34.35 && camDirZ > 0.001) {
        const hitR = (34.35 - pivot.z) / camDirZ;
        if (hitR > 1.2) desiredRadius = Math.min(desiredRadius, hitR);
      }
    }
    cam.alpha = lerpAngle(cam.alpha, targetAlpha, followRate);
    cam.beta = mixNum(cam.beta, targetBeta, followRate);
    cam.radius = mixNum(cam.radius, desiredRadius, Math.min(1, dt * 12.0));
    cam.setTarget(pivot, false, true, true);
    cam.getViewMatrix(true);
  }

  private stepYawToward(current: number, target: number, maxRadPerSec: number, dt: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const maxStep = maxRadPerSec * dt;
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  private releaseDialogueNpc(): void {
    const active = this.activeDialogueNpc;
    if (active) {
      // Patrolling guards seamlessly re-orient via patrol steering; sentries and interior NPCs ease back to saved yaw
      const isPatrollingGuard =
        active.kind === 'guard' &&
        active.guardIndex !== undefined &&
        this.guards[active.guardIndex] &&
        !this.guards[active.guardIndex].isWallSentry;
      if (!isPatrollingGuard) {
        const existingIdx = this.returningNpcYaws.findIndex((r) => r.rig === active.rig);
        if (existingIdx >= 0) {
          this.returningNpcYaws[existingIdx].targetYaw = active.originalYaw;
          this.returningNpcYaws[existingIdx].ttl = 1.6;
        } else {
          this.returningNpcYaws.push({rig: active.rig, targetYaw: active.originalYaw, ttl: 1.6});
        }
      }
      this.activeDialogueNpc = null;
    }
    this.dialogueSpeaker = null;
    this.dialogueLines = [];
    this.dialogueIndex = 0;
    this.dialogueLine = null;
  }

  private openLandmarkDialogue(landmark: Exclude<ActiveLandmark, 'none'>): void {
    this.releaseDialogueNpc();
    this.openLandmark = landmark;
    this.activeBark = null;
    this.dialogueSpeaker = getNpcSpeakerName(landmark);
    this.dialogueLines = getNpcDialogueLines(landmark, {
      castleTier: this.kingdom.data.castleTier,
      timePeriod: this.kingdom.timePeriod,
      season: this.kingdom.season,
      gateRatio: this.kingdom.data.gateHp / Math.max(1, this.kingdom.data.gateMaxHp),
      threatType: this.threatType,
      nextMonsterDays: this.kingdom.data.nextMonsterDay - this.kingdom.day,
    });
    this.dialogueIndex = 0;
    this.dialogueLine = this.dialogueLines[0] ?? null;

    if (landmark === 'guard') {
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < this.guards.length; i += 1) {
        const g = this.guards[i];
        if (Math.abs(g.root.position.y - this.guardPos.y) >= 1.8) continue;
        const d = Math.hypot(this.guardPos.x - g.root.position.x, this.guardPos.z - g.root.position.z);
        if (d < bestDist && d <= 3.8) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        const g = this.guards[bestIdx];
        this.returningNpcYaws = this.returningNpcYaws.filter((r) => r.rig !== g.rig);
        this.activeDialogueNpc = {
          kind: 'guard',
          rig: g.rig,
          guardIndex: bestIdx,
          originalYaw: g.root.rotation.y,
        };
      }
    } else if (landmark === 'market' && !this.activeInterior) {
      let bestRig: CharacterRig | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.landmarkRigs.length; i += 1) {
        const r = this.landmarkRigs[i];
        const d = Math.hypot(r.root.position.x - this.guardPos.x, r.root.position.z - this.guardPos.z);
        if (d < bestDist && d <= 5.2) {
          bestDist = d;
          bestRig = r;
        }
      }
      if (bestRig) {
        this.returningNpcYaws = this.returningNpcYaws.filter((r) => r.rig !== bestRig);
        this.activeDialogueNpc = {
          kind: 'landmark',
          rig: bestRig,
          originalYaw: bestRig.root.rotation.y,
        };
      }
    } else if (this.activeInterior && this.interiors) {
      const rigs = this.interiors.npcRigs.get(this.activeInterior);
      if (rigs && rigs.length > 0) {
        const spec = INTERIOR_SPECS[this.activeInterior];
        let bestRig = rigs[0];
        let bestDist = Infinity;
        for (let i = 0; i < rigs.length; i += 1) {
          const r = rigs[i];
          const d = Math.hypot(r.root.position.x - spec.interactLocalX, r.root.position.z - spec.interactLocalZ);
          if (d < bestDist) {
            bestDist = d;
            bestRig = r;
          }
        }
        this.returningNpcYaws = this.returningNpcYaws.filter((r) => r.rig !== bestRig);
        this.activeDialogueNpc = {
          kind: 'interior',
          rig: bestRig,
          originalYaw: bestRig.root.rotation.y,
        };
      }
    }
  }

  private updateLandmarkRigs(dt: number): void {
    const camPos = this.camera?.position;
    const camFwd = this.camera ? this.camera.getForwardRay().direction : undefined;

    // Smoothly turn active interior or outdoor stall NPC toward player (no snapping)
    if (this.activeDialogueNpc?.kind === 'interior' && this.activeInterior) {
      const spec = INTERIOR_SPECS[this.activeInterior];
      const npcRig = this.activeDialogueNpc.rig;
      const plx = this.guardPos.x - spec.centerX;
      const plz = this.guardPos.z - spec.centerZ;
      const dx = plx - npcRig.root.position.x;
      const dz = plz - npcRig.root.position.z;
      if (dx * dx + dz * dz > 0.04) {
        const targetYaw = Math.atan2(dx, dz);
        npcRig.root.rotation.y = this.stepYawToward(npcRig.root.rotation.y, targetYaw, 5.2, dt);
      }
    } else if (this.activeDialogueNpc?.kind === 'landmark' && !this.activeInterior) {
      const npcRig = this.activeDialogueNpc.rig;
      const dx = this.guardPos.x - npcRig.root.position.x;
      const dz = this.guardPos.z - npcRig.root.position.z;
      if (dx * dx + dz * dz > 0.04) {
        const targetYaw = Math.atan2(dx, dz);
        npcRig.root.rotation.y = this.stepYawToward(npcRig.root.rotation.y, targetYaw, 5.2, dt);
      }
    }

    // Smoothly restore yaw on NPCs after dialogue closes
    for (let i = this.returningNpcYaws.length - 1; i >= 0; i -= 1) {
      const item = this.returningNpcYaws[i];
      item.ttl -= dt;
      item.rig.root.rotation.y = this.stepYawToward(item.rig.root.rotation.y, item.targetYaw, 4.4, dt);
      let diff = ((item.targetYaw - item.rig.root.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < 0.015 || item.ttl <= 0) {
        this.returningNpcYaws.splice(i, 1);
      }
    }

    if (!this.activeInterior) {
      for (let i = 0; i < this.landmarkRigs.length; i += 1) {
        const rig = this.landmarkRigs[i];
        rig.root.position.y = this.getFloorHeight(rig.root.position.x, rig.root.position.z);
        updateCharacterRig(rig, {
          dt,
          state: 'idle',
          camPos,
          camForward: camFwd,
        });
      }
    } else if (this.interiors) {
      const activeRigs = this.interiors.npcRigs.get(this.activeInterior);
      if (activeRigs) {
        for (let i = 0; i < activeRigs.length; i += 1) {
          const rig = activeRigs[i];
          rig.root.position.y = 0;
          updateCharacterRig(rig, {
            dt,
            state: 'idle',
            camPos,
            camForward: camFwd,
            ignoreCulling: true,
          });
        }
      }
    }
  }

  private updateAlliedGuards(dt: number): void {
    const camPos = this.camera?.position;
    const camFwd = this.camera ? this.camera.getForwardRay().direction : undefined;
    for (let i = 0; i < this.guards.length; i += 1) {
      const g = this.guards[i];
      let rigState: 'idle' | 'walk' | 'aim' = 'idle';
      let speedFactor = 1;

      if (this.threatPhase === 'combat' && this.enemies.length > 0) {
        // Rally all allied guards onto open south wall battlement bays during combat
        const clampedWallX = Math.max(KINGDOM_LAYOUT.wallWalkMinX, Math.min(KINGDOM_LAYOUT.wallWalkMaxX, g.wallX));
        g.root.position.x = mixNum(g.root.position.x, clampedWallX, Math.min(1, dt * 3));
        g.root.position.z = mixNum(g.root.position.z, 32.0, Math.min(1, dt * 3));
        g.root.position.y = this.getFloorHeight(g.root.position.x, g.root.position.z);
        rigState = 'aim';

        g.fireCooldown -= dt;
        if (g.fireCooldown <= 0) {
          let nearest = this.enemies[0];
          let bestDist = nearest.root.position.z;
          for (const e of this.enemies) {
            if (e.root.position.z < bestDist) {
              bestDist = e.root.position.z;
              nearest = e;
            }
          }
          if (nearest && bestDist < 82) {
            const origin = g.root.position.add(new Vector3(0, 1.4, 0.5));
            const aim = nearest.root.position.add(new Vector3(0, 1.1, 0)).subtract(origin);
            g.root.rotation.y = Math.atan2(aim.x, aim.z);
            this.spawnProjectile(origin, aim, 'longbow', true);
            triggerRigAttack(g.rig, 0.34);
            g.fireCooldown = 1.65 + Math.random() * 0.9;
          }
        }
      } else if (this.activeDialogueNpc?.kind === 'guard' && this.activeDialogueNpc.guardIndex === i) {
        // Pause patrol/sentry sweep and smoothly turn toward the player while conversing
        const dxP = this.guardPos.x - g.root.position.x;
        const dzP = this.guardPos.z - g.root.position.z;
        if (dxP * dxP + dzP * dzP > 0.04) {
          const targetYaw = Math.atan2(dxP, dzP);
          g.root.rotation.y = this.stepYawToward(g.root.rotation.y, targetYaw, 5.2, dt);
        }
        g.root.position.y = this.getFloorHeight(g.root.position.x, g.root.position.z);
        rigState = 'idle';
      } else {
        if (g.isWallSentry) {
          const clampedWallX = Math.max(KINGDOM_LAYOUT.wallWalkMinX, Math.min(KINGDOM_LAYOUT.wallWalkMaxX, g.wallX));
          g.root.position.set(clampedWallX, this.getFloorHeight(clampedWallX, 32.0), 32.0);
          const isReturning = this.returningNpcYaws.some((r) => r.rig === g.rig);
          if (!isReturning) {
            const swayYaw = Math.sin(this.elapsed * 0.4 + g.phase) * 0.35;
            g.root.rotation.y = this.stepYawToward(g.root.rotation.y, swayYaw, 2.2, dt);
          }
          rigState = 'idle';
        } else {
          const target = g.patrol[g.patrolIdx];
          const dx = target.x - g.root.position.x;
          const dz = target.z - g.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.8) {
            g.patrolIdx = (g.patrolIdx + 1) % g.patrol.length;
          } else {
            const spd = 2.0;
            const moveX = (dx / dist) * spd * dt;
            const moveZ = (dz / dist) * spd * dt;
            const res = resolveObstacleOverlap(
              g.root.position.x + moveX,
              g.root.position.z + moveZ,
              0.48,
              moveX,
              moveZ,
              TOWN_SOLID_COLLIDERS,
              this.activeTier,
              'town',
              this.colOut,
            );
            g.root.position.x = res.x;
            g.root.position.z = res.z;
            if (res.hit) {
              // Steer along tangent slide so patrolling guards smoothly round corners & fountain
              const slideLen = Math.hypot(res.slideX, res.slideZ);
              if (slideLen < 0.002) {
                g.patrolIdx = (g.patrolIdx + 1) % g.patrol.length;
              } else {
                g.root.rotation.y = Math.atan2(res.slideX, res.slideZ);
              }
            } else {
              g.root.rotation.y = Math.atan2(dx, dz);
            }
            rigState = 'walk';
            speedFactor = 0.95;
          }
          const tierSpec = getCastleTierSpec(this.activeTier);
          g.root.position.x = Math.max(-tierSpec.boundsHalfW + 1.0, Math.min(tierSpec.boundsHalfW - 1.0, g.root.position.x));
          g.root.position.z = Math.max(tierSpec.boundsMinZ + 1.0, Math.min(29.2, g.root.position.z));
          g.root.position.y = this.getFloorHeight(g.root.position.x, g.root.position.z);
        }
      }

      updateCharacterRig(g.rig, {
        dt,
        state: rigState,
        speedFactor,
        camPos,
        camForward: camFwd,
      });
    }
  }

  private updateCitizens(dt: number): void {
    const h = this.kingdom.hourOfDay;
    const isNight = h >= 22 || h < 5.5;
    const activeFestival = this.kingdom.getActiveFestivalName();
    const alertState = this.threatPhase !== 'peace';
    const camPos = this.camera?.position;
    const camFwd = this.camera ? this.camera.getForwardRay().direction : undefined;
    const tierSpec = getCastleTierSpec(this.activeTier);

    for (let i = 0; i < this.citizens.length; i += 1) {
      const c = this.citizens[i];
      if (isNight || alertState) {
        c.target.copyFrom(c.homePos);
      }

      const dx = c.target.x - c.root.position.x;
      const dz = c.target.z - c.root.position.z;
      const dist = Math.hypot(dx, dz);
      let rigState: 'idle' | 'walk' = 'idle';
      if (dist < 0.65) {
        c.waitTimer -= dt;
        if (c.waitTimer <= 0 && !isNight && !alertState) {
          c.waitTimer = 1.6 + Math.random() * 4.2;
          if (activeFestival && Math.random() < 0.72) {
            c.target.copyFrom(this.pickSafeWaypoint(EVENT_SPOTS, 0.55));
          } else {
            c.target.copyFrom(this.pickSafeWaypoint(TOWN_WAYPOINTS, 0.55));
          }
        }
      } else {
        const moveX = (dx / dist) * c.speed * dt;
        const moveZ = (dz / dist) * c.speed * dt;
        const res = resolveObstacleOverlap(
          c.root.position.x + moveX,
          c.root.position.z + moveZ,
          0.42,
          moveX,
          moveZ,
          TOWN_SOLID_COLLIDERS,
          this.activeTier,
          'town',
          this.colOut,
        );
        c.root.position.x = res.x;
        c.root.position.z = res.z;
        if (res.hit) {
          // Tangent detour nudges citizens cleanly around the fountain/houses instead of pressing straight in
          const tangentX = -res.nz;
          const tangentZ = res.nx;
          const sign = tangentX * dx + tangentZ * dz >= 0 ? 1 : -1;
          c.root.position.x += tangentX * sign * c.speed * dt * 0.45;
          c.root.position.z += tangentZ * sign * c.speed * dt * 0.45;
          c.root.rotation.y = Math.atan2(res.slideX + tangentX * sign * 0.2, res.slideZ + tangentZ * sign * 0.2);
          // Re-project once so tangent nudge cannot enter a corner neighbor
          const res2 = resolveObstacleOverlap(
            c.root.position.x,
            c.root.position.z,
            0.42,
            0,
            0,
            TOWN_SOLID_COLLIDERS,
            this.activeTier,
            'town',
            this.colOut,
          );
          c.root.position.x = res2.x;
          c.root.position.z = res2.z;
        } else {
          c.root.rotation.y = Math.atan2(dx, dz);
        }
        rigState = 'walk';
      }
      c.root.position.x = Math.max(-tierSpec.boundsHalfW + 1.0, Math.min(tierSpec.boundsHalfW - 1.0, c.root.position.x));
      c.root.position.z = Math.max(tierSpec.boundsMinZ + 1.0, Math.min(29.2, c.root.position.z));
      c.root.position.y = this.getFloorHeight(c.root.position.x, c.root.position.z);

      updateCharacterRig(c.rig, {
        dt,
        state: rigState,
        speedFactor: c.speed / 1.85,
        camPos,
        camForward: camFwd,
      });
    }
  }

  private updateEnemies(dt: number): void {
    const gateZ = KINGDOM_LAYOUT.gateZ + 0.8;
    const wallOuterZ = 35.95;
    const camPos = this.camera?.position;
    const camFwd = this.camera ? this.camera.getForwardRay().direction : undefined;

    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      }
      if (e.staggerImmunityTimer > 0) {
        e.staggerImmunityTimer = Math.max(0, e.staggerImmunityTimer - dt);
      }
      if (e.oilSlowTimer > 0) {
        e.oilSlowTimer = Math.max(0, e.oilSlowTimer - dt);
      }
      if (e.oilBurnTimer > 0) {
        e.oilBurnTimer = Math.max(0, e.oilBurnTimer - dt);
        e.oilTickAccum += dt;
        if (e.oilTickAccum >= 0.5) {
          e.oilTickAccum -= 0.5;
          e.hp -= GATE_OIL_DROP_CONFIG.burnDps * 0.5;
          e.hpBarFill.scaling.x = Math.max(0.01, e.hp / e.maxHp);
          if (e.hp <= 0) {
            const centerY = e.root.position.y + e.scale * 1.02;
            const center = new Vector3(e.root.position.x, centerY, e.root.position.z);
            this.spawnBurst(center, new Color3(1.0, 0.42, 0.12), 10);
            this.spawnCoinDrop(center);
            this.kingdom.recordEnemyKill(e.gold);
            if (e.isBoss) {
              const bossBonus = getWaveBossBonusGold(this.kingdom.data.waveNumber);
              this.waveBossBonusEarned += bossBonus;
              this.kingdom.data.gold += bossBonus;
              this.kingdom.data.treasury += Math.round(bossBonus * 0.5);
              this.setBanner(`Dread Warlord burned! +${e.gold}g · +${bossBonus}g Boss Bonus!`);
              playCastleExpand();
            }
            this.disposeEnemy(e);
            this.enemies.splice(i, 1);
            continue;
          }
          if (Math.random() < 0.65) {
            this.spawnBurst(
              new Vector3(e.root.position.x, e.root.position.y + e.scale * 0.9, e.root.position.z),
              new Color3(1.0, 0.48, 0.12),
              2,
            );
          }
        }
      }

      if (this.camera) {
        e.hpBarBg.lookAt(this.camera.position);
        e.hpBarFill.lookAt(this.camera.position);
        if (e.staggerBarBg && e.staggerBarFill) {
          e.staggerBarBg.lookAt(this.camera.position);
          e.staggerBarFill.lookAt(this.camera.position);
          const ratio =
            e.behavior === 'staggered'
              ? 1
              : e.staggerThreshold > 0
                ? Math.min(1, e.staggerGauge / e.staggerThreshold)
                : 0;
          e.staggerBarFill.scaling.x = Math.max(0.01, ratio);
        }
      }

      const slowFactor = e.oilSlowTimer > 0 ? GATE_OIL_DROP_CONFIG.slowMult : 1.0;
      const effSpeed = e.speed * slowFactor;
      let rigState: 'idle' | 'walk' | 'climbing' | 'telegraph' | 'fly' = e.isAerial ? 'fly' : 'idle';
      const distToGate = e.root.position.z - gateZ;

      // ===== 0. STAGGERED (heavy telegraph interrupted, bonus damage window, no perma-stunlock) =====
      if (e.behavior === 'staggered') {
        e.staggerTimer -= dt;
        rigState = 'idle';
        if (e.staggerTimer <= 0) {
          e.behavior = e.isClimber && e.climbProgress > 0 && !e.wallReached ? 'climbing' : 'approaching';
        }
      }
      // ===== 1. FLIER (elevated flight altitude & distinct flank attack lane) =====
      else if (e.isAerial) {
        const dzStop = e.root.position.z - e.stopZ;
        const hoverBob = Math.sin(this.elapsed * 2.8 + e.phase) * 0.55;
        if (dzStop > 0.6 && e.behavior !== 'telegraphing') {
          e.behavior = 'approaching';
          const dx = e.targetX - e.root.position.x;
          const dist = Math.hypot(dx, dzStop);
          e.root.position.x += (dx / dist) * effSpeed * dt;
          e.root.position.z -= (dzStop / dist) * effSpeed * dt;
          e.root.position.y = e.flightAlt + hoverBob;
          e.root.rotation.y = Math.atan2(dx, -dzStop) + Math.PI;
          rigState = 'fly';
        } else {
          // Strafe gently in aerial lane above ground crowd
          e.root.position.x += Math.sin(this.elapsed * 1.15 + e.phase) * 2.2 * slowFactor * dt;
          e.root.position.x = Math.max(-24, Math.min(24, e.root.position.x));
          e.root.position.y = e.flightAlt + hoverBob;
          e.root.rotation.y = Math.atan2(-e.root.position.x, -(e.root.position.z - 32.8)) + Math.PI;

          if (e.behavior === 'telegraphing') {
            e.telegraphTimer -= dt;
            rigState = 'telegraph';
            if (e.telegraphTimer <= 0) {
              this.spawnEnemyAttack(
                new Vector3(e.root.position.x, e.root.position.y + 0.5, e.root.position.z),
                e.damage,
              );
              triggerRigAttack(e.rig, 0.36);
              e.behavior = 'attacking';
              e.rangedCooldown = 2.6 + Math.random() * 1.2;
            }
          } else {
            e.rangedCooldown -= dt;
            rigState = 'fly';
            if (e.rangedCooldown <= 0 && this.threatPhase === 'combat') {
              e.behavior = 'telegraphing';
              e.telegraphTimer = e.telegraphSec;
              e.pendingAttack = 'air';
            }
          }
        }
      }
      // ===== 2. CLIMBER (explicit climbing state up outer castle wall face — never clips through!) =====
      else if (e.isClimber) {
        if (e.behavior === 'climbing') {
          e.climbProgress = Math.min(1, e.climbProgress + dt * (effSpeed / 7.2));
          e.root.position.z = wallOuterZ;
          e.root.position.y = e.climbProgress * KINGDOM_LAYOUT.wallY;
          e.root.rotation.y = 0; // Face north straight against the stone masonry
          rigState = 'climbing';
          if (e.climbProgress >= 1) {
            e.wallReached = true;
            e.behavior = 'attacking';
            e.attackCooldown = 0.5;
          }
        } else if (e.wallReached) {
          // Perched atop south wall rampart attacking the defender & gate parapet
          e.root.position.y = KINGDOM_LAYOUT.wallY;
          e.root.position.z = 34.8;
          e.root.rotation.y = Math.atan2(-e.root.position.x, -(e.root.position.z - 32.8)) + Math.PI;
          e.attackCooldown -= dt;
          if (e.behavior === 'telegraphing') {
            e.telegraphTimer -= dt;
            rigState = 'telegraph';
            if (e.telegraphTimer <= 0) {
              triggerRigAttack(e.rig, 0.34);
              this.applyDamageToPlayer(e.damage);
              this.kingdom.damageGate(Math.max(3, Math.round(e.damage * 0.45)));
              e.behavior = 'attacking';
              e.attackCooldown = 1.65;
            }
          } else if (e.attackCooldown <= 0) {
            e.behavior = 'telegraphing';
            e.telegraphTimer = e.telegraphSec;
          }
        } else {
          const dzWall = e.root.position.z - wallOuterZ;
          if (dzWall > 0.65) {
            const dx = e.targetX - e.root.position.x;
            const dist = Math.hypot(dx, dzWall);
            const moveX = (dx / dist) * effSpeed * dt;
            const moveZ = -(dzWall / dist) * effSpeed * dt;
            const res = resolveObstacleOverlap(
              e.root.position.x + moveX,
              e.root.position.z + moveZ,
              e.radius * 0.62,
              moveX,
              moveZ,
              TOWN_SOLID_COLLIDERS,
              this.activeTier,
              'exterior',
              this.colOut,
            );
            e.root.position.x = res.x;
            e.root.position.z = res.z;
            e.root.position.y = this.getFloorHeight(e.root.position.x, e.root.position.z);
            e.root.rotation.y = Math.atan2(dx, -dzWall) + Math.PI;
            rigState = 'walk';
            // If pushed up against the outer south wall wing away from gate piers, start climbing!
            if (res.hit && e.root.position.z <= 36.8 && Math.abs(e.root.position.x) > 5.0) {
              e.behavior = 'climbing';
              e.climbProgress = 0;
              e.root.position.z = wallOuterZ;
            }
          } else {
            e.behavior = 'climbing';
            e.climbProgress = 0;
            e.root.position.z = wallOuterZ;
            rigState = 'climbing';
          }
        }
      }
      // ===== 3. RANGED (stops at range with visible telegraph before firing) =====
      else if (e.kind === 'ranged') {
        const dzStop = e.root.position.z - e.stopZ;
        if (dzStop > 0.5 && e.behavior !== 'telegraphing') {
          e.behavior = 'approaching';
          const dx = e.targetX - e.root.position.x;
          const dist = Math.hypot(dx, dzStop);
          const moveX = (dx / dist) * effSpeed * dt;
          const moveZ = -(dzStop / dist) * effSpeed * dt;
          const res = resolveObstacleOverlap(
            e.root.position.x + moveX,
            e.root.position.z + moveZ,
            e.radius * 0.65,
            moveX,
            moveZ,
            TOWN_SOLID_COLLIDERS,
            this.activeTier,
            'exterior',
            this.colOut,
          );
          e.root.position.x = res.x;
          e.root.position.z = res.z;
          e.root.position.y = this.getFloorHeight(e.root.position.x, e.root.position.z);
          e.root.rotation.y = Math.atan2(dx, -dzStop) + Math.PI;
          rigState = 'walk';
        } else {
          e.root.position.y = this.getFloorHeight(e.root.position.x, e.root.position.z);
          e.root.rotation.y = Math.atan2(-e.root.position.x, -(e.root.position.z - 32.8)) + Math.PI;
          if (e.behavior === 'telegraphing') {
            e.telegraphTimer -= dt;
            rigState = 'telegraph';
            if (e.telegraphTimer <= 0) {
              this.spawnEnemyAttack(
                new Vector3(e.root.position.x, 1.65 * e.scale, e.root.position.z),
                e.damage,
              );
              triggerRigAttack(e.rig, 0.34);
              e.behavior = 'attacking';
              e.rangedCooldown = 2.4 + Math.random() * 1.1;
            }
          } else {
            e.rangedCooldown -= dt;
            rigState = 'idle';
            if (e.rangedCooldown <= 0 && this.threatPhase === 'combat') {
              e.behavior = 'telegraphing';
              e.telegraphTimer = e.telegraphSec;
              e.pendingAttack = 'ranged';
            }
          }
        }
      }
      // ===== 4. GROUND MELEE (kroco, brute, hulker, boss, rival_soldier, rival_knight) =====
      else {
        if (e.behavior === 'telegraphing') {
          e.telegraphTimer -= dt;
          rigState = 'telegraph';
          if (e.telegraphTimer <= 0) {
            if (e.pendingAttack === 'boss_volley') {
              // Boss fires a telegraphed 3-bolt dread volley!
              for (let k = -1; k <= 1; k += 1) {
                this.spawnEnemyAttack(
                  new Vector3(e.root.position.x + k * 1.1, 2.2 * e.scale, e.root.position.z),
                  Math.max(8, Math.round(e.damage * 0.42)),
                );
              }
              triggerRigAttack(e.rig, 0.42);
              this.screenShake = Math.max(this.screenShake, 0.5);
              e.rangedCooldown = 4.6 + Math.random() * 1.6;
              e.pendingAttack = 'none';
              e.behavior = distToGate > 0.65 ? 'approaching' : 'attacking';
            } else {
              // Heavy telegraphed gate slam (brute / hulker / boss / rival_knight)
              triggerRigAttack(e.rig, 0.42);
              const remaining = this.kingdom.damageGate(e.damage);
              playGateImpact();
              this.screenShake = Math.max(this.screenShake, e.isBoss ? 1.0 : e.kind === 'hulker' ? 0.8 : 0.55);
              this.spawnBurst(
                new Vector3(e.root.position.x, 1.4, KINGDOM_LAYOUT.gateZ + 0.1),
                e.isBoss ? new Color3(1.0, 0.28, 0.16) : new Color3(0.9, 0.45, 0.2),
                e.isBoss ? 10 : 6,
              );
              e.pendingAttack = 'none';
              e.behavior = 'attacking';
              e.attackCooldown = e.isBoss ? 2.1 : e.kind === 'hulker' ? 1.7 : 1.25;
              if (remaining <= 0) {
                this.gameOver = true;
                this.setBanner('The south gate has fallen');
                this.emitHud();
                return;
              }
            }
          }
        } else if (distToGate > 0.55) {
          e.behavior = 'approaching';
          const dx = e.targetX - e.root.position.x;
          const dist = Math.hypot(dx, distToGate);
          const moveX = (dx / dist) * effSpeed * dt;
          const moveZ = -(distToGate / dist) * effSpeed * dt;
          const res = resolveObstacleOverlap(
            e.root.position.x + moveX,
            e.root.position.z + moveZ,
            e.radius * 0.65,
            moveX,
            moveZ,
            TOWN_SOLID_COLLIDERS,
            this.activeTier,
            'exterior',
            this.colOut,
          );
          e.root.position.x = res.x;
          e.root.position.z = res.z;
          if (res.hit) {
            e.root.position.x += res.slideX * 0.35;
          }
          e.root.position.y = this.getFloorHeight(e.root.position.x, e.root.position.z);
          e.root.rotation.y = Math.atan2(dx, -distToGate) + Math.PI;
          rigState = 'walk';

          // Boss & Rival Infantry telegraph ranged attacks while advancing down the road
          if (
            this.threatPhase === 'combat' &&
            (e.isBoss || e.kind === 'rival_soldier') &&
            e.root.position.z < 76 &&
            e.root.position.z > 39
          ) {
            e.rangedCooldown -= dt;
            if (e.rangedCooldown <= 0) {
              if (e.isBoss) {
                e.behavior = 'telegraphing';
                e.telegraphTimer = e.telegraphSec;
                e.pendingAttack = 'boss_volley';
              } else {
                e.rangedCooldown = 3.6 + Math.random() * 2.2;
                this.spawnEnemyAttack(
                  new Vector3(e.root.position.x, 1.5, e.root.position.z),
                  Math.max(5, Math.round(e.damage * 0.68)),
                );
                triggerRigAttack(e.rig, 0.32);
              }
            }
          }
        } else {
          // At the south gate!
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            if (e.telegraphSec > 0) {
              e.behavior = 'telegraphing';
              e.telegraphTimer = e.telegraphSec;
              e.pendingAttack = 'melee';
            } else {
              // Kroco swarms bite fast without wind-up telegraph
              e.attackCooldown = 0.85;
              triggerRigAttack(e.rig, 0.3);
              const remaining = this.kingdom.damageGate(e.damage);
              playGateImpact();
              this.screenShake = Math.max(this.screenShake, 0.3);
              this.spawnBurst(
                new Vector3(e.root.position.x, 1.2, KINGDOM_LAYOUT.gateZ + 0.1),
                new Color3(0.9, 0.45, 0.2),
                3,
              );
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

      updateCharacterRig(e.rig, {
        dt,
        state: rigState,
        speedFactor: e.speed / 3.0,
        camPos,
        camForward: camFwd,
        ignoreCulling: distToGate <= 12 || e.isBoss,
      });
    }

    // Update pooled enemy projectiles flying toward the player's wall post
    const playerEyeY = KINGDOM_LAYOUT.wallY + 1.4;
    for (let i = this.enemyAttacks.length - 1; i >= 0; i -= 1) {
      const a = this.enemyAttacks[i];
      a.life -= dt;
      a.mesh.position.addInPlace(a.velocity.scale(dt));
      const pdx = a.mesh.position.x;
      const pdy = a.mesh.position.y - playerEyeY;
      const pdz = a.mesh.position.z - 32.8;
      if (a.mesh.position.z <= 34.4 || pdx * pdx + pdy * pdy + pdz * pdz < 1.9 * 1.9) {
        this.applyDamageToPlayer(a.damage);
        a.mesh.setEnabled(false);
        this.enemyAttackPool.push(a.mesh);
        this.enemyAttacks.splice(i, 1);
      } else if (a.life <= 0) {
        a.mesh.setEnabled(false);
        this.enemyAttackPool.push(a.mesh);
        this.enemyAttacks.splice(i, 1);
      }
    }
  }

  private spawnEnemyAttack(origin: Vector3, damage: number): void {
    if (!this.scene || !this.enemyAttackMat) return;
    const mesh = this.enemyAttackPool.pop();
    if (!mesh) return;
    mesh.position.copyFrom(origin);
    mesh.material = this.enemyAttackMat;
    mesh.setEnabled(true);

    const target = new Vector3(
      (Math.random() - 0.5) * 1.1,
      KINGDOM_LAYOUT.wallY + 1.35 + (Math.random() - 0.5) * 0.4,
      32.8,
    );
    const velocity = target.subtract(origin).normalize().scale(22);
    this.enemyAttacks.push({mesh, velocity, damage, life: 4.5});
  }

  private applyDamageToPlayer(amount: number): void {
    if (this.threatPhase !== 'combat' || this.respawning || this.gameOver) return;
    this.guardHp = Math.max(0, this.guardHp - amount);
    this.kingdom.data.playerHp = Math.round(this.guardHp);
    this.damageFlash = 1.0;
    this.screenShake = Math.max(this.screenShake, 0.55);
    if (this.guardRig) triggerRigHit(this.guardRig, 0.3);
    playGateImpact();

    if (this.guardHp <= 0) {
      this.triggerPlayerDeath();
    } else {
      this.emitHud();
    }
  }

  private triggerPlayerDeath(): void {
    if (this.respawning) return;
    this.respawning = true;
    this.respawnTimer = 0;
    this.respawnExecuted = false;
    this.openLandmark = 'none';
    this.setBanner('You have fallen in battle…');
    this.emitHud();
  }

  private disposeEnemy(e: EnemyEntity): void {
    e.rig.glowMeshes.forEach((m) => this.glowMeshes.delete(m));
    e.hpBarBg.material?.dispose();
    e.hpBarFill.material?.dispose();
    e.staggerBarFill?.material?.dispose();
    e.root.dispose(false, true);
  }

  private clearAllCombatEntities(): void {
    for (const e of this.enemies) this.disposeEnemy(e);
    this.enemies = [];
    for (const p of this.projectiles) {
      p.mesh.setEnabled(false);
      this.projectilePool.push(p.mesh);
    }
    this.projectiles = [];
    for (const a of this.enemyAttacks) {
      a.mesh.setEnabled(false);
      this.enemyAttackPool.push(a.mesh);
    }
    this.enemyAttacks = [];
    for (const c of this.coins) {
      c.mesh.setEnabled(false);
      this.coinPool.push(c.mesh);
    }
    this.coins = [];
    this.pendingSpawns = [];
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.velocity.y -= 9.8 * p.gravityScale * dt;
      p.mesh.position.addInPlace(p.velocity.scale(dt));

      if (p.velocity.lengthSquared() > 0.01) {
        p.mesh.lookAt(p.mesh.position.add(p.velocity));
        p.mesh.rotate(Vector3.Right(), Math.PI / 2);
      }

      let remove = p.life <= 0 || p.mesh.position.y <= 0.05;
      if (!remove) {
        for (let j = this.enemies.length - 1; j >= 0; j -= 1) {
          const e = this.enemies[j];
          const centerY = e.root.position.y + e.scale * 1.02;
          const dx = p.mesh.position.x - e.root.position.x;
          const dy = p.mesh.position.y - centerY;
          const dz = p.mesh.position.z - e.root.position.z;
          const hitR = e.radius + (e.isAerial ? 0.85 : 0.62);
          if (dx * dx + dy * dy + dz * dz < hitR * hitR) {
            // Weakpoint & stagger gauge handling for heavy enemies (brute, hulker, boss)
            const weakSpec = HEAVY_WEAKPOINT_CONFIG[e.kind];
            const relY = (p.mesh.position.y - e.root.position.y) / Math.max(0.5, 2.0 * e.scale);
            const isWeakHit = Boolean(weakSpec && relY >= weakSpec.weakpointMinRelY);
            let finalDamage = p.damage;
            if (weakSpec && isWeakHit) {
              finalDamage = Math.round(finalDamage * weakSpec.weakpointMult);
            }
            if (weakSpec && e.behavior === 'staggered') {
              finalDamage = Math.round(finalDamage * weakSpec.staggerBonusDamageMult);
            }
            e.hp -= finalDamage;
            e.hitFlash = 1;

            if (weakSpec && e.behavior !== 'staggered' && e.staggerImmunityTimer <= 0) {
              e.staggerGauge += p.damage * (isWeakHit ? 1.45 : 0.65);
              if (e.staggerGauge >= e.staggerThreshold) {
                e.staggerGauge = 0;
                e.behavior = 'staggered';
                e.staggerTimer = weakSpec.staggerDurationSec;
                e.staggerImmunityTimer = weakSpec.staggerDurationSec + weakSpec.immunityCooldownSec;
                e.pendingAttack = 'none';
                e.telegraphTimer = 0;
                triggerRigHit(e.rig, weakSpec.staggerDurationSec);
                this.spawnBurst(p.mesh.position.clone(), new Color3(0.45, 0.92, 1.0), 10);
              }
            }

            // Apply archetype stagger resistance for standard flinch animation
            const resist = e.staggerResist;
            const staggerScale = Math.max(0, 1 - resist);
            const staggerDur = 0.3 * staggerScale;
            if (e.behavior !== 'staggered' && (staggerDur >= 0.06 || finalDamage >= 90)) {
              triggerRigHit(e.rig, Math.max(0.08, staggerDur));
              if (!e.isBoss && e.kind !== 'hulker' && e.behavior !== 'climbing') {
                e.root.position.z += 0.35 * staggerScale;
              }
            }
            e.hpBarFill.scaling.x = Math.max(0.01, e.hp / e.maxHp);
            playEnemyHit();
            this.spawnBurst(
              p.mesh.position.clone(),
              isWeakHit ? new Color3(1.0, 0.95, 0.42) : new Color3(1.0, 0.72, 0.3),
              isWeakHit ? 9 : 6,
            );
            this.dustBurst?.trigger(p.mesh.position, this.isTouch ? 5 : 9);

            if (e.hp <= 0) {
              const center = new Vector3(e.root.position.x, centerY, e.root.position.z);
              this.spawnBurst(center, e.isBoss ? new Color3(1.0, 0.28, 0.14) : new Color3(1.0, 0.45, 0.16), e.isBoss ? 18 : 12);
              this.dustBurst?.trigger(center, this.isTouch ? 9 : 16);
              this.spawnCoinDrop(center);
              const killGold = p.fromAlly ? Math.max(1, Math.ceil(e.gold * 0.6)) : e.gold;
              this.kingdom.recordEnemyKill(killGold);
              if (e.isBoss) {
                const bossBonus = getWaveBossBonusGold(this.kingdom.data.waveNumber);
                this.waveBossBonusEarned += bossBonus;
                this.kingdom.data.gold += bossBonus;
                this.kingdom.data.treasury += Math.round(bossBonus * 0.5);
                this.setBanner(`Dread Warlord slain! +${killGold}g · +${bossBonus}g Boss Bonus!`);
                this.spawnCoinDrop(center.add(new Vector3(0.5, 0.4, 0)));
                playCastleExpand();
              } else if (!p.fromAlly) {
                playCoinReward();
              }
              this.disposeEnemy(e);
              this.enemies.splice(j, 1);
            }
            remove = true;
            break;
          }
        }
      }

      if (Math.random() < (this.isTouch ? 0.25 : 0.45)) {
        this.spawnBurst(p.mesh.position.clone(), new Color3(1.0, 0.78, 0.36), 1);
      }

      if (remove) {
        p.mesh.setEnabled(false);
        this.projectilePool.push(p.mesh);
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
      s.mesh.scaling.setAll(Math.max(0.01, 1 - s.life / s.maxLife));
      if (s.life >= s.maxLife) {
        s.mesh.setEnabled(false);
        this.sparkPool.push(s.mesh);
        this.sparks.splice(i, 1);
      }
    }

    // Update pooled spinning gold coin drops arcing up on enemy defeat
    for (let i = this.coins.length - 1; i >= 0; i -= 1) {
      const c = this.coins[i];
      c.life -= dt;
      c.velocity.y -= 10 * dt;
      c.mesh.position.addInPlace(c.velocity.scale(dt));
      c.mesh.rotation.y += dt * 10;
      if (c.life <= 0) {
        c.mesh.setEnabled(false);
        this.coinPool.push(c.mesh);
        this.coins.splice(i, 1);
      }
    }
  }

  private setBanner(message: string): void {
    this.bannerMessage = message;
    this.bannerTimer = 4.6;
  }

  // ===== Public HUD, Interior & Landmark Controls =====

  private placePlayerInsideInterior(id: InteriorId, atWakeSpot = false): void {
    if (id === 'market') {
      // Open-air market stalls have no interior: safely return player outdoors to the stall front.
      if (this.activeInterior) {
        this.interiors?.rooms.get(this.activeInterior)?.setEnabled(false);
        this.activeInterior = null;
      }
      this.interiorLight?.setEnabled(false);
      this.showcase?.setActiveInterior(false);
      const spec = INTERIOR_SPECS.market;
      this.guardPos.set(spec.doorX, 0, spec.doorZ);
      this.guardYaw = spec.exitYaw;
      this.camLookDragging = false;
      this.camLookOffsetYaw = 0;
      this.camLookOffsetPitch = 0;
      return;
    }
    if (this.activeInterior) {
      this.interiors?.rooms.get(this.activeInterior)?.setEnabled(false);
    }
    const spec = INTERIOR_SPECS[id];
    this.activeInterior = id;
    this.interiors?.rooms.get(id)?.setEnabled(true);
    this.interiorLight?.position.set(spec.centerX, 4.0, spec.centerZ);
    this.interiorLight?.setEnabled(true);
    this.showcase?.setActiveInterior(true);
    this.waypointArrow?.setEnabled(false);
    this.waypointBeacon?.setEnabled(false);

    const lx = atWakeSpot && spec.wakeLocalX !== undefined ? spec.wakeLocalX : spec.enterLocalX;
    const lz = atWakeSpot && spec.wakeLocalZ !== undefined ? spec.wakeLocalZ : spec.enterLocalZ;
    this.guardPos.set(spec.centerX + lx, 0, spec.centerZ + lz);
    this.guardYaw = atWakeSpot && spec.wakeYaw !== undefined ? spec.wakeYaw : spec.enterYaw;
    this.camLookDragging = false;
    this.camLookOffsetYaw = 0;
    this.camLookOffsetPitch = 0;
  }

  enterBuilding(id: InteriorId): void {
    if (this.introPhase !== 'gameplay' || this.threatPhase === 'combat' || this.sleeping || this.respawning) return;
    if (id === 'market') {
      // Open-air market stalls never teleport into an interior; open Shop UI directly in place.
      if (this.activeInterior === 'market') {
        this.exitBuilding();
      }
      this.openLandmarkDialogue('market');
      this.emitHud();
      return;
    }
    this.openLandmark = 'none';
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.camLookDragging = false;
    this.placePlayerInsideInterior(id, false);
    if (this.camera) {
      this.camera.radius = TPV_INTERIOR_RADIUS;
      this.camera.beta = TPV_DEFAULT_BETA;
      this.camera.alpha = -this.guardYaw - Math.PI / 2;
      this.camera.setTarget(
        new Vector3(this.guardPos.x, this.guardPos.y + TPV_TARGET_Y, this.guardPos.z),
        false,
        true,
        true,
      );
      this.camera.getViewMatrix(true);
    }
    this.setBanner(`Inside ${INTERIOR_SPECS[id].label}`);
    this.emitHud();
  }

  exitBuilding(): void {
    if (!this.activeInterior) return;
    const spec = INTERIOR_SPECS[this.activeInterior];
    this.interiors?.rooms.get(this.activeInterior)?.setEnabled(false);
    this.activeInterior = null;
    this.interiorLight?.setEnabled(false);
    this.showcase?.setActiveInterior(false);
    this.openLandmark = 'none';
    this.releaseDialogueNpc();
    this.touchMoveX = 0;
    this.touchMoveY = 0;

    this.guardPos.set(spec.doorX, 0, spec.doorZ);
    this.guardYaw = spec.exitYaw;
    this.camLookDragging = false;
    this.camLookOffsetYaw = 0;
    this.camLookOffsetPitch = 0;
    if (this.camera) {
      this.camera.radius = TPV_DEFAULT_RADIUS;
      this.camera.beta = TPV_DEFAULT_BETA;
      this.camera.alpha = -this.guardYaw - Math.PI / 2;
      this.camera.setTarget(
        new Vector3(this.guardPos.x, this.guardPos.y + TPV_TARGET_Y, this.guardPos.z),
        false,
        true,
        true,
      );
      this.camera.getViewMatrix(true);
    }
    this.emitHud();
  }

  interactNearby(): void {
    if (
      this.introPhase !== 'gameplay' ||
      this.sleeping ||
      this.respawning ||
      this.threatPhase === 'combat'
    ) {
      return;
    }
    if (this.activeInterior && this.isNearExitDoor()) {
      this.exitBuilding();
      return;
    }
    const nearby = this.getNearbyLandmark();
    if (nearby !== 'none') {
      this.openLandmarkDialogue(nearby);
      this.emitHud();
      return;
    }
    const doorId = this.getNearbyDoorBuilding();
    if (doorId) {
      this.enterBuilding(doorId);
    }
  }

  advanceDialogue(): void {
    if (this.openLandmark === 'none') return;
    if (this.dialogueIndex + 1 < this.dialogueLines.length) {
      this.dialogueIndex += 1;
      this.dialogueLine = this.dialogueLines[this.dialogueIndex] ?? null;
      this.emitHud();
      return;
    }
    this.closeLandmark();
  }

  toggleBarksMuted(): void {
    this.barksMuted = !this.barksMuted;
    if (this.barksMuted) {
      this.activeBark = null;
    }
    this.emitHud();
  }

  closeLandmark(): void {
    if (this.openLandmark !== 'none') {
      this.openLandmark = 'none';
      this.releaseDialogueNpc();
      if (!this.getInventoryAccessState().allowed) {
        this.inventoryOpen = false;
      }
      this.emitHud();
    }
  }

  openInventory(): void {
    const access = this.getInventoryAccessState();
    if (!access.allowed) {
      this.inventoryOpen = false;
      this.setBanner(access.reason);
      this.emitHud();
      return;
    }
    this.inventoryOpen = true;
    this.emitHud();
  }

  closeInventory(): void {
    if (this.inventoryOpen) {
      this.inventoryOpen = false;
      this.emitHud();
    }
  }

  toggleInventory(): void {
    if (this.inventoryOpen) {
      this.closeInventory();
      return;
    }
    this.openInventory();
  }

  triggerJump(): void {
    if (
      this.introPhase !== 'gameplay' ||
      this.threatPhase === 'combat' ||
      this.threatPhase === 'victory' ||
      this.paused ||
      this.sleeping ||
      this.respawning ||
      this.gameOver ||
      this.openLandmark !== 'none'
    ) {
      return;
    }
    if (this.guardJumpOffset <= 0.01) {
      this.guardVelY = 7.4;
    }
  }

  reloadAmmo(): void {
    if (this.threatPhase !== 'combat' || this.reloadTimer > 0 || this.ammo >= this.maxAmmo) return;
    this.reloadTimer = RELOAD_DURATION_SEC;
    this.emitHud();
  }

  upgradeQuiver(): void {
    const d = this.kingdom.data;
    const cur = d.quiverLevel ?? 1;
    if (cur >= QUIVER_MAX_LEVEL) return;
    const cost = getQuiverUpgradeCost(cur);
    if (d.gold < cost) {
      this.setBanner(`Need ${cost}g to expand quiver capacity.`);
      this.emitHud();
      return;
    }
    d.gold -= cost;
    d.quiverLevel = cur + 1;
    this.maxAmmo = getMaxAmmo(d.quiverLevel);
    this.ammo = this.maxAmmo;
    this.kingdom.save();
    playCoinReward();
    this.setBanner(`Quiver expanded to Lv.${d.quiverLevel} (${this.maxAmmo} bolts)!`);
    this.emitHud();
  }

  closeVictory(action: 'town' | 'repair' | 'forge'): void {
    if (this.threatPhase !== 'victory') return;
    if (action === 'repair') {
      this.repairGate();
    }
    this.threatPhase = 'peace';
    this.victorySummary = null;
    this.inventoryOpen = false;
    this.syncWeaponMesh();
    if (action === 'forge') {
      this.openLandmarkDialogue('blacksmith');
    }
    this.emitHud();
  }

  private emitAmbientBark(ctx: BanterContext, force = false): void {
    if (this.barksMuted) return;
    if (!force) {
      if (
        this.threatPhase === 'combat' ||
        this.threatPhase === 'victory' ||
        this.openLandmark !== 'none' ||
        this.inventoryOpen ||
        this.sleeping ||
        this.respawning ||
        this.paused
      ) {
        return;
      }
      if (this.activeBark) return;
    }
    const line = pickAmbientBanter(ctx);
    this.activeBark = {id: this.nextBarkId++, speaker: line.speaker, text: line.text};
    this.barkTimer = 5.2;
    this.barkCooldown = 16 + Math.random() * 10;
    this.emitHud();
  }

  private updateAmbientBanter(dt: number): void {
    if (this.activeBark) {
      this.barkTimer -= dt;
      if (this.barkTimer <= 0) {
        this.activeBark = null;
        this.emitHud();
      }
    }

    const period = this.kingdom.timePeriod;
    if (period !== this.lastPeriodForBark) {
      this.lastPeriodForBark = period;
      if (period === 'Dawn' && this.threatPhase === 'peace' && this.barkCooldown <= 12) {
        this.emitAmbientBark('dawn');
        return;
      }
      if (period === 'Dusk' && this.threatPhase === 'peace' && this.barkCooldown <= 12) {
        this.emitAmbientBark('dusk');
        return;
      }
    }

    if (this.threatPhase === 'peace' && !this.activeBark) {
      this.barkCooldown -= dt;
      if (this.barkCooldown <= 0) {
        this.emitAmbientBark('peace');
      }
    }
  }

  saveCheckpoint(): void {
    this.kingdom.data.playerHp = Math.round(this.guardHp);
    this.kingdom.save();
    playCoinReward();
    this.setBanner(`Progress saved · Year ${this.kingdom.year} ${this.kingdom.season} Day ${this.kingdom.dayOfMonth}`);
    this.openLandmark = 'none';
    this.emitHud();
  }

  sleepAtHome(mode: 'dawn' | 'week', saveAfter = true): void {
    if (
      this.introPhase !== 'gameplay' ||
      this.sleeping ||
      this.respawning ||
      this.threatPhase !== 'peace' ||
      this.gameOver
    ) {
      return;
    }
    this.openLandmark = 'none';
    this.sleeping = true;
    this.sleepTimer = 0;
    this.sleepExecuted = false;
    this.sleepPendingMode = mode;
    this.sleepSaveAfter = saveAfter;
    this.sleepHealAmount = 20;
    this.sleepLabel =
      mode === 'week'
        ? saveAfter
          ? 'A week passes (Saving)…'
          : 'A week passes (Not saved)…'
        : saveAfter
          ? 'Sleeping until dawn & saving…'
          : 'Sleeping until dawn (Not saved)…';
    this.emitHud();
  }

  buyHospitalMedicine(): void {
    const d = this.kingdom.data;
    if (this.guardHp >= this.guardMaxHp) {
      this.setBanner('You are already at full health.');
      this.emitHud();
      return;
    }
    if (d.gold < HOSPITAL_MEDICINE_COST) {
      this.setBanner(`Need ${HOSPITAL_MEDICINE_COST}g for Healing Medicine.`);
      this.emitHud();
      return;
    }
    d.gold -= HOSPITAL_MEDICINE_COST;
    this.guardHp = this.guardMaxHp;
    d.playerHp = this.guardMaxHp;
    this.kingdom.save();
    playCoinReward();
    this.setBanner('Drank Healing Medicine — Health fully restored!');
    this.openLandmark = 'none';
    this.emitHud();
  }

  useFreeBandage(): void {
    if (this.guardHp >= this.guardMaxHp) return;
    this.guardHp = Math.min(this.guardMaxHp, this.guardHp + 25);
    this.kingdom.data.playerHp = Math.round(this.guardHp);
    playCoinReward();
    this.setBanner('Doctor applied a basic herbal bandage (+25 HP).');
    this.openLandmark = 'none';
    this.emitHud();
  }

  buyMarketTonic(): void {
    const d = this.kingdom.data;
    if (this.guardHp >= this.guardMaxHp) {
      this.setBanner('Already at full health.');
      this.emitHud();
      return;
    }
    if (d.gold < MARKET_TONIC_COST) {
      this.setBanner(`Need ${MARKET_TONIC_COST}g for a Travel Tonic.`);
      this.emitHud();
      return;
    }
    d.gold -= MARKET_TONIC_COST;
    this.guardHp = Math.min(this.guardMaxHp, this.guardHp + 40);
    d.playerHp = Math.round(this.guardHp);
    this.kingdom.save();
    playCoinReward();
    this.setBanner('Drank Travel Tonic (+40 HP).');
    this.openLandmark = 'none';
    this.emitHud();
  }

  buyMarketTimber(): void {
    const d = this.kingdom.data;
    if (d.gold < MARKET_TIMBER_COST || d.gateHp >= d.gateMaxHp) return;
    d.gold -= MARKET_TIMBER_COST;
    this.kingdom.repairGate(50);
    playCoinReward();
    this.setBanner('Timber delivered — South Gate reinforced (+50 HP).');
    this.openLandmark = 'none';
    this.emitHud();
  }

  buyMarketElixir(): void {
    const d = this.kingdom.data;
    if (d.gold < MARKET_ELIXIR_COST || this.guardHp >= this.guardMaxHp) return;
    d.gold -= MARKET_ELIXIR_COST;
    this.guardHp = this.guardMaxHp;
    d.playerHp = this.guardMaxHp;
    this.kingdom.save();
    playCoinReward();
    this.setBanner('Drank Elixir of Vitality — Full HP restored!');
    this.openLandmark = 'none';
    this.emitHud();
  }

  buyMarketStone(): void {
    const d = this.kingdom.data;
    if (d.gold < MARKET_STONE_COST || d.gateHp >= d.gateMaxHp) return;
    d.gold -= MARKET_STONE_COST;
    this.kingdom.repairGate(110);
    playCoinReward();
    this.setBanner('Fortress Stone laid — South Gate reinforced (+110 HP).');
    this.openLandmark = 'none';
    this.emitHud();
  }

  upgradeArmor(): void {
    const d = this.kingdom.data;
    const cur = d.armorLevel ?? 1;
    if (cur >= ARMOR_MAX_LEVEL) return;
    const cost = getArmorUpgradeCost(cur);
    if (d.gold < cost) {
      this.setBanner(`Need ${cost}g to forge stronger armor.`);
      this.emitHud();
      return;
    }
    d.gold -= cost;
    d.armorLevel = cur + 1;
    this.guardMaxHp = getPlayerMaxHp(d.armorLevel);
    this.guardHp = this.guardMaxHp;
    d.playerHp = this.guardMaxHp;
    this.kingdom.save();
    playCastleExpand();
    this.setBanner(`Armor upgraded to Lv.${d.armorLevel} (Max HP ${this.guardMaxHp})!`);
    this.emitHud();
  }

  sendDiplomaticGift(id: RivalKingdomId): void {
    const res = this.kingdom.sendDiplomaticGift(id, DIPLOMACY_GIFT_COST);
    if (res.ok) playCoinReward();
    this.setBanner(res.message);
    this.emitHud();
  }

  buyTavernDrink(): void {
    const d = this.kingdom.data;
    if (d.gold < TAVERN_DRINK_COST) {
      this.setBanner(`Need ${TAVERN_DRINK_COST}g for ale & supper.`);
      this.emitHud();
      return;
    }
    d.gold -= TAVERN_DRINK_COST;
    this.guardHp = Math.min(this.guardMaxHp, this.guardHp + 15);
    d.playerHp = Math.round(this.guardHp);
    this.kingdom.advanceHours(1.0);
    playCoinReward();
    this.setBanner('Warm ale & roast bread (+1h · +15 HP).');
    this.openLandmark = 'none';
    this.emitHud();
  }

  restAtInn(): void {
    const d = this.kingdom.data;
    if (this.threatPhase !== 'peace') return;
    if (d.gold < INN_STAY_COST) {
      this.setBanner(`Need ${INN_STAY_COST}g for a room at the Inn.`);
      this.emitHud();
      return;
    }
    d.gold -= INN_STAY_COST;
    this.openLandmark = 'none';
    this.sleeping = true;
    this.sleepTimer = 0;
    this.sleepExecuted = false;
    this.sleepPendingMode = 'dawn';
    this.sleepSaveAfter = true;
    this.sleepHealAmount = 35;
    this.sleepLabel = "Resting at the Traveler's Inn (+35 HP)…";
    this.emitHud();
  }

  fireWeapon(): void {
    if (this.gameOver || this.paused || this.sleeping || this.threatPhase !== 'combat' || !this.camera) return;
    if (this.fireCooldown > 0 || this.reloadTimer > 0) return;
    if (this.ammo <= 0) {
      this.reloadAmmo();
      return;
    }

    const id = this.kingdom.data.selectedWeapon;
    if (!this.kingdom.data.unlockedWeapons[id]) return;
    const lvl = this.kingdom.data.weaponLevels[id];
    this.fireCooldown = getWeaponCooldown(id, lvl);
    this.ammo = Math.max(0, this.ammo - 1);
    if (this.ammo === 0) {
      this.reloadTimer = RELOAD_DURATION_SEC;
    }
    this.shootRecoil = 1;

    const lookDir = this.camera.getTarget().subtract(this.camera.position).normalize();
    const origin = this.camera.position.add(lookDir.scale(0.85)).add(new Vector3(0, -0.1, 0));

    let bestDir = lookDir.clone();
    let bestDot = this.isTouch ? 0.94 : 0.96;
    for (const e of this.enemies) {
      const target = e.root.position.add(new Vector3(0, e.scale * 1.02, 0));
      const toEnemy = target.subtract(origin).normalize();
      const dot = Vector3.Dot(lookDir, toEnemy);
      if (dot > bestDot) {
        bestDot = dot;
        bestDir = toEnemy;
      }
    }

    this.spawnProjectile(origin, bestDir, id, false);
    if (this.guardRig) triggerRigAttack(this.guardRig, 0.3);
    this.screenShake = id === 'crossbow' ? 0.22 : 0.1;
    playBowRelease(id !== 'longbow');
  }

  selectWeapon(id: WeaponId): void {
    if (!this.getInventoryAccessState().allowed) {
      this.setBanner('Equip weapons during combat or at the Blacksmith.');
      this.emitHud();
      return;
    }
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
    this.setBanner(`${WEAPONS[id].name} upgraded to Lv.${cur + 1}`);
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

  retryAfterDefeat(): void {
    for (const e of this.enemies) e.root.dispose(false, true);
    this.enemies = [];
    for (const p of this.projectiles) {
      p.mesh.setEnabled(false);
      this.projectilePool.push(p.mesh);
    }
    this.projectiles = [];
    for (const c of this.coins) {
      c.mesh.setEnabled(false);
      this.coinPool.push(c.mesh);
    }
    this.coins = [];
    this.pendingSpawns = [];
    this.threatPhase = 'peace';
    this.threatType = 'none';
    this.pendingThreatType = 'none';
    this.waveElapsedSec = 0;
    this.waveDurationSec = 0;
    this.waveTotalEnemies = 0;
    this.openLandmark = 'none';
    this.inventoryOpen = false;
    this.gameOver = false;
    this.guardHp = this.guardMaxHp;
    this.guardPos.set(0, 0, 14.5);
    this.guardYaw = Math.PI;
    this.syncWeaponMesh();
    this.applyLockedCameraMode('peace');
    this.kingdom.resetAfterDefeat();
    this.setBanner('The gate is rebuilt. Peace returns to Myrenthia.');
    this.emitHud();
  }

  setTouchMove(x: number, y: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveY = Math.max(-1, Math.min(1, y));
  }

  beginCameraOrbit(): void {
    if (this.introPhase !== 'gameplay' || this.threatPhase === 'combat' || this.sleeping || this.paused) return;
    this.camLookDragging = true;
  }

  orbitCameraTouch(dx: number, dy: number): void {
    if (this.introPhase !== 'gameplay' || this.threatPhase === 'combat' || this.sleeping || this.paused) return;
    this.camLookDragging = true;
    this.camLookOffsetYaw -= dx * 0.0068;
    this.camLookOffsetPitch = Math.max(-0.78, Math.min(0.2, this.camLookOffsetPitch - dy * 0.0052));
  }

  endCameraOrbit(): void {
    this.camLookDragging = false;
  }

  setWaypoint(id: MapLocationId | null): void {
    this.activeWaypoint = id;
    if (id) {
      const loc = MAP_LOCATIONS.find((l) => l.id === id);
      if (loc) this.setBanner(`Guiding to ${loc.name}`);
    }
    this.emitHud();
  }

  clearWaypoint(): void {
    this.activeWaypoint = null;
    this.emitHud();
  }

  skipIntro(): void {
    if (this.introPhase === 'intro') {
      this.beginIntroTransition();
    }
  }

  setTouchDevice(active: boolean): void {
    this.isTouch = active;
  }

  lookTouch(dx: number, dy: number): void {
    if (this.threatPhase !== 'combat') return;
    this.fpvYaw += dx * 0.0052;
    this.fpvPitch = Math.max(-0.55, Math.min(0.62, this.fpvPitch - dy * 0.0044));
  }

  setPaused(paused: boolean): void {
    if (this.introPhase !== 'gameplay' || this.sleeping) return;
    this.paused = paused;
    if (paused) {
      this.inventoryOpen = false;
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.camLookDragging = false;
      this.dragLookActive = false;
      this.pointerDown = null;
    }
    this.emitHud();
  }

  // ===== Hidden Developer Cheat Drawer Actions (preserve holster & inventory gate rules) =====

  devAddGold(amount: number): void {
    const delta = Math.round(amount);
    if (!Number.isFinite(delta)) return;
    this.kingdom.data.gold = Math.max(0, this.kingdom.data.gold + delta);
    this.kingdom.save();
    this.setBanner(`[DEV] Gold ${delta >= 0 ? `+${delta}` : delta}g (${this.kingdom.data.gold}g)`);
    this.emitHud();
  }

  devSetGold(amount: number): void {
    if (!Number.isFinite(amount)) return;
    this.kingdom.data.gold = Math.max(0, Math.floor(amount));
    this.kingdom.save();
    this.setBanner(`[DEV] Gold set to ${this.kingdom.data.gold}g`);
    this.emitHud();
  }

  devMaxQuiver(): void {
    this.kingdom.data.quiverLevel = QUIVER_MAX_LEVEL;
    this.maxAmmo = getMaxAmmo(QUIVER_MAX_LEVEL);
    this.ammo = this.maxAmmo;
    this.reloadTimer = 0;
    this.kingdom.save();
    this.setBanner(`[DEV] Quiver maxed to Lv.${QUIVER_MAX_LEVEL} (${this.maxAmmo} bolts)`);
    this.emitHud();
  }

  devUnlockAndMaxWeapons(): void {
    const d = this.kingdom.data;
    for (let i = 0; i < WEAPON_ORDER.length; i += 1) {
      const id = WEAPON_ORDER[i];
      d.unlockedWeapons[id] = true;
      d.weaponLevels[id] = WEAPONS[id].maxLevel;
    }
    this.syncWeaponMesh();
    this.kingdom.save();
    this.setBanner('[DEV] All weapons unlocked & maxed');
    this.emitHud();
  }

  devRefillAmmo(): void {
    this.maxAmmo = getMaxAmmo(this.kingdom.data.quiverLevel ?? 1);
    this.ammo = this.maxAmmo;
    this.reloadTimer = 0;
    this.setBanner(`[DEV] Ammo refilled (${this.ammo}/${this.maxAmmo})`);
    this.emitHud();
  }

  devFullHeal(): void {
    this.guardHp = this.guardMaxHp;
    this.kingdom.data.playerHp = this.guardMaxHp;
    this.damageFlash = 0;
    this.kingdom.save();
    this.setBanner(`[DEV] Full heal (${this.guardHp}/${this.guardMaxHp} HP)`);
    this.emitHud();
  }

  devRepairGate(): void {
    const d = this.kingdom.data;
    d.gateHp = d.gateMaxHp;
    this.kingdom.save();
    this.setBanner(`[DEV] Gate repaired (${d.gateHp}/${d.gateMaxHp} HP)`);
    this.emitHud();
  }

  devAdvanceHours(hours: number): void {
    const tick = this.kingdom.advanceHours(hours);
    this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
    this.handleKingdomTick(tick);
    this.setBanner(`[DEV] Time +${hours}h · ${this.kingdom.clockText} (${this.kingdom.season} Day ${this.kingdom.dayOfMonth})`);
    this.emitHud();
  }

  devAdvanceDays(days: number): void {
    const tick = this.kingdom.advanceDays(days);
    this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
    this.handleKingdomTick(tick);
    this.setBanner(`[DEV] +${days} day · Year ${this.kingdom.year} ${this.kingdom.season} Day ${this.kingdom.dayOfMonth}`);
    this.emitHud();
  }

  devJumpTimeOfDay(period: 'dawn' | 'dusk' | 'night'): void {
    const target = period === 'dawn' ? 6.25 : period === 'dusk' ? 18.25 : 22.5;
    this.kingdom.setHourOfDay(target);
    this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
    if (this.festivalGroup) {
      this.festivalGroup.setEnabled(Boolean(this.kingdom.getActiveFestivalName()));
    }
    this.setBanner(`[DEV] Jumped to ${this.kingdom.timePeriod} (${this.kingdom.clockText})`);
    this.emitHud();
  }

  devSetSeason(season: Season): void {
    this.kingdom.setSeason(season);
    this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
    if (this.festivalGroup) {
      this.festivalGroup.setEnabled(Boolean(this.kingdom.getActiveFestivalName()));
    }
    this.setBanner(`[DEV] Season set to ${season}`);
    this.emitHud();
  }

  devSetCastleTier(tier: number): void {
    const applied = this.kingdom.setCastleTier(tier);
    this.activeTier = applied;
    this.applyTierVisibility(applied, true);
    this.syncAlliedGuards();
    this.syncCitizens();
    if (!this.activeInterior) {
      const spec = getCastleTierSpec(applied);
      this.guardPos.x = Math.max(-spec.boundsHalfW + 1.5, Math.min(spec.boundsHalfW - 1.5, this.guardPos.x));
      this.guardPos.z = Math.max(spec.boundsMinZ + 1.5, Math.min(KINGDOM_LAYOUT.innerMaxZ - 0.5, this.guardPos.z));
      this.guardPos.y = this.getFloorHeight(this.guardPos.x, this.guardPos.z);
    }
    this.setBanner(`[DEV] Castle Tier ${applied}: ${getCastleTierSpec(applied).name}`);
    this.emitHud();
  }

  devTriggerWave(kind: 'monsters' | 'invasion'): void {
    if (this.introPhase !== 'gameplay' || this.sleeping || this.respawning) return;
    if (this.threatPhase === 'combat') {
      this.clearAllCombatEntities();
      this.threatPhase = 'peace';
      this.threatType = 'none';
      this.syncWeaponMesh();
    } else if (this.threatPhase === 'victory') {
      this.victorySummary = null;
      this.threatPhase = 'peace';
      this.threatType = 'none';
      this.syncWeaponMesh();
    } else if (this.threatPhase === 'warning') {
      this.pendingThreatType = kind;
      if (kind === 'invasion' && !this.kingdom.data.activeRivalId) {
        this.kingdom.data.activeRivalId = RIVAL_ORDER[Math.floor(Math.random() * RIVAL_ORDER.length)];
      }
      this.goToPost();
      return;
    }
    const rivalId =
      kind === 'invasion'
        ? this.kingdom.data.activeRivalId ?? RIVAL_ORDER[Math.floor(Math.random() * RIVAL_ORDER.length)]
        : null;
    this.gameOver = false;
    this.triggerThreatWarning(kind, rivalId);
  }

  devClearWaveVictory(): void {
    if (this.threatPhase !== 'combat' && this.threatPhase !== 'warning') {
      this.setBanner('[DEV] No active wave or warning to clear');
      this.emitHud();
      return;
    }
    const finishedThreat: ThreatType = this.threatType === 'none' ? 'monsters' : this.threatType;
    this.clearAllCombatEntities();
    const rivalName =
      finishedThreat === 'invasion' && this.kingdom.data.activeRivalId
        ? RIVAL_KINGDOMS[this.kingdom.data.activeRivalId].name
        : null;
    const baseBonusGold = finishedThreat === 'invasion' ? 140 : 60;
    const mutGoldMult = WAVE_MUTATORS[this.activeMutatorId].goldBonusMult;
    const bonusGold = Math.round(baseBonusGold * mutGoldMult);
    const realmBonus = finishedThreat === 'invasion' ? 220 : 80;
    const daysPassed = finishedThreat === 'invasion' ? 2 : 1;
    this.kingdom.recordThreatCleared(finishedThreat, bonusGold, realmBonus);
    const victoryTick = this.kingdom.advanceAfterVictory(daysPassed);
    if (victoryTick.tierExpanded !== null && victoryTick.tierExpanded !== this.activeTier) {
      this.activeTier = victoryTick.tierExpanded;
      this.applyTierVisibility(this.activeTier, true);
      this.syncAlliedGuards();
      this.syncCitizens();
    } else {
      this.syncCitizens();
    }
    this.pendingThreatType = 'none';
    this.threatPhase = 'victory';
    this.threatType = 'none';
    this.inventoryOpen = false;
    this.gameOver = false;
    this.syncWeaponMesh();
    this.waveElapsedSec = 0;
    this.waveDurationSec = 0;
    this.waveTotalEnemies = 0;
    this.victorySummary = {
      threatType: finishedThreat,
      rivalName,
      waveNumber: this.kingdom.data.waveNumber,
      bonusGold,
      bossBonusGold: this.waveBossBonusEarned,
      realmBonus,
      dayAdvanced: daysPassed,
      tierExpanded: victoryTick.tierExpanded,
    };
    playCoinReward();
    this.guardPos.set(0, 0, 14.5);
    this.guardYaw = Math.PI;
    this.applyLockedCameraMode('peace');
    this.setBanner(`[DEV] Wave cleared — Victory (+${bonusGold}g)`);
    this.emitHud();
  }

  devToggleAutoSave(): void {
    const next = !this.kingdom.isAutoSaveEnabled;
    this.kingdom.setAutoSaveEnabled(next);
    this.setBanner(`[DEV] Auto-Save ${next ? 'ON' : 'OFF'}`);
    this.emitHud();
  }

  devForceSave(): void {
    this.kingdom.forceSave();
    this.setBanner('[DEV] Save written manually');
    this.emitHud();
  }

  devResetSave(): void {
    const fresh = resetMyrenthiaSave();
    this.kingdom.replaceState(fresh);
    this.kingdom.setAutoSaveEnabled(true);
    this.clearAllCombatEntities();
    if (this.activeInterior) {
      this.interiors?.rooms.get(this.activeInterior)?.setEnabled(false);
      this.activeInterior = null;
      this.interiorLight?.setEnabled(false);
      this.showcase?.setActiveInterior(false);
    }
    this.pendingThreatType = 'none';
    this.threatPhase = 'peace';
    this.threatType = 'none';
    this.victorySummary = null;
    this.openLandmark = 'none';
    this.releaseDialogueNpc();
    this.inventoryOpen = false;
    this.gameOver = false;
    this.respawning = false;
    this.damageFlash = 0;
    this.activeTier = fresh.castleTier;
    this.guardMaxHp = getPlayerMaxHp(fresh.armorLevel ?? 1);
    this.guardHp = this.guardMaxHp;
    this.maxAmmo = getMaxAmmo(fresh.quiverLevel ?? 1);
    this.ammo = this.maxAmmo;
    this.reloadTimer = 0;
    this.activeWaypoint = null;
    this.guardPos.set(0, 0, 14.5);
    this.guardYaw = Math.PI;
    this.applyTierVisibility(this.activeTier, false);
    this.syncAlliedGuards();
    this.syncCitizens();
    this.syncWeaponMesh();
    this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
    this.applyLockedCameraMode('peace');
    this.oilCooldown = 0;
    this.oilActiveTimer = 0;
    this.weatherOverride = null;
    this.mutatorOverride = null;
    this.activeMutatorId = 'none';
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.setBanner('[DEV] Save reset to Day 1 · Tier 1');
    this.emitHud();
  }

  // ===== Prompt 9: Wall Defenses, Rain Visuals & Dev Test Hooks =====

  private buildWallDefenses(scene: Scene): void {
    const mats = this.mats;
    if (!mats) return;

    const oilMat = new StandardMaterial('mat-boiling-oil', scene);
    oilMat.diffuseColor = new Color3(0.24, 0.11, 0.03);
    oilMat.emissiveColor = new Color3(0.85, 0.32, 0.06);
    oilMat.alpha = 0.85;
    oilMat.freeze();
    this.oilMat = oilMat;

    [-9, 0, 9].forEach((ox, idx) => {
      const pool = MeshBuilder.CreateCylinder(`oil-pool-${idx}`, {diameter: 7.4, height: 0.12, tessellation: 10}, scene);
      pool.position.set(ox, 0.08, 36.6);
      pool.material = oilMat;
      pool.setEnabled(false);
      this.oilPoolMeshes.push(pool);
    });

    const tipMat = new StandardMaterial('mat-turret-tip', scene);
    tipMat.emissiveColor = new Color3(1.0, 0.72, 0.25);
    tipMat.disableLighting = true;
    tipMat.freeze();
    this.turretTipMat = tipMat;

    for (let i = 0; i < WALL_DEFENSE_SLOTS.length; i += 1) {
      const spec = WALL_DEFENSE_SLOTS[i];
      const root = new TransformNode(`turret-${spec.id}`, scene);
      root.position.set(spec.x, spec.y, spec.z);

      const base = MeshBuilder.CreateCylinder(`turret-base-${spec.id}`, {diameterTop: 1.0, diameterBottom: 1.35, height: 0.9, tessellation: 6}, scene);
      base.position.y = 0.45;
      base.material = mats.timberDark;
      base.parent = root;

      const yawPivot = new TransformNode(`turret-yaw-${spec.id}`, scene);
      yawPivot.position.y = 1.05;
      yawPivot.parent = root;

      const stock = MeshBuilder.CreateBox(`turret-stock-${spec.id}`, {width: 0.32, height: 0.24, depth: 1.9}, scene);
      stock.position.z = 0.45;
      stock.material = mats.timber;
      stock.parent = yawPivot;

      const prod = MeshBuilder.CreateBox(`turret-prod-${spec.id}`, {width: 1.95, height: 0.16, depth: 0.2}, scene);
      prod.position.set(0, 0.05, 1.05);
      prod.material = mats.goldMetal;
      prod.parent = yawPivot;

      const tipGlow = MeshBuilder.CreateSphere(`turret-tip-${spec.id}`, {diameter: 0.28, segments: 5}, scene);
      tipGlow.position.set(0, 0.08, 1.42);
      tipGlow.material = tipMat;
      tipGlow.setEnabled(false);
      tipGlow.parent = yawPivot;
      this.glowMeshes.add(tipGlow);

      root.setEnabled(this.activeTier >= spec.minTier);
      this.turrets.push({
        spec,
        root,
        yawPivot,
        tipGlow,
        cooldown: 0.6 + i * 0.25,
        ammo: spec.magSize,
        reloadTimer: 0,
        telegraphTimer: 0,
        targetEnemyId: -1,
      });
    }
  }

  private buildRainStreaks(scene: Scene): void {
    const group = new TransformNode('weather-rain', scene);
    const mat = new StandardMaterial('mat-rain-streak', scene);
    mat.emissiveColor = new Color3(0.72, 0.84, 0.98);
    mat.alpha = 0.42;
    mat.disableLighting = true;
    mat.freeze();
    this.rainMat = mat;

    const count = this.isTouch ? 16 : 28;
    for (let i = 0; i < count; i += 1) {
      const m = MeshBuilder.CreateBox(`rain-${i}`, {width: 0.025, height: 1.05, depth: 0.025}, scene);
      m.material = mat;
      m.rotation.z = 0.16;
      m.parent = group;
      this.rainStreaks.push({
        mesh: m,
        ox: ((i * 73) % 28) - 14,
        oy: (i * 19) % 14,
        oz: ((i * 37) % 24) - 12,
        speed: 18 + (i % 5) * 3.2,
      });
    }
    group.setEnabled(false);
    this.rainGroup = group;
  }

  private updateRainVisuals(dt: number): void {
    if (!this.rainGroup || !this.camera) return;
    const show = this.weather === 'rain' && !this.activeInterior;
    this.rainGroup.setEnabled(show);
    if (!show) return;
    const cx = this.camera.globalPosition.x;
    const cy = this.camera.globalPosition.y;
    const cz = this.camera.globalPosition.z;
    for (let i = 0; i < this.rainStreaks.length; i += 1) {
      const s = this.rainStreaks[i];
      s.oy -= s.speed * dt;
      if (s.oy < -4) s.oy += 14;
      s.mesh.position.set(cx + s.ox, cy + s.oy, cz + s.oz);
    }
  }

  triggerGateOilDrop(auto = false): void {
    if (this.threatPhase !== 'combat' || this.paused || this.gameOver || this.sleeping) return;
    if (this.oilCooldown > 0) return;

    this.oilCooldown = GATE_OIL_DROP_CONFIG.cooldownSec;
    this.oilActiveTimer = GATE_OIL_DROP_CONFIG.burnDurationSec;
    for (let i = 0; i < this.oilPoolMeshes.length; i += 1) {
      this.oilPoolMeshes[i].setEnabled(true);
    }
    playGateImpact();
    this.screenShake = Math.max(this.screenShake, 0.35);

    let hits = 0;
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      if (e.isAerial) continue;
      const inZone =
        (e.behavior === 'climbing' || e.wallReached) ||
        (Math.abs(e.root.position.x) <= GATE_OIL_DROP_CONFIG.halfWidthX &&
          e.root.position.z >= GATE_OIL_DROP_CONFIG.minZ &&
          e.root.position.z <= GATE_OIL_DROP_CONFIG.maxZ);
      if (!inZone) continue;

      const mult =
        e.kind === 'hulker'
          ? GATE_OIL_DROP_CONFIG.hulkerMult
          : e.isClimber
            ? GATE_OIL_DROP_CONFIG.climberMult
            : 1.0;
      const dmg = Math.round(GATE_OIL_DROP_CONFIG.baseDamage * mult);
      e.hp -= dmg;
      e.oilBurnTimer = GATE_OIL_DROP_CONFIG.burnDurationSec;
      e.oilSlowTimer = GATE_OIL_DROP_CONFIG.burnDurationSec;
      e.oilTickAccum = 0;
      e.hpBarFill.scaling.x = Math.max(0.01, e.hp / e.maxHp);
      this.spawnBurst(
        new Vector3(e.root.position.x, e.root.position.y + e.scale, e.root.position.z),
        new Color3(1.0, 0.44, 0.1),
        6,
      );
      hits += 1;

      if (e.hp <= 0) {
        const center = new Vector3(e.root.position.x, e.root.position.y + e.scale, e.root.position.z);
        this.spawnCoinDrop(center);
        this.kingdom.recordEnemyKill(e.gold);
        this.disposeEnemy(e);
        this.enemies.splice(i, 1);
      }
    }
    this.setBanner(
      auto
        ? `Gate cauldron auto-poured! Scorched ${hits} raiders.`
        : hits > 0
          ? `Boiling oil poured! Scorched ${hits} raiders.`
          : 'Boiling oil poured along the gate!',
    );
    this.emitHud();
  }

  private updateWallDefenses(dt: number): void {
    if (this.oilCooldown > 0) {
      this.oilCooldown = Math.max(0, this.oilCooldown - dt);
    }
    if (this.oilActiveTimer > 0) {
      this.oilActiveTimer = Math.max(0, this.oilActiveTimer - dt);
      if (this.oilActiveTimer <= 0) {
        for (let i = 0; i < this.oilPoolMeshes.length; i += 1) {
          this.oilPoolMeshes[i].setEnabled(false);
        }
      }
    }

    if (this.threatPhase !== 'combat' || this.enemies.length === 0) {
      for (let i = 0; i < this.turrets.length; i += 1) {
        this.turrets[i].tipGlow.setEnabled(false);
        this.turrets[i].telegraphTimer = 0;
      }
      return;
    }

    // Autonomous gate oil cauldron trigger when climbers/raiders breach the gate threshold.
    if (this.oilCooldown <= 0 && !this.paused && !this.gameOver && !this.sleeping) {
      let gateThreatCount = 0;
      let hulkerAtGate = false;
      for (let i = 0; i < this.enemies.length; i += 1) {
        const e = this.enemies[i];
        if (e.isAerial) continue;
        const inZone =
          e.behavior === 'climbing' ||
          e.wallReached ||
          (Math.abs(e.root.position.x) <= GATE_OIL_DROP_CONFIG.halfWidthX &&
            e.root.position.z >= GATE_OIL_DROP_CONFIG.minZ &&
            e.root.position.z <= GATE_OIL_DROP_CONFIG.maxZ);
        if (!inZone) continue;
        gateThreatCount += 1;
        if (e.kind === 'hulker' || e.kind === 'boss') {
          hulkerAtGate = true;
          break;
        }
      }
      if (hulkerAtGate || gateThreatCount >= 2) {
        this.triggerGateOilDrop(true);
      }
    }

    for (let i = 0; i < this.turrets.length; i += 1) {
      const t = this.turrets[i];
      if (this.activeTier < t.spec.minTier) continue;

      if (t.reloadTimer > 0) {
        t.reloadTimer = Math.max(0, t.reloadTimer - dt);
        t.tipGlow.setEnabled(false);
        if (t.reloadTimer === 0) {
          t.ammo = t.spec.magSize;
        }
        continue;
      }

      if (t.telegraphTimer > 0) {
        t.telegraphTimer -= dt;
        t.tipGlow.setEnabled(true);
        const pulse = 0.85 + Math.sin(this.elapsed * 32) * 0.25;
        t.tipGlow.scaling.setAll(pulse);
        if (t.telegraphTimer <= 0) {
          let target = this.enemies.find((en) => en.id === t.targetEnemyId);
          if (!target) target = this.enemies[0];
          if (target) {
            this.turretOriginScratch.set(t.spec.x, t.spec.y + 1.15, t.spec.z + 1.0);
            this.turretTargetScratch.set(
              target.root.position.x,
              target.root.position.y + target.scale * 1.1,
              target.root.position.z,
            );
            this.turretTargetScratch.subtractToRef(this.turretOriginScratch, this.turretDirScratch);
            t.yawPivot.rotation.y = Math.atan2(this.turretDirScratch.x, this.turretDirScratch.z);
            this.spawnProjectile(
              this.turretOriginScratch,
              this.turretDirScratch,
              'arbalest',
              true,
              t.spec.damage,
              t.spec.projectileSpeed,
            );
            t.ammo = Math.max(0, t.ammo - 1);
            if (t.ammo === 0) {
              t.reloadTimer = t.spec.reloadSec;
            }
          }
          t.tipGlow.setEnabled(false);
          t.cooldown = t.spec.cooldownSec;
        }
        continue;
      }

      t.cooldown -= dt;
      if (t.cooldown > 0) continue;

      let best: EnemyEntity | null = null;
      let bestScore = Infinity;
      const rangeSq = t.spec.range * t.spec.range;
      for (let j = 0; j < this.enemies.length; j += 1) {
        const e = this.enemies[j];
        const dx = e.root.position.x - t.spec.x;
        const dz = e.root.position.z - t.spec.z;
        const dSq = dx * dx + dz * dz;
        if (dSq > rangeSq) continue;
        const preferred = t.spec.preferredRoles.includes(e.kind);
        const score = dSq * (preferred ? 0.55 : 1.0);
        if (score < bestScore) {
          bestScore = score;
          best = e;
        }
      }
      if (best) {
        t.targetEnemyId = best.id;
        t.telegraphTimer = 0.35;
        this.turretTargetScratch.set(best.root.position.x - t.spec.x, 0, best.root.position.z - t.spec.z);
        t.yawPivot.rotation.y = Math.atan2(this.turretTargetScratch.x, this.turretTargetScratch.z);
      } else {
        t.cooldown = 0.25;
      }
    }
  }

  devSetWeather(override: WeatherState | null): void {
    this.weatherOverride = override;
    this.applyTimeAndSeasonLighting(this.kingdom.hourOfDay);
    this.setBanner(`[DEV] Weather: ${override ? override.toUpperCase() : 'AUTO'}`);
    this.emitHud();
  }

  devSetMutator(override: WaveMutatorId | null): void {
    this.mutatorOverride = override;
    if (override) {
      this.activeMutatorId = override;
    }
    this.setBanner(`[DEV] Wave Mutator: ${override ? WAVE_MUTATORS[override].name : 'AUTO'}`);
    this.emitHud();
  }

  devResetOilCooldown(): void {
    this.oilCooldown = 0;
    this.setBanner('[DEV] Gate Oil cooldown reset');
    this.emitHud();
  }

  private emitHud(): void {
    const d = this.kingdom.data;
    const tierSpec = getCastleTierSpec(d.castleTier);
    const maxCd = getWeaponCooldown(d.selectedWeapon, d.weaponLevels[d.selectedWeapon]);
    let waypointDistance = 0;
    if (this.activeWaypoint) {
      const loc = MAP_LOCATIONS.find((l) => l.id === this.activeWaypoint);
      if (loc) {
        waypointDistance = Math.round(Math.hypot(loc.x - this.guardPos.x, loc.z - this.guardPos.z));
      }
    }

    const invAccess = this.getInventoryAccessState();
    if (!invAccess.allowed && this.inventoryOpen) {
      this.inventoryOpen = false;
    }
    const nextTier = getCastleTierSpec(d.castleTier + 1);
    const hasNextTier = nextTier.tier > d.castleTier;
    const activeRid = d.activeRivalId ?? null;
    this.onHud({
      totalHours: d.totalHours,
      day: this.kingdom.day,
      week: this.kingdom.week,
      month: this.kingdom.month,
      year: this.kingdom.year,
      dayOfMonth: this.kingdom.dayOfMonth,
      season: this.kingdom.season,
      hourOfDay: this.kingdom.hourOfDay,
      timePeriod: this.kingdom.timePeriod,
      clockText: this.kingdom.clockText,
      playerHp: Math.round(this.guardHp),
      playerMaxHp: this.guardMaxHp,
      armorLevel: d.armorLevel ?? 1,
      damageFlash: this.damageFlash,
      gateHp: Math.round(d.gateHp),
      gateMaxHp: d.gateMaxHp,
      gold: d.gold,
      selectedWeapon: d.selectedWeapon,
      weaponLevels: {...d.weaponLevels},
      unlockedWeapons: {...d.unlockedWeapons},
      weaponCooldownRatio: Math.max(0, Math.min(1, this.fireCooldown / maxCd)),
      ammo: this.ammo,
      maxAmmo: this.maxAmmo,
      reloading: this.reloadTimer > 0,
      quiverLevel: d.quiverLevel ?? 1,
      castleTier: d.castleTier,
      castleName: tierSpec.name,
      nextTierName: hasNextTier ? nextTier.name : null,
      nextTierTreasuryCost: hasNextTier ? nextTier.treasuryCost : null,
      nextTierFoodReq: hasNextTier ? nextTier.foodReq : null,
      boundsHalfW: tierSpec.boundsHalfW,
      boundsMinZ: tierSpec.boundsMinZ,
      population: d.population,
      citizensVisible: this.citizens.length,
      treasury: d.treasury,
      food: d.food,
      garrisonGuards: this.guards.length,
      festivalName: this.kingdom.getActiveFestivalName(),
      nextFestivalText: this.kingdom.getNextFestivalText(),
      waveNumber: d.waveNumber,
      wavesWon: d.wavesWon,
      warsWon: d.warsWon,
      totalKills: d.totalKills,
      threatPhase: this.threatPhase,
      threatType: this.threatType,
      activeRivalId: activeRid,
      activeRivalName: activeRid ? RIVAL_KINGDOMS[activeRid].name : null,
      rivalKingdoms: {...this.kingdom.rivalStates},
      waveElapsedSec: Math.round(this.waveElapsedSec),
      waveDurationSec: this.waveDurationSec,
      waveTotalEnemies: this.waveTotalEnemies,
      enemiesRemaining: this.enemies.length + this.pendingSpawns.length,
      activeInterior: this.activeInterior,
      nearDoorBuilding: this.getNearbyDoorBuilding(),
      nearExitDoor: this.isNearExitDoor(),
      nearbyLandmark: this.getNearbyLandmark(),
      openLandmark: this.openLandmark,
      dialogueSpeaker: this.dialogueSpeaker,
      dialogueLine: this.dialogueLine,
      dialogueIndex: this.dialogueIndex,
      dialogueTotal: this.dialogueLines.length,
      activeBark: this.activeBark,
      barksMuted: this.barksMuted,
      victorySummary: this.victorySummary,
      playerX: this.activeInterior ? INTERIOR_SPECS[this.activeInterior].doorX : this.guardPos.x,
      playerZ: this.activeInterior ? INTERIOR_SPECS[this.activeInterior].doorZ : this.guardPos.z,
      playerYaw: this.guardYaw,
      activeWaypoint: this.activeWaypoint,
      waypointDistance,
      sleeping: this.sleeping,
      sleepLabel: this.sleepLabel,
      respawning: this.respawning,
      respawnLostGold: this.respawnLostGold,
      gameOver: this.gameOver,
      banner: this.bannerMessage,
      webglError: this.webglError,
      paused: this.paused,
      inventoryOpen: this.inventoryOpen,
      inventoryAllowed: invAccess.allowed,
      inventoryLockReason: invAccess.reason,
      autoSaveEnabled: this.kingdom.isAutoSaveEnabled,
      weather: this.weather,
      weatherOverride: this.weatherOverride,
      oilCooldownRemaining: Number(this.oilCooldown.toFixed(1)),
      oilCooldownMax: GATE_OIL_DROP_CONFIG.cooldownSec,
      activeTurrets: this.turrets.filter((t) => this.activeTier >= t.spec.minTier).length,
      activeMutatorId: this.activeMutatorId,
      activeMutatorName: WAVE_MUTATORS[this.activeMutatorId].name,
      activeMutatorDesc: WAVE_MUTATORS[this.activeMutatorId].shortDesc,
      mutatorOverride: this.mutatorOverride,
      introPhase: this.introPhase,
    });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.kingdom.data.playerHp = Math.round(this.guardHp);
    this.kingdom.save();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.clearAllCombatEntities();
    Object.values(this.rivalBodyMats).forEach((m) => m?.dispose());
    Object.values(this.rivalBannerMats).forEach((m) => m?.dispose());
    for (const a of this.enemyAttacks) a.mesh.dispose();
    this.enemyAttacks = [];
    this.enemyAttackMat?.dispose();
    this.oilMat?.dispose();
    this.turretTipMat?.dispose();
    this.rainMat?.dispose();
    this.interiors?.dispose();
    this.showcase?.dispose();
    this.showcase = null;
    this.dustBurst?.dispose();
    this.dustBurst = null;
    this.aoMat?.dispose();
    this.aoMat = null;
    for (const ps of this.particleSystems) ps.dispose();
    this.particleSystems = [];
    this.glowLayer?.dispose();
    this.shadowGen?.dispose();
    this.fortressAssets?.dispose();
    this.fortressAssets = null;
    this.meadowAssets?.dispose();
    this.meadowAssets = null;
    this.alpineAssets?.dispose();
    this.alpineAssets = null;
    this.cottageAssets?.dispose();
    this.cottageAssets = null;
    this.mats?.dispose();
    this.scene?.dispose();
    this.engine?.dispose();
  }
}
