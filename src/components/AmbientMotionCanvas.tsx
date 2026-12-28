import React, { useEffect, useMemo, useRef, useState } from 'react';

interface AmbientMotionCanvasProps {
  reducedMotion?: boolean;
  /** Keep ultra-quiet during interactive lessons to prevent distraction */
  minimal?: boolean;
}

const AMBIENT_GLYPHS: {
  char: string;
  top: string;
  left: string;
  size: string;
  depth: number;
  animClass: string;
  delay: string;
  accent?: boolean;
}[] = [
  { char: 'é', top: '9%', left: '6%', size: 'text-3xl', depth: 18, animClass: 'oryon-drift-1', delay: '0s', accent: true },
  { char: 'あ', top: '14%', left: '89%', size: 'text-4xl', depth: 24, animClass: 'oryon-drift-2', delay: '1.2s' },
  { char: 'ñ', top: '68%', left: '4%', size: 'text-3xl', depth: 14, animClass: 'oryon-drift-3', delay: '0.6s' },
  { char: '한', top: '76%', left: '91%', size: 'text-3xl', depth: 22, animClass: 'oryon-drift-1', delay: '2.4s', accent: true },
  { char: 'ç', top: '42%', left: '94%', size: 'text-2xl', depth: 12, animClass: 'oryon-drift-2', delay: '1.8s' },
  { char: 'Ω', top: '86%', left: '30%', size: 'text-2xl', depth: 10, animClass: 'oryon-drift-3', delay: '3.1s' },
  { char: 'ü', top: '26%', left: '16%', size: 'text-xl', depth: 10, animClass: 'oryon-drift-2', delay: '2.0s' },
  { char: 'Я', top: '84%', left: '72%', size: 'text-2xl', depth: 15, animClass: 'oryon-drift-1', delay: '0.9s' },
];

/**
 * Bespoke ORYON ambient motion backdrop:
 * - Animated soft gradient mesh orbs (compositor-only transform/opacity)
 * - Ultra-subtle drifting multilingual glyphs outside active lessons
 * - Respects system prefers-reduced-motion, in-app reducedMotion, and low-core devices
 */
export const AmbientMotionCanvas: React.FC<AmbientMotionCanvasProps> = ({
  reducedMotion = false,
  minimal = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [lowPower, setLowPower] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    const cores = (navigator as { hardwareConcurrency?: number }).hardwareConcurrency || 8;
    setLowPower(prefersReduced || cores <= 4);
  }, []);

  const disableMotion = reducedMotion || lowPower;

  // Delicate desktop-only pointer parallax (rAF-throttled, CSS vars only -> zero React re-renders)
  useEffect(() => {
    if (disableMotion || minimal || typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFinePointer) return;

    let raf = 0;
    let targetX = 0;
    let targetY = 0;

    const apply = () => {
      raf = 0;
      const el = containerRef.current;
      if (!el) return;
      el.style.setProperty('--oryon-px', targetX.toFixed(3));
      el.style.setProperty('--oryon-py', targetY.toFixed(3));
    };

    const onMove = (e: PointerEvent) => {
      targetX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      targetY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      if (!raf) raf = window.requestAnimationFrame(apply);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [disableMotion, minimal]);

  const glyphs = useMemo(() => (minimal || disableMotion ? [] : AMBIENT_GLYPHS), [minimal, disableMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={
        {
          '--oryon-px': '0',
          '--oryon-py': '0',
        } as React.CSSProperties
      }
    >
      {/* Subtle drifting atmospheric light fields (pure compositor transforms) */}
      <div
        className={`absolute -top-36 -left-32 h-[520px] w-[520px] rounded-full blur-3xl ${
          disableMotion ? 'opacity-25' : 'oryon-aurora-orb-a opacity-45'
        }`}
        style={{
          background: 'radial-gradient(circle, var(--oryon-orb-primary), transparent 68%)',
          transform: minimal
            ? undefined
            : 'translate3d(calc(var(--oryon-px) * -14px), calc(var(--oryon-py) * -10px), 0)',
        }}
      />
      <div
        className={`absolute -bottom-40 -right-28 h-[560px] w-[560px] rounded-full blur-3xl ${
          disableMotion ? 'opacity-20' : 'oryon-aurora-orb-b opacity-40'
        }`}
        style={{
          background: 'radial-gradient(circle, var(--oryon-orb-secondary), transparent 70%)',
          transform: minimal
            ? undefined
            : 'translate3d(calc(var(--oryon-px) * 18px), calc(var(--oryon-py) * 12px), 0)',
        }}
      />
      {!minimal && !disableMotion && (
        <div
          className="absolute top-[38%] left-[44%] h-[400px] w-[400px] rounded-full blur-3xl oryon-aurora-orb-c opacity-20"
          style={{
            background:
              'radial-gradient(circle, var(--oryon-orb-primary), var(--oryon-orb-secondary) 55%, transparent 75%)',
          }}
        />
      )}

      {/* Subtle hairline light sheen across viewport top (Fluent/macOS inspiration) */}
      <div
        className="absolute inset-x-0 top-0 h-px opacity-50"
        style={{
          background:
            'linear-gradient(90deg, transparent, var(--oryon-accent-border), transparent)',
        }}
      />

      {/* Ultra-quiet floating language glyphs (hidden in lessons & reduced motion) */}
      {glyphs.map((g) => (
        <span
          key={g.char}
          className={`absolute font-display font-bold ${g.size} ${g.animClass}`}
          style={{
            top: g.top,
            left: g.left,
            animationDelay: g.delay,
            color: g.accent ? 'var(--oryon-accent-text)' : 'var(--oryon-text-muted)',
            opacity: g.accent ? 0.14 : 0.08,
            transform: `translate3d(calc(var(--oryon-px) * ${g.depth}px), calc(var(--oryon-py) * ${Math.round(g.depth * 0.7)}px), 0)`,
          }}
        >
          {g.char}
        </span>
      ))}
    </div>
  );
};
