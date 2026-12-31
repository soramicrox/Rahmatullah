import {
  CASTLE_TIERS,
  FESTIVAL_SCHEDULE,
  GAME_HOURS_PER_REAL_SECOND,
  formatClock,
  getCastleTierSpec,
  getTimePeriod,
} from './constants';
import {saveMyrenthiaState} from './storage';
import type {MyrenthiaSaveData, Season, ThreatType, TimePeriod} from './types';

export interface KingdomTickResult {
  newDay: boolean;
  newSeason: boolean;
  tierExpanded: number | null;
  triggerThreat: ThreatType;
  eventMessage: string | null;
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

  constructor(initialSave: MyrenthiaSaveData) {
    this.state = {...initialSave};
    this.lastDay = this.day;
    this.lastSeason = this.season;
    this.lastFestival = this.getActiveFestivalName();
  }

  get data(): MyrenthiaSaveData {
    return this.state;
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

    if (!allowThreats) return;

    if (currentYear >= this.state.nextWarYear && this.dayOfMonth >= 12) {
      result.triggerThreat = 'invasion';
      this.state.nextWarYear = currentYear + 2;
      this.state.nextMonsterDay = currentDay + 26;
      return;
    }

    if (currentDay >= this.state.nextMonsterDay) {
      result.triggerThreat = 'monsters';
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

  advanceHours(hours: number): void {
    this.state.totalHours += hours;
    this.state.day = this.day;
    this.save();
  }

  sleepDays(mode: 'dawn' | 'week', saveAfter = true): KingdomTickResult {
    const result: KingdomTickResult = {
      newDay: false,
      newSeason: false,
      tierExpanded: null,
      triggerThreat: 'none',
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
    if (threat === 'invasion') this.state.warsWon += 1;
    else this.state.wavesWon += 1;
    this.state.gold += waveBonusGold;
    this.state.treasury += realmTreasuryBonus;
    this.state.population += threat === 'invasion' ? 14 : 6;
    this.save();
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
    this.state.lastPlayedAt = new Date().toISOString();
    saveMyrenthiaState(this.state);
  }
}
