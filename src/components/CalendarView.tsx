import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  Flag,
  XCircle,
} from 'lucide-react';
import type { StudyDay } from '../types';
import { useApp } from '../context/AppContext';
import { formatFullDate, formatMinutes, formatShortDate } from '../utils/dates';
import { getDayCoreStatus, getDayTotalMinutes, type DayVisualStatus } from '../utils/analytics';
import { downloadTextFile, generateStudyCalendarICS } from '../utils/icsExport';
import { Badge, Button, Card, Modal } from './ui';

type CalendarMode = 'month' | 'week' | 'day';

const STATUS_CELL_STYLES: Record<DayVisualStatus, string> = {
  done: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  partial: 'border-amber-300 bg-amber-50 text-amber-900',
  missed: 'border-rose-300 bg-rose-50 text-rose-800',
  upcoming: 'border-sky-200 bg-white text-slate-800 hover:border-sky-400',
  revision: 'border-violet-300 bg-violet-50 text-violet-900',
  rest: 'border-teal-200 bg-teal-50 text-teal-800',
};

export function CalendarView() {
  const {
    state,
    todayISO,
    selectedDayDate,
    setSelectedDayDate,
    setActiveTab,
    updateBlockStatus,
    rescheduleBlock,
    notify,
  } = useApp();

  const [mode, setMode] = useState<CalendarMode>('month');
  const [selectedWeek, setSelectedWeek] = useState<number>(() => {
    const match = state.days.find((d) => d.date === selectedDayDate);
    return match?.weekNumber || 1;
  });
  const [inspectDayId, setInspectDayId] = useState<string | null>(null);
  const [rescheduleTargetMap, setRescheduleTargetMap] = useState<Record<string, string>>({});

  const revisionDueDates = useMemo(
    () => new Set(state.revisionItems.map((r) => r.nextDueDate)),
    [state.revisionItems]
  );

  const inspectDay: StudyDay | null = inspectDayId
    ? state.days.find((d) => d.id === inspectDayId) || null
    : null;

  const currentFocusDay = state.days.find((d) => d.date === selectedDayDate) || state.days[0];

  const getVisualStatus = (day: StudyDay): DayVisualStatus => {
    const core = getDayCoreStatus(day, todayISO);
    if (core === 'upcoming' && revisionDueDates.has(day.date)) {
      return 'revision';
    }
    return core;
  };

  const handleExportICS = () => {
    const ics = generateStudyCalendarICS(state.days, state.settings);
    downloadTextFile(
      `preppulse-8week-${state.settings.startDate}.ics`,
      ics,
      'text/calendar;charset=utf-8'
    );
    notify('Exported 56-day .ics file with 9:25 PM reminders!');
  };

  const weekDays = state.days.filter((d) => d.weekNumber === selectedWeek);

  const handleMoveBlock = (day: StudyDay, blockId: string, modeType: 'tomorrow' | 'sunday' | 'custom') => {
    let targetDay: StudyDay | undefined;
    if (modeType === 'tomorrow') {
      targetDay = state.days.find((d) => d.dayNumber === day.dayNumber + 1);
    } else if (modeType === 'sunday') {
      targetDay = state.days.find(
        (d) => d.weekNumber === day.weekNumber && d.dayOfWeek === 'Sunday' && d.dayNumber >= day.dayNumber
      );
      if (!targetDay) {
        targetDay = state.days.find((d) => d.dayOfWeek === 'Sunday' && d.dayNumber > day.dayNumber);
      }
    } else {
      const targetId = rescheduleTargetMap[blockId];
      targetDay = state.days.find((d) => d.id === targetId);
    }
    if (!targetDay) {
      notify('No later target day available in this 8-week plan.', 'warn');
      return;
    }
    rescheduleBlock(day.id, blockId, targetDay.id);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">8-Week Study Calendar</h1>
          <p className="text-sm text-slate-500 tabular-nums">
            56 days · {formatShortDate(state.days[0]?.date)} –{' '}
            {formatShortDate(state.days[state.days.length - 1]?.date)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            {(['month', 'week', 'day'] as CalendarMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  mode === m ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <Button variant="primary" size="sm" onClick={handleExportICS}>
            <Download className="h-4 w-4" />
            Export .ics
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Done
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-amber-800">
          <span className="h-2 w-2 rounded-full bg-amber-500" /> Partial
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-rose-700">
          <span className="h-2 w-2 rounded-full bg-rose-500" /> Missed
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-sky-700">
          <span className="h-2 w-2 rounded-full bg-sky-500" /> Upcoming
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-violet-700">
          <span className="h-2 w-2 rounded-full bg-violet-500" /> Revision Due
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-teal-700">
          <span className="h-2 w-2 rounded-full bg-teal-500" /> Rest / Review
        </span>
      </div>

      {/* MONTH / 56-DAY 8-WEEK MATRIX */}
      {mode === 'month' && (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((weekNum) => {
            const daysInWeek = state.days.filter((d) => d.weekNumber === weekNum);
            const weekMins = daysInWeek.reduce((s, d) => s + getDayTotalMinutes(d), 0);
            const milestone = daysInWeek.find((d) => d.milestone)?.milestone;

            return (
              <Card key={weekNum} className="p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">Week {weekNum}</span>
                    <span className="text-xs text-slate-500">
                      {formatShortDate(daysInWeek[0]?.date)} – {formatShortDate(daysInWeek[6]?.date)}
                    </span>
                    {milestone && (
                      <Badge tone="amber">
                        <Flag className="h-3 w-3" />
                        {milestone.replace('Milestone: ', '')}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 tabular-nums">{formatMinutes(weekMins)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedWeek(weekNum);
                        setMode('week');
                      }}
                      className="text-xs text-sky-600 hover:underline cursor-pointer"
                    >
                      Week view
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {daysInWeek.map((day) => {
                    const vs = getVisualStatus(day);
                    const isToday = day.date === todayISO;
                    const mins = getDayTotalMinutes(day);
                    const doneBlocks = day.blocks.filter((b) => !b.movedTo && b.status === 'completed').length;
                    const activeCount = day.blocks.filter((b) => !b.movedTo).length;

                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => setInspectDayId(day.id)}
                        className={`group flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all cursor-pointer min-h-[88px] ${STATUS_CELL_STYLES[vs]} ${
                          isToday ? 'ring-2 ring-sky-500 ring-offset-1 ring-offset-white' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 w-full">
                          <span className="text-[11px] font-bold tabular-nums opacity-90">
                            {day.dayOfWeek.slice(0, 3)}
                          </span>
                          <span className="text-[10px] opacity-70 tabular-nums">
                            {formatShortDate(day.date)}
                          </span>
                        </div>
                        <div className="my-1 text-[11px] font-medium leading-snug line-clamp-2 text-slate-800">
                          {day.blocks[0]?.title.replace('DSA: ', '')}
                        </div>
                        <div className="flex items-center justify-between text-[10px] opacity-75 tabular-nums w-full">
                          <span>D{day.dayNumber}</span>
                          <span>
                            {doneBlocks}/{activeCount}
                            {mins > 0 ? ` · ${mins}m` : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* WEEK VIEW */}
      {mode === 'week' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setSelectedWeek(w)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  selectedWeek === w
                    ? 'border-sky-300 bg-sky-50 text-sky-700'
                    : 'border-slate-200 bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
              >
                W{w}
              </button>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {weekDays.map((day) => {
              const vs = getVisualStatus(day);
              return (
                <Card key={day.id} className={`${STATUS_CELL_STYLES[vs]} bg-white`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-800 tabular-nums">
                          {day.dayOfWeek} · {formatShortDate(day.date)}
                        </span>
                        <Badge tone="slate">D{day.dayNumber}</Badge>
                        {day.milestone && <Badge tone="amber">{day.milestone}</Badge>}
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-slate-900">{day.theme}</h3>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setInspectDayId(day.id)}>
                      Inspect
                    </Button>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {day.blocks.map((b) => (
                      <div
                        key={b.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                          b.movedTo
                            ? 'border-slate-200 bg-slate-100/70 text-slate-9000 line-through'
                            : 'border-slate-200 bg-slate-50 text-slate-800'
                        }`}
                      >
                        <span className="truncate">{b.title}</span>
                        <span className="shrink-0 tabular-nums text-[11px] text-slate-500">
                          {b.movedTo ? `→ ${formatShortDate(b.movedTo)}` : b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* DAY VIEW */}
      {mode === 'day' && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <Badge tone="sky">
                Week {currentFocusDay.weekNumber} · Day {currentFocusDay.dayNumber}
              </Badge>
              <h2 className="mt-1.5 text-lg font-bold text-slate-900">{currentFocusDay.theme}</h2>
              <p className="text-xs text-slate-500">{formatFullDate(currentFocusDay.date)}</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={currentFocusDay.date}
                onChange={(e) => setSelectedDayDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
              >
                {state.days.map((d) => (
                  <option key={d.id} value={d.date}>
                    D{d.dayNumber} ({formatShortDate(d.date)}) — {d.dayOfWeek.slice(0, 3)}
                  </option>
                ))}
              </select>
              <Button size="sm" variant="primary" onClick={() => setActiveTab('today')}>
                Open in Today
              </Button>
            </div>
          </div>

          <div className="space-y-2.5">
            {currentFocusDay.blocks.map((b) => (
              <div
                key={b.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5"
              >
                <div>
                  <div className="text-xs font-semibold text-sky-600 tabular-nums">
                    {b.timeRange} · {b.targetMinutes}m target
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">{b.title}</div>
                  <div className="text-xs text-slate-500">{b.subtitle}</div>
                </div>
                <Badge
                  tone={
                    b.status === 'completed'
                      ? 'emerald'
                      : b.status === 'partial'
                        ? 'amber'
                        : b.status === 'skipped'
                          ? 'rose'
                          : 'slate'
                  }
                >
                  {b.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Inspect Day & Reschedule Modal */}
      <Modal
        open={Boolean(inspectDay)}
        onClose={() => setInspectDayId(null)}
        title={
          inspectDay
            ? `Day ${inspectDay.dayNumber} · ${inspectDay.dayOfWeek}, ${formatShortDate(inspectDay.date)}`
            : ''
        }
        subtitle={inspectDay ? `Week ${inspectDay.weekNumber} — ${inspectDay.theme}` : undefined}
        maxWidth="max-w-2xl"
      >
        {inspectDay && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {inspectDay.milestone && <Badge tone="amber">{inspectDay.milestone}</Badge>}
                <Badge tone="sky">
                  <CalendarIcon className="h-3 w-3" />
                  {formatMinutes(getDayTotalMinutes(inspectDay))} logged
                </Badge>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setSelectedDayDate(inspectDay.date);
                  setInspectDayId(null);
                  setActiveTab('today');
                }}
              >
                Focus This Day
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="space-y-3">
              {inspectDay.blocks.map((block) => {
                const laterDays = state.days.filter((d) => d.dayNumber > inspectDay.dayNumber);
                return (
                  <div
                    key={block.id}
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      block.movedTo
                        ? 'border-slate-200 bg-slate-100/70 opacity-60'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-sky-600 tabular-nums">
                          {block.timeRange} · {block.targetMinutes}m
                        </div>
                        <div className="text-sm font-semibold text-slate-900 mt-0.5">
                          {block.title}
                        </div>
                        <div className="text-xs text-slate-500">{block.subtitle}</div>
                        {block.link && (
                          <a
                            href={block.link}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs text-sky-600 hover:underline"
                          >
                            Practice link <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      {!block.movedTo && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockStatus(
                                inspectDay.id,
                                block.id,
                                block.status === 'completed' ? 'pending' : 'completed'
                              )
                            }
                            className={`rounded-lg border p-1.5 cursor-pointer ${
                              block.status === 'completed'
                                ? 'border-emerald-400 bg-emerald-100 text-emerald-700'
                                : 'border-slate-300 text-slate-500 hover:text-emerald-700'
                            }`}
                            title="Mark Done"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockStatus(
                                inspectDay.id,
                                block.id,
                                block.status === 'partial' ? 'pending' : 'partial'
                              )
                            }
                            className={`rounded-lg border p-1.5 cursor-pointer ${
                              block.status === 'partial'
                                ? 'border-amber-400 bg-amber-100 text-amber-800'
                                : 'border-slate-300 text-slate-500 hover:text-amber-800'
                            }`}
                            title="Mark Partial"
                          >
                            <Circle className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockStatus(
                                inspectDay.id,
                                block.id,
                                block.status === 'skipped' ? 'pending' : 'skipped'
                              )
                            }
                            className={`rounded-lg border p-1.5 cursor-pointer ${
                              block.status === 'skipped'
                                ? 'border-rose-400 bg-rose-100 text-rose-700'
                                : 'border-slate-300 text-slate-500 hover:text-rose-700'
                            }`}
                            title="Mark Skipped"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {block.movedTo ? (
                      <div className="text-xs text-amber-800">
                        Rescheduled forward to {formatFullDate(block.movedTo)}
                      </div>
                    ) : (
                      laterDays.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                          <span className="text-[11px] text-slate-9000">Reschedule:</span>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleMoveBlock(inspectDay, block.id, 'tomorrow')}
                          >
                            → Tomorrow
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleMoveBlock(inspectDay, block.id, 'sunday')}
                          >
                            → Sunday
                          </Button>
                          <select
                            value={rescheduleTargetMap[block.id] || ''}
                            onChange={(e) =>
                              setRescheduleTargetMap((m) => ({ ...m, [block.id]: e.target.value }))
                            }
                            className="rounded-lg border border-slate-300 bg-slate-100 px-2 py-1 text-[11px] text-slate-800"
                          >
                            <option value="">Pick day...</option>
                            {laterDays.map((ld) => (
                              <option key={ld.id} value={ld.id}>
                                D{ld.dayNumber} ({formatShortDate(ld.date)})
                              </option>
                            ))}
                          </select>
                          {rescheduleTargetMap[block.id] && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handleMoveBlock(inspectDay, block.id, 'custom')}
                            >
                              Move
                            </Button>
                          )}
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>

            {(inspectDay.nightlyLog.whatClicked ||
              inspectDay.nightlyLog.whatConfusedMe ||
              inspectDay.nightlyLog.tomorrowProblem) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1.5 text-xs">
                <div className="font-semibold text-slate-700">Nightly Reflection Notes</div>
                {inspectDay.nightlyLog.whatClicked && (
                  <p className="text-emerald-700">
                    <span className="font-semibold">Clicked:</span> {inspectDay.nightlyLog.whatClicked}
                  </p>
                )}
                {inspectDay.nightlyLog.whatConfusedMe && (
                  <p className="text-amber-800">
                    <span className="font-semibold">Confused:</span> {inspectDay.nightlyLog.whatConfusedMe}
                  </p>
                )}
                {inspectDay.nightlyLog.tomorrowProblem && (
                  <p className="text-sky-700">
                    <span className="font-semibold">Tomorrow:</span> {inspectDay.nightlyLog.tomorrowProblem}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
