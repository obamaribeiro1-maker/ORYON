import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, ArrowRight, Search, ChevronDown, ChevronUp, CheckCircle2, Clock } from 'lucide-react';
import { LANGUAGES, getCourseKey, getVariantRegion } from '../data/languages';
import { auditCourseContent } from '../data/curriculum/builder';
import type { LanguageProgress, LanguageRegion, ReferenceLanguageCode } from '../types/oryon';

interface CoursesPageProps {
  referenceLanguage: ReferenceLanguageCode;
  activeTargetVariant: string;
  progressByCourse: Record<string, LanguageProgress>;
  hiddenCourseKeys: string[];
  coursesCollapsed: boolean;
  buttonStyle: 'solid' | 'gradient';
  onSelectCourse: (variantCode: string) => void;
  onToggleHidden: (courseKey: string) => void;
  onToggleCoursesCollapsed: () => void;
  onOpenPath: () => void;
}

export const CoursesPage: React.FC<CoursesPageProps> = ({
  referenceLanguage,
  activeTargetVariant,
  progressByCourse,
  hiddenCourseKeys,
  coursesCollapsed,
  buttonStyle,
  onSelectCourse,
  onToggleHidden,
  onToggleCoursesCollapsed,
  onOpenPath,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'disponivel' | 'em_curso' | 'concluido' | 'em_preparacao'>('all');
  const [regionFilter, setRegionFilter] = useState<'Todos' | LanguageRegion>('Todos');

  const q = query.trim().toLowerCase();

  const allItems = useMemo(
    () =>
      LANGUAGES.flatMap((lang) =>
        lang.variants.map((variant) => {
          const key = getCourseKey(variant.code, referenceLanguage);
          const prog = progressByCourse[key];
          const audit = auditCourseContent(
            variant.code,
            referenceLanguage,
            prog?.completedLessonIds || []
          );
          const xp = prog?.xp || 0;
          const region = getVariantRegion(lang, variant);
          return { lang, variant, key, audit, xp, region };
        })
      ),
    [referenceLanguage, progressByCourse]
  );

  const counts = useMemo(
    () => ({
      all: allItems.length,
      disponivel: allItems.filter((i) => i.audit.contentStatus === 'disponivel').length,
      em_curso: allItems.filter((i) => i.audit.progressStatus === 'em_curso').length,
      concluido: allItems.filter((i) => i.audit.progressStatus === 'concluido').length,
      em_preparacao: allItems.filter((i) => i.audit.contentStatus === 'em_preparacao').length,
    }),
    [allItems]
  );

  const items = useMemo(
    () =>
      allItems.filter(({ lang, variant, audit, region }) => {
        if (regionFilter !== 'Todos' && region !== regionFilter) return false;
        if (filter === 'disponivel' && audit.contentStatus !== 'disponivel') return false;
        if (filter === 'em_preparacao' && audit.contentStatus !== 'em_preparacao') return false;
        if (filter === 'em_curso' && audit.progressStatus !== 'em_curso') return false;
        if (filter === 'concluido' && audit.progressStatus !== 'concluido') return false;
        if (!q) return true;
        return (
          lang.name.toLowerCase().includes(q) ||
          lang.nativeName.toLowerCase().includes(q) ||
          region.toLowerCase().includes(q) ||
          variant.label.toLowerCase().includes(q) ||
          variant.code.toLowerCase().includes(q)
        );
      }),
    [allItems, filter, regionFilter, q]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Meus cursos</h1>
          <p className="text-sm max-w-2xl" style={{ color: 'var(--oryon-text-muted)' }}>
            O estado do curso (<strong>Disponível</strong> / <strong>Em preparação</strong>) é
            calculado diretamente a partir das unidades, lições e exercícios reais, separado do teu
            progresso pessoal (<strong>Não iniciado</strong> / <strong>Em curso</strong> /{' '}
            <strong>Concluído</strong>).
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleCoursesCollapsed}
          className="oryon-surface inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium cursor-pointer"
        >
          <span>{coursesCollapsed ? 'Expandir lista' : 'Recolher lista'}</span>
          {coursesCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      </header>

      <div className="oryon-surface rounded-2xl border p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar idioma, variante, região ou código (ex.: en-US, es-419, América)..."
              className="oryon-surface-elevated w-full rounded-xl border py-2.5 pl-9 pr-4 text-sm outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                ['all', `Todos (${counts.all})`],
                ['disponivel', `Disponíveis (${counts.disponivel})`],
                ['em_curso', `Em curso (${counts.em_curso})`],
                ['concluido', `Concluídos (${counts.concluido})`],
                ['em_preparacao', `Em preparação (${counts.em_preparacao})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className="rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor:
                    filter === id ? 'var(--oryon-accent)' : 'var(--oryon-surface-elevated)',
                  color: filter === id ? '#ffffff' : 'var(--oryon-text)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t" style={{ borderColor: 'var(--oryon-border)' }}>
          {(['Todos', 'Europa', 'América', 'Ásia e Médio Oriente', 'África'] as const).map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  regionFilter === region
                    ? 'color-mix(in srgb, var(--oryon-accent) 18%, transparent)'
                    : 'transparent',
                color: regionFilter === region ? 'var(--oryon-accent)' : 'var(--oryon-text-muted)',
              }}
            >
              {region}
            </button>
          ))}
        </div>
      </div>

      {!coursesCollapsed && (
        items.length === 0 ? (
          <div className="oryon-surface rounded-2xl border p-10 text-center space-y-2">
            <p className="text-sm font-medium">Nenhum curso encontrado para este filtro.</p>
            <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
              {filter === 'em_preparacao'
                ? 'Todos os cursos publicados atualmente possuem conteúdo funcional e lições reais.'
                : 'Experimenta limpar a pesquisa ou selecionar outro separador.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(({ variant, key, audit, xp, region }) => {
              const isCurrent = variant.code === activeTargetVariant;
              const isHidden = hiddenCourseKeys.includes(key);
              const isAvailable = audit.contentStatus === 'disponivel';
              const isDone = audit.progressStatus === 'concluido';

              return (
                <div
                  key={key}
                  className="oryon-surface rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-opacity"
                  style={{
                    borderColor: isCurrent ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                    opacity: isHidden ? 0.6 : 1,
                  }}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-2xl">{variant.flag}</span>
                        <div className="min-w-0">
                          <h2 className="font-display text-sm font-bold truncate">
                            {variant.label}
                          </h2>
                          <div
                            className="font-mono-num text-[11px]"
                            style={{ color: 'var(--oryon-text-muted)' }}
                          >
                            {variant.code} · {region}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleHidden(key)}
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                        title={isHidden ? 'Mostrar curso' : 'Ocultar curso (mantém progresso)'}
                      >
                        {isHidden ? (
                          <Eye className="h-4 w-4 opacity-60" />
                        ) : (
                          <EyeOff className="h-4 w-4 opacity-60" />
                        )}
                      </button>
                    </div>

                    {/* Clear separated status lines: Content status vs Learner progress */}
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-1.5 font-medium">
                        {isAvailable ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        )}
                        <span style={{ color: isAvailable ? '#10B981' : '#D97706' }}>
                          {isAvailable ? 'Disponível' : 'Em preparação'}
                        </span>
                        {isAvailable && (
                          <span style={{ color: 'var(--oryon-text-muted)' }}>
                            · {audit.unitsCount} {audit.unitsCount === 1 ? 'unidade' : 'unidades'} ·{' '}
                            {audit.lessonsCount} lições
                          </span>
                        )}
                      </div>

                      <div style={{ color: 'var(--oryon-text-muted)' }}>
                        Níveis: {audit.availableLevels.length > 0 ? audit.availableLevels.join(', ') : 'Nenhum'}
                      </div>

                      <div className="pt-0.5">
                        <span style={{ color: 'var(--oryon-text-muted)' }}>Progresso: </span>
                        <span
                          className="font-semibold"
                          style={{
                            color: isDone
                              ? '#10B981'
                              : audit.progressStatus === 'em_curso'
                              ? 'var(--oryon-accent)'
                              : 'var(--oryon-text)',
                          }}
                        >
                          {isDone
                            ? 'Concluído'
                            : audit.progressStatus === 'em_curso'
                            ? `Em curso (${audit.completedLessonsCount}/${audit.lessonsCount} · ${audit.progressPct}% · ${xp} XP)`
                            : 'Não iniciado'}
                        </span>
                      </div>

                      {audit.progressStatus === 'em_curso' && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10 mt-1">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${audit.progressPct}%`,
                              backgroundColor: 'var(--oryon-accent)',
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {audit.missingDetails.length > 0 && (
                      <p
                        className="text-[11px] leading-snug pt-1 border-t"
                        style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
                      >
                        {audit.missingDetails[0]}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => {
                      onSelectCourse(variant.code);
                      onOpenPath();
                    }}
                    data-style={buttonStyle}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                      isCurrent ? 'oryon-btn-primary' : 'oryon-surface-elevated border'
                    }`}
                  >
                    {!isAvailable
                      ? 'Em preparação'
                      : isCurrent
                      ? 'Continuar curso'
                      : isDone
                      ? 'Rever curso concluído'
                      : audit.progressStatus === 'em_curso'
                      ? 'Retomar curso'
                      : 'Entrar no curso'}
                    {isAvailable && <ArrowRight className="h-3.5 w-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};
