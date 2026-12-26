import type {AiLordId} from './isoData';
import type {BannerSymbolId, KingdomCardId} from './MedievalUI';
import type {MapSceneStyle} from './MapSceneThumbnail';

export type ExtractedAssetCategory =
  | 'emblems'
  | 'banners'
  | 'characters'
  | 'icons'
  | 'decorations'
  | 'maps';

export const EXTRACTED_BANNER_URLS: Record<BannerSymbolId | 'camel' | 'scales', string> = {
  crown: '/assets/extracted/banners/banner_01_crown_navy.webp',
  lion: '/assets/extracted/banners/banner_02_lion_crimson.webp',
  fleur: '/assets/extracted/banners/banner_03_fleur_navy.webp',
  crescent: '/assets/extracted/banners/banner_04_crescent_green.webp',
  eagle: '/assets/extracted/banners/banner_05_eagle_gold.webp',
  maltese: '/assets/extracted/banners/banner_06_maltese_purple.webp',
  templar: '/assets/extracted/banners/banner_07_cross_white.webp',
  stag: '/assets/extracted/banners/banner_08_stag_green.webp',
  dragon: '/assets/extracted/banners/banner_09_dragon_crimson.webp',
  tower: '/assets/extracted/banners/banner_10_tower_blue.webp',
  skull: '/assets/extracted/banners/banner_11_skull_black.webp',
  tree: '/assets/extracted/banners/banner_12_tree_green.webp',
  // Kingdom banner emblems for camel & scales
  camel: '/assets/extracted/emblems/emblem_04_desert_khan.webp',
  scales: '/assets/extracted/emblems/emblem_05_merchant.webp',
};

export const EXTRACTED_BANNER_LARGE_ROYAL = '/assets/extracted/banners/preview_banner_royal_crown.webp';
export const EXTRACTED_PREVIEW_BANNER_ROYAL = '/assets/extracted/banners/preview_banner_royal_crown.webp';
export const EXTRACTED_PREVIEW_BANNER_BLANK = '/assets/extracted/banners/preview_banner_blank.webp';

/**
 * 12 isolated transparent heraldic emblem WebPs (lossless) used to compose
 * razor-sharp live Create Profile preview banners on any cloth color.
 */
export const EXTRACTED_BANNER_EMBLEM_URLS: Record<BannerSymbolId, string> = {
  crown: '/assets/extracted/emblems/banner_emblem_crown.webp',
  lion: '/assets/extracted/emblems/banner_emblem_lion.webp',
  fleur: '/assets/extracted/emblems/banner_emblem_fleur.webp',
  crescent: '/assets/extracted/emblems/banner_emblem_crescent.webp',
  eagle: '/assets/extracted/emblems/banner_emblem_eagle.webp',
  maltese: '/assets/extracted/emblems/banner_emblem_maltese.webp',
  templar: '/assets/extracted/emblems/banner_emblem_templar.webp',
  stag: '/assets/extracted/emblems/banner_emblem_stag.webp',
  dragon: '/assets/extracted/emblems/banner_emblem_dragon.webp',
  tower: '/assets/extracted/emblems/banner_emblem_tower.webp',
  skull: '/assets/extracted/emblems/banner_emblem_skull.webp',
  tree: '/assets/extracted/emblems/banner_emblem_tree.webp',
};

export const EXTRACTED_KINGDOM_EMBLEM_URLS: Record<KingdomCardId, string> = {
  royal_empire: '/assets/extracted/emblems/emblem_01_royal_empire.webp',
  holy_order: '/assets/extracted/emblems/emblem_02_holy_order.webp',
  sultanate: '/assets/extracted/emblems/emblem_03_sultanate.webp',
  desert_khanate: '/assets/extracted/emblems/emblem_04_desert_khan.webp',
  merchant_guild: '/assets/extracted/emblems/emblem_05_merchant.webp',
};

export const EXTRACTED_SHIELD_URLS = {
  crown: '/assets/extracted/emblems/shield_01_crown_blue.webp',
  camel: '/assets/extracted/emblems/shield_02_camel_crimson.webp',
  crescent: '/assets/extracted/emblems/shield_03_crescent_grn.webp',
  scales: '/assets/extracted/emblems/shield_04_scales_purple.webp',
  empty: '/assets/extracted/emblems/shield_05_empty_slot.webp',
} as const;

export const EXTRACTED_KINGDOM_PORTRAIT_URLS: Record<KingdomCardId, string> = {
  royal_empire: '/assets/extracted/characters/char_01_royal_king.webp',
  holy_order: '/assets/extracted/characters/char_02_holy_crusader.webp',
  sultanate: '/assets/extracted/characters/char_03_sultan_emir.webp',
  desert_khanate: '/assets/extracted/characters/char_04_desert_khan.webp',
  merchant_guild: '/assets/extracted/characters/char_05_merchant_lord.webp',
};

/**
 * Maps each playable/AI Lord ID to its closest extracted original portrait artwork.
 * Full portraits come from Lord Selection; compact avatars come from Skirmish Setup.
 */
export const EXTRACTED_LORD_AVATAR_URLS: Record<AiLordId | 'player', string> = {
  player: '/assets/extracted/characters/avatar_01_king.webp',
  dread_caldrin: '/assets/extracted/lords16/dread_caldrin.png',
  warden_holt: '/assets/extracted/lords16/warden_holt.png',
  the_jackal: '/assets/extracted/lords16/the_jackal.png',
  sheik_darin: '/assets/extracted/lords16/sheik_darin.png',
  abbot_orren: '/assets/extracted/lords16/abbot_orren.png',
  emir_tariq: '/assets/extracted/lords16/emir_tariq.png',
  matron_sera: '/assets/extracted/lords16/matron_sera.png',
  lord_vane: '/assets/extracted/lords16/lord_vane.png',
  general_korr: '/assets/extracted/lords16/general_korr.png',
  brother_cain: '/assets/extracted/lords16/brother_cain.png',
  duke_merek: '/assets/extracted/lords16/duke_merek.png',
  kaelen_mason: '/assets/extracted/lords16/kaelen_mason.png',
  lady_valeria: '/assets/extracted/lords16/lady_valeria.png',
  grand_vizier: '/assets/extracted/lords16/grand_vizier.png',
  baron_vess: '/assets/extracted/lords16/baron_vess.png',
  malakor: '/assets/extracted/lords16/malakor.png',
};

export const EXTRACTED_LORD_PORTRAIT_URLS: Record<AiLordId | 'player', string> = {
  player: '/assets/extracted/characters/char_01_royal_king.webp',
  dread_caldrin: '/assets/extracted/lords16/dread_caldrin.png',
  warden_holt: '/assets/extracted/lords16/warden_holt.png',
  the_jackal: '/assets/extracted/lords16/the_jackal.png',
  sheik_darin: '/assets/extracted/lords16/sheik_darin.png',
  abbot_orren: '/assets/extracted/lords16/abbot_orren.png',
  emir_tariq: '/assets/extracted/lords16/emir_tariq.png',
  matron_sera: '/assets/extracted/lords16/matron_sera.png',
  lord_vane: '/assets/extracted/lords16/lord_vane.png',
  general_korr: '/assets/extracted/lords16/general_korr.png',
  brother_cain: '/assets/extracted/lords16/brother_cain.png',
  duke_merek: '/assets/extracted/lords16/duke_merek.png',
  kaelen_mason: '/assets/extracted/lords16/kaelen_mason.png',
  lady_valeria: '/assets/extracted/lords16/lady_valeria.png',
  grand_vizier: '/assets/extracted/lords16/grand_vizier.png',
  baron_vess: '/assets/extracted/lords16/baron_vess.png',
  malakor: '/assets/extracted/lords16/malakor.png',
};

export const EXTRACTED_MAP_URLS: Record<MapSceneStyle, string> = {
  oasis_fortress: '/assets/extracted/maps/map_01_oasis_fortress.webp',
  desert_stronghold: '/assets/extracted/maps/map_02_desert_stronghold.webp',
  mountain_pass: '/assets/extracted/maps/map_03_mountain_pass.webp',
  river_valley: '/assets/extracted/maps/map_04_river_valley.webp',
  great_desert: '/assets/extracted/maps/map_05_great_desert.webp',
  coastal_haven: '/assets/extracted/maps/map_06_coastal_haven.webp',
  fortress_keep: '/assets/extracted/maps/map_07_fortress_keep.webp',
  green_plains: '/assets/extracted/maps/map_08_green_plains.webp',
  arabian_city: '/assets/extracted/maps/map_09_arabian_city.webp',
  salt_citadel: '/assets/extracted/maps/map_topdown_oasis_preview.webp',
};

/**
 * Razor-sharp 960×540 (16:9) painterly landscape previews for large preview panels
 * on Map Selection and Skirmish Setup — zero text plaques and zero upscaling blur.
 */
export const EXTRACTED_MAP_PREVIEW_URLS: Record<MapSceneStyle, string> = {
  oasis_fortress: '/assets/extracted/maps/preview_oasis_fortress.webp',
  desert_stronghold: '/assets/extracted/maps/preview_desert_stronghold.webp',
  mountain_pass: '/assets/extracted/maps/preview_mountain_pass.webp',
  river_valley: '/assets/extracted/maps/preview_river_valley.webp',
  great_desert: '/assets/extracted/maps/preview_great_desert.webp',
  coastal_haven: '/assets/extracted/maps/preview_coastal_haven.webp',
  fortress_keep: '/assets/extracted/maps/preview_fortress_keep.webp',
  green_plains: '/assets/extracted/maps/preview_green_plains.webp',
  arabian_city: '/assets/extracted/maps/preview_arabian_city.webp',
  salt_citadel: '/assets/extracted/maps/preview_salt_citadel.webp',
};

export const EXTRACTED_MAP_EXTRAS = {
  largeOasis: '/assets/extracted/maps/map_large_oasis_fortress.webp',
  topDownOasis: '/assets/extracted/maps/map_topdown_oasis_preview.webp',
  royalFlagScene: '/assets/extracted/maps/scene_royal_empire_flag.webp',
} as const;

export const EXTRACTED_ICONS = {
  mmNewSwords: '/assets/extracted/icons/icon_mm_swords_new.webp',
  mmLoadFolder: '/assets/extracted/icons/icon_mm_folder_load.webp',
  mmOptionsGear: '/assets/extracted/icons/icon_mm_gear_options.webp',
  mmCreditsScroll: '/assets/extracted/icons/icon_mm_scroll_cred.webp',
  mmExitGate: '/assets/extracted/icons/icon_mm_gate_exit.webp',
  modeSkirmishSwords: '/assets/extracted/icons/icon_mode_skirmish_swords.webp',
  modeTrailLaurel: '/assets/extracted/icons/icon_mode_trail_laurel.webp',
  modeBuilderTower: '/assets/extracted/icons/icon_mode_builder_tower.webp',
  optGraphics: '/assets/extracted/icons/icon_opt_graphics.webp',
  optBrightness: '/assets/extracted/icons/icon_opt_brightness.webp',
  optMasterVol: '/assets/extracted/icons/icon_opt_master_vol.webp',
  optMusicNote: '/assets/extracted/icons/icon_opt_music_note.webp',
  optSfxVol: '/assets/extracted/icons/icon_opt_sfx_vol.webp',
  optCheckOn: '/assets/extracted/icons/icon_opt_check_on.webp',
  optCheckOff: '/assets/extracted/icons/icon_opt_check_off.webp',
  optSliderKnob: '/assets/extracted/icons/icon_opt_slider_knob.webp',
  featCrown: '/assets/extracted/icons/icon_feat_crown.webp',
  featSwords: '/assets/extracted/icons/icon_feat_swords.webp',
  featTemple: '/assets/extracted/icons/icon_feat_temple.webp',
  btnDiceRandom: '/assets/extracted/icons/icon_btn_dice_random.webp',
  btnArrowBack: '/assets/extracted/icons/icon_btn_arrow_back.webp',
  btnCheckApply: '/assets/extracted/icons/icon_btn_check_apply.webp',
  btnSwordsCrimson: '/assets/extracted/icons/icon_btn_swords_crimson.webp',
} as const;

export const EXTRACTED_DECORATIONS = {
  cornerTl: '/assets/extracted/decorations/deco_corner_gold_tl.webp',
  cornerTr: '/assets/extracted/decorations/deco_corner_gold_tr.webp',
  cornerBl: '/assets/extracted/decorations/deco_corner_gold_bl.webp',
  cornerBr: '/assets/extracted/decorations/deco_corner_gold_br.webp',
  progressFrame: '/assets/extracted/decorations/deco_progress_bar_frame.webp',
  dividerDiamond: '/assets/extracted/decorations/deco_divider_diamond_bar.webp',
  parchmentCornerTl: '/assets/extracted/decorations/deco_parchment_corner_tl.webp',
  headerPlaque: '/assets/extracted/decorations/deco_header_plaque.webp',
  navArrowLeft: '/assets/extracted/decorations/deco_nav_arrow_left.webp',
  navArrowRight: '/assets/extracted/decorations/deco_nav_arrow_right.webp',
  pageArrowUp: '/assets/extracted/decorations/deco_page_arrow_up.webp',
  pageArrowDown: '/assets/extracted/decorations/deco_page_arrow_down.webp',
  radioSelected: '/assets/extracted/decorations/deco_radio_selected.webp',
  radioUnselected: '/assets/extracted/decorations/deco_radio_unselected.webp',
  titleLogo: '/assets/extracted/decorations/deco_title_logo_full.webp',
} as const;

/**
 * Resolves the closest matching extracted heraldic shield artwork for compact player badges.
 * Falls back cleanly to the matching extracted banner if a custom symbol has no dedicated shield.
 */
export function getExtractedShieldUrl(
  symbol: BannerSymbolId | 'camel' | 'scales',
  disabled = false,
): string {
  if (disabled) return EXTRACTED_SHIELD_URLS.empty;
  if (symbol === 'crown') return EXTRACTED_SHIELD_URLS.crown;
  if (symbol === 'camel') return EXTRACTED_SHIELD_URLS.camel;
  if (symbol === 'crescent') return EXTRACTED_SHIELD_URLS.crescent;
  if (symbol === 'scales') return EXTRACTED_SHIELD_URLS.scales;
  return EXTRACTED_BANNER_URLS[symbol] ?? EXTRACTED_SHIELD_URLS.crown;
}

/**
 * Computes a tasteful CSS hue/saturation tint ONLY when the user picks a custom color
 * different from the asset's original painted color, keeping the original fabric texture
 * and gold emblem intact.
 */
export function getBannerTintFilter(
  symbol: BannerSymbolId | 'camel' | 'scales',
  colorHex: string,
  defaultColor?: string,
): string | undefined {
  if (!defaultColor) return undefined;
  const target = colorHex.trim().toLowerCase();
  const base = defaultColor.trim().toLowerCase();
  if (target === base) return undefined;

  const hueMap: Record<string, number> = {
    '#1e3a70': 0,   // navy
    '#8b1e1e': 140, // crimson
    '#1e5631': -95, // emerald
    '#b8860b': -165,// gold
    '#56295e': 75,  // purple
    '#1c1b19': 0,   // obsidian
    '#0f626e': -45, // teal
    '#6c4b2c': -180,// bronze
  };
  if (target === '#1c1b19') {
    return 'saturate(0.18) brightness(0.76) contrast(1.12)';
  }
  const shift = hueMap[target];
  if (shift === undefined) return undefined;
  // Relative tint keeping gold ornament readable
  if (symbol === 'crown' && shift !== 0) {
    return `hue-rotate(${shift}deg) saturate(1.08)`;
  }
  return `hue-rotate(${shift}deg) saturate(1.06)`;
}
