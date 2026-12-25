/** Exact native dimensions shared by all 8 uploaded UI assets (WebP & PNG backups). */
export const EOC_ASSET_WIDTH = 1672;
export const EOC_ASSET_HEIGHT = 941;

/**
 * Lossless WebP versions (100% pixel-identical, AE=0 verified) with original PNG
 * backups preserved untouched in /public/assets/aistudio/.
 */
export const EOC_ASSETS = {
  loading: '/assets/aistudio/All_loading_screen_7b51bf01.webp',
  mainMenu: '/assets/aistudio/main_menu_4e6c3b2d.webp',
  selectMode: '/assets/aistudio/select_game_mode_677feccc.webp',
  createProfile: '/assets/aistudio/pemilihan_karakter_75bc58db.webp',
  lordSelection: '/assets/aistudio/lord_selection_c6fe76e4.webp',
  mapSelection: '/assets/aistudio/maps_selection_f03bf0ce.webp',
  skirmishSetup: '/assets/aistudio/skirmish_setup_3e925b73.webp',
  options: '/assets/aistudio/options_menu_ba95808b.webp',
} as const;

export type EocAssetKey = keyof typeof EOC_ASSETS;

/** Original PNG backup URLs used strictly as an automatic fallback if WebP decoding fails. */
export const EOC_ASSET_PNG_FALLBACKS: Record<string, string> = {
  [EOC_ASSETS.loading]: '/assets/aistudio/All_loading_screen_7b51bf01.png',
  [EOC_ASSETS.mainMenu]: '/assets/aistudio/main_menu_4e6c3b2d.png',
  [EOC_ASSETS.selectMode]: '/assets/aistudio/select_game_mode_677feccc.png',
  [EOC_ASSETS.createProfile]: '/assets/aistudio/pemilihan_karakter_75bc58db.png',
  [EOC_ASSETS.lordSelection]: '/assets/aistudio/lord_selection_c6fe76e4.png',
  [EOC_ASSETS.mapSelection]: '/assets/aistudio/maps_selection_f03bf0ce.png',
  [EOC_ASSETS.skirmishSetup]: '/assets/aistudio/skirmish_setup_3e925b73.png',
  [EOC_ASSETS.options]: '/assets/aistudio/options_menu_ba95808b.png',
};

type FetchPriorityHint = 'high' | 'low' | 'auto';

// Persistent in-memory cache keeping decoded HTMLImageElement instances warm
const decodedCache = new Map<string, string>(); // requestedUrl -> resolvedUrl (webp or fallback png)
const imageRefs = new Map<string, HTMLImageElement>();
const inFlight = new Map<string, Promise<string>>();
let lastShownResolvedUrl: string | null = null;

export function getCachedResolvedAssetUrl(url: string): string | null {
  return decodedCache.get(url) ?? null;
}

export function getLastShownAssetUrl(): string | null {
  return lastShownResolvedUrl;
}

export function markAssetShown(resolvedUrl: string): void {
  lastShownResolvedUrl = resolvedUrl;
}

function loadAndDecodeSingle(url: string, priority: FetchPriorityHint): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    try {
      (img as HTMLImageElement & {fetchPriority?: FetchPriorityHint}).fetchPriority = priority;
    } catch {
      // ignore unsupported fetchPriority property
    }
    img.src = url;

    const finalize = () => {
      imageRefs.set(url, img);
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => resolve())
          .catch(() => {
            // If decode rejects on an otherwise loaded image, still allow naturalWidth check
            if (img.naturalWidth > 0) resolve();
            else reject(new Error(`Failed to decode ${url}`));
          });
      } else {
        resolve();
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      finalize();
      return;
    }

    img.onload = finalize;
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
  });
}

/**
 * Downloads and asynchronously decodes a UI asset once, deduplicating concurrent
 * requests and falling back to the original PNG backup only if WebP fails.
 */
export function preloadAsset(
  url: string,
  priority: FetchPriorityHint = 'auto',
): Promise<string> {
  const cached = decodedCache.get(url);
  if (cached) return Promise.resolve(cached);

  const pending = inFlight.get(url);
  if (pending) return pending;

  const task = loadAndDecodeSingle(url, priority)
    .then(() => {
      decodedCache.set(url, url);
      inFlight.delete(url);
      return url;
    })
    .catch(async () => {
      const fallback = EOC_ASSET_PNG_FALLBACKS[url];
      if (!fallback) {
        inFlight.delete(url);
        return url;
      }
      try {
        await loadAndDecodeSingle(fallback, priority);
        decodedCache.set(url, fallback);
        inFlight.delete(url);
        return fallback;
      } catch {
        inFlight.delete(url);
        return fallback;
      }
    });

  inFlight.set(url, task);
  return task;
}

/** Returns the single next likely screen asset to prefetch speculatively in the background. */
export function getNextLikelyAsset(
  stage: string,
  wizardStep: string,
): string | null {
  if (stage === 'boot') return EOC_ASSETS.mainMenu;
  if (stage === 'menu') return EOC_ASSETS.selectMode;
  if (stage === 'wizard') {
    if (wizardStep === 'mode') return EOC_ASSETS.createProfile;
    if (wizardStep === 'profile') return EOC_ASSETS.lordSelection;
    if (wizardStep === 'kingdom') return EOC_ASSETS.mapSelection;
    if (wizardStep === 'map') return EOC_ASSETS.skirmishSetup;
  }
  return null;
}
