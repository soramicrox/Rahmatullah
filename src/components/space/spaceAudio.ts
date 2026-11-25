import type * as THREE from 'three';

export type SpaceAudioMode = 'select' | 'milkyway' | 'solar';

export type DestructionScale =
  | 'small_asteroid'
  | 'small_planet'
  | 'large_planet'
  | 'supernova'
  | 'star_merger'
  | 'rocket_nuclear'
  | 'rocket_destroyer'
  | 'rocket_explorer'
  | 'meteor_impact'
  | 'planet_impact';

export interface SpaceAudioSettings {
  musicVolume: number; // 0..100 (default 40)
  sfxVolume: number; // 0..100 (default 60)
  muted: boolean;
}

export interface WorldPoint {
  x: number;
  y: number;
  z: number;
}

const STORAGE_KEY = 'space_simulator_audio_v1';
const DEFAULT_SETTINGS: SpaceAudioSettings = {
  musicVolume: 40,
  sfxVolume: 60,
  muted: false,
};

// Clean headroom budget (no WaveShaper distortion)
const MASTER_CEILING_GAIN = 0.72;
const MUSIC_HEADROOM = 0.44;
const SFX_HEADROOM = 0.92;
const BH_HEADROOM = 0.92;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function safeFreq(val: number, fallback = 220): number {
  const v = Number.isFinite(val) ? val : fallback;
  return Math.max(22, Math.min(18000, v));
}

function safeGain(val: number, fallback = 0.0001): number {
  const v = Number.isFinite(val) ? val : fallback;
  return Math.max(0.0001, Math.min(1.0, v));
}

function safeLinearGain(val: number, fallback = 0): number {
  const v = Number.isFinite(val) ? val : fallback;
  return Math.max(0, Math.min(1.0, v));
}

function safePan(val: number, fallback = 0): number {
  const v = Number.isFinite(val) ? val : fallback;
  return Math.max(-0.88, Math.min(0.88, v));
}

function loadPersistedSettings(): SpaceAudioSettings {
  if (typeof window === 'undefined') return {...DEFAULT_SETTINGS};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {...DEFAULT_SETTINGS};
    const parsed = JSON.parse(raw) as Partial<SpaceAudioSettings>;
    return {
      musicVolume:
        typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
          ? clamp(Math.round(parsed.musicVolume), 0, 100)
          : DEFAULT_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
          ? clamp(Math.round(parsed.sfxVolume), 0, 100)
          : DEFAULT_SETTINGS.sfxVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
    };
  } catch (err) {
    console.warn('[spaceAudio] Failed to load persisted audio settings:', err);
    return {...DEFAULT_SETTINGS};
  }
}

function savePersistedSettings(settings: SpaceAudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('[spaceAudio] Failed to persist audio settings:', err);
  }
}

interface MusicLayerState {
  mode: SpaceAudioMode;
  gain: GainNode;
  revSend: GainNode | null;
  stopNodes: Array<{stop?: () => void; disconnect: () => void}>;
  timers: number[];
  disposed: boolean;
}

interface LaserLoopNodes {
  outGain: GainNode;
  wetGain: GainNode | null;
  panner: StereoPannerNode;
  spatialFilter: BiquadFilterNode;
  beamOsc1: OscillatorNode;
  beamOsc2: OscillatorNode;
  beamFilter: BiquadFilterNode;
  beamGain: GainNode;
  burnNoise: AudioBufferSourceNode;
  burnCrackle: AudioBufferSourceNode;
  burnFilter: BiquadFilterNode;
  burnGain: GainNode;
  sizzleOsc: OscillatorNode;
  sizzleGain: GainNode;
}

interface ContinuousNoiseLoop {
  outGain: GainNode;
  wetGain: GainNode | null;
  panner: StereoPannerNode;
  filter: BiquadFilterNode;
  noise: AudioBufferSourceNode;
  noiseGain: GainNode;
  subOsc: OscillatorNode;
  subGain: GainNode;
}

interface BlackHoleSuctionLoop {
  outGain: GainNode;
  panner: StereoPannerNode;
  subOsc1: OscillatorNode;
  subOsc2: OscillatorNode;
  subGain: GainNode;
  swirlNoise: AudioBufferSourceNode;
  swirlFilter1: BiquadFilterNode;
  swirlFilter2: BiquadFilterNode;
  swirlGain: GainNode;
  lfoOsc: OscillatorNode;
  lfoGain1: GainNode;
  lfoGain2: GainNode;
}

interface StoppableAudioNode {
  stop?: () => void;
  disconnect: () => void;
  onended?: ((ev: Event) => unknown) | null;
}

class SpaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;

  // Dedicated Music Bus, Dynamic Ducking & Non-Recursive Early Reflections (isolated from SFX & Black Hole)
  private musicBus: GainNode | null = null;
  private musicSubSafeFilter: BiquadFilterNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicPauseGain: GainNode | null = null;
  private musicDryTap: GainNode | null = null;
  private musicRevSend: GainNode | null = null;
  private musicWetReturn: GainNode | null = null;
  private musicReverbNodes: AudioNode[] = [];
  private musicDuckTimer: number | null = null;
  private musicDuckUntilMs = 0;
  private musicDuckFloor = 1.0;

  // Dedicated Regular SFX Bus, SFX Peak Limiter & SFX Convolver
  private sfxBus: GainNode | null = null;
  private sfxLimiter: DynamicsCompressorNode | null = null;
  private sfxDryBus: GainNode | null = null;
  private sfxReverbSend: GainNode | null = null;
  private sfxConvolver: ConvolverNode | null = null;
  private sfxWetFilter: BiquadFilterNode | null = null;
  private sfxWetReturn: GainNode | null = null;

  // Strictly Isolated Black Hole Bus -> Hard Limiter -> Master
  private bhBus: GainNode | null = null;
  private bhLimiter: DynamicsCompressorNode | null = null;
  private bhOutGain: GainNode | null = null;
  private bhDarkFilter: BiquadFilterNode | null = null;
  private bhErrorsRecovered = 0;

  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private warmAmbientBuffer: AudioBuffer | null = null;
  private crackleNoiseBuffer: AudioBuffer | null = null;

  private settings: SpaceAudioSettings = loadPersistedSettings();
  private listeners = new Set<() => void>();

  private activeMode: SpaceAudioMode = 'select';
  private simPaused = false;
  private musicStarted = false;
  private musicLayers: Partial<Record<SpaceAudioMode, MusicLayerState>> = {};

  // Continuous loop states
  private laserNodes: LaserLoopNodes | null = null;
  private laserActive = false;
  private laserColor: 'blue' | 'red' = 'blue';
  private laserPowerMult = 1.0;
  private laserLastUpdateMs = 0;
  private laserWatchdogId: number | null = null;

  private rocketLoop: ContinuousNoiseLoop | null = null;
  private rocketActive = false;

  private meteorLoop: ContinuousNoiseLoop | null = null;
  private meteorActive = false;

  private bhLoop: BlackHoleSuctionLoop | null = null;
  private bhLoopActive = false;

  // Rate limiting & active polyphony budgets (priority-tiered for explosions)
  private lastZoomSfxMs = 0;
  private lastHoverSelectMs = 0;
  private lastMenuSfxMs = 0;
  private lastSliderSfxMs = 0;
  private lastRewindSfxMs = 0;
  private lastImpactSfxMs = 0;
  private lastMinorExplosionMs = 0;
  private lastMediumExplosionMs = 0;
  private lastMajorExplosionMs = 0;
  private lastBhSwallowMs = 0;
  private activeOneShots = 0;
  private activeBhOneShots = 0;
  private cleanupTimers = new Set<number>();
  private activeSources = new Set<StoppableAudioNode>();
  private activeCleanupCallbacks = new Set<() => void>();
  private pageHidden = false;
  private lifecycleListenersAttached = false;

  private readonly handlePageExit = (): void => {
    this.shutdown();
  };

  private readonly handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.pageHidden = Boolean(document.hidden);
    if (this.pageHidden) {
      this.stopLaserImmediate();
      this.stopRocketLoopImmediate();
      this.stopMeteorLoopImmediate();
      this.stopBlackHoleLoopImmediate();
      if (this.ctx && this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx && this.musicStarted && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  };

  private ensureLifecycleListeners(): void {
    if (this.lifecycleListenersAttached || typeof window === 'undefined') return;
    this.lifecycleListenersAttached = true;
    window.addEventListener?.('pagehide', this.handlePageExit);
    window.addEventListener?.('beforeunload', this.handlePageExit);
    if (typeof document !== 'undefined') {
      this.pageHidden = Boolean(document.hidden);
      document.addEventListener?.('visibilitychange', this.handleVisibilityChange);
    }
  }

  public getSettings(): SpaceAudioSettings {
    return this.settings;
  }

  public getDebugStats(): {
    hasContext: boolean;
    contextState: string;
    activeMode: SpaceAudioMode;
    musicStarted: boolean;
    activeMusicLayers: SpaceAudioMode[];
    laserActive: boolean;
    rocketActive: boolean;
    meteorActive: boolean;
    bhLoopActive: boolean;
    activeOneShots: number;
    activeBhOneShots: number;
    bhErrorsRecovered: number;
  } {
    return {
      hasContext: Boolean(this.ctx),
      contextState: this.ctx?.state ?? 'uninitialized',
      activeMode: this.activeMode,
      musicStarted: this.musicStarted,
      activeMusicLayers: (Object.keys(this.musicLayers) as SpaceAudioMode[]).filter(
        (m) => Boolean(this.musicLayers[m]),
      ),
      laserActive: this.laserActive,
      rocketActive: this.rocketActive,
      meteorActive: this.meteorActive,
      bhLoopActive: this.bhLoopActive,
      activeOneShots: this.activeOneShots,
      activeBhOneShots: this.activeBhOneShots,
      bhErrorsRecovered: this.bhErrorsRecovered,
    };
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  public setMusicVolume(val: number): void {
    const next = clamp(Math.round(val), 0, 100);
    if (next === this.settings.musicVolume) return;
    this.settings = {...this.settings, musicVolume: next};
    savePersistedSettings(this.settings);
    this.ensureContext(false);
    this.applyBusGains(0.08);
    this.emit();
  }

  public setSfxVolume(val: number): void {
    const next = clamp(Math.round(val), 0, 100);
    if (next === this.settings.sfxVolume) return;
    this.settings = {...this.settings, sfxVolume: next};
    savePersistedSettings(this.settings);
    this.ensureContext(false);
    this.applyBusGains(0.08);
    this.emit();
  }

  public setMuted(muted: boolean): void {
    if (muted === this.settings.muted) return;
    this.settings = {...this.settings, muted};
    savePersistedSettings(this.settings);
    this.ensureContext(false);
    this.applyBusGains(0.06);
    this.emit();
  }

  public toggleMuted(): void {
    this.setMuted(!this.settings.muted);
  }

  private ensureContext(startMusicIfNeeded = false): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (this.ctx && this.ctx.state === 'closed') {
      this.resetAllGraphRefs();
    }

    if (!this.ctx) {
      this.ensureLifecycleListeners();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        let ctx: AudioContext;
        try {
          ctx = new AudioCtx({latencyHint: 'playback'});
        } catch {
          ctx = new AudioCtx();
        }
        this.ctx = ctx;

        ctx.onstatechange = () => {
          if (
            !this.pageHidden &&
            this.ctx === ctx &&
            ctx.state === 'suspended' &&
            this.musicStarted
          ) {
            void ctx.resume().catch((err) => {
              console.warn('[spaceAudio] AudioContext auto-resume deferred:', err);
            });
          }
        };

        // High-headroom final master safety limiter only (normal music sits far below threshold)
        const masterLimiter = ctx.createDynamicsCompressor();
        masterLimiter.threshold.setValueAtTime(-0.8, ctx.currentTime);
        masterLimiter.knee.setValueAtTime(6, ctx.currentTime);
        masterLimiter.ratio.setValueAtTime(10, ctx.currentTime);
        masterLimiter.attack.setValueAtTime(0.005, ctx.currentTime);
        masterLimiter.release.setValueAtTime(0.25, ctx.currentTime);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(
          this.settings.muted ? 0 : MASTER_CEILING_GAIN,
          ctx.currentTime,
        );

        masterGain.connect(masterLimiter);
        masterLimiter.connect(ctx.destination);
        this.masterGain = masterGain;
        this.masterLimiter = masterLimiter;

        // 1) DEDICATED MUSIC BUS WITH SUB-SONIC PROTECTION, NON-RECURSIVE REFLECTIONS & DUCKING:
        // musicDryTap + musicRevSend(feed-forward DAG) -> musicBus -> musicSubSafeFilter -> musicDuckGain -> musicPauseGain -> masterGain
        const musicPauseGain = ctx.createGain();
        musicPauseGain.gain.setValueAtTime(this.simPaused ? 0.16 : 1.0, ctx.currentTime);
        musicPauseGain.connect(masterGain);
        this.musicPauseGain = musicPauseGain;

        const musicDuckGain = ctx.createGain();
        musicDuckGain.gain.setValueAtTime(1.0, ctx.currentTime);
        musicDuckGain.connect(musicPauseGain);
        this.musicDuckGain = musicDuckGain;

        const musicSubSafeFilter = ctx.createBiquadFilter();
        musicSubSafeFilter.type = 'highpass';
        musicSubSafeFilter.frequency.setValueAtTime(40, ctx.currentTime);
        musicSubSafeFilter.Q.setValueAtTime(0.707, ctx.currentTime);
        musicSubSafeFilter.connect(musicDuckGain);
        this.musicSubSafeFilter = musicSubSafeFilter;

        const musicBus = ctx.createGain();
        musicBus.gain.setValueAtTime(
          (this.settings.musicVolume / 100) * MUSIC_HEADROOM,
          ctx.currentTime,
        );
        musicBus.connect(musicSubSafeFilter);
        this.musicBus = musicBus;

        const musicDryTap = ctx.createGain();
        musicDryTap.gain.setValueAtTime(0.92, ctx.currentTime);
        musicDryTap.connect(musicBus);
        this.musicDryTap = musicDryTap;

        const musicRevSend = ctx.createGain();
        musicRevSend.gain.setValueAtTime(0.32, ctx.currentTime);
        const musicWetReturn = ctx.createGain();
        musicWetReturn.gain.setValueAtTime(0.42, ctx.currentTime);
        musicWetReturn.connect(musicBus);
        this.musicRevSend = musicRevSend;
        this.musicWetReturn = musicWetReturn;
        this.musicReverbNodes = this.buildMusicEarlyReflections(
          ctx,
          musicRevSend,
          musicWetReturn,
        );

        // 2) DEDICATED REGULAR SFX BUS WITH OWN PEAK LIMITER (prevents explosions from pumping music):
        // sfxDryBus + sfxReverbSend -> sfxBus -> sfxLimiter -> masterGain
        const sfxLimiter = ctx.createDynamicsCompressor();
        sfxLimiter.threshold.setValueAtTime(-2.0, ctx.currentTime);
        sfxLimiter.knee.setValueAtTime(8, ctx.currentTime);
        sfxLimiter.ratio.setValueAtTime(6, ctx.currentTime);
        sfxLimiter.attack.setValueAtTime(0.004, ctx.currentTime);
        sfxLimiter.release.setValueAtTime(0.22, ctx.currentTime);
        sfxLimiter.connect(masterGain);
        this.sfxLimiter = sfxLimiter;

        const sfxBus = ctx.createGain();
        sfxBus.gain.setValueAtTime(
          (this.settings.sfxVolume / 100) * SFX_HEADROOM,
          ctx.currentTime,
        );
        sfxBus.connect(sfxLimiter);
        this.sfxBus = sfxBus;

        const sfxDryBus = ctx.createGain();
        sfxDryBus.gain.setValueAtTime(1.0, ctx.currentTime);
        sfxDryBus.connect(sfxBus);
        this.sfxDryBus = sfxDryBus;

        const sfxReverbSend = ctx.createGain();
        sfxReverbSend.gain.setValueAtTime(0.45, ctx.currentTime);
        const sfxConvolver = ctx.createConvolver();
        sfxConvolver.normalize = false;
        sfxConvolver.buffer = this.buildSpaceImpulseResponse(ctx, 2.3, 0.095);
        const sfxWetFilter = ctx.createBiquadFilter();
        sfxWetFilter.type = 'lowpass';
        sfxWetFilter.frequency.setValueAtTime(3200, ctx.currentTime);
        sfxWetFilter.Q.setValueAtTime(0.6, ctx.currentTime);
        const sfxWetReturn = ctx.createGain();
        sfxWetReturn.gain.setValueAtTime(0.58, ctx.currentTime);
        sfxReverbSend.connect(sfxConvolver);
        sfxConvolver.connect(sfxWetFilter);
        sfxWetFilter.connect(sfxWetReturn);
        sfxWetReturn.connect(sfxBus);
        this.sfxConvolver = sfxConvolver;
        this.sfxWetFilter = sfxWetFilter;
        this.sfxWetReturn = sfxWetReturn;
        this.sfxReverbSend = sfxReverbSend;

        // 3) STRICTLY ISOLATED BLACK HOLE BUS -> HARD LIMITER -> MASTER
        this.ensureBlackHoleBus(ctx);

        // Prebuild seamless looping noise buffers
        this.whiteNoiseBuffer = this.buildWhiteNoiseBuffer(ctx, 3.0);
        this.pinkNoiseBuffer = this.buildPinkNoiseBuffer(ctx, 4.0);
        this.warmAmbientBuffer = this.buildWarmAmbientBuffer(ctx, 5.0);
        this.crackleNoiseBuffer = this.buildCrackleNoiseBuffer(ctx, 2.5);
      } catch (err) {
        console.warn('[spaceAudio] Failed to initialize Web Audio context:', err);
        return null;
      }
    }

    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      void this.ctx.resume().catch((err) => {
        console.warn('[spaceAudio] AudioContext resume rejected:', err);
      });
    }

    if (startMusicIfNeeded && !this.musicStarted) {
      this.startMusicSystem();
    }

    return this.ctx;
  }

  private ensureBlackHoleBus(ctx: AudioContext): GainNode | null {
    if (!this.masterGain) return null;
    if (this.bhBus && this.bhLimiter && this.bhOutGain && this.bhDarkFilter) {
      return this.bhBus;
    }
    try {
      const now = ctx.currentTime;
      const bhBus = ctx.createGain();
      bhBus.gain.setValueAtTime(1.0, now);

      const bhDarkFilter = ctx.createBiquadFilter();
      bhDarkFilter.type = 'lowpass';
      bhDarkFilter.frequency.setValueAtTime(3400, now);
      bhDarkFilter.Q.setValueAtTime(0.65, now);

      const bhLimiter = ctx.createDynamicsCompressor();
      bhLimiter.threshold.setValueAtTime(-2.5, now);
      bhLimiter.knee.setValueAtTime(8, now);
      bhLimiter.ratio.setValueAtTime(8, now);
      bhLimiter.attack.setValueAtTime(0.003, now);
      bhLimiter.release.setValueAtTime(0.18, now);

      const bhOutGain = ctx.createGain();
      bhOutGain.gain.setValueAtTime(
        (this.settings.sfxVolume / 100) * BH_HEADROOM,
        now,
      );

      bhBus.connect(bhDarkFilter);
      bhDarkFilter.connect(bhLimiter);
      bhLimiter.connect(bhOutGain);
      bhOutGain.connect(this.masterGain);

      this.bhBus = bhBus;
      this.bhDarkFilter = bhDarkFilter;
      this.bhLimiter = bhLimiter;
      this.bhOutGain = bhOutGain;
      return bhBus;
    } catch (err) {
      console.warn('[spaceAudio] Failed to create Black Hole bus:', err);
      return null;
    }
  }

  private resetBlackHoleBus(): void {
    this.bhErrorsRecovered += 1;
    this.stopBlackHoleLoopImmediate();
    const oldNodes = [
      this.bhBus,
      this.bhDarkFilter,
      this.bhLimiter,
      this.bhOutGain,
    ];
    for (const n of oldNodes) {
      try {
        n?.disconnect();
      } catch (err) {
        console.warn('[spaceAudio] Disconnect error during BH bus reset:', err);
      }
    }
    this.bhBus = null;
    this.bhDarkFilter = null;
    this.bhLimiter = null;
    this.bhOutGain = null;
    this.activeBhOneShots = 0;

    if (this.ctx) {
      this.ensureBlackHoleBus(this.ctx);
    }
  }

  private setTargetSmooth(
    param: AudioParam,
    target: number,
    now: number,
    timeConst: number,
    isFreq = false,
  ): void {
    const safeTarget = isFreq ? safeFreq(target) : safeLinearGain(target, 0);
    const tc = Math.max(0.005, Number.isFinite(timeConst) ? timeConst : 0.05);
    try {
      param.setTargetAtTime(safeTarget, now, tc);
    } catch (err) {
      console.warn('[spaceAudio] AudioParam setTargetAtTime fallback:', err);
    }
  }

  private rampLinearSmooth(
    param: AudioParam,
    target: number,
    now: number,
    durationSec: number,
    allowZero = false,
  ): void {
    const safeTarget = allowZero ? safeLinearGain(target) : safeGain(target);
    const dur = Math.max(0.015, Number.isFinite(durationSec) ? durationSec : 0.06);
    try {
      const cancelAndHold = (
        param as unknown as {cancelAndHoldAtTime?: (t: number) => AudioParam}
      ).cancelAndHoldAtTime;
      if (typeof cancelAndHold === 'function') {
        cancelAndHold.call(param, now);
      } else {
        param.cancelScheduledValues(now);
        const cur = allowZero ? safeLinearGain(param.value) : safeGain(param.value);
        param.setValueAtTime(cur, now);
      }
      param.linearRampToValueAtTime(safeTarget, now + dur);
    } catch (err) {
      console.warn('[spaceAudio] AudioParam linearRamp fallback:', err);
    }
  }

  private applyBusGains(fadeSec = 0.06): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.masterGain) {
      this.rampLinearSmooth(
        this.masterGain.gain,
        this.settings.muted ? 0 : MASTER_CEILING_GAIN,
        now,
        fadeSec,
        true,
      );
    }

    if (this.musicBus) {
      const targetMusic = (this.settings.musicVolume / 100) * MUSIC_HEADROOM;
      this.rampLinearSmooth(this.musicBus.gain, targetMusic, now, fadeSec, true);
    }

    if (this.sfxBus) {
      const targetSfx = (this.settings.sfxVolume / 100) * SFX_HEADROOM;
      this.rampLinearSmooth(this.sfxBus.gain, targetSfx, now, fadeSec, true);
    }

    if (this.bhOutGain) {
      const targetBh = (this.settings.sfxVolume / 100) * BH_HEADROOM;
      this.rampLinearSmooth(this.bhOutGain.gain, targetBh, now, fadeSec, true);
    }
  }

  private buildSeamlessLoopBuffer(
    ctx: AudioContext,
    seconds: number,
    fadeSamples: number,
    peakCeiling: number,
    createChannelGenerator: () => () => number,
  ): AudioBuffer {
    const len = Math.max(1024, Math.floor(ctx.sampleRate * seconds));
    const fade = Math.min(fadeSamples, Math.floor(len / 8));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const nextSample = createChannelGenerator();
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = nextSample();
      }
      if (fade > 8) {
        // Generate `fade` continuous samples past `len - 1`, then equal-power
        // crossfade into `[0 .. fade - 1]` so `data[len - 1] -> data[0]` is continuous.
        for (let i = 0; i < fade; i++) {
          const cont = nextSample();
          const theta = ((i / fade) * Math.PI) / 2;
          const gOut = Math.cos(theta);
          const gIn = Math.sin(theta);
          data[i] = cont * gOut + data[i] * gIn;
        }
      }
      for (let i = 0; i < len; i++) {
        const s = data[i];
        data[i] = Number.isFinite(s)
          ? Math.max(-peakCeiling, Math.min(peakCeiling, s))
          : 0;
      }
    }
    return buf;
  }

  private buildWhiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    return this.buildSeamlessLoopBuffer(ctx, seconds, 2048, 0.7, () => {
      let lp = 0;
      return () => {
        const w = Math.random() * 2 - 1;
        lp = lp * 0.28 + w * 0.72;
        return lp * 0.68;
      };
    });
  }

  private buildPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    return this.buildSeamlessLoopBuffer(ctx, seconds, 3072, 0.68, () => {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      let smooth = 0;
      return () => {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.28) * 0.1;
        b6 = white * 0.115926;
        // Post-smooth so high-frequency sample grain does not produce radio hiss
        smooth = smooth * 0.55 + pink * 0.45;
        return smooth;
      };
    });
  }

  /**
   * Ultra-silky sub-atmospheric buffer for ambient music beds (zero hiss, zero static).
   */
  private buildWarmAmbientBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.max(1024, Math.floor(ctx.sampleRate * seconds));
    const fade = Math.min(4096, Math.floor(len / 8));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);

    const makeSoftState = () => {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let lp1 = 0;
      let lp2 = 0;
      let dcPrev = 0;
      let dcOut = 0;
      return () => {
        const w = Math.random() * 2 - 1;
        b0 = 0.999 * b0 + w * 0.045;
        b1 = 0.994 * b1 + w * 0.065;
        b2 = 0.972 * b2 + w * 0.12;
        b3 = 0.88 * b3 + w * 0.22;
        const raw = (b0 + b1 + b2 + b3) * 0.11;
        // Cascaded heavy smoothing (~350 Hz rolloff) + 22 Hz DC block -> pure cosmic breath
        lp1 = lp1 * 0.945 + raw * 0.055;
        lp2 = lp2 * 0.945 + lp1 * 0.055;
        const s = lp2 * 1.45;
        dcOut = s - dcPrev + 0.997 * dcOut;
        dcPrev = s;
        return dcOut;
      };
    };

    const nextMono = makeSoftState();
    const nextL = makeSoftState();
    const nextR = makeSoftState();
    const dL = buf.getChannelData(0);
    const dR = buf.getChannelData(1);

    const samplePair = (): [number, number] => {
      const m = nextMono();
      return [m * 0.8 + nextL() * 0.2, m * 0.8 + nextR() * 0.2];
    };

    for (let i = 0; i < len; i++) {
      const [l, r] = samplePair();
      dL[i] = l;
      dR[i] = r;
    }
    if (fade > 8) {
      for (let i = 0; i < fade; i++) {
        const [cl, cr] = samplePair();
        const theta = ((i / fade) * Math.PI) / 2;
        const gOut = Math.cos(theta);
        const gIn = Math.sin(theta);
        dL[i] = Math.max(-0.45, Math.min(0.45, cl * gOut + dL[i] * gIn));
        dR[i] = Math.max(-0.45, Math.min(0.45, cr * gOut + dR[i] * gIn));
      }
    }
    return buf;
  }

  /**
   * Non-recursive (zero-feedback, strictly DAG) 4-tap stereo early-reflection diffuser.
   * Zero cycles, zero feedback loops, finite <= 67 ms tail, and virtually zero CPU overhead.
   */
  private buildMusicEarlyReflections(
    ctx: AudioContext,
    input: AudioNode,
    output: AudioNode,
  ): AudioNode[] {
    const now = ctx.currentTime;
    const created: AudioNode[] = [];

    const outHp = ctx.createBiquadFilter();
    outHp.type = 'highpass';
    outHp.frequency.setValueAtTime(58, now);
    outHp.Q.setValueAtTime(0.55, now);

    const outLp = ctx.createBiquadFilter();
    outLp.type = 'lowpass';
    outLp.frequency.setValueAtTime(1450, now);
    outLp.Q.setValueAtTime(0.55, now);

    outHp.connect(outLp);
    outLp.connect(output);
    created.push(outHp, outLp);

    const taps: Array<{delaySec: number; gain: number; pan: number}> = [
      {delaySec: 0.019, gain: 0.28, pan: -0.62},
      {delaySec: 0.031, gain: 0.23, pan: 0.62},
      {delaySec: 0.047, gain: 0.18, pan: -0.45},
      {delaySec: 0.067, gain: 0.14, pan: 0.45},
    ];

    for (const tap of taps) {
      const delay = ctx.createDelay(0.15);
      delay.delayTime.setValueAtTime(tap.delaySec, now);
      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(tap.gain, now);
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(tap.pan, now);

      input.connect(delay);
      delay.connect(tapGain);
      tapGain.connect(panner);
      panner.connect(outHp);
      created.push(delay, tapGain, panner);
    }

    return created;
  }

  private buildCrackleNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    return this.buildSeamlessLoopBuffer(ctx, seconds, 2048, 0.55, () => {
      let env = 0;
      let smooth = 0;
      return () => {
        if (Math.random() < 0.025) {
          env = (Math.random() * 2 - 1) * (0.28 + Math.random() * 0.36);
        } else {
          env *= 0.94;
        }
        const tex = (Math.random() * 2 - 1) * 0.12 + env;
        smooth = smooth * 0.45 + tex * 0.55;
        return smooth;
      };
    });
  }

  private buildSpaceImpulseResponse(
    ctx: AudioContext,
    seconds: number,
    targetRms = 0.085,
  ): AudioBuffer {
    const len = Math.max(1024, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    const fadeInSamples = Math.min(Math.floor(ctx.sampleRate * 0.028), Math.floor(len / 8));
    const fadeOutSamples = Math.min(Math.floor(ctx.sampleRate * 0.18), Math.floor(len / 5));

    // Generate mostly-coherent smooth exponential noise with zero periodic flutter/warble
    const dL = buf.getChannelData(0);
    const dR = buf.getChannelData(1);
    let lpM = 0;
    let lpM2 = 0;
    let lpL = 0;
    let lpR = 0;
    let sumSq = 0;

    for (let i = 0; i < len; i++) {
      const t = i / len;
      let env = Math.pow(1 - t, 2.85);
      if (i < fadeInSamples) {
        env *= 0.5 * (1 - Math.cos((Math.PI * i) / fadeInSamples));
      }
      if (i > len - fadeOutSamples) {
        const outT = (len - i) / fadeOutSamples;
        env *= 0.5 * (1 - Math.cos(Math.PI * Math.max(0, outT)));
      }
      // 2-stage lowpass darkens cleanly over time without gritty metallic fizz
      const rawM = (Math.random() * 2 - 1) * env;
      const rawL = (Math.random() * 2 - 1) * env;
      const rawR = (Math.random() * 2 - 1) * env;
      lpM = lpM * 0.72 + rawM * 0.28;
      lpM2 = lpM2 * 0.65 + lpM * 0.35;
      lpL = lpL * 0.74 + rawL * 0.26;
      lpR = lpR * 0.74 + rawR * 0.26;
      const sL = lpM2 * 0.72 + lpL * 0.28;
      const sR = lpM2 * 0.72 + lpR * 0.28;
      dL[i] = sL;
      dR[i] = sR;
      sumSq += 0.5 * (sL * sL + sR * sR);
    }

    const rms = Math.sqrt(sumSq / len);
    const scale = rms > 1e-5 ? Math.min(0.85, targetRms / rms) : 0.15;
    for (let i = 0; i < len; i++) {
      dL[i] = Math.max(-0.35, Math.min(0.35, dL[i] * scale));
      dR[i] = Math.max(-0.35, Math.min(0.35, dR[i] * scale));
    }
    return buf;
  }

  private cleanupOnEnded(
    primaryNode: StoppableAudioNode | null,
    nodesToDisconnect: Array<AudioNode | null | undefined>,
    fallbackMs: number,
    onDone?: () => void,
  ): void {
    const trackedSources: StoppableAudioNode[] = [];
    if (primaryNode) {
      this.activeSources.add(primaryNode);
      trackedSources.push(primaryNode);
    }
    for (const n of nodesToDisconnect) {
      if (n && typeof (n as unknown as StoppableAudioNode).stop === 'function') {
        const s = n as unknown as StoppableAudioNode;
        this.activeSources.add(s);
        trackedSources.push(s);
      }
    }

    let cleaned = false;
    let timerId = 0;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      this.activeCleanupCallbacks.delete(cleanup);
      if (timerId) {
        window.clearTimeout(timerId);
        this.cleanupTimers.delete(timerId);
      }
      for (const s of trackedSources) {
        this.activeSources.delete(s);
      }
      for (const node of nodesToDisconnect) {
        if (!node) continue;
        try {
          node.disconnect();
        } catch (err) {
          console.warn('[spaceAudio] Temporary node disconnect warning:', err);
        }
      }
      onDone?.();
    };

    this.activeCleanupCallbacks.add(cleanup);

    if (primaryNode) {
      primaryNode.onended = () => cleanup();
    }

    timerId = window.setTimeout(cleanup, Math.max(80, Math.round(fallbackMs)));
    this.cleanupTimers.add(timerId);
  }

  // =========================================================================
  // LIFECYCLE & SINGLE-ACTIVE-LAYER MUSIC MANAGEMENT
  // =========================================================================

  /**
   * Called ONLY on explicit user gesture: clicking ENTER / MASUK KE SPACE.
   */
  public initAndEnter(): void {
    this.activeMode = 'select';
    this.simPaused = false;
    const wasStarted = this.musicStarted;
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    this.applyBusGains(0.05);
    this.playEnter();
    if (wasStarted) {
      this.crossfadeMusicTo('select', 1.6);
    }
  }

  public setMode(mode: SpaceAudioMode): void {
    this.activeMode = mode;
    if (mode !== 'solar') {
      this.stopLaser();
      this.stopRocketLoop();
      this.stopMeteorLoop();
      this.stopBlackHoleLoop();
      this.setPaused(false);
    }
    if (!this.ctx) return;
    if (!this.musicStarted) {
      this.startMusicSystem();
    }
    this.crossfadeMusicTo(mode, 1.3);
  }

  public setPaused(paused: boolean): void {
    if (this.simPaused === paused) return;
    this.simPaused = paused;
    if (paused) {
      this.stopLaser();
      this.stopRocketLoop();
      this.stopMeteorLoop();
      this.stopBlackHoleLoop();
    }
    if (this.ctx && this.musicPauseGain) {
      this.rampLinearSmooth(
        this.musicPauseGain.gain,
        paused ? 0.16 : 1.0,
        this.ctx.currentTime,
        0.42,
        false,
      );
    }
  }

  private resetAllGraphRefs(): void {
    this.ctx = null;
    this.masterGain = null;
    this.masterLimiter = null;
    this.musicBus = null;
    this.musicSubSafeFilter = null;
    this.musicDuckGain = null;
    this.musicPauseGain = null;
    this.musicDryTap = null;
    this.musicRevSend = null;
    this.musicWetReturn = null;
    this.musicReverbNodes = [];
    this.sfxBus = null;
    this.sfxLimiter = null;
    this.sfxDryBus = null;
    this.sfxReverbSend = null;
    this.sfxConvolver = null;
    this.sfxWetFilter = null;
    this.sfxWetReturn = null;
    this.bhBus = null;
    this.bhLimiter = null;
    this.bhOutGain = null;
    this.bhDarkFilter = null;
    this.whiteNoiseBuffer = null;
    this.pinkNoiseBuffer = null;
    this.warmAmbientBuffer = null;
    this.crackleNoiseBuffer = null;
    this.musicLayers = {};
    this.musicStarted = false;
  }

  public shutdown(): void {
    this.musicStarted = false;
    this.simPaused = false;
    this.stopLaserImmediate();
    this.stopRocketLoopImmediate();
    this.stopMeteorLoopImmediate();
    this.stopBlackHoleLoopImmediate();
    if (this.laserWatchdogId !== null) {
      window.clearInterval(this.laserWatchdogId);
      this.laserWatchdogId = null;
    }

    if (this.musicDuckTimer !== null) {
      window.clearTimeout(this.musicDuckTimer);
      this.musicDuckTimer = null;
    }
    this.musicDuckUntilMs = 0;
    this.musicDuckFloor = 1.0;

    for (const tid of this.cleanupTimers) {
      window.clearTimeout(tid);
    }
    this.cleanupTimers.clear();
    this.activeOneShots = 0;
    this.activeBhOneShots = 0;

    // Synchronously stop & disconnect every music layer (no delayed timers surviving exit)
    const modes: SpaceAudioMode[] = ['select', 'milkyway', 'solar'];
    for (const m of modes) {
      const layer = this.musicLayers[m];
      if (!layer) continue;
      this.disposeMusicLayer(layer, 0);
      delete this.musicLayers[m];
    }

    // Synchronously stop & disconnect any in-flight one-shot oscillators/noise sources and temporary nodes
    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop?.();
      } catch {
        // Ignore already-stopped source errors
      }
      try {
        src.disconnect();
      } catch {
        // Ignore disconnect errors during teardown
      }
    }
    this.activeSources.clear();

    for (const cleanup of Array.from(this.activeCleanupCallbacks)) {
      try {
        cleanup();
      } catch {
        // Ignore cleanup callback warnings during teardown
      }
    }
    this.activeCleanupCallbacks.clear();

    // Disconnect every persistent processing node across music, SFX, BH, and master buses
    const persistentNodes: Array<AudioNode | null | undefined> = [
      ...this.musicReverbNodes,
      this.musicDryTap,
      this.musicRevSend,
      this.musicWetReturn,
      this.musicBus,
      this.musicSubSafeFilter,
      this.musicDuckGain,
      this.musicPauseGain,
      this.sfxDryBus,
      this.sfxReverbSend,
      this.sfxConvolver,
      this.sfxWetFilter,
      this.sfxWetReturn,
      this.sfxBus,
      this.sfxLimiter,
      this.bhBus,
      this.bhDarkFilter,
      this.bhLimiter,
      this.bhOutGain,
      this.masterGain,
      this.masterLimiter,
    ];
    for (const node of persistentNodes) {
      if (!node) continue;
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors during teardown
      }
    }

    const oldCtx = this.ctx;
    this.resetAllGraphRefs();

    if (oldCtx) {
      try {
        oldCtx.onstatechange = null;
        if (oldCtx.state !== 'closed' && typeof oldCtx.close === 'function') {
          void oldCtx.close().catch(() => {});
        }
      } catch {
        // Ignore AudioContext close errors during teardown
      }
    }
  }

  /**
   * Smoothly ducks background music during major celestial impacts/explosions
   * so explosions command the mix without muting music or causing pumping.
   */
  private duckMusic(
    duckGain = 0.45,
    holdMs = 550,
    releaseSec = 1.5,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicDuckGain || this.settings.muted || this.settings.musicVolume <= 0) {
      return;
    }
    const targetFloor = clamp(duckGain, 0.24, 0.95);
    const nowMs = performance.now();
    const nextHoldUntil = nowMs + Math.max(180, holdMs);

    // Preserve deeper active duck floor across overlapping explosions without pumping upward
    this.musicDuckFloor =
      nowMs < this.musicDuckUntilMs ? Math.min(this.musicDuckFloor, targetFloor) : targetFloor;
    this.musicDuckUntilMs = Math.max(this.musicDuckUntilMs, nextHoldUntil);

    this.rampLinearSmooth(this.musicDuckGain.gain, this.musicDuckFloor, ctx.currentTime, 0.045, false);

    if (this.musicDuckTimer !== null) {
      window.clearTimeout(this.musicDuckTimer);
      this.cleanupTimers.delete(this.musicDuckTimer);
    }

    const waitMs = Math.max(120, Math.round(this.musicDuckUntilMs - nowMs));
    const relSec = clamp(releaseSec, 0.6, 3.2);
    const tid = window.setTimeout(() => {
      this.cleanupTimers.delete(tid);
      if (this.musicDuckTimer === tid) {
        this.musicDuckTimer = null;
      }
      this.musicDuckFloor = 1.0;
      this.musicDuckUntilMs = 0;
      if (this.ctx && this.musicDuckGain) {
        this.rampLinearSmooth(this.musicDuckGain.gain, 1.0, this.ctx.currentTime, relSec, false);
      }
    }, waitMs);
    this.musicDuckTimer = tid;
    this.cleanupTimers.add(tid);
  }

  private startMusicSystem(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicDryTap || this.musicStarted) return;
    this.musicStarted = true;
    this.crossfadeMusicTo(this.activeMode, 1.6);
  }

  private disposeMusicLayer(layer: MusicLayerState, fadeSec: number): void {
    if (layer.disposed) return;
    layer.disposed = true;
    for (const id of layer.timers) {
      window.clearInterval(id);
      window.clearTimeout(id);
    }
    layer.timers.length = 0;

    const ctx = this.ctx;
    const stopAndDisconnect = () => {
      for (const n of layer.stopNodes) {
        try {
          n.stop?.();
        } catch (err) {
          console.warn('[spaceAudio] Music node stop warning:', err);
        }
        try {
          n.disconnect();
        } catch (err) {
          console.warn('[spaceAudio] Music node disconnect warning:', err);
        }
      }
      try {
        layer.revSend?.disconnect();
      } catch (err) {
        console.warn('[spaceAudio] Music revSend disconnect warning:', err);
      }
      try {
        layer.gain.disconnect();
      } catch (err) {
        console.warn('[spaceAudio] Music gain disconnect warning:', err);
      }
    };

    if (!ctx || fadeSec <= 0.02) {
      stopAndDisconnect();
      return;
    }

    this.rampLinearSmooth(layer.gain.gain, 0.0001, ctx.currentTime, fadeSec, false);
    const tid = window.setTimeout(() => {
      this.cleanupTimers.delete(tid);
      stopAndDisconnect();
    }, Math.round(fadeSec * 1000) + 80);
    this.cleanupTimers.add(tid);
  }

  private crossfadeMusicTo(targetMode: SpaceAudioMode, fadeSec = 1.3): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicDryTap) return;
    const now = ctx.currentTime;

    // Fade out & cleanly dispose non-target music layers instead of keeping 18 idle oscillators alive
    const modes: SpaceAudioMode[] = ['select', 'milkyway', 'solar'];
    for (const m of modes) {
      const existing = this.musicLayers[m];
      if (!existing) continue;
      if (m !== targetMode) {
        delete this.musicLayers[m];
        this.disposeMusicLayer(existing, Math.min(1.05, fadeSec));
      }
    }

    // Build target layer on demand if not active yet
    let targetLayer = this.musicLayers[targetMode];
    const isNewLayer = !targetLayer || targetLayer.disposed;
    if (!targetLayer || targetLayer.disposed) {
      targetLayer =
        targetMode === 'select'
          ? this.buildSelectMusicLayer(ctx)
          : targetMode === 'milkyway'
            ? this.buildMilkyWayMusicLayer(ctx)
            : this.buildSolarMusicLayer(ctx);
      this.musicLayers[targetMode] = targetLayer;
    }

    if (isNewLayer) {
      this.rampLinearSmooth(targetLayer.gain.gain, 1.0, now, fadeSec, false);
    }
  }

  private createMusicLayerRouting(
    ctx: AudioContext,
    reverbSendLevel: number,
  ): {layerGain: GainNode; revSend: GainNode | null} {
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    if (this.musicDryTap) {
      layerGain.connect(this.musicDryTap);
    }
    let revSend: GainNode | null = null;
    if (this.musicRevSend) {
      revSend = ctx.createGain();
      revSend.gain.setValueAtTime(safeLinearGain(reverbSendLevel), ctx.currentTime);
      layerGain.connect(revSend);
      revSend.connect(this.musicRevSend);
    }
    return {layerGain, revSend};
  }

  private createPadVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    detuneCents: number,
    type: OscillatorType,
    gainVal: number,
    pan: number,
  ): {osc: OscillatorNode; gain: GainNode; panner: StereoPannerNode} {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(safeFreq(freq), ctx.currentTime);
    osc.detune.setValueAtTime(clamp(detuneCents, -30, 30), ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(safeLinearGain(gainVal), ctx.currentTime);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(safePan(pan), ctx.currentTime);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(dest);
    osc.start();
    return {osc, gain, panner};
  }

  /**
   * A. Exploration Mode Selection — Majestic, Mysterious, Curious (D Lydian/Sus2)
   */
  private buildSelectMusicLayer(ctx: AudioContext): MusicLayerState {
    const {layerGain, revSend} = this.createMusicLayerRouting(ctx, 0.34);

    // Smooth k-rate breathing filter (640 +/- 210 Hz -> 430..850 Hz) without per-sample trig overhead
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(640, ctx.currentTime);
    padFilter.Q.setValueAtTime(0.85, ctx.currentTime);
    padFilter.connect(layerGain);

    const stopNodes: Array<{stop?: () => void; disconnect: () => void}> = [padFilter];
    const timers: number[] = [];

    let breathPhase = 0;
    const filterBreathTimer = window.setInterval(() => {
      if (!this.ctx || this.activeMode !== 'select') return;
      breathPhase += 0.62;
      const targetHz = 640 + Math.sin(breathPhase) * 210;
      this.setTargetSmooth(padFilter.frequency, targetHz, this.ctx.currentTime, 1.4, true);
    }, 1800);
    timers.push(filterBreathTimer);

    const freqs = [73.42, 110.0, 164.81, 220.0, 293.66];
    const voices = freqs.map((f, idx) => {
      const v = this.createPadVoice(
        ctx,
        padFilter,
        f,
        idx % 2 === 0 ? -4 : 5,
        idx === 0 ? 'sine' : 'triangle',
        idx === 0 ? 0.19 : 0.068,
        idx === 0 ? 0 : idx % 2 === 0 ? -0.36 : 0.36,
      );
      stopNodes.push(v.osc, v.gain, v.panner);
      return v;
    });

    if (this.warmAmbientBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = this.warmAmbientBuffer;
      air.loop = true;
      const airLp1 = ctx.createBiquadFilter();
      airLp1.type = 'lowpass';
      airLp1.frequency.setValueAtTime(280, ctx.currentTime);
      airLp1.Q.setValueAtTime(0.5, ctx.currentTime);
      const airLp2 = ctx.createBiquadFilter();
      airLp2.type = 'lowpass';
      airLp2.frequency.setValueAtTime(320, ctx.currentTime);
      airLp2.Q.setValueAtTime(0.5, ctx.currentTime);
      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.014, ctx.currentTime);
      air.connect(airLp1);
      airLp1.connect(airLp2);
      airLp2.connect(airGain);
      airGain.connect(layerGain);
      air.start();
      stopNodes.push(air, airLp1, airLp2, airGain);
    }

    const chords = [
      [73.42, 110.0, 164.81, 220.0, 293.66], // Dsus2
      [58.27, 116.54, 174.61, 220.0, 329.63], // Bbmaj9
      [65.41, 130.81, 196.0, 246.94, 329.63], // Cmaj7
      [55.0, 110.0, 164.81, 246.94, 293.66], // Am11
    ];
    let chordIdx = 0;

    const chordTimer = window.setInterval(() => {
      if (!this.ctx || this.activeMode !== 'select') return;
      chordIdx = (chordIdx + 1) % chords.length;
      const nextChord = chords[chordIdx];
      const now = this.ctx.currentTime;
      voices.forEach((v, i) => {
        this.setTargetSmooth(v.osc.frequency, nextChord[i], now, 2.2, true);
      });
    }, 10000);
    timers.push(chordTimer);

    const bellNotes = [587.33, 659.25, 739.99, 880.0, 1174.66];
    const bellTimer = window.setInterval(() => {
      if (
        !this.ctx ||
        this.activeMode !== 'select' ||
        this.settings.muted ||
        this.settings.musicVolume <= 0
      ) {
        return;
      }
      this.playAmbientShimmerNote(
        layerGain,
        bellNotes[Math.floor(Math.random() * bellNotes.length)],
        0.036,
        4.0,
      );
    }, 4500);
    timers.push(bellTimer);

    return {
      mode: 'select',
      gain: layerGain,
      revSend,
      stopNodes,
      timers,
      disposed: false,
    };
  }

  /**
   * B. Galaxy Exploration — Peaceful Cosmic Beauty
   * Luminous, serene major/add9 pad (Cmaj9 -> G6/9 -> Fmaj9 -> Cmaj7/G) with soft felt-piano/mallet phrases & generous breathing space.
   */
  private buildMilkyWayMusicLayer(ctx: AudioContext): MusicLayerState {
    const {layerGain, revSend} = this.createMusicLayerRouting(ctx, 0.38);

    // Smooth k-rate breathing filter (540 +/- 180 Hz -> 360..720 Hz)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(540, ctx.currentTime);
    padFilter.Q.setValueAtTime(0.95, ctx.currentTime);
    padFilter.connect(layerGain);

    const stopNodes: Array<{stop?: () => void; disconnect: () => void}> = [padFilter];
    const timers: number[] = [];

    const layer: MusicLayerState = {
      mode: 'milkyway',
      gain: layerGain,
      revSend,
      stopNodes,
      timers,
      disposed: false,
    };

    // Open, consonant, luminous Cmaj9 voicing (C2, C3, G3, D4, E4) — pure warmth, zero dark clusters
    const freqs = [65.41, 130.81, 196.0, 293.66, 329.63];
    const voiceBaseGains = [0.234, 0.135, 0.076, 0.083, 0.058];
    const voiceTypes: OscillatorType[] = ['sine', 'sine', 'sine', 'sine', 'triangle'];
    const voicePans = [0, -0.46, 0.46, -0.64, 0.64];
    const voiceDetunes = [-1.5, 1.5, -2, 2, -1.5];

    const voices = freqs.map((f, idx) => {
      const v = this.createPadVoice(
        ctx,
        padFilter,
        f,
        voiceDetunes[idx],
        voiceTypes[idx],
        voiceBaseGains[idx],
        voicePans[idx],
      );
      stopNodes.push(v.osc, v.gain, v.panner);
      return v;
    });

    let nebulaPhase = 0;
    const nebulaBreathTimer = window.setInterval(() => {
      if (!this.ctx || layer.disposed || this.activeMode !== 'milkyway') return;
      nebulaPhase += 0.42;
      const now = this.ctx.currentTime;
      const targetHz = 540 + Math.sin(nebulaPhase) * 180;
      this.setTargetSmooth(padFilter.frequency, targetHz, now, 1.8, true);

      // Gentle, relaxing harmonic swell across upper consonant voices
      const swell2 = 0.85 + 0.18 * Math.sin(nebulaPhase * 0.65);
      const swell3 = 0.84 + 0.2 * Math.cos(nebulaPhase * 0.5);
      const swell4 = 0.8 + 0.22 * Math.sin(nebulaPhase * 0.4 + 0.9);
      this.setTargetSmooth(voices[2].gain.gain, voiceBaseGains[2] * swell2, now, 2.2, false);
      this.setTargetSmooth(voices[3].gain.gain, voiceBaseGains[3] * swell3, now, 2.4, false);
      this.setTargetSmooth(voices[4].gain.gain, voiceBaseGains[4] * swell4, now, 2.6, false);
    }, 1900);
    timers.push(nebulaBreathTimer);

    if (this.warmAmbientBuffer) {
      const nebula = ctx.createBufferSource();
      nebula.buffer = this.warmAmbientBuffer;
      nebula.loop = true;
      const lp1 = ctx.createBiquadFilter();
      lp1.type = 'lowpass';
      lp1.frequency.setValueAtTime(220, ctx.currentTime);
      lp1.Q.setValueAtTime(0.55, ctx.currentTime);
      const lp2 = ctx.createBiquadFilter();
      lp2.type = 'lowpass';
      lp2.frequency.setValueAtTime(260, ctx.currentTime);
      lp2.Q.setValueAtTime(0.55, ctx.currentTime);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.007, ctx.currentTime);
      nebula.connect(lp1);
      lp1.connect(lp2);
      lp2.connect(nGain);
      nGain.connect(layerGain);
      nebula.start();
      stopNodes.push(nebula, lp1, lp2, nGain);
    }

    // Smooth stepwise voice-leading across warm, luminous major voicings
    const galaxyChords = [
      [65.41, 130.81, 196.0, 293.66, 329.63], // Cmaj9
      [98.0, 146.83, 246.94, 293.66, 329.63], // G6/9
      [87.31, 130.81, 220.0, 261.63, 329.63], // Fmaj9
      [98.0, 130.81, 196.0, 246.94, 329.63], // Cmaj7/G (gentle uplifting suspension)
    ];
    let gIdx = 0;

    const gTimer = window.setInterval(() => {
      if (!this.ctx || layer.disposed || this.activeMode !== 'milkyway') return;
      gIdx = (gIdx + 1) % galaxyChords.length;
      const c = galaxyChords[gIdx];
      const now = this.ctx.currentTime;
      voices.forEach((v, i) => {
        this.setTargetSmooth(v.osc.frequency, c[i], now, 1.9, true);
      });
    }, 12800);
    timers.push(gTimer);

    // Warm, gentle felt-piano / rounded mallet phrases in the singing mid register (C4..D5)
    // Generous peaceful silence between phrases; no eerie high sine whistles
    const peacefulPhrases: Array<
      Array<{freq: number; delayMs: number; pan: number; dur: number; gain: number; type: OscillatorType}>
    > = [
      [
        {freq: 329.63, delayMs: 0, pan: -0.38, dur: 3.4, gain: 0.047, type: 'triangle'}, // E4
        {freq: 392.0, delayMs: 1250, pan: 0.24, dur: 3.5, gain: 0.049, type: 'triangle'}, // G4
        {freq: 587.33, delayMs: 2600, pan: -0.18, dur: 3.8, gain: 0.045, type: 'triangle'}, // D5
        {freq: 523.25, delayMs: 4100, pan: 0.34, dur: 4.2, gain: 0.043, type: 'sine'}, // C5
      ],
      [
        {freq: 493.88, delayMs: 0, pan: 0.42, dur: 3.5, gain: 0.045, type: 'triangle'}, // B4
        {freq: 440.0, delayMs: 1350, pan: -0.26, dur: 3.4, gain: 0.047, type: 'triangle'}, // A4
        {freq: 392.0, delayMs: 2700, pan: 0.16, dur: 4.0, gain: 0.047, type: 'sine'}, // G4
      ],
      [
        {freq: 261.63, delayMs: 0, pan: -0.32, dur: 3.5, gain: 0.049, type: 'triangle'}, // C4
        {freq: 329.63, delayMs: 1200, pan: 0.3, dur: 3.4, gain: 0.047, type: 'triangle'}, // E4
        {freq: 440.0, delayMs: 2500, pan: -0.22, dur: 3.8, gain: 0.047, type: 'triangle'}, // A4
        {freq: 392.0, delayMs: 3950, pan: 0.28, dur: 4.2, gain: 0.043, type: 'sine'}, // G4
      ],
      [
        {freq: 329.63, delayMs: 0, pan: 0.36, dur: 3.4, gain: 0.047, type: 'triangle'}, // E4
        {freq: 392.0, delayMs: 1300, pan: -0.3, dur: 3.5, gain: 0.047, type: 'triangle'}, // G4
        {freq: 493.88, delayMs: 2650, pan: 0.22, dur: 4.1, gain: 0.043, type: 'sine'}, // B4
      ],
    ];
    let phraseStep = 0;

    const schedulePeacefulPhrase = (phraseIdx: number) => {
      const phrase = peacefulPhrases[phraseIdx % peacefulPhrases.length];
      for (const note of phrase) {
        const triggerNote = () => {
          if (
            !this.ctx ||
            layer.disposed ||
            this.activeMode !== 'milkyway' ||
            this.settings.muted ||
            this.settings.musicVolume <= 0
          ) {
            return;
          }
          this.playAmbientShimmerNote(layerGain, note.freq, note.gain, note.dur, {
            type: note.type,
            attackSec: 0.065,
            pan: note.pan,
          });
        };
        if (note.delayMs <= 0) {
          triggerNote();
        } else {
          const tid = window.setTimeout(() => {
            const idx = timers.indexOf(tid);
            if (idx !== -1) timers.splice(idx, 1);
            triggerNote();
          }, note.delayMs);
          timers.push(tid);
        }
      }
    };

    const openingPhraseTid = window.setTimeout(() => {
      const idx = timers.indexOf(openingPhraseTid);
      if (idx !== -1) timers.splice(idx, 1);
      schedulePeacefulPhrase(0);
      phraseStep = 1;
    }, 1300);
    timers.push(openingPhraseTid);

    const glassTimer = window.setInterval(() => {
      if (
        !this.ctx ||
        layer.disposed ||
        this.activeMode !== 'milkyway' ||
        this.settings.muted ||
        this.settings.musicVolume <= 0
      ) {
        return;
      }
      schedulePeacefulPhrase(phraseStep);
      phraseStep = (phraseStep + 1) % peacefulPhrases.length;
    }, 11000);
    timers.push(glassTimer);

    return layer;
  }

  /**
   * C. Solar System Exploration — Warm, Gentle, Melodic Space Adventure
   * Bright, optimistic major progression (Dadd9 -> Aadd9 -> Gmaj9 -> Dmaj9/A) with rhythmic bass, warm accompaniment & exploratory call-and-response motifs.
   */
  private buildSolarMusicLayer(ctx: AudioContext): MusicLayerState {
    const {layerGain, revSend} = this.createMusicLayerRouting(ctx, 0.22);

    // Smooth k-rate breathing filter (580 +/- 150 Hz -> 430..730 Hz)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(580, ctx.currentTime);
    padFilter.Q.setValueAtTime(0.8, ctx.currentTime);
    padFilter.connect(layerGain);

    const stopNodes: Array<{stop?: () => void; disconnect: () => void}> = [padFilter];
    const timers: number[] = [];

    const layer: MusicLayerState = {
      mode: 'solar',
      gain: layerGain,
      revSend,
      stopNodes,
      timers,
      disposed: false,
    };

    let solarBreathPhase = 0;
    const solarBreathTimer = window.setInterval(() => {
      if (!this.ctx || layer.disposed || this.activeMode !== 'solar' || this.simPaused) return;
      solarBreathPhase += 0.85;
      const targetHz = 580 + Math.sin(solarBreathPhase) * 150;
      this.setTargetSmooth(padFilter.frequency, targetHz, this.ctx.currentTime, 1.35, true);
    }, 1800);
    timers.push(solarBreathTimer);

    // Light, sunny, supportive pad cushion (D2, D3, A3, D4, F#4)
    const freqs = [73.42, 146.83, 220.0, 293.66, 369.99];
    const voiceBaseGains = [0.171, 0.076, 0.061, 0.043, 0.047];
    const voiceTypes: OscillatorType[] = ['sine', 'sine', 'sine', 'sine', 'triangle'];
    const voicePans = [0, -0.16, 0.16, -0.24, 0.24];
    const voiceDetunes = [-1.5, 1.5, -1.5, 1.5, -1];

    const voices = freqs.map((f, idx) => {
      const v = this.createPadVoice(
        ctx,
        padFilter,
        f,
        voiceDetunes[idx],
        voiceTypes[idx],
        voiceBaseGains[idx],
        voicePans[idx],
      );
      stopNodes.push(v.osc, v.gain, v.panner);
      return v;
    });

    // Bright, optimistic major chord progression (zero minor chords or dark low clusters)
    const solarChords = [
      [73.42, 146.83, 220.0, 293.66, 369.99], // Dadd9
      [110.0, 164.81, 220.0, 277.18, 329.63], // Aadd9
      [98.0, 146.83, 246.94, 293.66, 369.99], // Gmaj9
      [110.0, 164.81, 246.94, 293.66, 369.99], // Dmaj9/A
    ];

    interface SolarMotifNote {
      freq: number;
      delayMs: number;
      gain: number;
      dur: number;
      type: OscillatorType;
      attackSec: number;
      pan: number;
    }

    // 8-bar (3.6s/bar) gentle space-adventure story:
    // Soft rhythmic bass (beats 1 & 3), warm harmonic accompaniment (beats 2 & 4), and curious electric-piano melody
    const solarPhrases: SolarMotifNote[][] = [
      // Bar 1: Dadd9 — Departure & Curiosity
      [
        {freq: 146.83, delayMs: 0, gain: 0.05, dur: 1.15, type: 'sine', attackSec: 0.024, pan: 0}, // Bass D3
        {freq: 293.66, delayMs: 0, gain: 0.045, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: -0.1}, // D4
        {freq: 440.0, delayMs: 450, gain: 0.049, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: 0.08}, // A4
        {freq: 369.99, delayMs: 900, gain: 0.045, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: -0.06}, // F#4
        {freq: 440.0, delayMs: 1350, gain: 0.047, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: 0.12}, // A4
        {freq: 110.0, delayMs: 1800, gain: 0.047, dur: 1.1, type: 'sine', attackSec: 0.024, pan: 0}, // Bass A2
        {freq: 587.33, delayMs: 1800, gain: 0.049, dur: 1.75, type: 'triangle', attackSec: 0.022, pan: 0.04}, // D5
      ],
      // Bar 2: Dadd9 — Gentle Answer
      [
        {freq: 146.83, delayMs: 0, gain: 0.049, dur: 1.15, type: 'sine', attackSec: 0.024, pan: 0}, // Bass D3
        {freq: 659.25, delayMs: 450, gain: 0.045, dur: 1.45, type: 'triangle', attackSec: 0.022, pan: -0.12}, // E5
        {freq: 220.0, delayMs: 900, gain: 0.036, dur: 1.15, type: 'sine', attackSec: 0.028, pan: 0.2}, // Accomp A3
        {freq: 587.33, delayMs: 900, gain: 0.047, dur: 1.4, type: 'triangle', attackSec: 0.022, pan: 0.1}, // D5
        {freq: 493.88, delayMs: 1350, gain: 0.045, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: -0.08}, // B4
        {freq: 185.0, delayMs: 1800, gain: 0.045, dur: 1.1, type: 'sine', attackSec: 0.024, pan: 0}, // Bass F#3
        {freq: 440.0, delayMs: 1800, gain: 0.047, dur: 1.85, type: 'triangle', attackSec: 0.022, pan: 0.06}, // A4
        {freq: 329.63, delayMs: 2700, gain: 0.036, dur: 1.2, type: 'sine', attackSec: 0.028, pan: -0.2}, // Accomp E4
      ],
      // Bar 3: Aadd9 — Crossing Orbit
      [
        {freq: 110.0, delayMs: 0, gain: 0.05, dur: 1.15, type: 'sine', attackSec: 0.024, pan: 0}, // Bass A2
        {freq: 554.37, delayMs: 0, gain: 0.047, dur: 1.4, type: 'triangle', attackSec: 0.022, pan: 0.1}, // C#5
        {freq: 493.88, delayMs: 450, gain: 0.045, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: -0.1}, // B4
        {freq: 440.0, delayMs: 900, gain: 0.047, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: 0.06}, // A4
        {freq: 329.63, delayMs: 1350, gain: 0.043, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: -0.12}, // E4
        {freq: 164.81, delayMs: 1800, gain: 0.047, dur: 1.1, type: 'sine', attackSec: 0.024, pan: 0}, // Bass E3
        {freq: 440.0, delayMs: 1800, gain: 0.047, dur: 1.75, type: 'triangle', attackSec: 0.022, pan: 0.12}, // A4
      ],
      // Bar 4: Aadd9 — Starlight Call
      [
        {freq: 110.0, delayMs: 0, gain: 0.049, dur: 1.15, type: 'sine', attackSec: 0.024, pan: 0}, // Bass A2
        {freq: 493.88, delayMs: 450, gain: 0.045, dur: 1.45, type: 'triangle', attackSec: 0.022, pan: -0.12}, // B4
        {freq: 277.18, delayMs: 900, gain: 0.036, dur: 1.15, type: 'sine', attackSec: 0.028, pan: 0.2}, // Accomp C#4
        {freq: 554.37, delayMs: 1350, gain: 0.047, dur: 1.5, type: 'triangle', attackSec: 0.022, pan: 0.12}, // C#5
        {freq: 164.81, delayMs: 1800, gain: 0.045, dur: 1.1, type: 'sine', attackSec: 0.024, pan: 0}, // Bass E3
        {freq: 659.25, delayMs: 2250, gain: 0.047, dur: 1.75, type: 'triangle', attackSec: 0.022, pan: -0.04}, // E5
        {freq: 329.63, delayMs: 2700, gain: 0.036, dur: 1.2, type: 'sine', attackSec: 0.028, pan: -0.2}, // Accomp E4
      ],
      // Bar 5: Gmaj9 — Sunlit Horizon
      [
        {freq: 98.0, delayMs: 0, gain: 0.05, dur: 1.15, type: 'sine', attackSec: 0.024, pan: 0}, // Bass G2
        {freq: 587.33, delayMs: 0, gain: 0.049, dur: 1.4, type: 'triangle', attackSec: 0.022, pan: -0.1}, // D5
        {freq: 493.88, delayMs: 450, gain: 0.045, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: 0.1}, // B4
        {freq: 392.0, delayMs: 900, gain: 0.045, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: -0.06}, // G4
        {freq: 440.0, delayMs: 1350, gain: 0.047, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: 0.12}, // A4
        {freq: 146.83, delayMs: 1800, gain: 0.047, dur: 1.1, type: 'sine', attackSec: 0.024, pan: 0}, // Bass D3
        {freq: 493.88, delayMs: 1800, gain: 0.047, dur: 1.6, type: 'triangle', attackSec: 0.022, pan: -0.08}, // B4
        {freq: 659.25, delayMs: 2700, gain: 0.045, dur: 1.65, type: 'triangle', attackSec: 0.022, pan: 0.12}, // E5
      ],
      // Bar 6: Gmaj9 — Gliding Past Moons
      [
        {freq: 98.0, delayMs: 0, gain: 0.049, dur: 1.15, type: 'sine', attackSec: 0.024, pan: 0}, // Bass G2
        {freq: 659.25, delayMs: 450, gain: 0.045, dur: 1.4, type: 'triangle', attackSec: 0.022, pan: -0.1}, // E5
        {freq: 246.94, delayMs: 900, gain: 0.036, dur: 1.15, type: 'sine', attackSec: 0.028, pan: 0.2}, // Accomp B3
        {freq: 587.33, delayMs: 900, gain: 0.047, dur: 1.5, type: 'triangle', attackSec: 0.022, pan: 0.08}, // D5
        {freq: 146.83, delayMs: 1800, gain: 0.045, dur: 1.1, type: 'sine', attackSec: 0.024, pan: 0}, // Bass D3
        {freq: 493.88, delayMs: 1800, gain: 0.047, dur: 1.8, type: 'triangle', attackSec: 0.022, pan: -0.06}, // B4
        {freq: 293.66, delayMs: 2700, gain: 0.036, dur: 1.2, type: 'sine', attackSec: 0.028, pan: -0.2}, // Accomp D4
      ],
      // Bar 7: Dmaj9/A — Homecoming Lift
      [
        {freq: 110.0, delayMs: 0, gain: 0.05, dur: 1.15, type: 'sine', attackSec: 0.024, pan: 0}, // Bass A2
        {freq: 440.0, delayMs: 0, gain: 0.045, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: 0.1}, // A4
        {freq: 493.88, delayMs: 450, gain: 0.047, dur: 1.35, type: 'triangle', attackSec: 0.022, pan: -0.1}, // B4
        {freq: 587.33, delayMs: 900, gain: 0.049, dur: 1.45, type: 'triangle', attackSec: 0.022, pan: 0.08}, // D5
        {freq: 164.81, delayMs: 1800, gain: 0.047, dur: 1.1, type: 'sine', attackSec: 0.024, pan: 0}, // Bass E3
        {freq: 659.25, delayMs: 1800, gain: 0.047, dur: 1.5, type: 'triangle', attackSec: 0.022, pan: -0.08}, // E5
        {freq: 554.37, delayMs: 2700, gain: 0.045, dur: 1.5, type: 'triangle', attackSec: 0.022, pan: 0.12}, // C#5
      ],
      // Bar 8: Dmaj9/A -> Resolve Home
      [
        {freq: 146.83, delayMs: 0, gain: 0.05, dur: 1.25, type: 'sine', attackSec: 0.024, pan: 0}, // Bass D3
        {freq: 587.33, delayMs: 0, gain: 0.049, dur: 1.65, type: 'triangle', attackSec: 0.022, pan: -0.06}, // D5
        {freq: 369.99, delayMs: 900, gain: 0.036, dur: 1.25, type: 'sine', attackSec: 0.028, pan: 0.2}, // Accomp F#4
        {freq: 440.0, delayMs: 900, gain: 0.045, dur: 1.55, type: 'triangle', attackSec: 0.022, pan: 0.08}, // A4
        {freq: 110.0, delayMs: 1800, gain: 0.045, dur: 1.2, type: 'sine', attackSec: 0.024, pan: 0}, // Bass A2
        {freq: 369.99, delayMs: 1800, gain: 0.045, dur: 1.9, type: 'triangle', attackSec: 0.022, pan: -0.04}, // F#4
        {freq: 293.66, delayMs: 2250, gain: 0.036, dur: 1.4, type: 'sine', attackSec: 0.028, pan: -0.18}, // Accomp D4
      ],
    ];

    let stepIdx = 0;

    const scheduleSolarStep = (step: number) => {
      if (!this.ctx || layer.disposed || this.activeMode !== 'solar' || this.simPaused) return;
      const now = this.ctx.currentTime;

      // Advance sunny major chord every 2 bars (7,200 ms) with crisp, smooth 0.75s voice-leading
      if (step % 2 === 0) {
        const chordIdx = Math.floor(step / 2) % solarChords.length;
        const c = solarChords[chordIdx];
        voices.forEach((v, i) => {
          this.setTargetSmooth(v.osc.frequency, c[i], now, 0.75, true);
        });
      }

      if (this.settings.muted || this.settings.musicVolume <= 0) return;

      const phrase = solarPhrases[step % solarPhrases.length];
      for (const note of phrase) {
        const triggerNote = () => {
          if (
            !this.ctx ||
            layer.disposed ||
            this.activeMode !== 'solar' ||
            this.simPaused ||
            this.settings.muted ||
            this.settings.musicVolume <= 0
          ) {
            return;
          }
          this.playAmbientShimmerNote(layerGain, note.freq, note.gain, note.dur, {
            type: note.type,
            attackSec: note.attackSec,
            pan: note.pan,
          });
        };
        if (note.delayMs <= 0) {
          triggerNote();
        } else {
          const tid = window.setTimeout(() => {
            const idx = timers.indexOf(tid);
            if (idx !== -1) timers.splice(idx, 1);
            triggerNote();
          }, note.delayMs);
          timers.push(tid);
        }
      }
    };

    const openingMotifTid = window.setTimeout(() => {
      const idx = timers.indexOf(openingMotifTid);
      if (idx !== -1) timers.splice(idx, 1);
      scheduleSolarStep(0);
      stepIdx = 1;
    }, 750);
    timers.push(openingMotifTid);

    const solarStepTimer = window.setInterval(() => {
      if (!this.ctx || layer.disposed || this.activeMode !== 'solar' || this.simPaused) return;
      scheduleSolarStep(stepIdx);
      stepIdx = (stepIdx + 1) % solarPhrases.length;
    }, 3600);
    timers.push(solarStepTimer);

    return layer;
  }

  private playAmbientShimmerNote(
    dest: AudioNode,
    freq: number,
    peakGain: number,
    durationSec: number,
    options?: {
      type?: OscillatorType;
      attackSec?: number;
      pan?: number;
    },
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = options?.type ?? 'sine';
    osc.frequency.setValueAtTime(safeFreq(freq), now);

    const dur = Math.max(0.25, Number.isFinite(durationSec) ? durationSec : 2.0);
    const attackDur = clamp(options?.attackSec ?? dur * 0.28, 0.018, dur * 0.45);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(safeGain(peakGain), now + attackDur);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    g.gain.linearRampToValueAtTime(0, now + dur + 0.03);

    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(safePan(options?.pan ?? (Math.random() - 0.5) * 1.1), now);

    osc.connect(g);
    g.connect(pan);
    pan.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.05);
    this.cleanupOnEnded(osc, [osc, g, pan], (dur + 0.15) * 1000);
  }

  // =========================================================================
  // SPATIAL POSITIONING HELPER
  // =========================================================================

  private computeSpatial(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    refDist = 110,
    minGain = 0.16,
    minCutoff = 900,
  ): {gain: number; pan: number; cutoff: number} {
    if (!worldPos || !camera) {
      return {gain: 1.0, pan: 0, cutoff: 14000};
    }
    if (
      !Number.isFinite(worldPos.x) ||
      !Number.isFinite(worldPos.y) ||
      !Number.isFinite(worldPos.z) ||
      !Number.isFinite(camera.position.x) ||
      !Number.isFinite(camera.position.y) ||
      !Number.isFinite(camera.position.z)
    ) {
      return {gain: 1.0, pan: 0, cutoff: 14000};
    }

    const dx = worldPos.x - camera.position.x;
    const dy = worldPos.y - camera.position.y;
    const dz = worldPos.z - camera.position.z;
    const dist = Math.hypot(dx, dy, dz);
    if (!Number.isFinite(dist)) {
      return {gain: 1.0, pan: 0, cutoff: 14000};
    }

    const gain = clamp(1 / (1 + Math.pow(dist / refDist, 1.05)), minGain, 1.0);
    const cutoff = clamp(
      15000 / (1 + dist / (refDist * 1.45)),
      clamp(minCutoff, 450, 12000),
      15000,
    );

    const m = camera.matrixWorld?.elements;
    const pan =
      dist > 0.001 && m
        ? safePan((dx * m[0] + dy * m[1] + dz * m[2]) / dist)
        : 0;

    return {gain, pan, cutoff};
  }

  private createSpatialOut(
    spatial: {gain: number; pan: number; cutoff: number},
    reverbSendRatio = 0.45,
    useBhBus = false,
  ): {input: AudioNode; gainNode: GainNode; nodes: AudioNode[]} | null {
    const ctx = this.ctx;
    if (!ctx) return null;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(safeFreq(spatial.cutoff), ctx.currentTime);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(safePan(spatial.pan), ctx.currentTime);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(safeLinearGain(spatial.gain, 1), ctx.currentTime);

    filter.connect(panner);
    panner.connect(gainNode);

    const nodes: AudioNode[] = [filter, panner, gainNode];

    if (useBhBus) {
      const bhDest = this.ensureBlackHoleBus(ctx);
      if (!bhDest) return null;
      gainNode.connect(bhDest);
      return {input: filter, gainNode, nodes};
    }

    if (!this.sfxDryBus) return null;
    gainNode.connect(this.sfxDryBus);

    if (this.sfxReverbSend && reverbSendRatio > 0) {
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(clamp(reverbSendRatio, 0, 0.85), ctx.currentTime);
      gainNode.connect(wet);
      wet.connect(this.sfxReverbSend);
      nodes.push(wet);
    }

    return {input: filter, gainNode, nodes};
  }

  // =========================================================================
  // UI & NAVIGATION SOUND EFFECTS (DISTINCT CATEGORY SIGNATURES)
  // =========================================================================

  public playEnter(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const notes = [146.83, 220.0, 293.66, 440.0];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(safeFreq(f * 0.96), now);
      osc.frequency.exponentialRampToValueAtTime(safeFreq(f), now + 0.55);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.13 : 0.055, now + 0.14 + idx * 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now);
      osc.stop(now + 1.5);
      this.cleanupOnEnded(osc, [osc, g], 1600);
    });
  }

  public playMenuClick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuSfxMs < 45) return;
    this.lastMenuSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.042);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.062, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.072);
    this.cleanupOnEnded(osc, [osc, g], 120);
  }

  public playUiTabSwitch(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuSfxMs < 45) return;
    this.lastMenuSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    [620, 880].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, now + idx * 0.028);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.028);
      g.gain.linearRampToValueAtTime(0.048, now + idx * 0.028 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.028 + 0.065);

      osc.connect(g);
      g.connect(this.sfxDryBus!);
      osc.start(now + idx * 0.028);
      osc.stop(now + idx * 0.028 + 0.075);
      this.cleanupOnEnded(osc, [osc, g], 150);
    });
  }

  public playUiAccordion(open: boolean): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuSfxMs < 45) return;
    this.lastMenuSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(open ? 380 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(open ? 640 : 370, now + 0.075);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.11);
    this.cleanupOnEnded(osc, [osc, g], 150);
  }

  public playUiToggle(enabled: boolean): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuSfxMs < 45) return;
    this.lastMenuSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(enabled ? 520 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(enabled ? 820 : 320, now + 0.08);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.12);
    this.cleanupOnEnded(osc, [osc, g], 160);
  }

  public playToolSelect(tool: string): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuSfxMs < 45) return;
    this.lastMenuSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    if (tool === 'laser') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1900, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxDryBus);
      osc.start(now);
      osc.stop(now + 0.145);
      this.cleanupOnEnded(osc, [osc, lp, g], 200);
      return;
    }

    if (tool === 'collide') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(135, now + 0.11);
    } else if (tool === 'force') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(510, now + 0.11);
    } else if (tool === 'add') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
    } else if (tool === 'explode') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.1);
    } else if (tool === 'delete') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);
    } else if (tool === 'rocket') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.06);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    osc.start(now);
    osc.stop(now + 0.15);
    this.cleanupOnEnded(osc, [osc, g], 220);
  }

  public playPresetSelect(
    category: 'scenario' | 'variant' | 'blackhole' = 'variant',
  ): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuSfxMs < 45) return;
    this.lastMenuSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;

    if (category === 'blackhole') {
      const dest = this.ensureBlackHoleBus(ctx);
      if (!dest) return;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.16);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.24);
      this.cleanupOnEnded(osc, [osc, g], 300);
      return;
    }

    if (!this.sfxDryBus) return;
    const notes = category === 'scenario' ? [440, 659.25] : [587.33, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.035);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.035);
      g.gain.linearRampToValueAtTime(0.055, now + idx * 0.035 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.035 + 0.13);
      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend && category === 'scenario') g.connect(this.sfxReverbSend);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.14);
      this.cleanupOnEnded(osc, [osc, g], 240);
    });
  }

  public playSliderTick(normalized01 = 0.5): void {
    const nowMs = performance.now();
    if (nowMs - this.lastSliderSfxMs < 115) return;
    this.lastSliderSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const n = clamp(normalized01, 0, 1);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(safeFreq(380 + n * 380), now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.028, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.045);
    this.cleanupOnEnded(osc, [osc, g], 90);
  }

  public playBlockedAction(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.19);
    this.cleanupOnEnded(osc, [osc, g], 250);
  }

  public playTogglePanel(open: boolean): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(open ? 420 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(open ? 740 : 390, now + 0.09);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    osc.start(now);
    osc.stop(now + 0.13);
    this.cleanupOnEnded(osc, [osc, g], 200);
  }

  public playModeSwitch(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    [330, 495].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(safeFreq(f * 0.85), now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(safeFreq(f * 1.15), now + 0.28);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.04);
      g.gain.linearRampToValueAtTime(0.07, now + 0.08 + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now + idx * 0.04);
      osc.stop(now + 0.45);
      this.cleanupOnEnded(osc, [osc, g], 520);
    });
  }

  public playWarpToSolar(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    if (this.pinkNoiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(180, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.85);
      bp.Q.setValueAtTime(1.8, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      noise.connect(bp);
      bp.connect(g);
      g.connect(this.sfxDryBus);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      noise.start(now);
      noise.stop(now + 1.1);
      this.cleanupOnEnded(noise, [noise, bp, g], 1250);
    }

    [196, 293.66, 587.33].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(safeFreq(f * 0.72), now);
      osc.frequency.exponentialRampToValueAtTime(safeFreq(f), now + 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.08 - idx * 0.018, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now);
      osc.stop(now + 1.3);
      this.cleanupOnEnded(osc, [osc, g], 1450);
    });
  }

  public playSelectObject(kind = 'planet'): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverSelectMs < 75) return;
    this.lastHoverSelectMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const baseFreq =
      kind === 'blackhole'
        ? 146.83
        : kind === 'sun'
          ? 392.0
          : kind === 'moon' || kind === 'asteroid'
            ? 659.25
            : 523.25;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 1.5, now + 0.035);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.07, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now + 0.035);
    g2.gain.linearRampToValueAtTime(0.05, now + 0.055);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(this.sfxDryBus);
    g2.connect(this.sfxDryBus);
    if (this.sfxReverbSend) {
      g1.connect(this.sfxReverbSend);
      g2.connect(this.sfxReverbSend);
    }

    osc1.start(now);
    osc1.stop(now + 0.26);
    osc2.start(now + 0.035);
    osc2.stop(now + 0.36);
    this.cleanupOnEnded(osc1, [osc1, g1], 340);
    this.cleanupOnEnded(osc2, [osc2, g2], 450);
  }

  public playCameraTargetLock(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    osc.start(now);
    osc.stop(now + 0.15);
    this.cleanupOnEnded(osc, [osc, g], 220);
  }

  public playCameraUnfollow(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.05, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.16);
    this.cleanupOnEnded(osc, [osc, g], 220);
  }

  public playSurfaceView(entering: boolean): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    if (this.pinkNoiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(entering ? 1100 : 260, now);
      bp.frequency.exponentialRampToValueAtTime(entering ? 240 : 1200, now + 0.42);
      bp.Q.setValueAtTime(1.4, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
      n.connect(bp);
      bp.connect(g);
      g.connect(this.sfxDryBus);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      n.start(now);
      n.stop(now + 0.48);
      this.cleanupOnEnded(n, [n, bp, g], 560);
    }

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(entering ? 440 : 293.66, now);
    osc.frequency.exponentialRampToValueAtTime(entering ? 220 : 523.25, now + 0.36);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.06, now + 0.04);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    osc.connect(og);
    og.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.42);
    this.cleanupOnEnded(osc, [osc, og], 500);
  }

  public playZoom(direction: 'in' | 'out', throttleMs = 150): void {
    const nowMs = performance.now();
    if (nowMs - this.lastZoomSfxMs < throttleMs) return;
    this.lastZoomSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus || !this.pinkNoiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.2, now);
    bp.frequency.setValueAtTime(direction === 'in' ? 320 : 620, now);
    bp.frequency.exponentialRampToValueAtTime(
      direction === 'in' ? 680 : 280,
      now + 0.14,
    );

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.042, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxDryBus);
    src.start(now);
    src.stop(now + 0.18);
    this.cleanupOnEnded(src, [src, bp, g], 260);
  }

  public playReset(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    [587.33, 440.0, 293.66].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.045);
      g.gain.linearRampToValueAtTime(0.06, now + idx * 0.045 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.25);
      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.27);
      this.cleanupOnEnded(osc, [osc, g], 420);
    });
  }

  public playCenterCamera(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    osc.start(now);
    osc.stop(now + 0.24);
    this.cleanupOnEnded(osc, [osc, g], 320);
  }

  public playPauseResume(isPlaying: boolean): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isPlaying ? 340 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(isPlaying ? 510 : 300, now + 0.12);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.2);
    this.cleanupOnEnded(osc, [osc, g], 280);
  }

  public playRewindStep(continuous = false): void {
    const nowMs = performance.now();
    if (nowMs - this.lastRewindSfxMs < (continuous ? 160 : 80)) return;
    this.lastRewindSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(continuous ? 520 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(continuous ? 340 : 410, now + 0.065);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(continuous ? 0.03 : 0.045, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.085);
    this.cleanupOnEnded(osc, [osc, g], 140);
  }

  public playSpawnObject(
    kind: string,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'blackhole') {
      try {
        const spatial = this.computeSpatial(worldPos, camera, 180, 0.3);
        const out = this.createSpatialOut(spatial, 0, true);
        if (!out) return;

        // Deep controlled singularity birth shimmer (clean, bounded, isolated on BH bus)
        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(72, now);
        sub.frequency.exponentialRampToValueAtTime(38, now + 0.72);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.0001, now);
        sg.gain.linearRampToValueAtTime(0.24, now + 0.07);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
        sub.connect(sg);
        sg.connect(out.input);
        sub.start(now);
        sub.stop(now + 1.0);
        this.cleanupOnEnded(sub, [sub, sg, ...out.nodes], 1100);

        if (this.pinkNoiseBuffer) {
          const vortex = ctx.createBufferSource();
          vortex.buffer = this.pinkNoiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(520, now);
          bp.frequency.exponentialRampToValueAtTime(140, now + 0.8);
          bp.Q.setValueAtTime(2.0, now);
          const vg = ctx.createGain();
          vg.gain.setValueAtTime(0.0001, now);
          vg.gain.linearRampToValueAtTime(0.14, now + 0.09);
          vg.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
          vortex.connect(bp);
          bp.connect(vg);
          vg.connect(out.input);
          vortex.start(now);
          vortex.stop(now + 0.95);
          this.cleanupOnEnded(vortex, [vortex, bp, vg], 1050);
        }
      } catch (err) {
        console.warn('[spaceAudio] BH spawn audio recovered:', err);
        this.resetBlackHoleBus();
      }
      return;
    }

    if (!this.sfxDryBus) return;
    const baseHz =
      kind === 'sun'
        ? 293.66
        : kind === 'moon' || kind === 'asteroid'
          ? 587.33
          : 392.0;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseHz * 0.78, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz, now + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    osc.start(now);
    osc.stop(now + 0.36);
    this.cleanupOnEnded(osc, [osc, g], 440);
  }

  public playAddMoon(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    [523.25, 783.99].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now + idx * 0.06);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.065, now + idx * 0.06 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.25);
      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.27);
      this.cleanupOnEnded(osc, [osc, g], 380);
    });
  }

  public playDeleteBody(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.2);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    osc.start(now);
    osc.stop(now + 0.24);
    this.cleanupOnEnded(osc, [osc, g], 320);
  }

  public playLaunchPlanetImpact(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(88, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.38);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.16, now + 0.035);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    sub.connect(sg);
    sg.connect(this.sfxDryBus);
    if (this.sfxReverbSend) sg.connect(this.sfxReverbSend);
    sub.start(now);
    sub.stop(now + 0.48);
    this.cleanupOnEnded(sub, [sub, sg], 560);

    if (this.pinkNoiseBuffer) {
      const rush = ctx.createBufferSource();
      rush.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(140, now);
      bp.frequency.exponentialRampToValueAtTime(520, now + 0.35);
      bp.Q.setValueAtTime(1.1, now);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.0001, now);
      rg.gain.linearRampToValueAtTime(0.14, now + 0.06);
      rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      rush.connect(bp);
      bp.connect(rg);
      rg.connect(this.sfxDryBus);
      if (this.sfxReverbSend) rg.connect(this.sfxReverbSend);
      rush.start(now);
      rush.stop(now + 0.58);
      this.cleanupOnEnded(rush, [rush, bp, rg], 680);
    }
  }

  public playForcePush(
    powerMult = 1.0,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const spatial = this.computeSpatial(worldPos, camera, 140, 0.25);
    const out = this.createSpatialOut(spatial, 0.35, false);
    if (!out) return;

    const now = ctx.currentTime;
    const mult = clamp(Math.sqrt(powerMult), 0.7, 1.45);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(340 * mult, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.34);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18 * mult, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    osc.connect(g);
    g.connect(out.input);
    osc.start(now);
    osc.stop(now + 0.4);
    this.cleanupOnEnded(osc, [osc, g, ...out.nodes], 500);
  }

  public playPlanetSplit(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const spatial = this.computeSpatial(worldPos, camera, 540, 0.56, 3600);
    const out = this.createSpatialOut(spatial, 0.65, false);
    if (!out) return;

    this.duckMusic(0.56, 480, 1.35);
    const now = ctx.currentTime;
    this.trackOneShot(1.45);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.95);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.46, now + 0.02);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    sub.connect(sg);
    sg.connect(out.input);
    sub.start(now);
    sub.stop(now + 1.25);
    this.cleanupOnEnded(sub, [sub, sg, ...out.nodes], 1380);

    const crunch = ctx.createOscillator();
    crunch.type = 'triangle';
    crunch.frequency.setValueAtTime(220, now);
    crunch.frequency.exponentialRampToValueAtTime(52, now + 0.42);
    const cg2 = ctx.createGain();
    cg2.gain.setValueAtTime(0.0001, now);
    cg2.gain.linearRampToValueAtTime(0.28, now + 0.015);
    cg2.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    crunch.connect(cg2);
    cg2.connect(out.input);
    crunch.start(now);
    crunch.stop(now + 0.56);
    this.cleanupOnEnded(crunch, [crunch, cg2], 660);

    if (this.crackleNoiseBuffer) {
      const crack = ctx.createBufferSource();
      crack.buffer = this.crackleNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1950, now);
      bp.frequency.exponentialRampToValueAtTime(310, now + 0.85);
      bp.Q.setValueAtTime(0.95, now);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.36, now + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
      crack.connect(bp);
      bp.connect(cg);
      cg.connect(out.input);
      crack.start(now);
      crack.stop(now + 1.02);
      this.cleanupOnEnded(crack, [crack, bp, cg], 1150);
    }
  }

  // =========================================================================
  // CONTINUOUS LASER BEAM + SURFACE CONTACT BURN ("SSSS" + CRACKLE)
  // =========================================================================

  public startLaser(color: 'blue' | 'red', powerMult = 1.0): void {
    this.laserColor = color;
    this.laserPowerMult = clamp(powerMult, 0.5, 2.2);
    this.laserLastUpdateMs = performance.now();

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;

    if (this.laserActive && this.laserNodes) {
      return;
    }

    this.stopLaserImmediate();
    const now = ctx.currentTime;

    const spatialFilter = ctx.createBiquadFilter();
    spatialFilter.type = 'lowpass';
    spatialFilter.frequency.setValueAtTime(12000, now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, now);
    outGain.gain.linearRampToValueAtTime(0.85, now + 0.05);

    spatialFilter.connect(panner);
    panner.connect(outGain);
    outGain.connect(this.sfxDryBus);

    let wetGain: GainNode | null = null;
    if (this.sfxReverbSend) {
      wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.24, now);
      outGain.connect(wetGain);
      wetGain.connect(this.sfxReverbSend);
    }

    // 1) Beam emitter hum
    const baseHz = color === 'blue' ? 185 : 132;
    const beamOsc1 = ctx.createOscillator();
    beamOsc1.type = 'triangle';
    beamOsc1.frequency.setValueAtTime(baseHz, now);

    const beamOsc2 = ctx.createOscillator();
    beamOsc2.type = 'sine';
    beamOsc2.frequency.setValueAtTime(baseHz * 2.01, now);

    const beamFilter = ctx.createBiquadFilter();
    beamFilter.type = 'bandpass';
    beamFilter.frequency.setValueAtTime(color === 'blue' ? 520 : 340, now);
    beamFilter.Q.setValueAtTime(2.4, now);

    const beamGain = ctx.createGain();
    beamGain.gain.setValueAtTime(0.06 * Math.sqrt(this.laserPowerMult), now);

    beamOsc1.connect(beamFilter);
    beamOsc2.connect(beamFilter);
    beamFilter.connect(beamGain);
    beamGain.connect(spatialFilter);
    beamOsc1.start(now);
    beamOsc2.start(now);

    // 2) Surface contact thermal hiss & sizzle ("ssss" + crackle) — silent until hitting!
    const burnNoise = ctx.createBufferSource();
    burnNoise.buffer = this.whiteNoiseBuffer ?? this.buildWhiteNoiseBuffer(ctx, 3.0);
    burnNoise.loop = true;

    const burnCrackle = ctx.createBufferSource();
    burnCrackle.buffer = this.crackleNoiseBuffer ?? this.buildCrackleNoiseBuffer(ctx, 2.5);
    burnCrackle.loop = true;

    const burnFilter = ctx.createBiquadFilter();
    burnFilter.type = 'bandpass';
    burnFilter.frequency.setValueAtTime(color === 'blue' ? 3800 : 2500, now);
    burnFilter.Q.setValueAtTime(1.1, now);

    const burnGain = ctx.createGain();
    burnGain.gain.setValueAtTime(0.0001, now);

    burnNoise.connect(burnFilter);
    burnCrackle.connect(burnFilter);
    burnFilter.connect(burnGain);
    burnGain.connect(spatialFilter);
    burnNoise.start(now);
    burnCrackle.start(now);

    const sizzleOsc = ctx.createOscillator();
    sizzleOsc.type = 'triangle';
    sizzleOsc.frequency.setValueAtTime(color === 'blue' ? 620 : 390, now);
    const sizzleGain = ctx.createGain();
    sizzleGain.gain.setValueAtTime(0.0001, now);
    sizzleOsc.connect(sizzleGain);
    sizzleGain.connect(burnFilter);
    sizzleOsc.start(now);

    this.laserNodes = {
      outGain,
      wetGain,
      panner,
      spatialFilter,
      beamOsc1,
      beamOsc2,
      beamFilter,
      beamGain,
      burnNoise,
      burnCrackle,
      burnFilter,
      burnGain,
      sizzleOsc,
      sizzleGain,
    };
    this.laserActive = true;

    if (this.laserWatchdogId !== null) {
      window.clearInterval(this.laserWatchdogId);
    }
    this.laserWatchdogId = window.setInterval(() => {
      if (this.laserActive && performance.now() - this.laserLastUpdateMs > 320) {
        this.stopLaser();
      }
    }, 120);
  }

  public updateLaserFrame(
    hitting: boolean,
    color: 'blue' | 'red',
    powerMult: number,
    targetKind?: string,
    hitPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    if (!this.laserActive) {
      this.startLaser(color, powerMult);
    }
    this.laserLastUpdateMs = performance.now();
    this.laserColor = color;
    this.laserPowerMult = clamp(powerMult, 0.5, 2.2);

    const ctx = this.ctx;
    const nodes = this.laserNodes;
    if (!ctx || !nodes) return;

    const now = ctx.currentTime;
    const spatial = hitting
      ? this.computeSpatial(hitPos, camera, 125, 0.24)
      : {gain: 0.72, pan: 0, cutoff: 11000};

    this.setTargetSmooth(nodes.panner.pan, spatial.pan, now, 0.04, false);
    this.setTargetSmooth(nodes.spatialFilter.frequency, spatial.cutoff, now, 0.05, true);
    this.setTargetSmooth(nodes.outGain.gain, spatial.gain * 0.88, now, 0.04, false);

    const pScale = Math.sqrt(this.laserPowerMult);
    const baseHz = color === 'blue' ? 192 : 134;
    const pitchMod =
      hitting && targetKind === 'blackhole'
        ? 0.74
        : hitting && targetKind === 'sun'
          ? 1.18
          : hitting
            ? 1.04
            : 1.0;

    this.setTargetSmooth(nodes.beamOsc1.frequency, baseHz * pitchMod, now, 0.05, true);
    this.setTargetSmooth(nodes.beamOsc2.frequency, baseHz * 2.02 * pitchMod, now, 0.05, true);
    this.setTargetSmooth(
      nodes.beamFilter.frequency,
      (color === 'blue' ? 540 : 350) * (hitting ? 1.35 : 0.95),
      now,
      0.05,
      true,
    );
    this.setTargetSmooth(
      nodes.beamGain.gain,
      (hitting ? 0.088 : 0.052) * pScale,
      now,
      0.04,
      false,
    );

    const burnTarget = hitting
      ? (targetKind === 'sun' ? 0.21 : targetKind === 'blackhole' ? 0.13 : 0.17) * pScale
      : 0.0001;
    const burnFreq =
      color === 'blue'
        ? targetKind === 'ice'
          ? 4800
          : 3800
        : targetKind === 'blackhole'
          ? 1450
          : 2600;

    this.setTargetSmooth(nodes.burnFilter.frequency, burnFreq, now, 0.05, true);
    this.setTargetSmooth(nodes.burnGain.gain, burnTarget, now, 0.035, false);
    this.setTargetSmooth(
      nodes.sizzleGain.gain,
      hitting ? 0.048 * pScale : 0.0001,
      now,
      0.04,
      false,
    );
    this.setTargetSmooth(
      nodes.sizzleOsc.frequency,
      (color === 'blue' ? 680 : 410) * pitchMod,
      now,
      0.05,
      true,
    );
  }

  public stopLaser(): void {
    if (this.laserWatchdogId !== null) {
      window.clearInterval(this.laserWatchdogId);
      this.laserWatchdogId = null;
    }
    if (!this.laserActive && !this.laserNodes) return;
    this.laserActive = false;
    const ctx = this.ctx;
    const nodes = this.laserNodes;
    if (!ctx || !nodes) {
      this.laserNodes = null;
      return;
    }
    this.laserNodes = null;
    this.rampLinearSmooth(nodes.outGain.gain, 0.0001, ctx.currentTime, 0.065, false);
    const tid = window.setTimeout(() => {
      this.cleanupTimers.delete(tid);
      this.disposeLaserNodes(nodes);
    }, 90);
    this.cleanupTimers.add(tid);
  }

  private stopLaserImmediate(): void {
    if (this.laserWatchdogId !== null) {
      window.clearInterval(this.laserWatchdogId);
      this.laserWatchdogId = null;
    }
    if (this.laserNodes) {
      this.disposeLaserNodes(this.laserNodes);
      this.laserNodes = null;
    }
    this.laserActive = false;
  }

  private disposeLaserNodes(nodes: LaserLoopNodes): void {
    const all: Array<{stop?: () => void; disconnect: () => void} | null> = [
      nodes.beamOsc1,
      nodes.beamOsc2,
      nodes.burnNoise,
      nodes.burnCrackle,
      nodes.sizzleOsc,
      nodes.beamFilter,
      nodes.beamGain,
      nodes.burnFilter,
      nodes.burnGain,
      nodes.sizzleGain,
      nodes.spatialFilter,
      nodes.panner,
      nodes.wetGain,
      nodes.outGain,
    ];
    for (const n of all) {
      if (!n) continue;
      try {
        n.stop?.();
      } catch (err) {
        console.warn('[spaceAudio] Laser stop warning:', err);
      }
      try {
        n.disconnect();
      } catch (err) {
        console.warn('[spaceAudio] Laser disconnect warning:', err);
      }
    }
  }

  // =========================================================================
  // ROCKET LAUNCH & PROPULSION + METEOR LAUNCH & RUSH
  // =========================================================================

  public playRocketLaunch(variant: 'explorer' | 'small_destroyer' | 'nuclear'): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const sweep = ctx.createOscillator();
    sweep.type = 'triangle';
    sweep.frequency.setValueAtTime(variant === 'nuclear' ? 74 : 105, now);
    sweep.frequency.exponentialRampToValueAtTime(variant === 'nuclear' ? 190 : 280, now + 0.34);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1100, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    sweep.connect(lp);
    lp.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    sweep.start(now);
    sweep.stop(now + 0.52);
    this.cleanupOnEnded(sweep, [sweep, lp, g], 620);

    if (this.pinkNoiseBuffer) {
      const jet = ctx.createBufferSource();
      jet.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(1150, now + 0.25);
      bp.Q.setValueAtTime(1.1, now);

      const jg = ctx.createGain();
      jg.gain.setValueAtTime(0.0001, now);
      jg.gain.linearRampToValueAtTime(0.17, now + 0.03);
      jg.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      jet.connect(bp);
      bp.connect(jg);
      jg.connect(this.sfxDryBus);
      if (this.sfxReverbSend) jg.connect(this.sfxReverbSend);
      jet.start(now);
      jet.stop(now + 0.58);
      this.cleanupOnEnded(jet, [jet, bp, jg], 680);
    }
  }

  public updateRocketPropulsion(
    active: boolean,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    if (!active || this.simPaused) {
      if (this.rocketActive) this.stopRocketLoop();
      return;
    }
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;

    if (!this.rocketLoop) {
      this.rocketLoop = this.createPropulsionLoop(ctx, 560, 145, 0.1, 0.042);
      this.rocketActive = true;
    }
    const spatial = this.computeSpatial(worldPos, camera, 110, 0.14);
    const now = ctx.currentTime;
    this.setTargetSmooth(this.rocketLoop.panner.pan, spatial.pan, now, 0.06, false);
    this.setTargetSmooth(this.rocketLoop.outGain.gain, spatial.gain, now, 0.07, false);
    this.setTargetSmooth(
      this.rocketLoop.filter.frequency,
      Math.min(spatial.cutoff, 720),
      now,
      0.07,
      true,
    );
  }

  private stopRocketLoop(): void {
    this.rocketActive = false;
    if (this.rocketLoop) {
      const loop = this.rocketLoop;
      this.rocketLoop = null;
      this.fadeAndDisposeNoiseLoop(loop, 0.12);
    }
  }

  private stopRocketLoopImmediate(): void {
    this.rocketActive = false;
    if (this.rocketLoop) {
      const loop = this.rocketLoop;
      this.rocketLoop = null;
      this.disposeNoiseLoop(loop);
    }
  }

  public playMeteorLaunch(
    kind: 'stone' | 'iron' | 'ice' | 'comet',
    size: 'small' | 'medium' | 'large' | 'giant',
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const weight =
      size === 'giant' ? 1.35 : size === 'large' ? 1.15 : size === 'medium' ? 1.0 : 0.8;

    if (this.pinkNoiseBuffer) {
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(safeFreq(160 / Math.sqrt(weight)), now);
      bp.frequency.exponentialRampToValueAtTime(640, now + 0.32);
      bp.Q.setValueAtTime(1.25, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16 * weight, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

      whoosh.connect(bp);
      bp.connect(g);
      g.connect(this.sfxDryBus);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      whoosh.start(now);
      whoosh.stop(now + 0.62);
      this.cleanupOnEnded(whoosh, [whoosh, bp, g], 720);
    }

    if (kind === 'ice' || kind === 'comet') {
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(920, now);
      chime.frequency.exponentialRampToValueAtTime(540, now + 0.28);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.05, now + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      chime.connect(cg);
      cg.connect(this.sfxDryBus);
      chime.start(now);
      chime.stop(now + 0.36);
      this.cleanupOnEnded(chime, [chime, cg], 450);
    }
  }

  public updateMeteorRush(
    active: boolean,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    if (!active || this.simPaused) {
      if (this.meteorActive) this.stopMeteorLoop();
      return;
    }
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;

    if (!this.meteorLoop) {
      this.meteorLoop = this.createPropulsionLoop(ctx, 290, 62, 0.12, 0.055);
      this.meteorActive = true;
    }
    const spatial = this.computeSpatial(worldPos, camera, 130, 0.15);
    const now = ctx.currentTime;
    this.setTargetSmooth(this.meteorLoop.panner.pan, spatial.pan, now, 0.06, false);
    this.setTargetSmooth(this.meteorLoop.outGain.gain, spatial.gain, now, 0.08, false);
    this.setTargetSmooth(
      this.meteorLoop.filter.frequency,
      clamp(360 * spatial.gain + 110, 140, spatial.cutoff),
      now,
      0.08,
      true,
    );
  }

  private stopMeteorLoop(): void {
    this.meteorActive = false;
    if (this.meteorLoop) {
      const loop = this.meteorLoop;
      this.meteorLoop = null;
      this.fadeAndDisposeNoiseLoop(loop, 0.14);
    }
  }

  private stopMeteorLoopImmediate(): void {
    this.meteorActive = false;
    if (this.meteorLoop) {
      const loop = this.meteorLoop;
      this.meteorLoop = null;
      this.disposeNoiseLoop(loop);
    }
  }

  private createPropulsionLoop(
    ctx: AudioContext,
    filterHz: number,
    subHz: number,
    noiseLevel: number,
    subLevel: number,
  ): ContinuousNoiseLoop {
    const now = ctx.currentTime;
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(safeFreq(filterHz), now);
    filter.Q.setValueAtTime(1.1, now);

    const noise = ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer ?? this.buildPinkNoiseBuffer(ctx, 4.0);
    noise.loop = true;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(safeLinearGain(noiseLevel), now);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(safeFreq(subHz), now);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(safeLinearGain(subLevel), now);

    noise.connect(noiseGain);
    noiseGain.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(panner);
    filter.connect(panner);
    panner.connect(outGain);
    outGain.connect(this.sfxDryBus!);

    let wetGain: GainNode | null = null;
    if (this.sfxReverbSend) {
      wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.22, now);
      outGain.connect(wetGain);
      wetGain.connect(this.sfxReverbSend);
    }

    noise.start(now);
    subOsc.start(now);

    return {outGain, wetGain, panner, filter, noise, noiseGain, subOsc, subGain};
  }

  private fadeAndDisposeNoiseLoop(loop: ContinuousNoiseLoop, fadeSec: number): void {
    const ctx = this.ctx;
    if (!ctx) {
      this.disposeNoiseLoop(loop);
      return;
    }
    this.rampLinearSmooth(loop.outGain.gain, 0.0001, ctx.currentTime, fadeSec, false);
    const tid = window.setTimeout(() => {
      this.cleanupTimers.delete(tid);
      this.disposeNoiseLoop(loop);
    }, Math.round(fadeSec * 1000) + 45);
    this.cleanupTimers.add(tid);
  }

  private disposeNoiseLoop(loop: ContinuousNoiseLoop): void {
    const all: Array<{stop?: () => void; disconnect: () => void} | null> = [
      loop.noise,
      loop.subOsc,
      loop.noiseGain,
      loop.filter,
      loop.subGain,
      loop.panner,
      loop.wetGain,
      loop.outGain,
    ];
    for (const n of all) {
      if (!n) continue;
      try {
        n.stop?.();
      } catch (err) {
        console.warn('[spaceAudio] Propulsion stop warning:', err);
      }
      try {
        n.disconnect();
      } catch (err) {
        console.warn('[spaceAudio] Propulsion disconnect warning:', err);
      }
    }
  }

  // =========================================================================
  // ISOLATED BLACK HOLE AUDIO SYSTEM (GRAVITY PULL, HORIZON, ABSORPTION, MERGER)
  // =========================================================================

  public updateBlackHoleSuction(
    tidalIntensity: number,
    horizonProximity: number,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    const clampedTidal = clamp(tidalIntensity, 0, 1);
    const clampedHorizon = clamp(horizonProximity, 0, 1);

    if (clampedTidal < 0.03 || this.simPaused) {
      if (this.bhLoopActive || this.bhLoop) this.stopBlackHoleLoop();
      return;
    }

    const ctx = this.ensureContext(false);
    if (!ctx) return;

    try {
      const bhDest = this.ensureBlackHoleBus(ctx);
      if (!bhDest) return;

      if (!this.bhLoop) {
        const now = ctx.currentTime;
        const outGain = ctx.createGain();
        outGain.gain.setValueAtTime(0.0001, now);

        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(0, now);

        const subOsc1 = ctx.createOscillator();
        subOsc1.type = 'sine';
        subOsc1.frequency.setValueAtTime(48, now);

        const subOsc2 = ctx.createOscillator();
        subOsc2.type = 'triangle';
        subOsc2.frequency.setValueAtTime(72, now);

        const subGain = ctx.createGain();
        subGain.gain.setValueAtTime(0.14, now);

        const swirlNoise = ctx.createBufferSource();
        swirlNoise.buffer = this.pinkNoiseBuffer ?? this.buildPinkNoiseBuffer(ctx, 4.0);
        swirlNoise.loop = true;

        // Swirl filter frequencies always safely >= 60 Hz even at peak downward LFO swing
        const swirlFilter1 = ctx.createBiquadFilter();
        swirlFilter1.type = 'bandpass';
        swirlFilter1.frequency.setValueAtTime(190, now);
        swirlFilter1.Q.setValueAtTime(2.5, now);

        const swirlFilter2 = ctx.createBiquadFilter();
        swirlFilter2.type = 'bandpass';
        swirlFilter2.frequency.setValueAtTime(410, now);
        swirlFilter2.Q.setValueAtTime(3.0, now);

        const swirlGain = ctx.createGain();
        swirlGain.gain.setValueAtTime(0.14, now);

        const lfoOsc = ctx.createOscillator();
        lfoOsc.type = 'sine';
        lfoOsc.frequency.setValueAtTime(0.75, now);

        // Separate bounded LFO depth gains so cutoff never goes <= 0 Hz!
        const lfoGain1 = ctx.createGain();
        lfoGain1.gain.setValueAtTime(60, now);
        const lfoGain2 = ctx.createGain();
        lfoGain2.gain.setValueAtTime(120, now);

        lfoOsc.connect(lfoGain1);
        lfoOsc.connect(lfoGain2);
        lfoGain1.connect(swirlFilter1.frequency);
        lfoGain2.connect(swirlFilter2.frequency);

        subOsc1.connect(subGain);
        subOsc2.connect(subGain);
        subGain.connect(panner);

        swirlNoise.connect(swirlFilter1);
        swirlNoise.connect(swirlFilter2);
        swirlFilter1.connect(swirlGain);
        swirlFilter2.connect(swirlGain);
        swirlGain.connect(panner);

        panner.connect(outGain);
        outGain.connect(bhDest);

        subOsc1.start(now);
        subOsc2.start(now);
        swirlNoise.start(now);
        lfoOsc.start(now);

        this.bhLoop = {
          outGain,
          panner,
          subOsc1,
          subOsc2,
          subGain,
          swirlNoise,
          swirlFilter1,
          swirlFilter2,
          swirlGain,
          lfoOsc,
          lfoGain1,
          lfoGain2,
        };
        this.bhLoopActive = true;
      }

      const loop = this.bhLoop;
      const now = ctx.currentTime;
      const spatial = this.computeSpatial(worldPos, camera, 150, 0.22);
      const totalLevel = clamp(
        spatial.gain * (0.24 * clampedTidal + 0.62 * clampedHorizon),
        0.0001,
        0.72,
      );

      this.setTargetSmooth(loop.panner.pan, spatial.pan, now, 0.08, false);
      this.setTargetSmooth(loop.outGain.gain, totalLevel, now, 0.08, false);

      this.setTargetSmooth(loop.subOsc1.frequency, 48 - clampedHorizon * 12, now, 0.1, true);
      this.setTargetSmooth(loop.subOsc2.frequency, 74 - clampedHorizon * 18, now, 0.1, true);

      const center1 = safeFreq(190 + clampedHorizon * 210); // 190..400 Hz
      const center2 = safeFreq(400 + clampedHorizon * 420); // 400..820 Hz
      const depth1 = Math.min(center1 - 55, 50 + clampedHorizon * 85); // min cutoff >= 55 Hz
      const depth2 = Math.min(center2 - 110, 90 + clampedHorizon * 160); // min cutoff >= 110 Hz

      this.setTargetSmooth(loop.swirlFilter1.frequency, center1, now, 0.1, true);
      this.setTargetSmooth(loop.swirlFilter2.frequency, center2, now, 0.1, true);
      this.setTargetSmooth(loop.lfoOsc.frequency, 0.55 + clampedHorizon * 3.1, now, 0.1, true);
      loop.lfoGain1.gain.setTargetAtTime(Math.max(10, depth1), now, 0.1);
      loop.lfoGain2.gain.setTargetAtTime(Math.max(20, depth2), now, 0.1);
    } catch (err) {
      console.warn('[spaceAudio] Black Hole suction recovered:', err);
      this.resetBlackHoleBus();
    }
  }

  private stopBlackHoleLoop(): void {
    this.bhLoopActive = false;
    const loop = this.bhLoop;
    const ctx = this.ctx;
    if (!loop || !ctx) {
      this.bhLoop = null;
      return;
    }
    this.bhLoop = null;
    this.rampLinearSmooth(loop.outGain.gain, 0.0001, ctx.currentTime, 0.18, false);
    const tid = window.setTimeout(() => {
      this.cleanupTimers.delete(tid);
      this.disposeBlackHoleLoopNodes(loop);
    }, 220);
    this.cleanupTimers.add(tid);
  }

  private stopBlackHoleLoopImmediate(): void {
    this.bhLoopActive = false;
    const loop = this.bhLoop;
    this.bhLoop = null;
    if (loop) {
      this.disposeBlackHoleLoopNodes(loop);
    }
  }

  private disposeBlackHoleLoopNodes(loop: BlackHoleSuctionLoop): void {
    const nodes: Array<{stop?: () => void; disconnect: () => void}> = [
      loop.subOsc1,
      loop.subOsc2,
      loop.swirlNoise,
      loop.lfoOsc,
      loop.lfoGain1,
      loop.lfoGain2,
      loop.swirlFilter1,
      loop.swirlFilter2,
      loop.swirlGain,
      loop.subGain,
      loop.panner,
      loop.outGain,
    ];
    for (const n of nodes) {
      try {
        n.stop?.();
      } catch (err) {
        console.warn('[spaceAudio] BH loop stop warning:', err);
      }
      try {
        n.disconnect();
      } catch (err) {
        console.warn('[spaceAudio] BH loop disconnect warning:', err);
      }
    }
  }

  public playBlackHoleAbsorption(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    radius = 12,
  ): void {
    const nowMs = performance.now();
    if (nowMs - this.lastBhSwallowMs < 170 || this.activeBhOneShots >= 4) return;
    this.lastBhSwallowMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx) return;

    try {
      const spatial = this.computeSpatial(worldPos, camera, 640, 0.54, 2800);
      const out = this.createSpatialOut(spatial, 0, true);
      if (!out) return;

      const now = ctx.currentTime;
      const safeRad = Number.isFinite(radius) && radius > 0 ? radius : 12;
      const sizeBoost = clamp(Math.sqrt(safeRad / 12), 0.82, 1.32);
      this.trackBhOneShot(1.75);
      this.duckMusic(0.58, 460, 1.35);

      // Gravitational pinch transient + audible mid-bass impact harmonic
      const warp = ctx.createOscillator();
      warp.type = 'triangle';
      warp.frequency.setValueAtTime(240, now);
      warp.frequency.exponentialRampToValueAtTime(48, now + 0.36);
      const warpLp = ctx.createBiquadFilter();
      warpLp.type = 'lowpass';
      warpLp.frequency.setValueAtTime(980, now);
      warpLp.frequency.exponentialRampToValueAtTime(140, now + 0.38);
      const warpGain = ctx.createGain();
      warpGain.gain.setValueAtTime(0.0001, now);
      warpGain.gain.linearRampToValueAtTime(0.32 * sizeBoost, now + 0.035);
      warpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      warp.connect(warpLp);
      warpLp.connect(warpGain);
      warpGain.connect(out.input);
      warp.start(now);
      warp.stop(now + 0.5);
      this.cleanupOnEnded(warp, [warp, warpLp, warpGain], 580);

      // Deep horizon implosion boom + warm 2nd harmonic punch
      const boom = ctx.createOscillator();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(84, now + 0.045);
      boom.frequency.exponentialRampToValueAtTime(30, now + 1.35);
      const boomGain = ctx.createGain();
      boomGain.gain.setValueAtTime(0.0001, now + 0.045);
      boomGain.gain.linearRampToValueAtTime(0.56 * sizeBoost, now + 0.09);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.58);
      boom.connect(boomGain);
      boomGain.connect(out.input);
      boom.start(now + 0.045);
      boom.stop(now + 1.62);
      this.cleanupOnEnded(boom, [boom, boomGain, ...out.nodes], 1740);

      const punch = ctx.createOscillator();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(145, now + 0.045);
      punch.frequency.exponentialRampToValueAtTime(52, now + 0.72);
      const punchLp = ctx.createBiquadFilter();
      punchLp.type = 'lowpass';
      punchLp.frequency.setValueAtTime(520, now + 0.045);
      const punchGain = ctx.createGain();
      punchGain.gain.setValueAtTime(0.0001, now + 0.045);
      punchGain.gain.linearRampToValueAtTime(0.28 * sizeBoost, now + 0.08);
      punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
      punch.connect(punchLp);
      punchLp.connect(punchGain);
      punchGain.connect(out.input);
      punch.start(now + 0.045);
      punch.stop(now + 0.96);
      this.cleanupOnEnded(punch, [punch, punchLp, punchGain], 1060);

      if (this.pinkNoiseBuffer) {
        const tail = ctx.createBufferSource();
        tail.buffer = this.pinkNoiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(620, now + 0.04);
        bp.frequency.exponentialRampToValueAtTime(115, now + 1.45);
        bp.Q.setValueAtTime(1.35, now);
        const tg = ctx.createGain();
        tg.gain.setValueAtTime(0.0001, now + 0.04);
        tg.gain.linearRampToValueAtTime(0.34 * sizeBoost, now + 0.11);
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 1.62);
        tail.connect(bp);
        bp.connect(tg);
        tg.connect(out.input);
        tail.start(now + 0.04);
        tail.stop(now + 1.68);
        this.cleanupOnEnded(tail, [tail, bp, tg], 1780);
      }
    } catch (err) {
      console.warn('[spaceAudio] BH absorption audio recovered:', err);
      this.resetBlackHoleBus();
    }
  }

  public playBlackHoleMerger(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    radius = 28,
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;

    try {
      const spatial = this.computeSpatial(worldPos, camera, 1250, 0.78, 4800);
      const out = this.createSpatialOut(spatial, 0, true);
      if (!out) return;

      const now = ctx.currentTime;
      const safeRad = Number.isFinite(radius) && radius > 0 ? radius : 26;
      const scale = clamp(Math.sqrt(safeRad / 26), 0.92, 1.3);
      this.trackBhOneShot(3.6);
      this.duckMusic(0.32, 1100, 2.3);

      // STAGE 1: Accelerating "wub-wub-wub" chirp (strictly positive unipolar AM!)
      const chirp = ctx.createOscillator();
      chirp.type = 'triangle';
      chirp.frequency.setValueAtTime(64, now);
      chirp.frequency.exponentialRampToValueAtTime(220, now + 0.56);

      const baseChirpGain = 0.34 * scale;
      const wubMod = ctx.createOscillator();
      wubMod.type = 'sine';
      wubMod.frequency.setValueAtTime(4.8, now);
      wubMod.frequency.exponentialRampToValueAtTime(18, now + 0.54);

      const wubDepth = ctx.createGain();
      wubDepth.gain.setValueAtTime(baseChirpGain * 0.46, now);

      const chirpGain = ctx.createGain();
      chirpGain.gain.setValueAtTime(baseChirpGain, now);
      wubMod.connect(wubDepth);
      wubDepth.connect(chirpGain.gain);

      const chirpEnv = ctx.createGain();
      chirpEnv.gain.setValueAtTime(0.0001, now);
      chirpEnv.gain.linearRampToValueAtTime(0.42 * scale, now + 0.16);
      chirpEnv.gain.linearRampToValueAtTime(0.56 * scale, now + 0.54);
      chirpEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      chirp.connect(chirpGain);
      chirpGain.connect(chirpEnv);
      chirpEnv.connect(out.input);
      chirp.start(now);
      wubMod.start(now);
      chirp.stop(now + 0.67);
      wubMod.stop(now + 0.67);
      this.cleanupOnEnded(
        chirp,
        [chirp, wubMod, wubDepth, chirpGain, chirpEnv],
        800,
      );

      // STAGE 2: Massive "DUUUM" merger shockwave + warm upper harmonic body
      const hitT = now + 0.56;
      const subDuuum = ctx.createOscillator();
      subDuuum.type = 'sine';
      subDuuum.frequency.setValueAtTime(86, hitT);
      subDuuum.frequency.exponentialRampToValueAtTime(27, hitT + 2.2);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.0001, hitT);
      subGain.gain.linearRampToValueAtTime(0.62 * scale, hitT + 0.04);
      subGain.gain.exponentialRampToValueAtTime(0.0001, hitT + 2.75);

      subDuuum.connect(subGain);
      subGain.connect(out.input);
      subDuuum.start(hitT);
      subDuuum.stop(hitT + 2.8);
      this.cleanupOnEnded(subDuuum, [subDuuum, subGain, ...out.nodes], 3550);

      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(165, hitT);
      body.frequency.exponentialRampToValueAtTime(42, hitT + 1.35);
      const bodyLp = ctx.createBiquadFilter();
      bodyLp.type = 'lowpass';
      bodyLp.frequency.setValueAtTime(720, hitT);
      bodyLp.frequency.exponentialRampToValueAtTime(110, hitT + 1.45);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, hitT);
      bodyGain.gain.linearRampToValueAtTime(0.38 * scale, hitT + 0.025);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, hitT + 1.7);
      body.connect(bodyLp);
      bodyLp.connect(bodyGain);
      bodyGain.connect(out.input);
      body.start(hitT);
      body.stop(hitT + 1.75);
      this.cleanupOnEnded(body, [body, bodyLp, bodyGain], 2450);

      // STAGE 3: Gravitational-wave ringdown resonance + cosmic blast wash
      const ringTone = ctx.createOscillator();
      ringTone.type = 'sine';
      ringTone.frequency.setValueAtTime(174.61, hitT + 0.04);
      ringTone.frequency.exponentialRampToValueAtTime(110, hitT + 2.4);
      const ringGain = ctx.createGain();
      ringGain.gain.setValueAtTime(0.0001, hitT + 0.04);
      ringGain.gain.linearRampToValueAtTime(0.16 * scale, hitT + 0.14);
      ringGain.gain.exponentialRampToValueAtTime(0.0001, hitT + 2.55);
      ringTone.connect(ringGain);
      ringGain.connect(out.input);
      ringTone.start(hitT + 0.04);
      ringTone.stop(hitT + 2.6);
      this.cleanupOnEnded(ringTone, [ringTone, ringGain], 3250);

      if (this.pinkNoiseBuffer) {
        const gwWave = ctx.createBufferSource();
        gwWave.buffer = this.pinkNoiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(920, hitT);
        bp.frequency.exponentialRampToValueAtTime(115, hitT + 2.5);
        bp.Q.setValueAtTime(1.25, hitT);
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.0001, hitT);
        wg.gain.linearRampToValueAtTime(0.36 * scale, hitT + 0.06);
        wg.gain.exponentialRampToValueAtTime(0.0001, hitT + 2.7);
        gwWave.connect(bp);
        bp.connect(wg);
        wg.connect(out.input);
        gwWave.start(hitT);
        gwWave.stop(hitT + 2.75);
        this.cleanupOnEnded(gwWave, [gwWave, bp, wg], 3450);
      }
    } catch (err) {
      console.warn('[spaceAudio] BH merger audio recovered:', err);
      this.resetBlackHoleBus();
    }
  }

  // =========================================================================
  // COLLISIONS, DESTRUCTION & SUPERNOVA SOUND DESIGN
  // =========================================================================

  private getDestructionTier(scale: DestructionScale): 1 | 2 | 3 {
    if (scale === 'supernova' || scale === 'star_merger' || scale === 'large_planet') {
      return 3;
    }
    if (
      scale === 'small_planet' ||
      scale === 'planet_impact' ||
      scale === 'meteor_impact' ||
      scale === 'rocket_nuclear'
    ) {
      return 2;
    }
    return 1;
  }

  public playDestruction(
    scale: DestructionScale,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    intensity = 1.0,
  ): void {
    const nowMs = performance.now();
    const tier = this.getDestructionTier(scale);

    // Priority-tiered cooldowns: minor debris blasts NEVER drop major explosions/supernovas
    if (tier === 1) {
      if (nowMs - this.lastMinorExplosionMs < 65 || this.activeOneShots >= 9) return;
      this.lastMinorExplosionMs = nowMs;
    } else if (tier === 2) {
      if (nowMs - this.lastMediumExplosionMs < 85 || this.activeOneShots >= 13) return;
      this.lastMediumExplosionMs = nowMs;
    } else {
      if (nowMs - this.lastMajorExplosionMs < 110 || this.activeOneShots >= 16) return;
      this.lastMajorExplosionMs = nowMs;
    }

    const ctx = this.ensureContext(false);
    if (!ctx) return;

    // Importance-weighted spatial curve so planetary & stellar cataclysms remain powerful at any camera distance
    const refDist =
      scale === 'supernova' || scale === 'star_merger'
        ? 1350
        : scale === 'large_planet'
          ? 900
          : tier === 2
            ? 520
            : 180;
    const minGain =
      scale === 'supernova' || scale === 'star_merger'
        ? 0.82
        : scale === 'large_planet'
          ? 0.68
          : tier === 2
            ? 0.52
            : 0.24;
    const minCutoff =
      scale === 'supernova' || scale === 'star_merger'
        ? 5800
        : scale === 'large_planet'
          ? 4400
          : tier === 2
            ? 3200
            : 1200;

    const spatial = this.computeSpatial(worldPos, camera, refDist, minGain, minCutoff);
    const reverbMix =
      scale === 'supernova' || scale === 'star_merger'
        ? 0.78
        : scale === 'large_planet'
          ? 0.64
          : tier === 2
            ? 0.52
            : 0.3;

    const out = this.createSpatialOut(spatial, reverbMix, false);
    if (!out) return;

    const now = ctx.currentTime;
    const mult = clamp(intensity, 0.75, 1.35);

    if (scale === 'rocket_explorer') {
      this.trackOneShot(0.45);
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(520, now);
      chime.frequency.exponentialRampToValueAtTime(780, now + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      chime.connect(g);
      g.connect(out.input);
      chime.start(now);
      chime.stop(now + 0.36);
      this.cleanupOnEnded(chime, [chime, g, ...out.nodes], 450);
      return;
    }

    // A. SMALL ASTEROID / DESTROYER: Short, sharp impact + brief crisp fragmentation + tight sub punch
    if (scale === 'small_asteroid' || scale === 'rocket_destroyer') {
      this.trackOneShot(0.65);

      const snap = ctx.createOscillator();
      snap.type = 'triangle';
      snap.frequency.setValueAtTime(380, now);
      snap.frequency.exponentialRampToValueAtTime(86, now + 0.09);
      const snapG = ctx.createGain();
      snapG.gain.setValueAtTime(0.0001, now);
      snapG.gain.linearRampToValueAtTime(0.28 * mult, now + 0.006);
      snapG.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      snap.connect(snapG);
      snapG.connect(out.input);
      snap.start(now);
      snap.stop(now + 0.16);
      this.cleanupOnEnded(snap, [snap, snapG], 240);

      const punch = ctx.createOscillator();
      punch.type = 'sine';
      punch.frequency.setValueAtTime(145, now);
      punch.frequency.exponentialRampToValueAtTime(46, now + 0.24);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.0001, now);
      pg.gain.linearRampToValueAtTime(0.36 * mult, now + 0.01);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      punch.connect(pg);
      pg.connect(out.input);
      punch.start(now);
      punch.stop(now + 0.38);
      this.cleanupOnEnded(
        punch,
        [punch, pg, ...(this.crackleNoiseBuffer ? [] : out.nodes)],
        480,
      );

      if (this.crackleNoiseBuffer) {
        const crunch = ctx.createBufferSource();
        crunch.buffer = this.crackleNoiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2150, now);
        bp.frequency.exponentialRampToValueAtTime(520, now + 0.42);
        bp.Q.setValueAtTime(0.9, now);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(0.34 * mult, now + 0.012);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
        crunch.connect(bp);
        bp.connect(cg);
        cg.connect(out.input);
        crunch.start(now);
        crunch.stop(now + 0.54);
        this.cleanupOnEnded(crunch, [crunch, bp, cg, ...out.nodes], 640);
      }
      return;
    }

    // B1. SMALL PLANET / PLANET IMPACT / METEOR IMPACT / NUCLEAR ROCKET
    if (scale === 'small_planet' || scale === 'meteor_impact' || scale === 'planet_impact' || scale === 'rocket_nuclear') {
      this.trackOneShot(1.55);
      this.duckMusic(scale === 'rocket_nuclear' ? 0.48 : 0.52, 480, 1.4);

      // Sharp initial impact crack
      const transient = ctx.createOscillator();
      transient.type = 'triangle';
      transient.frequency.setValueAtTime(320, now);
      transient.frequency.exponentialRampToValueAtTime(68, now + 0.14);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, now);
      tg.gain.linearRampToValueAtTime(0.38 * mult, now + 0.008);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      transient.connect(tg);
      tg.connect(out.input);
      transient.start(now);
      transient.stop(now + 0.25);
      this.cleanupOnEnded(transient, [transient, tg], 340);

      // Deep sub boom + warm mid-bass punch
      const boom = ctx.createOscillator();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(102, now);
      boom.frequency.exponentialRampToValueAtTime(30, now + 0.95);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.linearRampToValueAtTime(0.56 * mult, now + 0.018);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      boom.connect(bg);
      bg.connect(out.input);
      boom.start(now);
      boom.stop(now + 1.3);
      this.cleanupOnEnded(
        boom,
        [boom, bg, ...(this.pinkNoiseBuffer || this.crackleNoiseBuffer ? [] : out.nodes)],
        1420,
      );

      if (this.pinkNoiseBuffer) {
        const blast = ctx.createBufferSource();
        blast.buffer = this.pinkNoiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2800, now);
        lp.frequency.exponentialRampToValueAtTime(190, now + 1.2);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.46 * mult, now + 0.02);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.38);
        blast.connect(lp);
        lp.connect(ng);
        ng.connect(out.input);
        blast.start(now);
        blast.stop(now + 1.44);
        this.cleanupOnEnded(
          blast,
          [blast, lp, ng, ...(this.crackleNoiseBuffer ? [] : out.nodes)],
          1550,
        );
      }

      if (this.crackleNoiseBuffer) {
        const debris = ctx.createBufferSource();
        debris.buffer = this.crackleNoiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2900, now + 0.03);
        bp.frequency.exponentialRampToValueAtTime(420, now + 0.95);
        bp.Q.setValueAtTime(0.85, now);
        const dg = ctx.createGain();
        dg.gain.setValueAtTime(0.0001, now + 0.03);
        dg.gain.linearRampToValueAtTime(0.32 * mult, now + 0.055);
        dg.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
        debris.connect(bp);
        bp.connect(dg);
        dg.connect(out.input);
        debris.start(now + 0.03);
        debris.stop(now + 1.1);
        this.cleanupOnEnded(debris, [debris, bp, dg, ...out.nodes], 1220);
      }
      return;
    }

    // B2. LARGE PLANET DESTRUCTION: Deep cinematic impact + mid roar + HF debris + rich tail
    if (scale === 'large_planet') {
      this.trackOneShot(2.3);
      this.duckMusic(0.36, 780, 1.85);

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(94, now);
      sub.frequency.exponentialRampToValueAtTime(26, now + 1.65);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, now);
      sg.gain.linearRampToValueAtTime(0.64 * mult, now + 0.022);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 2.05);
      sub.connect(sg);
      sg.connect(out.input);
      sub.start(now);
      sub.stop(now + 2.1);
      this.cleanupOnEnded(
        sub,
        [sub, sg, ...(this.whiteNoiseBuffer || this.crackleNoiseBuffer ? [] : out.nodes)],
        2240,
      );

      const crunchOsc = ctx.createOscillator();
      crunchOsc.type = 'triangle';
      crunchOsc.frequency.setValueAtTime(195, now);
      crunchOsc.frequency.exponentialRampToValueAtTime(44, now + 0.78);
      const clp = ctx.createBiquadFilter();
      clp.type = 'lowpass';
      clp.frequency.setValueAtTime(980, now);
      clp.frequency.exponentialRampToValueAtTime(135, now + 0.85);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.4 * mult, now + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      crunchOsc.connect(clp);
      clp.connect(cg);
      cg.connect(out.input);
      crunchOsc.start(now);
      crunchOsc.stop(now + 1.1);
      this.cleanupOnEnded(crunchOsc, [crunchOsc, clp, cg], 1200);

      if (this.whiteNoiseBuffer) {
        const roar = ctx.createBufferSource();
        roar.buffer = this.whiteNoiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(3800, now);
        lp.frequency.exponentialRampToValueAtTime(150, now + 1.9);
        const rg = ctx.createGain();
        rg.gain.setValueAtTime(0.0001, now);
        rg.gain.linearRampToValueAtTime(0.46 * mult, now + 0.024);
        rg.gain.exponentialRampToValueAtTime(0.0001, now + 2.15);
        roar.connect(lp);
        lp.connect(rg);
        rg.connect(out.input);
        roar.start(now);
        roar.stop(now + 2.2);
        this.cleanupOnEnded(
          roar,
          [roar, lp, rg, ...(this.crackleNoiseBuffer ? [] : out.nodes)],
          2320,
        );
      }

      if (this.crackleNoiseBuffer) {
        const ejecta = ctx.createBufferSource();
        ejecta.buffer = this.crackleNoiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3300, now + 0.04);
        bp.frequency.exponentialRampToValueAtTime(380, now + 1.5);
        bp.Q.setValueAtTime(0.85, now);
        const eg = ctx.createGain();
        eg.gain.setValueAtTime(0.0001, now + 0.04);
        eg.gain.linearRampToValueAtTime(0.32 * mult, now + 0.075);
        eg.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
        ejecta.connect(bp);
        bp.connect(eg);
        eg.connect(out.input);
        ejecta.start(now + 0.04);
        ejecta.stop(now + 1.7);
        this.cleanupOnEnded(ejecta, [ejecta, bp, eg, ...out.nodes], 1840);
      }
      return;
    }

    // C. SUPERNOVA & STAR MERGER: Cataclysmic energy release + expanding plasma + resonant cosmic tail
    this.trackOneShot(3.5);
    this.duckMusic(0.28, 1250, 2.5);

    // Stage 1: Core collapse pre-flash flare into shockwave
    const flare = ctx.createOscillator();
    flare.type = 'triangle';
    flare.frequency.setValueAtTime(115, now);
    flare.frequency.exponentialRampToValueAtTime(620, now + 0.13);
    flare.frequency.exponentialRampToValueAtTime(38, now + 1.75);
    const fLp = ctx.createBiquadFilter();
    fLp.type = 'lowpass';
    fLp.frequency.setValueAtTime(2400, now);
    fLp.frequency.exponentialRampToValueAtTime(160, now + 2.1);
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.0001, now);
    fg.gain.linearRampToValueAtTime(0.42 * mult, now + 0.135);
    fg.gain.exponentialRampToValueAtTime(0.0001, now + 2.45);
    flare.connect(fLp);
    fLp.connect(fg);
    fg.connect(out.input);
    flare.start(now);
    flare.stop(now + 2.5);
    this.cleanupOnEnded(flare, [flare, fLp, fg], 2620);

    // Stage 2: Deep mega-sub impact + upper octave harmonic punch
    const blastT = now + 0.12;
    const megaSub = ctx.createOscillator();
    megaSub.type = 'sine';
    megaSub.frequency.setValueAtTime(92, blastT);
    megaSub.frequency.exponentialRampToValueAtTime(24, blastT + 2.55);
    const msg = ctx.createGain();
    msg.gain.setValueAtTime(0.0001, blastT);
    msg.gain.linearRampToValueAtTime(0.68 * mult, blastT + 0.04);
    msg.gain.exponentialRampToValueAtTime(0.0001, blastT + 3.05);
    megaSub.connect(msg);
    msg.connect(out.input);
    megaSub.start(blastT);
    megaSub.stop(blastT + 3.1);
    this.cleanupOnEnded(
      megaSub,
      [megaSub, msg, ...(this.whiteNoiseBuffer || this.pinkNoiseBuffer ? [] : out.nodes)],
      3320,
    );

    const megaBody = ctx.createOscillator();
    megaBody.type = 'triangle';
    megaBody.frequency.setValueAtTime(175, blastT);
    megaBody.frequency.exponentialRampToValueAtTime(44, blastT + 1.4);
    const mblp = ctx.createBiquadFilter();
    mblp.type = 'lowpass';
    mblp.frequency.setValueAtTime(860, blastT);
    mblp.frequency.exponentialRampToValueAtTime(110, blastT + 1.5);
    const mbg = ctx.createGain();
    mbg.gain.setValueAtTime(0.0001, blastT);
    mbg.gain.linearRampToValueAtTime(0.36 * mult, blastT + 0.03);
    mbg.gain.exponentialRampToValueAtTime(0.0001, blastT + 1.75);
    megaBody.connect(mblp);
    mblp.connect(mbg);
    mbg.connect(out.input);
    megaBody.start(blastT);
    megaBody.stop(blastT + 1.8);
    this.cleanupOnEnded(megaBody, [megaBody, mblp, mbg], 2020);

    // Stage 3: Resonant stellar ringdown overtones
    [220.0, 329.63].forEach((hz, idx) => {
      const ring = ctx.createOscillator();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(hz, blastT + 0.06);
      ring.frequency.exponentialRampToValueAtTime(hz * 0.72, blastT + 2.8);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.0001, blastT + 0.06);
      rg.gain.linearRampToValueAtTime((idx === 0 ? 0.14 : 0.09) * mult, blastT + 0.18);
      rg.gain.exponentialRampToValueAtTime(0.0001, blastT + 2.95);
      ring.connect(rg);
      rg.connect(out.input);
      ring.start(blastT + 0.06);
      ring.stop(blastT + 3.0);
      this.cleanupOnEnded(ring, [ring, rg], 3220);
    });

    if (this.whiteNoiseBuffer) {
      const shock = ctx.createBufferSource();
      shock.buffer = this.whiteNoiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(5200, blastT);
      lp.frequency.exponentialRampToValueAtTime(140, blastT + 2.75);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, blastT);
      sg.gain.linearRampToValueAtTime(0.48 * mult, blastT + 0.035);
      sg.gain.exponentialRampToValueAtTime(0.0001, blastT + 3.05);
      shock.connect(lp);
      lp.connect(sg);
      sg.connect(out.input);
      shock.start(blastT);
      shock.stop(blastT + 3.1);
      this.cleanupOnEnded(
        shock,
        [shock, lp, sg, ...(this.pinkNoiseBuffer ? [] : out.nodes)],
        3340,
      );
    }

    if (this.pinkNoiseBuffer) {
      const plasma = ctx.createBufferSource();
      plasma.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650, blastT + 0.12);
      bp.frequency.exponentialRampToValueAtTime(175, blastT + 2.9);
      bp.Q.setValueAtTime(1.65, blastT);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.0001, blastT + 0.12);
      pg.gain.linearRampToValueAtTime(0.28 * mult, blastT + 0.35);
      pg.gain.exponentialRampToValueAtTime(0.0001, blastT + 3.15);
      plasma.connect(bp);
      bp.connect(pg);
      pg.connect(out.input);
      plasma.start(blastT + 0.12);
      plasma.stop(blastT + 3.2);
      this.cleanupOnEnded(plasma, [plasma, bp, pg, ...out.nodes], 3450);
    }
  }

  public playCollisionImpact(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    intensity = 1.0,
  ): void {
    const nowMs = performance.now();
    if (nowMs - this.lastImpactSfxMs < 90) return;
    this.lastImpactSfxMs = nowMs;
    this.playDestruction(
      intensity > 1.55
        ? 'large_planet'
        : intensity > 0.9
          ? 'planet_impact'
          : 'small_asteroid',
      worldPos,
      camera,
      intensity,
    );
  }

  private trackOneShot(durationSec: number): void {
    this.activeOneShots += 1;
    const tid = window.setTimeout(() => {
      this.cleanupTimers.delete(tid);
      this.activeOneShots = Math.max(0, this.activeOneShots - 1);
    }, Math.round(durationSec * 1000) + 80);
    this.cleanupTimers.add(tid);
  }

  private trackBhOneShot(durationSec: number): void {
    this.activeBhOneShots += 1;
    const tid = window.setTimeout(() => {
      this.cleanupTimers.delete(tid);
      this.activeBhOneShots = Math.max(0, this.activeBhOneShots - 1);
    }, Math.round(durationSec * 1000) + 80);
    this.cleanupTimers.add(tid);
  }
}

export const spaceAudio = new SpaceAudioEngine();
