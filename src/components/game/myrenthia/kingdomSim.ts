import {
  CASTLE_TIERS,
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
  townEventChanged: boolean;
}

const HOURS_PER_DAY = 24;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 28;
const MONTHS_PER_YEAR = 4;
const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR;

/** Town events that bring citizen NPCs together across the square & tavern */
const TOWN_EVENTS: Record<number, string> = {
  1: 'Market Day in the Square',
  4: 'Watch Inspection at the Gate',
  7: 'Lantern Gathering',
  10: 'Blacksmith Trade Fair',
  14: 'Mid-Season Harvest Feast',
  18: 'Chapel Bell Blessing',
  21: 'Town Market & Music',
  25: 'Granary Stocking Day',
  28: 'Season’s Eve Bonfire',
};

export class KingdomSimulation {
  private state: MyrenthiaSaveData;
  private lastDay: number;
  private lastSeason: Season;
  private lastEvent: string | null;
  private autosaveTimer = 0;

  constructor(initialSave: MyrenthiaSaveData) {
    this.state = {...initialSave};
    this.lastDay = this.day;
    this.lastSeason = this.season;
    this.lastEvent = this.computeTownEvent();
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
    const m = this.month;
    if (m === 1) return 'Spring';
    if (m === 2) return 'Summer';
    if (m === 3) return 'Autumn';
    return 'Winter';
  }

  get townEvent(): string | null {
    return this.lastEvent;
  }

  private computeTownEvent(): string | null {
    const h = this.hourOfDay;
    if (h >= 22 || h < 7) return null;
    return TOWN_EVENTS[this.dayOfMonth] ?? null;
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

    // Autonomous AI kingdom economy — develops on its own across seasons and years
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

    // Slow passive AI gate upkeep during peaceful days
    if (this.state.gateHp < this.state.gateMaxHp) {
      this.state.gateHp = Math.min(this.state.gateMaxHp, this.state.gateHp + 6 + tier * 3);
    }

    // Autonomous castle & kingdom expansion when treasury and granaries prosper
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

    // Rare major rival kingdom war starting Year 5+!
    if (currentYear >= this.state.nextWarYear && this.dayOfMonth >= 12) {
      result.triggerThreat = 'invasion';
      this.state.nextWarYear = currentYear + 2;
      this.state.nextMonsterDay = currentDay + 26;
      return;
    }

    // Rare organic monster waves (every ~22-32 days — never every day or hour!)
    if (currentDay >= this.state.nextMonsterDay) {
      result.triggerThreat = 'monsters';
      this.state.nextMonsterDay = currentDay + 24 + Math.floor(Math.random() * 10);
    }
  }

  /**
   * Advances real-time clock: 1 in-game day (24h) = 30 real-world minutes!
   * During active battle the clock holds steady pace without skipping night/day abruptly.
   */
  advance(realSeconds: number, waveActive: boolean): KingdomTickResult {
    this.state.totalHours += Math.max(0, realSeconds) * GAME_HOURS_PER_REAL_SECOND;

    const result: KingdomTickResult = {
      newDay: false,
      newSeason: false,
      tierExpanded: null,
      triggerThreat: 'none',
      eventMessage: null,
      townEventChanged: false,
    };

    const currentEvent = this.computeTownEvent();
    if (currentEvent !== this.lastEvent) {
      this.lastEvent = currentEvent;
      result.townEventChanged = true;
      if (currentEvent && !result.eventMessage && !waveActive) {
        result.eventMessage = `Town event: ${currentEvent}`;
      }
    }

    const currentDay = this.day;
    if (currentDay > this.lastDay) {
      this.lastDay = currentDay;
      result.newDay = true;
      this.runDailyEconomy(result, !waveActive);
      this.save();
    } else {
      // Gentle periodic autosave every 30 real seconds
      this.autosaveTimer += realSeconds;
      if (this.autosaveTimer >= 30) {
        this.autosaveTimer = 0;
        this.save();
      }
    }

    return result;
  }

  /**
   * Rest at the Guard Barracks:
   * - `dawn`: sleeps until next morning 06:00
   * - `week`: fast-forwards 7 days to experience seasons, growth & distant Year-5+ wars
   */
  sleepDays(mode: 'dawn' | 'week'): KingdomTickResult {
    const result: KingdomTickResult = {
      newDay: false,
      newSeason: false,
      tierExpanded: null,
      triggerThreat: 'none',
      eventMessage: null,
      townEventChanged: false,
    };

    const targetDays = mode === 'week' ? 7 : 1;
    const targetDayIndex = this.day - 1 + targetDays;
    this.state.totalHours = targetDayIndex * HOURS_PER_DAY + 6.0; // Wake fresh at 06:00 Dawn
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
    this.lastEvent = this.computeTownEvent();
    result.townEventChanged = true;

    if (!result.eventMessage && result.triggerThreat === 'none') {
      result.eventMessage =
        mode === 'week'
          ? `A week passes · Year ${this.year}, Day ${this.day} (${this.season})`
          : `You wake rested at dawn · Day ${this.day}`;
    }

    this.save();
    return result;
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
    } else {
      this.state.wavesWon += 1;
    }
    this.state.gold += waveBonusGold;
    this.state.treasury += realmTreasuryBonus;
    this.state.population += threat === 'invasion' ? 14 : 6;
    this.save();
  }

  drainEnergy(amount: number): void {
    this.state.energy = Math.max(12, this.state.energy - amount);
  }

  restoreEnergy(amount: number): void {
    this.state.energy = Math.min(100, this.state.energy + amount);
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
    this.state.energy = 100;
    this.state.nextMonsterDay = this.day + 18;
    this.save();
  }

  save(): void {
    this.state.lastPlayedAt = new Date().toISOString();
    saveMyrenthiaState(this.state);
  }
}
