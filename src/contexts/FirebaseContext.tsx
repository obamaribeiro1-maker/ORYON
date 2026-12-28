import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  getCurrentWeekId,
  getSortedPairId,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  AppNotification,
  ChatMessageRecord,
  CoinTransaction,
  ConversationRecord,
  FriendshipRecord,
  LanguageProgress,
  LeagueTierName,
  NotificationType,
  PublicLearnerProfile,
  ThemePreferences,
  UserProfile,
} from '../types/oryon';

interface SyncStatsPayload {
  profile: UserProfile;
  theme?: ThemePreferences;
  weeklyXp: number;
  leagueTier: LeagueTierName;
  completedLessonsCount: number;
  completedUnitsCount: number;
  languagesCount: number;
  wordsLearnedCount: number;
  unlockedBadgeIds: string[];
  unlockedTrophyIds: string[];
  progressByCourse: Record<string, LanguageProgress>;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  isNewUser?: boolean;
  displayName?: string;
  verificationSent?: boolean;
}

export interface CloudUserPrefs {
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
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithEmail: (params: {
    name: string;
    email: string;
    password: string;
  }) => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<{ ok: boolean; error?: string }>;
  clearAuthError: () => void;
  signOutUser: () => Promise<void>;
  syncProfileToCloud: (payload: SyncStatsPayload) => Promise<void>;
  fetchCloudUserPreferences: (targetUid?: string) => Promise<CloudUserPrefs | null>;
  recordCloudCoinEntry: (entry: {
    type: 'earn' | 'spend';
    amount: number;
    reason: string;
    itemId?: string;
  }) => Promise<void>;
  fetchCloudCoinLedger: (targetUid?: string) => Promise<CoinTransaction[]>;
  searchLearners: (searchTerm: string) => Promise<PublicLearnerProfile[]>;
  checkUsernameAvailability: (
    rawUsername: string
  ) => Promise<{ available: boolean; normalized: string; reason?: string }>;
  claimUsername: (
    rawUsername: string
  ) => Promise<{ ok: boolean; username?: string; error?: string }>;
  fetchLeagueParticipants: () => Promise<PublicLearnerProfile[]>;
  fetchFriendProfiles: (uids: string[]) => Promise<Record<string, PublicLearnerProfile>>;
  sendFriendRequest: (
    targetUid: string,
    senderName: string,
    meta?: { senderUsername?: string; senderAvatarId?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  respondFriendRequest: (
    friendship: FriendshipRecord,
    accept: boolean,
    responderName: string,
    meta?: { senderUsername?: string; senderAvatarId?: string; notifId?: string }
  ) => Promise<void>;
  removeFriendship: (friendshipId: string) => Promise<void>;
  ensureConversation: (friendUid: string) => Promise<string>;
  sendChatMessage: (params: {
    friendUid: string;
    text: string;
    kind: 'text' | 'encouragement';
    senderName: string;
  }) => Promise<void>;
  markConversationRead: (convId: string, userA: string) => Promise<void>;
  blockUser: (targetUid: string) => Promise<void>;
  unblockUser: (targetUid: string) => Promise<void>;
  reportMessage: (params: {
    reportedUserId: string;
    conversationId: string;
    messageId: string;
    messagePreview: string;
    reason: string;
  }) => Promise<void>;
  reportUser: (params: { reportedUserId: string; reason: string }) => Promise<void>;
  markRemoteNotificationRead: (notifId: string) => Promise<void>;
  deleteRemoteNotification: (notifId: string) => Promise<void>;
  friendships: FriendshipRecord[];
  conversations: ConversationRecord[];
  remoteNotifications: AppNotification[];
  blockedUids: string[];
  subscribeMessages: (
    convId: string,
    cb: (msgs: ChatMessageRecord[]) => void
  ) => () => void;
}

export const USERNAME_RE = /^[a-z0-9_]{3,24}$/;
const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'administrador',
  'oryon',
  'suporte',
  'support',
  'sistema',
  'system',
  'mod',
  'moderador',
  'root',
  'staff',
  'official',
  'oficial',
  'privacidade',
  'privacy',
]);
const USERNAME_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days between changes

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function mapFirebaseAuthError(err: unknown, fallback: string): string {
  const code = (err as { code?: string })?.code || '';
  const msg = String((err as { message?: string })?.message || '');
  if (code === 'auth/operation-not-allowed' || /PASSWORD_LOGIN_DISABLED|OPERATION_NOT_ALLOWED/i.test(msg)) {
    return 'O início de sessão com email e palavra-passe ainda não está ativado na Consola do Firebase deste projeto. Podes entrar já com a tua conta Google, ou ativar "Email/Password" em Authentication → Sign-in method.';
  }
  switch (code) {
    case 'auth/invalid-email':
      return 'O endereço de email não é válido.';
    case 'auth/missing-password':
      return 'Introduz a tua palavra-passe.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Email ou palavra-passe incorretos. Verifica os dados e tenta novamente.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta registada com este email. Tenta iniciar sessão.';
    case 'auth/weak-password':
      return 'A palavra-passe é demasiado fraca. Usa pelo menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Demasiadas tentativas seguidas. Aguarda alguns instantes e tenta novamente.';
    case 'auth/network-request-failed':
      return 'Sem ligação à internet. Verifica a tua rede e tenta novamente.';
    case 'auth/popup-closed-by-user':
      return 'A janela de autenticação foi fechada antes de concluir.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela de autenticação. Permite pop-ups e tenta novamente.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada. Contacta o suporte para mais informações.';
    default:
      return fallback;
  }
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [friendships, setFriendships] = useState<FriendshipRecord[]>([]);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [remoteNotifications, setRemoteNotifications] = useState<AppNotification[]>([]);
  const [blockedUids, setBlockedUids] = useState<string[]>([]);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const notifInitializedRef = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  // Live friendships listener (two scoped queries merged by id)
  useEffect(() => {
    if (!authReady || !uid) {
      setFriendships([]);
      return;
    }
    const mapA = new Map<string, FriendshipRecord>();
    const mapB = new Map<string, FriendshipRecord>();
    const emit = () => {
      const merged = new Map<string, FriendshipRecord>();
      mapA.forEach((v, k) => merged.set(k, v));
      mapB.forEach((v, k) => merged.set(k, v));
      setFriendships(Array.from(merged.values()));
    };

    const qA = query(collection(db, 'friendships'), where('userA', '==', uid), limit(60));
    const qB = query(collection(db, 'friendships'), where('userB', '==', uid), limit(60));

    const unsubA = onSnapshot(
      qA,
      (snap) => {
        mapA.clear();
        snap.forEach((d) => mapA.set(d.id, d.data() as FriendshipRecord));
        emit();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'friendships');
        } catch {
          // surface gracefully without crashing UI
        }
      }
    );
    const unsubB = onSnapshot(
      qB,
      (snap) => {
        mapB.clear();
        snap.forEach((d) => mapB.set(d.id, d.data() as FriendshipRecord));
        emit();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'friendships');
        } catch {
          // surface gracefully
        }
      }
    );
    return () => {
      unsubA();
      unsubB();
    };
  }, [authReady, uid]);

  // Live conversations listener
  useEffect(() => {
    if (!authReady || !uid) {
      setConversations([]);
      return;
    }
    const mapA = new Map<string, ConversationRecord>();
    const mapB = new Map<string, ConversationRecord>();
    const emit = () => {
      const merged = new Map<string, ConversationRecord>();
      mapA.forEach((v, k) => merged.set(k, v));
      mapB.forEach((v, k) => merged.set(k, v));
      setConversations(Array.from(merged.values()));
    };

    const qA = query(collection(db, 'conversations'), where('userA', '==', uid), limit(40));
    const qB = query(collection(db, 'conversations'), where('userB', '==', uid), limit(40));

    const unsubA = onSnapshot(
      qA,
      (snap) => {
        mapA.clear();
        snap.forEach((d) => mapA.set(d.id, d.data() as ConversationRecord));
        emit();
      },
      () => {}
    );
    const unsubB = onSnapshot(
      qB,
      (snap) => {
        mapB.clear();
        snap.forEach((d) => mapB.set(d.id, d.data() as ConversationRecord));
        emit();
      },
      () => {}
    );
    return () => {
      unsubA();
      unsubB();
    };
  }, [authReady, uid]);

  // Live notifications listener (real-time across devices + optional browser Notification API)
  useEffect(() => {
    if (!authReady || !uid) {
      setRemoteNotifications([]);
      seenNotifIdsRef.current.clear();
      notifInitializedRef.current = false;
      return;
    }
    const path = `users/${uid}/notifications`;
    const q = query(
      collection(db, path),
      where('recipientId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: AppNotification[] = [];
        snap.forEach((d) => {
          const data = d.data() as {
            type: NotificationType;
            title: string;
            body: string;
            read: boolean;
            senderId?: string;
            senderName?: string;
            senderUsername?: string;
            senderAvatarId?: string;
            friendshipId?: string;
            createdAt?: { toDate?: () => Date };
          };
          list.push({
            id: d.id,
            type: data.type,
            title: data.title,
            body: data.body,
            read: data.read,
            senderId: data.senderId,
            senderName: data.senderName,
            senderUsername: data.senderUsername,
            senderAvatarId: data.senderAvatarId,
            friendshipId: data.friendshipId,
            createdAt: data.createdAt?.toDate
              ? data.createdAt.toDate().toISOString()
              : new Date().toISOString(),
            remote: true,
          });
        });

        // Show native browser alert only for newly arrived unread items when permitted and tab is hidden
        if (notifInitializedRef.current) {
          const canNotify =
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted' &&
            document.hidden;
          for (const item of list) {
            if (!seenNotifIdsRef.current.has(item.id) && !item.read && canNotify) {
              try {
                new Notification(item.title, {
                  body: item.body,
                  tag: item.id,
                });
              } catch {
                // ignore browsers restricting Notification constructor
              }
            }
          }
        }
        seenNotifIdsRef.current = new Set(list.map((i) => i.id));
        notifInitializedRef.current = true;
        setRemoteNotifications(list);
      },
      () => {}
    );
    return unsub;
  }, [authReady, uid]);

  // Blocked users list
  useEffect(() => {
    if (!authReady || !uid) {
      setBlockedUids([]);
      return;
    }
    const q = query(
      collection(db, `users/${uid}/blocked`),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: string[] = [];
        snap.forEach((d) => list.push(d.id));
        setBlockedUids(list);
      },
      () => {}
    );
    return unsub;
  }, [authReady, uid]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const extra = getAdditionalUserInfo(cred);
      return {
        ok: true,
        isNewUser: Boolean(extra?.isNewUser),
        displayName: cred.user.displayName?.trim() || '',
      };
    } catch (err) {
      const error = mapFirebaseAuthError(err, 'Não foi possível iniciar sessão com Google.');
      setAuthError(error);
      return { ok: false, error };
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      setSigningIn(true);
      setAuthError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        return {
          ok: true,
          isNewUser: false,
          displayName: cred.user.displayName?.trim() || '',
        };
      } catch (err) {
        const message = mapFirebaseAuthError(
          err,
          'Não foi possível iniciar sessão. Tenta novamente.'
        );
        setAuthError(message);
        return { ok: false, error: message };
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      setSigningIn(true);
      setAuthError(null);
      try {
        const cleanName = params.name.trim().slice(0, 50);
        const cred = await createUserWithEmailAndPassword(
          auth,
          params.email.trim(),
          params.password
        );
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName }).catch(() => undefined);
        }
        let verificationSent = false;
        try {
          await sendEmailVerification(cred.user);
          verificationSent = true;
        } catch {
          verificationSent = false;
        }
        return {
          ok: true,
          isNewUser: true,
          displayName: cleanName,
          verificationSent,
        };
      } catch (err) {
        const message = mapFirebaseAuthError(
          err,
          'Não foi possível criar a tua conta. Tenta novamente.'
        );
        setAuthError(message);
        return { ok: false, error: message };
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      setSigningIn(true);
      setAuthError(null);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        return { ok: true };
      } catch (err) {
        const message = mapFirebaseAuthError(
          err,
          'Não foi possível enviar o email de recuperação.'
        );
        setAuthError(message);
        return { ok: false, error: message };
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const resendVerificationEmail = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    if (!auth.currentUser) {
      return { ok: false, error: 'Inicia sessão primeiro para reenviar a confirmação.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: mapFirebaseAuthError(
          err,
          'Não foi possível reenviar o email de confirmação de momento.'
        ),
      };
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const syncProfileToCloud = useCallback(
    async (payload: SyncStatsPayload) => {
      if (!user || !user.emailVerified) return;
      const weekId = getCurrentWeekId();
      const safeName = (payload.profile.name || user.displayName || 'Estudante').slice(0, 50);
      const validUsername =
        payload.profile.username && USERNAME_RE.test(payload.profile.username)
          ? payload.profile.username
          : undefined;
      const userPath = `users/${user.uid}`;
      const pubPath = `publicProfiles/${user.uid}`;

      const activeLangSet = new Set<string>();
      if (payload.profile.activeTargetVariant) {
        activeLangSet.add(payload.profile.activeTargetVariant);
      }
      for (const prog of Object.values(payload.progressByCourse)) {
        if ((prog.completedLessonIds?.length > 0 || prog.xp > 0) && prog.targetVariant) {
          activeLangSet.add(prog.targetVariant);
        }
      }
      const activeLanguages = Array.from(activeLangSet).slice(0, 10);
      const joinedAtIso = (
        payload.profile.createdAt ||
        user.metadata.creationTime ||
        new Date().toISOString()
      );
      const joinedAt = new Date(joinedAtIso).toISOString().slice(0, 10);

      const privateData: Record<string, unknown> = {
        uid: user.uid,
        email: (user.email || '').slice(0, 200),
        displayName: safeName,
        ...(validUsername ? { username: validUsername } : {}),
        usernameLower: (validUsername || safeName.toLowerCase()).slice(0, 50),
        bio: (payload.profile.bio || '').slice(0, 160),
        avatarId: (payload.profile.avatarId || 'orbit').slice(0, 40),
        frameId: (payload.profile.frameId || 'none').slice(0, 40),
        profileEffectId: (payload.profile.profileEffectId || 'none').slice(0, 40),
        equippedAccentId: (payload.profile.equippedAccentId || '').slice(0, 40),
        totalXp: Math.max(0, Math.round(payload.profile.totalXp)),
        weeklyXp: Math.max(0, Math.round(payload.weeklyXp)),
        weekId,
        gems: Math.max(0, Math.round(payload.profile.gems)),
        streakDays: Math.max(0, Math.round(payload.profile.streakDays)),
        longestStreak: Math.max(0, Math.round(payload.profile.longestStreak)),
        lastStudyDate: payload.profile.lastStudyDate || '',
        streakFreezes: Math.max(0, Math.round(payload.profile.streakFreezes)),
        usedStreakFreezes: Math.max(0, Math.round(payload.profile.usedStreakFreezes)),
        protectedDates: payload.profile.protectedDates.slice(-180),
        languagesCount: payload.languagesCount,
        completedLessonsCount: payload.completedLessonsCount,
        completedUnitsCount: payload.completedUnitsCount,
        wordsLearnedCount: payload.wordsLearnedCount,
        correctedErrorsCount: payload.profile.correctedErrorsCount,
        audioExercisesCount: payload.profile.audioExercisesCount,
        dailyGoalXp: Math.max(10, Math.min(500, payload.profile.dailyGoalXp)),
        referenceLanguage: payload.profile.referenceLanguage,
        activeTargetVariant: payload.profile.activeTargetVariant,
        activeLevel: payload.profile.activeLevel,
        privacy: payload.profile.privacy,
        notificationPrefs: payload.profile.notificationPrefs,
        ...(payload.theme
          ? {
              theme: {
                mode: payload.theme.mode,
                accentColor: payload.theme.accentColor,
                buttonColor: payload.theme.buttonColor,
                buttonStyle: payload.theme.buttonStyle,
                buttonGradientEnd: payload.theme.buttonGradientEnd,
                backgroundStyle: payload.theme.backgroundStyle,
                audioAutoPlay: payload.theme.audioAutoPlay,
                audioSpeed: payload.theme.audioSpeed,
                notificationsEnabled: payload.theme.notificationsEnabled,
                reminderTime: payload.theme.reminderTime,
                soundEffects: payload.theme.soundEffects,
                soundEffectsVolume: payload.theme.soundEffectsVolume,
                reducedMotion: payload.theme.reducedMotion,
                showPronunciationHints: payload.theme.showPronunciationHints,
                ...(payload.theme.headingColor ? { headingColor: payload.theme.headingColor } : {}),
                ...(payload.theme.textColor ? { textColor: payload.theme.textColor } : {}),
                ...(payload.theme.mutedTextColor ? { mutedTextColor: payload.theme.mutedTextColor } : {}),
                ...(payload.theme.accentTextColor ? { accentTextColor: payload.theme.accentTextColor } : {}),
              },
              ...(payload.theme.updatedAt
                ? { themeUpdatedAt: payload.theme.updatedAt.slice(0, 40) }
                : {}),
            }
          : {}),
        mascot: deleteField(),
        mascotUpdatedAt: deleteField(),
        unlockedBadgeIds: payload.unlockedBadgeIds.slice(0, 40),
        badgeDates: payload.profile.badgeDates,
        unlockedTrophyIds: payload.unlockedTrophyIds.slice(0, 40),
        trophyDates: payload.profile.trophyDates,
        unlockedItems: payload.profile.unlockedItems.slice(0, 60),
        studyDates: payload.profile.studyDates.slice(-180),
        updatedAt: serverTimestamp(),
      };

      const p = payload.profile.privacy;
      const showLangs = p.showLanguages !== false;
      // ZERO PII: never include email in publicProfiles
      const publicData: Record<string, unknown> = {
        uid: user.uid,
        isPublic: Boolean(p.isPublic),
        displayName: safeName,
        ...(validUsername ? { username: validUsername } : {}),
        usernameLower: (validUsername || safeName.toLowerCase()).slice(0, 50),
        bio: (payload.profile.bio || '').slice(0, 160),
        avatarId: (payload.profile.avatarId || 'orbit').slice(0, 40),
        frameId: (payload.profile.frameId || 'none').slice(0, 40),
        totalXp: p.showXp ? Math.max(0, Math.round(payload.profile.totalXp)) : 0,
        weeklyXp: Math.max(0, Math.round(payload.weeklyXp)),
        weekId,
        leagueTier: payload.leagueTier,
        streakDays: p.showStreak ? Math.max(0, Math.round(payload.profile.streakDays)) : 0,
        longestStreak: p.showStreak ? Math.max(0, Math.round(payload.profile.longestStreak)) : 0,
        showStreak: Boolean(p.showStreak),
        showXp: Boolean(p.showXp),
        showProgress: Boolean(p.showProgress),
        showAchievements: Boolean(p.showAchievements),
        showLanguages: Boolean(showLangs),
        allowMessages: Boolean(p.allowMessages),
        languagesCount: showLangs ? Math.max(payload.languagesCount, activeLanguages.length) : 0,
        activeLanguages: showLangs ? activeLanguages : [],
        completedLessonsCount: p.showProgress ? payload.completedLessonsCount : 0,
        wordsLearnedCount: p.showProgress ? payload.wordsLearnedCount : 0,
        unlockedBadgeIds: p.showAchievements ? payload.unlockedBadgeIds.slice(0, 40) : [],
        unlockedTrophyIds: p.showAchievements ? payload.unlockedTrophyIds.slice(0, 40) : [],
        joinedAt,
        lastActiveDate: new Date().toISOString().slice(0, 10),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, userPath), privateData, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, userPath);
      }

      try {
        await setDoc(doc(db, pubPath), publicData, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, pubPath);
      }
    },
    [user]
  );

  const fetchCloudUserPreferences = useCallback(
    async (targetUid?: string): Promise<CloudUserPrefs | null> => {
      const id = targetUid || auth.currentUser?.uid || user?.uid;
      if (!id) return null;
      try {
        const snap = await getDoc(doc(db, 'users', id));
        if (!snap.exists()) return null;
        const data = snap.data() as Record<string, unknown>;
        return {
          displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
          username: typeof data.username === 'string' ? data.username : undefined,
          bio: typeof data.bio === 'string' ? data.bio : undefined,
          dailyGoalXp: typeof data.dailyGoalXp === 'number' ? data.dailyGoalXp : undefined,
          avatarId: typeof data.avatarId === 'string' ? data.avatarId : undefined,
          frameId: typeof data.frameId === 'string' ? data.frameId : undefined,
          profileEffectId: typeof data.profileEffectId === 'string' ? data.profileEffectId : undefined,
          equippedAccentId: typeof data.equippedAccentId === 'string' ? data.equippedAccentId : undefined,
          unlockedItems: Array.isArray(data.unlockedItems)
            ? data.unlockedItems.filter((x): x is string => typeof x === 'string')
            : undefined,
          gems: typeof data.gems === 'number' ? data.gems : undefined,
          streakDays: typeof data.streakDays === 'number' ? data.streakDays : undefined,
          longestStreak: typeof data.longestStreak === 'number' ? data.longestStreak : undefined,
          lastStudyDate: typeof data.lastStudyDate === 'string' && data.lastStudyDate ? data.lastStudyDate : undefined,
          streakFreezes: typeof data.streakFreezes === 'number' ? data.streakFreezes : undefined,
          usedStreakFreezes: typeof data.usedStreakFreezes === 'number' ? data.usedStreakFreezes : undefined,
          protectedDates: Array.isArray(data.protectedDates)
            ? data.protectedDates.filter((x): x is string => typeof x === 'string')
            : undefined,
          studyDates: Array.isArray(data.studyDates)
            ? data.studyDates.filter((x): x is string => typeof x === 'string')
            : undefined,
          totalXp: typeof data.totalXp === 'number' ? data.totalXp : undefined,
          theme: data.theme && typeof data.theme === 'object' ? (data.theme as Partial<ThemePreferences>) : undefined,
          themeUpdatedAt: typeof data.themeUpdatedAt === 'string' ? data.themeUpdatedAt : undefined,
        };
      } catch {
        return null;
      }
    },
    [user]
  );

  const checkUsernameAvailability = useCallback(
    async (
      rawUsername: string
    ): Promise<{ available: boolean; normalized: string; reason?: string }> => {
      const normalized = normalizeUsername(rawUsername);
      if (!USERNAME_RE.test(normalized)) {
        return {
          available: false,
          normalized,
          reason: 'Usa 3 a 24 caracteres (letras minúsculas, números e _).',
        };
      }
      if (RESERVED_USERNAMES.has(normalized)) {
        return {
          available: false,
          normalized,
          reason: 'Este nome de utilizador está reservado.',
        };
      }
      if (!user) {
        return {
          available: false,
          normalized,
          reason: 'Inicia sessão para verificar a disponibilidade.',
        };
      }
      try {
        const snap = await getDoc(doc(db, 'usernames', normalized));
        if (!snap.exists()) {
          return { available: true, normalized };
        }
        const data = snap.data() as { uid?: string };
        if (data.uid === user.uid) {
          return { available: true, normalized, reason: 'Este já é o teu nome de utilizador.' };
        }
        return {
          available: false,
          normalized,
          reason: 'Este nome de utilizador já está a ser utilizado.',
        };
      } catch {
        return {
          available: false,
          normalized,
          reason: 'Não foi possível verificar agora. Tenta novamente.',
        };
      }
    },
    [user]
  );

  const claimUsername = useCallback(
    async (rawUsername: string): Promise<{ ok: boolean; username?: string; error?: string }> => {
      if (!user) {
        return { ok: false, error: 'Inicia sessão para definir o teu nome de utilizador.' };
      }
      if (!user.emailVerified) {
        return {
          ok: false,
          error: 'Confirma o teu email primeiro para reservar um nome de utilizador único.',
        };
      }
      const normalized = normalizeUsername(rawUsername);
      if (!USERNAME_RE.test(normalized)) {
        return {
          ok: false,
          error: 'Usa 3 a 24 caracteres (letras minúsculas, números e _).',
        };
      }
      if (RESERVED_USERNAMES.has(normalized)) {
        return { ok: false, error: 'Este nome de utilizador está reservado.' };
      }

      try {
        await runTransaction(db, async (tx) => {
          const newRef = doc(db, 'usernames', normalized);
          const userRef = doc(db, 'users', user.uid);
          const pubRef = doc(db, 'publicProfiles', user.uid);

          const [newSnap, userSnap, pubSnap] = await Promise.all([
            tx.get(newRef),
            tx.get(userRef),
            tx.get(pubRef),
          ]);

          if (newSnap.exists()) {
            const ownerUid = (newSnap.data() as { uid?: string }).uid;
            if (ownerUid && ownerUid !== user.uid) {
              throw new Error('USERNAME_TAKEN');
            }
          }

          const existingUser = userSnap.exists()
            ? (userSnap.data() as { username?: string; usernameChangedAt?: { toMillis?: () => number } })
            : {};
          const oldUsername = existingUser.username;

          if (oldUsername === normalized) {
            return;
          }

          // Enforce 7-day cooldown only when changing an already-set username
          if (oldUsername && existingUser.usernameChangedAt?.toMillis) {
            const elapsed = Date.now() - existingUser.usernameChangedAt.toMillis();
            if (elapsed < USERNAME_COOLDOWN_MS) {
              const daysLeft = Math.max(1, Math.ceil((USERNAME_COOLDOWN_MS - elapsed) / 86400000));
              throw new Error(`COOLDOWN:${daysLeft}`);
            }
          }

          if (!newSnap.exists()) {
            tx.set(newRef, {
              usernameLower: normalized,
              uid: user.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          if (oldUsername && oldUsername !== normalized && USERNAME_RE.test(oldUsername)) {
            tx.delete(doc(db, 'usernames', oldUsername));
          }

          if (userSnap.exists()) {
            tx.update(userRef, {
              username: normalized,
              usernameLower: normalized,
              usernameChangedAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          if (pubSnap.exists()) {
            tx.update(pubRef, {
              username: normalized,
              usernameLower: normalized,
              updatedAt: serverTimestamp(),
            });
          }
        });

        return { ok: true, username: normalized };
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg === 'USERNAME_TAKEN') {
          return { ok: false, error: 'Este nome de utilizador já está a ser utilizado.' };
        }
        if (msg.startsWith('COOLDOWN:')) {
          const days = msg.split(':')[1] || '7';
          return {
            ok: false,
            error: `Podes voltar a alterar o teu nome de utilizador dentro de ${days} ${
              days === '1' ? 'dia' : 'dias'
            }.`,
          };
        }
        return {
          ok: false,
          error: 'Não foi possível guardar o nome de utilizador neste momento.',
        };
      }
    },
    [user]
  );

  const recordCloudCoinEntry = useCallback(
    async (entry: { type: 'earn' | 'spend'; amount: number; reason: string; itemId?: string }) => {
      if (!user || !user.emailVerified || entry.amount <= 0) return;
      const path = `users/${user.uid}/coinLedger`;
      try {
        await addDoc(collection(db, path), {
          ownerId: user.uid,
          type: entry.type,
          amount: Math.round(entry.amount),
          reason: entry.reason.slice(0, 140),
          ...(entry.itemId ? { itemId: entry.itemId.slice(0, 64) } : {}),
          createdAt: serverTimestamp(),
        });
      } catch {
        // local ledger already persisted
      }
    },
    [user]
  );

  const fetchCloudCoinLedger = useCallback(
    async (targetUid?: string): Promise<CoinTransaction[]> => {
      const id = targetUid || auth.currentUser?.uid || user?.uid;
      if (!id) return [];
      try {
        const q = query(
          collection(db, `users/${id}/coinLedger`),
          where('ownerId', '==', id),
          limit(100)
        );
        const snap = await getDocs(q);
        const rows: CoinTransaction[] = [];
        snap.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          const ts = data.createdAt as { toDate?: () => Date } | string | undefined;
          const createdAt =
            ts && typeof ts === 'object' && typeof ts.toDate === 'function'
              ? ts.toDate().toISOString()
              : typeof ts === 'string'
              ? ts
              : new Date().toISOString();
          if (
            (data.type === 'earn' || data.type === 'spend') &&
            typeof data.amount === 'number' &&
            typeof data.reason === 'string'
          ) {
            rows.push({
              id: `cloud_${d.id}`,
              type: data.type,
              amount: data.amount,
              reason: data.reason,
              itemId: typeof data.itemId === 'string' ? data.itemId : undefined,
              createdAt,
            });
          }
        });
        rows.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        return rows.slice(0, 50);
      } catch {
        return [];
      }
    },
    [user]
  );

  const searchLearners = useCallback(
    async (searchTerm: string): Promise<PublicLearnerProfile[]> => {
      if (!user) return [];
      const cleanRaw = searchTerm.trim().toLowerCase();
      const cleanHandle = normalizeUsername(searchTerm);
      const found = new Map<string, PublicLearnerProfile>();

      try {
        // 1. Exact @username registry lookup (fast & works even beyond 50 profiles)
        if (cleanHandle && USERNAME_RE.test(cleanHandle)) {
          const uSnap = await getDoc(doc(db, 'usernames', cleanHandle));
          if (uSnap.exists()) {
            const targetUid = (uSnap.data() as { uid?: string }).uid;
            if (targetUid && targetUid !== user.uid) {
              try {
                const pSnap = await getDoc(doc(db, 'publicProfiles', targetUid));
                if (pSnap.exists()) {
                  const data = pSnap.data() as PublicLearnerProfile;
                  if (data.isPublic) found.set(data.uid, data);
                }
              } catch {
                // private profile
              }
            }
          }
        }

        // 2. Bounded public directory query matching displayName or username
        const q = query(
          collection(db, 'publicProfiles'),
          where('isPublic', '==', true),
          limit(50)
        );
        const snap = await getDocs(q);
        snap.forEach((d) => {
          const data = d.data() as PublicLearnerProfile;
          if (data.uid === user.uid) return;
          if (
            !cleanRaw ||
            (data.username && data.username.includes(cleanHandle)) ||
            data.usernameLower.includes(cleanHandle) ||
            data.usernameLower.includes(cleanRaw) ||
            data.displayName.toLowerCase().includes(cleanRaw)
          ) {
            found.set(data.uid, data);
          }
        });
        return Array.from(found.values());
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'publicProfiles');
      }
    },
    [user]
  );

  const fetchLeagueParticipants = useCallback(async (): Promise<PublicLearnerProfile[]> => {
    if (!user) return [];
    const weekId = getCurrentWeekId();
    try {
      const q = query(
        collection(db, 'publicProfiles'),
        where('isPublic', '==', true),
        where('weekId', '==', weekId),
        orderBy('weeklyXp', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      const list: PublicLearnerProfile[] = [];
      snap.forEach((d) => list.push(d.data() as PublicLearnerProfile));
      return list;
    } catch {
      // Fallback query without composite index if index is still building
      try {
        const qSimple = query(
          collection(db, 'publicProfiles'),
          where('isPublic', '==', true),
          limit(50)
        );
        const snap = await getDocs(qSimple);
        const list: PublicLearnerProfile[] = [];
        snap.forEach((d) => {
          const data = d.data() as PublicLearnerProfile;
          if (data.weekId === weekId) list.push(data);
        });
        return list.sort((a, b) => b.weeklyXp - a.weeklyXp);
      } catch {
        return [];
      }
    }
  }, [user]);

  const fetchFriendProfiles = useCallback(
    async (uids: string[]): Promise<Record<string, PublicLearnerProfile>> => {
      if (!user || uids.length === 0) return {};
      const out: Record<string, PublicLearnerProfile> = {};
      await Promise.all(
        Array.from(new Set(uids))
          .slice(0, 30)
          .map(async (targetUid) => {
            try {
              const snap = await getDoc(doc(db, 'publicProfiles', targetUid));
              if (snap.exists()) {
                out[targetUid] = snap.data() as PublicLearnerProfile;
              }
            } catch {
              // skip inaccessible/private profile
            }
          })
      );
      return out;
    },
    [user]
  );

  const sendFriendRequest = useCallback(
    async (
      targetUid: string,
      senderName: string,
      meta?: { senderUsername?: string; senderAvatarId?: string }
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!user || targetUid === user.uid) {
        return { ok: false, error: 'Não podes enviar um pedido a ti próprio.' };
      }
      if (!user.emailVerified) {
        return {
          ok: false,
          error: 'Confirma o teu email primeiro para enviar pedidos de amizade.',
        };
      }
      const fid = getSortedPairId(user.uid, targetUid);
      const [userA, userB] = user.uid < targetUid ? [user.uid, targetUid] : [targetUid, user.uid];
      try {
        const existingSnap = await getDoc(doc(db, 'friendships', fid));
        if (existingSnap.exists()) {
          const st = (existingSnap.data() as FriendshipRecord).status;
          if (st === 'accepted') return { ok: false, error: 'Já são amigos.' };
          if (st === 'pending') return { ok: false, error: 'Já existe um pedido pendente.' };
          if (st === 'declined') {
            return {
              ok: false,
              error: 'Este pedido já foi recusado anteriormente.',
            };
          }
        }
        await setDoc(doc(db, 'friendships', fid), {
          id: fid,
          userA,
          userB,
          requesterId: user.uid,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const handleLabel = meta?.senderUsername ? ` (@${meta.senderUsername})` : '';
        await addDoc(collection(db, `users/${targetUid}/notifications`), {
          recipientId: targetUid,
          senderId: user.uid,
          senderName: senderName.slice(0, 60),
          ...(meta?.senderUsername && USERNAME_RE.test(meta.senderUsername)
            ? { senderUsername: meta.senderUsername }
            : {}),
          ...(meta?.senderAvatarId ? { senderAvatarId: meta.senderAvatarId.slice(0, 40) } : {}),
          friendshipId: fid,
          type: 'friend_request',
          title: 'Novo pedido de amizade',
          body: `${senderName}${handleLabel} quer acompanhar a tua aprendizagem no ORYON.`,
          read: false,
          createdAt: serverTimestamp(),
        });
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'Não foi possível enviar o pedido. Verifica se existe algum bloqueio entre contas.',
        };
      }
    },
    [user]
  );

  const respondFriendRequest = useCallback(
    async (
      friendship: FriendshipRecord,
      accept: boolean,
      responderName: string,
      meta?: { senderUsername?: string; senderAvatarId?: string; notifId?: string }
    ) => {
      if (!user) return;
      try {
        await updateDoc(doc(db, 'friendships', friendship.id), {
          status: accept ? 'accepted' : 'declined',
          updatedAt: serverTimestamp(),
        });
        if (meta?.notifId) {
          await updateDoc(doc(db, `users/${user.uid}/notifications`, meta.notifId), {
            read: true,
          }).catch(() => undefined);
        }
        if (accept) {
          const handleLabel = meta?.senderUsername ? ` (@${meta.senderUsername})` : '';
          await addDoc(collection(db, `users/${friendship.requesterId}/notifications`), {
            recipientId: friendship.requesterId,
            senderId: user.uid,
            senderName: responderName.slice(0, 60),
            ...(meta?.senderUsername && USERNAME_RE.test(meta.senderUsername)
              ? { senderUsername: meta.senderUsername }
              : {}),
            ...(meta?.senderAvatarId ? { senderAvatarId: meta.senderAvatarId.slice(0, 40) } : {}),
            friendshipId: friendship.id,
            type: 'friend_accepted',
            title: 'Pedido de amizade aceite',
            body: `${responderName}${handleLabel} aceitou o teu pedido de amizade.`,
            read: false,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `friendships/${friendship.id}`);
      }
    },
    [user]
  );

  const removeFriendship = useCallback(
    async (friendshipId: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'friendships', friendshipId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `friendships/${friendshipId}`);
      }
    },
    [user]
  );

  const ensureConversation = useCallback(
    async (friendUid: string): Promise<string> => {
      if (!user) throw new Error('Inicia sessão para enviar mensagens.');
      const convId = getSortedPairId(user.uid, friendUid);
      const [userA, userB] = user.uid < friendUid ? [user.uid, friendUid] : [friendUid, user.uid];
      const ref = doc(db, 'conversations', convId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          id: convId,
          userA,
          userB,
          unreadForUserA: 0,
          unreadForUserB: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return convId;
    },
    [user]
  );

  const sendChatMessage = useCallback(
    async (params: {
      friendUid: string;
      text: string;
      kind: 'text' | 'encouragement';
      senderName: string;
    }) => {
      if (!user) return;
      const clean = params.text.trim().slice(0, 1000);
      if (!clean) return;
      const convId = await ensureConversation(params.friendUid);
      const isUserA = user.uid < params.friendUid;
      try {
        await addDoc(collection(db, `conversations/${convId}/messages`), {
          senderId: user.uid,
          recipientId: params.friendUid,
          text: clean,
          kind: params.kind,
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'conversations', convId), {
          lastMessageText: clean.slice(0, 180),
          lastSenderId: user.uid,
          lastMessageAt: serverTimestamp(),
          ...(isUserA ? { unreadForUserB: increment(1) } : { unreadForUserA: increment(1) }),
          updatedAt: serverTimestamp(),
        });
        await addDoc(collection(db, `users/${params.friendUid}/notifications`), {
          recipientId: params.friendUid,
          senderId: user.uid,
          senderName: params.senderName.slice(0, 60),
          type: params.kind === 'encouragement' ? 'encouragement' : 'message',
          title:
            params.kind === 'encouragement'
              ? `${params.senderName} enviou-te um incentivo`
              : `Nova mensagem de ${params.senderName}`,
          body: clean.slice(0, 200),
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `conversations/${convId}/messages`);
      }
    },
    [user, ensureConversation]
  );

  const markConversationRead = useCallback(
    async (convId: string, userA: string) => {
      if (!user) return;
      try {
        await updateDoc(doc(db, 'conversations', convId), {
          ...(user.uid === userA ? { unreadForUserA: 0 } : { unreadForUserB: 0 }),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // ignore if doc doesn't exist yet
      }
    },
    [user]
  );

  const blockUser = useCallback(
    async (targetUid: string) => {
      if (!user || targetUid === user.uid) return;
      try {
        await setDoc(doc(db, `users/${user.uid}/blocked`, targetUid), {
          ownerId: user.uid,
          blockedUid: targetUid,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/blocked/${targetUid}`);
      }
    },
    [user]
  );

  const unblockUser = useCallback(
    async (targetUid: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, `users/${user.uid}/blocked`, targetUid));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/blocked/${targetUid}`);
      }
    },
    [user]
  );

  const reportMessage = useCallback(
    async (params: {
      reportedUserId: string;
      conversationId: string;
      messageId: string;
      messagePreview: string;
      reason: string;
    }) => {
      if (!user) return;
      try {
        await addDoc(collection(db, 'messageReports'), {
          reporterId: user.uid,
          reportedUserId: params.reportedUserId,
          conversationId: params.conversationId,
          messageId: params.messageId,
          messagePreview: params.messagePreview.slice(0, 300),
          reason: params.reason.slice(0, 300),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'messageReports');
      }
    },
    [user]
  );

  const reportUser = useCallback(
    async (params: { reportedUserId: string; reason: string }) => {
      if (!user || params.reportedUserId === user.uid) return;
      try {
        await addDoc(collection(db, 'userReports'), {
          reporterId: user.uid,
          reportedUserId: params.reportedUserId,
          reason: params.reason.trim().slice(0, 300),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'userReports');
      }
    },
    [user]
  );

  const markRemoteNotificationRead = useCallback(
    async (notifId: string) => {
      if (!user) return;
      try {
        await updateDoc(doc(db, `users/${user.uid}/notifications`, notifId), {
          read: true,
        });
      } catch {
        // ignore
      }
    },
    [user]
  );

  const deleteRemoteNotification = useCallback(
    async (notifId: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, `users/${user.uid}/notifications`, notifId));
      } catch {
        // ignore
      }
    },
    [user]
  );

  const subscribeMessages = useCallback(
    (convId: string, cb: (msgs: ChatMessageRecord[]) => void) => {
      if (!user) return () => {};
      const q = query(
        collection(db, `conversations/${convId}/messages`),
        orderBy('createdAt', 'asc'),
        limit(100)
      );
      return onSnapshot(
        q,
        (snap) => {
          const list: ChatMessageRecord[] = [];
          snap.forEach((d) =>
            list.push({ id: d.id, ...(d.data() as Omit<ChatMessageRecord, 'id'>) })
          );
          cb(list);
        },
        () => cb([])
      );
    },
    [user]
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        resendVerificationEmail,
        clearAuthError,
        signOutUser,
        syncProfileToCloud,
        fetchCloudUserPreferences,
        recordCloudCoinEntry,
        fetchCloudCoinLedger,
        searchLearners,
        checkUsernameAvailability,
        claimUsername,
        fetchLeagueParticipants,
        fetchFriendProfiles,
        sendFriendRequest,
        respondFriendRequest,
        removeFriendship,
        ensureConversation,
        sendChatMessage,
        markConversationRead,
        blockUser,
        unblockUser,
        reportMessage,
        reportUser,
        markRemoteNotificationRead,
        deleteRemoteNotification,
        friendships,
        conversations,
        remoteNotifications,
        blockedUids,
        subscribeMessages,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error('useFirebase deve ser usado dentro de FirebaseProvider.');
  return ctx;
}
