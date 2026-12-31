export type MyrenthiaScreen =
  | 'boot_loading'
  | 'main_menu'
  | 'world_loading'
  | 'world_ready';

export type MyrenthiaLaunchMode = 'new' | 'load';

export interface LoadProgress {
  /** Normalized 0..100 overall weighted completion */
  percent: number;
  /** Number of completed pipeline steps/assets */
  completed: number;
  /** Total pipeline steps/assets */
  total: number;
  /** Human-readable description of the active task */
  label: string;
  /** True when the final step finished without error */
  done: boolean;
}

export interface MyrenthiaSaveData {
  version: number;
  day: number;
  season: 'Spring' | 'Summer' | 'Autumn' | 'Winter';
  startedAt: string;
  lastPlayedAt: string;
}

export interface MenuAssets {
  bootBgUrl: string;
  menuBgUrl: string;
  fogCanvas: HTMLCanvasElement;
  glowCanvas: HTMLCanvasElement;
  saveData: MyrenthiaSaveData | null;
}

export interface WorldTextureCache {
  stoneGrain: HTMLCanvasElement;
  fogVeil: HTMLCanvasElement;
  soilNoise: HTMLCanvasElement;
}

export interface WorldAssets {
  mode: MyrenthiaLaunchMode;
  worldBgUrl: string;
  textures: WorldTextureCache;
  audioReady: boolean;
  saveData: MyrenthiaSaveData;
  loadedAssetCount: number;
}
