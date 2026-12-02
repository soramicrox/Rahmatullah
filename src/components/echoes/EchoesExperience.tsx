import {useCallback, useEffect, useState} from 'react';
import {AnimatePresence} from 'motion/react';
import {
  type EchoesSettings,
  loadEchoesSettings,
  saveEchoesSettings,
  voidAudio,
} from './echoesSettings';
import {VoidLoadingScreen} from './VoidLoadingScreen';
import {VoidMenuCanvas} from './VoidMenuCanvas';
import {VoidMainMenu} from './VoidMainMenu';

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

const SAVE_KEY = 'echoes_of_the_void_save_v02';

interface EchoesExperienceProps {
  onExit: () => void;
}

export function EchoesExperience({onExit}: EchoesExperienceProps) {
  const [settings, setSettings] = useState<EchoesSettings>(() => loadEchoesSettings());
  const [phase, setPhase] = useState<'loading' | 'menu'>('loading');
  const [assetProgress, setAssetProgress] = useState(0);
  const [displayProgress, setDisplayProgress] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasSaveData, setHasSaveData] = useState(() => {
    try {
      return Boolean(window.localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  });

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

  // Smoothly catch up displayProgress to real Three.js asset loading progress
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

  const handleStartMission = (mode: 'Free Roam' | 'Expedition') => {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({mode, timestamp: Date.now()}));
      setHasSaveData(true);
    } catch {
      // Ignore
    }
  };

  const handleAbort = async () => {
    voidAudio.stop();
    await exitGameFullscreen();
    onExit();
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#02040A] text-white select-none">
      <VoidMenuCanvas
        settings={settings}
        onLoadProgress={handleLoadProgress}
        onSceneReady={handleSceneReady}
      />

      {phase === 'menu' && (
        <VoidMainMenu
          settings={settings}
          hasSaveData={hasSaveData}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onUpdateSettings={handleUpdateSettings}
          onStartMission={handleStartMission}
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
