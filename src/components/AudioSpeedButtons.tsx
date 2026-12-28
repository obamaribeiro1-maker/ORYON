import React from 'react';
import { Volume2, Turtle } from 'lucide-react';
import { SLOW_AUDIO_RATE, type AudioSpeedMode } from '../hooks/useSpeech';

interface AudioSpeedButtonsProps {
  text: string;
  lang: string;
  onSpeak: (text: string, lang: string, rateOverride?: number) => void;
  size?: 'sm' | 'md';
  variant?: 'default' | 'primary';
  speakingText?: string | null;
  activeSpeed?: AudioSpeedMode | null;
  className?: string;
}

export const AudioSpeedButtons: React.FC<AudioSpeedButtonsProps> = ({
  text,
  lang,
  onSpeak,
  size = 'md',
  variant = 'default',
  speakingText = null,
  activeSpeed = null,
  className = '',
}) => {
  const cleanText = text.trim();
  if (!cleanText) return null;

  const isThisPlaying = speakingText === cleanText;
  const isNormalActive = isThisPlaying && activeSpeed === 'normal';
  const isSlowActive = isThisPlaying && activeSpeed === 'slow';

  const padClass =
    size === 'sm' ? 'px-2.5 py-1.5 text-[11px] rounded-lg gap-1' : 'px-3.5 py-2 text-xs sm:text-sm rounded-xl gap-1.5';
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  const baseButtonClass =
    'inline-flex items-center justify-center font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 hover:opacity-90 active:scale-[0.98]';

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSpeak(cleanText, lang);
        }}
        aria-label={`Ouvir em velocidade normal: ${cleanText}`}
        className={`${baseButtonClass} ${padClass} ${variant === 'primary' ? 'oryon-btn-primary border-transparent' : ''}`}
        style={
          variant === 'primary'
            ? undefined
            : {
                borderColor: isNormalActive ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                backgroundColor: isNormalActive
                  ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
                  : 'transparent',
                color: isNormalActive ? 'var(--oryon-accent)' : 'var(--oryon-text)',
              }
        }
      >
        <Volume2
          className={iconClass}
          style={variant === 'primary' ? undefined : { color: 'var(--oryon-accent-text)' }}
        />
        <span>Normal</span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSpeak(cleanText, lang, SLOW_AUDIO_RATE);
        }}
        aria-label={`Ouvir em velocidade lenta (0,7x): ${cleanText}`}
        title="Velocidade lenta (0,7x)"
        className={`${baseButtonClass} ${padClass}`}
        style={{
          borderColor: isSlowActive ? 'var(--oryon-accent)' : 'var(--oryon-border)',
          backgroundColor: isSlowActive
            ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
            : 'transparent',
          color: isSlowActive ? 'var(--oryon-accent)' : 'var(--oryon-text)',
        }}
      >
        <Turtle className={iconClass} style={{ color: 'var(--oryon-accent-text)' }} />
        <span>Lento</span>
      </button>
    </div>
  );
};
