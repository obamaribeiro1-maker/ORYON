import React, { useMemo, useState } from 'react';
import { ChevronDown, Search, Check, X, Globe } from 'lucide-react';
import { LANGUAGES, REFERENCE_LANGUAGES, findLanguageByVariant, getVariantRegion } from '../data/languages';
import { auditCourseContent } from '../data/curriculum/builder';
import type { LanguageRegion, ReferenceLanguageCode } from '../types/oryon';

interface LanguageSelectorProps {
  targetVariant: string;
  referenceLanguage: ReferenceLanguageCode;
  onSelectTarget: (variantCode: string) => void;
  onSelectReference: (refCode: ReferenceLanguageCode) => void;
  compact?: boolean;
}

const REGIONS: LanguageRegion[] = ['Europa', 'América', 'Ásia e Médio Oriente', 'África'];

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  targetVariant,
  referenceLanguage,
  onSelectTarget,
  onSelectReference,
  compact = false,
}) => {
  const [openModal, setOpenModal] = useState<'target' | 'reference' | null>(null);
  const [query, setQuery] = useState('');
  const [activeRegion, setActiveRegion] = useState<'Todos' | LanguageRegion>('Todos');

  const currentTarget = useMemo(() => findLanguageByVariant(targetVariant), [targetVariant]);
  const currentRef = useMemo(
    () => REFERENCE_LANGUAGES.find((r) => r.code === referenceLanguage) || REFERENCE_LANGUAGES[0],
    [referenceLanguage]
  );

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LANGUAGES.map((lang) => {
      const matchingVariants = lang.variants.filter((v) => {
        const effectiveRegion = getVariantRegion(lang, v);
        if (activeRegion !== 'Todos' && effectiveRegion !== activeRegion) return false;
        if (!q) return true;
        return (
          lang.name.toLowerCase().includes(q) ||
          lang.nativeName.toLowerCase().includes(q) ||
          lang.baseCode.toLowerCase().includes(q) ||
          effectiveRegion.toLowerCase().includes(q) ||
          v.label.toLowerCase().includes(q) ||
          v.code.toLowerCase().includes(q)
        );
      });
      return { lang, variants: matchingVariants };
    }).filter((entry) => entry.variants.length > 0);
  }, [query, activeRegion]);

  const openPicker = (mode: 'target' | 'reference') => {
    setQuery('');
    setActiveRegion('Todos');
    setOpenModal(mode);
  };

  return (
    <>
      <div className={`flex flex-wrap items-center gap-2 ${compact ? '' : 'w-full'}`}>
        <button
          type="button"
          onClick={() => openPicker('target')}
          className="oryon-surface oryon-accent-ring flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Escolher idioma de aprendizagem"
        >
          <span className="text-lg leading-none">{currentTarget.variant.flag}</span>
          <span className="font-semibold">{currentTarget.variant.label}</span>
          <span
            className="font-mono-num text-xs uppercase"
            style={{ color: 'var(--oryon-text-muted)' }}
          >
            {currentTarget.variant.code}
          </span>
          <ChevronDown className="h-4 w-4 opacity-70" />
        </button>

        <button
          type="button"
          onClick={() => openPicker('reference')}
          className="oryon-surface oryon-accent-ring flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Escolher idioma de referência"
        >
          <Globe className="h-3.5 w-3.5 opacity-70" />
          <span style={{ color: 'var(--oryon-text-muted)' }}>Base:</span>
          <span>{currentRef.flag}</span>
          <span className="font-semibold">{currentRef.shortLabel}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>
      </div>

      {openModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setOpenModal(null)}
        >
          <div
            className="oryon-surface flex max-h-[85dvh] w-full max-w-2xl flex-col rounded-2xl border shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--oryon-border)' }}>
              <div>
                <h2 className="font-display text-lg font-bold">
                  {openModal === 'target' ? 'Idioma de aprendizagem' : 'Idioma de referência'}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--oryon-text-muted)' }}>
                  {openModal === 'target'
                    ? 'Escolhe o idioma e a variante regional que pretendes estudar.'
                    : 'Idioma usado para explicações, traduções e interface pedagógica.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenModal(null)}
                className="oryon-accent-ring flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {openModal === 'target' ? (
              <>
                <div className="border-b px-5 py-3 space-y-3" style={{ borderColor: 'var(--oryon-border)' }}>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Pesquisar idioma, variante ou código (ex.: fr-CA, japonês, pt-BR)..."
                      className="oryon-surface-elevated w-full rounded-xl border py-2.5 pl-9 pr-4 text-sm outline-none focus:ring-2"
                      style={{ ['--tw-ring-color' as string]: 'var(--oryon-accent)' }}
                      autoFocus
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {(['Todos', ...REGIONS] as const).map((region) => (
                      <button
                        key={region}
                        type="button"
                        onClick={() => setActiveRegion(region)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          activeRegion === region
                            ? 'text-white'
                            : 'hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                        style={
                          activeRegion === region
                            ? { backgroundColor: 'var(--oryon-accent)' }
                            : { color: 'var(--oryon-text-muted)' }
                        }
                      >
                        {region}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                  {filteredLanguages.length === 0 ? (
                    <p className="py-10 text-center text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
                      Nenhum idioma encontrado para &ldquo;{query}&rdquo;.
                    </p>
                  ) : (
                    filteredLanguages.map(({ lang, variants }) => {
                      const sampleAudit = auditCourseContent(variants[0].code, referenceLanguage);
                      return (
                        <div key={lang.baseCode} className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-lg">{variants[0].flag}</span>
                              <span className="font-semibold text-sm">{lang.name}</span>
                              <span className="text-xs truncate" style={{ color: 'var(--oryon-text-muted)' }}>
                                {lang.nativeName}
                              </span>
                            </div>
                            <span className="text-xs shrink-0" style={{ color: 'var(--oryon-text-muted)' }}>
                              {sampleAudit.contentStatus === 'em_preparacao'
                                ? 'Em preparação'
                                : `${sampleAudit.availableLevels.join(', ')} · ${sampleAudit.lessonsCount} lições`}
                            </span>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {variants.map((variant) => {
                              const isSelected = variant.code === targetVariant;
                              const vAudit = auditCourseContent(variant.code, referenceLanguage);
                              const vRegion = getVariantRegion(lang, variant);
                              return (
                                <button
                                  key={variant.code}
                                  type="button"
                                  onClick={() => {
                                    onSelectTarget(variant.code);
                                    setOpenModal(null);
                                  }}
                                  className="oryon-accent-ring flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all hover:translate-y-[-1px] cursor-pointer"
                                  style={{
                                    borderColor: isSelected ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                                    backgroundColor: isSelected
                                      ? 'color-mix(in srgb, var(--oryon-accent) 12%, transparent)'
                                      : 'transparent',
                                  }}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span>{variant.flag}</span>
                                      <span className="text-sm font-medium truncate">{variant.label}</span>
                                    </div>
                                    <p className="font-mono-num text-[11px] mt-0.5" style={{ color: 'var(--oryon-text-muted)' }}>
                                      {variant.code} · {vRegion} ·{' '}
                                      {vAudit.contentStatus === 'disponivel'
                                        ? `${vAudit.availableLevels.join('/')} disponível`
                                        : 'Em preparação'}
                                    </p>
                                    {variant.note && (
                                      <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--oryon-text-muted)' }}>
                                        {variant.note}
                                      </p>
                                    )}
                                  </div>
                                  {isSelected && (
                                    <Check className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--oryon-accent-text)' }} />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto px-5 py-4 grid gap-2.5 sm:grid-cols-2">
                {REFERENCE_LANGUAGES.map((ref) => {
                  const isSelected = ref.code === referenceLanguage;
                  return (
                    <button
                      key={ref.code}
                      type="button"
                      onClick={() => {
                        onSelectReference(ref.code);
                        setOpenModal(null);
                      }}
                      className="oryon-accent-ring flex items-center justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer"
                      style={{
                        borderColor: isSelected ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                        backgroundColor: isSelected
                          ? 'color-mix(in srgb, var(--oryon-accent) 12%, transparent)'
                          : 'transparent',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{ref.flag}</span>
                        <div>
                          <div className="text-sm font-semibold">{ref.label}</div>
                          <div className="font-mono-num text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                            {ref.code}
                          </div>
                        </div>
                      </div>
                      {isSelected && <Check className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
