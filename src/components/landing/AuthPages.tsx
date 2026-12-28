import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { useFirebase } from '../../contexts/FirebaseContext';
import { findLanguageByVariant } from '../../data/languages';
import type { AppRoute, NavigateOptions } from '../../hooks/useRouter';
import { OryonLogo } from '../OryonLogo';

interface AuthPageProps {
  mode: 'login' | 'signup';
  buttonStyle?: 'solid' | 'gradient';
  selectedLanguageCode?: string | null;
  onNavigate: (to: AppRoute, options?: NavigateOptions) => void;
  onAuthenticated: (opts?: {
    displayName?: string;
    languageCode?: string | null;
    isNewUser?: boolean;
  }) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  buttonStyle = 'gradient',
  selectedLanguageCode = null,
  onNavigate,
  onAuthenticated,
}) => {
  const {
    signingIn,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    clearAuthError,
  } = useFirebase();

  const [resetMode, setResetMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const chosenLangInfo = selectedLanguageCode
    ? findLanguageByVariant(selectedLanguageCode)
    : null;

  const switchMode = (target: AppRoute) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setResetMode(false);
    clearAuthError();
    onNavigate(target, {
      query: selectedLanguageCode ? { idioma: selectedLanguageCode } : undefined,
    });
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = await signInWithGoogle();
    if (res.ok) {
      onAuthenticated({
        displayName: res.displayName,
        isNewUser: Boolean(res.isNewUser),
        languageCode: selectedLanguageCode,
      });
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!EMAIL_RE.test(email.trim())) {
      setErrorMsg('Introduz um endereço de email válido.');
      return;
    }
    if (!password) {
      setErrorMsg('Introduz a tua palavra-passe.');
      return;
    }

    const res = await signInWithEmail(email, password);
    if (!res.ok) {
      setErrorMsg(res.error || 'Não foi possível iniciar sessão.');
      return;
    }
    onAuthenticated({
      displayName: res.displayName,
      isNewUser: false,
      languageCode: selectedLanguageCode,
    });
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!EMAIL_RE.test(email.trim())) {
      setErrorMsg('Introduz um endereço de email válido para receberes o link de recuperação.');
      return;
    }

    const res = await sendPasswordReset(email);
    if (!res.ok) {
      setErrorMsg(res.error || 'Não foi possível enviar o email de recuperação.');
      return;
    }
    setSuccessMsg(
      'Enviámos um email com instruções para redefinir a tua palavra-passe. Verifica também a pasta de spam.'
    );
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Indica o teu nome (pelo menos 2 caracteres).');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setErrorMsg('Introduz um endereço de email válido.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('A palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('As palavras-passe não coincidem.');
      return;
    }
    if (!acceptTerms) {
      setErrorMsg(
        'Para criar conta, tens de aceitar as Políticas de Privacidade e os Termos de Serviço.'
      );
      return;
    }

    const res = await signUpWithEmail({ name: cleanName, email, password });
    if (!res.ok) {
      setErrorMsg(res.error || 'Não foi possível criar a conta.');
      return;
    }

    onAuthenticated({
      displayName: cleanName,
      isNewUser: true,
      languageCode: selectedLanguageCode,
    });
  };

  return (
    <div className="min-h-dvh grid lg:grid-cols-[0.95fr_1.05fr]">
      {/* Left Branded Visual Column (Desktop) */}
      <div
        className="hidden lg:flex relative flex-col justify-between overflow-hidden border-r p-10 xl:p-14"
        style={{
          borderColor: 'var(--oryon-border)',
          background:
            'radial-gradient(circle at 20% 15%, var(--oryon-orb-primary), transparent 55%), radial-gradient(circle at 80% 85%, var(--oryon-orb-secondary), transparent 50%), var(--oryon-surface)',
        }}
      >
        <div className="relative z-10">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="cursor-pointer focus-visible:outline-none"
            aria-label="Voltar à página inicial"
          >
            <OryonLogo size="md" animated />
          </button>
        </div>

        {/* Floating glyphs motif */}
        <div className="pointer-events-none relative my-12 h-56 select-none" aria-hidden="true">
          <span
            className="oryon-float-a absolute top-4 left-8 font-display text-5xl font-bold opacity-35"
            style={{ color: 'var(--oryon-accent-text)' }}
          >
            é
          </span>
          <span
            className="oryon-float-b absolute top-14 right-12 font-display text-6xl font-bold opacity-20"
            style={{ color: 'var(--oryon-text)' }}
          >
            あ
          </span>
          <span
            className="oryon-float-c absolute bottom-6 left-20 font-display text-4xl font-bold opacity-25"
            style={{ color: 'var(--oryon-text)' }}
          >
            ñ
          </span>
          <span
            className="oryon-float-a absolute bottom-2 right-20 font-display text-5xl font-bold opacity-30"
            style={{ color: 'var(--oryon-accent-text)' }}
          >
            한
          </span>
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="oryon-surface rounded-2xl border p-5 max-w-sm shadow-lg"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--oryon-bg) 82%, transparent)',
                backdropFilter: 'blur(10px)',
              }}
            >
              <p className="font-display text-lg font-bold leading-snug">
                Aprender um novo idioma muda o teu mundo.
              </p>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                O teu progresso, ofensivas, dicionário favorito e conquistas ficam sempre à tua
                espera.
              </p>
            </div>
          </div>
        </div>

        <div
          className="relative z-10 flex items-center gap-3 text-xs"
          style={{ color: 'var(--oryon-text-muted)' }}
        >
          <button
            type="button"
            onClick={() => onNavigate('/privacidade')}
            className="hover:underline cursor-pointer"
          >
            Políticas de Privacidade
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('/termos')}
            className="hover:underline cursor-pointer"
          >
            Termos de Serviço
          </button>
        </div>
      </div>

      {/* Right Auth Form Column */}
      <div className="flex flex-col px-4 py-6 sm:px-8 lg:px-14">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-sm font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--oryon-text-muted)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao início
          </button>
          <div className="lg:hidden">
            <OryonLogo size="sm" />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-[440px] space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {resetMode
                  ? 'Recuperar palavra-passe'
                  : mode === 'login'
                  ? 'Iniciar sessão'
                  : 'Criar conta gratuita'}
              </h1>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                {resetMode
                  ? 'Indica o email associado à tua conta para receberes um link de redefinição.'
                  : mode === 'login'
                  ? 'Entra na tua conta ORYON para continuar a aprender.'
                  : 'Regista-te gratuitamente e começa a praticar o teu próximo idioma.'}
              </p>
              {chosenLangInfo && !resetMode && (
                <p className="text-xs font-medium pt-1" style={{ color: 'var(--oryon-accent-text)' }}>
                  Curso selecionado: {chosenLangInfo.variant.flag} {chosenLangInfo.variant.label}
                </p>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="space-y-3 rounded-xl border px-3.5 py-3 text-xs sm:text-sm"
                style={{
                  borderColor: 'rgba(239, 68, 68, 0.45)',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  color: '#EF4444',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorMsg}</span>
                </div>
                {/Consola do Firebase|Email\/Password/i.test(errorMsg) && (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={handleGoogle}
                    data-style={buttonStyle}
                    className="oryon-btn-primary inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Continuar agora com Google
                  </button>
                )}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs sm:text-sm"
                style={{
                  borderColor: 'rgba(16, 185, 129, 0.45)',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  color: '#10B981',
                }}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {resetMode ? (
              <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Email</span>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      placeholder="nome@exemplo.com"
                      required
                      className="oryon-surface w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-[var(--oryon-accent)]"
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={signingIn}
                  data-style={buttonStyle}
                  className="oryon-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {signingIn && <Loader2 className="h-4 w-4 animate-spin" />}
                  Enviar link de recuperação
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="w-full text-center text-sm font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--oryon-text-muted)' }}
                >
                  Voltar ao início de sessão
                </button>
              </form>
            ) : mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Email</span>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      placeholder="nome@exemplo.com"
                      required
                      className="oryon-surface w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-[var(--oryon-accent)]"
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Palavra-passe</span>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(true);
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className="text-xs font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--oryon-accent-text)' }}
                    >
                      Esqueceste-te da palavra-passe?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      placeholder="A tua palavra-passe"
                      required
                      className="oryon-surface w-full rounded-xl border py-3 pl-10 pr-11 text-sm outline-none focus:border-[var(--oryon-accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer opacity-70 hover:opacity-100"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={signingIn}
                  data-style={buttonStyle}
                  className="oryon-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {signingIn ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Iniciar sessão
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSignupSubmit} className="space-y-4" noValidate>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Nome</span>
                  <div className="relative">
                    <UserIcon
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      placeholder="Como te queres apresentar"
                      maxLength={50}
                      required
                      className="oryon-surface w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-[var(--oryon-accent)]"
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Email</span>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      placeholder="nome@exemplo.com"
                      required
                      className="oryon-surface w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-[var(--oryon-accent)]"
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Palavra-passe</span>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Pelo menos 6 caracteres"
                      required
                      className="oryon-surface w-full rounded-xl border py-3 pl-10 pr-11 text-sm outline-none focus:border-[var(--oryon-accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer opacity-70 hover:opacity-100"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Confirmar palavra-passe</span>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    />
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Repete a palavra-passe"
                      required
                      className="oryon-surface w-full rounded-xl border py-3 pl-10 pr-11 text-sm outline-none focus:border-[var(--oryon-accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Ocultar confirmação' : 'Mostrar confirmação'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer opacity-70 hover:opacity-100"
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[var(--oryon-accent)] shrink-0 cursor-pointer"
                  />
                  <span style={{ color: 'var(--oryon-text-muted)' }}>
                    Li e aceito as{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/privacidade')}
                      className="font-semibold underline cursor-pointer"
                      style={{ color: 'var(--oryon-text)' }}
                    >
                      Políticas de Privacidade
                    </button>{' '}
                    e os{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/termos')}
                      className="font-semibold underline cursor-pointer"
                      style={{ color: 'var(--oryon-text)' }}
                    >
                      Termos de Serviço
                    </button>{' '}
                    do ORYON.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={signingIn}
                  data-style={buttonStyle}
                  className="oryon-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {signingIn ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Criar conta
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {!resetMode && (
              <>
                <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                  <div className="h-px flex-1" style={{ backgroundColor: 'var(--oryon-border)' }} />
                  <span>ou</span>
                  <div className="h-px flex-1" style={{ backgroundColor: 'var(--oryon-border)' }} />
                </div>

                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogle}
                  className="oryon-surface inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border px-4 text-sm font-semibold transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  Continuar com Google
                </button>

                <p className="text-center text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
                  {mode === 'login' ? (
                    <>
                      Ainda não tens conta?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('/criar-conta')}
                        className="font-semibold hover:underline cursor-pointer"
                        style={{ color: 'var(--oryon-accent-text)' }}
                      >
                        Criar conta
                      </button>
                    </>
                  ) : (
                    <>
                      Já tens conta?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('/entrar')}
                        className="font-semibold hover:underline cursor-pointer"
                        style={{ color: 'var(--oryon-accent-text)' }}
                      >
                        Iniciar sessão
                      </button>
                    </>
                  )}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
