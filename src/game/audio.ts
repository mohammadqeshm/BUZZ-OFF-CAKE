const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxMuted = false;
  private musicMuted = false;
  private hiddenMuted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'calm' | 'play' | 'boss' = 'calm';
  private lastSprayAt = 0;
  private lastCoinAt = 0;
  private lastBiteAt = 0;
  private lastGlueAt = 0;
  private lastFanAt = 0;
  private coinStreak = 0;

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain.connect(this.ctx.destination);
        this.noiseBuf = this.createNoiseBuffer(this.ctx);
        this.applyGains();
        this.startBgmLoop();
      } catch {
        this.ctx = null;
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = ctx.sampleRate * 1.0;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  public setMuted(sfx: boolean, music: boolean) {
    this.sfxMuted = sfx;
    this.musicMuted = music;
    this.applyGains();
  }

  public setHidden(hidden: boolean) {
    this.hiddenMuted = hidden;
    this.applyGains();
  }

  public setBgmMode(mode: 'calm' | 'play' | 'boss') {
    this.bgmMode = mode;
  }

  private applyGains() {
    if (!this.ctx || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(this.sfxMuted || this.hiddenMuted ? 0 : 0.42, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.musicMuted || this.hiddenMuted ? 0 : 0.11, now, 0.08);
  }

  private ready(): boolean {
    return !!(this.ctx && this.sfxGain && this.ctx.state === 'running' && !this.sfxMuted && !this.hiddenMuted);
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
    dest?: AudioNode
  ) {
    if (!this.ctx) return;
    const target = dest || this.sfxGain;
    if (!target) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(target);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, filterFreq: number, q: number, type: BiquadFilterType, vol: number, delay = 0) {
    if (!this.ctx || !this.noiseBuf || !this.sfxGain) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(filterFreq, t);
    flt.Q.setValueAtTime(q, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random() * 0.4, dur + 0.02);
  }

  public playSwat(hit: boolean, golden = false) {
    if (!this.ready()) return;
    // Crisp plastic whoosh + slap
    this.noise(0.075, hit ? 1900 : 1200, 1.1, 'bandpass', hit ? 0.55 : 0.28);
    this.tone(hit ? 320 : 240, hit ? 85 : 110, 0.09, 'triangle', hit ? 0.5 : 0.2);
    if (golden) {
      this.tone(880, 1320, 0.14, 'sine', 0.28, 0.01);
      this.tone(1320, 1760, 0.18, 'triangle', 0.2, 0.04);
    }
  }

  public playSplat(combo = 1) {
    if (!this.ready()) return;
    const pitch = Math.min(1.65, 0.95 + combo * 0.05);
    this.tone(260 * pitch, 540 * pitch, 0.065, 'sine', 0.28);
    this.tone(420 * pitch, 140 * pitch, 0.09, 'triangle', 0.22, 0.025);
    this.noise(0.06, 2400 * pitch, 1.8, 'bandpass', 0.26);
  }

  public playSpray() {
    if (!this.ready()) return;
    const now = performance.now();
    if (now - this.lastSprayAt < 75) return;
    this.lastSprayAt = now;
    this.noise(0.11, 3600 + Math.random() * 700, 1.4, 'highpass', 0.22);
  }

  public playZap(big = false) {
    if (!this.ready()) return;
    const base = big ? 980 : 1250;
    this.tone(base, 220, big ? 0.14 : 0.095, 'sawtooth', big ? 0.3 : 0.2);
    this.tone(base * 1.4, 380, 0.08, 'square', 0.14, 0.03);
    this.noise(0.08, 4200, 2.2, 'bandpass', 0.25);
  }

  public playChancla() {
    if (!this.ready()) return;
    // Iconic comedic rubber slap + sub boom
    this.tone(920, 320, 0.08, 'sine', 0.22);
    this.noise(0.14, 1500, 0.8, 'bandpass', 0.72, 0.035);
    this.tone(190, 42, 0.24, 'sine', 0.75, 0.035);
    this.tone(420, 120, 0.12, 'triangle', 0.38, 0.04);
  }

  public playArmorClink() {
    if (!this.ready()) return;
    this.tone(1150, 920, 0.07, 'square', 0.12);
  }

  public playCoin() {
    if (!this.ready()) return;
    const now = performance.now();
    if (now - this.lastCoinAt > 650) this.coinStreak = 0;
    if (now - this.lastCoinAt < 48) return;
    this.lastCoinAt = now;
    const note = PENTATONIC[this.coinStreak % PENTATONIC.length];
    this.coinStreak++;
    this.tone(note, note * 1.01, 0.11, 'sine', 0.22);
    this.tone(note * 1.5, note * 1.5, 0.12, 'triangle', 0.12, 0.03);
  }

  public playPlace() {
    if (!this.ready()) return;
    this.tone(240, 520, 0.1, 'sine', 0.35);
    this.tone(520, 680, 0.09, 'triangle', 0.22, 0.05);
  }

  public playUpgrade() {
    if (!this.ready()) return;
    this.tone(523, 523, 0.09, 'triangle', 0.26, 0);
    this.tone(659, 659, 0.09, 'triangle', 0.26, 0.06);
    this.tone(784, 1046, 0.18, 'sine', 0.32, 0.12);
  }

  public playCashRegister() {
    if (!this.ready()) return;
    this.noise(0.05, 3200, 1.5, 'highpass', 0.2);
    this.tone(1046.5, 1046.5, 0.12, 'sine', 0.28, 0.03);
    this.tone(1568, 1568, 0.26, 'sine', 0.3, 0.09);
  }

  public playGlue() {
    if (!this.ready()) return;
    const now = performance.now();
    if (now - this.lastGlueAt < 260) return;
    this.lastGlueAt = now;
    this.tone(180, 340, 0.09, 'sine', 0.16);
  }

  public playFan() {
    if (!this.ready()) return;
    const now = performance.now();
    if (now - this.lastFanAt < 380) return;
    this.lastFanAt = now;
    this.noise(0.16, 650, 0.9, 'bandpass', 0.14);
  }

  public playSlurp() {
    if (!this.ready()) return;
    this.tone(240, 820, 0.14, 'sine', 0.24);
    this.tone(820, 1180, 0.06, 'triangle', 0.2, 0.12);
  }

  public playDecoyPop() {
    if (!this.ready()) return;
    this.tone(300, 90, 0.18, 'sine', 0.42);
    this.noise(0.14, 1800, 1.0, 'bandpass', 0.35);
    this.tone(480, 760, 0.12, 'triangle', 0.24, 0.04);
  }

  public playDome() {
    if (!this.ready()) return;
    this.tone(660, 990, 0.25, 'sine', 0.3);
    this.tone(1320, 1320, 0.38, 'sine', 0.22, 0.05);
    this.tone(1980, 1760, 0.3, 'triangle', 0.12, 0.1);
  }

  public playBite() {
    if (!this.ready()) return;
    const now = performance.now();
    if (now - this.lastBiteAt < 220) return;
    this.lastBiteAt = now;
    this.tone(520, 290, 0.09, 'triangle', 0.26);
    this.noise(0.05, 1600, 1.5, 'bandpass', 0.18);
  }

  public playCakeKo() {
    if (!this.ready()) return;
    this.tone(392, 370, 0.18, 'sawtooth', 0.16, 0);
    this.tone(349, 320, 0.2, 'sawtooth', 0.16, 0.16);
    this.tone(293, 210, 0.4, 'sawtooth', 0.18, 0.34);
  }

  public playBossHorn() {
    if (!this.ready()) return;
    this.tone(146.8, 138.6, 0.32, 'sawtooth', 0.26, 0);
    this.tone(220, 207.6, 0.32, 'triangle', 0.22, 0);
    this.tone(146.8, 110, 0.48, 'sawtooth', 0.3, 0.36);
    this.tone(220, 165, 0.48, 'triangle', 0.24, 0.36);
  }

  public playSugarRush() {
    if (!this.ready()) return;
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      this.tone(f, f * 1.03, 0.14, 'triangle', 0.24, i * 0.045);
    });
  }

  public playWaveClear() {
    if (!this.ready()) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f, 0.18, 'triangle', 0.25, i * 0.075);
    });
  }

  public playVictory() {
    if (!this.ready()) return;
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.44];
    notes.forEach((f, i) => {
      this.tone(f, f, i === 4 ? 0.5 : 0.14, 'triangle', 0.3, times[i]);
      this.tone(f * 0.5, f * 0.5, i === 4 ? 0.5 : 0.12, 'sine', 0.18, times[i]);
    });
  }

  /** Rising whoosh + shimmer used while the new-gear reveal charges up. */
  public playRevealCharge() {
    if (!this.ready()) return;
    this.noise(1.3, 600, 1.2, 'bandpass', 0.16);
    for (let i = 0; i < 9; i++) {
      const f = 220 * Math.pow(1.19, i);
      this.tone(f, f * 1.5, 0.22, 'sine', 0.12, i * 0.12);
    }
  }

  /** Big triumphant fanfare when the new weapon/trap bursts out. */
  public playRevealBoom() {
    if (!this.ready()) return;
    this.noise(0.5, 300, 0.8, 'lowpass', 0.4);
    this.tone(110, 50, 0.5, 'sine', 0.45);
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.tone(f, f, 0.9, 'triangle', 0.22, 0.02 + i * 0.07);
      this.tone(f * 2, f * 2, 0.6, 'sine', 0.08, 0.1 + i * 0.07);
    });
    const run = [1046.5, 1318.5, 1568, 2093];
    run.forEach((f, i) => this.tone(f, f, 0.18, 'sine', 0.14, 0.55 + i * 0.08));
  }

  public playDefeat() {
    if (!this.ready()) return;
    const notes = [392, 369.99, 349.23, 293.66];
    notes.forEach((f, i) => {
      this.tone(f, i === 3 ? f * 0.85 : f, i === 3 ? 0.55 : 0.2, 'triangle', 0.28, i * 0.19);
    });
  }

  public playUi() {
    if (!this.ready()) return;
    this.tone(580, 740, 0.055, 'sine', 0.18);
  }

  private startBgmLoop() {
    if (this.bgmTimer !== null) return;
    // Cheerful bouncy pizzicato bakery-chase groove (C major / A minor playful)
    const bassPlay = [130.8, 196.0, 146.8, 196.0, 164.8, 196.0, 174.6, 196.0];
    const melPlay = [523.2, 0, 659.2, 587.3, 784.0, 0, 659.2, 523.2, 587.3, 659.2, 698.5, 0, 659.2, 587.3, 523.2, 0];
    const bassBoss = [110.0, 110.0, 130.8, 110.0, 146.8, 138.6, 130.8, 123.5];
    const melBoss = [440, 0, 523.2, 493.8, 440, 587.3, 554.3, 0, 440, 523.2, 659.2, 0, 587.3, 523.2, 493.8, 0];

    const tick = () => {
      const interval = this.bgmMode === 'boss' ? 165 : this.bgmMode === 'play' ? 205 : 290;
      if (this.ctx && this.musicGain && this.ctx.state === 'running' && !this.musicMuted && !this.hiddenMuted) {
        const s = this.bgmStep;
        if (s % 2 === 0) {
          const bArr = this.bgmMode === 'boss' ? bassBoss : bassPlay;
          const bf = bArr[(s / 2) % bArr.length];
          this.tone(bf, bf * 0.98, 0.14, 'triangle', 0.45, 0, this.musicGain);
        }
        const mArr = this.bgmMode === 'boss' ? melBoss : melPlay;
        const mf = mArr[s % mArr.length];
        if (mf > 0 && (this.bgmMode !== 'calm' || s % 2 === 0)) {
          this.tone(mf, mf, 0.11, 'sine', this.bgmMode === 'calm' ? 0.28 : 0.34, 0, this.musicGain);
        }
        this.bgmStep = (this.bgmStep + 1) % 16;
      }
      this.bgmTimer = window.setTimeout(tick, interval);
    };
    this.bgmTimer = window.setTimeout(tick, 220);
  }

  public dispose() {
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const sound = new SoundEngine();
