import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import { DOME_GADGET, TRAPS, WEAPONS, getToolMeta } from '../game/config';
import { sound } from '../game/audio';
import { ToolId, TrapId, WeaponId } from '../game/types';
import { ToolIcon } from './ToolIcons';

/** Normalised 0..1 stats for the reveal card (relative to the best of its family). */
const maxOf = <T,>(rec: Record<string, T>, f: (v: T) => number) => Math.max(...Object.values(rec).map(f));

function statsFor(id: ToolId): { label: string; v: number }[] {
  if (id in WEAPONS) {
    const w = WEAPONS[id as WeaponId];
    return [
      { label: 'POWER', v: w.baseDamage / maxOf(WEAPONS, (x) => x.baseDamage) },
      { label: 'AREA', v: w.radius / maxOf(WEAPONS, (x) => x.radius) },
      { label: 'SPEED', v: Math.min(1, 0.12 / w.cooldown + 0.1) },
      { label: 'CHARGE', v: w.durability / maxOf(WEAPONS, (x) => x.durability) },
    ];
  }
  if (id in TRAPS) {
    const t = TRAPS[id as TrapId];
    return [
      { label: 'POWER', v: t.cost / maxOf(TRAPS, (x) => x.cost) },
      { label: 'RANGE', v: t.range / maxOf(TRAPS, (x) => x.range) },
      { label: 'ENDURANCE', v: id === 'mine' ? 0.35 : t.durability / maxOf(TRAPS, (x) => (x.id === 'mine' ? 0 : x.durability)) },
      { label: 'VALUE', v: Math.max(0.15, 1 - t.cost / (maxOf(TRAPS, (x) => x.cost) * 1.4)) },
    ];
  }
  return [
    { label: 'SHIELD', v: 0.9 },
    { label: 'HEAL', v: 0.55 },
    { label: 'DURATION', v: DOME_GADGET.duration / 10 },
    { label: 'COOLDOWN', v: 0.4 },
  ];
}

function rarityOf(stage: number): { name: string; color: string } {
  if (stage <= 5) return { name: 'RARE', color: '#38BDF8' };
  if (stage <= 15) return { name: 'EPIC', color: '#C084FC' };
  if (stage <= 25) return { name: 'LEGENDARY', color: '#FB923C' };
  return { name: 'MYTHIC', color: '#F43F5E' };
}

function howTo(category: string, id: ToolId): string {
  if (category === 'WEAPON') return 'Find it in the WEAPONS tab at the bottom. Tap bugs to use it!';
  if (category === 'TRAP') return `Find it in the TRAPS tab, pick it, then tap a glowing + pad. It wears out — keep it repaired!`;
  void id;
  return 'Tap the shield button during a wave to protect every cake!';
}

interface Props {
  tool: ToolId;
  stageCleared: number;
  onDone: () => void;
}

export const UnlockCinematic: React.FC<Props> = ({ tool, stageCleared, onDone }) => {
  const meta = getToolMeta(tool);
  const [stage, setStage] = useState(0);
  const rarity = rarityOf(stageCleared);
  const stats = useMemo(() => statsFor(tool), [tool]);

  const particles = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const a = (i / 46) * Math.PI * 2 + Math.random() * 0.3;
        const d = 130 + Math.random() * 190;
        return {
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d,
          rot: (Math.random() - 0.5) * 900,
          size: 6 + Math.random() * 10,
          dur: 0.9 + Math.random() * 0.9,
          color: [meta.color, meta.accent, '#FDE047', '#FFFFFF', '#FF4D6D', '#4ADE80'][i % 6],
          round: i % 3 === 0,
        };
      }),
    [meta.color, meta.accent]
  );

  const twinkles = useMemo(
    () => Array.from({ length: 14 }, () => ({ x: Math.random() * 100, y: Math.random() * 100, d: Math.random() * 1.6, s: 10 + Math.random() * 14 })),
    []
  );

  useEffect(() => {
    sound.playRevealCharge();
    const timers = [
      window.setTimeout(() => {
        setStage(1);
        sound.playRevealBoom();
      }, 1500),
      window.setTimeout(() => setStage(2), 2400),
      window.setTimeout(() => setStage(3), 3600),
      window.setTimeout(() => setStage(4), 4900),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const skip = () => {
    if (stage >= 4) return;
    if (stage === 0) sound.playRevealBoom();
    setStage(4);
  };

  const revealed = stage >= 1;
  const glow = `${meta.color}`;

  return (
    <div
      onClick={skip}
      className={`fixed inset-0 z-40 overflow-hidden select-none flex items-center justify-center ${stage === 0 ? 'cine-shake' : ''}`}
      style={{
        background: `radial-gradient(circle at 50% 42%, ${meta.color}55 0%, #1a0e09 45%, #050202 100%)`,
      }}
    >
      {/* drifting sparkles */}
      {twinkles.map((t, i) => (
        <span
          key={i}
          className="absolute cine-twinkle pointer-events-none"
          style={{ left: `${t.x}%`, top: `${t.y}%`, width: t.s, height: t.s, animationDelay: `${t.d}s` }}
        >
          <svg viewBox="0 0 20 20" className="w-full h-full">
            <path d="M10 0l2.2 7.8L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.2z" fill={i % 2 ? '#FDE047' : meta.accent} />
          </svg>
        </span>
      ))}

      {/* Charge-up orb */}
      {stage === 0 && (
        <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div
            className="cine-orb rounded-full w-48 h-48 sm:w-64 sm:h-64"
            style={{
              background: `radial-gradient(circle, #fff 0%, ${meta.accent} 25%, ${meta.color} 60%, transparent 72%)`,
            }}
          />
        </div>
      )}
      {stage === 0 && (
        <div className="absolute bottom-[22%] inset-x-0 text-center font-display text-lg sm:text-2xl font-bold tracking-[0.35em] text-[#FFF9EE] animate-pulse">
          SOMETHING IS COMING…
        </div>
      )}

      {/* Flash */}
      {stage >= 1 && <div key="flash" className="cine-flash absolute inset-0 bg-white pointer-events-none" />}

      {/* Main stage */}
      {revealed && (
        <div className="relative w-full max-w-md short:max-w-3xl px-4 flex flex-col short:flex-row items-center text-center short:text-left short:gap-5">
          {/* Icon + sunburst */}
          <div className="relative shrink-0 w-52 h-52 sm:w-64 sm:h-64 compact:w-40 compact:h-40 short:w-36 short:h-36 flex items-center justify-center">
            <div
              className="cine-spin absolute left-1/2 top-1/2 w-[190%] h-[190%] rounded-full pointer-events-none"
              style={{
                transform: 'translate(-50%, -50%)',
                background: `repeating-conic-gradient(from 0deg, ${meta.color}66 0deg 8deg, transparent 8deg 24deg)`,
                WebkitMaskImage: 'radial-gradient(circle, #000 12%, transparent 62%)',
                maskImage: 'radial-gradient(circle, #000 12%, transparent 62%)',
              }}
            />
            <div
              className="cine-spin-rev absolute left-1/2 top-1/2 w-[150%] h-[150%] rounded-full pointer-events-none"
              style={{
                transform: 'translate(-50%, -50%)',
                background: `repeating-conic-gradient(from 10deg, #FDE04788 0deg 4deg, transparent 4deg 30deg)`,
                WebkitMaskImage: 'radial-gradient(circle, #000 10%, transparent 60%)',
                maskImage: 'radial-gradient(circle, #000 10%, transparent 60%)',
              }}
            />

            {/* shockwave rings */}
            {[0, 0.18, 0.36].map((d, i) => (
              <span
                key={i}
                className="cine-ring absolute left-1/2 top-1/2 w-28 h-28 sm:w-40 sm:h-40 rounded-full pointer-events-none"
                style={{ borderStyle: 'solid', borderColor: i === 1 ? '#FDE047' : meta.accent, animationDelay: `${d}s` }}
              />
            ))}

            {/* confetti burst */}
            {particles.map((p, i) => (
              <span
                key={i}
                className="cine-particle absolute left-1/2 top-1/2 pointer-events-none"
                style={
                  {
                    width: p.size,
                    height: p.round ? p.size : p.size * 0.55,
                    background: p.color,
                    borderRadius: p.round ? '999px' : '2px',
                    border: '1.5px solid #2B1810',
                    '--dx': `${p.dx}px`,
                    '--dy': `${p.dy}px`,
                    '--rot': `${p.rot}deg`,
                    '--dur': `${p.dur}s`,
                  } as React.CSSProperties
                }
              />
            ))}

            <div className="cine-icon-in relative z-10">
              <div className="cine-icon-float">
                <div
                  className="cine-glow w-36 h-36 sm:w-44 sm:h-44 compact:w-28 compact:h-28 short:w-24 short:h-24 rounded-[2.2rem] bg-[#FFF9EE] flex items-center justify-center"
                  style={{ ['--glow' as string]: glow, border: '4px solid #2B1810' }}
                >
                  <ToolIcon id={tool} className="w-28 h-28 sm:w-36 sm:h-36 compact:w-20 compact:h-20 short:w-16 short:h-16 drop-shadow-[0_4px_0_rgba(43,24,16,0.25)]" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center short:items-start min-w-0 w-full short:flex-1">
          {/* Ribbon */}
          <div
            className="mt-2 inline-flex items-center gap-1.5 rounded-full border-[3px] border-[#2B1810] px-4 py-1 font-display text-xs sm:text-sm font-bold text-[#FFF9EE] shadow-[0_3px_0_#2B1810] transition-all duration-500"
            style={{
              background: '#FF2E55',
              opacity: stage >= 2 ? 1 : 0,
              transform: stage >= 2 ? 'translateY(0) scale(1)' : 'translateY(-30px) scale(1.4)',
            }}
          >
            <Sparkles className="w-4 h-4" />
            NEW {meta.category} UNLOCKED!
            <span
              className="ml-1 rounded-full border-2 border-[#2B1810] px-2 text-[10px] text-[#2B1810]"
              style={{ background: rarity.color }}
            >
              {rarity.name}
            </span>
          </div>

          {/* Name – letter by letter */}
          <h2
            className="mt-2 short:mt-1 font-display text-3xl min-[400px]:text-4xl sm:text-5xl compact:text-3xl sm:compact:text-4xl font-bold text-[#FFF9EE] leading-tight flex flex-wrap justify-center short:justify-start"
            style={{ WebkitTextStroke: '7px #2B1810', paintOrder: 'stroke fill', filter: `drop-shadow(0 0 18px ${meta.color})` }}
          >
            {meta.name.split('').map((ch, i) => (
              <span
                key={i}
                className="inline-block transition-all duration-500"
                style={{
                  transitionDelay: `${i * 45}ms`,
                  opacity: stage >= 2 ? 1 : 0,
                  transform: stage >= 2 ? 'translateY(0) rotate(0)' : `translateY(-40px) rotate(${i % 2 ? 18 : -18}deg)`,
                  color: stage >= 2 && i % 5 === 0 ? meta.accent : undefined,
                  whiteSpace: 'pre',
                }}
              >
                {ch}
              </span>
            ))}
          </h2>

          <div
            className="mt-1 font-display text-xs font-bold tracking-widest text-[#FFD166] transition-opacity duration-700"
            style={{ opacity: stage >= 2 ? 1 : 0 }}
          >
            REWARD FOR CLEARING STAGE {stageCleared}
          </div>

          {/* Intro + stats */}
          <div
            className="mt-3 short:mt-2 w-full rounded-2xl border-[3px] border-[#2B1810] bg-[#FFF9EE] p-3 short:p-2 text-left shadow-[0_5px_0_#2B1810] transition-all duration-700"
            style={{ opacity: stage >= 3 ? 1 : 0, transform: stage >= 3 ? 'translateY(0)' : 'translateY(30px)' }}
          >
            <div className="text-[12px] sm:text-sm font-extrabold leading-snug text-[#4A2E1B]">{meta.tag}</div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
              {stats.map((s, i) => (
                <div key={s.label}>
                  <div className="flex justify-between font-display text-[10px] font-bold text-[#6B4F3F]">
                    <span>{s.label}</span>
                  </div>
                  <div className="h-2.5 rounded-full border-2 border-[#2B1810] bg-[#2B1810]/15 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-1000 ease-out"
                      style={{
                        width: stage >= 3 ? `${Math.round(Math.max(0.08, Math.min(1, s.v)) * 100)}%` : '0%',
                        transitionDelay: `${300 + i * 160}ms`,
                        background: `linear-gradient(90deg, ${meta.color}, ${meta.accent})`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 short:hidden rounded-lg bg-[#FEF3C7] border-2 border-[#2B1810]/40 px-2 py-1 text-[11px] font-bold text-[#7C4A12] leading-snug">
              💡 {howTo(meta.category, tool)}
            </div>
          </div>

          {/* Continue */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              sound.playUi();
              onDone();
            }}
            className={`sticker-btn mt-4 compact:mt-3 short:mt-2 flex items-center justify-center gap-1.5 rounded-2xl bg-[#22C55E] px-8 py-3 short:py-2 font-display text-lg font-bold text-[#FFF9EE] transition-opacity duration-500 ${
              stage >= 4 ? 'opacity-100 cine-btn' : 'opacity-0 pointer-events-none'
            }`}
          >
            <span className="text-stroke-xs">EQUIP IT!</span>
            <ChevronRight className="w-5 h-5 stroke-[3]" />
          </button>
          {stage < 4 && stage >= 2 && (
            <div className="mt-3 text-[10px] font-bold tracking-widest text-[#FFF9EE]/50">TAP TO SKIP</div>
          )}
          </div>
        </div>
      )}
    </div>
  );
};
