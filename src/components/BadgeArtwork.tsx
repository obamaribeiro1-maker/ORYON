import React from 'react';
import {
  Footprints,
  Compass,
  Globe,
  BookOpen,
  Flame,
  GraduationCap,
  RefreshCcw,
  Headphones,
  Trophy,
} from 'lucide-react';
import type { BadgeItem, TrophyTier } from '../types/oryon';
import { AVATAR_CATALOG, FRAME_CATALOG } from '../data/progression';

const BADGE_ICONS: Record<BadgeItem['iconKey'], React.FC<{ className?: string }>> = {
  footprints: Footprints,
  compass: Compass,
  globe: Globe,
  book: BookOpen,
  flame: Flame,
  graduation: GraduationCap,
  refresh: RefreshCcw,
  headphones: Headphones,
};

export const BadgeIllustration: React.FC<{
  badge: BadgeItem;
  size?: 'sm' | 'md';
}> = ({ badge, size = 'md' }) => {
  const Icon = BADGE_ICONS[badge.iconKey] || BookOpen;
  const dim = size === 'sm' ? 'h-12 w-12' : 'h-16 w-16';
  const iconDim = size === 'sm' ? 'h-5 w-5' : 'h-7 w-7';

  return (
    <div
      className={`relative flex ${dim} shrink-0 items-center justify-center rounded-2xl transition-all duration-300 ${
        badge.unlocked ? '' : 'grayscale opacity-50'
      }`}
      style={{
        background: badge.unlocked
          ? `linear-gradient(145deg, ${badge.accent}, color-mix(in srgb, ${badge.accent} 58%, #111426))`
          : 'var(--oryon-surface-elevated)',
        boxShadow: badge.unlocked
          ? `0 6px 18px -4px color-mix(in srgb, ${badge.accent} 55%, transparent)`
          : undefined,
      }}
    >
      <svg
        viewBox="0 0 64 64"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        aria-hidden="true"
      >
        <circle cx="32" cy="32" r="26" fill="none" stroke="white" strokeWidth="1.5" strokeDasharray="4 4" />
      </svg>
      <Icon className={`${iconDim} text-white drop-shadow-xs`} />
    </div>
  );
};

const TROPHY_STYLES: Record<TrophyTier, { primary: string; secondary: string; glow: string }> = {
  Bronze: { primary: '#CD7F32', secondary: '#8C4A19', glow: 'rgba(205, 127, 50, 0.4)' },
  Prata: { primary: '#CBD5E1', secondary: '#64748B', glow: 'rgba(148, 163, 184, 0.4)' },
  Ouro: { primary: '#FACC15', secondary: '#B45309', glow: 'rgba(234, 179, 8, 0.45)' },
  Diamante: { primary: '#38BDF8', secondary: '#1D4ED8', glow: 'rgba(56, 189, 248, 0.5)' },
};

export const TrophyIllustration: React.FC<{
  tier: TrophyTier;
  unlocked: boolean;
}> = ({ tier, unlocked }) => {
  const s = TROPHY_STYLES[tier];
  return (
    <div
      className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border transition-all ${
        unlocked ? '' : 'grayscale opacity-45'
      }`}
      style={{
        background: unlocked
          ? `linear-gradient(155deg, ${s.primary}, ${s.secondary})`
          : 'var(--oryon-surface-elevated)',
        borderColor: unlocked ? s.primary : 'var(--oryon-border)',
        boxShadow: unlocked ? `0 8px 20px -6px ${s.glow}` : undefined,
      }}
    >
      <Trophy className="h-7 w-7 text-white drop-shadow-xs" />
    </div>
  );
};

export const UserAvatar: React.FC<{
  name: string;
  avatarId?: string;
  frameId?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ name, avatarId = 'orbit', frameId = 'none', size = 'md', className = '' }) => {
  const av = AVATAR_CATALOG.find((a) => a.id === avatarId) || AVATAR_CATALOG[0];
  const fr = FRAME_CATALOG.find((f) => f.id === frameId) || FRAME_CATALOG[0];
  const dims =
    size === 'sm'
      ? 'h-9 w-9 text-sm border-2'
      : size === 'lg'
      ? 'h-16 w-16 text-2xl border-[3px]'
      : 'h-11 w-11 text-lg border-2';

  const displayChar = av.id === 'orbit' ? (name || 'E').charAt(0).toUpperCase() : av.symbol;

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white select-none ${dims} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${av.bg}, color-mix(in srgb, ${av.bg} 62%, #111426))`,
        borderColor: fr.border,
        boxShadow: fr.glow ? `0 0 14px ${fr.glow}` : undefined,
      }}
      title={name}
    >
      {displayChar}
    </div>
  );
};
