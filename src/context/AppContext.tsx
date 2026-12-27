import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  AppSettings,
  AppState,
  BlockStatus,
  CodingAttempt,
  CodingEntry,
  CodingPlatform,
  CodingTrack,
  Difficulty,
  FeedbackCategory,
  FeedbackEntry,
  FeedbackSource,
  FeedbackStatus,
  Independence,
  JobApplication,
  JobChannel,
  JobStatus,
  NavTab,
  NightlyLog,
  ProjectDefenseCard,
  RevisionSourceType,
  TopicStatus,
} from '../types';
import {
  createInitialState,
  shiftDaysToStartDate,
  updateDaysLanguage,
} from '../data/seedData';
import { addDaysISO, createId, getTodayISO } from '../utils/dates';
import { applyRevisionReview, scheduleNextRevisionDate } from '../utils/spacedRepetition';
import { loadStateFromStorage, saveStateToStorage } from '../utils/storage';
import {
  clearLocalSupabaseConfig,
  getSupabaseClient,
  getSupabaseConfig,
  saveLocalSupabaseConfig,
  type SupabaseConnectionConfig,
} from '../utils/supabaseClient';
import {
  fetchCloudState,
  hasAnyUserProgress,
  pushCloudState,
  resolveSyncDirection,
  type SyncStatus,
} from '../utils/cloudSync';

export interface LogCodingInput {
  existingEntryId?: string;
  title: string;
  track: CodingTrack;
  platform: CodingPlatform;
  pattern: string;
  difficulty: Difficulty;
  link: string;
  date: string;
  independence: Independence;
  timeMinutes: number;
  confidence: number;
  timeComplexity: string;
  spaceComplexity: string;
  mistakeOrTakeaway: string;
}

interface AppContextValue {
  state: AppState;
  todayISO: string;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  selectedDayDate: string;
  setSelectedDayDate: (date: string) => void;
  toast: { message: string; tone: 'info' | 'success' | 'warn' } | null;
  notify: (message: string, tone?: 'info' | 'success' | 'warn') => void;

  // Day & Block mutations
  updateBlockStatus: (dayId: string, blockId: string, status: BlockStatus) => void;
  updateBlockMinutes: (dayId: string, blockId: string, minutes: number) => void;
  updateBlockConfidence: (dayId: string, blockId: string, confidence: number) => void;
  updateBlockNotes: (dayId: string, blockId: string, notes: string) => void;
  toggleLateNightMode: (dayId: string) => void;
  updateNightlyLog: (dayId: string, patch: Partial<NightlyLog>) => void;
  rescheduleBlock: (fromDayId: string, blockId: string, targetDayId: string) => void;
  addCustomTaskToDay: (dayDate: string, title: string, subtitle: string, targetMinutes?: number) => string;

  // Coding CRM mutations
  logCodingAttempt: (input: LogCodingInput) => void;
  deleteCodingEntry: (entryId: string) => void;

  // Revisions mutations
  reviewRevisionItem: (itemId: string, confidence: number, note?: string) => void;
  addManualRevision: (input: {
    title: string;
    pattern: string;
    confidence: number;
    sourceType?: RevisionSourceType;
    sourceId?: string;
    link?: string;
    notes?: string;
  }) => void;
  deleteRevisionItem: (itemId: string) => void;

  // Topics & Defense mutations
  updateTopicStatus: (topicId: string, status: TopicStatus) => void;
  updateTopicNote: (topicId: string, note: string) => void;
  scheduleTopicRevision: (topicId: string, confidence?: number) => void;
  updateProjectDefense: (projectId: ProjectDefenseCard['id'], patch: Partial<ProjectDefenseCard>) => void;
  updateDefenseQuestion: (
    projectId: ProjectDefenseCard['id'],
    questionId: string,
    patch: { answer?: string; ready?: boolean }
  ) => void;

  // Feedback & Jobs mutations
  addFeedback: (input: {
    source: FeedbackSource;
    sourceName?: string;
    date: string;
    category: FeedbackCategory;
    note: string;
    actionStep: string;
    targetDate?: string;
    linkedJobId?: string;
  }) => string;
  updateFeedbackStatus: (id: string, status: FeedbackStatus) => void;
  deleteFeedback: (id: string) => void;
  pushFeedbackToCalendar: (feedbackId: string, targetDate: string) => void;

  addJobApplication: (input: {
    company: string;
    role: string;
    dateApplied: string;
    channel: JobChannel;
    status: JobStatus;
    url?: string;
    interviewFeedback: string;
  }) => void;
  updateJobApplication: (id: string, patch: Partial<JobApplication>) => void;
  deleteJobApplication: (id: string) => void;
  copyJobFeedbackToVault: (jobId: string) => void;

  // Weekly snapshots
  saveWeeklySnapshot: (weekNumber: number, focusNextWeek: string, snapshotData: {
    plannedHours: number;
    actualHours: number;
    dsaCold: number;
    dsaHint: number;
    dsaSolution: number;
    sqlQueriesWritten: number;
    applicationsSent: number;
    slippedTopics: string[];
  }) => void;

  // Settings & Backup
  updateSettings: (patch: Partial<AppSettings>) => void;
  replaceFullState: (newState: AppState) => void;
  resetAllProgress: () => void;

  // Cloud Sync (Supabase Free Tier)
  supabaseConfig: SupabaseConnectionConfig | null;
  cloudUser: User | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  connectSupabaseRuntime: (url: string, anonKey: string) => boolean;
  disconnectSupabaseRuntime: () => void;
  signInWithPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithMagicLink: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOutCloud: () => Promise<void>;
  syncNow: () => Promise<void>;
  pullFromCloud: () => Promise<void>;
  pushToCloud: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function resolveInitialSelectedDate(state: AppState, todayISO: string): string {
  const match = state.days.find((d) => d.date === todayISO);
  if (match) return match.date;
  // Before Dec 28, 2026 -> open Day 1 ready to go. After Day 56 -> open Day 56.
  if (todayISO < (state.days[0]?.date || '2026-12-28')) {
    return state.days[0]?.date || '2026-12-28';
  }
  return state.days[state.days.length - 1]?.date || todayISO;
}

function findWeekNumberForDate(state: AppState, dateISO: string): number {
  const found = state.days.find((d) => d.date === dateISO);
  if (found) return found.weekNumber;
  if (dateISO < (state.days[0]?.date || '2026-12-28')) return 1;
  return 8;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setStateRaw] = useState<AppState>(() => loadStateFromStorage());
  const todayISO = useMemo(() => getTodayISO(), []);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [selectedDayDate, setSelectedDayDate] = useState<string>(() =>
    resolveInitialSelectedDate(state, todayISO)
  );
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'warn' } | null>(null);

  // Supabase cloud sync state
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConnectionConfig | null>(() =>
    getSupabaseConfig()
  );
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    getSupabaseConfig() ? 'signed_out' : 'unconfigured'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const suppressCloudPushRef = useRef(false);
  const hasBootSyncedRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Stamp lastUpdatedAt on every local user edit for accurate cross-device conflict checks
  const setState: React.Dispatch<React.SetStateAction<AppState>> = useCallback((updater) => {
    setStateRaw((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next === prev) return prev;
      return {
        ...next,
        lastUpdatedAt: new Date().toISOString(),
      };
    });
  }, []);

  useEffect(() => {
    saveStateToStorage(state);
  }, [state]);

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'warn' = 'success') => {
    setToast({ message, tone });
  }, []);

  // Reconcile local vs cloud once signed in
  const reconcileWithCloud = useCallback(async (userId: string) => {
    const client = getSupabaseClient();
    if (!client) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }

    setSyncStatus('syncing');
    setSyncError(null);
    const { row, error } = await fetchCloudState(client, userId);
    if (error) {
      setSyncStatus('error');
      setSyncError(error);
      return;
    }

    const local = stateRef.current;
    const direction = resolveSyncDirection(
      local.lastUpdatedAt,
      row?.updated_at ?? null,
      hasAnyUserProgress(local)
    );

    if (direction === 'pull' && row) {
      suppressCloudPushRef.current = true;
      setStateRaw(row.state);
      setSelectedDayDate(resolveInitialSelectedDate(row.state, todayISO));
      setLastSyncedAt(row.updated_at);
      setSyncStatus('synced');
      notify('Synced latest study data from cloud.', 'info');
    } else if (direction === 'push') {
      const pushed = await pushCloudState(client, userId, local);
      if (!pushed.ok) {
        setSyncStatus('error');
        setSyncError(pushed.error || 'Failed to upload state.');
        return;
      }
      setLastSyncedAt(pushed.updatedAt || new Date().toISOString());
      setSyncStatus('synced');
    } else {
      setLastSyncedAt(row?.updated_at || new Date().toISOString());
      setSyncStatus('synced');
    }
  }, [notify, todayISO]);

  // Listen to Supabase auth state changes
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || !supabaseConfig) {
      setCloudUser(null);
      setSyncStatus('unconfigured');
      return;
    }

    let mounted = true;
    void client.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      setCloudUser(user);
      if (!user) {
        setSyncStatus('signed_out');
        hasBootSyncedRef.current = false;
      } else {
        setSyncStatus('idle');
        if (!hasBootSyncedRef.current) {
          hasBootSyncedRef.current = true;
          void reconcileWithCloud(user.id);
        }
      }
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      setCloudUser(user);
      if (!user) {
        setSyncStatus('signed_out');
        setLastSyncedAt(null);
        hasBootSyncedRef.current = false;
      } else if (!hasBootSyncedRef.current) {
        hasBootSyncedRef.current = true;
        void reconcileWithCloud(user.id);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [supabaseConfig, reconcileWithCloud]);

  // Auto-push local edits (debounced 1.2s) when signed in & online
  useEffect(() => {
    if (!cloudUser) return;
    if (suppressCloudPushRef.current) {
      suppressCloudPushRef.current = false;
      return;
    }
    if (!hasBootSyncedRef.current) return;

    const timer = window.setTimeout(async () => {
      const client = getSupabaseClient();
      if (!client) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('syncing');
      const res = await pushCloudState(client, cloudUser.id, stateRef.current);
      if (!res.ok) {
        setSyncStatus('error');
        setSyncError(res.error || 'Sync failed.');
      } else {
        setSyncError(null);
        setLastSyncedAt(res.updatedAt || new Date().toISOString());
        setSyncStatus('synced');
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [state, cloudUser]);

  // Sync automatically when coming back online
  useEffect(() => {
    const onOnline = () => {
      if (cloudUser) void reconcileWithCloud(cloudUser.id);
    };
    const onOffline = () => {
      if (cloudUser) setSyncStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [cloudUser, reconcileWithCloud]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const updateBlockStatus = (dayId: string, blockId: string, status: BlockStatus) => {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.id !== dayId) return d;
        return {
          ...d,
          blocks: d.blocks.map((b) => {
            if (b.id !== blockId) return b;
            const autoMins =
              status === 'completed' && b.actualMinutes === 0 ? b.targetMinutes : b.actualMinutes;
            return { ...b, status, actualMinutes: autoMins };
          }),
        };
      }),
    }));
  };

  const updateBlockMinutes = (dayId: string, blockId: string, minutes: number) => {
    const clean = Math.max(0, Math.min(600, Math.round(minutes)));
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id !== dayId
          ? d
          : {
              ...d,
              blocks: d.blocks.map((b) => (b.id === blockId ? { ...b, actualMinutes: clean } : b)),
            }
      ),
    }));
  };

  const updateBlockConfidence = (dayId: string, blockId: string, confidence: number) => {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id !== dayId
          ? d
          : {
              ...d,
              blocks: d.blocks.map((b) => (b.id === blockId ? { ...b, confidence } : b)),
            }
      ),
    }));
  };

  const updateBlockNotes = (dayId: string, blockId: string, notes: string) => {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id !== dayId
          ? d
          : {
              ...d,
              blocks: d.blocks.map((b) => (b.id === blockId ? { ...b, notes } : b)),
            }
      ),
    }));
  };

  const toggleLateNightMode = (dayId: string) => {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.id === dayId ? { ...d, lateNightMode: !d.lateNightMode } : d)),
    }));
  };

  const updateNightlyLog = (dayId: string, patch: Partial<NightlyLog>) => {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id !== dayId
          ? d
          : {
              ...d,
              nightlyLog: {
                ...d.nightlyLog,
                ...patch,
                updatedAt: new Date().toISOString(),
              },
            }
      ),
    }));
  };

  const rescheduleBlock = (fromDayId: string, blockId: string, targetDayId: string) => {
    if (fromDayId === targetDayId) return;
    setState((prev) => {
      const sourceDay = prev.days.find((d) => d.id === fromDayId);
      const targetDay = prev.days.find((d) => d.id === targetDayId);
      const block = sourceDay?.blocks.find((b) => b.id === blockId);
      if (!sourceDay || !targetDay || !block) return prev;

      const movedBlock = {
        ...block,
        id: createId('blk'),
        order: targetDay.blocks.length + 1,
        timeRange: 'Rescheduled',
        status: 'pending' as BlockStatus,
        actualMinutes: 0,
        rescheduledFrom: sourceDay.date,
        movedTo: undefined,
      };

      return {
        ...prev,
        days: prev.days.map((d) => {
          if (d.id === fromDayId) {
            return {
              ...d,
              blocks: d.blocks.map((b) =>
                b.id === blockId ? { ...b, movedTo: targetDay.date, status: 'skipped' } : b
              ),
            };
          }
          if (d.id === targetDayId) {
            return { ...d, blocks: [...d.blocks, movedBlock] };
          }
          return d;
        }),
      };
    });
    notify('Block rescheduled to new study day.');
  };

  const addCustomTaskToDay = (
    dayDate: string,
    title: string,
    subtitle: string,
    targetMinutes = 30
  ): string => {
    let actualTargetDate = dayDate;
    setState((prev) => {
      const found = prev.days.find((d) => d.date === dayDate) || prev.days[0];
      if (!found) return prev;
      actualTargetDate = found.date;
      const newBlock = {
        id: createId('blk'),
        order: found.blocks.length + 1,
        timeRange: 'Action Item',
        title,
        subtitle,
        type: 'revision' as const,
        targetMinutes,
        actualMinutes: 0,
        status: 'pending' as BlockStatus,
      };
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.id === found.id ? { ...d, blocks: [...d.blocks, newBlock] } : d
        ),
      };
    });
    return actualTargetDate;
  };

  const logCodingAttempt = (input: LogCodingInput) => {
    const attempt: CodingAttempt = {
      id: createId('att'),
      date: input.date,
      independence: input.independence,
      timeMinutes: Math.max(1, Math.round(input.timeMinutes)),
      confidence: Math.max(1, Math.min(5, Math.round(input.confidence))),
      timeComplexity: input.timeComplexity.trim(),
      spaceComplexity: input.spaceComplexity.trim(),
      mistakeOrTakeaway: input.mistakeOrTakeaway.trim(),
    };

    setState((prev) => {
      const weekNumber = findWeekNumberForDate(prev, input.date);
      const normTitle = input.title.trim().toLowerCase();
      const existing =
        (input.existingEntryId && prev.codingEntries.find((e) => e.id === input.existingEntryId)) ||
        prev.codingEntries.find((e) => e.title.trim().toLowerCase() === normTitle);

      const sched = scheduleNextRevisionDate(input.date, attempt.confidence);
      const nowISO = new Date().toISOString();

      let nextEntries: CodingEntry[];
      let nextRevisions = [...prev.revisionItems];

      if (existing) {
        const revIndex = nextRevisions.findIndex(
          (r) => r.id === existing.revisionId || (r.sourceType === 'coding' && r.sourceId === existing.id)
        );
        let revisionId = existing.revisionId;

        if (revIndex >= 0) {
          nextRevisions[revIndex] = applyRevisionReview(
            nextRevisions[revIndex],
            attempt.confidence,
            input.date,
            `Re-attempt (${attempt.independence}, ${attempt.timeMinutes}m)`
          );
          revisionId = nextRevisions[revIndex].id;
        } else {
          revisionId = createId('rev');
          nextRevisions.push({
            id: revisionId,
            title: input.title.trim(),
            sourceType: 'coding',
            sourceId: existing.id,
            pattern: input.pattern.trim() || existing.pattern,
            link: input.link.trim() || existing.link,
            confidence: attempt.confidence,
            stage: sched.nextStage,
            intervalDays: sched.intervalDays,
            nextDueDate: sched.nextDueDate,
            lastReviewedDate: input.date,
            history: [
              {
                date: input.date,
                confidence: attempt.confidence,
                scheduledIntervalDays: sched.intervalDays,
                wasOnTime: true,
                note: `Attempt logged (${attempt.independence})`,
              },
            ],
            createdAt: nowISO,
          });
        }

        const updatedRev = nextRevisions.find((r) => r.id === revisionId);
        nextEntries = prev.codingEntries.map((e) =>
          e.id !== existing.id
            ? e
            : {
                ...e,
                title: input.title.trim(),
                track: input.track,
                platform: input.platform,
                pattern: input.pattern.trim(),
                difficulty: input.difficulty,
                link: input.link.trim(),
                weekNumber,
                dayDate: input.date,
                attempts: [...e.attempts, attempt],
                revisionId,
                nextRevisionDate: updatedRev?.nextDueDate || sched.nextDueDate,
                updatedAt: nowISO,
              }
        );
      } else {
        const entryId = createId('code');
        const revisionId = createId('rev');
        const newEntry: CodingEntry = {
          id: entryId,
          title: input.title.trim(),
          track: input.track,
          platform: input.platform,
          pattern: input.pattern.trim() || 'General',
          difficulty: input.difficulty,
          link: input.link.trim(),
          weekNumber,
          dayDate: input.date,
          attempts: [attempt],
          nextRevisionDate: sched.nextDueDate,
          revisionId,
          createdAt: nowISO,
          updatedAt: nowISO,
        };
        nextEntries = [newEntry, ...prev.codingEntries];
        nextRevisions.unshift({
          id: revisionId,
          title: newEntry.title,
          sourceType: 'coding',
          sourceId: entryId,
          pattern: newEntry.pattern,
          link: newEntry.link || undefined,
          confidence: attempt.confidence,
          stage: sched.nextStage,
          intervalDays: sched.intervalDays,
          nextDueDate: sched.nextDueDate,
          lastReviewedDate: input.date,
          history: [],
          notes: attempt.mistakeOrTakeaway || undefined,
          createdAt: nowISO,
        });
      }

      return {
        ...prev,
        codingEntries: nextEntries,
        revisionItems: nextRevisions,
      };
    });
    notify(`Logged "${input.title.trim()}" & scheduled revision.`);
  };

  const deleteCodingEntry = (entryId: string) => {
    setState((prev) => ({
      ...prev,
      codingEntries: prev.codingEntries.filter((e) => e.id !== entryId),
      revisionItems: prev.revisionItems.filter(
        (r) => !(r.sourceType === 'coding' && r.sourceId === entryId)
      ),
    }));
    notify('Coding entry deleted.', 'info');
  };

  const reviewRevisionItem = (itemId: string, confidence: number, note?: string) => {
    setState((prev) => {
      const target = prev.revisionItems.find((i) => i.id === itemId);
      if (!target) return prev;
      const updated = applyRevisionReview(target, confidence, todayISO, note);
      return {
        ...prev,
        revisionItems: prev.revisionItems.map((i) => (i.id === itemId ? updated : i)),
        codingEntries:
          updated.sourceType === 'coding' && updated.sourceId
            ? prev.codingEntries.map((c) =>
                c.id === updated.sourceId ? { ...c, nextRevisionDate: updated.nextDueDate } : c
              )
            : prev.codingEntries,
      };
    });
    notify('Revision saved — next interval updated!');
  };

  const addManualRevision = (input: {
    title: string;
    pattern: string;
    confidence: number;
    sourceType?: RevisionSourceType;
    sourceId?: string;
    link?: string;
    notes?: string;
  }) => {
    const sched = scheduleNextRevisionDate(todayISO, input.confidence);
    setState((prev) => ({
      ...prev,
      revisionItems: [
        {
          id: createId('rev'),
          title: input.title.trim(),
          sourceType: input.sourceType || 'custom',
          sourceId: input.sourceId,
          pattern: input.pattern.trim() || 'General',
          link: input.link?.trim() || undefined,
          confidence: Math.max(1, Math.min(5, Math.round(input.confidence))),
          stage: sched.nextStage,
          intervalDays: sched.intervalDays,
          nextDueDate: sched.nextDueDate,
          lastReviewedDate: todayISO,
          history: [],
          notes: input.notes?.trim() || undefined,
          createdAt: new Date().toISOString(),
        },
        ...prev.revisionItems,
      ],
    }));
    notify(`Scheduled revision for "${input.title.trim()}" (+${sched.intervalDays}d).`);
  };

  const deleteRevisionItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      revisionItems: prev.revisionItems.filter((i) => i.id !== itemId),
    }));
    notify('Revision item removed.', 'info');
  };

  const updateTopicStatus = (topicId: string, status: TopicStatus) => {
    setState((prev) => ({
      ...prev,
      topics: prev.topics.map((t) =>
        t.id === topicId ? { ...t, status, updatedAt: new Date().toISOString() } : t
      ),
    }));
  };

  const updateTopicNote = (topicId: string, summaryNote: string) => {
    setState((prev) => ({
      ...prev,
      topics: prev.topics.map((t) =>
        t.id === topicId ? { ...t, summaryNote, updatedAt: new Date().toISOString() } : t
      ),
    }));
  };

  const scheduleTopicRevision = (topicId: string, confidence = 3) => {
    const topic = state.topics.find((t) => t.id === topicId);
    if (!topic) return;
    const existing = state.revisionItems.find(
      (r) => r.id === topic.revisionId || (r.sourceType === 'topic' && r.sourceId === topicId)
    );
    if (existing) {
      notify('Already in Revision Queue.', 'info');
      return;
    }
    const sched = scheduleNextRevisionDate(todayISO, confidence);
    const revId = createId('rev');
    setState((prev) => ({
      ...prev,
      topics: prev.topics.map((t) => (t.id === topicId ? { ...t, revisionId: revId } : t)),
      revisionItems: [
        {
          id: revId,
          title: topic.title,
          sourceType: 'topic',
          sourceId: topic.id,
          pattern: topic.category,
          link: topic.referenceUrl || undefined,
          confidence,
          stage: sched.nextStage,
          intervalDays: sched.intervalDays,
          nextDueDate: sched.nextDueDate,
          lastReviewedDate: todayISO,
          history: [],
          notes: topic.summaryNote || undefined,
          createdAt: new Date().toISOString(),
        },
        ...prev.revisionItems,
      ],
    }));
    notify(`Added topic to Revision Queue (due +${sched.intervalDays}d).`);
  };

  const updateProjectDefense = (
    projectId: ProjectDefenseCard['id'],
    patch: Partial<ProjectDefenseCard>
  ) => {
    setState((prev) => ({
      ...prev,
      projectDefenses: prev.projectDefenses.map((pd) =>
        pd.id === projectId ? { ...pd, ...patch } : pd
      ),
    }));
  };

  const updateDefenseQuestion = (
    projectId: ProjectDefenseCard['id'],
    questionId: string,
    patch: { answer?: string; ready?: boolean }
  ) => {
    setState((prev) => ({
      ...prev,
      projectDefenses: prev.projectDefenses.map((pd) =>
        pd.id !== projectId
          ? pd
          : {
              ...pd,
              questions: pd.questions.map((q) => (q.id === questionId ? { ...q, ...patch } : q)),
            }
      ),
    }));
  };

  const addFeedback: AppContextValue['addFeedback'] = (input) => {
    const id = createId('fb');
    const entry: FeedbackEntry = {
      id,
      source: input.source,
      sourceName: input.sourceName?.trim() || undefined,
      date: input.date,
      category: input.category,
      note: input.note.trim(),
      actionStep: input.actionStep.trim(),
      targetDate: input.targetDate || undefined,
      status: 'open',
      linkedJobId: input.linkedJobId,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      feedbackEntries: [entry, ...prev.feedbackEntries],
    }));
    notify('Saved to Feedback Vault.');
    return id;
  };

  const updateFeedbackStatus = (id: string, status: FeedbackStatus) => {
    setState((prev) => ({
      ...prev,
      feedbackEntries: prev.feedbackEntries.map((f) => (f.id === id ? { ...f, status } : f)),
    }));
  };

  const deleteFeedback = (id: string) => {
    setState((prev) => ({
      ...prev,
      feedbackEntries: prev.feedbackEntries.filter((f) => f.id !== id),
    }));
    notify('Feedback deleted.', 'info');
  };

  const pushFeedbackToCalendar = (feedbackId: string, targetDate: string) => {
    const fb = state.feedbackEntries.find((f) => f.id === feedbackId);
    if (!fb) return;
    const assigned = addCustomTaskToDay(
      targetDate,
      `Feedback Action (${fb.category}): ${fb.actionStep || fb.note.slice(0, 60)}`,
      `From ${fb.source}${fb.sourceName ? ` (${fb.sourceName})` : ''}: ${fb.note}`,
      25
    );
    setState((prev) => ({
      ...prev,
      feedbackEntries: prev.feedbackEntries.map((f) =>
        f.id === feedbackId ? { ...f, pushedToCalendarDate: assigned, status: 'in_progress' } : f
      ),
    }));
    notify(`Added action item to Calendar (${assigned}).`);
  };

  const addJobApplication: AppContextValue['addJobApplication'] = (input) => {
    const app: JobApplication = {
      id: createId('job'),
      company: input.company.trim(),
      role: input.role.trim(),
      dateApplied: input.dateApplied,
      channel: input.channel,
      status: input.status,
      url: input.url?.trim() || undefined,
      interviewFeedback: input.interviewFeedback.trim(),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      jobApplications: [app, ...prev.jobApplications],
    }));
    notify(`Logged application to ${app.company}.`);
  };

  const updateJobApplication = (id: string, patch: Partial<JobApplication>) => {
    setState((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    }));
  };

  const deleteJobApplication = (id: string) => {
    setState((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.filter((j) => j.id !== id),
    }));
    notify('Application removed.', 'info');
  };

  const copyJobFeedbackToVault = (jobId: string) => {
    const job = state.jobApplications.find((j) => j.id === jobId);
    if (!job || !job.interviewFeedback.trim()) {
      notify('Add interview feedback notes first.', 'warn');
      return;
    }
    const fbId = addFeedback({
      source: 'Interviewer',
      sourceName: `${job.company} (${job.role})`,
      date: todayISO,
      category: 'Career',
      note: job.interviewFeedback,
      actionStep: `Address feedback from ${job.company} before next round.`,
      targetDate: addDaysISO(todayISO, 3),
      linkedJobId: job.id,
    });
    updateJobApplication(job.id, { copiedToFeedbackId: fbId });
  };

  const saveWeeklySnapshot: AppContextValue['saveWeeklySnapshot'] = (
    weekNumber,
    focusNextWeek,
    snapshotData
  ) => {
    setState((prev) => {
      const rest = prev.weeklySnapshots.filter((s) => s.weekNumber !== weekNumber);
      return {
        ...prev,
        weeklySnapshots: [
          {
            id: createId('snap'),
            weekNumber,
            savedAt: new Date().toISOString(),
            ...snapshotData,
            focusNextWeek: focusNextWeek.trim(),
          },
          ...rest,
        ].sort((a, b) => a.weekNumber - b.weekNumber),
      };
    });
    notify(`Saved Week ${weekNumber} Sunday Review snapshot!`);
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => {
      const nextSettings: AppSettings = { ...prev.settings, ...patch };
      let nextDays = prev.days;
      if (patch.startDate && patch.startDate !== prev.settings.startDate) {
        nextDays = shiftDaysToStartDate(nextDays, patch.startDate);
      }
      if (patch.dsaLanguage && patch.dsaLanguage !== prev.settings.dsaLanguage) {
        nextDays = updateDaysLanguage(nextDays, patch.dsaLanguage);
      }
      return {
        ...prev,
        settings: nextSettings,
        days: nextDays,
      };
    });
    if (patch.startDate) {
      setSelectedDayDate(patch.startDate);
    }
    notify('Settings updated.');
  };

  const replaceFullState = (newState: AppState) => {
    setState(newState);
    setSelectedDayDate(resolveInitialSelectedDate(newState, todayISO));
    notify('Backup restored successfully!');
  };

  const resetAllProgress = () => {
    const fresh = createInitialState(state.settings.startDate, state.settings.dsaLanguage);
    fresh.settings = { ...state.settings };
    setState(fresh);
    setSelectedDayDate(resolveInitialSelectedDate(fresh, todayISO));
    notify('All progress reset cleanly to 0.', 'info');
  };

  const connectSupabaseRuntime = (url: string, anonKey: string): boolean => {
    const cleanUrl = url.trim();
    const cleanKey = anonKey.trim();
    if (!cleanUrl.startsWith('https://') || cleanKey.length < 20) {
      notify('Enter a valid https:// Supabase URL and anon key.', 'warn');
      return false;
    }
    saveLocalSupabaseConfig(cleanUrl, cleanKey);
    hasBootSyncedRef.current = false;
    setSupabaseConfig(getSupabaseConfig());
    setSyncError(null);
    notify('Supabase project connected — sign in to sync.');
    return true;
  };

  const disconnectSupabaseRuntime = () => {
    clearLocalSupabaseConfig();
    hasBootSyncedRef.current = false;
    setCloudUser(null);
    setLastSyncedAt(null);
    setSyncError(null);
    setSupabaseConfig(getSupabaseConfig());
    notify('Disconnected local Supabase config (local data intact).', 'info');
  };

  const signInWithPassword = async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };
    const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false, error: error.message };
    notify('Signed in — syncing your study data!');
    return { ok: true };
  };

  const signUpWithPassword = async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };
    const { data, error } = await client.auth.signUp({ email: email.trim(), password });
    if (error) return { ok: false, error: error.message };
    if (data.session) {
      notify('Account created & signed in!');
    } else {
      notify('Check your email to confirm your account, then sign in.', 'info');
    }
    return { ok: true };
  };

  const signInWithMagicLink = async (email: string) => {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };
    const { error } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` },
    });
    if (error) return { ok: false, error: error.message };
    notify('Magic link sent — check your inbox!', 'info');
    return { ok: true };
  };

  const signOutCloud = async () => {
    const client = getSupabaseClient();
    if (client) await client.auth.signOut();
    setCloudUser(null);
    setLastSyncedAt(null);
    setSyncError(null);
    hasBootSyncedRef.current = false;
    setSyncStatus(supabaseConfig ? 'signed_out' : 'unconfigured');
    notify('Signed out (your local copy stays safe).', 'info');
  };

  const syncNow = async () => {
    if (!cloudUser) return;
    await reconcileWithCloud(cloudUser.id);
    notify('Sync check complete.');
  };

  const pullFromCloud = async () => {
    const client = getSupabaseClient();
    if (!client || !cloudUser) return;
    setSyncStatus('syncing');
    const { row, error } = await fetchCloudState(client, cloudUser.id);
    if (error) {
      setSyncStatus('error');
      setSyncError(error);
      notify(error, 'warn');
      return;
    }
    if (!row) {
      setSyncStatus('synced');
      notify('No cloud backup exists yet — push local first.', 'info');
      return;
    }
    suppressCloudPushRef.current = true;
    setStateRaw(row.state);
    setSelectedDayDate(resolveInitialSelectedDate(row.state, todayISO));
    setLastSyncedAt(row.updated_at);
    setSyncError(null);
    setSyncStatus('synced');
    notify('Pulled latest snapshot from Supabase.');
  };

  const pushToCloud = async () => {
    const client = getSupabaseClient();
    if (!client || !cloudUser) return;
    setSyncStatus('syncing');
    const res = await pushCloudState(client, cloudUser.id, stateRef.current);
    if (!res.ok) {
      setSyncStatus('error');
      setSyncError(res.error || 'Push failed.');
      notify(res.error || 'Push failed.', 'warn');
      return;
    }
    setLastSyncedAt(res.updatedAt || new Date().toISOString());
    setSyncError(null);
    setSyncStatus('synced');
    notify('Uploaded local data to Supabase.');
  };

  return (
    <AppContext.Provider
      value={{
        state,
        todayISO,
        activeTab,
        setActiveTab,
        selectedDayDate,
        setSelectedDayDate,
        toast,
        notify,
        updateBlockStatus,
        updateBlockMinutes,
        updateBlockConfidence,
        updateBlockNotes,
        toggleLateNightMode,
        updateNightlyLog,
        rescheduleBlock,
        addCustomTaskToDay,
        logCodingAttempt,
        deleteCodingEntry,
        reviewRevisionItem,
        addManualRevision,
        deleteRevisionItem,
        updateTopicStatus,
        updateTopicNote,
        scheduleTopicRevision,
        updateProjectDefense,
        updateDefenseQuestion,
        addFeedback,
        updateFeedbackStatus,
        deleteFeedback,
        pushFeedbackToCalendar,
        addJobApplication,
        updateJobApplication,
        deleteJobApplication,
        copyJobFeedbackToVault,
        saveWeeklySnapshot,
        updateSettings,
        replaceFullState,
        resetAllProgress,
        supabaseConfig,
        cloudUser,
        syncStatus,
        syncError,
        lastSyncedAt,
        connectSupabaseRuntime,
        disconnectSupabaseRuntime,
        signInWithPassword,
        signUpWithPassword,
        signInWithMagicLink,
        signOutCloud,
        syncNow,
        pullFromCloud,
        pushToCloud,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
