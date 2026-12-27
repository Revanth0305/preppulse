import type { AppState } from '../types';

function csvEscape(value: string | number | boolean | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCodingLogCSV(state: AppState): string {
  const headers = [
    'Title',
    'Track',
    'Platform',
    'Pattern',
    'Difficulty',
    'Week',
    'Date Last Solved',
    'Attempts',
    'Latest Independence',
    'Latest Time (min)',
    'Latest Confidence',
    'Next Revision Date',
    'Time Complexity',
    'Space Complexity',
    'Link',
    'Mistake/Takeaway',
  ];
  const rows = state.codingEntries.map((entry) => {
    const latest = entry.attempts[entry.attempts.length - 1];
    return [
      entry.title,
      entry.track,
      entry.platform,
      entry.pattern,
      entry.difficulty,
      entry.weekNumber,
      entry.dayDate,
      entry.attempts.length,
      latest?.independence || '',
      latest?.timeMinutes ?? '',
      latest?.confidence ?? '',
      entry.nextRevisionDate,
      latest?.timeComplexity || '',
      latest?.spaceComplexity || '',
      entry.link,
      latest?.mistakeOrTakeaway || '',
    ].map(csvEscape).join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function exportStudyDaysCSV(state: AppState): string {
  const headers = [
    'Day #',
    'Week #',
    'Date',
    'Weekday',
    'Theme',
    'Milestone',
    'Late Night Mode',
    'Total Actual Min',
    'Block Statuses',
    'What Clicked',
    'What Confused Me',
    'Tomorrow Problem',
  ];
  const rows = state.days.map((d) => {
    const totalMin = d.blocks.reduce((s, b) => s + (b.actualMinutes || 0), 0);
    const statuses = d.blocks.map((b) => `${b.title}:${b.status}`).join(' | ');
    return [
      d.dayNumber,
      d.weekNumber,
      d.date,
      d.dayOfWeek,
      d.theme,
      d.milestone || '',
      d.lateNightMode ? 'Yes' : 'No',
      totalMin,
      statuses,
      d.nightlyLog.whatClicked,
      d.nightlyLog.whatConfusedMe,
      d.nightlyLog.tomorrowProblem,
    ].map(csvEscape).join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function exportJobsCSV(state: AppState): string {
  const headers = ['Company', 'Role', 'Date Applied', 'Channel', 'Status', 'URL', 'Feedback'];
  const rows = state.jobApplications.map((j) =>
    [j.company, j.role, j.dateApplied, j.channel, j.status, j.url || '', j.interviewFeedback]
      .map(csvEscape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function exportFeedbackCSV(state: AppState): string {
  const headers = ['Date', 'Source', 'Name', 'Category', 'Status', 'Target Date', 'Note', 'Action Step'];
  const rows = state.feedbackEntries.map((f) =>
    [f.date, f.source, f.sourceName || '', f.category, f.status, f.targetDate || '', f.note, f.actionStep]
      .map(csvEscape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function validateImportedState(raw: unknown): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = raw as Partial<AppState>;
  if (!obj.settings || typeof obj.settings.startDate !== 'string') {
    return { ok: false, error: 'Missing valid settings.startDate in backup.' };
  }
  if (!Array.isArray(obj.days) || obj.days.length === 0) {
    return { ok: false, error: 'Missing study days array in backup.' };
  }
  if (!Array.isArray(obj.topics) || !Array.isArray(obj.projectDefenses)) {
    return { ok: false, error: 'Missing topics or projectDefenses in backup.' };
  }

  const normalized: AppState = {
    schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1,
    settings: {
      startDate: obj.settings.startDate,
      dsaLanguage: obj.settings.dsaLanguage === 'Python' ? 'Python' : 'Java',
      dailyTargetMinutes: Number(obj.settings.dailyTargetMinutes) || 110,
      weeklyTargetHours: Number(obj.settings.weeklyTargetHours) || 11,
      studyStartTime: obj.settings.studyStartTime || '21:30',
      reminderTime: obj.settings.reminderTime || '21:25',
      userName: obj.settings.userName || '',
    },
    days: obj.days,
    codingEntries: Array.isArray(obj.codingEntries) ? obj.codingEntries : [],
    revisionItems: Array.isArray(obj.revisionItems) ? obj.revisionItems : [],
    topics: obj.topics,
    projectDefenses: obj.projectDefenses,
    feedbackEntries: Array.isArray(obj.feedbackEntries) ? obj.feedbackEntries : [],
    jobApplications: Array.isArray(obj.jobApplications) ? obj.jobApplications : [],
    weeklySnapshots: Array.isArray(obj.weeklySnapshots) ? obj.weeklySnapshots : [],
    lastUpdatedAt: new Date().toISOString(),
  };

  return { ok: true, state: normalized };
}
