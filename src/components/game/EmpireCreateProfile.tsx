import React from 'react';
import {Check, ChevronLeft, ChevronRight, Trash2} from 'lucide-react';
import type {CommanderProfile} from './gameProfiles';
import {
  BANNER_CATALOG,
  BANNER_COLORS,
  type BannerSymbolId,
} from './MedievalUI';
import {EOC_ASSETS} from './assetPreloader';

interface EmpireCreateProfileProps {
  profiles: CommanderProfile[];
  activeProfileId: string | null;
  creatingNewProfile: boolean;
  profileNameInput: string;
  profileBannerId: BannerSymbolId;
  profileBannerColor: string;
  profileSavedToast: boolean;
  onSelectExistingProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onStartCreateNewProfile: () => void;
  onChangeProfileName: (value: string) => void;
  onChangeBannerId: (id: BannerSymbolId) => void;
  onChangeBannerColor: (hex: string) => void;
  onCycleBannerColor: (delta: -1 | 1) => void;
  onUiClick: () => void;
  onBack: () => void;
  onNext: () => void;
}

const PROFILE_BANNER_SRCS: Record<BannerSymbolId, string> = {
  crown: '/assets/aistudio/profile/banner1.png',
  lion: '/assets/aistudio/profile/banner2.png',
  fleur: '/assets/aistudio/profile/banner3.png',
  crescent: '/assets/aistudio/profile/banner4.png',
  eagle: '/assets/aistudio/profile/banner5.png',
  maltese: '/assets/aistudio/profile/banner6.png',
  templar: '/assets/aistudio/profile/banner7.png',
  stag: '/assets/aistudio/profile/banner8.png',
  dragon: '/assets/aistudio/profile/banner9.png',
  tower: '/assets/aistudio/profile/banner10.png',
  skull: '/assets/aistudio/profile/banner11.png',
  tree: '/assets/aistudio/profile/banner12.png',
};

const BG_URL = '/assets/aistudio/profile/background_polos.jpg';
const PANEL_URL = '/assets/aistudio/profile/tabel_besar_belakang.png';
const RIBBON_URL = '/assets/aistudio/profile/tabel_teks.png';
const ACTION_BTN_URL = '/assets/aistudio/profile/tabel_back-or-create.png';

export const EmpireCreateProfile: React.FC<EmpireCreateProfileProps> = ({
  profiles,
  activeProfileId,
  creatingNewProfile,
  profileNameInput,
  profileBannerId,
  profileBannerColor,
  profileSavedToast,
  onSelectExistingProfile,
  onDeleteProfile,
  onStartCreateNewProfile,
  onChangeProfileName,
  onChangeBannerId,
  onChangeBannerColor,
  onCycleBannerColor,
  onUiClick,
  onBack,
  onNext,
}) => {
  const selectedBannerDef =
    BANNER_CATALOG.find((b) => b.id === profileBannerId) ?? BANNER_CATALOG[0];
  const selectedBannerSrc = PROFILE_BANNER_SRCS[selectedBannerDef.id];
  const isCustomColor =
    profileBannerColor.toLowerCase() !==
    selectedBannerDef.defaultColor.toLowerCase();
  const activeColorName =
    BANNER_COLORS.find(
      (c) => c.hex.toLowerCase() === profileBannerColor.toLowerCase(),
    )?.name ?? profileBannerColor;

  const isCreateMode = creatingNewProfile || profiles.length === 0;

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-[#0b0805] select-none">
      <style>{`
        .eoc-cp-banner-btn {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          padding: 0;
          border: none;
          outline: none;
          background: transparent;
          cursor: pointer;
          will-change: filter;
          filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.45));
          transition: filter 0.16s ease;
        }
        @media (hover: hover) and (pointer: fine) {
          .eoc-cp-banner-btn:hover {
            filter:
              brightness(1.06)
              drop-shadow(0 0 1.4px #fff3b0)
              drop-shadow(0 0 4px rgba(255, 200, 50, 0.85))
              drop-shadow(0 3px 6px rgba(0, 0, 0, 0.5));
          }
        }
        @keyframes eocCpBannerGlow {
          0%, 100% {
            filter:
              brightness(1.06)
              drop-shadow(0 0 1.5px #fff5be)
              drop-shadow(0 0 4px rgba(255, 204, 52, 0.98))
              drop-shadow(0 0 8px rgba(255, 174, 24, 0.65));
          }
          50% {
            filter:
              brightness(1.12)
              drop-shadow(0 0 2px #fffad0)
              drop-shadow(0 0 5.5px rgba(255, 216, 72, 1))
              drop-shadow(0 0 11px rgba(255, 184, 34, 0.8));
          }
        }
        .eoc-cp-banner-btn.is-selected {
          animation: eocCpBannerGlow 1.7s ease-in-out infinite;
          z-index: 2;
        }

        .eoc-cp-action-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          border: none;
          outline: none;
          background: transparent;
          cursor: pointer;
          will-change: filter;
          filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.85));
          transition: filter 0.16s ease;
        }
        @media (hover: hover) and (pointer: fine) {
          .eoc-cp-action-btn:hover {
            filter:
              brightness(1.1)
              drop-shadow(0 0 1.4px #fff3b0)
              drop-shadow(0 0 4px rgba(255, 200, 48, 0.92))
              drop-shadow(0 4px 8px rgba(0, 0, 0, 0.82));
          }
        }
        .eoc-cp-action-btn:active {
          filter:
            brightness(1.14)
            drop-shadow(0 0 1.6px #fff8cc)
            drop-shadow(0 0 5px rgba(255, 212, 65, 1));
        }

        .eoc-cp-arrow-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: clamp(24px, 5.8vh, 36px);
          height: clamp(24px, 5.8vh, 36px);
          border: 1.5px solid #c99a3b;
          border-radius: 3px;
          background: linear-gradient(180deg, #3b2a17 0%, #1d140b 100%);
          color: #f3d27a;
          cursor: pointer;
          box-shadow: inset 0 1px 0 rgba(255, 232, 160, 0.25), 0 2px 5px rgba(0, 0, 0, 0.55);
          transition: filter 0.15s ease, border-color 0.15s ease;
        }
        @media (hover: hover) and (pointer: fine) {
          .eoc-cp-arrow-btn:hover {
            border-color: #ffe48f;
            filter: brightness(1.15);
          }
        }
      `}</style>

      {/* 1. BACKGROUND POLOS FULL-SCREEN */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0b0805]">
        <img
          src={BG_URL}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/28 via-black/15 to-black/48" />
      </div>

      {/* 2. LOGO KIRI ATAS */}
      <div className="pointer-events-none absolute top-[clamp(8px,2.2vh,22px)] left-[clamp(14px,3vw,36px)] z-10 w-[clamp(145px,21vw,255px)]">
        <img
          src={EOC_ASSETS.logoMenu}
          alt="Empire of Crowns"
          fetchPriority="high"
          decoding="async"
          className="h-auto max-h-[clamp(48px,16vh,118px)] w-full object-contain object-left drop-shadow-[0_5px_12px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* 3. SAVED PROFILES SWITCHER (POJOK KANAN ATAS) */}
      {profiles.length > 0 && (
        <div className="absolute top-[clamp(8px,2.2vh,20px)] right-[clamp(12px,2.5vw,28px)] z-30 flex max-w-[46vw] flex-wrap items-center justify-end gap-1">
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
                  className={`eoc-font-body cursor-pointer rounded-l border px-2 py-0.5 text-[clamp(9px,1.9vh,12px)] font-bold transition-colors ${
                    isActive
                      ? 'border-[#F5C84C] bg-[#24170B]/95 text-[#FCE39A]'
                      : 'border-[#966E33]/75 bg-[#18110A]/82 text-[#E8D4A8] hover:border-[#E5B85B]'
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
            className="eoc-font-body cursor-pointer rounded border border-[#F5C84C]/90 bg-[#6B4A14]/90 px-2 py-0.5 text-[clamp(9px,1.9vh,12px)] font-bold text-[#FFF0C4] hover:bg-[#8E621B]"
          >
            + New
          </button>
        </div>
      )}

      {/* 4. KONTEN UTAMA */}
      <main className="relative z-10 flex h-full w-full flex-col items-center justify-end px-[clamp(12px,3vw,36px)] pt-[clamp(38px,13vh,88px)] pb-[clamp(8px,2vh,20px)]">
        <div className="flex min-h-0 w-full max-w-[min(94vw,1000px)] flex-1 items-center justify-center gap-[clamp(16px,3.2vw,42px)]">
          {/* PANEL PERKAMEN BESAR */}
          <div className="relative flex h-full max-h-[clamp(228px,67vh,450px)] w-[clamp(350px,57vw,700px)] flex-col justify-center">
            <img
              src={PANEL_URL}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
            />

            {/* PITA JUDUL: "Create Profile" / "Edit Profile" (sekarang penuh setelah auto-trim!) */}
            <div className="pointer-events-none absolute top-[-9%] left-1/2 z-20 flex h-[clamp(34px,10vh,58px)] w-[clamp(200px,46%,320px)] -translate-x-1/2 items-center justify-center">
              <img
                src={RIBBON_URL}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="h-full w-full object-fill drop-shadow-[0_5px_10px_rgba(0,0,0,0.75)]"
              />
              <h1
                className="absolute inset-0 flex items-center justify-center px-6 text-[clamp(12px,2.9vh,21px)] font-extrabold tracking-[0.06em] whitespace-nowrap text-[#241506] drop-shadow-[0_1px_0_rgba(255,240,200,0.55)]"
                style={{fontFamily: "'Cinzel', serif"}}
              >
                {isCreateMode ? 'Create Profile' : 'Edit Profile'}
              </h1>
            </div>

            {/* Isi Form */}
            <div className="relative z-10 flex h-full w-full flex-col justify-between px-[6.5%] pt-[clamp(26px,7.8vh,52px)] pb-[clamp(12px,3.6vh,28px)]">
              {/* Row 1: Profile Name */}
              <div className="flex items-center gap-[clamp(8px,1.4vw,14px)]">
                <label
                  htmlFor="eoc-profile-name"
                  className="w-[clamp(74px,17%,118px)] shrink-0 text-[clamp(11px,2.6vh,18px)] font-bold text-[#241608]"
                  style={{fontFamily: "'Crimson Pro', serif"}}
                >
                  Profile Name:
                </label>
                <input
                  id="eoc-profile-name"
                  type="text"
                  maxLength={22}
                  value={profileNameInput}
                  onChange={(e) => onChangeProfileName(e.target.value)}
                  placeholder="Player"
                  className="h-[clamp(26px,6.8vh,40px)] flex-1 rounded-[3px] border-2 border-[#a87c2c] bg-[#16100a]/95 px-2.5 text-[clamp(12px,2.8vh,18px)] font-semibold text-[#f6ebd0] shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] caret-[#f5c84c] outline-none placeholder:text-[#8e7c5d] focus:border-[#f5c84c]"
                  style={{fontFamily: "'Crimson Pro', serif"}}
                />
              </div>

              {/* Row 2: Grid 6×2 Banner (semua sudah di-trim -> 100% SAMA BESAR & LEGA!) */}
              <div className="flex min-h-0 flex-1 items-center gap-[clamp(8px,1.4vw,14px)] py-[clamp(4px,1.2vh,10px)]">
                <span
                  className="w-[clamp(74px,17%,118px)] shrink-0 self-start pt-[1%] text-[clamp(11px,2.6vh,18px)] font-bold text-[#241608]"
                  style={{fontFamily: "'Crimson Pro', serif"}}
                >
                  Banner:
                </span>
                <div className="grid h-full min-h-0 flex-1 grid-cols-6 grid-rows-2 items-center justify-items-center gap-x-[clamp(4px,0.9vw,10px)] gap-y-[clamp(4px,1.1vh,9px)]">
                  {BANNER_CATALOG.map((b) => {
                    const isSelected = profileBannerId === b.id;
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
                        className={`eoc-cp-banner-btn ${isSelected ? 'is-selected' : ''}`}
                      >
                        <img
                          src={PROFILE_BANNER_SRCS[b.id]}
                          alt={b.label}
                          draggable={false}
                          decoding="async"
                          className="pointer-events-none block h-full max-h-[clamp(56px,18.5vh,128px)] w-full object-contain object-center"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 3: Color Picker */}
              <div className="flex items-center gap-[clamp(8px,1.4vw,14px)]">
                <span
                  className="w-[clamp(74px,17%,118px)] shrink-0 text-[clamp(11px,2.6vh,18px)] font-bold text-[#241608]"
                  style={{fontFamily: "'Crimson Pro', serif"}}
                >
                  Color:
                </span>
                <div className="flex items-center gap-[clamp(6px,1.2vw,12px)]">
                  <button
                    type="button"
                    aria-label="Previous Banner Color"
                    onClick={() => {
                      onUiClick();
                      onCycleBannerColor(-1);
                    }}
                    className="eoc-cp-arrow-btn"
                  >
                    <ChevronLeft className="h-[65%] w-[65%]" />
                  </button>
                  <div
                    className="h-[clamp(22px,5.4vh,34px)] w-[clamp(48px,9vw,84px)] rounded-[3px] border-2 border-[#a87c2c] shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_2px_5px_rgba(0,0,0,0.45)]"
                    style={{backgroundColor: profileBannerColor}}
                    title={activeColorName}
                  />
                  <button
                    type="button"
                    aria-label="Next Banner Color"
                    onClick={() => {
                      onUiClick();
                      onCycleBannerColor(1);
                    }}
                    className="eoc-cp-arrow-btn"
                  >
                    <ChevronRight className="h-[65%] w-[65%]" />
                  </button>
                  <span
                    className="hidden text-[clamp(10px,2vh,14px)] font-semibold text-[#4a3114] sm:inline"
                    style={{fontFamily: "'Crimson Pro', serif"}}
                  >
                    {activeColorName}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* PREVIEW BANNER KANAN (tanpa tiang CSS ganda — pakai tiang asli banner!) */}
          <div className="relative flex h-full max-h-[clamp(228px,67vh,450px)] w-[clamp(135px,21vw,250px)] shrink-0 flex-col items-center justify-center gap-[clamp(6px,1.5vh,12px)]">
            <div className="relative flex min-h-0 flex-1 items-center justify-center drop-shadow-[0_12px_20px_rgba(0,0,0,0.78)]">
              <img
                src={selectedBannerSrc}
                alt={`Selected ${selectedBannerDef.label} banner preview`}
                draggable={false}
                decoding="async"
                className="pointer-events-none block h-full max-h-[clamp(160px,51vh,340px)] w-auto max-w-full object-contain object-center"
              />
              {isCustomColor && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundColor: profileBannerColor,
                    opacity: 0.52,
                    mixBlendMode: 'color',
                    WebkitMaskImage: `url(${selectedBannerSrc})`,
                    WebkitMaskSize: 'contain',
                    WebkitMaskRepeat: 'no-repeat',
                    WebkitMaskPosition: 'center',
                    maskImage: `url(${selectedBannerSrc})`,
                    maskSize: 'contain',
                    maskRepeat: 'no-repeat',
                    maskPosition: 'center',
                  }}
                />
              )}
            </div>

            {/* PITA LABEL: "Preview" */}
            <div className="pointer-events-none relative flex h-[clamp(30px,8.6vh,48px)] w-[clamp(124px,16vw,210px)] shrink-0 items-center justify-center">
              <img
                src={RIBBON_URL}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="h-full w-full object-fill drop-shadow-[0_5px_10px_rgba(0,0,0,0.75)]"
              />
              <span
                className="absolute inset-0 flex items-center justify-center px-5 text-[clamp(11px,2.4vh,17px)] font-extrabold tracking-[0.06em] text-[#241506]"
                style={{fontFamily: "'Cinzel', serif"}}
              >
                Preview
              </span>
            </div>

            {profileSavedToast && (
              <div className="absolute -bottom-[clamp(16px,3.8vh,24px)] left-1/2 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-[#5be38c]/60 bg-[#1B4E2A]/95 px-2.5 py-0.5 text-[clamp(9px,1.8vh,12px)] font-bold text-[#DCFCE4] shadow-lg">
                <Check className="h-3 w-3" />
                Profile Saved
              </div>
            )}
          </div>
        </div>

        {/* BARIS BAWAH: BACK & CREATE PROFILE / SAVE & CONTINUE */}
        <div className="mt-[clamp(6px,1.6vh,14px)] flex items-center justify-center gap-[clamp(14px,3vw,36px)]">
          <button
            type="button"
            onClick={() => {
              onUiClick();
              onBack();
            }}
            className="eoc-cp-action-btn h-[clamp(36px,10.2vh,58px)] w-[clamp(175px,24vw,290px)]"
          >
            <img
              src={ACTION_BTN_URL}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none h-full w-full object-fill"
            />
            <span
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 px-6 text-[clamp(11px,2.5vh,18px)] font-bold tracking-[0.06em] whitespace-nowrap text-[#f5e3b0] drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              <span>&#8592;</span>
              <span>Back</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onUiClick();
              onNext();
            }}
            className="eoc-cp-action-btn h-[clamp(36px,10.2vh,58px)] w-[clamp(210px,29vw,340px)]"
          >
            <img
              src={ACTION_BTN_URL}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none h-full w-full object-fill"
            />
            <span
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 px-7 text-[clamp(10px,2.3vh,16px)] font-bold tracking-[0.04em] whitespace-nowrap text-[#fce7a6] drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]"
              style={{fontFamily: "'Cinzel', serif"}}
            >
              <Check className="h-[1em] w-[1em] shrink-0 text-[#f5c84c]" />
              <span>{isCreateMode ? 'Create Profile' : 'Save & Continue'}</span>
            </span>
          </button>
        </div>
      </main>
    </div>
  );
};
