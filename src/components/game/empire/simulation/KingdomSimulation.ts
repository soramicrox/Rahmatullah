export type KingdomSeason = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export interface KingdomSnapshot {
  totalHours: number;
  population: number;
  treasury: number;
  food: number;
  castleTier: number;
  defense: number;
  season: KingdomSeason;
}

const STORAGE_KEY = 'empire-of-crowns-kingdom-v1';
const DAY_HOURS = 24;

const defaultState: KingdomSnapshot = {
  totalHours: 0,
  population: 84,
  treasury: 240,
  food: 410,
  castleTier: 1,
  defense: 54,
  season: 'Spring',
};

export class KingdomSimulation {
  private state: KingdomSnapshot;
  private lastSavedDay = 0;

  constructor() {
    this.state = this.readSavedState();
    this.lastSavedDay = this.day;
  }

  get day(): number {
    return Math.floor(this.state.totalHours / DAY_HOURS) + 1;
  }

  get month(): number {
    return (Math.floor((this.day - 1) / 30) % 12) + 1;
  }

  get year(): number {
    return Math.floor((this.day - 1) / 360) + 1;
  }

  get season(): KingdomSeason {
    const month = this.month;
    if (month <= 3) return 'Spring';
    if (month <= 6) return 'Summer';
    if (month <= 9) return 'Autumn';
    return 'Winter';
  }

  get snapshot(): KingdomSnapshot {
    return {...this.state, season: this.season};
  }

  /** One real second advances one in-game hour. Kingdom choices remain autonomous. */
  advance(realSeconds: number): KingdomSnapshot {
    this.state.totalHours += Math.max(0, realSeconds);
    const day = this.day;

    if (day !== this.lastSavedDay) {
      this.onNewDay(day);
      this.lastSavedDay = day;
      this.save();
    }
    return this.snapshot;
  }

  private onNewDay(day: number): void {
    this.state.season = this.season;
    // The kingdom's own production, upkeep, and growth continue without player input.
    this.state.treasury += 8 + this.state.castleTier * 2;
    this.state.food -= Math.max(3, Math.ceil(this.state.population / 32));
    if (day % 6 === 0) this.state.food += 45 + this.state.castleTier * 10;
    if (day % 12 === 0 && this.state.food > 80) this.state.population += 2;

    // Prosperity pays for a measured expansion. The player never chooses or places it.
    const expansionCost = 180 + this.state.castleTier * 180;
    if (this.state.treasury >= expansionCost && this.state.food > 100 && this.state.castleTier < 5) {
      this.state.treasury -= expansionCost;
      this.state.castleTier += 1;
      this.state.defense = Math.min(100, this.state.defense + 8);
    }

    if (this.state.food < 0) {
      this.state.food = 0;
      this.state.defense = Math.max(15, this.state.defense - 1);
    }
  }

  addDefenseReward(gold: number, defense: number): void {
    this.state.treasury += gold;
    this.state.defense = Math.min(100, this.state.defense + defense);
    this.save();
  }

  damageCastle(amount: number): void {
    this.state.defense = Math.max(0, this.state.defense - amount);
    this.save();
  }

  restoreDefense(amount: number): void {
    this.state.defense = Math.min(100, this.state.defense + amount);
    this.save();
  }

  spendTreasury(amount: number): boolean {
    if (this.state.treasury < amount) return false;
    this.state.treasury -= amount;
    this.save();
    return true;
  }

  private readSavedState(): KingdomSnapshot {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {...defaultState};
      const value = JSON.parse(raw) as Partial<KingdomSnapshot>;
      return {...defaultState, ...value};
    } catch {
      return {...defaultState};
    }
  }

  private save(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // The session still works when browser storage is unavailable.
    }
  }
}
