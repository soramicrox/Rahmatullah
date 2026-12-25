import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  Map as MapIcon,
  Plus,
  Shield,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import {
  FACTIONS,
  MAPS,
  getMapById,
  type AiLordId,
  type FactionId,
  type MapId,
  type PlayMode,
} from './isoData';
import {
  PORTRAIT_OPTIONS,
  SHIELD_COLOR_OPTIONS,
  type CommanderProfile,
} from './gameProfiles';
import {EmpireCrestLogo} from './EmpireCrestLogo';
import {LordPortraitSvg} from './LordPortraitSvg';
import {MapMinimapPreview} from './MapMinimapPreview';

export type WizardStep = 'mode' | 'profile' | 'kingdom' | 'map';

interface KingdomMeta {
  id: FactionId;
  passive: string;
  signatureUnit: string;
  motto: string;
}

const KINGDOM_META: Record<FactionId, KingdomMeta> = {
  aurelian: {
    id: 'aurelian',
    passive: '+Balanced Economy & Sun Banners',
    signatureUnit: 'Sun Knight & Royal Bowman',
    motto: 'Gold favors the patient crown.',
  },
  ironcrest: {
    id: 'ironcrest',
    passive: '+Fortified Masonry & Heavy Armor',
    signatureUnit: 'Iron Swordsman & Bastion Guard',
    motto: 'Stone endures where sand yields.',
  },
  verdant: {
    id: 'verdant',
    passive: '+Oasis Harvest & Swift Raiders',
    signatureUnit: 'Desert Bowman & Nomad Raider',
    motto: 'Ride the wind, claim the wells.',
  },
  ashen: {
    id: 'ashen',
    passive: '+Fierce Siege & Vanguard Rush',
    signatureUnit: 'Fire Thrower & Siege Catapult',
    motto: 'Break the walls before dusk.',
  },
};

function KingdomCrestSvg({
  factionId,
  primaryHex,
  secondaryHex,
  bannerHex,
  className = 'h-12 w-12',
}: {
  factionId: FactionId;
  primaryHex: string;
  secondaryHex: string;
  bannerHex: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`kgrad-${factionId}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primaryHex} />
          <stop offset="100%" stopColor="#0F1E36" />
        </linearGradient>
      </defs>
      {/* Shield Frame */}
      <path
        d="M32 4 L56 12 V30 C56 46 43 56 32 61 C21 56 8 46 8 30 V12 Z"
        fill={`url(#kgrad-${factionId})`}
        stroke={bannerHex}
        strokeWidth="3.2"
      />
      <path
        d="M32 9 L51 15.5 V29.5 C51 42.5 40.5 51 32 55.2 C23.5 51 13 42.5 13 29.5 V15.5 Z"
        fill="none"
        stroke={secondaryHex}
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* Unique Emblem per Kingdom */}
      {factionId === 'aurelian' && (
        <g fill={bannerHex} stroke="#1B140C" strokeWidth="1.1">
          <circle cx="32" cy="31" r="9" />
          <path d="M32 14 L35 21 L29 21 Z M32 48 L35 41 L29 41 Z M15 31 L22 28 L22 34 Z M49 31 L42 28 L42 34 Z" />
          <path d="M20 19 L25 22 L22 25 Z M44 19 L42 25 L39 22 Z M20 43 L22 37 L25 40 Z M44 43 L39 40 L42 37 Z" />
        </g>
      )}
      {factionId === 'ironcrest' && (
        <g fill={secondaryHex} stroke="#0F1E36" strokeWidth="1.2">
          <path d="M20 20 H25 V24 H29 V20 H35 V24 H39 V20 H44 V44 H20 Z" />
          <rect x="29" y="34" width="6" height="10" rx="3" fill="#0F1E36" />
        </g>
      )}
      {factionId === 'verdant' && (
        <g fill="none" stroke={secondaryHex} strokeWidth="2.8" strokeLinecap="round">
          <path d="M32 46 V22" />
          <path d="M32 23 C25 18 19 21 17 26" />
          <path d="M32 23 C39 18 45 21 47 26" />
          <path d="M32 28 C25 26 20 29 19 34" />
          <path d="M32 28 C39 26 44 29 45 34" />
          <circle cx="32" cy="19" r="3" fill={bannerHex} stroke="none" />
        </g>
      )}
      {factionId === 'ashen' && (
        <g fill={bannerHex} stroke={secondaryHex} strokeWidth="1.2">
          <path d="M32 14 C36 22 44 26 42 37 C40 44 36 47 32 48 C28 47 24 44 22 37 C20 27 28 23 32 14 Z" />
          <path d="M32 25 C35 30 37 34 35 40 C34 42 33 43 32 43 C31 43 30 42 29 40 C27 34 29 30 32 25 Z" fill="#FDE68A" stroke="none" />
        </g>
      )}
    </svg>
  );
}

interface NewGameWizardProps {
  step: WizardStep;
  selectedMode: PlayMode;
  profiles: CommanderProfile[];
  activeProfileId: string | null;
  profileNameInput: string;
  profilePortraitInput: 'player' | AiLordId;
  profileColorInput: string;
  creatingNewProfile: boolean;
  profileSavedToast: boolean;
  playerFaction: FactionId;
  mapId: MapId;
  trailClearedCount: number;
  onSelectMode: (mode: PlayMode) => void;
  onSelectExistingProfile: (profileId: string) => void;
  onStartCreateNewProfile: () => void;
  onDeleteProfile: (profileId: string) => void;
  onChangeProfileName: (v: string) => void;
  onChangeProfilePortrait: (id: 'player' | AiLordId) => void;
  onChangeProfileColor: (hex: string) => void;
  onSelectFaction: (id: FactionId) => void;
  onSelectMap: (id: MapId) => void;
  onBack: () => void;
  onNext: () => void;
  onStartBuild: () => void;
  onExit: () => void;
  onUiClick: () => void;
}

export function NewGameWizard({
  step,
  selectedMode,
  profiles,
  activeProfileId,
  profileNameInput,
  profilePortraitInput,
  profileColorInput,
  creatingNewProfile,
  profileSavedToast,
  playerFaction,
  mapId,
  trailClearedCount,
  onSelectMode,
  onSelectExistingProfile,
  onStartCreateNewProfile,
  onDeleteProfile,
  onChangeProfileName,
  onChangeProfilePortrait,
  onChangeProfileColor,
  onSelectFaction,
  onSelectMap,
  onBack,
  onNext,
  onStartBuild,
  onExit,
  onUiClick,
}: NewGameWizardProps) {
  const totalSteps = selectedMode === 'skirmish' ? 5 : 4;
  const stepNumber =
    step === 'mode' ? 1 : step === 'profile' ? 2 : step === 'kingdom' ? 3 : 4;
  const stepTitle =
    step === 'mode'
      ? 'Select Mode'
      : step === 'profile'
        ? 'Commander Profile'
        : step === 'kingdom'
          ? 'Choose Your Kingdom'
          : selectedMode === 'freebuild'
            ? 'Choose Sandbox Map'
            : 'Choose Battlefield Map';

  const selectedMap = getMapById(mapId);

  return (
    <div
      className="fixed inset-0 z-30 flex h-dvh max-h-dvh w-screen max-w-full flex-col justify-between gap-1.5 overflow-hidden bg-[#0F1E36]/86 p-1.5 backdrop-blur-[2px] sm:gap-2.5 sm:p-3"
      style={{
        paddingLeft: 'max(0.45rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.45rem, env(safe-area-inset-right, 0px))',
        paddingTop: 'max(0.35rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* Top Breadcrumb Header */}
      <div className="sh-stone-bar flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1 sm:rounded-xl sm:px-3.5 sm:py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onUiClick();
              onBack();
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <p className="font-mono text-[8.5px] font-bold uppercase tracking-[0.18em] text-[#F5A623] sm:text-[9.5px]">
              New Game · Step {stepNumber} of {totalSteps}
            </p>
            <h2 className="truncate font-serif text-xs font-extrabold leading-tight text-[#F9F0D6] sm:text-base">
              {stepTitle}
            </h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Step Progress Dots */}
          <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
            {Array.from({length: totalSteps}, (_, i) => i + 1).map((n) => (
              <span
                key={n}
                className={`h-2 rounded-full transition-all ${
                  n === stepNumber
                    ? 'w-5 bg-[#F5A623]'
                    : n < stepNumber
                      ? 'w-2 bg-emerald-400'
                      : 'w-2 bg-white/20'
                }`}
              />
            ))}
          </div>
          <EmpireCrestLogo className="h-6 w-6 sm:h-7 sm:w-7" />
          <button
            type="button"
            onClick={() => {
              onUiClick();
              onExit();
            }}
            aria-label="Exit to portfolio"
            className="cursor-pointer rounded border border-white/20 p-1 text-[#F7EED4] hover:bg-[#F5A623] hover:text-[#1E160E]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Middle Body — Strictly Flex-1 with Internal Scroll Fallback */}
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-0.5 py-0.5">
        {/* STEP 1: SELECT MODE */}
        {step === 'mode' && (
          <div className="grid w-full max-w-[780px] grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                onUiClick();
                onSelectMode('skirmish');
              }}
              className={`sh-stone-bar flex cursor-pointer flex-row items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-all sm:flex-col sm:items-start sm:gap-2.5 sm:rounded-2xl sm:p-4 ${
                selectedMode === 'skirmish'
                  ? 'border-[#FDE047] bg-[#F5A623]/18 shadow-[0_0_18px_rgba(245,166,35,0.28)]'
                  : 'border-[#C99A4E]/45 hover:border-[#F5A623]'
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5A623]/20 text-[#F5A623] sm:h-12 sm:w-12">
                <Swords className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-serif text-sm font-extrabold text-[#FDE68A] sm:text-base">
                  Crusader Skirmish
                </div>
                <p className="mt-0.5 text-[10px] leading-snug text-[#D6C3A0] sm:text-xs">
                  Custom 64×64 &amp; 80×80 battles with up to 4 Lords, teams, and rules.
                </p>
              </div>
              {selectedMode === 'skirmish' && (
                <span className="shrink-0 rounded-full bg-[#F5A623] p-1 text-[#1A130B] sm:self-end">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onUiClick();
                onSelectMode('trail');
              }}
              className={`sh-stone-bar flex cursor-pointer flex-row items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-all sm:flex-col sm:items-start sm:gap-2.5 sm:rounded-2xl sm:p-4 ${
                selectedMode === 'trail'
                  ? 'border-[#FDE047] bg-orange-500/18 shadow-[0_0_18px_rgba(249,115,22,0.28)]'
                  : 'border-[#C99A4E]/45 hover:border-orange-400'
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400 sm:h-12 sm:w-12">
                <Flame className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-serif text-sm font-extrabold text-[#F9F0D6] sm:text-base">
                  Extreme Trail
                </div>
                <p className="mt-0.5 text-[10px] leading-snug text-[#D6C3A0] sm:text-xs">
                  50 progressive desert challenges · {trailClearedCount}/50 cleared.
                </p>
              </div>
              {selectedMode === 'trail' && (
                <span className="shrink-0 rounded-full bg-[#F5A623] p-1 text-[#1A130B] sm:self-end">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onUiClick();
                onSelectMode('freebuild');
              }}
              className={`sh-stone-bar flex cursor-pointer flex-row items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-all sm:flex-col sm:items-start sm:gap-2.5 sm:rounded-2xl sm:p-4 ${
                selectedMode === 'freebuild'
                  ? 'border-[#FDE047] bg-emerald-500/18 shadow-[0_0_18px_rgba(16,185,129,0.28)]'
                  : 'border-[#C99A4E]/45 hover:border-emerald-400'
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 sm:h-12 sm:w-12">
                <Shield className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-serif text-sm font-extrabold text-[#F9F0D6] sm:text-base">
                  Castle Builder
                </div>
                <p className="mt-0.5 text-[10px] leading-snug text-[#D6C3A0] sm:text-xs">
                  Peaceful sandbox economy and fortress construction with zero sieges.
                </p>
              </div>
              {selectedMode === 'freebuild' && (
                <span className="shrink-0 rounded-full bg-[#F5A623] p-1 text-[#1A130B] sm:self-end">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
            </button>
          </div>
        )}

        {/* STEP 2: CREATE / SELECT COMMANDER PROFILE (AUTO-SAVED ON NEXT ->) */}
        {step === 'profile' && (
          <div className="sh-stone-bar grid w-full max-w-[780px] grid-cols-1 gap-2.5 rounded-2xl p-2.5 sm:grid-cols-[0.9fr_1.1fr] sm:gap-4 sm:p-4">
            {/* Existing Profiles List */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#F5A623]">
                  Saved Profiles ({profiles.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onUiClick();
                    onStartCreateNewProfile();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#F5A623] px-2 py-0.5 text-[9.5px] font-black text-[#1A130B] hover:bg-[#FDE047]"
                >
                  <Plus className="h-3 w-3" />
                  <span>New</span>
                </button>
              </div>

              {profiles.length === 0 ? (
                <div className="flex min-h-[76px] items-center justify-center rounded-xl border border-dashed border-[#C99A4E]/45 bg-black/25 px-3 text-center text-[10.5px] text-[#D6C3A0]">
                  Enter your Commander name to create your first profile. It auto-saves when you tap Next →.
                </div>
              ) : (
                <div className="flex max-h-[145px] flex-col gap-1 overflow-y-auto pr-0.5 sm:max-h-[210px]">
                  {profiles.map((p) => {
                    const selected = !creatingNewProfile && p.id === activeProfileId;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1 ${
                          selected
                            ? 'border-[#FDE047] bg-[#F5A623]/20'
                            : 'border-white/15 bg-black/25'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onUiClick();
                            onSelectExistingProfile(p.id);
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                        >
                          <LordPortraitSvg
                            lordId={p.portraitId}
                            accentHex={p.shieldColorHex}
                            className="h-7 w-7 shrink-0 sm:h-8 sm:w-8"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-extrabold text-[#F9F0D6]">
                              {p.name}
                            </p>
                            <p className="font-mono text-[8.5px] text-[#D6C3A0]">
                              Trail {p.trailProgress.completedMissions.length}/50 · {p.stats.matchesWon}W
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-label="Delete profile"
                          onClick={() => {
                            onUiClick();
                            onDeleteProfile(p.id);
                          }}
                          className="shrink-0 cursor-pointer rounded bg-rose-950/60 p-1 text-rose-300 hover:bg-rose-800"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Profile Identity Editor */}
            <div className="flex flex-col gap-2 border-t border-[#C99A4E]/30 pt-2 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
              <div className="flex items-center gap-2.5">
                <LordPortraitSvg
                  lordId={profilePortraitInput}
                  accentHex={profileColorInput}
                  className="h-12 w-12 shrink-0 sm:h-16 sm:w-16"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <label className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#E6C98C]">
                    {creatingNewProfile || profiles.length === 0
                      ? 'New Commander Name'
                      : 'Active Commander Name'}
                  </label>
                  <input
                    type="text"
                    maxLength={22}
                    value={profileNameInput}
                    onChange={(e) => onChangeProfileName(e.target.value)}
                    placeholder="e.g. Rahmatullah"
                    className="w-full rounded-lg border border-[#C99A4E]/60 bg-[#140F0B] px-2.5 py-1 text-xs font-bold text-[#F9F0D6] outline-none focus:border-[#FDE047] sm:py-1.5 sm:text-sm"
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-mono text-[8.5px] uppercase text-[#C9B38C]">
                      Shield:
                    </span>
                    {SHIELD_COLOR_OPTIONS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          onUiClick();
                          onChangeProfileColor(hex);
                        }}
                        className={`h-4 w-4 cursor-pointer rounded-full border-2 sm:h-5 sm:w-5 ${
                          profileColorInput === hex
                            ? 'scale-110 border-[#FDE047]'
                            : 'border-white/30 opacity-75 hover:opacity-100'
                        }`}
                        style={{backgroundColor: hex}}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-1 font-mono text-[8.5px] font-bold uppercase tracking-wider text-[#E6C98C]">
                  Portrait Emblem
                </p>
                <div className="grid grid-cols-7 gap-1">
                  {PORTRAIT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onUiClick();
                        onChangeProfilePortrait(opt.id);
                      }}
                      className={`flex cursor-pointer items-center justify-center rounded-lg border p-0.5 transition-all ${
                        profilePortraitInput === opt.id
                          ? 'border-[#FDE047] bg-[#F5A623]/25'
                          : 'border-white/15 bg-black/25 hover:border-white/35'
                      }`}
                    >
                      <LordPortraitSvg
                        lordId={opt.id}
                        accentHex={profileColorInput}
                        className="h-7 w-7 sm:h-9 sm:w-9"
                      />
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[9.5px] text-[#D6C3A0]">
                Clicking <strong className="text-[#FDE68A]">Next →</strong> automatically saves your
                profile &amp; binds all Trail progress, Skip Tokens, and saved games to it.
              </p>
            </div>
          </div>
        )}

        {/* STEP 3: CHOOSE YOUR KINGDOM / LORD */}
        {step === 'kingdom' && (
          <div className="grid w-full max-w-[820px] grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-3">
            {FACTIONS.map((fac) => {
              const meta = KINGDOM_META[fac.id];
              const selected = playerFaction === fac.id;
              return (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => {
                    onUiClick();
                    onSelectFaction(fac.id);
                  }}
                  className={`sh-stone-bar flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-2 text-center transition-all sm:gap-2 sm:rounded-2xl sm:p-3.5 ${
                    selected
                      ? 'scale-[1.01] border-[#FDE047] bg-[#F5A623]/18 shadow-[0_0_20px_rgba(245,166,35,0.28)]'
                      : 'border-[#C99A4E]/40 hover:border-[#F5A623]'
                  }`}
                >
                  <KingdomCrestSvg
                    factionId={fac.id}
                    primaryHex={fac.primaryHex}
                    secondaryHex={fac.secondaryHex}
                    bannerHex={fac.bannerHex}
                    className="h-11 w-11 sm:h-16 sm:w-16"
                  />
                  <div className="min-w-0">
                    <h3 className="font-serif text-xs font-extrabold leading-tight text-[#FDE68A] sm:text-sm">
                      {fac.name}
                    </h3>
                    <p className="mt-0.5 text-[9px] font-semibold text-emerald-300 sm:text-[10px]">
                      {meta.passive}
                    </p>
                  </div>
                  <div className="w-full rounded-lg border border-white/10 bg-black/30 px-1.5 py-1 text-[8.5px] leading-snug text-[#EEDBB3] sm:text-[9.5px]">
                    <span className="block font-mono text-[8px] uppercase text-[#F5A623]">
                      Signature Forces
                    </span>
                    {meta.signatureUnit}
                  </div>
                  <p className="hidden text-[9.5px] italic text-[#C4B18E] sm:block">
                    “{meta.motto}”
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* STEP 4 (Skirmish / Castle Builder): CHOOSE MAP + LARGE LIVE MINIMAP */}
        {step === 'map' && (
          <div className="sh-stone-bar grid w-full max-w-[820px] grid-cols-[1.05fr_0.95fr] gap-2 rounded-2xl p-2 sm:grid-cols-12 sm:gap-3.5 sm:p-3.5">
            <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-6">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#F5A623]">
                  <MapIcon className="h-3.5 w-3.5" />
                  Select Terrain ({MAPS.length})
                </span>
                <span className="font-mono text-[9px] text-[#D6C3A0]">
                  {selectedMap.size}×{selectedMap.size}
                </span>
              </div>
              <div className="grid max-h-[195px] grid-cols-1 gap-1 overflow-y-auto pr-0.5 sm:max-h-[260px] sm:gap-1.5">
                {MAPS.map((m) => {
                  const active = m.id === mapId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onUiClick();
                        onSelectMap(m.id);
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all sm:py-2 ${
                        active
                          ? 'border-[#FDE047] bg-[#F5A623]/22 text-[#FDE68A]'
                          : 'border-white/12 bg-black/25 text-[#EEDBB3] hover:border-white/30'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-serif text-[11px] font-extrabold sm:text-xs">
                          {m.name}
                        </p>
                        <p className="truncate text-[9px] text-[#C4B18E] sm:text-[10px]">
                          {m.tagline}
                        </p>
                      </div>
                      <span className="shrink-0 rounded bg-black/45 px-1.5 py-0.5 font-mono text-[8.5px] font-bold">
                        {m.size}×{m.size}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-1.5 sm:col-span-6">
              <MapMinimapPreview
                mapId={mapId}
                slots={
                  selectedMode === 'freebuild'
                    ? [{slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction}]
                    : [
                        {slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction},
                        {slotIndex: 1, enabled: true, isHuman: false, team: 2, lordId: 'emir_tariq'},
                      ]
                }
                className="h-[135px] w-full sm:h-[205px]"
              />
              <div className="flex flex-wrap gap-1">
                {selectedMap.traits.map((tr) => (
                  <span
                    key={tr}
                    className="rounded border border-[#C99A4E]/35 bg-black/30 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-[#EEDBB3]"
                  >
                    {tr}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Wizard Navigation Bar */}
      <div className="sh-stone-bar flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 sm:rounded-xl sm:px-4 sm:py-2">
        <button
          type="button"
          onClick={() => {
            onUiClick();
            onBack();
          }}
          className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-[#F9F0D6] hover:bg-white/20 sm:min-h-[38px] sm:px-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>

        {profileSavedToast && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
            <Check className="h-3 w-3" />
            Profile Saved ✓
          </span>
        )}

        {step === 'map' && selectedMode === 'freebuild' ? (
          <button
            type="button"
            onClick={() => {
              onUiClick();
              onStartBuild();
            }}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-500 px-5 py-1 text-xs font-black text-[#0F1E36] shadow-[0_4px_16px_rgba(16,185,129,0.38)] hover:bg-emerald-400 sm:min-h-[40px] sm:px-6 sm:text-sm"
          >
            <Swords className="h-4 w-4" />
            <span>Start Build</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onUiClick();
              onNext();
            }}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#F5A623] px-5 py-1 text-xs font-black text-[#1A130B] shadow-[0_4px_16px_rgba(245,166,35,0.38)] hover:bg-[#FDE047] sm:min-h-[40px] sm:px-6 sm:text-sm"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
