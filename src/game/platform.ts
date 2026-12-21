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
import { POWER_ORDER, POWERS } from './powers';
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
        powerLvls: { ...fallback.powerLvls, ...(parsed.powerLvls || {}) },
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
      // Migration: stages 11-30 now each unlock a brand-new power. Grant the ones for stages
      // the player has already cleared.
      for (const pid of POWER_ORDER) {
        if ((merged.stars[POWERS[pid].unlockAfterLevel] || 0) > 0 && !merged.unlockedTools.includes(pid)) {
          merged.unlockedTools.push(pid);
        }
      }
      merged.unlockedLevel = Math.min(Math.max(1, merged.unlockedLevel), LEVELS.length);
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
  for (const id of POWER_ORDER) {
    if (!save.unlockedTools.includes(id)) continue;
    const pw = POWERS[id];
    const lvl = save.powerLvls?.[id] || 1;
    if (lvl < pw.maxMetaLvl && cash >= pw.metaCosts[lvl - 1]) return true;
  }
  for (const id of EMPIRE_ORDER) {
    const e = EMPIRE_UPGRADES[id];
    const lvl = save.empireLvls[id] || 0;
    if (lvl < e.maxLvl && cash >= e.costs[lvl]) return true;
  }
  return false;
}
