import React, { useEffect, useState } from 'react';
import { Volume2, Languages, ArrowLeftRight } from 'lucide-react';

interface DialoguePair {
  sourceLang: string;
  sourceText: string;
  sourcePron?: string;
  targetLang: string;
  targetText: string;
  wordSource: string;
  wordTarget: string;
  wordPron?: string;
}

const DIALOGUE_PAIRS: DialoguePair[] = [
  {
    sourceLang: 'Francês',
    sourceText: 'Bonjour, je suis très heureux de te rencontrer.',
    targetLang: 'Português',
    targetText: 'Olá, estou muito feliz por te conhecer.',
    wordSource: 'école',
    wordTarget: 'escola',
    wordPron: 'e-KOL',
  },
  {
    sourceLang: 'Japonês',
    sourceText: 'お元気ですか？',
    sourcePron: 'O-genki desu ka?',
    targetLang: 'Português',
    targetText: 'Como estás?',
    wordSource: 'ありがとう',
    wordTarget: 'obrigado',
    wordPron: 'arigatō',
  },
  {
    sourceLang: 'Inglês',
    sourceText: 'I would like to learn a new language.',
    targetLang: 'Português',
    targetText: 'Gostaria de aprender um novo idioma.',
    wordSource: 'language',
    wordTarget: 'idioma',
    wordPron: 'LÆNG-gwidj',
  },
  {
    sourceLang: 'Espanhol',
    sourceText: '¿Dónde está la estación, por favor?',
    targetLang: 'Francês',
    targetText: "Où est la gare, s'il vous plaît ?",
    wordSource: 'canción',
    wordTarget: 'chanson',
    wordPron: 'kan-SYON',
  },
];

const FLOATING_GLYPHS: {
  glyph: string;
  top: string;
  left: string;
  size: string;
  anim: 'oryon-float-a' | 'oryon-float-b' | 'oryon-float-c';
  delay: string;
  accent?: boolean;
}[] = [
  { glyph: 'é', top: '6%', left: '10%', size: 'text-2xl', anim: 'oryon-float-a', delay: '0s', accent: true },
  { glyph: 'あ', top: '12%', left: '84%', size: 'text-3xl', anim: 'oryon-float-b', delay: '0.6s' },
  { glyph: 'ñ', top: '76%', left: '6%', size: 'text-2xl', anim: 'oryon-float-c', delay: '1.1s' },
  { glyph: '한', top: '82%', left: '86%', size: 'text-2xl', anim: 'oryon-float-a', delay: '0.4s', accent: true },
  { glyph: 'ç', top: '44%', left: '2%', size: 'text-xl', anim: 'oryon-float-b', delay: '1.4s' },
  { glyph: 'Ω', top: '36%', left: '92%', size: 'text-xl', anim: 'oryon-float-c', delay: '0.8s' },
  { glyph: 'ع', top: '88%', left: '44%', size: 'text-2xl', anim: 'oryon-float-a', delay: '1.8s' },
  { glyph: 'Я', top: '4%', left: '54%', size: 'text-lg', anim: 'oryon-float-b', delay: '0.2s' },
  { glyph: 'ü', top: '60%', left: '94%', size: 'text-lg', anim: 'oryon-float-a', delay: '2s' },
];

export const HeroMotionVisual: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.classList.contains('reduced-motion'));
    if (prefersReduced) return;

    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % DIALOGUE_PAIRS.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, []);

  const pair = DIALOGUE_PAIRS[activeIdx];

  return (
    <div
      className="relative flex items-center justify-center min-h-[400px] sm:min-h-[470px] w-full select-none"
      aria-label="Animação ilustrativa de aprendizagem e tradução contextual no ORYON"
    >
      {/* Ambient soft radial aura */}
      <div
        className="oryon-ambient-orb pointer-events-none absolute inset-6 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 42% 38%, var(--oryon-orb-primary), var(--oryon-orb-secondary) 48%, transparent 74%)',
        }}
        aria-hidden="true"
      />

      {/* Orbital rings SVG */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 500 500"
        fill="none"
        aria-hidden="true"
      >
        <g className="oryon-orbit-cw" style={{ transformOrigin: '250px 250px' }}>
          <circle
            cx="250"
            cy="250"
            r="195"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
          <circle cx="250" cy="55" r="4.5" fill="var(--oryon-accent)" fillOpacity="0.85" />
          <circle cx="445" cy="250" r="3.5" fill="var(--oryon-accent-secondary)" fillOpacity="0.7" />
        </g>

        <g className="oryon-orbit-ccw" style={{ transformOrigin: '250px 250px' }}>
          <circle
            cx="250"
            cy="250"
            r="142"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeWidth="1"
          />
          <circle cx="108" cy="250" r="3.5" fill="var(--oryon-accent)" fillOpacity="0.6" />
        </g>

        {/* Animated translation arc */}
        <path
          d="M 110 205 C 185 110, 315 110, 390 205"
          stroke="url(#oryonArcGrad)"
          strokeWidth="2"
          strokeLinecap="round"
          className="oryon-arc-dash"
        />
        <defs>
          <linearGradient
            id="oryonArcGrad"
            x1="110"
            y1="205"
            x2="390"
            y2="205"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="var(--oryon-accent)" stopOpacity="0.9" />
            <stop offset="50%" stopColor="var(--oryon-accent-secondary)" stopOpacity="1" />
            <stop offset="100%" stopColor="var(--oryon-accent)" stopOpacity="0.25" />
          </linearGradient>
        </defs>
      </svg>

      {/* Floating multilingual glyphs */}
      {FLOATING_GLYPHS.map((item) => (
        <span
          key={item.glyph}
          aria-hidden="true"
          className={`pointer-events-none absolute font-display font-bold ${item.size} ${item.anim}`}
          style={{
            top: item.top,
            left: item.left,
            animationDelay: item.delay,
            color: item.accent ? 'var(--oryon-accent)' : 'var(--oryon-text-muted)',
            opacity: item.accent ? 0.65 : 0.34,
          }}
        >
          {item.glyph}
        </span>
      ))}

      {/* Main stacked animated dialogue composition (flag-free) */}
      <div className="relative z-10 w-full max-w-[390px] space-y-3.5 px-2">
        {/* Source Dialogue Bubble */}
        <div
          key={`src-${activeIdx}`}
          className="oryon-surface oryon-dialogue-enter rounded-2xl border p-4 shadow-lg"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--oryon-surface) 92%, transparent)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="flex items-center justify-between gap-2 text-xs mb-2">
            <span
              className="inline-flex items-center gap-2 font-semibold"
              style={{ color: 'var(--oryon-text-muted)' }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--oryon-accent)' }}
                aria-hidden="true"
              />
              <span>{pair.sourceLang}</span>
            </span>
            <span
              className="inline-flex items-center gap-1 text-[11px]"
              style={{ color: 'var(--oryon-accent-text)' }}
            >
              <Volume2 className="h-3.5 w-3.5" />
              Normal · 0,7x
            </span>
          </div>
          <p className="font-display text-lg font-semibold leading-snug tracking-tight">
            {pair.sourceText}
          </p>
          {pair.sourcePron && (
            <p className="mt-1 font-mono-num text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
              /{pair.sourcePron}/
            </p>
          )}
        </div>

        {/* Translation connector */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setActiveIdx((prev) => (prev + 1) % DIALOGUE_PAIRS.length)}
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--oryon-accent) 14%, var(--oryon-surface))',
              borderColor: 'color-mix(in srgb, var(--oryon-accent) 40%, transparent)',
              color: 'var(--oryon-accent-text)',
            }}
            title="Ver próximo exemplo"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Tradução contextual</span>
          </button>
        </div>

        {/* Target Dialogue Bubble */}
        <div
          key={`dst-${activeIdx}`}
          className="oryon-surface oryon-dialogue-enter rounded-2xl border p-4 shadow-lg ml-4 sm:ml-7"
          style={{
            animationDelay: '100ms',
            backgroundColor: 'color-mix(in srgb, var(--oryon-surface-elevated) 92%, transparent)',
            backdropFilter: 'blur(12px)',
            borderColor: 'color-mix(in srgb, var(--oryon-accent) 30%, var(--oryon-border))',
          }}
        >
          <div
            className="flex items-center gap-2 text-xs font-semibold mb-2"
            style={{ color: 'var(--oryon-text-muted)' }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: 'var(--oryon-accent-secondary)' }}
              aria-hidden="true"
            />
            <span>{pair.targetLang}</span>
          </div>
          <p className="font-display text-base sm:text-lg font-semibold leading-snug tracking-tight">
            {pair.targetText}
          </p>
        </div>

        {/* Floating mini word-tap preview */}
        <div
          key={`word-${activeIdx}`}
          className="oryon-surface oryon-float-a oryon-dialogue-enter flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 shadow-md mr-6 sm:mr-10"
          style={{
            animationDelay: '180ms',
            backgroundColor: 'color-mix(in srgb, var(--oryon-surface) 94%, transparent)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)',
                color: 'var(--oryon-accent-text)',
              }}
            >
              <Languages className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold truncate">
                <span>{pair.wordSource}</span>
                <span aria-hidden="true" style={{ color: 'var(--oryon-text-muted)' }}>
                  →
                </span>
                <span style={{ color: 'var(--oryon-accent-text)' }}>{pair.wordTarget}</span>
              </div>
              {pair.wordPron && (
                <p className="font-mono-num text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                  /{pair.wordPron}/
                </p>
              )}
            </div>
          </div>
          <span
            className="text-[11px] font-medium shrink-0"
            style={{ color: 'var(--oryon-text-muted)' }}
          >
            {activeIdx + 1}/{DIALOGUE_PAIRS.length}
          </span>
        </div>

        {/* Subtle interactive selector dots */}
        <div
          className="flex items-center justify-center gap-2 pt-1"
          role="tablist"
          aria-label="Exemplos de frases"
        >
          {DIALOGUE_PAIRS.map((d, i) => (
            <button
              key={d.sourceLang}
              type="button"
              role="tab"
              aria-selected={i === activeIdx}
              aria-label={`Ver exemplo ${i + 1}`}
              onClick={() => setActiveIdx(i)}
              className="h-2 rounded-full transition-all duration-200 cursor-pointer"
              style={{
                width: i === activeIdx ? '24px' : '8px',
                backgroundColor:
                  i === activeIdx ? 'var(--oryon-accent)' : 'var(--oryon-border)',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
