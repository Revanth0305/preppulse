import type { SupabaseClient } from '@supabase/supabase-js';
import type { AppState } from '../types';
import { validateImportedState } from './exportBackup';

export type SyncStatus =
  | 'unconfigured'
  | 'signed_out'
  | 'idle'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error';

export const CLOUD_TABLE = 'preppulse_states';

export interface CloudRow {
  user_id: string;
  schema_version: number;
  state: AppState;
  updated_at: string;
}

/**
 * Determine which copy is newer when reconciling local vs. cloud state.
 * Pure function so it is cleanly unit-tested.
 */
export function resolveSyncDirection(
  localUpdatedAt: string,
  cloudUpdatedAt: string | null,
  localHasUserData: boolean
): 'pull' | 'push' | 'in_sync' {
  if (!cloudUpdatedAt) {
    return 'push';
  }
  const localMs = Date.parse(localUpdatedAt) || 0;
  const cloudMs = Date.parse(cloudUpdatedAt) || 0;

  // Within 1 second tolerance, treat as already in sync
  if (Math.abs(cloudMs - localMs) <= 1000) {
    return 'in_sync';
  }
  // If local is still pristine empty state and cloud exists, always pull cloud
  if (!localHasUserData && cloudMs > 0) {
    return 'pull';
  }
  return cloudMs > localMs ? 'pull' : 'push';
}

export function hasAnyUserProgress(state: AppState): boolean {
  if (state.codingEntries.length > 0) return true;
  if (state.revisionItems.length > 0) return true;
  if (state.feedbackEntries.length > 0) return true;
  if (state.jobApplications.length > 0) return true;
  if (state.weeklySnapshots.length > 0) return true;
  if (state.topics.some((t) => t.status !== 'not_started' || t.summaryNote.trim().length > 0)) {
    return true;
  }
  if (
    state.projectDefenses.some(
      (p) =>
        p.recordedMemoDone ||
        p.schemaDrawn ||
        p.trickyBugReady ||
        p.metricsReady ||
        p.trickyBugStory.trim().length > 0 ||
        p.metricsPitch.trim().length > 0 ||
        p.questions.some((q) => q.ready || q.answer.trim().length > 0)
    )
  ) {
    return true;
  }
  if (
    state.days.some(
      (d) =>
        d.lateNightMode ||
        d.nightlyLog.whatClicked.trim().length > 0 ||
        d.nightlyLog.whatConfusedMe.trim().length > 0 ||
        d.nightlyLog.tomorrowProblem.trim().length > 0 ||
        d.blocks.some((b) => b.status !== 'pending' || b.actualMinutes > 0 || b.movedTo)
    )
  ) {
    return true;
  }
  return false;
}

export async function fetchCloudState(
  client: SupabaseClient,
  userId: string
): Promise<{ row: CloudRow | null; error?: string }> {
  const { data, error } = await client
    .from(CLOUD_TABLE)
    .select('user_id, schema_version, state, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return { row: null, error: error.message };
  if (!data) return { row: null };

  const validated = validateImportedState(data.state);
  if (!validated.ok) {
    return { row: null, error: `Cloud backup invalid: ${validated.error}` };
  }

  return {
    row: {
      user_id: data.user_id,
      schema_version: data.schema_version,
      state: { ...validated.state, lastUpdatedAt: data.updated_at || validated.state.lastUpdatedAt },
      updated_at: data.updated_at || validated.state.lastUpdatedAt,
    },
  };
}

export async function pushCloudState(
  client: SupabaseClient,
  userId: string,
  state: AppState
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  const updatedAt = state.lastUpdatedAt || new Date().toISOString();
  const { error } = await client.from(CLOUD_TABLE).upsert(
    {
      user_id: userId,
      schema_version: state.schemaVersion,
      state: { ...state, lastUpdatedAt: updatedAt },
      updated_at: updatedAt,
    },
    { onConflict: 'user_id' }
  );

  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt };
}
