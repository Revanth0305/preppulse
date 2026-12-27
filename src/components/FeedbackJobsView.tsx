import React, { useState } from 'react';
import {
  BriefcaseBusiness,
  CalendarPlus,
  Copy,
  ExternalLink,
  MessageSquareQuote,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  FeedbackCategory,
  FeedbackSource,
  FeedbackStatus,
  JobChannel,
  JobStatus,
} from '../types';
import { useApp } from '../context/AppContext';
import { formatShortDate } from '../utils/dates';
import { Badge, Button, Card, EmptyState, Modal } from './ui';

const FB_SOURCES: FeedbackSource[] = ['Mentor', 'Interviewer', 'Senior Engineer', 'Peer', 'Self-Review'];
const FB_CATEGORIES: FeedbackCategory[] = ['DSA', 'Backend', 'SQL', 'Project Defense', 'Resume', 'Career'];
const FB_STATUSES: { value: FeedbackStatus; label: string; tone: 'amber' | 'sky' | 'emerald' }[] = [
  { value: 'open', label: 'Open', tone: 'amber' },
  { value: 'in_progress', label: 'In Progress', tone: 'sky' },
  { value: 'applied', label: 'Applied', tone: 'emerald' },
];

const JOB_CHANNELS: JobChannel[] = ['Portal', 'Referral', 'Founder DM'];
const JOB_STATUSES: JobStatus[] = ['Applied', 'Screening', 'Round 1', 'Round 2', 'Offer', 'Rejected'];

export function FeedbackJobsView() {
  const {
    state,
    todayISO,
    addFeedback,
    updateFeedbackStatus,
    deleteFeedback,
    pushFeedbackToCalendar,
    addJobApplication,
    updateJobApplication,
    deleteJobApplication,
    copyJobFeedbackToVault,
  } = useApp();

  const [subTab, setSubTab] = useState<'feedback' | 'jobs'>('feedback');
  const [fbModalOpen, setFbModalOpen] = useState(false);
  const [jobModalOpen, setJobModalOpen] = useState(false);

  // Feedback form state
  const [fbSource, setFbSource] = useState<FeedbackSource>('Mentor');
  const [fbSourceName, setFbSourceName] = useState('');
  const [fbDate, setFbDate] = useState(todayISO);
  const [fbCategory, setFbCategory] = useState<FeedbackCategory>('Backend');
  const [fbNote, setFbNote] = useState('');
  const [fbAction, setFbAction] = useState('');
  const [fbTargetDate, setFbTargetDate] = useState(state.settings.startDate);

  // Job form state
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [dateApplied, setDateApplied] = useState(todayISO);
  const [channel, setChannel] = useState<JobChannel>('Portal');
  const [jobStatus, setJobStatus] = useState<JobStatus>('Applied');
  const [jobUrl, setJobUrl] = useState('');
  const [jobFeedback, setJobFeedback] = useState('');

  const submitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbNote.trim()) return;
    addFeedback({
      source: fbSource,
      sourceName: fbSourceName,
      date: fbDate,
      category: fbCategory,
      note: fbNote,
      actionStep: fbAction,
      targetDate: fbTargetDate,
    });
    setFbSourceName('');
    setFbNote('');
    setFbAction('');
    setFbModalOpen(false);
  };

  const submitJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    addJobApplication({
      company,
      role,
      dateApplied,
      channel,
      status: jobStatus,
      url: jobUrl,
      interviewFeedback: jobFeedback,
    });
    setCompany('');
    setRole('');
    setJobUrl('');
    setJobFeedback('');
    setJobModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Feedback &amp; Jobs Vault</h1>
          <p className="text-sm text-slate-500 tabular-nums">
            {state.feedbackEntries.length} suggestions · {state.jobApplications.length} applications
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSubTab('feedback')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                subTab === 'feedback' ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <MessageSquareQuote className="h-3.5 w-3.5" />
              Feedback Vault
            </button>
            <button
              type="button"
              onClick={() => setSubTab('jobs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                subTab === 'jobs' ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <BriefcaseBusiness className="h-3.5 w-3.5" />
              Job Applications
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => (subTab === 'feedback' ? setFbModalOpen(true) : setJobModalOpen(true))}
          >
            <Plus className="h-4 w-4" />
            {subTab === 'feedback' ? 'Log Feedback' : 'Add Application'}
          </Button>
        </div>
      </div>

      {/* FEEDBACK VAULT */}
      {subTab === 'feedback' &&
        (state.feedbackEntries.length === 0 ? (
          <EmptyState
            icon={<MessageSquareQuote className="h-6 w-6" />}
            title="No feedback captured yet"
            description="Save suggestions from mentors, interviewers, senior engineers, peers, or self-reviews — and push action steps directly onto your Study Calendar."
            action={
              <Button variant="primary" onClick={() => setFbModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add First Suggestion
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {state.feedbackEntries.map((fb) => {
              const st = FB_STATUSES.find((s) => s.value === fb.status) || FB_STATUSES[0];
              return (
                <Card key={fb.id} className="space-y-2.5 p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="violet">{fb.category}</Badge>
                        <Badge tone="slate">
                          {fb.source}
                          {fb.sourceName ? ` · ${fb.sourceName}` : ''}
                        </Badge>
                        <Badge tone={st.tone}>{st.label}</Badge>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {formatShortDate(fb.date)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-900">{fb.note}</p>
                      {fb.actionStep && (
                        <p className="text-xs text-sky-700">
                          <span className="font-semibold">Action:</span> {fb.actionStep}
                        </p>
                      )}
                      {fb.pushedToCalendarDate && (
                        <p className="text-[11px] text-emerald-600 tabular-nums">
                          Added to Calendar on {formatShortDate(fb.pushedToCalendarDate)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <select
                        value={fb.status}
                        onChange={(e) =>
                          updateFeedbackStatus(fb.id, e.target.value as FeedbackStatus)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                      >
                        {FB_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          pushFeedbackToCalendar(fb.id, fb.targetDate || state.settings.startDate)
                        }
                        title="Convert action into a Calendar task"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Add to Calendar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteFeedback(fb.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ))}

      {/* JOB APPLICATIONS */}
      {subTab === 'jobs' &&
        (state.jobApplications.length === 0 ? (
          <EmptyState
            icon={<BriefcaseBusiness className="h-6 w-6" />}
            title="No job applications logged yet"
            description="Tie this to your Saturday 60-minute outreach block. Track company, channel (Portal / Referral / Founder DM), stage, and interview feedback."
            action={
              <Button variant="primary" onClick={() => setJobModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Log First Application
              </Button>
            }
          />
        ) : (
          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Company / Role</th>
                    <th className="px-3 py-3">Applied</th>
                    <th className="px-3 py-3">Channel</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Interview Feedback</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {state.jobApplications.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 align-top">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                          {job.company}
                          {job.url && (
                            <a href={job.url} target="_blank" rel="noreferrer" className="text-sky-600">
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <div className="text-slate-500">{job.role}</div>
                      </td>
                      <td className="px-3 py-3 align-top text-slate-700 tabular-nums whitespace-nowrap">
                        {formatShortDate(job.dateApplied)}
                      </td>
                      <td className="px-3 py-3 align-top">
                        <Badge tone={job.channel === 'Founder DM' ? 'violet' : job.channel === 'Referral' ? 'emerald' : 'slate'}>
                          {job.channel}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 align-top">
                        <select
                          value={job.status}
                          onChange={(e) =>
                            updateJobApplication(job.id, { status: e.target.value as JobStatus })
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                        >
                          {JOB_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3 align-top min-w-[200px]">
                        <textarea
                          rows={2}
                          value={job.interviewFeedback}
                          onChange={(e) =>
                            updateJobApplication(job.id, { interviewFeedback: e.target.value })
                          }
                          placeholder="Notes or interviewer feedback..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-sky-500 focus:outline-none resize-none"
                        />
                      </td>
                      <td className="px-3 py-3 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant={job.copiedToFeedbackId ? 'success' : 'secondary'}
                            onClick={() => copyJobFeedbackToVault(job.id)}
                            title="Copy interview feedback into Feedback Vault"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {job.copiedToFeedbackId ? 'Copied' : 'To Vault'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteJobApplication(job.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))}

      {/* Add Feedback Modal */}
      <Modal
        open={fbModalOpen}
        onClose={() => setFbModalOpen(false)}
        title="Log Feedback / Suggestion"
        subtitle="Capture advice before it disappears."
      >
        <form onSubmit={submitFeedback} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Source</label>
              <select
                value={fbSource}
                onChange={(e) => setFbSource(e.target.value as FeedbackSource)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {FB_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
              <select
                value={fbCategory}
                onChange={(e) => setFbCategory(e.target.value as FeedbackCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {FB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Name (optional)</label>
              <input
                value={fbSourceName}
                onChange={(e) => setFbSourceName(e.target.value)}
                placeholder="e.g., Senior Backend Eng"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date</label>
              <input
                type="date"
                value={fbDate}
                onChange={(e) => setFbDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Exact Note *</label>
            <textarea
              required
              rows={3}
              value={fbNote}
              onChange={(e) => setFbNote(e.target.value)}
              placeholder="Write the exact suggestion or critique..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Action Step</label>
              <input
                value={fbAction}
                onChange={(e) => setFbAction(e.target.value)}
                placeholder="Concrete next task..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Target Date</label>
              <input
                type="date"
                value={fbTargetDate}
                onChange={(e) => setFbTargetDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setFbModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Feedback</Button>
          </div>
        </form>
      </Modal>

      {/* Add Job Modal */}
      <Modal
        open={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        title="Log Job Application"
        subtitle="Track applications & founder DMs."
      >
        <form onSubmit={submitJob} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Company *</label>
              <input
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Role *</label>
              <input
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Backend / Full-Stack Eng"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date</label>
              <input
                type="date"
                value={dateApplied}
                onChange={(e) => setDateApplied(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as JobChannel)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900"
              >
                {JOB_CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
              <select
                value={jobStatus}
                onChange={(e) => setJobStatus(e.target.value as JobStatus)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900"
              >
                {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Job URL (optional)</label>
            <input
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Initial Notes / Feedback</label>
            <textarea
              rows={2}
              value={jobFeedback}
              onChange={(e) => setJobFeedback(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setJobModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Application</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
