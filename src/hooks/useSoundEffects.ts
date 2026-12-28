import { useCallback, useEffect, useRef } from 'react';

type ActiveSoundNodes = {
  oscillators: OscillatorNode[];
  gains: GainNode[];
};

export function useSoundEffects(enabled: boolean, volume: number) {
  const ctxRef = useRef<AudioContext | null>(null);
  const activeRef = useRef<ActiveSoundNodes | null>(null);
  const lastTriggerRef = useRef<{ type: 'correct' | 'incorrect'; at: number } | null>(null);

  const getContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {
        // Autoplay restriction; ignore silently
      });
    }
    return ctxRef.current;
  }, []);

  const stopActive = useCallback(() => {
    const active = activeRef.current;
    const ctx = ctxRef.current;
    if (!active || !ctx) return;
    const now = ctx.currentTime;
    for (const gain of active.gains) {
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.012);
      } catch {
        // ignore
      }
    }
    for (const osc of active.oscillators) {
      try {
        osc.stop(now + 0.05);
      } catch {
        // ignore already stopped
      }
    }
    activeRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      stopActive();
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {
          // ignore
        });
        ctxRef.current = null;
      }
    };
  }, [stopActive]);

  const canPlay = useCallback(
    (type: 'correct' | 'incorrect', ignoreEnabled?: boolean) => {
      if (!ignoreEnabled && !enabled) return false;
      const nowMs = Date.now();
      const prev = lastTriggerRef.current;
      // Guard against duplicate triggers within 120ms (e.g., rapid double-click / re-render)
      if (prev && prev.type === type && nowMs - prev.at < 120) return false;
      lastTriggerRef.current = { type, at: nowMs };
      return Math.max(0, Math.min(1, volume)) > 0;
    },
    [enabled, volume]
  );

  const playCorrect = useCallback(
    (options?: { preview?: boolean }) => {
      if (!canPlay('correct', options?.preview)) return;
      const ctx = getContext();
      if (!ctx) return;

      stopActive();

      const safeVol = Math.max(0, Math.min(1, volume));
      const peak = 0.2 * safeVol;
      const now = ctx.currentTime;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.connect(ctx.destination);

      // Gentle uplifting two-note chime: C5 -> E5 (with subtle harmonic shimmer on second note)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now); // C5
      gain1.gain.setValueAtTime(0.0001, now);
      gain1.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc1.connect(gain1);
      gain1.connect(masterGain);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(659.25, now + 0.075); // E5
      gain2.gain.setValueAtTime(0.0001, now + 0.075);
      gain2.gain.linearRampToValueAtTime(peak * 0.78, now + 0.092);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc2.connect(gain2);
      gain2.connect(masterGain);

      masterGain.gain.setValueAtTime(1, now);
      masterGain.gain.setValueAtTime(1, now + 0.34);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

      osc1.start(now);
      osc1.stop(now + 0.24);
      osc2.start(now + 0.075);
      osc2.stop(now + 0.36);

      activeRef.current = {
        oscillators: [osc1, osc2],
        gains: [gain1, gain2, masterGain],
      };
    },
    [canPlay, getContext, stopActive, volume]
  );

  const playIncorrect = useCallback(
    (options?: { preview?: boolean }) => {
      if (!canPlay('incorrect', options?.preview)) return;
      const ctx = getContext();
      if (!ctx) return;

      stopActive();

      const safeVol = Math.max(0, Math.min(1, volume));
      const peak = 0.16 * safeVol;
      const now = ctx.currentTime;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);
      filter.connect(ctx.destination);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.018);
      gain.gain.setValueAtTime(peak * 0.85, now + 0.11);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      gain.connect(filter);

      // Discreet calm low descending interval: A3 -> F3
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220.0, now); // A3
      osc.frequency.linearRampToValueAtTime(174.61, now + 0.18); // F3
      osc.connect(gain);

      osc.start(now);
      osc.stop(now + 0.3);

      activeRef.current = {
        oscillators: [osc],
        gains: [gain],
      };
    },
    [canPlay, getContext, stopActive, volume]
  );

  return { playCorrect, playIncorrect };
}
