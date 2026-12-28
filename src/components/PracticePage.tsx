import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  BookText,
  PenTool,
  Headphones,
  MessageSquare,
  RotateCcw,
  CheckCircle2,
  Trash2,
  Play,
} from 'lucide-react';
import type { LessonDefinition, MistakeRecord, SkillCategory, UnitDefinition } from '../types/oryon';
import { getAllExercisesForSkill } from '../data/curriculum/builder';

interface PracticePageProps {
  units: UnitDefinition[];
  mistakes: MistakeRecord[];
  courseKey: string;
  targetLanguageName: string;
  buttonStyle: 'solid' | 'gradient';
  onStartLesson: (lesson: LessonDefinition) => void;
  onMarkReviewed: (id: string) => void;
  onClearReviewed: () => void;
}

const SKILLS: {
  id: SkillCategory;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}[] = [
  { id: 'vocabulario', label: 'Vocabulário', desc: 'Aprender e memorizar palavras essenciais', icon: BookOpen },
  { id: 'gramatica', label: 'Gramática', desc: 'Estrutura de frases e correção de erros', icon: Compass },
  { id: 'leitura', label: 'Leitura', desc: 'Notas curtas e compreensão textual', icon: BookText },
  { id: 'escrita', label: 'Escrita', desc: 'Completar e traduzir palavras', icon: PenTool },
  { id: 'pronuncia', label: 'Pronúncia', desc: 'Áudio e reconhecimento sonoro', icon: Headphones },
  { id: 'conversacao', label: 'Conversação', desc: 'Diálogos e respostas naturais', icon: MessageSquare },
  { id: 'revisao', label: 'Revisão', desc: 'Reforço rápido do conteúdo estudado', icon: RotateCcw },
];

export const PracticePage: React.FC<PracticePageProps> = ({
  units,
  mistakes,
  courseKey,
  targetLanguageName,
  buttonStyle,
  onStartLesson,
  onMarkReviewed,
  onClearReviewed,
}) => {
  const [tab, setTab] = useState<'skills' | 'mistakes'>('skills');

  const courseMistakes = mistakes.filter((m) => m.courseKey === courseKey);
  const unreviewed = courseMistakes.filter((m) => !m.reviewed);
  const reviewedCount = courseMistakes.filter((m) => m.reviewed).length;

  const launchSkillPractice = (skill: SkillCategory | 'all', label: string) => {
    const pool = getAllExercisesForSkill(units, skill);
    if (pool.length === 0) return;
    const picked = pool.slice(0, 6);
    onStartLesson({
      id: `practice_${skill}_${Date.now()}`,
      unitId: 'practice',
      lessonNumber: 1,
      title: `Prática: ${label}`,
      subtitle: targetLanguageName,
      skill: skill === 'all' ? 'revisao' : skill,
      xpReward: 15,
      estimatedMinutes: 3,
      stageLabel: 'Prática livre',
      exercises: picked,
    });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Praticar</h1>
        <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
          Treina competências específicas ou revê os erros registados nas tuas lições em {targetLanguageName}.
        </p>
      </header>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('skills')}
          className="rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: tab === 'skills' ? 'var(--oryon-accent)' : 'var(--oryon-surface)',
            color: tab === 'skills' ? '#ffffff' : 'var(--oryon-text)',
          }}
        >
          Competências e prática livre
        </button>
        <button
          type="button"
          onClick={() => setTab('mistakes')}
          className="rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: tab === 'mistakes' ? 'var(--oryon-accent)' : 'var(--oryon-surface)',
            color: tab === 'mistakes' ? '#ffffff' : 'var(--oryon-text)',
          }}
        >
          Rever os teus erros ({unreviewed.length})
        </button>
      </div>

      {tab === 'skills' ? (
        <div className="space-y-4">
          <div className="oryon-surface rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold">Sessão mista rápida</h2>
              <p className="text-xs mt-1" style={{ color: 'var(--oryon-text-muted)' }}>
                6 exercícios variados selecionados do curso atual para manter o ritmo.
              </p>
            </div>
            <button
              type="button"
              disabled={units.length === 0}
              onClick={() => launchSkillPractice('all', 'Sessão mista')}
              data-style={buttonStyle}
              className="oryon-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              Começar prática
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SKILLS.map((sk) => {
              const Icon = sk.icon;
              const count = getAllExercisesForSkill(units, sk.id).length;
              return (
                <button
                  key={sk.id}
                  type="button"
                  disabled={count === 0}
                  onClick={() => launchSkillPractice(sk.id, sk.label)}
                  className="oryon-surface rounded-2xl border p-5 text-left transition-all hover:translate-y-[-1px] disabled:opacity-40 cursor-pointer space-y-2"
                >
                  <Icon className="h-5 w-5" style={{ color: 'var(--oryon-accent-text)' }} />
                  <h3 className="font-display text-sm font-bold">{sk.label}</h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                    {sk.desc}
                  </p>
                  <div className="font-mono-num text-[11px] pt-1" style={{ color: 'var(--oryon-text-muted)' }}>
                    {count} exercícios disponíveis
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {reviewedCount > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClearReviewed}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer"
                style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar revistos ({reviewedCount})
              </button>
            </div>
          )}

          {courseMistakes.length === 0 ? (
            <div className="oryon-surface rounded-2xl border p-10 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500" />
              <h2 className="font-display text-base font-bold">Sem erros registados</h2>
              <p className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                Sempre que falhares um exercício numa lição, ele aparece aqui para revisão.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {courseMistakes.map((m) => (
                <div
                  key={m.id}
                  className="oryon-surface rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  style={{ opacity: m.reviewed ? 0.65 : 1 }}
                >
                  <div className="space-y-1 text-sm min-w-0">
                    <div className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                      {m.lessonTitle} · {new Date(m.timestamp).toLocaleDateString('pt-PT')}
                    </div>
                    <div className="font-semibold">{m.prompt}</div>
                    <div className="text-xs text-red-400">Tua resposta: {m.userAnswer}</div>
                    <div className="text-xs text-emerald-500">Resposta correta: {m.correctAnswer}</div>
                    <p className="text-xs pt-0.5" style={{ color: 'var(--oryon-text-muted)' }}>
                      {m.explanation}
                    </p>
                  </div>
                  {!m.reviewed && (
                    <button
                      type="button"
                      onClick={() => onMarkReviewed(m.id)}
                      className="rounded-xl border px-3.5 py-2 text-xs font-semibold shrink-0 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                      style={{ borderColor: 'var(--oryon-border)' }}
                    >
                      Marcar revisto
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
