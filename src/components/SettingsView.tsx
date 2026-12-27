import React, { useEffect, useRef, useState } from 'react';
import {
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { DSALanguage } from '../types';
import { useApp } from '../context/AppContext';
import {
  exportCodingLogCSV,
  exportFeedbackCSV,
  exportJobsCSV,
  exportStudyDaysCSV,
  validateImportedState,
} from '../utils/exportBackup';
import { downloadTextFile, generateStudyCalendarICS } from '../utils/icsExport';
import { checkIDBMirrorTimestamp } from '../utils/storage';
import { Badge, Button, Card, Modal } from './ui';
import { CloudSyncCard } from './CloudSyncCard';

export function SettingsView() {
  const { state, updateSettings, replaceFullState, resetAllProgress, notify } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [startDate, setStartDate] = useState(state.settings.startDate);
  const [dsaLanguage, setDsaLanguage] = useState<DSALanguage>(state.settings.dsaLanguage);
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(state.settings.dailyTargetMinutes);
  const [weeklyTargetHours, setWeeklyTargetHours] = useState(state.settings.weeklyTargetHours);
  const [studyStartTime, setStudyStartTime] = useState(state.settings.studyStartTime);
  const [reminderTime, setReminderTime] = useState(state.settings.reminderTime);
  const [idbStamp, setIdbStamp] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    setStartDate(state.settings.startDate);
    setDsaLanguage(state.settings.dsaLanguage);
    setDailyTargetMinutes(state.settings.dailyTargetMinutes);
    setWeeklyTargetHours(state.settings.weeklyTargetHours);
    setStudyStartTime(state.settings.studyStartTime);
    setReminderTime(state.settings.reminderTime);
  }, [state.settings]);

  useEffect(() => {
    void checkIDBMirrorTimestamp().then(setIdbStamp);
  }, [state.lastUpdatedAt]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      startDate,
      dsaLanguage,
      dailyTargetMinutes: Math.max(30, Math.min(360, Number(dailyTargetMinutes) || 110)),
      weeklyTargetHours: Math.max(1, Math.min(60, Number(weeklyTargetHours) || 11)),
      studyStartTime,
      reminderTime,
    });
  };

  const handleExportJSON = () => {
    const json = JSON.stringify(state, null, 2);
    downloadTextFile(
      `preppulse-backup-${new Date().toISOString().slice(0, 10)}.json`,
      json,
      'application/json'
    );
    notify('Downloaded full JSON backup!');
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = validateImportedState(parsed);
      if (!res.ok) {
        notify(res.error, 'warn');
        return;
      }
      replaceFullState(res.state);
    } catch {
      notify('Could not parse JSON backup file.', 'warn');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings &amp; Backup</h1>
        <p className="text-sm text-slate-500">
          Local-first storage with optional free Supabase cloud sync, IndexedDB mirror &amp; 1-click JSON/CSV backup.
        </p>
      </div>

      {/* Cloud Sync (Supabase Free Tier) */}
      <CloudSyncCard />

      {/* Plan Configuration */}
      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Schedule &amp; Track Preferences</h2>
            <Badge tone="emerald">
              <Database className="h-3 w-3" />
              {idbStamp ? 'IndexedDB Mirror Active' : 'localStorage Active'}
            </Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                8-Week Start Date (Day 1)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-9000">
                Re-dates all 56 days while preserving your notes &amp; progress.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Primary DSA Language
              </label>
              <select
                value={dsaLanguage}
                onChange={(e) => setDsaLanguage(e.target.value as DSALanguage)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              >
                <option value="Java">Java (Recommended — FleetWise/Backend)</option>
                <option value="Python">Python (ML/FastAPI track)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Weekly Target Hours
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={weeklyTargetHours}
                onChange={(e) => setWeeklyTargetHours(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Daily Target Minutes (Mon–Fri)
              </label>
              <input
                type="number"
                min={30}
                max={360}
                value={dailyTargetMinutes}
                onChange={(e) => setDailyTargetMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Weeknight Study Start
              </label>
              <input
                type="time"
                value={studyStartTime}
                onChange={(e) => setStudyStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Calendar Reminder Time (.ics)
              </label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary">Save Settings</Button>
          </div>
        </form>
      </Card>

      {/* Backup & Restore */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Backup, Restore &amp; Export</h2>
          <p className="text-xs text-slate-500">
            Schema v{state.schemaVersion} · Last saved: {new Date(state.lastUpdatedAt).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="primary" size="sm" onClick={handleExportJSON}>
            <Download className="h-4 w-4" />
            Export JSON Backup
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Restore JSON Backup
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJSON}
            className="hidden"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              downloadTextFile(
                `preppulse-8week-${state.settings.startDate}.ics`,
                generateStudyCalendarICS(state.days, state.settings),
                'text/calendar;charset=utf-8'
              )
            }
          >
            <Download className="h-4 w-4" />
            Export Google Calendar (.ics)
          </Button>
        </div>

        <div className="pt-3 border-t border-slate-200 space-y-2">
          <div className="text-xs font-semibold text-slate-700">CSV Exports</div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                downloadTextFile('preppulse-coding-log.csv', exportCodingLogCSV(state), 'text/csv')
              }
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Coding Log CSV
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                downloadTextFile('preppulse-study-days.csv', exportStudyDaysCSV(state), 'text/csv')
              }
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              56-Day Log CSV
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                downloadTextFile('preppulse-feedback.csv', exportFeedbackCSV(state), 'text/csv')
              }
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Feedback CSV
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                downloadTextFile('preppulse-jobs.csv', exportJobsCSV(state), 'text/csv')
              }
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Jobs CSV
            </Button>
          </div>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="border-rose-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-rose-700">Reset All Progress</h2>
          <p className="text-xs text-slate-500">
            Clears logged sessions, coding problems, revisions, feedback, and jobs back to 0 while keeping the 56-day schedule &amp; settings intact.
          </p>
        </div>
        <Button variant="danger" size="sm" onClick={() => setResetOpen(true)}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to 0
        </Button>
      </Card>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Confirm Full Reset"
        subtitle="Export a JSON backup first if you want to keep your logged data."
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700">
            This will reset all 56 study days, coding entries, revisions, project defenses, feedback, job applications, and weekly snapshots back to 0.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                resetAllProgress();
                setResetOpen(false);
              }}
            >
              Yes, Reset Everything
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
