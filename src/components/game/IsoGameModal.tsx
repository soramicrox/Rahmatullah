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

    const runStageOneUiBoot = async () => {
      setBootFailedAssets([]);
      setBootProgress(12);
      setBootLabel('Preparing menu interface (0/7)...');
      await raf();

      const result = await preloadStageOneMenuAssets(({loaded, total, lastLabel}) => {
        if (!active) return;
        const pct = Math.min(92, Math.max(12, Math.round(12 + (loaded / total) * 80)));
        setBootProgress(pct);
        setBootLabel(`Loading ${lastLabel} (${loaded}/${total})...`);
      });

      if (!active) return;

      if (result.failed.length > 0) {
        setBootFailedAssets(result.failed);
        setBootLabel(`${result.failed.length} menu image(s) failed to load.`);
        return;
      }

      setBootProgress(96);
      setBootLabel('Initializing Audio & Commander Profiles...');
      await raf();

      try {
        const sfx = new SoundFX();
        menuSfxRef.current = sfx;
        const store = loadProfilesStore();
        setProfiles(store.profiles);
        setActiveProfileIdState(store.activeProfileId);
        const prof = store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0];
        const opts = prof?.options ?? loadStandaloneOptions();
        sfx.setVolumes(opts.musicVolume * opts.masterVolume, opts.sfxVolume * opts.masterVolume);
      } catch (err) {
        console.warn('[Empire of Crowns] Audio/profile init warning:', err);
      }

      if (!active) return;
      setBootProgress(100);
      setBootLabel('Ready!');
      await raf();
      if (!active) return;
      setBootFading(true);
      window.setTimeout(() => {
        if (!active) return;
        setStage('menu');
        setBootFading(false);
      }, 220);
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

  const openProfileDirect = () => {
    playSlide();
    syncProfileFormFrom(activeProfile);
    setWizardStep('profile');
    setStage('wizard');
  };

  const flashProfileSaved = () => {
    setProfileSavedToast(true);
    window.setTimeout(() => setProfileSavedToast(false), 1200);
  };

  const handleChooseModeAndAdvance = (mode: PlayMode) => {
    setSelectedMode(mode);
    syncProfileFormFrom(activeProfile);
    setWizardStep('profile');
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
      setWizardStep('kingdom');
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
    else if (wizardStep === 'profile') setWizardStep('mode');
    else if (wizardStep === 'kingdom') {
      syncProfileFormFrom(activeProfile);
      setWizardStep('profile');
    } else if (wizardStep === 'map') setWizardStep('kingdom');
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
    const activeAi = skirmishRows
      .filter((r) => r.slotIndex > 0 && r.type === 'ai')
      .slice(0, 3);

    const mappedSlots: PlayerSlotConfig[] = [
      {slotIndex: 0, enabled: true, isHuman: true, team: skirmishRows[0].team, factionId: playerFaction},
      {slotIndex: 1, enabled: false, isHuman: false, team: 2, lordId: 'the_jackal'},
      {slotIndex: 2, enabled: false, isHuman: false, team: 3, lordId: 'emir_tariq'},
      {slotIndex: 3, enabled: false, isHuman: false, team: 4, lordId: 'lady_valeria'},
    ];

    activeAi.forEach((row, idx) => {
      const slotTeam =
        teamRule === 'none'
          ? ((idx + 2) as 2 | 3 | 4)
          : teamRule === 'fixed'
            ? ((idx % 2 === 0 ? 2 : 1) as 1 | 2)
            : row.team;
      mappedSlots[idx + 1] = {
        slotIndex: idx + 1,
        enabled: true,
        isHuman: false,
        team: slotTeam,
        lordId: row.lordId,
      };
    });

    // Guarantee at least one hostile opponent
    if (!mappedSlots.some((s) => !s.isHuman && s.enabled && s.team !== mappedSlots[0].team)) {
      mappedSlots[1] = {
        slotIndex: 1,
        enabled: true,
        isHuman: false,
        team: mappedSlots[0].team === 1 ? 2 : 1,
        lordId: skirmishRows[1]?.lordId ?? 'emir_tariq',
      };
    }

    const resCfg = resPresetToCondition(startingRes);
    const chosenMapId: MapId = mapSizeLabel === 'Huge' ? 'salt_basin' : mapId;

    const desired: SkirmishConfig = {
      playMode: 'skirmish',
      mapId: chosenMapId,
      playerFaction,
      startCondition: resCfg.condition,
      startingGold: resCfg.startingGold,
      peaceTimeSec: 120,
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
    const chosenMapId: MapId = mapSizeLabel === 'Huge' ? 'salt_basin' : mapId;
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
        <AssetFrame
          src={EOC_ASSETS.loading}
          alt="Empire of Crowns Loading"
          zIndexClass="z-30"
          fetchPriority="high"
          onAssetReady={() => setBootScreenReady(true)}
          className={`transition-opacity duration-300 ${bootFading ? 'opacity-0' : 'opacity-100'}`}
        >
          {/* Dynamic rotating Tip overlay inside exact original dark strip */}
          <div
            className="pointer-events-none absolute flex items-center justify-center bg-[#181008]/95 px-2 text-center"
            style={{left: '24.6%', top: '84.0%', width: '53.0%', height: '4.1%'}}
          >
            <p className="eoc-font-body truncate text-[clamp(8px,1.25vw,15px)] font-semibold text-[#F5E7C4]">
              <span className="font-bold text-[#F5C64E]">Tip: </span>
              {LOADING_TIPS[tipIndex]}
            </p>
          </div>

          {/* Dynamic golden metallic fill over exact original progress bar track */}
          <div
            className="pointer-events-none absolute overflow-hidden bg-[#120b05]"
            style={{
              left: '23.7%',
              top: '89.7%',
              width: '52.6%',
              height: '2.2%',
              borderRadius: '2px',
            }}
          >
            <div
              className="eoc-progress-fill h-full transition-[width] duration-150"
              style={{width: `${Math.max(0, Math.min(100, bootProgress))}%`}}
            />
          </div>

          {/* Live percentage + real boot stage readout inside bottom dark center */}
          <div
            className="pointer-events-none absolute flex items-center justify-center bg-[#160f08]"
            style={{left: '43.4%', top: '93.7%', width: '13.2%', height: '3.2%'}}
          >
            <span className="eoc-font-display whitespace-nowrap text-[clamp(8px,1.25vw,15px)] font-bold tracking-wider text-[#F7DC8C]">
              Loading... {bootProgress}%
            </span>
          </div>
          <div
            className="pointer-events-none absolute flex items-center justify-center"
            style={{left: '25%', top: '97.0%', width: '50%', height: '2.6%'}}
          >
            <span className="eoc-font-body truncate text-[clamp(7px,0.9vw,11px)] text-[#E8D2A1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              {bootLabel}
            </span>
          </div>

          {bootFailedAssets.length > 0 && (
            <div className="absolute top-1/2 left-1/2 z-20 w-[min(420px,88%)] -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-[#D4A449]/90 bg-[#1B1209]/95 p-4 text-center shadow-[0_10px_36px_rgba(0,0,0,0.85)]">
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
        </AssetFrame>
      )}

      {/* ============================================================
          SCREEN 8: MAIN MENU (Exact uploaded main_menu_4e6c3b2d.png!)
          ============================================================ */}
      {stage === 'menu' && (
        <AssetFrame
          src={EOC_ASSETS.mainMenu}
          alt="Empire of Crowns Main Menu"
          zIndexClass="z-30"
          fetchPriority="high"
        >
          {/* Subtle clickable active profile badge in top-right if profile exists */}
          {activeProfile && (
            <button
              type="button"
              onClick={openProfileDirect}
              title="Switch / Edit Commander Profile"
              className="eoc-ribbon-dark absolute z-10 flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-0.5 text-left transition-colors hover:border-[#FFE08A]"
              style={{top: '2.2%', right: '2.0%'}}
            >
              <BannerShieldSvg
                symbol={activeProfile.bannerId ?? 'crown'}
                colorHex={activeProfile.bannerColorHex ?? activeProfile.shieldColorHex}
                className="h-4 w-3.5 shrink-0 sm:h-5 sm:w-4"
              />
              <span className="eoc-font-body max-w-[100px] truncate text-[clamp(9px,1vw,12px)] font-bold text-[#F5E4BA]">
                {activeProfile.name}
              </span>
            </button>
          )}

          {/* 5 Purely Transparent Hitboxes over the exact artwork buttons */}
          <AssetHitbox
            aria-label="New Game"
            title="New Game"
            left="9.9%"
            top="38.9%"
            width="23.6%"
            height="7.1%"
            onClick={openNewGameWizard}
          />
          <AssetHitbox
            aria-label="Load Game"
            title="Load Game"
            left="9.9%"
            top="47.5%"
            width="23.6%"
            height="7.1%"
            onClick={() => goStage('load', true)}
          >
            {savedBattles.length > 0 && (
              <span className="pointer-events-none absolute top-1/2 right-[5%] -translate-y-1/2 rounded bg-[#2A1C0E]/90 px-1.5 py-0.5 font-mono text-[clamp(8px,0.85vw,10px)] font-bold text-[#F5D88A]">
                {savedBattles.length}
              </span>
            )}
          </AssetHitbox>
          <AssetHitbox
            aria-label="Options"
            title="Options"
            left="9.9%"
            top="56.1%"
            width="23.6%"
            height="7.1%"
            onClick={() => goStage('options', true)}
          />
          <AssetHitbox
            aria-label="Credits"
            title="Credits"
            left="9.9%"
            top="64.6%"
            width="23.6%"
            height="7.1%"
            onClick={() => goStage('credits', true)}
          />
          <AssetHitbox
            aria-label="Exit"
            title="Exit to Portfolio"
            left="9.9%"
            top="73.2%"
            width="23.6%"
            height="7.1%"
            onClick={handleExitToPortfolio}
          />
        </AssetFrame>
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
          onBack={() => {
            playSlide();
            setWizardStep('map');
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
            setWizardStep('kingdom');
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
        />
      )}

      {/* LOAD SAVED GAME */}
      {stage === 'load' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden p-2 sm:p-4">
          <DesertCitadelBackdrop variant="citadel" dim />
          <div className="relative z-10 flex items-center justify-between">
            <div className="eoc-mobile-compact-logo">
              <EmpireTitleLogo compact />
            </div>
            <OrnateHeaderPlaque title="Load Game" />
            <div className="hidden w-[160px] md:block" />
          </div>

          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center py-2">
            <div className="eoc-parchment-panel flex max-h-full w-full max-w-[580px] flex-col gap-2 overflow-y-auto rounded-lg p-3 text-[#231507] sm:p-5">
              {savedBattles.length === 0 ? (
                <div className="eoc-parchment-inset flex flex-col items-center justify-center rounded-md px-4 py-8 text-center">
                  <FolderOpen className="mb-2 h-8 w-8 text-[#7C5828]" />
                  <p className="eoc-font-display text-sm font-bold text-[#2A1A0A]">
                    No Saved Battles Yet
                  </p>
                  <p className="eoc-font-body mt-1 text-xs text-[#543A1C]">
                    Pause during any match and choose “Save Match” to store your campaign here.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {savedBattles.map((sav) => (
                    <div
                      key={sav.id}
                      className="eoc-parchment-inset flex items-center justify-between gap-2 rounded-md p-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadSavedBattle(sav)}
                        className="flex min-w-0 flex-1 cursor-pointer flex-col text-left"
                      >
                        <p className="eoc-font-display truncate text-xs font-extrabold text-[#211406] sm:text-sm">
                          {sav.title}
                        </p>
                        <p className="eoc-font-body text-[11px] font-semibold text-[#54391A]">
                          {formatDuration(sav.elapsedSeconds)} · {sav.gold}G · {sav.unitCount} Troops ·{' '}
                          {new Date(sav.savedAt).toLocaleDateString()}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadSavedBattle(sav)}
                        className="eoc-btn-crimson eoc-font-display shrink-0 cursor-pointer rounded px-3 py-1 text-[10.5px] font-bold"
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
            </div>
          </div>

          <div className="relative z-10 flex justify-center">
            <button
              type="button"
              onClick={() => goStage('menu', true)}
              className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex min-w-[150px] cursor-pointer items-center justify-center gap-2 rounded-md px-5 py-1.5 text-xs font-bold sm:py-2 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#F2CB6B]" />
              <span>Back</span>
            </button>
          </div>
        </div>
      )}

      {/* CREDITS (Royal Parchment Scroll) */}
      {stage === 'credits' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden p-2 sm:p-4">
          <DesertCitadelBackdrop variant="citadel" dim />
          <div className="relative z-10 flex items-center justify-center">
            <OrnateHeaderPlaque title="Credits" />
          </div>

          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center py-2">
            <div className="eoc-parchment-panel flex max-h-full w-full max-w-[490px] flex-col items-center gap-2 overflow-y-auto rounded-lg p-4 text-center text-[#241608] sm:gap-3 sm:p-6">
              <EmpireTitleLogo compact />
              <div>
                <h2 className="eoc-font-display text-base font-extrabold text-[#1E1205] sm:text-xl">
                  Empire of Crowns — Desert Siege RTS
                </h2>
                <p className="eoc-font-body mt-1 text-sm font-bold text-[#7C4E12] sm:text-base">
                  Created &amp; Directed by Rahmatullah (2026)
                </p>
                <p className="eoc-font-body mt-2 text-xs leading-relaxed text-[#422D16] sm:text-sm">
                  AI-Assisted Web Development · React, TypeScript, Tailwind CSS, Procedural Canvas 2D
                  Engine &amp; Web Audio API
                </p>
              </div>
              <div className="eoc-font-body flex flex-wrap items-center justify-center gap-4 border-t border-[#8B6632]/45 pt-2 text-xs font-bold text-[#4D361C]">
                <span className="inline-flex items-center gap-1">
                  <Trophy className="h-3.5 w-3.5 text-[#915E10]" />
                  {activeStats.matchesWon} Wins
                </span>
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-[#915E10]" />
                  {activeTrail.completedMissions.length}/50 Trail
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#915E10]" />
                  {activeStats.fastestVictorySeconds !== null
                    ? formatDuration(activeStats.fastestVictorySeconds)
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex justify-center">
            <button
              type="button"
              onClick={() => goStage('menu', true)}
              className="eoc-btn-dark eoc-font-display eoc-mobile-btn inline-flex min-w-[160px] cursor-pointer items-center justify-center gap-2 rounded-md px-5 py-1.5 text-xs font-bold sm:py-2 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#F2CB6B]" />
              <span>Back to Main Menu</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          PRE-BATTLE LOADING SCREEN #2 (Start Game -> Isometric Battle)
          Uses exact uploaded All_loading_screen_7b51bf01.png verbatim
          ============================================================ */}
      {stage === 'loading' && (
        <AssetFrame
          src={EOC_ASSETS.loading}
          alt="Empire of Crowns Loading Battlefield"
          zIndexClass="z-40"
          fetchPriority="high"
        >
          {/* Subtle top-right matchup badge */}
          <div
            className="eoc-ribbon-dark pointer-events-none absolute rounded-md px-3 py-1 text-right"
            style={{top: '3.2%', right: '3.2%'}}
          >
            <p className="eoc-font-display text-[clamp(8px,1.05vw,13px)] font-bold text-[#F5C84C]">
              {loadMatchupLabel}
            </p>
          </div>

          {loadError ? (
            <div className="absolute top-1/2 left-1/2 z-10 w-[min(460px,90%)] -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-rose-400/65 bg-[#2A100E]/95 p-4 text-left shadow-2xl">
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
          ) : (
            <>
              {/* Dynamic rotating Tip overlay inside exact original dark strip */}
              <div
                className="pointer-events-none absolute flex items-center justify-center bg-[#181008]/95 px-2 text-center"
                style={{left: '24.6%', top: '84.0%', width: '53.0%', height: '4.1%'}}
              >
                <p className="eoc-font-body truncate text-[clamp(8px,1.25vw,15px)] font-semibold text-[#F5E7C4]">
                  <span className="font-bold text-[#F5C64E]">Tip: </span>
                  {LOADING_TIPS[tipIndex]}
                </p>
              </div>

              {/* Dynamic golden metallic fill over exact original progress bar track */}
              <div
                className="pointer-events-none absolute overflow-hidden bg-[#120b05]"
                style={{
                  left: '23.7%',
                  top: '89.7%',
                  width: '52.6%',
                  height: '2.2%',
                  borderRadius: '2px',
                }}
              >
                <div
                  className="eoc-progress-fill h-full transition-[width] duration-150"
                  style={{width: `${Math.max(0, Math.min(100, loadPercent))}%`}}
                />
              </div>

              {/* Live percentage + real init stage readout */}
              <div
                className="pointer-events-none absolute flex items-center justify-center bg-[#160f08]"
                style={{left: '43.4%', top: '93.7%', width: '13.2%', height: '3.2%'}}
              >
                <span className="eoc-font-display whitespace-nowrap text-[clamp(8px,1.25vw,15px)] font-bold tracking-wider text-[#F7DC8C]">
                  Loading... {loadPercent}%
                </span>
              </div>
              <div
                className="pointer-events-none absolute flex items-center justify-center"
                style={{left: '25%', top: '97.0%', width: '50%', height: '2.6%'}}
              >
                <span className="eoc-font-body truncate text-[clamp(7px,0.9vw,11px)] text-[#E8D2A1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {loadLabel}
                </span>
              </div>
            </>
          )}
        </AssetFrame>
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
