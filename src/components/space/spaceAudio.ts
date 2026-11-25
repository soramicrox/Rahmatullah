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

// Master safety ceiling <= 70% even at 100% sliders
const MASTER_CEILING_GAIN = 0.68;
const MUSIC_HEADROOM = 0.56;
const SFX_HEADROOM = 0.84;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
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
    // Ignore storage quota or private browsing errors
  }
}

interface MusicLayerState {
  gain: GainNode;
  stopNodes: Array<{stop: () => void; disconnect: () => void}>;
  timers: number[];
}

interface LaserLoopNodes {
  outGain: GainNode;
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
  panner: StereoPannerNode;
  filter: BiquadFilterNode;
  noise: AudioBufferSourceNode;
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
  lfoGain: GainNode;
}

class SpaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicPauseGain: GainNode | null = null;
  private sfxDryBus: GainNode | null = null;
  private sfxReverbSend: GainNode | null = null;
  private convolver: ConvolverNode | null = null;

  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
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

  // Throttle timestamps (ms) so bursts never clip or distort
  private lastZoomSfxMs = 0;
  private lastHoverSelectMs = 0;
  private lastMenuSfxMs = 0;
  private lastImpactSfxMs = 0;
  private lastExplosionSfxMs = 0;
  private lastBhSwallowMs = 0;
  private activeOneShots = 0;

  public getSettings(): SpaceAudioSettings {
    return this.settings;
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

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        // Safety limiter + soft-clip wave shaper -> destination
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-11, ctx.currentTime);
        compressor.knee.setValueAtTime(14, ctx.currentTime);
        compressor.ratio.setValueAtTime(10, ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, ctx.currentTime);
        compressor.release.setValueAtTime(0.18, ctx.currentTime);

        const safetyShaper = ctx.createWaveShaper();
        safetyShaper.curve = this.createSoftClipCurve();
        safetyShaper.oversample = '2x';

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(
          this.settings.muted ? 0.0001 : MASTER_CEILING_GAIN,
          ctx.currentTime,
        );

        masterGain.connect(compressor);
        compressor.connect(safetyShaper);
        safetyShaper.connect(ctx.destination);
        this.masterGain = masterGain;

        // Music bus -> musicPauseGain -> masterGain
        const musicPauseGain = ctx.createGain();
        musicPauseGain.gain.setValueAtTime(this.simPaused ? 0.14 : 1.0, ctx.currentTime);
        musicPauseGain.connect(masterGain);
        this.musicPauseGain = musicPauseGain;

        const musicBus = ctx.createGain();
        musicBus.gain.setValueAtTime(
          (this.settings.musicVolume / 100) * MUSIC_HEADROOM,
          ctx.currentTime,
        );
        musicBus.connect(musicPauseGain);
        this.musicBus = musicBus;

        // SFX dry bus + spatial cosmic reverb/delay -> masterGain
        const sfxDryBus = ctx.createGain();
        sfxDryBus.gain.setValueAtTime(
          (this.settings.sfxVolume / 100) * SFX_HEADROOM,
          ctx.currentTime,
        );
        sfxDryBus.connect(masterGain);
        this.sfxDryBus = sfxDryBus;

        const sfxReverbSend = ctx.createGain();
        sfxReverbSend.gain.setValueAtTime(
          (this.settings.sfxVolume / 100) * SFX_HEADROOM * 0.42,
          ctx.currentTime,
        );

        const convolver = ctx.createConvolver();
        convolver.buffer = this.buildSpaceImpulseResponse(ctx, 2.6);
        const wetFilter = ctx.createBiquadFilter();
        wetFilter.type = 'lowpass';
        wetFilter.frequency.setValueAtTime(4200, ctx.currentTime);
        sfxReverbSend.connect(convolver);
        convolver.connect(wetFilter);
        wetFilter.connect(masterGain);

        this.convolver = convolver;
        this.sfxReverbSend = sfxReverbSend;

        // Prebuild reusable noise buffers
        this.whiteNoiseBuffer = this.buildWhiteNoiseBuffer(ctx, 3.0);
        this.pinkNoiseBuffer = this.buildPinkNoiseBuffer(ctx, 4.0);
        this.crackleNoiseBuffer = this.buildCrackleNoiseBuffer(ctx, 2.0);
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    if (startMusicIfNeeded && !this.musicStarted) {
      this.startMusicSystem();
    }

    return this.ctx;
  }

  private applyBusGains(fadeSec = 0.06): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const end = now + fadeSec;

    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(
        this.settings.muted ? 0.0001 : MASTER_CEILING_GAIN,
        end,
      );
    }

    if (this.musicBus) {
      const targetMusic = (this.settings.musicVolume / 100) * MUSIC_HEADROOM;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, now);
      this.musicBus.gain.linearRampToValueAtTime(targetMusic, end);
    }

    if (this.sfxDryBus) {
      const targetSfx = (this.settings.sfxVolume / 100) * SFX_HEADROOM;
      this.sfxDryBus.gain.cancelScheduledValues(now);
      this.sfxDryBus.gain.setValueAtTime(this.sfxDryBus.gain.value, now);
      this.sfxDryBus.gain.linearRampToValueAtTime(targetSfx, end);
    }

    if (this.sfxReverbSend) {
      const targetWet = (this.settings.sfxVolume / 100) * SFX_HEADROOM * 0.42;
      this.sfxReverbSend.gain.cancelScheduledValues(now);
      this.sfxReverbSend.gain.setValueAtTime(this.sfxReverbSend.gain.value, now);
      this.sfxReverbSend.gain.linearRampToValueAtTime(targetWet, end);
    }
  }

  private createSoftClipCurve(): Float32Array<ArrayBuffer> {
    const samples = 1024;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 1.45) * 0.92;
    }
    return curve;
  }

  private buildWhiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return buf;
  }

  private buildPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    }
    return buf;
  }

  private buildCrackleNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let hold = 0;
      for (let i = 0; i < len; i++) {
        if (Math.random() < 0.065) {
          hold = (Math.random() * 2 - 1) * (0.45 + Math.random() * 0.55);
        } else {
          hold *= 0.82;
        }
        data[i] = hold + (Math.random() * 2 - 1) * 0.18;
      }
    }
    return buf;
  }

  private buildSpaceImpulseResponse(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.35) * (0.65 + 0.35 * Math.sin(t * 24 + ch));
        const raw = (Math.random() * 2 - 1) * env;
        lp = lp * 0.55 + raw * 0.45;
        data[i] = lp;
      }
    }
    return buf;
  }

  // =========================================================================
  // LIFECYCLE & STAGE MUSIC MANAGEMENT
  // =========================================================================

  /**
   * Called ONLY on explicit user gesture: clicking ENTER / MASUK KE SPACE.
   */
  public initAndEnter(): void {
    this.activeMode = 'select';
    this.simPaused = false;
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    this.applyBusGains(0.04);
    this.playEnter();
    this.crossfadeMusicTo('select', 2.0);
  }

  public setMode(mode: SpaceAudioMode): void {
    this.activeMode = mode;
    if (mode !== 'solar') {
      // Stop solar-only continuous loops immediately when leaving solar system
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
    this.crossfadeMusicTo(mode, 1.35);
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
      const now = this.ctx.currentTime;
      this.musicPauseGain.gain.cancelScheduledValues(now);
      this.musicPauseGain.gain.setValueAtTime(this.musicPauseGain.gain.value, now);
      this.musicPauseGain.gain.linearRampToValueAtTime(paused ? 0.14 : 1.0, now + 0.45);
    }
  }

  public shutdown(): void {
    this.stopLaser();
    this.stopRocketLoop();
    this.stopMeteorLoop();
    this.stopBlackHoleLoop();
    this.simPaused = false;

    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const modes: SpaceAudioMode[] = ['select', 'milkyway', 'solar'];
    for (const m of modes) {
      const layer = this.musicLayers[m];
      if (!layer) continue;
      for (const id of layer.timers) {
        window.clearInterval(id);
        window.clearTimeout(id);
      }
      try {
        layer.gain.gain.cancelScheduledValues(now);
        layer.gain.gain.setValueAtTime(layer.gain.gain.value, now);
        layer.gain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      } catch {
        // ignore
      }
      const stopNodes = layer.stopNodes;
      window.setTimeout(() => {
        for (const n of stopNodes) {
          try {
            n.stop();
          } catch {
            // ignore
          }
          try {
            n.disconnect();
          } catch {
            // ignore
          }
        }
      }, 300);
      delete this.musicLayers[m];
    }
    this.musicStarted = false;
  }

  private startMusicSystem(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || this.musicStarted) return;
    this.musicStarted = true;

    this.musicLayers.select = this.buildSelectMusicLayer(ctx, this.musicBus);
    this.musicLayers.milkyway = this.buildMilkyWayMusicLayer(ctx, this.musicBus);
    this.musicLayers.solar = this.buildSolarMusicLayer(ctx, this.musicBus);

    this.crossfadeMusicTo(this.activeMode, 1.8);
  }

  private crossfadeMusicTo(targetMode: SpaceAudioMode, fadeSec = 1.4): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const modes: SpaceAudioMode[] = ['select', 'milkyway', 'solar'];
    for (const m of modes) {
      const layer = this.musicLayers[m];
      if (!layer) continue;
      const target = m === targetMode ? 1.0 : 0.0001;
      layer.gain.gain.cancelScheduledValues(now);
      layer.gain.gain.setValueAtTime(Math.max(0.0001, layer.gain.gain.value), now);
      layer.gain.gain.linearRampToValueAtTime(target, now + fadeSec);
    }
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
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.detune.setValueAtTime(detuneCents, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(pan, ctx.currentTime);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(dest);
    osc.start();
    return {osc, gain, panner};
  }

  /**
   * A. Exploration Mode Selection — Majestic, Mysterious, Curious (D Lydian/Sus2)
   */
  private buildSelectMusicLayer(ctx: AudioContext, bus: AudioNode): MusicLayerState {
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(620, ctx.currentTime);
    padFilter.Q.setValueAtTime(1.1, ctx.currentTime);

    padFilter.connect(layerGain);
    if (this.convolver) {
      const revSend = ctx.createGain();
      revSend.gain.setValueAtTime(0.38, ctx.currentTime);
      layerGain.connect(revSend);
      revSend.connect(this.convolver);
    }
    layerGain.connect(bus);

    const stopNodes: Array<{stop: () => void; disconnect: () => void}> = [];
    const timers: number[] = [];

    // Slow LFO sweeping pad brightness
    const filterLfo = ctx.createOscillator();
    filterLfo.type = 'sine';
    filterLfo.frequency.setValueAtTime(0.055, ctx.currentTime);
    const filterLfoGain = ctx.createGain();
    filterLfoGain.gain.setValueAtTime(240, ctx.currentTime);
    filterLfo.connect(filterLfoGain);
    filterLfoGain.connect(padFilter.frequency);
    filterLfo.start();
    stopNodes.push(filterLfo);

    // Sub & Pad voices (D2, A2, E3, F#3/G#3, A3)
    const freqs = [73.42, 110.0, 164.81, 220.0, 293.66];
    const voices = freqs.map((f, idx) => {
      const v = this.createPadVoice(
        ctx,
        padFilter,
        f,
        (idx % 2 === 0 ? -5 : 6),
        idx === 0 ? 'sine' : 'triangle',
        idx === 0 ? 0.24 : 0.09,
        idx === 0 ? 0 : idx % 2 === 0 ? -0.38 : 0.38,
      );
      stopNodes.push(v.osc);
      return v;
    });

    // Subtle cosmic shimmer air
    if (this.pinkNoiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = this.pinkNoiseBuffer;
      air.loop = true;
      const airBp = ctx.createBiquadFilter();
      airBp.type = 'bandpass';
      airBp.frequency.setValueAtTime(780, ctx.currentTime);
      airBp.Q.setValueAtTime(2.4, ctx.currentTime);
      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.045, ctx.currentTime);
      air.connect(airBp);
      airBp.connect(airGain);
      airGain.connect(layerGain);
      air.start();
      stopNodes.push(air);
    }

    // Evolving chord progression (every 10s) + distant celestial chimes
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
        v.osc.frequency.setTargetAtTime(nextChord[i], now, 2.2);
      });
    }, 10000);
    timers.push(chordTimer);

    const bellNotes = [587.33, 659.25, 739.99, 880.0, 1174.66];
    const bellTimer = window.setInterval(() => {
      if (!this.ctx || this.activeMode !== 'select' || this.settings.muted) return;
      this.playAmbientShimmerNote(
        layerGain,
        bellNotes[Math.floor(Math.random() * bellNotes.length)],
        0.042,
        4.2,
      );
    }, 4300);
    timers.push(bellTimer);

    return {gain: layerGain, stopNodes, timers};
  }

  /**
   * B. Galaxy Exploration — Deep, Vast, Cosmic (C# / G# deep nebula drone)
   */
  private buildMilkyWayMusicLayer(ctx: AudioContext, bus: AudioNode): MusicLayerState {
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(480, ctx.currentTime);
    padFilter.Q.setValueAtTime(1.5, ctx.currentTime);

    padFilter.connect(layerGain);
    if (this.convolver) {
      const revSend = ctx.createGain();
      revSend.gain.setValueAtTime(0.45, ctx.currentTime);
      layerGain.connect(revSend);
      revSend.connect(this.convolver);
    }
    layerGain.connect(bus);

    const stopNodes: Array<{stop: () => void; disconnect: () => void}> = [];
    const timers: number[] = [];

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.035, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(210, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start();
    stopNodes.push(lfo);

    // Deep cosmic fundamental (C#2, G#2, C#3, E3, B3)
    const freqs = [69.3, 103.83, 138.59, 164.81, 246.94];
    const voices = freqs.map((f, idx) => {
      const v = this.createPadVoice(
        ctx,
        padFilter,
        f,
        idx % 2 === 0 ? -7 : 7,
        idx <= 1 ? 'sine' : 'sawtooth',
        idx === 0 ? 0.28 : idx === 1 ? 0.14 : 0.045,
        idx === 0 ? 0 : idx % 2 === 0 ? -0.55 : 0.55,
      );
      stopNodes.push(v.osc);
      return v;
    });

    if (this.pinkNoiseBuffer) {
      const nebula = ctx.createBufferSource();
      nebula.buffer = this.pinkNoiseBuffer;
      nebula.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, ctx.currentTime);
      bp.Q.setValueAtTime(1.8, ctx.currentTime);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.075, ctx.currentTime);
      nebula.connect(bp);
      bp.connect(nGain);
      nGain.connect(layerGain);
      nebula.start();
      stopNodes.push(nebula);
    }

    const galaxyChords = [
      [69.3, 103.83, 138.59, 164.81, 246.94], // C#m7
      [55.0, 110.0, 138.59, 164.81, 246.94], // Amaj9
      [61.74, 92.5, 138.59, 185.0, 246.94], // Bsus4
      [51.91, 103.83, 155.56, 185.0, 246.94], // G#m7
    ];
    let gIdx = 0;

    const gTimer = window.setInterval(() => {
      if (!this.ctx || this.activeMode !== 'milkyway') return;
      gIdx = (gIdx + 1) % galaxyChords.length;
      const c = galaxyChords[gIdx];
      const now = this.ctx.currentTime;
      voices.forEach((v, i) => {
        v.osc.frequency.setTargetAtTime(c[i], now, 2.8);
      });
    }, 12500);
    timers.push(gTimer);

    const glassNotes = [493.88, 622.25, 830.61, 987.77];
    const glassTimer = window.setInterval(() => {
      if (!this.ctx || this.activeMode !== 'milkyway' || this.settings.muted) return;
      this.playAmbientShimmerNote(
        layerGain,
        glassNotes[Math.floor(Math.random() * glassNotes.length)],
        0.036,
        5.5,
      );
    }, 5600);
    timers.push(glassTimer);

    return {gain: layerGain, stopNodes, timers};
  }

  /**
   * C. Solar System Exploration — Calm, Warm, Peaceful (Fmaj9 / Cmaj9)
   */
  private buildSolarMusicLayer(ctx: AudioContext, bus: AudioNode): MusicLayerState {
    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(560, ctx.currentTime);
    padFilter.Q.setValueAtTime(0.85, ctx.currentTime);

    padFilter.connect(layerGain);
    if (this.convolver) {
      const revSend = ctx.createGain();
      revSend.gain.setValueAtTime(0.32, ctx.currentTime);
      layerGain.connect(revSend);
      revSend.connect(this.convolver);
    }
    layerGain.connect(bus);

    const stopNodes: Array<{stop: () => void; disconnect: () => void}> = [];
    const timers: number[] = [];

    const breathLfo = ctx.createOscillator();
    breathLfo.type = 'sine';
    breathLfo.frequency.setValueAtTime(0.075, ctx.currentTime);
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(160, ctx.currentTime);
    breathLfo.connect(breathGain);
    breathGain.connect(padFilter.frequency);
    breathLfo.start();
    stopNodes.push(breathLfo);

    // Warm Fmaj9 voices (F2, C3, G3, A3, E4)
    const freqs = [87.31, 130.81, 196.0, 220.0, 329.63];
    const voices = freqs.map((f, idx) => {
      const v = this.createPadVoice(
        ctx,
        padFilter,
        f,
        idx % 2 === 0 ? -4 : 4,
        idx < 2 ? 'sine' : 'triangle',
        idx === 0 ? 0.22 : 0.085,
        idx === 0 ? 0 : idx % 2 === 0 ? -0.34 : 0.34,
      );
      stopNodes.push(v.osc);
      return v;
    });

    const solarChords = [
      [87.31, 130.81, 196.0, 220.0, 329.63], // Fmaj9
      [65.41, 130.81, 196.0, 246.94, 293.66], // Cmaj9
      [73.42, 146.83, 174.61, 220.0, 329.63], // Dm9
      [77.78, 130.81, 196.0, 233.08, 293.66], // Gm11/C
    ];
    let sIdx = 0;

    const sTimer = window.setInterval(() => {
      if (!this.ctx || this.activeMode !== 'solar' || this.simPaused) return;
      sIdx = (sIdx + 1) % solarChords.length;
      const c = solarChords[sIdx];
      const now = this.ctx.currentTime;
      voices.forEach((v, i) => {
        v.osc.frequency.setTargetAtTime(c[i], now, 2.5);
      });
    }, 11500);
    timers.push(sTimer);

    const warmNotes = [392.0, 440.0, 523.25, 659.25];
    const warmTimer = window.setInterval(() => {
      if (
        !this.ctx ||
        this.activeMode !== 'solar' ||
        this.simPaused ||
        this.settings.muted
      ) {
        return;
      }
      this.playAmbientShimmerNote(
        layerGain,
        warmNotes[Math.floor(Math.random() * warmNotes.length)],
        0.032,
        4.8,
      );
    }, 6200);
    timers.push(warmTimer);

    return {gain: layerGain, stopNodes, timers};
  }

  private playAmbientShimmerNote(
    dest: AudioNode,
    freq: number,
    peakGain: number,
    durationSec: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + durationSec * 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime((Math.random() - 0.5) * 1.1, now);

    osc.connect(g);
    g.connect(pan);
    pan.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  // =========================================================================
  // SPATIAL POSITIONING HELPER
  // =========================================================================

  private computeSpatial(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    refDist = 110,
    minGain = 0.16,
  ): {gain: number; pan: number; cutoff: number} {
    if (!worldPos || !camera) {
      return {gain: 1.0, pan: 0, cutoff: 14000};
    }
    const dx = worldPos.x - camera.position.x;
    const dy = worldPos.y - camera.position.y;
    const dz = worldPos.z - camera.position.z;
    const dist = Math.hypot(dx, dy, dz);

    const gain = clamp(1 / (1 + Math.pow(dist / refDist, 1.1)), minGain, 1.0);
    const cutoff = clamp(15000 / (1 + dist / (refDist * 1.35)), 750, 15000);

    // Camera right axis from world matrix column 0
    const m = camera.matrixWorld.elements;
    const rx = m[0];
    const ry = m[1];
    const rz = m[2];
    const pan =
      dist > 0.001 ? clamp((dx * rx + dy * ry + dz * rz) / dist, -0.85, 0.85) : 0;

    return {gain, pan, cutoff};
  }

  private createSpatialOut(
    spatial: {gain: number; pan: number; cutoff: number},
    reverbSendRatio = 0.5,
  ): {input: AudioNode; gainNode: GainNode} | null {
    const ctx = this.ctx;
    if (!ctx || !this.sfxDryBus) return null;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(spatial.cutoff, ctx.currentTime);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(spatial.pan, ctx.currentTime);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(spatial.gain, ctx.currentTime);

    filter.connect(panner);
    panner.connect(gainNode);
    gainNode.connect(this.sfxDryBus);

    if (this.sfxReverbSend && reverbSendRatio > 0) {
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(reverbSendRatio, ctx.currentTime);
      gainNode.connect(wet);
      wet.connect(this.sfxReverbSend);
    }

    return {input: filter, gainNode};
  }

  // =========================================================================
  // UI & NAVIGATION SOUND EFFECTS
  // =========================================================================

  public playEnter(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    // Majestic soft chord bloom + airy sweep
    const notes = [146.83, 220.0, 293.66, 440.0];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.55);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.06, now + 0.14 + idx * 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now);
      osc.stop(now + 1.5);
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
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.07, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.075);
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
    g.gain.linearRampToValueAtTime(0.065, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playModeSwitch(): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    [330, 495].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.85, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.28);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + idx * 0.04);
      g.gain.linearRampToValueAtTime(0.075, now + 0.08 + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now + idx * 0.04);
      osc.stop(now + 0.45);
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
      bp.frequency.exponentialRampToValueAtTime(2400, now + 0.85);
      bp.Q.setValueAtTime(2.0, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      noise.connect(bp);
      bp.connect(g);
      g.connect(this.sfxDryBus);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      noise.start(now);
      noise.stop(now + 1.1);
    }

    [196, 293.66, 587.33].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09 - idx * 0.02, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now);
      osc.stop(now + 1.3);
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
    g1.gain.linearRampToValueAtTime(0.075, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now + 0.035);
    g2.gain.linearRampToValueAtTime(0.055, now + 0.055);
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
    bp.Q.setValueAtTime(2.6, now);
    bp.frequency.setValueAtTime(direction === 'in' ? 320 : 620, now);
    bp.frequency.exponentialRampToValueAtTime(
      direction === 'in' ? 680 : 280,
      now + 0.14,
    );

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxDryBus);
    src.start(now);
    src.stop(now + 0.18);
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
      g.gain.linearRampToValueAtTime(0.065, now + idx * 0.045 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.25);
      osc.connect(g);
      g.connect(this.sfxDryBus!);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.27);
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
    g.gain.linearRampToValueAtTime(0.06, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
    osc.start(now);
    osc.stop(now + 0.24);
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
    g.gain.linearRampToValueAtTime(0.065, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(g);
    g.connect(this.sfxDryBus);
    osc.start(now);
    osc.stop(now + 0.2);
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
    outGain.gain.linearRampToValueAtTime(1.0, now + 0.05);

    spatialFilter.connect(panner);
    panner.connect(outGain);
    outGain.connect(this.sfxDryBus);
    if (this.sfxReverbSend) {
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(0.28, now);
      outGain.connect(wet);
      wet.connect(this.sfxReverbSend);
    }

    // 1) Beam emitter energy hum (gentle unless hitting)
    const baseHz = color === 'blue' ? 185 : 132;
    const beamOsc1 = ctx.createOscillator();
    beamOsc1.type = 'sawtooth';
    beamOsc1.frequency.setValueAtTime(baseHz, now);

    const beamOsc2 = ctx.createOscillator();
    beamOsc2.type = 'triangle';
    beamOsc2.frequency.setValueAtTime(baseHz * 2.01, now);

    const beamFilter = ctx.createBiquadFilter();
    beamFilter.type = 'bandpass';
    beamFilter.frequency.setValueAtTime(color === 'blue' ? 520 : 340, now);
    beamFilter.Q.setValueAtTime(2.8, now);

    const beamGain = ctx.createGain();
    beamGain.gain.setValueAtTime(0.065 * Math.sqrt(this.laserPowerMult), now);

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
    burnCrackle.buffer = this.crackleNoiseBuffer ?? this.buildCrackleNoiseBuffer(ctx, 2.0);
    burnCrackle.loop = true;

    const burnFilter = ctx.createBiquadFilter();
    burnFilter.type = 'bandpass';
    burnFilter.frequency.setValueAtTime(color === 'blue' ? 3800 : 2500, now);
    burnFilter.Q.setValueAtTime(1.15, now);

    const burnGain = ctx.createGain();
    burnGain.gain.setValueAtTime(0.0001, now);

    burnNoise.connect(burnFilter);
    burnCrackle.connect(burnFilter);
    burnFilter.connect(burnGain);
    burnGain.connect(spatialFilter);
    burnNoise.start(now);
    burnCrackle.start(now);

    // Subtle plasma sear overtone during contact
    const sizzleOsc = ctx.createOscillator();
    sizzleOsc.type = 'sawtooth';
    sizzleOsc.frequency.setValueAtTime(color === 'blue' ? 620 : 390, now);
    const sizzleGain = ctx.createGain();
    sizzleGain.gain.setValueAtTime(0.0001, now);
    sizzleOsc.connect(sizzleGain);
    sizzleGain.connect(burnFilter);
    sizzleOsc.start(now);

    this.laserNodes = {
      outGain,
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

    nodes.panner.pan.setTargetAtTime(spatial.pan, now, 0.04);
    nodes.spatialFilter.frequency.setTargetAtTime(spatial.cutoff, now, 0.05);
    nodes.outGain.gain.setTargetAtTime(spatial.gain, now, 0.04);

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

    nodes.beamOsc1.frequency.setTargetAtTime(baseHz * pitchMod, now, 0.05);
    nodes.beamOsc2.frequency.setTargetAtTime(baseHz * 2.02 * pitchMod, now, 0.05);
    nodes.beamFilter.frequency.setTargetAtTime(
      (color === 'blue' ? 540 : 350) * (hitting ? 1.35 : 0.95),
      now,
      0.05,
    );
    nodes.beamGain.gain.setTargetAtTime(
      (hitting ? 0.095 : 0.055) * pScale,
      now,
      0.04,
    );

    // Burning "ssss" + crackle activates ONLY when hitting a celestial body
    const burnTarget = hitting
      ? (targetKind === 'sun' ? 0.24 : targetKind === 'blackhole' ? 0.14 : 0.20) * pScale
      : 0.0001;
    const burnFreq =
      color === 'blue'
        ? targetKind === 'ice'
          ? 4900
          : 3900
        : targetKind === 'blackhole'
          ? 1450
          : 2650;

    nodes.burnFilter.frequency.setTargetAtTime(burnFreq, now, 0.05);
    nodes.burnGain.gain.setTargetAtTime(burnTarget, now, 0.035);
    nodes.sizzleGain.gain.setTargetAtTime(hitting ? 0.055 * pScale : 0.0001, now, 0.04);
    nodes.sizzleOsc.frequency.setTargetAtTime(
      (color === 'blue' ? 680 : 410) * pitchMod,
      now,
      0.05,
    );
  }

  public stopLaser(): void {
    if (this.laserWatchdogId !== null) {
      window.clearInterval(this.laserWatchdogId);
      this.laserWatchdogId = null;
    }
    this.laserActive = false;
    const ctx = this.ctx;
    const nodes = this.laserNodes;
    if (!ctx || !nodes) {
      this.laserNodes = null;
      return;
    }
    this.laserNodes = null;
    const now = ctx.currentTime;
    try {
      nodes.outGain.gain.cancelScheduledValues(now);
      nodes.outGain.gain.setValueAtTime(Math.max(0.0001, nodes.outGain.gain.value), now);
      nodes.outGain.gain.linearRampToValueAtTime(0.0001, now + 0.065);
    } catch {
      // ignore
    }
    window.setTimeout(() => this.disposeLaserNodes(nodes), 90);
  }

  private stopLaserImmediate(): void {
    if (this.laserNodes) {
      this.disposeLaserNodes(this.laserNodes);
      this.laserNodes = null;
    }
    this.laserActive = false;
  }

  private disposeLaserNodes(nodes: LaserLoopNodes): void {
    const all: Array<{stop?: () => void; disconnect: () => void}> = [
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
      nodes.outGain,
    ];
    for (const n of all) {
      try {
        n.stop?.();
      } catch {
        // ignore
      }
      try {
        n.disconnect();
      } catch {
        // ignore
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

    // Futuristic ignition surge + crisp lock tone
    const sweep = ctx.createOscillator();
    sweep.type = 'sawtooth';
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
      jg.gain.linearRampToValueAtTime(0.19, now + 0.03);
      jg.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      jet.connect(bp);
      bp.connect(jg);
      jg.connect(this.sfxDryBus);
      if (this.sfxReverbSend) jg.connect(this.sfxReverbSend);
      jet.start(now);
      jet.stop(now + 0.58);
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
      this.rocketLoop = this.createPropulsionLoop(ctx, 560, 145, 0.11, 0.045);
      this.rocketActive = true;
    }
    const spatial = this.computeSpatial(worldPos, camera, 110, 0.14);
    const now = ctx.currentTime;
    this.rocketLoop.panner.pan.setTargetAtTime(spatial.pan, now, 0.06);
    this.rocketLoop.outGain.gain.setTargetAtTime(spatial.gain, now, 0.07);
    this.rocketLoop.filter.frequency.setTargetAtTime(
      Math.min(spatial.cutoff, 720),
      now,
      0.07,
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

  public playMeteorLaunch(
    kind: 'stone' | 'iron' | 'ice' | 'comet',
    size: 'small' | 'medium' | 'large' | 'giant',
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;
    const now = ctx.currentTime;

    const weight = size === 'giant' ? 1.45 : size === 'large' ? 1.2 : size === 'medium' ? 1.0 : 0.8;

    if (this.pinkNoiseBuffer) {
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(160 / Math.sqrt(weight), now);
      bp.frequency.exponentialRampToValueAtTime(640, now + 0.32);
      bp.Q.setValueAtTime(1.25, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18 * weight, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

      whoosh.connect(bp);
      bp.connect(g);
      g.connect(this.sfxDryBus);
      if (this.sfxReverbSend) g.connect(this.sfxReverbSend);
      whoosh.start(now);
      whoosh.stop(now + 0.62);
    }

    if (kind === 'ice' || kind === 'comet') {
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(920, now);
      chime.frequency.exponentialRampToValueAtTime(540, now + 0.28);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.055, now + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      chime.connect(cg);
      cg.connect(this.sfxDryBus);
      chime.start(now);
      chime.stop(now + 0.36);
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
      this.meteorLoop = this.createPropulsionLoop(ctx, 290, 62, 0.13, 0.065);
      this.meteorActive = true;
    }
    const spatial = this.computeSpatial(worldPos, camera, 130, 0.15);
    const now = ctx.currentTime;
    this.meteorLoop.panner.pan.setTargetAtTime(spatial.pan, now, 0.06);
    this.meteorLoop.outGain.gain.setTargetAtTime(spatial.gain, now, 0.08);
    this.meteorLoop.filter.frequency.setTargetAtTime(
      clamp(360 * spatial.gain + 110, 140, spatial.cutoff),
      now,
      0.08,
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
    filter.frequency.setValueAtTime(filterHz, now);
    filter.Q.setValueAtTime(1.1, now);

    const noise = ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer ?? this.buildPinkNoiseBuffer(ctx, 4.0);
    noise.loop = true;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(noiseLevel, now);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(subHz, now);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(subLevel, now);

    noise.connect(nGain);
    nGain.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(panner);
    filter.connect(panner);
    panner.connect(outGain);
    outGain.connect(this.sfxDryBus!);
    if (this.sfxReverbSend) {
      const wet = ctx.createGain();
      wet.gain.setValueAtTime(0.25, now);
      outGain.connect(wet);
      wet.connect(this.sfxReverbSend);
    }

    noise.start(now);
    subOsc.start(now);

    return {outGain, panner, filter, noise, subOsc, subGain};
  }

  private fadeAndDisposeNoiseLoop(loop: ContinuousNoiseLoop, fadeSec: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      loop.outGain.gain.cancelScheduledValues(now);
      loop.outGain.gain.setValueAtTime(Math.max(0.0001, loop.outGain.gain.value), now);
      loop.outGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // ignore
    }
    window.setTimeout(() => {
      try {
        loop.noise.stop();
        loop.subOsc.stop();
      } catch {
        // ignore
      }
      try {
        loop.noise.disconnect();
        loop.subOsc.disconnect();
        loop.filter.disconnect();
        loop.panner.disconnect();
        loop.outGain.disconnect();
      } catch {
        // ignore
      }
    }, Math.round(fadeSec * 1000) + 40);
  }

  // =========================================================================
  // BLACK HOLE AUDIO SYSTEM (GRAVITY PULL, EVENT HORIZON, ABSORPTION, MERGER)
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
      if (this.bhLoopActive) this.stopBlackHoleLoop();
      return;
    }

    const ctx = this.ensureContext(false);
    if (!ctx || !this.sfxDryBus) return;

    if (!this.bhLoop) {
      const now = ctx.currentTime;
      const outGain = ctx.createGain();
      outGain.gain.setValueAtTime(0.0001, now);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(0, now);

      const subOsc1 = ctx.createOscillator();
      subOsc1.type = 'sine';
      subOsc1.frequency.setValueAtTime(44, now);

      const subOsc2 = ctx.createOscillator();
      subOsc2.type = 'triangle';
      subOsc2.frequency.setValueAtTime(66, now);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.16, now);

      const swirlNoise = ctx.createBufferSource();
      swirlNoise.buffer = this.pinkNoiseBuffer ?? this.buildPinkNoiseBuffer(ctx, 4.0);
      swirlNoise.loop = true;

      const swirlFilter1 = ctx.createBiquadFilter();
      swirlFilter1.type = 'bandpass';
      swirlFilter1.frequency.setValueAtTime(160, now);
      swirlFilter1.Q.setValueAtTime(3.2, now);

      const swirlFilter2 = ctx.createBiquadFilter();
      swirlFilter2.type = 'bandpass';
      swirlFilter2.frequency.setValueAtTime(380, now);
      swirlFilter2.Q.setValueAtTime(4.0, now);

      const swirlGain = ctx.createGain();
      swirlGain.gain.setValueAtTime(0.16, now);

      const lfoOsc = ctx.createOscillator();
      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(0.8, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(90, now);

      lfoOsc.connect(lfoGain);
      lfoGain.connect(swirlFilter1.frequency);
      lfoGain.connect(swirlFilter2.frequency);

      subOsc1.connect(subGain);
      subOsc2.connect(subGain);
      subGain.connect(panner);

      swirlNoise.connect(swirlFilter1);
      swirlNoise.connect(swirlFilter2);
      swirlFilter1.connect(swirlGain);
      swirlFilter2.connect(swirlGain);
      swirlGain.connect(panner);

      panner.connect(outGain);
      outGain.connect(this.sfxDryBus);
      if (this.sfxReverbSend) {
        const wet = ctx.createGain();
        wet.gain.setValueAtTime(0.45, now);
        outGain.connect(wet);
        wet.connect(this.sfxReverbSend);
      }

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
        lfoGain,
      };
      this.bhLoopActive = true;
    }

    const loop = this.bhLoop;
    const now = ctx.currentTime;
    const spatial = this.computeSpatial(worldPos, camera, 150, 0.22);
    const totalLevel =
      spatial.gain * (0.28 * clampedTidal + 0.72 * clampedHorizon);

    loop.panner.pan.setTargetAtTime(spatial.pan, now, 0.08);
    loop.outGain.gain.setTargetAtTime(totalLevel, now, 0.08);

    // Pitch-bent downward gravitational drag + faster swirl near event horizon
    loop.subOsc1.frequency.setTargetAtTime(48 - clampedHorizon * 13, now, 0.1);
    loop.subOsc2.frequency.setTargetAtTime(76 - clampedHorizon * 20, now, 0.1);
    loop.swirlFilter1.frequency.setTargetAtTime(140 + clampedHorizon * 210, now, 0.1);
    loop.swirlFilter2.frequency.setTargetAtTime(340 + clampedHorizon * 440, now, 0.1);
    loop.lfoOsc.frequency.setTargetAtTime(0.55 + clampedHorizon * 3.4, now, 0.1);
    loop.lfoGain.gain.setTargetAtTime(55 + clampedHorizon * 145, now, 0.1);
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
    const now = ctx.currentTime;
    try {
      loop.outGain.gain.cancelScheduledValues(now);
      loop.outGain.gain.setValueAtTime(Math.max(0.0001, loop.outGain.gain.value), now);
      loop.outGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
    } catch {
      // ignore
    }
    window.setTimeout(() => {
      const nodes: Array<{stop?: () => void; disconnect: () => void}> = [
        loop.subOsc1,
        loop.subOsc2,
        loop.swirlNoise,
        loop.lfoOsc,
        loop.lfoGain,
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
        } catch {
          // ignore
        }
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      }
    }, 220);
  }

  public playBlackHoleAbsorption(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    radius = 12,
  ): void {
    const nowMs = performance.now();
    if (nowMs - this.lastBhSwallowMs < 130 || this.activeOneShots >= 14) return;
    this.lastBhSwallowMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const spatial = this.computeSpatial(worldPos, camera, 180, 0.25);
    const out = this.createSpatialOut(spatial, 0.65);
    if (!out) return;

    const now = ctx.currentTime;
    const sizeBoost = clamp(Math.sqrt(radius / 12), 0.75, 1.35);
    this.trackOneShot(1.65);

    // 1) Gravity suction bend collapsing into singularity
    const warp = ctx.createOscillator();
    warp.type = 'sawtooth';
    warp.frequency.setValueAtTime(165, now);
    warp.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    const warpLp = ctx.createBiquadFilter();
    warpLp.type = 'lowpass';
    warpLp.frequency.setValueAtTime(620, now);
    warpLp.frequency.exponentialRampToValueAtTime(110, now + 0.36);
    const warpGain = ctx.createGain();
    warpGain.gain.setValueAtTime(0.0001, now);
    warpGain.gain.linearRampToValueAtTime(0.18 * sizeBoost, now + 0.05);
    warpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    warp.connect(warpLp);
    warpLp.connect(warpGain);
    warpGain.connect(out.input);
    warp.start(now);
    warp.stop(now + 0.45);

    // 2) Deep "DUUUM" sub-bass collapse impact
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(76, now + 0.06);
    boom.frequency.exponentialRampToValueAtTime(32, now + 1.15);
    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.0001, now + 0.06);
    boomGain.gain.linearRampToValueAtTime(0.42 * sizeBoost, now + 0.11);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
    boom.connect(boomGain);
    boomGain.connect(out.input);
    boom.start(now + 0.06);
    boom.stop(now + 1.5);

    // 3) Dark cosmic vortex tail
    if (this.pinkNoiseBuffer) {
      const tail = ctx.createBufferSource();
      tail.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now + 0.05);
      bp.frequency.exponentialRampToValueAtTime(95, now + 1.3);
      bp.Q.setValueAtTime(1.8, now);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, now + 0.05);
      tg.gain.linearRampToValueAtTime(0.22 * sizeBoost, now + 0.14);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      tail.connect(bp);
      bp.connect(tg);
      tg.connect(out.input);
      tail.start(now + 0.05);
      tail.stop(now + 1.6);
    }
  }

  public playBlackHoleMerger(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    radius = 28,
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const spatial = this.computeSpatial(worldPos, camera, 240, 0.34);
    const out = this.createSpatialOut(spatial, 0.78);
    if (!out) return;

    const now = ctx.currentTime;
    const scale = clamp(Math.sqrt(radius / 26), 0.9, 1.35);
    this.trackOneShot(3.5);

    // STAGE 1: Accelerating "wub-wub-wub" gravitational modulation + tension rise (0.0 -> 0.58s)
    const chirp = ctx.createOscillator();
    chirp.type = 'triangle';
    chirp.frequency.setValueAtTime(58, now);
    chirp.frequency.exponentialRampToValueAtTime(195, now + 0.56);

    const wubMod = ctx.createOscillator();
    wubMod.type = 'sine';
    wubMod.frequency.setValueAtTime(4.5, now);
    wubMod.frequency.exponentialRampToValueAtTime(19, now + 0.54);

    const wubDepth = ctx.createGain();
    wubDepth.gain.setValueAtTime(0.18, now);

    const chirpGain = ctx.createGain();
    chirpGain.gain.setValueAtTime(0.22 * scale, now);
    wubMod.connect(wubDepth);
    wubDepth.connect(chirpGain.gain);

    const chirpEnv = ctx.createGain();
    chirpEnv.gain.setValueAtTime(0.0001, now);
    chirpEnv.gain.linearRampToValueAtTime(0.32 * scale, now + 0.18);
    chirpEnv.gain.linearRampToValueAtTime(0.45 * scale, now + 0.54);
    chirpEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.64);

    chirp.connect(chirpGain);
    chirpGain.connect(chirpEnv);
    chirpEnv.connect(out.input);
    chirp.start(now);
    wubMod.start(now);
    chirp.stop(now + 0.66);
    wubMod.stop(now + 0.66);

    // STAGE 2: Massive controlled "DUUUM" merger shockwave (0.58s)
    const hitT = now + 0.56;
    const subDuuum = ctx.createOscillator();
    subDuuum.type = 'sine';
    subDuuum.frequency.setValueAtTime(84, hitT);
    subDuuum.frequency.exponentialRampToValueAtTime(28, hitT + 1.9);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, hitT);
    subGain.gain.linearRampToValueAtTime(0.58 * scale, hitT + 0.045);
    subGain.gain.exponentialRampToValueAtTime(0.0001, hitT + 2.4);

    subDuuum.connect(subGain);
    subGain.connect(out.input);
    subDuuum.start(hitT);
    subDuuum.stop(hitT + 2.45);

    // Punch mid-low resonance
    const body = ctx.createOscillator();
    body.type = 'sawtooth';
    body.frequency.setValueAtTime(115, hitT);
    body.frequency.exponentialRampToValueAtTime(38, hitT + 1.1);
    const bodyLp = ctx.createBiquadFilter();
    bodyLp.type = 'lowpass';
    bodyLp.frequency.setValueAtTime(520, hitT);
    bodyLp.frequency.exponentialRampToValueAtTime(95, hitT + 1.2);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, hitT);
    bodyGain.gain.linearRampToValueAtTime(0.24 * scale, hitT + 0.03);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, hitT + 1.45);
    body.connect(bodyLp);
    bodyLp.connect(bodyGain);
    bodyGain.connect(out.input);
    body.start(hitT);
    body.stop(hitT + 1.5);

    // STAGE 3: Long gravitational-wave ringdown shimmer + deep roar
    if (this.pinkNoiseBuffer) {
      const gwWave = ctx.createBufferSource();
      gwWave.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, hitT);
      bp.frequency.exponentialRampToValueAtTime(110, hitT + 2.6);
      bp.Q.setValueAtTime(1.5, hitT);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.0001, hitT);
      wg.gain.linearRampToValueAtTime(0.26 * scale, hitT + 0.08);
      wg.gain.exponentialRampToValueAtTime(0.0001, hitT + 2.85);
      gwWave.connect(bp);
      bp.connect(wg);
      wg.connect(out.input);
      gwWave.start(hitT);
      gwWave.stop(hitT + 2.9);
    }
  }

  // =========================================================================
  // COLLISIONS, DESTRUCTION & SUPERNOVA SOUND DESIGN
  // =========================================================================

  public playDestruction(
    scale: DestructionScale,
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    intensity = 1.0,
  ): void {
    const nowMs = performance.now();
    const minInterval =
      scale === 'small_asteroid' || scale === 'rocket_destroyer' ? 55 : 95;
    if (nowMs - this.lastExplosionSfxMs < minInterval || this.activeOneShots >= 14) {
      return;
    }
    this.lastExplosionSfxMs = nowMs;

    const ctx = this.ensureContext(false);
    if (!ctx) return;

    const refDist =
      scale === 'supernova' || scale === 'star_merger'
        ? 260
        : scale === 'large_planet'
          ? 200
          : 135;
    const minGain = scale === 'supernova' || scale === 'star_merger' ? 0.32 : 0.18;
    const spatial = this.computeSpatial(worldPos, camera, refDist, minGain);
    const reverbMix =
      scale === 'supernova' || scale === 'star_merger'
        ? 0.8
        : scale === 'large_planet'
          ? 0.65
          : 0.42;

    const out = this.createSpatialOut(spatial, reverbMix);
    if (!out) return;

    const now = ctx.currentTime;
    const mult = clamp(intensity, 0.55, 1.45);

    if (scale === 'rocket_explorer') {
      // Gentle futuristic probe landing tap + telemetry chime
      this.trackOneShot(0.45);
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(520, now);
      chime.frequency.exponentialRampToValueAtTime(780, now + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      chime.connect(g);
      g.connect(out.input);
      chime.start(now);
      chime.stop(now + 0.36);
      return;
    }

    if (scale === 'small_asteroid' || scale === 'rocket_destroyer') {
      // Crisp rocky crack + short debris scatter + punchy mid-low thud
      this.trackOneShot(0.65);
      const punch = ctx.createOscillator();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(145, now);
      punch.frequency.exponentialRampToValueAtTime(46, now + 0.24);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.0001, now);
      pg.gain.linearRampToValueAtTime(0.28 * mult, now + 0.01);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      punch.connect(pg);
      pg.connect(out.input);
      punch.start(now);
      punch.stop(now + 0.35);

      if (this.crackleNoiseBuffer) {
        const crunch = ctx.createBufferSource();
        crunch.buffer = this.crackleNoiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1650, now);
        bp.frequency.exponentialRampToValueAtTime(480, now + 0.38);
        bp.Q.setValueAtTime(0.95, now);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(0.24 * mult, now + 0.015);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        crunch.connect(bp);
        bp.connect(cg);
        cg.connect(out.input);
        crunch.start(now);
        crunch.stop(now + 0.48);
      }
      return;
    }

    if (scale === 'small_planet' || scale === 'meteor_impact' || scale === 'planet_impact') {
      // Crustal fracture + solid shock boom + warm debris burst
      this.trackOneShot(1.25);
      const boom = ctx.createOscillator();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(110, now);
      boom.frequency.exponentialRampToValueAtTime(34, now + 0.65);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.linearRampToValueAtTime(0.38 * mult, now + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      boom.connect(bg);
      bg.connect(out.input);
      boom.start(now);
      boom.stop(now + 0.9);

      if (this.pinkNoiseBuffer) {
        const blast = ctx.createBufferSource();
        blast.buffer = this.pinkNoiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, now);
        lp.frequency.exponentialRampToValueAtTime(220, now + 0.9);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.30 * mult, now + 0.025);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
        blast.connect(lp);
        lp.connect(ng);
        ng.connect(out.input);
        blast.start(now);
        blast.stop(now + 1.1);
      }
      return;
    }

    if (scale === 'large_planet' || scale === 'rocket_nuclear') {
      // Heavy multi-layered boom + seismic rumble + plasma flare + cosmic shockwave tail
      this.trackOneShot(2.0);
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(92, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 1.35);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, now);
      sg.gain.linearRampToValueAtTime(0.48 * mult, now + 0.025);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
      sub.connect(sg);
      sg.connect(out.input);
      sub.start(now);
      sub.stop(now + 1.7);

      const crunchOsc = ctx.createOscillator();
      crunchOsc.type = 'sawtooth';
      crunchOsc.frequency.setValueAtTime(140, now);
      crunchOsc.frequency.exponentialRampToValueAtTime(42, now + 0.55);
      const clp = ctx.createBiquadFilter();
      clp.type = 'lowpass';
      clp.frequency.setValueAtTime(750, now);
      clp.frequency.exponentialRampToValueAtTime(120, now + 0.6);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.22 * mult, now + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      crunchOsc.connect(clp);
      clp.connect(cg);
      cg.connect(out.input);
      crunchOsc.start(now);
      crunchOsc.stop(now + 0.75);

      if (this.whiteNoiseBuffer) {
        const roar = ctx.createBufferSource();
        roar.buffer = this.whiteNoiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(3600, now);
        lp.frequency.exponentialRampToValueAtTime(160, now + 1.6);
        const rg = ctx.createGain();
        rg.gain.setValueAtTime(0.0001, now);
        rg.gain.linearRampToValueAtTime(0.32 * mult, now + 0.03);
        rg.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
        roar.connect(lp);
        lp.connect(rg);
        rg.connect(out.input);
        roar.start(now);
        roar.stop(now + 1.9);
      }
      return;
    }

    // SUPERNOVA & STAR MERGER — Massive cosmic stellar detonation
    this.trackOneShot(3.2);

    // Quick stellar instability build (120ms) -> colossal cosmic burst
    const flare = ctx.createOscillator();
    flare.type = 'sawtooth';
    flare.frequency.setValueAtTime(130, now);
    flare.frequency.exponentialRampToValueAtTime(520, now + 0.12);
    flare.frequency.exponentialRampToValueAtTime(36, now + 1.4);
    const fLp = ctx.createBiquadFilter();
    fLp.type = 'lowpass';
    fLp.frequency.setValueAtTime(1800, now);
    fLp.frequency.exponentialRampToValueAtTime(140, now + 1.8);
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.0001, now);
    fg.gain.linearRampToValueAtTime(0.26 * mult, now + 0.13);
    fg.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
    flare.connect(fLp);
    fLp.connect(fg);
    fg.connect(out.input);
    flare.start(now);
    flare.stop(now + 2.15);

    const blastT = now + 0.11;
    const megaSub = ctx.createOscillator();
    megaSub.type = 'sine';
    megaSub.frequency.setValueAtTime(95, blastT);
    megaSub.frequency.exponentialRampToValueAtTime(26, blastT + 2.2);
    const msg = ctx.createGain();
    msg.gain.setValueAtTime(0.0001, blastT);
    msg.gain.linearRampToValueAtTime(0.55 * mult, blastT + 0.05);
    msg.gain.exponentialRampToValueAtTime(0.0001, blastT + 2.65);
    megaSub.connect(msg);
    msg.connect(out.input);
    megaSub.start(blastT);
    megaSub.stop(blastT + 2.7);

    if (this.whiteNoiseBuffer) {
      const shock = ctx.createBufferSource();
      shock.buffer = this.whiteNoiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(5200, blastT);
      lp.frequency.exponentialRampToValueAtTime(130, blastT + 2.5);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, blastT);
      sg.gain.linearRampToValueAtTime(0.36 * mult, blastT + 0.04);
      sg.gain.exponentialRampToValueAtTime(0.0001, blastT + 2.8);
      shock.connect(lp);
      lp.connect(sg);
      sg.connect(out.input);
      shock.start(blastT);
      shock.stop(blastT + 2.85);
    }
  }

  public playCollisionImpact(
    worldPos?: WorldPoint | null,
    camera?: THREE.Camera | null,
    intensity = 1.0,
  ): void {
    const nowMs = performance.now();
    if (nowMs - this.lastImpactSfxMs < 85) return;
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
    window.setTimeout(() => {
      this.activeOneShots = Math.max(0, this.activeOneShots - 1);
    }, Math.round(durationSec * 1000) + 80);
  }
}

export const spaceAudio = new SpaceAudioEngine();
