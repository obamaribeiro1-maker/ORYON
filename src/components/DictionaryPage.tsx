import React, { useMemo, useState } from 'react';
import { Search, Star, BookText } from 'lucide-react';
import type { ReferenceLanguageCode } from '../types/oryon';
import type { AudioSpeedMode } from '../hooks/useSpeech';
import { LANGUAGES, findLanguageByVariant } from '../data/languages';
import { getDictionaryEntries } from '../data/dictionary';
import { auditCourseContent } from '../data/curriculum/builder';
import { AudioSpeedButtons } from './AudioSpeedButtons';

interface DictionaryPageProps {
  targetVariant: string;
  referenceLanguage: ReferenceLanguageCode;
  favoriteWords: string[];
  onToggleFavorite: (wordId: string) => void;
  onSpeak: (text: string, lang: string, rateOverride?: number) => void;
  speakingText?: string | null;
  activeSpeed?: AudioSpeedMode | null;
}

export const DictionaryPage: React.FC<DictionaryPageProps> = ({
  targetVariant,
  referenceLanguage,
  favoriteWords,
  onToggleFavorite,
  onSpeak,
  speakingText = null,
  activeSpeed = null,
}) => {
  const [dictVariant, setDictVariant] = useState(targetVariant);
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');
  const [selectedPos, setSelectedPos] = useState<string>('all');

  const availableVariants = useMemo(
    () =>
      LANGUAGES.flatMap((l) =>
        l.variants
          .filter((v) => auditCourseContent(v.code, referenceLanguage).contentStatus === 'disponivel')
          .map((v) => ({ ...v, langName: l.name }))
      ),
    [referenceLanguage]
  );

  const { variant } = useMemo(() => findLanguageByVariant(dictVariant), [dictVariant]);

  const entries = useMemo(
    () => getDictionaryEntries(dictVariant, referenceLanguage),
    [dictVariant, referenceLanguage]
  );

  const posOptions = useMemo(() => {
    const s = new Set(entries.map((e) => e.partOfSpeech));
    return ['all', ...Array.from(s)];
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filterMode === 'favorites' && !favoriteWords.includes(entry.id)) return false;
      if (selectedPos !== 'all' && entry.partOfSpeech !== selectedPos) return false;
      if (!q) return true;
      return (
        entry.word.toLowerCase().includes(q) ||
        entry.translation.toLowerCase().includes(q) ||
        entry.meaning.toLowerCase().includes(q) ||
        entry.synonyms.some((s) => s.toLowerCase().includes(q)) ||
        entry.antonyms.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [entries, query, filterMode, selectedPos, favoriteWords]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-6">
      <header className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--oryon-accent-text)' }}>
          <BookText className="h-4 w-4" />
          Dicionário multilingue
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Dicionário</h1>
        <p className="text-sm max-w-2xl" style={{ color: 'var(--oryon-text-muted)' }}>
          Consulta traduções, significados, pronúncia, exemplos de utilização, sinónimos e
          antónimos. Sinónimos e antónimos são apresentados exclusivamente nesta secção.
        </p>
      </header>

      {/* Search & Controls */}
      <div className="oryon-surface rounded-2xl border p-4 space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_240px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar palavra, tradução, sinónimo ou antónimo..."
              className="oryon-surface-elevated w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2"
              style={{ ['--tw-ring-color' as string]: 'var(--oryon-accent)' }}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className="flex-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: filterMode === 'all' ? 'var(--oryon-accent)' : 'var(--oryon-surface-elevated)',
                color: filterMode === 'all' ? '#ffffff' : 'var(--oryon-text)',
              }}
            >
              Todas ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('favorites')}
              className="flex-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: filterMode === 'favorites' ? 'var(--oryon-accent)' : 'var(--oryon-surface-elevated)',
                color: filterMode === 'favorites' ? '#ffffff' : 'var(--oryon-text)',
              }}
            >
              Favoritas
            </button>
          </div>
        </div>

        {/* Language Variant Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {availableVariants.map((v) => {
            const active = v.code === dictVariant;
            return (
              <button
                key={v.code}
                type="button"
                onClick={() => setDictVariant(v.code)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  borderColor: active ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                  backgroundColor: active
                    ? 'color-mix(in srgb, var(--oryon-accent) 14%, transparent)'
                    : 'transparent',
                  color: active ? 'var(--oryon-accent)' : 'var(--oryon-text)',
                }}
              >
                <span>{v.flag}</span>
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>

        {/* Part of Speech Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {posOptions.map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => setSelectedPos(pos)}
              className="rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  selectedPos === pos
                    ? 'color-mix(in srgb, var(--oryon-accent) 18%, transparent)'
                    : 'transparent',
                color: selectedPos === pos ? 'var(--oryon-accent)' : 'var(--oryon-text-muted)',
              }}
            >
              {pos === 'all' ? 'Todas as classes' : pos}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
        {filtered.length} {filtered.length === 1 ? 'entrada encontrada' : 'entradas encontradas'} em{' '}
        {variant.label} ({variant.code})
      </div>

      {filtered.length === 0 ? (
        <div className="oryon-surface rounded-2xl border p-10 text-center">
          <p className="text-sm font-medium">Nenhuma palavra corresponde à pesquisa atual.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((entry) => {
            const isFav = favoriteWords.includes(entry.id);
            return (
              <article
                key={entry.id}
                className="oryon-surface rounded-2xl border p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <h2 className="font-display text-xl font-bold">{entry.word}</h2>
                      {entry.pronunciation && (
                        <span className="font-mono-num text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                          /{entry.pronunciation}/
                        </span>
                      )}
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--oryon-text-muted)' }}>
                      {entry.partOfSpeech} · {entry.level} · {entry.variantCode}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(entry.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    aria-label="Favoritar palavra"
                  >
                    <Star
                      className={`h-4 w-4 ${isFav ? 'fill-amber-400 text-amber-400' : 'opacity-50'}`}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <AudioSpeedButtons
                    text={entry.word}
                    lang={variant.speechLang}
                    onSpeak={onSpeak}
                    size="sm"
                    speakingText={speakingText}
                    activeSpeed={activeSpeed}
                  />
                </div>

                <div className="text-sm">
                  <span style={{ color: 'var(--oryon-text-muted)' }}>Tradução: </span>
                  <span className="font-semibold">{entry.translation}</span>
                </div>

                <p className="text-xs leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                  {entry.meaning}
                </p>

                {entry.example && (
                  <div
                    className="oryon-surface-elevated rounded-xl border p-3 text-xs space-y-1"
                  >
                    <div className="font-medium">&ldquo;{entry.example}&rdquo;</div>
                    {entry.exampleTranslation !== entry.example && (
                      <div style={{ color: 'var(--oryon-text-muted)' }}>
                        {entry.exampleTranslation}
                      </div>
                    )}
                  </div>
                )}

                {/* Synonyms & Antonyms — strictly Dictionary-only */}
                {(entry.synonyms.length > 0 || entry.antonyms.length > 0) && (
                  <div
                    className="pt-2 border-t text-xs space-y-1"
                    style={{ borderColor: 'var(--oryon-border)' }}
                  >
                    {entry.synonyms.length > 0 && (
                      <div>
                        <span className="font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
                          Sinónimos:{' '}
                        </span>
                        <span>{entry.synonyms.join(', ')}</span>
                      </div>
                    )}
                    {entry.antonyms.length > 0 && (
                      <div>
                        <span className="font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
                          Antónimos:{' '}
                        </span>
                        <span>{entry.antonyms.join(', ')}</span>
                      </div>
                    )}
                  </div>
                )}

                {entry.variantNote && (
                  <p className="text-[11px]" style={{ color: 'var(--oryon-accent-text)' }}>
                    Nota regional: {entry.variantNote}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
