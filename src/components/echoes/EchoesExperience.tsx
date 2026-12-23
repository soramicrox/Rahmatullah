import {useCallback, useEffect, useRef, useState} from 'react';
import {AnimatePresence} from 'motion/react';
import {
  type EchoesSettings,
  loadEchoesSettings,
  saveEchoesSettings,
  voidAudio,
} from './echoesSettings';
import {SHIP_CATALOG} from './shipCatalog';
import {
  ALL_CELESTIAL_BODIES,
  loadVoidSavePoint,
  saveVoidSavePoint,
  type SectorId,
  type VoidSavePoint,
} from './solarSystemData';
import {CHARACTER_CATALOG} from './surfaceWorldData';
import {VoidLoadingScreen} from './VoidLoadingScreen';
import {VoidMenuCanvas} from './VoidMenuCanvas';
import {VoidMainMenu} from './VoidMainMenu';
import {
  type CameraViewMode,
  type FlightInputState,
  type FlightTelemetry,
  VoidFlightCanvas,
} from './VoidFlightCanvas';
import {VoidFlightHud} from './VoidFlightHud';
import {type SurfaceInputState, VoidSurfaceCanvas} from './VoidSurfaceCanvas';
import {VoidSurfaceHud} from './VoidSurfaceHud';

type OrientationScreen = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'portrait') => Promise<void>;
  unlock?: () => void;
};

export async function enterGameFullscreen() {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    // Ignore
  }
  try {
    const orientation = screen.orientation as OrientationScreen | undefined;
    if (orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // Ignore
  }
}

export async function exitGameFullscreen() {
  try {
    const orientation = screen.orientation as OrientationScreen | undefined;
    orientation?.unlock?.();
  } catch {
    // Ignore
  }
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // Ignore
  }
}

interface EchoesExperienceProps {
  onExit: () => void;
}

export function EchoesExperience({onExit}: EchoesExperienceProps) {
  const [settings, setSettings] = useState<EchoesSettings>(() => loadEchoesSettings());
  const [phase, setPhase] = useState<'loading' | 'menu' | 'playing' | 'surface'>('loading');
  const [activeSector, setActiveSector] = useState<SectorId>('solar');
  const [missionMode, setMissionMode] = useState<'Free Roam' | 'Expedition'>('Free Roam');
  const [cameraMode, setCameraMode] = useState<CameraViewMode>('third-person');
  const [isPhotoMode, setIsPhotoMode] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [telemetry, setTelemetry] = useState<FlightTelemetry | null>(null);
  const [trafficAlert, setTrafficAlert] = useState<string | null>(null);
  const [warpRequest, setWarpRequest] = useState<{id: string; seq: number} | null>(null);
  const [photoCaptureSeq, setPhotoCaptureSeq] = useState(0);
  const [surfaceScanSeq, setSurfaceScanSeq] = useState(0);
  const [blackHoleSeq, setBlackHoleSeq] = useState(0);

  const [landedBodyId, setLandedBodyId] = useState<string>('moon');
  const [orbitReturnBodyId, setOrbitReturnBodyId] = useState<string | null>(null);
  const [surfaceCoords, setSurfaceCoords] = useState({x: 0, z: 4, alt: 0, nearShip: true});
  const [resumeFlightTransform, setResumeFlightTransform] = useState<{
    pos: [number, number, number];
    quat: [number, number, number, number];
  } | null>(null);
  const [resumeSurfaceXZ, setResumeSurfaceXZ] = useState<[number, number] | null>(null);
  const [savePoint, setSavePoint] = useState<VoidSavePoint | null>(() => loadVoidSavePoint());

  const flightInputRef = useRef<FlightInputState>({
    pitch: 0,
    yaw: 0,
    thrust: false,
    boost: false,
    brake: false,
    reverse: false,
  });

  const surfaceInputRef = useRef<SurfaceInputState>({
    moveX: 0,
    moveY: 0,
    sprint: false,
    jetpack: false,
    descend: false,
    boostForward: false,
    speedMultiplier: 1,
  });

  const [assetProgress, setAssetProgress] = useState(0);
  const [displayProgress, setDisplayProgress] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const [selectedShipId, setSelectedShipId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('eov_ship_id') || 'hyperion';
    } catch {
      return 'hyperion';
    }
  });
  const [selectedLiveryId, setSelectedLiveryId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('eov_livery_id') || 'original';
    } catch {
      return 'original';
    }
  });
  const [shipYawOffsetDeg, setShipYawOffsetDeg] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem('eov_ship_yaw') || 0);
    } catch {
      return 0;
    }
  });
  const [selectedCharId, setSelectedCharId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('eov_char_id') || 'aether';
    } catch {
      return 'aether';
    }
  });

  const hasSaveData = Boolean(savePoint);
  const savedLocationLabel = savePoint
    ? savePoint.phase === 'surface'
      ? `Surface: ${ALL_CELESTIAL_BODIES.find((b) => b.id === savePoint.bodyId)?.name ?? savePoint.bodyId}`
      : `Space Orbit`
    : null;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    voidAudio.start(settings);

    return () => {
      document.body.style.overflow = prevOverflow;
      voidAudio.stop();
      void exitGameFullscreen();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isMuted) return;
    voidAudio.setMusicMode(phase === 'playing' || phase === 'surface' ? 'flight' : 'menu', settings);
  }, [phase, isMuted, settings]);

  useEffect(() => {
    if (phase !== 'loading') return;

    const timer = window.setInterval(() => {
      setDisplayProgress((prev) => {
        const target = sceneReady ? 100 : Math.min(95, Math.max(prev + 4, assetProgress));
        if (prev >= target) return prev;
        return Math.min(target, prev + 6);
      });
    }, 65);

    return () => window.clearInterval(timer);
  }, [phase, assetProgress, sceneReady]);

  useEffect(() => {
    if (displayProgress < 100 || !sceneReady || phase !== 'loading') return;
    const t = window.setTimeout(() => setPhase('menu'), 420);
    return () => window.clearTimeout(t);
  }, [displayProgress, sceneReady, phase]);

  const handleLoadProgress = useCallback((pct: number) => {
    setAssetProgress(pct);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleSelectShip = (id: string) => {
    setSelectedShipId(id);
    const def = SHIP_CATALOG.find((s) => s.id === id);
    const nextYaw = def ? def.defaultYawDeg : 0;
    setShipYawOffsetDeg(nextYaw);
    try {
      window.localStorage.setItem('eov_ship_id', id);
      window.localStorage.setItem('eov_ship_yaw', String(nextYaw));
    } catch {
      // Ignore
    }
  };

  const handleSelectLivery = (id: string) => {
    setSelectedLiveryId(id);
    try {
      window.localStorage.setItem('eov_livery_id', id);
    } catch {
      // Ignore
    }
  };

  const handleChangeYaw = (deg: number) => {
    setShipYawOffsetDeg(deg);
    try {
      window.localStorage.setItem('eov_ship_yaw', String(deg));
    } catch {
      // Ignore
    }
  };

  const handleCycleCharacter = useCallback(() => {
    setSelectedCharId((prev) => {
      const idx = CHARACTER_CATALOG.findIndex((c) => c.id === prev);
      const next = CHARACTER_CATALOG[(idx + 1) % CHARACTER_CATALOG.length].id;
      try {
        window.localStorage.setItem('eov_char_id', next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleUpdateSettings = (next: EchoesSettings) => {
    setSettings(next);
    saveEchoesSettings(next);
    if (!isMuted) {
      voidAudio.updateVolumes(next);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (nextMuted) {
      voidAudio.updateVolumes({
        ...settings,
        audio: {musicVolume: 0, sfxVolume: 0, engineVolume: 0, radarVolume: 0},
      });
    } else {
      voidAudio.start(settings);
      voidAudio.updateVolumes(settings);
    }
  };

  const handleCycleCamera = useCallback(() => {
    setCameraMode((prev) =>
      prev === 'third-person' ? 'cockpit' : prev === 'cockpit' ? 'free' : 'third-person',
    );
  }, []);

  const handleTrafficAlert = useCallback((msg: string) => {
    setTrafficAlert(msg);
    window.setTimeout(() => setTrafficAlert(null), 2800);
  }, []);

  const handleStartMission = (mode: 'Free Roam' | 'Expedition') => {
    setMissionMode(mode);
    setActiveSector('solar');
    setOrbitReturnBodyId(null);
    setResumeFlightTransform(null);
    setResumeSurfaceXZ(null);
    setIsPaused(false);
    setIsPhotoMode(false);
    setCameraMode('third-person');
    setPhase('playing');
    const fresh: VoidSavePoint = {mode, sector: 'solar', phase: 'playing', timestamp: Date.now()};
    saveVoidSavePoint(fresh);
    setSavePoint(fresh);
  };

  const handleResumeMission = () => {
    const sp = loadVoidSavePoint();
    if (!sp) {
      handleStartMission('Free Roam');
      return;
    }
    setMissionMode(sp.mode);
    setActiveSector(sp.sector ?? 'solar');
    setOrbitReturnBodyId(null);
    setIsPaused(false);
    setIsPhotoMode(false);
    if (sp.phase === 'surface' && sp.bodyId) {
      const safeBodyId = sp.bodyId === 'earth' ? 'elysia-prime' : sp.bodyId;
      setLandedBodyId(safeBodyId);
      setResumeSurfaceXZ(sp.surfaceXZ ?? [0, 4]);
      setPhase('surface');
    } else {
      setResumeFlightTransform(
        sp.shipPos && sp.shipQuat ? {pos: sp.shipPos, quat: sp.shipQuat} : null,
      );
      setCameraMode('third-person');
      setPhase('playing');
    }
  };

  const handleAbort = async () => {
    voidAudio.stop();
    await exitGameFullscreen();
    onExit();
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#02040A] text-white select-none">
      {phase === 'loading' || phase === 'menu' ? (
        <VoidMenuCanvas
          settings={settings}
          selectedShipId={selectedShipId}
          selectedLiveryId={selectedLiveryId}
          shipYawOffsetDeg={shipYawOffsetDeg}
          onLoadProgress={handleLoadProgress}
          onSceneReady={handleSceneReady}
        />
      ) : phase === 'surface' ? (
        <>
          <VoidSurfaceCanvas
            bodyId={landedBodyId}
            settings={settings}
            selectedShipId={selectedShipId}
            selectedLiveryId={selectedLiveryId}
            shipYawOffsetDeg={shipYawOffsetDeg}
            selectedCharId={selectedCharId}
            isPhotoMode={isPhotoMode}
            isPaused={isPaused}
            inputRef={surfaceInputRef}
            photoCaptureSeq={photoCaptureSeq}
            scanSeq={surfaceScanSeq}
            blackHoleSeq={blackHoleSeq}
            initialXZ={resumeSurfaceXZ}
            onUpdateCoords={(x, z, alt, nearShip) => {
              setSurfaceCoords({x, z, alt, nearShip});
              const sp: VoidSavePoint = {
                mode: missionMode,
                sector: activeSector,
                phase: 'surface',
                bodyId: landedBodyId,
                surfaceXZ: [x, z],
                timestamp: Date.now(),
              };
              saveVoidSavePoint(sp);
              setSavePoint(sp);
            }}
          />
          <VoidSurfaceHud
            bodyId={landedBodyId}
            settings={settings}
            selectedShipId={selectedShipId}
            selectedLiveryId={selectedLiveryId}
            shipYawOffsetDeg={shipYawOffsetDeg}
            selectedCharId={selectedCharId}
            isPhotoMode={isPhotoMode}
            isPaused={isPaused}
            coords={surfaceCoords}
            inputRef={surfaceInputRef}
            onCycleCharacter={handleCycleCharacter}
            onTogglePhotoMode={() => setIsPhotoMode((prev) => !prev)}
            onCapturePhoto={() => setPhotoCaptureSeq((s) => s + 1)}
            onTriggerScan={() => setSurfaceScanSeq((s) => s + 1)}
            onSummonBlackHole={() => setBlackHoleSeq((s) => s + 1)}
            onSetPaused={setIsPaused}
            onTakeOff={() => {
              setOrbitReturnBodyId(landedBodyId);
              setIsPaused(false);
              setIsPhotoMode(false);
              setCameraMode('third-person');
              setPhase('playing');
            }}
            onUpdateSettings={handleUpdateSettings}
            onSelectShip={handleSelectShip}
            onSelectLivery={handleSelectLivery}
            onChangeYaw={handleChangeYaw}
            onReturnToMenu={() => {
              setIsPaused(false);
              setIsPhotoMode(false);
              setPhase('menu');
            }}
          />
        </>
      ) : (
        <>
          <VoidFlightCanvas
            settings={settings}
            activeSector={activeSector}
            selectedShipId={selectedShipId}
            selectedLiveryId={selectedLiveryId}
            shipYawOffsetDeg={shipYawOffsetDeg}
            cameraMode={cameraMode}
            isPhotoMode={isPhotoMode}
            isPaused={isPaused}
            inputRef={flightInputRef}
            startBodyId={orbitReturnBodyId}
            initialTransform={resumeFlightTransform}
            warpRequest={warpRequest}
            photoCaptureSeq={photoCaptureSeq}
            onTelemetry={setTelemetry}
            onTrafficAlert={handleTrafficAlert}
            onSwitchSector={(nextSec) => {
              voidAudio.playWarp();
              setOrbitReturnBodyId(nextSec === 'exo' ? 'elysia-prime' : 'earth');
              setResumeFlightTransform(null);
              setActiveSector(nextSec);
            }}
            onSaveFlightPose={(pos, quat) => {
              const sp: VoidSavePoint = {
                mode: missionMode,
                sector: activeSector,
                phase: 'playing',
                shipPos: pos,
                shipQuat: quat,
                timestamp: Date.now(),
              };
              saveVoidSavePoint(sp);
              setSavePoint(sp);
            }}
          />
          <VoidFlightHud
            missionMode={missionMode}
            activeSector={activeSector}
            settings={settings}
            selectedShipId={selectedShipId}
            selectedLiveryId={selectedLiveryId}
            shipYawOffsetDeg={shipYawOffsetDeg}
            cameraMode={cameraMode}
            isPhotoMode={isPhotoMode}
            isPaused={isPaused}
            telemetry={telemetry}
            trafficAlert={trafficAlert}
            inputRef={flightInputRef}
            onCycleCamera={handleCycleCamera}
            onTogglePhotoMode={() => setIsPhotoMode((prev) => !prev)}
            onCapturePhoto={() => setPhotoCaptureSeq((s) => s + 1)}
            onSetPaused={setIsPaused}
            onWarpTo={(id) => setWarpRequest((prev) => ({id, seq: (prev?.seq ?? 0) + 1}))}
            onSwitchSectorAndWarp={(nextSec, bodyId) => {
              setOrbitReturnBodyId(bodyId);
              setResumeFlightTransform(null);
              setActiveSector(nextSec);
            }}
            onUpdateSettings={handleUpdateSettings}
            onSelectShip={handleSelectShip}
            onSelectLivery={handleSelectLivery}
            onChangeYaw={handleChangeYaw}
            onLandOnSurface={(bId) => {
              setLandedBodyId(bId);
              setIsPaused(false);
              setIsPhotoMode(false);
              setPhase('surface');
            }}
            onReturnToMenu={() => {
              setIsPaused(false);
              setIsPhotoMode(false);
              setPhase('menu');
            }}
          />
        </>
      )}

      {phase === 'menu' && (
        <VoidMainMenu
          settings={settings}
          selectedShipId={selectedShipId}
          selectedLiveryId={selectedLiveryId}
          shipYawOffsetDeg={shipYawOffsetDeg}
          hasSaveData={hasSaveData}
          isMuted={isMuted}
          onSelectShip={handleSelectShip}
          onSelectLivery={handleSelectLivery}
          onChangeYaw={handleChangeYaw}
          onToggleMute={handleToggleMute}
          onUpdateSettings={handleUpdateSettings}
          savedLocationLabel={savedLocationLabel}
          onStartMission={handleStartMission}
          onResumeMission={handleResumeMission}
          onExit={() => void handleAbort()}
        />
      )}

      <AnimatePresence>
        {phase === 'loading' && (
          <div className="fixed inset-0 z-30">
            <VoidLoadingScreen progress={displayProgress} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
