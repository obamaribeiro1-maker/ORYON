import React from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BookText,
  Flame,
  Gamepad2,
  Gift,
  Languages,
  MessageSquareText,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import type { AppRoute, NavigateOptions } from '../../hooks/useRouter';
import { PublicFooter, PublicHeader } from './PublicLayout';
import { useReveal } from './useReveal';

interface FeaturesPageProps {
  isAuthenticated: boolean;
  buttonStyle?: 'solid' | 'gradient';
  onNavigate: (to: AppRoute, options?: NavigateOptions) => void;
}

interface FeatureItem {
  id: string;
  title: string;
  description: string;
  statusNote?: string;
  icon: React.FC<{ className?: string }>;
  wide?: boolean;
}

const FEATURES_LIST: FeatureItem[] = [
  {
    id: 'cursos',
    title: 'Cursos e níveis de aprendizagem',
    description:
      'Percursos organizados por unidades e lições progressivas, com a primeira lição de cada unidade acessível logo à partida e desbloqueio gradual à medida que evoluis.',
    statusNote: 'Níveis A1 e A2 disponíveis · B1–C2 em preparação',
    icon: BookOpen,
    wide: true,
  },
  {
    id: 'exercicios',
    title: 'Exercícios interativos',
    description:
      'Pratica tradução, escuta, correspondência de pares, ordenação de frases e escrita com avaliação inteligente que reconhece acentos omitidos e variações ortográficas.',
    icon: Gamepad2,
  },
  {
    id: 'traducao',
    title: 'Tradução contextual',
    description:
      'Clica em qualquer palavra durante as lições para ver o significado adequado ao contexto, pronúncia e áudio, ou traduz frases completas de forma natural.',
    icon: Languages,
  },
  {
    id: 'audio',
    title: 'Pronúncia e áudio',
    description:
      'Ouve palavras, frases e diálogos em velocidade normal ou mais pausada (0,7x) para treinar a compreensão auditiva e a pronúncia com clareza.',
    icon: Volume2,
  },
  {
    id: 'tutor',
    title: 'Tutor de aprendizagem',
    description:
      'Coloca dúvidas de gramática, pede exemplos reais, corrige frases e pratica pequenos diálogos adaptados ao teu nível e variante linguística.',
    icon: MessageSquareText,
    wide: true,
  },
  {
    id: 'dicionario',
    title: 'Dicionário',
    description:
      'Pesquisa vocabulário real dos cursos, guarda as tuas palavras favoritas e consulta rapidamente traduções e pronúncias sempre que precisares.',
    icon: BookText,
  },
  {
    id: 'ofensivas',
    title: 'Ofensivas',
    description:
      'Mantém o ritmo diário de estudo com contagem de dias consecutivos, registo do teu melhor recorde e proteções de ofensiva para dias mais ocupados.',
    icon: Flame,
  },
  {
    id: 'amigos',
    title: 'Amigos e mensagens',
    description:
      'Procura outros estudantes reais por @username ou nome, envia e gere pedidos de amizade, troca mensagens e incentivos em tempo real e controla bloqueios e denúncias.',
    icon: Users,
  },
  {
    id: 'conquistas',
    title: 'Emblemas e troféus',
    description:
      'Desbloqueia emblemas e troféus ao atingir metas reais de lições, vocabulário, prática auditiva, correção de erros e consistência.',
    icon: Award,
  },
  {
    id: 'recompensas',
    title: 'Recompensas',
    description:
      'Completa missões diárias, ganha XP e moedas virtuais e troca-as na loja por proteções de ofensiva, avatares, molduras e opções de personalização.',
    icon: Gift,
  },
  {
    id: 'ligas',
    title: 'Ligas e classificações',
    description:
      'Acompanha o teu desempenho semanal nas ligas da comunidade real do ORYON, respeitando as tuas definições de privacidade e visibilidade.',
    icon: Trophy,
  },
  {
    id: 'progresso',
    title: 'Acompanhamento do progresso',
    description:
      'Visualiza calendário de atividade, palavras aprendidas, lições concluídas, revisão de erros pendentes e estatísticas detalhadas do teu percurso.',
    icon: BarChart3,
    wide: true,
  },
];

export const FeaturesPage: React.FC<FeaturesPageProps> = ({
  isAuthenticated,
  buttonStyle = 'gradient',
  onNavigate,
}) => {
  const gridReveal = useReveal<HTMLElement>(0.05);
  const ctaReveal = useReveal<HTMLElement>(0.12);

  const handleStartClick = () => {
    onNavigate(isAuthenticated ? '/aprender' : '/criar-conta');
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <PublicHeader
        currentRoute="/funcionalidades"
        isAuthenticated={isAuthenticated}
        onNavigate={onNavigate}
        buttonStyle={buttonStyle}
      />

      <main className="flex-1">
        {/* Intro */}
        <section className="relative overflow-hidden pt-14 pb-12 sm:pt-20 sm:pb-16">
          <div
            className="pointer-events-none absolute -top-20 right-0 h-[340px] w-[340px] rounded-full blur-3xl opacity-25 oryon-ambient-orb"
            style={{
              background:
                'radial-gradient(circle, var(--oryon-orb-primary), transparent 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-4">
              <p
                className="oryon-hero-in text-xs font-semibold tracking-wide"
                style={{ color: 'var(--oryon-accent-text)' }}
              >
                Funcionalidades do ORYON
              </p>
              <h1
                className="oryon-hero-in font-display font-extrabold tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.1rem, 4vw, 3.25rem)' }}
              >
                Ferramentas pensadas para aprender com consistência.
              </h1>
              <p
                className="oryon-hero-in-delay-1 text-base sm:text-lg leading-relaxed"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                Explora os recursos já disponíveis na plataforma — do estudo diário com exercícios e
                tradução contextual às ferramentas sociais e de acompanhamento de progresso.
              </p>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section
          ref={gridReveal.ref}
          className={`pb-16 sm:pb-20 oryon-reveal ${gridReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES_LIST.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.id}
                    className={`oryon-surface group rounded-2xl border p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--oryon-accent)_40%,var(--oryon-border))] ${
                      feat.wide ? 'lg:col-span-2' : ''
                    }`}
                    style={{
                      transitionDelay: `${Math.min(idx * 25, 220)}ms`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                        style={{
                          backgroundColor:
                            'color-mix(in srgb, var(--oryon-accent) 14%, transparent)',
                          color: 'var(--oryon-accent-text)',
                        }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className="font-mono-num text-xs"
                        style={{ color: 'var(--oryon-text-muted)' }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <h2 className="mt-5 font-display text-lg font-bold tracking-tight">
                      {feat.title}
                    </h2>
                    <p
                      className="mt-2 text-sm leading-relaxed"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    >
                      {feat.description}
                    </p>
                    {feat.statusNote && (
                      <p
                        className="mt-3 text-xs font-medium"
                        style={{ color: 'var(--oryon-accent-text)' }}
                      >
                        {feat.statusNote}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quiet Closing CTA */}
        <section
          ref={ctaReveal.ref}
          className={`pb-12 sm:pb-16 oryon-reveal ${ctaReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
            <div
              className="rounded-3xl border px-6 py-12 sm:px-12 sm:py-14 text-center space-y-5"
              style={{
                borderColor: 'var(--oryon-accent-border)',
                background:
                  'linear-gradient(135deg, color-mix(in srgb, var(--oryon-accent) 12%, var(--oryon-surface)), color-mix(in srgb, var(--oryon-accent-secondary) 8%, var(--oryon-surface)))',
              }}
            >
              <h2
                className="font-display font-bold tracking-tight leading-tight"
                style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)' }}
              >
                Pronto para experimentar o ORYON?
              </h2>
              <p
                className="mx-auto max-w-xl text-sm sm:text-base leading-relaxed"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                Cria a tua conta gratuita e começa a praticar ao teu ritmo.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleStartClick}
                  data-style={buttonStyle}
                  className="oryon-btn-primary inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm font-semibold cursor-pointer hover:scale-[1.015] active:scale-[0.985]"
                >
                  {isAuthenticated ? 'Ir para o painel' : 'Começar a aprender'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/entrar')}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl border px-6 py-3 text-sm font-semibold transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    style={{
                      borderColor: 'var(--oryon-border)',
                      color: 'var(--oryon-text)',
                    }}
                  >
                    Iniciar sessão
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
};
