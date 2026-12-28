import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff, RotateCcw, ArrowRight, Bell, Lock, X, Mail, Loader2 } from 'lucide-react';
import type {
  AppNotification,
  DailyMission,
  FriendshipRecord,
  LessonDefinition,
  NavSection,
  PublicLearnerProfile,
  ShopItem,
  ThemePreferences,
  UserProfile,
} from './types/oryon';
import { findLanguageByVariant } from './data/languages';
import { getCourseUnits } from './data/curriculum/builder';
import { computeLessonAccess, getSavedPendingErrorLessonIds } from './data/progression';
import { useOryonStore } from './store/useOryonStore';
import { useFirebase } from './contexts/FirebaseContext';
import { useSpeech } from './hooks/useSpeech';
import { useSoundEffects } from './hooks/useSoundEffects';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useRouter } from './hooks/useRouter';
import { Sidebar } from './components/Sidebar';
import { HomePathPage } from './components/HomePathPage';
import { CoursesPage } from './components/CoursesPage';
import { PracticePage } from './components/PracticePage';
import { FriendsPage } from './components/FriendsPage';
import { DictionaryPage } from './components/DictionaryPage';
import { TutorChatPage } from './components/TutorChatPage';
import { LeaguesPage, MissionsPage, ShopPage } from './components/SecondaryPages';
import { ProfilePage, SettingsPage } from './components/ProfileAndSettings';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { StreakFreezeOverlay } from './components/StreakFreezeOverlay';
import {
  LessonPlayer,
  getSavedUnfinishedLesson,
  type ActiveLessonPointer,
} from './components/LessonPlayer';
import { OryonLogo } from './components/OryonLogo';
import { LandingPage } from './components/landing/LandingPage';
import { FeaturesPage } from './components/landing/FeaturesPage';
import { PrivacyPolicyPage, TermsPage } from './components/landing/LegalPages';
import { AuthPage } from './components/landing/AuthPages';
import { WelcomeOverlay } from './components/landing/WelcomeOverlay';
import { AmbientMotionCanvas } from './components/AmbientMotionCanvas';
import type { PathCelebrationEvent } from './components/LearningPath';

export default function App() {
  const { route, search, navigate } = useRouter();
  const store = useOryonStore();
  const firebase = useFirebase();
  const {
    user,
    authReady,
    signingIn,
    friendships,
    conversations,
    remoteNotifications,
    syncProfileToCloud,
    fetchCloudUserPreferences,
    fetchCloudCoinLedger,
    recordCloudCoinEntry,
    markRemoteNotificationRead,
    deleteRemoteNotification,
    resendVerificationEmail,
    signOutUser,
  } = firebase;

  const isOnline = useOnlineStatus();
  const { speak, speakingText, activeSpeed, stop: stopSpeech } = useSpeech(
    store.state.theme.audioSpeed
  );
  const { playCorrect, playIncorrect } = useSoundEffects(
    store.state.theme.soundEffects,
    store.state.theme.soundEffectsVolume
  );
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [activeLesson, setActiveLesson] = useState<LessonDefinition | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [pathCelebration, setPathCelebration] = useState<PathCelebrationEvent | null>(null);
  const [friendProfiles, setFriendProfiles] = useState<PublicLearnerProfile[]>([]);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [verifyBannerDismissed, setVerifyBannerDismissed] = useState(false);
  const [verifySending, setVerifySending] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [savedLesson, setSavedLesson] = useState<ActiveLessonPointer | null>(() =>
    getSavedUnfinishedLesson()
  );
  const [welcomeState, setWelcomeState] = useState<{
    kind: 'login' | 'signup';
    name: string;
    targetLanguage?: string | null;
  } | null>(null);
  const urlGuardCheckedRef = useRef(false);
  const hydratedThemeUidRef = useRef<string | null>(null);
  const [cloudHydratedForUid, setCloudHydratedForUid] = useState<string | null>(null);
  const awaitingWelcomeRef = useRef(false);

  const idiomaParam = useMemo(() => new URLSearchParams(search).get('idioma'), [search]);

  const { profile, theme, collapse, mistakes, sessions, favoriteWords, tutorHistory } = store.state;
  const { variant: activeVariant } = useMemo(
    () => findLanguageByVariant(profile.activeTargetVariant),
    [profile.activeTargetVariant]
  );

  const units = useMemo(
    () =>
      getCourseUnits(
        profile.activeTargetVariant,
        profile.referenceLanguage,
        profile.activeLevel
      ),
    [profile.activeTargetVariant, profile.referenceLanguage, profile.activeLevel]
  );

  const unreviewedMistakesCount = useMemo(
    () => mistakes.filter((m) => !m.reviewed).length,
    [mistakes]
  );

  const remoteNotifIds = useMemo(
    () => new Set(remoteNotifications.map((n) => n.id)),
    [remoteNotifications]
  );

  const allNotifications = useMemo(
    () => [...remoteNotifications, ...store.state.notifications],
    [remoteNotifications, store.state.notifications]
  );

  const unreadNotificationsCount = useMemo(
    () => allNotifications.filter((n) => !n.read).length,
    [allNotifications]
  );

  const friendsCount = useMemo(
    () => friendships.filter((f) => f.status === 'accepted').length,
    [friendships]
  );

  const unreadSocialCount = useMemo(() => {
    if (!user) return 0;
    const pendingRequests = friendships.filter(
      (f) => f.status === 'pending' && f.requesterId !== user.uid
    ).length;
    const unreadMsgs = conversations.reduce((acc, c) => {
      return acc + (c.userA === user.uid ? c.unreadForUserA || 0 : c.unreadForUserB || 0);
    }, 0);
    return pendingRequests + unreadMsgs;
  }, [user, friendships, conversations]);

  // Clear inline lock notice automatically
  useEffect(() => {
    if (!lockNotice) return;
    const id = window.setTimeout(() => setLockNotice(null), 4500);
    return () => window.clearTimeout(id);
  }, [lockNotice]);

  // Clear learning path celebration burst automatically
  useEffect(() => {
    if (!pathCelebration) return;
    const id = window.setTimeout(() => setPathCelebration(null), 3600);
    return () => window.clearTimeout(id);
  }, [pathCelebration]);

  // Track active sign-in / sign-up so auto-redirect doesn't skip the welcome overlay
  useEffect(() => {
    if (signingIn && (route === '/entrar' || route === '/criar-conta')) {
      awaitingWelcomeRef.current = true;
    } else if (!signingIn && !user && !welcomeState) {
      awaitingWelcomeRef.current = false;
    }
  }, [signingIn, route, user, welcomeState]);

  // Hydrate full profile, inventory, coins, streak freezes, theme & ledger once per signed-in verified user
  useEffect(() => {
    if (!user || !user.emailVerified) {
      if (!user) {
        hydratedThemeUidRef.current = null;
        setCloudHydratedForUid(null);
      }
      return;
    }
    if (hydratedThemeUidRef.current === user.uid) return;
    hydratedThemeUidRef.current = user.uid;
    let cancelled = false;
    Promise.all([
      fetchCloudUserPreferences(user.uid).catch(() => null),
      fetchCloudCoinLedger(user.uid).catch(() => []),
    ])
      .then(([prefs, ledger]) => {
        if (cancelled) return;
        if (prefs) {
          store.applyCloudUserData(prefs, ledger);
        }
        setCloudHydratedForUid(user.uid);
      })
      .catch(() => {
        if (!cancelled) setCloudHydratedForUid(user.uid);
      });
    return () => {
      cancelled = true;
    };
  }, [user, fetchCloudUserPreferences, fetchCloudCoinLedger, store]);

  // Load real accepted friend profiles from Firestore for dashboard activity (zero fake data)
  const acceptedFriendUidsKey = useMemo(() => {
    if (!user || !user.emailVerified) return '';
    return friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => (f.userA === user.uid ? f.userB : f.userA))
      .filter(Boolean)
      .sort()
      .join(',');
  }, [user, friendships]);

  useEffect(() => {
    if (!acceptedFriendUidsKey) {
      setFriendProfiles([]);
      return;
    }
    let cancelled = false;
    const uids = acceptedFriendUidsKey.split(',').slice(0, 6);
    firebase
      .fetchFriendProfiles(uids)
      .then((map) => {
        if (cancelled) return;
        const list = Object.values(map)
          .filter(Boolean)
          .sort((a, b) => (b.weeklyXp || 0) - (a.weeklyXp || 0));
        setFriendProfiles(list);
      })
      .catch(() => {
        if (!cancelled) setFriendProfiles([]);
      });
    return () => {
      cancelled = true;
    };
  }, [acceptedFriendUidsKey, firebase.fetchFriendProfiles]);

  // Debounced cloud sync to Firestore when authenticated (waits until initial hydration completes to avoid clobbering cloud inventory)
  const syncTimerRef = useRef<number | null>(null);
  const runCloudSync = useCallback(
    (overrides?: { profile?: UserProfile; theme?: ThemePreferences }) => {
      if (!user || !user.emailVerified) return;
      return syncProfileToCloud({
        profile: overrides?.profile || profile,
        weeklyXp: store.weeklyXp,
        leagueTier: store.leagueTier.name,
        completedLessonsCount: store.totalLessonsCompleted,
        completedUnitsCount: store.completedUnitsCount,
        languagesCount: store.startedLanguagesCount,
        wordsLearnedCount: store.totalWordsLearned,
        unlockedBadgeIds: store.badges.filter((b) => b.unlocked).map((b) => b.id),
        unlockedTrophyIds: store.trophies.filter((t) => t.unlocked).map((t) => t.id),
        progressByCourse: store.state.progressByCourse,
        theme: overrides?.theme || theme,
      }).catch(() => undefined);
    },
    [
      user,
      syncProfileToCloud,
      profile,
      theme,
      store.weeklyXp,
      store.leagueTier.name,
      store.totalLessonsCompleted,
      store.completedUnitsCount,
      store.startedLanguagesCount,
      store.totalWordsLearned,
      store.badges,
      store.trophies,
      store.state.progressByCourse,
    ]
  );

  useEffect(() => {
    if (!user || !user.emailVerified || cloudHydratedForUid !== user.uid) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      void runCloudSync();
    }, 1500);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [user, cloudHydratedForUid, runCloudSync]);

  // Sync offline edits (including theme customization) automatically when back online
  useEffect(() => {
    if (!user || !user.emailVerified || cloudHydratedForUid !== user.uid) return;
    const onOnline = () => {
      void runCloudSync();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [user, cloudHydratedForUid, runCloudSync]);

  const openLesson = useCallback(
    (lesson: LessonDefinition) => {
      if (!lesson || !Array.isArray(lesson.exercises) || lesson.exercises.length === 0) {
        setLockNotice('Esta lição ainda não tem exercícios disponíveis.');
        return;
      }
      const isInCurrentPath = units.some((u) => u.lessons.some((l) => l.id === lesson.id));
      if (isInCurrentPath) {
        const access = computeLessonAccess(
          units,
          store.activeProgress.completedLessonIds,
          getSavedPendingErrorLessonIds(store.activeProgress.courseKey)
        );
        if (!access.unlockedLessonIds.has(lesson.id)) {
          setLockNotice(
            'Esta lição ainda está bloqueada. Conclui a lição anterior para avançar.'
          );
          return;
        }
      }
      setLockNotice(null);
      setActiveLesson(lesson);
    },
    [units, store.activeProgress.completedLessonIds, store.activeProgress.courseKey]
  );

  // Protect private learning route and keep signed-in users out of auth forms (without skipping welcome)
  useEffect(() => {
    if (!authReady) return;
    if (route === '/aprender' && !user) {
      navigate('/entrar', {
        replace: true,
        query: idiomaParam ? { idioma: idiomaParam } : undefined,
      });
    } else if (
      (route === '/entrar' || route === '/criar-conta') &&
      user &&
      !welcomeState &&
      !awaitingWelcomeRef.current &&
      !signingIn
    ) {
      if (idiomaParam) {
        store.selectCourse(idiomaParam);
      }
      navigate('/aprender', { replace: true });
    }
  }, [authReady, route, user, idiomaParam, navigate, store, welcomeState, signingIn]);

  // Reset verification banner state when user changes
  useEffect(() => {
    setVerifyBannerDismissed(false);
    setVerifyFeedback(null);
  }, [user?.uid]);

  // Guard direct URL access (?lesson=<id>) against locked lessons inside /aprender
  useEffect(() => {
    if (route !== '/aprender' || !authReady || !user) return;
    if (urlGuardCheckedRef.current) return;
    urlGuardCheckedRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('lesson');
    if (!requestedId) return;
    for (const unit of units) {
      const found = unit.lessons.find((l) => l.id === requestedId);
      if (found) {
        openLesson(found);
        break;
      }
    }
  }, [route, authReady, user, units, openLesson]);

  const handleCloseLesson = useCallback(() => {
    stopSpeech();
    setActiveLesson(null);
    setSavedLesson(getSavedUnfinishedLesson());
  }, [stopSpeech]);

  const handleResumeSavedLesson = useCallback(() => {
    if (!savedLesson) return;
    const savedUnits = getCourseUnits(
      savedLesson.targetVariant,
      profile.referenceLanguage,
      savedLesson.level
    );
    for (const unit of savedUnits) {
      const found = unit.lessons.find((l) => l.id === savedLesson.lessonId);
      if (found) {
        const targetCourseKey = `${savedLesson.targetVariant}__${profile.referenceLanguage}`;
        const targetCompleted =
          store.state.progressByCourse[targetCourseKey]?.completedLessonIds || [];
        const access = computeLessonAccess(
          savedUnits,
          targetCompleted,
          getSavedPendingErrorLessonIds(targetCourseKey)
        );
        if (!access.unlockedLessonIds.has(found.id)) {
          setLockNotice(
            'Esta lição está bloqueada. Conclui a lição anterior antes de a abrir.'
          );
          setSavedLesson(null);
          return;
        }
        if (
          savedLesson.targetVariant !== profile.activeTargetVariant ||
          savedLesson.level !== profile.activeLevel
        ) {
          store.selectCourse(savedLesson.targetVariant, savedLesson.level);
        }
        setActiveLesson(found);
        return;
      }
    }
    setSavedLesson(null);
  }, [
    savedLesson,
    profile.referenceLanguage,
    profile.activeTargetVariant,
    profile.activeLevel,
    store,
  ]);

  const handleCompleteLesson = useCallback(
    (payload: Parameters<typeof store.completeLesson>[0]) => {
      const res = store.completeLesson(payload);
      if (!res.ok) {
        if (res.reason) setLockNotice(res.reason);
        return;
      }
      if (res.xpEarned && res.xpEarned > 0) {
        setPathCelebration({
          lessonId: payload.lessonId,
          xpEarned: res.xpEarned,
          newlyCompleted: Boolean(res.newlyCompleted),
          newlyUnlockedLessonId: res.newlyUnlockedLessonId ?? null,
          unitCompletedId: res.unitCompletedId ?? null,
          timestamp: Date.now(),
        });
      }
      if (user && user.emailVerified && res.gemsEarned > 0) {
        recordCloudCoinEntry({
          type: 'earn',
          amount: res.gemsEarned,
          reason: `Lição: ${payload.lessonTitle}`,
        }).catch(() => undefined);
      }
    },
    [store, user, recordCloudCoinEntry]
  );

  const handleClaimUnitReward = useCallback(
    (unitId: string, unitTitle: string, rewardGems = 25) => {
      const res = store.claimUnitReward(unitId, unitTitle, rewardGems);
      if (res.ok && res.gemsEarned > 0 && user && user.emailVerified) {
        recordCloudCoinEntry({
          type: 'earn',
          amount: res.gemsEarned,
          reason: `Recompensa de unidade: ${unitTitle}`,
        }).catch(() => undefined);
      }
      return res;
    },
    [store, user, recordCloudCoinEntry]
  );

  const handleClaimMission = useCallback(
    (mission: DailyMission) => {
      if (mission.claimed || mission.progress < mission.target) return;
      store.claimMission(mission);
      if (user && user.emailVerified && mission.rewardGems > 0) {
        recordCloudCoinEntry({
          type: 'earn',
          amount: mission.rewardGems,
          reason: `Missão diária: ${mission.title}`,
        }).catch(() => undefined);
      }
    },
    [store, user, recordCloudCoinEntry]
  );

  const handleBuyShopItem = useCallback(
    (item: ShopItem) => {
      const res = store.buyShopItem(item);
      if (res.ok && user && user.emailVerified) {
        if (!res.appliedOnly && res.coinsSpent && res.coinsSpent > 0) {
          recordCloudCoinEntry({
            type: 'spend',
            amount: res.coinsSpent,
            reason: `Loja: ${item.title}`,
            itemId: item.id,
          }).catch(() => undefined);
        }
        // Persist purchase & equipped state immediately to Firestore (no debounce loss)
        if (res.nextProfile) {
          void runCloudSync({ profile: res.nextProfile, theme: res.nextTheme });
        }
      }
      return res;
    },
    [store, user, recordCloudCoinEntry, runCloudSync]
  );

  const handleEquipShopItem = useCallback(
    (item: ShopItem) => {
      const res = store.equipShopItem(item);
      if (res.ok && user && user.emailVerified && res.nextProfile) {
        void runCloudSync({ profile: res.nextProfile, theme: res.nextTheme });
      }
      return res;
    },
    [store, user, runCloudSync]
  );

  const handleEquipCustomization = useCallback(
    (patch: Partial<Pick<UserProfile, 'avatarId' | 'frameId' | 'profileEffectId'>>) => {
      const res = store.equipCustomization(patch);
      if (res.ok && user && user.emailVerified && res.nextProfile) {
        void runCloudSync({ profile: res.nextProfile });
      }
      return res;
    },
    [store, user, runCloudSync]
  );

  const handleUseStreakFreeze = useCallback(() => {
    const res = store.useStreakFreezeNow();
    if (res.ok && user && user.emailVerified && res.nextProfile) {
      void runCloudSync({ profile: res.nextProfile });
    }
    return res;
  }, [store, user, runCloudSync]);

  const handleMarkNotificationRead = useCallback(
    (notif: AppNotification) => {
      if (remoteNotifIds.has(notif.id)) {
        markRemoteNotificationRead(notif.id).catch(() => undefined);
      } else {
        store.markLocalNotificationRead(notif.id);
      }
    },
    [remoteNotifIds, markRemoteNotificationRead, store]
  );

  const handleMarkAllNotificationsRead = useCallback(() => {
    store.markAllLocalNotificationsRead();
    remoteNotifications
      .filter((n) => !n.read)
      .forEach((n) => {
        markRemoteNotificationRead(n.id).catch(() => undefined);
      });
  }, [store, remoteNotifications, markRemoteNotificationRead]);

  const handleDeleteNotification = useCallback(
    (notif: AppNotification) => {
      if (remoteNotifIds.has(notif.id)) {
        deleteRemoteNotification(notif.id).catch(() => undefined);
      } else {
        store.deleteLocalNotification(notif.id);
      }
    },
    [remoteNotifIds, deleteRemoteNotification, store]
  );

  const handleRespondFriendRequestFromNotif = useCallback(
    (friendship: FriendshipRecord, accept: boolean, notifId: string) => {
      const responderName = profile.name || user?.displayName || 'Estudante';
      firebase
        .respondFriendRequest(friendship, accept, responderName, {
          senderUsername: profile.username,
          senderAvatarId: profile.avatarId,
          notifId,
        })
        .catch(() => undefined);
    },
    [firebase, profile.name, profile.username, profile.avatarId, user?.displayName]
  );

  const handleWelcomeContinue = useCallback(() => {
    const targetLang = welcomeState?.targetLanguage;
    setWelcomeState(null);
    awaitingWelcomeRef.current = false;
    if (targetLang) {
      store.selectCourse(targetLang);
    }
    setActiveSection('home');
    navigate('/aprender', { replace: true });
  }, [welcomeState, store, navigate]);

  const handleAuthenticated = useCallback(
    async (opts?: {
      displayName?: string;
      languageCode?: string | null;
      isNewUser?: boolean;
    }) => {
      awaitingWelcomeRef.current = true;
      const cleanOptName = opts?.displayName?.trim() || '';
      const isSignup = Boolean(opts?.isNewUser);

      if (isSignup && cleanOptName) {
        store.updateProfile({ name: cleanOptName });
      }

      // Resolve real account/profile name — never fall back to email or fake default
      const localProfileName =
        profile.name && profile.name.trim() !== 'Estudante' ? profile.name.trim() : '';
      let resolvedName =
        cleanOptName && cleanOptName !== 'Estudante'
          ? cleanOptName
          : localProfileName ||
            (user?.displayName && user.displayName.trim() !== 'Estudante'
              ? user.displayName.trim()
              : '') ||
            (profile.username ? profile.username.trim() : '');

      if (!resolvedName && !isSignup) {
        const cloudPrefs = await fetchCloudUserPreferences().catch(() => null);
        if (cloudPrefs?.displayName && cloudPrefs.displayName.trim() !== 'Estudante') {
          resolvedName = cloudPrefs.displayName.trim();
          store.updateProfile({ name: resolvedName });
        } else if (cloudPrefs?.username) {
          resolvedName = cloudPrefs.username.trim();
        }
        if (cloudPrefs?.theme) {
          store.applyCloudTheme(cloudPrefs.theme, cloudPrefs.themeUpdatedAt);
        }
      }

      setWelcomeState({
        kind: isSignup ? 'signup' : 'login',
        name: resolvedName,
        targetLanguage: opts?.languageCode || idiomaParam || null,
      });
    },
    [store, profile.name, profile.username, user?.displayName, fetchCloudUserPreferences, idiomaParam]
  );

  const handleSignOut = useCallback(async () => {
    stopSpeech();
    setActiveLesson(null);
    setNotificationsOpen(false);
    setLockNotice(null);
    await signOutUser();
    navigate('/', { replace: true });
  }, [stopSpeech, signOutUser, navigate]);

  const handleResendVerification = useCallback(async () => {
    setVerifySending(true);
    setVerifyFeedback(null);
    const res = await resendVerificationEmail();
    setVerifySending(false);
    if (res.ok) {
      setVerifyFeedback('Email de confirmação reenviado. Verifica a tua caixa de entrada.');
    } else {
      setVerifyFeedback(res.error || 'Não foi possível reenviar o email agora.');
    }
  }, [resendVerificationEmail]);

  const bgClass = `oryon-bg-${theme.backgroundStyle}`;

  if (route === '/') {
    return (
      <div className={`relative min-h-dvh ${bgClass}`}>
        <AmbientMotionCanvas reducedMotion={theme.reducedMotion} />
        <div className="relative z-10">
          <LandingPage
            isAuthenticated={Boolean(user)}
            buttonStyle={theme.buttonStyle}
            onNavigate={navigate}
          />
        </div>
      </div>
    );
  }

  if (route === '/funcionalidades') {
    return (
      <div className={`relative min-h-dvh ${bgClass}`}>
        <AmbientMotionCanvas reducedMotion={theme.reducedMotion} />
        <div className="relative z-10">
          <FeaturesPage
            isAuthenticated={Boolean(user)}
            buttonStyle={theme.buttonStyle}
            onNavigate={navigate}
          />
        </div>
      </div>
    );
  }

  if (route === '/privacidade') {
    return (
      <div className={`relative min-h-dvh ${bgClass}`}>
        <AmbientMotionCanvas reducedMotion={theme.reducedMotion} />
        <div className="relative z-10">
          <PrivacyPolicyPage
            isAuthenticated={Boolean(user)}
            buttonStyle={theme.buttonStyle}
            onNavigate={navigate}
          />
        </div>
      </div>
    );
  }

  if (route === '/termos') {
    return (
      <div className={`relative min-h-dvh ${bgClass}`}>
        <AmbientMotionCanvas reducedMotion={theme.reducedMotion} />
        <div className="relative z-10">
          <TermsPage
            isAuthenticated={Boolean(user)}
            buttonStyle={theme.buttonStyle}
            onNavigate={navigate}
          />
        </div>
      </div>
    );
  }

  if (route === '/entrar' || route === '/criar-conta') {
    return (
      <div className={`relative min-h-dvh ${bgClass}`}>
        <AmbientMotionCanvas reducedMotion={theme.reducedMotion} />
        <div className="relative z-10">
          <AuthPage
            mode={route === '/entrar' ? 'login' : 'signup'}
            buttonStyle={theme.buttonStyle}
            selectedLanguageCode={idiomaParam}
            onNavigate={navigate}
            onAuthenticated={handleAuthenticated}
          />
        </div>
        {welcomeState && (
          <WelcomeOverlay
            kind={welcomeState.kind}
            displayName={welcomeState.name}
            buttonStyle={theme.buttonStyle}
            onContinue={handleWelcomeContinue}
          />
        )}
      </div>
    );
  }

  // Protected learning area (/aprender): wait for Firebase session restoration
  if (!authReady || !user) {
    return (
      <div className={`relative min-h-dvh flex items-center justify-center px-6 ${bgClass}`}>
        <AmbientMotionCanvas reducedMotion={theme.reducedMotion} minimal />
        <div className="relative z-10 flex flex-col items-center gap-4 text-center">
          <OryonLogo size="lg" animated />
          <div className="flex items-center gap-2 text-xs opacity-70">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>A preparar o teu espaço de aprendizagem...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative min-h-dvh flex flex-col lg:flex-row ${bgClass}`}>
      <AmbientMotionCanvas
        reducedMotion={theme.reducedMotion}
        minimal={Boolean(activeLesson)}
      />
      {/* Mobile Compact Header */}
      <header
        className="oryon-glass lg:hidden sticky top-0 z-30 flex items-center justify-between border-b px-4 py-2.5"
        style={{
          borderColor: 'var(--oryon-border)',
        }}
      >
        <button type="button" onClick={() => setActiveSection('home')} className="cursor-pointer">
          <OryonLogo size="sm" />
        </button>
        <div className="flex items-center gap-2.5 text-xs font-mono-num font-semibold">
          <span>{activeVariant.flag}</span>
          <span>{profile.totalXp} XP</span>
          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            aria-label="Abrir notificações"
            className="relative rounded-lg p-1.5 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Bell className="h-4 w-4" />
            {unreadNotificationsCount > 0 && (
              <span
                className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                style={{ backgroundColor: 'var(--oryon-accent)' }}
              >
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Left Sidebar (Desktop) & Bottom Bar (Mobile) */}
      <Sidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        unreviewedMistakesCount={unreviewedMistakesCount}
        unreadNotificationsCount={unreadNotificationsCount}
        unreadSocialCount={unreadSocialCount}
        onOpenNotifications={() => setNotificationsOpen(true)}
        isAuthenticated={Boolean(user)}
        onVisitHome={() => navigate('/')}
        onOpenPrivacy={() => navigate('/privacidade')}
        onSignOut={handleSignOut}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 min-w-0">
        {user && !user.emailVerified && !verifyBannerDismissed && (
          <div
            className="mx-4 mt-3 sm:mx-6 lg:mx-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs"
            style={{
              borderColor: 'color-mix(in srgb, var(--oryon-accent) 35%, transparent)',
              backgroundColor: 'color-mix(in srgb, var(--oryon-accent) 8%, transparent)',
              color: 'var(--oryon-text)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Mail className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--oryon-accent-text)' }} />
              <span>
                {verifyFeedback || (
                  <>
                    Confirma o teu email (<strong>{user.email}</strong>) para ativar a sincronização
                    na nuvem e as funcionalidades sociais.
                  </>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={verifySending}
                onClick={handleResendVerification}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold transition-opacity hover:opacity-85 disabled:opacity-50 cursor-pointer"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--oryon-accent) 18%, transparent)',
                  color: 'var(--oryon-accent-text)',
                }}
              >
                {verifySending ? 'A enviar...' : 'Reenviar email'}
              </button>
              <button
                type="button"
                onClick={() => setVerifyBannerDismissed(true)}
                className="rounded p-0.5 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Dispensar aviso"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
        {!isOnline && activeSection !== 'tutor' && (
          <div
            className="mx-4 mt-3 sm:mx-6 lg:mx-8 flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs"
            style={{
              borderColor: 'rgba(217, 119, 6, 0.35)',
              backgroundColor: 'rgba(217, 119, 6, 0.1)',
              color: '#D97706',
            }}
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>
              Modo offline ativo — as lições, o dicionário e o teu progresso continuam disponíveis localmente.
            </span>
          </div>
        )}

        {lockNotice && (
          <div
            className="mx-4 mt-3 sm:mx-6 lg:mx-8 flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs"
            role="alert"
            style={{
              borderColor: 'rgba(245, 158, 11, 0.45)',
              backgroundColor: 'rgba(245, 158, 11, 0.12)',
              color: '#F59E0B',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>{lockNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setLockNotice(null)}
              className="rounded p-0.5 hover:bg-black/10 cursor-pointer shrink-0"
              aria-label="Fechar aviso"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Resume unfinished lesson banner (especially when pending errors exist) */}
        {savedLesson &&
          !activeLesson &&
          savedLesson.courseKey.endsWith(`__${profile.referenceLanguage}`) && (
            <div
              className="mx-4 mt-3 sm:mx-6 lg:mx-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs"
              style={{
                borderColor:
                  savedLesson.pendingCount > 0
                    ? 'rgba(217, 119, 6, 0.45)'
                    : 'color-mix(in srgb, var(--oryon-accent) 45%, transparent)',
                backgroundColor:
                  savedLesson.pendingCount > 0
                    ? 'rgba(217, 119, 6, 0.1)'
                    : 'color-mix(in srgb, var(--oryon-accent) 10%, transparent)',
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <RotateCcw
                  className="h-4 w-4 shrink-0"
                  style={{
                    color: savedLesson.pendingCount > 0 ? '#D97706' : 'var(--oryon-accent-text)',
                  }}
                />
                <span className="truncate">
                  {savedLesson.pendingCount > 0 ? (
                    <>
                      <strong>{savedLesson.lessonTitle}</strong> · Tens{' '}
                      <strong>
                        {savedLesson.pendingCount}{' '}
                        {savedLesson.pendingCount === 1
                          ? 'erro por corrigir'
                          : 'erros por corrigir'}
                      </strong>{' '}
                      antes de concluir esta lição.
                    </>
                  ) : (
                    <>
                      Lição em curso: <strong>{savedLesson.lessonTitle}</strong> (
                      {savedLesson.level})
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={handleResumeSavedLesson}
                data-style={theme.buttonStyle}
                className="oryon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shrink-0 cursor-pointer"
              >
                {savedLesson.pendingCount > 0 ? 'Corrigir agora' : 'Retomar lição'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

        <div key={activeSection} className="oryon-page-enter">
        {activeSection === 'home' && (
          <HomePathPage
            profile={profile}
            activeProgress={store.activeProgress}
            units={units}
            collapse={collapse}
            todayXp={store.todayXp}
            dailyMissions={store.dailyMissions}
            unreviewedMistakesCount={unreviewedMistakesCount}
            awardedRewardKeys={store.state.awardedRewardKeys}
            buttonStyle={theme.buttonStyle}
            reducedMotion={theme.reducedMotion}
            friendActivities={friendProfiles}
            pathCelebration={pathCelebration}
            onSelectTarget={store.selectCourse}
            onSelectReference={store.setReferenceLanguage}
            onSelectLevel={store.setActiveLevel}
            onToggleCollapse={store.toggleCollapse}
            onToggleUnitCollapse={store.toggleUnitCollapse}
            onOpenLesson={openLesson}
            onClaimUnitReward={handleClaimUnitReward}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'courses' && (
          <CoursesPage
            referenceLanguage={profile.referenceLanguage}
            activeTargetVariant={profile.activeTargetVariant}
            progressByCourse={store.state.progressByCourse}
            hiddenCourseKeys={store.state.hiddenCourseKeys}
            coursesCollapsed={collapse.coursesCollapsed}
            buttonStyle={theme.buttonStyle}
            onSelectCourse={(code) => store.selectCourse(code)}
            onToggleHidden={store.toggleHiddenCourse}
            onToggleCoursesCollapsed={() => store.toggleCollapse('coursesCollapsed')}
            onOpenPath={() => setActiveSection('home')}
          />
        )}

        {activeSection === 'practice' && (
          <PracticePage
            units={units}
            mistakes={mistakes}
            courseKey={store.activeCourseKey}
            targetLanguageName={activeVariant.label}
            buttonStyle={theme.buttonStyle}
            onStartLesson={openLesson}
            onMarkReviewed={store.markMistakeReviewed}
            onClearReviewed={store.clearReviewedMistakes}
          />
        )}

        {activeSection === 'friends' && (
          <FriendsPage
            profile={profile}
            buttonStyle={theme.buttonStyle}
            completedLessonsCount={store.totalLessonsCompleted}
          />
        )}

        {activeSection === 'leagues' && (
          <LeaguesPage
            profile={profile}
            weeklyXp={store.weeklyXp}
            sessionsCount={sessions.length}
          />
        )}

        {activeSection === 'missions' && (
          <MissionsPage
            missions={store.dailyMissions}
            badges={store.badges}
            trophies={store.trophies}
            buttonStyle={theme.buttonStyle}
            onClaimMission={handleClaimMission}
          />
        )}

        {activeSection === 'shop' && (
          <ShopPage
            profile={profile}
            accentColor={theme.accentColor}
            coinLedger={store.state.coinLedger}
            buttonStyle={theme.buttonStyle}
            onBuyItem={handleBuyShopItem}
            onEquipItem={handleEquipShopItem}
            onEquipCustomization={handleEquipCustomization}
            onUseStreakFreeze={handleUseStreakFreeze}
          />
        )}

        {activeSection === 'dictionary' && (
          <DictionaryPage
            targetVariant={profile.activeTargetVariant}
            referenceLanguage={profile.referenceLanguage}
            favoriteWords={favoriteWords}
            onToggleFavorite={store.toggleFavoriteWord}
            onSpeak={speak}
            speakingText={speakingText}
            activeSpeed={activeSpeed}
          />
        )}

        {activeSection === 'tutor' && (
          <TutorChatPage
            targetVariant={profile.activeTargetVariant}
            referenceLanguage={profile.referenceLanguage}
            level={profile.activeLevel}
            history={tutorHistory}
            buttonStyle={theme.buttonStyle}
            onAddMessage={store.addTutorMessage}
            onClearHistory={store.clearTutorHistory}
            onSpeak={speak}
            speakingText={speakingText}
            activeSpeed={activeSpeed}
          />
        )}

        {activeSection === 'profile' && (
          <ProfilePage
            profile={profile}
            progressByCourse={store.state.progressByCourse}
            sessions={sessions}
            badges={store.badges}
            trophies={store.trophies}
            coinLedger={store.state.coinLedger}
            friendsCount={friendsCount}
            weeklyXp={store.weeklyXp}
            leagueTierName={store.leagueTier.name}
            totalLessonsCompleted={store.totalLessonsCompleted}
            totalWordsLearned={store.totalWordsLearned}
            buttonStyle={theme.buttonStyle}
            onUpdateProfile={store.updateProfile}
            onEquipCustomization={handleEquipCustomization}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsPage
            theme={theme}
            privacy={profile.privacy}
            notificationPrefs={profile.notificationPrefs}
            referenceLanguage={profile.referenceLanguage}
            onUpdateTheme={store.updateTheme}
            onUpdatePrivacy={store.updatePrivacy}
            onUpdateNotificationPrefs={store.updateNotificationPrefs}
            onResetTheme={store.resetTheme}
            onSelectReference={store.setReferenceLanguage}
            onResetAllProgress={store.resetAllProgress}
            onTestCorrectSound={() => playCorrect({ preview: true })}
            onTestIncorrectSound={() => playIncorrect({ preview: true })}
          />
        )}
        </div>
      </main>

      {/* Active Interactive Lesson Overlay */}
      {activeLesson && (
        <LessonPlayer
          key={`${store.activeCourseKey}_${activeLesson.id}`}
          lesson={activeLesson}
          courseKey={store.activeCourseKey}
          targetVariant={profile.activeTargetVariant}
          referenceLanguage={profile.referenceLanguage}
          level={profile.activeLevel}
          targetLanguageName={activeVariant.label}
          speechLang={activeVariant.speechLang}
          buttonStyle={theme.buttonStyle}
          showPronunciationHints={theme.showPronunciationHints}
          onSpeak={speak}
          speakingText={speakingText}
          activeSpeed={activeSpeed}
          onPlayCorrect={playCorrect}
          onPlayIncorrect={playIncorrect}
          onClose={handleCloseLesson}
          onComplete={handleCompleteLesson}
        />
      )}

      {/* Notifications Drawer */}
      <NotificationsDrawer
        open={notificationsOpen}
        notifications={allNotifications}
        friendships={friendships}
        onClose={() => setNotificationsOpen(false)}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onDelete={handleDeleteNotification}
        onAcceptFriendRequest={(f, notifId) => handleRespondFriendRequestFromNotif(f, true, notifId)}
        onDeclineFriendRequest={(f, notifId) => handleRespondFriendRequestFromNotif(f, false, notifId)}
      />

      {/* Streak Freeze Unlock / Protection Overlay */}
      <StreakFreezeOverlay
        event={store.streakFreezeEvent}
        onDismiss={store.clearStreakFreezeEvent}
        reducedMotion={theme.reducedMotion}
      />

      {/* Personalized Welcome Overlay (Login / Signup) */}
      {welcomeState && (
        <WelcomeOverlay
          kind={welcomeState.kind}
          displayName={welcomeState.name}
          buttonStyle={theme.buttonStyle}
          onContinue={handleWelcomeContinue}
        />
      )}
    </div>
  );
}
