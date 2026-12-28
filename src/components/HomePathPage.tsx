import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookText,
  Flame,
  Gem,
  MessageSquare,
  SlidersHorizontal,
  Users,
  Zap,
} from 'lucide-react';
import type {
  CEFRLevel,
  CollapsePreferences,
  DailyMission,
  LanguageProgress,
  LessonDefinition,
  NavSection,
  PublicLearnerProfile,
  ReferenceLanguageCode,
  UnitDefinition,
  UserProfile,
} from '../types/oryon';
import { findLanguageByVariant } from '../data/languages';
import { computeLessonAccess, getSavedPendingErrorLessonIds } from '../data/progression';
import { LanguageSelector } from './LanguageSelector';
import { LearningPath, type PathCelebrationEvent } from './LearningPath';
import { UserAvatar } from './BadgeArtwork';

interface HomePathPageProps {
  profile: UserProfile;
  activeProgress: LanguageProgress;
  units: UnitDefinition[];
  collapse: CollapsePreferences;
  todayXp: number;
  dailyMissions: DailyMission[];
  unreviewedMistakesCount: number;
  awardedRewardKeys: string[];
  buttonStyle: 'solid' | 'gradient';
  reducedMotion?: boolean;
  friendActivities?: PublicLearnerProfile[];
  pathCelebration?: PathCelebrationEvent | null;
  onSelectTarget: (variantCode: string) => void;
  onSelectReference: (refCode: ReferenceLanguageCode) => void;
  onSelectLevel: (level: CEFRLevel) => void;
  onToggleCollapse: (
    key: 'languageBarCollapsed' | 'levelHeaderCollapsed' | 'levelInfoCollapsed' | 'coursesCollapsed'
  ) => void;
  onToggleUnitCollapse: (unitId: string) => void;
  onOpenLesson: (lesson: LessonDefinition) => void;
  onClaimUnitReward: (unitId: string, unitTitle: string, rewardGems: number) => {
    ok: boolean;
    gemsEarned: number;
  };
  onNavigate: (section: NavSection) => void;
}

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function getTimeGreetingAndSubtitle(
  hour: number,
  dailyGoalReached = false
): { greeting: string; subtitle: string } {
  if (dailyGoalReached) {
    const greeting =
      hour >= 5 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 19 ? 'Boa tarde' : 'Boa noite';
    return {
      greeting,
      subtitle: 'Meta diária concluída — continua ao teu ritmo.',
    };
  }
  if (hour >= 5 && hour < 12) {
    return {
      greeting: 'Bom dia',
      subtitle: 'Um ótimo momento para começar a praticar hoje.',
    };
  }
  if (hour >= 12 && hour < 19) {
    return {
      greeting: 'Boa tarde',
      subtitle: 'Pronto para continuar a tua jornada de aprendizagem?',
    };
  }
  return {
    greeting: 'Boa noite',
    subtitle: 'Pronto para continuar a tua jornada de aprendizagem?',
  };
}

export function resolveGreetingName(name?: string | null, username?: string | null): string {
  const cleanName = (name || '').trim();
  if (cleanName && cleanName !== 'Estudante' && !cleanName.includes('@')) {
    return cleanName.split(/\s+/)[0];
  }
  const cleanUser = (username || '').trim().replace(/^@/, '');
  if (cleanUser && cleanUser.toLowerCase() !== 'estudante' && !cleanUser.includes('@')) {
    return cleanUser;
  }
  return '';
}

export const HomePathPage: React.FC<HomePathPageProps> = ({
  profile,
  activeProgress,
  units,
  collapse,
  todayXp,
  dailyMissions,
  unreviewedMistakesCount,
  awardedRewardKeys,
  buttonStyle,
  reducedMotion = false,
  friendActivities = [],
  pathCelebration = null,
  onSelectTarget,
  onSelectReference,
  onSelectLevel,
  onToggleUnitCollapse,
  onOpenLesson,
  onClaimUnitReward,
  onNavigate,
}) => {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [localHour, setLocalHour] = useState(() => new Date().getHours());

  // Automatically refresh greeting when crossing morning/afternoon/evening in the device's local timezone
  useEffect(() => {
    const syncHour = () => {
      const next = new Date().getHours();
      setLocalHour((prev) => (prev === next ? prev : next));
    };
    const intervalId = window.setInterval(syncHour, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncHour();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const { language, variant } = findLanguageByVariant(profile.activeTargetVariant);
  const pendingLessonIds = getSavedPendingErrorLessonIds(activeProgress.courseKey);
  const { unlockedLessonIds, unlockedUnitIds, currentLessonId, completedSet } = computeLessonAccess(
    units,
    activeProgress.completedLessonIds,
    pendingLessonIds
  );

  const totalLessons = units.reduce((acc, u) => acc + u.lessons.length, 0);
  const doneLessons = units.reduce(
    (acc, u) => acc + u.lessons.filter((l) => completedSet.has(l.id)).length,
    0
  );
  const overallPct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;
  const dailyPct = Math.min(100, Math.round((todayXp / Math.max(1, profile.dailyGoalXp)) * 100));

  const { nextUnit, nextLesson } = useMemo(() => {
    let foundUnit: UnitDefinition | null = null;
    let foundLesson: LessonDefinition | null = null;
    for (const u of units) {
      for (const l of u.lessons) {
        if (l.id === currentLessonId && unlockedLessonIds.has(l.id)) {
          return { nextUnit: u, nextLesson: l };
        }
        if (!foundLesson && unlockedLessonIds.has(l.id) && !completedSet.has(l.id)) {
          foundUnit = u;
          foundLesson = l;
        }
      }
    }
    if (!foundLesson && units.length > 0 && units[0].lessons.length > 0) {
      foundUnit = units[0];
      foundLesson = units[0].lessons[0];
    }
    return { nextUnit: foundUnit, nextLesson: foundLesson };
  }, [units, currentLessonId, unlockedLessonIds, completedSet]);

  const greetingName = resolveGreetingName(profile.name, profile.username);
  const { greeting, subtitle } = getTimeGreetingAndSubtitle(localHour, dailyPct >= 100);

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 pb-28 lg:pb-14">
      {/* Compact Header & Horizontal Stats Strip */}
      <header className="mb-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div
              className="flex flex-wrap items-center gap-2 text-xs font-medium"
              style={{ color: 'var(--oryon-text-muted)' }}
            >
              <span className="text-base leading-none">{variant.flag}</span>
              <span>{variant.label}</span>
              <span aria-hidden="true">·</span>
              <span>Nível {profile.activeLevel}</span>
              {totalLessons > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    {doneLessons}/{totalLessons} lições
                  </span>
                </>
              )}
            </div>
            <h1
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight"
              style={{ color: 'var(--oryon-heading)' }}
            >
              {greetingName ? `${greeting}, ${greetingName}!` : `${greeting}!`}
            </h1>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
              {subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSwitcherOpen((v) => !v)}
              aria-expanded={switcherOpen}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap"
              style={{
                borderColor: 'var(--oryon-border)',
                color: 'var(--oryon-text)',
              }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{switcherOpen ? 'Fechar' : 'Idioma e nível'}</span>
            </button>
          </div>
        </div>

        {/* Compact inline stats (XP, Streak, Coins, Daily Goal) — zero giant cards */}
        <div
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-b pb-4"
          style={{ borderColor: 'var(--oryon-border)' }}
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <div className="inline-flex items-baseline gap-1.5">
              <Zap className="h-4 w-4 self-center shrink-0" style={{ color: 'var(--oryon-accent-text)' }} />
              <span className="font-mono-num font-bold" style={{ color: 'var(--oryon-heading)' }}>
                {profile.totalXp}
              </span>
              <span className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                XP
              </span>
            </div>

            <div className="inline-flex items-baseline gap-1.5">
              <Flame className="h-4 w-4 self-center shrink-0 text-amber-500 oryon-flame-idle" />
              <span className="font-mono-num font-bold" style={{ color: 'var(--oryon-heading)' }}>
                {profile.streakDays}
              </span>
              <span className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                {profile.streakDays === 1 ? 'dia' : 'dias'}
              </span>
            </div>

            <div className="inline-flex items-baseline gap-1.5">
              <Gem className="h-4 w-4 self-center shrink-0 text-sky-400" />
              <span className="font-mono-num font-bold" style={{ color: 'var(--oryon-heading)' }}>
                {profile.gems}
              </span>
              <span className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                moedas
              </span>
            </div>

            <span
              className="text-xs font-mono-num"
              style={{ color: dailyPct >= 100 ? '#10B981' : 'var(--oryon-text-muted)' }}
            >
              Hoje: {todayXp}/{profile.dailyGoalXp} XP
            </span>
          </div>

          <div className="flex items-center gap-3">
            {unreviewedMistakesCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('practice')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer whitespace-nowrap"
                style={{ color: '#F59E0B' }}
              >
                <AlertCircle className="h-3.5 w-3.5" />
                <span>
                  {unreviewedMistakesCount}{' '}
                  {unreviewedMistakesCount === 1 ? 'erro' : 'erros'}
                </span>
              </button>
            )}

            {nextLesson && (
              <button
                type="button"
                onClick={() => onOpenLesson(nextLesson)}
                data-style={buttonStyle}
                className="oryon-btn-primary inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <span>Continuar</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Language & Level Switcher */}
        {switcherOpen && (
          <div
            className="oryon-surface rounded-2xl border p-5 space-y-4"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <LanguageSelector
              targetVariant={profile.activeTargetVariant}
              referenceLanguage={profile.referenceLanguage}
              onSelectTarget={onSelectTarget}
              onSelectReference={onSelectReference}
            />
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
              {LEVELS.map((lvl) => {
                const hasContent = language.availableLevels.includes(lvl);
                const isActive = profile.activeLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onSelectLevel(lvl)}
                    className="rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isActive ? 'var(--oryon-accent-soft)' : 'transparent',
                      color: isActive
                        ? 'var(--oryon-accent-text)'
                        : hasContent
                        ? 'var(--oryon-text)'
                        : 'var(--oryon-text-muted)',
                      opacity: hasContent || isActive ? 1 : 0.5,
                    }}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Dashboard Grid: Winding Learning Path as Hero + Quiet Side Companion Rail on Desktop */}
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_290px] items-start">
        {/* PRIMARY: Adventure Winding Learning Path */}
        <div className="min-w-0">
          {units.length > 0 ? (
            <div className="space-y-6">
              {/* Minimal level progress cue above path */}
              <div className="mx-auto max-w-2xl flex items-center justify-between gap-4 px-1">
                <div className="min-w-0">
                  <div
                    className="text-xs font-medium"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    {nextUnit && nextLesson
                      ? `A seguir: Unidade ${nextUnit.unitNumber} · ${nextLesson.title}`
                      : 'Percurso completo disponível para revisão'}
                  </div>
                </div>
                <span
                  className="font-mono-num text-xs font-bold shrink-0"
                  style={{ color: 'var(--oryon-accent-text)' }}
                >
                  {overallPct}%
                </span>
              </div>

              <LearningPath
                units={units}
                completedSet={completedSet}
                unlockedLessonIds={unlockedLessonIds}
                unlockedUnitIds={unlockedUnitIds}
                currentLessonId={currentLessonId}
                lessonBestAccuracy={activeProgress.lessonBestAccuracy}
                awardedRewardKeys={awardedRewardKeys}
                collapsedUnitIds={collapse.collapsedUnitIds}
                buttonStyle={buttonStyle}
                reducedMotion={reducedMotion}
                celebration={pathCelebration}
                onToggleUnitCollapse={onToggleUnitCollapse}
                onOpenLesson={onOpenLesson}
                onClaimUnitReward={onClaimUnitReward}
              />
            </div>
          ) : (
            <div
              className="oryon-surface mx-auto max-w-xl rounded-3xl border p-8 text-center space-y-4"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              <h2
                className="font-display text-xl font-bold"
                style={{ color: 'var(--oryon-heading)' }}
              >
                {variant.label} ({profile.activeLevel}) em preparação
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                {language.availableLevels.length > 0
                  ? `Escolhe um dos níveis já disponíveis: ${language.availableLevels.join(', ')}.`
                  : 'Explora outro idioma ou pratica conversação no Tutor Chat.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                {language.availableLevels.slice(0, 3).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onSelectLevel(lvl)}
                    data-style={buttonStyle}
                    className="oryon-btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <span>Abrir nível {lvl}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* SECONDARY COMPANION RAIL: Daily Missions, Real Friends Activity & Quick Links */}
        <aside className="space-y-8 xl:sticky xl:top-6">
          {/* Missões diárias */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2
                className="font-display text-sm font-bold tracking-tight"
                style={{ color: 'var(--oryon-heading)' }}
              >
                Missões diárias
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('missions')}
                className="text-xs font-medium hover:underline cursor-pointer"
                style={{ color: 'var(--oryon-accent-text)' }}
              >
                Ver todas
              </button>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--oryon-border)' }}>
              {dailyMissions.slice(0, 3).map((m) => {
                const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
                const done = m.progress >= m.target;
                return (
                  <div
                    key={m.id}
                    className="py-3 first:pt-0.5 space-y-1.5"
                    style={{ borderColor: 'var(--oryon-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium" style={{ color: 'var(--oryon-text)' }}>
                        {m.title}
                      </span>
                      <span
                        className="font-mono-num shrink-0"
                        style={{ color: done ? '#10B981' : 'var(--oryon-text-muted)' }}
                      >
                        {m.progress}/{m.target}
                      </span>
                    </div>
                    <div
                      className="h-1 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--oryon-progress-track)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: done ? '#10B981' : 'var(--oryon-accent)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Atividade real dos amigos */}
          <section
            className="border-t pt-6 space-y-3"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className="font-display text-sm font-bold tracking-tight"
                style={{ color: 'var(--oryon-heading)' }}
              >
                Amigos
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('friends')}
                className="text-xs font-medium hover:underline cursor-pointer"
                style={{ color: 'var(--oryon-accent-text)' }}
              >
                Abrir
              </button>
            </div>

            {friendActivities.length === 0 ? (
              <div className="space-y-2 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                <p className="leading-relaxed">
                  Adiciona amigos para acompanhar o progresso semanal.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('friends')}
                  className="inline-flex items-center gap-1.5 font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--oryon-accent-text)' }}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Encontrar estudantes</span>
                </button>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--oryon-border)' }}>
                {friendActivities.slice(0, 3).map((friend) => (
                  <div
                    key={friend.uid}
                    className="flex items-center gap-2.5 py-2.5 first:pt-0.5"
                    style={{ borderColor: 'var(--oryon-border)' }}
                  >
                    <UserAvatar
                      name={friend.displayName}
                      avatarId={friend.avatarId}
                      frameId={friend.frameId}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate" style={{ color: 'var(--oryon-text)' }}>
                        {friend.displayName}
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--oryon-text-muted)' }}>
                        Liga {friend.leagueTier}
                        {friend.showStreak && friend.streakDays ? ` · ${friend.streakDays}d` : ''}
                      </div>
                    </div>
                    <span
                      className="font-mono-num text-xs font-semibold shrink-0"
                      style={{ color: 'var(--oryon-accent-text)' }}
                    >
                      {friend.weeklyXp} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Atalhos rápidos */}
          <section
            className="border-t pt-5 space-y-1.5"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <button
              type="button"
              onClick={() => onNavigate('dictionary')}
              className="group flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BookText className="h-4 w-4 shrink-0" style={{ color: 'var(--oryon-accent-text)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--oryon-heading)' }}>
                  Dicionário
                </span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-45 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="group flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MessageSquare className="h-4 w-4 shrink-0" style={{ color: 'var(--oryon-accent-text)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--oryon-heading)' }}>
                  Tutor Chat
                </span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-45 transition-transform group-hover:translate-x-0.5" />
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
};
