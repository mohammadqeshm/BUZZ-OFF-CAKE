import React from 'react';
import { NewTrapId, NewWeaponId } from '../game/types';

export type GearId = NewWeaponId | NewTrapId;

const INK = '#2B1810';

/**
 * Hand-drawn sticker icons for the 20 gear items unlocked in stages 11-30.
 * They share the exact look of the original tool icons (40x40 grid, thick dark outline, flat fills).
 */
export const GearIcon: React.FC<{ id: GearId; className?: string }> = ({ id, className = 'w-8 h-8' }) => {
  const svg = (children: React.ReactNode) => (
    <svg viewBox="0 0 40 40" className={className} fill="none">
      {children}
    </svg>
  );

  switch (id) {
    // ---------------------------------------------------------------- WEAPONS
    case 'frostgun':
      return svg(
        <>
          <path d="M9 23h8l-1 11a2 2 0 01-2 2h-3a2 2 0 01-2-2L9 23z" fill="#0369A1" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="4" y="12" width="24" height="12" rx="5" fill="#38BDF8" stroke={INK} strokeWidth="2.6" />
          <rect x="7" y="14.5" width="12" height="3" rx="1.5" fill="#E0F2FE" />
          <path d="M28 14l5-4 3 5-3 2 4 3-4 4-5-3z" fill="#E0F2FE" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M21 18.5v4M19 20.5h4M19.6 19.1l2.8 2.8M22.4 19.1l-2.8 2.8" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="35" cy="26" r="1.6" fill="#BAE6FD" stroke={INK} strokeWidth="1.2" />
          <circle cx="31" cy="30" r="1.2" fill="#BAE6FD" stroke={INK} strokeWidth="1" />
        </>
      );
    case 'bomb':
      return svg(
        <>
          <circle cx="19" cy="23" r="12.5" fill="#EF4444" stroke={INK} strokeWidth="2.7" />
          <path d="M10.5 20c1-4 4-6.5 7.5-6.8" stroke="#FEE2E2" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="13" cy="26" r="1.6" fill="#B91C1C" />
          <circle cx="24" cy="29" r="1.6" fill="#B91C1C" />
          <rect x="14.5" y="7" width="9" height="6" rx="2" fill="#64748B" stroke={INK} strokeWidth="2.3" />
          <path d="M20 7c0-4 5-3 7-6" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M31 2.5l1.2 2.6 2.8.6-2.2 1.9.4 2.8-2.4-1.5-2.5 1.3.7-2.8-2-2 2.8-.3z" fill="#FDE047" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
        </>
      );
    case 'laser':
      return svg(
        <>
          <rect x="16" y="11" width="8" height="21" fill="#F9A8D4" opacity="0.55" />
          <rect x="18" y="11" width="4" height="21" fill="#FFFFFF" />
          <rect x="8" y="3" width="24" height="9" rx="3.5" fill="#EC4899" stroke={INK} strokeWidth="2.6" />
          <circle cx="13" cy="7.5" r="1.6" fill="#FCE7F3" />
          <circle cx="27" cy="7.5" r="1.6" fill="#FCE7F3" />
          <rect x="16.5" y="5" width="7" height="5" rx="2.5" fill="#831843" />
          <ellipse cx="20" cy="33" rx="12" ry="4" fill="#FBCFE8" stroke={INK} strokeWidth="2.3" />
          <ellipse cx="20" cy="33" rx="5" ry="1.8" fill="#EC4899" />
          <path d="M6 28l3 2M34 28l-3 2M3 36h4M33 36h4" stroke="#EC4899" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'shrink':
      return svg(
        <>
          <path d="M5 21h6l-.8 11a2 2 0 01-2 1.8H7a2 2 0 01-2-1.8L5 21z" fill="#0E7490" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <rect x="3" y="11" width="17" height="11" rx="5" fill="#22D3EE" stroke={INK} strokeWidth="2.6" />
          <circle cx="9" cy="16.5" r="2.4" fill="#ECFEFF" stroke={INK} strokeWidth="1.5" />
          <path d="M20 13.5l12-3v13l-12-3z" fill="#A5F3FC" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32.5 12.5l3.5 1.5M32.5 22l3.5-1.5" stroke="#06B6D4" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="36" cy="17.2" r="2.1" fill="#4ADE80" stroke={INK} strokeWidth="1.5" />
          <path d="M22 30l4-4M22 30h4M22 30v-4M36 30l-4-4M36 30h-4M36 30v-4" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'sniper':
      return svg(
        <>
          <path d="M2 21l7-3 3 1v9l-6 1-4-1z" fill="#92400E" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <rect x="11" y="17" width="19" height="7" rx="2.5" fill="#64748B" stroke={INK} strokeWidth="2.5" />
          <rect x="28" y="19" width="9" height="3.6" rx="1.4" fill="#334155" stroke={INK} strokeWidth="2" />
          <path d="M17 24l-1 6h4l1-6z" fill="#475569" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <rect x="12" y="10" width="15" height="6" rx="3" fill="#1E293B" stroke={INK} strokeWidth="2.3" />
          <rect x="24.5" y="9" width="4.5" height="8" rx="1.6" fill="#38BDF8" stroke={INK} strokeWidth="1.8" />
          <path d="M15 17v3M23 17v3" stroke={INK} strokeWidth="2.2" />
          <circle cx="33" cy="9" r="5" fill="none" stroke="#EF4444" strokeWidth="2.2" />
          <path d="M33 2.5v4M33 11.5v4M26.5 9h4M35.5 9h4" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'storm':
      return svg(
        <>
          <path d="M11 35L24 16" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <path d="M11 35L24 16" stroke="#6366F1" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M26 6l2.4 5 5.4.8-3.9 3.8.9 5.4L26 18.4 21.2 21l.9-5.4-3.9-3.8 5.4-.8z" fill="#FDE047" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M8 4c-3 0-5 2.3-5 4.8 0 2.6 2 4.3 4.3 4.3h7.2c2.4 0 4.2-1.7 4.2-3.8 0-2-1.6-3.6-3.6-3.7C14.3 3.6 11.6 2 8 4z" fill="#C7D2FE" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M9.5 13l-2 5h3l-2 5 5-7h-3.2l1.7-3z" fill="#FACC15" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M33 25l-2 3 3.6.4M35 6l1.8-1.6" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'horn':
      return svg(
        <>
          <path d="M4 20l23-11c5 6 5 17 0 23L4 22.5z" fill="#FB7185" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M12 16.5l5 11M19 12.5l4.5 17" stroke="#FFE4E6" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="27.5" cy="20.5" rx="5" ry="11.5" fill="#FDA4AF" stroke={INK} strokeWidth="2.6" />
          <ellipse cx="28.2" cy="20.5" rx="2.6" ry="8" fill="#9F1239" />
          <circle cx="4" cy="21.2" r="2.6" fill="#FDE047" stroke={INK} strokeWidth="2" />
          <path d="M33.5 9l2-3M36 15l3-1M35.5 27l3 1.5" stroke="#FACC15" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="36" cy="22" r="1.6" fill="#38BDF8" />
          <circle cx="33" cy="4" r="1.5" fill="#4ADE80" />
          <rect x="35" y="31" width="3.2" height="3.2" rx="0.6" fill="#A78BFA" transform="rotate(20 36 32)" />
        </>
      );
    case 'timewarp':
      return svg(
        <>
          <circle cx="9" cy="8.5" r="4.6" fill="#C4B5FD" stroke={INK} strokeWidth="2.3" />
          <circle cx="31" cy="8.5" r="4.6" fill="#C4B5FD" stroke={INK} strokeWidth="2.3" />
          <path d="M9 36l3-4M31 36l-3-4" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="20" cy="21" r="14" fill="#A78BFA" stroke={INK} strokeWidth="2.8" />
          <circle cx="20" cy="21" r="10.2" fill="#F5F3FF" stroke={INK} strokeWidth="2" />
          <path d="M20 13.5V21l5 3" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="21" r="1.7" fill="#7C3AED" />
          <path d="M20 12.2v1.4M20 28.4v1.4M11.2 21h1.4M27.4 21h1.4" stroke="#7C3AED" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M17 6.5l3-2.5 3 2.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'rollpin':
      return svg(
        <g transform="rotate(-20 20 20)">
          <rect x="2" y="17.5" width="7" height="6" rx="3" fill="#B45309" stroke={INK} strokeWidth="2.2" />
          <rect x="31" y="17.5" width="7" height="6" rx="3" fill="#B45309" stroke={INK} strokeWidth="2.2" />
          <rect x="7.5" y="11" width="25" height="19" rx="7" fill="#FBBF24" stroke={INK} strokeWidth="2.7" />
          <path d="M12 16.5h16M12 20.5h16M12 24.5h16" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <path d="M11 14.5c3-1.8 10-2 13-1.2" stroke="#FEF3C7" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="29" cy="35" r="1.3" fill="#FFF9EE" />
          <circle cx="23" cy="37" r="1" fill="#FFF9EE" />
          <circle cx="14" cy="36" r="1.5" fill="#FFF9EE" />
        </g>
      );
    case 'scepter':
      return svg(
        <>
          <path d="M20 17v19" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <path d="M20 17v19" stroke="#FACC15" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M16.5 27h7M17 31h6" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 12l3-6 4 4 4-7 4 7 4-4 3 6c-1 6-6 9-11 9s-10-3-11-9z" fill="#FACC15" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="20" cy="14" r="6.3" fill="#C026D3" stroke={INK} strokeWidth="2.4" />
          <circle cx="17.8" cy="11.8" r="1.9" fill="#FAE8FF" />
          <circle cx="12" cy="4" r="1.8" fill="#FDE047" stroke={INK} strokeWidth="1.3" />
          <circle cx="28" cy="4" r="1.8" fill="#FDE047" stroke={INK} strokeWidth="1.3" />
          <path d="M33 14l1.1 2.4 2.4 1.1-2.4 1.1L33 21l-1.1-2.4-2.4-1.1 2.4-1.1z" fill="#FAE8FF" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        </>
      );

    // ------------------------------------------------------------------ TRAPS
    case 'poisoncake':
      return svg(
        <>
          <ellipse cx="20" cy="33" rx="16" ry="4.5" fill="#E2E8F0" stroke={INK} strokeWidth="2.3" />
          <path d="M6 20h28v10c0 2.4-6.3 4-14 4S6 32.4 6 30V20z" fill="#A3E635" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M6 20c0-5 6.3-9 14-9s14 4 14 9c0 2.2-6.3 4-14 4S6 22.2 6 20z" fill="#ECFCCB" stroke={INK} strokeWidth="2.6" />
          <path d="M6 20c0 2.5 1.5 4 3 4.4v3.6c0 1.6 3 1.6 3 0v-3c2 .4 3.5.5 4 .5v4c0 1.8 3.3 1.8 3.3 0v-3.8c6-.2 11-1.6 11.7-4.2" fill="#84CC16" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="20" cy="18.5" rx="5.2" ry="4.6" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          <circle cx="18" cy="18" r="1.4" fill={INK} />
          <circle cx="22" cy="18" r="1.4" fill={INK} />
          <path d="M18.3 21.4v1.6M20 21.6v1.8M21.7 21.4v1.6" stroke={INK} strokeWidth="1.2" />
          <circle cx="33" cy="9" r="2.6" fill="#BEF264" stroke={INK} strokeWidth="1.6" />
          <circle cx="29" cy="4.5" r="1.7" fill="#BEF264" stroke={INK} strokeWidth="1.3" />
          <circle cx="7" cy="9" r="1.8" fill="#BEF264" stroke={INK} strokeWidth="1.3" />
        </>
      );
    case 'tesla':
      return svg(
        <>
          <path d="M7 36l3-7h20l3 7z" fill="#0E7490" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M13 29l3-17h8l3 17z" fill="#22D3EE" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M14.5 24h11M15.5 19h9M16.5 14.5h7" stroke="#164E63" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="9" r="6" fill="#CFFAFE" stroke={INK} strokeWidth="2.6" />
          <circle cx="18" cy="7.2" r="1.7" fill="#FFFFFF" />
          <path d="M26.5 5l4-1.5-1.5 4 4 .5-5 3.5M13.5 5l-4-1.5 1.5 4-4 .5 5 3.5" stroke="#FDE047" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'syrup':
      return svg(
        <>
          <path d="M20 1.5c2.6 4 4.2 6.2 4.2 8.6a4.2 4.2 0 01-8.4 0c0-2.4 1.600-4.600 4.200-8.600z" fill="#F59E0B" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M5 28c-2-6 3-10 9-10 2-3 9-4 12-1 6-1 11 3 9 8 3 3 1 9-5 9H12c-6 0-9-2-7-6z" fill="#B45309" stroke={INK} strokeWidth="2.7" strokeLinejoin="round" />
          <path d="M9 27c.5-3 3-5 6-5.200M23 21.500c2-.5 4 0 5.500 1.500" stroke="#FCD34D" strokeWidth="2.600" strokeLinecap="round" />
          <circle cx="12" cy="31" r="2" fill="#F59E0B" />
          <circle cx="27" cy="30.500" r="2.500" fill="#F59E0B" />
          <circle cx="20" cy="28" r="1.500" fill="#FDE68A" />
        </>
      );
    case 'flame':
      return svg(
        <>
          <path d="M20 2c1 6 8 9 8 16 0 6-3.5 9-8 9s-8-3-8-9c0-3 2-5 3-7 .8 2.5 1.800 3.500 3 4 0-5-.5-8 2-13z" fill="#F97316" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M20 12c.5 4 4 6 4 10 0 3-1.800 4.500-4 4.500S16 25 16 22c0-2 1-3 2-4.500.6 1.200 1 1.600 1.500 1.800.2-2.500 0-4.500.5-7.300z" fill="#FDE047" />
          <path d="M20 21c1 1.500 2 2.500 2 4 0 1.300-.9 2-2 2s-2-.7-2-2c0-1.500 1-2.500 2-4z" fill="#FFF7ED" />
          <rect x="11" y="27" width="18" height="6" rx="2" fill="#64748B" stroke={INK} strokeWidth="2.4" />
          <path d="M8 36l3-3h18l3 3z" fill="#334155" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <circle cx="16" cy="30" r="1.100" fill="#F87171" />
          <circle cx="20" cy="30" r="1.100" fill="#F87171" />
          <circle cx="24" cy="30" r="1.100" fill="#F87171" />
        </>
      );
    case 'toxic':
      return svg(
        <>
          <circle cx="9" cy="10" r="5" fill="#D9F99D" stroke={INK} strokeWidth="2.1" />
          <circle cx="16" cy="6.5" r="4.2" fill="#BEF264" stroke={INK} strokeWidth="2.1" />
          <circle cx="30" cy="9" r="5.5" fill="#D9F99D" stroke={INK} strokeWidth="2.1" />
          <circle cx="36" cy="14" r="3" fill="#BEF264" stroke={INK} strokeWidth="1.8" />
          <rect x="17" y="12" width="12" height="4.5" rx="1.8" fill="#64748B" stroke={INK} strokeWidth="2.2" />
          <rect x="10" y="16" width="22" height="19" rx="5" fill="#4D7C0F" stroke={INK} strokeWidth="2.7" />
          <rect x="13" y="19" width="16" height="3" rx="1.5" fill="#A3E635" opacity="0.6" />
          <circle cx="21" cy="27.5" r="5.2" fill="#A3E635" stroke={INK} strokeWidth="2" />
          <circle cx="21" cy="27.5" r="1.4" fill={INK} />
          <path d="M21 26.1c-1.3-2.2-3.5-2.5-3.5-.7M21 26.1c1.3-2.2 3.5-2.5 3.5-.7M19.7 28.6c-1.6 1.6-2.5 2.8-1 3.6M22.3 28.6c1.6 1.6 2.5 2.8 1 3.6" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'vortex':
      return svg(
        <>
          <ellipse cx="20" cy="34" rx="15" ry="3.5" fill="#E9D5FF" stroke={INK} strokeWidth="2.2" />
          <circle cx="20" cy="19" r="15" fill="#C084FC" stroke={INK} strokeWidth="2.7" />
          <path d="M20 19c0-2 3-2 3 0s-3 4-6 3-5-4-4-8 6-7 11-5 8 7 6 12-8 8-14 6" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 19c0-2 3-2 3 0s-3 4-6 3-5-4-4-8 6-7 11-5" stroke="#F472B6" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="20" cy="19" r="1.8" fill="#FDE047" stroke={INK} strokeWidth="1.2" />
          <path d="M33 5l1.1 2.3 2.4.8-2.4.9L33 11.5l-1-2.5-2.5-.9 2.5-.8z" fill="#FDE047" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        </>
      );
    case 'mine':
      return svg(
        <>
          <path d="M20 14V8" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="20" cy="6" r="3.4" fill="#FDE047" stroke={INK} strokeWidth="2.1" />
          <path d="M26 3l2-1.500M31 7l2.500-.5M14 3l-2-1.500M9 7l-2.500-.5" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="20" cy="27" rx="16" ry="8.500" fill="#BE123C" stroke={INK} strokeWidth="2.7" />
          <path d="M20 19v17M20 27.500L7 22M20 27.500L7 33M20 27.500l13-5.500M20 27.500l13 5.500" stroke="#FFF1F2" strokeWidth="3.600" strokeLinecap="round" />
          <ellipse cx="20" cy="27" rx="16" ry="8.500" fill="none" stroke={INK} strokeWidth="2.7" />
          <path d="M16 19.500h8v3.500c0 1.700-1.800 2.800-4 2.800s-4-1.100-4-2.800z" fill="#F43F5E" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="20" cy="19.500" rx="4" ry="1.700" fill="#FDA4AF" stroke={INK} strokeWidth="1.600" />
        </>
      );
    case 'fountain':
      return svg(
        <>
          <path d="M5 28h30l-3 8H8l-3-8z" fill="#10B981" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <ellipse cx="20" cy="28" rx="15" ry="3.6" fill="#6EE7B7" stroke={INK} strokeWidth="2.4" />
          <path d="M18 27.500v-9h4v9z" fill="#A7F3D0" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M10 19h20l-2.500 3.500h-15z" fill="#34D399" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M18.500 18.500V11h3v7.500z" fill="#A7F3D0" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M15 12c0-4 2.200-5.500 5-5.500s5 1.500 5 5.500z" fill="#FFF9EE" stroke={INK} strokeWidth="2.300" strokeLinejoin="round" />
          <circle cx="20" cy="4" r="3" fill="#FF4D6D" stroke={INK} strokeWidth="2" />
          <path d="M14 11c-4 0-6 3-6 8M26 11c4 0 6 3 6 8" stroke="#F9A8D4" strokeWidth="2.800" strokeLinecap="round" />
          <circle cx="8" cy="22" r="1.600" fill="#F9A8D4" />
          <circle cx="32" cy="22" r="1.600" fill="#F9A8D4" />
        </>
      );
    case 'turret':
      return svg(
        <>
          <path d="M7 36l3-6h20l3 6z" fill="#475569" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="16" y="23" width="8" height="8" fill="#64748B" stroke={INK} strokeWidth="2.2" />
          <rect x="8" y="10" width="19" height="14" rx="5" fill="#F43F5E" stroke={INK} strokeWidth="2.7" />
          <rect x="26" y="14" width="10" height="5.5" rx="2" fill="#1E293B" stroke={INK} strokeWidth="2.3" />
          <circle cx="16" cy="17" r="4.6" fill="#FFE4E6" stroke={INK} strokeWidth="2.2" />
          <circle cx="16" cy="17" r="2" fill="#BE123C" />
          <path d="M11.5 13.5c1-1.500 2.500-2 4-2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M37 16.8h2.500" stroke="#F43F5E" strokeWidth="2.600" strokeLinecap="round" />
          <path d="M14 8V5M20 8V4.500M26 8V5" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'phoenix':
      return svg(
        <>
          <path d="M20 1c1.500 5 3 6 3 9s-1.500 4-3 4-3-1-3-4 1.500-4 3-9z" fill="#FDE047" stroke={INK} strokeWidth="2.300" strokeLinejoin="round" />
          <path d="M17.500 11C14 8 9 8 3.500 3.500c0 7 3 12 9 14.500l5-3z" fill="#FB923C" stroke={INK} strokeWidth="2.400" strokeLinejoin="round" />
          <path d="M22.500 11c3.500-3 8.500-3 14-7.500 0 7-3 12-9 14.500l-5-3z" fill="#FB923C" stroke={INK} strokeWidth="2.400" strokeLinejoin="round" />
          <path d="M9 7.500c1.500 3 4 5 7 6.500M31 7.500c-1.500 3-4 5-7 6.500" stroke="#FEF3C7" strokeWidth="1.800" strokeLinecap="round" />
          <path d="M20 13v4" stroke={INK} strokeWidth="2.600" strokeLinecap="round" />
          <rect x="14.500" y="17" width="11" height="14" rx="2.500" fill="#FEF3C7" stroke={INK} strokeWidth="2.600" />
          <path d="M14.500 21h11" stroke="#FDBA74" strokeWidth="1.800" />
          <path d="M18 21v4.500c0 1.200 1.800 1.200 1.800 0V21" fill="#FDE68A" stroke={INK} strokeWidth="1.500" strokeLinejoin="round" />
          <path d="M9 36h22l-2-5H11z" fill="#F59E0B" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
        </>
      );
    default:
      return svg(<circle cx="20" cy="20" r="12" fill="#FDE68A" stroke={INK} strokeWidth="2.6" />);
  }
};
