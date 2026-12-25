import {useState} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Dices,
  Landmark,
  Shield,
  Swords,
  Trash2,
} from 'lucide-react';
import type {FactionId, MapId, PlayMode} from './isoData';
import type {CommanderProfile} from './gameProfiles';
import {
  BANNER_CATALOG,
  BANNER_COLORS,
  DesertCitadelBackdrop,
  EmpireTitleLogo,
  FIVE_KINGDOMS,
  HeraldicBannerSvg,
  LordCardPortraitSvg,
  OrnateHeaderPlaque,
  getKingdomById,
  type BannerSymbolId,
  type KingdomCardId,
} from './MedievalUI';
import {
  MapSceneThumbnail,
  SHOWCASE_MAPS,
  getShowcaseMapByIndex,
} from './MapSceneThumbnail';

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
  showcaseMapIndex: number;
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
  onSelectShowcaseMap: (index: number, engineMapId: MapId) => void;
  onChangeMapSizeLabel: (sz: MapSizeLabel) => void;
  onBack: () => void;
  onNext: () => void;
  onStartBuild: () => void;
  onUiClick: () => void;
}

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
  showcaseMapIndex,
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
  const [mapPage, setMapPage] = useState<0 | 1>(showcaseMapIndex >= 9 ? 1 : 0);
  const [flickerNonce, setFlickerNonce] = useState(0);

  const activeKingdom = getKingdomById(selectedKingdomId);
  const activeKingdomIndex = FIVE_KINGDOMS.findIndex((k) => k.id === activeKingdom.id);
  const activeMap = getShowcaseMapByIndex(showcaseMapIndex);

  const colorIdx = Math.max(
    0,
    BANNER_COLORS.findIndex((c) => c.hex.toLowerCase() === profileBannerColor.toLowerCase()),
  );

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

  const pickMap = (index: number) => {
    onUiClick();
    const entry = getShowcaseMapByIndex(index);
    setFlickerNonce((n) => n + 1);
    onSelectShowcaseMap(entry.index, entry.engineMapId);
  };

  const pickRandomMap = () => {
    const rand = Math.floor(Math.random() * SHOWCASE_MAPS.length);
    setMapPage(rand >= 9 ? 1 : 0);
    pickMap(rand);
  };

  const visibleMaps =
    mapPage === 0 ? SHOWCASE_MAPS.slice(0, 9) : SHOWCASE_MAPS.slice(9, 10);

  const isFramed = step === 'kingdom' || step === 'map';

  return (
    <div
      className="fixed inset-0 z-30 flex h-dvh max-h-dvh w-screen max-w-full flex-col justify-between overflow-hidden"
      style={{
        paddingLeft: 'max(0.55rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.55rem, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(0.45rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(0.45rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      <DesertCitadelBackdrop
        variant={step === 'mode' || step === 'profile' ? 'citadel' : 'citadel'}
        framed={isFramed}
        dim={step !== 'mode'}
      />

      {/* TOP BAR: Logo (left) + Ornate Screen Plaque (center) + Italic Quote (right) */}
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 px-1">
        <div className="eoc-mobile-compact-logo shrink-0">
          <EmpireTitleLogo compact />
        </div>

        <div className="flex flex-1 justify-center">
          <OrnateHeaderPlaque
            dark={step === 'kingdom' || step === 'map'}
            title={
              step === 'mode'
                ? 'Select Game Mode'
                : step === 'profile'
                  ? creatingNewProfile || profiles.length === 0
                    ? 'Create Profile'
                    : 'Commander Profile'
                  : step === 'kingdom'
                    ? 'Lord Selection'
                    : 'Map Selection'
            }
          />
        </div>

        <div className="hidden min-w-[160px] justify-end text-right md:flex">
          {step === 'kingdom' && (
            <p className="eoc-font-body text-xs italic leading-tight text-[#F6E8C2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
              Choose your Lord and lead your people to glory...
            </p>
          )}
          {step === 'map' && (
            <p className="eoc-font-body text-xs italic leading-tight text-[#F6E8C2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
              Choose the battlefield...
            </p>
          )}
          {(step === 'mode' || step === 'profile') && (
            <span className="eoc-ribbon-dark eoc-font-display rounded-full px-3 py-0.5 text-[10px] font-bold text-[#F3D58A]">
              Step {step === 'mode' ? '1' : '2'} / {selectedMode === 'skirmish' ? '5' : '4'}
            </span>
          )}
        </div>
      </div>

      {/* CENTER CONTENT */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-y-auto py-1">
        {/* ============================================================
            SCREEN 2: SELECT GAME MODE (exact mockup center stack)
            ============================================================ */}
        {step === 'mode' && (
          <div className="flex w-full max-w-[390px] flex-col items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                onUiClick();
                onChooseModeAndAdvance('skirmish');
              }}
              className={`eoc-mobile-btn flex w-full cursor-pointer items-center gap-3.5 rounded-md px-5 py-2.5 text-left transition-transform hover:scale-[1.02] sm:py-3.5 ${
                selectedMode === 'skirmish' ? 'eoc-btn-gold' : 'eoc-btn-parchment'
              }`}
            >
              <Swords className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" strokeWidth={2.2} />
              <div className="min-w-0 flex-1">
                <span className="eoc-font-display block text-sm font-extrabold sm:text-base">
                  Crusader Skirmish
                </span>
                <span className="eoc-font-body block text-[10.5px] opacity-80 sm:text-xs">
                  Custom battles with up to 8 Lord slots
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onUiClick();
                onChooseModeAndAdvance('trail');
              }}
              className={`eoc-mobile-btn flex w-full cursor-pointer items-center gap-3.5 rounded-md px-5 py-2.5 text-left transition-transform hover:scale-[1.02] sm:py-3.5 ${
                selectedMode === 'trail' ? 'eoc-btn-gold' : 'eoc-btn-parchment'
              }`}
            >
              <Award className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" strokeWidth={2.2} />
              <div className="min-w-0 flex-1">
                <span className="eoc-font-display block text-sm font-extrabold sm:text-base">
                  Extreme Trail
                </span>
                <span className="eoc-font-body block text-[10.5px] opacity-80 sm:text-xs">
                  50 progressive desert challenges · {trailClearedCount}/50 cleared
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onUiClick();
                onChooseModeAndAdvance('freebuild');
              }}
              className={`eoc-mobile-btn flex w-full cursor-pointer items-center gap-3.5 rounded-md px-5 py-2.5 text-left transition-transform hover:scale-[1.02] sm:py-3.5 ${
                selectedMode === 'freebuild' ? 'eoc-btn-gold' : 'eoc-btn-parchment'
              }`}
            >
              <Shield className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" strokeWidth={2.2} />
              <div className="min-w-0 flex-1">
                <span className="eoc-font-display block text-sm font-extrabold sm:text-base">
                  Castle Builder
                </span>
                <span className="eoc-font-body block text-[10.5px] opacity-80 sm:text-xs">
                  Peaceful sandbox economy &amp; fortress design
                </span>
              </div>
            </button>
          </div>
        )}

        {/* ============================================================
            SCREEN 3: CREATE PROFILE (6x2 Heraldic Banners + Live Preview)
            ============================================================ */}
        {step === 'profile' && (
          <div className="grid w-full max-w-[820px] grid-cols-[1fr_auto] items-center gap-3 px-1 sm:gap-5">
            {/* Main Aged Parchment Form */}
            <div className="eoc-parchment-panel flex flex-col gap-2 rounded-lg p-2.5 text-[#241608] sm:gap-3 sm:p-5">
              {/* Saved profiles quick switch strip (only if saved profiles exist) */}
              {profiles.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 border-b border-[#8C6634]/35 pb-1.5">
                  <span className="eoc-font-body mr-1 text-[10px] font-bold uppercase tracking-wider text-[#5C3D18]">
                    Profiles:
                  </span>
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
                          className={`eoc-font-body cursor-pointer rounded-l px-2 py-0.5 text-[10.5px] font-bold ${
                            isActive
                              ? 'bg-[#2A1C0E] text-[#F5D88A]'
                              : 'border border-[#8C6634]/50 bg-[#F3E4BE]/75 text-[#2C1B0A]'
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
                          className="cursor-pointer rounded-r border border-l-0 border-[#8C6634]/50 bg-[#6B211B]/85 p-0.5 text-[#F6E2CE] hover:bg-[#9E241C]"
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
                    className="eoc-font-body cursor-pointer rounded border border-[#6E4B1D] bg-[#E8C56C] px-2 py-0.5 text-[10px] font-bold text-[#211406]"
                  >
                    + New
                  </button>
                </div>
              )}

              {/* Profile Name Row */}
              <div className="grid grid-cols-[84px_1fr] items-center gap-2 sm:grid-cols-[118px_1fr]">
                <label className="eoc-font-body text-xs font-bold text-[#2B1B0A] sm:text-sm">
                  Profile Name:
                </label>
                <input
                  type="text"
                  maxLength={22}
                  value={profileNameInput}
                  onChange={(e) => onChangeProfileName(e.target.value)}
                  placeholder="Player"
                  className="eoc-input eoc-font-body w-full rounded px-2.5 py-1 text-xs font-semibold sm:py-1.5 sm:text-sm"
                />
              </div>

              {/* 12 Heraldic Banners (6×2 Grid) */}
              <div className="grid grid-cols-[84px_1fr] items-start gap-2 sm:grid-cols-[118px_1fr]">
                <span className="eoc-font-body pt-1 text-xs font-bold text-[#2B1B0A] sm:text-sm">
                  Banner:
                </span>
                <div className="grid grid-cols-6 gap-1 sm:gap-2">
                  {BANNER_CATALOG.map((b) => {
                    const selected = profileBannerId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        title={b.label}
                        onClick={() => {
                          onUiClick();
                          onChangeBannerId(b.id);
                          onChangeBannerColor(b.defaultColor);
                        }}
                        className={`flex cursor-pointer items-center justify-center rounded p-0.5 transition-all hover:scale-105 ${
                          selected
                            ? 'eoc-glow-card bg-[#FBE5A4]/75'
                            : 'border border-transparent hover:border-[#A87D36]/60'
                        }`}
                      >
                        <HeraldicBannerSvg
                          symbol={b.id}
                          colorHex={b.defaultColor}
                          symbolColor={b.symbolColor}
                          className="h-10 w-8 sm:h-14 sm:w-11"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Selector Row */}
              <div className="grid grid-cols-[84px_1fr] items-center gap-2 sm:grid-cols-[118px_1fr]">
                <span className="eoc-font-body text-xs font-bold text-[#2B1B0A] sm:text-sm">
                  Color:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous color"
                    onClick={() => cycleBannerColor(-1)}
                    className="eoc-btn-dark flex h-6 w-6 cursor-pointer items-center justify-center rounded sm:h-7 sm:w-7"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <div
                    className="flex h-6 min-w-[74px] items-center justify-center rounded border-2 border-[#6B4A1E] px-2 shadow-inner sm:h-7 sm:min-w-[110px]"
                    style={{backgroundColor: profileBannerColor}}
                  >
                    <span className="eoc-font-body text-[10px] font-bold text-[#F5ECD4] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      {BANNER_COLORS[colorIdx]?.name ?? 'Royal'}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Next color"
                    onClick={() => cycleBannerColor(1)}
                    className="eoc-btn-dark flex h-6 w-6 cursor-pointer items-center justify-center rounded sm:h-7 sm:w-7"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right-Side Live Banner Preview */}
            <div className="flex flex-col items-center justify-center gap-1 sm:gap-2">
              <div className="drop-shadow-[0_12px_18px_rgba(0,0,0,0.65)]">
                <HeraldicBannerSvg
                  symbol={profileBannerId}
                  colorHex={profileBannerColor}
                  detailed
                  className="h-32 w-24 sm:h-48 sm:w-36"
                />
              </div>
              <div className="eoc-gold-plaque rounded px-4 py-0.5 sm:px-6 sm:py-1">
                <span className="eoc-font-display text-[11px] font-extrabold text-[#241506] sm:text-sm">
                  Preview
                </span>
              </div>
              {profileSavedToast && (
                <span className="eoc-font-body inline-flex items-center gap-1 rounded-full bg-[#1C4D2A] px-2.5 py-0.5 text-[10.5px] font-bold text-[#D9FBE2]">
                  <Check className="h-3 w-3" />
                  Profile Saved
                </span>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            SCREEN 4: LORD SELECTION (5 Factions Carousel + Lore Card)
            ============================================================ */}
        {step === 'kingdom' && (
          <div className="grid w-full max-w-[1100px] grid-cols-[1fr_220px] items-center gap-2 px-1 sm:grid-cols-[1fr_280px] sm:gap-4">
            {/* Horizontal 5-Faction Carousel with < > arrows */}
            <div className="flex min-w-0 items-center gap-1 sm:gap-2">
              <button
                type="button"
                aria-label="Previous faction"
                onClick={() => cycleKingdom(-1)}
                className="eoc-btn-dark flex h-9 w-7 shrink-0 cursor-pointer items-center justify-center rounded sm:h-11 sm:w-9"
              >
                <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>

              <div className="grid min-w-0 flex-1 grid-cols-5 gap-1 sm:gap-2.5">
                {FIVE_KINGDOMS.map((k) => {
                  const selected = k.id === activeKingdom.id;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => {
                        onUiClick();
                        onSelectKingdom(k.id, k.engineFactionId);
                      }}
                      className={`group flex cursor-pointer flex-col items-center transition-all ${
                        selected ? '-translate-y-1' : 'opacity-88 hover:opacity-100'
                      }`}
                    >
                      <div
                        className={`relative w-full overflow-hidden rounded border-2 bg-[#140F0A] ${
                          selected
                            ? 'eoc-glow-card'
                            : 'border-[#966F33] shadow-[0_6px_14px_rgba(0,0,0,0.55)]'
                        }`}
                      >
                        <div className="aspect-[3/3.6] w-full overflow-hidden">
                          <LordCardPortraitSvg kingdom={k} className="h-full w-full" />
                        </div>
                        <div className="border-t border-[#9B7334]/70 bg-gradient-to-b from-[#2A1E11] to-[#130D07] px-0.5 py-0.5 text-center sm:py-1">
                          <p className="eoc-font-display truncate text-[7.5px] font-bold text-[#F5DFAA] sm:text-[10.5px]">
                            {k.name}
                          </p>
                        </div>
                      </div>
                      <HeraldicBannerSvg
                        symbol={k.bannerSymbol}
                        colorHex={k.bannerColor}
                        symbolColor={k.symbolColor}
                        className="-mt-1 h-9 w-7 drop-shadow-[0_4px_6px_rgba(0,0,0,0.7)] sm:h-14 sm:w-11"
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Next faction"
                onClick={() => cycleKingdom(1)}
                className="eoc-btn-dark flex h-9 w-7 shrink-0 cursor-pointer items-center justify-center rounded sm:h-11 sm:w-9"
              >
                <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>

            {/* Right Aged Parchment Lore & Features Card */}
            <div className="eoc-parchment-panel flex flex-col gap-1.5 rounded-lg p-2.5 text-[#231507] sm:gap-2.5 sm:p-4">
              <div className="text-center">
                <h3 className="eoc-font-display text-sm font-extrabold leading-tight sm:text-xl">
                  {activeKingdom.name}
                </h3>
                <p className="eoc-font-body text-[10px] italic text-[#5B3E18] sm:text-xs">
                  {activeKingdom.motto}
                </p>
              </div>

              <div className="relative h-[68px] w-full overflow-hidden rounded border-2 border-[#704C1F] shadow-inner sm:h-[96px]">
                <MapSceneThumbnail
                  style={
                    activeKingdom.id === 'sultanate'
                      ? 'oasis_fortress'
                      : activeKingdom.id === 'holy_order'
                        ? 'fortress_keep'
                        : activeKingdom.id === 'desert_khanate'
                          ? 'great_desert'
                          : activeKingdom.id === 'merchant_guild'
                            ? 'arabian_city'
                            : 'desert_stronghold'
                  }
                  className="h-full w-full"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                  <HeraldicBannerSvg
                    symbol={activeKingdom.bannerSymbol}
                    colorHex={activeKingdom.bannerColor}
                    symbolColor={activeKingdom.symbolColor}
                    detailed
                    className="h-14 w-11 drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] sm:h-20 sm:w-16"
                  />
                </div>
              </div>

              <p className="eoc-font-body text-[10.5px] leading-snug text-[#2F1E0C] sm:text-[13px]">
                {activeKingdom.lore}
              </p>

              <div className="border-t border-[#8B6532]/45 pt-1.5">
                <p className="eoc-font-display mb-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[#3A240C] sm:text-[11px]">
                  Faction Features:
                </p>
                <ul className="eoc-font-body flex flex-col gap-0.5 text-[10.5px] font-semibold text-[#2A1A09] sm:text-xs">
                  <li className="flex items-center gap-1.5">
                    <Crown className="h-3.5 w-3.5 shrink-0 text-[#915E10]" />
                    <span>{activeKingdom.features[0]}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Swords className="h-3.5 w-3.5 shrink-0 text-[#915E10]" />
                    <span>{activeKingdom.features[1]}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Landmark className="h-3.5 w-3.5 shrink-0 text-[#915E10]" />
                    <span>{activeKingdom.features[2]}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            SCREEN 6: MAP SELECTION (3×3 Canvas Thumbnails + Large Preview)
            ============================================================ */}
        {step === 'map' && (
          <div className="grid w-full max-w-[1060px] grid-cols-[1.35fr_0.85fr] items-stretch gap-2 px-1 sm:gap-3.5">
            {/* Left 3×3 Grid + Up/Down Page Toggle */}
            <div className="eoc-parchment-panel flex min-w-0 items-stretch gap-2 rounded-lg p-2 sm:p-3">
              <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5 sm:gap-2">
                {visibleMaps.map((m) => {
                  const selected = m.index === showcaseMapIndex;
                  return (
                    <button
                      key={m.name}
                      type="button"
                      onClick={() => pickMap(m.index)}
                      className={`group flex cursor-pointer flex-col overflow-hidden rounded border-2 bg-[#DFC48F] text-center transition-all hover:scale-[1.02] ${
                        selected
                          ? 'eoc-glow-card'
                          : 'border-[#7C5828] shadow-[0_2px_8px_rgba(0,0,0,0.28)]'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#1D150D]">
                        <MapSceneThumbnail style={m.style} className="h-full w-full" />
                      </div>
                      <span className="eoc-font-body truncate border-t border-[#8B6632]/60 px-1 py-0.5 text-[9.5px] font-bold text-[#221507] sm:text-xs">
                        {m.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Page 1/2 Arrow Column */}
              <div className="flex shrink-0 flex-col items-center justify-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous map page"
                  onClick={() => {
                    onUiClick();
                    setMapPage(0);
                  }}
                  className="eoc-btn-dark flex h-7 w-7 cursor-pointer items-center justify-center rounded sm:h-8 sm:w-8"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <div className="eoc-ribbon-dark flex flex-col items-center rounded px-1.5 py-1">
                  <span className="eoc-font-display text-[10px] font-bold leading-none text-[#F5DEAA]">
                    {mapPage + 1}
                  </span>
                  <span className="my-0.5 h-[1px] w-3 bg-[#C89D4D]/60" />
                  <span className="eoc-font-display text-[10px] font-bold leading-none text-[#C8AE76]">
                    2
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Next map page"
                  onClick={() => {
                    onUiClick();
                    setMapPage(1);
                  }}
                  className="eoc-btn-dark flex h-7 w-7 cursor-pointer items-center justify-center rounded sm:h-8 sm:w-8"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right Large Map Preview & Map Size Dropdown */}
            <div className="eoc-parchment-panel flex flex-col justify-between gap-1.5 rounded-lg p-2 text-[#221406] sm:gap-2.5 sm:p-3.5">
              <div className="flex flex-col gap-1.5">
                <div className="overflow-hidden rounded border-2 border-[#6D4B20] shadow-inner">
                  <MapSceneThumbnail
                    style={activeMap.style}
                    flickerKey={`${activeMap.index}-${flickerNonce}`}
                    className="h-[104px] w-full sm:h-[168px]"
                  />
                </div>
                <h3 className="eoc-font-display text-center text-sm font-extrabold text-[#1E1205] sm:text-xl">
                  {activeMap.name}
                </h3>
                <p className="eoc-font-body text-center text-[10.5px] leading-snug text-[#3D2812] sm:text-[13px]">
                  {activeMap.description}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[#8B6632]/45 pt-1.5">
                <span className="eoc-font-body text-xs font-bold text-[#2B1B0A] sm:text-sm">
                  Map Size:
                </span>
                <select
                  aria-label="Map Size"
                  value={mapSizeLabel}
                  onChange={(e) => {
                    onUiClick();
                    onChangeMapSizeLabel(e.target.value as MapSizeLabel);
                  }}
                  className="eoc-select eoc-font-body min-w-[100px] cursor-pointer rounded px-2 py-0.5 text-xs font-bold sm:min-w-[130px] sm:py-1 sm:text-sm"
                >
                  <option value="Small">Small</option>
                  <option value="Medium">Medium</option>
                  <option value="Large">Large</option>
                  <option value="Huge">Huge</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM ACTION BAR (Exact Mockup Placement!) */}
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 px-1 pt-0.5">
        {step === 'mode' ? (
          <div className="flex w-full justify-center">
            <button
              type="button"
              onClick={() => {
                onUiClick();
                onBack();
              }}
              className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex min-w-[140px] cursor-pointer items-center justify-center gap-2 rounded-md px-5 py-1.5 text-xs font-bold sm:min-w-[180px] sm:py-2 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#F2CB6B]" />
              <span>Back</span>
            </button>
          </div>
        ) : step === 'profile' ? (
          <div className="flex w-full items-center justify-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => {
                onUiClick();
                onBack();
              }}
              className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex min-w-[125px] cursor-pointer items-center justify-center gap-2 rounded-md px-5 py-1.5 text-xs font-bold sm:min-w-[165px] sm:py-2 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#F2CB6B]" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onUiClick();
                onNext();
              }}
              className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex min-w-[155px] cursor-pointer items-center justify-center gap-2 rounded-md border-[#F2C75C] px-5 py-1.5 text-xs font-bold text-[#FCE59E] sm:min-w-[205px] sm:py-2 sm:text-sm"
            >
              <Check className="h-4 w-4 text-[#F5C64E]" strokeWidth={2.8} />
              <span>
                {creatingNewProfile || profiles.length === 0 ? 'Create Profile' : 'Save & Next'}
              </span>
            </button>
          </div>
        ) : step === 'kingdom' ? (
          <>
            <button
              type="button"
              onClick={() => {
                onUiClick();
                onBack();
              }}
              className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex min-w-[120px] cursor-pointer items-center justify-center gap-2 rounded-md px-5 py-1.5 text-xs font-bold sm:min-w-[165px] sm:py-2 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#F2CB6B]" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onUiClick();
                onNext();
              }}
              className="eoc-btn-crimson eoc-font-display eoc-mobile-btn inline-flex min-w-[150px] cursor-pointer items-center justify-center gap-2 rounded-md px-6 py-1.5 text-xs font-extrabold sm:min-w-[200px] sm:py-2.5 sm:text-sm"
            >
              <Swords className="h-4 w-4 text-[#F7DC94]" />
              <span>Select Lord</span>
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onUiClick();
                  onBack();
                }}
                className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-bold sm:min-w-[140px] sm:py-2 sm:text-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#F2CB6B]" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={pickRandomMap}
                className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold sm:px-5 sm:py-2 sm:text-sm"
              >
                <Dices className="h-3.5 w-3.5 text-[#F2CB6B]" />
                <span>Random Map</span>
              </button>
            </div>

            {selectedMode === 'freebuild' ? (
              <button
                type="button"
                onClick={() => {
                  onUiClick();
                  onStartBuild();
                }}
                className="eoc-btn-crimson eoc-font-display eoc-mobile-btn inline-flex min-w-[145px] cursor-pointer items-center justify-center gap-2 rounded-md px-6 py-1.5 text-xs font-extrabold sm:min-w-[195px] sm:py-2.5 sm:text-sm"
              >
                <Shield className="h-4 w-4 text-[#F7DC94]" />
                <span>Start Build</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onUiClick();
                  onNext();
                }}
                className="eoc-btn-crimson eoc-font-display eoc-mobile-btn inline-flex min-w-[145px] cursor-pointer items-center justify-center gap-2 rounded-md px-6 py-1.5 text-xs font-extrabold sm:min-w-[195px] sm:py-2.5 sm:text-sm"
              >
                <Swords className="h-4 w-4 text-[#F7DC94]" />
                <span>Next</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
