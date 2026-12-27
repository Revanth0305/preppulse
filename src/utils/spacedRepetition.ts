import type { RevisionHistoryEvent, RevisionItem } from '../types';
import { addDaysISO, diffDaysISO } from './dates';

/**
 * Confidence-based spaced repetition schedules matching the PrepPulse plan:
 * - Confidence 1–2: +1d -> +3d -> +7d -> +14d
 * - Confidence 3:   +3d -> +7d -> +14d -> +30d
 * - Confidence 4:   +7d -> +21d
 * - Confidence 5:   +14d -> +30d
 */
export function getIntervalSchedule(confidence: number): number[] {
  const clamped = Math.max(1, Math.min(5, Math.round(confidence)));
  if (clamped <= 2) return [1, 3, 7, 14];
  if (clamped === 3) return [3, 7, 14, 30];
  if (clamped === 4) return [7, 21];
  return [14, 30];
}

export function computeNextInterval(
  confidence: number,
  currentStage: number,
  previousConfidence?: number
): { intervalDays: number; nextStage: number } {
  const clamped = Math.max(1, Math.min(5, Math.round(confidence)));
  const schedule = getIntervalSchedule(clamped);

  // If confidence dropped into a weaker tier (or is 1-2), reset stage to 0 for tight recall.
  if (previousConfidence !== undefined && clamped < previousConfidence) {
    return { intervalDays: schedule[0], nextStage: 0 };
  }
  if (clamped <= 2 && previousConfidence === undefined) {
    return { intervalDays: schedule[0], nextStage: 0 };
  }

  // Same tier or improved confidence: advance safely within schedule bounds.
  const nextStage =
    previousConfidence === undefined
      ? 0
      : clamped > previousConfidence
        ? 0
        : Math.min(currentStage + 1, schedule.length - 1);

  return {
    intervalDays: schedule[nextStage],
    nextStage,
  };
}

export function scheduleNextRevisionDate(
  fromDateISO: string,
  confidence: number,
  stage = 0,
  previousConfidence?: number
): { nextDueDate: string; intervalDays: number; nextStage: number } {
  const { intervalDays, nextStage } = computeNextInterval(confidence, stage, previousConfidence);
  return {
    nextDueDate: addDaysISO(fromDateISO, intervalDays),
    intervalDays,
    nextStage,
  };
}

export function applyRevisionReview(
  item: RevisionItem,
  newConfidence: number,
  reviewDateISO: string,
  note?: string
): RevisionItem {
  const { nextDueDate, intervalDays, nextStage } = scheduleNextRevisionDate(
    reviewDateISO,
    newConfidence,
    item.stage,
    item.confidence
  );
  const wasOnTime = diffDaysISO(reviewDateISO, item.nextDueDate) <= 0;

  const event: RevisionHistoryEvent = {
    date: reviewDateISO,
    confidence: Math.max(1, Math.min(5, Math.round(newConfidence))),
    scheduledIntervalDays: intervalDays,
    wasOnTime,
    note: note?.trim() || undefined,
  };

  return {
    ...item,
    confidence: event.confidence,
    stage: nextStage,
    intervalDays,
    lastReviewedDate: reviewDateISO,
    nextDueDate,
    history: [...item.history, event],
  };
}

export type RevisionBucket = 'overdue' | 'today' | 'upcoming7' | 'later';

export function classifyRevisionBucket(nextDueDate: string, todayISO: string): RevisionBucket {
  const diff = diffDaysISO(nextDueDate, todayISO);
  if (diff < 0) return 'overdue';
  if (diff === 0) return 'today';
  if (diff <= 7) return 'upcoming7';
  return 'later';
}

export function groupRevisionsByBucket(items: RevisionItem[], todayISO: string) {
  const sorted = [...items].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
  return {
    overdue: sorted.filter((i) => classifyRevisionBucket(i.nextDueDate, todayISO) === 'overdue'),
    today: sorted.filter((i) => classifyRevisionBucket(i.nextDueDate, todayISO) === 'today'),
    upcoming7: sorted.filter((i) => classifyRevisionBucket(i.nextDueDate, todayISO) === 'upcoming7'),
    later: sorted.filter((i) => classifyRevisionBucket(i.nextDueDate, todayISO) === 'later'),
  };
}
