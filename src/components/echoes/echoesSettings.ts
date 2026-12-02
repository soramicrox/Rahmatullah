export interface EchoesSettings {
  graphics: {
    quality: 'low' | 'medium' | 'high';
    textureQuality: 'standard' | 'high';
    bloom: boolean;
    particles: boolean;
    fpsLimit: 30 | 60 | 0;
    brightness: number;
  };
  audio: {
    musicVolume: number;
    sfxVolume: number;
    engineVolume: number;
    radarVolume: number;
  };
  controls: {
    sensitivity: number;
    invertY: boolean;
    touchJoystick: boolean;
  };
  hud: {
    showHud: boolean;
    showMarkers: boolean;
    showPanels: boolean;
  };
}

export const DEFAULT_ECHOES_SETTINGS: EchoesSettings = {
  graphics: {
    quality: 'high',
    textureQuality: 'high',
    bloom: true,
    particles: true,
    fpsLimit: 60,
    brightness: 100,
  },
  audio: {
    musicVolume: 60,
    sfxVolume: 75,
    engineVolume: 50,
    radarVolume: 70,
  },
  controls: {
    sensitivity: 50,
    invertY: false,
    touchJoystick: true,
  },
  hud: {
    showHud: true,
    showMarkers: true,
    showPanels: true,
  },
};

const STORAGE_KEY = 'echoes_of_the_void_settings_v02';

export function loadEchoesSettings(): EchoesSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ECHOES_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<EchoesSettings>;
    return {
      graphics: {...DEFAULT_ECHOES_SETTINGS.graphics, ...parsed.graphics},
      audio: {...DEFAULT_ECHOES_SETTINGS.audio, ...parsed.audio},
      controls: {...DEFAULT_ECHOES_SETTINGS.controls, ...parsed.controls},
      hud: {...DEFAULT_ECHOES_SETTINGS.hud, ...parsed.hud},
    };
  } catch {
    return DEFAULT_ECHOES_SETTINGS;
  }
}

export function saveEchoesSettings(settings: EchoesSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

type SfxKey =
  | 'hover'
  | 'click'
  | 'close'
  | 'scanner'
  | 'warp'
  | 'boost'
  | 'discovery'
  | 'shutter';

const SFX_PATHS: Record<SfxKey, string> = {
  hover: '/audio/ui_hover.mp3',
  click: '/audio/ui_click.mp3',
  close: '/audio/ui_click_tutup.mp3',
  scanner: '/audio/ui_scanner.mp3',
  warp: '/audio/ui_warp_hyperdrive.mp3',
  boost: '/audio/thruster_boost.mp3',
  discovery: '/audio/space_discovery.mp3',
  shutter: '/audio/kamera_shutter.mp3',
};

class VoidAudioEngine {
  private bgm: HTMLAudioElement | null = null;
  private sfxBank: Partial<Record<SfxKey, HTMLAudioElement>> = {};
  private volumes = {
    music: 0.6,
    sfx: 0.75,
    engine: 0.5,
    radar: 0.7,
  };
  private started = false;

  private ensureInit() {
    if (this.started) return;
    this.started = true;

    const bgm = new Audio('/audio/space_backsound.mp3');
    bgm.loop = true;
    bgm.preload = 'auto';
    bgm.volume = this.volumes.music * 0.7;
    this.bgm = bgm;

    (['hover', 'click', 'close'] as SfxKey[]).forEach((key) => {
      const audio = new Audio(SFX_PATHS[key]);
      audio.preload = 'auto';
      this.sfxBank[key] = audio;
    });
  }

  start(settings: EchoesSettings) {
    this.updateVolumes(settings);
    this.ensureInit();

    if (this.bgm) {
      this.bgm.volume = this.volumes.music * 0.7;
      if (this.bgm.paused && this.volumes.music > 0.01) {
        void this.bgm.play().catch(() => {
          // Will start on next user interaction if blocked
        });
      }
    }
  }

  updateVolumes(settings: EchoesSettings) {
    this.volumes = {
      music: settings.audio.musicVolume / 100,
      sfx: settings.audio.sfxVolume / 100,
      engine: settings.audio.engineVolume / 100,
      radar: settings.audio.radarVolume / 100,
    };

    if (this.bgm) {
      this.bgm.volume = this.volumes.music * 0.7;
      if (this.volumes.music <= 0.01 && !this.bgm.paused) {
        this.bgm.pause();
      } else if (this.volumes.music > 0.01 && this.bgm.paused && this.started) {
        void this.bgm.play().catch(() => {});
      }
    }
  }

  private playSfx(key: SfxKey, scale: number) {
    this.ensureInit();
    if (scale <= 0.01) return;
    let audio = this.sfxBank[key];
    if (!audio) {
      audio = new Audio(SFX_PATHS[key]);
      this.sfxBank[key] = audio;
    }
    try {
      audio.volume = Math.min(1, Math.max(0, scale));
      audio.currentTime = 0;
      void audio.play().catch(() => {});
    } catch {
      // Ignore
    }
  }

  playHover() {
    this.playSfx('hover', this.volumes.sfx * 0.55);
  }

  playClick() {
    this.playSfx('click', this.volumes.sfx * 0.85);
  }

  playClose() {
    this.playSfx('close', this.volumes.sfx * 0.85);
  }

  playScanner() {
    this.playSfx('scanner', this.volumes.radar * 0.85);
  }

  playWarp() {
    this.playSfx('warp', this.volumes.sfx * 0.9);
  }

  playBoost() {
    this.playSfx('boost', this.volumes.engine * 0.85);
  }

  playDiscovery() {
    this.playSfx('discovery', this.volumes.music * 0.85);
  }

  playShutter() {
    this.playSfx('shutter', this.volumes.sfx * 0.9);
  }

  stop() {
    if (this.bgm) {
      this.bgm.pause();
      this.bgm.currentTime = 0;
    }
    Object.values(this.sfxBank).forEach((audio) => {
      if (!audio) return;
      audio.pause();
      audio.currentTime = 0;
    });
    this.started = false;
    this.bgm = null;
    this.sfxBank = {};
  }
}

export const voidAudio = new VoidAudioEngine();
