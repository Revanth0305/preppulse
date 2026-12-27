import React, { useState } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  KeyRound,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card } from './ui';

const SYNC_META = {
  unconfigured: { label: 'Local-only (not connected)', tone: 'slate' as const },
  signed_out: { label: 'Connected · Sign in to sync', tone: 'amber' as const },
  idle: { label: 'Ready', tone: 'sky' as const },
  syncing: { label: 'Syncing...', tone: 'sky' as const },
  synced: { label: 'Cloud Synced', tone: 'emerald' as const },
  offline: { label: 'Offline (saved locally)', tone: 'amber' as const },
  error: { label: 'Sync Error', tone: 'rose' as const },
};

export function CloudSyncCard() {
  const {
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
  } = useApp();

  const [urlInput, setUrlInput] = useState(supabaseConfig?.url || '');
  const [keyInput, setKeyInput] = useState(supabaseConfig?.anonKey || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'magic'>('login');
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const meta = SYNC_META[syncStatus];

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    connectSupabaseRuntime(urlInput, keyInput);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);
    try {
      const res =
        authMode === 'magic'
          ? await signInWithMagicLink(email)
          : authMode === 'signup'
            ? await signUpWithPassword(email, password)
            : await signInWithPassword(email, password);
      if (!res.ok) setAuthError(res.error || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-4 border-sky-200/90">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-sky-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Cloud Sync (Free Supabase)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Syncs your laptop &amp; phone PWA automatically with Row-Level Security while keeping fast local offline caching.
          </p>
        </div>
        <Badge tone={meta.tone}>
          {syncStatus === 'unconfigured' || syncStatus === 'offline' ? (
            <CloudOff className="h-3 w-3" />
          ) : (
            <Cloud className="h-3 w-3" />
          )}
          {meta.label}
        </Badge>
      </div>

      {/* Step 1: Project URL & Anon Key (only shown if not wired via env vars) */}
      {!supabaseConfig && (
        <form onSubmit={handleConnect} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-semibold text-slate-800">
            Connect your free Supabase project (1-time setup)
          </div>
          <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600">
            <li>Create a free project at supabase.com ($0 tier).</li>
            <li>Run <code className="rounded bg-white px-1 py-0.5 border border-slate-200 text-slate-800">supabase/schema.sql</code> in the SQL Editor (creates your RLS-locked table).</li>
            <li>Paste your <strong>Project URL</strong> &amp; <strong>anon public key</strong> below — or add them as <code className="rounded bg-white px-1 py-0.5 border border-slate-200 text-slate-800">VITE_SUPABASE_URL</code> / <code className="rounded bg-white px-1 py-0.5 border border-slate-200 text-slate-800">VITE_SUPABASE_ANON_KEY</code> in GitHub Actions Secrets.</li>
          </ol>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-700">
                Supabase Project URL
              </label>
              <input
                required
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://xxxxx.supabase.co"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-700">
                Anon Public Key
              </label>
              <input
                required
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="eyJhbGciOi..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm">
              Connect Supabase
            </Button>
          </div>
        </form>
      )}

      {/* Step 2: Sign in / Create account */}
      {supabaseConfig && !cloudUser && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  ['login', 'Sign In'],
                  ['signup', 'Create Account'],
                  ['magic', 'Magic Link'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setAuthMode(mode);
                    setAuthError(null);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    authMode === mode ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {supabaseConfig.source === 'local' && (
              <button
                type="button"
                onClick={disconnectSupabaseRuntime}
                className="text-[11px] text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                Change project keys
              </button>
            )}
          </div>

          <form onSubmit={handleAuth} className="space-y-2.5">
            <div className={`grid gap-2.5 ${authMode === 'magic' ? '' : 'sm:grid-cols-2'}`}>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-700">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>
              {authMode !== 'magic' && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-700">
                    Password
                  </label>
                  <input
                    required
                    minLength={6}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
            {authError && <p className="text-xs text-rose-700">{authError}</p>}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Source: {supabaseConfig.source === 'env' ? 'Build env vars' : 'Browser config'}
              </span>
              <Button type="submit" variant="primary" size="sm" disabled={busy}>
                <KeyRound className="h-3.5 w-3.5" />
                {authMode === 'magic'
                  ? 'Send Magic Link'
                  : authMode === 'signup'
                    ? 'Create Account'
                    : 'Sign In & Sync'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Step 3: Signed-in live sync controls */}
      {supabaseConfig && cloudUser && (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs">
              <div className="font-semibold text-slate-900">Signed in as {cloudUser.email}</div>
              <div className="text-slate-600 tabular-nums">
                {lastSyncedAt
                  ? `Last cloud sync: ${new Date(lastSyncedAt).toLocaleString()}`
                  : 'Waiting for first sync...'}
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => void signOutCloud()}>
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>

          {syncError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {syncError}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => void syncNow()}
              disabled={syncStatus === 'syncing'}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              Sync Now
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void pullFromCloud()}
              disabled={syncStatus === 'syncing'}
            >
              <CloudDownload className="h-3.5 w-3.5" />
              Pull Cloud
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void pushToCloud()}
              disabled={syncStatus === 'syncing'}
            >
              <CloudUpload className="h-3.5 w-3.5" />
              Push Local
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
