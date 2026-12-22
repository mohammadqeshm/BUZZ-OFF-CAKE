import React from 'react';
import { Infinity as InfinityIcon, Lock, Map, Play, X } from 'lucide-react';
import { ENDLESS_LEVEL_ID, LEVELS } from '../game/config';
import { LevelConfig, SaveData, ThemeId } from '../game/types';
import { StarIcon, ToolIcon } from './ToolIcons';

type Motif =
  | 'stars'
  | 'snow'
  | 'bubbles'
  | 'leaves'
  | 'hearts'
  | 'embers'
  | 'clouds'
  | 'confetti'
  | 'pixels'
  | 'hex'
  | 'gems'
  | 'lanterns'
  | 'waves'
  | 'rays'
  | 'dots';

const THEME_MOTIF: Record<ThemeId, Motif> = {
  kitchen: 'rays',
  picnic: 'clouds',
  bakery: 'hearts',
  bbq: 'embers',
  birthday: 'confetti',
  beach: 'waves',
  campfire: 'stars',
  matcha: 'leaves',
  rooftop: 'stars',
  wedding: 'hearts',
  winter: 'snow',
  halloween: 'embers',
  carnival: 'confetti',
  space: 'stars',
  candy: 'dots',
  icecream: 'dots',
  pirate: 'waves',
  jungle: 'leaves',
  desert: 'rays',
  medieval: 'stars',
  autumn: 'leaves',
  reef: 'bubbles',
  arcade: 'pixels',
  volcano: 'embers',
  cloud: 'clouds',
  fairy: 'stars',
  toyshop: 'confetti',
  lantern: 'lanterns',
  crystal: 'gems',
  hive: 'hex',
};

const WORLDS = [
  { name: 'Home Sweet Home', blurb: 'Kitchens, picnics & parties', from: 1, to: 5, color: '#FB923C' },
  { name: 'Holiday Escapes', blurb: 'Beaches, campfires & weddings', from: 6, to: 10, color: '#38BDF8' },
  { name: 'Festive Fantasy', blurb: 'Snow, spooks, space & sweets', from: 11, to: 15, color: '#A78BFA' },
  { name: 'Treasure Trails', blurb: 'Sundaes, pirates, pharaohs & knights', from: 16, to: 20, color: '#F59E0B' },
  { name: 'Wonder Realms', blurb: 'Reefs, arcades, volcanoes & skies', from: 21, to: 25, color: '#2DD4BF' },
  { name: 'Legends of the Buzz', blurb: 'Fairy groves, toys, caves & the Hive', from: 26, to: 30, color: '#F472B6' },
];

const rand = (seed: number, i: number) => {
  const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Tiny themed scene (backdrop motif + table + cake) painted from the stage's own palette. */
const StageArt: React.FC<{ lv: LevelConfig; locked: boolean }> = ({ lv, locked }) => {
  const t = lv.theme;
  const motif = THEME_MOTIF[t.id] ?? 'dots';
  const seed = lv.id * 7 + 3;
  const uid = `art-${lv.id}`;
  const light = 'rgba(255,255,255,0.75)';
  const els: React.ReactNode[] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const x = 6 + rand(seed, i) * 108;
    const y = 5 + rand(seed, i + 40) * 38;
    const s = 0.7 + rand(seed, i + 80) * 1.1;
    const key = `${motif}-${i}`;
    switch (motif) {
      case 'stars':
        els.push(<path key={key} d={`M${x} ${y - 3 * s}l${0.9 * s} ${2 * s} ${2.1 * s} .3-1.6 1.5.4 2.2-${1.8 * s}-1.1-${1.8 * s} 1.1.4-2.2-1.6-1.5 2.1-.3z`} fill={light} />);
        break;
      case 'snow':
        els.push(<circle key={key} cx={x} cy={y} r={s * 1.2} fill="#fff" opacity={0.85} />);
        break;
      case 'bubbles':
        els.push(<circle key={key} cx={x} cy={y} r={s * 2} fill="none" stroke={light} strokeWidth="0.9" />);
        break;
      case 'leaves':
        els.push(<ellipse key={key} cx={x} cy={y} rx={s * 2.4} ry={s * 1.2} transform={`rotate(${rand(seed, i) * 180} ${x} ${y})`} fill={light} opacity={0.7} />);
        break;
      case 'hearts':
        els.push(
          <path key={key} d={`M${x} ${y + 2 * s}c-${4 * s}-${3 * s}-${3 * s}-${6 * s} 0-${3.5 * s}c${3 * s}-${2.5 * s} ${4 * s} ${0.5 * s} 0 ${3.5 * s}z`} fill={light} opacity={0.75} />
        );
        break;
      case 'embers':
        els.push(<circle key={key} cx={x} cy={y + 8} r={s * 1.1} fill="#FDE68A" opacity={0.9} />);
        break;
      case 'clouds':
        els.push(
          <g key={key} opacity={0.85}>
            <ellipse cx={x} cy={y} rx={s * 6} ry={s * 2.4} fill="#fff" />
            <ellipse cx={x + s * 2.5} cy={y - s * 1.6} rx={s * 3.4} ry={s * 2.2} fill="#fff" />
          </g>
        );
        break;
      case 'confetti':
        els.push(
          <rect key={key} x={x} y={y} width={s * 3} height={s * 1.3} rx="0.5" transform={`rotate(${rand(seed, i) * 180} ${x} ${y})`} fill={['#FDE047', '#F472B6', '#60A5FA', '#4ADE80'][i % 4]} />
        );
        break;
      case 'pixels':
        els.push(<rect key={key} x={Math.round(x / 4) * 4} y={Math.round(y / 4) * 4} width="3.4" height="3.4" fill={i % 2 ? '#22D3EE' : '#F0ABFC'} />);
        break;
      case 'hex':
        els.push(
          <path key={key} d={`M${x} ${y - 4 * s}l${3.5 * s} ${2 * s}v${4 * s}l-${3.5 * s} ${2 * s}-${3.5 * s}-${2 * s}v-${4 * s}z`} fill="none" stroke={light} strokeWidth="0.9" />
        );
        break;
      case 'gems':
        els.push(<path key={key} d={`M${x} ${y - 3 * s}l${2.4 * s} ${3 * s}-${2.4 * s} ${3 * s}-${2.4 * s}-${3 * s}z`} fill={['#67E8F9', '#C4B5FD', '#F0ABFC', '#5EEAD4'][i % 4]} opacity={0.9} />);
        break;
      case 'lanterns':
        els.push(
          <g key={key}>
            <line x1={x} y1="0" x2={x} y2={y - 2} stroke="rgba(0,0,0,0.3)" strokeWidth="0.6" />
            <ellipse cx={x} cy={y + 2} rx={s * 2.3} ry={s * 2.8} fill={i % 2 ? '#EF4444' : '#F97316'} />
            <rect x={x - s * 1.2} y={y - 1} width={s * 2.4} height="1.2" fill="#FACC15" />
          </g>
        );
        break;
      case 'waves':
        els.push(<path key={key} d={`M${x} ${y + 6}q3-3 6 0t6 0`} fill="none" stroke={light} strokeWidth="1.1" />);
        break;
      case 'rays':
        if (i < 8) els.push(<path key={key} d={`M60 -4L${i * 17 - 4} 52L${i * 17 + 7} 52z`} fill="rgba(255,255,255,0.13)" />);
        break;
      default:
        els.push(<circle key={key} cx={x} cy={y} r={s * 1.6} fill={['#FFFFFF', '#FDE047', '#F9A8D4', '#86EFAC'][i % 4]} opacity={0.7} />);
    }
  }

  return (
    <svg viewBox="0 0 120 72" className="w-full h-full block" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.bgTop} />
          <stop offset="1" stopColor={t.bgBottom} />
        </linearGradient>
        <linearGradient id={`${uid}-tb`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.tableEdge} stopOpacity="0.85" />
          <stop offset="1" stopColor={t.tableEdge} />
        </linearGradient>
      </defs>
      <rect width="120" height="72" fill={`url(#${uid}-bg)`} />
      {els}
      {/* table */}
      <rect y="50" width="120" height="22" fill={`url(#${uid}-tb)`} />
      <rect y="50" width="120" height="2.4" fill="rgba(255,255,255,0.35)" />
      <ellipse cx="60" cy="58" rx="26" ry="4.2" fill="rgba(0,0,0,0.18)" />
      {/* tiered cake in the stage accent */}
      <g stroke="#2B1810" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="42" y="42" width="36" height="14" rx="3.4" fill={t.accentHex} />
        <rect x="48" y="31" width="24" height="12" rx="3" fill="#FFF9EE" />
        <rect x="54" y="22" width="12" height="10" rx="2.6" fill={t.accentHex} />
      </g>
      <path d="M42 47c4 3 8 3 12 0s8-3 12 0 8 3 12 0" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.4" />
      <rect x="59" y="14" width="2" height="8" rx="1" fill="#FFF9EE" stroke="#2B1810" strokeWidth="1" />
      <path d="M60 8.6c2 2.2 2 4.4 0 5.6-2-1.2-2-3.4 0-5.6z" fill="#FACC15" stroke="#2B1810" strokeWidth="0.9" />
      {locked && <rect width="120" height="72" fill="#1F1410" opacity="0.62" />}
    </svg>
  );
};

interface LevelSelectProps {
  save: SaveData;
  onSelect: (levelId: number) => void;
  onClose: () => void;
}

export const LevelSelectModal: React.FC<LevelSelectProps> = ({ save, onSelect, onClose }) => {
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const maxStars = LEVELS.length * 3;
  const cleared = LEVELS.filter((l) => (save.stars[l.id] || 0) > 0).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2B1810]/60 backdrop-blur-xs p-2 sm:p-5">
      <div className="sticker-panel animate-pop-in w-full max-w-5xl max-h-[92dvh] rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 bg-[#FFD166] border-b-[3px] border-[#2B1810]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Map className="w-6 h-6 stroke-[2.8] shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-none">STAGES</h2>
                <div className="text-[11px] font-extrabold text-[#6B4F3F] mt-0.5">
                  {cleared}/{LEVELS.length} cleared
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF9EE] border-2 border-[#2B1810] px-2.5 py-0.5 font-display text-xs sm:text-sm font-bold">
                <StarIcon filled className="w-4 h-4" />
                {totalStars}/{maxStars}
              </span>
              <button onClick={onClose} aria-label="Close" className="sticker-btn-sm rounded-xl bg-[#FFF9EE] p-1.5">
                <X className="w-5 h-5 stroke-[3]" />
              </button>
            </div>
          </div>
          <div className="mt-2 h-2.5 rounded-full bg-[#2B1810]/15 border-2 border-[#2B1810] overflow-hidden">
            <div className="h-full bg-[#FF4D6D] transition-all" style={{ width: `${(totalStars / maxStars) * 100}%` }} />
          </div>
        </div>

        {/* Worlds */}
        <div className="overflow-y-auto p-3 sm:p-5 flex flex-col gap-5 bg-[#FBF3E4]">
          {WORLDS.map((w, wi) => {
            const levels = LEVELS.filter((l) => l.id >= w.from && l.id <= w.to);
            const worldStars = levels.reduce((a, l) => a + (save.stars[l.id] || 0), 0);
            const worldOpen = w.from <= save.unlockedLevel;
            return (
              <section key={w.name}>
                <div className="flex items-center gap-2.5 mb-2">
                  <span
                    className="w-8 h-8 rounded-xl border-2 border-[#2B1810] flex items-center justify-center font-display text-sm font-bold text-white shrink-0"
                    style={{ backgroundColor: worldOpen ? w.color : '#9CA3AF' }}
                  >
                    {wi + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-base sm:text-lg font-bold leading-tight truncate">{w.name}</div>
                    <div className="text-[11px] font-bold text-[#7C5E4C] truncate">
                      Stages {w.from}–{w.to} • {w.blurb}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white border-2 border-[#2B1810] px-2 py-0.5 font-display text-[11px] font-bold shrink-0">
                    <StarIcon filled className="w-3.5 h-3.5" />
                    {worldStars}/15
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
                  {levels.map((lv) => {
                    const unlocked = lv.id <= save.unlockedLevel;
                    const stars = save.stars[lv.id] || 0;
                    const isNext = unlocked && stars === 0 && lv.id === save.unlockedLevel;
                    return (
                      <button
                        key={lv.id}
                        data-tut={`level-${lv.id}`}
                        disabled={!unlocked}
                        onClick={() => onSelect(lv.id)}
                        className={`group relative flex flex-col text-left rounded-2xl border-[2.5px] border-[#2B1810] bg-white overflow-hidden transition-transform ${
                          unlocked
                            ? 'shadow-[0_4px_0_#2B1810] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#2B1810] cursor-pointer'
                            : 'shadow-[0_3px_0_#2B1810] cursor-not-allowed'
                        } ${isNext ? 'ring-[3px] ring-[#FF4D6D]' : ''}`}
                      >
                        <div className="relative aspect-[5/3] border-b-[2.5px] border-[#2B1810] overflow-hidden">
                          <div className={`w-full h-full transition-transform duration-300 ${unlocked ? 'group-hover:scale-105' : ''}`}>
                            <StageArt lv={lv} locked={!unlocked} />
                          </div>
                          <span
                            className="absolute top-1.5 left-1.5 min-w-6 h-6 px-1.5 rounded-full border-2 border-[#2B1810] flex items-center justify-center font-display text-xs font-bold text-white"
                            style={{ backgroundColor: unlocked ? lv.theme.accentHex : '#6B7280' }}
                          >
                            {lv.id}
                          </span>
                          {lv.unlockTool && (
                            <span
                              className={`absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-[#FFF9EE] border-2 border-[#2B1810] flex items-center justify-center ${unlocked ? '' : 'opacity-60'}`}
                              title="Clearing this stage unlocks a new tool"
                            >
                              <ToolIcon id={lv.unlockTool} className="w-5 h-5" />
                            </span>
                          )}
                          {!unlocked && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="w-9 h-9 rounded-full bg-[#FFF9EE] border-2 border-[#2B1810] flex items-center justify-center">
                                <Lock className="w-4.5 h-4.5 text-[#6B4F3F]" />
                              </span>
                            </div>
                          )}
                          {isNext && (
                            <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-[#FF4D6D] border-2 border-[#2B1810] px-2 py-0.5 font-display text-[10px] font-bold text-white animate-pulse-soft">
                              <Play className="w-3 h-3 fill-current" />
                              PLAY
                            </span>
                          )}
                        </div>
                        <div className="px-2.5 pt-1.5 pb-2 flex flex-col gap-0.5 min-h-[72px]">
                          <div className="font-display text-[13px] sm:text-sm font-bold leading-tight line-clamp-1">{lv.name}</div>
                          <div className="text-[10px] sm:text-[11px] font-bold text-[#7C5E4C] leading-tight line-clamp-1">{lv.subtitle}</div>
                          <div className="mt-auto pt-1 flex items-center justify-between">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <StarIcon key={s} filled={stars >= s} className="w-4 h-4" />
                              ))}
                            </div>
                            <span className="text-[10px] font-extrabold text-[#7C5E4C]">{lv.waves.length} waves</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* ENDLESS FRENZY — unlocked by clearing the final stage */}
          <section>
            <div className="flex items-center gap-2.5 mb-2">
              <span
                className="w-8 h-8 rounded-xl border-2 border-[#2B1810] flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: save.endlessUnlocked ? '#F59E0B' : '#9CA3AF' }}
              >
                <InfinityIcon className="w-5 h-5 stroke-[3]" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-display text-base sm:text-lg font-bold leading-tight truncate">Endless Frenzy</div>
                <div className="text-[11px] font-bold text-[#7C5E4C] truncate">
                  Bonus mode • an infinite swarm with rotating bosses
                </div>
              </div>
            </div>
            <button
              data-tut="endless"
              disabled={!save.endlessUnlocked}
              onClick={() => onSelect(ENDLESS_LEVEL_ID)}
              className={`group w-full flex items-center gap-3 text-left rounded-2xl border-[2.5px] border-[#2B1810] p-3 transition-transform ${
                save.endlessUnlocked
                  ? 'bg-gradient-to-r from-[#FDE68A] to-[#FDBA74] shadow-[0_4px_0_#2B1810] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#2B1810] cursor-pointer'
                  : 'bg-[#E5E7EB] shadow-[0_3px_0_#2B1810] cursor-not-allowed'
              }`}
            >
              <span className="w-12 h-12 shrink-0 rounded-full bg-[#FFF9EE] border-2 border-[#2B1810] flex items-center justify-center">
                {save.endlessUnlocked ? (
                  <InfinityIcon className="w-7 h-7 stroke-[3] text-[#B45309]" />
                ) : (
                  <Lock className="w-5 h-5 text-[#6B4F3F]" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-display text-sm sm:text-base font-bold leading-tight">
                  {save.endlessUnlocked ? 'Survive the Mega Swarm!' : `Beat stage ${LEVELS.length} to unlock`}
                </div>
                <div className="text-[11px] font-bold text-[#6B4F3F] leading-tight">
                  {save.endlessUnlocked
                    ? save.endlessBestWave > 0
                      ? `Best: wave ${save.endlessBestWave}`
                      : 'No run yet — how many waves can you last?'
                    : 'Defeat the final boss to open Endless Frenzy'}
                </div>
              </div>
              {save.endlessUnlocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FF4D6D] border-2 border-[#2B1810] px-2.5 py-0.5 font-display text-[11px] font-bold text-white shrink-0">
                  <Play className="w-3 h-3 fill-current" />
                  PLAY
                </span>
              )}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
