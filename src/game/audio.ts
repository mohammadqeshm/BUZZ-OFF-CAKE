import type { BugKind } from './types';

/**
 * File-based audio player. Every sound in the game is a real audio file shipped in
 * `public/audio/` (no sound is synthesised in code):
 *   - sfx/       OGG effects (used by every modern browser)
 *   - sfx-mp3/   the same effects as MP3, only downloaded by browsers without OGG support (older iPhones)
 *   - music/     seamless MP3 loops
 */
const AUDIO_DIR = 'audio';

type SfxDef = {
  /** File name(s) without extension. With several files a random one is picked every time. */
  files: string[];
  vol?: number;
  /** Minimum time between two plays (ms), so crowds never turn into a wall of noise. */
  gap?: number;
  /** Random pitch variation, 0.05 = ±5%. */
  jitter?: number;
  /** Lower the music for this many seconds so the jingle can shine. */
  duck?: number;
};

const SFX = {
  // Weapons
  swatHit: { files: ['swat_hit_1', 'swat_hit_2', 'swat_hit_3'], gap: 40, jitter: 0.05 },
  swatMiss: { files: ['swat_miss_1', 'swat_miss_2'], gap: 40, jitter: 0.06 },
  swatGold: { files: ['swat_gold'], gap: 40, jitter: 0.02 },
  spray: { files: ['spray_1', 'spray_2'], gap: 75, jitter: 0.08 },
  zapSmall: { files: ['zap_small'], gap: 70, jitter: 0.08 },
  zapBig: { files: ['zap_big_1', 'zap_big_2'], gap: 80, jitter: 0.06 },
  chancla: { files: ['chancla'], gap: 60, jitter: 0.04 },
  frost: { files: ['frost'], gap: 80, jitter: 0.03 },
  explosion: { files: ['explosion_1', 'explosion_2'], gap: 90, jitter: 0.06 },
  laser: { files: ['laser'], gap: 80, jitter: 0.03 },
  shrink: { files: ['shrink'], gap: 80, jitter: 0.04 },
  sniper: { files: ['sniper'], gap: 80, jitter: 0.03 },
  thunder: { files: ['thunder'], gap: 120, jitter: 0.05 },
  partyHorn: { files: ['party_horn'], gap: 150 },
  timeWarp: { files: ['time_warp'], gap: 200 },
  rollingPin: { files: ['rolling_pin'], gap: 100, jitter: 0.04 },
  magic: { files: ['magic'], gap: 250 },
  empty: { files: ['nope'], gap: 250 },

  // Bugs & bosses
  splat: { files: ['splat_1', 'splat_2', 'splat_3', 'splat_4'], gap: 35, jitter: 0.05 },
  buzzDeath: { files: ['mosquito_die_1', 'mosquito_die_2', 'mosquito_die_3'], gap: 35, jitter: 0.06 },
  pop: { files: ['pop'], gap: 40, jitter: 0.06 },
  clink: { files: ['clink_1', 'clink_2'], gap: 60, jitter: 0.05 },
  bossHorn: { files: ['boss_horn'], gap: 400, duck: 1.8 },
  bossRage: { files: ['boss_rage'], gap: 400 },
  bossDeath: { files: ['boss_die'], gap: 200 },
  slam: { files: ['slam'], gap: 90, jitter: 0.05 },
  gust: { files: ['gust'], gap: 400 },
  screech: { files: ['screech'], gap: 300 },
  blink: { files: ['blink'], gap: 90, jitter: 0.04 },
  shieldUp: { files: ['shield_up'], gap: 200 },
  shieldBreak: { files: ['shield_break'], gap: 200 },

  // Traps & gadgets
  place: { files: ['place'], gap: 40, jitter: 0.03 },
  upgrade: { files: ['upgrade'], gap: 90 },
  trapBreak: { files: ['trap_break'], gap: 90, jitter: 0.05 },
  trapLand: { files: ['trap_land'], gap: 90, jitter: 0.05 },
  turret: { files: ['turret'], gap: 80, jitter: 0.05 },
  fire: { files: ['fire'], gap: 120, jitter: 0.05 },
  supernova: { files: ['supernova'], gap: 200 },
  glue: { files: ['glue_1', 'glue_2'], gap: 260, jitter: 0.08 },
  fan: { files: ['fan'], gap: 380, jitter: 0.05 },
  slurp: { files: ['slurp'], gap: 60, jitter: 0.07 },
  dome: { files: ['dome'], gap: 200 },

  // Cakes, coins & UI
  bite: { files: ['bite_1', 'bite_2'], gap: 220, jitter: 0.07 },
  cakeKo: { files: ['cake_ko'], gap: 300 },
  coin: { files: ['coin'], gap: 48 },
  cash: { files: ['cash'], gap: 80 },
  click: { files: ['ui_click'], gap: 40 },
  sugarRush: { files: ['sugar_rush'], gap: 300 },
  waveClear: { files: ['wave_clear'], gap: 300, duck: 1.2 },
  victory: { files: ['victory'], gap: 500, duck: 3 },
  defeat: { files: ['defeat'], gap: 500, duck: 2.8 },
  revealCharge: { files: ['reveal_charge'], gap: 300, duck: 1.5 },
  revealBoom: { files: ['reveal_boom'], gap: 300, duck: 1.8 },
} satisfies Record<string, SfxDef>;

type SfxName = keyof typeof SFX;

export type BgmMode = 'calm' | 'play' | 'boss';

/** `len` is the loop length in seconds. Each file carries LOOP_PAD extra seconds on both ends, so loops are gapless. */
const MUSIC: Record<BgmMode, { file: string; len: number }> = {
  calm: { file: 'menu', len: 40 },
  play: { file: 'play', len: 72.72728 },
  boss: { file: 'boss', len: 49.23077 },
};
const LOOP_PAD = 0.1;

const SFX_LEVEL = 0.65;
const MUSIC_LEVEL = 0.45;
const DUCKED = 0.3;
const FADE = 0.6;
const MAX_VOICES = 18;

/** Coins climb a pentatonic scale while they keep dropping in quick succession. */
const COIN_STEPS = [1, 1.125, 1.25, 1.5, 1.667, 2];

/** Winged insects die with a real (falling) buzz; the value is their pitch. */
const BUZZERS: Partial<Record<BugKind, number>> = {
  mosquito: 1,
  fruitfly: 1.2,
  fly: 0.85,
  wasp: 0.75,
  moth: 0.7,
  firefly: 0.9,
  ladybug: 0.8,
  cicada: 0.75,
  dragonfly: 0.7,
  queenbee: 0.75,
};

type LegacyAudioWindow = {
  webkitAudioContext?: typeof AudioContext;
  webkitOfflineAudioContext?: typeof OfflineAudioContext;
};

type MusicVoice = { mode: BgmMode; stop: () => void };

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxMuted = false;
  private musicMuted = false;
  private hiddenMuted = false;
  private lastUnlockAt = -Infinity;

  private useOgg = true;
  private decoder: BaseAudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  /** Plain <audio> players, used only when the page may not fetch files (index.html opened from disk). */
  private elements = new Map<string, HTMLAudioElement>();
  private musicFiles = new Map<BgmMode, Promise<ArrayBuffer | null>>();

  private lastPlayed = new Map<SfxName, number>();
  private lastVariant = new Map<SfxName, number>();
  private voices = 0;
  private coinStreak = 0;
  private lastCoinAt = 0;

  private bgmMode: BgmMode = 'calm';
  private music: MusicVoice | null = null;
  private musicLoading: BgmMode | null = null;

  constructor() {
    if (typeof window === 'undefined') return;
    this.useOgg = !!document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"');
    const legacy = window as unknown as LegacyAudioWindow;
    const Offline = window.OfflineAudioContext || legacy.webkitOfflineAudioContext;
    try {
      // Decoding through an offline context lets us prepare every file before the first tap
      // without touching the browser's autoplay policy.
      if (Offline) this.decoder = new Offline(1, 1, 44100);
    } catch {
      this.decoder = null;
    }
    this.preloadSfx();

    // Browsers only allow audio after a user gesture (and phones may interrupt it later on),
    // so any tap / click / key press starts or resumes the sound.
    const wake = () => {
      if (!this.ctx || this.ctx.state !== 'running') this.unlock();
    };
    for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
      window.addEventListener(ev, wake, { capture: true, passive: true });
    }
  }

  // ----- loading -----

  private sfxUrl(file: string, ogg = this.useOgg) {
    return ogg ? `${AUDIO_DIR}/sfx/${file}.ogg` : `${AUDIO_DIR}/sfx-mp3/${file}.mp3`;
  }

  private async fetchFile(url: string): Promise<ArrayBuffer> {
    if (window.location.protocol === 'file:') throw new Error('fetch is blocked on file://');
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.arrayBuffer();
  }

  private decode(data: ArrayBuffer): Promise<AudioBuffer> {
    return new Promise((resolve, reject) => {
      if (!this.decoder) return reject(new Error('Web Audio unavailable'));
      // Old Safari only knows the callback form, everything else also returns a promise.
      const p = this.decoder.decodeAudioData(data, resolve, reject) as Promise<AudioBuffer> | undefined;
      p?.catch(reject);
    });
  }

  private preloadSfx() {
    const files = new Set(Object.values(SFX).flatMap((d) => d.files));
    files.forEach((file) => void this.loadSfx(file));
  }

  private async loadSfx(file: string) {
    try {
      this.buffers.set(file, await this.decode(await this.fetchFile(this.sfxUrl(file))));
      return;
    } catch {
      // fall through
    }
    if (window.location.protocol !== 'file:' && this.useOgg) {
      try {
        this.buffers.set(file, await this.decode(await this.fetchFile(this.sfxUrl(file, false))));
        return;
      } catch {
        // fall through
      }
    }
    const el = new Audio(this.sfxUrl(file));
    el.preload = 'auto';
    this.elements.set(file, el);
  }

  // ----- autoplay, mute & visibility -----

  /** Must be called from a user gesture. Safe to call as often as you like. */
  public unlock() {
    if (typeof window === 'undefined') return;
    this.lastUnlockAt = performance.now();
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as LegacyAudioWindow).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        // Gentle limiter: many effects at once stay punchy without clipping
        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -8;
        limiter.knee.value = 6;
        limiter.ratio.value = 14;
        limiter.attack.value = 0.001;
        limiter.release.value = 0.14;
        this.sfxGain.connect(limiter);
        limiter.connect(this.ctx.destination);
        this.musicGain.connect(this.ctx.destination);
        this.ctx.onstatechange = () => this.updateMusic();
        this.applyGains();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state !== 'running' && !this.hiddenMuted) this.ctx.resume().catch(() => {});
    this.updateMusic();
  }

  public setMuted(sfx: boolean, music: boolean) {
    // Called on every save: leave a running music duck alone unless a switch really changed
    if (sfx !== this.sfxMuted || music !== this.musicMuted) {
      this.sfxMuted = sfx;
      this.musicMuted = music;
      this.applyGains();
    }
    this.updateMusic();
  }

  public setHidden(hidden: boolean) {
    this.hiddenMuted = hidden;
    this.applyGains();
    if (this.ctx) {
      // Freeze everything while the tab is in the background, then carry on where it stopped
      if (hidden) this.ctx.suspend().catch(() => {});
      else this.ctx.resume().catch(() => {});
    }
    this.updateMusic();
  }

  public setBgmMode(mode: BgmMode) {
    this.bgmMode = mode;
    this.updateMusic();
  }

  private applyGains() {
    if (!this.ctx || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(this.sfxMuted ? 0 : SFX_LEVEL, now, 0.03);
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0 : MUSIC_LEVEL, now, 0.08);
  }

  private duckMusic(seconds: number) {
    if (!this.ctx || !this.musicGain || this.musicMuted) return;
    const now = this.ctx.currentTime;
    const g = this.musicGain.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(MUSIC_LEVEL * DUCKED, now, 0.05);
    g.setTargetAtTime(MUSIC_LEVEL, now + seconds, 0.3);
  }

  // ----- effects -----

  private play(name: SfxName, rate = 1, vol = 1) {
    if (this.sfxMuted || this.hiddenMuted) return;
    const def: SfxDef = SFX[name];
    const now = performance.now();
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < (def.gap ?? 0)) return;

    // Never repeat the same variation twice in a row
    let v = Math.floor(Math.random() * def.files.length);
    if (def.files.length > 1 && v === this.lastVariant.get(name)) v = (v + 1) % def.files.length;
    const file = def.files[v];
    const pitch = rate * (1 + (Math.random() * 2 - 1) * (def.jitter ?? 0));
    const volume = vol * (def.vol ?? 1);

    const buffer = this.buffers.get(file);
    // Jingles always get through, even in the biggest crowd
    if (this.voices >= MAX_VOICES && !def.duck) return;
    if (buffer) {
      if (!this.ctx || !this.sfxGain) return;
      // The very first tap: the context needs a few ms to start, the effect is queued until then
      if (this.ctx.state !== 'running' && now - this.lastUnlockAt > 300) return;
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = buffer;
      src.playbackRate.value = pitch;
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(this.sfxGain);
      this.voices++;
      src.onended = () => {
        this.voices--;
        gain.disconnect();
      };
      src.start();
    } else {
      const el = this.elements.get(file);
      if (!el || this.lastUnlockAt === -Infinity) return;
      const shot = el.cloneNode() as HTMLAudioElement;
      shot.volume = Math.min(1, volume * SFX_LEVEL);
      shot.preservesPitch = false;
      shot.playbackRate = pitch;
      this.voices++;
      shot.onended = () => {
        this.voices--;
      };
      shot.play().catch(() => {
        this.voices--;
      });
    }
    this.lastPlayed.set(name, now);
    this.lastVariant.set(name, v);
    if (def.duck) this.duckMusic(def.duck);
  }

  public playSwat(hit: boolean, golden = false) {
    this.play(hit ? (golden ? 'swatGold' : 'swatHit') : 'swatMiss');
  }

  public playSplat(combo = 1) {
    this.play('splat', Math.min(1.35, 0.94 + combo * 0.03));
  }

  /** A bug was defeated: winged insects buzz out, bosses go down big, everything else splats. */
  public playBugDeath(kind: BugKind, isBoss: boolean, combo = 1) {
    if (isBoss) return this.play('bossDeath');
    const buzz = BUZZERS[kind];
    if (buzz === undefined) return this.playSplat(combo);
    this.play('buzzDeath', buzz * Math.min(1.2, 0.97 + combo * 0.02));
  }

  public playSpray() {
    this.play('spray');
  }

  public playZap(big = false) {
    this.play(big ? 'zapBig' : 'zapSmall');
  }

  public playChancla() {
    this.play('chancla');
  }

  public playFrost() {
    this.play('frost');
  }

  public playExplosion() {
    this.play('explosion');
  }

  public playLaser() {
    this.play('laser');
  }

  public playShrink() {
    this.play('shrink');
  }

  public playSniper() {
    this.play('sniper');
  }

  public playThunder() {
    this.play('thunder');
  }

  public playPartyHorn() {
    this.play('partyHorn');
  }

  public playTimeWarp() {
    this.play('timeWarp');
  }

  public playRollingPin() {
    this.play('rollingPin');
  }

  public playMagic() {
    this.play('magic');
  }

  /** Weapon ran dry / trap is about to break. */
  public playEmpty() {
    this.play('empty');
  }

  public playArmorClink() {
    this.play('clink');
  }

  public playCoin() {
    const now = performance.now();
    if (now - this.lastCoinAt > 650) this.coinStreak = 0;
    if (now - this.lastCoinAt < 48) return;
    this.lastCoinAt = now;
    this.play('coin', COIN_STEPS[this.coinStreak % COIN_STEPS.length]);
    this.coinStreak++;
  }

  public playPlace() {
    this.play('place');
  }

  public playUpgrade() {
    this.play('upgrade');
  }

  public playCashRegister() {
    this.play('cash');
  }

  public playGlue() {
    this.play('glue');
  }

  public playFan() {
    this.play('fan');
  }

  public playTurret() {
    this.play('turret');
  }

  public playFire() {
    this.play('fire');
  }

  public playSupernova() {
    this.play('supernova');
  }

  public playSlurp() {
    this.play('slurp');
  }

  public playPop() {
    this.play('pop');
  }

  public playTrapBreak() {
    this.play('trapBreak');
  }

  public playTrapLand() {
    this.play('trapLand');
  }

  public playDome() {
    this.play('dome');
  }

  public playBite() {
    this.play('bite');
  }

  public playCakeKo() {
    this.play('cakeKo');
  }

  public playBossHorn() {
    this.play('bossHorn');
  }

  public playBossRage() {
    this.play('bossRage');
  }

  public playSlam() {
    this.play('slam');
  }

  public playGust() {
    this.play('gust');
  }

  public playScreech() {
    this.play('screech');
  }

  public playBlink() {
    this.play('blink');
  }

  public playShieldUp() {
    this.play('shieldUp');
  }

  public playShieldBreak() {
    this.play('shieldBreak');
  }

  public playSugarRush() {
    this.play('sugarRush');
  }

  public playWaveClear() {
    this.play('waveClear');
  }

  public playVictory() {
    this.play('victory');
  }

  /** Rising roll used while the new-gear reveal charges up. */
  public playRevealCharge() {
    this.play('revealCharge');
  }

  /** Big triumphant fanfare when the new weapon/trap bursts out. */
  public playRevealBoom() {
    this.play('revealBoom');
  }

  public playDefeat() {
    this.play('defeat');
  }

  public playUi() {
    this.play('click');
  }

  // ----- music -----

  private fetchMusic(mode: BgmMode): Promise<ArrayBuffer | null> {
    let p = this.musicFiles.get(mode);
    if (!p) {
      p = this.fetchFile(`${AUDIO_DIR}/music/${MUSIC[mode].file}.mp3`).catch(() => null);
      this.musicFiles.set(mode, p);
    }
    return p;
  }

  /** Brings the music in line with the current mode, mute switches and tab visibility. */
  private updateMusic() {
    if (typeof window === 'undefined') return;
    if (this.musicMuted) {
      this.music?.stop();
      this.music = null;
      return;
    }
    // Muted players never download music; everybody else gets the next track ahead of time
    void this.fetchMusic(this.bgmMode).then(() => {
      if (!this.musicMuted) void this.fetchMusic(this.bgmMode === 'calm' ? 'play' : 'boss');
    });
    if (!this.ctx || this.ctx.state !== 'running' || this.hiddenMuted) return;
    if (this.music?.mode === this.bgmMode || this.musicLoading === this.bgmMode) return;
    void this.startMusic(this.bgmMode);
  }

  private async startMusic(mode: BgmMode) {
    this.musicLoading = mode;
    const data = await this.fetchMusic(mode);
    let buffer: AudioBuffer | null = null;
    try {
      // Only the playing track stays decoded in memory (decoding consumes its input, hence the copy)
      if (data) buffer = await this.decode(data.slice(0));
    } catch {
      buffer = null;
    }
    if (this.musicLoading !== mode) return; // a newer request took over
    this.musicLoading = null;
    if (this.musicMuted || this.bgmMode !== mode || !this.ctx || !this.musicGain) return this.updateMusic();
    // The previous track keeps playing until the new one is ready, then they crossfade
    this.music?.stop();
    this.music = buffer ? this.musicFromBuffer(mode, buffer) : this.musicFromElement(mode);
  }

  private musicFromBuffer(mode: BgmMode, buffer: AudioBuffer): MusicVoice {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    const fade = ctx.createGain();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = LOOP_PAD;
    src.loopEnd = LOOP_PAD + MUSIC[mode].len;
    fade.gain.setValueAtTime(0, ctx.currentTime);
    fade.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE / 2);
    src.connect(fade);
    fade.connect(this.musicGain!);
    src.start(0, LOOP_PAD);
    src.onended = () => fade.disconnect();
    return {
      mode,
      stop: () => {
        const t = ctx.currentTime;
        fade.gain.cancelScheduledValues(t);
        fade.gain.setTargetAtTime(0, t, FADE / 4);
        src.stop(t + FADE);
      },
    };
  }

  private musicFromElement(mode: BgmMode): MusicVoice {
    const el = new Audio(`${AUDIO_DIR}/music/${MUSIC[mode].file}.mp3`);
    el.loop = true;
    el.volume = MUSIC_LEVEL;
    const sync = () => {
      if (document.hidden) el.pause();
      else el.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', sync);
    sync();
    return {
      mode,
      stop: () => {
        document.removeEventListener('visibilitychange', sync);
        el.pause();
      },
    };
  }

  public dispose() {
    this.music?.stop();
    this.music = null;
    this.musicLoading = null;
    if (this.ctx) {
      this.ctx.onstatechange = null;
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const sound = new SoundEngine();
