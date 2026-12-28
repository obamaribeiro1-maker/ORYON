import React, { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { OryonLogo } from '../OryonLogo';

export interface WelcomeOverlayProps {
  kind: 'login' | 'signup';
  displayName: string;
  buttonStyle?: 'solid' | 'gradient';
  onContinue: () => void;
}

/**
 * Frameless, full-page welcome experience integrated directly over the page background.
 * No modal box, no card wrapper, no border around the greeting typography.
 */
export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({
  kind,
  displayName,
  buttonStyle = 'gradient',
  onContinue,
}) => {
  const safeName = displayName.trim();
  const isSignup = kind === 'signup';
  const durationMs = isSignup ? 2700 : 2100;

  useEffect(() => {
    const timer = window.setTimeout(onContinue, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, onContinue]);

  const title = isSignup
    ? safeName
      ? `Bem-vindo ao ORYON, ${safeName}!`
      : 'Bem-vindo ao ORYON!'
    : safeName
    ? `Bem-vindo de volta, ${safeName}!`
    : 'Bem-vindo de volta!';

  return (
    <section
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 sm:px-10 text-center overflow-hidden"
      style={{
        backgroundColor: 'var(--oryon-bg)',
      }}
      role="status"
      aria-live="polite"
      aria-label={title}
    >
      {/* Atmospheric theme-matched light field — directly behind typography, zero card */}
      <div
        className={`pointer-events-none absolute rounded-full blur-3xl ${
          isSignup ? 'oryon-welcome-halo-signup h-[560px] w-[560px]' : 'oryon-welcome-halo-login h-[460px] w-[460px]'
        }`}
        style={{
          background: isSignup
            ? 'radial-gradient(circle, var(--oryon-orb-primary) 0%, var(--oryon-orb-secondary) 45%, transparent 72%)'
            : 'radial-gradient(circle, var(--oryon-orb-primary) 0%, transparent 68%)',
        }}
        aria-hidden="true"
      />

      {/* Quiet secondary drifting glyph field directly on background */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-[12%] font-display text-4xl font-bold opacity-[0.09] oryon-drift-1 select-none"
        style={{ color: 'var(--oryon-accent-text)' }}
      >
        é
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[22%] right-[14%] font-display text-5xl font-bold opacity-[0.08] oryon-drift-2 select-none"
        style={{ color: 'var(--oryon-text-muted)' }}
      >
        あ
      </span>
      {isSignup && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[24%] right-[18%] font-display text-3xl font-bold opacity-[0.1] oryon-drift-3 select-none"
          style={{ color: 'var(--oryon-accent-text)' }}
        >
          ñ
        </span>
      )}

      {/* Unboxed brand wordmark + open-air greeting typography */}
      <div className="relative z-10 flex max-w-3xl flex-col items-center">
        <div
          className={`mb-7 ${
            isSignup ? 'oryon-welcome-sub-in' : 'oryon-welcome-text-login'
          }`}
          style={{ animationDelay: '0ms' }}
        >
          <OryonLogo size="sm" animated />
        </div>

        <h1
          className={`font-display font-extrabold tracking-tight leading-[1.08] ${
            isSignup ? 'oryon-welcome-text-signup' : 'oryon-welcome-text-login'
          }`}
          style={{
            fontSize: 'clamp(2.05rem, 5.2vw, 3.85rem)',
            color: 'var(--oryon-heading)',
            textWrap: 'balance',
          }}
        >
          {title}
        </h1>

        {isSignup ? (
          <p
            className="mt-5 max-w-xl text-base sm:text-xl leading-relaxed oryon-welcome-sub-in"
            style={{
              color: 'var(--oryon-text-muted)',
              animationDelay: '180ms',
            }}
          >
            A tua jornada de aprendizagem começa agora.
          </p>
        ) : (
          <p
            className="mt-4 max-w-lg text-sm sm:text-base leading-relaxed oryon-welcome-sub-in"
            style={{
              color: 'var(--oryon-text-muted)',
              animationDelay: '140ms',
            }}
          >
            O teu espaço está pronto para continuares a evoluir.
          </p>
        )}

        {/* Hairline progress line directly on the background (no box) */}
        <div
          className="mt-10 h-[2px] w-44 sm:w-56 overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--oryon-progress-track)' }}
          aria-hidden="true"
        >
          <div
            className="h-full origin-left oryon-welcome-progress"
            style={{
              background:
                'linear-gradient(90deg, var(--oryon-accent), var(--oryon-accent-secondary))',
              animationDuration: `${durationMs}ms`,
            }}
          />
        </div>

        <button
          type="button"
          onClick={onContinue}
          data-style={buttonStyle}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 text-sm font-semibold transition-transform duration-200 hover:translate-x-0.5 active:scale-[0.98] cursor-pointer oryon-welcome-sub-in"
          style={{
            color: 'var(--oryon-accent-text)',
            animationDelay: '240ms',
          }}
        >
          <span>{isSignup ? 'Começar agora' : 'Ir para o painel'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
