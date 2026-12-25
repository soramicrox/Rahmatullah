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
  EXTRACTED_ICONS,
  EXTRACTED_PREVIEW_BANNER_ROYAL,
} from './extractedAssets';
import {composePreviewBanner} from './bannerComposer';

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
    return (
      <AssetFrame src={EOC_ASSETS.selectMode} alt="Select Game Mode">
        <AssetHitbox
          aria-label="Crusader Skirmish"
          title="Crusader Skirmish"
          left="30.2%"
          top="40.0%"
          width="38.8%"
          height="10.8%"
          onClick={() => {
            onUiClick();
            onChooseModeAndAdvance('skirmish');
          }}
        />
        <AssetHitbox
          aria-label={`Extreme Trail (${trailClearedCount}/50 cleared)`}
          title={`Extreme Trail · ${trailClearedCount}/50 cleared`}
          left="30.2%"
          top="52.0%"
          width="38.8%"
          height="10.0%"
          onClick={() => {
            onUiClick();
            onChooseModeAndAdvance('trail');
          }}
        />
        <AssetHitbox
          aria-label="Castle Builder"
          title="Castle Builder"
          left="30.2%"
          top="63.0%"
          width="38.8%"
          height="10.0%"
          onClick={() => {
            onUiClick();
            onChooseModeAndAdvance('freebuild');
          }}
        />
        <AssetHitbox
          aria-label="Back"
          title="Back to Main Menu"
          left="37.6%"
          top="88.0%"
          width="24.8%"
          height="7.2%"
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
      <AssetFrame src={EOC_ASSETS.createProfile} alt="Create Commander Profile">
        {/* Compact saved-profile switcher chip strip (top-right, outside parchment) */}
        {profiles.length > 0 && (
          <div
            className="absolute z-20 flex flex-wrap items-center justify-end gap-1"
            style={{top: '2.2%', right: '2.0%', maxWidth: '42%'}}
          >
            {profiles.map((p) => {
              const isActive = !creatingNewProfile && p.id === activeProfileId;
              return (
                <div key={p.id} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => {
                      onUiClick();
                      onSelectExistingProfile(p.id);
                    }}
                    className={`eoc-font-body cursor-pointer rounded-l border px-2 py-0.5 text-[clamp(8px,0.95vw,11px)] font-bold transition-colors ${
                      isActive
                        ? 'border-[#F5C84C] bg-[#24170B]/95 text-[#FCE39A]'
                        : 'border-[#966E33]/75 bg-[#18110A]/80 text-[#E8D4A8] hover:border-[#E5B85B]'
                    }`}
                  >
                    {p.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => {
                      onUiClick();
                      onDeleteProfile(p.id);
                    }}
                    className="cursor-pointer rounded-r border border-l-0 border-[#966E33]/75 bg-[#5E1C16]/90 p-0.5 text-[#F7DFD0] hover:bg-[#9C231A]"
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onUiClick();
                onStartCreateNewProfile();
              }}
              className="eoc-font-body cursor-pointer rounded border border-[#F5C84C]/90 bg-[#6B4A14]/90 px-2 py-0.5 text-[clamp(8px,0.95vw,11px)] font-bold text-[#FFF0C4] hover:bg-[#8E621B]"
            >
              + New
            </button>
          </div>
        )}

        {/* Editable Profile Name input masked cleanly inside dark recessed box */}
        <input
          type="text"
          maxLength={22}
          aria-label="Profile Name"
          value={profileNameInput}
          onChange={(e) => onChangeProfileName(e.target.value)}
          placeholder="Player"
          className="eoc-font-body absolute bg-[#18120C] px-[1.0%] text-[clamp(10px,1.5vw,19px)] font-semibold text-[#F6EBD0] caret-[#F5C84C] outline-none placeholder:text-[#8E7C5D]"
          style={{
            left: '29.8%',
            top: '32.3%',
            width: '28.5%',
            height: '5.8%',
          }}
        />

        {/* 6×2 Layered Crisp Heraldic Banner Buttons on spotless empty parchment grid */}
        {BANNER_CATALOG.map((b, idx) => {
          const row = Math.floor(idx / 6);
          const col = idx % 6;
          const isSelected = profileBannerId === b.id;
          // Exact 1:1 native pixel grid positions (1672x941): centers [511,611,711,810.5,910.5,1011.5], y_top 398/524
          const colCenters = [511, 611, 711, 810.5, 910.5, 1011.5];
          const cx = colCenters[col] ?? 511;
          const topPx = (row === 0 ? 398 : 524) - 4;
          return (
            <button
              key={b.id}
              type="button"
              aria-label={b.label}
              title={b.label}
              aria-pressed={isSelected}
              onClick={() => {
                onUiClick();
                onChangeBannerId(b.id);
                onChangeBannerColor(b.defaultColor);
              }}
              style={{
                left: `${((cx - 50) / 1672) * 100}%`,
                top: `${(topPx / 941) * 100}%`,
                width: `${(100 / 1672) * 100}%`,
                height: `${(128 / 941) * 100}%`,
              }}
              className="eoc-banner-item absolute cursor-pointer bg-transparent p-0"
            >
              <img
                src={EXTRACTED_BANNER_URLS[b.id]}
                alt=""
                aria-hidden="true"
                draggable={false}
                decoding="async"
                className="pointer-events-none block h-full w-full select-none object-contain"
              />
            </button>
          );
        })}

        {/* Color Selector: < Swatch > */}
        <AssetHitbox
          aria-label="Previous Banner Color"
          title="Previous color"
          left="27.2%"
          top="71.4%"
          width="2.6%"
          height="5.2%"
          variant="subtle"
          onClick={() => cycleBannerColor(-1)}
        />
        {profileBannerColor.toLowerCase() !== BANNER_COLORS[0].hex.toLowerCase() && (
          <div
            className="pointer-events-none absolute rounded-[2px] border border-[#2B1D0F]/80 shadow-inner"
            style={{
              left: '31.22%',
              top: '71.94%',
              width: '5.38%',
              height: '4.04%',
              backgroundColor: profileBannerColor,
            }}
          />
        )}
        <AssetHitbox
          aria-label="Next Banner Color"
          title="Next color"
          left="38.2%"
          top="71.4%"
          width="2.6%"
          height="5.2%"
          variant="subtle"
          onClick={() => cycleBannerColor(1)}
        />

        {/* Right High-Res Preview Banner (exact pixel-locked crop x=1160..1446, y=248..700 — ZERO dark box!) */}
        {!isDefaultBanner && (
          <img
            src={previewBannerUrl}
            alt={`Selected ${profileBannerId} banner preview`}
            draggable={false}
            decoding="async"
            style={{
              left: '69.378%',
              top: '26.355%',
              width: '17.105%',
              height: '48.034%',
            }}
            className="pointer-events-none absolute block select-none object-contain"
          />
        )}

        {profileSavedToast && (
          <div
            className="eoc-font-body pointer-events-none absolute inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#1B4E2A]/95 px-2.5 py-0.5 text-[clamp(9px,1vw,12px)] font-bold text-[#DCFCE4] shadow-lg"
            style={{left: '77.8%', top: '82.2%'}}
          >
            <Check className="h-3 w-3" />
            Profile Saved
          </div>
        )}

        {/* Bottom Buttons */}
        <AssetHitbox
          aria-label="Back"
          title="Back to Select Game Mode"
          left="27.3%"
          top="88.0%"
          width="21.8%"
          height="7.5%"
          onClick={() => {
            onUiClick();
            onBack();
          }}
        />
        <AssetHitbox
          aria-label="Create Profile"
          title={creatingNewProfile || profiles.length === 0 ? 'Create Profile' : 'Save & Continue'}
          left="50.0%"
          top="88.0%"
          width="23.0%"
          height="7.5%"
          onClick={() => {
            onUiClick();
            onNext();
          }}
        />
      </AssetFrame>
    );
  }

  // ============================================================
  // SCREEN 4: LORD SELECTION (lord_selection_c6fe76e4.png)
  // ============================================================
  if (step === 'kingdom') {
    return (
      <AssetFrame src={EOC_ASSETS.lordSelection} alt="Lord Selection">
        {/* Carousel Arrows */}
        <AssetHitbox
          aria-label="Previous Lord"
          title="Previous Lord"
          left="0.5%"
          top="49.0%"
          width="3.4%"
          height="9.6%"
          variant="subtle"
          onClick={() => cycleKingdom(-1)}
        />
        <AssetHitbox
          aria-label="Next Lord"
          title="Next Lord"
          left="71.2%"
          top="49.0%"
          width="3.4%"
          height="9.6%"
          variant="subtle"
          onClick={() => cycleKingdom(1)}
        />

        {/* 5 Lord Portrait Cards (baked-in glow cleanly removed; uniform dynamic highlight) */}
        {FIVE_KINGDOMS.map((k, idx) => {
          const rect = LORD_CARD_RECTS[idx];
          const isSelected = k.id === activeKingdom.id;
          return (
            <AssetHitbox
              key={k.id}
              aria-label={k.name}
              title={k.name}
              aria-pressed={isSelected}
              left={rect.left}
              top="28.8%"
              width={rect.width}
              height="53.6%"
              roundedClass="rounded-[4px]"
              active={isSelected}
              variant="subtle"
              onClick={() => {
                onUiClick();
                onSelectKingdom(k.id, k.engineFactionId);
              }}
            />
          );
        })}

        {/* Right Detail Panel Overlay using real extracted portrait, emblem & feature icons */}
        {activeKingdom.id !== 'royal_empire' && (
          <div
            className="eoc-parchment-panel pointer-events-none absolute flex flex-col justify-between overflow-hidden rounded-[4px] p-[1.1%] text-[#231507]"
            style={{left: '75.5%', top: '28.0%', width: '21.7%', height: '56.4%'}}
          >
            <div className="text-center">
              <h3 className="eoc-font-display text-[clamp(10px,1.55vw,21px)] font-extrabold leading-tight">
                {activeKingdom.name}
              </h3>
              <p className="eoc-font-body text-[clamp(8px,0.9vw,12px)] italic text-[#5B3E18]">
                {activeKingdom.motto}
              </p>
            </div>

            <div className="relative my-[2%] flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded border-2 border-[#704C1F] bg-[#16100A]">
              <LordCardPortraitSvg kingdom={activeKingdom} className="h-full w-full" />
              <div className="absolute right-1.5 bottom-1.5 h-[40%] drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]">
                <KingdomEmblemImg kingdomId={activeKingdom.id} className="h-full w-auto" />
              </div>
            </div>

            <p className="eoc-font-body text-[clamp(7.5px,0.88vw,12px)] leading-snug text-[#2F1E0C]">
              {activeKingdom.lore}
            </p>

            <div className="mt-[2%] border-t border-[#8B6532]/45 pt-[2%]">
              <p className="eoc-font-display mb-[1%] text-[clamp(7px,0.8vw,11px)] font-extrabold uppercase tracking-wider text-[#3A240C]">
                Faction Features:
              </p>
              <ul className="eoc-font-body flex flex-col gap-[2px] text-[clamp(7.5px,0.85vw,11.5px)] font-semibold text-[#2A1A09]">
                <li className="flex items-center gap-1.5">
                  <img
                    src={EXTRACTED_ICONS.featCrown}
                    alt=""
                    aria-hidden="true"
                    className="h-3.5 w-4 shrink-0 rounded-[2px] object-contain"
                  />
                  <span>{activeKingdom.features[0]}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <img
                    src={EXTRACTED_ICONS.featSwords}
                    alt=""
                    aria-hidden="true"
                    className="h-3.5 w-4 shrink-0 rounded-[2px] object-contain"
                  />
                  <span>{activeKingdom.features[1]}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <img
                    src={EXTRACTED_ICONS.featTemple}
                    alt=""
                    aria-hidden="true"
                    className="h-3.5 w-4 shrink-0 rounded-[2px] object-contain"
                  />
                  <span>{activeKingdom.features[2]}</span>
                </li>
              </ul>
            </div>
          </div>
        )}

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
  // SCREEN 6: MAP SELECTION (maps_selection_f03bf0ce.png)
  // ============================================================
  const pageTwoMap = SHOWCASE_MAPS[9];

  return (
    <AssetFrame src={EOC_ASSETS.mapSelection} alt="Map Selection">
      {/* Left 3×3 Grid Hitboxes (Page 1 shows original unlit grid; active highlight driven strictly by selectedMapStyle) */}
      {mapPage === 0 ? (
        SHOWCASE_MAPS.slice(0, 9).map((m, idx) => {
          const r = Math.floor(idx / 3);
          const c = idx % 3;
          const isSelected = m.style === selectedMapStyle;
          return (
            <AssetHitbox
              key={m.style}
              aria-label={m.name}
              title={m.name}
              aria-pressed={isSelected}
              left={MAP_GRID_COLS[c]}
              top={MAP_GRID_ROWS[r]}
              width="15.5%"
              height="15.9%"
              roundedClass="rounded-[3px]"
              active={isSelected}
              variant="subtle"
              onClick={() => pickMap(m.style)}
            />
          );
        })
      ) : (
        <div
          className="eoc-parchment-panel absolute grid grid-cols-3 grid-rows-3 gap-[2%] rounded-[4px] p-[1.5%]"
          style={{left: '2.9%', top: '27.6%', width: '49.8%', height: '51.4%'}}
        >
          <button
            type="button"
            onClick={() => pickMap(pageTwoMap.style)}
            className={`flex cursor-pointer flex-col overflow-hidden rounded border-2 bg-[#DFC48F] text-center ${
              selectedMapStyle === pageTwoMap.style ? 'eoc-glow-card' : 'border-[#7C5828]'
            }`}
          >
            <div className="min-h-0 flex-1 overflow-hidden bg-[#1D150D]">
              <MapSceneThumbnail style={pageTwoMap.style} className="h-full w-full" />
            </div>
            <span className="eoc-font-body truncate border-t border-[#8B6632]/60 px-1 py-0.5 text-[clamp(8px,0.95vw,12px)] font-bold text-[#221507]">
              {pageTwoMap.name}
            </span>
          </button>
        </div>
      )}

      {/* Page Toggle Arrows (↑ 1/2 ↓) */}
      <AssetHitbox
        aria-label="Previous Map Page"
        title="Page 1"
        left="53.6%"
        top="37.6%"
        width="4.4%"
        height="7.5%"
        variant="subtle"
        onClick={() => {
          onUiClick();
          setMapPage(0);
        }}
      />
      {mapPage === 1 && (
        <div
          className="eoc-font-display pointer-events-none absolute flex flex-col items-center justify-center bg-[#18110B] text-[clamp(8px,1.05vw,14px)] font-bold leading-tight text-[#F5DEAA]"
          style={{left: '54.4%', top: '53.6%', width: '2.8%', height: '9.4%'}}
        >
          <span>2</span>
          <span className="my-0.5 h-[1px] w-3 bg-[#C89D4D]/70" />
          <span>2</span>
        </div>
      )}
      <AssetHitbox
        aria-label="Next Map Page"
        title="Page 2"
        left="53.6%"
        top="66.6%"
        width="4.4%"
        height="7.5%"
        variant="subtle"
        onClick={() => {
          onUiClick();
          setMapPage(1);
        }}
      />

      {/* Right Preview Panel: always crisp 960×540 HD artwork, strictly synced to selectedMapStyle */}
      <div
        className="eoc-parchment-panel pointer-events-none absolute flex flex-col gap-[2%] overflow-hidden rounded-[4px] p-[1.1%] text-[#221406]"
        style={{left: '60.4%', top: '27.6%', width: '36.2%', height: '45.8%'}}
      >
        <div className="min-h-0 flex-1 overflow-hidden rounded border-2 border-[#6D4B20] shadow-inner">
          <MapSceneThumbnail
            style={activeMap.style}
            highRes
            flickerKey={`${activeMap.style}-${flickerNonce}`}
            className="h-full w-full"
          />
        </div>
        <h3 className="eoc-font-display text-center text-[clamp(11px,1.65vw,23px)] font-extrabold leading-tight text-[#1E1205]">
          {activeMap.name}
        </h3>
        <p className="eoc-font-body text-center text-[clamp(8px,1.0vw,13px)] leading-snug text-[#3D2812]">
          {activeMap.description}
        </p>
      </div>

      {/* Map Size Dropdown (transparent when default Large so original artwork pixels show!) */}
      <select
        aria-label="Map Size"
        value={mapSizeLabel}
        onChange={(e) => {
          onUiClick();
          onChangeMapSizeLabel(e.target.value as MapSizeLabel);
        }}
        className={`eoc-font-body absolute cursor-pointer rounded-[2px] px-[0.6%] text-[clamp(8px,1.0vw,13px)] font-bold outline-none ${
          mapSizeLabel === 'Large'
            ? 'bg-transparent text-transparent'
            : 'border border-[#6B4A1E] bg-[#E8CFA0] text-[#221406]'
        }`}
        style={{
          left: '77.4%',
          top: '74.8%',
          width: '13.9%',
          height: '3.6%',
        }}
      >
        <option value="Small" className="bg-[#EAD4A5] text-[#221406]">
          Small
        </option>
        <option value="Medium" className="bg-[#EAD4A5] text-[#221406]">
          Medium
        </option>
        <option value="Large" className="bg-[#EAD4A5] text-[#221406]">
          Large
        </option>
        <option value="Huge" className="bg-[#EAD4A5] text-[#221406]">
          Huge
        </option>
      </select>

      {/* Bottom Action Buttons */}
      <AssetHitbox
        aria-label="Back"
        title="Back to Lord Selection"
        left="1.5%"
        top="89.4%"
        width="16.8%"
        height="7.3%"
        onClick={() => {
          onUiClick();
          onBack();
        }}
      />
      <AssetHitbox
        aria-label="Random Map"
        title="Pick Random Map"
        left="19.0%"
        top="89.4%"
        width="18.2%"
        height="7.3%"
        onClick={pickRandomMap}
      />
      <AssetHitbox
        aria-label={selectedMode === 'freebuild' ? 'Start Build' : 'Start Game'}
        title={selectedMode === 'freebuild' ? 'Start Castle Builder' : 'Proceed to Skirmish Setup'}
        left="76.8%"
        top="89.4%"
        width="21.2%"
        height="7.3%"
        variant="crimson"
        onClick={() => {
          onUiClick();
          if (selectedMode === 'freebuild') onStartBuild();
          else onNext();
        }}
      />
    </AssetFrame>
  );
}
