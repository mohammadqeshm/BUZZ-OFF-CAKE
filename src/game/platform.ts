import {
  createDefaultSave,
  DOME_GADGET,
  EMPIRE_ORDER,
  EMPIRE_UPGRADES,
  LEVELS,
  TRAP_ORDER,
  TRAPS,
  WEAPON_ORDER,
  WEAPONS,
} from './config';
import { SaveData, ToolId } from './types';

const SAVE_KEY = 'buzz_off_cake_guard_save_v1';

// ───────────────────────────── platform detection ─────────────────────────────
// `__PLATFORM__` is only defined by platform-specific builds (see platforms/playgama/build.mjs).
// The normal web build never touches any third-party SDK.
declare const __PLATFORM__: string | undefined;
export const PLATFORM: 'web' | 'playgama' =
  typeof __PLATFORM__ !== 'undefined' && __PLATFORM__ === 'playgama' ? 'playgama' : 'web';

/** Minimal typing of the parts of the Playgama Bridge (v2) SDK this game uses. */
interface PgEmitter {
  on(event: string, cb: (...args: never[]) => void): void;
}
interface PgBridge {
  initialize(opts?: unknown): Promise<unknown>;
  EVENT_NAME: Record<string, string>;
  platform: PgEmitter & {
    language?: string;
    isAudioEnabled?: boolean;
    sendMessage(msg: string, data?: unknown): Promise<unknown>;
  };
  storage: {
    get(key: string, tryParseJson?: boolean): Promise<unknown>;
    set(key: string, value: unknown): Promise<unknown>;
    delete(key: string): Promise<unknown>;
  };
  advertisement: PgEmitter & {
    isInterstitialSupported?: boolean;
    isRewardedSupported?: boolean;
    showInterstitial(placement?: string): void;
    showRewarded(placement?: string): void;
  };
}
const getBridge = (): PgBridge | undefined =>
  PLATFORM === 'playgama' ? ((window as unknown as { bridge?: PgBridge }).bridge ?? undefined) : undefined;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = window.setTimeout(() => reject(new Error('timeout')), ms);
    p.then(
      (v) => {
        window.clearTimeout(t);
        resolve(v);
      },
      (e) => {
        window.clearTimeout(t);
        reject(e);
      }
    );
  });
}

// ───────────────────────────── key/value storage ─────────────────────────────
// Web build: localStorage. Playgama build: Bridge storage (the platform requires it; localStorage is never used).
// Reads are synchronous from an in-memory cache that `platformBridge.init()` fills before the game starts.
const cache = new Map<string, string>();
const pendingWrites = new Map<string, string | null>();
let flushTimer: number | null = null;

function flushPending() {
  flushTimer = null;
  const b = getBridge();
  if (!b) return;
  for (const [k, v] of pendingWrites) {
    (v === null ? b.storage.delete(k) : b.storage.set(k, v)).catch(() => {});
  }
  pendingWrites.clear();
}

export const kv = {
  get(key: string): string | null {
    if (PLATFORM === 'playgama') return cache.get(key) ?? null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    if (PLATFORM === 'playgama') {
      cache.set(key, value);
      pendingWrites.set(key, value);
      if (flushTimer === null) flushTimer = window.setTimeout(flushPending, 400);
      return;
    }
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota/sandbox restrictions gracefully
    }
  },
  remove(key: string) {
    if (PLATFORM === 'playgama') {
      cache.delete(key);
      pendingWrites.set(key, null);
      if (flushTimer === null) flushTimer = window.setTimeout(flushPending, 400);
      return;
    }
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};

// ───────────────────────────── ads & lifecycle ─────────────────────────────
type AdOutcome = 'rewarded' | 'dismissed' | 'failed';
let rewardedWaiter: ((state: string) => void) | null = null;
let interstitialWaiter: ((state: string) => void) | null = null;
const pauseListeners = new Set<(paused: boolean) => void>();
const audioListeners = new Set<(enabled: boolean) => void>();
let platformLanguage = (typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en').slice(0, 2).toLowerCase();
let sdkReady = false;

const sendMsg = (msg: string, data?: unknown) => {
  const b = getBridge();
  if (!b || !sdkReady) return;
  try {
    b.platform.sendMessage(msg, data).catch(() => {});
  } catch {
    // never let a platform hiccup break the game
  }
};

/**
 * Platform bridge. On the plain web build everything is a safe no-op (rewarded ads run a short DEMO break);
 * on the Playgama build it talks to the Playgama Bridge SDK (storage, ads, pause/audio events, lifecycle messages).
 */
export const platformBridge = {
  /** `sdk` = real ads through a platform SDK, `demo` = placeholder ad break (no ad network on the plain web build). */
  adMode: (PLATFORM === 'playgama' ? 'sdk' : 'demo') as 'sdk' | 'demo',
  get language(): string {
    return platformLanguage;
  },

  /** Must finish before the game starts: initialises the SDK and pre-loads the cloud save. Never throws. */
  async init(): Promise<void> {
    if (PLATFORM !== 'playgama') return;
    const b = getBridge();
    if (!b) return;
    try {
      await withTimeout(b.initialize(), 7000);
      sdkReady = true;
    } catch (err) {
      console.warn('[BUZZ OFF CAKE] Playgama Bridge did not initialise, running offline', err);
      return;
    }
    try {
      if (b.platform.language) platformLanguage = String(b.platform.language).slice(0, 2).toLowerCase();
    } catch {
      // keep the browser language
    }
    for (const key of [SAVE_KEY, 'buzz_off_cake_tutorial_v1']) {
      try {
        const v = await withTimeout(b.storage.get(key, false), 4000);
        if (typeof v === 'string') cache.set(key, v);
        else if (v && typeof v === 'object') cache.set(key, JSON.stringify(v));
      } catch {
        // no save yet / storage unavailable
      }
    }
    // Universal pause + audio handlers (ads, tab switches, system pauses all arrive through these events)
    try {
      b.platform.on(b.EVENT_NAME.PAUSE_STATE_CHANGED, ((paused: boolean) => {
        pauseListeners.forEach((fn) => fn(!!paused));
      }) as never);
      b.platform.on(b.EVENT_NAME.AUDIO_STATE_CHANGED, ((enabled: boolean) => {
        audioListeners.forEach((fn) => fn(!!enabled));
      }) as never);
      b.advertisement.on(b.EVENT_NAME.REWARDED_STATE_CHANGED, ((state: string) => rewardedWaiter?.(state)) as never);
      b.advertisement.on(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, ((state: string) => interstitialWaiter?.(state)) as never);
    } catch (err) {
      console.warn('[BUZZ OFF CAKE] could not subscribe to platform events', err);
    }
  },
  isAudioEnabled(): boolean {
    const b = getBridge();
    return !b || !sdkReady || b.platform.isAudioEnabled !== false;
  },
  onPause(fn: (paused: boolean) => void): () => void {
    pauseListeners.add(fn);
    return () => pauseListeners.delete(fn);
  },
  onAudio(fn: (enabled: boolean) => void): () => void {
    audioListeners.add(fn);
    return () => audioListeners.delete(fn);
  },
  /** The first playable frame is on screen. */
  gameReady() {
    sendMsg('game_ready');
  },
  levelStarted(id: number) {
    sendMsg('level_started', { world: 'bakery', level: String(id) });
  },
  levelEnded(id: number, victory: boolean) {
    sendMsg(victory ? 'level_completed' : 'level_failed', { world: 'bakery', level: String(id) });
  },
  levelPaused(id: number, paused: boolean) {
    sendMsg(paused ? 'level_paused' : 'level_resumed', { world: 'bakery', level: String(id) });
  },

  /** Opt-in "watch an ad to double your coins" support (hidden when a platform has no rewarded ads). */
  rewardedSupported(): boolean {
    if (PLATFORM !== 'playgama') return true; // demo ad break
    const b = getBridge();
    return !!b && sdkReady && b.advertisement.isRewardedSupported === true;
  },
  /** Resolves 'rewarded' ONLY if the player really watched the ad (grant rewards on this and nothing else). */
  showRewarded(placement = 'double_coins'): Promise<AdOutcome> {
    const b = getBridge();
    if (!b || !sdkReady) return Promise.resolve('failed');
    return new Promise<AdOutcome>((resolve) => {
      let granted = false;
      let finished = false;
      const done = (o: AdOutcome) => {
        if (finished) return;
        finished = true;
        rewardedWaiter = null;
        window.clearTimeout(guard);
        resolve(o);
      };
      const guard = window.setTimeout(() => done(granted ? 'rewarded' : 'failed'), 180000);
      rewardedWaiter = (state) => {
        if (state === 'rewarded') granted = true;
        else if (state === 'closed') done(granted ? 'rewarded' : 'dismissed');
        else if (state === 'failed') done(granted ? 'rewarded' : 'failed');
      };
      try {
        b.advertisement.showRewarded(placement);
      } catch {
        done('failed');
      }
    });
  },
  /** Interstitial at a natural pause. Resolves when it is closed / failed / skipped by the platform's pacing rules. */
  showInterstitial(placement = 'level_end'): Promise<void> {
    const b = getBridge();
    if (!b || !sdkReady || b.advertisement.isInterstitialSupported === false) return Promise.resolve();
    return new Promise<void>((resolve) => {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        interstitialWaiter = null;
        window.clearTimeout(guard);
        resolve();
      };
      const guard = window.setTimeout(done, 20000);
      interstitialWaiter = (state) => {
        if (state === 'closed' || state === 'failed') done();
      };
      try {
        b.advertisement.showInterstitial(placement);
      } catch {
        done();
      }
    });
  },

  gameplayStart() {
    // reserved for platforms that need an explicit "gameplay started" signal
  },
  gameplayStop() {
    // reserved for platforms that need an explicit "gameplay stopped" signal
  },
  happyTime(_intensity = 1) {
    // reserved (e.g. CrazyGames happytime)
  },
  loadSave(): SaveData {
    const fallback = createDefaultSave();
    try {
      const raw = kv.get(SAVE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const unlockedTools = Array.from(
        new Set<ToolId>(['swatter', 'glue', ...(Array.isArray(parsed.unlockedTools) ? parsed.unlockedTools : [])])
      );
      const merged: SaveData = {
        ...fallback,
        ...parsed,
        stars: { ...fallback.stars, ...(parsed.stars || {}) },
        weaponLvls: { ...fallback.weaponLvls, ...(parsed.weaponLvls || {}) },
        trapLvls: { ...fallback.trapLvls, ...(parsed.trapLvls || {}) },
        empireLvls: { ...fallback.empireLvls, ...(parsed.empireLvls || {}) },
        unlockedTools,
      };
      // Migration: the campaign used to end at stage 10. Players who had already
      // beaten it (and unlocked Endless) now continue straight into stage 11.
      const clearedLegacyFinale = merged.endlessUnlocked || (merged.stars[10] || 0) > 0;
      if (clearedLegacyFinale && merged.unlockedLevel < 11) merged.unlockedLevel = 11;
      // Migration: the campaign grew from 15 to 25 stages. Players who had already beaten
      // stage 15 (and unlocked Endless) continue straight into the new stage 16.
      const clearedStage15 = (merged.stars[15] || 0) > 0;
      if (clearedStage15 && merged.unlockedLevel < 16) merged.unlockedLevel = 16;
      // Migration: the campaign grew from 25 to 30 stages. Players who had already beaten
      // stage 25 continue straight into the new stage 26.
      const clearedStage25 = (merged.stars[25] || 0) > 0;
      if (clearedStage25 && merged.unlockedLevel < 26) merged.unlockedLevel = 26;
      // Migration: the old "Powers" system is gone. Drop any power ids from the save and grant the
      // weapon/trap that belongs to every stage the player has already cleared.
      delete (merged as unknown as Record<string, unknown>).powerLvls;
      const validTools = new Set<string>([...WEAPON_ORDER, ...TRAP_ORDER, 'dome']);
      merged.unlockedTools = merged.unlockedTools.filter((t) => validTools.has(t));
      for (const lv of LEVELS) {
        if (lv.unlockTool && (merged.stars[lv.id] || 0) > 0 && !merged.unlockedTools.includes(lv.unlockTool)) {
          merged.unlockedTools.push(lv.unlockTool);
        }
      }
      merged.unlockedLevel = Math.min(Math.max(1, merged.unlockedLevel), LEVELS.length);
      // Endless Frenzy belongs to players who beat the FINAL stage. Older saves may carry a stale flag
      // from when the campaign was shorter, so re-derive it from the stars of the last stage.
      merged.endlessUnlocked = (merged.stars[LEVELS.length] || 0) > 0;
      merged.endlessBestWave = Math.max(0, Number(merged.endlessBestWave) || 0);
      merged.bankCash = Math.max(0, Math.round(Number(merged.bankCash) || 0));
      return merged;
    } catch {
      return fallback;
    }
  },
  writeSave(save: SaveData) {
    kv.set(SAVE_KEY, JSON.stringify(save));
  },
  clearSave(): SaveData {
    const fresh = createDefaultSave();
    kv.remove(SAVE_KEY);
    return fresh;
  },
};

export function canAffordAnyUpgrade(save: SaveData): boolean {
  const cash = save.bankCash;
  for (const id of WEAPON_ORDER) {
    if (!save.unlockedTools.includes(id)) continue;
    const w = WEAPONS[id];
    const lvl = save.weaponLvls[id] || 1;
    if (lvl < w.maxMetaLvl && cash >= w.upgradeCosts[lvl - 1]) return true;
  }
  for (const id of TRAP_ORDER) {
    if (!save.unlockedTools.includes(id)) continue;
    const t = TRAPS[id];
    const lvl = save.trapLvls[id] || 1;
    if (lvl < t.maxMetaLvl && cash >= t.metaCosts[lvl - 1]) return true;
  }
  if (save.unlockedTools.includes('dome') && save.domeLvl < DOME_GADGET.maxMetaLvl) {
    if (cash >= DOME_GADGET.metaCosts[save.domeLvl - 1]) return true;
  }
  for (const id of EMPIRE_ORDER) {
    const e = EMPIRE_UPGRADES[id];
    const lvl = save.empireLvls[id] || 0;
    if (lvl < e.maxLvl && cash >= e.costs[lvl]) return true;
  }
  return false;
}
