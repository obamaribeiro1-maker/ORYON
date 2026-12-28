import React from 'react';
import { ArrowRight, Compass, Layers, Sparkles } from 'lucide-react';
import type { AppRoute, NavigateOptions } from '../../hooks/useRouter';
import { PublicFooter, PublicHeader } from './PublicLayout';
import { HeroMotionVisual } from './HeroMotionVisual';
import { useReveal } from './useReveal';

interface LandingPageProps {
  isAuthenticated: boolean;
  buttonStyle?: 'solid' | 'gradient';
  onNavigate: (to: AppRoute, options?: NavigateOptions) => void;
}

const PILLARS = [
  {
    icon: Sparkles,
    title: 'Prática clara e envolvente',
    description:
      'Exercícios objetivos, tradução no contexto certo e áudio pausado para evoluir com confiança desde o primeiro dia.',
  },
  {
    icon: Compass,
    title: 'Ao teu ritmo, todos os dias',
    description:
      'Sessões curtas e bem estruturadas que acompanham a tua rotina, com progresso guardado e metas diárias simples.',
  },
  {
    icon: Layers,
    title: 'Tudo num só espaço',
    description:
      'Estudo, dicionário, revisão, tutor e comunidade reunidos numa experiência tranquila, sem distrações nem bloqueios pagos.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated,
  buttonStyle = 'gradient',
  onNavigate,
}) => {
  const pillarsReveal = useReveal<HTMLElement>(0.1);
  const ctaReveal = useReveal<HTMLElement>(0.12);

  const handleStartClick = () => {
    onNavigate(isAuthenticated ? '/aprender' : '/criar-conta');
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <PublicHeader
        currentRoute="/"
        isAuthenticated={isAuthenticated}
        onNavigate={onNavigate}
        buttonStyle={buttonStyle}
      />

      <main className="flex-1">
        {/* Spacious Brand Hero */}
        <section className="relative overflow-hidden">
          {/* Subtle animated background ambient gradients */}
          <div
            className="pointer-events-none absolute -top-28 -left-24 h-[460px] w-[460px] rounded-full blur-3xl opacity-35 oryon-ambient-orb"
            style={{
              background:
                'radial-gradient(circle, var(--oryon-orb-primary), transparent 70%)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full blur-3xl opacity-35 oryon-ambient-orb"
            style={{
              animationDelay: '4s',
              background:
                'radial-gradient(circle, var(--oryon-orb-secondary), transparent 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative mx-auto flex min-h-[calc(100dvh-68px)] max-w-[1200px] items-center px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
            <div className="grid w-full items-center gap-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-16">
              {/* Left Copy Column */}
              <div className="space-y-8 max-w-xl">
                <div className="space-y-5">
                  <h1
                    className="oryon-hero-in font-display font-extrabold tracking-tight leading-[1.06]"
                    style={{
                      fontSize: 'clamp(2.45rem, 4.8vw, 4rem)',
                      color: 'var(--oryon-text)',
                    }}
                  >
                    Aprender um novo idioma muda o teu mundo.
                  </h1>

                  <p
                    className="oryon-hero-in-delay-1 text-base sm:text-lg leading-relaxed max-w-lg"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    Descobre uma nova forma de aprender idiomas. Pratica, evolui e alcança os teus
                    objetivos com o ORYON.
                  </p>
                </div>

                <div className="oryon-hero-in-delay-2 flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={handleStartClick}
                    data-style={buttonStyle}
                    className="oryon-btn-primary inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-semibold shadow-sm hover:scale-[1.015] active:scale-[0.985] cursor-pointer whitespace-nowrap"
                  >
                    Começar a aprender
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  {!isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/entrar')}
                      className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border px-7 py-3 text-sm sm:text-base font-semibold transition-all hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.985] cursor-pointer whitespace-nowrap"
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

              {/* Right Motion Graphics Column */}
              <div className="oryon-hero-in-delay-1">
                <HeroMotionVisual />
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Editorial Brand Section (generous vertical rhythm, no catalog) */}
        <section
          ref={pillarsReveal.ref}
          className={`border-t py-24 sm:py-32 oryon-reveal ${
            pillarsReveal.visible ? 'is-visible' : ''
          }`}
          style={{ borderColor: 'var(--oryon-border)' }}
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 space-y-16">
            <div className="max-w-2xl space-y-4">
              <h2
                className="font-display font-bold tracking-tight leading-tight"
                style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.65rem)' }}
              >
                Uma experiência pensada para durar.
              </h2>
              <p
                className="text-base sm:text-lg leading-relaxed"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                Sem ruído nem complicações: foco na compreensão real, na constância diária e na
                clareza de cada etapa.
              </p>
            </div>

            <div className="grid gap-10 md:grid-cols-3 md:gap-12">
              {PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="space-y-4"
                    style={{ transitionDelay: `${idx * 60}ms` }}
                  >
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor:
                          'color-mix(in srgb, var(--oryon-accent) 14%, transparent)',
                        color: 'var(--oryon-accent-text)',
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-lg font-bold tracking-tight">
                      {pillar.title}
                    </h3>
                    <p
                      className="text-sm sm:text-[15px] leading-relaxed"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    >
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing Invitation with generous spacing before the footer */}
        <section
          ref={ctaReveal.ref}
          className={`pb-24 sm:pb-32 pt-4 oryon-reveal ${
            ctaReveal.visible ? 'is-visible' : ''
          }`}
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div
              className="rounded-3xl border px-6 py-14 sm:px-14 sm:py-20 text-center space-y-6"
              style={{
                borderColor: 'var(--oryon-accent-border)',
                background:
                  'linear-gradient(135deg, color-mix(in srgb, var(--oryon-accent) 11%, var(--oryon-surface)), color-mix(in srgb, var(--oryon-accent-secondary) 8%, var(--oryon-surface)))',
              }}
            >
              <h2
                className="font-display font-bold tracking-tight leading-tight mx-auto max-w-2xl"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.45rem)' }}
              >
                Dá o primeiro passo hoje.
              </h2>
              <p
                className="mx-auto max-w-lg text-sm sm:text-base leading-relaxed"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                Cria a tua conta gratuita em poucos segundos e começa a construir o teu hábito de
                aprendizagem.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={handleStartClick}
                  data-style={buttonStyle}
                  className="oryon-btn-primary inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-semibold cursor-pointer hover:scale-[1.015] active:scale-[0.985]"
                >
                  {isAuthenticated ? 'Voltar à aprendizagem' : 'Começar a aprender'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/funcionalidades')}
                  className="inline-flex min-h-[50px] items-center justify-center rounded-xl border px-6 py-3 text-sm sm:text-base font-semibold transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  style={{
                    borderColor: 'var(--oryon-border)',
                    color: 'var(--oryon-text)',
                  }}
                >
                  Ver funcionalidades
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
};
