import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Languages, Loader2, X } from 'lucide-react';
import type { ReferenceLanguageCode } from '../types/oryon';
import type { AudioSpeedMode } from '../hooks/useSpeech';
import {
  fetchContextualWordTranslation,
  isFullPhraseOrSentence,
  lookupInstantWordTranslation,
  normalizeLookupKey,
  tokenizeForWordTap,
  type TranslationMode,
} from '../lib/wordTranslate';
import { AudioSpeedButtons } from './AudioSpeedButtons';

interface ActiveWordSelection {
  id: string;
  word: string;
  context: string;
  mode: TranslationMode;
  sourceLanguageName: string;
  sourceVariant: string;
  destLanguageName: string;
  destVariant: string;
  speechLang: string;
  translation: string | null;
  pronunciation?: string;
  loading: boolean;
  unavailable: boolean;
  anchorRect: DOMRect;
  onSpeak: (text: string, lang: string, rateOverride?: number) => void;
}

interface WordTapContextValue {
  active: ActiveWordSelection | null;
  lessonContext: string;
  openTranslation: (params: {
    id: string;
    word: string;
    context: string;
    mode?: TranslationMode;
    glossary?: Record<string, { translation: string; pronunciation?: string }>;
    sourceLanguageName: string;
    sourceVariant: string;
    destLanguageName: string;
    destVariant: string;
    speechLang: string;
    isReferenceDirection?: boolean;
    referenceLanguage?: ReferenceLanguageCode;
    anchorEl?: HTMLElement | null;
    anchorRect?: DOMRect;
    onSpeak: (text: string, lang: string, rateOverride?: number) => void;
    explicitTranslation?: string;
    explicitPronunciation?: string;
  }) => void;
  closeTranslation: () => void;
}

const WordTapContext = createContext<WordTapContextValue | null>(null);

interface WordTapProviderProps {
  children: React.ReactNode;
  lessonContext?: string;
  speakingText?: string | null;
  activeSpeed?: AudioSpeedMode | null;
}

const WORD_CARD_WIDTH = 272;
const SENTENCE_CARD_WIDTH = 324;
const VIEWPORT_PADDING = 12;

export const WordTapProvider: React.FC<WordTapProviderProps> = ({
  children,
  lessonContext = '',
  speakingText = null,
  activeSpeed = null,
}) => {
  const [active, setActive] = useState<ActiveWordSelection | null>(null);
  const requestSeqRef = useRef(0);
  const popoverRef = useRef<HTMLDivElement>(null);
  const anchorElRef = useRef<HTMLElement | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    placement: 'bottom' | 'top';
    arrowLeft: number;
  } | null>(null);

  const closeTranslation = useCallback(() => {
    requestSeqRef.current += 1;
    anchorElRef.current = null;
    setActive(null);
    setCoords(null);
  }, []);

  const recomputePosition = useCallback((rect: DOMRect, mode: TranslationMode) => {
    if (typeof window === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const desiredWidth = mode === 'sentence' ? SENTENCE_CARD_WIDTH : WORD_CARD_WIDTH;
    const width = Math.min(desiredWidth, vw - VIEWPORT_PADDING * 2);
    const estimatedHeight = popoverRef.current?.offsetHeight || (mode === 'sentence' ? 196 : 168);

    const anchorCenterX = rect.left + rect.width / 2;
    let left = anchorCenterX - width / 2;
    left = Math.max(VIEWPORT_PADDING, Math.min(vw - width - VIEWPORT_PADDING, left));

    const bottomSafe = vh - 100;
    const spaceBelow = bottomSafe - rect.bottom;
    const spaceAbove = rect.top - 64;

    let placement: 'bottom' | 'top' = 'bottom';
    let top = rect.bottom + 10;

    if (spaceBelow < estimatedHeight + 12 && spaceAbove > spaceBelow) {
      placement = 'top';
      top = Math.max(VIEWPORT_PADDING, rect.top - estimatedHeight - 10);
    } else if (top + estimatedHeight > vh - VIEWPORT_PADDING) {
      top = Math.max(VIEWPORT_PADDING, vh - estimatedHeight - VIEWPORT_PADDING);
    }

    const arrowLeft = Math.max(18, Math.min(width - 18, anchorCenterX - left));

    setCoords({ top, left, width, placement, arrowLeft });
  }, []);

  useLayoutEffect(() => {
    if (!active) return;
    recomputePosition(active.anchorRect, active.mode);
  }, [active, recomputePosition]);

  useEffect(() => {
    if (!active) return;
    const id = window.requestAnimationFrame(() => {
      const rect = anchorElRef.current?.getBoundingClientRect() || active.anchorRect;
      recomputePosition(rect, active.mode);
    });
    return () => window.cancelAnimationFrame(id);
  }, [active?.translation, active?.loading, active?.unavailable, active?.pronunciation, active?.mode, recomputePosition]);

  useEffect(() => {
    if (!active) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchorElRef.current?.contains(target)) return;
      closeTranslation();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTranslation();
    };

    const handleViewportChange = () => {
      if (anchorElRef.current && document.body.contains(anchorElRef.current)) {
        const rect = anchorElRef.current.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          closeTranslation();
          return;
        }
        recomputePosition(rect, active.mode);
      } else {
        closeTranslation();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [active, closeTranslation, recomputePosition]);

  const openTranslation = useCallback<WordTapContextValue['openTranslation']>(
    (params) => {
      const {
        id,
        word,
        context,
        glossary,
        sourceLanguageName,
        sourceVariant,
        destLanguageName,
        destVariant,
        speechLang,
        isReferenceDirection = false,
        referenceLanguage,
        anchorEl = null,
        anchorRect,
        onSpeak,
        explicitTranslation,
        explicitPronunciation,
      } = params;

      const mode: TranslationMode =
        params.mode || (isFullPhraseOrSentence(word) ? 'sentence' : 'word');

      if (active?.id === id) {
        closeTranslation();
        return;
      }

      const seq = requestSeqRef.current + 1;
      requestSeqRef.current = seq;
      anchorElRef.current = anchorEl;
      const rect = anchorRect || anchorEl?.getBoundingClientRect();
      if (!rect) return;

      if (explicitTranslation) {
        setActive({
          id,
          word: word.trim(),
          context,
          mode,
          sourceLanguageName,
          sourceVariant,
          destLanguageName,
          destVariant,
          speechLang,
          translation: explicitTranslation,
          pronunciation: explicitPronunciation,
          loading: false,
          unavailable: false,
          anchorRect: rect,
          onSpeak,
        });
        return;
      }

      const instant = lookupInstantWordTranslation({
        word,
        context,
        lessonContext,
        mode,
        glossary,
        sourceVariant,
        targetVariant: destVariant,
        isReferenceDirection,
        referenceLanguage,
      });

      if (instant && instant.available && instant.translation) {
        setActive({
          id,
          word: instant.word,
          context,
          mode: instant.mode,
          sourceLanguageName,
          sourceVariant,
          destLanguageName,
          destVariant,
          speechLang,
          translation: instant.translation,
          pronunciation: instant.pronunciation,
          loading: false,
          unavailable: false,
          anchorRect: rect,
          onSpeak,
        });
        return;
      }

      setActive({
        id,
        word: word.trim(),
        context,
        mode,
        sourceLanguageName,
        sourceVariant,
        destLanguageName,
        destVariant,
        speechLang,
        translation: null,
        pronunciation: undefined,
        loading: true,
        unavailable: false,
        anchorRect: rect,
        onSpeak,
      });

      fetchContextualWordTranslation({
        word,
        context,
        lessonContext,
        mode,
        sourceLanguage: sourceLanguageName,
        sourceVariant,
        targetLanguage: destLanguageName,
        targetVariant: destVariant,
      }).then((result) => {
        if (requestSeqRef.current !== seq) return;
        setActive((prev) => {
          if (!prev || prev.id !== id) return prev;
          if (result.available && result.translation) {
            return {
              ...prev,
              word: result.word,
              mode: result.mode,
              translation: result.translation,
              pronunciation: result.pronunciation,
              loading: false,
              unavailable: false,
            };
          }
          return {
            ...prev,
            loading: false,
            unavailable: true,
          };
        });
      });
    },
    [active?.id, closeTranslation, lessonContext]
  );

  const contextValue = useMemo<WordTapContextValue>(
    () => ({ active, lessonContext, openTranslation, closeTranslation }),
    [active, lessonContext, openTranslation, closeTranslation]
  );

  const popoverNode =
    active && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={
              active.mode === 'sentence'
                ? `Tradução da frase: ${active.word}`
                : `Tradução de ${active.word}`
            }
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className="oryon-surface fixed z-[80] rounded-2xl border p-3.5 text-left shadow-2xl"
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              borderColor: 'color-mix(in srgb, var(--oryon-accent) 45%, var(--oryon-border))',
              boxShadow: '0 18px 42px -12px rgba(0, 0, 0, 0.45)',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-2.5 w-2.5 rotate-45 border"
              style={{
                left: `${coords.arrowLeft - 5}px`,
                backgroundColor: 'var(--oryon-surface)',
                borderColor: 'color-mix(in srgb, var(--oryon-accent) 45%, var(--oryon-border))',
                ...(coords.placement === 'bottom'
                  ? { top: '-6px', borderRight: 'none', borderBottom: 'none' }
                  : { bottom: '-6px', borderLeft: 'none', borderTop: 'none' }),
              }}
            />

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div
                  className="text-[10px] font-semibold uppercase tracking-wide mb-0.5"
                  style={{ color: 'var(--oryon-accent-text)' }}
                >
                  {active.mode === 'sentence' ? 'Frase completa' : 'Palavra'}
                </div>
                <div
                  className={`font-display font-bold break-words leading-snug ${
                    active.mode === 'sentence' ? 'text-[13px]' : 'text-sm'
                  }`}
                >
                  {active.word}
                </div>
                {active.pronunciation && (
                  <div
                    className="font-mono-num text-[11px] mt-0.5 break-words"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    /{active.pronunciation}/
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={closeTranslation}
                className="rounded-lg p-1 -mr-1 -mt-1 opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
                aria-label="Fechar tradução"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              className="mt-2 pt-2 border-t text-xs space-y-1.5"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              <div>
                <div className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                  Tradução ({active.destLanguageName}):
                </div>
                {active.loading ? (
                  <div
                    className="mt-0.5 inline-flex items-center gap-1.5 font-medium"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {active.mode === 'sentence' ? 'A traduzir frase...' : 'A traduzir...'}
                  </div>
                ) : active.unavailable || !active.translation ? (
                  <div className="mt-0.5 font-medium" style={{ color: 'var(--oryon-text-muted)' }}>
                    Indisponível neste momento
                  </div>
                ) : (
                  <div
                    className={`mt-0.5 font-semibold leading-snug ${
                      active.mode === 'sentence' ? 'text-[13px]' : 'text-xs'
                    }`}
                    style={{ color: 'var(--oryon-text)' }}
                  >
                    {active.translation}
                  </div>
                )}
              </div>

              <div className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                Idioma: <span className="font-medium">{active.sourceLanguageName}</span>
              </div>
            </div>

            {active.speechLang && (
              <div className="mt-2.5 flex justify-center">
                <AudioSpeedButtons
                  text={active.word}
                  lang={active.speechLang}
                  onSpeak={active.onSpeak}
                  size="sm"
                  speakingText={speakingText}
                  activeSpeed={activeSpeed}
                  className="w-full justify-center"
                />
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <WordTapContext.Provider value={contextValue}>
      {children}
      {popoverNode}
    </WordTapContext.Provider>
  );
};

interface WordTapTextProps {
  text: string;
  glossary?: Record<string, { translation: string; pronunciation?: string }>;
  targetLanguageName: string;
  sourceVariant: string;
  destLanguageName: string;
  destVariant: string;
  speechLang: string;
  isReferenceDirection?: boolean;
  referenceLanguage?: ReferenceLanguageCode;
  showSentenceButton?: boolean;
  onSpeak: (word: string, lang: string, rateOverride?: number) => void;
  speakingText?: string | null;
  activeSpeed?: AudioSpeedMode | null;
  className?: string;
  align?: 'center' | 'left';
  idPrefix?: string;
}

export const WordTapText: React.FC<WordTapTextProps> = ({
  text,
  glossary,
  targetLanguageName,
  sourceVariant,
  destLanguageName,
  destVariant,
  speechLang,
  isReferenceDirection = false,
  referenceLanguage,
  showSentenceButton = true,
  onSpeak,
  speakingText = null,
  activeSpeed = null,
  className = '',
  align = 'center',
  idPrefix = 'wt',
}) => {
  const ctx = useContext(WordTapContext);
  const tokens = useMemo(() => tokenizeForWordTap(text, speechLang), [text, speechLang]);
  const isSentence = useMemo(() => isFullPhraseOrSentence(text), [text]);
  const sentenceBtnId = `${idPrefix}__sentence`;
  const isSentenceOpen = ctx?.active?.id === sentenceBtnId;
  const ignoreClickAfterSelectRef = useRef(false);

  // If the user highlights/selects a multi-word phrase or full sentence, translate it as ONE unit!
  const handleSelectionEnd = () => {
    if (!ctx || typeof window === 'undefined') return;
    const sel = window.getSelection();
    const selectedText = sel?.toString().trim() || '';
    if (!selectedText || !isFullPhraseOrSentence(selectedText)) return;
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    ignoreClickAfterSelectRef.current = true;
    window.setTimeout(() => {
      ignoreClickAfterSelectRef.current = false;
    }, 150);

    ctx.openTranslation({
      id: `${idPrefix}__sel_${selectedText.slice(0, 24)}`,
      word: selectedText,
      context: text,
      mode: 'sentence',
      glossary,
      sourceLanguageName: targetLanguageName,
      sourceVariant,
      destLanguageName,
      destVariant,
      speechLang,
      isReferenceDirection,
      referenceLanguage,
      anchorRect: rect,
      onSpeak,
    });
  };

  const inner = (
    <span
      onMouseUp={handleSelectionEnd}
      className={`inline-flex flex-wrap items-center gap-y-0.5 ${
        align === 'center' ? 'justify-center' : 'justify-start'
      } ${className}`}
    >
      <span
        className={`inline-flex flex-wrap items-baseline gap-y-0.5 ${
          align === 'center' ? 'justify-center' : 'justify-start'
        }`}
      >
        {tokens.map((tok, idx) => {
          if (!tok.isWord) {
            return <span key={idx}>{tok.text}</span>;
          }
          const tokenId = `${idPrefix}_${idx}_${normalizeLookupKey(tok.cleaned)}`;
          const isOpen = ctx?.active?.id === tokenId;
          const hasInstantHit = Boolean(
            !isReferenceDirection && glossary && glossary[normalizeLookupKey(tok.cleaned)]
          );
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                if (ignoreClickAfterSelectRef.current) return;
                e.stopPropagation();
                ctx?.openTranslation({
                  id: tokenId,
                  word: tok.cleaned,
                  context: text,
                  mode: 'word',
                  glossary,
                  sourceLanguageName: targetLanguageName,
                  sourceVariant,
                  destLanguageName,
                  destVariant,
                  speechLang,
                  isReferenceDirection,
                  referenceLanguage,
                  anchorEl: e.currentTarget,
                  onSpeak,
                });
              }}
              className={`cursor-pointer rounded-sm px-0.5 transition-colors focus-visible:outline-none ${
                hasInstantHit
                  ? 'border-b border-dashed hover:opacity-90'
                  : 'border-b border-transparent hover:border-dashed hover:border-current/40'
              }`}
              style={{
                borderColor: isOpen
                  ? 'var(--oryon-accent)'
                  : hasInstantHit
                  ? 'var(--oryon-accent)'
                  : undefined,
                backgroundColor: isOpen
                  ? 'color-mix(in srgb, var(--oryon-accent) 18%, transparent)'
                  : 'transparent',
              }}
              title="Clica para traduzir esta palavra"
            >
              {tok.text}
            </button>
          );
        })}
      </span>

      {showSentenceButton && isSentence && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            ctx?.openTranslation({
              id: sentenceBtnId,
              word: text.trim(),
              context: text.trim(),
              mode: 'sentence',
              glossary,
              sourceLanguageName: targetLanguageName,
              sourceVariant,
              destLanguageName,
              destVariant,
              speechLang,
              isReferenceDirection,
              referenceLanguage,
              anchorEl: e.currentTarget,
              onSpeak,
            });
          }}
          title="Traduzir frase completa"
          aria-label="Traduzir frase completa"
          className="ml-2 inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 align-middle text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
          style={{
            borderColor: isSentenceOpen ? 'var(--oryon-accent)' : 'var(--oryon-border)',
            backgroundColor: isSentenceOpen
              ? 'color-mix(in srgb, var(--oryon-accent) 18%, transparent)'
              : 'color-mix(in srgb, var(--oryon-surface) 80%, transparent)',
            color: isSentenceOpen ? 'var(--oryon-accent)' : 'var(--oryon-text-muted)',
          }}
        >
          <Languages className="h-3 w-3" />
          Frase
        </button>
      )}
    </span>
  );

  if (!ctx) {
    return (
      <WordTapProvider speakingText={speakingText} activeSpeed={activeSpeed}>
        <WordTapText
          text={text}
          glossary={glossary}
          targetLanguageName={targetLanguageName}
          sourceVariant={sourceVariant}
          destLanguageName={destLanguageName}
          destVariant={destVariant}
          speechLang={speechLang}
          isReferenceDirection={isReferenceDirection}
          referenceLanguage={referenceLanguage}
          showSentenceButton={showSentenceButton}
          onSpeak={onSpeak}
          className={className}
          align={align}
          idPrefix={idPrefix}
        />
      </WordTapProvider>
    );
  }

  return inner;
};

interface TranslateInlineButtonProps {
  id: string;
  text: string;
  context?: string;
  mode?: TranslationMode;
  glossary?: Record<string, { translation: string; pronunciation?: string }>;
  sourceLanguageName: string;
  sourceVariant: string;
  destLanguageName: string;
  destVariant: string;
  speechLang: string;
  isReferenceDirection?: boolean;
  referenceLanguage?: ReferenceLanguageCode;
  onSpeak: (text: string, lang: string, rateOverride?: number) => void;
  explicitTranslation?: string;
  explicitPronunciation?: string;
  className?: string;
}

/**
 * Discreet inline translation icon button meant for interactive answer buttons
 * (multiple choice options, match-pairs tiles).
 * Automatically chooses unified 'sentence' translation for multi-word options/phrases
 * and contextual 'word' translation for single words.
 */
export const TranslateInlineButton: React.FC<TranslateInlineButtonProps> = ({
  id,
  text,
  context,
  mode,
  glossary,
  sourceLanguageName,
  sourceVariant,
  destLanguageName,
  destVariant,
  speechLang,
  isReferenceDirection = false,
  referenceLanguage,
  onSpeak,
  explicitTranslation,
  explicitPronunciation,
  className = '',
}) => {
  const ctx = useContext(WordTapContext);
  if (!ctx || !text.trim()) return null;

  const resolvedMode: TranslationMode =
    mode || (isFullPhraseOrSentence(text) ? 'sentence' : 'word');
  const isOpen = ctx.active?.id === id;

  const trigger = (el: HTMLElement) => {
    ctx.openTranslation({
      id,
      word: text.trim(),
      context: resolvedMode === 'sentence' ? text.trim() : context || text.trim(),
      mode: resolvedMode,
      glossary,
      sourceLanguageName,
      sourceVariant,
      destLanguageName,
      destVariant,
      speechLang,
      isReferenceDirection,
      referenceLanguage,
      anchorEl: el,
      onSpeak,
      explicitTranslation,
      explicitPronunciation,
    });
  };

  return (
    <span
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        trigger(e.currentTarget);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.stopPropagation();
          e.preventDefault();
          trigger(e.currentTarget);
        }
      }}
      aria-label={
        resolvedMode === 'sentence'
          ? `Traduzir frase: ${text}`
          : `Ver tradução de ${text}`
      }
      title={resolvedMode === 'sentence' ? 'Traduzir frase completa' : `Traduzir "${text}"`}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer ${
        isOpen ? 'opacity-100' : 'opacity-55 hover:opacity-100'
      } ${className}`}
      style={{
        borderColor: isOpen ? 'var(--oryon-accent)' : 'var(--oryon-border)',
        backgroundColor: isOpen
          ? 'color-mix(in srgb, var(--oryon-accent) 18%, transparent)'
          : 'color-mix(in srgb, var(--oryon-surface) 80%, transparent)',
        color: isOpen ? 'var(--oryon-accent)' : 'var(--oryon-text-muted)',
      }}
    >
      <Languages className="h-3.5 w-3.5" />
    </span>
  );
};
