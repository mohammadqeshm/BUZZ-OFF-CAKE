import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Pause,
  Play,
  Shield,
  Skull,
  Trash2,
  Wrench,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  LevelSelectModal,
  PauseModal,
  ResultModal,
  ShopModal,
  TitleOverlay,
} from './components/Overlays';
import { ContextLostBanner, FatalScreen } from './components/ErrorScreens';
import { CoinIcon, MoodFaceIcon, ToolIcon } from './components/ToolIcons';
import { UnlockCinematic } from './components/UnlockCinematic';
import {
  TutorialGuide,
  TutorialStep,
  resetTutorialFlag,
  tutorialInitialStep,
} from './components/TutorialGuide';
import { sound } from './game/audio';
import {
  DOME_GADGET,
  EMPIRE_UPGRADES,
  ENDLESS_LEVEL_ID,
  LEVELS,
  TRAP_ORDER,
  TRAPS,
  WEAPON_ORDER,
  WEAPONS,
} from './game/config';
import { BuzzOffEngine } from './game/engine';
import { platformBridge } from './game/platform';
import {
  EmpireUpgradeId,
  HudSnapshot,
  LevelResult,
  SaveData,
  TrapId,
  WeaponId,
} from './game/types';

const TRAP_HOTKEYS: Partial<Record<TrapId, string>> = {
  glue: 'Q',
  fan: 'W',
  zapper: 'E',
  coil: 'R',
  decoy: 'T',
  vacuum: 'Y',
};

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fxRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BuzzOffEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => platformBridge.loadSave());
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [result, setResult] = useState<LevelResult | null>(null);
  const [modal, setModal] = useState<'none' | 'levels' | 'shop'>('none');
  const [dockTab, setDockTab] = useState<'weapons' | 'traps'>('weapons');
  const [showUnlock, setShowUnlock] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);
  const [glLost, setGlLost] = useState(false);
  const [tutStep, setTutStep] = useState<TutorialStep>(() => tutorialInitialStep(platformBridge.loadSave()));
  const tutorialActive = tutStep !== 'done';
  const dockRef = useRef<HTMLDivElement | null>(null);
  // Rewarded "double your coins" ad + interstitial breaks
  const [doubled, setDoubled] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [demoAd, setDemoAd] = useState<{ left: number } | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;
  const doubledRef = useRef(false);
  const readySent = useRef(false);
  const [dockScroll, setDockScroll] = useState({ left: false, right: false });

  const updateDockScroll = useCallback(() => {
    const el = dockRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setDockScroll((p) => (p.left === left && p.right === right ? p : { left, right }));
  }, []);

  const scrollDock = (dir: -1 | 1) => {
    const el = dockRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(160, el.clientWidth * 0.7), behavior: 'smooth' });
  };

  const commitSave = useCallback((next: SaveData) => {
    setSave(next);
    platformBridge.writeSave(next);
    engineRef.current?.updateSave(next);
  }, []);

  useEffect(() => {
    if (!mountRef.current || !fxRef.current) return;
    const initial = platformBridge.loadSave();
    setSave(initial);
    let engine: BuzzOffEngine;
    try {
      engine = new BuzzOffEngine(mountRef.current, fxRef.current, initial, {
        onHud: (snap) => setHud(snap),
        onResult: (res, updatedSave) => {
          doubledRef.current = false;
          setDoubled(false);
          setResult(res);
          setSave(updatedSave);
          setShowUnlock(!!res.victory && !!res.newlyUnlocked);
        },
        onSave: (s) => setSave(s),
        onFatal: (msg) => setFatal(msg),
        onContextLost: (lost) => setGlLost(lost),
      });
    } catch (err) {
      // e.g. WebGL context could not be created even though the probe passed
      console.error('[BUZZ OFF CAKE] Engine failed to start', err);
      setFatal(err instanceof Error ? err.message : String(err));
      return;
    }
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Platform (Playgama) pause / audio requests: ads, tab switches and system pauses all arrive here
  useEffect(() => {
    const applyAudio = () => sound.setHidden(document.hidden || !platformBridge.isAudioEnabled());
    applyAudio();
    const offPause = platformBridge.onPause((paused) => {
      if (paused) engineRef.current?.setPaused(true);
      sound.setHidden(paused || document.hidden || !platformBridge.isAudioEnabled());
    });
    const offAudio = platformBridge.onAudio(() => applyAudio());
    return () => {
      offPause();
      offAudio();
    };
  }, []);

  // The first playable frame is on screen
  useEffect(() => {
    if (hud && !readySent.current) {
      readySent.current = true;
      platformBridge.gameReady();
    }
  }, [hud]);

  /** Placeholder ad break used when no ad network is attached (plain web build). */
  const runDemoAd = () =>
    new Promise<'rewarded'>((resolve) => {
      let left = 3;
      setDemoAd({ left });
      const iv = window.setInterval(() => {
        left -= 1;
        if (left <= 0) {
          window.clearInterval(iv);
          setDemoAd(null);
          resolve('rewarded');
        } else {
          setDemoAd({ left });
        }
      }, 1000);
    });

  /** Rewarded ad -> the stage's earnings are paid out a second time. Granted ONLY after the ad was really watched. */
  const doubleCoins = async () => {
    if (!result || doubledRef.current || adBusy) return;
    sound.unlock();
    setAdBusy(true);
    const outcome = platformBridge.adMode === 'sdk' ? await platformBridge.showRewarded('double_coins') : await runDemoAd();
    setAdBusy(false);
    if (outcome !== 'rewarded' || doubledRef.current) return;
    doubledRef.current = true;
    setDoubled(true);
    sound.playCashRegister();
    const cur = saveRef.current;
    commitSave({ ...cur, bankCash: cur.bankCash + result.totalCashEarned });
  };

  /** Interstitial ad at a natural pause (leaving the result screen). Never during the tutorial or gameplay. */
  const withBreak = async (action: () => void) => {
    if (platformBridge.adMode === 'sdk' && tutStep === 'done' && !adBusy) {
      setAdBusy(true);
      await platformBridge.showInterstitial('level_end');
      setAdBusy(false);
    }
    action();
  };

  // Shop purchase handlers
  const buyWeapon = (id: WeaponId) => {
    const w = WEAPONS[id];
    const lvl = save.weaponLvls[id] || 1;
    if (lvl >= w.maxMetaLvl) return;
    const cost = w.upgradeCosts[lvl - 1];
    if (save.bankCash < cost) return;
    sound.unlock();
    sound.playCashRegister();
    commitSave({
      ...save,
      bankCash: save.bankCash - cost,
      weaponLvls: { ...save.weaponLvls, [id]: lvl + 1 },
    });
  };

  const buyTrap = (id: TrapId) => {
    const t = TRAPS[id];
    const lvl = save.trapLvls[id] || 1;
    if (lvl >= t.maxMetaLvl) return;
    const cost = t.metaCosts[lvl - 1];
    if (save.bankCash < cost) return;
    sound.unlock();
    sound.playCashRegister();
    commitSave({
      ...save,
      bankCash: save.bankCash - cost,
      trapLvls: { ...save.trapLvls, [id]: lvl + 1 },
    });
  };

  const buyDome = () => {
    const lvl = save.domeLvl || 1;
    if (lvl >= DOME_GADGET.maxMetaLvl) return;
    const cost = DOME_GADGET.metaCosts[lvl - 1];
    if (save.bankCash < cost) return;
    sound.unlock();
    sound.playCashRegister();
    commitSave({
      ...save,
      bankCash: save.bankCash - cost,
      domeLvl: lvl + 1,
    });
  };

  const buyEmpire = (id: EmpireUpgradeId) => {
    const e = EMPIRE_UPGRADES[id];
    const lvl = save.empireLvls[id] || 0;
    if (lvl >= e.maxLvl) return;
    const cost = e.costs[lvl];
    if (save.bankCash < cost) return;
    sound.unlock();
    sound.playCashRegister();
    commitSave({
      ...save,
      bankCash: save.bankCash - cost,
      empireLvls: { ...save.empireLvls, [id]: lvl + 1 },
    });
  };

  const toggleAllAudio = () => {
    sound.unlock();
    const muteBoth = !(save.sfxMuted && save.musicMuted);
    commitSave({ ...save, sfxMuted: muteBoth, musicMuted: muteBoth });
  };

  const startLevel = (id: number) => {
    doubledRef.current = false;
    setDoubled(false);
    setResult(null);
    setShowUnlock(false);
    setModal('none');
    engineRef.current?.startLevel(id);
  };

  const goHome = () => {
    setResult(null);
    setShowUnlock(false);
    setModal('none');
    engineRef.current?.loadTitleScene();
  };

  const unlockedWeapons = WEAPON_ORDER.filter((id) => save.unlockedTools.includes(id));
  const unlockedTraps = TRAP_ORDER.filter((id) => save.unlockedTools.includes(id));
  const hasDome = save.unlockedTools.includes('dome');
  const isPlaying = hud?.phase === 'playing';
  const allMuted = save.sfxMuted && save.musicMuted;
  const toolCount = unlockedWeapons.length + unlockedTraps.length + (hasDome ? 1 : 0);

  useEffect(() => {
    if (dockRef.current) dockRef.current.scrollLeft = 0;
    updateDockScroll();
    const t = window.setTimeout(updateDockScroll, 120);
    window.addEventListener('resize', updateDockScroll);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', updateDockScroll);
    };
  }, [toolCount, isPlaying, dockTab, updateDockScroll]);

  // Keep the dock tab in sync with what the player is actually doing (hotkeys, picking a trap, ...)
  const buildingTrap = hud?.selectedTrapToBuild ?? null;
  const activeWeaponId = hud?.activeWeapon ?? null;
  useEffect(() => {
    if (buildingTrap) setDockTab('traps');
  }, [buildingTrap]);
  useEffect(() => {
    if (activeWeaponId) setDockTab('weapons');
  }, [activeWeaponId]);

  const openTab = (tab: 'weapons' | 'traps') => {
    sound.unlock();
    sound.playUi();
    setDockTab(tab);
    // leaving the trap tab drops build mode so taps swat bugs again
    if (tab === 'weapons' && hud?.selectedTrapToBuild) engineRef.current?.selectWeapon(hud.activeWeapon);
  };

  const renderWeaponBtn = (id: WeaponId, idx: number) => {
    if (!hud) return null;
    const w = WEAPONS[id];
    const active = hud.activeWeapon === id && !hud.selectedTrapToBuild;
    const cd = hud.weaponCooldowns[id] || 0;
    return (
      <button
        key={id}
        onClick={() => engineRef.current?.selectWeapon(id)}
        title={`${w.name}${idx < 9 ? ` (${idx + 1})` : ''} — unlimited`}
        className={`relative shrink-0 flex flex-col items-center justify-center rounded-2xl border-[2.5px] border-[#2B1810] w-[50px] h-[56px] sm:w-[62px] sm:h-[64px] short:w-[46px] short:h-[50px] pb-1 transition-transform cursor-pointer overflow-hidden ${
          active
            ? 'bg-[#FFD166] -translate-y-1 shadow-[0_4px_0_#2B1810] ring-2 ring-[#FF4D6D]'
            : 'bg-[#FFF9EE] hover:-translate-y-0.5 shadow-[0_3px_0_#2B1810]'
        }`}
      >
        {/* Cooldown sweep */}
        {cd > 0.02 && id !== 'spray' && (
          <div
            className="absolute inset-x-0 bottom-0 bg-[#2B1810]/35 pointer-events-none"
            style={{ height: `${Math.round(cd * 100)}%` }}
          />
        )}
        {idx < 9 && (
          <span className="hidden md:block absolute top-0.5 left-1.5 text-[9px] font-black text-[#6B4F3F]">
            {idx + 1}
          </span>
        )}
        <div>
          <ToolIcon id={id} className="w-7 h-7 sm:w-8 sm:h-8 relative z-10" />
        </div>
        <span className="font-display text-[9px] sm:text-[10px] font-bold leading-none mt-0.5 relative z-10">
          {w.shortName}
        </span>
      </button>
    );
  };

  const renderTrapBtn = (id: TrapId) => {
    if (!hud) return null;
    const t = TRAPS[id];
    const selected = hud.selectedTrapToBuild === id;
    const canAfford = hud.coins >= t.cost;
    const placed = hud.placedTraps[id];
    const low = placed ? placed.minPct <= 25 : false;
    return (
      <button
        key={id}
        data-tut={`trap-${id}`}
        disabled={!canAfford && !selected}
        onClick={() => engineRef.current?.selectTrapToBuild(id)}
        title={`${t.name} — ${t.cost} coins${TRAP_HOTKEYS[id] ? ` (${TRAP_HOTKEYS[id]})` : ''}\n${t.tag}`}
        className={`relative shrink-0 flex flex-col items-center justify-center rounded-2xl border-[2.5px] border-[#2B1810] w-[54px] h-[60px] sm:w-[64px] sm:h-[68px] short:w-[48px] short:h-[52px] transition-transform ${
          selected
            ? 'bg-[#4ADE80] -translate-y-1 shadow-[0_4px_0_#2B1810] ring-2 ring-[#15803D] cursor-pointer'
            : canAfford
            ? 'bg-white hover:-translate-y-0.5 shadow-[0_3px_0_#2B1810] cursor-pointer'
            : 'bg-[#EAE2D6] opacity-55 grayscale-[0.4] shadow-[0_2px_0_#2B1810] cursor-not-allowed'
        }`}
      >
        {TRAP_HOTKEYS[id] && (
          <span className="hidden md:block absolute top-0.5 left-1.5 text-[9px] font-black text-[#6B4F3F]">
            {TRAP_HOTKEYS[id]}
          </span>
        )}
        {placed && (
          <span
            className={`absolute -top-1.5 -right-1.5 z-20 min-w-[18px] h-[18px] px-1 rounded-full border-2 border-[#2B1810] text-[10px] font-black leading-[14px] text-center ${
              low ? 'bg-[#EF4444] text-white animate-pulse' : 'bg-[#FDE047] text-[#2B1810]'
            }`}
            title={`${placed.n} placed • weakest at ${placed.minPct}% durability`}
          >
            {placed.n}
          </span>
        )}
        <ToolIcon id={id} className="w-7 h-7 sm:w-8 sm:h-8" />
        <span className="inline-flex items-center gap-0.5 font-display text-[10px] sm:text-[11px] font-bold leading-none mt-0.5">
          <CoinIcon className="w-3 h-3" />
          {t.cost}
        </span>
        {placed && (
          <div className="absolute bottom-0 inset-x-0 h-[5px] bg-[#2B1810]/25 border-t border-[#2B1810]/60 rounded-b-xl overflow-hidden">
            <div
              className="h-full transition-[width] duration-150"
              style={{
                width: `${placed.minPct}%`,
                backgroundColor: placed.minPct > 55 ? '#22C55E' : placed.minPct > 25 ? '#F59E0B' : '#EF4444',
              }}
            />
          </div>
        )}
      </button>
    );
  };

  const FX_LABELS: Record<string, [string, string]> = {
    timeSlow: ['TIME WARP', '#A78BFA'],
    fear: ['SCARED BUGS', '#FB7185'],
  };

  const renderDomeBtn = () => {
    if (!hud || !hasDome) return null;
    const ready = hud.domeCooldown <= 0 && !hud.domeActive && hud.coins >= hud.domeCost;
    return (
      <button
        disabled={!ready}
        onClick={() => engineRef.current?.activateDome()}
        title="Glass Dome (Space)"
        className={`relative shrink-0 flex flex-col items-center justify-center rounded-2xl border-[2.5px] border-[#2B1810] w-[50px] h-[56px] sm:w-[62px] sm:h-[64px] short:w-[46px] short:h-[50px] overflow-hidden ${
          hud.domeActive
            ? 'bg-[#38BDF8] shadow-[0_4px_0_#2B1810]'
            : ready
            ? 'bg-[#CFFAFE] hover:-translate-y-0.5 shadow-[0_3px_0_#2B1810] cursor-pointer'
            : 'bg-[#E2E8F0] opacity-60 shadow-[0_2px_0_#2B1810] cursor-not-allowed'
        }`}
      >
        <ToolIcon id="dome" className="w-7 h-7 sm:w-8 sm:h-8" />
        <span className="inline-flex items-center gap-0.5 font-display text-[10px] font-bold leading-none mt-0.5">
          {hud.domeActive ? (
            <>
              <Shield className="w-3 h-3" /> ON
            </>
          ) : hud.domeCooldown > 0 ? (
            `${Math.ceil(hud.domeCooldown)}s`
          ) : (
            <>
              <CoinIcon className="w-3 h-3" />
              {hud.domeCost}
            </>
          )}
        </span>
      </button>
    );
  };

  if (fatal !== null) {
    const noGl = /webgl/i.test(fatal);
    return <FatalScreen kind={noGl ? 'no-webgl' : 'crash'} detail={fatal} />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {glLost && <ContextLostBanner />}
      {/* Full-bleed 3D WebGL canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Fast GPU-transformed projected layer (cake % badges & comic meme callouts) */}
      <div ref={fxRef} className="pointer-events-none absolute inset-0 overflow-hidden z-10" />

      {/* Subtle screen-edge feedback: Cake bite flash & Sugar Rush golden glow */}
      {isPlaying && hud.damageFlash > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            boxShadow: `inset 0 0 85px rgba(239, 68, 68, ${(hud.damageFlash * 0.7).toFixed(2)})`,
          }}
        />
      )}
      {isPlaying && hud.sugarRush && (
        <div className="pointer-events-none fixed inset-0 z-10 animate-rush-glow" />
      )}

      {/* Title screen sound toggle */}
      {hud?.phase === 'title' && (
        <button
          onClick={toggleAllAudio}
          aria-label="Toggle Sound"
          className="sticker-btn-sm fixed top-3 right-3 sm:top-5 sm:right-5 z-30 rounded-xl bg-[#FFF9EE] p-2.5"
        >
          {allMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      )}

      {/* TITLE OVERLAY */}
      {hud?.phase === 'title' && modal === 'none' && (
        <TitleOverlay
          save={save}
          onPlay={() => startLevel(save.unlockedLevel)}
          onPlayEndless={() => startLevel(ENDLESS_LEVEL_ID)}
          onOpenLevels={() => {
            sound.unlock();
            sound.playUi();
            setModal('levels');
          }}
          onOpenShop={() => {
            sound.unlock();
            sound.playUi();
            setModal('shop');
          }}
        />
      )}

      {/* ACTIVE GAMEPLAY HUD */}
      {hud && (hud.phase === 'playing' || hud.phase === 'paused') && (
        <>
          {/* Top bar */}
          <div className="pointer-events-none fixed top-0 inset-x-0 z-20 safe-top pt-2 flex flex-wrap items-start justify-between gap-x-2 gap-y-0">
            {/* Left: Stage/Wave + Cake Freshness (phones: stage pill sits left of coins, health bar wraps below) */}
            <div className="contents sm:flex sm:flex-wrap sm:items-center sm:gap-2 short:flex short:items-center short:gap-2">
              <div className="order-1 sticker-pill rounded-2xl px-2.5 sm:px-3.5 py-1.5 flex items-center gap-1.5 font-display text-xs sm:text-sm font-bold">
                <span className="text-[#FF4D6D]">
                  {hud.endless ? 'ENDLESS' : `LV.${hud.levelId}`}
                </span>
                <span className="opacity-35">•</span>
                <span>
                  {hud.endless ? `W${hud.wave}` : `${hud.wave}/${hud.totalWaves}`}
                </span>
                {hud.timeTotal > 0 && (
                  <>
                    <span className="opacity-35">•</span>
                    <span
                      className={`inline-flex items-center gap-1 tabular-nums ${
                        hud.hurry ? 'text-[#DC2626] animate-pulse-soft' : ''
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 stroke-[3]" />
                      {Math.floor(hud.timeLeft / 60)}:{String(Math.floor(hud.timeLeft % 60)).padStart(2, '0')}
                    </span>
                  </>
                )}
              </div>

              <div className="order-4 mt-1.5 sm:mt-0 short:mt-0 sticker-pill rounded-2xl px-2 sm:px-3 py-1 flex items-center gap-1.5 sm:gap-2">
                <MoodFaceIcon mood={hud.worstMood} className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
                <div className="w-20 sm:w-24 h-3 rounded-full bg-[#2B1810]/15 border-2 border-[#2B1810] overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${hud.totalHpPct}%`,
                      backgroundColor:
                        hud.totalHpPct > 60 ? '#22C55E' : hud.totalHpPct > 30 ? '#F59E0B' : '#EF4444',
                    }}
                  />
                </div>
                <span className="font-display text-xs sm:text-sm font-bold min-w-[32px] text-right">
                  {hud.totalHpPct}%
                </span>
              </div>
            </div>

            {/* Right: Match Coins + Sound + Pause */}
            <div className="order-2 pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <div className="sticker-pill rounded-2xl px-2.5 sm:px-3.5 py-1.5 flex items-center gap-1.5 font-display text-sm sm:text-lg font-bold">
                <CoinIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>{hud.coins}</span>
              </div>
              <button
                onClick={toggleAllAudio}
                aria-label="Toggle Sound"
                className="sticker-btn-sm rounded-xl bg-[#FFF9EE] p-2"
              >
                {allMuted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>
              <button
                onClick={() => engineRef.current?.setPaused(true)}
                aria-label="Pause"
                className="sticker-btn-sm rounded-xl bg-[#FFF9EE] p-2"
              >
                <Pause className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              </button>
            </div>
            <div className="order-3 basis-full h-0 sm:hidden short:hidden" aria-hidden />
          </div>

          {/* Top-center dynamic slot: Boss HP / Prep Fight button / Combo */}
          <div className="pointer-events-none fixed top-[92px] sm:top-[58px] xl:top-3 short:top-[50px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[94vw] max-w-xs sm:max-w-sm">
            {hud.boss && (
              <div className="w-full rounded-2xl px-3.5 py-1.5 bg-[#2B1810]/95 border-[2.5px] border-[#FFD166] shadow-[0_4px_0_#1A0E09] text-[#FFF9EE]">
                <div className="flex items-center justify-between font-display text-xs font-bold mb-1">
                  <span className="inline-flex items-center gap-1 text-[#FFD166]">
                    <Skull className="w-3.5 h-3.5" />
                    {hud.boss.name}
                  </span>
                  <span>
                    {hud.boss.hp}/{hud.boss.maxHp}
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-black/50 border border-[#FFF9EE]/40 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#FF2E55] to-[#FB923C] transition-[width] duration-100"
                    style={{ width: `${Math.max(2, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                  />
                </div>
                {hud.boss.shield > 0 && (
                  <div className="mt-1 w-full h-1.5 rounded-full bg-black/50 border border-[#7DD3FC]/60 overflow-hidden">
                    <div
                      className="h-full bg-[#7DD3FC] transition-[width] duration-100"
                      style={{ width: `${Math.max(3, hud.boss.shield * 100)}%` }}
                    />
                  </div>
                )}
                {hud.boss.move ? (
                  <div className="mt-1 text-center font-display text-[11px] font-bold text-[#FF8FA3] animate-pulse-soft">
                    ⚠ {hud.boss.move}
                  </div>
                ) : hud.boss.style ? (
                  <div className="mt-1 text-center text-[10px] font-extrabold leading-tight text-[#FFE7B0]/90 short:hidden">
                    {hud.boss.enraged && <span className="text-[#FF4D6D]">ENRAGED! </span>}
                    {hud.boss.style} <span className="text-[#86EFAC]">TIP: {hud.boss.tip}</span>
                  </div>
                ) : null}
              </div>
            )}

            {(hud.silenced > 0 || hud.windy > 0) && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {hud.silenced > 0 && (
                  <span className="rounded-full border-2 border-[#2B1810] bg-[#C084FC] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#2B1810]">
                    🔇 WEAPONS SILENT {hud.silenced.toFixed(1)}s
                  </span>
                )}
                {hud.windy > 0 && (
                  <span className="rounded-full border-2 border-[#2B1810] bg-[#7DD3FC] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#2B1810]">
                    💨 WIND {hud.windy.toFixed(1)}s
                  </span>
                )}
              </div>
            )}

            {hud.inPrep && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 mt-0.5">
                <button
                  data-tut="fight"
                  onClick={() => engineRef.current?.triggerNextWaveEarly()}
                  className="sticker-btn-sm animate-pulse-soft flex items-center gap-2 rounded-full bg-[#22C55E] px-4 sm:px-5 py-1.5 sm:py-2 font-display text-sm sm:text-base font-bold text-[#FFF9EE]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span className="text-stroke-xs">
                    {hud.wave === 1 ? 'FIGHT!' : 'NEXT WAVE'} ({Math.ceil(hud.prepTimer)}s)
                  </span>
                  {hud.earlyBonus > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFD166] text-[#2B1810] border border-[#2B1810] px-2 py-0.5 text-xs">
                      +{hud.earlyBonus}
                    </span>
                  )}
                </button>

                {hud.canRefrost && (
                  <button
                    disabled={hud.coins < hud.refrostCost}
                    onClick={() => engineRef.current?.refrostCakes()}
                    className="sticker-btn-sm flex items-center gap-1 rounded-full bg-[#FF8FAB] px-3 py-1.5 sm:py-2 font-display text-xs sm:text-sm font-bold text-[#2B1810]"
                    title="Heal damaged cakes +28%"
                  >
                    <Heart className="w-4 h-4 fill-[#FF2E55] text-[#2B1810]" />
                    <span>+28%</span>
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span>{hud.refrostCost}</span>
                  </button>
                )}
              </div>
            )}

            {!hud.inPrep && (hud.sugarRush || hud.combo >= 3) && (
              <div
                className={`rounded-full border-2 border-[#2B1810] px-3 py-0.5 font-display text-xs sm:text-sm font-bold shadow-[0_2px_0_#2B1810] flex items-center gap-1.5 ${
                  hud.sugarRush ? 'bg-[#FACC15] text-[#2B1810] animate-pulse-soft' : 'bg-[#FFF9EE]/95 text-[#FF4D6D]'
                }`}
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>{hud.sugarRush ? `SUGAR RUSH 2×!` : `${hud.combo}× COMBO`}</span>
              </div>
            )}
          </div>

          {/* Animated Wave / Boss / Rush banner */}
          {hud.banner && (
            <div
              key={hud.banner.id}
              className="pointer-events-none fixed left-1/2 top-[26%] short:top-[34%] z-20 animate-banner text-center w-max max-w-[94vw]"
            >
              <div
                className={`font-display text-[1.65rem] min-[400px]:text-3xl sm:text-5xl short:!text-3xl font-bold text-stroke-dark ${
                  hud.banner.tone === 'boss'
                    ? 'text-[#FF4D6D]'
                    : hud.banner.tone === 'rush'
                    ? 'text-[#FACC15]'
                    : hud.banner.tone === 'interest'
                    ? 'text-[#4ADE80]'
                    : 'text-[#FFF9EE]'
                }`}
              >
                {hud.banner.text}
              </div>
              {hud.banner.sub && (
                <div className="inline-block mt-1 rounded-full bg-[#2B1810]/85 text-[#FFD166] font-display text-xs sm:text-sm font-bold px-3 py-0.5 tracking-wider">
                  {hud.banner.sub}
                </div>
              )}
            </div>
          )}

          {/* Floating Selected Trap Upgrade / Sell Pill */}
          {hud.selectedTrap && (
            <div
              className="fixed z-25 -translate-x-1/2 -translate-y-full pointer-events-auto max-w-[96vw]"
              style={{
                left: `clamp(min(150px, 48vw), ${hud.selectedTrap.screenX}px, calc(100vw - min(150px, 48vw)))`,
                top: `max(${hud.selectedTrap.screenY}px, 120px)`,
              }}
            >
              <div className="sticker-panel rounded-2xl p-1.5 sm:p-2 flex flex-wrap items-center justify-center gap-1.5 animate-pop-in">
                <div className="px-1.5 text-left">
                  <div className="font-display text-xs font-bold leading-tight whitespace-nowrap">
                    {hud.selectedTrap.name}
                  </div>
                  <div className="text-[10px] font-black text-[#D97706]">
                    TIER {hud.selectedTrap.tier}/3
                  </div>
                  <div className="mt-0.5 flex items-center gap-1" title="Durability">
                    <div className="w-14 h-1.5 rounded-full bg-[#2B1810]/20 border border-[#2B1810] overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${hud.selectedTrap.durPct}%`,
                          backgroundColor:
                            hud.selectedTrap.durPct > 55 ? '#22C55E' : hud.selectedTrap.durPct > 25 ? '#F59E0B' : '#EF4444',
                        }}
                      />
                    </div>
                    <span className="text-[9px] font-black text-[#6B4F3F]">{hud.selectedTrap.durPct}%</span>
                  </div>
                </div>
                {hud.selectedTrap.repairCost > 0 && (
                  <button
                    disabled={hud.coins < hud.selectedTrap.repairCost}
                    onClick={() => engineRef.current?.repairSelectedTrap()}
                    className="sticker-btn-sm flex items-center gap-0.5 rounded-xl bg-[#BAE6FD] px-2 py-1.5 font-display text-xs font-bold text-[#0C4A6E]"
                    title="Repair this trap"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <CoinIcon className="w-3 h-3" />
                    {hud.selectedTrap.repairCost}
                  </button>
                )}
                {hud.selectedTrap.upgradeCost !== null ? (
                  <button
                    disabled={hud.coins < hud.selectedTrap.upgradeCost}
                    onClick={() => engineRef.current?.upgradeSelectedTrap()}
                    className="sticker-btn-sm flex items-center gap-1 rounded-xl bg-[#22C55E] text-[#FFF9EE] px-2.5 py-1.5 font-display text-xs font-bold"
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span>{hud.selectedTrap.upgradeCost}</span>
                  </button>
                ) : (
                  <span className="rounded-xl bg-[#FEF08A] border-2 border-[#2B1810] px-2 py-1 font-display text-[10px] font-bold">
                    MAX
                  </span>
                )}
                <button
                  onClick={() => engineRef.current?.sellSelectedTrap()}
                  className="sticker-btn-sm flex items-center gap-0.5 rounded-xl bg-[#FEE2E2] text-[#B91C1C] px-2 py-1.5 font-display text-xs font-bold"
                  title="Sell (75% × condition)"
                >
                  <Trash2 className="w-3.5 h-3.5" />+{hud.selectedTrap.sellValue}
                </button>
                <button
                  onClick={() => engineRef.current?.clearSelection()}
                  className="p-1 text-[#6B4F3F] hover:text-[#2B1810] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4 stroke-[3]" />
                </button>
              </div>
            </div>
          )}

          {/* Active table effect chips */}
          {isPlaying && (
            <div className="pointer-events-none fixed right-2.5 sm:right-4 top-[52px] sm:top-[58px] short:top-[46px] z-20 flex flex-col items-end gap-1">
              {Object.entries(hud.activeFx)
                .filter(([, v]) => v > 0)
                .map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-full border-2 border-[#2B1810] px-2.5 py-0.5 font-display text-[10px] sm:text-xs font-bold text-[#2B1810] shadow-[0_2px_0_#2B1810] animate-pulse-soft"
                    style={{ backgroundColor: FX_LABELS[k]?.[1] ?? '#FFD166' }}
                  >
                    {FX_LABELS[k]?.[0] ?? k} · {Math.ceil(v)}s
                  </div>
                ))}
            </div>
          )}

          {/* Bottom Dock: two separate tabs — WEAPONS and TRAPS (+ Dome gadget) */}
          <div className="pointer-events-none fixed bottom-0 inset-x-0 z-20 safe-bottom pb-2 flex flex-col items-center gap-1.5 short:gap-1">
            {/* Subtle 1-line contextual hint */}
            {hud.hint && !tutorialActive && (
              <div className="max-w-[94vw] text-center rounded-2xl bg-[#2B1810]/85 text-[#FFF9EE] font-display text-[11px] sm:text-xs font-bold px-3.5 py-1 tracking-wide shadow-md short:hidden">
                {hud.hint}
              </div>
            )}

            {/* Tabs */}
            <div className="pointer-events-auto flex items-end gap-1.5 -mb-1.5 relative z-10">
              {(
                [
                  ['weapons', 'WEAPONS', unlockedWeapons.length, '#FFD166'],
                  ['traps', 'TRAPS', unlockedTraps.length, '#4ADE80'],
                ] as const
              ).map(([id, label, count, color]) => {
                const on = dockTab === id;
                return (
                  <button
                    key={id}
                    data-tut={`tab-${id}`}
                    onClick={() => openTab(id)}
                    className={`relative flex items-center gap-1.5 rounded-t-2xl border-[2.5px] border-b-0 border-[#2B1810] px-4 sm:px-6 pt-1 pb-1.5 font-display text-xs sm:text-sm font-bold text-[#2B1810] cursor-pointer transition-all ${
                      on ? 'translate-y-[2px]' : 'opacity-70 hover:opacity-100 scale-95 origin-bottom'
                    }`}
                    style={{ backgroundColor: on ? color : '#EDE3D2' }}
                  >
                    {id === 'weapons' ? (
                      <ToolIcon id="swatter" className="w-4 h-4" />
                    ) : (
                      <ToolIcon id="glue" className="w-4 h-4" />
                    )}
                    {label}
                    <span className="rounded-full bg-[#2B1810] text-[#FFF9EE] text-[10px] leading-none px-1.5 py-[3px]">
                      {count}
                    </span>
                    {id === 'traps' && hud.repairAllCount > 0 && (
                      <span className="absolute -top-1.5 -right-1 w-3.5 h-3.5 rounded-full bg-[#EF4444] border-2 border-[#2B1810] animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tool belt for the selected tab only */}
            <div className="pointer-events-auto max-w-full sticker-pill rounded-3xl pl-1 pr-1 pt-3 pb-2.5 short:pt-2.5 short:pb-1.5 flex items-center gap-1">
              <button
                aria-label="Scroll tools left"
                onClick={() => scrollDock(-1)}
                className={`shrink-0 w-6 h-10 rounded-full flex items-center justify-center text-[#2B1810] transition-opacity ${
                  dockScroll.left ? 'opacity-100 cursor-pointer hover:bg-[#2B1810]/10' : 'opacity-0 pointer-events-none'
                }`}
              >
                <ChevronLeft className="w-5 h-5 stroke-[3]" />
              </button>
              <div
                ref={dockRef}
                onScroll={updateDockScroll}
                onWheel={(e) => {
                  const el = dockRef.current;
                  if (el && Math.abs(e.deltaY) > Math.abs(e.deltaX)) el.scrollLeft += e.deltaY;
                }}
                className="relative min-w-0 overflow-x-auto no-scrollbar flex items-center gap-1.5 sm:gap-2 pt-1.5 pb-0.5 px-1"
                style={{ touchAction: 'pan-x', WebkitOverflowScrolling: 'touch', overscrollBehaviorX: 'contain' }}
              >
                {dockTab === 'weapons' ? (
                  <div key="weapons" className="flex items-center gap-1.5 sm:gap-2 shrink-0 animate-pop-in">
                    {unlockedWeapons.map(renderWeaponBtn)}
                  </div>
                ) : (
                  <div key="traps" className="flex items-center gap-1.5 sm:gap-2 shrink-0 animate-pop-in">
                    {hud.repairAllCount > 0 && (
                      <button
                        disabled={hud.coins < hud.repairAllCost}
                        onClick={() => engineRef.current?.repairAllTraps()}
                        title="Repair every damaged trap"
                        className="sticker-btn-sm shrink-0 flex flex-col items-center justify-center rounded-2xl bg-[#BAE6FD] w-[54px] h-[60px] sm:w-[64px] sm:h-[68px] short:w-[48px] short:h-[52px] font-display text-[#0C4A6E]"
                      >
                        <Wrench className="w-5 h-5" />
                        <span className="text-[9px] font-bold leading-none mt-0.5">FIX ALL</span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold leading-none mt-0.5">
                          <CoinIcon className="w-2.5 h-2.5" />
                          {hud.repairAllCost}
                        </span>
                      </button>
                    )}
                    {unlockedTraps.map(renderTrapBtn)}
                  </div>
                )}
              </div>
              <button
                aria-label="Scroll tools right"
                onClick={() => scrollDock(1)}
                className={`shrink-0 w-6 h-10 rounded-full flex items-center justify-center text-[#2B1810] transition-opacity ${
                  dockScroll.right ? 'opacity-100 cursor-pointer hover:bg-[#2B1810]/10' : 'opacity-0 pointer-events-none'
                }`}
              >
                <ChevronRight className="w-5 h-5 stroke-[3]" />
              </button>
              {/* The Glass Dome is an instant ability, not a weapon or a trap */}
              {hasDome && (
                <>
                  <div className="w-[2.5px] h-9 sm:h-10 rounded-full bg-[#2B1810]/25 mx-0.5 shrink-0" />
                  <div className="shrink-0 pr-0.5">{renderDomeBtn()}</div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* DEMO AD BREAK (plain web build only; the Playgama build shows the platform's real ads) */}
      {demoAd && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-black/85 text-[#FFF9EE] font-display">
          <div className="text-xs font-bold tracking-widest opacity-70">DEMO AD · SPONSORED BREAK</div>
          <div className="rounded-3xl border-[3px] border-[#FFD166] px-10 py-8 text-center">
            <div className="text-2xl font-bold text-[#FFD166]">YOUR AD HERE</div>
            <div className="mt-1 text-sm opacity-80">Real rewarded ads run in the Playgama build</div>
          </div>
          <div className="text-lg font-bold">Reward in {demoAd.left}…</div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {hud?.phase === 'paused' && modal === 'none' && (
        <PauseModal
          save={save}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => startLevel(hud.levelId)}
          onOpenShop={() => setModal('shop')}
          onOpenLevels={() => setModal('levels')}
          onHome={goHome}
          onToggleSfx={() => commitSave({ ...save, sfxMuted: !save.sfxMuted })}
          onToggleMusic={() => commitSave({ ...save, musicMuted: !save.musicMuted })}
          onResetSave={() => {
            const fresh = platformBridge.clearSave();
            resetTutorialFlag();
            setTutStep('play');
            commitSave(fresh);
            goHome();
          }}
        />
      )}

      {/* VICTORY / DEFEAT MODAL */}
      {result && (hud?.phase === 'victory' || hud?.phase === 'defeat') && modal === 'none' && !showUnlock && (
        <ResultModal
          result={result}
          save={save}
          onNext={() => void withBreak(() => startLevel(result.levelId < LEVELS.length ? result.levelId + 1 : ENDLESS_LEVEL_ID))}
          onEndless={() => void withBreak(() => startLevel(ENDLESS_LEVEL_ID))}
          onRetry={() => void withBreak(() => startLevel(result.levelId))}
          onOpenShop={() => {
            sound.playUi();
            setModal('shop');
          }}
          onHome={() => void withBreak(goHome)}
          adAvailable={platformBridge.rewardedSupported() && !tutorialActive}
          adBusy={adBusy}
          doubled={doubled}
          onDouble={() => void doubleCoins()}
        />
      )}

      {/* CINEMATIC REVEAL of the brand-new weapon / trap earned by clearing the stage */}
      {showUnlock && result?.newlyUnlocked && (
        <UnlockCinematic
          tool={result.newlyUnlocked}
          stageCleared={result.levelId}
          onDone={() => {
            const t = result.newlyUnlocked;
            if (t && t in TRAPS) setDockTab('traps');
            setShowUnlock(false);
          }}
        />
      )}

      {/* LEVEL SELECT */}
      {modal === 'levels' && (
        <LevelSelectModal
          save={save}
          onSelect={(id) => startLevel(id)}
          onClose={() => setModal('none')}
        />
      )}

      {/* BAKERY SHOP */}
      {modal === 'shop' && (
        <ShopModal
          save={save}
          onBuyWeapon={buyWeapon}
          onBuyTrap={buyTrap}
          onBuyDome={buyDome}
          onBuyEmpire={buyEmpire}
          onClose={() => setModal('none')}
        />
      )}

      {/* WORDLESS HAND-POINTING TUTORIAL (first-time players only) */}
      {tutorialActive && (
        <TutorialGuide
          step={tutStep}
          setStep={setTutStep}
          engine={engineRef.current}
          hud={hud}
          save={save}
          modal={modal}
          result={result}
          showUnlock={showUnlock}
          dockTab={dockTab}
        />
      )}
    </div>
  );
}

export default App;
