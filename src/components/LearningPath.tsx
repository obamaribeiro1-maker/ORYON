import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookText,
  ChevronDown,
  ChevronUp,
  Compass,
  Gem,
  Gift,
  Headphones,
  Lock,
  MessageSquare,
  PenTool,
  RotateCcw,
  Star,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import type { LessonDefinition, UnitDefinition } from '../types/oryon';

export interface PathCelebrationEvent {
  lessonId: string;
  xpEarned: number;
  newlyCompleted: boolean;
  newlyUnlockedLessonId: string | null;
  unitCompletedId: string | null;
  timestamp: number;
}

type PathNodeKind = 'normal' | 'review' | 'challenge' | 'unit_test';

interface LearningPathProps {
  units: UnitDefinition[];
  completedSet: Set<string>;
  unlockedLessonIds: Set<string>;
  unlockedUnitIds: Set<string>;
  currentLessonId: string | null;
  lessonBestAccuracy?: Record<string, number>;
  awardedRewardKeys: string[];
  collapsedUnitIds: string[];
  buttonStyle: 'solid' | 'gradient';
  reducedMotion?: boolean;
  celebration?: PathCelebrationEvent | null;
  onToggleUnitCollapse: (unitId: string) => void;
  onOpenLesson: (lesson: LessonDefinition) => void;
  onClaimUnitReward: (unitId: string, unitTitle: string, rewardGems: number) => {
    ok: boolean;
    gemsEarned: number;
  };
}

const UNIT_REWARD_GEMS = 25;

// Smooth winding horizontal offsets (-0.88 to +0.88) so the path feels like a real adventure trail
const SWING_PATTERN = [0, 0.54, 0.86, 0.5, -0.06, -0.56, -0.86, -0.5];

const SKILL_ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  vocabulario: BookOpen,
  pronuncia: Headphones,
  escrita: PenTool,
  gramatica: Compass,
  leitura: BookText,
  conversacao: MessageSquare,
  revisao: RotateCcw,
};

const CONFETTI_RAYS = [
  { x: '0px', y: '-52px', color: '#38BDF8', delay: '0ms' },
  { x: '42px', y: '-34px', color: '#F59E0B', delay: '40ms' },
  { x: '50px', y: '8px', color: '#10B981', delay: '80ms' },
  { x: '26px', y: '44px', color: '#A78BFA', delay: '60ms' },
  { x: '-26px', y: '44px', color: '#F472B6', delay: '30ms' },
  { x: '-50px', y: '8px', color: '#38BDF8', delay: '70ms' },
  { x: '-42px', y: '-34px', color: '#10B981', delay: '50ms' },
];

function classifyLessonNode(
  lesson: LessonDefinition,
  idx: number,
  total: number
): PathNodeKind {
  if (total > 1 && idx === total - 1) return 'unit_test';
  const titleLower = lesson.title.toLowerCase();
  const stageLower = (lesson.stageLabel || '').toLowerCase();
  if (
    lesson.skill === 'revisao' ||
    titleLower.includes('revis') ||
    stageLower.includes('rever')
  ) {
    return 'review';
  }
  if (
    lesson.skill === 'conversacao' ||
    titleLower.includes('desafio') ||
    (idx >= 2 && idx === total - 2)
  ) {
    return 'challenge';
  }
  return 'normal';
}

function getNodeKindLabel(kind: PathNodeKind): string {
  switch (kind) {
    case 'unit_test':
      return 'Teste de unidade';
    case 'challenge':
      return 'Desafio';
    case 'review':
      return 'Revisão';
    default:
      return 'Lição';
  }
}

function getStarsFromAccuracy(accuracy?: number): number {
  if (typeof accuracy !== 'number' || Number.isNaN(accuracy)) return 0;
  if (accuracy >= 90) return 3;
  if (accuracy >= 70) return 2;
  return 1;
}

function buildCurveSegment(
  a: { x: number; y: number },
  b: { x: number; y: number }
): string {
  const dy = (b.y - a.y) * 0.52;
  return `M ${a.x} ${a.y} C ${a.x} ${a.y + dy}, ${b.x} ${b.y - dy}, ${b.x} ${b.y}`;
}

function useContainerWidth(ref: React.RefObject<HTMLDivElement | null>): number {
  const [width, setWidth] = useState(520);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}

interface UnitPathTrackProps {
  unit: UnitDefinition;
  unitIndex: number;
  isUnitUnlocked: boolean;
  isUnitCompleted: boolean;
  completedSet: Set<string>;
  unlockedLessonIds: Set<string>;
  currentLessonId: string | null;
  lessonBestAccuracy?: Record<string, number>;
  rewardClaimed: boolean;
  selectedNodeId: string | null;
  shakingNodeId: string | null;
  lockedHintId: string | null;
  buttonStyle: 'solid' | 'gradient';
  reducedMotion: boolean;
  celebration?: PathCelebrationEvent | null;
  recentlyClaimedRewardUnitId: string | null;
  onSelectNode: (id: string | null) => void;
  onLockedTap: (lessonId: string) => void;
  onOpenLesson: (lesson: LessonDefinition) => void;
  onClaimReward: (unit: UnitDefinition) => void;
}

const UnitPathTrack: React.FC<UnitPathTrackProps> = ({
  unit,
  unitIndex,
  isUnitUnlocked,
  isUnitCompleted,
  completedSet,
  unlockedLessonIds,
  currentLessonId,
  lessonBestAccuracy,
  rewardClaimed,
  selectedNodeId,
  shakingNodeId,
  lockedHintId,
  buttonStyle,
  reducedMotion,
  celebration,
  recentlyClaimedRewardUnitId,
  onSelectNode,
  onLockedTap,
  onOpenLesson,
  onClaimReward,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const containerWidth = useContainerWidth(trackRef);

  const isCompact = containerWidth < 430;
  const nodeSpacing = isCompact ? 114 : 122;
  const topPad = 68;
  const bottomPad = 62;
  const maxSwing = Math.min(142, Math.max(52, (containerWidth - (isCompact ? 124 : 168)) / 2));
  const centerX = containerWidth / 2;

  const nodes = useMemo(() => {
    const lessonPoints = unit.lessons.map((lesson, idx) => {
      const patternIdx = (idx + (unitIndex % 2 === 1 ? 4 : 0)) % SWING_PATTERN.length;
      const isLast = unit.lessons.length > 1 && idx === unit.lessons.length - 1;
      const rawOffset = isLast ? 0 : SWING_PATTERN[patternIdx];
      return {
        key: lesson.id,
        type: 'lesson' as const,
        lesson,
        kind: classifyLessonNode(lesson, idx, unit.lessons.length),
        x: centerX + rawOffset * maxSwing,
        y: topPad + idx * nodeSpacing,
      };
    });

    const rewardPoint = {
      key: `reward_${unit.id}`,
      type: 'reward' as const,
      x: centerX,
      y: topPad + unit.lessons.length * nodeSpacing,
    };

    return { lessonPoints, rewardPoint, allPoints: [...lessonPoints, rewardPoint] };
  }, [unit, unitIndex, centerX, maxSwing, nodeSpacing]);

  const svgHeight = topPad + unit.lessons.length * nodeSpacing + bottomPad;

  const nodeColorFor = (kind: PathNodeKind): string => {
    switch (kind) {
      case 'unit_test':
        return '#F59E0B';
      case 'challenge':
        return '#8B5CF6';
      case 'review':
        return '#0EA5E9';
      default:
        return unit.themeColor || 'var(--oryon-accent)';
    }
  };

  return (
    <div
      ref={trackRef}
      className="relative mx-auto w-full select-none"
      style={{ height: `${svgHeight}px` }}
    >
      {/* Winding Dual-Layer Adventure Road SVG */}
      <svg
        width={containerWidth}
        height={svgHeight}
        viewBox={`0 0 ${containerWidth} ${svgHeight}`}
        fill="none"
        className="pointer-events-none absolute inset-0 overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`roadGrad_${unit.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={unit.themeColor} />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>

        {nodes.allPoints.slice(0, -1).map((pt, i) => {
          const next = nodes.allPoints[i + 1];
          const d = buildCurveSegment(pt, next);
          const sourceDone =
            pt.type === 'lesson' && completedSet.has(pt.lesson.id);
          const targetUnlocked =
            next.type === 'lesson'
              ? unlockedLessonIds.has(next.lesson.id)
              : isUnitCompleted;
          const isCompletedSegment = sourceDone && (targetUnlocked || next.type === 'reward');
          const isActiveBridge = sourceDone && next.type === 'lesson' && next.lesson.id === currentLessonId;

          return (
            <g key={`${pt.key}_${next.key}`}>
              {/* Outer track rim for tactile road feel */}
              <path
                d={d}
                stroke="var(--oryon-progress-track)"
                strokeWidth={isCompact ? 13 : 15}
                strokeLinecap="round"
                opacity={isUnitUnlocked ? 0.9 : 0.45}
              />
              {/* Inner dashed path guide when locked / upcoming */}
              {!isCompletedSegment && (
                <path
                  d={d}
                  stroke="var(--oryon-border)"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeDasharray="6 9"
                />
              )}
              {/* Completed glowing road segment */}
              {isCompletedSegment && (
                <path
                  d={d}
                  stroke={`url(#roadGrad_${unit.id})`}
                  strokeWidth={isCompact ? 7.5 : 9}
                  strokeLinecap="round"
                />
              )}
              {/* Animated directional flow dash leading to active next lesson */}
              {isActiveBridge && !reducedMotion && (
                <path
                  d={d}
                  stroke="#FFFFFF"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  opacity={0.75}
                  className="oryon-path-active-dash"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Lesson Circular Nodes */}
      {nodes.lessonPoints.map((pt) => {
        const { lesson, kind, x, y } = pt;
        const isDone = completedSet.has(lesson.id);
        const isUnlocked = unlockedLessonIds.has(lesson.id);
        const isCurrent = lesson.id === currentLessonId;
        const isSelected = selectedNodeId === lesson.id;
        const isShaking = shakingNodeId === lesson.id;
        const showLockedHint = lockedHintId === lesson.id;

        const justCompleted =
          celebration && celebration.lessonId === lesson.id && celebration.newlyCompleted;
        const justEarnedXp = celebration && celebration.lessonId === lesson.id;
        const justUnlocked =
          celebration && celebration.newlyUnlockedLessonId === lesson.id;

        const stars = isDone ? getStarsFromAccuracy(lessonBestAccuracy?.[lesson.id]) : 0;
        const diameter = kind === 'unit_test' ? (isCompact ? 72 : 80) : isCompact ? 62 : 68;
        const half = diameter / 2;
        const baseColor = nodeColorFor(kind);
        const Icon =
          kind === 'unit_test'
            ? Trophy
            : kind === 'challenge'
            ? Zap
            : kind === 'review'
            ? RotateCcw
            : SKILL_ICON_MAP[lesson.skill] || BookOpen;

        const popoverAlignRight = x < centerX - 10;
        const popoverAlignLeft = x > centerX + 10;
        const popoverPositionClass = isCompact
          ? 'left-1/2 -translate-x-1/2 top-full mt-3'
          : popoverAlignRight
          ? 'left-full ml-4 top-1/2 -translate-y-1/2'
          : popoverAlignLeft
          ? 'right-full mr-4 top-1/2 -translate-y-1/2'
          : 'left-1/2 -translate-x-1/2 top-full mt-3';

        return (
          <div
            key={lesson.id}
            className="absolute"
            style={{
              left: `${x}px`,
              top: `${y}px`,
              transform: 'translate(-50%, -50%)',
              zIndex: isSelected || showLockedHint || justEarnedXp ? 35 : isCurrent ? 20 : 10,
            }}
          >
            {/* Floating active lesson cue */}
            {isCurrent && !isSelected && !justEarnedXp && (
              <div
                className={`pointer-events-none absolute left-1/2 -top-9 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-md ${
                  reducedMotion ? '-translate-x-1/2' : 'oryon-node-cue-bob'
                }`}
                style={{
                  backgroundColor: baseColor,
                }}
              >
                Começar
              </div>
            )}

            {/* Floating +XP pop when completing a lesson */}
            {justEarnedXp && celebration && (
              <div
                className="pointer-events-none absolute left-1/2 -top-8 z-40 whitespace-nowrap font-mono-num text-sm font-extrabold drop-shadow-sm oryon-xp-float"
                style={{ color: '#10B981' }}
              >
                +{celebration.xpEarned} XP
              </div>
            )}

            {/* Radial confetti burst on fresh completion */}
            {justCompleted && !reducedMotion && (
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                {CONFETTI_RAYS.map((ray, idx) => (
                  <span
                    key={idx}
                    className="oryon-confetti-dot absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: ray.color,
                      animationDelay: ray.delay,
                      ['--cx' as string]: ray.x,
                      ['--cy' as string]: ray.y,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Main circular level button */}
            <button
              type="button"
              onClick={() => {
                if (!isUnlocked) {
                  onLockedTap(lesson.id);
                  return;
                }
                onSelectNode(isSelected ? null : lesson.id);
              }}
              aria-label={`${lesson.title} — ${getNodeKindLabel(kind)} — ${
                isDone ? 'Concluída' : isUnlocked ? 'Disponível' : 'Bloqueada'
              }`}
              aria-expanded={isSelected}
              className={`oryon-path-node-btn group relative flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 ${
                isUnlocked ? 'cursor-pointer hover:scale-[1.06] active:scale-[0.95] active:translate-y-0.5' : 'cursor-pointer'
              } ${isCurrent && !reducedMotion ? 'oryon-lesson-pulse' : ''} ${
                justUnlocked && !reducedMotion ? 'oryon-path-node-unlock' : ''
              } ${justCompleted && !reducedMotion ? 'oryon-path-node-burst oryon-path-node-color-settle' : ''} ${
                isShaking ? 'oryon-path-node-shake' : ''
              }`}
              style={{
                width: `${diameter}px`,
                height: `${diameter}px`,
                ['--node-color' as string]: baseColor,
                ['--burst-color' as string]: '#10B981',
                backgroundColor: isDone
                  ? '#10B981'
                  : isUnlocked
                  ? baseColor
                  : 'var(--oryon-surface-elevated)',
                borderWidth: isUnlocked ? '2.5px' : '2px',
                borderStyle: 'solid',
                borderColor: isDone
                  ? 'rgba(167, 243, 208, 0.78)'
                  : isUnlocked
                  ? 'rgba(255, 255, 255, 0.58)'
                  : 'var(--oryon-border)',
                boxShadow: isDone
                  ? '0 6px 0 #047857, 0 12px 24px -8px rgba(16, 185, 129, 0.48)'
                  : isUnlocked
                  ? `0 6px 0 color-mix(in srgb, ${baseColor} 68%, #0B0D17), 0 14px 28px -10px color-mix(in srgb, ${baseColor} 58%, transparent)`
                  : '0 5px 0 rgba(15, 23, 42, 0.22)',
                color: isDone
                  ? '#ECFDF5'
                  : isUnlocked
                  ? '#FFFFFF'
                  : 'var(--oryon-text-muted)',
              }}
            >
              {/* Tactile depth + specular highlight overlay so background-color transitions stay silky smooth */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-500"
                style={{
                  opacity: isUnlocked ? 1 : 0,
                  background:
                    'linear-gradient(160deg, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0) 52%, rgba(0, 0, 0, 0.16) 100%)',
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-1.5 h-3.5 rounded-full bg-white/25 blur-[1px] transition-opacity duration-500"
                style={{ opacity: isUnlocked ? 1 : 0 }}
              />

              <Icon
                className={`relative z-10 transition-all duration-500 ease-out ${
                  kind === 'unit_test'
                    ? 'h-8 w-8 stroke-[2.2]'
                    : 'h-6 w-6 stroke-[2.2]'
                } ${isUnlocked ? 'opacity-100 drop-shadow-xs' : 'opacity-55'}`}
              />
            </button>

            {/* Real earned stars underneath completed nodes (only when recorded from real accuracy) */}
            {isDone && stars > 0 && (
              <div
                className="pointer-events-none mt-1.5 flex items-center justify-center gap-0.5"
                aria-label={`${stars} de 3 estrelas`}
              >
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-3.5 w-3.5 ${
                      n <= stars
                        ? 'fill-amber-400 text-amber-500 drop-shadow-xs'
                        : 'fill-transparent text-slate-400/50'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Concise label beneath node */}
            <div
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-center"
              style={{
                top: `${half + (isDone && stars > 0 ? 52 : 34)}px`,
                width: isCompact ? '112px' : '142px',
              }}
            >
              <div
                className="truncate text-[11px] font-semibold leading-tight"
                style={{
                  color: isUnlocked ? 'var(--oryon-text)' : 'var(--oryon-text-muted)',
                  opacity: isUnlocked ? 0.92 : 0.65,
                }}
              >
                {lesson.title}
              </div>
            </div>

            {/* Locked click inline feedback */}
            {showLockedHint && !isUnlocked && (
              <div
                className={`absolute z-40 w-56 rounded-2xl border p-3 text-xs shadow-xl ${popoverPositionClass}`}
                role="status"
                style={{
                  backgroundColor: 'var(--oryon-surface)',
                  borderColor: 'var(--oryon-border)',
                  color: 'var(--oryon-text)',
                }}
              >
                <div className="flex items-center gap-1.5 font-semibold" style={{ color: '#F59E0B' }}>
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>Lição bloqueada</span>
                </div>
                <p className="mt-1 leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                  Conclui a lição anterior para desbloquear este nível.
                </p>
              </div>
            )}

            {/* Clean interactive node action popover */}
            {isSelected && isUnlocked && (
              <div
                className={`absolute z-40 w-60 rounded-2xl border p-4 text-left shadow-2xl ${popoverPositionClass}`}
                style={{
                  backgroundColor: 'var(--oryon-surface)',
                  borderColor: isDone ? 'rgba(16, 185, 129, 0.45)' : 'var(--oryon-accent-border)',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className="text-[11px] font-semibold"
                      style={{ color: isDone ? '#10B981' : baseColor }}
                    >
                      {getNodeKindLabel(kind)}
                      {isDone ? ' · Concluída' : ''}
                    </div>
                    <h4
                      className="mt-0.5 font-display text-sm font-bold leading-snug"
                      style={{ color: 'var(--oryon-heading)' }}
                    >
                      {lesson.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectNode(null)}
                    aria-label="Fechar detalhes"
                    className="rounded-lg p-1 opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div
                  className="mt-2 flex flex-wrap items-center gap-2 text-xs font-mono-num"
                  style={{ color: 'var(--oryon-text-muted)' }}
                >
                  <span>+{lesson.xpReward} XP</span>
                  <span aria-hidden="true">·</span>
                  <span>{lesson.estimatedMinutes} min</span>
                  {isDone && stars > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500">
                        <Star className="h-3 w-3 fill-amber-400" />
                        {stars}/3
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectNode(null);
                    onOpenLesson(lesson);
                  }}
                  data-style={buttonStyle}
                  className="oryon-btn-primary mt-3.5 inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <span>{isDone ? 'Praticar novamente' : 'Começar lição'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        );
      })}

      {/* Special End-of-Unit Reward Milestone Node */}
      {(() => {
        const { x, y } = nodes.rewardPoint;
        const canClaim = isUnitCompleted && !rewardClaimed;
        const justClaimed = recentlyClaimedRewardUnitId === unit.id;
        const size = isCompact ? 62 : 68;

        return (
          <div
            className="absolute"
            style={{
              left: `${x}px`,
              top: `${y}px`,
              transform: 'translate(-50%, -50%)',
              zIndex: canClaim || justClaimed ? 25 : 10,
            }}
          >
            {justClaimed && !reducedMotion && (
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                {CONFETTI_RAYS.map((ray, idx) => (
                  <span
                    key={idx}
                    className="oryon-confetti-dot absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: ray.color,
                      animationDelay: ray.delay,
                      ['--cx' as string]: ray.x,
                      ['--cy' as string]: ray.y,
                    }}
                  />
                ))}
              </div>
            )}

            {justClaimed && (
              <div
                className="pointer-events-none absolute left-1/2 -top-8 whitespace-nowrap font-mono-num text-sm font-extrabold text-amber-400 oryon-xp-float"
              >
                +{UNIT_REWARD_GEMS} moedas
              </div>
            )}

            <button
              type="button"
              disabled={!canClaim}
              onClick={() => canClaim && onClaimReward(unit)}
              aria-label={
                rewardClaimed
                  ? `Recompensa da unidade ${unit.unitNumber} já recebida`
                  : canClaim
                  ? `Receber recompensa da unidade ${unit.unitNumber}: ${UNIT_REWARD_GEMS} moedas`
                  : `Recompensa da unidade ${unit.unitNumber}: completa todas as lições para desbloquear`
              }
              className={`oryon-path-node-btn relative flex items-center justify-center rounded-2xl ${
                canClaim
                  ? `cursor-pointer hover:scale-[1.08] active:scale-[0.95] ${
                      reducedMotion ? '' : 'oryon-reward-ready'
                    }`
                  : 'cursor-default'
              }`}
              style={{
                width: `${size}px`,
                height: `${size}px`,
                backgroundColor: rewardClaimed
                  ? '#10B981'
                  : canClaim
                  ? '#F59E0B'
                  : 'var(--oryon-surface-elevated)',
                borderWidth: canClaim ? '2.5px' : '2px',
                borderStyle: 'solid',
                borderColor: rewardClaimed
                  ? 'rgba(167, 243, 208, 0.78)'
                  : canClaim
                  ? 'rgba(254, 240, 138, 0.85)'
                  : 'var(--oryon-border)',
                boxShadow: rewardClaimed
                  ? '0 5px 0 #047857'
                  : canClaim
                  ? '0 6px 0 #B45309, 0 14px 30px -8px rgba(245, 158, 11, 0.6)'
                  : '0 4px 0 rgba(15, 23, 42, 0.18)',
                color: rewardClaimed
                  ? '#ECFDF5'
                  : canClaim
                  ? '#FFFFFF'
                  : 'var(--oryon-text-muted)',
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-500"
                style={{
                  opacity: rewardClaimed || canClaim ? 1 : 0,
                  background:
                    'linear-gradient(160deg, rgba(255, 255, 255, 0.25) 0%, rgba(255, 255, 255, 0) 55%, rgba(0, 0, 0, 0.14) 100%)',
                }}
              />
              <Gift
                className={`relative z-10 h-6 w-6 transition-all duration-500 ease-out ${
                  rewardClaimed || canClaim ? 'opacity-100 drop-shadow-xs' : 'opacity-55'
                }`}
              />
            </button>

            <div
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-center whitespace-nowrap"
              style={{ top: `${size / 2 + 34}px` }}
            >
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold"
                style={{
                  color: rewardClaimed
                    ? '#10B981'
                    : canClaim
                    ? '#F59E0B'
                    : 'var(--oryon-text-muted)',
                }}
              >
                <Gem className="h-3 w-3" />
                {rewardClaimed
                  ? 'Recebida'
                  : canClaim
                  ? `Receber +${UNIT_REWARD_GEMS}`
                  : `+${UNIT_REWARD_GEMS} moedas`}
              </span>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export const LearningPath: React.FC<LearningPathProps> = ({
  units,
  completedSet,
  unlockedLessonIds,
  unlockedUnitIds,
  currentLessonId,
  lessonBestAccuracy,
  awardedRewardKeys,
  collapsedUnitIds,
  buttonStyle,
  reducedMotion = false,
  celebration = null,
  onToggleUnitCollapse,
  onOpenLesson,
  onClaimUnitReward,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [shakingNodeId, setShakingNodeId] = useState<string | null>(null);
  const [lockedHintId, setLockedHintId] = useState<string | null>(null);
  const [recentlyClaimedRewardUnitId, setRecentlyClaimedRewardUnitId] = useState<string | null>(
    null
  );
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  // Close node popover on outside click
  useEffect(() => {
    if (!selectedNodeId && !lockedHintId) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setSelectedNodeId(null);
        setLockedHintId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedNodeId(null);
        setLockedHintId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [selectedNodeId, lockedHintId]);

  const handleLockedTap = (lessonId: string) => {
    setSelectedNodeId(null);
    setShakingNodeId(lessonId);
    setLockedHintId(lessonId);
    window.setTimeout(() => setShakingNodeId((prev) => (prev === lessonId ? null : prev)), 420);
    window.setTimeout(() => setLockedHintId((prev) => (prev === lessonId ? null : prev)), 2800);
  };

  const handleClaimReward = (unit: UnitDefinition) => {
    const res = onClaimUnitReward(unit.id, unit.title, UNIT_REWARD_GEMS);
    if (res.ok) {
      setRecentlyClaimedRewardUnitId(unit.id);
      window.setTimeout(
        () => setRecentlyClaimedRewardUnitId((prev) => (prev === unit.id ? null : prev)),
        2400
      );
    }
  };

  if (units.length === 0) {
    return null;
  }

  return (
    <div ref={wrapperRef} className="space-y-8" onClick={() => setSelectedNodeId(null)}>
      {units.map((unit, uIdx) => {
        const isCollapsed = collapsedUnitIds.includes(unit.id);
        const isUnitUnlocked = unlockedUnitIds.has(unit.id);
        const unitDone = unit.lessons.filter((l) => completedSet.has(l.id)).length;
        const unitTotal = unit.lessons.length;
        const unitPct = unitTotal > 0 ? Math.round((unitDone / unitTotal) * 100) : 0;
        const isUnitCompleted = unitTotal > 0 && unitDone >= unitTotal;
        const rewardClaimed = awardedRewardKeys.includes(`unit_reward_${unit.id}`);
        const justCompletedUnit = celebration?.unitCompletedId === unit.id;

        return (
          <section
            key={unit.id}
            className={reducedMotion ? '' : 'oryon-unit-enter'}
            style={{ animationDelay: `${Math.min(uIdx, 4) * 55}ms` }}
            aria-label={`Unidade ${unit.unitNumber}: ${unit.title}`}
          >
            {/* Visual Chapter Divider between Units */}
            {uIdx > 0 && (
              <div className="mb-7 flex items-center justify-center gap-3 px-4" aria-hidden="true">
                <span
                  className="h-px flex-1"
                  style={{ backgroundColor: 'var(--oryon-border)' }}
                />
                <span
                  className="h-2.5 w-2.5 rotate-45 border"
                  style={{
                    borderColor: isUnitCompleted ? '#10B981' : unit.themeColor,
                    backgroundColor: isUnitCompleted
                      ? '#10B981'
                      : `color-mix(in srgb, ${unit.themeColor} 28%, transparent)`,
                  }}
                />
                <span
                  className="h-px flex-1"
                  style={{ backgroundColor: 'var(--oryon-border)' }}
                />
              </div>
            )}

            {/* Clean Unit Chapter Banner */}
            <div
              className="oryon-surface mx-auto max-w-2xl rounded-2xl border px-5 py-4 sm:px-6"
              style={{
                borderColor: justCompletedUnit || isUnitCompleted
                  ? 'rgba(16, 185, 129, 0.45)'
                  : `color-mix(in srgb, ${unit.themeColor} 38%, var(--oryon-border))`,
                backgroundImage: isUnitUnlocked
                  ? `linear-gradient(125deg, color-mix(in srgb, ${unit.themeColor} 12%, transparent), transparent 65%)`
                  : undefined,
                opacity: isUnitUnlocked ? 1 : 0.72,
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div
                    className="flex flex-wrap items-center gap-2 text-xs font-semibold"
                    style={{
                      color: isUnitCompleted
                        ? '#10B981'
                        : isUnitUnlocked
                        ? unit.themeColor
                        : 'var(--oryon-text-muted)',
                    }}
                  >
                    {!isUnitUnlocked && <Lock className="h-3.5 w-3.5 shrink-0" />}
                    <span>Unidade {unit.unitNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {unitDone}/{unitTotal} lições
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-normal" style={{ color: 'var(--oryon-text-muted)' }}>
                      <Gem className="h-3 w-3 text-amber-400" />
                      {rewardClaimed ? 'Bónus recebido' : `+${UNIT_REWARD_GEMS} moedas`}
                    </span>
                  </div>

                  <h3
                    className="font-display text-lg sm:text-xl font-bold tracking-tight"
                    style={{ color: 'var(--oryon-heading)' }}
                  >
                    {unit.title}
                  </h3>

                  <p
                    className="text-xs sm:text-sm leading-relaxed"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    {unit.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleUnitCollapse(unit.id);
                  }}
                  aria-expanded={!isCollapsed}
                  aria-label={
                    isCollapsed
                      ? `Expandir Unidade ${unit.unitNumber}`
                      : `Recolher Unidade ${unit.unitNumber}`
                  }
                  className="shrink-0 rounded-xl p-2 transition-colors hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  style={{ color: 'var(--oryon-text-muted)' }}
                >
                  {isCollapsed ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Compact hairline progress bar */}
              <div className="mt-3.5 flex items-center gap-3">
                <div
                  className="h-1.5 flex-1 overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--oryon-progress-track)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${unitPct}%`,
                      backgroundColor: isUnitCompleted ? '#10B981' : unit.themeColor,
                    }}
                  />
                </div>
                <span
                  className="font-mono-num text-xs font-semibold shrink-0"
                  style={{ color: isUnitCompleted ? '#10B981' : 'var(--oryon-text-muted)' }}
                >
                  {unitPct}%
                </span>
              </div>

              {/* Subtle inline unit completion celebration */}
              {justCompletedUnit && (
                <div
                  className="mt-3 flex items-center justify-between gap-2 text-xs font-semibold"
                  style={{ color: '#10B981' }}
                >
                  <span>Unidade concluída! Toca no baú abaixo para recolher a tua recompensa.</span>
                </div>
              )}
            </div>

            {/* Winding Adventure Road of Circular Nodes */}
            {!isCollapsed && (
              <div
                className="mx-auto max-w-xl px-2 pt-2 pb-1"
                onClick={(e) => e.stopPropagation()}
              >
                <UnitPathTrack
                  unit={unit}
                  unitIndex={uIdx}
                  isUnitUnlocked={isUnitUnlocked}
                  isUnitCompleted={isUnitCompleted}
                  completedSet={completedSet}
                  unlockedLessonIds={unlockedLessonIds}
                  currentLessonId={currentLessonId}
                  lessonBestAccuracy={lessonBestAccuracy}
                  rewardClaimed={rewardClaimed}
                  selectedNodeId={selectedNodeId}
                  shakingNodeId={shakingNodeId}
                  lockedHintId={lockedHintId}
                  buttonStyle={buttonStyle}
                  reducedMotion={reducedMotion}
                  celebration={celebration}
                  recentlyClaimedRewardUnitId={recentlyClaimedRewardUnitId}
                  onSelectNode={setSelectedNodeId}
                  onLockedTap={handleLockedTap}
                  onOpenLesson={onOpenLesson}
                  onClaimReward={handleClaimReward}
                />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};
