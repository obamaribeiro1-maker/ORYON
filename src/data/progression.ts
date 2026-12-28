import type {
  BadgeItem,
  LanguageProgress,
  LeagueTierName,
  ShopItem,
  TrophyItem,
  UnitDefinition,
} from '../types/oryon';
import { getCourseUnits } from './curriculum/builder';

export interface LeagueTierDef {
  name: LeagueTierName;
  minXp: number;
  maxXp: number;
  color: string;
}

export const LEAGUE_TIERS: LeagueTierDef[] = [
  { name: 'Bronze', minXp: 0, maxXp: 99, color: '#B45309' },
  { name: 'Prata', minXp: 100, maxXp: 249, color: '#94A3B8' },
  { name: 'Ouro', minXp: 250, maxXp: 499, color: '#EAB308' },
  { name: 'Safira', minXp: 500, maxXp: 899, color: '#3B82F6' },
  { name: 'Rubi', minXp: 900, maxXp: 1499, color: '#E11D48' },
  { name: 'Diamante', minXp: 1500, maxXp: Infinity, color: '#38BDF8' },
];

export function getLeagueTier(weeklyXp: number): LeagueTierDef {
  const found = LEAGUE_TIERS.find((t) => weeklyXp >= t.minXp && weeklyXp <= t.maxXp);
  return found || LEAGUE_TIERS[0];
}

export interface AvatarDef {
  id: string;
  label: string;
  bg: string;
  symbol: string;
}

export const AVATAR_CATALOG: AvatarDef[] = [
  { id: 'orbit', label: 'Órbita', bg: '#7862C6', symbol: '🪐' },
  { id: 'aurora', label: 'Aurora', bg: '#0EA5E9', symbol: '✦' },
  { id: 'compass', label: 'Bússola', bg: '#10B981', symbol: '◈' },
  { id: 'phoenix', label: 'Chama', bg: '#F59E0B', symbol: '🔥' },
  { id: 'nova', label: 'Nova', bg: '#E11D48', symbol: '❖' },
  { id: 'atlas', label: 'Atlas', bg: '#4F46E5', symbol: '◎' },
];

export interface FrameDef {
  id: string;
  label: string;
  border: string;
  glow?: string;
}

export const FRAME_CATALOG: FrameDef[] = [
  { id: 'none', label: 'Clássica', border: 'var(--oryon-border)' },
  { id: 'violet', label: 'Violeta Orbital', border: '#7862C6', glow: 'rgba(120, 98, 198, 0.45)' },
  { id: 'gold', label: 'Ouro Solar', border: '#EAB308', glow: 'rgba(234, 179, 8, 0.42)' },
  { id: 'diamond', label: 'Diamante Azul', border: '#38BDF8', glow: 'rgba(56, 189, 248, 0.48)' },
  { id: 'emerald', label: 'Esmeralda', border: '#10B981', glow: 'rgba(16, 185, 129, 0.42)' },
];

export const EFFECT_CATALOG: { id: string; label: string; description: string }[] = [
  { id: 'none', label: 'Sem efeito', description: 'Cartão de perfil minimalista.' },
  { id: 'shimmer', label: 'Brilho orbital', description: 'Contorno luminoso suave no perfil.' },
  { id: 'nebula', label: 'Nebulosa discreta', description: 'Gradiente sutil de fundo no cartão.' },
];

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'streak_freeze',
    title: 'Proteção de ofensiva',
    description:
      'Escudo protetor ativado automaticamente se perderes um dia de estudo, mantendo a tua ofensiva.',
    costGems: 80,
    category: 'powerup',
    actionType: 'freeze',
  },
  {
    id: 'accent_emerald',
    title: 'Tema Esmeralda',
    description: 'Desbloqueia um realce verde-esmeralda sóbrio para toda a plataforma.',
    costGems: 120,
    category: 'appearance',
    actionType: 'accent',
    accentValue: '#1E9E7A',
  },
  {
    id: 'accent_cobalt',
    title: 'Tema Azul Cobalto',
    description: 'Desbloqueia um tema azul tecnológico de alto contraste.',
    costGems: 120,
    category: 'appearance',
    actionType: 'accent',
    accentValue: '#3B82F6',
  },
  {
    id: 'accent_amber',
    title: 'Tema Âmbar',
    description: 'Desbloqueia um tom âmbar quente para botões e progresso.',
    costGems: 120,
    category: 'appearance',
    actionType: 'accent',
    accentValue: '#D97706',
  },
  {
    id: 'avatar_aurora',
    title: 'Avatar Aurora',
    description: 'Emblema celeste azul para personalizar o teu perfil.',
    costGems: 90,
    category: 'avatar',
    actionType: 'avatar',
    previewValue: 'aurora',
  },
  {
    id: 'avatar_phoenix',
    title: 'Avatar Chama',
    description: 'Avatar dedicado a quem mantém ofensivas consistentes.',
    costGems: 110,
    category: 'avatar',
    actionType: 'avatar',
    previewValue: 'phoenix',
  },
  {
    id: 'avatar_nova',
    title: 'Avatar Nova',
    description: 'Símbolo rubi de destaque para o teu perfil.',
    costGems: 130,
    category: 'avatar',
    actionType: 'avatar',
    previewValue: 'nova',
  },
  {
    id: 'frame_violet',
    title: 'Moldura Violeta Orbital',
    description: 'Contorno luminoso violeta em volta do teu avatar.',
    costGems: 100,
    category: 'frame',
    actionType: 'frame',
    previewValue: 'violet',
  },
  {
    id: 'frame_gold',
    title: 'Moldura Ouro Solar',
    description: 'Anel dourado para destacar as tuas conquistas.',
    costGems: 160,
    category: 'frame',
    actionType: 'frame',
    previewValue: 'gold',
  },
  {
    id: 'frame_diamond',
    title: 'Moldura Diamante Azul',
    description: 'Anel azul-diamante de alto prestígio no perfil.',
    costGems: 220,
    category: 'frame',
    actionType: 'frame',
    previewValue: 'diamond',
  },
  {
    id: 'effect_shimmer',
    title: 'Efeito Brilho Orbital',
    description: 'Aura discreta em torno do cabeçalho do teu perfil.',
    costGems: 150,
    category: 'effect',
    actionType: 'effect',
    previewValue: 'shimmer',
  },
  {
    id: 'effect_nebula',
    title: 'Efeito Nebulosa Discreta',
    description: 'Fundo cósmico suave no teu cartão de perfil.',
    costGems: 180,
    category: 'effect',
    actionType: 'effect',
    previewValue: 'nebula',
  },
];

export const DEFAULT_UNLOCKED_AVATARS = new Set(['orbit', 'compass', 'atlas']);
export const DEFAULT_UNLOCKED_FRAMES = new Set(['none', 'emerald']);
export const DEFAULT_UNLOCKED_EFFECTS = new Set(['none']);

export function isAvatarOwned(avatarId: string, unlockedItems: string[]): boolean {
  return DEFAULT_UNLOCKED_AVATARS.has(avatarId) || unlockedItems.includes(`avatar_${avatarId}`);
}

export function isFrameOwned(frameId: string, unlockedItems: string[]): boolean {
  return DEFAULT_UNLOCKED_FRAMES.has(frameId) || unlockedItems.includes(`frame_${frameId}`);
}

export function isEffectOwned(effectId: string, unlockedItems: string[]): boolean {
  return DEFAULT_UNLOCKED_EFFECTS.has(effectId) || unlockedItems.includes(`effect_${effectId}`);
}

export function isShopItemOwned(item: ShopItem, unlockedItems: string[]): boolean {
  if (item.actionType === 'freeze') return false;
  return unlockedItems.includes(item.id);
}

export function isShopItemEquipped(
  item: ShopItem,
  profile: {
    avatarId: string;
    frameId: string;
    profileEffectId: string;
    equippedAccentId?: string;
    unlockedItems: string[];
  },
  accentColor?: string
): boolean {
  if (!isShopItemOwned(item, profile.unlockedItems)) return false;
  switch (item.actionType) {
    case 'avatar':
      return Boolean(item.previewValue && profile.avatarId === item.previewValue);
    case 'frame':
      return Boolean(item.previewValue && profile.frameId === item.previewValue);
    case 'effect':
      return Boolean(item.previewValue && profile.profileEffectId === item.previewValue);
    case 'accent':
      if (profile.equippedAccentId) {
        return profile.equippedAccentId === item.id;
      }
      return Boolean(
        item.accentValue &&
          accentColor &&
          accentColor.trim().toLowerCase() === item.accentValue.trim().toLowerCase()
      );
    default:
      return false;
  }
}

/**
 * Single source of truth for progressive lesson unlocking.
 * Rules:
 * - Every accessible unit with lessons in the current level is unlocked.
 * - The first lesson (index 0) of each accessible unit is ALWAYS unlocked —
 *   it never requires a non-existent previous lesson in the same unit.
 * - Every subsequent lesson N (N > 0) inside a unit requires lesson N-1 in
 *   the same unit to be completed.
 * - Re-opening an already completed lesson (even if a replay session leaves
 *   pending errors) must NEVER revoke access to previously unlocked lessons.
 */
export function computeLessonAccess(
  units: UnitDefinition[],
  completedLessonIds: string[],
  _pendingErrorLessonIds: string[] = []
): {
  unlockedLessonIds: Set<string>;
  unlockedUnitIds: Set<string>;
  currentLessonId: string | null;
  completedSet: Set<string>;
} {
  const completedSet = new Set(completedLessonIds);
  const unlockedLessonIds = new Set<string>();
  const unlockedUnitIds = new Set<string>();
  let currentLessonId: string | null = null;

  for (let uIdx = 0; uIdx < units.length; uIdx++) {
    const unit = units[uIdx];
    if (!unit || !Array.isArray(unit.lessons) || unit.lessons.length === 0) continue;

    unlockedUnitIds.add(unit.id);

    for (let lIdx = 0; lIdx < unit.lessons.length; lIdx++) {
      const lesson = unit.lessons[lIdx];
      const prevLesson = lIdx > 0 ? unit.lessons[lIdx - 1] : null;
      const lessonUnlocked =
        lIdx === 0 || Boolean(prevLesson && completedSet.has(prevLesson.id));

      if (lessonUnlocked) {
        unlockedLessonIds.add(lesson.id);
        if (!currentLessonId && !completedSet.has(lesson.id)) {
          currentLessonId = lesson.id;
        }
      }
    }
  }

  return { unlockedLessonIds, unlockedUnitIds, currentLessonId, completedSet };
}

export function countCompletedUnitsAndMasteredCourses(
  progressByCourse: Record<string, LanguageProgress>
): {
  completedUnitsCount: number;
  masteredCoursesCount: number;
  startedLanguagesCount: number;
} {
  let completedUnitsCount = 0;
  let masteredCoursesCount = 0;
  const startedVariants = new Set<string>();

  for (const prog of Object.values(progressByCourse)) {
    if (prog.completedLessonIds.length > 0 || prog.xp > 0) {
      startedVariants.add(prog.targetVariant);
    }
    const doneSet = new Set(prog.completedLessonIds);
    const units = getCourseUnits(prog.targetVariant, prog.referenceVariant, prog.level);
    if (units.length === 0) continue;

    let allUnitsDone = true;
    for (const u of units) {
      if (u.lessons.length > 0 && u.lessons.every((l) => doneSet.has(l.id))) {
        completedUnitsCount += 1;
      } else {
        allUnitsDone = false;
      }
    }
    if (allUnitsDone && units.length > 0) {
      masteredCoursesCount += 1;
    }
  }

  return {
    completedUnitsCount,
    masteredCoursesCount,
    startedLanguagesCount: startedVariants.size,
  };
}

export interface ProgressionMetrics {
  totalLessonsCompleted: number;
  completedUnitsCount: number;
  masteredCoursesCount: number;
  startedLanguagesCount: number;
  totalWordsLearned: number;
  streakDays: number;
  longestStreak: number;
  totalXp: number;
  correctedErrorsCount: number;
  audioExercisesCount: number;
}

export function computeBadges(
  m: ProgressionMetrics,
  badgeDates: Record<string, string>
): BadgeItem[] {
  const bestStreak = Math.max(m.streakDays, m.longestStreak);
  const defs: Omit<BadgeItem, 'unlocked' | 'unlockedAt'>[] = [
    {
      id: 'badge_first_steps',
      title: 'Primeiros passos',
      description: 'Deste o primeiro passo rumo à fluência.',
      condition: 'Concluir a primeira lição',
      iconKey: 'footprints',
      accent: '#7862C6',
      progress: Math.min(m.totalLessonsCompleted, 1),
      target: 1,
    },
    {
      id: 'badge_little_explorer',
      title: 'Pequeno explorador',
      description: 'Completaste toda a tua primeira unidade de estudo.',
      condition: 'Concluir 1 unidade completa',
      iconKey: 'compass',
      accent: '#0EA5E9',
      progress: Math.min(m.completedUnitsCount, 1),
      target: 1,
    },
    {
      id: 'badge_polyglot',
      title: 'Poliglota',
      description: 'Exploraste vários idiomas ao mesmo tempo.',
      condition: 'Começar a aprender 3 idiomas',
      iconKey: 'globe',
      accent: '#10B981',
      progress: Math.min(m.startedLanguagesCount, 3),
      target: 3,
    },
    {
      id: 'badge_word_master',
      title: 'Mestre das palavras',
      description: 'Vocabulário sólido e em crescimento contínuo.',
      condition: 'Aprender 100 palavras',
      iconKey: 'book',
      accent: '#6366F1',
      progress: Math.min(m.totalWordsLearned, 100),
      target: 100,
    },
    {
      id: 'badge_persistent',
      title: 'Persistente',
      description: 'Uma semana inteira a manter o ritmo diário.',
      condition: 'Estudar 7 dias consecutivos',
      iconKey: 'flame',
      accent: '#F59E0B',
      progress: Math.min(bestStreak, 7),
      target: 7,
    },
    {
      id: 'badge_dedicated',
      title: 'Estudante dedicado',
      description: 'Dedicação exemplar ao longo de dezenas de lições.',
      condition: 'Concluir 50 lições',
      iconKey: 'graduation',
      accent: '#8B5CF6',
      progress: Math.min(m.totalLessonsCompleted, 50),
      target: 50,
    },
    {
      id: 'badge_never_quit',
      title: 'Sem desistir',
      description: 'Transformaste erros em aprendizagem real.',
      condition: 'Corrigir 20 erros nas lições',
      iconKey: 'refresh',
      accent: '#E11D48',
      progress: Math.min(m.correctedErrorsCount, 20),
      target: 20,
    },
    {
      id: 'badge_keen_ear',
      title: 'Ouvido atento',
      description: 'Treinaste a compreensão oral com regularidade.',
      condition: 'Concluir 20 exercícios de áudio',
      iconKey: 'headphones',
      accent: '#14B8A6',
      progress: Math.min(m.audioExercisesCount, 20),
      target: 20,
    },
  ];

  return defs.map((d) => {
    const unlocked = d.progress >= d.target;
    return {
      ...d,
      unlocked,
      unlockedAt: unlocked ? badgeDates[d.id] : undefined,
    };
  });
}

export function computeTrophies(
  m: ProgressionMetrics,
  trophyDates: Record<string, string>
): TrophyItem[] {
  const bestStreak = Math.max(m.streakDays, m.longestStreak);
  const defs: Omit<TrophyItem, 'unlocked' | 'unlockedAt'>[] = [
    {
      id: 'trophy_xp_1000',
      title: '1.000 XP acumulados',
      description: 'Um marco importante de dedicação real.',
      condition: 'Acumular 1.000 XP em estudo',
      tier: 'Bronze',
      progress: Math.min(m.totalXp, 1000),
      target: 1000,
    },
    {
      id: 'trophy_units_3',
      title: 'Três unidades concluídas',
      description: 'Progresso consistente em múltiplas etapas.',
      condition: 'Concluir 3 unidades completas',
      tier: 'Bronze',
      progress: Math.min(m.completedUnitsCount, 3),
      target: 3,
    },
    {
      id: 'trophy_languages_5',
      title: 'Cinco idiomas estudados',
      description: 'Curiosidade global sem fronteiras.',
      condition: 'Estudar 5 idiomas diferentes',
      tier: 'Prata',
      progress: Math.min(m.startedLanguagesCount, 5),
      target: 5,
    },
    {
      id: 'trophy_words_500',
      title: '500 palavras aprendidas',
      description: 'Domínio lexical impressionante.',
      condition: 'Aprender 500 palavras ou expressões',
      tier: 'Prata',
      progress: Math.min(m.totalWordsLearned, 500),
      target: 500,
    },
    {
      id: 'trophy_streak_30',
      title: '30 dias de ofensiva',
      description: 'Um mês completo de estudo consistente.',
      condition: 'Alcançar 30 dias consecutivos',
      tier: 'Ouro',
      progress: Math.min(bestStreak, 30),
      target: 30,
    },
    {
      id: 'trophy_lessons_100',
      title: '100 lições concluídas',
      description: 'Persistência extraordinária no percurso.',
      condition: 'Concluir 100 lições reais',
      tier: 'Ouro',
      progress: Math.min(m.totalLessonsCompleted, 100),
      target: 100,
    },
    {
      id: 'trophy_first_language_mastered',
      title: 'Primeiro idioma dominado',
      description: 'Completaste todas as unidades disponíveis de um idioma.',
      condition: 'Concluir 100% de um nível/curso',
      tier: 'Diamante',
      progress: Math.min(m.masteredCoursesCount, 1),
      target: 1,
    },
  ];

  return defs.map((d) => {
    const unlocked = d.progress >= d.target;
    return {
      ...d,
      unlocked,
      unlockedAt: unlocked ? trophyDates[d.id] : undefined,
    };
  });
}

export function getSavedPendingErrorLessonIds(courseKey?: string): string[] {
  if (typeof window === 'undefined') return [];
  const ids: string[] = [];
  const prefix = 'oryon_active_lesson_v1_';
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as {
        courseKey?: string;
        lessonId?: string;
        pendingErrorIds?: string[];
        phase?: string;
        finishedReported?: boolean;
      };
      if (courseKey) {
        const matchesCourse = parsed.courseKey
          ? parsed.courseKey === courseKey
          : k.startsWith(`${prefix}${courseKey}_`);
        if (!matchesCourse) continue;
      }
      if (
        parsed.lessonId &&
        !parsed.finishedReported &&
        parsed.phase !== 'summary' &&
        Array.isArray(parsed.pendingErrorIds) &&
        parsed.pendingErrorIds.length > 0
      ) {
        ids.push(parsed.lessonId);
      }
    }
  } catch {
    // ignore storage issues
  }
  return ids;
}
