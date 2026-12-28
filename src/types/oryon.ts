export type NavSection =
  | 'home'
  | 'courses'
  | 'practice'
  | 'friends'
  | 'leagues'
  | 'missions'
  | 'shop'
  | 'dictionary'
  | 'tutor'
  | 'profile'
  | 'settings';

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type LeagueTierName = 'Bronze' | 'Prata' | 'Ouro' | 'Safira' | 'Rubi' | 'Diamante';

export type ReferenceLanguageCode =
  | 'pt-PT'
  | 'pt-BR'
  | 'en-GB'
  | 'en-US'
  | 'es-ES'
  | 'es-419'
  | 'fr-FR'
  | 'fr-CA';

export type CourseAvailability = 'complete' | 'starter' | 'planned';

export type LanguageRegion =
  | 'Europa'
  | 'América'
  | 'Ásia e Médio Oriente'
  | 'África';

export interface LanguageVariant {
  code: string;
  label: string;
  flag: string;
  speechLang: string;
  region?: LanguageRegion;
  note?: string;
}

export interface LanguageEntry {
  baseCode: string;
  name: string;
  nativeName: string;
  flag: string;
  region: LanguageRegion;
  availability: CourseAvailability;
  availableLevels: CEFRLevel[];
  speechLang: string;
  rtl?: boolean;
  variants: LanguageVariant[];
}

export type ExerciseType =
  | 'intro_word'
  | 'choose_translation'
  | 'match_pairs'
  | 'complete_word'
  | 'complete_sentence'
  | 'order_words'
  | 'translate_word'
  | 'translate_sentence'
  | 'listen_pick'
  | 'choose_pronunciation'
  | 'answer_question'
  | 'fix_error'
  | 'complete_dialogue'
  | 'reading_comprehension'
  | 'write_word'
  | 'review_vocab';

export type SkillCategory =
  | 'vocabulario'
  | 'gramatica'
  | 'leitura'
  | 'escrita'
  | 'pronuncia'
  | 'conversacao'
  | 'revisao';

export interface VocabPair {
  id: string;
  word: string;
  translation: string;
  pronunciation?: string;
  partOfSpeech?: string;
  exampleTarget?: string;
  exampleRef?: string;
  variantNote?: string;
}

export interface ExerciseItem {
  id: string;
  type: ExerciseType;
  promptLabel: string;
  targetText?: string;
  referenceText?: string;
  pronunciation?: string;
  wordToComplete?: string;
  missingPart?: string;
  options?: string[];
  correctAnswer?: string;
  acceptedAnswers?: string[];
  wordBank?: string[];
  correctOrder?: string[];
  pairs?: { id: string; left: string; right: string; pronunciation?: string }[];
  dialogue?: { speaker: string; text: string; isBlank?: boolean }[];
  passage?: string;
  explanation: string;
  glossary: Record<string, { translation: string; pronunciation?: string }>;
  skill: SkillCategory;
  xp: number;
}

export interface LessonDefinition {
  id: string;
  unitId: string;
  lessonNumber: number;
  title: string;
  subtitle: string;
  skill: SkillCategory;
  xpReward: number;
  estimatedMinutes: number;
  stageLabel: string;
  exercises: ExerciseItem[];
}

export interface UnitDefinition {
  id: string;
  courseKey: string;
  level: CEFRLevel;
  unitNumber: number;
  title: string;
  description: string;
  themeColor: string;
  lessons: LessonDefinition[];
}

export interface DictionaryEntry {
  id: string;
  languageBase: string;
  variantCode: string;
  word: string;
  translation: string;
  meaning: string;
  pronunciation: string;
  partOfSpeech: string;
  example: string;
  exampleTranslation: string;
  synonyms: string[];
  antonyms: string[];
  level: CEFRLevel;
  variantNote?: string;
}

export interface MistakeRecord {
  id: string;
  courseKey: string;
  lessonId: string;
  lessonTitle: string;
  exerciseId: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  timestamp: string;
  reviewed: boolean;
}

export interface StudySessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  courseKey: string;
  lessonTitle: string;
  xpEarned: number;
  accuracy: number;
  minutes: number;
  exercisesCount: number;
  correctedErrors?: number;
  audioExercises?: number;
}

export interface LanguageProgress {
  courseKey: string; // `${targetVariant}__${referenceVariant}`
  targetVariant: string;
  referenceVariant: ReferenceLanguageCode;
  level: CEFRLevel;
  completedLessonIds: string[];
  learnedWords: string[];
  xp: number;
  correctAnswers: number;
  totalAnswers: number;
  lastLessonId?: string;
  lastStudiedAt?: string;
  lessonBestAccuracy?: Record<string, number>;
  skillStats: Record<SkillCategory, { correct: number; total: number }>;
}

export interface PrivacySettings {
  isPublic: boolean;
  showStreak: boolean;
  showXp: boolean;
  showProgress: boolean;
  showAchievements: boolean;
  showLanguages?: boolean;
  allowMessages: boolean;
}

export type NotificationType =
  | 'friend_request'
  | 'friend_accepted'
  | 'message'
  | 'encouragement'
  | 'friend_studying'
  | 'badge'
  | 'trophy'
  | 'reward'
  | 'streak_risk'
  | 'league_rank';

export interface NotificationPrefs {
  badges: boolean;
  trophies: boolean;
  rewards: boolean;
  friendRequests: boolean;
  messages: boolean;
  friendStudying: boolean;
  streakRisk: boolean;
  leagueRank: boolean;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  senderId?: string;
  senderName?: string;
  senderUsername?: string;
  senderAvatarId?: string;
  friendshipId?: string;
  remote?: boolean;
}

export interface CoinTransaction {
  id: string;
  type: 'earn' | 'spend';
  amount: number;
  reason: string;
  itemId?: string;
  createdAt: string;
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  condition: string;
  iconKey:
    | 'footprints'
    | 'compass'
    | 'globe'
    | 'book'
    | 'flame'
    | 'graduation'
    | 'refresh'
    | 'headphones';
  accent: string;
  progress: number;
  target: number;
  unlocked: boolean;
  unlockedAt?: string;
}

export type TrophyTier = 'Bronze' | 'Prata' | 'Ouro' | 'Diamante';

export interface TrophyItem {
  id: string;
  title: string;
  description: string;
  condition: string;
  tier: TrophyTier;
  progress: number;
  target: number;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  username?: string;
  usernameChangedAt?: string | null;
  bio: string;
  avatarId: string;
  frameId: string;
  profileEffectId: string;
  createdAt: string;
  dailyGoalXp: number;
  referenceLanguage: ReferenceLanguageCode;
  activeTargetVariant: string;
  activeLevel: CEFRLevel;
  streakDays: number;
  longestStreak: number;
  lastStudyDate: string | null;
  lastStreakIncrementDate: string | null;
  protectedDates: string[];
  studyDates: string[];
  totalXp: number;
  gems: number;
  streakFreezes: number;
  usedStreakFreezes: number;
  correctedErrorsCount: number;
  audioExercisesCount: number;
  unlockedItems: string[];
  equippedAccentId?: string;
  badgeDates: Record<string, string>;
  trophyDates: Record<string, string>;
  lastLeagueTier: LeagueTierName;
  privacy: PrivacySettings;
  notificationPrefs: NotificationPrefs;
}

export interface ThemePreferences {
  mode: 'dark' | 'light';
  accentColor: string;
  buttonColor: string;
  buttonStyle: 'solid' | 'gradient';
  buttonGradientEnd: string;
  backgroundStyle: 'obsidian' | 'midnight' | 'slate' | 'paper' | 'mist';
  audioAutoPlay: boolean;
  audioSpeed: number;
  notificationsEnabled: boolean;
  reminderTime: string;
  soundEffects: boolean;
  soundEffectsVolume: number;
  reducedMotion: boolean;
  showPronunciationHints: boolean;
  headingColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  accentTextColor?: string;
  updatedAt?: string;
}

export interface CollapsePreferences {
  languageBarCollapsed: boolean;
  levelHeaderCollapsed: boolean;
  levelInfoCollapsed: boolean;
  coursesCollapsed: boolean;
  collapsedUnitIds: string[];
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardXp: number;
  rewardGems: number;
  unit: string;
  claimed: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progress: number;
  target: number;
  category: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  timestamp: string;
  targetVariant?: string;
  referenceVariant?: string;
  errorCode?: string;
}

export interface ShopItem {
  id: string;
  title: string;
  description: string;
  costGems: number;
  category: 'powerup' | 'appearance' | 'avatar' | 'frame' | 'effect';
  actionType: 'freeze' | 'accent' | 'avatar' | 'frame' | 'effect';
  accentValue?: string;
  previewValue?: string;
}

export interface PublicLearnerProfile {
  uid: string;
  isPublic: boolean;
  displayName: string;
  username?: string;
  usernameLower: string;
  bio?: string;
  avatarId?: string;
  frameId?: string;
  totalXp: number;
  weeklyXp: number;
  weekId: string;
  leagueTier: LeagueTierName;
  streakDays?: number;
  longestStreak?: number;
  showStreak?: boolean;
  showXp?: boolean;
  showProgress?: boolean;
  showAchievements?: boolean;
  showLanguages?: boolean;
  allowMessages?: boolean;
  languagesCount?: number;
  activeLanguages?: string[];
  completedLessonsCount?: number;
  wordsLearnedCount?: number;
  unlockedBadgeIds?: string[];
  unlockedTrophyIds?: string[];
  isStudyingNow?: boolean;
  joinedAt?: string;
  lastActiveDate?: string;
}

export interface FriendshipRecord {
  id: string;
  userA: string;
  userB: string;
  requesterId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConversationRecord {
  id: string;
  userA: string;
  userB: string;
  lastMessageText?: string;
  lastSenderId?: string;
  lastMessageAt?: unknown;
  unreadForUserA: number;
  unreadForUserB: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessageRecord {
  id: string;
  senderId: string;
  recipientId: string;
  text: string;
  kind: 'text' | 'encouragement';
  createdAt?: { toDate?: () => Date } | string | null;
}

export type StreakFreezeEvent =
  | { kind: 'unlocked'; available: number; sourceLabel: string; id: number }
  | { kind: 'used'; streakDays: number; protectedDate: string; remaining: number; id: number };

export interface OryonState {
  version: number;
  profile: UserProfile;
  progressByCourse: Record<string, LanguageProgress>;
  mistakes: MistakeRecord[];
  sessions: StudySessionLog[];
  claimedMissionsByDate: Record<string, string[]>;
  theme: ThemePreferences;
  collapse: CollapsePreferences;
  favoriteWords: string[];
  tutorHistory: TutorMessage[];
  hiddenCourseKeys: string[];
  coinLedger: CoinTransaction[];
  notifications: AppNotification[];
  awardedRewardKeys: string[];
}
