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
    joystickSensitivity: number;
    invertY: boolean;
    touchJoystick: boolean;
    joystickSize: 'normal' | 'large' | 'xl';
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
    joystickSensitivity: 40,
    invertY: false,
    touchJoystick: true,
    joystickSize: 'large',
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
  | 'boost'
  | 'discovery'
  | 'shutter';

const SFX_PATHS: Record<SfxKey, string> = {
  hover: '/audio/ui_hover.mp3',
  click: '/audio/ui_click.mp3',
  close: '/audio/ui_click_tutup.mp3',
  scanner: '/audio/ui_scanner.mp3',
  boost: '/audio/thruster_boost.mp3',
  discovery: '/audio/space_discovery.mp3',
  shutter: '/audio/kamera_shutter.mp3',
};

class VoidAudioEngine {
  private bgm: HTMLAudioElement | null = null;
  private bgmTrack: 'menu' | 'flight' = 'menu';
  private sfxBank: Partial<Record<SfxKey, HTMLAudioElement>> = {};
  private volumes = {
    music: 0.6,
    sfx: 0.75,
    engine: 0.5,
    radar: 0.7,
  };
  private started = false;
  private boostCtx: AudioContext | null = null;
  private boostBuffer: AudioBuffer | null = null;
  private boostLoopRange: {start: number; end: number} | null = null;
  private boostSource: AudioBufferSourceNode | null = null;
  private boostGain: GainNode | null = null;
  private boostLoading = false;

  private ensureInit() {
    if (this.started) return;
    this.started = true;

    const bgm = new Audio(this.bgmTrack === 'flight' ? '/audio/space_discovery.mp3' : '/audio/space_backsound.mp3');
    bgm.loop = true;
    bgm.preload = 'auto';
    bgm.volume = this.volumes.music * 0.7;
    this.bgm = bgm;

    void this.preloadGaplessBoost();
    (['hover', 'click', 'close'] as SfxKey[]).forEach((key) => {
      const audio = new Audio(SFX_PATHS[key]);
      audio.preload = 'auto';
      this.sfxBank[key] = audio;
    });
  }

  setMusicMode(mode: 'menu' | 'flight', settings: EchoesSettings) {
    if (this.bgmTrack === mode && this.bgm) return;
    this.bgmTrack = mode;
    if (this.bgm) {
      this.bgm.pause();
      this.bgm.currentTime = 0;
      this.bgm.src = mode === 'flight' ? '/audio/space_discovery.mp3' : '/audio/space_backsound.mp3';
      this.bgm.load();
      this.bgm.volume = this.volumes.music * 0.65;
      if (this.volumes.music > 0.01) {
        void this.bgm.play().catch(() => {});
      }
    } else {
      this.start(settings);
    }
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
    this.playClose();
  }

  private async preloadGaplessBoost() {
    if (this.boostBuffer || this.boostLoading) return;
    this.boostLoading = true;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.boostCtx) {
        this.boostCtx = new AudioCtx();
      }
      const res = await fetch(SFX_PATHS.boost);
      const arr = await res.arrayBuffer();
      const buf = await this.boostCtx.decodeAudioData(arr);
      this.boostBuffer = buf;

      // Auto-detect steady loud region to skip intro/outro silence & fade-out!
      const data = buf.getChannelData(0);
      let maxAmp = 0;
      for (let i = 0; i < data.length; i += 8) {
        const a = Math.abs(data[i]);
        if (a > maxAmp) maxAmp = a;
      }
      const thresh = maxAmp * 0.2;
      let firstIdx = 0;
      let lastIdx = data.length - 1;
      for (let i = 0; i < data.length; i++) {
        if (Math.abs(data[i]) >= thresh) {
          firstIdx = i;
          break;
        }
      }
      for (let i = data.length - 1; i >= 0; i--) {
        if (Math.abs(data[i]) >= thresh) {
          lastIdx = i;
          break;
        }
      }
      const sr = buf.sampleRate;
      const activeStart = firstIdx / sr;
      const activeEnd = lastIdx / sr;
      const span = activeEnd - activeStart;
      if (span > 0.45) {
        this.boostLoopRange = {
          start: activeStart + span * 0.14,
          end: activeEnd - span * 0.14,
        };
      } else {
        this.boostLoopRange = {start: 0, end: buf.duration};
      }
    } catch {
      // Fallback to HTML5 Audio if decode fails
    } finally {
      this.boostLoading = false;
    }
  }

  startBoost() {
    this.ensureInit();
    if (this.volumes.engine <= 0.01) return;

    // Sample-accurate gapless Web Audio loop when decoded
    if (this.boostCtx && this.boostBuffer) {
      if (this.boostCtx.state === 'suspended') {
        void this.boostCtx.resume();
      }
      if (this.boostSource) return;
      const src = this.boostCtx.createBufferSource();
      src.buffer = this.boostBuffer;
      src.loop = true;
      if (this.boostLoopRange) {
        src.loopStart = this.boostLoopRange.start;
        src.loopEnd = this.boostLoopRange.end;
      }

      const gain = this.boostCtx.createGain();
      const now = this.boostCtx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.min(1, this.volumes.engine * 0.85), now + 0.08);

      src.connect(gain);
      gain.connect(this.boostCtx.destination);
      src.start(0, this.boostLoopRange?.start ?? 0);
      this.boostSource = src;
      this.boostGain = gain;
      return;
    }

    // Immediate fallback while buffer decodes
    void this.preloadGaplessBoost();
    let audio = this.sfxBank.boost;
    if (!audio) {
      audio = new Audio(SFX_PATHS.boost);
      this.sfxBank.boost = audio;
    }
    audio.loop = true;
    audio.volume = Math.min(1, this.volumes.engine * 0.8);
    if (audio.paused) {
      audio.currentTime = 0;
      void audio.play().catch(() => {});
    }
  }

  stopBoost() {
    if (this.boostSource && this.boostGain && this.boostCtx) {
      const src = this.boostSource;
      const gain = this.boostGain;
      const now = this.boostCtx.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.12);
        src.stop(now + 0.13);
      } catch {
        // Ignore
      }
      this.boostSource = null;
      this.boostGain = null;
    }
    const audio = this.sfxBank.boost;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
  }

  playBoost() {
    this.startBoost();
  }

  playDiscovery() {
    // Space discovery is a full music track now used for Flight BGM; use crisp scanner chime instead
    this.playScanner();
  }

  playShutter() {
    this.playSfx('shutter', this.volumes.sfx * 0.9);
  }

  stop() {
    this.stopBoost();
    if (this.boostCtx) {
      void this.boostCtx.close().catch(() => {});
      this.boostCtx = null;
      this.boostBuffer = null;
      this.boostLoading = false;
    }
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
