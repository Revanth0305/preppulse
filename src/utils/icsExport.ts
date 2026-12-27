import type { AppSettings, StudyDay } from '../types';
import { parseISODate } from './dates';

function escapeICS(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatICSDateTimeLocal(dateStr: string, hour: number, minute: number): string {
  const dt = parseISODate(dateStr);
  dt.setHours(hour, minute, 0, 0);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function addMinutesToClock(startHHMM: string, addMinutes: number): { startH: number; startM: number; endH: number; endM: number } {
  const [hStr, mStr] = startHHMM.split(':');
  const startH = Number(hStr) || 21;
  const startM = Number(mStr) || 30;
  const total = startH * 60 + startM + addMinutes;
  const endH = Math.floor((total % 1440) / 60);
  const endM = total % 60;
  return { startH, startM, endH, endM };
}

function computeReminderOffsetMinutes(studyStartHHMM: string, reminderHHMM: string): number {
  const [sh, sm] = studyStartHHMM.split(':').map(Number);
  const [rh, rm] = reminderHHMM.split(':').map(Number);
  const diff = (sh * 60 + sm) - (rh * 60 + rm);
  if (diff > 0 && diff <= 180) return diff;
  return 5; // default 9:25 PM for 9:30 PM session
}

export function generateStudyCalendarICS(days: StudyDay[], settings: AppSettings): string {
  const reminderOffset = computeReminderOffsetMinutes(settings.studyStartTime, settings.reminderTime);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PrepPulse//8-Week Study Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:PrepPulse 8-Week Study Plan',
  ];

  for (const day of days) {
    const isWeekend = day.dayOfWeek === 'Saturday' || day.dayOfWeek === 'Sunday';
    const sessionMins = isWeekend
      ? day.blocks.reduce((sum, b) => sum + b.targetMinutes, 0)
      : settings.dailyTargetMinutes || 110;

    // Weeknights at configured start (default 9:30 PM). Weekends start 10:00 AM unless user prefers evening.
    const clock = isWeekend
      ? addMinutesToClock('10:00', Math.max(60, sessionMins))
      : addMinutesToClock(settings.studyStartTime || '21:30', Math.max(60, sessionMins));

    const dtStart = formatICSDateTimeLocal(day.date, clock.startH, clock.startM);
    const dtEnd = formatICSDateTimeLocal(day.date, clock.endH, clock.endM);

    const summaryBase = `PrepPulse W${day.weekNumber}D${day.dayNumber}: ${day.theme}`;
    const summary = day.milestone ? `${summaryBase} [${day.milestone}]` : summaryBase;

    const blockLines = day.blocks.map(
      (b) => `• ${b.timeRange} — ${b.title} (${b.targetMinutes}m): ${b.subtitle}`
    );
    if (day.milestone) {
      blockLines.push(`★ Milestone: ${day.milestone}`);
    }
    const description = escapeICS(blockLines.join('\n'));

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${day.id}-${day.date}@preppulse.local`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push(`SUMMARY:${escapeICS(summary)}`);
    lines.push(`DESCRIPTION:${description}`);
    lines.push('STATUS:CONFIRMED');
    lines.push('BEGIN:VALARM');
    lines.push(`TRIGGER:-PT${isWeekend ? 15 : reminderOffset}M`);
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeICS(`Time for ${summaryBase}`)}`);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
