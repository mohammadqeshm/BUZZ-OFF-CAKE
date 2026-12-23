import React, { useState } from 'react';
import {
  Home,
  Lock,
  Map,
  Music,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  Infinity as InfinityIcon,
} from 'lucide-react';
import {
  DOME_GADGET,
  EMPIRE_ORDER,
  EMPIRE_UPGRADES,
  getToolMeta,
  LEVELS,
  TRAP_ORDER,
  TRAPS,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/config';
import { canAffordAnyUpgrade } from '../game/platform';
import { EmpireUpgradeId, LevelResult, SaveData, TrapId, WeaponId } from '../game/types';
import { BrandLogo, CoinIcon, EmpireIcon, MoodFaceIcon, StarIcon, ToolIcon } from './ToolIcons';

interface TitleProps {
  save: SaveData;
  onPlay: () => void;
  onPlayEndless: () => void;
  onOpenLevels: () => void;
  onOpenShop: () => void;
}

export const TitleOverlay: React.FC<TitleProps> = ({ save, onPlay, onPlayEndless, onOpenLevels, onOpenShop }) => {
  const hasUpgrade = canAffordAnyUpgrade(save);
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between overflow-hidden px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:pt-[max(1.25rem,env(safe-area-inset-top))] sm:pb-[max(2rem,env(safe-area-inset-bottom))] short:pt-[max(0.5rem,env(safe-area-inset-top))] short:pb-[max(0.5rem,env(safe-area-inset-bottom))] short:px-[max(1rem,env(safe-area-inset-left))]">
      {/* Top-left subtle progress chip only if player has started */}
      <div className="w-full max-w-5xl flex items-center justify-between">
        {save.bankCash > 0 || totalStars > 0 ? (
          <div className="pointer-events-auto flex items-center gap-2">
            <div className="sticker-pill rounded-full px-3 py-1 flex items-center gap-1.5 font-display text-sm font-bold">
              <CoinIcon className="w-5 h-5" />
              <span>{save.bankCash}</span>
            </div>
            <div className="sticker-pill rounded-full px-3 py-1 flex items-center gap-1 font-display text-sm font-bold">
              <StarIcon filled className="w-4 h-4" />
              <span>{totalStars}/{LEVELS.length * 3}</span>
            </div>
          </div>
        ) : (
          <div />
        )}
        <div className="w-10" />
      </div>

      {/* Center-upper floating logo leaving the live 3D cake completely visible in the middle! */}
      <div className="animate-float-slow mt-14 sm:mt-3 short:mt-0 mb-auto max-w-full">
        <BrandLogo />
      </div>

      {/* Bottom crisp CTA cluster */}
      <div className="pointer-events-auto flex flex-col items-center gap-3 short:gap-1.5 pb-2 sm:pb-3 short:pb-0 animate-pop-in">
        <button
          data-tut="play"
          onClick={onPlay}
          className="sticker-btn animate-pulse-soft group flex items-center gap-3 rounded-2xl bg-[#22C55E] px-9 min-[380px]:px-11 sm:px-14 py-3.5 sm:py-4 short:py-2 short:px-10 font-display text-2xl sm:text-3xl short:text-xl font-bold text-[#FFF9EE] tracking-wide"
        >
          <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current" />
          <span className="text-stroke-sm">
            {save.unlockedLevel > 1 ? `PLAY LV.${save.unlockedLevel}` : 'PLAY'}
          </span>
        </button>

        <div className="flex items-center gap-3">
          <button
            data-tut="title-levels"
            onClick={onOpenLevels}
            className="sticker-btn-sm flex items-center gap-2 rounded-xl bg-[#FFF9EE] px-5 py-2.5 short:py-1.5 font-display text-base font-bold text-[#2B1810]"
          >
            <Map className="w-4 h-4 stroke-[2.8]" />
            <span>LEVELS</span>
          </button>
          <button
            onClick={onOpenShop}
            className="sticker-btn-sm relative flex items-center gap-2 rounded-xl bg-[#FFD166] px-5 py-2.5 short:py-1.5 font-display text-base font-bold text-[#2B1810]"
          >
            <ShoppingBag className="w-4 h-4 stroke-[2.8]" />
            <span>SHOP</span>
            {hasUpgrade && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#FF2E55] border-2 border-[#2B1810] animate-bounce" />
            )}
          </button>
        </div>

        {save.endlessUnlocked && (
          <button
            onClick={onPlayEndless}
            className="sticker-btn-sm flex items-center gap-2 rounded-xl bg-[#F59E0B] px-5 py-2 short:py-1 font-display text-base font-bold text-[#2B1810]"
          >
            <InfinityIcon className="w-5 h-5 stroke-[2.8]" />
            <span>ENDLESS FRENZY{save.endlessBestWave > 0 ? ` · BEST W${save.endlessBestWave}` : ''}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export { LevelSelectModal } from './LevelSelect';

interface ShopProps {
  save: SaveData;
  onBuyWeapon: (id: WeaponId) => void;
  onBuyTrap: (id: TrapId) => void;
  onBuyDome: () => void;
  onBuyEmpire: (id: EmpireUpgradeId) => void;
  onClose: () => void;
}

const Pips: React.FC<{ lvl: number; max: number; color: string }> = ({ lvl, max, color }) => (
  <div className="flex items-center gap-1 mt-1">
    {Array.from({ length: max }).map((_, i) => (
      <span
        key={i}
        className="h-2 flex-1 rounded-full border border-[#2B1810]"
        style={{ backgroundColor: i < lvl ? color : '#E8DFD1' }}
      />
    ))}
  </div>
);

export const ShopModal: React.FC<ShopProps> = ({
  save,
  onBuyWeapon,
  onBuyTrap,
  onBuyDome,
  onBuyEmpire,
  onClose,
}) => {
  const [tab, setTab] = useState<'gear' | 'traps' | 'empire'>('gear');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2B1810]/55 backdrop-blur-xs p-3 sm:p-5">
      <div className="sticker-panel animate-pop-in w-full max-w-2xl max-h-[94dvh] sm:max-h-[88dvh] rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-[#FF4D6D] border-b-[3px] border-[#2B1810]">
          <div className="flex items-center gap-2.5 text-[#FFF9EE]">
            <ShoppingBag className="hidden min-[380px]:block w-6 h-6 stroke-[2.8]" />
            <h2 className="font-display text-lg min-[380px]:text-xl sm:text-2xl font-bold text-stroke-xs">BAKERY SHOP</h2>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div className="flex items-center gap-1.5 rounded-full bg-[#FFF9EE] border-2 border-[#2B1810] px-2 sm:px-3 py-1 font-display text-sm sm:text-base font-bold text-[#15803D]">
              <CoinIcon className="w-5 h-5" />
              <span>{save.bankCash}</span>
            </div>
            <button data-tut="shop-close" onClick={onClose} aria-label="Close" className="sticker-btn-sm rounded-xl bg-[#FFF9EE] p-1.5">
              <X className="w-5 h-5 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-3 bg-[#F6ECDC] border-b-2 border-[#2B1810]">
          {(
            [
              ['gear', 'WEAPONS'],
              ['traps', 'TRAPS'],
              ['empire', 'EMPIRE'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`sticker-btn-sm rounded-xl py-2 font-display text-[11px] sm:text-base font-bold ${
                tab === k ? 'bg-[#FFD166] text-[#2B1810]' : 'bg-[#FFF9EE] text-[#6B4F3F]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="overflow-y-auto p-3 sm:p-4 flex flex-col gap-2.5">
          {tab === 'gear' &&
            WEAPON_ORDER.map((id) => {
              const w = WEAPONS[id];
              const unlocked = save.unlockedTools.includes(id);
              const lvl = save.weaponLvls[id] || 1;
              const maxed = lvl >= w.maxMetaLvl;
              const cost = maxed ? 0 : w.upgradeCosts[lvl - 1];
              const dmgNow = Math.round(w.baseDamage + (lvl - 1) * w.damagePerLvl);
              const dmgNext = Math.round(w.baseDamage + lvl * w.damagePerLvl);
              return (
                <div
                  key={id}
                  className={`flex items-center gap-2 sm:gap-3 rounded-2xl border-2 border-[#2B1810] p-2 sm:p-3 ${
                    unlocked ? 'bg-white' : 'bg-[#EFE7DA] opacity-75'
                  }`}
                >
                  <div
                    className="w-11 h-11 sm:w-14 sm:h-14 shrink-0 rounded-xl border-2 border-[#2B1810] flex items-center justify-center"
                    style={{ backgroundColor: unlocked ? w.accent : '#E2D9CA' }}
                  >
                    {unlocked ? <ToolIcon id={id} className="w-10 h-10" /> : <Lock className="w-5 h-5 text-[#6B4F3F]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <span className="font-display text-sm sm:text-base font-bold truncate">{w.name}</span>
                      {unlocked && (
                        <span className="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-[#F6ECDC] border border-[#2B1810]/30">
                          {maxed ? `DMG ${dmgNow}` : `DMG ${dmgNow}→${dmgNext}`}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-[#6B4F3F] leading-snug">
                      {unlocked ? w.tag : `Unlocks after Stage ${w.unlockAfterLevel}`}
                    </div>
                    {unlocked && (
                      <div className="text-[10px] font-extrabold text-[#0E7490] mt-0.5">
                        ♾️ UNLIMITED USES • NEVER RUNS OUT
                      </div>
                    )}
                    {unlocked && <Pips lvl={lvl} max={w.maxMetaLvl} color={w.color} />}
                  </div>
                  {unlocked ? (
                    <button
                      data-tut={`buy-${id}`}
                      disabled={maxed || save.bankCash < cost}
                      onClick={() => onBuyWeapon(id)}
                      className={`sticker-btn-sm shrink-0 rounded-xl px-2.5 sm:px-3.5 py-2 font-display text-xs sm:text-sm font-bold min-w-[58px] sm:min-w-[78px] ${
                        maxed ? 'bg-[#E5E7EB] text-[#6B7280]' : 'bg-[#22C55E] text-[#FFF9EE]'
                      }`}
                    >
                      {maxed ? 'MAX' : (
                      <span className="inline-flex items-center justify-center gap-1">
                        <CoinIcon className="w-3.5 h-3.5" />
                        {cost}
                      </span>
                    )}
                    </button>
                  ) : (
                    <span className="font-display text-xs font-bold text-[#6B4F3F] px-2">LV.{w.unlockAfterLevel}</span>
                  )}
                </div>
              );
            })}

          {tab === 'traps' && (
            <>
              {TRAP_ORDER.map((id) => {
                const t = TRAPS[id];
                const unlocked = save.unlockedTools.includes(id);
                const lvl = save.trapLvls[id] || 1;
                const maxed = lvl >= t.maxMetaLvl;
                const cost = maxed ? 0 : t.metaCosts[lvl - 1];
                return (
                  <div
                    key={id}
                    className={`flex items-center gap-2 sm:gap-3 rounded-2xl border-2 border-[#2B1810] p-2 sm:p-3 ${
                      unlocked ? 'bg-white' : 'bg-[#EFE7DA] opacity-75'
                    }`}
                  >
                    <div
                      className="w-11 h-11 sm:w-14 sm:h-14 shrink-0 rounded-xl border-2 border-[#2B1810] flex items-center justify-center"
                      style={{ backgroundColor: unlocked ? t.accent : '#E2D9CA' }}
                    >
                      {unlocked ? <ToolIcon id={id} className="w-10 h-10" /> : <Lock className="w-5 h-5 text-[#6B4F3F]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm sm:text-base font-bold truncate">{t.name}</span>
                        {unlocked && (
                          <span className="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-[#F6ECDC] border border-[#2B1810]/30">
                            +{Math.round((lvl - 1) * 22)}% PWR
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-[#6B4F3F] leading-snug">
                        {unlocked ? t.tag : `Unlocks after Stage ${t.unlockAfterLevel}`}
                      </div>
                      {unlocked && (
                        <div className="text-[10px] font-extrabold text-[#0E7490] mt-0.5">
                          🔋 {t.id === 'mine' ? `${t.durability + (lvl >= 3 ? 1 : 0)} BLASTS` : t.id === 'decoy' || t.id === 'poisoncake' ? `${Math.round(t.basePower * (1 + (lvl - 1) * 0.25))} HP` : `${Math.round(t.durability * (1 + (lvl - 1) * 0.06))} DURABILITY`} • COST {t.cost}
                        </div>
                      )}
                      {unlocked && <Pips lvl={lvl} max={t.maxMetaLvl} color={t.color} />}
                    </div>
                    {unlocked ? (
                      <button
                        disabled={maxed || save.bankCash < cost}
                        onClick={() => onBuyTrap(id)}
                        className={`sticker-btn-sm shrink-0 rounded-xl px-2.5 sm:px-3.5 py-2 font-display text-xs sm:text-sm font-bold min-w-[58px] sm:min-w-[78px] ${
                          maxed ? 'bg-[#E5E7EB] text-[#6B7280]' : 'bg-[#22C55E] text-[#FFF9EE]'
                        }`}
                      >
                        {maxed ? 'MAX' : (
                      <span className="inline-flex items-center justify-center gap-1">
                        <CoinIcon className="w-3.5 h-3.5" />
                        {cost}
                      </span>
                    )}
                      </button>
                    ) : (
                      <span className="font-display text-xs font-bold text-[#6B4F3F] px-2">LV.{t.unlockAfterLevel}</span>
                    )}
                  </div>
                );
              })}

              {/* Glass Dome Gadget */}
              {(() => {
                const unlocked = save.unlockedTools.includes('dome');
                const lvl = save.domeLvl || 1;
                const maxed = lvl >= DOME_GADGET.maxMetaLvl;
                const cost = maxed ? 0 : DOME_GADGET.metaCosts[lvl - 1];
                return (
                  <div
                    className={`flex items-center gap-2 sm:gap-3 rounded-2xl border-2 border-[#2B1810] p-2 sm:p-3 ${
                      unlocked ? 'bg-white' : 'bg-[#EFE7DA] opacity-75'
                    }`}
                  >
                    <div
                      className="w-11 h-11 sm:w-14 sm:h-14 shrink-0 rounded-xl border-2 border-[#2B1810] flex items-center justify-center"
                      style={{ backgroundColor: unlocked ? DOME_GADGET.accent : '#E2D9CA' }}
                    >
                      {unlocked ? <ToolIcon id="dome" className="w-10 h-10" /> : <Lock className="w-5 h-5 text-[#6B4F3F]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-display text-sm sm:text-base font-bold truncate">{DOME_GADGET.name}</div>
                      <div className="text-xs font-bold text-[#6B4F3F] truncate">
                        {unlocked ? DOME_GADGET.tag : `Unlocks after Stage ${DOME_GADGET.unlockAfterLevel}`}
                      </div>
                      {unlocked && <Pips lvl={lvl} max={DOME_GADGET.maxMetaLvl} color={DOME_GADGET.color} />}
                    </div>
                    {unlocked ? (
                      <button
                        disabled={maxed || save.bankCash < cost}
                        onClick={onBuyDome}
                        className={`sticker-btn-sm shrink-0 rounded-xl px-2.5 sm:px-3.5 py-2 font-display text-xs sm:text-sm font-bold min-w-[58px] sm:min-w-[78px] ${
                          maxed ? 'bg-[#E5E7EB] text-[#6B7280]' : 'bg-[#22C55E] text-[#FFF9EE]'
                        }`}
                      >
                        {maxed ? 'MAX' : (
                      <span className="inline-flex items-center justify-center gap-1">
                        <CoinIcon className="w-3.5 h-3.5" />
                        {cost}
                      </span>
                    )}
                      </button>
                    ) : (
                      <span className="font-display text-xs font-bold text-[#6B4F3F] px-2">LV.{DOME_GADGET.unlockAfterLevel}</span>
                    )}
                  </div>
                );
              })()}
            </>
          )}

          {tab === 'empire' &&
            EMPIRE_ORDER.map((id) => {
              const e = EMPIRE_UPGRADES[id];
              const lvl = save.empireLvls[id] || 0;
              const maxed = lvl >= e.maxLvl;
              const cost = maxed ? 0 : e.costs[lvl];
              return (
                <div key={id} className="flex items-center gap-3 rounded-2xl border-2 border-[#2B1810] bg-white p-2.5 sm:p-3">
                  <div className="w-11 h-11 sm:w-14 sm:h-14 shrink-0 rounded-xl border-2 border-[#2B1810] bg-[#FFF7E6] flex items-center justify-center">
                    <EmpireIcon id={id} className="w-9 h-9" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm sm:text-base font-bold truncate">{e.name}</span>
                      <span className="text-[11px] font-extrabold px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#047857] border border-[#2B1810]/20">
                        {e.formatValue(lvl)}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#6B4F3F] truncate">{e.tag}</div>
                    <Pips lvl={lvl} max={e.maxLvl} color={e.color} />
                  </div>
                  <button
                    disabled={maxed || save.bankCash < cost}
                    onClick={() => onBuyEmpire(id)}
                    className={`sticker-btn-sm shrink-0 rounded-xl px-2.5 sm:px-3.5 py-2 font-display text-xs sm:text-sm font-bold min-w-[58px] sm:min-w-[78px] ${
                      maxed ? 'bg-[#E5E7EB] text-[#6B7280]' : 'bg-[#22C55E] text-[#FFF9EE]'
                    }`}
                  >
                    {maxed ? 'MAX' : (
                      <span className="inline-flex items-center justify-center gap-1">
                        <CoinIcon className="w-3.5 h-3.5" />
                        {cost}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

interface ResultProps {
  result: LevelResult;
  save: SaveData;
  onNext: () => void;
  onEndless: () => void;
  onRetry: () => void;
  onOpenShop: () => void;
  onHome: () => void;
  /** Rewarded "double your coins" ad */
  adAvailable: boolean;
  adBusy: boolean;
  doubled: boolean;
  onDouble: () => void;
}

export const ResultModal: React.FC<ResultProps> = ({
  result,
  save,
  onNext,
  onEndless,
  onRetry,
  onOpenShop,
  onHome,
  adAvailable,
  adBusy,
  doubled,
  onDouble,
}) => {
  const unlockedMeta = result.newlyUnlocked ? getToolMeta(result.newlyUnlocked) : null;
  const hasUpgrade = canAffordAnyUpgrade(save);
  const hasNext = result.victory && !result.endless && result.levelId < LEVELS.length;
  // After the final boss the player can jump straight into Endless Frenzy (once unlocked)
  const canEndless = result.victory && !result.endless && result.levelId === LEVELS.length && save.endlessUnlocked;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1810]/45 backdrop-blur-[2px] p-3 sm:p-5">
      <div className="sticker-panel animate-pop-in w-full max-w-md max-h-[94dvh] overflow-y-auto rounded-3xl p-3 sm:p-5 short:p-3 text-center">
        {/* Header banner */}
        <div
          className={`rounded-2xl border-[3px] border-[#2B1810] py-2.5 px-4 mb-3 ${
            result.victory ? 'bg-[#22C55E]' : result.endless ? 'bg-[#F59E0B]' : 'bg-[#FF4D6D]'
          }`}
        >
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#FFF9EE] text-stroke-sm">
            {result.victory ? 'CAKE SAVED!' : result.timeUp ? "TIME'S UP!" : result.endless ? `WAVE ${result.waveReached}!` : 'CAKE DEVOURED!'}
          </div>
          <div className="font-display text-xs font-bold text-[#FFF9EE]/95 uppercase tracking-wider">
            {result.levelName}
          </div>
        </div>

        {result.timeUp && (
          <div className="rounded-xl border-2 border-[#2B1810] bg-[#FEE2E2] px-3 py-1.5 mb-2 font-display text-xs font-bold text-[#B91C1C]">
            THE PARTY CLOCK RAN OUT — THE CAKES WENT STALE! CLEAR WAVES FASTER.
          </div>
        )}

        {/* Stars or sad cake */}
        {result.victory ? (
          <div className="flex items-center justify-center gap-2 my-2">
            {[1, 2, 3].map((s, i) => (
              <div
                key={s}
                className={`animate-star-pop ${s === 2 ? '-mt-3' : ''}`}
                style={{ animationDelay: `${120 + i * 140}ms` }}
              >
                <StarIcon filled={result.stars >= s} className={s === 2 ? 'w-14 h-14 short:w-10 short:h-10' : 'w-11 h-11 short:w-8 short:h-8'} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex justify-center my-2">
            <MoodFaceIcon mood="crying" className="w-16 h-16 short:w-11 short:h-11" />
          </div>
        )}

        {!result.victory && !result.timeUp && (
          <div className="rounded-xl border-2 border-[#2B1810] bg-[#FEE2E2] px-3 py-1.5 mb-2 font-display text-xs font-bold text-[#B91C1C]">
            A CAKE WAS EATEN — GUARD EVERY CAKE AND TRY AGAIN!
          </div>
        )}

        {result.victory && !result.endless && (
          <div className="mb-2 text-[11px] font-extrabold text-[#7C5E4C] uppercase tracking-wide">
            {result.treatsTotal > 1 ? `${result.treatsAlive}/${result.treatsTotal} cakes standing · ` : ''}
            cake health {result.freshnessPct}%{result.stars < 3 ? ' · 3★ needs over 95%' : ' · perfect!'}
          </div>
        )}

        {/* NEW TOOL UNLOCKED showcase! */}
        {unlockedMeta && (
          <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#2B1810] bg-gradient-to-br from-[#FEF08A] via-[#FDE68A] to-[#FDBA74] p-3 my-3 flex items-center gap-3 text-left">
            <div className="relative w-14 h-14 shrink-0 rounded-2xl bg-white border-2 border-[#2B1810] flex items-center justify-center shadow-sm">
              <ToolIcon id={unlockedMeta.id} className="w-11 h-11" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1 rounded-full bg-[#FF2E55] text-white font-display text-[10px] font-bold px-2 py-0.5 border border-[#2B1810] mb-0.5">
                <Sparkles className="w-3 h-3" />
                NEW {unlockedMeta.category}!
              </div>
              <div className="font-display text-lg font-bold leading-tight">{unlockedMeta.name}</div>
              <div className="text-xs font-bold text-[#4A2E1B] leading-snug">{unlockedMeta.tag}</div>
            </div>
          </div>
        )}

        {result.victory && result.levelId === LEVELS.length && (
          <div className="rounded-xl border-2 border-[#2B1810] bg-[#EDE9FE] px-3 py-1.5 mb-3 font-display text-xs font-bold text-[#5B21B6]">
            CAMPAIGN COMPLETE — YOU SAVED EVERY CAKE!
            {result.unlockedEndless && <div className="text-[#B45309]">♾️ ENDLESS FRENZY UNLOCKED!</div>}
          </div>
        )}

        {result.endless && (
          <div className="rounded-xl border-2 border-[#2B1810] bg-[#FEF3C7] px-3 py-1.5 mb-3 font-display text-xs font-bold text-[#92400E]">
            BEST WAVE: {Math.max(save.endlessBestWave, result.waveReached)}
          </div>
        )}

        {/* Compact stats & profit receipt */}
        <div className="rounded-2xl border-2 border-[#2B1810] bg-white p-3 mb-4 text-sm">
          <div className="grid grid-cols-3 gap-2 pb-2.5 mb-2.5 border-b-2 border-dashed border-[#E5D9C5]">
            <div>
              <div className="text-[10px] font-extrabold text-[#7C5E4C] uppercase">Freshness</div>
              <div className="font-display text-base font-bold">{result.freshnessPct}%</div>
            </div>
            <div>
              <div className="text-[10px] font-extrabold text-[#7C5E4C] uppercase">Squashed</div>
              <div className="font-display text-base font-bold">{result.kills}</div>
            </div>
            <div>
              <div className="text-[10px] font-extrabold text-[#7C5E4C] uppercase">Best Combo</div>
              <div className="font-display text-base font-bold">×{result.maxCombo}</div>
            </div>
          </div>
          {/* One wallet: every coin earned during the stage, itemised */}
          <div className="space-y-1 pb-2 mb-2 border-b-2 border-dashed border-[#E5D9C5] font-display text-xs font-bold text-[#7C5E4C]">
            {([
              ['SQUASHED BUGS', result.cashFromKills],
              ['WAVE PAYOUTS', result.cashFromWaves],
              ['STAGE CLEAR', result.cashFromBonus],
              ['CAKE FRESHNESS', result.cashFromFreshness],
              ['SPEED BONUS', result.cashFromTime],
            ] as const)
              .filter(([, v]) => v > 0)
              .map(([label, v]) => (
                <div key={label} className="flex items-center justify-between">
                  <span>{label}</span>
                  <span className="text-[#15803D]">+{v}</span>
                </div>
              ))}
            {result.cashFromGolden > 0 ? (
              <div className="flex items-center justify-between rounded-lg bg-[#FEF9C3] border border-[#CA8A04] px-1.5 py-0.5 text-[#92400E]">
                <span>★ GOLDEN BUG JACKPOT</span>
                <span className="text-[#15803D]">+{result.cashFromGolden}</span>
              </div>
            ) : result.goldenSeen ? (
              <div className="flex items-center justify-between text-[#94A3B8]">
                <span>GOLDEN BUG ESCAPED…</span>
                <span>+0</span>
              </div>
            ) : null}
          </div>
          <div className="flex items-center justify-between font-display text-base sm:text-lg font-bold text-[#15803D]">
            <span className="text-[#2B1810] text-sm">EARNED THIS STAGE</span>
            <span className="inline-flex items-center gap-1.5 bg-[#DCFCE7] border-2 border-[#2B1810] rounded-full px-3 py-0.5">
              <CoinIcon className="w-5 h-5" />+{result.totalCashEarned}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between font-display text-xs font-bold text-[#7C5E4C]">
            <span>WALLET</span>
            <span className="inline-flex items-center gap-1 text-[#2B1810]">
              <CoinIcon className="w-4 h-4" />
              {save.bankCash}
            </span>
          </div>
        </div>

        {/* Rewarded ad: double the coins earned in this stage */}
        {adAvailable && result.totalCashEarned > 0 && (
          <button
            data-tut="result-double"
            onClick={onDouble}
            disabled={doubled || adBusy}
            className={`relative overflow-hidden mb-3 w-full flex items-center justify-center gap-2.5 rounded-2xl border-[3px] border-[#2B1810] py-2.5 px-3 font-display font-bold text-[#2B1810] cursor-pointer ${
              doubled
                ? 'bg-[#BBF7D0] opacity-90 cursor-default'
                : 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] animate-ad-btn active:translate-y-[3px]'
            }`}
          >
            {!doubled && <span className="pointer-events-none absolute inset-y-0 w-10 bg-white/55 animate-ad-shine" />}
            <span className={doubled ? '' : 'animate-ad-coin'}>
              <CoinIcon className="w-8 h-8" />
            </span>
            <span className="flex flex-col items-start leading-tight text-left relative">
              <span className="text-base sm:text-lg">
                {doubled ? 'DOUBLED! +' + result.totalCashEarned : adBusy ? 'LOADING AD…' : 'DOUBLE YOUR COINS ×2'}
              </span>
              {!doubled && (
                <span className="text-[11px] font-extrabold text-[#7C2D12]">
                  WATCH A SHORT AD · +{result.totalCashEarned} MORE COINS
                </span>
              )}
            </span>
            {!doubled && <Play className="w-5 h-5 fill-current shrink-0 relative" />}
          </button>
        )}

        {/* Endless Frenzy entry after the final boss */}
        {canEndless && (
          <button
            data-tut="result-endless"
            onClick={onEndless}
            className="sticker-btn mb-2.5 w-full flex items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] py-3 font-display text-lg font-bold text-[#2B1810]"
          >
            <InfinityIcon className="w-6 h-6 stroke-[3]" />
            <span>ENDLESS FRENZY</span>
          </button>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button data-tut="result-home" onClick={onHome} aria-label="Home" className="sticker-btn-sm rounded-2xl bg-[#FFF9EE] p-3">
            <Home className="w-5 h-5 stroke-[2.8]" />
          </button>
          <button
            data-tut="result-shop"
            onClick={onOpenShop}
            className="sticker-btn-sm relative flex-1 flex items-center justify-center gap-1.5 rounded-2xl bg-[#FFD166] py-3 font-display text-base font-bold"
          >
            <ShoppingBag className="w-5 h-5 stroke-[2.6]" />
            <span>SHOP</span>
            {hasUpgrade && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#FF2E55] border-2 border-[#2B1810] animate-bounce" />
            )}
          </button>
          {hasNext ? (
            <button
              onClick={onNext}
              className="sticker-btn flex-[1.35] flex items-center justify-center gap-1.5 rounded-2xl bg-[#22C55E] py-3 font-display text-lg font-bold text-[#FFF9EE]"
            >
              <span className="text-stroke-xs">NEXT</span>
              <ArrowRight className="w-5 h-5 stroke-[3]" />
            </button>
          ) : (
            <button
              data-tut="result-retry"
              onClick={onRetry}
              className="sticker-btn flex-[1.35] flex items-center justify-center gap-1.5 rounded-2xl bg-[#22C55E] py-3 font-display text-lg font-bold text-[#FFF9EE]"
            >
              <RotateCcw className="w-5 h-5 stroke-[3]" />
              <span className="text-stroke-xs">
                {result.victory ? 'REPLAY' : 'RETRY'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface PauseProps {
  save: SaveData;
  onResume: () => void;
  onRestart: () => void;
  onOpenShop: () => void;
  onOpenLevels: () => void;
  onHome: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onResetSave: () => void;
}

export const PauseModal: React.FC<PauseProps> = ({
  save,
  onResume,
  onRestart,
  onOpenShop,
  onOpenLevels,
  onHome,
  onToggleSfx,
  onToggleMusic,
  onResetSave,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1810]/50 backdrop-blur-xs p-4">
      <div className="sticker-panel animate-pop-in w-full max-w-xs max-h-[94dvh] overflow-y-auto rounded-3xl p-5 short:p-3 flex flex-col gap-2.5 short:gap-1.5 text-center">
        <h2 className="font-display text-3xl short:text-2xl font-bold mb-1 short:mb-0">PAUSED</h2>

        <button
          onClick={onResume}
          className="sticker-btn flex items-center justify-center gap-2 rounded-2xl bg-[#22C55E] py-3 font-display text-xl font-bold text-[#FFF9EE]"
        >
          <Play className="w-5 h-5 fill-current" />
          <span className="text-stroke-xs">RESUME</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={onRestart}
            className="sticker-btn-sm flex items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 font-display text-sm font-bold"
          >
            <RotateCcw className="w-4 h-4 stroke-[2.8]" />
            RETRY
          </button>
          <button
            onClick={onOpenShop}
            className="sticker-btn-sm flex items-center justify-center gap-1.5 rounded-xl bg-[#FFD166] py-2.5 font-display text-sm font-bold"
          >
            <ShoppingBag className="w-4 h-4 stroke-[2.8]" />
            SHOP
          </button>
          <button
            onClick={onOpenLevels}
            className="sticker-btn-sm flex items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 font-display text-sm font-bold"
          >
            <Map className="w-4 h-4 stroke-[2.8]" />
            STAGES
          </button>
          <button
            onClick={onHome}
            className="sticker-btn-sm flex items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 font-display text-sm font-bold"
          >
            <Home className="w-4 h-4 stroke-[2.8]" />
            HOME
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            onClick={onToggleSfx}
            className={`sticker-btn-sm flex items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold ${
              save.sfxMuted ? 'bg-[#E5E7EB] text-[#6B7280]' : 'bg-[#DCFCE7] text-[#166534]'
            }`}
          >
            {save.sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            SFX {save.sfxMuted ? 'OFF' : 'ON'}
          </button>
          <button
            onClick={onToggleMusic}
            className={`sticker-btn-sm flex items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold ${
              save.musicMuted ? 'bg-[#E5E7EB] text-[#6B7280]' : 'bg-[#DBEAFE] text-[#1E40AF]'
            }`}
          >
            <Music className="w-4 h-4" />
            MUSIC {save.musicMuted ? 'OFF' : 'ON'}
          </button>
        </div>

        <button
          onClick={() => {
            if (confirmReset) {
              onResetSave();
              setConfirmReset(false);
            } else {
              setConfirmReset(true);
            }
          }}
          className="mt-1 text-[11px] font-extrabold text-[#9A7B66] hover:text-[#DC2626] cursor-pointer"
        >
          {confirmReset ? 'Tap again to wipe progress' : 'Reset progress'}
        </button>
      </div>
    </div>
  );
};
