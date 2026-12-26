import {forwardRef, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowLeft,
  Award,
  Clock,
  FolderOpen,
  Hourglass,
  LogOut,
  RotateCcw,
  RotateCw,
  Save,
  ScrollText,
  Settings,
  Swords,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  LOADING_TIPS,
  formatDuration,
  getMapById,
  getTrailMissionById,
  type BuildCategory,
  type BuildingType,
  type CommandStance,
  type ExtremePowerId,
  type FactionId,
  type GameSpeed,
  type IsoHudSnapshot,
  type MapId,
  type PlayMode,
  type PlayerSlotConfig,
  type RationLevelId,
  type SkirmishConfig,
  type StartCondition,
  type TaxRateId,
  type ToolMode,
  type TradeResource,
  type UnitType,
  type WeaponType,
} from './isoData';
import {
  DEFAULT_GAME_OPTIONS,
  consumeProfileSkipToken,
  createCommanderProfile,
  deleteSavedBattle,
  deleteCommanderProfile,
  loadProfileSaves,
  loadProfilesStore,
  recordProfileMatchResult,
  saveBattleForProfile,
  setActiveProfile,
  updateProfileIdentity,
  updateProfileOptions,
  type CommanderProfile,
  type GameOptions,
  type SavedBattleRecord,
} from './gameProfiles';
import type {IsoCrusaderEngine} from './IsoCrusaderEngine';
import {SoundFX} from './SoundFX';
import {ExtremeTrail50View} from './ExtremeTrail50View';
import {IsoGameHUD, type HudOverlayPanel} from './IsoGameHUD';
import {
  BANNER_COLORS,
  BannerShieldSvg,
  DesertCitadelBackdrop,
  EmpireTitleLogo,
  OrnateHeaderPlaque,
  type BannerSymbolId,
  type KingdomCardId,
} from './MedievalUI';
import {NewGameWizard, type MapSizeLabel, type WizardStep} from './NewGameWizard';
import type {MapSceneStyle} from './MapSceneThumbnail';
import {
  SkirmishSetupView,
  type GameSpeedPreset,
  type SkirmishPlayerRow,
  type StartingResourcePreset,
  type TeamRulePreset,
  type TimeLimitPreset,
  type VictoryModePreset,
} from './SkirmishSetupView';
import {OptionsParchmentView} from './OptionsParchmentView';
import {AssetFrame, AssetHitbox, EOC_ASSETS} from './AssetFrame';
import {EmpireLoadingScreen} from './EmpireLoadingScreen';
import {EmpireMainMenu} from './EmpireMainMenu';
import {preloadStageOneMenuAssets} from './assetPreloader';

type ModalStage =
  | 'boot'
  | 'menu'
  | 'wizard'
  | 'load'
  | 'options'
  | 'credits'
  | 'lobby'
  | 'trail'
  | 'loading'
  | 'playing'
  | 'victory'
  | 'defeat';

interface IsoGameModalProps {
  onClose: () => void;
}

const STANDALONE_OPTIONS_KEY = 'empire_of_crowns_global_options_v1';

function loadStandaloneOptions(): GameOptions {
  if (typeof window === 'undefined') return {...DEFAULT_GAME_OPTIONS};
  try {
    const raw = window.localStorage.getItem(STANDALONE_OPTIONS_KEY);
    if (!raw) return {...DEFAULT_GAME_OPTIONS};
    const p = JSON.parse(raw) as Partial<GameOptions>;
    return {...DEFAULT_GAME_OPTIONS, ...p};
  } catch {
    return {...DEFAULT_GAME_OPTIONS};
  }
}

function saveStandaloneOptions(opts: GameOptions): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STANDALONE_OPTIONS_KEY, JSON.stringify(opts));
  } catch {
    // ignore quota errors
  }
}

function detectMobilePortrait(): boolean {
  if (typeof window === 'undefined') return false;
  const isPortrait = window.innerHeight > window.innerWidth;
  const isTouchLike =
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  return isPortrait && isTouchLike;
}

function exitFullscreenAndOrientation(): void {
  try {
    const orientation = screen.orientation as unknown as {unlock?: () => void};
    orientation?.unlock?.();
  } catch {
    // ignore unsupported orientation API
  }
  try {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    }
  } catch {
    // ignore unsupported fullscreen API
  }
}

function createInitial8Rows(): SkirmishPlayerRow[] {
  return [
    {slotIndex: 0, type: 'human', lordId: 'emir_tariq', team: 1, difficulty: 'Normal'},
    {slotIndex: 1, type: 'ai', lordId: 'the_jackal', team: 2, difficulty: 'Hard'},
    {slotIndex: 2, type: 'ai', lordId: 'emir_tariq', team: 3, difficulty: 'Normal'},
    {slotIndex: 3, type: 'ai', lordId: 'lady_valeria', team: 4, difficulty: 'Easy'},
    {slotIndex: 4, type: 'empty', lordId: 'lord_vane', team: 1, difficulty: 'Normal'},
    {slotIndex: 5, type: 'empty', lordId: 'kaelen_mason', team: 2, difficulty: 'Normal'},
    {slotIndex: 6, type: 'empty', lordId: 'malakor', team: 3, difficulty: 'Hard'},
    {slotIndex: 7, type: 'empty', lordId: 'the_jackal', team: 4, difficulty: 'Easy'},
  ];
}

function speedPresetToGameSpeed(p: GameSpeedPreset): GameSpeed {
  if (p === 'Slow') return 0.5;
  if (p === 'Fast') return 1.5;
  if (p === 'Very Fast') return 2;
  return 1;
}

function resPresetToCondition(p: StartingResourcePreset): {
  condition: StartCondition;
  startingGold?: number;
} {
  if (p === 'Low') return {condition: 'standard', startingGold: 500};
  if (p === 'High') return {condition: 'crusader', startingGold: 2800};
  if (p === 'Deathmatch') return {condition: 'deathmatch'};
  return {condition: 'crusader'};
}

export const IsoGameModal = forwardRef<HTMLDivElement, IsoGameModalProps>(function IsoGameModal(
  {onClose},
  forwardedRef,
) {
  const localContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IsoCrusaderEngine | null>(null);
  const bootStartedRef = useRef<boolean>(false);
  const activeConfigRef = useRef<SkirmishConfig | null>(null);
  const menuSfxRef = useRef<SoundFX | null>(null);
  const recordedOutcomeRef = useRef<boolean>(false);

  const setContainerRefs = (node: HTMLDivElement | null) => {
    localContainerRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };

  // Profile store state
  const [profiles, setProfiles] = useState<CommanderProfile[]>(() => loadProfilesStore().profiles);
  const [activeProfileId, setActiveProfileIdState] = useState<string | null>(
    () => loadProfilesStore().activeProfileId,
  );
  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null;
  const activeProfileIdRef = useRef<string | null>(activeProfileId);
  useEffect(() => {
    activeProfileIdRef.current = activeProfile?.id ?? null;
  }, [activeProfile]);

  const [standaloneOptions, setStandaloneOptions] = useState<GameOptions>(() =>
    loadStandaloneOptions(),
  );
  const activeOptions: GameOptions = activeProfile?.options ?? standaloneOptions;

  // Profile form state (with 12 heraldic banners!)
  const [profileNameInput, setProfileNameInput] = useState('Player');
  const [profileBannerId, setProfileBannerId] = useState<BannerSymbolId>('crown');
  const [profileBannerColor, setProfileBannerColor] = useState<string>(BANNER_COLORS[0].hex);
  const [creatingNewProfile, setCreatingNewProfile] = useState(false);
  const [profileReturnStage, setProfileReturnStage] = useState<'menu' | 'options'>('menu');
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  // Saves list
  const [savedBattles, setSavedBattles] = useState<SavedBattleRecord[]>(() =>
    activeProfile ? loadProfileSaves(activeProfile.id) : [],
  );
  useEffect(() => {
    setSavedBattles(activeProfile ? loadProfileSaves(activeProfile.id) : []);
  }, [activeProfile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Navigation stage & wizard state
  const [stage, setStage] = useState<ModalStage>('boot');
  const [wizardStep, setWizardStep] = useState<WizardStep>('mode');
  const [selectedMode, setSelectedMode] = useState<PlayMode>('skirmish');
  const [selectedKingdomId, setSelectedKingdomId] = useState<KingdomCardId>('royal_empire');
  const [playerFaction, setPlayerFaction] = useState<FactionId>('aurelian');
  const [selectedMapStyle, setSelectedMapStyle] = useState<MapSceneStyle>('oasis_fortress');
  const [mapId, setMapId] = useState<MapId>('twin_oasis');
  const [mapSizeLabel, setMapSizeLabel] = useState<MapSizeLabel>('Large');

  // 8-player Skirmish Setup state
  const [skirmishRows, setSkirmishRows] = useState<SkirmishPlayerRow[]>(() => createInitial8Rows());
  const [startingRes, setStartingRes] = useState<StartingResourcePreset>('Normal');
  const [speedPreset, setSpeedPreset] = useState<GameSpeedPreset>('Normal');
  const [victoryMode, setVictoryMode] = useState<VictoryModePreset>('Conquest');
  const [timeLimit, setTimeLimit] = useState<TimeLimitPreset>('None');
  const [teamRule, setTeamRule] = useState<TeamRulePreset>('none');
  const [allowAllies, setAllowAllies] = useState(false);
  const [peaceTimeSec, setPeaceTimeSec] = useState<0 | 120 | 300>(120);
  const [aiGoldMultiplier, setAiGoldMultiplier] = useState<1 | 1.5 | 2 | 3>(1);

  // Boot & Pre-Battle Loading state
  const [bootProgress, setBootProgress] = useState(0);
  const [bootLabel, setBootLabel] = useState('Preparing Loading Screen...');
  const [bootFading, setBootFading] = useState(false);
  const [bootScreenReady, setBootScreenReady] = useState(false);
  const [bootFailedAssets, setBootFailedAssets] = useState<Array<{key: string; label: string; url: string}>>([]);
  const [bootRetryNonce, setBootRetryNonce] = useState(0);
  const [loadPercent, setLoadPercent] = useState(0);
  const [loadLabel, setLoadLabel] = useState('Generating Battlefield...');
  const [loadMatchupLabel, setLoadMatchupLabel] = useState('Desert Siege');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);
  const [hourglassText, setHourglassText] = useState<string | null>(null);
  const [battleFadeKey, setBattleFadeKey] = useState(0);
  const [showFadeOverlay, setShowFadeOverlay] = useState(false);

  // Active Match HUD state
  const [snapshot, setSnapshot] = useState<IsoHudSnapshot | null>(null);
  const [showPauseMenu, setShowPauseMenu] = useState(false);
  const [pauseSubPanel, setPauseSubPanel] = useState<'main' | 'load'>('main');
  const [hudPanel, setHudPanel] = useState<HudOverlayPanel>('none');
  const [hudCategory, setHudCategory] = useState<BuildCategory>('castle');
  const hudPanelRef = useRef<HudOverlayPanel>('none');
  useEffect(() => {
    hudPanelRef.current = hudPanel;
  }, [hudPanel]);

  const [isMobilePortrait, setIsMobilePortrait] = useState<boolean>(() => detectMobilePortrait());
  const [allowPortraitOverride, setAllowPortraitOverride] = useState(false);

  const getMenuSfx = () => {
    if (!menuSfxRef.current) {
      menuSfxRef.current = new SoundFX();
    }
    menuSfxRef.current.setVolumes(
      activeOptions.musicVolume * activeOptions.masterVolume,
      activeOptions.sfxVolume * activeOptions.masterVolume,
    );
    return menuSfxRef.current;
  };

  const playClick = () => {
    const sfx = getMenuSfx();
    sfx.unlock();
    sfx.playMenuClick();
  };

  const playSlide = () => {
    const sfx = getMenuSfx();
    sfx.unlock();
    sfx.playMenuSlide();
  };

  const goStage = (next: ModalStage, slide = false) => {
    if (slide) playSlide();
    else playClick();
    setStage(next);
  };

  // Lock body scroll & cleanup on unmount
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      engineRef.current?.dispose();
      engineRef.current = null;
      menuSfxRef.current?.stopAmbientMusic();
      exitFullscreenAndOrientation();
    };
  }, []);

  useEffect(() => {
    const onCheck = () => setIsMobilePortrait(detectMobilePortrait());
    window.addEventListener('resize', onCheck);
    window.addEventListener('orientationchange', onCheck);
    return () => {
      window.removeEventListener('resize', onCheck);
      window.removeEventListener('orientationchange', onCheck);
    };
  }, []);

  // Rotate tactical tips during both loading screens
  useEffect(() => {
    if (stage !== 'loading' && stage !== 'boot') return;
    const id = window.setInterval(() => {
      setTipIndex((p) => (p + 1) % LOADING_TIPS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [stage]);

  // STAGE 1 — Initial UI Loading ONLY (Loading Screen first, then all 7 menu UI images).
  // Strictly EXCLUDES gameplay engine, sprite atlas, terrain, buildings, and unit assets.
  useEffect(() => {
    if (!bootScreenReady) return;
    if (bootStartedRef.current && bootRetryNonce === 0) return;
    bootStartedRef.current = true;

    let active = true;
    const raf = () => new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    const BOOT_MIN_DISPLAY_MS = 2500; // Set ke 0 nanti kalau mau instan di produksi

    const runStageOneUiBoot = async () => {
      const startedAt = performance.now();
      let realPct = 5;
      let latestLabel = "Preparing fonts & menu interface...";
      let realDone = false;
      let hasError = false;
      let hasExistingProfile = true;

      setBootFailedAssets([]);
      setBootProgress(0);
      setBootLabel(latestLabel);

      // Update bar mulus tanpa pernah mendahului progress load asli
      const pumpProgress = () => {
        if (!active || hasError) return;
        const elapsed = performance.now() - startedAt;
        const timePct = BOOT_MIN_DISPLAY_MS > 0
          ? Math.min(99, Math.round((elapsed / BOOT_MIN_DISPLAY_MS) * 100))
          : 100;
        const shownPct = Math.min(realPct, timePct);
        setBootProgress(shownPct);
        setBootLabel(latestLabel);
      };

      const ticker = window.setInterval(pumpProgress, 60);

      try {
        // 1. Tunggu font web (Cinzel / Crimson Pro) siap
        await Promise.race([
          document.fonts?.ready ?? Promise.resolve(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 4000)),
        ]);
        if (!active) return;
        realPct = Math.max(realPct, 14);
        latestLabel = "Loading menu artwork...";
        await raf();

        // 2. Download & decode seluruh 7 artwork menu
        const result = await preloadStageOneMenuAssets(({loaded, total, lastLabel}) => {
          if (!active) return;
          realPct = Math.min(90, Math.max(14, Math.round(14 + (loaded / total) * 76)));
          latestLabel = `Loading ${lastLabel} (${loaded}/${total})...`;
        });
        if (!active) return;

        if (result.failed.length > 0) {
          hasError = true;
          window.clearInterval(ticker);
          setBootFailedAssets(result.failed);
          setBootLabel(`${result.failed.length} menu image(s) failed to load.`);
          return;
        }

        // 3. Init audio & commander profiles
        realPct = 96;
        latestLabel = "Initializing Audio & Commander Profiles...";
        await raf();

        try {
          const sfx = new SoundFX();
          menuSfxRef.current = sfx;
          const store = loadProfilesStore();
          setProfiles(store.profiles);
          setActiveProfileIdState(store.activeProfileId);
          hasExistingProfile = store.profiles.length > 0;
          const prof = store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0];
          const opts = prof?.options ?? loadStandaloneOptions();
          sfx.setVolumes(opts.musicVolume * opts.masterVolume, opts.sfxVolume * opts.masterVolume);
        } catch (err) {
          console.warn("[Empire of Crowns] Audio/profile init warning:", err);
        }

        realDone = true;
        realPct = 100;

        // Tunggu sisa durasi minimal (kalau load asli sudah lebih lama, langsung lanjut)
        const remaining = BOOT_MIN_DISPLAY_MS - (performance.now() - startedAt);
        if (remaining > 0) {
          latestLabel = "Finalizing Kingdom Interface...";
          await new Promise<void>((resolve) => window.setTimeout(resolve, remaining));
        }
        if (!active || !realDone) return;
      } finally {
        window.clearInterval(ticker);
      }

      if (!active) return;
      setBootProgress(100);
      setBootLabel("Ready!");
      await new Promise<void>((resolve) => window.setTimeout(resolve, 350));
      if (!active) return;

      setBootFading(true);
      window.setTimeout(() => {
        if (!active) return;
        if (!hasExistingProfile) {
          setCreatingNewProfile(true);
          setProfileReturnStage("menu");
          setWizardStep("profile");
          setStage("wizard");
        } else {
          setStage("menu");
        }
        setBootFading(false);
      }, 300);
    };

    void runStageOneUiBoot();
    return () => {
      active = false;
    };
  }, [bootScreenReady, bootRetryNonce]);

  const handleRetryStageOne = () => {
    setBootFailedAssets([]);
    setBootRetryNonce((n) => n + 1);
  };

  const handleContinueAfterStageOneError = () => {
    setBootFailedAssets([]);
    setBootProgress(100);
    setBootLabel('Ready!');
    setStage('menu');
  };

  useEffect(() => {
    if (stage === 'playing') {
      engineRef.current?.setPaused(showPauseMenu);
    }
  }, [showPauseMenu, stage]);

  const triggerBattleFadeIn = () => {
    setBattleFadeKey((k) => k + 1);
    setShowFadeOverlay(true);
    window.setTimeout(() => setShowFadeOverlay(false), 560);
  };

  const showHourglassThen = (message: string, fn: () => void | Promise<void>) => {
    getMenuSfx().playSaveTick();
    setHourglassText(message);
    window.setTimeout(() => {
      void Promise.resolve(fn()).finally(() => {
        setHourglassText(null);
      });
    }, 420);
  };

  const refreshProfileState = (store: ReturnType<typeof loadProfilesStore>) => {
    setProfiles(store.profiles);
    setActiveProfileIdState(store.activeProfileId);
  };

  // Real Pre-Battle Loading Screen #2
  const bootBattleEngine = async (
    config: SkirmishConfig,
    matchupBanner: string,
    restoreSave?: SavedBattleRecord,
    speedOverride?: GameSpeed,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    engineRef.current?.dispose();
    engineRef.current = null;
    recordedOutcomeRef.current = false;
    setSnapshot(null);
    setShowPauseMenu(false);
    setPauseSubPanel('main');
    setHudPanel('none');
    setHudCategory('castle');
    setLoadError(null);
    setLoadPercent(0);
    setLoadLabel('Generating Terrain & Oasis Shorelines...');
    setLoadMatchupLabel(matchupBanner);
    setStage('loading');

    try {
      const mod = await import('./IsoCrusaderEngine');
      const instance = new mod.IsoCrusaderEngine(
        canvas,
        config,
        (next) => {
          if (engineRef.current !== instance) return;
          setSnapshot(next);
          if (next.phase === 'victory' || next.phase === 'defeat') {
            if (!recordedOutcomeRef.current && activeProfileIdRef.current) {
              recordedOutcomeRef.current = true;
              refreshProfileState(
                recordProfileMatchResult(
                  activeProfileIdRef.current,
                  config.playerFaction,
                  next.phase === 'victory',
                  next.matchSummary?.elapsedSeconds ?? next.elapsedSeconds,
                  config.trailMissionId,
                ),
              );
            }
            setStage(next.phase);
          }
        },
        {
          onOpenBuildingPanel: (panel) => {
            if (engineRef.current !== instance) return;
            if (panel === 'military') {
              setHudCategory('military');
              setHudPanel('none');
            } else if (panel === 'armory') {
              setHudCategory('armory');
              setHudPanel('none');
            } else {
              setHudPanel(panel);
            }
          },
          onCancelUi: () => {
            if (engineRef.current !== instance) return false;
            if (hudPanelRef.current !== 'none') {
              setHudPanel('none');
              return true;
            }
            return false;
          },
        },
        {
          // Stage 2 ALWAYS loads gameplay sprite atlas & textures fresh during gameplay loading
          prewarmedAtlas: null,
          prewarmedMapId: null,
          ownsAtlas: true,
        },
      );

      engineRef.current = instance;
      activeConfigRef.current = config;

      instance.setAudioVolumes(
        activeOptions.musicVolume * activeOptions.masterVolume,
        activeOptions.sfxVolume * activeOptions.masterVolume,
      );
      instance.setGraphicsQuality(activeOptions.graphicsQuality);
      instance.setGameSpeed(speedOverride ?? activeOptions.defaultSpeed);

      await instance.init((percent, label) => {
        if (engineRef.current !== instance) return;
        setLoadPercent(percent);
        setLoadLabel(label);
      });

      if (engineRef.current !== instance) {
        instance.dispose();
        return;
      }

      if (restoreSave) {
        instance.importSaveState(restoreSave.state);
        instance.enterBattlefield({startMusic: true, skipResetTime: true});
      } else {
        instance.enterBattlefield({startMusic: true});
      }
      setLoadPercent(100);
      setLoadLabel('Ready!');
      await new Promise<void>((resolve) => window.setTimeout(resolve, 350));
      if (engineRef.current !== instance) {
        instance.dispose();
        return;
      }
      setStage('playing');
      triggerBattleFadeIn();
    } catch (err) {
      console.error('[Empire of Crowns] Isometric Canvas init failed:', err);
      const detail = err instanceof Error ? err.stack || err.message : String(err);
      setLoadError(detail);
    }
  };

  const handleReturnToMenu = () => {
    playSlide();
    engineRef.current?.dispose();
    engineRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#0F1E36';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
    setSnapshot(null);
    setShowPauseMenu(false);
    setPauseSubPanel('main');
    setHudPanel('none');
    setHudCategory('castle');
    recordedOutcomeRef.current = false;
    setStage('menu');
  };

  const handleExitToPortfolio = () => {
    playClick();
    engineRef.current?.dispose();
    engineRef.current = null;
    menuSfxRef.current?.stopAmbientMusic();
    exitFullscreenAndOrientation();
    onClose();
  };

  // Wizard Helpers
  const syncProfileFormFrom = (profile: CommanderProfile | null) => {
    if (profile) {
      setCreatingNewProfile(false);
      setProfileNameInput(profile.name);
      setProfileBannerId(profile.bannerId ?? 'crown');
      setProfileBannerColor(profile.bannerColorHex ?? profile.shieldColorHex ?? BANNER_COLORS[0].hex);
    } else {
      setCreatingNewProfile(true);
      setProfileNameInput('Player');
      setProfileBannerId('crown');
      setProfileBannerColor(BANNER_COLORS[0].hex);
    }
  };

  const openNewGameWizard = () => {
    playSlide();
    setSelectedMode('skirmish');
    syncProfileFormFrom(activeProfile);
    setWizardStep('mode');
    setStage('wizard');
  };

  const openProfileDirect = (returnTo: 'menu' | 'options' = 'menu') => {
    playSlide();
    syncProfileFormFrom(activeProfile);
    setProfileReturnStage(returnTo);
    setCreatingNewProfile(profiles.length === 0);
    setWizardStep('profile');
    setStage('wizard');
  };

  const flashProfileSaved = () => {
    setProfileSavedToast(true);
    window.setTimeout(() => setProfileSavedToast(false), 1200);
  };

  const handleChooseModeAndAdvance = (mode: PlayMode) => {
    setSelectedMode(mode);
    if (mode === 'skirmish') {
      setStage('lobby');
    } else if (mode === 'trail') {
      setStage('trail');
    } else {
      setWizardStep('map');
    }
  };

  const handleWizardNext = () => {
    if (wizardStep === 'profile') {
      if (!creatingNewProfile && activeProfile) {
        refreshProfileState(
          updateProfileIdentity(activeProfile.id, {
            name: profileNameInput || activeProfile.name,
            shieldColorHex: profileBannerColor,
            bannerId: profileBannerId,
            bannerColorHex: profileBannerColor,
          }),
        );
      } else {
        const {store} = createCommanderProfile(
          profileNameInput || 'Player',
          'player',
          profileBannerColor,
          profileBannerId,
          profileBannerColor,
        );
        refreshProfileState(store);
        setCreatingNewProfile(false);
      }
      flashProfileSaved();
      setStage(profileReturnStage);
      return;
    }
    if (wizardStep === 'kingdom') {
      if (selectedMode === 'trail') {
        setStage('trail');
      } else {
        setWizardStep('map');
      }
      return;
    }
    if (wizardStep === 'map' && selectedMode === 'skirmish') {
      setStage('lobby');
    }
  };

  const handleWizardBack = () => {
    if (wizardStep === 'mode') setStage('menu');
    else if (wizardStep === 'profile') setStage(profileReturnStage);
    else if (wizardStep === 'kingdom') setWizardStep('mode');
    else if (wizardStep === 'map') setWizardStep('mode');
  };

  // Options Apply Handler (persists + applies brightness/audio/fullscreen live!)
  const handleApplyOptions = (next: GameOptions) => {
    if (activeProfile) {
      refreshProfileState(updateProfileOptions(activeProfile.id, next));
    } else {
      saveStandaloneOptions(next);
      setStandaloneOptions(next);
    }
    getMenuSfx().setVolumes(next.musicVolume * next.masterVolume, next.sfxVolume * next.masterVolume);
    engineRef.current?.setAudioVolumes(
      next.musicVolume * next.masterVolume,
      next.sfxVolume * next.masterVolume,
    );
    engineRef.current?.setGraphicsQuality(next.graphicsQuality);
    engineRef.current?.setGameSpeed(next.defaultSpeed);
    try {
      if (next.fullscreen && !document.fullscreenElement) {
        void localContainerRef.current?.requestFullscreen?.().catch(() => {});
      } else if (!next.fullscreen && document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // ignore unsupported fullscreen API
    }
    setStage('menu');
  };

  // Save / Load match handlers
  const handleSaveActiveMatch = () => {
    if (!engineRef.current || !activeConfigRef.current || !activeProfile) return;
    showHourglassThen('Saving Battlefield...', () => {
      const engine = engineRef.current;
      const cfg = activeConfigRef.current;
      if (!engine || !cfg) return;
      const mapDef = getMapById(cfg.mapId);
      const savedState = engine.exportSaveState();
      const humanSlot = savedState.slots[savedState.humanSlotIndex] ?? savedState.slots[0];
      const title =
        cfg.playMode === 'trail' && cfg.trailMissionId
          ? getTrailMissionById(cfg.trailMissionId).name
          : cfg.playMode === 'freebuild'
            ? `Builder · ${mapDef.name}`
            : `Skirmish · ${mapDef.name}`;
      const record: SavedBattleRecord = {
        id: `sav_${Date.now()}`,
        profileId: activeProfile.id,
        title,
        mapId: cfg.mapId,
        mapName: mapDef.name,
        playMode: cfg.playMode,
        trailMissionId: cfg.trailMissionId,
        savedAt: Date.now(),
        elapsedSeconds: Math.round(savedState.elapsedTime),
        gold: Math.round(humanSlot?.resources.gold ?? 0),
        unitCount: savedState.units.filter((u) => u.slotIndex === savedState.humanSlotIndex).length,
        config: cfg,
        state: savedState,
      };
      setSavedBattles(saveBattleForProfile(record));
      setPauseSubPanel('main');
    });
  };

  const handleLoadSavedBattle = (record: SavedBattleRecord) => {
    showHourglassThen('Loading Battlefield...', async () => {
      const mapDef = getMapById(record.mapId);
      await bootBattleEngine(record.config, `Resuming · ${mapDef.name}`, record);
    });
  };

  const handleDeleteSavedBattle = (saveId: string) => {
    if (!activeProfile) return;
    playClick();
    setSavedBattles(deleteSavedBattle(activeProfile.id, saveId));
  };

  // Launch Match from 8-Player Skirmish Setup (folds active up to 4 Keep spawns cleanly)
  const handleStartSkirmish = async () => {
    const humanRow = skirmishRows.find((r) => r.type === 'human') ?? skirmishRows[0];
    const mappedSlots: PlayerSlotConfig[] = skirmishRows.map((row) => {
      if (row.type === 'human') {
        return {
          slotIndex: row.slotIndex,
          enabled: true,
          isHuman: true,
          team: teamRule === 'none' ? 1 : row.team,
          factionId: playerFaction,
        };
      }
      if (row.type === 'empty') {
        return {
          slotIndex: row.slotIndex,
          enabled: false,
          isHuman: false,
          team: row.team,
          lordId: row.lordId,
        };
      }
      const slotTeam =
        teamRule === 'none'
          ? ((row.slotIndex + 1) as 1 | 2 | 3 | 4)
          : teamRule === 'fixed'
            ? ((row.slotIndex % 2 === 0 ? 1 : 2) as 1 | 2)
            : row.team;
      return {
        slotIndex: row.slotIndex,
        enabled: true,
        isHuman: false,
        team: slotTeam,
        lordId: row.lordId,
        difficulty: row.difficulty,
      };
    });

    const humanTeam = mappedSlots[humanRow.slotIndex]?.team ?? 1;
    if (!mappedSlots.some((s) => !s.isHuman && s.enabled && s.team !== humanTeam)) {
      const fallbackIdx = humanRow.slotIndex === 1 ? 0 : 1;
      mappedSlots[fallbackIdx] = {
        slotIndex: fallbackIdx,
        enabled: true,
        isHuman: false,
        team: humanTeam === 1 ? 2 : 1,
        lordId: skirmishRows[fallbackIdx]?.lordId ?? 'emir_tariq',
        difficulty: skirmishRows[fallbackIdx]?.difficulty ?? 'Normal',
      };
    }

    const resCfg = resPresetToCondition(startingRes);
    const chosenMapId: MapId = mapId;

    const baseHumanGold =
      resCfg.startingGold ??
      (resCfg.condition === 'deathmatch' ? 3500 : resCfg.condition === 'crusader' ? 1000 : 280);
    const timeLimitSec =
      timeLimit === '30 min' ? 1800 : timeLimit === '60 min' ? 3600 : timeLimit === '90 min' ? 5400 : undefined;

    const desired: SkirmishConfig = {
      playMode: 'skirmish',
      mapId: chosenMapId,
      playerFaction,
      startCondition: resCfg.condition,
      startingGold: baseHumanGold,
      aiStartingGold: Math.round(baseHumanGold * aiGoldMultiplier),
      peaceTimeSec,
      timeLimitSec,
      slots: mappedSlots,
    };
    await bootBattleEngine(
      desired,
      `Skirmish · ${getMapById(chosenMapId).name}`,
      undefined,
      speedPresetToGameSpeed(speedPreset),
    );
  };

  const handleStartTrailMission = async (missionId: number) => {
    const m = getTrailMissionById(missionId);
    const missionSlots: PlayerSlotConfig[] = [
      {slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction},
      {slotIndex: 1, enabled: false, isHuman: false, team: 2, lordId: 'the_jackal'},
      {slotIndex: 2, enabled: false, isHuman: false, team: 2, lordId: 'emir_tariq'},
      {slotIndex: 3, enabled: false, isHuman: false, team: 2, lordId: 'lord_vane'},
    ];
    for (const ally of m.allies ?? []) {
      missionSlots[ally.slotIndex] = {
        slotIndex: ally.slotIndex,
        enabled: true,
        isHuman: false,
        team: 1,
        lordId: ally.lordId,
      };
    }
    for (const en of m.enemies) {
      missionSlots[en.slotIndex] = {
        slotIndex: en.slotIndex,
        enabled: true,
        isHuman: false,
        team: en.team,
        lordId: en.lordId,
      };
    }
    const desired: SkirmishConfig = {
      playMode: 'trail',
      mapId: m.mapId,
      playerFaction,
      startCondition: m.startCondition,
      peaceTimeSec: m.peaceTimeSec,
      startingGold: m.startingGold,
      slots: missionSlots,
      trailMissionId: m.id,
    };
    await bootBattleEngine(desired, `Mission ${m.id} · ${m.matchupLabel} · ${getMapById(m.mapId).name}`);
  };

  const handleStartFreeBuild = async () => {
    const chosenMapId: MapId = mapId;
    const desired: SkirmishConfig = {
      playMode: 'freebuild',
      mapId: chosenMapId,
      playerFaction,
      startCondition: 'deathmatch',
      peaceTimeSec: 0,
      slots: [{slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction}],
    };
    await bootBattleEngine(desired, `Castle Builder · ${getMapById(chosenMapId).name}`);
  };

  const handleSkipMission = (missionId: number) => {
    if (!activeProfile) return;
    refreshProfileState(consumeProfileSkipToken(activeProfile.id, missionId));
  };

  const handleRetryCurrent = async () => {
    playClick();
    if (activeConfigRef.current) {
      const cfg = activeConfigRef.current;
      await bootBattleEngine(cfg, `${getMapById(cfg.mapId).name}`);
    }
  };

  const showPortraitGuard = isMobilePortrait && !allowPortraitOverride;
  const activeStats = activeProfile?.stats ?? {
    matchesWon: 0,
    matchesPlayed: 0,
    fastestVictorySeconds: null,
    winsByFaction: {},
  };
  const activeTrail = activeProfile?.trailProgress ?? {
    unlockedMission: 1,
    completedMissions: [],
    skipTokens: 2,
  };

  const modalContent = (
    <div
      ref={setContainerRefs}
      role="dialog"
      aria-modal="true"
      aria-label="Empire of Crowns Desert Siege RTS"
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-[9999] h-dvh w-screen overflow-hidden select-none bg-[#0F1E36] text-[#FAF8F3]"
    >
      {/* Always-mounted full-size HTML5 2D Isometric Canvas (live Brightness CSS filter!) */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block h-full w-full touch-none outline-none"
        style={{filter: `brightness(${activeOptions.brightness / 100})`}}
      />

      {/* SMOOTH FADE-IN AFTER PRE-BATTLE LOADING */}
      {showFadeOverlay && (
        <div
          key={battleFadeKey}
          className="sh-battle-fade-overlay pointer-events-none fixed inset-0 z-[45] bg-[#0F1E36]"
        />
      )}

      {/* ACTIVE STRONGHOLD HUD */}
      {snapshot && stage === 'playing' && (
        <IsoGameHUD
          snapshot={snapshot}
          openPanel={hudPanel}
          onChangeOpenPanel={setHudPanel}
          category={hudCategory}
          onChangeCategory={setHudCategory}
          onBindMinimap={(c) => engineRef.current?.setMinimapCanvas(c)}
          onJumpMinimap={(nx, ny) => engineRef.current?.jumpCameraFromMinimap(nx, ny)}
          onSelectBuild={(t: BuildingType | null) => engineRef.current?.selectBuild(t)}
          onSetToolMode={(m: ToolMode) => engineRef.current?.setToolMode(m)}
          onSelectPower={(id: ExtremePowerId | null) => engineRef.current?.selectPower(id)}
          onRecruitUnit={(t: UnitType, qty: 1 | 5) => engineRef.current?.recruitUnit(t, qty)}
          onSetStance={(s: CommandStance) => engineRef.current?.setStance(s)}
          onSelectAllArmy={() => engineRef.current?.selectAllArmy()}
          onSelectNearby={() => engineRef.current?.selectNearby()}
          onSelectArchers={() => engineRef.current?.selectArchers()}
          onSetTaxRate={(id: TaxRateId) => engineRef.current?.setTaxRate(id)}
          onSetRationLevel={(id: RationLevelId) => engineRef.current?.setRationLevel(id)}
          onTradeResource={(res: TradeResource, act: 'buy' | 'sell') =>
            engineRef.current?.tradeResource(res, act)
          }
          onTradeWeapon={(weapon: WeaponType, act: 'buy' | 'sell') =>
            engineRef.current?.tradeWeapon(weapon, act)
          }
          onZoom={(d) => engineRef.current?.adjustZoom(d)}
          onSetGameSpeed={(sp) => {
            playClick();
            engineRef.current?.setGameSpeed(sp);
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onRequestExit={() => {
            playSlide();
            setPauseSubPanel('main');
            setShowPauseMenu(true);
          }}
        />
      )}

      {/* ============================================================
          SCREEN 1: REAL LOADING SCREEN #1 (Portfolio -> Game Main Menu)
          Uses exact uploaded All_loading_screen_7b51bf01.png verbatim
          ============================================================ */}
      {stage === 'boot' && (
        <EmpireLoadingScreen
          progress={bootProgress}
          statusLabel={bootLabel}
          tip={LOADING_TIPS[tipIndex]}
          zIndexClass="z-30"
          onReady={() => setBootScreenReady(true)}
          className={`transition-opacity duration-300 ${bootFading ? 'opacity-0' : 'opacity-100'}`}
        >
          {bootFailedAssets.length > 0 && (
            <div className="absolute top-1/2 left-1/2 z-40 w-[min(420px,88%)] -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-[#D4A449]/90 bg-[#1B1209]/95 p-4 text-center shadow-[0_10px_36px_rgba(0,0,0,0.85)]">
              <p className="eoc-font-display text-sm font-bold text-[#F7DC8C]">
                Menu Artwork Load Failed
              </p>
              <p className="eoc-font-body mt-1 text-xs text-[#E8D2A1]">
                Failed: {bootFailedAssets.map((a) => a.label).join(', ')}
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRetryStageOne}
                  className="eoc-btn-gold eoc-font-display inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-extrabold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={handleContinueAfterStageOneError}
                  className="eoc-btn-dark eoc-font-display cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-bold"
                >
                  Continue Anyway
                </button>
              </div>
            </div>
          )}
        </EmpireLoadingScreen>
      )}

      {/* ============================================================
          SCREEN 8: MAIN MENU (Exact uploaded main_menu_4e6c3b2d.png!)
          ============================================================ */}
      {stage === 'menu' && (
        <EmpireMainMenu
          onNewGame={openNewGameWizard}
          onLoadGame={() => goStage('load', true)}
          onOptions={() => goStage('options', true)}
          onCredits={() => goStage('credits', true)}
          onExit={handleExitToPortfolio}
          savedCount={savedBattles.length}
          profileBadge={
            activeProfile ? (
              <button
                type="button"
                onClick={() => openProfileDirect('menu')}
                title="Switch / Edit Commander Profile"
                className="eoc-ribbon-dark flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-left transition-colors hover:border-[#FFE08A]"
              >
                <BannerShieldSvg
                  symbol={activeProfile.bannerId ?? 'crown'}
                  colorHex={activeProfile.bannerColorHex ?? activeProfile.shieldColorHex}
                  className="h-4 w-3.5 shrink-0 sm:h-5 sm:w-4"
                />
                <span className="eoc-font-body max-w-[110px] truncate text-[clamp(10px,2vh,13px)] font-bold text-[#F5E4BA]">
                  {activeProfile.name}
                </span>
              </button>
            ) : undefined
          }
        />
      )}

      {/* SCREENS 2, 3, 4, 6: SELECT MODE -> CREATE PROFILE -> LORD SELECTION -> MAP SELECTION */}
      {stage === 'wizard' && (
        <NewGameWizard
          step={wizardStep}
          selectedMode={selectedMode}
          profiles={profiles}
          activeProfileId={activeProfile?.id ?? null}
          profileNameInput={profileNameInput}
          profileBannerId={profileBannerId}
          profileBannerColor={profileBannerColor}
          creatingNewProfile={creatingNewProfile}
          profileSavedToast={profileSavedToast}
          selectedKingdomId={selectedKingdomId}
          selectedMapStyle={selectedMapStyle}
          mapSizeLabel={mapSizeLabel}
          trailClearedCount={activeTrail.completedMissions.length}
          onChooseModeAndAdvance={handleChooseModeAndAdvance}
          onSelectExistingProfile={(id) => {
            const store = setActiveProfile(id);
            refreshProfileState(store);
            syncProfileFormFrom(store.profiles.find((p) => p.id === id) ?? null);
          }}
          onStartCreateNewProfile={() => {
            setCreatingNewProfile(true);
            setProfileNameInput('Player');
            setProfileBannerId('crown');
            setProfileBannerColor(BANNER_COLORS[0].hex);
          }}
          onDeleteProfile={(id) => {
            const store = deleteCommanderProfile(id);
            refreshProfileState(store);
            syncProfileFormFrom(
              store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0] ?? null,
            );
          }}
          onChangeProfileName={setProfileNameInput}
          onChangeBannerId={setProfileBannerId}
          onChangeBannerColor={setProfileBannerColor}
          onSelectKingdom={(kId, engineFacId) => {
            setSelectedKingdomId(kId);
            setPlayerFaction(engineFacId);
          }}
          onSelectShowcaseMap={(style, engineMapId) => {
            setSelectedMapStyle(style);
            setMapId(engineMapId);
          }}
          onChangeMapSizeLabel={setMapSizeLabel}
          onBack={handleWizardBack}
          onNext={handleWizardNext}
          onStartBuild={() => void handleStartFreeBuild()}
          onUiClick={playClick}
        />
      )}

      {/* SCREEN 7: 8-PLAYER SKIRMISH SETUP */}
      {stage === 'lobby' && (
        <SkirmishSetupView
          playerBannerId={activeProfile?.bannerId ?? profileBannerId}
          playerBannerColor={activeProfile?.bannerColorHex ?? profileBannerColor}
          selectedKingdomId={selectedKingdomId}
          rows={skirmishRows}
          selectedMapStyle={selectedMapStyle}
          mapSizeLabel={mapSizeLabel}
          startingRes={startingRes}
          speedPreset={speedPreset}
          victoryMode={victoryMode}
          timeLimit={timeLimit}
          teamRule={teamRule}
          allowAllies={allowAllies}
          onUpdateRow={(slotIndex, patch) => {
            setSkirmishRows((prev) =>
              prev.map((r) => (r.slotIndex === slotIndex ? {...r, ...patch} : r)),
            );
          }}
          onSelectShowcaseMap={(style, engineMapId) => {
            setSelectedMapStyle(style);
            setMapId(engineMapId);
          }}
          onChangeMapSize={setMapSizeLabel}
          onChangeStartingRes={setStartingRes}
          onChangeSpeed={setSpeedPreset}
          onChangeVictory={setVictoryMode}
          onChangeTimeLimit={setTimeLimit}
          onChangeTeamRule={setTeamRule}
          onChangeAllowAllies={setAllowAllies}
          peaceTimeSec={peaceTimeSec}
          onChangePeaceTime={setPeaceTimeSec}
          aiGoldMultiplier={aiGoldMultiplier}
          onChangeAiGoldMultiplier={setAiGoldMultiplier}
          onBack={() => {
            playSlide();
            setWizardStep('mode');
            setStage('wizard');
          }}
          onStartGame={() => void handleStartSkirmish()}
          onUiClick={playClick}
        />
      )}

      {/* 50-MISSION EXTREME TRAIL */}
      {stage === 'trail' && (
        <ExtremeTrail50View
          playerFaction={playerFaction}
          progress={activeTrail}
          stepBadge="New Game · Step 4 of 4"
          onBack={() => {
            playSlide();
            setWizardStep('mode');
            setStage('wizard');
          }}
          onExit={handleExitToPortfolio}
          onStartMission={(id) => void handleStartTrailMission(id)}
          onSkipMission={handleSkipMission}
          onUiClick={playClick}
        />
      )}

      {/* SCREEN 5: OPTIONS (Aged Parchment + Golden Sliders + Brightness CSS Filter!) */}
      {stage === 'options' && (
        <OptionsParchmentView
          options={activeOptions}
          onApply={handleApplyOptions}
          onBack={() => goStage('menu', true)}
          onUiClick={playClick}
          onEditProfile={() => openProfileDirect('options')}
        />
      )}

      {/* LOAD SAVED GAME (Clean custom artwork + live saved list when populated) */}
      {stage === 'load' && (
        <AssetFrame src="/assets/aistudio/load_game_clean.jpg" alt="Load Game" zIndexClass="z-30">
          {savedBattles.length > 0 && (
            <div
              className="absolute flex flex-col gap-[2%] overflow-y-auto rounded-[4px] p-[1.8%] text-[#231507]"
              style={{
                left: '15.6%',
                top: '32.6%',
                width: '68.8%',
                height: '47.2%',
                backgroundImage:
                  'linear-gradient(180deg, rgba(242,223,182,0.22) 0%, rgba(206,172,114,0.26) 100%), url(/assets/extracted/ui/lord_parchment_bg.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                boxShadow: 'inset 0 0 22px rgba(72,44,12,0.42)',
              }}
            >
              {savedBattles.map((sav) => (
                <div
                  key={sav.id}
                  className="eoc-parchment-inset flex shrink-0 items-center justify-between gap-2 rounded-md p-2"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadSavedBattle(sav)}
                    className="flex min-w-0 flex-1 cursor-pointer flex-col text-left"
                  >
                    <p className="eoc-font-display truncate text-[clamp(10px,1.25vw,15px)] font-extrabold text-[#211406]">
                      {sav.title}
                    </p>
                    <p className="eoc-font-body text-[clamp(8px,0.95vw,12px)] font-semibold text-[#54391A]">
                      {formatDuration(sav.elapsedSeconds)} · {sav.gold}G · {sav.unitCount} Troops ·{' '}
                      {new Date(sav.savedAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSavedBattle(sav)}
                    className="eoc-btn-crimson eoc-font-display shrink-0 cursor-pointer rounded px-3 py-1 text-[clamp(8px,0.95vw,11px)] font-bold"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    aria-label="Delete save"
                    onClick={() => handleDeleteSavedBattle(sav.id)}
                    className="shrink-0 cursor-pointer rounded bg-[#6E1F1A] p-1.5 text-[#F6E2CE] hover:bg-[#9E241C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <AssetHitbox
            aria-label="Back to Main Menu"
            title="Back"
            left="34.4%"
            top="85.6%"
            width="31.2%"
            height="10.6%"
            clipPath="polygon(4% 0%, 96% 0%, 100% 50%, 96% 100%, 4% 100%, 0% 50%)"
            onClick={() => goStage('menu', true)}
          />
        </AssetFrame>
      )}

      {/* CREDITS (Clean custom artwork + live player stats) */}
      {stage === 'credits' && (
        <AssetFrame src="/assets/aistudio/credits_clean.jpg" alt="Credits" zIndexClass="z-30">
          {/* Live stats patched cleanly over the bottom stat strip */}
          <div
            className="eoc-font-body pointer-events-none absolute flex items-center justify-center gap-[3.5%] text-[clamp(8px,1.2vw,16px)] font-extrabold text-[#2A1806]"
            style={{
              left: '27.5%',
              top: '68.8%',
              width: '45.0%',
              height: '7.6%',
              backgroundImage:
                'radial-gradient(ellipse at center, rgba(235,213,171,0.98) 0%, rgba(226,198,149,0.96) 72%, rgba(220,189,136,0.9) 100%)',
            }}
          >
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Trophy className="h-[1.05em] w-[1.05em] text-[#915E10]" />
              {activeStats.matchesWon} Wins
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Award className="h-[1.05em] w-[1.05em] text-[#915E10]" />
              {activeTrail.completedMissions.length}/50 Trail
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="h-[1.05em] w-[1.05em] text-[#915E10]" />
              {activeStats.fastestVictorySeconds !== null
                ? formatDuration(activeStats.fastestVictorySeconds)
                : '—'}
            </span>
          </div>

          <AssetHitbox
            aria-label="Back to Main Menu"
            title="Back to Main Menu"
            left="30.8%"
            top="84.5%"
            width="38.4%"
            height="11.6%"
            clipPath="polygon(4% 0%, 96% 0%, 100% 50%, 96% 100%, 4% 100%, 0% 50%)"
            onClick={() => goStage('menu', true)}
          />
        </AssetFrame>
      )}

      {/* ============================================================
          PRE-BATTLE LOADING SCREEN #2 (Start Game -> Isometric Battle)
          Uses exact uploaded All_loading_screen_7b51bf01.png verbatim
          ============================================================ */}
      {stage === 'loading' && (
        <EmpireLoadingScreen
          progress={loadPercent}
          statusLabel={loadLabel}
          tip={LOADING_TIPS[tipIndex]}
          matchupBadge={loadMatchupLabel}
          zIndexClass="z-40"
          hideProgress={Boolean(loadError)}
        >
          {loadError && (
            <div className="absolute top-1/2 left-1/2 z-40 w-[min(460px,90%)] -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-rose-400/65 bg-[#2A100E]/95 p-4 text-left shadow-2xl">
              <p className="eoc-font-display text-sm font-bold text-rose-200">Battlefield Load Error</p>
              <pre className="mt-1.5 max-h-32 overflow-auto whitespace-pre-wrap break-words rounded bg-black/45 p-2 font-mono text-[10px] text-rose-100/90">
                {loadError}
              </pre>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleRetryCurrent()}
                  className="eoc-btn-gold eoc-font-display inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-4 py-2 text-xs font-extrabold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={handleReturnToMenu}
                  className="eoc-btn-parchment eoc-font-display inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-bold"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Main Menu</span>
                </button>
              </div>
            </div>
          )}
        </EmpireLoadingScreen>
      )}

      {/* IN-GAME PAUSE / SAVE / LOAD MENU */}
      {showPauseMenu && stage === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1826]/72 p-2 backdrop-blur-[2px]">
          <div className="eoc-parchment-panel flex max-h-[calc(100dvh-16px)] w-full max-w-[360px] flex-col gap-1.5 overflow-y-auto rounded-lg p-3 text-center text-[#241608] sm:gap-2 sm:p-4">
            {pauseSubPanel === 'main' ? (
              <>
                <h3 className="eoc-font-display text-base font-extrabold sm:text-lg">
                  Battle Paused
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setShowPauseMenu(false);
                  }}
                  className="eoc-btn-gold eoc-font-display min-h-[34px] cursor-pointer rounded-md text-xs font-extrabold sm:text-sm"
                >
                  Resume Battle
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleSaveActiveMatch}
                    className="eoc-btn-dark eoc-font-display inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-md text-[11px] font-bold"
                  >
                    <Save className="h-3.5 w-3.5 text-[#F5C64E]" />
                    <span>Save Match</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSlide();
                      setPauseSubPanel('load');
                    }}
                    className="eoc-btn-dark eoc-font-display inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-md text-[11px] font-bold"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[#F5C64E]" />
                    <span>Load Match</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRetryCurrent()}
                  className="eoc-btn-parchment eoc-font-display inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={handleReturnToMenu}
                  className="eoc-btn-dark eoc-font-display min-h-[34px] cursor-pointer rounded-md text-xs font-bold"
                >
                  Main Menu
                </button>
                <button
                  type="button"
                  onClick={handleExitToPortfolio}
                  className="eoc-btn-crimson eoc-font-display min-h-[34px] cursor-pointer rounded-md text-xs font-bold"
                >
                  Exit to Portfolio
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-[#7E5B2B]/45 pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSlide();
                      setPauseSubPanel('main');
                    }}
                    className="eoc-btn-dark eoc-font-display cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold"
                  >
                    ← Back
                  </button>
                  <span className="eoc-font-display text-sm font-extrabold">Load Saved Match</span>
                  <span className="w-8" />
                </div>
                {savedBattles.length === 0 ? (
                  <p className="eoc-font-body py-4 text-xs text-[#543A1C]">No saved battles yet.</p>
                ) : (
                  <div className="flex max-h-[200px] flex-col gap-1 overflow-y-auto text-left">
                    {savedBattles.map((sav) => (
                      <button
                        key={sav.id}
                        type="button"
                        onClick={() => handleLoadSavedBattle(sav)}
                        className="eoc-parchment-inset flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 hover:border-[#D4962A]"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="eoc-font-display truncate text-[11px] font-extrabold">
                            {sav.title}
                          </p>
                          <p className="eoc-font-body text-[10px] font-semibold text-[#5B3D1B]">
                            {formatDuration(sav.elapsedSeconds)} · {sav.gold}G · {sav.unitCount} units
                          </p>
                        </div>
                        <span className="eoc-font-display shrink-0 text-[10px] font-extrabold text-[#7D1510]">
                          LOAD
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT OVERLAY (Appears after 1.5s crumbling Keep FX!) */}
      {(stage === 'victory' || stage === 'defeat') && snapshot?.matchSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1826]/78 p-2 backdrop-blur-[2px]">
          <div className="eoc-parchment-panel sh-end-modal flex max-h-[calc(100dvh-14px)] w-full max-w-[430px] flex-col items-center overflow-y-auto rounded-xl p-4 text-center text-[#241608] sm:p-6">
            <div className="mb-1.5 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#7E5B2B] bg-[#24180C] text-[#F5C64E] sm:h-14 sm:w-14">
              {stage === 'victory' ? (
                <Trophy className="h-6 w-6 sm:h-7 sm:w-7" />
              ) : (
                <X className="h-6 w-6 text-rose-400 sm:h-7 sm:w-7" />
              )}
            </div>
            <h2 className="eoc-font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              {stage === 'victory' ? 'VICTORY!' : 'DEFEAT'}
            </h2>
            {snapshot.matchSummary.isNewRecord && (
              <span className="mt-1 rounded-full bg-[#1C5631] px-3 py-0.5 text-[10.5px] font-bold text-[#D9FBE2]">
                New Fastest Record!
              </span>
            )}
            <div className="mt-3 grid w-full grid-cols-2 gap-1.5 text-xs sm:gap-2">
              <div className="eoc-parchment-inset rounded p-1.5 sm:p-2">
                <span className="eoc-font-body text-[#5E401C]">Time</span>
                <p className="eoc-font-display text-sm font-extrabold">
                  {formatDuration(snapshot.matchSummary.elapsedSeconds)}
                </p>
              </div>
              <div className="eoc-parchment-inset rounded p-1.5 sm:p-2">
                <span className="eoc-font-body text-[#5E401C]">Defeated</span>
                <p className="eoc-font-display text-sm font-extrabold">
                  {snapshot.matchSummary.enemiesDefeated}
                </p>
              </div>
              <div className="eoc-parchment-inset rounded p-1.5 sm:p-2">
                <span className="eoc-font-body text-[#5E401C]">Built</span>
                <p className="eoc-font-display text-sm font-extrabold">
                  {snapshot.matchSummary.buildingsConstructed}
                </p>
              </div>
              <div className="eoc-parchment-inset rounded p-1.5 sm:p-2">
                <span className="eoc-font-body text-[#5E401C]">Outposts</span>
                <p className="eoc-font-display text-sm font-extrabold">
                  {snapshot.matchSummary.outpostsCaptured}
                </p>
              </div>
            </div>
            <div className="mt-3 flex w-full gap-2 sm:mt-4">
              <button
                type="button"
                onClick={() => void handleRetryCurrent()}
                className="eoc-btn-crimson eoc-font-display flex-1 cursor-pointer rounded-md py-2 text-xs font-extrabold sm:text-sm"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={handleReturnToMenu}
                className="eoc-btn-dark eoc-font-display flex-1 cursor-pointer rounded-md py-2 text-xs font-bold sm:text-sm"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HOURGLASS (~420ms) SAVE / LOAD OVERLAY */}
      {hourglassText && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0F1826]/78 backdrop-blur-[2px]">
          <div className="eoc-parchment-panel flex flex-col items-center gap-2 rounded-xl px-7 py-5 text-center text-[#241608]">
            <Hourglass className="sh-hourglass-spin h-9 w-9 text-[#8B5A12]" strokeWidth={2.2} />
            <p className="eoc-font-display text-sm font-extrabold">{hourglassText}</p>
          </div>
        </div>
      )}

      {/* MOBILE PORTRAIT GUARD */}
      {showPortraitGuard && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#120D08]/96 p-6 text-center">
          <RotateCw
            className="mb-4 h-12 w-12 animate-spin text-[#F5C64E]"
            style={{animationDuration: '4s'}}
          />
          <h3 className="eoc-font-display text-xl font-bold text-[#F9F0D6]">
            Putar Ponsel ke Posisi Landscape ↻
          </h3>
          <p className="eoc-font-body mt-2 max-w-xs text-sm leading-relaxed text-[#E6CE9E]">
            Mode landscape memberi pandangan penuh atas medan perang 64×64 dan HUD kastil klasik.
          </p>
          <button
            type="button"
            onClick={() => setAllowPortraitOverride(true)}
            className="eoc-btn-dark eoc-font-display mt-5 cursor-pointer rounded-md px-5 py-2 text-xs font-bold"
          >
            Lanjut Portrait
          </button>
        </div>
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
});
