/** Exact native dimensions shared by all 8 uploaded UI assets (WebP & PNG backups). */
export const EOC_ASSET_WIDTH = 1672;
export const EOC_ASSET_HEIGHT = 941;

/**
 * Sharp optimized lossy WebP UI assets (native 1672x941, method=6, q88,
 * ~353–531 KB each, ~3.24 MB total vs 23.22 MB raw PNGs) with baked-in default
 * button/card/banner glows cleanly removed on the 5 interactive selection screens.
 * Original PNG backups remain untouched in /public/assets/aistudio/.
 */
export const EOC_ASSETS = {
  loading: '/assets/aistudio/loading_bg_custom.webp',
  mainMenu: '/assets/aistudio/main_menu_custom.webp',
  selectMode: '/assets/aistudio/select_mode/polosan.webp',
  createProfile: '/assets/aistudio/profile/background_polos.jpg',
  lordSelection: '/assets/aistudio/lord_selection_bg_clean.webp',
  mapSelection: '/assets/aistudio/maps_selection_bg_clean.webp',
  skirmishSetup: '/assets/aistudio/skirmish_setup_bg_clean.webp',
  options: '/assets/aistudio/options/polos.webp',
  logoMenu: '/assets/aistudio/logo_semua_menu.png',
  menuBtnNewGame: '/assets/aistudio/menu_btns/newgame.png',
  menuBtnLoad: '/assets/aistudio/menu_btns/load.png',
  menuBtnOption: '/assets/aistudio/menu_btns/options.png',
  menuBtnCredit: '/assets/aistudio/menu_btns/credits.png',
  menuBtnExit: '/assets/aistudio/menu_btns/exit.png',
  selectModeTitle: '/assets/aistudio/select_mode/select_mode.png',
  selectModeCrusader: '/assets/aistudio/select_mode/crusader.png',
  selectModeTrail: '/assets/aistudio/select_mode/ekstrem.png',
  selectModeCastle: '/assets/aistudio/select_mode/castle.png',
  selectModeBack: '/assets/aistudio/select_mode/back.png',
  profilePanel: '/assets/aistudio/profile/tabel_besar_belakang.png',
  profileRibbon: '/assets/aistudio/profile/tabel_teks.png',
  profileActionBtn: '/assets/aistudio/profile/tabel_back-or-create.png',
  profileBanner1: '/assets/aistudio/profile/banner1.png',
  profileBanner2: '/assets/aistudio/profile/banner2.png',
  profileBanner3: '/assets/aistudio/profile/banner3.png',
  profileBanner4: '/assets/aistudio/profile/banner4.png',
  profileBanner5: '/assets/aistudio/profile/banner5.png',
  profileBanner6: '/assets/aistudio/profile/banner6.png',
  profileBanner7: '/assets/aistudio/profile/banner7.png',
  profileBanner8: '/assets/aistudio/profile/banner8.png',
  profileBanner9: '/assets/aistudio/profile/banner9.png',
  profileBanner10: '/assets/aistudio/profile/banner10.png',
  profileBanner11: '/assets/aistudio/profile/banner11.png',
  profileBanner12: '/assets/aistudio/profile/banner12.png',
  loadBg: '/assets/aistudio/load/polos.webp',
  loadTitle: '/assets/aistudio/load/load.png',
  loadPanel: '/assets/aistudio/load/tabel.png',
  loadBack: '/assets/aistudio/load/back.png',
  optionsTitle: '/assets/aistudio/options/tabel_options.png',
  optionsPanel: '/assets/aistudio/options/tabel_besar.png',
  optionsBack: '/assets/aistudio/options/back.png',
  optionsApply: '/assets/aistudio/options/apply.png',
} as const;

export type EocAssetKey = keyof typeof EOC_ASSETS;

/**
 * All 7 menu UI images preloaded & decoded during Stage 1 ONLY
 * (after the initial Loading Screen image is displayed).
 * Excludes all gameplay assets (engine, atlas, terrain, units, buildings).
 */
export const EOC_MENU_UI_ASSETS: ReadonlyArray<{key: Exclude<EocAssetKey, 'loading'>; url: string; label: string}> = [
  {key: 'mainMenu', url: EOC_ASSETS.mainMenu, label: 'Main Menu'},
  {key: 'selectMode', url: EOC_ASSETS.selectMode, label: 'Game Mode Selection'},
  {key: 'createProfile', url: EOC_ASSETS.createProfile, label: 'Character Selection'},
  {key: 'lordSelection', url: EOC_ASSETS.lordSelection, label: 'Lord Selection'},
  {key: 'mapSelection', url: EOC_ASSETS.mapSelection, label: 'Map Selection'},
  {key: 'skirmishSetup', url: EOC_ASSETS.skirmishSetup, label: 'Skirmish Setup'},
  {key: 'options', url: EOC_ASSETS.options, label: 'Options'},
  {key: 'logoMenu', url: EOC_ASSETS.logoMenu, label: 'Empire Logo'},
  {key: 'menuBtnNewGame', url: EOC_ASSETS.menuBtnNewGame, label: 'New Game Button'},
  {key: 'menuBtnLoad', url: EOC_ASSETS.menuBtnLoad, label: 'Load Game Button'},
  {key: 'menuBtnOption', url: EOC_ASSETS.menuBtnOption, label: 'Options Button'},
  {key: 'menuBtnCredit', url: EOC_ASSETS.menuBtnCredit, label: 'Credits Button'},
  {key: 'menuBtnExit', url: EOC_ASSETS.menuBtnExit, label: 'Exit Button'},
  {key: 'selectModeTitle', url: EOC_ASSETS.selectModeTitle, label: 'Select Mode Header'},
  {key: 'selectModeCrusader', url: EOC_ASSETS.selectModeCrusader, label: 'Crusader Button'},
  {key: 'selectModeTrail', url: EOC_ASSETS.selectModeTrail, label: 'Extreme Trail Button'},
  {key: 'selectModeCastle', url: EOC_ASSETS.selectModeCastle, label: 'Castle Builder Button'},
  {key: 'selectModeBack', url: EOC_ASSETS.selectModeBack, label: 'Back Button'},
  {key: 'profilePanel', url: EOC_ASSETS.profilePanel, label: 'Profile Panel'},
  {key: 'profileRibbon', url: EOC_ASSETS.profileRibbon, label: 'Profile Ribbon'},
  {key: 'profileActionBtn', url: EOC_ASSETS.profileActionBtn, label: 'Profile Buttons'},
  {key: 'profileBanner1', url: EOC_ASSETS.profileBanner1, label: 'Banner 1'},
  {key: 'profileBanner2', url: EOC_ASSETS.profileBanner2, label: 'Banner 2'},
  {key: 'profileBanner3', url: EOC_ASSETS.profileBanner3, label: 'Banner 3'},
  {key: 'profileBanner4', url: EOC_ASSETS.profileBanner4, label: 'Banner 4'},
  {key: 'profileBanner5', url: EOC_ASSETS.profileBanner5, label: 'Banner 5'},
  {key: 'profileBanner6', url: EOC_ASSETS.profileBanner6, label: 'Banner 6'},
  {key: 'profileBanner7', url: EOC_ASSETS.profileBanner7, label: 'Banner 7'},
  {key: 'profileBanner8', url: EOC_ASSETS.profileBanner8, label: 'Banner 8'},
  {key: 'profileBanner9', url: EOC_ASSETS.profileBanner9, label: 'Banner 9'},
  {key: 'profileBanner10', url: EOC_ASSETS.profileBanner10, label: 'Banner 10'},
  {key: 'profileBanner11', url: EOC_ASSETS.profileBanner11, label: 'Banner 11'},
  {key: 'profileBanner12', url: EOC_ASSETS.profileBanner12, label: 'Banner 12'},
  {key: 'loadBg', url: EOC_ASSETS.loadBg, label: 'Load Game Background'},
  {key: 'loadTitle', url: EOC_ASSETS.loadTitle, label: 'Load Game Header'},
  {key: 'loadPanel', url: EOC_ASSETS.loadPanel, label: 'Load Game Panel'},
  {key: 'loadBack', url: EOC_ASSETS.loadBack, label: 'Load Game Back Button'},
  {key: 'optionsTitle', url: EOC_ASSETS.optionsTitle, label: 'Options Header'},
  {key: 'optionsPanel', url: EOC_ASSETS.optionsPanel, label: 'Options Panel'},
  {key: 'optionsBack', url: EOC_ASSETS.optionsBack, label: 'Options Back Button'},
  {key: 'optionsApply', url: EOC_ASSETS.optionsApply, label: 'Options Apply Button'},
];

/** Original PNG backup URLs used strictly as an automatic fallback if WebP fails. */
export const EOC_ASSET_PNG_FALLBACKS: Record<string, string> = {
  [EOC_ASSETS.loading]: '/assets/aistudio/All_loading_screen_7b51bf01.png',
  [EOC_ASSETS.mainMenu]: '/assets/aistudio/main_menu_4e6c3b2d.png',
  [EOC_ASSETS.selectMode]: '/assets/aistudio/select_game_mode_clean.webp',
  [EOC_ASSETS.createProfile]: '/assets/aistudio/pemilihan_karakter_75bc58db.png',
  [EOC_ASSETS.lordSelection]: '/assets/aistudio/lord_selection_c6fe76e4.png',
  [EOC_ASSETS.mapSelection]: '/assets/aistudio/maps_selection_f03bf0ce.png',
  [EOC_ASSETS.skirmishSetup]: '/assets/aistudio/skirmish_setup_3e925b73.png',
  [EOC_ASSETS.options]: '/assets/aistudio/options_menu_ba95808b.png',
};

export type FetchPriorityHint = 'high' | 'low' | 'auto';

const LOAD_TIMEOUT_MS = 12_000;
const MAX_ATTEMPTS_PER_URL = 2;

// Persistent in-memory cache keeping decoded HTMLImageElement bitmaps pinned in RAM
const decodedCache = new Map<string, string>(); // requestedUrl -> resolvedUrl (webp or fallback png)
const imageRefs = new Map<string, HTMLImageElement>(); // resolvedUrl -> decoded HTMLImageElement
const inFlight = new Map<string, Promise<string>>();
let lastShownResolvedUrl: string | null = null;

export function getCachedResolvedAssetUrl(url: string): string | null {
  return decodedCache.get(url) ?? null;
}

export function isAssetDecoded(url: string): boolean {
  return decodedCache.has(url);
}

export function getDecodedAssetCount(): number {
  return decodedCache.size;
}

export function getLastShownAssetUrl(): string | null {
  return lastShownResolvedUrl;
}

export function markAssetShown(resolvedUrl: string): void {
  lastShownResolvedUrl = resolvedUrl;
}

function loadAndDecodeOnce(url: string, priority: FetchPriorityHint): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    try {
      (img as HTMLImageElement & {fetchPriority?: FetchPriorityHint}).fetchPriority = priority;
    } catch {
      // ignore unsupported fetchPriority property
    }

    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      img.onload = null;
      img.onerror = null;
      reject(new Error(`Timed out loading ${url}`));
    }, LOAD_TIMEOUT_MS);

    const succeed = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(img);
    };

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      reject(err instanceof Error ? err : new Error(`Failed to load ${url}`));
    };

    const finalize = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(succeed)
          .catch(() => {
            if (img.naturalWidth > 0) succeed();
            else fail(new Error(`Failed to decode ${url}`));
          });
      } else if (img.naturalWidth > 0) {
        succeed();
      } else {
        fail(new Error(`Image loaded with zero dimensions: ${url}`));
      }
    };

    img.onload = finalize;
    img.onerror = () => fail(new Error(`Network error loading ${url}`));
    img.src = url;

    if (img.complete && img.naturalWidth > 0) {
      finalize();
    }
  });
}

async function loadWithRetries(url: string, priority: FetchPriorityHint): Promise<HTMLImageElement> {
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_URL; attempt++) {
    try {
      return await loadAndDecodeOnce(url, priority);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(`Failed to load ${url}`);
      if (attempt < MAX_ATTEMPTS_PER_URL) {
        await new Promise<void>((r) => window.setTimeout(r, 350 * attempt));
      }
    }
  }
  throw lastError ?? new Error(`Failed to load ${url}`);
}

/**
 * Strictly downloads, retries, and asynchronously decodes a UI asset once,
 * deduplicating concurrent requests and falling back to the original PNG backup
 * only if the optimized WebP fails. Rejects if both WebP and PNG backup fail.
 */
export function preloadAssetStrict(
  url: string,
  priority: FetchPriorityHint = 'auto',
): Promise<string> {
  const cached = decodedCache.get(url);
  if (cached) return Promise.resolve(cached);

  const pending = inFlight.get(url);
  if (pending) return pending;

  const task = loadWithRetries(url, priority)
    .then((img) => {
      imageRefs.set(url, img);
      decodedCache.set(url, url);
      inFlight.delete(url);
      return url;
    })
    .catch(async (webpErr) => {
      const fallback = EOC_ASSET_PNG_FALLBACKS[url];
      if (!fallback) {
        inFlight.delete(url);
        throw webpErr;
      }
      try {
        const img = await loadWithRetries(fallback, priority);
        imageRefs.set(fallback, img);
        decodedCache.set(url, fallback);
        inFlight.delete(url);
        return fallback;
      } catch {
        inFlight.delete(url);
        throw webpErr;
      }
    });

  inFlight.set(url, task);
  return task;
}

/**
 * Non-throwing preload wrapper for UI components. Returns resolved URL on success
 * or falls back to the original PNG URL on failure without blocking forever.
 */
export function preloadAsset(
  url: string,
  priority: FetchPriorityHint = 'auto',
): Promise<string> {
  return preloadAssetStrict(url, priority).catch(
    () => EOC_ASSET_PNG_FALLBACKS[url] ?? url,
  );
}

export interface StageOnePreloadResult {
  loaded: number;
  total: number;
  failed: Array<{key: string; label: string; url: string}>;
}

/**
 * Stage 1 preload: downloads and decodes ALL 7 menu UI images (excluding gameplay
 * assets) while reporting accurate per-asset progress. Never triggers duplicate
 * requests for images already cached in memory.
 */
export async function preloadStageOneMenuAssets(
  onProgress: (info: {loaded: number; total: number; lastLabel: string}) => void,
): Promise<StageOnePreloadResult> {
  const total = EOC_MENU_UI_ASSETS.length;
  let loaded = 0;
  const failed: Array<{key: string; label: string; url: string}> = [];

  const tasks = EOC_MENU_UI_ASSETS.map(async (item, index) => {
    const priority: FetchPriorityHint = index === 0 ? 'high' : 'auto';
    try {
      await preloadAssetStrict(item.url, priority);
      loaded += 1;
      onProgress({loaded, total, lastLabel: item.label});
    } catch {
      failed.push({key: item.key, label: item.label, url: item.url});
      onProgress({loaded, total, lastLabel: `Failed: ${item.label}`});
    }
  });

  await Promise.all(tasks);
  return {loaded, total, failed};
}
