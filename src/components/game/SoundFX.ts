/**
 * Lightweight 100% procedural Web Audio API sound effects synthesizer.
 * Zero external .mp3/.wav files. Mute state persisted in localStorage.
 */

const MUTE_STORAGE_KEY = 'empire_of_crowns_muted_v1';

export class SoundFX {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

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
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noiseBurst(dur: number, filterFreq: number, vol: number, delay = 0): void {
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
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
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
