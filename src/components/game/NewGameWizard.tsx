import {useEffect, useState} from 'react';
import {Check, Trash2} from 'lucide-react';
import type {FactionId, MapId, PlayMode} from './isoData';
import type {CommanderProfile} from './gameProfiles';
import {
  BANNER_CATALOG,
  BANNER_COLORS,
  FIVE_KINGDOMS,
  KingdomEmblemImg,
  LordCardPortraitSvg,
  getKingdomById,
  type BannerSymbolId,
  type KingdomCardId,
} from './MedievalUI';
import {
  MapSceneThumbnail,
  SHOWCASE_MAPS,
  getShowcaseMapByStyle,
  type MapSceneStyle,
} from './MapSceneThumbnail';
import {AssetFrame, AssetHitbox, EOC_ASSETS} from './AssetFrame';
import {
  EXTRACTED_BANNER_URLS,
  EXTRACTED_DECORATIONS,
  EXTRACTED_ICONS,
  EXTRACTED_KINGDOM_EMBLEM_URLS,
  EXTRACTED_KINGDOM_PORTRAIT_URLS,
  EXTRACTED_MAP_PREVIEW_URLS,
  EXTRACTED_PREVIEW_BANNER_ROYAL,
} from './extractedAssets';
import {composePreviewBanner} from './bannerComposer';
import {EmpireCreateProfile} from './EmpireCreateProfile';

export type WizardStep = 'mode' | 'profile' | 'kingdom' | 'map';
export type MapSizeLabel = 'Small' | 'Medium' | 'Large' | 'Huge';

interface NewGameWizardProps {
  step: WizardStep;
  selectedMode: PlayMode;
  profiles: CommanderProfile[];
  activeProfileId: string | null;
  profileNameInput: string;
  profileBannerId: BannerSymbolId;
  profileBannerColor: string;
  creatingNewProfile: boolean;
  profileSavedToast: boolean;
  selectedKingdomId: KingdomCardId;
  selectedMapStyle: MapSceneStyle;
  mapSizeLabel: MapSizeLabel;
  trailClearedCount: number;
  onChooseModeAndAdvance: (mode: PlayMode) => void;
  onSelectExistingProfile: (profileId: string) => void;
  onStartCreateNewProfile: () => void;
  onDeleteProfile: (profileId: string) => void;
  onChangeProfileName: (v: string) => void;
  onChangeBannerId: (id: BannerSymbolId) => void;
  onChangeBannerColor: (hex: string) => void;
  onSelectKingdom: (id: KingdomCardId, engineFactionId: FactionId) => void;
  onSelectShowcaseMap: (style: MapSceneStyle, engineMapId: MapId) => void;
  onChangeMapSizeLabel: (sz: MapSizeLabel) => void;
  onBack: () => void;
  onNext: () => void;
  onStartBuild: () => void;
  onUiClick: () => void;
}

const LORD_CARD_RECTS: ReadonlyArray<{id: KingdomCardId; left: string; width: string}> = [
  {id: 'royal_empire', left: '4.8%', width: '13.2%'},
  {id: 'holy_order', left: '19.0%', width: '12.6%'},
  {id: 'sultanate', left: '32.3%', width: '12.4%'},
  {id: 'desert_khanate', left: '45.4%', width: '12.4%'},
  {id: 'merchant_guild', left: '58.3%', width: '12.4%'},
];

const MAP_GRID_COLS = ['3.4%', '20.0%', '36.7%'] as const;
const MAP_GRID_ROWS = ['28.2%', '45.3%', '62.4%'] as const;

export function NewGameWizard({
  step,
  selectedMode,
  profiles,
  activeProfileId,
  profileNameInput,
  profileBannerId,
  profileBannerColor,
  creatingNewProfile,
  profileSavedToast,
  selectedKingdomId,
  selectedMapStyle,
  mapSizeLabel,
  trailClearedCount,
  onChooseModeAndAdvance,
  onSelectExistingProfile,
  onStartCreateNewProfile,
  onDeleteProfile,
  onChangeProfileName,
  onChangeBannerId,
  onChangeBannerColor,
  onSelectKingdom,
  onSelectShowcaseMap,
  onChangeMapSizeLabel,
  onBack,
  onNext,
  onStartBuild,
  onUiClick,
}: NewGameWizardProps) {
  const activeMap = getShowcaseMapByStyle(selectedMapStyle);
  const [mapPage, setMapPage] = useState<0 | 1>(activeMap.index >= 9 ? 1 : 0);
  const [flickerNonce, setFlickerNonce] = useState(0);
  const [previewBannerUrl, setPreviewBannerUrl] = useState<string>(EXTRACTED_PREVIEW_BANNER_ROYAL);

  const activeKingdom = getKingdomById(selectedKingdomId);
  const activeKingdomIndex = FIVE_KINGDOMS.findIndex((k) => k.id === activeKingdom.id);

  const colorIdx = Math.max(
    0,
    BANNER_COLORS.findIndex((c) => c.hex.toLowerCase() === profileBannerColor.toLowerCase()),
  );

  const isDefaultBanner =
    profileBannerId === 'crown' &&
    profileBannerColor.toLowerCase() === BANNER_COLORS[0].hex.toLowerCase();

  useEffect(() => {
    if (isDefaultBanner) {
      setPreviewBannerUrl(EXTRACTED_PREVIEW_BANNER_ROYAL);
      return;
    }
    let cancelled = false;
    void composePreviewBanner(profileBannerId, profileBannerColor)
      .then((url) => {
        if (!cancelled) setPreviewBannerUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewBannerUrl(EXTRACTED_PREVIEW_BANNER_ROYAL);
      });
    return () => {
      cancelled = true;
    };
  }, [isDefaultBanner, profileBannerId, profileBannerColor]);

  const cycleBannerColor = (dir: -1 | 1) => {
    onUiClick();
    const next = (colorIdx + dir + BANNER_COLORS.length) % BANNER_COLORS.length;
    onChangeBannerColor(BANNER_COLORS[next].hex);
  };

  const cycleKingdom = (dir: -1 | 1) => {
    onUiClick();
    const nextIdx = (activeKingdomIndex + dir + FIVE_KINGDOMS.length) % FIVE_KINGDOMS.length;
    const k = FIVE_KINGDOMS[nextIdx];
    onSelectKingdom(k.id, k.engineFactionId);
  };

  const pickMap = (style: MapSceneStyle) => {
    onUiClick();
    const entry = getShowcaseMapByStyle(style);
    setMapPage(entry.index >= 9 ? 1 : 0);
    setFlickerNonce((n) => n + 1);
    onSelectShowcaseMap(entry.style, entry.engineMapId);
  };

  const pickRandomMap = () => {
    const entry = SHOWCASE_MAPS[Math.floor(Math.random() * SHOWCASE_MAPS.length)];
    pickMap(entry.style);
  };

  // ============================================================
  // SCREEN 2: SELECT GAME MODE (select_game_mode_677feccc.png)
  // ============================================================
  if (step === 'mode') {
    const ribbonClip = 'polygon(3.2% 0%, 96.8% 0%, 100% 50%, 96.8% 100%, 3.2% 100%, 0% 50%)';
    return (
      <AssetFrame src={EOC_ASSETS.selectMode} alt="Select Game Mode">
        <AssetHitbox
          aria-label="Crusader Skirmish"
          title="Crusader Skirmish"
          left="30.2%"
          top="39.8%"
          width="38.8%"
          height="10.8%"
          clipPath={ribbonClip}
          onClick={() => {
            onUiClick();
            onChooseModeAndAdvance('skirmish');
          }}
        />
        <AssetHitbox
          aria-label={`Extreme Trail (${trailClearedCount}/50 cleared)`}
          title={`Extreme Trail · ${trailClearedCount}/50 cleared`}
          left="30.2%"
          top="51.6%"
          width="38.8%"
          height="10.6%"
          clipPath={ribbonClip}
          onClick={() => {
            onUiClick();
            onChooseModeAndAdvance('trail');
          }}
        />
        <AssetHitbox
          aria-label="Castle Builder"
          title="Castle Builder"
          left="30.2%"
          top="62.8%"
          width="38.8%"
          height="10.6%"
          clipPath={ribbonClip}
          onClick={() => {
            onUiClick();
            onChooseModeAndAdvance('freebuild');
          }}
        />
        <AssetHitbox
          aria-label="Back"
          title="Back to Main Menu"
          left="37.6%"
          top="87.9%"
          width="24.8%"
          height="7.4%"
          clipPath={ribbonClip}
          onClick={() => {
            onUiClick();
            onBack();
          }}
        />
      </AssetFrame>
    );
  }

  // ============================================================
  // SCREEN 3: CREATE PROFILE (pemilihan_karakter_75bc58db.png)
  // ============================================================
  if (step === 'profile') {
    return (
      <EmpireCreateProfile
        profiles={profiles}
        activeProfileId={activeProfileId}
        creatingNewProfile={creatingNewProfile}
        profileNameInput={profileNameInput}
        profileBannerId={profileBannerId}
        profileBannerColor={profileBannerColor}
        profileSavedToast={profileSavedToast}
        onSelectExistingProfile={onSelectExistingProfile}
        onDeleteProfile={onDeleteProfile}
        onStartCreateNewProfile={onStartCreateNewProfile}
        onChangeProfileName={onChangeProfileName}
        onChangeBannerId={onChangeBannerId}
        onChangeBannerColor={onChangeBannerColor}
        onCycleBannerColor={cycleBannerColor}
        onUiClick={onUiClick}
        onBack={onBack}
        onNext={onNext}
      />
    );
  }

  // ============================================================
  // SCREEN 4: LORD SELECTION (lord_selection_c6fe76e4.png)
  // ============================================================
  if (step === 'kingdom') {
    const cardUrls: Record<KingdomCardId, string> = {
      royal_empire: '/assets/extracted/lord_cards/card_royal_empire.png',
      holy_order: '/assets/extracted/lord_cards/card_holy_order.png',
      sultanate: '/assets/extracted/lord_cards/card_sultanate.png',
      desert_khanate: '/assets/extracted/lord_cards/card_desert_khanate.png',
      merchant_guild: '/assets/extracted/lord_cards/card_merchant_guild.png',
    };

    return (
      <AssetFrame src={EOC_ASSETS.lordSelection} alt="Lord Selection">
        {/* Carousel Left Arrow */}
        <button
          type="button"
          aria-label="Previous Lord"
          title="Previous Lord"
          onClick={() => cycleKingdom(-1)}
          className="absolute z-20 flex -translate-y-1/2 cursor-pointer items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95"
          style={{left: '0.8%', top: '55.5%', width: '3.6%', height: '9.0%'}}
        >
          <img
            src={EXTRACTED_DECORATIONS.navArrowLeft}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-full w-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)]"
          />
        </button>

        {/* 5 Real Cutout Painted Cards — equal starting size, active card pops bigger & glows gold! */}
        <div
          className="absolute flex items-center justify-between gap-[1.5%]"
          style={{left: '5.1%', top: '31.4%', width: '64.8%', height: '48.4%'}}
        >
          {FIVE_KINGDOMS.map((k) => {
            const isSelected = k.id === activeKingdom.id;
            return (
              <button
                key={k.id}
                type="button"
                aria-label={k.name}
                title={k.name}
                aria-pressed={isSelected}
                onClick={() => {
                  onUiClick();
                  onSelectKingdom(k.id, k.engineFactionId);
                }}
                className={`relative h-full flex-1 cursor-pointer overflow-hidden rounded-[4px] transition-all duration-200 ease-out focus-visible:outline-none ${
                  isSelected
                    ? 'z-20 scale-[1.10] border-2 border-[#FFE38A] brightness-100 shadow-[0_0_24px_rgba(255,204,76,0.92),0_14px_30px_rgba(0,0,0,0.82)]'
                    : 'z-10 scale-100 border border-[#5C3D19]/90 brightness-[0.86] shadow-[0_6px_16px_rgba(0,0,0,0.68)] hover:scale-[1.03] hover:border-[#D4A449] hover:brightness-95'
                }`}
              >
                <img
                  src={cardUrls[k.id]}
                  alt={k.name}
                  draggable={false}
                  className="h-full w-full object-cover object-center"
                />
                {isSelected && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[2px] shadow-[inset_0_0_12px_rgba(255,224,130,0.5)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Carousel Right Arrow */}
        <button
          type="button"
          aria-label="Next Lord"
          title="Next Lord"
          onClick={() => cycleKingdom(1)}
          className="absolute z-20 flex -translate-y-1/2 cursor-pointer items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95"
          style={{left: '70.6%', top: '55.5%', width: '3.6%', height: '9.0%'}}
        >
          <img
            src={EXTRACTED_DECORATIONS.navArrowRight}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-full w-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)]"
          />
        </button>

        {/* Unified Right Detail Parchment Panel — IDENTICAL ornate frame & quality for ALL 5 Lords */}
        <div
          className="pointer-events-none absolute flex flex-col justify-between overflow-hidden rounded-[4px] border-2 border-[#C89B45]/90 p-[1.05%] text-[#211205] shadow-[0_12px_32px_rgba(0,0,0,0.78),inset_0_0_0_2px_rgba(68,42,14,0.85),inset_0_0_24px_rgba(70,42,12,0.48)]"
          style={{
            left: '75.4%',
            top: '27.8%',
            width: '22.4%',
            height: '58.0%',
            backgroundImage: 'linear-gradient(180deg, rgba(240,220,178,0.16) 0%, rgba(202,168,110,0.22) 100%), url(/assets/extracted/ui/lord_parchment_bg.png)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="text-center">
            <h3 className="eoc-font-display text-[clamp(9.5px,1.45vw,20px)] font-black leading-tight text-[#1E1004]">
              {activeKingdom.name}
            </h3>
            <p className="eoc-font-body mt-[1px] text-[clamp(7px,0.85vw,11px)] italic text-[#523514]">
              {activeKingdom.motto}
            </p>
          </div>

          <div
            className="relative my-[2.2%] flex h-[34%] w-full overflow-hidden rounded-[2px] border border-[#6E4A1E] bg-[#24180D] shadow-inner"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(20,13,7,0.72) 0%, rgba(20,13,7,0.38) 55%, rgba(20,13,7,0.68) 100%), url(${EXTRACTED_MAP_PREVIEW_URLS.fortress_keep})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="flex h-full w-[54%] items-end justify-center overflow-hidden border-r border-[#C89B45]/40 bg-black/25 px-0.5 pt-0.5">
              <LordCardPortraitSvg
                kingdom={activeKingdom}
                className="h-full w-full object-contain object-bottom"
              />
            </div>
            <div className="flex h-full w-[46%] items-center justify-center p-1.5">
              <KingdomEmblemImg
                kingdomId={activeKingdom.id}
                className="max-h-[84%] max-w-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)]"
              />
            </div>
          </div>

          <p className="eoc-font-body line-clamp-4 text-[clamp(6.8px,0.84vw,11.5px)] leading-snug text-[#2B1A09]">
            {activeKingdom.lore}
          </p>

          <div className="mt-[1.5%] border-t border-[#7B5624]/45 pt-[1.8%]">
            <p className="eoc-font-display mb-[1%] text-[clamp(6.5px,0.78vw,10.5px)] font-extrabold uppercase tracking-wider text-[#2E1B08]">
              Faction Features:
            </p>
            <ul className="eoc-font-body flex flex-col gap-[2px] text-[clamp(6.8px,0.82vw,11px)] font-semibold text-[#231406]">
              <li className="flex items-center gap-1.5">
                <img
                  src={EXTRACTED_ICONS.featCrown}
                  alt=""
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 object-contain mix-blend-multiply"
                />
                <span className="truncate">{activeKingdom.features[0]}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <img
                  src={EXTRACTED_ICONS.featSwords}
                  alt=""
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 object-contain mix-blend-multiply"
                />
                <span className="truncate">{activeKingdom.features[1]}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <img
                  src={EXTRACTED_ICONS.featTemple}
                  alt=""
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 object-contain mix-blend-multiply"
                />
                <span className="truncate">{activeKingdom.features[2]}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Buttons */}
        <AssetHitbox
          aria-label="Back"
          title="Back to Create Profile"
          left="1.5%"
          top="89.4%"
          width="17.0%"
          height="7.3%"
          onClick={() => {
            onUiClick();
            onBack();
          }}
        />
        <AssetHitbox
          aria-label="Select Lord"
          title="Select Lord"
          left="76.8%"
          top="89.4%"
          width="21.2%"
          height="7.3%"
          variant="crimson"
          onClick={() => {
            onUiClick();
            onNext();
          }}
        />
      </AssetFrame>
    );
  }

  // ============================================================
  // SCREEN 6: MAP SELECTION (Clean background + unified real parchment panels)
  // ============================================================
  const visibleMaps = mapPage === 0 ? SHOWCASE_MAPS.slice(0, 9) : SHOWCASE_MAPS.slice(9);

  return (
    <AssetFrame src={EOC_ASSETS.mapSelection} alt="Map Selection">
      {/* Left Parchment Panel: 3x3 Map Grid + Page Controls */}
      <div
        className="absolute flex gap-[1.5%] overflow-hidden rounded-[4px] border-2 border-[#C89B45]/90 p-[1.2%] shadow-[0_12px_32px_rgba(0,0,0,0.78),inset_0_0_0_2px_rgba(68,42,14,0.85),inset_0_0_24px_rgba(70,42,12,0.45)]"
        style={{
          left: '2.8%',
          top: '27.6%',
          width: '55.2%',
          height: '54.6%',
          backgroundImage: 'linear-gradient(180deg, rgba(242,223,182,0.16) 0%, rgba(206,172,114,0.22) 100%), url(/assets/extracted/ui/lord_parchment_bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* 3x3 Map Thumbnail Grid */}
        <div className="grid min-w-0 flex-1 grid-cols-3 grid-rows-3 gap-[2.2%]">
          {visibleMaps.map((m) => {
            const isSelected = m.style === activeMap.style;
            return (
              <button
                key={m.style}
                type="button"
                aria-label={m.name}
                title={m.name}
                aria-pressed={isSelected}
                onClick={() => pickMap(m.style)}
                className={`flex min-h-0 cursor-pointer flex-col overflow-hidden rounded-[3px] text-center transition-all duration-150 active:scale-[0.98] ${
                  isSelected
                    ? 'z-10 border-2 border-[#FFE38A] bg-[#FBF0CE] shadow-[0_0_16px_rgba(255,204,76,0.88)] ring-1 ring-[#D49F32]'
                    : 'border border-[#6F4C20]/85 bg-[#E6CD98]/85 shadow-sm hover:border-[#C89B45] hover:bg-[#F3DFB3]'
                }`}
              >
                <div className="min-h-0 flex-1 overflow-hidden bg-[#1D150D]">
                  <MapSceneThumbnail style={m.style} className="h-full w-full" />
                </div>
                <span className="eoc-font-display truncate border-t border-[#7B5624]/55 px-1 py-[1.5%] text-[clamp(7px,0.95vw,12px)] font-extrabold leading-tight text-[#231405]">
                  {m.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Side Pagination Strip (↑ 1/2 ↓) */}
        <div className="flex w-[8.2%] shrink-0 flex-col items-center justify-center gap-[6%] border-l border-[#7A511D]/35 pl-[1.2%]">
          <button
            type="button"
            aria-label="Previous Map Page"
            title="Page 1"
            onClick={() => {
              onUiClick();
              setMapPage(0);
            }}
            className={`flex aspect-square w-full cursor-pointer items-center justify-center rounded border border-[#7A511D]/75 bg-[#2B1D10]/90 transition active:scale-95 ${
              mapPage === 0 ? 'opacity-45' : 'hover:border-[#F0C86B]'
            }`}
          >
            <img
              src={EXTRACTED_DECORATIONS.pageArrowUp}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="h-[76%] w-[76%] object-contain"
            />
          </button>

          <div className="eoc-font-display flex flex-col items-center justify-center rounded border border-[#7A511D]/75 bg-[#22160B]/92 px-1 py-[10%] text-[clamp(8px,1.0vw,13px)] font-bold leading-none text-[#F7DC8C]">
            <span>{mapPage + 1}</span>
            <span className="my-0.5 h-[1px] w-3 bg-[#C89B45]/75" />
            <span>2</span>
          </div>

          <button
            type="button"
            aria-label="Next Map Page"
            title="Page 2"
            onClick={() => {
              onUiClick();
              setMapPage(1);
            }}
            className={`flex aspect-square w-full cursor-pointer items-center justify-center rounded border border-[#7A511D]/75 bg-[#2B1D10]/90 transition active:scale-95 ${
              mapPage === 1 ? 'opacity-45' : 'hover:border-[#F0C86B]'
            }`}
          >
            <img
              src={EXTRACTED_DECORATIONS.pageArrowDown}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="h-[76%] w-[76%] object-contain"
            />
          </button>
        </div>
      </div>

      {/* Right Parchment Panel: Unified HD Preview + Title + Desc + Map Size */}
      <div
        className="absolute flex flex-col justify-between gap-[2%] overflow-hidden rounded-[4px] border-2 border-[#C89B45]/90 p-[1.2%] text-[#221406] shadow-[0_12px_32px_rgba(0,0,0,0.78),inset_0_0_0_2px_rgba(68,42,14,0.85),inset_0_0_24px_rgba(70,42,12,0.45)]"
        style={{
          left: '60.4%',
          top: '27.6%',
          width: '36.8%',
          height: '54.6%',
          backgroundImage: 'linear-gradient(180deg, rgba(242,223,182,0.16) 0%, rgba(206,172,114,0.22) 100%), url(/assets/extracted/ui/lord_parchment_bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="min-h-0 flex-1 overflow-hidden rounded-[3px] border-2 border-[#6D4B20] bg-[#1C1209] shadow-inner">
          <MapSceneThumbnail
            style={activeMap.style}
            highRes
            flickerKey={`${activeMap.style}-${flickerNonce}`}
            className="h-full w-full"
          />
        </div>

        <div className="flex flex-col items-center gap-[3px] text-center">
          <h3 className="eoc-font-display text-[clamp(10px,1.55vw,22px)] font-black leading-tight text-[#1E1004]">
            {activeMap.name}
          </h3>
          <p className="eoc-font-body line-clamp-2 text-[clamp(7.5px,0.92vw,12.5px)] leading-snug text-[#3A240E]">
            {activeMap.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#7B5624]/45 pt-[1.8%]">
          <span className="eoc-font-display text-[clamp(8px,0.95vw,13px)] font-extrabold uppercase tracking-wider text-[#2F1B07]">
            Map Size:
          </span>
          <select
            aria-label="Map Size"
            value={mapSizeLabel}
            onChange={(e) => {
              onUiClick();
              onChangeMapSizeLabel(e.target.value as MapSizeLabel);
            }}
            className="eoc-font-body w-[52%] cursor-pointer rounded-[3px] border border-[#6E4A1E] bg-[#F6E6C2]/95 px-2 py-0.5 text-[clamp(8px,0.95vw,13px)] font-bold text-[#221406] outline-none focus:border-[#B57B1B]"
          >
            <option value="Small">Small</option>
            <option value="Medium">Medium</option>
            <option value="Large">Large</option>
            <option value="Huge">Huge</option>
          </select>
        </div>
      </div>

      {/* Bottom Buttons matching exact painted buttons on clean background */}
      <AssetHitbox
        aria-label="Back"
        title="Back to Lord Selection"
        left="1.5%"
        top="89.4%"
        width="17.0%"
        height="7.3%"
        onClick={() => {
          onUiClick();
          onBack();
        }}
      />
      <AssetHitbox
        aria-label="Random Map"
        title="Random Map"
        left="19.0%"
        top="89.4%"
        width="18.2%"
        height="7.3%"
        onClick={pickRandomMap}
      />
      <AssetHitbox
        aria-label={selectedMode === 'freebuild' ? 'Start Building' : 'Start Game'}
        title={selectedMode === 'freebuild' ? 'Start Castle Builder' : 'Continue to Skirmish Setup'}
        left="76.8%"
        top="89.4%"
        width="21.2%"
        height="7.3%"
        variant="crimson"
        onClick={() => {
          onUiClick();
          if (selectedMode === 'freebuild') {
            onStartBuild();
          } else {
            onNext();
          }
        }}
      />
    </AssetFrame>
  );
}
