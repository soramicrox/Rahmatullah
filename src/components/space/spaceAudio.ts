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
  musicVolume: 50,
  sfxVolume: 72,
  muted: false,
};

const MASTER_CEILING = 0.8;
const MUSIC_HEADROOM = 0.56;
const SFX_HEADROOM = 0.96;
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
    // Ignore storage errors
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
  lastStepWallMs: number;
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

  private musicBus: GainNode | null = null;
  private musicSubFilter: BiquadFilterNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private musicPauseGain: GainNode | null = null;
  private musicSpaceSend: GainNode | null = null;

  private sfxBus: GainNode | null = null;
  private sfxLimiter: DynamicsCompressorNode | null = null;
  private sfxSpaceSend: GainNode | null = null;

  private spaceEchoNodes: AudioNode[] = [];
  private velvetAirBuffer: AudioBuffer | null = null;

  private settings: SpaceAudioSettings = loadPersistedSettings();
  private listeners = new Set<() => void>();

  private activeMode: SpaceAudioMode = 'select';
  private simPaused = false;
  private musicStarted = false;
  private musicRig: ActiveMusicRig | null = null;
  private retiringRigs = new Set<ActiveMusicRig>();

  private tensionLevel = 0;
  private lastTensionEventMs = 0;

  private laserNodes: LaserSynthNodes | null = null;
  private laserLastUpdateMs = 0;
  private laserWatchdogId: number | null = null;
  private rocketLoop: CleanHumLoop | null = null;
  private meteorLoop: CleanHumLoop | null = null;
  private bhLoop: BlackHoleGravityHum | null = null;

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
      tensionLevel: Number(this.tensionLevel.toFixed(2)),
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

  private boostTension(targetMin: number, add = 0.25): void {
    const nowMs = performance.now();
    this.lastTensionEventMs = nowMs;
    this.tensionLevel = clamp(Math.max(targetMin, this.tensionLevel + add), 0, 1);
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

        const masterLimiter = ctx.createDynamicsCompressor();
        masterLimiter.threshold.setValueAtTime(-3.8, now);
        masterLimiter.knee.setValueAtTime(10, now);
        masterLimiter.ratio.setValueAtTime(5, now);
        masterLimiter.attack.setValueAtTime(0.006, now);
        masterLimiter.release.setValueAtTime(0.2, now);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(
          this.settings.muted ? 0 : MASTER_CEILING,
          now,
        );
        masterGain.connect(masterLimiter);
        masterLimiter.connect(ctx.destination);
        this.masterGain = masterGain;
        this.masterLimiter = masterLimiter;

        const musicPauseGain = ctx.createGain();
        musicPauseGain.gain.setValueAtTime(this.simPaused ? 0.36 : 1.0, now);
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

        const sfxLimiter = ctx.createDynamicsCompressor();
        sfxLimiter.threshold.setValueAtTime(-3.5, now);
        sfxLimiter.knee.setValueAtTime(8, now);
        sfxLimiter.ratio.setValueAtTime(6, now);
        sfxLimiter.attack.setValueAtTime(0.004, now);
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

        this.musicSpaceSend = this.buildStereoSpaceEcho(ctx, musicBus, 0.25, 0.37, 0.3, 0.45);
        this.sfxSpaceSend = this.buildStereoSpaceEcho(ctx, sfxBus, 0.18, 0.28, 0.24, 0.32);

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
    hp.frequency.setValueAtTime(130, now);
    hp.Q.setValueAtTime(0.6, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.Q.setValueAtTime(0.55, now);

    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.setValueAtTime(delayLSec, now);
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.setValueAtTime(delayRSec, now);

    const fbLtoR = ctx.createGain();
    fbLtoR.gain.setValueAtTime(clamp(feedbackAmount, 0, 0.34), now);
    const fbRtoL = ctx.createGain();
    fbRtoL.gain.setValueAtTime(clamp(feedbackAmount, 0, 0.34), now);

    const panL = ctx.createStereoPanner();
    panL.pan.setValueAtTime(-0.65, now);
    const panR = ctx.createStereoPanner();
    panR.pan.setValueAtTime(0.65, now);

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
        b0 = 0.996 * b0 + w * 0.045;
        b1 = 0.982 * b1 + w * 0.09;
        b2 = 0.935 * b2 + w * 0.18;
        const raw = (b0 + b1 + b2) * 0.19;
        lp1 = lp1 * 0.72 + raw * 0.28;
        lp2 = lp2 * 0.72 + lp1 * 0.28;
        lp3 = lp3 * 0.7 + lp2 * 0.3;
        return clamp(lp3 * 1.55, -0.5, 0.5);
      };

      for (let i = 0; i < len; i++) {
        data[i] = step();
      }
      for (let i = 0; i < fade; i++) {
        const cont = step();
        const theta = ((i / fade) * Math.PI) / 2;
        data[i] = clamp(cont * Math.cos(theta) + data[i] * Math.sin(theta), -0.5, 0.5);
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
    const dur = Math.max(0.014, durationSec);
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
      // Ignore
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
          // Ignore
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

  public initAndEnter(): void {
    this.cancelPendingShutdown();
    this.activeMode = 'select';
    this.simPaused = false;
    this.tensionLevel = 0;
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
      this.tensionLevel = 0;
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
        paused ? 0.36 : 1.0,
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
    this.tensionLevel = 0;
  }

  public shutdown(): void {
    this.cancelPendingShutdown();
    this.musicStarted = false;
    this.simPaused = false;
    this.tensionLevel = 0;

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
  // ADAPTIVE CINEMATIC MUSIC ENGINE (Wonder <-> High-Tension Space Drama)
  // =========================================================================

  private startMusicSystem(): void {
    if (!this.ctx || !this.musicBus || this.musicStarted) return;
    this.musicStarted = true;
    this.switchMusicMode(this.activeMode, 1.3);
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

  private getThemeChords(mode: SpaceAudioMode, tense: boolean): number[][] {
    if (tense) {
      return [
        [73.42, 146.83, 220.0, 261.63, 329.63],
        [58.27, 116.54, 174.61, 220.0, 293.66],
        [98.0, 146.83, 220.0, 233.08, 293.66],
        [110.0, 164.81, 220.0, 293.66, 329.63],
      ];
    }
    if (mode === 'select') {
      return [
        [73.42, 146.83, 220.0, 277.18, 329.63],
        [69.3, 138.59, 220.0, 246.94, 329.63],
        [61.74, 123.47, 185.0, 220.0, 293.66],
        [98.0, 146.83, 220.0, 246.94, 369.99],
      ];
    }
    if (mode === 'milkyway') {
      return [
        [65.41, 130.81, 196.0, 246.94, 293.66],
        [82.41, 164.81, 196.0, 246.94, 293.66],
        [87.31, 130.81, 220.0, 261.63, 329.63],
        [98.0, 146.83, 220.0, 246.94, 329.63],
      ];
    }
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
    filter.frequency.setValueAtTime(mode === 'solar' ? 760 : 640, now);
    filter.Q.setValueAtTime(0.6, now);
    filter.connect(layerGain);

    const initialChord = this.getThemeChords(mode, false)[0];
    const pans = [0, -0.5, 0.5, -0.72, 0.72];
    const gains = [0.24, 0.13, 0.1, 0.085, 0.08];

    const voices: PadVoice[] = initialChord.map((freq, idx) => {
      const triOsc = ctx.createOscillator();
      triOsc.type = 'triangle';
      triOsc.frequency.setValueAtTime(safeFreq(freq), now);
      triOsc.detune.setValueAtTime(-6, now);

      const sawOsc = ctx.createOscillator();
      sawOsc.type = 'sawtooth';
      sawOsc.frequency.setValueAtTime(safeFreq(freq), now);
      sawOsc.detune.setValueAtTime(7, now);

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(safeFreq(idx === 0 ? freq : freq * 0.5), now);

      const triGain = ctx.createGain();
      triGain.gain.setValueAtTime(gains[idx], now);
      const sawGain = ctx.createGain();
      sawGain.gain.setValueAtTime(idx === 0 ? 0.04 : gains[idx] * 0.34, now);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(idx === 0 ? 0.16 : gains[idx] * 0.4, now);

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
      lastStepWallMs: performance.now(),
      disposed: false,
    };

    rig.schedulerId = window.setInterval(() => {
      if (!this.ctx || rig.disposed || this.pageHidden) return;
      const nowWall = performance.now();
      const dtSec = Math.min(0.5, (nowWall - rig.lastStepWallMs) / 1000);
      rig.lastStepWallMs = nowWall;

      if (this.tensionLevel > 0 && nowWall - this.lastTensionEventMs > 4500) {
        this.tensionLevel = Math.max(0, this.tensionLevel - dtSec * 0.065);
      }

      const c = this.ctx;
      const lookaheadEnd = c.currentTime + 0.35;
      const isTense = this.tensionLevel >= 0.32;
      const stepSec = isTense
        ? 0.28
        : rig.mode === 'solar'
          ? 0.4
          : rig.mode === 'select'
            ? 0.54
            : 0.62;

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
    }, 100);
    this.activeTimers.add(rig.schedulerId);

    return rig;
  }

  private scheduleMusicStep(rig: ActiveMusicRig, time: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const tense = rig.mode === 'solar' && this.tensionLevel >= 0.32;
    const chords = this.getThemeChords(rig.mode, tense);
    const chord = chords[rig.barIdx % chords.length];

    if (rig.stepIdx === 0 || (tense && rig.stepIdx === 8)) {
      const glideTc = tense ? 0.35 : 0.85;
      rig.voices.forEach((v, idx) => {
        const f = safeFreq(chord[idx]);
        v.triOsc.frequency.setTargetAtTime(f, time, glideTc);
        v.sawOsc.frequency.setTargetAtTime(f, time, glideTc);
        v.subOsc.frequency.setTargetAtTime(safeFreq(idx === 0 ? f : f * 0.5), time, glideTc);
        v.sawGain.gain.setTargetAtTime(
          idx === 0 ? (tense ? 0.08 : 0.04) : (tense ? 0.055 : 0.032),
          time,
          0.45,
        );
      });
      const baseCutoff = tense
        ? 920 + this.tensionLevel * 450
        : rig.mode === 'solar'
          ? 740
          : 600;
      const swellCutoff = baseCutoff + (rig.barIdx % 2 === 0 ? 160 : -60);
      rig.filter.frequency.setTargetAtTime(swellCutoff, time, 0.75);
    }

    if (this.settings.muted || this.settings.musicVolume <= 0) return;

    if (tense && !this.simPaused) {
      const rootBass = chord[0];
      if (rig.stepIdx % 4 === 0) {
        this.playCinematicTimpaniPulse(
          rig.layerGain,
          time,
          rootBass * 2,
          0.11 + this.tensionLevel * 0.06,
        );
      }

      const tenseOstinato = [
        [293.66, 440.0, 523.25, 440.0],
        [233.08, 349.23, 440.0, 349.23],
        [293.66, 392.0, 466.16, 392.0],
        [220.0, 329.63, 440.0, 329.63],
      ];
      const barPool = tenseOstinato[rig.barIdx % tenseOstinato.length];
      const noteF = barPool[rig.stepIdx % barPool.length];
      const isDownbeat = rig.stepIdx % 4 === 0;

      this.playUrgentPulseNote(
        rig.layerGain,
        time,
        noteF,
        isDownbeat ? 0.072 : 0.046,
        0.55,
        rig.stepIdx % 2 === 0 ? -0.25 : 0.25,
      );

      if (this.tensionLevel > 0.55 && (rig.stepIdx === 0 || rig.stepIdx === 6 || rig.stepIdx === 12)) {
        this.playFeltCelestaNote(
          rig.layerGain,
          time,
          noteF * 2,
          0.055,
          1.4,
          rig.stepIdx === 6 ? 0.42 : -0.42,
        );
      }
      return;
    }

    if (rig.mode === 'select') {
      const motifs: Record<number, {note: number; pan: number; gain: number; dur: number}> = {
        0: {note: 587.33, pan: -0.35, gain: 0.068, dur: 2.9},
        2: {note: 440.0, pan: 0.2, gain: 0.048, dur: 2.4},
        4: {note: 659.25, pan: -0.2, gain: 0.06, dur: 2.8},
        7: {note: 880.0, pan: 0.35, gain: 0.062, dur: 3.2},
        10: {note: 739.99, pan: -0.3, gain: 0.052, dur: 2.7},
        13: {note: 587.33, pan: 0.15, gain: 0.052, dur: 3.0},
      };
      const m = motifs[rig.stepIdx];
      if (m) {
        const transpose = rig.barIdx === 2 ? 0.8909 : rig.barIdx === 3 ? 0.7492 : 1.0;
        this.playFeltCelestaNote(rig.layerGain, time, m.note * transpose, m.gain, m.dur, m.pan);
      }
      if (rig.stepIdx === 0 || rig.stepIdx === 8) {
        this.playWarmBassNote(rig.layerGain, time, chord[0] * 2, 0.08, 1.8);
      }
      return;
    }

    if (rig.mode === 'milkyway') {
      const arps: Record<number, {note: number; pan: number; gain: number; dur: number}> = {
        0: {note: 392.0, pan: -0.48, gain: 0.062, dur: 3.4},
        2: {note: 493.88, pan: 0.35, gain: 0.054, dur: 3.0},
        5: {note: 587.33, pan: -0.25, gain: 0.058, dur: 3.5},
        8: {note: 659.25, pan: 0.45, gain: 0.062, dur: 3.5},
        11: {note: 523.25, pan: -0.18, gain: 0.052, dur: 3.2},
        14: {note: 783.99, pan: 0.25, gain: 0.048, dur: 3.6},
      };
      const a = arps[rig.stepIdx];
      if (a) {
        const barShift = rig.barIdx === 1 ? 1.122 : rig.barIdx === 2 ? 0.891 : 1.0;
        this.playFeltCelestaNote(rig.layerGain, time, a.note * barShift, a.gain, a.dur, a.pan);
      }
      if (rig.stepIdx === 0) {
        this.playWarmBassNote(rig.layerGain, time, chord[0] * 2, 0.08, 2.2);
      }
      return;
    }

    if (this.simPaused && rig.stepIdx % 4 !== 0) return;

    const rootBass = chord[0];
    if (rig.stepIdx === 0 || rig.stepIdx === 8) {
      this.playWarmBassNote(rig.layerGain, time, rootBass * 2, 0.095, 1.5);
    }

    const ostinatoPattern = [
      [440.0, 554.37, 659.25, 554.37, 440.0, 554.37, 659.25, 880.0],
      [369.99, 440.0, 554.37, 440.0, 369.99, 493.88, 659.25, 739.99],
      [293.66, 440.0, 554.37, 440.0, 587.33, 554.37, 440.0, 659.25],
      [329.63, 440.0, 493.88, 554.37, 659.25, 554.37, 493.88, 440.0],
    ];
    const barNotes = ostinatoPattern[rig.barIdx % ostinatoPattern.length];
    if (rig.stepIdx % 2 === 0) {
      const noteFreq = barNotes[(rig.stepIdx / 2) % barNotes.length];
      const accent = rig.stepIdx % 4 === 0 ? 0.068 : 0.048;
      const pan = (rig.stepIdx / 2) % 2 === 0 ? -0.22 : 0.22;
      this.playFeltCelestaNote(rig.layerGain, time, noteFreq, accent, 1.75, pan);
    }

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
        0.052,
        2.6,
        rig.stepIdx === 4 ? 0.38 : -0.38,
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
    overGain.gain.linearRampToValueAtTime(0.24, startTime + 0.015);
    overGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(0.5, durSec * 0.4));

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2800, startTime);
    lp.Q.setValueAtTime(0.55, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(safeGain(peakGain), startTime + 0.018);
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

    this.trackNodeCleanup(
      bodyOsc,
      [bodyOsc, overOsc, overGain, lp, env, pan],
      Math.max(300, (stopTime - ctx.currentTime) * 1000 + 200),
    );
  }

  private playUrgentPulseNote(
    dest: AudioNode,
    startTime: number,
    freq: number,
    peakGain: number,
    durSec: number,
    panVal: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(safeFreq(freq), startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, startTime);
    lp.frequency.exponentialRampToValueAtTime(420, startTime + durSec * 0.85);
    lp.Q.setValueAtTime(1.1, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(safeGain(peakGain), startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec);
    env.gain.linearRampToValueAtTime(0, startTime + durSec + 0.025);

    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(safePan(panVal), startTime);

    osc.connect(lp);
    lp.connect(env);
    env.connect(pan);
    pan.connect(dest);

    const stopTime = startTime + durSec + 0.04;
    osc.start(startTime);
    osc.stop(stopTime);
    this.trackNodeCleanup(
      osc,
      [osc, lp, env, pan],
      Math.max(250, (stopTime - ctx.currentTime) * 1000 + 180),
    );
  }

  private playCinematicTimpaniPulse(
    dest: AudioNode,
    startTime: number,
    freq: number,
    peakGain: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(safeFreq(freq * 1.15), startTime);
    osc.frequency.exponentialRampToValueAtTime(safeFreq(freq * 0.65), startTime + 0.25);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(460, startTime);
    lp.frequency.exponentialRampToValueAtTime(130, startTime + 0.45);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(safeGain(peakGain), startTime + 0.016);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.55);
    env.gain.linearRampToValueAtTime(0, startTime + 0.58);

    osc.connect(lp);
    lp.connect(env);
    env.connect(dest);

    const stopTime = startTime + 0.6;
    osc.start(startTime);
    osc.stop(stopTime);
    this.trackNodeCleanup(
      osc,
      [osc, lp, env],
      Math.max(250, (stopTime - ctx.currentTime) * 1000 + 180),
    );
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
    lp.frequency.setValueAtTime(340, startTime);
    lp.Q.setValueAtTime(0.65, startTime);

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

  private computeSpatial(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    refDist = 160,
    minGain = 0.05,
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
    const cutoff = clamp(12000 / (1 + dist / (refDist * 1.65)), 700, 12000);
    const m = camera.matrixWorld?.elements;
    const pan =
      dist > 0.001 && m
        ? safePan((dx * m[0] + dy * m[1] + dz * m[2]) / dist)
        : 0;
    return {gain, pan, cutoff};
  }

  private createSfxOut(
    spatial: {gain: number; pan: number; cutoff: number},
    spaceSendLevel = 0.28,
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
      wet.gain.setValueAtTime(clamp(options?.spaceWet ?? 0, 0, 0.55), t0);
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
      hg.gain.linearRampToValueAtTime(safeGain(peakGain * 0.4), t0 + (options?.attackSec ?? 0.01));
      hg.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec * 0.72);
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

  public playEnter(): void {
    if (this.isSfxSilent()) return;
    const notes = [293.66, 440.0, 554.37, 659.25];
    notes.forEach((f, idx) => {
      this.playGlassTone(f * 0.97, f, idx === 0 ? 0.11 : 0.068, 1.4, {
        type: idx === 0 ? 'triangle' : 'sine',
        attackSec: 0.05 + idx * 0.03,
        delaySec: idx * 0.055,
        spaceWet: 0.36,
      });
    });
  }

  public playMenuClick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;
    this.playGlassTone(860, 1240, 0.06, 0.055, {
      harmonicRatio: 2,
      spaceWet: 0.1,
    });
  }

  public playUiTabSwitch(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;
    this.playGlassTone(587.33, 587.33, 0.052, 0.065, {spaceWet: 0.12});
    this.playGlassTone(880.0, 880.0, 0.052, 0.088, {delaySec: 0.032, spaceWet: 0.16});
  }

  public playUiAccordion(open: boolean): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;
    this.playGlassTone(open ? 420 : 660, open ? 700 : 410, 0.052, 0.085, {
      spaceWet: 0.12,
    });
  }

  public playUiToggle(enabled: boolean): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;
    this.playGlassTone(enabled ? 520 : 640, enabled ? 880 : 390, 0.06, 0.095, {
      harmonicRatio: enabled ? 1.5 : undefined,
      spaceWet: 0.14,
    });
  }

  public playToolSelect(tool: string): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;

    if (tool === 'laser') {
      this.playGlassTone(360, 880, 0.068, 0.13, {type: 'triangle', harmonicRatio: 2, spaceWet: 0.2});
    } else if (tool === 'collide') {
      this.playGlassTone(290, 145, 0.075, 0.12, {type: 'triangle', spaceWet: 0.16});
    } else if (tool === 'force') {
      this.playGlassTone(320, 560, 0.065, 0.12, {type: 'triangle', spaceWet: 0.18});
    } else if (tool === 'add') {
      this.playGlassTone(440, 660, 0.065, 0.13, {harmonicRatio: 1.5, spaceWet: 0.2});
    } else if (tool === 'explode') {
      this.playGlassTone(190, 340, 0.07, 0.12, {type: 'triangle', spaceWet: 0.18});
    } else if (tool === 'delete') {
      this.playGlassTone(520, 230, 0.06, 0.11, {spaceWet: 0.14});
    } else if (tool === 'rocket') {
      this.playGlassTone(440, 880, 0.065, 0.13, {type: 'triangle', spaceWet: 0.18});
    } else {
      this.playGlassTone(660, 780, 0.055, 0.075, {spaceWet: 0.14});
    }
  }

  public playPresetSelect(category: 'scenario' | 'variant' | 'blackhole' = 'variant'): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMenuMs < 45 || this.isSfxSilent()) return;
    this.lastMenuMs = nowMs;

    if (category === 'blackhole') {
      this.playGlassTone(190, 84, 0.095, 0.28, {type: 'triangle', spaceWet: 0.28});
      return;
    }
    const base = category === 'scenario' ? 440 : 587.33;
    this.playGlassTone(base, base, 0.055, 0.12, {spaceWet: 0.16});
    this.playGlassTone(base * 1.5, base * 1.5, 0.055, 0.16, {
      delaySec: 0.04,
      spaceWet: 0.22,
    });
  }

  public playSliderTick(normalized01 = 0.5): void {
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastSliderMs < 110) return;
    this.lastSliderMs = nowMs;

    const n = clamp(normalized01, 0, 1);
    this.playGlassTone(440 + n * 420, 440 + n * 420, 0.028, 0.036, {
      attackSec: 0.008,
    });
  }

  public playBlockedAction(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(240, 160, 0.072, 0.16, {type: 'triangle'});
  }

  public playTogglePanel(open: boolean): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(open ? 440 : 660, open ? 740 : 410, 0.055, 0.1, {
      type: 'triangle',
      spaceWet: 0.16,
    });
  }

  public playModeSwitch(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(329.63, 440.0, 0.068, 0.36, {attackSec: 0.045, spaceWet: 0.3});
    this.playGlassTone(493.88, 659.25, 0.058, 0.4, {
      attackSec: 0.05,
      delaySec: 0.045,
      spaceWet: 0.34,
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
      lp.frequency.setValueAtTime(200, now);
      lp.frequency.exponentialRampToValueAtTime(1650, now + 0.78);
      lp.Q.setValueAtTime(0.85, now);
      const g = ctx.createGain();
      const stopT = this.scheduleEnv(g.gain, now, 0.18, 0.2, now + 0.98);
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
      this.playGlassTone(f * 0.72, f, 0.068 - idx * 0.008, 1.15, {
        attackSec: 0.12,
        delaySec: idx * 0.03,
        spaceWet: 0.34,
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
    this.playGlassTone(base, base, 0.06, 0.2, {spaceWet: 0.24});
    this.playGlassTone(base * 1.5, base * 1.5, 0.048, 0.28, {
      delaySec: 0.035,
      spaceWet: 0.28,
    });
  }

  public playCameraTargetLock(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(640, 980, 0.055, 0.11, {harmonicRatio: 1.5, spaceWet: 0.2});
  }

  public playCameraUnfollow(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(540, 330, 0.05, 0.12, {spaceWet: 0.14});
  }

  public playSurfaceView(entering: boolean): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(entering ? 440 : 293.66, entering ? 220 : 523.25, 0.068, 0.34, {
      attackSec: 0.04,
      harmonicRatio: 1.5,
      spaceWet: 0.26,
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
      0.025,
      0.075,
      {attackSec: 0.015, spaceWet: 0.08},
    );
  }

  public playReset(): void {
    this.tensionLevel = 0;
    if (this.isSfxSilent()) return;
    [587.33, 440.0, 293.66].forEach((f, idx) => {
      this.playGlassTone(f, f, 0.058, 0.22, {delaySec: idx * 0.045, spaceWet: 0.22});
    });
  }

  public playCenterCamera(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(370, 555, 0.055, 0.16, {spaceWet: 0.2});
  }

  public playPauseResume(isPlaying: boolean): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(isPlaying ? 340 : 510, isPlaying ? 520 : 320, 0.058, 0.13, {
      type: 'triangle',
      spaceWet: 0.14,
    });
  }

  public playRewindStep(continuous = false): void {
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastRewindMs < (continuous ? 160 : 80)) return;
    this.lastRewindMs = nowMs;

    this.playGlassTone(continuous ? 520 : 620, continuous ? 360 : 420, 0.036, 0.065);
  }

  public playSpawnObject(
    kind: string,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;

    if (kind === 'blackhole') {
      this.boostTension(0.82, 0.5);
      if (this.isSfxSilent()) return;

      const spatial = this.computeSpatial(worldPos, camera, 320, 0.42);
      const out = this.createSfxOut(spatial, 0.42);
      if (!out) return;

      this.duckMusic(0.45, 700, 1.4);
      const now = ctx.currentTime + 0.008;

      if (this.velvetAirBuffer) {
        const vac = ctx.createBufferSource();
        vac.buffer = this.velvetAirBuffer;
        const vlp = ctx.createBiquadFilter();
        vlp.type = 'lowpass';
        vlp.frequency.setValueAtTime(160, now);
        vlp.frequency.exponentialRampToValueAtTime(1100, now + 0.16);
        const vg = ctx.createGain();
        const vStop = this.scheduleEnv(vg.gain, now, 0.08, 0.25, now + 0.22);
        vac.connect(vlp);
        vlp.connect(vg);
        vg.connect(out.input);
        vac.start(now);
        vac.stop(vStop);
        this.trackNodeCleanup(vac, [vac, vlp, vg], 400);
      }

      const dropT = now + 0.12;
      const brass1 = ctx.createOscillator();
      brass1.type = 'sawtooth';
      brass1.frequency.setValueAtTime(110, dropT);
      brass1.frequency.exponentialRampToValueAtTime(55, dropT + 1.2);

      const brass2 = ctx.createOscillator();
      brass2.type = 'sawtooth';
      brass2.frequency.setValueAtTime(110.8, dropT);
      brass2.frequency.exponentialRampToValueAtTime(55.4, dropT + 1.2);

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(98, dropT);
      sub.frequency.exponentialRampToValueAtTime(34, dropT + 1.3);

      const blp = ctx.createBiquadFilter();
      blp.type = 'lowpass';
      blp.frequency.setValueAtTime(680, dropT);
      blp.frequency.exponentialRampToValueAtTime(115, dropT + 1.3);
      blp.Q.setValueAtTime(1.1, dropT);

      const bg = ctx.createGain();
      const bStop = this.scheduleEnv(bg.gain, dropT, 0.035, 0.36, dropT + 1.45);

      brass1.connect(blp);
      brass2.connect(blp);
      sub.connect(blp);
      blp.connect(bg);
      bg.connect(out.input);

      brass1.start(dropT);
      brass2.start(dropT);
      sub.start(dropT);
      brass1.stop(bStop);
      brass2.stop(bStop);
      sub.stop(bStop);

      this.trackNodeCleanup(
        sub,
        [brass1, brass2, sub, blp, bg, ...out.nodes],
        (bStop - now) * 1000 + 220,
      );
      return;
    }

    if (this.isSfxSilent()) return;

    if (kind === 'sun') {
      this.boostTension(0.2, 0.15);
      this.playGlassTone(146.83, 293.66, 0.095, 0.55, {type: 'triangle', spaceWet: 0.32});
      this.playGlassTone(440.0, 587.33, 0.065, 0.65, {delaySec: 0.04, spaceWet: 0.36});
      return;
    }

    const baseHz = kind === 'moon' || kind === 'asteroid' ? 622.25 : 392.0;
    this.playGlassTone(baseHz * 0.72, baseHz, 0.075, 0.28, {
      type: 'triangle',
      harmonicRatio: 1.5,
      spaceWet: 0.25,
    });
  }

  public playAddMoon(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(523.25, 523.25, 0.055, 0.16, {spaceWet: 0.2});
    this.playGlassTone(783.99, 783.99, 0.055, 0.24, {delaySec: 0.055, spaceWet: 0.24});
  }

  public playDeleteBody(): void {
    if (this.isSfxSilent()) return;
    this.playGlassTone(500, 140, 0.075, 0.22, {type: 'triangle', spaceWet: 0.18});
  }

  public playLaunchPlanetImpact(): void {
    this.boostTension(0.45, 0.25);
    const ctx = this.ensureContext(false);
    if (!ctx || this.isSfxSilent()) return;
    const out = this.createSfxOut({gain: 1, pan: 0, cutoff: 8000}, 0.28);
    if (!out) return;
    const now = ctx.currentTime + 0.008;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.42);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.42);
    const g = ctx.createGain();
    const stopT = this.scheduleEnv(g.gain, now, 0.025, 0.24, now + 0.48);
    osc.connect(lp);
    lp.connect(g);
    g.connect(out.input);
    osc.start(now);
    osc.stop(stopT);
    this.trackNodeCleanup(osc, [osc, lp, g, ...out.nodes], 750);
  }

  public playForcePush(
    powerMult = 1.0,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    this.boostTension(0.25, 0.12);
    const ctx = this.ensureContext(false);
    if (!ctx || this.isSfxSilent()) return;
    const spatial = this.computeSpatial(worldPos, camera, 180, 0.24);
    const out = this.createSfxOut(spatial, 0.28);
    if (!out) return;

    const now = ctx.currentTime + 0.008;
    const mult = clamp(Math.sqrt(Math.max(0.2, powerMult)), 0.7, 1.35);
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(safeFreq(380 * mult), now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.34);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now);

    const g = ctx.createGain();
    const stopT = this.scheduleEnv(g.gain, now, 0.018, 0.2 * mult, now + 0.38);
    osc.connect(lp);
    lp.connect(g);
    g.connect(out.input);
    osc.start(now);
    osc.stop(stopT);
    this.trackNodeCleanup(osc, [osc, lp, g, ...out.nodes], 650);
  }

  public playPlanetSplit(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    this.boostTension(0.68, 0.35);
    this.playDestruction('large_planet', worldPos, camera, 1.05);
  }

  public startLaser(color: 'blue' | 'red', powerMult = 1.0): void {
    if (color === 'red') {
      this.boostTension(0.45, 0.2);
    }
    if (this.isSfxSilent()) {
      this.stopLaser();
      return;
    }
    this.laserLastUpdateMs = performance.now();
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxBus) return;
    if (this.laserNodes) return;

    const now = ctx.currentTime;
    const baseHz = color === 'blue' ? 235 : 122;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(color === 'blue' ? 1400 : 950, now);
    filter.Q.setValueAtTime(1.2, now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(0, now);

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0, now);
    this.smoothParam(outGain.gain, 0.28 * clamp(Math.sqrt(powerMult), 0.7, 1.35), now, 0.05);

    filter.connect(panner);
    panner.connect(outGain);
    outGain.connect(this.sfxBus);

    const carrier1 = ctx.createOscillator();
    carrier1.type = color === 'red' ? 'sawtooth' : 'triangle';
    carrier1.frequency.setValueAtTime(baseHz, now);

    const carrier2 = ctx.createOscillator();
    carrier2.type = 'sine';
    carrier2.frequency.setValueAtTime(baseHz * 2.006, now);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(baseHz * 0.5, now);

    const arcModOsc = ctx.createOscillator();
    arcModOsc.type = 'sine';
    arcModOsc.frequency.setValueAtTime(color === 'red' ? 36 : 24, now);
    const arcModGain = ctx.createGain();
    arcModGain.gain.setValueAtTime(0, now);

    arcModOsc.connect(arcModGain);
    arcModGain.connect(carrier2.frequency);

    const arcGain = ctx.createGain();
    arcGain.gain.setValueAtTime(0.42, now);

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
    if (hitting && color === 'red') {
      this.boostTension(0.55, 0.04);
    }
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
      ? this.computeSpatial(hitPos, camera, 160, 0.16)
      : {gain: 0.78, pan: 0, cutoff: 11000};

    const pScale = clamp(Math.sqrt(Math.max(0.4, powerMult)), 0.7, 1.35);
    const baseHz = color === 'blue' ? 235 : 122;
    const pitchMod =
      hitting && targetKind === 'blackhole'
        ? 0.74
        : hitting && targetKind === 'sun'
          ? 1.2
          : hitting
            ? 1.08
            : 1.0;

    this.setTargetSmooth(nodes.panner.pan, spatial.pan, now, 0.05);
    this.setTargetSmooth(nodes.outGain.gain, spatial.gain * 0.3 * pScale, now, 0.05);
    this.setTargetSmooth(nodes.carrier1.frequency, baseHz * pitchMod, now, 0.06, true);
    this.setTargetSmooth(nodes.carrier2.frequency, baseHz * 2.006 * pitchMod, now, 0.06, true);
    this.setTargetSmooth(nodes.subOsc.frequency, baseHz * 0.5 * pitchMod, now, 0.06, true);

    const targetCutoff = Math.min(
      spatial.cutoff,
      (color === 'blue' ? 1450 : 980) * (hitting ? 1.7 : 0.9),
    );
    this.setTargetSmooth(nodes.filter.frequency, targetCutoff, now, 0.06, true);
    this.setTargetSmooth(nodes.arcModGain.gain, hitting ? 68 * pScale : 0, now, 0.05);
    this.setTargetSmooth(nodes.arcGain.gain, hitting ? 0.65 : 0.3, now, 0.05);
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

  public playRocketLaunch(variant: 'explorer' | 'small_destroyer' | 'nuclear'): void {
    if (variant === 'nuclear') {
      this.boostTension(0.7, 0.35);
    } else if (variant === 'small_destroyer') {
      this.boostTension(0.4, 0.18);
    }

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxBus || this.isSfxSilent()) return;
    const now = ctx.currentTime + 0.008;

    if (variant === 'nuclear') {
      this.playGlassTone(880, 880, 0.065, 0.09, {spaceWet: 0.15});
      this.playGlassTone(1174.66, 1174.66, 0.065, 0.11, {delaySec: 0.09, spaceWet: 0.18});
    }

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(variant === 'nuclear' ? 85 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(variant === 'nuclear' ? 230 : 340, now + 0.38);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, now);

    const g = ctx.createGain();
    const stopT = this.scheduleEnv(g.gain, now, 0.03, 0.2, now + 0.52);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    if (this.sfxSpaceSend) g.connect(this.sfxSpaceSend);
    osc.start(now);
    osc.stop(stopT);
    this.trackNodeCleanup(osc, [osc, lp, g], 750);
  }

  public updateRocketPropulsion(
    active: boolean,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    this.updateHumLoop('rocket', active, 108, 162, 380, 0.095, worldPos, camera);
  }

  public playMeteorLaunch(
    kind: 'stone' | 'iron' | 'ice' | 'comet',
    size: 'small' | 'medium' | 'large' | 'giant',
  ): void {
    if (size === 'large' || size === 'giant') {
      this.boostTension(0.5, 0.25);
    }
    if (this.isSfxSilent()) return;
    const weight =
      size === 'giant' ? 1.3 : size === 'large' ? 1.15 : size === 'medium' ? 1.0 : 0.85;
    this.playGlassTone(190 / weight, 360, 0.09, 0.32, {
      type: 'sawtooth',
      spaceWet: 0.25,
    });
    if (kind === 'ice' || kind === 'comet') {
      this.playGlassTone(980, 580, 0.05, 0.28, {delaySec: 0.02, spaceWet: 0.28});
    }
  }

  public updateMeteorRush(
    active: boolean,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    this.updateHumLoop('meteor', active, 78, 117, 250, 0.075, worldPos, camera);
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

    const spatial = this.computeSpatial(worldPos, camera, 110, 0.0);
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
      g2.gain.setValueAtTime(0.4, now);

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

  public updateBlackHoleSuction(
    tidalIntensity: number,
    horizonProximity: number,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
  ): void {
    if (this.simPaused) {
      this.stopBlackHoleLoop();
      return;
    }
    const tidal = clamp(tidalIntensity, 0, 1);
    const horizon = clamp(horizonProximity, 0, 1);

    if (tidal > 0.16 || horizon > 0.16) {
      this.boostTension(0.42 + horizon * 0.48, 0.04);
    }

    if (this.isSfxSilent() || (tidal < 0.04 && horizon < 0.04)) {
      this.stopBlackHoleLoop();
      return;
    }

    const spatial = this.computeSpatial(worldPos, camera, 180, 0.04);
    const targetLevel = spatial.gain * (0.12 * tidal + 0.18 * horizon);
    if (targetLevel < 0.015) {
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
      filter.frequency.setValueAtTime(280, now);
      filter.Q.setValueAtTime(0.7, now);

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(55, now);

      const fifthOsc = ctx.createOscillator();
      fifthOsc.type = 'triangle';
      fifthOsc.frequency.setValueAtTime(82.4, now);

      const shimmerOsc = ctx.createOscillator();
      shimmerOsc.type = 'sawtooth';
      shimmerOsc.frequency.setValueAtTime(110, now);

      const swellGain = ctx.createGain();
      swellGain.gain.setValueAtTime(0.75, now);

      const swellLfo = ctx.createOscillator();
      swellLfo.type = 'sine';
      swellLfo.frequency.setValueAtTime(0.45, now);

      const swellDepth = ctx.createGain();
      swellDepth.gain.setValueAtTime(0.24, now);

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
    this.setTargetSmooth(loop.outGain.gain, clamp(targetLevel, 0, 0.28), now, 0.1);
    this.setTargetSmooth(loop.subOsc.frequency, 55 - horizon * 10, now, 0.12, true);
    this.setTargetSmooth(loop.fifthOsc.frequency, 82.4 - horizon * 15, now, 0.12, true);
    this.setTargetSmooth(loop.shimmerOsc.frequency, 110 - horizon * 20, now, 0.12, true);
    this.setTargetSmooth(loop.filter.frequency, 220 + horizon * 240, now, 0.12, true);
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
    this.boostTension(0.75, 0.3);
    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBhSwallowMs < 180 || this.activeSfxCount >= MAX_CONCURRENT_SFX) return;
    this.lastBhSwallowMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const spatial = this.computeSpatial(worldPos, camera, 640, 0.45);
    const out = this.createSfxOut(spatial, 0.38);
    if (!out) return;

    this.duckMusic(0.55, 520, 1.2);
    const now = ctx.currentTime + 0.008;
    const boost = clamp(Math.sqrt(Math.max(4, radius) / 12), 0.88, 1.3);

    this.activeSfxCount += 1;
    let freed = false;
    const release = () => {
      if (!freed) {
        freed = true;
        this.activeSfxCount = Math.max(0, this.activeSfxCount - 1);
      }
    };

    const pull = ctx.createOscillator();
    pull.type = 'sawtooth';
    pull.frequency.setValueAtTime(340, now);
    pull.frequency.exponentialRampToValueAtTime(52, now + 0.45);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now + 0.05);
    sub.frequency.exponentialRampToValueAtTime(32, now + 1.25);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now);
    lp.frequency.exponentialRampToValueAtTime(110, now + 0.85);
    lp.Q.setValueAtTime(1.2, now);

    const pg = ctx.createGain();
    const pStop = this.scheduleEnv(pg.gain, now, 0.025, 0.28 * boost, now + 0.55);

    const sg = ctx.createGain();
    const sStop = this.scheduleEnv(sg.gain, now + 0.05, 0.035, 0.4 * boost, now + 1.4);

    pull.connect(lp);
    lp.connect(pg);
    pg.connect(out.input);
    sub.connect(sg);
    sg.connect(out.input);

    pull.start(now);
    pull.stop(pStop);
    sub.start(now + 0.05);
    sub.stop(sStop);

    this.trackNodeCleanup(
      sub,
      [pull, sub, lp, pg, sg, ...out.nodes],
      (sStop - now) * 1000 + 220,
      release,
    );
  }

  public playBlackHoleMerger(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    radius = 28,
  ): void {
    this.boostTension(1.0, 0.6);
    if (this.isSfxSilent()) return;
    const ctx = this.ensureContext(false);
    if (!ctx) return;

    const spatial = this.computeSpatial(worldPos, camera, 1200, 0.72);
    const out = this.createSfxOut(spatial, 0.48);
    if (!out) return;

    this.duckMusic(0.35, 1100, 2.0);
    const now = ctx.currentTime + 0.008;
    const scale = clamp(Math.sqrt(Math.max(10, radius) / 26), 0.92, 1.3);

    const chirp = ctx.createOscillator();
    chirp.type = 'triangle';
    chirp.frequency.setValueAtTime(75, now);
    chirp.frequency.exponentialRampToValueAtTime(340, now + 0.58);
    const clp = ctx.createBiquadFilter();
    clp.type = 'lowpass';
    clp.frequency.setValueAtTime(980, now);
    const cg = ctx.createGain();
    const chirpStop = this.scheduleEnv(cg.gain, now, 0.07, 0.34 * scale, now + 0.62);
    chirp.connect(clp);
    clp.connect(cg);
    cg.connect(out.input);
    chirp.start(now);
    chirp.stop(chirpStop);

    const hitT = now + 0.55;
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110, hitT);
    boom.frequency.exponentialRampToValueAtTime(28, hitT + 2.2);
    const bg = ctx.createGain();
    const boomStop = this.scheduleEnv(bg.gain, hitT, 0.03, 0.48 * scale, hitT + 2.55);
    boom.connect(bg);
    bg.connect(out.input);
    boom.start(hitT);
    boom.stop(boomStop);

    const brass = ctx.createOscillator();
    brass.type = 'sawtooth';
    brass.frequency.setValueAtTime(155, hitT);
    brass.frequency.exponentialRampToValueAtTime(52, hitT + 1.8);
    const brLp = ctx.createBiquadFilter();
    brLp.type = 'lowpass';
    brLp.frequency.setValueAtTime(780, hitT);
    brLp.frequency.exponentialRampToValueAtTime(110, hitT + 1.8);
    const brg = ctx.createGain();
    const brassStop = this.scheduleEnv(brg.gain, hitT, 0.03, 0.24 * scale, hitT + 2.1);
    brass.connect(brLp);
    brLp.connect(brg);
    brg.connect(out.input);
    brass.start(hitT);
    brass.stop(brassStop);

    const allNodes: AudioNode[] = [
      chirp, clp, cg, boom, bg, brass, brLp, brg, ...out.nodes,
    ];

    if (this.velvetAirBuffer) {
      const wave = ctx.createBufferSource();
      wave.buffer = this.velvetAirBuffer;
      const wlp = ctx.createBiquadFilter();
      wlp.type = 'lowpass';
      wlp.frequency.setValueAtTime(1600, hitT);
      wlp.frequency.exponentialRampToValueAtTime(130, hitT + 2.3);
      const wg = ctx.createGain();
      const wStop = this.scheduleEnv(wg.gain, hitT, 0.035, 0.34 * scale, hitT + 2.45);
      wave.connect(wlp);
      wlp.connect(wg);
      wg.connect(out.input);
      wave.start(hitT);
      wave.stop(wStop);
      allNodes.push(wave, wlp, wg);
    }

    this.trackNodeCleanup(boom, allNodes, (boomStop - now) * 1000 + 260);
  }

  public playDestruction(
    scale: DestructionScale,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    intensity = 1.0,
  ): void {
    const isSuper = scale === 'supernova' || scale === 'star_merger';
    const isLarge = isSuper || scale === 'large_planet';
    const isNuclear = scale === 'rocket_nuclear';
    const isMeteor = scale === 'meteor_impact';
    const isPlanetHit = scale === 'small_planet' || scale === 'planet_impact';

    if (isSuper) this.boostTension(0.95, 0.55);
    else if (isLarge || isNuclear) this.boostTension(0.75, 0.38);
    else if (isPlanetHit || isMeteor) this.boostTension(0.45, 0.22);
    else if (scale !== 'rocket_explorer') this.boostTension(0.24, 0.1);

    if (this.isSfxSilent()) return;
    const nowMs = performance.now();
    if (nowMs - this.lastExplosionMs < 75 || this.activeSfxCount >= MAX_CONCURRENT_SFX) {
      return;
    }
    this.lastExplosionMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx) return;

    const refDist = isSuper ? 1250 : isLarge ? 850 : isPlanetHit || isNuclear ? 520 : 220;
    const minGain = isSuper ? 0.78 : isLarge ? 0.64 : isPlanetHit || isNuclear ? 0.48 : 0.24;
    const spatial = this.computeSpatial(worldPos, camera, refDist, minGain);
    const out = this.createSfxOut(spatial, isSuper ? 0.55 : isLarge ? 0.42 : 0.28);
    if (!out) return;

    if (scale === 'rocket_explorer') {
      this.playGlassTone(540, 820, 0.08, 0.26, {harmonicRatio: 1.5, spaceWet: 0.25});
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
    const mult = clamp(intensity, 0.8, 1.35);

    if (isSuper) this.duckMusic(0.38, 1100, 2.0);
    else if (isLarge || isNuclear) this.duckMusic(0.48, 700, 1.5);
    else if (isPlanetHit || isMeteor) this.duckMusic(0.62, 420, 1.1);

    if (isSuper) {
      const allNodes: AudioNode[] = [...out.nodes];

      if (this.velvetAirBuffer) {
        const vac = ctx.createBufferSource();
        vac.buffer = this.velvetAirBuffer;
        const vlp = ctx.createBiquadFilter();
        vlp.type = 'lowpass';
        vlp.frequency.setValueAtTime(180, now);
        vlp.frequency.exponentialRampToValueAtTime(1600, now + 0.17);
        const vg = ctx.createGain();
        const vStop = this.scheduleEnv(vg.gain, now, 0.08, 0.28 * mult, now + 0.2);
        vac.connect(vlp);
        vlp.connect(vg);
        vg.connect(out.input);
        vac.start(now);
        vac.stop(vStop);
        allNodes.push(vac, vlp, vg);
      }

      const blastT = now + 0.14;
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(118, blastT);
      sub.frequency.exponentialRampToValueAtTime(26, blastT + 2.4);
      const sg = ctx.createGain();
      const subStop = this.scheduleEnv(sg.gain, blastT, 0.025, 0.5 * mult, blastT + 2.85);
      sub.connect(sg);
      sg.connect(out.input);
      sub.start(blastT);
      sub.stop(subStop);
      allNodes.push(sub, sg);

      const br1 = ctx.createOscillator();
      br1.type = 'sawtooth';
      br1.frequency.setValueAtTime(185, blastT);
      br1.frequency.exponentialRampToValueAtTime(42, blastT + 1.8);
      const br2 = ctx.createOscillator();
      br2.type = 'sawtooth';
      br2.frequency.setValueAtTime(186.5, blastT);
      br2.frequency.exponentialRampToValueAtTime(42.4, blastT + 1.8);
      const brLp = ctx.createBiquadFilter();
      brLp.type = 'lowpass';
      brLp.frequency.setValueAtTime(1300, blastT);
      brLp.frequency.exponentialRampToValueAtTime(110, blastT + 2.1);
      const brg = ctx.createGain();
      const brStop = this.scheduleEnv(brg.gain, blastT, 0.02, 0.28 * mult, blastT + 2.3);
      br1.connect(brLp);
      br2.connect(brLp);
      brLp.connect(brg);
      brg.connect(out.input);
      br1.start(blastT);
      br2.start(blastT);
      br1.stop(brStop);
      br2.stop(brStop);
      allNodes.push(br1, br2, brLp, brg);

      if (this.velvetAirBuffer) {
        const plasma = ctx.createBufferSource();
        plasma.buffer = this.velvetAirBuffer;
        const plp = ctx.createBiquadFilter();
        plp.type = 'lowpass';
        plp.frequency.setValueAtTime(2300, blastT);
        plp.frequency.exponentialRampToValueAtTime(140, blastT + 2.7);
        const pg = ctx.createGain();
        const pStop = this.scheduleEnv(pg.gain, blastT, 0.028, 0.36 * mult, blastT + 2.9);
        plasma.connect(plp);
        plp.connect(pg);
        pg.connect(out.input);
        plasma.start(blastT);
        plasma.stop(pStop);
        allNodes.push(plasma, plp, pg);
      }

      const choir = [220.0, 329.63, 440.0, 554.37];
      choir.forEach((hz, idx) => {
        const r = ctx.createOscillator();
        r.type = idx % 2 === 0 ? 'sine' : 'triangle';
        r.frequency.setValueAtTime(hz, blastT + 0.12);
        r.frequency.exponentialRampToValueAtTime(hz * 0.94, blastT + 2.9);
        const rg = ctx.createGain();
        const rStop = this.scheduleEnv(
          rg.gain,
          blastT + 0.12,
          0.22,
          (idx === 0 ? 0.11 : 0.065) * mult,
          blastT + 3.05,
        );
        r.connect(rg);
        rg.connect(out.input);
        r.start(blastT + 0.12);
        r.stop(rStop);
        allNodes.push(r, rg);
      });

      this.trackNodeCleanup(sub, allNodes, (subStop - now) * 1000 + 260, release);
      return;
    }

    if (isNuclear) {
      const allNodes: AudioNode[] = [...out.nodes];
      const trig = ctx.createOscillator();
      trig.type = 'sine';
      trig.frequency.setValueAtTime(1180, now);
      const tg = ctx.createGain();
      const tStop = this.scheduleEnv(tg.gain, now, 0.008, 0.14, now + 0.055);
      trig.connect(tg);
      tg.connect(out.input);
      trig.start(now);
      trig.stop(tStop);
      allNodes.push(trig, tg);

      const detT = now + 0.07;
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(135, detT);
      sub.frequency.exponentialRampToValueAtTime(28, detT + 1.5);
      const sg = ctx.createGain();
      const subStop = this.scheduleEnv(sg.gain, detT, 0.018, 0.48 * mult, detT + 1.85);
      sub.connect(sg);
      sg.connect(out.input);
      sub.start(detT);
      sub.stop(subStop);
      allNodes.push(sub, sg);

      const punch = ctx.createOscillator();
      punch.type = 'sawtooth';
      punch.frequency.setValueAtTime(240, detT);
      punch.frequency.exponentialRampToValueAtTime(48, detT + 0.9);
      const plp = ctx.createBiquadFilter();
      plp.type = 'lowpass';
      plp.frequency.setValueAtTime(1250, detT);
      plp.frequency.exponentialRampToValueAtTime(130, detT + 1.1);
      const pg = ctx.createGain();
      const pStop = this.scheduleEnv(pg.gain, detT, 0.015, 0.28 * mult, detT + 1.25);
      punch.connect(plp);
      plp.connect(pg);
      pg.connect(out.input);
      punch.start(detT);
      punch.stop(pStop);
      allNodes.push(punch, plp, pg);

      if (this.velvetAirBuffer) {
        const blast = ctx.createBufferSource();
        blast.buffer = this.velvetAirBuffer;
        const blp = ctx.createBiquadFilter();
        blp.type = 'lowpass';
        blp.frequency.setValueAtTime(2100, detT);
        blp.frequency.exponentialRampToValueAtTime(140, detT + 1.75);
        const bg = ctx.createGain();
        const bStop = this.scheduleEnv(bg.gain, detT, 0.02, 0.34 * mult, detT + 1.85);
        blast.connect(blp);
        blp.connect(bg);
        bg.connect(out.input);
        blast.start(detT);
        blast.stop(bStop);
        allNodes.push(blast, blp, bg);
      }

      this.trackNodeCleanup(sub, allNodes, (subStop - now) * 1000 + 240, release);
      return;
    }

    if (isMeteor) {
      const allNodes: AudioNode[] = [...out.nodes];
      const streak = ctx.createOscillator();
      streak.type = 'triangle';
      streak.frequency.setValueAtTime(860, now);
      streak.frequency.exponentialRampToValueAtTime(140, now + 0.11);
      const stg = ctx.createGain();
      const stStop = this.scheduleEnv(stg.gain, now, 0.01, 0.22 * mult, now + 0.13);
      streak.connect(stg);
      stg.connect(out.input);
      streak.start(now);
      streak.stop(stStop);
      allNodes.push(streak, stg);

      const slamT = now + 0.08;
      const slam = ctx.createOscillator();
      slam.type = 'sine';
      slam.frequency.setValueAtTime(145, slamT);
      slam.frequency.exponentialRampToValueAtTime(34, slamT + 0.75);
      const slg = ctx.createGain();
      const slamStop = this.scheduleEnv(slg.gain, slamT, 0.014, 0.42 * mult, slamT + 0.95);
      slam.connect(slg);
      slg.connect(out.input);
      slam.start(slamT);
      slam.stop(slamStop);
      allNodes.push(slam, slg);

      if (this.velvetAirBuffer) {
        const rumble = ctx.createBufferSource();
        rumble.buffer = this.velvetAirBuffer;
        const rlp = ctx.createBiquadFilter();
        rlp.type = 'lowpass';
        rlp.frequency.setValueAtTime(1450, slamT);
        rlp.frequency.exponentialRampToValueAtTime(160, slamT + 0.85);
        const rg = ctx.createGain();
        const rStop = this.scheduleEnv(rg.gain, slamT, 0.018, 0.28 * mult, slamT + 0.92);
        rumble.connect(rlp);
        rlp.connect(rg);
        rg.connect(out.input);
        rumble.start(slamT);
        rumble.stop(rStop);
        allNodes.push(rumble, rlp, rg);
      }

      this.trackNodeCleanup(slam, allNodes, (slamStop - now) * 1000 + 220, release);
      return;
    }

    const dur = isLarge ? 1.75 : isPlanetHit ? 1.1 : 0.45;
    const subPeak = (isLarge ? 0.46 : isPlanetHit ? 0.38 : 0.28) * mult;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isLarge ? 112 : isPlanetHit ? 128 : 170, now);
    sub.frequency.exponentialRampToValueAtTime(isLarge ? 26 : isPlanetHit ? 32 : 52, now + dur * 0.8);
    const sg = ctx.createGain();
    const subStop = this.scheduleEnv(sg.gain, now, 0.014, subPeak, now + dur);
    sub.connect(sg);
    sg.connect(out.input);
    sub.start(now);
    sub.stop(subStop);

    const crunch = ctx.createOscillator();
    crunch.type = 'sawtooth';
    crunch.frequency.setValueAtTime(isLarge ? 210 : isPlanetHit ? 260 : 380, now);
    crunch.frequency.exponentialRampToValueAtTime(48, now + Math.min(0.6, dur * 0.65));
    const clp = ctx.createBiquadFilter();
    clp.type = 'lowpass';
    clp.frequency.setValueAtTime(isLarge ? 1150 : 980, now);
    clp.frequency.exponentialRampToValueAtTime(125, now + Math.min(0.75, dur * 0.75));
    const cg = ctx.createGain();
    const crunchStop = this.scheduleEnv(
      cg.gain,
      now,
      0.01,
      subPeak * 0.65,
      now + Math.min(0.9, dur * 0.78),
    );
    crunch.connect(clp);
    clp.connect(cg);
    cg.connect(out.input);
    crunch.start(now);
    crunch.stop(crunchStop);

    const allNodes: AudioNode[] = [sub, sg, crunch, clp, cg, ...out.nodes];

    if (this.velvetAirBuffer) {
      const shock = ctx.createBufferSource();
      shock.buffer = this.velvetAirBuffer;
      const slp = ctx.createBiquadFilter();
      slp.type = 'lowpass';
      slp.frequency.setValueAtTime(isLarge ? 1750 : isPlanetHit ? 1400 : 1150, now);
      slp.frequency.exponentialRampToValueAtTime(135, now + dur * 0.92);
      const wg = ctx.createGain();
      const shockStop = this.scheduleEnv(
        wg.gain,
        now,
        0.018,
        (isLarge ? 0.32 : isPlanetHit ? 0.26 : 0.2) * mult,
        now + dur * 0.95,
      );
      shock.connect(slp);
      slp.connect(wg);
      wg.connect(out.input);
      shock.start(now);
      shock.stop(shockStop);
      allNodes.push(shock, slp, wg);
    }

    this.trackNodeCleanup(sub, allNodes, (subStop - now) * 1000 + 240, release);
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
