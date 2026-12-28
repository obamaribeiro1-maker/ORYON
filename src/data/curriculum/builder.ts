import type {
  CEFRLevel,
  ExerciseItem,
  LessonDefinition,
  ReferenceLanguageCode,
  UnitDefinition,
} from '../../types/oryon';
import { getCourseKey, normalizeVariantCode } from '../languages';
import { UNITS_PART_A, type MultiLangWord, type UnitTemplate } from './unitDataA';
import { UNITS_PART_B } from './unitDataB';
import { EXTENDED_EUROPEAN, type ExtendedCoursePack, type ExtendedUnitPack } from './extendedEuropean';
import { EXTENDED_ASIA_AFRICA } from './extendedAsiaAfrica';

export const ALL_A1_TEMPLATES: UnitTemplate[] = [...UNITS_PART_A, ...UNITS_PART_B];

export const ALL_EXTENDED_COURSES: Record<string, ExtendedCoursePack> = {
  ...EXTENDED_EUROPEAN,
  ...EXTENDED_ASIA_AFRICA,
};

export type CourseContentStatus = 'disponivel' | 'em_preparacao';
export type LearnerProgressStatus = 'nao_iniciado' | 'em_curso' | 'concluido';

export interface CourseAudit {
  courseKey: string;
  targetVariant: string;
  contentStatus: CourseContentStatus;
  progressStatus: LearnerProgressStatus;
  availableLevels: CEFRLevel[];
  missingLevels: CEFRLevel[];
  unitsCount: number;
  lessonsCount: number;
  exercisesCount: number;
  completedLessonsCount: number;
  progressPct: number;
  isFullA1: boolean;
  missingDetails: string[];
}

export function resolveWordForVariant(word: MultiLangWord, variantCode: string): string {
  const code = normalizeVariantCode(variantCode);
  switch (code) {
    case 'pt-BR': return word.ptBR || word.ptPT;
    case 'pt-PT': return word.ptPT;
    case 'en-US': return word.enUS || word.enGB;
    case 'en-GB': return word.enGB;
    case 'es-419': return word.es419 || word.esES;
    case 'es-ES': return word.esES;
    case 'fr-CA': return word.frCA || word.frFR;
    case 'fr-FR': return word.frFR;
    case 'de-DE': return word.deDE;
    case 'it-IT': return word.itIT;
    case 'ja-JP': return word.jaJP;
    default: {
      const base = code.split('-')[0].toLowerCase();
      if (base === 'pt') return word.ptPT;
      if (base === 'en') return word.enGB;
      if (base === 'es') return word.esES;
      if (base === 'fr') return word.frFR;
      if (base === 'de') return word.deDE;
      if (base === 'it') return word.itIT;
      if (base === 'ja') return word.jaJP;
      return word.enGB;
    }
  }
}

export function resolvePronunciationForVariant(word: MultiLangWord, variantCode: string): string | undefined {
  const base = variantCode.split('-')[0];
  switch (base) {
    case 'fr': return word.pronFr;
    case 'de': return word.pronDe;
    case 'it': return word.pronIt;
    case 'en': return word.pronEn;
    case 'es': return word.pronEs;
    case 'pt': return word.pronPt;
    case 'ja': return word.jaRomaji;
    default: return undefined;
  }
}

export function resolveExampleForVariant(word: MultiLangWord, variantCode: string): string | undefined {
  const base = variantCode.split('-')[0];
  switch (base) {
    case 'fr': return word.exFr;
    case 'en': return word.exEn;
    case 'es': return word.exEs;
    case 'pt': return word.exPt;
    case 'de': return word.exDe;
    case 'it': return word.exIt;
    case 'ja': return word.exJa;
    default: return undefined;
  }
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeGlossary(
  items: { target: string; ref: string; pron?: string }[]
): Record<string, { translation: string; pronunciation?: string }> {
  const glossary: Record<string, { translation: string; pronunciation?: string }> = {};
  for (const item of items) {
    const cleanFull = item.target.trim().toLowerCase();
    glossary[cleanFull] = { translation: item.ref, pronunciation: item.pron };
    const tokens = item.target.split(/\s+/);
    if (tokens.length === 1) {
      const stripped = tokens[0].replace(/[.,!?¿¡;:«»"()]/g, '').toLowerCase();
      if (stripped) glossary[stripped] = { translation: item.ref, pronunciation: item.pron };
    }
  }
  return glossary;
}

function buildMask(word: string): { masked: string; missing: string } {
  const clean = word.trim();
  if (clean.length <= 2) return { masked: `${clean[0]}_`, missing: clean.slice(1) };
  const idx = Math.floor(clean.length / 2);
  const missing = clean[idx];
  return { masked: `${clean.slice(0, idx)}_${clean.slice(idx + 1)}`, missing };
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function buildProgressiveLessonsFromVocab(params: {
  unitId: string;
  unitSeed: number;
  tip: string;
  targetBase: string;
  vocab: {
    id: string;
    target: string;
    ref: string;
    pron?: string;
    exTarget?: string;
    exRef?: string;
  }[];
}): LessonDefinition[] {
  const { unitId, unitSeed, tip, targetBase, vocab } = params;
  const glossaryAll = makeGlossary(vocab);
  const lessons: LessonDefinition[] = [];

  const pickOptions = (correctRef: string, seed: number) => {
    const pool = vocab.map((v) => v.ref).filter((r) => r !== correctRef);
    const distractors = deterministicShuffle(Array.from(new Set(pool)), seed).slice(0, 3);
    return deterministicShuffle([correctRef, ...distractors], seed + 19);
  };

  const pickTargetOptions = (correctTarget: string, seed: number) => {
    const pool = vocab.map((v) => v.target).filter((t) => t !== correctTarget);
    const distractors = deterministicShuffle(Array.from(new Set(pool)), seed).slice(0, 3);
    return deterministicShuffle([correctTarget, ...distractors], seed + 31);
  };

  // LESSON 1: Etapa 1 — Conhecer palavras (1)
  lessons.push({
    id: `${unitId}_l1`,
    unitId,
    lessonNumber: 1,
    title: 'Conhecer palavras (1)',
    subtitle: 'Primeiros termos essenciais com áudio e tradução',
    skill: 'vocabulario',
    xpReward: 15,
    estimatedMinutes: 3,
    stageLabel: 'Etapa 1 · Conhecer palavras',
    exercises: vocab.slice(0, 5).map((v, i) => ({
      id: `${unitId}_l1_e${i}`,
      type: 'intro_word',
      promptLabel: 'Nova palavra',
      targetText: v.target,
      referenceText: v.ref,
      pronunciation: v.pron,
      explanation: `${v.target} significa "${v.ref}".`,
      glossary: makeGlossary([v]),
      skill: 'vocabulario',
      xp: 3,
    })),
  });

  // LESSON 2: Etapa 1 — Conhecer palavras (2)
  lessons.push({
    id: `${unitId}_l2`,
    unitId,
    lessonNumber: 2,
    title: 'Conhecer palavras (2)',
    subtitle: 'Expande o vocabulário base da unidade',
    skill: 'vocabulario',
    xpReward: 15,
    estimatedMinutes: 3,
    stageLabel: 'Etapa 1 · Conhecer palavras',
    exercises: vocab.slice(5, 10).map((v, i) => ({
      id: `${unitId}_l2_e${i}`,
      type: 'intro_word',
      promptLabel: 'Nova palavra',
      targetText: v.target,
      referenceText: v.ref,
      pronunciation: v.pron,
      explanation: `${v.target} significa "${v.ref}".`,
      glossary: makeGlossary([v]),
      skill: 'vocabulario',
      xp: 3,
    })),
  });

  // LESSON 3: Etapa 2 — Associar significados
  lessons.push({
    id: `${unitId}_l3`,
    unitId,
    lessonNumber: 3,
    title: 'Associar significados',
    subtitle: 'Liga cada palavra à respetiva tradução',
    skill: 'vocabulario',
    xpReward: 20,
    estimatedMinutes: 4,
    stageLabel: 'Etapa 2 · Associar palavras',
    exercises: [
      {
        id: `${unitId}_l3_e0`,
        type: 'match_pairs',
        promptLabel: 'Liga cada palavra à sua tradução',
        pairs: vocab.slice(0, 5).map((v) => ({ id: v.id, left: v.target, right: v.ref, pronunciation: v.pron })),
        explanation: 'Associar pares fortalece a memória visual e auditiva.',
        glossary: glossaryAll,
        skill: 'vocabulario',
        xp: 10,
      },
      {
        id: `${unitId}_l3_e1`,
        type: 'match_pairs',
        promptLabel: 'Liga o segundo grupo de palavras',
        pairs: vocab.slice(5, 10).map((v) => ({ id: v.id, left: v.target, right: v.ref, pronunciation: v.pron })),
        explanation: 'Excelente associação de todo o vocabulário da unidade.',
        glossary: glossaryAll,
        skill: 'vocabulario',
        xp: 10,
      },
    ],
  });

  // LESSON 4: Etapa 3 — Reconhecer significados & áudio
  lessons.push({
    id: `${unitId}_l4`,
    unitId,
    lessonNumber: 4,
    title: 'Reconhecer significados',
    subtitle: 'Escolha múltipla e reconhecimento auditivo',
    skill: 'pronuncia',
    xpReward: 20,
    estimatedMinutes: 4,
    stageLabel: 'Etapa 3 · Reconhecer significados',
    exercises: [
      ...vocab.slice(0, 3).map((v, i): ExerciseItem => ({
        id: `${unitId}_l4_e${i}`,
        type: 'choose_translation',
        promptLabel: 'Escolhe a tradução correta',
        targetText: v.target,
        pronunciation: v.pron,
        options: pickOptions(v.ref, unitSeed + i * 7),
        correctAnswer: v.ref,
        explanation: `"${v.target}" traduz-se como "${v.ref}".`,
        glossary: glossaryAll,
        skill: 'vocabulario',
        xp: 4,
      })),
      ...vocab.slice(3, 5).map((v, i): ExerciseItem => ({
        id: `${unitId}_l4_listen_${i}`,
        type: 'listen_pick',
        promptLabel: 'Ouve e escolhe a palavra correta',
        targetText: v.target,
        pronunciation: v.pron,
        options: pickTargetOptions(v.target, unitSeed + i * 13),
        correctAnswer: v.target,
        explanation: `O áudio corresponde a "${v.target}" (${v.ref}).`,
        glossary: glossaryAll,
        skill: 'pronuncia',
        xp: 4,
      })),
    ],
  });

  // LESSON 5: Etapa 4 — Rever e completar palavras
  lessons.push({
    id: `${unitId}_l5`,
    unitId,
    lessonNumber: 5,
    title: 'Rever e completar palavras',
    subtitle: 'Testa a memorização e a ortografia',
    skill: 'escrita',
    xpReward: 20,
    estimatedMinutes: 4,
    stageLabel: 'Etapa 4 · Rever vocabulário',
    exercises: [
      ...vocab.slice(5, 8).map((v, i): ExerciseItem => {
        const { masked, missing } = buildMask(v.target);
        return {
          id: `${unitId}_l5_cw_${i}`,
          type: 'complete_word',
          promptLabel: `Completa a palavra que significa "${v.ref}"`,
          targetText: masked,
          wordToComplete: v.target,
          missingPart: missing,
          referenceText: v.ref,
          correctAnswer: v.target,
          acceptedAnswers: [v.target.toLowerCase()],
          explanation: `A grafia correta é "${v.target}".`,
          glossary: glossaryAll,
          skill: 'escrita',
          xp: 5,
        };
      }),
      {
        id: `${unitId}_l5_rev`,
        type: 'review_vocab',
        promptLabel: 'Revisão rápida: qual palavra significa isto?',
        referenceText: vocab[8].ref,
        options: pickTargetOptions(vocab[8].target, unitSeed + 41),
        correctAnswer: vocab[8].target,
        explanation: `"${vocab[8].ref}" traduz-se como "${vocab[8].target}".`,
        glossary: glossaryAll,
        skill: 'revisao',
        xp: 5,
      },
    ],
  });

  // LESSON 6: Etapa 5 — Traduzir palavras-chave
  lessons.push({
    id: `${unitId}_l6`,
    unitId,
    lessonNumber: 6,
    title: 'Traduzir palavras-chave',
    subtitle: 'Escreve diretamente no idioma que aprendes',
    skill: 'escrita',
    xpReward: 20,
    estimatedMinutes: 4,
    stageLabel: 'Etapa 5 · Expressões simples',
    exercises: vocab.slice(0, 4).map((v, i): ExerciseItem => ({
      id: `${unitId}_l6_tr_${i}`,
      type: 'translate_word',
      promptLabel: 'Traduz esta palavra',
      referenceText: v.ref,
      targetText: v.target,
      correctAnswer: v.target,
      acceptedAnswers: [v.target.toLowerCase()],
      pronunciation: v.pron,
      explanation: `A tradução de "${v.ref}" é "${v.target}".`,
      glossary: glossaryAll,
      skill: 'escrita',
      xp: 5,
    })),
  });

  // LESSON 7: Etapa 6 — Construir frases simples
  const sep = targetBase === 'ja' ? '、' : ', ';
  const pairATarget = `${capitalize(vocab[0].target)}${sep}${vocab[1].target}`;
  const pairARef = `${capitalize(vocab[0].ref)}, ${vocab[1].ref}`;
  const pairBTarget = `${capitalize(vocab[2].target)}${sep}${vocab[5].target}`;
  const pairBRef = `${capitalize(vocab[2].ref)}, ${vocab[5].ref}`;
  const tokensA = [vocab[0].target, vocab[1].target];
  const tokensB = [vocab[2].target, vocab[5].target];
  const exItem = vocab.find((v) => v.exTarget && v.exTarget.split(/\s+/).length >= 3) || vocab[0];
  const exTokens = (exItem.exTarget || pairATarget)
    .replace(/[.,!?¿¡]/g, '')
    .split(/\s+/)
    .filter(Boolean);

  lessons.push({
    id: `${unitId}_l7`,
    unitId,
    lessonNumber: 7,
    title: 'Construir frases simples',
    subtitle: 'Organiza palavras na ordem correta',
    skill: 'gramatica',
    xpReward: 25,
    estimatedMinutes: 5,
    stageLabel: 'Etapa 6 · Construção de frases',
    exercises: [
      {
        id: `${unitId}_l7_ord0`,
        type: 'order_words',
        promptLabel: 'Organiza as palavras para formar a expressão',
        referenceText: pairARef,
        wordBank: deterministicShuffle([...tokensA, vocab[4].target], unitSeed + 5),
        correctOrder: tokensA,
        correctAnswer: tokensA.join(' '),
        explanation: `A ordem correta é: ${tokensA.join(' ')}.`,
        glossary: glossaryAll,
        skill: 'gramatica',
        xp: 8,
      },
      {
        id: `${unitId}_l7_ord1`,
        type: 'order_words',
        promptLabel: 'Organiza mais uma combinação',
        referenceText: pairBRef,
        wordBank: deterministicShuffle([...tokensB, vocab[9].target], unitSeed + 11),
        correctOrder: tokensB,
        correctAnswer: tokensB.join(' '),
        explanation: `A ordem correta é: ${tokensB.join(' ')}.`,
        glossary: glossaryAll,
        skill: 'gramatica',
        xp: 8,
      },
      {
        id: `${unitId}_l7_cs`,
        type: 'complete_sentence',
        promptLabel: 'Completa a expressão com a palavra correta',
        targetText:
          exTokens.length >= 2
            ? `${exTokens[0]} ____ ${exTokens.slice(2).join(' ')}`
            : `____ ${vocab[1].target}`,
        referenceText: exItem.exRef || pairARef,
        options: pickTargetOptions(exTokens[1] || vocab[0].target, unitSeed + 17),
        correctAnswer: exTokens[1] || vocab[0].target,
        explanation: 'A palavra em falta completa o sentido natural da expressão.',
        glossary: glossaryAll,
        skill: 'gramatica',
        xp: 9,
      },
    ],
  });

  // LESSON 8: Etapa 7 — Tradução e pronúncia
  lessons.push({
    id: `${unitId}_l8`,
    unitId,
    lessonNumber: 8,
    title: 'Tradução e pronúncia',
    subtitle: 'Combina expressões curtas e leitura em voz alta',
    skill: 'pronuncia',
    xpReward: 25,
    estimatedMinutes: 5,
    stageLabel: 'Etapa 7 · Tradução de frases',
    exercises: [
      {
        id: `${unitId}_l8_ts0`,
        type: 'translate_sentence',
        promptLabel: 'Escolhe a tradução mais natural',
        targetText: exItem.exTarget || `${pairATarget}.`,
        options: deterministicShuffle(
          [
            exItem.exRef || `${pairARef}.`,
            `${capitalize(vocab[3].ref)}, ${vocab[4].ref}.`,
            `${capitalize(vocab[6].ref)}, ${vocab[7].ref}.`,
            `${capitalize(vocab[8].ref)}, ${vocab[9].ref}.`,
          ],
          unitSeed + 23
        ),
        correctAnswer: exItem.exRef || `${pairARef}.`,
        explanation: `A tradução correta é "${exItem.exRef || `${pairARef}.`}".`,
        glossary: glossaryAll,
        skill: 'leitura',
        xp: 8,
      },
      ...vocab.slice(0, 2).map((v, i): ExerciseItem => ({
        id: `${unitId}_l8_pr_${i}`,
        type: 'choose_pronunciation',
        promptLabel: `Qual é a pronúncia mais próxima de "${v.target}"?`,
        targetText: v.target,
        options: deterministicShuffle(
          [
            v.pron || v.target,
            vocab[(i + 3) % vocab.length].pron || vocab[(i + 3) % vocab.length].target,
            vocab[(i + 5) % vocab.length].pron || vocab[(i + 5) % vocab.length].target,
            vocab[(i + 7) % vocab.length].pron || vocab[(i + 7) % vocab.length].target,
          ],
          unitSeed + 29 + i
        ),
        correctAnswer: v.pron || v.target,
        explanation: `A pronúncia aproximada de "${v.target}" é "${v.pron || v.target}".`,
        glossary: glossaryAll,
        skill: 'pronuncia',
        xp: 8,
      })),
    ],
  });

  // LESSON 9: Etapa 8 — Gramática e leitura
  const wrongWord =
    vocab[0].target.length > 3 ? `${vocab[0].target.slice(0, -1)}z` : `${vocab[0].target}x`;
  lessons.push({
    id: `${unitId}_l9`,
    unitId,
    lessonNumber: 9,
    title: 'Gramática e leitura',
    subtitle: 'Corrige erros comuns e interpreta uma nota curta',
    skill: 'leitura',
    xpReward: 25,
    estimatedMinutes: 5,
    stageLabel: 'Etapa 8 · Gramática e leitura',
    exercises: [
      {
        id: `${unitId}_l9_fix`,
        type: 'fix_error',
        promptLabel: 'Identifica e corrige a forma errada',
        targetText: wrongWord,
        referenceText: vocab[0].ref,
        options: pickTargetOptions(vocab[0].target, unitSeed + 37),
        correctAnswer: vocab[0].target,
        explanation: `A grafia correta é "${vocab[0].target}". ${tip}`,
        glossary: glossaryAll,
        skill: 'gramatica',
        xp: 8,
      },
      {
        id: `${unitId}_l9_read`,
        type: 'reading_comprehension',
        promptLabel: 'Lê a nota curta e identifica o significado',
        passage: `${capitalize(vocab[0].target)}! ${vocab[5].target} · ${vocab[6].target} · ${vocab[1].target}.`,
        options: [vocab[5].ref, vocab[2].ref, vocab[8].ref, vocab[9].ref],
        correctAnswer: vocab[5].ref,
        explanation: `A nota menciona "${vocab[5].target}", que significa "${vocab[5].ref}".`,
        glossary: glossaryAll,
        skill: 'leitura',
        xp: 9,
      },
      {
        id: `${unitId}_l9_wr`,
        type: 'write_word',
        promptLabel: `Escreve a palavra que corresponde a "${vocab[6].ref}"`,
        referenceText: vocab[6].ref,
        correctAnswer: vocab[6].target,
        acceptedAnswers: [vocab[6].target.toLowerCase()],
        explanation: `A forma correta é "${vocab[6].target}".`,
        glossary: glossaryAll,
        skill: 'escrita',
        xp: 8,
      },
    ],
  });

  // LESSON 10: Conversação da unidade
  lessons.push({
    id: `${unitId}_l10`,
    unitId,
    lessonNumber: 10,
    title: 'Conversação da unidade',
    subtitle: 'Diálogo prático e desafio final da unidade',
    skill: 'conversacao',
    xpReward: 30,
    estimatedMinutes: 5,
    stageLabel: 'Etapa 8 · Conversação',
    exercises: [
      {
        id: `${unitId}_l10_dlg`,
        type: 'complete_dialogue',
        promptLabel: 'Completa o diálogo de forma natural',
        dialogue: [
          { speaker: 'A', text: `${capitalize(vocab[0].target)}!` },
          { speaker: 'B', text: `${capitalize(vocab[2].target)}, ${vocab[5].target}?` },
          { speaker: 'A', text: '________', isBlank: true },
        ],
        options: pickTargetOptions(vocab[1].target, unitSeed + 53),
        correctAnswer: vocab[1].target,
        explanation: `Responder com "${vocab[1].target}" (${vocab[1].ref}) mantém a conversa natural.`,
        glossary: glossaryAll,
        skill: 'conversacao',
        xp: 10,
      },
      {
        id: `${unitId}_l10_q`,
        type: 'answer_question',
        promptLabel: `Qual é a melhor resposta para "${vocab[0].target}"?`,
        targetText: vocab[0].target,
        options: deterministicShuffle(
          [vocab[1].target, vocab[4].target, vocab[7].target, vocab[8].target],
          unitSeed + 61
        ),
        correctAnswer: vocab[1].target,
        explanation: tip,
        glossary: glossaryAll,
        skill: 'conversacao',
        xp: 10,
      },
      {
        id: `${unitId}_l10_rev`,
        type: 'match_pairs',
        promptLabel: 'Desafio final: associa as palavras-chave',
        pairs: vocab
          .slice(0, 4)
          .map((v) => ({ id: `${v.id}_f`, left: v.target, right: v.ref, pronunciation: v.pron })),
        explanation: 'Unidade concluída com sucesso!',
        glossary: glossaryAll,
        skill: 'revisao',
        xp: 10,
      },
    ],
  });

  return lessons;
}

function buildFlagshipUnit(
  template: UnitTemplate,
  targetVariant: string,
  refVariant: ReferenceLanguageCode,
  level: CEFRLevel
): UnitDefinition {
  const courseKey = getCourseKey(targetVariant, refVariant);
  const unitId = `${courseKey}_${level}_u${template.unitNumber}`;
  const targetBase = targetVariant.split('-')[0];
  const tip = template.grammarTip[targetBase] || template.grammarTip.pt;

  const vocab = template.words.map((w) => ({
    id: w.id,
    target: resolveWordForVariant(w, targetVariant),
    ref: resolveWordForVariant(w, refVariant),
    pron: resolvePronunciationForVariant(w, targetVariant),
    exTarget: resolveExampleForVariant(w, targetVariant),
    exRef: resolveExampleForVariant(w, refVariant),
  }));

  const lessons = buildProgressiveLessonsFromVocab({
    unitId,
    unitSeed: template.unitNumber * 97 + targetVariant.charCodeAt(0),
    tip,
    targetBase,
    vocab,
  });

  return {
    id: unitId,
    courseKey,
    level,
    unitNumber: template.unitNumber,
    title: template.title,
    description: template.description,
    themeColor: template.themeColor,
    lessons,
  };
}

function buildExtendedUnit(
  unitPack: ExtendedUnitPack,
  targetVariant: string,
  refVariant: ReferenceLanguageCode
): UnitDefinition {
  const courseKey = getCourseKey(targetVariant, refVariant);
  const unitId = `${courseKey}_A1_u${unitPack.unitNumber}`;
  const targetBase = targetVariant.split('-')[0];
  const refBase = refVariant.split('-')[0] as 'pt' | 'en' | 'es' | 'fr';

  const vocab = unitPack.words.map((w) => ({
    id: w.id,
    target: w.word,
    ref: w[refBase] || w.pt,
    pron: w.pron,
  }));

  const lessons = buildProgressiveLessonsFromVocab({
    unitId,
    unitSeed: unitPack.unitNumber * 83 + targetBase.charCodeAt(0) * 19,
    tip: unitPack.grammarTip,
    targetBase,
    vocab,
  });

  return {
    id: unitId,
    courseKey,
    level: 'A1',
    unitNumber: unitPack.unitNumber,
    title: unitPack.title,
    description: unitPack.description,
    themeColor: unitPack.themeColor,
    lessons,
  };
}

const FLAGSHIP_BASES = new Set(['fr', 'en', 'es', 'pt', 'de', 'it', 'ja']);
const A2_BASES = new Set(['fr', 'en', 'es', 'pt']);
const ALL_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function normalizeCourseBase(variantCode: string): string {
  const normalized = normalizeVariantCode(variantCode);
  const base = normalized.split('-')[0].toLowerCase();
  if (base === 'nb' || base === 'nn') return 'no';
  return base;
}

export function getAvailableLevelsForVariant(targetVariant: string): CEFRLevel[] {
  const baseCode = normalizeCourseBase(targetVariant);
  if (FLAGSHIP_BASES.has(baseCode)) {
    return A2_BASES.has(baseCode) ? ['A1', 'A2'] : ['A1'];
  }
  if (ALL_EXTENDED_COURSES[baseCode]) {
    return ['A1'];
  }
  return [];
}

export function getCourseUnits(
  targetVariant: string,
  refVariant: ReferenceLanguageCode,
  level: CEFRLevel
): UnitDefinition[] {
  const baseCode = normalizeCourseBase(targetVariant);

  if (FLAGSHIP_BASES.has(baseCode)) {
    if (level === 'A1') {
      return ALL_A1_TEMPLATES.map((tpl) =>
        buildFlagshipUnit(tpl, targetVariant, refVariant, 'A1')
      );
    }
    if (level === 'A2' && A2_BASES.has(baseCode)) {
      return ALL_A1_TEMPLATES.slice(9, 12).map((tpl, idx) =>
        buildFlagshipUnit(
          {
            ...tpl,
            unitNumber: idx + 1,
            title: `A2 · ${tpl.title}`,
            description: `Prática alargada e diálogos de nível elementar sobre ${tpl.title.toLowerCase()}.`,
          },
          targetVariant,
          refVariant,
          'A2'
        )
      );
    }
    return [];
  }

  const extendedPack = ALL_EXTENDED_COURSES[baseCode];
  if (extendedPack && level === 'A1') {
    return extendedPack.units.map((u) => buildExtendedUnit(u, targetVariant, refVariant));
  }

  return [];
}

/**
 * Single source of truth separating COURSE CONTENT STATUS ("disponivel" / "em_preparacao")
 * from LEARNER PROGRESS STATUS ("nao_iniciado" / "em_curso" / "concluido").
 */
export function auditCourseContent(
  targetVariant: string,
  refVariant: ReferenceLanguageCode,
  completedLessonIds: string[] = []
): CourseAudit {
  const courseKey = getCourseKey(targetVariant, refVariant);
  const availableLevels = getAvailableLevelsForVariant(targetVariant);
  const missingLevels = ALL_LEVELS.filter((l) => !availableLevels.includes(l));

  const allUnits = availableLevels.flatMap((lvl) =>
    getCourseUnits(targetVariant, refVariant, lvl)
  );
  const validUnits = allUnits.filter(
    (u) => u.lessons.length > 0 && u.lessons.every((l) => l.exercises.length > 0)
  );

  const lessonsCount = validUnits.reduce((acc, u) => acc + u.lessons.length, 0);
  const exercisesCount = validUnits.reduce(
    (acc, u) => acc + u.lessons.reduce((lAcc, l) => lAcc + l.exercises.length, 0),
    0
  );

  const completedSet = new Set(completedLessonIds);
  const completedLessonsCount = validUnits.reduce(
    (acc, u) => acc + u.lessons.filter((l) => completedSet.has(l.id)).length,
    0
  );

  const contentStatus: CourseContentStatus =
    validUnits.length > 0 && lessonsCount > 0 && exercisesCount > 0
      ? 'disponivel'
      : 'em_preparacao';

  const progressPct =
    lessonsCount > 0 ? Math.round((completedLessonsCount / lessonsCount) * 100) : 0;

  let progressStatus: LearnerProgressStatus = 'nao_iniciado';
  if (lessonsCount > 0 && completedLessonsCount >= lessonsCount) {
    progressStatus = 'concluido';
  } else if (completedLessonsCount > 0) {
    progressStatus = 'em_curso';
  }

  const baseCode = normalizeCourseBase(targetVariant);
  const isFullA1 = FLAGSHIP_BASES.has(baseCode);

  const missingDetails: string[] = [];
  if (contentStatus === 'em_preparacao') {
    missingDetails.push('Faltam unidades, lições e exercícios publicados para este idioma.');
  } else {
    if (!isFullA1) {
      missingDetails.push('A1 com 2 unidades iniciais (unidades 3–12 em expansão futura).');
    }
    if (missingLevels.length > 0) {
      missingDetails.push(`Níveis ainda sem lições: ${missingLevels.join(', ')}.`);
    }
  }

  return {
    courseKey,
    targetVariant,
    contentStatus,
    progressStatus,
    availableLevels,
    missingLevels,
    unitsCount: validUnits.length,
    lessonsCount,
    exercisesCount,
    completedLessonsCount,
    progressPct,
    isFullA1,
    missingDetails,
  };
}

export function findLessonById(
  units: UnitDefinition[],
  lessonId: string
): { unit: UnitDefinition; lesson: LessonDefinition } | null {
  for (const unit of units) {
    const lesson = unit.lessons.find((l) => l.id === lessonId);
    if (lesson) return { unit, lesson };
  }
  return null;
}

export function getAllExercisesForSkill(
  units: UnitDefinition[],
  skill: string
): ExerciseItem[] {
  const list: ExerciseItem[] = [];
  for (const unit of units) {
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) {
        if (skill === 'all' || ex.skill === skill) {
          list.push(ex);
        }
      }
    }
  }
  return list;
}
