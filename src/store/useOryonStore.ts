import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Achievement,
  AppNotification,
  CEFRLevel,
  CoinTransaction,
  DailyMission,
  LanguageProgress,
  MistakeRecord,
  NotificationPrefs,
  NotificationType,
  OryonState,
  PrivacySettings,
  ReferenceLanguageCode,
  ShopItem,
  SkillCategory,
  StreakFreezeEvent,
  ThemePreferences,
  TutorMessage,
} from '../types/oryon';
import { getCourseKey } from '../data/languages';
import { getAvailableLevelsForVariant, getCourseUnits } from '../data/curriculum/builder';
import {
  SHOP_ITEMS,
  computeBadges,
  computeLessonAccess,
  computeTrophies,
  countCompletedUnitsAndMasteredCourses,
  getLeagueTier,
  getSavedPendingErrorLessonIds,
  isAvatarOwned,
  isEffectOwned,
  isFrameOwned,
  isShopItemOwned,
} from '../data/progression';
import {
  applyThemePaletteToRoot,
  buildThemePalette,
  normalizeHexColor,
  sanitizeThemePreferences,
} from '../lib/themeEngine';

export { SHOP_ITEMS };

const STORAGE_KEY = 'oryon_platform_state_v2';

export const DEFAULT_THEME: ThemePreferences = {
  mode: 'dark',
  accentColor: '#3B82F6',
  buttonColor: '#3B82F6',
  buttonStyle: 'gradient',
  buttonGradientEnd: '#6366F1',
  backgroundStyle: 'obsidian',
  audioAutoPlay: false,
  audioSpeed: 0.95,
  notificationsEnabled: true,
  reminderTime: '20:00',
  soundEffects: true,
  soundEffectsVolume: 0.55,
  reducedMotion: false,
  showPronunciationHints: true,
};

export const DEFAULT_PRIVACY: PrivacySettings = {
  isPublic: true,
  showStreak: true,
  showXp: true,
  showProgress: true,
  showAchievements: true,
  showLanguages: true,
  allowMessages: true,
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  badges: true,
  trophies: true,
  rewards: true,
  friendRequests: true,
  messages: true,
  friendStudying: true,
  streakRisk: true,
  leagueRank: true,
};

function todayStr(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function addDaysStr(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function diffDaysBetween(olderIso: string, newerIso: string): number {
  const [y1, m1, d1] = olderIso.split('-').map(Number);
  const [y2, m2, d2] = newerIso.split('-').map(Number);
  const a = Date.UTC(y1, m1 - 1, d1);
  const b = Date.UTC(y2, m2 - 1, d2);
  return Math.round((b - a) / 86400000);
}

function emptySkillStats(): Record<SkillCategory, { correct: number; total: number }> {
  return {
    vocabulario: { correct: 0, total: 0 },
    gramatica: { correct: 0, total: 0 },
    leitura: { correct: 0, total: 0 },
    escrita: { correct: 0, total: 0 },
    pronuncia: { correct: 0, total: 0 },
    conversacao: { correct: 0, total: 0 },
    revisao: { correct: 0, total: 0 },
  };
}

export function createEmptyCourseProgress(
  targetVariant: string,
  referenceVariant: ReferenceLanguageCode,
  level: CEFRLevel = 'A1'
): LanguageProgress {
  return {
    courseKey: getCourseKey(targetVariant, referenceVariant),
    targetVariant,
    referenceVariant,
    level,
    completedLessonIds: [],
    learnedWords: [],
    xp: 0,
    correctAnswers: 0,
    totalAnswers: 0,
    skillStats: emptySkillStats(),
  };
}

function createNotification(
  type: NotificationType,
  title: string,
  body: string
): AppNotification {
  return {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    title,
    body,
    read: false,
    createdAt: new Date().toISOString(),
  };
}

function createCoinEntry(
  type: 'earn' | 'spend',
  amount: number,
  reason: string,
  itemId?: string
): CoinTransaction {
  return {
    id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    amount: Math.max(0, Math.round(amount)),
    reason,
    itemId,
    createdAt: new Date().toISOString(),
  };
}

function createInitialState(): OryonState {
  const defaultRef: ReferenceLanguageCode = 'pt-PT';
  const defaultTarget = 'fr-FR';
  const initialKey = getCourseKey(defaultTarget, defaultRef);
  return {
    version: 3,
    profile: {
      id: `user_${Math.random().toString(36).slice(2, 10)}`,
      name: 'Estudante',
      bio: '',
      avatarId: 'orbit',
      frameId: 'none',
      profileEffectId: 'none',
      createdAt: new Date().toISOString(),
      dailyGoalXp: 50,
      referenceLanguage: defaultRef,
      activeTargetVariant: defaultTarget,
      activeLevel: 'A1',
      streakDays: 0,
      longestStreak: 0,
      lastStudyDate: null,
      lastStreakIncrementDate: null,
      protectedDates: [],
      studyDates: [],
      totalXp: 0,
      gems: 100,
      streakFreezes: 0,
      usedStreakFreezes: 0,
      correctedErrorsCount: 0,
      audioExercisesCount: 0,
      unlockedItems: [],
      badgeDates: {},
      trophyDates: {},
      lastLeagueTier: 'Bronze',
      privacy: { ...DEFAULT_PRIVACY },
      notificationPrefs: { ...DEFAULT_NOTIFICATION_PREFS },
    },
    progressByCourse: {
      [initialKey]: createEmptyCourseProgress(defaultTarget, defaultRef, 'A1'),
    },
    mistakes: [],
    sessions: [],
    claimedMissionsByDate: {},
    theme: { ...DEFAULT_THEME },
    collapse: {
      languageBarCollapsed: false,
      levelHeaderCollapsed: false,
      levelInfoCollapsed: false,
      coursesCollapsed: false,
      collapsedUnitIds: [],
    },
    favoriteWords: [],
    tutorHistory: [],
    hiddenCourseKeys: [],
    coinLedger: [createCoinEntry('earn', 100, 'Saldo inicial de boas-vindas')],
    notifications: [],
    awardedRewardKeys: [],
  };
}

function loadState(): OryonState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<OryonState>;
    const base = createInitialState();
    const rawProfile = (parsed.profile || {}) as Record<string, unknown>;
    const { mascot: _legacyMascot, ...cleanProfile } = rawProfile;
    void _legacyMascot;
    const mergedProfile = {
      ...base.profile,
      ...(cleanProfile as Partial<OryonState['profile']>),
      privacy: {
        ...DEFAULT_PRIVACY,
        ...(parsed.profile?.privacy || {}),
      },
      notificationPrefs: {
        ...DEFAULT_NOTIFICATION_PREFS,
        ...(parsed.profile?.notificationPrefs || {}),
      },
      protectedDates: Array.isArray(parsed.profile?.protectedDates)
        ? parsed.profile.protectedDates
        : [],
      studyDates: Array.isArray(parsed.profile?.studyDates) ? parsed.profile.studyDates : [],
      unlockedItems: Array.isArray(parsed.profile?.unlockedItems)
        ? parsed.profile.unlockedItems
        : [],
      badgeDates: parsed.profile?.badgeDates || {},
      trophyDates: parsed.profile?.trophyDates || {},
    };
    return {
      ...base,
      ...parsed,
      version: 3,
      profile: mergedProfile,
      theme: { ...base.theme, ...(parsed.theme || {}) },
      collapse: {
        ...base.collapse,
        ...(parsed.collapse || {}),
        collapsedUnitIds: Array.isArray(parsed.collapse?.collapsedUnitIds)
          ? parsed.collapse.collapsedUnitIds
          : [],
      },
      progressByCourse: parsed.progressByCourse || base.progressByCourse,
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      claimedMissionsByDate: parsed.claimedMissionsByDate || {},
      favoriteWords: Array.isArray(parsed.favoriteWords) ? parsed.favoriteWords : [],
      tutorHistory: Array.isArray(parsed.tutorHistory) ? parsed.tutorHistory : [],
      hiddenCourseKeys: Array.isArray(parsed.hiddenCourseKeys) ? parsed.hiddenCourseKeys : [],
      coinLedger: Array.isArray(parsed.coinLedger) ? parsed.coinLedger : base.coinLedger,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      awardedRewardKeys: Array.isArray(parsed.awardedRewardKeys) ? parsed.awardedRewardKeys : [],
    };
  } catch {
    return createInitialState();
  }
}

export function useOryonStore() {
  const [state, setState] = useState<OryonState>(() => loadState());
  const stateRef = useRef<OryonState>(state);
  stateRef.current = state;
  const [streakFreezeEvent, setStreakFreezeEvent] = useState<StreakFreezeEvent | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded or unavailable; ignore gracefully
    }
  }, [state]);

  // Apply smart coordinated theme CSS variables and dark class globally
  useEffect(() => {
    applyThemePaletteToRoot(state.theme);
  }, [state.theme]);

  // Evaluate streak status & automatic Streak Freeze protection on startup
  useEffect(() => {
    const today = todayStr();
    const last = state.profile.lastStreakIncrementDate || state.profile.lastStudyDate;
    if (!last || state.profile.streakDays <= 0) return;

    const gap = diffDaysBetween(last, today);
    if (gap <= 1) return; // Studied today or yesterday -> streak intact

    // Missed exactly 1 day (gap === 2): check Streak Freeze auto-activation
    const missedDate = addDaysStr(last, 1);
    if (state.profile.protectedDates.includes(missedDate)) {
      return; // Already protected this exact missed day! Never consume twice.
    }

    if (gap === 2 && state.profile.streakFreezes > 0) {
      const remaining = state.profile.streakFreezes - 1;
      const preservedDays = state.profile.streakDays;
      setState((prev) => {
        if (prev.profile.protectedDates.includes(missedDate) || prev.profile.streakFreezes <= 0) {
          return prev;
        }
        const notif = prev.profile.notificationPrefs.rewards
          ? [
              createNotification(
                'reward',
                'Ofensiva protegida automaticamente',
                `Utilizámos 1 proteção para o dia ${missedDate}. A tua ofensiva de ${prev.profile.streakDays} dias foi mantida.`
              ),
            ]
          : [];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            streakFreezes: prev.profile.streakFreezes - 1,
            usedStreakFreezes: prev.profile.usedStreakFreezes + 1,
            protectedDates: [...prev.profile.protectedDates, missedDate].slice(-180),
            lastStudyDate: missedDate,
            lastStreakIncrementDate: missedDate,
          },
          notifications: [...notif, ...prev.notifications].slice(0, 60),
        };
      });
      setStreakFreezeEvent({
        kind: 'used',
        streakDays: preservedDays,
        protectedDate: missedDate,
        remaining,
        id: Date.now(),
      });
    } else if (gap >= 2) {
      // Streak lost (reset to 0 while keeping longestStreak intact)
      setState((prev) => {
        const notif = prev.profile.notificationPrefs.streakRisk
          ? [
              createNotification(
                'streak_risk',
                'Ofensiva reiniciada',
                'Perdeste um dia sem proteção ativa. Completa a tua meta diária hoje para recomeçar!'
              ),
            ]
          : [];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            streakDays: 0,
            longestStreak: Math.max(prev.profile.longestStreak, prev.profile.streakDays),
          },
          notifications: [...notif, ...prev.notifications].slice(0, 60),
        };
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Streak-at-risk reminder (once per day if user has active streak and hasn't hit daily goal)
  useEffect(() => {
    const today = todayStr();
    const todayXpCalc = state.sessions
      .filter((s) => s.date === today)
      .reduce((acc, s) => acc + s.xpEarned, 0);
    const riskKey = `streak_risk_${today}`;
    if (
      state.profile.streakDays > 0 &&
      state.profile.lastStreakIncrementDate !== today &&
      todayXpCalc < state.profile.dailyGoalXp &&
      state.profile.notificationPrefs.streakRisk &&
      !state.awardedRewardKeys.includes(riskKey)
    ) {
      setState((prev) => {
        if (prev.awardedRewardKeys.includes(riskKey)) return prev;
        return {
          ...prev,
          awardedRewardKeys: [...prev.awardedRewardKeys, riskKey].slice(-200),
          notifications: [
            createNotification(
              'streak_risk',
              'A tua ofensiva precisa de ti hoje',
              `Faltam ${Math.max(0, prev.profile.dailyGoalXp - todayXpCalc)} XP para manter a tua ofensiva de ${prev.profile.streakDays} dias.`
            ),
            ...prev.notifications,
          ].slice(0, 60),
        };
      });
    }
  }, [
    state.profile.streakDays,
    state.profile.lastStreakIncrementDate,
    state.profile.dailyGoalXp,
    state.profile.notificationPrefs.streakRisk,
    state.awardedRewardKeys,
    state.sessions,
  ]);

  const activeCourseKey = getCourseKey(
    state.profile.activeTargetVariant,
    state.profile.referenceLanguage
  );

  const activeProgress: LanguageProgress = useMemo(() => {
    return (
      state.progressByCourse[activeCourseKey] ||
      createEmptyCourseProgress(
        state.profile.activeTargetVariant,
        state.profile.referenceLanguage,
        state.profile.activeLevel
      )
    );
  }, [
    state.progressByCourse,
    activeCourseKey,
    state.profile.activeTargetVariant,
    state.profile.referenceLanguage,
    state.profile.activeLevel,
  ]);

  const selectCourse = useCallback((targetVariant: string, level?: CEFRLevel) => {
    setState((prev) => {
      const ref = prev.profile.referenceLanguage;
      const key = getCourseKey(targetVariant, ref);
      const existing = prev.progressByCourse[key];
      const available = getAvailableLevelsForVariant(targetVariant);
      const candidateLevel = level || existing?.level || 'A1';
      const nextLevel =
        available.length > 0 && !available.includes(candidateLevel)
          ? available[0]
          : candidateLevel;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          activeTargetVariant: targetVariant,
          activeLevel: nextLevel,
        },
        progressByCourse: {
          ...prev.progressByCourse,
          [key]: existing
            ? { ...existing, level: nextLevel }
            : createEmptyCourseProgress(targetVariant, ref, nextLevel),
        },
      };
    });
  }, []);

  const setReferenceLanguage = useCallback((refLang: ReferenceLanguageCode) => {
    setState((prev) => {
      const target = prev.profile.activeTargetVariant;
      const key = getCourseKey(target, refLang);
      const existing = prev.progressByCourse[key];
      return {
        ...prev,
        profile: { ...prev.profile, referenceLanguage: refLang },
        progressByCourse: {
          ...prev.progressByCourse,
          [key]:
            existing || createEmptyCourseProgress(target, refLang, prev.profile.activeLevel),
        },
      };
    });
  }, []);

  const setActiveLevel = useCallback((level: CEFRLevel) => {
    setState((prev) => {
      const key = getCourseKey(prev.profile.activeTargetVariant, prev.profile.referenceLanguage);
      const existing =
        prev.progressByCourse[key] ||
        createEmptyCourseProgress(
          prev.profile.activeTargetVariant,
          prev.profile.referenceLanguage,
          level
        );
      return {
        ...prev,
        profile: { ...prev.profile, activeLevel: level },
        progressByCourse: {
          ...prev.progressByCourse,
          [key]: { ...existing, level },
        },
      };
    });
  }, []);

  const completeLesson = useCallback(
    (payload: {
      lessonId: string;
      lessonTitle: string;
      xpEarned: number;
      correctCount: number;
      totalCount: number;
      minutes: number;
      learnedWords: string[];
      skillResults: { skill: SkillCategory; correct: boolean }[];
      newMistakes: Omit<MistakeRecord, 'id' | 'timestamp' | 'reviewed'>[];
      correctedErrors?: number;
      audioExercises?: number;
    }): {
      ok: boolean;
      gemsEarned: number;
      xpEarned?: number;
      newlyCompleted?: boolean;
      newlyUnlockedLessonId?: string | null;
      unitCompletedId?: string | null;
      reason?: string;
    } => {
      let result: {
        ok: boolean;
        gemsEarned: number;
        xpEarned?: number;
        newlyCompleted?: boolean;
        newlyUnlockedLessonId?: string | null;
        unitCompletedId?: string | null;
        reason?: string;
      } = { ok: true, gemsEarned: 0 };
      let freezeUnlockedToEmit: StreakFreezeEvent | null = null;

      setState((prev) => {
        const key = getCourseKey(prev.profile.activeTargetVariant, prev.profile.referenceLanguage);
        const existing =
          prev.progressByCourse[key] ||
          createEmptyCourseProgress(
            prev.profile.activeTargetVariant,
            prev.profile.referenceLanguage,
            prev.profile.activeLevel
          );

        // DATA-LEVEL LOCK VALIDATION: reject completing a locked lesson
        const units = getCourseUnits(
          prev.profile.activeTargetVariant,
          prev.profile.referenceLanguage,
          prev.profile.activeLevel
        );
        const isInCurrentPath = units.some((u) => u.lessons.some((l) => l.id === payload.lessonId));
        if (isInCurrentPath) {
          const access = computeLessonAccess(
            units,
            existing.completedLessonIds,
            getSavedPendingErrorLessonIds(key)
          );
          if (!access.unlockedLessonIds.has(payload.lessonId)) {
            result = {
              ok: false,
              gemsEarned: 0,
              reason: 'Conclui a lição anterior para desbloquear esta atividade.',
            };
            return prev;
          }
        }

        const today = todayStr();
        const nowIso = new Date().toISOString();
        const alreadyDone = existing.completedLessonIds.includes(payload.lessonId);
        const actualXp = alreadyDone ? Math.max(5, Math.round(payload.xpEarned * 0.5)) : payload.xpEarned;
        const gemsEarned = Math.max(5, Math.round(actualXp / 2));
        const sessionAccuracy =
          payload.totalCount > 0
            ? Math.round((payload.correctCount / payload.totalCount) * 100)
            : 100;

        let newlyUnlockedLessonId: string | null = null;
        let unitCompletedId: string | null = null;
        if (!alreadyDone) {
          const containingUnit = units.find((u) =>
            u.lessons.some((l) => l.id === payload.lessonId)
          );
          if (containingUnit) {
            const idx = containingUnit.lessons.findIndex((l) => l.id === payload.lessonId);
            if (idx >= 0 && idx + 1 < containingUnit.lessons.length) {
              newlyUnlockedLessonId = containingUnit.lessons[idx + 1].id;
            }
            const nextDoneSet = new Set([...existing.completedLessonIds, payload.lessonId]);
            if (
              containingUnit.lessons.length > 0 &&
              containingUnit.lessons.every((l) => nextDoneSet.has(l.id))
            ) {
              unitCompletedId = containingUnit.id;
            }
          }
        }

        result = {
          ok: true,
          gemsEarned,
          xpEarned: actualXp,
          newlyCompleted: !alreadyDone,
          newlyUnlockedLessonId,
          unitCompletedId,
        };

        const todayXpBefore = prev.sessions
          .filter((s) => s.date === today)
          .reduce((acc, s) => acc + s.xpEarned, 0);
        const todayXpAfter = todayXpBefore + actualXp;

        // STREAK RULES:
        // Only increment ONCE per day when the daily goal is achieved
        let nextStreak = prev.profile.streakDays;
        let nextLastInc = prev.profile.lastStreakIncrementDate;
        let nextFreezes = prev.profile.streakFreezes;
        const nextAwarded = [...prev.awardedRewardKeys];
        const nextNotifications = [...prev.notifications];

        if (todayXpAfter >= prev.profile.dailyGoalXp && nextLastInc !== today) {
          if (nextLastInc) {
            const gap = diffDaysBetween(nextLastInc, today);
            nextStreak = gap <= 1 ? prev.profile.streakDays + 1 : 1;
          } else {
            nextStreak = 1;
          }
          nextLastInc = today;

          // Milestone reward: grant 1 free Streak Freeze at 7-day and 30-day streak!
          if (
            (nextStreak === 7 || nextStreak === 30 || nextStreak === 60 || nextStreak === 100) &&
            !nextAwarded.includes(`streak_freeze_milestone_${nextStreak}`)
          ) {
            nextFreezes += 1;
            nextAwarded.push(`streak_freeze_milestone_${nextStreak}`);
            freezeUnlockedToEmit = {
              kind: 'unlocked',
              available: nextFreezes,
              sourceLabel: `Recompensa pela ofensiva de ${nextStreak} dias!`,
              id: Date.now(),
            };
            if (prev.profile.notificationPrefs.rewards) {
              nextNotifications.unshift(
                createNotification(
                  'reward',
                  'Proteção de ofensiva desbloqueada!',
                  `Ganhaste 1 proteção de ofensiva por alcançares ${nextStreak} dias consecutivos.`
                )
              );
            }
          }
        }

        const nextLongest = Math.max(prev.profile.longestStreak, nextStreak);
        const nextStudyDates = prev.profile.studyDates.includes(today)
          ? prev.profile.studyDates
          : [...prev.profile.studyDates, today].slice(-180);

        const nextSkillStats = { ...existing.skillStats };
        for (const r of payload.skillResults) {
          const cur = nextSkillStats[r.skill] || { correct: 0, total: 0 };
          nextSkillStats[r.skill] = {
            correct: cur.correct + (r.correct ? 1 : 0),
            total: cur.total + 1,
          };
        }

        const completedIds = alreadyDone
          ? existing.completedLessonIds
          : [...existing.completedLessonIds, payload.lessonId];

        const learnedSet = new Set([...existing.learnedWords, ...payload.learnedWords]);
        const addedMistakes: MistakeRecord[] = payload.newMistakes.map((m, idx) => ({
          ...m,
          id: `mk_${Date.now()}_${idx}`,
          timestamp: nowIso,
          reviewed: false,
        }));

        const sessionLog = {
          id: `sess_${Date.now()}`,
          date: today,
          courseKey: key,
          lessonTitle: payload.lessonTitle,
          xpEarned: actualXp,
          accuracy:
            payload.totalCount > 0
              ? Math.round((payload.correctCount / payload.totalCount) * 100)
              : 100,
          minutes: Math.max(1, payload.minutes),
          exercisesCount: payload.totalCount,
          correctedErrors: payload.correctedErrors || 0,
          audioExercises: payload.audioExercises || 0,
        };

        const prevBestAcc = existing.lessonBestAccuracy?.[payload.lessonId] ?? -1;
        const nextBestAccuracy = {
          ...(existing.lessonBestAccuracy || {}),
          [payload.lessonId]: Math.max(prevBestAcc, sessionAccuracy),
        };

        const nextProgressByCourse = {
          ...prev.progressByCourse,
          [key]: {
            ...existing,
            completedLessonIds: completedIds,
            learnedWords: Array.from(learnedSet),
            xp: existing.xp + actualXp,
            correctAnswers: existing.correctAnswers + payload.correctCount,
            totalAnswers: existing.totalAnswers + payload.totalCount,
            lastLessonId: payload.lessonId,
            lastStudiedAt: nowIso,
            lessonBestAccuracy: nextBestAccuracy,
            skillStats: nextSkillStats,
          },
        };

        const nextTotalXp = prev.profile.totalXp + actualXp;
        const nextCorrectedErrors =
          prev.profile.correctedErrorsCount + (payload.correctedErrors || 0);
        const nextAudioExercises =
          prev.profile.audioExercisesCount + (payload.audioExercises || 0);

        // Evaluate newly unlocked Badges & Trophies with real metrics
        const counts = countCompletedUnitsAndMasteredCourses(nextProgressByCourse);
        const totalLessonsAfter = Object.values(nextProgressByCourse).reduce(
          (acc, p) => acc + p.completedLessonIds.length,
          0
        );
        const totalWordsAfter = Object.values(nextProgressByCourse).reduce(
          (acc, p) => acc + p.learnedWords.length,
          0
        );

        const metrics = {
          totalLessonsCompleted: totalLessonsAfter,
          completedUnitsCount: counts.completedUnitsCount,
          masteredCoursesCount: counts.masteredCoursesCount,
          startedLanguagesCount: counts.startedLanguagesCount,
          totalWordsLearned: totalWordsAfter,
          streakDays: nextStreak,
          longestStreak: nextLongest,
          totalXp: nextTotalXp,
          correctedErrorsCount: nextCorrectedErrors,
          audioExercisesCount: nextAudioExercises,
        };

        const nextBadgeDates = { ...prev.profile.badgeDates };
        const badgesAfter = computeBadges(metrics, nextBadgeDates);
        for (const b of badgesAfter) {
          if (b.unlocked && !nextBadgeDates[b.id]) {
            nextBadgeDates[b.id] = nowIso;
            if (prev.profile.notificationPrefs.badges) {
              nextNotifications.unshift(
                createNotification('badge', `Novo emblema: ${b.title}`, b.description)
              );
            }
          }
        }

        const nextTrophyDates = { ...prev.profile.trophyDates };
        const trophiesAfter = computeTrophies(metrics, nextTrophyDates);
        for (const t of trophiesAfter) {
          if (t.unlocked && !nextTrophyDates[t.id]) {
            nextTrophyDates[t.id] = nowIso;
            if (prev.profile.notificationPrefs.trophies) {
              nextNotifications.unshift(
                createNotification('trophy', `Troféu ${t.tier}: ${t.title}`, t.description)
              );
            }
          }
        }

        // Check league tier promotion
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 6);
        const cutoffStr = cutoff.toISOString().slice(0, 10);
        const nextWeeklyXp =
          prev.sessions
            .filter((s) => s.date >= cutoffStr)
            .reduce((acc, s) => acc + s.xpEarned, 0) + actualXp;
        const nextTier = getLeagueTier(nextWeeklyXp).name;
        const tierOrder = ['Bronze', 'Prata', 'Ouro', 'Safira', 'Rubi', 'Diamante'];
        if (tierOrder.indexOf(nextTier) > tierOrder.indexOf(prev.profile.lastLeagueTier)) {
          if (prev.profile.notificationPrefs.leagueRank) {
            nextNotifications.unshift(
              createNotification(
                'league_rank',
                `Subiste à Liga ${nextTier}!`,
                `Excelente progresso semanal com ${nextWeeklyXp} XP.`
              )
            );
          }
        }

        const nextCoinLedger = [
          createCoinEntry(
            'earn',
            gemsEarned,
            `${alreadyDone ? 'Revisão' : 'Lição concluída'}: ${payload.lessonTitle}`
          ),
          ...prev.coinLedger,
        ].slice(0, 200);

        return {
          ...prev,
          profile: {
            ...prev.profile,
            totalXp: nextTotalXp,
            gems: prev.profile.gems + gemsEarned,
            streakDays: nextStreak,
            longestStreak: nextLongest,
            lastStudyDate: today,
            lastStreakIncrementDate: nextLastInc,
            studyDates: nextStudyDates,
            streakFreezes: nextFreezes,
            correctedErrorsCount: nextCorrectedErrors,
            audioExercisesCount: nextAudioExercises,
            badgeDates: nextBadgeDates,
            trophyDates: nextTrophyDates,
            lastLeagueTier:
              tierOrder.indexOf(nextTier) > tierOrder.indexOf(prev.profile.lastLeagueTier)
                ? nextTier
                : prev.profile.lastLeagueTier,
          },
          progressByCourse: nextProgressByCourse,
          mistakes: [...addedMistakes, ...prev.mistakes].slice(0, 150),
          sessions: [sessionLog, ...prev.sessions].slice(0, 200),
          coinLedger: nextCoinLedger,
          notifications: nextNotifications.slice(0, 60),
          awardedRewardKeys: nextAwarded.slice(-200),
        };
      });

      if (freezeUnlockedToEmit) {
        setStreakFreezeEvent(freezeUnlockedToEmit);
      }

      return result;
    },
    []
  );

  const markMistakeReviewed = useCallback((mistakeId: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === mistakeId ? { ...m, reviewed: true } : m)),
    }));
  }, []);

  const clearReviewedMistakes = useCallback(() => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => !m.reviewed),
    }));
  }, []);

  const updateProfile = useCallback(
    (
      patch: Partial<
        Pick<OryonState['profile'], 'name' | 'bio' | 'dailyGoalXp' | 'username' | 'usernameChangedAt'>
      >
    ) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    []
  );

  const equipCustomization = useCallback(
    (
      patch: Partial<Pick<OryonState['profile'], 'avatarId' | 'frameId' | 'profileEffectId'>>
    ): { ok: boolean; reason?: string; nextProfile?: OryonState['profile'] } => {
      const current = stateRef.current;
      const owned = current.profile.unlockedItems;
      if (patch.avatarId && !isAvatarOwned(patch.avatarId, owned)) {
        return { ok: false, reason: 'Precisas de desbloquear este avatar na loja primeiro.' };
      }
      if (patch.frameId && !isFrameOwned(patch.frameId, owned)) {
        return { ok: false, reason: 'Precisas de desbloquear esta moldura na loja primeiro.' };
      }
      if (patch.profileEffectId && !isEffectOwned(patch.profileEffectId, owned)) {
        return { ok: false, reason: 'Precisas de desbloquear este efeito na loja primeiro.' };
      }
      const nextProfile: OryonState['profile'] = { ...current.profile, ...patch };
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      return { ok: true, nextProfile };
    },
    []
  );

  const claimUnitReward = useCallback(
    (unitId: string, unitTitle: string, rewardGems = 25): { ok: boolean; gemsEarned: number } => {
      let result = { ok: false, gemsEarned: 0 };
      const rewardKey = `unit_reward_${unitId}`;
      setState((prev) => {
        if (prev.awardedRewardKeys.includes(rewardKey)) return prev;
        const units = getCourseUnits(
          prev.profile.activeTargetVariant,
          prev.profile.referenceLanguage,
          prev.profile.activeLevel
        );
        const unit = units.find((u) => u.id === unitId);
        if (!unit || unit.lessons.length === 0) return prev;
        const key = getCourseKey(prev.profile.activeTargetVariant, prev.profile.referenceLanguage);
        const prog = prev.progressByCourse[key];
        const doneSet = new Set(prog?.completedLessonIds || []);
        const allDone = unit.lessons.every((l) => doneSet.has(l.id));
        if (!allDone) return prev;

        const safeGems = Math.max(5, Math.min(100, Math.round(rewardGems)));
        result = { ok: true, gemsEarned: safeGems };
        const notif = prev.profile.notificationPrefs.rewards
          ? [
              createNotification(
                'reward',
                `Recompensa da unidade: ${unitTitle}`,
                `Ganhaste +${safeGems} moedas por concluíres todas as lições desta unidade.`
              ),
            ]
          : [];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            gems: prev.profile.gems + safeGems,
          },
          awardedRewardKeys: [...prev.awardedRewardKeys, rewardKey],
          coinLedger: [
            createCoinEntry('earn', safeGems, `Unidade concluída: ${unitTitle}`),
            ...prev.coinLedger,
          ].slice(0, 200),
          notifications: [...notif, ...prev.notifications].slice(0, 60),
        };
      });
      return result;
    },
    []
  );

  const updatePrivacy = useCallback((patch: Partial<PrivacySettings>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        privacy: { ...prev.profile.privacy, ...patch },
      },
    }));
  }, []);

  const updateNotificationPrefs = useCallback((patch: Partial<NotificationPrefs>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        notificationPrefs: { ...prev.profile.notificationPrefs, ...patch },
      },
    }));
  }, []);

  const markLocalNotificationRead = useCallback((notifId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notifId ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllLocalNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const deleteLocalNotification = useCallback((notifId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== notifId),
    }));
  }, []);

  const updateTheme = useCallback((patch: Partial<ThemePreferences>) => {
    setState((prev) => {
      const merged = { ...prev.theme, ...patch };
      const normalizedAccent = normalizeHexColor(merged.accentColor, DEFAULT_THEME.accentColor);
      const palette = buildThemePalette({
        mode: merged.mode,
        accentColor: normalizedAccent,
        backgroundStyle: merged.backgroundStyle,
      });
      const nextEquippedAccent =
        patch.accentColor !== undefined
          ? SHOP_ITEMS.find(
              (it) =>
                it.actionType === 'accent' &&
                it.accentValue &&
                it.accentValue.toLowerCase() === normalizedAccent.toLowerCase() &&
                prev.profile.unlockedItems.includes(it.id)
            )?.id || ''
          : prev.profile.equippedAccentId;
      return {
        ...prev,
        profile:
          nextEquippedAccent !== prev.profile.equippedAccentId
            ? { ...prev.profile, equippedAccentId: nextEquippedAccent }
            : prev.profile,
        theme: {
          ...merged,
          accentColor: normalizedAccent,
          buttonColor: normalizedAccent,
          buttonGradientEnd: palette.accentSecondary,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const applyCloudTheme = useCallback((cloudTheme: unknown, cloudUpdatedAt?: string) => {
    setState((prev) => {
      if (!cloudTheme || typeof cloudTheme !== 'object') return prev;
      const sanitized = sanitizeThemePreferences(
        { ...(cloudTheme as Record<string, unknown>), updatedAt: cloudUpdatedAt || (cloudTheme as { updatedAt?: string }).updatedAt },
        DEFAULT_THEME
      );
      const localTs = prev.theme.updatedAt ? Date.parse(prev.theme.updatedAt) : 0;
      const cloudTs = sanitized.updatedAt ? Date.parse(sanitized.updatedAt) : 0;
      // Preserve newer local offline edits; otherwise apply cloud preference
      if (localTs > 0 && cloudTs > 0 && localTs > cloudTs) {
        return prev;
      }
      if (localTs > 0 && cloudTs === 0) {
        return prev;
      }
      return {
        ...prev,
        theme: sanitized,
      };
    });
  }, []);

  const applyCloudUserData = useCallback(
    (
      cloud: {
        displayName?: string;
        username?: string;
        bio?: string;
        dailyGoalXp?: number;
        avatarId?: string;
        frameId?: string;
        profileEffectId?: string;
        equippedAccentId?: string;
        unlockedItems?: string[];
        gems?: number;
        streakDays?: number;
        longestStreak?: number;
        lastStudyDate?: string;
        streakFreezes?: number;
        usedStreakFreezes?: number;
        protectedDates?: string[];
        studyDates?: string[];
        totalXp?: number;
        theme?: Partial<ThemePreferences>;
        themeUpdatedAt?: string;
      },
      cloudLedger?: CoinTransaction[]
    ) => {
      setState((prev) => {
        const mergedUnlocked = Array.from(
          new Set([
            ...prev.profile.unlockedItems,
            ...(Array.isArray(cloud.unlockedItems) ? cloud.unlockedItems : []),
          ])
        );
        const mergedStudyDates = Array.from(
          new Set([
            ...prev.profile.studyDates,
            ...(Array.isArray(cloud.studyDates) ? cloud.studyDates : []),
          ])
        ).sort();
        const mergedProtectedDates = Array.from(
          new Set([
            ...prev.profile.protectedDates,
            ...(Array.isArray(cloud.protectedDates) ? cloud.protectedDates : []),
          ])
        ).sort();

        // Respect cloud economy/inventory strictly so cross-device logins show real server state
        const nextAvatarId =
          cloud.avatarId && isAvatarOwned(cloud.avatarId, mergedUnlocked)
            ? cloud.avatarId
            : prev.profile.avatarId;
        const nextFrameId =
          cloud.frameId && isFrameOwned(cloud.frameId, mergedUnlocked)
            ? cloud.frameId
            : prev.profile.frameId;
        const nextEffectId =
          cloud.profileEffectId && isEffectOwned(cloud.profileEffectId, mergedUnlocked)
            ? cloud.profileEffectId
            : prev.profile.profileEffectId;
        const nextEquippedAccentId =
          cloud.equippedAccentId && mergedUnlocked.includes(cloud.equippedAccentId)
            ? cloud.equippedAccentId
            : prev.profile.equippedAccentId;

        const nextGems =
          typeof cloud.gems === 'number' && Number.isFinite(cloud.gems)
            ? Math.max(0, Math.round(cloud.gems))
            : prev.profile.gems;
        const nextFreezes =
          typeof cloud.streakFreezes === 'number' && Number.isFinite(cloud.streakFreezes)
            ? Math.max(0, Math.round(cloud.streakFreezes))
            : prev.profile.streakFreezes;
        const nextUsedFreezes =
          typeof cloud.usedStreakFreezes === 'number' && Number.isFinite(cloud.usedStreakFreezes)
            ? Math.max(prev.profile.usedStreakFreezes, Math.round(cloud.usedStreakFreezes))
            : prev.profile.usedStreakFreezes;

        const nextName =
          cloud.displayName &&
          cloud.displayName.trim() &&
          (!prev.profile.name || prev.profile.name.trim() === 'Estudante')
            ? cloud.displayName.trim()
            : prev.profile.name;

        let nextTheme = prev.theme;
        if (cloud.theme && typeof cloud.theme === 'object') {
          const sanitized = sanitizeThemePreferences(
            {
              ...(cloud.theme as Record<string, unknown>),
              updatedAt: cloud.themeUpdatedAt || cloud.theme.updatedAt,
            },
            DEFAULT_THEME
          );
          const localTs = prev.theme.updatedAt ? Date.parse(prev.theme.updatedAt) : 0;
          const cloudTs = sanitized.updatedAt ? Date.parse(sanitized.updatedAt) : 0;
          if (!(localTs > 0 && cloudTs > 0 && localTs > cloudTs)) {
            nextTheme = sanitized;
          }
        }

        // Merge cloud coin ledger cleanly with local entries (avoiding duplicates)
        let nextLedger = prev.coinLedger;
        if (Array.isArray(cloudLedger) && cloudLedger.length > 0) {
          const seen = new Set(
            prev.coinLedger.map(
              (e) => `${e.type}_${e.amount}_${e.reason}_${e.itemId || ''}_${e.createdAt.slice(0, 16)}`
            )
          );
          const additions = cloudLedger.filter(
            (e) =>
              !seen.has(
                `${e.type}_${e.amount}_${e.reason}_${e.itemId || ''}_${e.createdAt.slice(0, 16)}`
              )
          );
          if (additions.length > 0) {
            nextLedger = [...additions, ...prev.coinLedger]
              .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
              .slice(0, 200);
          }
        }

        return {
          ...prev,
          theme: nextTheme,
          coinLedger: nextLedger,
          profile: {
            ...prev.profile,
            name: nextName,
            username: cloud.username || prev.profile.username,
            bio: prev.profile.bio || cloud.bio || '',
            dailyGoalXp:
              typeof cloud.dailyGoalXp === 'number' && prev.profile.totalXp === 0
                ? Math.max(10, Math.min(500, cloud.dailyGoalXp))
                : prev.profile.dailyGoalXp,
            avatarId: nextAvatarId,
            frameId: nextFrameId,
            profileEffectId: nextEffectId,
            equippedAccentId: nextEquippedAccentId,
            unlockedItems: mergedUnlocked,
            gems: nextGems,
            streakDays:
              typeof cloud.streakDays === 'number' && cloud.streakDays > prev.profile.streakDays
                ? Math.round(cloud.streakDays)
                : prev.profile.streakDays,
            longestStreak:
              typeof cloud.longestStreak === 'number'
                ? Math.max(prev.profile.longestStreak, Math.round(cloud.longestStreak))
                : prev.profile.longestStreak,
            lastStudyDate: prev.profile.lastStudyDate || cloud.lastStudyDate || null,
            streakFreezes: nextFreezes,
            usedStreakFreezes: nextUsedFreezes,
            protectedDates: mergedProtectedDates,
            studyDates: mergedStudyDates,
          },
        };
      });
    },
    []
  );

  const resetTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: { ...DEFAULT_THEME, updatedAt: new Date().toISOString() },
      profile: { ...prev.profile, equippedAccentId: '' },
    }));
  }, []);

  const toggleCollapse = useCallback(
    (
      key:
        | 'languageBarCollapsed'
        | 'levelHeaderCollapsed'
        | 'levelInfoCollapsed'
        | 'coursesCollapsed'
    ) => {
      setState((prev) => ({
        ...prev,
        collapse: { ...prev.collapse, [key]: !prev.collapse[key] },
      }));
    },
    []
  );

  const toggleUnitCollapse = useCallback((unitId: string) => {
    setState((prev) => {
      const exists = prev.collapse.collapsedUnitIds.includes(unitId);
      const next = exists
        ? prev.collapse.collapsedUnitIds.filter((id) => id !== unitId)
        : [...prev.collapse.collapsedUnitIds, unitId];
      return {
        ...prev,
        collapse: { ...prev.collapse, collapsedUnitIds: next },
      };
    });
  }, []);

  const toggleFavoriteWord = useCallback((wordId: string) => {
    setState((prev) => {
      const exists = prev.favoriteWords.includes(wordId);
      return {
        ...prev,
        favoriteWords: exists
          ? prev.favoriteWords.filter((id) => id !== wordId)
          : [...prev.favoriteWords, wordId],
      };
    });
  }, []);

  const toggleHiddenCourse = useCallback((courseKey: string) => {
    setState((prev) => {
      const exists = prev.hiddenCourseKeys.includes(courseKey);
      return {
        ...prev,
        hiddenCourseKeys: exists
          ? prev.hiddenCourseKeys.filter((k) => k !== courseKey)
          : [...prev.hiddenCourseKeys, courseKey],
      };
    });
  }, []);

  const claimMission = useCallback((mission: DailyMission) => {
    if (mission.claimed || mission.progress < mission.target) return;
    const today = todayStr();
    setState((prev) => {
      const claimedToday = prev.claimedMissionsByDate[today] || [];
      if (claimedToday.includes(mission.id)) return prev;
      const notif = prev.profile.notificationPrefs.rewards
        ? [
            createNotification(
              'reward',
              'Recompensa de missão recebida',
              `+${mission.rewardXp} XP e +${mission.rewardGems} moedas por "${mission.title}".`
            ),
          ]
        : [];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          totalXp: prev.profile.totalXp + mission.rewardXp,
          gems: prev.profile.gems + mission.rewardGems,
        },
        claimedMissionsByDate: {
          ...prev.claimedMissionsByDate,
          [today]: [...claimedToday, mission.id],
        },
        coinLedger: [
          createCoinEntry('earn', mission.rewardGems, `Missão diária: ${mission.title}`),
          ...prev.coinLedger,
        ].slice(0, 200),
        notifications: [...notif, ...prev.notifications].slice(0, 60),
      };
    });
  }, []);

  const equipShopItem = useCallback(
    (
      item: ShopItem
    ): {
      ok: boolean;
      reason?: string;
      nextProfile?: OryonState['profile'];
      nextTheme?: ThemePreferences;
    } => {
      const current = stateRef.current;
      if (item.actionType === 'freeze') {
        return { ok: false, reason: 'Usa o botão "Utilizar" para ativar a proteção de ofensiva.' };
      }
      if (!isShopItemOwned(item, current.profile.unlockedItems)) {
        return {
          ok: false,
          reason: 'Ainda não adquiriste este artigo. Compra-o na loja antes de o equipar.',
        };
      }

      const nowIso = new Date().toISOString();
      const nextTheme: ThemePreferences =
        item.actionType === 'accent' && item.accentValue
          ? (() => {
              const accent = normalizeHexColor(item.accentValue, current.theme.accentColor);
              const palette = buildThemePalette({
                mode: current.theme.mode,
                accentColor: accent,
                backgroundStyle: current.theme.backgroundStyle,
              });
              return {
                ...current.theme,
                accentColor: accent,
                buttonColor: accent,
                buttonGradientEnd: palette.accentSecondary,
                updatedAt: nowIso,
              };
            })()
          : current.theme;

      const nextProfile: OryonState['profile'] = {
        ...current.profile,
        avatarId:
          item.actionType === 'avatar' && item.previewValue
            ? item.previewValue
            : current.profile.avatarId,
        frameId:
          item.actionType === 'frame' && item.previewValue
            ? item.previewValue
            : current.profile.frameId,
        profileEffectId:
          item.actionType === 'effect' && item.previewValue
            ? item.previewValue
            : current.profile.profileEffectId,
        equippedAccentId:
          item.actionType === 'accent' ? item.id : current.profile.equippedAccentId,
      };

      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          avatarId: nextProfile.avatarId,
          frameId: nextProfile.frameId,
          profileEffectId: nextProfile.profileEffectId,
          equippedAccentId: nextProfile.equippedAccentId,
        },
        theme: item.actionType === 'accent' ? nextTheme : prev.theme,
      }));

      return { ok: true, nextProfile, nextTheme };
    },
    []
  );

  const useStreakFreezeNow = useCallback((): {
    ok: boolean;
    reason?: string;
    protectedDate?: string;
    nextProfile?: OryonState['profile'];
  } => {
    const current = stateRef.current;
    const today = todayStr();
    if (current.profile.streakFreezes <= 0) {
      return {
        ok: false,
        reason: 'Não tens proteções disponíveis. Adquire uma na Loja com as tuas moedas.',
      };
    }
    if (current.profile.protectedDates.includes(today)) {
      return { ok: false, reason: 'A proteção de ofensiva já está ativa para hoje.' };
    }
    if (current.profile.studyDates.includes(today)) {
      return {
        ok: false,
        reason:
          'Já estudaste hoje — a tua ofensiva de hoje já está garantida! A proteção será ativada automaticamente se falhares um dia.',
      };
    }

    const nextAvailable = current.profile.streakFreezes - 1;
    const nextUsed = current.profile.usedStreakFreezes + 1;
    const nextProtected = [...current.profile.protectedDates, today];
    const nextProfile: OryonState['profile'] = {
      ...current.profile,
      streakFreezes: nextAvailable,
      usedStreakFreezes: nextUsed,
      protectedDates: nextProtected,
      lastStreakIncrementDate: today,
    };

    setState((prev) => {
      if (prev.profile.streakFreezes <= 0 || prev.profile.protectedDates.includes(today)) {
        return prev;
      }
      const notif = prev.profile.notificationPrefs.rewards
        ? [
            createNotification(
              'reward',
              'Proteção de ofensiva ativada',
              `O dia de hoje (${today}) está protegido. A tua ofensiva permanece segura.`
            ),
          ]
        : [];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          streakFreezes: prev.profile.streakFreezes - 1,
          usedStreakFreezes: prev.profile.usedStreakFreezes + 1,
          protectedDates: [...prev.profile.protectedDates, today],
          lastStreakIncrementDate: today,
        },
        notifications: [...notif, ...prev.notifications].slice(0, 60),
      };
    });

    setStreakFreezeEvent({
      kind: 'used',
      streakDays: current.profile.streakDays,
      protectedDate: today,
      remaining: nextAvailable,
      id: Date.now(),
    });

    return { ok: true, protectedDate: today, nextProfile };
  }, []);

  const buyShopItem = useCallback(
    (
      item: ShopItem
    ): {
      ok: boolean;
      reason?: string;
      appliedOnly?: boolean;
      coinsSpent?: number;
      nextProfile?: OryonState['profile'];
      nextTheme?: ThemePreferences;
    } => {
      const current = stateRef.current;
      const alreadyOwned = isShopItemOwned(item, current.profile.unlockedItems);

      // Re-equipping an already owned non-consumable costs 0 coins and never duplicates purchase
      if (alreadyOwned) {
        const eq = equipShopItem(item);
        return { ...eq, appliedOnly: true, coinsSpent: 0 };
      }

      if (current.profile.gems < item.costGems) {
        return {
          ok: false,
          reason: 'Moedas insuficientes. Continua a aprender para ganhar mais.',
        };
      }

      const nowIso = new Date().toISOString();
      const nextFreezes =
        item.actionType === 'freeze'
          ? current.profile.streakFreezes + 1
          : current.profile.streakFreezes;
      const nextUnlocked =
        item.actionType === 'freeze'
          ? current.profile.unlockedItems
          : current.profile.unlockedItems.includes(item.id)
          ? current.profile.unlockedItems
          : [...current.profile.unlockedItems, item.id];

      const nextTheme: ThemePreferences =
        item.actionType === 'accent' && item.accentValue
          ? (() => {
              const accent = normalizeHexColor(item.accentValue, current.theme.accentColor);
              const palette = buildThemePalette({
                mode: current.theme.mode,
                accentColor: accent,
                backgroundStyle: current.theme.backgroundStyle,
              });
              return {
                ...current.theme,
                accentColor: accent,
                buttonColor: accent,
                buttonGradientEnd: palette.accentSecondary,
                updatedAt: nowIso,
              };
            })()
          : current.theme;

      const nextProfile: OryonState['profile'] = {
        ...current.profile,
        gems: current.profile.gems - item.costGems,
        streakFreezes: nextFreezes,
        unlockedItems: nextUnlocked,
        avatarId:
          item.actionType === 'avatar' && item.previewValue
            ? item.previewValue
            : current.profile.avatarId,
        frameId:
          item.actionType === 'frame' && item.previewValue
            ? item.previewValue
            : current.profile.frameId,
        profileEffectId:
          item.actionType === 'effect' && item.previewValue
            ? item.previewValue
            : current.profile.profileEffectId,
        equippedAccentId:
          item.actionType === 'accent' ? item.id : current.profile.equippedAccentId,
      };

      setState((prev) => {
        if (prev.profile.gems < item.costGems) return prev;
        if (item.actionType !== 'freeze' && prev.profile.unlockedItems.includes(item.id)) {
          return prev;
        }
        const notif = prev.profile.notificationPrefs.rewards
          ? [
              createNotification(
                'reward',
                item.actionType === 'freeze'
                  ? 'Proteção de ofensiva adquirida!'
                  : `Artigo adquirido: ${item.title}`,
                `Descontadas ${item.costGems} moedas. Já disponível no teu inventário.`
              ),
            ]
          : [];
        return {
          ...prev,
          profile: {
            ...prev.profile,
            gems: prev.profile.gems - item.costGems,
            streakFreezes:
              item.actionType === 'freeze'
                ? prev.profile.streakFreezes + 1
                : prev.profile.streakFreezes,
            unlockedItems:
              item.actionType === 'freeze'
                ? prev.profile.unlockedItems
                : prev.profile.unlockedItems.includes(item.id)
                ? prev.profile.unlockedItems
                : [...prev.profile.unlockedItems, item.id],
            avatarId: nextProfile.avatarId,
            frameId: nextProfile.frameId,
            profileEffectId: nextProfile.profileEffectId,
            equippedAccentId: nextProfile.equippedAccentId,
          },
          theme: item.actionType === 'accent' ? nextTheme : prev.theme,
          coinLedger: [
            createCoinEntry('spend', item.costGems, `Loja: ${item.title}`, item.id),
            ...prev.coinLedger,
          ].slice(0, 200),
          notifications: [...notif, ...prev.notifications].slice(0, 60),
        };
      });

      if (item.actionType === 'freeze') {
        setStreakFreezeEvent({
          kind: 'unlocked',
          available: nextFreezes,
          sourceLabel: 'Obtida na Loja de recompensas!',
          id: Date.now(),
        });
      }

      return {
        ok: true,
        appliedOnly: false,
        coinsSpent: item.costGems,
        nextProfile,
        nextTheme,
      };
    },
    [equipShopItem]
  );

  const addTutorMessage = useCallback((msg: TutorMessage) => {
    setState((prev) => ({
      ...prev,
      tutorHistory: [...prev.tutorHistory, msg].slice(-80),
    }));
  }, []);

  const clearTutorHistory = useCallback(() => {
    setState((prev) => ({ ...prev, tutorHistory: [] }));
  }, []);

  const clearStreakFreezeEvent = useCallback(() => {
    setStreakFreezeEvent(null);
  }, []);

  const resetAllProgress = useCallback(() => {
    const fresh = createInitialState();
    fresh.theme = state.theme;
    fresh.profile.name = state.profile.name;
    setState(fresh);
  }, [state.theme, state.profile.name]);

  // Derived daily missions from real sessions
  const today = todayStr();
  const todaySessions = useMemo(
    () => state.sessions.filter((s) => s.date === today),
    [state.sessions, today]
  );
  const todayXp = todaySessions.reduce((acc, s) => acc + s.xpEarned, 0);
  const todayLessons = todaySessions.length;
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.minutes, 0);
  const todayCorrect = todaySessions.reduce(
    (acc, s) => acc + Math.round((s.accuracy / 100) * s.exercisesCount),
    0
  );
  const claimedToday = state.claimedMissionsByDate[today] || [];

  const dailyMissions: DailyMission[] = useMemo(
    () => [
      {
        id: 'm_xp',
        title: `Ganhar ${state.profile.dailyGoalXp} XP hoje`,
        description: 'Completa lições ou prática livre para manter a tua ofensiva.',
        target: state.profile.dailyGoalXp,
        progress: Math.min(todayXp, state.profile.dailyGoalXp),
        rewardXp: 15,
        rewardGems: 15,
        unit: 'XP',
        claimed: claimedToday.includes('m_xp'),
      },
      {
        id: 'm_lessons',
        title: 'Completar 2 lições',
        description: 'Avança no teu percurso vertical de aprendizagem.',
        target: 2,
        progress: Math.min(todayLessons, 2),
        rewardXp: 20,
        rewardGems: 20,
        unit: 'lições',
        claimed: claimedToday.includes('m_lessons'),
      },
      {
        id: 'm_minutes',
        title: 'Estudar durante 15 minutos',
        description: 'Mantém constância diária sem pressa.',
        target: 15,
        progress: Math.min(todayMinutes, 15),
        rewardXp: 15,
        rewardGems: 15,
        unit: 'min',
        claimed: claimedToday.includes('m_minutes'),
      },
      {
        id: 'm_correct',
        title: 'Acertar 10 exercícios',
        description: 'Aumenta a precisão nas respostas do dia.',
        target: 10,
        progress: Math.min(todayCorrect, 10),
        rewardXp: 15,
        rewardGems: 10,
        unit: 'acertos',
        claimed: claimedToday.includes('m_correct'),
      },
    ],
    [state.profile.dailyGoalXp, todayXp, todayLessons, todayMinutes, todayCorrect, claimedToday]
  );

  // Real derived totals
  const totalLessonsCompleted = useMemo(
    () =>
      Object.values(state.progressByCourse).reduce(
        (acc, p) => acc + p.completedLessonIds.length,
        0
      ),
    [state.progressByCourse]
  );
  const totalWordsLearned = useMemo(
    () =>
      Object.values(state.progressByCourse).reduce((acc, p) => acc + p.learnedWords.length, 0),
    [state.progressByCourse]
  );

  const unitCounts = useMemo(
    () => countCompletedUnitsAndMasteredCourses(state.progressByCourse),
    [state.progressByCourse]
  );

  const metrics = useMemo(
    () => ({
      totalLessonsCompleted,
      completedUnitsCount: unitCounts.completedUnitsCount,
      masteredCoursesCount: unitCounts.masteredCoursesCount,
      startedLanguagesCount: unitCounts.startedLanguagesCount,
      totalWordsLearned,
      streakDays: state.profile.streakDays,
      longestStreak: state.profile.longestStreak,
      totalXp: state.profile.totalXp,
      correctedErrorsCount: state.profile.correctedErrorsCount,
      audioExercisesCount: state.profile.audioExercisesCount,
    }),
    [
      totalLessonsCompleted,
      unitCounts,
      totalWordsLearned,
      state.profile.streakDays,
      state.profile.longestStreak,
      state.profile.totalXp,
      state.profile.correctedErrorsCount,
      state.profile.audioExercisesCount,
    ]
  );

  const badges = useMemo(
    () => computeBadges(metrics, state.profile.badgeDates),
    [metrics, state.profile.badgeDates]
  );

  const trophies = useMemo(
    () => computeTrophies(metrics, state.profile.trophyDates),
    [metrics, state.profile.trophyDates]
  );

  const achievements: Achievement[] = useMemo(
    () => [
      ...badges.map((b) => ({
        id: b.id,
        title: b.title,
        description: b.description,
        unlocked: b.unlocked,
        progress: b.progress,
        target: b.target,
        category: 'Emblema',
      })),
    ],
    [badges]
  );

  // Weekly XP (last 7 days) from real sessions
  const weeklyXp = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    return state.sessions
      .filter((s) => s.date >= cutoffStr)
      .reduce((acc, s) => acc + s.xpEarned, 0);
  }, [state.sessions]);

  const leagueTier = useMemo(() => getLeagueTier(weeklyXp), [weeklyXp]);

  return {
    state,
    activeCourseKey,
    activeProgress,
    todayXp,
    weeklyXp,
    leagueTier,
    dailyMissions,
    achievements,
    badges,
    trophies,
    totalLessonsCompleted,
    totalWordsLearned,
    completedUnitsCount: unitCounts.completedUnitsCount,
    startedLanguagesCount: unitCounts.startedLanguagesCount,
    streakFreezeEvent,
    clearStreakFreezeEvent,
    selectCourse,
    setReferenceLanguage,
    setActiveLevel,
    completeLesson,
    markMistakeReviewed,
    clearReviewedMistakes,
    updateProfile,
    equipCustomization,
    claimUnitReward,
    updatePrivacy,
    updateNotificationPrefs,
    markLocalNotificationRead,
    markAllLocalNotificationsRead,
    deleteLocalNotification,
    updateTheme,
    applyCloudTheme,
    applyCloudUserData,
    resetTheme,
    toggleCollapse,
    toggleUnitCollapse,
    toggleFavoriteWord,
    toggleHiddenCourse,
    claimMission,
    buyShopItem,
    equipShopItem,
    useStreakFreezeNow,
    addTutorMessage,
    clearTutorHistory,
    resetAllProgress,
  };
}
