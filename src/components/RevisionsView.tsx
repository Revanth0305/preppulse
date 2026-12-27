import React, { useMemo, useState } from 'react';
import { ExternalLink, Plus, Repeat, Trash2 } from 'lucide-react';
import type { RevisionItem } from '../types';
import { useApp } from '../context/AppContext';
import { diffDaysISO, formatShortDate } from '../utils/dates';
import { groupRevisionsByBucket } from '../utils/spacedRepetition';
import { Badge, Button, Card, ConfidencePicker, EmptyState, Modal } from './ui';

export function RevisionsView() {
  const { state, todayISO, reviewRevisionItem, addManualRevision, deleteRevisionItem } = useApp();
  const [reviewing, setReviewing] = useState<RevisionItem | null>(null);
  const [newConf, setNewConf] = useState(3);
  const [reviewNote, setReviewNote] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualPattern, setManualPattern] = useState('Java');
  const [manualConf, setManualConf] = useState(3);
  const [manualNote, setManualNote] = useState('');

  const buckets = useMemo(
    () => groupRevisionsByBucket(state.revisionItems, todayISO),
    [state.revisionItems, todayISO]
  );

  const openReview = (item: RevisionItem) => {
    setReviewing(item);
    setNewConf(item.confidence);
    setReviewNote('');
  };

  const submitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    reviewRevisionItem(reviewing.id, newConf, reviewNote);
    setReviewing(null);
  };

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    addManualRevision({
      title: manualTitle,
      pattern: manualPattern,
      confidence: manualConf,
      notes: manualNote,
    });
    setManualTitle('');
    setManualNote('');
    setAddOpen(false);
  };

  const renderSection = (
    title: string,
    items: RevisionItem[],
    tone: 'rose' | 'violet' | 'sky' | 'emerald'
  ) => (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
        <Badge tone={tone}>{items.length}</Badge>
      </div>
      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-xs text-slate-9000">
          Nothing here right now.
        </div>
      ) : (
        <div className="grid gap-2.5 md:grid-cols-2">
          {items.map((item) => {
            const diff = diffDaysISO(item.nextDueDate, todayISO);
            const dueLabel =
              diff < 0
                ? `${Math.abs(diff)}d overdue`
                : diff === 0
                  ? 'Due today'
                  : `In ${diff}d (${formatShortDate(item.nextDueDate)})`;

            return (
              <Card key={item.id} className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={tone}>{dueLabel}</Badge>
                    <Badge tone="slate">{item.sourceType}</Badge>
                    <Badge tone="violet">{item.pattern}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sky-600 hover:text-sky-700"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    Confidence {item.confidence}/5 · Interval +{item.intervalDays}d · {item.history.length} reviews
                  </div>
                  {item.notes && <p className="text-xs text-slate-700 line-clamp-2">{item.notes}</p>}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                  <Button size="sm" variant="primary" onClick={() => openReview(item)}>
                    Revise Now
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteRevisionItem(item.id)}
                    title="Delete item"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Revision Queue</h1>
          <p className="text-sm text-slate-500">
            Auto-scheduled SM-2 confidence intervals: 1–2 (+1→3→7→14d) · 3 (+3→7→14→30d) · 4 (+7→21d) · 5 (+14→30d)
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Topic
        </Button>
      </div>

      {state.revisionItems.length === 0 ? (
        <EmptyState
          icon={<Repeat className="h-6 w-6" />}
          title="Revision Queue is clean"
          description="Every coding problem you log (or topic you mark for revision in Topics & Defense) automatically lands here with confidence-based spaced-repetition dates."
          action={
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Manual Revision
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {renderSection('Overdue', buckets.overdue, 'rose')}
          {renderSection('Due Today', buckets.today, 'violet')}
          {renderSection('Coming Next 7 Days', buckets.upcoming7, 'sky')}
          {buckets.later.length > 0 && renderSection('Scheduled Later', buckets.later, 'emerald')}
        </div>
      )}

      {/* Revise Modal */}
      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={reviewing ? `Revise: ${reviewing.title}` : ''}
        subtitle="Re-rate your recall confidence — intervals bump or reset automatically."
      >
        <form onSubmit={submitReview} className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-700">How cleanly did you recall / solve it?</div>
            <ConfidencePicker value={newConf} onChange={setNewConf} />
            <p className="text-[11px] text-slate-500">
              {newConf <= 2 && 'Resets tight: +1d → +3d → +7d → +14d'}
              {newConf === 3 && 'Partial recall: +3d → +7d → +14d → +30d'}
              {newConf === 4 && 'Mostly solid: +7d → +21d'}
              {newConf === 5 && 'Explained/solved cold: +14d → +30d'}
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Quick Note (optional)</label>
            <textarea
              rows={2}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Any edge case or syntax you hesitated on?"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none resize-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReviewing(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Review</Button>
          </div>
        </form>
      </Modal>

      {/* Manual Add Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Manual Revision Item"
        subtitle="Schedule any concept, bug story, or SQL query pattern."
      >
        <form onSubmit={submitManual} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Topic / Title *</label>
            <input
              required
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="e.g., PostgreSQL REPEATABLE READ anomalies"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Category / Pattern</label>
              <input
                value={manualPattern}
                onChange={(e) => setManualPattern(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Initial Confidence</label>
              <div className="pt-0.5">
                <ConfidencePicker value={manualConf} onChange={setManualConf} />
              </div>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
            <textarea
              rows={2}
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none resize-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Schedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
