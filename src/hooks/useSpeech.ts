import { useCallback, useEffect, useState } from 'react';

export const SLOW_AUDIO_RATE = 0.7;

export type AudioSpeedMode = 'normal' | 'slow';

export function useSpeech(defaultRate = 0.95) {
  const [supported, setSupported] = useState(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [activeSpeed, setActiveSpeed] = useState<AudioSpeedMode | null>(null);

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const speak = useCallback(
    (text: string, lang: string, rateOverride?: number) => {
      const clean = text.trim();
      if (!clean || typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
      try {
        window.speechSynthesis.cancel();
        const resolvedRate = rateOverride ?? defaultRate;
        const clampedRate = Math.max(0.5, Math.min(1.5, resolvedRate));
        const speedMode: AudioSpeedMode = clampedRate <= SLOW_AUDIO_RATE + 0.02 ? 'slow' : 'normal';

        const utterance = new SpeechSynthesisUtterance(clean);
        utterance.lang = lang;
        utterance.rate = clampedRate;

        const voices = window.speechSynthesis.getVoices();
        const exact = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase());
        const base = lang.split('-')[0].toLowerCase();
        const partial = voices.find((v) => v.lang.toLowerCase().startsWith(base));
        if (exact) utterance.voice = exact;
        else if (partial) utterance.voice = partial;

        setSpeakingText(clean);
        setActiveSpeed(speedMode);
        utterance.onend = () => {
          setSpeakingText(null);
          setActiveSpeed(null);
        };
        utterance.onerror = () => {
          setSpeakingText(null);
          setActiveSpeed(null);
        };
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        setSpeakingText(null);
        setActiveSpeed(null);
        return false;
      }
    },
    [defaultRate]
  );

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeakingText(null);
      setActiveSpeed(null);
    }
  }, []);

  return { supported, speakingText, activeSpeed, speak, stop };
}
