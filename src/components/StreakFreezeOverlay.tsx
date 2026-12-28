import React, { useEffect, useState } from 'react';
import { Flame, Shield, Sparkles, X } from 'lucide-react';
import type { StreakFreezeEvent } from '../types/oryon';

interface StreakFreezeOverlayProps {
  event: StreakFreezeEvent | null;
  onDismiss: () => void;
  reducedMotion?: boolean;
}

const PARTICLES = [
  { tx: '-56px', ty: '-44px', delay: '60ms' },
  { tx: '58px', ty: '-40px', delay: '90ms' },
  { tx: '-42px', ty: '-68px', delay: '140ms' },
  { tx: '46px', ty: '-62px', delay: '170ms' },
  { tx: '-70px', ty: '8px', delay: '120ms' },
  { tx: '72px', ty: '12px', delay: '150ms' },
  { tx: '0px', ty: '-76px', delay: '50ms' },
];

export const StreakFreezeOverlay: React.FC<StreakFreezeOverlayProps> = ({
  event,
  onDismiss,
  reducedMotion = false,
}) => {
  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(timer);
  }, [event, onDismiss]);

  if (!event) return null;

  const isUnlocked = event.kind === 'unlocked';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onDismiss}
      role="status"
      aria-live="polite"
    >
      <div
        className={`oryon-surface relative w-full max-w-sm rounded-3xl border p-7 text-center shadow-2xl ${
          reducedMotion ? '' : 'oryon-shield-pop'
        }`}
        style={{
          borderColor: isUnlocked ? 'rgba(56, 189, 248, 0.55)' : 'rgba(245, 158, 11, 0.55)',
          boxShadow: isUnlocked
            ? '0 20px 60px -15px rgba(56, 189, 248, 0.4)'
            : '0 20px 60px -15px rgba(245, 158, 11, 0.4)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onDismiss}
          className="absolute right-3.5 top-3.5 rounded-lg p-1 opacity-60 hover:opacity-100 cursor-pointer"
          aria-label="Fechar aviso"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Animated Shield + Flame Centerpiece */}
        <div className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center">
          {!reducedMotion &&
            PARTICLES.map((p, idx) => (
              <span
                key={idx}
                className="oryon-sparkle pointer-events-none absolute h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: isUnlocked ? '#38BDF8' : '#F59E0B',
                  animationDelay: p.delay,
                  ['--tx' as string]: p.tx,
                  ['--ty' as string]: p.ty,
                }}
              />
            ))}

          <div
            className="absolute inset-0 rounded-full blur-xl opacity-40"
            style={{ backgroundColor: isUnlocked ? '#38BDF8' : '#F59E0B' }}
          />

          {isUnlocked ? (
            <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 shadow-lg">
              <Shield className="h-10 w-10 text-white" />
              <Sparkles className="absolute -right-1.5 -top-1.5 h-5 w-5 text-amber-300" />
            </div>
          ) : (
            <div className="relative flex h-24 w-24 items-center justify-center">
              <Flame
                className={`h-12 w-12 text-amber-500 fill-amber-400 ${
                  reducedMotion ? '' : 'oryon-flame-idle'
                }`}
              />
              <Shield
                className={`absolute h-20 w-20 text-sky-400 stroke-[1.8] drop-shadow-md ${
                  reducedMotion ? '' : 'oryon-shield-wrap'
                }`}
              />
            </div>
          )}
        </div>

        <h3 className="font-display text-xl font-bold">
          {isUnlocked
            ? 'Proteção de ofensiva desbloqueada!'
            : 'A tua ofensiva está protegida!'}
        </h3>

        <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
          {isUnlocked ? (
            <>
              {event.sourceLabel} Agora tens{' '}
              <strong style={{ color: 'var(--oryon-text)' }}>{event.available}</strong>{' '}
              {event.available === 1 ? 'proteção disponível' : 'proteções disponíveis'}.
            </>
          ) : (
            <>
              Utilizámos automaticamente 1 proteção para o dia{' '}
              <strong className="font-mono-num" style={{ color: 'var(--oryon-text)' }}>
                {event.protectedDate}
              </strong>
              . A tua ofensiva de{' '}
              <strong style={{ color: 'var(--oryon-text)' }}>
                {event.streakDays} {event.streakDays === 1 ? 'dia' : 'dias'}
              </strong>{' '}
              continua intacta!
            </>
          )}
        </p>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: 'var(--oryon-border)' }}>
          <Shield className="h-3.5 w-3.5 text-sky-400" />
          <span>
            Disponíveis: {isUnlocked ? event.available : event.remaining}
          </span>
        </div>
      </div>
    </div>
  );
};

export const StreakFreezeInspector: React.FC<{
  available: number;
  used: number;
  protectedDates: string[];
}> = ({ available, used, protectedDates }) => {
  const [pulseIndex, setPulseIndex] = useState<number | null>(null);
  const [explaining, setExplaining] = useState(false);

  const slots = Math.max(1, available);

  return (
    <div className="oryon-surface rounded-2xl border p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-sky-400" />
          <h3 className="font-display text-sm font-bold">Proteções de ofensiva</h3>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono-num" style={{ color: 'var(--oryon-text-muted)' }}>
          <span>Disponíveis: <strong style={{ color: 'var(--oryon-text)' }}>{available}</strong></span>
          <span>Utilizadas: <strong style={{ color: 'var(--oryon-text)' }}>{used}</strong></span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {Array.from({ length: slots }).map((_, idx) => {
          const isOwned = idx < available;
          const pulsing = pulseIndex === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setPulseIndex(idx);
                setExplaining(true);
                window.setTimeout(() => setPulseIndex(null), 650);
              }}
              className={`oryon-shield-card-idle relative flex h-14 w-14 items-center justify-center rounded-2xl border cursor-pointer ${
                pulsing ? 'oryon-shield-pop' : ''
              }`}
              style={{
                borderColor: isOwned ? 'rgba(56, 189, 248, 0.5)' : 'var(--oryon-border)',
                background: isOwned
                  ? 'linear-gradient(145deg, rgba(56, 189, 248, 0.22), rgba(99, 102, 241, 0.14))'
                  : 'var(--oryon-surface-elevated)',
              }}
              aria-label={isOwned ? `Proteção ativa ${idx + 1}` : 'Sem proteção disponível'}
            >
              <Shield
                className={`h-6 w-6 transition-transform ${
                  isOwned ? 'text-sky-400' : 'opacity-30'
                }`}
              />
              {isOwned && (
                <Flame className="absolute h-3 w-3 text-amber-400 fill-amber-400 translate-y-[1px]" />
              )}
            </button>
          );
        })}
      </div>

      {(explaining || available === 0) && (
        <div
          className="rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed"
          style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
        >
          Quando perdes um dia de estudo, uma proteção de ofensiva é ativada automaticamente para
          envolver a tua chama e manter o contador de dias consecutivos sem interrupção. Podes
          obter proteções na Loja com as moedas ganhas ao estudar.
        </div>
      )}

      {protectedDates.length > 0 && (
        <div className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
          Últimos dias protegidos: <span className="font-mono-num">{protectedDates.slice(-5).join(', ')}</span>
        </div>
      )}
    </div>
  );
};
