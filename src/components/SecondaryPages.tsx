import React, { useEffect, useState } from 'react';
import {
  Trophy,
  Target,
  CheckCircle2,
  ShoppingBag,
  Gem,
  Shield,
  Palette,
  Clock,
  Sparkles,
  ArrowUpRight,
  ArrowDownLeft,
  LogIn,
  Check,
  Package,
} from 'lucide-react';
import type {
  BadgeItem,
  CoinTransaction,
  DailyMission,
  PublicLearnerProfile,
  ShopItem,
  TrophyItem,
  UserProfile,
} from '../types/oryon';
import {
  AVATAR_CATALOG,
  EFFECT_CATALOG,
  FRAME_CATALOG,
  LEAGUE_TIERS,
  SHOP_ITEMS,
  getLeagueTier,
  isAvatarOwned,
  isEffectOwned,
  isFrameOwned,
  isShopItemEquipped,
  isShopItemOwned,
} from '../data/progression';
import { getTimeRemainingInWeek } from '../lib/firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { BadgeIllustration, TrophyIllustration, UserAvatar } from './BadgeArtwork';
import { StreakFreezeInspector } from './StreakFreezeOverlay';

interface LeaguesPageProps {
  profile: UserProfile;
  weeklyXp: number;
  sessionsCount: number;
}

export const LeaguesPage: React.FC<LeaguesPageProps> = ({
  profile,
  weeklyXp,
  sessionsCount,
}) => {
  const { user, signingIn, signInWithGoogle, fetchLeagueParticipants } = useFirebase();
  const [participants, setParticipants] = useState<PublicLearnerProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState(() => getTimeRemainingInWeek());

  const tier = getLeagueTier(weeklyXp);
  const currentTierIdx = LEAGUE_TIERS.findIndex((t) => t.name === tier.name);
  const nextTier = LEAGUE_TIERS[currentTierIdx + 1];
  const progressToNext = nextTier
    ? Math.min(100, Math.round(((weeklyXp - tier.minXp) / (nextTier.minXp - tier.minXp)) * 100))
    : 100;

  useEffect(() => {
    const id = window.setInterval(() => setRemaining(getTimeRemainingInWeek()), 60000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!user) {
      setParticipants([]);
      return;
    }
    let active = true;
    setLoading(true);
    fetchLeagueParticipants()
      .then((list) => {
        if (active) setParticipants(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, weeklyXp, fetchLeagueParticipants]);

  // Build real ranking strictly from real authenticated users — ZERO fake entries
  const ranking: {
    uid: string;
    name: string;
    avatarId?: string;
    frameId?: string;
    weeklyXp: number;
    leagueTier: string;
    isSelf: boolean;
  }[] = user && participants.length > 0
    ? participants.map((p) => ({
        uid: p.uid,
        name: p.displayName,
        avatarId: p.avatarId,
        frameId: p.frameId,
        weeklyXp: p.uid === user.uid ? Math.max(p.weeklyXp, weeklyXp) : p.weeklyXp,
        leagueTier: p.leagueTier,
        isSelf: p.uid === user.uid,
      }))
    : [
        {
          uid: user?.uid || 'self',
          name: profile.name || 'Estudante',
          avatarId: profile.avatarId,
          frameId: profile.frameId,
          weeklyXp,
          leagueTier: tier.name,
          isSelf: true,
        },
      ];

  ranking.sort((a, b) => b.weeklyXp - a.weeklyXp);
  const myRank = ranking.findIndex((r) => r.isSelf) + 1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--oryon-accent-text)' }}>
            <Trophy className="h-4 w-4" />
            Competição semanal real
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Ligas</h1>
          <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
            A classificação é calculada exclusivamente com o XP semanal real dos participantes.
          </p>
        </div>

        <div className="oryon-surface inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-medium">
          <Clock className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
          <span>Termina em</span>
          <strong className="font-mono-num">{remaining.label}</strong>
        </div>
      </header>

      <div className="oryon-surface rounded-2xl border p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
              Liga atual · {myRank}.º lugar
            </div>
            <div className="font-display text-3xl font-bold mt-0.5" style={{ color: tier.color }}>
              {tier.name}
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono-num text-3xl font-bold" style={{ color: 'var(--oryon-accent-text)' }}>
              {weeklyXp} XP
            </div>
            <div className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
              Últimos 7 dias · {sessionsCount} {sessionsCount === 1 ? 'sessão' : 'sessões'}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${progressToNext}%`, backgroundColor: tier.color }}
            />
          </div>
          <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            {nextTier
              ? `Faltam ${Math.max(0, nextTier.minXp - weeklyXp)} XP esta semana para promoção à Liga ${nextTier.name}.`
              : 'Estás na divisão máxima — Liga Diamante!'}
          </p>
        </div>
      </div>

      {/* Six League Tiers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {LEAGUE_TIERS.map((t) => {
          const isCurrent = t.name === tier.name;
          return (
            <div
              key={t.name}
              className="oryon-surface rounded-xl border p-3.5 text-center transition-all"
              style={{
                borderColor: isCurrent ? t.color : 'var(--oryon-border)',
                backgroundColor: isCurrent
                  ? `color-mix(in srgb, ${t.color} 14%, transparent)`
                  : undefined,
              }}
            >
              <Trophy className="mx-auto h-4 w-4 mb-1" style={{ color: t.color }} />
              <div className="text-xs font-bold">{t.name}</div>
              <div className="font-mono-num text-[11px] mt-0.5" style={{ color: 'var(--oryon-text-muted)' }}>
                {t.minXp}+ XP
              </div>
            </div>
          );
        })}
      </div>

      {/* Sign in banner if not connected */}
      {!user && (
        <div className="oryon-surface rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-lg">
            <div className="text-sm font-bold">Liga a tua conta para competir com outros estudantes</div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
              O ORYON nunca mostra classificações fictícias. Ao iniciar sessão com Google, o teu XP
              semanal real passa a figurar junto dos teus amigos e restantes participantes reais.
            </p>
          </div>
          <button
            type="button"
            disabled={signingIn}
            onClick={signInWithGoogle}
            className="oryon-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {signingIn ? 'A entrar...' : 'Entrar com Google'}
          </button>
        </div>
      )}

      {/* Real Leaderboard */}
      <div className="oryon-surface rounded-2xl border overflow-hidden">
        <div
          className="border-b px-5 py-3.5 flex items-center justify-between"
          style={{ borderColor: 'var(--oryon-border)' }}
        >
          <h2 className="font-display text-sm font-bold">Classificação semanal</h2>
          <span className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            {loading ? 'A atualizar...' : `${ranking.length} ${ranking.length === 1 ? 'participante' : 'participantes'}`}
          </span>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--oryon-border)' }}>
          {ranking.map((entry, idx) => (
            <div
              key={entry.uid}
              className="px-5 py-3.5 flex items-center justify-between gap-3"
              style={{
                backgroundColor: entry.isSelf
                  ? 'color-mix(in srgb, var(--oryon-accent) 10%, transparent)'
                  : undefined,
                borderColor: 'var(--oryon-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono-num text-sm font-bold w-7 shrink-0">
                  {idx + 1}.º
                </span>
                <UserAvatar
                  name={entry.name}
                  avatarId={entry.avatarId}
                  frameId={entry.frameId}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {entry.name}{' '}
                    {entry.isSelf && (
                      <span className="text-[11px] font-medium" style={{ color: 'var(--oryon-accent-text)' }}>
                        (Tu)
                      </span>
                    )}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                    Liga {entry.leagueTier}
                  </div>
                </div>
              </div>
              <div className="font-mono-num text-sm font-bold shrink-0">{entry.weeklyXp} XP</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface MissionsPageProps {
  missions: DailyMission[];
  badges: BadgeItem[];
  trophies: TrophyItem[];
  buttonStyle: 'solid' | 'gradient';
  onClaimMission: (mission: DailyMission) => void;
}

export const MissionsPage: React.FC<MissionsPageProps> = ({
  missions,
  badges,
  trophies,
  buttonStyle,
  onClaimMission,
}) => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-8">
      <section className="space-y-4">
        <header className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--oryon-accent-text)' }}>
            <Target className="h-4 w-4" />
            Objetivos diários
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Missões</h1>
          <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
            O progresso é atualizado automaticamente com base nas tuas sessões reais de estudo.
          </p>
        </header>

        <div className="space-y-3">
          {missions.map((m) => {
            const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
            const done = m.progress >= m.target;
            return (
              <div
                key={m.id}
                className="oryon-surface rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold">{m.title}</h2>
                    <span className="font-mono-num text-xs font-semibold shrink-0">
                      {m.progress}/{m.target} {m.unit}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                    {m.description}
                  </p>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: done ? '#10B981' : 'var(--oryon-accent)',
                      }}
                    />
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                    Recompensa: +{m.rewardXp} XP · +{m.rewardGems} moedas
                  </div>
                </div>

                {m.claimed ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500 shrink-0">
                    <CheckCircle2 className="h-4 w-4" />
                    Recebida
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!done}
                    onClick={() => onClaimMission(m)}
                    data-style={buttonStyle}
                    className="oryon-btn-primary rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-35 cursor-pointer shrink-0"
                  >
                    {done ? 'Receber recompensa' : 'Em progresso'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Badges Gallery Preview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Emblemas</h2>
          <span className="font-mono-num text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            {badges.filter((b) => b.unlocked).length}/{badges.length} conquistados
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {badges.map((b) => {
            const pct = Math.min(100, Math.round((b.progress / Math.max(1, b.target)) * 100));
            return (
              <div
                key={b.id}
                className="oryon-surface rounded-2xl border p-4 flex items-start gap-3.5"
              >
                <BadgeIllustration badge={b} size="sm" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold truncate">{b.title}</span>
                    <span
                      className="font-mono-num text-[11px] font-semibold shrink-0"
                      style={{ color: b.unlocked ? '#10B981' : 'var(--oryon-text-muted)' }}
                    >
                      {b.unlocked ? 'Conquistado' : `${b.progress}/${b.target}`}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                    {b.condition}
                  </p>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: b.unlocked ? '#10B981' : 'var(--oryon-accent)',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trophies */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold">Troféus</h2>
          </div>
          <span className="font-mono-num text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            {trophies.filter((t) => t.unlocked).length}/{trophies.length} desbloqueados
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {trophies.map((t) => (
            <div key={t.id} className="oryon-surface rounded-2xl border p-4 flex items-start gap-3.5">
              <TrophyIllustration tier={t.tier} unlocked={t.unlocked} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] font-semibold" style={{ color: 'var(--oryon-accent-text)' }}>
                  {t.tier}
                </div>
                <div className="text-sm font-bold">{t.title}</div>
                <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                  {t.condition}
                </p>
                <div className="font-mono-num text-[11px] pt-0.5" style={{ color: t.unlocked ? '#10B981' : 'var(--oryon-text-muted)' }}>
                  {t.unlocked ? 'Desbloqueado' : `${t.progress}/${t.target}`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

interface ShopPageProps {
  profile: UserProfile;
  accentColor: string;
  coinLedger: CoinTransaction[];
  buttonStyle: 'solid' | 'gradient';
  onBuyItem: (item: ShopItem) => { ok: boolean; reason?: string; appliedOnly?: boolean };
  onEquipItem: (item: ShopItem) => { ok: boolean; reason?: string };
  onEquipCustomization: (
    patch: Partial<Pick<UserProfile, 'avatarId' | 'frameId' | 'profileEffectId'>>
  ) => { ok: boolean; reason?: string };
  onUseStreakFreeze: () => { ok: boolean; reason?: string; protectedDate?: string };
}

const SHOP_CATEGORIES: { id: 'all' | ShopItem['category']; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'powerup', label: 'Proteções' },
  { id: 'appearance', label: 'Temas' },
  { id: 'avatar', label: 'Avatares' },
  { id: 'frame', label: 'Molduras' },
  { id: 'effect', label: 'Efeitos' },
];

export const ShopPage: React.FC<ShopPageProps> = ({
  profile,
  accentColor,
  coinLedger,
  buttonStyle,
  onBuyItem,
  onEquipItem,
  onEquipCustomization,
  onUseStreakFreeze,
}) => {
  const [activeTab, setActiveTab] = useState<'shop' | 'inventory'>('shop');
  const [category, setCategory] = useState<'all' | ShopItem['category']>('all');
  const [confirmItem, setConfirmItem] = useState<ShopItem | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayProtected = profile.protectedDates.includes(todayIso);
  const todayStudied = profile.studyDates.includes(todayIso);

  const showToast = (text: string, ok: boolean) => {
    setFeedback({ text, ok });
    window.setTimeout(() => {
      setFeedback((prev) => (prev && prev.text === text ? null : prev));
    }, 3400);
  };

  const visibleItems = SHOP_ITEMS.filter(
    (item) => category === 'all' || item.category === category
  );

  // Build unified inventory directly from real profile unlocks & consumables (zero duplicate store)
  const ownedShopItems = SHOP_ITEMS.filter((item) => isShopItemOwned(item, profile.unlockedItems));
  const ownedAvatars = AVATAR_CATALOG.filter((a) => isAvatarOwned(a.id, profile.unlockedItems));
  const ownedFrames = FRAME_CATALOG.filter((f) => isFrameOwned(f.id, profile.unlockedItems));
  const ownedEffects = EFFECT_CATALOG.filter((e) => isEffectOwned(e.id, profile.unlockedItems));
  const ownedThemes = ownedShopItems.filter((item) => item.actionType === 'accent');
  const totalInventoryCount =
    (profile.streakFreezes > 0 || profile.usedStreakFreezes > 0 ? 1 : 0) +
    ownedThemes.length +
    ownedAvatars.length +
    ownedFrames.length +
    ownedEffects.length;

  const handleConfirmPurchase = (item: ShopItem) => {
    setConfirmItem(null);
    const res = onBuyItem(item);
    if (res.ok) {
      if (item.actionType === 'freeze') {
        showToast(`"${item.title}" adicionada ao teu inventário!`, true);
      } else if (res.appliedOnly) {
        showToast(`"${item.title}" equipado no teu perfil.`, true);
      } else {
        showToast(`"${item.title}" adquirido e equipado! Já está no teu inventário.`, true);
      }
    } else {
      showToast(res.reason || 'Não foi possível concluir a compra.', false);
    }
  };

  const handleEquipShopItem = (item: ShopItem) => {
    const res = onEquipItem(item);
    if (res.ok) {
      showToast(`"${item.title}" equipado com sucesso!`, true);
    } else {
      showToast(res.reason || 'Não foi possível equipar este artigo.', false);
    }
  };

  const handleEquipDirect = (
    label: string,
    patch: Partial<Pick<UserProfile, 'avatarId' | 'frameId' | 'profileEffectId'>>
  ) => {
    const res = onEquipCustomization(patch);
    if (res.ok) {
      showToast(`"${label}" equipado no teu perfil!`, true);
    } else {
      showToast(res.reason || 'Não foi possível equipar este artigo.', false);
    }
  };

  const handleUseFreeze = () => {
    const res = onUseStreakFreeze();
    if (res.ok) {
      showToast('Proteção de ofensiva ativada para hoje!', true);
    } else {
      showToast(res.reason || 'Não foi possível utilizar a proteção agora.', false);
    }
  };

  const renderItemPreview = (item: ShopItem) => {
    if (item.actionType === 'freeze') {
      return (
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
          style={{
            borderColor: 'rgba(56, 189, 248, 0.35)',
            backgroundColor: 'rgba(56, 189, 248, 0.14)',
          }}
        >
          <Shield className="h-6 w-6 text-sky-400" />
        </div>
      );
    }
    if (item.actionType === 'avatar' && item.previewValue) {
      return (
        <UserAvatar
          name={profile.name}
          avatarId={item.previewValue}
          frameId="none"
          size="md"
        />
      );
    }
    if (item.actionType === 'frame' && item.previewValue) {
      return (
        <UserAvatar
          name={profile.name}
          avatarId={profile.avatarId}
          frameId={item.previewValue}
          size="md"
        />
      );
    }
    if (item.actionType === 'accent' && item.accentValue) {
      return (
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
          style={{
            borderColor: `color-mix(in srgb, ${item.accentValue} 55%, transparent)`,
            backgroundColor: `color-mix(in srgb, ${item.accentValue} 20%, transparent)`,
            color: item.accentValue,
          }}
        >
          <Palette className="h-5 w-5" />
        </div>
      );
    }
    return (
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
        style={{
          borderColor: 'var(--oryon-accent-border)',
          backgroundImage:
            item.previewValue === 'nebula'
              ? 'radial-gradient(circle at 80% 20%, var(--oryon-orb-primary), transparent 65%), radial-gradient(circle at 15% 85%, var(--oryon-orb-secondary), transparent 60%)'
              : 'linear-gradient(145deg, color-mix(in srgb, var(--oryon-accent) 22%, transparent), transparent)',
          color: 'var(--oryon-accent)',
        }}
      >
        <Sparkles className="h-5 w-5" />
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--oryon-accent-text)' }}>
            <ShoppingBag className="h-4 w-4" />
            100% gratuito · moedas ganhas ao estudar
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Loja e inventário</h1>
          <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
            Compra, equipa e utiliza proteções, temas, avatares, molduras e efeitos com as tuas moedas.
          </p>
        </div>
        <div className="oryon-surface inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5">
          <Gem className="h-4 w-4 text-sky-400" />
          <span className="font-mono-num text-lg font-bold">{profile.gems}</span>
          <span className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            moedas
          </span>
        </div>
      </header>

      {/* Primary View Switcher: Loja | Inventário */}
      <div
        className="inline-flex rounded-2xl border p-1"
        style={{
          borderColor: 'var(--oryon-border)',
          backgroundColor: 'var(--oryon-surface-elevated)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('shop')}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: activeTab === 'shop' ? 'var(--oryon-surface)' : 'transparent',
            color: activeTab === 'shop' ? 'var(--oryon-heading)' : 'var(--oryon-text-muted)',
            boxShadow: activeTab === 'shop' ? '0 1px 4px rgba(0,0,0,0.12)' : undefined,
          }}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Loja
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: activeTab === 'inventory' ? 'var(--oryon-surface)' : 'transparent',
            color: activeTab === 'inventory' ? 'var(--oryon-heading)' : 'var(--oryon-text-muted)',
            boxShadow: activeTab === 'inventory' ? '0 1px 4px rgba(0,0,0,0.12)' : undefined,
          }}
        >
          <Package className="h-3.5 w-3.5" />
          Inventário
          <span
            className="rounded-md px-1.5 py-0.5 font-mono-num text-[10px]"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)',
              color: 'var(--oryon-accent-text)',
            }}
          >
            {totalInventoryCount}
          </span>
        </button>
      </div>

      {/* Discrete feedback toast */}
      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium"
          style={{
            borderColor: feedback.ok ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)',
            backgroundColor: feedback.ok ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
            color: feedback.ok ? '#10B981' : '#EF4444',
          }}
        >
          {feedback.ok && <Check className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {activeTab === 'shop' ? (
        <>
          {/* Interactive Streak Freezes Status */}
          <StreakFreezeInspector
            available={profile.streakFreezes}
            used={profile.usedStreakFreezes}
            protectedDates={profile.protectedDates}
          />

          {/* Category Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SHOP_CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className="rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    borderColor: active ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                    backgroundColor: active
                      ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
                      : 'transparent',
                    color: active ? 'var(--oryon-accent)' : 'var(--oryon-text-muted)',
                  }}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          {/* Shop Items Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {visibleItems.map((item) => {
              const isFreeze = item.actionType === 'freeze';
              const isOwned = isShopItemOwned(item, profile.unlockedItems);
              const isEquipped = isShopItemEquipped(item, profile, accentColor);
              const canAfford = profile.gems >= item.costGems;

              return (
                <div
                  key={item.id}
                  className="oryon-surface rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors"
                  style={{
                    borderColor: isEquipped
                      ? 'rgba(16, 185, 129, 0.5)'
                      : 'var(--oryon-border)',
                  }}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      {renderItemPreview(item)}
                      {isFreeze ? (
                        <span
                          className="font-mono-num text-[11px] font-semibold"
                          style={{ color: 'var(--oryon-text-muted)' }}
                        >
                          Tens: <strong style={{ color: 'var(--oryon-text)' }}>{profile.streakFreezes}</strong>
                        </span>
                      ) : isEquipped ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
                          <Check className="h-3.5 w-3.5" />
                          Equipado
                        </span>
                      ) : isOwned ? (
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--oryon-accent-text)' }}
                        >
                          Adquirido
                        </span>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <h2 className="font-display text-base font-bold">{item.title}</h2>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {isFreeze ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => setConfirmItem(item)}
                        data-style={buttonStyle}
                        className="oryon-btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Gem className="h-3.5 w-3.5" />
                        Comprar · {item.costGems}
                      </button>
                      {profile.streakFreezes > 0 && (
                        <button
                          type="button"
                          disabled={todayProtected}
                          onClick={handleUseFreeze}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-default"
                          style={{
                            borderColor: todayProtected ? 'rgba(16,185,129,0.45)' : 'rgba(56,189,248,0.45)',
                            backgroundColor: todayProtected ? 'rgba(16,185,129,0.12)' : 'rgba(56,189,248,0.12)',
                            color: todayProtected ? '#10B981' : '#0EA5E9',
                          }}
                        >
                          {todayProtected ? 'Utilizado' : 'Utilizar'}
                        </button>
                      )}
                    </div>
                  ) : isEquipped ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold text-emerald-500 cursor-default"
                      style={{
                        borderColor: 'rgba(16, 185, 129, 0.45)',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Equipado
                    </button>
                  ) : isOwned ? (
                    <button
                      type="button"
                      onClick={() => handleEquipShopItem(item)}
                      data-style={buttonStyle}
                      className="oryon-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      Equipar
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => setConfirmItem(item)}
                      data-style={buttonStyle}
                      className="oryon-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Gem className="h-3.5 w-3.5" />
                      {canAfford ? `Comprar · ${item.costGems} moedas` : `Faltam ${item.costGems - profile.gems} moedas`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Personal Inventory View */
        <div className="space-y-6">
          {/* Consumables */}
          <section className="space-y-3">
            <h2 className="font-display text-sm font-bold" style={{ color: 'var(--oryon-text-muted)' }}>
              Consumíveis e proteções
            </h2>
            <div className="oryon-surface rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: 'rgba(56, 189, 248, 0.35)',
                    backgroundColor: 'rgba(56, 189, 248, 0.14)',
                  }}
                >
                  <Shield className="h-6 w-6 text-sky-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold">Proteção de ofensiva</h3>
                    <span className="font-mono-num text-[11px] font-semibold text-sky-400">
                      {profile.streakFreezes} {profile.streakFreezes === 1 ? 'disponível' : 'disponíveis'}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--oryon-text-muted)' }}>
                    {todayProtected
                      ? 'Proteção utilizada hoje — a tua ofensiva está segura.'
                      : todayStudied
                      ? 'Já estudaste hoje. A proteção será ativada automaticamente se falhares um dia.'
                      : 'Protege a tua ofensiva caso não possas praticar hoje.'}
                  </p>
                </div>
              </div>
              {todayProtected ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-500">
                  <Check className="h-3.5 w-3.5" />
                  Utilizado
                </span>
              ) : profile.streakFreezes > 0 ? (
                <button
                  type="button"
                  onClick={handleUseFreeze}
                  className="rounded-xl border border-sky-400/50 bg-sky-400/15 px-4 py-2 text-xs font-semibold text-sky-400 hover:bg-sky-400/25 transition-colors cursor-pointer"
                >
                  Utilizar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('shop')}
                  className="rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
                >
                  Obter na loja
                </button>
              )}
            </div>
          </section>

          {/* Owned Themes */}
          {ownedThemes.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-sm font-bold" style={{ color: 'var(--oryon-text-muted)' }}>
                Temas desbloqueados
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {ownedThemes.map((item) => {
                  const equipped = isShopItemEquipped(item, profile, accentColor);
                  return (
                    <div
                      key={item.id}
                      className="oryon-surface rounded-2xl border p-4 flex items-center justify-between gap-3"
                      style={{
                        borderColor: equipped ? 'rgba(16, 185, 129, 0.5)' : 'var(--oryon-border)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {renderItemPreview(item)}
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{item.title}</div>
                          <div className="text-[11px] truncate" style={{ color: 'var(--oryon-text-muted)' }}>
                            {equipped ? 'Equipado' : 'Adquirido'}
                          </div>
                        </div>
                      </div>
                      {equipped ? (
                        <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-500 shrink-0">
                          <Check className="h-3.5 w-3.5" />
                          Equipado
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEquipShopItem(item)}
                          data-style={buttonStyle}
                          className="oryon-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                        >
                          Equipar
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Owned Avatars */}
          <section className="space-y-3">
            <h2 className="font-display text-sm font-bold" style={{ color: 'var(--oryon-text-muted)' }}>
              Avatares
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ownedAvatars.map((av) => {
                const equipped = profile.avatarId === av.id;
                return (
                  <div
                    key={av.id}
                    className="oryon-surface rounded-2xl border p-4 flex items-center justify-between gap-3"
                    style={{
                      borderColor: equipped ? 'rgba(16, 185, 129, 0.5)' : 'var(--oryon-border)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar name={profile.name} avatarId={av.id} size="sm" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{av.label}</div>
                        <div className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                          {equipped ? 'Equipado' : 'Adquirido'}
                        </div>
                      </div>
                    </div>
                    {equipped ? (
                      <span className="text-xs font-semibold text-emerald-500 shrink-0">
                        Equipado
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEquipDirect(av.label, { avatarId: av.id })}
                        className="rounded-xl border px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                        style={{
                          borderColor: 'var(--oryon-accent-border)',
                          color: 'var(--oryon-accent-text)',
                        }}
                      >
                        Equipar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Owned Frames */}
          <section className="space-y-3">
            <h2 className="font-display text-sm font-bold" style={{ color: 'var(--oryon-text-muted)' }}>
              Molduras
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ownedFrames.map((fr) => {
                const equipped = profile.frameId === fr.id;
                return (
                  <div
                    key={fr.id}
                    className="oryon-surface rounded-2xl border p-4 flex items-center justify-between gap-3"
                    style={{
                      borderColor: equipped ? 'rgba(16, 185, 129, 0.5)' : 'var(--oryon-border)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        name={profile.name}
                        avatarId={profile.avatarId}
                        frameId={fr.id}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{fr.label}</div>
                        <div className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                          {equipped ? 'Equipado' : 'Adquirido'}
                        </div>
                      </div>
                    </div>
                    {equipped ? (
                      <span className="text-xs font-semibold text-emerald-500 shrink-0">
                        Equipado
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEquipDirect(fr.label, { frameId: fr.id })}
                        className="rounded-xl border px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                        style={{
                          borderColor: 'var(--oryon-accent-border)',
                          color: 'var(--oryon-accent-text)',
                        }}
                      >
                        Equipar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Owned Profile Effects */}
          <section className="space-y-3">
            <h2 className="font-display text-sm font-bold" style={{ color: 'var(--oryon-text-muted)' }}>
              Efeitos de perfil
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {ownedEffects.map((ef) => {
                const equipped = profile.profileEffectId === ef.id;
                return (
                  <div
                    key={ef.id}
                    className="oryon-surface rounded-2xl border p-4 flex items-center justify-between gap-3"
                    style={{
                      borderColor: equipped ? 'rgba(16, 185, 129, 0.5)' : 'var(--oryon-border)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{ef.label}</div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--oryon-text-muted)' }}>
                        {ef.description}
                      </div>
                    </div>
                    {equipped ? (
                      <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-500 shrink-0">
                        <Check className="h-3.5 w-3.5" />
                        Equipado
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEquipDirect(ef.label, { profileEffectId: ef.id })}
                        className="rounded-xl border px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                        style={{
                          borderColor: 'var(--oryon-accent-border)',
                          color: 'var(--oryon-accent-text)',
                        }}
                      >
                        Equipar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Coin Earning & Spending History */}
      <section className="oryon-surface rounded-2xl border p-5 space-y-3">
        <h2 className="font-display text-base font-bold">Histórico de moedas</h2>
        {coinLedger.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            Sem movimentos registados ainda.
          </p>
        ) : (
          <div className="divide-y max-h-64 overflow-y-auto" style={{ borderColor: 'var(--oryon-border)' }}>
            {coinLedger.slice(0, 25).map((entry) => (
              <div
                key={entry.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
                style={{ borderColor: 'var(--oryon-border)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {entry.type === 'earn' ? (
                    <ArrowDownLeft className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4 text-amber-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-medium truncate">{entry.reason}</div>
                    <div className="text-[10px]" style={{ color: 'var(--oryon-text-muted)' }}>
                      {new Date(entry.createdAt).toLocaleString('pt-PT')}
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono-num font-bold shrink-0 ${
                    entry.type === 'earn' ? 'text-emerald-500' : 'text-amber-500'
                  }`}
                >
                  {entry.type === 'earn' ? '+' : '-'}{entry.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Confirmation Modal */}
      {confirmItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmItem(null)}
        >
          <div
            className="oryon-surface w-full max-w-sm rounded-2xl border p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              {renderItemPreview(confirmItem)}
              <div>
                <h3 className="font-display text-base font-bold">Confirmar compra</h3>
                <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                  {confirmItem.title}
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
              Queres trocar{' '}
              <strong style={{ color: 'var(--oryon-text)' }}>{confirmItem.costGems} moedas</strong>{' '}
              por <strong style={{ color: 'var(--oryon-text)' }}>{confirmItem.title}</strong>?
              {confirmItem.actionType === 'freeze'
                ? ' O artigo será adicionado ao teu inventário.'
                : ' O artigo ficará no teu inventário e será equipado imediatamente.'}
            </p>
            <div className="text-xs font-mono-num" style={{ color: 'var(--oryon-text-muted)' }}>
              Saldo após compra: <strong>{profile.gems - confirmItem.costGems}</strong> moedas
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmItem(null)}
                className="rounded-xl border px-4 py-2 text-xs font-medium cursor-pointer"
                style={{ borderColor: 'var(--oryon-border)' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={profile.gems < confirmItem.costGems}
                onClick={() => handleConfirmPurchase(confirmItem)}
                data-style={buttonStyle}
                className="oryon-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                Confirmar compra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
