import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Flame,
  Save,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { computeAnalytics, generateSundayReview } from '../utils/analytics';
import { formatShortDate } from '../utils/dates';
import { Badge, Button, Card } from './ui';

export function AnalyticsView() {
  const { state, todayISO, saveWeeklySnapshot } = useApp();
  const [reviewWeek, setReviewWeek] = useState(1);
  const [focusNextWeek, setFocusNextWeek] = useState('');

  const stats = useMemo(() => computeAnalytics(state, todayISO), [state, todayISO]);
  const sunday = useMemo(
    () => generateSundayReview(state, reviewWeek),
    [state, reviewWeek]
  );

  const handleSaveSnapshot = () => {
    saveWeeklySnapshot(
      reviewWeek,
      focusNextWeek || sunday.suggestedFocus,
      {
        plannedHours: sunday.plannedHours,
        actualHours: sunday.actualHours,
        dsaCold: sunday.dsaCold,
        dsaHint: sunday.dsaHint,
        dsaSolution: sunday.dsaSolution,
        sqlQueriesWritten: sunday.sqlQueriesWritten,
        applicationsSent: sunday.applicationsSent,
        slippedTopics: sunday.slippedTopics,
      }
    );
    setFocusNextWeek('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analytics &amp; Honest Mirror</h1>
          <p className="text-sm text-slate-500">
            Computed strictly from your logged sessions, problems, revisions &amp; applications — zero fake numbers.
          </p>
        </div>
        {stats.neverMissTwiceAlert && (
          <Badge tone="rose" className="py-1.5 px-3">
            <AlertTriangle className="h-3.5 w-3.5" />
            Never Miss Twice Alert
          </Badge>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {stats.currentStreak}d
          </div>
          <div className="mt-1 text-[11px] text-slate-9000 tabular-nums">
            Longest: {stats.longestStreak}d
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Hours Logged</span>
            <BarChart3 className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {stats.totalHoursLogged}h
          </div>
          <div className="mt-1 text-[11px] text-slate-9000 tabular-nums">
            Target: {state.settings.weeklyTargetHours}h / week
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>% Solved Cold</span>
            <Target className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {stats.coldPercentage}%
          </div>
          <div className="mt-1 text-[11px] text-slate-9000 tabular-nums">
            {stats.solvedColdCount} Cold · {stats.smallHintCount} Hint · {stats.readSolutionCount} Sol
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Revision Health</span>
            <CheckCircle2 className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {stats.onTimeRevisionRate}%
          </div>
          <div className="mt-1 text-[11px] text-slate-9000 tabular-nums">
            {stats.overdueRevisionCount} overdue · {stats.topicsMasteredCount}/{stats.totalTopicsCount} mastered
          </div>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Weekly Hours Chart */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Weekly Hours Logged vs. Target</h2>
              <p className="text-xs text-slate-500">Target: {state.settings.weeklyTargetHours} hrs/week</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weeklyHours} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#cbd5e1',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#0f172a',
                  }}
                />
                <Bar dataKey="actualHours" name="Actual hrs" fill="#0284c7" radius={[6, 6, 0, 0]} />
                <Bar dataKey="targetHours" name="Target hrs" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Pattern Weakness Chart */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Pattern Confidence &amp; Weakness Radar</h2>
              <p className="text-xs text-slate-500">Lowest average confidence patterns appear first</p>
            </div>
          </div>
          {stats.patternStats.length === 0 ? (
            <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-9000 px-6 text-center">
              Log problems in Coding Log to surface your real weakest patterns and confidence scores.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.patternStats.slice(0, 7)}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" domain={[0, 5]} stroke="#64748b" fontSize={11} />
                  <YAxis dataKey="pattern" type="category" stroke="#334155" fontSize={11} width={96} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: 12,
                      fontSize: 12,
                      color: '#0f172a',
                    }}
                  />
                  <Bar dataKey="avgConfidence" name="Avg Confidence (1-5)" radius={[0, 6, 6, 0]}>
                    {stats.patternStats.slice(0, 7).map((entry) => (
                      <Cell
                        key={entry.pattern}
                        fill={
                          entry.avgConfidence < 2.5
                            ? '#e11d48'
                            : entry.avgConfidence < 3.8
                              ? '#d97706'
                              : '#059669'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Weakest 3 + Application Funnel */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Top 3 Weakest Patterns</h2>
          {stats.weakestPatterns.length === 0 ? (
            <p className="text-xs text-slate-9000">
              No pattern data yet. Starts calculating automatically after your first logged problem.
            </p>
          ) : (
            <div className="space-y-2">
              {stats.weakestPatterns.map((p, idx) => (
                <div
                  key={p.pattern}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-rose-600 tabular-nums">#{idx + 1}</span>
                    <span className="font-semibold text-slate-800">{p.pattern}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums text-slate-500">
                    <span>{p.coldPct}% cold</span>
                    <Badge tone={p.avgConfidence < 3 ? 'rose' : 'amber'}>
                      {p.avgConfidence}/5
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Project Defense Readiness</span>
            <span className="font-semibold text-emerald-700 tabular-nums">
              {stats.defenseReadinessPct}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${stats.defenseReadinessPct}%` }}
            />
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Application Funnel</h2>
          <div className="space-y-2">
            {stats.applicationFunnel.map((row) => {
              const max = Math.max(1, stats.applicationFunnel[0]?.count || 1);
              const widthPct = stats.applicationsSent === 0 ? 0 : Math.round((row.count / max) * 100);
              return (
                <div key={row.stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700">{row.stage}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{row.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Weekly Sunday Review Generator */}
      <Card className="space-y-4 border-teal-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Weekly Sunday Review Generator</h2>
            <p className="text-xs text-slate-500">
              Your 3 Golden Numbers: DSA Solved Cold · SQL Queries Written · Applications Sent
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={reviewWeek}
              onChange={(e) => setReviewWeek(Number(e.target.value))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                <option key={w} value={w}>Week {w}</option>
              ))}
            </select>
            <Button variant="primary" size="sm" onClick={handleSaveSnapshot}>
              <Save className="h-3.5 w-3.5" />
              Save Snapshot
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-slate-500">Hours (Actual / Plan)</div>
            <div className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
              {sunday.actualHours} / {sunday.plannedHours}h
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-slate-500">DSA Solved Cold</div>
            <div className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">
              {sunday.dsaCold}{' '}
              <span className="text-xs font-normal text-slate-9000">
                ({sunday.dsaHint} hint, {sunday.dsaSolution} sol)
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-slate-500">SQL Queries Written</div>
            <div className="mt-1 text-lg font-bold text-sky-700 tabular-nums">
              {sunday.sqlQueriesWritten}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-slate-500">Applications Sent</div>
            <div className="mt-1 text-lg font-bold text-violet-700 tabular-nums">
              {sunday.applicationsSent}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs space-y-2">
          <div className="text-slate-700">
            <span className="font-semibold text-teal-700">Suggested Focus:</span> {sunday.suggestedFocus}
          </div>
          {sunday.slippedTopics.length > 0 && (
            <div className="text-amber-800">
              <span className="font-semibold">Slipped/Partial:</span> {sunday.slippedTopics.join(' · ')}
            </div>
          )}
          <input
            value={focusNextWeek}
            onChange={(e) => setFocusNextWeek(e.target.value)}
            placeholder="Override focus for next week before saving snapshot (optional)..."
            className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
          />
        </div>

        {state.weeklySnapshots.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <div className="text-xs font-semibold text-slate-500">Saved Snapshots</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {state.weeklySnapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">Week {snap.weekNumber}</span>
                    <span className="text-[11px] text-slate-9000 tabular-nums">
                      {formatShortDate(snap.savedAt.slice(0, 10))}
                    </span>
                  </div>
                  <div className="text-slate-500 tabular-nums">
                    {snap.actualHours}h · {snap.dsaCold} cold · {snap.sqlQueriesWritten} SQL · {snap.applicationsSent} apps
                  </div>
                  <div className="text-slate-700">{snap.focusNextWeek}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
