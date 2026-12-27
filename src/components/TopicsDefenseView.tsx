import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Mic,
  Network,
  Repeat,
  ShieldCheck,
} from 'lucide-react';
import type { TopicStatus } from '../types';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card } from './ui';

const STATUS_OPTIONS: { value: TopicStatus; label: string; tone: 'slate' | 'sky' | 'amber' | 'emerald' }[] = [
  { value: 'not_started', label: 'Not Started', tone: 'slate' },
  { value: 'reading', label: 'Reading', tone: 'sky' },
  { value: 'practiced', label: 'Practiced', tone: 'amber' },
  { value: 'can_explain_cold', label: 'Can Explain Cold', tone: 'emerald' },
];

export function TopicsDefenseView() {
  const {
    state,
    updateTopicStatus,
    updateTopicNote,
    scheduleTopicRevision,
    updateProjectDefense,
    updateDefenseQuestion,
  } = useApp();

  const [subTab, setSubTab] = useState<'topics' | 'defense'>('topics');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [weekFilter, setWeekFilter] = useState<string>('all');

  const categories = useMemo(
    () => Array.from(new Set(state.topics.map((t) => t.category))),
    [state.topics]
  );

  const filteredTopics = useMemo(
    () =>
      state.topics.filter((t) => {
        if (catFilter !== 'all' && t.category !== catFilter) return false;
        if (weekFilter !== 'all' && String(t.weekNumber) !== weekFilter) return false;
        return true;
      }),
    [state.topics, catFilter, weekFilter]
  );

  const masteredCount = state.topics.filter((t) => t.status === 'can_explain_cold').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Topics &amp; Project Defense</h1>
          <p className="text-sm text-slate-500 tabular-nums">
            {masteredCount}/{state.topics.length} core concepts explainable cold · 3 flagship defenses
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab('topics')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'topics' ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Reading Checklist
          </button>
          <button
            type="button"
            onClick={() => setSubTab('defense')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              subTab === 'defense' ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Project Defense
          </button>
        </div>
      </div>

      {subTab === 'topics' && (
        <div className="space-y-4">
          <Card className="p-3 flex flex-wrap items-center gap-2">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={weekFilter}
              onChange={(e) => setWeekFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="all">All Weeks</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                <option key={w} value={String(w)}>Week {w}</option>
              ))}
            </select>
            <span className="ml-auto text-xs text-slate-500 tabular-nums">
              Showing {filteredTopics.length} topics
            </span>
          </Card>

          <div className="space-y-2.5">
            {filteredTopics.map((topic) => {
              const statusMeta =
                STATUS_OPTIONS.find((s) => s.value === topic.status) || STATUS_OPTIONS[0];
              const inQueue = Boolean(
                topic.revisionId && state.revisionItems.some((r) => r.id === topic.revisionId)
              );

              return (
                <Card key={topic.id} className="p-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="sky">W{topic.weekNumber}</Badge>
                        <Badge tone="violet">{topic.category}</Badge>
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900">{topic.title}</h3>
                      {topic.referenceUrl && (
                        <a
                          href={topic.referenceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-sky-600 hover:text-sky-700"
                        >
                          {topic.referenceLabel || 'Reference'}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={topic.status}
                        onChange={(e) => updateTopicStatus(topic.id, e.target.value as TopicStatus)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        variant={inQueue ? 'success' : 'secondary'}
                        onClick={() => scheduleTopicRevision(topic.id, 3)}
                        disabled={inQueue}
                      >
                        <Repeat className="h-3.5 w-3.5" />
                        {inQueue ? 'Queued' : 'Revise'}
                      </Button>
                    </div>
                  </div>

                  <input
                    value={topic.summaryNote}
                    onChange={(e) => updateTopicNote(topic.id, e.target.value)}
                    placeholder="Personal 1-line summary (explain it in plain English)..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
                  />
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'defense' && (
        <div className="space-y-4">
          {state.projectDefenses.map((pd) => {
            const totalItems = 4 + pd.questions.length;
            const doneItems =
              (pd.recordedMemoDone ? 1 : 0) +
              (pd.schemaDrawn ? 1 : 0) +
              (pd.trickyBugReady ? 1 : 0) +
              (pd.metricsReady ? 1 : 0) +
              pd.questions.filter((q) => q.ready).length;
            const pct = Math.round((doneItems / totalItems) * 100);

            return (
              <Card key={pd.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">{pd.name}</h2>
                      <Badge tone="sky">Target W{pd.targetWeek}</Badge>
                      <Badge tone={pct === 100 ? 'emerald' : pct > 0 ? 'amber' : 'slate'}>
                        {pct}% Ready ({doneItems}/{totalItems})
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{pd.tagline}</p>
                    <p className="mt-0.5 text-xs text-slate-9000">Audit focus: {pd.auditFocus}</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Core Readiness Toggles */}
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() =>
                      updateProjectDefense(pd.id, { recordedMemoDone: !pd.recordedMemoDone })
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                      pd.recordedMemoDone
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50/80 text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Mic className="h-4 w-4 shrink-0" />
                    3-Min Voice Memo
                  </button>
                  <button
                    type="button"
                    onClick={() => updateProjectDefense(pd.id, { schemaDrawn: !pd.schemaDrawn })}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                      pd.schemaDrawn
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50/80 text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Network className="h-4 w-4 shrink-0" />
                    Schema Drawn
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateProjectDefense(pd.id, { trickyBugReady: !pd.trickyBugReady })
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                      pd.trickyBugReady
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50/80 text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Tricky Bug Story
                  </button>
                  <button
                    type="button"
                    onClick={() => updateProjectDefense(pd.id, { metricsReady: !pd.metricsReady })}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                      pd.metricsReady
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50/80 text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    Metrics Pitch Ready
                  </button>
                </div>

                {/* Bug & Metrics Notes */}
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Hardest Bug Story (STAR summary)
                    </label>
                    <textarea
                      rows={2}
                      value={pd.trickyBugStory}
                      onChange={(e) =>
                        updateProjectDefense(pd.id, { trickyBugStory: e.target.value })
                      }
                      placeholder="What broke, how you diagnosed it, root fix & prevention..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Voice Memo Link / Metrics Pitch
                    </label>
                    <textarea
                      rows={2}
                      value={pd.metricsPitch}
                      onChange={(e) =>
                        updateProjectDefense(pd.id, { metricsPitch: e.target.value })
                      }
                      placeholder="Key numbers + link to recorded voice memo..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none resize-none"
                    />
                  </div>
                </div>

                {/* "Why X instead of Y?" Q&A Cards */}
                <div className="space-y-2.5 pt-2 border-t border-slate-200">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    “Why X instead of Y?” Interview Defense Q&amp;A
                  </div>
                  {pd.questions.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-slate-800">{q.prompt}</span>
                        <button
                          type="button"
                          onClick={() => updateDefenseQuestion(pd.id, q.id, { ready: !q.ready })}
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                            q.ready
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                              : 'border-slate-300 text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {q.ready ? 'Ready' : 'Mark Ready'}
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={q.answer}
                        onChange={(e) =>
                          updateDefenseQuestion(pd.id, q.id, { answer: e.target.value })
                        }
                        placeholder="Write your crisp 2-sentence defense answer..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none resize-none"
                      />
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
