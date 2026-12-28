import React, { useEffect, useState } from 'react';
import { ArrowRight, Mail, Menu, X } from 'lucide-react';
import { OryonLogo } from '../OryonLogo';
import type { AppRoute, NavigateOptions } from '../../hooks/useRouter';

const SUPPORT_EMAIL = 'obamaribeiro1@gmail.com';

interface PublicHeaderProps {
  currentRoute: AppRoute;
  isAuthenticated: boolean;
  onNavigate: (to: AppRoute, options?: NavigateOptions) => void;
  buttonStyle?: 'solid' | 'gradient';
}

export const PublicHeader: React.FC<PublicHeaderProps> = ({
  isAuthenticated,
  onNavigate,
  buttonStyle = 'gradient',
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (to: AppRoute, options?: NavigateOptions) => {
    setMobileOpen(false);
    onNavigate(to, options);
  };

  return (
    <header
      className="sticky top-0 z-40 w-full transition-colors duration-200 border-b"
      style={{
        backgroundColor: scrolled
          ? 'color-mix(in srgb, var(--oryon-bg) 90%, transparent)'
          : 'color-mix(in srgb, var(--oryon-bg) 72%, transparent)',
        borderColor: scrolled ? 'var(--oryon-border)' : 'transparent',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
    >
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand logo — returns to landing page */}
        <button
          type="button"
          onClick={() => go('/')}
          className="cursor-pointer focus-visible:outline-none oryon-accent-ring rounded-lg shrink-0"
          aria-label="ORYON"
        >
          <OryonLogo size="sm" animated />
        </button>

        {/* Desktop & tablet auth actions */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => go('/aprender')}
              data-style={buttonStyle}
              className="oryon-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ir para o painel
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => go('/entrar')}
                className="rounded-xl px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                style={{ color: 'var(--oryon-text)' }}
              >
                Iniciar sessão
              </button>
              <button
                type="button"
                onClick={() => go('/criar-conta')}
                data-style={buttonStyle}
                className="oryon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                Criar conta
              </button>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="sm:hidden flex h-10 w-10 items-center justify-center rounded-xl border transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer shrink-0"
          style={{ borderColor: 'var(--oryon-border)' }}
          aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer (auth actions only) */}
      {mobileOpen && (
        <div
          className="sm:hidden border-t px-4 py-4 space-y-2.5"
          style={{
            borderColor: 'var(--oryon-border)',
            backgroundColor: 'var(--oryon-surface)',
          }}
        >
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => go('/aprender')}
              data-style={buttonStyle}
              className="oryon-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold cursor-pointer"
            >
              Ir para o painel
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => go('/entrar')}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border px-4 text-sm font-medium cursor-pointer"
                style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text)' }}
              >
                Iniciar sessão
              </button>
              <button
                type="button"
                onClick={() => go('/criar-conta')}
                data-style={buttonStyle}
                className="oryon-btn-primary inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 text-sm font-semibold cursor-pointer"
              >
                Criar conta
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
};

interface PublicFooterProps {
  onNavigate: (to: AppRoute, options?: NavigateOptions) => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ onNavigate }) => {
  const year = new Date().getFullYear();

  return (
    <footer
      className="mt-auto border-t"
      style={{
        borderColor: 'var(--oryon-border)',
        backgroundColor: 'color-mix(in srgb, var(--oryon-surface) 78%, var(--oryon-bg))',
      }}
    >
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.45fr_0.9fr_1.15fr]">
          {/* Brand & short description */}
          <div className="space-y-4 max-w-sm">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="cursor-pointer focus-visible:outline-none rounded-lg"
              aria-label="ORYON"
            >
              <OryonLogo size="sm" />
            </button>
            <p
              className="text-sm leading-relaxed"
              style={{ color: 'var(--oryon-text-muted)' }}
            >
              Plataforma gratuita de aprendizagem de idiomas focada na prática diária, evolução
              real e experiência simples.
            </p>
          </div>

          {/* Platform & Legal Links */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold tracking-wide" style={{ color: 'var(--oryon-text)' }}>
              Explorar
            </h3>
            <nav className="flex flex-col items-start space-y-3 text-sm" aria-label="Links do rodapé">
              <button
                type="button"
                onClick={() => onNavigate('/funcionalidades')}
                className="transition-colors hover:underline cursor-pointer"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                Funcionalidades
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/privacidade')}
                className="transition-colors hover:underline cursor-pointer"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                Política de Privacidade
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/termos')}
                className="transition-colors hover:underline cursor-pointer"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                Termos de Serviço
              </button>
            </nav>
          </div>

          {/* Technical Support */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold tracking-wide" style={{ color: 'var(--oryon-text)' }}>
              Suporte técnico
            </h3>
            <p
              className="text-sm leading-relaxed max-w-xs"
              style={{ color: 'var(--oryon-text-muted)' }}
            >
              Precisas de ajuda ou tens alguma questão sobre o ORYON? Entra em contacto connosco.
            </p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex items-center gap-2 text-sm font-medium hover:underline break-all"
              style={{ color: 'var(--oryon-accent-text)' }}
            >
              <Mail className="h-4 w-4 shrink-0" />
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div
          className="mt-14 border-t pt-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
          style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
        >
          <p>© {year} ORYON. Todos os direitos reservados.</p>
          <p>Feito para aprender ao teu ritmo.</p>
        </div>
      </div>
    </footer>
  );
};
