import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  ExternalLink,
  Moon,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  SkipForward,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { BlockStatus, StudyBlock } from '../types';
import { useApp } from '../context/AppContext';
import { formatFullDate, formatMinutes } from '../utils/dates';
import { groupRevisionsByBucket } from '../utils/spacedRepetition';
import { Badge, Button, Card, ConfidencePicker } from './ui';
import { QuickLogProblemModal } from './CodingLogView';

interface TimerPhase {
  label: string;
  minutes: number;
  blockOrder?: number;
}

const NORMAL_PHASES: TimerPhase[] = [
  { label: 'Block 1 · DSA (No AI)', minutes: 50, blockOrder: 1 },
  { label: 'Break · Water & Reset', minutes: 5 },
  { label: 'Block 2 · Deep Core', minutes: 50, blockOrder: 2 },
  { label: 'Block 3 · 3-Line Log', minutes: 10, blockOrder: 3 },
];

const LATE_NIGHT_PHASES: TimerPhase[] = [
  { label: 'MVP · 1 DSA Problem', minutes: 40, blockOrder: 1 },
  { label: 'MVP · Revision & Log', minutes: 20, blockOrder: 3 },
];

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function TodayView() {
  const {
    state,
    todayISO,
    selectedDayDate,
    setSelectedDayDate,
    setActiveTab,
    updateBlockStatus,
    updateBlockMinutes,
    updateBlockConfidence,
    toggleLateNightMode,
    updateNightlyLog,
    notify,
  } = useApp();

  const dayIndex = state.days.findIndex((d) => d.date === selectedDayDate);
  const day = state.days[dayIndex >= 0 ? dayIndex : 0];
  const isBeforeStart = todayISO < (state.days[0]?.date || '2026-12-28');

  const phases = day.lateNightMode ? LATE_NIGHT_PHASES : NORMAL_PHASES;
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(phases[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [elapsedInPhase, setElapsedInPhase] = useState(0);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const prevLateNightRef = useRef(day.lateNightMode);

  useEffect(() => {
    if (prevLateNightRef.current !== day.lateNightMode) {
      prevLateNightRef.current = day.lateNightMode;
      const nextPhases = day.lateNightMode ? LATE_NIGHT_PHASES : NORMAL_PHASES;
      setRunning(false);
      setPhaseIdx(0);
      setSecondsLeft(nextPhases[0].minutes * 60);
      setElapsedInPhase(0);
    }
  }, [day.lateNightMode]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          notify(`Timer finished: ${phases[phaseIdx]?.label || 'Session'}`, 'info');
          return 0;
        }
        return prev - 1;
      });
      setElapsedInPhase((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phaseIdx, phases, notify]);

  const currentPhase = phases[phaseIdx] || phases[0];
  const totalPhaseSecs = currentPhase.minutes * 60;
  const progressPct = Math.min(100, Math.round(((totalPhaseSecs - secondsLeft) / totalPhaseSecs) * 100));

  const switchPhase = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(phases.length - 1, idx));
    setRunning(false);
    setPhaseIdx(safeIdx);
    setSecondsLeft(phases[safeIdx].minutes * 60);
    setElapsedInPhase(0);
  };

  const logElapsedToBlock = () => {
    const mins = Math.max(1, Math.round(elapsedInPhase / 60));
    const targetBlock =
      day.blocks.find((b) => b.order === currentPhase.blockOrder) || day.blocks[0];
    if (!targetBlock) return;
    updateBlockMinutes(day.id, targetBlock.id, targetBlock.actualMinutes + mins);
    setElapsedInPhase(0);
    notify(`Logged +${mins} min to "${targetBlock.title}".`);
  };

  const revisionBuckets = useMemo(
    () => groupRevisionsByBucket(state.revisionItems, todayISO),
    [state.revisionItems, todayISO]
  );
  const dueCount = revisionBuckets.overdue.length + revisionBuckets.today.length;

  const activeBlocks = day.blocks.filter((b) => !b.movedTo);
  const visibleBlocks: StudyBlock[] = day.lateNightMode
    ? [
        ...(activeBlocks.find((b) => b.order === 1)
          ? [{ ...activeBlocks.find((b) => b.order === 1)!, timeRange: '40 min MVP', targetMinutes: 40 }]
          : []),
        {
          id: `${day.id}-mvp-rev`,
          order: 3,
          timeRange: '20 min MVP',
          title: 'Revision Queue + Quick 3-Line Log',
          subtitle: dueCount > 0 ? `${dueCount} revision item(s) due — clear them and sleep!` : 'Review yesterday’s notes, log 3 lines, and sleep!',
          type: 'revision',
          targetMinutes: 20,
          actualMinutes: activeBlocks.find((b) => b.order === 3)?.actualMinutes || 0,
          status: activeBlocks.find((b) => b.order === 3)?.status || 'pending',
        },
      ]
    : activeBlocks;

  const totalActual = activeBlocks.reduce((s, b) => s + (b.actualMinutes || 0), 0);
  const totalTarget = day.lateNightMode
    ? 60
    : activeBlocks.reduce((s, b) => s + (b.targetMinutes || 0), 0);

  const completedCount = activeBlocks.filter((b) => b.status === 'completed').length;

  const jumpDay = (delta: number) => {
    const next = state.days[Math.max(0, Math.min(state.days.length - 1, dayIndex + delta))];
    if (next) setSelectedDayDate(next.date);
  };

  const statusBtn = (blockId: string, cur: BlockStatus, target: BlockStatus, label: string) => {
    const active = cur === target;
    const tone =
      target === 'completed'
        ? active
          ? 'bg-emerald-100 text-emerald-700 border-emerald-400'
          : 'border-slate-300 bg-slate-50 text-slate-500 hover:text-emerald-700'
        : target === 'partial'
          ? active
            ? 'bg-amber-100 text-amber-800 border-amber-400'
            : 'border-slate-300 bg-slate-50 text-slate-500 hover:text-amber-800'
          : active
            ? 'bg-rose-100 text-rose-700 border-rose-400'
            : 'border-slate-300 bg-slate-50 text-slate-500 hover:text-rose-700';

    const realBlockId =
      blockId.endsWith('-mvp-rev') ? activeBlocks.find((b) => b.order === 3)?.id || blockId : blockId;

    return (
      <button
        type="button"
        onClick={() => updateBlockStatus(day.id, realBlockId, active ? 'pending' : target)}
        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${tone}`}
      >
        {target === 'completed' && <CheckCircle2 className="h-3.5 w-3.5" />}
        {target === 'partial' && <Circle className="h-3.5 w-3.5" />}
        {target === 'skipped' && <XCircle className="h-3.5 w-3.5" />}
        {label}
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sky">Week {day.weekNumber} · Day {day.dayNumber}</Badge>
            <Badge tone={day.isRestReviewDay ? 'teal' : 'slate'}>{day.dayOfWeek}</Badge>
            {day.milestone && <Badge tone="amber">{day.milestone}</Badge>}
            {isBeforeStart && day.dayNumber === 1 && (
              <Badge tone="violet">Starts {formatFullDate(state.settings.startDate)}</Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {day.theme}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
            {formatFullDate(day.date)} · {formatMinutes(totalActual)} / {formatMinutes(totalTarget)} logged ({completedCount}/{activeBlocks.length} blocks)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => jumpDay(-1)}
              disabled={dayIndex <= 0}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-medium text-slate-700 tabular-nums">
              D{day.dayNumber}/56
            </span>
            <button
              type="button"
              onClick={() => jumpDay(1)}
              disabled={dayIndex >= state.days.length - 1}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Button variant="primary" size="sm" onClick={() => setLogModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Log Problem
          </Button>
        </div>
      </div>

      {/* Due Revisions Banner */}
      {dueCount > 0 ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <Repeat className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-violet-900">
                {dueCount} {dueCount === 1 ? 'topic' : 'topics'} due for revision tonight
              </div>
              <div className="text-xs text-violet-700">
                {revisionBuckets.overdue.length} overdue · {revisionBuckets.today.length} due today
              </div>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setActiveTab('revisions')}>
            Revise Now
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-xs text-slate-500">
          <span className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            Revision queue clear tonight — 0 overdue, 0 due today.
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('revisions')}
            className="text-sky-600 hover:underline cursor-pointer"
          >
            View Queue
          </button>
        </div>
      )}

      {/* Focus Timer + Late Night Toggle */}
      <Card className="bg-gradient-to-br from-white via-sky-50/50 to-indigo-50/40 border-sky-200">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Clock className="h-3.5 w-3.5 text-sky-600" />
                <span>{currentPhase.label}</span>
              </div>
              <button
                type="button"
                onClick={() => toggleLateNightMode(day.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  day.lateNightMode
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-300 bg-slate-100 text-slate-700 hover:border-slate-400'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                {day.lateNightMode ? 'Late-Night 60m Mode ON' : 'Late-Night 60m Mode'}
              </button>
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <div className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 tabular-nums">
                {formatClock(secondsLeft)}
              </div>
              <div className="text-xs text-slate-500">
                Preset: {day.lateNightMode ? '40 / 20 min MVP' : '50 / 5 / 50 / 10 min'}
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {phases.map((p, idx) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => switchPhase(idx)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                    idx === phaseIdx
                      ? 'border-sky-300 bg-sky-50 text-sky-700'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {p.minutes}m {p.blockOrder ? `B${p.blockOrder}` : 'Break'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch lg:min-w-[190px]">
            <Button
              variant={running ? 'secondary' : 'primary'}
              onClick={() => setRunning((r) => !r)}
              className="flex-1 lg:flex-none"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause Timer' : 'Start Focus'}
            </Button>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => switchPhase(phaseIdx)}
                title="Reset current phase"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => switchPhase((phaseIdx + 1) % phases.length)}
                title="Next phase"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Next
              </Button>
            </div>
            {elapsedInPhase >= 60 && (
              <Button variant="success" size="sm" onClick={logElapsedToBlock}>
                Log +{Math.round(elapsedInPhase / 60)}m to Block
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Pre-scheduled Study Blocks */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          {day.lateNightMode ? 'Late-Night Minimum Viable Plan (60 min)' : 'Tonight’s Pre-Scheduled Blocks'}
        </h2>
        {visibleBlocks.map((block) => {
          const realBlock =
            block.id.endsWith('-mvp-rev')
              ? activeBlocks.find((b) => b.order === 3) || block
              : block;
          const borderColor =
            realBlock.status === 'completed'
              ? 'border-emerald-300'
              : realBlock.status === 'partial'
                ? 'border-amber-300'
                : realBlock.status === 'skipped'
                  ? 'border-rose-300'
                  : 'border-slate-200';

          return (
            <Card key={block.id} className={`${borderColor} transition-colors`}>
              <div className="flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-sky-600 tabular-nums">
                        {block.timeRange}
                      </span>
                      <Badge tone="slate">{block.targetMinutes}m target</Badge>
                      {block.pattern && <Badge tone="violet">{block.pattern}</Badge>}
                      {block.rescheduledFrom && (
                        <Badge tone="amber">Moved from {block.rescheduledFrom}</Badge>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                      {block.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-500">{block.subtitle}</p>
                    {block.link && (
                      <a
                        href={block.link}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
                      >
                        Open Practice Link <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {statusBtn(block.id, realBlock.status, 'completed', 'Done')}
                    {statusBtn(block.id, realBlock.status, 'partial', 'Partial')}
                    {statusBtn(block.id, realBlock.status, 'skipped', 'Skip')}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Confidence:</span>
                    <ConfidencePicker
                      compact
                      value={realBlock.confidence}
                      onChange={(c) => updateBlockConfidence(day.id, realBlock.id, c)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-500" htmlFor={`mins-${block.id}`}>
                      Actual mins:
                    </label>
                    <input
                      id={`mins-${block.id}`}
                      type="number"
                      min={0}
                      max={600}
                      value={realBlock.actualMinutes}
                      onChange={(e) =>
                        updateBlockMinutes(day.id, realBlock.id, Number(e.target.value) || 0)
                      }
                      className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* 3-Line Nightly Log */}
      <Card>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">3-Line Nightly Log</h2>
            <p className="text-xs text-slate-500">Auto-saved locally · then shut the laptop &amp; sleep.</p>
          </div>
          {day.nightlyLog.updatedAt && <Badge tone="emerald">Saved</Badge>}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-emerald-700">
              1. What clicked tonight
            </label>
            <textarea
              rows={3}
              value={day.nightlyLog.whatClicked}
              onChange={(e) => updateNightlyLog(day.id, { whatClicked: e.target.value })}
              placeholder="e.g., HashMap bucket collisions finally made sense..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none resize-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-amber-800">
              2. What confused me
            </label>
            <textarea
              rows={3}
              value={day.nightlyLog.whatConfusedMe}
              onChange={(e) => updateNightlyLog(day.id, { whatConfusedMe: e.target.value })}
              placeholder="e.g., Why equals() must match hashCode()..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none resize-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-sky-700">
              3. Tomorrow’s exact problem
            </label>
            <textarea
              rows={3}
              value={day.nightlyLog.tomorrowProblem}
              onChange={(e) => updateNightlyLog(day.id, { tomorrowProblem: e.target.value })}
              placeholder="e.g., Two Sum in Java without hints..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none resize-none"
            />
          </div>
        </div>
      </Card>

      <QuickLogProblemModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        defaultDate={day.date}
      />
    </div>
  );
}
