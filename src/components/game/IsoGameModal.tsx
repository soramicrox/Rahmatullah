import {forwardRef, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Clock,
  Flame,
  FolderOpen,
  Hourglass,
  Map as MapIcon,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Settings,
  Shield,
  Swords,
  Trash2,
  Trophy,
  User,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  AI_LORDS,
  FACTIONS,
  LOADING_TIPS,
  MAPS,
  createDefaultSlots,
  formatDuration,
  getAiLordById,
  getFactionById,
  getMapById,
  getTrailMissionById,
  type AiLordId,
  type BuildCategory,
  type BuildingType,
  type CommandStance,
  type ExtremePowerId,
  type FactionId,
  type GameSpeed,
  type GraphicsQuality,
  type IsoHudSnapshot,
  type MapId,
  type PeaceTimeOption,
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
  PORTRAIT_OPTIONS,
  SHIELD_COLOR_OPTIONS,
  consumeProfileSkipToken,
  createCommanderProfile,
  deleteCommanderProfile,
  deleteSavedBattle,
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
import {EmpireCrestLogo} from './EmpireCrestLogo';
import {ExtremeTrail50View} from './ExtremeTrail50View';
import {IsoGameHUD, type HudOverlayPanel} from './IsoGameHUD';
import {LordPortraitSvg} from './LordPortraitSvg';
import {MapMinimapPreview} from './MapMinimapPreview';
import {DesertKnightHeroSvg} from './StrongholdArt';

type ModalStage =
  | 'boot'
  | 'profile_create'
  | 'profile_manage'
  | 'menu'
  | 'newgame'
  | 'load'
  | 'options'
  | 'credits'
  | 'lobby'
  | 'trail'
  | 'freebuild'
  | 'loading'
  | 'playing'
  | 'victory'
  | 'defeat';

interface IsoGameModalProps {
  onClose: () => void;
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

export const IsoGameModal = forwardRef<HTMLDivElement, IsoGameModalProps>(function IsoGameModal(
  {onClose},
  forwardedRef,
) {
  const localContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IsoCrusaderEngine | null>(null);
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
  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null;
  const activeProfileIdRef = useRef<string | null>(activeProfileId);
  useEffect(() => {
    activeProfileIdRef.current = activeProfile?.id ?? null;
  }, [activeProfile]);

  // Create/Edit Profile form state
  const [profileNameInput, setProfileNameInput] = useState('');
  const [profilePortraitInput, setProfilePortraitInput] = useState<'player' | AiLordId>('player');
  const [profileColorInput, setProfileColorInput] = useState<string>(SHIELD_COLOR_OPTIONS[0]);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);

  // Saves list for active profile
  const [savedBattles, setSavedBattles] = useState<SavedBattleRecord[]>(() =>
    activeProfile ? loadProfileSaves(activeProfile.id) : [],
  );
  useEffect(() => {
    setSavedBattles(activeProfile ? loadProfileSaves(activeProfile.id) : []);
  }, [activeProfile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Navigation stage & transient overlays
  const [stage, setStage] = useState<ModalStage>('boot');
  const [bootProgress, setBootProgress] = useState(12);
  const [loadPercent, setLoadPercent] = useState(0);
  const [loadLabel, setLoadLabel] = useState('Preparing Procedural Isometric Canvas...');
  const [loadMatchupLabel, setLoadMatchupLabel] = useState('Desert Siege');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);
  const [hourglassText, setHourglassText] = useState<string | null>(null);
  const [battleFadeKey, setBattleFadeKey] = useState(0);
  const [showFadeOverlay, setShowFadeOverlay] = useState(false);

  // Skirmish & Builder state
  const [mapId, setMapId] = useState<MapId>('valley_of_kings');
  const [playerFaction, setPlayerFaction] = useState<FactionId>('aurelian');
  const [startCondition, setStartCondition] = useState<StartCondition>('crusader');
  const [peaceTimeSec, setPeaceTimeSec] = useState<PeaceTimeOption>(120);
  const [slots, setSlots] = useState<PlayerSlotConfig[]>(() => createDefaultSlots('aurelian'));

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

  const selectedMap = getMapById(mapId);

  // Lazily instantiate menu SFX synth
  const getMenuSfx = () => {
    if (!menuSfxRef.current) {
      menuSfxRef.current = new SoundFX();
    }
    const opts = activeProfile?.options;
    if (opts) {
      menuSfxRef.current.setVolumes(opts.musicVolume, opts.sfxVolume);
    }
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

  // Lock body scroll & unlock fullscreen cleanly on unmount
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

  // Pre-Battle loading tips ticker
  useEffect(() => {
    if (stage !== 'loading') return;
    const id = window.setInterval(() => {
      setTipIndex((p) => (p + 1) % LOADING_TIPS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [stage]);

  // 1.2s Boot Splash Screen (pre-fetches IsoCrusaderEngine module while animating progress bar)
  useEffect(() => {
    let active = true;
    const start = performance.now();
    const durationMs = 1200;
    // Kick off chunk prefetch silently during boot splash
    void import('./IsoCrusaderEngine').catch(() => {});

    const tick = () => {
      if (!active) return;
      const pct = Math.min(100, Math.round(((performance.now() - start) / durationMs) * 100));
      setBootProgress(pct);
      if (pct >= 100) {
        const store = loadProfilesStore();
        setProfiles(store.profiles);
        setActiveProfileIdState(store.activeProfileId);
        if (store.profiles.length === 0) {
          setEditingProfileId(null);
          setProfileNameInput('');
          setProfilePortraitInput('player');
          setProfileColorInput(SHIELD_COLOR_OPTIONS[0]);
          setStage('profile_create');
        } else {
          setStage('menu');
        }
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    let rafId = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Apply pause flag cleanly to running engine when pause modal opens/closes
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

  const bootBattleEngine = async (
    config: SkirmishConfig,
    matchupBanner: string,
    restoreSave?: SavedBattleRecord,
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
    setLoadLabel('Preparing Procedural Isometric Canvas...');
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
              const store = recordProfileMatchResult(
                activeProfileIdRef.current,
                config.playerFaction,
                next.phase === 'victory',
                next.matchSummary?.elapsedSeconds ?? next.elapsedSeconds,
                config.trailMissionId,
              );
              refreshProfileState(store);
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
      );

      engineRef.current = instance;
      activeConfigRef.current = config;

      const opts = activeProfile?.options;
      if (opts) {
        instance.setAudioVolumes(opts.musicVolume, opts.sfxVolume);
        instance.setGraphicsQuality(opts.graphicsQuality);
        instance.setGameSpeed(opts.defaultSpeed);
      }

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

  // Profile handlers
  const handleSaveProfileForm = () => {
    playClick();
    if (editingProfileId) {
      const store = updateProfileIdentity(editingProfileId, {
        name: profileNameInput,
        portraitId: profilePortraitInput,
        shieldColorHex: profileColorInput,
      });
      refreshProfileState(store);
      setEditingProfileId(null);
      setStage('menu');
    } else {
      const {store} = createCommanderProfile(
        profileNameInput || 'Commander',
        profilePortraitInput,
        profileColorInput,
      );
      refreshProfileState(store);
      setStage('menu');
    }
  };

  const handleUpdateOptions = (patch: Partial<GameOptions>) => {
    if (!activeProfile) return;
    const store = updateProfileOptions(activeProfile.id, patch);
    refreshProfileState(store);
    const updated = store.profiles.find((p) => p.id === activeProfile.id)?.options;
    if (updated) {
      getMenuSfx().setVolumes(updated.musicVolume, updated.sfxVolume);
      engineRef.current?.setAudioVolumes(updated.musicVolume, updated.sfxVolume);
      if (patch.graphicsQuality) engineRef.current?.setGraphicsQuality(patch.graphicsQuality);
      if (patch.defaultSpeed) engineRef.current?.setGameSpeed(patch.defaultSpeed);
    }
  };

  // Save / Load match handlers
  const handleSaveActiveMatch = () => {
    if (!engineRef.current || !activeConfigRef.current || !activeProfile) return;
    showHourglassThen('Menyimpan Peta...', () => {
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
            ? `Sandbox · ${mapDef.name}`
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
      const updatedSaves = saveBattleForProfile(record);
      setSavedBattles(updatedSaves);
      setPauseSubPanel('main');
    });
  };

  const handleLoadSavedBattle = (record: SavedBattleRecord) => {
    showHourglassThen('Memuat Peta...', async () => {
      const mapDef = getMapById(record.mapId);
      await bootBattleEngine(record.config, `Resuming · ${mapDef.name}`, record);
    });
  };

  const handleDeleteSavedBattle = (saveId: string) => {
    if (!activeProfile) return;
    playClick();
    setSavedBattles(deleteSavedBattle(activeProfile.id, saveId));
  };

  // Match launch handlers
  const updateSlot = (idx: number, patch: Partial<PlayerSlotConfig>) => {
    setSlots((prev) => prev.map((s) => (s.slotIndex === idx ? {...s, ...patch} : s)));
  };

  const handleStartSkirmish = async () => {
    playClick();
    const syncedSlots = slots.map((s) =>
      s.isHuman ? {...s, factionId: playerFaction, enabled: true} : s,
    );
    const hasEnemy = syncedSlots.some(
      (s) => !s.isHuman && s.enabled && s.team !== syncedSlots[0].team,
    );
    if (!hasEnemy) {
      syncedSlots[1] = {
        ...syncedSlots[1],
        enabled: true,
        team: syncedSlots[0].team === 1 ? 2 : 1,
        lordId: syncedSlots[1].lordId ?? 'emir_tariq',
      };
    }
    const desired: SkirmishConfig = {
      playMode: 'skirmish',
      mapId,
      playerFaction,
      startCondition,
      peaceTimeSec,
      slots: syncedSlots,
    };
    await bootBattleEngine(desired, `Skirmish · ${getMapById(mapId).name}`);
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
    playClick();
    const desired: SkirmishConfig = {
      playMode: 'freebuild',
      mapId,
      playerFaction,
      startCondition: 'deathmatch',
      peaceTimeSec: 0,
      slots: [{slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction}],
    };
    await bootBattleEngine(desired, `Castle Builder · ${getMapById(mapId).name}`);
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
  const activeOptions = activeProfile?.options ?? {
    musicVolume: 0.45,
    sfxVolume: 0.75,
    defaultSpeed: 1 as GameSpeed,
    graphicsQuality: 'high' as GraphicsQuality,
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
      {/* Always-mounted full-size HTML5 2D Isometric Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 block h-full w-full touch-none outline-none"
      />

      {/* SMOOTH FADE-IN OVERLAY AFTER PRE-BATTLE LOADING */}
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

      {/* 0. BOOT SPLASH SCREEN (1.2s) */}
      {stage === 'boot' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0F1E36] px-6">
          <div
            aria-hidden="true"
            className="launcher-grid-pattern pointer-events-none absolute inset-0 opacity-55"
          />
          <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
            <EmpireCrestLogo className="mb-3 h-20 w-20 drop-shadow-[0_12px_28px_rgba(245,166,35,0.34)] sm:h-24 sm:w-24" />
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#F5A623]">
              Desert Siege RTS
            </p>
            <h1 className="mt-1 font-serif text-2xl font-extrabold tracking-wide text-[#F7EED4] sm:text-3xl">
              EMPIRE OF <span className="text-[#F5A623]">CROWNS</span>
            </h1>
            <div className="mt-5 h-2 w-full max-w-[260px] overflow-hidden rounded-full border border-[#C99A4E]/45 bg-[#1B150E]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D97706] to-[#FDE047] transition-[width] duration-75"
                style={{width: `${bootProgress}%`}}
              />
            </div>
            <p className="mt-2 font-mono text-[10px] text-[#D6C3A0]">
              Initializing Royal Archives · {bootProgress}%
            </p>
          </div>
        </div>
      )}

      {/* CREATE / EDIT COMMANDER PROFILE */}
      {stage === 'profile_create' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/86 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-14px)] w-full max-w-[min(500px,calc(100vw-16px))] flex-col gap-2 overflow-y-auto rounded-2xl p-3 sm:gap-3 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#C99A4E]/35 pb-1.5">
              <div className="flex items-center gap-2">
                {profiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProfileId(null);
                      goStage(editingProfileId ? 'options' : 'menu', true);
                    }}
                    className="cursor-pointer rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
                  >
                    ← Back
                  </button>
                )}
                <h2 className="font-serif text-sm font-extrabold text-[#F5A623] sm:text-lg">
                  {editingProfileId ? 'Edit Commander' : 'Create Commander Profile'}
                </h2>
              </div>
              <EmpireCrestLogo className="h-7 w-7 sm:h-9 sm:w-9" />
            </div>

            <div className="grid grid-cols-[auto_1fr] items-center gap-3">
              <LordPortraitSvg
                lordId={profilePortraitInput}
                accentHex={profileColorInput}
                className="h-14 w-14 sm:h-20 sm:w-20"
              />
              <div className="flex min-w-0 flex-col gap-1.5">
                <label className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#E6C98C]">
                  Commander Name
                </label>
                <input
                  type="text"
                  maxLength={22}
                  value={profileNameInput}
                  onChange={(e) => setProfileNameInput(e.target.value)}
                  placeholder="e.g. Rahmatullah"
                  className="w-full rounded-lg border border-[#C99A4E]/60 bg-[#140F0B] px-3 py-1.5 text-sm font-bold text-[#F9F0D6] outline-none focus:border-[#FDE047]"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[9px] uppercase text-[#C9B38C]">Shield:</span>
                  {SHIELD_COLOR_OPTIONS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        playClick();
                        setProfileColorInput(hex);
                      }}
                      className={`h-5 w-5 cursor-pointer rounded-full border-2 transition-transform ${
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
              <p className="mb-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#E6C98C]">
                Choose Portrait
              </p>
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {PORTRAIT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playClick();
                      setProfilePortraitInput(opt.id);
                    }}
                    className={`flex cursor-pointer flex-col items-center rounded-lg border p-0.5 transition-all ${
                      profilePortraitInput === opt.id
                        ? 'border-[#FDE047] bg-[#F5A623]/25'
                        : 'border-white/15 bg-black/25 hover:border-white/35'
                    }`}
                  >
                    <LordPortraitSvg
                      lordId={opt.id}
                      accentHex={profileColorInput}
                      className="h-8 w-8 sm:h-11 sm:w-11"
                    />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveProfileForm}
              className="min-h-[38px] w-full cursor-pointer rounded-xl bg-[#F5A623] text-xs font-black text-[#1A130B] shadow-lg hover:bg-[#FDE047] sm:min-h-[42px] sm:text-sm"
            >
              {editingProfileId ? 'Save Profile Changes' : 'Begin Campaign →'}
            </button>
          </div>
        </div>
      )}

      {/* SWITCH / MANAGE PROFILES */}
      {stage === 'profile_manage' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/84 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-14px)] w-full max-w-[min(520px,calc(100vw-16px))] flex-col gap-2 overflow-y-auto rounded-2xl p-3 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#C99A4E]/35 pb-1.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goStage('menu', true)}
                  className="cursor-pointer rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
                >
                  ← Back
                </button>
                <h2 className="font-serif text-sm font-extrabold text-[#F5A623] sm:text-lg">
                  Commander Profiles
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setEditingProfileId(null);
                  setProfileNameInput('');
                  setProfilePortraitInput('player');
                  setProfileColorInput(SHIELD_COLOR_OPTIONS[Math.floor(Math.random() * SHIELD_COLOR_OPTIONS.length)]);
                  setStage('profile_create');
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#F5A623] px-2.5 py-1 text-[10.5px] font-black text-[#1A130B]"
              >
                <Plus className="h-3 w-3" />
                <span>New</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {profiles.map((p) => {
                const isAct = p.id === activeProfile?.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${
                      isAct
                        ? 'border-[#FDE047] bg-[#F5A623]/18'
                        : 'border-white/15 bg-black/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        refreshProfileState(setActiveProfile(p.id));
                        setStage('menu');
                      }}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                    >
                      <LordPortraitSvg
                        lordId={p.portraitId}
                        accentHex={p.shieldColorHex}
                        className="h-10 w-10 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#F9F0D6]">
                          {p.name}
                        </p>
                        <p className="font-mono text-[9px] text-[#D6C3A0]">
                          Trail {p.trailProgress.completedMissions.length}/50 · {p.stats.matchesWon}W
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete profile"
                      onClick={() => {
                        playClick();
                        const store = deleteCommanderProfile(p.id);
                        refreshProfileState(store);
                        if (store.profiles.length === 0) {
                          setEditingProfileId(null);
                          setProfileNameInput('');
                          setStage('profile_create');
                        }
                      }}
                      className="shrink-0 cursor-pointer rounded bg-rose-950/60 p-1.5 text-rose-300 hover:bg-rose-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 1. 5-BUTTON MEDIEVAL MAIN MENU */}
      {stage === 'menu' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/80 p-1.5 backdrop-blur-[2px] sm:p-4"
          style={{
            paddingLeft: 'max(0.4rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.4rem, env(safe-area-inset-right, 0px))',
            paddingTop: 'max(0.35rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Active Profile Badge (Top-Left Corner — clickable to switch/create/delete) */}
          {activeProfile && (
            <button
              type="button"
              onClick={() => goStage('profile_manage', true)}
              className="sh-stone-bar fixed z-40 flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-left transition-colors hover:border-[#FDE047]"
              style={{
                top: 'max(0.4rem, env(safe-area-inset-top, 0px))',
                left: 'max(0.4rem, env(safe-area-inset-left, 0px))',
              }}
              title="Switch / Create / Delete Commander Profile"
            >
              <LordPortraitSvg
                lordId={activeProfile.portraitId}
                accentHex={activeProfile.shieldColorHex}
                className="h-6 w-6 shrink-0 sm:h-7 sm:w-7"
              />
              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[110px] truncate text-[10.5px] font-extrabold leading-none text-[#F9F0D6]">
                  {activeProfile.name}
                </p>
                <p className="mt-0.5 font-mono text-[8px] text-[#F5A623]">
                  Trail {activeTrail.completedMissions.length}/50 · {activeStats.matchesWon}W
                </p>
              </div>
              <span className="max-w-[82px] truncate text-[10px] font-bold text-[#F9F0D6] sm:hidden">
                {activeProfile.name}
              </span>
            </button>
          )}

          <div className="sh-menu-panel sh-stone-bar relative grid max-h-[calc(100dvh-10px)] w-full max-w-[min(860px,calc(100vw-14px))] grid-cols-[1.06fr_0.94fr] items-center gap-2.5 overflow-y-auto rounded-2xl p-2.5 sm:gap-6 sm:rounded-3xl sm:p-6">
            {/* LEFT: Crest + ONLY 5 Clean Vertical Medieval Buttons */}
            <div className="flex min-w-0 flex-col justify-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-2 sm:gap-3">
                <EmpireCrestLogo className="sh-menu-crest h-10 w-10 shrink-0 drop-shadow-[0_6px_16px_rgba(245,166,35,0.3)] sm:h-16 sm:w-16" />
                <div className="min-w-0">
                  <p className="font-mono text-[7.5px] font-bold uppercase tracking-[0.22em] text-[#E6C98C] sm:text-[9.5px]">
                    Desert Siege RTS
                  </p>
                  <h1 className="sh-menu-title font-serif text-sm font-extrabold leading-tight tracking-wide text-[#F9F0D6] sm:text-2xl">
                    EMPIRE OF <span className="text-[#F5A623]">CROWNS</span>
                  </h1>
                </div>
              </div>

              <div className="mt-0.5 flex flex-col gap-1 sm:mt-2 sm:gap-2">
                <button
                  type="button"
                  onClick={() => goStage('newgame', true)}
                  className="sh-banner-btn sh-menu-btn-5 flex cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs font-extrabold text-[#FDE68A] transition-transform hover:translate-x-1 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  <span className="flex items-center gap-2">
                    <Swords className="h-3.5 w-3.5 text-[#F5A623] sm:h-4 sm:w-4" />
                    <span className="font-serif">New Game</span>
                  </span>
                  <Play className="h-3 w-3 fill-[#F5A623] text-[#F5A623]" />
                </button>

                <button
                  type="button"
                  onClick={() => goStage('load', true)}
                  className="sh-banner-btn sh-menu-btn-5 flex cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs font-extrabold text-[#F9F0D6] transition-transform hover:translate-x-1 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  <span className="flex items-center gap-2">
                    <FolderOpen className="h-3.5 w-3.5 text-amber-300 sm:h-4 sm:w-4" />
                    <span className="font-serif">Load Game</span>
                  </span>
                  <span className="font-mono text-[9.5px] text-[#D6C3A0]">
                    {savedBattles.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => goStage('options', true)}
                  className="sh-banner-btn sh-menu-btn-5 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-extrabold text-[#F9F0D6] transition-transform hover:translate-x-1 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  <Settings className="h-3.5 w-3.5 text-sky-300 sm:h-4 sm:w-4" />
                  <span className="font-serif">Options</span>
                </button>

                <button
                  type="button"
                  onClick={() => goStage('credits', true)}
                  className="sh-banner-btn sh-menu-btn-5 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-extrabold text-[#F9F0D6] transition-transform hover:translate-x-1 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  <BookOpen className="h-3.5 w-3.5 text-emerald-300 sm:h-4 sm:w-4" />
                  <span className="font-serif">Credits</span>
                </button>

                <button
                  type="button"
                  onClick={handleExitToPortfolio}
                  className="sh-banner-btn sh-menu-btn-5 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-extrabold text-rose-200 transition-transform hover:translate-x-1 hover:border-rose-400 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  <X className="h-3.5 w-3.5 text-rose-400 sm:h-4 sm:w-4" />
                  <span className="font-serif">Exit</span>
                </button>
              </div>
            </div>

            {/* RIGHT: Dramatic Desert Knight SVG */}
            <div className="sh-menu-hero relative flex h-full min-h-[165px] items-center justify-center overflow-hidden rounded-xl border-2 border-[#C99A4E]/75 bg-[#1B140E] shadow-inner sm:min-h-[320px] sm:rounded-2xl">
              <DesertKnightHeroSvg className="h-full w-full object-cover" />
            </div>
          </div>
        </div>
      )}

      {/* SELECT GAME MODE SUB-SCREEN (from New Game) */}
      {stage === 'newgame' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/82 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-14px)] w-full max-w-[min(560px,calc(100vw-16px))] flex-col gap-2 overflow-y-auto rounded-2xl p-3 sm:gap-3 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#C99A4E]/35 pb-1.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goStage('menu', true)}
                  className="cursor-pointer rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
                >
                  ← Back
                </button>
                <h2 className="font-serif text-sm font-extrabold text-[#F5A623] sm:text-xl">
                  Select Game Mode
                </h2>
              </div>
              <EmpireCrestLogo className="h-7 w-7" />
            </div>

            <div className="flex flex-col gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => goStage('lobby', true)}
                className="sh-banner-btn flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-transform hover:translate-x-1 sm:py-3.5"
              >
                <div className="flex items-center gap-3">
                  <Swords className="h-5 w-5 shrink-0 text-[#F5A623]" />
                  <div>
                    <div className="font-serif text-sm font-extrabold text-[#FDE68A] sm:text-base">
                      Crusader Skirmish
                    </div>
                    <div className="text-[10px] text-[#D6C3A0] sm:text-xs">
                      Custom 64×64 &amp; 80×80 battles · Up to 4 Lords &amp; Teams
                    </div>
                  </div>
                </div>
                <Play className="h-4 w-4 fill-[#F5A623] text-[#F5A623]" />
              </button>

              <button
                type="button"
                onClick={() => goStage('trail', true)}
                className="sh-banner-btn flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-transform hover:translate-x-1 sm:py-3.5"
              >
                <div className="flex items-center gap-3">
                  <Flame className="h-5 w-5 shrink-0 text-orange-400" />
                  <div>
                    <div className="font-serif text-sm font-extrabold text-[#F9F0D6] sm:text-base">
                      Extreme Trail (50 Missions)
                    </div>
                    <div className="text-[10px] text-[#D6C3A0] sm:text-xs">
                      Escalating desert campaign · {activeTrail.completedMissions.length}/50 cleared
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-orange-300">
                  {activeTrail.completedMissions.length}/50
                </span>
              </button>

              <button
                type="button"
                onClick={() => goStage('freebuild', true)}
                className="sh-banner-btn flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-transform hover:translate-x-1 sm:py-3.5"
              >
                <div className="flex items-center gap-3">
                  <Shield className="h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <div className="font-serif text-sm font-extrabold text-[#F9F0D6] sm:text-base">
                      Castle Builder (Free Build)
                    </div>
                    <div className="text-[10px] text-[#D6C3A0] sm:text-xs">
                      Peaceful sandbox economy &amp; fortress design
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOAD SAVED BATTLE */}
      {stage === 'load' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/82 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-14px)] w-full max-w-[min(560px,calc(100vw-16px))] flex-col gap-2 overflow-y-auto rounded-2xl p-3 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#C99A4E]/35 pb-1.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goStage('menu', true)}
                  className="cursor-pointer rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
                >
                  ← Back
                </button>
                <h2 className="font-serif text-sm font-extrabold text-[#F5A623] sm:text-lg">
                  Load Saved Battle
                </h2>
              </div>
              <span className="font-mono text-[9.5px] text-[#D6C3A0]">
                {activeProfile?.name}
              </span>
            </div>

            {savedBattles.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C99A4E]/40 bg-black/25 px-4 py-8 text-center">
                <FolderOpen className="mb-2 h-8 w-8 text-[#C99A4E]/60" />
                <p className="text-xs font-bold text-[#EEDBB3]">No saved battles yet</p>
                <p className="mt-1 text-[10.5px] text-[#B8A684]">
                  Pause during any battle and choose “Save Match” to resume later.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {savedBattles.map((sav) => (
                  <div
                    key={sav.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#C99A4E]/45 bg-black/30 p-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSavedBattle(sav)}
                      className="flex min-w-0 flex-1 cursor-pointer flex-col text-left"
                    >
                      <p className="truncate font-serif text-xs font-extrabold text-[#FDE68A] sm:text-sm">
                        {sav.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[9px] text-[#D6C3A0]">
                        {formatDuration(sav.elapsedSeconds)} · {sav.gold}G · {sav.unitCount} Troops ·{' '}
                        {new Date(sav.savedAt).toLocaleDateString()}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSavedBattle(sav)}
                      className="shrink-0 cursor-pointer rounded-lg bg-[#F5A623] px-3 py-1 text-[10.5px] font-black text-[#1A130B] hover:bg-[#FDE047]"
                    >
                      Resume
                    </button>
                    <button
                      type="button"
                      aria-label="Delete save"
                      onClick={() => handleDeleteSavedBattle(sav.id)}
                      className="shrink-0 cursor-pointer rounded bg-rose-950/60 p-1.5 text-rose-300 hover:bg-rose-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* OPTIONS PANEL */}
      {stage === 'options' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/82 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-14px)] w-full max-w-[min(580px,calc(100vw-16px))] flex-col gap-2 overflow-y-auto rounded-2xl p-3 sm:gap-3 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#C99A4E]/35 pb-1.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goStage('menu', true)}
                  className="cursor-pointer rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
                >
                  ← Back
                </button>
                <h2 className="font-serif text-sm font-extrabold text-[#F5A623] sm:text-lg">
                  Options &amp; Controls
                </h2>
              </div>
              <Volume2 className="h-4 w-4 text-[#F5A623]" />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
              {/* Music Volume */}
              <div className="rounded-xl border border-white/12 bg-black/25 p-2.5">
                <div className="mb-1 flex items-center justify-between text-[10.5px] font-bold text-[#F9F0D6]">
                  <span>Desert Music Volume</span>
                  <span className="font-mono text-[#F5A623]">
                    {Math.round(activeOptions.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(activeOptions.musicVolume * 100)}
                  onChange={(e) =>
                    handleUpdateOptions({musicVolume: Number(e.target.value) / 100})
                  }
                  className="w-full accent-[#F5A623]"
                />
              </div>

              {/* SFX Volume */}
              <div className="rounded-xl border border-white/12 bg-black/25 p-2.5">
                <div className="mb-1 flex items-center justify-between text-[10.5px] font-bold text-[#F9F0D6]">
                  <span>SFX Volume</span>
                  <span className="font-mono text-[#F5A623]">
                    {Math.round(activeOptions.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(activeOptions.sfxVolume * 100)}
                  onChange={(e) =>
                    handleUpdateOptions({sfxVolume: Number(e.target.value) / 100})
                  }
                  className="w-full accent-[#F5A623]"
                />
              </div>

              {/* Default Game Speed */}
              <div className="rounded-xl border border-white/12 bg-black/25 p-2.5">
                <p className="mb-1.5 text-[10.5px] font-bold text-[#F9F0D6]">Default Game Speed</p>
                <div className="grid grid-cols-4 gap-1">
                  {([0.5, 1, 1.5, 2] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        playClick();
                        handleUpdateOptions({defaultSpeed: sp});
                      }}
                      className={`cursor-pointer rounded py-1 font-mono text-[10.5px] font-bold ${
                        activeOptions.defaultSpeed === sp
                          ? 'bg-[#F5A623] text-[#1A130B]'
                          : 'bg-white/10 text-[#EEDBB3]'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>

              {/* Graphics Quality */}
              <div className="rounded-xl border border-white/12 bg-black/25 p-2.5">
                <p className="mb-1.5 text-[10.5px] font-bold text-[#F9F0D6]">Graphics Quality</p>
                <div className="grid grid-cols-3 gap-1">
                  {(['low', 'medium', 'high'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        playClick();
                        handleUpdateOptions({graphicsQuality: q});
                      }}
                      className={`cursor-pointer rounded py-1 text-[10.5px] font-bold capitalize ${
                        activeOptions.graphicsQuality === q
                          ? 'bg-emerald-500 text-[#0F1E36]'
                          : 'bg-white/10 text-[#EEDBB3]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Compact Controls Guide */}
            <div className="rounded-xl border border-[#C99A4E]/35 bg-black/25 p-2 text-[10px] leading-relaxed text-[#EEDBB3]">
              <p><strong className="text-[#FDE68A]">PC:</strong> Left-Click/Drag box select &amp; walls · Right-Click/Esc cancel · WASD/Arrows/Middle-Drag pan · Wheel zoom · Space center Keep.</p>
              <p><strong className="text-[#86EFAC]">Touch:</strong> 1-finger swipe pan · 2-finger pinch zoom · Single tap act · <strong>Hold (0.25s) + Drag</strong> Box Select / Wall Drag · Quick double-tap cancel.</p>
            </div>

            {/* Profile Actions */}
            {activeProfile && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#C99A4E]/30 pt-2">
                <div className="flex items-center gap-2">
                  <LordPortraitSvg
                    lordId={activeProfile.portraitId}
                    accentHex={activeProfile.shieldColorHex}
                    className="h-8 w-8"
                  />
                  <span className="text-xs font-extrabold text-[#F9F0D6]">{activeProfile.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setEditingProfileId(activeProfile.id);
                      setProfileNameInput(activeProfile.name);
                      setProfilePortraitInput(activeProfile.portraitId);
                      setProfileColorInput(activeProfile.shieldColorHex);
                      setStage('profile_create');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/12 px-2.5 py-1 text-[10.5px] font-bold text-[#F9F0D6] hover:bg-white/20"
                  >
                    <User className="h-3 w-3" />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goStage('profile_manage', true)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#C99A4E]/55 bg-[#F5A623]/15 px-2.5 py-1 text-[10.5px] font-bold text-[#FDE68A] hover:bg-[#F5A623]/30"
                  >
                    <Users className="h-3 w-3" />
                    <span>Switch Profile</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREDITS (Royal Parchment) */}
      {stage === 'credits' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/82 p-2 backdrop-blur-[2px]">
          <div className="sh-parchment flex max-h-[calc(100dvh-16px)] w-full max-w-[min(460px,calc(100vw-16px))] flex-col items-center gap-2 overflow-y-auto rounded-2xl p-4 text-center text-[#2C2014] shadow-2xl sm:gap-3 sm:p-6">
            <EmpireCrestLogo className="h-14 w-14 sm:h-20 sm:w-20" />
            <div>
              <h2 className="font-serif text-lg font-extrabold text-[#1E140B] sm:text-2xl">
                Empire of Crowns — Desert Siege RTS
              </h2>
              <p className="mt-1 text-xs font-bold text-[#7C4E12] sm:text-sm">
                Created &amp; Directed by Rahmatullah (2026)
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-[#4B3824] sm:text-xs">
                AI-Assisted Web Development · React, TypeScript, Tailwind CSS, Procedural Canvas 2D
                Engine &amp; Web Audio API
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[#B59867] pt-2 font-mono text-[10px] font-bold text-[#5C4426]">
              <span className="inline-flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-[#9C6514]" />
                {activeStats.matchesWon} Wins
              </span>
              <span className="inline-flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-[#9C6514]" />
                {activeTrail.completedMissions.length}/50 Trail
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#9C6514]" />
                {activeStats.fastestVictorySeconds !== null
                  ? formatDuration(activeStats.fastestVictorySeconds)
                  : '—'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => goStage('menu', true)}
              className="mt-1 inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#2C2014] px-5 py-1.5 text-xs font-bold text-[#FDE68A] hover:bg-[#3F2E1C] sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Main Menu</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. CLASSIC STRONGHOLD SKIRMISH LOBBY (Unclipped 4 Lord Cards on 360px height!) */}
      {stage === 'lobby' && (
        <div
          className="fixed inset-0 z-30 flex h-dvh max-h-dvh w-screen max-w-full flex-col justify-between gap-1 overflow-hidden bg-[#0F1E36]/82 p-1.5 backdrop-blur-[2px] sm:gap-2 sm:p-3"
          style={{
            paddingLeft: 'max(0.4rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.4rem, env(safe-area-inset-right, 0px))',
            paddingTop: 'max(0.3rem, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0.3rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Compact Header */}
          <div className="sh-stone-bar flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1 sm:rounded-xl sm:px-3 sm:py-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goStage('newgame', true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-bold text-[#F7EED4] hover:bg-white/20"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Back</span>
              </button>
              <h2 className="font-serif text-xs font-extrabold text-[#F9F0D6] sm:text-base">
                Skirmish Lobby · <span className="text-[#F5A623]">{selectedMap.name}</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={handleExitToPortfolio}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-[#F7EED4] hover:bg-[#F5A623] hover:text-[#1E160E]"
            >
              <X className="h-3 w-3" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>

          {/* Scrollable Middle Body */}
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5 sm:gap-2">
            {/* Compact Map + Minimap Strip */}
            <div className="sh-stone-bar grid shrink-0 grid-cols-[1.3fr_0.7fr] gap-2 rounded-xl p-1.5 sm:grid-cols-12 sm:p-2.5">
              <div className="flex min-w-0 flex-col gap-1 sm:col-span-7">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#F5A623] sm:text-[9.5px]">
                    <MapIcon className="h-3 w-3" />
                    Battlefield Map
                  </span>
                  <span className="font-mono text-[8.5px] text-[#D6C3A0] sm:text-[9px]">
                    {selectedMap.size}×{selectedMap.size}
                  </span>
                </div>
                <div className="sh-lobby-maps grid max-h-[72px] grid-cols-2 gap-1 overflow-y-auto pr-0.5 sm:max-h-[110px]">
                  {MAPS.map((m) => {
                    const active = m.id === mapId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          playClick();
                          setMapId(m.id);
                        }}
                        className={`flex cursor-pointer items-center justify-between rounded border px-1.5 py-0.5 text-left transition-all sm:px-2 sm:py-1 ${
                          active
                            ? 'border-[#F5A623] bg-[#F5A623]/22 text-[#FDE68A]'
                            : 'border-white/10 bg-black/25 text-[#EEDBB3] hover:border-white/30'
                        }`}
                      >
                        <div className="min-w-0 pr-1">
                          <p className="truncate text-[10px] font-bold leading-tight sm:text-[10.5px]">
                            {m.name}
                          </p>
                          <p className="hidden truncate text-[9px] text-[#C4B18E] sm:block">
                            {m.tagline}
                          </p>
                        </div>
                        <span className="shrink-0 rounded bg-black/45 px-1 py-0.5 font-mono text-[8px] font-bold">
                          {m.size}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-center sm:col-span-5">
                <MapMinimapPreview
                  mapId={mapId}
                  slots={slots}
                  className="sh-lobby-minimap h-[72px] w-full sm:h-[114px]"
                />
              </div>
            </div>

            {/* 4 Lord Portrait Cards — Fully Visible & Unclipped */}
            <div className="sh-lobby-lords sh-stone-bar flex min-h-[144px] shrink-0 flex-col gap-1 rounded-xl p-1.5 sm:min-h-0 sm:flex-1 sm:p-2.5">
              <div className="flex shrink-0 items-center justify-between">
                <span className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-[#F5A623] sm:text-[9.5px]">
                  <Users className="h-3 w-3" />
                  Lords &amp; Teams (1v1 · 2v2 · FFA)
                </span>
                <span className="font-mono text-[8.5px] text-[#D6C3A0] sm:text-[9px]">
                  Slot 1 vs AI Lords
                </span>
              </div>

              <div className="grid flex-1 grid-cols-4 gap-1 sm:gap-2.5">
                {slots.map((slot) => {
                  const fac = getFactionById(playerFaction);
                  const lord = getAiLordById(slot.lordId ?? 'emir_tariq');

                  if (!slot.enabled) {
                    return (
                      <button
                        key={slot.slotIndex}
                        type="button"
                        onClick={() => {
                          playClick();
                          updateSlot(slot.slotIndex, {enabled: true});
                        }}
                        className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#C99A4E]/45 bg-black/25 p-1 text-center text-[10px] font-semibold text-[#C9B38C] hover:border-[#F5A623] hover:text-[#F5A623]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add AI</span>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={slot.slotIndex}
                      className="flex min-w-0 flex-col justify-between gap-1 rounded-lg border border-[#C99A4E]/50 bg-gradient-to-b from-[#33271B] to-[#1D160F] p-1 sm:p-2"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="rounded bg-[#0F1E36] px-1 py-0.5 font-mono text-[8px] font-bold text-[#FDE68A] sm:px-1.5 sm:text-[8.5px]">
                          T{slot.team}
                        </span>
                        {!slot.isHuman ? (
                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              updateSlot(slot.slotIndex, {enabled: false});
                            }}
                            aria-label="Remove AI Lord"
                            className="cursor-pointer rounded bg-rose-950/60 p-0.5 text-rose-300 hover:bg-rose-800"
                          >
                            <Trash2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          </button>
                        ) : (
                          <span className="rounded bg-[#F5A623] px-1 py-0.5 font-mono text-[7.5px] font-black text-[#1B140C] sm:text-[8px]">
                            YOU
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col items-center text-center">
                        <LordPortraitSvg
                          lordId={slot.isHuman ? 'player' : lord.id}
                          accentHex={slot.isHuman ? fac.bannerHex : lord.bannerHex}
                          className="sh-lord-portrait h-8 w-8 sm:h-14 sm:w-14"
                        />
                        {slot.isHuman ? (
                          <div className="mt-0.5 flex w-full flex-col items-center gap-0.5 sm:mt-1 sm:gap-1">
                            <p className="truncate text-[9.5px] font-extrabold text-[#FDE68A] sm:text-xs">
                              {fac.shortName}
                            </p>
                            <div className="flex flex-wrap justify-center gap-0.5">
                              {FACTIONS.map((f) => (
                                <button
                                  key={f.id}
                                  type="button"
                                  onClick={() => {
                                    playClick();
                                    setPlayerFaction(f.id);
                                  }}
                                  title={f.name}
                                  className={`h-3 w-3 cursor-pointer rounded-full border sm:h-4 sm:w-4 ${
                                    playerFaction === f.id
                                      ? 'scale-110 border-[#FDE047] ring-1 ring-[#F5A623]'
                                      : 'border-white/30 opacity-70 hover:opacity-100'
                                  }`}
                                  style={{backgroundColor: f.bannerHex}}
                                />
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-0.5 w-full sm:mt-1">
                            <select
                              value={lord.id}
                              onChange={(e) =>
                                updateSlot(slot.slotIndex, {
                                  lordId: e.target.value as AiLordId,
                                })
                              }
                              className="w-full cursor-pointer rounded border border-[#C99A4E]/50 bg-[#120E0A] px-1 py-0.5 text-[9px] font-bold text-[#F9F0D6] sm:text-[10.5px]"
                            >
                              {AI_LORDS.map((l) => (
                                <option key={l.id} value={l.id}>
                                  {l.name}
                                </option>
                              ))}
                            </select>
                            <div className="mt-0.5 truncate font-mono text-[8px] text-amber-400 sm:text-[8.5px]">
                              {'★'.repeat(lord.difficultyStars)} · {lord.archetype}
                            </div>
                          </div>
                        )}
                      </div>

                      <select
                        aria-label="Team"
                        value={slot.team}
                        onChange={(e) =>
                          updateSlot(slot.slotIndex, {
                            team: Number(e.target.value) as 1 | 2 | 3 | 4,
                          })
                        }
                        className="w-full cursor-pointer rounded border border-[#C99A4E]/45 bg-[#0F1E36] py-0.5 text-center font-mono text-[8.5px] font-bold text-[#FDE68A] sm:text-[9px]"
                      >
                        <option value={1}>Team 1</option>
                        <option value={2}>Team 2</option>
                        <option value={3}>Team 3</option>
                        <option value={4}>Team 4</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BOTTOM SETUP BAR */}
          <div className="sh-stone-bar flex shrink-0 flex-wrap items-center justify-between gap-1.5 rounded-lg px-2 py-1 sm:gap-2 sm:rounded-xl sm:px-3 sm:py-2">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1">
                <span className="font-mono text-[9.5px] font-bold uppercase text-[#C9B38C]">
                  Mode:
                </span>
                {(['standard', 'crusader', 'deathmatch'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => {
                      playClick();
                      setStartCondition(sc);
                    }}
                    className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold capitalize transition-all ${
                      startCondition === sc
                        ? 'bg-[#F5A623] text-[#1D150E]'
                        : 'bg-white/10 text-[#EEDBB3] hover:bg-white/20'
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <span className="font-mono text-[9.5px] font-bold uppercase text-[#C9B38C]">
                  Peace:
                </span>
                {([0, 120, 300] as const).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => {
                      playClick();
                      setPeaceTimeSec(pt);
                    }}
                    className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-all ${
                      peaceTimeSec === pt
                        ? 'bg-sky-500 text-white'
                        : 'bg-white/10 text-[#EEDBB3] hover:bg-white/20'
                    }`}
                  >
                    {pt === 0 ? 'Off' : `${pt / 60}m`}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleStartSkirmish()}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#F5A623] px-5 py-1.5 text-xs font-black text-[#1A130B] shadow-[0_6px_20px_rgba(245,166,35,0.42)] transition-all hover:scale-[1.02] hover:bg-[#FDE047] sm:min-h-[40px] sm:rounded-xl sm:px-6 sm:text-sm"
            >
              <Swords className="h-4 w-4" strokeWidth={2.3} />
              <span>Start Battle</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. AUTHENTIC 50-MISSION EXTREME TRAIL */}
      {stage === 'trail' && (
        <ExtremeTrail50View
          playerFaction={playerFaction}
          progress={activeTrail}
          onBack={() => goStage('newgame', true)}
          onExit={handleExitToPortfolio}
          onStartMission={(id) => void handleStartTrailMission(id)}
          onSkipMission={handleSkipMission}
          onUiClick={playClick}
        />
      )}

      {/* 4. FREE BUILD PICKER */}
      {stage === 'freebuild' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0F1E36]/80 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-16px)] w-full max-w-[min(512px,calc(100vw-16px))] flex-col gap-2.5 overflow-y-auto rounded-2xl p-3 sm:gap-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[#C99A4E]/35 pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goStage('newgame', true)}
                  className="cursor-pointer rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-[#F7EED4] hover:bg-white/20"
                >
                  ← Back
                </button>
                <h2 className="font-serif text-sm font-extrabold text-[#F5A623] sm:text-lg">
                  Free Build Sandbox
                </h2>
              </div>
              <button
                type="button"
                onClick={handleExitToPortfolio}
                className="cursor-pointer rounded-lg p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <MapMinimapPreview
              mapId={mapId}
              slots={[{slotIndex: 0, enabled: true, isHuman: true, team: 1, factionId: playerFaction}]}
              className="sh-lobby-minimap h-28 w-full sm:h-36"
            />

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setMapId(m.id);
                  }}
                  className={`cursor-pointer rounded-lg border px-2 py-1 text-left text-[10.5px] font-bold ${
                    mapId === m.id
                      ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#FDE68A]'
                      : 'border-white/12 bg-white/5 text-[#EEDBB3]'
                  }`}
                >
                  <div className="truncate">{m.name}</div>
                  <div className="font-mono text-[8.5px] text-[#C4B18E]">
                    {m.size}×{m.size}
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleStartFreeBuild()}
              className="inline-flex min-h-[38px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-[#0F1E36] hover:bg-emerald-400 sm:min-h-[44px] sm:text-sm"
            >
              <Shield className="h-4 w-4" />
              <span>Start Building on {selectedMap.name}</span>
            </button>
          </div>
        </div>
      )}

      {/* PRE-BATTLE LOADING SCREEN (0% -> 100%, ONLY when launching battle) */}
      {stage === 'loading' && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0F1E36] px-6">
          <div
            aria-hidden="true"
            className="launcher-grid-pattern pointer-events-none absolute inset-0 opacity-55"
          />
          <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
            <EmpireCrestLogo className="mb-2 h-20 w-20 drop-shadow-[0_12px_28px_rgba(245,166,35,0.28)] sm:mb-3 sm:h-24 sm:w-24" />
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#F5A623]">
              {loadMatchupLabel}
            </p>
            <h2 className="mt-1 font-serif text-xl font-extrabold tracking-wide text-[#F7EED4] sm:text-3xl">
              EMPIRE OF <span className="text-[#F5A623]">CROWNS</span>
            </h2>

            {loadError ? (
              <div className="mt-5 w-full rounded-2xl border border-rose-400/35 bg-rose-950/55 p-4 text-left">
                <p className="text-sm font-semibold text-rose-200">Canvas Error</p>
                <pre className="mt-1.5 max-h-36 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/35 p-2 font-mono text-[10px] leading-relaxed text-rose-100/85">
                  {loadError}
                </pre>
                <button
                  type="button"
                  onClick={handleReturnToMenu}
                  className="mt-3 inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FAF8F3] px-4 py-2 text-xs font-semibold text-[#0F1E36]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Main Menu</span>
                </button>
              </div>
            ) : (
              <>
                <div className="mt-5 w-full">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#EEDBB3]">{loadLabel}</span>
                    <span className="font-mono font-bold text-[#F5A623] tabular-nums">
                      {loadPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#C99A4E]/45 bg-[#1B150E]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D97706] to-[#F5A623] transition-all duration-150"
                      style={{width: `${loadPercent}%`}}
                    />
                  </div>
                </div>
                <div className="mt-4 w-full rounded-xl border border-[#C99A4E]/30 bg-[#1B150E]/75 px-3.5 py-2 text-[11px] leading-relaxed text-[#EEDBB3]">
                  <span className="mr-1.5 font-mono font-bold text-[#F5A623]">TIP</span>
                  {LOADING_TIPS[tipIndex]}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* IN-GAME PAUSE / SAVE / LOAD MENU */}
      {showPauseMenu && stage === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/78 p-2 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex max-h-[calc(100dvh-16px)] w-full max-w-[min(360px,calc(100vw-16px))] flex-col gap-1.5 overflow-y-auto rounded-2xl p-3 text-center sm:gap-2 sm:p-4">
            {pauseSubPanel === 'main' ? (
              <>
                <h3 className="font-serif text-base font-extrabold text-[#F9F0D6] sm:text-lg">
                  Battle Paused
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setShowPauseMenu(false);
                  }}
                  className="min-h-[34px] cursor-pointer rounded-xl bg-[#F5A623] text-xs font-black text-[#1A130B] hover:bg-[#FDE047] sm:min-h-[38px] sm:text-sm"
                >
                  Resume Battle
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleSaveActiveMatch}
                    className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-400/45 bg-emerald-950/50 text-xs font-bold text-emerald-200 hover:bg-emerald-900/60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Match</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSlide();
                      setPauseSubPanel('load');
                    }}
                    className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-sky-400/45 bg-sky-950/50 text-xs font-bold text-sky-200 hover:bg-sky-900/60"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>Load Match</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRetryCurrent()}
                  className="inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 text-xs font-semibold text-[#F9F0D6] hover:bg-white/20 sm:text-sm"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={handleReturnToMenu}
                  className="min-h-[34px] cursor-pointer rounded-xl border border-[#C99A4E]/45 bg-white/5 text-xs font-semibold text-[#EEDBB3] hover:bg-white/15 sm:text-sm"
                >
                  Main Menu
                </button>
                <button
                  type="button"
                  onClick={handleExitToPortfolio}
                  className="min-h-[34px] cursor-pointer rounded-xl border border-rose-400/35 bg-rose-950/40 text-xs font-semibold text-rose-200 hover:bg-rose-900/60 sm:text-sm"
                >
                  Exit to Portfolio
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-white/15 pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSlide();
                      setPauseSubPanel('main');
                    }}
                    className="cursor-pointer rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#F7EED4]"
                  >
                    ← Back
                  </button>
                  <span className="font-serif text-sm font-extrabold text-[#F5A623]">
                    Load Saved Match
                  </span>
                  <span className="w-8" />
                </div>
                {savedBattles.length === 0 ? (
                  <p className="py-4 text-[11px] text-[#D6C3A0]">No saved battles yet.</p>
                ) : (
                  <div className="flex max-h-[200px] flex-col gap-1 overflow-y-auto text-left">
                    {savedBattles.map((sav) => (
                      <button
                        key={sav.id}
                        type="button"
                        onClick={() => handleLoadSavedBattle(sav)}
                        className="flex cursor-pointer items-center justify-between rounded-lg border border-[#C99A4E]/40 bg-black/30 px-2.5 py-1.5 hover:border-[#F5A623]"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate text-[11px] font-bold text-[#FDE68A]">{sav.title}</p>
                          <p className="font-mono text-[9px] text-[#D6C3A0]">
                            {formatDuration(sav.elapsedSeconds)} · {sav.gold}G · {sav.unitCount} units
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[9.5px] font-black text-[#F5A623]">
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F1E36]/84 p-2 backdrop-blur-[2px]">
          <div className="sh-end-modal flex max-h-[calc(100dvh-14px)] w-full max-w-[min(430px,calc(100vw-16px))] flex-col items-center overflow-y-auto rounded-2xl border-2 border-[#F5A623] bg-gradient-to-b from-[#2E2419] to-[#131E33] p-3 text-center shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="mb-1.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5A623]/20 text-[#F5A623] sm:mb-3 sm:h-14 sm:w-14 sm:rounded-2xl">
              {stage === 'victory' ? (
                <Trophy className="h-5 w-5 sm:h-8 sm:w-8" />
              ) : (
                <X className="h-5 w-5 text-rose-400 sm:h-8 sm:w-8" />
              )}
            </div>
            <h2 className="font-serif text-xl font-extrabold leading-tight text-[#F9F0D6] sm:text-3xl">
              {stage === 'victory' ? 'VICTORY!' : 'DEFEAT'}
            </h2>
            {snapshot.matchSummary.isNewRecord && (
              <span className="mt-1 rounded-full bg-emerald-500/20 px-3 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                New Fastest Record!
              </span>
            )}
            <div className="mt-2.5 grid w-full grid-cols-2 gap-1.5 text-[10.5px] sm:mt-4 sm:gap-2 sm:text-xs">
              <div className="rounded-lg bg-black/30 p-1.5 sm:rounded-xl sm:p-2.5">
                <span className="text-[#C4B18E]">Time</span>
                <p className="font-mono text-sm font-bold text-[#F9F0D6] sm:text-base">
                  {formatDuration(snapshot.matchSummary.elapsedSeconds)}
                </p>
              </div>
              <div className="rounded-lg bg-black/30 p-1.5 sm:rounded-xl sm:p-2.5">
                <span className="text-[#C4B18E]">Defeated</span>
                <p className="font-mono text-sm font-bold text-[#F9F0D6] sm:text-base">
                  {snapshot.matchSummary.enemiesDefeated}
                </p>
              </div>
              <div className="rounded-lg bg-black/30 p-1.5 sm:rounded-xl sm:p-2.5">
                <span className="text-[#C4B18E]">Built</span>
                <p className="font-mono text-sm font-bold text-[#F9F0D6] sm:text-base">
                  {snapshot.matchSummary.buildingsConstructed}
                </p>
              </div>
              <div className="rounded-lg bg-black/30 p-1.5 sm:rounded-xl sm:p-2.5">
                <span className="text-[#C4B18E]">Outposts</span>
                <p className="font-mono text-sm font-bold text-[#F9F0D6] sm:text-base">
                  {snapshot.matchSummary.outpostsCaptured}
                </p>
              </div>
            </div>
            <div className="mt-3 flex w-full gap-2 sm:mt-5">
              <button
                type="button"
                onClick={() => void handleRetryCurrent()}
                className="flex-1 cursor-pointer rounded-lg bg-[#F5A623] py-2 text-xs font-black text-[#1A130B] hover:bg-[#FDE047] sm:rounded-xl sm:py-2.5 sm:text-sm"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={handleReturnToMenu}
                className="flex-1 cursor-pointer rounded-lg border border-[#C99A4E]/60 bg-white/10 py-2 text-xs font-bold text-[#F9F0D6] hover:bg-white/20 sm:rounded-xl sm:py-2.5 sm:text-sm"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HOURGLASS (~420ms) SAVE / LOAD OVERLAY */}
      {hourglassText && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0F1E36]/82 backdrop-blur-[2px]">
          <div className="sh-stone-bar flex flex-col items-center gap-2 rounded-2xl px-7 py-5 text-center">
            <Hourglass className="sh-hourglass-spin h-9 w-9 text-[#F5A623]" strokeWidth={2} />
            <p className="font-serif text-sm font-extrabold text-[#FDE68A]">{hourglassText}</p>
          </div>
        </div>
      )}

      {/* MOBILE PORTRAIT GUARD */}
      {showPortraitGuard && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0F1E36]/96 p-6 text-center">
          <RotateCw
            className="mb-4 h-12 w-12 animate-spin text-[#F5A623]"
            style={{animationDuration: '4s'}}
          />
          <h3 className="font-serif text-xl font-bold text-[#F9F0D6]">
            Putar Ponsel ke Posisi Landscape ↻
          </h3>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#D6C3A0]">
            Mode landscape memberi pandangan penuh atas medan perang 64×64 dan HUD kastil klasik.
          </p>
          <button
            type="button"
            onClick={() => setAllowPortraitOverride(true)}
            className="mt-5 cursor-pointer rounded-xl border border-[#C99A4E]/55 bg-white/10 px-4 py-2 text-xs font-bold text-[#F9F0D6]"
          >
            Lanjut Portrait
          </button>
        </div>
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
});
