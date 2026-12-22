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

/**
 * Lightweight platform bridge.
 * No third-party SDKs are bundled yet — drop in YouTube Playables, Poki,
 * CrazyGames, or Playgama hooks right inside these methods when publishing.
 */
export const platformBridge = {
  gameplayStart() {
    // e.g. PokiSDK.gameplayStart() / ytgame.game.firstFrameReady()
  },
  gameplayStop() {
    // e.g. PokiSDK.gameplayStop()
  },
  happyTime(_intensity = 1) {
    // e.g. CrazyGames.SDK.game.happytime()
  },
  loadSave(): SaveData {
    const fallback = createDefaultSave();
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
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
      return merged;
    } catch {
      return fallback;
    }
  },
  writeSave(save: SaveData) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota/sandbox restrictions gracefully
    }
  },
  clearSave(): SaveData {
    const fresh = createDefaultSave();
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore
    }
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
