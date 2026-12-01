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
  musicVolume: number; // 0..100
  sfxVolume: number; // 0..100
  muted: boolean;
}

export interface WorldPoint {
  x: number;
  y: number;
  z: number;
}

const STORAGE_KEY = 'space_simulator_audio_v1';
const DEFAULT_SETTINGS: SpaceAudioSettings = {
  musicVolume: 45,
  sfxVolume: 65,
  muted: false,
};

const MASTER_CEILING = 0.72;
const MUSIC_HEADROOM = 0.5;
const SFX_HEADROOM = 0.88;
const MAX_CONCURRENT_SFX = 8;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function safeFreq(val: number, fallback = 220): number {
  const v = Number.isFinite(val) ? val : fallback;
  return Math.max(24, Math.min(16000, v));
}

function safeGain(val: number, fallback = 0.0001): number {
  const v = Number.isFinite(val) ? val : fallback;
  return Math.max(0.0001, Math.min(1.0, v));
}

function safeLinear(val: number, fallback = 0): number {
  const v = Number.isFinite(val) ? val : fallback;
  return Math.max(0, Math.min(1.0, v));
}

function safePan(val: number, fallback = 0): number {
  const v = Number.isFinite(val) ? val : fallback;
  return Math.max(-0.85, Math.min(0.85, v));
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
  } catch {
    return {...DEFAULT_SETTINGS};
  }
}

function savePersistedSettings(settings: SpaceAudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage write errors
  }
}

interface PadVoice {
  triOsc: OscillatorNode;
  sawOsc: OscillatorNode;
  subOsc: OscillatorNode;
  triGain: GainNode;
  sawGain: GainNode;
  subGain: GainNode;
  panner: StereoPannerNode;
}

interface ActiveMusicRig {
  mode: SpaceAudioMode;
  layerGain: GainNode;
  filter: BiquadFilterNode;
  voices: PadVoice[];
  barIdx: number;
  stepIdx: number;
  nextStepTime: number;
  schedulerId: number | null;
  disposed: boolean;
}

interface LaserSynthNodes {
  outGain: GainNode;
  panner: StereoPannerNode;
  filter: BiquadFilterNode;
  carrier1: OscillatorNode;
  carrier2: OscillatorNode;
  subOsc: OscillatorNode;
  arcModOsc: OscillatorNode;
  arcModGain: GainNode;
  arcGain: GainNode;
  lastUpdateMs: number;
  lastHitting: boolean;
  lastColor: 'blue' | 'red';
}

interface CleanHumLoop {
  outGain: GainNode;
  panner: StereoPannerNode;
  filter: BiquadFilterNode;
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  lastUpdateMs: number;
}

interface BlackHoleGravityHum {
  outGain: GainNode;
  panner: StereoPannerNode;
  filter: BiquadFilterNode;
  subOsc: OscillatorNode;
  fifthOsc: OscillatorNode;
  shimmerOsc: OscillatorNode;
  swellLfo: OscillatorNode;
  swellDepth: GainNode;
  swellGain: GainNode;
  lastUpdateMs: number;
}

interface TrackedNode {
  stop?: () => void;
  disconnect: () => void;
  onended?: ((ev: Event) => unknown) | null;
}

class SpaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;

  // Music graph
  private musicBus: GainNode | null = null;
  private musicSubFilter: BiquadFilterNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicPauseGain: GainNode | null = null;
  private musicSpaceSend: GainNode | null = null;

  // SFX graph
  private sfxBus: GainNode | null = null;
  private sfxLimiter: DynamicsCompressorNode | null = null;
  private sfxSpaceSend: GainNode | null = null;

  // Lightweight shared stereo space delay network (zero FFT convolver overhead)
  private spaceEchoNodes: AudioNode[] = [];

  // Pre-smoothed velvet noise buffer (strictly bandlimited, zero crackle/hiss)
  private velvetAirBuffer: AudioBuffer | null = null;

  private settings: SpaceAudioSettings = loadPersistedSettings();
  private listeners = new Set<() => void>();

  private activeMode: SpaceAudioMode = 'select';
  private simPaused = false;
  private musicStarted = false;
  private musicRig: ActiveMusicRig | null = null;
  private retiringRigs = new Set<ActiveMusicRig>();

  // Continuous loop states
  private laserNodes: LaserSynthNodes | null = null;
  private laserLastUpdateMs = 0;
  private laserWatchdogId: number | null = null;
  private rocketLoop: CleanHumLoop | null = null;
  private meteorLoop: CleanHumLoop | null = null;
  private bhLoop: BlackHoleGravityHum | null = null;

  // Rate limits & cleanup
  private activeSfxCount = 0;
  private lastMenuMs = 0;
  private lastHoverMs = 0;
  private lastSliderMs = 0;
  private lastZoomMs = 0;
  private lastRewindMs = 0;
  private lastImpactMs = 0;
  private lastExplosionMs = 0;
  private lastBhSwallowMs = 0;

  private musicDuckTimer: number | null = null;
  private pendingShutdownTimer: number | null = null;
  private activeTimers = new Set<number>();
  private activeSources = new Set<TrackedNode>();
  private cleanupCallbacks = new Set<() => void>();
  private pageHidden = false;
  private lifecycleAttached = false;

  private readonly handlePageExit = (): void => {
    this.shutdown();
  };

  private readonly handleVisibility = (): void => {
    if (typeof document === 'undefined') return;
    this.pageHidden = Boolean(document.hidden);
    if (this.pageHidden) {
      this.stopLaserImmediate();
      this.stopHumLoopImmediate('rocket');
      this.stopHumLoopImmediate('meteor');
      this.stopBlackHoleLoopImmediate();
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx && this.musicStarted && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  };

  private attachLifecycleListeners(): void {
    if (this.lifecycleAttached || typeof window === 'undefined') return;
    this.lifecycleAttached = true;
    window.addEventListener?.('pagehide', this.handlePageExit);
    window.addEventListener?.('beforeunload', this.handlePageExit);
    if (typeof document !== 'undefined') {
      this.pageHidden = Boolean(document.hidden);
      document.addEventListener?.('visibilitychange', this.handleVisibility);
    }
  }

  public getSettings(): SpaceAudioSettings {
    return this.settings;
  }

  public getDebugStats() {
    return {
      hasContext: Boolean(this.ctx),
      contextState: this.ctx?.state ?? 'uninitialized',
      activeMode: this.activeMode,
      musicStarted: this.musicStarted,
      activeMusicLayers: this.musicRig ? [this.musicRig.mode] : [],
      laserActive: Boolean(this.laserNodes),
      rocketActive: Boolean(this.rocketLoop),
      meteorActive: Boolean(this.meteorLoop),
      bhLoopActive: Boolean(this.bhLoop),
      activeOneShots: this.activeSfxCount,
      activeBhOneShots: 0,
      bhErrorsRecovered: 0,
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

  public cancelPendingShutdown(): void {
    if (this.pendingShutdownTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.pendingShutdownTimer);
      this.pendingShutdownTimer = null;
    }
  }

  public scheduleShutdown(delayMs = 90): void {
    if (typeof window === 'undefined') {
      this.shutdown();
      return;
    }
    this.cancelPendingShutdown();
    this.pendingShutdownTimer = window.setTimeout(() => {
      this.pendingShutdownTimer = null;
      this.shutdown();
    }, delayMs);
  }

  public unlockOnGesture(): void {
    this.cancelPendingShutdown();
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (!this.musicStarted) {
      this.startMusicSystem();
    }
  }

  private ensureContext(startMusicIfNeeded = false): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (this.ctx && this.ctx.state === 'closed') {
      this.resetGraphRefs();
    }

    if (!this.ctx) {
      this.attachLifecycleListeners();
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
        const now = ctx.currentTime;

        // Master output limiter (prevents digital clipping under any overlap)
        const masterLimiter = ctx.createDynamicsCompressor();
        masterLimiter.threshold.setValueAtTime(-5.0, now);
        masterLimiter.knee.setValueAtTime(12, now);
        masterLimiter.ratio.setValueAtTime(4, now);
        masterLimiter.attack.setValueAtTime(0.008, now);
        masterLimiter.release.setValueAtTime(0.22, now);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(
          this.settings.muted ? 0 : MASTER_CEILING,
          now,
        );
        masterGain.connect(masterLimiter);
        masterLimiter.connect(ctx.destination);
        this.masterGain = masterGain;
        this.masterLimiter = masterLimiter;

        // Music bus chain
        const musicPauseGain = ctx.createGain();
        musicPauseGain.gain.setValueAtTime(this.simPaused ? 0.34 : 1.0, now);
        musicPauseGain.connect(masterGain);
        this.musicPauseGain = musicPauseGain;

        const musicDuckGain = ctx.createGain();
        musicDuckGain.gain.setValueAtTime(1.0, now);
        musicDuckGain.connect(musicPauseGain);
        this.musicDuckGain = musicDuckGain;

        const musicSubFilter = ctx.createBiquadFilter();
        musicSubFilter.type = 'highpass';
        musicSubFilter.frequency.setValueAtTime(34, now);
        musicSubFilter.Q.setValueAtTime(0.7, now);
        musicSubFilter.connect(musicDuckGain);
        this.musicSubFilter = musicSubFilter;

        const musicBus = ctx.createGain();
        musicBus.gain.setValueAtTime(
          (this.settings.musicVolume / 100) * MUSIC_HEADROOM,
          now,
        );
        musicBus.connect(musicSubFilter);
        this.musicBus = musicBus;

        // SFX bus chain
        const sfxLimiter = ctx.createDynamicsCompressor();
        sfxLimiter.threshold.setValueAtTime(-4.5, now);
        sfxLimiter.knee.setValueAtTime(10, now);
        sfxLimiter.ratio.setValueAtTime(5, now);
        sfxLimiter.attack.setValueAtTime(0.005, now);
        sfxLimiter.release.setValueAtTime(0.18, now);
        sfxLimiter.connect(masterGain);
        this.sfxLimiter = sfxLimiter;

        const sfxBus = ctx.createGain();
        sfxBus.gain.setValueAtTime(
          (this.settings.sfxVolume / 100) * SFX_HEADROOM,
          now,
        );
        sfxBus.connect(sfxLimiter);
        this.sfxBus = sfxBus;

        // Lightweight stereo cosmic space echo for music & SFX (replaces heavy ConvolverNode)
        this.musicSpaceSend = this.buildStereoSpaceEcho(ctx, musicBus, 0.24, 0.36, 0.28, 0.42);
        this.sfxSpaceSend = this.buildStereoSpaceEcho(ctx, sfxBus, 0.17, 0.27, 0.22, 0.28);

        // Prebuild single ultra-velvet low-passed air buffer
        this.velvetAirBuffer = this.buildVelvetAirBuffer(ctx, 3.0);
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      void this.ctx.resume().catch(() => {});
    }

    if (startMusicIfNeeded && !this.musicStarted) {
      this.startMusicSystem();
    }

    return this.ctx;
  }

  private buildStereoSpaceEcho(
    ctx: AudioContext,
    dest: AudioNode,
    delayLSec: number,
    delayRSec: number,
    feedbackAmount: number,
    wetLevel: number,
  ): GainNode {
    const now = ctx.currentTime;
    const send = ctx.createGain();
    send.gain.setValueAtTime(1.0, now);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(140, now);
    hp.Q.setValueAtTime(0.6, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2100, now);
    lp.Q.setValueAtTime(0.6, now);

    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.setValueAtTime(delayLSec, now);
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.setValueAtTime(delayRSec, now);

    const fbLtoR = ctx.createGain();
    fbLtoR.gain.setValueAtTime(clamp(feedbackAmount, 0, 0.34), now);
    const fbRtoL = ctx.createGain();
    fbRtoL.gain.setValueAtTime(clamp(feedbackAmount, 0, 0.34), now);

    const panL = ctx.createStereoPanner();
    panL.pan.setValueAtTime(-0.62, now);
    const panR = ctx.createStereoPanner();
    panR.pan.setValueAtTime(0.62, now);

    const wetOut = ctx.createGain();
    wetOut.gain.setValueAtTime(wetLevel, now);

    send.connect(hp);
    hp.connect(lp);
    lp.connect(delayL);
    lp.connect(delayR);

    delayL.connect(fbLtoR);
    fbLtoR.connect(delayR);
    delayR.connect(fbRtoL);
    fbRtoL.connect(delayL);

    delayL.connect(panL);
    delayR.connect(panR);
    panL.connect(wetOut);
    panR.connect(wetOut);
    wetOut.connect(dest);

    this.spaceEchoNodes.push(send, hp, lp, delayL, delayR, fbLtoR, fbRtoL, panL, panR, wetOut);
    return send;
  }

  /**
   * Generates a 4-pole heavily lowpass-smoothed pink air buffer with zero HF fizz or click.
   */
  private buildVelvetAirBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.max(2048, Math.floor(ctx.sampleRate * seconds));
    const fade = Math.min(4096, Math.floor(len / 8));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let lp1 = 0;
      let lp2 = 0;
      let lp3 = 0;

      const step = () => {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.04;
        b1 = 0.985 * b1 + w * 0.08;
        b2 = 0.94 * b2 + w * 0.16;
        const raw = (b0 + b1 + b2) * 0.18;
        lp1 = lp1 * 0.78 + raw * 0.22;
        lp2 = lp2 * 0.78 + lp1 * 0.22;
        lp3 = lp3 * 0.75 + lp2 * 0.25;
        return clamp(lp3 * 1.4, -0.45, 0.45);
      };

      for (let i = 0; i < len; i++) {
        data[i] = step();
      }
      for (let i = 0; i < fade; i++) {
        const cont = step();
        const theta = ((i / fade) * Math.PI) / 2;
        data[i] = clamp(cont * Math.cos(theta) + data[i] * Math.sin(theta), -0.45, 0.45);
      }
    }
    return buf;
  }

  private smoothParam(
    param: AudioParam,
    target: number,
    now: number,
    durationSec = 0.08,
    isFreq = false,
  ): void {
    const val = isFreq ? safeFreq(target) : safeLinear(target);
    const dur = Math.max(0.015, durationSec);
    try {
      const cancelAndHold = (
        param as unknown as {cancelAndHoldAtTime?: (t: number) => AudioParam}
      ).cancelAndHoldAtTime;
      if (typeof cancelAndHold === 'function') {
        cancelAndHold.call(param, now);
      } else {
        param.cancelScheduledValues(now);
        param.setValueAtTime(isFreq ? safeFreq(param.value) : safeLinear(param.value), now);
      }
      param.linearRampToValueAtTime(val, now + dur);
    } catch {
      // Fallback safely
    }
  }

  private setTargetSmooth(
    param: AudioParam,
    target: number,
    now: number,
    tc = 0.06,
    isFreq = false,
  ): void {
    try {
      param.setTargetAtTime(
        isFreq ? safeFreq(target) : safeLinear(target),
        now,
        Math.max(0.012, tc),
      );
    } catch {
      // Ignore
    }
  }

  private applyBusGains(fadeSec = 0.07): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.masterGain) {
      this.smoothParam(
        this.masterGain.gain,
        this.settings.muted ? 0 : MASTER_CEILING,
        now,
        fadeSec,
      );
    }
    if (this.musicBus) {
      this.smoothParam(
        this.musicBus.gain,
        (this.settings.musicVolume / 100) * MUSIC_HEADROOM,
        now,
        fadeSec,
      );
    }
    if (this.sfxBus) {
      this.smoothParam(
        this.sfxBus.gain,
        (this.settings.sfxVolume / 100) * SFX_HEADROOM,
        now,
        fadeSec,
      );
    }
  }

  private isSfxSilent(): boolean {
    return this.settings.muted || this.settings.sfxVolume <= 0;
  }

  private trackNodeCleanup(
    primary: TrackedNode | null,
    nodes: Array<AudioNode | null | undefined>,
    fallbackMs: number,
    onDone?: () => void,
  ): void {
    const tracked: TrackedNode[] = [];
    if (primary) {
      this.activeSources.add(primary);
      tracked.push(primary);
    }
    for (const n of nodes) {
      if (n && typeof (n as unknown as TrackedNode).stop === 'function') {
        const s = n as unknown as TrackedNode;
        this.activeSources.add(s);
        tracked.push(s);
      }
    }

    let done = false;
    let tid = 0;

    const cleanup = () => {
      if (done) return;
      done = true;
      if (tid) {
        window.clearTimeout(tid);
        this.activeTimers.delete(tid);
      }
      this.cleanupCallbacks.delete(cleanup);
      for (const s of tracked) {
        this.activeSources.delete(s);
      }
      for (const n of nodes) {
        if (!n) continue;
        try {
          n.disconnect();
        } catch {
          // Ignore already disconnected
        }
      }
      onDone?.();
    };

    this.cleanupCallbacks.add(cleanup);
    tid = window.setTimeout(cleanup, Math.max(120, Math.round(fallbackMs)));
    this.activeTimers.add(tid);

    if (primary) {
      primary.onended = () => cleanup();
    }
  }

  // =========================================================================
  // LIFECYCLE & MODE MANAGEMENT
  // =========================================================================

  public initAndEnter(): void {
    this.cancelPendingShutdown();
    this.activeMode = 'select';
    this.simPaused = false;
    const wasStarted = this.musicStarted;
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    this.applyBusGains(0.05);
    this.playEnter();
    if (wasStarted) {
      this.switchMusicMode('select', 1.2);
    }
  }

  public setMode(mode: SpaceAudioMode): void {
    this.cancelPendingShutdown();
    this.activeMode = mode;
    if (mode !== 'solar') {
      this.stopLaser();
      this.stopHumLoop('rocket');
      this.stopHumLoop('meteor');
      this.stopBlackHoleLoop();
      this.setPaused(false);
    }
    if (!this.ctx) return;
    if (!this.musicStarted) {
      this.startMusicSystem();
    } else {
      this.switchMusicMode(mode, 1.2);
    }
  }

  public setPaused(paused: boolean): void {
    if (this.simPaused === paused) return;
    this.simPaused = paused;
    if (paused) {
      this.stopLaser();
      this.stopHumLoop('rocket');
      this.stopHumLoop('meteor');
      this.stopBlackHoleLoop();
    }
    if (this.ctx && this.musicPauseGain) {
      this.smoothParam(
        this.musicPauseGain.gain,
        paused ? 0.34 : 1.0,
        this.ctx.currentTime,
        0.38,
      );
    }
  }

  private resetGraphRefs(): void {
    this.ctx = null;
    this.masterGain = null;
    this.masterLimiter = null;
    this.musicBus = null;
    this.musicSubFilter = null;
    this.musicDuckGain = null;
    this.musicPauseGain = null;
    this.musicSpaceSend = null;
    this.sfxBus = null;
    this.sfxLimiter = null;
    this.sfxSpaceSend = null;
    this.spaceEchoNodes = [];
    this.velvetAirBuffer = null;
    this.musicRig = null;
    this.retiringRigs.clear();
    this.musicStarted = false;
  }

  public shutdown(): void {
    this.cancelPendingShutdown();
    this.musicStarted = false;
    this.simPaused = false;

    this.stopLaserImmediate();
    this.stopHumLoopImmediate('rocket');
    this.stopHumLoopImmediate('meteor');
    this.stopBlackHoleLoopImmediate();

    if (this.laserWatchdogId !== null) {
      window.clearInterval(this.laserWatchdogId);
      this.laserWatchdogId = null;
    }
    if (this.musicDuckTimer !== null) {
      window.clearTimeout(this.musicDuckTimer);
      this.musicDuckTimer = null;
    }

    if (this.musicRig) {
      this.disposeMusicRig(this.musicRig);
      this.musicRig = null;
    }
    for (const rig of Array.from(this.retiringRigs)) {
      this.disposeMusicRig(rig);
    }
    this.retiringRigs.clear();

    for (const tid of this.activeTimers) {
      window.clearTimeout(tid);
      window.clearInterval(tid);
    }
    this.activeTimers.clear();

    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop?.();
      } catch {
        // Ignore
      }
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    this.activeSources.clear();

    for (const cb of Array.from(this.cleanupCallbacks)) {
      try {
        cb();
      } catch {
        // Ignore
      }
    }
    this.cleanupCallbacks.clear();
    this.activeSfxCount = 0;

    const persistent: Array<AudioNode | null | undefined> = [
      ...this.spaceEchoNodes,
      this.musicBus,
      this.musicSubFilter,
      this.musicDuckGain,
      this.musicPauseGain,
      this.sfxBus,
      this.sfxLimiter,
      this.masterGain,
      this.masterLimiter,
    ];
    for (const n of persistent) {
      try {
        n?.disconnect();
      } catch {
        // Ignore
      }
    }

    const oldCtx = this.ctx;
    this.resetGraphRefs();
    if (oldCtx && oldCtx.state !== 'closed') {
      void oldCtx.close().catch(() => {});
    }
  }

  private duckMusic(floor = 0.56, holdMs = 500, releaseSec = 1.2): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicDuckGain || this.settings.muted || this.settings.musicVolume <= 0) {
      return;
    }
    this.smoothParam(this.musicDuckGain.gain, clamp(floor, 0.35, 0.95), ctx.currentTime, 0.05);
    if (this.musicDuckTimer !== null) {
      window.clearTimeout(this.musicDuckTimer);
      this.activeTimers.delete(this.musicDuckTimer);
    }
    const tid = window.setTimeout(() => {
      this.activeTimers.delete(tid);
      this.musicDuckTimer = null;
      if (this.ctx && this.musicDuckGain) {
        this.smoothParam(this.musicDuckGain.gain, 1.0, this.ctx.currentTime, releaseSec);
      }
    }, holdMs);
    this.musicDuckTimer = tid;
    this.activeTimers.add(tid);
  }

  // =========================================================================
  // LUXURIOUS SPACE MUSIC ENGINE (Interstellar / Universe Sandbox / Stellaris)
  // =========================================================================

  private startMusicSystem(): void {
    if (!this.ctx || !this.musicBus || this.musicStarted) return;
    this.musicStarted = true;
    this.switchMusicMode(this.activeMode, 1.4);
  }

  private disposeMusicRig(rig: ActiveMusicRig): void {
    if (rig.disposed) return;
    rig.disposed = true;
    if (rig.schedulerId !== null) {
      window.clearInterval(rig.schedulerId);
      this.activeTimers.delete(rig.schedulerId);
      rig.schedulerId = null;
    }
    for (const v of rig.voices) {
      for (const osc of [v.triOsc, v.sawOsc, v.subOsc]) {
        try {
          osc.stop();
        } catch {
          // Ignore
        }
        try {
          osc.disconnect();
        } catch {
          // Ignore
        }
      }
      for (const node of [v.triGain, v.sawGain, v.subGain, v.panner]) {
        try {
          node.disconnect();
        } catch {
          // Ignore
        }
      }
    }
    try {
      rig.filter.disconnect();
      rig.layerGain.disconnect();
    } catch {
      // Ignore
    }
    this.retiringRigs.delete(rig);
  }

  private switchMusicMode(targetMode: SpaceAudioMode, fadeSec = 1.2): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    if (this.musicRig && !this.musicRig.disposed && this.musicRig.mode === targetMode) {
      return;
    }

    if (this.musicRig) {
      const oldRig = this.musicRig;
      this.musicRig = null;
      this.retiringRigs.add(oldRig);
      this.smoothParam(oldRig.layerGain.gain, 0, ctx.currentTime, Math.min(0.95, fadeSec));
      const tid = window.setTimeout(() => {
        this.activeTimers.delete(tid);
        this.disposeMusicRig(oldRig);
      }, Math.round(fadeSec * 1000) + 120);
      this.activeTimers.add(tid);
    }

    const rig = this.createMusicRig(ctx, targetMode);
    this.musicRig = rig;
    this.smoothParam(rig.layerGain.gain, 1.0, ctx.currentTime, fadeSec);
  }

  private getThemeChords(mode: SpaceAudioMode): number[][] {
    if (mode === 'select') {
      // Cosmic Horizon: Dmaj9 -> Aadd9/C# -> Bm11 -> Gmaj9
      return [
        [73.42, 146.83, 220.0, 277.18, 329.63],
        [69.3, 138.59, 220.0, 246.94, 329.63],
        [61.74, 123.47, 185.0, 220.0, 293.66],
        [98.0, 146.83, 220.0, 246.94, 369.99],
      ];
    }
    if (mode === 'milkyway') {
      // Nebula Cathedral: Cmaj9 -> Em7 -> Fmaj9 -> G6/9
      return [
        [65.41, 130.81, 196.0, 246.94, 293.66],
        [82.41, 164.81, 196.0, 246.94, 293.66],
        [87.31, 130.81, 220.0, 261.63, 329.63],
        [98.0, 146.83, 220.0, 246.94, 329.63],
      ];
    }
    // Orbital Odyssey (Solar): Amaj9 -> F#m11 -> Dmaj9 -> E6sus4
    return [
      [110.0, 164.81, 220.0, 277.18, 329.63],
      [92.5, 138.59, 220.0, 246.94, 329.63],
      [73.42, 146.83, 220.0, 277.18, 329.63],
      [82.41, 164.81, 220.0, 277.18, 329.63],
    ];
  }

  private createMusicRig(ctx: AudioContext, mode: SpaceAudioMode): ActiveMusicRig {
    const now = ctx.currentTime;
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0, now);
    layerGain.connect(this.musicBus!);
    if (this.musicSpaceSend) {
      layerGain.connect(this.musicSpaceSend);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(mode === 'solar' ? 680 : 580, now);
    filter.Q.setValueAtTime(0.55, now);
    filter.connect(layerGain);

    const initialChord = this.getThemeChords(mode)[0];
    const pans = [0, -0.45, 0.45, -0.68, 0.68];
    const gains = [0.22, 0.11, 0.085, 0.07, 0.065];

    const voices: PadVoice[] = initialChord.map((freq, idx) => {
      const triOsc = ctx.createOscillator();
      triOsc.type = 'triangle';
      triOsc.frequency.setValueAtTime(safeFreq(freq), now);
      triOsc.detune.setValueAtTime(-5, now);

      const sawOsc = ctx.createOscillator();
      sawOsc.type = 'sawtooth';
      sawOsc.frequency.setValueAtTime(safeFreq(freq), now);
      sawOsc.detune.setValueAtTime(6, now);

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(safeFreq(idx === 0 ? freq : freq * 0.5), now);

      const triGain = ctx.createGain();
      triGain.gain.setValueAtTime(gains[idx], now);
      const sawGain = ctx.createGain();
      sawGain.gain.setValueAtTime(idx === 0 ? 0.025 : gains[idx] * 0.28, now);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(idx === 0 ? 0.14 : gains[idx] * 0.35, now);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pans[idx], now);

      triOsc.connect(triGain);
      sawOsc.connect(sawGain);
      subOsc.connect(subGain);
      triGain.connect(panner);
      sawGain.connect(panner);
      subGain.connect(panner);
      panner.connect(filter);

      triOsc.start(now);
      sawOsc.start(now);
      subOsc.start(now);

      return {triOsc, sawOsc, subOsc, triGain, sawGain, subGain, panner};
    });

    const rig: ActiveMusicRig = {
      mode,
      layerGain,
      filter,
      voices,
      barIdx: 0,
      stepIdx: 0,
      nextStepTime: now + 0.18,
      schedulerId: null,
      disposed: false,
    };

    const stepSec = mode === 'solar' ? 0.42 : mode === 'select' ? 0.55 : 0.65;

    rig.schedulerId = window.setInterval(() => {
      if (!this.ctx || rig.disposed || this.pageHidden) return;
      const c = this.ctx;
      const lookaheadEnd = c.currentTime + 0.35;

      // Keep scheduler aligned if tab resumed
      if (rig.nextStepTime < c.currentTime - 0.5) {
        rig.nextStepTime = c.currentTime + 0.08;
      }

      while (rig.nextStepTime < lookaheadEnd) {
        this.scheduleMusicStep(rig, rig.nextStepTime);
        rig.nextStepTime += stepSec;
        rig.stepIdx += 1;
        if (rig.stepIdx >= 16) {
          rig.stepIdx = 0;
          rig.barIdx = (rig.barIdx + 1) % 4;
        }
      }
    }, 120);
    this.activeTimers.add(rig.schedulerId);

    return rig;
  }

  private scheduleMusicStep(rig: ActiveMusicRig, time: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const chords = this.getThemeChords(rig.mode);
    const chord = chords[rig.barIdx % chords.length];

    // Smooth chord transition & gentle filter breathing on step 0
    if (rig.stepIdx === 0) {
      rig.voices.forEach((v, idx) => {
        const f = safeFreq(chord[idx]);
        v.triOsc.frequency.setTargetAtTime(f, time, 0.85);
        v.sawOsc.frequency.setTargetAtTime(f, time, 0.85);
        v.subOsc.frequency.setTargetAtTime(safeFreq(idx === 0 ? f : f * 0.5), time, 0.85);
      });
      const baseCutoff = rig.mode === 'solar' ? 660 : 540;
      const swellCutoff = baseCutoff + (rig.barIdx % 2 === 0 ? 150 : -70);
      rig.filter.frequency.setTargetAtTime(swellCutoff, time, 1.2);
    }

    if (this.settings.muted || this.settings.musicVolume <= 0) return;

    if (rig.mode === 'select') {
      // Sparse twinkling starlight celesta over warm horizon pad
      const motifs: Record<number, {note: number; pan: number; gain: number; dur: number}> = {
        0: {note: 587.33, pan: -0.35, gain: 0.055, dur: 2.8},
        3: {note: 659.25, pan: 0.25, gain: 0.048, dur: 2.4},
        7: {note: 880.0, pan: -0.2, gain: 0.05, dur: 3.1},
        10: {note: 739.99, pan: 0.38, gain: 0.044, dur: 2.6},
        13: {note: 587.33, pan: 0.1, gain: 0.042, dur: 2.9},
      };
      const m = motifs[rig.stepIdx];
      if (m) {
        const transpose = rig.barIdx === 2 ? 0.8909 : rig.barIdx === 3 ? 0.7492 : 1.0;
        this.playFeltCelestaNote(rig.layerGain, time, m.note * transpose, m.gain, m.dur, m.pan);
      }
      return;
    }

    if (rig.mode === 'milkyway') {
      // Ethereal floating Stellaris-like harmonic chimes
      const arps: Record<number, {note: number; pan: number; gain: number; dur: number}> = {
        0: {note: 392.0, pan: -0.45, gain: 0.05, dur: 3.2},
        2: {note: 493.88, pan: 0.3, gain: 0.045, dur: 3.0},
        5: {note: 587.33, pan: -0.25, gain: 0.048, dur: 3.4},
        8: {note: 659.25, pan: 0.42, gain: 0.05, dur: 3.4},
        11: {note: 523.25, pan: -0.15, gain: 0.044, dur: 3.1},
      };
      const a = arps[rig.stepIdx];
      if (a) {
        const barShift = rig.barIdx === 1 ? 1.122 : rig.barIdx === 2 ? 0.891 : 1.0;
        this.playFeltCelestaNote(rig.layerGain, time, a.note * barShift, a.gain, a.dur, a.pan);
      }
      return;
    }

    // SOLAR MODE ("Orbital Odyssey"): Interstellar-style warm clockwork felt-piano pulse + bass
    if (this.simPaused && rig.stepIdx % 4 !== 0) return;

    const rootBass = chord[0];
    if (rig.stepIdx === 0 || rig.stepIdx === 8) {
      this.playWarmBassNote(rig.layerGain, time, rootBass * 2, 0.075, 1.4);
    }

    // Gentle orbital ostinato pattern across 16 steps
    const ostinatoPattern = [
      [440.0, 554.37, 659.25, 554.37, 440.0, 554.37, 659.25, 880.0], // Amaj9
      [369.99, 440.0, 554.37, 440.0, 369.99, 493.88, 659.25, 739.99], // F#m11
      [293.66, 440.0, 554.37, 440.0, 587.33, 554.37, 440.0, 659.25], // Dmaj9
      [329.63, 440.0, 493.88, 554.37, 659.25, 554.37, 493.88, 440.0], // E6sus4
    ];
    const barNotes = ostinatoPattern[rig.barIdx % ostinatoPattern.length];
    if (rig.stepIdx % 2 === 0) {
      const noteFreq = barNotes[(rig.stepIdx / 2) % barNotes.length];
      const accent = rig.stepIdx % 4 === 0 ? 0.056 : 0.04;
      const pan = ((rig.stepIdx / 2) % 2 === 0 ? -0.18 : 0.18);
      this.playFeltCelestaNote(rig.layerGain, time, noteFreq, accent, 1.65, pan);
    }

    // Soaring high starlight response note on beat 5 & 13
    if (rig.stepIdx === 4 || rig.stepIdx === 12) {
      const highNote =
        rig.barIdx === 0
          ? 880.0
          : rig.barIdx === 1
            ? 739.99
            : rig.barIdx === 2
              ? 1108.73
              : 987.77;
      this.playFeltCelestaNote(
        rig.layerGain,
        time,
        rig.stepIdx === 12 ? highNote * 0.75 : highNote,
        0.042,
        2.5,
        rig.stepIdx === 4 ? 0.34 : -0.34,
      );
    }
  }

  private playFeltCelestaNote(
    dest: AudioNode,
    startTime: number,
    freq: number,
    peakGain: number,
    durSec: number,
    panVal: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const f = safeFreq(freq);
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(f, startTime);

    const overOsc = ctx.createOscillator();
    overOsc.type = 'sine';
    overOsc.frequency.setValueAtTime(safeFreq(f * 2), startTime);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.0001, startTime);
    overGain.gain.linearRampToValueAtTime(0.18, startTime + 0.015);
    overGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(0.45, durSec * 0.35));

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, startTime);
    lp.Q.setValueAtTime(0.55, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(safeGain(peakGain), startTime + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);
    env.gain.linearRampToValueAtTime(0, startTime + durSec + 0.03);

    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(safePan(panVal), startTime);

    bodyOsc.connect(lp);
    overOsc.connect(overGain);
    overGain.connect(lp);
    lp.connect(env);
    env.connect(pan);
    pan.connect(dest);

    const stopTime = startTime + durSec + 0.05;
    bodyOsc.start(startTime);
    overOsc.start(startTime);
    bodyOsc.stop(stopTime);
    overOsc.stop(stopTime);

    const ms = Math.max(300, (stopTime - ctx.currentTime) * 1000 + 200);
    this.trackNodeCleanup(bodyOsc, [bodyOsc, overOsc, overGain, lp, env, pan], ms);
  }

  private playWarmBassNote(
    dest: AudioNode,
    startTime: number,
    freq: number,
    peakGain: number,
    durSec: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(safeFreq(freq), startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, startTime);
    lp.Q.setValueAtTime(0.6, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(safeGain(peakGain), startTime + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);
    env.gain.linearRampToValueAtTime(0, startTime + durSec + 0.03);

    osc.connect(lp);
    lp.connect(env);
    env.connect(dest);

    const stopTime = startTime + durSec + 0.05;
    osc.start(startTime);
    osc.stop(stopTime);
    this.trackNodeCleanup(
      osc,
      [osc, lp, env],
      Math.max(300, (stopTime - ctx.currentTime) * 1000 + 200),
    );
  }

  // =========================================================================
  // SPATIAL AUDIO HELPER
  // =========================================================================

  private computeSpatial(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    refDist = 140,
    minGain = 0.04,
  ): {gain: number; pan: number; cutoff: number} {
    if (!worldPos || !camera) {
      return {gain: 1.0, pan: 0, cutoff: 12000};
    }
    const dx = worldPos.x - camera.position.x;
    const dy = worldPos.y - camera.position.y;
    const dz = worldPos.z - camera.position.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (!Number.isFinite(dist)) {
      return {gain: 1.0, pan: 0, cutoff: 12000};
    }
    const gain = clamp(1 / (1 + dist / refDist), minGain, 1.0);
    const cutoff = clamp(12000 / (1 + dist / (refDist * 1.6)), 650, 12000);
    const m = camera.matrixWorld?.elements;
    const pan =
      dist > 0.001 && m
        ? safePan((dx * m[0] + dy * m[1] + dz * m[2]) / dist)
        : 0;
    return {gain, pan, cutoff};
  }

  private createSfxOut(
    spatial: {gain: number; pan: number; cutoff: number},
    spaceSendLevel = 0.25,
  ): {input: AudioNode; nodes: AudioNode[]} | null {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus) return null;
    const now = ctx.currentTime;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(safeFreq(spatial.cutoff), now);
    lp.Q.setValueAtTime(0.6, now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(safePan(spatial.pan), now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(safeLinear(spatial.gain, 1), now);

    lp.connect(panner);
    panner.connect(g);
    g.connect(this.sfxBus);

    const nodes: AudioNode[] = [lp, panner, g];
    if (this.sfxSpaceSend && spaceSendLevel > 0.02 && spatial.gain > 0.05) {
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(clamp(spaceSendLevel, 0, 0.7), now);
      g.connect(wet);
      wet.connect(this.sfxSpaceSend);
      nodes.push(wet);
    }

    return {input: lp, nodes};
  }

  private scheduleEnv(
    param: AudioParam,
    startTime: number,
    attackSec: number,
    peak: number,
    endTime: number,
  ): number {
    const atk = Math.max(0.01, attackSec);
    const peakT = startTime + atk;
    const stopDecay = Math.max(peakT + 0.02, endTime);
    const zeroT = stopDecay + 0.024;
    param.setValueAtTime(0, startTime);
    param.linearRampToValueAtTime(safeGain(peak), peakT);
    param.exponentialRampToValueAtTime(0.0001, stopDecay);
    param.linearRampToValueAtTime(0, zeroT);
    return zeroT + 0.015;
  }

  private playGlassTone(
    freqStart: number,
    freqEnd: number,
    peakGain: number,
    durSec: number,
    options?: {
      type?: OscillatorType;
      attackSec?: number;
      delaySec?: number;
      harmonicRatio?: number;
      spaceWet?: number;
    },
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxBus || this.isSfxSilent()) return;

    const t0 = ctx.currentTime + 0.008 + (options?.delaySec ?? 0);
    const osc = ctx.createOscillator();
    osc.type = options?.type ?? 'sine';
    osc.frequency.setValueAtTime(safeFreq(freqStart), t0);
    if (Math.abs(freqEnd - freqStart) > 1) {
      osc.frequency.exponentialRampToValueAtTime(safeFreq(freqEnd), t0 + durSec * 0.85);
    }

    const g = ctx.createGain();
    const stopT = this.scheduleEnv(
      g.gain,
      t0,
      options?.attackSec ?? 0.01,
      peakGain,
      t0 + durSec,
    );

    osc.connect(g);
    g.connect(this.sfxBus);

    const nodes: AudioNode[] = [osc, g];
    if (this.sfxSpaceSend && (options?.spaceWet ?? 0) > 0.01) {
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(clamp(options?.spaceWet ?? 0, 0, 0.5), t0);
      g.connect(wet);
      wet.connect(this.sfxSpaceSend);
      nodes.push(wet);
    }

    if (options?.harmonicRatio) {
      const hOsc = ctx.createOscillator();
      hOsc.type = 'sine';
      hOsc.frequency.setValueAtTime(safeFreq(freqStart * options.harmonicRatio), t0);
      if (Math.abs(freqEnd - freqStart) > 1) {
        hOsc.frequency.exponentialRampToValueAtTime(
          safeFreq(freqEnd * options.harmonicRatio),
          t0 + durSec * 0.85,
        );
      }
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0, t0);
      hg.gain.linearRampToValueAtTime(safeGain(peakGain * 0.35), t0 + (options?.attackSec ?? 0.01));
      hg.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec * 0.7);
      hg.gain.linearRampToValueAtTime(0, stopT);
      hOsc.connect(hg);
      hg.connect(this.sfxBus);
      hOsc.start(t0);
      hOsc.stop(stopT);
      nodes.push(hOsc, hg);
    }

    osc.start(t0);
    osc.stop(stopT);
    this.trackNodeCleanup(osc, nodes, (stopT - ctx.currentTime) * 1000 + 180);
  }

  // =========================================================================
  // SMOOTH SCI-FI GAME UI & NAVIGATION SFX
  // =========================================================================

  public playEnter(): void {
    if (this.isSfxSilent()) return;
    const notes = [293.66, 440.0, 554.37, 659.25];
    notes.forEach((f, idx) => {
      this.playGlassTone(f * 0.98, f, idx === 0 ? 0.09 : 0.055, 1.3, {
        type: idx === 0 ? 'triangle' : 'sine',
        attackSec: 0.06 + idx * 0.03,
        delaySec: idx * 0.05,
        spaceWet: 0.32,
      });
    });
  }

  public playMenuClick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;
    this.playGlassTone(820, 1180, 0.052, 0.055, {
      harmonicRatio: 2,
      spaceWet: 0.08,
    });
  }

  public playUiTabSwitch(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;
    this.playGlassTone(587.33, 587.33, 0.045, 0.065, {spaceWet: 0.1});
    this.playGlassTone(880.0, 880.0, 0.045, 0.085, {delaySec: 0.032, spaceWet: 0.14});
  }

  public playUiAccordion(open: boolean): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;
    this.playGlassTone(open ? 420 : 660, open ? 680 : 410, 0.048, 0.085, {
      spaceWet: 0.1,
    });
  }

  public playUiToggle(enabled: boolean): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;
    this.playGlassTone(enabled ? 520 : 640, enabled ? 880 : 390, 0.055, 0.095, {
      harmonicRatio: enabled ? 1.5 : undefined,
      spaceWet: 0.12,
    });
  }

  public playToolSelect(tool: string): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;

    if (tool === 'laser') {
      this.playGlassTone(360, 840, 0.058, 0.12, {type: 'triangle', harmonicRatio: 2, spaceWet: 0.18});
    } else if (tool === 'collide') {
      this.playGlassTone(280, 150, 0.065, 0.11, {type: 'triangle', spaceWet: 0.15});
    } else if (tool === 'force') {
      this.playGlassTone(320, 540, 0.058, 0.11, {type: 'triangle', spaceWet: 0.16});
    } else if (tool === 'add') {
      this.playGlassTone(440, 660, 0.058, 0.12, {harmonicRatio: 1.5, spaceWet: 0.18});
    } else if (tool === 'explode') {
      this.playGlassTone(210, 340, 0.06, 0.11, {type: 'triangle', spaceWet: 0.16});
    } else if (tool === 'delete') {
      this.playGlassTone(520, 240, 0.055, 0.11, {spaceWet: 0.12});
    } else if (tool === 'rocket') {
      this.playGlassTone(440, 880, 0.055, 0.12, {type: 'triangle', spaceWet: 0.16});
    } else {
      this.playGlassTone(660, 780, 0.05, 0.07, {spaceWet: 0.12});
    }
  }

  public playPresetSelect(category: 'scenario' | 'variant' | 'blackhole' = 'variant'): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;

    if (category === 'blackhole') {
      this.playGlassTone(185, 92, 0.085, 0.24, {type: 'triangle', spaceWet: 0.25});
      return;
    }
    const base = category === 'scenario' ? 440 : 587.33;
    this.playGlassTone(base, base, 0.048, 0.11, {spaceWet: 0.15});
    this.playGlassTone(base * 1.5, base * 1.5, 0.048, 0.15, {
      delaySec: 0.04,
      spaceWet: 0.2,
    });
  }

  public playSliderTick(normalized01 = 0.5): void {
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastSliderMs < 110) return;
    this.lastSliderMs = nowMs;

    const n = clamp(normalized01, 0, 1);
    this.playGlassTone(440 + n * 420, 440 + n * 420, 0.025, 0.036, {
      attackSec: 0.008,
    });
  }

  public playBlockedAction(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(240, 165, 0.065, 0.15, {type: 'triangle'});
  }

  public playTogglePanel(open: boolean): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(open ? 440 : 660, open ? 720 : 410, 0.05, 0.1, {
      type: 'triangle',
      spaceWet: 0.15,
    });
  }

  public playModeSwitch(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(329.63, 440.0, 0.06, 0.34, {attackSec: 0.045, spaceWet: 0.28});
    this.playGlassTone(493.88, 659.25, 0.05, 0.38, {
      attackSec: 0.05,
      delaySec: 0.045,
      spaceWet: 0.32,
    });
  }

  public playWarpToSolar(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxBus || this.isSfxSilent()) return;
    const now = ctx.currentTime + 0.008;

    if (this.velvetAirBuffer) {
      const sweep = ctx.createBufferSource();
      sweep.buffer = this.velvetAirBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(180, now);
      lp.frequency.exponentialRampToValueAtTime(1400, now + 0.75);
      lp.Q.setValueAtTime(0.8, now);
      const g = ctx.createGain();
      const stopT = this.scheduleEnv(g.gain, now, 0.2, 0.16, now + 0.95);
      sweep.connect(lp);
      lp.connect(g);
      g.connect(this.sfxBus);
      if (this.sfxSpaceSend) g.connect(this.sfxSpaceSend);
      sweep.start(now);
      sweep.stop(stopT);
      this.trackNodeCleanup(sweep, [sweep, lp, g], (stopT - now) * 1000 + 200);
    }

    const chord = [220.0, 329.63, 440.0, 659.25];
    chord.forEach((f, idx) => {
      this.playGlassTone(f * 0.72, f, 0.058 - idx * 0.008, 1.05, {
        attackSec: 0.14,
        delaySec: idx * 0.03,
        spaceWet: 0.32,
      });
    });
  }

  public playSelectObject(kind = 'planet'): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverMs < 75 || this.isSfxSilent()) return;
    this.lastHoverMs = nowMs;

    const base =
      kind === 'blackhole'
        ? 164.81
        : kind === 'sun'
          ? 392.0
          : kind === 'moon' || kind === 'asteroid'
            ? 659.25
            : 523.25;
    this.playGlassTone(base, base, 0.055, 0.2, {spaceWet: 0.22});
    this.playGlassTone(base * 1.5, base * 1.5, 0.042, 0.28, {
      delaySec: 0.035,
      spaceWet: 0.26,
    });
  }

  public playCameraTargetLock(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(640, 980, 0.05, 0.11, {harmonicRatio: 1.5, spaceWet: 0.18});
  }

  public playCameraUnfollow(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(540, 330, 0.045, 0.12, {spaceWet: 0.12});
  }

  public playSurfaceView(entering: boolean): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(entering ? 440 : 293.66, entering ? 220 : 523.25, 0.06, 0.34, {
      attackSec: 0.04,
      harmonicRatio: 1.5,
      spaceWet: 0.25,
    });
  }

  public playZoom(direction: 'in' | 'out', throttleMs = 170): void {
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastZoomMs < throttleMs) return;
    this.lastZoomMs = nowMs;

    this.playGlassTone(
      direction === 'in' ? 320 : 480,
      direction === 'in' ? 460 : 300,
      0.022,
      0.075,
      {attackSec: 0.015, spaceWet: 0.08},
    );
  }

  public playReset(): void {
    if (this.isSfxSilent()) return;
    [587.33, 440.0, 293.66].forEach((f, idx) => {
      this.playGlassTone(f, f, 0.05, 0.2, {delaySec: idx * 0.045, spaceWet: 0.2});
    });
  }

  public playCenterCamera(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(370, 555, 0.05, 0.16, {spaceWet: 0.18});
  }

  public playPauseResume(isPlaying: boolean): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(isPlaying ? 340 : 510, isPlaying ? 520 : 320, 0.052, 0.13, {
      type: 'triangle',
      spaceWet: 0.12,
    });
  }

  public playRewindStep(continuous = false): void {
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastRewindMs < (continuous ? 160 : 80)) return;
    this.lastRewindMs = nowMs;

    this.playGlassTone(continuous ? 520 : 620, continuous ? 360 : 420, 0.032, 0.065);
  }

  // =========================================================================
  // OBJECT ACTIONS & PHYSICS INTERACTIONS
  // =========================================================================

  public playSpawnObject(
    kind: string,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx || this.isSfxSilent()) return;

    if (kind === 'blackhole') {
      const spatial = this.computeSpatial(worldPos, camera, 180, 0.2);
      const out = this.createSfxOut(spatial, 0.32);
      if (!out) return;
      const now = ctx.currentTime + 0.008;
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(92, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.65);
      const g = ctx.createGain();
      const stopT = this.scheduleEnv(g.gain, now, 0.045, 0.24, now + 0.85);
      sub.connect(g);
      g.connect(out.input);
      sub.start(now);
      sub.stop(stopT);
      this.trackNodeCleanup(sub, [sub, g, ...out.nodes], (stopT - now) * 1000 + 200);
      return;
    }

    const baseHz =
      kind === 'sun'
        ? 293.66
        : kind === 'moon' || kind === 'asteroid'
          ? 587.33
          : 440.0;
    this.playGlassTone(baseHz * 0.78, baseHz, 0.065, 0.26, {
      harmonicRatio: 1.5,
      spaceWet: 0.22,
    });
  }

  public playAddMoon(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(523.25, 523.25, 0.05, 0.16, {spaceWet: 0.18});
    this.playGlassTone(783.99, 783.99, 0.05, 0.22, {delaySec: 0.055, spaceWet: 0.22});
  }

  public playDeleteBody(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(480, 150, 0.065, 0.2, {spaceWet: 0.16});
  }

  public playLaunchPlanetImpact(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || this.isSfxSilent()) return;
    const out = this.createSfxOut({gain: 1, pan: 0, cutoff: 8000}, 0.25);
    if (!out) return;
    const now = ctx.currentTime + 0.008;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    const g = ctx.createGain();
    const stopT = this.scheduleEnv(g.gain, now, 0.025, 0.18, now + 0.42);
    osc.connect(lp);
    lp.connect(g);
    g.connect(out.input);
    osc.start(now);
    osc.stop(stopT);
    this.trackNodeCleanup(osc, [osc, lp, g, ...out.nodes], 700);
  }

  public playForcePush(
    powerMult = 1.0,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx || this.isSfxSilent()) return;
    const spatial = this.computeSpatial(worldPos, camera, 140, 0.2);
    const out = this.createSfxOut(spatial, 0.25);
    if (!out) return;

    const now = ctx.currentTime + 0.008;
    const mult = clamp(Math.sqrt(Math.max(0.2, powerMult)), 0.7, 1.35);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(safeFreq(340 * mult), now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.3);

    const g = ctx.createGain();
    const stopT = this.scheduleEnv(g.gain, now, 0.02, 0.16 * mult, now + 0.34);
    osc.connect(g);
    g.connect(out.input);
    osc.start(now);
    osc.stop(stopT);
    this.trackNodeCleanup(osc, [osc, g, ...out.nodes], 600);
  }

  public playPlanetSplit(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    this.playDestruction('large_planet', worldPos, camera, 0.95);
  }

  // =========================================================================
  // CLEAN HARMONIC LASER SYNTH (ZERO WHITE-NOISE CRACKLE)
  // =========================================================================

  public startLaser(color: 'blue' | 'red', powerMult = 1.0): void {
    if (this.isSfxSilent()) {
      this.stopLaser();
      return;
    }
    this.laserLastUpdateMs = performance.now();
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxBus) return;
    if (this.laserNodes) return;

    const now = ctx.currentTime;
    const baseHz = color === 'blue' ? 210 : 148;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(color === 'blue' ? 1100 : 820, now);
    filter.Q.setValueAtTime(1.1, now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0, now);
    this.smoothParam(outGain.gain, 0.22 * clamp(Math.sqrt(powerMult), 0.7, 1.35), now, 0.05);

    filter.connect(panner);
    panner.connect(outGain);
    outGain.connect(this.sfxBus);

    const carrier1 = ctx.createOscillator();
    carrier1.type = 'triangle';
    carrier1.frequency.setValueAtTime(baseHz, now);

    const carrier2 = ctx.createOscillator();
    carrier2.type = 'sine';
    carrier2.frequency.setValueAtTime(baseHz * 2.005, now);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(baseHz * 0.5, now);

    // Smooth harmonic contact arc (FM shimmer instead of static crackle!)
    const arcModOsc = ctx.createOscillator();
    arcModOsc.type = 'sine';
    arcModOsc.frequency.setValueAtTime(28, now);
    const arcModGain = ctx.createGain();
    arcModGain.gain.setValueAtTime(0, now);

    const arcOsc = carrier2;
    arcModOsc.connect(arcModGain);
    arcModGain.connect(arcOsc.frequency);

    const arcGain = ctx.createGain();
    arcGain.gain.setValueAtTime(0.35, now);

    carrier1.connect(filter);
    carrier2.connect(arcGain);
    arcGain.connect(filter);
    subOsc.connect(filter);

    carrier1.start(now);
    carrier2.start(now);
    subOsc.start(now);
    arcModOsc.start(now);

    this.laserNodes = {
      outGain,
      panner,
      filter,
      carrier1,
      carrier2,
      subOsc,
      arcModOsc,
      arcModGain,
      arcGain,
      lastUpdateMs: 0,
      lastHitting: false,
      lastColor: color,
    };

    if (this.laserWatchdogId !== null) {
      window.clearInterval(this.laserWatchdogId);
    }
    this.laserWatchdogId = window.setInterval(() => {
      if (this.laserNodes && performance.now() - this.laserLastUpdateMs > 480) {
        this.stopLaser();
      }
    }, 160);
  }

  public updateLaserFrame(
    hitting: boolean,
    color: 'blue' | 'red',
    powerMult: number,
    targetKind?: string,
    hitPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    if (this.isSfxSilent()) {
      this.stopLaser();
      return;
    }
    if (!this.laserNodes) {
      this.startLaser(color, powerMult);
    }
    const nowMs = performance.now();
    this.laserLastUpdateMs = nowMs;
    const ctx = this.ctx;
    const nodes = this.laserNodes;
    if (!ctx || !nodes) return;

    const stateChanged = hitting !== nodes.lastHitting || color !== nodes.lastColor;
    if (!stateChanged && nowMs - nodes.lastUpdateMs < 35) return;
    nodes.lastUpdateMs = nowMs;
    nodes.lastHitting = hitting;
    nodes.lastColor = color;

    const now = ctx.currentTime;
    const spatial = hitting
      ? this.computeSpatial(hitPos, camera, 140, 0.14)
      : {gain: 0.72, pan: 0, cutoff: 11000};

    const pScale = clamp(Math.sqrt(Math.max(0.4, powerMult)), 0.7, 1.35);
    const baseHz = color === 'blue' ? 210 : 148;
    const pitchMod =
      hitting && targetKind === 'blackhole'
        ? 0.76
        : hitting && targetKind === 'sun'
          ? 1.18
          : hitting
            ? 1.06
            : 1.0;

    this.setTargetSmooth(nodes.panner.pan, spatial.pan, now, 0.05);
    this.setTargetSmooth(nodes.outGain.gain, spatial.gain * 0.24 * pScale, now, 0.05);
    this.setTargetSmooth(nodes.carrier1.frequency, baseHz * pitchMod, now, 0.06, true);
    this.setTargetSmooth(nodes.carrier2.frequency, baseHz * 2.005 * pitchMod, now, 0.06, true);
    this.setTargetSmooth(nodes.subOsc.frequency, baseHz * 0.5 * pitchMod, now, 0.06, true);

    const targetCutoff = Math.min(
      spatial.cutoff,
      (color === 'blue' ? 1150 : 860) * (hitting ? 1.55 : 0.9),
    );
    this.setTargetSmooth(nodes.filter.frequency, targetCutoff, now, 0.06, true);
    this.setTargetSmooth(nodes.arcModGain.gain, hitting ? 45 * pScale : 0, now, 0.05);
    this.setTargetSmooth(nodes.arcGain.gain, hitting ? 0.55 : 0.25, now, 0.05);
  }

  public stopLaser(): void {
    if (this.laserWatchdogId !== null) {
      window.clearInterval(this.laserWatchdogId);
      this.laserWatchdogId = null;
    }
    const nodes = this.laserNodes;
    const ctx = this.ctx;
    if (!nodes) return;
    this.laserNodes = null;
    if (!ctx) {
      this.disposeLaserNodes(nodes);
      return;
    }
    this.smoothParam(nodes.outGain.gain, 0, ctx.currentTime, 0.08);
    const tid = window.setTimeout(() => {
      this.activeTimers.delete(tid);
      this.disposeLaserNodes(nodes);
    }, 140);
    this.activeTimers.add(tid);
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
  }

  private disposeLaserNodes(nodes: LaserSynthNodes): void {
    for (const s of [nodes.carrier1, nodes.carrier2, nodes.subOsc, nodes.arcModOsc]) {
      try {
        s.stop();
      } catch {
        // Ignore
      }
      try {
        s.disconnect();
      } catch {
        // Ignore
      }
    }
    for (const n of [nodes.arcModGain, nodes.arcGain, nodes.filter, nodes.panner, nodes.outGain]) {
      try {
        n.disconnect();
      } catch {
        // Ignore
      }
    }
  }

  // =========================================================================
  // ROCKET & METEOR CLEAN ION-THRUST HUMS (ZERO STATIC NOISE)
  // =========================================================================

  public playRocketLaunch(variant: 'explorer' | 'small_destroyer' | 'nuclear'): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxBus || this.isSfxSilent()) return;
    const now = ctx.currentTime + 0.008;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(variant === 'nuclear' ? 82 : 115, now);
    osc.frequency.exponentialRampToValueAtTime(variant === 'nuclear' ? 210 : 310, now + 0.34);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(750, now);

    const g = ctx.createGain();
    const stopT = this.scheduleEnv(g.gain, now, 0.035, 0.14, now + 0.45);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    if (this.sfxSpaceSend) g.connect(this.sfxSpaceSend);
    osc.start(now);
    osc.stop(stopT);
    this.trackNodeCleanup(osc, [osc, lp, g], 700);
  }

  public updateRocketPropulsion(
    active: boolean,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    this.updateHumLoop('rocket', active, 96, 144, 340, 0.075, worldPos, camera);
  }

  public playMeteorLaunch(
    kind: 'stone' | 'iron' | 'ice' | 'comet',
    size: 'small' | 'medium' | 'large' | 'giant',
  ): void {
    if (this.isSfxSilent()) return;
    const weight =
      size === 'giant' ? 1.25 : size === 'large' ? 1.1 : size === 'medium' ? 1.0 : 0.85;
    this.playGlassTone(165 / weight, 310, 0.075, 0.28, {
      type: 'triangle',
      spaceWet: 0.22,
    });
    if (kind === 'ice' || kind === 'comet') {
      this.playGlassTone(880, 560, 0.04, 0.24, {delaySec: 0.02, spaceWet: 0.24});
    }
  }

  public updateMeteorRush(
    active: boolean,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    this.updateHumLoop('meteor', active, 62, 93, 210, 0.06, worldPos, camera);
  }

  private updateHumLoop(
    kind: 'rocket' | 'meteor',
    active: boolean,
    freq1: number,
    freq2: number,
    cutoffHz: number,
    maxGain: number,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    if (!active || this.simPaused || this.isSfxSilent()) {
      this.stopHumLoop(kind);
      return;
    }

    const spatial = this.computeSpatial(worldPos, camera, 100, 0.0);
    if (spatial.gain < 0.06) {
      this.stopHumLoop(kind);
      return;
    }

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxBus) return;

    let loop = kind === 'rocket' ? this.rocketLoop : this.meteorLoop;
    if (!loop) {
      const now = ctx.currentTime;
      const outGain = ctx.createGain();
      outGain.gain.setValueAtTime(0, now);
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(0, now);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz, now);
      filter.Q.setValueAtTime(0.65, now);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq1, now);
      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq2, now);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.35, now);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(panner);
      panner.connect(outGain);
      outGain.connect(this.sfxBus);

      osc1.start(now);
      osc2.start(now);

      loop = {outGain, panner, filter, osc1, osc2, lastUpdateMs: 0};
      if (kind === 'rocket') this.rocketLoop = loop;
      else this.meteorLoop = loop;
    }

    const nowMs = performance.now();
    if (nowMs - loop.lastUpdateMs < 40) return;
    loop.lastUpdateMs = nowMs;

    const now = ctx.currentTime;
    this.setTargetSmooth(loop.panner.pan, spatial.pan, now, 0.07);
    this.setTargetSmooth(loop.outGain.gain, spatial.gain * maxGain, now, 0.08);
    this.setTargetSmooth(loop.filter.frequency, Math.min(cutoffHz, spatial.cutoff), now, 0.08, true);
  }

  private stopHumLoop(kind: 'rocket' | 'meteor'): void {
    const loop = kind === 'rocket' ? this.rocketLoop : this.meteorLoop;
    if (!loop) return;
    if (kind === 'rocket') this.rocketLoop = null;
    else this.meteorLoop = null;

    if (!this.ctx) {
      this.disposeHumLoop(loop);
      return;
    }
    this.smoothParam(loop.outGain.gain, 0, this.ctx.currentTime, 0.12);
    const tid = window.setTimeout(() => {
      this.activeTimers.delete(tid);
      this.disposeHumLoop(loop);
    }, 180);
    this.activeTimers.add(tid);
  }

  private stopHumLoopImmediate(kind: 'rocket' | 'meteor'): void {
    const loop = kind === 'rocket' ? this.rocketLoop : this.meteorLoop;
    if (!loop) return;
    if (kind === 'rocket') this.rocketLoop = null;
    else this.meteorLoop = null;
    this.disposeHumLoop(loop);
  }

  private disposeHumLoop(loop: CleanHumLoop): void {
    for (const o of [loop.osc1, loop.osc2]) {
      try {
        o.stop();
      } catch {
        // Ignore
      }
      try {
        o.disconnect();
      } catch {
        // Ignore
      }
    }
    for (const n of [loop.filter, loop.panner, loop.outGain]) {
      try {
        n.disconnect();
      } catch {
        // Ignore
      }
    }
  }

  // =========================================================================
  // INTERSTELLAR-STYLE CLEAN BLACK HOLE AUDIO (ZERO RESONANT NOISE CRACKLE)
  // =========================================================================

  public updateBlackHoleSuction(
    tidalIntensity: number,
    horizonProximity: number,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    if (this.isSfxSilent() || this.simPaused) {
      this.stopBlackHoleLoop();
      return;
    }
    const tidal = clamp(tidalIntensity, 0, 1);
    const horizon = clamp(horizonProximity, 0, 1);
    if (tidal < 0.04 && horizon < 0.04) {
      this.stopBlackHoleLoop();
      return;
    }

    const spatial = this.computeSpatial(worldPos, camera, 155, 0.02);
    const targetLevel = spatial.gain * (0.09 * tidal + 0.14 * horizon);
    if (targetLevel < 0.012) {
      this.stopBlackHoleLoop();
      return;
    }

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxBus) return;

    if (!this.bhLoop) {
      const now = ctx.currentTime;
      const outGain = ctx.createGain();
      outGain.gain.setValueAtTime(0, now);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(0, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.Q.setValueAtTime(0.65, now);

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(46, now);

      const fifthOsc = ctx.createOscillator();
      fifthOsc.type = 'sine';
      fifthOsc.frequency.setValueAtTime(69, now);

      const shimmerOsc = ctx.createOscillator();
      shimmerOsc.type = 'triangle';
      shimmerOsc.frequency.setValueAtTime(92, now);

      const swellGain = ctx.createGain();
      swellGain.gain.setValueAtTime(0.75, now);

      const swellLfo = ctx.createOscillator();
      swellLfo.type = 'sine';
      swellLfo.frequency.setValueAtTime(0.35, now);

      const swellDepth = ctx.createGain();
      swellDepth.gain.setValueAtTime(0.22, now);

      swellLfo.connect(swellDepth);
      swellDepth.connect(swellGain.gain);

      subOsc.connect(swellGain);
      fifthOsc.connect(swellGain);
      shimmerOsc.connect(filter);
      swellGain.connect(filter);
      filter.connect(panner);
      panner.connect(outGain);
      outGain.connect(this.sfxBus);

      subOsc.start(now);
      fifthOsc.start(now);
      shimmerOsc.start(now);
      swellLfo.start(now);

      this.bhLoop = {
        outGain,
        panner,
        filter,
        subOsc,
        fifthOsc,
        shimmerOsc,
        swellLfo,
        swellDepth,
        swellGain,
        lastUpdateMs: 0,
      };
    }

    const loop = this.bhLoop;
    const nowMs = performance.now();
    if (nowMs - loop.lastUpdateMs < 40) return;
    loop.lastUpdateMs = nowMs;

    const now = ctx.currentTime;
    this.setTargetSmooth(loop.panner.pan, spatial.pan, now, 0.08);
    this.setTargetSmooth(loop.outGain.gain, clamp(targetLevel, 0, 0.24), now, 0.1);
    this.setTargetSmooth(loop.subOsc.frequency, 46 - horizon * 8, now, 0.12, true);
    this.setTargetSmooth(loop.fifthOsc.frequency, 69 - horizon * 12, now, 0.12, true);
    this.setTargetSmooth(loop.shimmerOsc.frequency, 92 - horizon * 16, now, 0.12, true);
    this.setTargetSmooth(loop.filter.frequency, 180 + horizon * 180, now, 0.12, true);
  }

  private stopBlackHoleLoop(): void {
    const loop = this.bhLoop;
    if (!loop) return;
    this.bhLoop = null;
    if (!this.ctx) {
      this.disposeBhLoop(loop);
      return;
    }
    this.smoothParam(loop.outGain.gain, 0, this.ctx.currentTime, 0.16);
    const tid = window.setTimeout(() => {
      this.activeTimers.delete(tid);
      this.disposeBhLoop(loop);
    }, 220);
    this.activeTimers.add(tid);
  }

  private stopBlackHoleLoopImmediate(): void {
    const loop = this.bhLoop;
    if (!loop) return;
    this.bhLoop = null;
    this.disposeBhLoop(loop);
  }

  private disposeBhLoop(loop: BlackHoleGravityHum): void {
    for (const o of [loop.subOsc, loop.fifthOsc, loop.shimmerOsc, loop.swellLfo]) {
      try {
        o.stop();
      } catch {
        // Ignore
      }
      try {
        o.disconnect();
      } catch {
        // Ignore
      }
    }
    for (const n of [loop.swellDepth, loop.swellGain, loop.filter, loop.panner, loop.outGain]) {
      try {
        n.disconnect();
      } catch {
        // Ignore
      }
    }
  }

  public playBlackHoleAbsorption(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    radius = 12,
  ): void {
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBhSwallowMs < 200 || this.activeSfxCount >= MAX_CONCURRENT_SFX) return;
    this.lastBhSwallowMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const spatial = this.computeSpatial(worldPos, camera, 560, 0.35);
    const out = this.createSfxOut(spatial, 0.35);
    if (!out) return;

    this.duckMusic(0.62, 420, 1.1);
    const now = ctx.currentTime + 0.008;
    const boost = clamp(Math.sqrt(Math.max(4, radius) / 12), 0.85, 1.25);

    this.activeSfxCount += 1;
    let freed = false;
    const release = () => {
      if (!freed) {
        freed = true;
        this.activeSfxCount = Math.max(0, this.activeSfxCount - 1);
      }
    };

    const warp = ctx.createOscillator();
    warp.type = 'triangle';
    warp.frequency.setValueAtTime(220, now);
    warp.frequency.exponentialRampToValueAtTime(42, now + 0.45);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(84, now + 0.04);
    sub.frequency.exponentialRampToValueAtTime(28, now + 1.2);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(640, now);
    lp.frequency.exponentialRampToValueAtTime(110, now + 0.85);

    const wg = ctx.createGain();
    const wStop = this.scheduleEnv(wg.gain, now, 0.03, 0.22 * boost, now + 0.52);

    const sg = ctx.createGain();
    const sStop = this.scheduleEnv(sg.gain, now + 0.04, 0.04, 0.34 * boost, now + 1.35);

    warp.connect(lp);
    lp.connect(wg);
    wg.connect(out.input);
    sub.connect(sg);
    sg.connect(out.input);

    warp.start(now);
    warp.stop(wStop);
    sub.start(now + 0.04);
    sub.stop(sStop);

    this.trackNodeCleanup(
      sub,
      [warp, sub, lp, wg, sg, ...out.nodes],
      (sStop - now) * 1000 + 200,
      release,
    );
  }

  public playBlackHoleMerger(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    radius = 28,
  ): void {
    if (this.isSfxSilent()) return;
    const ctx = this.ensureContext(false);
    if (!ctx) return;

    const spatial = this.computeSpatial(worldPos, camera, 1100, 0.65);
    const out = this.createSfxOut(spatial, 0.42);
    if (!out) return;

    this.duckMusic(0.38, 950, 1.8);
    const now = ctx.currentTime + 0.008;
    const scale = clamp(Math.sqrt(Math.max(10, radius) / 26), 0.9, 1.25);

    // Stage 1: Clean accelerating gravitational chirp
    const chirp = ctx.createOscillator();
    chirp.type = 'sine';
    chirp.frequency.setValueAtTime(68, now);
    chirp.frequency.exponentialRampToValueAtTime(220, now + 0.52);
    const cg = ctx.createGain();
    const chirpStop = this.scheduleEnv(cg.gain, now, 0.08, 0.28 * scale, now + 0.56);
    chirp.connect(cg);
    cg.connect(out.input);
    chirp.start(now);
    chirp.stop(chirpStop);

    // Stage 2: Deep cinematic merger boom + warm harmonic ringdown
    const hitT = now + 0.5;
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(86, hitT);
    boom.frequency.exponentialRampToValueAtTime(26, hitT + 2.0);
    const bg = ctx.createGain();
    const boomStop = this.scheduleEnv(bg.gain, hitT, 0.035, 0.42 * scale, hitT + 2.35);
    boom.connect(bg);
    bg.connect(out.input);
    boom.start(hitT);
    boom.stop(boomStop);

    const ring = ctx.createOscillator();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(174.61, hitT + 0.04);
    ring.frequency.exponentialRampToValueAtTime(110, hitT + 2.1);
    const rlp = ctx.createBiquadFilter();
    rlp.type = 'lowpass';
    rlp.frequency.setValueAtTime(480, hitT);
    const rg = ctx.createGain();
    const ringStop = this.scheduleEnv(rg.gain, hitT + 0.04, 0.08, 0.14 * scale, hitT + 2.25);
    ring.connect(rlp);
    rlp.connect(rg);
    rg.connect(out.input);
    ring.start(hitT + 0.04);
    ring.stop(ringStop);

    this.trackNodeCleanup(
      boom,
      [chirp, cg, boom, bg, ring, rlp, rg, ...out.nodes],
      (boomStop - now) * 1000 + 250,
    );
  }

  // =========================================================================
  // PUNCHY, CRACKLE-FREE EXPLOSIONS, IMPACTS & SUPERNOVA
  // =========================================================================

  public playDestruction(
    scale: DestructionScale,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    intensity = 1.0,
  ): void {
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastExplosionMs < 75 || this.activeSfxCount >= MAX_CONCURRENT_SFX) {
      return;
    }
    this.lastExplosionMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx) return;

    const isSuper = scale === 'supernova' || scale === 'star_merger';
    const isLarge = isSuper || scale === 'large_planet';
    const isMedium =
      scale === 'small_planet' ||
      scale === 'planet_impact' ||
      scale === 'meteor_impact' ||
      scale === 'rocket_nuclear';

    const refDist = isSuper ? 1200 : isLarge ? 800 : isMedium ? 480 : 180;
    const minGain = isSuper ? 0.72 : isLarge ? 0.58 : isMedium ? 0.42 : 0.18;
    const spatial = this.computeSpatial(worldPos, camera, refDist, minGain);
    const out = this.createSfxOut(spatial, isSuper ? 0.5 : isLarge ? 0.4 : 0.25);
    if (!out) return;

    if (scale === 'rocket_explorer') {
      this.playGlassTone(520, 780, 0.075, 0.24, {spaceWet: 0.22});
      return;
    }

    this.activeSfxCount += 1;
    let freed = false;
    const release = () => {
      if (!freed) {
        freed = true;
        this.activeSfxCount = Math.max(0, this.activeSfxCount - 1);
      }
    };

    const now = ctx.currentTime + 0.008;
    const mult = clamp(intensity, 0.75, 1.3);

    if (isSuper) this.duckMusic(0.4, 1000, 1.9);
    else if (isLarge) this.duckMusic(0.5, 650, 1.5);
    else if (isMedium) this.duckMusic(0.65, 400, 1.1);

    const dur = isSuper ? 2.4 : isLarge ? 1.65 : isMedium ? 1.05 : 0.42;
    const subPeak = (isSuper ? 0.44 : isLarge ? 0.4 : isMedium ? 0.34 : 0.24) * mult;
    const subStartHz = isSuper ? 95 : isLarge ? 98 : isMedium ? 112 : 155;
    const subEndHz = isSuper ? 24 : isLarge ? 26 : isMedium ? 30 : 48;

    // 1. Deep clean sub-bass impact
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(subStartHz, now);
    sub.frequency.exponentialRampToValueAtTime(subEndHz, now + dur * 0.8);
    const sg = ctx.createGain();
    const subStop = this.scheduleEnv(sg.gain, now, 0.015, subPeak, now + dur);
    sub.connect(sg);
    sg.connect(out.input);
    sub.start(now);
    sub.stop(subStop);

    // 2. Warm mid punch body (no harsh square/saw clipping)
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(isSuper ? 180 : 240, now);
    body.frequency.exponentialRampToValueAtTime(42, now + Math.min(0.65, dur * 0.55));
    const blp = ctx.createBiquadFilter();
    blp.type = 'lowpass';
    blp.frequency.setValueAtTime(750, now);
    blp.frequency.exponentialRampToValueAtTime(110, now + Math.min(0.75, dur * 0.6));
    const bg = ctx.createGain();
    const bodyStop = this.scheduleEnv(
      bg.gain,
      now,
      0.012,
      subPeak * 0.55,
      now + Math.min(0.95, dur * 0.72),
    );
    body.connect(blp);
    blp.connect(bg);
    bg.connect(out.input);
    body.start(now);
    body.stop(bodyStop);

    const allNodes: AudioNode[] = [sub, sg, body, blp, bg, ...out.nodes];

    // 3. Smooth velvet-air shockwave (strictly lowpass-swept, zero static crackle)
    if (this.velvetAirBuffer) {
      const shock = ctx.createBufferSource();
      shock.buffer = this.velvetAirBuffer;
      const slp = ctx.createBiquadFilter();
      slp.type = 'lowpass';
      slp.frequency.setValueAtTime(isSuper ? 1800 : isLarge ? 1400 : 1100, now);
      slp.frequency.exponentialRampToValueAtTime(120, now + dur * 0.9);
      slp.Q.setValueAtTime(0.65, now);
      const wg = ctx.createGain();
      const shockStop = this.scheduleEnv(
        wg.gain,
        now,
        0.022,
        (isSuper ? 0.3 : isLarge ? 0.26 : 0.2) * mult,
        now + dur * 0.95,
      );
      shock.connect(slp);
      slp.connect(wg);
      wg.connect(out.input);
      shock.start(now);
      shock.stop(shockStop);
      allNodes.push(shock, slp, wg);
    }

    // 4. Majestic cosmic ringdown chord for Supernova / Star Merger
    if (isSuper) {
      const swellNotes = [220.0, 329.63, 440.0];
      swellNotes.forEach((hz, idx) => {
        const ring = ctx.createOscillator();
        ring.type = 'sine';
        ring.frequency.setValueAtTime(hz, now + 0.08);
        ring.frequency.exponentialRampToValueAtTime(hz * 0.82, now + dur);
        const rg = ctx.createGain();
        const rStop = this.scheduleEnv(
          rg.gain,
          now + 0.08,
          0.14,
          (idx === 0 ? 0.09 : 0.055) * mult,
          now + dur + 0.2,
        );
        ring.connect(rg);
        rg.connect(out.input);
        ring.start(now + 0.08);
        ring.stop(rStop);
        allNodes.push(ring, rg);
      });
    }

    this.trackNodeCleanup(sub, allNodes, (subStop - now) * 1000 + 250, release);
  }

  public playCollisionImpact(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    intensity = 1.0,
  ): void {
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastImpactMs < 95) return;
    this.lastImpactMs = nowMs;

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
}

export const spaceAudio = new SpaceAudioEngine();
