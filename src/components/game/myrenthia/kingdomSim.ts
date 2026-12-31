import {
  CASTLE_TIERS,
  FESTIVAL_SCHEDULE,
  GAME_HOURS_PER_REAL_SECOND,
  RIVAL_KINGDOMS,
  RIVAL_ORDER,
  createInitialRivalStates,
  formatClock,
  getCastleTierSpec,
  getTimePeriod,
} from './constants';
import {saveMyrenthiaState} from './storage';
import type {
  MyrenthiaSaveData,
  RivalKingdomId,
  RivalKingdomState,
  RivalRelationStatus,
  Season,
  ThreatType,
  TimePeriod,
} from './types';

export interface KingdomTickResult {
  newDay: boolean;
  newSeason: boolean;
  tierExpanded: number | null;
  triggerThreat: ThreatType;
  triggerRivalId: RivalKingdomId | null;
  eventMessage: string | null;
}

function relationToStatus(relation: number): RivalRelationStatus {
  if (relation <= -60) return 'war';
  if (relation <= -25) return 'hostile';
  if (relation <= 0) return 'tense';
  return 'truce';
}

const HOURS_PER_DAY = 24;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 28;
const MONTHS_PER_YEAR = 4;
const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR;
const SEASONS_ORDER: readonly Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

export class KingdomSimulation {
  private state: MyrenthiaSaveData;
  private lastDay: number;
  private lastSeason: Season;
  private lastFestival: string | null;
  private autosaveTimer = 0;
  private autoSaveEnabled = true;

  constructor(initialSave: MyrenthiaSaveData) {
    this.state = {
      ...initialSave,
      armorLevel: initialSave.armorLevel ?? 1,
      quiverLevel: initialSave.quiverLevel ?? 1,
      rivalKingdoms: initialSave.rivalKingdoms
        ? {...initialSave.rivalKingdoms}
        : createInitialRivalStates(),
      activeRivalId: initialSave.activeRivalId ?? null,
    };
    this.lastDay = this.day;
    this.lastSeason = this.season;
    this.lastFestival = this.getActiveFestivalName();
  }

  get rivalStates(): Record<RivalKingdomId, RivalKingdomState> {
    if (!this.state.rivalKingdoms) {
      this.state.rivalKingdoms = createInitialRivalStates();
    }
    return this.state.rivalKingdoms;
  }

  get data(): MyrenthiaSaveData {
    return this.state;
  }

  get isAutoSaveEnabled(): boolean {
    return this.autoSaveEnabled;
  }

  setAutoSaveEnabled(enabled: boolean): void {
    this.autoSaveEnabled = enabled;
  }

  get day(): number {
    return Math.floor(this.state.totalHours / HOURS_PER_DAY) + 1;
  }

  get hourOfDay(): number {
    return ((this.state.totalHours % HOURS_PER_DAY) + HOURS_PER_DAY) % HOURS_PER_DAY;
  }

  get timePeriod(): TimePeriod {
    return getTimePeriod(this.hourOfDay);
  }

  get clockText(): string {
    return formatClock(this.hourOfDay);
  }

  get week(): number {
    return Math.floor((this.day - 1) / DAYS_PER_WEEK) + 1;
  }

  get dayOfMonth(): number {
    return ((this.day - 1) % DAYS_PER_MONTH) + 1;
  }

  get month(): number {
    return (Math.floor((this.day - 1) / DAYS_PER_MONTH) % MONTHS_PER_YEAR) + 1;
  }

  get year(): number {
    return Math.floor((this.day - 1) / DAYS_PER_YEAR) + 1;
  }

  get season(): Season {
    return SEASONS_ORDER[this.month - 1] ?? 'Spring';
  }

  /** Returns the festival name ONLY on its scheduled calendar date & waking hours! */
  getActiveFestivalName(): string | null {
    const h = this.hourOfDay;
    if (h < 8 || h >= 23) return null;
    const match = FESTIVAL_SCHEDULE.find(
      (f) => f.season === this.season && f.dayOfMonth === this.dayOfMonth,
    );
    return match ? match.name : null;
  }

  getNextFestivalText(): string {
    const curS = SEASONS_ORDER.indexOf(this.season);
    const curD = this.dayOfMonth;

    let bestDist = Infinity;
    let bestText = 'None scheduled';
    for (const f of FESTIVAL_SCHEDULE) {
      const fS = SEASONS_ORDER.indexOf(f.season);
      let dayDelta = (fS - curS) * DAYS_PER_MONTH + (f.dayOfMonth - curD);
      if (dayDelta < 0) dayDelta += DAYS_PER_YEAR;
      if (dayDelta < bestDist) {
        bestDist = dayDelta;
        bestText =
          dayDelta === 0
            ? `Today: ${f.name}`
            : `${f.name} · ${f.season} Day ${f.dayOfMonth} (in ${dayDelta}d)`;
      }
    }
    return bestText;
  }

  private runDailyEconomy(result: KingdomTickResult, allowThreats: boolean): void {
    const currentDay = this.day;
    const currentSeason = this.season;
    const currentYear = this.year;
    this.state.day = currentDay;

    if (currentSeason !== this.lastSeason) {
      this.lastSeason = currentSeason;
      this.state.season = currentSeason;
      result.newSeason = true;
      result.eventMessage = `${currentSeason} has arrived in Myrenthia`;
    }

    const tier = this.state.castleTier;
    const taxIncome = 8 + Math.floor(this.state.population * 0.28) + tier * 5;
    const upkeep = 3 + tier * 2;
    this.state.treasury += Math.max(4, taxIncome - upkeep);

    const foodConsumption = Math.max(4, Math.ceil(this.state.population / 7));
    const seasonalHarvest =
      currentSeason === 'Summer'
        ? 18
        : currentSeason === 'Autumn'
          ? 24
          : currentSeason === 'Spring'
            ? 14
            : 6;
    this.state.food = Math.max(0, this.state.food + seasonalHarvest + tier * 3 - foodConsumption);

    if (this.state.food > 90) {
      this.state.population += 1 + Math.floor(tier / 2);
    } else if (this.state.food < 20 && this.state.population > 18) {
      this.state.population -= 1;
    }

    if (this.state.gateHp < this.state.gateMaxHp) {
      this.state.gateHp = Math.min(this.state.gateMaxHp, this.state.gateHp + 6 + tier * 3);
    }

    const nextSpec = CASTLE_TIERS[tier];
    if (
      nextSpec &&
      nextSpec.treasuryCost !== null &&
      this.state.treasury >= nextSpec.treasuryCost &&
      this.state.food >= nextSpec.foodReq
    ) {
      this.state.treasury -= nextSpec.treasuryCost;
      this.state.castleTier = nextSpec.tier;
      this.state.gateMaxHp = nextSpec.maxGateHp;
      this.state.gateHp = Math.min(nextSpec.maxGateHp, this.state.gateHp + 110);
      this.state.population += 18;
      result.tierExpanded = nextSpec.tier;
      result.eventMessage = `The realm grew into ${nextSpec.name} (Tier ${nextSpec.tier})`;
    }

    // Daily diplomatic drift & rival military growth as Myrenthia prospers
    const rivals = this.rivalStates;
    const wealthJealousy = tier >= 4 ? -1 : 0;
    for (const rid of RIVAL_ORDER) {
      const r = rivals[rid];
      if (Math.random() < 0.25) {
        r.strength = Math.min(260, r.strength + 1);
      }
      if (Math.random() < 0.14) {
        const drift = (Math.random() < 0.62 ? -2 : 2) + wealthJealousy;
        r.relation = Math.max(-100, Math.min(100, r.relation + drift));
        r.status = relationToStatus(r.relation);
      }
    }

    if (!allowThreats) return;

    if (currentYear >= this.state.nextWarYear && this.dayOfMonth >= 12) {
      // Pick the most hostile rival kingdom to launch this year's war!
      let aggressor: RivalKingdomId = RIVAL_ORDER[0];
      let lowestRel = Infinity;
      for (const rid of RIVAL_ORDER) {
        if (rivals[rid].relation < lowestRel) {
          lowestRel = rivals[rid].relation;
          aggressor = rid;
        }
      }
      rivals[aggressor].relation = Math.min(rivals[aggressor].relation, -70);
      rivals[aggressor].status = 'war';
      rivals[aggressor].warsFought += 1;
      this.state.activeRivalId = aggressor;
      result.triggerThreat = 'invasion';
      result.triggerRivalId = aggressor;
      this.state.nextWarYear = currentYear + 2;
      this.state.nextMonsterDay = currentDay + 26;
      return;
    }

    if (currentDay >= this.state.nextMonsterDay) {
      this.state.activeRivalId = null;
      result.triggerThreat = 'monsters';
      result.triggerRivalId = null;
      this.state.nextMonsterDay = currentDay + 18 + Math.floor(Math.random() * 14);
    }
  }

  advance(realSeconds: number, inCombatOrWarning: boolean): KingdomTickResult {
    this.state.totalHours += Math.max(0, realSeconds) * GAME_HOURS_PER_REAL_SECOND;

    const result: KingdomTickResult = {
      newDay: false,
      newSeason: false,
      tierExpanded: null,
      triggerThreat: 'none',
      triggerRivalId: null,
      eventMessage: null,
    };

    const fest = this.getActiveFestivalName();
    if (fest !== this.lastFestival) {
      this.lastFestival = fest;
      if (fest && !inCombatOrWarning) {
        result.eventMessage = `Festival today: ${fest}!`;
      }
    }

    const currentDay = this.day;
    if (currentDay > this.lastDay) {
      this.lastDay = currentDay;
      result.newDay = true;
      this.runDailyEconomy(result, !inCombatOrWarning);
      this.save();
    } else {
      this.autosaveTimer += realSeconds;
      if (this.autosaveTimer >= 30) {
        this.autosaveTimer = 0;
        this.save();
      }
    }

    return result;
  }

  advanceHours(hours: number): KingdomTickResult {
    const result: KingdomTickResult = {
      newDay: false,
      newSeason: false,
      tierExpanded: null,
      triggerThreat: 'none',
      triggerRivalId: null,
      eventMessage: null,
    };
    this.state.totalHours = Math.max(0, this.state.totalHours + hours);
    this.state.day = this.day;
    let steps = 0;
    while (this.lastDay < this.day && steps < 14) {
      this.lastDay += 1;
      steps += 1;
      result.newDay = true;
      this.runDailyEconomy(result, false);
    }
    this.lastDay = this.day;
    this.lastSeason = this.season;
    this.state.season = this.season;
    this.lastFestival = this.getActiveFestivalName();
    this.save();
    return result;
  }

  advanceDays(days: number): KingdomTickResult {
    const safeDays = Math.max(1, Math.floor(days));
    return this.advanceHours(safeDays * HOURS_PER_DAY);
  }

  setHourOfDay(targetHour: number): void {
    const clamped = ((targetHour % HOURS_PER_DAY) + HOURS_PER_DAY) % HOURS_PER_DAY;
    const dayIndex = this.day - 1;
    this.state.totalHours = dayIndex * HOURS_PER_DAY + clamped;
    this.lastFestival = this.getActiveFestivalName();
    this.save();
  }

  setSeason(targetSeason: Season): void {
    const targetIdx = SEASONS_ORDER.indexOf(targetSeason);
    if (targetIdx < 0) return;
    const yearIndex = this.year - 1;
    const dayOffset = Math.min(DAYS_PER_MONTH - 1, Math.max(0, this.dayOfMonth - 1));
    const hour = this.hourOfDay;
    const newDayIndex = yearIndex * DAYS_PER_YEAR + targetIdx * DAYS_PER_MONTH + dayOffset;
    this.state.totalHours = newDayIndex * HOURS_PER_DAY + hour;
    this.state.day = this.day;
    this.state.season = targetSeason;
    this.lastDay = this.day;
    this.lastSeason = targetSeason;
    this.lastFestival = this.getActiveFestivalName();
    this.save();
  }

  setCastleTier(tier: number): number {
    const clamped = Math.max(1, Math.min(CASTLE_TIERS.length, Math.floor(tier)));
    const spec = getCastleTierSpec(clamped);
    this.state.castleTier = clamped;
    this.state.gateMaxHp = spec.maxGateHp;
    this.state.gateHp = spec.maxGateHp;
    this.state.population = Math.max(this.state.population, 32 + clamped * 14);
    this.save();
    return clamped;
  }

  replaceState(nextSave: MyrenthiaSaveData): void {
    this.state = {
      ...nextSave,
      armorLevel: nextSave.armorLevel ?? 1,
      quiverLevel: nextSave.quiverLevel ?? 1,
      rivalKingdoms: nextSave.rivalKingdoms
        ? {...nextSave.rivalKingdoms}
        : createInitialRivalStates(),
      activeRivalId: nextSave.activeRivalId ?? null,
    };
    this.lastDay = this.day;
    this.lastSeason = this.season;
    this.lastFestival = this.getActiveFestivalName();
    this.autosaveTimer = 0;
  }

  sleepDays(mode: 'dawn' | 'week', saveAfter = true): KingdomTickResult {
    const result: KingdomTickResult = {
      newDay: false,
      newSeason: false,
      tierExpanded: null,
      triggerThreat: 'none',
      triggerRivalId: null,
      eventMessage: null,
    };

    const targetDays = mode === 'week' ? 7 : 1;
    const targetDayIndex = this.day - 1 + targetDays;
    this.state.totalHours = targetDayIndex * HOURS_PER_DAY + 6.0;
    this.state.energy = 100;

    let steps = 0;
    while (this.lastDay < this.day && steps < 14) {
      this.lastDay += 1;
      steps += 1;
      result.newDay = true;
      this.runDailyEconomy(result, this.lastDay === this.day);
      if (result.triggerThreat !== 'none') break;
    }
    this.state.day = this.day;
    this.lastFestival = this.getActiveFestivalName();

    if (!result.eventMessage && result.triggerThreat === 'none') {
      result.eventMessage =
        mode === 'week'
          ? saveAfter
            ? `A week passes · Year ${this.year}, Day ${this.day} (${this.season})`
            : `A week passes (unsaved) · Day ${this.day}`
          : saveAfter
            ? `Rested until dawn · Day ${this.day} (Saved)`
            : `Rested until dawn · Day ${this.day} (Not saved)`;
    }

    if (saveAfter) {
      this.save();
    }
    return result;
  }

  /** Advance 1 day after player falls in combat, deduct respawn fee, and push next raid forward. */
  handlePlayerDeathRespawn(): {lostGold: number; tick: KingdomTickResult} {
    const fee = Math.min(this.state.gold, Math.max(10, Math.round(this.state.gold * 0.25)));
    this.state.gold = Math.max(0, this.state.gold - fee);
    this.state.playerHp = 35;
    this.state.nextMonsterDay = this.day + 16;

    const tick = this.sleepDays('dawn', false);
    this.state.energy = 100;
    this.save();
    return {lostGold: fee, tick};
  }

  markThreatStarted(): number {
    this.state.waveNumber += 1;
    this.save();
    return this.state.waveNumber;
  }

  recordEnemyKill(goldReward: number): void {
    this.state.gold += goldReward;
    this.state.totalKills += 1;
    this.state.treasury += Math.max(2, Math.floor(goldReward * 0.45));
  }

  recordThreatCleared(threat: ThreatType, waveBonusGold: number, realmTreasuryBonus: number): void {
    if (threat === 'invasion') {
      this.state.warsWon += 1;
      const rid = this.state.activeRivalId;
      if (rid) {
        const r = this.rivalStates[rid];
        r.winsAgainst += 1;
        r.relation = Math.min(20, r.relation + 38);
        r.status = relationToStatus(r.relation);
        r.strength = Math.max(45, r.strength - 8);
      }
      this.state.activeRivalId = null;
    } else {
      this.state.wavesWon += 1;
    }
    this.state.gold += waveBonusGold;
    this.state.treasury += realmTreasuryBonus;
    this.state.population += threat === 'invasion' ? 14 : 6;
    this.save();
  }

  /** Advance day/month/year cycle following a wave or invasion victory (triggers economy & tier evolution). */
  advanceAfterVictory(days: number): KingdomTickResult {
    const result: KingdomTickResult = {
      newDay: false,
      newSeason: false,
      tierExpanded: null,
      triggerThreat: 'none',
      triggerRivalId: null,
      eventMessage: null,
    };
    const targetDayIndex = this.day - 1 + Math.max(1, days);
    this.state.totalHours = targetDayIndex * HOURS_PER_DAY + 6.5;
    while (this.lastDay < this.day) {
      this.lastDay += 1;
      result.newDay = true;
      this.runDailyEconomy(result, false);
    }
    this.state.day = this.day;
    this.lastFestival = this.getActiveFestivalName();
    this.save();
    return result;
  }

  sendDiplomaticGift(id: RivalKingdomId, goldCost: number): {ok: boolean; message: string} {
    if (this.state.gold < goldCost) {
      return {ok: false, message: 'Not enough gold for diplomatic gift.'};
    }
    this.state.gold -= goldCost;
    const r = this.rivalStates[id];
    r.relation = Math.min(100, r.relation + 28);
    r.status = relationToStatus(r.relation);
    this.save();
    return {
      ok: true,
      message: `${RIVAL_KINGDOMS[id].name} welcomed your gift (${r.status.toUpperCase()}).`,
    };
  }

  damageGate(amount: number): number {
    this.state.gateHp = Math.max(0, this.state.gateHp - amount);
    return this.state.gateHp;
  }

  repairGate(amount: number): void {
    this.state.gateHp = Math.min(this.state.gateMaxHp, this.state.gateHp + amount);
    this.save();
  }

  resetAfterDefeat(): void {
    const spec = getCastleTierSpec(this.state.castleTier);
    this.state.gateHp = spec.maxGateHp;
    this.state.nextMonsterDay = this.day + 16;
    this.save();
  }

  save(): void {
    if (!this.autoSaveEnabled) return;
    this.forceSave();
  }

  forceSave(): void {
    this.state.lastPlayedAt = new Date().toISOString();
    saveMyrenthiaState(this.state);
  }
}
