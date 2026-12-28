import React, { useMemo, useState } from 'react';
import {
  User,
  Flame,
  Zap,
  BookOpen,
  Gem,
  Shield,
  Users,
  Sun,
  Moon,
  RotateCcw,
  Save,
  Trash2,
  Check,
  Volume2,
  VolumeX,
  Calendar,
  LogIn,
  LogOut,
  Bell,
  Lock,
  Trophy,
  AtSign,
  Award,
  AlertCircle,
  Loader2,
  Palette,
  Cloud,
  Sparkles,
  Type,
} from 'lucide-react';
import type {
  BadgeItem,
  CoinTransaction,
  LanguageProgress,
  NotificationPrefs,
  PrivacySettings,
  ReferenceLanguageCode,
  StudySessionLog,
  ThemePreferences,
  TrophyItem,
  UserProfile,
} from '../types/oryon';
import { REFERENCE_LANGUAGES, findLanguageByVariant } from '../data/languages';
import {
  AVATAR_CATALOG,
  EFFECT_CATALOG,
  FRAME_CATALOG,
  isAvatarOwned,
  isEffectOwned,
  isFrameOwned,
} from '../data/progression';
import { useFirebase, normalizeUsername, USERNAME_RE } from '../contexts/FirebaseContext';
import { BadgeIllustration, TrophyIllustration, UserAvatar } from './BadgeArtwork';
import { StreakFreezeInspector } from './StreakFreezeOverlay';
import { StreakCalendarPopover } from './StreakCalendarPopover';
import { buildThemePalette } from '../lib/themeEngine';

interface ProfilePageProps {
  profile: UserProfile;
  progressByCourse: Record<string, LanguageProgress>;
  sessions: StudySessionLog[];
  badges: BadgeItem[];
  trophies: TrophyItem[];
  coinLedger: CoinTransaction[];
  friendsCount: number;
  totalLessonsCompleted: number;
  totalWordsLearned: number;
  weeklyXp: number;
  leagueTierName: string;
  buttonStyle: 'solid' | 'gradient';
  onUpdateProfile: (
    patch: Partial<Pick<UserProfile, 'name' | 'bio' | 'dailyGoalXp' | 'username' | 'usernameChangedAt'>>
  ) => void;
  onEquipCustomization: (
    patch: Partial<Pick<UserProfile, 'avatarId' | 'frameId' | 'profileEffectId'>>
  ) => { ok: boolean; reason?: string } | void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  progressByCourse,
  sessions,
  badges,
  trophies,
  friendsCount,
  totalLessonsCompleted,
  totalWordsLearned,
  weeklyXp,
  leagueTierName,
  buttonStyle,
  onUpdateProfile,
  onEquipCustomization,
}) => {
  const { user, checkUsernameAvailability, claimUsername } = useFirebase();
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [dailyGoalXp, setDailyGoalXp] = useState(profile.dailyGoalXp);
  const [saved, setSaved] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [usernameInput, setUsernameInput] = useState(profile.username || '');
  const [usernameChecking, setUsernameChecking] = useState(false);
  const [usernameSaving, setUsernameSaving] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{
    kind: 'ok' | 'error' | 'info';
    text: string;
  } | null>(null);

  const startedCourses = Object.values(progressByCourse).filter(
    (p) => p.completedLessonIds.length > 0 || p.xp > 0
  );
  const refInfo =
    REFERENCE_LANGUAGES.find((r) => r.code === profile.referenceLanguage) || REFERENCE_LANGUAGES[0];

  const memberSinceLabel = useMemo(() => {
    const raw = profile.createdAt || user?.metadata?.creationTime;
    if (!raw) return null;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
  }, [profile.createdAt, user?.metadata?.creationTime]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: name.trim() || 'Estudante',
      bio: bio.trim(),
      dailyGoalXp: Math.max(10, Math.min(300, Number(dailyGoalXp) || 50)),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  };

  const handleCheckUsername = async () => {
    const normalized = normalizeUsername(usernameInput);
    if (!USERNAME_RE.test(normalized)) {
      setUsernameStatus({
        kind: 'error',
        text: 'Usa 3 a 24 caracteres: letras minúsculas, números e _.',
      });
      return;
    }
    setUsernameChecking(true);
    setUsernameStatus(null);
    const res = await checkUsernameAvailability(normalized);
    setUsernameChecking(false);
    if (res.available) {
      setUsernameStatus({
        kind: 'ok',
        text: res.reason || `@${res.normalized} está disponível!`,
      });
    } else {
      setUsernameStatus({
        kind: 'error',
        text: res.reason || 'Este nome de utilizador não está disponível.',
      });
    }
  };

  const handleClaimUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeUsername(usernameInput);
    if (!normalized) return;
    setUsernameSaving(true);
    setUsernameStatus(null);
    const res = await claimUsername(normalized);
    setUsernameSaving(false);
    if (res.ok && res.username) {
      setUsernameInput(res.username);
      onUpdateProfile({
        username: res.username,
        usernameChangedAt: new Date().toISOString(),
      });
      setUsernameStatus({
        kind: 'ok',
        text: `Nome de utilizador @${res.username} guardado e reservado para a tua conta!`,
      });
    } else {
      setUsernameStatus({
        kind: 'error',
        text: res.error || 'Não foi possível atualizar o nome de utilizador.',
      });
    }
  };

  const unlockedAvatarIds = new Set(
    AVATAR_CATALOG.filter((a) => isAvatarOwned(a.id, profile.unlockedItems)).map((a) => a.id)
  );
  const unlockedFrameIds = new Set(
    FRAME_CATALOG.filter((f) => isFrameOwned(f.id, profile.unlockedItems)).map((f) => f.id)
  );
  const unlockedEffectIds = new Set(
    EFFECT_CATALOG.filter((e) => isEffectOwned(e.id, profile.unlockedItems)).map((e) => e.id)
  );

  const headerEffectStyle: React.CSSProperties =
    profile.profileEffectId === 'nebula'
      ? {
          backgroundImage:
            'radial-gradient(circle at 85% 20%, var(--oryon-orb-primary), transparent 55%), radial-gradient(circle at 12% 85%, var(--oryon-orb-secondary), transparent 50%)',
        }
      : profile.profileEffectId === 'shimmer'
      ? {
          boxShadow: '0 0 0 1px color-mix(in srgb, var(--oryon-accent) 45%, transparent), 0 12px 32px -12px color-mix(in srgb, var(--oryon-accent) 35%, transparent)',
        }
      : {};

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-6">
      <header
        className="oryon-surface rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center gap-5"
        style={headerEffectStyle}
      >
        <UserAvatar
          name={profile.name}
          avatarId={profile.avatarId}
          frameId={profile.frameId}
          size="lg"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="font-display text-2xl font-bold truncate">{profile.name}</h1>
            {profile.username && (
              <span
                className="font-mono-num text-sm font-medium"
                style={{ color: 'var(--oryon-accent-text)' }}
              >
                @{profile.username}
              </span>
            )}
          </div>
          <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            Liga {leagueTierName} ({weeklyXp} XP esta semana) · Referência: {refInfo.flag}{' '}
            {refInfo.label} · {friendsCount} {friendsCount === 1 ? 'amigo' : 'amigos'}
            {memberSinceLabel ? ` · Membro desde ${memberSinceLabel}` : ''}
          </p>
          {profile.bio && (
            <p className="text-sm pt-1" style={{ color: 'var(--oryon-text-muted)' }}>
              {profile.bio}
            </p>
          )}
        </div>
      </header>

      {/* Core Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="oryon-surface rounded-2xl border p-4">
          <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            <Zap className="h-3.5 w-3.5" style={{ color: 'var(--oryon-accent-text)' }} />
            XP total
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{profile.totalXp}</div>
        </div>
        <div className="oryon-surface rounded-2xl border p-4">
          <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            <Award className="h-3.5 w-3.5" style={{ color: 'var(--oryon-accent-text)' }} />
            Liga
          </div>
          <div className="font-display text-lg font-bold mt-1 truncate">{leagueTierName}</div>
        </div>
        <div className="oryon-surface rounded-2xl border p-4">
          <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            <Gem className="h-3.5 w-3.5 text-sky-400" />
            Moedas
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{profile.gems}</div>
        </div>
        <button
          type="button"
          onClick={() => setCalendarOpen(true)}
          aria-label={`Ofensiva de ${profile.streakDays} dias — abrir calendário de ofensivas`}
          title="Ver calendário de ofensivas"
          className="oryon-surface group rounded-2xl border p-4 text-left transition-colors cursor-pointer hover:border-amber-500/60 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ borderColor: 'var(--oryon-border)' }}
        >
          <div className="flex items-center justify-between gap-1 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-amber-500 oryon-flame-idle" />
              Ofensiva
            </span>
            <Calendar className="h-3 w-3 opacity-55 transition-opacity group-hover:opacity-100" />
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{profile.streakDays}d</div>
        </button>
        <div className="oryon-surface rounded-2xl border p-4">
          <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            Maior
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{profile.longestStreak}d</div>
        </div>
        <div className="oryon-surface rounded-2xl border p-4">
          <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
            Lições
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{totalLessonsCompleted}</div>
        </div>
      </div>

      {/* Compact Streak Calendar Pop-up (exclusively on Profile) */}
      <StreakCalendarPopover
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        streakDays={profile.streakDays}
        longestStreak={profile.longestStreak}
        streakFreezes={profile.streakFreezes}
        usedStreakFreezes={profile.usedStreakFreezes}
        studyDates={profile.studyDates}
        protectedDates={profile.protectedDates}
        createdAt={profile.createdAt || user?.metadata?.creationTime}
      />

      {/* Streak Freezes Inspector */}
      <StreakFreezeInspector
        available={profile.streakFreezes}
        used={profile.usedStreakFreezes}
        protectedDates={profile.protectedDates}
      />

      {/* Profile Customization */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-5">
        <h2 className="font-display text-base font-bold">Personalizar perfil</h2>

        <div className="space-y-2">
          <div className="text-xs font-medium" style={{ color: 'var(--oryon-text-muted)' }}>Avatar</div>
          <div className="flex flex-wrap gap-2.5">
            {AVATAR_CATALOG.map((av) => {
              const unlocked = unlockedAvatarIds.has(av.id);
              const equipped = profile.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && onEquipCustomization({ avatarId: av.id })}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] font-medium transition-all ${
                    unlocked ? 'cursor-pointer' : 'opacity-40 grayscale cursor-not-allowed'
                  }`}
                  style={{
                    borderColor: equipped ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                  }}
                >
                  <UserAvatar name={profile.name} avatarId={av.id} size="sm" />
                  <span>{av.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium" style={{ color: 'var(--oryon-text-muted)' }}>Moldura</div>
          <div className="flex flex-wrap gap-2">
            {FRAME_CATALOG.map((fr) => {
              const unlocked = unlockedFrameIds.has(fr.id);
              const equipped = profile.frameId === fr.id;
              return (
                <button
                  key={fr.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && onEquipCustomization({ frameId: fr.id })}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                    unlocked ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
                  }`}
                  style={{
                    borderColor: equipped ? 'var(--oryon-accent)' : fr.border,
                    backgroundColor: equipped
                      ? 'color-mix(in srgb, var(--oryon-accent) 14%, transparent)'
                      : 'transparent',
                  }}
                >
                  {fr.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium" style={{ color: 'var(--oryon-text-muted)' }}>Efeito do cartão</div>
          <div className="flex flex-wrap gap-2">
            {EFFECT_CATALOG.map((ef) => {
              const unlocked = unlockedEffectIds.has(ef.id);
              const equipped = profile.profileEffectId === ef.id;
              return (
                <button
                  key={ef.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && onEquipCustomization({ profileEffectId: ef.id })}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                    unlocked ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
                  }`}
                  style={{
                    borderColor: equipped ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                    backgroundColor: equipped
                      ? 'color-mix(in srgb, var(--oryon-accent) 14%, transparent)'
                      : 'transparent',
                  }}
                >
                  {ef.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Badges Gallery */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Galeria de emblemas</h2>
          <span className="font-mono-num text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            {badges.filter((b) => b.unlocked).length}/{badges.length}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {badges.map((b) => (
            <div
              key={b.id}
              className="oryon-surface-elevated rounded-2xl border p-4 flex items-start gap-3.5"
            >
              <BadgeIllustration badge={b} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-sm font-bold">{b.title}</div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                  {b.description}
                </p>
                <div className="text-[11px] font-medium" style={{ color: b.unlocked ? '#10B981' : 'var(--oryon-text-muted)' }}>
                  {b.unlocked
                    ? b.unlockedAt
                      ? `Conquistado em ${new Date(b.unlockedAt).toLocaleDateString('pt-PT')}`
                      : 'Conquistado'
                    : `${b.condition} (${b.progress}/${b.target})`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trophies Gallery */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Troféus</h2>
          <span className="font-mono-num text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            {trophies.filter((t) => t.unlocked).length}/{trophies.length}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {trophies.map((t) => (
            <div
              key={t.id}
              className="oryon-surface-elevated rounded-2xl border p-4 flex items-start gap-3.5"
            >
              <TrophyIllustration tier={t.tier} unlocked={t.unlocked} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] font-semibold" style={{ color: 'var(--oryon-accent-text)' }}>
                  {t.tier}
                </div>
                <div className="text-sm font-bold">{t.title}</div>
                <div className="text-[11px]" style={{ color: t.unlocked ? '#10B981' : 'var(--oryon-text-muted)' }}>
                  {t.unlocked
                    ? t.unlockedAt
                      ? `Desbloqueado em ${new Date(t.unlockedAt).toLocaleDateString('pt-PT')}`
                      : 'Desbloqueado'
                    : `${t.condition} (${t.progress}/${t.target})`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Unique @username Claim / Edit Card */}
      <form
        onSubmit={handleClaimUsername}
        className="oryon-surface rounded-2xl border p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <AtSign className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
              <h2 className="font-display text-base font-bold">Nome de utilizador único (@username)</h2>
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--oryon-text-muted)' }}>
              Permite que amigos te encontrem facilmente na pesquisa. O teu email nunca aparece no perfil público.
              {profile.username
                ? ' Após a primeira escolha, podes alterar o nome de utilizador uma vez a cada 7 dias.'
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <span
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-num text-sm font-semibold"
              style={{ color: 'var(--oryon-text-muted)' }}
            >
              @
            </span>
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => {
                setUsernameInput(e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase());
                setUsernameStatus(null);
              }}
              maxLength={24}
              placeholder="ex.: maria_silva"
              autoComplete="off"
              className="oryon-surface-elevated font-mono-num w-full rounded-xl border py-2.5 pl-8 pr-4 text-sm outline-none focus:border-[var(--oryon-accent)]"
            />
          </div>
          <button
            type="button"
            disabled={usernameChecking || !usernameInput}
            onClick={handleCheckUsername}
            className="rounded-xl border px-4 py-2.5 text-xs font-semibold cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-50"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            {usernameChecking ? 'A verificar...' : 'Verificar disponibilidade'}
          </button>
          <button
            type="submit"
            disabled={usernameSaving || !usernameInput || !user || !user.emailVerified}
            data-style={buttonStyle}
            className="oryon-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {usernameSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {profile.username ? 'Atualizar @username' : 'Reservar @username'}
          </button>
        </div>

        {usernameStatus && (
          <div
            className="flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs"
            style={{
              borderColor:
                usernameStatus.kind === 'ok'
                  ? 'rgba(16, 185, 129, 0.35)'
                  : 'rgba(239, 68, 68, 0.35)',
              backgroundColor:
                usernameStatus.kind === 'ok'
                  ? 'rgba(16, 185, 129, 0.1)'
                  : 'rgba(239, 68, 68, 0.1)',
              color: usernameStatus.kind === 'ok' ? '#10B981' : '#EF4444',
            }}
          >
            {usernameStatus.kind === 'ok' ? (
              <Check className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{usernameStatus.text}</span>
          </div>
        )}

        {(!user || !user.emailVerified) && (
          <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            Confirma o teu email para reservar um nome de utilizador único na base de dados.
          </p>
        )}
      </form>

      {/* Edit Profile Form */}
      <form onSubmit={handleSave} className="oryon-surface rounded-2xl border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
          <h2 className="font-display text-base font-bold">Editar perfil</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs font-medium">
            <span>Nome apresentado</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              className="oryon-surface-elevated w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
            />
          </label>
          <label className="block space-y-1.5 text-xs font-medium">
            <span>Meta diária (XP)</span>
            <input
              type="number"
              min={10}
              max={300}
              step={5}
              value={dailyGoalXp}
              onChange={(e) => setDailyGoalXp(Number(e.target.value))}
              className="oryon-surface-elevated font-mono-num w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-xs font-medium">
          <span>Descrição pessoal (opcional)</span>
          <input
            type="text"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={140}
            placeholder="Ex.: Aprender francês e inglês americano para viajar e ler melhor."
            className="oryon-surface-elevated w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
          />
        </label>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            data-style={buttonStyle}
            className="oryon-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Guardar perfil
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500">
              <Check className="h-3.5 w-3.5" />
              Guardado
            </span>
          )}
        </div>
      </form>

      {/* Languages & Recent Sessions */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="oryon-surface rounded-2xl border p-5 space-y-3">
          <h2 className="font-display text-base font-bold">
            Idiomas em aprendizagem ({startedCourses.length})
          </h2>
          <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            Palavras aprendidas: <strong className="font-mono-num">{totalWordsLearned}</strong> ·
            Erros corrigidos: <strong className="font-mono-num">{profile.correctedErrorsCount}</strong>
          </p>
          {startedCourses.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
              Ainda não concluíste lições.
            </p>
          ) : (
            <div className="space-y-2.5">
              {startedCourses.map((prog) => {
                const info = findLanguageByVariant(prog.targetVariant);
                return (
                  <div
                    key={prog.courseKey}
                    className="oryon-surface-elevated rounded-xl border p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span>{info.variant.flag}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{info.variant.label}</div>
                        <div className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                          {prog.completedLessonIds.length} lições · {prog.level}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono-num text-xs font-bold shrink-0">{prog.xp} XP</div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="oryon-surface rounded-2xl border p-5 space-y-3">
          <h2 className="font-display text-base font-bold">Histórico recente</h2>
          {sessions.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
              Sem sessões registadas ainda.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto">
              {sessions.slice(0, 8).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 text-xs border-b pb-2 last:border-b-0"
                  style={{ borderColor: 'var(--oryon-border)' }}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{s.lessonTitle}</div>
                    <div style={{ color: 'var(--oryon-text-muted)' }}>
                      {s.date} · Precisão {s.accuracy}%
                    </div>
                  </div>
                  <div className="font-mono-num font-bold shrink-0" style={{ color: 'var(--oryon-accent-text)' }}>
                    +{s.xpEarned} XP
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

interface SettingsPageProps {
  theme: ThemePreferences;
  privacy: PrivacySettings;
  notificationPrefs: NotificationPrefs;
  referenceLanguage: ReferenceLanguageCode;
  onUpdateTheme: (patch: Partial<ThemePreferences>) => void;
  onUpdatePrivacy: (patch: Partial<PrivacySettings>) => void;
  onUpdateNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;
  onResetTheme: () => void;
  onSelectReference: (code: ReferenceLanguageCode) => void;
  onResetAllProgress: () => void;
  onTestCorrectSound: () => void;
  onTestIncorrectSound: () => void;
}

const ACCENT_PRESETS = [
  '#3B82F6',
  '#7862C6',
  '#748CE0',
  '#0D9488',
  '#0EA5E9',
  '#D97706',
  '#E11D48',
  '#8B5CF6',
];

const BG_PRESETS: { id: ThemePreferences['backgroundStyle']; label: string; mode: 'dark' | 'light' }[] = [
  { id: 'obsidian', label: 'Obsidiana', mode: 'dark' },
  { id: 'midnight', label: 'Meia-noite', mode: 'dark' },
  { id: 'slate', label: 'Ardósia limpa', mode: 'dark' },
  { id: 'paper', label: 'Papel claro', mode: 'light' },
  { id: 'mist', label: 'Névoa suave', mode: 'light' },
];

const TEXT_COLOR_PRESETS = [
  '#FFFFFF',
  '#F4F2FF',
  '#CBD5E1',
  '#94A3B8',
  '#111426',
  '#334155',
  '#64748B',
  '#7862C6',
  '#0D9488',
  '#3B82F6',
  '#D97706',
  '#E11D48',
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  theme,
  privacy,
  notificationPrefs,
  referenceLanguage,
  onUpdateTheme,
  onUpdatePrivacy,
  onUpdateNotificationPrefs,
  onResetTheme,
  onSelectReference,
  onResetAllProgress,
  onTestCorrectSound,
  onTestIncorrectSound,
}) => {
  const { user, signingIn, signInWithGoogle, signOutUser } = useFirebase();
  const [confirmReset, setConfirmReset] = useState(false);
  const [browserNotifState, setBrowserNotifState] = useState<'unsupported' | NotificationPermission>(
    () =>
      typeof window !== 'undefined' && 'Notification' in window
        ? Notification.permission
        : 'unsupported'
  );
  const livePalette = useMemo(
    () =>
      buildThemePalette({
        mode: theme.mode,
        accentColor: theme.accentColor,
        backgroundStyle: theme.backgroundStyle,
        headingColor: theme.headingColor,
        textColor: theme.textColor,
        mutedTextColor: theme.mutedTextColor,
        accentTextColor: theme.accentTextColor,
      }),
    [
      theme.mode,
      theme.accentColor,
      theme.backgroundStyle,
      theme.headingColor,
      theme.textColor,
      theme.mutedTextColor,
      theme.accentTextColor,
    ]
  );

  const hasCustomTextColors = Boolean(
    theme.headingColor || theme.textColor || theme.mutedTextColor || theme.accentTextColor
  );

  const textColorControls: {
    key: 'headingColor' | 'textColor' | 'mutedTextColor' | 'accentTextColor';
    label: string;
    description: string;
    status: typeof livePalette.headingStatus;
    customValue?: string;
  }[] = [
    {
      key: 'headingColor',
      label: 'Cor dos títulos',
      description: 'Títulos principais e cabeçalhos de secção.',
      status: livePalette.headingStatus,
      customValue: theme.headingColor,
    },
    {
      key: 'textColor',
      label: 'Cor dos textos normais',
      description: 'Parágrafos, opções de resposta e conteúdo de leitura.',
      status: livePalette.textStatus,
      customValue: theme.textColor,
    },
    {
      key: 'mutedTextColor',
      label: 'Cor dos textos secundários',
      description: 'Legendas, descrições curtas e notas de apoio.',
      status: livePalette.mutedTextStatus,
      customValue: theme.mutedTextColor,
    },
    {
      key: 'accentTextColor',
      label: 'Cor dos textos de destaque',
      description: 'Ligações, rótulos ativos e números em evidência.',
      status: livePalette.accentTextStatus,
      customValue: theme.accentTextColor,
    },
  ];

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setBrowserNotifState(perm);
    } catch {
      // ignore permission errors
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Definições e personalização</h1>
          <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
            As alterações aplicam-se imediatamente em toda a plataforma.
          </p>
        </div>
      </header>

      {/* Cloud Sync / Google Account */}
      <section className="oryon-surface rounded-2xl border p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Users className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
            Conta e sincronização entre dispositivos
          </div>
          <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
            {user
              ? `Ligado como ${user.displayName || user.email}. Amigos, mensagens, ligas e progresso são sincronizados automaticamente.`
              : 'Inicia sessão com Google para sincronizar progresso entre dispositivos, adicionar amigos e competir nas ligas reais.'}
          </p>
        </div>
        {user ? (
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Terminar sessão
          </button>
        ) : (
          <button
            type="button"
            disabled={signingIn}
            onClick={signInWithGoogle}
            data-style={theme.buttonStyle}
            className="oryon-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <LogIn className="h-3.5 w-3.5" />
            {signingIn ? 'A entrar...' : 'Entrar com Google'}
          </button>
        )}
      </section>

      {/* Privacy Controls */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
          <h2 className="font-display text-base font-bold">Privacidade</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {([
            ['isPublic', 'Aparecer na pesquisa e ligas públicas'],
            ['showStreak', 'Mostrar ofensiva aos amigos'],
            ['showXp', 'Mostrar XP acumulado aos amigos'],
            ['showProgress', 'Permitir comparação de progresso'],
            ['showAchievements', 'Mostrar emblemas e troféus'],
            ['showLanguages', 'Mostrar idiomas em aprendizagem'],
            ['allowMessages', 'Permitir mensagens de amigos'],
          ] as [keyof PrivacySettings, string][]).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl border p-3.5 text-xs font-medium cursor-pointer"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={key === 'showLanguages' ? privacy.showLanguages !== false : Boolean(privacy[key])}
                onChange={(e) => onUpdatePrivacy({ [key]: e.target.checked })}
                className="h-4 w-4 accent-[var(--oryon-accent)]"
              />
            </label>
          ))}
        </div>
        <p className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
          O teu endereço de email nunca é apresentado no perfil público nem partilhado com outros utilizadores.
        </p>
      </section>

      {/* Notification Preferences */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
          <h2 className="font-display text-base font-bold">Preferências de notificações</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {([
            ['badges', 'Novos emblemas'],
            ['trophies', 'Troféus desbloqueados'],
            ['rewards', 'Recompensas e proteções'],
            ['friendRequests', 'Pedidos de amizade'],
            ['messages', 'Novas mensagens e incentivos'],
            ['friendStudying', 'Amigo começou a estudar'],
            ['streakRisk', 'Ofensiva em risco'],
            ['leagueRank', 'Promoção na classificação'],
          ] as [keyof NotificationPrefs, string][]).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl border p-3.5 text-xs font-medium cursor-pointer"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={notificationPrefs[key]}
                onChange={(e) => onUpdateNotificationPrefs({ [key]: e.target.checked })}
                className="h-4 w-4 accent-[var(--oryon-accent)]"
              />
            </label>
          ))}
        </div>

        <div
          className="rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--oryon-border)' }}
        >
          <div className="space-y-1 max-w-xl">
            <div className="text-xs font-bold">Alertas no navegador (dispositivo atual)</div>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
              As notificações do ORYON sincronizam em tempo real entre todos os teus dispositivos
              enquanto tens sessão iniciada. O envio em segundo plano com o navegador totalmente
              fechado (Web Push) não está configurado neste servidor.
            </p>
          </div>
          {browserNotifState === 'unsupported' ? (
            <span className="text-[11px] font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
              Não suportado neste navegador
            </span>
          ) : browserNotifState === 'granted' ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
              <Check className="h-3.5 w-3.5" />
              Ativadas
            </span>
          ) : browserNotifState === 'denied' ? (
            <span className="text-[11px] font-medium text-amber-500">
              Bloqueadas nas definições do navegador
            </span>
          ) : (
            <button
              type="button"
              onClick={handleRequestBrowserNotifications}
              className="rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              Ativar alertas no navegador
            </button>
          )}
        </div>
      </section>

      {/* Theme & Colors — Global Smart Palette */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
            <h2 className="font-display text-base font-bold">Personalização e cores globais</h2>
          </div>
          <button
            type="button"
            onClick={onResetTheme}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar padrão
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <span className="text-xs font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
              Tema principal
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  onUpdateTheme({
                    mode: 'dark',
                    backgroundStyle:
                      theme.backgroundStyle === 'paper' || theme.backgroundStyle === 'mist'
                        ? 'obsidian'
                        : theme.backgroundStyle,
                  })
                }
                className="flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium cursor-pointer"
                style={{
                  borderColor:
                    theme.mode === 'dark' ? 'var(--oryon-accent-border)' : 'var(--oryon-border)',
                  backgroundColor:
                    theme.mode === 'dark' ? 'var(--oryon-accent-soft)' : 'transparent',
                }}
              >
                <Moon className="h-4 w-4" />
                Escuro
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateTheme({
                    mode: 'light',
                    backgroundStyle:
                      theme.backgroundStyle === 'paper' || theme.backgroundStyle === 'mist'
                        ? theme.backgroundStyle
                        : 'paper',
                  })
                }
                className="flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium cursor-pointer"
                style={{
                  borderColor:
                    theme.mode === 'light' ? 'var(--oryon-accent-border)' : 'var(--oryon-border)',
                  backgroundColor:
                    theme.mode === 'light' ? 'var(--oryon-accent-soft)' : 'transparent',
                }}
              >
                <Sun className="h-4 w-4" />
                Claro
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
              Estilo dos botões
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onUpdateTheme({ buttonStyle: 'gradient' })}
                className="flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium cursor-pointer"
                style={{
                  borderColor:
                    theme.buttonStyle === 'gradient'
                      ? 'var(--oryon-accent-border)'
                      : 'var(--oryon-border)',
                  backgroundColor:
                    theme.buttonStyle === 'gradient' ? 'var(--oryon-accent-soft)' : 'transparent',
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Gradiente
              </button>
              <button
                type="button"
                onClick={() => onUpdateTheme({ buttonStyle: 'solid' })}
                className="flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium cursor-pointer"
                style={{
                  borderColor:
                    theme.buttonStyle === 'solid'
                      ? 'var(--oryon-accent-border)'
                      : 'var(--oryon-border)',
                  backgroundColor:
                    theme.buttonStyle === 'solid' ? 'var(--oryon-accent-soft)' : 'transparent',
                }}
              >
                Sólido
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
              Cor de destaque global
            </span>
            <div className="flex items-center gap-3 text-[11px] font-mono-num">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-3 w-3 rounded-full border"
                  style={{ backgroundColor: livePalette.accent, borderColor: 'var(--oryon-border)' }}
                />
                Principal {livePalette.accent}
              </span>
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--oryon-text-muted)' }}>
                <span
                  className="h-3 w-3 rounded-full border"
                  style={{
                    backgroundColor: livePalette.accentSecondary,
                    borderColor: 'var(--oryon-border)',
                  }}
                />
                Secundária {livePalette.accentSecondary}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {ACCENT_PRESETS.map((hex) => {
              const selected = theme.accentColor.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onUpdateTheme({ accentColor: hex })}
                  className="relative h-9 w-9 rounded-xl border-2 transition-transform hover:scale-105 cursor-pointer flex items-center justify-center"
                  style={{
                    backgroundColor: hex,
                    borderColor: selected ? 'var(--oryon-text)' : 'transparent',
                  }}
                  aria-label={`Selecionar cor de destaque ${hex}`}
                  aria-pressed={selected}
                >
                  {selected && (
                    <Check
                      className="h-4 w-4"
                      style={{
                        color: buildThemePalette({
                          mode: theme.mode,
                          accentColor: hex,
                          backgroundStyle: theme.backgroundStyle,
                        }).btnText,
                      }}
                    />
                  )}
                </button>
              );
            })}
            <input
              type="color"
              value={livePalette.accent}
              onChange={(e) => onUpdateTheme({ accentColor: e.target.value })}
              className="h-9 w-12 cursor-pointer rounded-lg border bg-transparent"
              style={{ borderColor: 'var(--oryon-border)' }}
              aria-label="Cor de destaque personalizada"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
            Ambiente de fundo
          </span>
          <div className="flex flex-wrap gap-2">
            {BG_PRESETS.map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => onUpdateTheme({ backgroundStyle: bg.id, mode: bg.mode })}
                className="rounded-xl border px-3.5 py-2 text-xs font-medium cursor-pointer"
                style={{
                  borderColor:
                    theme.backgroundStyle === bg.id
                      ? 'var(--oryon-accent-border)'
                      : 'var(--oryon-border)',
                  backgroundColor:
                    theme.backgroundStyle === bg.id ? 'var(--oryon-accent-soft)' : 'transparent',
                }}
              >
                {bg.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Global Palette Preview */}
        <div
          className="rounded-2xl border p-4 sm:p-5 space-y-4"
          style={{
            borderColor: 'var(--oryon-accent-border)',
            backgroundColor: 'var(--oryon-bg)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold" style={{ color: 'var(--oryon-accent-text)' }}>
              Pré-visualização em tempo real
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--oryon-accent-soft)',
                color: 'var(--oryon-accent-text)',
              }}
            >
              <Flame className="h-3 w-3" />7 dias · 120 XP
            </span>
          </div>

          <div
            className="rounded-xl border p-3.5 space-y-3"
            style={{
              backgroundColor: 'var(--oryon-surface)',
              borderColor: 'var(--oryon-border)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold">Unidade 1 · Saudações essenciais</div>
              <span className="text-[11px] font-mono-num" style={{ color: 'var(--oryon-text-muted)' }}>
                65%
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--oryon-progress-track)' }}
            >
              <div
                className="h-full w-[65%] rounded-full transition-all"
                style={{
                  background:
                    theme.buttonStyle === 'gradient'
                      ? 'linear-gradient(90deg, var(--oryon-accent), var(--oryon-accent-secondary))'
                      : 'var(--oryon-accent)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                data-style={theme.buttonStyle}
                className="oryon-btn-primary rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-default"
              >
                Botão principal
              </button>
              <button
                type="button"
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-default"
                style={{
                  borderColor: 'var(--oryon-accent-border)',
                  backgroundColor: 'var(--oryon-accent-soft)',
                  color: 'var(--oryon-accent-text)',
                }}
              >
                Seleção ativa
              </button>
              <span className="rounded-md px-2 py-1 text-[11px] font-semibold" style={{ backgroundColor: 'rgba(16,185,129,0.14)', color: '#10B981' }}>
                Correto
              </span>
              <span className="rounded-md px-2 py-1 text-[11px] font-semibold" style={{ backgroundColor: 'rgba(239,68,68,0.14)', color: '#EF4444' }}>
                Erro
              </span>
              <span className="rounded-md px-2 py-1 text-[11px] font-semibold" style={{ backgroundColor: 'rgba(245,158,11,0.14)', color: '#F59E0B' }}>
                Aviso
              </span>
            </div>
          </div>

          <p
            className="flex items-start gap-2 text-[11px] leading-relaxed"
            style={{ color: 'var(--oryon-text-muted)' }}
          >
            <Cloud className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: 'var(--oryon-accent-text)' }} />
            <span>
              As cores ajustam automaticamente botões, cabeçalho, navegação, cartões, barras de
              progresso e contraste de leitura em toda a plataforma, mantendo verde, vermelho e
              âmbar para feedback de estudo. Guardado localmente mesmo offline e sincronizado entre
              dispositivos com sessão iniciada e email verificado.
            </span>
          </p>
        </div>
      </section>

      {/* Independent Text Color Customization */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Type className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
            <div>
              <h2 className="font-display text-base font-bold">Cor do texto</h2>
              <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                Independente da cor de destaque e do tema claro ou escuro. Guardada na tua conta.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={!hasCustomTextColors}
            onClick={() =>
              onUpdateTheme({
                headingColor: undefined,
                textColor: undefined,
                mutedTextColor: undefined,
                accentTextColor: undefined,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-45 disabled:cursor-not-allowed"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar cores do texto
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {textColorControls.map((ctrl) => {
            const activeHex = ctrl.status.hex;
            const contrastLabel = `${ctrl.status.contrast.toFixed(1)}:1`;
            return (
              <div
                key={ctrl.key}
                className="rounded-xl border p-4 space-y-3"
                style={{
                  borderColor: ctrl.customValue
                    ? 'var(--oryon-accent-border)'
                    : 'var(--oryon-border)',
                  backgroundColor: 'var(--oryon-bg)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold" style={{ color: 'var(--oryon-heading)' }}>
                      {ctrl.label}
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                      {ctrl.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!ctrl.customValue}
                    onClick={() => onUpdateTheme({ [ctrl.key]: undefined })}
                    className="rounded-lg border px-2 py-1 text-[11px] font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                    style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
                  >
                    Padrão
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {TEXT_COLOR_PRESETS.map((hex) => {
                    const isSelected = ctrl.customValue?.toUpperCase() === hex.toUpperCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateTheme({ [ctrl.key]: hex })}
                        aria-label={`${ctrl.label}: ${hex}`}
                        aria-pressed={isSelected}
                        className="h-6 w-6 rounded-md border transition-transform hover:scale-110 cursor-pointer flex items-center justify-center"
                        style={{
                          backgroundColor: hex,
                          borderColor: isSelected
                            ? 'var(--oryon-accent)'
                            : 'rgba(148, 163, 184, 0.45)',
                          boxShadow: isSelected ? '0 0 0 2px var(--oryon-focus-ring)' : undefined,
                        }}
                      >
                        {isSelected && (
                          <Check
                            className="h-3.5 w-3.5"
                            style={{
                              color:
                                hex === '#FFFFFF' || hex === '#F4F2FF' || hex === '#CBD5E1'
                                  ? '#111426'
                                  : '#FFFFFF',
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                  <input
                    type="color"
                    value={ctrl.customValue || activeHex}
                    onChange={(e) => onUpdateTheme({ [ctrl.key]: e.target.value })}
                    className="h-6 w-9 cursor-pointer rounded-md border bg-transparent"
                    style={{ borderColor: 'var(--oryon-border)' }}
                    aria-label={`${ctrl.label} personalizada`}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <span
                      className="inline-block h-3 w-3 rounded-sm border"
                      style={{ backgroundColor: activeHex, borderColor: 'var(--oryon-border)' }}
                    />
                    <span style={{ color: 'var(--oryon-text)' }}>{activeHex}</span>
                    {!ctrl.customValue && (
                      <span style={{ color: 'var(--oryon-text-muted)' }}>(padrão)</span>
                    )}
                  </span>
                  <span
                    className="font-mono-num font-semibold"
                    style={{ color: ctrl.status.contrast >= 4.5 ? '#10B981' : '#F59E0B' }}
                  >
                    Contraste {contrastLabel}
                  </span>
                </div>

                {ctrl.status.adjusted && (
                  <p className="text-[11px] leading-snug" style={{ color: '#F59E0B' }}>
                    Ajustada automaticamente para manter a leitura confortável.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Text Color Preview */}
        <div
          className="rounded-2xl border p-4 sm:p-5 space-y-2"
          style={{
            borderColor: 'var(--oryon-border)',
            backgroundColor: 'var(--oryon-bg)',
          }}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--oryon-text-muted)' }}>
            Pré-visualização de leitura
          </div>
          <h3 className="font-display text-lg font-bold" style={{ color: 'var(--oryon-heading)' }}>
            Aprender um novo idioma abre portas.
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--oryon-text)' }}>
            As tuas frases, perguntas e exercícios usam esta cor principal para garantir uma leitura
            suave durante toda a sessão.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
            <span style={{ color: 'var(--oryon-text-muted)' }}>
              Legenda e apoio visual discretos
            </span>
            <span className="font-semibold" style={{ color: 'var(--oryon-accent-text)' }}>
              Destaque ativo · +25 XP
            </span>
          </div>
        </div>
      </section>

      {/* Audio & Sound Effects */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-5">
        <h2 className="font-display text-base font-bold">Aprendizagem, áudio e efeitos sonoros</h2>

        <div className="space-y-2">
          <span className="text-xs font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
            Idioma de referência
          </span>
          <div className="flex flex-wrap gap-2">
            {REFERENCE_LANGUAGES.map((r) => (
              <button
                key={r.code}
                type="button"
                onClick={() => onSelectReference(r.code)}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer"
                style={{
                  borderColor: referenceLanguage === r.code ? theme.accentColor : 'var(--oryon-border)',
                  backgroundColor:
                    referenceLanguage === r.code
                      ? 'color-mix(in srgb, var(--oryon-accent) 14%, transparent)'
                      : 'transparent',
                }}
              >
                <span>{r.flag}</span>
                <span>{r.label}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span>Velocidade normal da pronúncia (áudio)</span>
            <span className="font-mono-num font-semibold">{theme.audioSpeed.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.65}
            max={1.25}
            step={0.05}
            value={theme.audioSpeed}
            onChange={(e) => onUpdateTheme({ audioSpeed: Number(e.target.value) })}
            className="w-full accent-[var(--oryon-accent)]"
          />
          <p className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
            O botão &ldquo;Lento&rdquo; usa sempre aproximadamente 0,70x mantendo o mesmo áudio.
          </p>
        </label>

        <div
          className="rounded-2xl border p-4 space-y-4"
          style={{
            borderColor: 'var(--oryon-border)',
            backgroundColor: 'var(--oryon-surface-elevated)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {theme.soundEffects ? (
                <Volume2 className="h-4 w-4 shrink-0" style={{ color: 'var(--oryon-accent-text)' }} />
              ) : (
                <VolumeX className="h-4 w-4 shrink-0 opacity-60" />
              )}
              <div>
                <div className="text-xs font-semibold">Efeitos sonoros das respostas</div>
                <div className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                  Independente do áudio de pronúncia e das vozes dos exercícios.
                </div>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <span>{theme.soundEffects ? 'Ativados' : 'Desativados'}</span>
              <input
                type="checkbox"
                checked={theme.soundEffects}
                onChange={(e) => onUpdateTheme({ soundEffects: e.target.checked })}
                className="h-4 w-4 accent-[var(--oryon-accent)]"
              />
            </label>
          </div>

          <label className={`block space-y-1.5 text-xs ${theme.soundEffects ? '' : 'opacity-60'}`}>
            <div className="flex items-center justify-between">
              <span>Volume dos efeitos sonoros</span>
              <span className="font-mono-num font-semibold">
                {Math.round(theme.soundEffectsVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={theme.soundEffectsVolume}
              onChange={(e) => onUpdateTheme({ soundEffectsVolume: Number(e.target.value) })}
              className="w-full accent-[var(--oryon-accent)]"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTestCorrectSound}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
              Testar som correto
            </button>
            <button
              type="button"
              onClick={onTestIncorrectSound}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              <Volume2 className="h-3.5 w-3.5 text-amber-500" />
              Testar som de erro
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center justify-between gap-3 rounded-xl border p-3.5 text-xs font-medium cursor-pointer" style={{ borderColor: 'var(--oryon-border)' }}>
            <span>Mostrar dicas de pronúncia</span>
            <input
              type="checkbox"
              checked={theme.showPronunciationHints}
              onChange={(e) => onUpdateTheme({ showPronunciationHints: e.target.checked })}
              className="h-4 w-4 accent-[var(--oryon-accent)]"
            />
          </label>
          <label className="flex items-start justify-between gap-3 rounded-xl border p-3.5 text-xs font-medium cursor-pointer" style={{ borderColor: 'var(--oryon-border)' }}>
            <span className="space-y-0.5">
              <span className="block">Reduzir / desativar animações</span>
              <span className="block text-[11px] font-normal" style={{ color: 'var(--oryon-text-muted)' }}>
                Desativa movimento de fundo e transições longas (também segue o sistema).
              </span>
            </span>
            <input
              type="checkbox"
              checked={theme.reducedMotion}
              onChange={(e) => onUpdateTheme({ reducedMotion: e.target.checked })}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--oryon-accent)]"
            />
          </label>
        </div>
      </section>

      {/* Local Data Reset */}
      <section className="oryon-surface rounded-2xl border p-6 space-y-3">
        <h2 className="font-display text-base font-bold">Dados locais</h2>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-400 cursor-pointer hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Repor progresso local
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onResetAllProgress();
                setConfirmReset(false);
              }}
              className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Confirmar reposição
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-xl border px-4 py-2 text-xs font-medium cursor-pointer"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              Cancelar
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
