import type { AppState, StudyDay } from '../types';
import { diffDaysISO } from './dates';

export type DayVisualStatus = 'done' | 'partial' | 'missed' | 'upcoming' | 'revision' | 'rest';

export function getDayCoreStatus(day: StudyDay, todayISO: string): DayVisualStatus {
  const activeBlocks = day.blocks.filter((b) => !b.movedTo);
  if (activeBlocks.length === 0) return 'upcoming';

  const completed = activeBlocks.filter((b) => b.status === 'completed').length;
  const partial = activeBlocks.filter((b) => b.status === 'partial').length;
  const skipped = activeBlocks.filter((b) => b.status === 'skipped').length;

  if (completed === activeBlocks.length) return 'done';
  if (completed > 0 || partial > 0) return 'partial';

  const isPast = diffDaysISO(day.date, todayISO) < 0;
  if (skipped === activeBlocks.length || (isPast && completed === 0 && partial === 0)) {
    return day.isRestReviewDay ? 'rest' : 'missed';
  }
  if (day.isRestReviewDay) return 'rest';
  return 'upcoming';
}

export function getDayTotalMinutes(day: StudyDay): number {
  return day.blocks.reduce((sum, b) => sum + (b.actualMinutes || 0), 0);
}

export function isDayActiveForStreak(day: StudyDay): boolean {
  return day.blocks.some(
    (b) => !b.movedTo && (b.status === 'completed' || b.status === 'partial')
  );
}

export interface AnalyticsSummary {
  currentStreak: number;
  longestStreak: number;
  neverMissTwiceAlert: boolean;
  totalMinutesLogged: number;
  totalHoursLogged: number;
  totalProblemsLogged: number;
  totalAttemptsLogged: number;
  solvedColdCount: number;
  smallHintCount: number;
  readSolutionCount: number;
  coldPercentage: number;
  sqlQueriesWritten: number;
  applicationsSent: number;
  onTimeRevisionRate: number;
  overdueRevisionCount: number;
  totalRevisionsDone: number;
  topicsMasteredCount: number;
  totalTopicsCount: number;
  defenseReadinessPct: number;
  patternStats: {
    pattern: string;
    attempts: number;
    avgConfidence: number;
    coldPct: number;
    avgMinutes: number;
  }[];
  weakestPatterns: {
    pattern: string;
    attempts: number;
    avgConfidence: number;
    coldPct: number;
  }[];
  weeklyHours: {
    week: string;
    weekNumber: number;
    actualHours: number;
    targetHours: number;
  }[];
  applicationFunnel: {
    stage: string;
    count: number;
  }[];
}

export function computeAnalytics(state: AppState, todayISO: string): AnalyticsSummary {
  const sortedDays = [...state.days].sort((a, b) => a.date.localeCompare(b.date));

  // Longest streak across all 56 days
  let longestStreak = 0;
  let running = 0;
  for (const day of sortedDays) {
    if (isDayActiveForStreak(day)) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  // Current streak walking backward from latest active day <= today (or today if active)
  const upToToday = sortedDays.filter((d) => diffDaysISO(d.date, todayISO) <= 0);
  let currentStreak = 0;
  for (let i = upToToday.length - 1; i >= 0; i--) {
    const day = upToToday[i];
    if (isDayActiveForStreak(day)) {
      currentStreak += 1;
    } else if (i === upToToday.length - 1 && day.date === todayISO) {
      // Today hasn't finished yet (e.g., before 9:30 PM); allow yesterday's streak to stay alive
      continue;
    } else {
      break;
    }
  }

  // Never Miss Twice warning: last 2 strictly past days within the plan are both inactive
  const pastDays = sortedDays.filter((d) => diffDaysISO(d.date, todayISO) < 0);
  const neverMissTwiceAlert =
    pastDays.length >= 2 &&
    !isDayActiveForStreak(pastDays[pastDays.length - 1]) &&
    !isDayActiveForStreak(pastDays[pastDays.length - 2]);

  // Total minutes & weekly hours
  const totalMinutesLogged = state.days.reduce((sum, d) => sum + getDayTotalMinutes(d), 0);
  const weeklyHours = [1, 2, 3, 4, 5, 6, 7, 8].map((weekNum) => {
    const mins = state.days
      .filter((d) => d.weekNumber === weekNum)
      .reduce((sum, d) => sum + getDayTotalMinutes(d), 0);
    return {
      week: `W${weekNum}`,
      weekNumber: weekNum,
      actualHours: Number((mins / 60).toFixed(1)),
      targetHours: state.settings.weeklyTargetHours,
    };
  });

  // Coding stats based on latest attempt per problem + total attempts
  let totalAttemptsLogged = 0;
  let solvedColdCount = 0;
  let smallHintCount = 0;
  let readSolutionCount = 0;
  let sqlQueriesWritten = 0;

  const patternMap = new Map<
    string,
    { attempts: number; confSum: number; cold: number; timeSum: number }
  >();

  for (const entry of state.codingEntries) {
    if (entry.track === 'SQL') {
      sqlQueriesWritten += 1;
    }
    const latest = entry.attempts[entry.attempts.length - 1];
    if (latest) {
      if (latest.independence === 'Solved Cold') solvedColdCount += 1;
      else if (latest.independence === 'Small Hint') smallHintCount += 1;
      else readSolutionCount += 1;
    }

    for (const att of entry.attempts) {
      totalAttemptsLogged += 1;
      const cur = patternMap.get(entry.pattern) || {
        attempts: 0,
        confSum: 0,
        cold: 0,
        timeSum: 0,
      };
      cur.attempts += 1;
      cur.confSum += att.confidence;
      cur.cold += att.independence === 'Solved Cold' ? 1 : 0;
      cur.timeSum += att.timeMinutes;
      patternMap.set(entry.pattern, cur);
    }
  }

  const totalProblemsLogged = state.codingEntries.length;
  const coldPercentage =
    totalProblemsLogged > 0 ? Math.round((solvedColdCount / totalProblemsLogged) * 100) : 0;

  const patternStats = Array.from(patternMap.entries())
    .map(([pattern, v]) => ({
      pattern,
      attempts: v.attempts,
      avgConfidence: Number((v.confSum / v.attempts).toFixed(1)),
      coldPct: Math.round((v.cold / v.attempts) * 100),
      avgMinutes: Math.round(v.timeSum / v.attempts),
    }))
    .sort((a, b) => a.avgConfidence - b.avgConfidence || a.coldPct - b.coldPct);

  const weakestPatterns = patternStats.slice(0, 3).map(({ pattern, attempts, avgConfidence, coldPct }) => ({
    pattern,
    attempts,
    avgConfidence,
    coldPct,
  }));

  // Revision health
  const overdueRevisionCount = state.revisionItems.filter(
    (item) => diffDaysISO(item.nextDueDate, todayISO) < 0
  ).length;
  const allReviewEvents = state.revisionItems.flatMap((i) => i.history);
  const totalRevisionsDone = allReviewEvents.length;
  const onTimeCount = allReviewEvents.filter((e) => e.wasOnTime).length;
  const onTimeRevisionRate =
    totalRevisionsDone > 0 ? Math.round((onTimeCount / totalRevisionsDone) * 100) : 0;

  // Topics mastery
  const topicsMasteredCount = state.topics.filter((t) => t.status === 'can_explain_cold').length;
  const totalTopicsCount = state.topics.length;

  // Project defense readiness
  let defenseChecksTotal = 0;
  let defenseChecksDone = 0;
  for (const pd of state.projectDefenses) {
    defenseChecksTotal += 4; // memo, schema, bug, metrics
    if (pd.recordedMemoDone) defenseChecksDone += 1;
    if (pd.schemaDrawn) defenseChecksDone += 1;
    if (pd.trickyBugReady) defenseChecksDone += 1;
    if (pd.metricsReady) defenseChecksDone += 1;
    for (const q of pd.questions) {
      defenseChecksTotal += 1;
      if (q.ready) defenseChecksDone += 1;
    }
  }
  const defenseReadinessPct =
    defenseChecksTotal > 0 ? Math.round((defenseChecksDone / defenseChecksTotal) * 100) : 0;

  // Application funnel (cumulative pipeline counts)
  const apps = state.jobApplications;
  const stageCount = (statuses: string[]) =>
    apps.filter((a) => statuses.includes(a.status)).length;

  const applicationFunnel = [
    { stage: 'Applied', count: apps.length },
    { stage: 'Screening', count: stageCount(['Screening', 'Round 1', 'Round 2', 'Offer']) },
    { stage: 'Round 1', count: stageCount(['Round 1', 'Round 2', 'Offer']) },
    { stage: 'Round 2', count: stageCount(['Round 2', 'Offer']) },
    { stage: 'Offer', count: stageCount(['Offer']) },
  ];

  return {
    currentStreak,
    longestStreak,
    neverMissTwiceAlert,
    totalMinutesLogged,
    totalHoursLogged: Number((totalMinutesLogged / 60).toFixed(1)),
    totalProblemsLogged,
    totalAttemptsLogged,
    solvedColdCount,
    smallHintCount,
    readSolutionCount,
    coldPercentage,
    sqlQueriesWritten,
    applicationsSent: apps.length,
    onTimeRevisionRate,
    overdueRevisionCount,
    totalRevisionsDone,
    topicsMasteredCount,
    totalTopicsCount,
    defenseReadinessPct,
    patternStats,
    weakestPatterns,
    weeklyHours,
    applicationFunnel,
  };
}

export interface SundayReviewData {
  weekNumber: number;
  plannedHours: number;
  actualHours: number;
  dsaCold: number;
  dsaHint: number;
  dsaSolution: number;
  sqlQueriesWritten: number;
  applicationsSent: number;
  slippedTopics: string[];
  suggestedFocus: string;
}

export function generateSundayReview(state: AppState, weekNumber: number): SundayReviewData {
  const weekDays = state.days.filter((d) => d.weekNumber === weekNumber);
  const weekDates = new Set(weekDays.map((d) => d.date));

  const actualMins = weekDays.reduce((s, d) => s + getDayTotalMinutes(d), 0);
  const plannedHours = state.settings.weeklyTargetHours;
  const actualHours = Number((actualMins / 60).toFixed(1));

  const weekEntries = state.codingEntries.filter(
    (e) => e.weekNumber === weekNumber || weekDates.has(e.dayDate)
  );
  let dsaCold = 0;
  let dsaHint = 0;
  let dsaSolution = 0;
  let sqlQueriesWritten = 0;

  for (const e of weekEntries) {
    if (e.track === 'SQL') sqlQueriesWritten += 1;
    const latest = e.attempts[e.attempts.length - 1];
    if (!latest) continue;
    if (e.track === 'DSA') {
      if (latest.independence === 'Solved Cold') dsaCold += 1;
      else if (latest.independence === 'Small Hint') dsaHint += 1;
      else dsaSolution += 1;
    }
  }

  const applicationsSent = state.jobApplications.filter((a) =>
    weekDates.has(a.dateApplied)
  ).length;

  const slippedTopics = weekDays
    .flatMap((d) =>
      d.blocks
        .filter((b) => !b.movedTo && (b.status === 'skipped' || b.status === 'partial'))
        .map((b) => `D${d.dayNumber}: ${b.title}`)
    )
    .slice(0, 6);

  const hintOrSolution = weekEntries
    .filter((e) => {
      const latest = e.attempts[e.attempts.length - 1];
      return latest && latest.independence !== 'Solved Cold';
    })
    .map((e) => e.pattern);

  const uniqueWeak = Array.from(new Set(hintOrSolution)).slice(0, 2);

  let suggestedFocus = 'Stay consistent with next week’s scheduled blocks and keep logging attempts.';
  if (uniqueWeak.length > 0) {
    suggestedFocus = `Re-solve missed ${uniqueWeak.join(' & ')} problems completely cold before starting new ones.`;
  } else if (slippedTopics.length > 0) {
    suggestedFocus = `Clear ${slippedTopics.length} slipped/partial block${slippedTopics.length > 1 ? 's' : ''} during Sunday review or Friday blank-editor rep.`;
  } else if (applicationsSent === 0 && weekNumber >= 1) {
    suggestedFocus = 'Protect Saturday’s 60-minute outreach block to hit 10–15 targeted applications.';
  }

  return {
    weekNumber,
    plannedHours,
    actualHours,
    dsaCold,
    dsaHint,
    dsaSolution,
    sqlQueriesWritten,
    applicationsSent,
    slippedTopics,
    suggestedFocus,
  };
}
