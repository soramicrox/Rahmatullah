import type {MapId} from './isoData';
import {EXTRACTED_MAP_PREVIEW_URLS, EXTRACTED_MAP_URLS} from './extractedAssets';

export type MapSceneStyle =
  | 'oasis_fortress'
  | 'desert_stronghold'
  | 'mountain_pass'
  | 'river_valley'
  | 'great_desert'
  | 'coastal_haven'
  | 'fortress_keep'
  | 'green_plains'
  | 'arabian_city'
  | 'salt_citadel';

export interface ShowcaseMapEntry {
  index: number; // 0..9
  style: MapSceneStyle;
  name: string;
  description: string;
  engineMapId: MapId;
  defaultSize: 'Small' | 'Medium' | 'Large' | 'Huge';
}

export const SHOWCASE_MAPS: readonly ShowcaseMapEntry[] = [
  // Page 1 (3×3 grid — exact names from original maps_selection artwork)
  {
    index: 0,
    style: 'oasis_fortress',
    name: 'Oasis Fortress',
    description: 'A fertile oasis in the middle of the desert. Control the water, and you will control the land.',
    engineMapId: 'twin_oasis',
    defaultSize: 'Large',
  },
  {
    index: 1,
    style: 'desert_stronghold',
    name: 'Desert Stronghold',
    description: 'Sun-baked dunes surrounding a fortified central citadel rich in stone and trade routes.',
    engineMapId: 'desert_stronghold',
    defaultSize: 'Large',
  },
  {
    index: 2,
    style: 'mountain_pass',
    name: 'Mountain Pass',
    description: 'Rugged highland cliffs funneling armies through narrow iron-rich desert ravines.',
    engineMapId: 'mountain_pass',
    defaultSize: 'Medium',
  },
  {
    index: 3,
    style: 'river_valley',
    name: 'River Valley',
    description: 'A winding river valley nourishing orchards and wheat fields between opposing keeps.',
    engineMapId: 'river_valley',
    defaultSize: 'Large',
  },
  {
    index: 4,
    style: 'great_desert',
    name: 'The Great Desert',
    description: 'Endless golden sands dotted with sparse palms and fiercely contested outpost wells.',
    engineMapId: 'great_desert',
    defaultSize: 'Huge',
  },
  {
    index: 5,
    style: 'coastal_haven',
    name: 'Coastal Haven',
    description: 'Azure shoreline fortresses overlooking crescent bays, harbors, and sandy headlands.',
    engineMapId: 'twin_oasis',
    defaultSize: 'Medium',
  },
  {
    index: 6,
    style: 'fortress_keep',
    name: 'Fortress Keep',
    description: 'A commanding plateau bastion draped in royal banners overlooking twin approach bridges.',
    engineMapId: 'canyon_fortress',
    defaultSize: 'Large',
  },
  {
    index: 7,
    style: 'green_plains',
    name: 'Green Plains',
    description: 'Rare verdant meadows fed by underground springs, ideal for rapid boom economies.',
    engineMapId: 'green_plains',
    defaultSize: 'Medium',
  },
  {
    index: 8,
    style: 'arabian_city',
    name: 'The Arabian City',
    description: 'Dense golden-domed districts, stone walls, and sprawling desert bazaars under blue skies.',
    engineMapId: 'valley_of_kings',
    defaultSize: 'Large',
  },
  // Page 2 (completes 1 / 10 in Skirmish Setup)
  {
    index: 9,
    style: 'salt_citadel',
    name: 'Great Salt Basin',
    description: 'Shimmering crystalline flats across a massive 80×80 arena built for multi-lord sieges.',
    engineMapId: 'salt_basin',
    defaultSize: 'Huge',
  },
] as const;

export function getShowcaseMapByIndex(idx: number): ShowcaseMapEntry {
  const safe = ((idx % SHOWCASE_MAPS.length) + SHOWCASE_MAPS.length) % SHOWCASE_MAPS.length;
  return SHOWCASE_MAPS[safe];
}

export function getShowcaseMapByStyle(style: MapSceneStyle): ShowcaseMapEntry {
  return SHOWCASE_MAPS.find((m) => m.style === style) ?? SHOWCASE_MAPS[0];
}

/**
 * Displays authentic painted battlefield artwork. Compact thumbnails use the
 * extracted UI cards; large preview panels pass `highRes` to render the crisp
 * 960×540 landscape preview with zero label cropping and zero CSS upscaling blur.
 */
export function MapSceneThumbnail({
  style,
  className = 'h-20 w-full',
  flickerKey,
  highRes = false,
}: {
  style: MapSceneStyle;
  className?: string;
  flickerKey?: string | number;
  highRes?: boolean;
}) {
  const src = highRes ? EXTRACTED_MAP_PREVIEW_URLS[style] : EXTRACTED_MAP_URLS[style];
  const entry = getShowcaseMapByStyle(style);
  // Only compact map_01..map_09 thumbnails have baked-in bottom text plaques; HD previews are pure artwork
  const needsLabelCrop = !highRes && style !== 'salt_citadel';

  return (
    <div
      key={flickerKey ?? `${style}-${highRes ? 'hd' : 'thumb'}`}
      className={`relative overflow-hidden bg-[#1B130B] ${flickerKey !== undefined ? 'sh-minimap-flicker' : ''} ${className}`}
    >
      <img
        src={src}
        alt={entry.name}
        draggable={false}
        loading={highRes ? 'eager' : 'lazy'}
        decoding="async"
        className={`block h-full w-full select-none object-cover ${
          needsLabelCrop ? 'origin-top scale-[1.28] object-top' : 'object-center'
        }`}
      />
    </div>
  );
}
