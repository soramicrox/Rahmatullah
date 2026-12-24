import {
  MAP_SIZE,
  TILE_H,
  TILE_W,
  canAfford,
  generateIsoMap,
  getBuildingById,
  getDifficultyById,
  getFactionById,
  getMapById,
  getUnitById,
  recordMatchResult,
  type BuildingType,
  type CommandStance,
  type DifficultyDefinition,
  type FactionDefinition,
  type GamePhase,
  type IsoHudSnapshot,
  type IsoMapLayout,
  type MapDefinition,
  type MatchSummary,
  type Resources,
  type SkirmishConfig,
  type UnitType,
} from './isoData';
import {
  buildIsoSpriteAtlas,
  drawBuildingSprite,
  drawKeepSprite,
  drawUnitSprite,
  type IsoSpriteAtlas,
  type WallNeighbors,
} from './IsoSpriteAtlas';

interface PlacedBuilding {
  id: number;
  type: BuildingType;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  bonusMult: number;
  attackTimer: number;
  spawnAnim: number;
}

interface KeepState {
  team: 'player' | 'enemy';
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
}

interface UnitEntity {
  id: number;
  team: 'player' | 'enemy';
  type: UnitType;
  col: number; // continuous grid coordinate
  row: number;
  hp: number;
  maxHp: number;
  damage: number;
  range: number;
  speed: number;
  attackCooldown: number;
  attackTimer: number;
  hitFlash: number;
  walkPhase: number;
  attackAnim: number;
  facingRight: boolean;
}

interface ProjectileEntity {
  kind: 'arrow' | 'boulder';
  team: 'player' | 'enemy';
  startCol: number;
  startRow: number;
  targetCol: number;
  targetRow: number;
  elapsed: number;
  duration: number;
  damage: number;
  splashRadius: number;
  buildingDamageMult: number;
  targetKind: 'unit' | 'building' | 'keep';
  targetId: number;
}

interface SmokeParticle {
  col: number;
  row: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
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
      const Ctor =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (Ctor) this.ctx = new Ctor();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public playBuild(): void {
    this.tone(175, 92, 0.13, 'triangle', 0.09);
  }
  public playRecruit(): void {
    this.tone(330, 520, 0.12, 'triangle', 0.06);
  }
  public playArrow(): void {
    this.tone(720, 310, 0.06, 'sine', 0.025);
  }
  public playBoulder(): void {
    this.tone(120, 48, 0.24, 'sawtooth', 0.075);
  }
  public playHit(): void {
    this.tone(145, 72, 0.07, 'triangle', 0.032);
  }
  public playOrder(): void {
    this.tone(392, 587, 0.14, 'triangle', 0.065);
  }
  public playVictory(): void {
    this.tone(392, 392, 0.12, 'triangle', 0.09);
    window.setTimeout(() => this.tone(494, 494, 0.12, 'triangle', 0.09), 130);
    window.setTimeout(() => this.tone(587, 784, 0.35, 'triangle', 0.1), 260);
  }
  public playDefeat(): void {
    this.tone(240, 170, 0.24, 'sawtooth', 0.08);
    window.setTimeout(() => this.tone(165, 108, 0.44, 'sawtooth', 0.08), 250);
  }

  private tone(
    startFreq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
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

export class IsoCrusaderEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapCtx: CanvasRenderingContext2D | null = null;

  private config: SkirmishConfig;
  private mapDef: MapDefinition;
  private playerFaction: FactionDefinition;
  private enemyFaction: FactionDefinition;
  private difficultyDef: DifficultyDefinition;
  private onHudUpdate: (snapshot: IsoHudSnapshot) => void;

  private atlas: IsoSpriteAtlas | null = null;
  private layout!: IsoMapLayout;
  private disposed = false;
  private rafId = 0;
  private lastTimestamp = 0;
  private animClock = 0;

  // Camera state in isometric world coordinates (centered around map center)
  private camX = 0;
  private camY = 0;
  private zoom = 0.92;
  private viewportW = 1280;
  private viewportH = 720;

  // Game state
  private phase: GamePhase = 'loading';
  private resources: Resources = {wood: 0, stone: 0, food: 0, gold: 0};
  private incomePerSec: Resources = {wood: 0, stone: 0, food: 0, gold: 0};
  private popularity = 62;
  private foodVarietyCount = 1;
  private basePopCap = 24;
  private stance: CommandStance = 'defend';
  private selectedBuild: BuildingType | null = null;
  private placementNotice: string | null = null;
  private noticeTimer = 0;

  private buildings: PlacedBuilding[] = [];
  private units: UnitEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private particles: SmokeParticle[] = [];
  private trainingQueue: TrainingItem[] = [];
  private playerKeep!: KeepState;
  private enemyKeep!: KeepState;
  private nextId = 1;

  private elapsedSeconds = 0;
  private waveNumber = 0;
  private waveTimer = 0;
  private buildingsConstructed = 0;
  private unitsTrained = 0;
  private enemiesDefeated = 0;
  private matchSummary: MatchSummary | null = null;
  private hudEmitAccum = 0;

  private sfx = new SoundSynth();

  // Touch & pointer state
  private activePointers = new Map<number, {x: number; y: number}>();
  private pointerDownPos: {x: number; y: number} | null = null;
  private pointerMovedDist = 0;
  private lastDragPos: {x: number; y: number} | null = null;
  private prevPinchDist: number | null = null;
  private hoverTile: {col: number; row: number} | null = null;
  private keysHeld = new Set<string>();
  private cleanupListeners: (() => void) | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    config: SkirmishConfig,
    onHudUpdate: (snapshot: IsoHudSnapshot) => void,
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', {alpha: false});
    if (!ctx) {
      throw new Error('Could not acquire 2D Canvas rendering context.');
    }
    this.ctx = ctx;
    this.config = config;
    this.mapDef = getMapById(config.mapId);
    this.playerFaction = getFactionById(config.playerFaction);
    this.enemyFaction = getFactionById(config.enemyFaction);
    this.difficultyDef = getDifficultyById(config.difficulty);
    this.onHudUpdate = onHudUpdate;
    this.resources = {...this.mapDef.startingResources};
    this.waveTimer = this.difficultyDef.initialWaveDelaySec;
  }

  public async init(onProgress: (percent: number, label: string) => void): Promise<void> {
    if (this.disposed) return;

    this.resizeCanvas();
    this.atlas = await buildIsoSpriteAtlas(this.mapDef, onProgress);
    if (this.disposed) return;

    onProgress(90, 'Generating Desert Keep & Oasis Battlefield...');
    this.layout = generateIsoMap(this.config.mapId);
    this.playerKeep = {
      team: 'player',
      col: this.layout.playerKeep.col,
      row: this.layout.playerKeep.row,
      hp: 1200,
      maxHp: 1200,
      attackTimer: 0.4,
    };
    this.enemyKeep = {
      team: 'enemy',
      col: this.layout.enemyKeep.col,
      row: this.layout.enemyKeep.row,
      hp: this.difficultyDef.enemyKeepHp,
      maxHp: this.difficultyDef.enemyKeepHp,
      attackTimer: 0.5,
    };

    // Starter Stockpile & scenic starter courtyard wall segments
    this.buildings.push({
      id: this.nextId++,
      type: 'stockpile',
      col: this.playerKeep.col - 3,
      row: this.playerKeep.row,
      hp: 180,
      maxHp: 180,
      bonusMult: 1,
      attackTimer: 0,
      spawnAnim: 1,
    });
    this.buildings.push({
      id: this.nextId++,
      type: 'hovel',
      col: this.playerKeep.col + 3,
      row: this.playerKeep.row,
      hp: 140,
      maxHp: 140,
      bonusMult: 1,
      attackTimer: 0,
      spawnAnim: 1,
    });

    // Starting defender garrisons
    this.spawnUnit('player', 'swordsman', this.playerKeep.col - 1.4, this.playerKeep.row - 3.2);
    this.spawnUnit('player', 'swordsman', this.playerKeep.col + 0.2, this.playerKeep.row - 3.4);
    this.spawnUnit('player', 'swordsman', this.playerKeep.col + 1.6, this.playerKeep.row - 3.2);
    this.spawnUnit('player', 'archer', this.playerKeep.col - 0.6, this.playerKeep.row - 4.0);
    this.spawnUnit('player', 'archer', this.playerKeep.col + 0.9, this.playerKeep.row - 4.0);

    // Enemy starting guards
    this.spawnUnit('enemy', 'swordsman', this.enemyKeep.col - 1.5, this.enemyKeep.row + 3.2);
    this.spawnUnit('enemy', 'swordsman', this.enemyKeep.col + 1.5, this.enemyKeep.row + 3.2);
    this.spawnUnit('enemy', 'pikeman', this.enemyKeep.col, this.enemyKeep.row + 3.5);
    this.spawnUnit('enemy', 'archer', this.enemyKeep.col - 0.8, this.enemyKeep.row + 4.1);

    // Center camera nicely on player Keep courtyard
    const focusIso = this.gridToIso(this.playerKeep.col, this.playerKeep.row - 2);
    this.camX = focusIso.x;
    this.camY = focusIso.y;
    this.zoom = this.viewportW < 760 ? 0.72 : 0.96;

    this.recalculateEconomy();
    this.bindInputListeners();

    onProgress(100, 'Battlefield Ready');
    this.phase = 'lobby';
    this.emitHud();

    // Render 2 immediate warm-up frames & start 60 FPS loop
    this.lastTimestamp = performance.now();
    this.renderFrame();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
    this.minimapCtx = canvas ? canvas.getContext('2d') : null;
  }

  public jumpCameraFromMinimap(normX: number, normY: number): void {
    // Minimap maps grid [0..MAP_SIZE] to canvas normalized [0..1]
    const col = Math.max(0, Math.min(MAP_SIZE - 1, normX * MAP_SIZE));
    const row = Math.max(0, Math.min(MAP_SIZE - 1, normY * MAP_SIZE));
    const iso = this.gridToIso(col, row);
    this.camX = iso.x;
    this.camY = iso.y;
    this.clampCamera();
  }

  public enterBattlefield(): void {
    this.sfx.unlock();
    this.sfx.playOrder();
    this.phase = 'playing';
    const focusIso = this.gridToIso(this.playerKeep.col, this.playerKeep.row - 3);
    this.camX = focusIso.x;
    this.camY = focusIso.y;
    this.clampCamera();
    this.emitHud();
  }

  public selectBuild(type: BuildingType | null): void {
    this.selectedBuild = this.selectedBuild === type ? null : type;
    this.emitHud();
  }

  public recruitUnit(type: UnitType, qty: 1 | 5 = 1): void {
    if (this.phase !== 'playing') return;
    const def = getUnitById(type);
    const hasReq =
      def.buildingReq === 'barracks'
        ? this.getBuildingCount('barracks') > 0
        : this.getBuildingCount('workshop') > 0;
    if (!hasReq) {
      this.showNotice(
        def.buildingReq === 'barracks'
          ? 'Build a Barracks first (Military tab)'
          : 'Build a Siege Workshop first (Military tab)',
      );
      return;
    }

    const cap = this.getPopulationCap();
    const used = this.getPlayerUnitCount() + this.trainingQueue.length;
    const availableSlots = Math.max(0, cap - used);
    if (availableSlots <= 0) {
      this.showNotice('Pop cap reached — build a Hovel (Town tab)');
      return;
    }

    let queued = 0;
    for (let i = 0; i < qty; i++) {
      if (used + queued >= cap) break;
      if (this.trainingQueue.length >= 25) break;
      if (!canAfford(this.resources, def.cost, 1)) break;

      this.resources.wood -= def.cost.wood ?? 0;
      this.resources.stone -= def.cost.stone ?? 0;
      this.resources.food -= def.cost.food ?? 0;
      this.resources.gold -= def.cost.gold ?? 0;

      this.trainingQueue.push({
        type,
        elapsed: 0,
        duration: def.trainTime * this.playerFaction.trainTimeMult,
      });
      queued += 1;
    }

    if (queued > 0) {
      this.sfx.playBuild();
      this.showNotice(`Queued ${queued}× ${def.name}`);
    } else {
      this.showNotice(`Not enough resources for ${def.name}`);
    }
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

  public adjustZoom(delta: number): void {
    this.zoom = Math.max(0.5, Math.min(1.65, this.zoom + delta));
    this.clampCamera();
    this.emitHud();
  }

  public toggleMute(): void {
    this.sfx.muted = !this.sfx.muted;
    this.emitHud();
  }

  private showNotice(msg: string): void {
    this.placementNotice = msg;
    this.noticeTimer = 2.4;
    this.emitHud();
  }

  // Isometric math
  private gridToIso(col: number, row: number): {x: number; y: number} {
    const half = (MAP_SIZE - 1) / 2;
    const c = col - half;
    const r = row - half;
    return {
      x: (c - r) * (TILE_W / 2),
      y: (c + r) * (TILE_H / 2),
    };
  }

  private isoToGrid(wx: number, wy: number): {col: number; row: number} {
    const half = (MAP_SIZE - 1) / 2;
    const c = (wx / (TILE_W / 2) + wy / (TILE_H / 2)) / 2;
    const r = (wy / (TILE_H / 2) - wx / (TILE_W / 2)) / 2;
    return {col: c + half, row: r + half};
  }

  private screenToWorld(sx: number, sy: number): {x: number; y: number} {
    return {
      x: (sx - this.viewportW / 2) / this.zoom + this.camX,
      y: (sy - this.viewportH / 2) / this.zoom + this.camY,
    };
  }

  private worldToScreen(wx: number, wy: number): {x: number; y: number} {
    return {
      x: (wx - this.camX) * this.zoom + this.viewportW / 2,
      y: (wy - this.camY) * this.zoom + this.viewportH / 2,
    };
  }

  private clampCamera(): void {
    const maxW = MAP_SIZE * (TILE_W / 2) * 0.85;
    const maxH = MAP_SIZE * (TILE_H / 2) * 0.9;
    this.camX = Math.max(-maxW, Math.min(maxW, this.camX));
    this.camY = Math.max(-maxH, Math.min(maxH, this.camY));
  }

  private resizeCanvas(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewportW = w;
    this.viewportH = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private getBuildingCount(type: BuildingType): number {
    return this.buildings.filter((b) => b.type === type).length;
  }

  private getPlayerUnitCount(): number {
    return this.units.filter((u) => u.team === 'player').length;
  }

  private getPopulationCap(): number {
    let cap = this.basePopCap;
    for (const b of this.buildings) {
      const def = getBuildingById(b.type);
      if (def.popCapBonus) cap += def.popCapBonus;
    }
    return cap;
  }

  private recalculateEconomy(): void {
    let wood = 1.6;
    let stone = 1.2;
    let food = 1.4;
    let gold = 3.0;
    let popAura = 0;

    const hasStockpile = this.getBuildingCount('stockpile') > 0;
    const hasMill = this.getBuildingCount('windmill') > 0;
    const hasFarm = this.getBuildingCount('farm') > 0;
    const hasBakery = this.getBuildingCount('bakery') > 0;
    this.foodVarietyCount = (hasFarm ? 1 : 0) + (hasMill ? 1 : 0) + (hasBakery ? 1 : 0);

    for (const b of this.buildings) {
      const def = getBuildingById(b.type);
      if (def.income) {
        let w = (def.income.wood ?? 0) * b.bonusMult;
        let s = (def.income.stone ?? 0) * b.bonusMult;
        let f = (def.income.food ?? 0) * b.bonusMult;
        const g = (def.income.gold ?? 0) * b.bonusMult;
        if (hasStockpile && (b.type === 'woodcutter' || b.type === 'quarry')) {
          w *= 1.12;
          s *= 1.12;
        }
        if (hasMill && b.type === 'farm') {
          f *= 1.3;
        }
        wood += w;
        stone += s;
        food += f;
        gold += g;
      }
      if (def.popularityBonus) popAura += def.popularityBonus;
    }

    // Dynamic Popularity (0..100) from food variety + Sanctuary domes - food shortage
    const targetPop = Math.max(
      18,
      Math.min(
        100,
        46 +
          this.foodVarietyCount * 11 +
          Math.min(32, popAura) +
          (this.resources.food > 40 ? 8 : -18),
      ),
    );
    this.popularity = targetPop;

    // High popularity accelerates Gold tax rate!
    const popTaxMult = 0.72 + (this.popularity / 100) * 0.75;
    wood *= this.playerFaction.woodFoodRateMult;
    food *= this.playerFaction.woodFoodRateMult;
    gold *= this.playerFaction.goldRateMult * popTaxMult;

    this.incomePerSec = {wood, stone, food, gold};
  }

  private getWallNeighbors(col: number, row: number): WallNeighbors {
    const isConnectable = (c: number, r: number) =>
      this.buildings.some(
        (b) =>
          b.col === c &&
          b.row === r &&
          (b.type === 'wall' ||
            b.type === 'gatehouse' ||
            b.type === 'watchtower' ||
            b.type === 'bastion'),
      );
    return {
      n: isConnectable(col, row - 1),
      s: isConnectable(col, row + 1),
      e: isConnectable(col + 1, row),
      w: isConnectable(col - 1, row),
    };
  }

  private isTileValidForBuild(col: number, row: number): {valid: boolean; reason?: string} {
    if (col < 0 || row < 0 || col >= MAP_SIZE || row >= MAP_SIZE) {
      return {valid: false, reason: 'Outside map'};
    }
    const tile = this.layout.tiles[row][col];
    if (tile.reserved) return {valid: false, reason: 'Keep courtyard reserved'};
    if (tile.terrain === 'water') return {valid: false, reason: 'Cannot build on water'};
    if (tile.terrain === 'cliff') return {valid: false, reason: 'Cannot build on cliff'};
    if (tile.resource !== 'none') return {valid: false, reason: 'Tile has natural resources'};
    if (this.buildings.some((b) => b.col === col && b.row === row)) {
      return {valid: false, reason: 'Occupied tile'};
    }
    if (row <= 6) return {valid: false, reason: 'Too close to Enemy Keep'};
    return {valid: true};
  }

  private getAdjacencyBonus(type: BuildingType, col: number, row: number): number {
    const dirs = [
      [-1, 0], [1, 0], [0, -1], [0, 1],
      [-1, -1], [1, -1], [-1, 1], [1, 1],
    ];
    if (type === 'woodcutter') {
      return dirs.some(([dc, dr]) => this.layout.tiles[row + dr]?.[col + dc]?.resource === 'tree')
        ? 1.5
        : 1.0;
    }
    if (type === 'quarry') {
      return dirs.some(([dc, dr]) => this.layout.tiles[row + dr]?.[col + dc]?.resource === 'stone')
        ? 1.5
        : 1.0;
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
    if (!canAfford(this.resources, def.cost, 1)) {
      this.showNotice(`Need more resources for ${def.name}`);
      return false;
    }

    this.resources.wood -= def.cost.wood ?? 0;
    this.resources.stone -= def.cost.stone ?? 0;
    this.resources.food -= def.cost.food ?? 0;
    this.resources.gold -= def.cost.gold ?? 0;

    const isFort =
      type === 'wall' || type === 'gatehouse' || type === 'watchtower' || type === 'bastion';
    const maxHp = Math.round(def.maxHp * (isFort ? this.playerFaction.structureHpMult : 1.0));
    const bonusMult = this.getAdjacencyBonus(type, col, row);

    this.buildings.push({
      id: this.nextId++,
      type,
      col,
      row,
      hp: maxHp,
      maxHp,
      bonusMult,
      attackTimer: 0.2,
      spawnAnim: 0.01,
    });

    this.buildingsConstructed += 1;
    this.spawnDustBurst(col, row, 7, '#F0DFB8');
    this.sfx.playBuild();
    this.recalculateEconomy();

    if (bonusMult > 1) {
      this.showNotice(`${def.shortName} built (+50% terrain bonus!)`);
    } else {
      this.showNotice(`${def.shortName} built`);
    }

    if (type !== 'wall') {
      this.selectedBuild = null;
    }
    this.emitHud();
    return true;
  }

  private spawnUnit(team: 'player' | 'enemy', type: UnitType, col: number, row: number): void {
    const def = getUnitById(type);
    const faction = team === 'player' ? this.playerFaction : this.enemyFaction;
    const mult = team === 'enemy' ? this.difficultyDef.enemyStatMult : 1.0;

    this.units.push({
      id: this.nextId++,
      team,
      type,
      col,
      row,
      hp: Math.round(def.maxHp * mult),
      maxHp: Math.round(def.maxHp * mult),
      damage: def.damage * mult * (type === 'swordsman' || type === 'pikeman' ? faction.meleeDamageMult : 1.0),
      range: def.range * (type === 'archer' ? faction.archerRangeMult : 1.0),
      speed: def.speed * faction.unitSpeedMult,
      attackCooldown: def.attackCooldown,
      attackTimer: 0.2,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      attackAnim: 0,
      facingRight: team === 'player',
    });
  }

  private spawnDustBurst(col: number, row: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.5 + Math.random() * 1.3;
      this.particles.push({
        col,
        row,
        z: 4 + Math.random() * 12,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 16 + Math.random() * 24,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        size: 3 + Math.random() * 4,
        color,
      });
    }
  }

  private loop = (timestamp: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    this.animClock += dt;

    this.update(dt);
    this.renderFrame();
    this.renderMinimap();

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    // Desktop WASD / Arrow camera pan
    if (this.keysHeld.size > 0) {
      const pan = 380 * dt / this.zoom;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) this.camX -= pan;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) this.camX += pan;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) this.camY -= pan;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) this.camY += pan;
      this.clampCamera();
    }

    // Animate particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.col += p.vx * dt;
      p.row += p.vy * dt;
      p.vz -= 64 * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
    }

    if (this.phase !== 'playing') return;

    this.elapsedSeconds += dt;
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.placementNotice = null;
    }

    // Economy tick
    this.recalculateEconomy();
    this.resources.wood += this.incomePerSec.wood * dt;
    this.resources.stone += this.incomePerSec.stone * dt;
    this.resources.food += this.incomePerSec.food * dt;
    this.resources.gold += this.incomePerSec.gold * dt;

    // Training queue
    if (this.trainingQueue.length > 0) {
      const item = this.trainingQueue[0];
      const def = getUnitById(item.type);
      const count = Math.max(1, this.getBuildingCount(def.buildingReq));
      item.elapsed += dt * (1 + (count - 1) * 0.45);
      if (item.elapsed >= item.duration) {
        this.trainingQueue.shift();
        const spawner =
          this.buildings.find((b) => b.type === def.buildingReq) ??
          ({col: this.playerKeep.col, row: this.playerKeep.row - 2} as PlacedBuilding);
        this.spawnUnit(
          'player',
          item.type,
          spawner.col + (Math.random() - 0.5) * 1.1,
          spawner.row - 1.15,
        );
        this.unitsTrained += 1;
        this.sfx.playRecruit();
      }
    }

    // Buildings animation & Watchtower/Bastion auto-fire
    for (const b of this.buildings) {
      if (b.spawnAnim < 1) {
        b.spawnAnim = Math.min(1, b.spawnAnim + dt * 4.2);
      }
      if (b.type === 'watchtower' || b.type === 'bastion') {
        const def = getBuildingById(b.type);
        b.attackTimer -= dt;
        if (b.attackTimer <= 0) {
          const range = (def.range ?? 7.4) * this.playerFaction.archerRangeMult;
          const target = this.findNearestUnit(b.col, b.row, 'enemy', range);
          if (target) {
            this.fireProjectile('arrow', 'player', b.col, b.row, target.col, target.row, def.attackDamage ?? 16, 0, 1, 'unit', target.id);
            this.sfx.playArrow();
            b.attackTimer = def.attackCooldown ?? 0.9;
          } else {
            b.attackTimer = 0.2;
          }
        }
      }
    }

    // Keep auto-defense arrows
    this.updateKeepFire(this.playerKeep, dt);
    this.updateKeepFire(this.enemyKeep, dt);

    // Enemy wave AI (supports catapult siege waves!)
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      this.waveNumber += 1;
      this.waveTimer = Math.max(16, this.difficultyDef.waveIntervalSec - this.waveNumber * 0.5);
      const enemyCount = this.units.filter((u) => u.team === 'enemy').length;
      if (enemyCount < 65) {
        const size = Math.min(16, this.difficultyDef.waveBaseSize + Math.floor(this.waveNumber * 0.9));
        for (let i = 0; i < size; i++) {
          const roll = Math.random();
          let uType: UnitType = 'swordsman';
          if (roll < 0.34) uType = 'archer';
          else if (roll < 0.56) uType = 'pikeman';
          this.spawnUnit(
            'enemy',
            uType,
            Math.max(2, Math.min(MAP_SIZE - 3, this.enemyKeep.col + (i - size / 2) * 0.75)),
            this.enemyKeep.row + 2.6 + Math.random() * 1.1,
          );
        }
        if (this.waveNumber >= this.difficultyDef.siegeWaveStart) {
          this.spawnUnit('enemy', 'catapult', this.enemyKeep.col, this.enemyKeep.row + 3.2);
        }
        this.showNotice(`Enemy Wave ${this.waveNumber} approaching!`);
      }
    }

    // Update units
    this.updateUnits(dt);
    this.updateProjectiles(dt);

    // Victory / Defeat
    if (this.enemyKeep.hp <= 0) {
      this.finishMatch(true);
    } else if (this.playerKeep.hp <= 0) {
      this.finishMatch(false);
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.14) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateKeepFire(keep: KeepState, dt: number): void {
    keep.attackTimer -= dt;
    if (keep.attackTimer > 0) return;
    const foe = keep.team === 'player' ? 'enemy' : 'player';
    const target = this.findNearestUnit(keep.col, keep.row, foe, 8.2);
    if (target) {
      this.fireProjectile('arrow', keep.team, keep.col, keep.row, target.col, target.row, 18, 0, 1, 'unit', target.id);
      keep.attackTimer = 0.95;
    } else {
      keep.attackTimer = 0.25;
    }
  }

  private fireProjectile(
    kind: 'arrow' | 'boulder',
    team: 'player' | 'enemy',
    sc: number,
    sr: number,
    tc: number,
    tr: number,
    damage: number,
    splashRadius: number,
    buildingDamageMult: number,
    targetKind: 'unit' | 'building' | 'keep',
    targetId: number,
  ): void {
    const dist = Math.hypot(tc - sc, tr - sr);
    this.projectiles.push({
      kind,
      team,
      startCol: sc,
      startRow: sr,
      targetCol: tc,
      targetRow: tr,
      elapsed: 0,
      duration: Math.max(0.24, Math.min(kind === 'boulder' ? 0.95 : 0.65, dist / (kind === 'boulder' ? 7.5 : 13))),
      damage,
      splashRadius,
      buildingDamageMult,
      targetKind,
      targetId,
    });
  }

  private updateUnits(dt: number): void {
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (u.hp <= 0) continue;
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);
      if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt * 3.4);
      u.attackTimer -= dt;

      const foeTeam = u.team === 'player' ? 'enemy' : 'player';
      const aggro = u.team === 'player' && this.stance === 'defend' ? 8.5 : 12;
      const foeUnit = this.findNearestUnit(u.col, u.row, foeTeam, aggro);

      let tc = u.col;
      let tr = u.row;
      let kind: 'unit' | 'building' | 'keep' | null = null;
      let tid = -1;
      let dist = Infinity;

      if (foeUnit) {
        tc = foeUnit.col;
        tr = foeUnit.row;
        dist = Math.hypot(tc - u.col, tr - u.row);
        kind = 'unit';
        tid = foeUnit.id;
      } else if (u.team === 'player') {
        if (this.stance === 'charge') {
          tc = this.enemyKeep.col;
          tr = this.enemyKeep.row;
          dist = Math.hypot(tc - u.col, tr - u.row);
          kind = 'keep';
        } else {
          // Rally neatly around Keep courtyard
          const ring = i % 10;
          tc = this.playerKeep.col + (ring - 4.5) * 0.95;
          tr = this.playerKeep.row - 4.2 - (Math.floor(i / 10) % 3) * 0.95;
          dist = Math.hypot(tc - u.col, tr - u.row);
        }
      } else {
        const bTarget = this.findNearestBuilding(u.col, u.row, u.type === 'catapult' ? 9.5 : 5.5);
        if (bTarget) {
          tc = bTarget.col;
          tr = bTarget.row;
          dist = Math.hypot(tc - u.col, tr - u.row);
          kind = 'building';
          tid = bTarget.id;
        } else {
          tc = this.playerKeep.col;
          tr = this.playerKeep.row;
          dist = Math.hypot(tc - u.col, tr - u.row);
          kind = 'keep';
        }
      }

      const range = kind === 'keep' ? u.range + 1.9 : kind === 'building' ? u.range + 0.65 : u.range;
      if (kind && dist <= range) {
        u.facingRight = tc - u.col >= tr - u.row;
        if (u.attackTimer <= 0) {
          u.attackTimer = u.attackCooldown;
          u.attackAnim = 1;
          const uDef = getUnitById(u.type);
          if (u.type === 'archer') {
            this.fireProjectile('arrow', u.team, u.col, u.row, tc, tr, u.damage, 0, 1, kind, tid);
            this.sfx.playArrow();
          } else if (u.type === 'catapult') {
            this.fireProjectile(
              'boulder',
              u.team,
              u.col,
              u.row,
              tc,
              tr,
              u.damage,
              uDef.splashRadius ?? 1.5,
              uDef.buildingDamageMult ?? 2.2,
              kind,
              tid,
            );
            this.sfx.playBoulder();
          } else {
            if (kind === 'unit') this.damageUnit(tid, u.damage);
            else if (kind === 'building') this.damageBuilding(tid, u.damage);
            else this.damageKeep(foeTeam, u.damage);
            this.sfx.playHit();
          }
        }
      } else if (dist > 0.25) {
        let dc = (tc - u.col) / dist;
        let dr = (tr - u.row) / dist;

        // Soft separation (checked in local window for 100+ unit speed)
        for (let j = Math.max(0, i - 16); j < Math.min(this.units.length, i + 16); j++) {
          if (i === j) continue;
          const o = this.units[j];
          const dx = u.col - o.col;
          const dy = u.row - o.row;
          const dSq = dx * dx + dy * dy;
          if (dSq > 0.0001 && dSq < 0.32) {
            const d = Math.sqrt(dSq);
            dc += (dx / d) * 0.65;
            dr += (dy / d) * 0.65;
          }
        }
        const len = Math.hypot(dc, dr) || 1;
        dc /= len;
        dr /= len;

        const nextCol = u.col + dc * u.speed * dt;
        const nextRow = u.row + dr * u.speed * dt;
        const tcIdx = Math.round(nextCol);
        const trIdx = Math.round(nextRow);
        const tile = this.layout.tiles[trIdx]?.[tcIdx];

        const blocker =
          u.team === 'enemy'
            ? this.buildings.find(
                (b) => b.col === tcIdx && b.row === trIdx && (b.type === 'wall' || b.type === 'gatehouse'),
              )
            : undefined;

        if (blocker) {
          if (u.attackTimer <= 0) {
            u.attackTimer = u.attackCooldown;
            u.attackAnim = 1;
            this.damageBuilding(blocker.id, u.damage);
            this.sfx.playHit();
          }
        } else if (tile && tile.terrain !== 'water' && tile.terrain !== 'cliff') {
          u.col = Math.max(0.6, Math.min(MAP_SIZE - 1.6, nextCol));
          u.row = Math.max(0.6, Math.min(MAP_SIZE - 1.6, nextRow));
        } else {
          // Guide smoothly toward central ford
          const centerShift = u.col < MAP_SIZE / 2 ? 1 : -1;
          u.col = Math.max(0.6, Math.min(MAP_SIZE - 1.6, u.col + centerShift * u.speed * dt));
        }

        u.facingRight = dc >= dr;
        u.walkPhase += dt * 11;
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.elapsed += dt;
      if (p.elapsed < p.duration) continue;

      if (p.kind === 'boulder') {
        this.spawnDustBurst(p.targetCol, p.targetRow, 9, '#C7B28E');
        this.sfx.playBoulder();
        const foeTeam = p.team === 'player' ? 'enemy' : 'player';
        // Splash damage to nearby units
        for (const u of [...this.units]) {
          if (u.team !== foeTeam) continue;
          if (Math.hypot(u.col - p.targetCol, u.row - p.targetRow) <= p.splashRadius) {
            this.damageUnit(u.id, p.damage);
          }
        }
        // Bonus siege damage to buildings/keep
        for (const b of [...this.buildings]) {
          if (Math.hypot(b.col - p.targetCol, b.row - p.targetRow) <= p.splashRadius) {
            this.damageBuilding(b.id, p.damage * p.buildingDamageMult);
          }
        }
        const foeKeep = p.team === 'player' ? this.enemyKeep : this.playerKeep;
        if (Math.hypot(foeKeep.col - p.targetCol, foeKeep.row - p.targetRow) <= p.splashRadius + 1.8) {
          this.damageKeep(foeTeam, p.damage * p.buildingDamageMult);
        }
      } else {
        if (p.targetKind === 'unit') this.damageUnit(p.targetId, p.damage);
        else if (p.targetKind === 'building') this.damageBuilding(p.targetId, p.damage);
        else this.damageKeep(p.team === 'player' ? 'enemy' : 'player', p.damage);
      }
      this.projectiles.splice(i, 1);
    }
  }

  private findNearestUnit(col: number, row: number, team: 'player' | 'enemy', maxR: number): UnitEntity | null {
    let best: UnitEntity | null = null;
    let bestD = maxR;
    for (const u of this.units) {
      if (u.team !== team || u.hp <= 0) continue;
      const d = Math.hypot(u.col - col, u.row - row);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  private findNearestBuilding(col: number, row: number, maxR: number): PlacedBuilding | null {
    let best: PlacedBuilding | null = null;
    let bestD = maxR;
    for (const b of this.buildings) {
      if (b.hp <= 0) continue;
      const d = Math.hypot(b.col - col, b.row - row);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  private damageUnit(id: number, dmg: number): void {
    const idx = this.units.findIndex((u) => u.id === id);
    if (idx === -1) return;
    const u = this.units[idx];
    u.hp -= dmg;
    u.hitFlash = 0.12;
    if (u.hp <= 0) {
      this.spawnDustBurst(u.col, u.row, 4, u.team === 'enemy' ? this.enemyFaction.bannerHex : this.playerFaction.bannerHex);
      if (u.team === 'enemy') {
        this.enemiesDefeated += 1;
        this.resources.gold += 8;
      }
      this.units.splice(idx, 1);
    }
  }

  private damageBuilding(id: number, dmg: number): void {
    const idx = this.buildings.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const b = this.buildings[idx];
    b.hp -= dmg;
    if (b.hp <= 0) {
      this.spawnDustBurst(b.col, b.row, 8, '#B8A582');
      this.buildings.splice(idx, 1);
      this.recalculateEconomy();
    }
  }

  private damageKeep(team: 'player' | 'enemy', dmg: number): void {
    const keep = team === 'player' ? this.playerKeep : this.enemyKeep;
    keep.hp = Math.max(0, keep.hp - dmg);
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
    if (victory) this.sfx.playVictory();
    else this.sfx.playDefeat();
    this.emitHud();
  }

  private renderFrame(): void {
    const ctx = this.ctx;
    const atlas = this.atlas;
    if (!atlas) return;

    // Warm desert parchment-blue horizon backdrop
    ctx.fillStyle = this.mapDef.sandAlt;
    ctx.fillRect(0, 0, this.viewportW, this.viewportH);

    ctx.save();
    ctx.translate(this.viewportW / 2, this.viewportH / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    const waterFrame = Math.floor(this.animClock * 2.5) % atlas.waterTiles.length;

    // 1. Render textured terrain pass (no grid lines!)
    for (let row = 0; row < MAP_SIZE; row++) {
      for (let col = 0; col < MAP_SIZE; col++) {
        const t = this.layout.tiles[row][col];
        const iso = this.gridToIso(col, row);
        let tileCanvas = atlas.sandTiles[t.variant % atlas.sandTiles.length];
        if (t.terrain === 'oasis') tileCanvas = atlas.oasisTiles[t.variant % atlas.oasisTiles.length];
        else if (t.terrain === 'water') tileCanvas = atlas.waterTiles[waterFrame];
        else if (t.terrain === 'rock_ground') tileCanvas = atlas.rockGroundTiles[t.variant % atlas.rockGroundTiles.length];
        ctx.drawImage(tileCanvas, iso.x - tileCanvas.width / 2, iso.y - tileCanvas.height / 2);
      }
    }

    // 2. Hover / Tap placement diamond ONLY while placing a building!
    if (this.selectedBuild && this.hoverTile) {
      const {col, row} = this.hoverTile;
      if (col >= 0 && row >= 0 && col < MAP_SIZE && row < MAP_SIZE) {
        const iso = this.gridToIso(col, row);
        const check = this.isTileValidForBuild(col, row);
        const afford = canAfford(this.resources, getBuildingById(this.selectedBuild).cost, 1);
        const ok = check.valid && afford;

        ctx.beginPath();
        ctx.moveTo(iso.x, iso.y - TILE_H / 2);
        ctx.lineTo(iso.x + TILE_W / 2, iso.y);
        ctx.lineTo(iso.x, iso.y + TILE_H / 2);
        ctx.lineTo(iso.x - TILE_W / 2, iso.y);
        ctx.closePath();
        ctx.fillStyle = ok ? 'rgba(52, 211, 153, 0.34)' : 'rgba(239, 68, 68, 0.34)';
        ctx.fill();
        ctx.strokeStyle = ok ? '#10B981' : '#EF4444';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Tower firing radius preview
        if (this.selectedBuild === 'watchtower' || this.selectedBuild === 'bastion') {
          const def = getBuildingById(this.selectedBuild);
          const r = (def.range ?? 7.4) * this.playerFaction.archerRangeMult;
          ctx.beginPath();
          ctx.ellipse(iso.x, iso.y, r * (TILE_W / 2), r * (TILE_H / 2), 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(245, 166, 35, 0.55)';
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // 3. Painter's Algorithm Depth-Sorted Draw Queue (Props, Keeps, Buildings, Units)
    type DrawItem = {depth: number; draw: () => void};
    const queue: DrawItem[] = [];

    // Cliffs, Palms & Boulders
    for (let row = 0; row < MAP_SIZE; row++) {
      for (let col = 0; col < MAP_SIZE; col++) {
        const t = this.layout.tiles[row][col];
        if (t.terrain === 'cliff') {
          const iso = this.gridToIso(col, row);
          const sprite = atlas.cliffSprites[t.variant % atlas.cliffSprites.length];
          queue.push({
            depth: col + row,
            draw: () => ctx.drawImage(sprite, iso.x - sprite.width / 2, iso.y - sprite.height + TILE_H / 2 + 2),
          });
        } else if (t.resource === 'tree') {
          const iso = this.gridToIso(col, row);
          const sprite = atlas.palmSprites[t.variant % atlas.palmSprites.length];
          const sway = Math.sin(this.animClock * 1.6 + col + row) * 1.4;
          queue.push({
            depth: col + row + 0.1,
            draw: () => ctx.drawImage(sprite, iso.x - 32 + sway * 0.35, iso.y - 60),
          });
        } else if (t.resource === 'stone') {
          const iso = this.gridToIso(col, row);
          const sprite = atlas.boulderSprites[t.variant % atlas.boulderSprites.length];
          queue.push({
            depth: col + row + 0.05,
            draw: () => ctx.drawImage(sprite, iso.x - 32, iso.y - 34),
          });
        }
      }
    }

    // Keeps
    const pKeepIso = this.gridToIso(this.playerKeep.col, this.playerKeep.row);
    queue.push({
      depth: this.playerKeep.col + this.playerKeep.row + 0.4,
      draw: () =>
        drawKeepSprite(
          ctx,
          pKeepIso.x,
          pKeepIso.y,
          this.playerFaction.primaryHex,
          this.playerFaction.bannerHex,
          this.animClock,
          this.playerKeep.hp / this.playerKeep.maxHp,
        ),
    });

    const eKeepIso = this.gridToIso(this.enemyKeep.col, this.enemyKeep.row);
    queue.push({
      depth: this.enemyKeep.col + this.enemyKeep.row + 0.4,
      draw: () =>
        drawKeepSprite(
          ctx,
          eKeepIso.x,
          eKeepIso.y,
          this.enemyFaction.primaryHex,
          this.enemyFaction.bannerHex,
          this.animClock,
          this.enemyKeep.hp / this.enemyKeep.maxHp,
        ),
    });

    // Buildings
    for (const b of this.buildings) {
      const iso = this.gridToIso(b.col, b.row);
      const nb = this.getWallNeighbors(b.col, b.row);
      const ease = b.spawnAnim < 1 ? 0.25 + 0.75 * (1 - Math.pow(1 - b.spawnAnim, 3)) : 1;
      queue.push({
        depth: b.col + b.row + 0.25,
        draw: () => {
          drawBuildingSprite(
            ctx,
            b.type,
            iso.x,
            iso.y,
            this.playerFaction.primaryHex,
            this.playerFaction.bannerHex,
            this.animClock,
            nb,
            this.resources,
            ease,
          );
          if (b.hp < b.maxHp) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(iso.x - 16, iso.y - 38, 32, 4);
            ctx.fillStyle = '#34D399';
            ctx.fillRect(iso.x - 15, iso.y - 37, 30 * (b.hp / b.maxHp), 2);
          }
        },
      });
    }

    // Units
    for (const u of this.units) {
      const iso = this.gridToIso(u.col, u.row);
      const color = u.team === 'player' ? this.playerFaction.primaryHex : this.enemyFaction.primaryHex;
      const bob = Math.abs(Math.sin(u.walkPhase)) * 2.1;
      queue.push({
        depth: u.col + u.row + 0.3,
        draw: () =>
          drawUnitSprite(
            ctx,
            u.type,
            iso.x,
            iso.y,
            color,
            bob,
            u.attackAnim,
            u.hitFlash > 0,
            u.hp / u.maxHp,
            u.facingRight,
          ),
      });
    }

    queue.sort((a, b) => a.depth - b.depth);
    for (const item of queue) item.draw();

    // 4. Flying Arrows & Catapult Boulders
    for (const p of this.projectiles) {
      const t = Math.min(1, p.elapsed / p.duration);
      const c = p.startCol + (p.targetCol - p.startCol) * t;
      const r = p.startRow + (p.targetRow - p.startRow) * t;
      const iso = this.gridToIso(c, r);
      const arc = Math.sin(t * Math.PI) * (p.kind === 'boulder' ? 76 : 38);

      // Ground shadow
      ctx.fillStyle = 'rgba(20, 14, 8, 0.25)';
      ctx.beginPath();
      ctx.ellipse(iso.x, iso.y + 1, p.kind === 'boulder' ? 6 : 3, p.kind === 'boulder' ? 3 : 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (p.kind === 'boulder') {
        ctx.fillStyle = '#6E727A';
        ctx.beginPath();
        ctx.arc(iso.x, iso.y - arc - 8, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9EA3AC';
        ctx.beginPath();
        ctx.arc(iso.x - 2, iso.y - arc - 10, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sIso = this.gridToIso(p.startCol, p.startRow);
        const eIso = this.gridToIso(p.targetCol, p.targetRow);
        const ang = Math.atan2(eIso.y - sIso.y, eIso.x - sIso.x);
        ctx.save();
        ctx.translate(iso.x, iso.y - arc - 10);
        ctx.rotate(ang);
        ctx.strokeStyle = '#3E2A17';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(6, 0);
        ctx.stroke();
        ctx.fillStyle = '#F5D076';
        ctx.fillRect(5, -1.2, 3, 2.4);
        ctx.restore();
      }
    }

    // 5. Dust / Impact Particles
    for (const p of this.particles) {
      const iso = this.gridToIso(p.col, p.row);
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(iso.x, iso.y - p.z, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private renderMinimap(): void {
    const mc = this.minimapCanvas;
    const ctx = this.minimapCtx;
    if (!mc || !ctx || !this.layout) return;

    const w = mc.width;
    const h = mc.height;
    const tw = w / MAP_SIZE;
    const th = h / MAP_SIZE;

    ctx.fillStyle = this.mapDef.sandBase;
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < MAP_SIZE; r++) {
      for (let c = 0; c < MAP_SIZE; c++) {
        const t = this.layout.tiles[r][c];
        if (t.terrain === 'oasis') ctx.fillStyle = '#5E9244';
        else if (t.terrain === 'water') ctx.fillStyle = '#2B7B98';
        else if (t.terrain === 'cliff') ctx.fillStyle = '#735036';
        else if (t.terrain === 'rock_ground') ctx.fillStyle = '#A6835C';
        else if (t.resource === 'tree') ctx.fillStyle = '#2D6B36';
        else if (t.resource === 'stone') ctx.fillStyle = '#7A7E86';
        else continue;
        ctx.fillRect(c * tw, r * th, Math.ceil(tw), Math.ceil(th));
      }
    }

    // Player buildings & keep
    ctx.fillStyle = '#60A5FA';
    for (const b of this.buildings) {
      ctx.fillRect(b.col * tw - 1, b.row * th - 1, Math.max(3, tw + 1), Math.max(3, th + 1));
    }
    ctx.fillStyle = '#F5A623';
    ctx.fillRect(this.playerKeep.col * tw - 3, this.playerKeep.row * th - 3, 7, 7);

    // Enemy keep
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(this.enemyKeep.col * tw - 3, this.enemyKeep.row * th - 3, 7, 7);

    // Units
    for (const u of this.units) {
      ctx.fillStyle = u.team === 'player' ? '#93C5FD' : '#FCA5A5';
      ctx.fillRect(u.col * tw - 1, u.row * th - 1, 2.4, 2.4);
    }

    // White camera viewport frame
    const center = this.isoToGrid(this.camX, this.camY);
    const spanC = (this.viewportW / this.zoom) / TILE_W * 1.1;
    const spanR = (this.viewportH / this.zoom) / TILE_H * 0.72;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(
      (center.col - spanC / 2) * tw,
      (center.row - spanR / 2) * th,
      spanC * tw,
      spanR * th,
    );
  }

  private bindInputListeners(): void {
    const c = this.canvas;

    const onDown = (e: PointerEvent) => {
      this.sfx.unlock();
      this.activePointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (this.activePointers.size === 1) {
        this.pointerDownPos = {x: e.clientX, y: e.clientY};
        this.lastDragPos = {x: e.clientX, y: e.clientY};
        this.pointerMovedDist = 0;
        const rect = c.getBoundingClientRect();
        const world = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const g = this.isoToGrid(world.x, world.y);
        this.hoverTile = {col: Math.round(g.col), row: Math.round(g.row)};
      } else if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        this.prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pointerMovedDist = 999;
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = c.getBoundingClientRect();
      if (this.activePointers.size === 0) {
        const world = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const g = this.isoToGrid(world.x, world.y);
        this.hoverTile = {col: Math.round(g.col), row: Math.round(g.row)};
        return;
      }
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, {x: e.clientX, y: e.clientY});

      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this.prevPinchDist !== null) {
          this.zoom = Math.max(0.5, Math.min(1.65, this.zoom + (dist - this.prevPinchDist) * 0.004));
          this.clampCamera();
        }
        this.prevPinchDist = dist;
        return;
      }

      if (this.lastDragPos) {
        const dx = e.clientX - this.lastDragPos.x;
        const dy = e.clientY - this.lastDragPos.y;
        this.pointerMovedDist += Math.hypot(dx, dy);
        this.lastDragPos = {x: e.clientX, y: e.clientY};
        if (this.pointerMovedDist > 6) {
          this.camX -= dx / this.zoom;
          this.camY -= dy / this.zoom;
          this.clampCamera();
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      const isTap = this.activePointers.size === 1 && this.pointerDownPos && this.pointerMovedDist < 12;
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) this.prevPinchDist = null;
      if (this.activePointers.size === 0) {
        this.lastDragPos = null;
        this.pointerDownPos = null;
      }

      if (isTap && this.selectedBuild && this.phase === 'playing') {
        const rect = c.getBoundingClientRect();
        const world = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const g = this.isoToGrid(world.x, world.y);
        this.placeBuilding(this.selectedBuild, Math.round(g.col), Math.round(g.row));
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.adjustZoom(e.deltaY > 0 ? -0.09 : 0.09);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      this.keysHeld.add(e.code);
      if (e.code === 'Escape' && this.selectedBuild) this.selectBuild(null);
    };
    const onKeyUp = (e: KeyboardEvent) => this.keysHeld.delete(e.code);
    const onResize = () => this.resizeCanvas();

    c.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    c.addEventListener('wheel', onWheel, {passive: false});
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    this.cleanupListeners = () => {
      c.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      c.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
    };
  }

  private emitHud(): void {
    const q = this.trainingQueue;
    const snap: IsoHudSnapshot = {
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
      popularity: Math.round(this.popularity),
      foodVarietyCount: this.foodVarietyCount,
      populationUsed: this.getPlayerUnitCount() + q.length,
      populationCap: this.getPopulationCap(),
      playerKeepHp: Math.ceil(this.playerKeep.hp),
      playerKeepMaxHp: this.playerKeep.maxHp,
      enemyKeepHp: Math.ceil(this.enemyKeep.hp),
      enemyKeepMaxHp: this.enemyKeep.maxHp,
      playerUnits: this.getPlayerUnitCount(),
      enemyUnits: this.units.filter((u) => u.team === 'enemy').length,
      barracksCount: this.getBuildingCount('barracks'),
      workshopCount: this.getBuildingCount('workshop'),
      trainingCount: q.length,
      trainingProgress: q.length > 0 ? Math.min(1, q[0].elapsed / q[0].duration) : 0,
      trainingLabel: q.length > 0 ? q[0].type : null,
      stance: this.stance,
      selectedBuild: this.selectedBuild,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      waveNumber: this.waveNumber,
      nextWaveIn: Math.max(0, Math.ceil(this.waveTimer)),
      muted: this.sfx.muted,
      zoom: Math.round(this.zoom * 100) / 100,
      placementNotice: this.placementNotice,
      matchSummary: this.matchSummary,
    };
    this.onHudUpdate(snap);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    this.cleanupListeners?.();
    this.atlas?.dispose();
    this.atlas = null;
    this.sfx.dispose();
  }
}
