import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Award,
  Sparkles,
  Volume2,
  Turtle,
  Languages,
} from 'lucide-react';
import type {
  CEFRLevel,
  ExerciseItem,
  LessonDefinition,
  MistakeRecord,
  ReferenceLanguageCode,
  SkillCategory,
} from '../types/oryon';
import { getReferenceLanguageInfo } from '../data/languages';
import { SLOW_AUDIO_RATE, type AudioSpeedMode } from '../hooks/useSpeech';
import { validateAnswer } from '../lib/answerValidation';
import { TranslateInlineButton, WordTapProvider, WordTapText } from './WordTapText';
import { AudioSpeedButtons } from './AudioSpeedButtons';

const LESSON_SESSION_PREFIX = 'oryon_active_lesson_v1_';
const LAST_ACTIVE_LESSON_KEY = 'oryon_last_active_lesson_v1';

export interface ActiveLessonPointer {
  courseKey: string;
  lessonId: string;
  lessonTitle: string;
  level: CEFRLevel;
  targetVariant: string;
  pendingCount: number;
  phase: 'active' | 'review_intro';
  updatedAt: string;
}

interface PersistedLessonSession {
  version: 1;
  courseKey: string;
  lessonId: string;
  queueIds: string[];
  index: number;
  phase: 'active' | 'review_intro' | 'summary';
  isReviewRound: boolean;
  correctCount: number;
  pendingErrorIds: string[];
  wrongOnceIds: string[];
  skillResults: { skill: SkillCategory; correct: boolean }[];
  newMistakes: Omit<MistakeRecord, 'id' | 'timestamp' | 'reviewed'>[];
  finishedReported: boolean;
  startedAt: number;
}

function getSessionKey(courseKey: string, lessonId: string): string {
  return `${LESSON_SESSION_PREFIX}${courseKey}_${lessonId}`;
}

export function getSavedUnfinishedLesson(): ActiveLessonPointer | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_ACTIVE_LESSON_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveLessonPointer;
    if (!parsed || !parsed.courseKey || !parsed.lessonId) return null;
    const sessRaw = window.localStorage.getItem(getSessionKey(parsed.courseKey, parsed.lessonId));
    if (!sessRaw) return null;
    const sess = JSON.parse(sessRaw) as PersistedLessonSession;
    if (sess.phase === 'summary' || sess.finishedReported) return null;
    return {
      ...parsed,
      pendingCount: Array.isArray(sess.pendingErrorIds) ? sess.pendingErrorIds.length : 0,
      phase: sess.phase === 'review_intro' ? 'review_intro' : 'active',
    };
  } catch {
    return null;
  }
}

export function clearSavedLessonSession(courseKey: string, lessonId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getSessionKey(courseKey, lessonId));
    const raw = window.localStorage.getItem(LAST_ACTIVE_LESSON_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ActiveLessonPointer>;
      if (parsed.courseKey === courseKey && parsed.lessonId === lessonId) {
        window.localStorage.removeItem(LAST_ACTIVE_LESSON_KEY);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function loadLessonSession(courseKey: string, lesson: LessonDefinition): PersistedLessonSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getSessionKey(courseKey, lesson.id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedLessonSession;
    if (!parsed || parsed.version !== 1 || parsed.lessonId !== lesson.id || parsed.courseKey !== courseKey) {
      return null;
    }
    if (parsed.phase === 'summary' || parsed.finishedReported) return null;

    const validIds = new Set(lesson.exercises.map((e) => e.id));
    const queueIds = Array.isArray(parsed.queueIds)
      ? parsed.queueIds.filter((id) => validIds.has(id))
      : lesson.exercises.map((e) => e.id);
    const pendingErrorIds = Array.isArray(parsed.pendingErrorIds)
      ? parsed.pendingErrorIds.filter((id) => validIds.has(id))
      : [];
    const wrongOnceIds = Array.isArray(parsed.wrongOnceIds)
      ? parsed.wrongOnceIds.filter((id) => validIds.has(id))
      : [];

    if (queueIds.length === 0) return null;

    return {
      ...parsed,
      queueIds,
      pendingErrorIds,
      wrongOnceIds,
      index: Math.max(0, Math.min(queueIds.length - 1, Number(parsed.index) || 0)),
      skillResults: Array.isArray(parsed.skillResults) ? parsed.skillResults : [],
      newMistakes: Array.isArray(parsed.newMistakes) ? parsed.newMistakes : [],
      correctCount: Number(parsed.correctCount) || 0,
      startedAt: Number(parsed.startedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

interface LessonPlayerProps {
  lesson: LessonDefinition;
  courseKey: string;
  targetVariant: string;
  referenceLanguage: ReferenceLanguageCode;
  level: CEFRLevel;
  targetLanguageName: string;
  speechLang: string;
  buttonStyle: 'solid' | 'gradient';
  showPronunciationHints: boolean;
  onSpeak: (text: string, lang: string, rateOverride?: number) => void;
  speakingText?: string | null;
  activeSpeed?: AudioSpeedMode | null;
  onPlayCorrect: () => void;
  onPlayIncorrect: () => void;
  onClose: () => void;
  onComplete: (payload: {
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
  }) => void;
}

function shuffleWithSeed<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const j = Math.abs(s) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  lesson,
  courseKey,
  targetVariant,
  referenceLanguage,
  level,
  targetLanguageName,
  speechLang,
  buttonStyle,
  showPronunciationHints,
  onSpeak,
  speakingText = null,
  activeSpeed = null,
  onPlayCorrect,
  onPlayIncorrect,
  onClose,
  onComplete,
}) => {
  const refInfo = useMemo(() => getReferenceLanguageInfo(referenceLanguage), [referenceLanguage]);
  const [wordBankTranslateMode, setWordBankTranslateMode] = useState(false);
  const restored = useMemo(() => loadLessonSession(courseKey, lesson), [courseKey, lesson]);
  const exerciseMap = useMemo(() => {
    const map = new Map<string, ExerciseItem>();
    for (const ex of lesson.exercises) {
      map.set(ex.id, ex);
    }
    return map;
  }, [lesson.exercises]);

  const startTimeRef = useRef<number>(restored?.startedAt ?? Date.now());
  const finishedReportedRef = useRef<boolean>(restored?.finishedReported ?? false);

  const [queueIds, setQueueIds] = useState<string[]>(
    () => restored?.queueIds ?? lesson.exercises.map((e) => e.id)
  );
  const [index, setIndex] = useState<number>(() => restored?.index ?? 0);
  const [phase, setPhase] = useState<'active' | 'review_intro' | 'summary'>(
    () => (restored?.phase === 'review_intro' ? 'review_intro' : 'active')
  );
  const [isReviewRound, setIsReviewRound] = useState<boolean>(() => restored?.isReviewRound ?? false);

  // Per-exercise interaction states
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [orderedTokens, setOrderedTokens] = useState<string[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchErrorPair, setMatchErrorPair] = useState<string | null>(null);
  const [matchAudioRate, setMatchAudioRate] = useState<'normal' | 'slow'>('normal');

  // Feedback state
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [feedbackHint, setFeedbackHint] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  // Tracking stats (persisted across reloads)
  const [correctCount, setCorrectCount] = useState<number>(() => restored?.correctCount ?? 0);
  const [pendingErrorIds, setPendingErrorIds] = useState<string[]>(
    () => restored?.pendingErrorIds ?? []
  );
  const [wrongOnceIds, setWrongOnceIds] = useState<string[]>(() => restored?.wrongOnceIds ?? []);
  const [skillResults, setSkillResults] = useState<{ skill: SkillCategory; correct: boolean }[]>(
    () => restored?.skillResults ?? []
  );
  const [newMistakes, setNewMistakes] = useState<
    Omit<MistakeRecord, 'id' | 'timestamp' | 'reviewed'>[]
  >(() => restored?.newMistakes ?? []);
  const [finishedReported, setFinishedReported] = useState<boolean>(
    () => restored?.finishedReported ?? false
  );

  const queue = useMemo(() => {
    const resolved = queueIds
      .map((id) => exerciseMap.get(id))
      .filter((e): e is ExerciseItem => Boolean(e));
    return resolved.length > 0 ? resolved : lesson.exercises;
  }, [queueIds, exerciseMap, lesson.exercises]);
  const safeIndex = queue.length > 0 ? Math.max(0, Math.min(index, queue.length - 1)) : 0;
  const current = queue[safeIndex];

  // Persist active lesson state & pending errors so refreshing never loses them
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (phase === 'summary' || finishedReported) {
      clearSavedLessonSession(courseKey, lesson.id);
      return;
    }
    const payload: PersistedLessonSession = {
      version: 1,
      courseKey,
      lessonId: lesson.id,
      queueIds,
      index,
      phase,
      isReviewRound,
      correctCount,
      pendingErrorIds,
      wrongOnceIds,
      skillResults,
      newMistakes,
      finishedReported,
      startedAt: startTimeRef.current,
    };
    const pointer: ActiveLessonPointer = {
      courseKey,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      level,
      targetVariant,
      pendingCount: pendingErrorIds.length,
      phase: phase === 'review_intro' ? 'review_intro' : 'active',
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(getSessionKey(courseKey, lesson.id), JSON.stringify(payload));
      window.localStorage.setItem(LAST_ACTIVE_LESSON_KEY, JSON.stringify(pointer));
    } catch {
      // ignore quota errors
    }
  }, [
    courseKey,
    lesson.id,
    lesson.title,
    level,
    targetVariant,
    queueIds,
    index,
    phase,
    isReviewRound,
    correctCount,
    pendingErrorIds,
    wrongOnceIds,
    skillResults,
    newMistakes,
    finishedReported,
  ]);

  // Reset local exercise inputs whenever exercise changes or user retries
  useEffect(() => {
    setSelectedOption(null);
    setTextInput('');
    setOrderedTokens([]);
    setSelectedLeft(null);
    setMatchedIds([]);
    setMatchErrorPair(null);
    setWordBankTranslateMode(false);
    setChecked(false);
    setIsCorrect(false);
    setFeedbackHint(null);
  }, [index, phase, isReviewRound, retryToken]);

  // Randomized right column for match_pairs
  const shuffledRights = useMemo(() => {
    if (!current || current.type !== 'match_pairs' || !current.pairs) return [];
    return shuffleWithSeed(
      current.pairs.map((p) => ({ id: p.id, text: p.right })),
      current.id.length * 91 + index * 17
    );
  }, [current, index]);

  const dialogueSpokenText = useMemo(() => {
    if (!current || current.type !== 'complete_dialogue' || !current.dialogue) return '';
    return current.dialogue
      .filter((line) => !line.isBlank)
      .map((line) => line.text)
      .join('. ');
  }, [current]);

  const progressPct = useMemo(() => {
    if (phase === 'summary') return 100;
    if (phase === 'review_intro') return 100;
    if (isReviewRound) {
      const totalReview = Math.max(1, queue.length);
      const solvedInRound = Math.max(0, totalReview - pendingErrorIds.length);
      return Math.round((solvedInRound / totalReview) * 100);
    }
    if (queue.length === 0) return 0;
    return Math.round(((index + (checked ? 1 : 0)) / queue.length) * 100);
  }, [phase, isReviewRound, queue.length, pendingErrorIds.length, index, checked]);

  const canCheck = useMemo(() => {
    if (!current || checked) return false;
    if (current.type === 'intro_word') return true;
    if (current.type === 'match_pairs') return (current.pairs?.length || 0) === matchedIds.length;
    if (current.type === 'order_words') return orderedTokens.length > 0;
    if (
      current.type === 'translate_word' ||
      current.type === 'complete_word' ||
      current.type === 'write_word'
    ) {
      return textInput.trim().length > 0;
    }
    return selectedOption !== null;
  }, [current, checked, matchedIds.length, orderedTokens.length, textInput, selectedOption]);

  const handleMatchClick = (side: 'left' | 'right', id: string, text: string) => {
    if (!current || checked || matchedIds.includes(id)) return;
    setMatchErrorPair(null);
    if (side === 'left') {
      setSelectedLeft(id);
      onSpeak(text, speechLang, matchAudioRate === 'slow' ? SLOW_AUDIO_RATE : undefined);
      return;
    }
    if (!selectedLeft) return;
    if (selectedLeft === id) {
      const next = [...matchedIds, id];
      setMatchedIds(next);
      setSelectedLeft(null);
      if (current.pairs && next.length === current.pairs.length) {
        setChecked(true);
        setIsCorrect(true);
        onPlayCorrect();
        if (isReviewRound) {
          setPendingErrorIds((prev) => prev.filter((errId) => errId !== current.id));
        } else {
          setCorrectCount((c) => c + 1);
          setSkillResults((s) => [...s, { skill: current.skill, correct: true }]);
        }
      }
    } else {
      onPlayIncorrect();
      setMatchErrorPair(id);
      setTimeout(() => {
        setMatchErrorPair(null);
        setSelectedLeft(null);
      }, 420);
    }
  };

  const evaluateCurrent = () => {
    if (!current || checked) return;

    if (current.type === 'intro_word') {
      setChecked(true);
      setIsCorrect(true);
      if (!isReviewRound) {
        setCorrectCount((c) => c + 1);
        setSkillResults((s) => [...s, { skill: current.skill, correct: true }]);
      } else {
        setPendingErrorIds((prev) => prev.filter((errId) => errId !== current.id));
      }
      return;
    }

    let ok = false;
    let userAnswerText = '';
    let nextHint: string | null = null;

    const currentOptionsAreTargetLang =
      current.type === 'complete_sentence' ||
      current.type === 'fix_error' ||
      current.type === 'complete_dialogue' ||
      current.type === 'answer_question' ||
      current.type === 'listen_pick';

    if (current.type === 'order_words') {
      userAnswerText = orderedTokens.join(' ');
      const validation = validateAnswer({
        userInput: userAnswerText,
        expectedAnswer: (current.correctOrder || []).join(' '),
        acceptedAnswers: current.acceptedAnswers,
        langVariant: targetVariant,
        exerciseType: current.type,
        contextHint: current.referenceText,
      });
      ok = validation.isCorrect;
      nextHint = validation.hintMessage || null;
    } else if (
      current.type === 'translate_word' ||
      current.type === 'complete_word' ||
      current.type === 'write_word'
    ) {
      userAnswerText = textInput.trim();
      const validation = validateAnswer({
        userInput: userAnswerText,
        expectedAnswer: current.correctAnswer || '',
        acceptedAnswers: current.acceptedAnswers,
        langVariant: targetVariant,
        exerciseType: current.type,
        contextHint: current.referenceText,
      });
      ok = validation.isCorrect;
      nextHint = validation.hintMessage || null;
    } else {
      userAnswerText = selectedOption || '';
      const validation = validateAnswer({
        userInput: userAnswerText,
        expectedAnswer: current.correctAnswer || '',
        acceptedAnswers: current.acceptedAnswers,
        langVariant: currentOptionsAreTargetLang ? targetVariant : referenceLanguage,
        exerciseType: current.type,
        contextHint: current.referenceText || current.targetText,
      });
      ok = validation.isCorrect;
      nextHint = validation.hintMessage || null;
    }

    setChecked(true);
    setIsCorrect(ok);
    setFeedbackHint(ok ? nextHint : null);

    if (ok) {
      onPlayCorrect();
    } else {
      onPlayIncorrect();
    }

    if (isReviewRound) {
      if (ok) {
        // Error successfully corrected — remove from pending queue
        setPendingErrorIds((prev) => prev.filter((errId) => errId !== current.id));
      }
      // If still wrong, keep current.id in pendingErrorIds so user must retry until correct
      return;
    }

    // First pass tracking
    setSkillResults((s) => [...s, { skill: current.skill, correct: ok }]);
    if (ok) {
      setCorrectCount((c) => c + 1);
    } else {
      setWrongOnceIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
      setPendingErrorIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
      setNewMistakes((prev) => [
        ...prev,
        {
          courseKey,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          exerciseId: current.id,
          prompt: current.promptLabel,
          userAnswer: userAnswerText || '—',
          correctAnswer: current.correctAnswer || (current.correctOrder || []).join(' '),
          explanation: current.explanation,
        },
      ]);
    }
  };

  const finishLesson = (currentPendingIds: string[]) => {
    // Logic-level guard: never allow concluding while any errors remain uncorrected
    if (currentPendingIds.length > 0) {
      setPhase('review_intro');
      return;
    }

    if (!finishedReportedRef.current && !finishedReported) {
      finishedReportedRef.current = true;
      setFinishedReported(true);

      const elapsedMin = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 60000));
      const learned = lesson.exercises
        .map((e) => e.targetText || (e.pairs ? e.pairs.map((p) => p.left) : ''))
        .flat()
        .filter((w): w is string => typeof w === 'string' && w.trim().length > 0 && w.length < 36);

      clearSavedLessonSession(courseKey, lesson.id);

      const audioExercisesCount = lesson.exercises.filter(
        (e) =>
          e.type === 'listen_pick' ||
          e.type === 'choose_pronunciation' ||
          e.skill === 'pronuncia'
      ).length;

      onComplete({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        xpEarned: lesson.xpReward,
        correctCount,
        totalCount: lesson.exercises.length,
        minutes: elapsedMin,
        learnedWords: Array.from(new Set(learned)),
        skillResults,
        newMistakes,
        correctedErrors: wrongOnceIds.length,
        audioExercises: audioExercisesCount,
      });
    }
    setPhase('summary');
  };

  const handleRetryCurrent = () => {
    setRetryToken((t) => t + 1);
  };

  const handleNext = () => {
    // During correction round, block advancing if current answer is wrong
    if (isReviewRound && !isCorrect) {
      handleRetryCurrent();
      return;
    }

    if (index + 1 < queue.length) {
      setIndex((i) => i + 1);
      return;
    }

    // End of current round: enforce mandatory correction if any errors remain
    if (pendingErrorIds.length > 0) {
      setPhase('review_intro');
      return;
    }

    finishLesson(pendingErrorIds);
  };

  const startErrorReview = () => {
    if (pendingErrorIds.length === 0) {
      finishLesson([]);
      return;
    }
    setQueueIds([...pendingErrorIds]);
    setIndex(0);
    setIsReviewRound(true);
    setPhase('active');
    setRetryToken((t) => t + 1);
  };

  const accuracyPct =
    lesson.exercises.length > 0
      ? Math.round((correctCount / lesson.exercises.length) * 100)
      : 100;

  const canShowTypingAudio =
    current &&
    (current.type === 'translate_word' ||
      current.type === 'write_word' ||
      current.type === 'complete_word') &&
    Boolean(current.targetText && !current.targetText.includes('_'));

  const wrongCount = pendingErrorIds.length;
  const restoredPendingBanner = Boolean(restored && pendingErrorIds.length > 0 && phase === 'active');

  // Determine whether current multiple-choice options are in target language or reference language
  const optionsAreTargetLang =
    current &&
    (current.type === 'complete_sentence' ||
      current.type === 'fix_error' ||
      current.type === 'complete_dialogue' ||
      current.type === 'answer_question' ||
      current.type === 'listen_pick');

  const answerIsTargetLang =
    current &&
    (current.type === 'order_words' ||
      current.type === 'translate_word' ||
      current.type === 'complete_word' ||
      current.type === 'write_word' ||
      optionsAreTargetLang);

  return (
    <WordTapProvider
      key={`${courseKey}_${lesson.id}_${phase}_${index}_${isReviewRound}`}
      lessonContext={`${lesson.stageLabel} · ${lesson.title} (${level})`}
      speakingText={speakingText}
      activeSpeed={activeSpeed}
    >
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ backgroundColor: 'var(--oryon-bg)', color: 'var(--oryon-text)' }}
    >
      {/* Top Progress Header */}
      <div
        className="flex items-center gap-4 border-b px-4 py-3.5 sm:px-6"
        style={{ borderColor: 'var(--oryon-border)', backgroundColor: 'var(--oryon-surface)' }}
      >
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          aria-label="Sair da lição"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex-1">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: isReviewRound ? '#D97706' : 'var(--oryon-accent)',
              }}
            />
          </div>
          <div
            className="mt-1 flex items-center justify-between text-[11px]"
            style={{ color: 'var(--oryon-text-muted)' }}
          >
            <span>
              {isReviewRound
                ? `Corrige os teus erros · ${pendingErrorIds.length} ${pendingErrorIds.length === 1 ? 'pendente' : 'pendentes'}`
                : `${lesson.stageLabel} · ${lesson.title}`}
            </span>
            <span className="font-mono-num">
              {phase === 'summary' ? lesson.exercises.length : Math.min(index + 1, queue.length)}/{queue.length}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-2xl">
          {phase === 'review_intro' && (
            <div className="oryon-surface rounded-2xl border p-8 text-center space-y-5">
              <div
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
                style={{ backgroundColor: 'rgba(217, 119, 6, 0.14)', color: '#D97706' }}
              >
                <RotateCcw className="h-7 w-7" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold">Corrige os teus erros</h2>
                <p
                  className="text-sm leading-relaxed max-w-md mx-auto"
                  style={{ color: 'var(--oryon-text-muted)' }}
                >
                  Quase lá! Tens{' '}
                  <strong style={{ color: 'var(--oryon-text)' }}>
                    {wrongCount} {wrongCount === 1 ? 'erro' : 'erros'}
                  </strong>{' '}
                  para corrigir antes de concluir esta lição.
                </p>
                <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--oryon-text-muted)' }}>
                  Responde corretamente a cada exercício pendente para desbloquear a conclusão e
                  consolidar o que aprendeste.
                </p>
              </div>
              <div className="flex items-center justify-center pt-2">
                <button
                  type="button"
                  onClick={startErrorReview}
                  data-style={buttonStyle}
                  className="oryon-btn-primary inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold cursor-pointer"
                >
                  Corrigir erros agora
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {phase === 'summary' && (
            <div className="oryon-surface rounded-2xl border p-8 text-center space-y-6">
              <div
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)',
                  color: 'var(--oryon-accent-text)',
                }}
              >
                <Award className="h-8 w-8" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold">Lição concluída</h2>
                <p className="mt-1 text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
                  {lesson.title} · {targetLanguageName}
                </p>
                {wrongOnceIds.length > 0 && (
                  <p className="mt-2 text-xs font-medium text-emerald-500">
                    Todos os {wrongOnceIds.length}{' '}
                    {wrongOnceIds.length === 1 ? 'erro inicial foi corrigido' : 'erros iniciais foram corrigidos'}.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="oryon-surface-elevated rounded-xl border p-4">
                  <div
                    className="font-mono-num text-2xl font-bold"
                    style={{ color: 'var(--oryon-accent-text)' }}
                  >
                    +{lesson.xpReward}
                  </div>
                  <div className="text-xs mt-1" style={{ color: 'var(--oryon-text-muted)' }}>
                    XP ganho
                  </div>
                </div>
                <div className="oryon-surface-elevated rounded-xl border p-4">
                  <div className="font-mono-num text-2xl font-bold">{accuracyPct}%</div>
                  <div className="text-xs mt-1" style={{ color: 'var(--oryon-text-muted)' }}>
                    Precisão
                  </div>
                </div>
                <div className="oryon-surface-elevated rounded-xl border p-4">
                  <div className="font-mono-num text-2xl font-bold">
                    {correctCount}/{lesson.exercises.length}
                  </div>
                  <div className="text-xs mt-1" style={{ color: 'var(--oryon-text-muted)' }}>
                    Na 1.ª tentativa
                  </div>
                </div>
              </div>

              <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                O teu progresso e histórico foram guardados automaticamente neste dispositivo.
              </p>

              <button
                type="button"
                onClick={onClose}
                data-style={buttonStyle}
                className="oryon-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold cursor-pointer"
              >
                Voltar ao percurso
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {phase === 'active' && !current && (
            <div className="oryon-surface rounded-2xl border p-8 text-center space-y-4">
              <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
              <h2 className="font-display text-xl font-bold">
                Não foi possível carregar este exercício
              </h2>
              <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
                Tenta voltar ao percurso e abrir novamente a lição.
              </p>
              <button
                type="button"
                onClick={onClose}
                data-style={buttonStyle}
                className="oryon-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold cursor-pointer"
              >
                Voltar ao percurso
              </button>
            </div>
          )}

          {phase === 'active' && current && (
            <div className="space-y-6">
              {restoredPendingBanner && isReviewRound && (
                <div
                  className="rounded-xl border px-4 py-2.5 text-xs flex items-center gap-2"
                  style={{
                    borderColor: 'rgba(217, 119, 6, 0.4)',
                    backgroundColor: 'rgba(217, 119, 6, 0.1)',
                    color: '#D97706',
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Sessão retomada — ainda tens {pendingErrorIds.length}{' '}
                    {pendingErrorIds.length === 1 ? 'erro por corrigir' : 'erros por corrigir'}.
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <p
                  className="text-xs font-medium"
                  style={{ color: isReviewRound ? '#D97706' : 'var(--oryon-accent)' }}
                >
                  {isReviewRound ? 'Corrige os teus erros' : current.promptLabel}
                </p>
                {isReviewRound && (
                  <h2 className="font-display text-xl font-bold">{current.promptLabel}</h2>
                )}
              </div>

              {/* Stage 1: Intro Word Flashcard */}
              {current.type === 'intro_word' && (
                <div className="oryon-surface rounded-2xl border p-8 text-center space-y-5">
                  <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                    Toca em qualquer palavra para traduzir · ouve em velocidade normal ou lenta (0,7x)
                  </p>
                  <div className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
                    <WordTapText
                      text={current.targetText || ''}
                      glossary={current.glossary}
                      targetLanguageName={targetLanguageName}
                      sourceVariant={targetVariant}
                      destLanguageName={refInfo.label}
                      destVariant={referenceLanguage}
                      speechLang={speechLang}
                      referenceLanguage={referenceLanguage}
                      onSpeak={onSpeak}
                      idPrefix={`${current.id}_intro_t`}
                    />
                  </div>
                  {showPronunciationHints && current.pronunciation && (
                    <div
                      className="font-mono-num text-sm"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    >
                      /{current.pronunciation}/
                    </div>
                  )}
                  <div className="flex justify-center">
                    <AudioSpeedButtons
                      text={current.targetText || ''}
                      lang={speechLang}
                      onSpeak={onSpeak}
                      speakingText={speakingText}
                      activeSpeed={activeSpeed}
                    />
                  </div>
                  <div className="pt-4 border-t" style={{ borderColor: 'var(--oryon-border)' }}>
                    <span className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                      Tradução
                    </span>
                    <div className="font-display text-2xl font-semibold mt-1">
                      <WordTapText
                        text={current.referenceText || ''}
                        targetLanguageName={refInfo.label}
                        sourceVariant={referenceLanguage}
                        destLanguageName={targetLanguageName}
                        destVariant={targetVariant}
                        speechLang={referenceLanguage}
                        isReferenceDirection
                        referenceLanguage={referenceLanguage}
                        onSpeak={onSpeak}
                        idPrefix={`${current.id}_intro_r`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Match Pairs */}
              {current.type === 'match_pairs' && current.pairs && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span style={{ color: 'var(--oryon-text-muted)' }}>
                      Velocidade do áudio ao tocar nas palavras:
                    </span>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMatchAudioRate('normal')}
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
                        style={{
                          borderColor:
                            matchAudioRate === 'normal'
                              ? 'var(--oryon-accent)'
                              : 'var(--oryon-border)',
                          backgroundColor:
                            matchAudioRate === 'normal'
                              ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
                              : 'transparent',
                          color:
                            matchAudioRate === 'normal'
                              ? 'var(--oryon-accent)'
                              : 'var(--oryon-text-muted)',
                        }}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Normal
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatchAudioRate('slow')}
                        title="Velocidade lenta (0,7x)"
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
                        style={{
                          borderColor:
                            matchAudioRate === 'slow'
                              ? 'var(--oryon-accent)'
                              : 'var(--oryon-border)',
                          backgroundColor:
                            matchAudioRate === 'slow'
                              ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
                              : 'transparent',
                          color:
                            matchAudioRate === 'slow'
                              ? 'var(--oryon-accent)'
                              : 'var(--oryon-text-muted)',
                        }}
                      >
                        <Turtle className="h-3.5 w-3.5" />
                        Lento
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2.5">
                      {current.pairs.map((pair) => {
                        const done = matchedIds.includes(pair.id);
                        const active = selectedLeft === pair.id;
                        return (
                          <div
                            key={pair.id}
                            className={`oryon-surface relative flex w-full items-center gap-1 rounded-xl border pr-2 transition-all min-h-[54px] ${
                              done ? 'opacity-70' : ''
                            }`}
                            style={{
                              borderColor: active ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                              backgroundColor: active
                                ? 'color-mix(in srgb, var(--oryon-accent) 14%, transparent)'
                                : done
                                ? 'rgba(16, 185, 129, 0.1)'
                                : undefined,
                            }}
                          >
                            <button
                              type="button"
                              disabled={done}
                              onClick={() => handleMatchClick('left', pair.id, pair.left)}
                              className="min-w-0 flex-1 px-3 py-3 text-center text-sm font-semibold break-words cursor-pointer disabled:cursor-default"
                            >
                              {pair.left}
                            </button>
                            <TranslateInlineButton
                              id={`${current.id}_mp_l_${pair.id}`}
                              text={pair.left}
                              context={pair.left}
                              glossary={current.glossary}
                              sourceLanguageName={targetLanguageName}
                              sourceVariant={targetVariant}
                              destLanguageName={refInfo.label}
                              destVariant={referenceLanguage}
                              speechLang={speechLang}
                              referenceLanguage={referenceLanguage}
                              explicitTranslation={done ? pair.right : undefined}
                              explicitPronunciation={pair.pronunciation}
                              onSpeak={onSpeak}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="space-y-2.5">
                      {shuffledRights.map((item) => {
                        const done = matchedIds.includes(item.id);
                        const isErr = matchErrorPair === item.id;
                        const matchedLeft = done
                          ? current.pairs?.find((p) => p.id === item.id)?.left
                          : undefined;
                        return (
                          <div
                            key={item.id}
                            className={`oryon-surface relative flex w-full items-center gap-1 rounded-xl border pr-2 transition-all min-h-[54px] ${
                              done ? 'opacity-70' : ''
                            }`}
                            style={{
                              borderColor: isErr ? '#DC2626' : 'var(--oryon-border)',
                              backgroundColor: isErr
                                ? 'rgba(220, 38, 38, 0.12)'
                                : done
                                ? 'rgba(16, 185, 129, 0.1)'
                                : undefined,
                            }}
                          >
                            <button
                              type="button"
                              disabled={done}
                              onClick={() => handleMatchClick('right', item.id, item.text)}
                              className="min-w-0 flex-1 px-3 py-3 text-center text-sm font-medium break-words cursor-pointer disabled:cursor-default"
                            >
                              {item.text}
                            </button>
                            <TranslateInlineButton
                              id={`${current.id}_mp_r_${item.id}`}
                              text={item.text}
                              context={item.text}
                              sourceLanguageName={refInfo.label}
                              sourceVariant={referenceLanguage}
                              destLanguageName={targetLanguageName}
                              destVariant={targetVariant}
                              speechLang={referenceLanguage}
                              isReferenceDirection
                              referenceLanguage={referenceLanguage}
                              explicitTranslation={matchedLeft}
                              onSpeak={onSpeak}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Order Words */}
              {current.type === 'order_words' && (
                <div className="space-y-5">
                  <div className="oryon-surface rounded-2xl border p-5 text-center space-y-3">
                    <div>
                      <div className="text-xs mb-1" style={{ color: 'var(--oryon-text-muted)' }}>
                        Expressão de referência
                      </div>
                      <div className="font-display text-xl font-bold">
                        <WordTapText
                          text={current.referenceText || ''}
                          targetLanguageName={refInfo.label}
                          sourceVariant={referenceLanguage}
                          destLanguageName={targetLanguageName}
                          destVariant={targetVariant}
                          speechLang={referenceLanguage}
                          isReferenceDirection
                          referenceLanguage={referenceLanguage}
                          onSpeak={onSpeak}
                          idPrefix={`${current.id}_ow_ref`}
                        />
                      </div>
                    </div>
                    {checked && current.correctOrder && (
                      <div className="flex justify-center pt-1">
                        <AudioSpeedButtons
                          text={current.correctOrder.join(' ')}
                          lang={speechLang}
                          onSpeak={onSpeak}
                          size="sm"
                          speakingText={speakingText}
                          activeSpeed={activeSpeed}
                        />
                      </div>
                    )}
                  </div>

                  {/* Constructed strip */}
                  <div
                    className="min-h-[68px] rounded-xl border-2 border-dashed p-3 flex flex-wrap gap-2 items-center"
                    style={{ borderColor: 'var(--oryon-border)' }}
                  >
                    {orderedTokens.length === 0 ? (
                      <span
                        className="text-xs mx-auto"
                        style={{ color: 'var(--oryon-text-muted)' }}
                      >
                        Toca nas palavras abaixo pela ordem correta
                      </span>
                    ) : (
                      orderedTokens.map((tok, idx) => (
                        <button
                          key={`${tok}_${idx}`}
                          type="button"
                          disabled={checked}
                          onClick={() =>
                            setOrderedTokens((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="oryon-surface rounded-lg border px-3 py-1.5 text-sm font-semibold cursor-pointer"
                          style={{ borderColor: 'var(--oryon-accent)' }}
                        >
                          {tok}
                        </button>
                      ))
                    )}
                  </div>

                  {/* Word bank + discreet translate toggle so tokens stay compact on mobile */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => setWordBankTranslateMode((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer"
                        style={{
                          borderColor: wordBankTranslateMode
                            ? 'var(--oryon-accent)'
                            : 'var(--oryon-border)',
                          backgroundColor: wordBankTranslateMode
                            ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
                            : 'transparent',
                          color: wordBankTranslateMode
                            ? 'var(--oryon-accent)'
                            : 'var(--oryon-text-muted)',
                        }}
                      >
                        <Languages className="h-3 w-3" />
                        {wordBankTranslateMode
                          ? 'Modo tradução ativo — toca numa palavra'
                          : 'Consultar significado de uma palavra'}
                      </button>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {(current.wordBank || []).map((tok, idx) => {
                        const usedCount = orderedTokens.filter((t) => t === tok).length;
                        const availCount = (current.wordBank || []).filter((t) => t === tok).length;
                        const tokenOccurrence = (current.wordBank || [])
                          .slice(0, idx + 1)
                          .filter((t) => t === tok).length;
                        const used = tokenOccurrence <= usedCount && usedCount <= availCount;

                        if (wordBankTranslateMode) {
                          return (
                            <span key={`${tok}_${idx}`} className="oryon-surface inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium">
                              <WordTapText
                                text={tok}
                                glossary={current.glossary}
                                targetLanguageName={targetLanguageName}
                                sourceVariant={targetVariant}
                                destLanguageName={refInfo.label}
                                destVariant={referenceLanguage}
                                speechLang={speechLang}
                                referenceLanguage={referenceLanguage}
                                onSpeak={onSpeak}
                                idPrefix={`${current.id}_wb_${idx}`}
                              />
                            </span>
                          );
                        }

                        return (
                          <button
                            key={`${tok}_${idx}`}
                            type="button"
                            disabled={checked || used}
                            onClick={() => {
                              onSpeak(tok, speechLang);
                              setOrderedTokens((prev) => [...prev, tok]);
                            }}
                            className="oryon-surface rounded-xl border px-3.5 py-2 text-sm font-medium transition-opacity disabled:opacity-25 cursor-pointer"
                          >
                            {tok}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Typing exercises: translate_word, complete_word, write_word */}
              {(current.type === 'translate_word' ||
                current.type === 'complete_word' ||
                current.type === 'write_word') && (
                <div className="space-y-4">
                  <div className="oryon-surface rounded-2xl border p-6 text-center space-y-3">
                    {current.type === 'complete_word' && current.targetText && (
                      <div className="font-mono-num text-3xl font-bold tracking-widest">
                        {current.targetText}
                      </div>
                    )}
                    <div className="font-display text-xl font-bold">
                      <WordTapText
                        text={current.referenceText || ''}
                        targetLanguageName={refInfo.label}
                        sourceVariant={referenceLanguage}
                        destLanguageName={targetLanguageName}
                        destVariant={targetVariant}
                        speechLang={referenceLanguage}
                        isReferenceDirection
                        referenceLanguage={referenceLanguage}
                        onSpeak={onSpeak}
                        idPrefix={`${current.id}_typ_ref`}
                      />
                    </div>
                    {canShowTypingAudio && current.targetText && (
                      <div className="flex justify-center">
                        <AudioSpeedButtons
                          text={current.targetText}
                          lang={speechLang}
                          onSpeak={onSpeak}
                          size="sm"
                          speakingText={speakingText}
                          activeSpeed={activeSpeed}
                        />
                      </div>
                    )}
                    {current.type === 'complete_word' && (
                      <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                        Escreve a palavra completa
                      </p>
                    )}
                  </div>

                  <input
                    type="text"
                    value={textInput}
                    disabled={checked}
                    onChange={(e) => setTextInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && canCheck) evaluateCurrent();
                    }}
                    placeholder={`Escreve em ${targetLanguageName}...`}
                    className="oryon-surface-elevated w-full rounded-xl border px-4 py-3.5 text-base outline-none focus:ring-2"
                    style={{ ['--tw-ring-color' as string]: 'var(--oryon-accent)' }}
                    autoFocus
                  />
                </div>
              )}

              {/* Multiple choice & reading/dialogue/listen exercises */}
              {(current.type === 'choose_translation' ||
                current.type === 'listen_pick' ||
                current.type === 'choose_pronunciation' ||
                current.type === 'review_vocab' ||
                current.type === 'complete_sentence' ||
                current.type === 'translate_sentence' ||
                current.type === 'fix_error' ||
                current.type === 'reading_comprehension' ||
                current.type === 'complete_dialogue' ||
                current.type === 'answer_question') && (
                <div className="space-y-5">
                  <div className="oryon-surface rounded-2xl border p-6 text-center space-y-3">
                    {current.type === 'listen_pick' ? (
                      <div className="space-y-3">
                        <div className="flex justify-center">
                          <AudioSpeedButtons
                            text={current.targetText || ''}
                            lang={speechLang}
                            onSpeak={onSpeak}
                            variant="primary"
                            speakingText={speakingText}
                            activeSpeed={activeSpeed}
                          />
                        </div>
                        {checked && current.targetText && (
                          <div className="font-display text-xl font-bold pt-1">
                            <WordTapText
                              text={current.targetText}
                              glossary={current.glossary}
                              targetLanguageName={targetLanguageName}
                              sourceVariant={targetVariant}
                              destLanguageName={refInfo.label}
                              destVariant={referenceLanguage}
                              speechLang={speechLang}
                              referenceLanguage={referenceLanguage}
                              onSpeak={onSpeak}
                              idPrefix={`${current.id}_lp_rev`}
                            />
                          </div>
                        )}
                        <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                          Ouve em velocidade normal ou lenta (0,7x) e escolhe a palavra correspondente
                        </p>
                      </div>
                    ) : current.type === 'reading_comprehension' && current.passage ? (
                      <div className="space-y-3">
                        <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                          Toca numa palavra para traduzir ou em «Frase» para a tradução completa
                        </p>
                        <WordTapText
                          text={current.passage}
                          glossary={current.glossary}
                          targetLanguageName={targetLanguageName}
                          sourceVariant={targetVariant}
                          destLanguageName={refInfo.label}
                          destVariant={referenceLanguage}
                          speechLang={speechLang}
                          referenceLanguage={referenceLanguage}
                          onSpeak={onSpeak}
                          className="font-display text-lg font-semibold"
                          idPrefix={`${current.id}_rc_pass`}
                        />
                        <div className="flex justify-center">
                          <AudioSpeedButtons
                            text={current.passage}
                            lang={speechLang}
                            onSpeak={onSpeak}
                            size="sm"
                            speakingText={speakingText}
                            activeSpeed={activeSpeed}
                          />
                        </div>
                      </div>
                    ) : current.type === 'complete_dialogue' && current.dialogue ? (
                      <div className="space-y-3">
                        <p className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                          Toca numa palavra para traduzir ou em «Frase» para traduzir cada fala completa
                        </p>
                        <div className="space-y-2.5 text-left max-w-md mx-auto">
                          {current.dialogue.map((line, idx) => (
                            <div key={idx} className="flex items-start gap-2.5 text-sm">
                              <span className="font-mono-num font-bold shrink-0 opacity-60">
                                {line.speaker}:
                              </span>
                              {line.isBlank ? (
                                <span
                                  className="font-semibold border-b-2 border-dashed px-2"
                                  style={{ borderColor: 'var(--oryon-accent)' }}
                                >
                                  {selectedOption || '________'}
                                </span>
                              ) : (
                                <WordTapText
                                  text={line.text}
                                  glossary={current.glossary}
                                  targetLanguageName={targetLanguageName}
                                  sourceVariant={targetVariant}
                                  destLanguageName={refInfo.label}
                                  destVariant={referenceLanguage}
                                  speechLang={speechLang}
                                  referenceLanguage={referenceLanguage}
                                  onSpeak={onSpeak}
                                  align="left"
                                  idPrefix={`${current.id}_dlg_${idx}`}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                        {dialogueSpokenText && (
                          <div className="flex justify-center pt-1">
                            <AudioSpeedButtons
                              text={dialogueSpokenText}
                              lang={speechLang}
                              onSpeak={onSpeak}
                              size="sm"
                              speakingText={speakingText}
                              activeSpeed={activeSpeed}
                            />
                          </div>
                        )}
                      </div>
                    ) : current.targetText ? (
                      <div className="space-y-3">
                        <WordTapText
                          text={current.targetText}
                          glossary={current.glossary}
                          targetLanguageName={targetLanguageName}
                          sourceVariant={targetVariant}
                          destLanguageName={refInfo.label}
                          destVariant={referenceLanguage}
                          speechLang={speechLang}
                          referenceLanguage={referenceLanguage}
                          onSpeak={onSpeak}
                          showSentenceButton={current.type !== 'fix_error'}
                          className="font-display text-2xl sm:text-3xl font-bold"
                          idPrefix={`${current.id}_tgt`}
                        />
                        <div className="flex justify-center">
                          <AudioSpeedButtons
                            text={current.targetText}
                            lang={speechLang}
                            onSpeak={onSpeak}
                            size="sm"
                            speakingText={speakingText}
                            activeSpeed={activeSpeed}
                          />
                        </div>
                        {current.type === 'fix_error' && (
                          <p className="text-xs text-amber-500 font-medium">
                            Forma incorreta apresentada · escolhe a escrita certa para &ldquo;
                            <WordTapText
                              text={current.referenceText || ''}
                              targetLanguageName={refInfo.label}
                              sourceVariant={referenceLanguage}
                              destLanguageName={targetLanguageName}
                              destVariant={targetVariant}
                              speechLang={referenceLanguage}
                              isReferenceDirection
                              referenceLanguage={referenceLanguage}
                              onSpeak={onSpeak}
                              idPrefix={`${current.id}_fix_ref`}
                            />
                            &rdquo;
                          </p>
                        )}
                        {showPronunciationHints &&
                          current.pronunciation &&
                          current.type !== 'choose_pronunciation' && (
                            <p
                              className="font-mono-num text-xs"
                              style={{ color: 'var(--oryon-text-muted)' }}
                            >
                              /{current.pronunciation}/
                            </p>
                          )}
                        {current.type !== 'fix_error' && (
                          <p className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                            Toca numa palavra para traduzir · usa «Frase» para a tradução completa
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="font-display text-2xl font-bold">
                        <WordTapText
                          text={current.referenceText || ''}
                          targetLanguageName={refInfo.label}
                          sourceVariant={referenceLanguage}
                          destLanguageName={targetLanguageName}
                          destVariant={targetVariant}
                          speechLang={referenceLanguage}
                          isReferenceDirection
                          referenceLanguage={referenceLanguage}
                          onSpeak={onSpeak}
                          idPrefix={`${current.id}_ref_only`}
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {(current.options || []).map((opt, optIdx) => {
                      const isPicked = selectedOption === opt;
                      const isRightOpt = checked && opt === current.correctAnswer;
                      const isWrongPick = checked && isPicked && !isCorrect;
                      const optIsTarget = Boolean(optionsAreTargetLang);
                      const optSrcName = optIsTarget ? targetLanguageName : refInfo.label;
                      const optSrcVar = optIsTarget ? targetVariant : referenceLanguage;
                      const optDstName = optIsTarget ? refInfo.label : targetLanguageName;
                      const optDstVar = optIsTarget ? referenceLanguage : targetVariant;
                      const optSpeech = optIsTarget ? speechLang : referenceLanguage;
                      return (
                        <div
                          key={opt}
                          className="oryon-surface flex items-center gap-1 rounded-xl border pr-2.5 transition-all min-h-[52px]"
                          style={{
                            borderColor: isRightOpt
                              ? '#10B981'
                              : isWrongPick
                              ? '#EF4444'
                              : isPicked
                              ? 'var(--oryon-accent)'
                              : 'var(--oryon-border)',
                            backgroundColor: isRightOpt
                              ? 'rgba(16, 185, 129, 0.14)'
                              : isWrongPick
                              ? 'rgba(239, 68, 68, 0.14)'
                              : isPicked
                              ? 'color-mix(in srgb, var(--oryon-accent) 14%, transparent)'
                              : undefined,
                          }}
                        >
                          <button
                            type="button"
                            disabled={checked}
                            onClick={() => setSelectedOption(opt)}
                            className="min-w-0 flex-1 px-4 py-3 text-left text-sm font-medium break-words cursor-pointer disabled:cursor-default"
                          >
                            {opt}
                          </button>
                          <TranslateInlineButton
                            id={`${current.id}_opt_${optIdx}`}
                            text={opt}
                            context={current.passage || current.targetText || opt}
                            glossary={current.glossary}
                            sourceLanguageName={optSrcName}
                            sourceVariant={optSrcVar}
                            destLanguageName={optDstName}
                            destVariant={optDstVar}
                            speechLang={optSpeech}
                            isReferenceDirection={!optIsTarget}
                            referenceLanguage={referenceLanguage}
                            onSpeak={onSpeak}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action & Feedback Bar */}
      {phase === 'active' && current && (
        <div
          className="border-t px-4 py-4 sm:px-6 transition-colors"
          style={{
            borderColor: checked
              ? isCorrect
                ? 'rgba(16, 185, 129, 0.45)'
                : 'rgba(239, 68, 68, 0.45)'
              : 'var(--oryon-border)',
            backgroundColor: checked
              ? isCorrect
                ? 'rgba(16, 185, 129, 0.09)'
                : 'rgba(239, 68, 68, 0.09)'
              : 'var(--oryon-surface)',
          }}
        >
          <div className="mx-auto flex max-w-2xl flex-col sm:flex-row sm:items-center justify-between gap-3">
            {checked ? (
              <div className="flex items-start gap-2.5 min-w-0">
                {isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500 mt-0.5" />
                ) : (
                  <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                )}
                <div className="text-sm min-w-0">
                  <div className={`font-semibold ${isCorrect ? 'text-emerald-500' : 'text-red-500'}`}>
                    {isCorrect
                      ? isReviewRound
                        ? 'Erro corrigido!'
                        : 'Correto'
                      : isReviewRound
                      ? 'Ainda não está correto — tenta novamente'
                      : 'Incorreto'}
                  </div>
                  {isCorrect && feedbackHint && (
                    <div
                      className="mt-1 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium"
                      style={{
                        borderColor: 'rgba(217, 119, 6, 0.35)',
                        backgroundColor: 'rgba(217, 119, 6, 0.1)',
                        color: '#D97706',
                      }}
                    >
                      {feedbackHint}
                    </div>
                  )}
                  {!isCorrect && (current.correctAnswer || current.correctOrder) && (
                    <div className="text-xs font-medium mt-0.5">
                      Resposta correta:{' '}
                      <span className="font-semibold">
                        <WordTapText
                          text={current.correctAnswer || (current.correctOrder || []).join(' ')}
                          glossary={current.glossary}
                          targetLanguageName={answerIsTargetLang ? targetLanguageName : refInfo.label}
                          sourceVariant={answerIsTargetLang ? targetVariant : referenceLanguage}
                          destLanguageName={answerIsTargetLang ? refInfo.label : targetLanguageName}
                          destVariant={answerIsTargetLang ? referenceLanguage : targetVariant}
                          speechLang={answerIsTargetLang ? speechLang : referenceLanguage}
                          isReferenceDirection={!answerIsTargetLang}
                          referenceLanguage={referenceLanguage}
                          onSpeak={onSpeak}
                          align="left"
                          idPrefix={`${current.id}_ans`}
                        />
                      </span>
                    </div>
                  )}
                  <p className="text-xs mt-0.5" style={{ color: 'var(--oryon-text-muted)' }}>
                    {current.explanation}
                  </p>
                </div>
              </div>
            ) : (
              <div
                className="text-xs flex items-center gap-1.5"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                <Sparkles className="h-3.5 w-3.5 opacity-60" />
                <span>
                  {current.type === 'intro_word'
                    ? 'Ouve e memoriza a palavra para avançar'
                    : isReviewRound
                    ? 'Responde corretamente para corrigir este erro'
                    : 'Verifica a tua resposta antes de continuar'}
                </span>
              </div>
            )}

            {checked ? (
              isReviewRound && !isCorrect ? (
                <button
                  type="button"
                  onClick={handleRetryCurrent}
                  data-style={buttonStyle}
                  className="oryon-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Tentar novamente
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  data-style={buttonStyle}
                  className="oryon-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold cursor-pointer"
                >
                  {index + 1 < queue.length
                    ? isReviewRound
                      ? 'Próximo erro'
                      : 'Continuar'
                    : pendingErrorIds.length > 0
                    ? `Corrigir erros (${pendingErrorIds.length})`
                    : 'Concluir lição'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={!canCheck}
                onClick={evaluateCurrent}
                data-style={buttonStyle}
                className="oryon-btn-primary inline-flex shrink-0 items-center justify-center rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-40 cursor-pointer"
              >
                {current.type === 'intro_word' ? 'Continuar' : 'Verificar'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
    </WordTapProvider>
  );
};
