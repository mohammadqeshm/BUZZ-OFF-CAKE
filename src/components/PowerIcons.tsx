import React from 'react';
import {
  Biohazard,
  Bomb,
  CloudLightning,
  Coins,
  Crosshair,
  Crown,
  Droplets,
  Flame,
  HeartPulse,
  Hourglass,
  Megaphone,
  Orbit,
  PiggyBank,
  Rocket,
  Shrink,
  Snowflake,
  Sparkles,
  Sprout,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { POWERS } from '../game/powers';
import { PowerId } from '../game/types';

const ICONS: Record<PowerId, LucideIcon> = {
  freeze: Snowflake,
  piggy: PiggyBank,
  bomb: Bomb,
  timewarp: Hourglass,
  sprinkler: Sprout,
  laser: Crosshair,
  vortex: Orbit,
  slick: Droplets,
  flame: Flame,
  melt: Zap,
  goldrush: Coins,
  storm: CloudLightning,
  shrink: Shrink,
  sniper: Crosshair,
  rush: Rocket,
  toxic: Biohazard,
  horn: Megaphone,
  overdrive: Sparkles,
  revive: HeartPulse,
  decree: Crown,
};

/** Sticker-style round badge with a themed glyph for each power. */
export const PowerIcon: React.FC<{ id: PowerId; className?: string }> = ({ id, className = 'w-8 h-8' }) => {
  const def = POWERS[id];
  const Glyph = ICONS[id];
  return (
    <span
      className={`${className} inline-flex items-center justify-center rounded-full border-2 border-[#2B1810] shrink-0`}
      style={{ background: `radial-gradient(circle at 30% 28%, ${def.accent}, ${def.color} 85%)` }}
    >
      <Glyph className="w-[58%] h-[58%] text-[#2B1810]" strokeWidth={2.6} />
    </span>
  );
};
