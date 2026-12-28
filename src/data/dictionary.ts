import type { DictionaryEntry, ReferenceLanguageCode } from '../types/oryon';
import {
  ALL_A1_TEMPLATES,
  ALL_EXTENDED_COURSES,
  normalizeCourseBase,
  resolveExampleForVariant,
  resolvePronunciationForVariant,
  resolveWordForVariant,
} from './curriculum/builder';

/**
 * Generates dictionary entries for all 38 supported languages.
 * IMPORTANT: Synonyms and antonyms are included EXCLUSIVELY here in the Dictionary
 * and are never injected into lessons or exercises.
 */
export function getDictionaryEntries(
  targetVariant: string,
  referenceVariant: ReferenceLanguageCode
): DictionaryEntry[] {
  const targetBase = normalizeCourseBase(targetVariant);
  const refBase = normalizeCourseBase(referenceVariant);
  const entries: DictionaryEntry[] = [];

  const extendedPack = ALL_EXTENDED_COURSES[targetBase];
  if (extendedPack) {
    for (const unit of extendedPack.units) {
      for (const w of unit.words) {
        const refWord =
          refBase === 'en' ? w.en : refBase === 'es' ? w.es : refBase === 'fr' ? w.fr : w.pt;
        entries.push({
          id: `dict_${targetVariant}_${w.id}`,
          languageBase: targetBase,
          variantCode: targetVariant,
          word: w.word,
          translation: refWord,
          meaning: refBase === 'en' ? w.meaningEn : w.meaningPt,
          pronunciation: w.pron,
          partOfSpeech: w.pos,
          example: w.example || w.word,
          exampleTranslation: refWord,
          synonyms: [],
          antonyms: [],
          level: 'A1',
        });
      }
    }
    return entries;
  }

  for (const unit of ALL_A1_TEMPLATES) {
    for (const w of unit.words) {
      const targetWord = resolveWordForVariant(w, targetVariant);
      const refWord = resolveWordForVariant(w, referenceVariant);
      const pron = resolvePronunciationForVariant(w, targetVariant) || '';
      const example = resolveExampleForVariant(w, targetVariant) || `${targetWord}.`;
      const exampleTr = resolveExampleForVariant(w, referenceVariant) || `${refWord}.`;

      let synonyms: string[] = [];
      let antonyms: string[] = [];
      if (targetBase === 'pt') {
        synonyms = w.synPt || [];
        antonyms = w.antPt || [];
      } else if (targetBase === 'en') {
        synonyms = w.synEn || [];
        antonyms = w.antEn || [];
      } else if (targetBase === 'fr') {
        synonyms = w.synFr || [];
        antonyms = w.antFr || [];
      } else if (targetBase === 'es') {
        synonyms = w.synEs || [];
        antonyms = w.antEs || [];
      } else {
        synonyms = refBase === 'en' ? w.synEn || [] : w.synPt || [];
        antonyms = refBase === 'en' ? w.antEn || [] : w.antPt || [];
      }

      entries.push({
        id: `dict_${targetVariant}_${w.id}`,
        languageBase: targetBase,
        variantCode: targetVariant,
        word: targetWord,
        translation: refWord,
        meaning: refBase === 'en' ? w.meaningEn : w.meaningPt,
        pronunciation: pron,
        partOfSpeech: w.pos,
        example,
        exampleTranslation: exampleTr,
        synonyms,
        antonyms,
        level: 'A1',
        variantNote: w.variantNote,
      });
    }
  }

  return entries;
}
