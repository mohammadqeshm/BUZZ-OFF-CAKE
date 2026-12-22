import { useCallback, useEffect, useRef } from 'react';
import { FastForward } from 'lucide-react';
import type { BuzzOffEngine } from '../game/engine';
import { TRAPS } from '../game/config';
import type { HudSnapshot, LevelResult, SaveData } from '../game/types';

/**
 * Wordless, hand-pointing tutorial for brand-new players.
 *
 * A cartoon hand glides from one thing to the next and "taps" it - no text, no panels:
 *   PLAY → tap a fly → (wave clear) TRAPS tab → Sticky Glue → two pads on the bugs' path → FIGHT
 *   → (stage clear) SHOP → upgrade a weapon → close ✕ → home → LEVELS → stage 2 → done.
 */
export type TutorialStep =
  | 'play'
  | 'swat'
  | 'wave'
  | 'tab'
  | 'glue'
  | 'pad1'
  | 'pad2'
  | 'fight'
  | 'rest'
  | 'retry'
  | 'shop'
  | 'weapon'
  | 'close'
  | 'home'
  | 'levels'
  | 'level2'
  | 'done';

const KEY = 'buzz_off_cake_tutorial_v1';

/** Pads (in stage 1) that sit right on the route the bugs take towards the cake. */
export const TUTORIAL_PADS = [2, 3];

export function tutorialInitialStep(save: SaveData): TutorialStep {
  try {
    if (window.localStorage.getItem(KEY) === 'done') return 'done';
    // Players who already progressed don't need a tutorial
    if (save.unlockedLevel > 1 || save.totalKills > 0) {
      window.localStorage.setItem(KEY, 'done');
      return 'done';
    }
  } catch {
    // storage unavailable: just run the tutorial for this session
  }
  return 'play';
}

export function resetTutorialFlag() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

interface Props {
  step: TutorialStep;
  setStep: (s: TutorialStep) => void;
  engine: BuzzOffEngine | null;
  hud: HudSnapshot | null;
  save: SaveData;
  modal: 'none' | 'levels' | 'shop';
  result: LevelResult | null;
  showUnlock: boolean;
  dockTab: 'weapons' | 'traps';
}

interface Target {
  x: number;
  y: number;
  w: number; // > 0 for a rectangle target (a DOM element), 0 for a point (bug / pad)
  h: number;
}

const rectOf = (name: string): Target | null => {
  const el = document.querySelector(`[data-tut="${name}"]`) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return null;
  if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
};

export function TutorialGuide(props: Props) {
  const { step, setStep, engine } = props;
  const handRef = useRef<HTMLDivElement | null>(null);
  const flipRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  // Always read the freshest props from inside the animation loop
  const propsRef = useRef(props);
  propsRef.current = props;
  const stepRef = useRef(step);
  stepRef.current = step;

  const pos = useRef({ x: 0, y: 0, w: 0, h: 0, shown: false });
  const enteredAt = useRef(performance.now());
  const launched = useRef(false);

  const go = useCallback(
    (s: TutorialStep) => {
      if (stepRef.current === s) return;
      stepRef.current = s;
      enteredAt.current = performance.now();
      try {
        if (s === 'done') window.localStorage.setItem(KEY, 'done');
      } catch {
        // ignore
      }
      setStep(s);
    },
    [setStep]
  );

  // Engine side effects that belong to a step (freeze the prep timer, restrict pads...)
  useEffect(() => {
    if (!engine) return;
    if (step === 'tab' || step === 'glue' || step === 'pad1' || step === 'pad2') {
      engine.setTutorial({ hold: true, pads: TUTORIAL_PADS });
    } else {
      engine.setTutorial({ hold: false, pads: null });
    }
    if (step === 'play' || step === 'swat') launched.current = false;
  }, [step, engine]);

  const finished = step === 'done';

  useEffect(() => {
    if (finished) return;
    let raf = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const p = propsRef.current;
      const eng = p.engine;
      const hud = p.hud;
      const s = stepRef.current;
      if (!hud || !eng || s === 'done') return;

      let target: Target | null = null;
      const phase = hud.phase;
      // Went back to the title mid-stage (pause → home)? start the guide again from PLAY
      if (phase === 'title' && ['swat', 'wave', 'tab', 'glue', 'pad1', 'pad2', 'fight', 'rest', 'retry'].includes(s)) {
        return go('play');
      }
      const defeat = phase === 'defeat';
      const buildGlue = hud.selectedTrapToBuild === 'glue';

      switch (s) {
        case 'play':
          if (phase === 'playing') go('swat');
          else if (phase === 'title' && p.modal === 'none') target = rectOf('play');
          break;

        case 'swat': {
          if (defeat) return go('retry');
          if (phase !== 'playing') break;
          // The very first wave starts by itself so the hand can show the first tap
          if (hud.inPrep && hud.wave === 1 && !launched.current && performance.now() - enteredAt.current > 1500) {
            launched.current = true;
            eng.triggerNextWaveEarly();
          }
          const info = eng.getTutorialInfo();
          if (info.kills >= 2) return go('wave');
          if (info.bug) target = { x: info.bug.x, y: info.bug.y, w: 0, h: 0 };
          break;
        }

        case 'wave':
          if (defeat) return go('retry');
          if (phase === 'playing' && hud.inPrep && hud.wave >= 2) {
            const info = eng.getTutorialInfo();
            // not enough coins for a glue trap? then skip straight to the next wave
            return go(info.coins >= TRAPS.glue.cost ? 'tab' : 'fight');
          }
          break;

        case 'tab':
          if (defeat) return go('retry');
          if (phase !== 'playing') break;
          if (p.dockTab === 'traps') return go('glue');
          target = rectOf('tab-traps');
          break;

        case 'glue':
          if (defeat) return go('retry');
          if (phase !== 'playing') break;
          if (p.dockTab !== 'traps') return go('tab');
          if (buildGlue) return go('pad1');
          target = rectOf('trap-glue');
          break;

        case 'pad1':
        case 'pad2': {
          if (defeat) return go('retry');
          if (phase !== 'playing') break;
          const info = eng.getTutorialInfo();
          const free = TUTORIAL_PADS.map((i) => info.pads[i]).filter((pd) => pd && !pd.taken);
          if (free.length === 0) return go('fight');
          if (free.length === 1 && s === 'pad1') return go(info.coins >= TRAPS.glue.cost ? 'pad2' : 'fight');
          if (!buildGlue) {
            // build mode was cancelled: show the glue button again (or move on if we're broke)
            return go(info.coins >= TRAPS.glue.cost ? 'glue' : 'fight');
          }
          target = { x: free[0].x, y: free[0].y, w: 0, h: 0 };
          break;
        }

        case 'fight':
          if (defeat) return go('retry');
          if (phase !== 'playing') break;
          if (!hud.inPrep) return go('rest');
          target = rectOf('fight');
          break;

        case 'rest':
          if (defeat) return go('retry');
          if (phase === 'victory') return go('shop');
          break;

        case 'retry':
          if (phase === 'playing') return go('swat');
          if (phase === 'title') return go('play');
          target = rectOf('result-retry');
          break;

        case 'shop':
          if (p.modal === 'shop') return go('weapon');
          if (phase === 'title') return go('levels');
          if (phase === 'victory' && p.modal === 'none' && !p.showUnlock) target = rectOf('result-shop');
          break;

        case 'weapon': {
          if (p.modal !== 'shop') return go(phase === 'title' ? 'levels' : 'home');
          const lvl = p.save.weaponLvls.swatter || 1;
          if (lvl > 1 || p.save.bankCash < 65) return go('close');
          target = rectOf('buy-swatter');
          break;
        }

        case 'close':
          if (p.modal !== 'shop') return go(phase === 'title' ? 'levels' : 'home');
          target = rectOf('shop-close');
          break;

        case 'home':
          if (phase === 'title') return go('levels');
          if (p.modal === 'none' && (phase === 'victory' || phase === 'defeat') && !p.showUnlock) target = rectOf('result-home');
          break;

        case 'levels':
          if (p.modal === 'levels') return go('level2');
          if (phase === 'playing') return go('done');
          if (phase === 'title' && p.modal === 'none') target = rectOf('title-levels');
          break;

        case 'level2':
          if (phase === 'playing') return go('done');
          if (p.modal !== 'levels') return go('levels');
          target = rectOf('level-2');
          break;
      }

      // ---------- draw ----------
      const hand = handRef.current;
      const ring = ringRef.current;
      const flip = flipRef.current;
      if (!hand || !ring || !flip) return;
      const ps = pos.current;

      if (!target) {
        hand.style.opacity = '0';
        ring.style.opacity = '0';
        ps.shown = false;
        return;
      }

      // fingertip lands slightly below the centre of a button so the label stays readable
      const off = target.w > 0 ? Math.min(10, target.h * 0.18) : 0;
      const tx = target.x;
      const ty = target.y + off;
      if (!ps.shown) {
        // first appearance: pop in just above the target, then glide
        ps.x = tx;
        ps.y = ty - 40;
        ps.w = target.w;
        ps.h = target.h;
        ps.shown = true;
      }
      const k = 0.28;
      ps.x += (tx - ps.x) * k;
      ps.y += (ty - ps.y) * k;
      ps.w += (target.w - ps.w) * k;
      ps.h += (target.h - ps.h) * k;

      hand.style.opacity = '1';
      hand.style.transform = `translate3d(${ps.x.toFixed(1)}px, ${ps.y.toFixed(1)}px, 0)`;
      // the hand sits below the target pointing up - unless the target is low on screen
      const down = ty > window.innerHeight * 0.55;
      flip.style.transform = down ? 'rotate(180deg) scaleX(-1)' : 'none';

      ring.style.opacity = '1';
      if (target.w > 0) {
        const w = ps.w + 14;
        const h = ps.h + 14;
        ring.style.width = `${w}px`;
        ring.style.height = `${h}px`;
        ring.style.borderRadius = `${Math.min(26, h / 2)}px`;
        ring.style.transform = `translate3d(${(ps.x - w / 2).toFixed(1)}px, ${(ps.y - off - h / 2).toFixed(1)}px, 0)`;
      } else {
        const isPad = s === 'pad1' || s === 'pad2';
        const w = isPad ? 112 : 76;
        const h = isPad ? 70 : 76;
        ring.style.width = `${w}px`;
        ring.style.height = `${h}px`;
        ring.style.borderRadius = '9999px';
        ring.style.transform = `translate3d(${(ps.x - w / 2).toFixed(1)}px, ${(ps.y - h / 2).toFixed(1)}px, 0)`;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finished, go]);

  if (finished) return null;

  const skip = () => {
    engine?.setTutorial({ hold: false, pads: null });
    go('done');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      <div ref={ringRef} className="tut-ring" style={{ opacity: 0, transition: 'opacity 150ms' }} />

      <div
        ref={handRef}
        className="absolute left-0 top-0"
        style={{ opacity: 0, transition: 'opacity 180ms', willChange: 'transform' }}
      >
        <div className="tut-ripple" />
        {/* the fingertip sits exactly on the hand's origin */}
        <div ref={flipRef} style={{ transformOrigin: '0 0' }}>
          <div className="tut-hand-anim" style={{ position: 'absolute', left: -28, top: -4 }}>
            <svg width="68" height="78" viewBox="0 0 68 78" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M28 4C23 4 21 8 21 12V36L17.5 32.5C14.5 29.5 9.5 31 11 36L20 55C23.5 63 29 69 39 69H43C51.5 69 57 63 57 52V38C57 34 54 32 51 33C50 30 47 29 44 30C42.5 27 39 27 37 28V12C37 7 33 4 28 4Z"
                fill="#FFF9EE"
                stroke="#2B1810"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path d="M37 28V40M44 30V40M51 33V40" stroke="#2B1810" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M26 12V24" stroke="#F4D9B0" strokeWidth="3" strokeLinecap="round" />
              <path d="M24 69H58V76H24Z" fill="#FF4D6D" stroke="#2B1810" strokeWidth="3" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      <button
        onClick={skip}
        aria-label="Skip tutorial"
        title="Skip"
        className="pointer-events-auto absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#FFF9EE]/80 border-2 border-[#2B1810] text-[#2B1810] flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer"
      >
        <FastForward className="w-4 h-4 fill-current" />
      </button>
    </div>
  );
}
