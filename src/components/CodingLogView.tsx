import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Code2,
  ExternalLink,
  Plus,
  RotateCw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  CodingEntry,
  CodingPlatform,
  CodingTrack,
  Difficulty,
  Independence,
} from '../types';
import { useApp } from '../context/AppContext';
import { formatShortDate } from '../utils/dates';
import { computeAnalytics } from '../utils/analytics';
import { Badge, Button, Card, ConfidencePicker, EmptyState, Modal } from './ui';

const TRACKS: CodingTrack[] = ['DSA', 'SQL', 'Backend Drill', 'System Design'];
const PLATFORMS: CodingPlatform[] = [
  'NeetCode 150',
  'LeetCode',
  'Striver A2Z',
  'SQLBolt',
  'LeetCode SQL 50',
  'Custom',
];
const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];
const INDEPENDENCES: Independence[] = ['Solved Cold', 'Small Hint', 'Read Solution'];

const PATTERN_SUGGESTIONS = [
  'Arrays & Hashing',
  'HashMap',
  'HashSet',
  'Strings',
  'Prefix Sum',
  'Two Pointers',
  'Sliding Window',
  'Stack',
  'Monotonic Stack',
  'Binary Search',
  'Linked Lists',
  'Trees',
  'Heaps / PQ',
  'Backtracking',
  'Graphs',
  '1D DP',
  'SQL Joins',
  'Window Functions',
  'Indexes & ACID',
  'Spring Boot / JPA',
  'System Design',
];

export function QuickLogProblemModal({
  open,
  onClose,
  defaultDate,
  reattemptEntry,
}: {
  open: boolean;
  onClose: () => void;
  defaultDate: string;
  reattemptEntry?: CodingEntry | null;
}) {
  const { logCodingAttempt } = useApp();
  const [title, setTitle] = useState(reattemptEntry?.title || '');
  const [track, setTrack] = useState<CodingTrack>(reattemptEntry?.track || 'DSA');
  const [platform, setPlatform] = useState<CodingPlatform>(reattemptEntry?.platform || 'NeetCode 150');
  const [pattern, setPattern] = useState(reattemptEntry?.pattern || 'Arrays & Hashing');
  const [difficulty, setDifficulty] = useState<Difficulty>(reattemptEntry?.difficulty || 'Medium');
  const [link, setLink] = useState(reattemptEntry?.link || '');
  const [date, setDate] = useState(defaultDate);
  const [independence, setIndependence] = useState<Independence>('Solved Cold');
  const [timeMinutes, setTimeMinutes] = useState(25);
  const [confidence, setConfidence] = useState(3);
  const [timeComplexity, setTimeComplexity] = useState('O(n)');
  const [spaceComplexity, setSpaceComplexity] = useState('O(n)');
  const [mistakeOrTakeaway, setMistakeOrTakeaway] = useState('');

  React.useEffect(() => {
    if (!open) return;
    if (reattemptEntry) {
      setTitle(reattemptEntry.title);
      setTrack(reattemptEntry.track);
      setPlatform(reattemptEntry.platform);
      setPattern(reattemptEntry.pattern);
      setDifficulty(reattemptEntry.difficulty);
      setLink(reattemptEntry.link);
      setDate(defaultDate);
      setIndependence('Solved Cold');
      setTimeMinutes(20);
      setConfidence(4);
      setTimeComplexity(reattemptEntry.attempts[reattemptEntry.attempts.length - 1]?.timeComplexity || 'O(n)');
      setSpaceComplexity(reattemptEntry.attempts[reattemptEntry.attempts.length - 1]?.spaceComplexity || 'O(n)');
      setMistakeOrTakeaway('');
    } else {
      setTitle('');
      setTrack('DSA');
      setPlatform('NeetCode 150');
      setPattern('Arrays & Hashing');
      setDifficulty('Easy');
      setLink('');
      setDate(defaultDate);
      setIndependence('Solved Cold');
      setTimeMinutes(25);
      setConfidence(3);
      setTimeComplexity('O(n)');
      setSpaceComplexity('O(1)');
      setMistakeOrTakeaway('');
    }
  }, [open, reattemptEntry, defaultDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    logCodingAttempt({
      existingEntryId: reattemptEntry?.id,
      title,
      track,
      platform,
      pattern,
      difficulty,
      link,
      date,
      independence,
      timeMinutes,
      confidence,
      timeComplexity,
      spaceComplexity,
      mistakeOrTakeaway,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={reattemptEntry ? `Log Attempt #${reattemptEntry.attempts.length + 1}` : 'Log Coding / SQL Problem'}
      subtitle="Auto-schedules your next spaced-repetition revision based on confidence."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Problem Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Valid Anagram or Top 3 Salaries per Dept"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Track</label>
            <select
              value={track}
              onChange={(e) => setTrack(e.target.value as CodingTrack)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              {TRACKS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Platform</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as CodingPlatform)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Pattern</label>
            <input
              list="pattern-list"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <datalist id="pattern-list">
              {PATTERN_SUGGESTIONS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Independence</label>
            <select
              value={independence}
              onChange={(e) => setIndependence(e.target.value as Independence)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              {INDEPENDENCES.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Time (min)</label>
              <input
                type="number"
                min={1}
                max={300}
                value={timeMinutes}
                onChange={(e) => setTimeMinutes(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Time Complexity</label>
            <input
              value={timeComplexity}
              onChange={(e) => setTimeComplexity(e.target.value)}
              placeholder="O(n log n)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Space Complexity</label>
            <input
              value={spaceComplexity}
              onChange={(e) => setSpaceComplexity(e.target.value)}
              placeholder="O(n)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5">
            <div>
              <div className="text-xs font-medium text-slate-800">Confidence (schedules next revision)</div>
              <div className="text-[11px] text-slate-500">
                1–2: +1d · 3: +3d · 4: +7d · 5: +14d
              </div>
            </div>
            <ConfidencePicker value={confidence} onChange={setConfidence} />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Problem Link</label>
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://leetcode.com/problems/..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Mistake / Key Takeaway</label>
            <textarea
              rows={2}
              value={mistakeOrTakeaway}
              onChange={(e) => setMistakeOrTakeaway(e.target.value)}
              placeholder="What tripped you up? What invariant unlocks it?"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">
            {reattemptEntry ? 'Save Re-Attempt' : 'Log Problem'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function CodingLogView() {
  const { state, todayISO, deleteCodingEntry } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [reattemptEntry, setReattemptEntry] = useState<CodingEntry | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [trackFilter, setTrackFilter] = useState<string>('all');
  const [diffFilter, setDiffFilter] = useState<string>('all');
  const [indFilter, setIndFilter] = useState<string>('all');
  const [weekFilter, setWeekFilter] = useState<string>('all');
  const [patternFilter, setPatternFilter] = useState<string>('all');
  const [weakOnly, setWeakOnly] = useState(false);

  const analytics = useMemo(() => computeAnalytics(state, todayISO), [state, todayISO]);
  const weakestSet = useMemo(
    () => new Set(analytics.weakestPatterns.map((p) => p.pattern)),
    [analytics.weakestPatterns]
  );

  const allPatterns = useMemo(
    () => Array.from(new Set(state.codingEntries.map((e) => e.pattern))).sort(),
    [state.codingEntries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.codingEntries.filter((e) => {
      const latest = e.attempts[e.attempts.length - 1];
      if (q && !e.title.toLowerCase().includes(q) && !e.pattern.toLowerCase().includes(q)) return false;
      if (trackFilter !== 'all' && e.track !== trackFilter) return false;
      if (diffFilter !== 'all' && e.difficulty !== diffFilter) return false;
      if (weekFilter !== 'all' && String(e.weekNumber) !== weekFilter) return false;
      if (patternFilter !== 'all' && e.pattern !== patternFilter) return false;
      if (indFilter === 'resolve_targets' && latest?.independence === 'Solved Cold') return false;
      if (indFilter !== 'all' && indFilter !== 'resolve_targets' && latest?.independence !== indFilter) {
        return false;
      }
      if (weakOnly && !weakestSet.has(e.pattern)) return false;
      return true;
    });
  }, [state.codingEntries, search, trackFilter, diffFilter, indFilter, weekFilter, patternFilter, weakOnly, weakestSet]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Coding &amp; Query Log</h1>
          <p className="text-sm text-slate-500 tabular-nums">
            {state.codingEntries.length} problems · {analytics.totalAttemptsLogged} attempts ·{' '}
            {analytics.coldPercentage}% solved cold
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setReattemptEntry(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Log Problem
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-9000 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search problem title or pattern..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setIndFilter((prev) => (prev === 'resolve_targets' ? 'all' : 'resolve_targets'))
              }
              className={`rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer ${
                indFilter === 'resolve_targets'
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
              }`}
            >
              Re-Solve Targets (Hint/Sol)
            </button>
            <button
              type="button"
              onClick={() => setWeakOnly((w) => !w)}
              className={`rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer ${
                weakOnly
                  ? 'border-rose-400 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
              }`}
            >
              Weakest Patterns
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="all">All Tracks</option>
            {TRACKS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="all">All Difficulties</option>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select
            value={weekFilter}
            onChange={(e) => setWeekFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="all">All Weeks</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => <option key={w} value={String(w)}>Week {w}</option>)}
          </select>
          <select
            value={patternFilter}
            onChange={(e) => setPatternFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="all">All Patterns</option>
            {allPatterns.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </Card>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Code2 className="h-6 w-6" />}
          title={state.codingEntries.length === 0 ? 'No problems logged yet' : 'No matching problems'}
          description={
            state.codingEntries.length === 0
              ? 'Log your first DSA problem, SQL query, or backend drill to start tracking independence (% Solved Cold), multi-attempt progress, and auto-scheduled revisions.'
              : 'Try clearing one of your active filters.'
          }
          action={
            state.codingEntries.length === 0 ? (
              <Button
                variant="primary"
                onClick={() => {
                  setReattemptEntry(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Log First Problem
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const latest = entry.attempts[entry.attempts.length - 1];
            const first = entry.attempts[0];
            const expanded = expandedId === entry.id;

            const indTone =
              latest?.independence === 'Solved Cold'
                ? 'emerald'
                : latest?.independence === 'Small Hint'
                  ? 'amber'
                  : 'rose';

            const diffTone =
              entry.difficulty === 'Easy'
                ? 'teal'
                : entry.difficulty === 'Medium'
                  ? 'amber'
                  : 'rose';

            return (
              <Card key={entry.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="sky">{entry.track}</Badge>
                      <Badge tone={diffTone}>{entry.difficulty}</Badge>
                      <Badge tone="violet">{entry.pattern}</Badge>
                      <Badge tone={indTone}>{latest?.independence}</Badge>
                      <Badge tone="slate">W{entry.weekNumber}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {entry.title}
                      </h3>
                      {entry.link && (
                        <a
                          href={entry.link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-600 hover:text-sky-700 shrink-0"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
                      <span>{entry.platform}</span>
                      <span>
                        {entry.attempts.length} {entry.attempts.length === 1 ? 'attempt' : 'attempts'}
                        {entry.attempts.length > 1 && first && latest
                          ? ` (${first.timeMinutes}m → ${latest.timeMinutes}m)`
                          : latest
                            ? ` (${latest.timeMinutes}m)`
                            : ''}
                      </span>
                      <span>Confidence: {latest?.confidence}/5</span>
                      <span>Next rev: {formatShortDate(entry.nextRevisionDate)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setReattemptEntry(entry);
                        setModalOpen(true);
                      }}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Re-Attempt
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setExpandedId(expanded ? null : entry.id)}
                    >
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteCodingEntry(entry.id)}
                      title="Delete entry"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-3.5 pt-3.5 border-t border-slate-200 space-y-2">
                    <div className="text-xs font-semibold text-slate-700">Attempt History</div>
                    {entry.attempts.map((att, idx) => (
                      <div
                        key={att.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800 tabular-nums">
                            Attempt #{idx + 1} · {formatShortDate(att.date)}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                            <Badge
                              tone={
                                att.independence === 'Solved Cold'
                                  ? 'emerald'
                                  : att.independence === 'Small Hint'
                                    ? 'amber'
                                    : 'rose'
                              }
                            >
                              {att.independence}
                            </Badge>
                            <Badge tone="slate">{att.timeMinutes}m</Badge>
                            <Badge tone="sky">Conf {att.confidence}/5</Badge>
                          </div>
                        </div>
                        {(att.timeComplexity || att.spaceComplexity) && (
                          <div className="text-slate-500">
                            Time: <code className="text-slate-800">{att.timeComplexity || '—'}</code> · Space:{' '}
                            <code className="text-slate-800">{att.spaceComplexity || '—'}</code>
                          </div>
                        )}
                        {att.mistakeOrTakeaway && (
                          <div className="text-slate-700">{att.mistakeOrTakeaway}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <QuickLogProblemModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setReattemptEntry(null);
        }}
        defaultDate={todayISO}
        reattemptEntry={reattemptEntry}
      />
    </div>
  );
}
