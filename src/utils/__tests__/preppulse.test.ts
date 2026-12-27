import { describe, expect, it } from 'vitest';
import { createInitialState, shiftDaysToStartDate } from '../../data/seedData';
import {
  applyRevisionReview,
  classifyRevisionBucket,
  computeNextInterval,
  getIntervalSchedule,
  scheduleNextRevisionDate,
} from '../spacedRepetition';
import { generateStudyCalendarICS } from '../icsExport';
import { computeAnalytics, generateSundayReview } from '../analytics';
import { validateImportedState } from '../exportBackup';
import { hasAnyUserProgress, resolveSyncDirection } from '../cloudSync';
import type { RevisionItem } from '../../types';

describe('Seed data integrity (zero fabricated progress)', () => {
  it('pre-seeds exactly 56 days starting Mon, Dec 28, 2026 with zero progress', () => {
    const state = createInitialState('2026-12-28', 'Java');
    expect(state.days).toHaveLength(56);
    expect(state.days[0].date).toBe('2026-12-28');
    expect(state.days[0].dayOfWeek).toBe('Monday');
    expect(state.days[55].date).toBe('2027-02-21');
    expect(state.days[55].dayOfWeek).toBe('Sunday');

    // Milestones at W2, W4, W6, W8
    const milestones = state.days.filter((d) => Boolean(d.milestone)).map((d) => d.milestone);
    expect(milestones).toHaveLength(4);
    expect(milestones.some((m) => m?.includes('Foundations Check'))).toBe(true);
    expect(milestones.some((m) => m?.includes('DB Locks'))).toBe(true);
    expect(milestones.some((m) => m?.includes('DermaLens/DocuVerify'))).toBe(true);
    expect(milestones.some((m) => m?.includes('Full Mock Round 2'))).toBe(true);

    // Zero fabricated progress
    expect(state.codingEntries).toHaveLength(0);
    expect(state.revisionItems).toHaveLength(0);
    expect(state.feedbackEntries).toHaveLength(0);
    expect(state.jobApplications).toHaveLength(0);
    expect(state.weeklySnapshots).toHaveLength(0);
    expect(state.days.every((d) => d.blocks.every((b) => b.status === 'pending' && b.actualMinutes === 0))).toBe(true);
    expect(state.topics.every((t) => t.status === 'not_started')).toBe(true);
    expect(state.projectDefenses).toHaveLength(3);
    expect(
      state.projectDefenses.every(
        (p) => !p.recordedMemoDone && !p.schemaDrawn && !p.trickyBugReady && !p.metricsReady && p.questions.every((q) => !q.ready)
      )
    ).toBe(true);
  });

  it('re-dates all 56 days cleanly when startDate changes while preserving notes', () => {
    const state = createInitialState('2026-12-28', 'Java');
    state.days[0].nightlyLog.whatClicked = 'HashMap resizing';
    const shifted = shiftDaysToStartDate(state.days, '2027-01-04');
    expect(shifted[0].date).toBe('2027-01-04');
    expect(shifted[0].dayOfWeek).toBe('Monday');
    expect(shifted[55].date).toBe('2027-02-28');
    expect(shifted[0].nightlyLog.whatClicked).toBe('HashMap resizing');
  });
});

describe('Spaced-repetition interval engine (SM-2 confidence schedule)', () => {
  it('returns exact interval tiers for confidence 1–5', () => {
    expect(getIntervalSchedule(1)).toEqual([1, 3, 7, 14]);
    expect(getIntervalSchedule(2)).toEqual([1, 3, 7, 14]);
    expect(getIntervalSchedule(3)).toEqual([3, 7, 14, 30]);
    expect(getIntervalSchedule(4)).toEqual([7, 21]);
    expect(getIntervalSchedule(5)).toEqual([14, 30]);
  });

  it('advances stage on same confidence and resets on drop', () => {
    expect(computeNextInterval(3, 0, 3)).toEqual({ intervalDays: 7, nextStage: 1 });
    expect(computeNextInterval(3, 1, 3)).toEqual({ intervalDays: 14, nextStage: 2 });
    expect(computeNextInterval(3, 3, 3)).toEqual({ intervalDays: 30, nextStage: 3 });
    // Drop from 5 -> 2 resets tight to +1d stage 0
    expect(computeNextInterval(2, 1, 5)).toEqual({ intervalDays: 1, nextStage: 0 });
    // Jump from 2 -> 4 starts at +7d stage 0
    expect(computeNextInterval(4, 2, 2)).toEqual({ intervalDays: 7, nextStage: 0 });
  });

  it('schedules accurate calendar dates across year boundary', () => {
    const res = scheduleNextRevisionDate('2026-12-28', 4);
    expect(res.intervalDays).toBe(7);
    expect(res.nextDueDate).toBe('2027-01-04');
  });

  it('classifies overdue, today, upcoming7, and later buckets accurately', () => {
    expect(classifyRevisionBucket('2026-12-26', '2026-12-28')).toBe('overdue');
    expect(classifyRevisionBucket('2026-12-28', '2026-12-28')).toBe('today');
    expect(classifyRevisionBucket('2027-01-04', '2026-12-28')).toBe('upcoming7');
    expect(classifyRevisionBucket('2027-01-10', '2026-12-28')).toBe('later');
  });

  it('tracks on-time vs late reviews in history', () => {
    const item: RevisionItem = {
      id: 'rev_1',
      title: 'Two Sum',
      sourceType: 'coding',
      pattern: 'HashMap',
      confidence: 3,
      stage: 0,
      intervalDays: 3,
      nextDueDate: '2026-12-31',
      lastReviewedDate: '2026-12-28',
      history: [],
      createdAt: '2026-12-28T00:00:00.000Z',
    };
    const onTime = applyRevisionReview(item, 4, '2026-12-31', 'Solved cleanly');
    expect(onTime.history[0].wasOnTime).toBe(true);
    expect(onTime.nextDueDate).toBe('2027-01-07');

    const late = applyRevisionReview(item, 2, '2027-01-03', 'Forgot map lookup');
    expect(late.history[0].wasOnTime).toBe(false);
    expect(late.nextDueDate).toBe('2027-01-04');
  });
});

describe('.ics Google Calendar export', () => {
  it('generates valid RFC 5545 calendar with 56 events and 9:25 PM (-PT5M) reminders', () => {
    const state = createInitialState('2026-12-28', 'Java');
    const ics = generateStudyCalendarICS(state.days, state.settings);

    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    const eventCount = (ics.match(/BEGIN:VEVENT/g) || []).length;
    expect(eventCount).toBe(56);

    // Day 1 starts 21:30 on 2026-12-28 with -PT5M reminder (21:25)
    expect(ics).toContain('DTSTART:20261228T213000');
    expect(ics).toContain('TRIGGER:-PT5M');
    expect(ics).toContain('Milestone: Foundations Check');
  });
});

describe('Streak, analytics, Sunday review & backup validation', () => {
  it('computes pure zero metrics on fresh seeded state', () => {
    const state = createInitialState('2026-12-28', 'Java');
    const stats = computeAnalytics(state, '2026-12-27');
    expect(stats.currentStreak).toBe(0);
    expect(stats.longestStreak).toBe(0);
    expect(stats.neverMissTwiceAlert).toBe(false);
    expect(stats.totalHoursLogged).toBe(0);
    expect(stats.coldPercentage).toBe(0);
    expect(stats.applicationsSent).toBe(0);
    expect(stats.defenseReadinessPct).toBe(0);
  });

  it('computes streak, Never Miss Twice alert, % Solved Cold & weakest patterns accurately', () => {
    const state = createInitialState('2026-12-28', 'Java');
    // Days 1, 2, 3 active; Days 4, 5 missed -> today is Day 6
    state.days[0].blocks[0].status = 'completed';
    state.days[0].blocks[0].actualMinutes = 50;
    state.days[1].blocks[0].status = 'completed';
    state.days[1].blocks[0].actualMinutes = 50;
    state.days[2].blocks[0].status = 'partial';
    state.days[2].blocks[0].actualMinutes = 30;

    state.codingEntries = [
      {
        id: 'c1',
        title: 'Two Sum',
        track: 'DSA',
        platform: 'NeetCode 150',
        pattern: 'HashMap',
        difficulty: 'Easy',
        link: '',
        weekNumber: 1,
        dayDate: '2026-12-28',
        nextRevisionDate: '2027-01-11',
        createdAt: '',
        updatedAt: '',
        attempts: [
          {
            id: 'a1',
            date: '2026-12-28',
            independence: 'Solved Cold',
            timeMinutes: 15,
            confidence: 5,
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(n)',
            mistakeOrTakeaway: '',
          },
        ],
      },
      {
        id: 'c2',
        title: 'Sliding Window Max',
        track: 'DSA',
        platform: 'LeetCode',
        pattern: 'Sliding Window',
        difficulty: 'Hard',
        link: '',
        weekNumber: 1,
        dayDate: '2026-12-29',
        nextRevisionDate: '2026-12-30',
        createdAt: '',
        updatedAt: '',
        attempts: [
          {
            id: 'a2',
            date: '2026-12-29',
            independence: 'Read Solution',
            timeMinutes: 45,
            confidence: 2,
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(k)',
            mistakeOrTakeaway: 'Deque monotonic order',
          },
        ],
      },
      {
        id: 'c3',
        title: 'Dept Top 3 Salaries',
        track: 'SQL',
        platform: 'LeetCode SQL 50',
        pattern: 'Window Functions',
        difficulty: 'Hard',
        link: '',
        weekNumber: 1,
        dayDate: '2026-12-30',
        nextRevisionDate: '2027-01-02',
        createdAt: '',
        updatedAt: '',
        attempts: [
          {
            id: 'a3',
            date: '2026-12-30',
            independence: 'Small Hint',
            timeMinutes: 25,
            confidence: 3,
            timeComplexity: 'O(n log n)',
            spaceComplexity: 'O(n)',
            mistakeOrTakeaway: 'DENSE_RANK vs RANK',
          },
        ],
      },
    ];

    state.jobApplications = [
      {
        id: 'j1',
        company: 'Acme',
        role: 'Backend Eng',
        dateApplied: '2027-01-02',
        channel: 'Founder DM',
        status: 'Round 1',
        interviewFeedback: '',
        createdAt: '',
      },
    ];

    const stats = computeAnalytics(state, '2027-01-02');
    expect(stats.longestStreak).toBe(3);
    expect(stats.currentStreak).toBe(0);
    expect(stats.neverMissTwiceAlert).toBe(true);
    expect(stats.totalMinutesLogged).toBe(130);
    expect(stats.coldPercentage).toBe(33);
    expect(stats.sqlQueriesWritten).toBe(1);
    expect(stats.weakestPatterns[0].pattern).toBe('Sliding Window');
    expect(stats.applicationFunnel.find((s) => s.stage === 'Round 1')?.count).toBe(1);

    const sunday = generateSundayReview(state, 1);
    expect(sunday.dsaCold).toBe(1);
    expect(sunday.dsaSolution).toBe(1);
    expect(sunday.sqlQueriesWritten).toBe(1);
    expect(sunday.applicationsSent).toBe(1);
  });

  it('validates imported backup JSON cleanly', () => {
    const state = createInitialState('2026-12-28', 'Java');
    const ok = validateImportedState(JSON.parse(JSON.stringify(state)));
    expect(ok.ok).toBe(true);

    const bad = validateImportedState({ hello: 'world' });
    expect(bad.ok).toBe(false);
  });
});

describe('Supabase cloud sync reconciliation helpers', () => {
  it('detects empty vs modified state accurately', () => {
    const fresh = createInitialState('2026-12-28', 'Java');
    expect(hasAnyUserProgress(fresh)).toBe(false);

    fresh.days[0].nightlyLog.whatClicked = 'Binary search invariant';
    expect(hasAnyUserProgress(fresh)).toBe(true);
  });

  it('picks pull vs push vs in_sync safely', () => {
    // No cloud copy yet -> push local
    expect(resolveSyncDirection('2026-12-28T10:00:00Z', null, false)).toBe('push');
    // Pristine empty local device + existing cloud copy -> always pull cloud
    expect(resolveSyncDirection('2026-12-28T12:00:00Z', '2026-12-28T10:00:00Z', false)).toBe('pull');
    // Newer cloud -> pull
    expect(resolveSyncDirection('2026-12-28T10:00:00Z', '2026-12-28T10:05:00Z', true)).toBe('pull');
    // Newer local -> push
    expect(resolveSyncDirection('2026-12-28T10:05:00Z', '2026-12-28T10:00:00Z', true)).toBe('push');
    // Within 1s tolerance -> in sync
    expect(resolveSyncDirection('2026-12-28T10:00:00.500Z', '2026-12-28T10:00:00.900Z', true)).toBe('in_sync');
  });
});
