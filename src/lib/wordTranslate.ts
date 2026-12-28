import type { ReferenceLanguageCode } from '../types/oryon';
import { getDictionaryEntries } from '../data/dictionary';

export type TranslationMode = 'word' | 'sentence';

export interface WordTranslationResult {
  word: string;
  translation: string;
  pronunciation?: string;
  source: 'glossary' | 'dictionary' | 'cache' | 'contextual';
  mode: TranslationMode;
  available: boolean;
}

export interface WordToken {
  text: string;
  cleaned: string;
  isWord: boolean;
}

const CLIENT_CACHE_KEY = 'oryon_word_translations_v2';
const CLIENT_CACHE_MAX = 600;

let memoryCache: Map<string, WordTranslationResult> | null = null;
const inflightRequests = new Map<string, Promise<WordTranslationResult>>();
const courseDictCache = new Map<
  string,
  {
    forward: Map<string, { translation: string; pronunciation?: string }>;
    reverse: Map<string, { translation: string; pronunciation?: string }>;
  }
>();

const CJK_OR_THAI_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\u0e00-\u0e7f]/;
const WORD_CHAR_RE = /[\p{L}\p{N}]/u;

/**
 * Determines whether a string is a multi-word phrase or complete sentence
 * so it is translated as a single unified natural unit instead of word-by-word.
 */
export function isFullPhraseOrSentence(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return true;
  if (/[.!?。！？；;]$/.test(trimmed) && trimmed.length >= 3) return true;
  if (CJK_OR_THAI_RE.test(trimmed) && trimmed.length >= 4) return true;
  return false;
}

function loadClientCache(): Map<string, WordTranslationResult> {
  if (memoryCache) return memoryCache;
  const map = new Map<string, WordTranslationResult>();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(CLIENT_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, WordTranslationResult>;
        for (const [k, v] of Object.entries(parsed)) {
          if (v && typeof v.translation === 'string') {
            map.set(k, v);
          }
        }
      }
    } catch {
      // Ignore storage errors gracefully
    }
  }
  memoryCache = map;
  return map;
}

function saveToClientCache(key: string, value: WordTranslationResult) {
  if (!value.available || !value.translation) return;
  const map = loadClientCache();
  if (map.size >= CLIENT_CACHE_MAX) {
    const oldest = map.keys().next().value;
    if (oldest) map.delete(oldest);
  }
  map.set(key, value);
  if (typeof window !== 'undefined') {
    try {
      const obj: Record<string, WordTranslationResult> = {};
      map.forEach((v, k) => {
        obj[k] = v;
      });
      window.localStorage.setItem(CLIENT_CACHE_KEY, JSON.stringify(obj));
    } catch {
      // Ignore quota errors
    }
  }
}

export function cleanTokenWord(raw: string): string {
  return raw
    .replace(/^[.,!?¿¡;:«»"()[\]{}…—–\-·、。！？「」『』（）]+/, '')
    .replace(/[.,!?¿¡;:«»"()[\]{}…—–\-·、。！？「」『』（）]+$/, '')
    .trim();
}

export function normalizeLookupKey(raw: string): string {
  return cleanTokenWord(raw).toLowerCase();
}

export function buildCacheKey(
  mode: TranslationMode,
  sourceVariant: string,
  targetVariant: string,
  text: string,
  context: string,
  lessonContext = ''
): string {
  const normText = mode === 'sentence' ? text.trim().toLowerCase() : normalizeLookupKey(text);
  const normCtx =
    mode === 'sentence' ? lessonContext.trim().toLowerCase() : context.trim().toLowerCase().slice(0, 120);
  return `${mode}__${sourceVariant}__${targetVariant}__${normText}__${normCtx}`;
}

function getCourseDictionaryMaps(
  courseTargetVariant: string,
  referenceLanguage: ReferenceLanguageCode
) {
  const key = `${courseTargetVariant}__${referenceLanguage}`;
  const existing = courseDictCache.get(key);
  if (existing) return existing;

  const forward = new Map<string, { translation: string; pronunciation?: string }>();
  const reverse = new Map<string, { translation: string; pronunciation?: string }>();

  try {
    const entries = getDictionaryEntries(courseTargetVariant, referenceLanguage);
    for (const entry of entries) {
      const targetKey = normalizeLookupKey(entry.word);
      const refKey = normalizeLookupKey(entry.translation);
      if (targetKey && !forward.has(targetKey)) {
        forward.set(targetKey, {
          translation: entry.translation,
          pronunciation: entry.pronunciation || undefined,
        });
      }
      if (refKey && !reverse.has(refKey)) {
        reverse.set(refKey, {
          translation: entry.word,
          pronunciation: entry.pronunciation || undefined,
        });
      }
    }
  } catch {
    // Ignore dictionary load issues gracefully
  }

  const maps = { forward, reverse };
  courseDictCache.set(key, maps);
  return maps;
}

/**
 * Instant, offline-safe lookup against the cache, exercise glossary, and course dictionary.
 * Strictly respects mode:
 * - 'sentence': ONLY returns exact full-sentence/phrase matches (never single words!).
 * - 'word': returns contextual single-word matches when unambiguous.
 */
export function lookupInstantWordTranslation(params: {
  word: string;
  context: string;
  lessonContext?: string;
  mode?: TranslationMode;
  glossary?: Record<string, { translation: string; pronunciation?: string }>;
  sourceVariant: string;
  targetVariant: string;
  isReferenceDirection?: boolean;
  referenceLanguage?: ReferenceLanguageCode;
}): WordTranslationResult | null {
  const {
    word,
    context,
    lessonContext = '',
    glossary,
    sourceVariant,
    targetVariant,
    isReferenceDirection = false,
    referenceLanguage,
  } = params;

  const mode: TranslationMode = params.mode || (isFullPhraseOrSentence(word) ? 'sentence' : 'word');
  const displayText = mode === 'sentence' ? word.trim() : cleanTokenWord(word);
  const key = normalizeLookupKey(displayText);
  if (!key) return null;

  // 1. Check client contextual cache first
  const cacheKey = buildCacheKey(mode, sourceVariant, targetVariant, displayText, context, lessonContext);
  const cached = loadClientCache().get(cacheKey);
  if (cached && cached.available && cached.translation) {
    return { ...cached, word: displayText, mode, source: 'cache' };
  }

  // 2. For full sentences, ONLY accept exact full-sentence matches in the glossary (never fragmented word hits!)
  if (mode === 'sentence') {
    if (!isReferenceDirection && glossary) {
      const exactSentence = glossary[displayText.toLowerCase()] || glossary[key];
      if (exactSentence && exactSentence.translation) {
        return {
          word: displayText,
          translation: exactSentence.translation,
          pronunciation: exactSentence.pronunciation || undefined,
          source: 'glossary',
          mode: 'sentence',
          available: true,
        };
      }
    }
    return null;
  }

  // 3. Single-word glossary lookup (target -> reference only)
  if (!isReferenceDirection && glossary) {
    const exactHit = glossary[key];
    if (exactHit && exactHit.translation) {
      return {
        word: displayText,
        translation: exactHit.translation,
        pronunciation: exactHit.pronunciation || undefined,
        source: 'glossary',
        mode: 'word',
        available: true,
      };
    }
  }

  // 4. Full course dictionary (offline) for unambiguous single-word lookups
  if (referenceLanguage) {
    const courseTarget = isReferenceDirection ? targetVariant : sourceVariant;
    const maps = getCourseDictionaryMaps(courseTarget, referenceLanguage);
    const dictMap = isReferenceDirection ? maps.reverse : maps.forward;
    const dictHit = dictMap.get(key);
    if (dictHit && dictHit.translation) {
      const tokenCount = context.trim().split(/\s+/).filter(Boolean).length;
      if (tokenCount <= 1 || key.length >= 3) {
        return {
          word: displayText,
          translation: dictHit.translation,
          pronunciation: dictHit.pronunciation,
          source: 'dictionary',
          mode: 'word',
          available: true,
        };
      }
    }
  }

  return null;
}

/**
 * Fetches an accurate, natural translation from /api/translate-word.
 * Supports both unified full-sentence translation ('sentence') and contextual single-word lookup ('word').
 * Deduplicates simultaneous requests and caches valid results locally for offline reuse.
 */
export async function fetchContextualWordTranslation(params: {
  word: string;
  context: string;
  lessonContext?: string;
  mode?: TranslationMode;
  sourceLanguage: string;
  sourceVariant: string;
  targetLanguage: string;
  targetVariant: string;
}): Promise<WordTranslationResult> {
  const mode: TranslationMode = params.mode || (isFullPhraseOrSentence(params.word) ? 'sentence' : 'word');
  const displayText = mode === 'sentence' ? params.word.trim() : cleanTokenWord(params.word);
  if (!displayText) {
    return { word: params.word, translation: '', source: 'contextual', mode, available: false };
  }

  const lessonContext = params.lessonContext || '';
  const cacheKey = buildCacheKey(
    mode,
    params.sourceVariant,
    params.targetVariant,
    displayText,
    params.context,
    lessonContext
  );
  const cached = loadClientCache().get(cacheKey);
  if (cached && cached.available && cached.translation) {
    return { ...cached, word: displayText, mode, source: 'cache' };
  }

  const inflight = inflightRequests.get(cacheKey);
  if (inflight) return inflight;

  const promise = (async (): Promise<WordTranslationResult> => {
    try {
      const res = await fetch('/api/translate-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          word: displayText,
          context: params.context.trim(),
          lessonContext: lessonContext.trim(),
          mode,
          sourceLanguage: params.sourceLanguage,
          sourceVariant: params.sourceVariant,
          targetLanguage: params.targetLanguage,
          targetVariant: params.targetVariant,
        }),
      });
      if (!res.ok) {
        return { word: displayText, translation: '', source: 'contextual', mode, available: false };
      }
      const data = (await res.json()) as {
        translation?: string;
        pronunciation?: string;
        available?: boolean;
        mode?: TranslationMode;
      };
      const translation = typeof data.translation === 'string' ? data.translation.trim() : '';
      const pronunciation =
        typeof data.pronunciation === 'string' ? data.pronunciation.trim() : '';
      const resolvedMode: TranslationMode = data.mode === 'sentence' ? 'sentence' : mode;
      const result: WordTranslationResult = {
        word: displayText,
        translation,
        pronunciation: pronunciation || undefined,
        source: 'contextual',
        mode: resolvedMode,
        available: Boolean(data.available && translation),
      };
      if (result.available) {
        saveToClientCache(cacheKey, result);
      }
      return result;
    } catch {
      return { word: displayText, translation: '', source: 'contextual', mode, available: false };
    } finally {
      inflightRequests.delete(cacheKey);
    }
  })();

  inflightRequests.set(cacheKey, promise);
  return promise;
}

/**
 * Splits any text into clickable word tokens while preserving whitespace and punctuation.
 * Uses Intl.Segmenter when available for accurate Japanese, Chinese, and Thai word boundaries.
 */
export function tokenizeForWordTap(text: string, speechLang: string): WordToken[] {
  if (!text) return [];

  if (
    CJK_OR_THAI_RE.test(text) &&
    typeof Intl !== 'undefined' &&
    typeof Intl.Segmenter === 'function'
  ) {
    try {
      const seg = new Intl.Segmenter(speechLang || 'und', { granularity: 'word' });
      const result: WordToken[] = [];
      for (const part of seg.segment(text)) {
        result.push({
          text: part.segment,
          cleaned: cleanTokenWord(part.segment),
          isWord: Boolean(part.isWordLike && WORD_CHAR_RE.test(part.segment)),
        });
      }
      return result;
    } catch {
      // Fallback below
    }
  }

  const rawParts = text.split(/(\s+)/);
  return rawParts.map((part) => {
    if (/^\s+$/.test(part)) {
      return { text: part, cleaned: '', isWord: false };
    }
    const cleaned = cleanTokenWord(part);
    const hasMask = part.includes('_') && part.replace(/_/g, '').length > 0;
    const isWord = Boolean(cleaned && !hasMask && WORD_CHAR_RE.test(cleaned));
    return { text: part, cleaned, isWord };
  });
}
