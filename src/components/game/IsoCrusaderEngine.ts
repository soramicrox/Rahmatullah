import {
  EXTREME_POWERS,
  MARKET_PRICES,
  MARKET_WEAPON_PRICES,
  START_CONDITION_RESOURCES,
  START_CONDITION_WEAPONS,
  TILE_H,
  TILE_W,
  canAfford,
  canAffordWeapons,
  generateIsoMap,
  getAiLordById,
  getBuildingById,
  getFactionById,
  getMapById,
  getPowerById,
  getRationLevelById,
  getTaxRateById,
  getUnitById,
  markTrailMissionComplete,
  recordMatchResult,
  type AiLordDefinition,
  type BuildingType,
  type CommandStance,
  type ExtremePowerId,
  type GamePhase,
  type GameSpeed,
  type GraphicsQuality,
  type GridTile,
  type IsoHudSnapshot,
  type IsoMapLayout,
  type MapId,
  type MatchSummary,
  type PlayerSlotConfig,
  type RationLevelId,
  type Resources,
  type SkirmishConfig,
  type SlotHudSummary,
  type TaxRateId,
  type ToolMode,
  type TradeResource,
  type UnitType,
  type WeaponStock,
  type WeaponType,
} from './isoData';
import type {SerializedMatchState} from './gameProfiles';
import {
  buildIsoSpriteAtlas,
  drawBuildingSprite,
  drawKeepSprite,
  drawOutpostSprite,
  drawPeasantSprite,
  drawUnitSprite,
  type IsoSpriteAtlas,
  type WallNeighbors,
  type WorkerCarryType,
} from './IsoSpriteAtlas';
import {SoundFX} from './SoundFX';

interface SlotState {
  config: PlayerSlotConfig;
  name: string;
  team: number;
  primaryHex: string;
  secondaryHex: string;
  bannerHex: string;
  isHuman: boolean;
  lord: AiLordDefinition | null;
  keepCol: number;
  keepRow: number;
  keepHp: number;
  keepMaxHp: number;
  alive: boolean;
  resources: Resources;
  aiBuildTimer: number;
  aiTrainTimer: number;
  aiAttackTimer: number;
  aiWallRingBuilt: number;
  aiPhase: number;
}

interface BuildingEntity {
  id: number;
  slotIndex: number;
  team: number;
  type: BuildingType;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
}

interface OutpostEntity {
  id: number;
  col: number;
  row: number;
  ownerSlot: number | null;
  team: number; // 0 = neutral
  hp: number;
  maxHp: number;
  spawnTimer: number;
  spawnInterval: number;
}

interface WorkerEntity {
  id: number;
  slotIndex: number;
  buildingId: number;
  workCol: number;
  workRow: number;
  outputType:
    | 'wood'
    | 'stone'
    | 'iron'
    | 'apple'
    | 'wheat'
    | 'flour'
    | 'bread'
    | 'bow'
    | 'spear'
    | 'sword_armor';
  yieldAmount: number;
  col: number;
  row: number;
  targetCol: number;
  targetRow: number;
  state: 'to_work' | 'gathering' | 'to_depot' | 'to_stockpile' | 'crafting';
  carry: WorkerCarryType;
  timer: number;
  bob: number;
  hasRaw?: boolean;
}

interface UnitEntity {
  id: number;
  slotIndex: number;
  team: number;
  type: UnitType;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  damage: number;
  range: number;
  speed: number;
  attackCooldown: number;
  attackTimer: number;
  hitFlash: number;
  attackAnim: number;
  bob: number;
  selected: boolean;
  orderCol: number | null;
  orderRow: number | null;
  focusTargetType: 'unit' | 'building' | 'outpost' | 'keep' | null;
  focusTargetId: number | null;
  garrisonBuildingId: number | null;
  elevationPx: number;
}

interface ProjectileEntity {
  kind: 'arrow' | 'boulder' | 'fire';
  slotIndex: number;
  team: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  speed: number;
  damage: number;
  splashRadius: number;
  buildingDamageMult: number;
  arcHeight: number;
}

interface ParticleEntity {
  kind: 'ring' | 'spark' | 'text';
  x: number; // grid col
  y: number; // grid row
  z: number; // height px
  color: string;
  life: number;
  maxLife: number;
  size: number;
  text?: string;
}

interface TrainingOrder {
  type: UnitType;
  remaining: number;
  total: number;
}

const DEFAULT_KEEP_HP = 1500;
const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;

function rafYield(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

export interface EngineBootOptions {
  prewarmedAtlas?: IsoSpriteAtlas | null;
  prewarmedMapId?: MapId | null;
  ownsAtlas?: boolean;
}

export class IsoCrusaderEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapTerrainCanvas: HTMLCanvasElement | null = null;
  private config: SkirmishConfig;
  private onHudUpdate: (snapshot: IsoHudSnapshot) => void;
  private sound = new SoundFX();

  private atlas: IsoSpriteAtlas | null = null;
  private ownsAtlas = true;
  private prewarmedAtlas: IsoSpriteAtlas | null = null;
  private prewarmedMapId: MapId | null = null;
  private mapLayout: IsoMapLayout;
  private size: number;
  private walkableGrid: Uint8Array | null = null;

  private phase: GamePhase = 'loading';
  private paused = false;
  private gameSpeed: GameSpeed = 1;
  private graphicsQuality: GraphicsQuality = 'high';
  private pendingOutcome: {victory: boolean; timer: number; fxTimer: number; col: number; row: number} | null = null;
  private rafId = 0;
  private lastFrameTime = 0;
  private elapsedTime = 0;
  private hudEmitTimer = 0;
  private disposed = false;

  // Viewport & Camera (world iso pixels)
  private viewW = 1;
  private viewH = 1;
  private dpr = 1;
  private camX = 0;
  private camY = 0;
  private zoom = 0.92;
  private initialZoomApplied = false;
  private resizeObserver: ResizeObserver | null = null;

  // Input / Gestures
  private keysPressed = new Set<string>();
  private pointers = new Map<number, {x: number; y: number}>();
  private pointerDownPos: {x: number; y: number; moved: boolean; button: number; pointerType: string} | null = null;
  private lastPinchDist = 0;
  private hoverTile: {col: number; row: number} | null = null;

  // Touch Gesture State Machine (1-finger pan, 2-finger pinch, Quick Double-Tap cancel, Long-Press 250ms + Drag box/wall)
  private touchMode: 'idle' | 'holding_or_pan' | 'long_drag_box' | 'long_drag_wall' | 'pinch' = 'idle';
  private lastTouchTapUpTime = 0;
  private lastTouchTapUpPos: {x: number; y: number} | null = null;
  private pendingSingleTapTimer: number | null = null;
  private longPressTimer: number | null = null;
  private longPressPulse: {x: number; y: number; startedAt: number; color: string} | null = null;
  private activeGestureLabel: string | null = null;

  // PC Left-drag box selection
  private isBoxSelecting = false;
  private boxSelectStart: {x: number; y: number} | null = null;
  private boxSelectCurrent: {x: number; y: number} | null = null;

  // Drag-to-draw walls
  private wallDragStart: {col: number; row: number} | null = null;
  private wallDragPath: Array<{col: number; row: number}> = [];

  // Optional UI hooks (wired from IsoGameModal -> IsoGameHUD)
  private onOpenBuildingPanel?: (panel: 'military' | 'armory' | 'market' | 'ledger') => void;
  private onCancelUi?: () => boolean;

  // Entities
  private nextEntityId = 1;
  private slots: SlotState[] = [];
  private humanSlotIndex = 0;
  private buildings: BuildingEntity[] = [];
  private buildingGrid = new Map<string, BuildingEntity>();
  private outposts: OutpostEntity[] = [];
  private workers: WorkerEntity[] = [];
  private units: UnitEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private particles: ParticleEntity[] = [];

  // Player state
  private resources: Resources = {wood: 0, stone: 0, iron: 0, food: 0, gold: 0};
  private weapons: WeaponStock = {bows: 0, spears: 0, swords: 0, armor: 0};
  private appleStock = 70;
  private breadStock = 50;
  private taxRate: TaxRateId = 'average';
  private rationLevel: RationLevelId = 'normal';
  private popularity = 68;
  private popularityTarget = 72;
  private populationUsed = 8;
  private populationCap = 24;
  private popGrowthTimer = 0;
  private foodConsumeTimer = 0;
  private taxCollectTimer = 0;

  private trainingQueue: TrainingOrder[] = [];
  private stance: CommandStance = 'defend';
  private selectedBuild: BuildingType | null = null;
  private activePower: ExtremePowerId | null = null;
  private toolMode: ToolMode = 'none';
  private powerCharge = 55; // Start half-charged so players can test Extreme powers fast!
  private peaceTimeRemaining = 0;

  private placementNotice: string | null = null;
  private noticeTimer = 0;
  private incomingWaveBanner: string | null = null;
  private waveBannerTimer = 0;
  private arrowSfxCd = 0;
  private clashSfxCd = 0;

  // Metrics
  private buildingsConstructed = 0;
  private unitsTrained = 0;
  private enemiesDefeated = 0;
  private outpostsCaptured = 0;
  private matchSummary: MatchSummary | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    config: SkirmishConfig,
    onHudUpdate: (snapshot: IsoHudSnapshot) => void,
    hooks?: {
      onOpenBuildingPanel?: (panel: 'military' | 'armory' | 'market' | 'ledger') => void;
      onCancelUi?: () => boolean;
    },
    bootOptions?: EngineBootOptions,
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', {alpha: false});
    if (!context) throw new Error('Could not initialize 2D Canvas context.');
    this.ctx = context;
    this.config = config;
    this.onHudUpdate = onHudUpdate;
    this.onOpenBuildingPanel = hooks?.onOpenBuildingPanel;
    this.onCancelUi = hooks?.onCancelUi;
    this.prewarmedAtlas = bootOptions?.prewarmedAtlas ?? null;
    this.prewarmedMapId = bootOptions?.prewarmedMapId ?? null;
    this.ownsAtlas = bootOptions?.ownsAtlas ?? true;
    // Defer real map generation into Stage 1 (0%-25%) of init() so Loading Screen #2 reports true progress.
    this.size = getMapById(config.mapId).size;
    this.mapLayout = {id: config.mapId, size: this.size, tiles: [], keepSpawns: [], outpostSpawns: []};
  }

  private gridToIso(col: number, row: number): {x: number; y: number} {
    return {
      x: (col - row) * HALF_W,
      y: (col + row) * HALF_H,
    };
  }

  private screenToGrid(sx: number, sy: number): {col: number; row: number} {
    const wx = (sx - this.viewW / 2) / this.zoom + this.camX;
    const wy = (sy - this.viewH / 2) / this.zoom + this.camY;
    const col = (wx / HALF_W + wy / HALF_H) / 2;
    const row = (wy / HALF_H - wx / HALF_W) / 2;
    return {col, row};
  }

  private tileKey(col: number, row: number): string {
    return `${Math.floor(col)},${Math.floor(row)}`;
  }

  private getTile(col: number, row: number): GridTile | null {
    const ic = Math.floor(col);
    const ir = Math.floor(row);
    if (ic < 0 || ir < 0 || ic >= this.size || ir >= this.size) return null;
    return this.mapLayout.tiles[ir]?.[ic] ?? null;
  }

  /**
   * Optional hook for decoding external PNG sprite sheets in future builds.
   * Currently resolves immediately because all sprites are procedural Canvas 2D.
   */
  private async preloadExternalSpriteAssets(): Promise<void> {
    await Promise.resolve();
  }

  private buildWalkabilityGrid(): void {
    const total = this.size * this.size;
    const grid = new Uint8Array(total);
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const t = this.getTile(c, r);
        grid[r * this.size + c] =
          t && t.terrain !== 'water' && t.terrain !== 'cliff' ? 1 : 0;
      }
    }
    this.walkableGrid = grid;
  }

  private buildStaticTerrainSectorCache(): void {
    // Ground & organic shoreline blend sprites are baked inside IsoSpriteAtlas;
    // draw tiles + blend decals directly per culled viewport so mobile canvas memory stays safe.
    if (!this.atlas) return;
    const temp = document.createElement('canvas');
    temp.width = 4;
    temp.height = 4;
    const tctx = temp.getContext('2d');
    if (tctx && this.atlas.sandTiles[0]) {
      tctx.drawImage(this.atlas.sandTiles[0], 0, 0, 4, 4);
      if (this.atlas.oasisBlendSprite) tctx.drawImage(this.atlas.oasisBlendSprite, 0, 0, 4, 4);
      if (this.atlas.waterBlendSprite) tctx.drawImage(this.atlas.waterBlendSprite, 0, 0, 4, 4);
    }
  }

  async init(onProgress: (percent: number, label: string) => void): Promise<void> {
    try {
      const mapDef = getMapById(this.config.mapId);
      this.handleResize();

      // Stage 1 (0%–25%): Generate map layout, organic shorelines, resources, outposts & Keeps
      onProgress(6, `Generating ${mapDef.size}×${mapDef.size} Terrain & Oasis Shorelines...`);
      await rafYield();
      this.mapLayout = generateIsoMap(this.config.mapId);
      this.size = this.mapLayout.size;
      onProgress(25, `Placed Outposts, Stone/Iron Deposits & Lord Keeps.`);
      await rafYield();

      // Stage 2 (25%–55%): Bake/reuse offscreen sprite atlas, future PNG hook, minimap & terrain cache
      onProgress(30, 'Baking Terrain, Brick & Sprite Texture Cache...');
      await rafYield();
      await this.preloadExternalSpriteAssets();
      if (this.prewarmedAtlas && this.prewarmedMapId === this.config.mapId) {
        this.atlas = this.prewarmedAtlas;
        this.ownsAtlas = false;
        onProgress(46, 'Reusing Pre-Warmed Isometric Sprite Atlas...');
        await rafYield();
      } else {
        this.atlas = await buildIsoSpriteAtlas(mapDef, (pct, lbl) => {
          const mapped = Math.min(48, Math.max(30, Math.round(30 + (pct / 100) * 18)));
          onProgress(mapped, lbl);
        });
        this.ownsAtlas = true;
      }

      onProgress(51, `Baking ${mapDef.size}×${mapDef.size} Tactical Minimap Bitmap...`);
      await rafYield();
      this.buildMinimapTerrainCache();
      this.buildStaticTerrainSectorCache();
      onProgress(55, 'Terrain & Minimap Caches Baked.');
      await rafYield();

      // Stage 3 (55%–80%): Build collision/walkability grid, spawn peasants, campfires, Keeps & AI scripts
      onProgress(62, 'Building Walkability Grid & Garrison Spawns...');
      await rafYield();
      this.buildWalkabilityGrid();
      onProgress(72, 'Deploying Lords, Peasants & AI Castle Scripts...');
      await rafYield();
      this.setupMatchEntities();
      onProgress(80, 'Battlefield Entities Ready.');
      await rafYield();

      // Stage 4 (80%–100%): Position camera on Player Keep & render 2 real warm-up frames
      onProgress(86, 'Centering Camera & Warming Up Render Frame 1/2...');
      this.handleResize();
      this.focusCameraOnHumanKeep();
      await rafYield();
      this.render();

      onProgress(94, 'Warming Up Render Frame 2/2...');
      await rafYield();
      this.render();

      this.attachEvents();
      this.lastFrameTime = performance.now();
      this.phase = 'menu';

      onProgress(100, 'Battlefield Ready!');
      await rafYield();
      this.emitHud();
      this.loop(this.lastFrameTime);
    } catch (err) {
      console.error('[Empire of Crowns] Engine init error:', err);
      throw err;
    }
  }

  enterBattlefield(opts?: {startMusic?: boolean; skipResetTime?: boolean}): void {
    this.sound.unlock();
    this.phase = 'playing';
    this.paused = false;
    this.pendingOutcome = null;
    if (!opts?.skipResetTime) {
      this.elapsedTime = 0;
    }
    if (!opts?.skipResetTime) {
      this.focusCameraOnHumanKeep();
    }
    if (this.config.playMode !== 'freebuild' && !opts?.skipResetTime) {
      this.sound.playHorn();
    }
    if (opts?.startMusic !== false) {
      this.sound.startAmbientMusic();
    }
    this.emitHud();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  setGameSpeed(speed: GameSpeed): void {
    this.gameSpeed = speed;
    this.emitHud();
  }

  setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const prevW = this.viewW;
    this.viewW = 0;
    this.handleResize();
    if (this.viewW === 0) this.viewW = prevW;
  }

  setAudioVolumes(musicVolume: number, sfxVolume: number): void {
    this.sound.setVolumes(musicVolume, sfxVolume);
  }

  exportSaveState(): SerializedMatchState {
    return {
      nextEntityId: this.nextEntityId,
      elapsedTime: this.elapsedTime,
      humanSlotIndex: this.humanSlotIndex,
      slots: this.slots.map((s) => ({
        config: s.config,
        name: s.name,
        team: s.team,
        primaryHex: s.primaryHex,
        secondaryHex: s.secondaryHex,
        bannerHex: s.bannerHex,
        isHuman: s.isHuman,
        lordId: s.lord?.id ?? null,
        keepCol: s.keepCol,
        keepRow: s.keepRow,
        keepHp: s.keepHp,
        keepMaxHp: s.keepMaxHp,
        alive: s.alive,
        resources: {...s.resources},
        aiBuildTimer: s.aiBuildTimer,
        aiTrainTimer: s.aiTrainTimer,
        aiAttackTimer: s.aiAttackTimer,
        aiWallRingBuilt: s.aiWallRingBuilt,
        aiPhase: s.aiPhase,
      })),
      buildings: this.buildings.map((b) => ({...b})),
      outposts: this.outposts.map((o) => ({...o})),
      workers: this.workers.map((w) => ({...w})),
      units: this.units.map((u) => ({
        id: u.id,
        slotIndex: u.slotIndex,
        team: u.team,
        type: u.type,
        col: u.col,
        row: u.row,
        hp: u.hp,
        maxHp: u.maxHp,
        damage: u.damage,
        range: u.range,
        speed: u.speed,
        attackCooldown: u.attackCooldown,
        attackTimer: u.attackTimer,
        bob: u.bob,
        selected: u.selected,
        orderCol: u.orderCol,
        orderRow: u.orderRow,
        focusTargetType: u.focusTargetType,
        focusTargetId: u.focusTargetId,
        garrisonBuildingId: u.garrisonBuildingId,
        elevationPx: u.elevationPx,
      })),
      weapons: {...this.weapons},
      appleStock: this.appleStock,
      breadStock: this.breadStock,
      taxRate: this.taxRate,
      rationLevel: this.rationLevel,
      popularity: this.popularity,
      popularityTarget: this.popularityTarget,
      populationUsed: this.populationUsed,
      populationCap: this.populationCap,
      stance: this.stance,
      powerCharge: this.powerCharge,
      peaceTimeRemaining: this.peaceTimeRemaining,
      trainingQueue: this.trainingQueue.map((t) => ({...t})),
      buildingsConstructed: this.buildingsConstructed,
      unitsTrained: this.unitsTrained,
      enemiesDefeated: this.enemiesDefeated,
      outpostsCaptured: this.outpostsCaptured,
      camX: this.camX,
      camY: this.camY,
      zoom: this.zoom,
      gameSpeed: this.gameSpeed,
    };
  }

  importSaveState(save: SerializedMatchState): void {
    this.nextEntityId = save.nextEntityId;
    this.elapsedTime = save.elapsedTime;
    this.humanSlotIndex = save.humanSlotIndex;
    this.slots = save.slots.map((s) => ({
      config: s.config,
      name: s.name,
      team: s.team,
      primaryHex: s.primaryHex,
      secondaryHex: s.secondaryHex,
      bannerHex: s.bannerHex,
      isHuman: s.isHuman,
      lord: s.lordId ? getAiLordById(s.lordId) : null,
      keepCol: s.keepCol,
      keepRow: s.keepRow,
      keepHp: s.keepHp,
      keepMaxHp: s.keepMaxHp,
      alive: s.alive,
      resources: {...s.resources},
      aiBuildTimer: s.aiBuildTimer,
      aiTrainTimer: s.aiTrainTimer,
      aiAttackTimer: s.aiAttackTimer,
      aiWallRingBuilt: s.aiWallRingBuilt,
      aiPhase: s.aiPhase,
    }));
    const humanSlot = this.slots[this.humanSlotIndex] ?? this.slots[0];
    if (humanSlot) {
      this.resources = humanSlot.resources;
    }
    this.buildings = save.buildings.map((b) => ({...b}));
    this.buildingGrid.clear();
    for (const b of this.buildings) {
      this.buildingGrid.set(this.tileKey(b.col, b.row), b);
    }
    this.outposts = save.outposts.map((o) => ({...o}));
    this.workers = save.workers.map((w) => ({...w}));
    this.units = save.units.map((u) => ({
      ...u,
      hitFlash: 0,
      attackAnim: 0,
    }));
    this.projectiles = [];
    this.particles = [];
    this.weapons = {...save.weapons};
    this.appleStock = save.appleStock;
    this.breadStock = save.breadStock;
    this.taxRate = save.taxRate;
    this.rationLevel = save.rationLevel;
    this.popularity = save.popularity;
    this.popularityTarget = save.popularityTarget;
    this.populationUsed = save.populationUsed;
    this.populationCap = save.populationCap;
    this.stance = save.stance;
    this.powerCharge = save.powerCharge;
    this.peaceTimeRemaining = save.peaceTimeRemaining;
    this.trainingQueue = save.trainingQueue.map((t) => ({...t}));
    this.buildingsConstructed = save.buildingsConstructed;
    this.unitsTrained = save.unitsTrained;
    this.enemiesDefeated = save.enemiesDefeated;
    this.outpostsCaptured = save.outpostsCaptured;
    this.camX = save.camX;
    this.camY = save.camY;
    this.zoom = save.zoom;
    this.gameSpeed = save.gameSpeed;
    this.matchSummary = null;
    this.pendingOutcome = null;
    this.selectedBuild = null;
    this.activePower = null;
    this.toolMode = 'none';
    this.clampCamera();
    this.emitHud();
  }

  setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
    if (canvas) this.drawMinimap();
  }

  jumpCameraFromMinimap(normX: number, normY: number): void {
    const col = Math.max(0, Math.min(this.size - 1, normX * this.size));
    const row = Math.max(0, Math.min(this.size - 1, normY * this.size));
    const iso = this.gridToIso(col, row);
    this.camX = iso.x;
    this.camY = iso.y;
    this.clampCamera();
  }

  selectBuild(type: BuildingType | null): void {
    this.selectedBuild = this.selectedBuild === type ? null : type;
    if (this.selectedBuild) {
      this.activePower = null;
      this.toolMode = 'none';
    }
    this.wallDragStart = null;
    this.wallDragPath = [];
    this.emitHud();
  }

  setToolMode(mode: ToolMode): void {
    this.toolMode = this.toolMode === mode ? 'none' : mode;
    if (this.toolMode !== 'none') {
      this.selectedBuild = null;
      this.activePower = null;
      this.wallDragStart = null;
      this.wallDragPath = [];
      this.showNotice(
        this.toolMode === 'repair'
          ? 'Repair Mode: tap any damaged friendly building'
          : 'Demolish Mode: tap any friendly building to refund 50%',
      );
    }
    this.emitHud();
  }

  selectPower(id: ExtremePowerId | null): void {
    if (this.activePower === id) {
      this.activePower = null;
      this.emitHud();
      return;
    }
    if (!id) {
      this.activePower = null;
      this.emitHud();
      return;
    }
    const def = getPowerById(id);
    if (this.powerCharge < def.cost) {
      this.showNotice(`Need ${def.cost}% Power for ${def.name}`);
      this.sound.playError();
      return;
    }
    this.activePower = id;
    this.selectedBuild = null;
    this.toolMode = 'none';
    this.emitHud();
  }

  setTaxRate(id: TaxRateId): void {
    this.taxRate = id;
    this.emitHud();
  }

  setRationLevel(id: RationLevelId): void {
    this.rationLevel = id;
    this.emitHud();
  }

  tradeResource(res: TradeResource, action: 'buy' | 'sell'): void {
    this.sound.unlock();
    const hasMarket = this.buildings.some(
      (b) => b.slotIndex === this.humanSlotIndex && b.type === 'marketplace',
    );
    if (!hasMarket) {
      this.showNotice('Build a Marketplace in Industry first!');
      this.sound.playError();
      return;
    }
    const info = MARKET_PRICES[res];
    if (action === 'buy') {
      if (this.resources.gold < info.buy) {
        this.showNotice('Not enough Gold!');
        this.sound.playError();
        return;
      }
      this.resources.gold -= info.buy;
      this.resources[res] += info.batch;
      if (res === 'food') this.appleStock += info.batch;
      this.sound.playCoin();
      this.showNotice(`Bought +${info.batch} ${res.toUpperCase()} for ${info.buy}G`);
    } else {
      if (this.resources[res] < info.batch) {
        this.showNotice(`Need ${info.batch} ${res.toUpperCase()} to sell`);
        this.sound.playError();
        return;
      }
      this.resources[res] -= info.batch;
      if (res === 'food') {
        const takeApple = Math.min(this.appleStock, info.batch);
        this.appleStock -= takeApple;
        this.breadStock = Math.max(0, this.breadStock - (info.batch - takeApple));
      }
      this.resources.gold += info.sell;
      this.sound.playCoin();
      this.showNotice(`Sold ${info.batch} ${res.toUpperCase()} for +${info.sell}G`);
    }
    this.emitHud();
  }

  tradeWeapon(weapon: WeaponType, action: 'buy' | 'sell'): void {
    this.sound.unlock();
    const hasMarket = this.buildings.some(
      (b) => b.slotIndex === this.humanSlotIndex && b.type === 'marketplace',
    );
    if (!hasMarket) {
      this.showNotice('Build a Marketplace in Industry first!');
      this.sound.playError();
      return;
    }
    const info = MARKET_WEAPON_PRICES[weapon];
    if (action === 'buy') {
      if (this.resources.gold < info.buy) {
        this.showNotice(`Need ${info.buy}G for 1 ${info.label}`);
        this.sound.playError();
        return;
      }
      this.resources.gold -= info.buy;
      this.weapons[weapon] += info.batch;
      this.sound.playCoin();
      this.showNotice(`Bought +${info.batch} ${info.label} for ${info.buy}G`);
    } else {
      if (this.weapons[weapon] < info.batch) {
        this.showNotice(`No ${info.label} in Armory to sell`);
        this.sound.playError();
        return;
      }
      this.weapons[weapon] -= info.batch;
      this.resources.gold += info.sell;
      this.sound.playCoin();
      this.showNotice(`Sold ${info.batch} ${info.label} for +${info.sell}G`);
    }
    this.emitHud();
  }

  recruitUnit(type: UnitType, qty: 1 | 5): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    const def = getUnitById(type);
    const myBuildings = this.buildings.filter((b) => b.slotIndex === this.humanSlotIndex);
    const hasBarracks = myBuildings.some((b) => b.type === 'barracks');
    const hasMerc = myBuildings.some((b) => b.type === 'mercenary');
    const hasWorkshop = myBuildings.some((b) => b.type === 'workshop');

    if (def.buildingReq === 'barracks' && !hasBarracks) {
      this.showNotice('Build a Barracks first!');
      this.sound.playError();
      return;
    }
    if (def.buildingReq === 'mercenary' && !hasMerc) {
      this.showNotice('Build a Mercenary Camp first!');
      this.sound.playError();
      return;
    }
    if (def.buildingReq === 'workshop' && !hasWorkshop) {
      this.showNotice("Build an Engineer's Guild first!");
      this.sound.playError();
      return;
    }

    let queued = 0;
    let lackedWeapons = false;
    for (let i = 0; i < qty; i++) {
      if (!canAfford(this.resources, def.cost, 1)) break;
      if (def.weaponCost && !canAffordWeapons(this.weapons, def.weaponCost, 1)) {
        lackedWeapons = true;
        break;
      }
      if (this.populationUsed + this.trainingQueue.length >= this.populationCap + 12) break;
      this.deductCost(this.resources, def.cost);
      if (def.weaponCost) {
        if (def.weaponCost.bows) this.weapons.bows -= def.weaponCost.bows;
        if (def.weaponCost.spears) this.weapons.spears -= def.weaponCost.spears;
        if (def.weaponCost.swords) this.weapons.swords -= def.weaponCost.swords;
        if (def.weaponCost.armor) this.weapons.armor -= def.weaponCost.armor;
      }

      // Mercenaries spawn instantly!
      if (def.buildingReq === 'mercenary') {
        const camp = myBuildings.find((b) => b.type === 'mercenary');
        const human = this.slots[this.humanSlotIndex];
        this.spawnUnit(
          this.humanSlotIndex,
          type,
          (camp?.col ?? human.keepCol) + (Math.random() - 0.5) * 1.8,
          (camp?.row ?? human.keepRow) + (Math.random() - 0.5) * 1.8,
        );
        this.unitsTrained++;
        this.populationUsed++;
      } else {
        this.trainingQueue.push({
          type,
          remaining: def.trainTime,
          total: def.trainTime,
        });
      }
      queued++;
    }

    if (queued > 0) {
      this.sound.playRecruit();
      this.showNotice(
        def.buildingReq === 'mercenary'
          ? `Hired ${queued}× ${def.name}!`
          : `Queued ${queued}× ${def.name}`,
      );
    } else if (lackedWeapons) {
      this.showNotice('Need weapons in Armory! Craft or buy at Market.');
      this.sound.playError();
    } else {
      this.showNotice('Insufficient resources or Housing!');
      this.sound.playError();
    }
    this.emitHud();
  }

  selectAllArmy(): void {
    let count = 0;
    for (const u of this.units) {
      if (u.slotIndex === this.humanSlotIndex && u.type !== 'lord') {
        u.selected = true;
        count++;
      } else if (u.slotIndex === this.humanSlotIndex) {
        u.selected = false;
      }
    }
    this.showNotice(count > 0 ? `Selected ${count} soldiers` : 'No army units ready');
    this.emitHud();
  }

  selectNearby(): void {
    const center = this.screenToGrid(this.viewW / 2, this.viewH / 2);
    let count = 0;
    for (const u of this.units) {
      if (u.slotIndex !== this.humanSlotIndex || u.type === 'lord') {
        u.selected = false;
        continue;
      }
      if (Math.hypot(u.col - center.col, u.row - center.row) <= 14) {
        u.selected = true;
        count++;
      } else {
        u.selected = false;
      }
    }
    this.showNotice(count > 0 ? `Selected ${count} nearby soldier(s)` : 'No soldiers in view');
    this.emitHud();
  }

  selectArchers(): void {
    let count = 0;
    for (const u of this.units) {
      if (u.slotIndex !== this.humanSlotIndex || u.type === 'lord') {
        u.selected = false;
        continue;
      }
      const def = getUnitById(u.type);
      if (def.isRanged && u.type !== 'catapult') {
        u.selected = true;
        count++;
      } else {
        u.selected = false;
      }
    }
    this.showNotice(count > 0 ? `Selected ${count} archer(s)` : 'No archers recruited yet');
    this.emitHud();
  }

  clearSelection(): void {
    for (const u of this.units) u.selected = false;
    this.emitHud();
  }

  setStance(stance: CommandStance): void {
    this.stance = stance;
    const anySelected = this.units.some((u) => u.slotIndex === this.humanSlotIndex && u.selected);
    const enemySlot = this.findNearestEnemySlot(this.slots[this.humanSlotIndex]);

    for (const u of this.units) {
      if (u.slotIndex !== this.humanSlotIndex || u.type === 'lord') continue;
      if (anySelected && !u.selected) continue;
      if (stance === 'attack' && enemySlot) {
        u.garrisonBuildingId = null;
        u.elevationPx = 0;
        u.orderCol = enemySlot.keepCol;
        u.orderRow = enemySlot.keepRow;
        u.focusTargetType = 'keep';
        u.focusTargetId = enemySlot.config.slotIndex;
      } else if (stance === 'defend') {
        const home = this.slots[this.humanSlotIndex];
        u.focusTargetType = null;
        u.focusTargetId = null;
        if (!u.garrisonBuildingId) {
          u.orderCol = home.keepCol + (Math.random() - 0.5) * 6;
          u.orderRow = home.keepRow - 4 + (Math.random() - 0.5) * 3;
        }
      } else {
        // Stand ground
        u.orderCol = u.col;
        u.orderRow = u.row;
        u.focusTargetType = null;
        u.focusTargetId = null;
      }
    }
    this.emitHud();
  }

  adjustZoom(delta: number): void {
    this.zoom = Math.max(0.45, Math.min(1.65, this.zoom + delta));
    this.clampCamera();
    this.emitHud();
  }

  toggleMute(): void {
    this.sound.unlock();
    this.sound.toggleMute();
    this.emitHud();
  }

  dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    this.sound.stopAmbientMusic();
    if (this.pendingSingleTapTimer !== null) {
      window.clearTimeout(this.pendingSingleTapTimer);
      this.pendingSingleTapTimer = null;
    }
    this.clearLongPressTimer();
    this.longPressPulse = null;
    this.detachEvents();
    if (this.ownsAtlas) {
      this.atlas?.dispose();
    }
    this.atlas = null;
    this.prewarmedAtlas = null;
    this.walkableGrid = null;
    this.minimapTerrainCanvas = null;
  }

  // ------------------------------------------------------------------
  // Setup & Entities
  // ------------------------------------------------------------------

  private setupMatchEntities(): void {
    this.buildings = [];
    this.buildingGrid.clear();
    this.outposts = [];
    this.workers = [];
    this.units = [];
    this.projectiles = [];
    this.particles = [];
    this.trainingQueue = [];
    this.slots = [];
    this.buildingsConstructed = 0;
    this.unitsTrained = 0;
    this.enemiesDefeated = 0;
    this.outpostsCaptured = 0;
    this.matchSummary = null;
    this.peaceTimeRemaining = this.config.playMode === 'freebuild' ? 0 : this.config.peaceTimeSec;
    this.powerCharge = 55;
    this.incomingWaveBanner = null;
    this.waveBannerTimer = 0;

    const startRes = START_CONDITION_RESOURCES[this.config.startCondition];
    const startWep = START_CONDITION_WEAPONS[this.config.startCondition];
    this.weapons =
      this.config.playMode === 'freebuild'
        ? {bows: 24, spears: 24, swords: 18, armor: 18}
        : {...startWep};

    for (const slotCfg of this.config.slots) {
      if (!slotCfg.enabled) continue;
      if (this.config.playMode === 'freebuild' && !slotCfg.isHuman) continue;

      const spawn = this.mapLayout.keepSpawns[slotCfg.slotIndex];
      const fac = slotCfg.isHuman ? getFactionById(this.config.playerFaction) : null;
      const lord = !slotCfg.isHuman ? getAiLordById(slotCfg.lordId ?? 'emir_tariq') : null;

      const overrideGold = this.config.startingGold;
      const res: Resources = slotCfg.isHuman
        ? {
            wood: this.config.playMode === 'freebuild' ? 2000 : startRes.wood,
            stone: this.config.playMode === 'freebuild' ? 2000 : startRes.stone,
            iron: this.config.playMode === 'freebuild' ? 800 : startRes.iron,
            food: this.config.playMode === 'freebuild' ? 900 : startRes.food,
            gold:
              this.config.playMode === 'freebuild'
                ? 9999
                : overrideGold ?? startRes.gold,
          }
        : (() => {
            const diffMult =
              slotCfg.difficulty === 'Easy' ? 0.78 : slotCfg.difficulty === 'Hard' ? 1.32 : 1;
            const aiBaseGold =
              this.config.aiStartingGold ??
              (overrideGold ? Math.max(startRes.gold, overrideGold * 0.85) : startRes.gold);
            return {
              wood: startRes.wood * (lord?.economyFocus ?? 1) * diffMult,
              stone: startRes.stone * (lord?.castleStrength ?? 1) * diffMult,
              iron: (startRes.iron + 40) * diffMult,
              food: startRes.food * diffMult,
              gold: aiBaseGold * (lord?.goldBoost ?? 1),
            };
          })();

      const st: SlotState = {
        config: slotCfg,
        name: fac ? `${fac.shortName} (You)` : lord!.name,
        team: slotCfg.team,
        primaryHex: fac ? fac.primaryHex : lord!.primaryHex,
        secondaryHex: fac ? fac.secondaryHex : lord!.secondaryHex,
        bannerHex: fac ? fac.bannerHex : lord!.bannerHex,
        isHuman: slotCfg.isHuman,
        lord,
        keepCol: spawn.col,
        keepRow: spawn.row,
        keepHp: DEFAULT_KEEP_HP,
        keepMaxHp: DEFAULT_KEEP_HP,
        alive: true,
        resources: res,
        aiBuildTimer: 3 + Math.random() * 2,
        aiTrainTimer: 4 + Math.random() * 2,
        aiAttackTimer: 26 + (1 - (lord?.aggression ?? 0.5)) * 24,
        aiWallRingBuilt: 0,
        aiPhase: 0,
      };
      this.slots.push(st);
      if (slotCfg.isHuman) {
        this.humanSlotIndex = this.slots.length - 1;
        this.resources = st.resources;
        this.appleStock = Math.round(res.food * 0.6);
        this.breadStock = Math.round(res.food * 0.4);
      }
    }

    // Starting economy structures & Lord + starter garrison for each active slot
    for (let si = 0; si < this.slots.length; si++) {
      const st = this.slots[si];
      // Starting Stockpile, Granary & Armory right beside the Keep!
      this.placeBuildingRaw(si, 'stockpile', st.keepCol + 3, st.keepRow);
      this.placeBuildingRaw(si, 'granary', st.keepCol - 3, st.keepRow);
      const backDir = st.keepRow > this.size / 2 ? 1 : -1;
      if (!this.placeBuildingRaw(si, 'armory', st.keepCol, st.keepRow + backDir * 3)) {
        this.placeBuildingRaw(si, 'armory', st.keepCol - 3, st.keepRow + backDir * 2);
      }
      // Spawn the Lord standing proudly at the Keep entrance
      this.spawnUnit(si, 'lord', st.keepCol, st.keepRow + (si === 1 ? 2.8 : -2.8));

      // Crusader & Deathmatch give a starting guard squad!
      if (this.config.startCondition !== 'standard') {
        const frontDir = st.keepRow > this.size / 2 ? -1 : 1;
        for (let i = 0; i < 4; i++) {
          this.spawnUnit(si, 'archer', st.keepCol - 2 + i * 1.3, st.keepRow + frontDir * 3.8);
        }
        for (let i = 0; i < 3; i++) {
          this.spawnUnit(si, i === 0 ? 'swordsman' : 'spearman', st.keepCol - 1.5 + i * 1.5, st.keepRow + frontDir * 5.0);
        }
      }

      if (!st.isHuman && st.lord) {
        // AI starts with Barracks or Mercenary Camp & starter economy so battles feel lively immediately
        this.placeBuildingRaw(si, 'hovel', st.keepCol + 3, st.keepRow + 2);
        this.placeBuildingRaw(si, 'barracks', st.keepCol - 3, st.keepRow + 2);
        if (st.lord.mercenaryBias > 0.45) {
          this.placeBuildingRaw(si, 'mercenary', st.keepCol + 3, st.keepRow - 2);
        }
        this.placeBuildingRaw(si, 'watchtower', st.keepCol - 4, st.keepRow + (st.keepRow < this.size / 2 ? 4 : -4));
        this.placeBuildingRaw(si, 'watchtower', st.keepCol + 4, st.keepRow + (st.keepRow < this.size / 2 ? 4 : -4));
      }
    }

    // Pre-placed captureable Outposts on the map
    for (const op of this.mapLayout.outpostSpawns) {
      let ownerSlot: number | null = null;
      let team = 0;
      if (op.initialSlot !== null) {
        const foundIdx = this.slots.findIndex((s) => s.config.slotIndex === op.initialSlot);
        if (foundIdx >= 0) {
          ownerSlot = foundIdx;
          team = this.slots[foundIdx].team;
        }
      }
      this.outposts.push({
        id: this.nextEntityId++,
        col: op.col,
        row: op.row,
        ownerSlot,
        team,
        hp: 480,
        maxHp: 480,
        spawnTimer: 16,
        spawnInterval: 20,
      });
    }

    this.recalculatePopulationCap();
  }

  private focusCameraOnHumanKeep(): void {
    const h = this.slots[this.humanSlotIndex];
    if (!h) return;
    const iso = this.gridToIso(h.keepCol, h.keepRow - 2);
    this.camX = iso.x;
    this.camY = iso.y;
    this.clampCamera();
  }

  private clampCamera(): void {
    const pad = TILE_W * 4;
    const maxIsoX = this.size * HALF_W + pad;
    const maxIsoY = this.size * TILE_H + pad;
    this.camX = Math.max(-maxIsoX, Math.min(maxIsoX, this.camX));
    this.camY = Math.max(-pad, Math.min(maxIsoY, this.camY));
  }

  private buildMinimapTerrainCache(): void {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 120;
    const ctx = c.getContext('2d')!;
    const cw = c.width / this.size;
    const ch = c.height / this.size;
    ctx.fillStyle = '#0B1628';
    ctx.fillRect(0, 0, c.width, c.height);

    for (let r = 0; r < this.size; r++) {
      for (let col = 0; col < this.size; col++) {
        const t = this.getTile(col, r);
        if (!t) continue;
        let color = '#D9B97E';
        if (t.terrain === 'oasis') color = '#5D9144';
        else if (t.terrain === 'water') color = '#2A84AC';
        else if (t.terrain === 'rock_ground') color = '#9D8365';
        else if (t.terrain === 'cliff') color = '#6E4C32';
        else if (t.terrain === 'salt') color = '#E7DEC8';
        ctx.fillStyle = color;
        ctx.fillRect(col * cw, r * ch, Math.ceil(cw) + 0.3, Math.ceil(ch) + 0.3);

        if (t.resource === 'tree') {
          ctx.fillStyle = '#2F6A32';
          ctx.fillRect(col * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
        } else if (t.resource === 'stone') {
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(col * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
        } else if (t.resource === 'iron') {
          ctx.fillStyle = '#334155';
          ctx.fillRect(col * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
        }
      }
    }
    this.minimapTerrainCanvas = c;
  }

  private isBuildable(col: number, row: number): boolean {
    const ic = Math.floor(col);
    const ir = Math.floor(row);
    if (ic < 0 || ir < 0 || ic >= this.size || ir >= this.size) return false;
    if (this.walkableGrid && this.walkableGrid[ir * this.size + ic] === 0) return false;
    const tile = this.getTile(ic, ir);
    if (!tile) return false;
    if (tile.terrain === 'water' || tile.terrain === 'cliff') return false;
    if (tile.reserved) return false;
    if (this.buildingGrid.has(this.tileKey(ic, ir))) return false;
    if (this.outposts.some((o) => Math.abs(o.col - ic) <= 1 && Math.abs(o.row - ir) <= 1)) return false;
    return true;
  }

  private placeBuildingRaw(slotIndex: number, type: BuildingType, col: number, row: number): BuildingEntity | null {
    const ic = Math.floor(col);
    const ir = Math.floor(row);
    if (!this.isBuildable(ic, ir)) return null;
    const def = getBuildingById(type);
    const st = this.slots[slotIndex];
    if (!st) return null;
    const bld: BuildingEntity = {
      id: this.nextEntityId++,
      slotIndex,
      team: st.team,
      type,
      col: ic,
      row: ir,
      hp: def.maxHp,
      maxHp: def.maxHp,
      attackTimer: 0.4,
    };
    this.buildings.push(bld);
    this.buildingGrid.set(this.tileKey(ic, ir), bld);

    // Clear minor tree/stone/iron under placed building
    const placedTile = this.getTile(ic, ir);
    if (placedTile) placedTile.resource = 'none';

    // Spawn real walking peasant worker for economy & weapon buildings (human slot!)
    if (def.hasWorker && def.workerOutput && st.isHuman) {
      const isWeaponMaker =
        def.workerOutput === 'bow' ||
        def.workerOutput === 'spear' ||
        def.workerOutput === 'sword_armor';
      const initTarget = isWeaponMaker
        ? this.findNearestDepot(slotIndex, col, row, 'stockpile')
        : {col, row};
      this.workers.push({
        id: this.nextEntityId++,
        slotIndex,
        buildingId: bld.id,
        workCol: col,
        workRow: row,
        outputType: def.workerOutput,
        yieldAmount: def.workerYield ?? (isWeaponMaker ? 1 : 12),
        col,
        row,
        targetCol: initTarget.col,
        targetRow: initTarget.row,
        state: isWeaponMaker ? 'to_stockpile' : 'gathering',
        carry: 'none',
        timer: 1.5,
        bob: Math.random() * 6,
        hasRaw: false,
      });
    }
    return bld;
  }

  private tryPlaceHumanBuilding(type: BuildingType, col: number, row: number): boolean {
    this.sound.unlock();
    if (!this.isBuildable(col, row)) {
      this.showNotice('Cannot build on water, cliff, or occupied tile');
      this.sound.playError();
      return false;
    }
    const def = getBuildingById(type);
    if (!canAfford(this.resources, def.cost, 1)) {
      this.showNotice(`Not enough resources for ${def.name}`);
      this.sound.playError();
      return false;
    }
    this.deductCost(this.resources, def.cost);
    this.placeBuildingRaw(this.humanSlotIndex, type, col, row);
    this.buildingsConstructed++;
    this.recalculatePopulationCap();
    this.sound.playStoneThud();
    this.spawnRing(col, row, '#F5A623', 1.2);
    this.emitHud();
    return true;
  }

  private spawnUnit(slotIndex: number, type: UnitType, col: number, row: number): UnitEntity {
    const def = getUnitById(type);
    const st = this.slots[slotIndex];
    const u: UnitEntity = {
      id: this.nextEntityId++,
      slotIndex,
      team: st.team,
      type,
      col,
      row,
      hp: def.maxHp,
      maxHp: def.maxHp,
      damage: def.damage,
      range: def.range,
      speed: def.speed,
      attackCooldown: def.attackCooldown,
      attackTimer: Math.random() * 0.3,
      hitFlash: 0,
      attackAnim: 0,
      bob: Math.random() * 6,
      selected: false,
      orderCol: null,
      orderRow: null,
      focusTargetType: null,
      focusTargetId: null,
      garrisonBuildingId: null,
      elevationPx: 0,
    };
    this.units.push(u);
    return u;
  }

  private deductCost(res: Resources, cost: Partial<Resources>): void {
    res.wood = Math.max(0, res.wood - (cost.wood ?? 0));
    res.stone = Math.max(0, res.stone - (cost.stone ?? 0));
    res.iron = Math.max(0, res.iron - (cost.iron ?? 0));
    res.food = Math.max(0, res.food - (cost.food ?? 0));
    res.gold = Math.max(0, res.gold - (cost.gold ?? 0));
  }

  private recalculatePopulationCap(): void {
    let cap = 16; // Base Keep housing
    for (const b of this.buildings) {
      if (b.slotIndex !== this.humanSlotIndex) continue;
      cap += getBuildingById(b.type).popCapBonus ?? 0;
    }
    this.populationCap = cap;
  }

  private computeWallPath(
    start: {col: number; row: number},
    end: {col: number; row: number},
  ): Array<{col: number; row: number}> {
    const path: Array<{col: number; row: number}> = [];
    const dx = end.col - start.col;
    const dy = end.row - start.row;
    const sx = dx >= 0 ? 1 : -1;
    const sy = dy >= 0 ? 1 : -1;

    if (Math.abs(dx) >= Math.abs(dy)) {
      for (let c = start.col; c !== end.col + sx; c += sx) path.push({col: c, row: start.row});
      for (let r = start.row + sy; r !== end.row + sy; r += sy) path.push({col: end.col, row: r});
    } else {
      for (let r = start.row; r !== end.row + sy; r += sy) path.push({col: start.col, row: r});
      for (let c = start.col + sx; c !== end.col + sx; c += sx) path.push({col: c, row: end.row});
    }
    return path.slice(0, 22);
  }

  private castExtremePower(id: ExtremePowerId, col: number, row: number): void {
    const def = getPowerById(id);
    if (this.powerCharge < def.cost) return;
    this.powerCharge = Math.max(0, this.powerCharge - def.cost);
    this.activePower = null;
    this.sound.playPower();

    const human = this.slots[this.humanSlotIndex];

    if (id === 'arrow_volley') {
      this.spawnRing(col, row, '#F59E0B', def.radius);
      for (let i = 0; i < 18; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * def.radius;
        const tx = col + Math.cos(ang) * rad;
        const ty = row + Math.sin(ang) * rad;
        this.projectiles.push({
          kind: 'arrow',
          slotIndex: this.humanSlotIndex,
          team: human.team,
          startX: tx - 3 + Math.random() * 2,
          startY: ty - 4,
          targetX: tx,
          targetY: ty,
          t: -i * 0.04,
          speed: 2.6,
          damage: 28,
          splashRadius: 0.7,
          buildingDamageMult: 0.4,
          arcHeight: 115,
        });
      }
      this.showNotice('Arrow Volley unleashed!');
    } else if (id === 'boulder_strike') {
      this.spawnRing(col, row, '#F97316', def.radius);
      for (let i = 0; i < 5; i++) {
        const tx = col + (Math.random() - 0.5) * 3.0;
        const ty = row + (Math.random() - 0.5) * 3.0;
        this.projectiles.push({
          kind: 'boulder',
          slotIndex: this.humanSlotIndex,
          team: human.team,
          startX: tx - 4,
          startY: ty - 5,
          targetX: tx,
          targetY: ty,
          t: -i * 0.14,
          speed: 1.5,
          damage: 95,
          splashRadius: 2.2,
          buildingDamageMult: 2.8,
          arcHeight: 160,
        });
      }
      this.showNotice('Boulder Strike incoming!');
    } else if (id === 'reinforcements') {
      this.spawnRing(col, row, '#3B82F6', 2.4);
      const types: UnitType[] = ['swordsman', 'swordsman', 'archer', 'knight'];
      for (let i = 0; i < types.length; i++) {
        const u = this.spawnUnit(
          this.humanSlotIndex,
          types[i],
          col + (i - 1.5) * 0.9,
          row + (i % 2 === 0 ? -0.6 : 0.6),
        );
        u.selected = true;
      }
      this.showNotice('Reinforcement Squad deployed!');
    } else if (id === 'field_heal') {
      this.spawnRing(col, row, '#10B981', def.radius);
      let healed = 0;
      for (const u of this.units) {
        if (u.team === human.team && Math.hypot(u.col - col, u.row - row) <= def.radius) {
          u.hp = Math.min(u.maxHp, u.hp + 120);
          healed++;
        }
      }
      this.spawnFloatingText(col, row, `+HP (${healed})`, '#34D399');
      this.showNotice(`Healed ${healed} friendly troops!`);
    }
    this.emitHud();
  }

  private spawnRing(col: number, row: number, color: string, size: number): void {
    this.particles.push({
      kind: 'ring',
      x: col,
      y: row,
      z: 0,
      color,
      life: 0.75,
      maxLife: 0.75,
      size,
    });
  }

  private spawnFloatingText(col: number, row: number, text: string, color: string): void {
    this.particles.push({
      kind: 'text',
      x: col,
      y: row,
      z: 22,
      color,
      life: 1.0,
      maxLife: 1.0,
      size: 12,
      text,
    });
  }

  private showNotice(msg: string): void {
    this.placementNotice = msg;
    this.noticeTimer = 2.6;
  }

  // ------------------------------------------------------------------
  // Simulation Loop
  // ------------------------------------------------------------------

  private loop = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.updateCameraKeyboard(dt);
    if (this.phase === 'playing' && !this.paused) {
      if (this.pendingOutcome) {
        // Dramatic 1.5s crumbling Keep FX before showing Victory / Defeat modal
        this.pendingOutcome.timer -= dt;
        this.pendingOutcome.fxTimer -= dt;
        if (this.pendingOutcome.fxTimer <= 0) {
          this.pendingOutcome.fxTimer = 0.22;
          this.spawnRing(
            this.pendingOutcome.col + (Math.random() - 0.5) * 2.2,
            this.pendingOutcome.row + (Math.random() - 0.5) * 2.2,
            Math.random() > 0.4 ? '#F59E0B' : '#EF4444',
            2.6,
          );
          this.spawnFloatingText(
            this.pendingOutcome.col + (Math.random() - 0.5) * 1.4,
            this.pendingOutcome.row,
            this.pendingOutcome.victory ? '✦' : '!',
            this.pendingOutcome.victory ? '#FDE047' : '#FCA5A5',
          );
        }
        // Tick down existing particles/rings cleanly
        for (let i = this.particles.length - 1; i >= 0; i--) {
          this.particles[i].life -= dt;
          if (this.particles[i].kind === 'text') this.particles[i].z += dt * 16;
          if (this.particles[i].life <= 0) this.particles.splice(i, 1);
        }
        if (this.pendingOutcome.timer <= 0) {
          const outcome = this.pendingOutcome.victory;
          this.pendingOutcome = null;
          this.finishMatch(outcome);
        }
      } else {
        const simDt = dt * this.gameSpeed;
        this.elapsedTime += simDt;
        this.updateSimulation(simDt);
        if (
          this.config.timeLimitSec &&
          this.config.timeLimitSec > 0 &&
          this.elapsedTime >= this.config.timeLimitSec &&
          !this.pendingOutcome
        ) {
          const human = this.slots[this.humanSlotIndex];
          const slotScore = (st: SlotState) =>
            (st.alive ? st.keepHp * 0.5 : 0) +
            st.resources.gold +
            (st.resources.wood + st.resources.stone + st.resources.iron * 2 + st.resources.food) * 0.4;
          const humanScore = human ? slotScore(human) : 0;
          const bestEnemy = this.slots
            .filter((s) => s.alive && human && s.team !== human.team)
            .reduce((mx, s) => Math.max(mx, slotScore(s)), 0);
          this.finishMatch(humanScore >= bestEnemy);
        }
      }
    }

    this.render();
    this.drawMinimap();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.25) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private updateCameraKeyboard(dt: number): void {
    const panSpeed = 480 / this.zoom;
    let dx = 0;
    let dy = 0;
    if (this.keysPressed.has('ArrowLeft') || this.keysPressed.has('KeyA')) dx -= 1;
    if (this.keysPressed.has('ArrowRight') || this.keysPressed.has('KeyD')) dx += 1;
    if (this.keysPressed.has('ArrowUp') || this.keysPressed.has('KeyW')) dy -= 1;
    if (this.keysPressed.has('ArrowDown') || this.keysPressed.has('KeyS')) dy += 1;
    if (dx !== 0 || dy !== 0) {
      this.camX += dx * panSpeed * dt;
      this.camY += dy * panSpeed * dt;
      this.clampCamera();
    }
  }

  private updateSimulation(dt: number): void {
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.placementNotice = null;
    }
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) this.incomingWaveBanner = null;
    }
    if (this.arrowSfxCd > 0) this.arrowSfxCd -= dt;
    if (this.clashSfxCd > 0) this.clashSfxCd -= dt;

    if (this.peaceTimeRemaining > 0) {
      this.peaceTimeRemaining = Math.max(0, this.peaceTimeRemaining - dt);
    }

    // Extreme Power passive recharge
    this.powerCharge = Math.min(100, this.powerCharge + dt * 1.9);

    this.updateEconomyAndLedger(dt);
    this.updateWorkers(dt);
    this.updateTrainingQueue(dt);
    this.updateOutposts(dt);
    this.updateAiLords(dt);
    this.updateDefensiveTowers(dt);
    this.updateUnits(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);
    this.checkVictoryDefeat();
  }

  private updateEconomyAndLedger(dt: number): void {
    const taxDef = getTaxRateById(this.taxRate);
    const rationDef = getRationLevelById(this.rationLevel);

    // Food variety bonus (Apples + Bread!)
    const hasApples = this.appleStock > 2;
    const hasBread = this.breadStock > 2;
    const variety = (hasApples ? 1 : 0) + (hasBread ? 1 : 0);

    let shrineBonus = 0;
    for (const b of this.buildings) {
      if (b.slotIndex !== this.humanSlotIndex) continue;
      shrineBonus += getBuildingById(b.type).popularityBonus ?? 0;
    }

    const totalFood = Math.max(0, this.appleStock + this.breadStock);
    this.resources.food = Math.round(totalFood);
    const effRationDelta = totalFood < 1 && rationDef.id !== 'none' ? -18 : rationDef.popularityDelta;

    const target = Math.max(
      0,
      Math.min(100, 50 + effRationDelta + taxDef.popularityDelta + (variety > 1 ? 8 : 0) + Math.min(28, shrineBonus)),
    );
    this.popularityTarget = target;
    this.popularity += (target - this.popularity) * Math.min(1, dt * 0.45);

    // Consume food rations
    this.foodConsumeTimer += dt;
    if (this.foodConsumeTimer >= 2.0) {
      this.foodConsumeTimer = 0;
      const consume = Math.max(0, rationDef.foodPerPopPerSec * 2 * Math.max(4, this.populationUsed));
      if (consume > 0 && totalFood > 0) {
        const takeApple = Math.min(this.appleStock, consume * 0.55);
        this.appleStock = Math.max(0, this.appleStock - takeApple);
        const rem = consume - takeApple;
        this.breadStock = Math.max(0, this.breadStock - rem);
      }
      this.resources.food = Math.round(this.appleStock + this.breadStock);
    }

    // Collect tax gold
    this.taxCollectTimer += dt;
    if (this.taxCollectTimer >= 2.0) {
      this.taxCollectTimer = 0;
      const goldGain = Math.round(taxDef.goldPerPopPerSec * 2 * Math.max(4, this.populationUsed));
      if (goldGain > 0) {
        this.resources.gold += goldGain;
      }
    }

    // Keep baseline small wood/gold trickle for AI slots
    for (const st of this.slots) {
      if (st.isHuman || !st.alive) continue;
      st.resources.gold += dt * (4.5 * (st.lord?.goldBoost ?? 1));
      st.resources.wood += dt * 3.5;
      st.resources.stone += dt * 2.5;
      st.resources.iron += dt * 1.4;
    }

    // Population growth/decline driven by Popularity (>50 grows, <50 leaves)
    this.popGrowthTimer += dt;
    if (this.popGrowthTimer >= 4.0) {
      this.popGrowthTimer = 0;
      if (this.popularity >= 52 && this.populationUsed < this.populationCap) {
        this.populationUsed++;
      } else if (this.popularity < 42 && this.populationUsed > 4) {
        this.populationUsed--;
      }
    }
  }

  private findNearestDepot(
    slotIndex: number,
    col: number,
    row: number,
    targetType: 'stockpile' | 'granary' | 'armory',
  ): {col: number; row: number} {
    let best = {col: this.slots[slotIndex].keepCol, row: this.slots[slotIndex].keepRow};
    let bestDist = Infinity;
    for (const b of this.buildings) {
      if (b.slotIndex === slotIndex && b.type === targetType) {
        const d = Math.hypot(b.col - col, b.row - row);
        if (d < bestDist) {
          bestDist = d;
          best = {col: b.col, row: b.row};
        }
      }
    }
    return best;
  }

  private updateWorkers(dt: number): void {
    const workerSpeed = 2.6;
    for (let i = this.workers.length - 1; i >= 0; i--) {
      const w = this.workers[i];
      if (!this.buildingGrid.has(this.tileKey(w.workCol, w.workRow))) {
        this.workers.splice(i, 1);
        continue;
      }

      const isWeapon =
        w.outputType === 'bow' ||
        w.outputType === 'spear' ||
        w.outputType === 'sword_armor';

      if (w.state === 'gathering') {
        w.timer -= dt;
        if (w.timer <= 0) {
          const isFood =
            w.outputType === 'apple' ||
            w.outputType === 'wheat' ||
            w.outputType === 'flour' ||
            w.outputType === 'bread';
          const depot = this.findNearestDepot(
            w.slotIndex,
            w.workCol,
            w.workRow,
            isFood ? 'granary' : 'stockpile',
          );
          w.targetCol = depot.col;
          w.targetRow = depot.row;
          w.carry = w.outputType;
          w.state = 'to_depot';
        }
      } else if (w.state === 'crafting') {
        w.timer -= dt;
        if (w.timer <= 0) {
          const armory = this.findNearestDepot(w.slotIndex, w.workCol, w.workRow, 'armory');
          w.targetCol = armory.col;
          w.targetRow = armory.row;
          w.carry = w.outputType;
          w.hasRaw = false;
          w.state = 'to_depot';
        }
      } else {
        const dx = w.targetCol - w.col;
        const dy = w.targetRow - w.row;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.25) {
          if (w.state === 'to_stockpile') {
            // Weapon maker fetches raw Wood (bow/spear) or Iron (sword_armor) from Stockpile
            const needIron = w.outputType === 'sword_armor';
            const rawCost = needIron ? 2 : 3;
            const avail = needIron ? this.resources.iron : this.resources.wood;
            if (avail >= rawCost) {
              if (needIron) this.resources.iron -= rawCost;
              else this.resources.wood -= rawCost;
              w.hasRaw = true;
              w.carry = needIron ? 'iron' : 'wood';
              w.targetCol = w.workCol;
              w.targetRow = w.workRow;
              w.state = 'to_work';
            } else {
              w.timer = 1.6;
              w.carry = 'none';
            }
          } else if (w.state === 'to_depot') {
            const yieldAmt = w.yieldAmount;
            if (w.outputType === 'wood') {
              this.resources.wood += yieldAmt;
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt}`, '#FEF08A');
            } else if (w.outputType === 'stone') {
              this.resources.stone += yieldAmt;
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt}`, '#FEF08A');
            } else if (w.outputType === 'iron') {
              this.resources.iron += yieldAmt;
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt}`, '#FEF08A');
            } else if (w.outputType === 'apple') {
              this.appleStock += yieldAmt;
              this.resources.food = Math.round(this.appleStock + this.breadStock);
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt}`, '#FEF08A');
            } else if (w.outputType === 'bread') {
              this.breadStock += yieldAmt;
              this.resources.food = Math.round(this.appleStock + this.breadStock);
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt}`, '#FEF08A');
            } else if (w.outputType === 'wheat' || w.outputType === 'flour') {
              this.breadStock += Math.round(yieldAmt * 0.45);
              this.resources.food = Math.round(this.appleStock + this.breadStock);
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt}`, '#FEF08A');
            } else if (w.outputType === 'bow') {
              this.weapons.bows += yieldAmt;
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt} Bow`, '#FDE047');
            } else if (w.outputType === 'spear') {
              this.weapons.spears += yieldAmt;
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt} Spear`, '#FDE047');
            } else if (w.outputType === 'sword_armor') {
              this.weapons.swords += yieldAmt;
              this.weapons.armor += yieldAmt;
              this.spawnFloatingText(w.col, w.row, `+${yieldAmt} Swd/Arm`, '#7DD3FC');
            }
            w.carry = 'none';
            if (isWeapon) {
              const stock = this.findNearestDepot(w.slotIndex, w.workCol, w.workRow, 'stockpile');
              w.targetCol = stock.col;
              w.targetRow = stock.row;
              w.state = 'to_stockpile';
            } else {
              w.targetCol = w.workCol;
              w.targetRow = w.workRow;
              w.state = 'to_work';
            }
          } else {
            // Arrived back at workshop/building
            if (isWeapon && w.hasRaw) {
              w.state = 'crafting';
              w.carry = 'none';
              w.timer = w.outputType === 'sword_armor' ? 3.2 : 2.6;
            } else {
              w.state = 'gathering';
              const tile = this.getTile(w.workCol, w.workRow);
              const oasisBonus =
                (w.outputType === 'apple' || w.outputType === 'wheat') && tile?.terrain === 'oasis'
                  ? 0.65
                  : 1.0;
              w.timer = 1.8 * oasisBonus;
            }
          }
        } else {
          w.col += (dx / dist) * workerSpeed * dt;
          w.row += (dy / dist) * workerSpeed * dt;
          w.bob += dt * 11;
        }
      }
    }
  }

  private updateTrainingQueue(dt: number): void {
    if (this.trainingQueue.length === 0) return;
    const barracksCount = Math.max(
      1,
      this.buildings.filter((b) => b.slotIndex === this.humanSlotIndex && b.type === 'barracks').length,
    );
    const speedMult = 1 + (barracksCount - 1) * 0.35;
    const head = this.trainingQueue[0];
    head.remaining -= dt * speedMult;
    if (head.remaining <= 0) {
      this.trainingQueue.shift();
      const human = this.slots[this.humanSlotIndex];
      const reqType: BuildingType =
        head.type === 'catapult' || head.type === 'ram' ? 'workshop' : 'barracks';
      const spawnBld = this.buildings.find(
        (b) => b.slotIndex === this.humanSlotIndex && b.type === reqType,
      );
      const sx = (spawnBld?.col ?? human.keepCol) + (Math.random() - 0.5) * 1.8;
      const sy = (spawnBld?.row ?? human.keepRow) + (Math.random() - 0.5) * 1.8;
      this.spawnUnit(this.humanSlotIndex, head.type, sx, sy);
      this.unitsTrained++;
      this.populationUsed++;
      this.sound.playRecruit();
    }
  }

  private updateOutposts(dt: number): void {
    for (const op of this.outposts) {
      if (op.ownerSlot === null) continue;
      const owner = this.slots[op.ownerSlot];
      if (!owner || !owner.alive) continue;
      op.spawnTimer -= dt;
      if (op.spawnTimer <= 0) {
        op.spawnTimer = op.spawnInterval;
        const unitType: UnitType = Math.random() > 0.45 ? 'raider' : 'archer';
        const u = this.spawnUnit(op.ownerSlot, unitType, op.col + 1.2, op.row + 1.2);
        // Send outpost spawns toward nearest enemy keep if not in peace time
        if (!owner.isHuman && this.peaceTimeRemaining <= 0) {
          const target = this.findNearestEnemySlot(owner);
          if (target) {
            u.orderCol = target.keepCol;
            u.orderRow = target.keepRow;
          }
        }
      }
    }
  }

  private getAiPerimeterPlan(
    keepCol: number,
    keepRow: number,
    frontDir: number,
    radius: number,
  ): Array<{col: number; row: number; type: BuildingType}> {
    const plan: Array<{col: number; row: number; type: BuildingType}> = [];
    const r = Math.floor(radius);
    const kc = Math.floor(keepCol);
    const kr = Math.floor(keepRow);
    const frontRow = kr + frontDir * r;
    const backRow = kr - frontDir * r;
    // 4 Corner Watchtowers first for strong visible castle silhouettes
    plan.push({col: kc - r, row: frontRow, type: 'watchtower'});
    plan.push({col: kc + r, row: frontRow, type: 'watchtower'});
    plan.push({col: kc - r, row: backRow, type: 'watchtower'});
    plan.push({col: kc + r, row: backRow, type: 'watchtower'});
    // Front wall with centered Gatehouse
    for (let dx = -r + 1; dx <= r - 1; dx++) {
      plan.push({col: kc + dx, row: frontRow, type: dx === 0 ? 'gatehouse' : 'wall'});
    }
    // Side walls
    for (let i = 1; i < r * 2; i++) {
      const rr = Math.min(frontRow, backRow) + i;
      plan.push({col: kc - r, row: rr, type: 'wall'});
      plan.push({col: kc + r, row: rr, type: 'wall'});
    }
    // Back wall
    for (let dx = -r + 1; dx <= r - 1; dx++) {
      plan.push({col: kc + dx, row: backRow, type: 'wall'});
    }
    return plan;
  }

  private updateAiLords(dt: number): void {
    if (this.config.playMode === 'freebuild') return;

    for (let si = 0; si < this.slots.length; si++) {
      const st = this.slots[si];
      if (st.isHuman || !st.alive || !st.lord) continue;
      const lord = st.lord;
      const frontDir = st.keepRow < this.size / 2 ? 1 : -1;
      const radius = lord.castleStrength >= 0.72 ? 5 : 4;

      // AI rectangular castle perimeter construction
      st.aiBuildTimer -= dt;
      if (st.aiBuildTimer <= 0) {
        st.aiBuildTimer = Math.max(2.6, 6.2 - lord.castleStrength * 2.8);
        const plan = this.getAiPerimeterPlan(st.keepCol, st.keepRow, frontDir, radius);

        if (st.aiWallRingBuilt < plan.length) {
          const step = plan[st.aiWallRingBuilt];
          st.aiWallRingBuilt++;
          const placed = this.placeBuildingRaw(si, step.type, step.col, step.row);
          if (placed && step.type === 'watchtower') {
            // Garrison perched archer on newly built corner watchtower!
            const arch = this.spawnUnit(si, 'archer', step.col, step.row);
            arch.garrisonBuildingId = placed.id;
            arch.elevationPx = 30;
          }
        } else {
          const candidates: BuildingType[] = [
            'hovel',
            'barracks',
            'workshop',
            'mercenary',
            'armory',
            'bastion',
          ];
          const pick = candidates[st.aiPhase % candidates.length];
          st.aiPhase++;
          const ox = Math.floor((Math.random() - 0.5) * 6);
          const oy = Math.floor((Math.random() - 0.5) * 5);
          this.placeBuildingRaw(si, pick, st.keepCol + ox, st.keepRow + oy);
        }
      }

      // AI unit recruitment (balanced army + occasional Siege Engine)
      st.aiTrainTimer -= dt;
      if (st.aiTrainTimer <= 0) {
        st.aiTrainTimer = Math.max(2.4, 5.2 - lord.aggression * 2.1);
        const aiUnits = this.units.filter((u) => u.slotIndex === si && u.garrisonBuildingId === null);
        if (aiUnits.length < 26) {
          const hasSiege = aiUnits.some((u) => u.type === 'catapult' || u.type === 'ram');
          let unitType: UnitType;
          if (!hasSiege && this.peaceTimeRemaining <= 0 && Math.random() < 0.28 + lord.castleStrength * 0.18) {
            unitType = Math.random() < 0.52 ? 'catapult' : 'ram';
          } else {
            unitType = lord.preferredUnits[Math.floor(Math.random() * lord.preferredUnits.length)];
          }
          this.spawnUnit(
            si,
            unitType,
            st.keepCol + (Math.random() - 0.5) * 4,
            st.keepRow + frontDir * (radius + 1.2),
          );
        }
      }

      // AI coordinated assault waves (melee + ranged + Catapult/Ram together!)
      if (this.peaceTimeRemaining <= 0) {
        st.aiAttackTimer -= dt;
        if (st.aiAttackTimer <= 0) {
          st.aiAttackTimer = Math.max(20, 36 - lord.aggression * 12);
          const enemy = this.findNearestEnemySlot(st);
          if (enemy) {
            const idleUnits = this.units.filter(
              (u) => u.slotIndex === si && u.type !== 'lord' && u.garrisonBuildingId === null,
            );
            const siegeUnits = idleUnits.filter((u) => u.type === 'catapult' || u.type === 'ram');
            const meleeUnits = idleUnits.filter((u) => !getUnitById(u.type).isRanged && u.type !== 'ram');
            const rangedUnits = idleUnits.filter((u) => getUnitById(u.type).isRanged && u.type !== 'catapult');

            const targetOp = this.outposts.find((o) => o.team !== st.team);
            const targetIsOutpost = Boolean(targetOp && Math.random() < 0.22);
            const tx = targetIsOutpost ? targetOp!.col : enemy.keepCol;
            const ty = targetIsOutpost ? targetOp!.row : enemy.keepRow;

            const wave: UnitEntity[] = [
              ...siegeUnits.slice(0, 2),
              ...meleeUnits.slice(0, Math.max(3, lord.attackWaveBase)),
              ...rangedUnits.slice(0, Math.max(2, Math.floor(lord.attackWaveBase * 0.7))),
            ];

            if (wave.length >= 3) {
              for (const u of wave) {
                u.orderCol = tx + (Math.random() - 0.5) * 2.2;
                u.orderRow = ty + (Math.random() - 0.5) * 2.2;
                if (!targetIsOutpost) {
                  u.focusTargetType = 'keep';
                  u.focusTargetId = enemy.config.slotIndex;
                }
              }
              if (enemy.isHuman && !targetIsOutpost) {
                const hasSiege = siegeUnits.length > 0;
                this.incomingWaveBanner = hasSiege
                  ? `${lord.name}'s Siege Wave (w/ ${siegeUnits[0].type === 'ram' ? 'Battering Ram' : 'Catapult'})!`
                  : `${lord.name}'s Attack Wave approaching!`;
                this.waveBannerTimer = 6.5;
                this.sound.playHorn();
              }
            }
          }
        }
      }
    }
  }

  private updateDefensiveTowers(dt: number): void {
    for (const b of this.buildings) {
      if (b.type !== 'watchtower' && b.type !== 'bastion') continue;
      const def = getBuildingById(b.type);
      b.attackTimer -= dt;
      if (b.attackTimer > 0) continue;

      const range = def.range ?? 8;
      const target = this.findNearestEnemyUnit(b.team, b.col, b.row, range);
      if (target) {
        b.attackTimer = def.attackCooldown ?? 0.9;
        this.projectiles.push({
          kind: 'arrow',
          slotIndex: b.slotIndex,
          team: b.team,
          startX: b.col,
          startY: b.row,
          targetX: target.col,
          targetY: target.row,
          t: 0,
          speed: 3.1,
          damage: def.attackDamage ?? 16,
          splashRadius: 0.4,
          buildingDamageMult: 0.3,
          arcHeight: 45,
        });
      }
    }
  }

  private updateUnits(dt: number): void {
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (u.hp <= 0) {
        if (u.team !== this.slots[this.humanSlotIndex]?.team) {
          this.enemiesDefeated++;
          this.powerCharge = Math.min(100, this.powerCharge + 3.2);
        } else if (u.type !== 'lord') {
          this.populationUsed = Math.max(0, this.populationUsed - 1);
        }
        this.units.splice(i, 1);
        continue;
      }

      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);
      if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt * 3.5);
      if (u.attackTimer > 0) u.attackTimer -= dt;

      // Sync garrisoned elevation
      if (u.garrisonBuildingId !== null) {
        const gb = this.buildings.find((b) => b.id === u.garrisonBuildingId);
        if (!gb) {
          u.garrisonBuildingId = null;
          u.elevationPx = 0;
        } else {
          u.col = gb.col;
          u.row = gb.row;
          u.elevationPx = gb.type === 'wall' ? 22 : gb.type === 'watchtower' ? 44 : 46;
        }
      }

      const effRange = u.range + (u.garrisonBuildingId !== null ? 2.5 : 0);
      const unitDef = getUnitById(u.type);

      // Search nearest hostile target within engagement range
      let targetUnit: UnitEntity | null = null;
      let targetBld: BuildingEntity | null = null;
      let targetOutpost: OutpostEntity | null = null;
      let targetKeep: SlotState | null = null;
      let targetDist = effRange;

      // Honor peace time (don't attack rival Keeps/units until peace ends)
      if (this.peaceTimeRemaining <= 0) {
        targetUnit = this.findNearestEnemyUnit(u.team, u.col, u.row, effRange + 1.2);
        if (targetUnit) {
          targetDist = Math.hypot(targetUnit.col - u.col, targetUnit.row - u.row);
        } else {
          // Check enemy outpost
          for (const op of this.outposts) {
            if (op.team === u.team) continue;
            const d = Math.hypot(op.col - u.col, op.row - u.row);
            if (d <= effRange + 0.8 && d < targetDist + 0.8) {
              targetOutpost = op;
              targetDist = d;
            }
          }
          // Check enemy building
          if (!targetOutpost) {
            for (const b of this.buildings) {
              if (b.team === u.team) continue;
              const d = Math.hypot(b.col - u.col, b.row - u.row);
              if (d <= effRange + 0.6) {
                targetBld = b;
                targetDist = d;
                break;
              }
            }
          }
          // Check enemy keep
          if (!targetOutpost && !targetBld) {
            for (const st of this.slots) {
              if (!st.alive || st.team === u.team) continue;
              const d = Math.hypot(st.keepCol - u.col, st.keepRow - u.row);
              if (d <= effRange + 1.4) {
                targetKeep = st;
                targetDist = d;
                break;
              }
            }
          }
        }
      }

      if (targetUnit || targetOutpost || targetBld || targetKeep) {
        const tx = targetUnit?.col ?? targetOutpost?.col ?? targetBld?.col ?? targetKeep!.keepCol;
        const ty = targetUnit?.row ?? targetOutpost?.row ?? targetBld?.row ?? targetKeep!.keepRow;

        if (targetDist <= effRange + 0.5 || u.garrisonBuildingId !== null) {
          if (u.attackTimer <= 0) {
            u.attackTimer = u.attackCooldown;
            u.attackAnim = 1;
            if (unitDef.isRanged) {
              if (u.type === 'catapult') {
                this.sound.playBoulderBoom();
              } else if (this.arrowSfxCd <= 0) {
                this.sound.playBowTwang();
                this.arrowSfxCd = 0.08;
              }
              this.projectiles.push({
                kind: u.type === 'catapult' ? 'boulder' : u.type === 'fire_thrower' ? 'fire' : 'arrow',
                slotIndex: u.slotIndex,
                team: u.team,
                startX: u.col,
                startY: u.row,
                targetX: tx,
                targetY: ty,
                t: 0,
                speed: u.type === 'catapult' ? 1.5 : 2.9,
                damage: u.damage,
                splashRadius: unitDef.splashRadius ?? 0.35,
                buildingDamageMult: unitDef.buildingDamageMult ?? 0.6,
                arcHeight: u.type === 'catapult' ? 68 : 30,
              });
            } else {
              // Instant melee strike / Battering Ram smash
              if (u.type === 'ram' && (targetBld || targetKeep || targetOutpost)) {
                this.sound.playBoulderBoom();
              } else if (this.clashSfxCd <= 0) {
                this.sound.playSwordClash();
                this.clashSfxCd = 0.12;
              }
              if (targetUnit) {
                const dmgReduction = targetUnit.garrisonBuildingId !== null ? 0.6 : 1.0;
                targetUnit.hp -= u.damage * dmgReduction;
                targetUnit.hitFlash = 0.14;
              } else if (targetOutpost) {
                this.damageOutpost(targetOutpost, u.damage * (unitDef.buildingDamageMult ?? 1), u.slotIndex, u.team);
              } else if (targetBld) {
                this.damageBuilding(targetBld, u.damage * (unitDef.buildingDamageMult ?? 1));
              } else if (targetKeep) {
                targetKeep.keepHp = Math.max(0, targetKeep.keepHp - u.damage * (u.type === 'ram' ? 1.8 : 1));
              }
            }
          }
          continue;
        }
      }

      // Movement toward order coordinate
      if (u.garrisonBuildingId === null && u.orderCol !== null && u.orderRow !== null) {
        const dx = u.orderCol - u.col;
        const dy = u.orderRow - u.row;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.3) {
          const stepCol = u.col + (dx / dist) * u.speed * dt;
          const stepRow = u.row + (dy / dist) * u.speed * dt;
          const tileR = Math.round(stepRow);
          const tileC = Math.round(stepCol);
          const nextTile = this.getTile(tileC, tileR);
          const blockedTerrain = nextTile && (nextTile.terrain === 'water' || nextTile.terrain === 'cliff');
          const bld = this.buildingGrid.get(this.tileKey(tileC, tileR));

          // Gatehouse lets allies pass; Assassins scale right over enemy walls!
          const blockedByWall =
            bld &&
            (bld.type === 'wall' || bld.type === 'gatehouse') &&
            bld.team !== u.team &&
            !unitDef.canScaleWalls;

          if (blockedByWall) {
            if (u.attackTimer <= 0) {
              u.attackTimer = u.attackCooldown;
              this.damageBuilding(bld, u.damage * (unitDef.buildingDamageMult ?? 1));
            }
          } else if (!blockedTerrain) {
            u.col = Math.max(0.5, Math.min(this.size - 0.5, stepCol));
            u.row = Math.max(0.5, Math.min(this.size - 0.5, stepRow));
            u.bob += dt * 9;
          } else {
            // Slide around obstacle
            u.col += -Math.sign(dy) * u.speed * 0.55 * dt;
            u.row += Math.sign(dx) * u.speed * 0.55 * dt;
          }
        }
      }
    }
  }

  private damageBuilding(b: BuildingEntity, dmg: number): void {
    b.hp -= dmg;
    if (b.hp <= 0) {
      const idx = this.buildings.indexOf(b);
      if (idx >= 0) this.buildings.splice(idx, 1);
      this.buildingGrid.delete(this.tileKey(b.col, b.row));
      this.spawnRing(b.col, b.row, '#F97316', 1.4);
      if (b.slotIndex === this.humanSlotIndex) this.recalculatePopulationCap();
    }
  }

  private damageOutpost(op: OutpostEntity, dmg: number, attackerSlot: number, attackerTeam: number): void {
    op.hp -= dmg;
    if (op.hp <= 0) {
      op.ownerSlot = attackerSlot;
      op.team = attackerTeam;
      op.hp = op.maxHp;
      op.spawnTimer = 10;
      const banner = this.slots[attackerSlot]?.bannerHex ?? '#F5A623';
      this.spawnRing(op.col, op.row, banner, 2.5);
      this.sound.playCapture();
      if (this.slots[attackerSlot]?.isHuman) {
        this.outpostsCaptured++;
        this.powerCharge = Math.min(100, this.powerCharge + 14);
        this.showNotice('Outpost Captured! +14% Extreme Power');
      } else {
        this.showNotice('An Outpost has fallen to enemy forces!');
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.t += dt * p.speed;
      if (p.t >= 1) {
        if (p.kind === 'boulder' || p.kind === 'fire') this.sound.playBoulderBoom();
        // Apply splash/direct impact (Battering Ram resists 72% arrow damage!)
        for (const u of this.units) {
          if (u.team === p.team) continue;
          if (Math.hypot(u.col - p.targetX, u.row - p.targetY) <= p.splashRadius + 0.55) {
            const red = u.garrisonBuildingId !== null ? 0.6 : 1.0;
            const arrowRes =
              p.kind === 'arrow' ? (getUnitById(u.type).arrowResistance ?? 0) : 0;
            u.hp -= p.damage * red * (1 - arrowRes);
            u.hitFlash = 0.14;
          }
        }
        for (const op of this.outposts) {
          if (op.team === p.team) continue;
          if (Math.hypot(op.col - p.targetX, op.row - p.targetY) <= p.splashRadius + 0.9) {
            this.damageOutpost(op, p.damage * p.buildingDamageMult, p.slotIndex, p.team);
          }
        }
        for (const b of [...this.buildings]) {
          if (b.team === p.team) continue;
          if (Math.hypot(b.col - p.targetX, b.row - p.targetY) <= p.splashRadius + 0.6) {
            this.damageBuilding(b, p.damage * p.buildingDamageMult);
          }
        }
        for (const st of this.slots) {
          if (!st.alive || st.team === p.team) continue;
          if (Math.hypot(st.keepCol - p.targetX, st.keepRow - p.targetY) <= p.splashRadius + 1.4) {
            st.keepHp = Math.max(0, st.keepHp - p.damage * p.buildingDamageMult * 0.7);
          }
        }
        if (p.kind === 'boulder' || p.kind === 'fire') {
          this.spawnRing(p.targetX, p.targetY, p.kind === 'fire' ? '#F97316' : '#CBD5E1', p.splashRadius);
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.kind === 'text') pt.z += dt * 20;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  private findNearestEnemyUnit(myTeam: number, col: number, row: number, maxRange: number): UnitEntity | null {
    let best: UnitEntity | null = null;
    let bestDist = maxRange;
    for (const u of this.units) {
      if (u.team === myTeam) continue;
      const d = Math.hypot(u.col - col, u.row - row);
      if (d < bestDist) {
        bestDist = d;
        best = u;
      }
    }
    return best;
  }

  private findNearestEnemySlot(me: SlotState): SlotState | null {
    let best: SlotState | null = null;
    let bestDist = Infinity;
    for (const st of this.slots) {
      if (!st.alive || st.team === me.team) continue;
      const d = Math.hypot(st.keepCol - me.keepCol, st.keepRow - me.keepRow);
      if (d < bestDist) {
        bestDist = d;
        best = st;
      }
    }
    return best;
  }

  private checkVictoryDefeat(): void {
    if (this.config.playMode === 'freebuild' || this.pendingOutcome) return;

    let fallenKeep: {col: number; row: number} | null = null;
    for (const st of this.slots) {
      if (st.alive && st.keepHp <= 0) {
        st.alive = false;
        fallenKeep = {col: st.keepCol, row: st.keepRow};
        this.spawnRing(st.keepCol, st.keepRow, '#EF4444', 4.2);
        this.sound.playBoulderBoom();
      }
    }

    const human = this.slots[this.humanSlotIndex];
    if (!human.alive) {
      const target = fallenKeep ?? {col: human.keepCol, row: human.keepRow};
      this.camX = this.gridToIso(target.col, target.row).x;
      this.camY = this.gridToIso(target.col, target.row).y;
      this.clampCamera();
      this.sound.stopAmbientMusic();
      this.sound.playDefeat();
      this.pendingOutcome = {victory: false, timer: 1.5, fxTimer: 0.05, col: target.col, row: target.row};
      return;
    }

    const anyEnemyAlive = this.slots.some((s) => s.alive && s.team !== human.team);
    if (!anyEnemyAlive) {
      const target = fallenKeep ?? {col: human.keepCol, row: human.keepRow};
      if (fallenKeep) {
        this.camX = this.gridToIso(target.col, target.row).x;
        this.camY = this.gridToIso(target.col, target.row).y;
        this.clampCamera();
      }
      this.sound.stopAmbientMusic();
      this.sound.playVictory();
      this.pendingOutcome = {victory: true, timer: 1.5, fxTimer: 0.05, col: target.col, row: target.row};
    }
  }

  private finishMatch(victory: boolean): void {
    this.phase = victory ? 'victory' : 'defeat';
    this.sound.stopAmbientMusic();

    const {isNewRecord} = recordMatchResult(
      this.config.playerFaction,
      victory,
      this.elapsedTime,
    );

    if (victory && this.config.playMode === 'trail' && this.config.trailMissionId) {
      markTrailMissionComplete(this.config.trailMissionId);
    }

    this.matchSummary = {
      victory,
      elapsedSeconds: this.elapsedTime,
      buildingsConstructed: this.buildingsConstructed,
      unitsTrained: this.unitsTrained,
      enemiesDefeated: this.enemiesDefeated,
      outpostsCaptured: this.outpostsCaptured,
      isNewRecord,
      trailMissionId: this.config.trailMissionId,
    };
    this.emitHud();
  }

  // ------------------------------------------------------------------
  // Viewport-Culled Rendering (60 FPS on 64x64 / 80x80 maps!)
  // ------------------------------------------------------------------

  private render(): void {
    const ctx = this.ctx;
    const atlas = this.atlas;
    if (!atlas) return;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#0F1E36';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Apply camera transform
    ctx.translate(this.viewW / 2, this.viewH / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    // True Viewport Culling: calculate visible tile grid bounds from screen corners!
    const cTL = this.screenToGrid(0, 0);
    const cTR = this.screenToGrid(this.viewW, 0);
    const cBL = this.screenToGrid(0, this.viewH);
    const cBR = this.screenToGrid(this.viewW, this.viewH);
    const margin = 4;
    const minCol = Math.max(0, Math.floor(Math.min(cTL.col, cTR.col, cBL.col, cBR.col)) - margin);
    const maxCol = Math.min(this.size - 1, Math.ceil(Math.max(cTL.col, cTR.col, cBL.col, cBR.col)) + margin);
    const minRow = Math.max(0, Math.floor(Math.min(cTL.row, cTR.row, cBL.row, cBR.row)) - margin);
    const maxRow = Math.min(this.size - 1, Math.ceil(Math.max(cTL.row, cTR.row, cBL.row, cBR.row)) + margin);

    const waterFrame = Math.floor(this.elapsedTime * 2.2) % atlas.waterTiles.length;

    // Layer 1: Culled Terrain Tiles
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const tile = this.getTile(c, r);
        if (!tile) continue;
        const iso = this.gridToIso(c, r);
        let sprite: HTMLCanvasElement;
        if (tile.terrain === 'oasis') sprite = atlas.oasisTiles[tile.variant % atlas.oasisTiles.length];
        else if (tile.terrain === 'water') sprite = atlas.waterTiles[waterFrame];
        else if (tile.terrain === 'rock_ground') sprite = atlas.rockGroundTiles[tile.variant % atlas.rockGroundTiles.length];
        else if (tile.terrain === 'salt') sprite = atlas.saltTiles[tile.variant % atlas.saltTiles.length];
        else sprite = atlas.sandTiles[tile.variant % atlas.sandTiles.length];
        ctx.drawImage(sprite, iso.x - sprite.width / 2, iso.y - sprite.height / 2);
      }
    }

    // Layer 1b: Organic rounded shoreline blending decals (sand -> oasis grass -> water)
    const oasisBlend = atlas.oasisBlendSprite;
    const waterBlend = atlas.waterBlendSprite;
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const tile = this.getTile(c, r);
        if (!tile) continue;
        if (tile.terrain === 'oasis') {
          const iso = this.gridToIso(c, r);
          ctx.drawImage(oasisBlend, iso.x - oasisBlend.width / 2, iso.y - oasisBlend.height / 2);
        }
      }
    }
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const tile = this.getTile(c, r);
        if (!tile) continue;
        if (tile.terrain === 'water') {
          const iso = this.gridToIso(c, r);
          ctx.drawImage(waterBlend, iso.x - waterBlend.width / 2, iso.y - waterBlend.height / 2);
          // Subtle animated water shimmer highlight on interior water
          ctx.fillStyle = `rgba(210, 248, 255, ${0.14 + 0.08 * Math.sin(this.elapsedTime * 2.5 + c * 1.1 + r)})`;
          ctx.beginPath();
          ctx.ellipse(iso.x + Math.sin(this.elapsedTime + c) * 3, iso.y - 2, 12, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Placement highlight / wall drag preview / repair & demolish reticle
    if (this.phase === 'playing') {
      if (this.selectedBuild === 'wall' && this.wallDragPath.length > 0) {
        const stoneCost = this.wallDragPath.filter((p) => this.isBuildable(p.col, p.row)).length * 10;
        const canPayAll = this.resources.stone >= stoneCost;
        for (const p of this.wallDragPath) {
          const valid = this.isBuildable(p.col, p.row) && canPayAll;
          this.drawTileDiamondOutline(ctx, p.col, p.row, valid ? '#22C55E' : '#EF4444', valid ? 'rgba(34,197,94,0.30)' : 'rgba(239,68,68,0.28)');
        }
        const endP = this.wallDragPath[this.wallDragPath.length - 1];
        const eIso = this.gridToIso(endP.col, endP.row);
        ctx.fillStyle = '#0F1E36';
        ctx.fillRect(eIso.x - 24, eIso.y - 38, 48, 18);
        ctx.fillStyle = canPayAll ? '#86EFAC' : '#FCA5A5';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${stoneCost}S`, eIso.x, eIso.y - 25);
      } else if (this.hoverTile && this.selectedBuild) {
        const bDef = getBuildingById(this.selectedBuild);
        const valid =
          this.isBuildable(this.hoverTile.col, this.hoverTile.row) &&
          canAfford(this.resources, bDef.cost, 1);
        this.drawTileDiamondOutline(
          ctx,
          this.hoverTile.col,
          this.hoverTile.row,
          valid ? '#22C55E' : '#EF4444',
          valid ? 'rgba(34,197,94,0.28)' : 'rgba(239,68,68,0.28)',
        );
      } else if (this.hoverTile && this.toolMode !== 'none') {
        const isRepair = this.toolMode === 'repair';
        this.drawTileDiamondOutline(
          ctx,
          this.hoverTile.col,
          this.hoverTile.row,
          isRepair ? '#38BDF8' : '#F43F5E',
          isRepair ? 'rgba(56,189,248,0.24)' : 'rgba(244,63,94,0.24)',
        );
      } else if (this.hoverTile && this.activePower) {
        const def = getPowerById(this.activePower);
        const hIso = this.gridToIso(this.hoverTile.col, this.hoverTile.row);
        ctx.strokeStyle = def.accentHex;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = `${def.accentHex}28`;
        ctx.beginPath();
        ctx.ellipse(hIso.x, hIso.y, def.radius * HALF_W, def.radius * HALF_H, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Layer 2: Painter-sorted culled props, buildings, keeps, outposts, workers & units
    const drawList: Array<{depth: number; draw: () => void}> = [];

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const tile = this.getTile(c, r);
        if (!tile) continue;
        if (tile.terrain === 'cliff') {
          const iso = this.gridToIso(c, r);
          const sp = atlas.cliffSprites[tile.variant % atlas.cliffSprites.length];
          drawList.push({
            depth: c + r,
            draw: () => ctx.drawImage(sp, iso.x - 46, iso.y - 74),
          });
        } else if (tile.resource === 'tree') {
          const iso = this.gridToIso(c, r);
          const sp = atlas.palmSprites[tile.variant % atlas.palmSprites.length];
          drawList.push({
            depth: c + r + 0.05,
            draw: () => ctx.drawImage(sp, iso.x - 38, iso.y - 72),
          });
        } else if (tile.resource === 'stone') {
          const iso = this.gridToIso(c, r);
          const sp = atlas.boulderSprites[tile.variant % atlas.boulderSprites.length];
          drawList.push({
            depth: c + r + 0.04,
            draw: () => ctx.drawImage(sp, iso.x - 32, iso.y - 40),
          });
        } else if (tile.resource === 'iron') {
          const iso = this.gridToIso(c, r);
          const sp = atlas.ironSprites[tile.variant % atlas.ironSprites.length];
          drawList.push({
            depth: c + r + 0.04,
            draw: () => ctx.drawImage(sp, iso.x - 32, iso.y - 40),
          });
        }
      }
    }

    // Keeps
    for (const st of this.slots) {
      if (!st.alive) continue;
      if (st.keepCol < minCol - 3 || st.keepCol > maxCol + 3 || st.keepRow < minRow - 3 || st.keepRow > maxRow + 3) continue;
      const iso = this.gridToIso(st.keepCol, st.keepRow);
      drawList.push({
        depth: st.keepCol + st.keepRow + 0.5,
        draw: () =>
          drawKeepSprite(
            ctx,
            iso.x,
            iso.y,
            st.bannerHex,
            st.primaryHex,
            this.elapsedTime,
            st.keepHp,
            st.keepMaxHp,
            st.team === this.slots[this.humanSlotIndex]?.team,
          ),
      });
    }

    // Outposts
    for (const op of this.outposts) {
      if (op.col < minCol - 2 || op.col > maxCol + 2 || op.row < minRow - 2 || op.row > maxRow + 2) continue;
      const iso = this.gridToIso(op.col, op.row);
      const owner = op.ownerSlot !== null ? this.slots[op.ownerSlot] : null;
      drawList.push({
        depth: op.col + op.row + 0.35,
        draw: () =>
          drawOutpostSprite(
            ctx,
            iso.x,
            iso.y,
            owner ? owner.bannerHex : null,
            1 - op.spawnTimer / op.spawnInterval,
            this.elapsedTime,
            op.hp,
            op.maxHp,
            op.team === this.slots[this.humanSlotIndex]?.team,
          ),
      });
    }

    // Buildings
    for (const b of this.buildings) {
      if (b.col < minCol - 2 || b.col > maxCol + 2 || b.row < minRow - 2 || b.row > maxRow + 2) continue;
      const iso = this.gridToIso(b.col, b.row);
      const st = this.slots[b.slotIndex];
      let neighbors: WallNeighbors | undefined;
      if (b.type === 'wall' || b.type === 'gatehouse') {
        const isWallLike = (c: number, r: number) => {
          const nb = this.buildingGrid.get(this.tileKey(c, r));
          return !!nb && (nb.type === 'wall' || nb.type === 'gatehouse' || nb.type === 'watchtower' || nb.type === 'bastion');
        };
        neighbors = {
          n: isWallLike(b.col, b.row - 1),
          s: isWallLike(b.col, b.row + 1),
          e: isWallLike(b.col + 1, b.row),
          w: isWallLike(b.col - 1, b.row),
        };
      }
      let gateOpen = false;
      if (b.type === 'gatehouse') {
        gateOpen =
          this.units.some(
            (u) => u.team === b.team && u.garrisonBuildingId === null && Math.hypot(u.col - b.col, u.row - b.row) <= 2.2,
          ) ||
          this.workers.some(
            (w) => this.slots[w.slotIndex]?.team === b.team && Math.hypot(w.col - b.col, w.row - b.row) <= 2.2,
          );
      }
      const garrisonCount =
        b.type === 'watchtower' || b.type === 'bastion'
          ? this.units.filter((u) => u.garrisonBuildingId === b.id).length
          : 0;
      const armoryStock =
        b.type === 'armory'
          ? st.isHuman
            ? this.weapons
            : {bows: 4, spears: 4, swords: 3, armor: 3}
          : undefined;
      drawList.push({
        depth: b.col + b.row + 0.2,
        draw: () =>
          drawBuildingSprite(
            ctx,
            b.type,
            iso.x,
            iso.y,
            st.bannerHex,
            st.primaryHex,
            this.elapsedTime,
            b.hp,
            b.maxHp,
            st.team === this.slots[this.humanSlotIndex]?.team,
            neighbors,
            st.resources,
            garrisonCount,
            armoryStock,
            gateOpen,
          ),
      });
    }

    // Walking Peasants
    for (const w of this.workers) {
      if (w.col < minCol - 1 || w.col > maxCol + 1 || w.row < minRow - 1 || w.row > maxRow + 1) continue;
      const iso = this.gridToIso(w.col, w.row);
      drawList.push({
        depth: w.col + w.row + 0.25,
        draw: () => drawPeasantSprite(ctx, iso.x, iso.y, w.carry, w.bob),
      });
    }

    // Units
    for (const u of this.units) {
      if (u.col < minCol - 1 || u.col > maxCol + 1 || u.row < minRow - 1 || u.row > maxRow + 1) continue;
      const iso = this.gridToIso(u.col, u.row);
      const st = this.slots[u.slotIndex];
      drawList.push({
        depth: u.col + u.row + (u.garrisonBuildingId !== null ? 0.52 : 0.3),
        draw: () =>
          drawUnitSprite(
            ctx,
            u.type,
            iso.x,
            iso.y,
            st.primaryHex,
            st.secondaryHex,
            u.bob,
            u.hitFlash,
            u.attackAnim,
            u.hp,
            u.maxHp,
            st.team === this.slots[this.humanSlotIndex]?.team,
            u.selected,
            u.elevationPx,
          ),
      });
    }

    drawList.sort((a, b) => a.depth - b.depth);
    for (const item of drawList) item.draw();

    // Projectiles
    for (const p of this.projectiles) {
      if (p.t < 0) continue;
      const sIso = this.gridToIso(p.startX, p.startY);
      const tIso = this.gridToIso(p.targetX, p.targetY);
      const x = sIso.x + (tIso.x - sIso.x) * p.t;
      const y = sIso.y + (tIso.y - sIso.y) * p.t - Math.sin(p.t * Math.PI) * p.arcHeight;
      if (p.kind === 'boulder') {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.arc(x - 1.5, y - 1.5, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'fire') {
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(x, y, 2.0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#FEF3C7';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 2);
        ctx.lineTo(x + 4, y + 2);
        ctx.stroke();
      }
    }

    // Particles / shockwaves / floating resource texts
    for (const pt of this.particles) {
      const iso = this.gridToIso(pt.x, pt.y);
      const alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.kind === 'ring') {
        const prog = 1 - alpha;
        ctx.strokeStyle = pt.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(iso.x, iso.y, pt.size * HALF_W * (0.4 + prog * 0.7), pt.size * HALF_H * (0.4 + prog * 0.7), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (pt.kind === 'text' && pt.text) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#0F1E36';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pt.text, iso.x + 1, iso.y - pt.z + 1);
        ctx.fillStyle = pt.color;
        ctx.fillText(pt.text, iso.x, iso.y - pt.z);
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();

    // Screen-space PC left-drag box selection rectangle
    // Screen-space Selection Box (Marquee) & active touch gesture pill
    if (this.isBoxSelecting && this.boxSelectStart && this.boxSelectCurrent) {
      const x1 = Math.min(this.boxSelectStart.x, this.boxSelectCurrent.x);
      const y1 = Math.min(this.boxSelectStart.y, this.boxSelectCurrent.y);
      const rw = Math.abs(this.boxSelectCurrent.x - this.boxSelectStart.x);
      const rh = Math.abs(this.boxSelectCurrent.y - this.boxSelectStart.y);
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = 'rgba(74, 222, 128, 0.16)';
      ctx.strokeStyle = '#86EFAC';
      ctx.lineWidth = 1.8;
      ctx.fillRect(x1, y1, rw, rh);
      ctx.strokeRect(x1, y1, rw, rh);
      ctx.restore();
    }

    // Subtle expanding pulse ring when Long-Press (250ms) engages Box Select / Wall Drag
    if (this.longPressPulse) {
      const elapsed = (performance.now() - this.longPressPulse.startedAt) / 420;
      if (elapsed >= 1) {
        this.longPressPulse = null;
      } else {
        const radius = 12 + elapsed * 34;
        const alpha = 1 - elapsed;
        ctx.save();
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = this.longPressPulse.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(this.longPressPulse.x, this.longPressPulse.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = this.longPressPulse.color;
        ctx.beginPath();
        ctx.arc(this.longPressPulse.x, this.longPressPulse.y, 10 * (1 - elapsed * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (this.activeGestureLabel) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const label = this.activeGestureLabel;
      ctx.font = 'bold 11px monospace';
      const tw = ctx.measureText(label).width + 20;
      const bx = this.viewW / 2 - tw / 2;
      const by = this.viewH < 520 ? 36 : 48;
      ctx.fillStyle = 'rgba(15, 30, 54, 0.9)';
      ctx.strokeStyle = '#F5A623';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, this.viewW / 2, by + 11);
      ctx.restore();
    }
  }

  private drawTileDiamondOutline(
    ctx: CanvasRenderingContext2D,
    col: number,
    row: number,
    stroke: string,
    fill: string,
  ): void {
    const iso = this.gridToIso(col, row);
    ctx.beginPath();
    ctx.moveTo(iso.x, iso.y - HALF_H);
    ctx.lineTo(iso.x + HALF_W, iso.y);
    ctx.lineTo(iso.x, iso.y + HALF_H);
    ctx.lineTo(iso.x - HALF_W, iso.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  private drawMinimap(): void {
    const canvas = this.minimapCanvas;
    const terrain = this.minimapTerrainCanvas;
    if (!canvas || !terrain) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cw = w / this.size;
    const ch = h / this.size;

    ctx.drawImage(terrain, 0, 0, w, h);

    // Buildings
    for (const b of this.buildings) {
      ctx.fillStyle = this.slots[b.slotIndex]?.bannerHex ?? '#F5A623';
      ctx.fillRect(b.col * cw, b.row * ch, Math.max(1.8, cw), Math.max(1.8, ch));
    }

    // Outposts
    for (const op of this.outposts) {
      ctx.fillStyle = op.ownerSlot !== null ? this.slots[op.ownerSlot]?.bannerHex ?? '#FFF' : '#FDE68A';
      ctx.fillRect(op.col * cw - 1.5, op.row * ch - 1.5, 4, 4);
    }

    // Units
    for (const u of this.units) {
      ctx.fillStyle = this.slots[u.slotIndex]?.bannerHex ?? '#FFF';
      ctx.fillRect(u.col * cw, u.row * ch, 1.8, 1.8);
    }

    // Keeps
    for (const st of this.slots) {
      if (!st.alive) continue;
      ctx.fillStyle = st.bannerHex;
      ctx.fillRect(st.keepCol * cw - 2.5, st.keepRow * ch - 2.5, 5.5, 5.5);
    }

    // Camera viewport rect
    const center = this.screenToGrid(this.viewW / 2, this.viewH / 2);
    const spanC = (this.viewW / (this.zoom * TILE_W)) * 1.15;
    const spanR = (this.viewH / (this.zoom * TILE_H)) * 0.9;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.1;
    ctx.strokeRect((center.col - spanC / 2) * cw, (center.row - spanR / 2) * ch, spanC * cw, spanR * ch);
  }

  // ------------------------------------------------------------------
  // Pointer, Touch & Keyboard Input
  // ------------------------------------------------------------------

  private handleResize = (): void => {
    const host = this.canvas.parentElement ?? this.canvas;
    const rect = host.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    if (w === this.viewW && h === this.viewH && this.canvas.width > 0 && this.canvas.height > 0) return;
    this.viewW = w;
    this.viewH = h;
    const rawDpr = window.devicePixelRatio || 1;
    this.dpr =
      this.graphicsQuality === 'low'
        ? 1
        : this.graphicsQuality === 'medium'
          ? Math.min(1.5, rawDpr)
          : Math.min(2, rawDpr);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    if (!this.initialZoomApplied && this.viewH > 1) {
      this.initialZoomApplied = true;
      this.zoom = this.viewH < 520 ? 0.72 : 0.9;
    }
    this.clampCamera();
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleMouseDownPreventMiddle = (e: MouseEvent): void => {
    if (e.button === 1) e.preventDefault();
  };

  private clearLongPressTimer(): void {
    if (this.longPressTimer !== null) {
      window.clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
  }

  cancelActiveOrDeselect(): void {
    let changed = false;
    this.clearLongPressTimer();
    this.longPressPulse = null;
    if (this.wallDragStart || this.wallDragPath.length > 0) {
      this.wallDragStart = null;
      this.wallDragPath = [];
      this.activeGestureLabel = null;
      changed = true;
    }
    if (this.isBoxSelecting || this.boxSelectStart) {
      this.isBoxSelecting = false;
      this.boxSelectStart = null;
      this.boxSelectCurrent = null;
      this.activeGestureLabel = null;
      changed = true;
    }
    if (this.selectedBuild !== null) {
      this.selectedBuild = null;
      this.showNotice('Build cancelled');
      changed = true;
    } else if (this.toolMode !== 'none') {
      this.toolMode = 'none';
      this.showNotice('Tool cancelled');
      changed = true;
    } else if (this.activePower !== null) {
      this.activePower = null;
      this.showNotice('Power cancelled');
      changed = true;
    } else if (this.onCancelUi?.()) {
      changed = true;
    } else {
      let hadSel = false;
      for (const u of this.units) {
        if (u.selected) {
          u.selected = false;
          hadSel = true;
        }
      }
      if (hadSel) changed = true;
    }
    if (changed) this.emitHud();
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }
    this.keysPressed.add(e.code);
    if (e.code === 'Escape') {
      this.cancelActiveOrDeselect();
    } else if (e.code === 'Space' && this.phase === 'playing') {
      this.focusCameraOnHumanKeep();
      this.showNotice('Centered on Keep');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.adjustZoom(e.deltaY > 0 ? -0.1 : 0.1);
  };

  private gridToScreen(col: number, row: number): {x: number; y: number} {
    const iso = this.gridToIso(col, row);
    return {
      x: (iso.x - this.camX) * this.zoom + this.viewW / 2,
      y: (iso.y - this.camY) * this.zoom + this.viewH / 2,
    };
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.sound.unlock();
    this.canvas.setPointerCapture(e.pointerId);
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    this.pointers.set(e.pointerId, {x, y});

    // Two-finger pinch zoom (touch)
    if (this.pointers.size === 2) {
      this.clearLongPressTimer();
      this.longPressPulse = null;
      if (this.pendingSingleTapTimer !== null) {
        window.clearTimeout(this.pendingSingleTapTimer);
        this.pendingSingleTapTimer = null;
      }
      const pts = Array.from(this.pointers.values());
      this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.touchMode = 'pinch';
      this.wallDragStart = null;
      this.wallDragPath = [];
      this.isBoxSelecting = false;
      this.boxSelectStart = null;
      this.boxSelectCurrent = null;
      this.activeGestureLabel = null;
      return;
    }

    // PC Right-Click = Authentic Stronghold Universal Cancel / Deselect
    if (e.button === 2 && this.phase === 'playing') {
      this.cancelActiveOrDeselect();
      this.pointerDownPos = null;
      return;
    }

    this.pointerDownPos = {x, y, moved: false, button: e.button, pointerType: e.pointerType};

    // TOUCH GESTURE STATE MACHINE: Instant 1-finger drag pans, Single Tap acts, Quick Double-Tap cancels, Long-Press (250ms) + Drag draws Box Select / Wall Drag
    if (e.pointerType === 'touch') {
      this.clearLongPressTimer();
      this.touchMode = 'holding_or_pan';
      this.boxSelectStart = {x, y};
      this.boxSelectCurrent = {x, y};

      if (this.phase === 'playing') {
        const startX = x;
        const startY = y;
        this.longPressTimer = window.setTimeout(() => {
          this.longPressTimer = null;
          if (
            this.disposed ||
            this.phase !== 'playing' ||
            this.touchMode !== 'holding_or_pan' ||
            !this.pointerDownPos ||
            this.pointerDownPos.moved ||
            this.pointers.size !== 1
          ) {
            return;
          }

          // Cancel any queued single-tap before entering long-drag mode
          if (this.pendingSingleTapTimer !== null) {
            window.clearTimeout(this.pendingSingleTapTimer);
            this.pendingSingleTapTimer = null;
          }

          try {
            navigator.vibrate?.(12);
          } catch {
            // ignore unsupported vibration API
          }

          if (this.selectedBuild === 'wall') {
            this.touchMode = 'long_drag_wall';
            const sg = this.screenToGrid(startX, startY);
            const col = Math.round(sg.col);
            const row = Math.round(sg.row);
            this.wallDragStart = {col, row};
            this.wallDragPath = [{col, row}];
            this.activeGestureLabel = 'Wall Drag';
            this.longPressPulse = {
              x: startX,
              y: startY,
              startedAt: performance.now(),
              color: '#F5A623',
            };
          } else {
            this.touchMode = 'long_drag_box';
            this.isBoxSelecting = true;
            this.boxSelectStart = {x: startX, y: startY};
            this.boxSelectCurrent = {x: startX, y: startY};
            this.activeGestureLabel = 'Box Select';
            this.longPressPulse = {
              x: startX,
              y: startY,
              startedAt: performance.now(),
              color: '#86EFAC',
            };
          }
        }, 250);
      }
      return;
    }

    // PC MOUSE CONTROLS
    // Middle mouse drag pans camera
    if (e.button === 1) return;

    // Left-click with Wall tool active begins drag-to-draw walls
    if (this.phase === 'playing' && e.button === 0 && this.selectedBuild === 'wall') {
      const g = this.screenToGrid(x, y);
      const col = Math.round(g.col);
      const row = Math.round(g.row);
      this.wallDragStart = {col, row};
      this.wallDragPath = [{col, row}];
      this.activeGestureLabel = 'Drag Wall...';
      return;
    }

    // Left-click with no build/power/tool prepares Marquee Box Selection
    if (
      this.phase === 'playing' &&
      e.button === 0 &&
      !this.selectedBuild &&
      !this.activePower &&
      this.toolMode === 'none'
    ) {
      this.boxSelectStart = {x, y};
      this.boxSelectCurrent = {x, y};
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const g = this.screenToGrid(x, y);
    this.hoverTile = {col: Math.round(g.col), row: Math.round(g.row)};

    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    this.pointers.set(e.pointerId, {x, y});

    // 2-finger pinch zoom
    if (this.pointers.size === 2) {
      const pts = Array.from(this.pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (this.lastPinchDist > 0) {
        this.zoom = Math.max(0.42, Math.min(1.65, this.zoom * (dist / this.lastPinchDist)));
        this.clampCamera();
      }
      this.lastPinchDist = dist;
      return;
    }

    const dx = x - prev.x;
    const dy = y - prev.y;

    if (this.pointerDownPos && Math.hypot(x - this.pointerDownPos.x, y - this.pointerDownPos.y) > 8) {
      this.pointerDownPos.moved = true;
    }

    // TOUCH MOVES
    if (e.pointerType === 'touch') {
      if (this.touchMode === 'long_drag_wall' && this.wallDragStart) {
        this.wallDragPath = this.computeWallPath(this.wallDragStart, {
          col: Math.round(g.col),
          row: Math.round(g.row),
        });
        return;
      }

      if (this.touchMode === 'long_drag_box') {
        this.boxSelectCurrent = {x, y};
        return;
      }

      // Instant 1-Finger Drag (>8px before 250ms) cancels long-press and smoothly pans camera
      if (this.touchMode === 'holding_or_pan' && this.pointerDownPos?.moved) {
        this.clearLongPressTimer();
        this.camX -= dx / this.zoom;
        this.camY -= dy / this.zoom;
        this.clampCamera();
      }
      return;
    }

    // PC MOUSE MOVES
    // Middle-Mouse Drag pans camera
    if (this.pointerDownPos?.button === 1 && this.pointerDownPos.moved) {
      this.camX -= dx / this.zoom;
      this.camY -= dy / this.zoom;
      this.clampCamera();
      return;
    }

    // Wall drag-to-draw (Left-click hold & drag)
    if (this.phase === 'playing' && this.selectedBuild === 'wall' && this.wallDragStart) {
      this.wallDragPath = this.computeWallPath(this.wallDragStart, {
        col: Math.round(g.col),
        row: Math.round(g.row),
      });
      return;
    }

    // Left-click hold & drag Marquee Box Select
    if (
      this.boxSelectStart &&
      this.pointerDownPos?.moved &&
      this.pointerDownPos.button === 0
    ) {
      this.isBoxSelecting = true;
      this.boxSelectCurrent = {x, y};
      this.activeGestureLabel = 'Box Select...';
    }
  };

  private commitBoxSelection(): void {
    if (!this.boxSelectStart || !this.boxSelectCurrent) return;
    const minX = Math.min(this.boxSelectStart.x, this.boxSelectCurrent.x);
    const maxX = Math.max(this.boxSelectStart.x, this.boxSelectCurrent.x);
    const minY = Math.min(this.boxSelectStart.y, this.boxSelectCurrent.y);
    const maxY = Math.max(this.boxSelectStart.y, this.boxSelectCurrent.y);
    let cnt = 0;
    for (const u of this.units) {
      if (u.slotIndex !== this.humanSlotIndex || u.type === 'lord') {
        u.selected = false;
        continue;
      }
      const sp = this.gridToScreen(u.col, u.row);
      const inside = sp.x >= minX && sp.x <= maxX && sp.y >= minY && sp.y <= maxY;
      u.selected = inside;
      if (inside) cnt++;
    }
    this.showNotice(cnt > 0 ? `Selected ${cnt} soldier(s)` : 'No troops inside box');
    this.isBoxSelecting = false;
    this.boxSelectStart = null;
    this.boxSelectCurrent = null;
    this.activeGestureLabel = null;
    this.emitHud();
  }

  private commitWallDrag(): void {
    if (!this.wallDragStart) return;
    let placed = 0;
    for (const p of this.wallDragPath) {
      if (this.isBuildable(p.col, p.row) && this.resources.stone >= 10) {
        this.resources.stone -= 10;
        this.placeBuildingRaw(this.humanSlotIndex, 'wall', p.col, p.row);
        this.buildingsConstructed++;
        placed++;
      }
    }
    if (placed > 0) {
      this.sound.playStoneThud();
      this.showNotice(`Built ${placed} Stone Wall section${placed > 1 ? 's' : ''}`);
      this.emitHud();
    }
    this.wallDragStart = null;
    this.wallDragPath = [];
    this.activeGestureLabel = null;
  }

  private handlePointerUp = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const wasMoved = this.pointerDownPos?.moved ?? false;
    const downBtn = this.pointerDownPos?.button ?? 0;
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.lastPinchDist = 0;

    this.clearLongPressTimer();

    if (this.phase !== 'playing') {
      this.pointerDownPos = null;
      this.touchMode = 'idle';
      this.isBoxSelecting = false;
      this.boxSelectStart = null;
      this.boxSelectCurrent = null;
      this.longPressPulse = null;
      this.activeGestureLabel = null;
      return;
    }

    // TOUCH RELEASE
    if (e.pointerType === 'touch') {
      if (this.touchMode === 'pinch') {
        if (this.pointers.size === 0) this.touchMode = 'idle';
        this.pointerDownPos = null;
        return;
      }

      if (this.touchMode === 'long_drag_box') {
        this.commitBoxSelection();
        this.touchMode = 'idle';
        this.lastTouchTapUpTime = 0;
        this.lastTouchTapUpPos = null;
        this.pointerDownPos = null;
        return;
      }

      if (this.touchMode === 'long_drag_wall') {
        this.commitWallDrag();
        this.touchMode = 'idle';
        this.lastTouchTapUpTime = 0;
        this.lastTouchTapUpPos = null;
        this.pointerDownPos = null;
        return;
      }

      // Quick tap & release (<250ms, <8px movement)
      if (this.touchMode === 'holding_or_pan' && !wasMoved) {
        const now = performance.now();
        const isDoubleTap =
          this.lastTouchTapUpPos !== null &&
          now - this.lastTouchTapUpTime <= 300 &&
          Math.hypot(this.lastTouchTapUpPos.x - x, this.lastTouchTapUpPos.y - y) < 42;

        if (isDoubleTap) {
          // Quick Double-Tap = PC Right-Click universal cancel / deselect
          if (this.pendingSingleTapTimer !== null) {
            window.clearTimeout(this.pendingSingleTapTimer);
            this.pendingSingleTapTimer = null;
          }
          this.lastTouchTapUpTime = 0;
          this.lastTouchTapUpPos = null;
          this.cancelActiveOrDeselect();
        } else {
          // Single Tap (briefly debounced so a quick 2nd tap cancels without firing a stray action)
          this.lastTouchTapUpTime = now;
          this.lastTouchTapUpPos = {x, y};
          const g = this.screenToGrid(x, y);
          const col = Math.round(g.col);
          const row = Math.round(g.row);
          if (this.pendingSingleTapTimer !== null) window.clearTimeout(this.pendingSingleTapTimer);
          this.pendingSingleTapTimer = window.setTimeout(() => {
            this.pendingSingleTapTimer = null;
            if (this.phase === 'playing') {
              this.handleMapClickOrTap(g.col, g.row, col, row);
            }
          }, 220);
        }
      }

      this.touchMode = 'idle';
      this.pointerDownPos = null;
      return;
    }

    // PC MOUSE RELEASE
    if (this.isBoxSelecting && this.boxSelectStart && this.boxSelectCurrent) {
      this.commitBoxSelection();
      this.pointerDownPos = null;
      return;
    }
    this.boxSelectStart = null;
    this.boxSelectCurrent = null;

    if (downBtn === 0 && this.selectedBuild === 'wall' && this.wallDragStart) {
      this.commitWallDrag();
      this.pointerDownPos = null;
      return;
    }

    if (downBtn === 0 && !wasMoved) {
      const g = this.screenToGrid(x, y);
      const col = Math.round(g.col);
      const row = Math.round(g.row);
      this.handleMapClickOrTap(g.col, g.row, col, row);
    }

    this.pointerDownPos = null;
  };

  private handleMapClickOrTap(exactCol: number, exactRow: number, col: number, row: number): void {
    // 1. Tactical Aid Power targeting
    if (this.activePower) {
      this.castExtremePower(this.activePower, exactCol, exactRow);
      return;
    }

    // 2. Repair / Demolish Tools
    if (this.toolMode !== 'none') {
      const target = this.buildingGrid.get(this.tileKey(col, row));
      if (!target || target.slotIndex !== this.humanSlotIndex) {
        this.showNotice('Tap one of your own buildings');
        return;
      }
      if (this.toolMode === 'repair') {
        if (target.hp >= target.maxHp) {
          this.showNotice('Building is already at full HP');
          return;
        }
        const stoneCost = Math.max(5, Math.ceil((target.maxHp - target.hp) * 0.08));
        if (this.resources.stone < stoneCost && this.resources.gold < stoneCost) {
          this.showNotice(`Need ${stoneCost} Stone or Gold to repair`);
          this.sound.playError();
          return;
        }
        if (this.resources.stone >= stoneCost) this.resources.stone -= stoneCost;
        else this.resources.gold -= stoneCost;
        target.hp = target.maxHp;
        this.sound.playStoneThud();
        this.spawnRing(target.col, target.row, '#38BDF8', 1.15);
        this.spawnFloatingText(target.col, target.row, 'REPAIRED', '#7DD3FC');
        this.emitHud();
        return;
      }
      const def = getBuildingById(target.type);
      const refundWood = Math.floor((def.cost.wood ?? 0) * 0.5);
      const refundStone = Math.floor((def.cost.stone ?? 0) * 0.5);
      this.resources.wood += refundWood;
      this.resources.stone += refundStone;
      this.buildingGrid.delete(this.tileKey(target.col, target.row));
      this.buildings = this.buildings.filter((b) => b.id !== target.id);
      this.workers = this.workers.filter((w) => w.buildingId !== target.id);
      for (const u of this.units) {
        if (u.garrisonBuildingId === target.id) {
          u.garrisonBuildingId = null;
          u.elevationPx = 0;
        }
      }
      this.recalculatePopulationCap();
      this.sound.playStoneThud();
      this.spawnRing(target.col, target.row, '#F43F5E', 1.2);
      this.spawnFloatingText(
        target.col,
        target.row,
        `+${refundWood}W +${refundStone}S`,
        '#FDA4AF',
      );
      this.emitHud();
      return;
    }

    // 3. Building placement
    if (this.selectedBuild) {
      this.tryPlaceHumanBuilding(this.selectedBuild, col, row);
      return;
    }

    const human = this.slots[this.humanSlotIndex];
    const humanTeam = human?.team ?? 1;
    const selected = this.units.filter((u) => u.slotIndex === this.humanSlotIndex && u.selected);

    // 4. Selecting a friendly troop
    const clickedFriendly = this.units.find(
      (u) => u.slotIndex === this.humanSlotIndex && u.type !== 'lord' && Math.hypot(u.col - exactCol, u.row - exactRow) < 0.85,
    );
    if (clickedFriendly) {
      for (const u of this.units) u.selected = false;
      clickedFriendly.selected = true;
      this.emitHud();
      return;
    }

    // 5. Friendly interactive buildings (Barracks, Merc Camp, Workshop, Armory, Market, Keep) open their panel
    const clickedBld = this.buildingGrid.get(this.tileKey(col, row));
    if (clickedBld && clickedBld.slotIndex === this.humanSlotIndex) {
      if (
        clickedBld.type === 'barracks' ||
        clickedBld.type === 'mercenary' ||
        clickedBld.type === 'workshop'
      ) {
        this.onOpenBuildingPanel?.('military');
        this.showNotice(`Opened ${getBuildingById(clickedBld.type).name}`);
        return;
      }
      if (clickedBld.type === 'armory') {
        this.onOpenBuildingPanel?.('armory');
        this.showNotice('Opened Armory');
        return;
      }
      if (clickedBld.type === 'marketplace') {
        this.onOpenBuildingPanel?.('market');
        this.showNotice('Opened Marketplace');
        return;
      }
    }

    if (human && human.alive && Math.hypot(human.keepCol - exactCol, human.keepRow - exactRow) < 1.85) {
      this.onOpenBuildingPanel?.('ledger');
      this.showNotice('Opened Royal Ledger');
      return;
    }

    // 6. If troops are ALREADY selected, order Climb Wall/Tower, Attack Enemy, or Move!
    if (selected.length > 0) {
      this.issueUnitCommand(exactCol, exactRow, col, row);
    }
  }

  private issueUnitCommand(exactCol: number, exactRow: number, col: number, row: number): void {
    const selected = this.units.filter((u) => u.slotIndex === this.humanSlotIndex && u.selected);
    if (selected.length === 0) return;
    const humanTeam = this.slots[this.humanSlotIndex]?.team ?? 1;

    // A. Climb friendly tower/wall/bastion
    const clickedBld = this.buildingGrid.get(this.tileKey(col, row));
    if (
      clickedBld &&
      clickedBld.slotIndex === this.humanSlotIndex &&
      getBuildingById(clickedBld.type).canGarrison
    ) {
      let climbed = 0;
      for (const u of selected) {
        if (getUnitById(u.type).canClimb) {
          u.garrisonBuildingId = clickedBld.id;
          u.orderCol = clickedBld.col;
          u.orderRow = clickedBld.row;
          u.focusTargetType = null;
          u.focusTargetId = null;
          climbed++;
        }
      }
      if (climbed > 0) {
        this.showNotice(`${climbed} ranged troop(s) climbed battlements (+2.5 Range)!`);
        this.spawnRing(clickedBld.col, clickedBld.row, '#38BDF8', 1.2);
        this.emitHud();
        return;
      }
    }

    // B. Attack enemy unit
    const enemyUnit = this.units.find(
      (u) => u.team !== humanTeam && Math.hypot(u.col - exactCol, u.row - exactRow) < 1.15,
    );
    if (enemyUnit) {
      for (const u of selected) {
        u.garrisonBuildingId = null;
        u.elevationPx = 0;
        u.focusTargetType = 'unit';
        u.focusTargetId = enemyUnit.id;
        u.orderCol = enemyUnit.col;
        u.orderRow = enemyUnit.row;
      }
      this.spawnRing(enemyUnit.col, enemyUnit.row, '#EF4444', 1.1);
      this.showNotice(`${selected.length} soldier(s) attacking!`);
      return;
    }

    // C. Attack enemy building
    if (clickedBld && clickedBld.team !== humanTeam) {
      for (const u of selected) {
        u.garrisonBuildingId = null;
        u.elevationPx = 0;
        u.focusTargetType = 'building';
        u.focusTargetId = clickedBld.id;
        u.orderCol = clickedBld.col;
        u.orderRow = clickedBld.row;
      }
      this.spawnRing(clickedBld.col, clickedBld.row, '#EF4444', 1.2);
      return;
    }

    // D. Attack enemy/neutral outpost
    const clickedOp = this.outposts.find(
      (op) => op.team !== humanTeam && Math.hypot(op.col - exactCol, op.row - exactRow) < 1.7,
    );
    if (clickedOp) {
      for (const u of selected) {
        u.garrisonBuildingId = null;
        u.elevationPx = 0;
        u.focusTargetType = 'outpost';
        u.focusTargetId = clickedOp.id;
        u.orderCol = clickedOp.col;
        u.orderRow = clickedOp.row;
      }
      this.spawnRing(clickedOp.col, clickedOp.row, '#EF4444', 1.4);
      return;
    }

    // E. Attack enemy Keep
    const clickedKeep = this.slots.find(
      (s) => s.alive && s.team !== humanTeam && Math.hypot(s.keepCol - exactCol, s.keepRow - exactRow) < 2.2,
    );
    if (clickedKeep) {
      for (const u of selected) {
        u.garrisonBuildingId = null;
        u.elevationPx = 0;
        u.focusTargetType = 'keep';
        u.focusTargetId = clickedKeep.config.slotIndex;
        u.orderCol = clickedKeep.keepCol;
        u.orderRow = clickedKeep.keepRow;
      }
      this.spawnRing(clickedKeep.keepCol, clickedKeep.keepRow, '#EF4444', 1.8);
      this.showNotice(`Charging ${clickedKeep.name}'s Keep!`);
      return;
    }

    // F. Move formation
    const cols = Math.ceil(Math.sqrt(selected.length));
    for (let i = 0; i < selected.length; i++) {
      const u = selected[i];
      u.garrisonBuildingId = null;
      u.elevationPx = 0;
      u.focusTargetType = null;
      u.focusTargetId = null;
      const fx = (i % cols) - (cols - 1) / 2;
      const fy = Math.floor(i / cols) - Math.floor(selected.length / cols) / 2;
      u.orderCol = exactCol + fx * 0.72;
      u.orderRow = exactRow + fy * 0.72;
    }
    this.spawnRing(exactCol, exactRow, '#4ADE80', 0.9);
  }

  private attachEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    this.canvas.addEventListener('mousedown', this.handleMouseDownPreventMiddle);
    this.canvas.addEventListener('wheel', this.handleWheel, {passive: false});
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);

    if (typeof ResizeObserver !== 'undefined') {
      const host = this.canvas.parentElement ?? this.canvas;
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(host);
    }
  }

  private detachEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.canvas.removeEventListener('mousedown', this.handleMouseDownPreventMiddle);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  private emitHud(): void {
    const human = this.slots[this.humanSlotIndex];
    if (!human) return;
    const taxDef = getTaxRateById(this.taxRate);
    const myBlds = this.buildings.filter((b) => b.slotIndex === this.humanSlotIndex);
    const shrineBonus = myBlds.reduce((acc, b) => acc + (getBuildingById(b.type).popularityBonus ?? 0), 0);

    const slotSummaries: SlotHudSummary[] = this.slots.map((st, idx) => ({
      slotIndex: st.config.slotIndex,
      name: st.name,
      team: st.team,
      bannerHex: st.bannerHex,
      isHuman: st.isHuman,
      keepHp: Math.round(st.keepHp),
      keepMaxHp: st.keepMaxHp,
      alive: st.alive,
      unitCount: this.units.filter((u) => u.slotIndex === idx).length,
      outpostCount: this.outposts.filter((o) => o.ownerSlot === idx).length,
    }));

    const head = this.trainingQueue[0];
    const playerUnitsList = this.units.filter((u) => u.slotIndex === this.humanSlotIndex);
    const archerCount = playerUnitsList.filter((u) => {
      const d = getUnitById(u.type);
      return d.isRanged && u.type !== 'catapult';
    }).length;

    this.onHudUpdate({
      phase: this.phase,
      playMode: this.config.playMode,
      resources: {
        wood: Math.round(this.resources.wood),
        stone: Math.round(this.resources.stone),
        iron: Math.round(this.resources.iron),
        food: Math.round(this.appleStock + this.breadStock),
        gold: Math.round(this.resources.gold),
      },
      weapons: {
        bows: Math.round(this.weapons.bows),
        spears: Math.round(this.weapons.spears),
        swords: Math.round(this.weapons.swords),
        armor: Math.round(this.weapons.armor),
      },
      appleStock: Math.round(this.appleStock),
      breadStock: Math.round(this.breadStock),
      popularity: Math.round(this.popularity),
      popularityTarget: Math.round(this.popularityTarget),
      taxRate: this.taxRate,
      rationLevel: this.rationLevel,
      taxGoldRate: Math.round(taxDef.goldPerPopPerSec * 2 * Math.max(4, this.populationUsed)),
      foodVarietyCount: (this.appleStock > 2 ? 1 : 0) + (this.breadStock > 2 ? 1 : 0),
      housingBonus: this.populationCap - 16,
      sanctuaryBonus: shrineBonus,
      populationUsed: this.populationUsed,
      populationCap: this.populationCap,
      workerCount: this.workers.length,
      slots: slotSummaries,
      playerUnits: playerUnitsList.length,
      archerCount,
      selectedUnitCount: playerUnitsList.filter((u) => u.selected).length,
      armoryCount: myBlds.filter((b) => b.type === 'armory').length,
      barracksCount: myBlds.filter((b) => b.type === 'barracks').length,
      mercenaryCount: myBlds.filter((b) => b.type === 'mercenary').length,
      workshopCount: myBlds.filter((b) => b.type === 'workshop').length,
      marketplaceCount: myBlds.filter((b) => b.type === 'marketplace').length,
      trainingCount: this.trainingQueue.length,
      trainingProgress: head ? 1 - head.remaining / head.total : 0,
      trainingLabel: head ? getUnitById(head.type).shortName : null,
      stance: this.stance,
      selectedBuild: this.selectedBuild,
      activePower: this.activePower,
      toolMode: this.toolMode,
      powerCharge: Math.floor(this.powerCharge),
      peaceTimeRemaining: Math.ceil(this.peaceTimeRemaining),
      elapsedSeconds: Math.floor(this.elapsedTime),
      gameSpeed: this.gameSpeed,
      muted: this.sound.muted,
      zoom: this.zoom,
      placementNotice: this.placementNotice,
      incomingWaveBanner: this.incomingWaveBanner,
      outpostsOwned: this.outposts.filter((o) => o.ownerSlot === this.humanSlotIndex).length,
      outpostsTotal: this.outposts.length,
      matchSummary: this.matchSummary,
    });
  }
}

export {EXTREME_POWERS};
