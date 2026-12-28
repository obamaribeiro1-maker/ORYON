export interface AnswerValidationResult {
  isCorrect: boolean;
  matchType: 'exact' | 'accepted_variant' | 'accent_hint' | 'spelling_hint' | 'incorrect';
  /** Canonical correctly accented/spelled form to show in teaching hint */
  canonicalAnswer?: string;
  /** Subtle teaching note shown when answer is accepted without penalty */
  hintMessage?: string;
}

export interface ValidateAnswerParams {
  userInput: string;
  expectedAnswer: string;
  acceptedAnswers?: string[];
  langVariant: string;
  /** Exercise type (helps distinguish unambiguous vocabulary prompts from free sentences) */
  exerciseType?: string;
  /** Reference prompt shown to the learner (used only to disambiguate minimal pairs in context) */
  contextHint?: string;
}

const COMBINING_MARK_RE = /[\u0300-\u036f\u064B-\u065F\u0670\u0591-\u05C7]/;
const ALL_COMBINING_MARKS_RE = /[\u0300-\u036f\u064B-\u065F\u0670\u0591-\u05C7]/g;
const APOSTROPHE_VARIANTS_RE = /[’‘‛ʼʻˈ´`′＇]/g;
const APOSTROPHE_SPACE_RE = /(?<=[\p{L}\p{N}])\s*'\s*(?=[\p{L}\p{N}])/gu;
const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF]/g;
const HYPHEN_VARIANTS_RE = /[-–—]/g;
const STRIP_PUNCTUATION_RE = /[.,!?¿¡;:«»"""„“”()[\]{}…·、。！？「」『』（）]/g;

/**
 * Words where omitting the diacritic creates a DIFFERENT real word with another meaning.
 * Kept strictly to true semantic minimal pairs. Non-competing words (e.g., German "Tür",
 * Spanish "niño"/"mañana"/"baño", Portuguese "avó") are NOT blocked.
 */
const PROTECTED_DIACRITIC_WORDS: Record<string, Set<string>> = {
  fr: new Set([
    'où',
    'à',
    'là',
    'dû',
    'sûr',
    'mûr',
    'dès',
    'tâche',
    'jeûne',
    'croît',
    'côte',
    'boîte',
    'a',
    'ou',
    'la',
    'du',
    'sur',
    'mur',
    'des',
    'tache',
    'jeune',
    'croit',
    'cote',
  ]),
  pt: new Set([
    'á',
    'à',
    'é',
    'está',
    'país',
    'pôr',
    'pôde',
    'a',
    'e',
    'esta',
    'pais',
    'por',
    'pode',
  ]),
  es: new Set([
    'sí',
    'él',
    'tú',
    'mí',
    'té',
    'sé',
    'dé',
    'más',
    'está',
    'año',
    'años',
    'si',
    'el',
    'tu',
    'mi',
    'te',
    'se',
    'de',
    'mas',
    'esta',
    'ano',
    'anos',
  ]),
  it: new Set([
    'è',
    'à',
    'dà',
    'sì',
    'sé',
    'là',
    'lì',
    'e',
    'a',
    'da',
    'si',
    'se',
    'la',
    'li',
  ]),
  de: new Set([
    'schön',
    'schon',
    'wäre',
    'ware',
    'drücken',
    'drucken',
    'zählt',
    'zahl',
    'bären',
    'baren',
  ]),
  sv: new Set(['får', 'far', 'hår', 'har', 'lås', 'las']),
  da: new Set(['får', 'far', 'hår', 'har']),
  no: new Set(['får', 'far', 'hår', 'har']),
};

/**
 * Known unambiguous reference glosses for single-word vocabulary prompts where a
 * protected accented word is the ONLY valid intended meaning (e.g., prompt "Sim" -> "sí"/"sì",
 * prompt "Chá" -> "té"). When the exercise explicitly asks for this meaning, omitting the
 * accent is accepted with an accent teaching hint instead of falsely failing the learner.
 */
const UNAMBIGUOUS_PROMPT_ALLOWLIST: Record<string, Record<string, RegExp>> = {
  es: {
    sí: /^(sim|yes|oui|s[ií])$/i,
    té: /^(ch[aá]|tea|th[eé]|t[eé])$/i,
  },
  it: {
    sì: /^(sim|yes|oui|s[ií])$/i,
  },
};

function getBaseLang(langVariant: string): string {
  return (langVariant || 'en').toLowerCase().split(/[-_]/)[0];
}

function normalizeLocaleCase(str: string, baseLang: string): string {
  if (baseLang === 'tr') {
    return str.toLocaleLowerCase('tr-TR');
  }
  return str.toLowerCase();
}

/**
 * Splits a normalized word into base-character grapheme clusters:
 * `{ base, marks }` where `marks` is a sorted list of combining diacritic code points.
 * Properly handles multi-diacritic scripts like Yoruba (`ọ̀` -> `o` + [U+0300, U+0323])
 * and Vietnamese (`ệ` -> `e` + [U+0302, U+0323])!
 */
function splitIntoGraphemeClusters(word: string): { base: string; marks: string[] }[] {
  const nfd = word.normalize('NFD');
  const clusters: { base: string; marks: string[] }[] = [];
  for (const ch of nfd) {
    if (COMBINING_MARK_RE.test(ch)) {
      if (clusters.length > 0) {
        clusters[clusters.length - 1].marks.push(ch);
      }
    } else {
      clusters.push({ base: ch, marks: [] });
    }
  }
  for (const cl of clusters) {
    cl.marks.sort();
  }
  return clusters;
}

/**
 * Normalizes case, Unicode (NFC), typographic apostrophes, hyphens, punctuation, and whitespace.
 * Preserves diacritics and straight apostrophes (`'`) so strict equality stays linguistically faithful.
 */
export function normalizeStrict(str: string, langVariant: string): string {
  const baseLang = getBaseLang(langVariant);
  return normalizeLocaleCase(str.replace(ZERO_WIDTH_RE, '').trim().normalize('NFC'), baseLang)
    .replace(APOSTROPHE_VARIANTS_RE, "'")
    .replace(HYPHEN_VARIANTS_RE, ' ')
    .replace(STRIP_PUNCTUATION_RE, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeApostropheSpacing(str: string): string {
  return str.replace(APOSTROPHE_SPACE_RE, "'");
}

function stripAllDiacritics(str: string, baseLang: string): string {
  let s = str.normalize('NFD').replace(ALL_COMBINING_MARKS_RE, '');
  if (baseLang === 'tr') {
    s = s.replace(/ı/g, 'i');
  }
  if (baseLang === 'pl') {
    s = s.replace(/ł/g, 'l');
  }
  return s.normalize('NFC');
}

function normalizeOrthographicEquivalents(str: string, baseLang: string): string {
  let s = str;
  if (baseLang === 'de') {
    s = s
      .replace(/ß/g, 'ss')
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue');
  } else if (baseLang === 'ru') {
    s = s.replace(/ё/g, 'е');
  } else if (baseLang === 'sv' || baseLang === 'da' || baseLang === 'no') {
    s = s
      .replace(/å/g, 'aa')
      .replace(/ä/g, 'ae')
      .replace(/æ/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ø/g, 'oe');
  } else if (baseLang === 'fr') {
    s = s.replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  }
  return s;
}

function isContextuallyDisambiguated(
  expectedWord: string,
  baseLang: string,
  exerciseType?: string,
  contextHint?: string
): boolean {
  if (!contextHint || !exerciseType) return false;
  const isSinglePromptEx =
    exerciseType === 'translate_word' ||
    exerciseType === 'complete_word' ||
    exerciseType === 'write_word' ||
    exerciseType === 'order_words';
  if (!isSinglePromptEx) return false;

  const allowMap = UNAMBIGUOUS_PROMPT_ALLOWLIST[baseLang];
  if (!allowMap) return false;
  const re = allowMap[expectedWord];
  if (!re) return false;

  const cleanHint = contextHint.trim().replace(STRIP_PUNCTUATION_RE, '');
  // Match either exact single-word prompt ("Sim") or separated word list ("Chá, Sumo")
  const hintParts = cleanHint.split(/[\s,/]+/).filter(Boolean);
  return re.test(cleanHint) || (exerciseType === 'order_words' && hintParts.some((p) => re.test(p)));
}

/**
 * Checks whether `userWord` differs from `expectedWord` EXCLUSIVELY by omitting
 * one or more combining diacritics (never substituting a WRONG accent like `avô` for `avó`,
 * never adding an extra wrong accent, and never altering any base letter).
 */
function isPureMissingDiacriticMatch(
  userWord: string,
  expectedWord: string,
  baseLang: string,
  exerciseType?: string,
  contextHint?: string
): boolean {
  if (userWord === expectedWord) return false;

  // Protected semantic minimal pairs (unless disambiguated by explicit single-word prompt context)
  const protectedSet = PROTECTED_DIACRITIC_WORDS[baseLang];
  if (protectedSet && (protectedSet.has(expectedWord) || protectedSet.has(userWord))) {
    if (!isContextuallyDisambiguated(expectedWord, baseLang, exerciseType, contextHint)) {
      return false;
    }
  }

  // Strip base letters check first
  const userBase = stripAllDiacritics(userWord, baseLang);
  const expBase = stripAllDiacritics(expectedWord, baseLang);
  if (userBase !== expBase) return false;

  // Arabic/Persian harakat & Hebrew niqqud are non-Latin combining marks
  if (baseLang === 'ar' || baseLang === 'fa' || baseLang === 'he') {
    return userWord !== expectedWord;
  }

  // Grapheme cluster subset check — handles Yoruba (ọ̀, ẹ́, ṣ), Vietnamese (ệ, ố, ử), French, PT, ES, etc.
  const uClusters = splitIntoGraphemeClusters(userWord);
  const eClusters = splitIntoGraphemeClusters(expectedWord);
  if (uClusters.length !== eClusters.length) return false;

  let hadMissingMark = false;
  for (let i = 0; i < uClusters.length; i++) {
    const uc = uClusters[i];
    const ec = eClusters[i];

    // Special base-letter diacritic equivalents in Turkish and Polish
    const isTrDotless = baseLang === 'tr' && uc.base === 'i' && ec.base === 'ı';
    const isPlStroke = baseLang === 'pl' && uc.base === 'l' && ec.base === 'ł';
    if (uc.base !== ec.base && !isTrDotless && !isPlStroke) {
      return false;
    }
    if (isTrDotless || isPlStroke) {
      hadMissingMark = true;
    }

    // Check every mark the user typed EXISTS in the expected character's marks
    // (rejects wrong accents like "avô" for "avó", or added accents like "ecôle")
    const ecMarkCounts = new Map<string, number>();
    for (const m of ec.marks) {
      ecMarkCounts.set(m, (ecMarkCounts.get(m) || 0) + 1);
    }
    for (const um of uc.marks) {
      const rem = ecMarkCounts.get(um) || 0;
      if (rem <= 0) return false; // User typed a DIFFERENT or EXTRA accent mark!
      ecMarkCounts.set(um, rem - 1);
    }

    // If any expected marks remain untyped, it's a pure missing diacritic
    if (uc.marks.length < ec.marks.length) {
      hadMissingMark = true;
    }
  }

  return hadMissingMark;
}

function isOrthographicEquivalentWord(
  userWord: string,
  expectedWord: string,
  baseLang: string
): boolean {
  if (userWord === expectedWord) return false;
  const userNorm = normalizeOrthographicEquivalents(userWord, baseLang);
  const expNorm = normalizeOrthographicEquivalents(expectedWord, baseLang);
  if (
    userNorm === expNorm &&
    userNorm !== '' &&
    (userWord !== userNorm || expectedWord !== expNorm)
  ) {
    return true;
  }
  // Allow omitted straight apostrophe inside contractions in FR/IT/EN (e.g., "cest" -> "c'est")
  if (
    (baseLang === 'fr' || baseLang === 'it' || baseLang === 'en') &&
    expectedWord.includes("'") &&
    !userWord.includes("'") &&
    userWord === expectedWord.replace(/'/g, '')
  ) {
    return true;
  }
  return false;
}

function evaluateAgainstCandidate(
  userInputRaw: string,
  candidateRaw: string,
  primaryCanonical: string,
  langVariant: string,
  isPrimaryCandidate: boolean,
  exerciseType?: string,
  contextHint?: string
): AnswerValidationResult | null {
  const baseLang = getBaseLang(langVariant);
  const userStrict = normalizeStrict(userInputRaw, langVariant);
  const candStrict = normalizeStrict(candidateRaw, langVariant);

  if (!userStrict || !candStrict) return null;

  if (userStrict === candStrict) {
    // Check if user only dropped a hyphen (e.g., "pequeno almoço" vs "pequeno-almoço")
    const rawTrimmed = normalizeLocaleCase(userInputRaw.trim().normalize('NFC'), baseLang).replace(
      STRIP_PUNCTUATION_RE,
      ''
    );
    const candTrimmed = normalizeLocaleCase(candidateRaw.trim().normalize('NFC'), baseLang).replace(
      STRIP_PUNCTUATION_RE,
      ''
    );
    if (candTrimmed.includes('-') && !rawTrimmed.includes('-')) {
      return {
        isCorrect: true,
        matchType: 'spelling_hint',
        canonicalAnswer: primaryCanonical,
        hintMessage: `Atenção à grafia: ${primaryCanonical}`,
      };
    }
    return {
      isCorrect: true,
      matchType: isPrimaryCandidate ? 'exact' : 'accepted_variant',
    };
  }

  // Handle spaces around apostrophes inside contractions (e.g., "s' il vous plaît" vs "s'il vous plaît")
  const userNoApSpace = normalizeApostropheSpacing(userStrict);
  const candNoApSpace = normalizeApostropheSpacing(candStrict);
  const hasApostropheSpaceDiff = userNoApSpace !== userStrict || candNoApSpace !== candStrict;

  if (userNoApSpace === candNoApSpace && hasApostropheSpaceDiff) {
    return {
      isCorrect: true,
      matchType: 'spelling_hint',
      canonicalAnswer: primaryCanonical,
      hintMessage: `Atenção à grafia: ${primaryCanonical}`,
    };
  }

  const uWords = userNoApSpace.split(' ');
  const cWords = candNoApSpace.split(' ');
  if (uWords.length !== cWords.length) return null;

  let hasAccentOmission = false;
  let hasOrthographicVariant = hasApostropheSpaceDiff;

  for (let i = 0; i < uWords.length; i++) {
    const uw = uWords[i];
    const cw = cWords[i];
    if (uw === cw) continue;

    if (isPureMissingDiacriticMatch(uw, cw, baseLang, exerciseType, contextHint)) {
      hasAccentOmission = true;
      continue;
    }

    if (isOrthographicEquivalentWord(uw, cw, baseLang)) {
      hasOrthographicVariant = true;
      continue;
    }

    return null;
  }

  if (hasOrthographicVariant && !hasAccentOmission) {
    return {
      isCorrect: true,
      matchType: 'spelling_hint',
      canonicalAnswer: primaryCanonical,
      hintMessage: `Atenção à grafia: ${primaryCanonical}`,
    };
  }

  if (hasAccentOmission) {
    return {
      isCorrect: true,
      matchType: 'accent_hint',
      canonicalAnswer: primaryCanonical,
      hintMessage: `Atenção à acentuação: ${primaryCanonical}`,
    };
  }

  return null;
}

/**
 * Central language-aware answer evaluator used across ALL ORYON exercise types.
 */
export function validateAnswer(params: ValidateAnswerParams): AnswerValidationResult {
  const {
    userInput,
    expectedAnswer,
    acceptedAnswers = [],
    langVariant,
    exerciseType,
    contextHint,
  } = params;

  if (!userInput || !userInput.trim()) {
    return { isCorrect: false, matchType: 'incorrect' };
  }

  const primaryCanonical = expectedAnswer.trim();
  const candidates = [
    { text: expectedAnswer, isPrimary: true },
    ...acceptedAnswers.filter(Boolean).map((text) => ({ text, isPrimary: false })),
  ];

  // Pass 1: exact match (preserving diacritics) across primary answer and accepted variants
  for (const cand of candidates) {
    const baseLang = getBaseLang(langVariant);
    if (normalizeStrict(userInput, baseLang) === normalizeStrict(cand.text, baseLang)) {
      return {
        isCorrect: true,
        matchType: cand.isPrimary ? 'exact' : 'accepted_variant',
      };
    }
  }

  // Pass 2: missing diacritics, grapheme clusters, apostrophes, hyphens & orthographic equivalents
  for (const cand of candidates) {
    const res = evaluateAgainstCandidate(
      userInput,
      cand.text,
      primaryCanonical,
      langVariant,
      cand.isPrimary,
      exerciseType,
      contextHint
    );
    if (res) return res;
  }

  return { isCorrect: false, matchType: 'incorrect' };
}
