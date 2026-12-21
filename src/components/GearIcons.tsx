import React from 'react';
import {
  Biohazard,
  Bomb,
  CircleDot,
  CloudLightning,
  Crosshair,
  Crown,
  Droplets,
  Flame,
  FlameKindling,
  Hammer,
  Hourglass,
  Megaphone,
  Orbit,
  Radar,
  Shrink,
  Skull,
  Snowflake,
  Sparkles,
  Target,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { NEW_TRAPS, NEW_WEAPONS } from '../game/gear';
import { NewTrapId, NewWeaponId } from '../game/types';

export type GearId = NewWeaponId | NewTrapId;

const ICONS: Record<GearId, LucideIcon> = {
  // weapons (stages 11, 13 ... 29)
  frostgun: Snowflake,
  bomb: Bomb,
  laser: Crosshair,
  shrink: Shrink,
  sniper: Target,
  storm: CloudLightning,
  horn: Megaphone,
  timewarp: Hourglass,
  rollpin: Hammer,
  scepter: Crown,
  // traps (stages 12, 14 ... 30)
  poisoncake: Skull,
  tesla: Zap,
  syrup: Droplets,
  flame: Flame,
  toxic: Biohazard,
  vortex: Orbit,
  mine: CircleDot,
  fountain: Sparkles,
  turret: Radar,
  phoenix: FlameKindling,
};

/** Sticker-style round badge with a themed glyph for each of the 20 new weapons & traps. */
export const GearIcon: React.FC<{ id: GearId; className?: string }> = ({ id, className = 'w-8 h-8' }) => {
  const def = id in NEW_WEAPONS ? NEW_WEAPONS[id as NewWeaponId] : NEW_TRAPS[id as NewTrapId];
  const Glyph = ICONS[id];
  const isTrap = id in NEW_TRAPS;
  return (
    <span
      className={`${className} relative inline-flex items-center justify-center border-2 border-[#2B1810] shrink-0 ${
        isTrap ? 'rounded-xl' : 'rounded-full'
      }`}
      style={{ background: `radial-gradient(circle at 30% 28%, ${def.accent}, ${def.color} 85%)` }}
    >
      <Glyph className="w-[58%] h-[58%] text-[#2B1810]" strokeWidth={2.6} />
    </span>
  );
};
