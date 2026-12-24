/**
 * Lightweight 100% procedural Web Audio API sound effects + soothing desert ambient melody.
 * Zero external .mp3/.wav files. Mute & volume states respected across all audio.
 */

const MUTE_STORAGE_KEY = 'empire_of_crowns_muted_v1';

// D Hijaz desert modal scale frequencies (Hz) for soothing oud-like ambient notes
const DESERT_MELODY_NOTES = [
  293.66, // D4
  311.13, // Eb4
  369.99, // F#4
  392.0,  // G4
  440.0,  // A4
  466.16, // Bb4
  554.37, // C#5
  587.33, // D5
];

const DESERT_PHRASES: ReadonlyArray<ReadonlyArray<number>> = [
  [0, 2, 3, 4, 2, 1, 0],
  [4, 5, 4, 3, 2, 3, 0],
  [0, 3, 4, 6, 7, 4, 3],
  [4, 2, 1, 0, 1, 2, 0],
];

export class SoundFX {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;
  public musicVolume = 0.45;
  public sfxVolume = 0.75;

  // Ambient music scheduler state
  private musicActive = false;
  private musicTimer: number | null = null;
  private musicPhraseIdx = 0;
  private musicNoteIdx = 0;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 0.4);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (this.musicActive && !this.muted && this.musicVolume > 0.01 && !this.droneOsc) {
      this.startDroneNode();
    }
  }

  public setVolumes(music: number, sfx: number): void {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.droneGain && this.ctx) {
      const target = this.muted || !this.musicActive ? 0.0001 : 0.016 * this.musicVolume;
      this.droneGain.gain.setTargetAtTime(Math.max(0.0001, target), this.ctx.currentTime, 0.2);
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, mute ? '1' : '0');
      } catch {
        // ignore quota errors
      }
    }
    if (this.droneGain && this.ctx) {
      const target = mute || !this.musicActive ? 0.0001 : 0.016 * this.musicVolume;
      this.droneGain.gain.setTargetAtTime(Math.max(0.0001, target), this.ctx.currentTime, 0.15);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
    ignoreSfxScale = false,
  ): void {
    const scale = ignoreSfxScale ? 1 : this.sfxVolume;
    if (scale <= 0.005) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, vol * scale), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.025);
  }

  private noiseBurst(dur: number, filterFreq: number, vol: number, delay = 0): void {
    if (this.sfxVolume <= 0.005) return;
    const ctx = this.getCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * 0.25), now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0002, vol * this.sfxVolume), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  // ------------------------------------------------------------------
  // Soothing Procedural Desert Ambient Melody
  // ------------------------------------------------------------------

  private startDroneNode(): void {
    if (!this.ctx || this.droneOsc) return;
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(73.42, this.ctx.currentTime); // Deep D2 drone
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(210, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      const target = this.muted ? 0.0001 : Math.max(0.0001, 0.016 * this.musicVolume);
      gain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 1.8);
      this.droneOsc = osc;
      this.droneGain = gain;
    } catch {
      // ignore audio node errors
    }
  }

  private scheduleNextMelodyNote = (): void => {
    if (!this.musicActive) return;
    const phrase = DESERT_PHRASES[this.musicPhraseIdx % DESERT_PHRASES.length];
    const noteDegree = phrase[this.musicNoteIdx % phrase.length];
    const freq = DESERT_MELODY_NOTES[noteDegree] ?? 293.66;

    if (!this.muted && this.musicVolume > 0.01) {
      const ctx = this.getCtx();
      if (ctx) {
        if (!this.droneOsc) this.startDroneNode();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        // Subtle warm vibrato feel via gentle pitch drift
        osc.frequency.exponentialRampToValueAtTime(freq * 0.996, now + 1.35);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, now);
        const peak = 0.028 * this.musicVolume;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), now + 0.09);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.9);

        // Occasional harmonic fifth pluck (oud resonance)
        if (this.musicNoteIdx === 0) {
          this.tone(freq * 0.5, freq * 0.5, 1.9, 'triangle', 0.016 * this.musicVolume, 0.04, true);
        }
      }
    }

    this.musicNoteIdx++;
    let waitMs = 1150 + Math.floor(Math.random() * 480);
    if (this.musicNoteIdx >= phrase.length) {
      this.musicNoteIdx = 0;
      this.musicPhraseIdx = (this.musicPhraseIdx + 1) % DESERT_PHRASES.length;
      waitMs = 2600 + Math.floor(Math.random() * 900);
    }
    this.musicTimer = window.setTimeout(this.scheduleNextMelodyNote, waitMs);
  };

  public startAmbientMusic(): void {
    if (this.musicActive) return;
    this.musicActive = true;
    this.unlock();
    if (!this.muted && this.musicVolume > 0.01) {
      this.startDroneNode();
    }
    if (this.musicTimer !== null) window.clearTimeout(this.musicTimer);
    this.musicTimer = window.setTimeout(this.scheduleNextMelodyNote, 600);
  }

  public stopAmbientMusic(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.droneOsc) {
      try {
        if (this.droneGain && this.ctx) {
          this.droneGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
        }
        this.droneOsc.stop(this.ctx ? this.ctx.currentTime + 0.35 : 0);
      } catch {
        // ignore stop errors
      }
      this.droneOsc = null;
      this.droneGain = null;
    }
  }

  // ------------------------------------------------------------------
  // Crisp Menu & In-Game SFX
  // ------------------------------------------------------------------

  /** Crisp metallic clink for medieval banner / button clicks */
  public playMenuClick(): void {
    this.tone(1180, 1580, 0.055, 'triangle', 0.048, 0);
    this.tone(2240, 1980, 0.08, 'sine', 0.025, 0.012);
  }

  /** Soft parchment slide when switching sub-menus */
  public playMenuSlide(): void {
    this.noiseBurst(0.11, 1650, 0.032, 0);
    this.tone(520, 660, 0.06, 'sine', 0.018, 0.01);
  }

  /** Soft hourglass / chime when saving or loading a battle */
  public playSaveTick(): void {
    this.tone(880, 1174.66, 0.1, 'sine', 0.045, 0);
    this.tone(1318.5, 1760, 0.15, 'triangle', 0.035, 0.07);
  }

  /** Regal brass horn fanfare on Battle Start / Incoming Siege Wave */
  public playHorn(): void {
    this.tone(196, 198, 0.42, 'sawtooth', 0.045, 0);
    this.tone(293.66, 295, 0.55, 'sawtooth', 0.055, 0.22);
    this.tone(392, 388, 0.65, 'triangle', 0.06, 0.42);
  }

  /** Heavy sandstone thud on building placement */
  public playStoneThud(): void {
    this.tone(135, 52, 0.14, 'triangle', 0.11);
    this.noiseBurst(0.09, 520, 0.065);
  }

  /** Metallic coin clink on Marketplace trade */
  public playCoin(): void {
    this.tone(1320, 1760, 0.07, 'sine', 0.06, 0);
    this.tone(1760, 2349, 0.11, 'sine', 0.05, 0.06);
  }

  /** Crisp bowstring twang on arrow shot */
  public playBowTwang(): void {
    this.tone(640, 240, 0.065, 'triangle', 0.024);
  }

  /** Metallic sword clash on melee combat */
  public playSwordClash(): void {
    this.noiseBurst(0.055, 3200, 0.028);
    this.tone(920, 620, 0.06, 'square', 0.015);
  }

  /** Deep boulder / battering ram impact explosion */
  public playBoulderBoom(): void {
    this.tone(110, 38, 0.34, 'sawtooth', 0.095);
    this.noiseBurst(0.28, 420, 0.095);
  }

  public playRecruit(): void {
    this.tone(392, 523.25, 0.12, 'sine', 0.055);
  }

  public playCapture(): void {
    this.tone(330, 440, 0.16, 'triangle', 0.065, 0);
    this.tone(440, 659.25, 0.28, 'triangle', 0.07, 0.14);
  }

  public playPower(): void {
    this.tone(240, 740, 0.3, 'sine', 0.075);
    this.noiseBurst(0.18, 1200, 0.04, 0.08);
  }

  public playVictory(): void {
    this.tone(261.63, 261.63, 0.22, 'triangle', 0.07, 0);
    this.tone(329.63, 329.63, 0.22, 'triangle', 0.07, 0.18);
    this.tone(392, 392, 0.24, 'triangle', 0.075, 0.36);
    this.tone(523.25, 523.25, 0.55, 'triangle', 0.09, 0.56);
  }

  public playDefeat(): void {
    this.tone(220, 196, 0.35, 'sawtooth', 0.06, 0);
    this.tone(174.61, 123.47, 0.55, 'sawtooth', 0.07, 0.3);
  }

  public playError(): void {
    this.tone(170, 115, 0.12, 'square', 0.032);
  }
}
