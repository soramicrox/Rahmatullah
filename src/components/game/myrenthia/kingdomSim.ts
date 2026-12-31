import {CASTLE_TIERS, getCastleTierSpec} from './constants';
import {saveMyrenthiaState} from './storage';
import type {MyrenthiaSaveData, Season} from './types';

export interface KingdomTickResult {
  newDay: boolean;
  newSeason: boolean;
  tierExpanded: number | null;
  triggerWave: boolean;
  eventMessage: string | null;
}

const HOURS_PER_DAY = 24;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 28;
const MONTHS_PER_YEAR = 4; // 1 month per season so players actually watch seasons & years turn!
const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR;
const WAVE_INTERVAL_DAYS = 4; // Monster raid every 4 days (with first warning/raid on day 3)

export class KingdomSimulation {
  private state: MyrenthiaSaveData;
  private lastDay: number;
  private lastSeason: Season;
  private nextWaveDay: number;

  constructor(initialSave: MyrenthiaSaveData) {
    this.state = {...initialSave};
    this.lastDay = this.day;
    this.lastSeason = this.season;
    const baseWaveDay = this.state.waveNumber === 0 ? 3 : this.day + WAVE_INTERVAL_DAYS;
    this.nextWaveDay = Math.max(this.day + 1, baseWaveDay);
  }

  get data(): MyrenthiaSaveData {
    return this.state;
  }

  get day(): number {
    return Math.floor(this.state.totalHours / HOURS_PER_DAY) + 1;
  }

  get hourOfDay(): number {
    return this.state.totalHours % HOURS_PER_DAY;
  }

  get week(): number {
    return Math.floor((this.day - 1) / DAYS_PER_WEEK) + 1;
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

  get daysUntilWave(): number {
    return Math.max(0, this.nextWaveDay - this.day);
  }

  advance(realSeconds: number, waveActive: boolean): KingdomTickResult {
    // 1 real second = 2.4 in-game hours during peace (~10s/day), calmer 0.7h/s during active battle
    const hourRate = waveActive ? 0.7 : 2.4;
    this.state.totalHours += Math.max(0, realSeconds) * hourRate;

    const currentDay = this.day;
    this.state.day = currentDay;
    const result: KingdomTickResult = {
      newDay: false,
      newSeason: false,
      tierExpanded: null,
      triggerWave: false,
      eventMessage: null,
    };

    if (currentDay <= this.lastDay) {
      return result;
    }

    this.lastDay = currentDay;
    result.newDay = true;

    const currentSeason = this.season;
    if (currentSeason !== this.lastSeason) {
      this.lastSeason = currentSeason;
      this.state.season = currentSeason;
      result.newSeason = true;
      result.eventMessage = `${currentSeason} has arrived in Myrenthia`;
    }

    // Autonomous AI kingdom economy — the player NEVER builds or manages it!
    const tier = this.state.castleTier;
    const taxIncome = 14 + Math.floor(this.state.population * 0.35) + tier * 6;
    const upkeep = 4 + tier * 2;
    this.state.treasury += Math.max(6, taxIncome - upkeep);

    const foodConsumption = Math.max(4, Math.ceil(this.state.population / 6));
    const seasonalHarvest =
      currentSeason === 'Summer'
        ? 18
        : currentSeason === 'Autumn'
          ? 24
          : currentSeason === 'Spring'
            ? 14
            : 5;
    this.state.food = Math.max(0, this.state.food + seasonalHarvest + tier * 3 - foodConsumption);

    if (this.state.food > 85) {
      this.state.population += 1 + Math.floor(tier / 2);
    } else if (this.state.food < 20 && this.state.population > 16) {
      this.state.population -= 1;
    }

    // Mild passive AI repair during peaceful days
    if (!waveActive && this.state.gateHp < this.state.gateMaxHp) {
      this.state.gateHp = Math.min(this.state.gateMaxHp, this.state.gateHp + 4 + tier * 2);
    }

    // Autonomous castle expansion when kingdom prospers!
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
      this.state.gateHp = Math.min(nextSpec.maxGateHp, this.state.gateHp + 70);
      this.state.population += 12;
      result.tierExpanded = nextSpec.tier;
      result.eventMessage = `The realm expanded the castle to ${nextSpec.name} (Tier ${nextSpec.tier})`;
    }

    // Periodic wave trigger when peaceful
    if (!waveActive && currentDay >= this.nextWaveDay) {
      result.triggerWave = true;
    }

    this.state.lastPlayedAt = new Date().toISOString();
    saveMyrenthiaState(this.state);
    return result;
  }

  markWaveStarted(): number {
    this.state.waveNumber += 1;
    this.nextWaveDay = this.day + WAVE_INTERVAL_DAYS;
    this.save();
    return this.state.waveNumber;
  }

  recordEnemyKill(goldReward: number): void {
    this.state.gold += goldReward;
    this.state.totalKills += 1;
    this.state.treasury += Math.max(2, Math.floor(goldReward * 0.4));
  }

  recordWaveCleared(waveBonusGold: number, realmTreasuryBonus: number): void {
    this.state.wavesWon += 1;
    this.state.gold += waveBonusGold;
    this.state.treasury += realmTreasuryBonus;
    this.state.population += 4;
    this.nextWaveDay = this.day + WAVE_INTERVAL_DAYS;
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
    this.nextWaveDay = this.day + 2;
    this.save();
  }

  save(): void {
    this.state.lastPlayedAt = new Date().toISOString();
    saveMyrenthiaState(this.state);
  }
}
