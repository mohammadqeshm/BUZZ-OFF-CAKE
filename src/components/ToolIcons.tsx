import React from 'react';
import { EmpireUpgradeId, ToolId, TreatMood } from '../game/types';
import { GearIcon, GearId } from './GearIcons';

const INK = '#2B1810';

export const CoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="16" cy="16" r="13" fill="#FACC15" stroke={INK} strokeWidth="2.8" />
    <circle cx="16" cy="16" r="8.5" fill="#F59E0B" opacity="0.45" />
    <path d="M16 9.5v13M12.5 12.5c0-1.5 7-1.5 7 0s-7 2.2-7 4.2 7 2 7 0" stroke="#FFFBEB" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="11" cy="10" r="2" fill="#FFFBEB" opacity="0.85" />
  </svg>
);

export const CashIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 36 28" className={className} fill="none">
    <rect x="2.5" y="4" width="31" height="20" rx="4.5" fill="#22C55E" stroke={INK} strokeWidth="2.8" />
    <rect x="6" y="7.5" width="24" height="13" rx="2.5" stroke="#BBF7D0" strokeWidth="1.6" />
    <circle cx="18" cy="14" r="4.8" fill="#86EFAC" stroke={INK} strokeWidth="2" />
    <path d="M18 11v6" stroke={INK} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const StarIcon: React.FC<{ filled: boolean; className?: string }> = ({ filled, className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="none">
    <path
      d="M18 3.2l4.4 8.9 9.8 1.4-7.1 6.9 1.7 9.8L18 25.6l-8.8 4.6 1.7-9.8-7.1-6.9 9.8-1.4L18 3.2z"
      fill={filled ? '#FACC15' : '#E5DDD0'}
      stroke={INK}
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    {filled && <circle cx="14.5" cy="13.5" r="2.2" fill="#FFFBEB" />}
  </svg>
);

export const MoodFaceIcon: React.FC<{ mood: TreatMood; className?: string }> = ({ mood, className = 'w-6 h-6' }) => {
  const bg =
    mood === 'ko'
      ? '#CBD5E1'
      : mood === 'crying' || mood === 'panic' || mood === 'ouch'
      ? '#FDA4AF'
      : mood === 'worried' || mood === 'nervous'
      ? '#FDE68A'
      : '#FFCCD5';
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <rect x="3" y="6" width="26" height="22" rx="8" fill={bg} stroke={INK} strokeWidth="2.6" />
      <circle cx="16" cy="5.5" r="3.2" fill="#FF2E55" stroke={INK} strokeWidth="2" />
      {mood === 'ko' ? (
        <path d="M9 14l4 4m0-4l-4 4M19 14l4 4m0-4l-4 4M12 23h8" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
      ) : mood === 'cheer' ? (
        <>
          <path d="M8.5 16.5c1-2 3.5-2 4.5 0M19 16.5c1-2 3.5-2 4.5 0" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M11.5 20.5a4.5 4.5 0 009 0z" fill="#FF4D6D" stroke={INK} strokeWidth="2" />
        </>
      ) : mood === 'panic' || mood === 'crying' || mood === 'ouch' ? (
        <>
          {mood === 'crying' && (
            <>
              <rect x="9" y="17" width="3" height="8" rx="1.5" fill="#38BDF8" />
              <rect x="20" y="17" width="3" height="8" rx="1.5" fill="#38BDF8" />
            </>
          )}
          <circle cx="11" cy="15.5" r="2.8" fill="#FFF" stroke={INK} strokeWidth="2" />
          <circle cx="21" cy="15.5" r="2.8" fill="#FFF" stroke={INK} strokeWidth="2" />
          <circle cx="11" cy="15.5" r="1.1" fill={INK} />
          <circle cx="21" cy="15.5" r="1.1" fill={INK} />
          <ellipse cx="16" cy="22.5" rx="3.2" ry="3" fill="#9D174D" stroke={INK} strokeWidth="2" />
        </>
      ) : mood === 'worried' || mood === 'nervous' ? (
        <>
          <circle cx="11" cy="15.5" r="2.2" fill={INK} />
          <circle cx="21" cy="15.5" r="2.2" fill={INK} />
          <path d="M12 22.5c1.5-2 6.5-2 8 0" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="11" cy="15.5" r="2.2" fill={INK} />
          <circle cx="21" cy="15.5" r="2.2" fill={INK} />
          <path d="M12 20.5c1.5 2.5 6.5 2.5 8 0" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

export const ToolIcon: React.FC<{ id: ToolId; className?: string }> = ({ id, className = 'w-8 h-8' }) => {
  switch (id) {
    case 'swatter':
    case 'golden': {
      const fill = id === 'golden' ? '#FACC15' : '#FF4D6D';
      const grid = id === 'golden' ? '#B45309' : '#9F1239';
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <g transform="rotate(-32 20 20)">
            <rect x="11" y="4" width="18" height="17" rx="4" fill={fill} stroke={INK} strokeWidth="2.6" />
            <path d="M16 7v11M20 7v11M24 7v11M13 11h14M13 15h14" stroke={grid} strokeWidth="1.6" />
            <rect x="18" y="21" width="4" height="15" rx="2" fill={id === 'golden' ? '#D97706' : '#2B1810'} stroke={INK} strokeWidth="1.8" />
          </g>
          {id === 'golden' && <path d="M32 7l1.3 2.7L36 11l-2.7 1.3L32 15l-1.3-2.7L28 11l2.7-1.3z" fill="#FFFBEB" stroke={INK} strokeWidth="1.2" />}
        </svg>
      );
    }
    case 'spray':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="9" y="14" width="15" height="21" rx="3.5" fill="#2EC4B6" stroke={INK} strokeWidth="2.6" />
          <path d="M11 14c0-3 11-3 11 0" fill="#E2E8F0" stroke={INK} strokeWidth="2.4" />
          <rect x="14" y="7" width="5" height="5" rx="1.5" fill="#FF4D6D" stroke={INK} strokeWidth="2.2" />
          <path d="M13 22l7 7m0-7l-7 7" stroke="#FFF9EE" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M23 9.5l10-3M24 11l11 1M23 12.5l9 4" stroke="#5EEAD4" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'racket':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <g transform="rotate(-30 20 20)">
            <ellipse cx="20" cy="14" rx="10" ry="10.5" fill="#E0F2FE" stroke="#FACC15" strokeWidth="4" />
            <ellipse cx="20" cy="14" rx="11.5" ry="12" stroke={INK} strokeWidth="2.2" />
            <path d="M21 7l-5 7h4l-1 6 6-8h-4z" fill="#38BDF8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            <rect x="17.8" y="25" width="4.4" height="12" rx="2" fill="#1E293B" stroke={INK} strokeWidth="2" />
          </g>
        </svg>
      );
    case 'chancla':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <g transform="rotate(-24 20 20)">
            <path d="M12 12c0-5 4-8 8-8s8 3 8 8l-1.5 17c-.5 4-3.2 6.5-6.5 6.5S14 33 13.5 29L12 12z" fill="#FF8500" stroke={INK} strokeWidth="2.6" />
            <path d="M14.5 13c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6l-1.2 14.5c-.3 2.5-2 4.2-4.3 4.2s-4-1.7-4.3-4.2L14.5 13z" fill="#FFF7ED" />
            <path d="M13 21c2-6 5-9 7-10 2 1 5 4 7 10" stroke="#0284C7" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'glue':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="5" y="10" width="30" height="22" rx="4" fill="#FFFBEB" stroke={INK} strokeWidth="2.6" />
          <rect x="8.5" y="13.5" width="23" height="15" rx="2.5" fill="#FBBF24" />
          <circle cx="15" cy="20" r="3" fill="#FDE047" />
          <circle cx="24" cy="23" r="2.4" fill="#FDE047" />
          <circle cx="25" cy="17" r="1.6" fill="#FFFBEB" />
        </svg>
      );
    case 'fan':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <path d="M12 34h16l-2-5H14l-2 5z" fill="#0284C7" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M20 26v4" stroke={INK} strokeWidth="3.2" />
          <circle cx="20" cy="16" r="11" fill="#E0F2FE" stroke={INK} strokeWidth="2.6" />
          <path d="M20 16c-4-4-2-8 1-8s2 5-1 8zm0 0c4-4 8-2 8 1s-5 2-8-1zm0 0c4 4 2 8-1 8s-2-5 1-8zm0 0c-4 4-8 2-8-1s5-2 8 1z" fill="#38BDF8" stroke={INK} strokeWidth="1.6" />
          <circle cx="20" cy="16" r="2.6" fill="#FACC15" stroke={INK} strokeWidth="1.8" />
        </svg>
      );
    case 'zapper':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <rect x="10" y="9" width="20" height="23" rx="3" fill="#312E81" stroke={INK} strokeWidth="2.6" />
          <rect x="15" y="13" width="10" height="15" rx="4" fill="#A78BFA" />
          <rect x="18" y="14" width="4" height="13" rx="2" fill="#E0E7FF" />
          <path d="M13 10v21M20 10v21M27 10v21" stroke={INK} strokeWidth="1.6" opacity="0.65" />
          <path d="M8 9h24l-3-4H11L8 9zM9 32h22v3H9z" fill="#1E1B4B" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'coil':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <circle cx="20" cy="22" r="13" fill="#D8F3DC" stroke={INK} strokeWidth="2.5" />
          <path
            d="M20 22c0-2 3-2 3 0 0 3.5-6 3.5-6 0 0-5.5 10-5.5 10 0 0 7-13 7-13 0 0-8.5 15-9 16-1"
            stroke="#2D6A4F"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="30" cy="21" r="2.8" fill="#FB923C" stroke={INK} strokeWidth="1.6" />
          <path d="M29 14c-2-3 2-5 0-8" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'decoy':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <path d="M12 23h16l-2.5 11h-11L12 23z" fill="#F59E0B" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M9 22c0-5 5-8 11-8s11 3 11 8H9z" fill="#F472B6" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M20 14V5l9 3-9 3" fill="#EF4444" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="16" cy="19.5" r="1.5" fill={INK} />
          <circle cx="24" cy="19.5" r="1.5" fill={INK} />
        </svg>
      );
    case 'vacuum':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <path d="M10 10h20l-4 8H14l-4-8z" fill="#1F2937" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="12" y="18" width="16" height="10" fill="#BAE6FD" stroke={INK} strokeWidth="2.4" />
          <path d="M9 28h22l1.5 6h-25L9 28z" fill="#EF476F" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M14 6c2 2 10 2 12 0" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'dome':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none">
          <circle cx="20" cy="9" r="3" fill="#E0F2FE" stroke={INK} strokeWidth="2.2" />
          <path d="M6 29c0-10 6-17 14-17s14 7 14 17H6z" fill="#67E8F9" fillOpacity="0.65" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M12 24c1-5 4-8 7-9" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="4" y="29" width="32" height="4.5" rx="2.2" fill="#FFF9EE" stroke={INK} strokeWidth="2.4" />
        </svg>
      );
    default:
      // Stages 11-30 unlock brand-new weapons & traps, drawn as themed sticker badges
      return <GearIcon id={id as GearId} className={className} />;
  }
};

export const EmpireIcon: React.FC<{ id: EmpireUpgradeId; className?: string }> = ({ id, className = 'w-8 h-8' }) => {
  switch (id) {
    case 'richStart':
      return <CoinIcon className={className} />;
    case 'interest':
      return <CashIcon className={className} />;
    case 'bounty':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <circle cx="18" cy="18" r="13" fill="#FEF3C7" stroke={INK} strokeWidth="2.6" />
          <circle cx="18" cy="18" r="7.5" fill="#F59E0B" stroke={INK} strokeWidth="2.2" />
          <circle cx="18" cy="18" r="2.6" fill="#FF4D6D" />
        </svg>
      );
    case 'frosting':
      return <MoodFaceIcon mood="cheer" className={className} />;
    case 'sugarRush':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none">
          <path d="M20 3L7 20h10l-2 13 14-18H19l1-12z" fill="#A855F7" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className={`relative inline-flex flex-col items-center select-none ${compact ? 'scale-90' : ''}`}>
    {/* Cute peeking cake mascot badge */}
    <div className="mb-[-12px] sm:mb-[-16px] z-10 flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FF4D6D] border-[3px] border-[#2B1810] shadow-[0_3px_0_#2B1810] -rotate-2">
      <MoodFaceIcon mood="nervous" className="w-5 h-5" />
      <span className="font-display text-xs sm:text-sm font-bold tracking-widest text-[#FFF9EE] uppercase">
        Cake Guard
      </span>
    </div>
    {/* Main chunky sticker wordmark */}
    <div className="relative flex items-center">
      <h1
        className="font-display text-[clamp(40px,15vw,64px)] sm:text-7xl md:text-8xl short:!text-5xl font-bold tracking-tight text-[#FFF9EE] leading-none -rotate-2 whitespace-nowrap"
        style={{
          WebkitTextStroke: '9px #2B1810',
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(0 7px 0 #2B1810) drop-shadow(0 14px 22px rgba(43,24,16,0.3))',
        }}
      >
        <span className="text-[#FFD166]">BUZZ</span>{' '}
        <span className="text-[#FFF9EE]">OFF!</span>
      </h1>
      <div className="absolute -right-6 -top-5 sm:-right-11 sm:-top-6 rotate-12 pointer-events-none">
        <ToolIcon id="swatter" className="w-11 h-11 sm:w-16 sm:h-16 drop-shadow-[0_4px_0_rgba(43,24,16,0.35)]" />
      </div>
    </div>
  </div>
);
