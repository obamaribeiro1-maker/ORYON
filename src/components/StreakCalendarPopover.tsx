import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Shield, Trophy, X } from 'lucide-react';

interface StreakCalendarPopoverProps {
  open: boolean;
  onClose: () => void;
  streakDays: number;
  longestStreak: number;
  streakFreezes: number;
  usedStreakFreezes: number;
  studyDates: string[];
  protectedDates: string[];
  createdAt?: string;
}

const WEEKDAYS_PT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function toIsoDate(year: number, monthIdx: number, day: number): string {
  const m = String(monthIdx + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export const StreakCalendarPopover: React.FC<StreakCalendarPopoverProps> = ({
  open,
  onClose,
  streakDays,
  longestStreak,
  streakFreezes,
  usedStreakFreezes,
  studyDates,
  protectedDates,
  createdAt,
}) => {
  const now = useMemo(() => new Date(), [open]);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  useEffect(() => {
    if (!open) return;
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const calendarData = useMemo(() => {
    const studiedSet = new Set(studyDates);
    const protectedSet = new Set(protectedDates);
    const today = new Date();
    const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

    // Determine start tracking date so pre-signup days aren't marked as "missed"
    const sortedKnown = [...studyDates, ...protectedDates].filter(Boolean).sort();
    const createdIso =
      createdAt && !Number.isNaN(Date.parse(createdAt))
        ? new Date(createdAt).toISOString().slice(0, 10)
        : null;
    const trackingStart =
      sortedKnown.length > 0 && createdIso
        ? sortedKnown[0] < createdIso
          ? sortedKnown[0]
          : createdIso
        : sortedKnown[0] || createdIso || todayIso;

    // Identify dates belonging to the current active streak ending today or yesterday
    const streakSet = new Set<string>();
    if (streakDays > 0) {
      let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const cursorIso = toIsoDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      if (!studiedSet.has(cursorIso) && !protectedSet.has(cursorIso)) {
        cursor.setDate(cursor.getDate() - 1);
      }
      let guard = 0;
      while (guard < streakDays + 14 && streakSet.size < streakDays) {
        const iso = toIsoDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        if (studiedSet.has(iso) || protectedSet.has(iso)) {
          streakSet.add(iso);
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
        guard += 1;
      }
    }

    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday = 0, ..., Sunday = 6
    const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;

    const cells: (null | {
      day: number;
      iso: string;
      studied: boolean;
      protected: boolean;
      inStreak: boolean;
      missed: boolean;
      isToday: boolean;
      isFuture: boolean;
    })[] = [];

    for (let i = 0; i < leadingBlanks; i++) cells.push(null);

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(viewYear, viewMonth, day);
      const studied = studiedSet.has(iso);
      const isProtected = protectedSet.has(iso);
      const isToday = iso === todayIso;
      const isFuture = iso > todayIso;
      const missed = !studied && !isProtected && !isFuture && !isToday && iso >= trackingStart;
      cells.push({
        day,
        iso,
        studied,
        protected: isProtected,
        inStreak: streakSet.has(iso),
        missed,
        isToday,
        isFuture,
      });
    }

    const monthLabel = new Intl.DateTimeFormat('pt-PT', {
      month: 'long',
      year: 'numeric',
    }).format(firstOfMonth);

    return {
      cells,
      monthLabel: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
      isCurrentMonth: viewYear === today.getFullYear() && viewMonth === today.getMonth(),
    };
  }, [viewYear, viewMonth, studyDates, protectedDates, streakDays, createdAt]);

  if (!open) return null;

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (calendarData.isCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Calendário de ofensivas"
    >
      <div
        className="oryon-surface w-full max-w-[360px] rounded-2xl border p-4 sm:p-5 shadow-2xl space-y-4"
        style={{
          backgroundColor: 'var(--oryon-surface)',
          borderColor: 'var(--oryon-border)',
          color: 'var(--oryon-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'rgba(245, 158, 11, 0.16)', color: '#F59E0B' }}
            >
              <Flame className="h-5 w-5 fill-amber-500/80" />
            </span>
            <div>
              <h2
                className="font-display text-sm font-bold leading-tight"
                style={{ color: 'var(--oryon-heading)' }}
              >
                Calendário de ofensivas
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--oryon-text-muted)' }}>
                Acompanha os teus dias de prática
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar calendário"
            className="rounded-lg p-1.5 opacity-65 transition-opacity hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Compact Streak Stats */}
        <div
          className="grid grid-cols-2 gap-2.5 rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--oryon-surface-elevated)',
            borderColor: 'var(--oryon-border)',
          }}
        >
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-amber-500 shrink-0" />
            <div>
              <div className="font-mono-num text-base font-bold leading-none">
                {streakDays} {streakDays === 1 ? 'dia' : 'dias'}
              </div>
              <div className="mt-0.5 text-[10px]" style={{ color: 'var(--oryon-text-muted)' }}>
                Ofensiva atual
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
            <div>
              <div className="font-mono-num text-base font-bold leading-none">
                {longestStreak} {longestStreak === 1 ? 'dia' : 'dias'}
              </div>
              <div className="mt-0.5 text-[10px]" style={{ color: 'var(--oryon-text-muted)' }}>
                Recorde pessoal
              </div>
            </div>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Mês anterior"
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-display text-xs font-bold tracking-tight">
            {calendarData.monthLabel}
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            disabled={calendarData.isCurrentMonth}
            aria-label="Mês seguinte"
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Weekday Headers + Compact Grid */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_PT.map((w) => (
              <div
                key={w}
                className="text-[10px] font-semibold uppercase tracking-wide"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarData.cells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty_${idx}`} className="aspect-square" />;
              }

              const title = cell.studied
                ? `${cell.iso} — Praticado${cell.inStreak ? ' (ofensiva ativa)' : ''}`
                : cell.protected
                ? `${cell.iso} — Protegido com congelamento`
                : cell.missed
                ? `${cell.iso} — Dia perdido`
                : cell.isToday
                ? `${cell.iso} — Hoje (ainda por praticar)`
                : cell.iso;

              let bg = 'transparent';
              let color = 'var(--oryon-text-muted)';
              let borderColor = 'transparent';

              if (cell.inStreak && cell.studied) {
                bg = 'rgba(245, 158, 11, 0.22)';
                color = '#D97706';
                borderColor = 'rgba(245, 158, 11, 0.48)';
              } else if (cell.studied) {
                bg = 'rgba(16, 185, 129, 0.18)';
                color = '#10B981';
                borderColor = 'rgba(16, 185, 129, 0.35)';
              } else if (cell.protected) {
                bg = 'rgba(56, 189, 248, 0.2)';
                color = '#0EA5E9';
                borderColor = 'rgba(56, 189, 248, 0.45)';
              } else if (cell.missed) {
                bg = 'rgba(244, 63, 94, 0.08)';
                color = 'var(--oryon-text-muted)';
                borderColor = 'rgba(244, 63, 94, 0.18)';
              }

              if (cell.isToday) {
                borderColor = 'var(--oryon-accent)';
              }

              return (
                <div
                  key={cell.iso}
                  title={title}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-lg border font-mono-num text-[11px] font-semibold transition-colors ${
                    cell.isFuture ? 'opacity-35' : ''
                  }`}
                  style={{
                    backgroundColor: bg,
                    borderColor,
                    color,
                  }}
                >
                  <span>{cell.day}</span>
                  {cell.protected && !cell.studied && (
                    <Shield className="h-2.5 w-2.5 -mt-0.5 text-sky-400" />
                  )}
                  {cell.studied && cell.inStreak && (
                    <span
                      className="h-1 w-1 rounded-full"
                      style={{ backgroundColor: '#F59E0B' }}
                    />
                  )}
                  {cell.missed && (
                    <span
                      className="h-0.5 w-2 rounded-full opacity-55"
                      style={{ backgroundColor: '#F43F5E' }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t pt-3 text-[10px]"
          style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
        >
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-emerald-500" />
            Praticado
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-amber-500" />
            Ofensiva
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-sky-400" />
            Protegido
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-rose-400/50" />
            Perdido
          </span>
        </div>

        {/* Streak Freezes compact footer */}
        <div
          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px]"
          style={{
            backgroundColor: 'rgba(56, 189, 248, 0.08)',
            color: 'var(--oryon-text-muted)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: '#0EA5E9' }}>
            <Shield className="h-3.5 w-3.5 shrink-0" />
            {streakFreezes} {streakFreezes === 1 ? 'proteção' : 'proteções'}
          </span>
          <span className="font-mono-num">
            {usedStreakFreezes} {usedStreakFreezes === 1 ? 'utilizada' : 'utilizadas'}
          </span>
        </div>
      </div>
    </div>
  );
};
